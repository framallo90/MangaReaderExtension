/**
 * Offscreen document v2.11.10 — baja las páginas del capítulo UNA sola vez y arma con eso
 * todo lo que se pidió: PDF, CBZ y/o imágenes sueltas.
 *
 * - Las páginas JPG se meten en el PDF tal cual (sin recomprimir, calidad original).
 * - Las PNG también van sin pérdida: se reusan sus datos comprimidos o, si tienen
 *   transparencia, se decodifican y se guardan con Flate.
 * - WebP / GIF / AVIF se convierten a JPG de alta calidad (el formato PDF no los admite).
 * - Cada página del PDF tiene el tamaño exacto de la imagen.
 * - El PDF se marca como lectura derecha → izquierda (para vista de doble página).
 */

const PDF_MAX_SIDE = 14400;   // límite práctico de tamaño de página en visores PDF (200 pulgadas)
const FETCH_CONCURRENCY = 4;
const FETCH_RETRIES = 2;      // reintentos por página, además del primer intento
const WAIT_RETRIES = 3;       // veces que se espera y reintenta una página cuando el sitio responde 429 o 503 (se cuentan por imagen)
const MIME = { jpg: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp', avif: 'image/avif' };
// (2.11.6) Lo más que se acepta al leer un ZIP: lo que ocuparía descomprimido en total y por entrada, y
// cuánto más grande que lo comprimido puede ser una entrada (la relación se mira desde 1 MB: un archivo
// chico de relleno se comprime mucho sin ser una bomba)
const ZIP_TOPE_TOTAL = 4 * 1024 ** 3, ZIP_TOPE_ENTRADA = 200 * 1024 ** 2, ZIP_TOPE_RELACION = 200, ZIP_RELACION_DESDE = 1024 ** 2;

if (typeof chrome !== 'undefined' && chrome.runtime?.onMessage) {
  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (msg?.target !== 'offscreen') return; // ignorar mensajes de los content scripts

    if (msg.action === 'build') {
      // (2.11.10, frenoHasta: el freno que dejó el armado pasa al pedido siguiente; mientras dure, el documento no se cierra)
      build(msg)
        .then(r => sendResponse({ ok: true, ...r, frenoHasta: frenoHasta() }))
        // (esperar: si no se armó nada porque el sitio pidió esperar, cuánto pidió; el lote frena con eso)
        .catch(e => sendResponse({ ok: false, error: e.message, esperar: e.esperar || null, frenoHasta: frenoHasta() }));
      return true;
    }

    // (2.11.6) Pedir de verdad unas imágenes, para verificar una secuencia armada con el molde
    if (msg.action === 'traer') {
      // (2.11.9, frenoHasta: hasta cuándo dura el freno de la verificación; mientras tanto el documento no se cierra)
      traer(msg.urls, { ritmo: msg.ritmo }).then(r => sendResponse({ ok: true, r, frenoHasta: frenoHasta() })).catch(e => sendResponse({ ok: false, error: e.message }));
      return true;
    }

    if (msg.action === 'revoke') {
      for (const u of [].concat(msg.urls || [], msg.url || [])) { try { URL.revokeObjectURL(u); } catch {} }
    }
  });
}

// ── Pipeline ─────────────────────────────────────────

// Devuelve { pages, failed, files, esperar, cortadas, verificacion, incompleto }: `failed` son los
// números (desde 1) de las páginas que no se pudieron bajar, y `files` lo que hay que descargar, cada
// uno con su blob: URL.
// `esperar` dice si alguna de las que faltan quedó afuera porque el sitio pidió esperar (429 o
// 503) aun después de las esperas: { status, retryAfter, url } (url: la imagen que agotó sus reintentos), o null.
// Con `soloEntero` (lo pide un lote) eso corta el capítulo: no se arma nada a medias y el error
// dice "el sitio pidió esperar", igual que cuando lo responde la página del capítulo. El lote
// para con ese motivo y lo reintenta; un archivo incompleto dejaría después el entero como "nombre (1)".
// (2.11.6) `cortadas`: las páginas que llegaron cortadas dos veces iguales ("cortada en el sitio"): van
// igual. `verificacion`: lo que no pasó al releer cada archivo armado ([{ kind, error }]). `incompleto`:
// faltó alguna página o un archivo no pasó la verificación.
// (2.11.8) `ritmo`: el de las opciones, que manda el service worker (de ahí sale la espera ante un 429 sin cabecera).
async function build({ urls, formats, title, meta, jobId, soloEntero, ritmo }) {
  const f = formats || {};
  const { pages, failed, esperar, cortadas } = await loadAll(urls, { jobId, wantPdf: !!f.pdf, cortar: !!soloEntero, ritmo: await ritmoDe(ritmo) });
  const ok = pages.filter(Boolean);
  const files = [];
  const verificacion = [];
  const blobFile = (kind, blob, extra) =>
    files.push({ kind, url: URL.createObjectURL(blob), sizeKB: Math.round(blob.size / 1024), ...extra });
  // (2.11.6) Antes de dar por bueno un archivo se lo vuelve a leer: que tenga las páginas que se le
  // pusieron, que todas sean imágenes y que el ZIP cierre (el PDF, que su índice y su cuenta de páginas den)
  const verificar = async (kind, blob, cuantas) => {
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const v = kind === 'pdf' ? verificarPdf(bytes) : await verificarZip(bytes);
    const error = v.error || (v.paginas !== cuantas ? `tiene ${v.paginas} páginas y le puse ${cuantas}` : '');
    if (error) verificacion.push({ kind, error });
  };

  if (f.pdf) {
    const blob = makePdf(ok.map(p => p.pdf), title);
    await verificar('pdf', blob, ok.length);
    blobFile('pdf', blob);
  }
  if (f.cbz) {
    // CBZ = ZIP con las imágenes originales (sin tocar) + ComicInfo.xml
    const width = Math.max(3, String(ok.length).length);
    const entries = ok.map((p, i) => ({ name: `${String(i + 1).padStart(width, '0')}.${p.ext}`, data: p.data }));
    entries.push({ name: 'ComicInfo.xml', data: new TextEncoder().encode(comicInfo(meta || {}, ok.length)) });
    const blob = makeZip(entries);
    await verificar('cbz', blob, ok.length);
    blobFile('cbz', blob);
  }
  if (f.imgs) {
    // Imágenes sueltas: las originales, con la extensión real del archivo (la URL puede mentir)
    const width = Math.max(3, String(urls.length).length);
    for (const p of ok) {
      blobFile('img', new Blob([p.data], { type: MIME[p.ext] || 'application/octet-stream' }),
        { name: `pagina_${String(p.index + 1).padStart(width, '0')}.${p.ext}` });
    }
  }
  return { pages: ok.length, failed, files, esperar, cortadas, verificacion, incompleto: failed.length > 0 || verificacion.length > 0 };
}

// (2.11.8) El ritmo de las opciones, del que sale la espera ante un 429 sin cabecera. El documento offscreen solo
// tiene chrome.runtime (sin chrome.storage): el service worker lo lee y lo manda con el pedido. Si no vino y hay
// storage (el armador abierto como página), se lee de ahí; si tampoco (el programa, Node), queda el de siempre.
async function ritmoDe(pedido) {
  if (pedido && typeof pedido === 'object') return pedido;
  try { return (await chrome.storage.local.get('ritmo')).ritmo; } catch { return undefined; }
}

// (2.11.9) El freno de la verificación de direcciones (traer), de un pedido al siguiente: por sitio, hasta cuándo
// no pedirle nada. (2.11.10) También el del armado (loadAll): lo que deja una verificación cortada vale para el
// armado, y lo que deja el armado, para la verificación siguiente. Cada pedido lo siembra en su freno y escribe acá el máximo cada vez que pone uno. Mientras dure,
// el service worker no cierra el documento (`frenoHasta` va en la respuesta), así que vive entre pedidos: lo
// vencido se poda al leer y al escribir (un freno viejo frenaría de más). A lo sumo FRENO_TOPE sitios: si se pasa,
// se descartan los escritos hace más tiempo.
const FRENO_TOPE = 50;
const frenoEntrePedidos = new Map();
function podarFreno(ahora = Date.now()) {
  for (const [sitio, hasta] of frenoEntrePedidos) if (!(hasta > ahora)) frenoEntrePedidos.delete(sitio);
  for (const sitio of frenoEntrePedidos.keys()) {               // (el orden del Map es el de escritura: primero los más viejos)
    if (frenoEntrePedidos.size <= FRENO_TOPE) break;
    frenoEntrePedidos.delete(sitio);
  }
}
function anotarFreno(sitio, hasta) {
  const antes = frenoEntrePedidos.get(sitio) || 0;
  frenoEntrePedidos.delete(sitio);                              // (vuelve al final: es el escrito más recién)
  frenoEntrePedidos.set(sitio, Math.max(antes, hasta));
  podarFreno();
}
// Un freno para un pedido: arranca con lo que dejaron los anteriores, y lo que pone se anota para los que siguen
function frenoSembrado() {
  podarFreno();
  const freno = new Map(frenoEntrePedidos);
  const poner = freno.set.bind(freno);
  freno.set = (sitio, hasta) => { poner(sitio, hasta); anotarFreno(sitio, hasta); return freno; };
  return freno;
}
// Hasta cuándo dura el freno más largo (0 si no hay ninguno): mientras tanto el documento no se cierra
function frenoHasta() {
  podarFreno();
  return Math.max(0, ...frenoEntrePedidos.values());
}

// (2.11.9) Lo que devuelve traer en lugar de una dirección que no se pidió porque su sitio ya se dio por vencido
const NO_SE_PIDIO = 'no se pidió: el sitio pidió esperar';

// (2.11.6) Pide unas imágenes de verdad, de a una, con los mismos reintentos que el armado: de cada una,
// qué imagen es y su firma (largo y CRC: para saber si dos direcciones dan la misma). [{ url, tipo, firma } | { url, error }]
// (2.11.8) Con un freno para toda la tanda, como el armado: si el sitio pide esperar con una dirección, la que
// sigue no se pide antes de ese momento (hasta la 2.11.7 cada una iba por su cuenta: un sitio que contestaba
// 429 recibía la siguiente enseguida). Y el ritmo de las opciones, para la espera ante un 429 sin cabecera.
// (2.11.9) El freno pasa de un pedido al siguiente (frenoSembrado). Y cuando una dirección queda en falla por un
// 429 (el segundo sin cabecera, o las esperas de una cabecera agotadas), no se pide ninguna más de ese sitio: van
// igual, en su lugar, con { error: NO_SE_PIDIO, esperar: true } (quien lo usa indexa por posición); las de otro
// sitio siguen. Un 503 que agota sus esperas no corta ("estoy ocupado": las esperas son de segundos). Las que
// quedaron en falla por un 429 o un 503 llevan también `esperar: true` y su `status`: no se sabe si existen.
async function traer(urls, { ritmo } = {}) {
  const r = await ritmoDe(ritmo);
  const freno = frenoSembrado();
  const vencidos = new Set();
  const out = [];
  for (const url of urls || []) {
    let sitio = '';
    try { sitio = new URL(url).host; } catch {}
    if (sitio && vencidos.has(sitio)) { out.push({ url, error: NO_SE_PIDIO, esperar: true }); continue; }
    try {
      const d = await fetchRetry(url, { freno, ritmo: r });
      out.push({ url, tipo: tipoDeImagen(d), firma: `${d.length}-${crc32(d).toString(16)}` });
    } catch (e) {
      const status = e.status || 0;
      out.push({ url, error: e.message, ...(status === 429 || status === 503 ? { esperar: true, status } : {}) });
      if (status === 429 && sitio) vencidos.add(sitio);
    }
  }
  return out;
}

// Baja todas las páginas en paralelo (manteniendo el orden) y avisa el progreso.
// Con `cortar`, la primera página que queda afuera porque el sitio pidió esperar frena el resto:
// las que faltan no se piden (ya se sabe que el capítulo no sale entero, y pedirlas es insistir).
// (2.11.8) Las opciones van en un objeto: { jobId, wantPdf, cortar, ritmo } (hasta la 2.11.7, sueltas y sin el
// ritmo). `ritmo` llega a cada pedido (fetchRetry) y a las imágenes de un SVG (desdeSvg).
async function loadAll(urls, { jobId, wantPdf = false, cortar = false, ritmo } = {}) {
  const pages = new Array(urls.length);
  const failed = [];
  const cortadas = [];
  // (2.11.6) sitio → hasta cuándo no pedirle nada: lo que pidió a una imagen vale para todas. (2.11.10) Sembrado, como
  // el de traer: arranca con lo que dejaron la verificación de direcciones y los armados de antes, y lo que pone queda
  // para los pedidos que siguen. Lo usan también el reintento de una imagen cortada y desdeSvg.
  const freno = frenoSembrado();
  let done = 0, next = 0, lastError = '', esperar = null;
  const avisarEspera = (ms) => chrome.runtime.sendMessage({ target: 'background', action: 'progress', jobId, espera: Math.ceil(ms / 1000) }).catch(() => {});

  const worker = async () => {
    while (next < urls.length && !(cortar && esperar)) {
      const i = next++;
      try {
        let data = await fetchRetry(urls[i], { freno, alEsperar: avisarEspera, ritmo });
        // (2.11.6) Una imagen cortada (JPEG sin su final, PNG sin IEND, WebP más corto que lo que dice) se
        // vuelve a pedir, sin la caché. Si llega igual de cortada, es así en el sitio: va igual, anotada.
        // Si llega cortada pero distinta, una vez más.
        if (imagenCortada(data)) {
          let antes = data;
          for (let vez = 0; vez < 2; vez++) {
            const otra = await fetchRetry(urls[i], { freno, recargar: true, ritmo });
            if (!imagenCortada(otra)) { data = otra; break; }
            if (iguales(otra, antes)) { data = otra; cortadas.push(i + 1); break; }
            if (vez === 1) throw new Error('la página llega cortada, y distinta cada vez');
            antes = otra;
          }
        }
        let ext = sniffExt(data);
        // una página dibujada de fondo con un SVG (2.11.8: si trae su imagen por dirección, la pide con el freno del armado)
        if (ext === 'svg') ({ data, ext } = await desdeSvg(data, urls[i], { freno, ritmo }));
        pages[i] = { index: i, data, ext, pdf: wantPdf ? await pdfImage(data, ext) : null };
      } catch (e) {
        failed.push(i + 1);
        lastError = e.message;
        if (e.status === 429 || e.status === 503) esperar = { status: e.status, retryAfter: e.retryAfter || '', url: urls[i] };
        console.warn('MangaReader: página omitida', urls[i], e);
      }
      done++;
      chrome.runtime.sendMessage({ target: 'background', action: 'progress', jobId, done, total: urls.length })
        .catch(() => {});
    }
  };
  await Promise.all(Array.from({ length: Math.min(FETCH_CONCURRENCY, urls.length) }, worker));

  // (los dos errores llevan también `esperar`: el programa lo lee de ahí; a la extensión le llega el mensaje)
  // (2.11.6) El mensaje dice qué imagen agotó sus reintentos, no un genérico
  if (cortar && esperar) throw Object.assign(new Error(`HTTP ${esperar.status}: el sitio pidió esperar · ${esperar.url}`), { esperar });
  if (!pages.some(Boolean)) throw Object.assign(new Error('No se pudo leer ninguna página' + (lastError ? ` (${lastError})` : '')), { esperar });
  failed.sort((a, b) => a - b);
  cortadas.sort((a, b) => a - b);
  return { pages, failed, esperar, cortadas };
}

// `recargar` (2.11.6): sin la caché del navegador, para volver a pedir de verdad una imagen que llegó cortada
async function fetchBytes(url, recargar = false) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 30000);
  try {
    const r = await fetch(url, { signal: ctrl.signal, headers: { Accept: 'image/*' }, ...(recargar ? { cache: 'reload' } : {}) });
    // El error lleva el código y lo que el sitio pide esperar: de eso depende si se reintenta y cuándo
    if (!r.ok) throw Object.assign(new Error('HTTP ' + r.status), { status: r.status, retryAfter: r.headers.get('Retry-After') || '' });
    const data = new Uint8Array(await r.arrayBuffer());
    if (!data.length) throw new Error('respuesta vacía');
    // (2.11.6) Una página de error que el sitio manda con 200 ("probá más tarde", el portal de un WiFi)
    // no es una página: se reintenta como un corte de red, y si sigue, la página falta
    if (!tipoDeImagen(data)) throw new Error('la respuesta no es una imagen');
    return data;
  } finally {
    clearTimeout(timer);
  }
}

// Un corte de red o un servidor ocupado se arreglan reintentando; un 403 o un 404, no.
// Cuando el sitio pide esperar (429, o 503) se espera lo que diga en Retry-After (hasta 2 minutos), o
// si no lo dice, un minuto con un 429 y 2, 4 y 8 segundos con un 503 (2.11.7; la regla, en esperaReintento),
// hasta WAIT_RETRIES veces por imagen: reintentar antes solo alarga el castigo. Esas
// esperas no gastan los reintentos comunes.
// `freno` (2.11.6, el de un armado entero): si el sitio dijo cuánto esperar, ninguna imagen de ese sitio
// se pide antes de ese momento, no solo la que lo recibió. (2.11.7) También con un 429 sin Retry-After:
// el minuto que espera esa imagen (esperaReintento) lo esperan todas las de ese sitio; con un 503 sin
// cabecera, no (cada imagen espera sus 2, 4 y 8 s).
// `alEsperar(ms)` (2.11.6): se llama antes de cada espera que pidió el sitio (el lote lo toma como señal de vida).
// (2.11.8) Las opciones van en un objeto: { freno, recargar, alEsperar, ritmo } (hasta la 2.11.7, sueltas).
// `ritmo`: el de las opciones; de ahí sale la espera ante un 429 sin cabecera (esperaReintento).
// Un segundo 429 sin cabecera de la misma imagen, después de haber esperado por otro, la da por vencida, con el
// motivo, en vez de esperar dos minutos más: tres esperas de un minuto eran tres minutos por página (seis por
// capítulo con el reintento del lote). Ese también pone el freno: las demás de ese sitio no salen enseguida
// detrás del segundo "esperá". Con cabecera (una que se entienda), el sitio dice cuánto y se respeta hasta
// WAIT_RETRIES veces, como antes; con un 503, nada cambia.
async function fetchRetry(url, { freno = null, recargar = false, alEsperar = null, ritmo } = {}) {
  const pausa = (ms) => new Promise(r => setTimeout(r, ms));
  const espera = globalThis.MR_AJUSTES?.esperaReintento || ((i) => 2000 * 2 ** i);
  let sitio = '';
  try { sitio = new URL(url).host; } catch {}
  let err, esperas = 0, esperoUn429 = false;
  for (let t = 0; t <= FETCH_RETRIES;) {
    const falta = freno ? (freno.get(sitio) || 0) - Date.now() : 0;
    if (falta > 0) await pausa(falta);
    try {
      return await fetchBytes(url, recargar);
    } catch (e) {
      err = e.name === 'AbortError' ? new Error('tardó demasiado') : e;
      const status = e.status || 0;
      if (status === 429 || status === 503) {
        // (sin cabecera = no dijo cuánto: no vino, o lo que vino no se entiende o es una fecha vencida, como en esperaReintento)
        const pedida = globalThis.MR_AJUSTES?.esperaPedida;
        const sinCabecera = status === 429 && (pedida ? pedida(e.retryAfter, Date.now(), 120000) == null : !e.retryAfter);
        const ms = espera(esperas, e.retryAfter, Date.now(), status, ritmo);
        const frenar = () => { if (freno && (e.retryAfter || status === 429)) freno.set(sitio, Math.max(freno.get(sitio) || 0, Date.now() + ms)); };
        if (sinCabecera && esperoUn429) {
          frenar();          // (el freno, también con este: lo que sigue de ese sitio no sale enseguida detrás del segundo "esperá")
          err = Object.assign(new Error('HTTP 429: el sitio volvió a pedir esperar, sin decir cuánto'), { status: 429, retryAfter: '' });
          break;
        }
        if (esperas < WAIT_RETRIES) {
          esperas++;
          frenar();
          if (sinCabecera) esperoUn429 = true;
          if (alEsperar) { try { alEsperar(ms); } catch {} }
          await pausa(ms);
          continue;
        }
      }
      if (status >= 400 && status < 500 && status !== 408) break;
      if (++t <= FETCH_RETRIES) await pausa(700 * t);
    }
  }
  throw err;
}

// ── Imagen → objeto de imagen del PDF ────────────────
// Devuelve {data, width, height, cs, bpc, filter, parms?}

async function pdfImage(bytes, ext) {
  // JPG compatible → directo al PDF, sin pérdida
  const info = jpegInfo(bytes);
  if (info) {
    return { data: bytes, width: info.width, height: info.height,
             cs: info.components === 1 ? '/DeviceGray' : '/DeviceRGB', bpc: 8, filter: '/DCTDecode' };
  }
  // PNG sin transparencia → sus mismos datos comprimidos, sin recodificar
  if (ext === 'png') {
    const direct = pngDirect(bytes);
    if (direct) return direct;
  }

  const bmp = await createImageBitmap(new Blob([bytes]));
  const w = bmp.width, h = bmp.height;
  const canvas = new OffscreenCanvas(w, h);
  const ctx = canvas.getContext('2d', { willReadFrequently: ext === 'png' });
  ctx.fillStyle = '#fff';               // fondo blanco para PNG/WebP con transparencia
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bmp, 0, 0);
  bmp.close();

  // PNG con transparencia o entrelazado → sin pérdida igual, con los píxeles ya decodificados
  if (ext === 'png') return flateImage(ctx.getImageData(0, 0, w, h).data, w, h);

  // Cualquier otro formato → JPG de alta calidad
  const jpg = await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.92 });
  return { data: new Uint8Array(await jpg.arrayBuffer()), width: w, height: h, cs: '/DeviceRGB', bpc: 8, filter: '/DCTDecode' };
}

// Píxeles RGBA → imagen PDF sin pérdida (en gris si todos los píxeles son grises: pesa un tercio)
async function flateImage(rgba, w, h) {
  let gray = true;
  for (let i = 0; i < rgba.length; i += 4) {
    if (rgba[i] !== rgba[i + 1] || rgba[i] !== rgba[i + 2]) { gray = false; break; }
  }
  const raw = new Uint8Array(w * h * (gray ? 1 : 3));
  for (let s = 0, d = 0; s < rgba.length; s += 4) {
    raw[d++] = rgba[s];
    if (!gray) { raw[d++] = rgba[s + 1]; raw[d++] = rgba[s + 2]; }
  }
  const packed = new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate'));
  const data = new Uint8Array(await new Response(packed).arrayBuffer());
  return { data, width: w, height: h, cs: gray ? '/DeviceGray' : '/DeviceRGB', bpc: 8, filter: '/FlateDecode' };
}

// ── PNG directo ──────────────────────────────────────
// Los datos IDAT de un PNG ya son "Flate + predictor PNG", que es justo lo que entiende
// /FlateDecode con /Predictor 15: se copian tal cual. Sirve para PNG sin entrelazado ni
// transparencia (gris, RGB de 8 bits o paleta). Si no se puede, devuelve null.

function pngDirect(b) {
  if (b.length < 45) return null;
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  if (dv.getUint32(0) !== 0x89504E47 || dv.getUint32(4) !== 0x0D0A1A0A) return null;

  let pos = 8, ihdr = null, plte = null;
  const idat = [];
  while (pos + 12 <= b.length) {
    const len = dv.getUint32(pos);
    const type = String.fromCharCode(b[pos + 4], b[pos + 5], b[pos + 6], b[pos + 7]);
    const start = pos + 8, end = start + len;
    if (end + 4 > b.length) return null;                     // archivo cortado
    if (type === 'IHDR') {
      ihdr = { w: dv.getUint32(start), h: dv.getUint32(start + 4), depth: b[start + 8], color: b[start + 9], interlace: b[start + 12] };
    } else if (type === 'PLTE') plte = b.subarray(start, end);
    else if (type === 'tRNS') return null;                   // transparencia → se decodifica sobre blanco
    else if (type === 'IDAT') idat.push(b.subarray(start, end));
    else if (type === 'IEND') break;
    pos = end + 4;
  }
  if (!ihdr || !idat.length || !ihdr.w || !ihdr.h || ihdr.interlace) return null;

  let cs, colors;
  if (ihdr.color === 0 && ihdr.depth <= 8) { cs = '/DeviceGray'; colors = 1; }
  else if (ihdr.color === 2 && ihdr.depth === 8) { cs = '/DeviceRGB'; colors = 3; }
  else if (ihdr.color === 3 && plte && plte.length >= 3) {
    const n = Math.min(256, Math.floor(plte.length / 3));
    let hex = '';
    for (let i = 0; i < n * 3; i++) hex += plte[i].toString(16).padStart(2, '0');
    cs = `[/Indexed /DeviceRGB ${n - 1} <${hex}>]`;
    colors = 1;
  } else return null;                                        // con canal alfa o de 16 bits

  const data = new Uint8Array(idat.reduce((n, c) => n + c.length, 0));
  let o = 0;
  for (const c of idat) { data.set(c, o); o += c.length; }
  return { data, width: ihdr.w, height: ihdr.h, cs, bpc: ihdr.depth, filter: '/FlateDecode',
           parms: `<< /Predictor 15 /Colors ${colors} /BitsPerComponent ${ihdr.depth} /Columns ${ihdr.w} >>` };
}

// ── JPEG header parser ───────────────────────────────
// Devuelve {width, height, components} si el JPG se puede incrustar directo
// (baseline/progresivo, 8 bits, gris o RGB). Si no, null → se reconvierte.

function jpegInfo(b) {
  if (b.length < 4 || b[0] !== 0xFF || b[1] !== 0xD8) return null;
  let i = 2;
  while (i + 9 < b.length) {
    if (b[i] !== 0xFF) return null;               // estructura inesperada
    const m = b[i + 1];
    if (m === 0xFF) { i++; continue; }            // bytes de relleno
    if (m === 0x01 || (m >= 0xD0 && m <= 0xD7)) { i += 2; continue; }
    if (m === 0xDA || m === 0xD9) return null;    // llegó a los datos sin encontrar SOF
    const len = (b[i + 2] << 8) | b[i + 3];
    if (m === 0xC0 || m === 0xC1 || m === 0xC2) { // SOF baseline / extendido / progresivo
      const precision = b[i + 4];
      const height = (b[i + 5] << 8) | b[i + 6];
      const width = (b[i + 7] << 8) | b[i + 8];
      const components = b[i + 9];
      if (precision !== 8 || !width || !height) return null;
      if (components !== 1 && components !== 3) return null; // CMYK → reconvertir
      return { width, height, components };
    }
    if (m >= 0xC3 && m <= 0xCF && m !== 0xC4 && m !== 0xC8 && m !== 0xCC) return null; // lossless/aritmético
    i += 2 + len;
  }
  return null;
}

// ── PDF writer ───────────────────────────────────────
// Objetos: 1 catálogo · 2 árbol de páginas · 3 metadatos · luego 3 por página
// (página, imagen, contenido).

function makePdf(pages, title) {
  const enc = new TextEncoder();
  const chunks = [];
  const offsets = [];
  let pos = 0;

  const push = (x) => {
    const u = typeof x === 'string' ? enc.encode(x) : x;
    chunks.push(u);
    pos += u.length;
  };
  const obj = (num, body) => {
    offsets[num] = pos;
    push(`${num} 0 obj\n${body}\nendobj\n`);
  };
  const pageObj = (i) => 4 + i * 3;

  push('%PDF-1.4\n');
  push(new Uint8Array([0x25, 0xE2, 0xE3, 0xCF, 0xD3, 0x0A])); // marca binaria

  obj(1, '<< /Type /Catalog /Pages 2 0 R /ViewerPreferences << /Direction /R2L >> >>');
  obj(2, `<< /Type /Pages /Kids [${pages.map((_, i) => `${pageObj(i)} 0 R`).join(' ')}] /Count ${pages.length} >>`);
  obj(3, `<< /Title ${pdfText(title || 'Manga')} /Producer (Manga Reader) /CreationDate (D:${pdfDate()}) >>`);

  pages.forEach((p, i) => {
    const scale = Math.min(1, PDF_MAX_SIDE / Math.max(p.width, p.height));
    const w = round2(p.width * scale);
    const h = round2(p.height * scale);
    const pn = pageObj(i), im = pn + 1, ct = pn + 2;

    obj(pn, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] ` +
            `/Resources << /XObject << /Im0 ${im} 0 R >> >> /Contents ${ct} 0 R >>`);

    // `gray` es la forma vieja de indicar el espacio de color (solo JPG)
    const cs = p.cs || (p.gray ? '/DeviceGray' : '/DeviceRGB');
    offsets[im] = pos;
    push(`${im} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${p.width} /Height ${p.height} ` +
         `/ColorSpace ${cs} /BitsPerComponent ${p.bpc || 8} /Filter ${p.filter || '/DCTDecode'}` +
         (p.parms ? ` /DecodeParms ${p.parms}` : '') + ` /Length ${p.data.length} >>\nstream\n`);
    push(p.data);
    push('\nendstream\nendobj\n');

    const draw = `q ${w} 0 0 ${h} 0 0 cm /Im0 Do Q`;
    obj(ct, `<< /Length ${draw.length} >>\nstream\n${draw}\nendstream`);
  });

  const size = 4 + pages.length * 3;
  const xrefPos = pos;
  let xref = `xref\n0 ${size}\n0000000000 65535 f \n`;
  for (let k = 1; k < size; k++) xref += String(offsets[k]).padStart(10, '0') + ' 00000 n \n';
  push(xref);
  push(`trailer\n<< /Size ${size} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`);

  return new Blob(chunks, { type: 'application/pdf' });
}

// Texto PDF en UTF-16BE (soporta acentos, ñ, japonés, etc.)
function pdfText(s) {
  let hex = 'FEFF';
  for (let i = 0; i < s.length; i++) hex += s.charCodeAt(i).toString(16).padStart(4, '0');
  return `<${hex.toUpperCase()}>`;
}

function pdfDate() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

function round2(n) { return Math.round(n * 100) / 100; }

// ── CBZ ──────────────────────────────────────────────

// Tipo real del archivo según sus primeros bytes (la URL puede mentir)
function sniffExt(b) {
  if (b[0] === 0xFF && b[1] === 0xD8) return 'jpg';
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4E && b[3] === 0x47) return 'png';
  if (b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46) return 'gif';
  if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45) return 'webp';
  if (b[4] === 0x66 && b[5] === 0x74 && b[6] === 0x79 && b[7] === 0x70) return 'avif';
  if (esSvg(b)) return 'svg';
  return 'jpg';
}

// ¿Es un SVG? Los lectores que dibujan las páginas de fondo a veces las sirven así (Issuu)
function esSvg(b) {
  const t = new TextDecoder().decode(b.subarray(0, 1024)).replace(/^﻿/, '').trimStart();
  return /^<svg[\s>]/i.test(t) || /^<!DOCTYPE svg/i.test(t) || (/^<\?xml/i.test(t) && /<svg[\s>]/i.test(t));
}

// (2.11.6) Qué imagen es, por sus primeros bytes, o '' si no es una imagen (una página de error HTML, un
// texto). A diferencia de sniffExt, no supone JPG: lo que no se reconoce no es una imagen.
function tipoDeImagen(b) {
  if (!b || b.length < 4) return '';
  if (b[0] === 0xFF && b[1] === 0xD8 && b[2] === 0xFF) return 'jpg';
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4E && b[3] === 0x47) return 'png';
  if (b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x38) return 'gif';
  if (b.length >= 12 && b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return 'webp';
  // (ftyp con la marca de una imagen: AVIF o HEIC; un video MP4 también empieza con ftyp)
  if (b.length >= 12 && b[4] === 0x66 && b[5] === 0x74 && b[6] === 0x79 && b[7] === 0x70 &&
      /^(?:avif|avis|heic|heix|hevc|mif1|msf1)$/.test(String.fromCharCode(b[8], b[9], b[10], b[11]))) return 'avif';
  if (b[0] === 0x42 && b[1] === 0x4D) return 'bmp';
  if ((b[0] === 0x49 && b[1] === 0x49 && b[2] === 0x2A && b[3] === 0) || (b[0] === 0x4D && b[1] === 0x4D && b[2] === 0 && b[3] === 0x2A)) return 'tif';
  if ((b[0] === 0xFF && b[1] === 0x0A) || (b.length >= 12 && b[4] === 0x4A && b[5] === 0x58 && b[6] === 0x4C && b[7] === 0x20)) return 'jxl';
  if (esSvg(b)) return 'svg';
  return '';
}

// (2.11.6) ¿La imagen llegó cortada? Solo se mira donde el formato dice dónde termina: un JPEG termina
// con FFD9 (se busca en el último KB: algunos traen relleno después; una miniatura EXIF tiene el suyo al
// principio, por eso no se busca en todo el archivo), un PNG con su IEND, y un WebP mide lo que dice su
// cabecera RIFF. Los demás formatos no se miran.
function imagenCortada(b) {
  const tipo = tipoDeImagen(b);
  const cola = (n) => b.subarray(Math.max(0, b.length - n));
  if (tipo === 'jpg') {
    const c = cola(1024);
    for (let i = c.length - 2; i >= 0; i--) if (c[i] === 0xFF && c[i + 1] === 0xD9) return false;
    return true;
  }
  if (tipo === 'png') {
    const c = cola(1024);
    for (let i = c.length - 4; i >= 0; i--) if (c[i] === 0x49 && c[i + 1] === 0x45 && c[i + 2] === 0x4E && c[i + 3] === 0x44) return false;
    return true;
  }
  if (tipo === 'webp') return (b[4] | (b[5] << 8) | (b[6] << 16) | (b[7] << 24)) >>> 0 > b.length - 8;
  return false;
}

// Mismo contenido (para saber si una imagen que volvió a llegar cortada es la misma de antes)
const iguales = (a, b) => a.length === b.length && crc32(a) === crc32(b);

// (2.11.6) Vuelve a leer un ZIP (el CBZ recién armado, o cualquiera) y dice si cierra: el índice del final,
// cada entrada en su lugar, con su nombre y su CRC, y las páginas que trae (las entradas con nombre de
// imagen, que tienen que empezar como una imagen). Con topes: lo descomprimido no puede pasar de 4 GB en
// total ni de 200 MB por entrada, ni ser más de 200 veces lo comprimido. Devuelve { paginas, error }.
async function verificarZip(b) {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  let fin = -1;
  for (let i = b.length - 22; i >= Math.max(0, b.length - 65557); i--) if (dv.getUint32(i, true) === 0x06054b50) { fin = i; break; }
  if (fin < 0) return { paginas: 0, error: 'el ZIP no tiene su índice al final' };
  const cuantas = dv.getUint16(fin + 10, true), tamIndice = dv.getUint32(fin + 12, true), inicio = dv.getUint32(fin + 16, true);
  if (inicio + tamIndice > fin) return { paginas: 0, error: 'el índice del ZIP no está donde dice' };
  const dec = new TextDecoder();
  // Primero el índice entero, con los topes: nada se lee ni se descomprime si el ZIP promete demasiado
  const entradas = [];
  let p = inicio, total = 0;
  for (let k = 0; k < cuantas; k++) {
    if (p + 46 > fin || dv.getUint32(p, true) !== 0x02014b50) return { paginas: 0, error: `el índice del ZIP se corta en la entrada ${k + 1}` };
    const e = { metodo: dv.getUint16(p + 10, true), crc: dv.getUint32(p + 16, true), comp: dv.getUint32(p + 20, true), tam: dv.getUint32(p + 24, true), local: dv.getUint32(p + 42, true) };
    const largoNombre = dv.getUint16(p + 28, true), extra = dv.getUint16(p + 30, true), coment = dv.getUint16(p + 32, true);
    e.nombre = dec.decode(b.subarray(p + 46, p + 46 + largoNombre));
    p += 46 + largoNombre + extra + coment;
    total += e.tam;
    if (e.tam > ZIP_TOPE_ENTRADA) return { paginas: 0, error: `la entrada ${e.nombre} ocuparía más de 200 MB` };
    if (total > ZIP_TOPE_TOTAL) return { paginas: 0, error: 'lo descomprimido pasaría de 4 GB' };
    if (e.tam >= ZIP_RELACION_DESDE && e.tam > e.comp * ZIP_TOPE_RELACION) return { paginas: 0, error: `la entrada ${e.nombre} se inflaría más de 200 veces` };
    entradas.push(e);
  }
  let paginas = 0;
  for (const { metodo, crc, comp, tam, local, nombre } of entradas) {
    if (local + 30 > b.length || dv.getUint32(local, true) !== 0x04034b50) return { paginas, error: `la entrada ${nombre} no está donde dice el índice` };
    const largoLocal = dv.getUint16(local + 26, true), extraLocal = dv.getUint16(local + 28, true);
    if (dec.decode(b.subarray(local + 30, local + 30 + largoLocal)) !== nombre) return { paginas, error: `la entrada ${nombre} tiene otro nombre en su cabecera` };
    const desde = local + 30 + largoLocal + extraLocal;
    if (desde + comp > b.length) return { paginas, error: `la entrada ${nombre} está cortada` };
    let datos = b.subarray(desde, desde + comp);
    if (metodo === 8) {
      if (typeof DecompressionStream === 'undefined') return { paginas, error: `no sé leer la entrada ${nombre}` };
      try {
        datos = new Uint8Array(await new Response(new Blob([datos]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
      } catch { return { paginas, error: `la entrada ${nombre} no se puede descomprimir` }; }
    } else if (metodo !== 0) return { paginas, error: `la entrada ${nombre} está comprimida de una forma que no sé leer` };
    if (datos.length !== tam) return { paginas, error: `la entrada ${nombre} no mide lo que dice` };
    if (crc32(datos) !== crc) return { paginas, error: `la entrada ${nombre} está dañada (su CRC no da)` };
    if (/\.(?:jpe?g|png|gif|webp|avif|bmp|tiff?|jxl|svg)$/i.test(nombre)) {
      if (!tipoDeImagen(datos)) return { paginas, error: `la entrada ${nombre} no es una imagen` };
      paginas++;
    }
  }
  return { paginas, error: '' };
}

// (2.11.6) Vuelve a leer un PDF armado por makePdf: el índice (cada fila lleva a su objeto), el árbol de
// páginas (/Count) y cuántas páginas hay de verdad. Devuelve { paginas, error }.
function verificarPdf(b) {
  const texto = new TextDecoder('latin1').decode(b);
  const sx = texto.match(/startxref\s+(\d+)\s+%%EOF\s*$/);
  if (!sx) return { paginas: 0, error: 'el PDF no tiene su final' };
  const xref = +sx[1];
  const tabla = texto.slice(xref).match(/^xref\s+0\s+(\d+)\s+([\s\S]*?)trailer/);
  if (!tabla) return { paginas: 0, error: 'el índice del PDF no está donde dice' };
  const filas = tabla[2].match(/\d{10} \d{5} [nf]/g) || [];
  if (filas.length !== +tabla[1]) return { paginas: 0, error: 'al índice del PDF le faltan filas' };
  for (let k = 1; k < filas.length; k++) {
    if (filas[k].endsWith('f')) continue;
    const donde = parseInt(filas[k], 10);
    if (!texto.startsWith(`${k} 0 obj`, donde)) return { paginas: 0, error: `el objeto ${k} del PDF no está donde dice el índice` };
  }
  const cuenta = texto.match(/\/Type \/Pages \/Kids \[[^\]]*\] \/Count (\d+)/);
  const paginas = (texto.match(/\/Type \/Page /g) || []).length;
  if (!cuenta || +cuenta[1] !== paginas) return { paginas, error: 'el PDF no dice bien cuántas páginas tiene' };
  return { paginas, error: '' };
}

// Una página SVG no entra tal cual en un PDF ni en un CBZ. Si adentro trae una sola imagen
// (un escaneo envuelto en SVG, como las páginas de Issuu), se usa esa sin recodificar: embebida
// como data:, o bajándola si viene por dirección (`origen`: la dirección del SVG, para las relativas). Si no,
// se dibuja en un canvas y queda como JPG: eso necesita un documento (el offscreen de la extensión
// o la ventana del armador del programa). Un SVG que se dibuja no baja las imágenes de afuera:
// con alguna así, el dibujo saldría en blanco, y la página cuenta como que no se pudo leer.
// Devuelve { data, ext }.
// El tamaño con que se dibuja una página SVG (`w`, `h`: el que le da el navegador). Si el <svg> no
// dice su ancho en números (no lo dice, o lo dice en %, como el "100%" de las de Issuu), el
// navegador le inventa uno (300 × 150 con la forma del viewBox: uno de 200 × 300 quedaba en
// 100 × 150) y vale el de su viewBox. Hasta la 2.11.4 "100%" pasaba por un ancho en números (el
// "1" del principio) y la página dibujada salía achicada.
function medidaDeSvg(texto, w, h) {
  const VB = /viewBox\s*=\s*["']\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/i;
  const raiz = (texto.match(/<svg\b[^>]*>/i) || [''])[0];
  const vb = raiz.match(VB) || texto.match(VB);
  const ancho = raiz.match(/\swidth\s*=\s*["']?\s*([\d.]+)\s*(%?)/i);
  const enNumeros = !!ancho && !ancho[2];
  if (vb && (!enNumeros || !w || !h)) return { w: Math.round(+vb[1]), h: Math.round(+vb[2]) };
  return { w, h };
}

// (2.11.8) `freno` y `ritmo`: los del armado. La imagen que el SVG trae por dirección se pide con ese freno (no uno
// propio): si el sitio ya pidió esperar, espera; si se lo pide a ella, frena a las demás.
async function desdeSvg(bytes, origen, { freno = null, ritmo } = {}) {
  const texto = new TextDecoder().decode(bytes);
  const imagenes = texto.match(/<image\b[^>]*>/gi) || [];
  const hrefDe = (tag) => ((tag.match(/(?:xlink:)?href\s*=\s*(["'])([\s\S]*?)\1/i) || [])[2] || '').trim();
  const deAfuera = imagenes.map(hrefDe).filter(h => h && !/^data:/i.test(h));
  // ¿Hay algo más dibujado que la imagen (texto, trazos, un recorte)? Entonces la página es el
  // dibujo entero y no alcanza con el escaneo de adentro. Un rectángulo transparente (el link que
  // Issuu pone encima) no cuenta.
  const rectVisible = (texto.match(/<rect\b[^>]*>/gi) || []).some(r => !/fill\s*=\s*["']\s*(?:transparent|none)\s*["']/i.test(r) && !/fill-opacity\s*=\s*["']\s*0\s*["']/i.test(r));
  const masDibujo = rectVisible || /<(?:text|path|polygon|polyline|circle|ellipse|line|use|foreignObject|clipPath|mask|pattern)\b/i.test(texto);
  const sePuedeDibujar = typeof document !== 'undefined' && typeof Image !== 'undefined';
  if (imagenes.length === 1 && !(masDibujo && sePuedeDibujar && !deAfuera.length)) {
    const m = imagenes[0].match(/(?:xlink:)?href\s*=\s*["']data:image\/(?:jpeg|jpg|png|webp|gif)((?:;[^;,"']+)*);base64,([^"']+)["']/i);
    if (m) {
      // (el base64 puede venir cortado en renglones, también escritos como entidades: &#10;)
      const bin = atob(m[2].replace(/&#(?:x[0-9a-f]+|\d+);|\s+/gi, ''));
      const data = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) data[i] = bin.charCodeAt(i);
      const ext = sniffExt(data);
      if (ext !== 'svg') return { data, ext };
    } else if (deAfuera.length === 1) {
      let dir = '';
      try { dir = new URL(deAfuera[0].replace(/&amp;/g, '&'), origen || undefined).href; } catch {}
      if (/^https?:/i.test(dir)) {
        const data = await fetchRetry(dir, { freno, ritmo });
        const ext = sniffExt(data);
        if (ext !== 'svg') return { data, ext };
      }
    }
  }
  if (deAfuera.length) throw new Error('página SVG con imágenes de afuera: no se puede convertir');
  if (typeof document === 'undefined' || typeof Image === 'undefined') throw new Error('página SVG que no se puede convertir');
  const url = URL.createObjectURL(new Blob([bytes], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const { w, h } = medidaDeSvg(texto, img.naturalWidth, img.naturalHeight);
    if (!w || !h) throw new Error('página SVG sin tamaño');
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    const jpg = await new Promise((res, rej) => canvas.toBlob(b => (b ? res(b) : rej(new Error('no se pudo dibujar la página SVG'))), 'image/jpeg', 0.92));
    return { data: new Uint8Array(await jpg.arrayBuffer()), ext: 'jpg' };
  } finally {
    URL.revokeObjectURL(url);
  }
}

// Metadatos que leen los lectores de cómics (serie, número, sentido de lectura)
function comicInfo(meta, pageCount) {
  const x = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const tag = (name, v) => (v === undefined || v === null || v === '' ? '' : `  <${name}>${x(v)}</${name}>\n`);
  return '<?xml version="1.0" encoding="utf-8"?>\n<ComicInfo>\n' +
    tag('Title', meta.title) + tag('Series', meta.series) + tag('Number', meta.number) +
    tag('StoryArc', meta.arc) + tag('PageCount', pageCount) + tag('Web', meta.web) +
    '  <Manga>YesAndRightToLeft</Manga>\n</ComicInfo>\n';
}

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(b) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < b.length; i++) c = CRC_TABLE[(c ^ b[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}

// ZIP sin compresión (las imágenes ya vienen comprimidas), nombres en UTF-8
function makeZip(files) {
  const enc = new TextEncoder();
  const chunks = [], central = [];
  let pos = 0;
  const d = new Date();
  const time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
  const date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();

  for (const f of files) {
    const name = enc.encode(f.name);
    const crc = crc32(f.data);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true); local.setUint16(4, 20, true); local.setUint16(6, 0x0800, true);
    local.setUint16(8, 0, true); local.setUint16(10, time, true); local.setUint16(12, date, true);
    local.setUint32(14, crc, true); local.setUint32(18, f.data.length, true); local.setUint32(22, f.data.length, true);
    local.setUint16(26, name.length, true); local.setUint16(28, 0, true);

    const cen = new DataView(new ArrayBuffer(46));
    cen.setUint32(0, 0x02014b50, true); cen.setUint16(4, 20, true); cen.setUint16(6, 20, true); cen.setUint16(8, 0x0800, true);
    cen.setUint16(10, 0, true); cen.setUint16(12, time, true); cen.setUint16(14, date, true);
    cen.setUint32(16, crc, true); cen.setUint32(20, f.data.length, true); cen.setUint32(24, f.data.length, true);
    cen.setUint16(28, name.length, true); cen.setUint32(42, pos, true);
    central.push(new Uint8Array(cen.buffer), name);

    chunks.push(new Uint8Array(local.buffer), name, f.data);
    pos += 30 + name.length + f.data.length;
  }

  const cenSize = central.reduce((n, c) => n + c.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
  end.setUint32(12, cenSize, true); end.setUint32(16, pos, true);
  return new Blob([...chunks, ...central, new Uint8Array(end.buffer)], { type: 'application/vnd.comicbook+zip' });
}

// Para tests en Node (no afecta a la extensión)
if (typeof module !== 'undefined') {
  module.exports = { jpegInfo, pngDirect, flateImage, makePdf, pdfText, makeZip, comicInfo, sniffExt, crc32, fetchRetry, loadAll, build, esSvg, desdeSvg, medidaDeSvg,
    tipoDeImagen, imagenCortada, verificarZip, verificarPdf, traer, ZIP_TOPE_TOTAL, ZIP_TOPE_ENTRADA, ZIP_TOPE_RELACION,
    frenoEntrePedidos, anotarFreno, podarFreno, frenoHasta, FRENO_TOPE, NO_SE_PIDIO };
}
