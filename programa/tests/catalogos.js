// Sitios de prueba para el catálogo (0.12.5): uno por caso, cada uno con su puerto (su origen), porque lo que se sabe
// de un sitio (si la entrada sola a su listado ya falló) se guarda por origen. Todo en 127.0.0.1, sin internet.
//
// iniciarCatalogo(caso) → { url, pedidos: { [ruta con consulta]: cuántas veces }, cuantas(ruta), roto, cerrar() }
// Casos:
//   tres      la portada lleva "Todas las series" a /series/: tres páginas de 10, con números, "Siguiente" y "Página N de 3"
//   elegir    la portada trae "Populares" (/mangas?orden=populares: 5, sin más páginas) y "Todas las series"
//             (/mangas?orden=todas: tres páginas de 10); /mangas sin orden da las populares (como muchos sitios)
//   vacia     "Catálogo" → /catalogo/: dos páginas de 10 con "Siguiente ›" (rel=next) y una tercera vacía que igual
//             trae "Siguiente" a una cuarta (que repetiría la primera)
//   repite    "Catálogo" → /catalogo/: el sitio no hace caso de ?page=, y todas las páginas son la primera, con "Siguiente"
//   cortado   "Biblioteca" → /biblioteca/: cuatro páginas de 10 con "Página N de 4"; la 3 da 404 mientras `roto` sea true
//   capitulo  un capítulo con número (/serie/alfa/capitulo-3/) con "Todas las series" en el menú
//   fallo     "Directorio" → /directorio/: una página de texto, sin series
//   genero    /series/: dos páginas de 10 con los géneros al costado (/genero/<g>/: una página con algunas de esas series)
const http = require('http'), fs = require('fs'), path = require('path');

const JPG = fs.readFileSync(path.join(__dirname, '..', '..', 'tests', 'fixtures', 'pagina.jpg'));     // 420×640
const NOMBRES = ['Alba', 'Brisa', 'Cumbre', 'Duna', 'Eco', 'Faro', 'Glaciar', 'Hoja', 'Isla', 'Jade', 'Kiosco', 'Laguna', 'Marea', 'Niebla',
  'Ola', 'Pampa', 'Quebrada', 'Río', 'Sierra', 'Trueno', 'Umbral', 'Valle', 'Yunque', 'Zafiro', 'Arena', 'Bosque', 'Cielo', 'Delta',
  'Estrella', 'Fuego', 'Granizo', 'Horizonte', 'Iris', 'Junco', 'Lluvia', 'Monte', 'Nube', 'Oasis', 'Pradera', 'Rocío'];
const slugDe = (n) => n.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const SERIES = NOMBRES.map(nombre => ({ nombre, slug: slugDe(nombre) }));

const pagina = (titulo, cuerpo, menu = '') => `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${titulo}</title></head>
<body><header><a href="/">Inicio</a> <nav>${menu}</nav></header>
<main>${cuerpo}</main>
<footer><a href="/ayuda/">Ayuda</a> · <a href="/contacto/">Contacto</a></footer></body></html>`;
// Una tarjeta: la tapa con su link y el título en un encabezado con el mismo link
const tarjeta = (s) => `<div class="tarjeta" style="display:inline-block;width:160px;margin:4px;vertical-align:top"><a href="/serie/${s.slug}/"><img src="/tapas/${s.slug}.jpg" width="150" height="210" alt=""></a><h3 class="titulo"><a href="/serie/${s.slug}/">${s.nombre}</a></h3></div>`;
const grilla = (series) => `<div class="grilla">${series.map(tarjeta).join('')}</div>`;
// La barra de páginas: los números (la actual sin link), "Siguiente" y, si se dice, "Página N de T"
function barra(dir, n, total, { conNumeros = true, conTotal = true, siguienteHasta = total } = {}) {
  const de = (k) => `${dir}?page=${k}`;
  const numeros = conNumeros ? Array.from({ length: total }, (_, i) => i + 1).map(k => (k === n ? `<b>${k}</b>` : `<a href="${de(k)}">${k}</a>`)).join(' ') : '';
  const sig = n < siguienteHasta ? ` <a href="${de(n + 1)}" rel="next">Siguiente ›</a>` : '';
  return `<div class="paginacion">${numeros}${sig}</div>${conTotal ? `<p class="tenue">Página ${n} de ${total}</p>` : ''}`;
}
const serie = (s) => pagina(`${s.nombre} — capítulos`, `<h1>${s.nombre}</h1><ul class="capitulos">${[1, 2, 3].map(k => `<li><a href="/serie/${s.slug}/capitulo-${k}/">Capítulo ${k}</a></li>`).join('')}</ul>`);
const capitulo = (s, k, menu) => pagina(`${s.nombre} Capítulo ${k}`, `<h1>${s.nombre} — Capítulo ${k}</h1>` +
  [1, 2, 3, 4, 5].map(p => `<img width="420" height="640" style="display:block" src="/paginas/${s.slug}/${k}/${p}.jpg">`).join('\n'), menu);
// La portada: el menú con los links a los listados y unas pocas series destacadas (no es un listado: lo popular)
const portada = (menu) => pagina('Sitio de catálogo — Inicio', `<h2>Destacadas</h2>${grilla(SERIES.slice(0, 4))}<p>Bienvenido. Leé lo último de tus series.</p>`, menu);
const GENEROS = [['accion', 'Acción'], ['comedia', 'Comedia'], ['drama', 'Drama'], ['terror', 'Terror']];
const DEL_GENERO = { accion: [0, 2, 5, 11, 14, 17], comedia: [1, 3, 4], drama: [6, 7, 8, 9], terror: [10, 12, 13, 15, 16] };

function iniciarCatalogo(caso) {
  const pedidos = {};
  const estado = { roto: true };
  const srv = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x');
    const clave = u.pathname + u.search;
    pedidos[clave] = (pedidos[clave] || 0) + 1;
    const enviar = (tipo, cuerpo, codigo = 200) => { res.writeHead(codigo, { 'Content-Type': tipo, 'Cache-Control': 'no-store' }); res.end(cuerpo); };
    const html = (h, codigo = 200) => enviar('text/html; charset=utf-8', h, codigo);
    const no = () => html(pagina('No existe', '<h1>404</h1><p>No existe esa página.</p>'), 404);
    const page = +(u.searchParams.get('page') || 1);
    if (/^\/(?:tapas|paginas)\/[\w/-]+\.jpg$/.test(u.pathname)) return enviar('image/jpeg', JPG);
    const ms = u.pathname.match(/^\/serie\/([\w-]+)\/$/), mc = u.pathname.match(/^\/serie\/([\w-]+)\/capitulo-(\d+)\/$/);
    const s = SERIES.find(x => x.slug === ((ms || mc || [])[1]));
    if (ms && s) return html(serie(s));
    if (mc && s) return html(capitulo(s, +mc[2], '<a href="/series/">Todas las series</a>'));
    if (u.pathname === '/ayuda/' || u.pathname === '/contacto/') return html(pagina('Ayuda', '<p>Escribinos.</p>'));

    if (caso === 'tres' || caso === 'capitulo') {
      if (u.pathname === '/') return html(portada('<a href="/series/">Todas las series</a> <a href="/ayuda/">Ayuda</a>'));
      if (u.pathname === '/series/' && page >= 1 && page <= 3) return html(pagina(`Todas las series — página ${page}`, `<h1>Todas las series</h1>${grilla(SERIES.slice((page - 1) * 10, page * 10))}${barra('/series/', page, 3)}`));
    }
    if (caso === 'elegir') {
      const menu = '<a href="/mangas?orden=populares">Populares</a> <a href="/mangas?orden=todas">Todas las series</a>';
      if (u.pathname === '/') return html(portada(menu));
      if (u.pathname === '/mangas') {
        if (u.searchParams.get('orden') === 'todas' && page >= 1 && page <= 3) {
          const dir = '/mangas?orden=todas&page=';
          const nums = [1, 2, 3].map(k => (k === page ? `<b>${k}</b>` : `<a href="${dir}${k}">${k}</a>`)).join(' ') + (page < 3 ? ` <a href="${dir}${page + 1}" rel="next">Siguiente ›</a>` : '');
          return html(pagina(`Todas las series — página ${page}`, `<h1>Todas las series</h1>${grilla(SERIES.slice(10 + (page - 1) * 10, 10 + page * 10))}<div class="paginacion">${nums}</div>`, menu));
        }
        return html(pagina('Populares', `<h1>Las más leídas</h1>${grilla(SERIES.slice(0, 5))}`, menu));
      }
    }
    if (caso === 'vacia') {
      if (u.pathname === '/') return html(portada('<a href="/catalogo/">Catálogo</a>'));
      if (u.pathname === '/catalogo/') {
        const de = page <= 2 ? SERIES.slice((page - 1) * 10, page * 10) : page === 3 ? [] : SERIES.slice(0, 10);
        return html(pagina(`Catálogo — página ${page}`, `<h1>Catálogo</h1>${de.length ? grilla(de) : '<p>No hay más series.</p>'}<div class="paginacion"><a href="/catalogo/?page=${page + 1}" rel="next">Siguiente ›</a></div>`));
      }
    }
    if (caso === 'repite') {
      if (u.pathname === '/') return html(portada('<a href="/catalogo/">Catálogo</a>'));
      if (u.pathname === '/catalogo/') return html(pagina('Catálogo', `<h1>Catálogo</h1>${grilla(SERIES.slice(0, 10))}<div class="paginacion"><a href="/catalogo/?page=${page + 1}" rel="next">Siguiente ›</a></div>`));
    }
    if (caso === 'cortado') {
      if (u.pathname === '/') return html(portada('<a href="/biblioteca/">Biblioteca</a>'));
      if (u.pathname === '/biblioteca/' && page >= 1 && page <= 4) {
        if (page === 3 && estado.roto) return no();
        return html(pagina(`Biblioteca — página ${page}`, `<h1>Biblioteca</h1>${grilla(SERIES.slice((page - 1) * 10, page * 10))}${barra('/biblioteca/', page, 4)}`));
      }
    }
    if (caso === 'fallo') {
      if (u.pathname === '/') return html(portada('<a href="/directorio/">Directorio</a>'));
      if (u.pathname === '/directorio/') return html(pagina('Directorio', '<h1>Directorio</h1><p>Estamos armando el directorio. Volvé pronto.</p>'));
    }
    if (caso === 'genero') {
      const generos = `<aside><h3>Géneros</h3>${GENEROS.map(([g, n]) => `<a href="/genero/${g}/">${n}</a>`).join(' ')}</aside>`;
      if (u.pathname === '/') return html(portada('<a href="/series/">Todas las series</a>'));
      if (u.pathname === '/series/' && page >= 1 && page <= 2) return html(pagina(`Todas las series — página ${page}`, `<h1>Todas las series</h1>${generos}${grilla(SERIES.slice((page - 1) * 10, page * 10))}${barra('/series/', page, 2)}`));
      const mg = u.pathname.match(/^\/genero\/(\w+)\/$/);
      if (mg && DEL_GENERO[mg[1]]) return html(pagina(`Género: ${mg[1]}`, `<h1>${GENEROS.find(x => x[0] === mg[1])[1]}</h1>${generos}${grilla(DEL_GENERO[mg[1]].map(i => SERIES[i]))}`));
    }
    return no();
  });
  return new Promise((ok) => srv.listen(0, '127.0.0.1', () => {
    const url = `http://127.0.0.1:${srv.address().port}`;
    ok({ url, pedidos, estado, cuantas: (r) => pedidos[r] || 0,
      cerrar: () => new Promise(fin => { srv.closeAllConnections(); srv.close(() => fin()); }) });
  }));
}

module.exports = { iniciarCatalogo, SERIES, DEL_GENERO };
