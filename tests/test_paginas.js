// Lectores que muestran una página por vez (content.js, 2.11.6): el total que dice el lector, el molde de
// las direcciones, la carga a mano, la lista que trae la página, la verificación de una secuencia y cómo
// completarPaginas elige de dónde sacar lo que falta. Sobre una página simulada (sin navegador).
// Uso: node tests/test_paginas.js "<carpeta de la versión>/manga-reader-ext"
// (con una versión anterior a la 2.11.6 no hay nada que probar; FORZAR=1 la corre igual, para ver el rojo)
const fs = require('fs'), path = require('path'), vm = require('vm');
const { grab, line, probador } = require('./extraer');
const { eq, fin } = probador();
const dir = path.resolve(process.argv[2]);
const src = fs.readFileSync(path.join(dir, 'content.js'), 'utf8');
const tiene = /function completarPaginas\(/.test(src);
if (!tiene && !process.env.FORZAR) { console.log('(esta versión no trae los lectores de una página por vez: nada que probar)'); fin(); }

// ── Una página simulada ──
// el(tag, { id, clase, attrs, texto, hijos, opciones, elegida }): un elemento con lo que miran las funciones
function el(tag, o = {}) {
  const e = { tagName: tag.toUpperCase(), id: o.id || '', className: o.clase || '', attrs: { ...(o.attrs || {}) }, hijos: o.hijos || [], parentElement: null };
  for (const h of e.hijos) h.parentElement = e;
  e.title = e.attrs.title || '';
  e.name = e.attrs.name || '';
  e.type = e.attrs.type || '';
  e.getAttribute = (k) => (k in e.attrs ? e.attrs[k] : null);
  e.closest = () => null;
  e.texto = o.texto || '';
  Object.defineProperty(e, 'textContent', { get: () => e.texto + e.hijos.map(h => h.textContent).join('') });
  Object.defineProperty(e, 'children', { get: () => e.hijos });
  if (e.tagName === 'SELECT') {
    e.options = (o.opciones || []).map(t => ({ textContent: String(t) }));
    e.selectedIndex = o.elegida || 0;
    e.labels = [];
  }
  return e;
}
function documento(cuerpo, { url = 'https://s.com/leer/serie/5', titulo = 'Serie 5' } = {}) {
  const body = el('body', { hijos: cuerpo });
  const todos = [];
  const recorrer = (e) => { for (const h of e.hijos) { todos.push(h); recorrer(h); } };
  recorrer(body);
  // los selectores que usan estas funciones: nombres de etiqueta o [atributo], separados por comas
  const cumple = (e, sel) => sel.split(',').map(s => s.trim()).some(s => {
    const m = s.match(/^\[([\w-]+)\]$/);
    return m ? m[1] in e.attrs : e.tagName === s.toUpperCase();
  });
  return {
    title: titulo, baseURI: url, body, documentElement: body,
    querySelector: () => null,
    querySelectorAll: (sel) => todos.filter(e => cumple(e, sel)),
    createTreeWalker: () => { let i = -1; return { nextNode: () => todos[++i] || null }; },
    images: [],
  };
}

// Carga las funciones de la versión sobre esa página. `cambiar`: funciones que se reemplazan (para que
// completarPaginas no salga a la red ni toque un lector de verdad)
const FUNCIONES = ['urlDir', 'leerContador', 'totalDelLector', 'totalDelCapitulo', 'moldeDePaginas', 'urlDelMolde', 'numeroEnMolde',
  'secuenciaDelMolde', 'verificarSecuencia', 'extenderSecuencia', 'listaDeLaPagina', 'paginasAMano', 'completarPaginas', 'numeroDeImagen',
  'cleanSerie', 'chapterParam', 'detectChapter'];
const LINEAS = [/const OURS = /, /const MIN_SIDE = /, /const TOPE_PAGINAS = /, /const TOPE_HUECOS = /, /const PASO_LECTOR = /, /const IMAGEN_URL_RE = /, /let totalVisto = /];
function cargar(doc, cambiar = {}) {
  const u = new URL(doc.baseURI);
  const ctx = { URL, console, document: doc, NodeFilter: { SHOW_ELEMENT: 1 }, location: { href: u.href, origin: u.origin, pathname: u.pathname, search: u.search, hostname: u.hostname },
    sleep: () => Promise.resolve() };
  vm.createContext(ctx);
  const partes = [];
  for (const re of LINEAS) partes.push(re.test(src) ? line(src, re) : '');
  for (const n of FUNCIONES) {
    const re = new RegExp(`(async )?function ${n}\\(`);
    if (re.test(src)) partes.push(grab(src, re));
  }
  vm.runInContext(partes.join('\n'), ctx);
  Object.assign(ctx, cambiar);
  return ctx;
}
const llamar = (ctx, n, ...a) => (typeof ctx[n] === 'function' ? ctx[n](...a) : '(no está)');

(async () => {
  // ── 1. El total que dice el lector ──
  const contador = (cuerpo) => { const c = cargar(documento(cuerpo)); const r = llamar(c, 'leerContador'); return typeof r === 'string' ? r : `${r.total}${r.actual ? ` (va en la ${r.actual})` : ''}${r.select ? ' · desplegable' : ''}`; };
  eq('el total que dice el lector: "1 / 18" en un contador, "Página 3 de 18", "18 páginas", data-total, un aria-label y un desplegable de páginas',
    [contador([el('div', { clase: 'reader-page-counter', texto: '1 / 18' })]),
      contador([el('p', { texto: 'Página 3 de 18' })]),
      contador([el('span', { texto: '18 páginas' })]),
      contador([el('div', { attrs: { 'data-total': '24', 'data-current': '2' } })]),
      contador([el('button', { attrs: { 'aria-label': 'Página 2 de 12' } })]),
      contador([el('select', { id: 'pagina', opciones: Array.from({ length: 18 }, (_, i) => i + 1), elegida: 4 })])].join(' | '),
    '18 (va en la 1) | 18 (va en la 3) | 18 | 24 (va en la 2) | 12 (va en la 2) | 18 (va en la 5) · desplegable');
  eq('  lo que no es un contador no cuenta: una fecha "1/18", un "1 / 18" suelto sin nada que diga que es un contador, un desplegable de capítulos (1 a 300) y dos contadores que dicen totales distintos',
    [contador([el('span', { clase: 'post-date', texto: '1/18' })]),
      contador([el('span', { texto: '1 / 18' })]),
      contador([el('select', { id: 'capitulos', opciones: Array.from({ length: 300 }, (_, i) => i + 1) })]),
      contador([el('div', { clase: 'page-count', texto: '1 / 18' }), el('div', { clase: 'page-count', texto: '3 / 20' })])].join(' | '),
    '0 | 0 | 0 | 0');
  {
    // Un lector que corrige el total al terminar de cargar: vale el mayor, y se anota el cambio
    const caja = el('div', { clase: 'page-count', texto: '1 / 16' });
    const c = cargar(documento([caja]));
    const a = llamar(c, 'totalDelCapitulo');
    caja.texto = '1 / 18';
    const b = llamar(c, 'totalDelCapitulo');
    caja.texto = '1 / 16';
    const d = llamar(c, 'totalDelCapitulo');
    const ver = (r) => (typeof r === 'string' ? r : `${r.n}${r.cambio ? ` (cambió de ${r.cambio.de} a ${r.cambio.a})` : ''}`);
    eq('si el total cambia entre dos lecturas vale el mayor, y queda anotado de cuánto a cuánto (el último cambio)', `${ver(a)} → ${ver(b)} → ${ver(d)}`, '16 → 18 (cambió de 16 a 18) → 18 (cambió de 18 a 16)');
  }
  {
    const c = cargar(documento([el('div', { clase: 'page-count', texto: '1 / 18' })], { titulo: 'Serie Uno Capítulo 5 | Sitio' }));
    eq('detectChapter dice el total del capítulo, si el lector lo dice', JSON.stringify(llamar(c, 'detectChapter')), '{"serie":"Serie Uno","numero":5,"raw":"5","total":18}');
  }

  // ── 2. El molde de las direcciones y la secuencia ──
  const c0 = cargar(documento([]));
  const molde = (urls) => { const m = llamar(c0, 'moldeDePaginas', urls); return m && typeof m === 'object' ? `${m.pre}[${m.ancho ? '0'.repeat(m.ancho) : 'n'}]${m.post} desde ${m.n}` : String(m); };
  eq('el molde de dos páginas seguidas: el número en el nombre (con ceros), en la consulta (?p=) y después del # (#page=)',
    [molde(['https://s.com/i/c5/001.jpg', 'https://s.com/i/c5/002.jpg']), molde(['https://s.com/img.php?ch=5&p=7', 'https://s.com/img.php?ch=5&p=8']),
      molde(['https://s.com/leer/5#page=3', 'https://s.com/leer/5#page=4']), molde(['https://s.com/i/c5/9.jpg', 'https://s.com/i/c5/10.jpg'])].join(' | '),
    'https://s.com/i/c5/[000].jpg desde 1 | https://s.com/img.php?ch=5&p=[n] desde 7 | https://s.com/leer/5#page=[n] desde 3 | https://s.com/i/c5/[n].jpg desde 9');
  eq('  sin dos seguidas no hay molde: saltean un número, cambian dos números a la vez, o cambia algo que no es un número',
    [molde(['https://s.com/i/1.jpg', 'https://s.com/i/3.jpg']), molde(['https://s.com/c4/1.jpg', 'https://s.com/c5/2.jpg']), molde(['https://s.com/a/1.jpg', 'https://s.com/b/2.jpg'])].join(' | '),
    'null | null | null');
  {
    const m = llamar(c0, 'moldeDePaginas', ['https://s.com/i/c5/001.jpg', 'https://s.com/i/c5/002.jpg']);
    const sec = llamar(c0, 'secuenciaDelMolde', m, 1, 4);
    const enorme = llamar(c0, 'secuenciaDelMolde', m, 1, 999999999);
    eq('la secuencia de un molde, y el tope: un número enorme no la rellena sin fin (3000 páginas por capítulo)',
      `${Array.isArray(sec) ? sec.map(u => u.split('/').pop()).join(' ') : sec} · ${Array.isArray(enorme) ? enorme.length : enorme} · ${llamar(c0, 'numeroEnMolde', m, 'https://s.com/i/c5/017.jpg')} · ${llamar(c0, 'numeroEnMolde', m, 'https://s.com/i/c6/017.jpg')}`,
      '001.jpg 002.jpg 003.jpg 004.jpg · 3000 · 17 · null');
  }

  // ── 3. La carga a mano ──
  const aMano = (datos, conocidas) => { const r = llamar(c0, 'paginasAMano', datos, conocidas); return typeof r === 'string' ? r : r.error ? `error: ${r.error}` : `${r.urls.map(u => u.replace(/^https:\/\/s\.com\//, '')).join(' ')} (total ${r.total})`; };
  eq('cargar a mano: con la dirección de una página (su número dice el molde), con la carpeta y las páginas ya encontradas, con la carpeta sola, y con ?p=',
    [aMano({ carpeta: 'https://s.com/i/c5/007.jpg', total: '3', desde: '7' }), aMano({ carpeta: 'https://s.com/i/c5/', total: '3' }, ['https://s.com/i/c5/01.png', 'https://s.com/i/c5/02.png']),
      aMano({ carpeta: 'https://s.com/i/c5/', desde: '001', hasta: '003' }), aMano({ carpeta: 'https://s.com/img.php?ch=5&p=4', desde: '4', hasta: '6', total: '18' })].join(' | '),
    'i/c5/007.jpg i/c5/008.jpg i/c5/009.jpg (total 3) | i/c5/01.png i/c5/02.png i/c5/03.png (total 3) | i/c5/001.jpg i/c5/002.jpg i/c5/003.jpg (total 3) | img.php?ch=5&p=4 img.php?ch=5&p=5 img.php?ch=5&p=6 (total 18)');
  eq('  lo que no se puede armar lo dice: sin dirección, sin total ni hasta, hasta menor que desde, más de 3000 páginas',
    [aMano({ total: '3' }), aMano({ carpeta: 'https://s.com/i/' }), aMano({ carpeta: 'https://s.com/i/', desde: '9', hasta: '3' }), aMano({ carpeta: 'https://s.com/i/', total: '5000' })].join(' | '),
    'error: Escribí la dirección de la carpeta o de una de las páginas | error: Falta el total o hasta qué número | error: "Hasta" es menor que "Desde" | error: Son más de 3000 páginas: el tope por capítulo');

  // ── 4. La lista que trae la página ──
  const script = (texto, type = '') => el('script', { texto, attrs: type ? { type } : {} });
  const lista = (cuerpo, carpeta = '') => { const r = llamar(cargar(documento(cuerpo)), 'listaDeLaPagina', carpeta); return Array.isArray(r) ? r.map(u => u.replace(/^https:\/\/s\.com\//, '')).join(' ') || '(nada)' : r; };
  eq('la lista que trae la página: en una variable de un <script> (sin el logo de otra carpeta), con las barras escapadas de un JSON, en un <script type="application/json"> y en data-images',
    [lista([script('var logo = "/static/logo.png"; var pages = ["/i/c5/01.jpg", "/i/c5/02.jpg", "/i/c5/03.jpg"];')]),
      lista([script('window.__DATA__ = {"imgs":["https:\\/\\/s.com\\/i\\/c5\\/01.webp","https:\\/\\/s.com\\/i\\/c5\\/02.webp","https:\\/\\/s.com\\/i\\/c5\\/03.webp"]}')]),
      lista([script(JSON.stringify({ capitulo: { paginas: [{ src: '/i/c5/a.png' }, { src: '/i/c5/b.png' }, { src: '/i/c5/c.png' }] } }), 'application/json')]),
      lista([el('div', { attrs: { 'data-images': '["/i/c5/1.jpg","/i/c5/2.jpg","/i/c5/3.jpg"]' } })])].join(' | '),
    'i/c5/01.jpg i/c5/02.jpg i/c5/03.jpg | i/c5/01.webp i/c5/02.webp i/c5/03.webp | i/c5/a.png i/c5/b.png i/c5/c.png | i/c5/1.jpg i/c5/2.jpg i/c5/3.jpg');
  eq('  los nombres sueltos van en la carpeta del capítulo; con menos de 3 de una carpeta (y sin saber cuál es la del capítulo) no hay lista',
    `${lista([script('var base = "x"; var pages = ["01.jpg", "02.jpg"];')], 'https://s.com/i/c5/')} | ${lista([script('var a = "/i/1.jpg", b = "/j/2.jpg";')])}`,
    'i/c5/01.jpg i/c5/02.jpg | (nada)');

  // ── 5. Verificar una secuencia con pedidos de verdad (simulados) ──
  // red: dirección → { tipo, firma } o null (no existe / no es una imagen)
  const conRed = (red, pedidos = []) => ({ traerImagenes: async (urls) => urls.map(u => { pedidos.push(u.split('/').pop()); const r = red(u); return r ? { url: u, ...r } : { url: u, error: 'HTTP 404' }; }) });
  const imagenes = (hasta) => (u) => { const n = +u.match(/(\d+)\.jpg$/)[1]; return n <= hasta ? { tipo: 'jpg', firma: 'f' + n } : null; };
  {
    const sec = Array.from({ length: 9 }, (_, i) => `https://s.com/i/${i + 1}.jpg`);
    const pedidos = [];
    const v = (red, p) => llamar(cargar(documento([]), conRed(red, p)), 'verificarSecuencia', sec);
    eq('verificar una secuencia: se piden de verdad la primera, la del medio y la última; si alguna no es una imagen, o si las tres son la misma, no se usa',
      `${await v(imagenes(9), pedidos)} (pidió ${pedidos.join(' ')}) · ${await v(imagenes(8))} · ${await v(() => ({ tipo: 'jpg', firma: 'igual' }))}`,
      'true (pidió 1.jpg 5.jpg 9.jpg) · false · false');
  }
  {
    const pedidos = [];
    const c = cargar(documento([]), conRed(imagenes(7), pedidos));
    const m = llamar(c, 'moldeDePaginas', ['https://s.com/i/1.jpg', 'https://s.com/i/2.jpg']);
    const mas = await llamar(c, 'extenderSecuencia', m, 3);
    const sinFin = await llamar(cargar(documento([]), conRed(() => ({ tipo: 'jpg', firma: Math.random() + '' }))), 'extenderSecuencia', m, 3);
    eq('sin el total: se prueban los números que siguen y se corta en el primero que falla dos veces; con un tope de 50 seguidos',
      `${Array.isArray(mas) ? mas.map(u => u.split('/').pop()).join(' ') : mas} (la 8 se pidió ${pedidos.filter(p => p === '8.jpg').length} veces) · ${Array.isArray(sinFin) ? sinFin.length : sinFin}`,
      '3.jpg 4.jpg 5.jpg 6.jpg 7.jpg (la 8 se pidió 2 veces) · 50');
  }

  // ── 6. completarPaginas: de dónde sale lo que falta ──
  const pag = (u) => ({ url: u, w: 400, h: 600, external: false, flag: '' });
  const I = (n) => `https://s.com/i/c5/${String(n).padStart(2, '0')}.jpg`;
  const completar = async (found, { cuerpo = [], red = imagenes(99), boton = null, caminadas = null, listado = [] } = {}) => {
    const c = cargar(documento(cuerpo), { ...conRed((u) => (/c5\/(\d+)\.jpg$/.test(u) && +u.match(/(\d+)\.jpg$/)[1] <= 6 ? { tipo: 'jpg', firma: u } : red(u))),
      botonSiguiente: () => boton, listadoDeCarpeta: async () => listado, caminarLector: async () => caminadas || [] });
    const r = await llamar(c, 'completarPaginas', found);
    if (typeof r === 'string') return r;
    return r === found ? 'igual que antes' : `${r.pages.filter(p => !p.flag).map(p => p.url.split('/').pop()).join(' ')} · de ${r.como}`;
  };
  eq('si el lector no dice su total ni tiene "siguiente", todo queda como siempre (ni se mira)',
    await completar({ pages: [pag(I(1)), pag(I(2))], failed: 0, total: 0 }), 'igual que antes');
  eq('  y con el total, si ya están todas, tampoco', await completar({ pages: [1, 2, 3].map(n => pag(I(n))), failed: 0, total: 3 }), 'igual que antes');
  eq('con el total y dos páginas seguidas: la secuencia del molde, verificada',
    await completar({ pages: [pag(I(1)), pag(I(2))], failed: 0, total: 6 }), '01.jpg 02.jpg 03.jpg 04.jpg 05.jpg 06.jpg · de la secuencia de las páginas, armada con su molde y verificada');
  eq('  primero lo que la página trae escrito, si alcanza para el total',
    await completar({ pages: [pag(I(1))], failed: 0, total: 6 }, { cuerpo: [script(`var pages = ${JSON.stringify([1, 2, 3, 4, 5, 6].map(I))};`)] }),
    '01.jpg 02.jpg 03.jpg 04.jpg 05.jpg 06.jpg · de la lista que trae la página');
  eq('  con "siguiente" y el total: lo que junta el lector al recorrerlo',
    await completar({ pages: [pag(I(1))], failed: 0, total: 6 }, { boton: {}, caminadas: [1, 2, 3, 4, 5, 6].map(I) }), '01.jpg 02.jpg 03.jpg 04.jpg 05.jpg 06.jpg · de el lector, recorrido página por página');
  eq('  y si el lector se traba a mitad de camino, lo que falta sale del molde de lo que juntó',
    await completar({ pages: [pag(I(1))], failed: 0, total: 6 }, { boton: {}, caminadas: [1, 2, 3].map(I) }), '01.jpg 02.jpg 03.jpg 04.jpg 05.jpg 06.jpg · de la secuencia de las páginas, armada con su molde y verificada');
  eq('una secuencia que no pasa la verificación no se usa: queda lo que había (el capítulo tiene 6 y el lector dice 9)',
    await completar({ pages: [pag(I(1)), pag(I(2))], failed: 0, total: 9 }, { red: () => null }), 'igual que antes');
  eq('la pestaña es una imagen suelta (…/01.jpg): el listado de su carpeta', await completar({ pages: [pag(I(1))], failed: 0, total: 0 }, { listado: [1, 2, 3, 4].map(I) }),
    '01.jpg 02.jpg 03.jpg 04.jpg · de el listado de la carpeta');
  // (2.11.9) El armador dice `esperar` en lo que no pudo probar porque el sitio pidió esperar (o no pidió, porque su
  // sitio ya se había dado por vencido): no quiere decir que no exista
  {
    const espera = (desde) => (u) => { const n = +u.match(/(\d+)\.jpg$/)[1]; return n < desde ? { tipo: 'jpg', firma: 'f' + n } : { error: 'HTTP 429: el sitio volvió a pedir esperar, sin decir cuánto', esperar: true }; };
    const sec = Array.from({ length: 9 }, (_, i) => `https://s.com/i/${i + 1}.jpg`);
    const conAviso = async (red) => { const aviso = { esperar: false }; const r = await llamar(cargar(documento([]), conRed(red)), 'verificarSecuencia', sec, aviso); return `${r} (esperar: ${aviso.esperar})`; };
    eq('(2.11.9) verificar: si el armador dice que el sitio pidió esperar, la secuencia no se usa y queda avisado; si una no existe, no (esperar: false)',
      `${await conAviso(espera(5))} · ${await conAviso(imagenes(8))} · ${await conAviso(imagenes(9))}`, 'false (esperar: true) · false (esperar: false) · true (esperar: false)');
    const pedidos = [];
    const c = cargar(documento([]), conRed(espera(6), pedidos));
    const m = llamar(c, 'moldeDePaginas', ['https://s.com/i/1.jpg', 'https://s.com/i/2.jpg']);
    const aviso = { esperar: false };
    const mas = await llamar(c, 'extenderSecuencia', m, 3, aviso);
    eq('  sin el total: si el sitio pide esperar con un número, se corta ahí sin volver a pedirlo, y queda avisado (las que siguen no se sabe si existen)',
      `${Array.isArray(mas) ? mas.map(u => u.split('/').pop()).join(' ') : mas} (la 6 se pidió ${pedidos.filter(p => p === '6.jpg').length} vez) · esperar: ${aviso.esperar}`,
      '3.jpg 4.jpg 5.jpg (la 6 se pidió 1 vez) · esperar: true');
    // completarPaginas: con el total 9 y dos páginas, la primera verificación da "esperar": no se prueba otra (sería otra
    // espera) y lo devuelto lo dice; con una que no existe (404), se prueban las dos secuencias posibles como siempre
    const verificar = async (red) => {
      const pedidas = [];
      const c2 = cargar(documento([]), { ...conRed((u) => (/c5\/(\d+)\.jpg$/.test(u) && +u.match(/(\d+)\.jpg$/)[1] <= 2 ? { tipo: 'jpg', firma: u } : red(u)), pedidas),
        botonSiguiente: () => null, listadoDeCarpeta: async () => [], caminarLector: async () => [] });
      const found = { pages: [pag(I(1)), pag(I(2))], failed: 0, total: 9 };
      const r = await llamar(c2, 'completarPaginas', found);
      return `${typeof r === 'string' ? r : `${r.pages.length} páginas, esperoAlVerificar: ${!!r.esperoAlVerificar}`} · pedidos: ${pedidas.length}`;
    };
    eq('  completarPaginas: si una verificación da "el sitio pidió esperar", no prueba ninguna más y lo devuelto lo dice (esperoAlVerificar); con un 404, sigue como antes',
      `${await verificar(() => ({ error: 'no se pidió: el sitio pidió esperar', esperar: true }))} | ${await verificar(() => null)}`,
      '2 páginas, esperoAlVerificar: true · pedidos: 3 | 2 páginas, esperoAlVerificar: false · pedidos: 6');
  }
  eq('un lector de fondo o una grilla de tapas no se tocan', `${await completar({ pages: [pag(I(1))], failed: 0, total: 6, fondo: true })} | ${await completar({ pages: [pag(I(1))], failed: 0, total: 6, tapas: true, locked: true })}`,
    'igual que antes | igual que antes');
  fin();
})();
