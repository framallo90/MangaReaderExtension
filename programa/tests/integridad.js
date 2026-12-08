// Pruebas en Node de lo que la 0.12.0 sumó para no perder trabajo, sin ventanas ni sitio:
//   · integridad.js: un CBZ, un PDF o una carpeta de imágenes leídos por dentro (entero, cortado, con una
//     entrada dañada, comprimido, cifrado, ZIP64, con páginas de menos);
//   · verificados.js: lo ya leído no se vuelve a leer si el archivo no cambió (y se recuerda entre aperturas);
//   · crudo.js: las páginas de un capítulo mientras se baja (guardar, leer, borrar y el barrido de 30 días).
// Las corre tests/prueba.js (probarIntegridad); también solas: electron tests/integridad.js no hace falta,
// alcanza con un Node que tenga zlib.crc32 (22.2 o más nuevo): node -e "require('./tests/integridad').solo()"
const fs = require('fs'), os = require('os'), path = require('path'), zlib = require('zlib');
const { spawn, execFileSync } = require('child_process');
const integridad = require('../src/integridad.js');
const { crearCrudo, DIAS } = require('../src/crudo.js');
const { crearVerificados } = require('../src/verificados.js');

const JPG = fs.readFileSync(path.join(__dirname, '..', '..', 'tests', 'fixtures', 'pagina.jpg'));

// Un ZIP armado a mano: entradas guardadas tal cual (o comprimidas), con su índice al final. Cada entrada puede
// traer su `metodo` (uno que no sea 0 ni 8 deja los datos como vienen: "comprimidos de una forma que no se sabe
// leer") y un `tamDeclarado` distinto del verdadero (el de un ZIP armado para inflarse sin fin)
function zip(entradas, { comprimir = false, cifrado = false, zip64 = false } = {}) {
  const locales = [], centrales = [];
  let pos = 0;
  for (const { nombre, datos, metodo: suyo, tamDeclarado } of entradas) {
    const n = Buffer.from(nombre, 'utf8'), metodo = suyo ?? (comprimir ? 8 : 0), tam = tamDeclarado ?? datos.length;
    const guardado = metodo === 8 ? zlib.deflateRawSync(datos) : datos, crc = zlib.crc32(datos) >>> 0, flags = (cifrado ? 1 : 0) | 0x800;
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(flags, 6); local.writeUInt16LE(metodo, 8);
    local.writeUInt32LE(crc, 14); local.writeUInt32LE(guardado.length, 18); local.writeUInt32LE(tam, 22); local.writeUInt16LE(n.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(20, 4); central.writeUInt16LE(20, 6); central.writeUInt16LE(flags, 8); central.writeUInt16LE(metodo, 10);
    central.writeUInt32LE(crc, 16); central.writeUInt32LE(guardado.length, 20); central.writeUInt32LE(tam, 24); central.writeUInt16LE(n.length, 28);
    central.writeUInt32LE(pos, 42);
    locales.push(local, n, guardado);
    centrales.push(central, n);
    pos += 30 + n.length + guardado.length;
  }
  const indice = Buffer.concat(centrales), fin = Buffer.alloc(22);
  fin.writeUInt32LE(0x06054b50, 0);
  fin.writeUInt16LE(zip64 ? 0xFFFF : entradas.length, 8); fin.writeUInt16LE(zip64 ? 0xFFFF : entradas.length, 10);
  fin.writeUInt32LE(indice.length, 12); fin.writeUInt32LE(pos, 16);
  return Buffer.concat([...locales, indice, fin]);
}
const comicInfo = (n, web) => Buffer.from(`<?xml version="1.0" encoding="utf-8"?><ComicInfo><PageCount>${n}</PageCount><Web>${web}</Web></ComicInfo>`);
// Un CBZ como los del armador: 001.jpg, 002.jpg… y el ComicInfo.xml al final
const cbz = (n, opciones) => zip([...Array.from({ length: n }, (_, i) => ({ nombre: `${String(i + 1).padStart(3, '0')}.jpg`, datos: JPG })),
  { nombre: 'ComicInfo.xml', datos: comicInfo(n, 'https://sitio.example/leer/1/') }], opciones);
// Un PDF como los del armador: índice clásico, una página por objeto y el /Count en el árbol de páginas
function pdf(n) {
  const partes = ['%PDF-1.4\n'], donde = [];
  let pos = partes[0].length;
  const obj = (k, cuerpo) => { donde[k] = pos; const s = `${k} 0 obj\n${cuerpo}\nendobj\n`; partes.push(s); pos += Buffer.byteLength(s, 'latin1'); };
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, `<< /Type /Pages /Kids [${Array.from({ length: n }, (_, i) => `${3 + i} 0 R`).join(' ')}] /Count ${n} >>`);
  for (let i = 0; i < n; i++) obj(3 + i, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 420 640] >>');
  const total = 3 + n, indice = pos;
  let xref = `xref\n0 ${total}\n0000000000 65535 f \n`;
  for (let k = 1; k < total; k++) xref += String(donde[k]).padStart(10, '0') + ' 00000 n \n';
  partes.push(xref, `trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${indice}\n%%EOF\n`);
  return Buffer.from(partes.join(''), 'latin1');
}
const corto = (l) => `${l.roto ? 'roto: ' + l.roto : l.desconocido ? 'desconocido: ' + l.desconocido : 'entero'} · ${l.paginas} páginas`;
const ver = (v) => `${v.estado}${v.detalle ? ' (' + v.detalle + ')' : ''}`;

async function probarIntegridad(eq) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mr-integridad-'));
  try {
    // ── CBZ ──
    const entero = cbz(5);
    const l = integridad.leerZip(entero);
    eq('CBZ entero: se lee entero, con sus páginas, el PageCount y la dirección de su ComicInfo', `${corto(l)} · declara ${l.declaradas} · ${l.web}`, 'entero · 5 páginas · declara 5 · https://sitio.example/leer/1/');
    eq('  sin saber cuántas debería tener vale lo que declara; con 6 esperadas, está corto', `${ver(integridad.veredicto(l, null))} · ${ver(integridad.veredicto(l, 6))}`, 'bien · corto (tiene 5 de 6 páginas)');
    eq('  comprimido (deflate), también se lee entero', corto(integridad.leerZip(cbz(3, { comprimir: true }))), 'entero · 3 páginas');
    // Cortado a mano: le falta el final (el índice y las últimas entradas)
    const cortado = entero.subarray(0, Math.floor(entero.length * 0.6));
    const lc = integridad.leerZip(cortado), sanas = integridad.imagenesDeZip(cortado);
    eq('CBZ cortado a mano: roto, y dice cuántas páginas quedaron enteras; de ahí se pueden sacar esas', `${corto(lc)} · ${ver(integridad.veredicto(lc, 5))} · sacables: ${sanas.map(s => s.nombre).join(' ')}`,
      `roto: está cortado: le falta el final · ${sanas.length} páginas enteras · ${sanas.length} páginas · roto (está cortado: le falta el final · ${sanas.length} páginas enteras) · sacables: ${Array.from({ length: sanas.length }, (_, i) => String(i + 1).padStart(3, '0') + '.jpg').join(' ')}`);
    eq('  (quedaron enteras entre 1 y 4, con sus datos iguales a los originales)', `${sanas.length >= 1 && sanas.length <= 4} · ${sanas.every(s => s.datos.equals(JPG))}`, 'true · true');
    // Un byte cambiado en el medio de la segunda imagen: su CRC ya no da
    const danado = Buffer.from(entero);
    const segunda = danado.indexOf(Buffer.from('002.jpg')) + 7 + 200;
    danado[segunda] ^= 0xFF;
    eq('CBZ con un byte cambiado adentro de una imagen: roto, dice cuál, y esa no se saca', `${corto(integridad.leerZip(danado))} · sacables: ${integridad.imagenesDeZip(danado).map(s => s.nombre).join(' ')}`,
      'roto: la entrada 002.jpg está dañada (su CRC no da) · 4 páginas · sacables: 001.jpg 003.jpg 004.jpg 005.jpg');
    eq('lo que no sabe revisar no lo da por roto: un ZIP64 y uno cifrado', `${corto(integridad.leerZip(cbz(2, { zip64: true })))} | ${corto(integridad.leerZip(cbz(2, { cifrado: true })))}`,
      'desconocido: es un ZIP64 (no sé revisarlo) · null páginas | desconocido: sus entradas están cifradas o comprimidas de una forma que no sé leer · null páginas');
    eq('un archivo que no es un ZIP, y un ZIP sin ninguna imagen', `${corto(integridad.leerZip(Buffer.from('esto no es un zip, es texto')))} | ${corto(integridad.leerZip(zip([{ nombre: 'leeme.txt', datos: Buffer.from('hola') }])))}`,
      'roto: no es un ZIP · 0 páginas | roto: no tiene ninguna imagen · 0 páginas');
    // (revisión del 07-12-2026) Lo que el CRC no ve, y lo que no hay que tomar por roto
    const HTML = Buffer.from('<!DOCTYPE html><html><body>Demasiados pedidos, probá más tarde</body></html>');
    const SVG = Buffer.from('<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="420" height="640"><rect width="420" height="640" fill="#fff"/></svg>');
    const conHtml = zip([{ nombre: '001.jpg', datos: JPG }, { nombre: '002.jpg', datos: HTML }, { nombre: '003.jpg', datos: JPG }]);
    eq('CBZ con la página de error de un sitio guardada como 002.jpg (el CRC da: es el de lo que se guardó): roto, con su propio motivo, y no se saca',
      `${corto(integridad.leerZip(conHtml))} · sacables: ${integridad.imagenesDeZip(conHtml).map(s => s.nombre).join(' ')}`,
      'roto: la entrada 002.jpg no es una imagen · 2 páginas · sacables: 001.jpg 003.jpg');
    eq('  una vacía (0 bytes) tampoco es una imagen',
      corto(integridad.leerZip(zip([{ nombre: '001.jpg', datos: JPG }, { nombre: '002.jpg', datos: HTML }, { nombre: '003.jpg', datos: Buffer.alloc(0) }]))),
      'roto: 2 entradas no son imágenes · 1 páginas');
    eq('CBZ con una página SVG, una .jxl y una .tif (las dos últimas no se saben reconocer: cuentan sin mirarlas)',
      corto(integridad.leerZip(zip([{ nombre: '001.jpg', datos: JPG }, { nombre: '002.svg', datos: SVG }, { nombre: '003.jxl', datos: Buffer.from('JXL de mentira') }, { nombre: '004.tif', datos: Buffer.from('TIFF de mentira') }]))),
      'entero · 4 páginas');
    eq('CBZ hecho con el "Comprimir" de macOS (__MACOSX/ y ._nombre): eso no son páginas, ni lo rompe',
      corto(integridad.leerZip(zip([{ nombre: '001.jpg', datos: JPG }, { nombre: '002.jpg', datos: JPG }, { nombre: '__MACOSX/._001.jpg', datos: Buffer.from('AppleDouble') }, { nombre: '._002.jpg', datos: Buffer.from('AppleDouble') }]))),
      'entero · 2 páginas');
    const repetido = zip([{ nombre: '001.jpg', datos: JPG }, { nombre: '002.jpg', datos: JPG }, { nombre: '002.jpg', datos: JPG }]);
    eq('un nombre repetido es la misma página: se cuenta y se saca una vez',
      `${corto(integridad.leerZip(repetido))} · sacables: ${integridad.imagenesDeZip(repetido).map(s => s.nombre).join(' ')}`, 'entero · 2 páginas · sacables: 001.jpg 002.jpg');
    eq('con una imagen comprimida de una forma que no sé leer (LZMA), la cuenta no vale: no se sabe (antes: entero, con una página de menos)',
      corto(integridad.leerZip(zip([{ nombre: '001.jpg', datos: JPG }, { nombre: '002.jpg', datos: JPG, metodo: 14 }]))),
      'desconocido: sus entradas están cifradas o comprimidas de una forma que no sé leer · null páginas');
    eq('un RAR y un 7z con extensión de CBZ: no se saben revisar, no están rotos',
      `${corto(integridad.leerZip(Buffer.concat([Buffer.from('Rar!\x1a\x07\x01\x00', 'latin1'), Buffer.alloc(64)])))} | ${corto(integridad.leerZip(Buffer.concat([Buffer.from([0x37, 0x7A, 0xBC, 0xAF, 0x27, 0x1C, 0, 4]), Buffer.alloc(64)])))}`,
      'desconocido: es un RAR con extensión de ZIP (no lo sé revisar) · null páginas | desconocido: es un 7z con extensión de ZIP (no lo sé revisar) · null páginas');
    const cruzado = cbz(3);
    cruzado.write('009.jpg', cruzado.indexOf(Buffer.from('002.jpg')), 'latin1');      // (el nombre de la cabecera de la 2.ª; el índice dice 002.jpg)
    eq('el índice lleva a una cabecera con otro nombre (con páginas iguales, hasta el CRC daría): roto',
      corto(integridad.leerZip(cruzado)), 'roto: la entrada 002.jpg no coincide con su cabecera · 3 páginas enteras · 3 páginas');
    // Un ZIP armado para inflarse sin fin: 5 MB de ceros que dicen ser 1000 bytes. No se infla más que lo que dice
    const bomba = zip([{ nombre: 'bomba.jpg', datos: Buffer.alloc(5 * 1024 * 1024), tamDeclarado: 1000 }], { comprimir: true });
    const inflar = zlib.inflateRawSync, topes = [];
    zlib.inflateRawSync = (b, o) => { topes.push(o && o.maxOutputLength); return inflar(b, o); };
    let lb;
    try { lb = integridad.leerZip(bomba); } finally { zlib.inflateRawSync = inflar; }
    eq('un ZIP armado para inflarse sin fin (5 MB que dicen ser 1000 bytes): se infla con el tope de lo que dice, y la entrada cuenta como dañada',
      `${corto(lb)} · tope ${topes.join(',')}`, 'roto: la entrada bomba.jpg está dañada (su CRC no da) · 0 páginas · tope 1000');
    eq('cabeceraDeImagen (también decide qué entra al crudo): un JPG (también como Uint8Array) y un SVG sí; la página de error de un sitio y un XML que no es SVG, no',
      [JPG, new Uint8Array(JPG), SVG, HTML, Buffer.from('<?xml version="1.0"?><Error><Code>AccessDenied</Code></Error>')].map(b => integridad.cabeceraDeImagen(b)).join(' · '),
      'true · true · true · false · false');

    // ── PDF ──
    const p = pdf(6);
    eq('PDF entero (índice clásico): se lee entero, con su /Count', corto(integridad.leerPdf(p)), 'entero · 6 páginas');
    eq('  con 7 esperadas, está corto', ver(integridad.veredicto(integridad.leerPdf(p), 7)), 'corto (tiene 6 de 7 páginas)');
    eq('PDF cortado (le falta el final)', corto(integridad.leerPdf(p.subarray(0, p.length - 40))), 'roto: está cortado: le falta el final · null páginas');
    // (la fila del objeto 1 corrida tres bytes, sin cambiar el largo: el índice sigue donde dice startxref)
    const corrido = Buffer.from(p.toString('latin1').replace(/(xref\n0 \d+\n0000000000 65535 f \n)(\d{10})/, (_, a, b) => a + String(+b + 3).padStart(10, '0')), 'latin1');
    eq('PDF con una fila del índice que apunta a otro lado', corto(integridad.leerPdf(corrido)), 'roto: el objeto 1 no está donde dice el índice · null páginas');
    const sinIndice = Buffer.from(p.toString('latin1').replace(/startxref\n(\d+)/, (_, n) => 'startxref\n' + String(+n - 5).padStart(n.length, '0')), 'latin1');
    eq('PDF cuyo startxref no lleva al índice', corto(integridad.leerPdf(sinIndice)), 'roto: el índice no está donde dice · null páginas');
    eq('lo que no empieza como un PDF', corto(integridad.leerPdf(Buffer.from('<html><body>Error 503</body></html>                    '))), 'roto: no empieza como un PDF · null páginas');
    // (revisión del 07-12-2026) Lo que aceptan los lectores de PDF no es roto
    eq('PDF con los renglones terminados en un CR solo (como los de Acrobat): entero (antes: "el índice está roto")',
      corto(integridad.leerPdf(Buffer.from(p.toString('latin1').replace(/\n/g, '\r'), 'latin1'))), 'entero · 6 páginas');
    const antesDelObjeto = Buffer.from(p.toString('latin1').replace(/(xref\n0 \d+\n0000000000 65535 f \n)(\d{10})/, (_, a, b) => a + String(+b - 1).padStart(10, '0')), 'latin1');
    eq('  con una fila que apunta al salto de renglón de antes de su objeto: entero', corto(integridad.leerPdf(antesDelObjeto)), 'entero · 6 páginas');
    eq('  con ceros de relleno después del %%EOF: entero', corto(integridad.leerPdf(Buffer.concat([p, Buffer.alloc(64)]))), 'entero · 6 páginas');
    eq('  con un Ctrl-Z después del %%EOF (lo agregan algunos programas viejos): entero', corto(integridad.leerPdf(Buffer.concat([p, Buffer.from([0x1a])]))), 'entero · 6 páginas');
    eq('  con basura antes de %PDF- (una marca de UTF-8; los lectores la aceptan dentro del primer KB, y cuentan los desplazamientos desde %PDF-): entero',
      corto(integridad.leerPdf(Buffer.concat([Buffer.from([0xEF, 0xBB, 0xBF]), p]))), 'entero · 6 páginas');
    const filas = (largo) => Buffer.from(p.toString('latin1').replace(/ ([nf]) \n/g, largo === 19 ? ' $1\n' : ' $1 \r\n'), 'latin1');
    eq('  con las filas del índice de 19 bytes (un salto de renglón solo) o de 21 (espacio, CR y LF), en vez de 20: entero',
      `${corto(integridad.leerPdf(filas(19)))} | ${corto(integridad.leerPdf(filas(21)))}`, 'entero · 6 páginas | entero · 6 páginas');
    // La fila del objeto k corrida d bytes (las filas en uso, en orden, son las de los objetos 1, 2, 3…)
    const corrida = (b, k, d) => { let j = 0; return Buffer.from(b.toString('latin1').replace(/(\d{10})( 00000 n \n)/g, (m, o, resto) => (++j === k ? String(+o + d).padStart(10, '0') + resto : m)), 'latin1'); };
    const enDosPartes = (b) => Buffer.from(b.toString('latin1').replace(/xref\n0 (\d+)\n(0000000000 65535 f \n)/, (_, n, libre) => `xref\n0 1\n${libre}1 ${+n - 1}\n`), 'latin1');
    eq('  con el índice en dos partes ("0 1" y "1 8"): se revisan las dos (una fila corrida en la segunda: roto)',
      `${corto(integridad.leerPdf(enDosPartes(p)))} | ${corto(integridad.leerPdf(enDosPartes(corrida(p, 3, 3))))}`, 'entero · 6 páginas | roto: el objeto 3 no está donde dice el índice · null páginas');
    // Guardado encima, como Acrobat al anotar: al final, el objeto que cambió, un índice con solo ese objeto y un
    // trailer con /Prev al índice de antes (lo que no cambió se busca ahí)
    const encima = (b, { aSiMismo = false } = {}) => {
      const t = b.toString('latin1'), prev = +/startxref\n(\d+)/.exec(t)[1], tam = +/\/Size (\d+)/.exec(t)[1];
      const obj = '1 0 obj\n<< /Type /Catalog /Pages 2 0 R /PageMode /UseNone >>\nendobj\n', indice = b.length + obj.length;
      return Buffer.concat([b, Buffer.from(`${obj}xref\n1 1\n${String(b.length).padStart(10, '0')} 00000 n \ntrailer\n<< /Size ${tam} /Root 1 0 R /Prev ${aSiMismo ? indice : prev} >>\nstartxref\n${indice}\n%%EOF\n`, 'latin1')]);
    };
    eq('  guardado encima (otra sección al final, con /Prev a la de antes): se revisan las dos (una fila corrida en la de antes: roto); un /Prev que vuelve a la misma no da vueltas',
      `${corto(integridad.leerPdf(encima(p)))} | ${corto(integridad.leerPdf(encima(corrida(p, 4, 3))))} | ${corto(integridad.leerPdf(encima(p, { aSiMismo: true })))}`,
      'entero · 6 páginas | roto: el objeto 4 no está donde dice el índice · null páginas | entero · 6 páginas');

    // ── Carpeta de imágenes ──
    const dir = path.join(tmp, 'Serie 0001');
    fs.mkdirSync(dir);
    for (const k of [1, 2, 4]) fs.writeFileSync(path.join(dir, `pagina_00${k}.jpg`), JPG);
    eq('carpeta de imágenes con un salto en la numeración: está corta, y dice cuál falta', ver(await integridad.revisar(dir, null)), 'corto (le falta la página 3)');
    fs.writeFileSync(path.join(dir, 'pagina_003.jpg'), JPG);
    eq('  completa', `${ver(await integridad.revisar(dir, null))} · con 6 esperadas: ${ver(await integridad.revisar(dir, 6))}`, 'bien · con 6 esperadas: corto (le faltan las páginas 5, 6)');
    fs.writeFileSync(path.join(dir, 'pagina_002.jpg'), '<html>no es una imagen</html>');
    eq('  una imagen que no es una imagen: rota', ver(await integridad.revisar(dir, 4)), 'roto (la imagen pagina_002.jpg está dañada)');
    fs.writeFileSync(path.join(dir, 'pagina_002.jpg'), JPG);
    fs.writeFileSync(path.join(dir, 'pagina_005.svg'), SVG);
    eq('  una página SVG es una imagen', ver(await integridad.revisar(dir, 5)), 'bien');
    fs.mkdirSync(path.join(dir, 'pagina_006.jpg'));        // (algo que se llama como una página y no se puede leer)
    const noSeLee = await integridad.leer(dir);
    eq('  una página que no se puede leer no es una página dañada: no se sabe, y queda marcado para no recordarlo',
      `${ver(integridad.veredicto(noSeLee, 6))} · ${!!noSeLee.noLeido}`, 'desconocido (no se pudo leer la imagen pagina_006.jpg) · true');
    fs.rmdirSync(path.join(dir, 'pagina_006.jpg'));
    // (fase 2, la recomendación 3) Una imagen cortada: se mira su final. Rompe la carpeta, salvo que el registro la
    // tenga como "cortada en el sitio" (se aceptó así al bajarla)
    fs.writeFileSync(path.join(dir, 'pagina_003.jpg'), JPG.subarray(0, JPG.length - 500));
    const conCortada = await integridad.leer(dir);
    eq('una imagen cortada en una carpeta (un JPEG sin su final): la carpeta está rota; si el registro la tiene como "cortada en el sitio", está bien (fase 2)',
      `${ver(integridad.veredicto(conCortada, 5))} · con la 3 aceptada: ${ver(integridad.veredicto(conCortada, 5, [3]))} · cortadas: ${JSON.stringify(conCortada.cortadas)}`,
      'roto (la página 3 está cortada) · con la 3 aceptada: bien · cortadas: [3]');
    const png = (sinFin) => { const b = Buffer.concat([Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]), Buffer.alloc(40, 7), Buffer.from('0000000049454E44AE426082', 'hex')]); return sinFin ? b.subarray(0, b.length - 12) : b; };
    eq('  un PNG sin IEND también; uno entero, y un JPEG con relleno después de su final, no',
      typeof integridad.imagenCortada !== 'function' ? '(no está)'
        : [integridad.imagenCortada(png(true)), integridad.imagenCortada(png(false)), integridad.imagenCortada(Buffer.concat([JPG, Buffer.alloc(8)]))].join(' · '), 'true · false · false');
    fs.writeFileSync(path.join(dir, 'pagina_003.jpg'), JPG);
    // (fase 2) Los topes al leer un ZIP: se miran en el índice, antes de descomprimir nada; pasado eso no se revisa
    const zipGrande = zip([{ nombre: '001.jpg', datos: JPG, tamDeclarado: 300 * 1024 ** 2 }]);
    const zipBomba = zip([{ nombre: '001.jpg', datos: Buffer.alloc(2 * 1024 ** 2), }], { comprimir: true });
    const zipMuchas = zip(Array.from({ length: 22 }, (_, i) => ({ nombre: `${i}.jpg`, datos: JPG, tamDeclarado: 199 * 1024 ** 2 })));
    eq('topes al leer un CBZ: una entrada de más de 200 MB, una que se inflaría más de 200 veces o más de 4 GB en total no se revisan (fase 2)',
      [integridad.leerZip(zipGrande), integridad.leerZip(zipBomba), integridad.leerZip(zipMuchas)].map(l => l.desconocido || l.roto || 'se revisó').join(' | '),
      'no lo reviso: la entrada 001.jpg ocuparía más de 200 MB | no lo reviso: la entrada 001.jpg se inflaría más de 200 veces | no lo reviso: lo descomprimido pasaría de 4 GB');
    const enorme = path.join(tmp, 'Serie 0009');
    fs.mkdirSync(enorme);
    for (const n of ['pagina_001.jpg', 'pagina_999999999.jpg']) fs.writeFileSync(path.join(enorme, n), JPG);
    const ve = await integridad.revisar(enorme, null);
    eq('una carpeta con un número enorme en un nombre (pagina_999999999.jpg): corta, sin armar una lista de millones (se corta en 1000)',
      `${ve.estado} · ${ve.faltan.length} · de la ${ve.faltan[0]} a la ${ve.faltan[999]}`, 'corto · 1000 · de la 2 a la 1001');

    // ── leer: por el nombre ──
    fs.writeFileSync(path.join(tmp, 'Otro 0002.cbr'), 'Rar!');
    eq('un CBR no lo sabe revisar (no lo da por roto), y lo que no está, no está',
      `${ver(await integridad.revisar(path.join(tmp, 'Otro 0002.cbr')))} | ${ver(await integridad.revisar(path.join(tmp, 'no-esta.cbz')))}`, 'desconocido (un CBR no lo sé revisar) | roto (no está)');
    // Más de 2 GB no entra en la memoria de una vez. (Un archivo disperso: dice medir 2 GB y no ocupa disco.)
    const grande = path.join(tmp, 'Grande 0001.cbz');
    let disperso = '';
    try { fs.writeFileSync(grande, ''); execFileSync('fsutil', ['sparse', 'setflag', grande], { stdio: 'ignore' }); fs.truncateSync(grande, 2 ** 31 + 1000); }
    catch (e) { disperso = ` (no se pudo armar el archivo disperso: ${e.message})`; }
    eq('un CBZ de más de 2 GB: no lo sé revisar (no lo da por roto)' + disperso, ver(await integridad.revisar(grande)), 'desconocido (es demasiado grande para revisarlo (más de 2 GB))');
    fs.rmSync(grande, { force: true });

    // ── Lo ya verificado ──
    const archivo = path.join(tmp, 'Serie 0002.cbz');
    fs.writeFileSync(archivo, cbz(4));
    const datos = path.join(tmp, 'verificados.json');
    const v1 = crearVerificados({ archivo: () => datos, PRUEBA: false });
    const r1 = await v1.revisar(archivo, 4), r2 = await v1.revisar(archivo, 4);
    eq('lo ya verificado: la segunda vez no se vuelve a leer', `${r1.estado} · ${r2.estado} · leídos ${v1.lecturas()}`, 'bien · bien · leídos 1');
    eq('  las páginas que debería tener se aplican cada vez (no se guarda el veredicto)', `${(await v1.revisar(archivo, 6)).estado} · leídos ${v1.lecturas()}`, 'corto · leídos 1');
    eq('  "revisar todo de nuevo" lo vuelve a leer', `${(await v1.revisar(archivo, 4, { deNuevo: true })).estado} · leídos ${v1.lecturas()}`, 'bien · leídos 2');
    fs.writeFileSync(archivo, cortado);
    eq('  si el archivo cambió (tamaño o fecha), se vuelve a leer', `${(await v1.revisar(archivo, 4)).estado} · leídos ${v1.lecturas()}`, 'roto · leídos 3');
    v1.escribir();
    const v2 = crearVerificados({ archivo: () => datos, PRUEBA: false });
    eq('  se recuerda entre una apertura y otra (verificados.json)', `${(await v2.revisar(archivo, 4)).estado} · leídos ${v2.lecturas()} · guardados ${v2.cuantos()}`, 'roto · leídos 0 · guardados 1');
    const v3 = crearVerificados({ archivo: () => datos, PRUEBA: true });
    eq('  en las pruebas del programa no se lee ni se escribe', `${v3.cuantos()}`, '0');
    // (revisión del 07-12-2026) Lo que no se pudo leer no se recuerda; lo recordado con otra regla no vale
    const tomado = path.join(tmp, 'Serie 0003.cbz');
    fs.writeFileSync(tomado, cbz(4));
    const ps = spawn('powershell', ['-NoProfile', '-Command', `$f=[System.IO.File]::Open('${tomado.replace(/'/g, "''")}','Open','Read','None'); Write-Output 'TOMADO'; Start-Sleep -Seconds 30`]);
    const termino = new Promise((res) => ps.on('exit', res));
    await new Promise((res, rej) => { ps.stdout.on('data', (d) => { if (String(d).includes('TOMADO')) res(); }); ps.on('error', rej); termino.then(() => rej(new Error('PowerShell terminó antes de tomar el archivo'))); });
    const conLlave = await v2.revisar(tomado, 4);
    ps.kill();
    await termino;
    const suelto = await v2.revisar(tomado, 4);
    eq('  tomado por otro programa mientras se revisa: no se sabe (no se da por roto) y no se recuerda; ya suelto, se vuelve a leer y está bien',
      `${ver(conLlave)} · ${ver(suelto)} · leídos ${v2.lecturas()}`, 'desconocido (no se pudo leer (EBUSY)) · bien · leídos 2');
    fs.writeFileSync(datos, JSON.stringify({ [path.resolve(archivo).toLowerCase()]: { firma: await integridad.firmaDe(archivo), lectura: { tipo: 'cbz', roto: '', desconocido: '', paginas: 4 } } }));
    const v4 = crearVerificados({ archivo: () => datos, PRUEBA: false });
    eq('  lo recordado con la regla de antes (sin la versión de la lectura) no vale: se vuelve a leer', `${(await v4.revisar(archivo, 4)).estado} · leídos ${v4.lecturas()}`, 'roto · leídos 1');
    const ren = path.join(tmp, 'Serie 0004');
    fs.mkdirSync(ren);
    for (const k of [1, 2, 3]) fs.writeFileSync(path.join(ren, `pagina_00${k}.jpg`), JPG);
    const antesDeRenombrar = await v4.revisar(ren, null);
    fs.renameSync(path.join(ren, 'pagina_003.jpg'), path.join(ren, 'pagina_005.jpg'));
    eq('  una carpeta con una página renombrada (pagina_003 → pagina_005: mismos tamaños, mismas fechas) se vuelve a leer',
      `${ver(antesDeRenombrar)} · ${ver(await v4.revisar(ren, null))} · leídos ${v4.lecturas()}`, 'bien · corto (le faltan las páginas 3, 4) · leídos 3');

    // ── El crudo ──
    const base = path.join(tmp, 'datos');
    const crudo = crearCrudo({ base: () => base });
    const cap = crudo.carpetaDe({ sitio: 'sitio.example', serie: 'Una: serie / rara?', capitulo: '7' });
    eq('el crudo: una carpeta por capítulo, con un nombre que Windows acepta', path.relative(base, cap).split(path.sep).join('/'), 'cache/sitio.example/Una_ serie _ rara_/7');
    const u1 = 'https://sitio.example/img/7/1.jpg', u2 = 'https://sitio.example/img/7/2.jpg';
    eq('  sin su carpeta no guarda (la crea crudo.json al empezar el capítulo): una página que llega tarde no la vuelve a crear',
      `${await crudo.guardar(cap, u1, JPG)} · ${fs.existsSync(cap)}`, 'false · false');
    crudo.anotar(cap, { url: 'https://sitio.example/leer/7/', estado: 'bajando', esperadas: 2 });
    await crudo.guardar(cap, u1, JPG);
    eq('  guarda una página y la devuelve igual; la que no guardó no la tiene', `${crudo.tiene(cap, u1)} · ${(await crudo.leer(cap, u1)).equals(JPG)} · ${crudo.tiene(cap, u2)} · ${await crudo.leer(cap, u2)} · ${crudo.cuantas(cap)}`, 'true · true · false · null · 1');
    eq('  afuera de su carpeta no lee ni escribe', `${await crudo.guardar(tmp, u1, JPG)} · ${await crudo.leer(tmp, u1)} · ${crudo.borrar(tmp)}`, 'false · null · 0');
    eq('  lo que sabe del capítulo (crudo.json)', `${crudo.leerManifiesto(cap).estado} · ${crudo.leerManifiesto(cap).esperadas} · ${!!crudo.leerManifiesto(cap).usado}`, 'bajando · 2 · true');
    await crudo.guardar(cap, u2, JPG);
    eq('  quitar saca una página (una que no sirvió: el próximo intento la vuelve a pedir)', `${await crudo.quitar(cap, u2)} · ${crudo.tiene(cap, u2)} · ${crudo.cuantas(cap)}`, 'true · false · 1');
    const otro = crudo.carpetaDe({ sitio: 'sitio.example', serie: 'Otra', capitulo: '1' });
    crudo.anotar(otro, { estado: 'incompleto' });
    await crudo.guardar(otro, u2, JPG);
    eq('  lo que ocupa', `${crudo.tamano().capitulos} capítulos · ${crudo.tamano().bytes === 2 * JPG.length + fs.statSync(path.join(cap, 'crudo.json')).size + fs.statSync(path.join(otro, 'crudo.json')).size}`, '2 capítulos · true');
    const protegido = (c) => c.manifiesto.estado === 'incompleto';
    const hoy = crudo.barrer({ viejos: true, protegido });
    eq('el barrido de los 30 días: lo usado hace poco no se toca', `${hoy.borrados} borrados · ${hoy.quedan} quedan`, '0 borrados · 2 quedan');
    const despues = crudo.barrer({ viejos: true, protegido, ahora: Date.now() + (DIAS + 1) * 86400000 });
    eq(`  a los ${DIAS + 1} días se borra, salvo lo protegido (un capítulo incompleto o en la cola)`, `${despues.borrados} borrado · ${despues.quedan} queda · ${fs.existsSync(cap)} · ${fs.existsSync(otro)}`, '1 borrado · 1 queda · false · true');
    eq('  y no deja carpetas vacías de la serie ni del sitio', fs.existsSync(path.dirname(cap)), false);
    crudo.borrar(otro);
    eq('borrar el último capítulo deja la carpeta del crudo sin nada adentro', fs.readdirSync(path.join(base, 'cache')).length, 0);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

// Para correrlas solas con Node: node -e "require('./tests/integridad').solo()"
async function solo() {
  let fallas = 0;
  const eq = (etiqueta, obtenido, esperado) => {
    const g = typeof obtenido === 'string' ? obtenido : JSON.stringify(obtenido), w = typeof esperado === 'string' ? esperado : JSON.stringify(esperado);
    if (g !== w) fallas++;
    console.log((g === w ? 'OK   ' : 'FALLA') + ' ' + etiqueta + ' → ' + g + (g === w ? '' : '   (esperado: ' + w + ')'));
  };
  await probarIntegridad(eq);
  console.log(fallas ? `${fallas} FALLA(S)` : 'todo bien');
  process.exitCode = fallas ? 1 : 0;
}

// (integridad y JPG también los usa prueba.js: se piden por acá para que tests/seccion.js, que copia prueba.js a
// otra carpeta, los encuentre igual)
module.exports = { probarIntegridad, solo, zip, cbz, pdf, integridad, JPG };
