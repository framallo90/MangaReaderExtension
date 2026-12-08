#!/usr/bin/env bash
# Corre las pruebas contra una versión. Uso: bash tests/correr.sh "manga-reader-ext(ver 21-11-2026-2)"
# Sin argumento usa la más nueva según el "version" de cada manifest.json (no según el
# nombre de la carpeta). Las pruebas son para la 2.7 en adelante.
# La prueba en navegador va aparte: node tests/e2e.js
set -e
cd "$(dirname "$0")/.."
V="${1:-$(node tests/ultima_version.js)}"
DIR="$V/manga-reader-ext"
echo "== Versión: $V"
# Finales de línea (06-12-2026): los archivos de texto van en CRLF y git no los convierte
# (.gitattributes con -text). Uno nuevo escrito en LF, o uno a medias, quedaría con i/lf o
# i/mixed al commitearlo
if git rev-parse --git-dir >/dev/null 2>&1; then
  MAL=$(git ls-files --eol --cached --others --exclude-standard | grep -E '(i|w)/(lf|mixed)' || true)
  if [ -n "$MAL" ]; then echo "Archivos de texto que no están en CRLF:"; echo "$MAL"; exit 1; fi
  echo "Finales de línea OK"
fi
for f in content.js background.js offscreen.js popup.js opciones.js sagas.js sitios.js agrupar.js plantilla.js estilos.js ajustes.js; do
  if [ -f "$DIR/$f" ]; then node --check "$DIR/$f"; fi
done && echo "Sintaxis OK"
# Las herramientas de prueba también (05-12-2026): probar_sitio.js estuvo once días sin arrancar por
# un error de sintaxis, porque no la corre ninguna suite
for f in tests/*.js programa/tests/*.js programa/scripts/*.js; do node --check "$f"; done && echo "Sintaxis de las herramientas de prueba OK"
echo "== Nombres y dirección";              node tests/test_nombres.js   "$DIR"
echo "== Capítulos (descarga de varios)";   node tests/test_capitulos.js "$DIR"
echo "== Filtro de publicidad";             node tests/test_filtro.js    "$DIR"
if grep -q "function fondosDe(" "$DIR/content.js"; then    # desde la 2.11.3
echo "== Páginas dibujadas de fondo";       node tests/test_fondos.js    "$DIR"
fi
echo "== Descargas y pestañas";             node tests/test_descargas.js "$DIR"
echo "== PDF, CBZ e imágenes";              node tests/test_offscreen.js "$DIR"
echo "== Guardados y sagas";                node tests/test_opciones.js  "$DIR"
if [ -f "$DIR/agrupar.js" ]; then            # desde la 2.10
echo "== Tomos (agrupado por volumen)";     node tests/test_tomos.js     "$DIR"
echo "== Plantilla de nombres";             node tests/test_esquema.js   "$DIR"
fi
if [ -f "$DIR/ajustes.js" ]; then           # desde la 2.11
echo "== Ajustes: ritmo, esperas, carpeta";  node tests/test_ajustes.js   "$DIR"
fi
if grep -q "function completarPaginas(" "$DIR/content.js"; then    # desde la 2.11.6
echo "== Lectores de una página por vez";   node tests/test_paginas.js   "$DIR"
fi
if [ -f "$DIR/sitios.js" ]; then
echo "== Sitios de manga y cómics";         node tests/test_sitios.js    "$DIR"
fi
