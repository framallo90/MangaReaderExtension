/**
 * Integridad de lo guardado (0.12.0): abre un CBZ, un PDF o una carpeta de imágenes y dice si está
 * entero. Lo usan el final de cada capítulo (antes de borrar el crudo o de sacarle el sufijo), el
 * salteo (un archivo roto no se saltea) y "Revisar carpeta".
 *
 * Va en dos pasos, para que lo ya verificado se pueda recordar (verificados.js):
 *   leer(ruta)                 lo que el archivo es por sí mismo: { tipo, roto, desconocido, paginas,
 *                              declaradas, web, numeros } (no depende de cuántas páginas debería tener)
 *   veredicto(lectura, n)      con las páginas que debería tener (si se saben): { estado, paginas,
 *                              esperadas, detalle, faltan, web }
 *   revisar(ruta, n)           los dos juntos
 *   estado   'bien'        se lee entero y tiene las páginas que debería (o no se sabe cuántas)
 *            'roto'        no se lee entero: cortado, una entrada con el CRC mal, sin su final
 *            'corto'       se lee entero, pero tiene menos páginas de las que debería
 *            'desconocido' un formato que no se sabe revisar (RAR, ZIP64, cifrado): no se toma por roto
 * Sin dependencias: Node (zlib) y nada más, para poder probarlo suelto.
 */
const fs = require('fs'), path = require('path'), zlib = require('zlib');

const IMAGEN_RE = /\.(?:jpe?g|png|gif|webp|avif|bmp)$/i;
const PAGINA_SUELTA_RE = /^pagina_(\d+)\.[a-z0-9]+$/i;
const crc32 = (b) => zlib.crc32(b) >>> 0;

// ── ZIP / CBZ ────────────────────────────────────────
// Los datos de una entrada: guardada tal cual (0) o comprimida (8). Otra cosa, null (no se sabe leer).
function datosDe(buf, desde, comprimido, metodo) {
  const crudo = buf.subarray(desde, desde + comprimido);
  if (metodo === 0) return crudo;
  if (metodo === 8) return zlib.inflateRawSync(crudo);
  return null;
}

// Recorre las entradas desde el principio, por sus cabeceras locales: sirve para un ZIP cortado (al
// que le falta el índice del final). Se detiene en la primera que no está entera.
function porCabeceras(buf) {
  const entradas = [];
  let p = 0, cortado = false;
  while (p + 30 <= buf.length && buf.readUInt32LE(p) === 0x04034b50) {
    const flags = buf.readUInt16LE(p + 6), metodo = buf.readUInt16LE(p + 8), crc = buf.readUInt32LE(p + 14);
    const comprimido = buf.readUInt32LE(p + 18), tam = buf.readUInt32LE(p + 22), nLen = buf.readUInt16LE(p + 26), xLen = buf.readUInt16LE(p + 28);
    if (flags & 0x08) break;                       // el tamaño va después de los datos: no se puede seguir así
    const desde = p + 30 + nLen + xLen;
    if (desde + comprimido > buf.length) { cortado = true; break; }
    const nombre = buf.toString(flags & 0x800 ? 'utf8' : 'latin1', p + 30, p + 30 + nLen);
    entradas.push({ nombre, flags, metodo, crc, comprimido, tam, desde });
    p = desde + comprimido;
  }
  if (p + 4 <= buf.length && buf.readUInt32LE(p) !== 0x02014b50 && buf.readUInt32LE(p) !== 0x04034b50) cortado = true;
  if (p + 4 > buf.length) cortado = true;
  return { entradas, cortado };
}

// El índice del final (el directorio central): la fuente de verdad de un ZIP entero
function porIndice(buf) {
  let fin = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 22 - 65535); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) { fin = i; break; }
  }
  if (fin < 0) return { sinIndice: true };
  const total = buf.readUInt16LE(fin + 10), tamIndice = buf.readUInt32LE(fin + 12), inicio = buf.readUInt32LE(fin + 16);
  if (total === 0xFFFF || inicio === 0xFFFFFFFF || tamIndice === 0xFFFFFFFF) return { desconocido: 'es un ZIP64 (no sé revisarlo)' };
  if (inicio + tamIndice > fin) return { roto: 'el índice del ZIP no cierra' };
  const entradas = [];
  let p = inicio;
  for (let k = 0; k < total; k++) {
    if (p + 46 > fin || buf.readUInt32LE(p) !== 0x02014b50) return { roto: 'el índice del ZIP está roto' };
    const flags = buf.readUInt16LE(p + 8), metodo = buf.readUInt16LE(p + 10), crc = buf.readUInt32LE(p + 16);
    const comprimido = buf.readUInt32LE(p + 20), tam = buf.readUInt32LE(p + 24), nLen = buf.readUInt16LE(p + 28);
    const xLen = buf.readUInt16LE(p + 30), cLen = buf.readUInt16LE(p + 32), local = buf.readUInt32LE(p + 42);
    const nombre = buf.toString(flags & 0x800 ? 'utf8' : 'latin1', p + 46, p + 46 + nLen);
    if (local + 30 > buf.length || buf.readUInt32LE(local) !== 0x04034b50) return { roto: `la entrada ${nombre} no está donde dice el índice` };
    const desde = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    if (desde + comprimido > buf.length) return { roto: `la entrada ${nombre} está cortada` };
    entradas.push({ nombre, flags, metodo, crc, comprimido, tam, desde });
    p += 46 + nLen + xLen + cLen;
  }
  return { entradas };
}

// ¿Está entera la entrada? (los datos, su largo y su CRC). null si no se sabe (cifrada, otro método)
function entradaEntera(buf, e) {
  if (e.flags & 0x01) return null;
  let datos;
  try { datos = datosDe(buf, e.desde, e.comprimido, e.metodo); } catch { return false; }
  if (!datos) return null;
  return datos.length === e.tam && crc32(datos) === e.crc;
}

const desescapar = (s) => String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
function comicInfoDe(buf, e) {
  try {
    const x = datosDe(buf, e.desde, e.comprimido, e.metodo).toString('utf8');
    const tag = (n) => { const m = x.match(new RegExp(`<${n}>([\\s\\S]*?)</${n}>`)); return m ? desescapar(m[1].trim()) : ''; };
    return { paginas: parseInt(tag('PageCount'), 10) || null, web: tag('Web') };
  } catch { return null; }
}

// Lo que un ZIP es por sí mismo: { tipo, roto, desconocido, paginas (las imágenes enteras), declaradas
// (el PageCount de su ComicInfo.xml), web (la dirección del capítulo, si la dice) }
function leerZip(buf) {
  const idx = porIndice(buf);
  if (idx.desconocido) return { tipo: 'cbz', roto: '', desconocido: idx.desconocido, paginas: null };
  let entradas, roto = idx.roto || '';
  if (idx.entradas) entradas = idx.entradas;
  else {
    const c = porCabeceras(buf);
    entradas = c.entradas;
    // (sin índice: si empieza como un ZIP, le falta el final; si ni siquiera empieza así, no es un ZIP)
    const empieza = buf.length >= 4 && buf.readUInt32LE(0) === 0x04034b50;
    roto = roto || (!empieza ? 'no es un ZIP' : 'está cortado: le falta el final');
  }
  if (!entradas.length && roto) return { tipo: 'cbz', roto, desconocido: '', paginas: 0 };
  const malas = [];
  let info = null, sinSaber = 0, enteras = 0;
  for (const e of entradas) {
    const ok = entradaEntera(buf, e);
    if (ok === null) { sinSaber++; continue; }
    if (/(^|\/)comicinfo\.xml$/i.test(e.nombre)) { if (ok) info = comicInfoDe(buf, e); else malas.push(e.nombre); continue; }
    if (!IMAGEN_RE.test(e.nombre)) { if (!ok) malas.push(e.nombre); continue; }
    if (ok) enteras++; else malas.push(e.nombre);
  }
  if (sinSaber && !enteras && !malas.length) return { tipo: 'cbz', roto: '', desconocido: 'sus entradas están cifradas o comprimidas de una forma que no sé leer', paginas: null };
  const base = { tipo: 'cbz', desconocido: '', paginas: enteras, declaradas: (info && info.paginas) || null, web: (info && info.web) || '' };
  if (malas.length) return { ...base, roto: `${malas.length === 1 ? `la entrada ${malas[0]} está dañada` : `${malas.length} entradas están dañadas`} (su CRC no da)` + (roto ? ` · ${roto}` : '') };
  if (roto) return { ...base, roto: roto + (enteras ? ` · ${enteras} ${enteras === 1 ? 'página entera' : 'páginas enteras'}` : '') };
  if (!enteras) return { ...base, roto: 'no tiene ninguna imagen' };
  return { ...base, roto: '' };
}

// Las imágenes que se leen bien de un CBZ, con sus datos: { nombre, datos }[] en orden
function imagenesDeZip(buf) {
  const idx = porIndice(buf);
  const entradas = idx.entradas || porCabeceras(buf).entradas;
  const out = [];
  for (const e of entradas) {
    if (!IMAGEN_RE.test(e.nombre) || entradaEntera(buf, e) !== true) continue;
    out.push({ nombre: e.nombre, datos: Buffer.from(datosDe(buf, e.desde, e.comprimido, e.metodo)) });
  }
  return out.sort((a, b) => a.nombre.localeCompare(b.nombre, 'en', { numeric: true }));
}

// ── PDF ──────────────────────────────────────────────
// Que empiece como un PDF, que tenga su final (%%EOF), que el índice (xref) esté donde dice y que cada
// objeto que nombra esté en su lugar. Las páginas: el /Count del árbol de páginas. Un PDF de otro
// programa que guarda el índice comprimido (xref stream) se revisa por encima: el final y el /Count si
// se ve; si no se ve, `paginas` queda null.
function leerPdf(buf) {
  const mal = (roto) => ({ tipo: 'pdf', roto, desconocido: '', paginas: null });
  if (buf.length < 32 || buf.toString('latin1', 0, 5) !== '%PDF-') return mal('no empieza como un PDF');
  const cola = buf.toString('latin1', Math.max(0, buf.length - 1024));
  if (!/%%EOF\s*$/.test(cola)) return mal('está cortado: le falta el final');
  const sx = cola.match(/startxref\s+(\d+)\s+%%EOF\s*$/);
  if (!sx || +sx[1] >= buf.length) return mal('el índice apunta afuera del archivo');
  const xref = +sx[1];
  const enXref = buf.toString('latin1', xref, Math.min(buf.length, xref + 64));
  if (/^xref\s/.test(enXref)) {
    // Índice clásico: "xref / 0 N / 0000000000 65535 f / 0000000015 00000 n …". Cada objeto en uso tiene
    // que empezar en su lugar con "k 0 obj"
    const m = enXref.match(/^xref\s+(\d+)\s+(\d+)\s*\r?\n/);
    if (!m) return mal('el índice está roto');
    const primero = +m[1], cuantos = +m[2];
    let p = xref + m[0].length;
    for (let k = 0; k < cuantos; k++, p += 20) {
      const fila = buf.toString('latin1', p, p + 20);
      const f = fila.match(/^(\d{10}) (\d{5}) ([nf])/);
      if (!f) return mal('el índice está cortado');
      if (f[3] !== 'n') continue;
      const donde = +f[1], esperado = `${primero + k} ${+f[2]} obj`;
      if (buf.toString('latin1', donde, donde + esperado.length) !== esperado) return mal(`el objeto ${primero + k} no está donde dice el índice`);
    }
  } else if (!/^\d+\s+\d+\s+obj\b/.test(enXref)) {
    return mal('el índice no está donde dice');
  }
  // Las páginas: el /Count más grande de los /Type /Pages (el de la raíz), si se ve
  let paginas = null;
  if (buf.length < 400 * 1024 * 1024) {
    const texto = buf.toString('latin1');
    const re = /\/Type\s*\/Pages\b[^>]*?\/Count\s+(\d+)|\/Count\s+(\d+)[^>]*?\/Type\s*\/Pages\b/g;
    let m;
    while ((m = re.exec(texto))) paginas = Math.max(paginas || 0, +(m[1] || m[2]));
  }
  return { tipo: 'pdf', roto: '', desconocido: '', paginas };
}

// ── Carpeta de imágenes sueltas (pagina_001.jpg…) ────
// El número de cada imagen es el de su página en el capítulo: un salto en la numeración es una página
// que falta. Cada imagen tiene que empezar como una imagen de verdad.
function cabeceraDeImagen(b) {
  if (b.length < 12) return false;
  if (b[0] === 0xFF && b[1] === 0xD8) return true;                                           // JPG
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4E && b[3] === 0x47) return true;          // PNG
  if (b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46) return true;                          // GIF
  if (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return b.readUInt32LE(4) + 8 <= b.length;   // WebP, entero
  if (b.toString('latin1', 4, 8) === 'ftyp') return true;                                    // AVIF
  if (b[0] === 0x42 && b[1] === 0x4D) return true;                                           // BMP
  return false;
}
async function leerCarpetaDeImagenes(dir) {
  let nombres = [];
  try { nombres = (await fs.promises.readdir(dir)).filter(n => PAGINA_SUELTA_RE.test(n)); } catch { return { tipo: 'imgs', roto: 'no se puede leer la carpeta', desconocido: '', paginas: 0, numeros: [] }; }
  const numeros = [], malas = [];
  for (const n of nombres) {
    let b;
    try { b = await fs.promises.readFile(path.join(dir, n)); } catch { malas.push(n); continue; }
    if (cabeceraDeImagen(b)) numeros.push(+n.match(PAGINA_SUELTA_RE)[1]); else malas.push(n);
  }
  numeros.sort((a, b) => a - b);
  const base = { tipo: 'imgs', desconocido: '', paginas: numeros.length, numeros };
  if (malas.length) return { ...base, roto: malas.length === 1 ? `la imagen ${malas[0]} está dañada` : `${malas.length} imágenes están dañadas` };
  if (!nombres.length) return { ...base, roto: 'no tiene ninguna imagen' };
  return { ...base, roto: '' };
}

// ── Para cualquier cosa guardada ─────────────────────
// `ruta`: un .cbz, .zip, .pdf, .cbr o la carpeta de imágenes de un capítulo.
async function leer(ruta) {
  let st;
  try { st = await fs.promises.stat(ruta); } catch { return { tipo: 'otro', roto: 'no está', desconocido: '', paginas: null }; }
  if (st.isDirectory()) return leerCarpetaDeImagenes(ruta);
  const ext = path.extname(ruta).toLowerCase();
  if (ext === '.cbr' || ext === '.rar' || ext === '.epub' || ext === '.cb7') return { tipo: 'otro', roto: '', desconocido: `un ${ext.slice(1).toUpperCase()} no lo sé revisar`, paginas: null };
  if (ext !== '.pdf' && ext !== '.cbz' && ext !== '.zip') return { tipo: 'otro', roto: '', desconocido: 'no sé revisar este tipo de archivo', paginas: null };
  let buf;
  try { buf = await fs.promises.readFile(ruta); } catch (e) { return { tipo: ext === '.pdf' ? 'pdf' : 'cbz', roto: 'no se puede leer: ' + (e.code || e.message), desconocido: '', paginas: null }; }
  return ext === '.pdf' ? leerPdf(buf) : leerZip(buf);
}

// El veredicto, con las páginas que debería tener (`esperadas`; si no se saben, las que diga el archivo:
// el PageCount de un CBZ, o la última página de una carpeta de imágenes)
function veredicto(l, esperadas) {
  const n = Number.isFinite(esperadas) && esperadas > 0 ? esperadas : null;
  if (l.desconocido) return { estado: 'desconocido', paginas: null, esperadas: n, detalle: l.desconocido, faltan: [], web: l.web || '' };
  let debe = n, faltan = [];
  if (l.tipo === 'cbz' && !debe) debe = l.declaradas || null;
  if (l.tipo === 'imgs') {
    const tengo = new Set(l.numeros || []), mayor = (l.numeros || []).length ? l.numeros[l.numeros.length - 1] : 0;
    for (let k = 1; k <= Math.max(mayor, n || 0); k++) if (!tengo.has(k)) faltan.push(k);
    if (!debe && faltan.length) debe = mayor;
  }
  const base = { paginas: l.paginas, esperadas: debe, faltan, web: l.web || '' };
  if (l.roto) return { ...base, estado: 'roto', detalle: l.roto };
  if (l.tipo === 'imgs' && faltan.length) {
    return { ...base, estado: 'corto', detalle: `le ${faltan.length === 1 ? 'falta la página' : 'faltan las páginas'} ${faltan.slice(0, 8).join(', ')}${faltan.length > 8 ? '…' : ''}` };
  }
  if (debe && l.paginas !== null && l.paginas < debe) return { ...base, estado: 'corto', detalle: `tiene ${l.paginas} de ${debe} páginas` };
  return { ...base, estado: 'bien', detalle: '' };
}

async function revisar(ruta, esperadas) { return veredicto(await leer(ruta), esperadas); }

// La firma de un archivo (tamaño y fecha) o de una carpeta de imágenes (cuántas, cuánto pesan, la más
// nueva): si cambia, lo que se sabía de él ya no vale. null si no está.
async function firmaDe(ruta) {
  let st;
  try { st = await fs.promises.stat(ruta); } catch { return null; }
  if (!st.isDirectory()) return `${st.size}|${Math.round(st.mtimeMs)}`;
  let n = 0, tam = 0, nueva = 0;
  try {
    for (const nombre of await fs.promises.readdir(ruta)) {
      if (!PAGINA_SUELTA_RE.test(nombre)) continue;
      const s = await fs.promises.stat(path.join(ruta, nombre)).catch(() => null);
      if (!s) continue;
      n++; tam += s.size; nueva = Math.max(nueva, Math.round(s.mtimeMs));
    }
  } catch { return null; }
  return `d${n}|${tam}|${nueva}`;
}

module.exports = { leer, veredicto, revisar, firmaDe, leerZip, leerPdf, imagenesDeZip, porCabeceras, porIndice, cabeceraDeImagen, crc32, PAGINA_SUELTA_RE, IMAGEN_RE };
