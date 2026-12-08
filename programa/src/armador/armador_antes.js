// offscreen.js fue escrito para la extensión y avisa el progreso con chrome.runtime.sendMessage.
// Acá no hay extensión: ese aviso se manda al proceso principal.
window.chrome = {
  runtime: {
    sendMessage: (m) => {
      // (fase 2: `espera`, los segundos que va a esperar porque el sitio lo pidió para una imagen; ese aviso no trae avance)
      try { if (m && m.action === 'progress') window.mrArmador.progreso({ jobId: m.jobId, done: m.done, total: m.total, espera: m.espera || 0 }); } catch {}
      return Promise.resolve();
    },
  },
};

// El crudo (0.12.0). Antes de pedirle una página al sitio, el armador le pregunta al proceso principal
// si ya la tiene guardada (de un intento anterior, de una pausa por espacio o sacada de un archivo roto
// de ese capítulo); si la tiene, no la pide. Cada página que llega bien se guarda ahí antes de seguir.
// Solo se mira lo que pide offscreen.js como página (fetch con "Accept: image/*") de un trabajo en curso:
// armar() anota de qué trabajo es cada dirección en mrDelTrabajo.
(() => {
  const original = window.fetch.bind(window);
  window.mrDelTrabajo = new Map();
  window.fetch = async (recurso, opciones) => {
    const url = typeof recurso === 'string' ? recurso : String((recurso && recurso.url) || '');
    const jobId = window.mrDelTrabajo.get(url);
    const esPagina = !!jobId && /^https?:/i.test(url) && !!opciones && !!opciones.headers && opciones.headers.Accept === 'image/*';
    if (!esPagina) return original(recurso, opciones);
    try {
      const ya = await window.mrArmador.crudoLeer(jobId, url);
      if (ya && ya.byteLength) return new Response(ya, { status: 200 });
    } catch {}
    const r = await original(recurso, opciones);
    if (r.ok) {
      try {
        const bytes = new Uint8Array(await r.clone().arrayBuffer());
        if (bytes.length) await window.mrArmador.crudoGuardar(jobId, url, bytes);
      } catch {}
    }
    return r;
  };
})();
