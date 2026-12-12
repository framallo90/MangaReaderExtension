// Una sección de tests/prueba.js, sola (0.11.2; desde la 0.11.3 se elige cuál). La suite entera
// tarda más de diez minutos; esto corre la preparación, la apertura de la interfaz y esa sección:
// unos cuatro. Sirve para iterar sobre una sección y para probarla contra el programa empaquetado o
// instalado, que no trae las pruebas adentro (se le pasan con --pruebas=<carpeta>).
//
// Uso: node tests/seccion.js [galeria | cortar | capitulos | trabajo | paginas | catalogo] [--ejecutable="<…>\Manga Reader.exe"]
//   galeria             "La galería del sitio" (si no se dice ninguna)
//   catalogo            "El catálogo del sitio" (0.12.5: pegar la dirección de un sitio muestra su catálogo entero)
//   cortar              "Cancelar y reintentar en medio de una bajada"
//   trabajo             "No perder trabajo" (0.12.0: contar, verificar, el crudo, el espacio, Revisar carpeta)
//   paginas             "Encontrar las páginas" (0.12.0, fase 2: los lectores de una página por vez, la secuencia,
//                       la lista, el listado, las imágenes que fallan, "Cargar a mano" y el crudo de los incompletos)
//   capitulos           "Capítulos con href hash y listas ocultas" (y el desplegable que dice "Cargando...")
//   sin --ejecutable    contra el programa de desarrollo (arma generado/ antes, como npm run prueba)
//   con --ejecutable    contra ese: el instalado (%LOCALAPPDATA%\Programs\Manga Reader\Manga Reader.exe)
//                       o el de dist/win-unpacked
// Sale con el código del programa: 0 si todo dio, 1 si algo falló.
//
// Cómo lo hace: arma en una carpeta temporal una copia recortada de prueba.js (se corta por los
// títulos de sus partes; si alguno cambia, acá lo dice) con los require apuntando a esta carpeta.
// La sección tiene que bastarse sola: lo que necesite de otra parte de la suite lo prepara ella.
const fs = require('fs'), os = require('os'), path = require('path');
const { spawn } = require('child_process');

const AQUI = __dirname.replace(/\\/g, '/');
const ejecutable = (process.argv.find(a => a.startsWith('--ejecutable=')) || '').slice('--ejecutable='.length);
if (ejecutable && !fs.existsSync(ejecutable)) { console.error('No encuentro ' + ejecutable); process.exit(1); }
// Cada sección va desde su título hasta el de la parte que le sigue en prueba.js
const SECCIONES = {
  galeria: { nombre: 'la galería', desde: '    // ── (0.11.0) La galería del sitio ──', hasta: '    // ── (0.12.5) El catálogo del sitio ──' },
  catalogo: { nombre: 'el catálogo del sitio', desde: '    // ── (0.12.5) El catálogo del sitio ──', hasta: '    // Favoritos: filtros por tipo y por idioma' },
  cortar: { nombre: 'cancelar y reintentar', desde: '    // ── (0.10.4) Cancelar y reintentar en medio de una bajada ──', hasta: '    // ── (0.12.0) No perder trabajo ──' },
  trabajo: { nombre: 'no perder trabajo', desde: '    // ── (0.12.0) No perder trabajo ──', hasta: '    // ── (0.12.0, fase 2) Encontrar las páginas ──' },
  paginas: { nombre: 'encontrar las páginas', desde: '    // ── (0.12.0, fase 2) Encontrar las páginas ──', hasta: '    // ── (0.11.0) La galería del sitio ──' },
  capitulos: { nombre: 'las listas de capítulos', desde: "    console.log('\\n── Capítulos con href hash y listas ocultas');", hasta: "    console.log('\\n── Bajar capítulos');" },
};
const cual = process.argv.slice(2).find(a => !a.startsWith('--')) || 'galeria';
const seccion = SECCIONES[cual];
if (!seccion) { console.error(`No conozco la sección "${cual}". Hay: ${Object.keys(SECCIONES).join(', ')}`); process.exit(1); }

const s = fs.readFileSync(path.join(__dirname, 'prueba.js'), 'utf8').replace(/\r\n/g, '\n');
const desde = (marca) => { const i = s.indexOf(marca); if (i < 0) throw new Error('prueba.js ya no tiene esta parte: ' + marca.trim()); return i; };
const entre = (a, b) => { const i = desde(a), j = s.indexOf(b, i + a.length); if (j < 0) throw new Error('prueba.js ya no tiene esta parte: ' + b.trim()); return s.slice(i, j); };
const linea = (re) => { const m = s.match(re); if (!m) throw new Error('prueba.js ya no tiene ' + re); return m[0]; };
// La cabecera (hasta la primera parte), con los require de las pruebas apuntando a esta carpeta
const cabeza = s.slice(0, desde("    console.log('\\n── El freno"))
  .replace(/require\('\.\/(\w+)'\)/g, (_, m) => `require(${JSON.stringify(AQUI + '/' + m)})`)
  .replace(/require\('\.\.\/\.\.\/tests\/navegador'\)/, `require(${JSON.stringify(path.posix.join(AQUI, '..', '..', 'tests', 'navegador'))})`);
const cuerpo = entre(seccion.desde, seccion.hasta);
// (dos ayudantes que se definen en otras partes; el que la sección define ella no se repite)
const ayudantes = [/^ *const soloPdf = .*$/m, /^ *const esperarQue = .*$/m].map(linea).filter(l => !cuerpo.includes(l));
const partes = [cabeza, ...ayudantes,
  entre("    console.log('\\n── Interfaz');", '    // Pegar la portada de un sitio: encuentra el link al catálogo y entra solo'),
  cuerpo,
  s.slice(desde("    eq('sin errores en la consola de la interfaz'"))];

const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'mr-seccion-'));
fs.writeFileSync(path.join(carpeta, 'prueba.js'), partes.join('\n'));

let programa = ejecutable, argumentos = [];
if (!ejecutable) {
  require('../scripts/generar.js');
  programa = require('electron');                  // (desde Node, el paquete devuelve la ruta del ejecutable)
  argumentos = [path.join(__dirname, '..')];
}
console.log(`== La sección de ${seccion.nombre}, sola ·${new Date().toLocaleString('es-AR', { hour12: false })} · contra ${ejecutable || 'el programa de desarrollo'}`);
const env = { ...process.env };
delete env.ELECTRON_RUN_AS_NODE;
const t0 = Date.now();
const hijo = spawn(programa, [...argumentos, '--prueba', '--pruebas=' + carpeta], { stdio: 'inherit', env });
const terminar = (codigo) => {
  try { fs.rmSync(carpeta, { recursive: true, force: true }); } catch {}
  console.log(`(tardó ${Math.floor((Date.now() - t0) / 60000)} min ${Math.round((Date.now() - t0) / 1000) % 60} s)`);
  process.exit(codigo ?? 1);
};
hijo.on('exit', terminar);
hijo.on('error', (e) => { console.error('No se pudo abrir el programa: ' + e.message); terminar(1); });
