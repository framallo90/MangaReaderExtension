// Ajustes compartidos (ajustes.js, desde la 2.11): el ritmo de un lote y la espera cuando el
// sitio responde 429, y la bajada de una página con esas esperas (offscreen.js).
// Uso: node tests/test_ajustes.js "<carpeta de la versión>/manga-reader-ext"
const path = require('path');
const { probador } = require('./extraer');
const dir = path.resolve(process.argv[2]);
const A = require(path.join(dir, 'ajustes.js'));
const { eq, fin } = probador();

(async () => {
  // ── Ritmo ──
  eq('ritmo: sin nada guardado, el de siempre', JSON.stringify(A.normalizarRitmo(undefined)), '{"pausa":1.5,"descansoCada":0,"descansoSeg":30,"concurrencia":6,"espera429":60}');
  eq('  lo que se pasa de los límites queda en el límite (pausa 0–10, concurrencia 2–8)',
    JSON.stringify(A.normalizarRitmo({ pausa: 99, descansoCada: -3, descansoSeg: 0, concurrencia: 40 })), '{"pausa":10,"descansoCada":0,"descansoSeg":1,"concurrencia":8,"espera429":60}');
  eq('  la pausa puede ser 0 y admite coma decimal; la concurrencia mínima es 2', JSON.stringify(A.normalizarRitmo({ pausa: '0', concurrencia: 1 })).slice(0, 12) + ' · ' + A.normalizarRitmo({ pausa: '2,5' }).pausa + ' · ' + A.normalizarRitmo({ concurrencia: 1 }).concurrencia, '{"pausa":0," · 2.5 · 2');
  eq('  lo que no es un número no rompe: vale el de siempre', JSON.stringify(A.normalizarRitmo({ pausa: 'mucho', concurrencia: null, descansoCada: 'x' })), JSON.stringify(A.RITMO_DEFECTO));
  const antes = (r) => [0, 1, 2, 3, 4, 5, 6].map(i => A.pausaAntes(i, r)).join(',');
  eq('pausa entre capítulos: el primero sale enseguida y después va la pausa', antes({ pausa: 1.5 }), '0,1500,1500,1500,1500,1500,1500');
  eq('  con descanso cada 3 capítulos de 20 s, se suma después del 3º y del 6º', antes({ pausa: 1, descansoCada: 3, descansoSeg: 20 }), '0,1000,1000,21000,1000,1000,21000');
  eq('  con pausa 0 y sin descanso no se espera nada', antes({ pausa: 0 }), '0,0,0,0,0,0,0');

  // ── Espera ante un 429 o un 503 ──
  eq('el sitio dice cuánto esperar (Retry-After en segundos): se espera eso', [A.esperaReintento(0, '1'), A.esperaReintento(2, '7')].join(','), '1000,7000');
  eq('  o hasta una fecha', A.esperaReintento(0, 'Mon, 23 Nov 2026 12:00:05 GMT', Date.parse('Mon, 23 Nov 2026 12:00:00 GMT')), 5000);
  eq('  si no dice nada: 2, 4 y 8 segundos', [0, 1, 2].map(i => A.esperaReintento(i, '')).join(','), '2000,4000,8000');
  // (2.11.6) Lo que pide el sitio para una imagen se respeta hasta 2 minutos por espera (hasta la 2.11.5, uno)
  eq('  y nunca más de dos minutos, aunque pida una hora; 90 s se esperan enteros (2.11.6)', [A.esperaReintento(0, '3600'), A.esperaReintento(0, '90')].join(','), '120000,90000');
  eq('  un Retry-After que no se entiende vale como si no estuviera', A.esperaReintento(1, 'pronto'), 4000);
  // (2.11.7) El estado de la respuesta: un 429 que no dice cuánto esperar es un minuto, no 2, 4 y 8 s (con un
  // 429, un sitio que acaba de pedir calma recibía 4 pedidos en 14 s por imagen). Solo la función: no espera nada.
  const AHORA_429 = Date.parse('Mon, 08 Dec 2026 12:00:00 GMT');
  const conTope = (espera429) => { const antes = A.RITMO_DEFECTO.espera429; A.RITMO_DEFECTO.espera429 = espera429;
    try { return A.esperaReintento(0, '', AHORA_429, 429); } finally { A.RITMO_DEFECTO.espera429 = antes; } };
  eq('429 sin Retry-After: un minuto en cada uno de los tres reintentos (no crece), y con el tope de 2 minutos: si el minuto fuera de 10, quedan 2 (2.11.7)',
    `${[0, 1, 2].map(i => A.esperaReintento(i, '', AHORA_429, 429)).join(',')} · tope: ${conTope(600)}`, '60000,60000,60000 · tope: 120000');
  eq('  503 sin Retry-After: 2, 4 y 8 segundos, como siempre', [0, 1, 2].map(i => A.esperaReintento(i, '', AHORA_429, 503)).join(','), '2000,4000,8000');
  eq('  429 con Retry-After: 30 → 30 s, lo que dice', A.esperaReintento(0, '30', AHORA_429, 429), 30000);
  eq('  429 con un Retry-After que no se entiende → el minuto, como si no estuviera', A.esperaReintento(1, 'pronto', AHORA_429, 429), 60000);
  // (2.11.8) La espera de un 429 sin cabecera sale del ritmo de las opciones (ritmo.espera429), como la del lote
  const conRitmo = (ritmo, ra = '') => A.esperaReintento(0, ra, AHORA_429, 429, ritmo);
  eq('429 sin Retry-After con un ritmo de 5 s: 5000, y el tope de 2 minutos se sigue respetando (un ritmo de 600 da 120000); sin ritmo, 60000 (2.11.8)',
    `${conRitmo({ espera429: 5 })} · ${conRitmo({ espera429: 600 })} · ${conRitmo(undefined)}`, '5000 · 120000 · 60000');
  eq('  con 0, el piso de 250 ms (se reintenta enseguida); con Retry-After, lo que dice el sitio aunque el ritmo diga otra cosa; el 503 no mira el ritmo',
    `${conRitmo({ espera429: 0 })} · ${conRitmo({ espera429: 5 }, '30')} · ${A.esperaReintento(1, '', AHORA_429, 503, { espera429: 5 })}`, '250 · 30000 · 4000');
  eq('reconoce el motivo "el sitio pidió esperar"', [A.pidioEsperar('No se pudo leer ninguna página (HTTP 429)'), A.pidioEsperar('HTTP 429: el sitio pidió esperar'), A.pidioEsperar('Sin páginas (encontré 0)')].join(','), 'true,true,false');
  // (2.11.1) Un 503 es el mismo pedido que un 429; un 500 o un 404 son otra cosa
  eq('  un 503 cuenta igual que un 429, en la página o en las imágenes; un 500 y un 404, no',
    ['HTTP 503: el sitio pidió esperar', 'No se pudo leer ninguna página (HTTP 503)', 'La página respondió HTTP 503', 'No se pudo leer ninguna página (HTTP 500)', 'La página respondió HTTP 404'].map(A.pidioEsperar).join(','), 'true,true,true,false,false');
  const pedida = (...a) => (A.esperaPedida ? String(A.esperaPedida(...a)) : '(no está)');
  eq('lo que pidió el sitio en Retry-After, para quien decide por su cuenta cuánto esperar: segundos, o una fecha',
    [pedida('3'), pedida('0'), pedida('Mon, 23 Nov 2026 12:00:05 GMT', Date.parse('Mon, 23 Nov 2026 12:00:00 GMT'))].join(','), '3000,0,5000');
  eq('  con tope de un minuto, y null si no vino o no se entiende', [pedida('3600'), pedida(''), pedida(undefined), pedida('pronto'), pedida('-5')].join(','), '60000,null,null,null,null');
  // (2.11.2) Los cuatro casos de la página de un capítulo, y cuánto frena el lote con cada uno
  const VENCIDA = 'Mon, 23 Nov 2026 12:00:00 GMT', AHORA = Date.parse('Mon, 23 Nov 2026 12:00:30 GMT');
  eq('esperaPedida: "4" → 4 s · una fecha vencida → null · "300" → 60 s (el tope) · vacío → null',
    [pedida('4', AHORA), pedida(VENCIDA, AHORA), pedida('300', AHORA), pedida('', AHORA)].join(' · '), '4000 · null · 60000 · null');
  const delSitio = (...a) => (A.esperaDelSitio ? String(A.esperaDelSitio(...a)) : '(no está)');
  eq('lo que frena un lote: lo pedido, y si no dijo cuánto (o mandó una fecha vencida), un minuto',
    [delSitio('4', undefined, AHORA), delSitio(VENCIDA, undefined, AHORA), delSitio('300', undefined, AHORA), delSitio('', undefined, AHORA)].join(' · '), '4000 · 60000 · 60000 · 60000');
  eq('  basura en la cabecera también es un minuto, no los 2, 4 u 8 s de una imagen', [delSitio('pronto'), delSitio('-5'), delSitio('4 segundos')].join(' · '), '60000 · 60000 · 60000');
  eq('  el minuto de cuando no dice nada es el de las opciones (ritmo.espera429); lo que pide el sitio no se toca',
    [delSitio('', { espera429: 30 }), delSitio('4', { espera429: 30 })].join(' · '), '30000 · 4000');

  // ── Adaptadores por sitio ──
  if (A.normalizarAdaptador) {
    eq('adaptador: lo escrito queda limpio, y "ignorar" se parte por comas o renglones',
      JSON.stringify(A.normalizarAdaptador({ contenedor: '  #visor ', imagenes: 'img.pagina', ignorar: '.aviso, .recomendados img\n.aviso', patron: ' https://s.com/leer/{n} ' })),
      '{"contenedor":"#visor","imagenes":"img.pagina","ignorar":[".aviso",".recomendados img"],"patron":"https://s.com/leer/{n}"}');
    eq('  una dirección de capítulos sin {n}, o que no es una dirección, no se guarda', [A.normalizarAdaptador({ patron: 'https://s.com/leer/5' }).patron, A.normalizarAdaptador({ patron: 'leer/{n}' }).patron].join('|'), '|');
    eq('  lo que no es un adaptador da uno vacío, y uno vacío se reconoce', `${JSON.stringify(A.normalizarAdaptador(null))} · ${A.adaptadorVacio({ contenedor: ' ' })} · ${A.adaptadorVacio({ ignorar: ['.x'] })}`,
      '{"contenedor":"","imagenes":"","ignorar":[],"patron":""} · true · false');
    // (2.11.3) "Las páginas están dibujadas de fondo": se anota solo si está tildado, y alcanza para guardar el adaptador
    eq('adaptador con páginas de fondo: se anota solo si está (un adaptador de antes queda igual), y solo eso alcanza para guardarlo',
      `${JSON.stringify(A.normalizarAdaptador({ contenedor: '#lector', fondos: true }))} · ${'fondos' in A.normalizarAdaptador({ contenedor: '#lector', fondos: 'si' })} · ${A.adaptadorVacio({ fondos: true })}`,
      '{"contenedor":"#lector","imagenes":"","ignorar":[],"patron":"","fondos":true} · false · false');
    eq('el sitio se puede escribir como venga: una dirección, con mayúsculas o suelto', ['https://Sitio.com/manga/x?y=1', 'sitio.com', ' WWW.Sitio.com/leer ', '', 'no es un sitio !'].map(A.hostDe).join(' | '), 'sitio.com | sitio.com | www.sitio.com |  | ');
    // (quién sabe si un selector es válido es el navegador: acá se lo simula con una regla simple)
    const probar = (s) => { if (/>>|\[$|^\)/.test(s)) throw new Error('inválido'); };
    eq('selectores que el navegador no entiende: se dicen cuáles son', A.selectoresInvalidos({ contenedor: '#visor >>', imagenes: 'img', ignorar: ['.a', 'div['] }, probar).join(' · '), '#visor >> · div[');
    eq('  y si están todos bien, ninguno', A.selectoresInvalidos({ contenedor: '#visor', ignorar: '.a, .b' }, probar).length, 0);
  }

  // ── Carpeta base de las descargas ──
  if (A.aplicarCarpeta) {
    const DATOS = { sitio: '127.0.0.1', serie: 'Sitio de prueba', anio: 2026 };
    eq('carpeta base: "Manga/{sitio}/{serie}" se arma con el sitio y la serie', A.aplicarCarpeta('Manga/{sitio}/{serie}', DATOS), 'Manga/127.0.0.1/Sitio de prueba');
    eq('  con {anio}, y con barras invertidas como separador', A.aplicarCarpeta('Leídos {anio}\\{serie}', DATOS), 'Leídos 2026/Sitio de prueba');
    eq('  un dato vacío no deja carpeta, y los caracteres que Windows no acepta se sacan del dato', A.aplicarCarpeta('Manga/{sitio}/{serie}', { serie: 'Re:Zero / ¿Qué?' }), 'Manga/Re Zero ¿Qué');
    eq('  la de siempre sigue siendo MangaReader', `${A.CARPETA_DEFECTO} · ${A.aplicarCarpeta('MangaReader', DATOS)} · ${A.validarCarpeta('MangaReader') === ''}`, 'MangaReader · MangaReader · true');
    const malas = ['../x', 'Manga/../../x', '/home/yo', 'C:\\Manga', '\\\\servidor\\x', './x', '', 'Manga/{autor}', 'Manga?'];
    eq('lo que intenta salir de Descargas o no se entiende se rechaza, diciendo por qué', malas.map(c => (A.validarCarpeta(c) ? 'no' : 'SÍ')).join(','), 'no,no,no,no,no,no,no,no,no');
    eq('  y si igual llega (una copia importada), al guardar vale la de siempre', malas.map(c => A.aplicarCarpeta(c, DATOS)).join(','), Array(9).fill('MangaReader').join(','));
    eq('  el motivo nombra lo que está mal', [A.validarCarpeta('../x'), A.validarCarpeta('C:\\Manga'), A.validarCarpeta('Manga/{autor}')].map(m => m.split(':')[0].slice(0, 34)).join(' | '),
      'No puede llevar ".." ni "." | Tiene que ser una carpeta adentro  | No conozco {autor}');
  }

  // ── Cuánto va a ocupar un lote ──
  if (A.estimarLote) {
    const reg = {
      'Serie A/Serie A 0001': { ts: 1, pages: 20, url: 'https://s.com/a/1', kb: 10000 },
      'Serie A/Serie A 0002': { ts: 1, pages: 20, url: 'https://s.com/a/2', kb: 14000 },
      'Serie B/Serie B 0001': { ts: 1, pages: 20, url: 'https://s.com/b/1', kb: 30000 },
      'Vieja/Vieja 0001': { ts: 1, pages: 20, url: 'https://s.com/v/1' },                    // guardado antes de la 2.11: no dice cuánto pesó
      'Otra/Otra 0001': { ts: 1, pages: 20, url: 'https://otro.com/o/1', kb: 90000 },
    };
    const ver = (e) => (e ? `${A.tamanoLegible(e.kb)} según ${e.de}` : 'sin estimación');
    eq('estimación de un lote: el promedio de lo ya guardado de ese sitio, por la cantidad', ver(A.estimarLote(reg, { sitio: 's.com' }, 10)), '176 MB según 3');
    eq('  si de esa serie ya hay dos o más, vale el promedio de la serie', ver(A.estimarLote(reg, { sitio: 's.com', serie: 'serie a' }, 10)), '117 MB según 2');
    eq('  sin nada guardado de ese sitio (o sin capítulos que bajar) no se estima', [A.estimarLote(reg, { sitio: 'nuevo.com' }, 10), A.estimarLote({}, { sitio: 's.com' }, 10), A.estimarLote(reg, { sitio: 's.com' }, 0)].map(ver).join(' | '),
      'sin estimación | sin estimación | sin estimación');
    eq('  a partir de 200 MB se avisa', `${A.estimarLote(reg, { sitio: 's.com' }, 10).kb >= A.AVISO_TAMANO_KB} · ${A.estimarLote(reg, { sitio: 's.com' }, 12).kb >= A.AVISO_TAMANO_KB}`, 'false · true');
    eq('tamaños legibles', [300, 2048, 150000, 3000000].map(A.tamanoLegible).join(' · '), '300 KB · 2,0 MB · 146 MB · 2,9 GB');
  }

  // ── ¿Hay una versión nueva? ──
  if (A.versionRemota) {
    eq('versiones: se comparan los números, no las letras', [['2.9.1', '2.10.0'], ['2.11.0', '2.11.0'], ['2.11.1', '2.11.0'], ['3.0', '2.99.9'], ['', '2.11.0']].map(([a, b]) => A.compararVersiones(a, b)).join(','), '-1,0,1,1,-1');
    // El README de este mismo repositorio: si la tabla cambia de forma, esta prueba lo dice
    const fs = require('fs');
    const readme = fs.readFileSync(path.join(__dirname, '..', 'README.md'), 'utf8');
    const fila = A.versionDelReadme(readme);
    const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8')).version;
    eq('la versión de la extensión se lee de la tabla del README del repositorio, con su carpeta',
      `${/^\d+\.\d+\.\d+$/.test(fila?.version || '')} · ${fs.existsSync(path.join(__dirname, '..', fila?.carpeta || 'x', 'manifest.json'))}`, 'true · true');
    eq('  un README sin esa tabla no rompe', String(A.versionDelReadme('# Otra cosa\n\nNada que ver.')), 'null');
    // internet simulada: qué responde cada dirección
    const red = (respuestas) => { const pedidos = []; return Object.assign(async (u) => { pedidos.push(u.replace(A.REPO_CRUDO, ''));
      const r = Object.entries(respuestas).find(([k]) => u.endsWith(k))?.[1]; return r == null ? { ok: false, status: 404 } : { ok: true, text: async () => r, json: async () => JSON.parse(r) }; }, { pedidos }); };
    const LEE = '| 🧩 **La extensión** | Se usa desde Chrome | 2.11.0 | `manga-reader-ext(ver 23-11-2026)/manga-reader-ext` |';
    let r = red({ 'README.md': LEE, 'manifest.json': '{"version":"2.12.3"}' });
    eq('versión en main: primero el README (dice cuál es la carpeta) y después el manifest de esa carpeta, que es el que manda',
      `${(await A.versionRemota(r)).version} · ${r.pedidos.join(' → ')}`, '2.12.3 · README.md → manga-reader-ext(ver%2023-11-2026)/manga-reader-ext/manifest.json');
    r = red({ 'README.md': LEE });
    eq('  si el manifest no se puede leer, vale lo que dice el README', (await A.versionRemota(r)).version, '2.11.0');
    eq('  y si no se puede leer nada (sin conexión, repositorio privado), no se sabe', String(await A.versionRemota(red({}))), 'null');
    eq('  con el manifest de esta versión no hay nada nuevo que avisar', A.compararVersiones(manifest, manifest) > 0, false);
  }

  // ── La bajada de una página (offscreen.js), con el sitio y el reloj simulados ──
  // respuestas: lo que contesta el sitio en cada pedido de esa página, en orden
  const off = require(path.join(dir, 'offscreen.js'));
  // Lo que devuelve el sitio simulado como página: un JPG mínimo (hasta la 2.11.5 bastaban 3 bytes cualquiera;
  // desde la 2.11.6 el armador no acepta como página lo que no es una imagen)
  const JPG_MIN = () => new Uint8Array([0xFF, 0xD8, 0xFF, 0xE0, 0, 2, 0xFF, 0xD9]).buffer;
  if (typeof off.fetchRetry === 'function') {
    const real = { fetch: globalThis.fetch, setTimeout: globalThis.setTimeout };
    const bajar = async (respuestas) => {
      const esperas = []; let pedidos = 0;
      // (el de 30 s justos es el límite de cada pedido: ese corre de verdad, y se cancela cuando llega la respuesta)
      globalThis.setTimeout = (f, ms) => { if (ms !== 30000) esperas.push(ms); return real.setTimeout(f, ms === 30000 ? ms : 0); };
      globalThis.fetch = async () => {
        const r = respuestas[Math.min(pedidos++, respuestas.length - 1)];
        return typeof r === 'number'
          ? { ok: false, status: r, headers: { get: () => null } }
          : r.status ? { ok: false, status: r.status, headers: { get: (h) => (/retry-after/i.test(h) ? r.retryAfter : null) } }
                     : { ok: true, status: 200, headers: { get: () => null }, arrayBuffer: async () => (r.cuerpo ? new TextEncoder().encode(r.cuerpo).buffer : JPG_MIN()) };
      };
      let fin;
      try { fin = (await off.fetchRetry('https://s.com/p.jpg')).length + ' bytes'; } catch (e) { fin = e.message; }
      Object.assign(globalThis, real);
      return `${fin} · ${pedidos} pedidos · esperas: ${esperas.join(',') || 'ninguna'}`;
    };
    eq('una página que responde 429 con Retry-After: 1 → espera lo que dice y sale', await bajar([{ status: 429, retryAfter: '1' }, {}]), '8 bytes · 2 pedidos · esperas: 1000');
    // (2.11.7) Hasta la 2.11.6, un 429 sin Retry-After esperaba 2, 4 y 8 segundos; desde la 2.11.7, un minuto.
    // (2.11.8) Y el segundo 429 sin cabecera seguido de la misma imagen la da por vencida, con el motivo, en vez de
    // esperar dos minutos más (en la 2.11.7: tres minutos, y "tres veces y a la cuarta sale" salía a la cuarta)
    const OTRA_VEZ = 'HTTP 429: el sitio volvió a pedir esperar, sin decir cuánto';
    eq('  429 sin Retry-After una vez y después sirve → un minuto y sale', await bajar([429, {}]), '8 bytes · 2 pedidos · esperas: 60000');
    eq('  429 sin Retry-After tres veces → un minuto, y al segundo 429 se da por vencida con el motivo: no llega a la cuarta (2.11.8)', await bajar([429, 429, 429, {}]), `${OTRA_VEZ} · 2 pedidos · esperas: 60000`);
    eq('  429 siempre → 2 pedidos y una espera de un minuto, y queda en falla con su motivo (2.11.8; antes, 4 pedidos y tres minutos)', await bajar([429]), `${OTRA_VEZ} · 2 pedidos · esperas: 60000`);
    eq('  429 con un Retry-After que no se entiende cuenta como sin cabecera: al segundo, se da por vencida (2.11.8)', await bajar([{ status: 429, retryAfter: 'pronto' }, { status: 429, retryAfter: 'pronto' }, {}]), `${OTRA_VEZ} · 2 pedidos · esperas: 60000`);
    eq('  429 con Retry-After tres veces y a la cuarta sale: el sitio dice cuánto, se respeta hasta 3 veces (2.11.8: el corte es solo sin cabecera)',
      await bajar([{ status: 429, retryAfter: '1' }, { status: 429, retryAfter: '1' }, { status: 429, retryAfter: '1' }, {}]), '8 bytes · 4 pedidos · esperas: 1000,1000,1000');
    eq('  un 429 sin cabecera y después uno con Retry-After: 2 → se espera lo que dice el segundo y sale (2.11.8)', await bajar([429, { status: 429, retryAfter: '2' }, {}]), '8 bytes · 3 pedidos · esperas: 60000,2000');
    eq('  503 sin Retry-After, tres veces → 2, 4 y 8 segundos, y a la cuarta sale (2.11.7: el 503 sigue como antes)', await bajar([503, 503, 503, {}]), '8 bytes · 4 pedidos · esperas: 2000,4000,8000');
    eq('  503 con Retry-After también se espera', await bajar([{ status: 503, retryAfter: '3' }, {}]), '8 bytes · 2 pedidos · esperas: 3000');
    // (2.11.6) La prueba del pedido: responde 503 tres veces y después sirve → a la cuarta sale, con las tres esperas
    eq('una imagen que responde 503 tres veces y después sirve: tres reintentos con lo que pide el sitio, y a la cuarta sale (2.11.6)',
      await bajar([{ status: 503, retryAfter: '1' }, { status: 503, retryAfter: '1' }, { status: 503, retryAfter: '1' }, {}]), '8 bytes · 4 pedidos · esperas: 1000,1000,1000');
    eq('  si pide 90 s, se esperan los 90 (hasta la 2.11.5 se cortaba en 60)', await bajar([{ status: 429, retryAfter: '90' }, {}]), '8 bytes · 2 pedidos · esperas: 90000');
    // (2.11.6) Una página de error que llega con 200: no es una imagen, se reintenta como un corte de red y queda en falla
    eq('una página de error que llega con 200 ("probá más tarde") no es una página: se reintenta y queda en falla (2.11.6)',
      await bajar([{ cuerpo: '<!DOCTYPE html><html><body>Probá más tarde</body></html>' }]), 'la respuesta no es una imagen · 3 pedidos · esperas: 700,1400');
    eq('  y si a la segunda llega la imagen, sale', await bajar([{ cuerpo: '<html>portal del WiFi</html>' }, {}]), '8 bytes · 2 pedidos · esperas: 700');
    eq('  un 404 no se reintenta', await bajar([404, {}]), 'HTTP 404 · 1 pedidos · esperas: ninguna');
    eq('  503 siempre → las 3 esperas y los 2 reintentos comunes: 6 pedidos, y queda en falla', await bajar([503]), 'HTTP 503 · 6 pedidos · esperas: 2000,4000,8000,700,1400');

    // (2.11.1) El capítulo entero: qué informa el armador cuando una página queda afuera porque el
    // sitio pidió esperar. `sitio` dice qué contesta cada página (por su número); lo demás sale bien.
    // `sitio(n, vez)`: lo que contesta la página n en su pedido número `vez` (desde 0): { status, retryAfter },
    // { bytes } (un cuerpo cualquiera con 200) o null (la página, bien). `conReloj`: los tiempos corren de verdad
    // (para medir el freno); si no, las esperas no tardan nada. `detalle(r)` cambia lo que se informa.
    const capitulo = async (cuantas, sitio, cortar, { conReloj = false, detalle = null } = {}) => {
      if (typeof off.loadAll !== 'function') return '(el armador no lo informa)';
      // (2.11.10) loadAll siembra el freno que pasa entre pedidos (frenoEntrePedidos): sin vaciarlo, el 429 de un
      // capítulo anterior de s.com dejaría su minuto puesto (Date.now es el de verdad) y el siguiente lo esperaría
      if (off.frenoEntrePedidos) off.frenoEntrePedidos.clear();
      let pedidos = 0;
      const porPagina = {}, horas = {};
      const avisar = console.warn;
      console.warn = () => {};                                                    // el armador anota cada página que omite
      globalThis.chrome = { runtime: { sendMessage: async () => {} } };          // el aviso de avance
      if (!conReloj) globalThis.setTimeout = (f, ms) => real.setTimeout(f, ms === 30000 ? ms : 0);
      globalThis.fetch = async (u) => {
        pedidos++;
        const n = +u.match(/(\d+)\.jpg$/)[1], vez = porPagina[n] = (porPagina[n] ?? -1) + 1;
        (horas[n] = horas[n] || []).push(Date.now());
        if (conReloj) await new Promise(r => real.setTimeout(r, typeof conReloj === 'function' ? conReloj(n, vez) : 50));   // lo que tarda el sitio en contestar
        const r = sitio(n, vez);
        if (r && r.status) return { ok: false, status: r.status, headers: { get: (h) => (/retry-after/i.test(h) ? r.retryAfter || null : null) } };
        return { ok: true, status: 200, headers: { get: () => null }, arrayBuffer: async () => (r && r.bytes ? Uint8Array.from(r.bytes).buffer : JPG_MIN()) };
      };
      let fin;
      try {
        // (2.11.8: las opciones de loadAll van en un objeto; hasta la 2.11.7, sueltas)
        const urls = Array.from({ length: cuantas }, (_, i) => `https://s.com/${i + 1}.jpg`);
        const r = await (off.loadAll.length >= 3 ? off.loadAll(urls, 'j', false, cortar) : off.loadAll(urls, { jobId: 'j', wantPdf: false, cortar }));
        fin = detalle ? detalle(r, { porPagina, horas })
          : `${r.pages.filter(Boolean).length} de ${cuantas} · faltó: ${r.failed.join(',') || 'ninguna'} · esperar: ${r.esperar ? `${r.esperar.status} (Retry-After: ${r.esperar.retryAfter || 'no vino'})` : 'no'}`;
      } catch (e) { fin = `${e.message} · esperar: ${e.esperar ? e.esperar.status : 'no'}`; }
      Object.assign(globalThis, real);
      delete globalThis.chrome;
      console.warn = avisar;
      return `${fin} · ${pedidos} pedidos`;
    };
    const la3 = (r) => (n) => (n === 3 ? r : null);
    // (la dirección de la imagen que agotó sus reintentos sale en el mensaje desde la 2.11.6: acá se la reemplaza por "<imagen>")
    const sinDireccion = (t) => t.replace(/ · https:\/\/s\.com\/\d+\.jpg/, ' · <imagen>');
    eq('la 3ª página de un capítulo responde 503 siempre: el armador dice que faltó porque el sitio pidió esperar, y cuánto pidió',
      await capitulo(6, la3({ status: 503, retryAfter: '2' })), '5 de 6 · faltó: 3 · esperar: 503 (Retry-After: 2) · 11 pedidos');
    eq('  si falta por otra cosa (404), no dice que haya que esperar', await capitulo(6, la3({ status: 404 })), '5 de 6 · faltó: 3 · esperar: no · 6 pedidos');
    eq('  todas responden 503: se piden todas, con sus esperas, y el error lleva el motivo', await capitulo(10, () => ({ status: 503 })), 'No se pudo leer ninguna página (HTTP 503) · esperar: 503 · 60 pedidos');
    eq('en un lote (soloEntero) la primera que queda afuera corta el capítulo: no se arma a medias y las que faltaban no se piden',
      sinDireccion(await capitulo(10, () => ({ status: 503 }), true)), 'HTTP 503: el sitio pidió esperar · <imagen> · esperar: 503 · 24 pedidos');
    eq('  una sola alcanza para cortarlo, y el motivo es el mismo que cuando lo responde la página del capítulo',
      sinDireccion(await capitulo(6, la3({ status: 429 }), true)).split(' · ').slice(0, 3).join(' · ') + ' · ' + A.pidioEsperar('HTTP 429: el sitio pidió esperar'), 'HTTP 429: el sitio pidió esperar · <imagen> · esperar: 429 · true');
    eq('  y un 404 no lo corta: en un lote también sale con lo que hay', await capitulo(6, la3({ status: 404 }), true), '5 de 6 · faltó: 3 · esperar: no · 6 pedidos');

    // ── (2.11.6) Lo nuevo del armador ──
    eq('el mensaje dice qué imagen agotó sus reintentos, no un genérico (en un lote, y en lo que informa al guardar de a uno)',
      `${(await capitulo(6, la3({ status: 429 }), true)).split(' · ').slice(0, 2).join(' · ')} | ${await capitulo(6, la3({ status: 503 }), false, { detalle: (r) => `esperar con: ${r.esperar && r.esperar.url}` })}`,
      'HTTP 429: el sitio pidió esperar · https://s.com/3.jpg | esperar con: https://s.com/3.jpg · 11 pedidos');
    // El freno del sitio vale para todas: la 3 recibe un 503 con "Retry-After: 0.4"; las que se piden después
    // (la 5 y la 6) esperan ese freno aunque a ellas no se lo hayan pedido. Corre con el reloj de verdad: el 503 llega
    // enseguida y las otras tardan 50 ms (las que ya estaban pedidas cuando llegó el 503 no se pueden frenar).
    eq('el freno del sitio vale para todo el capítulo: si una imagen recibe "esperá 0,4 s", las que todavía no se pidieron esperan eso (2.11.6)',
      await capitulo(6, (n, vez) => (n === 3 && vez === 0 ? { status: 503, retryAfter: '0.4' } : null), false, { conReloj: (n, vez) => (n === 3 && vez === 0 ? 0 : 50), detalle: (r, { horas }) => {
        const freno = horas[3][0];                                                  // cuando llegó el 503
        const tarde = [5, 6].map(n => horas[n][0] - freno >= 380 ? 'esperó' : `no esperó (${horas[n][0] - freno} ms)`);
        return `${r.pages.filter(Boolean).length} de 6 · la 5: ${tarde[0]} · la 6: ${tarde[1]} · la 3 se pidió ${horas[3].length} veces`;
      } }), '6 de 6 · la 5: esperó · la 6: esperó · la 3 se pidió 2 veces · 7 pedidos');
    // Imagen cortada: un JPG sin su final (FFD9)
    const CORTADA = [0xFF, 0xD8, 0xFF, 0xE0, 0, 4, 1, 2, 3, 4];
    const OTRA_CORTADA = [0xFF, 0xD8, 0xFF, 0xE0, 0, 4, 9, 9, 9, 9];
    const informe = (r, { horas }) => `${r.pages.filter(Boolean).length} de 6 · faltó: ${r.failed.join(',') || 'ninguna'} · cortadas en el sitio: ${(r.cortadas || []).join(',') || 'ninguna'} · pedidos de la 2: ${horas[2].length}, de la 4: ${horas[4].length}, de la 5: ${horas[5].length}`;
    eq('una imagen que llega cortada se vuelve a pedir: si llega entera, va (la 4); si llega igual de cortada, va anotada "cortada en el sitio" (la 2); si llega cortada y distinta cada vez, falta (la 5) (2.11.6)',
      await capitulo(6, (n, vez) => (n === 2 ? { bytes: CORTADA } : n === 4 && vez === 0 ? { bytes: CORTADA } : n === 5 ? { bytes: vez % 2 ? CORTADA : OTRA_CORTADA } : null), false, { detalle: informe }),
      '5 de 6 · faltó: 5 · cortadas en el sitio: 2 · pedidos de la 2: 2, de la 4: 2, de la 5: 3 · 10 pedidos');
    eq('  la página de error con 200 tampoco entra al capítulo: falta, en vez de ir como una página más',
      await capitulo(6, (n) => (n === 4 ? { bytes: [...new TextEncoder().encode('<!DOCTYPE html><title>Error</title>')] } : null), false, { detalle: (r) => `${r.pages.filter(Boolean).length} de 6 · faltó: ${r.failed.join(',') || 'ninguna'}` }),
      '5 de 6 · faltó: 4 · 8 pedidos');
  }
  fin();
})();
