// Imprime la carpeta de la versión más nueva según el "version" de su manifest.json
// (no según el nombre de la carpeta, que depende de la fecha y de los sufijos -2, -3…).
// Con MR_VERSION="<carpeta>" (08-12-2026) imprime esa: así el programa arma generado/ con otra versión de la
// extensión (para correr sus pruebas con el código de antes y ver qué fallaba).
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
if (process.env.MR_VERSION) {
  if (!fs.existsSync(path.join(root, process.env.MR_VERSION, 'manga-reader-ext', 'manifest.json'))) { console.error('No existe la versión ' + process.env.MR_VERSION); process.exit(1); }
  console.log(process.env.MR_VERSION);
  process.exit(0);
}
const cmp = (a, b) => {
  const x = a.split('.').map(Number), y = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0);
  return 0;
};
const versiones = fs.readdirSync(root)
  .filter(d => d.startsWith('manga-reader-ext(ver'))
  .map(d => {
    try { return { d, v: JSON.parse(fs.readFileSync(path.join(root, d, 'manga-reader-ext', 'manifest.json'), 'utf8')).version }; }
    catch { return null; }
  })
  .filter(Boolean)
  .sort((a, b) => cmp(a.v, b.v) || a.d.localeCompare(b.d));
if (!versiones.length) { console.error('No encontré ninguna versión'); process.exit(1); }
console.log(versiones[versiones.length - 1].d);
