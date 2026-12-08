/**
 * Lo ya verificado (0.12.0): de cada archivo que se leyó entero (al saltear o en "Revisar carpeta"), su
 * firma (tamaño y fecha) y lo que se vio adentro. Si la firma no cambió, no se vuelve a leer: un CBZ en
 * Google Drive se baja entero para leerlo, y una colección grande tardaría horas en cada salteo.
 * Si el archivo cambió de tamaño o de fecha, se vuelve a leer. "Revisar todo de nuevo" lo ignora.
 *
 * Vive en verificados.json, en la carpeta de datos. Guarda lo que el archivo es por sí mismo
 * (integridad.leer), no el veredicto: las páginas que debería tener se aplican cada vez.
 */
const fs = require('fs'), path = require('path');
const integridad = require('./integridad.js');

const GUARDAR_TRAS = 2000;            // se escribe una vez, un rato después del último cambio
// Cómo se lee (integridad.js): si cambia la regla, lo recordado con la de antes no vale y se vuelve a leer.
// 2: la revisión del 07-12-2026 (una entrada que no es imagen, SVG, RAR con extensión de ZIP, los PDF que
// aceptan los lectores, la firma de una carpeta con los nombres…).
// 3: la fase 2 (08-12-2026): las imágenes cortadas de una carpeta (`cortadas`) y los topes al leer un ZIP.
const LECTURA = 3;

function crearVerificados({ archivo, PRUEBA }) {
  let mapa = null, lecturas = 0, temporizador = null;
  const clave = (ruta) => path.resolve(ruta).toLowerCase();
  function cargar() {
    if (mapa) return;
    mapa = new Map();
    if (PRUEBA) return;                                 // las pruebas arrancan sin nada y no escriben
    try {
      const datos = JSON.parse(fs.readFileSync(archivo(), 'utf8'));
      for (const [k, v] of Object.entries(datos || {})) if (v && v.v === LECTURA && typeof v.firma === 'string' && v.lectura) mapa.set(k, v);
    } catch {}
  }
  // (lo que no se pudo leer, porque estaba tomado o sin conexión, no se recuerda: la próxima vez se lee)
  const recordar = (k, firma, lectura) => {
    if (lectura.noLeido) return;
    mapa.set(k, { v: LECTURA, firma, lectura, cuando: new Date().toISOString() });
    escribirLuego();
  };
  function escribir() {
    clearTimeout(temporizador);
    temporizador = null;
    if (PRUEBA || !mapa) return;
    try {
      fs.writeFileSync(archivo() + '.tmp', JSON.stringify(Object.fromEntries(mapa)));
      fs.renameSync(archivo() + '.tmp', archivo());
    } catch {}
  }
  const escribirLuego = () => { clearTimeout(temporizador); temporizador = setTimeout(escribir, GUARDAR_TRAS); };

  // El veredicto de un archivo (integridad.veredicto), leyéndolo solo si hace falta.
  // `deNuevo`: lo lee aunque ya se haya verificado (lo pide "Revisar todo de nuevo"). (fase 2) `aceptadas`: las
  // páginas que el sitio sirve cortadas y se aceptaron así al bajarlas (las anota el registro).
  async function revisar(ruta, esperadas, { deNuevo = false, aceptadas = [] } = {}) {
    cargar();
    const firma = await integridad.firmaDe(ruta);
    if (!firma) return integridad.veredicto({ tipo: 'otro', roto: 'no está', desconocido: '', paginas: null }, esperadas);
    const k = clave(ruta), ya = mapa.get(k);
    let lectura;
    if (!deNuevo && ya && ya.firma === firma) lectura = ya.lectura;
    else {
      lecturas++;
      lectura = await integridad.leer(ruta);
      // (si mientras se leía cambió, no se recuerda: la próxima vez se lee de nuevo)
      if (await integridad.firmaDe(ruta) === firma) recordar(k, firma, lectura);
    }
    return integridad.veredicto(lectura, esperadas, aceptadas);
  }
  // Un archivo que se acaba de escribir y verificar: se anota sin volver a leerlo
  async function anotar(ruta, lectura) {
    cargar();
    const firma = await integridad.firmaDe(ruta);
    if (firma && lectura) recordar(clave(ruta), firma, lectura);
  }
  function olvidar(ruta) { cargar(); if (mapa.delete(clave(ruta))) escribirLuego(); }
  return { revisar, anotar, olvidar, escribir, lecturas: () => lecturas, cuantos: () => { cargar(); return mapa.size; } };
}

module.exports = { crearVerificados, LECTURA };
