/**
 * Manga Reader — programa de escritorio
 * Explora una página (títulos → capítulos → páginas) y guarda capítulos como PDF, CBZ o
 * imágenes en la carpeta que se elija. Todo corre en esta máquina: no hay servidor.
 *
 * - Las páginas web se abren en ventanas ocultas y aisladas (sin acceso a Node). Ahí corre
 *   generado/pagina.js: las funciones de la extensión más el explorador.
 * - Los archivos los arma una ventana oculta propia ("armador") con el mismo código que
 *   usa la extensión (generado/offscreen.js), y este proceso los escribe en el disco.
 */
const { app, BrowserWindow, ipcMain, dialog, session, shell, Menu, nativeImage, Notification, powerMonitor, clipboard } = require('electron');
const fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto'), vm = require('vm');
const nucleo = require('../generado/nucleo.js');
// (0.12.4) El ritmo de las opciones (normalizarRitmo: espera429, de 0 a 600 s), como en la extensión
const ajustes = require('../generado/ajustes.js');
// (fase 2) Si una imagen llegó cortada: lo mismo que mira el armador (offscreen.js de la extensión)
// (0.12.4: tipoDeImagen ya no se usa acá: la verificación de direcciones es el traer de la extensión, más abajo)
const { imagenCortada } = require('../generado/offscreen.js');
const sitios = require('../generado/sitios.js');     // leer una lista de links pegada, igual que la extensión
const { parseSagas, missingRanges, rangesText } = require('../generado/opciones.js');   // sagas escritas como texto, y lo que falta
const { frenoDe } = require('./freno.js');           // cuánto no pedirle nada a un sitio que pidió esperar: la regla de la extensión
const { crearGalerias, TOPE_DEFECTO, TOPE_MAX } = require('./galeria.js');   // la galería de un sitio: el recorrido de su listado
// (0.12.0) No perder trabajo: si un archivo está entero, las páginas ya bajadas de cada capítulo y lo ya verificado
const integridad = require('./integridad.js');
const { crearCrudo } = require('./crudo.js');
const { crearVerificados } = require('./verificados.js');

const PARTICION = 'persist:paginas';          // sesión de las páginas web: cookies aparte de las del programa
const PRUEBA = process.argv.includes('--prueba');
// "--prueba --avisos": en vez de las pruebas de siempre, la del aviso de Windows con sus botones,
// apretados de verdad (tests/avisos.js). Muestra avisos en la pantalla.
const AVISOS = PRUEBA && process.argv.includes('--avisos');
// "--humo": arranque de prueba, sobre todo para el programa ya empaquetado. Abre la interfaz y el
// armador sin mostrarlos, dice si anduvo y sale. No toca la configuración ni los favoritos.
const HUMO = process.argv.includes('--humo');
const espera = (ms) => new Promise(r => setTimeout(r, ms));
// "--pruebas=<carpeta>" (0.10.4): con --prueba, toma las pruebas de esa carpeta y no de las que vienen
// con el programa. Sirve para correr "npm run avisos" sobre el programa instalado, que no trae tests/.
const DIR_PRUEBAS = PRUEBA ? (process.argv.find(a => a.startsWith('--pruebas=')) || '').slice('--pruebas='.length) : '';
// Los datos (configuración y favoritos) van siempre a la misma carpeta, se abra el programa
// con "npm start" o instalado: si no, al instalarlo arrancaría sin los favoritos. MR_DATOS (solo
// para pruebas, 0.10.4) usa otra: así se pueden abrir dos veces sin tocar los datos de verdad.
app.setPath('userData', process.env.MR_DATOS || path.join(app.getPath('appData'), 'manga-reader-programa'));
// El identificador de los avisos de Windows (AUMID). Desde la 0.12.0 el programa de desarrollo (npm
// start, sin empaquetar) usa uno propio: con el mismo en los dos, Windows le mandaba al de desarrollo los
// botones del aviso del instalado (visto el 05-12-2026: 1 de 4). El instalado conserva el de siempre,
// que es también el appId del instalador (package.json).
const AUMID = app.isPackaged ? 'ar.mangareader.programa' : 'ar.mangareader.programa.desarrollo';
app.setAppUserModelId(AUMID);     // para que Windows muestre los avisos con el nombre del programa

// ── Configuración ────────────────────────────────────
// plantilla: la plantilla de nombres ('' = la de siempre) · sagasTexto: las sagas propias, como
// se escriben · recientes: las últimas direcciones analizadas a mano · tapas: lista en mosaico ·
// bibliotecas: las carpetas de tu colección, donde también se mira lo que ya tenés
let config = { carpeta: '', formatos: { pdf: true, cbz: false, imgs: false }, saltear: true, tapas: true,
               plantilla: '', sagasTexto: '', recientes: [], bibliotecas: [],
               // vinculos: carpetas que el usuario ató a una serie ({ clave de la serie: [carpetas] }), para
               // cuando se llaman distinto · seguidas: las series que sigue ([{ url, serie }])
               vinculos: {}, seguidas: [],
               // (0.12.5) sitios: lo que se sabe de cada sitio, por su origen. sinCatalogo: la entrada sola a su
               // listado ya falló ({ fecha, probados }), y no se vuelve a probar en cada dirección
               sitios: {},
               // galeria: el tope de páginas por corrida y los filtros de la galería, que se recuerdan
               galeria: { tope: TOPE_DEFECTO, filtros: {} },
               // (0.12.0, "Ajustes") sufijoIncompleto: lo que sale con páginas de menos lleva " (incompleto)" en
               // el nombre · espacioMinimo: los MB libres por debajo de los cuales la cola se pausa (0: no se mide)
               sufijoIncompleto: true, espacioMinimo: 500,
               // (0.12.4, "Ajustes") ritmo: el de la extensión (normalizarRitmo de ajustes.js), guardado entero. El
               // programa usa espera429: lo que frena la cola a un sitio que dijo "esperá" sin decir cuánto, y lo que
               // espera una imagen así (con el tope de 2 minutos de la extensión). Los otros cuatro, de fábrica.
               ritmo: ajustes.normalizarRitmo() };
const ESPACIO_MAX = 1000000;           // (un millón de MB: un tope para lo que se escriba en Ajustes)
const archivoConfig = () => path.join(app.getPath('userData'), 'config.json');
function leerConfig() {
  if (!PRUEBA) { try { config = { ...config, ...JSON.parse(fs.readFileSync(archivoConfig(), 'utf8')) }; } catch {} }      // las pruebas arrancan con todo de fábrica
  if (!config.carpeta) config.carpeta = path.join(app.getPath('downloads'), 'MangaReader');
  if (!Array.isArray(config.recientes)) config.recientes = [];
  if (!Array.isArray(config.bibliotecas)) config.bibliotecas = [];
  if (!config.vinculos || typeof config.vinculos !== 'object' || Array.isArray(config.vinculos)) config.vinculos = {};
  if (!Array.isArray(config.seguidas)) config.seguidas = [];
  if (!config.sitios || typeof config.sitios !== 'object' || Array.isArray(config.sitios)) config.sitios = {};
  config.galeria = galeriaValida(config.galeria);
  config.sufijoIncompleto = config.sufijoIncompleto !== false;
  config.espacioMinimo = espacioValido(config.espacioMinimo);
  config.ritmo = ajustes.normalizarRitmo(config.ritmo);
  aplicarNombres();
}
// Los MB libres que se piden para seguir bajando: un entero de 0 (no se mide) a ESPACIO_MAX; si no se entiende, 500.
// (un cuadro vacío no es un 0: borrar el número en Ajustes no apaga la medición)
function espacioValido(v) {
  const n = typeof v === 'number' ? Math.floor(v) : /^\s*\d+(\.\d+)?\s*$/.test(String(v ?? '')) ? Math.floor(+v) : NaN;
  return Number.isFinite(n) && n >= 0 ? Math.min(n, ESPACIO_MAX) : 500;
}
// Pasa al núcleo (el que arma los nombres) la plantilla y las sagas guardadas
function aplicarNombres() {
  nucleo.setEsquema(config.plantilla);
  nucleo.setSagas(parseSagas(String(config.sagasTexto || '')).table);
}
// Lo de la galería que se recuerda: el tope de páginas por corrida (de 1 a TOPE_MAX) y los filtros
function galeriaValida(g) {
  g = g && typeof g === 'object' && !Array.isArray(g) ? g : {};
  const f = g.filtros && typeof g.filtros === 'object' && !Array.isArray(g.filtros) ? g.filtros : {};
  const texto = (v, valen) => (typeof v === 'string' && (!valen || valen.includes(v)) ? v.slice(0, 40) : '');
  return { tope: Math.min(Math.max(1, Math.floor(+g.tope) || TOPE_DEFECTO), TOPE_MAX),
           filtros: { tengo: texto(f.tengo, ['tengo', 'falta']), tapa: texto(f.tapa, ['con', 'sin']), tipo: texto(f.tipo), idioma: texto(f.idioma), desaparecidas: f.desaparecidas === true } };
}
function guardarConfig(c) {
  const ritmoAntes = config.ritmo;
  config = { ...config, ...c, formatos: { ...config.formatos, ...(c.formatos || {}) } };
  // (0.12.4) El ritmo, con la normalización de la extensión: lo que venga se suma a lo guardado (un campo suelto no
  // pisa los otros cuatro); `ritmo: null` lo vuelve al de siempre ("Volver al de siempre" en Ajustes)
  if ('ritmo' in c) config.ritmo = ajustes.normalizarRitmo(c.ritmo && typeof c.ritmo === 'object' ? { ...ritmoAntes, ...c.ritmo } : undefined);
  if ('galeria' in c) config.galeria = galeriaValida(c.galeria);
  if ('sufijoIncompleto' in c) config.sufijoIncompleto = c.sufijoIncompleto !== false;
  if ('espacioMinimo' in c) config.espacioMinimo = espacioValido(c.espacioMinimo);
  if ('plantilla' in c || 'sagasTexto' in c) aplicarNombres();
  if ('bibliotecas' in c) indices.clear();          // cambió dónde mirar: lo recordado ya no vale
  if (!PRUEBA) { try { fs.writeFileSync(archivoConfig(), JSON.stringify(config, null, 2)); } catch {} }
  return config;
}

// ── Favoritos (los links guardados) ──────────────────
// La lista de direcciones del usuario (sitios, catálogos, series), para no tener que pegarlas
// cada vez. Se carga como "Mis sitios" en la extensión: de a una, o pegando una lista entera.
let guardados = [];          // [{nombre, url, descripcion, tipo, idiomas}]
const archivoGuardados = () => path.join(app.getPath('userData'), 'links.json');
function leerGuardados() {
  try {
    const l = JSON.parse(fs.readFileSync(archivoGuardados(), 'utf8'));
    if (Array.isArray(l)) guardados = l.filter(s => s && typeof s.url === 'string' && typeof s.nombre === 'string');
  } catch {}
}
function escribirGuardados() {
  if (!PRUEBA) { try { fs.writeFileSync(archivoGuardados(), JSON.stringify(guardados, null, 2)); } catch {} }
}
// Para saber si dos direcciones son la misma: sin "www.", sin barra final y sin el #. A
// diferencia de la de la extensión, cuenta el puerto (dos sitios en la misma máquina son dos).
const claveDe = (u) => {
  try { const x = new URL(u); return (x.host.replace(/^www\./, '') + x.pathname.replace(/\/+$/, '') + x.search).toLowerCase(); }
  catch { return String(u || '').toLowerCase(); }
};
const nombreDeUrl = (url) => { try { return new URL(/^[a-z][a-z0-9+.-]*:/i.test(url) ? url : 'https://' + url).hostname.replace(/^www\./, ''); } catch { return ''; } };

// Suma links a la lista. `sitio` es uno solo ({nombre, url}); `texto`, una lista pegada como
// venga (la lee leerLista, de la extensión) o el archivo que exporta la extensión (.json).
// Los que ya estaban no se repiten. Devuelve { lista, agregados, repetidos }.
function guardarLinks({ texto, sitio } = {}) {
  let leidos = [], repetidos = 0;
  if (sitio) {
    const r = sitios.normalizarSitio({ ...sitio, nombre: String(sitio.nombre || '').trim() || nombreDeUrl(sitio.url) });
    if (!r.ok) throw new Error(r.error);
    leidos = [r.sitio];
  } else {
    let json = null;
    try { json = JSON.parse(texto); } catch {}
    const exportados = Array.isArray(json) ? json : Array.isArray(json?.misSitios) ? json.misSitios : null;
    if (exportados) leidos = exportados.map(s => sitios.normalizarSitio(s)).filter(r => r.ok).map(r => r.sitio);
    else ({ sitios: leidos, repetidos } = sitios.leerLista(texto));
    if (!leidos.length) throw new Error('No encontré ningún link en lo que pegaste.');
  }
  const tengo = new Set(guardados.map(s => claveDe(s.url)));
  let agregados = 0;
  for (const s of leidos) {
    const clave = claveDe(s.url);
    if (tengo.has(clave)) { repetidos++; continue; }
    tengo.add(clave);
    guardados.push({ nombre: s.nombre, url: s.url, descripcion: s.descripcion || '', tipo: s.tipo || 'mixto', idiomas: s.idiomas || [] });
    agregados++;
  }
  if (agregados) escribirGuardados();
  return { lista: guardados, agregados, repetidos };
}
// Quita de la lista las direcciones que se pasen, o todas con 'todos'
function quitarLinks(urls) {
  const fuera = urls === 'todos' ? null : new Set((Array.isArray(urls) ? urls : [urls]).map(u => claveDe(u)));
  guardados = fuera ? guardados.filter(s => !fuera.has(claveDe(s.url))) : [];
  escribirGuardados();
  return guardados;
}

// ── Sesión de las páginas web ────────────────────────
let armador = null, refererActual = '';
function prepararSesion() {
  const ses = session.fromPartition(PARTICION);
  ses.setPermissionRequestHandler((_wc, _permiso, cb) => cb(false));       // ni cámara, ni avisos, ni ubicación
  ses.on('will-download', (e) => e.preventDefault());                       // una página no puede bajar nada por su cuenta
  // Al bajar las imágenes se manda el Referer que mandaría el navegador desde el capítulo:
  // hay servidores de imágenes que sin eso contestan 403.
  ses.webRequest.onBeforeSendHeaders((d, cb) => {
    if (armador && !armador.isDestroyed() && d.webContentsId === armador.webContents.id && refererActual && /^https?:/i.test(d.url)) {
      try {
        const pagina = new URL(refererActual);
        d.requestHeaders.Referer = new URL(d.url).origin === pagina.origin ? pagina.href : pagina.origin + '/';
      } catch {}
    }
    // Con el proxy de prueba en uso, lo de ese sitio se pide sin caché (0.10.4): si no, el armador
    // toma de la caché las imágenes que la página ya bajó, y el proxy no las puede cortar. Sin el
    // proxy no se toca nada: las imágenes se pueden cachear como siempre.
    if (proxyActual && d.url.startsWith(proxyActual.proxy + '/')) {
      d.requestHeaders['Cache-Control'] = 'no-cache';
      d.requestHeaders.Pragma = 'no-cache';
    }
    cb({ requestHeaders: d.requestHeaders });
  });
  // Cuando una página contesta "esperá" (429) o "ahora no" (503), se anota cuánto pide esperar
  // (Retry-After): de la navegación solo llega el código (y si la respuesta vino sin cuerpo, ni eso:
  // Chromium muestra su página de error), y la cola lo necesita para no volver a pedirle antes de
  // tiempo. Lo mismo con las imágenes que carga la página: una imagen rota no dice por qué, y sin
  // esto un capítulo con la mitad de las páginas en 503 se guardaba con las que cargaron, como si
  // estuviera entero. Cuáles de esas cuentan lo decide bajar (imagenQuePidioEsperar).
  ses.webRequest.onHeadersReceived((d, cb) => {
    if (d.statusCode === 429 || d.statusCode === 503) {
      const k = Object.keys(d.responseHeaders || {}).find(h => h.toLowerCase() === 'retry-after');
      const retryAfter = k ? String([].concat(d.responseHeaders[k])[0] || '') : '';
      if (d.resourceType === 'mainFrame') pedidoDeEspera.set(d.webContentsId, { status: d.statusCode, retryAfter });
      else if (d.resourceType === 'image' && d.webContentsId && !(armador && !armador.isDestroyed() && d.webContentsId === armador.webContents.id)) {
        (imagenesEnEspera.get(d.webContentsId) || imagenesEnEspera.set(d.webContentsId, []).get(d.webContentsId)).push({ url: d.url, status: d.statusCode, retryAfter });
      }
    }
    cb({});
  });
}
const pedidoDeEspera = new Map();        // id de la página → { status, retryAfter } de su navegación, si fue 429 o 503
let ultimaDeteccion = null;              // la última vez que una página pidió esperar: { status, via } (para las pruebas)
const ventanasDePaginas = new Set();     // las ventanas ocultas de páginas abiertas ahora (para las pruebas)
let demoraDeGuardado = 0;                // solo en las pruebas: una espera antes de escribir cada archivo del armador
let estropearEscritos = 0;               // (0.12.0) solo en las pruebas: cuántos archivos del armador quedan con un byte cambiado
const imagenesEnEspera = new Map();      // id de la página → [{ url, status, retryAfter }] de las imágenes que contestaron 429 o 503

// De las imágenes que la página pidió y el sitio contestó con 429 o 503, la que cuenta: una de la
// carpeta de las páginas del capítulo que no quedó entre ellas. Si después cargó, no faltó; si es
// de otra carpeta (un aviso, la tapa de un "relacionado", aunque sea del mismo sitio), no es del
// capítulo. Sin ninguna página, cualquiera. null si no hay.
// (fase 2) ¿Es la misma imagen? La misma dirección, aunque la página le haya agregado algo a la consulta para volver
// a pedirla: mismo sitio y ruta, y cada dato de la consulta de `a` también en la de `b` (mismaImagen del service
// worker de la extensión: así "imagen.php?cap=7&p=3" no es la de p=1)
function mismaImagen(a, b) {
  if (!a || !b) return false;
  if (a === b) return true;
  try {
    const x = new URL(a), y = new URL(b);
    if (x.origin !== y.origin || x.pathname !== y.pathname) return false;
    for (const [k, v] of x.searchParams) if (!y.searchParams.getAll(k).includes(v)) return false;
    return true;
  } catch { return false; }
}
function imagenQuePidioEsperar(id, urls) {
  const fallas = imagenesEnEspera.get(id) || [];
  if (!fallas.length) return null;
  const tengo = new Set(urls || []);
  const carpeta = (u) => String(u).split(/[?#]/)[0].replace(/[^/]*$/, '');
  const cuenta = new Map();
  for (const u of urls || []) cuenta.set(carpeta(u), (cuenta.get(carpeta(u)) || 0) + 1);
  const principal = [...cuenta].sort((a, b) => b[1] - a[1])[0]?.[0] || '';
  return fallas.find(x => !tengo.has(x.url) && (!principal || carpeta(x.url) === principal)) || null;
}

// ── Tapas ────────────────────────────────────────────
// La miniatura de la imagen que acompaña a un título, para mostrarla en la lista. Se pide
// con la sesión de las páginas (sus cookies y su caché: la página ya la bajó al abrirse) y
// con el Referer que mandaría el navegador. Vuelve como una dirección data: chica, que es
// lo único que la interfaz puede mostrar: no carga nada de internet por su cuenta.
const TAPA_ANCHO = 240, TAPA_MAX = 6 * 1024 * 1024, TAPAS_A_LA_VEZ = 4, TAPAS_EN_MEMORIA = 3000;
const tapas = new Map();          // dirección de la imagen → promesa de su miniatura
let tapasEnCurso = 0;
const tapasEnEspera = [];
async function bajarTapa(url, pagina) {
  let referer = '';
  try { const p = new URL(pagina); referer = new URL(url).origin === p.origin ? p.href : p.origin + '/'; } catch {}
  const r = await session.fromPartition(PARTICION).fetch(url, { headers: referer ? { Referer: referer } : {}, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`La imagen respondió HTTP ${r.status}`);
  const tipo = String(r.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  if (!/^image\/(?:jpeg|png|webp|gif|avif|bmp)$/.test(tipo)) throw new Error('No es una imagen');
  const datos = Buffer.from(await r.arrayBuffer());
  if (datos.length > TAPA_MAX) throw new Error('La imagen es demasiado grande');
  const img = nativeImage.createFromBuffer(datos);          // sabe leer JPG y PNG
  if (!img.isEmpty()) {
    const chica = img.getSize().width > TAPA_ANCHO ? img.resize({ width: TAPA_ANCHO, quality: 'good' }) : img;
    return 'data:image/jpeg;base64,' + chica.toJPEG(82).toString('base64');
  }
  if (datos.length > 1024 * 1024) throw new Error('La imagen es demasiado grande');
  return `data:${tipo};base64,` + datos.toString('base64');   // WebP y demás: van como vienen
}
function tapa(url, pagina) {
  if (!/^https?:\/\//i.test(url || '')) return Promise.reject(new Error('La dirección de la imagen no es válida'));
  if (tapas.has(url)) return tapas.get(url);
  // De a pocas por vez, para no cargar al sitio
  const p = new Promise((res, rej) => {
    const correr = () => {
      tapasEnCurso++;
      bajarTapa(url, pagina).then(res, rej).finally(() => { tapasEnCurso--; tapasEnEspera.shift()?.(); });
    };
    tapasEnCurso < TAPAS_A_LA_VEZ ? correr() : tapasEnEspera.push(correr);
  });
  p.catch(() => tapas.delete(url));                           // la que falló se puede volver a pedir
  if (tapas.size >= TAPAS_EN_MEMORIA) tapas.delete(tapas.keys().next().value);
  tapas.set(url, p);
  return p;
}

// (fase 2) Pedir de verdad unas imágenes desde una página: para verificar una secuencia armada con el molde
// (verificarSecuencia, de la extensión) antes de usarla. Con la sesión de las páginas (sus cookies, y el proxy de
// prueba si lo hay), el Referer de esa página y "Accept: image/*", como el armador. De cada una: qué imagen es y su
// firma (para saber si dos direcciones dan lo mismo). Solo lo puede pedir una ventana de página.
// (0.12.4) Es el `traer` de la extensión, el mismo código: el offscreen.js generado se carga una vez acá, en el
// proceso principal, en un contexto aparte (vm), con un fetch que pide con la sesión de las páginas y el Referer de
// la página que preguntó. De ahí salen los reintentos y las esperas de cada dirección (fetchRetry, con el ritmo de
// Ajustes), el corte (cuando una dirección queda en falla por un 429 —el segundo sin cabecera, o las esperas de una
// cabecera agotadas—, no se pide ninguna más de ese sitio: las que no se piden vuelven en su lugar y en su orden con
// "no se pidió: el sitio pidió esperar" y esperar: true; las de otro sitio siguen; un 503 que agota sus esperas no
// corta; las que quedaron en falla por un 429 o un 503 llevan esperar: true y su status) y el freno que pasa de un
// pedido al siguiente: el Map por sitio de ese offscreen.js (frenoEntrePedidos), que vive en este proceso mientras
// el programa esté abierto, con su poda (lo vencido, al leer y al escribir) y su tope de 50 sitios (FRENO_TOPE). Lo
// que pone cada pedido queda anotado ahí, y lo que dejaron los anteriores se respeta antes de la primera dirección.
// (En la extensión el documento offscreen se cierra cuando no tiene trabajo y hace falta postergarlo; acá no.)
const refererDe = new Map();            // dirección → el Referer con que se pide (lo pone cada pedido mientras dura)
let verificador = null;
function verificadorDe() {
  if (verificador) return verificador;
  const ses = session.fromPartition(PARTICION);
  const ctx = vm.createContext({
    MR_AJUSTES: ajustes, console, URL, AbortController, setTimeout, clearTimeout, TextEncoder, TextDecoder,
    fetch: (url, init = {}) => {
      const referer = refererDe.get(String(url));
      return ses.fetch(url, { ...init, headers: { ...(init.headers || {}), ...(referer ? { Referer: referer } : {}) } });
    },
  });
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'generado', 'offscreen.js'), 'utf8'), ctx, { filename: 'generado/offscreen.js' });
  const de = (nombre) => vm.runInContext(`typeof ${nombre} === 'undefined' ? undefined : ${nombre}`, ctx);
  verificador = { traer: de('traer'), freno: de('frenoEntrePedidos'), anotar: de('anotarFreno'), podar: de('podarFreno') };
  if (!verificador.traer || !verificador.freno) { verificador = null; throw new Error('El offscreen.js generado no trae traer ni su freno (¿una extensión anterior a la 2.11.9?)'); }
  return verificador;
}
// Hasta 20 direcciones; las que no son web vuelven con su error, en su lugar. Lo usan pagina:traer y las pruebas.
async function traerDirecciones(urls, pagina) {
  const lista = (Array.isArray(urls) ? urls : []).slice(0, 20).map(String);
  const validas = lista.filter(esWeb);
  const v = verificadorDe();
  const puestas = [];
  for (const url of validas) {
    let referer = '';
    try { const p = new URL(pagina); referer = new URL(url).origin === p.origin ? p.href : p.origin + '/'; } catch {}
    if (referer && !refererDe.has(url)) { refererDe.set(url, referer); puestas.push(url); }
  }
  let r = [];
  try { r = validas.length ? await v.traer(validas, { ritmo: config.ritmo }) : []; }
  finally { for (const u of puestas) refererDe.delete(u); }
  let k = 0;
  return lista.map(url => (esWeb(url) ? { ...r[k++] } : { url, error: 'dirección no válida' }));
}
ipcMain.handle('pagina:traer', async (e, { urls, pagina } = {}) => {
  const win = BrowserWindow.fromWebContents(e.sender);
  if (!win || !ventanasDePaginas.has(win.id)) return [];
  return traerDirecciones(urls, pagina);
});
// (0.12.4) El armado hereda el freno por el pedido, no por el Map: el armador es otra ventana, con su propio
// offscreen.js. Le va lo vigente (por sitio, los milisegundos que faltan) y devuelve lo que puso, que se anota acá con
// la misma poda y el mismo tope. Así lo que dejó una verificación cortada vale para el armado, y al revés.
function frenoVigente() {
  const v = verificadorDe();
  v.podar();
  const ahora = Date.now(), out = {};
  for (const [sitio, hasta] of v.freno) if (hasta > ahora) out[sitio] = hasta - ahora;
  return out;
}
function anotarFrenoPuesto(puesto) {
  if (!puesto || typeof puesto !== 'object') return;
  const v = verificadorDe(), ahora = Date.now();
  for (const [sitio, ms] of Object.entries(puesto)) if (sitio && Number.isFinite(+ms) && +ms > 0) v.anotar(sitio, ahora + Math.round(+ms));
}

// ── Páginas en ventanas ocultas ──────────────────────
const pendientes = new Map();
let seq = 0;
ipcMain.on('mr:res', (_e, m) => {
  const p = pendientes.get(m?.id);
  if (!p) return;
  pendientes.delete(m.id);
  clearTimeout(p.t);
  p.limpiar();
  if (m.ok) return p.res(m.valor);
  // La pila es la de la página, no la de esta línea: con la de acá, un error de allá parece de main.js
  const error = new Error(m.error || 'Error en la página');
  if (m.pila) error.stack = m.pila;
  p.rej(error);
});

function pedir(win, cmd, args = {}, ms = 60000) {
  return new Promise((res, rej) => {
    if (win.isDestroyed()) return rej(new Error('La página se cerró'));
    const id = ++seq, wc = win.webContents;
    // Si la ventana se cierra antes de contestar (porque se canceló o se reintentó el capítulo), el
    // pedido falla en el acto, en vez de esperar el tiempo máximo (0.10.4)
    const alCerrar = () => { const p = pendientes.get(id); if (p) { pendientes.delete(id); clearTimeout(p.t); rej(new Error('La página se cerró')); } };
    wc.once('destroyed', alCerrar);
    const limpiar = () => { if (!wc.isDestroyed()) wc.removeListener('destroyed', alCerrar); };
    const t = setTimeout(() => { pendientes.delete(id); limpiar(); rej(new Error('La página no respondió')); }, ms);
    pendientes.set(id, { res, rej, t, limpiar });
    wc.send('mr:cmd', { id, cmd, args });
  });
}

// Abre la dirección en una ventana oculta y espera a que termine de armarse (los sitios que
// dibujan la página con JavaScript tardan un poco más que la carga). `alCrear` recibe la ventana
// apenas se crea: así un capítulo que se cancela o se reintenta la puede cerrar aunque todavía
// esté cargando (0.10.4).
async function abrirPagina(url, alCrear) {
  if (!/^https?:\/\//i.test(url || '')) throw new Error('La dirección tiene que empezar con http:// o https://');
  const win = new BrowserWindow({
    show: false, width: 1280, height: 900,
    webPreferences: {
      offscreen: true,                           // dibuja sin mostrarse: la carga diferida de imágenes funciona
      sandbox: true, contextIsolation: true, nodeIntegration: false, backgroundThrottling: false,
      partition: PARTICION, preload: path.join(__dirname, '..', 'generado', 'pagina.js'),
    },
  });
  if (alCrear) alCrear(win);
  ventanasDePaginas.add(win.id);
  const idVentana = win.id;
  win.once('closed', () => ventanasDePaginas.delete(idVentana));
  try {
    const wc = win.webContents, id = wc.id;
    wc.once('destroyed', () => { pedidoDeEspera.delete(id); imagenesEnEspera.delete(id); });
    wc.setAudioMuted(true);
    wc.setFrameRate(10);
    wc.setWindowOpenHandler(() => ({ action: 'deny' }));
    let codigo = 0;
    wc.on('did-navigate', (_e, _u, c) => { codigo = c; });

    let vencio = false;
    const limite = setTimeout(() => { vencio = true; if (!wc.isDestroyed()) wc.stop(); }, 45000);
    // Un 429 o un 503 no es una página rota: el sitio pidió esperar. El error lleva cuánto
    // (`esperar`), que es lo que mira la cola antes de pedirle otra cosa a ese sitio.
    // `via`: por dónde se supo (para las pruebas): la navegación con su código, o una carga que falló
    const pidioEsperar = (status, via) => {
      ultimaDeteccion = { status, via };
      return Object.assign(new Error(`La página respondió HTTP ${status}: el sitio pidió esperar`), { esperar: { status, retryAfter: pedidoDeEspera.get(id)?.retryAfter || '' } });
    };
    try {
      await win.loadURL(url).catch((e) => {
        if (/ERR_ABORTED/.test(e.message)) return;
        // Preventivo (0.10.4): si la carga falla pero la respuesta que se vio fue un 429 o un 503,
        // es que el sitio pidió esperar. En Electron 45.4.1 no pasa: un 429 o un 503 sin cuerpo
        // (también con Content-Length: 0) llega como una navegación con su código, y lo ve el
        // control de abajo. Queda por si otra versión de Chromium vuelve a darlo como carga fallida.
        if (pedidoDeEspera.has(id)) throw pidioEsperar(pedidoDeEspera.get(id).status, 'carga fallida');
        throw new Error(mensajeDeCarga(e));
      });
    } finally { clearTimeout(limite); }
    if (win.isDestroyed()) throw new Error('La página se cerró');          // se canceló o se reintentó mientras cargaba
    if (codigo === 429 || codigo === 503) throw pidioEsperar(codigo, 'navegación');
    if (codigo >= 400) throw new Error(`La página respondió HTTP ${codigo}`);

    if (vencio && !(await armada(win))) throw new Error('La página tardó demasiado en cargar');
    else if (!vencio) await armada(win);
    if (win.isDestroyed()) throw new Error('La página se cerró');
    return win;
  } catch (e) {
    if (!win.isDestroyed()) win.destroy();
    throw e;
  }
}
// Espera a que la página termine de armarse: la misma cantidad de imágenes y de links en
// tres consultas seguidas. Devuelve lo último que contó ('' si la página nunca contestó).
async function armada(win) {
  let antes = '', iguales = 0;
  for (let i = 0; i < 24 && iguales < 3; i++) {
    await espera(500);
    if (win.isDestroyed()) return '';                       // se cerró (cancelado o reintentado): no hay nada que esperar
    const c = await pedir(win, 'contar', {}, 8000).catch(() => null);
    const ahora = c ? `${c.imagenes}/${c.links}/${c.listo}` : '';
    iguales = c && c.listo && ahora === antes ? iguales + 1 : 0;
    antes = ahora;
  }
  return antes;
}

function mensajeDeCarga(e) {
  const m = String(e.message || e);
  if (/ERR_NAME_NOT_RESOLVED/.test(m)) return 'No encontré ese sitio (revisá la dirección)';
  if (/ERR_INTERNET_DISCONNECTED|ERR_NETWORK_CHANGED/.test(m)) return 'No hay conexión';
  if (/ERR_CONNECTION_|ERR_TIMED_OUT|ERR_ADDRESS_UNREACHABLE/.test(m)) return 'El sitio no respondió';
  if (/ERR_CERT_/.test(m)) return 'El certificado del sitio no es válido';
  return 'No se pudo abrir la página (' + (m.match(/ERR_[A-Z_]+/)?.[0] || m) + ')';
}

// Qué hay en una página: si es un capítulo y qué listas de links tiene
async function analizar(url, conocidas = []) {
  const win = await abrirPagina(url);
  try { return await pedir(win, 'explorar', { conocidas }, 90000); }
  finally { win.destroy(); }
}

// Busca `texto` con el buscador del propio sitio y devuelve lo mismo que `analizar`, con los
// resultados como listas. Hay dos formas, según lo que el explorador encontró en la página:
//   plantilla  una dirección con {q} donde va lo buscado (un formulario, o la que declara el sitio)
//   pagina     la página que tiene un cuadro de búsqueda suelto: se abre, se escribe ahí y se da
//              Enter. Si los resultados aparecen sin cambiar de página, son los links nuevos.
// `conocidas`: ids de las listas de títulos ya vistas en el sitio; con eso un resultado solo
// también arma lista.
async function buscarEnSitio({ plantilla, pagina, texto, conocidas } = {}) {
  texto = String(texto || '').replace(/\s+/g, ' ').trim().slice(0, 120);
  if (!texto) throw new Error('Escribí qué querés buscar');
  conocidas = Array.isArray(conocidas) ? conocidas.map(String).slice(0, 200) : [];
  if (plantilla) {
    plantilla = String(plantilla);
    if (!/^https?:\/\//i.test(plantilla) || !plantilla.includes('{q}')) throw new Error('El buscador de este sitio no se puede usar desde acá');
    return analizar(plantilla.split('{q}').join(encodeURIComponent(texto)), conocidas);
  }
  const win = await abrirPagina(String(pagina || ''));
  try {
    // (si al dar Enter la página cambia, puede que la respuesta no llegue: no importa)
    await pedir(win, 'buscar', { texto }, 8000).catch((e) => { if (/No encontré/.test(e.message)) throw e; });
    await espera(1200);
    await armada(win);
    return await pedir(win, 'explorar', { conocidas, soloNuevos: true }, 90000);
  } finally { win.destroy(); }
}

// Sigue la paginación de un listado desde `url`: lee hasta `max` páginas, de a una y con una
// pausa entre ellas, y junta sus listas (las que tienen la misma forma se suman, sin repetir).
// Devuelve { listas, siguiente, paginas }: `siguiente` queda con la dirección para seguir
// más tarde, o vacío si se llegó al final.
async function seguir(url, max = 10, conocidas = []) {
  const juntas = new Map(), leidas = new Set(), ids = new Set(conocidas);
  let siguiente = String(url || ''), paginas = 0;
  while (siguiente && paginas < max && !leidas.has(siguiente)) {
    leidas.add(siguiente);
    if (paginas) await espera(PRUEBA ? 50 : 1000);
    avance(`Leyendo la página ${paginas + 1} de hasta ${max}…`);
    const r = await analizar(siguiente, [...ids]);
    paginas++;
    let nuevos = 0;
    for (const l of r.listas) {
      ids.add(l.id);
      if (!juntas.has(l.id)) juntas.set(l.id, { ...l, items: [], vistos: new Set() });
      const j = juntas.get(l.id);
      for (const i of l.items) if (!j.vistos.has(i.url)) { j.vistos.add(i.url); j.items.push(i); nuevos++; }
    }
    siguiente = r.siguiente;
    if (!nuevos) { siguiente = ''; break; }           // una página sin nada nuevo: se terminó (o da vueltas)
  }
  return { listas: [...juntas.values()].map(({ vistos, ...l }) => l), siguiente: leidas.has(siguiente) ? '' : siguiente, paginas };
}
function avance(texto) { if (ui && !ui.isDestroyed()) ui.webContents.send('avance', texto); }

// ── Armado de archivos ───────────────────────────────
const trabajos = new Map();          // jobId → { carpeta, progreso }

async function prepararArmador() {
  if (armador && !armador.isDestroyed()) return armador;
  armador = new BrowserWindow({
    show: false,
    webPreferences: {
      sandbox: true, contextIsolation: true, nodeIntegration: false, backgroundThrottling: false,
      partition: PARTICION,                       // las mismas cookies que las páginas
      webSecurity: false,                         // carga solo armador.html (local) y tiene que leer imágenes de cualquier sitio
      preload: path.join(__dirname, 'armador', 'preload_armador.js'),
    },
  });
  await armador.loadFile(path.join(__dirname, 'armador', 'armador.html'));
  return armador;
}

// (fase 2: `espera`, los segundos que el armador va a esperar porque el sitio lo pidió para una imagen)
ipcMain.on('armador:progreso', (_e, m) => trabajos.get(m?.jobId)?.progreso(m.done, m.total, m.espera || 0));
// El crudo del trabajo (0.12.0): el armador pregunta por cada página antes de pedirla al sitio, y guarda
// cada una que le llega bien. Lo de un trabajo que ya no está (cortado) no se lee ni se guarda.
// Solo imágenes: un sitio puede contestar bien (200) con una página de error o de "probá más tarde" en lugar de
// la imagen; eso no se guarda, y si quedó guardado de antes, se saca y se vuelve a pedir. (Hasta la revisión del
// 07-12-2026 se guardaba igual, y cada reintento volvía a armar el capítulo con esa página de error.)
const delArmador = (e, jobId) => { const t = trabajos.get(jobId); return t && t.crudo && armador && e.sender === armador.webContents ? t : null; };
ipcMain.handle('armador:crudo-leer', async (e, { jobId, url }) => {
  const t = delArmador(e, jobId);
  if (!t) return null;
  const b = await crudo.leer(t.crudo, String(url || ''));
  if (!b) return null;
  // (fase 2: tampoco una imagen cortada: si quedó de antes, el armador la vuelve a pedir al sitio)
  if (!integridad.cabeceraDeImagen(b) || imagenCortada(b)) { await crudo.quitar(t.crudo, String(url || '')); return null; }
  t.delCrudo++;
  return new Uint8Array(b.buffer, b.byteOffset, b.byteLength);
});
ipcMain.handle('armador:crudo-guardar', async (e, { jobId, url, bytes }) => {
  const t = delArmador(e, jobId);
  if (!t || !bytes || !bytes.byteLength) return false;
  const b = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  // (fase 2: una imagen cortada no se guarda en el crudo: el armador la vuelve a pedir, y si el sitio la sirve así, la
  // acepta "cortada en el sitio" sin pasar por acá otra vez)
  if (!integridad.cabeceraDeImagen(b) || imagenCortada(b)) return false;
  if (!(await crudo.guardar(t.crudo, String(url || ''), b))) return false;
  t.alCrudo++;
  return true;
});
ipcMain.handle('armador:guardar', async (e, { jobId, rel, bytes }) => {
  const t = trabajos.get(jobId);
  if (!t || !armador || e.sender !== armador.webContents) throw new Error('Trabajo desconocido');
  // (cada escritura en curso queda anotada: si el trabajo se corta, armar espera a que terminen
  // y se borren antes de devolver el control)
  const escribiendo = guardarDelArmador(t, jobId, rel, bytes);
  t.enCurso.add(escribiendo);
  try { return await escribiendo; } finally { t.enCurso.delete(escribiendo); }
});
async function guardarDelArmador(t, jobId, rel, bytes) {
  const base = path.resolve(t.carpeta);
  let destino = path.resolve(base, ...String(rel).split('/'));
  if (!destino.startsWith(base + path.sep)) throw new Error('Nombre de archivo no válido');
  // Las páginas sueltas de un trabajo van a una carpeta suya: si la del capítulo ya tiene algo (otra bajada, con
  // "saltear" apagado), a "nombre (1)", como un PDF que ya existe. (Hasta la revisión del 07-12-2026 se mezclaban
  // con las de antes como "pagina_001 (1).jpg": la verificación contaba las viejas, y "Reintentar" las borraba.)
  if (esPaginaSuelta(destino)) {
    const dir = path.dirname(destino);
    let suya = t.carpetas.get(dir);
    if (!suya) {
      suya = dir;
      for (let n = 1; ocupada(suya); n++) suya = `${dir} (${n})`;
      t.carpetas.set(dir, suya);
    }
    destino = path.join(suya, path.basename(destino));
  }
  await fs.promises.mkdir(path.dirname(destino), { recursive: true });
  if (PRUEBA && demoraDeGuardado) {
    await espera(demoraDeGuardado);
    if (!trabajos.has(jobId)) {
      if (esPaginaSuelta(destino)) { try { fs.rmdirSync(path.dirname(destino)); } catch {} }      // (la carpeta recién creada, si quedó vacía)
      throw new Error('El trabajo se cortó');
    }
  }
  // Si ya existe, no se pisa: "nombre (1).pdf", como hace el navegador
  const { dir, name, ext } = path.parse(destino);
  for (let n = 1; fs.existsSync(destino); n++) destino = path.join(dir, `${name} (${n})${ext}`);
  const datos = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  await fs.promises.writeFile(destino, datos);
  const escrito = path.relative(base, destino).split(path.sep).join('/');
  // (si mientras se escribía se cortó el trabajo, lo escrito sobra: se borra)
  if (!trabajos.has(jobId)) { borrarEscritos(base, [escrito]); throw new Error('El trabajo se cortó'); }
  t.escritos.push(escrito);
  // (0.12.0) El SHA-1 de lo que armó el armador: al verificar, lo que quedó en el disco tiene que dar lo mismo
  t.hashes[escrito] = sha1(datos);
  // (solo en las pruebas: el disco que falla al escribir, con un byte cambiado en el medio del archivo)
  if (PRUEBA && estropearEscritos > 0 && !esPaginaSuelta(destino)) {
    estropearEscritos--;
    const fd = fs.openSync(destino, 'r+'), medio = Math.floor(datos.length / 2);
    try { fs.writeSync(fd, Buffer.from([datos[medio] ^ 0xff]), 0, 1, medio); } finally { fs.closeSync(fd); }
  }
  return { rel: escrito };
}
const sha1 = (b) => crypto.createHash('sha1').update(b).digest('hex');
// ¿Hay algo con ese nombre que no sea una carpeta vacía? (un archivo que se llame así también la ocupa)
const ocupada = (d) => { try { return !fs.statSync(d).isDirectory() || fs.readdirSync(d).length > 0; } catch { return false; } };

// Baja las páginas una vez y escribe lo pedido en carpeta/ruta.pdf, .cbz y/o carpeta/ruta/pagina_NNN.ext.
// `intento` (el de un capítulo de la cola): ahí queda cómo cortar este trabajo (0.10.4).
// (0.12.0) `crudo`: la carpeta del crudo del capítulo (las páginas que ya están no se piden, y las que
// llegan se guardan ahí). `rutaIncompleta`: dónde se escribe si faltan páginas (con el sufijo), y
// `faltanAntes`, si ya se sabe que faltan; `rutaFija`: el nombre de paso de una reparación.
// Devuelve lo del armador más `hashes` (relativa → SHA-1 de lo escrito) y cuántas páginas salieron del
// crudo (`delCrudo`) y cuántas se guardaron en él (`alCrudo`).
async function armar({ urls, formatos, ruta, meta, carpeta, referer, crudo: dirCrudo, rutaIncompleta, rutaFija, faltanAntes }, progreso, intento) {
  const win = await prepararArmador();
  const jobId = crypto.randomUUID();
  const trabajo = { carpeta, progreso: progreso || (() => {}), escritos: [], enCurso: new Set(), crudo: dirCrudo || '', hashes: {}, delCrudo: 0, alCrudo: 0,
                    carpetas: new Map() };          // (la carpeta de las páginas sueltas → la que usa este trabajo)
  trabajos.set(jobId, trabajo);
  refererActual = referer || '';
  let alCortar = null;
  const cortado = new Promise((_, rej) => { alCortar = rej; });
  cortado.catch(() => {});
  if (intento) intento.trabajo = { jobId, cortar: () => alCortar(new Error('Se cortó')) };
  try {
    // soloEntero: si una página queda afuera porque el sitio pidió esperar (429 o 503), el armador
    // corta ahí y no arma nada (como en los lotes de la extensión): nada queda a medias
    // (0.12.4) freno: el vigente, por sitio, en milisegundos que faltan (lo que dejaron la verificación de direcciones y
    // los armados de antes); vuelve lo que el armado puso (frenoPuesto). ritmo: el de Ajustes (la espera ante un 429 sin cabecera)
    const msg = { urls, formats: formatos, title: ruta.split('/').pop(), meta, jobId, path: ruta, soloEntero: true,
                  rutaIncompleta: rutaIncompleta || '', rutaFija: rutaFija || '', faltanAntes: !!faltanAntes,
                  freno: frenoVigente(), ritmo: config.ritmo };
    const corriendo = win.webContents.executeJavaScript(`armar(${JSON.stringify(msg)})`, true);
    corriendo.catch(() => {});                       // (si se cortó, lo que conteste después no importa)
    const r = await Promise.race([corriendo, cortado]);
    if (r) anotarFrenoPuesto(r.frenoPuesto);
    // Si no se pudo armar nada llega { error, esperar } en vez de un Error (que al cruzar de la
    // ventana a este proceso pierde lo que lleve de más): acá vuelve a ser uno, con su `esperar`
    if (r && r.error) throw Object.assign(new Error(r.error), { esperar: r.esperar || null, delCrudo: trabajo.delCrudo, alCrudo: trabajo.alCrudo });
    return { ...r, hashes: trabajo.hashes, delCrudo: trabajo.delCrudo, alCrudo: trabajo.alCrudo };
  } finally {
    // Si se cortó con un archivo a medio escribir, se espera a que esa escritura termine y se borre
    // (lo hace armador:guardar): el intento que sigue recién sale con la carpeta limpia. Sin corte no
    // queda ninguna en curso: el armador espera cada una antes de terminar.
    await Promise.allSettled([...trabajo.enCurso]);
    trabajos.delete(jobId);
    refererActual = '';
    if (intento && intento.trabajo?.jobId === jobId) intento.trabajo = null;
  }
}

// Borra lo que un intento escribió (rutas relativas a `carpeta`). Si eran las imágenes sueltas de un
// capítulo y su carpeta quedó vacía, también esa carpeta: un capítulo cortado no deja nada suyo.
const esPaginaSuelta = (p) => /^pagina_\d+\./.test(path.basename(p));
function borrarEscritos(carpeta, rels) {
  const carpetas = new Set();
  for (const rel of rels || []) {
    const p = path.join(carpeta, ...String(rel).split('/'));
    try { fs.rmSync(p, { force: true }); } catch {}
    if (esPaginaSuelta(p)) carpetas.add(path.dirname(p));
  }
  for (const d of carpetas) { try { fs.rmdirSync(d); } catch {} }      // (rmdir solo saca una carpeta vacía)
}

// Corta en el acto el intento en curso de un capítulo de la cola, al cancelarlo o al reintentarlo
// (0.10.4): cierra su ventana, corta lo que esté armando el armador (que se vuelve a crear para el
// que sigue) y borra lo que ese intento alcanzó a escribir. Hasta la 0.10.3 el intento viejo dejaba
// de escribir pero seguía hasta terminar el paso en el que estaba, con su ventana abierta.
function cortarIntento(t) {
  const i = t.intento;
  if (!i || i.cortado) return;
  i.cortado = true;
  if (i.win && !i.win.isDestroyed()) i.win.destroy();
  const trabajo = i.trabajo && trabajos.get(i.trabajo.jobId);
  if (trabajo) {
    trabajos.delete(i.trabajo.jobId);              // lo que el armador mande después ya no se escribe
    borrarEscritos(trabajo.carpeta, trabajo.escritos);
    if (armador && !armador.isDestroyed()) armador.destroy();
    armador = null;
    i.trabajo.cortar();
  }
}

// ── Lo que ya tenés: el disco, tu colección y el registro ──
// Para marcar en las listas lo que ya se bajó y no repetirlo. Se mira en tres lados:
//   · la carpeta de descargas;
//   · las carpetas de "tu colección" (config.bibliotecas): donde guardás lo tuyo, por ejemplo
//     la de Google Drive. Ahí puede estar con otra organización (Mangas/One Piece/…);
//   · el registro de descargas (más abajo): lo que este programa bajó, aunque después lo
//     hayas movido o borrado.
// No se comparan series por parecido: "Dragon Ball" y "Dragon Ball Super" son dos, y tomar
// una por la otra haría saltear capítulos que faltan.
const sinAcentos = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
// De un renglón como "One Piece Capítulo 1134 hace 2 horas", el nombre de la serie
const soloSerie = (texto) => String(texto || '').replace(/\s*(?:[-–—|:·]\s*)?(?:cap[ií]tulo|chapter|cap\.|ch\.|ep\.|#)\s*\d.*$/i, '').replace(/\s+/g, ' ').trim();
// El nombre de una serie sin lo que cambia de un sitio a otro: mayúsculas, acentos, signos y
// palabras de relleno ("manga", "leer", "online", "español")
const claveSerie = (nombre) => sinAcentos(nombre)
  .replace(/\b(?:manga|manhwa|manhua|comics?|leer|read|online|espanol|castellano|spanish|english|ingles|gratis|free)\b/g, ' ')
  .replace(/[^a-z0-9]+/g, '');

// Las carpetas donde se mira: la de descargas primero, después las de la colección
const raices = (carpeta) => [...new Set([carpeta, ...(config.bibliotecas || [])].filter(Boolean).map(p => path.resolve(p)))];
// Las carpetas de una raíz, hasta dos niveles (Mangas/One Piece), por la clave de su nombre.
// Las de la colección se recuerdan un minuto: pueden estar en un disco lento o en la nube.
const indices = new Map();           // raíz → { cuando, porClave }
function carpetasDe(raiz, recordar) {
  const ya = indices.get(raiz);
  if (recordar && ya && Date.now() - ya.cuando < 60000) return ya.porClave;
  const porClave = new Map();
  const anotar = (dir, nombre) => { const k = claveSerie(nombre); if (k) (porClave.get(k) || porClave.set(k, []).get(k)).push(dir); };
  const subcarpetas = (dir) => { try { return fs.readdirSync(dir, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name); } catch { return []; } };
  for (const a of subcarpetas(raiz)) {
    anotar(path.join(raiz, a), a);
    for (const b of subcarpetas(path.join(raiz, a))) anotar(path.join(raiz, a, b), b);
  }
  indices.set(raiz, { cuando: Date.now(), porClave });
  return porClave;
}
// Las carpetas de una serie, en todas las raíces: [{ dir, nombre }] (`nombre` es para mostrar:
// el de la carpeta si está en descargas, o su ruta desde la colección: "Mi unidad/Mangas/One Piece")
// (`mapas` es lo que devuelve mapasDe: se pasa cuando se consultan muchas series seguidas, para
// no volver a listar las carpetas por cada una)
function mapasDe(carpeta) {
  const base = path.resolve(carpeta);
  return raices(carpeta).map(raiz => ({ raiz, propia: raiz === base, porClave: carpetasDe(raiz, raiz !== base) }));
}
function carpetasDeSerie(carpeta, clave, mapas = mapasDe(carpeta)) {
  const lista = [];
  for (const { raiz, propia, porClave } of mapas) {
    for (const dir of porClave.get(clave) || []) {
      const rel = path.relative(raiz, dir).split(path.sep).join('/');
      lista.push({ dir, nombre: propia && !rel.includes('/') ? rel : `${path.basename(raiz) || raiz}/${rel}` });
    }
  }
  // Las que ataste a esta serie a mano, aunque se llamen de otra forma ("Una Pieza" es One Piece)
  for (const dir of config.vinculos[clave] || []) {
    if (!lista.some(c => c.dir === dir) && existe(dir)) lista.push({ dir, nombre: `${path.basename(path.dirname(dir))}/${path.basename(dir)}` });
  }
  return lista;
}
// Carpetas donde se tendría que mirar y hoy no están (un disco sin conectar, Google Drive
// cerrado): con eso a medias, lo que ya tenés no aparece marcado y se puede bajar dos veces.
function sinMirar(carpeta) {
  const faltan = (config.bibliotecas || []).filter(c => !existe(c));
  if (carpeta && !existe(carpeta) && !existe(path.dirname(path.resolve(carpeta)))) faltan.unshift(carpeta);
  return faltan;
}
function vincular(serie, carpeta) {
  const clave = claveSerie(serie);
  if (!clave || !carpeta || !existe(carpeta)) throw new Error('Hace falta el nombre de la serie y una carpeta que exista');
  const v = { ...config.vinculos, [clave]: [...new Set([...(config.vinculos[clave] || []), path.resolve(carpeta)])] };
  return guardarConfig({ vinculos: v }).vinculos[clave];
}
function desvincular(serie) {
  const v = { ...config.vinculos };
  delete v[claveSerie(serie)];
  guardarConfig({ vinculos: v });
  return [];
}
// Carpetas de nombre parecido al de una serie: uno empieza con el otro ("Dragon Ball Super" y
// "Dragon Ball Super Manga Color"). No quiere decir que ya la tengas: es una pista para mirar.
// Nunca se usa para saltear nada.
function parecidas(carpeta, clave, mapas = mapasDe(carpeta)) {
  if (clave.length < 5) return [];
  const nombres = new Map();
  for (const { porClave } of mapas) {
    for (const [k, dirs] of porClave) {
      if (k !== clave && k.length >= 5 && (k.startsWith(clave) || clave.startsWith(k)) && !nombres.has(path.basename(dirs[0]))) nombres.set(path.basename(dirs[0]), dirs[0]);
    }
  }
  const atadas = new Set(config.vinculos[clave] || []);          // las que ya ataste no son "parecidas": son de la serie
  return [...nombres].filter(([, dir]) => !atadas.has(dir)).slice(0, 3).map(([nombre, dir]) => ({ nombre, dir }));
}

// Capítulos de una serie que ya están en el disco: número → qué hay ('pdf', 'cbz', 'imgs').
// Devuelve { porNumero, carpetas, archivos, incompletos }, con las carpetas de la serie que se encontraron.
// (0.12.0) Un archivo con " (incompleto)" en el nombre es de ese capítulo, pero no cuenta en `porNumero`:
// le faltan páginas. `archivos`: número → [{ ruta, tipo, marca }] (todos, con la marca o sin ella), para
// revisarlos por dentro; `incompletos`: los números que tienen alguno marcado. Lo que se está reparando
// (" (reparando)") no cuenta para nada.
const SUFIJO = ' (incompleto)', DE_PASO = ' (reparando)';
// El nombre de un capítulo guardado, sin la extensión, sin el " (1)" que agrega el no pisar y sin la marca
function nombreSinMarcas(nombre) {
  let n = String(nombre).replace(/\.(?:pdf|cbz|cbr|zip|epub)$/i, '').replace(/ \(\d+\)$/, '');
  const marca = n.endsWith(SUFIJO), dePaso = n.endsWith(DE_PASO);
  if (marca) n = n.slice(0, -SUFIJO.length);
  if (dePaso) n = n.slice(0, -DE_PASO.length);
  return { nombre: n, marca, dePaso };
}
function enDisco(carpeta, serie) {
  const clave = claveSerie(serie), porNumero = new Map(), archivos = new Map(), incompletos = new Set();
  if (!clave) return { porNumero, carpetas: [], archivos, incompletos };
  const anotar = (nombre, tipo, ruta) => {
    // El número: el que sigue a "capítulo" o a "#" o, si no, el primero de 3 a 5 cifras ("0012" como
    // los guarda este programa, "012" como vienen muchos cómics), sin contar los que traiga el
    // nombre de la serie ("2001 Nights 0005"), un año entre paréntesis ("(2018)") ni el de un
    // tomo: "Tomo 012" no es el capítulo 12.
    let { nombre: n, marca, dePaso } = nombreSinMarcas(nombre);
    if (dePaso) return;
    if (sinAcentos(n).startsWith(sinAcentos(serie))) n = n.slice(String(serie).length);
    const m = n.match(/(?<![a-záéíóúñ])(?:cap[ií]tulo|chapter|cap\.?|ch\.?|#)\s*(\d{1,5}(?:\.\d+)?)/i) ||
      n.match(/(?<![\d.(])(?<!(?:tomo|vol\.?|volumen|volume|libro|book)\s*)(?<!\b[vt])(\d{3,5}(?:\.\d+)?)(?![\d)])/i);
    if (!m) return;
    const numero = parseFloat(m[1]);
    (archivos.get(numero) || archivos.set(numero, []).get(numero)).push({ ruta, tipo, marca });
    if (marca) { incompletos.add(numero); return; }
    if (!porNumero.has(numero)) porNumero.set(numero, new Set());
    porNumero.get(numero).add(tipo);
  };
  const mirar = (dir, nivel) => {
    let ents = [];
    try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of ents) {
      const ruta = path.join(dir, e.name);
      if (e.isFile()) {
        const ext = path.extname(e.name).toLowerCase();
        if (ext === '.pdf') anotar(e.name, 'pdf', ruta);
        else if (ext === '.cbz' || ext === '.cbr' || ext === '.zip') anotar(e.name, 'cbz', ruta);
      } else if (e.isDirectory()) {
        let suyas = false;                           // ¿es la carpeta de imágenes de un capítulo?
        try { suyas = fs.readdirSync(ruta).some(n => /^pagina_\d+\./.test(n)); } catch {}
        if (suyas) anotar(e.name, 'imgs', ruta);
        else if (nivel < 3) mirar(ruta, nivel + 1);  // una carpeta de saga, de tomo o de año
      }
    }
  };
  const carpetas = carpetasDeSerie(carpeta, clave);
  for (const c of carpetas) mirar(c.dir, 0);
  return { porNumero, carpetas: carpetas.map(c => c.nombre), archivos, incompletos };
}
const tieneTodo = (tipos, f) => !!tipos && (!f.pdf || tipos.has('pdf')) && (!f.cbz || tipos.has('cbz')) && (!f.imgs || tipos.has('imgs'));
// "1–3, 7, 9–12": una lista de números como rangos (los seguidos van juntos)
function enRangos(numeros) {
  const n = [...new Set(numeros)].sort((a, b) => a - b), rangos = [];
  for (const x of n) {
    const ult = rangos[rangos.length - 1];
    if (ult && x - ult[1] <= 1) ult[1] = x; else rangos.push([x, x]);
  }
  return rangesText(rangos);
}

// ── Registro de descargas ──
// Lo que este programa bajó: una entrada por capítulo. Sirve para saber que algo ya se bajó
// aunque ya no esté en la carpeta (lo moviste, lo subiste a otro lado, lo borraste) o aunque
// lo encuentres de nuevo en otro sitio. Vive en descargas.json, al lado de la configuración.
// (0.12.0) Desde la 0.12.0 también lo que salió con páginas de menos (`incompleto`), y de cada capítulo:
// `esperadas` (las que tendría que tener), `paginas` (las que tiene), `faltan` (cuáles, desde 1) y `archivos`
// ({ pdf | cbz | imgs: { ruta, paginas, incompleto } }, con la ruta entera): con eso se sabe qué archivo es
// de qué capítulo, si está corto y qué página es cada una (para no volver a pedir las que están).
let registro = [];          // [{ clave, serie, numero, ruta, formatos, paginas, fecha, url, esperadas, faltan, incompleto, archivos }]
const archivoRegistro = () => path.join(app.getPath('userData'), 'descargas.json');
function leerRegistro() {
  try {
    const l = JSON.parse(fs.readFileSync(archivoRegistro(), 'utf8'));
    if (Array.isArray(l)) registro = l.filter(r => r && typeof r.clave === 'string' && typeof r.serie === 'string');
  } catch {}
}
function escribirRegistro() {
  if (!PRUEBA) { try { fs.writeFileSync(archivoRegistro(), JSON.stringify(registro)); } catch {} }
}
// Anota un capítulo que se terminó de bajar. Si ya estaba (misma serie y número), se actualiza.
// (0.12.0) `archivos`: { pdf | cbz | imgs: ruta entera, o { ruta, incompleto } } de lo que escribió esta
// bajada; los formatos que no escribió quedan como estaban. `incompleto`: le faltan páginas (`faltan`:
// cuáles, desde 1), o no pasó la verificación. Cada archivo guarda las suyas (las que le faltan, si está incompleto).
// (fase 2) `cortadas`: las páginas que el sitio sirve cortadas y se aceptaron así ("cortada en el sitio"): cada archivo
// las anota, y al revisarlo no lo hacen roto.
function anotarDescarga({ serie, numero, ruta, formatos, paginas, url, esperadas, faltan, incompleto, archivos, cortadas }) {
  const clave = claveSerie(serie);
  if (!clave) return;
  const i = registro.findIndex(r => r.clave === clave && (numero != null ? r.numero === numero : r.ruta === ruta));
  const antes = i >= 0 ? registro[i] : null;
  const tipos = Object.keys(formatos).filter(k => formatos[k]);
  const suyos = { ...((antes && antes.archivos) || {}) };
  for (const [tipo, a] of Object.entries(archivos || {})) {
    const x = typeof a === 'string' ? { ruta: a, incompleto: !!incompleto } : a;
    // (`url`: de dónde salió ese archivo; la entrada es por capítulo, y cada formato puede venir de otro sitio)
    suyos[tipo] = { ruta: x.ruta, paginas, incompleto: !!x.incompleto, faltan: x.incompleto ? (faltan || []) : [], url, ...((cortadas || []).length ? { cortadas } : {}) };
  }
  const nueva = { clave, serie, numero, ruta, formatos: [...new Set([...((antes && antes.formatos) || []), ...tipos])], paginas, fecha: new Date().toISOString(), url,
                  esperadas: esperadas || paginas, faltan: incompleto ? (faltan || []) : [], incompleto: Object.values(suyos).some(a => a && a.incompleto), archivos: suyos };
  if (i >= 0) registro[i] = nueva; else registro.push(nueva);
  escribirRegistro();
}
// La entrada del registro de un capítulo (por serie y número, o por su nombre), o null
function entradaDe(serie, numero, ruta) {
  const clave = claveSerie(serie);
  if (!clave) return null;
  return registro.find(r => r.clave === clave && (numero != null ? r.numero === numero : r.ruta === ruta)) || null;
}
const mismaRuta = (a, b) => !!a && !!b && path.resolve(a).toLowerCase() === path.resolve(b).toLowerCase();
// Lo que el registro sabe de un archivo: { tipo, ruta, paginas, incompleto, faltan } si lo escribió este programa, o null
function delRegistro(reg, ruta) {
  if (!reg || !reg.archivos) return null;
  for (const [tipo, a] of Object.entries(reg.archivos)) if (a && mismaRuta(a.ruta, ruta)) return { tipo, ...a };
  return null;
}
// La entrada del registro que tiene anotado ese archivo (por su ruta entera), o null
const entradaDelArchivo = (ruta) => registro.find(r => delRegistro(r, ruta)) || null;
// (fase 2) Las páginas de ese archivo que el sitio sirve cortadas y se aceptaron así al bajarlo
const aceptadasDe = (reg, ruta) => (delRegistro(reg, ruta) || {}).cortadas || [];
// El registro, por serie: cuántos capítulos, de cuál a cuál, cuáles faltan en el medio y cuándo fue el último
function verRegistro() {
  const series = new Map();
  for (const r of registro) {
    if (!series.has(r.clave)) series.set(r.clave, { clave: r.clave, serie: r.serie, numeros: [], sueltos: 0, ultima: '', incompletos: 0 });
    const s = series.get(r.clave);
    if (r.numero != null) s.numeros.push(r.numero); else s.sueltos++;
    if (r.incompleto) s.incompletos++;
    if (r.fecha > s.ultima) { s.ultima = r.fecha; s.serie = r.serie; }
  }
  return [...series.values()].map(s => {
    const n = s.numeros.sort((a, b) => a - b);
    return { clave: s.clave, serie: s.serie, cuantos: n.length + s.sueltos, desde: n.length ? n[0] : null, hasta: n.length ? n[n.length - 1] : null,
             faltan: rangesText(missingRanges(n)), ultima: s.ultima.slice(0, 10), incompletos: s.incompletos };
  }).sort((a, b) => b.ultima.localeCompare(a.ultima) || a.serie.localeCompare(b.serie));
}
function quitarDelRegistro(clave) {
  registro = registro.filter(r => r.clave !== clave);
  escribirRegistro();
  return verRegistro();
}

// Para la lista de capítulos de una serie: cuáles ya están (en el disco o en tu colección),
// cuáles se bajaron alguna vez aunque ya no estén, y cuáles faltan.
// Un capítulo "ya está" si está en cualquier formato: quien lo tiene en CBZ no lo quiere ver
// como faltante por tener tildado PDF. `enOtro` dice, de los que están, cuáles están solo en
// un formato distinto del pedido, y en cuál ("cbz"), para avisarlo en la lista. (Al descargar,
// en cambio, "saltear" sí mira el formato pedido: si tildás uno a propósito, se baja.)
function revisarDisco({ serie, numeros, carpeta, formatos } = {}) {
  const f = { ...config.formatos, ...(formatos || {}) };
  const lista = (Array.isArray(numeros) ? numeros : []).filter(Number.isFinite);
  const { porNumero, carpetas, archivos } = enDisco(carpeta || config.carpeta, String(serie || ''));
  const clave = claveSerie(serie);
  // (lo que se bajó con páginas de menos no cuenta como "se bajó alguna vez": nunca estuvo entero)
  const anotados = new Map(registro.filter(r => clave && r.clave === clave && r.numero != null && !r.incompleto).map(r => [r.numero, r.fecha.slice(0, 10)]));
  // (0.12.0) Incompleto: un capítulo que solo está con páginas de menos (con " (incompleto)" en el nombre, o
  // anotado así en el registro si el sufijo está apagado). No cuenta como que ya está: entra en lo que falta.
  const incompleto = (n) => {
    const a = archivos.get(n) || [];
    if (!a.length) return false;
    const reg = entradaDe(serie, n);
    return a.every(x => x.marca || !!delRegistro(reg, x.ruta)?.incompleto);
  };
  const tiene = (n) => porNumero.has(n) && !incompleto(n);
  const incompletos = lista.filter(incompleto);
  const tengo = lista.filter(tiene);
  const enOtro = tengo.filter(n => !tieneTodo(porNumero.get(n), f)).map(n => ({ numero: n, formato: [...porNumero.get(n)].join('+') }));
  const bajados = lista.filter(n => !porNumero.has(n) && !incompletos.includes(n) && anotados.has(n)).map(n => ({ numero: n, fecha: anotados.get(n) }));
  const faltan = lista.filter(n => !tiene(n) && (incompletos.includes(n) || !anotados.has(n)));
  // Si no hay una carpeta de esta serie, las de nombre parecido (por si es la misma con otro nombre)
  const cerca = carpetas.length || !clave ? [] : parecidas(carpeta || config.carpeta, clave);
  return { tengo, enOtro, bajados, incompletos, faltan: enRangos(faltan), cuantosFaltan: faltan.length, carpetas, parecidas: cerca,
           vinculadas: (config.vinculos[clave] || []).length, sinMirar: sinMirar(carpeta || config.carpeta) };
}
// Para una lista de títulos (un catálogo): de cuáles ya tenés algo. Devuelve, en el mismo
// orden, null o { bajados: capítulos en el registro, carpeta: dónde está en tu colección }
function revisarTitulos({ nombres, carpeta } = {}) {
  const cuantos = new Map();
  for (const r of registro) cuantos.set(r.clave, (cuantos.get(r.clave) || 0) + 1);
  const donde = carpeta || config.carpeta, mapas = mapasDe(donde);        // las carpetas se listan una sola vez para toda la lista
  return (Array.isArray(nombres) ? nombres : []).map((nombre) => {
    const clave = claveSerie(soloSerie(nombre));
    if (!clave) return null;
    const bajados = cuantos.get(clave) || 0, dirs = carpetasDeSerie(donde, clave, mapas);
    if (bajados || dirs.length) return { bajados, carpeta: dirs.length ? dirs[0].nombre : '' };
    const cerca = parecidas(donde, clave, mapas);                           // nada con ese nombre: ¿algo parecido?
    return cerca.length ? { bajados: 0, carpeta: '', parecida: cerca[0].nombre } : null;
  });
}

// ── No perder trabajo (0.12.0) ───────────────────────
// Cada capítulo se cuenta antes de escribirlo y se verifica después de escrito; lo que se bajó queda en el
// crudo hasta que sale entero, así un corte de red, una pausa por espacio o un reintento no vuelven a pedir
// lo que ya llegó. Lo que sale con páginas de menos lleva " (incompleto)" en el nombre (si el ajuste lo
// pide) y queda así en el registro. Saltear mira los archivos por dentro: uno roto no cuenta como bajado.
let datosDePrueba = '';
// (en las pruebas el crudo va a una carpeta temporal: la carpeta de datos de verdad no se toca)
function dirDatos() {
  if (!PRUEBA) return app.getPath('userData');
  if (!datosDePrueba) datosDePrueba = fs.mkdtempSync(path.join(os.tmpdir(), 'mr-datos-'));
  return datosDePrueba;
}
const crudo = crearCrudo({ base: dirDatos });
// El crudo de un capítulo que no terminó entero: queda anotado con su estado ('cortado' o 'incompleto') para
// el intento que siga; si no llegó a guardar ninguna página, se borra (no hay nada que conservar)
function cerrarCrudo(dir, estado, datos = {}) {
  if (!dir || !existe(dir)) return;
  if (!crudo.cuantas(dir)) crudo.borrar(dir);
  else crudo.anotar(dir, { ...datos, estado });
}
const verificados = crearVerificados({ archivo: () => path.join(app.getPath('userData'), 'verificados.json'), PRUEBA });
const MB = 1024 * 1024;
const enMB = (b) => (b >= 10 * MB ? `${Math.round(b / MB)} MB` : `${(b / MB).toFixed(1).replace('.', ',')} MB`);
const esCarpetaDeImagenes = (d) => { try { return fs.readdirSync(d).some(n => integridad.PAGINA_SUELTA_RE.test(n)); } catch { return false; } };

// Los archivos de un capítulo que podrían ser "el que ya está", de cada formato: el del nombre exacto y el
// que lleva " (incompleto)" (los dos en la carpeta de destino: son `propio`s, los que se reemplazan) y, si
// se sabe la serie y el número, los de ese número con cualquier nombre (en la carpeta, en tu colección o
// atados a mano). [{ ruta, tipo, marca, propio }]
function candidatosDe({ carpeta, ruta, serie, numero }) {
  const base = path.join(carpeta, ...ruta.split('/'));
  const lista = [], vistos = new Set();
  const sumar = (r, tipo, marca, propio) => {
    const k = path.resolve(r).toLowerCase();
    if (vistos.has(k)) return;
    vistos.add(k);
    lista.push({ ruta: r, tipo, marca, propio });
  };
  for (const [sufijo, marca] of [['', false], [SUFIJO, true]]) {
    if (existe(base + sufijo + '.pdf')) sumar(base + sufijo + '.pdf', 'pdf', marca, true);
    if (existe(base + sufijo + '.cbz')) sumar(base + sufijo + '.cbz', 'cbz', marca, true);
    if (esCarpetaDeImagenes(base + sufijo)) sumar(base + sufijo, 'imgs', marca, true);
  }
  if (serie && numero != null) for (const a of enDisco(carpeta, serie).archivos.get(numero) || []) sumar(a.ruta, a.tipo, a.marca, false);
  return lista;
}
// Las páginas que tendría que tener un archivo, si se saben: las que anotó el registro, si lo escribió este programa
const esperadasDe = (reg, ruta) => { const a = delRegistro(reg, ruta); return a ? (reg.esperadas || a.paginas || null) : null; };

// ¿Qué hay que bajar de un capítulo? Con "saltear", un formato pedido se saltea solo si ya hay un archivo de
// ese capítulo en ese formato que no está marcado como incompleto (ni por el nombre ni por el registro) y que
// se lee entero: el CBZ con el CRC de cada entrada, el PDF con su índice, las imágenes con su cabecera, y con
// las páginas que anotó el registro si lo escribió este programa. Un formato que no se sabe revisar (CBR)
// cuenta como que está. Lo ya verificado no se vuelve a leer (verificados.js). Una reparación (`t.reparar`)
// no se saltea: rehace ese archivo.
// Devuelve { yaEsta } o { formatos (solo los que faltan), reemplazar (los propios de esos formatos: se
// cambian por el nuevo cuando sale verificado), candidatos, reg }.
async function queFalta(t, d) {
  const o = t.opciones;
  const candidatos = candidatosDe({ carpeta: o.carpeta, ruta: d.ruta, serie: d.serie, numero: d.numero });
  // (una reparación: la entrada que tiene anotado ese archivo, aunque se haya bajado con otro nombre)
  const reg = (t.reparar && entradaDelArchivo(t.reparar.archivo)) || entradaDe(d.serie || d.ruta.split('/')[0], d.numero, d.ruta);
  const formatos = { pdf: false, cbz: false, imgs: false }, reemplazar = [];
  for (const tipo of ['pdf', 'cbz', 'imgs']) {
    if (!o.formatos[tipo]) continue;
    const deEste = candidatos.filter(c => c.tipo === tipo);
    let entero = false;
    if (!t.reparar) {
      for (const c of deEste) {
        if (c.marca || delRegistro(reg, c.ruta)?.incompleto) continue;
        const v = await verificados.revisar(c.ruta, esperadasDe(reg, c.ruta), { aceptadas: aceptadasDe(reg, c.ruta) });
        if (v.estado === 'bien' || v.estado === 'desconocido') { entero = true; break; }
      }
    }
    if (entero) continue;
    formatos[tipo] = true;
    reemplazar.push(...deEste.filter(c => c.propio));
  }
  if (t.reparar && !reemplazar.some(c => mismaRuta(c.ruta, t.reparar.archivo))) reemplazar.push({ ruta: t.reparar.archivo, tipo: t.reparar.tipo, marca: false, propio: true });
  if (!formatos.pdf && !formatos.cbz && !formatos.imgs) return { yaEsta: true };
  return { yaEsta: false, formatos, reemplazar, candidatos, reg };
}

// Sembrar el crudo: antes de bajar, las páginas que ya están enteras en un archivo de este mismo capítulo
// (un CBZ o una carpeta de imágenes) van al crudo, y el armador no las pide. Solo cuando se sabe qué página
// es cada una: el archivo lo escribió este programa (está en el registro, con las páginas que le faltaban),
// salió de esta misma dirección y se armó con la misma lista de páginas que hoy. Un PDF no se usa: sus
// imágenes no siempre son las originales. Devuelve cuántas sembró.
async function sembrar(dirCrudo, urls, plan, claveUrl) {
  const reg = plan.reg;
  if (!reg || !reg.archivos) return 0;
  let sembradas = 0;
  for (const c of plan.candidatos) {
    const a = delRegistro(reg, c.ruta);
    if (!a || (c.tipo !== 'cbz' && c.tipo !== 'imgs')) continue;
    // Solo de un archivo que salió de esta misma dirección: la entrada del registro es por capítulo, y cada formato
    // pudo bajarse de otro sitio (otra traducción, otro escaneo). Sin la dirección anotada, no se sabe: no se usa.
    if (!a.url || claveDe(a.url) !== claveDe(claveUrl || '')) continue;
    // (uno marcado incompleto a mano no se usa: no se sabe qué páginas le faltan, y por eso tampoco qué página es cada una)
    if (a.incompleto && !Array.isArray(a.faltan)) continue;
    const faltaron = new Set(a.faltan || []);       // las que le faltaban a ese archivo
    // Y armado con la misma lista de páginas que hoy: las que tiene más las que le faltaron tienen que ser las de
    // ahora. Si aquella vez la página no llegó a cargar alguna, la lista era más corta y las posiciones se corren
    // (la 5.ª del archivo sería la 6.ª de hoy): ese archivo no se usa. (Revisión del 07-12-2026: antes se miraba
    // solo el total del capítulo, y un reintento podía armar un capítulo "entero" con páginas repetidas.)
    if ((Number.isFinite(a.paginas) ? a.paginas : -1) + faltaron.size !== urls.length) continue;
    const deEste = [];                    // [{ pagina (desde 1), datos }]
    if (c.tipo === 'cbz') {
      // En un CBZ las imágenes van numeradas entre las que se bajaron (001, 002…, sin las que faltaron)
      let buf;
      try { buf = await fs.promises.readFile(c.ruta); } catch { continue; }
      const bajadas = [];
      for (let k = 1; k <= urls.length; k++) if (!(a.incompleto && faltaron.has(k))) bajadas.push(k);
      for (const img of integridad.imagenesDeZip(buf)) {
        const m = img.nombre.match(/^(\d+)\.\w+$/);
        const pagina = m ? bajadas[+m[1] - 1] : 0;
        if (pagina) deEste.push({ pagina, datos: img.datos });
      }
    } else {
      // En una carpeta, pagina_NNN es el número de página
      let nombres = [];
      try { nombres = await fs.promises.readdir(c.ruta); } catch { continue; }
      for (const n of nombres) {
        const m = n.match(integridad.PAGINA_SUELTA_RE);
        if (!m || +m[1] < 1 || +m[1] > urls.length) continue;
        let datos;
        try { datos = await fs.promises.readFile(path.join(c.ruta, n)); } catch { continue; }
        if (integridad.cabeceraDeImagen(datos)) deEste.push({ pagina: +m[1], datos });
      }
    }
    for (const { pagina, datos } of deEste) {
      const url = urls[pagina - 1];
      if (!url || crudo.tiene(dirCrudo, url)) continue;
      try { if (await crudo.guardar(dirCrudo, url, datos)) sembradas++; } catch {}
    }
  }
  return sembradas;
}

// Verificar lo que se acaba de escribir: cada archivo se vuelve a leer del disco y tiene que dar el mismo
// SHA-1 que lo que armó el armador, y además leerse entero con las páginas que salieron: el CBZ con el CRC
// de cada entrada, el PDF con su índice y su /Count, la carpeta de imágenes con la cabecera de cada una.
// Devuelve { fallas (vacía si todo dio), lecturas: { pdf | cbz | imgs: lo leído } } (con lo leído, lo que
// pasó queda anotado como verificado cuando toma su nombre final).
async function verificar(carpeta, res) {
  const fallas = [], malos = new Set(), lecturas = {}, dirs = new Set();
  const falla = (tipo, texto) => { fallas.push(texto); malos.add(tipo); };
  for (const a of res.archivos) {
    if (!a.rel) continue;
    const tipo = a.kind === 'img' ? 'imgs' : a.kind;
    const abs = path.join(carpeta, ...a.rel.split('/'));
    let datos;
    try { datos = await fs.promises.readFile(abs); } catch (e) { falla(tipo, `${path.basename(abs)} no se puede leer (${e.code || e.message})`); continue; }
    if (sha1(datos) !== res.hashes[a.rel]) { falla(tipo, `${path.basename(abs)} no quedó igual a lo que se armó`); continue; }
    if (a.kind === 'img') { dirs.add(path.dirname(abs)); continue; }
    const l = a.kind === 'pdf' ? integridad.leerPdf(datos) : integridad.leerZip(datos);
    const v = integridad.veredicto(l, res.pages);
    if (v.estado !== 'bien' || (l.paginas != null && l.paginas !== res.pages)) falla(tipo, `${path.basename(abs)}: ${v.detalle || `tiene ${l.paginas} páginas y tendría que tener ${res.pages}`}`);
    else lecturas[a.kind] = l;
  }
  for (const d of dirs) {
    const l = await integridad.leer(d);
    // (lo recién escrito se tiene que poder leer: si no se pudo, no está verificado)
    // (fase 2: una página cortada solo pasa si es de las que el sitio sirve cortadas, aceptadas en esta bajada)
    const cortadas = (l.cortadas || []).filter(k => !(res.cortadas || []).includes(k));
    const mal = l.roto || l.desconocido || (cortadas.length ? `la página ${cortadas[0]} está cortada` : '');
    if (mal || l.paginas !== res.pages) falla('imgs', `${path.basename(d)}: ${mal || `tiene ${l.paginas} imágenes y tendría que tener ${res.pages}`}`);
    else lecturas.imgs = l;
  }
  return { fallas, malos, lecturas };
}

// Mueve un archivo (o una carpeta de imágenes) sin pisar nada: si el nombre está tomado, "nombre (1)".
// Devuelve dónde quedó.
async function moverSinPisar(origen, destino, esCarpeta) {
  const ext = esCarpeta ? '' : path.extname(destino), sin = destino.slice(0, destino.length - ext.length);
  let d = destino;
  for (let n = 1; existe(d) && !mismaRuta(d, origen); n++) d = `${sin} (${n})${ext}`;
  if (!mismaRuta(d, origen)) await fs.promises.rename(origen, d);
  return d;
}
// Saca un archivo viejo que se reemplaza: a la papelera (en las pruebas, se borra). De una carpeta de
// imágenes solo se sacan sus páginas; si queda vacía, también la carpeta.
async function sacar(ruta, tipo) {
  verificados.olvidar(ruta);
  const aLaPapelera = async (p) => {
    if (!PRUEBA) { try { await shell.trashItem(p); return; } catch {} }
    await fs.promises.rm(p, { recursive: true, force: true });
  };
  if (tipo !== 'imgs') return aLaPapelera(ruta);
  let nombres = [];
  try { nombres = await fs.promises.readdir(ruta); } catch { return; }
  if (nombres.every(n => integridad.PAGINA_SUELTA_RE.test(n))) return aLaPapelera(ruta);
  for (const n of nombres.filter(n => integridad.PAGINA_SUELTA_RE.test(n))) await aLaPapelera(path.join(ruta, n));
}
// Lo que dejó a medias una reparación anterior con el nombre de paso (" (reparando)"): es del programa, se borra
function borrarDePaso(carpeta, dePaso) {
  const base = path.join(carpeta, ...dePaso.split('/'));
  for (const f of [base + '.pdf', base + '.cbz']) { try { fs.rmSync(f, { force: true }); } catch {} }
  if (esCarpetaDeImagenes(base)) {
    for (const n of fs.readdirSync(base)) if (integridad.PAGINA_SUELTA_RE.test(n)) { try { fs.rmSync(path.join(base, n), { force: true }); } catch {} }
    try { fs.rmdirSync(base); } catch {}
  }
}

// Los nombres finales, después de verificar (cada formato por su lado):
//   · entero (`completo`: con todas sus páginas, y pasó la verificación): con su nombre. Si era un reemplazo
//     (se escribió con el nombre de paso), el viejo va a la papelera y el nuevo toma su lugar.
//   · con páginas de menos o sin pasar la verificación (`malos`): con " (incompleto)" si el ajuste lo pide. Un
//     reemplazo que no salió entero saca al viejo solo si tiene al menos sus páginas (y pasó la verificación);
//     si no, queda al lado.
// Devuelve { abs: { tipo: ruta entera }, archivos: { tipo: { ruta, incompleto } }, rels: [relativas a la
// carpeta, como t.archivos], ruta (la que se ve) }
async function ponerNombres({ carpeta, ruta, res, completo, malos, lecturas, dePaso, plan }) {
  const escrito = {};
  for (const a of res.archivos) {
    if (!a.rel) continue;
    const p = path.join(carpeta, ...a.rel.split('/'));
    if (a.kind === 'img') escrito.imgs = path.dirname(p); else escrito[a.kind] = p;
  }
  const abs = {}, archivos = {};
  for (const [tipo, actual] of Object.entries(escrito)) {
    const bien = !malos.has(tipo), entero = completo && bien;
    const quiero = entero || !config.sufijoIncompleto ? ruta : ruta + SUFIJO;
    const destino = path.join(carpeta, ...quiero.split('/')) + (tipo === 'imgs' ? '' : '.' + tipo);
    if (dePaso && bien) {
      for (const c of plan.reemplazar.filter(c => c.tipo === tipo)) {
        if (!entero) {
          const viejo = await verificados.revisar(c.ruta, null);
          if (viejo.paginas != null && viejo.paginas > res.pages) continue;      // el viejo tiene más: se queda
        }
        await sacar(c.ruta, tipo);
      }
    }
    abs[tipo] = mismaRuta(actual, destino) ? actual : await moverSinPisar(actual, destino, tipo === 'imgs');
    if (!mismaRuta(abs[tipo], actual)) verificados.olvidar(actual);
    archivos[tipo] = { ruta: abs[tipo], incompleto: !entero };
  }
  // (de la carpeta de imágenes, las páginas que escribió este intento, ya en su carpeta final: no todo lo que haya
  // ahí, porque "Reintentar" sin saltear borra lo que figura acá)
  const rels = [];
  for (const [tipo, p] of Object.entries(abs)) {
    if (tipo !== 'imgs') { rels.push(path.relative(carpeta, p).split(path.sep).join('/')); continue; }
    for (const a of res.archivos) if (a.rel && a.kind === 'img') rels.push(path.relative(carpeta, path.join(p, a.rel.split('/').pop())).split(path.sep).join('/'));
  }
  // (para la cola: el nombre que se pidió, como siempre, con " (incompleto)" si algún formato salió así)
  const visto = config.sufijoIncompleto && Object.values(archivos).some(a => a.incompleto) ? ruta + SUFIJO : ruta;
  // Lo verificado queda anotado con su nombre final (renombrar no le cambia la firma: ni el tamaño ni la fecha)
  for (const [tipo, p] of Object.entries(abs)) if (lecturas && lecturas[tipo] && !malos.has(tipo)) await verificados.anotar(p, lecturas[tipo]);
  return { abs, archivos, rels, ruta: visto };
}

// ── El espacio libre ──
// Antes de cada capítulo y cada 10 páginas se mide el espacio libre (fs.statfs) en la carpeta de destino y en
// la de datos (donde está el crudo). Si queda menos que el mínimo de Ajustes, la cola se pausa: el capítulo en
// curso se corta ahí (lo bajado queda en el crudo) y queda "pausado por espacio" hasta que se toca "Seguir".
// "Seguir igual" no vuelve a medir hasta que se vacíe la cola. Al encolar con poco espacio, se encola en pausa.
const MEDIR_CADA = 10;
let colaPausada = null;          // { texto, libre, dir } mientras la cola está en pausa por espacio
let ignorarEspacio = false;      // "Seguir igual": hasta que se vacíe la cola
let espacioSimulado = null;      // (pruebas) los MB libres que se dicen, en vez de medirlos
function libreEn(dir) {
  if (PRUEBA && espacioSimulado != null) return espacioSimulado * MB;
  for (let d = path.resolve(dir || '.'); ; d = path.dirname(d)) {
    try { const s = fs.statfsSync(d); return Number(s.bavail) * Number(s.bsize); } catch {}
    if (path.dirname(d) === d) return Infinity;      // no se pudo medir: no se frena
  }
}
// Si alguna de las dos carpetas tiene menos que el mínimo: { libre, dir }; si no, null
function faltaEspacio(carpeta) {
  if (ignorarEspacio || !(config.espacioMinimo > 0)) return null;
  const min = config.espacioMinimo * MB;
  for (const dir of [carpeta || config.carpeta, dirDatos()]) {
    const libre = libreEn(dir);
    if (libre < min) return { libre, dir };
  }
  return null;
}
const raizDe = (dir) => path.parse(path.resolve(dir)).root || dir;
const textoDeEspacio = (f) => `quedan ${enMB(f.libre)} libres en ${raizDe(f.dir)} (el mínimo es ${config.espacioMinimo} MB)`;
function avisarPausa() { if (ui && !ui.isDestroyed()) ui.webContents.send('pausa', colaPausada ? { texto: colaPausada.texto } : null); }
// Pausa la cola por falta de espacio. Con `t` (el capítulo en curso), lo corta ahí: lo bajado queda en el
// crudo y el renglón dice dónde se cortó.
function pausarPorEspacio(f, t, avance) {
  colaPausada = { texto: `La cola está en pausa: ${textoDeEspacio(f)}. Liberá espacio y tocá "Seguir" (o "Seguir igual", que no vuelve a medir hasta que termine la cola).`, libre: f.libre, dir: f.dir };
  if (t) {
    t.vez = (t.vez || 0) + 1;                // lo que conteste el intento cortado ya no es de este
    cortarIntento(t);
    cerrarCrudo(t.crudoDir, 'cortado');
    paso(t, 'pausado por espacio', textoDeEspacio(f) + (avance && avance.total ? ` · corté en la página ${avance.hechas} de ${avance.total}: lo bajado quedó guardado y no se vuelve a pedir` : ''));
  }
  avisarPausa();
  avisoDePausa();
}
// Si el programa no está a la vista, un aviso de Windows y el ícono titilando
function avisoDePausa() {
  if ((PRUEBA && !AVISOS) || !ui || ui.isDestroyed() || ui.isFocused() || !Notification.isSupported()) return;
  ui.flashFrame(true);
  ui.once('focus', () => ui.flashFrame(false));
  const aviso = new Notification({ title: 'Manga Reader: la cola quedó en pausa', body: `Poco espacio: ${textoDeEspacio(colaPausada)}.` });
  aviso.on('click', () => { if (ui && !ui.isDestroyed()) { if (ui.isMinimized()) ui.restore(); ui.focus(); } });
  avisosVivos.push({ aviso });
  if (avisosVivos.length > 10) avisosVivos.shift();
  avisosListos.then(() => aviso.show());
}
// "Seguir" vuelve a medir: si ya hay espacio, lo pausado vuelve a la cola y sigue; si no, sigue en pausa.
// "Seguir igual" (`igual`) sigue sin medir hasta que se vacíe la cola. Devuelve { pausada, texto }.
function seguirCola({ igual = false } = {}) {
  if (!colaPausada) return { pausada: false };
  if (igual) ignorarEspacio = true;
  else {
    const carpetas = [...new Set(cola.filter(pendiente).map(t => t.opciones.carpeta))];
    for (const c of carpetas.length ? carpetas : [config.carpeta]) {
      const f = faltaEspacio(c);
      if (f) { pausarPorEspacio(f); return { pausada: true, texto: colaPausada.texto }; }
    }
  }
  colaPausada = null;
  for (const t of cola) if (t.estado === 'pausado por espacio') { t.estado = 'en cola'; t.detalle = ''; }
  avisarPausa();
  avisar();
  procesar();
  return { pausada: false };
}

// ── Revisar carpeta, bajar lo que falta y marcar incompleto ──
// "Revisar carpeta" lee cada archivo de una serie (en la carpeta de descargas, en tu colección y en las
// carpetas atadas a mano) y dice cuáles están rotos, cortos o incompletos. Lo ya verificado no se vuelve a
// leer, salvo con `deNuevo` ("Revisar todo de nuevo"). Se puede cortar (cancelarRevision).
let revisando = null;            // { cortar } mientras hay una revisión en curso
function avisarRevision(d) { if (ui && !ui.isDestroyed()) ui.webContents.send('carpeta-avance', d); }
// Una ruta como se muestra: desde la carpeta de descargas, o desde la carpeta de tu colección (con su nombre)
function nombreParaMostrar(ruta) {
  const r = path.resolve(ruta), base = path.resolve(config.carpeta);
  for (const raiz of raices(config.carpeta)) {
    const rel = path.relative(raiz, r);
    if (rel && !rel.startsWith('..') && !path.isAbsolute(rel)) return (raiz === base ? '' : (path.basename(raiz) || raiz) + '/') + rel.split(path.sep).join('/');
  }
  return r;
}
async function revisarCarpeta({ serie, deNuevo = false } = {}) {
  serie = String(serie || '').trim();
  if (!claveSerie(serie)) throw new Error('Para revisar la carpeta hace falta el nombre de la serie');
  if (revisando) throw new Error('Ya estoy revisando una carpeta: esperá a que termine o cancelala');
  const yo = revisando = { cortar: false };
  try {
    const { archivos, carpetas } = enDisco(config.carpeta, serie);
    const lista = [...archivos].sort((a, b) => a[0] - b[0]).flatMap(([numero, as]) => as.map(a => ({ numero, ...a })));
    const antes = verificados.lecturas(), problemas = [];
    let bien = 0, desconocidos = 0, hechos = 0;
    for (const a of lista) {
      if (yo.cortar) break;
      hechos++;
      avisarRevision({ serie, hechos, total: lista.length, archivo: path.basename(a.ruta) });
      const reg = entradaDe(serie, a.numero);
      const suyo = delRegistro(reg, a.ruta);
      const v = await verificados.revisar(a.ruta, suyo ? (reg.esperadas || suyo.paginas) : null, { deNuevo, aceptadas: aceptadasDe(reg, a.ruta) });
      const marcado = a.marca || !!(suyo && suyo.incompleto);
      if (v.estado === 'desconocido') { desconocidos++; continue; }
      if (v.estado === 'bien' && !marcado) { bien++; continue; }
      problemas.push({ numero: a.numero, ruta: a.ruta, nombre: nombreParaMostrar(a.ruta), tipo: a.tipo, estado: v.estado === 'bien' ? 'incompleto' : v.estado,
                       detalle: v.detalle || 'marcado como incompleto', paginas: v.paginas, esperadas: v.esperadas, marcado: a.marca, url: (reg && reg.url) || v.web || '' });
    }
    return { serie, carpetas, total: lista.length, revisados: hechos, bien, desconocidos, problemas, leidos: verificados.lecturas() - antes, cortada: yo.cortar };
  } finally {
    revisando = null;
    avisarRevision(null);
  }
}
// "Bajar lo que falta": cada archivo vuelve a la cola como una reparación. Se abre su capítulo (la dirección
// del registro o la de su ComicInfo.xml), lo que el archivo ya tiene entero va al crudo (si se sabe qué
// página es cada una) y se baja el resto; el nuevo se escribe al lado con un nombre de paso, se verifica y
// recién ahí reemplaza al viejo, en su misma carpeta y con su mismo nombre (sin " (incompleto)" si salió entero).
// items: [{ ruta, tipo, url, serie, numero }]. Devuelve cuántos puso en la cola.
function encolarReparacion(items) {
  let n = 0;
  for (const i of Array.isArray(items) ? items : []) {
    const ruta = String(i?.ruta || ''), tipo = ['pdf', 'cbz', 'imgs'].includes(i?.tipo) ? i.tipo : '';
    if (!esWeb(i?.url) || !ruta || !tipo || !existe(ruta)) continue;
    const nombre = path.basename(ruta).replace(/\.(?:pdf|cbz|zip)$/i, '').replace(SUFIJO, '');
    cola.push({ id: crypto.randomUUID(), url: String(i.url), texto: nombre, numero: Number.isFinite(i.numero) ? i.numero : null, volumen: '', titulo: '',
                elegidas: null, info: null, reparar: { archivo: ruta, tipo, nombre },
                opciones: { serie: String(i.serie || ''), carpeta: path.dirname(ruta), formatos: { pdf: tipo === 'pdf', cbz: tipo === 'cbz', imgs: tipo === 'imgs' }, saltear: true },
                estado: 'en cola', detalle: '', nombre: '', archivos: [] });
    n++;
  }
  if (n) encolado();
  return n;
}
// "Marcar incompleto": el archivo queda con " (incompleto)" en el nombre (si el ajuste lo pide) y así en el
// registro; desde ahí, saltear no lo da por bajado y "bajar lo que falta" lo completa. Devuelve la ruta nueva.
async function marcarIncompleto({ ruta, serie, numero, paginas } = {}) {
  ruta = String(ruta || '');
  const st = ruta && existe(ruta);
  if (!st) throw new Error('Ese archivo ya no está');
  const tipo = st.isDirectory() ? 'imgs' : path.extname(ruta).toLowerCase() === '.pdf' ? 'pdf' : 'cbz';
  let nueva = ruta;
  if (config.sufijoIncompleto) {
    const ext = tipo === 'imgs' ? '' : path.extname(ruta), sin = ruta.slice(0, ruta.length - ext.length);
    if (!nombreSinMarcas(path.basename(ruta)).marca) nueva = await moverSinPisar(ruta, sin + SUFIJO + ext, tipo === 'imgs');
    verificados.olvidar(ruta);
  }
  const reg = entradaDe(serie, Number.isFinite(numero) ? numero : null, '');
  if (reg) {
    // (faltan: null = no se sabe cuáles; así, "bajar lo que falta" no reusa sus páginas)
    reg.archivos = { ...(reg.archivos || {}), [tipo]: { ruta: nueva, paginas: Number.isFinite(paginas) ? paginas : (reg.archivos?.[tipo]?.paginas ?? null), incompleto: true, faltan: null } };
    reg.incompleto = true;
    escribirRegistro();
  } else if (claveSerie(serie)) {
    registro.push({ clave: claveSerie(serie), serie: String(serie), numero: Number.isFinite(numero) ? numero : null, ruta: path.basename(nueva), formatos: [tipo],
                    paginas: Number.isFinite(paginas) ? paginas : null, fecha: new Date().toISOString(), url: '', esperadas: null, faltan: [], incompleto: true,
                    archivos: { [tipo]: { ruta: nueva, paginas: Number.isFinite(paginas) ? paginas : null, incompleto: true, faltan: null } } });
    escribirRegistro();
  }
  return nueva;
}

// ── El barrido del crudo ──
// Al abrir el programa, el crudo que no se usa hace más de 30 días se borra, salvo el de un capítulo
// incompleto o en la cola. Corre una vez, al abrir, y la cola no arranca hasta que termina: nunca en medio
// de una descarga. "Borrar el crudo" (Ajustes) respeta lo mismo.
// Incompleto es lo que dice el registro hoy, no lo que dice el crudo: si el capítulo se completó después (desde
// otro sitio, con otra dirección, a mano), su crudo ya no hace falta aunque haya quedado anotado 'incompleto'.
// (Revisión del 07-12-2026: antes bastaba el 'incompleto' del crudo, y ese crudo no se borraba nunca.)
function protegidoDelCrudo(c) {
  if (enLaCola(c)) return true;
  const m = c.manifiesto || {};
  const reg = m.serie ? entradaDe(m.serie, m.numero ?? null, m.ruta) : null;
  return !!(reg && reg.incompleto);
}
// El crudo de un capítulo que está en la cola (o bajándose): ese no se borra nunca
function enLaCola(c) {
  const m = c.manifiesto || {};
  return !!(m.url && cola.some(t => pendiente(t) && claveDe(t.url) === claveDe(m.url)));
}
let barrido = Promise.resolve();
function barrerAlAbrir() {
  barrido = new Promise((listo) => setTimeout(() => {
    try {
      const r = crudo.barrer({ viejos: true, protegido: protegidoDelCrudo });
      if (r.borrados) console.log(`Crudo: borré el de ${r.borrados} capítulo(s) sin usar hace más de 30 días (${enMB(r.bytes)})`);
    } catch {}
    listo();
  }, 1500));
}

// ── Cola de descargas ────────────────────────────────
// { id, url, texto, numero, volumen, titulo, elegidas, info, opciones, estado, detalle, nombre, archivos }
// (0.12.0) y además: crudoDir (la carpeta del crudo del capítulo, desde que empezó) y reparar ({ archivo,
// tipo, nombre }: una reparación de "Revisar carpeta")
const cola = [];
let trabajando = false, ui = null, ultimoAviso = '';
const ACTIVOS = new Set(['abriendo', 'buscando páginas', 'bajando']);
const SIN_TERMINAR = new Set(['falló', 'incompleto', 'cancelado']);        // lo que "Reintentar" vuelve a poner en la cola
// (0.12.0) "pausado por espacio" también está pendiente: "Seguir" lo retoma y "Cancelar" lo cancela
const pendiente = (t) => t.estado === 'en cola' || t.estado === 'pausado por espacio' || ACTIVOS.has(t.estado);
const publico = (t) => ({ id: t.id, url: t.url, texto: t.texto, numero: t.numero, estado: t.estado, detalle: t.detalle, nombre: t.nombre });
function avisar() {
  if (!ui || ui.isDestroyed()) return;
  ui.webContents.send('cola', cola.map(publico));
  // El avance también se ve en el ícono de la barra de tareas
  const faltan = cola.filter(pendiente).length;
  ui.setProgressBar(faltan ? Math.max(0.03, (cola.length - faltan) / cola.length) : -1);
}
function paso(t, estado, detalle = '') { t.estado = estado; t.detalle = detalle; avisar(); }

const esWeb = (u) => /^https?:\/\//i.test(u || '');
function encolar(items, opciones) {
  const o = { serie: String(opciones?.serie || '').trim(), carpeta: opciones?.carpeta || config.carpeta,
              formatos: { ...config.formatos, ...(opciones?.formatos || {}) }, saltear: opciones?.saltear ?? config.saltear };
  if (!o.formatos.pdf && !o.formatos.cbz && !o.formatos.imgs) throw new Error('Elegí al menos un formato');
  if (!existe(o.carpeta) && !existe(path.dirname(path.resolve(o.carpeta)))) {
    throw new Error(`La carpeta donde se guarda no está a la vista: ${o.carpeta}. Si está en Google Drive o en otro disco, abrilo o conectalo y probá de nuevo.`);
  }
  for (const i of items || []) {
    if (!esWeb(i?.url)) continue;
    // `paginas` (con `info`): el capítulo ya se revisó a mano y estas son las páginas elegidas
    const elegidas = Array.isArray(i.paginas) ? i.paginas.filter(esWeb) : null;
    cola.push({ id: crypto.randomUUID(), url: i.url, texto: String(i.texto || ''), numero: Number.isFinite(i.numero) ? i.numero : null,
                volumen: String(i.volumen || ''), titulo: String(i.titulo || ''),
                elegidas: elegidas && i.info ? elegidas : null, info: elegidas && i.info ? i.info : null,
                opciones: o, estado: 'en cola', detalle: '', nombre: '', archivos: [] });
  }
  encolado(o.carpeta);
  return cola.length;
}
// Después de sumar algo a la cola (0.12.0): con poco espacio, queda en la cola pero en pausa, con el aviso
function encolado(carpeta) {
  if (!colaPausada && cola.some(x => x.estado === 'en cola')) {
    const f = faltaEspacio(carpeta);
    if (f) pausarPorEspacio(f);
  }
  avisar();
  procesar();
}

// Cuando un sitio pide esperar —un 429 o un 503, en la página del capítulo o en sus imágenes—, no
// se le vuelve a pedir nada antes de que pase el freno: ni el capítulo siguiente ni un reintento
// (tampoco el del aviso de Windows). El freno es el de la extensión (frenoDe, en freno.js): lo que
// pidió en Retry-After con tope de un minuto; sin Retry-After, con algo que no se entiende o con
// una fecha vencida, un minuto; con Retry-After: 0, nada.
const PAUSA = PRUEBA ? 100 : 1500;      // respiro entre capítulos, para no cargar al sitio
const noAntesDe = new Map();            // sitio → hasta cuándo no pedirle (Date.now())
const sitioDe = (u) => { try { return new URL(u).host; } catch { return ''; } };
function anotarEspera(t, esperar) {
  const ms = frenoDe(esperar, Date.now(), config.ritmo);      // (0.12.4: sin cabecera, lo que diga el ritmo de Ajustes)
  if (ms > 0) { const k = sitioDe(t.url); noAntesDe.set(k, Math.max(noAntesDe.get(k) || 0, Date.now() + ms)); }
}
const faltaEsperar = (t) => (noAntesDe.get(sitioDe(t.url)) || 0) - Date.now();

async function procesar() {
  if (trabajando) return;
  trabajando = true;
  await barrido;                         // (0.12.0) el barrido del crudo al abrir: la cola no arranca en el medio
  for (;;) {
    if (colaPausada) break;              // (0.12.0) en pausa por espacio: hasta que se toque "Seguir"
    const enCola = cola.filter(x => x.estado === 'en cola');
    if (!enCola.length) break;
    const t = enCola.find(x => faltaEsperar(x) <= 0);
    // (la cuenta regresiva de los que ya no esperan se borra: si no, queda "sigo en 1 s" hasta que les toque)
    for (const x of enCola) if (faltaEsperar(x) <= 0 && /pidió esperar: sigo en/.test(x.detalle)) x.detalle = '';
    if (!t) {
      // Todo lo que queda es de sitios que pidieron esperar. Se espera de a poco, y se vuelve
      // a mirar la cola: mientras tanto se puede haber cancelado o sumado algo.
      const falta = Math.min(...enCola.map(faltaEsperar));
      for (const x of enCola) x.detalle = `el sitio pidió esperar: sigo en ${Math.ceil(faltaEsperar(x) / 1000)} s`;
      avisar();
      await espera(Math.min(falta, 1000));
      continue;
    }
    // (0.12.0) El espacio, antes de empezar cada capítulo: si falta, la cola se pausa sin empezarlo
    const f = faltaEspacio(t.opciones.carpeta);
    if (f) { pausarPorEspacio(f); break; }
    await bajar(t);
    if (cola.some(x => x.estado === 'en cola') && !colaPausada) await espera(PAUSA);
  }
  trabajando = false;
  if (!colaPausada) ignorarEspacio = false;          // "Seguir igual" vale hasta que se vacía la cola
  avisar();
  if (!colaPausada) finDeCola();
}

// Al vaciarse la cola: si el programa no está a la vista, un aviso de Windows y el ícono titilando
function finDeCola() {
  const n = (...estados) => cola.filter(t => estados.includes(t.estado)).length;
  const listos = n('listo'), estaban = n('ya estaba'), mal = n('falló', 'incompleto');
  if (!listos && !estaban && !mal) return;                          // se canceló todo: nada que contar
  ultimoAviso = [listos ? `${listos} guardado${listos === 1 ? '' : 's'}` : '', estaban ? `${estaban} ya estaba${estaban === 1 ? '' : 'n'}` : '',
                 mal ? `${mal} con problemas` : ''].filter(Boolean).join(' · ');
  if ((PRUEBA && !AVISOS) || !ui || ui.isDestroyed() || ui.isFocused()) return;
  ui.flashFrame(true);
  ui.once('focus', () => ui.flashFrame(false));
  if (Notification.isSupported()) mostrarAvisoDeFin();
}

// El aviso de fin de cola tiene un botón por cada cosa que la ventana deja hacer con la cola
// terminada (Cancelar no: ya no queda nada en curso), con el mismo texto que su botón. Al tocarlo
// corre el mismo manejador que el botón de la ventana, por el mismo camino (correr, más abajo):
// "Reintentar" vuelve a poner en la cola lo que no terminó bien, y la cola respeta el freno del sitio.
// Devuelve { titulo, cuerpo, botones: [{ canal, texto }], accion }: `accion` es lo que hace el
// aviso cuando Windows dice que se tocó un botón (las pruebas la llaman igual).
function armarAvisoDeFin() {
  const aReintentar = cola.filter(t => SIN_TERMINAR.has(t.estado)).length;
  const botones = [
    ...(aReintentar ? [{ canal: 'reintentar', texto: `Reintentar ${aReintentar} ${aReintentar === 1 ? 'que falló' : 'que fallaron'}` }] : []),
    { canal: 'limpiar', texto: 'Limpiar terminados' },
    { canal: 'abrir-carpeta', texto: 'Abrir carpeta' },
  ];
  // Windows avisa cada toque dos veces (con 3 o 4 ms de diferencia): vale el primero
  let tocado = null;
  const accion = (detalles, indice) => {
    const i = detalles && typeof detalles.actionIndex === 'number' ? detalles.actionIndex : indice;
    if (tocado || !botones[i]) return tocado;
    return (tocado = correr(botones[i].canal));
  };
  return { titulo: 'Manga Reader: terminó la cola', cuerpo: ultimoAviso, botones, accion };
}
// Los últimos avisos: un aviso que nadie referencia se libera y sus botones dejan de llegar (el del
// centro de notificaciones de una cola anterior, o uno que Windows mostró tarde)
let avisoDeFin = null;
const avisosVivos = [];
function mostrarAvisoDeFin() {
  const a = armarAvisoDeFin();
  const aviso = new Notification({ title: a.titulo, body: a.cuerpo, actions: a.botones.map(b => ({ type: 'button', text: b.texto })) });
  aviso.on('click', () => { if (ui && !ui.isDestroyed()) { if (ui.isMinimized()) ui.restore(); ui.focus(); } });
  aviso.on('action', (detalles, indice) => {
    // (en la prueba de los avisos se anota lo que llega de Windows, para ver qué botón se tocó)
    if (AVISOS) console.log(`[aviso] action · actionIndex ${detalles && detalles.actionIndex} · índice ${indice} · botones: ${a.botones.map(b => b.canal).join(', ')}`);
    a.accion(detalles, indice);
  });
  avisoDeFin = { aviso, ...a };
  avisosVivos.push(avisoDeFin);
  if (avisosVivos.length > 10) avisosVivos.shift();
  // (recién preparados los avisos, se muestra cuando Windows ya tiene el acceso directo: ver
  // prepararAvisos. Si mientras tanto terminó otra cola, sale solo el último)
  avisosListos.then(() => { if (avisoDeFin && avisoDeFin.aviso === aviso) aviso.show(); });
  return avisoDeFin;
}

const existe = (p) => { try { return fs.statSync(p); } catch { return null; } };

// Un capítulo de la cola (0.12.0: contar → escribir → verificar → nombres y crudo):
//   1. abre la página y junta las páginas (o usa las elegidas a mano);
//   2. cuenta las que tendría que tener: las elegidas, el total que declara el sitio o, si no, las juntadas
//      más las que la página no llegó a cargar;
//   3. con "saltear", mira qué formatos ya están enteros (queFalta: por dentro, no solo por el nombre);
//   4. prepara el crudo (lo de un intento anterior queda; lo de un archivo roto de este capítulo se siembra)
//      y arma: el armador no pide lo que ya está en el crudo y guarda ahí lo que llega. Cada 10 páginas se
//      mide el espacio libre;
//   5. verifica lo escrito (relee cada archivo: el mismo SHA-1, y el CBZ con el CRC de cada entrada y el PDF
//      con su índice), y recién ahí pone los nombres finales (reemplaza al viejo de una reparación, saca o
//      pone " (incompleto)") y borra el crudo, si salió entero; si no, el crudo se conserva.
async function bajar(t) {
  let win = null;
  // Si mientras tanto se cancela, o se cancela y se reintenta, este intento ya no escribe nada:
  // reintentar le cambia la vuelta (`vez`), y el intento nuevo es otro
  const vez = t.vez;
  const vigente = () => t.vez === vez && t.estado !== 'cancelado';
  // Lo que hace falta para cortar este intento en el acto (cortarIntento): su ventana y su trabajo en el armador
  const intento = { vez, win: null, trabajo: null, cortado: false };
  t.intento = intento;
  try {
    let r = t.info;                                  // revisado a mano: ya se sabe qué páginas van
    let cortado = '';
    if (!r) {
      paso(t, 'abriendo');
      win = await abrirPagina(t.url, (w) => { intento.win = w; });
      if (!vigente()) return;
      paso(t, 'buscando páginas');
      r = await pedir(win, 'paginas', { recorrer: true }, 240000);
      if (!vigente()) return;
      // Si el sitio contestó 429 o 503 a una de las páginas mientras la página las cargaba, pidió
      // esperar: el sitio queda frenado. (Fase 2) Ya no corta el capítulo: las páginas que no cargaron por eso
      // van a la lista, en su lugar, y el armador las vuelve a pedir con el freno del sitio (hasta 3 veces cada una,
      // con lo que pida, hasta 2 minutos por vez). Si se agotan, el capítulo queda incompleto y se dice cuál fue.
      const id = win.webContents.id;
      const esperaron = (imagenesEnEspera.get(id) || []).filter(x => (r.faltantesUrls || []).some(f => mismaImagen(f, x.url)));
      if (esperaron.length) {
        anotarEspera(t, esperaron[esperaron.length - 1]);
        const vuelven = (r.faltantesUrls || []).filter(f => esperaron.some(x => mismaImagen(f, x.url)));
        r.urls = (r.enOrden || r.urls).filter(u => r.urls.includes(u) || vuelven.includes(u));
        r.faltantes = Math.max(0, (r.faltantes || 0) - vuelven.length);
      }
      // Una que no es ninguna de las páginas pero es de su carpeta (la regla de siempre): no se sabe dónde va, y el
      // capítulo no se arma con las que cargaron. Si ya estaba en la carpeta, sigue siendo "ya estaba".
      const deImagen = imagenQuePidioEsperar(id, [...r.urls, ...esperaron.map(x => x.url)]);
      if (deImagen) {
        anotarEspera(t, deImagen);
        cortado = `no guardé nada, para no dejarlo a medias · el sitio pidió esperar (HTTP ${deImagen.status}) con ${deImagen.url}`;
      }
    }
    // (0.12.4) El lector dice más páginas que las encontradas y las que faltan no se pudieron probar porque el sitio
    // pidió esperar (esperoAlVerificar, de completarPaginas): no es un capítulo corto, que se guardaría incompleto con
    // las que hay, sino una espera, como en los lotes de la extensión. No se arma nada y el sitio queda frenado.
    if (!cortado && !t.elegidas && r.esperoAlVerificar && r.total > r.urls.length) {
      anotarEspera(t, { status: 429, retryAfter: '' });
      cortado = `no guardé nada, para no dejarlo a medias · el lector dice ${r.total} y encontré ${r.urls.length}: no pude probar las que faltan, el sitio pidió esperar`;
    }
    const urls = t.elegidas || r.urls;
    if (urls.length < (t.elegidas ? 1 : 3)) {
      if (cortado) return paso(t, 'incompleto', cortado);
      throw new Error(`Sin páginas (encontré ${urls.length})`);
    }

    // Nombre: la serie escrita (o la del título) y el número de la lista (o el del título).
    // El tomo y el nombre del capítulo en la lista solo los usa una plantilla de nombres propia.
    const o = t.opciones;
    const numero = t.numero ?? r.capitulo?.numero ?? null;
    let ruta, serie = '';
    if (numero != null && !isNaN(numero)) {
      const delTitulo = String(r.titulo || '').split(/\s+\|\s+/)[0].replace(/\d+(\.\d+)?/g, ' ').replace(/\s+/g, ' ').trim();
      serie = nucleo.sanitizeSegment((o.serie || r.capitulo?.serie || delTitulo || 'Manga').replace(/\//g, '-'));
      let sitio = 'sitio';
      try { sitio = new URL(t.url).hostname.replace(/^www\./, '') || 'sitio'; } catch {}
      ruta = nucleo.nameFor({ serie, numero, volumen: t.volumen, titulo: t.titulo, sitio });
    } else {
      ruta = nucleo.sanitizePath(r.nombre);
    }
    // (0.12.0) Una reparación ("bajar lo que falta") escribe con el nombre del archivo que repara, en su carpeta
    if (t.reparar) ruta = t.reparar.nombre;
    t.nombre = ruta;
    const num = numero != null && !isNaN(numero) ? numero : null;
    const serieDelRegistro = serie || ruta.split('/')[0];
    // Contar antes de escribir (0.12.0): las páginas que tendría que tener. Las elegidas a mano; si no, el total
    // que declare el sitio o, si no lo dice, las que se juntaron más las que la página no llegó a cargar.
    const esperadas = t.elegidas ? t.elegidas.length : Math.max(r.total > 0 ? r.total : 0, urls.length + (r.faltantes || 0));
    // Saltear lo que ya está (0.12.0: formato por formato, y mirando el archivo por dentro: uno roto o con
    // páginas de menos no cuenta). Una reparación no se saltea nunca.
    let plan = { formatos: o.formatos, reemplazar: [], candidatos: [], reg: null };
    if (o.saltear || t.reparar) {
      plan = await queFalta(t, { ruta, serie, numero: num });
      if (!vigente()) return;
      if (plan.yaEsta) return paso(t, 'ya estaba', 'ya está en la carpeta');
    }
    if (cortado) return paso(t, 'incompleto', cortado);

    // El crudo del capítulo: lo que dejó un intento anterior se usa tal cual; además, lo que ya está entero en
    // un archivo roto o corto de este capítulo se siembra (si se sabe qué página es cada una)
    const sitio = sitioDe(t.url) || 'sitio', claveUrl = r.clave || t.url;
    t.crudoDir = crudo.carpetaDe({ sitio, serie: serieDelRegistro, capitulo: num != null ? String(num) : ruta.split('/').pop() });
    crudo.anotar(t.crudoDir, { url: t.url, clave: claveUrl, sitio, serie: serieDelRegistro, numero: num, ruta, carpeta: o.carpeta, estado: 'bajando', esperadas });
    if (plan.reg) await sembrar(t.crudoDir, urls, plan, claveUrl);
    if (!vigente()) return;
    // Si hay que reemplazar un archivo de este capítulo (roto, corto o marcado incompleto), el nuevo se escribe
    // con un nombre de paso y toma el lugar del viejo recién cuando sale verificado
    const dePaso = plan.reemplazar.length ? ruta + DE_PASO : '';
    if (dePaso) borrarDePaso(o.carpeta, dePaso);
    const regDeAntes = t.reparar ? entradaDelArchivo(t.reparar.archivo) : null;

    paso(t, 'bajando', `0/${urls.length}`);
    const meta = { title: ruta.split('/').pop(), series: serie || undefined, number: numero ?? undefined,
                   arc: serie ? nucleo.sagaDe(serie, numero) : '', web: r.clave };
    let res, medidas = 0;
    try {
      res = await armar({ urls, formatos: plan.formatos, ruta, meta, carpeta: o.carpeta, referer: t.url, crudo: t.crudoDir,
                          rutaIncompleta: config.sufijoIncompleto ? ruta + SUFIJO : '', rutaFija: dePaso, faltanAntes: esperadas > urls.length },
        (hechas, total, espera) => {
          if (!vigente() || t.estado !== 'bajando') return;
          // (fase 2) El armador va a esperar lo que pidió el sitio para una imagen: se dice, sin tocar la cuenta
          if (espera) return paso(t, 'bajando', `${String(t.detalle || '').split(' · ')[0]} · el sitio pidió esperar: reintento una página en ${espera} s`);
          paso(t, 'bajando', `${hechas}/${total}`);
          // (0.12.0) El espacio, cada 10 páginas: si falta, el capítulo se corta acá y lo bajado queda en el crudo
          const tramo = Math.floor(hechas / MEDIR_CADA);
          if (hechas < total && tramo > medidas) {
            medidas = tramo;
            const f = faltaEspacio(o.carpeta);
            if (f) pausarPorEspacio(f, t, { hechas, total });
          }
        }, intento);
    } catch (e) {
      // Cortado (el sitio pidió esperar, se canceló, se pausó por espacio): lo bajado queda en el crudo
      cerrarCrudo(t.crudoDir, 'cortado');
      // El sitio pidió esperar con una página y el armador cortó: el capítulo queda incompleto, sin
      // ningún archivo, y el sitio frenado
      if (!e.esperar) throw e;
      anotarEspera(t, e.esperar);
      // (fase 2: con la imagen que agotó sus reintentos, no un genérico)
      if (vigente()) { t.archivos = []; paso(t, 'incompleto', `no guardé nada, para no dejarlo a medias · el sitio pidió esperar (HTTP ${e.esperar.status})${e.esperar.url ? ` con ${e.esperar.url}` : ''}`); }
      return;
    }
    const escritos = res.archivos.filter(a => a.rel).map(a => a.rel);
    // Las páginas que el armador no pudo usar salen del crudo: si alguna había llegado y no servía (una imagen que
    // no se pudo leer o convertir), el próximo intento la vuelve a pedir en vez de reusarla
    for (const k of res.failed || []) if (urls[k - 1]) await crudo.quitar(t.crudoDir, urls[k - 1]);
    // (si mientras bajaba se reintentó, lo de este intento sobra: el nuevo lo vuelve a escribir entero)
    if (t.vez !== vez) { borrarEscritos(o.carpeta, escritos); return; }
    t.archivos = escritos;
    if (t.estado === 'cancelado') return;

    // (0.12.0) De acá al final no se corta (Cancelar no lo toca): ya está todo bajado y escrito, y cortar en el
    // medio dejaría archivos con el nombre de paso
    t.cerrando = true;
    paso(t, 'bajando', 'verificando lo escrito…');
    const { fallas, malos, lecturas } = await verificar(o.carpeta, res);
    const errores = res.archivos.filter(a => a.error);
    const problemas = [];
    if (res.failed.length) problemas.push(res.failed.length === 1 ? `no bajó la página ${res.failed[0]}` : `no bajaron ${res.failed.length} páginas`);
    // Si faltaron porque el sitio pidió esperar (429 o 503), se dice y se anota cuánto pidió
    if (res.failed.length && res.esperar) { problemas.push(`el sitio pidió esperar (HTTP ${res.esperar.status})`); anotarEspera(t, res.esperar); }
    if (r.faltantes) problemas.push(r.faltantes === 1 ? '1 página no cargó' : `${r.faltantes} páginas no cargaron`);
    const juntadas = urls.length + (r.faltantes || 0);
    // (fase 2) El hueco, con las palabras del pedido: lo que dice el lector contra lo que se encontró
    if (esperadas > juntadas) problemas.push(r.total > 0 && !t.elegidas ? `el lector dice ${r.total} y encontré ${juntadas}` : `el capítulo tiene ${esperadas} páginas y encontré ${juntadas}`);
    if ((res.cortadas || []).length) problemas.push(res.cortadas.length === 1 ? `la página ${res.cortadas[0]} llega cortada del sitio (la guardé igual)` : `las páginas ${res.cortadas.join(', ')} llegan cortadas del sitio (las guardé igual)`);
    if (errores.length) problemas.push('no se pudo escribir: ' + errores[0].error);
    if (fallas.length) problemas.push('la verificación falló: ' + fallas.join(' · '));
    // Completo: están todas las páginas que tendría que tener. Cada archivo sale entero si además pasó la verificación.
    const completo = !res.failed.length && res.pages >= esperadas;
    const final = await ponerNombres({ carpeta: o.carpeta, ruta, res, completo, malos, lecturas, dePaso, plan });
    t.archivos = final.rels;
    t.nombre = final.ruta;
    const entero = completo && !errores.length && !fallas.length;
    // Queda en el registro de descargas, también si salió incompleto (así, con qué páginas le faltan)
    const tipos = Object.keys(final.archivos);
    if (tipos.length) {
      anotarDescarga({ serie: regDeAntes ? regDeAntes.serie : serieDelRegistro, numero: regDeAntes ? regDeAntes.numero : num, ruta: regDeAntes ? regDeAntes.ruta : ruta,
                       formatos: Object.fromEntries(tipos.map(k => [k, true])), paginas: res.pages, url: claveUrl, esperadas, faltan: res.failed,
                       incompleto: !entero, archivos: final.archivos, cortadas: res.cortadas || [] });
    }
    // El crudo: si salió entero y verificado, ya no hace falta; si no, se conserva para completarlo sin volver a pedir
    if (entero) crudo.borrar(t.crudoDir);
    else cerrarCrudo(t.crudoDir, 'incompleto', { faltan: res.failed, paginas: res.pages });
    const fuera = t.elegidas ? 0 : (r.descartadas || 0);          // lo que el filtro dejó afuera como publicidad
    const yaEstaban = res.delCrudo || 0;                           // las que no se volvieron a pedir
    paso(t, entero ? 'listo' : 'incompleto', `${res.pages} páginas` + (fuera ? ` (${fuera} descartada${fuera === 1 ? '' : 's'} como publicidad)` : '') +
      (yaEstaban ? ` · ${yaEstaban} ya estaba${yaEstaban === 1 ? '' : 'n'} bajada${yaEstaban === 1 ? '' : 's'}` : '') +
      (problemas.length ? ' · ' + problemas.join(' · ') : ''));
  } catch (e) {
    if (e.esperar && !intento.cortado) anotarEspera(t, e.esperar);      // el capítulo entero falló porque el sitio pidió esperar
    if (t.crudoDir && crudo.leerManifiesto(t.crudoDir)?.estado === 'bajando') cerrarCrudo(t.crudoDir, 'cortado');
    if (vigente()) paso(t, 'falló', String(e.message || e));
  } finally {
    t.cerrando = false;
    if (win && !win.isDestroyed()) win.destroy();
    if (t.intento === intento) t.intento = null;
  }
}

// Cancela lo que falta. El capítulo en curso se corta en el acto (desde la 0.10.4: antes seguía
// hasta terminar el paso en el que estaba), y lo que alcanzó a escribir se borra. (0.12.0) Lo que alcanzó a
// bajar queda en el crudo (para un reintento), y la pausa por espacio se levanta. Un capítulo que ya está
// verificando lo escrito (`cerrando`) termina: ya no le falta nada por bajar.
function cancelar() {
  for (const t of cola) {
    if (!pendiente(t) || t.cerrando) continue;
    cortarIntento(t);
    // (solo el crudo del intento que estaba bajando: un reintento que todavía no empezó tiene anotado el del
    // intento anterior, que quedó 'incompleto' y así se queda)
    if (t.crudoDir && crudo.leerManifiesto(t.crudoDir)?.estado === 'bajando') cerrarCrudo(t.crudoDir, 'cortado');
    t.estado = 'cancelado';
    t.detalle = '';
  }
  if (colaPausada) { colaPausada = null; avisarPausa(); }
  ignorarEspacio = false;
  avisar();
}
function limpiar() {
  for (let i = cola.length - 1; i >= 0; i--) if (!pendiente(cola[i])) cola.splice(i, 1);
  avisar();
}
// Vuelve a poner en la cola todo lo que falló, quedó incompleto o se canceló. Antes se corta el
// intento que siga en curso y se borran los archivos que esa misma tarea había escrito, para
// bajarlo entero de nuevo (si no, quedaría "nombre (1).pdf" al lado del que salió mal). Desde la
// 0.10.4 también los de un capítulo cancelado que alcanzó a escribir.
// (0.12.0) Con "saltear" (y en una reparación) lo escrito no se borra: el intento nuevo lo mira por dentro, se
// queda con lo que está entero y reemplaza lo incompleto recién cuando lo nuevo sale verificado. En los dos
// casos, lo que ya se bajó está en el crudo y no se vuelve a pedir.
function reintentar() {
  let n = 0;
  for (const t of cola) {
    if (!SIN_TERMINAR.has(t.estado)) continue;
    cortarIntento(t);
    if (!t.opciones.saltear && !t.reparar) borrarEscritos(t.opciones.carpeta, t.archivos);
    t.archivos = [];
    t.estado = 'en cola';
    t.detalle = '';
    t.vez = (t.vez || 0) + 1;            // un intento que siga en curso ya no es este
    n++;
  }
  avisar();
  procesar();
  return n;
}
// Para las pruebas: espera a que no quede nada en cola ni en curso (o a que la cola quede en pausa por espacio)
async function colaVacia(ms = 180000) {
  const hasta = Date.now() + ms;
  while (trabajando || (cola.some(pendiente) && !colaPausada)) {
    if (Date.now() > hasta) throw new Error('La cola no terminó a tiempo');
    await espera(200);
  }
  return cola.map(publico);
}

// ── Series que seguís ────────────────────────────────
// Cada una es la dirección de la página con sus capítulos y el nombre de la serie. "Buscar lo
// nuevo" abre esas páginas (de a una, con una pausa) y dice qué capítulos hay que no tenés.
// Siempre arranca con un toque tuyo: el programa no revisa nada por su cuenta.
const novedades = new Map();        // dirección → lo que encontró la última búsqueda
const verSeguidas = () => config.seguidas.map(x => ({ ...x, ...(novedades.get(x.url) || {}), items: undefined }));
function seguirSerie({ url, serie } = {}) {
  serie = String(serie || '').trim();
  if (!esWeb(url) || !serie) throw new Error('Para seguir una serie hace falta su dirección y su nombre (el cuadro "Serie")');
  const clave = claveDe(url);
  guardarConfig({ seguidas: [...config.seguidas.filter(x => claveDe(x.url) !== clave), { url: String(url), serie }] });
  return verSeguidas();
}
function dejarDeSeguir(url) {
  novedades.delete(url);
  guardarConfig({ seguidas: config.seguidas.filter(x => x.url !== url) });
  return verSeguidas();
}
// Qué hay de nuevo en una serie seguida: los capítulos de su página que no están en el disco,
// en tu colección ni en el registro. "nuevos" son los posteriores al último que tenés;
// "huecos", los que faltan más atrás.
async function novedadesDe(x) {
  const r = await analizar(x.url);
  const lista = r.listas.filter(l => l.tipo === 'capitulos').sort((a, b) => b.items.length - a.items.length)[0];
  if (!lista) throw new Error('No encontré la lista de capítulos en esa página');
  const items = lista.items.filter(i => Number.isFinite(i.numero));
  const d = revisarDisco({ serie: x.serie, numeros: items.map(i => i.numero) });
  const mios = new Set([...d.tengo, ...d.bajados.map(b => b.numero)]);
  const ultimo = mios.size ? Math.max(...mios) : -Infinity;
  const faltan = items.filter(i => !mios.has(i.numero));
  const nuevos = faltan.filter(i => i.numero > ultimo);
  return { cuantos: items.length, tengo: mios.size, nuevos: nuevos.length, rango: enRangos(nuevos.map(i => i.numero)),
           huecos: enRangos(faltan.filter(i => i.numero < ultimo).map(i => i.numero)), sinMirar: d.sinMirar.length,
           items: nuevos.map(i => ({ url: i.url, texto: i.texto, numero: i.numero, volumen: i.seccion || '', titulo: i.texto })) };
}
async function buscarNovedades() {
  for (const [k, x] of config.seguidas.entries()) {
    if (k) await espera(PRUEBA ? 50 : 1500);
    avance(`Buscando lo nuevo de ${x.serie} (${k + 1} de ${config.seguidas.length})…`);
    try { novedades.set(x.url, { ...(await novedadesDe(x)), error: '', revisada: new Date().toISOString() }); }
    catch (e) { novedades.set(x.url, { error: String(e.message || e), nuevos: 0, items: [], revisada: new Date().toISOString() }); }
  }
  return verSeguidas();
}
// Pone en la cola lo nuevo de una serie seguida (o de todas, sin dirección)
function bajarNovedades(url) {
  let n = 0;
  for (const x of config.seguidas) {
    const nov = novedades.get(x.url);
    if ((url && x.url !== url) || !nov || !nov.items.length) continue;
    encolar(nov.items, { serie: x.serie });
    n += nov.items.length;
    novedades.set(x.url, { ...nov, nuevos: 0, rango: '', items: [], enCola: nov.items.length });
  }
  return { encolados: n, seguidas: verSeguidas() };
}

// Las páginas de un capítulo, todas, con lo que el filtro marcó como publicidad: para
// revisarlas a mano antes de bajarlo
async function paginasDe(url) {
  const win = await abrirPagina(url);
  try { return await pedir(win, 'revisar', { recorrer: true }, 240000); }
  finally { win.destroy(); }
}

// ── La galería del sitio (0.11.0) ────────────────────
// Todos los títulos del listado de un sitio, con su tapa. El recorrido está en galeria.js; acá se le
// da lo de siempre: las páginas se abren y se analizan igual que con Analizar, entre una y otra va
// la pausa de la cola, y el freno es el mismo mapa (noAntesDe) que mira la cola.
const galerias = crearGalerias({
  archivo: () => path.join(app.getPath('userData'), 'galerias.json'), PRUEBA,
  abrirPagina, pedir, espera, pausa: PAUSA,
  falta: (url) => (noAntesDe.get(sitioDe(url)) || 0) - Date.now(),
  frenar: (url, esperar) => anotarEspera({ url }, esperar),
  revisarTitulos, novedadesDe, encolar,
  avisar: (evento) => { if (ui && !ui.isDestroyed()) ui.webContents.send('galeria', evento); },
  // (0.12.5) el avance del catálogo que se está leyendo (las series nuevas de cada página)
  avisarListado: (evento) => { if (ui && !ui.isDestroyed()) ui.webContents.send('catalogo', evento); },
});

// ── El catálogo de un sitio (0.12.5) ─────────────────
// Lo que se sabe de un sitio (por su origen): si la entrada sola a su listado ya falló. Se guarda con la configuración.
const origenDeUrl = (u) => { try { return new URL(u).origin; } catch { return ''; } };
function sitioGuardado(url) { return config.sitios[origenDeUrl(url)] || null; }
function anotarSinCatalogo({ url, probados } = {}) {
  const o = origenDeUrl(url);
  if (!o) return null;
  const lista = (Array.isArray(probados) ? probados : []).slice(0, 5).map(p => ({ url: String((p && p.url) || ''), texto: String((p && p.texto) || '').slice(0, 80), series: +(p && p.series) || 0, error: String((p && p.error) || '').slice(0, 160) }));
  guardarConfig({ sitios: { ...config.sitios, [o]: { ...(config.sitios[o] || {}), sinCatalogo: { fecha: new Date().toISOString(), probados: lista } } } });
  return config.sitios[o];
}
// Una dirección del portapapeles, si es de un sitio que ya conocés (un favorito, una reciente, una serie seguida o un
// sitio con galería): esa la usa la ventana al abrirse. Otra cosa (texto, una dirección de un sitio nuevo) no se toca.
// En las pruebas no se lee el portapapeles de verdad: se usa lo que pongan (simularPortapapeles).
let portapapelesSimulado = '';
function direccionDelPortapapeles() {
  let texto = '';
  try { texto = PRUEBA ? portapapelesSimulado : clipboard.readText(); } catch {}
  const u = String(texto || '').trim();
  if (!/^https?:\/\/\S+$/i.test(u) || u.length > 2000) return '';
  const o = origenDeUrl(u);
  if (!o) return '';
  const conocidos = new Set([...guardados.map(s => s.url), ...config.recientes.map(r => r && r.url), ...config.seguidas.map(s => s && s.url),
    ...galerias.lista().map(g => g.inicio)].map(origenDeUrl).filter(Boolean));
  return conocidos.has(o) ? u : '';
}

// ── Ventana del programa ─────────────────────────────
async function abrirUI(visible = true) {
  ui = new BrowserWindow({
    width: 1120, height: 820, minWidth: 760, minHeight: 560, show: false, backgroundColor: '#1a1a2e',
    title: 'Manga Reader',
    webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false, preload: path.join(__dirname, 'preload_ui.js') },
  });
  ui.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  ui.webContents.on('will-navigate', (e) => e.preventDefault());            // la interfaz no navega a ningún lado
  // Windows se apaga, se reinicia o se cierra la sesión con el programa abierto (0.11.3): en Windows
  // eso no avisa con before-quit, y lo de la galería se guarda acá (lo mismo que al salir)
  ui.on('session-end', () => { galerias.alSalir(); verificados.escribir(); });
  await ui.loadFile(path.join(__dirname, 'ui', 'index.html'));
  if (visible) ui.show();
  return ui;
}

// Pedidos de la interfaz. Los errores vuelven como texto, para mostrarlos tal cual.
// Cada canal tiene un manejador; `correr` es el camino por el que pasan los pedidos de la ventana
// y los botones del aviso de Windows: el mismo manejador, con el mismo manejo de errores.
const manejadores = new Map();
async function correr(canal, arg) {
  try { return { ok: true, valor: await manejadores.get(canal)(arg) }; }
  catch (err) { return { ok: false, error: String(err.message || err) }; }
}
function atender(canal, fn) {
  manejadores.set(canal, fn);
  ipcMain.handle(canal, async (e, arg) => {
    // (con la ventana ya cerrada, ui.webContents rompe: el pedido llegó tarde, de una ventana que ya no está)
    if (!ui || ui.isDestroyed() || e.sender !== ui.webContents) return { ok: false, error: 'Pedido de una ventana desconocida' };
    return correr(canal, arg);
  });
}
// Un favorito como lo muestra la interfaz: con su resumen ("Manga · Español") y a qué filtro de tipo entra
const favorito = (s) => ({ ...s, resumen: sitios.resumenSitio(s),
  manga: sitios.filtrarSitios([s], { tipo: 'manga' }).length > 0, comics: sitios.filtrarSitios([s], { tipo: 'comics' }).length > 0 });

// Cómo quedaría guardado un capítulo con una plantilla de nombres: uno bajado desde una lista
// (con tomo y nombre) y uno suelto. Y los avisos: nombres que chocan, marcadores que no existen.
function vistaDePlantilla(texto) {
  const tpl = String(texto || '').trim() || nucleo.PLANTILLA_DEFECTO, anio = String(new Date().getFullYear());
  const muestra = (datos) => nucleo.aplicarPlantilla(tpl, { ...datos, anio, sitio: 'sitio.com' });
  return {
    lista: muestra({ serie: 'One Piece', saga: '01 East Blue', volumen: 'Tomo 1', numero: '0005', titulo: 'Capítulo 5' }),
    suelto: muestra({ serie: 'Naruto', saga: '', volumen: '', numero: '0300', titulo: '' }),
    choca: nucleo.plantillaColisiona(tpl), raros: nucleo.marcadoresDesconocidos(tpl), predeterminada: nucleo.PLANTILLA_DEFECTO,
  };
}

// Las últimas direcciones que se analizaron a mano (las más nuevas primero, sin repetir)
function agregarReciente({ url, titulo } = {}) {
  if (!esWeb(url)) return config.recientes;
  const clave = claveDe(url);
  const lista = [{ url: String(url), titulo: String(titulo || '').slice(0, 120) }, ...config.recientes.filter(r => r && claveDe(r.url) !== clave)].slice(0, 15);
  return guardarConfig({ recientes: lista }).recientes;
}

atender('analizar', (url) => analizar(String(url || '').trim()));
atender('seguir', ({ url, max, conocidas }) => seguir(url, Math.min(Math.max(1, +max || 10), 50), Array.isArray(conocidas) ? conocidas.map(String) : []));
atender('buscar-en-sitio', (dato) => buscarEnSitio(dato || {}));
atender('links', ({ texto, modo, desde }) => nucleo.chaptersFromLinks(texto, modo, desde));
atender('descargar', ({ items, opciones }) => encolar(items, opciones));
atender('cancelar', () => cancelar());
atender('limpiar', () => limpiar());
atender('config:leer', () => ({ ...config, nucleo: nucleo.version }));
atender('config:guardar', (c) => guardarConfig(c || {}));
atender('saga', ({ serie, numero }) => nucleo.sagaDe(serie, numero));
atender('guardados:leer', () => guardados.map(favorito));
atender('guardados:agregar', (dato) => { const r = guardarLinks(dato || {}); return { ...r, lista: r.lista.map(favorito) }; });
atender('guardados:quitar', (urls) => quitarLinks(urls).map(favorito));
atender('reintentar', () => reintentar());
atender('paginas', (url) => paginasDe(String(url || '').trim()));
atender('disco', (pedido) => revisarDisco(pedido || {}));
atender('plantilla:vista', (texto) => vistaDePlantilla(texto));
atender('sagas:revisar', (texto) => { const r = parseSagas(String(texto || '')); return { series: Object.keys(r.table).length, errores: r.errors }; });
atender('reciente', (dato) => agregarReciente(dato || {}));
atender('titulos', (pedido) => revisarTitulos(pedido || {}));
atender('registro:leer', () => verRegistro());
atender('registro:quitar', (clave) => quitarDelRegistro(String(clave || '')));
// Tu colección: carpetas donde también se mira lo que ya tenés (por ejemplo, la de Google Drive)
atender('biblioteca:agregar', async () => {
  const r = await dialog.showOpenDialog(ui, { title: 'Una carpeta de tu colección', properties: ['openDirectory'] });
  if (r.canceled || !r.filePaths[0]) return config.bibliotecas;
  return guardarConfig({ bibliotecas: [...new Set([...config.bibliotecas, r.filePaths[0]])] }).bibliotecas;
});
atender('carpetas', () => ({ sinMirar: sinMirar(config.carpeta) }));
atender('vincular', async ({ serie, carpeta } = {}) => {
  if (!carpeta) {                    // sin carpeta: se elige con el diálogo
    const r = await dialog.showOpenDialog(ui, { title: `La carpeta donde tenés ${serie}`, properties: ['openDirectory'] });
    if (r.canceled || !r.filePaths[0]) return config.vinculos[claveSerie(serie)] || [];
    carpeta = r.filePaths[0];
  }
  return vincular(serie, carpeta);
});
atender('desvincular', (serie) => desvincular(String(serie || '')));
atender('seguidas:leer', () => verSeguidas());
atender('seguidas:seguir', (dato) => seguirSerie(dato || {}));
atender('seguidas:dejar', (url) => dejarDeSeguir(String(url || '')));
atender('seguidas:buscar', () => buscarNovedades());
atender('seguidas:bajar', (url) => bajarNovedades(url ? String(url) : ''));
// La galería del sitio: la guardada de la dirección que se pase (o null), recorrer ({ url, tope, modo:
// 'nueva' | 'refrescar' | 'seguir' }), cancelar el recorrido, marcar series, buscar lo nuevo de las
// marcadas y ponerlo en la cola, y olvidar la galería de un sitio
atender('galeria:de', (url) => galerias.de(String(url || '')));
atender('galeria:marcas', (sitio) => galerias.marcas(String(sitio || '')));          // solo lo que ya tenés de cada título
atender('galeria:recorrer', (pedido) => galerias.recorrer(pedido || {}));
atender('galeria:cancelar', () => galerias.cancelar());
atender('galeria:marcar', (pedido) => galerias.marcar(pedido || {}));
atender('galeria:buscar-nuevo', (sitio) => galerias.buscarNuevo(String(sitio || '')));
atender('galeria:encolar-nuevo', (sitio) => galerias.encolarNuevo(String(sitio || '')));
atender('galeria:olvidar', (sitio) => galerias.olvidar(String(sitio || '')));
// (0.12.5) El catálogo de un sitio: leer su listado entero ({ url, paginas, total, vistas, id }), pararlo, lo que se
// sabe del sitio (si la entrada sola ya falló) y anotar que falló; y la dirección del portapapeles, si es de un sitio conocido
atender('catalogo:listar', (pedido) => galerias.listar(pedido || {}));
atender('catalogo:parar', () => galerias.pararListado());
atender('sitio:leer', (url) => sitioGuardado(String(url || '')));
atender('sitio:sin-catalogo', (dato) => anotarSinCatalogo(dato || {}));
atender('portapapeles', () => direccionDelPortapapeles());
atender('biblioteca:quitar', (carpeta) => guardarConfig({ bibliotecas: config.bibliotecas.filter(c => c !== carpeta) }).bibliotecas);
atender('tapa', ({ url, pagina }) => tapa(String(url || ''), String(pagina || '')));
atender('carpeta', async () => {
  const r = await dialog.showOpenDialog(ui, { title: 'Carpeta donde guardar', defaultPath: config.carpeta, properties: ['openDirectory', 'createDirectory'] });
  return r.canceled || !r.filePaths[0] ? config.carpeta : guardarConfig({ carpeta: r.filePaths[0] }).carpeta;
});
// (en las pruebas de siempre no se abre el Explorador: se anota qué carpeta se habría abierto)
const carpetasAbiertas = [];
atender('abrir-carpeta', async () => {
  await fs.promises.mkdir(config.carpeta, { recursive: true });
  if (PRUEBA && !AVISOS) { carpetasAbiertas.push(config.carpeta); return ''; }
  return shell.openPath(config.carpeta);
});

// (0.12.0) No perder trabajo: la pausa por espacio, "Revisar carpeta" y el crudo (en Ajustes)
// Lo que ocupa el crudo: { bytes, texto, capitulos, protegidos (los de un capítulo en la cola o incompleto:
// "Borrar el crudo" no los toca), carpeta }
// (fase 2: `incompletos` e `incompletosTexto`: cuántos de esos son de un capítulo incompleto y cuánto ocupan; son los
// que "Borrar el crudo" ofrece borrar también, con confirmación)
function verCrudo() {
  const caps = crudo.capitulos();
  const bytes = caps.reduce((n, c) => n + c.tam, 0);
  const incompletos = caps.filter(c => protegidoDelCrudo(c) && !enLaCola(c));
  const enIncompletos = incompletos.reduce((n, c) => n + c.tam, 0);
  return { bytes, texto: enMB(bytes), capitulos: caps.length, protegidos: caps.filter(protegidoDelCrudo).length, carpeta: crudo.raiz(),
           incompletos: incompletos.length, incompletosBytes: enIncompletos, incompletosTexto: enMB(enIncompletos) };
}
// (fase 2) Con `incompletos`, también el crudo de los capítulos incompletos (el de uno que está en la cola, nunca):
// al reintentarlos se vuelven a pedir todas sus páginas. Es la decisión del 08-12-2026 sobre el crudo de un capítulo
// que nunca se va a completar (una página que el sitio ya no tiene): el barrido de 30 días lo sigue respetando.
function borrarCrudo(pedido) {
  const r = crudo.barrer({ protegido: pedido && pedido.incompletos ? enLaCola : protegidoDelCrudo });
  return { borrados: r.borrados, liberado: enMB(r.bytes), ...verCrudo() };
}
atender('pausa:leer', () => (colaPausada ? { texto: colaPausada.texto } : null));
atender('cola:seguir', (pedido) => seguirCola({ igual: !!(pedido && pedido.igual) }));
atender('carpeta:revisar', (pedido) => revisarCarpeta(pedido || {}));
atender('carpeta:cancelar', () => { if (revisando) revisando.cortar = true; return !!revisando; });
atender('carpeta:reparar', (items) => encolarReparacion(items));
atender('carpeta:marcar', (pedido) => marcarIncompleto(pedido || {}));
atender('crudo:ver', () => verCrudo());
atender('crudo:borrar', (pedido) => borrarCrudo(pedido || {}));
// (fase 2) "Cargar a mano" en "Revisar páginas": la secuencia con el molde (paginasAMano, de la extensión). No baja nada.
atender('paginas:a-mano', (datos) => nucleo.paginasAMano(datos || {}, (datos && Array.isArray(datos.conocidas)) ? datos.conocidas : []));

// ── Proxy de prueba (tests/proxy.js) ─────────────────
// Con MR_PROXY=<dirección del proxy> o --proxy=<dirección>, todo lo que se le pide al sitio que
// está detrás del proxy pasa por él: así se puede provocar un 429 o un 503 de verdad contra un
// sitio real. El proxy dice a qué sitio reenvía (en /__proxy). Sin eso no se registra nada y
// todo va directo, como siempre.
let proxyActual = null;
async function usarProxy(proxy, sitio) {
  const ses = session.fromPartition(PARTICION);
  if (!proxy) { ses.webRequest.onBeforeRequest(null); proxyActual = null; return null; }
  proxy = new URL(proxy).origin;
  if (!sitio) {
    const r = await fetch(proxy + '/__proxy', { signal: AbortSignal.timeout(5000) });
    sitio = (await r.json()).sitio;
  }
  sitio = new URL(sitio).origin;
  // (lo que ya estaba en la caché no pasaría por el proxy: se borra al empezar a usarlo)
  await ses.clearCache();
  ses.webRequest.onBeforeRequest((d, cb) => cb(d.url.startsWith(sitio + '/') ? { redirectURL: proxy + d.url.slice(sitio.length) } : {}));
  proxyActual = { proxy, sitio };
  return proxyActual;
}
const proxyPedido = () => process.env.MR_PROXY || (process.argv.find(a => a.startsWith('--proxy=')) || '').slice('--proxy='.length);

// ── El primer aviso de Windows ───────────────────────
// Windows muestra en pantalla los avisos de una aplicación que tiene un acceso directo en el menú
// Inicio con su identificador (AUMID). Si no lo hay, Electron lo crea la primera vez que muestra un
// aviso, y ese primero va directo al centro de notificaciones, sin salir en pantalla: el primer lote
// que terminaba no avisaba. Desde la 0.10.4, al arrancar, si ese acceso directo todavía no está, se
// muestra un aviso mudo que se cierra enseguida: Electron crea el acceso directo y el primer aviso de
// verdad ya sale en pantalla. Con el programa instalado, el acceso directo lo crea el instalador.
// Windows tarda en tomar el acceso directo nuevo: un aviso que llega en el primer segundo se pierde,
// y arrastra a los que vienen unos segundos detrás (medido el 25-11-2026: a 0,5 y 1 s se perdieron,
// y con ellos uno a los 9 s; a 2 y 5 s salieron, 4 de 4). Por eso, si la cola termina en ese rato,
// su aviso espera hasta AVISO_TRAS_ACCESO después de que aparece el acceso directo.
const AVISO_TRAS_ACCESO = 5000;
let avisosListos = Promise.resolve();     // se cumple cuando un aviso ya puede salir en pantalla
let estadoAvisos = '';                    // qué se hizo al arrancar (para las pruebas)
function accesoDelPrograma() {
  const raices = [path.join(app.getPath('appData'), 'Microsoft', 'Windows', 'Start Menu', 'Programs'),
                  path.join(process.env.ProgramData || 'C:\\ProgramData', 'Microsoft', 'Windows', 'Start Menu', 'Programs')];
  // Primero los que están sueltos en el menú Inicio (ahí lo deja Electron, y también el instalador) y
  // después los de las carpetas: leer cada uno cuesta, y así el de todos los días aparece enseguida
  // (medido el 25-11-2026 con 191 accesos directos: de 140 a 280 ms leerlos todos)
  const sueltos = [], enCarpetas = [];
  const recorrer = (d, nivel) => {
    let es = [];
    try { es = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const e of es) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) { if (nivel < 3) recorrer(p, nivel + 1); }
      else if (/\.lnk$/i.test(e.name)) (nivel ? enCarpetas : sueltos).push(p);
    }
  };
  raices.forEach(r => recorrer(r, 0));
  const esDelPrograma = (p) => { try { return shell.readShortcutLink(p).appUserModelId === AUMID; } catch { return false; } };
  return sueltos.find(esDelPrograma) || enCarpetas.find(esDelPrograma) || '';
}
function prepararAvisos() {
  if (process.platform !== 'win32' || !Notification.isSupported()) { estadoAvisos = 'sin avisos de Windows'; return; }
  const ya = accesoDelPrograma();
  if (ya) { estadoAvisos = 'el acceso directo ya estaba: ' + path.basename(ya); return; }
  const mudo = new Notification({ title: 'Manga Reader', body: 'Listo para avisarte cuando termine la cola.', silent: true });
  mudo.show();
  setTimeout(() => { try { mudo.close(); } catch {} }, 2000);
  estadoAvisos = 'aviso mudo al arrancar: esperando el acceso directo';
  avisosListos = (async () => {
    let creado = '';
    for (let i = 0; i < 25 && !(creado = accesoDelPrograma()); i++) await espera(200);
    estadoAvisos = creado ? 'acceso directo creado al arrancar: ' + path.basename(creado) : 'aviso mudo al arrancar, pero el acceso directo no apareció en 5 s';
    await espera(AVISO_TRAS_ACCESO);
  })();
}

// ── Arranque ─────────────────────────────────────────
if (!PRUEBA && !HUMO && !app.requestSingleInstanceLock({ proxy: proxyPedido() })) {
  if (proxyPedido()) console.log('El programa ya está abierto: MR_PROXY o --proxy= no se aplican a esa ventana. La que está abierta lo avisa, con un botón para cerrarla y abrirla de nuevo con el proxy.');
  app.quit();
}
// Se abrió otra vez. Si fue con el proxy de prueba y esta ventana no lo usa (o usa otro), la ventana
// lo dice, con un botón para cerrar y abrir de nuevo con él (0.10.4: hasta la 0.10.3 solo lo decía la consola)
let proxyEnEspera = '';
app.on('second-instance', (_e, argv, _dir, datos) => {
  if (ui && !ui.isDestroyed()) { if (ui.isMinimized()) ui.restore(); ui.focus(); }
  const pedido = (datos && datos.proxy) || (argv.find(a => a.startsWith('--proxy=')) || '').slice('--proxy='.length);
  let origen = '';
  try { origen = pedido ? new URL(pedido).origin : ''; } catch {}
  if (!origen || origen === proxyActual?.proxy) return;
  proxyEnEspera = origen;
  if (ui && !ui.isDestroyed()) ui.webContents.send('aviso-proxy', { proxy: origen, actual: proxyActual?.proxy || '' });
  console.log(`[aviso-proxy] se pidió el proxy ${origen} con el programa ya abierto ${proxyActual ? 'con otro' : 'sin él'}`);
});
// El botón del aviso: cierra y abre de nuevo, con el proxy pedido
atender('reabrir-con-proxy', () => {
  if (!proxyEnEspera) throw new Error('No hay ningún proxy pedido');
  app.relaunch({ args: process.argv.slice(1).filter(a => !a.startsWith('--proxy=')).concat('--proxy=' + proxyEnEspera) });
  setTimeout(() => { galerias.alSalir(); verificados.escribir(); app.exit(0); }, 300);      // (app.exit no avisa con before-quit: lo de la galería se guarda acá)
  return true;
});
app.on('window-all-closed', () => { if (!PRUEBA) app.quit(); });
// Al salir, lo de la galería que no se había escrito: un recorrido en curso (queda lo juntado) y las
// marcas de series, que se guardan juntas un rato después de la última (0.11.2). (0.12.0) Y lo ya
// verificado, que también se escribe un rato después del último cambio.
app.on('before-quit', () => { galerias.alSalir(); verificados.escribir(); });

app.whenReady().then(async () => {
  Menu.setApplicationMenu(null);
  // (con MR_DATOS, que es de las pruebas, no se toca el menú Inicio)
  if ((!PRUEBA || AVISOS) && !HUMO && !process.env.MR_DATOS) prepararAvisos();
  leerConfig();
  if (!PRUEBA) { leerGuardados(); leerRegistro(); galerias.leer(); }      // las pruebas arrancan con todo vacío y no lo escriben
  // (0.12.0) El barrido del crudo de más de 30 días, al abrir (con el registro ya leído: no toca lo incompleto)
  if (!PRUEBA && !HUMO) barrerAlAbrir();
  // La máquina se suspende (0.11.3): lo de la galería que esperaba se escribe ya, sin dar nada por
  // cerrado (si la máquina vuelve, todo sigue; si no vuelve, queda lo guardado). (0.12.0) Lo verificado, también.
  powerMonitor.on('suspend', () => { galerias.alSuspender(); verificados.escribir(); });
  prepararSesion();
  if (HUMO) {
    try {
      await abrirUI(false);
      const interfaz = await ui.webContents.executeJavaScript('typeof mr + " · " + document.querySelectorAll("button").length + " botones"');
      await prepararArmador();
      const arma = await armador.webContents.executeJavaScript('typeof armar');
      console.log(`HUMO OK · interfaz: ${interfaz} · armador: ${arma} · núcleo: ${nucleo.version} · datos: ${app.getPath('userData')} · colección: ${config.bibliotecas.length} carpeta(s), ${config.bibliotecas.filter(c => fs.existsSync(c)).length} a la vista`);
      app.exit(0);
    } catch (e) {
      console.log('HUMO FALLA · ' + (e.stack || e));
      app.exit(1);
    }
    return;
  }
  if (PRUEBA) {
    // "electron . --prueba": corre las pruebas del programa contra un sitio de prueba local
    // (con --avisos, la del aviso de Windows y sus botones apretados de verdad)
    const archivoDePrueba = AVISOS ? 'avisos.js' : 'prueba.js';
    const fallas = await require(DIR_PRUEBAS ? path.resolve(DIR_PRUEBAS, archivoDePrueba) : '../tests/' + archivoDePrueba)({ analizar, seguir, buscarEnSitio, encolar, colaVacia, cancelar, limpiar, guardarConfig, abrirUI, nucleo,
      guardarLinks, quitarLinks, guardados: () => guardados, tapa, reintentar, paginasDe, revisarDisco, vistaDePlantilla, agregarReciente,
      revisarTitulos, verRegistro, quitarDelRegistro, vincular, desvincular, sinMirar, seguirSerie, dejarDeSeguir, buscarNovedades, bajarNovedades, ultimoAviso: () => ultimoAviso, config: () => config,
      // el freno, el proxy y el aviso de fin de cola
      verCola: () => cola.map(publico), usarProxy, esperaDe: (url) => Math.max(0, (noAntesDe.get(sitioDe(url)) || 0) - Date.now()), olvidarEsperas: () => noAntesDe.clear(),
      armarAvisoDeFin, mostrarAvisoDeFin, avisoDeFin: () => avisoDeFin, carpetasAbiertas,
      // (0.10.4) por dónde se supo que la página pidió esperar, las ventanas de páginas abiertas y
      // una demora antes de escribir cada archivo del armador (para cortar un intento en el medio)
      ultimaDeteccion: () => ultimaDeteccion, ventanasDePaginas: () => [...ventanasDePaginas], demorarGuardado: (ms) => { demoraDeGuardado = +ms || 0; },
      estadoAvisos: () => estadoAvisos, empaquetado: app.isPackaged, ejecutable: process.execPath, aumid: AUMID,
      // (0.11.0) la galería del sitio
      galerias,
      // (0.12.0) no perder trabajo: el espacio (simulado, en MB libres; null para medirlo de verdad), la pausa,
      // "Revisar carpeta", las reparaciones, el crudo, el registro y cuántos archivos se leyeron enteros
      simularEspacio: (mb) => { espacioSimulado = mb == null ? null : +mb; }, seguirCola, pausa: () => (colaPausada ? { ...colaPausada } : null),
      estropearAlEscribir: (n) => { estropearEscritos = +n || 0; },
      revisarCarpeta, cancelarRevision: () => { if (revisando) revisando.cortar = true; }, encolarReparacion, marcarIncompleto,
      crudo, verCrudo, borrarCrudo, barrerCrudoViejo: (ahora) => crudo.barrer({ viejos: true, protegido: protegidoDelCrudo, ahora }),
      registro: () => registro, lecturas: () => verificados.lecturas(), dirDatos,
      // (0.12.4) la verificación de direcciones sin una ventana de página (lo mismo que contesta pagina:traer), el
      // freno que pasa de un pedido al siguiente (por sitio, en ms que faltan) y vaciarlo
      traer: traerDirecciones, frenoVigente, olvidarFreno: () => verificadorDe().freno.clear(),
      // (0.12.5) el portapapeles (en las pruebas no se lee el de verdad) y lo que se sabe de cada sitio
      simularPortapapeles: (t) => { portapapelesSimulado = String(t || ''); }, direccionDelPortapapeles,
      olvidarSitios: () => guardarConfig({ sitios: {} }) })
      .catch((e) => { console.log('FALLA la prueba se cortó: ' + (e.stack || e)); return 1; });
    if (datosDePrueba) { try { fs.rmSync(datosDePrueba, { recursive: true, force: true }); } catch {} }      // (el crudo de las pruebas)
    app.exit(fallas ? 1 : 0);
    return;
  }
  // Con el proxy de prueba pedido (MR_PROXY o --proxy=), lo del sitio de atrás pasa por él
  if (proxyPedido()) {
    await usarProxy(proxyPedido()).then(
      (p) => console.log(`Proxy de prueba: lo de ${p.sitio} pasa por ${p.proxy}`),
      (e) => console.log(`No pude usar el proxy de prueba (${proxyPedido()}): ${e.message}. Sigo sin él.`));
  }
  // (MR_OCULTA, solo junto con MR_DATOS: las pruebas que abren el programa de verdad no le ponen la ventana en la pantalla a nadie)
  await abrirUI(!(process.env.MR_DATOS && process.env.MR_OCULTA));
  if (proxyActual) ui.setTitle(`Manga Reader · por el proxy de prueba (${proxyActual.proxy})`);
});
