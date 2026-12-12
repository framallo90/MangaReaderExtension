// Interfaz del programa. Todo lo que viene de una página web se escribe con textContent:
// nunca se interpreta como HTML.
// `mr` es el puente con el programa: lo define preload_ui.js y ya es una variable global acá.
const $ = (id) => document.getElementById(id);
function el(tag, props = {}, ...hijos) {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...hijos.filter(h => h !== null && h !== undefined));
  return e;
}
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

let ruta = [];              // por dónde se entró: [{ url, titulo }]
let actual = null;          // lo que devolvió el último análisis
let listaId = '';           // la lista que se está mirando
let marcados = new Set();   // direcciones tildadas
// Listas de títulos que el usuario dijo que son capítulos (página + lista): esas también se tildan
const comoCapitulos = new Set();
const claveLista = () => `${actual?.url || ''}|${listaId}`;
const sePuedeTildar = () => { const l = listaActual(); return !!l && (l.tipo === 'capitulos' || (l.tipo === 'titulos' && comoCapitulos.has(claveLista()))); };
let ocupado = false;
let tareas = [];
let verTapas = true;        // mostrar la lista como un mosaico de tapas, cuando la página las tiene
const miniaturas = new Map();   // dirección de una imagen → su miniatura (data:), '' si no se pudo, o el pedido en curso
let recientes = [];         // las últimas direcciones analizadas a mano: [{ url, titulo }]
let serieAuto = '';         // el nombre que el programa puso solo en "Serie" (si escribís otro, no lo toca)
let enDisco = null;         // de la lista de capítulos a la vista: { clave, tengo: Set(números), faltan, cuantosFaltan, carpetas }
let revision = null;        // el capítulo cuyas páginas se están revisando: { url, info, paginas, elegidas: Set(url) }

function estado(texto, clase = '') {
  $('estado').textContent = texto;
  $('estado').className = 'estado' + (clase ? ' ' + clase : '');
}

// ── Explorar ──
// Analiza una dirección y la muestra. `nivel` es la posición de la ruta que ocupa.
// `buscarCatalogo` (0.12.5): con true (una dirección pegada, una reciente, un favorito), si la página no es un
// capítulo, ni una serie, ni ya un listado, y trae links que pueden llevar al listado completo del sitio, se prueban
// y se entra solo al que trae series; y si la página es un listado, se muestra como el catálogo, leído entero. Con
// 'ver' (el link "El listado completo ›"), solo lo segundo: la entrada no encadena.
// `nombre` es cómo se llama el título por el que se entró (para proponerlo como serie) y
// `aMano` dice que la dirección se escribió o pegó: esas quedan anotadas como recientes.
// `deGaleria`: se tocó la tapa de ese título en la galería del sitio (ahí su nombre manda: ver serieDelTitulo).
const esPortada = (url) => { try { return /^\/*$/.test(new URL(url).pathname); } catch { return false; } };
async function ir(url, nivel = ruta.length, buscarCatalogo = false, nombre = '', aMano = false, deGaleria = false) {
  if (ocupado) return;
  galeriaDetras();                                 // (si la galería del sitio estaba a la vista, queda detrás)
  if (nivel === 0) pararCatalogo();                // (otra dirección desde arriba: el listado que se leía ya no hace falta)
  ocupado = true;
  $('analizar').disabled = true;
  cerrarRevision();
  estado('Analizando la página…', 'trabajando');
  try {
    let r = await mr.analizar(url), entre = '', otros = [], aviso = '';
    anotarSitio(r);                                // (la portada, aunque después se entre sola al catálogo)
    if (aMano) mr.reciente({ url: r.url, titulo: r.titulo }).then(mostrarRecientes).catch(() => {});
    ruta = ruta.slice(0, nivel);
    ruta.push({ url: r.url, titulo: r.titulo || r.url });
    // (0.12.5) Se clasifica antes de dibujar; la vista sale de ahí
    let clase = clasificar(r);
    const desde = clase === 'portada' ? 'la portada' : 'la página';
    if (buscarCatalogo === true && entraSola(r, clase)) {
      // Si en este sitio ya falló, no se vuelve a probar en cada dirección: queda el link de texto
      const sabido = await mr.sitio(r.url).catch(() => null);
      if (!sabido || !sabido.sinCatalogo) {
        const { mejor, probados } = await elegirCatalogo(r);
        if (mejor) {
          ruta.push({ url: mejor.r.url, titulo: mejor.r.titulo || mejor.c.texto });
          otros = (r.catalogo.candidatos || []).filter(c => c.url !== mejor.c.url);
          r = mejor.r;
          clase = 'catalogo';
          entre = mejor.c.texto;
        } else {
          await mr.sinCatalogo({ url: r.url, probados }).catch(() => {});
          aviso = `Probé ${probados.map(p => `«${p.texto}»`).join(', ')} y no ${probados.length === 1 ? 'traía' : 'traían'} series: te dejo la página que pegaste.`;
        }
      }
    }
    $('url').value = r.url;
    // La serie: al entrar a un título desde una lista se propone su nombre, para que todos sus
    // capítulos se guarden con el mismo. Si no se entró por un título y la página es un
    // capítulo, se propone la que dice su título (la misma con la que se guardaría). Al
    // arrancar de nuevo desde arriba (otra dirección, un favorito) la puesta sola se va.
    // Desde la galería es distinto (0.11.2): el nombre del título que se tocó se pone siempre.
    if (deGaleria && nombreDeSerie(nombre)) serieDelTitulo(nombre);
    else {
      if (nivel === 0) proponerSerie('');
      if (nombre && r.listas.some(l => l.tipo === 'capitulos')) proponerSerie(nombre);
      else if (r.capitulo?.serie && !$('serie').value.trim()) proponerSerie(r.capitulo.serie);
      else if (!r.capitulo && !r.listas.some(l => l.tipo === 'capitulos')) proponerSerie('');
    }
    if (buscarCatalogo && clase === 'catalogo') mostrarCatalogo(r, { entre, otros, desde });
    else mostrar(r);
    if (nombre && !r.capitulo && !r.listas.some(l => l.tipo === 'capitulos')) estado(`No encontré la lista de capítulos de «${nombre}» en esta página. Si están en otra parte de la página o en otra dirección, probá abrirla desde las listas de abajo.`, 'error');
    if (aviso) estado(aviso + ' ' + ayuda(r), 'error');
  } catch (e) {
    estado('⚠️ ' + e.message, 'error');
  } finally {
    ocupado = false;
    $('analizar').disabled = false;
  }
}

// Pone en "Serie" el nombre del título elegido, salvo que ya hayas escrito otro a mano.
// De un renglón como "One Piece Capítulo 1134 hace 2 horas" queda "One Piece".
const nombreDeSerie = (nombre) => String(nombre || '').replace(/\s*(?:[-–—|:·]\s*)?(?:cap[ií]tulo|chapter|cap\.|ch\.|ep\.|#)\s*\d.*$/i, '').replace(/\s+/g, ' ').trim().slice(0, 60);
function proponerSerie(nombre) {
  const campo = $('serie');
  if (campo.value.trim() && campo.value !== serieAuto) return;
  serieAuto = nombreDeSerie(nombre);
  campo.value = serieAuto;
  marcarSerie();
}
// Desde la galería del sitio, el título que se toca manda (0.11.2): su nombre se pone siempre en
// "Serie", aunque hubiera otro escrito a mano. Antes ese no se pisaba, y los capítulos del título
// que se tocaba se guardaban con el nombre viejo. Lo escrito a mano no se pierde: queda en un chip
// al lado del campo ("escrito: One Piece"), y con un clic vuelve. Si no había nada escrito a mano, no
// hay chip. Entrando por la exploración por nivel vale la regla de siempre (proponerSerie).
function serieDelTitulo(nombre) {
  const campo = $('serie'), escrito = campo.value.trim() && campo.value !== serieAuto ? campo.value.trim() : '';
  serieAuto = nombreDeSerie(nombre);
  campo.value = serieAuto;
  marcarSerie();
  // (si ahora no había nada escrito a mano, el chip sigue como estaba: lo de una tapa anterior tampoco se pierde)
  const guardado = escrito || $('serieEscrita').dataset.escrito || '';
  ponerSerieEscrita(guardado !== serieAuto ? guardado : '');
}
// El chip con lo que estaba escrito a mano ('' lo saca)
function ponerSerieEscrita(escrito) {
  const chip = $('serieEscrita');
  chip.hidden = !escrito;
  chip.dataset.escrito = escrito;
  chip.textContent = escrito ? `escrito: ${escrito}` : '';
  chip.title = escrito ? `Antes de tocar la tapa habías escrito «${escrito}» a mano. Tocá para volver a ponerlo como serie.` : '';
}
// Un clic en el chip: vuelve lo escrito a mano (y como está escrito a mano, ya no se pisa solo)
function volverALoEscrito() {
  const escrito = $('serieEscrita').dataset.escrito || '';
  if (!escrito) return;
  ponerSerieEscrita('');
  $('serie').value = escrito;
  $('serie').dispatchEvent(new Event('input'));     // (como si se escribiera: se marca y se mira lo que ya está en la carpeta)
}
function marcarSerie() {
  const sola = !!serieAuto && $('serie').value === serieAuto;
  $('serie').classList.toggle('auto', sola);
  $('serie').title = sola ? 'La puso el programa, por el título que elegiste. Si no es, escribí la que va.' : '';
}

function mostrar(r, tildarTodo = false) {
  galeriaDetras();
  actual = r;
  anotarSitio(r);
  listaId = r.listas[0]?.id || '';
  marcados = new Set(tildarTodo && r.listas[0] ? r.listas[0].items.map(i => i.url) : []);
  $('filtro').value = '';
  enDisco = null;
  if (!r.capitulo && !r.listas.length) estado('No encontré capítulos ni listas de links en esta página.', 'error');
  else if (!r.mensaje) estado(r.capitulo && !r.listas.length ? 'Esta página es un capítulo.' : ayuda(r));
  dibujar();
  mirarDisco();
}
// Qué se puede hacer con lo encontrado, y si puede faltar algo
function ayuda(r) {
  const capitulos = r.listas[0]?.tipo === 'capitulos';
  return (capitulos ? 'Tildá los capítulos que querés y tocá Descargar.' : 'Tocá un título para abrirlo y ver sus capítulos.') +
    (r.siguiente ? ' El listado sigue en más páginas: tocá "Traer más páginas".' : '') +
    (r.sigueCreciendo ? ' La página seguía cargando más al bajar: puede faltar algo.' : '');
}

// ── El catálogo del sitio (0.12.5) ──
// Qué es una página, con las señales del análisis (de la extensión: detectarCatalogo y linksDeSerie):
//   'capitulo'  un capítulo con número (o con pinta de capítulo, fuera de la portada)
//   'serie'     la página de una serie: su primera lista es de capítulos
//   'catalogo'  un listado de series (linksDeSerie con paginación, o muchas fuera de la portada)
//   'portada'   la portada del sitio (muestra una parte: lo popular, lo último)
//   'pagina'    cualquier otra
function clasificar(r) {
  if (r.capitulo && r.capitulo.numero !== null) return 'capitulo';
  if (r.listas[0]?.tipo === 'capitulos') return 'serie';
  if (r.catalogo?.esListado) return 'catalogo';
  if (esPortada(r.url)) return 'portada';
  return r.capitulo ? 'capitulo' : 'pagina';
}
// Se entra solo al listado si la página no es un capítulo, ni una serie, ni ya un listado, y trae candidatos
const entraSola = (r, clase) => (clase === 'portada' || clase === 'pagina') && !!r.catalogo?.candidatos?.length;
// Los candidatos (hasta tres, del mejor puntaje al peor) se prueban de a uno: gana el que trae series, y entre los
// que traen, el más grande (las series de su primera página por las páginas que dice su paginación) y, si empatan,
// el de mejor puntaje. Devuelve { mejor: { r, c } | null, probados: [{ url, texto, series, error }] }
const PROBAR_CANDIDATOS = 3;
async function elegirCatalogo(r) {
  const probados = [];
  let mejor = null;
  for (const c of r.catalogo.candidatos.slice(0, PROBAR_CANDIDATOS)) {
    estado(`Buscando el listado completo del sitio: pruebo «${c.texto}»…`, 'trabajando');
    try {
      const r2 = await mr.analizar(c.url);
      const n = !r2.capitulo && Array.isArray(r2.series) ? r2.series.length : 0;
      probados.push({ url: c.url, texto: c.texto, series: n });
      if (n < 3) continue;
      const pag = r2.catalogo?.paginacion || {};
      const tam = n * Math.max(1, pag.total || (pag.siguiente ? 2 : 1));
      if (!mejor || tam > mejor.tam || (tam === mejor.tam && c.puntaje > mejor.c.puntaje)) mejor = { r: r2, c, tam };
    } catch (e) { probados.push({ url: c.url, texto: c.texto, series: 0, error: e.message }); }
  }
  return { mejor, probados };
}

let catalogo = null;          // el catálogo a la vista o detrás: { id, url, items, total, paginas, siguiente, cargando, estado, motivo, generos, genero, filtro, az, otros, ... }
let catalogoIds = 0;
let listando = null;          // la lectura del listado en curso (una por vez)
const claveUrl = (u) => { try { const x = new URL(u); return x.origin + x.pathname.replace(/\/+$/, '') + x.search; } catch { return String(u || ''); } };
function pararCatalogo() { if (catalogo && catalogo.cargando) mr.catalogo.parar().catch(() => {}); }
// Muestra el catálogo con su primera página, y lee el resto (cada página que llega se suma, sin repetir)
function mostrarCatalogo(r, extra = {}) {
  const k = r.catalogo || {}, pag = k.paginacion || {};
  // Los géneros (y demás filtros) de la página: filtran el catálogo, no lo reemplazan
  // (sin el listado mismo ni los otros listados del sitio: "Populares" no es un género)
  const vistosG = new Set([r.url, ...(extra.otros || []).map(o => o.url), ...(k.candidatos || []).map(o => o.url)].map(claveUrl)), generos = [];
  for (const l of r.listas.filter(x => x.tipo === 'filtros')) for (const i of l.items) if (!vistosG.has(claveUrl(i.url))) { vistosG.add(claveUrl(i.url)); generos.push({ url: i.url, texto: i.texto }); }
  const lista = { id: 'catalogo', tipo: 'titulos', nombre: 'Catálogo', items: [] };
  // (una página del medio del listado: se lee entero desde la primera, y al terminar queda en el orden del sitio)
  const desdeLaPrimera = (pag.actual || 1) > 1 && !!pag.primera;
  const c = catalogo = { id: ++catalogoIds, url: r.url, items: [], vistas: new Set(), total: pag.total || null, paginas: desdeLaPrimera ? 0 : 1,
    siguiente: (desdeLaPrimera ? pag.primera : pag.siguiente) || '', desdeLaPrimera,
    cargando: false, estado: 'completa', motivo: '', porque: '', detalle: '', generos: generos.slice(0, 80), genero: null, filtro: null, porGenero: new Map(),
    filtrando: false, az: !!k.az, otros: extra.otros || [], entre: extra.entre || '', desde: extra.desde || 'la página', lista,
    actual: { ...r, listas: [lista], siguiente: '', esCatalogo: true } };
  ruta[ruta.length - 1].catalogo = c.id;
  sumarAlCatalogo(c, r.series || []);
  ordenarCatalogo(c);
  mostrar(c.actual);
  const falta = c.total ? c.paginas < c.total : !!c.siguiente;
  if (falta && c.siguiente) leerElResto(c);
  else { if (falta) Object.assign(c, { estado: 'incompleta', motivo: 'la paginación no dice cuál es la página siguiente' }); decirCatalogo(); }
}
function sumarAlCatalogo(c, series) {
  for (const s of series || []) {
    const k = claveUrl(s.url);
    if (!s.url || c.vistas.has(k)) continue;
    c.vistas.add(k);
    c.items.push({ url: s.url, texto: s.titulo || s.url, detalle: '', imagen: s.tapa || '' });
  }
}
// El orden: el del sitio (el de sus páginas), o por letra si el índice va de la A a la Z. Con un género elegido, solo esas
function ordenarCatalogo(c) {
  let items = c.filtro ? c.items.filter(i => c.filtro.has(claveUrl(i.url))) : c.items.slice();
  if (c.az) items = items.sort((a, b) => a.texto.localeCompare(b.texto, 'es', { sensitivity: 'base', numeric: true }));
  c.lista.items = items;
}
const enElCatalogo = () => !!(catalogo && actual && actual === catalogo.actual);
let catalogoLuego = 0;
function dibujarCatalogoLuego() {
  clearTimeout(catalogoLuego);
  catalogoLuego = setTimeout(() => { if (!catalogo) return; ordenarCatalogo(catalogo); if (enElCatalogo()) { dibujar(); mirarTitulos(); decirCatalogo(); } }, 150);
}
async function leerElResto(c) {
  if (c.cargando || !c.siguiente) return;
  Object.assign(c, { cargando: true, estado: '', motivo: '', detalle: '' });
  if (enElCatalogo()) { dibujar(); decirCatalogo(); }
  if (listando) await listando.catch(() => {});   // (la lectura de otro catálogo, que se estaba parando)
  let res;
  // (lo que ya se tiene cuenta para ver si una página repite; leyendo desde la primera, todavía no)
  const desdeCero = c.desdeLaPrimera && !c.paginas;
  try {
    listando = mr.catalogo.listar({ url: c.siguiente, paginas: c.paginas, total: c.total, vistas: desdeCero ? [] : c.items.map(i => i.url), id: c.id });
    res = await listando;
  } catch (e) {
    res = { estado: 'incompleta', motivo: e.message, porque: 'error', paginas: c.paginas, total: c.total, siguiente: c.siguiente, series: [] };
  } finally { listando = null; }
  sumarAlCatalogo(c, res.series);
  if (desdeCero && res.series.length) {
    const orden = new Map(res.series.map((s, k) => [claveUrl(s.url), k]));
    c.items.sort((a, b) => (orden.get(claveUrl(a.url)) ?? 1e9) - (orden.get(claveUrl(b.url)) ?? 1e9));
  }
  Object.assign(c, { cargando: false, paginas: res.paginas, total: res.total || c.total, siguiente: res.siguiente || '', estado: res.estado, motivo: res.motivo || '', porque: res.porque || '', detalle: '' });
  ordenarCatalogo(c);
  if (catalogo === c && enElCatalogo()) { dibujar(); mirarTitulos(); decirCatalogo(); }
}
mr.catalogo.alAvanzar((ev) => {
  const c = catalogo;
  if (!c || !ev || ev.id !== c.id) return;
  if (Array.isArray(ev.nuevos) && ev.nuevos.length) sumarAlCatalogo(c, ev.nuevos);
  if (ev.paginas) c.paginas = ev.paginas;
  if (ev.total) c.total = ev.total;
  c.detalle = ev.detalle || '';
  if (ev.terminado) return;
  dibujarCatalogoLuego();
});
// Lo que dice el estado, según cómo va el catálogo. Mientras lee el resto no se presenta como catálogo
function decirCatalogo() {
  const c = catalogo;
  if (!c || !enElCatalogo()) return;
  const n = c.items.length, paginas = plural(c.paginas, 'página', 'páginas');
  const entre = c.entre ? `Entré al catálogo que encontré en ${c.desde} ("${c.entre}")` : 'El catálogo del sitio';
  if (c.cargando) return estado(`${c.entre ? `Encontré el listado completo ("${c.entre}")` : 'Esta página es un listado'}: leo el resto de sus páginas antes de dártelo por completo. Por ahora, ${plural(n, 'serie', 'series')}.`, 'trabajando');
  if (c.filtrando) return estado(`Leyendo el listado de «${c.genero.texto}»…`, 'trabajando');
  if (c.estado === 'incompleta') return estado(`${c.entre ? `Encontré el listado completo ("${c.entre}"), pero ` : ''}se listaron ${c.total ? `${c.paginas} de ${c.total} páginas` : paginas} (${c.motivo || 'se cortó'}): ${plural(n, 'serie', 'series')} hasta acá.${c.siguiente ? ' Tocá "Seguir" para leer lo que falta.' : ''}`, 'error');
  const genero = c.genero && c.filtro ? ` Con «${c.genero.texto}»: ${plural(c.lista.items.length, 'serie', 'series')}.` : '';
  estado(`${entre}: ${plural(n, 'serie', 'series')} en ${paginas}${c.motivo ? ` (${c.motivo}, y ahí paré)` : ''}.${genero} ` + ayuda(c.actual), 'bien');
}
// Un género: se lee su listado con el mismo recorrido y el catálogo queda filtrado a esas series (sin salir de él)
async function filtrarPorGenero(g) {
  const c = catalogo;
  if (!c || c.cargando || c.filtrando) return;
  if (!g || (c.genero && c.genero.url === g.url)) { c.genero = null; c.filtro = null; ordenarCatalogo(c); dibujar(); decirCatalogo(); return; }
  c.genero = g;
  if (!c.porGenero.has(g.url)) {
    c.filtrando = true;
    dibujar();
    decirCatalogo();
    try {
      if (listando) await listando.catch(() => {});
      listando = mr.catalogo.listar({ url: g.url, id: -c.id });
      const res = await listando;
      c.porGenero.set(g.url, new Set(res.series.map(s => claveUrl(s.url))));
    } catch (e) {
      c.genero = null;
      estado('⚠️ ' + e.message, 'error');
    } finally { listando = null; c.filtrando = false; }
  }
  c.filtro = c.genero ? c.porGenero.get(c.genero.url) : null;
  ordenarCatalogo(c);
  if (enElCatalogo()) { dibujar(); if (c.genero) decirCatalogo(); }
}
// Lo de arriba de la lista en el catálogo: el cartel mientras carga (con Parar), cuántas páginas se listaron si la
// cuenta no cerró (con Seguir), los géneros y los otros listados del sitio (en texto)
function dibujarCatalogo() {
  const c = enElCatalogo() ? catalogo : null;
  $('catalogo').hidden = !c;
  if (!c) return;
  $('catCarga').hidden = !c.cargando;
  $('catCargaTexto').textContent = c.cargando ? `cargando el resto · ${c.total ? `${c.paginas} de ${c.total}` : c.paginas} ${c.paginas === 1 && !c.total ? 'página' : 'páginas'}${c.detalle ? ` · ${c.detalle}` : ''}` : '';
  const corto = !c.cargando && c.estado === 'incompleta';
  $('catFin').hidden = !corto;
  $('catFinTexto').textContent = corto ? `se listaron ${c.total ? `${c.paginas} de ${c.total}` : c.paginas} ${c.paginas === 1 && !c.total ? 'página' : 'páginas'}` : '';
  $('catSeguir').hidden = !corto || !c.siguiente;
  $('catGeneros').hidden = !c.generos.length;
  const chip = (g, texto) => {
    const b = el('button', { type: 'button', textContent: texto, className: (c.genero ? c.genero.url === (g && g.url) : !g) ? 'on' : '', disabled: c.cargando || c.filtrando,
      title: g ? `Solo las series de «${g.texto}» (sin salir del catálogo)` : 'Todas las series del catálogo' });
    b.addEventListener('click', () => filtrarPorGenero(g));
    return b;
  };
  $('catGeneros').replaceChildren(...(c.generos.length ? [chip(null, 'Todas'), ...c.generos.map(g => chip(g, g.texto))] : []));
  $('catOtros').hidden = !c.otros.length;
  $('catOtros').replaceChildren(...(c.otros.length ? [el('span', { textContent: 'Otros listados del sitio: ' }), ...c.otros.flatMap((o, k) => {
    const a = el('a', { href: '#', className: 'pistaTexto', textContent: `${o.texto} ›`, title: o.url });
    a.addEventListener('click', (e) => { e.preventDefault(); ir(o.url, ruta.length - 1, 'ver'); });
    return k ? [el('span', { textContent: ' · ' }), a] : [a];
  })] : []));
}
// Volver al catálogo por la ruta: como quedó (sin volver a leerlo)
function volverAlCatalogo(i) {
  ruta = ruta.slice(0, i + 1);
  $('url').value = catalogo.url;
  proponerSerie('');
  mostrar(catalogo.actual);
  decirCatalogo();
}
// (pegar una dirección la analiza, sin tocar Analizar; y al abrir, la del portapapeles si es de un sitio conocido)
let alPegar = 0;
function analizarLoEscrito() {
  let url = $('url').value.trim();
  if (!url) return;
  if (!/^[a-z][a-z0-9+.-]*:/i.test(url)) url = 'https://' + url;          // "sitio.com/serie" → "https://sitio.com/serie"
  ir(url, 0, true, '', true);
}
async function mirarPortapapeles() {
  try {
    const u = await mr.portapapeles();
    if (!u || $('url').value.trim()) return '';
    $('url').value = u;
    analizarLoEscrito();
    return u;
  } catch { return ''; }
}

// Lee hasta `max` páginas siguientes del listado y suma lo que encuentre a lo que ya está.
// Devuelve cuántos renglones se sumaron a la lista que se está mirando y cuántas páginas leyó.
async function sumarPaginas(max) {
  const r = await mr.seguir(actual.siguiente, max, actual.listas.map(l => l.id));
  let nuevos = 0;
  for (const l of r.listas) {
    const mia = actual.listas.find(x => x.id === l.id);
    if (!mia) { actual.listas.push(l); continue; }
    const tengo = new Set(mia.items.map(i => i.url));
    for (const i of l.items) if (!tengo.has(i.url)) { mia.items.push(i); if (mia.id === listaId) nuevos++; }
    if (mia.tipo === 'capitulos') mia.items.sort((a, b) => a.numero - b.numero);
  }
  actual.siguiente = r.siguiente;
  if (!listaActual()) listaId = actual.listas[0]?.id || '';
  dibujar();
  return { nuevos, paginas: r.paginas };
}

// "Traer más páginas": las 10 siguientes
async function traerMas() {
  if (ocupado || !actual?.siguiente) return;
  ocupado = true;
  $('siguiente').disabled = $('todasLasPaginas').disabled = true;
  try {
    const r = await sumarPaginas(10);
    estado(`Sumé ${plural(r.nuevos, 'renglón', 'renglones')} a esta lista, de ${plural(r.paginas, 'página', 'páginas')}.` + (actual.siguiente ? ' Todavía hay más páginas.' : ' No hay más páginas.'), 'bien');
    mirarDisco();
  } catch (e) {
    estado('⚠️ ' + e.message, 'error');
  } finally {
    ocupado = false;
    $('siguiente').disabled = $('todasLasPaginas').disabled = false;
  }
}

// "Traer todas": sigue de a 10 hasta el final del listado. Para sola a las 50 páginas (se
// puede volver a tocar para seguir) o cuando el sitio deja de contestar bien; mientras lee,
// el mismo botón dice "Parar".
const TODAS_MAX = 50;
let trayendoTodas = false, pararDeTraer = false;
async function traerTodas() {
  if (trayendoTodas) { pararDeTraer = true; $('todasLasPaginas').textContent = 'Parando…'; return; }
  if (ocupado || !actual?.siguiente) return;
  ocupado = trayendoTodas = true;
  pararDeTraer = false;
  $('siguiente').disabled = true;
  $('todasLasPaginas').textContent = 'Parar';
  let nuevos = 0, paginas = 0, corte = '';
  try {
    while (actual.siguiente && !pararDeTraer && paginas < TODAS_MAX) {
      const r = await sumarPaginas(Math.min(10, TODAS_MAX - paginas));
      nuevos += r.nuevos;
      paginas += r.paginas;
      if (!r.paginas) break;
      estado(`Leyendo el listado: ${plural(paginas, 'página', 'páginas')}, ${plural(nuevos, 'renglón nuevo', 'renglones nuevos')}…`, 'trabajando');
    }
  } catch (e) {
    corte = e.message;                             // lo que se juntó hasta acá queda
  }
  ocupado = trayendoTodas = false;
  $('siguiente').disabled = false;
  $('todasLasPaginas').textContent = 'Traer todas';
  const resumen = `Sumé ${plural(nuevos, 'renglón', 'renglones')} a esta lista, de ${plural(paginas, 'página', 'páginas')}.`;
  if (corte) estado(`${resumen} Paré porque el sitio no contestó bien: ${corte}. Esperá un rato antes de seguir.`, 'error');
  else estado(resumen + (!actual.siguiente ? ' No hay más páginas.' : pararDeTraer ? ' Lo paraste: todavía hay más páginas.'
    : ` Leí ${TODAS_MAX} páginas de un saque y todavía hay más: tocá de nuevo para seguir.`), 'bien');
  mirarDisco();
}

const listaActual = () => actual?.listas.find(l => l.id === listaId) || null;
// Los capítulos que faltan en el medio de una lista que se puede completar por número
// (`molde`: cómo se arma la dirección de cualquier capítulo). null si no falta ninguno.
function huecosDe(l) {
  if (!l || l.tipo !== 'capitulos' || !l.molde) return null;
  const tengo = new Set(l.items.map(i => i.numero).filter(Number.isInteger));
  if (tengo.size < 2) return null;
  const desde = Math.min(...tengo), hasta = Math.max(...tengo), faltan = hasta - desde + 1 - tengo.size;
  return faltan > 0 && hasta - desde <= 5000 ? { desde, hasta, faltan, tengo } : null;
}
function completarPorNumero() {
  const l = listaActual(), h = huecosDe(l);
  if (!h) return;
  for (let n = h.desde + 1; n < h.hasta; n++) {
    if (!h.tengo.has(n)) l.items.push({ url: l.molde.pre + String(n).padStart(l.molde.ancho || 0, '0') + l.molde.post, texto: `Capítulo ${n}`, detalle: 'por número', numero: n, seccion: '', imagen: '', supuesto: true });
  }
  l.items.sort((a, b) => a.numero - b.numero);
  estado(`Sumé ${plural(h.faltan, 'capítulo', 'capítulos')} por número, del ${h.desde} al ${h.hasta}. Si alguno no existe en el sitio, al bajarlo va a decir que no encontró páginas.`, 'bien');
  dibujar();
  mirarDisco();
}

// ── El buscador del sitio ──
// El que el explorador le encontró a cada sitio (por su origen) y la lista de títulos
// principal de cada página que se le fue viendo (la de las series, no la del menú). Con esos
// ids un resultado solo también arma lista, y entre los resultados esa lista va primero.
const buscadores = new Map(), idsDelSitio = new Map();
const origenDe = (url) => { try { return new URL(url).origin; } catch { return ''; } };
const buscadorActual = () => (actual && buscadores.get(origenDe(actual.url))) || null;
function anotarSitio(r) {
  const o = origenDe(r.url);
  if (!o) return;
  if (r.buscador) buscadores.set(o, r.buscador);
  if (!idsDelSitio.has(o)) idsDelSitio.set(o, new Set());
  const principal = r.listas.find(l => l.tipo === 'titulos');
  if (principal && !r.capitulo && !r.deBusqueda) idsDelSitio.get(o).add(principal.id);
}
async function buscarEnElSitio() {
  const b = buscadorActual(), texto = $('buscarTexto').value.trim();
  if (!b || !texto || ocupado) return;
  ocupado = true;
  $('analizar').disabled = $('buscarBoton').disabled = true;
  cerrarRevision();
  estado(`Buscando «${texto}» con el buscador del sitio…`, 'trabajando');
  try {
    const ids = idsDelSitio.get(origenDe(actual.url)) || new Set();
    const r = await mr.buscarEnSitio({ ...b, texto, conocidas: [...ids] });
    r.deBusqueda = true;
    ruta = ruta.slice(0, 1);                       // la búsqueda cuelga del sitio, no de donde se estaba
    ruta.push({ url: r.url, titulo: `Búsqueda: ${texto}` });
    $('url').value = r.url;
    proponerSerie('');
    mostrar(r);
    // Si entre lo que vino está la lista de series que ya se le conoce al sitio, esa es la de los resultados
    const suya = r.listas.find(l => l.tipo === 'titulos' && ids.has(l.id));
    if (suya && suya.id !== listaId) { listaId = suya.id; dibujar(); mirarDisco(); }
    if (!r.listas.length) estado(`El buscador del sitio no trajo nada para «${texto}», o no pude leer sus resultados.`, 'error');
    else estado(`Esto trajo el buscador del sitio para «${texto}». ` + ayuda(r), 'bien');
  } catch (e) {
    estado('⚠️ ' + e.message, 'error');
  } finally {
    ocupado = false;
    $('analizar').disabled = $('buscarBoton').disabled = false;
  }
}
const visibles = () => {
  const l = listaActual(), q = $('filtro').value.trim().toLowerCase();
  return !l ? [] : l.items.filter(i => !q || `${i.numero ?? ''} ${i.texto} ${i.detalle || ''} ${i.seccion || ''}`.toLowerCase().includes(q));
};

function dibujar() {
  // Ruta
  $('ruta').replaceChildren(...ruta.flatMap((p, i) => {
    const b = el('button', { type: 'button', textContent: p.titulo, title: p.url });
    b.addEventListener('click', () => {
      if (!p.url || i >= ruta.length - 1) return;
      if (p.catalogo && catalogo && catalogo.id === p.catalogo && !ocupado) volverAlCatalogo(i);     // (0.12.5) el catálogo, como quedó
      else ir(p.url, i);
    });
    return i ? [el('span', { className: 'sep', textContent: '›' }), b] : [b];
  }));
  $('inicio').hidden = !!actual || !recientes.length;

  // Si la página es un capítulo
  const c = actual?.capitulo;
  $('capitulo').hidden = !c;
  if (c) {
    $('capNombre').textContent = c.nombre;
    $('capDatos').textContent = c.imagenes ? `unas ${c.imagenes} imágenes` : '';
  }

  // Links al listado completo del sitio, si la página los tiene (también cuando parece un
  // capítulo: si en realidad era una portada, por acá se sale). Y el buscador del sitio, si se le
  // encontró uno en esta página o en otra de antes.
  // (0.12.5) En el catálogo no van: ya se está ahí. Fuera de él son texto, no botones: "El listado completo ›" (el
  // mejor candidato de la extensión, detectarCatalogo) y, al lado, los otros. Tocarlo muestra ese listado como el
  // catálogo, sin volver a saltar de ahí (la entrada no encadena).
  const enCat = enElCatalogo();
  const pistas = enCat ? [] : (actual?.catalogo?.candidatos?.length ? actual.catalogo.candidatos : actual?.catalogos || []).slice(0, 3);
  const buscador = enCat ? null : buscadorActual();
  $('pistas').hidden = !pistas.length && !buscador;
  $('pistasLinks').hidden = !pistas.length;
  $('pistasLinks').replaceChildren(...pistas.flatMap((c, k) => {
    const a = el('a', { href: '#', className: 'pistaTexto', textContent: k ? `${c.texto} ›` : 'El listado completo ›', title: `${c.texto} · ${c.url}` });
    a.addEventListener('click', (e) => { e.preventDefault(); ir(c.url, ruta.length, 'ver'); });
    return k ? [el('span', { className: 'tenue', textContent: '·' }), a] : [a];
  }));
  $('buscarSitio').hidden = !buscador;
  dibujarCatalogo();

  // Listas encontradas
  const listas = actual?.listas || [];
  const variasDeCapitulos = listas.filter(l => l.tipo === 'capitulos').length > 1;      // solo ahí hace falta distinguirlas
  $('tabs').replaceChildren(...(listas.length > 1 ? listas.map(l => {
    const b = el('button', { type: 'button', className: l.id === listaId ? 'on' : '', title: l.nombre,
      textContent: l.tipo === 'capitulos' ? `Capítulos (${l.items.length})` + (variasDeCapitulos ? ` · ${l.nombre}` : '')
                                          : l.tipo === 'filtros' ? `Géneros y filtros (${l.items.length}) · ${l.nombre}`
                                          : `Títulos y links (${l.items.length}) · ${l.nombre}` });
    b.addEventListener('click', () => { listaId = l.id; marcados = new Set(); $('filtro').value = ''; enDisco = null; dibujar(); mirarDisco(); });
    return b;
  }) : []));
  $('herramientas').hidden = !listaActual();
  // Solo los capítulos se tildan para bajar. Una lista de títulos (o de géneros) es para entrar,
  // salvo que se diga que esos renglones son capítulos (una serie que los nombra sin número).
  const elegible = sePuedeTildar();
  $('todos').hidden = $('ninguno').hidden = !elegible;
  $('sonCapitulos').hidden = listaActual()?.tipo !== 'titulos';
  $('sonCapitulos').textContent = elegible ? 'No son capítulos' : 'Son capítulos';
  // Una lista de capítulos con huecos (la página mostraba solo el primero y el último) cuyas
  // direcciones solo cambian en el número: los del medio se pueden sumar por número
  const hueco = huecosDe(listaActual());
  $('completar').hidden = !hueco;
  if (hueco) {
    $('completar').textContent = `Completar del ${hueco.desde} al ${hueco.hasta}`;
    $('completar').title = `En esta lista faltan ${plural(hueco.faltan, 'capítulo', 'capítulos')} entre el ${hueco.desde} y el ${hueco.hasta}. Las direcciones solo cambian en el número: tocá para sumarlos.`;
  }
  $('siguiente').hidden = $('todasLasPaginas').hidden = !actual?.siguiente;

  // Con tapas: si la página trae una imagen para buena parte de los renglones, la lista se
  // puede ver como un mosaico. El botón "Tapas" lo prende y lo apaga.
  const l = listaActual();
  const conImagen = l ? l.items.filter(i => i.imagen).length : 0;
  const hayTapas = conImagen >= 3 && conImagen >= l.items.length * 0.3;
  const mosaico = hayTapas && verTapas;
  $('verTapas').hidden = !hayTapas;
  $('verTapas').classList.toggle('on', mosaico);
  $('lista').classList.toggle('tapas', mosaico);

  // Lo que ya está en la carpeta, si es una lista de capítulos y se sabe de qué serie
  // (en la carpeta o en tu colección: "ya está"; o en el registro, aunque ya no esté: "ya lo bajaste")
  const tengo = enDisco && l && enDisco.clave === claveDisco() ? enDisco.tengo : null;
  const antes = tengo ? enDisco.bajados : new Map();
  $('enDisco').hidden = !tengo;
  if (tengo) {
    const total = l.items.filter(i => Number.isFinite(i.numero)).length;
    const otra = enDisco.carpetas.filter(n => n !== $('serie').value.trim());
    const falta = enDisco.cuantosFaltan ? ` Te faltan: ${enDisco.faltan}.` : '';
    $('enDiscoTexto').textContent = (!tengo.size && !antes.size ? `De ${$('serie').value.trim()} todavía no tenés ninguno de estos ${total}.`
      : !antes.size ? (enDisco.cuantosFaltan ? `Ya tenés ${tengo.size} de ${total}.${falta}` : `Ya tenés los ${total}.`)
      : `Ya tenés ${tengo.size} de ${total} en la carpeta, y ${antes.size === 1 ? 'otro ya lo bajaste antes (no está ahí)' : `otros ${antes.size} ya los bajaste antes (no están ahí)`}.${falta || ' No te falta ninguno.'}`) +
      (otra.length ? ` (Los encontré en «${otra.join('», «')}».)` : '') +
      (enDisco.vinculadas ? ' (Con una carpeta atada a mano.)' : '') +
      (enDisco.parecidas.length ? ` En tu colección hay algo de nombre parecido: «${enDisco.parecidas.map(p => p.nombre).join('», «')}».` : '') +
      // (0.12.0) Lo que está con páginas de menos cuenta como que falta
      (enDisco.incompletos.size ? ` Con páginas de menos: ${[...enDisco.incompletos].sort((a, b) => a - b).join(', ')} (cuenta${enDisco.incompletos.size === 1 ? '' : 'n'} como que falta${enDisco.incompletos.size === 1 ? '' : 'n'}).` : '');
    $('marcarFaltan').hidden = !enDisco.cuantosFaltan || (!tengo.size && !antes.size);
    // Atar una carpeta a esta serie (cuando se llama distinto) y seguirla
    const serie = $('serie').value.trim(), boton = (texto, title, alTocar) => { const b = el('button', { type: 'button', textContent: texto, title }); b.addEventListener('click', alTocar); return b; };
    const atar = async (carpeta) => { try { await mr.vincular(serie, carpeta); mirarDisco(); mirarTitulos(true); } catch (e) { estado('⚠️ ' + e.message, 'error'); } };
    const seguida = siguiendo.some(x => x.url === actual.url);
    // (sin los null: replaceChildren los escribiría como texto)
    $('enDiscoBotones').replaceChildren(...[
      // (0.12.0) Leer cada archivo de la serie por dentro: cuáles están rotos, cortos o incompletos
      tengo.size || enDisco.incompletos.size ? boton('Revisar carpeta', `Lee cada archivo de ${serie} (en la carpeta y en tu colección) y dice cuáles están rotos, cortos o incompletos`, () => revisarCarpeta(serie)) : null,
      ...enDisco.parecidas.map(p => boton(`Es «${p.nombre}»`, `Esa carpeta es ${serie}: de ahora en más se mira ahí lo que ya tenés`, () => atar(p.dir))),
      boton('Elegir su carpeta…', `Si ${serie} está en una carpeta que se llama de otra forma, elegila y queda atada a esta serie`, () => atar('')),
      enDisco.vinculadas ? boton('Quitar el vínculo', 'Dejar de mirar la carpeta atada a mano (no borra nada)', async () => { await mr.desvincular(serie); mirarDisco(); mirarTitulos(true); }) : null,
      actual.url ? boton(seguida ? '📌 Siguiendo' : '📌 Seguir esta serie', seguida ? 'Ya la seguís: tocá para dejar de seguirla' : 'La suma a "Siguiendo", para buscar lo nuevo de un toque',
        async () => { siguiendo = seguida ? await mr.dejarDeSeguir(actual.url) : await mr.seguirSerie({ url: actual.url, serie }); dibujarSiguiendo(); dibujar(); }) : null,
    ].filter(Boolean));
  }
  // En una lista de títulos: de cuáles ya tenés algo
  const tuyos = marcas && l && marcas.clave === claveTitulos() ? marcas.por : null;

  // Renglones, con un encabezado por volumen o saga cuando la página los separa
  const items = visibles(), filas = [];
  let seccion = null;
  for (const i of items) {
    if ((i.seccion || '') !== (seccion ?? '') && i.seccion) {
      const deLaSeccion = items.filter(x => x.seccion === i.seccion);
      const caja = el('input', { type: 'checkbox', checked: deLaSeccion.every(x => marcados.has(x.url)), hidden: !elegible });
      caja.addEventListener('change', () => { for (const x of deLaSeccion) caja.checked ? marcados.add(x.url) : marcados.delete(x.url); dibujar(); });
      filas.push(el('label', { className: 'seccion' }, caja, el('span', { className: 'txt', textContent: i.seccion }),
        el('span', { className: 'n', textContent: String(deLaSeccion.length) })));
    }
    seccion = i.seccion || '';
    const caja = elegible ? el('input', { type: 'checkbox', checked: marcados.has(i.url) }) : null;
    if (caja) caja.addEventListener('change', () => { caja.checked ? marcados.add(i.url) : marcados.delete(i.url); refrescar(); });
    const entrar = el('button', { type: 'button', className: 'entrar', textContent: '›', title: 'Abrir esta página' });
    // Al entrar a un título, su nombre se propone como serie
    const abrir = (e) => { e.preventDefault(); ir(i.url, ruta.length, false, l.tipo === 'titulos' ? i.texto : ''); };
    if (elegible) entrar.addEventListener('click', abrir);
    let tapa = null;
    if (mosaico) {
      // La tapa. En una lista de títulos, tocarla entra a ese título (la casilla queda para tildar)
      tapa = el('img', { className: 'tapa', alt: '' });
      ponerMiniatura(tapa, i.imagen);
    }
    const ya = !!tengo && tengo.has(i.numero), fecha = antes.get(i.numero), tuyo = tuyos?.get(i.url);
    const corto = !!tengo && !ya && enDisco.incompletos.has(i.numero);     // (0.12.0) está, pero con páginas de menos
    const otro = ya ? enDisco.enOtro.get(i.numero) : '';       // está, pero en otro formato que el tildado
    const marca = ya ? el('span', { className: 'esta', textContent: otro ? `✔ ya está en ${FORMATO[otro] || otro.toUpperCase()}` : '✔ ya está',
        title: 'Ya está en la carpeta o en tu colección' + (otro ? ', en otro formato que el que tenés tildado' : '') })
      : corto ? el('span', { className: 'esta incompleto', textContent: '⚠ incompleto',
          title: 'Está en la carpeta con páginas de menos: cuenta como que falta. Al bajarlo de nuevo, lo que ya tiene no se vuelve a pedir y el nuevo lo reemplaza cuando sale entero' })
      : fecha ? el('span', { className: 'esta antes', textContent: '✔ ya lo bajaste', title: `Lo bajaste el ${fecha}. Ya no está en la carpeta.` })
      : tuyo?.parecida ? el('span', { className: 'esta parecida', textContent: '≈ parecido', title: `En tu colección hay «${tuyo.parecida}»: puede ser lo mismo con otro nombre` })
      : tuyo ? el('span', { className: 'esta', textContent: tuyo.bajados ? `✔ ${plural(tuyo.bajados, 'bajado', 'bajados')}` : '✔ en tu colección',
          title: [tuyo.bajados ? `Ya bajaste ${plural(tuyo.bajados, 'capítulo', 'capítulos')} de este título` : '', tuyo.carpeta ? `Está en «${tuyo.carpeta}»` : ''].filter(Boolean).join('. ') })
      : null;
    // El nombre y, más apagado, lo demás que decía su tarjeta (tipo, estado, "204 caps"…)
    const fila = el('label', { className: 'fila' + (elegible ? '' : ' entra') + (ya || fecha || (tuyo && !tuyo.parecida) ? ' ya' : '') + (i.supuesto ? ' supuesto' : ''),
        title: mosaico ? [i.texto, i.detalle].filter(Boolean).join(' · ') : i.url }, caja, tapa,
      i.numero !== undefined && i.numero !== null ? el('span', { className: 'num', textContent: String(i.numero) }) : null,
      el('span', { className: 'txt' }, i.texto + (i.versiones > 1 ? ` (${i.versiones} versiones)` : ''), i.detalle ? el('span', { className: 'det', textContent: i.detalle }) : null), marca, entrar);
    if (!elegible) fila.addEventListener('click', abrir);        // todo el renglón (o la tarjeta) abre ese título
    filas.push(fila);
  }
  $('lista').replaceChildren(...filas);
  refrescar();
  pedirTapas($('lista'), actual?.url || '');
}

// ── Miniaturas ──
// Una imagen de la lista (una tapa, o una página al revisar un capítulo). Si ya se tiene la
// miniatura se pone; si no, queda anotada y se pide cuando quede a la vista (y un poco más
// allá): un catálogo puede tener cientos.
function ponerMiniatura(img, direccion) {
  const lista = miniaturas.get(direccion);
  if (typeof lista === 'string' && lista) img.src = lista;
  else if (direccion && lista !== '') img.dataset.tapa = direccion;
}
// `pagina` es de dónde salieron (para pedirlas como las pediría esa página). En la galería cada
// tapa puede venir de una página distinta del listado: ahí la dice la imagen misma (data-pagina).
// `alFallar` avisa cuando una no se pudo traer.
function pedirTapas(caja, pagina, alFallar) {
  const marco = caja.getBoundingClientRect();
  for (const img of caja.querySelectorAll('img[data-tapa]')) {
    const r = img.getBoundingClientRect();
    if (r.bottom < marco.top - 400 || r.top > marco.bottom + 400) continue;
    const de = img.dataset.tapa;
    delete img.dataset.tapa;
    let pedido = miniaturas.get(de);
    if (pedido === undefined) miniaturas.set(de, pedido = mr.tapa(de, img.dataset.pagina || pagina).catch(() => '').then((d) => { miniaturas.set(de, d); return d; }));
    Promise.resolve(pedido).then((d) => { if (d) img.src = d; else if (alFallar) alFallar(); });
  }
}
let avisoTapas = 0;
function alMoverLista() {
  clearTimeout(avisoTapas);
  avisoTapas = setTimeout(() => {
    pedirTapas($('lista'), actual?.url || '');
    if (revision) pedirTapas($('revLista'), revision.url);
  }, 120);
}

function refrescar() {
  const l = listaActual();
  const n = l ? l.items.filter(i => marcados.has(i.url)).length : 0;
  $('cuenta').textContent = !l ? '' : sePuedeTildar() ? `${plural(l.items.length, 'renglón', 'renglones')} · ${plural(n, 'marcado', 'marcados')}`
    : plural(l.items.length, l.tipo === 'filtros' ? 'filtro' : 'título', l.tipo === 'filtros' ? 'filtros' : 'títulos');
  const hayFormato = $('fPdf').checked || $('fCbz').checked || $('fImgs').checked;
  $('descargar').disabled = !n || !hayFormato;
  $('descargar').textContent = n ? `Descargar ${plural(n, 'capítulo', 'capítulos')}` : 'Descargar';
  $('capBajar').disabled = !hayFormato;
  $('revBajar').disabled = !hayFormato || !revision || !revision.elegidas.size;
}

const FORMATO = { pdf: 'PDF', cbz: 'CBZ', imgs: 'imágenes', 'pdf+cbz': 'PDF y CBZ', 'cbz+pdf': 'PDF y CBZ' };

// ── Lo que ya está en la carpeta ──
// De la lista de capítulos a la vista, cuáles ya se bajaron. Hace falta saber la serie (la del
// cuadro "Serie"): se mira su carpeta, con cualquier nombre de archivo que tengan adentro.
const claveDisco = () => `${listaId}|${$('serie').value.trim().toLowerCase()}|${$('fPdf').checked}${$('fCbz').checked}${$('fImgs').checked}|${$('carpeta').textContent}`;
let avisoDisco = 0;
function mirarDisco(pausa = 0) {
  clearTimeout(avisoDisco);
  avisoDisco = setTimeout(async () => {
    const l = listaActual(), serie = $('serie').value.trim(), clave = claveDisco();
    const numeros = l && l.tipo === 'capitulos' ? l.items.map(i => i.numero).filter(Number.isFinite) : [];
    if (!serie || !numeros.length) { if (enDisco) { enDisco = null; dibujar(); } return; }
    try {
      const r = await mr.disco({ serie, numeros, formatos: opciones().formatos });
      avisarCarpetas(r.sinMirar);
      if (clave !== claveDisco()) return;            // mientras tanto cambió la lista o la serie
      enDisco = { clave, tengo: new Set(r.tengo), enOtro: new Map(r.enOtro.map(o => [o.numero, o.formato])), bajados: new Map(r.bajados.map(b => [b.numero, b.fecha])), parecidas: r.parecidas || [], vinculadas: r.vinculadas || 0, faltan: r.faltan, cuantosFaltan: r.cuantosFaltan, carpetas: r.carpetas,
                  incompletos: new Set(r.incompletos || []) };
      dibujar();
    } catch {}
  }, pausa);
  mirarTitulos();
}

// En una lista de títulos (un catálogo), de cuáles ya tenés algo: capítulos que bajaste con
// el programa (el registro) o una carpeta con ese nombre en tu colección.
let marcas = null;          // { clave, por: Map(dirección → { bajados, carpeta }) }
const claveTitulos = () => { const l = listaActual(); return `${listaId}|${l ? l.items.length : 0}|${$('carpeta').textContent}`; };
async function mirarTitulos(deNuevo = false) {
  const l = listaActual(), clave = claveTitulos();
  if (!l || l.tipo !== 'titulos' || (!deNuevo && marcas && marcas.clave === clave)) return;
  try {
    const r = await mr.titulos({ nombres: l.items.map(i => i.texto) });
    if (clave !== claveTitulos()) return;
    marcas = { clave, por: new Map(l.items.map((i, k) => [i.url, r[k]]).filter(([, m]) => m)) };
    if (marcas.por.size) dibujar();
  } catch {}
}

// ── Guardar ──
const opciones = () => ({
  serie: $('serie').value.trim(),
  formatos: { pdf: $('fPdf').checked, cbz: $('fCbz').checked, imgs: $('fImgs').checked },
  saltear: $('saltear').checked,
});

async function encolar(items) {
  try {
    await mr.descargar(items, opciones());
    estado(`${plural(items.length, 'capítulo agregado', 'capítulos agregados')} a la cola.`, 'bien');
  } catch (e) {
    estado('⚠️ ' + e.message, 'error');
  }
}

// ── Revisar las páginas de un capítulo ──
// Muestra todas las imágenes que encontró en el capítulo, con lo que el filtro dejaría afuera
// por publicidad ya destildado y dicho por qué. Un toque sobre una imagen la saca o la pone:
// así se rescata una página que tomó por aviso y se saca un aviso que no detectó.
async function revisarPaginas() {
  if (ocupado || !actual?.capitulo) return;
  ocupado = true;
  $('capRevisar').disabled = true;
  estado('Buscando las páginas del capítulo…', 'trabajando');
  try {
    const url = actual.url, r = await mr.paginas(url);
    // (fase 2) Sin imágenes el panel se abre igual, con "Cargar a mano" a la vista: es para cuando no se encuentran
    revision = { url, info: r, paginas: r.paginas, elegidas: new Set(r.paginas.filter(p => !p.motivo).map(p => p.url)), total: r.total || 0, como: r.como || '',
                 esperoAlVerificar: !!r.esperoAlVerificar };      // (0.12.4) las que faltan no se pudieron probar: el sitio pidió esperar
    $('explorador').classList.add('revisando');
    $('revMano').open = !r.paginas.length;
    $('revManoMsg').textContent = $('revManoMsg').dataset.inicial || $('revManoMsg').textContent;
    dibujarRevision();
    if (!r.paginas.length) estado('No encontré imágenes en esta página: podés cargarlas a mano (carpeta, total, desde y hasta).', 'error');
    else estado('Estas son todas las imágenes del capítulo. Las apagadas no se guardan: tocá una para cambiarla.', 'bien');
  } catch (e) {
    estado('⚠️ ' + e.message, 'error');
  } finally {
    ocupado = false;
    $('capRevisar').disabled = false;
  }
}
function dibujarRevision() {
  $('revision').hidden = !revision;
  if (!revision) return;
  const { paginas, elegidas } = revision;
  const avisos = paginas.filter(p => p.motivo).length;
  // (fase 2) El hueco ("el lector dice 18 y encontré 12") y de dónde salieron las que el lector no mostraba
  const encontradas = paginas.filter(p => !p.motivo).length;
  $('revCuenta').textContent = `${elegidas.size} de ${plural(paginas.length, 'imagen', 'imágenes')}` + (avisos ? ` · ${plural(avisos, 'tomada por publicidad', 'tomadas por publicidad')}` : '') +
    (revision.total > encontradas ? ` · el lector dice ${revision.total} y encontré ${encontradas}` +
      // (0.12.4) si las que faltan no se pudieron probar porque el sitio pidió esperar, se dice: no es que no existan
      (revision.esperoAlVerificar ? ' · no pude probar las que faltan: el sitio pidió esperar (no quiere decir que no existan)' : '') : '') +
    (revision.como ? ` · salieron de ${revision.como}` : '');
  let pagina = 0;
  $('revLista').replaceChildren(...paginas.map((p) => {
    const va = elegidas.has(p.url);
    const img = el('img', { alt: '' });
    ponerMiniatura(img, p.url);
    const b = el('button', { type: 'button', className: 'pag' + (va ? ' va' : ''), title: (p.motivo ? `El filtro la tomó por publicidad: ${p.motivo}. ` : '') + (va ? 'Tocá para sacarla.' : 'Tocá para ponerla.') },
      img, el('span', { className: 'pag-n', textContent: va ? String(++pagina) : '✕' }),
      p.motivo ? el('span', { className: 'pag-m', textContent: p.motivo }) : null);
    b.addEventListener('click', () => { va ? elegidas.delete(p.url) : elegidas.add(p.url); dibujarRevision(); });
    return b;
  }));
  $('revBajar').textContent = `Descargar ${plural(elegidas.size, 'página', 'páginas')}`;
  refrescar();
  pedirTapas($('revLista'), revision.url);
}
// (fase 2) "Cargar a mano": arma la lista con el molde y la deja para revisar; no baja nada hasta "Descargar"
async function armarRevisionAMano() {
  if (!revision) return;
  const msg = $('revManoMsg');
  if (!msg.dataset.inicial) msg.dataset.inicial = msg.textContent;
  try {
    const r = await mr.aMano({ carpeta: $('revManoCarpeta').value, total: $('revManoTotal').value, desde: $('revManoDesde').value, hasta: $('revManoHasta').value,
      conocidas: revision.paginas.map(p => p.url) });
    if (r.error) { msg.textContent = '⚠️ ' + r.error; return; }
    revision.paginas = r.urls.map(url => ({ url, ancho: 0, alto: 0, motivo: '' }));
    revision.elegidas = new Set(r.urls);
    revision.total = r.total;
    revision.como = 'la secuencia cargada a mano';
    revision.esperoAlVerificar = false;              // (0.12.4: lo cargado a mano no se verificó)
    msg.textContent = `Armé ${plural(r.urls.length, 'página', 'páginas')}: ${r.urls[0].split('/').pop()} … ${r.urls[r.urls.length - 1].split('/').pop()}. Revisalas antes de descargar.`;
    dibujarRevision();
  } catch (e) { msg.textContent = '⚠️ ' + e.message; }
}
function cerrarRevision() {
  revision = null;
  $('explorador').classList.remove('revisando');
  $('revision').hidden = true;
}
async function bajarRevision() {
  if (!revision || !revision.elegidas.size) return;
  const { url, info, paginas, elegidas } = revision;
  await encolar([{ url, texto: info.nombre, numero: info.capitulo?.numero ?? null, paginas: paginas.filter(p => elegidas.has(p.url)).map(p => p.url),
    info: { capitulo: info.capitulo, nombre: info.nombre, clave: info.clave, titulo: info.titulo, faltantes: info.faltantes } }]);
  cerrarRevision();
}

// ── Cola ──
const ACTIVOS = new Set(['abriendo', 'buscando páginas', 'bajando']);
const SIN_TERMINAR = new Set(['falló', 'incompleto', 'cancelado']);
const ICONO = { 'en cola': '⏸', abriendo: '⏳', 'buscando páginas': '⏳', bajando: '⏳', listo: '✅', 'ya estaba': '✔', incompleto: '⚠️', 'falló': '⚠️', cancelado: '✖',
                'pausado por espacio': '💾' };
function dibujarCola() {
  const activas = tareas.filter(t => t.estado === 'en cola' || t.estado === 'pausado por espacio' || ACTIVOS.has(t.estado)).length;
  const aReintentar = tareas.filter(t => SIN_TERMINAR.has(t.estado)).length;
  $('colaCuenta').textContent = tareas.length ? `${tareas.length - activas} de ${tareas.length}` : '';
  $('cancelar').disabled = !activas;
  $('limpiar').disabled = tareas.length === activas;
  $('reintentar').disabled = !aReintentar;
  $('reintentar').textContent = aReintentar ? `Reintentar ${plural(aReintentar, 'que falló', 'que fallaron')}` : 'Reintentar lo que falló';
  if (!tareas.length) return $('cola').replaceChildren(el('div', { className: 'vacio', textContent: 'Todavía no hay nada en la cola.' }));
  $('cola').replaceChildren(...tareas.map(t => {
    const clase = ACTIVOS.has(t.estado) ? 'activa' : t.estado === 'listo' || t.estado === 'ya estaba' ? 'listo' : t.estado === 'en cola' ? ''
      : t.estado === 'pausado por espacio' ? 'pausa' : 'mal';
    const detalle = t.estado === 'listo' ? t.detalle : t.estado === 'ya estaba' ? 'ya estaba' : t.detalle ? `${t.estado}: ${t.detalle}` : t.estado;
    const nombre = t.nombre || (t.numero !== null ? `${t.numero} · ` : '') + (t.texto || t.url);
    return el('div', { className: 'tarea ' + clase, title: t.url },
      el('div', { className: 't-nombre', textContent: nombre }),
      el('div', { className: 't-estado', textContent: `${ICONO[t.estado] || ''} ${detalle}` }));
  }));
  const enCurso = $('cola').querySelector('.tarea.activa');
  if (enCurso) enCurso.scrollIntoView({ block: 'nearest' });
}

// ── Pegar links ──
async function usarLinks() {
  try {
    const desde = parseFloat($('linksDesde').value);
    const r = await mr.links($('links').value, $('linksModo').value, isNaN(desde) ? 1 : desde);
    if (!r.items.length) return estado('No encontré ningún link en lo que pegaste.', 'error');
    const items = r.items.map(i => ({ url: i.url, texto: i.title || i.url, numero: i.numero, seccion: '' }));
    const a = items[0].numero, b = items[items.length - 1].numero, n = items.length;
    const como = { label: 'con el número escrito adelante de cada link', link: 'con el número que trae cada link',
                   order: `numerados en el orden en que los pegaste, desde ${a}`, reverse: `numerados del último al primero, desde ${a}` }[r.how];
    const tengo = new Set(items.map(i => i.numero)), faltan = [];
    if (r.how === 'label' || r.how === 'link') for (let k = Math.ceil(a); k <= b && faltan.length <= 12; k++) if (!tengo.has(k)) faltan.push(k);
    cerrarRevision();
    proponerSerie('');                             // los links pueden ser de otra serie: la puesta sola se va
    ruta = [{ url: '', titulo: 'Links pegados' }];
    mostrar({ url: '', titulo: 'Links pegados', capitulo: null, siguiente: '', mensaje: true,
              listas: [{ tipo: 'capitulos', id: 'pegados', nombre: 'pegados', items }] }, true);
    estado(`Tomé ${plural(n, 'link', 'links')}: ${n === 1 ? `capítulo ${a}` : `capítulos ${a} a ${b}`}, ${como}.` +
      (faltan.length && faltan.length <= 12 ? ` En el medio falta${faltan.length === 1 ? '' : 'n'}: ${faltan.join(', ')}.` : '') +
      (r.dup ? ` ${plural(r.dup, 'repetido no entró', 'repetidos no entraron')}.` : '') +
      ($('serie').value.trim() ? '' : ' Escribí el nombre de la serie a la derecha.'), 'bien');
    $('pegar').hidden = true;
    if (!$('serie').value.trim()) $('serie').focus();
  } catch (e) {
    estado('⚠️ ' + e.message, 'error');
  }
}

// ── Direcciones recientes ──
// Las últimas que se analizaron a mano: se ofrecen al escribir en el cuadro de arriba y, antes
// de analizar nada, en una lista para tocar.
function mostrarRecientes(lista) {
  recientes = Array.isArray(lista) ? lista : [];
  $('recientes').replaceChildren(...recientes.map(r => el('option', { value: r.url, label: r.titulo || '' })));
  $('inicioLista').replaceChildren(...recientes.map(r => {
    const b = el('button', { type: 'button', className: 'reciente', title: r.url },
      el('span', { className: 'g-nombre', textContent: r.titulo || sinProtocolo(r.url) }), el('span', { className: 'g-datos', textContent: sinProtocolo(r.url) }));
    b.addEventListener('click', () => { $('url').value = r.url; ir(r.url, 0, true, '', true); });
    return b;
  }));
  $('inicio').hidden = !!actual || !recientes.length;
}

// ── Favoritos ──
// Tu lista de direcciones (sitios, catálogos, series). Se cargan pegando un link o muchos en el
// cuadro del panel, y tocar uno lo analiza como si lo pegaras arriba.
let guardados = [];
let quitarTodosArmado = 0;        // "Quitar todos" pide un segundo toque: este es el temporizador que lo desarma
const sinProtocolo = (u) => String(u).replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '');
function avisoGuardados(texto, clase = '') {
  $('guardadosMsg').textContent = texto;
  $('guardadosMsg').className = 'tenue' + (clase ? ' ' + clase : '');
}
function dibujarGuardados() {
  // Filtros: texto, tipo (manga o cómics) e idioma. Los tres se suman.
  const q = $('guardadosFiltro').value.trim().toLowerCase(), tipo = $('guardadosTipo').value, idioma = $('guardadosIdioma').value;
  const ver = guardados.filter(s => (!q || `${s.nombre} ${s.url} ${s.descripcion || ''} ${s.resumen || ''}`.toLowerCase().includes(q)) &&
    (!tipo || (tipo === 'manga' ? s.manga : s.comics)) &&
    (!idioma || (idioma === 'otro' ? !(s.idiomas || []).length : (s.idiomas || []).includes(idioma))));
  const filtrando = !!(q || tipo || idioma);
  $('verGuardados').textContent = guardados.length ? `⭐ Favoritos (${guardados.length})` : '⭐ Favoritos';
  $('guardadosCuenta').textContent = filtrando ? `${ver.length} de ${guardados.length}` : plural(guardados.length, 'favorito', 'favoritos');
  $('guardadosBarra').hidden = !guardados.length;
  $('guardadosLista').replaceChildren(...(ver.length ? ver.map(s => {
    const abrir = el('button', { type: 'button', className: 'g-abrir', title: `Analizar ${s.url}` },
      el('span', { className: 'g-nombre', textContent: s.nombre }),
      el('span', { className: 'g-datos', textContent: sinProtocolo(s.url) + (s.descripcion ? ' · ' + s.descripcion : '') }),
      s.resumen ? el('span', { className: 'g-tipo', textContent: s.resumen }) : null);
    abrir.addEventListener('click', () => { $('guardados').hidden = true; $('url').value = s.url; ir(s.url, 0, true); });
    const quitar = el('button', { type: 'button', className: 'g-quitar', textContent: '✕', title: 'Quitar de favoritos' });
    quitar.addEventListener('click', async () => { guardados = await mr.quitarLinks([s.url]); dibujarGuardados(); });
    return el('div', { className: 'guardado' }, abrir, quitar);
  }) : [el('div', { className: 'vacio', textContent: guardados.length ? 'Ninguno coincide con lo que buscás.'
    : 'Todavía no tenés favoritos. Pegá un link o muchos en el cuadro de arriba y quedan guardados.' })]));
}
// Guarda la dirección del cuadro de arriba, con el título de la página si ya se analizó
async function guardarActual() {
  let url = $('url').value.trim();
  if (!url) return avisoGuardados('Escribí o pegá una dirección en el cuadro de arriba.', 'error');
  if (!/^[a-z][a-z0-9+.-]*:/i.test(url)) url = 'https://' + url;
  const nombre = actual && actual.url === url ? (actual.titulo || '') : '';
  try {
    const r = await mr.guardarLinks({ sitio: { nombre, url } });
    guardados = r.lista;
    dibujarGuardados();
    avisoGuardados(r.agregados ? 'Guardada en favoritos.' : 'Esa dirección ya estaba en tus favoritos.', r.agregados ? 'bien' : '');
  } catch (e) {
    avisoGuardados('⚠️ ' + e.message, 'error');
  }
}
// Guarda en favoritos los links del cuadro: uno o muchos, escritos como vengan. Si se pudo
// guardar alguno (o ya estaban todos), el cuadro queda vacío para pegar otra tanda.
async function agregarLista() {
  if (!$('listaLinks').value.trim()) return avisoGuardados('Pegá un link o muchos en el cuadro.', 'error');
  try {
    const r = await mr.guardarLinks({ texto: $('listaLinks').value });
    guardados = r.lista;
    $('listaLinks').value = '';
    $('guardadosFiltro').value = $('guardadosTipo').value = $('guardadosIdioma').value = '';
    dibujarGuardados();
    avisoGuardados((r.agregados ? `Guardé ${plural(r.agregados, 'link', 'links')} en favoritos.` : 'No guardé ninguno.') +
      (r.repetidos ? ` ${plural(r.repetidos, 'ya estaba o venía repetido', 'ya estaban o venían repetidos')}.` : ''), r.agregados ? 'bien' : '');
  } catch (e) {
    avisoGuardados('⚠️ ' + e.message, 'error');           // el texto queda en el cuadro, para corregirlo
  }
}
function quitarTodos() {
  clearTimeout(quitarTodosArmado);
  if ($('quitarTodos').dataset.armado) {
    delete $('quitarTodos').dataset.armado;
    $('quitarTodos').textContent = 'Quitar todos';
    mr.quitarLinks('todos').then((l) => {
      guardados = l;
      $('guardadosFiltro').value = $('guardadosTipo').value = $('guardadosIdioma').value = '';
      dibujarGuardados();
      avisoGuardados('Quité todos los favoritos.');
    });
    return;
  }
  $('quitarTodos').dataset.armado = '1';
  $('quitarTodos').textContent = `¿Quitar los ${guardados.length}? Tocá de nuevo`;
  quitarTodosArmado = setTimeout(() => { delete $('quitarTodos').dataset.armado; $('quitarTodos').textContent = 'Quitar todos'; }, 4000);
}

// ── Historial ──
// El registro de lo que se bajó con el programa, por serie. Sigue ahí aunque muevas o borres
// los archivos: sirve para acordarse de qué ya se bajó cuando se lo vuelve a encontrar.
let historial = [];
function dibujarHistorial() {
  const q = $('historialFiltro').value.trim().toLowerCase();
  const ver = historial.filter(s => !q || s.serie.toLowerCase().includes(q));
  const total = historial.reduce((n, s) => n + s.cuantos, 0);
  $('verHistorial').textContent = historial.length ? `🗂 Historial (${historial.length})` : '🗂 Historial';
  $('historialCuenta').textContent = !historial.length ? '' : q ? `${ver.length} de ${plural(historial.length, 'serie', 'series')}`
    : `${plural(historial.length, 'serie', 'series')} · ${plural(total, 'capítulo', 'capítulos')}`;
  $('historialLista').replaceChildren(...(ver.length ? ver.map(s => {
    const datos = plural(s.cuantos, 'capítulo', 'capítulos') + (s.desde === null ? '' : s.desde === s.hasta ? ` · el ${s.desde}` : ` · del ${s.desde} al ${s.hasta}`) +
      (s.faltan ? ` · en el medio faltan: ${s.faltan}` : '') + (s.incompletos ? ` · ${plural(s.incompletos, 'incompleto', 'incompletos')}` : '') + ` · el último, el ${s.ultima}`;
    const quitar = el('button', { type: 'button', className: 'g-quitar', textContent: '✕', title: 'Quitar esta serie del registro (no borra ningún archivo)' });
    quitar.addEventListener('click', async () => { historial = await mr.quitarDelRegistro(s.clave); dibujarHistorial(); mirarDisco(); mirarTitulos(true); });
    // (0.12.0) Revisar los archivos de esta serie por dentro
    const revisar = el('button', { type: 'button', className: 'g-revisar', textContent: 'Revisar carpeta', title: `Lee cada archivo de ${s.serie} (en la carpeta y en tu colección) y dice cuáles están rotos, cortos o incompletos` });
    revisar.addEventListener('click', () => revisarCarpeta(s.serie));
    return el('div', { className: 'guardado' },
      el('div', { className: 'g-abrir' }, el('span', { className: 'g-nombre', textContent: s.serie }), el('span', { className: 'g-datos', textContent: datos })), revisar, quitar);
  }) : [el('div', { className: 'vacio', textContent: historial.length ? 'Ninguna serie coincide con lo que buscás.'
    : 'Todavía no bajaste nada con el programa. Lo que bajes queda anotado acá.' })]));
}
async function cargarHistorial() {
  try { historial = await mr.registro(); } catch { historial = []; }
  dibujarHistorial();
}

// ── Revisar carpeta (0.12.0) ──
// Lee cada archivo de una serie (en la carpeta, en tu colección y en las carpetas atadas a mano) y lista los
// que están rotos, cortos o incompletos: de cada uno, "Bajar lo que falta" (vuelve a abrir su capítulo, baja
// solo las páginas que no tiene y lo reemplaza cuando el nuevo sale entero) y "Marcar incompleto". Lo ya
// revisado que no cambió no se vuelve a leer, salvo con "Revisar todo de nuevo".
let revCarpeta = null;          // { serie, revisando, avance, resultado, error, enCola: Set(rutas) }
const ESTADO_ARCHIVO = { roto: '✖ roto', corto: '⚠ corto', incompleto: '⚠ incompleto' };
async function revisarCarpeta(serie, deNuevo = false) {
  serie = String(serie || '').trim();
  if (!serie || (revCarpeta && revCarpeta.revisando)) return;
  $('pegar').hidden = $('guardados').hidden = $('historial').hidden = $('siguiendo').hidden = true;
  $('revCarpeta').hidden = false;
  const rc = revCarpeta = { serie, revisando: true, avance: null, resultado: null, error: '', enCola: new Set() };
  dibujarRevCarpeta();
  try { rc.resultado = await mr.revisarCarpeta({ serie, deNuevo }); }
  catch (e) { rc.error = e.message; }
  rc.revisando = false;
  if (revCarpeta === rc) dibujarRevCarpeta();
}
function dibujarRevCarpeta() {
  const rc = revCarpeta;
  if (!rc) return;
  $('rcTitulo').textContent = `Revisar carpeta: ${rc.serie}`;
  $('rcCancelar').hidden = !rc.revisando;
  $('rcDeNuevo').hidden = rc.revisando;
  const r = rc.resultado;
  const aBajar = r ? r.problemas.filter(p => p.url && !rc.enCola.has(p.ruta)) : [];
  $('rcBajarTodo').hidden = rc.revisando || aBajar.length < 2;
  $('rcBajarTodo').textContent = `Bajar lo que falta de los ${aBajar.length}`;
  if (rc.revisando) {
    $('rcCuenta').textContent = rc.avance ? `Leyendo ${rc.avance.hechos} de ${rc.avance.total}: ${rc.avance.archivo}` : 'Buscando los archivos de la serie…';
    $('rcLista').replaceChildren();
    return;
  }
  if (rc.error || !r) { $('rcCuenta').textContent = '⚠️ ' + (rc.error || 'No se pudo revisar'); $('rcLista').replaceChildren(); return; }
  $('rcCuenta').textContent = !r.total ? `No encontré archivos de ${rc.serie} en la carpeta ni en tu colección.`
    : `${plural(r.total, 'archivo', 'archivos')}: ${plural(r.bien, 'bien', 'bien')}` + (r.problemas.length ? `, ${plural(r.problemas.length, 'con problemas', 'con problemas')}` : '') +
      (r.desconocidos ? `, ${plural(r.desconocidos, 'que no sé revisar (CBR u otro formato)', 'que no sé revisar (CBR u otro formato)')}` : '') + '.' +
      (r.cortada ? ` Corté la revisión: revisé ${r.revisados}.` : '') +
      (r.leidos < r.revisados ? ` (Leí ${r.leidos}; los demás ya estaban revisados y no cambiaron.)` : '');
  $('rcLista').replaceChildren(...r.problemas.map(p => {
    const datos = `${ESTADO_ARCHIVO[p.estado] || p.estado}: ${p.detalle}` + (p.url ? '' : ' · no sé de dónde se bajó: no lo puedo completar');
    const acciones = [];
    if (rc.enCola.has(p.ruta)) acciones.push(el('span', { className: 'rc-encola', textContent: '✔ en la cola' }));
    else if (p.url) {
      const b = el('button', { type: 'button', className: 'rc-accion main', textContent: 'Bajar lo que falta', title: `Vuelve a abrir ${p.url}, baja solo las páginas que no tiene y lo reemplaza cuando el nuevo sale entero` });
      b.addEventListener('click', () => bajarLoQueFaltaDe([p]));
      acciones.push(b);
    }
    if (p.estado !== 'incompleto' && !p.marcado) {
      const m = el('button', { type: 'button', className: 'rc-accion', textContent: 'Marcar incompleto', title: 'Le pone «(incompleto)» en el nombre (si así está en Ajustes) y lo anota así: saltear deja de darlo por bajado' });
      m.addEventListener('click', () => marcarIncompletoDe(p));
      acciones.push(m);
    }
    return el('div', { className: 'guardado' },
      el('div', { className: 'g-abrir', title: p.ruta }, el('span', { className: 'g-nombre', textContent: p.nombre }), el('span', { className: 'g-datos ' + p.estado, textContent: datos })), ...acciones);
  }));
}
async function bajarLoQueFaltaDe(lista) {
  const rc = revCarpeta;
  if (!rc || !lista.length) return;
  try {
    await mr.bajarLoQueFalta(lista.map(p => ({ ruta: p.ruta, tipo: p.tipo, url: p.url, serie: rc.serie, numero: p.numero })));
    for (const p of lista) rc.enCola.add(p.ruta);
    dibujarRevCarpeta();
  } catch (e) {
    $('rcCuenta').textContent = '⚠️ ' + e.message;
  }
}
async function marcarIncompletoDe(p) {
  const rc = revCarpeta;
  if (!rc) return;
  try {
    const nueva = await mr.marcarIncompleto({ ruta: p.ruta, serie: rc.serie, numero: p.numero, paginas: p.paginas });
    p.nombre = p.nombre.replace(/[^/]*$/, String(nueva).split(/[\\/]/).pop());
    p.ruta = nueva;
    p.marcado = true;
    dibujarRevCarpeta();
    mirarDisco();
    cargarHistorial();
  } catch (e) {
    $('rcCuenta').textContent = '⚠️ ' + e.message;
  }
}
mr.alRevisarCarpeta((d) => { if (revCarpeta && revCarpeta.revisando && d) { revCarpeta.avance = d; dibujarRevCarpeta(); } });

// ── La pausa por espacio y Ajustes (0.12.0) ──
function mostrarPausa(d) {
  $('colaPausa').hidden = !d;
  $('colaPausaTexto').textContent = d ? d.texto : '';
}
let crudoVisto = null;             // (fase 2) lo último que se supo del crudo: para preguntar antes de borrar el de los incompletos
async function verCrudo(msg = '') {
  try {
    const c = await mr.crudo.ver();
    $('ajCrudo').textContent = c.capitulos ? `${c.texto} de ${plural(c.capitulos, 'capítulo', 'capítulos')}` + (c.protegidos ? ` (${plural(c.protegidos, 'en la cola o incompleto: ese no se borra', 'en la cola o incompletos: esos no se borran')})` : '')
      : 'vacío';
    // (fase 2: también con solo crudo de incompletos, que se puede borrar si se confirma)
    $('ajBorrarCrudo').disabled = !c.capitulos || (c.capitulos === c.protegidos && !c.incompletos);
    crudoVisto = c;
  } catch (e) {
    $('ajCrudo').textContent = '⚠️ ' + e.message;
  }
  $('ajCrudoMsg').textContent = msg;
}

// ── Siguiendo ──
// Las series que seguís. "Buscar lo nuevo" abre la página de cada una (de a una, con una pausa)
// y dice qué capítulos hay que no tenés; desde ahí se bajan de un toque.
let siguiendo = [];
let buscandoNuevo = false;
function dibujarSiguiendo() {
  const conNuevos = siguiendo.filter(x => x.nuevos > 0);
  $('verSiguiendo').textContent = siguiendo.length ? `📌 Siguiendo (${siguiendo.length})` : '📌 Siguiendo';
  $('buscarNuevo').disabled = buscandoNuevo || !siguiendo.length;
  $('bajarNuevo').hidden = conNuevos.length < 2;
  $('siguiendoLista').replaceChildren(...(siguiendo.length ? siguiendo.map(x => {
    const datos = x.error ? '⚠️ ' + x.error : !x.revisada ? 'Todavía no se buscó'
      : x.enCola ? `${plural(x.enCola, 'capítulo', 'capítulos')} en la cola`
      : x.nuevos ? `${plural(x.nuevos, 'nuevo', 'nuevos')}: ${x.rango}` + (x.huecos ? ` · más atrás faltan: ${x.huecos}` : '')
      : `Al día (tenés ${x.tengo} de ${x.cuantos})` + (x.huecos ? ` · más atrás faltan: ${x.huecos}` : '');
    const abrir = el('button', { type: 'button', className: 'g-abrir', title: `Abrir ${x.url}` },
      el('span', { className: 'g-nombre', textContent: x.serie }), el('span', { className: 'g-datos' + (x.nuevos ? ' nuevo' : ''), textContent: datos }));
    abrir.addEventListener('click', () => { $('siguiendo').hidden = true; $('url').value = x.url; ir(x.url, 0, false, x.serie); });
    const bajar = x.nuevos ? el('button', { type: 'button', className: 'g-bajar', textContent: `Bajar ${x.nuevos}` }) : null;
    if (bajar) bajar.addEventListener('click', () => bajarLoNuevo(x.url));
    const quitar = el('button', { type: 'button', className: 'g-quitar', textContent: '✕', title: 'Dejar de seguirla' });
    quitar.addEventListener('click', async () => { siguiendo = await mr.dejarDeSeguir(x.url); dibujarSiguiendo(); if (actual) dibujar(); });
    return el('div', { className: 'guardado' }, abrir, bajar, quitar);
  }) : [el('div', { className: 'vacio', textContent: 'Todavía no seguís ninguna serie. Abrí la página de una serie y tocá "Seguir esta serie".' })]));
}
async function buscarLoNuevo() {
  if (buscandoNuevo || ocupado || !siguiendo.length) return;
  buscandoNuevo = ocupado = true;
  $('siguiendoMsg').textContent = 'Buscando…';
  dibujarSiguiendo();
  try {
    siguiendo = await mr.buscarNovedades();
    const n = siguiendo.reduce((t, x) => t + (x.nuevos || 0), 0), mal = siguiendo.filter(x => x.error).length;
    $('siguiendoMsg').textContent = (n ? `Hay ${plural(n, 'capítulo nuevo', 'capítulos nuevos')}.` : 'No hay nada nuevo.') + (mal ? ` ${plural(mal, 'serie no se pudo mirar', 'series no se pudieron mirar')}.` : '');
  } catch (e) {
    $('siguiendoMsg').textContent = '⚠️ ' + e.message;
  }
  buscandoNuevo = ocupado = false;
  dibujarSiguiendo();
}
async function bajarLoNuevo(url) {
  try {
    const r = await mr.bajarNovedades(url || '');
    siguiendo = r.seguidas;
    $('siguiendoMsg').textContent = `${plural(r.encolados, 'capítulo agregado', 'capítulos agregados')} a la cola.`;
  } catch (e) {
    $('siguiendoMsg').textContent = '⚠️ ' + e.message;
  }
  dibujarSiguiendo();
}

// Aviso de carpetas que no están a la vista: sin ellas, lo que ya tenés no aparece marcado
function avisarCarpetas(lista) {
  const faltan = lista || [];
  $('avisoCarpetas').hidden = !faltan.length;
  $('avisoCarpetas').textContent = !faltan.length ? '' : `⚠️ No puedo ver ${faltan.length === 1 ? 'esta carpeta' : 'estas carpetas'}: ${faltan.join(' · ')}. ` +
    'Si están en Google Drive o en otro disco, abrilo o conectalo. Mientras tanto, lo que tengas ahí no aparece marcado y podrías bajarlo de nuevo.';
}

// (0.10.4) Se abrió el programa otra vez con el proxy de prueba (MR_PROXY o --proxy=) mientras esta
// ventana estaba abierta sin él (o con otro): esta ventana no pasa por ese proxy. Lo dice, con el
// botón para cerrar y abrir de nuevo con él.
mr.alPedirProxy(({ proxy, actual }) => {
  $('avisoProxyTexto').textContent = `⚠️ Se abrió el programa con el proxy de prueba (${proxy}), pero esta ventana ya estaba abierta ` +
    (actual ? `con otro (${actual})` : 'sin él') + ': lo que bajes desde acá no pasa por ese proxy.';
  $('avisoProxy').hidden = false;
});
$('reabrirProxy').addEventListener('click', async () => {
  $('reabrirProxy').disabled = true;
  try { await mr.reabrirConProxy(); } catch (e) { $('avisoProxyTexto').textContent = '⚠️ ' + e.message; $('reabrirProxy').disabled = false; }
});

// ── Tu colección ──
// Otras carpetas donde mirar lo que ya tenés, además de la de descargas: donde guardás tus
// mangas, cómics o libros (por ejemplo, la carpeta de Google Drive de tu máquina).
function dibujarBibliotecas(lista) {
  $('bibliotecas').replaceChildren(...(lista || []).map(c => {
    const quitar = el('button', { type: 'button', className: 'g-quitar', textContent: '✕', title: 'Dejar de mirar esta carpeta (no borra nada)' });
    quitar.addEventListener('click', async () => { dibujarBibliotecas(await mr.quitarBiblioteca(c)); mirarDisco(); mirarTitulos(true); });
    return el('div', { className: 'biblioteca' }, el('span', { textContent: c, title: c }), quitar);
  }));
}
// ── Nombres y sagas ──
// La plantilla se guarda al escribirla, y debajo se ve cómo quedaría un capítulo bajado desde
// una lista (con su tomo y su nombre) y uno suelto.
let avisoPlantilla = 0;
async function verPlantilla(guardar) {
  const texto = $('plantilla').value.trim();
  try {
    const v = await mr.vistaPlantilla(texto);
    if (guardar) await mr.guardarConfig({ plantilla: texto === v.predeterminada ? '' : texto });
    $('plantillaVista').replaceChildren(
      el('div', {}, el('span', { className: 'tenue', textContent: 'De una lista: ' }), v.lista + '.pdf'),
      el('div', {}, el('span', { className: 'tenue', textContent: 'Suelto: ' }), v.suelto + '.pdf'));
    $('plantillaAviso').textContent = [
      v.choca ? '⚠️ Sin {numero} ni {titulo}, todos los capítulos de una serie se llamarían igual.' : '',
      v.raros.length ? `⚠️ No conozco ${v.raros.join(', ')}: va a quedar escrito tal cual en el nombre.` : '',
    ].filter(Boolean).join('\n');
  } catch {}
}
async function guardarSagas() {
  const texto = $('sagas').value;
  try {
    const r = await mr.revisarSagas(texto);
    await mr.guardarConfig({ sagasTexto: texto });
    $('sagasMsg').textContent = (r.series ? `Guardadas: ${plural(r.series, 'serie', 'series')}.` : 'Sin sagas propias.') +
      (r.errores.length ? ` No entendí: ${r.errores.slice(0, 3).join(' · ')}` : '');
    $('sagasMsg').className = 'tenue ' + (r.errores.length ? 'error' : 'bien');
  } catch (e) {
    $('sagasMsg').textContent = '⚠️ ' + e.message;
    $('sagasMsg').className = 'tenue error';
  }
}

// ── La galería del sitio (0.11.0) ──
// "Ver todo el sitio": todos los títulos del listado de un sitio, con su tapa, para buscar y
// filtrar. La arma el programa recorriendo las páginas del listado con la exploración de siempre;
// acá no se ven los niveles: se ve el avance y la galería. Queda guardada por sitio: al volver se
// muestra la guardada, y se recorre de nuevo solo al tocar Refrescar.
let gal = null;               // la galería a la vista o detrás (como la manda el programa)
let galRecorriendo = false;   // hay un recorrido en curso
let galBuscando = false;      // se está buscando lo nuevo de las marcadas
// Los filtros se recuerdan entre visitas (van a la configuración); lo escrito en el buscador, no
let galFiltros = { tengo: '', tapa: '', tipo: '', idioma: '', desaparecidas: false };
const fechaCorta = (iso) => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }); };
const sitioCorto = (u) => { try { return new URL(u).host.replace(/^www\./, ''); } catch { return String(u || ''); } };
const galTope = () => Math.min(Math.max(1, Math.floor(+$('galTope').value) || 60), 5000);
const mayuscula = (s) => (s ? s[0].toUpperCase() + s.slice(1) : '');
function galEstado(texto, clase = '') {
  $('galEstado').textContent = texto;
  $('galEstado').className = 'estado' + (clase ? ' ' + clase : '');
}
// Tiene tapa si la página le puso una imagen y esa imagen no falló al pedirla
const galConTapa = (t) => !!t.imagen && miniaturas.get(t.imagen) !== '';
// "Ya tengo": bajaste algo de ese título con el programa o está en tu colección ("parecido" no cuenta)
const galTengo = (t) => !!t.tengo && !t.tengo.parecida;
// Tipo e idioma: los que dicen las tarjetas de esta galería. Un filtro recordado de otro sitio que acá no existe no se aplica
const galValores = (campo) => [...new Set(gal.titulos.map(t => t[campo]).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'));
const galFiltro = (campo) => (galFiltros[campo] && galValores(campo).includes(galFiltros[campo]) ? galFiltros[campo] : '');
// El buscador y los filtros como están puestos ahora, hechos una pregunta: ¿este título pasa?
function galFiltroActual() {
  const q = $('galBuscar').value.trim().toLowerCase(), f = galFiltros, tipo = galFiltro('tipo'), idioma = galFiltro('idioma');
  return (t) => (!q || t.nombre.toLowerCase().includes(q)) &&
    (!f.tengo || (f.tengo === 'tengo') === galTengo(t)) &&
    (!f.tapa || (f.tapa === 'con') === galConTapa(t)) &&
    (!tipo || t.tipo === tipo) && (!idioma || t.idioma === idioma) &&
    (!f.desaparecidas || !!t.desaparecida);
}
const galVisibles = () => (gal ? gal.titulos.filter(galFiltroActual()) : []);
function guardarGaleriaConfig() { mr.guardarConfig({ galeria: { tope: galTope(), filtros: galFiltros } }).catch(() => {}); }

function abrirGaleria(g) {
  gal = g;
  galTanda = GAL_TANDA;
  cerrarRevision();
  document.body.classList.add('en-galeria');
  $('galeria').hidden = false;
  $('volverGaleria').hidden = true;
  dibujarGaleria();
}
// Saca la galería de la vista. Con `detras`, queda el botón para volver a ella
function cerrarGaleria(detras = false) {
  document.body.classList.remove('en-galeria');
  $('galeria').hidden = true;
  $('volverGaleria').hidden = !(detras && gal);
  if (detras && gal) $('volverGaleria').textContent = `‹ Volver a la galería de ${sitioCorto(gal.sitio)}`;
}
// Al analizar otra cosa con la galería a la vista (una dirección, un favorito, links pegados)
function galeriaDetras() { if (!$('galeria').hidden) cerrarGaleria(true); }

// Las tarjetas se dibujan de a tandas: la galería de un catálogo grande tiene miles de títulos
const GAL_TANDA = 600;
let galTanda = GAL_TANDA;
// Lo que quedó dibujado: los títulos que pasan los filtros, en orden (`ver`); cuántas de sus tarjetas
// están a la vista (`n`, las primeras); la tarjeta y la casilla de cada una, por dirección; y los
// tipos e idiomas que había (con uno nuevo cambian los filtros que se ofrecen). `antes`, mientras se
// dibuja: las tarjetas del dibujo anterior, para volver a usar las que no cambiaron.
let galDibujado = { ver: [], n: 0, colaActiva: false, cajas: new Map(), tarjetas: new Map(), antes: null, valores: { tipo: [], idioma: [] } };
let galDibujo = 0;
const dibujarGaleriaLuego = () => { clearTimeout(galDibujo); galDibujo = setTimeout(dibujarGaleria, 150); };
function dibujarGaleria() {
  if (!gal) return;
  clearTimeout(galDibujo);                         // (si había uno pedido para dentro de un rato, es este)
  const total = gal.titulos.length;
  $('galTitulo').textContent = `Galería de ${sitioCorto(gal.sitio)}`;
  $('galTitulo').title = `El listado se recorre desde ${gal.inicio}`;
  galDecirDatos();
  // Los botones del recorrido
  $('galCancelar').hidden = !galRecorriendo;
  $('galRefrescar').hidden = $('galOlvidar').hidden = galRecorriendo;
  $('galSeguir').hidden = galRecorriendo || !gal.sePuedeSeguir;
  $('galTope').disabled = $('galCerrar').disabled = galRecorriendo;
  // Tipo e idioma: solo si las tarjetas del sitio los dicen
  const valores = { tipo: galValores('tipo'), idioma: galValores('idioma') };
  for (const [id, campo, todos] of [['galTipo', 'tipo', 'Tipo: todos'], ['galIdioma', 'idioma', 'Idioma: todos']]) {
    $(id).hidden = !valores[campo].length;
    $(id).replaceChildren(el('option', { value: '', textContent: todos }), ...valores[campo].map(v => el('option', { value: v, textContent: v })));
    $(id).value = galFiltro(campo);
  }
  $('galTengo').value = galFiltros.tengo;
  $('galTapa').value = galFiltros.tapa;
  $('galDesaparecidas').checked = !!galFiltros.desaparecidas;

  const ver = galVisibles();
  $('galMarcarVisibles').disabled = !ver.length;
  dibujarMarcadasDeGaleria();
  // ("N capítulos en la cola" se dice mientras la cola tiene algo pendiente; después manda lo que ya tenés)
  const colaActiva = tareas.some(x => x.estado === 'en cola' || ACTIVOS.has(x.estado));

  // Las tarjetas del dibujo anterior que siguen igual se vuelven a usar (0.11.2): armar de nuevo las
  // 600 de una galería que no cambió (al terminar un recorrido, al volver a ella, al ponerla al día
  // después de una bajada) dejaba a la ventana usando 10 MB más cada vez
  galDibujado = { ver, n: 0, colaActiva, cajas: new Map(), tarjetas: new Map(), antes: galDibujado.tarjetas, valores };
  if (ver.length) galCompletarTarjetas(true);
  else {
    $('galLista').replaceChildren(el('div', { className: 'vacio', textContent: total ? 'Ningún título coincide con lo que buscás o con los filtros.' : galRecorriendo ? 'Todavía no hay títulos…' : 'Esta galería no tiene títulos.' }));
    galDecirCuenta(0, 0);
  }
  galDibujado.antes = null;
}
// Cuántos títulos y páginas tiene la galería, de cuándo es y cómo quedó
function galDecirDatos() {
  const total = gal.titulos.length, idas = gal.titulos.filter(t => t.desaparecida).length;
  $('galDatos').textContent = [plural(total, 'título', 'títulos'), plural(gal.paginas, 'página', 'páginas'), gal.fecha ? `del ${fechaCorta(gal.fecha)}` : '',
    idas ? plural(idas, 'desaparecida', 'desaparecidas') : '', !galRecorriendo && gal.estado === 'incompleta' ? 'incompleta' : ''].filter(Boolean).join(' · ');
}
// Deja a la vista las tarjetas que tienen que estar (las primeras `galTanda` de las que pasan los
// filtros) agregando al final las que falten, sin tocar las que ya están; y pone al día el botón
// "Mostrar más" y la cuenta. Con esto dibuja la galería, muestra otra tanda y suma lo de cada página
// de un recorrido. `desdeCero`: es un dibujo entero (lo que hubiera en la lista se reemplaza, salvo
// que ya sean justo esas tarjetas, en ese orden: ahí no se toca nada).
function galCompletarTarjetas(desdeCero = false) {
  const d = galDibujado, lista = $('galLista'), hasta = Math.min(galTanda, d.ver.length), resto = d.ver.length - hasta;
  lista.querySelector('.gal-mas')?.remove();
  const nuevas = d.ver.slice(d.n, hasta).map(t => tarjetaDeGaleria(t, d.colaActiva));
  if (!desdeCero) lista.append(...nuevas);
  else if (lista.children.length !== nuevas.length || nuevas.some((n, i) => lista.children[i] !== n)) lista.replaceChildren(...nuevas);
  if (resto) lista.append(botonDeMasEnGaleria(resto));
  d.n = hasta;
  galDecirCuenta(d.ver.length, hasta);
  if (nuevas.length) pedirGalTapas();
}
// Mientras recorre, cada página del listado suma títulos al final. No se vuelve a dibujar la galería
// (0.11.2): se agregan las tarjetas de los que pasan los filtros, si todavía entran en lo que se
// muestra, y se ponen al día las cuentas. Antes se dibujaban de nuevo todas con cada página: en un
// recorrido de 300 páginas, las mismas 600 tarjetas 250 veces, y la ventana terminaba usando 71 MB
// (2,5 veces lo del principio). Devuelve false si esta vez hay que dibujarla entera: todavía no hay
// ninguna tarjeta, o lo nuevo trae un tipo o un idioma que no estaba (cambian los filtros que se
// ofrecen, y uno recordado de otro sitio puede empezar a valer).
function sumarAGaleria(nuevos) {
  const d = galDibujado;
  if (!d.n || nuevos.some(t => (t.tipo && !d.valores.tipo.includes(t.tipo)) || (t.idioma && !d.valores.idioma.includes(t.idioma)))) return false;
  d.ver.push(...nuevos.filter(galFiltroActual()));
  galDecirDatos();
  galCompletarTarjetas();
  return true;
}
// Las marcadas y lo nuevo que se les encontró: la cuenta y sus botones
function dibujarMarcadasDeGaleria() {
  const marcadas = gal.titulos.filter(t => t.marcada);
  const capsNuevos = marcadas.reduce((n, t) => n + (t.nuevo?.nuevos || 0), 0);
  $('galMarcadasCuenta').textContent = marcadas.length ? plural(marcadas.length, 'serie marcada', 'series marcadas') : 'Marcá series con la casilla de su tapa, para buscar lo nuevo de todas juntas.';
  $('galDesmarcar').hidden = !marcadas.length;
  $('galBuscarNuevo').disabled = !marcadas.length || galBuscando || galRecorriendo;
  $('galEncolar').hidden = !capsNuevos;
  $('galEncolar').textContent = `Encolar lo nuevo (${plural(capsNuevos, 'capítulo', 'capítulos')})`;
}
// Cuántos títulos pasan los filtros y cuántos de esos están a la vista (no se dice lo que sobra decir)
function galDecirCuenta(pasan, aLaVista) {
  const total = gal.titulos.length;
  $('galCuenta').textContent = [pasan !== total ? `${pasan} de ${total}` : '', pasan > aLaVista ? `a la vista, los primeros ${aLaVista}` : ''].filter(Boolean).join(' · ');
}
// La tarjeta de un título: su casilla, su tapa, su nombre y lo que se sabe de él. Si la del dibujo
// anterior muestra lo mismo (`firma`: todo lo que la tarjeta dice, menos la casilla), es esa.
function tarjetaDeGaleria(t, colaActiva) {
  const firma = JSON.stringify([t.nombre, t.detalle, t.imagen, t.pagina || gal.inicio, t.desaparecida, t.tengo, t.nuevo, !!(colaActiva && t.nuevo && t.nuevo.enCola)]);
  const anterior = galDibujado.antes && galDibujado.antes.get(t.url);
  if (anterior && anterior.galFirma === firma) {
    anterior.galTitulo = t;                        // (el título de ahora: sus oyentes lo leen de acá)
    anterior.galCaja.checked = !!t.marcada;
    galDibujado.cajas.set(t.url, anterior.galCaja);
    galDibujado.tarjetas.set(t.url, anterior);
    return anterior;
  }
  const caja = el('input', { type: 'checkbox', checked: !!t.marcada, title: 'Marcar esta serie, para buscar lo nuevo' });
  caja.addEventListener('click', (e) => e.stopPropagation());
  caja.addEventListener('change', () => marcarEnGaleria([tarjeta.galTitulo.url], caja.checked));
  galDibujado.cajas.set(t.url, caja);              // (para cambiarle la marca sin volver a dibujar la galería)
  // La tapa es la del sitio. Si el título no tiene o no cargó, queda el recuadro con la inicial: no se inventa ninguna
  const img = el('img', { alt: '' });
  if (t.imagen) { img.dataset.pagina = t.pagina || gal.inicio; ponerMiniatura(img, t.imagen); }
  const tapa = el('div', { className: 'gal-tapa' }, el('span', { className: 'gal-inicial', textContent: (t.nombre.match(/[\p{L}\p{N}]/u) || ['?'])[0].toUpperCase() }), img);
  const n = t.nuevo;
  const marca = t.desaparecida ? el('span', { className: 'gal-marca ida', textContent: 'desaparecida', title: `No apareció en el recorrido del ${fechaCorta(t.desaparecida)}. No se borra: si vuelve a aparecer, se le saca la marca.` })
    : n && n.error ? el('span', { className: 'gal-marca ida', textContent: '⚠️ ' + n.error, title: n.error })
    : n && n.enCola && colaActiva ? el('span', { className: 'gal-marca nuevo', textContent: `${plural(n.enCola, 'capítulo', 'capítulos')} en la cola` })
    : n && n.nuevos ? el('span', { className: 'gal-marca nuevo', textContent: `${plural(n.nuevos, 'nuevo', 'nuevos')}: ${n.rango}` })
    : n && n.revisada && !n.enCola ? el('span', { className: 'gal-marca', textContent: `al día (${n.tengo} de ${n.cuantos})` })
    : t.tengo && t.tengo.parecida ? el('span', { className: 'gal-marca parecida', textContent: '≈ parecido', title: `En tu colección hay «${t.tengo.parecida}»: puede ser lo mismo con otro nombre` })
    : t.tengo ? el('span', { className: 'gal-marca tengo', textContent: t.tengo.bajados ? `✔ ${plural(t.tengo.bajados, 'bajado', 'bajados')}` : '✔ en tu colección',
        title: [t.tengo.bajados ? `Ya bajaste ${plural(t.tengo.bajados, 'capítulo', 'capítulos')} de este título` : '', t.tengo.carpeta ? `Está en «${t.tengo.carpeta}»` : ''].filter(Boolean).join('. ') })
    : null;
  const tarjeta = el('div', { className: 'gal-tarjeta' + (galTengo(t) ? ' ya' : '') + (t.desaparecida ? ' ida' : ''), title: [t.nombre, t.detalle].filter(Boolean).join(' · ') },
    caja, tapa, el('span', { className: 'gal-nombre', textContent: t.nombre }), t.detalle ? el('span', { className: 'gal-detalle', textContent: t.detalle }) : null, marca);
  tarjeta.addEventListener('click', () => abrirDesdeGaleria(tarjeta.galTitulo));
  tarjeta.galTitulo = t;
  tarjeta.galFirma = firma;
  tarjeta.galCaja = caja;
  galDibujado.tarjetas.set(t.url, tarjeta);
  return tarjeta;
}
function botonDeMasEnGaleria(resto) {
  const mas = el('button', { type: 'button', className: 'gal-mas', textContent: `Mostrar ${Math.min(GAL_TANDA, resto)} más (quedan ${resto} sin mostrar)` });
  mas.addEventListener('click', mostrarMasEnGaleria);
  return mas;
}
// "Mostrar 600 más" agrega las tarjetas que siguen al final y no toca las que ya estaban (0.11.2).
// Redibujar todas tardaba más con cada tanda: 0,4 s con 6.000 a la vista. Las que siguen son las del
// último dibujo (`galDibujado`): todo lo que cambia la lista o un título vuelve a dibujar la galería.
function mostrarMasEnGaleria() {
  if (!gal) return;
  galTanda += GAL_TANDA;
  galCompletarTarjetas();
}
// Las tapas se piden cuando quedan a la vista. Si una no carga y se está filtrando por tapa, se redibuja
function pedirGalTapas() { if (gal) pedirTapas($('galLista'), gal.inicio, () => { if (galFiltros.tapa) dibujarGaleriaLuego(); }); }

// El estado de la galería, dicho entero: de cuándo es, si está completa y, si no, por qué
function decirGaleria(antes = '') {
  if (!gal) return;
  const cuanto = `${plural(gal.titulos.length, 'título', 'títulos')} en ${plural(gal.paginas, 'página', 'páginas')}`;
  if (gal.estado === 'completa') galEstado(`${antes}Es del ${fechaCorta(gal.fecha)}: ${cuanto}.` + (gal.motivo ? ` ${mayuscula(gal.motivo)}.` : '') + ' Se refresca cuando tocás Refrescar, no sola.', 'bien');
  else galEstado(`${antes}⚠️ Quedó incompleta: ${gal.motivo || 'el recorrido se cortó'}. Tiene lo que se juntó hasta ahí (${cuanto}).` +
    (gal.sePuedeSeguir ? ' Con "Seguir desde donde quedó" continúa.' : ''), 'error');
}

// "Ver todo el sitio": si ya hay una galería guardada de ese sitio se muestra esa, sin recorrer
// nada; si no, se recorre el listado, empezando por la dirección pegada.
async function verTodoElSitio() {
  let url = $('url').value.trim();
  if (!url) return estado('Pegá arriba una dirección del sitio: su listado, una serie o un capítulo.', 'error');
  if (!/^[a-z][a-z0-9+.-]*:/i.test(url)) url = 'https://' + url;
  if (ocupado || galRecorriendo) return;
  try {
    const guardada = await mr.galeria.de(url);
    if (guardada) {
      abrirGaleria(guardada);
      return decirGaleria('Esta es la galería guardada de este sitio. ');
    }
  } catch (e) { return estado('⚠️ ' + e.message, 'error'); }
  recorrerGaleria({ url, modo: 'nueva' });
}
async function recorrerGaleria(pedido) {
  if (ocupado || galRecorriendo) return;
  ocupado = galRecorriendo = true;
  $('analizar').disabled = $('verTodo').disabled = true;
  if (pedido.modo === 'nueva') abrirGaleria({ sitio: pedido.url, inicio: pedido.url, fecha: '', paginas: 0, estado: 'recorriendo', motivo: '', sePuedeSeguir: false, titulos: [] });
  else dibujarGaleria();
  galEstado(pedido.modo === 'nueva' ? 'Buscando el listado del sitio…' : 'Recorriendo el listado…', 'trabajando');
  let r = null, falla = '';
  try { r = await mr.galeria.recorrer({ ...pedido, tope: galTope() }); } catch (e) { falla = e.message; }
  ocupado = galRecorriendo = false;
  $('analizar').disabled = $('verTodo').disabled = false;
  if (falla) {
    if (pedido.modo !== 'nueva') { dibujarGaleria(); return galEstado('⚠️ ' + falla, 'error'); }
    gal = null;
    cerrarGaleria();
    return estado('⚠️ ' + falla, 'error');
  }
  if (r.galeria) {
    gal = r.galeria;
    dibujarGaleria();
    return decirGaleria(r.yaEstaba ? 'Ya había una galería guardada de este sitio: es esta. ' : '');
  }
  // No se armó ninguna galería
  gal = null;
  cerrarGaleria();
  if (r.cancelada) return estado('Cancelaste antes de llegar al listado del sitio.');
  // No hay listado: se cae a la exploración de siempre, con la página que se pegó (ya analizada), y se dice
  if (r.primera) {
    ruta = [{ url: r.primera.url, titulo: r.primera.titulo || r.primera.url }];
    $('url').value = r.primera.url;
    proponerSerie(r.primera.capitulo?.serie || '');
    mostrar(r.primera);
  }
  estado(`⚠️ Este sitio no tiene un listado recorrible: abrí ${plural(r.paginasAbiertas || 1, 'página', 'páginas')}, subiendo desde la que pegaste, y ninguna es un listado de títulos.` +
    (r.primera ? ' Te muestro esa página con la exploración de siempre.' : ''), 'error');
}
// Mientras recorre: el avance (páginas y títulos), y la galería que se va llenando
mr.galeria.alAvanzar((ev) => {
  if (ev.buscando !== undefined) {
    if (ev.buscando && ev.detalle) $('galNuevoMsg').textContent = mayuscula(ev.detalle);
    return;
  }
  if (!ev.recorriendo || !galRecorriendo || !gal) return;
  galEstado(`Recorriendo el listado: ${plural(ev.paginas || 0, 'página', 'páginas')}, ${plural(ev.titulos || 0, 'título', 'títulos')}` + (ev.detalle ? ` · ${ev.detalle}` : '…'), 'trabajando');
  // Llegan solo los títulos que sumó esa página (la galería entera, con miles, llega una vez, al final)
  if (ev.inicio) { gal.sitio = ev.sitio; gal.inicio = ev.inicio; }
  if (typeof ev.paginas === 'number') gal.paginas = ev.paginas;
  if (ev.nuevos && ev.nuevos.length) { gal.titulos.push(...ev.nuevos); if (!sumarAGaleria(ev.nuevos)) dibujarGaleriaLuego(); }
});

async function marcarEnGaleria(urls, marcada) {
  if (!gal || !urls.length) return;
  // (vuelven solo las direcciones que quedaron marcadas o desmarcadas: se cambian acá, sin traer la galería entera)
  try {
    const hechas = new Set(await mr.galeria.marcar({ sitio: gal.sitio, urls, marcada }));
    if (!gal) return;
    for (const t of gal.titulos) if (hechas.has(t.url)) t.marcada = !!marcada;
    // De una marca cambian la casilla de esas tarjetas y la cuenta de las marcadas, nada más: no se
    // vuelve a dibujar la galería (0.11.2: con 6.600 tarjetas a la vista, cada casilla tardaba medio segundo)
    for (const u of hechas) { const caja = galDibujado.cajas.get(u); if (caja) caja.checked = !!marcada; }
    dibujarMarcadasDeGaleria();
  } catch (e) { galEstado('⚠️ ' + e.message, 'error'); }
}
async function buscarNuevoEnGaleria() {
  if (!gal || galBuscando || ocupado) return;
  galBuscando = ocupado = true;
  $('galNuevoMsg').textContent = 'Buscando…';
  dibujarGaleria();
  try {
    const r = await mr.galeria.buscarNuevo(gal.sitio);
    gal = r.galeria;
    const marcadas = gal.titulos.filter(t => t.marcada), conNuevo = marcadas.filter(t => t.nuevo?.nuevos), mal = marcadas.filter(t => t.nuevo?.error).length;
    const n = conNuevo.reduce((s, t) => s + t.nuevo.nuevos, 0);
    $('galNuevoMsg').textContent = (n ? `Hay ${plural(n, 'capítulo nuevo', 'capítulos nuevos')} en ${plural(conNuevo.length, 'serie', 'series')}.` : 'No hay nada nuevo.') +
      (mal ? ` ${plural(mal, 'serie no se pudo mirar', 'series no se pudieron mirar')}.` : '') + (r.corte ? ` Paré porque ${r.corte}.` : '');
  } catch (e) {
    $('galNuevoMsg').textContent = '⚠️ ' + e.message;
  }
  galBuscando = ocupado = false;
  dibujarGaleria();
}
async function encolarNuevoDeGaleria() {
  if (!gal) return;
  try {
    const r = await mr.galeria.encolarNuevo(gal.sitio);
    gal = r.galeria;
    $('galNuevoMsg').textContent = `${plural(r.encolados, 'capítulo agregado', 'capítulos agregados')} a la cola, de ${plural(r.series, 'serie', 'series')}.`;
  } catch (e) {
    $('galNuevoMsg').textContent = '⚠️ ' + e.message;
  }
  dibujarGaleria();
}
// Tocar una tapa abre ese título con la exploración de siempre; desde ahí se vuelve a la galería
function abrirDesdeGaleria(t) {
  if (ocupado) return;
  $('url').value = t.url;
  ir(t.url, 0, false, t.nombre, false, true);
}
async function volverALaGaleria() {
  if (!gal) return;
  try { gal = (await mr.galeria.de(gal.sitio)) || gal; } catch {}
  abrirGaleria(gal);
  decirGaleria();
}
// Lo que ya tenés cambia cuando termina de bajar un capítulo: con la galería a la vista, se piden de
// nuevo sus marcas ("✔ 2 bajados"), que es lo único que cambia (no la galería entera)
async function refrescarGaleria() {
  if (!gal || galRecorriendo || $('galeria').hidden) return;
  try {
    const marcas = new Map(await mr.galeria.marcas(gal.sitio));
    if (!gal || galRecorriendo || $('galeria').hidden) return;
    for (const t of gal.titulos) t.tengo = marcas.get(t.url) || null;
    dibujarGaleria();
  } catch {}
}
let olvidarArmado = 0;        // "Olvidar" pide un segundo toque, como "Quitar todos"
function olvidarGaleria() {
  if (!gal) return;
  clearTimeout(olvidarArmado);
  if (!$('galOlvidar').dataset.armado) {
    $('galOlvidar').dataset.armado = '1';
    $('galOlvidar').textContent = '¿Olvidarla? Tocá de nuevo';
    olvidarArmado = setTimeout(() => { delete $('galOlvidar').dataset.armado; $('galOlvidar').textContent = 'Olvidar'; }, 4000);
    return;
  }
  delete $('galOlvidar').dataset.armado;
  $('galOlvidar').textContent = 'Olvidar';
  const sitio = gal.sitio;
  mr.galeria.olvidar(sitio).then(() => {
    gal = null;
    cerrarGaleria();
    estado(`Olvidé la galería de ${sitioCorto(sitio)}. Con "Ver todo el sitio" se arma de nuevo.`);
  }).catch((e) => galEstado('⚠️ ' + e.message, 'error'));
}

// ── Eventos ──
$('verTodo').addEventListener('click', verTodoElSitio);
$('galCerrar').addEventListener('click', () => cerrarGaleria());
$('volverGaleria').addEventListener('click', volverALaGaleria);
$('galCancelar').addEventListener('click', () => { galEstado('Cancelando…', 'trabajando'); mr.galeria.cancelar().catch(() => {}); });
$('galRefrescar').addEventListener('click', () => { if (gal) recorrerGaleria({ url: gal.inicio, modo: 'refrescar' }); });
$('galSeguir').addEventListener('click', () => { if (gal) recorrerGaleria({ url: gal.inicio, modo: 'seguir' }); });
$('galOlvidar').addEventListener('click', olvidarGaleria);
$('galTope').addEventListener('change', guardarGaleriaConfig);
$('galBuscar').addEventListener('input', () => { galTanda = GAL_TANDA; dibujarGaleria(); });
for (const [id, campo] of [['galTengo', 'tengo'], ['galTapa', 'tapa'], ['galTipo', 'tipo'], ['galIdioma', 'idioma']]) {
  $(id).addEventListener('change', () => { galFiltros[campo] = $(id).value; galTanda = GAL_TANDA; guardarGaleriaConfig(); dibujarGaleria(); });
}
$('galDesaparecidas').addEventListener('change', () => { galFiltros.desaparecidas = $('galDesaparecidas').checked; galTanda = GAL_TANDA; guardarGaleriaConfig(); dibujarGaleria(); });
$('galMarcarVisibles').addEventListener('click', () => marcarEnGaleria(galVisibles().map(t => t.url), true));
$('galDesmarcar').addEventListener('click', () => { if (gal) marcarEnGaleria(gal.titulos.filter(t => t.marcada).map(t => t.url), false); });
$('galBuscarNuevo').addEventListener('click', buscarNuevoEnGaleria);
$('galEncolar').addEventListener('click', encolarNuevoDeGaleria);
let galAvisoTapas = 0;
const alMoverGaleria = () => { clearTimeout(galAvisoTapas); galAvisoTapas = setTimeout(() => { if (!$('galeria').hidden) pedirGalTapas(); }, 120); };
$('galLista').addEventListener('scroll', alMoverGaleria);
addEventListener('resize', alMoverGaleria);
$('buscar').addEventListener('submit', (e) => { e.preventDefault(); analizarLoEscrito(); });
// (0.12.5) Pegar en el campo de la dirección la analiza a los 150 ms, sin tocar Analizar
$('url').addEventListener('paste', () => { clearTimeout(alPegar); alPegar = setTimeout(analizarLoEscrito, 150); });
$('catParar').addEventListener('click', () => { if (catalogo && catalogo.cargando) { $('catCargaTexto').textContent = 'parando…'; mr.catalogo.parar().catch(() => {}); } });
$('catSeguir').addEventListener('click', () => { if (catalogo) leerElResto(catalogo); });
$('verPegar').addEventListener('click', () => { $('pegar').hidden = !$('pegar').hidden; $('guardados').hidden = $('historial').hidden = true; if (!$('pegar').hidden) $('links').focus(); });
$('usarLinks').addEventListener('click', usarLinks);
$('verGuardados').addEventListener('click', () => {
  $('guardados').hidden = !$('guardados').hidden;
  $('pegar').hidden = $('historial').hidden = true;
  avisoGuardados('');
  if (!$('guardados').hidden) $('listaLinks').focus();          // listo para pegar con Ctrl+V
});
$('verHistorial').addEventListener('click', () => {
  $('historial').hidden = !$('historial').hidden;
  $('pegar').hidden = $('guardados').hidden = $('siguiendo').hidden = true;
  if (!$('historial').hidden) { cargarHistorial(); $('historialFiltro').focus(); }
});
$('historialFiltro').addEventListener('input', dibujarHistorial);
$('verSiguiendo').addEventListener('click', () => {
  $('siguiendo').hidden = !$('siguiendo').hidden;
  $('pegar').hidden = $('guardados').hidden = $('historial').hidden = true;
});
$('buscarNuevo').addEventListener('click', buscarLoNuevo);
$('bajarNuevo').addEventListener('click', () => bajarLoNuevo(''));
// Al volver al programa se mira de nuevo si las carpetas están (por si se abrió Google Drive)
addEventListener('focus', () => mr.carpetas().then(c => avisarCarpetas(c.sinMirar)).catch(() => {}));
$('agregarBiblioteca').addEventListener('click', async () => { dibujarBibliotecas(await mr.agregarBiblioteca()); mirarDisco(); mirarTitulos(true); });
$('guardarActual').addEventListener('click', guardarActual);
$('agregarLista').addEventListener('click', agregarLista);
// Pegar en el cuadro guarda directamente (cuando el texto pegado ya está en el cuadro)
$('listaLinks').addEventListener('paste', () => setTimeout(agregarLista, 0));
$('listaLinks').addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); agregarLista(); } });
$('guardadosFiltro').addEventListener('input', dibujarGuardados);
$('guardadosTipo').addEventListener('change', dibujarGuardados);
$('guardadosIdioma').addEventListener('change', dibujarGuardados);
$('quitarTodos').addEventListener('click', quitarTodos);
$('filtro').addEventListener('input', dibujar);
$('verTapas').addEventListener('click', () => { verTapas = !verTapas; mr.guardarConfig({ tapas: verTapas }); dibujar(); });
$('lista').addEventListener('scroll', alMoverLista);
$('revLista').addEventListener('scroll', alMoverLista);
addEventListener('resize', alMoverLista);
$('todos').addEventListener('click', () => { for (const i of visibles()) marcados.add(i.url); dibujar(); });
$('ninguno').addEventListener('click', () => { for (const i of visibles()) marcados.delete(i.url); dibujar(); });
$('completar').addEventListener('click', completarPorNumero);
$('buscarSitio').addEventListener('submit', (e) => { e.preventDefault(); buscarEnElSitio(); });
$('sonCapitulos').addEventListener('click', () => {
  const k = claveLista();
  comoCapitulos.has(k) ? comoCapitulos.delete(k) : comoCapitulos.add(k);
  marcados = new Set();
  dibujar();
});
$('marcarFaltan').addEventListener('click', () => {
  const l = listaActual();
  if (!l || !enDisco) return;
  marcados = new Set(l.items.filter(i => Number.isFinite(i.numero) && !enDisco.tengo.has(i.numero) && !enDisco.bajados.has(i.numero)).map(i => i.url));
  dibujar();
});
$('siguiente').addEventListener('click', traerMas);
$('todasLasPaginas').addEventListener('click', traerTodas);
$('descargar').addEventListener('click', () => {
  const l = listaActual();
  // El tomo y el nombre de cada capítulo en la lista van con él: los usa la plantilla de nombres
  if (l) encolar(l.items.filter(i => marcados.has(i.url)).map(i => ({ url: i.url, texto: i.texto, numero: i.numero,
    volumen: i.seccion || '', titulo: l.tipo === 'capitulos' ? i.texto : '' })));
});
$('capBajar').addEventListener('click', () => { if (actual?.capitulo) encolar([{ url: actual.url, texto: actual.capitulo.nombre }]); });
$('capRevisar').addEventListener('click', revisarPaginas);
$('revTodas').addEventListener('click', () => { if (revision) { revision.elegidas = new Set(revision.paginas.map(p => p.url)); dibujarRevision(); } });
$('revNinguna').addEventListener('click', () => { if (revision) { revision.elegidas = new Set(); dibujarRevision(); } });
$('revDetectadas').addEventListener('click', () => { if (revision) { revision.elegidas = new Set(revision.paginas.filter(p => !p.motivo).map(p => p.url)); dibujarRevision(); } });
$('revCerrar').addEventListener('click', () => { cerrarRevision(); estado('Esta página es un capítulo.'); });
$('revBajar').addEventListener('click', bajarRevision);
$('revManoArmar').addEventListener('click', armarRevisionAMano);
for (const id of ['revManoCarpeta', 'revManoTotal', 'revManoDesde', 'revManoHasta']) $(id).addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); armarRevisionAMano(); } });
$('cancelar').addEventListener('click', () => mr.cancelar());
$('reintentar').addEventListener('click', () => mr.reintentar());
$('limpiar').addEventListener('click', () => mr.limpiar());
$('abrirCarpeta').addEventListener('click', () => mr.abrirCarpeta());
$('cambiarCarpeta').addEventListener('click', async () => { mostrarCarpeta(await mr.elegirCarpeta()); mirarDisco(); });
for (const id of ['fPdf', 'fCbz', 'fImgs', 'saltear']) {
  $(id).addEventListener('change', () => { refrescar(); mr.guardarConfig({ formatos: opciones().formatos, saltear: $('saltear').checked }); mirarDisco(); });
}
$('serie').addEventListener('input', () => {
  marcarSerie();
  mirarDisco(400);
  if ($('serie').value.trim() === $('serieEscrita').dataset.escrito) ponerSerieEscrita('');     // (se volvió a escribir lo mismo: el chip ya no hace falta)
});
$('serieEscrita').addEventListener('click', volverALoEscrito);
$('plantilla').addEventListener('input', () => { clearTimeout(avisoPlantilla); avisoPlantilla = setTimeout(() => verPlantilla(true), 300); });
for (const b of $('plantillas').querySelectorAll('button')) {
  b.addEventListener('click', () => { $('plantilla').value = b.dataset.tpl; verPlantilla(true); });
}
$('guardarSagas').addEventListener('click', guardarSagas);
// (0.12.0) Ajustes, la pausa por espacio y "Revisar carpeta"
$('ajSufijo').addEventListener('change', () => mr.guardarConfig({ sufijoIncompleto: $('ajSufijo').checked }));
$('ajEspacio').addEventListener('change', async () => { const c = await mr.guardarConfig({ espacioMinimo: $('ajEspacio').value }); $('ajEspacio').value = c.espacioMinimo; });
$('ajustes').addEventListener('toggle', () => { if ($('ajustes').open) verCrudo(); });
// (0.12.4) La espera ante un "esperá" sin decir cuánto: se guarda con el ritmo entero (el programa normaliza, de 0 a 600)
// y el cuadro muestra lo que quedó; "Volver al de siempre" vuelve el ritmo al de fábrica
const verRitmo = (c, msg) => {
  $('ajEspera429').value = c.ritmo ? c.ritmo.espera429 : '';
  $('ajRitmoMsg').textContent = msg ? (c.ritmo && c.ritmo.espera429 ? `Guardado: ${c.ritmo.espera429} s.` : 'Guardado: reintento enseguida.') : '';
};
$('ajEspera429').addEventListener('change', async () => verRitmo(await mr.guardarConfig({ ritmo: { espera429: $('ajEspera429').value } }), true));
$('ajRitmoDefecto').addEventListener('click', async () => verRitmo(await mr.guardarConfig({ ritmo: null }), true));
// (fase 2) Si hay crudo de capítulos incompletos, antes de borrar se pregunta si también ese: cuántos son, cuánto ocupa,
// y que al reintentarlos se vuelven a pedir todas sus páginas. El de un capítulo en la cola no se borra nunca.
async function borrarElCrudo(incompletos) {
  $('ajCrudoPregunta').hidden = true;
  try {
    const r = await mr.crudo.borrar(incompletos);
    verCrudo(r.borrados ? `Borré el de ${plural(r.borrados, 'capítulo', 'capítulos')} (${r.liberado}).` : 'No había nada para borrar.');
  } catch (e) { verCrudo('⚠️ ' + e.message); }
}
$('ajBorrarCrudo').addEventListener('click', () => {
  const c = crudoVisto;
  if (!c || !c.incompletos) return borrarElCrudo(false);
  $('ajCrudoPreguntaTexto').textContent = `${plural(c.incompletos, 'capítulo incompleto tiene', 'capítulos incompletos tienen')} ${c.incompletosTexto} de crudo. ¿Lo borro también? Si después los reintentás, se vuelven a pedir todas sus páginas.`;
  $('ajCrudoPregunta').hidden = false;
});
$('ajCrudoTambien').addEventListener('click', () => borrarElCrudo(true));
$('ajCrudoSolo').addEventListener('click', () => borrarElCrudo(false));
$('ajCrudoNo').addEventListener('click', () => { $('ajCrudoPregunta').hidden = true; });
$('seguirCola').addEventListener('click', async () => { const r = await mr.seguirCola(false); mostrarPausa(r.pausada ? { texto: r.texto } : null); });
$('seguirIgual').addEventListener('click', async () => { const r = await mr.seguirCola(true); mostrarPausa(r.pausada ? { texto: r.texto } : null); });
mr.alPausar(mostrarPausa);
$('rcCancelar').addEventListener('click', () => mr.cancelarRevision());
$('rcDeNuevo').addEventListener('click', () => { if (revCarpeta) revisarCarpeta(revCarpeta.serie, true); });
$('rcBajarTodo').addEventListener('click', () => { const r = revCarpeta?.resultado; if (r) bajarLoQueFaltaDe(r.problemas.filter(p => p.url && !revCarpeta.enCola.has(p.ruta))); });
$('rcCerrar').addEventListener('click', () => {
  if (revCarpeta && revCarpeta.revisando) mr.cancelarRevision();
  revCarpeta = null;
  $('revCarpeta').hidden = true;
});

function mostrarCarpeta(c) { $('carpeta').textContent = c; $('carpeta').title = c; }
let terminadas = 0;
mr.alCambiarCola((cola) => {
  tareas = cola;
  dibujarCola();
  // Cuando termina un capítulo, se vuelve a mirar qué hay en la carpeta
  const n = cola.filter(t => t.estado === 'listo' || t.estado === 'incompleto').length;
  if (n !== terminadas) { terminadas = n; mirarDisco(300); mirarTitulos(true); cargarHistorial(); refrescarGaleria(); if ($('ajustes').open) verCrudo(); }
});
mr.alAvanzar((texto) => { if (ocupado && !trayendoTodas) estado(texto, 'trabajando'); });
mr.config().then((c) => {
  $('fPdf').checked = c.formatos.pdf; $('fCbz').checked = c.formatos.cbz; $('fImgs').checked = c.formatos.imgs;
  $('saltear').checked = c.saltear !== false;
  verTapas = c.tapas !== false;
  $('plantilla').value = c.plantilla || '';
  $('sagas').value = c.sagasTexto || '';
  $('ajSufijo').checked = c.sufijoIncompleto !== false;
  $('ajEspacio').value = c.espacioMinimo ?? 500;
  verRitmo(c);
  // La galería: el tope de páginas por corrida y los filtros, como quedaron la última vez
  $('galTope').value = c.galeria?.tope || 60;
  galFiltros = { ...galFiltros, ...(c.galeria?.filtros || {}) };
  mostrarCarpeta(c.carpeta);
  mostrarRecientes(c.recientes);
  dibujarBibliotecas(c.bibliotecas);
  verPlantilla(false);
  if (actual) dibujar(); else refrescar();
});
mr.guardados().then((l) => { guardados = l; dibujarGuardados(); });
cargarHistorial();
mr.seguidas().then((l) => { siguiendo = l; dibujarSiguiendo(); });
mr.carpetas().then(c => avisarCarpetas(c.sinMirar)).catch(() => {});
mr.pausa().then(mostrarPausa).catch(() => {});
$('url').focus();
mirarPortapapeles();                               // (0.12.5) una dirección de un sitio conocido en el portapapeles: se usa
