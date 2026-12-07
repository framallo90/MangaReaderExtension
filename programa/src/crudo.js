/**
 * El crudo (0.12.0): las imágenes de un capítulo tal como llegaron, mientras se baja. Viven en
 * cache/<sitio>/<serie>/<capítulo>/ dentro de la carpeta de datos, una por página, con el nombre
 * sacado de su dirección (así un reintento sabe cuáles ya tiene y no las vuelve a pedir).
 *
 *   crudo.json   lo que se sabe del capítulo: { url, sitio, serie, clave, numero, ruta, estado, esperadas,
 *                usado }. `estado`: 'bajando' · 'cortado' (se cortó en el medio: pausado por espacio, cancelado,
 *                el sitio pidió esperar) · 'incompleto' (se escribió con páginas de menos) · 'listo'.
 *                `usado`: la última vez que se leyó o se escribió (para el barrido de los 30 días).
 *   <hash>.pag   los bytes de una página (se escriben en un .tmp y se renombran: una página a medio
 *                escribir no queda nunca con su nombre de verdad).
 *
 * Se borra cuando el capítulo sale entero y verificado, con el barrido al abrir el programa (30 días sin
 * usarse, nunca uno en cola o incompleto) o con "Borrar el crudo" de Ajustes (tampoco toca los que están
 * en cola o incompletos).
 */
const fs = require('fs'), path = require('path'), crypto = require('crypto');

const DIAS = 30;
const nombreDePagina = (url) => crypto.createHash('sha1').update(String(url)).digest('hex').slice(0, 24) + '.pag';
// Un nombre de carpeta que Windows acepta: sin \ / : * ? " < > |, sin punto ni espacio al final, corto
const segmento = (s) => String(s || '').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '_').trim().slice(0, 80).replace(/[. ]+$/, '') || '_';

function crearCrudo({ base }) {
  const raiz = () => path.join(base(), 'cache');
  const adentro = (dir) => !!dir && path.resolve(dir).startsWith(path.resolve(raiz()) + path.sep);
  // La carpeta del crudo de un capítulo: cache/<sitio>/<serie>/<capítulo>
  const carpetaDe = ({ sitio, serie, capitulo }) => path.join(raiz(), segmento(sitio), segmento(serie), segmento(capitulo));

  const leerManifiesto = (dir) => { try { return JSON.parse(fs.readFileSync(path.join(dir, 'crudo.json'), 'utf8')); } catch { return null; } };
  function anotar(dir, datos) {
    const m = { ...(leerManifiesto(dir) || {}), ...datos, usado: new Date().toISOString() };
    try {
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'crudo.json.tmp'), JSON.stringify(m, null, 1));
      fs.renameSync(path.join(dir, 'crudo.json.tmp'), path.join(dir, 'crudo.json'));
    } catch {}
    return m;
  }
  // Una página: sus bytes, o null si no está
  async function leer(dir, url) {
    if (!adentro(dir)) return null;
    try { return await fs.promises.readFile(path.join(dir, nombreDePagina(url))); } catch { return null; }
  }
  const tiene = (dir, url) => fs.existsSync(path.join(dir, nombreDePagina(url)));
  // Guarda una página. No crea la carpeta: la crea anotar al empezar el capítulo, y si ya no está es porque la
  // borraron mientras tanto (el intento se cortó sin nada guardado, "Borrar el crudo"): una página que llega
  // tarde no la vuelve a crear a medias, sin su crudo.json. Devuelve si la guardó (si falla, no deja el .tmp).
  async function guardar(dir, url, bytes) {
    if (!adentro(dir)) return false;
    const f = path.join(dir, nombreDePagina(url));
    const tmp = f.replace(/\.pag$/, `.${process.pid}.${crypto.randomBytes(4).toString('hex')}.tmp`);
    try {
      await fs.promises.writeFile(tmp, bytes);
      await fs.promises.rename(tmp, f);
      return true;
    } catch {
      try { await fs.promises.rm(tmp, { force: true }); } catch {}
      return false;
    }
  }
  // Saca una página (una que no sirvió: no era una imagen, o el armador no la pudo usar), para que el próximo
  // intento la vuelva a pedir
  async function quitar(dir, url) {
    if (!adentro(dir)) return false;
    try { await fs.promises.rm(path.join(dir, nombreDePagina(url)), { force: true }); return true; } catch { return false; }
  }
  // Las páginas que tiene (cuántas)
  const cuantas = (dir) => { try { return fs.readdirSync(dir).filter(n => n.endsWith('.pag')).length; } catch { return 0; } };
  function tamanoDe(dir) {
    let n = 0;
    try { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, e.name); n += e.isDirectory() ? tamanoDe(p) : (fs.statSync(p).size || 0); } } catch {}
    return n;
  }
  // Borra el crudo de un capítulo (solo adentro de cache/) y las carpetas de la serie y del sitio si
  // quedaron vacías. Devuelve lo que ocupaba.
  function borrar(dir) {
    if (!adentro(dir)) return 0;
    const tam = tamanoDe(dir);
    try { fs.rmSync(dir, { recursive: true, force: true }); } catch { return 0; }
    for (let d = path.dirname(dir); adentro(d); d = path.dirname(d)) { try { fs.rmdirSync(d); } catch { break; } }
    return tam;
  }
  // Todos los capítulos con crudo: [{ dir, tam, paginas, manifiesto }]
  function capitulos() {
    const out = [], hijos = (d) => { try { return fs.readdirSync(d, { withFileTypes: true }).filter(e => e.isDirectory()).map(e => path.join(d, e.name)); } catch { return []; } };
    for (const s of hijos(raiz())) for (const serie of hijos(s)) for (const cap of hijos(serie)) {
      out.push({ dir: cap, tam: tamanoDe(cap), paginas: cuantas(cap), manifiesto: leerManifiesto(cap) || {} });
    }
    return out;
  }
  // Lo que ocupa: { bytes, capitulos }
  function tamano() {
    const caps = capitulos();
    return { bytes: caps.reduce((n, c) => n + c.tam, 0), capitulos: caps.length };
  }
  // Borra el crudo de los capítulos que no estén `protegidos` (en la cola o incompletos: lo decide quien
  // llama, con el manifiesto de cada uno). `viejos`: solo los que no se usan hace más de DIAS días.
  // Devuelve { borrados, bytes, quedan, quedanBytes }
  function barrer({ protegido = () => false, viejos = false, ahora = Date.now() } = {}) {
    let borrados = 0, bytes = 0, quedan = 0, quedanBytes = 0;
    for (const c of capitulos()) {
      const usado = Date.parse(c.manifiesto.usado || '') || (() => { try { return fs.statSync(c.dir).mtimeMs; } catch { return ahora; } })();
      const vale = !protegido(c) && (!viejos || ahora - usado > DIAS * 86400000);
      if (vale) { bytes += borrar(c.dir); borrados++; }
      else { quedan++; quedanBytes += c.tam; }
    }
    return { borrados, bytes, quedan, quedanBytes };
  }
  return { raiz, carpetaDe, leerManifiesto, anotar, leer, tiene, guardar, quitar, cuantas, borrar, capitulos, tamano, barrer, nombreDePagina };
}

module.exports = { crearCrudo, DIAS, nombreDePagina, segmento };
