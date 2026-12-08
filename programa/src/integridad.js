/**
 * Integridad de lo guardado (0.12.0): abre un CBZ, un PDF o una carpeta de imágenes y dice si está
 * entero. Lo usan el final de cada capítulo (antes de borrar el crudo o de sacarle el sufijo), el
 * salteo (un archivo roto no se saltea) y "Revisar carpeta".
 *
 * Va en dos pasos, para que lo ya verificado se pueda recordar (verificados.js):
 *   leer(ruta)                 lo que el archivo es por sí mismo: { tipo, roto, desconocido, paginas,
 *                              declaradas, web, numeros } (no depende de cuántas páginas debería tener)
 *   veredicto(lectura, n)      con las páginas que debería tener (si se saben): { estado, paginas,
 *                              esperadas, detalle, faltan, web }
 *   revisar(ruta, n)           los dos juntos
 *   estado   'bien'        se lee entero y tiene las páginas que debería (o no se sabe cuántas)
 *            'roto'        no se lee entero: cortado, una entrada con el CRC mal, sin su final
 *            'corto'       se lee entero, pero tiene menos páginas de las que debería
 *            'desconocido' un formato que no se sabe revisar (RAR, ZIP64, cifrado), uno de más de 2 GB, o algo que
 *                          ahora no se puede leer (tomado por otro programa, Drive sin conexión): no se toma por
 *                          roto. Lo que no se pudo leer lleva `noLeido` y no se recuerda (verificados.js).
 * Sin dependencias: Node (zlib) y nada más, para poder probarlo suelto.
 */
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const { MAX_LENGTH } = require('buffer').constants;

const IMAGEN_RE = /\.(?:jpe?g|jpe|jfif|png|gif|webp|avif|bmp|svg|jxl|tiff?|heic|heif)$/i;
// Las que cabeceraDeImagen sabe reconocer: una entrada o una página con esa extensión tiene que empezar como
// una imagen (las otras, como .jxl o .tif, cuentan sin mirarlas)
const CABECERA_CONOCIDA_RE = /\.(?:jpe?g|jpe|jfif|png|gif|webp|avif|bmp|svg)$/i;
// Lo que agrega el "Comprimir" de macOS (__MACOSX/, ._nombre): no son páginas
const SOBRA_RE = /(^|\/)(?:__MACOSX\/|\._)/;
const PAGINA_SUELTA_RE = /^pagina_(\d+)\.[a-z0-9]+$/i;
const crc32 = (b) => zlib.crc32(b) >>> 0;
// (fase 2) Lo más que se acepta al leer un ZIP (los mismos de la extensión, offscreen.js): descomprimido, 4 GB en total y
// 200 MB por entrada, y una entrada no más de 200 veces lo comprimido (eso, desde 1 MB). Pasado eso no se lee: "desconocido".
const ZIP_TOPE_TOTAL = 4 * 1024 ** 3, ZIP_TOPE_ENTRADA = 200 * 1024 ** 2, ZIP_TOPE_RELACION = 200, ZIP_RELACION_DESDE = 1024 ** 2;

// ── ZIP / CBZ ────────────────────────────────────────
// Los datos de una entrada: guardada tal cual (0) o comprimida (8). Otra cosa, null (no se sabe leer).
// Comprimida, no puede crecer más que lo que dice el índice (`tam`): un ZIP armado para inflarse sin fin no llena
// la memoria, tira un error (y la entrada cuenta como dañada).
function datosDe(buf, desde, comprimido, metodo, tam) {
  const crudo = buf.subarray(desde, desde + comprimido);
  if (metodo === 0) return crudo;
  if (metodo === 8) return zlib.inflateRawSync(crudo, { maxOutputLength: Math.min(Math.max(1, tam), MAX_LENGTH) });
  return null;
}

// Recorre las entradas desde el principio, por sus cabeceras locales: sirve para un ZIP cortado (al
// que le falta el índice del final). Se detiene en la primera que no está entera.
function porCabeceras(buf) {
  const entradas = [];
  let p = 0, cortado = false;
  while (p + 30 <= buf.length && buf.readUInt32LE(p) === 0x04034b50) {
    const flags = buf.readUInt16LE(p + 6), metodo = buf.readUInt16LE(p + 8), crc = buf.readUInt32LE(p + 14);
    const comprimido = buf.readUInt32LE(p + 18), tam = buf.readUInt32LE(p + 22), nLen = buf.readUInt16LE(p + 26), xLen = buf.readUInt16LE(p + 28);
    if (flags & 0x08) break;                       // el tamaño va después de los datos: no se puede seguir así
    const desde = p + 30 + nLen + xLen;
    if (desde + comprimido > buf.length) { cortado = true; break; }
    const nombre = buf.toString(flags & 0x800 ? 'utf8' : 'latin1', p + 30, p + 30 + nLen);
    entradas.push({ nombre, flags, metodo, crc, comprimido, tam, desde });
    p = desde + comprimido;
  }
  if (p + 4 <= buf.length && buf.readUInt32LE(p) !== 0x02014b50 && buf.readUInt32LE(p) !== 0x04034b50) cortado = true;
  if (p + 4 > buf.length) cortado = true;
  return { entradas, cortado };
}

// El índice del final (el directorio central): la fuente de verdad de un ZIP entero
function porIndice(buf) {
  let fin = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 22 - 65535); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) { fin = i; break; }
  }
  if (fin < 0) return { sinIndice: true };
  const total = buf.readUInt16LE(fin + 10), tamIndice = buf.readUInt32LE(fin + 12), inicio = buf.readUInt32LE(fin + 16);
  if (total === 0xFFFF || inicio === 0xFFFFFFFF || tamIndice === 0xFFFFFFFF) return { desconocido: 'es un ZIP64 (no sé revisarlo)' };
  if (inicio + tamIndice > fin) return { roto: 'el índice del ZIP no cierra' };
  const entradas = [];
  let p = inicio;
  for (let k = 0; k < total; k++) {
    if (p + 46 > fin || buf.readUInt32LE(p) !== 0x02014b50) return { roto: 'el índice del ZIP está roto' };
    const flags = buf.readUInt16LE(p + 8), metodo = buf.readUInt16LE(p + 10), crc = buf.readUInt32LE(p + 16);
    const comprimido = buf.readUInt32LE(p + 20), tam = buf.readUInt32LE(p + 24), nLen = buf.readUInt16LE(p + 28);
    const xLen = buf.readUInt16LE(p + 30), cLen = buf.readUInt16LE(p + 32), local = buf.readUInt32LE(p + 42);
    const nombre = buf.toString(flags & 0x800 ? 'utf8' : 'latin1', p + 46, p + 46 + nLen);
    if (local + 30 > buf.length || buf.readUInt32LE(local) !== 0x04034b50) return { roto: `la entrada ${nombre} no está donde dice el índice` };
    const nLenLocal = buf.readUInt16LE(local + 26), xLenLocal = buf.readUInt16LE(local + 28);
    // La cabecera adonde apunta tiene que ser la de esa entrada (el mismo nombre): si no, el índice lleva a otra, y
    // con páginas iguales hasta el CRC daría. (Salvo que el ZIP esconda los nombres de las cabeceras: bit 13.)
    if (!(flags & 0x2000) && (local + 30 + nLenLocal > buf.length || !buf.subarray(local + 30, local + 30 + nLenLocal).equals(buf.subarray(p + 46, p + 46 + nLen)))) {
      return { roto: `la entrada ${nombre} no coincide con su cabecera` };
    }
    const desde = local + 30 + nLenLocal + xLenLocal;
    if (desde + comprimido > buf.length) return { roto: `la entrada ${nombre} está cortada` };
    entradas.push({ nombre, flags, metodo, crc, comprimido, tam, desde });
    p += 46 + nLen + xLen + cLen;
  }
  return { entradas };
}

// ¿Está entera la entrada? true; 'crc' si los datos, su largo o su CRC no dan; 'imagen' si el CRC da pero una
// imagen de un formato conocido no empieza como imagen (la página de error de un sitio guardada en lugar de la
// imagen: el CRC es el de lo que se guardó, y da); null si no se sabe (cifrada, otro método)
function entradaEntera(buf, e) {
  if (e.flags & 0x01) return null;
  let datos;
  try { datos = datosDe(buf, e.desde, e.comprimido, e.metodo, e.tam); } catch { return 'crc'; }
  if (!datos) return null;
  if (datos.length !== e.tam || crc32(datos) !== e.crc) return 'crc';
  if (CABECERA_CONOCIDA_RE.test(e.nombre) && !SOBRA_RE.test(e.nombre) && !cabeceraDeImagen(datos)) return 'imagen';
  return true;
}

const desescapar = (s) => String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
function comicInfoDe(buf, e) {
  try {
    const x = datosDe(buf, e.desde, e.comprimido, e.metodo, e.tam).toString('utf8');
    const tag = (n) => { const m = x.match(new RegExp(`<${n}>([\\s\\S]*?)</${n}>`)); return m ? desescapar(m[1].trim()) : ''; };
    return { paginas: parseInt(tag('PageCount'), 10) || null, web: tag('Web') };
  } catch { return null; }
}

// Lo que un ZIP es por sí mismo: { tipo, roto, desconocido, paginas (las imágenes enteras), declaradas
// (el PageCount de su ComicInfo.xml), web (la dirección del capítulo, si la dice) }
function leerZip(buf) {
  // Un RAR o un 7z con extensión de ZIP (pasa con los cómics): no se sabe revisar, no está roto
  if (buf.length >= 6 && buf.toString('latin1', 0, 6) === 'Rar!\x1a\x07') return { tipo: 'cbz', roto: '', desconocido: 'es un RAR con extensión de ZIP (no lo sé revisar)', paginas: null };
  if (buf.length >= 6 && buf.readUInt32BE(0) === 0x377ABCAF && buf.readUInt16BE(4) === 0x271C) return { tipo: 'cbz', roto: '', desconocido: 'es un 7z con extensión de ZIP (no lo sé revisar)', paginas: null };
  const idx = porIndice(buf);
  if (idx.desconocido) return { tipo: 'cbz', roto: '', desconocido: idx.desconocido, paginas: null };
  let entradas, roto = idx.roto || '';
  if (idx.entradas) entradas = idx.entradas;
  else {
    const c = porCabeceras(buf);
    entradas = c.entradas;
    // (sin índice: si empieza como un ZIP, le falta el final; si ni siquiera empieza así, no es un ZIP)
    const empieza = buf.length >= 4 && buf.readUInt32LE(0) === 0x04034b50;
    roto = roto || (!empieza ? 'no es un ZIP' : 'está cortado: le falta el final');
  }
  if (!entradas.length && roto) return { tipo: 'cbz', roto, desconocido: '', paginas: 0 };
  // (fase 2) Los topes, antes de descomprimir nada
  let total = 0;
  for (const e of entradas) {
    total += e.tam;
    const tope = e.tam > ZIP_TOPE_ENTRADA ? `la entrada ${e.nombre} ocuparía más de 200 MB`
      : total > ZIP_TOPE_TOTAL ? 'lo descomprimido pasaría de 4 GB'
      : e.metodo === 8 && e.tam >= ZIP_RELACION_DESDE && e.tam > e.comprimido * ZIP_TOPE_RELACION ? `la entrada ${e.nombre} se inflaría más de 200 veces` : '';
    if (tope) return { tipo: 'cbz', roto: '', desconocido: `no lo reviso: ${tope}`, paginas: null };
  }
  const malas = [], noImagenes = [], vistas = new Set();
  let info = null, sinSaber = 0, sinSaberImg = 0, enteras = 0;
  for (const e of entradas) {
    const esImagen = IMAGEN_RE.test(e.nombre) && !SOBRA_RE.test(e.nombre);
    const ok = entradaEntera(buf, e);
    if (ok === null) { sinSaber++; if (esImagen) sinSaberImg++; continue; }
    if (/(^|\/)comicinfo\.xml$/i.test(e.nombre)) { if (ok === true) info = comicInfoDe(buf, e); else malas.push(e.nombre); continue; }
    if (ok === 'imagen') { noImagenes.push(e.nombre); continue; }
    if (ok !== true) { malas.push(e.nombre); continue; }
    if (esImagen && !vistas.has(e.nombre)) { vistas.add(e.nombre); enteras++; }      // (un nombre repetido es la misma página)
  }
  // (con alguna imagen que no se sabe leer, la cuenta de páginas no vale: no se sabe, si no hay nada roto)
  if (sinSaber && (!enteras || sinSaberImg) && !malas.length && !noImagenes.length) return { tipo: 'cbz', roto: '', desconocido: 'sus entradas están cifradas o comprimidas de una forma que no sé leer', paginas: null };
  const base = { tipo: 'cbz', desconocido: '', paginas: enteras, declaradas: (info && info.paginas) || null, web: (info && info.web) || '' };
  const danos = [];
  if (malas.length) danos.push(`${malas.length === 1 ? `la entrada ${malas[0]} está dañada` : `${malas.length} entradas están dañadas`} (su CRC no da)`);
  if (noImagenes.length) danos.push(noImagenes.length === 1 ? `la entrada ${noImagenes[0]} no es una imagen` : `${noImagenes.length} entradas no son imágenes`);
  if (danos.length) return { ...base, roto: danos.join(' · ') + (roto ? ` · ${roto}` : '') };
  if (roto) return { ...base, roto: roto + (enteras ? ` · ${enteras} ${enteras === 1 ? 'página entera' : 'páginas enteras'}` : '') };
  if (!enteras) return { ...base, roto: 'no tiene ninguna imagen' };
  return { ...base, roto: '' };
}

// Las imágenes que se leen bien de un CBZ, con sus datos: { nombre, datos }[] en orden
function imagenesDeZip(buf) {
  const idx = porIndice(buf);
  const entradas = idx.entradas || porCabeceras(buf).entradas;
  const out = [], vistas = new Set();
  for (const e of entradas) {
    if (!IMAGEN_RE.test(e.nombre) || SOBRA_RE.test(e.nombre) || vistas.has(e.nombre) || entradaEntera(buf, e) !== true) continue;
    vistas.add(e.nombre);
    out.push({ nombre: e.nombre, datos: Buffer.from(datosDe(buf, e.desde, e.comprimido, e.metodo, e.tam)) });
  }
  return out.sort((a, b) => a.nombre.localeCompare(b.nombre, 'en', { numeric: true }));
}

// ── PDF ──────────────────────────────────────────────
// Que empiece como un PDF, que tenga su final (%%EOF), que el índice (xref) esté donde dice y que cada
// objeto que nombra esté en su lugar. Las páginas: el /Count del árbol de páginas. Un PDF de otro
// programa que guarda el índice comprimido (xref stream) se revisa por encima: el final y el /Count si
// se ve; si no se ve, `paginas` queda null.
// (Con lo que aceptan los lectores de PDF: basura antes de %PDF- dentro del primer KB, con los desplazamientos
// contados desde el archivo o desde %PDF-; ceros, espacios o un Ctrl-Z después de %%EOF; renglones que terminan
// en un CR solo; filas del índice de 19 o 21 bytes en vez de 20; un desplazamiento que apunta a uno o dos
// espacios o saltos de renglón antes del objeto; y el índice en varias partes, o en varias secciones, una por
// cada vez que se guardó encima, encadenadas con /Prev.)
const OBJETO_RE = /^\s{0,2}(\d+)\s+(\d+)\s+obj\b/;
const FINAL_RE = /%%EOF[\s\0\x1a]*$/;
const STARTXREF_RE = /startxref\s+(\d+)\s+%%EOF[\s\0\x1a]*$/;
const PARTE_RE = /^\s*(\d+)\s+(\d+)[ \t]*(?:\r\n|\r|\n)/;            // "primero cuántos", al empezar cada parte
const FILA_RE = /^(\d{10}) (\d{5}) ([nf])(?: ?\r\n| ?\r| ?\n)/;       // "0000000015 00000 n", con su fin de renglón
const SECCIONES = 64;                                                // las que se siguen por /Prev, como mucho

// Una sección del índice clásico, desde su "xref": cada parte, y en cada fila en uso, que el objeto empiece
// en su lugar con "k g obj". Devuelve { roto } o { fin } (dónde termina: ahí empieza su trailer).
function seccionDelIndice(buf, desde, base) {
  const texto = (i, n) => buf.toString('latin1', i, Math.min(buf.length, i + n));
  const enSuLugar = (donde, k, gen) => (base ? [donde, donde + base] : [donde]).some((d) => {
    const o = OBJETO_RE.exec(texto(d, 40));
    return !!o && +o[1] === k && +o[2] === gen;
  });
  let p = desde + 4, partes = 0;
  for (let m; (m = PARTE_RE.exec(texto(p, 64))); partes++) {
    const primero = +m[1], cuantos = +m[2];
    p += m[0].length;
    for (let k = 0; k < cuantos; k++) {
      const f = FILA_RE.exec(texto(p, 21));
      if (!f) return { roto: 'el índice está cortado' };
      p += f[0].length;
      if (f[3] === 'n' && !enSuLugar(+f[1], primero + k, +f[2])) return { roto: `el objeto ${primero + k} no está donde dice el índice` };
    }
  }
  return partes ? { fin: p } : { roto: 'el índice está roto' };
}

function leerPdf(buf) {
  const mal = (roto) => ({ tipo: 'pdf', roto, desconocido: '', paginas: null });
  const base = buf.length < 32 ? -1 : buf.subarray(0, 1024).indexOf('%PDF-');
  if (base < 0) return mal('no empieza como un PDF');
  const cola = buf.toString('latin1', Math.max(0, buf.length - 1024));
  if (!FINAL_RE.test(cola)) return mal('está cortado: le falta el final');
  const sx = cola.match(STARTXREF_RE);
  if (!sx || +sx[1] >= buf.length) return mal('el índice apunta afuera del archivo');
  // Lo que hay en un desplazamiento (contado desde el archivo o, si hay basura antes, desde %PDF-)
  const dondeEmpieza = (x, re) => (base ? [x, x + base] : [x]).find((d) => d < buf.length && re.test(buf.toString('latin1', d, d + 32)));
  const xref = dondeEmpieza(+sx[1], /^(?:xref\s|\d+\s+\d+\s+obj\b)/);
  if (xref === undefined) return mal('el índice no está donde dice');
  if (buf.toString('latin1', xref, xref + 4) === 'xref') {
    // Índice clásico: "xref / 0 N / 0000000000 65535 f / 0000000015 00000 n …", sección por sección: la última
    // y, por el /Prev de cada trailer, las de antes (en un PDF guardado encima, lo que no cambió sigue ahí)
    const vistas = new Set();
    for (let x = xref; x !== undefined && !vistas.has(x) && vistas.size < SECCIONES;) {
      vistas.add(x);
      const s = seccionDelIndice(buf, x, base);
      if (s.roto) return mal(s.roto);
      const trailer = /^\s*trailer\b([\s\S]{0,4000}?)(?:startxref\b|$)/.exec(buf.toString('latin1', s.fin, s.fin + 4096));
      const prev = trailer && /\/Prev\s+(\d+)/.exec(trailer[1]);
      x = prev ? dondeEmpieza(+prev[1], /^xref\s/) : undefined;
    }
  }
  // Las páginas: el /Count más grande de los /Type /Pages (el de la raíz), si se ve
  let paginas = null;
  if (buf.length < 400 * 1024 * 1024) {
    const texto = buf.toString('latin1');
    const re = /\/Type\s*\/Pages\b[^>]*?\/Count\s+(\d+)|\/Count\s+(\d+)[^>]*?\/Type\s*\/Pages\b/g;
    let m;
    while ((m = re.exec(texto))) paginas = Math.max(paginas || 0, +(m[1] || m[2]));
  }
  return { tipo: 'pdf', roto: '', desconocido: '', paginas };
}

// ── Carpeta de imágenes sueltas (pagina_001.jpg…) ────
// El número de cada imagen es el de su página en el capítulo: un salto en la numeración es una página
// que falta. Cada imagen tiene que empezar como una imagen de verdad.
// ¿Es un SVG? Lo mismo que mira el armador (esSvg de offscreen.js): los primeros 1024 bytes como texto. El
// armador lo convierte antes de escribir, pero en el crudo queda tal como llegó (una página dibujada de fondo).
function esSvg(b) {
  const t = b.toString('utf8', 0, Math.min(b.length, 1024)).replace(/^﻿/, '').trimStart();
  return /^<svg[\s>]/i.test(t) || /^<!DOCTYPE svg/i.test(t) || (/^<\?xml/i.test(t) && /<svg[\s>]/i.test(t));
}
function cabeceraDeImagen(b) {
  if (!Buffer.isBuffer(b)) b = Buffer.from(b.buffer, b.byteOffset, b.byteLength);
  if (b.length < 12) return false;
  if (b[0] === 0xFF && b[1] === 0xD8) return true;                                           // JPG
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4E && b[3] === 0x47) return true;          // PNG
  if (b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46) return true;                          // GIF
  if (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return b.readUInt32LE(4) + 8 <= b.length;   // WebP, entero
  if (b.toString('latin1', 4, 8) === 'ftyp') return true;                                    // AVIF
  if (b[0] === 0x42 && b[1] === 0x4D) return true;                                           // BMP
  return esSvg(b);                                                                           // SVG
}
// (fase 2) ¿La imagen está cortada? Donde el formato dice dónde termina, lo mismo que mira el armador
// (imagenCortada de offscreen.js): un JPEG termina con FFD9 (se busca en su último KB, por si trae relleno), un PNG
// con su IEND; un WebP más corto que lo que dice su cabecera ya no pasa cabeceraDeImagen. Los demás no se miran.
function imagenCortada(b) {
  const cola = b.subarray(Math.max(0, b.length - 1024));
  if (b.length >= 3 && b[0] === 0xFF && b[1] === 0xD8 && b[2] === 0xFF) { for (let i = cola.length - 2; i >= 0; i--) if (cola[i] === 0xFF && cola[i + 1] === 0xD9) return false; return true; }
  if (b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4E && b[3] === 0x47) return !cola.includes(Buffer.from('IEND', 'latin1'));
  return false;
}
// (fase 2) `cortadas`: los números de las páginas que están cortadas. No hacen roto la carpeta acá: el veredicto
// decide, porque una página que el sitio mismo sirve cortada se aceptó así al bajarla ("cortada en el sitio").
async function leerCarpetaDeImagenes(dir) {
  let nombres = [];
  try { nombres = (await fs.promises.readdir(dir)).filter(n => PAGINA_SUELTA_RE.test(n)); }
  catch (e) { return { tipo: 'imgs', roto: '', desconocido: `no se pudo leer la carpeta (${e.code || e.message})`, paginas: null, numeros: [], noLeido: true }; }
  const numeros = [], malas = [], sinLeer = [], cortadas = [];
  for (const n of nombres) {
    let b;
    try { b = await fs.promises.readFile(path.join(dir, n)); }
    catch (e) { if (e.code !== 'ENOENT') sinLeer.push(n); continue; }        // (una que se borró recién no está, y nada más)
    // (una de un formato que no se sabe reconocer, como .jxl o .tif, cuenta sin mirarla)
    const ok = cabeceraDeImagen(b) || (b.length > 0 && IMAGEN_RE.test(n) && !CABECERA_CONOCIDA_RE.test(n));
    if (ok) { numeros.push(+n.match(PAGINA_SUELTA_RE)[1]); if (imagenCortada(b)) cortadas.push(+n.match(PAGINA_SUELTA_RE)[1]); } else malas.push(n);
  }
  const unicos = [...new Set(numeros)].sort((a, b) => a - b);        // (pagina_001.jpg y pagina_001.png son la misma página)
  const base = { tipo: 'imgs', desconocido: '', paginas: unicos.length, numeros: unicos, cortadas: [...new Set(cortadas)].sort((a, b) => a - b) };
  if (malas.length) return { ...base, roto: malas.length === 1 ? `la imagen ${malas[0]} está dañada` : `${malas.length} imágenes están dañadas` };
  // (no poder leer una no es que esté dañada: no se sabe cómo está, y no se recuerda)
  if (sinLeer.length) return { ...base, desconocido: `no se pudo leer ${sinLeer.length === 1 ? 'la imagen ' + sinLeer[0] : sinLeer.length + ' imágenes'}`, paginas: null, roto: '', noLeido: true };
  if (!nombres.length) return { ...base, roto: 'no tiene ninguna imagen' };
  return { ...base, roto: '' };
}

// ── Para cualquier cosa guardada ─────────────────────
// `ruta`: un .cbz, .zip, .pdf, .cbr o la carpeta de imágenes de un capítulo.
async function leer(ruta) {
  let st;
  try { st = await fs.promises.stat(ruta); } catch { return { tipo: 'otro', roto: 'no está', desconocido: '', paginas: null }; }
  if (st.isDirectory()) return leerCarpetaDeImagenes(ruta);
  const ext = path.extname(ruta).toLowerCase();
  if (ext === '.cbr' || ext === '.rar' || ext === '.epub' || ext === '.cb7') return { tipo: 'otro', roto: '', desconocido: `un ${ext.slice(1).toUpperCase()} no lo sé revisar`, paginas: null };
  if (ext !== '.pdf' && ext !== '.cbz' && ext !== '.zip') return { tipo: 'otro', roto: '', desconocido: 'no sé revisar este tipo de archivo', paginas: null };
  let buf;
  try { buf = await fs.promises.readFile(ruta); } catch (e) {
    const tipo = ext === '.pdf' ? 'pdf' : 'cbz';
    if (e.code === 'ENOENT') return { tipo, roto: 'no está', desconocido: '', paginas: null };
    // (más de 2 GB no entra en la memoria de una vez: no se sabe revisar, no está roto)
    if (e.code === 'ERR_FS_FILE_TOO_LARGE' || e instanceof RangeError) return { tipo, roto: '', desconocido: 'es demasiado grande para revisarlo (más de 2 GB)', paginas: null };
    // (tomado por otro programa, sin permiso, Drive sin conexión: no se sabe cómo está, y no se recuerda)
    return { tipo, roto: '', desconocido: `no se pudo leer (${e.code || e.message})`, paginas: null, noLeido: true };
  }
  return ext === '.pdf' ? leerPdf(buf) : leerZip(buf);
}

// El veredicto, con las páginas que debería tener (`esperadas`; si no se saben, las que diga el archivo:
// el PageCount de un CBZ, o la última página de una carpeta de imágenes). (fase 2) `aceptadas`: las páginas que
// el sitio sirve cortadas y se aceptaron así al bajarlas (el registro las anota): una cortada que no está ahí, rompe.
function veredicto(l, esperadas, aceptadas = []) {
  const n = Number.isFinite(esperadas) && esperadas > 0 ? esperadas : null;
  if (l.desconocido) return { estado: 'desconocido', paginas: null, esperadas: n, detalle: l.desconocido, faltan: [], web: l.web || '' };
  const cortadas = (l.cortadas || []).filter(k => !(aceptadas || []).includes(k));
  if (cortadas.length && !l.roto) l = { ...l, roto: cortadas.length === 1 ? `la página ${cortadas[0]} está cortada` : `las páginas ${cortadas.slice(0, 8).join(', ')}${cortadas.length > 8 ? '…' : ''} están cortadas` };
  let debe = n, faltan = [];
  if (l.tipo === 'cbz' && !debe) debe = l.declaradas || null;
  if (l.tipo === 'imgs') {
    const tengo = new Set(l.numeros || []), mayor = (l.numeros || []).length ? l.numeros[l.numeros.length - 1] : 0;
    // (hasta 1000: con un número enorme en un nombre, como pagina_20231105.jpg, no se arma una lista de millones)
    for (let k = 1, tope = Math.max(mayor, n || 0); k <= tope && faltan.length < 1000; k++) if (!tengo.has(k)) faltan.push(k);
    if (!debe && faltan.length) debe = mayor;
  }
  const base = { paginas: l.paginas, esperadas: debe, faltan, web: l.web || '' };
  if (l.roto) return { ...base, estado: 'roto', detalle: l.roto };
  if (l.tipo === 'imgs' && faltan.length) {
    return { ...base, estado: 'corto', detalle: `le ${faltan.length === 1 ? 'falta la página' : 'faltan las páginas'} ${faltan.slice(0, 8).join(', ')}${faltan.length > 8 ? '…' : ''}` };
  }
  if (debe && l.paginas !== null && l.paginas < debe) return { ...base, estado: 'corto', detalle: `tiene ${l.paginas} de ${debe} páginas` };
  return { ...base, estado: 'bien', detalle: '' };
}

async function revisar(ruta, esperadas, aceptadas) { return veredicto(await leer(ruta), esperadas, aceptadas); }

// La firma de un archivo (tamaño y fecha) o de una carpeta de imágenes (cuántas, cuánto pesan, la más
// nueva y sus nombres: renombrar una página no cambia ni los tamaños ni las fechas): si cambia, lo que se sabía
// de él ya no vale. null si no está.
async function firmaDe(ruta) {
  let st;
  try { st = await fs.promises.stat(ruta); } catch { return null; }
  if (!st.isDirectory()) return `${st.size}|${Math.round(st.mtimeMs)}`;
  let n = 0, tam = 0, nueva = 0;
  const nombres = [];
  try {
    for (const nombre of await fs.promises.readdir(ruta)) {
      if (!PAGINA_SUELTA_RE.test(nombre)) continue;
      const s = await fs.promises.stat(path.join(ruta, nombre)).catch(() => null);
      if (!s) continue;
      n++; tam += s.size; nueva = Math.max(nueva, Math.round(s.mtimeMs));
      nombres.push(nombre);
    }
  } catch { return null; }
  return `d${n}|${tam}|${nueva}|${crc32(Buffer.from(nombres.sort().join('\n')))}`;
}

module.exports = { leer, veredicto, revisar, firmaDe, leerZip, leerPdf, imagenesDeZip, porCabeceras, porIndice, cabeceraDeImagen, esSvg, crc32, PAGINA_SUELTA_RE, IMAGEN_RE,
  imagenCortada, ZIP_TOPE_TOTAL, ZIP_TOPE_ENTRADA, ZIP_TOPE_RELACION };
