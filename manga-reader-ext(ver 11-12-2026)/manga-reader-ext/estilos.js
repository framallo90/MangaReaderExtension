/**
 * Manga Reader v2.11.3 — hoja de estilos del diálogo y de la burbuja.
 * Va como texto porque se pone adentro del shadow root de #mr-host (lo hace content.js): así el
 * CSS del sitio no los desarma ("div { display: flex }", "button { display: none }") y el de
 * ellos tampoco le toca nada al sitio. Envuelto en una función y dejado en globalThis: este
 * archivo se puede cargar más de una vez en la misma pestaña (al actualizar la extensión).
 */
(function () {
  globalThis.MR_CSS = `
/* Lo que se hereda de la página (letra, color, interlineado) se corta en el host */
:host { all: initial; }

/* ── Encabezado y botones compartidos ───────── */
@keyframes mr-in {
  from { transform: translateY(-12px); opacity: 0; }
  to { transform: translateY(0); opacity: 1; }
}
:is(#mr-save, #mr-chapter) .mr-head {
  display: flex; align-items: center; justify-content: space-between;
  padding: 8px 12px; background: #16213e; border-bottom: 1px solid #2a3a5e;
}
:is(#mr-save, #mr-chapter) .mr-title { font-size: 13px; font-weight: 600; color: #fff; }
:is(#mr-save, #mr-chapter) .mr-b {
  background: #2a3a5e; border: none; color: #e74c3c; font-weight: bold;
  width: 26px; height: 26px; border-radius: 6px; cursor: pointer; font-size: 11px; padding: 0; margin: 0;
  display: flex; align-items: center; justify-content: center;
}
:is(#mr-save, #mr-chapter) .mr-b:hover { background: #3a4a7e; }

/* ── Diálogos "Guardar capítulo" y "Descargar varios capítulos" ── */
#mr-save, #mr-chapter {
  position: fixed; top: 20px; right: 20px;
  width: 360px; max-height: calc(100vh - 40px);
  display: flex; flex-direction: column;
  background: #1a1a2e;
  border: 1px solid #2a3a5e;
  border-radius: 12px;
  box-shadow: 0 8px 32px rgba(0,0,0,0.55);
  z-index: 1000000;
  font-family: 'Segoe UI', system-ui, sans-serif;
  font-size: 13px; line-height: 1.3; text-align: left;
  color: #e0e0e0;
  overflow: hidden;
  animation: mr-in 0.25s ease-out;
}
#mr-chapter { right: auto; left: 20px; }      /* a la izquierda: no tapa al de guardar */
:is(#mr-save, #mr-chapter) * { box-sizing: border-box; }
:is(#mr-save, #mr-chapter) .mr-save-body {
  padding: 12px; display: flex; flex-direction: column; gap: 6px; overflow-y: auto; min-height: 0;
}
:is(#mr-save, #mr-chapter) .mr-save-label {
  font-size: 11px; color: #a0c4ff; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; margin: 0;
}
:is(#mr-save, #mr-chapter) .mr-save-name {
  width: 100%; height: auto; padding: 8px 10px; margin: 0;
  border: 1px solid #2a3a5e; border-radius: 6px;
  background: #0f1a33; color: #fff;
  font: 13px 'Segoe UI', system-ui, sans-serif;
  outline: none; box-shadow: none;
}
:is(#mr-save, #mr-chapter) .mr-save-name:focus { border-color: #667eea; }
:is(#mr-save, #mr-chapter) .mr-save-hint { font-size: 10px; color: #777; }
:is(#mr-save, #mr-chapter) .mr-save-hint b { color: #a0c4ff; }
:is(#mr-save, #mr-chapter) .mr-save-opts { display: flex; gap: 16px; margin-top: 2px; }
:is(#mr-save, #mr-chapter) .mr-save-opts label,
#mr-chapter .mr-chapter-check {
  display: flex; align-items: center; gap: 5px;
  font-size: 12px; font-weight: normal; color: #ddd; cursor: pointer; margin: 0;
}
:is(#mr-save, #mr-chapter) input[type="checkbox"] {
  width: 14px; height: 14px; margin: 0; flex: none; accent-color: #667eea; cursor: pointer;
  appearance: auto; opacity: 1; position: static;
}
#mr-save .mr-save-dest {
  font-size: 10px; color: #8fa6d8; white-space: pre-line; word-break: break-all;
  background: #0f1a33; border-radius: 5px; padding: 6px 8px; line-height: 1.5;
}
:is(#mr-save, #mr-chapter) .mr-save-count { font-size: 10px; color: #777; }
:is(#mr-save, #mr-chapter) .mr-save-btns { display: flex; gap: 6px; margin-top: 2px; }
:is(#mr-save, #mr-chapter) .mr-save-go {
  flex: 1; margin: 2px 0 0; padding: 9px; border: none; border-radius: 8px;
  background: linear-gradient(135deg, #667eea, #764ba2); color: #fff;
  font: 600 13px 'Segoe UI', system-ui, sans-serif; cursor: pointer;
  transition: opacity 0.15s;
}
#mr-save .mr-save-btns .mr-save-go { margin: 0; }
:is(#mr-save, #mr-chapter) .mr-save-go:hover { opacity: 0.9; }
:is(#mr-save, #mr-chapter) .mr-save-go:disabled { opacity: 0.45; cursor: default; }
:is(#mr-save, #mr-chapter) .mr-save-go[hidden] { display: none; }
#mr-save .mr-save-next { background: #2a3a5e; }
#mr-chapter .mr-save-go.mr-cancel { background: #a93226; }
:is(#mr-save, #mr-chapter) .mr-save-status { font-size: 11px; color: #888; white-space: pre-line; line-height: 1.5; min-height: 0; }
:is(#mr-save, #mr-chapter) .mr-save-status:empty { display: none; }
:is(#mr-save, #mr-chapter) .mr-save-status.success { color: #2ecc71; }
:is(#mr-save, #mr-chapter) .mr-save-status.error { color: #e74c3c; }
:is(#mr-save, #mr-chapter) .mr-save-status.working { color: #f39c12; }

/* ── Miniaturas de páginas ──────────────────── */
#mr-save .mr-thumbs {
  display: grid; grid-template-columns: repeat(5, 1fr); gap: 5px;
  max-height: 230px; overflow-y: auto; padding: 2px; flex: none;
}
#mr-save .mr-thumbs:empty { display: none; }
#mr-save .mr-thumbs::-webkit-scrollbar { width: 5px; }
#mr-save .mr-thumbs::-webkit-scrollbar-thumb { background: #2a3a5e; border-radius: 3px; }
#mr-save .mr-thumb {
  position: relative; padding: 0; margin: 0; border: 2px solid #667eea; border-radius: 4px;
  background: #0f1a33; cursor: pointer; overflow: hidden; aspect-ratio: 2 / 3; display: block;
  width: auto; height: auto; min-width: 0;
}
#mr-save .mr-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; margin: 0; max-width: none; }
#mr-save .mr-thumb.off { border-color: #5a2a2a; }
#mr-save .mr-thumb.off img { opacity: 0.25; filter: grayscale(1); }
#mr-save .mr-thumb.fail { border-color: #e74c3c; box-shadow: 0 0 0 2px rgba(231,76,60,.5); }
#mr-save .mr-thumb-n {
  position: absolute; left: 2px; bottom: 2px; background: rgba(0,0,0,.75); color: #fff;
  font: 600 9px 'Segoe UI', system-ui, sans-serif; padding: 1px 4px; border-radius: 3px;
}
#mr-save .mr-thumb-ad {
  position: absolute; right: 2px; top: 2px; background: #e74c3c; color: #fff;
  font: 700 8px 'Segoe UI', system-ui, sans-serif; padding: 1px 3px; border-radius: 3px;
}

/* Cambiar el orden de las páginas: los botones de arriba de la grilla y ▲▼ en cada miniatura */
#mr-save .mr-save-orden { display: flex; gap: 6px; }
#mr-save .mr-save-orden[hidden] { display: none; }
#mr-save .mr-orden-btn {
  padding: 4px 8px; margin: 0; border: 1px solid #2a3a5e; border-radius: 5px; width: auto; height: auto;
  background: #16213e; color: #e0e0e0; font: 11px 'Segoe UI', system-ui, sans-serif; cursor: pointer;
}
#mr-save .mr-orden-btn:hover { border-color: #667eea; color: #fff; }
#mr-save .mr-thumb-mv {
  position: absolute; top: 2px; width: 15px; height: 15px; line-height: 15px; text-align: center; border-radius: 3px;
  background: rgba(0,0,0,.8); color: #fff; font: 9px 'Segoe UI', system-ui, sans-serif; opacity: 0;
}
#mr-save .mr-thumb-mv[data-mv="-1"] { left: 2px; }
#mr-save .mr-thumb-mv[data-mv="1"] { left: 19px; }
#mr-save .mr-thumb-mv:hover { background: #667eea; }
#mr-save .mr-thumb:hover .mr-thumb-mv, #mr-save .mr-thumb:focus-visible .mr-thumb-mv { opacity: 1; }
#mr-save .mr-thumb.mr-arrastrando { opacity: .35; }
#mr-save .mr-thumb.mr-destino { outline: 2px dashed #a0c4ff; outline-offset: 1px; }

/* "Cargar a mano" (2.11.6): carpeta, total, desde y hasta */
#mr-save .mr-save-mano { font-size: 11px; color: #8fa6d8; }
#mr-save .mr-save-mano summary { cursor: pointer; padding: 2px 0; }
#mr-save .mr-mano-campos { display: flex; flex-wrap: wrap; gap: 6px; align-items: flex-end; margin-top: 4px; }
#mr-save .mr-mano-campos label { display: flex; flex-direction: column; gap: 2px; color: #b8c4e0; }
#mr-save .mr-mano-campos label.mr-mano-carpeta { flex: 1 1 100%; }
#mr-save .mr-mano-campos input { width: 70px; padding: 4px 6px; border: 1px solid #2a3a5e; border-radius: 4px; background: #16213e; color: #e0e0e0; font: 11px 'Segoe UI', system-ui, sans-serif; }
#mr-save .mr-mano-campos label.mr-mano-carpeta input { width: auto; }
#mr-save .mr-mano-campos button {
  padding: 5px 9px; margin: 0; border: 1px solid #667eea; border-radius: 5px; width: auto; height: auto;
  background: #16213e; color: #e0e0e0; font: 11px 'Segoe UI', system-ui, sans-serif; cursor: pointer;
}
#mr-save .mr-mano-campos button:hover { background: #667eea; color: #fff; }
#mr-save .mr-mano-msg { margin-top: 4px; color: #8a93a8; line-height: 1.4; }

/* ── Avisos del diálogo ─────────────────────── */
#mr-save .mr-save-seen { font-size: 11px; color: #2ecc71; }
#mr-save .mr-save-seen:empty { display: none; }
#mr-save .mr-save-warn {
  font-size: 11px; color: #f39c12; background: rgba(243,156,18,.1);
  border: 1px solid rgba(243,156,18,.35); border-radius: 5px; padding: 6px 8px; line-height: 1.4;
}
#mr-save .mr-save-warn button {
  display: block; margin: 5px 0 0; padding: 4px 8px; border: none; border-radius: 4px;
  background: #f39c12; color: #1a1a2e; font: 600 11px 'Segoe UI', system-ui, sans-serif; cursor: pointer;
}
#mr-save .mr-save-warn button:disabled { opacity: .5; cursor: default; }

/* ── Lista de capítulos ─────────────────────── */
#mr-chapter .mr-chapter-row { display: flex; align-items: center; gap: 6px; }
#mr-chapter .mr-chapter-num { width: 76px; flex: none; padding: 6px 8px; }
#mr-chapter .mr-chapter-btn {
  padding: 6px 10px; margin: 0; border: 1px solid #2a3a5e; border-radius: 6px;
  background: #16213e; color: #e0e0e0; font: 12px 'Segoe UI', system-ui, sans-serif; cursor: pointer;
  width: auto; height: auto;
}
#mr-chapter .mr-chapter-btn:hover { border-color: #667eea; color: #fff; }
#mr-chapter .mr-chapter-btn:disabled { opacity: .45; cursor: default; }
#mr-chapter .mr-chapter-list {
  max-height: 220px; min-height: 0; overflow-y: auto; flex: none;
  background: #0f1a33; border: 1px solid #2a3a5e; border-radius: 6px;
}
#mr-chapter .mr-chapter-list:empty { display: none; }
#mr-chapter .mr-chapter-list::-webkit-scrollbar { width: 6px; }
#mr-chapter .mr-chapter-list::-webkit-scrollbar-thumb { background: #2a3a5e; border-radius: 3px; }
#mr-chapter .mr-chapter-item {
  display: flex; align-items: center; gap: 8px; margin: 0; padding: 5px 8px;
  border-bottom: 1px solid #1c2947; font-size: 12px; font-weight: normal; color: #ddd; cursor: pointer;
}
#mr-chapter .mr-chapter-item:last-child { border-bottom: none; }
#mr-chapter .mr-chapter-item:hover { background: #16213e; }
#mr-chapter .mr-chapter-n { flex: none; min-width: 38px; color: #a0c4ff; font-weight: 600; font-variant-numeric: tabular-nums; }
#mr-chapter .mr-chapter-t { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
#mr-chapter .mr-chapter-s { flex: none; max-width: 150px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 11px; color: #2ecc71; }
#mr-chapter .mr-chapter-item.run .mr-chapter-s { color: #f39c12; }
#mr-chapter .mr-chapter-item.warn .mr-chapter-s,
#mr-chapter .mr-chapter-item.fail .mr-chapter-s { color: #e74c3c; }
#mr-chapter .mr-chapter-more { font-size: 11px; color: #8fa6d8; }
#mr-chapter .mr-chapter-more summary { cursor: pointer; padding: 2px 0; }
#mr-chapter .mr-chapter-more[open] { display: flex; flex-direction: column; gap: 5px; }
/* Pegar los links de los capítulos */
#mr-chapter .mr-chapter-links {
  display: block; min-height: 90px; max-height: 180px; resize: vertical; white-space: pre; overflow: auto;
  font: 11px Consolas, 'Courier New', monospace; line-height: 1.4;
}
#mr-chapter .mr-chapter-select { flex: 1; min-width: 0; width: auto; padding: 6px 8px; font-size: 12px; cursor: pointer; appearance: auto; }
#mr-chapter .mr-chapter-select option { background: #0f1a33; color: #fff; }
#mr-chapter #mr-chapter-links-go { align-self: flex-start; }
#mr-chapter #mr-chapter-links-msg { line-height: 1.4; }
#mr-chapter #mr-chapter-links-msg.mr-bad { color: #e74c3c; font-size: 11px; }
#mr-chapter #mr-chapter-links-msg.mr-done { color: #7ee2a8; font-size: 11px; }
#mr-chapter .mr-chapter-links::-webkit-scrollbar { width: 6px; height: 6px; }
#mr-chapter .mr-chapter-links::-webkit-scrollbar-thumb { background: #2a3a5e; border-radius: 3px; }
#mr-chapter .mr-chapter-links::-webkit-scrollbar-corner { background: transparent; }
#mr-chapter .mr-chapter-why {
  font-size: 11px; color: #f39c12; background: rgba(243,156,18,.1);
  border: 1px solid rgba(243,156,18,.35); border-radius: 5px; padding: 6px 8px; line-height: 1.4;
}
#mr-chapter .mr-chapter-why[hidden] { display: none; }
/* Lo que quedó de un lote anterior: reanudar, reintentar o descartar */
#mr-chapter .mr-chapter-cola {
  display: flex; flex-direction: column; gap: 5px; font-size: 11px; color: #a0c4ff; line-height: 1.4;
  background: rgba(102,126,234,.12); border: 1px solid rgba(102,126,234,.4); border-radius: 5px; padding: 6px 8px;
}
#mr-chapter .mr-chapter-cola[hidden], #mr-chapter .mr-chapter-btn[hidden] { display: none; }
/* Cuánto va a ocupar el lote (naranja si es mucho) */
#mr-chapter #mr-chapter-peso[hidden] { display: none; }
#mr-chapter #mr-chapter-peso.mr-mucho { color: #f39c12; font-size: 11px; }

/* ── Pestañas "Capítulos" / "Tomos" del diálogo de varios capítulos ── */
/* Solo aparecen cuando la página separa los capítulos en tomos */
#mr-chapter .mr-chapter-tabs { display: flex; gap: 4px; margin: 0; border-bottom: 1px solid #2a3a5e; }
#mr-chapter .mr-chapter-tabs[hidden], #mr-chapter .mr-chapter-list[hidden] { display: none; }
#mr-chapter .mr-chapter-tab {
  flex: 1; width: auto; height: auto; margin: 0; padding: 6px 2px; border: none; border-bottom: 2px solid transparent;
  border-radius: 0; background: #0f1a33; color: #8fa6d8; font: 12px 'Segoe UI', system-ui, sans-serif; cursor: pointer;
}
#mr-chapter .mr-chapter-tab:hover { color: #fff; }
#mr-chapter .mr-chapter-tab.on { color: #fff; border-bottom-color: #667eea; background: #16213e; }
/* Un renglón por tomo: igual que el de un capítulo, con el rango en lugar del número */
#mr-chapter .mr-tomo-item {
  display: flex; align-items: center; gap: 8px; margin: 0; padding: 5px 8px;
  border-bottom: 1px solid #1c2947; font-size: 12px; font-weight: normal; color: #ddd; cursor: pointer;
}
#mr-chapter .mr-tomo-item:last-child { border-bottom: none; }
#mr-chapter .mr-tomo-item:hover { background: #16213e; }
#mr-chapter .mr-tomo-item.mr-tomo-sin .mr-chapter-t { color: #8fa6d8; font-style: italic; }
#mr-chapter .mr-chapter-r { flex: none; color: #a0c4ff; font-size: 11px; font-variant-numeric: tabular-nums; }
#mr-chapter .mr-chapter-ruta { word-break: break-all; }
#mr-chapter .mr-chapter-ruta:empty { display: none; }

/* ── Burbuja flotante ───────────────────────── */
#mr-fab {
  position: fixed; right: 24px; bottom: 24px; width: 52px; height: 52px;
  z-index: 999999; font-family: 'Segoe UI', system-ui, sans-serif;
}
#mr-fab * { box-sizing: border-box; }
#mr-fab .mr-fab-main {
  width: 52px; height: 52px; border-radius: 50%; border: none; padding: 0; margin: 0;
  background: linear-gradient(135deg, #667eea, #764ba2); color: #fff; font-size: 22px; line-height: 1;
  cursor: grab; box-shadow: 0 4px 18px rgba(102,126,234,.5); touch-action: none; user-select: none;
  transition: transform .15s, box-shadow .15s, opacity .15s; opacity: .85;
}
#mr-fab:hover .mr-fab-main { opacity: 1; transform: scale(1.06); box-shadow: 0 6px 24px rgba(102,126,234,.7); }
#mr-fab.mr-fab-dragging .mr-fab-main { cursor: grabbing; transform: scale(1.12); transition: none; opacity: 1; }
#mr-fab .mr-fab-i {
  position: absolute; top: -6px; right: -6px; width: 20px; height: 20px; border-radius: 50%;
  border: 2px solid #1a1a2e; background: #a0c4ff; color: #1a1a2e; padding: 0; margin: 0;
  font: italic 700 12px Georgia, 'Times New Roman', serif; line-height: 1; cursor: pointer;
}
#mr-fab .mr-fab-i:hover { background: #fff; }
#mr-fab .mr-fab-info {
  position: absolute; right: 0; bottom: 62px; width: 270px;
  background: #1a1a2e; color: #e0e0e0; border: 1px solid #2a3a5e; border-radius: 10px;
  box-shadow: 0 8px 28px rgba(0,0,0,.55); padding: 10px 12px; font-size: 12px; line-height: 1.5; text-align: left;
}
#mr-fab .mr-fab-info[hidden] { display: none; }
#mr-fab.mr-fab-low .mr-fab-info { bottom: auto; top: 62px; }
#mr-fab.mr-fab-leftside .mr-fab-info { right: auto; left: 0; }
#mr-fab .mr-fab-info-title { font-weight: 600; color: #a0c4ff; text-transform: uppercase; letter-spacing: .5px; font-size: 11px; margin-bottom: 6px; }
#mr-fab ul { list-style: none; margin: 0; padding: 0; }
#mr-fab li { margin: 0 0 4px; padding: 0; color: #d0d0d0; }
#mr-fab li b { color: #fff; font-weight: 600; }
#mr-fab kbd { background: #2a3a5e; color: #a0c4ff; padding: 0 5px; border-radius: 3px; font: 11px 'Segoe UI', system-ui, sans-serif; }
#mr-fab .mr-fab-btn {
  display: block; margin: 6px 0 0; width: 100%; padding: 6px; border: 1px solid #2a3a5e; border-radius: 6px;
  background: #16213e; color: #e0e0e0; font: 12px 'Segoe UI', system-ui, sans-serif; cursor: pointer;
}
#mr-fab .mr-fab-btn:hover { border-color: #667eea; color: #fff; }
#mr-fab .mr-fab-hide:hover, #mr-fab .mr-fab-site:hover { border-color: #e74c3c; }
#mr-fab .mr-fab-note { font-size: 10px; color: #777; text-align: center; margin-top: 4px; }
`;
})();
