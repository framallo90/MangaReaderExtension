// Sitios de prueba de la fase 2 de la 0.12.0 (extensión 2.11.6): lectores que muestran una página por vez y lo
// que falla en las imágenes. Están una sola vez acá y los montan los dos servidores de prueba: el del programa
// (programa/tests/sitio.js) y el de la extensión en el navegador (tests/e2e_211.js). Todo cuelga de /lec/:
//   /lec/<caso>/                el listado de la serie: links a los capítulos 1, 2 y 3 (para un lote)
//   /lec/uno/N                  lector de una página por vez: "1 / 18", botones "Anterior" y "Siguiente" (y →),
//                               la imagen cambia sin recargar; un link "Capítulo siguiente" que no es "página siguiente"
//   /lec/ceros/N                dos páginas a la vista (001.jpg y 002.jpg) y "Página 1 de 12", sin "siguiente": las
//                               demás salen de la secuencia (001 … 012)
//   /lec/json/N                 una página a la vista, "1 / 10" y la lista entera en un <script> (var pages = […])
//   /lec/carpeta/N/01.jpg       una imagen suelta; /lec/carpeta/N/ es el listado de su carpeta (8 imágenes y un .txt)
//   /lec/espera/N               6 páginas; la 3.ª responde 503 (Retry-After: 1) a los tres primeros pedidos, venga de
//                               quien venga (la página, la extensión, el armador), y después sirve
//   /lec/cortada/N              6 páginas; la 4.ª es un JPEG cortado (sin su final), siempre el mismo
//   /lec/error/N                6 páginas; la 5.ª, al armador (los pedidos con "Accept: image/*"), le contesta 200 con
//                               una página de error HTML; a la página, la imagen
//   /lec/corto/N                lector de una página por vez que dice "1 / 18" y tiene 12: de la 13 a la 18, 404
//   /lec/agota/N                6 páginas; la 3.ª responde 503 (Retry-After: 1) siempre: agota los reintentos
//   /lec/pide/N                 (2.11.9) dos páginas a la vista (1.jpg y 2.jpg) y "Página 1 de 8", sin "siguiente"; de la
//                               3.ª a la 8.ª, al armador ("Accept: image/*") le contestan 429 sin Retry-After: la secuencia
//                               no se puede probar porque el sitio pidió esperar (a la página, las dos que muestra, sí)
// Las imágenes (/lec/img/<caso>/<N>/<k>.jpg) llevan su número adentro ("MR-<caso>-<k>"): así se ve en qué orden
// quedaron en un CBZ. `estado` (nuevoEstado()) cuenta los pedidos de cada imagen: estado.pedidos[dirección], y
// aparte los del armador, estado.armador[dirección]. (0.12.4) estado.horas[dirección]: la hora de cada pedido (Date.now()).
const fs = require('fs'), path = require('path');
const JPG = fs.readFileSync(path.join(__dirname, 'pagina.jpg'));     // 420×640

// El mismo JPG con un comentario adentro (un segmento COM): la misma imagen, que se distingue por sus bytes
function jpgConMarca(texto) {
  const c = Buffer.from(texto, 'latin1'), seg = Buffer.from([0xFF, 0xFE, 0, 0]);
  seg.writeUInt16BE(c.length + 2, 2);
  const tras = JPG[2] === 0xFF && JPG[3] === 0xE0 ? 4 + JPG.readUInt16BE(4) : 2;
  return Buffer.concat([JPG.subarray(0, tras), seg, c, JPG.subarray(tras)]);
}
const CORTADA = jpgConMarca('MR-cortada-4').subarray(0, JPG.length - 600);   // sin su final (FFD9)

const CASOS = { uno: 18, ceros: 12, json: 10, carpeta: 8, espera: 6, cortada: 6, error: 6, corto: 12, agota: 6, pide: 8 };
const DECLARA = { uno: 18, ceros: 12, json: 10, corto: 18 };
const titulo = (caso) => caso[0].toUpperCase() + caso.slice(1);
const pagina = (t, cuerpo) => `<!doctype html><html lang="es"><head><meta charset="UTF-8"><title>${t}</title></head><body style="margin:0">${cuerpo}</body></html>`;
const menu = (caso, n) => `<nav><a href="/">Inicio</a> <a href="/lec/${caso}/">Todos los capítulos</a> <a href="/lec/${caso}/${n + 1}">Capítulo siguiente</a></nav>`;
const img = (src, id = '') => `<img ${id ? `id="${id}" ` : ''}width="420" height="640" style="display:block" src="${src}">`;
const dir = (caso, n) => `/lec/img/${caso}/${n}/`;

// Un lector de una página por vez (uno, corto): la imagen y el contador cambian con "Siguiente", → y "Anterior"
function lectorDeUna(caso, n) {
  const total = DECLARA[caso];
  return pagina(`${titulo(caso)} Capítulo ${n} | Lectores de prueba`, `${menu(caso, n)}
<div class="lector">${img(dir(caso, n) + '1.jpg', 'pagina')}
<div class="contador"><button id="ant" type="button">Anterior</button> <span id="cuenta">1 / ${total}</span> <button id="sig" type="button">Siguiente</button></div></div>
<script>
let k = 1;
const ir = (x) => { if (x < 1 || x > ${total}) return; k = x; document.getElementById('pagina').src = '${dir(caso, n)}' + k + '.jpg'; document.getElementById('cuenta').textContent = k + ' / ${total}'; };
document.getElementById('sig').onclick = () => ir(k + 1);
document.getElementById('ant').onclick = () => ir(k - 1);
document.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') ir(k + 1); if (e.key === 'ArrowLeft') ir(k - 1); });
</script>`);
}

function html(caso, n) {
  const d = dir(caso, n);
  const t = `${titulo(caso)} Capítulo ${n} | Lectores de prueba`;
  if (caso === 'uno' || caso === 'corto') return lectorDeUna(caso, n);
  if (caso === 'ceros') return pagina(t, `${menu(caso, n)}${img(d + '001.jpg')}${img(d + '002.jpg')}<p class="info">Página 1 de 12</p>`);
  if (caso === 'pide') return pagina(t, `${menu(caso, n)}${img(d + '1.jpg')}${img(d + '2.jpg')}<p class="info">Página 1 de 8</p>`);
  if (caso === 'json') {
    const todas = Array.from({ length: 10 }, (_, i) => `${d}${i + 1}.jpg`);
    return pagina(t, `${menu(caso, n)}${img(todas[0], 'pagina')}<div class="paginacion">1 / 10</div><script>var logo = "/static/logo.png"; var pages = ${JSON.stringify(todas)};</script>`);
  }
  // espera, cortada, error: un capítulo común de 6 páginas
  return pagina(t, menu(caso, n) + Array.from({ length: 6 }, (_, i) => img(`${d}${i + 1}.jpg`)).join('\n'));
}

// El listado de una carpeta, como el índice que muestran muchos servidores (desordenado a propósito)
const listado = (n) => pagina(`Index of /lec/carpeta/${n}`, `<h1>Index of /lec/carpeta/${n}</h1><ul><li><a href="../">Parent Directory</a></li>` +
  ['03', '01', '02', '04', '05', '06', '08', '07'].map(k => `<li><a href="${k}.jpg">${k}.jpg</a></li>`).join('') + '<li><a href="leeme.txt">leeme.txt</a></li></ul>');

// pedidos: todos los de cada imagen · armador: solo los del armador (llegan con "Accept: image/*"; las miniaturas
// del diálogo y la página piden con el Accept del navegador)
function nuevoEstado() { return { pedidos: {}, armador: {}, horas: {} }; }

// Atiende el pedido si es de /lec/; devuelve si lo atendió
function atender(req, res, estado) {
  const u = req.url.split('?')[0];
  if (!u.startsWith('/lec/')) return false;
  const enviar = (tipo, cuerpo, codigo = 200, cabeceras = {}) => { res.writeHead(codigo, { 'Content-Type': tipo, 'Cache-Control': 'no-store', ...cabeceras }); res.end(cuerpo); };
  let m = u.match(/^\/lec\/(\w+)\/$/);
  if (m && CASOS[m[1]]) return enviar('text/html; charset=utf-8', pagina(`${titulo(m[1])} – Todos los capítulos | Lectores de prueba`,
    `<nav><a href="/">Inicio</a></nav><h1>${titulo(m[1])}</h1><ul>${[1, 2, 3].map(n => `<li><a href="/lec/${m[1]}/${n}">Capítulo ${n}</a></li>`).join('')}</ul>`)), true;
  m = u.match(/^\/lec\/(\w+)\/(\d+)$/);
  if (m && CASOS[m[1]] && m[1] !== 'carpeta') return enviar('text/html; charset=utf-8', html(m[1], +m[2])), true;
  m = u.match(/^\/lec\/carpeta\/(\d+)\/$/);
  if (m) return enviar('text/html; charset=utf-8', listado(+m[1])), true;
  m = u.match(/^\/lec\/carpeta\/(\d+)\/(\d\d)\.jpg$/);
  if (m) return (+m[2] >= 1 && +m[2] <= 8 ? enviar('image/jpeg', jpgConMarca(`MR-carpeta-${+m[2]}`)) : enviar('text/plain', 'no', 404)), true;
  m = u.match(/^\/lec\/carpeta\/(\d+)\/leeme\.txt$/);
  if (m) return enviar('text/plain; charset=utf-8', 'Las páginas del capítulo.'), true;
  m = u.match(/^\/lec\/img\/(\w+)\/(\d+)\/(\d+)\.jpg$/);
  if (m && CASOS[m[1]]) {
    const caso = m[1], k = +m[3];
    estado.pedidos[u] = (estado.pedidos[u] || 0) + 1;
    (estado.horas[u] = estado.horas[u] || []).push(Date.now());
    if (req.headers.accept === 'image/*') estado.armador[u] = (estado.armador[u] || 0) + 1;     // (los del armador, aparte)
    if (k < 1 || k > CASOS[caso]) return enviar('text/plain', 'no', 404), true;
    if (caso === 'ceros' && m[3].length !== 3) return enviar('text/plain', 'no', 404), true;     // (solo con ceros: 001.jpg)
    if (caso === 'espera' && k === 3 && estado.pedidos[u] <= 3) return enviar('text/plain', 'ocupado', 503, { 'Retry-After': '1' }), true;
    if (caso === 'agota' && k === 3) return enviar('text/plain', 'ocupado', 503, { 'Retry-After': '1' }), true;
    if (caso === 'pide' && k >= 3 && req.headers.accept === 'image/*') return enviar('text/plain', 'demasiados pedidos', 429), true;
    if (caso === 'cortada' && k === 4) return enviar('image/jpeg', CORTADA), true;
    if (caso === 'error' && k === 5 && req.headers.accept === 'image/*') return enviar('text/html; charset=utf-8', '<!DOCTYPE html><html><body>Demasiados pedidos, probá más tarde</body></html>'), true;
    return enviar('image/jpeg', jpgConMarca(`MR-${caso}-${k}`)), true;
  }
  enviar('text/plain', 'no', 404);
  return true;
}

module.exports = { atender, nuevoEstado, jpgConMarca, CASOS, DECLARA };
