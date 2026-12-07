// Pruebas en Node de lo que la 0.12.0 sumó para no perder trabajo, sin ventanas ni sitio:
//   · integridad.js: un CBZ, un PDF o una carpeta de imágenes leídos por dentro (entero, cortado, con una
//     entrada dañada, comprimido, cifrado, ZIP64, con páginas de menos);
//   · verificados.js: lo ya leído no se vuelve a leer si el archivo no cambió (y se recuerda entre aperturas);
//   · crudo.js: las páginas de un capítulo mientras se baja (guardar, leer, borrar y el barrido de 30 días).
// Las corre tests/prueba.js (probarIntegridad); también solas: electron tests/integridad.js no hace falta,
// alcanza con un Node que tenga zlib.crc32 (22.2 o más nuevo): node -e "require('./tests/integridad').solo()"
const fs = require('fs'), os = require('os'), path = require('path'), zlib = require('zlib');
const integridad = require('../src/integridad.js');
const { crearCrudo, DIAS } = require('../src/crudo.js');
const { crearVerificados } = require('../src/verificados.js');

const JPG = fs.readFileSync(path.join(__dirname, '..', '..', 'tests', 'fixtures', 'pagina.jpg'));

// Un ZIP armado a mano: entradas guardadas tal cual (o comprimidas), con su índice al final
function zip(entradas, { comprimir = false, cifrado = false, zip64 = false } = {}) {
  const locales = [], centrales = [];
  let pos = 0;
  for (const { nombre, datos } of entradas) {
    const n = Buffer.from(nombre, 'utf8'), metodo = comprimir ? 8 : 0;
    const guardado = comprimir ? zlib.deflateRawSync(datos) : datos, crc = zlib.crc32(datos) >>> 0, flags = (cifrado ? 1 : 0) | 0x800;
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(flags, 6); local.writeUInt16LE(metodo, 8);
    local.writeUInt32LE(crc, 14); local.writeUInt32LE(guardado.length, 18); local.writeUInt32LE(datos.length, 22); local.writeUInt16LE(n.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(20, 4); central.writeUInt16LE(20, 6); central.writeUInt16LE(flags, 8); central.writeUInt16LE(metodo, 10);
    central.writeUInt32LE(crc, 16); central.writeUInt32LE(guardado.length, 20); central.writeUInt32LE(datos.length, 24); central.writeUInt16LE(n.length, 28);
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

    // ── Carpeta de imágenes ──
    const dir = path.join(tmp, 'Serie 0001');
    fs.mkdirSync(dir);
    for (const k of [1, 2, 4]) fs.writeFileSync(path.join(dir, `pagina_00${k}.jpg`), JPG);
    eq('carpeta de imágenes con un salto en la numeración: está corta, y dice cuál falta', ver(await integridad.revisar(dir, null)), 'corto (le falta la página 3)');
    fs.writeFileSync(path.join(dir, 'pagina_003.jpg'), JPG);
    eq('  completa', `${ver(await integridad.revisar(dir, null))} · con 6 esperadas: ${ver(await integridad.revisar(dir, 6))}`, 'bien · con 6 esperadas: corto (le faltan las páginas 5, 6)');
    fs.writeFileSync(path.join(dir, 'pagina_002.jpg'), '<html>no es una imagen</html>');
    eq('  una imagen que no es una imagen: rota', ver(await integridad.revisar(dir, 4)), 'roto (la imagen pagina_002.jpg está dañada)');

    // ── leer: por el nombre ──
    fs.writeFileSync(path.join(tmp, 'Otro 0002.cbr'), 'Rar!');
    eq('un CBR no lo sabe revisar (no lo da por roto), y lo que no está, no está',
      `${ver(await integridad.revisar(path.join(tmp, 'Otro 0002.cbr')))} | ${ver(await integridad.revisar(path.join(tmp, 'no-esta.cbz')))}`, 'desconocido (un CBR no lo sé revisar) | roto (no está)');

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

    // ── El crudo ──
    const base = path.join(tmp, 'datos');
    const crudo = crearCrudo({ base: () => base });
    const cap = crudo.carpetaDe({ sitio: 'sitio.example', serie: 'Una: serie / rara?', capitulo: '7' });
    eq('el crudo: una carpeta por capítulo, con un nombre que Windows acepta', path.relative(base, cap).split(path.sep).join('/'), 'cache/sitio.example/Una_ serie _ rara_/7');
    const u1 = 'https://sitio.example/img/7/1.jpg', u2 = 'https://sitio.example/img/7/2.jpg';
    await crudo.guardar(cap, u1, JPG);
    eq('  guarda una página y la devuelve igual; la que no guardó no la tiene', `${crudo.tiene(cap, u1)} · ${(await crudo.leer(cap, u1)).equals(JPG)} · ${crudo.tiene(cap, u2)} · ${await crudo.leer(cap, u2)} · ${crudo.cuantas(cap)}`, 'true · true · false · null · 1');
    eq('  afuera de su carpeta no lee ni escribe', `${await crudo.guardar(tmp, u1, JPG)} · ${await crudo.leer(tmp, u1)} · ${crudo.borrar(tmp)}`, 'false · null · 0');
    crudo.anotar(cap, { url: 'https://sitio.example/leer/7/', estado: 'bajando', esperadas: 2 });
    eq('  lo que sabe del capítulo (crudo.json)', `${crudo.leerManifiesto(cap).estado} · ${crudo.leerManifiesto(cap).esperadas} · ${!!crudo.leerManifiesto(cap).usado}`, 'bajando · 2 · true');
    const otro = crudo.carpetaDe({ sitio: 'sitio.example', serie: 'Otra', capitulo: '1' });
    await crudo.guardar(otro, u2, JPG);
    crudo.anotar(otro, { estado: 'incompleto' });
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
