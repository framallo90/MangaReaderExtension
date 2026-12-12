// Pruebas del programa. Corren dentro de Electron ("npm run prueba") contra el sitio de
// prueba de tests/sitio.js: exploran los tres niveles, bajan capítulos a una carpeta
// temporal y miran los archivos que quedaron. Si la variable CAPTURAS nombra una carpeta,
// guardan ahí una captura de la interfaz.
const fs = require('fs'), os = require('os'), path = require('path');
const { iniciar } = require('./sitio');
const { iniciarProxy } = require('./proxy');
const { probarFreno } = require('./freno');
const { probarGaleria } = require('./galeria');
// (0.12.5) los sitios de prueba del catálogo: uno por caso, cada uno con su origen
const { iniciarCatalogo, SERIES: SERIES_CAT, DEL_GENERO } = require('./catalogos');
// (0.12.0) la lectura de los archivos por dentro, y una imagen de verdad para los archivos de prueba
const { probarIntegridad, integridad, JPG: JPG_DE_PRUEBA } = require('./integridad');
const { pdfPages, zipNames } = require('../../tests/navegador');
const dormir = (ms) => new Promise(r => setTimeout(r, ms));
// Un freno de un minuto, leído en ms o en segundos ("sigo en 58 s")
const minuto = (ms) => (ms >= 55000 && ms <= 60000 ? 'entre 55 y 60 s' : `${Math.round(ms / 1000)} s`);
const minutoN = (n) => (n >= 55 && n <= 60 ? 'entre 55 y 60 s' : `${n} s`);

module.exports = async function probar(api) {
  let fallas = 0;
  const eq = (etiqueta, obtenido, esperado) => {
    const g = typeof obtenido === 'string' ? obtenido : JSON.stringify(obtenido), w = typeof esperado === 'string' ? esperado : JSON.stringify(esperado);
    if (g !== w) fallas++;
    console.log((g === w ? 'OK   ' : 'FALLA') + ' ' + etiqueta + ' → ' + g + (g === w ? '' : '   (esperado: ' + w + ')'));
  };
  const sitio = await iniciar();
  const S = sitio.url;
  const tapas = await iniciar({ tapas: true });       // otro sitio, con la portada llena de tapas
  const T = tapas.url;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mr-programa-'));
  const temporales = [tmp];                           // carpetas a borrar al terminar
  const lista = (r, tipo) => r.listas.find(l => l.tipo === tipo);
  const ls = (rel) => { try { return fs.readdirSync(path.join(tmp, rel)).sort().join(' | '); } catch { return '(no existe)'; } };
  // (fase 2: la dirección del sitio de prueba o del proxy, que cambia de puerto en cada corrida, se escribe "S": el motivo de un
  // capítulo que agotó los reintentos de una imagen dice cuál fue)
  const estados = (cola) => cola.map(t => `${t.nombre || t.texto}: ${t.estado}${t.detalle ? ' (' + t.detalle + ')' : ''}`).join(' ; ').replace(/http:\/\/127\.0\.0\.1:\d+/g, 'S');
  console.log(`== Programa · núcleo de ${api.nucleo.version}`);

  try {
    console.log('\n── El freno (la regla de la extensión, en Node)');
    probarFreno(eq);

    console.log('\n── La galería del sitio: las reglas del recorrido (en Node, con un sitio de mentira)');
    await probarGaleria(eq);

    console.log('\n── No perder trabajo: los archivos leídos por dentro, lo ya verificado y el crudo (en Node)');
    await probarIntegridad(eq);

    console.log('\n── Explorar: catálogo → serie → capítulo');
    const cat = await api.analizar(S + '/');
    eq('catálogo: no es un capítulo y no hay lista de capítulos', `${cat.capitulo} ${!!lista(cat, 'capitulos')}`, 'null false');
    eq('catálogo: la primera lista son los títulos', lista(cat, 'titulos').items.map(i => i.texto).join(', '), 'Alfa, Beta, Gama 3, Delta');
    eq('catálogo: ninguna lista trae el archivo por mes', cat.listas.some(l => l.items.some(i => /2021/.test(i.url))), false);
    eq('catálogo: página siguiente', cat.siguiente, S + '/?page=2');
    eq('portada: encuentra el link al listado completo', cat.catalogos.map(c => `${c.texto} → ${c.url.replace(S, '')}`).join(', '), 'Directorio → /directorio/');
    eq('portada: los links de paginación no entran como títulos', cat.listas.some(l => l.items.some(i => /page=/.test(i.url))), false);

    // Seguir la paginación: junta las páginas siguientes
    const mas = await api.seguir(cat.siguiente, 10, cat.listas.map(l => l.id));
    eq('seguir la paginación: junta las páginas que faltan', `${mas.listas.find(l => l.nombre === '/serie').items.map(i => i.texto).join(', ')} · ${mas.paginas} páginas · sigue: "${mas.siguiente}"`,
      'Épsilon, Zeta, Alfa, Eta · 2 páginas · sigue: ""');
    const una = await api.seguir(cat.siguiente, 1);
    eq('seguir de a una: dice desde dónde continuar', `${una.paginas} · ${una.siguiente.replace(S, '')}`, '1 · /?page=3');

    // Un listado que carga más títulos a medida que se baja
    const dir = await api.analizar(S + '/directorio/');
    eq('directorio que carga al bajar: trae los 15 títulos', `${lista(dir, 'titulos').items.length}: ${lista(dir, 'titulos').items.map(i => i.texto).join(', ')} · ${dir.sigueCreciendo}`,
      '15: Alfa, Beta, Delta, Épsilon, Zeta, Eta, Theta, Iota, Kappa, Lambda, Mu, Nu, Xi, Ómicron, Pi · false');

    const alfa = await api.analizar(lista(cat, 'titulos').items[0].url);
    const caps = lista(alfa, 'capitulos');
    eq('serie: capítulos en orden, con su número', caps.items.map(i => `${i.numero}=${i.texto}`).join(' '), '1=Capítulo 1 2=Capítulo 2 3=Capítulo 3 4=Capítulo 4');
    eq('serie: cada capítulo con el volumen que tenía arriba', caps.items.map(i => i.seccion).join(' | '), 'Volumen 1 | Volumen 1 | Volumen 2 | Volumen 2');
    eq('serie: las otras series quedan como títulos, sin sección', alfa.listas.find(l => l.tipo === 'titulos' && l.nombre === '/serie').items.map(i => i.texto + i.seccion).join(', '), 'Beta, Gama 3, Delta');

    const beta = await api.analizar(S + '/serie/beta/');
    eq('serie con códigos en la dirección: el número sale del texto del link', lista(beta, 'capitulos').items.map(i => `${i.numero}=${i.url.replace(S, '')}`).join(' '),
      '1=/ver/9000001 2=/ver/9000002 3=/ver/9000003');

    console.log('\n── Capítulos con href hash y listas ocultas');
    const cp = await api.analizar(S + '/capitulos-prueba/');
    const capitulosDe = (r) => lista(r, 'capitulos')?.items || [];
    const cps = capitulosDe(cp);
    const nums = cps.map(i => i.numero);
    const esperado = [...Array(109)].map((_, i) => i + 1).join(',');
    eq('hash + ocultos, con códigos en la dirección: una sola lista de capítulos, primera entre todas', cp.listas.map(l => l.tipo).join(' '), 'capitulos titulos');
    eq('  con los 109 capítulos, del 1 al 109 y sin repetidos', `${nums.length} ${nums.join(',')}`, `109 ${esperado}`);
    const uno = (n) => { const i = cps.find(x => x.numero === n); return i ? `${n}=${i.url.replace(S, '')} "${i.texto}" x${i.versiones || 1}` : `${n}: no está`; };
    eq('  los de los botones "Empezar a leer" y "Último capítulo" quedan con su número y su nombre, y el 50 (subido tres veces) una sola vez', [1, 103, 50].map(uno).join(' · '),
      '1=/view_uploads/40001 "Capítulo 1" x1 · 103=/view_uploads/40103 "Capítulo 103" x1 · 50=/view_uploads/40050 "Capítulo 50" x3');
    const raros = await api.analizar(S + '/capitulos-raros/');
    eq('  un renglón "#" sin link real se descarta, sin quedarse con la dirección del de al lado; y con un data-chapter-number que no es un número vale el de la dirección',
      capitulosDe(raros).map(i => `${i.numero}=${i.url.replace(S, '')}`).join(' '), '1=/view_uploads/40001 2=/view_uploads/40002 3=/view_uploads/40003 4=/view_uploads/4');
    eq('  el botón href="#" de un menú no le cambia el nombre al primer link', raros.listas.find(l => l.tipo === 'titulos' && l.nombre === '/serie')?.items.map(i => i.texto).join(', '), 'Alfa, Beta, Delta');
    const envueltos = await api.analizar(S + '/capitulos-envueltos/');
    eq('  un data-number en el bloque que envuelve la lista no numera los renglones', capitulosDe(envueltos).map(i => i.numero).join(','), '1,2,3');
    eq('  el link en un ícono "#" y el número escrito al lado: el renglón entra, con su nombre', capitulosDe(envueltos).map(i => i.texto).join(' | '), 'Capítulo 1: Parte 1 | Capítulo 2: Parte 2 | Capítulo 3: Parte 3');
    eq('  data-number con la posición del renglón: vale el número que dice el texto', capitulosDe(await api.analizar(S + '/capitulos-ranking/')).map(i => i.numero).join(','), '101,102,103');
    const leidas = await api.analizar(S + '/mas-leidas/');
    eq('  un ranking de series con el puesto en data-number: son títulos, no capítulos', `${capitulosDe(leidas).length} capítulos · ${leidas.listas.find(l => l.tipo === 'titulos' && l.nombre === '/serie')?.items.map(i => i.texto).join(', ')}`,
      '0 capítulos · Alfa, Beta, Delta, Zeta');
    // (0.11.4) Un capítulo sin links a los otros cuyo desplegable dice "Cargando..." hasta que se lo toca
    // (como one-piece-fans2.com): el explorador lo despierta con un clic, sin navegar, y la lista por
    // número sale con todos. Hasta la 0.11.3 no había lista: la extensión veía un solo capítulo.
    const perezosa = await api.analizar(S + '/perezosa/leer/03');
    const porNumero = perezosa.listas.find(l => l.id === 'x:extension');
    eq('un capítulo cuyo desplegable dice "Cargando..." hasta que se lo toca: lo despierta sin navegar y la lista por número trae los 12, cada uno con su dirección',
      `${perezosa.url.replace(S, '')} · ` + (porNumero ? `${porNumero.items.length} · ${[porNumero.items[0], porNumero.items[porNumero.items.length - 1]].map(i => i.numero + ' ' + i.url.replace(S, '')).join(' · ')}`
        : 'sin la lista por número (' + (perezosa.listas.map(l => `${l.tipo} ${l.items.length}`).join(' | ') || 'ninguna') + ')'),
      '/perezosa/leer/03 · 12 · 1 /perezosa/leer/01 · 12 /perezosa/leer/12');

    const cap = await api.analizar(S + '/leer/alfa-2/');
    eq('capítulo: lo reconoce y propone el nombre', `${cap.capitulo.serie} ${cap.capitulo.numero} → ${cap.capitulo.nombre}`, 'Alfa 2 → Alfa/Alfa 0002');
    eq('página que no existe: lo dice', await api.analizar(S + '/leer/alfa-9/').then(() => 'sin error', e => e.message), 'La página respondió HTTP 404');
    eq('dirección que no es http: lo dice', await api.analizar('file:///c:/windows/win.ini').then(() => 'sin error', e => e.message),
      'La dirección tiene que empezar con http:// o https://');

    console.log('\n── Bajar capítulos');
    api.encolar(caps.items.slice(0, 2), { carpeta: tmp, formatos: { pdf: true, cbz: true, imgs: true } });
    eq('dos capítulos en PDF, CBZ e imágenes', estados(await api.colaVacia()), 'Alfa/Alfa 0001: listo (6 páginas) ; Alfa/Alfa 0002: listo (6 páginas)');
    eq('  archivos, con el nombre que sale del título de cada capítulo', ls('Alfa'), 'Alfa 0001 | Alfa 0001.cbz | Alfa 0001.pdf | Alfa 0002 | Alfa 0002.cbz | Alfa 0002.pdf');
    eq('  PDF con sus 6 páginas (con carga diferida)', pdfPages(path.join(tmp, 'Alfa', 'Alfa 0002.pdf')), '6 × 420x640');
    eq('  CBZ', zipNames(path.join(tmp, 'Alfa', 'Alfa 0001.cbz')).join(' '), '001.jpg 002.jpg 003.jpg 004.jpg 005.jpg 006.jpg ComicInfo.xml');
    eq('  imágenes sueltas', ls('Alfa/Alfa 0001'), 'pagina_001.jpg | pagina_002.jpg | pagina_003.jpg | pagina_004.jpg | pagina_005.jpg | pagina_006.jpg');
    api.limpiar();

    // La serie escrita y el número de la lista mandan cuando la página no dice nada.
    // Este servidor de imágenes exige el Referer del sitio.
    api.encolar(lista(beta, 'capitulos').items.slice(0, 2), { carpeta: tmp, serie: 'Beta', formatos: { pdf: true, cbz: false, imgs: false } });
    eq('capítulos sin número en la dirección ni en el título', estados(await api.colaVacia()), 'Beta/Beta 0001: listo (6 páginas) ; Beta/Beta 0002: listo (6 páginas)');
    eq('  las imágenes se pidieron con el Referer del sitio', `${sitio.pedidos.sinReferer} ${pdfPages(path.join(tmp, 'Beta', 'Beta 0002.pdf'))}`, '0 6 × 420x640');
    api.limpiar();

    const abiertos = sitio.pedidos.capitulos['/leer/alfa-1/'];
    api.encolar([caps.items[0], { url: S + '/leer/alfa-9/', texto: 'No existe', numero: 9 }, { url: S + '/', texto: 'Catálogo' }], { carpeta: tmp, formatos: { pdf: true, cbz: true, imgs: true } });
    eq('lo que ya está se saltea, y lo que falla dice por qué', estados(await api.colaVacia()),
      'Alfa/Alfa 0001: ya estaba (ya está en la carpeta) ; No existe: falló (La página respondió HTTP 404) ; Catálogo: falló (Sin páginas (encontré 1))');     // el 1 es la tapa de una serie
    eq('  sin repetir archivos', ls('Alfa'), 'Alfa 0001 | Alfa 0001.cbz | Alfa 0001.pdf | Alfa 0002 | Alfa 0002.cbz | Alfa 0002.pdf');
    eq('  (para saber que ya estaba hubo que abrir el capítulo una vez más)', sitio.pedidos.capitulos['/leer/alfa-1/'] - abiertos, 1);
    api.limpiar();

    api.encolar([caps.items[1]], { carpeta: tmp, saltear: false, formatos: { pdf: true, cbz: false, imgs: false } });
    eq('sin "saltear": no pisa el archivo, guarda otro', estados(await api.colaVacia()) + ' · ' + ls('Alfa').includes('Alfa 0002 (1).pdf'), 'Alfa/Alfa 0002: listo (6 páginas) · true');
    api.limpiar();
    eq('sin formato elegido: lo dice', (() => { try { api.encolar(caps.items, { carpeta: tmp, formatos: { pdf: false, cbz: false, imgs: false } }); return 'sin error'; } catch (e) { return e.message; } })(), 'Elegí al menos un formato');


    console.log('\n── Lo que ya está en la carpeta');
    // Una serie "Gama" bajada a medias y de varias maneras: en su carpeta, en otra que se llama
    // casi igual, con una plantilla (en la carpeta de su tomo) y como imágenes sueltas
    // (desde la 0.12.0 saltear mira los archivos por dentro: tienen que ser un PDF, un CBZ y una imagen de verdad)
    const deVerdad = { '.pdf': fs.readFileSync(path.join(tmp, 'Alfa', 'Alfa 0001.pdf')), '.cbz': fs.readFileSync(path.join(tmp, 'Alfa', 'Alfa 0001.cbz')), '.jpg': JPG_DE_PRUEBA };
    const poner = (rel) => { const f = path.join(tmp, ...rel.split('/')); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, deVerdad[path.extname(f)] || 'x'); };
    for (const rel of ['Gama/Gama 0001.pdf', 'Gama Manga/Gama Manga 0002.pdf', 'Gama/Tomo 2/Gama 0003 - Capítulo 3.cbz', 'Gama/Gama 0004/pagina_001.jpg', 'Gama Dos/Gama Dos 0005.pdf']) poner(rel);
    const soloPdf = { pdf: true, cbz: false, imgs: false };
    const enPdf = api.revisarDisco({ serie: 'Gama', numeros: [1, 2, 3, 4, 5, 6], carpeta: tmp, formatos: soloPdf });
    eq('lo que ya está de una serie: por número, con cualquier nombre de archivo y en carpetas que se llaman casi igual',
      `tengo ${enPdf.tengo} · faltan ${enPdf.faltan} (${enPdf.cuantosFaltan}) · ${enPdf.carpetas.join(', ')}`, 'tengo 1,2,3,4 · faltan 5–6 (2) · Gama, Gama Manga');
    eq('  otra serie que empieza igual no cuenta ("Gama Dos")', enPdf.tengo.includes(5), false);
    eq('  cuenta cualquier formato, y dice cuáles están en otro que el pedido (el 3 en CBZ, guardado con plantilla en la carpeta de su tomo; el 4 en imágenes)',
      enPdf.enOtro.map(o => `${o.numero} en ${o.formato}`).join(', ') + ' · pidiendo CBZ: ' + api.revisarDisco({ serie: 'gama', numeros: [1, 2, 3, 4], carpeta: tmp, formatos: { pdf: false, cbz: true, imgs: false } }).enOtro.map(o => o.numero), '3 en cbz, 4 en imgs · pidiendo CBZ: 1,2,4');
    eq('  sin saber la serie no se marca nada', api.revisarDisco({ serie: '', numeros: [1, 2], carpeta: tmp, formatos: soloPdf }).tengo.length, 0);
    api.encolar([{ url: S + '/leer/alfa-2/', texto: 'Capítulo 2', numero: 2 }], { carpeta: tmp, serie: 'Gama', formatos: soloPdf });
    eq('al bajar, lo que ya está con otro nombre se saltea en vez de duplicarse', estados(await api.colaVacia()) + ' · ' + ls('Gama'),
      'Gama/Gama 0002: ya estaba (ya está en la carpeta) · Gama 0001.pdf | Gama 0004 | Tomo 2');
    api.limpiar();

    console.log('\n── Plantilla de nombres y sagas propias');
    api.guardarConfig({ plantilla: '{serie}/{volumen}/{serie} {numero} - {titulo}' });
    api.encolar([{ url: S + '/leer/alfa-3/', texto: 'Capítulo 3', numero: 3, volumen: 'Volumen 2', titulo: 'Capítulo 3' }, { url: S + '/leer/alfa-4/', texto: 'x', numero: 4 }],
      { carpeta: tmp, serie: 'Con Plantilla', formatos: soloPdf });
    eq('con una plantilla propia, el tomo y el nombre del capítulo van al nombre; si no los hay, no queda el hueco', estados(await api.colaVacia()),
      'Con Plantilla/Volumen 2/Con Plantilla 0003 - Capítulo 3: listo (6 páginas) ; Con Plantilla/Con Plantilla 0004: listo (6 páginas)');
    eq('  el archivo queda en la carpeta de su tomo', ls('Con Plantilla/Volumen 2'), 'Con Plantilla 0003 - Capítulo 3.pdf');
    api.limpiar();
    const vista = api.vistaDePlantilla('{serie}/{capitulo}');
    eq('vista previa de una plantilla, con sus avisos', `${vista.lista} · ${vista.suelto} · choca ${vista.choca} · ${vista.raros}`, 'One Piece/{capitulo} · Naruto/{capitulo} · choca true · {capitulo}');
    api.guardarConfig({ plantilla: '', sagasTexto: 'Con Sagas\n1-2 El comienzo\n3- El final' });
    api.encolar([{ url: S + '/leer/alfa-3/', texto: 'x', numero: 3 }], { carpeta: tmp, serie: 'Con Sagas', formatos: soloPdf });
    eq('con sagas propias, cada capítulo va a la carpeta de su saga', estados(await api.colaVacia()), 'Con Sagas/02 El final/Con Sagas 0003: listo (6 páginas)');
    api.guardarConfig({ sagasTexto: '' });
    api.limpiar();

    console.log('\n── Reintentar lo que falló');
    // (primero el que no existe: después del 503 el sitio queda frenado un minuto y el otro esperaría)
    api.encolar([{ url: S + '/leer/alfa-9/', texto: 'No existe', numero: 9 }, { url: S + '/leer/inestable-1/', texto: 'Capítulo 1', numero: 1 }], { carpeta: tmp, serie: 'Inestable', formatos: soloPdf });
    eq('un capítulo que no existe y otro al que no le baja una página (responde 503): el armador corta y no guarda nada a medias', estados(await api.colaVacia()) + ' · ' + ls('Inestable'),
      'No existe: falló (La página respondió HTTP 404) ; Inestable/Inestable 0001: incompleto (no guardé nada, para no dejarlo a medias · el sitio pidió esperar (HTTP 503) con S/img/inestable/1/3.jpg) · (no existe)');
    // Que el capítulo quede incompleto no alcanza: hay que ver que el armador esperó de verdad.
    // Son 6 pedidos de esa imagen (el primero, 3 después de esperar 2, 4 y 8 s, y 2 reintentos
    // comunes a los 0,7 y 1,4 s): entre el primero y el último pasan más de 16 segundos.
    const horas = (u) => sitio.pedidos.horas[u] || [];
    const tramo = (h, a, b) => (h.length > Math.max(a, b) ? h[b] - h[a] : -1);
    const inestable = horas('/img/inestable/1/3.jpg');
    eq('  el armador la pidió 6 veces, con sus esperas en el medio (2 + 4 + 8 + 0,7 + 1,4 s)',
      `${inestable.length} pedidos · ${tramo(inestable, 0, 5) >= 16100 ? 'más de 16 s' : tramo(inestable, 0, 5) + ' ms'} entre el primero y el último · la primera espera, ${tramo(inestable, 0, 1) >= 2000 ? 'de 2 s o más' : tramo(inestable, 0, 1) + ' ms'}`,
      '6 pedidos · más de 16 s entre el primero y el último · la primera espera, de 2 s o más');
    eq('  y el sitio queda frenado un minuto (503 sin Retry-After, como en la extensión)', minuto(api.esperaDe(S)), 'entre 55 y 60 s');
    eq('  el aviso de fin de cola lo cuenta', api.ultimoAviso(), '2 con problemas');
    api.olvidarEsperas();            // (el minuto entero se comprueba en la interfaz, más abajo, sin esperarlo)
    eq('reintentar: vuelve a la cola todo lo que no terminó bien', api.reintentar(), 2);
    // (0.12.0) las 5 que habían llegado antes del corte quedaron en el crudo: el reintento no las vuelve a pedir
    eq('  el incompleto sale entero, sin volver a pedir lo que ya había llegado, y no queda un archivo repetido al lado', estados(await api.colaVacia()) + ' · ' + ls('Inestable') + ' · ' + pdfPages(path.join(tmp, 'Inestable', 'Inestable 0001.pdf')),
      'No existe: falló (La página respondió HTTP 404) ; Inestable/Inestable 0001: listo (6 páginas · 5 ya estaban bajadas) · Inestable 0001.pdf · 6 × 420x640');
    eq('  al séptimo pedido el sitio la entrega', horas('/img/inestable/1/3.jpg').length, 7);
    eq('  y el aviso de fin de cola', api.ultimoAviso(), '1 guardado · 1 con problemas');
    api.limpiar();

    console.log('\n── El sitio pide esperar (503, con Retry-After y sin él)');
    const ocupado = (n) => ({ url: `${S}/leer/ocupado-${n}/`, texto: `Capítulo ${n}`, numero: n });
    const enOcupado = { carpeta: tmp, serie: 'Ocupado', formatos: soloPdf };
    const pedidosDe = (n) => horas(`/leer/ocupado-${n}/`);
    // La página de un capítulo responde 503 sin decir cuánto esperar: un minuto, como la extensión
    // (hasta la 0.10.2, el capítulo siguiente salía con la pausa de siempre, 1,5 s)
    api.encolar([ocupado(1)], enOcupado);
    eq('la página de un capítulo responde 503 sin Retry-After: falla con ese motivo', estados(await api.colaVacia()), 'Capítulo 1: falló (La página respondió HTTP 503: el sitio pidió esperar)');
    eq('  y el sitio queda frenado un minuto', minuto(api.esperaDe(S)), 'entre 55 y 60 s');
    // El capítulo siguiente de ese sitio no sale: queda en la cola y dice cuánto falta
    api.encolar([ocupado(3)], enOcupado);
    await dormir(2500);
    const enEspera = api.verCola().find(t => t.numero === 3) || {};
    const faltan = +((String(enEspera.detalle).match(/sigo en (\d+) s/) || [])[1] || 0);
    eq('  el capítulo que sigue, del mismo sitio, no sale: queda en la cola y dice cuánto falta',
      `${enEspera.estado} · ${String(enEspera.detalle).replace(/\d+ s$/, 'N s')} · ${minutoN(faltan)} · pedidos: ${pedidosDe(3).length}`, 'en cola · el sitio pidió esperar: sigo en N s · entre 55 y 60 s · pedidos: 0');
    api.cancelar();
    await api.colaVacia();
    await dormir(1200);
    eq('  al cancelarlo, no sale', `${api.verCola().find(t => t.numero === 3)?.estado} · pedidos: ${pedidosDe(3).length}`, 'cancelado · pedidos: 0');
    api.olvidarEsperas();
    eq('  con el sitio libre, Reintentar baja los dos (el que falló y el cancelado)', api.reintentar() + ' · ' + estados(await api.colaVacia()),
      '2 · Ocupado/Ocupado 0001: listo (6 páginas) ; Ocupado/Ocupado 0003: listo (6 páginas)');
    api.limpiar();
    let cuando;
    // Con Retry-After: 3 → el reintento del capítulo no sale antes de esos 3 segundos
    api.encolar([ocupado(2)], enOcupado);
    eq('la página responde 503 con Retry-After: 3', estados(await api.colaVacia()), 'Capítulo 2: falló (La página respondió HTTP 503: el sitio pidió esperar)');
    cuando = Date.now();
    api.reintentar();                                        // enseguida: el que tiene que esperar es el programa
    const trasReintentar = estados(await api.colaVacia());
    eq('  el reintento, pedido enseguida, espera lo que pidió el sitio: entre el fallo y el pedido nuevo pasan 3 s o más',
      `${trasReintentar} · ${tramo(pedidosDe(2), 0, 1) >= 3000 ? '3 s o más' : tramo(pedidosDe(2), 0, 1) + ' ms'} · ${Date.now() - cuando >= 2000 ? 'esperó' : 'no esperó'}`,
      'Ocupado/Ocupado 0002: listo (6 páginas) · 3 s o más · esperó');
    api.limpiar();
    // …y el capítulo siguiente de la cola tampoco. El que sigue tiene una imagen que también pide esperar 3 s.
    api.encolar([ocupado(5), ocupado(4)], enOcupado);
    eq('en una cola, el capítulo que sigue a uno con Retry-After: 3 también espera', estados(await api.colaVacia()),
      'Capítulo 5: falló (La página respondió HTTP 503: el sitio pidió esperar) ; Ocupado/Ocupado 0004: listo (6 páginas)');
    eq('  entre el 503 y el pedido del capítulo siguiente pasan 3 s o más', pedidosDe(4)[0] - pedidosDe(5)[0] >= 3000 ? '3 s o más' : `${pedidosDe(4)[0] - pedidosDe(5)[0]} ms`, '3 s o más');
    const imagen = horas('/img/ocupado/4/2.jpg');
    eq('  una imagen que responde 503 con Retry-After: 3 se vuelve a pedir recién a los 3 s (sin leerlo serían 2), y el capítulo sale entero',
      `${imagen.length} pedidos · ${tramo(imagen, 0, 1) >= 3000 ? '3 s o más' : tramo(imagen, 0, 1) + ' ms'} · ${pdfPages(path.join(tmp, 'Ocupado', 'Ocupado 0004.pdf'))}`, '2 pedidos · 3 s o más · 6 × 420x640');
    api.reintentar();
    eq('  con el sitio ya libre, Reintentar baja el que había fallado', estados(await api.colaVacia()).split(' ; ')[0], 'Ocupado/Ocupado 0005: listo (6 páginas)');
    api.limpiar();
    // Un 429 sin cuerpo (y con Content-Length: 0). En la 0.10.3 se agregó el camino de una carga que
    // falla con la respuesta vista, por si Chromium lo daba así; en la 0.10.4 se comprobó que en
    // Electron 45.4.1 llega como una navegación con su código, como cualquier 429: ese camino es
    // preventivo. Acá se comprueba por dónde se supo de verdad.
    api.encolar([{ url: `${S}/leer/vacio-1/`, texto: 'Capítulo 1', numero: 1 }], { carpeta: tmp, serie: 'Vacio', formatos: soloPdf });
    eq('la página responde 429 sin cuerpo: llega como una navegación con su código (no como una carga fallida), falla con el motivo y el sitio queda frenado un minuto',
      `${estados(await api.colaVacia())} · se supo por: ${api.ultimaDeteccion()?.via} · ${minuto(api.esperaDe(S))}`, 'Capítulo 1: falló (La página respondió HTTP 429: el sitio pidió esperar) · se supo por: navegación · entre 55 y 60 s');
    api.olvidarEsperas();
    eq('  y al reintentar, sale', api.reintentar() + ' · ' + estados(await api.colaVacia()), '1 · Vacio/Vacio 0001: listo (6 páginas)');
    api.limpiar();
    // (0.10.3) La tapa de un "relacionado" (otra carpeta, del mismo sitio) responde 503: no es una página del capítulo y no lo corta
    api.encolar([{ url: `${S}/leer/relacionado-1/`, texto: 'Capítulo 1', numero: 1 }], { carpeta: tmp, serie: 'Relacionado', formatos: soloPdf });
    eq('la tapa de un "relacionado" (otra carpeta) responde 503: el capítulo sale entero y el sitio no queda frenado',
      `${estados(await api.colaVacia())} · la tapa se pidió: ${(sitio.pedidos.horas['/img/relacionados/beta.jpg'] || []).length > 0} · freno ${api.esperaDe(S)}`,
      'Relacionado/Relacionado 0001: listo (6 páginas) · la tapa se pidió: true · freno 0');
    api.limpiar();
    // Estas series no quedan para las pruebas que siguen, que cuentan lo que hay en el registro y en la carpeta
    for (const s of ['ocupado', 'vacio', 'relacionado']) api.quitarDelRegistro(s);
    for (const d of ['Ocupado', 'Vacio', 'Relacionado']) fs.rmSync(path.join(tmp, d), { recursive: true, force: true });

    console.log('\n── Revisar las páginas de un capítulo');
    const rev = await api.paginasDe(S + '/leer/avisos-1/');
    eq('todas las imágenes del capítulo, con lo que el filtro toma por publicidad y por qué', rev.paginas.map(p => p.url.split('/').pop().replace('.jpg', '') + (p.motivo ? ` [${p.motivo}]` : '')).join(' '),
      '1 2 3 aviso [enlace a otro sitio] 4 5 6');
    eq('  y los datos para guardarlo', `${rev.capitulo.serie} ${rev.capitulo.numero} · ${rev.nombre}`, 'Avisos 1 · Avisos/Avisos 0001');
    const abiertas = sitio.pedidos.avisos;
    // A mano: se pone el "aviso" (como si fuera una página mal detectada) y se saca la página 2
    api.encolar([{ url: S + '/leer/avisos-1/', texto: rev.nombre, numero: 1, paginas: rev.paginas.filter(p => !/\/2\.jpg$/.test(p.url)).map(p => p.url),
      info: { capitulo: rev.capitulo, nombre: rev.nombre, clave: rev.clave, titulo: rev.titulo, faltantes: rev.faltantes } }], { carpeta: tmp, formatos: soloPdf });
    eq('bajar con las páginas elegidas a mano: van esas, sin abrir el capítulo otra vez', estados(await api.colaVacia()) + ' · ' + pdfPages(path.join(tmp, 'Avisos', 'Avisos 0001.pdf')) + ' · ' + (sitio.pedidos.avisos - abiertas),
      'Avisos/Avisos 0001: listo (6 páginas) · 6 × 420x640 · 0');
    api.encolar([{ url: S + '/leer/avisos-1/', texto: 'x' }], { carpeta: tmp, saltear: false, formatos: soloPdf });
    eq('sin revisar, el filtro saca el aviso y la cola dice cuántas descartó', estados(await api.colaVacia()).split(' ; ').pop(), 'Avisos/Avisos 0001: listo (6 páginas (1 descartada como publicidad))');
    api.limpiar();

    console.log('\n── Páginas dibujadas de fondo (la detección de la extensión 2.11.3)');
    // La misma página de prueba que la extensión: 8 páginas numeradas de fondo y 18 tapas de otras obras alrededor
    const numeradas = (r) => r.paginas.map(p => p.url.replace(S, '').replace('/fx/img/numerada/', '') + (p.motivo ? ` [${p.motivo}]` : '')).join(' ');
    const deFondo = await api.analizar(S + '/fx/fondo.html');
    eq('explorar la página de fondos: es un capítulo (las tapas de alrededor no la hacen un listado), con sus 8 páginas',
      `${deFondo.capitulo?.serie} ${deFondo.capitulo?.numero} · ${deFondo.capitulo?.imagenes} páginas`, 'Serie Fondo 3 · 8 páginas');
    eq('  sus páginas: las 8, en orden, y ninguna tapa', numeradas(await api.paginasDe(S + '/fx/fondo.html')), '1.png 2.png 3.png 4.png 5.png 6.png 7.png 8.png');
    eq('  y con las tapas también dibujadas de fondo, lo mismo', numeradas(await api.paginasDe(S + '/fx/fondo.html?tapasDeFondo=1')), '1.png 2.png 3.png 4.png 5.png 6.png 7.png 8.png');
    // (Con la extensión 2.11.4) Un catálogo de verdad con un lector de fondo en la misma página: sus 12
    // tapas están juntas en una carpeta y mandan ellas (el lector de fondo decide solo cuando no). Antes
    // se miraba primero el lector de fondo y el catálogo pasaba por un capítulo.
    const catalogo = await api.analizar(S + '/fx/catalogo-fondo.html');
    eq('un catálogo con sus 12 tapas juntas en una carpeta y un lector de fondo de 4 páginas en la misma página: es un listado, con sus títulos',
      `${catalogo.capitulo} · ${(lista(catalogo, 'titulos')?.items || []).map(i => i.texto).join(', ') || JSON.stringify(catalogo.listas.map(l => l.tipo + ' ' + l.items.length))}`,
      'null · ' + Array.from({ length: 12 }, (_, i) => `Obra ${i + 1}`).join(', '));
    // …y la página de fondos sigue siendo un capítulo aunque algunas tapas compartan carpeta (3 de 18,
    // como las subidas de un mes): las imágenes deciden solo si su carpeta junta la mitad, como en la extensión
    const conCarpetaComun = await api.analizar(S + '/fx/fondo.html?carpetaComun=3');
    eq('  la página de fondos con 3 de sus 18 tapas en una misma carpeta: sigue siendo un capítulo, con sus 8 páginas',
      `${conCarpetaComun.capitulo?.serie} ${conCarpetaComun.capitulo?.numero} · ${conCarpetaComun.capitulo?.imagenes} páginas`, 'Serie Fondo 3 · 8 páginas');
    api.encolar([{ url: S + '/fx/fondo.html', texto: 'Capítulo 3' }], { carpeta: tmp, formatos: soloPdf });
    eq('  bajarla: un PDF con las 8', estados(await api.colaVacia()) + ' · ' + pdfPages(path.join(tmp, 'Serie Fondo', 'Serie Fondo 0003.pdf')), 'Serie Fondo/Serie Fondo 0003: listo (8 páginas) · 8 × 420x640');
    api.limpiar();
    // (no queda para las pruebas que siguen, que cuentan lo que hay en el registro)
    api.quitarDelRegistro('seriefondo');
    fs.rmSync(path.join(tmp, 'Serie Fondo'), { recursive: true, force: true });

    console.log('\n── El registro de descargas y tu colección');
    eq('el registro anota lo que salió bien, por serie', api.verRegistro().map(s => `${s.serie} ${s.desde}-${s.hasta} (${s.cuantos})`).join(' | '),
      'Alfa 1-2 (2) | Avisos 1-1 (1) | Beta 1-2 (2) | Con Plantilla 3-4 (2) | Con Sagas 3-3 (1) | Inestable 1-1 (1)');
    fs.rmSync(path.join(tmp, 'Con Plantilla'), { recursive: true, force: true });
    const sinArchivos = api.revisarDisco({ serie: 'con plantilla', numeros: [3, 4, 5], carpeta: tmp, formatos: soloPdf });
    eq('lo que se bajó sigue anotado aunque ya no esté en la carpeta, con su fecha', `tengo ${sinArchivos.tengo.length} · ya bajados ${sinArchivos.bajados.map(b => b.numero)} · faltan ${sinArchivos.faltan} · ${sinArchivos.bajados[0]?.fecha === new Date().toISOString().slice(0, 10)}`,
      'tengo 0 · ya bajados 3,4 · faltan 5 · true');
    // Tu colección: otra carpeta, con su propia organización (como la de Google Drive)
    const coleccion = fs.mkdtempSync(path.join(os.tmpdir(), 'mr-coleccion-'));
    const aColeccion = (c) => String(c).replace(path.basename(coleccion), 'colección');
    for (const rel of ['Mangas/Gama/Gama 0007.pdf', 'Mangas/Gama/Capítulo 8.pdf', 'Mangas/Gama/Gama Tomo 9.pdf', 'Comics/Zeta/notas.txt']) {
      const f = path.join(coleccion, ...rel.split('/'));
      fs.mkdirSync(path.dirname(f), { recursive: true });
      fs.writeFileSync(f, deVerdad[path.extname(f)] || 'x');
    }
    temporales.push(coleccion);
    api.guardarConfig({ bibliotecas: [coleccion] });
    const conColeccion = api.revisarDisco({ serie: 'Gama', numeros: [1, 2, 7, 8, 9], carpeta: tmp, formatos: soloPdf });
    eq('tu colección: también se mira ahí, hasta dos carpetas adentro; un "Tomo 9" no es el capítulo 9', `tengo ${conColeccion.tengo} · faltan ${conColeccion.faltan} · ${conColeccion.carpetas.map(aColeccion).join(', ')}`,
      'tengo 1,2,7,8 · faltan 9 · Gama, Gama Manga, colección/Mangas/Gama');
    const tit = api.revisarTitulos({ nombres: ['Gama', 'Zeta Capítulo 5 hace 2 horas', 'Con Plantilla', 'Nada que ver'], carpeta: tmp });
    eq('en un catálogo: de qué títulos ya tenés algo, por el registro o por una carpeta de tu colección', tit.map(t => (t ? `${t.bajados} bajados${t.carpeta ? ' en ' + aColeccion(t.carpeta) : ''}` : '-')).join(' | '),
      '0 bajados en Gama | 0 bajados en colección/Comics/Zeta | 2 bajados | -');
    const cerca = api.revisarTitulos({ nombres: ['Gama Dos Color', 'Gam'], carpeta: tmp });
    eq('una carpeta de nombre parecido se avisa como pista, sin darla por tenida', cerca.map(t => (t ? `${t.bajados} bajados · parecida: ${t.parecida}` : '-')).join(' | '), '0 bajados · parecida: Gama Dos | -');
    const sinCarpeta = api.revisarDisco({ serie: 'Gama Dos Color', numeros: [5], carpeta: tmp, formatos: soloPdf });
    eq('  y en la lista de capítulos de esa serie no marca nada: solo deja la pista', `tengo ${sinCarpeta.tengo.length} · faltan ${sinCarpeta.faltan} · parecidas: ${sinCarpeta.parecidas.map(p => p.nombre)}`, 'tengo 0 · faltan 5 · parecidas: Gama Dos');
    api.encolar([{ url: S + '/leer/alfa-2/', texto: 'x', numero: 7 }], { carpeta: tmp, serie: 'Gama', formatos: soloPdf });
    eq('al bajar, lo que ya está en tu colección también se saltea', estados(await api.colaVacia()), 'Gama/Gama 0007: ya estaba (ya está en la carpeta)');
    api.limpiar();
    eq('quitar una serie del registro', api.quitarDelRegistro('conplantilla').some(s => s.serie === 'Con Plantilla') + ' · ' + api.revisarDisco({ serie: 'Con Plantilla', numeros: [3], carpeta: tmp, formatos: soloPdf }).bajados.length, 'false · 0');

    console.log('\n── Carpetas que no están, carpetas atadas a una serie y series seguidas');
    const noEsta = path.join(tmp, 'no-esta');
    api.guardarConfig({ bibliotecas: [coleccion, noEsta] });
    eq('una carpeta de la colección que no está a la vista se avisa', api.revisarDisco({ serie: 'Gama', numeros: [1], carpeta: tmp, formatos: soloPdf }).sinMirar.map(c => path.basename(c)).join(','), 'no-esta');
    eq('  y no se descarga a una carpeta que no está', (() => { try { api.encolar([{ url: S + '/leer/alfa-1/' }], { carpeta: path.join(noEsta, 'adentro'), formatos: soloPdf }); return 'sin error'; } catch (e) { return e.message.split(':')[0]; } })(),
      'La carpeta donde se guarda no está a la vista');
    api.guardarConfig({ bibliotecas: [coleccion] });
    // Una carpeta que se llama de otra forma, con los capítulos como carpetas de imágenes
    const otroNombre = path.join(tmp, 'Una Gama');
    for (const rel of ['Gama_Manga_0011_-_Sitio/pagina_001.jpg', 'Leido/Gama_Manga_0012_-_Sitio/pagina_001.jpg']) {
      const f = path.join(otroNombre, ...rel.split('/'));
      fs.mkdirSync(path.dirname(f), { recursive: true });
      fs.writeFileSync(f, 'x');
    }
    const antesDeAtar = api.revisarDisco({ serie: 'Gama', numeros: [11, 12], carpeta: tmp, formatos: soloPdf }).tengo.length;
    api.vincular('Gama', otroNombre);
    const atada = api.revisarDisco({ serie: 'Gama', numeros: [11, 12], carpeta: tmp, formatos: soloPdf });
    eq('atar a una serie una carpeta que se llama distinto: desde ahí cuentan sus capítulos', `antes ${antesDeAtar} · después ${atada.tengo} · ${atada.vinculadas} atada · ${atada.carpetas.filter(c => /Una Gama/.test(c)).length} en la lista`,
      'antes 0 · después 11,12 · 1 atada · 1 en la lista');
    api.desvincular('Gama');
    eq('  y el vínculo se puede quitar', api.revisarDisco({ serie: 'Gama', numeros: [11, 12], carpeta: tmp, formatos: soloPdf }).tengo.length, 0);

    api.guardarConfig({ carpeta: tmp });
    eq('seguir una serie pide su dirección y su nombre', (() => { try { api.seguirSerie({ url: S + '/serie/beta/', serie: '' }); return 'sin error'; } catch (e) { return e.message.slice(0, 26); } })(), 'Para seguir una serie hace');
    api.seguirSerie({ url: S + '/serie/alfa/', serie: 'Alfa' });
    api.seguirSerie({ url: S + '/serie/beta/', serie: 'Beta' });
    eq('  dos series seguidas, sin repetir', api.seguirSerie({ url: S + '/serie/beta/', serie: 'Beta' }).map(x => x.serie).join(', '), 'Alfa, Beta');
    const nov = await api.buscarNovedades();
    eq('buscar lo nuevo: de cada serie, lo que hay en su página y no tenés', nov.map(x => `${x.serie}: ${x.nuevos} (${x.rango}), tengo ${x.tengo} de ${x.cuantos}`).join(' | '),
      'Alfa: 2 (3–4), tengo 2 de 4 | Beta: 1 (3), tengo 2 de 3');
    eq('bajar lo nuevo de una serie: va a la cola con su nombre', api.bajarNovedades(S + '/serie/beta/').encolados + ' · ' + estados(await api.colaVacia()) + ' · ' + ls('Beta').includes('Beta 0003.pdf'),
      '1 · Beta/Beta 0003: listo (6 páginas) · true');
    api.limpiar();
    eq('  y después ya no figura como nuevo', (await api.buscarNovedades()).map(x => `${x.serie} ${x.nuevos}`).join(', '), 'Alfa 2, Beta 0');
    api.dejarDeSeguir(S + '/serie/alfa/');
    eq('dejar de seguir', api.dejarDeSeguir(S + '/serie/beta/').length, 0);
    // La portada de un sitio suele ser una grilla de tapas: imágenes grandes, como las páginas
    // de un capítulo, pero cada una lleva a otra página. No es un capítulo.
    console.log('\n── Portada con tapas');
    const pt = await api.analizar(T + '/');
    eq('portada llena de tapas: no la toma por un capítulo, y saca sus títulos', `${pt.capitulo} · ${lista(pt, 'titulos').items.map(i => i.texto).join(', ')}`,
      'null · Uno, Dos, Tres, Cuatro, Cinco, Seis, Siete, Ocho');
    eq('  encuentra el listado completo por el texto del link (con un ícono adelante) y por su dirección', pt.catalogos.map(c => `${c.texto} → ${c.url.replace(T, '')}`).join(' | '),
      '📚 Biblioteca → /biblioteca | Explorar todo → /directorio');
    const imgs = lista(pt, 'titulos').items.map(i => i.imagen.replace(T, ''));
    eq('  cada título trae su tapa, la envuelva el link o esté al lado en su tarjeta', imgs.join(' '),
      '/tapas/1.jpg /tapas/2.jpg /tapas/3.jpg /tapas/4.jpg /tapas/5.jpg /tapas/6.jpg /tapas/7.jpg /tapas/8.jpg');
    const mini = await api.tapa(T + imgs[0], T + '/');
    const original = fs.readFileSync(path.join(__dirname, '..', '..', 'tests', 'fixtures', 'pagina.jpg')).length;
    eq('  la miniatura de una tapa: una imagen chica, pedida con el Referer del sitio', `${mini.slice(0, 23)} · más chica que la original: ${Buffer.from(mini.slice(23), 'base64').length < original} · sin Referer: ${tapas.pedidos.sinReferer}`,
      'data:image/jpeg;base64, · más chica que la original: true · sin Referer: 0');
    eq('  pedir dos veces la misma no la baja de nuevo', await api.tapa(T + imgs[0], T + '/') === mini, true);
    eq('  lo que no es una imagen no pasa', await api.tapa(T + '/biblioteca', T + '/').then(() => 'pasó', e => e.message), 'No es una imagen');
    eq('  ni una dirección que no es de la web', await api.tapa('file:///c:/windows/win.ini', T + '/').then(() => 'pasó', e => e.message), 'La dirección de la imagen no es válida');
    eq('  los links de géneros van aparte, como filtros: no se mezclan con los títulos ni quedan primeros', pt.listas.map(l => `${l.tipo} ${l.items.length}`).join(' | '), 'titulos 8 | titulos 3 | filtros 10');
    const dos = await api.analizar(T + '/obra/2/dos');
    eq('una serie con el número en el renglón y no en el link, y más de un link por capítulo: igual arma su lista de capítulos',
      (lista(dos, 'capitulos')?.items || []).map(i => `${i.numero}=${i.texto}` + (i.versiones > 1 ? ` (${i.versiones})` : '')).join(' | '),
      '1=Capítulo 1 Leer | 2=Capítulo 2: El viaje Grupo A Grupo B (2) | 3=Capítulo 3: El final Grupo A');
    const nvd = await api.analizar(T + "/novedades");
    eq('tarjetas con tapa que dicen "Cap. N" (últimas actualizaciones) o con un código en la dirección: son títulos, no capítulos',
      nvd.listas.map(l => `${l.tipo} ${l.items.length}`).join(' | '), 'titulos 4 | titulos 4 | titulos 4');
    eq('  de cada tarjeta queda el nombre (lo escrito más grande) y, aparte, lo demás que decía', nvd.listas.slice(0, 2).map(l => `${l.items.map(i => i.texto).join(', ')} [${l.items[0].detalle}]`).join(' | '),
      'Uno, Dos, Tres, Cuatro [MANHWA · 9.00 · Cap. 12] | Cinco, Seis, Siete, Ocho [Finalizado · 204 caps]');
    const tres = await api.analizar(T + '/obra/3/tres'), seis = await api.analizar(T + '/obra/6/seis');
    const molde = (r) => { const l = lista(r, 'capitulos'); return !l ? 'sin capítulos' : `${l.items.map(i => i.numero).join(',')} · ${l.molde ? l.molde.pre.replace(T, '') + '#' + l.molde.post + ' · ' + l.molde.ancho : 'sin molde'}`; };
    eq('una obra que muestra solo el primer capítulo y el último: da el molde para pedir los del medio por número', molde(tres), '1,40 · /lector-tres/# · 0');
    eq('  con ceros adelante en la dirección, dice de cuántas cifras', molde(seis), '7,120 · /leer-seis/cap-#-es · 3');
    const cuatro = await api.analizar(T + '/obra/4/cuatro'), cinco = await api.analizar(T + '/obra/5/cinco');
    eq('una lista que aparece al tocar la pestaña "Capítulos" y sigue con "Mostrar más": la despliega entera', `${lista(cuatro, 'capitulos')?.items.length} capítulos`, '15 capítulos');
    eq('una lista en un panel con su propia barra, que carga más al bajar: lo baja hasta el final', `${lista(cinco, 'capitulos')?.items.length} capítulos`, '12 capítulos');

    console.log('\n── El buscador del sitio');
    const app = await api.analizar(S + '/app/');
    eq('lo encuentra en un formulario (con sus campos ocultos), en lo que declara el sitio y en un cuadro suelto; y si no hay, no inventa',
      [pt.buscador?.plantilla?.replace(T, ''), cat.buscador?.plantilla?.replace(S, ''), JSON.stringify(app.buscador).split(S).join(''), String(alfa.buscador)].join(' | '),
      '/buscar?tipo=todo&q={q} | /buscar?s={q} | {"enPagina":true,"pagina":"/app/"} | null');
    const b1 = await api.buscarEnSitio({ ...pt.buscador, texto: 'ci', conocidas: [pt.listas[0].id] });
    eq('buscar con el formulario del sitio: un resultado solo también arma lista, con su tapa', `${b1.listas[0].items.map(i => i.texto + (i.imagen ? ' (con tapa)' : '')).join(', ')} · ${tapas.pedidos.busquedas.join(' ')}`,
      'Cinco (con tapa) · tipo=todo&q=ci');
    await api.buscarEnSitio({ ...pt.buscador, texto: '  año   1 ' });
    eq('  lo buscado viaja bien escrito en la dirección', tapas.pedidos.busquedas[1], 'tipo=todo&q=a%C3%B1o%201');
    const b2 = await api.buscarEnSitio({ ...cat.buscador, texto: 'et' });
    eq('buscar con la dirección que declara el sitio', b2.listas.find(l => l.nombre === '/serie')?.items.map(i => i.texto).join(', '), 'Beta, Zeta, Eta, Theta');
    const b3 = await api.buscarEnSitio({ ...app.buscador, texto: 'pi' });
    eq('buscar escribiendo en un cuadro suelto: quedan solo los links que aparecieron (los resultados), no el menú', b3.listas.map(l => `${l.tipo}: ${l.items.map(i => i.texto).join(', ')}`).join(' | '), 'titulos: Pi');
    eq('  sin nada que buscar, lo dice', await api.buscarEnSitio({ ...pt.buscador, texto: '  ' }).then(() => 'pasó', e => e.message), 'Escribí qué querés buscar');
    eq('  y una plantilla que no es una dirección no se usa', await api.buscarEnSitio({ plantilla: 'file:///c:/x?{q}', texto: 'a' }).then(() => 'pasó', e => e.message), 'El buscador de este sitio no se puede usar desde acá');
    eq('  el error de una página llega con su mensaje limpio (es lo que muestra la interfaz) y la pila aparte',
      await api.buscarEnSitio({ pagina: S + '/serie/alfa/', texto: 'a' }).then(() => 'pasó', e => `${e.message} · pila de la página: ${/pagina\.js/.test(e.stack || '')}`), 'No encontré el buscador de esta página · pila de la página: true');

    console.log('\n── Portada con tapas (sigue)');
    const bib = await api.analizar(T + '/biblioteca');
    eq('el listado completo, con una tapa por obra, tampoco es un capítulo', `${bib.capitulo} · ${lista(bib, 'titulos').items.length} títulos`, 'null · 12 títulos');
    const l5 = await api.analizar(T + '/lector/5'), l7 = await api.analizar(T + '/lector/7');
    eq('un capítulo sigue siéndolo aunque sus páginas sean links al capítulo siguiente y tenga tapas de otras obras al final',
      `${l5.capitulo?.serie} ${l5.capitulo?.numero} · ${l5.capitulo?.imagenes} imágenes`, 'Obra Uno 5 · 6 imágenes');
    eq('y aunque cada página sea un link a su vista de a una', `${l7.capitulo?.serie} ${l7.capitulo?.numero}`, 'Obra Uno 7');

    console.log('\n── Favoritos (links guardados)');
    const nombres = (l) => l.map(s => s.nombre).join(', ');
    const pegada = api.guardarLinks({ texto: ['Manga en español:', `Sitio de prueba: ${S}/ — el catálogo de prueba`, `- [Alfa](${S}/serie/alfa/) la serie con volúmenes`,
      'otro-sitio.example/catalogo', `${S}/serie/alfa`, 'un renglón sin link'].join('\n') });
    eq('cargar una lista pegada: un link por renglón, con nombre, sin nombre o en Markdown', `${pegada.agregados} agregados, ${pegada.repetidos} repetido · ${nombres(pegada.lista)}`,
      '3 agregados, 1 repetido · Sitio de prueba, Alfa, otro-sitio.example');
    eq('  cada uno con su dirección completa y lo que tenía anotado', pegada.lista.map(s => `${s.url.replace(S, '')} [${s.descripcion}]`).join(' | '),
      '/ [el catálogo de prueba] | /serie/alfa/ [la serie con volúmenes] | https://otro-sitio.example/catalogo []');
    const otra = api.guardarLinks({ texto: `${S}/\nBeta ${S}/serie/beta/` });
    eq('cargar otra lista: los que ya estaban no se repiten', `${otra.agregados} agregado, ${otra.repetidos} repetido · ${otra.lista.length} en total`, '1 agregado, 1 repetido · 4 en total');
    eq('guardar una dirección suelta: el nombre sale de la dirección', nombres(api.guardarLinks({ sitio: { nombre: '', url: 'www.suelto.example/manga' } }).lista.slice(-1)), 'suelto.example');
    eq('  una que no es una página web: lo dice', (() => { try { api.guardarLinks({ sitio: { url: 'file:///c:/x' } }); return 'sin error'; } catch (e) { return e.message; } })(),
      'La dirección tiene que empezar con http:// o https://');
    eq('  un texto sin links: lo dice', (() => { try { api.guardarLinks({ texto: 'nada por acá' }); return 'sin error'; } catch (e) { return e.message; } })(), 'No encontré ningún link en lo que pegaste.');
    const exportado = JSON.stringify({ misSitios: [{ nombre: 'De la extensión', url: 'https://extension.example/', tipo: 'manga', idiomas: ['es'], descripcion: 'exportado' }, { nombre: 'Roto', url: 'javascript:x' }] });
    eq('cargar el archivo que exporta la extensión', nombres(api.guardarLinks({ texto: exportado }).lista.slice(-1)) + ' · ' + api.guardados().length, 'De la extensión · 6');
    eq('quitar uno (la misma dirección, con o sin barra final)', nombres(api.quitarLinks([`${S}/serie/alfa`])), 'Sitio de prueba, otro-sitio.example, Beta, suelto.example, De la extensión');
    api.quitarLinks(['https://otro-sitio.example/catalogo', 'https://www.suelto.example/manga', 'https://extension.example']);
    eq('quitar varios', nombres(api.guardados()), 'Sitio de prueba, Beta');

    console.log('\n── Interfaz');
    api.guardarConfig({ carpeta: tmp, formatos: { pdf: true, cbz: false, imgs: false } });
    const ui = await api.abrirUI(false);
    const consola = [];
    ui.webContents.on('console-message', (e) => { if (e.level === 'error' || e.level === 'warning') consola.push(e.message); });
    const en = (js) => ui.webContents.executeJavaScript(js, true);
    const hasta = async (js, que, ms = 30000) => {
      for (const fin = Date.now() + ms; Date.now() < fin;) { const v = await en(js).catch(() => null); if (v) return v; await new Promise(r => setTimeout(r, 200)); }
      const como = await en(`JSON.stringify({ estado: document.readyState, mr: typeof window.mr, carpeta: document.querySelector('#carpeta')?.textContent, aviso: document.querySelector('#estado')?.textContent })`).catch(e => e.message);
      throw new Error(`No llegó: ${que} · ${como}` + (consola.length ? ' · consola: ' + consola.slice(0, 3).join(' | ') : ''));
    };
    // Con CAPTURAS=<carpeta> guarda una captura de la interfaz. La ventana está oculta y dibuja con
    // atraso: se saca dos veces, y vale la segunda.
    const capturar = async (nombre) => {
      if (!process.env.CAPTURAS) return;
      fs.mkdirSync(process.env.CAPTURAS, { recursive: true });
      await ui.webContents.capturePage();
      await new Promise(r => setTimeout(r, 500));
      fs.writeFileSync(path.join(process.env.CAPTURAS, nombre + '.png'), (await ui.webContents.capturePage()).toPNG());
    };
    await hasta(`document.readyState === 'complete' && !!document.querySelector('#url') && document.querySelector('#carpeta').textContent.length > 0`, 'la interfaz');
    const titulos = () => en(`[...document.querySelectorAll('#lista .fila .txt')].map(e => e.textContent).join(', ')`);
    const rutaEnPantalla = () => en(`[...document.querySelectorAll('#ruta button')].map(e => e.textContent).join(' › ')`);
    const avisoEnPantalla = () => en(`document.querySelector('#estado').textContent`);

    // Pegar la portada de un sitio: encuentra el link al catálogo y entra solo
    await en(`document.querySelector('#url').value = ${JSON.stringify(S + '/')}; document.querySelector('#analizar').click()`);
    await hasta(`document.querySelectorAll('#lista .fila').length === 15`, 'el catálogo completo');
    eq('pegar la portada de un sitio: entra sola a su catálogo completo', await titulos(), 'Alfa, Beta, Delta, Épsilon, Zeta, Eta, Theta, Iota, Kappa, Lambda, Mu, Nu, Xi, Ómicron, Pi');
    eq('  y lo dice', (await avisoEnPantalla()).split('.')[0] + ' · ' + await rutaEnPantalla(),
      'Entré al catálogo que encontré en la portada ("Directorio"): 15 series en 1 página · Sitio de prueba – Catálogo › Sitio de prueba – Directorio');

    await hasta(`document.querySelectorAll('#lista .fila .esta').length === 3`, 'las marcas de lo que ya tenés');
    eq('  en el catálogo quedan marcados los títulos de los que ya bajaste algo y los que están en tu colección', await en(`[...document.querySelectorAll('#lista .fila')].filter(f => f.querySelector('.esta')).map(f => f.querySelector('.txt').textContent + ' ' + f.querySelector('.esta').textContent).join(' | ')`),
      'Alfa ✔ 2 bajados | Beta ✔ 3 bajados | Zeta ✔ en tu colección');
    await hasta(`document.querySelectorAll('#recientes option').length === 1`, 'la dirección anotada como reciente');
    eq('  la dirección que se pegó queda entre las recientes (la portada, no el catálogo al que entró)', api.config().recientes.map(r => `${r.titulo} → ${r.url.replace(S, '')}`).join(' | '), 'Sitio de prueba – Catálogo → /');
    // Volver a la portada por la ruta: muestra lo que tiene, la pista del catálogo y deja traer más páginas
    await en(`document.querySelector('#ruta button').click()`);
    await hasta(`document.querySelectorAll('#lista .fila').length === 4 && !document.querySelector('#siguiente').hidden`, 'la portada');
    eq('la portada: sus títulos y la pista del listado completo (desde la 0.12.5, en texto)', await titulos() + ' · ' + await en(`[...document.querySelectorAll('#pistasLinks a')].map(e => e.textContent).join(', ')`),
      'Alfa, Beta, Gama 3, Delta · El listado completo ›');
    await en(`document.querySelector('#siguiente').click()`);
    await hasta(`document.querySelectorAll('#lista .fila').length === 7`, 'las páginas siguientes');
    eq('"Traer más páginas": suma las siguientes, sin repetir', await titulos() + ' · ' + await avisoEnPantalla() + ' · ' + await en(`document.querySelector('#siguiente').hidden`),
      'Alfa, Beta, Gama 3, Delta, Épsilon, Zeta, Eta · Sumé 3 renglones a esta lista, de 2 páginas. No hay más páginas. · true');

    // "Traer todas": se vuelve a la portada (pasando por el directorio) y se junta el listado entero de un toque
    await en(`document.querySelector('#pistasLinks a').click()`);
    await hasta(`document.querySelectorAll('#lista .fila').length === 15`, 'el directorio');
    await en(`document.querySelector('#ruta button').click()`);
    await hasta(`document.querySelectorAll('#lista .fila').length === 4 && !document.querySelector('#todasLasPaginas').hidden`, 'la portada otra vez');
    await en(`document.querySelector('#todasLasPaginas').click()`);
    await hasta(`document.querySelectorAll('#lista .fila').length === 7 && document.querySelector('#todasLasPaginas').hidden`, 'todas las páginas del listado');
    eq('"Traer todas": sigue sola hasta el final del listado', await titulos() + ' · ' + await avisoEnPantalla() + ' · ' + await en(`document.querySelector('#todasLasPaginas').textContent`),
      'Alfa, Beta, Gama 3, Delta, Épsilon, Zeta, Eta · Sumé 3 renglones a esta lista, de 2 páginas. No hay más páginas. · Traer todas');

    await en(`document.querySelector('#lista .fila .entrar').click()`);
    await hasta(`document.querySelectorAll('#lista .seccion').length === 2`, 'los capítulos de la serie');
    eq('entrar a un título muestra sus capítulos por volumen',
      await en(`[...document.querySelectorAll('#lista > *')].map(e => e.classList.contains('seccion') ? '[' + e.querySelector('.txt').textContent + ']' : e.querySelector('.num').textContent).join(' ')`),
      '[Volumen 1] 1 2 [Volumen 2] 3 4');
    eq('  la ruta recuerda por dónde se entró', await en(`[...document.querySelectorAll('#ruta button')].map(e => e.textContent).join(' › ')`), 'Sitio de prueba – Catálogo › Alfa – Todos los capítulos');
    // Al entrar a un título, su nombre queda como serie y la lista marca lo que ya está en la carpeta
    await hasta(`!document.querySelector('#enDisco').hidden`, 'lo que ya está en la carpeta');
    eq('  al entrar a un título, su nombre queda puesto como serie', await en(`document.querySelector('#serie').value + ' ' + document.querySelector('#serie').classList.contains('auto')`), 'Alfa true');
    eq('  y la lista marca los capítulos que ya están en la carpeta y dice cuáles faltan', await en(`document.querySelector('#enDiscoTexto').textContent + ' · ' + [...document.querySelectorAll('#lista .fila')].map(f => f.querySelector('.num').textContent + (f.querySelector('.esta') ? '✔' : '')).join(' ')`),
      'Ya tenés 2 de 4. Te faltan: 3–4. · 1✔ 2✔ 3 4');
    eq('  (0.12.0) y en esa barra ofrece revisar por dentro los archivos de la serie', await en(`[...document.querySelectorAll('#enDiscoBotones button')].map(b => b.textContent).filter(t => t === 'Revisar carpeta').length`), 1);
    await en(`document.querySelector('#marcarFaltan').click()`);
    eq('  "Marcar los que faltan" tilda justo esos', await en(`[...document.querySelectorAll('#lista .fila')].map(f => f.querySelector('input').checked ? f.querySelector('.num').textContent : '').join('') + ' · ' + document.querySelector('#descargar').textContent`), '34 · Descargar 2 capítulos');
    await en(`document.querySelector('#ninguno').click()`);
    // Seguir la serie desde su lista, y buscar lo nuevo desde "Siguiendo"
    await en(`[...document.querySelectorAll('#enDiscoBotones button')].find(b => /Seguir esta serie/.test(b.textContent)).click()`);
    await hasta(`document.querySelector('#verSiguiendo').textContent === '📌 Siguiendo (1)'`, 'la serie seguida');
    await en(`document.querySelector('#verSiguiendo').click(); document.querySelector('#buscarNuevo').click()`);
    await hasta(`/nuevo/.test(document.querySelector('#siguiendoMsg').textContent)`, 'la búsqueda de lo nuevo', 60000);
    eq('  seguir la serie y "Buscar lo nuevo": dice qué capítulos hay que no tenés', await en(`document.querySelector('#siguiendoMsg').textContent + ' · ' + [...document.querySelectorAll('#siguiendoLista .guardado')].map(g => g.querySelector('.g-nombre').textContent + ': ' + g.querySelector('.g-datos').textContent + ' [' + (g.querySelector('.g-bajar')?.textContent || '') + ']').join(' | ')`),
      'Hay 2 capítulos nuevos. · Alfa: 2 nuevos: 3–4 [Bajar 2]');
    await en(`document.querySelector('#siguiendoLista .g-quitar').click()`);
    await hasta(`document.querySelector('#verSiguiendo').textContent === '📌 Siguiendo'`, 'la serie dejada de seguir');
    await en(`document.querySelector('#verSiguiendo').click()`);
    await en(`document.querySelectorAll('#lista .seccion input')[1].click()`);
    eq('  tildar un volumen marca sus capítulos', await en(`[...document.querySelectorAll('#lista .fila')].map(f => f.querySelector('input').checked ? f.querySelector('.num').textContent : '').join('') + ' · ' + document.querySelector('#descargar').textContent`), '34 · Descargar 2 capítulos');
    await en(`document.querySelector('#descargar').click()`);
    await api.colaVacia();
    eq('  descargar desde la interfaz', ls('Alfa').split(' | ').filter(n => /000[34]\.pdf$/.test(n)).join(' | '), 'Alfa 0003.pdf | Alfa 0004.pdf');
    await hasta(`document.querySelectorAll('#cola .tarea.listo').length === 2`, 'la cola en pantalla');
    eq('  la cola muestra el resultado', await en(`[...document.querySelectorAll('#cola .tarea')].map(t => t.querySelector('.t-nombre').textContent + ' ' + t.querySelector('.t-estado').textContent).join(' ; ')`),
      'Alfa/Alfa 0003 ✅ 6 páginas ; Alfa/Alfa 0004 ✅ 6 páginas');
    // El registro: si un capítulo que se bajó ya no está en la carpeta, igual queda marcado
    fs.rmSync(path.join(tmp, 'Alfa', 'Alfa 0003.pdf'));
    await en(`document.querySelector('#serie').dispatchEvent(new Event('input'))`);
    await hasta(`!!document.querySelector('#lista .fila .esta.antes')`, 'la marca del registro');
    eq('  lo que se bajó y ya no está en la carpeta queda marcado igual, por el registro', await en(`[...document.querySelectorAll('#lista .fila')].map(f => f.querySelector('.num').textContent + ' ' + (f.querySelector('.esta')?.textContent || '-')).join(' | ') + ' · ' + document.querySelector('#enDiscoTexto').textContent`),
      '1 ✔ ya está | 2 ✔ ya está | 3 ✔ ya lo bajaste | 4 ✔ ya está · Ya tenés 3 de 4 en la carpeta, y otro ya lo bajaste antes (no está ahí). No te falta ninguno.');
    // Si se tilda otro formato, lo que ya está sigue marcado, y dice en cuál está
    await en(`document.querySelector('#fCbz').click(); document.querySelector('#fPdf').click()`);
    await hasta(`/en PDF/.test(document.querySelector('#lista').textContent)`, 'la marca del otro formato');
    eq('  lo que está en otro formato que el tildado sigue contando como que ya está, y dice en cuál', await en(`[...document.querySelectorAll('#lista .fila')].map(f => f.querySelector('.num').textContent + ' ' + (f.querySelector('.esta')?.textContent || '-')).join(' | ')`),
      '1 ✔ ya está | 2 ✔ ya está | 3 ✔ ya lo bajaste | 4 ✔ ya está en PDF');
    await en(`document.querySelector('#fPdf').click(); document.querySelector('#fCbz').click()`);
    await hasta(`!/en PDF/.test(document.querySelector('#lista').textContent)`, 'las marcas con PDF tildado de nuevo');
    await capturar('programa');

    await en(`document.querySelector('#verPegar').click(); document.querySelector('#links').value = ${JSON.stringify(`Capítulos\n02: ${S}/leer/alfa-2/\n${S}/leer/alfa-1/`)}; document.querySelector('#usarLinks').click()`);
    await hasta(`document.querySelectorAll('#lista .fila').length === 2`, 'los links pegados');
    eq('pegar links: quedan numerados y marcados', await en(`[...document.querySelectorAll('#lista .fila')].map(f => f.querySelector('.num').textContent + (f.querySelector('input').checked ? '*' : '')).join(' ') + ' · ' + document.querySelector('#estado').textContent`),
      '1* 2* · Tomé 2 links: capítulos 1 a 2, con el número que trae cada link. Escribí el nombre de la serie a la derecha.');

    // Pegar la portada de un sitio que es una grilla de tapas: no la toma por un capítulo y entra a su listado
    await en(`document.querySelector('#url').value = ${JSON.stringify(T + '/')}; document.querySelector('#analizar').click()`);
    await hasta(`document.querySelectorAll('#lista .fila').length === 12`, 'el listado completo del sitio de tapas');
    eq('pegar una portada llena de tapas: entra a su listado completo, sin ofrecerla como capítulo', await titulos() + ' · ' + await en(`document.querySelector('#capitulo').hidden`) + ' · ' + (await avisoEnPantalla()).split('.')[0],
      'Uno, Dos, Tres, Cuatro, Cinco, Seis, Siete, Ocho, Nueve, Diez, Once, Doce · true · Entré al catálogo que encontré en la portada ("📚 Biblioteca"): 12 series en 1 página');

    // Las tapas: la lista se muestra como un mosaico, con la miniatura de cada título
    const conMiniatura = `[...document.querySelectorAll('#lista .fila img.tapa')].filter(i => i.src.startsWith('data:image/')).length`;
    const mosaico = () => en(`document.querySelector('#lista').classList.contains('tapas') + ' ' + getComputedStyle(document.querySelector('#lista')).display + ' ' + document.querySelectorAll('#lista .fila img.tapa').length + ' ' + ${conMiniatura} + ' ' + (document.querySelector('#verTapas').hidden ? 'sin botón' : document.querySelector('#verTapas').classList.contains('on') ? 'botón prendido' : 'botón apagado')`);
    await hasta(`${conMiniatura} === 12`, 'las tapas del listado');
    eq('  la lista se ve como un mosaico, con la tapa de cada título', await mosaico(), 'true grid 12 12 botón prendido');
    await capturar('programa-tapas');
    await en(`document.querySelector('#lista .fila img.tapa').click()`);
    await hasta(`document.querySelectorAll('#lista .fila .num').length === 2`, 'la obra de la tapa');
    eq('  tocar una tapa entra a ese título; ahí, sin tapas, vuelve la lista de siempre', await rutaEnPantalla() + ' · ' + await mosaico(),
      'Sitio de tapas — Leer online › Sitio de tapas — Biblioteca › Obra Uno — capítulos · false block 0 0 sin botón');
    await en(`document.querySelector('#ruta button').click()`);
    await hasta(`document.querySelectorAll('#lista .fila').length === 8`, 'la portada de tapas');
    eq('  la portada muestra sus títulos y las pistas del listado completo (en texto)', await titulos() + ' · ' + await en(`[...document.querySelectorAll('#pistasLinks a')].map(e => e.textContent).join(', ') + ' · ' + document.querySelector('#capitulo').hidden`),
      'Uno, Dos, Tres, Cuatro, Cinco, Seis, Siete, Ocho · El listado completo ›, Explorar todo › · true');
    eq('  una lista de títulos es para entrar: sin casillas ni "Todos", y los géneros van en su pestaña',
      await en(`document.querySelectorAll('#lista .fila input').length + ' ' + document.querySelector('#todos').hidden + ' · ' + [...document.querySelectorAll('#tabs button')].map(b => b.textContent).join(' | ')`),
      '0 true · Títulos y links (8) · /obra/ | Títulos y links (3) · / | Géneros y filtros (10) · /genero');
    const tildables = () => en(`document.querySelectorAll('#lista .fila input').length + ' ' + document.querySelector('#todos').hidden + ' ' + document.querySelector('#sonCapitulos').textContent`);
    await en(`document.querySelector('#sonCapitulos').click()`);
    const conCasillas = await tildables();
    await en(`document.querySelector('#sonCapitulos').click()`);
    eq('  "Son capítulos" deja tildar una lista de títulos (una serie que los nombra sin número), y se puede deshacer', conCasillas + ' · ' + await tildables(), '8 false No son capítulos · 0 true Son capítulos');
    await hasta(`${conMiniatura} === 8`, 'las tapas de la portada');
    await en(`document.querySelector('#verTapas').click()`);
    eq('  el botón "Tapas" las apaga: queda la lista de siempre, y se recuerda', await mosaico() + ' · ' + api.config().tapas, 'false block 0 0 botón apagado · false');
    await en(`document.querySelector('#verTapas').click()`);
    eq('  y las vuelve a prender, con las miniaturas que ya tenía', await mosaico() + ' · ' + api.config().tapas, 'true grid 8 8 botón prendido · true');
    eq('  las tapas se pidieron una sola vez cada una, con el Referer del sitio', `${tapas.pedidos.sinReferer} sin Referer`, '0 sin Referer');

    // El buscador del sitio, dentro del programa: al lado del catálogo
    eq('el buscador del sitio queda a mano, junto al catálogo', await en(`document.querySelector('#buscarSitio').hidden + ' ' + document.querySelector('#buscarTexto').placeholder`), 'false 🔎 Buscar en este sitio…');
    await en(`document.querySelector('#buscarTexto').value = 'tre'; document.querySelector('#buscarSitio').requestSubmit()`);
    await hasta(`/Búsqueda/.test(document.querySelector('#ruta').textContent) && document.querySelectorAll('#lista .fila').length === 1`, 'los resultados de la búsqueda');
    eq('  buscar muestra lo que trajo el sitio, como una lista de títulos para entrar', await titulos() + ' · ' + await rutaEnPantalla() + ' · ' + (await avisoEnPantalla()).split('.')[0],
      'Tres · Sitio de tapas — Leer online › Búsqueda: tre · Esto trajo el buscador del sitio para «tre»');
    await capturar('programa-busqueda');
    // Entrar al resultado: una obra que solo muestra el primer capítulo y el último
    await en(`document.querySelector('#lista .fila').click()`);
    await hasta(`!document.querySelector('#completar').hidden`, 'la obra con el primer capítulo y el último');
    eq('  entrar a un resultado: la serie queda con su nombre, y ofrece completar los capítulos del medio',
      await en(`document.querySelector('#serie').value + ' · ' + document.querySelectorAll('#lista .fila').length + ' · ' + document.querySelector('#completar').textContent`), 'Tres · 2 · Completar del 1 al 40');
    await en(`document.querySelector('#completar').click()`);
    eq('  "Completar" suma los del medio por número, cada uno con su dirección',
      await en(`document.querySelectorAll('#lista .fila').length + ' · ' + [...document.querySelectorAll('#lista .fila')][1].title.replace(${JSON.stringify(T)}, '') + ' · ' + document.querySelector('#completar').hidden`), '40 · /lector-tres/2 · true');
    await hasta(`!document.querySelector('#enDisco').hidden`, 'lo que ya está de la serie');
    eq('  entre los botones de la serie no queda texto suelto', await en(`[...document.querySelector('#enDiscoBotones').childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('|') + '.'`), '.');

    // Favoritos: quedaron dos de las pruebas de arriba
    const filasG = async () => (await en(`[...document.querySelectorAll('#guardadosLista .guardado')].map(g => g.querySelector('.g-nombre').textContent + ' (' + g.querySelector('.g-datos').textContent + ')').join(' | ')`)).split(S.replace('http://', '')).join('');
    const ultimaG = async () => (await en(`(() => { const g = [...document.querySelectorAll('#guardadosLista .guardado')].pop(); return g.querySelector('.g-nombre').textContent + ' (' + g.querySelector('.g-datos').textContent + ')'; })()`)).split(S.replace('http://', '')).join('');
    const avisoG = () => en(`document.querySelector('#guardadosMsg').textContent + ' · ' + document.querySelector('#verGuardados').textContent`);
    // Pegar en el cuadro, como con Ctrl+V: el texto entra al cuadro y salta el evento "paste"
    const pegarEnFavoritos = (texto) => en(`(() => { const c = document.querySelector('#listaLinks'); c.value = ${JSON.stringify(texto)}; c.dispatchEvent(new Event('paste')); })()`);
    eq('favoritos: el botón dice cuántos hay y el panel arranca cerrado', await en(`document.querySelector('#verGuardados').textContent + ' ' + document.querySelector('#guardados').hidden`), '⭐ Favoritos (2) true');
    await en(`document.querySelector('#verGuardados').click()`);
    eq('  al abrirlo aparece la lista y el cuadro para pegar, ya con el cursor', await filasG() + ' · ' +
      await en(`(() => { const c = document.querySelector('#listaLinks'); return (c.offsetHeight > 0) + ' ' + (document.activeElement === c) + ' ' + document.querySelector('#pegar').hidden; })()`),
      'Sitio de prueba ( · el catálogo de prueba) | Beta (/serie/beta) · true true true');
    await pegarEnFavoritos(`Mis series:\nAlfa: ${S}/serie/alfa/ — con volúmenes\n${S}/serie/beta/\n- [El directorio](${S}/directorio/)`);
    await hasta(`document.querySelectorAll('#guardadosLista .guardado').length === 4`, 'los links pegados en favoritos');
    eq('  pegar muchos links juntos los guarda solos: suma los nuevos, avisa los que ya estaban y vacía el cuadro', await avisoG() + ' · ' + await en(`JSON.stringify(document.querySelector('#listaLinks').value)`),
      'Guardé 2 links en favoritos. 1 ya estaba o venía repetido. · ⭐ Favoritos (4) · ""');
    eq('  quedan en la lista, cada uno con su nombre y su nota', await filasG(), 'Sitio de prueba ( · el catálogo de prueba) | Beta (/serie/beta) | Alfa (/serie/alfa · con volúmenes) | El directorio (/directorio)');
    await pegarEnFavoritos(`${S}/serie/alfa/`);
    await hasta(`/No guardé/.test(document.querySelector('#guardadosMsg').textContent)`, 'el aviso del repetido');
    eq('  pegar uno solo que ya estaba: lo dice', await avisoG(), 'No guardé ninguno. 1 ya estaba o venía repetido. · ⭐ Favoritos (4)');
    await en(`document.querySelector('#listaLinks').value = 'esto no es un link'; document.querySelector('#agregarLista').click()`);
    await hasta(`/No encontré/.test(document.querySelector('#guardadosMsg').textContent)`, 'el aviso de que no hay links');
    eq('  un texto sin links: lo dice y lo deja en el cuadro', await en(`document.querySelector('#guardadosMsg').textContent + ' · ' + document.querySelector('#listaLinks').value`),
      '⚠️ No encontré ningún link en lo que pegaste. · esto no es un link');
    await en(`document.querySelector('#listaLinks').value = 'otro.example/serie'; document.querySelector('#agregarLista').click()`);
    await hasta(`document.querySelectorAll('#guardadosLista .guardado').length === 5`, 'el link escrito');
    eq('  uno solo, escrito a mano y con el botón', await avisoG() + ' · ' + await ultimaG(), 'Guardé 1 link en favoritos. · ⭐ Favoritos (5) · otro.example (otro.example/serie)');
    await en(`(() => { const f = document.querySelector('#guardadosFiltro'); f.value = 'volúmenes'; f.dispatchEvent(new Event('input')); })()`);
    eq('  buscar en la lista', await filasG() + ' · ' + await en(`document.querySelector('#guardadosCuenta').textContent`), 'Alfa (/serie/alfa · con volúmenes) · 1 de 5');
    await capturar('programa-favoritos');
    await en(`document.querySelector('#guardadosLista .g-abrir').click()`);
    await hasta(`document.querySelectorAll('#lista .seccion').length === 2 && document.querySelector('#guardados').hidden`, 'la serie guardada');
    eq('  tocar un favorito lo analiza', await rutaEnPantalla() + ' · ' + (await en(`document.querySelector('#url').value`)).replace(S, ''), 'Alfa – Todos los capítulos · /serie/alfa/');
    await en(`document.querySelector('#verGuardados').click(); (() => { const f = document.querySelector('#guardadosFiltro'); f.value = ''; f.dispatchEvent(new Event('input')); })(); document.querySelector('#guardarActual').click()`);
    await hasta(`document.querySelector('#guardadosMsg').textContent.length > 0`, 'el aviso');
    eq('  "La dirección de arriba": si ya está, lo dice', await avisoG(), 'Esa dirección ya estaba en tus favoritos. · ⭐ Favoritos (5)');
    await en(`document.querySelector('#lista .fila .entrar').click()`);
    await hasta(`!document.querySelector('#capitulo').hidden`, 'un capítulo');
    await en(`document.querySelector('#guardarActual').click()`);
    await hasta(`document.querySelectorAll('#guardadosLista .guardado').length === 6`, 'la dirección guardada');
    eq('  y si no, la guarda con el título de la página', await avisoG() + ' · ' + await ultimaG(), 'Guardada en favoritos. · ⭐ Favoritos (6) · Alfa Capítulo 1 | Sitio de prueba (/leer/alfa-1)');
    await en(`[...document.querySelectorAll('#guardadosLista .g-quitar')].pop().click()`);
    await hasta(`document.querySelectorAll('#guardadosLista .guardado').length === 5`, 'el favorito quitado');
    eq('  quitar uno', await ultimaG() + ' · ' + await en(`document.querySelector('#verGuardados').textContent`), 'otro.example (otro.example/serie) · ⭐ Favoritos (5)');
    await en(`document.querySelector('#quitarTodos').click()`);
    eq('  "Quitar todos" pide confirmar con otro toque', await en(`document.querySelector('#quitarTodos').textContent + ' · ' + document.querySelectorAll('#guardadosLista .guardado').length`), '¿Quitar los 5? Tocá de nuevo · 5');
    await en(`document.querySelector('#quitarTodos').click()`);
    await hasta(`document.querySelectorAll('#guardadosLista .guardado').length === 0`, 'la lista vacía');
    eq('  y con el segundo la vacía: queda el cuadro para pegar', await avisoG() + ' · ' + await en(`document.querySelector('#guardadosLista').textContent + ' ' + document.querySelector('#guardadosBarra').hidden + ' ' + (document.querySelector('#listaLinks').offsetHeight > 0)`) + ' · ' + api.guardados().length,
      'Quité todos los favoritos. · ⭐ Favoritos · Todavía no tenés favoritos. Pegá un link o muchos en el cuadro de arriba y quedan guardados. true true · 0');

    // Revisar las páginas de un capítulo: todas a la vista, con lo que el filtro tomó por publicidad
    await en(`document.querySelector('#url').value = ${JSON.stringify(S + '/leer/avisos-1/')}; document.querySelector('#analizar').click()`);
    await hasta(`!document.querySelector('#capitulo').hidden && /Avisos/.test(document.querySelector('#capNombre').textContent)`, 'el capítulo con un aviso');
    eq('al abrir un capítulo directo, la serie de su título queda puesta sola (y la que había quedado de antes se fue)', await en(`document.querySelector('#serie').value + ' ' + document.querySelector('#serie').classList.contains('auto')`), 'Avisos true');
    await en(`document.querySelector('#capRevisar').click()`);
    await hasta(`document.querySelectorAll('#revLista .pag').length === 7`, 'las páginas para revisar');
    const paginasRev = () => en(`[...document.querySelectorAll('#revLista .pag')].map(p => p.querySelector('.pag-n').textContent + (p.querySelector('.pag-m') ? '[' + p.querySelector('.pag-m').textContent + ']' : '')).join(' ') + ' · ' + document.querySelector('#revCuenta').textContent + ' · ' + document.querySelector('#revBajar').textContent`);
    eq('revisar páginas: se ven todas, con el aviso apagado y dicho por qué', await paginasRev(),
      '1 2 3 ✕[enlace a otro sitio] 4 5 6 · 6 de 7 imágenes · 1 tomada por publicidad · Descargar 6 páginas');
    await hasta(`[...document.querySelectorAll('#revLista .pag img')].every(i => i.src.startsWith('data:image/'))`, 'las miniaturas de las páginas');
    eq('  cada una con su miniatura, y la lista de la página queda oculta mientras tanto', await en(`document.querySelectorAll('#revLista .pag img').length + ' ' + getComputedStyle(document.querySelector('#lista')).display`), '7 none');
    await capturar('programa-revisar');
    await en(`document.querySelectorAll('#revLista .pag')[3].click()`);
    eq('  tocar lo que tomó por publicidad lo pone (era una página)', await paginasRev(),
      '1 2 3 4[enlace a otro sitio] 5 6 7 · 7 de 7 imágenes · 1 tomada por publicidad · Descargar 7 páginas');
    await en(`document.querySelectorAll('#revLista .pag')[0].click(); document.querySelectorAll('#revLista .pag')[3].click()`);
    eq('  y tocar una página la saca (era un aviso que no detectó)', await paginasRev(),
      '✕ 1 2 ✕[enlace a otro sitio] 3 4 5 · 5 de 7 imágenes · 1 tomada por publicidad · Descargar 5 páginas');
    await en(`document.querySelector('#revTodas').click()`);
    const todasRev = (await paginasRev()).split(' · ')[1];
    await en(`document.querySelector('#revDetectadas').click()`);
    eq('  "Todas" y "Como las detectó"', todasRev + ' / ' + (await paginasRev()).split(' · ')[1], '7 de 7 imágenes / 6 de 7 imágenes');
    await en(`(() => { const s = document.querySelector('#serie'); s.value = 'Revisado'; s.dispatchEvent(new Event('input')); })(); document.querySelectorAll('#revLista .pag')[5].click(); document.querySelector('#revBajar').click()`);
    await hasta(`document.querySelector('#revision').hidden`, 'la revisión cerrada');
    await api.colaVacia();
    eq('  "Descargar" baja solo las elegidas', ls('Revisado') + ' · ' + pdfPages(path.join(tmp, 'Revisado', 'Revisado 0001.pdf')), 'Revisado 0001.pdf · 5 × 420x640');

    // Reintentar, desde la interfaz
    eq('reintentar: apagado mientras no haya nada que falló', await en(`document.querySelector('#reintentar').disabled + ' ' + document.querySelector('#reintentar').textContent`), 'true Reintentar lo que falló');
    api.encolar([{ url: S + '/leer/alfa-9/', texto: 'No existe' }], { carpeta: tmp, formatos: soloPdf });
    await api.colaVacia();
    await hasta(`!document.querySelector('#reintentar').disabled`, 'el botón de reintentar');
    const intentos = sitio.pedidos.capitulos['/leer/alfa-9/'];
    await en(`document.querySelector('#reintentar').click()`);
    await hasta(`document.querySelector('#reintentar').textContent === 'Reintentar 1 que falló' && !document.querySelector('#reintentar').disabled && document.querySelector('#cancelar').disabled`, 'el reintento terminado');
    await api.colaVacia();
    eq('  con algo que falló se prende, y al tocarlo lo intenta de nuevo', `${(sitio.pedidos.capitulos['/leer/alfa-9/']) - intentos >= 1}`, 'true');

    // ── El sitio pide esperar, a través del proxy de prueba (tests/proxy.js) ──
    // El proxy contesta 429 o 503 de verdad, con Retry-After o sin él, delante del sitio de prueba.
    // El programa lo usa como con MR_PROXY: le pregunta a qué sitio reenvía y le manda todo lo de ese sitio.
    console.log('\n── El sitio pide esperar, a través del proxy de prueba');
    api.limpiar();
    const proxy = await iniciarProxy({ sitio: S });
    try {
      const pr = await api.usarProxy(proxy.url);
      const enProxy = { carpeta: tmp, serie: 'Proxy', formatos: soloPdf, saltear: false };
      const cap = (n) => ({ url: `${S}/leer/alfa-${n}/`, texto: `Capítulo ${n}`, numero: n });
      const pagDe = (n) => proxy.pedidos.filter(p => p.ruta === `/leer/alfa-${n}/`).map(p => p.hora);
      const filaCola = `[...document.querySelectorAll('#cola .tarea .t-estado')].map(t => t.textContent).join(' | ')`;
      const hastaQue = async (fn, que, ms = 30000) => { for (const fin = Date.now() + ms; Date.now() < fin; await dormir(100)) if (fn()) return; throw new Error('No llegó: ' + que); };
      api.encolar([cap(1)], enProxy);
      eq('el programa con el proxy de prueba: le pregunta a qué sitio reenvía, y la página y sus imágenes pasan por él',
        `${pr.sitio === S} · ${estados(await api.colaVacia())} · página: ${pagDe(1).length} · imágenes: ${proxy.pedidos.filter(p => /^\/img\/alfa\/1\//.test(p.ruta)).length >= 6}`,
        'true · Proxy/Proxy 0001: listo (6 páginas) · página: 1 · imágenes: true');
      api.limpiar();

      // Sin Retry-After (503 o 429): al tocar Reintentar, la cuenta arranca cerca de 60 y el reintento
      // no sale antes. No se espera el minuto: en el mismo instante del clic en Cancelar se lee el número
      // de la cuenta y el estado de los botones, y se cancela.
      const unMinuto = async (codigo, n) => {
        proxy.fijarReglas([{ codigo, retryAfter: null, ruta: `/leer/alfa-${n}/`, solo: 'paginas', veces: 1 }]);
        const antes = pagDe(n).length;
        api.encolar([cap(n)], enProxy);
        await api.colaVacia();
        await hasta(`!document.querySelector('#reintentar').disabled`, 'el botón de reintentar');
        const fallo = await en(filaCola);
        await en(`document.querySelector('#reintentar').click()`);
        await hasta(`/sigo en \\d+ s/.test(document.querySelector('#cola').textContent)`, 'la cuenta regresiva', 10000);
        const r = await en(`(() => { const s = document.querySelector('#cola .t-estado').textContent, c = document.querySelector('#cancelar'), re = document.querySelector('#reintentar');
          const antes = { n: +((s.match(/sigo en (\\d+) s/) || [])[1] || 0), detalle: s.replace(/\\d+ s$/, 'N s'), cancelar: c.disabled ? 'apagado' : 'prendido', reintentar: re.disabled ? 'apagado' : 'prendido' };
          c.click(); return antes; })()`);
        const alCancelar = pagDe(n).length - antes;
        await api.colaVacia();
        await dormir(1500);                                 // si saliera el reintento, este es el momento
        await hasta(`/cancelado/.test(document.querySelector('#cola').textContent)`, 'la cola cancelada');
        const out = { ...r, fallo, pedidos: `${alCancelar} y ${pagDe(n).length - antes}`, final: await en(filaCola) };
        api.olvidarEsperas();
        api.limpiar();
        return out;
      };
      const s1 = await unMinuto(503, 2);
      eq('503 sin Retry-After: falla con ese motivo; al tocar Reintentar, el detalle dice "el sitio pidió esperar: sigo en N s"',
        `${s1.fallo} → ${s1.detalle}`, '⚠️ falló: La página respondió HTTP 503: el sitio pidió esperar → ⏸ en cola: el sitio pidió esperar: sigo en N s');
      eq(`  la cuenta arranca cerca de 60 (decía "sigo en ${s1.n} s")`, minutoN(s1.n), 'entre 55 y 60 s');
      eq('  en ese instante el reintento sigue esperando (Cancelar prendido, Reintentar apagado) y la página se pidió una sola vez; al cancelar, el reintento no sale',
        `Cancelar ${s1.cancelar} · Reintentar ${s1.reintentar} · pedidos de la página: ${s1.pedidos} · ${s1.final}`, 'Cancelar prendido · Reintentar apagado · pedidos de la página: 1 y 1 · ✖ cancelado');
      const s2 = await unMinuto(429, 2);
      eq(`429 sin Retry-After: lo mismo, la cuenta arranca cerca de 60 (decía "sigo en ${s2.n} s") y el reintento no sale antes`,
        `${s2.fallo} · ${minutoN(s2.n)} · pedidos de la página: ${s2.pedidos} · ${s2.final}`, '⚠️ falló: La página respondió HTTP 429: el sitio pidió esperar · entre 55 y 60 s · pedidos de la página: 1 y 1 · ✖ cancelado');

      // 503 con Retry-After: 5 → el reintento espera 5 s, lo dice, sale y completa
      proxy.fijarReglas([{ codigo: 503, retryAfter: '5', ruta: '/leer/alfa-3/', solo: 'paginas', veces: 1 }]);
      api.encolar([cap(3)], enProxy);
      await api.colaVacia();
      await hasta(`!document.querySelector('#reintentar').disabled`, 'el botón de reintentar');
      const fallo5 = await en(filaCola);
      await en(`document.querySelector('#reintentar').click()`);
      const cuenta5 = [];                                    // los números de la cuenta regresiva, mirando cada 150 ms
      for (const fin = Date.now() + 20000; Date.now() < fin; await dormir(150)) {
        const s = await en(filaCola), m = s.match(/sigo en (\d+) s/);
        if (m && cuenta5[cuenta5.length - 1] !== +m[1]) cuenta5.push(+m[1]);
        if (/✅/.test(s)) break;
      }
      const fin5 = estados(await api.colaVacia()), h5 = pagDe(3);
      eq('503 con Retry-After: 5: dice el motivo; al reintentar cuenta hasta 1 y sale a los 5 s o más del 503 (y bastante antes de un minuto); completa',
        `${fallo5} · cuenta ${cuenta5[0] <= 5 && cuenta5[0] >= 3 ? 'desde 5 o menos' : cuenta5.join(',')} hasta ${cuenta5[cuenta5.length - 1]} · ${h5.length === 2 && h5[1] - h5[0] >= 5000 && h5[1] - h5[0] < 15000 ? 'entre 5 y 15 s' : (h5[1] - h5[0]) + ' ms'} · ${fin5}`,
        '⚠️ falló: La página respondió HTTP 503: el sitio pidió esperar · cuenta desde 5 o menos hasta 1 · entre 5 y 15 s · Proxy/Proxy 0003: listo (6 páginas)');
      api.limpiar();

      // Corte a partir del 6.º pedido (página e imágenes): el capítulo queda incompleto, sin archivo a medias
      proxy.fijarReglas([{ codigo: 503, retryAfter: '1', desde: 6 }]);
      const antes6 = proxy.pedidos.length;
      api.encolar([{ url: `${S}/leer/ocupado-3/`, texto: 'Capítulo 3', numero: 3 }], { ...enProxy, serie: 'Corte' });
      const corte = estados(await api.colaVacia()), inyectados = proxy.pedidos.slice(antes6).filter(p => p.inyectado);
      eq('corte desde el 6.º pedido (503): el capítulo queda incompleto, con el motivo, y no queda ningún archivo a medias',
        `${corte.replace(/ocupado\/3\/\d\.jpg/, 'ocupado/3/N.jpg')} · ${ls('Corte')}`, 'Corte/Corte 0003: incompleto (no guardé nada, para no dejarlo a medias · el sitio pidió esperar (HTTP 503) con S/img/ocupado/3/N.jpg) · (no existe)');
      eq('  el proxy contestó 503 desde el 6.º pedido del capítulo, y los 5 primeros pasaron', `${proxy.pedidos.slice(antes6).filter(p => !p.inyectado).length >= 5} · ${inyectados.length > 0} · ${inyectados.every(p => p.codigo === 503)}`, 'true · true · true');
      api.olvidarEsperas();
      api.limpiar();

      // (Fase 2) Desde la fase 2 esas imágenes ya no cortan el capítulo: van a la lista y el armador las vuelve a pedir (a él
      // el proxy no le contesta 503), así que sale entero; el sitio queda frenado igual.
      // El sitio contesta 503 a imágenes que carga la página misma (no el armador): una imagen rota no
      // dice por qué, pero el programa lo ve en la respuesta, y el capítulo no se guarda a medias.
      // (Lo encontró la corrida real a través del proxy el 24-11-2026: se guardaban 3 páginas de 17 como "listo".)
      proxy.fijarReglas([{ codigo: 503, retryAfter: '1', accept: 'avif', ruta: '/img/alfa/1/', desde: 3, veces: 2 }]);
      const antesImg = ls('Proxy');
      api.encolar([cap(1)], enProxy);
      const enPagina = estados(await api.colaVacia());
      eq('el sitio contesta 503 a dos imágenes que carga la página (no el armador): el armador las vuelve a pedir y el capítulo sale entero (fase 2: antes no se guardaba), y el sitio queda frenado lo que pidió',
        `${enPagina} · ${ls('Proxy') === antesImg} · freno ${api.esperaDe(S) > 0 && api.esperaDe(S) <= 1000 ? 'de 1 s o menos' : api.esperaDe(S) + ' ms'}`,
        'Proxy/Proxy 0001: listo (6 páginas) · false · freno de 1 s o menos');
      await dormir(1100);
      api.reintentar();
      eq('  con el sitio libre, Reintentar lo baja entero', estados(await api.colaVacia()), 'Proxy/Proxy 0001: listo (6 páginas)');
      api.limpiar();

      // El reintento no se gasta: dos fallos seguidos del mismo capítulo, y el botón se sigue ofreciendo
      proxy.fijarReglas([{ codigo: 503, retryAfter: '2', ruta: '/leer/alfa-4/', solo: 'paginas', veces: 2 }]);
      api.encolar([cap(4)], enProxy);
      await api.colaVacia();
      await hasta(`!document.querySelector('#reintentar').disabled`, 'el botón, después del primer fallo');
      await en(`document.querySelector('#reintentar').click()`);
      await hastaQue(() => pagDe(4).length >= 2 && api.verCola()[0]?.estado === 'falló', 'el segundo fallo');
      await hasta(`!document.querySelector('#reintentar').disabled`, 'el botón, después del segundo fallo');
      const boton2 = await en(`(() => { const r = document.querySelector('#reintentar'); return (r.disabled ? 'apagado' : 'prendido') + ' · ' + r.textContent; })()`);
      await en(`document.querySelector('#reintentar').click()`);
      await hastaQue(() => pagDe(4).length >= 3, 'el tercer intento');
      const fin4 = estados(await api.colaVacia()), h4 = pagDe(4);
      eq('dos fallos seguidos del mismo capítulo (503 con Retry-After: 2): el botón se sigue ofreciendo, y el tercer intento sale y completa',
        `${boton2} · ${h4.length} pedidos · ${fin4}`, 'prendido · Reintentar 1 que falló · 3 pedidos · Proxy/Proxy 0004: listo (6 páginas)');
      eq('  cada reintento respetó el freno: salió a los 2 s o más del fallo anterior', `${h4[1] - h4[0] >= 2000} · ${h4[2] - h4[1] >= 2000}`, 'true · true');
      api.limpiar();

      // El aviso de fin de cola: un botón por cada cosa que deja hacer la ventana, y cada uno corre el
      // mismo manejador que su botón. Acá se dispara la acción de cada botón como la dispara Windows
      // (tests/avisos.js los aprieta de verdad).
      proxy.fijarReglas([{ codigo: 503, retryAfter: '3', ruta: '/leer/alfa-2/', solo: 'paginas', veces: 1 }]);
      const antesAv = pagDe(2).length;
      api.encolar([cap(2)], enProxy);
      await api.colaVacia();
      await hasta(`!document.querySelector('#reintentar').disabled`, 'el botón de reintentar');
      const av = api.armarAvisoDeFin();
      const ventana = await en(`['#reintentar', '#limpiar', '#abrirCarpeta'].map(s => document.querySelector(s).textContent).join(' | ')`);
      eq('el aviso de fin de cola trae un botón por cada cosa que deja hacer la ventana, con el mismo texto',
        `${av.titulo} · ${av.cuerpo} · ${av.botones.map(b => b.texto).join(' | ')} · ventana: ${ventana}`,
        'Manga Reader: terminó la cola · 1 con problemas · Reintentar 1 que falló | Limpiar terminados | Abrir carpeta · ventana: Reintentar 1 que falló | Limpiar terminados | Abrir carpeta');
      const t1 = av.accion({ actionIndex: 0 }), t2 = av.accion({ actionIndex: 0 });     // Windows avisa el toque dos veces
      const r1 = await t1;
      await hastaQue(() => pagDe(2).length >= antesAv + 2, 'el reintento desde el aviso');
      const finAv = estados(await api.colaVacia()), hA = pagDe(2).slice(antesAv);
      eq('  "Reintentar" desde el aviso: el mismo manejador que el botón (vuelve 1 a la cola, una sola vez aunque el toque llegue dos veces), respeta el freno (sale a los 3 s o más del 503) y completa',
        `${JSON.stringify(r1)} · ${t1 === t2} · ${hA.length === 2 && hA[1] - hA[0] >= 3000 ? '3 s o más' : hA.map(h => h - hA[0]).join(',')} · ${finAv}`, '{"ok":true,"valor":1} · true · 3 s o más · Proxy/Proxy 0002: listo (6 páginas)');
      const av2 = api.armarAvisoDeFin();
      eq('  sin nada que reintentar, el aviso no ofrece Reintentar (la ventana lo tiene apagado)', `${av2.botones.map(b => b.texto).join(' | ')} · ${await en(`document.querySelector('#reintentar').disabled`)}`, 'Limpiar terminados | Abrir carpeta · true');
      const abierta = await av2.accion({ actionIndex: 1 });
      eq('  "Abrir carpeta" desde el aviso: la carpeta de descargas, como el botón (en esta prueba se anota en vez de abrir el Explorador)', `${abierta.ok} · ${api.carpetasAbiertas[api.carpetasAbiertas.length - 1] === tmp}`, 'true · true');
      await api.armarAvisoDeFin().accion({ actionIndex: 0 });
      await hasta(`/Todavía no hay nada/.test(document.querySelector('#cola').textContent)`, 'la cola limpia');
      eq('  "Limpiar terminados" desde el aviso: la lista queda vacía en el programa y en la ventana', `${api.verCola().length} · ${await en(`document.querySelector('#cola').textContent`)}`, '0 · Todavía no hay nada en la cola.');

      // Un capítulo que ya está en la carpeta, y una de sus imágenes pide esperar al abrir la página:
      // sigue siendo "ya estaba" (no "incompleto"), y el sitio queda frenado lo que pidió
      proxy.fijarReglas([{ codigo: 503, retryAfter: '1', accept: 'avif', ruta: '/img/alfa/2/', desde: 3, veces: 1 }]);
      api.encolar([cap(2)], { ...enProxy, saltear: true });
      eq('un capítulo que ya está en la carpeta, con una de sus imágenes pidiendo esperar al abrir la página: "ya estaba", y el sitio frenado lo que pidió',
        `${estados(await api.colaVacia())} · freno ${api.esperaDe(S) > 0 && api.esperaDe(S) <= 1000 ? 'de 1 s o menos' : api.esperaDe(S) + ' ms'}`, 'Proxy/Proxy 0002: ya estaba (ya está en la carpeta) · freno de 1 s o menos');
      api.limpiar();
      await dormir(1100);

      // (0.10.4) Con el proxy, lo de ese sitio se pide sin caché: el armador vuelve a pedir las imágenes
      // que la página ya bajó, aunque el sitio deje cachearlas, y así el proxy las puede cortar. Hasta la
      // 0.10.3 el armador las tomaba de la caché y no llegaban al proxy.
      proxy.fijarReglas([]);
      const delArmador = (n) => proxy.pedidos.filter(p => p.ruta.startsWith(`/img/cache/${n}/`) && p.accept === 'image/*').length;
      api.encolar([{ url: `${S}/leer/cache-1/`, texto: 'Capítulo 1', numero: 1 }], { ...enProxy, serie: 'Cache' });
      const cache1 = estados(await api.colaVacia());
      const cabs = Object.entries(sitio.pedidos.cabeceras || {}).filter(([u]) => u.startsWith('/img/cache/1/')).map(([, c]) => c);
      eq('con el proxy, el armador vuelve a pedir las 6 imágenes que la página ya bajó (el sitio deja cachearlas): van sin caché, con Cache-Control: no-cache',
        `${cache1} · del armador, por el proxy: ${delArmador(1)} · ${cabs.length === 6 && cabs.every(c => c['cache-control'] === 'no-cache' && c.pragma === 'no-cache') ? 'no-cache' : JSON.stringify(cabs)}`,
        'Cache/Cache 0001: listo (6 páginas) · del armador, por el proxy: 6 · no-cache');
      api.limpiar();
      // (todos los pedidos del armador por la 3.ª imagen: el armador reintenta cada página hasta 6
      // veces, y un 503 suelto lo salva un reintento. La página ya la bajó entera, así que si el
      // armador la tomara de la caché, el proxy no vería nada y el capítulo saldría "listo")
      proxy.fijarReglas([{ codigo: 503, retryAfter: '1', accept: /^image\/\*$/, ruta: '/img/cache/2/3.jpg' }]);
      api.encolar([{ url: `${S}/leer/cache-2/`, texto: 'Capítulo 2', numero: 2 }], { ...enProxy, serie: 'Cache' });
      const cache2 = estados(await api.colaVacia());
      eq('  y así el proxy corta al armador: 503 en cada pedido del armador por la 3.ª imagen (la página la había bajado bien) → incompleto, con el motivo, sin ningún archivo',
        `${cache2} · ${ls('Cache')}`, 'Cache/Cache 0002: incompleto (no guardé nada, para no dejarlo a medias · el sitio pidió esperar (HTTP 503) con S/img/cache/2/3.jpg) · Cache 0001.pdf');
      proxy.fijarReglas([]);
      await dormir(1100);
      api.reintentar();
      eq('  y al reintentar baja entero (las 5 que habían llegado, del crudo)', `${estados(await api.colaVacia())} · ${ls('Cache')}`, 'Cache/Cache 0002: listo (6 páginas · 5 ya estaban bajadas) · Cache 0001.pdf | Cache 0002.pdf');
      api.limpiar();
    } finally {
      await api.usarProxy(null);
      api.olvidarEsperas();
      await proxy.cerrar();
    }
    eq('sin el proxy, el camino de siempre: la página va directo al sitio', await (async () => { const antes = sitio.pedidos.capitulos['/leer/alfa-1/'] || 0; api.encolar([{ url: S + '/leer/alfa-1/', texto: 'x', numero: 1 }], { carpeta: tmp, serie: 'Directo', formatos: soloPdf }); const e = estados(await api.colaVacia()); api.limpiar(); return `${e} · ${(sitio.pedidos.capitulos['/leer/alfa-1/'] || 0) - antes}`; })(),
      'Directo/Directo 0001: listo (6 páginas) · 1');
    // …y las imágenes se pueden cachear como siempre: el armador las toma de la caché (cada una se pidió
    // una sola vez, la de la página) y nada se manda con no-cache
    api.encolar([{ url: `${S}/leer/cache-3/`, texto: 'Capítulo 3', numero: 3 }], { carpeta: tmp, serie: 'Cache', formatos: soloPdf });
    const cache3 = estados(await api.colaVacia());
    const veces3 = [1, 2, 3, 4, 5, 6].map(k => (sitio.pedidos.horas[`/img/cache/3/${k}.jpg`] || []).length);
    const cabs3 = Object.entries(sitio.pedidos.cabeceras || {}).filter(([u]) => u.startsWith('/img/cache/3/')).map(([, c]) => c);
    eq('  sin el proxy, las imágenes se pueden cachear: el armador las toma de la caché (cada una se pidió una vez) y no se manda no-cache',
      `${cache3} · ${veces3.every(v => v === 1) ? 'una vez cada una' : veces3.join(',')} · ${cabs3.some(c => /no-cache/.test(c['cache-control'] + c.pragma)) ? 'con no-cache' : 'sin no-cache'}`,
      'Cache/Cache 0003: listo (6 páginas) · una vez cada una · sin no-cache');
    api.limpiar();

    // ── (0.10.4) Cancelar y reintentar en medio de una bajada ──
    // El intento viejo se corta en el acto: su ventana se cierra, el armador se corta y lo que alcanzó a
    // escribir se borra antes de que salga el nuevo. Hasta la 0.10.3 dejaba de escribir pero seguía
    // hasta terminar el paso en el que estaba, con su ventana abierta.
    console.log('\n── Cancelar y reintentar en medio de una bajada');
    const enLento = { carpeta: tmp, serie: 'Lento', formatos: soloPdf, saltear: false };
    const lento = (n) => ({ url: `${S}/leer/lento-${n}/`, texto: `Capítulo ${n}`, numero: n });
    const esperarQue = async (fn, que, ms = 30000) => { for (const fin = Date.now() + ms; Date.now() < fin; await dormir(50)) if (fn()) return; throw new Error('No llegó: ' + que); };
    // Cancela y reintenta de una, como dos clics seguidos, y mide cuánto tarda en cerrarse la ventana del intento viejo
    const cortarEnElMedio = async () => {
      const viejas = api.ventanasDePaginas();
      const t0 = Date.now();
      api.cancelar();
      api.reintentar();
      for (const fin = Date.now() + 5000; Date.now() < fin; await dormir(20)) if (!viejas.some(v => api.ventanasDePaginas().includes(v))) return { viejas: viejas.length, ms: Date.now() - t0 };
      return { viejas: viejas.length, ms: -1 };
    };
    const enMenosDe2 = (c) => (c.ms >= 0 && c.ms < 2000 ? 'en menos de 2 s' : c.ms < 0 ? 'no se cerró' : c.ms + ' ms');
    sitio.lento.pagina = true;                                  // la página no contesta todavía
    api.encolar([lento(1)], enLento);
    await esperarQue(() => api.ventanasDePaginas().length > 0 && api.verCola()[0]?.estado === 'abriendo', 'la página abriéndose');
    const corte1 = await cortarEnElMedio();
    sitio.lento.pagina = false;
    eq('cancelar y reintentar mientras la página tarda en abrir: el intento viejo cierra su ventana en el acto, el nuevo sale, y queda un solo archivo entero',
      `${corte1.viejas} ventana · se cerró ${enMenosDe2(corte1)} · ${estados(await api.colaVacia())} · ${ls('Lento')}`, '1 ventana · se cerró en menos de 2 s · Lento/Lento 0001: listo (6 páginas) · Lento 0001.pdf');
    api.limpiar();
    sitio.lento.armador = true;                                 // las imágenes no le contestan al armador todavía
    api.encolar([lento(2)], enLento);
    await esperarQue(() => api.verCola()[0]?.estado === 'bajando', 'el armador bajando las páginas');
    await dormir(300);
    const corte2 = await cortarEnElMedio();
    sitio.lento.armador = false;
    eq('  lo mismo mientras el armador baja las páginas: la ventana del intento viejo se cierra en el acto, el armador se corta, y queda un solo archivo entero',
      `${corte2.viejas} ventana · se cerró ${enMenosDe2(corte2)} · ${estados(await api.colaVacia())} · ${ls('Lento')}`, '1 ventana · se cerró en menos de 2 s · Lento/Lento 0002: listo (6 páginas) · Lento 0001.pdf | Lento 0002.pdf');
    api.limpiar();
    // Con imágenes sueltas, el armador escribe una por una (acá, con medio segundo entre una y otra):
    // lo que el intento viejo alcanzó a escribir se borra antes de que salga el nuevo
    api.demorarGuardado(500);
    api.encolar([lento(3)], { ...enLento, formatos: { pdf: false, cbz: false, imgs: true } });
    const carpeta3 = path.join(tmp, 'Lento', 'Lento 0003');
    const escritas = () => { try { return fs.readdirSync(carpeta3).length; } catch { return 0; } };
    await esperarQue(() => escritas() >= 2, 'las primeras imágenes escritas');
    const antesDelCorte = escritas();
    const corte3 = await cortarEnElMedio();
    // Se mira en el momento en que sale el intento nuevo (el renglón pasa a "abriendo"): para entonces no
    // puede quedar nada del viejo, tampoco el archivo que estaba a medio escribir cuando se cortó
    await esperarQue(() => ['abriendo', 'buscando páginas'].includes(api.verCola()[0]?.estado), 'el intento nuevo saliendo');
    const despuesDelCorte = escritas();
    api.demorarGuardado(0);
    eq('  con imágenes sueltas: lo que el intento viejo alcanzó a escribir se borra antes de que salga el nuevo, y al final están las 6, sin ningún "(1)"',
      `escritas antes del corte: ${antesDelCorte >= 2 ? '2 o más' : antesDelCorte} · al salir el nuevo: ${despuesDelCorte} · se cerró ${enMenosDe2(corte3)} · ${estados(await api.colaVacia())} · ${ls('Lento/Lento 0003')}`,
      // (0.12.0: las 6 habían llegado antes del corte y quedaron en el crudo; el intento nuevo no las vuelve a pedir)
      'escritas antes del corte: 2 o más · al salir el nuevo: 0 · se cerró en menos de 2 s · Lento/Lento 0003: listo (6 páginas · 6 ya estaban bajadas) · pagina_001.jpg | pagina_002.jpg | pagina_003.jpg | pagina_004.jpg | pagina_005.jpg | pagina_006.jpg');
    api.limpiar();
    // Cancelar solo, sin reintentar, con las imágenes a medio escribir: no queda nada del capítulo, ni su carpeta
    api.demorarGuardado(500);
    api.encolar([{ ...lento(3), numero: 4, texto: 'Capítulo 4' }], { ...enLento, formatos: { pdf: false, cbz: false, imgs: true } });
    const carpeta4 = path.join(tmp, 'Lento', 'Lento 0004');
    const escritas4 = () => { try { return fs.readdirSync(carpeta4).length; } catch { return -1; } };       // -1: la carpeta no está
    await esperarQue(() => escritas4() >= 2, 'las primeras imágenes del capítulo 4');
    const viejas4 = api.ventanasDePaginas(), t4 = Date.now();
    api.cancelar();
    let cerro4 = -1;
    for (const fin = Date.now() + 5000; Date.now() < fin; await dormir(20)) if (!viejas4.some(v => api.ventanasDePaginas().includes(v))) { cerro4 = Date.now() - t4; break; }
    await dormir(1200);                                         // (más que la demora de un archivo: lo que estaba por escribirse ya pasó)
    api.demorarGuardado(0);
    eq('  cancelar solo, con las imágenes a medio escribir: la ventana se cierra en el acto y no queda nada del capítulo, ni su carpeta',
      `se cerró ${enMenosDe2({ ms: cerro4 })} · ${estados(api.verCola())} · ${escritas4() === -1 ? 'sin carpeta' : escritas4() + ' archivos'} · ${ls('Lento')}`,
      'se cerró en menos de 2 s · Lento/Lento 0004: cancelado · sin carpeta · Lento 0001.pdf | Lento 0002.pdf | Lento 0003');
    api.limpiar();
    // Mientras busca las páginas: la página ya abrió, pero sus imágenes (que agrega después de cargar,
    // como un sitio dibujado con JavaScript) no contestan todavía. El intento viejo está esperando la
    // respuesta de la página, no al armador: se corta igual, cerrando su ventana
    sitio.lento.paginas = true;
    api.encolar([lento(5)], enLento);
    await esperarQue(() => api.verCola()[0]?.estado === 'buscando páginas', 'el programa buscando las páginas');
    await dormir(300);
    const corte5 = await cortarEnElMedio();
    sitio.lento.paginas = false;
    eq('  lo mismo mientras busca las páginas (la página abrió y sus imágenes no contestan todavía): la ventana del intento viejo se cierra en el acto, el nuevo sale, y queda un solo archivo entero',
      `${corte5.viejas} ventana · se cerró ${enMenosDe2(corte5)} · ${estados(await api.colaVacia())} · ${ls('Lento')}`,
      '1 ventana · se cerró en menos de 2 s · Lento/Lento 0005: listo (6 páginas) · Lento 0001.pdf | Lento 0002.pdf | Lento 0003 | Lento 0005.pdf');
    api.limpiar();

    // (estas series no quedan para las pruebas que siguen, que cuentan lo que hay en el registro)
    for (const s of ['proxy', 'directo', 'cache', 'lento']) api.quitarDelRegistro(s);
    for (const d of ['Proxy', 'Directo', 'Corte', 'Cache', 'Lento']) fs.rmSync(path.join(tmp, d), { recursive: true, force: true });

    // ── (0.12.0) No perder trabajo ──
    // Cada capítulo se cuenta antes de escribirlo y se verifica después de escrito; lo bajado queda en el crudo
    // hasta que sale entero (un reintento, una pausa por espacio o "Bajar lo que falta" no lo vuelven a pedir);
    // lo que sale con páginas de menos lleva " (incompleto)"; saltear mira los archivos por dentro. Los capítulos
    // son los /leer/np-*/ del sitio de prueba, que cuentan los pedidos del armador (sitio.pedidos.armador). Las
    // cinco pruebas del plan van numeradas; después, Ajustes, "Marcar incompleto", el crudo y la interfaz.
    console.log('\n── No perder trabajo');
    {
      const np = (caso, n) => ({ url: `${S}/leer/np-${caso}-${n}/`, texto: `Capítulo ${n}`, numero: n });
      const soloCbz = { pdf: false, cbz: true, imgs: false };
      const opc = (serie, formatos = soloCbz) => ({ carpeta: tmp, serie, formatos });
      const host = new URL(S).host;
      const crudoDe = (serie, n) => api.crudo.carpetaDe({ sitio: host, serie, capitulo: String(n) });
      const enCrudo = (serie, n) => { const d = crudoDe(serie, n); return fs.existsSync(d) ? `${api.crudo.cuantas(d)} en el crudo, ${api.crudo.leerManifiesto(d)?.estado}` : 'sin crudo'; };
      // Qué páginas de un capítulo volvió a pedir el armador desde una foto de los pedidos
      const foto = () => ({ ...sitio.pedidos.armador });
      const pedidasDesde = (antes, caso, n, total) => Array.from({ length: total }, (_, i) => `/img/np/${caso}/${n}/${i + 1}.jpg`)
        .map((u, i) => ((sitio.pedidos.armador[u] || 0) > (antes[u] || 0) ? i + 1 : 0)).filter(Boolean).join(',') || 'ninguna';
      const deA = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i).join(',');
      // Un CBZ leído por dentro: cuántas páginas enteras tiene, o qué tiene de malo
      const cbzEn = (rel) => { try { const l = integridad.leerZip(fs.readFileSync(path.join(tmp, ...rel.split('/')))); return l.roto ? 'roto: ' + l.roto : `${l.paginas} páginas`; } catch { return 'no está'; } };
      const regDe = (clave, n) => api.registro().find(r => r.clave === clave && r.numero === n);
      const sinDisco = (t) => String(t).replace(/en [A-Z]:\\/g, 'en X:\\');
      const pausa = () => sinDisco(api.pausa()?.texto || 'sin pausa');
      let antes;

      // 1. Un capítulo con páginas de menos no se escribe como entero
      sitio.np.falta = true;                                // la 4.ª página le da 404 al armador
      api.encolar([np('hueco', 1)], opc('Hueco', { pdf: true, cbz: true, imgs: false }));
      eq('prueba 1 · a un capítulo de 6 le falta una página (la 4.ª le da 404 al armador): no se escribe como entero; el PDF y el CBZ llevan " (incompleto)"',
        `${estados(await api.colaVacia())} · ${ls('Hueco')} · CBZ: ${cbzEn('Hueco/Hueco 0001 (incompleto).cbz')} · PDF: ${pdfPages(path.join(tmp, 'Hueco', 'Hueco 0001 (incompleto).pdf'))}`,
        'Hueco/Hueco 0001 (incompleto): incompleto (5 páginas · no bajó la página 4) · Hueco 0001 (incompleto).cbz | Hueco 0001 (incompleto).pdf · CBZ: 5 páginas · PDF: 5 × 420x640');
      const h1 = regDe('hueco', 1), dh1 = api.revisarDisco({ serie: 'Hueco', numeros: [1], carpeta: tmp, formatos: soloCbz });
      eq('  en el registro queda incompleto, con las 6 que tiene que tener y cuál le falta; la lista de capítulos no lo da por tenido; el historial lo cuenta',
        `${h1?.incompleto} · esperadas ${h1?.esperadas} · faltan ${h1?.faltan} · tengo ${dh1.tengo.length}, incompletos ${dh1.incompletos}, faltan ${dh1.faltan} · historial: ${api.verRegistro().find(s => s.clave === 'hueco')?.incompletos} incompleto`,
        'true · esperadas 6 · faltan 4 · tengo 0, incompletos 1, faltan 1 · historial: 1 incompleto');
      eq('  lo que bajó queda en el crudo', enCrudo('Hueco', 1), '5 en el crudo, incompleto');
      sitio.np.falta = false;
      antes = foto();
      api.reintentar();
      eq('  al reintentar con el sitio sano: el armador pide solo la que faltaba; los dos salen enteros, sin el sufijo; el crudo se borra y el registro queda entero',
        `${estados(await api.colaVacia())} · pedidas de nuevo: ${pedidasDesde(antes, 'hueco', 1, 6)} · ${ls('Hueco')} · CBZ: ${cbzEn('Hueco/Hueco 0001.cbz')} · PDF: ${pdfPages(path.join(tmp, 'Hueco', 'Hueco 0001.pdf'))} · ${enCrudo('Hueco', 1)} · ${regDe('hueco', 1)?.incompleto ? 'incompleto' : 'entero'}`,
        'Hueco/Hueco 0001: listo (6 páginas · 5 ya estaban bajadas) · pedidas de nuevo: 4 · Hueco 0001.cbz | Hueco 0001.pdf · CBZ: 6 páginas · PDF: 6 × 420x640 · sin crudo · entero');
      api.limpiar();
      // La verificación corre antes de poner el nombre y de borrar el crudo: si lo escrito no quedó igual a lo que se
      // armó (un disco o una carpeta de Drive que falla al escribir), el archivo queda con el sufijo y el crudo se conserva
      api.estropearAlEscribir(1);                           // el CBZ queda con un byte cambiado en el disco
      api.encolar([np('roto', 7)], opc('Roto'));
      eq('si lo escrito no queda igual a lo que se armó (un byte cambiado en el disco): la verificación lo ve; queda " (incompleto)", así en el registro, y el crudo se conserva',
        `${estados(await api.colaVacia())} · ${ls('Roto')} · ${regDe('roto', 7)?.incompleto} · ${enCrudo('Roto', 7)}`,
        'Roto/Roto 0007 (incompleto): incompleto (6 páginas · la verificación falló: Roto 0007.cbz no quedó igual a lo que se armó) · Roto 0007 (incompleto).cbz · true · 6 en el crudo, incompleto');
      antes = foto();
      api.reintentar();
      eq('  al reintentar sale entero sin pedirle nada al sitio (las 6 estaban en el crudo) y reemplaza al estropeado',
        `${estados(await api.colaVacia())} · pedidas de nuevo: ${pedidasDesde(antes, 'roto', 7, 6)} · ${ls('Roto')} · ${cbzEn('Roto/Roto 0007.cbz')} · ${enCrudo('Roto', 7)}`,
        'Roto/Roto 0007: listo (6 páginas · 6 ya estaban bajadas) · pedidas de nuevo: ninguna · Roto 0007.cbz · 6 páginas · sin crudo');
      api.limpiar();
      fs.rmSync(path.join(tmp, 'Roto'), { recursive: true, force: true });
      api.quitarDelRegistro('roto');

      // 2. Un CBZ cortado a mano se detecta y se repara bajando solo lo que falta
      api.encolar([np('diez', 1)], opc('Diez'));
      eq('prueba 2 · un capítulo de 10, entero', `${estados(await api.colaVacia())} · ${cbzEn('Diez/Diez 0001.cbz')}`, 'Diez/Diez 0001: listo (10 páginas) · 10 páginas');
      api.limpiar();
      const diez1 = path.join(tmp, 'Diez', 'Diez 0001.cbz'), bytes1 = fs.readFileSync(diez1);
      fs.writeFileSync(diez1, bytes1.subarray(0, Math.floor(bytes1.length * 0.6)));          // cortado a mano: le falta el final
      const sanas = integridad.imagenesDeZip(fs.readFileSync(diez1)).length;
      const rev = await api.revisarCarpeta({ serie: 'Diez' });
      eq('  cortado a mano (sin el 40 % del final): "Revisar carpeta" lo da por roto, dice cuántas páginas quedaron enteras y sabe de dónde se bajó',
        `${rev.total} archivo · ${rev.problemas.map(p => `${p.nombre}: ${p.estado} (${p.detalle}) · ${p.url.replace(S, '')}`).join(' | ')} · entre 1 y 9 enteras: ${sanas >= 1 && sanas <= 9}`,
        `1 archivo · Diez/Diez 0001.cbz: roto (está cortado: le falta el final · ${sanas} páginas enteras) · /leer/np-diez-1/ · entre 1 y 9 enteras: true`);
      antes = foto();
      eq('  "Bajar lo que falta" lo pone en la cola', api.encolarReparacion(rev.problemas.map(p => ({ ...p, serie: 'Diez' }))), 1);
      eq('  y se repara bajando solo lo que no estaba entero (lo entero sale del archivo roto): queda entero, con el mismo nombre y en el mismo lugar',
        `${estados(await api.colaVacia())} · pedidas de nuevo: ${pedidasDesde(antes, 'diez', 1, 10)} · ${ls('Diez')} · ${cbzEn('Diez/Diez 0001.cbz')}`,
        `Diez 0001: listo (10 páginas · ${sanas} ya estaban bajadas) · pedidas de nuevo: ${deA(sanas + 1, 10)} · Diez 0001.cbz · 10 páginas`);
      api.limpiar();
      const otraVez = await api.revisarCarpeta({ serie: 'Diez' }), deNuevo = await api.revisarCarpeta({ serie: 'Diez', deNuevo: true });
      eq('  revisar otra vez: está bien, y no se vuelve a leer (quedó anotado al verificarlo); con "revisar todo de nuevo", sí',
        `${otraVez.bien} bien, ${otraVez.problemas.length} con problemas, leídos ${otraVez.leidos} · de nuevo: leídos ${deNuevo.leidos}`, '1 bien, 0 con problemas, leídos 0 · de nuevo: leídos 1');

      // 3. Un reintento después de un corte de red no vuelve a pedir lo que ya está en el crudo
      sitio.np.cortada = true;                              // de la 6.ª a la 10.ª se le corta la conexión al armador
      api.encolar([np('cable', 1)], opc('Cable'));
      eq('prueba 3 · se corta la conexión en las últimas 5 de 10 páginas: queda incompleto, y lo que llegó, en el crudo',
        `${estados(await api.colaVacia())} · ${enCrudo('Cable', 1)}`, 'Cable/Cable 0001 (incompleto): incompleto (5 páginas · no bajaron 5 páginas) · 5 en el crudo, incompleto');
      sitio.np.cortada = false;
      antes = foto();
      api.reintentar();
      eq('  al reintentar con la red de vuelta no pide de nuevo lo del crudo: de la 1 a la 5, ningún pedido; sale entero',
        `${estados(await api.colaVacia())} · pedidas de nuevo: ${pedidasDesde(antes, 'cable', 1, 10)} · ${ls('Cable')} · ${cbzEn('Cable/Cable 0001.cbz')}`,
        'Cable/Cable 0001: listo (10 páginas · 5 ya estaban bajadas) · pedidas de nuevo: 6,7,8,9,10 · Cable 0001.cbz · 10 páginas');
      api.limpiar();

      // 4. Con el disco bajo el umbral, la cola se pausa
      api.simularEspacio(100);                              // 100 MB libres (el mínimo de fábrica es 500)
      antes = foto();
      api.encolar([np('diez', 2)], opc('Diez'));
      await api.colaVacia();
      eq('prueba 4 · con 100 MB libres, lo que se encola queda en la cola, en pausa y con el aviso, sin pedirle nada al sitio',
        `${estados(api.verCola())} · ${pausa()} · pedidas: ${pedidasDesde(antes, 'diez', 2, 10)}`,
        'Capítulo 2: en cola · La cola está en pausa: quedan 100 MB libres en X:\\ (el mínimo es 500 MB). Liberá espacio y tocá "Seguir" (o "Seguir igual", que no vuelve a medir hasta que termine la cola). · pedidas: ninguna');
      eq('  "Seguir" sin haber liberado espacio: vuelve a medir y sigue en pausa', `${api.seguirCola().pausada} · ${estados(api.verCola())}`, 'true · Capítulo 2: en cola');
      api.simularEspacio(100000);
      eq('  con espacio, "Seguir" lo baja y el aviso se va', `${api.seguirCola().pausada} · ${estados(await api.colaVacia())} · ${pausa()}`, 'false · Diez/Diez 0002: listo (10 páginas) · sin pausa');
      api.limpiar();
      // En medio de un capítulo: se mide cada 10 páginas; si falta, se corta ahí y queda "pausado por espacio"
      sitio.np.largo = 0;                                   // el armador espera: todavía no se le entrega ninguna
      api.encolar([np('largo', 1)], opc('Largo'));
      await esperarQue(() => api.verCola()[0]?.estado === 'bajando', 'el armador bajando las páginas');
      api.simularEspacio(100);
      sitio.np.largo = 10;                                  // se le entregan las 10 primeras
      await esperarQue(() => api.verCola()[0]?.estado === 'pausado por espacio', 'la pausa por espacio');
      await api.colaVacia();
      eq('  en medio de un capítulo de 30: en la página 10 mide, corta ahí y queda "pausado por espacio", diciendo dónde cortó; lo bajado queda en el crudo',
        `${sinDisco(estados(api.verCola()))} · ${enCrudo('Largo', 1)}`,
        'Largo/Largo 0001: pausado por espacio (quedan 100 MB libres en X:\\ (el mínimo es 500 MB) · corté en la página 10 de 30: lo bajado quedó guardado y no se vuelve a pedir) · 10 en el crudo, cortado');
      api.simularEspacio(100000);
      sitio.np.largo = Infinity;
      const veces10 = () => Array.from({ length: 10 }, (_, i) => sitio.pedidos.armador[`/img/np/largo/1/${i + 1}.jpg`] || 0);
      eq('  con espacio, "Seguir" lo retoma: de la 1 a la 10 no se vuelven a pedir (una sola vez cada una) y sale entero',
        `${api.seguirCola().pausada} · ${estados(await api.colaVacia())} · ${veces10().every(v => v === 1) ? 'una vez cada una' : veces10().join(',')} · ${cbzEn('Largo/Largo 0001.cbz')}`,
        'false · Largo/Largo 0001: listo (30 páginas · 10 ya estaban bajadas) · una vez cada una · 30 páginas');
      api.limpiar();
      // "Seguir igual": sigue sin medir hasta que se vacía la cola
      api.simularEspacio(100);
      api.encolar([np('diez', 3)], opc('Diez'));
      await api.colaVacia();
      const igual = api.seguirCola({ igual: true });
      const conIgual = estados(await api.colaVacia());
      api.limpiar();
      api.encolar([np('diez', 4)], opc('Diez'));
      await api.colaVacia();
      eq('  "Seguir igual" baja aunque siga habiendo poco espacio; cuando la cola se vacía, se vuelve a medir',
        `${igual.pausada} · ${conIgual} · después: ${estados(api.verCola())}, ${api.pausa() ? 'en pausa' : 'sin pausa'}`,
        'false · Diez/Diez 0003: listo (10 páginas) · después: Capítulo 4: en cola, en pausa');
      api.cancelar();
      api.limpiar();
      api.simularEspacio(null);

      // 5. Saltear no saltea un archivo roto
      api.encolar([np('roto', 1)], opc('Roto'));
      await api.colaVacia();
      api.limpiar();
      const roto1 = fs.readFileSync(path.join(tmp, 'Roto', 'Roto 0001.cbz'));
      fs.writeFileSync(path.join(tmp, 'Roto', 'Roto 0002.cbz'), roto1.subarray(0, Math.floor(roto1.length / 2)));     // roto, con su nombre
      fs.writeFileSync(path.join(tmp, 'Roto', 'Roto 0003 (incompleto).cbz'), roto1);                                   // entero por dentro, pero marcado
      fs.writeFileSync(path.join(tmp, 'Roto', 'Capítulo 4.cbz'), roto1.subarray(0, 1000));                              // roto, con otro nombre
      api.encolar([1, 2, 3, 4].map(n => np('roto', n)), opc('Roto'));
      eq('prueba 5 · saltear: el entero se saltea; uno roto con su nombre, uno marcado " (incompleto)" y uno roto con otro nombre no',
        estados(await api.colaVacia()),
        'Roto/Roto 0001: ya estaba (ya está en la carpeta) ; Roto/Roto 0002: listo (6 páginas) ; Roto/Roto 0003: listo (6 páginas) ; Roto/Roto 0004: listo (6 páginas)');
      eq('  el roto y el marcado (que se llaman como el capítulo) quedan reemplazados por los nuevos; el de otro nombre no se toca',
        `${ls('Roto')} · ${[2, 3, 4].map(n => cbzEn(`Roto/Roto 000${n}.cbz`)).join(', ')} · ${cbzEn('Roto/Capítulo 4.cbz').slice(0, 4)}`,
        'Capítulo 4.cbz | Roto 0001.cbz | Roto 0002.cbz | Roto 0003.cbz | Roto 0004.cbz · 6 páginas, 6 páginas, 6 páginas · roto');
      api.limpiar();

      // Con el sufijo apagado (Ajustes): lo incompleto queda con su nombre, pero así en el registro
      api.guardarConfig({ sufijoIncompleto: false });
      sitio.np.falta = true;
      api.encolar([np('hueco', 2)], opc('Hueco'));
      const sinSufijo = estados(await api.colaVacia());
      const dh2 = api.revisarDisco({ serie: 'Hueco', numeros: [1, 2], carpeta: tmp, formatos: soloCbz });
      eq('sin el sufijo (Ajustes): lo que sale con páginas de menos queda con su nombre, pero anotado incompleto; la lista no lo da por tenido',
        `${sinSufijo} · ${ls('Hueco')} · tengo ${dh2.tengo}, incompletos ${dh2.incompletos}`,
        'Hueco/Hueco 0002: incompleto (5 páginas · no bajó la página 4) · Hueco 0001.cbz | Hueco 0001.pdf | Hueco 0002.cbz · tengo 1, incompletos 2');
      sitio.np.falta = false;
      api.reintentar();
      eq('  y saltear no lo da por bajado: al reintentar lo completa (con lo del crudo) y lo reemplaza',
        `${estados(await api.colaVacia())} · ${ls('Hueco')} · ${cbzEn('Hueco/Hueco 0002.cbz')} · ${regDe('hueco', 2)?.incompleto ? 'incompleto' : 'entero'}`,
        'Hueco/Hueco 0002: listo (6 páginas · 5 ya estaban bajadas) · Hueco 0001.cbz | Hueco 0001.pdf | Hueco 0002.cbz · 6 páginas · entero');
      api.guardarConfig({ sufijoIncompleto: true });
      api.limpiar();

      // "Marcar incompleto" a mano
      const marcado = await api.marcarIncompleto({ ruta: path.join(tmp, 'Roto', 'Roto 0001.cbz'), serie: 'Roto', numero: 1, paginas: 6 });
      const dr = api.revisarDisco({ serie: 'Roto', numeros: [1, 2], carpeta: tmp, formatos: soloCbz });
      eq('"Marcar incompleto": el archivo lleva " (incompleto)" y el registro lo anota; la lista ya no lo da por tenido',
        `${path.basename(marcado)} · ${regDe('roto', 1)?.incompleto} · tengo ${dr.tengo}, incompletos ${dr.incompletos}`,
        'Roto 0001 (incompleto).cbz · true · tengo 2, incompletos 1');
      antes = foto();
      api.encolar([np('roto', 1)], opc('Roto'));
      eq('  y saltear no lo saltea: lo baja entero (sin reusar sus páginas: no se sabe cuáles le faltan) y le saca el sufijo',
        `${estados(await api.colaVacia())} · pedidas de nuevo: ${pedidasDesde(antes, 'roto', 1, 6)} · ${ls('Roto').split(' | ').filter(n => n.includes('0001')).join(' | ')}`,
        'Roto/Roto 0001: listo (6 páginas) · pedidas de nuevo: 1,2,3,4,5,6 · Roto 0001.cbz');
      api.limpiar();

      // El crudo: el barrido de los 30 días (al abrir el programa) y "Borrar el crudo" (Ajustes) no tocan el de un
      // capítulo incompleto ni el de uno que está en la cola. Incompleto es lo que dice el registro, no el crudo: el
      // crudo que quedó anotado "incompleto" de un capítulo que después salió entero sí se borra (revisión del
      // 07-12-2026: antes no se borraba nunca)
      sitio.np.falta = true;
      api.encolar([np('hueco', 92)], opc('Crudo'));          // incompleto de verdad: en el registro, y con su crudo
      const crudo92 = estados(await api.colaVacia());
      sitio.np.falta = false;
      api.limpiar();
      api.encolar([np('roto', 95)], opc('Crudo'));           // entero en el registro…
      const crudo95 = estados(await api.colaVacia());
      api.limpiar();
      const crudoDeMentira = async (n, estado) => {
        const d = crudoDe('Crudo', n);
        api.crudo.anotar(d, { estado, url: `${S}/leer/np-roto-${n}/`, serie: 'Crudo', numero: n });
        await api.crudo.guardar(d, `${S}/img/np/roto/${n}/1.jpg`, JPG_DE_PRUEBA);
        return d;
      };
      const viejo = await crudoDeMentira(91, 'cortado'), incompleto = crudoDe('Crudo', 92), enLaCola = await crudoDeMentira(93, 'cortado');
      const sobra = await crudoDeMentira(95, 'incompleto');   // …y un crudo suyo que quedó anotado 'incompleto' (de un intento de antes)
      api.simularEspacio(100);                              // (la cola en pausa: el 93 queda en la cola sin bajarse)
      api.encolar([np('roto', 93)], opc('Crudo'));
      await api.colaVacia();
      const quedan = (...ds) => ds.map(d => (fs.existsSync(d) ? 'queda' : 'borrado')).join(', ');
      api.barrerCrudoViejo(Date.now());
      const hoy = quedan(viejo, incompleto, enLaCola, sobra);
      api.barrerCrudoViejo(Date.now() + 31 * 86400000);
      eq('el barrido de los 30 días: lo usado hoy no lo toca; a los 31 días borra el resto, salvo el de un capítulo incompleto (en el registro) y el de uno en la cola; el anotado "incompleto" de uno que el registro da por entero, sí',
        `${crudo92} · ${crudo95} · hoy: ${hoy} · a los 31 días: ${quedan(viejo, incompleto, enLaCola, sobra)}`,
        'Crudo/Crudo 0092 (incompleto): incompleto (5 páginas · no bajó la página 4) · Crudo/Crudo 0095: listo (6 páginas) · hoy: queda, queda, queda, queda · a los 31 días: borrado, queda, queda, borrado');
      const otro = await crudoDeMentira(94, 'cortado');
      const visto = api.verCrudo(), borrado = api.borrarCrudo();
      eq('"Borrar el crudo" (Ajustes): borra el que no está en la cola ni quedó incompleto, y dice cuánto liberó',
        `${quedan(incompleto, enLaCola, otro)} · ${visto.protegidos >= 2 ? 'dos o más protegidos' : visto.protegidos} · ${borrado.borrados >= 1} · ${/ MB$/.test(borrado.liberado)}`,
        'queda, queda, borrado · dos o más protegidos · true · true');
      api.cancelar();
      api.limpiar();
      api.simularEspacio(null);
      for (const d of [incompleto, enLaCola, sobra]) api.crudo.borrar(d);

      // El umbral de Ajustes
      eq('el umbral de espacio (Ajustes): lo que no es un número queda en 500 (también el cuadro vacío), se topea en un millón, y con 0 no se mide',
        ['abc', '', -5, 2000000, '750.9', 0].map(v => api.guardarConfig({ espacioMinimo: v }).espacioMinimo).join(', '), '500, 500, 500, 1000000, 750, 0');
      api.simularEspacio(1);
      api.encolar([np('diez', 5)], opc('Diez'));
      eq('  con 0, aunque quede 1 MB libre, baja sin pausar', `${estados(await api.colaVacia())} · ${pausa()}`, 'Diez/Diez 0005: listo (10 páginas) · sin pausa');
      api.limpiar();
      api.simularEspacio(null);
      api.guardarConfig({ espacioMinimo: 500 });

      // En la interfaz: Ajustes, el aviso de la pausa con sus botones, y "Revisar carpeta" desde el Historial
      await en(`document.querySelector('#ajustes').open = true`);
      await hasta(`document.querySelector('#ajCrudo').textContent.length > 0`, 'lo que ocupa el crudo');
      eq('Ajustes, en el panel Guardar: el sufijo prendido, el umbral en 500 y el crudo vacío (sin nada para borrar)',
        await en(`[document.querySelector('#ajSufijo').checked, document.querySelector('#ajEspacio').value, document.querySelector('#ajCrudo').textContent, document.querySelector('#ajBorrarCrudo').disabled].join(' · ')`),
        'true · 500 · vacío · true');
      const ponerUmbral = (v) => en(`(() => { const e = document.querySelector('#ajEspacio'); e.value = ${JSON.stringify(v)}; e.dispatchEvent(new Event('change')); })()`);
      await ponerUmbral('1200');
      await esperarQue(() => api.config().espacioMinimo === 1200, 'el umbral nuevo, guardado');
      await ponerUmbral('');
      await hasta(`document.querySelector('#ajEspacio').value === '500'`, 'el umbral vacío, de vuelta en 500');
      await en(`document.querySelector('#ajSufijo').click()`);
      await esperarQue(() => api.config().sufijoIncompleto === false, 'el sufijo apagado');
      await en(`document.querySelector('#ajSufijo').click()`);
      await esperarQue(() => api.config().sufijoIncompleto === true, 'el sufijo prendido otra vez');
      eq('  cambiar el umbral desde ahí lo guarda (1200); si se borra el número, vuelve a 500 (no deja de medir); el sufijo se apaga y se prende',
        `${api.config().espacioMinimo} · ${api.config().sufijoIncompleto}`, '500 · true');
      api.simularEspacio(100);
      api.encolar([np('diez', 6)], opc('Diez'));
      await hasta(`!document.querySelector('#colaPausa').hidden`, 'el aviso de la pausa');
      const avisoPausa = await en(`document.querySelector('#colaPausaTexto').textContent`);
      await capturar('pausa-por-espacio');
      await en(`document.querySelector('#seguirCola').click()`);
      await dormir(600);
      const conAviso = await en(`!document.querySelector('#colaPausa').hidden`);
      api.simularEspacio(100000);
      await en(`document.querySelector('#seguirCola').click()`);
      await hasta(`document.querySelector('#colaPausa').hidden`, 'el aviso de la pausa, cerrado');
      eq('la pausa en la interfaz: el aviso arriba de la cola; "Seguir" sin espacio lo deja; con espacio sigue y el capítulo se baja',
        `${sinDisco(avisoPausa).split('.')[0]} · sin espacio: ${conAviso ? 'sigue el aviso' : 'sin aviso'} · ${estados(await api.colaVacia())}`,
        'La cola está en pausa: quedan 100 MB libres en X:\\ (el mínimo es 500 MB) · sin espacio: sigue el aviso · Diez/Diez 0006: listo (10 páginas)');
      api.limpiar();
      api.simularEspacio(null);
      const diez2 = path.join(tmp, 'Diez', 'Diez 0002.cbz'), bytes2 = fs.readFileSync(diez2);
      fs.writeFileSync(diez2, bytes2.subarray(0, Math.floor(bytes2.length / 2)));          // otro cortado a mano
      const sanas2 = integridad.imagenesDeZip(fs.readFileSync(diez2)).length;
      const filaDiez = `[...document.querySelectorAll('#historialLista .guardado')].find(g => g.querySelector('.g-nombre').textContent === 'Diez')`;
      await en(`document.querySelector('#historial').hidden && document.querySelector('#verHistorial').click()`);
      await hasta(`!!${filaDiez}`, 'Diez en el historial');
      const enHistorial = await en(`(() => { const g = ${filaDiez}; return g.querySelector('.g-datos').textContent.replace(/ · el último, el .*/, '') + ' · ' + (g.querySelector('.g-revisar') ? g.querySelector('.g-revisar').textContent : 'sin botón'); })()`);
      await en(`${filaDiez}.querySelector('.g-revisar').click()`);
      await hasta(`!document.querySelector('#revCarpeta').hidden && !!document.querySelector('#rcLista .guardado')`, 'la revisión de la carpeta');
      await capturar('revisar-carpeta');
      const panel = await en(`document.querySelector('#rcTitulo').textContent + ' · ' + document.querySelector('#rcCuenta').textContent + ' · ' + [...document.querySelectorAll('#rcLista .guardado')].map(g => g.querySelector('.g-nombre').textContent + ': ' + g.querySelector('.g-datos').textContent + ' [' + [...g.querySelectorAll('button')].map(b => b.textContent).join(', ') + ']').join(' | ')`);
      eq('"Revisar carpeta" desde el Historial: lee los archivos de la serie y lista el roto, con "Bajar lo que falta" y "Marcar incompleto" (lo ya verificado que no cambió no se vuelve a leer)',
        `${enHistorial} · ${panel}`,
        `5 capítulos · del 1 al 6 · en el medio faltan: 4 · Revisar carpeta · Revisar carpeta: Diez · 5 archivos: 4 bien, 1 con problemas. (Leí 1; los demás ya estaban revisados y no cambiaron.) · Diez/Diez 0002.cbz: ✖ roto: está cortado: le falta el final · ${sanas2} páginas enteras [Bajar lo que falta, Marcar incompleto]`);
      antes = foto();
      await en(`[...document.querySelectorAll('#rcLista button')].find(b => b.textContent === 'Bajar lo que falta').click()`);
      await hasta(`!!document.querySelector('#rcLista .rc-encola')`, 'el archivo en la cola');
      eq('  "Bajar lo que falta" desde el panel: queda "en la cola" y se repara pidiendo solo lo que no estaba entero',
        `${await en(`document.querySelector('#rcLista .rc-encola').textContent`)} · ${estados(await api.colaVacia())} · pedidas de nuevo: ${pedidasDesde(antes, 'diez', 2, 10)} · ${cbzEn('Diez/Diez 0002.cbz')}`,
        `✔ en la cola · Diez 0002: listo (10 páginas · ${sanas2} ya estaban bajadas) · pedidas de nuevo: ${deA(sanas2 + 1, 10)} · 10 páginas`);
      api.limpiar();
      await en(`document.querySelector('#rcCerrar').click(); document.querySelector('#ajustes').open = false`);

      // Sin "saltear", en imágenes sueltas y con la carpeta del capítulo ya bajada: lo nuevo va a una carpeta suya
      // ("… (1)", como un PDF que ya existe). Hasta la revisión del 07-12-2026 se mezclaba con lo de antes
      // ("pagina_001 (1).jpg"): la verificación contaba las páginas viejas, y "Reintentar" (que sin saltear borra
      // lo que escribió el intento) borraba las páginas de antes.
      const soloImgs = { pdf: false, cbz: false, imgs: true };
      api.encolar([np('hueco', 3)], opc('Mezcla', soloImgs));
      const mezcla1 = estados(await api.colaVacia());
      api.limpiar();
      const viejas = ls('Mezcla/Mezcla 0003');
      api.guardarConfig({ sufijoIncompleto: false });
      sitio.np.falta = true;
      api.encolar([np('hueco', 3)], { ...opc('Mezcla', soloImgs), saltear: false });
      const mezcla2 = estados(await api.colaVacia());
      api.reintentar();
      const mezcla3 = estados(await api.colaVacia());
      eq('sin "saltear", en imágenes y con la carpeta del capítulo ya bajada: lo nuevo va a una carpeta suya ("… (1)"), y la de antes queda como estaba, también después de "Reintentar"',
        `${mezcla1} · ${mezcla2} · ${mezcla3} · ${ls('Mezcla')} · la de antes: ${viejas === ls('Mezcla/Mezcla 0003') ? 'igual' : ls('Mezcla/Mezcla 0003')} · la nueva: ${ls('Mezcla/Mezcla 0003 (1)')}`,
        'Mezcla/Mezcla 0003: listo (6 páginas) · Mezcla/Mezcla 0003: incompleto (5 páginas · no bajó la página 4) · Mezcla/Mezcla 0003: incompleto (5 páginas · 5 ya estaban bajadas · no bajó la página 4) · ' +
        'Mezcla 0003 | Mezcla 0003 (1) · la de antes: igual · la nueva: pagina_001.jpg | pagina_002.jpg | pagina_003.jpg | pagina_005.jpg | pagina_006.jpg');
      sitio.np.falta = false;
      api.guardarConfig({ sufijoIncompleto: true });
      api.limpiar();
      api.crudo.borrar(crudoDe('Mezcla', 3));

      // (revisión del 07-12-2026) Sembrar el crudo desde un archivo solo si se sabe qué página es cada una. Si la
      // página no llegó a cargar la 3.ª y la 6.ª, el CBZ se armó con las otras seis (su 003 es la 4.ª): al reintentar,
      // sus posiciones no son las de la lista de hoy, y no sirve para sembrar
      sitio.np.noCarga = true;
      api.encolar([np('carga', 1)], opc('Carga'));
      const carga1 = estados(await api.colaVacia());
      sitio.np.noCarga = false;
      antes = foto();
      api.reintentar();
      const carga2 = estados(await api.colaVacia());
      const enOrden = (rel) => { try { return integridad.imagenesDeZip(fs.readFileSync(path.join(tmp, ...rel.split('/')))).map(i => (i.datos.toString('latin1').match(/MR-pagina-(\d+)/) || [, '?'])[1]).join(','); } catch { return 'no está'; } };
      eq('si la página no llegó a cargar la 3.ª y la 6.ª, al reintentar se piden esas dos y sale en orden (antes se sembraban del CBZ corto, corridas, y salía "entero" con páginas repetidas)',
        `${carga1} · ${carga2} · pedidas de nuevo: ${pedidasDesde(antes, 'carga', 1, 8)} · ${ls('Carga')} · ${enOrden('Carga/Carga 0001.cbz')}`,
        'Carga/Carga 0001 (incompleto): incompleto (6 páginas · 2 páginas no cargaron) · Carga/Carga 0001: listo (8 páginas · 6 ya estaban bajadas) · pedidas de nuevo: 3,6 · Carga 0001.cbz · 1,2,3,4,5,6,7,8');
      api.limpiar();
      // El mismo capítulo bajado de dos direcciones, en dos formatos: cada archivo siembra solo con lo de su propia
      // dirección (el registro tiene una entrada por capítulo, con la dirección de la última bajada)
      api.encolar([np('roto', 4)], opc('Cruce', soloImgs));
      const cruce1 = estados(await api.colaVacia());
      api.limpiar();
      sitio.np.falta = true;
      api.encolar([np('hueco', 4)], opc('Cruce'));
      const cruce2 = estados(await api.colaVacia());
      sitio.np.falta = false;
      antes = foto();
      api.reintentar();
      eq('el mismo capítulo de dos direcciones (en imágenes de una; en CBZ de otra, sin la 4.ª): al completar el CBZ, la 4.ª se le pide a su sitio y no se saca de las imágenes de la otra dirección',
        `${cruce1} · ${cruce2} · ${estados(await api.colaVacia())} · pedidas de nuevo: ${pedidasDesde(antes, 'hueco', 4, 6)} · ${ls('Cruce')}`,
        'Cruce/Cruce 0004: listo (6 páginas) · Cruce/Cruce 0004 (incompleto): incompleto (5 páginas · no bajó la página 4) · Cruce/Cruce 0004: listo (6 páginas · 5 ya estaban bajadas) · pedidas de nuevo: 4 · Cruce 0004 | Cruce 0004.cbz');
      api.limpiar();
      // Un sitio que contesta bien (200) con una página de error en lugar de la imagen: no entra al crudo, el CBZ no
      // pasa la verificación (esa entrada no es una imagen, aunque su CRC dé) y al reintentar se vuelve a pedir
      sitio.np.html = true;
      api.encolar([np('hueco', 5)], opc('Html'));
      const html1 = estados(await api.colaVacia()), crudoHtml = enCrudo('Html', 5);
      sitio.np.html = false;
      antes = foto();
      api.reintentar();
      eq('el sitio contesta 200 con una página de error en lugar de la 4.ª: el armador no la toma por página (fase 2; antes entraba y el CBZ no pasaba la verificación), eso no queda en el crudo, y al reintentar se pide de nuevo',
        `${html1} · ${crudoHtml} · ${estados(await api.colaVacia())} · pedidas de nuevo: ${pedidasDesde(antes, 'hueco', 5, 6)} · ${ls('Html')} · ${cbzEn('Html/Html 0005.cbz')}`,
        'Html/Html 0005 (incompleto): incompleto (5 páginas · no bajó la página 4) · 5 en el crudo, incompleto · ' +
        'Html/Html 0005: listo (6 páginas · 5 ya estaban bajadas) · pedidas de nuevo: 4 · Html 0005.cbz · 6 páginas');
      api.limpiar();
      const conError = crudoDe('Html', 6);
      api.crudo.anotar(conError, { estado: 'cortado', url: `${S}/leer/np-hueco-6/`, serie: 'Html', numero: 6 });
      await api.crudo.guardar(conError, `${S}/img/np/hueco/6/4.jpg`, Buffer.from('<!DOCTYPE html><html><body>Demasiados pedidos, probá más tarde</body></html>'));
      antes = foto();
      api.encolar([np('hueco', 6)], opc('Html'));
      eq('  y si una así ya estaba en el crudo (de antes de esta revisión), se saca y se pide de nuevo',
        `${estados(await api.colaVacia())} · pedidas: ${pedidasDesde(antes, 'hueco', 6, 6)} · ${cbzEn('Html/Html 0006.cbz')}`, 'Html/Html 0006: listo (6 páginas) · pedidas: 1,2,3,4,5,6 · 6 páginas');
      api.limpiar();
      for (const [s, n] of [['Carga', 1], ['Cruce', 4], ['Html', 5], ['Html', 6]]) api.crudo.borrar(crudoDe(s, n));

      // (estas series no quedan para las pruebas que siguen, que cuentan lo que hay en el registro)
      sitio.np.falta = sitio.np.cortada = sitio.np.noCarga = sitio.np.html = false;
      sitio.np.largo = Infinity;
      for (const s of ['hueco', 'cable', 'diez', 'largo', 'roto', 'crudo', 'mezcla', 'carga', 'cruce', 'html']) api.quitarDelRegistro(s);
      for (const d of ['Hueco', 'Cable', 'Diez', 'Largo', 'Roto', 'Crudo', 'Mezcla', 'Carga', 'Cruce', 'Html']) fs.rmSync(path.join(tmp, d), { recursive: true, force: true });
    }

    // ── (0.12.0, fase 2) Encontrar las páginas ──
    // Los lectores de una página por vez y las imágenes que fallan: los casos de tests/fixtures/lectores.js (los
    // mismos de las pruebas de la extensión en el navegador), en /lec/ del sitio de prueba. Por la cola del programa,
    // por "Revisar páginas" (el hueco y "Cargar a mano") y por "Borrar el crudo" con el de los incompletos.
    console.log('\n── Encontrar las páginas (fase 2)');
    {
      const L = sitio.lectores;
      const lec = (caso, n, extra = '') => ({ url: `${S}/lec/${caso}/${n}${extra}`, texto: `Capítulo ${n}`, numero: n });
      const soloCbz = { pdf: false, cbz: true, imgs: false };
      const opc = (serie, formatos = soloCbz, mas = {}) => ({ carpeta: tmp, serie, formatos, ...mas });
      // Las páginas de un CBZ por la marca que lleva cada imagen adentro ("MR-<caso>-<k>"): "1 2 3 …"
      const marcas = (rel) => { try { return integridad.imagenesDeZip(fs.readFileSync(path.join(tmp, ...rel.split('/')))).map(x => (x.datos.toString('latin1').match(/MR-\w+-(\d+)/) || [, '?'])[1]).join(' '); } catch { return '(no está)'; } };
      const seq = (n) => Array.from({ length: n }, (_, i) => i + 1).join(' ');
      const sinSitio = (t) => String(t).split(S).join('S');
      const urlAntes = await en(`document.querySelector('#url').value`), serieAntes = await en(`document.querySelector('#serie').value`);
      const recientesAntes = api.config().recientes.slice();     // (lo analizado a mano acá no queda entre los recientes)
      const series = new Set();
      const bajar1 = async (item, serie, formatos, mas) => { series.add(serie); api.encolar([item], opc(serie, formatos, mas)); const r = estados(await api.colaVacia()); api.limpiar(); return sinSitio(r); };

      // 1. Un lector de una página por vez, el molde, la lista de la página y el listado de una carpeta
      eq('un lector de una página por vez que dice "1 / 18" y tiene "Siguiente": el programa lo recorre y el capítulo sale con las 18, en orden',
        `${await bajar1(lec('uno', 2), 'LecUno')} · ${marcas('LecUno/LecUno 0002.cbz')}`, `LecUno/LecUno 0002: listo (18 páginas) · ${seq(18)}`);
      eq('dos páginas a la vista con ceros adelante y "Página 1 de 12": la secuencia del molde, verificada con un pedido de verdad (la sesión de las páginas, con "Accept: image/*") antes de armar',
        `${await bajar1(lec('ceros', 3), 'LecCeros')} · ${marcas('LecCeros/LecCeros 0003.cbz')} · la última, pedida ${L.armador['/lec/img/ceros/3/012.jpg'] || 0} veces (la verificación y el armador)`,
        `LecCeros/LecCeros 0003: listo (12 páginas) · ${seq(12)} · la última, pedida 2 veces (la verificación y el armador)`);
      eq('una página a la vista, "1 / 10" y la lista entera en un <script>: salen las 10',
        `${await bajar1(lec('json', 2), 'LecJson')} · ${marcas('LecJson/LecJson 0002.cbz')}`, `LecJson/LecJson 0002: listo (10 páginas) · ${seq(10)}`);
      eq('una imagen suelta (…/01.jpg): el listado de su carpeta da las 8, en orden',
        `${await bajar1(lec('carpeta', 3, '/01.jpg'), 'LecCarpeta')} · ${marcas('LecCarpeta/LecCarpeta 0003.cbz')}`, `LecCarpeta/LecCarpeta 0003: listo (8 páginas) · ${seq(8)}`);

      // 2. Lo que falla en las imágenes
      eq('la 3.ª responde 503 (Retry-After: 1) a la página y dos veces más al armador, y después sirve: ya no corta el capítulo; el armador la vuelve a pedir y sale entero',
        `${await bajar1(lec('espera', 2), 'LecEspera')} · ${marcas('LecEspera/LecEspera 0002.cbz')} · la 3 se pidió ${L.pedidos['/lec/img/espera/2/3.jpg'] || 0} veces (${L.armador['/lec/img/espera/2/3.jpg'] || 0} el armador)`,
        `LecEspera/LecEspera 0002: listo (6 páginas) · ${seq(6)} · la 3 se pidió 4 veces (3 el armador)`);
      eq('  si responde 503 siempre: se agotan sus reintentos y el capítulo queda incompleto, diciendo qué imagen fue (no un genérico)',
        await bajar1(lec('agota', 2), 'LecAgota'),
        'LecAgota/LecAgota 0002: incompleto (no guardé nada, para no dejarlo a medias · el sitio pidió esperar (HTTP 503) con S/lec/img/agota/2/3.jpg)');
      const cortadaImgs = { pdf: false, cbz: true, imgs: true };
      eq('una página que el sitio sirve cortada (un JPEG sin su final): se vuelve a pedir, llega igual, y va igual, dicho',
        `${await bajar1(lec('cortada', 2), 'LecCortada', cortadaImgs)} · ${marcas('LecCortada/LecCortada 0002.cbz')} · el armador la pidió ${L.armador['/lec/img/cortada/2/4.jpg'] || 0} veces`,
        `LecCortada/LecCortada 0002: listo (6 páginas · la página 4 llega cortada del sitio (la guardé igual)) · ${seq(6)} · el armador la pidió 2 veces`);
      {
        const reg = api.registro().find(r => r.clave === 'leccortada' && r.numero === 2);
        const carpetaImgs = path.join(tmp, 'LecCortada', 'LecCortada 0002');
        const con = await integridad.revisar(carpetaImgs, 6, (reg?.archivos?.imgs?.cortadas) || []), sin = await integridad.revisar(carpetaImgs, 6);
        eq('  el registro la anota como "cortada en el sitio" en cada archivo; la carpeta de imágenes, revisada con eso, está bien; sin eso, la daría por rota (la recomendación 3)',
          `cbz: ${JSON.stringify(reg?.archivos?.cbz?.cortadas)} · imgs: ${JSON.stringify(reg?.archivos?.imgs?.cortadas)} · ${con.estado} · sin el registro: ${sin.estado} (${sin.detalle})`,
          'cbz: [4] · imgs: [4] · bien · sin el registro: roto (la página 4 está cortada)');
        eq('  y saltear la da por bajada (no la vuelve a bajar)', await bajar1(lec('cortada', 2), 'LecCortada', cortadaImgs, { saltear: true }), 'LecCortada/LecCortada 0002: ya estaba (ya está en la carpeta)');
      }
      eq('una página de error que el sitio le manda al armador con 200: no entra (se reintenta y falta), y el capítulo queda incompleto',
        `${await bajar1(lec('error', 2), 'LecError')} · ${marcas('LecError/LecError 0002 (incompleto).cbz')}`,
        'LecError/LecError 0002 (incompleto): incompleto (5 páginas · no bajó la página 5) · 1 2 3 4 6');
      eq('un lector que dice 18 y tiene 12: el capítulo queda incompleto, y se dice el hueco',
        `${await bajar1(lec('corto', 2), 'LecCorto')} · ${marcas('LecCorto/LecCorto 0002 (incompleto).cbz')}`,
        `LecCorto/LecCorto 0002 (incompleto): incompleto (12 páginas · el lector dice 18 y encontré 12) · ${seq(12)}`);

      // 3. "Revisar páginas": el hueco, y "Cargar a mano"
      await en(`document.querySelector('#url').value = ${JSON.stringify(S + '/lec/corto/3')}; document.querySelector('#analizar').click()`);
      await hasta(`!document.querySelector('#capitulo').hidden && /Corto/.test(document.querySelector('#capNombre').textContent)`, 'el lector de una página por vez, como capítulo');
      await en(`document.querySelector('#capRevisar').click()`);
      await hasta(`document.querySelectorAll('#revLista .pag').length === 12`, 'las 12 páginas para revisar', 90000);
      eq('"Revisar páginas" en un lector que dice 18 y tiene 12: dice el hueco y de dónde salieron las que no se veían',
        await en(`document.querySelector('#revCuenta').textContent`), '12 de 12 imágenes · el lector dice 18 y encontré 12 · salieron de el lector, recorrido página por página');
      const antesMano = Object.keys(L.armador).filter(u => u.startsWith('/lec/img/uno/4/')).length;
      await en(`(() => { document.querySelector('#revMano').open = true; const v = (id, x) => { const e = document.querySelector('#' + id); e.value = x; e.dispatchEvent(new Event('input')); };
        v('revManoCarpeta', ${JSON.stringify(S + '/lec/img/uno/4/1.jpg')}); v('revManoTotal', '18'); document.querySelector('#revManoArmar').click(); })()`);
      await hasta(`document.querySelectorAll('#revLista .pag').length === 18`, 'la lista cargada a mano');
      eq('  "Cargar a mano" con la dirección de una página y el total: arma la lista para revisar, sin bajar nada todavía',
        `${await en(`document.querySelector('#revCuenta').textContent + ' · ' + document.querySelector('#revBajar').textContent + ' · ' + document.querySelector('#revManoMsg').textContent`)} · pedidos: ${Object.keys(L.armador).filter(u => u.startsWith('/lec/img/uno/4/')).length - antesMano}`,
        '18 de 18 imágenes · salieron de la secuencia cargada a mano · Descargar 18 páginas · Armé 18 páginas: 1.jpg … 18.jpg. Revisalas antes de descargar. · pedidos: 0');
      series.add('LecMano');
      await en(`(() => { const s = document.querySelector('#serie'); s.value = 'LecMano'; s.dispatchEvent(new Event('input')); document.querySelector('#revBajar').click(); })()`);
      await hasta(`document.querySelector('#revision').hidden`, 'la revisión cerrada');
      // (desde la interfaz baja en el formato que está tildado ahí: PDF)
      eq('  y "Descargar" baja esas 18', `${sinSitio(estados(await api.colaVacia()))} · ${ls('LecMano')} · ${pdfPages(path.join(tmp, 'LecMano', 'LecMano 0003.pdf'))}`,
        'LecMano/LecMano 0003: listo (18 páginas) · LecMano 0003.pdf · 18 × 420x640');
      api.limpiar();
      await en(`(() => { const s = document.querySelector('#serie'); s.value = ''; s.dispatchEvent(new Event('input')); })()`);

      // 4. "Borrar el crudo": el de los capítulos incompletos (LecError y LecCorto lo tienen) se borra solo si se confirma
      await en(`document.querySelector('#ajustes').open = true; document.querySelector('#ajustes').dispatchEvent(new Event('toggle'))`);
      await hasta(`/capítulo/.test(document.querySelector('#ajCrudo').textContent)`, 'el crudo en Ajustes');
      await en(`document.querySelector('#ajBorrarCrudo').click()`);
      await hasta(`!document.querySelector('#ajCrudoPregunta').hidden`, 'la pregunta por el crudo de los incompletos');
      eq('"Borrar el crudo" con crudo de capítulos incompletos: pregunta, diciendo cuántos son y cuánto ocupan',
        (await en(`document.querySelector('#ajCrudoPreguntaTexto').textContent`)).replace(/[\d,.]+ (?:KB|MB|GB)/, 'N MB'),
        '2 capítulos incompletos tienen N MB de crudo. ¿Lo borro también? Si después los reintentás, se vuelven a pedir todas sus páginas.');
      await en(`document.querySelector('#ajCrudoTambien').click()`);
      await hasta(`/Borré/.test(document.querySelector('#ajCrudoMsg').textContent)`, 'el crudo borrado');
      // (son 3: los 2 incompletos y el de LecAgota, que quedó cortado sin ningún archivo: ese se borra siempre)
      eq('  "Borrar también ese": se va también el de los incompletos', `${await en(`document.querySelector('#ajCrudoMsg').textContent.replace(/\\(.*\\)/, '(N)') + ' · ' + document.querySelector('#ajCrudo').textContent`)}`,
        'Borré el de 3 capítulos (N). · vacío');
      await en(`document.querySelector('#ajustes').open = false`);

      // 5. (0.12.4) El freno de la verificación de direcciones: pagina:traer es el traer de la extensión (api.traer es lo
      // mismo que contesta pagina:traer, sin una ventana de página), el freno vive en el proceso principal, pasa de un
      // pedido al siguiente y llega al armado y vuelve; el campo de Ajustes, y lo que dicen el panel y la cola.
      {
        const T = tapas.url, LT = tapas.lectores;                     // (otro sitio de prueba: otro host)
        const ritmoDeAntes = api.config().ritmo;
        const NO_PEDIDA = 'no se pidió: el sitio pidió esperar';
        const como = (res) => (Array.isArray(res) ? res.map((x, i) => `${i + 1} ${x.tipo || (x.error === NO_PEDIDA ? 'no pedida' : x.error)}${x.esperar ? ` (esperar${x.status ? ' ' + x.status : ''})` : ''}`).join(' | ') : String(res));
        const img = (base, caso, n, k) => `${base}/lec/img/${caso}/${n}/${k}.jpg`;
        const al = (est, caso, n, k) => est.armador[`/lec/img/${caso}/${n}/${k}.jpg`] || 0;          // (pedidos con "Accept: image/*")
        const horas = (est, caso, n, k) => est.horas?.[`/lec/img/${caso}/${n}/${k}.jpg`] || [];
        const host = new URL(S).host;
        // (desde el último 429 hasta el pedido; sin ese 429 —la dirección se pidió una sola vez, sin espera ni corte— no hay de dónde medir)
        const gap = (a, b) => (b == null ? 'nunca' : a == null ? 'sin un segundo 429 del que medir (la dirección se pidió una sola vez: sin espera ni corte)' : b - a >= 900 ? '0,9 s o más después del último 429' : `${b - a} ms después del último 429`);

        // El campo de Ajustes: la espera ante un "esperá" sin decir cuánto, con la normalización de la extensión (0 a 600)
        const ajuste = (v) => en(`(() => { const e = document.querySelector('#ajEspera429'); if (!e) return '(no está el campo)';
          if (${JSON.stringify(v)} === 'defecto') document.querySelector('#ajRitmoDefecto').click(); else { e.value = ${JSON.stringify(v)}; e.dispatchEvent(new Event('change')); }
          return 'ok'; })()`);
        const campo = () => en(`(document.querySelector('#ajEspera429') || {}).value ?? '(no está el campo)'`);
        const guardado = () => { const r = api.config().ritmo; return r ? `${r.espera429}; los otros cuatro: ${r.pausa} ${r.descansoCada} ${r.descansoSeg} ${r.concurrencia}` : '(sin ritmo)'; };
        const enAjustes = [`al abrir: ${await campo()}`];
        for (const [v, que] of [['900', '900'], ['7', '7'], ['', 'vacío'], ['defecto', '"Volver al de siempre"']]) {
          const vez = await ajuste(v);
          if (vez === 'ok') { await hasta(`document.querySelector('#ajRitmoMsg').textContent !== ''`, 'el ritmo guardado'); await new Promise(r => setTimeout(r, 100)); }
          enAjustes.push(`${que} → ${vez === 'ok' ? `${await campo()} (guardado: ${guardado()})` : vez}`);
          await en(`(document.querySelector('#ajRitmoMsg') || {}).textContent = ''`);
        }
        eq('(0.12.4) Ajustes, "Si el sitio dice «esperá» sin decir cuánto": de 0 a 600 s con la normalización de la extensión (900 → 600, vacío → 60), guardado con los otros cuatro del ritmo, y "Volver al de siempre" lo deja en 60',
          enAjustes.join(' · '),
          'al abrir: 60 · 900 → 600 (guardado: 600; los otros cuatro: 1.5 0 30 6) · 7 → 7 (guardado: 7; los otros cuatro: 1.5 0 30 6) · vacío → 60 (guardado: 60; los otros cuatro: 1.5 0 30 6) · "Volver al de siempre" → 60 (guardado: 60; los otros cuatro: 1.5 0 30 6)');

        // De acá en adelante, 1 s de espera ante un 429 sin cabecera (si no, cada una sería un minuto)
        api.guardarConfig({ ritmo: { espera429: 1 } });
        if (api.olvidarFreno) api.olvidarFreno();
        api.olvidarEsperas();

        // El corte: la 1.ª dirección del sitio responde 429 sin cabecera dos veces (espera 1 s, y al segundo se da por
        // vencida); las otras de ese sitio no se piden y vuelven en su lugar; la de otro sitio, en el medio, sí
        const c1 = await api.traer([img(S, 'pide', 5, 3), img(S, 'pide', 5, 4), img(T, 'uno', 5, 1), img(S, 'pide', 5, 5)], S + '/lec/pide/5');
        eq('pagina:traer corta al primer 429 vencido de un sitio (el segundo sin cabecera): las demás de ese sitio no se piden y vuelven en su lugar y en su orden, con "no se pidió: el sitio pidió esperar" y esperar',
          `${como([c1[0], c1[1], c1[3]])} · pedidos al sitio: la 3 ${al(L, 'pide', 5, 3)}, la 4 ${al(L, 'pide', 5, 4)}, la 5 ${al(L, 'pide', 5, 5)}`,
          '1 HTTP 429: el sitio volvió a pedir esperar, sin decir cuánto (esperar 429) | 2 no pedida (esperar) | 3 no pedida (esperar) · pedidos al sitio: la 3 2, la 4 0, la 5 0');
        eq('  las de otro sitio siguen: en el 3.er lugar, la del otro sitio se pide y sale, y la del sitio cortado que viene después no se pide',
          `${como(c1).split(' | ').slice(2).join(' | ')} · pedidos: al otro sitio ${al(LT, 'uno', 5, 1)}, a la que viene después ${al(L, 'pide', 5, 5)}`,
          '3 jpg | 4 no pedida (esperar) · pedidos: al otro sitio 1, a la que viene después 0');

        // Un 503 que agota sus esperas no corta: la siguiente del mismo sitio se pide
        const c2 = await api.traer([img(S, 'agota', 5, 3), img(S, 'agota', 5, 4)], S + '/lec/agota/5');
        eq('  un 503 que agota sus esperas no corta: se pide 6 veces (el primer pedido, sus 3 esperas y 2 reintentos, como el armador) y la siguiente del mismo sitio se pide y sale',
          `${como(c2)} · pedidos: la 3 ${al(L, 'agota', 5, 3)}, la 4 ${al(L, 'agota', 5, 4)}`,
          '1 HTTP 503 (esperar 503) | 2 jpg · pedidos: la 3 6, la 4 1');
        const c3 = await api.traer([img(S, 'corto', 5, 15)], S + '/lec/corto/5');
        eq('  las que quedaron en falla por un 429 o un 503 llevan esperar: true y su status (no se sabe si existen); un 404, no',
          `429: ${!!c1[0].esperar} ${c1[0].status} · 503: ${!!c2[0].esperar} ${c2[0].status} · 404: ${!!c3[0].esperar} ${c3[0].status}`,
          '429: true 429 · 503: true 503 · 404: false undefined');
        if (api.olvidarFreno) api.olvidarFreno();

        // El freno pasa de un pedido al siguiente: el 1.º se da por vencido con un 429 sin cabecera (el freno: 1 s desde
        // el segundo 429); el 2.º, otra dirección del mismo sitio, no la pide antes
        const d1 = await api.traer([img(S, 'pide', 6, 3)], S + '/lec/pide/6');
        const vigente = api.frenoVigente ? api.frenoVigente()[host] || 0 : 0;
        const d2 = await api.traer([img(S, 'uno', 6, 1)], S + '/lec/uno/6');
        eq('  el freno pasa de un pedido al siguiente (vive en el proceso principal): el 2.º pedido, del mismo sitio, sale 0,9 s o más después del último 429 del 1.º',
          `el 1.º: ${como(d1)} · el freno quedó puesto: ${vigente > 0 ? 'sí' : 'no'} · el 2.º: ${como(d2)}, pedido ${gap(horas(L, 'pide', 6, 3)[1], horas(L, 'uno', 6, 1)[0])}`,
          'el 1.º: 1 HTTP 429: el sitio volvió a pedir esperar, sin decir cuánto (esperar 429) · el freno quedó puesto: sí · el 2.º: 1 jpg, pedido 0,9 s o más después del último 429');
        if (api.olvidarFreno) api.olvidarFreno();

        // El freno llega al armado: una verificación deja el freno puesto y el armado de un capítulo de ese sitio (ya
        // revisado: no abre la página) no pide su primera página antes de que se vaya
        const yaRevisado = (caso, n, ks, serie) => ({ url: `${S}/lec/${caso}/${n}`, texto: `Capítulo ${n}`, numero: n, paginas: ks.map(k => img(S, caso, n, k)),
          info: { titulo: `${serie} Capítulo ${n}`, capitulo: { serie, numero: n }, clave: `${S}/lec/${caso}/${n}`, nombre: `${serie} ${n}`, total: 0 } });
        await api.traer([img(S, 'pide', 7, 3)], S + '/lec/pide/7');
        series.add('LecFreno');
        api.encolar([yaRevisado('uno', 7, [1, 2, 3], 'LecFreno')], opc('LecFreno'));
        const e1 = sinSitio(estados(await api.colaVacia())); api.limpiar();
        eq('  el freno llega al armado (por el pedido): después de una verificación cortada, el armado de un capítulo de ese sitio pide su primera página 0,9 s o más después del último 429',
          `${e1} · la 1.ª página, pedida ${gap(horas(L, 'pide', 7, 3)[1], ((x) => (Number.isFinite(x) ? x : null))(Math.min(...[1, 2, 3].map(k => horas(L, 'uno', 7, k)[0] ?? Infinity))))}`,
          'LecFreno/LecFreno 0007: listo (3 páginas) · la 1.ª página, pedida 0,9 s o más después del último 429');
        if (api.olvidarFreno) api.olvidarFreno();
        api.olvidarEsperas();

        // Y vuelve: el armado de un capítulo cuyas páginas responden 429 sin cabecera se corta (soloEntero) y el freno que
        // puso queda en el proceso principal: la verificación siguiente de ese sitio no pide antes de que se vaya
        series.add('LecFrena');
        api.encolar([yaRevisado('pide', 8, [3, 4, 5], 'LecFrena')], opc('LecFrena'));
        const e2 = sinSitio(estados(await api.colaVacia())); api.limpiar();
        const vuelto = api.frenoVigente ? api.frenoVigente()[host] || 0 : 0;
        const ultimo = Math.max(...[3, 4, 5].flatMap(k => horas(L, 'pide', 8, k)));
        const e3 = await api.traer([img(S, 'uno', 8, 1)], S + '/lec/uno/8');
        eq('  y vuelve: el armado que se corta por dos 429 sin cabecera devuelve el freno que puso, el proceso principal lo anota, y la verificación siguiente de ese sitio pide 0,9 s o más después del último 429 del armado',
          `${e2.replace(/ con S[^\s)]+/, ' con …')} · el freno quedó puesto: ${vuelto > 0 ? 'sí' : 'no'} · la verificación: ${como(e3)}, pedida ${gap(ultimo, horas(L, 'uno', 8, 1)[0])}`,
          'LecFrena/LecFrena 0008: incompleto (no guardé nada, para no dejarlo a medias · el sitio pidió esperar (HTTP 429) con …) · el freno quedó puesto: sí · la verificación: 1 jpg, pedida 0,9 s o más después del último 429');
        if (api.olvidarFreno) api.olvidarFreno();
        api.olvidarEsperas();

        // El panel de "Revisar páginas": el lector dice 8, se ven 2, y las que faltan no se pudieron probar (429)
        await en(`document.querySelector('#url').value = ${JSON.stringify(S + '/lec/pide/9')}; document.querySelector('#analizar').click()`);
        await hasta(`!document.querySelector('#capitulo').hidden && /Pide/.test(document.querySelector('#capNombre').textContent)`, 'el lector que pide esperar, como capítulo');
        await en(`document.querySelector('#capRevisar').click()`);
        await hasta(`document.querySelectorAll('#revLista .pag').length === 2 && document.querySelector('#revision') && !document.querySelector('#revision').hidden`, 'las 2 páginas para revisar', 90000);
        eq('  "Revisar páginas" en un lector que dice 8 y muestra 2, con las que faltan sin poder probarse (429): lo dice, en el mismo lugar que el hueco',
          await en(`document.querySelector('#revCuenta').textContent`),
          '2 de 2 imágenes · el lector dice 8 y encontré 2 · no pude probar las que faltan: el sitio pidió esperar (no quiere decir que no existan)');
        await en(`document.querySelector('#revCerrar').click()`);
        await hasta(`document.querySelector('#revision').hidden`, 'la revisión cerrada');
        if (api.olvidarFreno) api.olvidarFreno();
        api.olvidarEsperas();

        // En la cola, ese capítulo es una espera y no un intento corto: no se guarda con las 2 y el sitio queda frenado
        // lo que dice el ritmo de Ajustes (1 s acá)
        // (se corta antes de armar el nombre, como los otros cortes de antes de bajar: en la cola se ve el texto del link)
        const f1 = await bajar1(lec('pide', 10), 'LecPide');
        const frenado = api.esperaDe(S);
        eq('  en la cola, un capítulo así es una espera: no se guarda nada (no es un intento corto) y el sitio queda frenado lo que dice el ritmo de Ajustes',
          `${f1} · en la carpeta: ${ls('LecPide')} · el sitio, frenado: ${frenado > 0 && frenado <= 1000 ? 'hasta 1 s (el ritmo de Ajustes)' : frenado + ' ms'}`,
          'Capítulo 10: incompleto (no guardé nada, para no dejarlo a medias · el lector dice 8 y encontré 2: no pude probar las que faltan, el sitio pidió esperar) · en la carpeta: (no existe) · el sitio, frenado: hasta 1 s (el ritmo de Ajustes)');

        api.guardarConfig({ ritmo: ritmoDeAntes || null });
        if (api.olvidarFreno) api.olvidarFreno();
        api.olvidarEsperas();
      }

      // (estas series no quedan para las pruebas que siguen)
      for (const s of series) { api.quitarDelRegistro(s.toLowerCase()); fs.rmSync(path.join(tmp, s), { recursive: true, force: true }); }
      // (la interfaz queda como estaba: la página analizada y la serie de antes; la sección de la galería, que sigue, parte de ahí)
      await en(`(() => { const s = document.querySelector('#serie'); s.value = ${JSON.stringify(serieAntes)}; s.dispatchEvent(new Event('input')); })()`);
      api.guardarConfig({ recientes: recientesAntes });
      if (urlAntes) {
        await en(`document.querySelector('#url').value = ${JSON.stringify(urlAntes)}; document.querySelector('#analizar').click()`);
        await hasta(`!/Analizando/.test(document.querySelector('#estado').textContent)`, 'la página de antes, analizada de nuevo', 60000);
      }
    }

    // ── (0.11.0) La galería del sitio ──
    // "Ver todo el sitio": todos los títulos del listado de un sitio, con su tapa. Cada prueba usa su
    // propio sitio (iniciar({ galeria: true })), porque la galería se guarda por sitio.
    console.log('\n── La galería del sitio');
    const sitiosG = [];
    const sitioG = async () => { const s = await iniciar({ galeria: true }); sitiosG.push(s); return s; };
    const galEn = (r) => (r.galeria ? `${r.galeria.estado}${r.galeria.motivo ? ' (' + r.galeria.motivo + ')' : ''} · ${r.galeria.paginas} pág. · ${r.galeria.titulos.length}: ${r.galeria.titulos.map(t => t.nombre).join(', ')}`
      : r.sinListado ? `sin listado (${r.paginasAbiertas} páginas abiertas)` : r.cancelada ? 'cancelada' : '?');
    const sinFecha = (t) => String(t).replace(/\d{2}\/\d{2}\/\d{4},? \d{2}:\d{2}/g, 'FECHA');
    const tarjetas = () => en(`[...document.querySelectorAll('#galLista .gal-tarjeta .gal-nombre')].map(e => e.textContent).join(', ')`);
    const marcasG = () => en(`[...document.querySelectorAll('#galLista .gal-tarjeta')].filter(t => t.querySelector('.gal-marca')).map(t => t.querySelector('.gal-nombre').textContent + ' ' + t.querySelector('.gal-marca').textContent).join(' | ')`);
    const galAviso = async () => sinFecha(await en(`document.querySelector('#galEstado').textContent`));
    const verTodo = (url) => en(`document.querySelector('#url').value = ${JSON.stringify(url)}; document.querySelector('#verTodo').click(); true`);
    const galQuieta = (que) => hasta(`!document.querySelector('#galeria').hidden && document.querySelector('#galCancelar').hidden && /^(Es del|⚠️ Quedó|Esta es|Ya había)/.test(document.querySelector('#galEstado').textContent)`, que, 120000);
    const tocarTarjeta = (nombre, que = '') => en(`[...document.querySelectorAll('#galLista .gal-tarjeta')].find(t => t.querySelector('.gal-nombre').textContent === ${JSON.stringify(nombre)})${que}.click(); true`);
    // Pone el buscador y los filtros de la galería, y devuelve lo que queda a la vista y la cuenta
    const filtrarGal = (f = {}) => en(`(() => { const pon = (id, v, ev) => { const e = document.getElementById(id); if (e.type === 'checkbox') e.checked = v; else e.value = v; e.dispatchEvent(new Event(ev)); };
      pon('galBuscar', ${JSON.stringify(f.q || '')}, 'input'); pon('galTengo', ${JSON.stringify(f.tengo || '')}, 'change'); pon('galTapa', ${JSON.stringify(f.tapa || '')}, 'change');
      pon('galTipo', ${JSON.stringify(f.tipo || '')}, 'change'); pon('galIdioma', ${JSON.stringify(f.idioma || '')}, 'change'); pon('galDesaparecidas', ${!!f.idas}, 'change');
      return ([...document.querySelectorAll('#galLista .gal-tarjeta .gal-nombre')].map(e => e.textContent).join(', ') || '(ninguno)') + (document.querySelector('#galCuenta').textContent ? ' · ' + document.querySelector('#galCuenta').textContent : ''); })()`);

    // Un listado de 3 páginas con "Siguiente", desde la interfaz
    const g1 = await sitioG();
    // (el encabezado, agrandado a propósito: la grilla queda a más de 400 px del borde de arriba, como
    // con un panel abierto. Ahí se ve si las tapas se piden por el lugar de su tarjeta: con la imagen
    // sin cargar oculta con display: none, su posición daba cero y no se pedía ninguna)
    await en(`document.querySelector('header').style.paddingBottom = '330px'; true`);
    // (la serie que una sección anterior dejó escrita a mano se saca, y al final se repone: al entrar
    // a un título, la escrita a mano no se pisa, y acá hay que ver la que pone el programa)
    const escribirSerie = (v) => en(`(() => { const s = document.querySelector('#serie'); s.value = ${JSON.stringify(v)}; s.dispatchEvent(new Event('input')); return true; })()`);
    const serieDeAntes = await en(`document.querySelector('#serie').value`);
    await escribirSerie('');
    await verTodo(g1.url + '/sig/');
    await galQuieta('la galería del listado de 3 páginas');
    eq('"Ver todo el sitio" en un listado de 3 páginas con "Siguiente": junta los títulos de las tres, en orden y sin repetir',
      `${await tarjetas()} · pidió: ${g1.pedidos.listados.join(', ')}`, 'Abeja, Barco, Cometa, Dragón, Espada, Faro, Gato, Halcón, Isla, Jardín · pidió: sig 1, sig 2, sig 3');
    eq('  se ve la galería y no los niveles (ni la ruta, ni pestañas, ni lista, ni herramientas), y dice de cuándo es y que está completa',
      sinFecha(await en(`(() => { const v = (id) => getComputedStyle(document.getElementById(id)).display !== 'none'; return [v('galeria') ? 'galería' : 'sin galería', v('tabs') || v('lista') || v('herramientas') || v('estado') || v('ruta') ? 'niveles' : 'sin niveles',
        document.querySelector('#galTitulo').textContent.replace(/:\\d+$/, ''), document.querySelector('#galDatos').textContent, document.querySelector('#galEstado').textContent].join(' · '); })()`)),
      'galería · sin niveles · Galería de 127.0.0.1 · 10 títulos · 3 páginas · del FECHA · Es del FECHA: 10 títulos en 3 páginas. Se refresca cuando tocás Refrescar, no sola.');
    await hasta(`document.querySelectorAll('#galLista .gal-tapa img[src^="data:"]').length === 10`, 'las 10 tapas de la galería');
    const refG = (s, t) => [...new Set(s.pedidos.referers[`/t/${t}.png`] || [])].map(r => r.replace(s.url, '')).join(' y ') + ` (${(s.pedidos.referers[`/t/${t}.png`] || []).length})`;
    eq('  cada título trae su tapa, y el programa la pide con el Referer de la página del listado donde la vio (la página y el programa: 2 pedidos de cada una); también con la grilla lejos del borde de arriba',
      `abeja: ${refG(g1, 'abeja')} · espada: ${refG(g1, 'espada')} · isla: ${refG(g1, 'isla')} · rechazadas por no traer Referer: ${g1.pedidos.sinReferer} · la grilla, ${await en(`document.querySelector('#galLista').getBoundingClientRect().top > 400 ? 'a más de 400 px del borde' : 'a ' + Math.round(document.querySelector('#galLista').getBoundingClientRect().top) + ' px'`)}`,
      'abeja: /sig/ (2) · espada: /sig/?p=2 (2) · isla: /sig/?p=3 (2) · rechazadas por no traer Referer: 0 · la grilla, a más de 400 px del borde');
    await en(`document.querySelector('header').style.paddingBottom = ''; true`);
    eq('  cada tarjeta dice el tipo y el idioma que dice el sitio, y con eso se arman esos dos filtros', await en(`[...document.querySelectorAll('#galLista .gal-tarjeta')].slice(0, 3).map(t => t.querySelector('.gal-nombre').textContent + ': ' + (t.querySelector('.gal-detalle')?.textContent || 'nada')).join(' | ') + ' · ' +
      ['galTipo', 'galIdioma'].map(id => (document.getElementById(id).hidden ? 'oculto' : [...document.getElementById(id).options].map(o => o.textContent).join('/'))).join(' · ')`),
      'Abeja: Manga Español | Barco: Manhwa Inglés | Cometa: nada · Tipo: todos/Manga/Manhwa · Idioma: todos/Español/Inglés');

    await capturar('galeria');

    // Queda guardada: volver no recorre nada
    const pedidosG1 = g1.pedidos.listados.length;
    await en(`document.querySelector('#galCerrar').click()`);
    eq('  "Cerrar" vuelve a la exploración de siempre', await en(`document.querySelector('#galeria').hidden && !document.body.classList.contains('en-galeria')`), true);
    await verTodo(g1.url + '/sig/barco/');
    await galQuieta('la galería guardada');
    eq('volver a "Ver todo el sitio" con otra dirección del mismo sitio: muestra la galería guardada, con su fecha, sin pedirle nada al sitio',
      `${await galAviso()} · ${await tarjetas()} · pedidos nuevos: ${g1.pedidos.listados.length - pedidosG1 + (g1.pedidos.series || []).length}`,
      'Esta es la galería guardada de este sitio. Es del FECHA: 10 títulos en 3 páginas. Se refresca cuando tocás Refrescar, no sola. · Abeja, Barco, Cometa, Dragón, Espada, Faro, Gato, Halcón, Isla, Jardín · pedidos nuevos: 0');

    // Tocar una tapa: sus capítulos, con la exploración de siempre
    await tocarTarjeta('Abeja');
    await hasta(`document.querySelector('#galeria').hidden && document.querySelectorAll('#lista .fila').length === 2`, 'los capítulos de Abeja');
    eq('tocar una tapa abre sus capítulos con la exploración de siempre, con su nombre como serie, y deja el botón para volver',
      `${await titulos()} · serie: ${await en(`document.querySelector('#serie').value`)} · ${await en(`document.querySelector('#volverGaleria').hidden ? 'sin botón' : document.querySelector('#volverGaleria').textContent.replace(/:\\d+$/, '')`)}`,
      'Capítulo 1, Capítulo 2 · serie: Abeja · ‹ Volver a la galería de 127.0.0.1');
    // (0.11.2) Desde la galería, el título que se toca manda: su nombre va siempre a "Serie". Lo que
    // estaba escrito a mano no se pierde: queda en un chip al lado, y con un clic vuelve.
    const serieYChip = () => en(`(() => { const s = document.querySelector('#serie'), c = document.querySelector('#serieEscrita');
      return 'serie: ' + s.value + (s.classList.contains('auto') ? ' (puesta sola)' : s.value ? ' (a mano)' : '') + ' · ' + (c.hidden ? 'sin chip' : 'chip «' + c.textContent + '»'); })()`);
    // (se espera a que termine de analizar y a que la dirección sea la de ese título: la lista de antes también tenía dos renglones)
    const abiertoG = (slug) => hasta(`document.querySelector('#galeria').hidden && !document.querySelector('#analizar').disabled && new URL(document.querySelector('#url').value).pathname === '/sig/${slug}/' && document.querySelectorAll('#lista .fila').length === 2`, 'los capítulos de ' + slug);
    const volverG = async (que = 'de vuelta en la galería') => { await en(`document.querySelector('#volverGaleria').click()`); await galQuieta(que); };
    eq('  sin nada escrito a mano, el chip de lo escrito no aparece', await serieYChip(), 'serie: Abeja (puesta sola) · sin chip');
    await volverG();
    eq('  y "Volver a la galería" la trae de nuevo, sin recorrer nada', `${await tarjetas()} · pedidos nuevos: ${g1.pedidos.listados.length - pedidosG1}`, 'Abeja, Barco, Cometa, Dragón, Espada, Faro, Gato, Halcón, Isla, Jardín · pedidos nuevos: 0');
    await escribirSerie('A mano');
    await tocarTarjeta('Barco');
    await abiertoG('barco');
    eq('con un nombre escrito a mano, tocar otra tapa pone en "Serie" el nombre de ese título (es el que vale) y deja lo escrito en un chip',
      `${await titulos()} · ${await serieYChip()}`, 'Capítulo 1, Capítulo 2 · serie: Barco (puesta sola) · chip «escrito: A mano»');
    await en(`document.querySelector('#serieEscrita').click()`);
    eq('  un clic en el chip vuelve a poner lo escrito a mano, y el chip se va', await serieYChip(), 'serie: A mano (a mano) · sin chip');
    await volverG();
    await tocarTarjeta('Cometa');
    await abiertoG('cometa');
    const conChip = await serieYChip();
    await volverG();
    await tocarTarjeta('Dragón');
    await abiertoG('dragon');
    eq('  vale cada vez que se toca una tapa, y lo escrito no se pierde aunque se toquen más (el chip sigue ahí hasta que se usa)', `${conChip} → ${await serieYChip()}`,
      'serie: Cometa (puesta sola) · chip «escrito: A mano» → serie: Dragón (puesta sola) · chip «escrito: A mano»');
    // Desde la exploración por nivel, la regla de siempre: entrar a un título de una lista no pisa lo escrito a mano
    await en(`document.querySelector('#serieEscrita').click()`);
    await en(`ir(${JSON.stringify(g1.url + '/sig/')}, 0); true`);
    await hasta(`!document.querySelector('#analizar').disabled && new URL(document.querySelector('#url').value).pathname === '/sig/' && document.querySelectorAll('#lista .fila').length >= 4`, 'el listado, con la exploración por nivel');
    await en(`[...document.querySelectorAll('#lista .fila')].find(f => f.querySelector('.txt').firstChild.textContent === 'Cometa').click(); true`);
    await abiertoG('cometa');
    eq('desde la exploración por nivel la regla de siempre no cambia: entrar a un título de una lista no pisa la serie escrita a mano, y no hay chip',
      `${await titulos()} · ${await serieYChip()}`, 'Capítulo 1, Capítulo 2 · serie: A mano (a mano) · sin chip');
    await escribirSerie('');
    await volverG('de vuelta en la galería, otra vez');

    // Marcar series, buscar lo nuevo de todas y encolarlo
    await en(`(() => { for (const n of ['Abeja', 'Barco']) [...document.querySelectorAll('#galLista .gal-tarjeta')].find(t => t.querySelector('.gal-nombre').textContent === n).querySelector('input').click(); })()`);
    await hasta(`document.querySelector('#galMarcadasCuenta').textContent === '2 series marcadas'`, 'las dos series marcadas');
    await en(`document.querySelector('#galBuscarNuevo').click()`);
    await hasta(`/^(Hay|No hay|⚠️)/.test(document.querySelector('#galNuevoMsg').textContent)`, 'lo nuevo de las marcadas', 60000);
    eq('marcar dos series y "Buscar lo nuevo": abre la página de cada una y dice qué capítulos hay que no tenés',
      `${await en(`document.querySelector('#galNuevoMsg').textContent`)} · ${await marcasG()} · ${await en(`document.querySelector('#galEncolar').hidden ? 'sin botón' : document.querySelector('#galEncolar').textContent`)} · abrió: ${(g1.pedidos.series || []).slice(-2).join(', ')}`,
      'Hay 4 capítulos nuevos en 2 series. · Abeja 2 nuevos: 1–2 | Barco 2 nuevos: 1–2 · Encolar lo nuevo (4 capítulos) · abrió: /sig/abeja/, /sig/barco/');
    await en(`document.querySelector('#galEncolar').click()`);
    await hasta(`/a la cola/.test(document.querySelector('#galNuevoMsg').textContent)`, 'lo nuevo en la cola');
    const msgEncolado = await en(`document.querySelector('#galNuevoMsg').textContent`);
    const colaG = estados(await api.colaVacia(180000));
    eq('  "Encolar lo nuevo" pone en la cola lo de todas las marcadas, cada una con su serie, y la cola de siempre lo baja',
      `${msgEncolado} · ${colaG} · ${ls('Abeja')} · ${ls('Barco')}`,
      '4 capítulos agregados a la cola, de 2 series. · Abeja/Abeja 0001: listo (6 páginas) ; Abeja/Abeja 0002: listo (6 páginas) ; Barco/Barco 0001: listo (6 páginas) ; Barco/Barco 0002: listo (6 páginas) · Abeja 0001.pdf | Abeja 0002.pdf · Barco 0001.pdf | Barco 0002.pdf');
    api.limpiar();
    await hasta(`document.querySelectorAll('#galLista .gal-marca.tengo').length === 2`, 'las marcas de lo que se bajó');
    eq('  lo que ya está bajado aparece marcado en la galería', await marcasG(), 'Abeja ✔ 2 bajados | Barco ✔ 2 bajados');
    eq('  el filtro "Lo que me falta" lo saca, y "Lo que ya tengo" deja solo eso', `${await filtrarGal({ tengo: 'falta' })} / ${await filtrarGal({ tengo: 'tengo' })}`,
      'Cometa, Dragón, Espada, Faro, Gato, Halcón, Isla, Jardín · 8 de 10 / Abeja, Barco · 2 de 10');
    await filtrarGal();
    // Pegar otra vez una dirección del sitio no pisa la galería guardada (ni sus marcas)
    eq('una dirección que lleva a un sitio del que ya hay galería: no la pisa (quedan sus series marcadas)',
      await (async () => { const r = await api.galerias.recorrer({ url: g1.url + '/sig/gato/1/' }); return `${r.yaEstaba ? 'ya estaba' : 'nueva'} · ${r.galeria.titulos.length} · marcadas: ${r.galeria.titulos.filter(t => t.marcada).map(t => t.nombre).join(', ')}`; })(),
      'ya estaba · 10 · marcadas: Abeja, Barco');

    // (0.11.2) "Mostrar más" agrega las tarjetas que siguen al final: las que ya estaban no se tocan.
    // (acá la tanda se achica a 4 para verlo con 10 títulos; de fábrica es de 600, y con 6.000 a la
    // vista lo mide tests/galeria-grande.js)
    const antesDeMas = await en(`(() => { galTanda = 4; dibujarGaleria(); window.__antes = [...document.querySelectorAll('#galLista .gal-tarjeta')];
      return window.__antes.length + ' tarjetas · ' + document.querySelector('#galLista .gal-mas').textContent + ' · ' + document.querySelector('#galCuenta').textContent; })()`);
    const despuesDeMas = await en(`(() => { document.querySelector('#galLista .gal-mas').click(); const ahora = [...document.querySelectorAll('#galLista .gal-tarjeta')], antes = window.__antes;
      return ahora.length + ' tarjetas · ' + (antes.every((n, i) => n === ahora[i]) ? 'las 4 que estaban son los mismos nodos' : 'las que estaban se volvieron a dibujar') + ' · ' + (document.querySelector('#galLista .gal-mas') ? 'sigue el botón' : 'sin botón') +
        ' · ' + ahora.map(t => t.querySelector('.gal-nombre').textContent).join(', ') + ' · con su tapa: ' + ahora.filter(t => t.querySelector('.gal-tapa img').getAttribute('src')).length; })()`);
    eq('"Mostrar más" agrega las tarjetas que siguen al final y no toca las que ya estaban (son los mismos nodos antes y después)', `${antesDeMas} → ${despuesDeMas}`,
      '4 tarjetas · Mostrar 6 más (quedan 6 sin mostrar) · a la vista, los primeros 4 → 10 tarjetas · las 4 que estaban son los mismos nodos · sin botón · Abeja, Barco, Cometa, Dragón, Espada, Faro, Gato, Halcón, Isla, Jardín · con su tapa: 10');
    // Marcar tampoco vuelve a dibujar la galería: cambia la casilla de esas tarjetas y la cuenta de las marcadas
    const tildadas = () => en(`[...document.querySelectorAll('#galLista .gal-tarjeta')].filter(t => t.querySelector('input').checked).map(t => t.querySelector('.gal-nombre').textContent).join(', ') || 'ninguna'`);
    const cuentaDeMarcadas = (re, que) => hasta(`${re}.test(document.querySelector('#galMarcadasCuenta').textContent) && document.querySelector('#galMarcadasCuenta').textContent`, que);
    await en(`window.__antes = [...document.querySelectorAll('#galLista .gal-tarjeta')]; document.querySelector('#galMarcarVisibles').click(); true`);
    const pasosDeMarcar = [`${await cuentaDeMarcadas('/^10 series/', 'las diez marcadas')}: ${(await tildadas()).split(', ').length} tildadas`];
    await tocarTarjeta('Cometa', `.querySelector('input')`);
    pasosDeMarcar.push(`${await cuentaDeMarcadas('/^9 series/', 'nueve marcadas')}: sin tildar, ${await en(`[...document.querySelectorAll('#galLista .gal-tarjeta')].filter(t => !t.querySelector('input').checked).map(t => t.querySelector('.gal-nombre').textContent).join(', ')`)}`);
    await en(`document.querySelector('#galDesmarcar').click()`);
    await cuentaDeMarcadas('/^Marcá series/', 'ninguna marcada');
    pasosDeMarcar.push(`"Desmarcar todas": ${await tildadas()} tildada, y el botón ${await en(`document.querySelector('#galDesmarcar').hidden ? 'se va' : 'sigue'`)}`);
    eq('marcar y desmarcar (las que se ven, una casilla, todas) cambia las casillas y la cuenta sin volver a dibujar la galería: las tarjetas son los mismos nodos',
      `${pasosDeMarcar.join(' → ')} · ${await en(`(() => { const ahora = [...document.querySelectorAll('#galLista .gal-tarjeta')], antes = window.__antes; window.__antes = null; return antes.length === ahora.length && antes.every((n, i) => n === ahora[i]) ? 'los mismos nodos' : 'se volvió a dibujar'; })()`)} · en el programa: ${api.galerias.de(g1.url).titulos.filter(t => t.marcada).length} marcadas`,
      '10 series marcadas: 10 tildadas → 9 series marcadas: sin tildar, Cometa → "Desmarcar todas": ninguna tildada, y el botón se va · los mismos nodos · en el programa: 0 marcadas');

    // Una sola página, una tapa que no carga, y los filtros (por separado y combinados)
    const g2 = await sitioG();
    api.encolar([{ url: `${g2.url}/una/nogal/1/`, texto: 'Capítulo 1', numero: 1 }], { carpeta: tmp, serie: 'Nogal', formatos: soloPdf });
    await api.colaVacia();
    api.limpiar();
    await verTodo(g2.url + '/una/');
    await galQuieta('la galería de una sola página');
    eq('un listado de una sola página: termina, completa', `${await galAviso()} · ${await tarjetas()} · pidió: ${g2.pedidos.listados.join(', ')}`,
      'Es del FECHA: 5 títulos en 1 página. Se refresca cuando tocás Refrescar, no sola. · Mate, Nogal, Olmo, Pino, Roble · pidió: una 1');
    await hasta(`document.querySelectorAll('#galLista .gal-tapa img[src^="data:"]').length === 4`, 'las 4 tapas que existen');
    eq('  una tapa que no carga: queda el recuadro con la inicial, sin inventar ninguna (las otras, con la suya)',
      await en(`[...document.querySelectorAll('#galLista .gal-tarjeta')].map(t => t.querySelector('.gal-nombre').textContent + ':' + (t.querySelector('.gal-tapa img').getAttribute('src') ? 'tapa' : 'inicial ' + t.querySelector('.gal-inicial').textContent)).join(' ')`),
      'Mate:tapa Nogal:tapa Olmo:tapa Pino:tapa Roble:inicial R');
    // Un título deja de aparecer en el sitio: al refrescar queda marcado, no se borra
    g2.ocultos.add('Olmo');
    await en(`document.querySelector('#galRefrescar').click()`);
    await hasta(`document.querySelectorAll('#galLista .gal-marca.ida').length === 1 && document.querySelector('#galCancelar').hidden`, 'el refresco con un título que ya no está', 60000);
    eq('refrescar cuando un título ya no aparece: queda marcado como desaparecido y no se borra',
      `${await tarjetas()} · ${await marcasG()} · ${await en(`document.querySelector('#galDatos').textContent.replace(/del .*?(?= ·|$)/, 'del FECHA')`)} · pidió: ${g2.pedidos.listados.join(', ')}`,
      'Mate, Nogal, Olmo, Pino, Roble · Nogal ✔ 1 bajado | Olmo desaparecida · 5 títulos · 1 página · del FECHA · 1 desaparecida · pidió: una 1, una 1');
    await hasta(`(document.querySelector('#galTapa').value = 'sin', document.querySelector('#galTapa').dispatchEvent(new Event('change')), document.querySelectorAll('#galLista .gal-tarjeta').length === 1)`, 'la tapa que no cargó, como "sin tapa"');
    eq('buscador y filtros, cada uno por separado: por nombre · lo que ya tengo · lo que me falta · con tapa · sin tapa · tipo · idioma · desaparecidas',
      [await filtrarGal({ q: 'o' }), await filtrarGal({ tengo: 'tengo' }), await filtrarGal({ tengo: 'falta' }), await filtrarGal({ tapa: 'con' }), await filtrarGal({ tapa: 'sin' }),
       await filtrarGal({ tipo: 'Manga' }), await filtrarGal({ idioma: 'Inglés' }), await filtrarGal({ idas: true })].join(' / '),
      'Nogal, Olmo, Pino, Roble · 4 de 5 / Nogal · 1 de 5 / Mate, Olmo, Pino, Roble · 4 de 5 / Mate, Nogal, Olmo, Pino · 4 de 5 / Roble · 1 de 5 / Mate, Pino · 2 de 5 / Nogal, Roble · 2 de 5 / Olmo · 1 de 5');
    eq('  y combinados: me falta + con tapa + Manga · lo mismo + "pi" · me falta + sin tapa · ya tengo + Inglés · ya tengo + desaparecidas',
      [await filtrarGal({ tengo: 'falta', tapa: 'con', tipo: 'Manga' }), await filtrarGal({ tengo: 'falta', tapa: 'con', tipo: 'Manga', q: 'pi' }), await filtrarGal({ tengo: 'falta', tapa: 'sin' }),
       await filtrarGal({ tengo: 'tengo', idioma: 'Inglés' }), await filtrarGal({ tengo: 'tengo', idas: true })].join(' / '),
      'Mate, Pino · 2 de 5 / Pino · 1 de 5 / Roble · 1 de 5 / Nogal · 1 de 5 / (ninguno) · 0 de 5');
    // Los filtros y el tope se acuerdan: quedan en la configuración y siguen puestos al volver
    await filtrarGal({ tengo: 'falta', tapa: 'con' });
    await en(`(() => { const t = document.querySelector('#galTope'); t.value = '7'; t.dispatchEvent(new Event('change')); })()`);
    await dormir(300);
    await en(`document.querySelector('#galCerrar').click()`);
    await verTodo(g2.url + '/una/');
    await galQuieta('la galería, otra vez');
    eq('los filtros y el tope se acuerdan entre visitas: quedan en la configuración y siguen puestos al volver a abrir la galería',
      `${JSON.stringify(api.config().galeria)} · ${await en(`[document.querySelector('#galTengo').value, document.querySelector('#galTapa').value, document.querySelector('#galTope').value].join(' ')`)} · ${await tarjetas()}`,
      '{"tope":7,"filtros":{"tengo":"falta","tapa":"con","tipo":"","idioma":"","desaparecidas":false}} · falta con 7 · Mate, Olmo, Pino');
    await filtrarGal();
    await en(`(() => { const t = document.querySelector('#galTope'); t.value = '60'; t.dispatchEvent(new Event('change')); })()`);
    // …y si el título vuelve a aparecer, se le saca la marca
    g2.ocultos.clear();
    eq('  un título que vuelve a aparecer en un refresco deja de estar desaparecido',
      await (async () => { const r = await api.galerias.recorrer({ url: g2.url + '/una/', modo: 'refrescar' }); return `${r.galeria.titulos.length} · desaparecidas: ${r.galeria.titulos.filter(t => t.desaparecida).length}`; })(), '5 · desaparecidas: 0');

    // Las otras formas de paginar que la exploración ya lee, y la que no
    const g3 = await sitioG();
    eq('un listado con números de página (el número que sigue lleva rel="next"): avanza por las tres', galEn(await api.galerias.recorrer({ url: g3.url + '/num/' })) + ` · pidió: ${g3.pedidos.listados.join(', ')}`,
      'completa · 3 pág. · 10: Koala, Lince, Mono, Nutria, Oso, Pato, Quetzal, Rana, Sapo, Tigre · pidió: num 1, num 2, num 3');
    const g4 = await sitioG();
    eq('un listado con "Cargar más": toca el botón hasta que no quedan (no se queda en los 4 primeros)', galEn(await api.galerias.recorrer({ url: g4.url + '/mas/' })),
      'completa · 1 pág. · 12: Ancla, Brújula, Canoa, Dique, Estela, Fragata, Goleta, Hélice, Islote, Jarcia, Kayak, Lancha');
    const g5 = await sitioG();
    eq('una barra de solo números, sin nada que marque la siguiente: desde la 0.12.5 la galería la sigue (el número que sigue, de la extensión 2.11.11)', galEn(await api.galerias.recorrer({ url: g5.url + '/solo/' })) + ` · pidió: ${g5.pedidos.listados.join(', ')}`,
      'completa · 3 pág. · 8: Uva, Vino, Yerba, Zapallo, Acelga, Batata, Cebolla, Durazno · pidió: solo 1, solo 2, solo 3');
    // (Alfa y Beta, que la comprobación de más abajo espera bajados, los bajó la suite mucho antes. Si
    // esta sección corre sola —node tests/seccion.js— nadie los bajó: los baja ella, y al final los saca.
    // Hasta la 0.11.1 esa comprobación fallaba con la sección sola: 41 de 42)
    const faltabaBajar = !api.revisarTitulos({ nombres: ['Alfa', 'Beta'] }).every(m => m && m.bajados);
    if (faltabaBajar) {
      api.encolar([{ url: `${S}/leer/alfa-1/`, texto: 'Capítulo 1', numero: 1 }], { carpeta: tmp, formatos: soloPdf });
      api.encolar([{ url: `${S}/ver/9000001`, texto: 'Capítulo 1', numero: 1 }], { carpeta: tmp, serie: 'Beta', formatos: soloPdf });
      await api.colaVacia();
      api.limpiar();
    }
    // Uno que carga al bajar, entrando por la portada del sitio (que tiene el link a su listado completo)
    const rDir = await api.galerias.recorrer({ url: S + '/' });
    eq('la portada de un sitio con link a su listado completo: va a ese, que carga al bajar, y no se queda en la primera tanda', galEn(rDir),
      'completa · 1 pág. · 15: Alfa, Beta, Delta, Épsilon, Zeta, Eta, Theta, Iota, Kappa, Lambda, Mu, Nu, Xi, Ómicron, Pi');
    // (lo que la suite ya bajó de Alfa y de Beta, más arriba; y las mismas marcas que da la lista de títulos de siempre)
    const marcaDe = (m) => (m && !m.parecida ? (m.bajados ? `${m.bajados} bajados` : 'en tu colección') : '');
    const deLaGaleria = rDir.galeria.titulos.map(t => [t.nombre, marcaDe(t.tengo)]).filter(([, m]) => m).map(x => x.join(' ')).join(', ');
    const deLaLista = api.revisarTitulos({ nombres: rDir.galeria.titulos.map(t => t.nombre) }).map((m, k) => [rDir.galeria.titulos[k].nombre, marcaDe(m)]).filter(([, m]) => m).map(x => x.join(' ')).join(', ');
    eq('  y trae marcado lo que ya tenés bajado o en tu colección (Alfa y Beta, que ya se bajaron), igual que la lista de títulos de siempre',
      `${/Alfa \d+ bajados/.test(deLaGaleria) && /Beta \d+ bajados/.test(deLaGaleria) ? 'Alfa y Beta marcados' : deLaGaleria || 'ninguno marcado'} · ${deLaGaleria === deLaLista ? 'igual que la lista' : `distinto: ${deLaLista}`}`,
      'Alfa y Beta marcados · igual que la lista');
    api.galerias.olvidar(S);

    // Destacados fijos en todas las páginas, y un listado que da vueltas
    const g6 = await sitioG();
    eq('un listado que repite 3 destacados en todas las páginas: no los duplica y no corta por eso', galEn(await api.galerias.recorrer({ url: g6.url + '/dest/' })) + ` · pidió: ${g6.pedidos.listados.join(', ')}`,
      'completa · 3 pág. · 15: Sol, Luna, Marte, Ámbar, Bronce, Cobre, Diamante, Esmeralda, Fósforo, Granito, Hierro, Iridio, Jade, Kriptón, Litio · pidió: dest 1, dest 2, dest 3');
    const g7 = await sitioG();
    eq('dos páginas seguidas sin ningún título nuevo (un listado que da vueltas): para ahí y lo dice', galEn(await api.galerias.recorrer({ url: g7.url + '/repite/' })) + ` · pidió: ${g7.pedidos.listados.join(', ')}`,
      'completa (paré porque dos páginas seguidas no traían ningún título nuevo) · 3 pág. · 4: Eco, Espejo, Reflejo, Sombra · pidió: repite 1, repite 2, repite 3');

    // Un catálogo que mezcla carpetas en la misma grilla, como los que ponen el tipo en la dirección.
    // La exploración arma una lista por carpeta (y con uno o dos títulos, ninguna): con una sola de
    // esas listas la galería traía una parte chica del catálogo (25-11-2026, zonatmo.org: solo los manhwas)
    const g14 = await sitioG();
    const mixto = await api.galerias.recorrer({ url: g14.url + '/mixto/' });
    eq('un catálogo que mezcla carpetas en una misma grilla (/mixto/manhwa/…, /mixto/manga/…, /mixto/novela/…), con dos destacados arriba en otro bloque: trae todas las tarjetas, en el orden de la página, y nada del bloque de "grupos" del costado',
      `${galEn(mixto)} · tipos: ${[...new Set(mixto.galeria.titulos.map(t => t.tipo))].join(', ')} · pidió: ${g14.pedidos.listados.join(', ')}`,
      'completa · 2 pág. · 14: Zafiro, Yunque, Alba, Fiordo, Brisa, Kiosco, Cima, Glaciar, Duna, Hoz, Eclipse, Istmo, Lumbre, Jungla · tipos: Manhwa, Manga, Novela · pidió: mixto 1, mixto 2');

    // El tope, seguir desde donde quedó y cancelar
    const g8 = await sitioG();
    const tope1 = await api.galerias.recorrer({ url: g8.url + '/largo/', tope: 3 });
    eq('tope alcanzado: queda con lo que juntó, dice que está incompleta y por qué, y se puede seguir',
      `${tope1.galeria.estado} (${tope1.galeria.motivo}) · ${tope1.galeria.titulos.length} títulos · se puede seguir: ${tope1.galeria.sePuedeSeguir} · pidió: ${g8.pedidos.listados.join(', ')}`,
      'incompleta (llegué al tope de 3 páginas por corrida y el listado sigue) · 9 títulos · se puede seguir: true · pidió: largo 1, largo 2, largo 3');
    const tope2 = await api.galerias.recorrer({ url: g8.url + '/largo/', tope: 2, modo: 'seguir' });
    eq('  "Seguir desde donde quedó" continúa en la página siguiente, sin volver a leer las anteriores', `${tope2.galeria.titulos.length} títulos · ${tope2.galeria.paginas} páginas · pidió: ${g8.pedidos.listados.join(', ')}`,
      '15 títulos · 5 páginas · pidió: largo 1, largo 2, largo 3, largo 4, largo 5');
    // Desde la interfaz: mientras recorre se ve el avance (páginas y títulos) y no los niveles; Cancelar corta
    const g9 = await sitioG();
    await en(`document.querySelector('#galCerrar').click()`);
    await verTodo(g9.url + '/largo/');
    // (todo se lee en una sola mirada, cuando van 2 páginas: el recorrido sigue andando)
    const avanceG = await hasta(`(() => { const e = document.querySelector('#galEstado').textContent, n = [...document.querySelectorAll('#galLista .gal-nombre')].map(x => x.textContent);
      if (!/^Recorriendo el listado: 2 páginas, 6 títulos/.test(e) || n.length !== 6) return '';
      const v = (id) => getComputedStyle(document.getElementById(id)).display !== 'none';
      return [e.replace(/ ·.*$|…$/, ''), n.join(', '), v('tabs') || v('lista') || v('herramientas') || v('estado') || v('ruta') ? 'niveles' : 'sin niveles',
        'Cancelar ' + (document.querySelector('#galCancelar').hidden ? 'oculto' : 'a la vista'), 'Analizar ' + (document.querySelector('#analizar').disabled ? 'apagado' : 'prendido')].join(' · '); })()`, 'el avance de la galería: 2 páginas y 6 títulos', 60000);
    eq('mientras recorre se ve el avance (páginas y títulos) y la galería que se va llenando, sin los niveles; con el botón Cancelar', avanceG,
      'Recorriendo el listado: 2 páginas, 6 títulos · Río Azul, Río Blanco, Río Claro, Monte Azul, Monte Blanco, Monte Claro · sin niveles · Cancelar a la vista · Analizar apagado');
    await esperarQue(() => (g9.pedidos.listados || []).length >= 3, 'la tercera página del listado largo', 60000);
    const t9 = Date.now();
    await en(`document.querySelector('#galCancelar').click()`);
    await galQuieta('la galería cancelada');
    const ms9 = Date.now() - t9, pedidas9 = g9.pedidos.listados.length;
    eq('"Cancelar" en el medio: corta enseguida, cierra la página que estaba abierta y deja lo juntado, y dice por qué quedó incompleta',
      `${(await galAviso()).replace(/\(\d+ títulos en \d+ páginas\)/, '(N títulos en M páginas)')} · ${await en(`document.querySelectorAll('#galLista .gal-tarjeta').length >= 6 ? '6 títulos o más' : 'menos de 6'`)} · ${ms9 < 2500 ? 'en menos de 2,5 s' : ms9 + ' ms'} · ventanas abiertas: ${api.ventanasDePaginas().length} · páginas pedidas: ${pedidas9} de 12`,
      '⚠️ Quedó incompleta: la cancelaste. Tiene lo que se juntó hasta ahí (N títulos en M páginas). Con "Seguir desde donde quedó" continúa. · 6 títulos o más · en menos de 2,5 s · ventanas abiertas: 0 · páginas pedidas: 3 de 12');
    // El tope se cambia en la galería, y "Seguir desde donde quedó" lee hasta ese tope
    await en(`(() => { const t = document.querySelector('#galTope'); t.value = '2'; t.dispatchEvent(new Event('change')); document.querySelector('#galSeguir').click(); })()`);
    await hasta(`/llegué al tope/.test(document.querySelector('#galEstado').textContent) && document.querySelector('#galCancelar').hidden`, 'el tope de 2 páginas', 60000);
    eq('  con el tope en 2, "Seguir desde donde quedó" lee dos páginas más y vuelve a decir que quedó incompleta, por el tope',
      `${(await galAviso()).replace(/\(\d+ títulos en \d+ páginas\)/, '(N títulos en M páginas)')} · pidió en esta corrida: ${g9.pedidos.listados.slice(pedidas9).join(', ')} · títulos: ${await en(`document.querySelectorAll('#galLista .gal-tarjeta').length`)}`,
      '⚠️ Quedó incompleta: llegué al tope de 2 páginas por corrida y el listado sigue. Tiene lo que se juntó hasta ahí (N títulos en M páginas). Con "Seguir desde donde quedó" continúa. · pidió en esta corrida: largo 3, largo 4 · títulos: 12');
    await en(`(() => { const t = document.querySelector('#galTope'); t.value = '60'; t.dispatchEvent(new Event('change')); })()`);

    // Un 503 en una página del listado: frena el sitio y se puede retomar
    const g10 = await sitioG();
    const ocupadoG = await api.galerias.recorrer({ url: g10.url + '/ocupado/' });
    const frenoG = api.esperaDe(g10.url);
    eq('un 503 en la página 2 del listado (Retry-After: 2): queda incompleta con el motivo y lo juntado, y el sitio frenado lo que pidió',
      `${ocupadoG.galeria.estado} (${ocupadoG.galeria.motivo}) · ${ocupadoG.galeria.titulos.map(t => t.nombre).join(', ')} · freno ${frenoG > 1000 && frenoG <= 2000 ? 'de entre 1 y 2 s' : frenoG + ' ms'}`,
      'incompleta (el sitio pidió esperar (HTTP 503) en la página 2 del listado) · Nube, Lluvia, Viento · freno de entre 1 y 2 s');
    const retomada = await api.galerias.recorrer({ url: g10.url + '/ocupado/', modo: 'seguir' });
    const h2 = g10.pedidos.horas['ocupado 2'];
    eq('  al retomar espera el freno (la página 2 se vuelve a pedir recién a los 2 s del 503) y termina',
      `${galEn(retomada)} · ${h2.length} pedidos de la página 2 · ${h2[1] - h2[0] >= 1950 ? 'a los 2 s o más' : 'a los ' + (h2[1] - h2[0]) + ' ms'} · pidió: ${g10.pedidos.listados.join(', ')}`,
      'completa · 3 pág. · 8: Nube, Lluvia, Viento, Trueno, Rayo, Niebla, Granizo, Helada · 2 pedidos de la página 2 · a los 2 s o más · pidió: ocupado 1, ocupado 2, ocupado 2, ocupado 3');

    // (0.11.2) En medio de un listado largo, y con el proxy de prueba (tests/proxy.js) contestando el
    // 503 o el 429 de verdad delante del sitio: en la quinta página de un listado de doce. El programa
    // usa el proxy como con MR_PROXY: lo del sitio pasa por él (y la galería queda a nombre del proxy).
    // Lo que el proxy contestó en cada página del listado, en orden: "1 2 3 4 5 (503) 5 6…"
    const porElProxy = (p) => p.pedidos.filter(x => /^\/largo\/(?:\?p=\d+)?$/.test(x.ruta)).map(x => (x.ruta.split('p=')[1] || '1') + (x.codigo === 200 ? '' : ` (${x.codigo})`)).join(' ');
    const g15 = await sitioG();
    const proxy503 = await iniciarProxy({ sitio: g15.url, reglas: [{ codigo: 503, retryAfter: '2', ruta: /^\/largo\/\?p=5$/, solo: 'paginas', veces: 1 }] });
    try {
      await api.usarProxy(proxy503.url);
      await en(`document.querySelector('#galCerrar').click()`);
      await verTodo(g15.url + '/largo/');
      await galQuieta('la galería cortada por el 503 del proxy');
      const freno503 = api.esperaDe(proxy503.url), antesDelCorte = await tarjetas();
      eq('un 503 (Retry-After: 2) en la quinta página de un listado de doce, por el proxy de prueba: la galería corta ahí y dice el motivo, queda con los títulos de las cuatro páginas anteriores, y el sitio frenado lo que pidió',
        `${await galAviso()} · ${antesDelCorte} · freno ${freno503 > 1000 && freno503 <= 2000 ? 'de entre 1 y 2 s' : freno503 + ' ms'} · el proxy contestó: ${porElProxy(proxy503)}`,
        '⚠️ Quedó incompleta: el sitio pidió esperar (HTTP 503) en la página 5 del listado. Tiene lo que se juntó hasta ahí (12 títulos en 4 páginas). Con "Seguir desde donde quedó" continúa. · Río Azul, Río Blanco, Río Claro, Monte Azul, Monte Blanco, Monte Claro, Valle Azul, Valle Blanco, Valle Claro, Lago Azul, Lago Blanco, Lago Claro · freno de entre 1 y 2 s · el proxy contestó: 1 2 3 4 5 (503)');
      await en(`document.querySelector('#galSeguir').click()`);
      await galQuieta('la galería retomada después del 503');
      const todos503 = (await tarjetas()).split(', '), h5 = proxy503.pedidos.filter(x => x.ruta === '/largo/?p=5').map(x => x.hora);
      eq('  al retomar ("Seguir desde donde quedó") espera el freno, vuelve a pedir la quinta y llega al final: no se pierde ni se repite ningún título de las cuatro primeras páginas, y esas no se vuelven a pedir',
        `${await galAviso()} · ${todos503.length} títulos, ${new Set(todos503).size} distintos · los 12 primeros ${todos503.slice(0, 12).join(', ') === antesDelCorte ? 'son los mismos, en el mismo orden' : 'cambiaron: ' + todos503.slice(0, 12).join(', ')} · la quinta se volvió a pedir ${h5[1] - h5[0] >= 1950 ? 'a los 2 s o más' : 'a los ' + (h5[1] - h5[0]) + ' ms'} · el proxy contestó: ${porElProxy(proxy503)}`,
        'Es del FECHA: 36 títulos en 12 páginas. Se refresca cuando tocás Refrescar, no sola. · 36 títulos, 36 distintos · los 12 primeros son los mismos, en el mismo orden · la quinta se volvió a pedir a los 2 s o más · el proxy contestó: 1 2 3 4 5 (503) 5 6 7 8 9 10 11 12');
    } finally {
      await api.usarProxy(null);
      await proxy503.cerrar();
    }
    // Lo mismo con un 429 que no dice cuánto esperar: el freno es de un minuto. No se espera el minuto:
    // se mira que al retomar no le pida nada al sitio mientras el freno está puesto, y la prueba lo saca.
    const g16 = await sitioG();
    const proxy429 = await iniciarProxy({ sitio: g16.url, reglas: [{ codigo: 429, retryAfter: null, ruta: /^\/largo\/\?p=5$/, solo: 'paginas', veces: 1 }] });
    try {
      await api.usarProxy(proxy429.url);
      const corte429 = await api.galerias.recorrer({ url: g16.url + '/largo/' });
      const freno429 = api.esperaDe(proxy429.url), antes429 = corte429.galeria.titulos.map(t => t.url).join(' ');
      eq('un 429 sin cabecera en la quinta página, por el proxy: corta igual, con el motivo y lo de las cuatro anteriores, y el sitio queda frenado un minuto',
        `${corte429.galeria.estado} (${corte429.galeria.motivo}) · ${corte429.galeria.titulos.length} títulos en ${corte429.galeria.paginas} páginas · se puede seguir: ${corte429.galeria.sePuedeSeguir} · freno ${minuto(freno429)} · el proxy contestó: ${porElProxy(proxy429)}`,
        'incompleta (el sitio pidió esperar (HTTP 429) en la página 5 del listado) · 12 títulos en 4 páginas · se puede seguir: true · freno entre 55 y 60 s · el proxy contestó: 1 2 3 4 5 (429)');
      const retomada429 = api.galerias.recorrer({ url: corte429.galeria.inicio, modo: 'seguir' });
      await dormir(1500);
      const conElFreno = `${porElProxy(proxy429)} · freno ${minuto(api.esperaDe(proxy429.url))}`;
      api.olvidarEsperas();
      const fin429 = (await retomada429).galeria, urls429 = fin429.titulos.map(t => t.url);
      eq('  al retomar con el freno puesto no le pide nada al sitio; cuando el freno se va, vuelve a pedir la quinta y termina, sin perder ni repetir títulos de las cuatro primeras páginas',
        `a 1,5 s de retomar: ${conElFreno} → ${fin429.estado} · ${fin429.paginas} páginas · ${urls429.length} títulos, ${new Set(urls429).size} distintos · los 12 primeros ${urls429.slice(0, 12).join(' ') === antes429 ? 'son los mismos, en el mismo orden' : 'cambiaron'} · el proxy contestó: ${porElProxy(proxy429)}`,
        'a 1,5 s de retomar: 1 2 3 4 5 (429) · freno entre 55 y 60 s → completa · 12 páginas · 36 títulos, 36 distintos · los 12 primeros son los mismos, en el mismo orden · el proxy contestó: 1 2 3 4 5 (429) 5 6 7 8 9 10 11 12');
    } finally {
      api.olvidarEsperas();
      await api.usarProxy(null);
      await proxy429.cerrar();
    }

    // Por dónde empieza: desde un capítulo sube sola; si no hay listado, lo dice y cae a la exploración de siempre
    const g11 = await sitioG();
    eq('desde la dirección de un capítulo: sube a su serie y de ahí al listado del sitio, y lo recorre (la primera página no se pide dos veces)',
      galEn(await api.galerias.recorrer({ url: g11.url + '/sig/faro/2/' })) + ` · abrió: ${Object.keys(g11.pedidos.capitulos).join(', ')} → ${g11.pedidos.series.join(', ')} → ${g11.pedidos.listados.join(', ')}`,
      'completa · 3 pág. · 10: Abeja, Barco, Cometa, Dragón, Espada, Faro, Gato, Halcón, Isla, Jardín · abrió: /sig/faro/2/ → /sig/faro/ → sig 1, sig 2, sig 3');
    eq('  y desde un capítulo cuya página trae el link al listado completo del sitio, va directo a ese', galEn(await api.galerias.recorrer({ url: S + '/leer/alfa-2/' })).split(': ')[0], 'completa · 1 pág. · 15');
    api.galerias.olvidar(S);
    const g12 = await sitioG();
    await en(`document.querySelector('#galCerrar').click()`);
    await verTodo(g12.url + '/suelta/1/');
    await hasta(`document.querySelector('#galeria').hidden && /listado recorrible/.test(document.querySelector('#estado').textContent)`, 'el aviso de que no hay listado', 60000);
    eq('un sitio sin listado recorrible: lo dice con esas palabras, no se queda girando y cae a la exploración de siempre con la página pegada',
      `${await avisoEnPantalla()} · ${await en(`document.querySelector('#capitulo').hidden ? 'sin capítulo' : document.querySelector('#capNombre').textContent`)} · ${await en(`document.querySelector('#verTodo').disabled ? 'ocupado' : 'libre'`)} · galería guardada: ${api.galerias.de(g12.url) ? 'sí' : 'no'}`,
      '⚠️ Este sitio no tiene un listado recorrible: abrí 3 páginas, subiendo desde la que pegaste, y ninguna es un listado de títulos. Te muestro esa página con la exploración de siempre. · Suelta/Suelta 0001 · libre · galería guardada: no');
    eq('  (límite conocido) un listado con tapas del tamaño de una página cuyos títulos cuelgan de su propia dirección: la exploración lo toma por un capítulo, y la galería no lo recorre',
      galEn(await api.galerias.recorrer({ url: g12.url + '/grandes/' })), 'sin listado (2 páginas abiertas)');

    // Un sitio que no da tapas: la galería funciona igual
    const g13 = await sitioG();
    await api.galerias.recorrer({ url: g13.url + '/sintapas/' });
    await verTodo(g13.url + '/sintapas/');
    await galQuieta('la galería sin tapas');
    eq('un sitio que no da tapas: la galería funciona igual, con la inicial de cada título; y sin tipo ni idioma, esos filtros no se ofrecen',
      `${await en(`[...document.querySelectorAll('#galLista .gal-tarjeta')].map(t => t.querySelector('.gal-nombre').textContent + ':' + (t.querySelector('.gal-tapa img').getAttribute('src') ? 'tapa' : t.querySelector('.gal-inicial').textContent)).join(' ')`)} · ${await filtrarGal({ tapa: 'con' })} · ${await en(`document.querySelector('#galTipo').hidden && document.querySelector('#galIdioma').hidden ? 'sin filtros de tipo ni idioma' : 'con filtros'`)}`,
      'Lápiz:L Tinta:T Papel:P Pluma:P Goma:G · (ninguno) · 0 de 5 · sin filtros de tipo ni idioma');
    await filtrarGal();
    // Olvidar: pide un segundo toque
    await en(`document.querySelector('#galOlvidar').click()`);
    const armado = await en(`document.querySelector('#galOlvidar').textContent`);
    await en(`document.querySelector('#galOlvidar').click()`);
    await hasta(`document.querySelector('#galeria').hidden`, 'la galería olvidada');
    eq('"Olvidar" pide un segundo toque y borra la galería guardada de ese sitio', `${armado} · ${api.galerias.de(g13.url) ? 'sigue' : 'ya no está'} · ${(await avisoEnPantalla()).replace(/:\d+/, '')}`,
      '¿Olvidarla? Tocá de nuevo · ya no está · Olvidé la galería de 127.0.0.1. Con "Ver todo el sitio" se arma de nuevo.');
    for (const s of sitiosG) await s.cerrar();
    await escribirSerie(serieDeAntes);                // (como estaba antes de esta sección)
    // (estas series no quedan para las pruebas que siguen, que cuentan lo que hay en el registro)
    for (const s of ['abeja', 'barco', 'nogal', ...(faltabaBajar ? ['alfa', 'beta'] : [])]) api.quitarDelRegistro(s);
    for (const d of ['Abeja', 'Barco', 'Nogal', ...(faltabaBajar ? ['Alfa', 'Beta'] : [])]) fs.rmSync(path.join(tmp, d), { recursive: true, force: true });

    // ── (0.12.5) El catálogo del sitio ──
    // Pegar la dirección de un sitio muestra su catálogo solo, completo y real: la entrada sola elige entre los
    // candidatos (gana el que trae series), recorre el listado entero (los números o "Siguiente", hasta el total de
    // la paginación) y corta con una página vacía, una que repite o una que no abre. Un sitio por caso (tests/catalogos.js):
    // lo que se sabe de un sitio (si la entrada ya falló) va por su origen.
    console.log('\n── El catálogo del sitio (0.12.5)');
    {
      const sitiosCat = [], recientesAntes = api.config().recientes.slice();
      const nuevoSitio = async (caso) => { const s = await iniciarCatalogo(caso); sitiosCat.push(s); return s; };
      // (cada caso sigue aunque el anterior no llegue: contra una versión sin catálogo no llega nada, y el rojo tiene que verse entero)
      const caso = async (etiqueta, fn) => { try { await fn(); } catch (e) { eq(etiqueta, 'no llegó: ' + String(e.message || e).replace(/http:\/\/127\.0\.0\.1:\d+/g, 'S').slice(0, 400), '(lo de arriba)'); } };
      const pegarYAnalizar = (url) => en(`document.querySelector('#url').value = ${JSON.stringify(url)}; document.querySelector('#analizar').click()`);
      // Quieto: el análisis terminó y no se está leyendo el resto del listado
      const quieto = async (que, ms = 90000) => {
        await hasta(`!document.querySelector('#analizar').disabled && !(document.querySelector('#catCarga') && !document.querySelector('#catCarga').hidden) && !(document.querySelector('#catGeneros') && [...document.querySelectorAll('#catGeneros button')].some(b => b.disabled))`, que, ms);
        await dormir(500);
      };
      const filas = () => en(`document.querySelectorAll('#lista .fila').length`);
      const visto = (sel) => en(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); return !e ? 'no está' : e.hidden ? 'oculto' : 'a la vista'; })()`);
      const texto = (sel) => en(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); return !e ? 'no está' : e.textContent.replace(/\\s+/g, ' ').trim(); })()`);
      const pista = () => en(`[...document.querySelectorAll('#pistasLinks a')].map(a => a.textContent).join(' · ') || '(sin link de texto)'`);
      const primeraFrase = async () => (await avisoEnPantalla()).split('. ')[0];
      const sinRepetir = () => en(`(() => { const t = [...document.querySelectorAll('#lista .fila .txt')].map(e => e.textContent); return t.length === new Set(t).size; })()`);
      const nombres = (lista) => lista.map(s => s.nombre).join(', ');
      if (api.olvidarSitios) api.olvidarSitios();         // (contra una versión sin catálogo no está)

      await caso('(0.12.5) un índice de tres páginas', async () => {
        const s = await nuevoSitio('tres');
        await pegarYAnalizar(s.url + '/');
        await quieto('el catálogo del índice de tres páginas');
        eq('(0.12.5) un índice de tres páginas: pegar la portada termina con todas las series, sin cartel', `${await filas()} · ${(await titulos()) === nombres(SERIES_CAT.slice(0, 30))} · cartel: ${await visto('#catCarga')} · ${await rutaEnPantalla()}`,
          '30 · true · cartel: oculto · Sitio de catálogo — Inicio › Todas las series — página 1');
        eq('  la cuenta cierra con la paginación (cada página, una vez) y el botón del listado ya no está', `${await primeraFrase()} · ${s.cuantas('/series/')} ${s.cuantas('/series/?page=2')} ${s.cuantas('/series/?page=3')} · cuenta: ${await visto('#catFin')} · pistas: ${await visto('#pistas')}`,
          'Entré al catálogo que encontré en la portada ("Todas las series"): 30 series en 3 páginas · 1 1 1 · cuenta: oculto · pistas: oculto');
      });

      await caso('(0.12.5) "Populares" y "Todas"', async () => {
        const s = await nuevoSitio('elegir');
        await pegarYAnalizar(s.url + '/');
        await quieto('el catálogo de "Todas"');
        eq('(0.12.5) un índice con "Populares" (5) y "Todas" (30): elige "Todas"', `${await filas()} · ${(await titulos()) === nombres(SERIES_CAT.slice(10, 40))} · ${await rutaEnPantalla()} · ${await texto('#catOtros')}`,
          '30 · true · Sitio de catálogo — Inicio › Todas las series — página 1 · Otros listados del sitio: Populares ›');
        eq('  probó los dos y leyó las tres páginas de "Todas"', `${s.cuantas('/mangas?orden=populares')} ${s.cuantas('/mangas?orden=todas')} ${s.cuantas('/mangas?orden=todas&page=2')} ${s.cuantas('/mangas?orden=todas&page=3')} · ${await primeraFrase()}`,
          '1 1 1 1 · Entré al catálogo que encontré en la portada ("Todas las series"): 30 series en 3 páginas');
      });

      await caso('(0.12.5) la última página vacía', async () => {
        const s = await nuevoSitio('vacia');
        await pegarYAnalizar(s.url + '/');
        await quieto('el catálogo que termina en una página vacía');
        eq('(0.12.5) la última página vacía corta, sin repetir (la cuarta no se pide)', `${await filas()} · sin repetir: ${await sinRepetir()} · ${s.cuantas('/catalogo/?page=2')} ${s.cuantas('/catalogo/?page=3')} ${s.cuantas('/catalogo/?page=4')} · ${await primeraFrase()}`,
          '20 · sin repetir: true · 1 1 0 · Entré al catálogo que encontré en la portada ("Catálogo"): 20 series en 3 páginas (la página 3 vino vacía, y ahí paré)');
      });

      await caso('(0.12.5) la página 2 repite la 1', async () => {
        const s = await nuevoSitio('repite');
        await pegarYAnalizar(s.url + '/');
        await quieto('el catálogo que repite');
        eq('(0.12.5) la página 2 repite la 1: corta en la 1, sin repetir y sin cartel', `${await filas()} · sin repetir: ${await sinRepetir()} · ${s.cuantas('/catalogo/?page=2')} ${s.cuantas('/catalogo/?page=3')} · cartel: ${await visto('#catCarga')} · ${await primeraFrase()}`,
          '10 · sin repetir: true · 1 0 · cartel: oculto · Entré al catálogo que encontré en la portada ("Catálogo"): 10 series en 1 página (la página 2 repetía lo de antes, y ahí paré)');
      });

      await caso('(0.12.5) un listado cortado a la mitad', async () => {
        const s = await nuevoSitio('cortado');
        await pegarYAnalizar(s.url + '/');
        await quieto('el catálogo cortado');
        eq('(0.12.5) un listado cortado a la mitad dice lo que falta, y se puede seguir', `${await filas()} · ${await texto('#catFinTexto')} · seguir: ${await visto('#catSeguir')} · ${(await avisoEnPantalla()).replace(/http:\/\/127\.0\.0\.1:\d+/g, 'S').split(':')[0]}`,
          '20 · se listaron 2 de 4 páginas · seguir: a la vista · Encontré el listado completo ("Biblioteca"), pero se listaron 2 de 4 páginas (la página 3 del listado no abrió (La página respondió HTTP 404))');
        s.estado.roto = false;
        await en(`document.querySelector('#catSeguir').click()`);
        await hasta(`document.querySelector('#catCarga').hidden === false || document.querySelectorAll('#lista .fila').length === 40`, 'que siga', 10000);
        await quieto('el resto del listado');
        eq('  "Seguir" lee desde la que faltó y la cuenta cierra', `${await filas()} · cuenta: ${await visto('#catFin')} · ${s.cuantas('/biblioteca/?page=3')} ${s.cuantas('/biblioteca/?page=4')} ${s.cuantas('/biblioteca/?page=2')} · ${await primeraFrase()}`,
          '40 · cuenta: oculto · 2 1 1 · Entré al catálogo que encontré en la portada ("Biblioteca"): 40 series en 4 páginas');
      });

      await caso('(0.12.5) un capítulo', async () => {
        const s = await nuevoSitio('capitulo');
        await pegarYAnalizar(s.url + '/serie/alba/capitulo-3/');
        await quieto('el capítulo');
        eq('(0.12.5) un capítulo con número no salta, aunque su menú traiga el listado (que queda como texto)', `capítulo: ${await visto('#capitulo')} · ${await rutaEnPantalla()} · pidió el listado: ${s.cuantas('/series/')} · ${await pista()}`,
          'capítulo: a la vista · Alba Capítulo 3 · pidió el listado: 0 · El listado completo ›');
      });

      await caso('(0.12.5) un sitio que ya falló', async () => {
        const s = await nuevoSitio('fallo');
        await pegarYAnalizar(s.url + '/');
        await quieto('la portada de un sitio cuyo listado no trae series');
        eq('(0.12.5) el listado no trae series: vuelve a la página que se pegó, con el aviso y el link de texto', `${await rutaEnPantalla()} · ${await primeraFrase()} · ${await pista()}`,
          'Sitio de catálogo — Inicio · Probé «Directorio» y no traía series: te dejo la página que pegaste · El listado completo ›');
        await pegarYAnalizar(s.url + '/');
        await quieto('la misma portada, otra vez');
        const guardado = (api.config().sitios || {})[s.url] || {};
        eq('  el sitio ya falló: la segunda vez no vuelve a probar (lo guardó con el sitio) y queda el link de texto', `pidió el directorio: ${s.cuantas('/directorio/')} · ${await rutaEnPantalla()} · ${await pista()} · guardado: ${guardado.sinCatalogo ? guardado.sinCatalogo.probados.map(p => `${p.texto} (${p.series})`).join(', ') : 'nada'}`,
          'pidió el directorio: 1 · Sitio de catálogo — Inicio · El listado completo › · guardado: Directorio (0)');
      });

      await caso('(0.12.5) pegar', async () => {
        const s = await nuevoSitio('tres');
        await en(`(() => { const u = document.querySelector('#url'); u.value = ${JSON.stringify(s.url + '/series/')}; u.dispatchEvent(new Event('paste', { bubbles: true })); })()`);
        await hasta(`document.querySelector('#analizar').disabled || document.querySelectorAll('#lista .fila').length === 30`, 'que analice lo pegado sin tocar Analizar', 5000);
        await quieto('el catálogo pegado');
        eq('(0.12.5) pegar una dirección la analiza sin tocar Analizar (y un listado se muestra como el catálogo, entero)', `${await filas()} · ${s.cuantas('/series/')} · ${await rutaEnPantalla()} · ${await primeraFrase()}`,
          '30 · 1 · Todas las series — página 1 · El catálogo del sitio: 30 series en 3 páginas');
        // Al abrir la ventana: la dirección del portapapeles, si es de un sitio conocido (este quedó entre las recientes)
        api.simularPortapapeles('http://127.0.0.1:9/serie/x/');
        const desconocido = api.direccionDelPortapapeles();
        api.simularPortapapeles(s.url + '/series/?page=2');
        await en(`document.querySelector('#url').value = ''; mirarPortapapeles()`);
        await hasta(`document.querySelector('#url').value !== ''`, 'la dirección del portapapeles', 10000);
        await quieto('el catálogo del portapapeles');
        eq('  al abrir, una dirección del portapapeles de un sitio conocido se analiza sola (la página 2: se lee desde la primera); la de uno desconocido, no', `desconocido: "${desconocido}" · ${(await en(`document.querySelector('#url').value`)).replace(s.url, 'S')} · ${await filas()} · en el orden del sitio: ${(await titulos()) === nombres(SERIES_CAT.slice(0, 30))}`,
          'desconocido: "" · S/series/?page=2 · 30 · en el orden del sitio: true');
        api.simularPortapapeles('');
      });

      await caso('(0.12.5) un género', async () => {
        const s = await nuevoSitio('genero');
        await pegarYAnalizar(s.url + '/');
        await quieto('el catálogo con géneros');
        const rutaAntes = await rutaEnPantalla(), antes = await filas();
        const toque = await en(`(() => { const b = [...document.querySelectorAll('#catGeneros button')].find(x => x.textContent === 'Acción'); if (!b) return 'no hay un género para elegir: ' + [...document.querySelectorAll('#tabs button')].map(x => x.textContent).join(' | '); b.click(); return 'tocado'; })()`);
        if (toque === 'tocado') { await hasta(`document.querySelectorAll('#lista .fila').length === ${DEL_GENERO.accion.length}`, 'el catálogo filtrado'); await quieto('el género'); }
        eq('(0.12.5) un género filtra el catálogo, sin volver a la pantalla anterior', `${toque} · antes ${antes} · ${await titulos()} · misma ruta: ${(await rutaEnPantalla()) === rutaAntes} · catálogo: ${await visto('#catalogo')} · ${await en(`[...document.querySelectorAll('#catGeneros button.on')].map(b => b.textContent).join('')`)}`,
          `tocado · antes 20 · ${nombres(DEL_GENERO.accion.map(i => SERIES_CAT[i]))} · misma ruta: true · catálogo: a la vista · Acción`);
        await en(`[...document.querySelectorAll('#catGeneros button')].find(x => x.textContent === 'Todas').click()`);
        await hasta(`document.querySelectorAll('#lista .fila').length === 20`, 'el catálogo entero otra vez');
        eq('  "Todas" vuelve a las 20, sin leer nada de nuevo', `${await filas()} · ${s.cuantas('/genero/accion/')} ${s.cuantas('/series/')} ${s.cuantas('/series/?page=2')}`, '20 · 1 1 1');
      });

      for (const s of sitiosCat) await s.cerrar();
      // (como estaba: las recientes que cuentan las pruebas de más abajo, y nada sabido de los sitios)
      api.guardarConfig({ recientes: recientesAntes });
      await en(`mostrarRecientes(${JSON.stringify(recientesAntes)})`);
      if (api.olvidarSitios) api.olvidarSitios();         // (contra una versión sin catálogo no está)
    }

    // Favoritos: filtros por tipo y por idioma (los dos se detectan al pegar la lista, por sus títulos de grupo)
    await pegarEnFavoritos(`Zeta: ${S}/serie/zeta/\nManga en español:\nGama: ${S}/serie/gama/\nCómics en inglés:\nDelta: ${S}/serie/delta/`);
    await hasta(`document.querySelectorAll('#guardadosLista .guardado').length === 3`, 'los favoritos con tipo e idioma');
    const filtrarG = (tipo, idioma) => en(`(() => { const t = document.querySelector('#guardadosTipo'), i = document.querySelector('#guardadosIdioma'); t.value = ${JSON.stringify(tipo)}; i.value = ${JSON.stringify(idioma)}; t.dispatchEvent(new Event('change'));
      return [...document.querySelectorAll('#guardadosLista .guardado')].map(g => g.querySelector('.g-nombre').textContent + ' [' + (g.querySelector('.g-tipo')?.textContent || '') + ']').join(' | ') + ' · ' + document.querySelector('#guardadosCuenta').textContent; })()`);
    eq('favoritos: cada uno muestra su tipo y su idioma', await filtrarG('', ''), 'Zeta [Manga y cómics] | Gama [Manga · Español] | Delta [Cómics · Inglés] · 3 favoritos');
    eq('  filtro por tipo (el que no dice cuál es vale para los dos)', await filtrarG('manga', '') + ' / ' + await filtrarG('comics', ''),
      'Zeta [Manga y cómics] | Gama [Manga · Español] · 2 de 3 / Zeta [Manga y cómics] | Delta [Cómics · Inglés] · 2 de 3');
    eq('  filtro por idioma, y los que no tienen idioma anotado', await filtrarG('', 'en') + ' / ' + await filtrarG('', 'otro'), 'Delta [Cómics · Inglés] · 1 de 3 / Zeta [Manga y cómics] · 1 de 3');
    eq('  los dos filtros juntos', await filtrarG('manga', 'es') + ' / ' + await filtrarG('comics', 'es'), 'Gama [Manga · Español] · 1 de 3 /  · 0 de 3');
    await filtrarG('', '');

    // Nombres y sagas
    const escribirEn = (id, texto) => en(`(() => { const c = document.querySelector('#${id}'); c.value = ${JSON.stringify(texto)}; c.dispatchEvent(new Event('input')); })()`);
    await en(`document.querySelector('#nombres').open = true`);
    await escribirEn('plantilla', '{serie}/{volumen}/{serie} {numero} - {titulo}');
    await hasta(`/Tomo 1/.test(document.querySelector('#plantillaVista').textContent)`, 'la vista previa de la plantilla');
    eq('plantilla de nombres: se guarda al escribirla y muestra cómo quedaría', api.config().plantilla + ' · ' + await en(`[...document.querySelectorAll('#plantillaVista div')].map(d => d.textContent).join(' | ')`),
      '{serie}/{volumen}/{serie} {numero} - {titulo} · De una lista: One Piece/Tomo 1/One Piece 0005 - Capítulo 5.pdf | Suelto: Naruto/Naruto 0300.pdf');
    await escribirEn('plantilla', '{serie}/{tomo}');
    await hasta(`/tomo/.test(document.querySelector('#plantillaAviso').textContent)`, 'los avisos de la plantilla');
    eq('  avisa si los nombres van a chocar o si un marcador no existe', await en(`document.querySelector('#plantillaAviso').textContent`),
      '⚠️ Sin {numero} ni {titulo}, todos los capítulos de una serie se llamarían igual.\n⚠️ No conozco {tomo}: va a quedar escrito tal cual en el nombre.');
    await en(`document.querySelector('#plantillas button').click()`);
    await hasta(`/East Blue/.test(document.querySelector('#plantillaVista').textContent)`, 'la plantilla de siempre');
    eq('  "De siempre" vuelve al nombre de siempre, sin plantilla guardada', JSON.stringify(api.config().plantilla) + ' · ' + await en(`document.querySelector('#plantilla').value`), '"" · {serie}/{saga}/{serie} {numero}');
    await en(`document.querySelector('#sagas').value = ${JSON.stringify('Mi Serie\n1-10 Primera\nesto no es una saga\n11- Segunda')}; document.querySelector('#guardarSagas').click()`);
    await hasta(`document.querySelector('#sagasMsg').textContent.length > 0`, 'las sagas guardadas');
    eq('sagas propias: se guardan, se usan y dice lo que no entendió', (await en(`document.querySelector('#sagasMsg').textContent`)).replace(/No entendí: .*/, 'No entendí: (…)') + ' · ' + api.nucleo.sagaDe('Mi Serie', 12) + ' · ' + api.nucleo.nameFor({ serie: 'Mi Serie', numero: 3 }),
      'Guardadas: 1 serie. No entendí: (…) · Segunda · Mi Serie/01 Primera/Mi Serie 0003');
    api.guardarConfig({ sagasTexto: '', plantilla: '' });
    eq('recientes: quedan las direcciones que se analizaron a mano, la última primero', api.config().recientes.map(r => r.url.replace(S, '').replace(T, 'T')).join(' | ') + ' · ' + await en(`document.querySelectorAll('#recientes option').length`),
      '/leer/avisos-1/ | T/ | / · 3');

    // Historial: el registro de lo que se bajó, por serie
    await en(`document.querySelector('#verHistorial').click()`);
    await hasta(`document.querySelectorAll('#historialLista .guardado').length === 6`, 'el historial');
    const historialEnPantalla = () => en(`document.querySelector('#verHistorial').textContent + ' · ' + document.querySelector('#historialCuenta').textContent + ' · ' + [...document.querySelectorAll('#historialLista .guardado')].map(g => g.querySelector('.g-nombre').textContent + ': ' + g.querySelector('.g-datos').textContent.replace(/ · el último, el .*/, '')).sort().join(' | ')`);
    eq('historial: lo que bajaste, por serie, con cuántos y de cuál a cuál', await historialEnPantalla(),
      '🗂 Historial (6) · 6 series · 11 capítulos · Alfa: 4 capítulos · del 1 al 4 | Avisos: 1 capítulo · el 1 | Beta: 3 capítulos · del 1 al 3 | Con Sagas: 1 capítulo · el 3 | Inestable: 1 capítulo · el 1 | Revisado: 1 capítulo · el 1');
    await en(`(() => { const f = document.querySelector('#historialFiltro'); f.value = 'alf'; f.dispatchEvent(new Event('input')); })()`);
    eq('  se busca por serie', (await historialEnPantalla()).split(' · ').slice(1).join(' · '), '1 de 6 series · Alfa: 4 capítulos · del 1 al 4');
    await en(`document.querySelector('#historialLista .g-quitar').click()`);
    await hasta(`document.querySelectorAll('#historialLista .guardado').length === 0`, 'la serie quitada del historial');
    eq('  y una serie se puede quitar del registro (sin borrar archivos)', api.verRegistro().map(s => s.serie).sort().join(', ') + ' · ' + fs.existsSync(path.join(tmp, 'Alfa', 'Alfa 0004.pdf')), 'Avisos, Beta, Con Sagas, Inestable, Revisado · true');

    // Tu colección: las carpetas donde también se mira lo que ya tenés
    eq('tu colección: las carpetas agregadas están a la vista', await en(`document.querySelectorAll('#bibliotecas .biblioteca').length`) + ' · ' + api.config().bibliotecas.length, '1 · 1');
    await en(`document.querySelector('#bibliotecas .g-quitar').click()`);
    await hasta(`document.querySelectorAll('#bibliotecas .biblioteca').length === 0`, 'la carpeta quitada de la colección');
    eq('  y se pueden quitar', api.config().bibliotecas.length, 0);

    // Si una carpeta de la colección no está a la vista (Google Drive cerrado), se avisa
    api.guardarConfig({ bibliotecas: [path.join(tmp, 'no-esta')] });
    await en(`window.dispatchEvent(new Event('focus'))`);
    await hasta(`!document.querySelector('#avisoCarpetas').hidden`, 'el aviso de la carpeta que no está');
    eq('una carpeta que no está a la vista: aviso arriba de todo', (await en(`document.querySelector('#avisoCarpetas').textContent`)).replace(/: .*no-esta. /, ': (…)no-esta. ').startsWith('⚠️ No puedo ver esta carpeta: (…)no-esta. Si están en Google Drive o en otro disco'), true);
    api.guardarConfig({ bibliotecas: [] });
    await en(`window.dispatchEvent(new Event('focus'))`);
    await hasta(`document.querySelector('#avisoCarpetas').hidden`, 'el aviso quitado');
    eq('sin errores en la consola de la interfaz', consola.join(' | '), '');
    // (0.11.4) Un pedido de la interfaz que llega cuando su ventana ya se cerró (el programa se cierra
    // con la interfaz pidiendo algo): contesta como a una ventana desconocida, sin romper. Hasta la
    // 0.11.3 rompía con "Object has been destroyed" (ui.webContents de una ventana ya destruida). Va
    // al final porque cierra la interfaz (con --prueba el programa sigue abierto sin ella).
    {
      const { ipcMain, BrowserWindow } = require('electron');
      const interfaz = BrowserWindow.getAllWindows().find(w => /index\.html$/.test(w.webContents.getURL()));
      interfaz.destroy();
      const leerRegistro = ipcMain._invokeHandlers.get('registro:leer');          // (el manejador tal cual lo registró atender)
      eq('un pedido de la interfaz que llega con su ventana ya cerrada: contesta "ventana desconocida", sin romper',
        await Promise.resolve().then(() => leerRegistro({ sender: {} })).then(r => JSON.stringify(r), e => 'rompió: ' + e.message),
        '{"ok":false,"error":"Pedido de una ventana desconocida"}');
    }
  } finally {
    await sitio.cerrar();
    await tapas.cerrar();
    for (const t of temporales) { try { fs.rmSync(t, { recursive: true, force: true }); } catch {} }
  }
  console.log(fallas ? `\n${fallas} FALLAS` : '\nTODO OK');
  return fallas;
};
