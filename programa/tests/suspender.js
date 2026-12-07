// La máquina se suspende, o Windows se apaga, con el programa abierto (0.11.3). Abre el programa de
// verdad sin mostrar la ventana, con una carpeta de datos aparte, y le hace llegar los eventos desde su
// proceso principal (por el inspector): `suspend` de powerMonitor y `session-end` de la ventana. La
// máquina no se suspende de verdad ni se apaga nada: lo que se prueba es lo que el programa hace
// cuando le llegan. Todo local: el catálogo lo sirve el sitio de prueba (tests/sitio.js, /catalogo/).
//
// Comprueba (sale con 1 si algo no da):
//   · con un recorrido en la página 3 (antes de la primera escritura, que es a las 5), al suspenderse
//     se escribe lo leído hasta ahí, como va ("recorriendo", con la página por la que sigue);
//   · si después el programa muere sin cerrarse (la máquina se quedó sin batería suspendida), al
//     abrirlo de nuevo la galería está, como incompleta, y "Seguir desde donde quedó" la termina sin
//     volver a pedir ninguna página;
//   · marcar series y suspenderse enseguida: las marcas se escriben en ese momento (una escritura, y
//     ninguna más después); suspenderse sin nada esperando no escribe nada;
//   · Windows cierra la sesión (session-end) enseguida después de marcar: las marcas quedan escritas.
//
// Uso: node tests/suspender.js        (con EJECUTABLE=<Manga Reader.exe>, contra el instalado)
// No es parte de `npm run prueba`: abre el programa de verdad dos veces.
const fs = require('fs'), os = require('os'), path = require('path');
if (!process.env.EJECUTABLE) require('../scripts/generar.js');   // (como scripts/abrir.js: generado/ con la última versión de la extensión)
const { iniciar, titulosDeCatalogo } = require('./sitio');
const { abrir, conectar, conectarPrincipal, dormir } = require('./ventana');

const PAGINAS = 12, POR_PAGINA = 6;
const hora = () => new Date().toLocaleTimeString('es-AR', { hour12: false });

(async () => {
  const datos = fs.mkdtempSync(path.join(os.tmpdir(), 'mr-suspender-'));
  const catalogo = { paginas: PAGINAS, porPagina: POR_PAGINA };
  const sitio = await iniciar({ galeria: true, catalogo });
  const S = sitio.url, esperados = titulosDeCatalogo(catalogo);
  const archivo = path.join(datos, 'galerias.json');
  let programa = null;
  const fallas = [];
  const comprobar = (que, da, detalle = '') => { if (!da) fallas.push(que + (detalle ? ` (${detalle})` : '')); console.log(`[${hora()}] ${da ? 'OK   ' : 'FALLA'} ${que}${detalle ? ' → ' + detalle : ''}`); };
  try {
    fs.mkdirSync(path.join(datos, 'descargas'));
    fs.writeFileSync(path.join(datos, 'config.json'), JSON.stringify({ carpeta: path.join(datos, 'descargas') }));
    console.log(`== La máquina se suspende con el programa abierto · ${new Date().toLocaleString('es-AR', { hour12: false })}`);
    console.log(`  catálogo de prueba: ${PAGINAS} páginas de ${POR_PAGINA} títulos · ${process.env.EJECUTABLE ? 'contra ' + process.env.EJECUTABLE : 'programa de desarrollo'}`);

    // Abre el programa: la ventana (v) y su proceso principal, donde se cuentan las escrituras de
    // galerias.json y se hacen llegar los eventos. `disco` lee lo que hay en el disco en ese momento.
    const abrirPrograma = async () => {
      programa = abrir(datos, {}, ['--inspect=0']);
      const v = await conectar(await programa.ws);
      const principal = await conectarPrincipal(programa);
      await principal.en(`(() => { const fs = require('fs'), escribir = fs.writeFileSync; globalThis.__escrituras = 0;
        fs.writeFileSync = function (ruta, ...resto) { if (/galerias\\.json$/.test(String(ruta))) globalThis.__escrituras++; return escribir.call(this, ruta, ...resto); };
        return true; })()`);
      return { v, principal };
    };
    const disco = `(() => { let g = null; try { g = JSON.parse(require('fs').readFileSync(${JSON.stringify(archivo)}, 'utf8'))[${JSON.stringify(S)}] || null; } catch {}
      return g && { estado: g.estado, motivo: g.motivo, paginas: g.paginas, titulos: g.titulos.length, siguiente: g.siguiente, marcadas: g.titulos.map((t, k) => (t.marcada ? k : -1)).filter(k => k >= 0) }; })()`;
    // Hace llegar un evento y devuelve cuántas escrituras hubo al recibirlo y lo que quedó en el disco
    const suspender = `(() => { const antes = globalThis.__escrituras; require('electron').powerMonitor.emit('suspend'); return { escrituras: globalThis.__escrituras - antes, disco: ${disco} }; })()`;
    const cerrarSesion = `(() => { const antes = globalThis.__escrituras; const { BrowserWindow } = require('electron');
      BrowserWindow.getAllWindows().find(w => /index\\.html$/.test(w.webContents.getURL())).emit('session-end', {});
      return { escrituras: globalThis.__escrituras - antes, disco: ${disco} }; })()`;
    const mira = `(() => ({ paginas: gal ? gal.paginas : 0, titulos: gal ? gal.titulos.length : 0, recorriendo: galRecorriendo, estado: document.querySelector('#galEstado').textContent }))()`;
    const decir = (d) => (d ? `${d.estado}${d.motivo ? ' (' + d.motivo + ')' : ''} · ${d.paginas} páginas · ${d.titulos} títulos${d.siguiente ? ' · sigue en ' + d.siguiente.replace(S, '') : ''}` : 'nada');

    // ── 1. Un recorrido, y la máquina se suspende en la página 3
    let p = await abrirPrograma();
    await dormir(1000);
    await p.v.en(`(() => { document.querySelector('#url').value = ${JSON.stringify(S + '/catalogo/')}; document.querySelector('#verTodo').click(); return true; })()`);
    for (const fin = Date.now() + 120000; ; await dormir(100)) {
      const a = await p.v.en(mira);
      if (a.paginas >= 3) break;
      if (Date.now() > fin) throw new Error('el recorrido no llegó a la página 3 en dos minutos: ' + a.estado);
    }
    const antes = await p.principal.en(disco);
    const alSuspender = await p.principal.en(suspender);
    const d1 = alSuspender.disco;
    comprobar('con un recorrido en la página 3, al suspenderse se escribe lo leído hasta ahí, como va (antes no había nada en el disco: la primera escritura es a las 5 páginas)',
      !antes && alSuspender.escrituras === 1 && d1 && d1.estado === 'recorriendo' && d1.paginas >= 3 && d1.paginas < 5 && d1.titulos === d1.paginas * POR_PAGINA && d1.siguiente.endsWith(`?p=${d1.paginas + 1}`),
      `antes: ${decir(antes)} · al suspenderse: ${alSuspender.escrituras} ${alSuspender.escrituras === 1 ? 'escritura' : 'escrituras'} · en el disco: ${decir(d1)}`);
    // La máquina no vuelve: el programa muere sin cerrarse (como sin batería)
    const pedidasAntes = (sitio.pedidos.listados || []).length;
    programa.p.kill();
    await Promise.race([programa.salio, dormir(15000)]);
    p.v.cerrar();
    const alMorir = (() => { try { return JSON.parse(fs.readFileSync(archivo, 'utf8'))[S]; } catch { return null; } })();

    // ── 2. Se abre de nuevo: la galería está, incompleta, y se sigue desde donde quedó
    p = await abrirPrograma();
    await dormir(1000);
    const abierta = await p.v.en(`(async () => { document.querySelector('#url').value = ${JSON.stringify(S + '/catalogo/')}; await verTodoElSitio();
      return gal && { estado: gal.estado, motivo: gal.motivo, paginas: gal.paginas, titulos: gal.titulos.length, seguir: !document.querySelector('#galSeguir').hidden }; })()`);
    comprobar('si el programa muere suspendido (sin batería), al abrirlo de nuevo la galería está, como incompleta, con lo de esas páginas, y se puede seguir',
      !!abierta && abierta.estado === 'incompleta' && abierta.motivo === 'el programa se cerró en medio del recorrido' && !!alMorir && abierta.paginas === alMorir.paginas && abierta.titulos === alMorir.paginas * POR_PAGINA && abierta.seguir,
      abierta ? `${abierta.estado} (${abierta.motivo}) · ${abierta.paginas} páginas · ${abierta.titulos} títulos · botón "Seguir desde donde quedó": ${abierta.seguir ? 'a la vista' : 'no'} · páginas pedidas hasta morir: ${pedidasAntes}` : 'no hay galería');
    await p.v.en(`(() => { document.querySelector('#galSeguir').click(); return true; })()`);
    await dormir(1500);
    for (const fin = Date.now() + 180000; ; await dormir(500)) {
      const a = await p.v.en(mira);
      if (!a.recorriendo) break;
      if (Date.now() > fin) throw new Error('el recorrido no terminó en tres minutos: ' + a.estado);
    }
    const g = await p.v.en(`gal && { estado: gal.estado, paginas: gal.paginas, nombres: gal.titulos.map(t => t.nombre) }`);
    const pedidas = (sitio.pedidos.listados || []).slice(pedidasAntes);
    const desde = alMorir ? alMorir.paginas + 1 : 1;
    const enOrden = pedidas.length === PAGINAS - desde + 1 && pedidas.every((x, i) => x === `catalogo ${desde + i}`);
    comprobar('  "Seguir desde donde quedó" sigue desde la página siguiente y termina: completa, con los títulos del catálogo en su orden, sin volver a pedir ninguna página',
      !!g && g.estado === 'completa' && g.paginas === PAGINAS && g.nombres.length === esperados.length && g.nombres.every((n, i) => n === esperados[i]) && enOrden,
      g ? `${g.estado} · ${g.paginas} páginas · ${g.nombres.length} títulos de ${esperados.length} · pidió: ${pedidas.map(x => x.replace('catalogo ', '')).join(' ')}` : 'no hay galería');

    // ── 3. Marcar y suspenderse enseguida
    await dormir(2000);                               // (lo que quedara por escribir)
    await p.v.en(`marcarEnGaleria([gal.titulos[1].url, gal.titulos[2].url], true)`);
    const conMarcas = await p.principal.en(suspender);
    const alMarcar = await p.principal.en(`globalThis.__escrituras`);
    await dormir(2500);
    const trasLaPausa = await p.principal.en(`globalThis.__escrituras`);
    comprobar('marcar dos series y suspenderse enseguida: se escriben en ese momento (una escritura), y en los 2,5 s siguientes no se vuelve a escribir',
      conMarcas.escrituras === 1 && String(conMarcas.disco.marcadas) === '1,2' && trasLaPausa === alMarcar,
      `al suspenderse: ${conMarcas.escrituras} (marcadas en el disco: ${conMarcas.disco.marcadas.join(', ') || 'ninguna'}) · en los 2,5 s siguientes: ${trasLaPausa - alMarcar}`);
    const sinNada = await p.principal.en(suspender);
    comprobar('  suspenderse sin nada esperando no escribe', sinNada.escrituras === 0 && String(sinNada.disco.marcadas) === '1,2', `${sinNada.escrituras} escrituras`);

    // ── 4. Windows cierra la sesión (se apaga) enseguida después de marcar
    await p.v.en(`marcarEnGaleria([gal.titulos[3].url], true)`);
    const alCerrarSesion = await p.principal.en(cerrarSesion);
    comprobar('Windows se apaga (session-end) enseguida después de marcar otra: queda escrita en ese momento',
      alCerrarSesion.escrituras === 1 && String(alCerrarSesion.disco.marcadas) === '1,2,3' && alCerrarSesion.disco.estado === 'completa',
      `${alCerrarSesion.escrituras} ${alCerrarSesion.escrituras === 1 ? 'escritura' : 'escrituras'} · marcadas en el disco: ${alCerrarSesion.disco.marcadas.join(', ')} · ${alCerrarSesion.disco.estado}`);

    // Se cierra como con la X (con el inspector conectado el proceso no termina de salir: se desconecta antes)
    await p.principal.cerrar();
    await p.v.en(`window.close()`).catch(() => {});
    const salio = await Promise.race([programa.salio.then(() => true), dormir(15000).then(() => false)]);
    p.v.cerrar();
    comprobar('el programa sale al cerrar la ventana', salio);
    console.log(fallas.length ? `\n${fallas.length} FALLAS:\n  ${fallas.join('\n  ')}` : '\nTODO OK');
  } catch (e) {
    fallas.push('se cortó');
    console.log('FALLA: ' + (e.stack || e));
  } finally {
    try { programa?.p.kill(); } catch {}
    await sitio.cerrar();
    await dormir(1500);
    try { fs.rmSync(datos, { recursive: true, force: true }); } catch {}
  }
  process.exit(fallas.length ? 1 : 0);
})();
