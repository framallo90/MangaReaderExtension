// Service worker con chrome.* simulado: guardado (runBuild), inyección del script en la
// pestaña (tellTab) y un capítulo de un lote (batchChapter).
// Uso: node tests/test_descargas.js "<carpeta de la versión>/manga-reader-ext"
const fs = require('fs'), vm = require('vm'), path = require('path');
const { probador } = require('./extraer');
const src = fs.readFileSync(path.join(process.argv[2], 'background.js'), 'utf8');
// Los scripts que el manifest carga en cada pestaña: los que se inyectan a mano tienen que ser los mismos
const MANIFEST = JSON.parse(fs.readFileSync(path.join(process.argv[2], 'manifest.json'), 'utf8'));
const SCRIPTS = MANIFEST.content_scripts[0].js;
// Hasta la 2.10 se inyectaba también la hoja de estilos; desde la 2.11 va adentro del shadow root
const CSS = (MANIFEST.content_scripts[0].css || []).map(f => `css ${f} | `).join('');
const { eq, fin } = probador();
// (filtros: con qué filtro se registró cada oyente, por ejemplo los tipos de pedido de webRequest)
const ev = () => { const ls = [], filtros = []; return { addListener: (f, filtro) => { ls.push(f); filtros.push(filtro); }, removeListener: f => { const i = ls.indexOf(f); if (i >= 0) ls.splice(i, 1); },
  emit: (...a) => [...ls].forEach(f => f(...a)), count: () => ls.length, hasListener: f => ls.includes(f), filtros }; };
const wait = (ms) => new Promise(r => setTimeout(r, ms));

// Desde la 2.11 el script corre en todos los marcos de la pestaña y el service worker elige a cuál
// hablarle según cuántas candidatas cuenta cada uno
const MARCOS = (MANIFEST.content_scripts[0].all_frames === true);

// build: lo que responde el documento offscreen · results: cómo termina cada descarga, por URL
// ('complete' por defecto, 'interrupted', 'hang') · onTabMessage: lo que responde la pestaña
// marcos: lo que cuenta cada marco de la pestaña, [[frameId, candidatas]…] (-1: no tiene el script);
// puede ser una función, para que cambie de una vez a la otra. Desde la 2.11.4 cada marco dice
// además sus páginas y cuáles cargaron: [frameId, candidatas, urls, cargadas]
// guardado: lo que hay en chrome.storage.local al empezar
// rapido (2.11.6): el reloj del service worker (Date.now) también corre 500 veces más rápido, como sus esperas
function setup({ build, results = {}, invalidName = false, onTabMessage, marcos = [[0, 0]], guardado = {}, rapido = false } = {}) {
  const onChanged = ev(); let nextId = 1, jobN = 0, offscreen = 0;
  const items = {}, log = [], revoked = [], tabLog = [], t = { closed: 0, onRemove: null, insignias: [], colores: [], avisos: [], avisosCerrados: [], mostradas: [], abiertas: [] };
  // chrome.storage.local de mentira. Cada lectura y cada escritura tardan un instante, como las
  // de verdad: así se nota si dos cambios seguidos se pisan.
  const datos = JSON.parse(JSON.stringify(guardado)), escrituras = [];
  const instante = () => new Promise(r => setTimeout(r, 1));
  const copia = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
  const local = {
    get: async (claves) => { await instante(); const o = {}; for (const k of [].concat(claves || Object.keys(datos))) if (k in datos) o[k] = copia(datos[k]); return o; },
    set: async (o) => { await instante(); for (const [k, v] of Object.entries(o)) { datos[k] = copia(v); escrituras.push(k); } },
    remove: async (claves) => { await instante(); for (const k of [].concat(claves)) { delete datos[k]; escrituras.push('-' + k); } },
  };
  const finishDownload = (id, result) => {
    items[id].state = result;
    if (result === 'interrupted') items[id].error = 'FILE_FAILED';
    onChanged.emit({ id, state: { current: result }, ...(result === 'interrupted' ? { error: { current: 'FILE_FAILED' } } : {}) });
  };
  const chrome = {
    runtime: {
      onInstalled: ev(), onMessage: ev(),
      getContexts: async () => (offscreen ? [{}] : []),
      getPlatformInfo: async () => ({}),
      sendMessage: async (m) => {
        if (m.target !== 'offscreen') return {};
        if (m.action === 'revoke') { revoked.push(...m.urls); return undefined; }
        return typeof build === 'function' ? build(m) : build;
      },
    },
    contextMenus: { onClicked: ev(), removeAll: f => f && f(), create() {} },
    commands: { onCommand: ev() },
    storage: { local, onChanged: ev() },
    // Las respuestas que ve el service worker (2.11.2: la cabecera Retry-After de la página del capítulo)
    webRequest: { onHeadersReceived: ev() },
    // La insignia del ícono y las notificaciones: se anota lo que se les pide
    action: { setBadgeText: (o) => { t.insignias.push(o.text); }, setBadgeBackgroundColor: (o) => { t.colores.push(o.color); } },
    notifications: { onButtonClicked: ev(), create: (id, o) => { t.avisos.push({ id, ...o }); }, clear: (id) => { t.avisosCerrados.push(id); } },
    offscreen: { createDocument: async () => { offscreen++; }, closeDocument: async () => { t.closed++; offscreen = 0; } },
    downloads: {
      onChanged,
      show: (id) => { t.mostradas.push(id); },
      search: async ({ id }) => [items[id]],
      download: async (o) => {
        if (invalidName && /[^\x20-\x7E]/.test(o.filename)) throw new Error('Invalid filename');
        const id = nextId++;
        log.push(o.filename);
        items[id] = { id, state: 'in_progress', url: o.url };
        const result = results[o.url] || 'complete';
        if (result !== 'hang') setTimeout(() => finishDownload(id, result), 5);
        return id;
      },
    },
    tabs: {
      // (el marco de arriba es el 0 y no se anota: "msg 9 save" va arriba, "msg 9#3 save" al marco 3)
      sendMessage: async (tabId, m, o) => { tabLog.push(`msg ${tabId}${o?.frameId ? '#' + o.frameId : ''} ${m.action}`); return onTabMessage ? onTabMessage(tabId, m, o?.frameId || 0) : { ok: true }; },
      // (alAbrir: lo que pasa cuando la pestaña del capítulo carga, por ejemplo la respuesta que ve webRequest)
      create: async (o) => { tabLog.push(`create ${o.url} active=${o.active}`); if (t.alAbrir) t.alAbrir(50, o.url); return { id: 50 }; },
      query: async () => t.abiertas,                       // las pestañas que hay abiertas: [{ id, url }]
      get: async (id) => ({ id, status: 'complete' }),
      remove: async (id) => { tabLog.push(`remove ${id}`); if (t.onRemove) t.onRemove(id); },
      update: async (id) => { tabLog.push(`update ${id}`); },
    },
    scripting: {
      insertCSS: async (o) => { tabLog.push('css ' + o.files.join('+')); },
      executeScript: async (o) => {
        // el código con que respondió la página del capítulo (solo mira el marco de arriba): t.codigo, o 200
        if (o.func && !o.target.allFrames) return [{ frameId: 0, result: t.codigo || 200 }];
        if (o.func) {                                     // la cuenta de candidatas, marco por marco
          tabLog.push(`cuenta ${o.target.tabId}`);
          // (extra: lo demás que dice el marco desde la 2.11.4, como pedidas y adaptado)
          return (typeof marcos === 'function' ? marcos(o.target.tabId) : marcos).map(([frameId, result, urls, cargadas, extra]) =>
            ({ frameId, result: urls ? { n: result, urls, cargadas: cargadas || [], ...(extra || {}) } : result }));
        }
        tabLog.push('js ' + o.files.join('+') + (o.target.allFrames ? ' en todos los marcos' : ''));
      },
    },
  };
  // El tiempo corre 500 veces más rápido para que la prueba no tarde (20 s → 40 ms),
  // conservando el orden de las esperas
  // (importScripts: así carga el service worker sus archivos compartidos, desde la 2.11)
  const ctx = { chrome, console, clearTimeout, setInterval, clearInterval, URL, URLSearchParams,
    importScripts: (...fs_) => { for (const f of fs_) vm.runInContext(fs.readFileSync(path.join(process.argv[2], f), 'utf8'), ctx); },
    setTimeout: (f, ms) => setTimeout(f, Math.ceil((ms || 0) / 500)), crypto: { randomUUID: () => 'job-' + (++jobN) } };
  if (rapido) {
    const inicio = Date.now();
    ctx.Date = Object.assign(function (...a) { return new Date(...a); }, { now: () => inicio + (Date.now() - inicio) * 500, parse: Date.parse, UTC: Date.UTC });
  }
  vm.createContext(ctx);
  // (imagenesEnEspera: lo que anotó de las imágenes que pidieron esperar, desde la 2.11.4)
  vm.runInContext(src + '\n;Object.assign(globalThis, { blobs, jobs, workers, owners, imagenesEnEspera: typeof imagenesEnEspera === "undefined" ? null : imagenesEnEspera });', ctx);
  return Object.assign(t, { ctx, log, revoked, tabLog, onChanged, finishDownload, datos, escrituras });
}
// Un pedido como los que manda la pestaña (chrome.runtime.sendMessage): devuelve lo que se le contesta
const pedido = (t, msg, sender = SENDER) => new Promise(res => t.ctx.chrome.runtime.onMessage.emit(msg, sender, res));

const FILES = [
  { kind: 'pdf', url: 'blob:pdf', sizeKB: 100 }, { kind: 'cbz', url: 'blob:cbz', sizeKB: 120 },
  { kind: 'img', name: 'pagina_001.jpg', url: 'blob:i1', sizeKB: 50 }, { kind: 'img', name: 'pagina_002.png', url: 'blob:i2', sizeKB: 60 },
];
const REQ = { urls: ['u1', 'u2'], formats: { pdf: true, cbz: true, imgs: true }, title: 'S 0001', meta: {}, path: 'S/S 0001' };
const SENDER = { tab: { id: 7, index: 3 } };
const brief = (r) => `páginas=${r.pages} fallidas=[${r.failed}] archivos=[${r.files.map(f => f.kind + (f.error ? ' ERROR ' + f.error : '') + (f.savedAs ? ' como ' + f.savedAs : '')).join(', ')}] imgs=${r.imgs} imgsFallidas=${r.imgsFailed}`;

(async () => {
  // ── Guardado ──
  {
    const t = setup({ build: { ok: true, pages: 2, failed: [], files: FILES } });
    const r = await t.ctx.runBuild(REQ, SENDER);
    eq('todo bien: nombres de archivo', t.log.join(' | '), 'MangaReader/S/S 0001.pdf | MangaReader/S/S 0001.cbz | MangaReader/S/S 0001/pagina_001.jpg | MangaReader/S/S 0001/pagina_002.png');
    eq('todo bien: resultado', brief(r), 'páginas=2 fallidas=[] archivos=[pdf, cbz] imgs=2 imgsFallidas=0');
    eq('todo bien: se liberan los 4 archivos en memoria', [...t.revoked].sort().join(','), 'blob:cbz,blob:i1,blob:i2,blob:pdf');
    eq('todo bien: se cierra el documento offscreen', t.closed >= 1, true);
    eq('todo bien: sin listeners colgados (queda solo el fijo)', t.onChanged.count(), 1);
    eq('todo bien: sin trabajos colgados', t.ctx.jobs.size + t.ctx.blobs.size, 0);
  }
  {
    const t = setup({ build: { ok: true, pages: 2, failed: [], files: FILES }, results: { 'blob:i2': 'interrupted' } });
    const r = await t.ctx.runBuild(REQ, SENDER);
    eq('una imagen no se pudo escribir', brief(r) + ' motivo=' + r.imgError, 'páginas=2 fallidas=[] archivos=[pdf, cbz] imgs=1 imgsFallidas=1 motivo=FILE_FAILED');
    eq('  igual se liberan todos', new Set(t.revoked).size, 4);
  }
  {
    const t = setup({ build: { ok: true, pages: 2, failed: [], files: FILES.slice(0, 2) }, results: { 'blob:pdf': 'interrupted' } });
    const r = await t.ctx.runBuild({ ...REQ, formats: { pdf: true, cbz: true } }, SENDER);
    eq('el PDF se corta y el CBZ sale', brief(r), 'páginas=2 fallidas=[] archivos=[pdf ERROR FILE_FAILED, cbz] imgs=0 imgsFallidas=0');
  }
  {
    const t = setup({ build: { ok: true, pages: 14, failed: [3, 9], files: FILES.slice(0, 1) } });
    const r = await t.ctx.runBuild({ ...REQ, formats: { pdf: true } }, SENDER);
    eq('páginas que no bajaron: se informa cuáles', brief(r), 'páginas=14 fallidas=[3,9] archivos=[pdf] imgs=0 imgsFallidas=0');
  }
  {
    const t = setup({ build: { ok: true, pages: 2, failed: [], files: FILES.slice(0, 1) }, invalidName: true });
    const r = await t.ctx.runBuild({ ...REQ, path: 'Capítulo/Capítulo 0001', formats: { pdf: true } }, SENDER);
    eq('el sistema rechaza los acentos → sin acentos', brief(r), 'páginas=2 fallidas=[] archivos=[pdf como MangaReader/Capitulo/Capitulo 0001.pdf] imgs=0 imgsFallidas=0');
  }
  {
    const t = setup({ build: { ok: false, error: 'No se pudo leer ninguna página (HTTP 403)' } });
    let r; try { await t.ctx.runBuild(REQ, SENDER); r = 'no falló'; } catch (e) { r = e.message; }
    eq('no se pudo bajar nada', r, 'No se pudo leer ninguna página (HTTP 403)');
    eq('  sin trabajos colgados', t.ctx.jobs.size, 0);
    eq('  no descargó nada', t.log.length, 0);
  }
  {
    const t = setup({ build: { ok: true, pages: 2, failed: [], files: FILES } });
    let r; try { await t.ctx.runBuild({ ...REQ, urls: [] }, SENDER); r = 'no falló'; } catch (e) { r = e.message; }
    eq('sin páginas', r, 'No hay páginas para guardar');
  }
  { // (2.11.1) El sitio pidió esperar con alguna imagen: lo que informa el armador vuelve a quien guarda,
    // y lo que pide un lote (no guardar a medias) le llega al armador
    let visto = null;
    const armador = (m) => { visto = m; return { ok: true, pages: 1, failed: [2], files: FILES.slice(0, 1), esperar: { status: 503, retryAfter: '3' } }; };
    const r = await setup({ build: armador }).ctx.runBuild({ ...REQ, formats: { pdf: true } }, SENDER);
    eq('una página faltó porque el sitio respondió 503: el guardado suelto sale incompleto y lo dice', `fallidas=[${r.failed}] esperar=${r.esperar} · soloEntero=${visto.soloEntero}`, 'fallidas=[2] esperar=503 · soloEntero=false');
    await setup({ build: armador }).ctx.runBuild({ ...REQ, formats: { pdf: true }, soloEntero: true }, SENDER);
    eq('  el pedido de un lote le llega al armador con soloEntero', visto.soloEntero, true);
    const t = setup({ build: { ok: false, error: 'HTTP 503: el sitio pidió esperar' } });
    let e; try { await t.ctx.runBuild({ ...REQ, soloEntero: true }, SENDER); e = 'no falló'; } catch (x) { e = x.message; }
    eq('  y si el armador corta el capítulo, no se descarga nada y el motivo llega entero', `${e} · descargas: ${t.log.length}`, 'HTTP 503: el sitio pidió esperar · descargas: 0');
    const sin = await setup({ build: { ok: true, pages: 2, failed: [], files: FILES.slice(0, 1) } }).ctx.runBuild({ ...REQ, formats: { pdf: true } }, SENDER);
    eq('  sin nada que esperar, esperar=0', sin.esperar, 0);
  }
  // (2.11.6) Lo incompleto se guarda con " (incompleto)" en el nombre, y lo nuevo que informa el armador vuelve
  // entero a quien guarda. (FORZAR=1: también contra una versión anterior, para ver qué no andaba.)
  if (process.env.FORZAR || /SUFIJO_INCOMPLETO/.test(src)) {
    const nombres = async (build, req = {}) => {
      const t = setup({ build });
      const r = await t.ctx.runBuild({ ...REQ, formats: { pdf: true, imgs: true }, ...req }, SENDER);
      return `${t.log.join(' | ')} · incompleto=${r.incompleto}`;
    };
    eq('un capítulo al que le faltó una página se guarda con " (incompleto)" en el nombre: el PDF y la carpeta de las imágenes (2.11.6)',
      await nombres({ ok: true, pages: 1, failed: [2], files: [FILES[0], FILES[2]] }), 'MangaReader/S/S 0001 (incompleto).pdf | MangaReader/S/S 0001 (incompleto)/pagina_001.jpg · incompleto=true');
    eq('  también si quien guarda ya sabe que faltan (el lector dice más páginas que las que se encontraron)',
      await nombres({ ok: true, pages: 2, failed: [], files: [FILES[0]] }, { incompleto: true, formats: { pdf: true } }), 'MangaReader/S/S 0001 (incompleto).pdf · incompleto=true');
    eq('  o si un archivo no pasó la verificación al releerlo',
      await nombres({ ok: true, pages: 2, failed: [], files: [FILES[0]], incompleto: true, verificacion: [{ kind: 'pdf', error: 'x' }] }, { formats: { pdf: true } }), 'MangaReader/S/S 0001 (incompleto).pdf · incompleto=true');
    eq('  entero, sin sufijo', await nombres({ ok: true, pages: 2, failed: [], files: [FILES[0]] }, { formats: { pdf: true } }), 'MangaReader/S/S 0001.pdf · incompleto=false');
    const r = await setup({ build: { ok: true, pages: 2, failed: [], files: [FILES[0]], cortadas: [2], verificacion: [], esperar: { status: 503, retryAfter: '', url: 'https://s.com/3.jpg' } } })
      .ctx.runBuild({ ...REQ, formats: { pdf: true } }, SENDER);
    eq('  lo que informa el armador vuelve a quien guarda: las páginas cortadas en el sitio, la verificación y la imagen que agotó sus reintentos',
      `cortadas=${r.cortadas} · verificación=${JSON.stringify(r.verificacion)} · imagen=${r.esperarUrl}`, 'cortadas=2 · verificación=[] · imagen=https://s.com/3.jpg');
    // Pedir unas imágenes de verdad, para verificar una secuencia armada: por el mismo camino que el guardado
    let visto = null;
    const t = setup({ build: (m) => { visto = m; return { ok: true, r: [{ url: m.urls[0], tipo: 'jpg', firma: '10-a' }] }; } });
    // (una versión que no entiende el pedido no contesta: se espera un rato y sigue)
    const conTope = (p) => Promise.race([p, wait(500).then(() => 'sin respuesta')]);
    const resp = await conTope(pedido(t, { action: 'traerImagenes', urls: ['https://s.com/1.jpg'] }));
    eq('pedir unas imágenes de verdad (para verificar una secuencia): va al armador por el mismo camino que el guardado, y vuelve lo que contesta',
      `${visto && visto.action} · ${JSON.stringify(resp)} · trabajos colgados: ${t.ctx.jobs.size}`, 'traer · {"ok":true,"r":[{"url":"https://s.com/1.jpg","tipo":"jpg","firma":"10-a"}]} · trabajos colgados: 0');
    eq('  solo direcciones web', JSON.stringify(await conTope(pedido(setup({}), { action: 'traerImagenes', urls: ['javascript:alert(1)'] }))), '{"ok":false,"error":"Direcciones no válidas"}');
  }
  { // Con "Preguntar dónde guardar" la descarga queda esperando: no se da por fallida ni se libera antes de tiempo
    const t = setup({ build: { ok: true, pages: 2, failed: [], files: FILES.slice(0, 1) }, results: { 'blob:pdf': 'hang' } });
    const r = await t.ctx.runBuild({ ...REQ, formats: { pdf: true } }, SENDER);
    eq('descarga que sigue en curso: no cuenta como falla', brief(r), 'páginas=2 fallidas=[] archivos=[pdf] imgs=0 imgsFallidas=0');
    eq('  todavía no se libera', t.revoked.length, 0);
    t.finishDownload(1, 'complete');
    await wait(5);
    eq('  se libera cuando termina', t.revoked.join(','), 'blob:pdf');
    eq('  sin listeners colgados', t.onChanged.count(), 1);
  }

  // ── Carpeta base (2.11): la opción carpetaBase en lugar de "MangaReader" ──
  if (/function carpetaBase\(/.test(src)) {
    const guardar = async (carpeta, meta = {}) => {
      const t = setup({ build: { ok: true, pages: 2, failed: [], files: FILES.slice(0, 1).concat(FILES.slice(2, 3)) }, guardado: carpeta === undefined ? {} : { carpetaBase: carpeta } });
      await t.ctx.runBuild({ ...REQ, formats: { pdf: true, imgs: true }, meta }, SENDER);
      return t.log.join(' | ');
    };
    const META = { web: 'https://sitio.com/manga/s/1', series: 'Sitio de prueba' };
    eq('carpeta base: sin la opción, la de siempre', await guardar(undefined, META), 'MangaReader/S/S 0001.pdf | MangaReader/S/S 0001/pagina_001.jpg');
    eq('  "Manga/{sitio}/{serie}": el archivo y las imágenes van ahí adentro', await guardar('Manga/{sitio}/{serie}', META),
      'Manga/sitio.com/Sitio de prueba/S/S 0001.pdf | Manga/sitio.com/Sitio de prueba/S/S 0001/pagina_001.jpg');
    eq('  con {anio}', await guardar('Leídos {anio}', META), `Leídos ${new Date().getFullYear()}/S/S 0001.pdf | Leídos ${new Date().getFullYear()}/S/S 0001/pagina_001.jpg`);
    eq('  si no se sabe la serie, se usa la primera carpeta del nombre; y un dato vacío no deja carpeta', await guardar('Manga/{sitio}/{serie}', {}), 'Manga/S/S/S 0001.pdf | Manga/S/S/S 0001/pagina_001.jpg');
    eq('  una carpeta que intenta salir de Descargas ("../x") no rompe: vale la de siempre', await guardar('../x', META), 'MangaReader/S/S 0001.pdf | MangaReader/S/S 0001/pagina_001.jpg');
    eq('  lo mismo con una ruta completa', await guardar('C:\\Manga', META), 'MangaReader/S/S 0001.pdf | MangaReader/S/S 0001/pagina_001.jpg');
  }

  // ── Hablarle a la pestaña ──
  if (!MARCOS) {                                  // hasta la 2.10: se le habla y, si no contesta, se inyecta
    let n = 0;
    const t = setup({ onTabMessage: () => { if (!n++) throw new Error('Could not establish connection. Receiving end does not exist.'); return { ok: true }; } });
    const r = await t.ctx.tellTab(9, { action: 'save' });
    eq('pestaña sin el script: se inyecta (los mismos archivos que carga el manifest, en su orden) y se reintenta',
      t.tabLog.join(' | ') + ' → ' + JSON.stringify(r), `msg 9 save | ${CSS}js ${SCRIPTS.join('+')} | msg 9 save → {"ok":true}`);
    const t2 = setup({ onTabMessage: () => ({ ok: true }) });
    await t2.ctx.tellTab(9, { action: 'save' });
    eq('pestaña con el script: no se inyecta nada', t2.tabLog.join(' | '), 'msg 9 save');
    const t3 = setup({ onTabMessage: () => { throw new Error('No tab with id: 9'); } });
    let r3; try { await t3.ctx.tellTab(9, { action: 'save' }); r3 = 'no falló'; } catch (e) { r3 = e.message; }
    eq('otro error no se tapa', r3 + ' · ' + t3.tabLog.join(' | '), 'No tab with id: 9 · msg 9 save');
  } else {                                        // 2.11: primero se cuentan las candidatas de cada marco
    let vueltas = 0;
    const t = setup({ marcos: () => (vueltas++ ? [[0, 6]] : [[0, -1]]) });
    const r = await t.ctx.tellTab(9, { action: 'save' });
    eq('pestaña sin el script: se inyecta en todos los marcos (los mismos archivos que carga el manifest, en su orden) y se le habla',
      t.tabLog.join(' | ') + ' → ' + JSON.stringify(r), `cuenta 9 | js ${SCRIPTS.join('+')} en todos los marcos | cuenta 9 | msg 9 save → {"ok":true}`);
    const t2 = setup({ marcos: [[0, 6]] });
    await t2.ctx.tellTab(9, { action: 'save' });
    eq('pestaña con el script: no se inyecta nada', t2.tabLog.join(' | '), 'cuenta 9 | msg 9 save');
    const t3 = setup({ marcos: [[0, 6]], onTabMessage: () => { throw new Error('No tab with id: 9'); } });
    let r3; try { await t3.ctx.tellTab(9, { action: 'save' }); r3 = 'no falló'; } catch (e) { r3 = e.message; }
    eq('otro error no se tapa', r3 + ' · ' + t3.tabLog.join(' | '), 'No tab with id: 9 · cuenta 9 | msg 9 save');

    // ── Marcos: el lector en un iframe ──
    const a = (marcos, msg) => { const x = setup({ marcos }); return x.ctx.tellTab(9, msg).then(() => x.tabLog.filter(l => l.startsWith('msg')).join(' | ')); };
    eq('guardar va al marco con más candidatas (el lector en un iframe)', await a([[0, 0], [3, 6]], { action: 'save' }), 'msg 9#3 save');
    eq('  con lo mismo arriba y en el iframe, va arriba: las páginas cuentan una vez', await a([[0, 6], [3, 6]], { action: 'save' }), 'msg 9 save');
    eq('  un marco sin nada no le gana a la página', await a([[0, 2], [4, 0], [5, -1]], { action: 'save' }), 'msg 9 save');
    eq('el diálogo de varios capítulos va siempre arriba: ahí está la lista de la serie', await a([[0, 0], [3, 6]], { action: 'batch' }), 'msg 9 batch');
    {
      const x = setup({ marcos: [[0, 0], [3, 6]] });
      x.ctx.chrome.commands.onCommand.emit('save', { id: 9 });
      await wait(20);
      eq('Alt+S con el lector en un iframe: el pedido llega al iframe', x.tabLog.filter(l => l.startsWith('msg')).join(' | '), 'msg 9#3 save');
    }
    {
      const x = setup({ marcos: [[0, 0], [3, 6], [7, 4]] });
      let resp;
      x.ctx.chrome.runtime.onMessage.emit({ action: 'candidato' }, { tab: { id: 9 }, frameId: 7 }, (r) => { resp = r; });
      await wait(20);
      const uno = `${JSON.stringify(resp)} · ${x.tabLog.filter(l => l.startsWith('msg')).join(' | ')}`;
      x.tabLog.length = 0;
      x.ctx.chrome.runtime.onMessage.emit({ action: 'candidato' }, { tab: { id: 9 }, frameId: 3 }, (r) => { resp = r; });
      await wait(20);
      eq('la burbuja queda en un solo marco: el que tiene más gana, y a los otros se les avisa que cedan',
        `${uno} || ${JSON.stringify(resp)} · ${x.tabLog.filter(l => l.startsWith('msg')).join(' | ')}`,
        '{"ok":true,"gana":false} · msg 9 ceder | msg 9#7 ceder || {"ok":true,"gana":true} · msg 9 ceder | msg 9#7 ceder');
    }
    {
      const x = setup({ marcos: [[0, 0], [3, 6]], onTabMessage: (id, m, f) => (m.action === 'contexto' ? { ok: true, contexto: { nombre: 'S/S 0007', marco: f } } : { ok: true }) });
      let resp;
      x.ctx.chrome.runtime.onMessage.emit({ action: 'contexto' }, { tab: { id: 9 }, frameId: 3 }, (r) => { resp = r; });
      await wait(20);
      eq('el iframe pide el nombre del capítulo: contesta la página de arriba', `${x.tabLog.join(' | ')} → ${resp?.contexto?.nombre} (marco ${resp?.contexto?.marco})`, 'msg 9 contexto → S/S 0007 (marco 0)');
    }
    {
      const x = setup({ build: (m) => { x.ctx.chrome.runtime.onMessage.emit({ target: 'background', action: 'progress', jobId: m.jobId, done: 1, total: 2 }, {}, () => {}); return { ok: true, pages: 2, failed: [], files: FILES.slice(0, 1) }; } });
      await x.ctx.runBuild({ ...REQ, formats: { pdf: true } }, { tab: { id: 7, index: 3 }, frameId: 3 });
      eq('el progreso de la bajada vuelve al marco que pidió el guardado', x.tabLog.filter(l => l.startsWith('msg')).join(' | '), 'msg 7#3 progress');
    }
  }

  // ── Un capítulo de un lote ──
  // Cuántas páginas tiene el capítulo se dice de las dos formas, para que cada prueba recorra el
  // mismo camino en todas las versiones: `marcos` es lo que cuenta la 2.11 (por marco) y la
  // respuesta al mensaje `count` es lo que preguntaban las anteriores (la 2.11 ya no lo manda).
  const CHAP = { url: 'https://s.com/manga/es/todos/05', formats: { pdf: true }, numero: 5, strict: true };
  {
    const t = setup({ marcos: [[0, 15]], onTabMessage: (id, m) => m.action === 'count' ? { ok: true, n: 15 } : { ok: true, complete: true, pages: 15, name: 'S/S 0005', lines: [] } });
    const r = await t.ctx.batchChapter(CHAP, SENDER);
    eq('capítulo bien: resultado', `${r.complete} ${r.pages} ${r.name}`, 'true 15 S/S 0005');
    eq('capítulo bien: abre en segundo plano al lado y cierra', t.tabLog[0] + ' … ' + t.tabLog[t.tabLog.length - 1], 'create https://s.com/manga/es/todos/05 active=false … remove 50');
    eq('capítulo bien: espera a que las páginas dejen de sumarse', t.tabLog.filter(l => l === (MARCOS ? 'cuenta 50' : 'msg 50 count')).length >= 3, true);
    eq('capítulo bien: no queda nada anotado', t.ctx.workers.size + t.ctx.owners.size, 0);
  }
  if (MARCOS) {                                   // el capítulo de un lote, con el lector en un iframe
    const t = setup({ marcos: [[0, 0], [3, 6]], onTabMessage: (id, m) => ({ ok: true, complete: true, pages: 6, name: 'S/S 0005', lines: [] }) });
    const r = await t.ctx.batchChapter(CHAP, { tab: { id: 7, index: 3 }, frameId: 0 });
    eq('lote con el lector en un iframe: se guarda desde el iframe', `${r.pages} páginas · ${t.tabLog.filter(l => l.startsWith('msg')).join(' | ')}`, '6 páginas · msg 50#3 autoSave');
  }
  if (SCRIPTS.includes('plantilla.js')) {      // 2.10: el tomo y el nombre que el capítulo tiene en la lista llegan a su pestaña
    let visto = null;
    const t = setup({ marcos: [[0, 15]], onTabMessage: (id, m) => { if (m.action === 'autoSave') visto = m; return m.action === 'count' ? { ok: true, n: 15 } : { ok: true, complete: true, pages: 15, lines: [] }; } });
    await t.ctx.batchChapter({ ...CHAP, serie: 'S', fixed: true, volumen: 'Tomo 2', titulo: 'La huida' }, SENDER);
    eq('lote: a la pestaña del capítulo le llegan su tomo y su nombre (para la plantilla)', `${visto.serie} ${visto.numero} ${visto.fixed} ${visto.volumen} | ${visto.titulo}`, 'S 5 true Tomo 2 | La huida');
  }
  {
    const t = setup({ onTabMessage: (id, m) => m.action === 'count' ? { ok: true, n: 0 } : { ok: false, error: 'Sin páginas (encontré 0)' } });
    let r; try { await t.ctx.batchChapter(CHAP, SENDER); r = 'no falló'; } catch (e) { r = e.message; }
    eq('capítulo que no existe', r + ' · ' + t.tabLog[t.tabLog.length - 1], 'Sin páginas (encontré 0) · remove 50');
  }
  {
    const t = setup({ marcos: [[0, 15]], onTabMessage: (id, m) => m.action === 'count' ? { ok: true, n: 15 } : { ok: true, complete: true, pages: 15, lines: [] } });
    await t.ctx.batchChapter({ ...CHAP, visible: true }, SENDER);
    eq('a la vista: abre adelante y vuelve a la pestaña del lote', t.tabLog[0] + ' … ' + t.tabLog[t.tabLog.length - 1], 'create https://s.com/manga/es/todos/05 active=true … update 7');
  }
  { // Cancelar: se cierra la pestaña del capítulo y el pedido termina como "Cancelado"
    let reject;
    const t = setup({ marcos: [[0, 15]], onTabMessage: (id, m) => m.action === 'count' ? { ok: true, n: 15 } : new Promise((_, rej) => { reject = rej; }) });
    t.onRemove = () => reject && reject(new Error('The message port closed before a response was received.'));
    const p = t.ctx.batchChapter(CHAP, SENDER).then(() => 'no falló', e => e.message);
    await wait(300);
    await t.ctx.batchCancel(SENDER);
    eq('cancelar', await p, 'Cancelado');
  }
  {
    const t = setup({});
    let r; try { await t.ctx.batchChapter({ ...CHAP, url: 'javascript:alert(1)' }, SENDER); r = 'no falló'; } catch (e) { r = e.message; }
    eq('dirección que no es http', r + ' · pestañas abiertas: ' + t.tabLog.length, 'Dirección no válida · pestañas abiertas: 0');
  }

  // ── El sitio dice cuánto esperar (2.11.2): Retry-After de la página del capítulo ──
  // La página del capítulo responde `codigo` con esa cabecera (null: sin cabecera). Devuelve el
  // error, cuántos segundos queda frenado ese sitio para el lote ("esperaSitio") y si el oyente de
  // webRequest estaba registrado mientras el capítulo estuvo abierto y quedó sacado después.
  {
    const capitulo = async ({ codigo = 503, retryAfter = null, guardado = {} } = {}) => {
      const t = setup({ marcos: [[0, 15]], guardado, onTabMessage: () => ({ ok: true, complete: true, pages: 15, name: 'S/S 0005', lines: [] }) });
      t.codigo = codigo;
      const oyente = t.ctx.chrome.webRequest.onHeadersReceived;
      let mientras = -1;
      t.alAbrir = (id) => {
        mientras = oyente.count();
        oyente.emit({ tabId: id, statusCode: codigo, type: 'main_frame', responseHeaders: retryAfter == null ? [] : [{ name: 'Retry-After', value: retryAfter }] });
      };
      const antes = Date.now();
      let error = 'no falló';
      try { await t.ctx.batchChapter(CHAP, SENDER); } catch (e) { error = e.message; }
      const hasta = (t.datos.esperaSitio || {})['s.com'];
      return `${error} · frena ${hasta ? Math.round((hasta - antes) / 1000) + ' s' : 'nada'} · oyente: ${mientras} mientras, ${oyente.count()} después`;
    };
    eq('la página del capítulo responde 503 con Retry-After: 4: ese sitio queda frenado 4 s para el lote',
      await capitulo({ retryAfter: '4' }), 'HTTP 503: el sitio pidió esperar · frena 4 s · oyente: 1 mientras, 0 después');
    eq('  429 con Retry-After: 12 → 12 s, no los 60 de siempre', await capitulo({ codigo: 429, retryAfter: '12' }), 'HTTP 429: el sitio pidió esperar · frena 12 s · oyente: 1 mientras, 0 después');
    eq('  si pide 300, un minuto: el tope', (await capitulo({ retryAfter: '300' })).split(' · ')[1], 'frena 60 s');
    eq('  sin cabecera, un minuto: no se baja a 2, 4 u 8 s', (await capitulo({})).split(' · ')[1], 'frena 60 s');
    eq('  una cabecera que no se entiende, o una fecha ya vencida, también un minuto',
      `${(await capitulo({ retryAfter: 'pronto' })).split(' · ')[1]} | ${(await capitulo({ retryAfter: 'Mon, 23 Nov 2026 12:00:00 GMT' })).split(' · ')[1]}`, 'frena 60 s | frena 60 s');
    eq('  sin cabecera, la parada sale de las opciones (ritmo.espera429)', (await capitulo({ guardado: { ritmo: { espera429: 30 } } })).split(' · ')[1], 'frena 30 s');
    eq('una página que responde bien no frena nada, y el oyente igual se saca', await capitulo({ codigo: 200 }), 'no falló · frena nada · oyente: 1 mientras, 0 después');

    // Las imágenes del capítulo pidieron esperar: el armador lo dice, y se anota con lo que pidieron
    const imagenes = async (sender) => {
      const ARMADO = { ok: false, error: 'HTTP 503: el sitio pidió esperar', esperar: { status: 503, retryAfter: '7' } };
      const BUILD = { action: 'build', urls: ['https://s.com/i/1.jpg'], formats: { pdf: true }, path: 'S/S 0005', title: 'S 0005', meta: {}, soloEntero: true };
      let t;
      t = setup({ marcos: [[0, 15]], build: ARMADO, onTabMessage: async (id, m) => {
        if (m.action !== 'autoSave') return { ok: true };
        const r = await pedido(t, BUILD, sender || { tab: { id }, frameId: 0 });     // como lo pide el capítulo abierto
        return { ok: false, error: r.error };
      } });
      const antes = Date.now();
      let error = 'no falló';
      try { await t.ctx.batchChapter(CHAP, SENDER); } catch (e) { error = e.message; }
      const hasta = (t.datos.esperaSitio || {})['s.com'];
      return `${error} · frena ${hasta ? Math.round((hasta - antes) / 1000) + ' s' : 'nada'}`;
    };
    eq('las imágenes de un capítulo de un lote responden 503 con Retry-After: 7: el sitio queda frenado 7 s', await imagenes(), 'HTTP 503: el sitio pidió esperar · frena 7 s');
    eq('  pero si el pedido no viene de un capítulo de un lote (guardar de a uno), no se frena nada', await imagenes({ tab: { id: 99 }, frameId: 0 }), 'HTTP 503: el sitio pidió esperar · frena nada');
  }

  // ── (2.11.4) Las imágenes que carga la página del capítulo ──
  // La pestaña del capítulo carga sus páginas y webRequest ve cada respuesta (`imagenes`: [dirección,
  // código, Retry-After]). El marco cuenta sus páginas y dice cuáles cargaron. Devuelve qué pasó con
  // el capítulo, cuánto quedó frenado el sitio, qué se le pidió al marco, con qué tipos escuchaba
  // webRequest mientras el capítulo estuvo abierto y qué quedó después.
  if (process.env.FORZAR || /function imagenesQuePidieronEsperar\(/.test(src)) {       // (FORZAR=1: también contra una versión anterior, para ver qué no andaba)
    const C = 'https://s.com/cap/5/';
    const PAGINAS = [1, 2, 3, 4, 5, 6].map(k => `${C}${k}.jpg`);
    const BANNER = 'https://s.com/publicidad/banner.jpg';
    // marcos: si se da, lo que cuenta cada marco (en vez de uno solo con urls y cargadas) · extra: lo
    // demás que dice el marco (pedidas, adaptado)
    const capitulo = async ({ imagenes = [], despues = [], urls = PAGINAS, cargadas, n = 6, extra = null, marcos = null, yaGuardado = false, saltear = true, cola = null, enElMarco = null } = {}) => {
      // (por defecto cargaron todas las que no respondieron 429 o 503)
      if (!cargadas) cargadas = urls.filter(u => !imagenes.some(([v, s]) => v === u && (s === 429 || s === 503)));
      const alMarco = [];
      let t;
      t = setup({ marcos: marcos || [[0, n, urls, cargadas, extra]], guardado: cola ? { cola } : {}, onTabMessage: async (id, m) => {
        // (2.11.6) Al pedirle que guarde, la lista de las imágenes que el sitio frenó: el armador las vuelve a pedir
        const corto = (u) => String(u).replace(/^https:\/\/[^/]+\/(?:.*\/)?/, '');
        alMarco.push(m.action + (m.action === 'autoSave' && (m.reintentar || []).length ? `(${m.reintentar.map(corto).join(' ')})` : ''));
        if (m.action === 'yaGuardado') return { ok: true, guardado: yaGuardado, name: 'S/S 0005' };
        if (m.action === 'autoSave' && enElMarco) return enElMarco(t, id);
        return { ok: true, complete: true, pages: 6, name: 'S/S 0005', lines: [] };
      } });
      const oyente = t.ctx.chrome.webRequest.onHeadersReceived;
      // (una respuesta: [dirección, código, Retry-After, pedido, pestaña]; el pedido sirve para seguir una redirección)
      const responde = (id, [url, statusCode, ra, requestId, tabId]) => oyente.emit({ tabId: tabId ?? id, url, statusCode, type: 'image', requestId,
        responseHeaders: ra == null ? [] : [{ name: 'Retry-After', value: ra }] });
      let tipos = '';
      t.alAbrir = (id) => {
        tipos = ((oyente.filtros[oyente.filtros.length - 1] || {}).types || []).join('+');
        oyente.emit({ tabId: id, statusCode: 200, type: 'main_frame', responseHeaders: [] });
        for (const x of imagenes) responde(id, x);
        for (const x of despues) responde(id, x);
      };
      t.responde = responde;
      const antes = Date.now();
      let r;
      try {
        const x = await t.ctx.batchChapter({ ...CHAP, saltear, ...(cola ? { cola: cola.id } : {}) }, SENDER);
        r = x.yaEstaba ? `ya estaba (${x.name})` : `guardado (${x.pages} páginas)`;
      } catch (e) { r = e.message; }
      await wait(20);
      const hasta = (t.datos.esperaSitio || {})['s.com'];
      return { r, frena: hasta ? Math.round((hasta - antes) / 1000) + ' s' : 'nada', marco: alMarco.join(',') || 'nada', tipos, despues: oyente.count(),
        anotadas: t.ctx.imagenesEnEspera ? t.ctx.imagenesEnEspera.size : -1, cola: t.datos.cola };
    };
    const como = (x) => `${x.r} · frena ${x.frena} · al marco: ${x.marco}`;

    // (2.11.6) Una imagen del capítulo que la página no pudo cargar por un 429 o un 503 ya no corta el capítulo
    // antes de armarlo (como en la 2.11.4 y la 2.11.5): el sitio queda frenado igual, y la imagen va en el pedido
    // de guardar ("autoSave(3.jpg)") para que el armador la vuelva a pedir con el freno del sitio. Qué imagen
    // cuenta sigue siendo la misma regla.
    let x = await capitulo({ imagenes: [[`${C}3.jpg`, 503, '6']] });
    eq('una página del capítulo (la 3) responde 503 con Retry-After: 6 al cargarla la página: el sitio queda frenado 6 s y se le pide al marco que guarde, con la 3 para volver a pedirla (2.11.6: antes no se guardaba)',
      como(x), 'guardado (6 páginas) · frena 6 s · al marco: autoSave(3.jpg)');
    eq('  mientras el capítulo estuvo abierto webRequest escuchaba la página y sus imágenes; al cerrarlo se dejó de escuchar y no quedó nada anotado',
      `${x.tipos} · oyentes después: ${x.despues} · anotadas: ${x.anotadas}`, 'main_frame+image · oyentes después: 0 · anotadas: 0');
    eq('  sin Retry-After, un minuto; con 429, lo mismo',
      `${(await capitulo({ imagenes: [[`${C}2.jpg`, 503]] })).frena} | ${como(await capitulo({ imagenes: [[`${C}4.jpg`, 429]] }))}`, '60 s | guardado (6 páginas) · frena 60 s · al marco: autoSave(4.jpg)');
    eq('una imagen de otra carpeta (un banner) responde 503: no frena ni se vuelve a pedir, y el capítulo se guarda entero',
      como(await capitulo({ imagenes: [[BANNER, 503, '6']] })), 'guardado (6 páginas) · frena nada · al marco: autoSave');
    const COLA = { id: 'q1', fecha: 1, serie: 'S', formatos: { pdf: true }, sitio: 's.com', origen: 'https://s.com/serie', plantilla: '', items: [{ url: CHAP.url, numero: 5, titulo: '', volumen: '', estado: 'pendiente', error: '' }] };
    x = await capitulo({ imagenes: [[`${C}3.jpg`, 503, '6']], yaGuardado: true, cola: COLA });
    eq('con un capítulo de la cola: el sitio queda frenado, se guarda con la 3 para volver a pedirla, y en la cola queda listo (ya no hace falta preguntar si ya estaba)',
      `${como(x)} · cola: ${x.cola.items.map(i => `${i.numero} ${i.estado}`).join(', ')}`, 'guardado (6 páginas) · frena 6 s · al marco: autoSave(3.jpg) · cola: 5 listo');
    eq('  sin "Saltear los que ya guardé", lo mismo',
      como(await capitulo({ imagenes: [[`${C}3.jpg`, 503, '6']], yaGuardado: true, saltear: false })), 'guardado (6 páginas) · frena 6 s · al marco: autoSave(3.jpg)');
    eq('la misma imagen que después cargó no cuenta como faltante: si el marco la tiene cargada',
      como(await capitulo({ imagenes: [[`${C}3.jpg`, 503, '6']], cargadas: PAGINAS })), 'guardado (6 páginas) · frena nada · al marco: autoSave');
    eq('  y si la página la volvió a pedir y esta vez respondió bien',
      como(await capitulo({ imagenes: [[`${C}3.jpg`, 503, '6']], despues: [[`${C}3.jpg`, 200]] })), 'guardado (6 páginas) · frena nada · al marco: autoSave');
    eq('sin ninguna página en el marco, cualquier imagen que pidió esperar cuenta (también un banner): frena, y va para volver a pedirla',
      como(await capitulo({ imagenes: [[BANNER, 503]], urls: [], cargadas: [], n: 0 })), 'guardado (6 páginas) · frena 60 s · al marco: autoSave(banner.jpg)');
    // Una página que se pide recién al guardar (al medir las que no habían cargado): la pregunta la hace
    // el marco antes de guardar, y el service worker decide con la misma regla. (2.11.6) Contesta cuáles
    // fueron, y el marco las suma a lo que guarda (acá se simula: guarda las que tenía más esas).
    let devueltas = '';
    const pregunta = (urls) => async (t, id) => {
      t.responde(id, [`${C}6.jpg`, 503, '9']);
      const r = await pedido(t, { action: 'imagenEnEspera', urls }, { tab: { id }, frameId: 0 });
      devueltas = (r.urls || []).map(u => u.replace(C, '')).join(' ') || '(ninguna)';
      return { ok: true, complete: true, pages: urls.length + (r.urls || []).length, name: 'S/S 0005', lines: [] };
    };
    eq('una página que responde 503 recién al guardar (al medirla): el marco pregunta antes de guardar, el sitio queda frenado lo que pidió, y le contesta cuál fue para que la vuelva a pedir',
      `${como(await capitulo({ enElMarco: pregunta(PAGINAS.slice(0, 5)) }))} · le contestó: ${devueltas}`, 'guardado (6 páginas) · frena 9 s · al marco: autoSave · le contestó: 6.jpg');
    // La pregunta solo vale desde la pestaña de un capítulo de un lote. Mientras un lote tiene abierto
    // el suyo (la 50), otra pestaña (la 99) tiene una imagen que responde 503 y pregunta: no frena nada
    {
      let respuesta = null;
      const desdeOtra = async (t) => {
        t.responde(50, [`${C}6.jpg`, 503, '9', undefined, 99]);
        // (una versión que no entiende la pregunta no contesta: se espera un rato y sigue)
        respuesta = await Promise.race([pedido(t, { action: 'imagenEnEspera', urls: PAGINAS.slice(0, 5) }, { tab: { id: 99 }, frameId: 0 }), wait(300).then(() => 'sin respuesta')]);
        return { ok: true, complete: true, pages: 6, name: 'S/S 0005', lines: [] };
      };
      const x2 = await capitulo({ enElMarco: desdeOtra });
      eq('  esa pregunta desde una pestaña que no es la de un capítulo de un lote (con una imagen suya en 503, mientras corre un lote) no frena nada',
        `${JSON.stringify(respuesta)} · ${x2.r} · frena ${x2.frena}`, '{"ok":true} · guardado (6 páginas) · frena nada');
    }

    // Lo que encontró la revisión de la 2.11.4, caso por caso
    const sin3 = PAGINAS.filter(u => !u.endsWith('/3.jpg'));
    eq('un marco que cuenta páginas pero no dice cuáles (el script de una versión anterior) no se corta acá: decide autoSave, con las páginas medidas',
      como(await capitulo({ imagenes: [[BANNER, 503]], marcos: [[0, 6]] })), 'guardado (6 páginas) · frena nada · al marco: autoSave');
    {
      // La última cuenta de los marcos falla: vale la anterior, que tiene las páginas. (El marco
      // cuenta 2, así la espera dura las 15 vueltas, y la 15.ª es la que falla.)
      let vueltas = 0;
      const marcos = () => { if (++vueltas === 15) throw new Error('Frame with ID 0 was removed.'); return [[0, 2, PAGINAS, sin3]]; };
      eq('  si la última cuenta de los marcos falla, vale la anterior: un banner de otra carpeta sigue sin contar, y la página 3 cuenta',
        `${como(await capitulo({ imagenes: [[BANNER, 503]], marcos }))} | ${(vueltas = 0, como(await capitulo({ imagenes: [[`${C}3.jpg`, 503, '6']], marcos })))}`,
        'guardado (6 páginas) · frena nada · al marco: autoSave | guardado (6 páginas) · frena 6 s · al marco: autoSave(3.jpg)');
    }
    const UNA = [1, 2, 3, 4, 5, 6].map(k => `https://s.com/p/${k}/img.jpg`);
    eq('con un adaptador y una carpeta por página, la página 3 que responde 503 es una de las páginas: cuenta (no vale "la carpeta de la mayoría")',
      como(await capitulo({ imagenes: [[UNA[2], 503, '6']], urls: UNA, extra: { adaptado: true } })), 'guardado (6 páginas) · frena 6 s · al marco: autoSave(img.jpg)');
    eq('dos páginas responden 503, la primera pide 10 s y la segunda 30: el sitio queda frenado lo que pidió la que más pidió, y van las dos',
      como(await capitulo({ imagenes: [[`${C}3.jpg`, 503, '10'], [`${C}5.jpg`, 429, '30']] })), 'guardado (6 páginas) · frena 30 s · al marco: autoSave(3.jpg 5.jpg)');
    eq('la página 3 se redirige a otro servidor, que responde 503: cuenta por la dirección que pidió la página (se sigue el pedido): van las dos direcciones',
      como(await capitulo({ imagenes: [[`${C}3.jpg`, 302, null, 77], ['https://cdn.s.com/x/3.jpg?t=abc', 503, '6', 77]], cargadas: sin3 })), 'guardado (6 páginas) · frena 6 s · al marco: autoSave(3.jpg?t=abc 3.jpg)');
    eq('  con srcset el navegador pidió otra dirección (en otra carpeta), que respondió 503: cuenta, porque el marco dice cuál pidió',
      como(await capitulo({ imagenes: [['https://s.com/cap/5/hd/3.jpg', 503, '6']], cargadas: sin3, extra: { pedidas: ['https://s.com/cap/5/hd/3.jpg'] } })), 'guardado (6 páginas) · frena 6 s · al marco: autoSave(3.jpg)');
    // El lector vuelve a pedir la 3 con algo agregado ("?t=1") y esta vez carga; la 7 todavía no cargó
    const conT = [...sin3.slice(0, 2), `${C}3.jpg?t=1`, ...sin3.slice(2), `${C}7.jpg`];
    eq('la página 3 respondió 503 y el lector la volvió a pedir con "?t=1", y cargó: no faltó, aunque otra página todavía no cargó',
      como(await capitulo({ imagenes: [[`${C}3.jpg`, 503, '6']], urls: conT, cargadas: conT.slice(0, 6) })), 'guardado (6 páginas) · frena nada · al marco: autoSave');
    eq('  y si webRequest vio que "3.jpg?t=1" respondió bien, la falla de "3.jpg" se borra',
      como(await capitulo({ imagenes: [[`${C}3.jpg`, 503, '6']], despues: [[`${C}3.jpg?t=1`, 200]], urls: [...PAGINAS, `${C}7.jpg`], cargadas: sin3 })), 'guardado (6 páginas) · frena nada · al marco: autoSave');
    eq('  pero otra página de la misma ruta con otra consulta no la borra ("imagen.php?p=1" no es "?p=3")',
      como(await capitulo({ imagenes: [['https://s.com/imagen.php?cap=5&p=3', 503, '6']], despues: [['https://s.com/imagen.php?cap=5&p=1', 200]],
        urls: [1, 2, 3, 4].map(k => `https://s.com/imagen.php?cap=5&p=${k}`), cargadas: [1, 2, 4].map(k => `https://s.com/imagen.php?cap=5&p=${k}`) })),
      'guardado (6 páginas) · frena 6 s · al marco: autoSave(imagen.php?cap=5&p=3)');
    eq('con el lector en un iframe (el marco 3, con una página que todavía no cargó) y un aviso roto en la página de arriba: decide el marco del lector, y el aviso no es una de sus páginas',
      como(await capitulo({ imagenes: [['https://s.com/ads/a.jpg', 503, '6']], marcos: [[0, 1, ['https://s.com/ads/a.jpg'], []], [3, 6, [...PAGINAS, `${C}7.jpg`], PAGINAS]] })), 'guardado (6 páginas) · frena nada · al marco: autoSave');
    eq('lo anotado es por pestaña: la página 3 de este capítulo respondió 503, pero en otra pestaña: este no se corta',
      como(await capitulo({ imagenes: [[`${C}3.jpg`, 503, '6', undefined, 99]], cargadas: sin3 })), 'guardado (6 páginas) · frena nada · al marco: autoSave');
  }

  // (2.11.6) El tope de un capítulo del lote es de inactividad: 4 minutos sin ninguna novedad (hasta la 2.11.5,
  // 4 minutos en total, y una imagen ahora puede esperar lo que pida el sitio, hasta 2 minutos por vez)
  if (process.env.FORZAR || /const vivos = /.test(src)) {
    const capituloQueTarda = async (conNotas) => {
      const t = setup({ rapido: true, marcos: [[0, 6]], onTabMessage: async (id, m) => {
        if (m.action !== 'autoSave') return { ok: true };
        // tarda 6 minutos (720 ms de verdad, con el reloj 500 veces más rápido); con notas, avisa cada medio minuto
        for (let i = 0; i < 12; i++) { await wait(60); if (conNotas) t.ctx.batchNote(id, 'el sitio pidió esperar: reintento una página en 30 s'); }
        return { ok: true, complete: true, pages: 6, name: 'S/S 0005', lines: [] };
      } });
      try { const x = await t.ctx.batchChapter(CHAP, SENDER); return `guardado (${x.pages} páginas)`; } catch (e) { return e.message; }
    };
    eq('un capítulo del lote que tarda 6 minutos dando señales de vida (las esperas del armador, las notas) no se corta; uno que se queda callado 6 minutos, sí (2.11.6)',
      `${await capituloQueTarda(true)} | ${await capituloQueTarda(false)}`, 'guardado (6 páginas) | El capítulo tardó demasiado');
  }

  // ── La cola de un lote, guardada en chrome.storage (2.11) ──
  if (/function colaNueva\(/.test(src)) {
    const como = (c) => (!c ? 'sin cola' : c.items.map(i => `${i.numero} ${i.estado}${i.error ? ' (' + i.error + ')' : ''}`).join(', '));
    const ITEMS = [1, 2, 3, 4].map(n => ({ url: `https://s.com/c/${n}`, numero: n, titulo: `Capítulo ${n}`, volumen: n < 3 ? 'Tomo 1' : '' }));
    const NUEVA = { action: 'colaNueva', items: ITEMS, serie: 'S', formatos: { pdf: true }, sitio: 's.com', origen: 'https://s.com/serie', plantilla: 'https://s.com/c/{n}' };
    const t = setup({});
    const { id } = await pedido(t, NUEVA);
    const c0 = t.datos.cola;
    eq('encolar: la cola queda escrita en storage, con todo pendiente', como(c0), '1 pendiente, 2 pendiente, 3 pendiente, 4 pendiente');
    eq('  con su id, la fecha, y de cada capítulo la dirección, el número, el título y el tomo',
      `${c0.id === id && !!id} · ${typeof c0.fecha === 'number'} · ${JSON.stringify(c0.items[0])}`,
      'true · true · {"url":"https://s.com/c/1","numero":1,"titulo":"Capítulo 1","volumen":"Tomo 1","estado":"pendiente","error":""}');
    eq('  y lo que hace falta para seguirla después: serie, formatos, sitio, página de la serie y dirección con {n}',
      `${c0.serie} · ${JSON.stringify(c0.formatos)} · ${c0.sitio} · ${c0.origen} · ${c0.plantilla}`, 'S · {"pdf":true} · s.com · https://s.com/serie · https://s.com/c/{n}');
    await pedido(t, { action: 'colaMarca', id, numero: 1, estado: 'listo' });
    await pedido(t, { action: 'colaMarca', id, numero: 2, estado: 'fallo', error: 'Sin páginas (encontré 0)' });
    eq('cada cambio de estado se escribe, y el que falla guarda su motivo', como(t.datos.cola), '1 listo, 2 fallo (Sin páginas (encontré 0)), 3 pendiente, 4 pendiente');
    await Promise.all([pedido(t, { action: 'colaMarca', id, numero: 3, estado: 'fallo', error: 'HTTP 404' }), pedido(t, { action: 'colaMarca', id, numero: 4, estado: 'listo' })]);
    eq('  dos cambios a la vez no se pisan', como(t.datos.cola), '1 listo, 2 fallo (Sin páginas (encontré 0)), 3 fallo (HTTP 404), 4 listo');
    await pedido(t, { action: 'colaMarca', id: 'otra-cola', numero: 1, estado: 'fallo', error: 'x' });
    eq('  un cambio para otra cola (una que ya se descartó) no toca esta', como(t.datos.cola), '1 listo, 2 fallo (Sin páginas (encontré 0)), 3 fallo (HTTP 404), 4 listo');
    await pedido(t, { action: 'colaFin', id });
    eq('al terminar con fallas la cola queda guardada', como(t.datos.cola), '1 listo, 2 fallo (Sin páginas (encontré 0)), 3 fallo (HTTP 404), 4 listo');
    const re = await pedido(t, { action: 'colaReintentar', id });
    eq('reintentar: los que fallaron vuelven a pendiente, sin el motivo', `${como(t.datos.cola)} · devuelve ${re.cola.items.filter(i => i.estado === 'pendiente').length} pendientes`,
      '1 listo, 2 pendiente, 3 pendiente, 4 listo · devuelve 2 pendientes');
    await pedido(t, { action: 'colaMarca', id, numero: 2, estado: 'listo' });
    await pedido(t, { action: 'colaMarca', id, numero: 3, estado: 'listo' });
    await pedido(t, { action: 'colaFin', id });
    eq('cuando no queda nada pendiente ni con falla, la cola se borra', como(t.datos.cola), 'sin cola');

    const t2 = setup({ guardado: { cola: { id: 'vieja', fecha: 1, items: [{ url: 'u', numero: 9, estado: 'pendiente', error: '' }] } } });
    await pedido(t2, { action: 'colaDescartar' });
    eq('descartar la cola la borra', como(t2.datos.cola), 'sin cola');
    const t3 = setup({ guardado: { cola: { id: 'vieja', fecha: 1, items: [{ url: 'u', numero: 9, estado: 'pendiente', error: '' }] } } });
    const n = await pedido(t3, { ...NUEVA, items: ITEMS.slice(0, 2) });
    eq('un lote nuevo reemplaza a la cola que había', `${como(t3.datos.cola)} · ${n.id !== 'vieja'}`, '1 pendiente, 2 pendiente · true');
    // El capítulo que termina bien se anota desde el service worker: vale aunque la pestaña del lote ya no esté
    const t4 = setup({ marcos: [[0, 15]], onTabMessage: () => ({ ok: true, complete: true, pages: 15, name: 'S/S 0001', lines: [] }) });
    const q = await pedido(t4, NUEVA);
    await t4.ctx.batchChapter({ ...CHAP, url: ITEMS[0].url, numero: 1, cola: q.id }, SENDER);
    await wait(20);
    eq('el capítulo que se guarda bien queda listo en la cola aunque la pestaña del lote se haya cerrado', como(t4.datos.cola), '1 listo, 2 pendiente, 3 pendiente, 4 pendiente');

    // ── Insignia y notificación del lote ──
    if (/function insignia\(/.test(src)) {
      const aviso = (a) => (!a ? 'sin aviso' : `${a.title} · ${a.message} · [${a.buttons.map(x => x.title).join(' | ')}]`);
      const clic = async (x, indice) => { x.ctx.chrome.notifications.onButtonClicked.emit('mr-lote', indice); await wait(30); };
      // Un lote de 4 que termina con una falla
      const x = setup({ marcos: [[0, 0]] });
      const q1 = await pedido(x, NUEVA);
      for (const n of [1, 2, 3, 4]) await pedido(x, { action: 'colaMarca', id: q1.id, numero: n, estado: n === 3 ? 'fallo' : 'listo', error: 'HTTP 404' });
      eq('la insignia dice cuántos van mientras corre el lote', x.insignias.join(', '), '0/4, 1/4, 2/4, 3/4, 4/4');
      await pedido(x, { action: 'colaFin', id: q1.id, motivo: 'listo' });
      eq('  y queda roja si al terminar hubo fallas', `${x.insignias[x.insignias.length - 1]} ${x.colores[x.colores.length - 1]} (mientras corría: ${x.colores[0]})`, '4/4 #e74c3c (mientras corría: #667eea)');
      eq('notificación al terminar: el resumen y los dos botones', aviso(x.avisos[0]),
        'Manga Reader: lote terminado con fallas · 3 de 4 capítulos guardados · 1 con fallas · S · [Reintentar los que fallaron | Mostrar la carpeta]');
      x.datos.ultimaDescarga = 77;
      await clic(x, 1);
      eq('  "Mostrar la carpeta" abre la carpeta de la última descarga', `${x.mostradas.join(',')} · aviso cerrado: ${x.avisosCerrados.length}`, '77 · aviso cerrado: 1');
      x.tabLog.length = 0;
      x.abiertas = [{ id: 4, url: 'https://otro.com/' }, { id: 9, url: 'https://s.com/serie' }];
      await clic(x, 0);
      eq('  "Reintentar los que fallaron" vuelve a la pestaña de la serie y le pide que retome la cola', x.tabLog.filter(l => !l.startsWith('cuenta')).join(' | '), 'update 9 | msg 9 batch');
      x.tabLog.length = 0;
      x.abiertas = [];
      await clic(x, 0);
      eq('  si esa pestaña ya no está, la abre', x.tabLog.filter(l => !l.startsWith('cuenta')).join(' | '), 'create https://s.com/serie active=true | msg 50 batch');
      // Uno que sale entero
      const y = setup({});
      const q2 = await pedido(y, { ...NUEVA, items: ITEMS.slice(0, 2), serie: '' });
      for (const n of [1, 2]) await pedido(y, { action: 'colaMarca', id: q2.id, numero: n, estado: 'listo' });
      await pedido(y, { action: 'colaFin', id: q2.id, motivo: 'listo' });
      eq('sin fallas: insignia verde y un solo botón', `${y.insignias[y.insignias.length - 1]} ${y.colores[y.colores.length - 1]} · ${aviso(y.avisos[0])}`,
        '2/2 #2ecc71 · Manga Reader: lote terminado · 2 de 2 capítulos guardados · [Mostrar la carpeta]');
      y.datos.ultimaDescarga = 5;
      await clic(y, 0);
      eq('  y ese botón es el de la carpeta', y.mostradas.join(','), '5');
      if (process.env.FORZAR || typeof y.ctx.alTocarAviso === 'function') {          // (2.11.4; FORZAR=1: también contra una versión anterior)
        eq('los botones los atiende alTocarAviso, el mismo oyente que llama Chrome cuando se toca uno (acá se lo llama igual: con la notificación y el número del botón)',
          `${x.ctx.chrome.notifications.onButtonClicked.hasListener(x.ctx.alTocarAviso)} · ${y.ctx.chrome.notifications.onButtonClicked.hasListener(y.ctx.alTocarAviso)}`, 'true · true');
        // La notificación se mostró con un solo botón ("Mostrar la carpeta") y después la cola cambió
        // (otro lote quedó con fallas): tocar ese botón sigue mostrando la carpeta, no reintenta
        y.datos.cola = { id: 'otra', fecha: 1, origen: 'https://s.com/serie', items: [{ url: 'u', numero: 9, estado: 'fallo', error: 'x' }] };
        y.tabLog.length = 0;
        y.abiertas = [{ id: 9, url: 'https://s.com/serie' }];
        await clic(y, 0);
        eq('  cada botón hace lo que dice aunque la cola haya cambiado desde que se mostró: "Mostrar la carpeta" no reintenta',
          `${y.mostradas.join(',')} · ${y.tabLog.filter(l => !l.startsWith('cuenta')).join(' | ') || 'no le habló a ninguna pestaña'}`, '5,5 · no le habló a ninguna pestaña');
        // Y al revés: se mostró con "Reintentar" y, antes de tocarlo, se reintentó desde la ventana y
        // salió todo (la cola ya se cerró): "Reintentar" no tiene nada que hacer, y no abre la carpeta
        x.datos.cola = null;
        x.tabLog.length = 0;
        x.abiertas = [{ id: 9, url: 'https://s.com/serie' }];
        const antes = x.mostradas.length;
        await clic(x, 0);
        eq('  y "Reintentar" no abre la carpeta', `${x.tabLog.filter(l => !l.startsWith('cuenta')).join(' | ') || 'ninguna pestaña'} · carpetas abiertas: ${x.mostradas.length - antes}`, 'ninguna pestaña · carpetas abiertas: 0');

        // El "Reintentar" de la notificación llega a la pestaña de la serie como el del diálogo: con reintentar
        const toque = async ({ abiertas, cargando = 0, falla = 0, colaDeOtro = false } = {}) => {
          const vistos = [];
          let gets = 0, cuentas = 0;
          const z2 = setup({ marcos: () => { if (++cuentas <= falla) throw new Error('Frame with ID 0 was removed.'); return [[0, 0]]; },
            onTabMessage: (id, m) => { vistos.push(`${id} ${m.action}${m.reintentar ? ' reintentar' : ''}`); return { ok: true }; } });
          const q = await pedido(z2, NUEVA);
          for (const k of [1, 2, 3, 4]) await pedido(z2, { action: 'colaMarca', id: q.id, numero: k, estado: k === 2 ? 'fallo' : 'listo', error: 'x' });
          await pedido(z2, { action: 'colaFin', id: q.id, motivo: 'listo' });
          await wait(10);
          // (otro lote, cancelado sin avisar, reemplazó la cola: la notificación que queda es la del primero)
          if (colaDeOtro) { await pedido(z2, { ...NUEVA, origen: 'https://b.com/serie', sitio: 'b.com' }); }
          z2.abiertas = abiertas;
          // (cargando: las veces que la pestaña dice "loading", como una descartada que se vuelve a cargar)
          z2.ctx.chrome.tabs.get = async (id) => ({ id, status: ++gets <= cargando ? 'loading' : 'complete' });
          z2.ctx.chrome.notifications.onButtonClicked.emit('mr-lote', 0);
          await wait(80);
          return `${z2.tabLog.filter(l => /^(update|create)/.test(l)).join(' | ') || 'no abrió nada'} · ${vistos.join(' | ') || 'ningún pedido'}`;
        };
        eq('  "Reintentar" le pide a la pestaña de la serie lo mismo que el botón del diálogo: abrir el diálogo y retomar lo que falló (reintentar: true)',
          await toque({ abiertas: [{ id: 9, url: 'https://s.com/serie' }] }), 'update 9 · 9 batch reintentar');
        eq('  la pestaña se reconoce aunque su dirección traiga datos de seguimiento (como la reconoce la extensión)',
          await toque({ abiertas: [{ id: 9, url: 'https://s.com/serie?utm_source=boletin' }] }), 'update 9 · 9 batch reintentar');
        eq('  una pestaña descartada (o que se está recargando) se espera hasta que termine de cargar, y si el primer pedido no llega se prueba otra vez',
          await toque({ abiertas: [{ id: 9, url: 'https://s.com/serie', discarded: true }], cargando: 3, falla: 1 }), 'update 9 · 9 batch reintentar');
        eq('  la notificación de un lote cuya cola reemplazó otro (que se canceló sin avisar) no retoma la de ese otro',
          await toque({ abiertas: [{ id: 9, url: 'https://s.com/serie' }, { id: 12, url: 'https://b.com/serie' }], colaDeOtro: true }), 'no abrió nada · ningún pedido');
      }
      await pedido(y, { action: 'insigniaLimpiar' });
      eq('la insignia se limpia al cerrar el diálogo', JSON.stringify(y.insignias[y.insignias.length - 1]), '""');
      // Cancelado por quien lo está mirando: no hace falta avisarle
      const z = setup({});
      const q3 = await pedido(z, NUEVA);
      await pedido(z, { action: 'colaMarca', id: q3.id, numero: 1, estado: 'listo' });
      await pedido(z, { action: 'colaFin', id: q3.id, motivo: 'cancelado' });
      eq('un lote cancelado no manda notificación, y la cola queda con lo que faltaba', `${aviso(z.avisos[0])} · ${como(z.datos.cola)}`, 'sin aviso · 1 listo, 2 pendiente, 3 pendiente, 4 pendiente');
    }
  }

  // ── (2.11.7) El freno del armador ante un 429 sin Retry-After (offscreen.js) ──
  // Prueba de plomería: que un 429 que no dice cuánto esperar ponga el freno del sitio (hasta la 2.11.6
  // solo lo ponía un Retry-After) y que otra imagen de la misma carpeta no se pida hasta que se vaya.
  // No mide los 60 s: MR_AJUSTES.esperaReintento se reemplaza por 10 ms. Que la espera de un 429 sin
  // cabecera sea de un minuto (y la de un 503, 2, 4 y 8 s) lo prueba test_ajustes.js, sobre la función pura.
  // Cinco páginas y cuatro obreros: la 1 recibe el 429 enseguida; la 2, la 3 y la 4 contestan recién cuando
  // el armador avisó la espera (para entonces el freno ya está puesto), y el primer obrero libre pide la 5,
  // que tiene que esperar el freno. (FORZAR=1: también contra una versión anterior, para ver qué no andaba.)
  const VER = MANIFEST.version.split('.').map(Number);
  if (process.env.FORZAR || VER[0] > 2 || (VER[0] === 2 && (VER[1] > 11 || (VER[1] === 11 && VER[2] >= 7)))) {
    const dirExt = path.resolve(process.argv[2]);
    const real = { fetch: globalThis.fetch, chrome: globalThis.chrome, ajustes: globalThis.MR_AJUSTES };
    const A = require(path.join(dirExt, 'ajustes.js'));
    const off = require(path.join(dirExt, 'offscreen.js'));
    const JPG = () => new Uint8Array([0xFF, 0xD8, 0xFF, 0xE0, 0, 2, 0xFF, 0xD9]).buffer;     // un JPG mínimo: el armador solo acepta imágenes
    const estados = [], pedidos = [], vez = {};
    let t429 = 0, avisar;
    const frenoPuesto = new Promise(r => { avisar = r; });
    globalThis.MR_AJUSTES = { ...A, esperaReintento: (intento, retryAfter, ahora, status) => { estados.push(status); return 10; } };
    // el aviso de la espera (progress con `espera`) sale después de poner el freno: ahí contestan la 2, la 3 y la 4
    globalThis.chrome = { runtime: { sendMessage: async (m) => { if (m.espera != null) avisar(); } } };
    globalThis.fetch = async (u) => {
      const n = +u.match(/(\d+)\.jpg$/)[1];
      vez[n] = (vez[n] || 0) + 1;
      pedidos.push({ n, hora: Date.now() });
      if (n === 1 && vez[n] === 1) { t429 = Date.now(); return { ok: false, status: 429, headers: { get: () => null } }; }   // sin Retry-After
      if (n >= 2 && n <= 4) await frenoPuesto;
      return { ok: true, status: 200, headers: { get: () => null }, arrayBuffer: async () => JPG() };
    };
    let r;
    // (2.11.8: las opciones de loadAll van en un objeto; hasta la 2.11.7, sueltas)
    const urls5 = [1, 2, 3, 4, 5].map(n => `https://s.com/cap/${n}.jpg`);
    try { r = await (off.loadAll.length >= 3 ? off.loadAll(urls5, 'j', false) : off.loadAll(urls5, { jobId: 'j', wantPdf: false })); }
    finally {
      globalThis.fetch = real.fetch;
      if (real.ajustes === undefined) delete globalThis.MR_AJUSTES; else globalThis.MR_AJUSTES = real.ajustes;
      if (real.chrome === undefined) delete globalThis.chrome; else globalThis.chrome = real.chrome;
    }
    const la5 = pedidos.find(p => p.n === 5);
    const tras = la5 ? la5.hora - t429 : -1;
    // (8 y no 10: el reloj de los temporizadores de Node puede adelantarse un milisegundo; sin freno, la 5 sale enseguida)
    eq('429 sin Retry-After en la 1.ª imagen: el armador le pasa el estado a esperaReintento, pone el freno del sitio y la 5.ª, de la misma carpeta, no se pide hasta que el freno se va (2.11.7)',
      `${r.pages.filter(Boolean).length} de 5 · pedidos: ${pedidos.length} (la 1: ${vez[1]}, la 5: ${vez[5]}) · esperaReintento recibió: ${estados.join(',')} · la 5 se pidió ${tras >= 8 ? 'después del freno' : `antes de que se fuera el freno (${tras} ms después del 429)`}`,
      '5 de 5 · pedidos: 6 (la 1: 2, la 5: 1) · esperaReintento recibió: 429 · la 5 se pidió después del freno');
  }

  // ── (2.11.8) El freno en traer y en desdeSvg, el ritmo de las opciones hasta cada pedido, y de punta a punta ──
  // Las de plomería, con el mismo patrón que la de arriba: MR_AJUSTES.esperaReintento reemplazado por 10 ms (no se
  // miden los 60 s: eso lo prueba test_ajustes.js sobre la función pura), anotando el estado y el ritmo que recibe.
  // (FORZAR=1: también contra una versión anterior, para ver qué no andaba.)
  if (process.env.FORZAR || VER[0] > 2 || (VER[0] === 2 && (VER[1] > 11 || (VER[1] === 11 && VER[2] >= 8)))) {
    const dirExt = path.resolve(process.argv[2]);
    const A = require(path.join(dirExt, 'ajustes.js'));
    const off = require(path.join(dirExt, 'offscreen.js'));
    const JPG_B = [0xFF, 0xD8, 0xFF, 0xE0, 0, 2, 0xFF, 0xD9];                    // un JPG mínimo
    const cargar = (urls, o) => (off.loadAll.length >= 3 ? off.loadAll(urls, o.jobId, o.wantPdf, o.cortar) : off.loadAll(urls, o));
    const OTRA_VEZ = 'HTTP 429: el sitio volvió a pedir esperar, sin decir cuánto';
    // `responde(ruta, vez, frenoPuesto)`: lo que contesta el sitio simulado a cada pedido ({ status } sin Retry-After,
    // { svg } o null: el JPG). `frenoPuesto` se cumple cuando el armador avisa la primera espera (después de poner el freno).
    // (2.11.9) Espía del freno: cada vez que un Map anota un sitio con una hora (cualquier freno: el del armado, el de
    // un pedido traer, el que pasa entre pedidos), queda en `puestos` con cuándo se puso, hasta cuándo y su orden
    // entre los pedidos (el orden y no la hora: un 429 simulado contesta en el mismo milisegundo del pedido).
    // Antes de cada prueba se vacía el freno que pasa entre pedidos, si la versión lo tiene.
    // (2.11.10) `msEspera`: lo que devuelve la esperaReintento de mentira (10 ms si no se dice)
    const conSitio = async (responde, fn, msEspera = 10) => {
      const real = { fetch: globalThis.fetch, chrome: globalThis.chrome, ajustes: globalThis.MR_AJUSTES, set: Map.prototype.set, get: Map.prototype.get };
      const llamadas = [], pedidos = [], vez = {}, puestos = [], mirados = [];
      let orden = 0;
      if (off.frenoEntrePedidos) off.frenoEntrePedidos.clear();
      const esFreno = (k, v) => typeof k === 'string' && /^[\w.-]+(:\d+)?$/.test(k) && typeof v === 'number' && v > 1e12;
      Map.prototype.set = function (k, v) {
        if (esFreno(k, v)) puestos.push({ sitio: k, hasta: v, puesto: Date.now(), orden: ++orden });
        return real.set.call(this, k, v);
      };
      // (y cada vez que se lo consulta: con eso se sabe que un pedido miró el freno mientras todavía estaba puesto)
      Map.prototype.get = function (k) {
        const v = real.get.call(this, k);
        if (esFreno(k, v)) mirados.push({ sitio: k, hasta: v, hora: Date.now(), orden: ++orden });
        return v;
      };
      let avisar;
      const frenoPuesto = new Promise(r => { avisar = r; });
      globalThis.MR_AJUSTES = { ...A, esperaReintento: (i, ra, ahora, status, ritmo) => { llamadas.push(`${status}${ritmo && ritmo.espera429 != null ? ` (ritmo ${ritmo.espera429} s)` : ''}`); return msEspera; } };
      globalThis.chrome = { runtime: { sendMessage: async (m) => { if (m.espera != null) avisar(); } } };
      globalThis.fetch = async (u) => {
        const k = u.replace('https://s.com', '');
        vez[k] = (vez[k] || 0) + 1;
        pedidos.push({ k, hora: Date.now(), orden: ++orden });
        const r = await responde(k, vez[k], frenoPuesto);
        if (r && r.status) return { ok: false, status: r.status, headers: { get: (h) => (/^retry-after$/i.test(h) && r.retryAfter != null ? r.retryAfter : null) } };
        const cuerpo = r && r.svg ? new TextEncoder().encode(r.svg) : Uint8Array.from(JPG_B);
        return { ok: true, status: 200, headers: { get: () => null }, arrayBuffer: async () => cuerpo.buffer };
      };
      let res, error = '';
      try { res = await fn(); } catch (e) { error = e.message; }
      finally {
        Map.prototype.set = real.set; Map.prototype.get = real.get;
        globalThis.fetch = real.fetch;
        if (real.ajustes === undefined) delete globalThis.MR_AJUSTES; else globalThis.MR_AJUSTES = real.ajustes;
        if (real.chrome === undefined) delete globalThis.chrome; else globalThis.chrome = real.chrome;
      }
      return { res, error, llamadas, pedidos, vez, puestos, mirados };
    };
    // (2.11.9) La medición: el freno de ese sitio puesto antes del pedido (el más largo), y si el pedido salió en ese
    // momento o después. 2 ms de margen: los temporizadores de Node se pueden adelantar un milisegundo contra Date.now().
    const MARGEN = 2;
    const frenoAntes = (s, p, sitio = 's.com') => s.puestos.filter(f => f.sitio === sitio && f.orden < p.orden).reduce((a, f) => (!a || f.hasta > a.hasta ? f : a), null);
    const respetaFreno = (s, p, sitio) => { const f = p && frenoAntes(s, p, sitio); return !p ? 'nunca' : !f ? 'sin un freno puesto antes' : p.hora >= f.hasta - MARGEN ? 'en el momento del freno o después' : `${f.hasta - p.hora} ms antes de que se fuera el freno`; };
    const conPedidosLibres = (s, sitio = 's.com') => {      // ningún pedido a ese sitio salió con el freno puesto
      const mal = s.pedidos.filter(p => !/^https?:/.test(p.k)).filter(p => { const f = frenoAntes(s, p, sitio); return f && p.hora < f.hasta - MARGEN; });
      return mal.length ? `salieron con el freno puesto: ${mal.map(p => p.k).join(', ')}` : 'ningún pedido salió con el freno puesto';
    };
    const ocho = (ms) => (ms >= 8 ? '8 ms o más' : `${ms} ms`);
    // Que la medición no pase sin medir nada: entre `desde` (una hora) y el pedido, alguien consultó el freno de ese
    // sitio y todavía faltaban más de MARGEN ms. Si el pedido llegara cuando el freno ya se había ido, con freno o sin
    // él daría lo mismo: así falla en vez de pasar.
    const miroConFreno = (s, p, desde, sitio = 's.com') => (p && s.mirados.some(g => g.sitio === sitio && g.hora >= desde && g.orden < p.orden && g.hasta - g.hora > MARGEN)
      ? 'antes de pedirla se miró el freno, todavía puesto' : 'no se miró el freno con el freno puesto antes de pedirla (sin freno, o llegó tarde: no se midió nada)');

    // 1) traer, y el freno que pasa de un pedido al siguiente (2.11.9): la 1.ª dirección responde 429 sin cabecera,
    // espera, al segundo se da por vencida y pone el freno. El pedido siguiente (otro traer, como el número que sigue
    // en extenderSecuencia) no pide su dirección hasta que el freno se va. La medición principal es contra el freno
    // que se puso (el espía); los 8 ms desde el último 429, la secundaria. (En la 2.11.8 esta prueba tenía las dos
    // direcciones en un mismo traer; desde la 2.11.9 la 2.ª ya no se pide: ver el corte, abajo. Y en la 2.11.8 el
    // freno moría con el pedido: la 2.ª del pedido siguiente salía enseguida.)
    const t1 = await conSitio((k) => (k === '/cap/1.jpg' ? { status: 429 } : null), async () => [
      await off.traer(['https://s.com/cap/1.jpg'], { ritmo: { espera429: 7 } }),
      await off.traer(['https://s.com/cap/2.jpg'], { ritmo: { espera429: 7 } })]);
    const ultimo429 = t1.pedidos.filter(p => p.k === '/cap/1.jpg').pop(), la2 = t1.pedidos.find(p => p.k === '/cap/2.jpg');
    eq('traer, el freno que pasa: el 1.º pedido se da por vencida al segundo 429 sin cabecera; el 2.º no pide su dirección, del mismo sitio, hasta que se va el freno que dejó el 1.º; esperaReintento recibe el ritmo (2.11.9)',
      `el 1.º: ${t1.error || (t1.res[0][0].error || t1.res[0][0].tipo)} · el 2.º: ${t1.error ? '' : (t1.res[1][0].tipo || t1.res[1][0].error)} · pedidos: la 1.ª ${t1.vez['/cap/1.jpg']}, la 2.ª ${t1.vez['/cap/2.jpg'] || 0} · ${miroConFreno(t1, la2, ultimo429 ? ultimo429.hora : 0)} · la 2.ª se pidió ${respetaFreno(t1, la2)} (${la2 && ultimo429 ? ocho(la2.hora - ultimo429.hora) : '?'} después del último 429) · esperaReintento recibió: ${t1.llamadas.join(', ')}`,
      `el 1.º: ${OTRA_VEZ} · el 2.º: jpg · pedidos: la 1.ª 2, la 2.ª 1 · antes de pedirla se miró el freno, todavía puesto · la 2.ª se pidió en el momento del freno o después (8 ms o más después del último 429) · esperaReintento recibió: 429 (ritmo 7 s), 429 (ritmo 7 s)`);

    // 2) desdeSvg: la página 2 es un SVG que trae su imagen por dirección, y llega cuando el freno ya está puesto (la 1
    // recibió un 429 sin cabecera). El pedido de esa imagen espera el freno del armado; ella también recibe un 429 la
    // primera vez, y su espera lleva el ritmo. (2.11.9) La medición principal, contra el freno que se puso (el espía):
    // el pedido de la imagen salió en ese momento o después, y ningún pedido salió con el freno puesto. Para que la
    // prueba diga algo, el SVG tiene que llegar con el freno todavía puesto (si llegara después, sin freno también
    // pasaría): eso también se mira. Los 8 ms desde el 429, la secundaria.
    const SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="420" height="640"><image href="https://s.com/cap/img/2.jpg" width="420" height="640"/></svg>';
    let t429 = 0, tSvg = 0;
    const s2 = await conSitio(async (k, n, frenoPuesto) => {
      if (k === '/cap/1.jpg' && n === 1) { t429 = Date.now(); return { status: 429 }; }
      if (k === '/cap/2.svg') { await frenoPuesto; tSvg = Date.now(); return { svg: SVG }; }
      if (k === '/cap/img/2.jpg' && n === 1) return { status: 429 };
      return null;
    }, () => cargar(['https://s.com/cap/1.jpg', 'https://s.com/cap/2.svg'], { jobId: 'j', wantPdf: false, ritmo: { espera429: 7 } }));
    const img = s2.pedidos.find(p => p.k === '/cap/img/2.jpg');
    const del429 = s2.puestos.find(f => f.sitio === 's.com');
    eq('desdeSvg: el SVG de la página 2 trae su imagen por dirección y llega con el freno puesto; el pedido de esa imagen sale en el momento del freno o después, y su espera lleva el ritmo (2.11.9: medido contra el freno)',
      `${s2.error || `${s2.res.pages.filter(Boolean).length} de 2 (la 2: ${s2.res.pages[1] ? s2.res.pages[1].ext : 'falta'})`} · el SVG llegó ${del429 && tSvg < del429.hasta ? 'con el freno puesto' : 'sin el freno puesto (la prueba no mediría nada)'} · ${miroConFreno(s2, img, tSvg)} · la imagen del SVG se pidió ${respetaFreno(s2, img)} (${img ? ocho(img.hora - t429) : '?'} después del 429), ${s2.vez['/cap/img/2.jpg'] || 0} veces · ${conPedidosLibres(s2)} · esperaReintento recibió: ${s2.llamadas.join(', ')}`,
      '2 de 2 (la 2: jpg) · el SVG llegó con el freno puesto · antes de pedirla se miró el freno, todavía puesto · la imagen del SVG se pidió en el momento del freno o después (8 ms o más después del 429), 2 veces · ningún pedido salió con el freno puesto · esperaReintento recibió: 429 (ritmo 7 s), 429 (ritmo 7 s)');

    // ── (2.11.9) La tanda corta cuando una dirección se da por vencida por un 429, y el freno pasa entre pedidos ──
    if (process.env.FORZAR || VER[0] > 2 || (VER[0] === 2 && (VER[1] > 11 || (VER[1] === 11 && VER[2] >= 9)))) {
      const NO_PEDIDA = 'no se pidió: el sitio pidió esperar';
      const como = (res) => (Array.isArray(res) ? res.map((x, i) => `${i + 1} ${x.tipo || (x.error === NO_PEDIDA ? 'no pedida' : x.error)}${x.esperar ? ' (esperar)' : ''}`).join(' | ') : String(res));
      // Cinco direcciones del mismo sitio: la 1.ª recibe 429 sin cabecera dos veces y se da por vencida; las otras
      // cuatro no se piden, y vuelven en su lugar, en el mismo orden, marcadas
      const c1 = await conSitio((k) => (k === '/cap/1.jpg' ? { status: 429 } : null),
        () => off.traer([1, 2, 3, 4, 5].map(n => `https://s.com/cap/${n}.jpg`), { ritmo: { espera429: 7 } }));
      eq('traer, el corte: cinco direcciones del mismo sitio; la 1.ª recibe 429 sin cabecera dos veces → dos pedidos en total, y las otras cuatro vuelven en su lugar como no pedidas, con esperar (2.11.9)',
        `${c1.error || como(c1.res)} · pedidos: ${c1.pedidos.length} (a las otras cuatro: ${[2, 3, 4, 5].reduce((a, n) => a + (c1.vez[`/cap/${n}.jpg`] || 0), 0)})`,
        `1 ${OTRA_VEZ} (esperar) | 2 no pedida (esperar) | 3 no pedida (esperar) | 4 no pedida (esperar) | 5 no pedida (esperar) · pedidos: 2 (a las otras cuatro: 0)`);
      // Una de otro sitio, después del corte, sí se pide
      const c2 = await conSitio((k) => (k === '/cap/1.jpg' ? { status: 429 } : null),
        () => off.traer(['https://s.com/cap/1.jpg', 'https://s.com/cap/2.jpg', 'https://otro.com/cap/3.jpg', 'https://s.com/cap/4.jpg']));
      eq('  una dirección de otro sitio, después del corte, sí se pide (y las del sitio cortado siguen sin pedirse)',
        `${c2.error || como(c2.res)} · pedidos a otro.com: ${c2.vez['https://otro.com/cap/3.jpg'] || 0}`,
        `1 ${OTRA_VEZ} (esperar) | 2 no pedida (esperar) | 3 jpg | 4 no pedida (esperar) · pedidos a otro.com: 1`);
      // Un 503 que agota sus esperas no corta: la siguiente del mismo sitio se pide
      const FR = +(fs.readFileSync(path.join(dirExt, 'offscreen.js'), 'utf8').match(/const FETCH_RETRIES = (\d+)/) || [])[1];
      const W5 = +(fs.readFileSync(path.join(dirExt, 'offscreen.js'), 'utf8').match(/const WAIT_RETRIES = (\d+)/) || [])[1];
      const c3 = await conSitio((k) => (k === '/cap/1.jpg' ? { status: 503, retryAfter: '1' } : null),
        () => off.traer(['https://s.com/cap/1.jpg', 'https://s.com/cap/2.jpg']));
      eq(`  un 503 que agota sus esperas no corta ("estoy ocupado"): la 1.ª queda en falla (${1 + W5 + FR} pedidos) y la siguiente del mismo sitio se pide (como antes)`,
        `${c3.error || como(c3.res).replace(/ \(esperar\)/g, '')} · pedidos: la 1.ª ${c3.vez['/cap/1.jpg']}, la 2.ª ${c3.vez['/cap/2.jpg'] || 0}`,
        `1 HTTP 503 | 2 jpg · pedidos: la 1.ª ${1 + W5 + FR}, la 2.ª 1`);
      // y la que quedó en falla por un 429 o un 503 lleva `esperar` y su código: no se sabe si existe (lo usa content.js)
      eq('  la que quedó en falla por un 503 o un 429 vuelve con esperar y su código (no se sabe si existe), y una que no es una imagen, sin esperar (2.11.9)',
        `${c3.error || `503: ${!!c3.res[0].esperar} ${c3.res[0].status}`} · 429: ${c1.error || `${!!c1.res[0].esperar} ${c1.res[0].status}`} · ${await (async () => { const n = await conSitio(() => ({ status: 404 }), () => off.traer(['https://s.com/cap/9.jpg'])); return n.error || `404: ${!!n.res[0].esperar}`; })()}`,
        '503: true 503 · 429: true 429 · 404: false');

      // El freno que pasa entre pedidos se poda: lo vencido, al leer y al escribir; y a lo sumo FRENO_TOPE sitios (si se
      // pasa, se descartan los escritos hace más tiempo)
      if (off.frenoEntrePedidos && off.anotarFreno) {
        const F = off.frenoEntrePedidos, ahora = Date.now();
        F.clear();
        off.anotarFreno('viejo.com', ahora - 1);                                  // ya vencido: se poda al escribir el siguiente
        for (let i = 0; i < 60; i++) off.anotarFreno(`s${i}.com`, ahora + 60000 + i);
        const tras60 = `${F.size} sitios, del ${[...F.keys()][0]} al ${[...F.keys()].pop()}, el vencido ${F.has('viejo.com') ? 'sigue' : 'se podó'}`;
        off.anotarFreno('s10.com', ahora + 1);                                     // reescribirlo lo pasa al final (y queda el máximo)
        off.anotarFreno('s60.com', ahora + 60100);
        const reescrito = `${F.has('s10.com') ? 's10 sigue' : 's10 se fue'} (hasta ${F.get('s10.com') - ahora}), ${F.has('s11.com') ? 's11 sigue' : 's11 se fue'}`;
        F.set('vence.com', Date.now() + 20);
        await wait(40);
        off.frenoHasta();                                                          // leer también poda
        eq(`  el freno que pasa entre pedidos se poda: lo vencido al escribir y al leer, y a lo sumo ${off.FRENO_TOPE} sitios (se descartan los escritos hace más tiempo; reescribir uno lo pasa al final)`,
          `${tras60} · ${reescrito} · el que venció mientras tanto ${F.has('vence.com') ? 'sigue' : 'se podó al leer'}`,
          '50 sitios, del s10.com al s59.com, el vencido se podó · s10 sigue (hasta 60010), s11 se fue · el que venció mientras tanto se podó al leer');
        F.clear();
      } else eq('  el freno que pasa entre pedidos se poda (2.11.9)', 'esta versión no tiene freno entre pedidos', '(frenoEntrePedidos y anotarFreno)');

      // El service worker no cierra el documento offscreen mientras dura ese freno (vive ahí): lo cierra después
      const ahoraSw = Date.now();
      const sw9 = setup({ build: (m) => (m.action === 'traer' ? { ok: true, r: [], frenoHasta: ahoraSw + 300 } : { ok: true, pages: 1, failed: [], files: [] }) });
      await Promise.race([pedido(sw9, { action: 'traerImagenes', urls: ['https://s.com/1.jpg'] }), wait(500)]);
      const cerradoEnseguida = sw9.closed;
      await wait(700);
      eq('  el service worker no cierra el documento offscreen mientras dura el freno de la verificación (frenoHasta): lo cierra después, solo',
        `al contestar: ${cerradoEnseguida ? 'cerrado' : 'abierto'} · a los 0,7 s: ${sw9.closed ? 'cerrado' : 'abierto'}`, 'al contestar: abierto · a los 0,7 s: cerrado');
    }

    // ── (2.11.10) El armado usa el freno sembrado: lo que dejó la verificación vale para el armado, y al revés ──
    // (FORZAR=1: también contra una versión anterior, para ver qué no andaba.)
    if (process.env.FORZAR || VER[0] > 2 || (VER[0] === 2 && (VER[1] > 11 || (VER[1] === 11 && VER[2] >= 10)))) {
      // 1) Un armado con el freno puesto (lo dejó un pedido anterior, en el freno que pasa entre pedidos): su primera
      // página no se pide antes de que se vaya. La medición, contra el freno puesto (el espía), y que se lo miró
      // todavía puesto antes de pedirla (si no, sin freno también pasaría). Hasta la 2.11.9 el armado arrancaba con
      // un freno vacío (new Map()) y la pedía enseguida.
      let antesDelArmado = 0;
      const b1 = await conSitio(() => null, async () => {
        if (!off.anotarFreno) throw new Error('esta versión no tiene freno entre pedidos (anotarFreno)');
        off.anotarFreno('s.com', Date.now() + 80);
        antesDelArmado = Date.now();
        return off.build({ urls: ['https://s.com/cap/1.jpg', 'https://s.com/cap/2.jpg'], formats: {}, jobId: 'j' });
      });
      const primera = b1.pedidos.find(p => p.k === '/cap/1.jpg' || p.k === '/cap/2.jpg');
      eq('build con el freno puesto (lo dejó un pedido anterior): espera antes de su primera página, y ese pedido sale en el momento del freno o después (2.11.10)',
        `${b1.error || `${b1.res.pages} de 2 páginas`} · ${miroConFreno(b1, primera, antesDelArmado)} · la primera página se pidió ${respetaFreno(b1, primera)} · ${conPedidosLibres(b1)}`,
        '2 de 2 páginas · antes de pedirla se miró el freno, todavía puesto · la primera página se pidió en el momento del freno o después · ningún pedido salió con el freno puesto');

      // 2) El freno que pone un armado (la 1.ª recibe 429 sin cabecera dos veces: espera y corte, con 80 ms de espera)
      // se ve en un traer posterior: su dirección, del mismo sitio, no sale antes de que se vaya. Hasta la 2.11.9 el
      // freno del armado moría con él y el traer siguiente pedía enseguida.
      let finDelArmado = 0;
      const b2 = await conSitio((k) => (k === '/cap/1.jpg' ? { status: 429 } : null), async () => {
        let armado = '';
        try { const r = await off.build({ urls: ['https://s.com/cap/1.jpg'], formats: {}, jobId: 'j' }); armado = `${r.pages} páginas`; } catch (e) { armado = e.message; }
        finDelArmado = Date.now();
        return { armado, traido: await off.traer(['https://s.com/cap/5.jpg']) };
      }, 80);
      const la5 = b2.pedidos.find(p => p.k === '/cap/5.jpg');
      eq('  el freno que pone un armado (dos 429 sin cabecera en su única página) se ve en un traer posterior: la dirección del mismo sitio sale en el momento del freno o después (2.11.10)',
        `${b2.error || `el armado: ${b2.res.armado.replace(/ \(.*\)$/, '')} · el traer: ${b2.res.traido[0].tipo || b2.res.traido[0].error}`} · ${miroConFreno(b2, la5, finDelArmado)} · la dirección del traer se pidió ${respetaFreno(b2, la5)}`,
        'el armado: No se pudo leer ninguna página · el traer: jpg · antes de pedirla se miró el freno, todavía puesto · la dirección del traer se pidió en el momento del freno o después');
      if (off.frenoEntrePedidos) off.frenoEntrePedidos.clear();

      // 3) Y el service worker no cierra el documento mientras dura el freno que dejó el armado (vive ahí): sin eso,
      // el traer del capítulo siguiente arrancaría con el freno vacío
      const ahoraB = Date.now();
      const swB = setup({ build: () => ({ ok: true, pages: 1, failed: [], files: [], frenoHasta: ahoraB + 300 }) });
      await swB.ctx.runBuild({ ...REQ, formats: {} }, SENDER);
      const cerradoAlArmar = swB.closed;
      await wait(700);
      eq('  el service worker no cierra el documento offscreen mientras dura el freno que dejó el armado (frenoHasta en la respuesta de build): lo cierra después, solo (2.11.10)',
        `al terminar el armado: ${cerradoAlArmar ? 'cerrado' : 'abierto'} · a los 0,7 s: ${swB.closed ? 'cerrado' : 'abierto'}`, 'al terminar el armado: abierto · a los 0,7 s: cerrado');
    }

    // 3) El ritmo, del pedido del service worker a cada fetchRetry: build → loadAll → fetchRetry → esperaReintento
    const s3 = await conSitio((k, n) => (k === '/cap/1.jpg' && n === 1 ? { status: 429 } : null),
      () => off.build({ urls: ['https://s.com/cap/1.jpg'], formats: {}, jobId: 'j', ritmo: { espera429: 7 } }));
    eq('build le pasa el ritmo del pedido a loadAll, y loadAll a cada pedido: esperaReintento lo recibe (2.11.8)',
      `${s3.error || `${s3.res.pages} página`} · esperaReintento recibió: ${s3.llamadas.join(', ')}`, '1 página · esperaReintento recibió: 429 (ritmo 7 s)');
    // El freno, solo donde se pedía: con cada espera (como hasta la 2.11.7) y con el corte del segundo 429 sin
    // cabecera. Un 503 o un 429 con cabecera que agotan sus WAIT_RETRIES esperas no lo ponen una vez más.
    // (Un Map que cuenta cada vez que se pone; la firma de fetchRetry, según la versión.)
    const veces = async (respuestas) => {
      class Contado extends Map { set(k, v) { this.puestas = (this.puestas || 0) + 1; return super.set(k, v); } }
      const freno = new Contado();
      const nueva = !(VER[0] === 2 && (VER[1] < 11 || (VER[1] === 11 && VER[2] < 8)));
      const s = await conSitio((k, n) => respuestas[n - 1] || null,
        () => (nueva ? off.fetchRetry('https://s.com/cap/1.jpg', { freno }) : off.fetchRetry('https://s.com/cap/1.jpg', freno)));
      return `${s.error ? 'falla' : 'sale'} con ${s.vez['/cap/1.jpg']} pedidos, freno ${freno.puestas || 0}`;
    };
    const W = +(fs.readFileSync(path.join(dirExt, 'offscreen.js'), 'utf8').match(/const WAIT_RETRIES = (\d+)/) || [])[1];
    const n503 = Array.from({ length: W + 1 }, () => ({ status: 503, retryAfter: '1' }));
    const n429 = Array.from({ length: W + 1 }, () => ({ status: 429, retryAfter: '1' }));
    eq(`  el freno, solo con cada espera y con el corte: un 503 con Retry-After ${W + 1} veces y un 429 con Retry-After ${W + 1} veces lo ponen ${W} (como antes); dos 429 sin cabecera, 2 (la espera y el corte) (2.11.8)`,
      `503: ${await veces(n503)} · 429 con cabecera: ${await veces(n429)} · 429 sin cabecera: ${await veces([{ status: 429 }, { status: 429 }])}`,
      `503: sale con ${W + 2} pedidos, freno ${W} · 429 con cabecera: falla con ${W + 1} pedidos, freno ${W} · 429 sin cabecera: falla con 2 pedidos, freno 2`);

    // y el service worker lo lee de chrome.storage.local y lo manda con el pedido (el documento offscreen no puede leerlo)
    const vistos = {};
    const sw = setup({ build: (m) => { vistos[m.action] = m; return m.action === 'traer' ? { ok: true, r: [] } : { ok: true, pages: 2, failed: [], files: [] }; }, guardado: { ritmo: { pausa: 1, espera429: 7 } } });
    await sw.ctx.runBuild({ ...REQ, formats: {} }, SENDER);
    await Promise.race([pedido(sw, { action: 'traerImagenes', urls: ['https://s.com/1.jpg'] }), wait(500)]);
    const sinRitmo = setup({ build: (m) => { vistos['sin ' + m.action] = m; return { ok: true, pages: 2, failed: [], files: [] }; } });
    await sinRitmo.ctx.runBuild({ ...REQ, formats: {} }, SENDER);
    const ritmoDe = (m) => (!m ? '(no llegó)' : m.ritmo ? `espera429 ${m.ritmo.espera429}` : String(m.ritmo));
    eq('  el service worker lee el ritmo guardado y lo manda en el pedido de armar y en el de traer; sin ritmo guardado, null (2.11.8)',
      `build: ${ritmoDe(vistos.build)} · traer: ${ritmoDe(vistos.traer)} · sin ritmo guardado: ${ritmoDe(vistos['sin build'])}`, 'build: espera429 7 · traer: espera429 7 · sin ritmo guardado: null');

    // 4) De punta a punta, contra un servidor de verdad en 127.0.0.1 (puerto 0, sin internet) y con el fetch real:
    // la primera respuesta de la imagen es un 429 sin Retry-After y la segunda, el JPG. RITMO_DEFECTO.espera429
    // bajado a 1 s mientras dura la prueba. (Cierra lo de "ninguna prueba manda un 429 sin cabecera a una imagen"
    // sin que la suite tarde tres minutos.)
    const http = require('http');
    const JPG_BUF = Buffer.from(JPG_B);
    const horas = [];
    const srv = http.createServer((req, res) => {
      horas.push(Date.now());
      if (horas.length === 1) { res.writeHead(429, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('esperá'); }
      res.writeHead(200, { 'Content-Type': 'image/jpeg', 'Content-Length': JPG_BUF.length });
      res.end(JPG_BUF);
    });
    const real4 = { chrome: globalThis.chrome, ajustes: globalThis.MR_AJUSTES };
    const espera429 = A.RITMO_DEFECTO.espera429;
    let r4 = null, e4 = '';
    try {
      await new Promise((ok, mal) => { srv.once('error', mal); srv.listen(0, '127.0.0.1', ok); });
      A.RITMO_DEFECTO.espera429 = 1;
      globalThis.MR_AJUSTES = A;
      globalThis.chrome = { runtime: { sendMessage: async () => {} } };
      r4 = await cargar([`http://127.0.0.1:${srv.address().port}/cap/1.jpg`], { jobId: 'j', wantPdf: false });
    } catch (e) { e4 = e.message; }
    finally {
      A.RITMO_DEFECTO.espera429 = espera429;
      if (real4.ajustes === undefined) delete globalThis.MR_AJUSTES; else globalThis.MR_AJUSTES = real4.ajustes;
      if (real4.chrome === undefined) delete globalThis.chrome; else globalThis.chrome = real4.chrome;
      srv.closeAllConnections();
      await new Promise(ok => srv.close(() => ok()));
    }
    const entre = horas.length > 1 ? horas[1] - horas[0] : -1;
    // (menos de 1,8 s: es el segundo del ritmo de fábrica bajado, no los 2 s de antes de la 2.11.7)
    eq('de punta a punta, contra un servidor en 127.0.0.1: la imagen responde 429 sin Retry-After y después el JPG; con el ritmo de fábrica bajado a 1 s, dos pedidos con al menos 900 ms entre uno y otro, y la imagen sale entera (2.11.8)',
      `${e4 ? e4 + ' · ' : ''}pedidos: ${horas.length} · entre el 1.º y el 2.º: ${entre >= 900 && entre < 1800 ? 'entre 0,9 y 1,8 s' : entre + ' ms'} · la imagen: ${r4 && r4.pages[0] && Buffer.from(r4.pages[0].data).equals(JPG_BUF) ? 'entera' : 'no salió'} · el ritmo de fábrica quedó en ${A.RITMO_DEFECTO.espera429} s`,
      'pedidos: 2 · entre el 1.º y el 2.º: entre 0,9 y 1,8 s · la imagen: entera · el ritmo de fábrica quedó en 60 s');
  }
  fin();
})();
