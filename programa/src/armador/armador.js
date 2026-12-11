// Arma lo pedido con build() (de offscreen.js) y le pasa cada archivo al proceso principal
// para que lo escriba. msg: { urls, formats, title, meta, jobId, path, rutaIncompleta, rutaFija, faltanAntes, freno, ritmo }
// Devuelve { pages, failed: […], archivos: [{kind, sizeKB, rel} | {kind, error}], esperar, ruta, frenoPuesto }
// `esperar`: { status, retryAfter } si alguna página faltó porque el sitio pidió esperar (429 o
// 503); si no, null. Si no se pudo armar nada devuelve { error, esperar } en vez de tirar el
// error: al cruzar al proceso principal un Error pierde lo que lleve de más, y `esperar` hace falta allá.
// Dónde se escribe (0.12.0): en `rutaFija` si la hay (el nombre de paso de una reparación, que el
// proceso principal renombra después de verificar); si no, con páginas de menos (las que fallaron acá o
// las que la página no cargó: `faltanAntes`), en `rutaIncompleta` ("… (incompleto)") si el ajuste lo
// pide; y si no, en `path`. `ruta` dice cuál se usó.
// (0.12.4) El freno: el armado arranca con el que trae el pedido (`freno`: por sitio, los milisegundos que faltan; lo
// que dejaron en el proceso principal la verificación de direcciones y los armados de antes), y lo que este armado
// pone vuelve en `frenoPuesto` (igual: por sitio, lo que falta), también con el error, para que el proceso principal
// lo anote. Va por el freno que pasa entre pedidos de offscreen.js (frenoEntrePedidos), que el armado siembra
// (loadAll, extensión 2.11.10): se vacía antes de cada armado, así manda el del pedido; sin freno en el pedido, el
// armado arranca sin freno, como antes.
const hayFreno = () => typeof frenoEntrePedidos !== 'undefined' && typeof anotarFreno === 'function';
function sembrarFreno(freno) {
  if (!hayFreno()) return new Map();
  frenoEntrePedidos.clear();
  for (const [sitio, ms] of Object.entries(freno || {})) if (sitio && +ms > 0) anotarFreno(sitio, Date.now() + Math.round(+ms));
  return new Map(frenoEntrePedidos);
}
function frenoPuestoDesde(sembrado) {
  const out = {};
  if (!hayFreno()) return out;
  const ahora = Date.now();
  for (const [sitio, hasta] of frenoEntrePedidos) if (hasta > ahora && hasta > (sembrado.get(sitio) || 0)) out[sitio] = hasta - ahora;
  return out;
}

window.armar = async (msg) => {
  for (const u of msg.urls) window.mrDelTrabajo.set(u, msg.jobId);
  const sembrado = sembrarFreno(msg.freno);
  let r;
  try { r = await build(msg); } catch (e) { return { error: String((e && e.message) || e), esperar: (e && e.esperar) || null, frenoPuesto: frenoPuestoDesde(sembrado) }; }
  finally { for (const u of msg.urls) if (window.mrDelTrabajo.get(u) === msg.jobId) window.mrDelTrabajo.delete(u); }
  const frenoPuesto = frenoPuestoDesde(sembrado);
  // (fase 2: también si un archivo no pasó la verificación del armador; `cortadas`, las páginas que el sitio sirve cortadas)
  const incompleto = (r.failed && r.failed.length) || msg.faltanAntes || (r.verificacion && r.verificacion.length);
  const ruta = msg.rutaFija || (incompleto && msg.rutaIncompleta ? msg.rutaIncompleta : msg.path);
  const out = { pages: r.pages, failed: r.failed || [], archivos: [], esperar: r.esperar || null, ruta, cortadas: r.cortadas || [], verificacion: r.verificacion || [], frenoPuesto };
  for (const f of r.files) {
    const rel = f.kind === 'img' ? `${ruta}/${f.name}` : `${ruta}.${f.kind}`;
    try {
      const bytes = new Uint8Array(await (await fetch(f.url)).arrayBuffer());
      const g = await window.mrArmador.guardar(msg.jobId, rel, bytes);
      out.archivos.push({ kind: f.kind, sizeKB: f.sizeKB, rel: g.rel });
    } catch (e) {
      out.archivos.push({ kind: f.kind, error: String(e && e.message || e) });
    } finally {
      URL.revokeObjectURL(f.url);
    }
  }
  return out;
};
