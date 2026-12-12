# Manga Reader — Documentación técnica y de uso

**Versión:** 2.11.10 · **Tipo:** extensión de Chrome (Manifest V3) · **Idioma de la interfaz:** español

---

## Índice

1. [Qué es y qué hace](#1-qué-es-y-qué-hace)
2. [Instalación y actualización](#2-instalación-y-actualización)
3. [Cómo se usa](#3-cómo-se-usa)
4. [Funciones en detalle](#4-funciones-en-detalle) (las páginas dibujadas de fondo en la [4.18](#418-páginas-dibujadas-de-fondo-2113); la regla del freno, una sola para la extensión y el programa, en la [4.19](#419-el-freno-cuánto-no-pedirle-nada-a-un-sitio-que-pidió-esperar); el desplegable que dice "Cargando…" en la [4.21](#421-un-desplegable-de-capítulos-que-el-sitio-llena-al-tocarlo-2115))
5. [Arquitectura](#5-arquitectura)
6. [Recorrido completo de un guardado](#6-recorrido-completo-de-un-guardado)
7. [Formatos de salida por dentro](#7-formatos-de-salida-por-dentro)
8. [Datos que guarda la extensión](#8-datos-que-guarda-la-extensión)
9. [Permisos y por qué se necesitan](#9-permisos-y-por-qué-se-necesitan)
10. [Valores fijos (constantes)](#10-valores-fijos-constantes)
11. [Cómo se probó](#11-cómo-se-probó)
12. [Limitaciones conocidas](#12-limitaciones-conocidas)
13. [Cómo modificarla](#13-cómo-modificarla)
14. [Solución de problemas](#14-solución-de-problemas)
15. [Historial de versiones](#15-historial-de-versiones)
16. [La galería del sitio, en el programa (0.11.0)](#16-la-galería-del-sitio-en-el-programa-0110), y lo que siguió en el programa (de la 16.11 en adelante; la 0.12.0, fase 1, no perder trabajo, en la [16.16](#1616-la-0120-fase-1-no-perder-trabajo-07-12-2026), y su segunda revisión en la [16.18](#1618-la-segunda-revisión-de-la-fase-1-07-12-2026); la fase 2, encontrar las páginas, en la [16.19](#1619-la-0120-fase-2-encontrar-las-páginas-08-12-2026), con el 429 sin cabecera en las imágenes de la 0.12.1 al final)

---

## 1. Qué es y qué hace

Manga Reader guarda capítulos de manga desde el navegador, en el formato que elijas, con un nombre y una carpeta armados automáticamente.

Lo que hace, en resumen:

- Encuentra las páginas del capítulo en la página web, en orden de lectura.
- Descarta lo que no es el capítulo: logo del sitio, banners, avisos con link a otro sitio, GIF, y páginas de créditos o avisos al final.
- Te muestra miniaturas de todas las imágenes para que confirmes o corrijas la selección con un clic.
- Arma el nombre a partir del título de la página: serie, saga y número, por ejemplo `One Piece/11 Saga Final/One Piece 1134`.
- Guarda en **PDF**, **CBZ** (formato de lectores de cómics) y/o **imágenes sueltas**, en `Descargas/MangaReader/…`. Cada página se baja una sola vez aunque elijas los tres formatos.
- Recorre la página sola al abrir el diálogo, para que carguen todas las imágenes.
- Te avisa si ese capítulo ya lo guardaste antes y si faltaron páginas (y cuáles).
- **Guardar y siguiente:** guarda y abre el capítulo que sigue, con el diálogo ya listo.
- **Varios capítulos seguidos:** elegís un rango (o los marcás en la lista) y los baja uno tras otro, cada uno con el mismo filtro y los mismos nombres que al guardarlo a mano. Funciona tanto desde la página de un capítulo como desde la portada o el listado de la serie.
- **Tomos (2.10):** si la página de la serie separa los capítulos con títulos ("Tomo 3", "Volumen 2", "Saga de…"), el diálogo de varios capítulos también los muestra agrupados, y un tomo entero se marca con un clic.
- **Plantilla de nombres (2.10):** el nombre y las carpetas con que se guarda cada capítulo se pueden cambiar desde opciones, con marcadores como `{serie}`, `{volumen}` o `{numero}`.
- Lleva un registro de lo guardado que podés ver por serie (con lo que te falta), exportar e importar.
- **Sitios de manga y cómics:** una lista de accesos directos a sitios legítimos (plataformas oficiales, archivos de dominio público, tiendas sin DRM), con una **i** al lado de cada uno que dice si tiene manga o cómics, idioma, si es gratis, si se puede guardar y qué ofrece. Le podés sumar tus propios sitios.
- Muestra una burbuja flotante 💾 arrastrable, que se puede apagar en todos lados o solo en un sitio.

Lo que **no** hace: bajar nada por su cuenta. Un guardado o un lote empieza siempre con un clic tuyo, sobre la página que tenés abierta, y el lote baja solo los capítulos que marcaste.

---

## 2. Instalación y actualización

### Instalación (una sola vez)

1. Tener la carpeta `manga-reader-ext` de la versión que quieras usar. En esta compu cada versión vive en su propia carpeta: `D:\MangaReaderExtension\manga-reader-ext(ver DD-MM-AAAA)\manga-reader-ext`.
2. En Chrome, abrir `chrome://extensions`.
3. Activar **Modo de desarrollador** (arriba a la derecha).
4. Clic en **Cargar descomprimida** y elegir la carpeta `manga-reader-ext`.

### Actualización

1. Las versiones nuevas se crean en una carpeta nueva (`manga-reader-ext(ver DD-MM-AAAA)`), sin tocar la anterior. Para pasar a la nueva: en `chrome://extensions` quitar la tarjeta vieja y **Cargar descomprimida** la carpeta nueva. Si solo cambiaron archivos dentro de la misma carpeta, alcanza con tocar 🔄 en la tarjeta.
2. **Ya no hace falta recargar las pestañas con F5.** Si una pestaña quedó con el script de antes, la extensión le inyecta el nuevo la primera vez que usás el atajo, el clic derecho o el ícono. Lo único que no vuelve solo en esas pestañas es la burbuja, hasta ese primer uso o hasta recargar.

Quitar la tarjeta vieja borra el registro de guardados (ver sección 8). Para no perderlo: **Exportar copia** antes, en "Guardados, sagas y opciones", e **Importar copia** después.

### Dispositivos

Funciona en Chrome de escritorio (Windows, macOS, Linux). Chrome para Android y para iPad no acepta extensiones. Para leer en la tablet: guardar en la compu y pasar los archivos (por ejemplo, sincronizando la carpeta de descargas con OneDrive).

---

## 3. Cómo se usa

### Formas de abrir el diálogo "Guardar capítulo"

| Forma | Detalle |
|---|---|
| Burbuja flotante 💾 | Clic en la burbuja (aparece en páginas que parecen un capítulo) |
| Atajo de teclado | `Alt+S` (se puede cambiar en `chrome://extensions/shortcuts`) |
| Menú contextual | Clic derecho en la página → **Guardar capítulo (PDF / CBZ)** |
| Ícono de la extensión | Popup → **Guardar capítulo** |

"Descargar varios capítulos" se abre desde el ícono de la extensión, el clic derecho en la página, o el cartel **i** de la burbuja.

### El diálogo "Guardar capítulo"

```
┌ 💾 Guardar capítulo ──────────────── ✕ ┐
│ NOMBRE DEL TOMO                         │
│ [One Piece/11 Saga Final/One Piece 1134]│
│ Usá / para carpetas                     │
│ ☑ PDF   ☐ CBZ   ☐ Imágenes              │
│ ✔ Ya lo guardaste el 20/11/2026 (15 p.) │  ← solo si ya existe
│ 📄 Descargas/MangaReader/…/1134.pdf     │  ← ruta exacta
│ 15 de 16 páginas · 1 descartada…        │
│ ⚠️ 1 página no cargó [Recorrer]          │  ← solo si hace falta
│ [miniaturas: clic = incluir / quitar]   │
│ [ Guardar ] [ Guardar y siguiente ▶ ]   │
│ ✅ PDF de 15 páginas (24.3 MB)           │
└─────────────────────────────────────────┘
```

- **Nombre:** viene completado. Se puede editar; cada `/` crea una carpeta.
- **Formatos:** PDF, CBZ e Imágenes se pueden combinar. La extensión recuerda qué tildaste.
- **Miniaturas:** las sospechosas de no ser del capítulo vienen apagadas y con etiqueta **AD**. Pasando el mouse se ve el motivo. Un clic invierte la selección. Si una página no se pudo bajar, su miniatura queda con borde rojo.
- **Guardar y siguiente:** guarda y, si salió completo, abre el capítulo siguiente con el diálogo ya abierto. Aparece cuando se puede saber cuál es el siguiente.
- **Teclado** (con el foco en cualquier parte del diálogo): `Enter` guarda, `Ctrl+Enter` guarda y abre el siguiente, `Esc` cierra.
- **El diálogo se puede arrastrar** desde su barra de título.

### El diálogo "Descargar varios capítulos"

```
┌ 📦 Descargar varios capítulos ────── ✕ ┐
│ DEL [1130] AL [1134] [Marcar]           │
│ [Todos] [Ninguno] [↻ Buscar de nuevo]   │
│ 6 capítulos · 5 marcados · 1 ya guardado│
│ ☑ 1130  Capítulo 1130      ✅ 15 páginas │
│ ☑ 1131  Capítulo 1131      ⏳ bajando…   │
│ ☑ 1132  Capítulo 1132                   │
│ ☑ 1133  Capítulo 1133      ✔ guardado   │
│ ▸ Dirección y nombre de los capítulos   │
│ ☑ PDF   ☐ CBZ   ☐ Imágenes              │
│ ☑ Saltear los que ya guardé             │
│ ☐ Abrir cada capítulo a la vista        │
│ [ Descargar 4 capítulos ] / [ Cancelar ]│
│ (2/4) Capítulo 1131: bajando 9/15       │
└─────────────────────────────────────────┘
```

1. Escribí **Del … al …** y tocá **Marcar** (o `Enter`), o tildá capítulos en la lista.
2. Elegí los formatos y tocá **Descargar**. Mientras baja, el mismo botón dice **Cancelar**.
3. Dejá abierta la pestaña desde donde lo iniciaste: si la cerrás o cambiás de página, el lote se corta. Podés usar otras pestañas mientras tanto.

Cada capítulo se guarda con el mismo nombre y carpetas que al guardarlo de a uno. Al terminar dice cuántos salieron y, de los que no, por qué.

**Pestañas Capítulos / Tomos (desde la 2.10).** Si la página separa los capítulos en tomos, arriba de la lista aparecen dos pestañas. **Capítulos** es la lista de siempre. **Tomos** muestra un renglón por tomo, con su nombre, de qué capítulo a cuál va y cuántos son (y cuántos ya guardaste); los capítulos que no están en ningún tomo van juntos en "Sin volumen". Tildar un tomo marca todos sus capítulos y destildarlo los desmarca; si solo algunos están marcados, la casilla queda a medias. Las dos pestañas muestran lo mismo de dos maneras: se puede tildar un tomo y después, en Capítulos, sacar uno suelto. Si la página no separa en tomos, las pestañas no aparecen.

Dentro de "Dirección y nombre de los capítulos" hay un renglón **Ejemplo:** con la carpeta y el nombre con que se va a guardar el primer capítulo marcado. Si no escribiste la serie y la página es un listado, donde va la serie dice `(serie)`: sale del título de cada capítulo al abrirlo.

### La burbuja flotante

- **Clic:** abre el diálogo de guardar.
- **Arrastrar:** la mueve a cualquier lugar de la pantalla; recuerda la posición para todos los sitios.
- **Botón "i":** abre el cartel de controles rápidos, con **Descargar varios capítulos**, **No mostrar en este sitio** y **Ocultar burbuja en todos lados**.
- **Reactivar:** desde el ícono de la extensión (en todos lados, o en el sitio de la pestaña abierta), o en "Guardados, sagas y opciones".

### El ícono de la extensión

Además de los botones de guardar y de varios capítulos: **📚 Sitios de manga y cómics** (sección 4.11), mostrar u ocultar la burbuja (en general y en el sitio abierto), apagar el recorrido automático de la página, y **⚙️ Guardados, sagas, sitios y opciones**.

---

## 4. Funciones en detalle

### 4.1 Detección de páginas (`collectPages`)

Recorre todos los `<img>` de la página en orden del documento (que es el orden de lectura del sitio) y, para cada uno:

1. **Obtiene la URL real** (`imgUrl`):
   - Si la imagen tiene un atributo de carga diferida (`data-src`, `data-lazy-src`, `data-original`, o `data-srcset` / `data-lazy-srcset`, de donde toma la más grande) y todavía muestra un placeholder (menos de 250 px de ancho), usa la URL del atributo.
   - Si no, usa `src` / `currentSrc`.
   - Descarta URLs `data:` y `blob:` y convierte rutas relativas en absolutas.
2. **Elimina duplicados** (la misma URL dos veces cuenta una sola vez).
3. **Clasifica por estado de carga:**
   - *Ya cargada:* usa su tamaño real (`naturalWidth`/`naturalHeight`).
   - *Sin cargar* (lazy con placeholder, o `loading="lazy"` que el navegador aún no bajó): la carga en segundo plano con `new Image()` para medirla (`probeSize`, hasta 8 s). Se miden **de a 6**: todas juntas, con una conexión lenta las últimas se quedaban sin tiempo y contaban como caídas.
   - *Rota* (cargó pero mide 0): se anota como fallida.
4. **Descarta lo chico:** menos de 250 px de ancho o de alto (íconos, logos chicos, banners finos).

Devuelve `{ pages: [{url, w, h, external, flag}], failed, locked }`, donde `failed` son las páginas de la carpeta del capítulo que no cargaron.

**Páginas sin dirección para bajar (`locked`).** Algunos lectores no muestran las páginas como imágenes con dirección: las arman en el momento y las muestran como imágenes `blob:` (MANGA Plus). La extensión no las guarda. Se cuentan las imágenes `blob:` grandes o que todavía están cargando; los `<canvas>` no se cuentan, porque muchos sitios comunes tienen canvas de adorno o de publicidad. Si hay 2 o más, y lo que sí tiene dirección no arma un capítulo (no hay una carpeta con la mayoría de las imágenes) o es menos que esas, lo que queda a la vista (el logo, banners o promociones del sitio) viene destildado, para no guardarlo como si fuera el capítulo.

**No hay un aviso especial (desde la 2.9.1).** De la 2.8.1 a la 2.9.0 el diálogo mostraba un recuadro naranja con 🔒 y el lote frenaba en el primer capítulo con ese mensaje. Se sacó a pedido. Ahora:

- el diálogo de guardar dice "No encontré páginas del capítulo en esta página." y no deja guardar;
- en un lote, el capítulo sale como cualquier otro "sin páginas", y el lote para si pasa 3 veces seguidas;
- la burbuja sigue sin aparecer (sección 4.7).

### 4.2 Filtro de publicidad (`flagNonPages`)

Marca con un motivo (`flag`) lo que probablemente no es una página del capítulo. Las marcadas vienen destildadas en el diálogo, y en un lote no se incluyen.

| Regla | Motivo que se muestra | Qué atrapa |
|---|---|---|
| La imagen está dentro de un link a otro dominio | `enlace a otro sitio` | Avisos publicitarios clicables |
| Está fuera de la "carpeta del capítulo" | `fuera de la carpeta del capítulo` | Logo del sitio, banners, imágenes de otras secciones |
| Termina en `.gif` | `GIF animado` | Banners animados |
| Está entre las últimas 3 y su proporción no encaja con el resto | `formato distinto al resto` | Páginas de créditos, "unite al scan", avisos al final |

**Link a otro dominio:** la regla solo vale si lo tiene la mitad de las imágenes o menos. Si lo tienen casi todas, es el lector el que envuelve cada página en un link (por ejemplo, a su CDN) y no se marca ninguna.

**Carpeta del capítulo:** es la carpeta de URL donde está la mayoría de las imágenes (por ejemplo `/mangafiles/es/todos/1134/`). Solo se usa si tiene al menos 3 imágenes y al menos la mitad del total; si no, esta regla no se aplica.

**Proporción "que encaja":** se calcula la mediana de ancho/alto de las páginas buenas y se compara cada página contra ella. Encaja si la relación está entre 0,75 y 1,33 (página normal), entre 1,6 y 2,4 (doble página) o entre 0,42 y 0,6 (página simple en un capítulo con mayoría de dobles). Solo se revisa la cola final contigua: apenas una página encaja, se deja de marcar. Requiere al menos 5 páginas buenas. **No se aplica** en tiras largas tipo webtoon (mediana de ancho/alto menor a 0,4) ni cuando menos de dos tercios de las páginas se parecen entre sí: ahí no hay un formato contra el que comparar.

### 4.3 Nombre y carpetas automáticos (`detectChapter`, `nameFor`, `suggestName`)

1. Toma el título de la página: primero `og:title`, si no `document.title`, si no el primer `<h1>`. Le quita todo lo que está después de ` | `.
2. Separa **serie** y **número** probando, en orden:
   1. **Palabra clave + número en cualquier parte:** `Serie Capítulo 12: título del capítulo`, `Serie - Chapter 12`, `Serie Ch. 12`, `Serie Cap. 12`, `Serie #12`. Lo que sigue al número es el título del capítulo y no se usa. La palabra clave tiene que ir **separada** de la serie por un espacio o guion: así `Bleach 686` da la serie `Bleach` y no `Blea` + `ch 686`.
   2. **Número adelante:** `Capítulo 12 - Serie`, y también `[#104] Serie` (así titula MANGA Plus).
   3. **El número de la dirección aparece suelto en el título** (desde la 2.8.4 va antes que "número al final"): ese es el capítulo, aunque el título termine en otro número. `Leer Serie 7 Español Online - 2026` con la dirección `…/serie-7/` es el capítulo 7 y no el 2026. La serie es lo que hay antes de ese número (`Leer One Piece 1134 Online` → `One Piece`); si aparece dos veces vale la última (`Kaiju No. 8 8`). El número de la dirección es el último de la ruta, entero y de hasta 5 cifras, o un parámetro como `?capitulo=12`, `?cap=`, `?chapter=`, `?ch=`, `?c=`, `?ep=`. De un código largo como `/viewer/2010289` no se saca nada (hasta la 2.8.0 salía el "capítulo 10289").
   4. **Número al final:** `Serie 12`, `Serie Manga 12 - Nombre del sitio`. Antes se quita el último tramo después de ` - ` si no tiene números y el primero sí.
   5. **`#104 Serie`**, sin corchetes. Va después de "número al final" para que `#1 Lector de manga: Serie 1134` sea el capítulo 1134.
   6. **El título no trae el número:** sale de la dirección, y la serie es el título sin números.
3. Limpia la serie (`cleanSerie`): saca `Leer …` del principio, y `… Vol. 3`, `… Tomo 3`, `… Manga` del final.
4. Arma el nombre (`nameFor`):
   - número con 4 dígitos (`0001`, `1134`) para que ordene bien alfabéticamente; el decimal se conserva (`1134.5`), así no pisa al capítulo entero;
   - si la serie tiene tabla de sagas, agrega la carpeta de saga con prefijo numérico (para elegir la saga se usa la parte entera: el `1057.5` va a `10 Wano`).

Resultado: `Serie/NN Saga/Serie NNNN` o, sin tabla de sagas, `Serie/Serie NNNN`.

**Plantilla de nombres (desde la 2.10).** Ese resultado es la plantilla predeterminada, `{serie}/{saga}/{serie} {numero}`. En opciones → "Cómo se guardan los archivos" se puede escribir otra. Una `/` crea una carpeta y cada marcador se reemplaza por el dato del capítulo (`contextoPlantilla`):

| Marcador | Qué pone | De dónde sale |
|---|---|---|
| `{serie}` | La serie, ya limpia | Del título de la página, o la que escribas en el lote |
| `{numero}` | El número con 4 cifras (`0005`, `1134.5`) | Del título o la dirección; en un lote, de la lista |
| `{saga}` | La carpeta de saga (`11 Saga Final`) | De la tabla de sagas de esa serie; vacío si no tiene |
| `{volumen}` | El tomo del capítulo (`Tomo 3- La huida`) | Del agrupado de la pestaña "Tomos". **Solo en un lote** |
| `{titulo}` | El nombre del capítulo en la lista | Del texto de su link. **Solo en un lote** |
| `{anio}` | El año en que se guarda | La fecha de la máquina |
| `{sitio}` | El sitio (`sitio.com`) | La dirección de la página |

- **Un marcador sin valor no deja rastro** (`sanitizarPlantilla`): no queda la carpeta vacía, ni el separador que lo unía al resto (`-`, `_`, `,` o `·`, con sus espacios), ni los paréntesis o corchetes que lo encerraban. Con `{serie}/{volumen}/{serie} {numero} - {titulo}`, un capítulo de un lote queda `Serie/Tomo 2/Serie 0004 - Capítulo 4` y uno guardado de a uno, `Serie/Serie 0004`.
- **Limpieza para Windows:** en cada tramo, `\ : * ? " < > |` y los caracteres de control se cambian por `-` (varios seguidos, por uno solo), se quitan los puntos del principio y los puntos y espacios del final, se limita a 100 caracteres y se evitan los nombres reservados. Una `/` o `\` **dentro de un dato** (un título "Ida/Vuelta") se cambia por `-`: solo las barras escritas en la plantilla crean carpetas.
- **La predeterminada es el nombre de siempre:** si no hay plantilla guardada, o la guardada es igual a la predeterminada, el nombre lo arma `nameFor` como en las versiones anteriores, sin pasar por la plantilla. Con una propia, `nameFor` llama a `nombrePorPlantilla`.
- **Avisos en opciones:** si la plantilla no tiene `{numero}` ni `{titulo}` (todos los capítulos de una serie se llamarían igual; Chrome los guarda como "nombre (1)") y si tiene un marcador que no existe (`{capitulo}`), que quedaría escrito tal cual.
- **La vista previa y el guardado usan el mismo código** (`plantilla.js`): lo que muestra opciones es lo que después se guarda. Un cambio de plantilla vale en las pestañas ya abiertas, sin recargarlas.
- **El registro de guardados** anota la serie y el número de cada capítulo guardado con una plantilla propia, porque ahí la primera carpeta puede ser el sitio o el año y el nombre terminar en el título: con eso la página de guardados sigue agrupando por serie y diciendo qué falta. El `ComicInfo.xml` del CBZ toma la saga de la tabla y no de la carpeta.

**Sagas.** Viene incluida la de One Piece (archivo `sagas.js`):

| Carpeta | Capítulos |
|---|---|
| 01 East Blue | 1–100 |
| 02 Alabasta | 101–216 |
| 03 Skypiea | 217–302 |
| 04 Water 7 | 303–441 |
| 05 Thriller Bark | 442–489 |
| 06 Guerra en la Cumbre | 490–597 |
| 07 Isla Gyojin | 598–653 |
| 08 Dressrosa | 654–801 |
| 09 Whole Cake Island | 802–908 |
| 10 Wano | 909–1057 |
| 11 Saga Final | 1058 en adelante |

Las de otras series se cargan en "Guardados, sagas y opciones" (sección 4.10), sin tocar el código.

**Limpieza de nombres** (`sanitizeSegment`): cada tramo del nombre se limpia para que Windows lo acepte. Reemplaza `< > : " \ | ? *` y caracteres de control por espacios, quita puntos y espacios al inicio y al final, limita a 100 caracteres y evita nombres reservados (`CON`, `NUL`, `COM1`…). Los acentos se conservan.

**Respaldo:** si el título no se puede interpretar, se usa el título tal cual. En ese caso, si antes guardaste algo de ese mismo sitio en una carpeta, se antepone esa carpeta.

### 4.4 Recorrido de la página y aviso de páginas faltantes

Al abrir el diálogo, si no llegaste al final de la página (con un margen de 300 px), **la página se recorre sola**: baja desde arriba de a 90 % de pantalla cada 300 ms hasta el final (relee la altura en cada paso porque puede crecer), espera hasta 6 s a que terminen de cargar las imágenes que aparecieron, vuelve a donde estabas y cuenta las páginas de nuevo. Mientras tanto ya se ven las miniaturas de lo que había. Se puede apagar desde el ícono de la extensión ("Recorrer la página sola…"); apagado, vuelve el aviso con el botón **Recorrer la página**.

El diálogo muestra un aviso naranja cuando:

- **una o más páginas del capítulo no cargaron** (fallaron o tardaron más de 8 s). Solo cuentan las de la carpeta del capítulo: un banner roto del sitio no dispara el aviso;
- **no llegaste al final de la página** y el recorrido automático está apagado.

Además, mientras el diálogo está abierto, cada vez que termina de cargar una imagen nueva de la página se recalcula la lista (con 800 ms de espera para agrupar cargas seguidas). Lo que tildaste o destildaste a mano se respeta, también si lo hiciste mientras se estaba recalculando.

### 4.5 Marca de "ya guardado"

- Cuando un guardado termina **sin errores y con todas las páginas elegidas**, se anota en `savedChapters` con la ruta, la fecha, la cantidad de páginas y la dirección de la página. Si alguna página no se pudo leer, el archivo se guarda igual pero **no** se anota, y el diálogo dice qué páginas faltaron.
- La dirección que se anota (`pageKey`) es la ruta más los parámetros después del `?` (ordenados), sin los de seguimiento (`utm_…`, `fbclid`, `gclid`, `ref`). Así, en los lectores donde todos los capítulos comparten la ruta y cambian por `?capitulo=12`, cada capítulo se reconoce por separado. Al comparar, una barra final de más o de menos no cuenta.
- Al abrir el diálogo, se busca primero por la ruta del nombre actual y, si no coincide, por la dirección de la página. Así avisa aunque le cambies el nombre, e indica con qué nombre lo guardaste.
- Es solo informativo: no impide volver a guardar. Si el archivo ya existe, Chrome agrega `(1)`, `(2)`… al nombre.
- En un lote, los ya guardados aparecen con **✔ guardado** y se saltean (salvo que destildes "Saltear los que ya guardé").

### 4.6 Formatos

| Formato | Contenido | Imágenes |
|---|---|---|
| **PDF** | Un archivo `.pdf`, una página por imagen | JPG y PNG sin recomprimir (sin pérdida); WebP/GIF/AVIF convertidas a JPG calidad 0,92 |
| **CBZ** | Un archivo `.cbz` (ZIP) + `ComicInfo.xml` | Todas las originales, sin tocar |
| **Imágenes** | Carpeta con `pagina_001.jpg`, `pagina_002.png`… | Todas las originales, sin tocar, con la extensión de su tipo real |

Ver la sección 7 para el detalle interno de cada uno.

### 4.7 Burbuja flotante

- **Cuándo aparece:** cuando hay 3 o más imágenes ya cargadas de al menos 250 px de ancho y 600 px de alto en la misma carpeta (las miniaturas del diálogo no cuentan, ni las imágenes `blob:`, que no tienen dirección para bajar). Se revisa a los 1,5 s y a los 5 s de cargar la página, y además cada vez que termina de cargar una imagen o bajás por la página (agrupado cada 700 ms), hasta que aparece. Después de 40 revisiones sin que la página parezca un capítulo, deja de mirar, para no gastar en páginas que no son de manga.
- **Sitios que cambian de página sin recargar:** si cambia la dirección, la burbuja se oculta y se vuelve a revisar desde cero.
- **Arrastre:** usa Pointer Events con captura del puntero. Un movimiento menor a 5 px se considera clic. La posición se guarda como distancia al borde derecho e inferior (`fabPos`) y se limita para que la burbuja nunca quede fuera de pantalla.
- **Cartel de ayuda:** se abre hacia abajo si la burbuja está a menos de 340 px del borde superior, y hacia la derecha si está a menos de 280 px del borde izquierdo. Se cierra al hacer clic fuera.
- **Ocultar/mostrar:** `fabEnabled` la apaga en todos lados y `fabBlockedHosts` en un sitio; todas las pestañas escuchan el cambio y muestran u ocultan la burbuja al instante.

### 4.8 Varios capítulos seguidos

**De dónde sale la lista** (`collectChapters`). Se juntan tres fuentes:

1. **Links `<a>` del mismo sitio** cuya dirección termina en un número de hasta 5 dígitos (con o sin decimal, `/`, `.html` o `.php` al final, o en un parámetro como `?capitulo=`). Se agrupan por *molde*: la dirección con el número sacado. Vale el grupo más grande, así que la paginación (`/page/2`), las noticias (`/noticias/2026`) o el mismo capítulo en otro idioma quedan afuera. Tampoco entran los links del **archivo por fecha** de un blog (ver más abajo).
2. **Opciones de un `<select>`** (el desplegable de capítulos de muchos lectores): sirve si el valor es el número, una dirección, o si el número está en el texto de la opción.
3. **El rango "Del … al …"**: los números que no están en la lista se agregan armando la dirección con el molde, que se ve y se puede corregir en "Dirección y nombre de los capítulos" (`{n}` es el número).

El molde sale de la dirección de la página si tiene número (estás en un capítulo); si no, del grupo de links más grande; y si no hay nada, se supone "esta dirección + `/número`" y el campo queda a la vista para revisarlo. Esto último es lo que pasa en la portada de una serie que muestra el primer capítulo sin número en la dirección.

**Archivo por mes o por día (`isDateArchive`, desde la 2.8.6).** Los sitios armados como un blog (WordPress y parecidos) traen en todas las páginas una tira de links al archivo: `/2021/01/` con el texto "enero 2021", `/2021/02/`… y a veces un calendario con links por día (`/2021/01/15/`). Terminan en un número chico, igual que un capítulo, pero abren la página con **todo lo publicado ese mes**. Hasta la 2.8.5 la extensión los tomaba como capítulos: la lista mostraba "enero 2021, febrero 2021…", el "capítulo 1" era enero y lo que se guardaba era un archivo con los capítulos de ese mes mezclados. Ahora se descartan:

- un link `…/AAAA/MM/` (año de 1900 a 2099, mes de 1 a 12) cuyo texto nombra un mes (en español o inglés) o ese mismo año. Sin eso se deja pasar, porque podría ser el capítulo 1 de una serie cuyo código en el sitio es 2021;
- un link `…/AAAA/MM/DD/` (día de 1 a 31);
- en los dos casos, si el texto dice "Capítulo", "Chapter", "Cap", "Ch" o `#12`, es un capítulo y entra.

Vale para los links, para las opciones de un desplegable (el archivo suele venir también como "Elegir el mes") y para la dirección de la página misma: si estás parado en la página de un mes, no se toma como "el capítulo 1" sino como un listado, y se ofrecen los capítulos que esa página enlaza.

**Direcciones que terminan en un archivo (desde la 2.8.7).** Si la dirección de la página termina en un archivo (`.html`, `.htm`, `.php`, `.asp`, `.aspx`, `.jsp`, `.cgi`) sin el número al final, y la página tampoco tiene links de capítulos, **no se supone nada**: "esta dirección + `/número`" daría `…/capitulo-104-espanol.html/1`, que no existe en ningún sitio. Hasta la 2.8.6 se suponía igual, y el lote abría pestañas a páginas inexistentes. Ahora el campo "Dirección" queda vacío y abierto, un aviso naranja dice que no se encontraron los otros capítulos y por qué, y "Del … al …" avisa que sin una dirección con `{n}` solo se marcan los de la lista. Guardar el capítulo abierto no cambia. Si el número está al final (`…/serie-12.html`) el molde sale de la dirección como siempre, y si la página tiene links a capítulos valen los links.

**Direcciones con un código del sitio.** Hay sitios donde la dirección no lleva el número del capítulo sino un código interno: en MANGA Plus, `/viewer/2010289` es el capítulo 104, y el 103 tiene otro código que no se puede deducir. Se reconoce cuando el último tramo de la ruta tiene un número de 6 cifras o más y la página tampoco tiene links de capítulos (si los tiene, como en el listado de una serie con un código en su dirección, valen los links). Si la dirección termina en un número de hasta 5 cifras **se confía en ella aunque el título diga otro número**: la 2.8.1 la descartaba en ese caso, y eso rompía el lote cuando el título terminaba en un año o cuando el sitio cambia de capítulo sin recargar y deja el título viejo. Con un código, **no hay molde**: el campo "Dirección" queda vacío y abierto, un aviso naranja explica por qué, la lista trae solo el capítulo abierto (con su dirección) y "Del … al …" marca solo los de la lista. Si sabés cómo son las direcciones, se escribe el molde con `{n}` y vuelve a funcionar el rango. Tampoco se arma "Guardar y siguiente". Hasta la 2.8.0 se suponía "esta dirección + `/número`" y el lote abría pestañas a direcciones inexistentes como `/viewer/2010289/01`.

**Ceros adelante.** Hay sitios donde el capítulo 5 es `/05`. Para cada número agregado por rango se prueba primero como lo usa el sitio (si ya se sabe), después `5`, `05` y `005`; cuando una forma con ceros funciona, se recuerda para ese sitio (`batchPad`) y ya no se pierde tiempo en las siguientes.

**Tomos (desde la 2.10).** Al armar la lista, `collectChapters` le anota a cada capítulo el título que tiene encima en la página, si nombra un tomo (`seccion`):

- Se recorren en orden los títulos (`<h1>` a `<h6>` y `<summary>`) y los links. Cada título de hasta 80 caracteres pasa a ser el vigente para los links que siguen.
- El título vale como tomo si dice volumen, vol., tomo, saga, arco, temporada, parte o libro (o sus nombres en inglés): es `SECCION_RE`. Uno que no lo dice ("Comentarios", "Últimos capítulos") corta el tomo anterior y no se anota.
- Si un capítulo está enlazado dos veces (en un bloque de "Últimos capítulos" y en su tomo), vale donde tenga un tomo encima.
- En un desplegable, el tomo es el grupo de la opción (`<optgroup label="Volumen 3">`).

Con eso, `tomosDe` arma los grupos de la pestaña "Tomos": hacen falta **al menos dos tomos distintos** en la lista (un solo título arriba de todo no inventa un tomo) y **al menos dos capítulos** por tomo; los demás van a "Sin volumen". Los capítulos agregados por rango o pegados como links no tienen tomo. El tomo de cada capítulo es también su `{volumen}` en la plantilla de nombres. El criterio está en `agrupar.js`, el mismo archivo que usa el programa de escritorio para mostrar los capítulos por volumen.

**Cómo se baja cada capítulo.** La pestaña donde abriste el diálogo maneja el lote y le pide los capítulos de a uno al service worker (`batchChapter`). Para cada uno:

1. Espera 1,5 s (menos en el primero), para no cargar al sitio.
2. Abre el capítulo en una **pestaña en segundo plano**, al lado de la tuya. Ahí el sitio arma la página como siempre, aunque lo haga con JavaScript.
3. Espera a que termine de cargar y a que las imágenes de la carpeta más poblada dejen de sumarse (misma cantidad, 3 o más, en tres consultas seguidas cada 700 ms). Si a los ~10 s no hay nada que parezca un capítulo, sigue igual y el paso siguiente lo informa.
4. Le pide al content script de esa pestaña que se guarde solo (`autoSave`): mismas funciones que el guardado a mano (detección, filtro, nombre, sagas, formatos, "ya guardado"). Con menos de 3 páginas no guarda y responde "Sin páginas".
5. Cierra la pestaña y devuelve el resultado.

Un capítulo tiene 4 minutos como máximo. **Cancelar** cierra la pestaña del capítulo en curso y no sigue con los demás.

**El lote para solo** (2.8.1):

- **3 capítulos seguidos "sin páginas"** (`BATCH_MAX_EMPTY`): si todavía no se guardó ninguno, la dirección no debe ser la de los capítulos, así que lo dice y abre "Dirección y nombre de los capítulos" para revisarla; si ya se guardaron algunos, avisa que puede que el sitio no tenga más con esa dirección. Los marcados que faltaban quedan tildados para volver a intentarlo.

Ahí el resultado empieza con "Parado:" en vez de "Listo:".

**Resultado por capítulo:** ✅ con la cantidad de páginas; ⚠️ *incompleto* si alguna página no bajó (se guarda igual, no se anota como guardado); ⚠️ *sin páginas* si la dirección no llevó a un capítulo; ⚠️ *falló* por cualquier otro motivo. El detalle queda abajo del botón.

**Pegar los links de los capítulos (desde la 2.9).** Para cuando la extensión no puede sacar los capítulos de la página, o cuando ya tenés los links. En el diálogo, **Pegar los links de los capítulos** abre un cuadro donde se pega el texto como venga: un link por renglón o varios juntos, con o sin algo adelante (`01: https://…`, `Capítulo 12 - https://…`) y con renglones sin link en el medio (títulos como "Capítulos 01–09"), que se ignoran. Pueden ser de cualquier sitio, no solo del de la página abierta. Con **Usar estos links** la lista del diálogo pasa a ser esa, todos marcados, cada uno con su número (`chaptersFromLinks`):

- **El número escrito adelante** de cada link (`12: link`), si todos lo tienen y no se repite.
- **El número que trae el propio link** en el nombre de su página: `…/2021/01/serie-manga-07-espanol.html` es el 7, aunque esté en el medio y aunque la carpeta de la fecha cambie de un link a otro. Si el nombre tiene varios números (`serie-2-cap-7-2025`), vale el que cambia de un link a otro. También sirve `?capitulo=7`. Un código de 6 cifras o más no se toma como número.
- **El orden en que están pegados**, desde el número que se ponga en "desde" (o el de "Del", o 1), cuando los links no traen número o se repite. Se puede forzar con "Número: en el orden pegado", y "al revés" es para listas que vienen del último capítulo al primero.

El mensaje de abajo dice cuántos links tomó, de qué número a cuál, de dónde sacó el número, qué números faltan en el medio (si son pocos) y cuántos repetidos no entraron (el mismo link con `#algo` o con barra final cuenta como repetido). Queda a la vista el campo **Serie**: conviene escribirla, porque el nombre de cada archivo se arma con esa serie y el número de la lista (con sus sagas, si la serie las tiene cargadas). Si se deja vacía, la serie sale del título de cada página. El número de la lista **manda sobre el del título** de la página (`fixed`), así un título que termina en un año no cambia el nombre. Lo demás es igual que en cualquier lote: los ya guardados se saltean, se puede destildar, cancelar, y a los 3 links seguidos sin páginas para. Hasta 3000 links por vez. **↻ Buscar de nuevo** suma lo que encuentre en la página sin pisar los links pegados.

**"Abrir cada capítulo a la vista":** abre cada capítulo en primer plano y recorre la página antes de guardar. Es más lento y molesto, pero es la salida para los sitios que solo insertan las imágenes cuando la página está a la vista.

**Serie:** por defecto sale del título de cada capítulo. Si escribís una, se usa esa para todos (con sus sagas, si tiene).

### 4.9 Guardar y siguiente

El capítulo siguiente (`nextChapterUrl`) es, en orden: el menor número mayor al actual en la lista de capítulos de la página; si no hay, el `rel="next"` de la página; si no, la dirección actual con el número + 1 (respetando los ceros adelante). Después de guardar completo se anota una marca en el `sessionStorage` de la pestaña y se navega; al cargar el capítulo siguiente, la extensión ve la marca (vale 60 s) y abre el diálogo apenas la página parece un capítulo.

### 4.10 Guardados, sagas y opciones

Página propia de la extensión (`opciones.html`), desde el ícono → **⚙️ Guardados, sagas, sitios y opciones**.

- **Capítulos guardados:** por serie, con cuántos hay, de cuál a cuál y **cuáles faltan** en el medio. Cada capítulo se puede quitar del registro (no borra el archivo), o toda la serie. Buscador.
- **Exportar / Importar copia:** un archivo `.json` con el registro y las opciones. Al importar, los capítulos se suman (si uno está en los dos lados, queda el más nuevo) y del resto solo se trae lo que acá no estaba configurado.
- **Sagas:** un cuadro de texto con un bloque por serie, separados por una línea en blanco: el nombre de la serie tal como sale en el nombre del archivo y, debajo, una saga por línea con `desde-hasta Nombre` (`1058- Saga Final` para la última). Las tuyas se suman a las incluidas y, si son de la misma serie, las reemplazan.
- **Sitios donde la burbuja no aparece:** la lista, con un botón para volver a mostrarla en cada uno.
- **Cómo se guardan los archivos (2.10):** la plantilla de nombres (sección 4.3). Un campo para escribirla, botones con cuatro armadas (Predeterminada, Sin sagas, Por tomo, Por año) y, debajo, cómo quedaría guardado un capítulo de un lote y uno guardado de a uno. **Guardar plantilla** la deja en `esquemaNombres`; con la predeterminada (o el campo vacío) se borra esa clave. La copia exportada la incluye, y al importar se trae si acá no había una.
- **Mis sitios de manga y cómics:** un cuadro para pegar la lista entera, y un formulario para agregar, editar y quitar de a uno (nombre, dirección, tipo, idiomas, si se puede descargar y descripción). Ver 4.11.

### 4.11 Sitios de manga y cómics

Desde el ícono de la extensión → **📚 Sitios de manga y cómics**. Es **tu lista** de accesos directos, **dividida en descargables y para leer**: **tocar el nombre abre el sitio en una pestaña nueva** y la **i** de al lado despliega qué tiene.

**Desde la 2.8.5 la extensión no trae sitios cargados.** La lista es la que cargás vos, pegándola entera en opciones (más abajo). Mientras esté vacía, el popup lo dice y ofrece el botón **📋 Pegar mi lista de sitios**, que abre opciones en esa sección.

```
┌ ‹  📚 Sitios de manga y cómics ─────────┐
│ Tipo    [ Todos | Manga | Cómics ]       │
│ Idioma  [ Todos | Español | Inglés ]     │
│ [Buscar sitio…]                          │
│ 📥 Descargables                    4  ▾  │  ← tocar el título la pliega
│   El sitio da el archivo o la extensión… │
│ ⭐ Clásico         TUYO  MANGA  ES   (i) │
│ ⭐ Mi lector       TUYO  MANGA  ES   (i) │
│ 👁 Para leer en el sitio           1  ▾  │
│   No ofrecen descarga: los capítulos…    │
│ ⭐ Solo lectura    TUYO  MANHWA EN   (i) │
│    Manhwa · Inglés                       │  ← la i abierta
│    ⭐ Agregado por vos · para leer        │
│    manhwa en inglés                      │
│ 5 sitios: 4 descargables y 1 para leer   │
│ [＋ Agregar esta página a mis sitios]    │
│ [📋 Pegar o editar mi lista]             │
└──────────────────────────────────────────┘
```

- **Pegar una lista** (opciones → Mis sitios de manga y cómics → Pegar una lista), para cargar muchos sitios de una vez. Se pega el texto como venga, con una dirección por renglón, y `leerLista` (`sitios.js`) detecta sola cada dato:
  - **Formas que entiende:** `Nombre: https://sitio.com — descripción`; la dirección sola (el nombre sale de la dirección); sin `https://` (`sitio.com/manga`); un link de Markdown (`- [Nombre](https://sitio.com) descripción`); renglones con viñeta o numerados; y varias direcciones solas en un mismo renglón (un sitio cada una). Si un renglón tiene nombre y dos direcciones, la primera es el sitio y la otra queda en la descripción.
  - **Títulos de grupo:** un renglón sin dirección, como `Manga en español:` o `Cómics en inglés`, fija el tipo y el idioma de los renglones que siguen, hasta el próximo título.
  - **Tipo:** manga, manhwa, webtoon, cómics o mixto. Sale primero del texto del renglón, después de la dirección (`mangas-algo.com`) y por último del título de grupo. Si nada lo dice, queda "Manga y cómics".
  - **Idioma:** español (español, castellano, latino, spanish) o inglés (inglés, english), del renglón o del título de grupo.
  - **Antes de agregar** se ve lo que detectó: cuántos sitios, cuáles ya están en tu lista y cuántos venían repetidos. La casilla **Se pueden descargar** (tildada de entrada) decide si esa tanda va a Descargables o a Para leer. Los que ya estaban no se duplican (misma dirección, sin contar `www.` ni la barra final).
  - **La lista de abajo** dice cuántos son descargables y cuántos para leer, tiene un buscador, **Editar** y **Quitar** en cada uno, y **Quitar todos**.
- **La división** (2.8.3), lo más importante de la lista:
  - **📥 Descargables:** los que marcaste con "Se puede descargar" (y, si alguna vez se incluyen sitios, los que dan el archivo, tienen licencia libre o se guardan con la extensión: ✅, 🟢 y 📥).
  - **👁 Para leer en el sitio:** el resto.
  - Cada sección muestra cuántos sitios tiene con los filtros puestos. Tocando el título se pliega o se despliega, y queda así la próxima vez. Por ejemplo, plegando "Para leer" quedan solo los descargables.
  - La regla está en `esDescargable` y `dividirSitios` (`sitios.js`).
- **En cada fila:** un ícono que dice si se puede guardar, el nombre, una etiqueta con el tipo (MANGA, MANHWA, WEBTOON, CÓMICS, TIRAS, HISTORIETA o MIXTO) y los idiomas (ES, EN).
- **La i:** tipo, modelo (gratis, gratis con anuncios, freemium o suscripción), idiomas, si se puede guardar y una descripción corta.
- **Si se puede guardar**, con estos valores:

| Ícono | Valor | Significa |
|---|---|---|
| ✅ | Se guarda con la extensión | Probado con la extensión |
| 🟢 | Permite copias | Dominio público o licencia libre (Creative Commons), aunque la extensión quizá necesite una adaptación para ese sitio |
| 📥 | El sitio da su propia descarga | Regala o vende el archivo (PDF, CBZ, EPUB) sin DRM: mejor bajarlo de ahí |
| 👁 | Solo para leer | Sus términos no dejan copiar o el contenido está protegido. La extensión no se usa ahí |
| ❔ | Condiciones sin verificar | No se pudo confirmar |
| ⭐ | Agregado por vos | Un sitio de tu lista |

- **Filtros**, que valen para las dos secciones:
  - **Tipo:** Todos, Manga (incluye manhwa, webtoon y mixtos) o Cómics (incluye tiras, historieta y mixtos).
  - **Idioma:** Todos, Español o Inglés. Los botones se arman con los idiomas que aparecen en la lista (`idiomasDe`), así que si se suma un sitio en otro idioma aparece su botón solo.
  - **Buscador:** mira nombre, descripción, tipo y dirección.
  - Tipo, idioma y secciones plegadas se recuerdan (`sitiosFiltro`); la búsqueda no. Si venías de la 2.8 con "En español" tildado, arranca en Español.
- **Tus sitios** llevan la etiqueta TUYO y van por nombre dentro de su sección: en Descargables si los marcaste con **Se puede descargar**, y si no en Para leer. Además de pegar la lista, se agregan de a uno desde opciones o con **＋ Agregar esta página a mis sitios** (agrega la portada del sitio de la pestaña abierta, con el nombre que sale del título, en Para leer; después se edita en opciones).
- **Sitios incluidos: ninguno.** Hasta la 2.8.4 la extensión traía una lista propia (85 sitios en la 2.8, recortada a 23 en la 2.8.2). Se sacó en la 2.8.5 a pedido: la lista es la del usuario. El arreglo `SITIOS` de `sitios.js` quedó vacío y el código sigue aceptando sitios incluidos por si vuelven. Lo que se había relevado sigue en `research_notes/Lista de sitios manga y cómics/`.

### 4.12 Marcos: el lector en un iframe (2.11)

El script corre en la página y en cada uno de sus iframes (`all_frames`). Cada marco cuenta sus candidatas con `countCandidates`, y el service worker les pregunta a todos de una vez (`contarMarcos`, con `chrome.scripting.executeScript({ allFrames: true })`).

- **A quién se le habla** (`tellTab`): `save` y `autoSave` van al marco con más candidatas (`marcoCon`); `batch`, a la página, porque la lista de capítulos está ahí. Si empatan gana el de más arriba: con las mismas imágenes en la página y en un iframe se guarda una sola vez.
- **La burbuja en un solo marco:** el marco que parece un capítulo manda `candidato` antes de mostrarla; el service worker cuenta de nuevo, le contesta si gana y a los demás les manda `ceder`. No anota quién ganó: así no depende de seguir despierto. Una página sin iframes no pregunta nada.
- **De quién es el capítulo:** en un iframe, el nombre, el número, la dirección para el registro y el sitio son los de la página de arriba. Se piden con `contexto` (`pedirArriba`), que funciona aunque el iframe sea de otro origen, y los usan `nombreAca`, `capituloAca`, `claveAca` y `sitioAca`.
- **Un lote:** la espera a que el capítulo se arme mira el marco que más tiene (no la suma), y el progreso y las notas vuelven al marco que los pidió (`frameId`).

### 4.13 La cola del lote, la insignia y el aviso (2.11)

La cola es lo que pidió el último lote y cómo le fue a cada capítulo. Vive en `chrome.storage.local.cola` (ver la sección 8) y la escribe solo el service worker, de a un cambio por vez (`conCola`): cada cambio lee, modifica y escribe, y dos a la vez se pisarían.

- **Se escribe** al encolar (`colaNueva`) y en cada cambio de estado (`colaMarca`): `pendiente`, `listo` o `fallo`, este último con su motivo. El capítulo que sale bien lo anota además el propio service worker al terminar `batchChapter`: vale aunque la pestaña del lote ya se haya cerrado. Los que fallan los anota la pestaña, que sabe si quedaba otra forma de la dirección por probar.
- **Al terminar** (`colaFin`): si quedó todo `listo` se borra; si no, queda. El diálogo de varios capítulos la ofrece al abrirse en ese sitio (`mostrarCola`): **Reanudar (N)** con lo pendiente, **Reintentar los N que fallaron** (`colaReintentar` los pasa a pendiente) y **Descartar la cola**.
- **Al seguir** (`seguirCola`), la lista del diálogo pasa a ser lo que falta. Los capítulos cuya dirección se había armado con el número (`armado`) se vuelven a armar, por si el sitio usa ceros adelante; lo que se saltea por estar ya guardado se da por listo.
- **Insignia** (`insignia`): `hechos/total` en el ícono mientras corre (azul), verde o roja al terminar; se limpia al cerrar el diálogo (`insigniaLimpiar`).
- **Notificación** (`avisarFin`): el resumen y los botones "Reintentar los que fallaron" (si hubo fallas) y "Mostrar la carpeta". Un lote cancelado a mano no avisa.
  - **Qué botón es cuál** queda anotado al mostrarla, con el lote del que es (`avisoBotones`, `avisoCola`, desde la 2.11.4): un toque se entiende aunque el service worker se haya dormido y aunque la cola haya cambiado desde que se mostró. Hasta la 2.11.3 se deducía de la cola del momento, y "Mostrar la carpeta" de una notificación de un solo botón reintentaba si otro lote había dejado fallas (y "Reintentar" abría la carpeta si la cola ya se había cerrado).
  - **Chrome llama a `alTocarAviso`** con la notificación y el número del botón; las pruebas lo llaman igual (en Node con `chrome.*` simulado y en el navegador, en el service worker de verdad), así lo que hace cada botón ya no se prueba a mano. El toque en sí, sobre la notificación que dibuja Windows, sigue a mano (pasos más abajo, en la sección 11).
  - **Reintentar** hace lo mismo que el botón Reintentar del diálogo: vuelve a la pestaña de la serie (reconocida como la reconoce la extensión, sin los datos de seguimiento de la dirección), o la abre; espera a que termine de cargar (también si estaba descartada para ahorrar memoria, que se recarga al activarla); y le pide `batch` con `reintentar`, que abre el diálogo y corre `seguirCola(true)`. El lote frena lo que el sitio haya pedido esperar antes de cada capítulo. La notificación de un lote cuya cola ya reemplazó otro no retoma la de ese otro.
  - **Mostrar la carpeta** abre la de la última descarga (la ventana no tiene ese botón).

### 4.14 Ritmo, esperas y carpeta base (2.11)

Las reglas están en `ajustes.js` y son las mismas para opciones, las pestañas, el armador y el service worker.

- **Ritmo** (`ritmo`, `normalizarRitmo`): pausa entre capítulos (0 a 10 s; 1,5), descanso cada N capítulos (apagado) de tantos segundos, e imágenes que se miden a la vez (2 a 8; 6), y cuánto esperar cuando el sitio dice "esperá" (429) sin decir cuánto (`espera429`, 0 a 600 s; 60: la usan el freno del lote y, desde la 2.11.8, cada imagen, que igual no espera más de 2 minutos de una vez: un valor mayor que 120 solo alarga el freno del lote; su campo en las opciones es de la 2.11.8, antes solo lo cambiaban las pruebas). `pausaAntes(hechos, ritmo)` da los milisegundos antes de cada capítulo. Lo que se pasa de los límites queda en el límite.
- **Una página que responde 429 o 503** (`fetchRetry`, `esperaReintento`): se espera lo que diga `Retry-After` (segundos o una fecha, con tope de 2 minutos desde la 2.11.6; antes, uno) y se reintenta hasta 3 veces. Si no lo dice (o manda algo que no se entiende): con un **503**, 2, 4 y 8 segundos; con un **429**, lo que diga el ritmo de las opciones (`ritmo.espera429`: un minuto de fábrica; desde la 2.11.8, en la 2.11.7 siempre un minuto), y mientras tanto no se pide ninguna otra imagen de ese sitio (2.11.7; hasta la 2.11.6, 2, 4 y 8 s también con un 429, sin freno). **Un segundo 429 sin cabecera de la misma imagen**, después de haber esperado por el primero, la da por vencida con su motivo ("HTTP 429: el sitio volvió a pedir esperar, sin decir cuánto") y vuelve a poner el freno (2.11.8: antes eran tres esperas, tres minutos por página). Esas esperas no gastan los reintentos comunes.
- **El sitio pide esperar con un capítulo de un lote (429 o 503):** da lo mismo que lo responda la página del capítulo o sus imágenes (desde la 2.11.1; antes un 503 en las imágenes contaba como una falla común y el lote seguía pidiendo).
  - **La página:** lo ve el service worker después de cargarla (`performance.getEntriesByType('navigation')[0].responseStatus`) y contesta "HTTP 429: el sitio pidió esperar" (o 503). Desde la 2.11.2 lee además la cabecera `Retry-After` de esa respuesta: de la navegación solo se ve el código, así que la junta `webRequest.onHeadersReceived` (documentos, `main_frame`) en `pedidos`, por pestaña.
  - **Las imágenes:** el lote guarda con `soloEntero`. En el armador, la primera página que queda afuera por un 429 o un 503 —después de sus esperas— corta el capítulo: las que faltaban no se piden, no se arma nada a medias y el error es el mismo, "HTTP 503: el sitio pidió esperar". Un archivo incompleto dejaría después el entero como `nombre (1)`. El armador devuelve también lo que dijo el sitio (`esperar: { status, retryAfter }`), aunque no haya armado nada.
  - **Cuánto frena el lote:** lo dice la regla del freno, la misma del programa (sección 4.19). El service worker anota hasta cuándo no pedirle a ese sitio en `esperaSitio` (`chrome.storage`, por nombre del sitio), y la pestaña del lote lo mira **antes de cada pedido** (`frenar`), con la cuenta regresiva a la vista ("sigo en N s"). Frena el reintento de ese capítulo y también el capítulo que sigue.
  - **Qué hace el lote:** `pidioEsperar` reconoce los dos códigos. El lote espera lo que pidió el sitio, una sola vez reintenta ese capítulo; si vuelve a fallar queda en la cola como falla con "el sitio pidió esperar", para **Reintentar**, y el capítulo siguiente igual espera antes de pedirse.
  - **Guardando de a uno** (el diálogo) no hay `soloEntero` ni freno: el capítulo se guarda con lo que bajó y el aviso dice por qué faltó el resto ("No se pudo bajar la página 3 (el sitio pidió esperar: HTTP 503)").
  - **`webRequest` solo escucha mientras un lote tiene un capítulo abierto** (`escuchar`): un oyente registrado siempre despertaría al service worker con cada página que se abre en el navegador. El permiso no suma advertencias al instalar (el acceso a todos los sitios ya estaba; ver sección 9).
- **`esperaPedida` y `esperaDelSitio`:** ver la regla del freno (sección 4.19).
- **Carpeta base** (`carpetaBase`, `validarCarpeta`, `aplicarCarpeta`): la carpeta de Descargas donde va todo, con `{sitio}`, `{serie}` y `{anio}`. No acepta `..`, `.`, una barra adelante, una letra de unidad ni marcadores desconocidos. Si igual llega mal (una copia importada), al guardar vale `MangaReader`: no es motivo para no guardar.

### 4.15 Adaptadores por sitio (2.11)

`adaptadores` guarda, por host, `{ contenedor, imagenes, ignorar: [], patron }`. Se editan en opciones.

- `imagenesDeLaPagina` decide de qué imágenes se parte: las del adaptador (`imagenesConAdaptador`) o, si no hay o sus selectores no sirven, todas las de la página. La usan `collectPages`, `countCandidates` y `looksLikeChapter`, que la buscan con `typeof`: el programa de escritorio usa esas tres funciones sin el resto del archivo, y ahí no existe.
- **Con un adaptador no se filtra nada** (`hayAdaptador`): lo que señalan sus selectores son las páginas. `flagNonPages` no corre. Desde la 2.11.1 tampoco queda nada de las otras reglas de la detección automática, que hasta la 2.11.0 seguían valiendo:
  - **el lado mínimo** (250 px) no se mira en `collectPages`, en `countCandidates` ni en `looksLikeChapter`: entran las tiras de un webtoon, más bajas que eso. Una imagen que no cargó sigue contando como página caída;
  - **la carpeta con más imágenes:** `countCandidates` cuenta todas las del adaptador, estén en la carpeta que estén (con cada página en su carpeta contaba 1 y el lote no las veía llegar);
  - **el mínimo de 3:** para la burbuja alcanza con una imagen cargada donde dice el adaptador, y `autoSave` guarda un capítulo de una o dos páginas.
  - Lo que no sea una página (un píxel de seguimiento adentro del contenedor) se saca con `ignorar`.
- `contenedor` puede coincidir con varios bloques; `imagenes` se busca adentro del contenedor, o en toda la página si no hay; si señala un bloque en vez de una imagen, se toman las de adentro; `ignorar` saca lo que coincida o esté adentro de algo que coincida.
- `patron` (con `{n}`) queda puesto como dirección de los capítulos al abrir el diálogo de varios capítulos.
- **Selector inválido:** opciones lo avisa y no lo guarda (`selectoresInvalidos`). Si igual llega a una página (una copia importada), `imagenesDeLaPagina` lo ataja y sigue la detección automática; desde la 2.11.1 el diálogo de guardar lo avisa ("el adaptador de este sitio tiene un selector inválido: busqué las páginas como siempre"). Hasta la 2.11.0 el motivo se anotaba en `adaptadorRoto` y no se mostraba.
- **Probar en esta página:** opciones manda `probarAdaptador`; el service worker busca la pestaña de ese host que se usó último, lo prueba en cada marco y devuelve lo del que más encontró: cuántas imágenes y las primeras 3 direcciones.
- Al cambiar el adaptador con el diálogo de guardar abierto, se busca de nuevo y la selección empieza de cero.

### 4.16 Orden de las páginas y teclado (2.11)

- **Orden:** el de `pages` es el del PDF, el del CBZ y el de la numeración de las imágenes. `moverPagina` (arrastrar una miniatura, o ▲▼), `ordenarPaginas('invertir' | 'numero')`. `numeroDeImagen` saca el número del nombre del archivo (el último que tenga). Con `ordenManual` puesto, una búsqueda posterior respeta el orden y agrega lo nuevo al final.
- **Teclado:** los dos diálogos llevan `role="dialog"`, `aria-modal` y `aria-label`; `atraparFoco` hace que Tab no salga del diálogo; `recordarFoco` y `devolverFoco` devuelven el foco a donde estaba en la página. Entre miniaturas, `flechasMiniaturas`: flechas (la de arriba y la de abajo saltan una fila de 5), Inicio y Fin; Alt + flecha izquierda o derecha la cambia de lugar. La barra espaciadora no necesita código: cada miniatura es un botón, y dice su estado con `aria-pressed`.
- **Varios capítulos:** "Ordenar por número" e "Invertir" (`ordenarCapitulos`, `alReves`): el orden de la lista es el orden en que se bajan.
- **Links pegados:** `quitarGuardados` saca los que ya están en el registro (salvo que se haya destildado "Saltear los que ya guardé") y el mensaje dice cuántos.

### 4.17 Menores de la 2.11

- **Registro en CSV** (`registroCsv`, en `opciones.js`): Serie, Capítulo, Número, Fecha, Páginas, Dirección y "Guardado como", separado por punto y coma y con BOM, que es lo que abre bien Excel en español.
- **Tamaño estimado de un lote** (`estimarLote`): cada capítulo guardado anota `kb`; el promedio de los de ese sitio (o de esa serie, si hay dos o más) por la cantidad a bajar. Desde `AVISO_TAMANO_KB` (200 MB) se avisa.
- **Versión nueva** (`versionRemota`): una vez por día, al abrir el popup, se lee el `README.md` de la rama `main` del repositorio (dice cuál es la carpeta de la última versión) y el `manifest.json` de esa carpeta, que es el que manda. Si es más nueva que la instalada (`compararVersiones`), aparece un punto en el popup.

### 4.18 Páginas dibujadas de fondo (2.11.3)

Hay lectores que no usan `<img>`: pintan cada página como fondo de un bloque (`background-image`, a veces un SVG con el escaneo adentro) o con un `<image>` de SVG. Hasta la 2.11.2 la detección no los veía y se quedaba con cualquier imagen suelta de la página: en Issuu guardó 18 tapas de otras publicaciones, que es peor que fallar porque parece que anduvo. La regla se ajustó después de tres revisiones adversariales, que la probaron contra páginas que no son capítulos (diarios, foros, catálogos, sitios empaquetados con Vite o webpack): lo que sigue es cómo quedó.

- **De dónde salen** (`fondosDe`): el estilo calculado de cada elemento y de su `::before` y `::after`; los atributos de carga diferida (`data-bg`, `data-background`, `data-background-image`, `data-bg-src`, `data-lazy-background`, `data-bgset`: la página todavía no se pintó, como `data-src` en las `<img>`); las reglas de las hojas que se pueden leer (las de otro sitio no), con las direcciones relativas a la hoja; `image-set()` (la de mayor resolución: `x`, `dppx`, `dpi`); y los `<image href>` de los SVG en línea. Los degradés y `none` no tienen dirección. El fondo de `<html>` y `<body>` es el de la página entera. De las reglas vale solo lo que el estilo calculado no muestra (un `:hover`, una clase que se pone después): un elemento que ya tiene su fondo se queda con ese, como en la cascada, y un `@media` que no se cumple no cuenta. Una `data:` de menos de 20 000 letras es un ícono incrustado, no un escaneo; las `blob:` no se pueden bajar.
- **La serie** (`serieDeFondo`): la dirección con los números como `#` (y los códigos de 12 letras o más que tienen números, sin la palabra de adelante). Las páginas de un capítulo son una serie: `cap/7/01.png`, `cap/7/02.png`; `page_1.svg`; códigos en una carpeta; `cap/7/3/full.webp`; `imagen.php?cap=7&p=3` (la consulta cuenta solo si la ruta no tiene números: así `?w=20` no separa una página de su miniatura borrosa). Los adornos no: una dirección sin ningún número no es de ninguna serie (`logo.png`, `lupa.svg`), y los nombres de un empaquetador (`logo-Bx3kQ9_z.png`, `header-D4fT7aQ1.png`) son series distintas.
- **Qué entra** (`fondosDelContenedor`):
  1. De cada serie se sacan las que no son páginas: las que están adentro de un link a otro sitio (un recomendado patrocinado) o a otra parte de esta misma página (una tira de miniaturas para saltar de página, `#p3`; `linkQueNoEsPagina`), y las tapas: si tres o más llevan a páginas distintas del mismo sitio por el link que las envuelve o por el de su tarjeta (`linkDeTarjeta`: el bloque más chico, desde ella misma hasta cuatro niveles más arriba, que tiene links, si no junta otras imágenes de su misma serie y sus links van todos al mismo lugar; puede tener otras imágenes, como la foto y el avatar de una nota). Un listado en `/manga` cuyas tarjetas llevan a `/manga/obra-12` son tapas; en una aplicación con rutas por `#` (`#/obra/12`) también.
  2. Entra la serie que parece un lector: dos o más, sin `data:` ni direcciones de miniaturas (`thumbs`, `mini`, `small`, `preview`, `blur`, `lqip`, `placeholder`); entre esas, la más grande; a igualdad, la que se pinta más arriba. Una serie `data:` solo entra si no hay una con dirección (Issuu pone el mismo escaneo como `data:` adentro de la página que pinta de fondo). Y tiene que estar **junta en un bloque**: si el bloque que la junta es el `<body>` (el logo en el encabezado, la lupa, el pie), es de adornos, salvo que las imágenes sean hijas directas del `<body>`.
  3. De esa serie, lo que está en el bloque que la concentra (`contenedorDeFondos`: el más de adentro que tiene al menos ocho de cada diez; así entran también las páginas que llegan en tandas), una imagen por página (`unaPorPagina`: si una página está dibujada dos veces, queda la de arriba —la entera sobre su miniatura borrosa, la del `::after` sobre el fondo del bloque—), más lo que esté en su misma carpeta y en ese bloque con un nombre sin número (la tapa del capítulo, los créditos), en el orden del documento.
  - Sin el lado mínimo de 250 px: una página dibujada de fondo puede no tener caja propia, y un SVG puede no decir su tamaño. Vale que la imagen se haya podido cargar.
- **Cuándo van en lugar de las `<img>`** (`elegirFondo`, `fondoValeAca`): con candidatas de las dos clases ganan las `<img>`. Los fondos entran solo si no queda ninguna `<img>` que pueda ser una página (las tapas de una grilla y lo que el filtro marcó no cuentan), o si el adaptador lo pide. Y tienen que parecer un lector: en la página, dos o más de una serie; en un iframe, el marco tiene que ser grande como un lector (400 × 400 o más: los avisos miden 300×250, 728×90, 300×600) y no un reproductor de video (su póster va de fondo); ahí vale también una sola imagen (el lector de Issuu muestra de a una página).
- **El diálogo lo dice:** "N de N páginas · páginas dibujadas de fondo", con la salida al adaptador, porque es una deducción. Si el lector de fondo no se puede leer (páginas `blob:` o que no cargan), no se ofrecen las imágenes sueltas: "No encontré páginas del capítulo en esta página. El lector las dibuja de fondo y no se pudieron leer."
- **Un lector que dibuja una sola página** (como el de Issuu, de a una): desde la 2.11.4 el diálogo lo dice, "1 de 1 páginas · páginas dibujadas de fondo · el lector muestra una página por vez: se guarda la que está a la vista". Se mira cuántas dibuja el lector (`total`), no cuántas cargaron: a uno de dos páginas al que le falló una no se lo toma por uno de a una (dice que una no cargó). Un capítulo de una sola `<img>` no lo dice.
- **Grilla de tapas** (`esGrillaDeTapas`): si las `<img>` no arman un capítulo y casi todas (nueve de cada diez, y tres o más) son tapas (llevan a otras páginas del sitio, casi todas distintas), son la portada de un sitio o las tapas alrededor de un lector: se muestran destildadas y el diálogo dice "Lo que hay son tapas que llevan a otras páginas del sitio". Es lo que se ve en Issuu si se abre el diálogo antes de que cargue el lector. Con menos (la página de un lector de a una y tres "relacionados") se ofrecen todas, como siempre. Se mira cuando las imágenes no arman la carpeta de un capítulo (3 o más en una carpeta que junte la mitad, como en `flagNonPages`); desde la 2.11.4 vale igual para lo que cuenta cada marco (`countCandidates`): hasta la 2.11.3, unas tapas que compartían carpeta (3 de 18, las subidas de un mes) contaban como el capítulo, aunque el diálogo ya ofrecía las páginas de fondo.
- **Marcos, burbuja y lotes:**
  - `countCandidates` (lo que cuenta cada marco para el service worker) y `looksLikeChapter` (la burbuja) usan una lectura rápida (`fondosDe(…, rapido)`: el estilo calculado del elemento, los atributos de carga diferida y los `<image>`). La burbuja la recuerda 2 s (`fondosRecientes`); el conteo para el service worker lee cada vez, porque el lote espera a que el número deje de cambiar.
  - Un marco con `<img>` que cuentan cuenta esas; si no, su lector de fondo. En la página de arriba, menos de 3 páginas de fondo no compiten con un iframe grande (puede ser un lector en `<img>` de otro sitio, que cuenta lo suyo). Si la página tiene menos de 3 `<img>` grandes en total y un iframe del mismo sitio de 400 × 400 o más con un lector de fondo (`lectorDeFondoEnMarcos`: dos o más de una serie, o una con número si el iframe es una página del sitio y no un `about:blank`, que es como se ponen muchos avisos), cuenta 0 para que gane el iframe.
  - La burbuja necesita tres o más de una serie, y mira los fondos solo si no hay `<img>` que el diálogo ofrecería (todas menos una grilla de tapas): deciden igual.
  - **En un lote** (`autoSave`), si el capítulo sale de fondos deducidos (sin adaptador), se esperan hasta 8 s a que aparezcan `<img>` que cuenten (`countCandidates(true)`): un sitio que arma la página con JavaScript puede tener banners de fondo numerados antes que las páginas. Si aparecen, mandan ellas.
- **Adaptador con "Las páginas están dibujadas de fondo"** (`fondos: true` en el adaptador; `fondosDelAdaptador`): no se filtra nada. Entran las imágenes de fondo de todos los bloques de `contenedor` (o de la página), en su orden y una por página, salvo lo que diga `ignorar`, y si dice `imagenes`, solo las de esos elementos. "Probar en esta página" usa lo mismo.
- **Páginas SVG** (`esSvg`, `desdeSvg` en `offscreen.js`): un SVG no entra en un PDF ni en un CBZ. Si trae una sola imagen y nada más dibujado, se usa esa sin recodificar: embebida como `data:` (también con el base64 cortado con entidades `&#10;`) o bajándola si viene por dirección. Si tiene algo más (texto, trazos, un recorte; un rectángulo transparente no cuenta) o varias imágenes, se dibuja entero en un canvas como JPG. Un SVG con varias imágenes de afuera no se puede dibujar (saldría en blanco): la página cuenta como que no se pudo leer. **El tamaño del dibujo** (`medidaDeSvg`, 2.11.5): si el `<svg>` de afuera no dice su ancho en números (no lo dice, o lo dice en %, como el `width="100%"` de Issuu), vale el de su `viewBox`; si lo dice en números (con `px` o sin), el que le da el navegador. Hasta la 2.11.4, "100%" pasaba por un ancho en números (la expresión tomaba el "1" del principio) y el navegador le inventaba un tamaño de 300 × 150 con la forma del `viewBox`: una página de 200 × 300 salía de 100 × 150, achicada. Se encontró el 05-12-2026 con la primera prueba de este camino en un navegador (sección 11).
- **El programa de escritorio** saca estas funciones sueltas (`generar.js`): su explorador las usa igual. Su `pareceListado` mira primero las imágenes grandes, con la misma regla de `flagNonPages`: si 3 o más están en una carpeta que junta la mitad, deciden ellas (un catálogo de verdad con un capítulo destacado de fondo sigue siendo un catálogo); si no, decide el lector de fondo de tres o más páginas (es un capítulo aunque tenga alrededor tapas de otras obras repartidas en varias carpetas). Hasta la 2.11.3 se miraba primero el lector de fondo, y ese catálogo pasaba por un capítulo.
- **Lo que no reconoce:** un lector cuyas páginas llevan cada una a otra página (`…/pagina/2`, `?p=2`) tiene la forma de un listado y se toma por tapas; un lector de una página por vez en la página de arriba (no en un iframe); páginas con códigos cortos en el nombre (`p-a8f3e9c1.jpg`: cada una queda en su serie); y diapositivas numeradas sin link (`slide1.jpg`…) juntas en un bloque se pueden tomar por un lector. Para todo eso está el adaptador.

### 4.19 El freno: cuánto no pedirle nada a un sitio que pidió esperar

**Esta es la única regla, y vale igual para la extensión (los lotes) y para el programa de escritorio (su cola).** Está escrita una sola vez en el código: `esperaDelSitio(retryAfter, ritmo)` de `ajustes.js`, que se arma sobre `esperaPedida(retryAfter)`. El programa la usa sin copiarla (`frenoDe`, en `programa/src/freno.js`, con el `ajustes.js` que `generar.js` copia de la extensión).

Cuando un sitio contesta **429 o 503**, en la página de un capítulo o en sus imágenes (también las que carga la página misma, desde la 2.11.4: sección 4.20):

| Lo que dice `Retry-After` | Cuánto no se le pide nada a ese sitio |
|---|---|
| Segundos o una fecha | Eso, con tope de **un minuto** |
| Nada (no vino la cabecera) | **Un minuto** |
| Algo que no se entiende, o una fecha ya vencida | **Un minuto** |
| `0` | No frena |

El "un minuto" sin cabecera es `ritmo.espera429` (`esperaDelSitio(retryAfter, ritmo)`): en la extensión, el de las opciones (desde la 2.11.8 tiene su campo, "Si el sitio dice 'esperá' (429) sin decir cuánto, esperar N segundos", de 0 a 600); sin nada guardado, y en el programa, 60 s.

- Mientras dura, no sale nada para ese sitio: ni el reintento de ese capítulo (aunque se toque **Reintentar** enseguida, o el botón del aviso), ni el capítulo que sigue. La pantalla muestra la cuenta regresiva: "el sitio pidió esperar: sigo en N s".
- La pausa de siempre entre capítulos (1,5 s) corre aparte, haya freno o no.
- Desde la 2.11.4 la cuenta regresiva de la extensión vuelve a leer la espera cada segundo: si mientras tanto el sitio pidió más (por ejemplo, a otro lote del mismo sitio), se espera eso. Y si varias imágenes pidieron esperar, queda la que más pidió, contada desde que llegó cada respuesta.
- `esperaPedida` sola (lo pedido con tope de un minuto, o `null` si no vino, no se entiende o es una fecha vencida) es también la que usa el armador para la espera de una imagen suelta antes de reintentarla (`esperaReintento`: lo pedido, con tope de 2 minutos; sin cabecera, 2, 4 y 8 s con un 503 y un minuto con un 429, desde la 2.11.7; desde la 2.11.8 ese minuto también es `ritmo.espera429`, el mismo del freno del lote, y un segundo 429 sin cabecera de la misma imagen la da por vencida).
- Hasta la 2.11.1 la extensión frenaba siempre un minuto; hasta la 0.10.2 el programa, sin cabecera, seguía con la pausa de siempre (1,5 s). Desde la 2.11.2 y la 0.10.3 es esta tabla en los dos.

### 4.20 Las imágenes que carga la página de un capítulo (2.11.4)

Hasta la 2.11.3, de un capítulo de un lote se miraba la respuesta de su página (`main_frame`) y la de las imágenes que pide el armador al guardar, pero no la de las que carga la página misma. Si el sitio contestaba 429 o 503 a una de las páginas cuando la cargaba la página, esa imagen quedaba rota sin decir por qué, y el lote guardaba el capítulo con las que habían cargado: en la prueba, un PDF de 5 páginas de un capítulo de 6, con "1 página del capítulo no cargó", sin frenar al sitio y con el capítulo siguiente saliendo enseguida. Es el mismo defecto que la 0.10.3 arregló en el programa.

- **Qué se escucha:** mientras un lote tiene un capítulo abierto, `webRequest.onHeadersReceived` escucha también las imágenes (`image`), con la cabecera. Al cerrar el capítulo se borra lo anotado de su pestaña; al cerrar el último, se deja de escuchar (`escuchar`).
- **Qué se anota** (`imagenesEnEspera`, por pestaña): la dirección, el código, el `Retry-After` y la hora de cada imagen que respondió 429 o 503. Una imagen que se redirige se sigue por su pedido (`requestId`): queda anotada también con la primera dirección, que es la que pidió la página. Una que después responde bien —con la misma dirección, o con la misma y algo agregado a la consulta, como hacen los lectores que reintentan con `?t=…`— se borra. Hasta 200 por pestaña.
- **Lo que dice cada marco** (`paginasQueCuenta`): además de cuántas candidatas tiene, las direcciones de las páginas que cuenta, cargadas o no (también las rotas y las que todavía muestran el marcador de la carga diferida), la dirección que el navegador pidió de cada una si es otra (`srcset`), cuáles cargaron y si hay un adaptador. Si lo que cuenta el marco es su lector de fondo, las de fondo.
- **Cuál cuenta** (`imagenesQuePidieronEsperar`): la regla del programa —una de la carpeta de las páginas que no quedó entre las que cargaron; si después cargó, no faltó; una de otra carpeta (un aviso, un banner, la tapa de un "relacionado") no corta; sin ninguna página, cualquiera—, con lo que la extensión necesita además: cuenta también una falla que es una de las páginas aunque esté en otra carpeta (con un adaptador cada página puede estar en la suya, y ahí no vale "la carpeta de la mayoría"), sea por su dirección, por la que pidió el navegador o por la primera si se redirigió. Un marco que dice que tiene páginas pero no cuáles (el script de una versión anterior) no decide.
- **Cuándo se mira:** antes de pedirle al marco que guarde (`driveChapter`, paso 2b), con lo que contó el marco elegido en la última vuelta que anduvo; ahí, además, solo si alguna de sus páginas no cargó (si cargaron todas, nada faltó). Y otra vez en el capítulo, justo antes de guardar: `autoSave` pregunta `imagenEnEspera` con las páginas ya medidas y las que no cargaron, y eso cubre las que se pidieron recién ahí, al medir las que faltaban. Las dos preguntas usan la misma regla, en el service worker.
- **Cuando una cuenta:** el sitio queda frenado por el mismo camino de siempre (`anotarEspera` → `esperaSitio`, la regla de la 4.19), una vez por cada imagen que cuenta, con lo que pidió cada una desde que llegó su respuesta: queda la que más pide. No se le pide al marco que guarde, no se escribe nada, y el capítulo queda en la cola para Reintentar con "el sitio pidió esperar (HTTP 503)". El lote lo reintenta una vez después del freno, como cuando lo pide la página. Desde la 2.11.4 el motivo lleva el código también cuando lo pide la página o el armador.
- **"Ya estaba":** si el lote saltea los guardados y el capítulo resulta estar guardado (por su nombre o por la dirección de su página, lo mismo que mira el diálogo: `yaGuardado`), sigue siendo "ya estaba": queda listo en la cola, el resumen lo cuenta aparte ("1 ya estaba guardado") y el sitio igual queda frenado. Sin "Saltear los que ya guardé" no se pregunta: se lo quería bajar de nuevo, y queda para Reintentar.
- **Guardando de a uno no se corta nada:** se guarda lo que bajó. Si una página del capítulo no cargó porque el sitio pidió esperar, el diálogo lo dice ("1 página no cargó: el sitio pidió esperar (HTTP 503)"), el resultado también, y el capítulo no queda anotado como guardado: se puede volver a guardar entero en un rato. El código sale del registro de tiempos de la página (Resource Timing, `codigoDeEspera`, anotado apenas llega para que no lo pierda cuando el registro se llena), que lo da para las imágenes del mismo sitio o de uno que lo permite; de otro sitio no se sabe, y dice solo que no cargó. Guardar de a uno no frena al sitio: el freno es de los lotes (como con el armador desde la 2.11.2).
- **Lo que no cubre:** si el service worker se reinicia en medio de un capítulo, lo anotado se pierde y decide la pregunta de `autoSave`, con lo que vea desde ahí; una página que el lector vuelve a pedir con otra ruta (no solo otra consulta) y carga sigue contando como faltante al guardar; el documento de un iframe del lector que responde 429 o 503 no se escucha (sí sus imágenes).

### 4.21 Un desplegable de capítulos que el sitio llena al tocarlo (2.11.5)

En one-piece-fans2.com, el sitio principal, los capítulos no tienen links: se eligen con un desplegable. Ese desplegable trae dos opciones, "Lista de capítulos" y "Cargando...", hasta que alguien lo toca; recién ahí el sitio pide la lista y lo llena con los 1.201 capítulos (del 1201 al 01, con cero adelante en los menores a 10). Hasta la 2.11.4, "Descargar varios capítulos" veía el desplegable sin cargar y mostraba un solo capítulo, el abierto, con el rango sugerido "del 1 al 1": se podía escribir el rango a mano, pero la lista no servía. Se vio el 05-12-2026, cuando por primera vez se miró qué hacía ese "Cargando..." (era un pendiente desde el 21-11-2026).

- **Qué lo despierta:** solo un clic. Se probó evento por evento sobre el sitio real: el foco, `focusin`, `pointerdown`, `mousedown` y pasar el mouse no hacen nada; `click` lo llena (de 2 a 1.202 opciones).
- **Qué hace la extensión** (`despertarDesplegables`, en `content.js`): al abrir el diálogo de varios capítulos, y con "Buscar de nuevo", a cada desplegable de la página con hasta 3 opciones y una que dice "Cargando…" (o "Loading…", y lo mismo en portugués, francés, italiano y alemán: `CARGANDO_RE`) le manda un clic. Un clic de un script no abre la lista ni elige nada: no hay `change`, así que la página no navega. Los demás desplegables (el idioma, uno ya cargado) no se tocan.
- **Cuando se llena** (`buscarCapitulos`): se espera hasta 10 s a que crezcan las opciones de la página (se cuentan todas, por si el sitio cambia el desplegable por otro) y 300 ms más, y se vuelve a buscar. Si la lista quedó como al abrir (nada tildado, el rango sin cambiar), se busca desde cero, y el rango sugerido pasa a ir del capítulo abierto al último; si ya se tocó algo, se conserva, como con "Buscar de nuevo". Si empezó un lote o se cerró el diálogo, no se toca nada. Un desplegable ya lleno no se vuelve a tocar.
- **En el sitio real** (05-12-2026, `probar_sitio.js`): con la 2.11.4, "1 capítulo, del 1 al 1"; con la 2.11.5, "1201 capítulos", del 1 (`01`) al 1201, y el rango del 1 al 1201, igual que lo que dice el propio sitio de su último capítulo (`server.php?…&last=1` devuelve 1201). Un lote del 1200 y el 1201 bajó los dos enteros (15 y 17 páginas) en 13 s.
- **El programa** (0.11.4) usa la misma regla, sacada de la extensión por `generar.js`: el explorador despierta el desplegable antes de juntar los links, también en un capítulo abierto (sección 16.14).
- **Lo que no cubre:** un desplegable que se llena con otro gesto (pasar el mouse, el foco) o que dice otra cosa mientras carga ("Espere…", solo un ícono); una lista de capítulos que no es un `<select>` (un menú armado con `<div>`), que se sigue leyendo por sus links si los tiene.

### 4.22 Encontrar las páginas: lectores de una página por vez y lo que falla en las imágenes (2.11.6)

La fase 2 de la 0.12.0 (pedido del 08-12-2026). Todo está en `content.js` y en `offscreen.js`, así que llega también al programa (`generar.js` saca las funciones nuevas). **Si el lector no dice su total ni tiene un control de "siguiente", nada de la detección nueva corre**: la página se lee como siempre.

- **El total que dice el lector** (`leerContador`, `totalDelLector`, `totalDelCapitulo`): de `data-total` (y parecidos: `data-total-pages`, `data-page-count`), de un desplegable de páginas (opciones 1, 2, 3… en orden, y algo que diga que son páginas), de un `aria-label` o de un texto corto: "3 / 18", "Página 3 de 18", "Page 3 of 18", "18 páginas". Un "3 / 18" suelto cuenta solo si su bloque dice que es un contador (página, count, contador…): una fecha "1/18" no. Si dos textos dicen totales distintos, no se sabe (0). Si el total cambia entre dos lecturas del mismo capítulo, vale el mayor y se anota (`totalCambio`). Se ve en `detectChapter()` (`total`, solo si lo hay) y en `collectPages()` (`total`, `totalCambio`). Una sola imagen grande con un total declarado también "parece un capítulo" (`looksLikeChapter`): la burbuja y el explorador del programa lo ofrecen.
- **Completar lo que falta** (`completarPaginas`): con el total y menos páginas que el total, en este orden: (1) lo que la página trae escrito (`listaDeLaPagina`: `data-images` y parecidos, una variable de un `<script>` como `var pages = […]`, o un `<script type="application/json">`; las cadenas que parecen imágenes, de la carpeta del capítulo, y los nombres sueltos van en esa carpeta); (2) caminar el lector (`caminarLector`, si hay un control de "siguiente"); (3) la secuencia del molde (`moldeDePaginas`). Sin el total pero con "siguiente" y a lo sumo 3 páginas a la vista, se prueban los números que siguen (`extenderSecuencia`). Y si la pestaña es una imagen suelta (la dirección termina en "/01.jpg"), el listado de su carpeta (`listadoDeCarpeta`: el índice que muestran muchos servidores; solo imágenes de esa carpeta, ordenadas por su número). El diálogo dice de dónde salieron ("salieron de el lector, recorrido página por página").
- **Caminar el lector:** el control de "siguiente" es un botón, o un link que no navega (`#`, `javascript:`, o la misma dirección): uno que navega cambia de capítulo. "Capítulo siguiente" no cuenta. Se toca el control y se espera a que cambie la imagen grande (la de más superficie dibujada), hasta 5 s por paso; si el toque no hizo nada, se prueba con → y después con AvPág. Se junta cada imagen nueva, hasta el total o hasta dos pasos seguidos sin cambio. Si el lector no estaba en su primera página, antes vuelve al principio (con el desplegable de páginas, o tocando "anterior"). Al terminar, en el diálogo, deja el lector otra vez en la primera página y la ventana con el scroll donde estaba; en un lote no hace falta (la pestaña se cierra).
- **La secuencia del molde:** con dos páginas seguidas, el único número que cambia en 1 (en el nombre, en la consulta `?p=` o después del `#page=`), lo que va antes y después, y el ancho si va con ceros adelante. Antes de usarla se piden de verdad la primera, la del medio y la última (`verificarSecuencia`; en la extensión, por el documento offscreen, el mismo camino que el armado; en el programa, con la sesión y el proxy de las páginas, y desde la 0.12.4 con el mismo `traer` de la extensión, cargado en el proceso principal: los mismos reintentos, el corte y el freno): si alguna no es una imagen, o si las tres son la misma (un número después del `#` no le llega al servidor), no se usa. **Topes:** 3000 páginas por capítulo (`TOPE_PAGINAS`: también para una lista, un listado o la carga a mano, así un número enorme en un nombre no rellena sin fin); sin el total, 50 números seguidos como máximo (`TOPE_HUECOS`), cortando en el primero que falla dos veces.
- **Cargar a mano** ("Cargar a mano" en el diálogo de guardar; "Revisar páginas" en el programa): carpeta (o la dirección de una página), total, desde y hasta. Arma las direcciones con el molde (`paginasAMano`): el número de la página de ejemplo (el último de su nombre, o de la consulta), o el de las páginas ya encontradas en esa carpeta; si no hay ninguna, 1.jpg, 2.jpg… "001" en Desde dice que van con ceros. Deja la lista para revisar en las miniaturas y no baja nada hasta guardar.
- **El hueco:** "el lector dice 18 y encontré 12", en el diálogo, en el panel de revisión del programa, en el resultado de un lote y en la cola del programa. Desde la 2.11.9, si las que faltan no se pudieron probar porque el sitio pidió esperar, el diálogo y el aviso al guardar lo dicen ("no pude probar las que faltan: el sitio pidió esperar"): no quiere decir que no existan. Desde la 0.12.4, también el panel de revisión del programa ("· no pude probar las que faltan: el sitio pidió esperar (no quiere decir que no existan)", después de "el lector dice 8 y encontré 2"), y en la cola del programa ese capítulo es una espera: no se arma con las que hay y el sitio queda frenado.
- **Un capítulo con menos páginas que el total:** guardando de a uno, se guarda con " (incompleto)" en el nombre (antes de la extensión: "Serie 0005 (incompleto).pdf") y se dice. En un lote no se guarda: queda para reintentar con el motivo; si el intento siguiente de ese capítulo encuentra exactamente las mismas páginas (`intentosCortos` en `chrome.storage.local`, por la dirección del capítulo, una semana), se guarda como incompleto y queda listo en la cola: insistir no cambia nada. El sufijo en la extensión va siempre (en el programa, según su ajuste).
- **Un 429 o un 503 en una imagen de página** (`fetchRetry`): se reintenta hasta 3 veces por imagen, esperando lo que pida el sitio con tope de **2 minutos por espera** (`ESPERA_IMAGEN_TOPE`). Sin `Retry-After`: con un **503**, 2, 4 y 8 s, como antes; con un **429**, **un minuto** (2.11.7; en la 2.11.6, 2, 4 y 8 s también: un sitio que acababa de pedir calma recibía 4 pedidos en 14 s por imagen, con cuatro obreros a la vez). Desde la 2.11.8 ese minuto es el de las opciones (`ritmo.espera429`, 0 a 600 s, para el freno del lote y para la espera de una imagen, pero la espera de una imagen tiene igual el tope de 2 minutos de `ESPERA_IMAGEN_TOPE`: un valor mayor que 120 solo alarga el freno del lote; lo lee el service worker y lo manda con el pedido, porque el documento offscreen no tiene `chrome.storage`; en el programa, 60 s), y **un segundo 429 sin cabecera de la misma imagen** la da por vencida con su motivo ("HTTP 429: el sitio volvió a pedir esperar, sin decir cuánto"): una espera, no tres (eran tres minutos por página, seis por capítulo con el reintento del lote). Con cabecera, el sitio dice cuánto y se respeta hasta 3 veces; con un 503, nada cambió. Si el sitio dijo cuánto, o si fue un 429 aunque no lo dijera (2.11.7), ninguna otra imagen de ese sitio se pide antes de ese momento (el freno vale para todo el armado, también para la imagen que trae una página SVG por dirección, `desdeSvg`, desde la 2.11.8); con un 503 sin cabecera, cada imagen espera lo suyo. **La verificación de direcciones** (`traer`, hasta 20 por pedido: la primera, la del medio y la última de una secuencia, `verificarSecuencia`; y, sin el total, cada número que sigue, de a uno, `extenderSecuencia`) tiene desde la 2.11.8 su propio freno: si el sitio pide esperar con una dirección, la que sigue no sale antes (hasta la 2.11.7 cada una iba por su cuenta). **Desde la 2.11.9 la tanda corta y el freno pasa de un pedido al siguiente** (al final de la 16.19). *La tanda corta:* cuando una dirección se da por vencida por un 429 (el segundo sin cabecera, o las esperas de una cabecera que se entiende, agotadas), no se pide ninguna más de ese sitio en ese pedido; las que no se piden vuelven igual, en su lugar y en el mismo orden, con `error: 'no se pidió: el sitio pidió esperar'` y `esperar: true` (quien consume indexa por posición), y las que quedaron en falla por un 429 o un 503 llevan `esperar: true` y su `status`. Las de otro sitio siguen. Un 503 que agota sus esperas no corta: es "estoy ocupado" y sus esperas son de segundos. *El freno pasa:* queda en el documento offscreen, en un `Map` por sitio (`frenoEntrePedidos`); cada pedido lo toma al empezar y, cuando pone uno, escribe el mayor. Los vencidos se podan al leer y al escribir, y hay un tope de 50 sitios (`FRENO_TOPE`: sobran, se descartan los escritos hace más tiempo). El service worker cerraba el documento offscreen apenas quedaba sin trabajos, y el freno se habría perdido: ahora `traer` contesta también hasta cuándo dura (`frenoHasta`) y el documento no se cierra antes. Con las dos cosas, una verificación contra un sitio que contesta 429 a todo se resuelve en una espera y no en una por dirección. *En el diálogo:* si una verificación no se pudo hacer porque el sitio pidió esperar, `completarPaginas` no prueba ninguna más (cada una sería otra espera) y lo devuelto lleva `esperoAlVerificar`; el diálogo dice "el lector dice 8 y encontré 2 · no pude probar las que faltan: el sitio pidió esperar (no quiere decir que no existan)", y el aviso al guardar de a uno, "⚠️ El lector dice 8 y encontré 2 (no pude probar las que faltan: el sitio pidió esperar)". En un lote, un capítulo así es una espera ("el sitio pidió esperar": queda para reintentar como un 503) y no un intento corto, que se guardaría como incompleto al segundo intento igual. La pestaña espera a `traerImagenes` 30 s, más 30 s por dirección, más dos esperas del tope de una imagen (antes, sin las dos esperas: con un 429 sin cabecera, se daba por vencida antes que el armador). Una imagen que la página no pudo cargar por un 429 o un 503 **ya no corta el capítulo antes de armarlo** (hasta la 2.11.5 el lote lo daba por fallado ahí): el sitio queda frenado igual y la imagen va en su lugar para que el armador la vuelva a pedir; en el diálogo aparece marcada con el código. Al agotarse, el error dice cuál fue: "el sitio pidió esperar (HTTP 503) con https://…/3.jpg". **Desde la 2.11.10 el armado usa el mismo freno** (`loadAll` lo siembra con `frenoSembrado()`, como `traer`; con él van el reintento de una imagen cortada y `desdeSvg`): lo que deja una verificación cortada vale para el armado, y lo que deja el armado, para la verificación siguiente. `build` también contesta `frenoHasta`, y el service worker no cierra el documento mientras dure. **En el programa (0.12.4)** `pagina:traer` es ese mismo `traer`: el `offscreen.js` generado, cargado una vez en el proceso principal (en un contexto aparte, con un `fetch` que pide con la sesión de las páginas y el Referer de la página). El freno que pasa entre pedidos vive ahí mientras el programa esté abierto, con su poda y su tope; el armador, que es otra ventana, lo recibe con el pedido (por sitio, los milisegundos que faltan) y devuelve lo que puso (`frenoPuesto`). La espera ante un 429 sin cabecera (`ritmo.espera429`) se cambia en Ajustes del programa. El detalle, al final de la 16.19.
- **Una imagen cortada** (`imagenCortada`): un JPEG sin su final (FFD9, buscado en su último KB), un PNG sin IEND, un WebP más corto que lo que dice su cabecera RIFF. Se vuelve a pedir sin la caché; si llega igual (el mismo contenido), es así en el sitio: va igual y queda anotada ("La página 4 llega cortada del sitio", `cortadas` en lo guardado). Si llega cortada y distinta, una vez más. Los demás formatos no se miran.
- **Lo que no es una imagen** (`tipoDeImagen`): una página de error que llega con 200 ("probá más tarde", el portal de un WiFi) no entra como página: se reintenta como un corte de red, y si sigue, la página falta.
- **La extensión verifica lo que arma** (`verificarZip`, `verificarPdf`): antes de dar por bueno un archivo lo vuelve a leer: que tenga las páginas que se le pusieron, que todas sean imágenes y que el ZIP cierre (índice, nombres, CRC). Si no, el capítulo queda incompleto. Al leer un ZIP, topes: 4 GB descomprimido en total, 200 MB por entrada y 200 veces lo comprimido (la relación, desde 1 MB), mirados en el índice antes de descomprimir nada.
- **El lote, por inactividad:** un capítulo se da por trabado si pasan 4 minutos sin ninguna novedad (avance del armado, una nota, una espera del armador); hasta la 2.11.5 eran 4 minutos en total.

### 4.23 Listados: los links de serie y las señales de un catálogo (2.11.11)

Dos funciones nuevas en `content.js`, para el programa 0.12.5 (le llegan por `generado/`, como todo lo de la detección): con ellas el programa muestra el catálogo de un sitio entero al pegar su dirección (al final de la 16.19). **La extensión todavía no las usa**: no cambia nada de lo que hace. Sus ayudantes van adentro de cada función, porque el programa las junta en una misma función con su explorador y un nombre repetido no carga.

- **`linksDeSerie()`** → `[{ url, titulo, tapa }]`, en el orden de la página y sin repetir: los links del mismo sitio que llevan a una serie. Se agrupan por la forma de su dirección (cuántos tramos y, con dos o más, el primero: `/serie/alfa/` con `/serie/beta/`, `/library/manga/12/x` con `/library/manhwa/9/y`); gana el grupo más grande, con ventaja para las tarjetas con tapa, y tiene que tener 3 o más. En un grupo de un solo tramo (`/alfa/`, `/acerca/`…) van solo las que tienen tapa, si son la mayoría (60 %). No entran: lo del menú, la cabecera y el pie (`nav`, `header`, `footer`), la paginación (`page`, `pagina`, `pag`, `p`, `/page/N`), los filtros (géneros, etiquetas, autores, estados… en la dirección o en la consulta), los capítulos (la dirección, o un texto que empieza nombrando uno: una tarjeta que dice al final "Cap. 12" sigue siendo de la serie), la página misma y la portada. **El título** sale del encabezado de la tarjeta (un `h1`–`h6` o una clase `title`, `titulo`, `name`, `nombre`); si no tiene, del texto más destacado (la letra más gruesa o más grande: de "MANHWA · Uno · 9.00 · Cap. 12" queda "Uno"); si no, del link, su `title`, el `alt` de la tapa o su `aria-label`. **La tapa**, de la imagen del link o de su tarjeta (el bloque más chico que lo contiene sin llevar a otra parte, subiendo hasta 3 niveles).
- **`detectarCatalogo()`** → `{ candidatos, paginacion, series, esListado, az }`:
  - `candidatos` `[{ url, texto, puntaje }]`, hasta 5, del mejor al peor: los links del mismo sitio que pueden llevar al listado completo. +3 si el texto dice "todas", "todos", "catálogo", "índice", "listado", "biblioteca" o "A-Z"; +2 si dice otra cosa de catálogo ("Directorio", "Library", "Browse", "Explorar", "lista de series"…); +1 si la dirección tiene forma de listado (`/catalogo`, `/biblioteca`, `/series`, `/mangas`, `/todas`, `/az`…); −2 si el texto o la dirección dicen "populares", "recientes", "top", "ranking", "destacados", "últimos"… (un listado parcial). La dirección va sin el número de página (`/biblioteca?orden=populares&page=1` → `/biblioteca?orden=populares`). Mira también el menú (ahí suele estar el link al listado).
  - `paginacion` `{ actual, total, siguiente, primera }`: la página que se ve; cuántas tiene el listado (el número más alto de la barra o del link a la última, o lo que diga la página: "Página 1 de 47", "1 / 47"; 1 si no tiene paginación; `null` si sigue y no se sabe hasta dónde: un "Siguiente" no dice el total); la siguiente (`<link rel="next">`, un link con `rel="next"`, "Siguiente", "Next", "›", o el número que sigue; nunca una anterior); y la del listado sin número de página.
  - `series`: cuántos links de serie tiene. `esListado`: 8 o más (`PISO`) con paginación o fuera de la portada, o 3 o más con paginación fuera de la portada; la portada sin paginación no es un listado (muestra una parte). `az`: una barra de 10 o más links de una letra sola.

---

## 5. Arquitectura

### 5.1 Archivos

| Archivo | Rol | Dónde corre |
|---|---|---|
| `manifest.json` | Declaración de la extensión, permisos, atajo, scripts | — |
| `agrupar.js` | Criterio para agrupar capítulos por tomo (`SECCION_RE`, `tomosDe`). Lo comparte el programa de escritorio | En cada pestaña |
| `plantilla.js` | Plantilla de nombres: reemplazo de marcadores y limpieza de la ruta (`aplicarPlantilla`) | En cada pestaña y en la página de opciones |
| `sagas.js` | Tabla de sagas incluida | En cada pestaña y en la página de opciones |
| `estilos.js` | La hoja de estilos de los diálogos y la burbuja, como texto (`MR_CSS`): `content.js` la adopta adentro del shadow root. Desde la 2.11 reemplaza a `styles.css`, que se inyectaba en la página | En cada pestaña |
| `ajustes.js` | Las reglas de los ajustes (`MR_AJUSTES`): ritmo y esperas, adaptadores, carpeta base, estimación de tamaño y versión nueva. Sin interfaz ni `chrome.*`. Desde la 2.11 | En cada pestaña, en opciones, en el popup, en el documento offscreen y en el service worker (`importScripts`) |
| `content.js` | Detección de páginas, filtro, adaptadores, nombre, diálogos, burbuja, guardado automático de un capítulo del lote. Corre en la página y en cada uno de sus iframes | En cada pestaña (content script, `all_frames`) |
| `background.js` | Menú contextual, atajo, inyección del script, a qué marco se le habla, descargas, la cola del lote, la insignia y la notificación; desde la 2.11.2, el `Retry-After` de la página de un capítulo y hasta cuándo no pedirle a cada sitio (`esperaSitio`) | Service worker |
| `offscreen.html` / `offscreen.js` | Baja las páginas y arma PDF, CBZ e imágenes | Documento offscreen (invisible) |
| `popup.html` / `popup.js` | Botones, opciones rápidas y la lista de sitios | Ventana del ícono |
| `sitios.js` | Lista de sitios de manga y cómics incluida, y funciones para filtrarla y validar los tuyos | En el popup y en la página de opciones |
| `opciones.html` / `opciones.js` | Guardados, sagas, mis sitios y sitios sin burbuja | Pestaña propia |
| `icons/` | Íconos de 48 y 128 px | — |
| `README.md` | Guía corta de uso | — |

### 5.2 Por qué hay un documento offscreen

En Manifest V3 el código de fondo corre en un **service worker**, que no tiene `URL.createObjectURL`. Sin eso no se puede entregar a `chrome.downloads` un archivo grande generado en memoria (las `data:` URL tienen límite de tamaño). La solución recomendada por Chrome es un **documento offscreen**: una página invisible de la extensión que sí tiene esas APIs. Ahí se bajan las imágenes, se arman los archivos, se crea una `blob:` URL por cada uno y el service worker las descarga.

El documento se crea al primer guardado y se cierra solo cuando no quedan trabajos ni descargas pendientes.

### 5.3 Diagrama de componentes

```
                ┌──────────────────────────────┐
  Alt+S ───────▶│        background.js         │◀────── Menú contextual
                │       (service worker)       │◀────── popup.js  {action:'tab'}
                └──┬────────▲─────────┬────┬───┘
 {save} / {batch}  │        │ build   │    │ chrome.downloads.download()
                   ▼        │         │    ▼
┌───────────────────────────┴──┐      │  ┌──────────────┐
│  content.js (tu pestaña)     │      │  │  Descargas/  │
│  · burbuja 💾                │      │  │  MangaReader │
│  · diálogo de guardar        │      │  └──────────────┘
│  · diálogo de varios caps.   │      │         ▲ blob: URL
│    batchChapter ─────────────┼──┐   │  ┌──────┴──────────────────┐
└──────────────────────────────┘  │   └─▶│ offscreen.js            │
                                  ▼      │ · baja páginas (x4)     │
┌──────────────────────────────┐         │ · arma PDF / ZIP / imgs │
│ content.js (pestaña de cada  │ build   └─────────────────────────┘
│ capítulo del lote) autoSave ─┼────────▶ (mismo camino)
└──────────────────────────────┘
```

### 5.4 Mensajes entre partes

| Mensaje | De → a | Para qué |
|---|---|---|
| `{action:'save'}` / `{action:'batch'}` | background → content | Abrir el diálogo de guardar / el de varios capítulos |
| `{action:'tab', tabId, command}` | popup → background | Pedirle que abra un diálogo en esa pestaña (inyectando el script si falta) |
| `{action:'build', urls, formats, path, title, meta, soloEntero}` | content → background | Bajar y guardar; responde `{ok, pages, failed:[n…], files:[{kind, sizeKB, savedAs} \| {kind, error}], imgs, imgsFailed, imgError, esperar}`. `esperar` es el código (429 o 503) si alguna página faltó porque el sitio pidió esperar; `soloEntero` lo manda el lote para que en ese caso no se guarde nada a medias (2.11.1) |
| `{target:'offscreen', action:'build', …, jobId, soloEntero}` | background → offscreen | Bajar las páginas y armar los archivos; responde `{ok, pages, failed, files:[{kind, url, sizeKB, name?}], esperar:{status, retryAfter} \| null}` |
| `{target:'background', action:'progress', jobId, done, total}` | offscreen → background | Progreso de la bajada de páginas |
| `{action:'progress', done, total}` | background → content | Progreso reenviado a la pestaña que pidió el guardado |
| `{target:'offscreen', action:'revoke', urls}` | background → offscreen | Liberar las `blob:` URL cuando terminó cada descarga |
| `{action:'batchChapter', url, formats, serie, numero, strict, fixed, visible, volumen, titulo, pause, saltear}` | content (lote) → background | Abrir y guardar un capítulo; responde `{ok, name, pages, complete, lines}`, o `{yaEstaba: true, name}` si le faltó una página porque el sitio pidió esperar y ya estaba guardado (2.11.4) |
| `{action:'autoSave', formats, serie, numero, strict, fixed, volumen, titulo, saltear}` | background → content (capítulo) | Guardarse solo. `volumen` y `titulo` son el tomo y el nombre del capítulo en la lista del lote: solo los usa la plantilla de nombres |
| `{action:'yaGuardado', serie, numero, strict, fixed, volumen, titulo}` | background → content (capítulo) | Al capítulo de un lote le faltó una página porque el sitio pidió esperar: ¿ya estaba guardado? Responde `{guardado, name}` (2.11.4) |
| `{action:'imagenEnEspera', urls, cargadas, adaptado}` | content (capítulo) → background | Justo antes de guardar: ¿alguna de estas páginas respondió 429 o 503? Responde `{status}` si sí, y deja al sitio frenado; solo vale desde la pestaña de un capítulo de un lote (2.11.4) |
| `{action:'batchNote', text}` | content (capítulo) → background → content (lote) | Texto de avance ("bajando páginas 9/15") |
| `{action:'batchCancel'}` | content (lote) → background | Cerrar la pestaña del capítulo en curso |
| `{action:'candidato'}` | content (un marco) → background | "Parezco un capítulo: ¿la burbuja va acá?". Responde `{gana}`; a los demás marcos les manda `{action:'ceder'}` (2.11) |
| `{action:'contexto'}` | content (iframe) → background → content (página) | El nombre, el capítulo, la dirección y el sitio de la página de arriba: `{contexto:{nombre, capitulo, clave, sitio, titulo}}` (2.11) |
| `{action:'colaNueva', items, serie, formatos, visible, sitio, origen, plantilla}` | content (lote) → background | Guardar la cola del lote; responde `{id}` (2.11) |
| `{action:'colaMarca', id, numero, estado, error}` | content (lote) → background | Anotar cómo le fue a un capítulo (`pendiente`, `listo`, `fallo`) |
| `{action:'colaFin', id, motivo}` | content (lote) → background | Terminó el lote: borra la cola si salió todo, pinta la insignia y avisa (salvo `motivo:'cancelado'`) |
| `{action:'colaReintentar', id}` / `{action:'colaDescartar'}` | content (lote) → background | Pasar los `fallo` a `pendiente` (responde `{cola}`) / borrar la cola |
| `{action:'insigniaLimpiar'}` | content → background | Se cerró el diálogo de varios capítulos: se limpia la insignia |
| `{action:'batch', reintentar:true}` | background → content | Desde el botón de la notificación: abrir el diálogo y retomar lo que falló |
| `{action:'probarAdaptador', host, adaptador}` | opciones → background → content | Qué encuentra un adaptador en la pestaña abierta de ese sitio: `{n, urls, error, pagina}` (2.11) |

Desde la 2.11 el service worker le habla a un marco en particular (`chrome.tabs.sendMessage(tabId, msg, { frameId })`): `save` y `autoSave` van al que tiene más candidatas; `batch`, a la página; el progreso y las notas del lote vuelven al marco que los pidió. `count` ya no es un mensaje: `contarMarcos` les pregunta a todos los marcos de una vez con `chrome.scripting.executeScript({ allFrames: true })`. Desde la 2.11.4 cada marco contesta `{n, urls, pedidas, cargadas, adaptado}` (antes, solo `n`, que se sigue aceptando). La 2.11.0 conservaba en `content.js` el manejador de ese mensaje, que ya nadie mandaba; en la 2.11.1 se sacó.

El campo `target` evita que el documento offscreen procese mensajes de las pestañas y que el service worker procese los del offscreen.

### 5.5 Aislamiento del content script

- `content.js` está envuelto en una función y **hay una sola copia viva por pestaña**: al arrancar pregunta `window.__mangaReaderAlive()`. Si hay una copia que sigue conectada a la extensión, no hace nada. Si la que hay quedó de antes de actualizar la extensión (ya sin conexión), la limpia con `window.__mangaReaderCleanup()` (saca sus listeners y lo que insertó) y ocupa su lugar. Por eso alcanza con inyectarlo de nuevo y no hace falta F5.
- `agrupar.js` y `plantilla.js` también van envueltos en una función y dejan lo suyo en `globalThis`: un `const` suelto daría error al cargarlos por segunda vez en la misma pestaña. Cuando el service worker inyecta el script en una pestaña que no lo tiene, inyecta **los mismos archivos y en el mismo orden** que declara `content_scripts` en el manifest (`CONTENT_FILES` en `background.js`); `tests/test_descargas.js` comprueba que las dos listas coincidan.
- Todo lo que inserta en la página va adentro de **un solo elemento, `#mr-host`, con shadow root abierto** (2.11). Adentro están `#mr-save`, `#mr-chapter` y `#mr-fab`, con su hoja de estilos adoptada ahí mismo (`estilos.js`): el CSS del sitio no los alcanza y el de ellos no toca al sitio. El host lleva su estilo en línea con `!important`, porque él sí está en la página. Para entrar desde afuera: `document.querySelector('#mr-host').shadowRoot`.
- Si el sitio saca el host de `<body>` (hay páginas que barren lo que no pusieron), un `MutationObserver` lo repone con lo que tenía adentro. Con tope: más de `HOST_VUELTAS` veces en 2 segundos es una pelea, y se reintenta recién al rato.
- `OURS` sigue nombrando los tres IDs además del host: sirve para limpiar lo que dejó una versión anterior a la 2.11.
- El script corre en la página y en cada iframe (`all_frames`). `enMarco` dice si está en uno; ahí el nombre, la dirección y el sitio del capítulo se piden a la página de arriba (`pedirArriba`), y la burbuja se muestra solo si el service worker dice que ese marco es el que tiene más páginas.
- Los diálogos detienen la propagación de las teclas (`keydown`, `keyup`, `keypress`), así los atajos del sitio no se disparan mientras escribís.

---

## 6. Recorrido completo de un guardado

1. Abrís el diálogo (burbuja, `Alt+S`, menú contextual o popup). El background manda `{action:'save'}` a la pestaña; si no le contesta, le inyecta el script y reintenta.
2. `openSaveDialog` lee las preferencias y el registro de guardados, sugiere el nombre, busca el capítulo siguiente, dibuja el diálogo y empieza a escuchar el scroll y las cargas de imágenes. Si no estabas al final de la página, la recorre sola.
3. `loadPages` → `collectPages` encuentra las páginas, mide las que faltan cargar y aplica el filtro. Se dibujan las miniaturas.
4. `refresh` actualiza la ruta de destino, el conteo, el aviso de "ya guardado" y el de páginas faltantes.
5. Tocás **Guardar**. `saveChapter` limpia el nombre, guarda las preferencias (formatos y carpeta por sitio), toma las URLs de las miniaturas encendidas en orden, y llama a `saveCore`, que manda **un solo** `build` al background con todos los formatos elegidos (tiempo máximo: 60 s + 20 s por página).
6. El background registra el trabajo, se asegura de que exista el documento offscreen (reintenta una vez si se estaba cerrando) y le pasa el pedido.
7. El offscreen baja las páginas de a 4 en paralelo manteniendo el orden (30 s máximo cada una, con hasta 2 reintentos si fue un corte de red o un servidor ocupado; un 403 o un 404 no se reintenta), avisa el progreso, arma cada archivo pedido y devuelve una `blob:` URL por cada uno, más la lista de páginas que no pudo bajar.
8. El background descarga cada `blob:` con `chrome.downloads` en `MangaReader/<nombre>.pdf`, `.cbz` y/o `MangaReader/<nombre>/pagina_NNN.<ext>`, espera el resultado real de cada descarga y libera el archivo en memoria. Si Chrome rechaza el nombre (por ejemplo, acentos en un sistema sin UTF-8), reintenta sin acentos y avisa con qué nombre quedó.
9. Si todo salió bien y completo, `saveCore` anota el capítulo en `savedChapters`. El diálogo muestra el resultado y marca en rojo las miniaturas de las páginas que no bajaron.
10. Con **Guardar y siguiente**, si salió completo, se abre el capítulo que sigue.
11. Cuando no queda nada pendiente, el background cierra el documento offscreen.

En un lote, los pasos 3 y 5 a 9 corren iguales en la pestaña de cada capítulo, sin diálogo (`autoSave`).

---

## 7. Formatos de salida por dentro

### 7.1 PDF (`makePdf`)

El PDF se escribe a mano, sin librerías, en PDF 1.4:

- **Objetos:** 1 catálogo, 2 árbol de páginas, 3 metadatos, y luego 3 por página (página, imagen, contenido).
- **Tamaño de página:** igual al de la imagen en píxeles (1 px = 1 punto). Si un lado supera 14 400 puntos (límite práctico de muchos visores, típico en tiras largas tipo webtoon), la página se achica proporcionalmente; la imagen mantiene su resolución completa.
- **Imágenes JPG:** se incrustan tal cual (filtro `DCTDecode`), sin recomprimir. `jpegInfo` lee la cabecera del JPG y solo acepta baseline/progresivo de 8 bits en gris o color; un JPG CMYK, sin pérdida o aritmético se convierte.
- **Imágenes PNG:** también van sin pérdida y sin recomprimir (`pngDirect`). Los datos de un PNG ya son "Flate + predictor PNG", que es lo que entiende `/FlateDecode` con `/Predictor 15`: se copian tal cual, con su espacio de color (gris, RGB o paleta `/Indexed`). Sirve para PNG sin entrelazado ni transparencia, de hasta 8 bits. Los que tienen transparencia, entrelazado o 16 bits se decodifican sobre fondo blanco y se guardan igual sin pérdida con Flate (`flateImage`), en gris si todos sus píxeles son grises.
- **Otros formatos (WebP, GIF, AVIF):** se dibujan en un canvas con fondo blanco y se exportan como JPG de calidad 0,92, porque el formato PDF no los admite.
- **Metadatos:** título = último tramo del nombre (en UTF-16, así acepta acentos y japonés), productor "Manga Reader" y fecha de creación.
- **Lectura derecha → izquierda:** el catálogo declara `/ViewerPreferences << /Direction /R2L >>`, que los visores usan en la vista de doble página.

### 7.2 CBZ (`makeZip`, `comicInfo`)

- Es un **ZIP sin compresión** (las imágenes ya vienen comprimidas, comprimirlas otra vez no ahorra espacio), con nombres en UTF-8, escrito a mano con su CRC-32.
- **Imágenes:** las originales, byte a byte, numeradas `001`, `002`… (con más dígitos si hay más de 999). La extensión real se detecta leyendo los primeros bytes del archivo (`sniffExt`), no la URL.
- **`ComicInfo.xml`:** metadatos estándar que leen muchos lectores de cómics:

```xml
<ComicInfo>
  <Title>One Piece 1134</Title>
  <Series>One Piece</Series>
  <Number>1134</Number>
  <StoryArc>Saga Final</StoryArc>
  <PageCount>15</PageCount>
  <Web>https://…/manga/es/todos/1134</Web>
  <Manga>YesAndRightToLeft</Manga>
</ComicInfo>
```

`StoryArc` sale de la carpeta de saga del nombre (sin el prefijo numérico). `Manga` = `YesAndRightToLeft` le indica al lector que pase las páginas de derecha a izquierda.

**CBR no está disponible:** es un RAR, formato propietario que no se puede generar desde una extensión, y no aporta nada sobre CBZ.

### 7.3 Imágenes sueltas

Salen de la misma bajada que el PDF y el CBZ: cada página es el archivo original, byte a byte, guardado como `pagina_NNN.<ext>`, donde la extensión es la del **tipo real** del archivo (`sniffExt`) y no la que dice la dirección. En el sitio de One Piece, por ejemplo, las direcciones terminan en `.png` pero las imágenes son JPG: se guardan como `.jpg`. El número es la posición de la página entre las elegidas; si una no bajó, queda el hueco.

---

## 8. Datos que guarda la extensión

Todo se guarda en `chrome.storage.local`, solo en tu navegador. No se envía nada a ningún servidor. Lo único que la extensión pide afuera por su cuenta, desde la 2.11 y una vez por día, es el `README.md` y el `manifest.json` del repositorio en GitHub, para saber si hay una versión nueva: en ese pedido no viaja ningún dato tuyo.

| Clave | Contenido | Ejemplo |
|---|---|---|
| `savePdf` | ¿PDF tildado? (por defecto sí) | `true` |
| `saveCbz` | ¿CBZ tildado? (por defecto no) | `false` |
| `saveImgs` | ¿Imágenes tildado? (por defecto no) | `false` |
| `saveFolders` | Última carpeta usada por sitio | `{"one-piece-fans2.com": "One Piece/11 Saga Final"}` |
| `savedChapters` | Registro de guardados. Con una plantilla de nombres propia, cada capítulo lleva además `serie` y `numero`. Desde la 2.11, también `kb`: lo que pesó (para estimar los lotes) | `{"One Piece/11 Saga Final/One Piece 1134": {ts, pages: 15, url, kb: 8400}}` |
| `fabEnabled` | ¿Mostrar la burbuja? (por defecto sí) | `true` |
| `fabBlockedHosts` | Sitios donde la burbuja no aparece | `["ejemplo.com"]` |
| `fabPos` | Posición de la burbuja (px desde la derecha y desde abajo) | `{"r": 24, "b": 24}` |
| `autoScan` | ¿Recorrer la página sola al abrir el diálogo? (por defecto sí) | `true` |
| `sagas` | Sagas cargadas por vos, ya interpretadas | `{"naruto": [[1, 244, "Parte 1"], [245, 700, "Shippuden"]]}` |
| `sagasText` | El texto de sagas tal como lo escribiste | `"Naruto\n1-244 Parte 1\n…"` |
| `batchPad` | Dígitos mínimos del número de capítulo en la dirección, por sitio | `{"one-piece-fans2.com": 2}` |
| `batchVisible` | ¿"Abrir cada capítulo a la vista" tildado? | `false` |
| `esquemaNombres` | Plantilla de nombres propia (2.10). No existe mientras se usa la predeterminada | `"{serie}/{volumen}/{serie} {numero}"` |
| `cola` | La cola del último lote (2.11): qué se pidió y cómo le fue a cada capítulo. Se borra sola cuando sale todo | `{id, fecha, serie, formatos, visible, sitio, origen, plantilla, items: [{url, numero, titulo, volumen, estado: "fallo", error: "HTTP 404"}]}` |
| `ritmo` | Ritmo de las descargas (2.11). No existe mientras se usa el de siempre | `{"pausa": 1.5, "descansoCada": 0, "descansoSeg": 30, "concurrencia": 6, "espera429": 60}` |
| `adaptadores` | Adaptadores por sitio (2.11), por host. `fondos: true` (2.11.3, solo si está tildado) pide las páginas dibujadas de fondo | `{"sitio.com": {"contenedor": "#visor", "imagenes": "", "ignorar": [".aviso"], "patron": "https://sitio.com/leer/{n}"}}` |
| `carpetaBase` | Carpeta de Descargas donde va todo (2.11). No existe mientras es `MangaReader` | `"Manga/{sitio}"` |
| `ultimaDescarga` | El id de la última descarga que salió bien: lo usa "Mostrar la carpeta" de la notificación (2.11) | `77` |
| `avisoBotones` · `avisoCola` | Los botones de la notificación del lote que está a la vista, en orden, y de qué lote es (2.11.4) | `["reintentar", "carpeta"]` · `"5f1c…"` |
| `esperaSitio` | Hasta cuándo no pedirle nada a un sitio que pidió esperar, por nombre del sitio (2.11.2). Lo escribe el service worker; las que ya vencieron se borran en la escritura siguiente | `{"one-piece-fans2.com": 1795000060000}` |
| `versionVista` | Cuándo se miró por última vez qué versión hay en el repositorio, y cuál era (2.11) | `{"ts": 1795000000000, "version": "2.11.0"}` |
| `misSitios` | Tus sitios de manga y cómics (`descargable` desde la 2.8.3) | `[{"nombre": "Mi sitio", "url": "https://…", "tipo": "manga", "idiomas": ["es"], "descripcion": "…", "descargable": true}]` |
| `sitiosFiltro` | Último filtro de la lista de sitios y secciones plegadas | `{"tipo": "manga", "idioma": "es", "plegadas": ["leer"]}` (en la 2.8: `{"tipo", "soloEs", "soloGuardar"}`) |

Además, "Guardar y siguiente" deja por un instante la clave `mrAutoOpen` en el `sessionStorage` del sitio, que se borra al leerla.

Al desinstalar la extensión (o quitar su tarjeta para cargar otra versión), estos datos se borran. **Exportar copia** los baja a un archivo.

---

## 9. Permisos y por qué se necesitan

| Permiso | Para qué |
|---|---|
| `<all_urls>` (host) | Inyectar los diálogos en cualquier sitio de manga y bajar las imágenes de otros dominios o CDNs sin bloqueos de CORS |
| `downloads` | Guardar los archivos en `Descargas/MangaReader` (o en la carpeta base elegida) con carpetas, y abrir la carpeta de la última descarga desde la notificación |
| `notifications` | Avisar cuando termina un lote, con los botones para reintentar lo que falló y para abrir la carpeta (2.11) |
| `offscreen` | Crear el documento invisible que arma PDF y CBZ |
| `storage` | Recordar preferencias, carpetas, guardados, sagas y la burbuja |
| `contextMenus` | Las opciones del clic derecho |
| `scripting` | Inyectar el script en las pestañas abiertas antes de instalar o actualizar (para no pedir F5) y, desde la 2.11, preguntarle a cada marco de la pestaña cuántas páginas tiene |
| `activeTab` | Comunicarse con la pestaña actual desde el popup |
| `webRequest` | Leer la cabecera `Retry-After` de la página de un capítulo de un lote cuando el sitio responde 429 o 503 (2.11.2). Solo se escucha mientras un lote tiene un capítulo abierto, y solo las respuestas de documentos (`main_frame`) y, desde la 2.11.4, de imágenes (`image`), para saber si una página del capítulo no cargó porque el sitio pidió esperar. No cambia nada al instalar: Chromium muestra las mismas tres advertencias que sin él ("Leer y cambiar todos tus datos en todos los sitios web", "Mostrar notificaciones", "Administrar tus descargas"), porque el acceso a todos los sitios ya estaba; `chrome://extensions` no muestra advertencias ni errores (comprobado en `tests/e2e_211.js`, área `espera`) |

---

## 10. Valores fijos (constantes)

| Valor | Dónde | Significado |
|---|---|---|
| 250 px | `MIN_SIDE` (content) | Tamaño mínimo de ancho y alto para considerar una imagen como página |
| 8 s | `probeSize` | Espera máxima para medir una imagen sin cargar |
| 6 | `PROBE_CONCURRENCY` (content) | Imágenes sin cargar que se miden a la vez. Desde la 2.11 es el valor por defecto: el que vale sale de las opciones (`ritmo.concurrencia`, de 2 a 8) |
| 3 | `flagNonPages` | Últimas páginas que se revisan por formato distinto |
| 0,4 · 2/3 | `flagNonPages` | Mediana de ancho/alto mínima y proporción de páginas parecidas para aplicar esa regla |
| 300 px | `atBottom` | Margen para considerar que llegaste al final |
| 800 ms | `onImageLoad` | Espera antes de recalcular cuando cargan imágenes nuevas |
| 90 % / 300 ms / 6 s | `scrollThrough` | Paso y pausa al recorrer la página, y espera final a las imágenes que quedaron cargando |
| 4 | `FETCH_CONCURRENCY` (offscreen) | Descargas de páginas en paralelo |
| 30 s | `fetchBytes` | Tiempo máximo por página al bajarla |
| 2 · 700 ms | `FETCH_RETRIES`, `fetchRetry` | Reintentos por página y espera entre uno y otro (700 ms, después 1400 ms) |
| 3 · 2, 4 y 8 s · 60 s | `WAIT_RETRIES` (offscreen), `esperaReintento` (ajustes) | Veces que se espera y reintenta una página que respondió 429 o 503, y cuánto se espera si el sitio no lo dice en `Retry-After`: 2, 4 y 8 s con un 503; con un 429, `ritmo.espera429` (60 s de fábrica; el de las opciones desde la 2.11.8), que además frena todas las imágenes de ese sitio (2.11.7, antes 2, 4 y 8 s también). Lo pedido, hasta `ESPERA_IMAGEN_TOPE` (2.11). Con un 429 sin cabecera, una sola espera: el segundo seguido de la misma imagen la da por vencida (2.11.8; antes, las 3) |
| 14 400 pt | `PDF_MAX_SIDE` | Lado máximo de una página del PDF |
| 0,92 | `pdfImage` | Calidad JPG al convertir WebP/GIF/AVIF para el PDF |
| 60 s + 20 s/página | `saveCore` | Tiempo máximo para bajar y armar un capítulo |
| 20 s | `waitDownload` (background) | Espera del resultado real de cada descarga; si sigue en curso, se da por buena |
| 3 imágenes ≥ 250×600 | `looksLikeChapter` | Condición para mostrar la burbuja. Con un adaptador del sitio no vale: alcanza con una imagen cargada donde él dice (2.11.1) |
| 1,5 s · 5 s · 700 ms | `checkFab` | Revisiones de la burbuja al cargar y agrupación de las revisiones por scroll o carga de imágenes |
| 40 | `FAB_MAX_TRIES` (content) | Revisiones de la burbuja antes de dejar de mirar la página |
| 5 px | burbuja | Movimiento mínimo para que cuente como arrastre |
| 60 s | "Guardar y siguiente" | Cuánto vale la marca para abrir el diálogo en el capítulo siguiente |
| 1,5 s | `BATCH_PAUSE` (content) | Respiro entre capítulos de un lote. Desde la 2.11 es el valor por defecto: el que vale sale de las opciones (`ritmo.pausa`, de 0 a 10 s) |
| 0 · 30 s | `RITMO_DEFECTO` (ajustes) | Descanso cada tantos capítulos (0 = apagado) y cuánto dura (2.11) |
| 60 s | `RITMO_DEFECTO.espera429` (ajustes) | El freno sin `Retry-After` (o con algo que no se entiende, o una fecha vencida), y el tope de lo que se respeta. Lo usan la extensión y el programa: la regla está en la sección 4.19. Desde la 2.11.7 es también la espera de una imagen que respondió 429 sin cabecera (`esperaReintento`). Desde la 2.11.8 se cambia en las opciones (0 a 600 s), y vale para el freno del lote y para cada imagen (la de una imagen, con el tope de 2 minutos de `ESPERA_IMAGEN_TOPE`: más de 120 solo alarga el freno del lote): el service worker lo lee y se lo manda al armador con cada pedido (`build`, `traer`), que lo pasa a cada `fetchRetry`. El programa no lo tuvo hasta la 0.12.3 (usaba 60 s); desde la 0.12.4 está en Ajustes, con la misma normalización, y va a la cola (`frenoDe`), al armado y a la verificación (`pagina:traer`) |
| 2 s | `fondosRecientes` (content) | Lo que la burbuja recuerda la lectura rápida de los fondos de una página (el conteo para el service worker lee cada vez) (2.11.3) |
| 8 s | `autoSave` (content) | Lo que un lote espera a que aparezcan `<img>` antes de dar por páginas unos fondos deducidos (2.11.3) |
| 80 % | `contenedorDeFondos` (content) | Qué parte de una serie de fondos tiene que tener adentro el bloque que la junta (el más de adentro que la tenga) (2.11.3) |
| 2 · 3 | `fondosDelContenedor`, `looksLikeChapter` (content) | Imágenes de fondo de una misma serie para que sean un lector, y para que aparezca la burbuja (2.11.3). Una sola vale solo en un iframe |
| 20 000 letras | `sinRellenos` (content) | Largo mínimo de una imagen de fondo `data:` para que sea un escaneo y no un ícono incrustado (2.11.3) |
| 12 letras | `serieDeFondo` (content) | Largo a partir del cual un código con números en una dirección cuenta como `#` (2.11.3) |
| 3 · 90 % · 80 % | `esGrillaDeTapas`, `fondosDelContenedor` (content) | Tapas (imágenes que llevan a otras páginas del sitio) para que sean una grilla, qué parte de las imágenes sueltas tienen que ser tapas (con `<img>`) y qué parte tienen que llevar a páginas distintas (2.11.3) |
| 4 niveles | `linkDeTarjeta` (content) | Hasta dónde se busca el link de la tarjeta de una imagen de fondo (2.11.3) |
| 200 · 500 | `alResponder` (background) | Imágenes que pidieron esperar que se anotan por pestaña, y redirecciones de imágenes que se recuerdan a la vez (2.11.4) |
| 400 × 400 px | `lectorDeFondoEnMarcos`, `marcoGrande` (content) | Tamaño mínimo de un iframe para que cuente su lector de fondo: mirado desde la página (el iframe) y desde adentro (la ventana del marco). Los avisos son más chicos (2.11.3) |
| 20 en 2 s | `HOST_VUELTAS` (content) | Veces que se repone `#mr-host` si la página lo saca; pasado eso se reintenta cada 2 s (2.11) |
| 200 MB | `AVISO_TAMANO_KB` (ajustes) | Tamaño estimado de un lote a partir del cual se avisa antes de empezar (2.11) |
| 24 h | `UN_DIA` (popup) | Cada cuánto se mira si hay una versión nueva en el repositorio (2.11) |
| `MangaReader` | `CARPETA_DEFECTO` (ajustes) | Carpeta de Descargas donde va todo si no se eligió otra (2.11) |
| 5 columnas | `flechasMiniaturas` (content) | Lo que salta la flecha arriba o abajo entre las miniaturas (2.11) |
| 3 | `BATCH_MAX_EMPTY` (content) | Capítulos seguidos "sin páginas" después de los cuales el lote para |
| 2 | `collectPages` | Imágenes `blob:` de 250×250 o más (o cargando) a partir de las cuales lo que queda a la vista viene destildado (las páginas del capítulo no tienen dirección para bajar) |
| 1900–2099 · 1–12 · 1–31 | `isDateArchive` (content) | Año, mes y día con los que una dirección `…/AAAA/MM/` o `…/AAAA/MM/DD/` se toma como archivo por fecha y no como capítulo |
| `.html` `.htm` `.xhtml` `.shtml` `.php` `.asp` `.aspx` `.jsp` `.cgi` | `collectChapters` | Terminaciones de archivo con las que no se supone "esta dirección + /número" |
| 6 cifras | `collectChapters` | Largo a partir del cual un número en el último tramo de la dirección se toma como código del sitio y no como capítulo |
| 3 opciones · "Cargando…" | `despertarDesplegables`, `CARGANDO_RE` (content) | Un desplegable con hasta 3 opciones y una que dice "Cargando…" (o "Loading…", "Carregando…", "Chargement…", "Caricamento…", "Wird geladen…") se despierta con un clic al buscar los capítulos (2.11.5) |
| 10 s (40 × 250 ms) + 300 ms | `buscarCapitulos` (content) | Lo que se espera a que se llene un desplegable despertado, y lo que se deja después para lo que el sitio agregue de una tanda, antes de volver a buscar (2.11.5) |
| 700 ms × 3 | `driveChapter` (background) | Consultas seguidas con la misma cantidad de imágenes para dar un capítulo por armado |
| ~10 s | `driveChapter` | Espera a que aparezca algo que parezca un capítulo |
| 4 min sin novedad | `batchChapter` (`vivos`) | Un capítulo de un lote se da por trabado si pasa ese tiempo sin avance, nota ni espera del armador (2.11.6; hasta la 2.11.5, 4 minutos en total) |
| 3000 páginas | `TOPE_PAGINAS` (content) | Lo más que tiene un capítulo armado con una secuencia, una lista de la página, un listado de carpeta o la carga a mano (2.11.6) |
| 50 números | `TOPE_HUECOS` (content) | Sin el total: los números seguidos que se prueban más allá de lo visto, cortando en el primero que falla dos veces (2.11.6) |
| 5 s por paso | `PASO_LECTOR` (content) | Lo que se espera a que el lector cambie de página al caminarlo; dos pasos seguidos sin cambio terminan (2.11.6) |
| 2 min | `ESPERA_IMAGEN_TOPE` (ajustes) | Lo más que se espera de una vez lo que pide el sitio para una imagen (429 o 503), hasta 3 veces por imagen (2.11.6; antes, 1 minuto). También la espera de un 429 sin cabecera sale de acá si `ritmo.espera429` pasa de 120 |
| 50 sitios | `FRENO_TOPE` (offscreen) | Lo más que guarda el freno que pasa de un pedido `traer` al siguiente (`frenoEntrePedidos`); los vencidos se podan al leer y al escribir, y si sobran, se descartan los escritos hace más tiempo (2.11.9). Desde la 2.11.10 lo usa también el armado (`loadAll`). En el programa (0.12.4), el mismo `Map` vive en el proceso principal (el `offscreen.js` generado, cargado ahí) y el armador lo recibe con cada pedido |
| 30 s + 30 s por dirección + 2 × 2 min | `traerImagenes` (content) | Lo que la pestaña espera la respuesta de una verificación de direcciones (2.11.9: suma las dos esperas del tope de una imagen, para un freno que venía del pedido anterior y una espera de 429; antes, 30 s + 30 s por dirección) |
| 4 GB · 200 MB · 200:1 | `ZIP_TOPE_*` (offscreen, y `integridad.js` del programa) | Al leer un ZIP: lo descomprimido en total, por entrada, y la relación contra lo comprimido (desde 1 MB) (2.11.6) |
| 1 KB | `imagenCortada` (offscreen) | Dónde se busca el final de un JPEG (FFD9) o el IEND de un PNG (2.11.6) |
| 7 días | `intentosCortos` (content) | Lo que se recuerda lo que encontró el intento anterior de un capítulo con menos páginas que el total (2.11.6) |
| 3 páginas | `autoSave` | Mínimo para que un capítulo de un lote se guarde |
| 3000 | `markRange`, `useLinks` | Tamaño máximo de un rango, y de una lista de links pegados |
| 80 caracteres | `capturarSeccion` (agrupar) | Largo máximo de un título de la página para tomarlo como encabezado de los links que siguen |
| 2 tomos · 2 capítulos | `tomosDe` (agrupar) | Tomos distintos que tiene que haber en la lista para agrupar, y capítulos mínimos de un tomo (si no, van a "Sin volumen") |
| `{serie}/{saga}/{serie} {numero}` | `PLANTILLA_DEFECTO` (plantilla) | Plantilla de nombres predeterminada: da el mismo nombre que `nameFor` |
| 100 caracteres | `sanitizarPlantilla` (plantilla) | Largo máximo de cada carpeta y del nombre que arma una plantilla |
| 8 · 3 | `PISO` (`detectarCatalogo`, content) | Links de serie para que una página sea un listado (fuera de la portada, o con paginación); con paginación y fuera de la portada alcanzan 3 (2.11.11) |
| 3 · 60 % · 3 niveles | `linksDeSerie` (content) | Mínimo de un grupo de links de serie; qué parte de un grupo de un solo tramo tiene que tener tapa para quedarse solo con esas; hasta dónde se sube buscando la tarjeta de un link (2.11.11) |
| +3 · +2 · +1 · −2 · 5 | `detectarCatalogo` (content) | Puntaje de un candidato al listado completo (texto fuerte, otro texto de catálogo, forma de la dirección, listado parcial) y cuántos devuelve (2.11.11) |
| 10 letras | `detectarCatalogo` (content) | Links de una letra sola para tomar el índice como de la A a la Z (2.11.11) |
| 3 | `PROBAR_CANDIDATOS` (`ui.js` del programa) | Candidatos al listado completo que se prueban al entrar solo (0.12.5) |
| 150 ms | `alPegar` (`ui.js` del programa) | Lo que se espera después de pegar una dirección para analizarla (0.12.5) |
| 5.000 páginas · 1 | `listar` (`src/galeria.js` del programa) | El tope del catálogo (el `TOPE_MAX` de la galería) y las páginas seguidas sin nada nuevo que lo cortan (la galería, 2) (0.12.5) |

---

## 11. Cómo se probó

### Pruebas automáticas en Node (`bash tests/correr.sh`)

Corren sobre el código real de la versión, sin dependencias. Sin argumento usan la versión más nueva según el `version` de cada `manifest.json`.

| Archivo | Qué prueba | Casos |
|---|---|---|
| `test_nombres.js` | Serie, saga y número a partir del título y la dirección (también `[#104] Serie`, códigos largos en la dirección y títulos que terminan en otro número); `pageKey` | 51 |
| `test_capitulos.js` | Partir direcciones en molde + número, ceros adelante, lista de capítulos (links, desplegable, portada sin número, dirección con un código del sitio, título que no coincide con la dirección, listado con código y links, archivo por mes o por día de un blog en links y desplegables, dirección terminada en un archivo), capítulo siguiente, y capítulos a partir de links pegados (número adelante, en el link o por orden; repetidos; texto alrededor), y esos links sin los que ya están guardados (`quitarGuardados`, 2.11), o con todos si "Saltear los que ya guardé" está destildado (2.11.1) | 101 |
| `test_filtro.js` | Filtro de publicidad, con webtoon y lector con links al CDN | 9 |
| `test_descargas.js` | Service worker con `chrome.*` simulado: guardado, descargas cortadas, nombres con acentos, liberación de memoria, inyección del script (los mismos archivos que carga el manifest), un capítulo de un lote (con su tomo y su nombre) y su cancelación. Desde la 2.11, además: a qué marco va cada pedido (el lector en un iframe, `Alt+S`, la burbuja en un solo marco), la carpeta base, la cola en `chrome.storage` (encolar, cada cambio, dos a la vez, reintentar, descartar) y la insignia y la notificación (la secuencia `0/4 … 4/4`, los colores, el texto, los botones y lo que hace cada uno). Desde la 2.11.1: que `soloEntero` le llegue al armador, que `esperar` vuelva a quien guarda y que un capítulo cortado por el armador no descargue nada. Desde la 2.11.2 (con `webRequest` simulado): cuánto queda frenado el sitio cuando la página del capítulo responde 503 o 429 con `Retry-After` (4 s, 12 s), con 300 (un minuto), sin cabecera, con basura o con una fecha vencida (un minuto), y con la parada de las opciones; que una página que responde bien no frene nada; que las imágenes de un capítulo de un lote también frenen y las de un guardado suelto no; y que el oyente de `webRequest` esté solo mientras el capítulo está abierto. Desde la 2.11.4 (29 más): una página del capítulo que responde 503 al cargarla la página corta antes de pedirle al marco que guarde y frena (con `Retry-After`, sin él y con 429); un banner de otra carpeta no corta ni frena; "ya estaba" sigue siéndolo, con el sitio frenado y listo en la cola, y sin "Saltear" se corta igual; la misma imagen que después cargó no cuenta (porque el marco la tiene cargada, o porque respondió bien); sin páginas, cualquiera cuenta; la pregunta de `autoSave` corta lo que se pidió recién ahí, y desde otra pestaña no frena nada; lo que encontró la revisión: un marco que no dice cuáles son sus páginas no decide, la última cuenta que falla no borra la anterior, una carpeta por página con un adaptador, dos fallas con esperas distintas (queda la más larga), una redirección, `srcset`, una página que se volvió a pedir con `?t=1` (y otra con otra consulta, que no la borra), el lector en un iframe con un aviso roto arriba, y que lo anotado es por pestaña; y los botones de la notificación: el oyente es `alTocarAviso`, cada botón hace lo que dice aunque la cola haya cambiado, Reintentar llega con `reintentar`, reconoce la pestaña con datos de seguimiento, espera a una descartada, y la notificación de un lote reemplazado no retoma el otro. Contra la 2.11.3 (`FORZAR=1`), de esas 29 fallan 19 | 134 |
| `test_offscreen.js` | Cabeceras JPG, PNG sin recomprimir (los píxeles vuelven idénticos), estructura del PDF y del ZIP, `ComicInfo.xml`. Desde la 2.11.3, las páginas SVG: el tipo real, el escaneo de adentro idéntico (también con el base64 cortado con `&#10;`), y por `loadAll` un SVG con el escaneo adentro y otro con el escaneo por dirección (los dos entran como JPG y al PDF) y uno con dos imágenes de afuera, que queda entre las que faltaron. Desde la 2.11.5, el tamaño con que se dibuja una página SVG (`medidaDeSvg`): en % o sin ancho, el del `viewBox`; en números, el del navegador; un `<svg>` de adentro no cuenta (contra la 2.11.4 no corre: la función no existe) | 57 |
| `test_opciones.js` | Sagas (texto ↔ tabla), capítulos faltantes, agrupado por serie, importar copia (con mis sitios y la plantilla), y lo guardado con una plantilla propia agrupado por su serie; el registro en CSV y el peso de cada capítulo en una copia importada (2.11) | 31 |
| `test_ajustes.js` | `ajustes.js` (2.11): el ritmo y sus límites, la pausa y el descanso entre capítulos, la espera ante un 429 o un 503 (`Retry-After` en segundos o como fecha, 2-4-8 s, tope), los adaptadores (limpieza, sitio escrito de cualquier forma, selectores inválidos), la carpeta base (lo que se acepta y lo que no), la estimación del tamaño de un lote, las versiones y la lectura de la que hay en el repositorio con internet simulada; y la bajada de una página (`fetchRetry` de `offscreen.js`) con el sitio y el reloj simulados. Desde la 2.11.1: que un 503 cuente como "el sitio pidió esperar" igual que un 429 (y un 500 o un 404, no), `esperaPedida`, los 6 pedidos de una página que responde 503 siempre, y el capítulo entero (`loadAll`): qué informa cuando una página queda afuera por un 503, y que con `soloEntero` corte sin pedir las que faltaban (24 pedidos en vez de 60). Desde la 2.11.2: `esperaPedida` con "4", con una fecha vencida, con "300" y vacío, y `esperaDelSitio` (lo que frena un lote): lo pedido, o un minuto sin cabecera, con basura o con una fecha vencida. Desde la 2.11.3, que la opción "fondos" de un adaptador se guarde solo si está tildada | 77 |
| `test_sitios.js` | Que cada sitio incluido esté bien cargado (campos, dirección, tipo, idiomas, descripción, sin repetidos; desde la 2.8.5 no hay ninguno), filtros por tipo, idioma y texto, la división descargables / para leer, sitios del usuario y la lectura de una lista pegada (nombre, dirección, descripción, tipo e idioma detectados; títulos de grupo; repetidos) | 59 |
| `test_tomos.js` | `agrupar.js`: qué títulos nombran un tomo, encabezado vigente, grupos (`tomosDe`: mínimo de tomos y de capítulos, orden, que devuelva los capítulos de la lista y no copias) y el tomo que `collectChapters` le anota a cada capítulo (títulos de la página, capítulo repetido en "Últimos capítulos", grupos de un desplegable) | 35 |
| `test_esquema.js` | `plantilla.js`: marcadores, marcadores sin valor (carpeta, guion, paréntesis), limpieza para Windows, avisos; y en `content.js`, los datos de cada capítulo y que sin plantilla o con la predeterminada el nombre sea el de siempre | 42 |
| `test_fondos.js` | Páginas dibujadas de fondo (2.11.3), sobre una página simulada: las direcciones de un `background-image` (`url()`, `image-set()`, degradés, relativas a la hoja); 8 páginas numeradas entre 18 tapas (de `<img>` y de fondo); `image-set()`, `<image>` de SVG y una regla con `::before`; solo degradés; que las `<img>` sigan mandando (un capítulo con un aviso, un blog con adornos de fondo, con íconos de reacción numerados); Issuu (la página de arriba con las tapas, el lector en un iframe, antes de que carguen las tapas, y un aviso en un `about:blank`); un lector que no se puede leer; la grilla de tapas y lo que no lo es; los adornos que no son un lector (íconos de redes, un carrusel, un logo solo, un catálogo con logo, héroe y pie, miniaturas de un diario y avatares de un foro con el link al lado, tarjetas con el fondo en sí mismas, con foto y avatar, un slider con su botón, recomendados patrocinados, los adornos de un sitio empaquetado con Vite o webpack, íconos incrustados como `data:`); un aviso chico y un reproductor de video en iframes, y dos adornos arriba con un iframe grande; un "cargando" detrás de cada página, la miniatura borrosa debajo (en otro bloque, con la misma dirección y otro `?w=`, o con la entera en el `::after`), reglas pisadas por la cascada y un `@media` que no se cumple; carga diferida por `data-bg`; páginas en tandas; la tapa del capítulo y los créditos sin número; el número en la consulta o en la carpeta; nombres de código; un listado en `/manga` con tarjetas a `/manga/obra-N` y una aplicación con rutas por `#`; una tira de miniaturas con anclas; la burbuja que decide como el diálogo; y el adaptador con "fondos" (todos los bloques, "ignorar", el lector cuyas páginas llevan a la siguiente). Contra la 2.11.2, 22 de las 38 que corren ahí fallan (las otras 16 son lo que no tenía que cambiar). Desde la 2.11.4 (6 más), lo que cada marco le dice al service worker: sus páginas y cuáles cargaron, con un banner roto de otra carpeta, una página rota, carga diferida (marcador de 1×1 y la página en `data-src`), un adaptador que pide los fondos con un contenedor sin `<img>`, y un adaptador con una carpeta por página; y que 3 de las 18 tapas en una misma carpeta no cuenten como el capítulo (contra la 2.11.3 esa falla: el marco contaba 3) | 56 |
| `test_paginas.js` | Lectores de una página por vez (2.11.6): el total que dice el lector (contador, `data-total`, `aria-label`, desplegable de páginas) y lo que no es un contador; el molde de una secuencia y la carga a mano ("carpeta, total, desde, hasta"); la lista que trae la página y el listado de una carpeta; la verificación de una secuencia y de dónde completa `completarPaginas` (la lista, el lector recorrido, el molde), sin el total hasta el primer número que falla dos veces. Desde la 2.11.9, `verificarSecuencia` y `extenderSecuencia` avisan si el sitio pidió esperar y `completarPaginas` deja de probar (`esperoAlVerificar`) | 25 |

**Total: 677 comprobaciones en Node** (2.11.10 y 2.11.11; eran 674 en la 2.11.9), todas en verde. La 2.11.11 no suma ninguna: sus dos funciones (`linksDeSerie` y `detectarCatalogo`, 4.23) se prueban en el programa, sobre páginas de verdad ("Programa 0.12.5", más abajo). Lo que sumó la 2.11.10: `test_descargas.js` (+3, 134): un armado con el freno puesto por un pedido anterior espera antes de su primera página, y ese pedido sale en el momento del freno o después; el freno que pone un armado (dos 429 sin cabecera en su única página) se ve en un `traer` posterior; y el service worker no cierra el documento offscreen mientras dura el freno que dejó el armado (`frenoHasta` en la respuesta de `build`). Contra la 2.11.9, con `FORZAR=1`, fallan las 3: el armado pidió su primera página 79 ms antes de que se fuera el freno (y no lo miró), el `traer` posterior salió 79 ms antes, y el documento se cerró al terminar el armado. Además, `test_ajustes.js` vacía `frenoEntrePedidos` antes de cada capítulo de prueba (`e1cb4da`): con `loadAll` sembrado, el minuto que dejaba un capítulo de prueba con un 429 lo esperaba la prueba del freno de 0,4 s, que corre con el reloj de verdad, y la suite tardaba 79 s en vez de 19 (16.19). Lo que sumó la 2.11.9: `test_descargas.js` (+6, 131: `traer` con cinco direcciones del mismo sitio y la 1.ª con dos 429 sin cabecera, 2 pedidos en total y las otras cuatro en su lugar como no pedidas, con `esperar`; una de otro sitio después del corte sí se pide; la marca `esperar` y el `status` de las que quedaron en falla por un 429 o un 503, y una que no es una imagen, sin marca; el freno que pasa entre pedidos se poda al leer y al escribir y no pasa de 50 sitios; el service worker no cierra el documento offscreen mientras dura el freno, y lo cierra solo después) y `test_paginas.js` (+3, 25: `verificarSecuencia` y `extenderSecuencia` avisan si el sitio pidió esperar, y `completarPaginas` deja de probar y lo dice con `esperoAlVerificar`; con un 404 sigue como antes). Dos de `test_descargas.js` cambiaron: la de plomería de `traer` pasó a ser **el freno que pasa** (dos pedidos seguidos: el 1.º se da por vencido al segundo 429 y el 2.º no pide su dirección hasta que se va el freno; con el corte, la 2.ª dirección del mismo pedido ya no se pide), y las dos, esa y la de `desdeSvg`, miden contra el instante en que se puso el freno (un espía de `Map.prototype.set` anota cuándo y hasta cuándo, y uno de `get`, que se miró antes de pedir; los 8 ms desde el último 429 quedan como comprobación secundaria). La nueva del 503 que agota sus esperas (no corta: la siguiente del mismo sitio se pide) pasa con la 2.11.8: es "como antes". Contra la 2.11.8, con `FORZAR=1`, fallan 6 de `test_descargas.js` (el freno que pasa, el corte, otro sitio, la marca, la poda y el service worker) y las 3 de `test_paginas.js`; contra la 2.11.7, 10 de `test_descargas.js` (también la de `desdeSvg`: "8 ms antes de que se fuera el freno"). Un mutante de la 2.11.9 sin freno en `desdeSvg` lo agarra la nueva por no haber mirado el freno ("no se miró el freno con el freno puesto antes de pedirla"), sin depender de cuántos milisegundos pasen; la vieja lo agarraba por el reloj (5 ms después del 429 en esta máquina: con la máquina cargada podía pasar de 8 y no verlo). Lo que sumó la 2.11.8: `test_ajustes.js` (+6, 77: con un ritmo de 5 s la espera de un 429 sin cabecera es 5000, con 600 respeta el tope de 2 minutos y sin ritmo es 60000; con 0, el piso de 250 ms; con `Retry-After`, lo que dice el sitio; un 503 no mira el ritmo; y `fetchRetry`: un 429 sin cabecera y después la imagen, un `Retry-After` que no se entiende dos veces, un 429 con `Retry-After` tres veces y a la cuarta sale, uno sin y otro con cabecera) y `test_descargas.js` (+6, 125: la plomería del freno en `traer` y en `desdeSvg`, el ritmo de `build` a cada pedido, cuántas veces se pone el freno, el ritmo que manda el service worker, y de punta a punta contra un servidor en 127.0.0.1 con el `fetch` de verdad). Dos de `test_ajustes.js` cambiaron de regla: "429 sin `Retry-After` tres veces" y "429 siempre" pasan de 4 pedidos y tres esperas de un minuto a 2 pedidos y una. Contra la 2.11.7 fallan 5 de las 8 nuevas o cambiadas de `test_ajustes.js` (las dos puras del ritmo, las dos que cambiaron y la del `Retry-After` que no se entiende; las tres que pasan son las que no tenían que cambiar) y, con `FORZAR=1`, 5 de las 6 nuevas de `test_descargas.js`; la de punta a punta pasa con la 2.11.7 (que también esperaba `RITMO_DEFECTO.espera429`, bajado a 1 s en la prueba) y falla con la 2.11.6 (2016 ms: los 2 s de antes). Además, dos mutantes de una línea de `offscreen.js` (el freno fuera de la condición de las esperas, que lo ponía también cuando un 503 o un 429 con cabecera agotaban sus esperas; y sin freno en el corte del segundo 429) hacen fallar 1 y 2 de las nuevas. Lo que sumó la 2.11.7: `test_ajustes.js` (+5: la espera de un 429 sin `Retry-After` sobre la función pura, que es un minuto en cada reintento y respeta el tope de 2 minutos; la de un 503 sin cabecera, 2, 4 y 8 s; la de un 429 con `Retry-After: 30`, 30 s; un 429 con basura en la cabecera, un minuto; y `fetchRetry` con un 503 sin cabecera) y `test_descargas.js` (+1: la plomería del freno del armador con `esperaReintento` reemplazado por 10 ms). Dos de `test_ajustes.js` cambiaron de regla (`fetchRetry` con un 429 sin cabecera: de 2, 4 y 8 s a un minuto cada vez). Contra la 2.11.6 fallan 4 de las 7 nuevas o cambiadas de `test_ajustes.js` (las dos puras del 429 sin cabecera o con basura, y las dos que cambiaron) y, con `FORZAR=1`, 1 de 1 de `test_descargas.js`; las tres que pasan con la 2.11.6 son las que dicen que el 503 y el 429 con cabecera siguen como antes. Lo que sumó la 2.11.6: `test_paginas.js` (22, nuevo: el total que dice el lector, el molde, la carga a mano, la lista de la página, la verificación de una secuencia y de dónde completa `completarPaginas`), `test_offscreen.js` (+7: qué es una imagen, la imagen cortada, la verificación del ZIP y del PDF y sus topes), `test_ajustes.js` (+8: el tope de 2 minutos, la página de error con 200, la imagen cortada, el freno compartido con el reloj de verdad, la imagen en el mensaje) y `test_descargas.js` (+8: el sufijo " (incompleto)", `traerImagenes` y el tope por inactividad, con el reloj del service worker 500 veces más rápido). Doce de `test_descargas.js` cambiaron de regla (una imagen frenada ya no corta el capítulo antes de armarlo: va en `reintentar`), y tres de `test_ajustes.js` (la imagen en el mensaje, el tope de 2 minutos). Contra la 2.11.5 (con `FORZAR=1`) fallan 59: 44 de las 45 nuevas y las 15 que cambiaron. La que no falla es la del pedido "responde 503 tres veces y después sirve" contra el armador solo: eso ya lo hacía (lo nuevo es que el lote no corte antes, y eso lo prueba el navegador). Desde el 06-12-2026, `correr.sh` empieza por los finales de línea: falla si un archivo de texto del repositorio está en LF o mezclado, y dice cuál (16.15). Desde el 05-12-2026, `correr.sh` revisa además la sintaxis de todas las herramientas de prueba (`tests/*.js`, `programa/tests/*.js`, `programa/scripts/*.js`): `probar_sitio.js` estuvo del 25-11 al 05-12-2026 sin arrancar por un error de sintaxis (una plantilla de texto adentro de otra, de la 2.11.4), porque no la corre ninguna suite.

### Prueba en navegador real (`node tests/e2e.js`)

Carga la extensión en un Chromium sin interfaz (el que instala Playwright) y la usa sobre un sitio de prueba local armado como el sitio real: la página se dibuja con JavaScript, los capítulos no tienen links, los menores a 10 llevan cero adelante y las imágenes dicen `.png` pero son JPG. 166 comprobaciones, todas bien:

- **Guardar:** burbuja, un solo diálogo aunque se pida dos veces, nombre, miniaturas con logo y banner marcados, recorrido automático de la página, PDF + CBZ + imágenes en sus carpetas, imágenes con su tipo real e idénticas al original, PDF abierto y dibujado con PyMuPDF (5 JPG + 1 PNG), registro de guardado.
- **Guardar y siguiente:** abre el capítulo que sigue con el diálogo listo.
- **Varios capítulos desde un capítulo:** rango, salteo del ya guardado, prueba `/8` y después `/08` y lo recuerda, reintento de una página que falla una vez, capítulo con una página caída (se guarda, no se anota, dice cuál), cancelación, y que no queden pestañas abiertas.
- **Varios capítulos desde la portada** (dirección sin número): molde supuesto, capítulos 1 a 3 y uno que no existe.
- **Lista desde el desplegable** de capítulos.
- **Sitio clásico:** capítulos tomados de los links (sin paginación ni noticias), carga diferida con `data-src`, aviso y créditos fuera del PDF.
- **Guardados y opciones, popup, "No mostrar en este sitio", sagas propias.**
- **Sin F5:** con la copia vieja del script marcada como desconectada, la copia nueva la limpia, abre el diálogo y guarda.
- **Sitios de manga y cómics (de la 2.8 a la 2.8.4, cuando había lista incluida):** la lista muestra todos los sitios incluidos, la **i** abre tipo, si se guarda y descripción, los filtros Manga y Cómics filtran bien, el buscador encuentra por descripción, un sitio propio se agrega desde opciones (con `https://` completado), se edita, no se repite, aparece primero con TUYO, tocar el nombre lo abre en una pestaña nueva y se quita.
- **División y filtro de idioma (2.8.3):** dos secciones con su cantidad (4 descargables y 19 para leer), en Descargables solo ✅ o 📥 y en Para leer solo 👁 o ❔; botones de idioma Todos, Español e Inglés, que dejan solo sitios con esa etiqueta en las dos secciones; plegar "Para leer" deja solo los descargables; idioma y secciones plegadas se recuerdan; un sitio propio marcado "Se puede descargar" se guarda con `descargable: true` y aparece primero en Descargables.
- **Mi lista de sitios, pegada entera (2.8.5):** sin sitios cargados el popup ofrece pegar la lista; en opciones se pega un texto con títulos de grupo, un link de Markdown, una dirección sola, otra sin `https://` y un repetido, y antes de agregar muestra los 4 sitios que detectó; quedan guardados con nombre, tipo, idioma, descripción y `descargable`; una segunda lista para leer avisa el que ya estaba y agrega solo el nuevo; la lista de opciones cuenta 4 descargables y 1 para leer, se busca en ella y no deja repetir a mano. En el popup aparecen divididos, cada uno en su sección, con los filtros de idioma y de tipo, la **i**, plegar, buscar y abrir en una pestaña nueva. Por último, quitar uno y **Quitar todos**.
- **Páginas protegidas y direcciones con código (2.8.1):** un lector armado como MANGA Plus (dirección `/viewer/2010289`, título `[#104] Serie`, páginas como imágenes `blob:` y logo, banner y promoción alrededor). Sin burbuja; el diálogo de guardar avisa con 🔒, nombra el capítulo 104, viene todo destildado y no ofrece "Guardar y siguiente"; el de varios capítulos no supone dirección, explica el código, del 100 al 104 marca solo el abierto y al descargar para enseguida sin guardar nada ni dejar pestañas. Además, un rango de capítulos que no existen (2001 a 2006) para a los 3 seguidos y abre la dirección para revisarla. **Desde la 2.9.1, sin el aviso:** el diálogo dice que no encontró páginas del capítulo, ni el diálogo ni las miniaturas nombran la protección, y el lote lo informa como "Sin páginas (encontré 0)".
- **Sitio con el número dentro del nombre de la página (2.8.4):** un sitio de prueba de una sola serie, con capítulos en `/fan/leer/serie-fan-manga-<n>/` (barra final), título que termina en un año, carga diferida del navegador (`loading="lazy"`), dos `<canvas>` de adorno y un listado con un código largo en su dirección. Desde el listado toma los capítulos de los links y baja los tres con el nombre correcto (el número de la dirección, no el año) y 6 páginas sin el logo; desde un capítulo, los canvas no lo dan por protegido, avisa que ya está guardado, ofrece "Guardar y siguiente" y arma el molde y la lista.
- **Sitio con archivo por mes (2.8.6):** un sitio de prueba armado como un blog, con la tira "enero 2021… junio 2021" en todas las páginas, el mismo archivo en un desplegable y un calendario con links por día; la página de un mes muestra juntos dos capítulos. Desde el inicio la lista trae los 4 capítulos con su nombre y no los meses; "del 1 al 2" baja los capítulos 1 y 2, cada uno con sus 6 páginas, sin abrir ninguna página del archivo; desde un capítulo tampoco aparecen los meses; y desde la página de un mes se ofrecen los capítulos de ese mes.
- **Dirección terminada en un archivo (2.8.7):** en el mismo sitio de prueba, un capítulo en `…/2021/02/serie-blog-manga-3-espanol.html`, con el número en el medio del nombre y sin links a otros capítulos. Guardar el capítulo abierto anda igual (6 páginas, sin "siguiente" inventado); el diálogo de varios capítulos no supone una dirección, explica por qué no encontró los otros, "del 1 al 5" no marca nada y dice qué falta, y no se abre ninguna pestaña ni se pide ninguna dirección inventada. Escribiendo la dirección con `{n}` a mano, el rango vuelve a marcar.
- **Pegar los links de los capítulos (2.9):** desde una página donde la lista no se puede armar, se pega un texto con un título, links con el número adelante y sin él, fuera de orden y uno repetido; los capítulos tienen el número en el medio del nombre de su página y la carpeta del mes cambia. Quedan los 4 en orden y marcados, el mensaje dice qué hizo, y con la serie escrita se bajan los 4 con su nombre y sus 6 páginas, anotados como guardados. Al volver a pegarlos no se bajan de nuevo: hasta la 2.10 entraban a la lista como guardados y el lote los salteaba; desde la 2.11 no entran, el mensaje lo dice y la lista queda como estaba. La comprobación es la misma para todas las versiones y compara contra el texto de la que se corre (2.11.1). Después, tres links de **otro sitio** (el mismo servidor por `localhost`) sin número en ningún lado: "al revés" y en el orden pegado desde el 50, y se bajan como 50, 51 y 52 aunque el título de uno termine en 2026. Sin pestañas colgadas.
- **Tomos y plantilla de nombres (2.10):** la página de una serie con sus capítulos bajo "Tomo 1" y "Tomo 2", un bloque de "Últimos capítulos" que repite uno y un capítulo suelto debajo de otro título. La lista trae los 6 sin repetir y aparecen las pestañas; Tomos muestra los dos tomos con su rango y "Sin volumen"; tildar un tomo marca sus 3 capítulos, destildar uno lo deja a medias y destildar otro tomo no toca los demás. Con la plantilla `{serie}/{volumen}/{serie} {numero} - {titulo}` el diálogo muestra el ejemplo (con `(serie)` mientras la serie es automática, y con la escrita si se escribe), el tomo se baja a su carpeta con el nombre de cada capítulo (serie automática), queda anotado con su serie y su número, y el capítulo suelto se guarda sin carpeta vacía ni guion colgando. Guardando de a uno, la misma plantilla da el nombre sin esos huecos; otra plantilla (por sitio y año) vale en la pestaña abierta sin recargarla. En opciones se ve la plantilla guardada, la vista previa de los dos casos, los guardados agrupados por serie, los avisos de choque y de marcador desconocido, y volver a la predeterminada borra la clave. Por último, en una página sin tomos el diálogo no muestra las pestañas.

Cuando había lista incluida (2.8.2 a 2.8.4), sus 23 direcciones respondieron bien el 21-11-2026. Además se abrieron en un navegador desde Argentina las dudosas: DC Universe Infinite dice que no está disponible en la región (por eso salió), Marvel carga su lector con el catálogo (`marvelcomicsapp.com`; `marvel.webtoon.com` es solo la página del lanzamiento) y MangaToon, Manta y MANGA MILLION muestran su catálogo para leer en la web.

### Lo nuevo de la 2.11 en el navegador (`node tests/e2e_211.js`)

`e2e.js` lo corre al final; solo tarda mucho menos, y con `SOLO=cola,ritmo` corre las áreas que se pidan. Con la carpeta de otra versión como argumento muestra qué fallaba antes. Las páginas de prueba están en `tests/fixtures/` y las sirve el mismo archivo, en dos puertos (el segundo hace de "otro sitio"); además sirve series enteras (`/fx/<serie>/` y `/fx/<serie>/leer/<n>`) a las que la prueba les puede romper un capítulo o una imagen. Cada área va en su bloque: si una se corta, se anota y siguen las demás. Son 132 comprobaciones (81 de la 2.11.0, 15 de la 2.11.1, 10 de la 2.11.2, 14 de la 2.11.3 y 12 de la 2.11.4).

| Área | Qué se prueba | Qué fallaba con la 2.10.0 |
|---|---|---|
| `shadow` | Una página con `button { display: none }`, `div { display: flex }` e `img { max-width: 20px }`: el diálogo se abre, la grilla sigue en grilla, las miniaturas se ven y Guardar se puede tocar. Otra que saca de `<body>` lo ajeno cada 500 ms: a los 3 s el diálogo sigue, con lo escrito | El botón de la burbuja y el de Guardar quedaban ocultos; el diálogo desaparecía con el primer barrido |
| `iframes` | El lector en un iframe del mismo origen y en uno de otro (segundo puerto): una sola burbuja, el diálogo con el nombre del capítulo de la página, 6 páginas guardadas y el registro con la dirección de la página. Las mismas imágenes en la página y en el iframe: 6 páginas, no 12. Un lote de dos capítulos así | No había burbuja, el diálogo se abría en la página con 0 páginas, no se guardaba nada |
| `cola` | 4 capítulos, dos dan 404: la cola queda en storage con el motivo; con el sitio arreglado, Reintentar baja esos dos y la cola se borra. Se cierra la pestaña a mitad de un lote: al volver ofrece Reanudar y termina | No había cola ni nada que ofrecer |
| `ritmo` | Una imagen que responde 429 con `Retry-After` (y que castiga a quien insiste antes de tiempo): el capítulo sale completo. Un capítulo entero con 429: el lote para, lo reintenta una vez y queda con "el sitio pidió esperar". La sección de opciones y sus límites | El capítulo salía con 5 páginas; el otro quedaba como "Sin páginas" sin reintento |
| `insignia` | La insignia `n/3` mientras corre, roja al fallar uno, la notificación creada y la limpieza al cerrar el diálogo | No había insignia ni permiso de notificaciones |
| `orden` | Tres páginas de tamaños distintos: Invertir da 3, 2, 1 en el PDF y en el CBZ; Ordenar por número, ▲▼; arrastrar la primera al final da 2, 3, 1 en el PDF | No existían los controles |
| `adaptadores` | 6 páginas en un bloque propio y 20 señuelos: sin adaptador, 3 páginas y los 20 señuelos; con adaptador (por contenedor, o por imágenes e ignorar), exactamente las 6. La dirección de los capítulos ya puesta. Un selector inválido no rompe. La sección de opciones, con "Probar en esta página" | Guardaba 23 imágenes aunque el adaptador estuviera cargado |
| `carpeta` | `Manga/{sitio}/{serie}` desde opciones: el archivo queda ahí y el diálogo lo muestra. `../x`: opciones avisa y no la guarda; forzada en storage, se guarda igual en `MangaReader` | No existía la opción |
| `pegar` | 5 links desordenados con 2 ya guardados: quedan 3, ordenados, y dice que descartó 2. Invertir, Ordenar, y el lote baja en el orden de la lista | Quedaban los 5 y no había cómo invertir |
| `teclado` | Con teclas de verdad (mandadas por el protocolo de depuración): `role="dialog"`, nombres en los controles, el foco no sale con 30 Tab, flechas entre miniaturas, espacio, Esc y el foco de vuelta en la página. Lo mismo en el diálogo de varios capítulos | Sin `role`, el foco se escapaba, las flechas no movían nada y al cerrar el foco quedaba en `body` |
| `menores` | El peso anotado al guardar, la estimación de un lote y el aviso de 200 MB, "Exportar CSV" y el punto de versión nueva en el popup | No anotaba el peso ni existía lo demás |

**Lo que sumó la 2.11.1** (15 comprobaciones, en las mismas áreas). Corridas contra la 2.11.0 el 23-11-2026, fallan 8; las otras 7 cubren ramas que ya andaban y no tenían prueba.

| Área | Qué se prueba | Qué pasaba con la 2.11.0 |
|---|---|---|
| `cola` | El estado del diálogo leído en el mismo instante del clic, después de un lote terminado: al arrancar otro lote, al tocar **Reintentar** y al tocar **Reanudar** tiene que decir "Preparando el lote…" | Con Reintentar seguía diciendo "Listo: 2 capítulos guardados · 2 con problemas" y con Reanudar "Cancelado: 1 capítulo guardado" (la cola se lee antes de arrancar). El lote común ya estaba bien y no tenía prueba |
| `cola` | Una cola a la que le falta un capítulo que mientras tanto se guardó de a uno: **Reanudar** dice "Lo que faltaba ya estaba guardado: no queda nada por bajar" y la cola se cierra | Decía "No hay capítulos para bajar" y la cola quedaba ofrecida para siempre: solo se podía descartar |
| `ritmo` | Las 6 imágenes de un capítulo responden 503 (con `Retry-After: 1`) a la extensión: el lote muestra "el sitio pidió esperar, sigo en N s…", la falla dice "el sitio pidió esperar", no queda ningún archivo a medias y el sitio recibe 48 pedidos (4 páginas por intento). Con el sitio arreglado, **Reintentar** lo baja entero, con su nombre y sin copias | El lote no paraba, la falla decía "No se pudo leer ninguna página (HTTP 503)" y el sitio recibía 36 pedidos de una (las 6 páginas) |
| `adaptadores` | Un capítulo en tiras de 420×200, cada una en su carpeta, y otro de solo 2 tiras: sin adaptador no hay páginas; con adaptador entran las 5, y un lote guarda los dos capítulos. Con un selector inválido, el diálogo lo avisa | Con el adaptador cargado seguía sin encontrar páginas ("0 de 0"), el lote daba "Sin páginas (encontré 0)" y el selector inválido no se avisaba |
| `pegar` | Con "Saltear los que ya guardé" destildado, los 5 links entran (también los 2 ya guardados), el botón dice "Descargar 5 capítulos" y no aparece el aviso de descartados; al tildarla de nuevo vuelven a quedar afuera | Ya andaba así: la rama no tenía prueba |

**Lo que sumó la 2.11.2** (10 comprobaciones, en un área nueva, `espera`). Corridas contra la 2.11.1 el 23-11-2026 a la noche, fallan 4; las otras 6 cubren lo que no tenía que cambiar.

| Área | Qué se prueba | Qué pasaba con la 2.11.1 |
|---|---|---|
| `espera` | **El permiso:** el manifest pide `webRequest`; `chrome://extensions` no muestra advertencias de instalación ni errores del manifest; las advertencias de permisos son las mismas que sin `webRequest` (`chrome.management.getPermissionWarningsByManifest`, las tres de siempre); y al final del área, ningún error de la extensión mientras corrieron sus lotes. **503 con `Retry-After: 4`** en la página del capítulo 2, todas las veces: la cuenta regresiva dice "sigo en 4 s" y baja a 1, antes del reintento y antes del capítulo siguiente; el reintento llega a los 4,7 s y el capítulo siguiente a los 4,5 s del segundo 503 (entre 4 y 15 s); el capítulo 2 queda con "el sitio pidió esperar" y los otros se guardan. **503 sin cabecera** (en el segundo sitio de prueba, para no frenar a las áreas que siguen): la cuenta arranca en 60; en ese mismo instante el botón dice Cancelar y el capítulo se pidió una sola vez; al cancelar no sale el reintento. **`Retry-After: pronto`**: también un minuto | Sin `webRequest`; con `Retry-After: 4` la cuenta iba de 60 a 1, el reintento llegaba a los 60,9 s y el capítulo siguiente no esperaba (0,3 s). Sin cabecera y con basura ya era un minuto |
| `ritmo` | Los pedidos que recibe el sitio cuando las imágenes de un capítulo responden 503 ya no están escritos a mano (48): salen de las constantes del armador cargado, leídas de su `offscreen.js`. Por cada intento arrancan a la vez `min(FETCH_CONCURRENCY, 6)` páginas, cada una se pide `1 + FETCH_RETRIES + WAIT_RETRIES` veces, y el capítulo se intenta dos veces | Igual (con las constantes de la 2.11.1 también da 48) |

**Lo que sumó la 2.11.3** (14 comprobaciones, en un área nueva, `fondos`, que tarda unos 4 minutos y va en una tanda aparte). Corridas contra la 2.11.2 el 24-11-2026: fallan 11; las otras 3 son lo que no tenía que cambiar (solo degradés, una portada de tarjetas de fondo y un lote con `<img>` tardías).

| Área | Qué se prueba | Qué pasaba con la 2.11.2 |
|---|---|---|
| `fondos` | `fondo.html`: 8 páginas numeradas de fondo (cada una de un ancho distinto, para leer el orden en el PDF) y 18 tapas de otras obras alrededor: la burbuja aparece, el diálogo muestra las 8 en orden con "páginas dibujadas de fondo" y la salida al adaptador, y el PDF tiene las 8 en ese orden; lo mismo con las tapas también de fondo (`?tapasDeFondo=1`). `fondo-set.html`: `image-set()` (la de 2x), un SVG con dos `<image>` y una regla con `::before`, sin el relleno `data:` de un píxel: las 5 y se guardan. `fondo-degrade.html`: solo degradés, ni burbuja ni páginas. `fondo-catalogo.html`: una portada con 12 tapas de fondo, un logo y un héroe: ni burbuja ni páginas. `fondo-marco.html` (como Issuu): el lector en un iframe del mismo sitio, con sus 2 páginas, y el diálogo se abre ahí; con páginas `blob:`, "El lector las dibuja de fondo y no se pudieron leer"; antes de que cargue el lector, "Lo que hay son tapas…", con las 18 destildadas. `fondo-adaptador.html`: 6 `<img>` en una carpeta mandan, y un adaptador con "fondos" toma las 4 de fondo. Un lote de la serie `tarde` (tres banners de fondo numerados desde el principio y las 6 páginas `<img>` recién a los 3 s): guarda las páginas, no los banners. La casilla de opciones | Guardaba las 18 tapas (el PDF de `fondo.html` salió con 18 páginas que eran tapas), no había burbuja, y en el lector del iframe no encontraba nada |

**Lo que sumó la 2.11.4** (12 comprobaciones, en un área nueva, `imagenes`, que tarda unos un minuto y medio y va en una tanda aparte). Corridas el 25-11-2026 a las 07:36 (hora de Argentina): las 12 en verde. Contra la 2.11.3, a las 07:38: fallan 10; las otras 2 son lo que no tenía que cambiar (el banner de otra carpeta, con las páginas comunes y en carga diferida). Además, en las áreas `ritmo` y `espera` el motivo esperado pasó a llevar el código ("el sitio pidió esperar (HTTP 429)").

| Área | Qué se prueba | Qué pasaba con la 2.11.3 |
|---|---|---|
| `imagenes` | **Lo que dice el marco:** en un capítulo cuya página 3 respondió 503, `__mangaReaderCuenta()` da 6 páginas y 5 cargadas, sin la 3. **Un lote de 3 capítulos** (serie `rota`) donde la página 3 del capítulo 2 responde 503 sin `Retry-After` las dos primeras veces que la carga la página (el freno sin cabecera se acorta a 4 s con `ritmo.espera429`): el lote muestra "el sitio pidió esperar, sigo en N s", el capítulo 2 queda con "el sitio pidió esperar (HTTP 503)" y los otros se guardan; no hay archivo del 2, al marco del 2 nunca se le pidió que guarde (se anota envolviendo `tellTab` en el service worker: solo el 1 y el 3), el armador no pidió ninguna de sus páginas, y el reintento del lote y el capítulo siguiente llegaron a los 4 s o más de cada 503. **Un tercer intento desde la cola:** con 3 s más de freno, Reintentar espera la cuenta regresiva, pide el capítulo recién a los 3 s del toque (tercer pedido) y lo baja entero; la cola queda vacía. **Un banner de otra carpeta** que responde 503 (con `Retry-After: 30`): los dos capítulos salen enteros y el sitio no queda frenado; lo mismo con las páginas en carga diferida (serie `diferida`: marcador de 1×1 y la página en `data-src`). **La notificación:** un lote que termina con una falla deja "Reintentar" y "Mostrar la carpeta"; llamando a `alTocarAviso('mr-lote', 0)` en el service worker (el oyente registrado), la pestaña de la serie retoma la cola, espera los 3 s de freno y baja el capítulo entero; la notificación de ese lote, ya sin fallas, tiene solo "Mostrar la carpeta", y tocarlo va a la última descarga (se anota en vez de abrir el Explorador). **Guardando de a uno:** la página 3 respondió 503 al cargarla la página y el armador recibe un 503 en la 5 la primera vez: el diálogo dice "1 página no cargó: el sitio pidió esperar (HTTP 503)", se guardan las 5 que bajaron, el resultado lo dice, no queda anotado como guardado y el sitio no se frena. **Un lector de fondo** de una sola página (`fondo-marco.html?una=1`): "el lector muestra una página por vez: se guarda la que está a la vista"; un capítulo de una sola `<img>` no lo dice; uno de dos páginas al que le falló una tampoco, y avisa por qué no cargó | Guardó el capítulo 2 con 5 páginas de 6 ("1 página del capítulo no cargó · Faltaron páginas"): le pidió guardar al marco, el armador bajó 5 páginas y quedó `Serie Rota 0002.pdf`; el sitio no quedó frenado y el capítulo siguiente salió enseguida. La notificación no tenía `alTocarAviso`; guardando de a uno no decía por qué faltaba la página y lo anotaba como guardado; el lector de una página no lo decía |

**Lo que sumó la 2.11.6** (08-12-2026: un área nueva, `paginas`, con 16 comprobaciones sobre los sitios de `tests/fixtures/lectores.js` en `/lec/`: un lector de una página por vez, la secuencia con ceros, la lista en un `<script>`, el listado de una carpeta, el hueco, una imagen cortada, una página de error con 200, la carga a mano y, en un lote, el 503 que se recupera, el lector en segundo plano y los dos intentos iguales; 2 min 32 s, en una tanda aparte). Contra la 2.11.5 fallan las 16 (595 s: con el código viejo cada diálogo espera su tope). El área `imagenes` cambió con la regla del 503 (la imagen también le contesta 503 al armador mientras dura el intento, para que el capítulo siga fallando como antes; guardar de a uno ahora sale entero), y `e2e.js` espera el capítulo 12 con " (incompleto)".

**Lo que sumó la 2.11.5** (05-12-2026: 3 comprobaciones en un área nueva, `desplegable`, unos 20 s, en una tanda aparte; y 1 en `fondos`, que pasa a 15). Contra la 2.11.4 fallan las 4 (en `desplegable` el área además se corta: "Buscar de nuevo" no encuentra el renglón 5, porque la lista tiene uno solo).

| Área | Qué se prueba | Qué pasaba con la 2.11.4 |
|---|---|---|
| `desplegable` | La serie `perezosa` de `capitulo.html`, armada como one-piece-fans2.com: sin links a los capítulos, un desplegable con "Lista de capítulos" y "Cargando..." que se llena recién con un clic (con 12 capítulos, del 12 al 01) y que al elegir uno navega, y uno de idioma ya cargado. Abriendo "Descargar varios capítulos" en el capítulo 03: 12 capítulos, del `01` al `12`, rango del 3 al 12; la página no navegó, no quedó nada elegido, el desplegable recibió 1 clic y el de idioma ninguno. "Buscar de nuevo" con un capítulo tildado: sigue tildado y el desplegable no recibe otro clic | "1 capítulo · 3 · Capítulo 3 · del 3 al 3", y 0 clics |
| `fondos` | Una página SVG con algo dibujado encima del escaneo, que se dibuja entera en un canvas (`desdeSvg`, en el armador abierto como página de la extensión): un escaneo rojo, una franja azul arriba y un texto negro. Con `width="100%"` (como Issuu) sale un JPG de 200 × 300 (el `viewBox`), con la franja, el escaneo y el texto; con el ancho en números (400 × 600), de ese tamaño; sin nada encima, el escaneo tal cual, los mismos bytes. Era el camino de las páginas SVG que no tenía prueba: en Node no hay canvas | "jpg 100×150": la página salía achicada a la mitad (el resto igual) |

**Lo que sumó la 2.11.8** (08-12-2026: 3 comprobaciones nuevas en el área `ritmo`, que pasa a 11, y 2 que cambiaron). (1) **Un lote con un 429 sin `Retry-After` en una imagen** (serie `sincabecera`, la 3.ª imagen del capítulo 2, solo la primera vez que la pide el armador): con el ritmo guardado `espera429: 2`, el armador la pide 2 veces con unos 2 s entre una y otra, y el capítulo sale entero (6 × 420x640). (2) **El campo de las opciones** (`ritmoEspera`): sin nada guardado muestra 60; 900 se guarda como 600, junto con los otros cuatro; 0 se guarda como 0 y el mensaje dice "reintento enseguida"; "Volver al de siempre" no deja nada guardado y los cinco campos vuelven a su valor. Las dos que ya miraban el formulario suman el campo nuevo. Contra la 2.11.7 (con `FORZAR=1`, que también corre la del lote) fallan 3 y el área se corta en la siguiente (el campo no existe): la imagen esperó **60 017 ms**, el minuto de fábrica, porque la 2.11.7 no miraba el ritmo guardado.

**Lo que sumó la 2.11.9** (08-12-2026: 2 comprobaciones nuevas en el área `paginas`, que pasa a 18). Un caso nuevo de `tests/fixtures/lectores.js`, `/lec/pide/N` (otro que la serie `pide` de `/fx/` del área `ritmo`): dos páginas a la vista y "Página 1 de 8", sin "siguiente"; de la 3.ª a la 8.ª, al armador (`Accept: image/*`) le contestan 429 sin `Retry-After`. Con el ritmo guardado `espera429: 2`, el diálogo dice "el lector dice 8 y encontré 2 · no pude probar las que faltan: el sitio pidió esperar (no quiere decir que no existan)", el armador pidió la 4.ª (la del medio de la secuencia) 2 veces y la 8.ª ninguna; guardado de a uno, sale `Pide 1 (incompleto).cbz` con las 2 y el aviso "⚠️ El lector dice 8 y encontré 2 (no pude probar las que faltan: el sitio pidió esperar)". Contra la 2.11.8 (con `FORZAR=1`) fallan las 2: dice solo "el lector dice 8 y encontré 2", y el armador pidió la 8.ª 2 veces.

**Las tandas se corren de a una.** El 25-11-2026, con `ritmo,espera` arrancada mientras terminaba otra tanda, una imagen del capítulo 1 de la serie `pide` no llegó a cargar a tiempo y ese capítulo salió con 5 páginas; `ritmo` sola y después la tanda entera, de a una, dieron todo en verde. Tiempos de esa mañana: `iframes,cola,insignia` 2 min 10 s, `ritmo,espera` 1 min 21 s, `orden…menores` 1 min 9 s, `fondos` 45 s, `imagenes` 1 min 20 s.

### Prueba en el sitio real (`node tests/probar_sitio.js`)

El 21-11-2026, contra one-piece-fans2.com, bajando a una carpeta temporal:

- **Desde la página de un capítulo** (`/manga/es/todos/1134`): capítulos 1133 y 1134, 15 páginas cada uno, en `One Piece/11 Saga Final/`, 10 s en total. Probado sin interfaz y con ventana (minimizada), donde las pestañas en segundo plano se comportan como en el Chrome de todos los días.
- **Desde la portada** (`/manga/es/todos`, que muestra el capítulo 01): capítulo 2, 22 páginas, en `One Piece/01 East Blue/`. La dirección `/02` se armó sola.
- El servidor de imágenes **no exige Referer**: responde igual sin Referer, con el del sitio y con uno ajeno.

El 21-11-2026, contra MANGA Plus (`/viewer/2010289`, capítulo 104 de Dragon Ball Super), sin bajar nada:

- **2.8.0:** el diálogo de varios capítulos proponía "del 10289 al 10289" y la dirección `…/viewer/2010289/{n}`; al descargar abría pestañas a `/viewer/2010289/01` y similares, que dan "Page not found".
- **2.8.1:** el diálogo de guardar nombra `Dragon Ball Super/Dragon Ball Super 0104` y avisa que el sitio protege las páginas (las 4 páginas a la vista son imágenes `blob:`); el de varios capítulos deja la dirección vacía, explica que 2010289 es un código y propone del 104 al 104. `probar_sitio.js` ahora también informa lo que encuentra el diálogo de guardar.

El 21-11-2026, con la **2.8.4**, se repitió la revisión de lo que detectan los dos diálogos, sin bajar nada:

- **one-piece-fans2.com, capítulo** (`/manga/es/todos/1134`): nombre `One Piece/11 Saga Final/One Piece 1134`, 15 de 17 páginas (2 descartadas como publicidad), "Guardar y siguiente", molde `…/todos/{n}`.
- **one-piece-fans2.com, portada** (`/manga/es/todos`): nombre `One Piece/01 East Blue/One Piece 0001`, 56 de 58 páginas, molde supuesto `…/todos/{n}` a la vista.
- **MANGA Plus:** igual que con la 2.8.1 (aviso 🔒, dirección vacía, código explicado), ahora contando solo las imágenes `blob:`.

Es lo mismo que detectaba la 2.8.3. La bajada completa de esta versión se probó en los sitios de prueba locales, no en el sitio real.

El 23-11-2026, con la **2.11.1**, contra one-piece-fans2.com (un sitio con lector: la página se dibuja con JavaScript y los capítulos se eligen con un desplegable), en un Chromium sin interfaz y bajando a una carpeta temporal que se borra al terminar:

- **Un capítulo, con lote** (`node tests/probar_sitio.js "https://one-piece-fans2.com/manga/es/todos/1134" 1133 1134`):
  - La burbuja aparece. El diálogo de guardar propone `One Piece/11 Saga Final/One Piece 1134`, con 15 de 17 páginas (2 descartadas como publicidad) y "Guardar y siguiente".
  - El de varios capítulos arma la dirección `…/manga/es/todos/{n}` y sugiere del 1134 al 1134.
  - El lote del 1133 al 1134 terminó en "✅ Listo: 2 capítulos guardados", en 9 segundos: dos PDF de 15 páginas, de 12,8 y 17,3 MB, en `MangaReader/One Piece/11 Saga Final/`.
- **La portada** (`…/manga/es/todos`, que muestra el capítulo 01), sin bajar nada: `One Piece/01 East Blue/One Piece 0001`, 56 de 58 páginas, y la dirección `…/todos/{n}` supuesta y a la vista para revisarla.
- **Qué confirma de la 2.11:** en un sitio real la interfaz anda adentro del shadow root, el pedido de guardar llega al marco correcto después de contar las candidatas, y un lote corre de punta a punta con la cola guardada y el armador nuevo (el que corta un capítulo si el sitio pide esperar; acá no lo pidió).
- **Qué no se pudo probar ese día:** un capítulo servido **dentro de un iframe** en un sitio real (los sitios anotados en el proyecto muestran las páginas en la página misma), y un 429 o un 503 de verdad. Las dos cosas se buscaron con la 2.11.2: ver los dos apartados que siguen. El desplegable de capítulos del sitio sigue en "Cargando…" en el navegador de prueba.

**Un capítulo dentro de un iframe, en un sitio real** — 23-11-2026, de 21:48 a 21:57 (hora de Argentina; 24-11-2026 de 00:48 a 00:57 UTC), con la **2.11.2** y `probar_sitio.js`, que desde esta versión dice qué marcos tiene la página, cuántas páginas cuenta la extensión en cada uno y en cuál se abrió el diálogo, y con `guardar` baja el capítulo abierto. Se probaron tres sitios:

1. **Internet Archive** (`archive.org/details/jumbo-comics-08`, una historieta de los años 40): **no tiene iframe**. Su lector (BookReader) está en la página misma; el único iframe es un `about:blank` vacío. La extensión encuentra solo las 3 páginas que el lector tiene armadas a la vista. Su versión para insertar en otros sitios (`archive.org/embed/…`) sí va en un iframe, pero no apareció una página que la use con una historieta.
2. **Issuu** (`issuu.com/sixthandspring/docs/manga_mania_blank_book_issuu`): el lector **sí va en un iframe** (`issuu.com/rd4?…`, de 869×733) y la extensión corre adentro, pero dibuja cada página como **fondo CSS con un SVG** (`svg.issuu.com/…/page_1.svg`), no como `<img>`: la extensión cuenta 0 páginas ahí. El diálogo se abrió en la página de arriba y armó un "capítulo" de 18 imágenes que son **tapas de otras publicaciones** (de 331×480 y parecidas), no el documento. **Resultado incorrecto**, por la limitación ya conocida de las imágenes puestas como fondo (sección 12).
3. **Comic Rocket** (`comic-rocket.com/read/the-oatmeal/1`): un agregador de historietas web que muestra la página del autor **dentro de un iframe de otro sitio** (`theoatmeal.com/comics/tapeworm`; la página de arriba solo tiene otro iframe con la barra de navegación). La entrega son un encabezado y 6 viñetas.
   - **Sin adaptador:** el diálogo se abrió en el iframe, con el nombre armado con el título de la página de arriba y el número de su dirección (`The Phases of a Tapeworm's Life - The Oatmeal/… 0001`), y guardó un PDF de **2 páginas**: las viñetas son tiras bajas (de 145 a 298 px de alto) y solo dos pasan el lado mínimo de 250 px de la detección automática.
   - **Con un adaptador para theoatmeal.com** (`ADAPTADOR='{"sitio":"theoatmeal.com","contenedor":"#comic","ignorar":["img[src*=\"/thumbnails/\"]"]}'`): **7 de 7**, el PDF con la entrega entera (601×180, 693×298, 693×237, 699×145, 692×248, 658×260 y 678×195). Con el contenedor solo entraban 8: la octava era la miniatura de otra página de The Oatmeal que está en el mismo bloque, y para eso es "ignorar".
   - **Qué confirma:** con el lector en un iframe de otro sitio, en un sitio real, el diálogo se abre en el marco que tiene las páginas, el nombre sale de la página de arriba y el PDF se guarda. Lo que faltó la primera vez es el filtro de tamaño, no el iframe.

**Un 429 o un 503 de un sitio de verdad** — 23-11-2026, de 21:58 a 22:06 (hora de Argentina), contra one-piece-fans2.com (servidor `hcdn`, la CDN de Hostinger), a una carpeta temporal que se borró:

- **La extensión 2.11.2**, `PAUSA=0 CONCURRENCIA=8 node tests/probar_sitio.js "…/manga/es/todos/1134" 1100 1119`: 20 capítulos seguidos sin pausa entre ellos y con 8 imágenes medidas a la vez. "✅ Listo: 20 capítulos guardados", 274 páginas en 143 s. **El sitio no pidió esperar nunca**: no hubo cuenta regresiva ni ningún `esperaSitio` anotado.
- **El programa** (la misma cola de siempre, armada con el código de la 2.11.2 y corrida en modo prueba, que entre capítulo y capítulo espera 0,1 s en vez de 1,5): capítulos 1120 a 1139, los 20 "listo", 295 páginas (291 MB) en 213 s. Ninguno quedó con "el sitio pidió esperar".
- **Una ráfaga sin la extensión:** 120 pedidos de páginas de capítulo, de a 12 a la vez, en 5 s: las 120 respondieron 200.
- **Conclusión:** con lo probado, one-piece-fans2.com **no limita** ni por ritmo de pedidos ni por cantidad de capítulos seguidos, así que ni la extensión ni el programa vieron un 429 o un 503 real. No se siguió cargando el sitio con más gigas para forzarlo. Lo que cada uno hace ante un 429 o un 503 está probado contra los sitios de prueba locales (`tests/e2e_211.js`, áreas `ritmo` y `espera`; `npm run prueba` del programa).

**Un 429 o un 503 que mande un sitio por su cuenta: sigue abierto** (25-11-2026). Lo que se probó: el 23-11-2026, 20 capítulos seguidos de one-piece-fans2.com con la extensión y otros 20 con el programa, sin pausa, y una ráfaga de 120 pedidos en 5 s: el sitio no limitó nunca (más arriba). Desde la 0.10.3 el proxy de prueba (`programa/tests/proxy.js`) pone un 429 o un 503 en el camino de un sitio de verdad, y así se probó qué hacen la extensión y el programa con esas respuestas. Pero **el proxy inyecta, no observa**: decide él cuándo contestar 503, con qué cabecera y a qué pedido. No dice qué manda un sitio cuando de verdad se satura (en la página o en las imágenes, con `Retry-After` en segundos, como fecha o sin nada, con un cuerpo HTML o vacío, desde su CDN o desde el servidor), ni cuántos pedidos aguanta antes. Eso se ve recién con el primer sitio que limite: queda anotado como pendiente.

**Páginas dibujadas de fondo en sitios reales** — 24-11-2026, con la **2.11.3** y `probar_sitio.js` (`ESPERA` = segundos que espera antes de abrir el diálogo). Se corrió tres veces a medida que la detección se ajustaba (07:54, y con el código final de 08:34 a 08:35 ART, 11:34 a 11:35 UTC); las tres dieron lo mismo:

- **Issuu, con el lector cargado** (08:34:05 ART; `ESPERA=20 node tests/probar_sitio.js "https://issuu.com/sixthandspring/docs/manga_mania_blank_book_issuu" guardar`): la página de arriba cuenta 0 (sus tapas son una grilla) y el iframe del lector (`issuu.com/rd4?…`) cuenta 1. El diálogo se abrió en el iframe: **"1 de 1 páginas · páginas dibujadas de fondo"**, y guardó un PDF de 1 página de 1150×1497 (259 KB): la página que el lector tiene dibujada (`svg.issuu.com/…/page_1.svg`, con el escaneo adentro, que el armador sacó sin recodificar). Para el documento entero hay que pasar las páginas del lector: Issuu dibuja solo la que se está viendo.
- **Issuu, con el diálogo abierto antes de que cargue el lector** (08:34:31 ART, `ESPERA=4`): la página de arriba tenía la imagen de un menú y las tapas de otras publicaciones. El diálogo dice **"No encontré páginas del capítulo en esta página. Lo que hay son tapas que llevan a otras páginas del sitio."**, con Guardar apagado: no se guardó nada.
- **Con la 2.11.2** (23-11-2026 a las 21:5x, ver más arriba) el mismo documento había dado un "capítulo" de **18 tapas de otras publicaciones**. Ninguna corrida de la 2.11.3 las volvió a ofrecer.
- **Comic Rocket** (08:34:40 y 08:34:55 ART, `comic-rocket.com/read/the-oatmeal/1`, el lector de `<img>` en un iframe de otro sitio): igual que con la 2.11.2. Sin adaptador 2 de 2 (el lado mínimo deja afuera las tiras bajas); con el adaptador de theoatmeal.com, **7 de 7**. La detección de fondos no se mete: ahí hay `<img>`.
- **one-piece-fans2.com** (08:35:09 ART, `/manga/es/todos/1134`, lector `<img>`): la burbuja aparece y el diálogo propone `One Piece/11 Saga Final/One Piece 1134` con 15 de 17 páginas (2 descartadas como publicidad), lo mismo que con la 2.11.2: la detección normal no cambió en el sitio principal.
- En el medio, el 24-11-2026 a las 00:34 ART, una corrida intermedia del 2.11.3 mostró que el iframe del lector de Issuu (que dibuja de a una página) empataba con la página de arriba (que tenía 2 imágenes sueltas) y ganaba la de arriba: se arregló (la página con menos de 3 imágenes grandes cede ante un lector de fondo de un iframe del mismo sitio) y se repitió.

**El desplegable de capítulos de one-piece-fans2.com** — 05-12-2026 (17:00 a 17:05 ART), con `probar_sitio.js` sobre `/manga/es/todos/01`. Era un pendiente desde el 21-11-2026 ("queda en Cargando… y no se vio qué valores trae"):

- **`probar_sitio.js` no arrancaba:** un error de sintaxis desde la 2.11.4 (25-11-2026), en la línea que arma lo que cuenta cada marco. Se arregló, y `correr.sh` revisa desde ahora la sintaxis de las herramientas de prueba.
- **El desplegable sigue en "Cargando..."** después de 20 s sin interfaz, y después de 40 s con ventana (`CON_VENTANA=1`): no es el navegador de prueba. La página pide `server.php?lang=es&folderName=todos&last=1` (devuelve 1201, el último capítulo) y el capítulo abierto, pero la lista la pide recién cuando se toca el desplegable.
- **Qué lo llena:** se probó un evento por pestaña nueva: `click` lo lleva de 2 a 1.202 opciones (una vacía y del `1201` al `01`); el foco, `focusin`, `pointerdown`, `mousedown` y pasar el mouse lo dejan en 2.
- **Con el desplegable lleno** (`TOCAR=1`, opción nueva de `probar_sitio.js`, con la 2.11.4): el diálogo de varios capítulos da 1201 capítulos, del `01` al `1201` en orden, y el rango del 1 al 1201. La lista sale bien: no hay nada raro en `collectChapters`.
- **Con la 2.11.5, sin tocar nada:** lo mismo, solo (sección 4.21). Y un lote del 1200 y el 1201 (`… 1200 1201`): los dos enteros, 15 y 17 páginas, en `One Piece/11 Saga Final/`, en 13 s, sin que el sitio pidiera esperar.

### El proxy de prueba: un 429 y un 503 de verdad (`programa/tests/proxy.js`, 0.10.3)

Un proxy HTTP chico, sin dependencias, que se pone entre una herramienta y un sitio de verdad: reenvía todo, cambia en las páginas y las cabeceras la dirección del sitio por la suya (para que el navegador siga pasando por ahí) y, cuando se le pide, contesta **429 o 503**, con `Retry-After` o sin él, sin que el pedido llegue al sitio. Cuenta cada pedido (número, hora, ruta, código, si fue inyectado).

- **Desde la línea de comandos:** `node programa/tests/proxy.js --sitio https://one-piece-fans2.com --codigo 503 --retry-after 5 --solo paginas --veces 1`. Opciones: `--codigo` (sin esto solo reenvía y cuenta), `--retry-after` (sin esto, sin cabecera), `--desde N` (desde el pedido N de los que coinciden), `--veces N` (cuántos seguidos; sin esto, todos desde ahí), `--ruta <regex>`, `--solo paginas|imagenes`, `--puerto`. Imprime una línea por pedido (`#3 20:31:05.123 503 GET /img/1.jpg ← inyectado`). Hay que entrar por 127.0.0.1.
- **El programa lo usa** con `MR_PROXY=http://127.0.0.1:PUERTO npm start` (o `npm start -- --proxy=…`): le pregunta al proxy en `/__proxy` a qué sitio reenvía y le manda todo lo de ese sitio (`usarProxy`, con `webRequest.onBeforeRequest`). La barra de título lo dice. Sin la variable ni la opción no se registra nada y todo va directo. Si el programa ya estaba abierto sin el proxy, la ventana lo avisa, con un botón para cerrar y abrir de nuevo con él (0.10.4).
- **Desde una prueba:** `iniciarProxy({ sitio, reglas: [{ codigo, retryAfter, desde, veces, ruta, accept, solo }] })` → `{ url, pedidos, fijarReglas, cerrar }`.
- **Límites:** un solo sitio (lo que esté en otro nombre va directo); las direcciones armadas por JavaScript no se cambian. **La caché:** hasta la 0.10.3, lo que el navegador ya tenía en su caché no volvía a pedirse, y en un sitio real el armador tomaba de ahí las imágenes que la página ya había bajado: una regla para "las imágenes que pide el armador" no llegaba a cortar nada (pasó en la corrida del 24-11-2026 a las 00:39). Desde la 0.10.4, con el proxy en uso el programa limpia la caché al empezar y pide lo de ese sitio con `no-cache`: ver "Programa 0.10.4", más abajo.

**Comprobaciones automáticas** (en `npm run prueba` del programa, delante del sitio de prueba local): con el programa usando el proxy igual que con `MR_PROXY`, la página y sus imágenes pasan por él; **503 y 429 sin cabecera** (al tocar Reintentar, el detalle dice "el sitio pidió esperar: sigo en N s" con N entre 55 y 60; en el mismo instante del clic en Cancelar se leen el número y los botones —Cancelar prendido, Reintentar apagado— y la página se pidió una sola vez, también 1,5 s después); **503 con `Retry-After: 5`** (cuenta hasta 1, el pedido nuevo sale entre los 5 y los 15 s, y completa); **corte desde el 6.º pedido** (incompleto, con el motivo, sin ningún archivo); **503 en dos imágenes que carga la página** (incompleto, sin archivo nuevo, freno de lo que pidió, y al reintentar sale entero); **un capítulo que ya estaba en la carpeta** con una imagen que pide esperar (sigue siendo "ya estaba", y el sitio queda frenado); **dos fallos seguidos del mismo capítulo** (el botón se sigue ofreciendo, el tercer intento sale y cada uno respetó el freno); y los **botones del aviso** (ver más abajo). Al final, sin el proxy, la página va directo. Fuera del proxy, contra el sitio de prueba: **un 429 sin cuerpo** (falla con el motivo y frena un minuto; llega como una navegación con su código, igual que cualquier 429: el camino que agregó la 0.10.3 para una carga fallida resultó preventivo, ver "Programa 0.10.4") y **la tapa de un "relacionado" que responde 503** (otra carpeta: el capítulo sale entero y el sitio no se frena). Qué imágenes cuentan lo decide la carpeta de las páginas, no el dominio (`imagenQuePidioEsperar`): una que después cargó no faltó, y un aviso o la tapa de un relacionado no son del capítulo.

**A mano: una corrida real contra one-piece-fans2.com a través del proxy.** Pasos: (1) `node programa/tests/proxy.js --sitio https://one-piece-fans2.com --codigo 503 --retry-after 5 --solo paginas --ruta /manga/es/todos/1100 --veces 1`; (2) en otra terminal, `MR_PROXY=<la dirección que imprimió> npm start` en `programa/`; (3) analizar `https://one-piece-fans2.com/manga/es/todos/1100` y bajarlo; (4) tocar **Reintentar** y mirar la cuenta regresiva y la línea del proxy del pedido nuevo. Para un 429 sin cabecera: `--codigo 429` sin `--retry-after`. Para las imágenes de la página: `--solo imagenes --ruta /mangafiles/ --desde 3 --veces 3`. Desde la 0.10.4, `node programa/tests/proxy-real.js <dirección del capítulo> [la regla]` hace esos pasos solo, sin dejar archivos.

Resultado del **24-11-2026, de 08:59 a 09:02 ART** (11:59 a 12:02 UTC), con el programa 0.10.3 final en modo prueba (una copia fuera del repositorio, con la configuración de fábrica y una carpeta temporal que se borró), usando el proxy como con `MR_PROXY`. Una corrida anterior (07:58 a 08:01) dio los mismos números:

| Caso | Qué hizo el programa | Cuánto esperó |
|---|---|---|
| 503 con `Retry-After: 5` en la página del capítulo 1100 | "falló · La página respondió HTTP 503: el sitio pidió esperar"; freno de 4,9 s; al reintentar, "sigo en 5 s" … "sigo en 1 s"; bajó las 17 páginas | El pedido nuevo de la página, **5,1 s** después del 503 |
| 429 sin `Retry-After` en la página del capítulo 1101 | Igual, con HTTP 429; freno de 59,8 s; "sigo en 60 s" … "sigo en 1 s"; bajó las 15 páginas | **60,1 s** |
| 503 sin `Retry-After` en tres imágenes que carga la página (1103) | "incompleto · no guardé nada, para no dejarlo a medias · el sitio pidió esperar (HTTP 503)", sin ningún archivo; freno de 59,8 s; al reintentar esperó el minuto y bajó las 14 páginas | **Un minuto** (la cuenta fue de 60 a 1) |

Lo que encontró la corrida del 24-11-2026 a las 00:40 ART, con la versión de ese momento: con el 503 en las imágenes que carga la página, **el capítulo quedó "listo" con 3 páginas de 17**: una imagen rota no dice por qué, y las que cargaron no llegaban a armar la carpeta del capítulo, así que tampoco contaban como faltantes. Se arregló en el programa (la sesión mira también la respuesta de las imágenes del sitio: `imagenesEnEspera`) y quedó como comprobación automática. **En la extensión no cambió** (ver "No probado").

### Los botones del aviso de fin de cola del programa (0.10.3)

Al terminar la cola, si el programa no está a la vista, Windows muestra el aviso con un botón por cada cosa que la ventana deja hacer con la cola terminada: **Reintentar N que falló** (si algo falló), **Limpiar terminados** y **Abrir carpeta**, con el mismo texto que sus botones. Cada uno corre el mismo manejador que su botón de la ventana, por el mismo camino (`correr`), una sola vez aunque Windows avise el toque dos veces.

- **En `npm run prueba`:** se arma el aviso (`armarAvisoDeFin`) y se dispara la acción de cada botón como la dispara Windows: Reintentar vuelve a la cola el capítulo una sola vez aunque el toque llegue dos veces y respeta el freno (sale a los 3 s o más del 503); sin nada que reintentar el aviso no lo ofrece; Abrir carpeta va a la carpeta de descargas (en esa prueba se anota en vez de abrir el Explorador); Limpiar deja la lista vacía en el programa y en la ventana.
- **Con un clic real: `npm run avisos`** (`programa/tests/avisos.js`). Muestra el aviso de verdad y aprieta cada botón con `programa/tests/clic-aviso.ps1` (UI Automation de Windows, sin mover el mouse: busca la ventana del aviso con `FindWindowEx` y el botón por su nombre). No es parte de `npm run prueba`: muestra avisos en la pantalla y abre una ventana del Explorador (la cierra al terminar). Resultado del **24-11-2026** (Windows 11, Electron 45.4.1):
  - **Con el programa final, dos corridas seguidas enteras en verde (08:56:29 y 08:57:48 ART).** En las dos: **"Reintentar 1 que falló"**, con el capítulo fallado por un 503 sin `Retry-After`: el clic llegó a los 3,9 s del 503 y el reintento salió recién **a los 60,1 s** (el freno de un minuto), y se guardó; **"Limpiar terminados"** dejó la lista vacía en el programa y en la ventana; **"Abrir carpeta"** abrió el Explorador en la carpeta de descargas. El programa anota lo que llega de Windows: cada toque llega **dos veces**, con el índice del botón, y se usa una.
  - **Lo que pasó en el medio, y qué se cambió.** A las 07:56 la prueba había pasado entera. Entre las 08:47 y las 08:54, cuatro corridas perdieron el primer toque de Reintentar (Limpiar y Abrir carpeta andaban). Dos cosas: (1) **un error del programa**: solo guardaba la referencia al último aviso, y Electron pierde los eventos de un aviso que nadie referencia (el del centro de notificaciones de una cola anterior, o uno que Windows mostró tarde); ahora guarda los últimos 10. (2) **El script tocaba demasiado rápido:** apretaba el botón apenas encontraba el aviso, todavía en su animación de entrada, y ese toque no le llegaba al programa (el registro no mostraba ningún evento; un segundo toque, segundos después, sí llegaba). `clic-aviso.ps1` espera ahora 1,5 s antes de apretar (`-Pausa`), como lo haría una persona. Con los dos cambios pasaron las dos corridas finales.
  - El primer aviso después de que Electron crea su acceso directo en el menú Inicio **no sale en pantalla** (va directo al centro de notificaciones): la prueba lo muestra otra vez. Al terminar se borraron el acceso directo, las claves del registro que había creado la prueba y sus avisos del centro de notificaciones. (Así hasta la 0.10.3. Desde la 0.10.4 el programa lo prepara al arrancar y la prueba no vuelve a mostrar nada: ver "Programa 0.10.4", más abajo.)
- **A mano, en el programa de todos los días:** dejar la ventana del programa sin el foco (otra ventana adelante), bajar dos capítulos de los que uno no exista, y al terminar tocar cada botón del aviso: **Reintentar 1 que falló** lo vuelve a la cola (si el sitio había pedido esperar, el renglón dice "sigo en N s"); **Limpiar terminados** deja la cola vacía; **Abrir carpeta** abre la carpeta de descargas. Si el aviso no aparece, está en el centro de notificaciones (Win + N).

### Programa 0.10.4: lo que había quedado abierto de la 0.10.3 (25-11-2026)

Seis cosas que la 0.10.3 dejó escritas como pendientes. De cada una: qué pasaba, qué quedó y con qué se comprobó. Las horas son de Argentina; todo se corrió en Windows 11 (10.0.26200) con Electron 45.4.1 (Chromium 156). `npm run prueba` quedó en **234 comprobaciones, en 7 min 46 s** (eran 226; con la máquina cargada por otros programas, una corrida tardó 11 min 1 s). La de Node de la extensión, que no se tocó: 601, en 10 s.

**1. El primer aviso de fin de cola no salía en pantalla.** Electron crea su acceso directo en el menú Inicio, con el identificador del programa (`ar.mangareader.programa`), la primera vez que muestra un aviso, y ese aviso iba al centro de notificaciones sin salir en pantalla. `npm run avisos` lo tapaba: si un aviso no aparecía, lo mostraba otra vez.

- **Ahora:** al arrancar, si ese acceso directo no está, el programa muestra un aviso mudo que se cierra a los 2 s (con eso Electron crea el acceso directo), espera a que aparezca y retiene el aviso de fin de cola hasta 5 s después (`prepararAvisos`, `avisosListos`, `AVISO_TRAS_ACCESO`). Si el acceso directo ya estaba (el programa instalado, o cualquier arranque después del primero), no muestra nada ni retiene nada. Buscarlo cuesta de 10 a 80 ms si está y de 140 a 280 ms si no (191 accesos directos en esta máquina).
- **La prueba ya no lo tapa:** `npm run avisos` aprieta cada aviso al primer intento. Si no sale en pantalla, falla.
- **Para probarlo desde cero:** `npm run avisos:limpio` corre antes `tests/limpiar-avisos.ps1`, que borra solo lo del programa: los accesos directos del menú Inicio que apuntan a su ejecutable, las claves CLSID de los botones (Electron registra una nueva cada vez que crea el acceso directo), `Notifications\Settings\ar.mangareader.programa` y sus avisos del centro de notificaciones. Con `-Mirar` solo informa, y con `-Ejecutable` se le dice cuál es el ejecutable (para el instalado).
- **El aviso mudo solo no alcanzó** (19:38, desde cero): el acceso directo apareció a las 19:38:07,85, el primer aviso real llegó alrededor de un segundo después y no salió en pantalla. 3 fallas.
- **Lo que se midió** con un experimento aparte (19:40 a 19:43; el mismo Electron y el mismo identificador, desde cero cada vez): un aviso a los 2 s de creado el acceso directo salió en pantalla las 3 veces, y a los 5 s también. A 0,5 s y a 1 s se perdió, y arrastró al que vino detrás: a los 9 s no salió, a los 30 s sí. De ahí los 5 s.
- **Con la retención, desde cero:** a las 19:45:01 y a las 20:00:02, las 4 comprobaciones en verde (1 min 28 s y 1 min 29 s). El primer aviso salió en pantalla y se apretó al primer intento, sin volver a mostrarlo, y el programa dijo "acceso directo creado al arrancar: Electron.lnk".
- **La prueba llegaba tarde** (20:01:30, con el acceso directo ya creado): 3 fallas que no eran del programa. El aviso salió enseguida; el script que aprieta tardó 4,5 s en arrancar, lo encontró y, después de su pausa de 1,5 s, el aviso ya se había ido (dura unos 5 s en pantalla). En la 0.10.3 pasaba por poco: el clic llegaba a los 3,9 s. Ahora el que aprieta arranca antes y avisa cuando ya está mirando la pantalla, y la cola se lanza recién entonces. Desde cero no hace falta: la cola sale ya, que es lo que se prueba, y el aviso retenido le da tiempo.
- **Con la prueba así:** desde cero a las 20:06:37 (4 de 4, 1 min 50 s) y con el acceso directo ya creado a las 20:08:27 (4 de 4, 1 min 22 s; "el acceso directo ya estaba: Electron.lnk").

**2. Cancelar y Reintentar en medio de una bajada.** El intento viejo dejaba de escribir, pero seguía con su ventana abierta hasta terminar el paso en el que estaba.

- **Ahora** (`cortarIntento`): al cancelar o reintentar, el intento en curso se corta en el acto. Se cierra su ventana, se corta lo que esté armando el armador (que se vuelve a crear para el que sigue) y se borra lo que alcanzó a escribir, antes de que salga el intento nuevo. Un pedido a una ventana que se cierra falla enseguida, en vez de esperar su tiempo máximo. Si lo escrito eran imágenes sueltas, también se saca la carpeta del capítulo que quedó vacía (`borrarEscritos`).
- **Comprobación** (`npm run prueba`, sección "Cancelar y reintentar en medio de una bajada"; el sitio de prueba retiene la página o las imágenes a pedido): cancelar y reintentar mientras la página tarda en abrir, mientras el armador baja las imágenes y mientras escribe (con medio segundo de demora por archivo). En los tres casos la ventana del intento viejo se cerró en menos de 2 s, el intento nuevo salió y quedó un solo archivo entero, sin "(1)". Con imágenes sueltas había 2 o más escritas antes del corte, ninguna en el momento en que sale el intento nuevo, y al final las 6. Cancelar solo, sin reintentar, con las imágenes a medio escribir, no deja nada del capítulo: ni su carpeta.
- **Una carrera que apareció en el camino** (corrida de las 20:18, con la máquina cargada por otros programas): un archivo que estaba a medio escribir en el instante del corte se borraba unos milisegundos después, y la prueba, que miraba la carpeta apenas se cerraba la ventana, encontró 1 archivo. Ahora el intento viejo no devuelve el control hasta que esa escritura terminó y se borró (`enCurso` en `armar`), y la prueba mira la carpeta cuando sale el intento nuevo, que es lo que importa.
- En la consola queda una línea "Error occurred in handler for 'armador:guardar': El trabajo se cortó" cuando el corte agarra una escritura en curso: la escribe Electron, y es lo esperado.

**3. El proxy y la caché.** Hasta la 0.10.3, a través del proxy el armador tomaba de la caché las imágenes que la página ya había bajado: esos pedidos no llegaban al proxy, y en un sitio real el corte del armador no se podía provocar.

- **Ahora:** con el proxy en uso, el programa limpia la caché de la sesión al empezar a usarlo y manda `Cache-Control: no-cache` y `Pragma: no-cache` a todo lo de ese sitio. Sin el proxy no cambia nada: las imágenes se pueden cachear como siempre.
- **Comprobación automática** (`npm run prueba`, delante del sitio de prueba, que para esto deja cachear sus imágenes una hora): con el proxy, el armador vuelve a pedir por el proxy las 6 imágenes que la página ya bajó, con `no-cache`. Un 503 en cada pedido del armador por la 3.ª imagen (la página la había bajado bien) deja el capítulo "incompleto", con el motivo y sin ningún archivo, y al reintentar baja entero. Sin el proxy, cada imagen se pidió una sola vez (el armador la tomó de la caché) y nada salió con `no-cache`.
- **Contra one-piece-fans2.com, con `node programa/tests/proxy-real.js`** (nuevo: arranca el proxy con la regla que se le pase, abre el programa de verdad con `MR_PROXY` y una carpeta de datos aparte, baja el capítulo, toca Reintentar si hace falta y muestra cada pedido que pasó por el proxy; no deja archivos):

| Corrida del 25-11-2026 | Qué contestó el proxy | Qué hizo el programa |
|---|---|---|
| 19:56:06 a 19:57:26 · capítulo 1104 · `--codigo 503 --solo imagenes --desde 3 --veces 2` | 503 a los pedidos de imagen 3.º y 4.º: `00.png` y `01.png`, las dos primeras páginas, que pidió la página (el 1.º y el 2.º fueron `luffy.png` y `banner.gif`) | "incompleto (no guardé nada, para no dejarlo a medias · el sitio pidió esperar (HTTP 503))", **ningún archivo**. El reintento salió a las 19:57:15,7, un minuto después (el freno sin `Retry-After`): "listo (13 páginas (2 descartadas como publicidad))", **un solo PDF** de 13,3 MB. En ese reintento, después de las 13 imágenes de la página (pedidos 38 a 50), el armador volvió a pedir las 13 por el proxy (51 a 63): ya no salen de la caché |
| 19:57:59 a 19:59:36 · capítulo 1105 · `--codigo 503 --ruta '/mangafiles/es/todos/1105/03\.png' --desde 2 --veces 6` | La página bajó `03.png` bien (pedido 15). Los 6 pedidos siguientes de esa imagen, todos del armador (19:58:09,5 · 11,5 · 15,5 · 23,6 · 24,3 · 25,8), 503 | **El armador cortó en un sitio real**, que era lo que no se podía: "incompleto (… HTTP 503)", ningún archivo. El reintento salió a las 19:59:25,9 (un minuto) y bajó las 10 páginas en un solo PDF de 12,7 MB |

  La regla de la segunda corrida sale de cómo reintenta el armador (6 pedidos por página: `FETCH_RETRIES` y `WAIT_RETRIES` de `offscreen.js`): con `--veces 2` un reintento la salva y el capítulo sale entero.

**4. El 429 sin cuerpo: el arreglo es preventivo.** La 0.10.3 agregó un camino para un 429 o un 503 sin cuerpo que llegara como una carga fallida. El 25-11-2026, a las 07:43 y otra vez a las 19:54:59, un Electron 45.4.1 aparte navegó a un 429 sin cuerpo, a uno con `Content-Length: 0` y a un 503 sin cuerpo, cada uno en un proceso nuevo: los tres llegaron como una navegación con su código (`did-navigate 429`, `did-navigate 503`) y `loadURL` resolvió, sin ninguna carga fallida. En esta versión de Electron ese camino no ocurre. Queda en el código, marcado como preventivo, por si otra versión de Chromium vuelve a dar el error así. La comprobación de `npm run prueba` decía que Chromium mostraba su página de error; ahora comprueba por dónde se supo de verdad: "se supo por: navegación".

**5. `MR_PROXY` con el programa ya abierto.** Lo decía solo la consola.

- **Ahora**, la ventana que ya estaba abierta lo dice ("Se abrió el programa con el proxy de prueba (…), pero esta ventana ya estaba abierta sin él: lo que bajes desde acá no pasa por ese proxy"), con el botón **Cerrar y abrir de nuevo con el proxy**.
- **Comprobación:** `npm run proxy-abierto`, con dos programas de verdad, una carpeta de datos aparte (`MR_DATOS`) y la ventana leída y tocada por el protocolo de depuración (`tests/ventana.js`). El 25-11-2026 a las 19:37:29 y a las 19:55:09, 4 de 4 en 10 s: sin la variable no hay aviso; el segundo programa, con `MR_PROXY`, se cierra y lo dice en la consola; la ventana abierta lo dice, con el botón; al tocarlo, el programa se cierra, se vuelve a abrir y el nuevo pasa por el proxy.

**6. Los botones del aviso en el programa instalado.** No se había probado: el instalado usa el acceso directo que deja el instalador.

- **Lo que se hizo** (25-11-2026): `npm run instalador` (20:10, 43 s; `dist/Manga-Reader-Instalador-0.10.4.exe`, 116 MB), `--humo` sobre el empaquetado ("HUMO OK"), y con Windows sin nada del programa (ni instalado, ni accesos directos, ni claves), instalación en silencio para el usuario actual (`/S`, 20:11:09). Quedó en `%LOCALAPPDATA%\Programs\Manga Reader\`, con `Manga Reader.lnk` en el menú Inicio (con el identificador del programa) y en el escritorio.
- **La corrida:** la misma prueba de `npm run avisos`, sobre el instalado: `"%LOCALAPPDATA%\Programs\Manga Reader\Manga Reader.exe" --prueba --avisos --pruebas=<repositorio>\programa\tests` (`--pruebas=` es nuevo: el instalado no trae `tests/`). **A las 20:11:41 y a las 20:13:24, 4 de 4 las dos veces** (1 min 22 s y 1 min 24 s). El programa dijo "instalado" y "el acceso directo ya estaba: Manga Reader.lnk". El primer aviso después de instalar salió en pantalla y se apretó al primer intento. "Reintentar 1 que falló": clic a los 3,9 s y a los 4,0 s del 503, y el reintento a los 60,0 s y a los 60,1 s. "Limpiar terminados" dejó la lista vacía, y "Abrir carpeta" abrió el Explorador en la carpeta de descargas.
- **Otra vez, con el instalador del código final** (rearmado a las 20:39, después de los últimos cambios; desinstalar, limpiar e instalar de nuevo): a las 20:41:06, 4 de 4 (1 min 24 s), con el primer aviso después de instalar en pantalla. Son dos instalaciones limpias, y en las dos salió.
- **Lo que deja Electron:** no crea otro acceso directo. Al primer aviso le agrega el CLSID de los botones al del instalador y lo registra apuntando al ejecutable instalado.
- **Al terminar** (20:15:12 y 20:42:40) se desinstaló (`Uninstall Manga Reader.exe /currentuser /S`) y se borraron las claves que quedaban: la máquina quedó como estaba, y los datos del programa (`%APPDATA%\manga-reader-programa`) no se tocaron. El instalador sigue en `programa/dist/`.
- **A mano, con el programa instalado:**
  1. En `programa/`, `npm run instalador`, y correr `dist/Manga-Reader-Instalador-<versión>.exe`. No está firmado: "Más información → Ejecutar de todas formas".
  2. Abrir **Manga Reader** desde el menú Inicio y dejar otra ventana adelante: el aviso sale solo si el programa no tiene el foco.
  3. Bajar dos capítulos, uno de ellos de una dirección que no exista. Al terminar tiene que salir en pantalla el aviso "Manga Reader: terminó la cola", con "1 guardado · 1 con problemas" y tres botones. Es el primero después de instalar: si no aparece y está en el centro de notificaciones (Win + N), es una falla.
  4. Tocar **Reintentar 1 que falló**: el capítulo vuelve a la cola (si el sitio había pedido esperar, el renglón dice "sigo en N s").
  5. En el aviso del final de ese reintento, **Limpiar terminados**: la cola queda vacía.
  6. Bajar otro capítulo y, en su aviso, **Abrir carpeta**: se abre el Explorador en la carpeta de descargas.
  7. Para repetirlo desde cero: desinstalar, correr en `programa/` `powershell -ExecutionPolicy Bypass -File tests/limpiar-avisos.ps1 -Ejecutable "%LOCALAPPDATA%\Programs\Manga Reader\Manga Reader.exe"` (así desde el símbolo del sistema; desde PowerShell va `$env:LOCALAPPDATA` en lugar de `%LOCALAPPDATA%`), e instalar de nuevo.

**Lo que sigue abierto: un 429 o un 503 que mande un sitio por su cuenta.** El 25-11-2026, en las dos corridas contra one-piece-fans2.com (132 pedidos entre las dos), el sitio contestó 200 a todo lo que le llegó: los ocho 503 los puso el proxy. El proxy inyecta, no observa. Dice qué hacen el programa y la extensión con esas respuestas, no qué manda un sitio cuando de verdad se satura.

### Programa 0.11.0: la galería del sitio

Lo que hace, sus topes, lo que no recorre y cómo se probó (las comprobaciones automáticas y las corridas contra sitios de verdad, con fecha y hora) está todo junto en la [sección 16](#16-la-galería-del-sitio-en-el-programa-0110).

### Programa 0.11.2: el instalador, instalado, y lo que se corrió ahí (26-11-2026)

Los siete puntos de la 0.11.2, con sus resultados, están en la [sección 16.12](#1612-la-0112-cerrar-lo-que-quedó-de-la-galería-26-11-2026). Acá, la instalación y los pasos para repetirla a mano. Horas de Argentina, Windows 11 (10.0.26200).

**Si el instalador se puede instalar en esta máquina** se comprobó antes de tocar nada, a las 09:01, con el de la 0.11.1 que ya estaba armado: instaló en silencio (`/S`) en 9 s, el arranque de humo del instalado dio "HUMO OK", y se desinstaló (09:02). Se puede.

**La 0.11.2, en limpio:**

| Hora | Qué | Resultado |
|---|---|---|
| 10:27:06 | `npm run instalador` | `dist/Manga-Reader-Instalador-0.11.2.exe`, 116 MB, en 39 s |
| 10:28:04 | Estado antes de instalar | Nada del programa: ni carpeta, ni clave de desinstalación, ni accesos directos, ni claves de avisos (`tests/limpiar-avisos.ps1 -Mirar`: "estado limpio") |
| 10:28:04 a 10:28:11 | Instalación en silencio (`/S`), para el usuario actual | En `%LOCALAPPDATA%\Programs\Manga Reader\`, versión 0.11.2, con `Manga Reader.lnk` en el menú Inicio y en el escritorio |
| 10:28:22 | `"Manga Reader.exe" --humo` | "HUMO OK · interfaz: object · 57 botones · armador: function" (un botón más que antes: el chip de lo escrito a mano) |
| 10:28:23 a 10:33:24 | La sección de la galería, sola: `node tests/seccion.js --ejecutable="…\Manga Reader.exe"` | **53 de 53** (las 52 de la sección y "sin errores en la consola"), en 5 min 1 s |
| 10:43:16 a 10:44:40 | Los botones del aviso, apretados de verdad (lo de `npm run avisos`, sobre el instalado): `"…\Manga Reader.exe" --prueba --avisos --pruebas=<repositorio>\programa\tests` | **4 de 4**, en 1 min 24 s. El primer aviso después de instalar salió en pantalla y se apretó al primer intento; "Reintentar 1 que falló" (clic a los 3,9 s del 503, reintento a los 60,1 s); "Limpiar terminados"; "Abrir carpeta" |
| 10:44:53 | La galería con 33.000 títulos: `EJECUTABLE="…\Manga Reader.exe" node tests/galeria-grande.js` | Diez marcas de a una: 1 escritura (10,8 MB). "Mostrar 600 más" con 6.000 a la vista: 46 ms, y las 6.000 que estaban son los mismos nodos. Una casilla con 6.600 a la vista: 19 ms. Cerrar enseguida después de marcar otras diez: salió a los 159 ms, y están las veinte |
| 10:45:15 a 11:09:02 | La corrida de 300 páginas: `EJECUTABLE="…\Manga Reader.exe" node tests/galeria-larga.js` | **7 de 7.** Completa, 3.600 títulos sin repetir ni perder, 23 min 38 s (12,7 páginas por minuto), la ventana de 28,6 a 53,1 MB (1,86 veces). Detalle en 16.12, punto 7 |
| 15:16:29 a 15:16:55 | Desinstalar (`Uninstall Manga Reader.exe /currentuser /S`) y `tests/limpiar-avisos.ps1 -Ejecutable "…\Manga Reader.exe"` | Se fueron la carpeta, la clave de desinstalación y los dos accesos directos. La limpieza borró lo que habían dejado los avisos (la clave CLSID de los botones y el ajuste de avisos del programa). Después, `-Mirar`: "estado limpio", como antes de instalar. Los datos del programa (`%APPDATA%\manga-reader-programa`) no se tocaron |

**Lo instalado es lo commiteado.** Todo lo de esta tabla se corrió antes de los commits: el paquete se armó a las 10:27 y el código quedó en `72ffc15` a las 15:22. Se comparó a las 15:52, antes de la suite de abajo, y otra vez a las 16:05:25, después: las dos veces dio lo mismo. Los 20 archivos de `dist/win-unpacked/resources/app.asar` se leyeron con `@electron/asar` 3.4.1 (el de `node_modules`) y se compararon con el commit por el SHA-256 de sus bytes (`git cat-file blob 72ffc15:programa/<archivo>`):

- **`src/`:** los 13 archivos del commit están en el paquete, y ningún otro. Doce son iguales byte a byte, entre ellos `src/galeria.js`, `src/main.js`, `src/ui/ui.js`, `src/ui/index.html` y `src/ui/ui.css`. El otro, `src/pagina/explorar.js` (que la 0.11.2 no tocó), difiere solo en los finales de línea: el repositorio lo guarda con LF (42.197 bytes), la copia de trabajo lo tiene con CRLF (`core.autocrlf=true`, 665 líneas: 42.862 bytes) y el paquete sale de la copia de trabajo. Contra la copia de trabajo, que es lo que da sacar `72ffc15` en esta máquina, los 13 son iguales byte a byte, y `git diff 72ffc15 -- programa/src` está vacío.
- **`package.json`:** el nombre, la versión (0.11.2), `main`, la descripción y el autor son iguales. electron-builder le saca `scripts`, `devDependencies` y `build`.
- **`generado/`:** no está en git. Lo arma `scripts/generar.js` a partir de la extensión, que no cambia desde el 25-11-2026 a las 07:42 (`1674036`). Los 6 archivos son iguales byte a byte a los que se generaron hoy a las 15:52.
- **El instalador** (`Manga-Reader-Instalador-0.11.2.exe`, 10:27:40) salió de esa misma armada del paquete (10:27:16).

No hizo falta rearmar ni volver a instalar: la tabla de arriba vale para `72ffc15`. Y `npm run prueba` sobre lo commiteado (`304ebbc`, que cambia solo la documentación de `72ffc15`, con la copia de trabajo sin cambios antes y después): **306 de 306, de 15:52:56 a 16:05:14 (12 min 18 s).**

**Las dos corridas de avisos que fallaron antes, y por qué** (10:33:35 y 10:36:43): la primera dio 2 de 4 y la segunda 0 de 4. No era el programa ni el instalador: **la pantalla estaba apagada**. Nadie tocaba la máquina desde las 09:07, y con la pantalla apagada Windows no muestra los avisos: los manda derecho al centro de notificaciones. La prueba los encontraba ahí, sin lugar en la pantalla (el botón con el rectángulo vacío), y fallaba con un error sin sentido ("No se puede convertir el valor NaN"). A las 10:41 se leyó el estado de la pantalla (apagada), a las 10:42 se la prendió moviendo el puntero un píxel y devolviéndolo, y la corrida de las 10:43 dio 4 de 4. La prueba quedó corregida en dos cosas:

- **`clic-aviso.ps1`:** un aviso que está pero sin lugar en la pantalla cuenta como que no apareció, y lo dice ("NO APARECIÓ EN PANTALLA: … pasa con la pantalla apagada o con No molestar"). `avisos.js` lo pasa tal cual.
- **`avisos.js`:** antes de esperar el aviso siguiente, espera a que el anterior se haya ido de la pantalla (`sinAvisoEnPantalla`; en la corrida buena tardó 1,8 y 1,6 s). El anterior tiene los mismos botones, y si el que aprieta arranca antes lo encuentra a él.

Con estos dos cambios, la prueba de avisos se corrió solo contra el instalado (10:43, 4 de 4). **`npm run avisos` contra el programa de desarrollo no se volvió a correr:** queda abierto ("No probado", más abajo). (Se corrió el 05-12-2026, con la 0.11.3: 4 de 4, en "Programa 0.11.3", abajo.)

**A mano, con el programa instalado** (los avisos tienen sus propios pasos en "Programa 0.10.4", más arriba; estos son los de la galería):

1. En `programa/`, `npm run instalador`, y correr `dist/Manga-Reader-Instalador-0.11.2.exe`. No está firmado: "Más información → Ejecutar de todas formas".
2. Abrir **Manga Reader** desde el menú Inicio, pegar la dirección de un sitio con listado y tocar **Ver todo el sitio**. Esperar a que termine (o cancelar con algunas páginas leídas).
3. **Las marcas se guardan juntas.** Abrir `%APPDATA%\manga-reader-programa` en el Explorador, con la columna "Fecha de modificación" a la vista. Marcar diez series seguidas con la casilla de sus tapas: `galerias.json` tiene que cambiar de hora una sola vez, un segundo y medio después de la última marca (F5 para refrescar la carpeta).
4. **Al cerrar no se pierde nada.** Marcar una serie más y cerrar el programa en el acto. Abrirlo de nuevo y tocar **Ver todo el sitio** con la misma dirección: la serie sigue marcada.
5. **"Mostrar 600 más"** (si la galería tiene más de 600 títulos): las tarjetas nuevas aparecen al final y la lista no salta ni parpadea.
6. **El título que tocás manda.** Escribir un nombre cualquiera en "Serie" y tocar una tapa: en "Serie" queda el nombre de ese título y, debajo, el chip "escrito: …" con lo que habías escrito. Tocar el chip: vuelve lo escrito y el chip se va. Volver a la galería y tocar otra tapa: otra vez el nombre del título, y el chip de nuevo.
7. **Desde la exploración por nivel no cambia.** Con un nombre escrito a mano, analizar el listado con **Analizar** y entrar a un título desde la lista: "Serie" queda como estaba, sin chip.
8. **Lo mismo, automático, sobre el instalado** (desde `programa/`, en Git Bash; en el símbolo del sistema la variable se pone antes con `set EJECUTABLE=…`):
   - `node tests/seccion.js --ejecutable="%LOCALAPPDATA%\Programs\Manga Reader\Manga Reader.exe"` (la sección de la galería: 5 min).
   - `"%LOCALAPPDATA%\Programs\Manga Reader\Manga Reader.exe" --prueba --avisos --pruebas=<repositorio>\programa\tests` (los botones del aviso: muestra avisos en la pantalla y abre y cierra una ventana del Explorador; la pantalla tiene que estar prendida y sin "No molestar").
   - `EJECUTABLE="…\Manga Reader.exe" node tests/galeria-grande.js` y `EJECUTABLE="…\Manga Reader.exe" node tests/galeria-larga.js` (la galería grande, 2 min, y la corrida de 300 páginas, 24 min).
9. **Para dejar la máquina como estaba:** `"%LOCALAPPDATA%\Programs\Manga Reader\Uninstall Manga Reader.exe" /currentuser /S` y, en `programa/`, `powershell -ExecutionPolicy Bypass -File tests/limpiar-avisos.ps1 -Ejecutable "%LOCALAPPDATA%\Programs\Manga Reader\Manga Reader.exe"`. Los datos (`%APPDATA%\manga-reader-programa`) no se borran.

### Programa 0.11.3: el instalador, sobre lo commiteado, dos veces (05-12-2026)

Lo de la 0.11.3 (la galería se guarda al suspenderse la máquina y al apagarse Windows) está en la [sección 16.13](#1613-la-0113-la-galería-se-guarda-al-suspenderse-la-máquina-y-al-apagarse-windows-05-12-2026). Acá, la instalación. Esta vez todo se corrió después del commit: el código quedó en `69f9658` a las 08:38, y la copia de trabajo no tenía cambios. Horas de Argentina, Windows 11 (10.0.26200).

**Primera vuelta, desde el repositorio:**

| Hora | Qué | Resultado |
|---|---|---|
| 09:05:27 a 09:06:50 | Antes de instalar, `npm run avisos:limpio` contra el programa de desarrollo (lo que la 0.11.2 había dejado abierto) | **4 de 4**. La limpieza del principio borró lo que había dejado un `npm start` del 26-11 (`Electron.lnk` en el menú Inicio y una clave CLSID); el primer aviso salió en pantalla y se apretó al primer intento. Después, `npm run avisos:limpiar` y `-Mirar`: "estado limpio" |
| 09:07:25 | `npm run instalador`, desde `69f9658` sin cambios | `dist/Manga-Reader-Instalador-0.11.3.exe`, 116 MB, en 46 s. Después, la copia de trabajo seguía sin cambios |
| 09:08:11 a 09:08:18 | Instalación en silencio (`/S`), para el usuario actual, sin nada del programa instalado antes (ni carpeta ni clave de desinstalación) | En `%LOCALAPPDATA%\Programs\Manga Reader\`, "Manga Reader 0.11.3", con `Manga Reader.lnk` en el menú Inicio y en el escritorio |
| 09:08:18 | `"Manga Reader.exe" --humo` | "HUMO OK · interfaz: object · 57 botones · armador: function" |
| 09:08:19 a 09:13:20 | La sección de la galería, sola: `node tests/seccion.js --ejecutable="…\Manga Reader.exe"` | **53 de 53**, en 5 min 1 s |
| 09:13:20 a 09:14:23 | La suspensión: `EJECUTABLE="…\Manga Reader.exe" node tests/suspender.js` | **7 de 7** |
| 09:14:23 a 09:14:36 | La galería con 33.000 títulos: `EJECUTABLE=… node tests/galeria-grande.js` | **14 de 14**. "Mostrar 600 más" con 6.000 a la vista: 41 ms. Cerrar enseguida después de marcar otras diez: salió a los 162 ms, con las veinte |
| 09:15:06 a 09:16:27 | Los botones del aviso, apretados de verdad (`--prueba --avisos --pruebas=…`) | **4 de 4**, el primero al primer intento |
| 09:16:33 a 09:40:14 | La corrida de 300 páginas: `EJECUTABLE=… node tests/galeria-larga.js` | **7 de 7.** Completa, 3.600 títulos sin repetir ni perder, cada página pedida una vez, 23 min 31 s (12,8 páginas por minuto). La ventana, de 28,5 a 51,8 MB (1,82 veces); contra la misma galería recién abierta, 0,95 veces el proceso y 1,07 el JavaScript |
| 09:40:33 a 09:40:46 | Desinstalar (`/currentuser /S`) y `tests/limpiar-avisos.ps1 -Ejecutable "<el instalado>\|<el de desarrollo>"` | Se fueron la carpeta, la clave de desinstalación y los dos accesos directos (la clave y los accesos directos, unos segundos después de la carpeta: el desinstalador sigue un rato). La limpieza borró la clave CLSID de los botones y el ajuste de avisos del programa. `-Mirar`: "estado limpio". Los datos del programa no se tocaron |

**Lo instalado es lo commiteado** (09:16:44, con el mismo método que en la 0.11.2: `@electron/asar` y el SHA-256 de cada archivo contra `git cat-file blob 69f9658:programa/<archivo>`): de los 13 archivos de `src/`, 12 son iguales byte a byte, entre ellos `src/galeria.js` (28.545 bytes) y `src/main.js` (85.059), y `src/pagina/explorar.js` difiere solo en los finales de línea; contra la copia de trabajo, 13 de 13, y `git diff 69f9658 -- programa/src` está vacío. `package.json`, igual en lo que lleva (versión 0.11.3). `generado/`, 6 de 6 iguales a lo que generó el instalador al armarse (09:07:26).

**Segunda vuelta, desde un clon nuevo de GitHub** (sacado a las 09:41, después de subir `69f9658`; las dependencias, con `npm ci`, y Electron con su `install.js`; el instalador, armado en el clon):

| Hora | Qué | Resultado |
|---|---|---|
| 10:22:48 | `npm run instalador`, en el clon sin cambios | 116 MB, en 35 s |
| 10:23:23 a 10:23:32 | Instalación en silencio (`/S`), sin nada instalado antes | "Manga Reader 0.11.3" |
| 10:23:32 | `--humo` | "HUMO OK · interfaz: object · 57 botones · armador: function" |
| 10:23:32 a 10:28:33 | `node tests/seccion.js --ejecutable=…` | **53 de 53**, en 5 min 1 s |
| 10:28:33 a 10:29:36 | `EJECUTABLE=… node tests/suspender.js` | **7 de 7** |
| 10:29:36 a 10:29:49 | `EJECUTABLE=… node tests/galeria-grande.js` | **14 de 14**. "Mostrar 600 más" con 6.000 a la vista: 39 ms. Cerrar enseguida después de marcar: salió a los 194 ms, con las veinte |
| 10:30:05 a 10:31:25 | Los botones del aviso, apretados de verdad | **4 de 4** (la pantalla, prendida de verdad a las 10:25: ver 16.13) |
| 10:32:21 a 10:32:34 | Desinstalar y limpiar (el instalado, el de desarrollo del repositorio y el del clon) | Carpeta, clave de desinstalación y accesos directos: ninguno. `-Mirar`: "estado limpio". Los datos del programa, intactos |

**El paquete del clon contra el de la primera vuelta** (10:31:40, archivo por archivo): con los finales de línea normalizados, los 20 son iguales; byte a byte, 2. La diferencia son los CRLF: el clon sacó todo de git con CRLF (`core.autocrlf=true`: 8.094 en el paquete), y en la copia de trabajo del repositorio casi todos los archivos tienen LF (1.330), porque los escribieron las herramientas de edición y git no los volvió a sacar. Las dos formas pasaron las mismas pruebas.

### Programa 0.11.4: instalado en otra carpeta, sobre lo commiteado, dos veces (05-12-2026)

Lo de la 0.11.4 (un pedido que llega con la ventana cerrada, cortar mientras busca las páginas y el desplegable que dice "Cargando…") está en la [sección 16.14](#1614-la-0114-un-pedido-que-llega-tarde-cortar-mientras-busca-las-páginas-y-el-desplegable-que-dice-cargando-05-12-2026). Acá, la instalación. **Esta vez en otra carpeta**, lo que la 0.10.4 había dejado sin probar: en silencio, con `/currentuser /S /D=<carpeta>`. NSIS toma `/D=` como lo último del renglón y sin comillas, y esta terminal envuelve entre comillas lo que tiene espacios: por eso una carpeta sin espacios (`…\scratchpad\inst\MangaReaderOtra`, en la carpeta temporal de la sesión). **Para todos los usuarios, no:** pide permisos de administrador, con la confirmación de Windows, y esta terminal no los tiene (`net session` lo dice) ni puede aceptar esa confirmación.

**Primera vuelta, desde el repositorio** (el código en `1380cca`; la copia de trabajo, sin cambios fuera de los `.md`; nada del programa instalado antes):

| Hora | Qué | Resultado |
|---|---|---|
| 17:40:20 a 17:40:54 | `npm run instalador` | `dist/Manga-Reader-Instalador-0.11.4.exe`, 116 MB, en 34 s. Después, la copia de trabajo seguía igual |
| 17:40:54 | El paquete contra el commit (`@electron/asar` y el SHA-256 de cada archivo contra `git cat-file blob 1380cca:programa/<archivo>`) | De los 13 archivos de `src/`, 12 iguales byte a byte (`src/main.js`, 85.192 bytes, entre ellos) y `src/pagina/explorar.js` igual salvo los finales de línea; los 6 de `generado/`, iguales a lo que genera la extensión 2.11.5 |
| 17:40:55 a 17:41:07 | Instalación en silencio en otra carpeta: `/currentuser /S /D=…\scratchpad\inst\MangaReaderOtra` | Código 0. El programa en esa carpeta, con `Manga Reader.lnk` en el menú Inicio y en el escritorio, y la clave de desinstalación "Manga Reader 0.11.4" (versión 0.11.4) con el desinstalador de esa carpeta. En `%LOCALAPPDATA%\Programs` no se instaló nada |
| 17:41:07 | `"Manga Reader.exe" --humo` | "HUMO OK · interfaz: object · 57 botones · armador: function · núcleo: manga-reader-ext(ver 05-12-2026)" |
| 17:41:08 a 17:46:09 | `node tests/seccion.js --ejecutable="…\Manga Reader.exe"` (la galería) | **54 de 54**, en 5 min 1 s: las 52 de la sección, "sin errores en la consola" y, desde la 0.11.4, el pedido que llega con la ventana ya cerrada (`seccion.js` corre también el final de `prueba.js`) |
| 17:46:09 a 17:47:07 | `seccion.js cortar` y `seccion.js capitulos`, contra el instalado | **7 de 7** (34 s) y **15 de 15** (24 s): cortar mientras busca las páginas y el desplegable "Cargando…", también instalados |
| 17:47:07 a 17:48:10 | `EJECUTABLE=… node tests/suspender.js` | **7 de 7** |
| 17:48:10 a 17:48:24 | `EJECUTABLE=… node tests/galeria-grande.js` | **14 de 14**. "Mostrar 600 más" con 6.000 a la vista: 40 ms. Cerrar enseguida después de marcar otras diez: salió a los 161 ms, con las veinte |
| 17:48:25 a 17:49:45 | Los botones del aviso, apretados de verdad (`--prueba --avisos --pruebas=…`; antes, `prender-pantalla.ps1`) | **4 de 4**, el primero al primer intento |
| 17:49:46 | El paquete instalado contra el de `dist` | Los 20 archivos, iguales byte a byte |
| 17:49:46 a 18:07:26 | `EJECUTABLE=… node tests/galeria-larga.js` | **Cortada desde afuera**, no por el programa: iba por la página 186 de 300 (12,7 páginas por minuto, la ventana estable en 47 MB) cuando a las 18:04:24 se cortó la sesión de la terminal que la había lanzado, y en ese mismo segundo el recorrido dejó de avanzar; la prueba lo vio a los 180 s ("el recorrido no avanza"). Se repitió con el mismo instalador: ver abajo |
| 18:07:26 a 18:07:43 | Desinstalar (`"…\MangaReaderOtra\Uninstall Manga Reader.exe" /currentuser /S`) y `tests/limpiar-avisos.ps1 -Ejecutable "<el instalado>\|<el de desarrollo>"` | Se fueron la carpeta, la clave y los dos accesos directos. La limpieza borró la clave CLSID de los botones y el ajuste de avisos del programa; `-Mirar`: "estado limpio" |
| 20:40:39 a 20:40:52 | La galería larga, otra vez: el mismo instalador (SHA-256 `30632b70b37f53f1…`), en la misma carpeta, desde cero | Código 0, "Manga Reader 0.11.4"; `--humo` OK; el paquete instalado, igual byte a byte al de `dist` |
| 20:40:52 a 21:04:32 | `EJECUTABLE=… node tests/galeria-larga.js` | **7 de 7.** Completa, 3.600 títulos sin repetir ni perder, cada página pedida una vez, 23 min 30 s (12,8 páginas por minuto). La ventana, de 32,3 a 54,4 MB (1,69 veces); contra la misma galería recién abierta, 0,98 veces el proceso y 1,07 el JavaScript |
| 21:04:32 a 21:04:51 | Desinstalar y limpiar otra vez | Carpeta y clave: ninguna. La limpieza no encontró nada que borrar; `-Mirar`: "estado limpio" |

**Segunda vuelta, desde un clon nuevo de GitHub** (sacado a las 17:50, después de subir `1380cca`, en `scratchpad\r3\m`; las dependencias, con `npm ci`, y Electron con su `install.js`; el instalador, armado en el clon; la carpeta de instalación, otra: `…\scratchpad\inst\MangaReaderOtra2`):

| Hora | Qué | Resultado |
|---|---|---|
| 21:33:43 a 21:34:23 | `npm run instalador`, en el clon sin cambios | 116 MB, en 40 s. El clon siguió sin cambios |
| 21:34:23 a 21:34:35 | Instalación en silencio en otra carpeta (`/currentuser /S /D=…`) y `--humo` | Código 0; "Manga Reader 0.11.4", con los dos accesos directos; "HUMO OK · interfaz: object · 57 botones · armador: function" |
| 21:34:35 a 21:41:50 | `seccion.js` (galería, cortar, capítulos), `suspender.js` y `galeria-grande.js`, contra el instalado | **54 de 54** (5 min 1 s), **7 de 7**, **15 de 15**, **7 de 7** y **14 de 14** ("Mostrar 600 más" con 6.000 a la vista: 40 ms; cerrar enseguida después de marcar: salió a los 173 ms, con las veinte) |
| 21:41:51 a 21:44:15 | Los botones del aviso, apretados de verdad | **1 de 4: los clics no le llegaron al instalado.** El primer aviso salió y se apretó, pero el reintento nunca salió, y "Limpiar terminados" y "Abrir carpeta" no hicieron nada en el programa. La prueba lo dijo al arrancar: "el acceso directo ya estaba: Electron.lnk". Lo había dejado a las 21:31:35 la prueba de avisos del programa de desarrollo del clon (`npm run avisos:limpio`), con el mismo identificador de avisos que el instalado y apuntando a su `electron.exe`; el procedimiento pide `npm run avisos:limpiar` después de esa prueba, y el encadenado de esta vuelta no lo tenía. Con dos accesos directos del mismo identificador, Windows mandó los clics al de desarrollo: a las 21:43:58, con el de "Abrir carpeta", abrió ese `electron.exe` sin programa (una ventana "Electron" vacía, que se cerró a mano). En la primera vuelta no pasó porque un paso de limpieza de las 17:39 había borrado ese acceso directo antes de instalar. Es una limitación real cuando conviven los dos programas: ver "No probado", "De la 0.10.4 (el programa)" |
| 21:44:15 | El paquete instalado contra el `dist` del clon | Los 20 archivos, iguales byte a byte |
| 21:44:15 a 22:07:54 | `EJECUTABLE=… node tests/galeria-larga.js` | **7 de 7.** Completa, 3.600 títulos sin repetir ni perder, cada página pedida una vez, 23 min 30 s (12,8 páginas por minuto). La ventana, de 29,5 a 51,6 MB (1,75 veces); contra la misma galería recién abierta, 0,94 veces el proceso y 1,07 el JavaScript |
| 22:07:54 a 22:08:13 | Desinstalar y limpiar (el instalado y el de desarrollo del clon) | Carpeta, clave y accesos directos del instalado: ninguno. La limpieza borró el `Electron.lnk` del de desarrollo, las dos claves CLSID y el ajuste de avisos; `-Mirar`: "estado limpio" |
| 22:08:25 a 22:10:15 | **Los botones del aviso, otra vez, con Windows limpio antes:** `limpiar-avisos.ps1 -Mirar` ("estado limpio"), el mismo instalador en la misma carpeta, `--humo`, `prender-pantalla.ps1` y la prueba | **4 de 4.** Esta vez, "el acceso directo ya estaba: Manga Reader.lnk" (el del instalador): el reintento salió al minuto del 503 y se guardó, "Limpiar terminados" vació la lista y "Abrir carpeta" abrió el Explorador. Después, desinstalado y limpio otra vez ("estado limpio") |

**El paquete del clon contra el de la primera vuelta** (22:08:12, archivo por archivo): con los finales de línea normalizados, los 20 son iguales; byte a byte, 2. La diferencia son los CRLF, como en la 0.11.3: el clon sacó todo de git con CRLF (`core.autocrlf=true`: 8.134 en el paquete) y la copia de trabajo del repositorio tiene casi todo en LF (1.350).

### Programa 0.12.0, fase 1: instalado en otra carpeta, sobre lo commiteado (07-12-2026)

Lo de la fase 1 (no perder trabajo) está en la [sección 16.16](#1616-la-0120-fase-1-no-perder-trabajo-07-12-2026), y el identificador de avisos aparte, en la [16.17](#1617-el-identificador-de-avisos-aparte-para-el-programa-de-desarrollo-07-12-2026). Acá, la instalación. El código, en `a95e816`; la carpeta de trabajo, sin cambios fuera de los `.md` (antes, durante y después); nada del programa instalado antes ni nada suyo en Windows ("estado limpio"). La carpeta de instalación, `…\scratchpad\inst\MangaReaderF1`, sin espacios por lo de NSIS (sección "Programa 0.11.4"). Todo, de un tirón, con un script que corre cada paso con su hora.

| Hora | Qué | Resultado |
|---|---|---|
| 08:49:05 | Estado antes | HEAD `a95e816`, nada sin commitear fuera de los `.md`; ni carpeta, ni clave, ni accesos directos; `limpiar-avisos.ps1 -Mirar`: "estado limpio"; los avisos de Windows, `Unrestricted` |
| 08:49:09 a 08:50:35 | Los avisos del de desarrollo (`npm run avisos`), sin limpiar después | **4 de 4**. Queda su `Electron.lnk` en el menú Inicio, como el 05-12 |
| 08:50:35 a 08:51:17 | `npm run instalador` | `dist/Manga-Reader-Instalador-0.12.0.exe`, 121.383.804 bytes (116 MB), SHA-256 `e6e0bd5b480586b3168ee22d33f17d4f9a1c917333c6e4cf43d0ea6563ad6989`. Después, la carpeta de trabajo seguía igual |
| 08:51:18 | El paquete contra el commit (`@electron/asar` y el SHA-256 de cada archivo contra `git cat-file blob a95e816:programa/<archivo>`) | 23 archivos: los 16 de `src/` (`src/main.js`, 131.432 bytes, entre ellos; los tres nuevos también) iguales byte a byte; los 6 de `generado/`, iguales a lo que `generar.js` acababa de sacar de la extensión 2.11.5; `package.json` con el mismo nombre, versión, `main` y descripción |
| 08:51:18 a 08:51:30 | Instalación en silencio en otra carpeta (`/currentuser /S /D=…`) | Código 0. La carpeta, la clave de desinstalación "Manga Reader 0.12.0", y `Manga Reader.lnk` en el menú Inicio y en el escritorio. En `%LOCALAPPDATA%\Programs` no se instaló nada |
| 08:51:30 | `"Manga Reader.exe" --humo` | "HUMO OK · interfaz: object · 64 botones · armador: function · núcleo: manga-reader-ext(ver 05-12-2026)". Con `--humo` (y con `--prueba`) no corre el barrido del crudo |
| 08:51:33 a 08:52:59 | Los avisos del instalado, con el `Electron.lnk` del de desarrollo puesto (`--prueba --avisos --pruebas=…`; antes, `prender-pantalla.ps1`) | **4 de 4** (el 05-12, en este mismo caso, 1 de 4) |
| 08:52:59 a 08:54:53 | `node tests/seccion.js trabajo --ejecutable=…` | **36 de 36**: la sección de no perder trabajo, "sin errores en la consola" y el pedido que llega con la ventana cerrada |
| 08:54:53 a 08:55:27 | `seccion.js cortar` | **7 de 7** |
| 08:55:27 a 09:00:29 | `seccion.js` (la galería) | **54 de 54** |
| 09:00:29 a 09:01:31 | `EJECUTABLE=… node tests/suspender.js` | **7 de 7** |
| 09:01:33 a 09:03:00 | Los avisos del de desarrollo, con el instalado puesto | **4 de 4** |
| 09:03:00 | El paquete instalado contra el de `dist` | Los 23 archivos, iguales byte a byte, y el `app.asar` entero igual |
| 09:03:00 a 09:03:16 | Desinstalar (`"…\MangaReaderF1\Uninstall Manga Reader.exe" /currentuser /S`) | Código 0. Se fueron la carpeta, la clave y los dos accesos directos |
| 09:03:16 a 09:03:19 | `tests/limpiar-avisos.ps1 -Ejecutable "<el instalado>\|<el de desarrollo>"` y `-Mirar` | Borró el `Electron.lnk`, las dos claves CLSID de los botones y el ajuste de avisos de los dos identificadores. "NADA DEL PROGRAMA: estado limpio" |
| 09:03:19 | Estado al final | HEAD `a95e816`, nada sin commitear fuera de los `.md` |

En la sección de cortar, el proceso principal vuelve a anotar dos veces "Error occurred in handler for 'armador:guardar': Error: El trabajo se cortó": es el armador del intento que se cortó a propósito, que todavía quería guardar. Pasa igual desde la 0.10.4 (las corridas de la fase 0 tienen las mismas dos), y la comprobación de esa sección ("sin errores en la consola") mira la consola de la interfaz, no la del proceso principal.

### Programa 0.12.0, fase 2: instalado en otra carpeta, sobre lo commiteado (08-12-2026)

Lo de la fase 2 está en la [sección 16.19](#1619-la-0120-fase-2-encontrar-las-páginas-08-12-2026). Acá, la suite y la instalación.

- **El código:** `fe4dc38` (el código de la fase en `f844a1e`; `caafd49` y `fe4dc38`, los arreglos que encontraron las corridas).
- **La carpeta de trabajo:** sin cambios fuera de la documentación, antes, durante y después.
- **Antes de empezar:** nada del programa instalado, ni nada suyo en Windows ("estado limpio").
- **La carpeta de instalación:** `…scratchpadinstMangaReaderF2`.

| Hora | Qué | Resultado |
|---|---|---|
| 16:24 a 16:41 | `npm run prueba` sobre `fe4dc38` | **432 de 432** (16 min 38 s) |
| 16:54:37 | Estado antes | ni carpeta, ni clave, ni accesos directos; `limpiar-avisos.ps1 -Mirar`: "estado limpio" |
| 16:54:40 a 16:55:18 | `npm run instalador` | `dist/Manga-Reader-Instalador-0.12.0.exe`, 121.399.023 bytes (116 MB), SHA-256 `7dd2517614b8a6aa56add0833da73b1c6935f846bd73eb6c35444f255b834e75` |
| 16:55:19 | El paquete contra el commit | los 16 de `src/` iguales byte a byte; `generado/`, 6 de 6 iguales a lo recién generado de la 2.11.6 |
| 16:55:19 a 16:55:30 | Instalación en silencio en otra carpeta (`/currentuser /S /D=…`) | código 0; la carpeta, la clave "Manga Reader 0.12.0" y los accesos directos |
| 16:55:30 | `--humo` | "HUMO OK · interfaz: object · 68 botones · armador: function · núcleo: manga-reader-ext(ver 08-12-2026)" |
| 16:55:31 a 16:56:45 | `seccion.js paginas` | **18 de 18** |
| 16:56:45 a 16:59:33 | `seccion.js trabajo` | **41 de 41** |
| 16:59:33 a 17:00:07 | `seccion.js cortar` | **7 de 7** (el proceso principal anota las dos de siempre: "El trabajo se cortó") |
| 17:00:07 a 17:05:10 | `seccion.js` (la galería) | **54 de 54** |
| 17:05:10 a 17:06:13 | `EJECUTABLE=… node tests/suspender.js` | **7 de 7** |
| 17:06:13 | El paquete instalado contra el de `dist` | 23 de 23 iguales byte a byte, y el `app.asar` entero igual |
| 17:06:13 a 17:06:28 | Desinstalar | código 0; se fueron la carpeta, la clave y los accesos directos |
| 17:06:28 a 17:06:30 | `limpiar-avisos.ps1` y `-Mirar` | no había nada para borrar; "NADA DEL PROGRAMA: estado limpio" |

### Programa 0.12.0, fase 1, segunda revisión: instalado en otra carpeta, sobre lo commiteado (07-12-2026)

Lo de la segunda revisión está en la [sección 16.18](#1618-la-segunda-revisión-de-la-fase-1-07-12-2026). Acá, la suite y la instalación.

- **El código:** `255d118`.
- **La carpeta de trabajo:** sin cambios fuera de los `.md`, antes, durante y después.
- **Antes de empezar:** nada del programa instalado, ni nada suyo en Windows ("estado limpio").
- **La carpeta de instalación:** `…\scratchpad\inst\MangaReaderR2`.
- **Sin los avisos,** porque la revisión no los tocó.

La instalación se corrió de un tirón, con el mismo script de la fase 1, que corre cada paso con su hora.

| Hora | Qué | Resultado |
|---|---|---|
| 13:44:03 a 13:59:19 | `npm run prueba` | **413 de 413** (15 min 16 s). HEAD `255d118` antes y después; antes, nada sin commitear; al terminar, solo los tres `.md` de esta documentación |
| 13:59:28 | Estado antes | HEAD `255d118`, nada sin commitear fuera de los `.md`; ni carpeta, ni clave, ni accesos directos; `limpiar-avisos.ps1 -Mirar`: "estado limpio" |
| 13:59:28 a 14:00:00 | `npm run instalador` | `dist/Manga-Reader-Instalador-0.12.0.exe`, 121.387.120 bytes (116 MB), SHA-256 `db456495783a07e804ae04917ea7244a92c3aeee0f21b1b582706f753d3f4840`. Después, la carpeta de trabajo seguía igual |
| 14:00:01 | El paquete contra el commit (`@electron/asar` y el SHA-256 de cada archivo contra `git cat-file blob 255d118:programa/<archivo>`) | 23 archivos:<br>• los 16 de `src/`, iguales byte a byte (entre ellos `src/main.js`, de 134.938 bytes);<br>• los 6 de `generado/`, iguales a lo que `generar.js` acababa de sacar de la extensión 2.11.5;<br>• `package.json`, con el mismo nombre, versión, `main` y descripción |
| 14:00:01 a 14:00:12 | Instalación en silencio en otra carpeta (`/currentuser /S /D=…`) | Código 0. La carpeta, la clave de desinstalación "Manga Reader 0.12.0", y `Manga Reader.lnk` en el menú Inicio y en el escritorio. En `%LOCALAPPDATA%\Programs` no se instaló nada |
| 14:00:12 | `"Manga Reader.exe" --humo` | "HUMO OK · interfaz: object · 64 botones · armador: function · núcleo: manga-reader-ext(ver 05-12-2026)" |
| 14:00:13 a 14:02:59 | `node tests/seccion.js trabajo --ejecutable=…` | **41 de 41**: la sección de no perder trabajo, con las cinco nuevas, "sin errores en la consola" y el pedido que llega con la ventana cerrada |
| 14:02:59 a 14:03:33 | `seccion.js cortar` | **7 de 7** |
| 14:03:33 a 14:08:34 | `seccion.js` (la galería) | **54 de 54** |
| 14:08:34 a 14:09:37 | `EJECUTABLE=… node tests/suspender.js` | **7 de 7** |
| 14:09:37 | El paquete instalado contra el de `dist` | Los 23 archivos, iguales byte a byte, y el `app.asar` entero igual |
| 14:09:37 a 14:09:53 | Desinstalar (`"…\MangaReaderR2\Uninstall Manga Reader.exe" /currentuser /S`) | Código 0. Se fueron la carpeta, la clave y los dos accesos directos |
| 14:09:53 a 14:09:54 | `tests/limpiar-avisos.ps1 -Ejecutable "<el instalado>\|<el de desarrollo>"` y `-Mirar` | No había nada para borrar. "NADA DEL PROGRAMA: estado limpio" |
| 14:09:54 | Estado al final | HEAD `255d118`, nada sin commitear fuera de los `.md` |

En cortar, el proceso principal vuelve a anotar las dos de siempre ("Error occurred in handler for 'armador:guardar': Error: El trabajo se cortó"; ver "Programa 0.12.0, fase 1", arriba).

### Programa 0.12.5: el catálogo del sitio, sobre lo commiteado (11-12-2026)

Lo del catálogo está al final de la [sección 16.19](#1619-la-0120-fase-2-encontrar-las-páginas-08-12-2026) (el bloque "El catálogo del sitio"), con la tabla de cada paso del cierre, sus horas y el rojo. Acá, los números.

- **`npm run prueba`:** 466 de 466 sobre `21ce129`, 19 min 17 s (eran 443, en 17 min 4 s). Lo nuevo:
  - la sección "El catálogo del sitio (0.12.5)", 15 comprobaciones; sola, `node tests/seccion.js catalogo` (15 de 15, 2 min 5 s);
  - 8 de `listar` en `tests/galeria.js`, en Node.
- **Los sitios de prueba del catálogo:** `tests/catalogos.js`, un servidor en 127.0.0.1 por caso (`tres`, `elegir`, `vacia`, `repite`, `cortado`, `capitulo`, `fallo`, `genero`), con 40 series de mentira, tarjetas con su título en un `<h3>` y su tapa, y la cuenta de los pedidos de cada página (`cuantas(ruta)`). `estado.roto` corta la página 3 del caso `cortado` con un 404.
- **En Node, la extensión:** 677, sin cambios (arriba).
- **En el navegador:** las ocho tandas de a una, 323 de 323 (`e2e.js` 174 · `iframes,cola,insignia` 28 · `ritmo,espera` 21 · `orden…menores` 52 · `fondos` 15 · `imagenes` 12 · `desplegable` 3 · `paginas` 18).
- **El rojo contra `b4f80f7`:** no pasa ninguna de las 23 nuevas: de las 15 de la sección, 11 fallan y 4 no llegan a correr; las 8 de Node fallan (el detalle, en la 16.19).

### Lote largo (`node tests/lote_largo.js`)

Una serie de prueba servida en esta máquina, con la cantidad de capítulos que se pida, para ver si el lote aguanta más de unos minutos. No es parte de `e2e.js` porque tarda.

El 22-11-2026, con la 2.8.4 y con ventana (pestañas en segundo plano como en el Chrome de todos los días): **70 capítulos de 8 páginas, 346 segundos, los 70 guardados**, todos con sus 8 páginas, ningún capítulo abierto dos veces y sin pestañas colgadas. O sea que el lote no tiene un tope propio de cantidad ni de tiempo. Si en un sitio se corta siempre después de una cantidad parecida de capítulos, es el sitio el que deja de entregar las páginas (por ejemplo, porque limita cuántas se piden seguidas): el resultado dice "Parado: … capítulos seguidos no tenían páginas" y los que faltan quedan tildados para seguir más tarde.

### No probado

- **Actualizar la extensión de verdad con pestañas abiertas.** En el navegador de prueba no se puede recargar la extensión (la bloquea), así que se probó marcando la copia vieja como desconectada. El primer uso real después de cargar esta versión lo confirma.
- ~~**El desplegable de capítulos del sitio real ya cargado.**~~ Se cerró el 05-12-2026: el sitio lo llena recién con un clic (no era el navegador de prueba); lleno, la lista sale bien (1201 capítulos, del 01 al 1201), y desde la 2.11.5 la extensión lo despierta sola (4.21 y "Prueba en el sitio real").
- **"Abrir cada capítulo a la vista"** solo se probó con `chrome.*` simulado.
- **La pestaña "Tomos" y la plantilla de nombres (2.10)** se probaron en el sitio de prueba local, no en un sitio real. Si en un sitio los tomos no aparecen, es porque sus títulos no están en un encabezado (`<h1>`–`<h6>`, `<summary>`) o no nombran un tomo; ahí el lote funciona igual, por la pestaña Capítulos.
- **Lotes de cientos de capítulos** (se probaron 70 seguidos) y la apertura de los CBZ en una app lectora de tablet.
- **De la 2.11:**
  - **`Alt+S` apretado de verdad.** Es un atajo del navegador y la prueba no lo puede apretar: se prueba el mismo pedido que hace el atajo (en el navegador) y que el atajo llegue al marco del lector (con `chrome.*` simulado).
  - **Los botones de la notificación con un clic real.** Una prueba no puede apretarlos: la notificación la dibuja Windows, fuera del navegador. Desde la 2.11.4 lo que hace cada botón se prueba llamando a `alTocarAviso` como lo llama Chrome (en Node y en el navegador); el toque en sí se prueba a mano con los pasos de más abajo.
  - **El chequeo de versión contra GitHub.** Las suites lo prueban con internet simulada y con el README de este repositorio. El pedido real se hizo una vez, a mano, con `tests/probar_version.js` (resultado más abajo).
  - **La pausa de 60 s** cuando un capítulo responde 429 o 503: la prueba la acorta a 2 s desde `ritmo.espera429`.
  - **Arrastrar con el mouse.** La prueba dispara los mismos eventos (`dragstart`, `dragover`, `drop`), no mueve un puntero.
  - **Todo lo de la 2.11 en un sitio real.** Se probó contra las páginas de `tests/fixtures/`. Lo que se corrió contra un sitio real el 23-11-2026 está en "Prueba en el sitio real", más arriba.
- **De la 2.11.1:**
  - **Un 429 o un 503 de un sitio real.** La parada del lote y el corte del armador se probaron con el sitio de prueba, que contesta 503 a pedido. El 23-11-2026 se intentó provocar uno en one-piece-fans2.com (20 capítulos seguidos con cada herramienta y una ráfaga de 120 pedidos) y el sitio no limita: ver "Prueba en el sitio real", más arriba.
  - **El aviso de selector inválido de un adaptador** se probó forzando el adaptador en `chrome.storage`; por la página de opciones no se puede guardar uno así.
  - (El `Retry-After` de la página de un capítulo, que la 2.11.1 no leía, lo lee la 2.11.2.)
- **De la 2.11.2:**
  - **El minuto entero sin cabecera.** La prueba lee la cuenta regresiva (arranca en 60) y el estado del botón en el mismo instante, y cancela: no espera el minuto. Que el reintento no salga antes se ve en que el capítulo se pidió una sola vez hasta ese momento y después de cancelar.
  - **Un lector en un iframe que responde 429 o 503.** De documentos solo se lee la respuesta de la pestaña (`main_frame`): si la página está bien y el documento del iframe del lector es el que pide esperar, el capítulo queda "Sin páginas", sin freno. (Si lo piden sus imágenes, desde la 2.11.4 sí se ve: sección 4.20.)
  - **Si el service worker se reinicia** justo entre la respuesta del capítulo y su lectura, se pierde lo que dijo la cabecera y el lote frena el minuto de siempre.
  - **`webRequest` en el Chrome de todos los días.** Se comprobó en el Chromium de prueba (carga sin advertencias, la cabecera llega); el primer lote real que choque con un sitio que pida esperar lo confirma.

- **De la 2.11.3 y la 0.10.3:**
  - ~~**Una página SVG con texto o trazos encima del escaneo**~~ (se dibuja entera en un canvas): probada desde el 05-12-2026 en el navegador (`e2e_211`, área `fondos`, llamando a `desdeSvg` en el armador abierto como página de la extensión). La primera corrida encontró que con el ancho en % salía achicada: arreglado en la 2.11.5 (`medidaDeSvg`).
  - ~~En la extensión, un 503 en las imágenes que carga la página no se ve~~: resuelto en la 2.11.4 (sección 4.20; la 2.11.3 guardaba el capítulo con 5 páginas de 6).
  - ~~Un tercer intento de un capítulo en un lote de la extensión~~: probado en la 2.11.4 (área `imagenes`: dos fallas y Reintentar, que respeta el freno).
  - **Los botones de la notificación del lote de la extensión:** desde la 2.11.4 lo que hace cada uno se prueba disparando la acción como Chrome; el toque real sigue a mano (pasos de abajo): la notificación la dibuja Windows para Chrome, y el navegador de prueba corre sin interfaz.
  - ~~El programa instalado no se probó con los botones del aviso~~: probado en la 0.10.4, con clics reales sobre el instalado (ver "Programa 0.10.4").
  - ~~En el programa, Cancelar y Reintentar en medio de una bajada no tenían prueba automática~~: desde la 0.10.4 el intento viejo se corta en el acto, y se prueba en tres momentos de la bajada.
  - ~~`MR_PROXY` con el programa ya abierto lo decía solo la consola~~: desde la 0.10.4 lo dice la ventana, con un botón, y se prueba con `npm run proxy-abierto`.

- **De la 2.11.4:**
  - **Un 503 de un sitio de verdad en las imágenes de la página.** Se probó contra las páginas de prueba (área `imagenes`), que contestan 503 a pedido. Ver arriba: el proxy inyecta, no observa.
  - **El motivo de guardar de a uno con imágenes de otro sitio** (un CDN sin permiso de Resource Timing): no se sabe el código, y el diálogo dice solo que la página no cargó.
  - **El service worker que se reinicia en medio de un capítulo** pierde lo anotado: decide la pregunta de `autoSave` con lo que vea desde ahí. No hay prueba que lo reinicie justo ahí.

- **De la 0.10.4 (el programa):**
  - **Un 429 o un 503 que mande un sitio por su cuenta.** Sigue abierto al 25-11-2026: ver el final de "Programa 0.10.4". El proxy inyecta, no observa.
  - **Los 5 s que se retiene el primer aviso** salen de lo medido en esta máquina (con 2 s alcanzó, 4 de 4). Windows no dice cuándo terminó de tomar un acceso directo nuevo: en otra máquina puede tardar más, y ahí ese primer aviso quedaría en el centro de notificaciones (Win + N). Pasa una sola vez, en el primer arranque con `npm start`; el programa instalado no lo necesita.
  - **El primer aviso con el programa abierto a mano.** Se probó con `npm run avisos` y con la misma prueba sobre el instalado (el mismo arranque y el mismo `prepararAvisos`), que encolan solos; con una cola lanzada a mano desde la ventana no se miró.
  - **Instalar con el asistente.** La instalación fue en silencio (`/S`), para el usuario actual y en la carpeta de siempre; elegir otra carpeta o instalar para todos los usuarios no se probó. El instalador sigue sin firma. Con la 0.11.2 (26-11-2026) tampoco: también se instaló en silencio. Ni con la 0.11.3 (05-12-2026). **Otra carpeta, sí desde la 0.11.4** (05-12-2026: en silencio con `/D=`, dos veces; sección 11, "Programa 0.11.4"). **Para todos los usuarios, no:** pide permisos de administrador (la confirmación de Windows), y desde las pruebas no se puede aceptar. Tampoco se probó el asistente con sus pantallas.
  - ~~**Cortar un intento mientras busca las páginas**~~: tiene su comprobación desde la 0.11.4 (05-12-2026, sección 16.14), con la página abierta y sus imágenes retenidas. Sin la línea que hace fallar el pedido cuando se cierra la ventana, esa comprobación se queda colgada y las otras cuatro de cortar pasan igual. Cancelar y Reintentar se siguen probando llamando a su manejador, no con un clic en la ventana.
  - **`MR_PROXY` con el programa ya abierto, entre uno instalado y uno abierto con `npm start`:** la prueba usa dos del mismo.
  - ~~**El de desarrollo y el instalado en la misma máquina: los botones del aviso van a parar a uno solo**~~ (**resuelto el 07-12-2026**, 16.17: desde `00a0000` el de desarrollo usa `ar.mangareader.programa.desarrollo` y `limpiar-avisos.ps1` borra los dos; con el `Electron.lnk` del de desarrollo puesto, los avisos del instalado dieron 4 de 4, y al revés también. Lo que sigue es lo que pasaba hasta la 0.11.4.) (Visto el 05-12-2026, en la segunda vuelta de la 0.11.4; viene de la 0.10.4, cuando se sumaron los botones). Los dos usan el mismo identificador de avisos (`ar.mangareader.programa`). La prueba de avisos del de desarrollo dejó `Electron.lnk` en el menú Inicio, con ese identificador y apuntando a su `electron.exe`; después, con el instalado, el primer aviso salió y se apretó, pero los clics no le llegaron: Windows abrió el `electron.exe` de desarrollo sin programa (una ventana "Electron" vacía) y el reintento nunca salió (1 de 4). Con Windows limpio antes (`limpiar-avisos.ps1`), el mismo instalado dio 4 de 4 (sección 11, "Programa 0.11.4"). Le pasa a quien usa `npm start` y el instalado en la misma máquina; el orden al revés (primero el instalado, después `npm start`) no se probó. **Arreglo propuesto:** un identificador distinto cuando el programa no está empaquetado (`app.isPackaged`), y que `limpiar-avisos.ps1` borre los dos. Mientras tanto, `npm run avisos:limpiar` después de usar el de desarrollo, y siempre antes de probar los avisos del instalado.

- **De la 0.12.0, fase 1 (el programa: no perder trabajo, 16.16):**
  - **Un corte de red y un disco lleno de verdad.** La red se corta en el sitio de prueba (cierra la conexión desde la página 6) y el espacio libre se simula desde la prueba; contra un sitio real no se cortó la red ni se llenó un disco. Sin simular, toda la suite mide el disco de verdad con `fs.statfs`.
  - **El aviso de Windows de la pausa por espacio** no se vio en pantalla: en las pruebas los avisos no se muestran, y la prueba de avisos (`--avisos`) cubre solo el de fin de cola.
  - **El total de páginas que declara el sitio** no se usa todavía (es la fase 2): un capítulo al que la página le muestra menos páginas sin avisar sale como entero.
  - **Verificar en Google Drive** baja el archivo entero la primera vez (después se recuerda); no se midió cuánto tarda con una colección grande.
  - **De la segunda revisión (16.18, "Lo que sigue abierto"):**
    - Una página cortada dentro de una carpeta de imágenes no se ve: solo se mira la cabecera de cada imagen.
    - Los PDF con el índice comprimido se revisan por encima.
    - Nada se fuerza al disco (`fsync`).
    - Dos capítulos con el mismo sitio, serie y número comparten el crudo.
    - "Ya estaba" no actualiza un capítulo anotado incompleto en el registro.
    - La extensión no revisa lo que arma: es para la fase 2.
    - Una imagen válida que no es la página pasa por buena.
    - **Quedan para decidir:**
      - sumar la fecha de cambio (`ctime`) a la firma de lo verificado;
      - qué hacer con el crudo de un capítulo que nunca se va a completar.

- **De la galería del programa (0.11.0 a 0.11.3):** lo que cada versión dejó y cómo se cerró está en 16.10, 16.11, 16.12 y 16.13. Al 05-12-2026:
  - ~~La galería con decenas de miles de títulos en pantalla, una corrida real con el tope de fábrica, "Seguir desde donde quedó" y "Buscar lo nuevo" contra un sitio real~~: la 0.11.1 (16.11).
  - ~~La sección de la galería contra el paquete daba 41 de 42 sin decir cuál fallaba; el instalador no se había instalado; "Mostrar 600 más" redibujaba todo; al tocar una tapa quedaba la serie escrita a mano; un 429 o un 503 lejos del principio del listado y con el proxy; un recorrido de más de 66 páginas~~: la 0.11.2 (16.12).
  - **Un 429 o un 503 que mande un sitio por su cuenta** en medio de un listado. Los de las pruebas los pone el proxy o el sitio de prueba.
  - **Una corrida de horas de verdad contra un sitio real.** La de 300 páginas de la 0.11.2 es un recorte, con un catálogo servido en esta máquina; contra un sitio real, lo más largo son 66 páginas.
  - **Una marca hecha en el último segundo y medio antes de que el programa muera sin cerrarse** (administrador de tareas, corte de luz con la máquina prendida) se pierde: las marcas se escriben juntas (16.12, punto 1). Cerrándolo, no; y desde la 0.11.3, tampoco si la máquina se suspende o Windows se apaga (16.13).
  - **La suspensión y el apagado de Windows de verdad.** La 0.11.3 se probó haciéndole llegar al programa los eventos (`suspend`, `session-end`) desde su proceso principal; la máquina no se suspendió ni se apagó (16.13).

- **De las pruebas del programa** (hasta el 06-12-2026 estaban en la lista de la galería, que no es de lo que hablan):
  - **Los avisos de Windows con la pantalla apagada** no salen en pantalla (van al centro de notificaciones): es de Windows, y la prueba de avisos ahora lo dice en vez de fallar raro. Desde la 0.11.3, `tests/prender-pantalla.ps1` la prende de verdad antes de la prueba (16.13).
  - ~~`npm run avisos` contra el programa de desarrollo no se volvió a correr después de cambiar `avisos.js` y `clic-aviso.ps1` en la 0.11.2~~: se corrió el 05-12-2026, con la 0.11.3, desde cero: 4 de 4 ("Programa 0.11.3").

#### A mano: los botones de la notificación del lote

Hace falta el Chrome de todos los días con la extensión cargada, y que Windows deje a Chrome mostrar notificaciones (Configuración → Sistema → Notificaciones → Google Chrome, y "No molestar" apagado).

1. Abrir la página de una serie y **Descargar varios capítulos**. Marcar dos capítulos que existan y, con "Del … al …", sumar uno que no exista (por ejemplo, el número siguiente al último). **Descargar**.
2. Al terminar tiene que aparecer la notificación **"Manga Reader: lote terminado con fallas"**, con el texto "2 de 3 capítulos guardados · 1 con fallas" y dos botones. Si se fue de la pantalla, está en el centro de notificaciones (Win + N).
3. Tocar **Mostrar la carpeta**: se abre el Explorador en la carpeta de Descargas, con el último archivo guardado seleccionado, y la notificación se cierra.
4. Repetir el paso 1 para tener otra notificación y tocar **Reintentar los que fallaron**: Chrome pasa a la pestaña de la serie, se abre el diálogo de varios capítulos con solo el que falló y el lote arranca solo (el estado dice "Preparando el lote…" y después el avance).
5. Lo mismo, pero cerrando antes la pestaña de la serie: al tocar **Reintentar los que fallaron** la tiene que abrir de nuevo y arrancar igual.
6. Un lote en el que sale todo: la notificación dice "lote terminado" y trae un solo botón, **Mostrar la carpeta**. Un lote cancelado no avisa.

#### A mano: el pedido a GitHub del aviso de versión nueva

- **Desde un script:** `node tests/probar_version.js` hace el pedido real con la misma función que usa el popup (`versionRemota`) y dice qué contestó; con una versión como argumento (`node tests/probar_version.js 2.10.0`) dice qué vería alguien que tiene cargada esa. Con `--navegador` abre además el popup en el Chromium de prueba, sin nada anotado, para que el pedido lo haga el popup.
- **Resultado del 23-11-2026** (20:15 a 20:23, hora de Argentina), con la 2.11.0 en `main` y la 2.11.1 todavía sin subir:
  - GitHub contestó **200** a los dos pedidos, `README.md` (334 ms) y `manga-reader-ext(ver 23-11-2026)/manga-reader-ext/manifest.json` (196 ms), y de ahí salió **2.11.0**.
  - Contra la 2.11.1 instalada: nada más nuevo, sin punto. Contra una 2.10.0: "hay una versión nueva", con punto.
  - Con `--navegador`: el popup de la 2.11.1, en Chromium y sin `versionVista`, hizo el pedido él solo y dejó anotado `{"version":"2.11.0"}`, sin mostrar el punto. O sea que el pedido también sale desde una página de la extensión (el servidor lo permite).
- **Resultado del 23-11-2026 a las 20:54** (hora de Argentina; 23:54 UTC), ya subida la 2.11.1, con `node tests/probar_version.js --navegador "manga-reader-ext(ver 23-11-2026)"` (la 2.11.0 cargada en el navegador):
  - GitHub contestó **200** a los dos pedidos, `README.md` (367 ms) y `manga-reader-ext(ver 23-11-2026-2)/manga-reader-ext/manifest.json` (248 ms), y de ahí salió **2.11.1**.
  - El popup de la 2.11.0, sin `versionVista`, hizo el pedido él solo, dejó anotado `{"version":"2.11.1"}` y **mostró el punto**: "Hay una versión nueva: 2.11.1 (tenés la 2.11.0)". El aviso anduvo de punta a punta con una versión nueva de verdad en `main`. (Hasta esta corrección, este documento decía que eso no se había visto.)
- **En el Chrome de todos los días:**
  1. Clic derecho en el ícono de la extensión → **Inspeccionar ventana emergente**. En la consola: `chrome.storage.local.remove('versionVista')`.
  2. Con la pestaña **Red** de esas herramientas a la vista, cerrar el popup y abrirlo de nuevo (clic derecho → Inspeccionar ventana emergente, otra vez). Tienen que verse dos pedidos a `raw.githubusercontent.com`, los dos con 200: `README.md` y el `manifest.json` de la carpeta de la última versión.
  3. En la consola, `chrome.storage.local.get('versionVista')` tiene que mostrar `{ ts, version }` con la versión que hay en `main`. Hasta el día siguiente no vuelve a pedir.
  4. Para ver el punto sin esperar a que haya una versión nueva: `chrome.storage.local.set({ versionVista: { ts: Date.now(), version: '99.0.0' } })` y abrir el popup; tiene que decir "Hay una versión nueva: 99.0.0 (tenés la 2.11.2)" (o la versión que tengas cargada). Después, `chrome.storage.local.remove('versionVista')`.

---

## 12. Limitaciones conocidas

- **Publicidad con formato de página:** un aviso al final del mismo tamaño que una página normal y en la misma carpeta del capítulo pasa como página. Se destilda a mano; en un lote, entra.
- **Sagas incluidas solo para One Piece**, con rangos cargados de memoria. Las de otras series hay que cargarlas en opciones.
- **Sin detección de tomo (volumen).** La página no lo indica.
- **El nombre depende del título de la página.** Si el sitio no actualiza el título al pasar de capítulo sin recargar, el nombre puede quedar con el número anterior; se soluciona con F5.
- **El registro de guardados no mira el disco.** Si borrás un archivo a mano, la extensión sigue diciendo que lo guardaste hasta que lo quites en opciones.
- **Lectores que protegen las páginas** (imágenes `blob:` descifradas en el momento, como MANGA Plus): no se guardan. La extensión las reconoce solo para no guardar en su lugar el logo y los banners, y dice que no encontró páginas (sección 4.1). Los lectores que dibujan las páginas en un `<canvas>` no se detectan: ahí el diálogo dice "No encontré páginas".
- **Páginas dibujadas de fondo (desde la 2.11.3 sí se detectan, con condiciones; sección 4.18):** tienen que ser una serie (dos o más con números en una carpeta) y no tiene que quedar ninguna `<img>` que pueda ser una página. Un lector que dibuja una sola página por vez se reconoce solo dentro de un iframe grande (como el de Issuu); en la página de arriba hace falta un adaptador con "Las páginas están dibujadas de fondo". Se guarda lo que el lector tiene dibujado en ese momento: Issuu dibuja la página que se está viendo, y el PDF sale con esa (ver sección 11). Diapositivas numeradas sin link (`slide1.jpg`, `slide2.jpg`…) se pueden tomar por un lector. En un lote, un capítulo de fondos deducidos espera hasta 8 s a que aparezcan `<img>`. Un lector cuyas páginas llevan cada una a otra página (`…/pagina/2`, `?p=2`) se toma por un listado de tapas, y páginas con códigos cortos en el nombre (`p-a8f3e9c1.jpg`) no forman una serie: para esos, el adaptador.
- **Una página SVG con texto o trazos encima del escaneo** se dibuja entera en un canvas (como JPG): pierde lo que el escaneo tenía de calidad original. Del tamaño del `viewBox` si el ancho está en %, o del que diga en números (desde la 2.11.5; antes, con el ancho en %, salía achicada).
- **Solo Chrome de escritorio** (y navegadores Chromium que acepten extensiones descomprimidas).
- **Referer:** las imágenes se bajan sin el Referer del sitio. En one-piece-fans2.com no hace falta (verificado); si otro servidor de imágenes lo exige, devuelve 403 y el guardado lo informa como "No se pudo leer ninguna página (HTTP 403)".
- **Iframes (desde la 2.11 sí se detectan):** se guarda lo que hay en el marco con más páginas, no la suma de varios marcos. Desde un iframe no se ofrece "Guardar y siguiente". Un marco `about:blank` o `srcdoc` (sin dirección propia) no se mira. El recorrido automático mueve la ventana del marco, no la de la página.
- **Adaptadores (2.11):** dicen dónde están las imágenes, no enseñan atributos nuevos de carga diferida: si la página guarda la dirección real en un atributo que la extensión no conoce, el adaptador no la encuentra.
- **Estimación de tamaño (2.11):** es un promedio de lo ya guardado de ese sitio con los formatos de ese momento; sin nada guardado no se estima, y lo guardado antes de la 2.11 no cuenta porque no anotaba el peso.
- **Versión nueva (2.11):** sale de la tabla del `README.md` del repositorio; si el repositorio no es público, o esa tabla cambia de forma, no hay aviso.
- **El recorrido de la página mueve la ventana, no un panel interno.** En un lector que tenga su propio scroll adentro, no carga nada nuevo.
- **Varios capítulos:**
  - Si la dirección de cada capítulo incluye algo que cambia de uno a otro además del número (por ejemplo la fecha en que se publicó, `/2025/02/…`), no hay un molde con `{n}` que sirva para todos: solo se pueden tomar de links.
  - Hace falta que la dirección de cada capítulo lleve su número, o que la página tenga links o un desplegable con los capítulos. En un sitio con direcciones tipo `/leer/a8f3c2` o con un código del sitio (`/viewer/2010289`) y sin lista, no hay forma de armarlas.
  - Los links de capítulos con un código de más de 5 cifras en la dirección no se toman como capítulos.
  - Un capítulo con menos de 3 páginas no se guarda ("Sin páginas"), salvo que el sitio tenga un adaptador (2.11.1).
  - Cuando el sitio pide esperar (429 o 503), el lote frena lo que pidió (un minuto si no dijo cuánto, con tope de un minuto si pidió más) antes de cada pedido a ese sitio, pero reintenta un capítulo una sola vez por lote. Si después le pasa lo mismo a otro capítulo, ese espera y se intenta una vez: si vuelve a fallar queda como falla, y se retoma con **Reintentar** cuando el sitio afloje.
  - Un sitio que pide esperar más de un minuto (`Retry-After: 300`) recibe el pedido siguiente al minuto: el tope es a propósito, para no dejar el lote parado, y puede volver a contestar 429.
  - La pestaña desde donde se inició tiene que quedar abierta y en la misma página; un lote por pestaña a la vez. Desde la 2.11, si se cierra, la cola guarda lo que faltaba y se reanuda al volver; hay una sola cola: un lote nuevo reemplaza a la anterior.
  - Los sitios que solo insertan las imágenes cuando la página está a la vista necesitan "Abrir cada capítulo a la vista".
  - Si la primera forma del número no existe (por ejemplo `/5` en un sitio que usa `/05`), ese primer intento cuesta unos 10 s, una sola vez por sitio.
- **Con "Preguntar dónde guardar cada archivo" activado en Chrome**, cada archivo abre un cartel. Conviene desactivarlo para guardar imágenes sueltas o lotes.
- **Si el service worker se reinicia en medio de un guardado**, ese guardado se pierde y el documento offscreen puede quedar abierto hasta cerrar el navegador.

---

## 13. Cómo modificarla

### Sitios incluidos

Desde la 2.8.5 no hay: la lista es la del usuario y se carga pegándola en opciones, sin tocar el código. Si alguna vez se vuelven a incluir, van en `sitios.js`, dentro de `SITIOS`, una entrada por sitio con los campos `nombre`, `url` (https), `tipo`, `idiomas`, `modelo`, `guardar` y `descripcion` (hasta 180 caracteres, terminada en punto). Los valores válidos están en el comentario del principio del archivo. `tests/test_sitios.js` revisa que cada entrada esté bien cargada. Para sitios personales no hace falta tocar el código: van en "Mis sitios", en opciones.

### Agregar sagas de otra serie

Desde **Guardados, sagas y opciones**, sin tocar el código (sección 4.10). Para que vengan incluidas en la extensión, agregarlas en `sagas.js` con el nombre de la serie **en minúsculas, tal como sale en el nombre del archivo**:

```js
globalThis.MR_SAGAS = {
  'one piece': [ /* … */ ],
  'naruto': [
    [1, 244, 'Parte 1'],
    [245, 700, 'Shippuden'],
  ],
};
```

### Cambiar el formato por defecto

En `openSaveDialog` (`content.js`), y lo mismo en `openChapterDialog` con `#mr-chapter-…`:

```js
sv('#mr-save-pdf').checked = st.savePdf !== false;   // PDF tildado salvo que lo destildes
sv('#mr-save-cbz').checked = st.saveCbz === true;    // cambiar a  !== false  para CBZ por defecto
```

### Cambiar la carpeta base

Desde la 2.11 es una opción: ⚙️ → "Cómo se guardan los archivos" → **Carpeta de las descargas** (ver 4.14). La de fábrica es `CARPETA_DEFECTO` en `ajustes.js`; la arma `carpetaBase` en `background.js` y la muestra `baseDe` en `content.js`, los dos con `aplicarCarpeta`.

### Ajustar el filtro

En `flagNonPages`: cantidad de páginas finales revisadas (`good.length - 3`), rangos de proporción en `fits`, y cuándo no se aplica (`uniform`). Sumar el caso en `tests/test_filtro.js`.

### Otro formato de título o de dirección

Los títulos se interpretan en `detectChapter` y las direcciones de capítulo en `splitChapterUrl`. Sumar el caso en `tests/test_nombres.js` o `tests/test_capitulos.js` antes de tocar la expresión.

### Agregar un archivo que corre en las pestañas

Como `agrupar.js`, `plantilla.js`, `estilos.js` o `ajustes.js`. Va en tres lugares: `content_scripts` de `manifest.json`, `CONTENT_FILES` de `background.js` (lo que se inyecta en las pestañas abiertas antes de actualizar) y `COMPARTIDOS` de `tests/extraer.js`. Tiene que ir envuelto en una función y dejar lo suyo en `globalThis`. Si el programa de escritorio lo necesita, sumarlo también a `programa/scripts/generar.js`.

### Después de cualquier cambio

`bash tests/correr.sh` y, si se tocó algo de la interfaz o de los lotes, `node tests/e2e.js`. En Chrome: `chrome://extensions` → 🔄 en la tarjeta. Los errores de `content.js` se ven en la consola de la pestaña (F12); los de `background.js` en el enlace "service worker" de la tarjeta de la extensión; los de `offscreen.js`, en `chrome://extensions` → "Inspeccionar vistas".

Para probar un sitio nuevo sin dejar archivos: `node tests/probar_sitio.js "<dirección del capítulo>" [desde] [hasta]`.

---

## 14. Solución de problemas

| Síntoma | Causa probable | Solución |
|---|---|---|
| El popup dice "En esta página no se puede usar" | Es una página del navegador (`chrome://…`, la tienda) o un PDF | Usarlo en la pestaña del manga |
| No aparece la burbuja | Está oculta (en todos lados o en ese sitio), o la página no parece un capítulo | Activarla en el popup, o usar `Alt+S` |
| `Alt+S` no hace nada | Otro programa o extensión usa el atajo | Cambiarlo en `chrome://extensions/shortcuts` |
| La página se mueve sola al abrir el diálogo | Es el recorrido automático | Esperar unos segundos, o apagarlo en el popup |
| Faltan páginas | No terminaron de cargar | **Recorrer la página** en el diálogo, o bajar hasta el final |
| Aparece el logo o un aviso en el PDF | El filtro no lo detectó | Destildar su miniatura antes de guardar |
| Falta una página que sí es del capítulo | El filtro la marcó como AD | Tildar su miniatura |
| El nombre sale raro | El título de la página tiene otro formato | Editar el nombre en el diálogo |
| Archivo con `(1)` al final | Ya existía uno con ese nombre | Es el comportamiento normal de Chrome |
| "No se pudo bajar la página N" / "Faltaron páginas" | Esa página falló aun con reintentos | Volver a guardar; la miniatura queda con borde rojo |
| "No se pudo leer ninguna página (HTTP 403)" | El servidor de imágenes rechaza a la extensión (Referer, sesión) | Limitación conocida (sección 12) |
| "guardado como … Capitulo" sin acento | El sistema rechazó el nombre con acentos | Automático; el archivo se guardó igual |
| No aparece "Guardar y siguiente" | No se pudo saber cuál es el siguiente (la dirección no tiene número y no hay lista) | Pasar a mano |
| "No encontré páginas del capítulo en esta página" | El lector muestra las páginas como imágenes `blob:`, sin dirección para bajar | No se pueden guardar con la extensión (sección 12) |
| Varios capítulos: "la dirección de este capítulo no lleva su número" y el campo Dirección vacío | El sitio usa un código por capítulo (por ejemplo `/viewer/2010289`) | Bajar los que figuren en la lista, o escribir el molde con `{n}` si lo conocés |
| Lote: "Parado: … Los primeros 3 capítulos no tenían páginas" | La dirección con `{n}` no es la de los capítulos, o el sitio solo carga a la vista | Revisar "Dirección y nombre de los capítulos"; tildar "Abrir cada capítulo a la vista" |
| Lote: "Parado: … 3 capítulos seguidos no tenían páginas" | Se pasó del último capítulo que tiene el sitio | Normal |
| Lote: "sin páginas" en todos | La dirección con `{n}` no es la de los capítulos, o el sitio solo carga a la vista | Revisar "Dirección y nombre de los capítulos"; tildar "Abrir cada capítulo a la vista" |
| Lote: "sin páginas" en algunos | Esos capítulos no existen con ese número | Normal (por ejemplo, números que el sitio no tiene) |
| Varios capítulos: la lista muestra meses ("enero 2021"…) y cada "capítulo" baja varios juntos | Versión anterior a la 2.8.6: tomaba el archivo por mes del sitio como capítulos | Cargar la 2.8.6 o posterior |
| Varios capítulos: "No encontré los otros capítulos: la dirección de esta página (…html) no termina en el número" | La dirección del capítulo termina en un archivo sin el número al final, y la página no tiene links a los capítulos | Abrir el diálogo desde la página que lista los capítulos, o escribir la dirección con `{n}` si todas siguen un mismo formato |
| Con links pegados, los números salen mal | Los links traen más de un número, o ninguno | Elegir "Número: en el orden pegado" (o "al revés") y poner desde cuál, o escribir el número adelante de cada link (`12: link`) |
| Con links pegados, el nombre de los archivos sale raro | El campo Serie quedó vacío y se usó el título de cada página | Escribir la serie antes de descargar |
| Lote: la lista sale casi vacía | El desplegable del sitio todavía no había cargado | **↻ Buscar de nuevo**, o usar el rango |
| Lote: se cortó solo | Se cerró o cambió de página la pestaña que lo manejaba | Volver a iniciarlo: los ya guardados se saltean |
| Las sagas que cargué no se usan | El nombre de la serie no coincide con el del archivo | Copiar el nombre tal como sale en `Serie/Serie 0001` |

---

## 15. Historial de versiones

| Versión | Cambios |
|---|---|
| 1.0 | Lector de burbujas con OCR, orden de lectura japonés, voz y descarga de imágenes |
| 1.1 | PDF del capítulo con nombre de tomo y carpetas |
| 2.0 | Se quita la lectura (OCR, voz, API key). Queda solo guardar, con filtro de publicidad y miniaturas |
| 2.1 | Nombre y carpetas automáticos: serie, saga (One Piece) y número |
| 2.2 | Marca de "ya guardado" y aviso de páginas faltantes con recorrido automático |
| 2.3 | Formato CBZ con `ComicInfo.xml` |
| 2.4 | Burbuja flotante arrastrable con controles rápidos |
| 2.5 | Correcciones: nombre de la serie (`Bleach` ya no sale `Blea`), capítulos con decimal, número en `?capitulo=`, "ya guardado" solo si entraron todas las páginas y separando capítulos por `?capitulo=`, fallas reales en imágenes sueltas, y la burbuja vuelve a revisar mientras cargan las páginas |
| 2.6 | Primer intento de descarga por lotes. **No funcionaba:** el diálogo se rompía al abrir, no tenía estilos y leía el HTML crudo de cada capítulo, que en sitios armados con JavaScript viene vacío. No usar |
| 2.7 | **Varios capítulos seguidos, rehecho:** cada capítulo se abre en una pestaña en segundo plano y se guarda con el mismo código del guardado normal; funciona desde un capítulo y desde la portada; rango por número con ceros adelante; desplegables; cancelar; saltear guardados. **Una sola bajada por página** para PDF, CBZ e imágenes, con reintentos y aviso de qué páginas faltaron. **PNG sin pérdida** en el PDF. **Imágenes sueltas con su extensión real.** **Recorrido automático** de la página al abrir. **Guardar y siguiente.** **Sin F5** después de actualizar. **Burbuja por sitio.** Página de **guardados, sagas y opciones** con exportar/importar y capítulos faltantes; sagas editables. Correcciones: títulos con el nombre del capítulo o palabras de más, filtro en webtoons y en lectores con links al CDN, dos diálogos al pedirlo dos veces, clics perdidos en miniaturas, teclado en todo el diálogo, la burbuja deja de revisar páginas que no son de manga |
| 2.8 | **Sitios de manga y cómics:** desde el ícono, una lista de 85 accesos directos a sitios legítimos de manga, manhwa, cómics, tiras e historieta, con etiqueta de tipo e idiomas en cada fila y una **i** que dice qué tiene, si es gratis y si se puede guardar. Filtros (Manga, Cómics, en español, se pueden guardar) y buscador. **Mis sitios:** agregar, editar y quitar los tuyos desde opciones o con "Agregar esta página"; entran en la copia exportada |
| 2.8.1 | **Correcciones por MANGA Plus.** Una dirección con un código del sitio (`/viewer/2010289`) ya no se toma como capítulo 10289 ni genera direcciones inventadas (`/viewer/2010289/01`, que daban "Page not found"): el diálogo de varios capítulos lo explica y deja la dirección para completar. Títulos `[#104] Serie`. **Páginas protegidas** (imágenes `blob:` o `<canvas>`): el diálogo avisa con 🔒 en vez de ofrecer el logo y los banners como páginas, la burbuja no aparece y el lote para enseguida. **El lote para solo** después de 3 capítulos seguidos sin páginas, en vez de abrir una pestaña por cada capítulo marcado. `probar_sitio.js` informa también el diálogo de guardar |
| 2.8.2 | **Lista de sitios recortada a 23:** quedan solo plataformas donde los capítulos se leen en el mismo sitio, con el catálogo completo y al día (MANGA Plus, MANGA MILLION, WEBTOON, VIZ, Manga UP!, Lezhin, Manta, Toomics, GlobalComix, Marvel, Panel Syndicate y otras). Salen tiendas, préstamos de biblioteca, archivos de números sueltos, secciones de diarios, sitios sin actualizar, Tapas (cierra en marzo de 2027) y DC Universe Infinite (no anda desde Argentina). Marvel pasa a su lector, `marvelcomicsapp.com` |
| 2.8.3 | **Lista de sitios dividida** en 📥 Descargables y 👁 Para leer en el sitio, con la cantidad de cada sección; se pliegan tocando el título y se recuerda. **Filtro de idioma** (Todos, Español, Inglés) en lugar de "En español", con un botón por cada idioma de la lista; reemplaza también a "Se pueden guardar", que ahora es la división. **Tus sitios** llevan "Se puede descargar" para caer en la sección que corresponde |
| 2.8.4 | **Revisión de la 2.8.1 a la 2.8.3: tres correcciones para que el lote no se rompa en sitios que antes andaban.** (1) Si la dirección termina en un número de hasta 5 cifras se vuelve a confiar en ella aunque el título diga otro: la 2.8.1 la descartaba, y fallaba con títulos que terminan en un año o que quedan viejos al cambiar de capítulo sin recargar. (2) Un listado con un código largo en su dirección vuelve a tomar los capítulos de sus links. (3) "Páginas protegidas" cuenta solo imágenes `blob:`: los `<canvas>` de adorno o de publicidad daban falsos avisos y frenaban el lote. Además, el nombre usa el número de la dirección cuando aparece en el título (`… 7 Español Online - 2026` es el 7), y `#1 …` al principio ya no pisa al número del final. Sitio de prueba nuevo con ese estilo en la prueba de navegador |
| 2.8.5 | **La lista de sitios pasa a ser solo la tuya.** Se quitan los 23 sitios incluidos. **Pegar una lista:** en opciones se pega el texto entero, con una dirección por renglón, y se detectan solos el nombre, la descripción, el tipo y el idioma (también con títulos de grupo como "Manga en español:"); antes de agregar muestra lo que encontró, y una casilla decide si van a Descargables o a Para leer. Buscador y **Quitar todos** en la lista de opciones. El popup vacío ofrece pegar la lista. Prueba nueva de **lote largo** (`tests/lote_largo.js`): 70 capítulos seguidos sin cortes |
| 2.8.6 | **El archivo por mes de un sitio ya no se toma como capítulos.** En los sitios armados como un blog, los links "enero 2021", "febrero 2021"… (`/2021/01/`) y los del calendario (`/2021/01/15/`) terminan en un número y la lista de varios capítulos los mostraba como capítulo 1, 2, 3…; pedir "del 1 al 104" bajaba la página de cada mes, con varios capítulos mezclados y sin orden. Ahora se descartan en links, desplegables y en la dirección de la página, y la lista sale de los links a los capítulos. Sitio de prueba nuevo con ese armado |
| 2.8.7 | **No se inventan direcciones sobre un archivo.** Cuando la página del capítulo termina en `.html`, `.php` y parecidos sin el número al final, y no hay links a los capítulos, el diálogo de varios capítulos suponía "esta dirección + /número" (`….html/1`) y el lote abría páginas que no existen. Ahora deja la dirección vacía, explica que no encontró los otros capítulos y no abre nada. El texto de la lista vacía ya no invita a marcar un rango si no hay dirección con `{n}` |
| 2.9 | **Pegar los links de los capítulos.** En el diálogo de varios capítulos se pega una lista de links, de cualquier sitio y con el texto que traiga alrededor, y la extensión arma la lista con el número de cada uno: el que esté escrito adelante, el que trae el propio link (aunque esté en el medio del nombre) o el orden en que se pegaron, desde el número que se elija y también al revés. Avisa repetidos y números que faltan. Con la serie escrita, cada archivo sale con esa serie y el número de la lista, que manda sobre el título de la página |
| 2.9.1 | **Se saca el aviso de páginas protegidas.** Ya no están el recuadro 🔒 del diálogo de guardar ni el corte del lote con ese mensaje. Esas páginas siguen sin guardarse: el diálogo dice que no encontró páginas del capítulo, y en un lote salen como "sin páginas" |
| 2.10.0 | **Tomos y plantilla de nombres.** (1) **Pestaña "Tomos"** en el diálogo de varios capítulos: cuando la página separa los capítulos con títulos ("Tomo 3", "Volumen 2", "Saga de…") o con grupos en el desplegable, `collectChapters` le anota a cada capítulo el suyo y `tomosDe` los agrupa (al menos 2 tomos distintos y 2 capítulos por tomo; el resto va a "Sin volumen"). Cada tomo se marca entero con un clic, queda tildado a medias si solo algunos están marcados y muestra cuántos ya se guardaron. El criterio está en `agrupar.js`, que también usa el programa de escritorio. (2) **Plantilla de nombres** en opciones → "Cómo se guardan los archivos", con los marcadores `{serie} {saga} {volumen} {numero} {titulo} {anio} {sitio}`, cuatro plantillas armadas, vista previa de un capítulo de un lote y de uno suelto, y avisos si los nombres van a chocar o si un marcador no existe. Un marcador sin valor no deja la carpeta vacía, el guion ni los paréntesis; una barra dentro de un dato no crea carpetas; la predeterminada da exactamente el nombre de siempre. `{volumen}` y `{titulo}` salen de la lista del lote. El armado está en `plantilla.js`, compartido por el guardado y la vista previa. (3) El diálogo muestra un ejemplo de cómo va a quedar guardado el primer capítulo marcado. (4) Con una plantilla propia, el registro anota serie y número de cada capítulo para que la página de guardados siga agrupando bien, y la copia exportada lleva la plantilla. (5) El service worker inyecta los mismos archivos que declara el manifest (antes de publicarla, la versión inyectaba solo `sagas.js` y `content.js`, y en una pestaña abierta de antes el diálogo de varios capítulos se rompía). |
| 2.11.0 | **Diez cambios y tres menores.** (1) **Shadow root:** el diálogo y la burbuja van adentro de un solo `#mr-host` con shadow root abierto y su hoja de estilos ahí (`estilos.js`, que reemplaza a `styles.css`); si la página saca el host, se repone. (2) **Iframes:** `all_frames`, y el service worker elige a qué marco hablarle según cuántas páginas cuenta cada uno; la burbuja queda en uno solo, y desde un iframe el capítulo es el de la página de arriba. (3) **Cola persistente:** `cola` en `chrome.storage`, con Reanudar, Reintentar los que fallaron y Descartar. (4) **Ritmo y esperas:** pausa, descanso y concurrencia en opciones; ante un 429 o un 503 se espera lo que diga `Retry-After` y se reintenta; si es el capítulo entero, el lote para una vez y lo reintenta. (5) **Insignia y notificación** del lote, con el permiso `notifications`. (6) **Orden de las páginas:** arrastrar, ▲▼, Invertir y Ordenar por número. (7) **Adaptadores por sitio**, con "Probar en esta página". (8) **Carpeta base** configurable, con `{sitio}`, `{serie}` y `{anio}`. (9) **Links pegados:** sin los ya guardados, y la lista se ordena o se invierte. (10) **Teclado y accesibilidad** de los diálogos. **Menores:** registro en CSV, tamaño estimado de un lote y aviso de versión nueva en el popup. `ajustes.js` reúne las reglas que comparten opciones, las pestañas, el armador y el service worker. Pruebas: `test_ajustes.js` y `tests/e2e_211.js` (81 comprobaciones en el navegador, medidas también contra la 2.10.0) |
| 2.11.1 | **Cierre de la 2.11: una revisión, sin funciones nuevas.** (1) **Un 503 vale lo mismo que un 429, en la página o en las imágenes:** `pidioEsperar` reconoce los dos; el lote guarda con `soloEntero` y el armador corta el capítulo en la primera página que queda afuera por eso (no pide las que faltaban ni arma nada a medias), con el mismo motivo que da la página: el lote para, lo reintenta una vez y lo deja para **Reintentar**. Antes, un 503 en las imágenes contaba como falla común y el lote seguía pidiendo. Guardando de a uno, el aviso dice que el sitio pidió esperar. (2) **El estado al arrancar un lote:** Reintentar y Reanudar también lo cambian en el momento ("Preparando el lote…"); antes seguía a la vista el final del lote anterior mientras se leía la cola, y un segundo clic en ese rato cancelaba el lote recién arrancado. Y si todo lo que le faltaba a una cola ya se guardó de a uno, Reanudar lo dice y la cierra (antes quedaba ofrecida para siempre). (3) **Adaptadores:** con uno cargado ya no queda nada de la detección automática: ni el lado mínimo (entran las tiras de un webtoon), ni la carpeta con más imágenes al contar, ni el mínimo de 3 páginas; y un selector inválido se avisa en el diálogo en vez de anotarse sin mostrarse. (4) **Limpieza:** se sacó de `content.js` el manejador del mensaje `count`, que ya nadie mandaba; `quitarGuardados` recibe la casilla "Saltear los que ya guardé". (5) `esperaPedida` en `ajustes.js`, para el programa de escritorio. **Pruebas:** 17 comprobaciones más en Node y 15 en el navegador (8 fallan contra la 2.11.0); las dos de `e2e.js` que dependían de que existiera `ajustes.js` ahora comparan siempre, contra el texto de la versión que se corre; `tests/probar_version.js` hace a mano el pedido real a GitHub. La sección 11 dice qué se probó a mano y contra un sitio real, y qué sigue sin cubrir |
| 2.11.2 | **El sitio dice cuánto esperar, también con la página del capítulo.** (1) **`Retry-After` de la página:** el service worker lee la cabecera de la respuesta del documento del capítulo con `webRequest` (permiso nuevo, sin advertencias nuevas al instalar; se escucha solo mientras un lote tiene un capítulo abierto) y anota por sitio hasta cuándo no pedirle nada (`esperaSitio`). Lo mismo con lo que pidieron las imágenes. (2) **El lote frena lo que pidió el sitio** (`esperaDelSitio`): 4 s si dice 4, un minuto si dice 300 (el tope), y un minuto si no dice cuánto o manda algo que no se entiende o una fecha vencida; antes de cada pedido a ese sitio, con la cuenta regresiva ("sigo en N s"): frena el reintento y también el capítulo que sigue. Hasta la 2.11.1 eran siempre 60 s y el capítulo siguiente no esperaba. **Pruebas:** 13 comprobaciones más en Node (510) y un área nueva en el navegador, `espera` (10, de las que 4 fallan contra la 2.11.1); los pedidos que recibe el sitio en el área `ritmo` salen de las constantes del armador. `probar_sitio.js` lee el lector en un iframe, baja el capítulo abierto (`guardar`), y acepta ritmo y adaptador. Contra sitios reales: un capítulo dentro de un iframe (Comic Rocket con The Oatmeal: entero con un adaptador) y un intento de provocar un 429 o un 503 (one-piece-fans2.com no limita), con fecha en la sección 11 |
| 2.11.3 | **Páginas dibujadas de fondo, sin ofrecer las tapas de alrededor.** Un lector que pinta cada página de fondo (CSS o SVG, como Issuu) no tenía `<img>` que la extensión viera, y se quedaba con cualquier imagen suelta: en Issuu guardó 18 tapas de otras publicaciones. (1) **Fondos:** del estilo calculado (con `::before` y `::after`), de los atributos de carga diferida (`data-bg`), de las reglas (con `image-set()`, respetando la cascada y los `@media`) y de los `<image>` de SVG; entra la serie que parece un lector (dos o más con números, juntas en un bloque), en orden, una por página, sin el mínimo de 250 px. Con `<img>` y fondos ganan las `<img>`; el diálogo dice "páginas dibujadas de fondo"; un adaptador puede pedir los fondos (casilla nueva). (2) **Lo que no son páginas:** tarjetas de un listado (con el link alrededor o al lado), recomendados de otro sitio, tiras de miniaturas, adornos desparramados (también los de un sitio empaquetado), íconos incrustados, degradés; en un iframe, avisos chicos y reproductores de video. (3) **Grilla de tapas:** si las imágenes sueltas son casi todas tapas, no se ofrecen ("Lo que hay son tapas que llevan a otras páginas del sitio"). (4) **Marcos y lotes:** el iframe de un lector de fondo del mismo sitio le gana a una página con pocas imágenes; un lote espera hasta 8 s a las `<img>` antes de dar por páginas unos fondos deducidos; el conteo para el service worker ya no usa números recordados. (5) **Páginas SVG:** el escaneo de adentro sin recodificar (embebido o por dirección), o dibujadas enteras si tienen algo más. Tres revisiones adversariales encontraron casos en páginas comunes (diarios, foros, catálogos, sitios empaquetados) que la primera versión tomaba por lectores; quedaron arreglados, cada uno con su prueba. **Pruebas:** 566 en Node (`test_fondos.js`, 50, nueva; contra la 2.11.2 fallan 22 de las 38 que corren ahí) y un área nueva en el navegador, `fondos` (14; contra la 2.11.2 fallan 11). Issuu de verdad: guarda la página que el lector tiene dibujada, o dice que no encontró páginas; nunca más las 18 tapas (sección 11) |
| 2.11.4 | **Un 503 en las imágenes que carga la página corta el capítulo de un lote, igual que uno en la página.** La 2.11.3 guardaba el capítulo con las páginas que habían cargado (5 de 6) y no frenaba al sitio. (1) **Las imágenes de la página:** mientras un lote tiene un capítulo abierto, `webRequest` escucha también las imágenes; se anota por pestaña cada una que respondió 429 o 503, siguiendo las redirecciones. Cada marco dice ahora sus páginas y cuáles cargaron, y antes de pedirle al marco que guarde se decide con la regla del programa (una página que no cargó, o de su carpeta; un banner de otra carpeta no corta), y otra vez justo antes de guardar con las páginas medidas. El sitio queda frenado por el mismo camino (`esperaSitio`, con la espera más larga), no se escribe nada y el capítulo queda para Reintentar con "el sitio pidió esperar (HTTP 503)"; si ya estaba guardado, sigue siendo "ya estaba". Guardando de a uno se guarda lo que bajó, con el motivo, y no queda anotado. (2) **Un lector de fondo de una sola página:** el diálogo dice que muestra una por vez y que se guarda la que está a la vista. (3) **Los botones de la notificación** van por `alTocarAviso` con lo anotado al mostrarla (qué botones y de qué lote): "Mostrar la carpeta" ya no puede reintentar, Reintentar llega a la pestaña de la serie por el mismo camino que el botón del diálogo (también si estaba descartada o tiene datos de seguimiento en la dirección) y respeta el freno; se prueban disparando la acción como Chrome. (4) **El tercer intento** desde la cola, probado. (5) La cuenta regresiva vuelve a leer la espera cada segundo; el motivo lleva el código también cuando lo pide la página o el armador; 3 tapas que comparten carpeta no cuentan como el capítulo. En el programa, `pareceListado` mira primero las imágenes grandes. Una revisión adversarial (cuatro revisores, cada hallazgo con un escéptico) confirmó 24 problemas de la primera versión (cargas diferidas, adaptadores de fondo y con una carpeta por página, redirecciones, `srcset`, reintentos con otra consulta, la notificación de otro lote, pestañas descartadas, pruebas que no podían fallar); quedaron arreglados y cada uno con su prueba. **Pruebas:** 601 en Node (35 nuevas) y un área nueva en el navegador, `imagenes` (12; 10 fallan contra la 2.11.3) |
| 2.11.5 | **El desplegable que dice "Cargando…" y las páginas SVG en %.** (1) **Un desplegable de capítulos que el sitio llena recién al tocarlo** (one-piece-fans2.com, el sitio principal: "Cargando..." hasta un clic, después 1.201 capítulos): al abrir "Descargar varios capítulos", y con "Buscar de nuevo", se le manda un clic (`despertarDesplegables`), que no elige nada ni abre la lista; cuando se llena, la lista se vuelve a buscar (`buscarCapitulos`), y si no se había tocado nada, el rango sugerido va del capítulo abierto al último. Hasta la 2.11.4 el diálogo mostraba un solo capítulo y "del 1 al 1" (sección 4.21). (2) **Una página SVG con algo dibujado encima del escaneo y el ancho en %** (como el `width="100%"` de Issuu) salía achicada a la mitad (100 × 150 en vez de 200 × 300): `medidaDeSvg` toma el `viewBox`. Se encontró con la primera prueba de ese camino en un navegador. (3) **Herramientas de prueba:** `probar_sitio.js` volvió a arrancar (tenía un error de sintaxis desde la 2.11.4), con `TOCAR=1` y las puntas de la lista; `correr.sh` revisa la sintaxis de todas. **Pruebas:** 602 en Node (1 más, el tamaño del SVG) y en el navegador un área nueva, `desplegable` (3), y 1 más en `fondos` (15); contra la 2.11.4 fallan las 4. Contra el sitio real: 1201 capítulos y un lote del 1200 y el 1201. El programa 0.11.4 usa la misma regla del desplegable (sección 16.14) |
| 2.11.6 | **Encontrar las páginas** (la fase 2 de la 0.12.0, sección 4.22). (1) **El total que dice el lector** ("1 / 18", "Página 3 de 18", "18 páginas", un desplegable de páginas, `data-total`, un `aria-label`), en `detectChapter()` y `collectPages()`; si cambia, vale el mayor. (2) **Completar lo que falta**, solo si el lector dice su total o tiene "siguiente": la lista que trae la página (`data-images`, `var pages = […]`, JSON), caminar el lector (toca "Siguiente", o → y AvPág, hasta el total, y lo deja en la primera página), la secuencia del molde (`?p=`, `#page=`, con ceros), verificada con un pedido de verdad de la primera, la del medio y la última, y el listado de la carpeta de una imagen suelta. Topes: 3000 páginas, 50 números sin el total. (3) **Cargar a mano** (carpeta, total, desde, hasta) en el diálogo. (4) **El hueco** ("el lector dice 18 y encontré 12"): de a uno se guarda con " (incompleto)"; en un lote no se guarda y queda para reintentar, salvo que el intento anterior encontrara lo mismo. (5) **Un 429 o un 503 en una imagen**: 3 reintentos por imagen con lo que pida el sitio, hasta 2 minutos por espera, el freno para todo el armado, y el motivo con la imagen; una imagen que la página no pudo cargar por eso ya no corta el capítulo antes de armarlo. (6) **Una imagen cortada** (JPEG, PNG, WebP): se vuelve a pedir y, si llega igual, va anotada "cortada en el sitio". (7) **Una página de error con 200** no entra. (8) **La extensión verifica lo que arma** (las páginas, que sean imágenes, que el ZIP cierre; topes de 4 GB, 200 MB y 200:1). (9) El lote corta un capítulo después de 4 minutos **sin novedad** (antes, 4 en total). **Pruebas:** 647 en Node (eran 602) y en el navegador un área nueva, `paginas` (16), y el área `imagenes` adaptada; contra la 2.11.5 fallan 59 en Node (44 de las 45 nuevas y las 15 que cambiaron de regla) y las 16 del área `paginas`. El programa 0.12.0 usa todo esto (sección 16.19) |
| 2.11.7 | **Un 429 sin `Retry-After` en una imagen espera un minuto y frena el sitio** (sección 4.22, y al final de la 16.19). En la 2.11.6, `esperaReintento` daba 2, 4 y 8 s tanto con un 503 como con un 429, y el freno compartido del armado se ponía solo si el sitio decía cuánto: un sitio que acababa de pedir calma recibía 4 pedidos en 14 s por imagen, con cuatro obreros a la vez. Ahora `esperaReintento(intento, retryAfter, ahora, status)`: con un 429 sin cabecera (o con algo que no se entiende), `RITMO_DEFECTO.espera429` (60 s) cada vez, con el tope de `ESPERA_IMAGEN_TOPE`; con cabecera, lo que diga; con un 503, 2, 4 y 8 s, como antes. `fetchRetry` le pasa el estado y pone el freno del sitio también con un 429 sin cabecera. **Pruebas:** 653 en Node (eran 647: 5 en `test_ajustes.js`, sobre la función pura, y 1 de plomería del freno en `test_descargas.js`; 2 de `fetchRetry` cambiaron de regla). Contra la 2.11.6 fallan 4 de `test_ajustes.js` y, con `FORZAR=1`, 1 de `test_descargas.js`. El programa 0.12.1 lo toma por `generado/` |
| 2.11.8 | **Lo que quedó alrededor del 429** (sección 4.22, y al final de la 16.19). (1) **El freno en `traer` y en `desdeSvg`:** la verificación de direcciones arma un freno para todo el pedido y se lo pasa a cada `fetchRetry` (hasta la 2.11.7 cada dirección iba por su cuenta: un sitio que contestaba 429 recibía la siguiente enseguida), y la imagen que una página SVG trae por dirección se pide con el freno del armado. (2) **`ritmo.espera429` vale también para las imágenes:** `esperaReintento` recibe el ritmo y saca la espera de `normalizarRitmo(ritmo).espera429`, como el freno del lote; el service worker lo lee de `chrome.storage.local` y lo manda con el pedido (el documento offscreen no tiene `chrome.storage`), y `build` lo pasa a `loadAll`, que lo pasa a cada `fetchRetry`, a `desdeSvg` y a `traer`. Las opciones de `loadAll` y `fetchRetry` pasan a un objeto. En las opciones, un campo más en el ritmo (0 a 600 s; 60), guardado con los otros cuatro y vuelto a 60 con "Volver al de siempre"; con 0 se reintenta enseguida. Sin ritmo guardado, nada cambia. (3) **El segundo 429 sin cabecera seguido de la misma imagen corta**, con el motivo ("HTTP 429: el sitio volvió a pedir esperar, sin decir cuánto"), y pone el freno: una espera de un minuto por imagen en vez de tres. Con cabecera, hasta 3 esperas como antes; con un 503, nada cambia. **Pruebas:** 665 en Node (eran 653: 6 en `test_ajustes.js`, 6 en `test_descargas.js`, una de ellas de punta a punta contra un servidor en 127.0.0.1; 2 cambiaron de regla) y 3 más en el área `ritmo` del navegador (2 cambiaron). Contra la 2.11.7 fallan 5 de `test_ajustes.js`, 5 de `test_descargas.js` (con `FORZAR=1`) y 3 del navegador. El programa 0.12.2 lo toma por `generado/` (sin el ajuste: 60 s) |
| 2.11.9 | **La verificación de direcciones corta, y el freno pasa de un pedido al siguiente** (sección 4.22, y al final de la 16.19). (1) **La tanda corta:** cuando una dirección de `traer` se da por vencida por un 429 (el segundo sin cabecera, o las esperas de una cabecera agotadas), no se pide ninguna más de ese sitio; las que no se piden vuelven en su lugar, con `error: 'no se pidió: el sitio pidió esperar'` y `esperar: true`. Las de otro sitio siguen; un 503 agotado no corta. (2) **El freno pasa:** un `Map` por sitio en el documento offscreen (`frenoEntrePedidos`), que cada pedido toma al empezar; vencidos podados al leer y al escribir, tope de 50 sitios (`FRENO_TOPE`). El service worker no cierra el documento mientras dure (`frenoHasta` en la respuesta): antes lo cerraba al quedar sin trabajos. (3) **El diálogo** dice "no pude probar las que faltan: el sitio pidió esperar (no quiere decir que no existan)" (`esperoAlVerificar` de `completarPaginas`, que deja de probar), el aviso al guardar también, y en un lote es una espera y no un intento corto. La pestaña espera a `traerImagenes` dos esperas del tope de una imagen más. **Pruebas:** 674 en Node (eran 665: 6 en `test_descargas.js`, 3 en `test_paginas.js`; las de plomería de `traer` y `desdeSvg` miden contra el instante del freno) y 2 más en el área `paginas` del navegador. Contra la 2.11.8 fallan 6 de `test_descargas.js` (con `FORZAR=1`), las 3 de `test_paginas.js` y las 2 del navegador. El programa 0.12.3 lo toma por `generado/` (su `pagina:traer` sigue sin freno) |
| 2.11.10 | **El armado usa el freno que pasa entre pedidos** (sección 4.22, y al final de la 16.19). `loadAll` arranca con `frenoSembrado()`, como `traer` (hasta la 2.11.9, `new Map()`): lo que dejó una verificación cortada vale para el armado, y lo que pone el armado queda para la verificación siguiente. `desdeSvg` y el reintento de una imagen cortada siguen con ese mismo freno. La respuesta de `build` lleva `frenoHasta` y el service worker no cierra el documento offscreen mientras dure (sin eso, el freno del armado se perdía al cerrarse). **Pruebas:** 677 en Node (eran 674: 3 en `test_descargas.js`); contra la 2.11.9, con `FORZAR=1`, fallan las 3. El programa 0.12.4 lo toma por `generado/` |
| Programa 0.12.4 | **La verificación de direcciones del programa es el `traer` de la extensión, con su corte y su freno** (al final de la 16.19). (1) `pagina:traer` carga el `offscreen.js` generado en el proceso principal (en un contexto aparte, con un `fetch` que pide con la sesión de las páginas y el Referer): corta al primer 429 vencido de un sitio, las de otro sitio siguen, un 503 agotado no corta, y lo que falla por 429 o 503 lleva `esperar` y `status`. (2) El freno que pasa entre pedidos (`frenoEntrePedidos`, poda y tope de 50) vive en el proceso principal. (3) El armado lo recibe con el pedido y devuelve lo que puso (`frenoPuesto`). (4) `esperoAlVerificar` llega al panel de "Revisar páginas" ("no pude probar las que faltan: el sitio pidió esperar (no quiere decir que no existan)") y a la cola (una espera, no un intento corto). (5) En Ajustes, la espera ante un "esperá" sin decir cuánto (`ritmo.espera429`, 0 a 600, 60 de fábrica) y "Volver al de siempre"; va a la cola, al armado y a la verificación. **Pruebas:** 443 en `npm run prueba` (eran 432: 10 en la sección "Encontrar las páginas", que pasa a 28, y 1 en `tests/freno.js`); contra `edca39a` fallan las 11 |
| 2.11.11 | **Los links de serie y las señales de un catálogo, para el programa** (sección 4.23, y al final de la 16.19). Dos funciones nuevas en `content.js`: `linksDeSerie()` (los links de serie de la página, con su título y su tapa, en el orden de la página y sin repetir) y `detectarCatalogo()` (los candidatos a listado completo con su puntaje, la paginación con su total y su página siguiente, cuántas series hay, si la página ya es un listado y si el índice va de la A a la Z). Las usa el programa 0.12.5 por `generado/`; la extensión todavía no: no cambia nada de lo que hace. **Pruebas:** 677 en Node, sin cambios (las dos funciones se prueban en el programa, sobre páginas de verdad) |
| Programa 0.12.5 | **El catálogo del sitio, solo, completo y real** (al final de la 16.19). (1) Pegar la dirección de un sitio la analiza (150 ms después del `paste`, sin Analizar), y al abrir se usa la del portapapeles si es de un sitio conocido. (2) Cada página se clasifica antes de dibujarla (capítulo, serie, catálogo, portada o página), y desde la portada o una página cualquiera se entra sola al listado: se prueban hasta tres candidatos y gana el que trae series (el más grande). (3) El listado se lee entero (`listar`, con el bucle de la galería, `caminar`, que ahora comparten): los números de página o "Siguiente" hasta el total de la paginación, sin repetir, cortando con una página vacía, una que repite o una que no abre, con tope de 5.000 páginas. Mientras tanto, "cargando el resto · 3 de 47 páginas" con Parar; si no cierra, "se listaron 2 de 4 páginas" con Seguir. (4) Los géneros son chips que filtran el catálogo sin salir de él; el orden es el del sitio, o A-Z. (5) El botón del listado pasa a un link de texto ("El listado completo ›"), oculto en el catálogo; un sitio cuyo listado no trajo series queda anotado y no se vuelve a probar; un capítulo con número nunca salta. (6) La galería sigue una barra de solo números. **Pruebas:** 466 en `npm run prueba` (eran 443: 15 de la sección nueva "El catálogo del sitio" y 8 de `listar` en Node); contra `b4f80f7` no pasa ninguna de las 23 nuevas: 19 fallan, cada una por lo que le faltaba, y 4 no llegan a correr |

---

## 16. La galería del sitio, en el programa (0.11.0)

En el programa de escritorio, al lado de **Analizar**, el botón **Ver todo el sitio** toma la dirección pegada y arma la galería del sitio: todos los títulos de su listado, cada uno con su tapa, con buscador y filtros. No cambia la exploración por niveles: la usa por detrás. Lo que se ve es la galería y el avance, no los niveles.

El recorrido está en `programa/src/galeria.js`; lo que corre dentro de cada página, en `programa/src/pagina/galeria.js` (dos pedidos aparte, sin tocar `explorar.js`); la interfaz, al final de `programa/src/ui/ui.js`.

**El catálogo de Analizar (0.12.5) y la galería.** Desde la 0.12.5, pegar la dirección de un sitio en Analizar también lee su listado entero (el bloque "El catálogo del sitio", al final de la 16.19). Usa el mismo recorrido que la galería (`caminar`, en `galeria.js`): la misma pausa, el mismo freno y las mismas reglas para pasar de página. Pero es otra cosa:
- **No se guarda:** vive mientras está a la vista (`listar`, en memoria). No toca la galería guardada del sitio ni sus marcas.
- **Corta antes:** una sola página que repite lo ya visto alcanza (la galería espera dos), y una página vacía también corta.
- **Su tope es el de la galería, 5.000 páginas,** y no las 60 de una corrida de la galería.
- **Toma las series de `linksDeSerie`** (4.23), no las listas de la exploración.

"Ver todo el sitio" sigue igual, salvo una cosa: desde la 0.12.5 sigue una barra de solo números (16.2).

### 16.1 Por dónde empieza

Qué es cada página lo dice la exploración de siempre (`queEs`): un capítulo, una serie (su primera lista es de capítulos), un listado (tiene una lista de títulos) o nada.

- **Un listado:** arranca ahí. Salvo la portada de un sitio que trae el link a su listado completo ("Directorio", "Biblioteca"): entra a ese, como hace Analizar.
- **Un capítulo o una serie:** sube sola. Si la página trae el link al listado completo, va por ahí; si no, sube por la dirección: capítulo → serie → listado. Abre hasta 8 páginas buscando.
- **Si no llega a ningún listado:** dice "Este sitio no tiene un listado recorrible", cuántas páginas abrió, y muestra la página pegada con la exploración de siempre. No queda girando.

### 16.2 El recorrido

- **Cada página se analiza con lo mismo que usa Analizar** (el pedido `explorar`): baja hasta el final para lo que la página carga de a poco, toca "Cargar más" y "Ver más", y baja los paneles con barra propia.
- **De una página a la otra se pasa por la paginación que la exploración ya lee** (`siguiente`): el enlace con `rel="next"` o con texto "Siguiente", "Next", "›", "»". Una barra de páginas numeradas avanza si marca cuál es la siguiente (es lo habitual). Desde la 0.12.5, si no hay nada de eso, por la paginación de `detectarCatalogo` de la extensión (4.23): el número que sigue a la página que se ve. El camino por las páginas (`caminar` en `src/galeria.js`) es uno solo para la galería y para el catálogo de Analizar (al final de la 16.19).
- **Qué títulos toma de cada página:** los de la lista de títulos que da la exploración y, además, las otras tarjetas con tapa que están en el mismo bloque de la página (la grilla). La exploración agrupa los links por la forma de su dirección: en un catálogo que pone el tipo en la dirección (`/library/manga/…`, `/library/manhwa/…`) arma una lista por tipo, y un tipo con uno o dos títulos en la página no arma ninguna. Con una sola lista, la galería traía una parte chica del catálogo (ver 16.10). El bloque es el más de adentro que contiene a más de la mitad de los títulos de la lista; lo que está en otro bloque (un costado con "grupos", el menú) no entra, y tampoco los filtros ni lo que la exploración tomó por capítulos. Cada tarjeta se lee con la lectura de links de la exploración (`juntarLinks`): el nombre, el detalle y la imagen son los mismos. En un listado sin tapas se toma solo la lista.
- **Los repetidos no se duplican ni cuentan:** un título es su dirección (sin la barra final ni el `#`). Los destacados que se repiten en todas las páginas entran una vez.
- **Entre una página y la siguiente va la pausa de la cola** (1,5 s), y el freno es el mismo de la cola (sección 4.19): si el sitio pidió esperar, la galería espera antes de pedirle nada, y si una página del listado contesta 429 o 503, el sitio queda frenado para la galería y para las descargas.
- **Se para** cuando no hay más páginas, cuando dos páginas seguidas no traen ningún título nuevo (un listado que da vueltas), al llegar al tope, al cancelar, o si una página pide esperar o no abre.
- **Mientras recorre se ve el avance:** "Recorriendo el listado: 12 páginas, 284 títulos", y las tarjetas que se van sumando. **Cancelar** corta en el acto (cierra la página que estaba abierta) y deja lo juntado.
- **Se va guardando:** cada 5 páginas y al cerrar el programa. Si se cierra en el medio, al abrirlo la galería está con lo juntado, como incompleta, y se sigue desde esa página. Desde la 0.11.3, también cuando la máquina se suspende (se escribe como va, sin darla por cerrada: si la máquina vuelve, el recorrido sigue) y cuando Windows se apaga o cierra la sesión (16.13).

### 16.3 Las tapas

Se muestran, no se inventan. Cada título trae la que le puso la página, y el programa la pide con el Referer de la página del listado donde la vio (la tapa de un título de la página 7, con el de la página 7), con el mismo pedido de miniaturas de la lista de capítulos. Se piden a medida que quedan a la vista. Si una no carga, queda un recuadro con la inicial del título; si el sitio no da tapas, la galería funciona igual, con las iniciales.

### 16.4 Buscador y filtros

- **Buscador** por nombre.
- **Lo que ya tengo / lo que me falta:** ya tengo es un título del que bajaste algo con el programa (el registro) o que está en tu colección, como en las listas de títulos. "≈ parecido" no cuenta.
- **Con tapa / sin tapa:** sin tapa es el que la página no le puso imagen o cuya imagen no cargó.
- **Desaparecidas:** las que estaban y no aparecieron en el último recorrido completo.
- **Tipo e idioma,** solo si las tarjetas del sitio los dicen con todas las letras ("Manhwa", "Español"). Una sigla suelta no cuenta: "EN EMISIÓN" no es inglés.

Los filtros se combinan, y quedan guardados (`config.galeria.filtros`): al volver a abrir una galería siguen puestos. Lo escrito en el buscador, no.

### 16.5 Guardada por sitio

La galería se guarda por sitio (su origen: `https://sitio.com`), con su fecha, en `galerias.json` de la carpeta de datos. Volver a tocar **Ver todo el sitio** con cualquier dirección de ese sitio muestra la guardada, sin pedirle nada al sitio. Se recorre de nuevo solo con **Refrescar**.

- **Refrescar** recorre el listado desde el principio. Lo nuevo se suma. Lo que estaba y no apareció queda marcado como **desaparecida**, no se borra; si vuelve a aparecer, se le saca la marca.
- **Solo un recorrido que llegó al final marca desaparecidas.** Uno que se cortó (por el tope, cancelado, por el freno) no sabe qué falta: no marca nada. Al seguirlo hasta el final, sí.
- **Olvidar** borra la galería de ese sitio (pide un segundo toque). No borra ningún archivo.

### 16.6 Trabajar desde la galería

- **Tocar una tapa** abre ese título con la exploración de siempre. Un botón vuelve a la galería.
- **El título que tocás manda** (desde la 0.11.2): su nombre se pone siempre en "Serie". Si había otro escrito a mano, no se pierde: queda en un chip debajo del campo ("escrito: One Piece"), y un clic lo vuelve a poner. Hasta la 0.11.1 lo escrito a mano no se pisaba, y los capítulos del título tocado se guardaban con ese nombre. Entrando a un título desde una lista de la exploración por nivel no cambió nada: ahí lo escrito a mano sigue sin pisarse.
- **Marcar series** (la casilla de cada tapa, o "Marcar las que se ven" con los filtros puestos). Las marcas quedan guardadas: desde la 0.11.2 se escriben juntas, un segundo y medio después de la última, y antes si hace falta (al cerrar el programa, al empezar un recorrido, al pasar a otro sitio; desde la 0.11.3, también al suspenderse la máquina y al apagarse Windows).
- **Buscar lo nuevo** abre la página de cada serie marcada, de a una, con la pausa y el freno de siempre, y dice qué capítulos hay que no tenés (los posteriores al último que tenés, como en "Siguiendo").
- **Encolar lo nuevo** pone en la cola lo de todas las marcadas, cada una con su serie. Baja la cola de siempre, con su freno.

### 16.7 Topes y avisos

| | |
|---|---|
| Tope de páginas por corrida | 60 de fábrica. Se cambia en la galería, hasta 5.000, y queda guardado (`config.galeria.tope`) |
| Al llegar al tope | "Quedó incompleta: llegué al tope de N páginas por corrida y el listado sigue". Tiene lo que juntó. **Seguir desde donde quedó** continúa en la página siguiente |
| Cancelada | "Quedó incompleta: la cancelaste". Se puede seguir |
| Una página pide esperar | "Quedó incompleta: el sitio pidió esperar (HTTP 503) en la página N del listado". El sitio queda frenado; al seguir, espera el freno |
| Barra de solo números | Desde la 0.12.5 se sigue (el número que sigue). Hasta la 0.12.4: "Quedó incompleta: el listado sigue en páginas numeradas (por lo menos hasta la N), pero no tiene un enlace a la página siguiente que la exploración sepa seguir"; ese aviso queda para una barra cuyo número siguiente tampoco está |
| La página seguía creciendo al bajar | "Quedó incompleta: la página seguía cargando más títulos al bajar cuando dejé de bajar: puede faltar el final" |
| Dos páginas seguidas sin nada nuevo | Completa, y dice: "Paré porque dos páginas seguidas no traían ningún título nuevo" |
| Sin listado | "Este sitio no tiene un listado recorrible: abrí N páginas…", y la exploración de siempre |
| Tarjetas en pantalla | De a 600, con "Mostrar más": la galería de un catálogo grande tiene decenas de miles. Cada tanda se agrega al final (0.11.2), sin volver a dibujar las que ya estaban |

### 16.8 Qué no recorre, y por qué

- **Un catálogo grande entero, de una:** cada página lleva unos 6 s (lo que tarda la exploración en dejar que la página termine de armarse, más la pausa). En zonatmo.org, 12 páginas tardaron 72 s; su Biblioteca tiene unas 1.360 páginas (unos 33.000 títulos): entera son unas 2 horas y cuarto. Con el tope de fábrica (60), medido el 26-11-2026: 1.435 títulos en 5 min 28 s. Se sube el tope o se sigue de a corridas; lo juntado se va guardando.
- ~~**Una barra de páginas de solo números,** sin nada que marque la siguiente: la exploración no la sigue. La galería lee la primera página y lo dice.~~ (Lo cerró la 0.12.5: se sigue el número que sigue, de la paginación de `detectarCatalogo`. Probado con `/solo/` del sitio de la galería: las tres páginas, 8 títulos.)
- **Un listado con tapas del tamaño de una página** (250 × 600 px o más) cuyos títulos cuelgan de la dirección del propio listado (`/manga/` → `/manga/serie/`): la exploración lo toma por un capítulo (para ella esas direcciones son partes de la misma página, como las de un lector), y la galería dice que no hay listado. Con miniaturas, que es lo habitual en un catálogo, no pasa.
- **Más de 30 pantallas de un listado que carga al bajar:** la exploración baja hasta ahí. La galería queda incompleta y lo dice; no hay por dónde seguir.
- **Títulos que no son links** (se abren con JavaScript) o un listado detrás de un inicio de sesión.
- **Varios listados de un mismo sitio** (por letra, por género): recorre uno, el de la dirección pegada o el que encuentra subiendo. La galería es una por sitio.
- **En una grilla que mezcla carpetas, las tarjetas sin tapa** de las otras carpetas: lo que suma del bloque tiene que tener tapa (sin eso entrarían botones y links sueltos).
- **`www.sitio.com` y `sitio.com`** son dos sitios para la galería (se guarda por origen).

### 16.9 Datos, mensajes y archivos

- **`galerias.json`** (carpeta de datos del programa): `{ sitio: { sitio, inicio, listaIds, conTapas, fecha, refresco, paginas, estado, motivo, siguiente, titulos } }`. Cada título: `{ url, nombre, detalle, imagen, pagina, tipo, idioma, alta, vista, desaparecida, marcada }`. `pagina` es la del listado donde se vio (de ahí sale el Referer de su tapa); `vista`, el recorrido en el que apareció por última vez.
- **`config.galeria`:** `{ tope, filtros: { tengo, tapa, tipo, idioma, desaparecidas } }`.
- **Lo que pide la interfaz** (`mr.galeria` en `preload_ui.js`): `de(dirección)` (la guardada, sin recorrer), `recorrer({ url, tope, modo: 'nueva' | 'refrescar' | 'seguir' })`, `cancelar()`, `marcar({ sitio, urls, marcada })` (desde la 0.11.1 devuelve solo las direcciones que quedaron así, no la galería entera; desde la 0.11.2 no escribe el archivo en el momento: ver 16.12), `buscarNuevo(sitio)`, `encolarNuevo(sitio)`, `marcas(sitio)` (solo lo que ya tenés de cada título), `olvidar(sitio)`. El avance llega por el evento `galeria`, con los títulos que sumó cada página.
- **En la página:** `tarjetasDelListado` (las tarjetas de la grilla) y `paginasNumeradas` (si el listado sigue en páginas numeradas), en `src/pagina/galeria.js`. `scripts/generar.js` lo pone después de `explorar.js`.
- **El catálogo de Analizar (0.12.5):**
  - **En el programa:** `listar({ url, paginas, total, vistas, id, tope })` y `pararListado()` en `src/galeria.js`, por los canales `catalogo:listar` y `catalogo:parar` (`mr.catalogo` en `preload_ui.js`), con el evento `catalogo` (`{ id, paginas, total, leyendo | nuevos | terminado, detalle }`).
  - **Lo del sitio:** `config.sitios` = `{ origen: { sinCatalogo: { fecha, probados: [{ url, texto, series, error }] } } }`, por `sitio:leer` y `sitio:sin-catalogo`.
  - **El portapapeles:** `portapapeles` devuelve la dirección copiada, si es de un sitio conocido, o nada.
  - **En la página:** `catalogo` y `series` en el resultado de `explorar`, de `detectarCatalogo` y `linksDeSerie` de la extensión (4.23).
- **Constantes** (`src/galeria.js`): `TOPE_DEFECTO` 60 · `TOPE_MAX` 5.000 · `PASOS_PARA_SUBIR` 8 · `SIN_NUEVOS_PARA_CORTAR` 2 · `GUARDAR_CADA` 5 · `GUARDAR_TRAS` 1.500 ms (0.11.2: cuánto después de la última marca se escriben las marcas). En la interfaz, `GAL_TANDA` 600.
- **Cómo se dibuja la galería** (`ui.js`, desde la 0.11.2): `dibujarGaleria` arma la lista de títulos que pasan los filtros y `galCompletarTarjetas` pone las tarjetas que faltan al final. Una tarjeta del dibujo anterior que muestra lo mismo se vuelve a usar (`galFirma`: todo lo que la tarjeta dice, menos la casilla). "Mostrar más" (`mostrarMasEnGaleria`) y cada página de un recorrido (`sumarAGaleria`) agregan tarjetas sin dibujar nada de nuevo; una marca cambia solo su casilla y la cuenta.

### 16.10 Cómo se probó

**En `npm run prueba`** (313 comprobaciones en total desde la 0.11.4, en 12 min 28 s; la 0.11.3 tenía 310 en 12 min 27 s; la 0.11.2, 306 en 12 min 20 s; la 0.11.1, 292 en 10 min 42 s; la 0.11.0, 291 en 10 min 47 s, y la 0.10.4, 234). Lo que sumó la 0.11.2 está en 16.12, lo de la 0.11.3 en 16.13 y lo de la 0.11.4 en 16.14: acá abajo, lo de la 0.11.0 y la 0.11.1.

- **En Node, con un sitio de mentira** (`node tests/galeria.js`, 20 desde la 0.11.2; la 0.11.1 sumó que marcar devuelva solo las direcciones que cambió): la dirección de un título, subir por la dirección, qué es cada página, el tipo y el idioma; cómo se suman a los títulos de la exploración las otras tarjetas de la grilla; que la galería se guarde en el disco y se vuelva a leer (en las pruebas el programa no escribe nada); que un refresco cortado por el tope no marque desaparecidas y, al seguirlo hasta el final, sí; que un título que vuelve deje de estarlo; y un recorrido largo interrumpido (el programa que se cierra de golpe y el que sale ordenado).
- **Contra el sitio de prueba** (`iniciar({ galeria: true })`, un sitio por caso; 42 hasta la 0.11.1 y 52 desde la 0.11.2), por la interfaz y por el programa:
  - Un listado de 3 páginas con "Siguiente": los 10 títulos de las tres, en orden y sin repetir; se ve la galería y no la ruta, las pestañas ni la lista.
  - Las tapas: 2 pedidos de cada una (la página y el programa), el del programa con el Referer de la página del listado donde la vio; ninguna rechazada por no traerlo; y también con la grilla a más de 400 px del borde de arriba. Una que no existe: la inicial.
  - Volver con otra dirección del mismo sitio: la guardada, sin ningún pedido. Una dirección que lleva a un sitio del que ya hay galería: no la pisa.
  - Tocar una tapa (sus capítulos, su nombre como serie, y el botón para volver; con una serie escrita a mano de antes quedaba la escrita, y desde la 0.11.2 queda la del título, con lo escrito en un chip: 16.12); marcar dos series, "Buscar lo nuevo" (4 capítulos nuevos en 2 series) y "Encolar lo nuevo" (los 4 bajan por la cola); lo bajado queda marcado, y "Lo que me falta" lo saca.
  - Una sola página: termina. Un título que el sitio deja de mostrar: al refrescar queda "desaparecida" y no se borra; cuando vuelve, se le saca.
  - El buscador y cada filtro por separado (8) y combinados (5). Los filtros y el tope, guardados y puestos al volver.
  - Números de página con `rel="next"` en el que sigue: avanza por las tres. "Cargar más": los 12, no los 4 primeros. Una barra de solo números: incompleta, con el motivo. La portada de un sitio con link a su listado completo, que carga al bajar: los 15.
  - Tres destacados en todas las páginas: 15 títulos, sin duplicar y sin cortar. Un listado que da vueltas: para a la tercera página y lo dice.
  - Un catálogo que mezcla carpetas en una grilla, con dos destacados arriba en otro bloque y un bloque de "grupos" al costado: los 14 títulos en el orden de la página, de los tres tipos, y ningún grupo.
  - El tope (3 páginas: incompleta, con el motivo; "Seguir" continúa en la 4). Por la interfaz: el avance ("2 páginas, 6 títulos", con las 6 tarjetas), Cancelar (en menos de 2,5 s, sin ventanas abiertas) y, con el tope en 2, "Seguir desde donde quedó".
  - Un 503 con `Retry-After: 2` en la página 2: incompleta, con el motivo y el sitio frenado; al seguir, la página 2 se vuelve a pedir a los 2 s o más y termina.
  - Desde un capítulo: sube a su serie y de ahí al listado, sin pedir dos veces la primera página; y desde un capítulo con el link al listado completo, directo.
  - Un sitio sin listado: lo dice con esas palabras y muestra la página pegada. Un listado con tapas del tamaño de una página (el límite de 16.8): no lo recorre. Un sitio sin tapas: funciona, con las iniciales. "Olvidar", con su segundo toque.

**A mano, contra sitios de verdad** (`node tests/galeria-real.js <dirección> [tope]`: abre el programa de verdad con una carpeta de datos aparte y sin mostrar la ventana, toca "Ver todo el sitio" y cuenta lo que pasa). Todo el 25-11-2026, hora de Argentina:

| Corrida | Qué pasó |
|---|---|
| 21:09 · one-piece-fans2.com, desde un capítulo (`/manga/es/todos/1104`), tope 3 | "Este sitio no tiene un listado recorrible: abrí 5 páginas, subiendo desde la que pegaste, y ninguna es un listado de títulos", y mostró el capítulo con la exploración de siempre. El sitio no tiene un catálogo de títulos: es el lector de una serie, con los capítulos en un desplegable. No hay títulos ni tapas que juntar. Repetida a las 22:01 con el código final: lo mismo, en 25,6 s |
| 21:16 · zonatmo.org (la portada), tope 3, **como estaba antes del arreglo** | Entró sola a "Biblioteca" (`/biblioteca`): un listado de 24 títulos por página, con enlace a la siguiente. Juntó 56 títulos en 3 páginas (22 + 17 + 17), **todos manhwas**. El sitio pone el tipo en la dirección (`/library/manhwa/…`, `/library/manga/…`), la exploración arma una lista por tipo y la galería tomaba una sola. Es lo que el usuario vio como "solamente trae una pequeña parte" |
| 21:23 · lo mismo, con el arreglo | 72 títulos en 3 páginas (24 por página), de tres tipos. Tapas: 24 pedidas, 24 cargaron (las sirve el mismo sitio). Incompleta por el tope, con el motivo; se puede seguir. 23,6 s |
| 22:03 · zonatmo.org, tope 12, con el código final | 284 títulos en 12 páginas (24 por página, menos 4 que se repitieron de una página a otra), de cinco tipos: Manhwa, Manhua, Manga, Doujinshi y Novela (el idioma, el sitio no lo dice). 71,7 s: 6 s por página. Tapas: 36 pedidas, 36 cargaron; en la ventana, las 284 tarjetas, con su tapa las 20 que estaban a la vista. Incompleta por el tope. Una corrida igual a las 21:30 había dado los mismos 284 |
| 22:05 · ahira.com.ar (`/revistas/`), tope 3 | Completa: 66 títulos en 1 página (el listado no tiene más), todos con tapa; 12 tapas pedidas, 12 cargaron. Las tarjetas son solo la imagen, así que el nombre sale de la dirección ("el porteno", "babel revista de libros"). 10,8 s |
| 22:06 · comicbookplus.com, tope 3 | El sitio le contesta 403 a la página: "La página respondió HTTP 403", sin galería |

**El tamaño de la Biblioteca de zonatmo.org,** tanteado aparte con 11 pedidos sueltos (21:36): la última página con títulos está entre la 1.359 y la 1.375, o sea unos 33.000 títulos. Entera, a 6 s por página, son unas 2 horas y cuarto. Con el tope de fábrica, una corrida trae 1.440 en 6 minutos.

**Lo que encontraron estas corridas, y se arregló:**

1. La galería traía solo una parte de cada página (la lista de un tipo). Ahora toma todas las tarjetas de la grilla.
2. Desde un capítulo de one-piece-fans2.com, las 5 páginas que se abrían buscando el listado se gastaban justo al llegar a la portada. Ahora son hasta 8.
3. Las tapas no se pedían si la grilla quedaba a más de 400 px del borde de arriba: la imagen sin cargar estaba oculta de una forma que le borraba la posición, y lo que se mira para pedirla es si su lugar quedó a la vista. Apareció al correr la suite entera (con la grilla a 576 px llegaban 0 de 10; ahora, las 10).
4. La ventana del programa de prueba aparecía en la pantalla, y en la primera corrida alguien la usó y la cerró en el medio. Ahora esas pruebas abren el programa sin mostrar la ventana.

**Lo que la 0.11.0 dejó sin probar** lo cubrió la 0.11.1 al día siguiente (16.11): la galería con decenas de miles de títulos en pantalla, una corrida real con el tope de fábrica, "Seguir desde donde quedó" y "Buscar lo nuevo" contra un sitio real, y el programa empaquetado. Lo que la 0.11.1 dejó a su vez lo cerró la 0.11.2 (16.12), donde está la lista de lo abierto como queda hoy: un 429 o un 503 que mande un sitio por su cuenta, y una corrida de horas de verdad contra un sitio real.

### 16.11 La 0.11.1: lo que había quedado sin probar (26-11-2026)

Todo el 26-11-2026, hora de Argentina.

**La galería con un catálogo grande** (`node tests/galeria-grande.js [títulos] [carpetas de la colección]`, nuevo; no es parte de `npm run prueba` porque mide tiempos, y con la máquina cargada cambian). Arma una carpeta de datos aparte con una galería ya guardada de 33.000 títulos en 1.375 páginas (el tamaño de la Biblioteca de zonatmo.org: `galerias.json` pesa 10,8 MB), una colección de 1.540 carpetas (300 son de títulos de la galería y 20 se llaman parecido) y un registro de 120 capítulos, y abre el programa de verdad sin mostrar la ventana. Las tapas las sirve el sitio de prueba: no le pide nada a internet. Sale con 1 si algo de lo que se hace a mano tarda más de un segundo.

| Qué | 0.11.0 (07:11) | 0.11.1 (07:36) |
|---|---|---|
| "Ver todo el sitio": abrir la galería guardada | 628 ms | 730 ms |
| Tapas pedidas al abrir | 20 de 33.000 (las que quedan a la vista) | 20 de 33.000 |
| Escribir en el buscador ("luna": 1.650 de 33.000) | 35 ms | 33 ms |
| Cada filtro (ya tengo, me falta, tipo, sin tapa, desaparecidas) | de 12 a 44 ms | de 11 a 39 ms |
| **Marcar una serie** | **723 ms** | **72 ms** |
| **"Marcar las que se ven"** (98 series) | **604 ms** | **55 ms** |
| **"Desmarcar todas"** | **623 ms** | **66 ms** |
| "Mostrar 600 más", la primera vez | 73 ms | 48 ms |
| "Mostrar 600 más", con 6.000 tarjetas a la vista | 287 ms | 492 ms |
| Escribir en el buscador con 6.000 tarjetas a la vista | 58 ms | 48 ms |
| Ponerse al día cuando termina una bajada | 537 ms | 400 ms |
| "Volver a la galería" | 619 ms | 516 ms |
| Memoria de la ventana | 45 MB | 54 MB |

Lo que no está en negrita no cambió de una versión a la otra: la diferencia es lo que varía de una corrida a la siguiente.

**Lo que encontró, y se arregló:** marcar una serie tardaba de 0,6 a 0,7 s por casilla. Cada marca devolvía la galería entera, con lo que ya tenés de cada uno de los 33.000 títulos vuelto a mirar contra la colección. Ahora `marcar` devuelve solo las direcciones que cambió y la interfaz las cambia en la galería que ya tiene: menos de 0,1 s. Lo demás ya contestaba en menos de un segundo y no se tocó. Lo que más pesa al abrir (medio segundo) es mirar, título por título, si en la colección hay una carpeta de nombre parecido; "Mostrar 600 más" vuelve a dibujar todas las tarjetas y por eso crece con cada tanda (para llegar a un título lejano está el buscador).

**Una corrida real con el tope de fábrica** (07:18, `SEGUIR=6 NUEVO=2 node tests/galeria-real.js https://zonatmo.org/ 60`; las dos variables son nuevas):

| Paso | Qué pasó |
|---|---|
| "Ver todo el sitio", con el tope en 60 | 1.435 títulos en 60 páginas (24 por página, menos 5 que se repitieron), en 5 min 28 s: 5,5 s por página. Todos con tapa; de las 24 pedidas cargaron 24. Siete tipos: Manhwa, Manhua, Manga, Doujinshi, Novela, Webtoon y Cómic. Incompleta por el tope, con el motivo |
| "Seguir desde donde quedó", con el tope en 6 | 144 títulos más, ninguno repetido, en 31 s: 1.579 en 66 páginas. Otra vez incompleta por el tope |
| Marcar 2 series y "Buscar lo nuevo" | Abrió la página de cada una (16,5 s en total) y dijo "Hay 139 capítulos nuevos en 2 series" (31 y 108: con una carpeta de datos vacía todos son nuevos), con el botón "Encolar lo nuevo (139 capítulos)" a la vista. No se tocó: no se bajó nada |

**El programa empaquetado.** `npm run instalador` arma `programa/dist/Manga-Reader-Instalador-0.11.1.exe` (116 MB; 41 s). Del paquete que ese instalador copia (`dist/win-unpacked`), a las 07:37: la prueba de humo (`"Manga Reader.exe" --humo`) dio "HUMO OK"; `app.asar` trae `src/galeria.js`, `src/pagina/galeria.js` y un `generado/pagina.js` con los dos pedidos de la galería. Y la sección de la galería de `prueba.js`, corrida sola contra ese ejecutable (`--prueba --pruebas=<carpeta>`, 07:37, 3 min 18 s), dio lo mismo que sola contra el programa sin empaquetar: 41 de sus 42 comprobaciones y ningún error en la consola (la que falta necesita lo que bajan las secciones anteriores de la suite; cuál era y cómo quedó, en el punto 3 de 16.12). No se instaló: el instalador es el mismo de la 0.10.4, que sí se instaló y se probó instalado (sección 11).

**Las suites, con el repositorio como quedó.** Las de navegador de la extensión no se habían vuelto a correr desde la 2.11.4 (la extensión no cambió); se corrieron de nuevo, de a una:

| Suite | Comprobaciones | Tardó | Empezó |
|---|---|---|---|
| Programa: `npm run prueba` | 292 | 10 min 42 s | 07:25 |
| Programa, la galería en Node: `node tests/galeria.js` | 16 | menos de 1 s | 07:52 |
| Extensión en Node: `bash tests/correr.sh` | 601 | 10 s | 07:52 |
| Extensión en el navegador, las 14 secciones de siempre: `SOLO=shadow node tests/e2e.js` | 174 | 4 min 40 s | 07:40 |
| `SOLO=iframes,cola,insignia node tests/e2e_211.js` | 28 | 2 min 10 s | 07:45 |
| `SOLO=ritmo,espera node tests/e2e_211.js` | 18 | 1 min 18 s | 07:47 |
| `SOLO=orden,adaptadores,carpeta,pegar,teclado,menores node tests/e2e_211.js` | 52 | 1 min 9 s | 07:48 |
| `SOLO=fondos node tests/e2e_211.js` | 14 | 48 s | 07:50 |
| `SOLO=imagenes node tests/e2e_211.js` | 12 | 1 min 19 s | 07:50 |

Todas en verde.

### 16.12 La 0.11.2: cerrar lo que quedó de la galería (26-11-2026)

Siete puntos que la 0.11.1 dejó abiertos o a medio decir. De cada uno: qué pasaba, qué quedó y con qué se comprobó. Todo el 26-11-2026, hora de Argentina, en Windows 11 (10.0.26200) con Electron 45.4.1. `npm run prueba` quedó en **306 comprobaciones, en 12 min 20 s** (eran 292, en 10 min 42 s). Sin dependencias nuevas.

**1. Cada marca escribía `galerias.json` entero.** El archivo es la galería completa de cada sitio: con 33.000 títulos pesa 10,8 MB. Medido a las 09:05 sobre el código de la 0.11.1, contando las escrituras del programa: marcar diez series de a una fueron **10 escrituras y 107,7 MB**.

- **Ahora** las marcas se guardan juntas: una sola escritura, un segundo y medio después de la última marca (`GUARDAR_TRAS`, en `src/galeria.js`). Cada marca nueva vuelve a empezar la cuenta.
- **Se escribe antes, sin esperar,** cuando esperar puede perder algo: al cerrar el programa (`alSalir`, que ya guardaba un recorrido en curso; también al tocar "Cerrar y abrir de nuevo con el proxy", que sale sin pasar por el aviso de salida), al empezar un recorrido y al pasar a otro sitio (abrir su galería, marcar, buscar lo nuevo o encolar en él). Cualquier otra escritura de la galería (cada 5 páginas de un recorrido, al terminarlo, al olvidar una) lleva también las marcas que esperaban.
- **En Node** (`node tests/galeria.js`, 4 nuevas; cuentan cada `fs.writeFileSync` sobre el archivo, no su tamaño): diez marcas seguidas, 0 escrituras mientras se marca y 1 a 1,5 s de la última, con las diez en el disco; otras diez y salir enseguida, 1 escritura en ese momento y ninguna después, y al abrir de nuevo están las veinte; al empezar un recorrido, lo que esperaba se escribe antes de pedirle nada al sitio; al pasar a otro sitio, se escribe lo del anterior.
- **Sobre el programa de verdad** (`node tests/galeria-grande.js`, que ahora mira el proceso principal por el inspector de Node y anota cada escritura de `galerias.json`), a las 10:13, con la galería de 33.000 títulos: diez marcas de a una, **0 escrituras mientras se marcaba y 1 en total (10,8 MB)**, con las diez en el disco. Otras diez y cerrar la ventana en el acto: el programa salió a los 164 ms, sin haber escrito ninguna antes de cerrar, y en `galerias.json` están las veinte. Sobre el instalado (10:44), lo mismo: salió a los 159 ms, con las veinte.
- **Lo que no cubre:** si el programa muere sin cerrarse (desde el administrador de tareas, un corte de luz) dentro del segundo y medio que sigue a una marca, esa marca se pierde. Antes no se perdía, a costa de escribir 10,8 MB por casilla.

**2. "Mostrar 600 más" volvía a dibujar todas las tarjetas.** Con cada tanda tardaba más.

- **Ahora** agrega las que siguen al final (`mostrarMasEnGaleria`) y no toca las que ya estaban.
- **Comprobación** (`node tests/galeria-grande.js`; antes de cada toque guarda los nodos de las tarjetas que hay y después los compara uno por uno con los que quedaron):

| "Mostrar 600 más" con… | 0.11.1 (09:05) | 0.11.2 (10:13) | 0.11.2 instalada (10:44) |
|---|---|---|---|
| 600 tarjetas a la vista | 59 ms | 25 ms | |
| 3.000 | 220 ms | 28 ms | |
| 5.400 | 497 ms | 39 ms | |
| **6.000** | **420 ms** | **37 ms** | **46 ms** (lo pedido: menos de 200) |
| Tarjetas que ya estaban y siguen siendo el mismo nodo | 0 de 6.000 | 6.000 de 6.000 | 6.000 de 6.000 |

- En `npm run prueba`, con la tanda achicada a 4: quedan las 10 tarjetas, las 4 que estaban son los mismos nodos y el botón se va.
- **De paso, la casilla de una tapa:** marcar una serie también volvía a dibujar toda la grilla. Con 600 tarjetas no se nota, pero con 6.600 a la vista cada casilla tardaba medio segundo (490 y 563 ms, medido a las 09:16 con el arreglo de arriba ya puesto). Ahora una marca cambia la casilla de esas tarjetas y la cuenta de marcadas, sin dibujar nada más: **19 ms** al marcar y 17 al desmarcar. En `npm run prueba`: "Marcar las que se ven", una casilla y "Desmarcar todas" dejan las casillas y la cuenta bien, y las tarjetas son los mismos nodos.

**3. El paquete había dado 41 de 42 y no estaba dicho cuál fallaba.** Era "y trae marcado lo que ya tenés bajado o en tu colección (Alfa y Beta, que ya se bajaron)": daba "ninguno marcado".

- **No era de la galería ni del ejecutable: era de la prueba.** Esa comprobación espera que Alfa y Beta estén bajados, y los baja la sección "Bajar capítulos", al principio de la suite. La sección de la galería corrida sola no los tenía. Contra el programa sin empaquetar falla igual: la misma copia recortada dio ese "ninguno marcado" el 25-11 a las 22:24 (y desde las 21:06, en las cinco corridas sueltas de esa noche). Con la suite entera no falla. El paquete y el instalado no tienen nada distinto ahí.
- **Ahora la sección se basta sola:** si Alfa y Beta no están bajados, los baja ella y al terminar los saca del registro. Con la suite entera no cambia nada.
- **`node tests/seccion.js`** (nuevo) corre esa sección sola: arma la copia recortada en una carpeta temporal y abre el programa con `--prueba --pruebas=<esa carpeta>`. Con `--ejecutable="<…>\Manga Reader.exe"` la corre contra el instalado o el empaquetado. **53 de 53** (las 52 de la sección y "sin errores en la consola"), las tres veces: contra el programa de desarrollo a las 09:20 (5 min 1 s) y a las 15:16 (con el código final, 5 min 44 s), y contra el instalado a las 10:28 (5 min 1 s).

**4. El instalador, instalado.** Se pudo instalar en esta máquina: se comprobó antes de tocar el código (09:01, con el de la 0.11.1). La tabla con cada paso, sus horas y los pasos a mano están en la sección 11, "Programa 0.11.2: el instalador, instalado". En resumen: el instalador de la 0.11.2 se armó a las 10:27 (116 MB, 39 s) y se instaló en silencio a las 10:28, en una máquina sin nada del programa. Sobre el instalado: la prueba de humo, la sección de la galería (53 de 53, 10:28 a 10:33), los botones del aviso apretados de verdad (4 de 4, 10:43), la galería con 33.000 títulos (10:44) y la corrida de 300 páginas (7 de 7, 10:45 a 11:09). Se desinstaló a las 15:16, y Windows quedó como estaba.

- **Lo que apareció en el camino:** las dos primeras corridas de los avisos sobre el instalado fallaron (2 de 4 y 0 de 4) porque la pantalla estaba apagada, y así Windows no muestra avisos. No era del programa. La prueba ahora lo dice con esas palabras, y espera a que el aviso anterior se vaya antes de esperar el siguiente (sección 11).

**5. Desde la galería, el título que tocás manda.** Si en "Serie" había quedado un nombre escrito a mano, al tocar una tapa no se pisaba (la regla de la exploración), y los capítulos de ese título se guardaban con el nombre viejo.

- **Ahora,** al tocar una tapa, el nombre de ese título se pone siempre en "Serie", como puesto por el programa (`serieDelTitulo`, en `ui.js`).
- **Lo escrito a mano no se pierde:** queda en un chip debajo del campo ("escrito: One Piece"). Un clic lo vuelve a poner, como escrito a mano, y el chip se va. Mientras no se use, sigue ahí aunque se toquen más tapas. Si antes de tocar otra tapa se escribe otro nombre a mano, el chip pasa a ser ese. Sin nada escrito a mano, no hay chip.
- **Desde la exploración por nivel no cambió nada:** entrar a un título desde una lista sigue sin pisar la serie escrita a mano (`proponerSerie`, sin tocar).
- **Comprobación** (`npm run prueba`, 5 en la sección de la galería): sin nada escrito, la serie es la del título y no hay chip; con "A mano" escrito, tocar otra tapa deja "Barco" en el campo y el chip "escrito: A mano"; el clic en el chip repone "A mano" y lo saca; vale cada vez, y el chip sigue después de dos tapas más; con "A mano" escrito, entrar a un título por la lista de la exploración lo deja como está, sin chip. La comprobación de la 0.11.0 que decía lo contrario ("con una serie escrita a mano, tocar una tapa no la pisa") se reemplazó por estas.

**6. Un 429 o un 503 en medio de un listado, con el proxy.** Estaba probado con el sitio de prueba contestando el 503 en la página 2 de 3. No con el proxy (un 503 o un 429 de verdad, delante del sitio) ni lejos del principio.

- **Comprobación** (`npm run prueba`, 4 nuevas; el programa usa el proxy como con `MR_PROXY`, y el proxy corta una vez el pedido de la quinta página de un listado de doce):
  - **503 con `Retry-After: 2`, por la interfaz:** la galería corta ahí y lo dice ("Quedó incompleta: el sitio pidió esperar (HTTP 503) en la página 5 del listado. Tiene lo que se juntó hasta ahí (12 títulos en 4 páginas)"), con los 12 títulos de las cuatro primeras páginas y el sitio frenado entre 1 y 2 s. El proxy contestó `1 2 3 4 5 (503)`.
  - **Al tocar "Seguir desde donde quedó":** espera el freno, vuelve a pedir la quinta a los 2 s o más del 503 y llega al final: 36 títulos, 36 distintos; los 12 primeros son los mismos y en el mismo orden. El proxy contestó `1 2 3 4 5 (503) 5 6 7 8 9 10 11 12`: las cuatro primeras no se volvieron a pedir.
  - **429 sin cabecera:** corta igual, con su motivo y los 12 títulos, y el sitio queda frenado un minuto (entre 55 y 60 s al mirarlo).
  - **Al retomar con el freno puesto:** a 1,5 s no le había pedido nada al sitio. La prueba le saca el freno para no esperar el minuto; ahí vuelve a pedir la quinta y termina: 36 títulos, 36 distintos, los 12 primeros iguales.
- No hizo falta cambiar el programa: se comportó así de entrada.

**7. Una corrida larga.** `node tests/galeria-larga.js` (nuevo; con `EJECUTABLE=` se corre contra el instalado). El sitio de prueba sirve un catálogo de 300 páginas con 12 títulos cada una (3.600, todos distintos, con "Siguiente"). El programa de verdad lo recorre sin mostrar la ventana, con el tope en 400 (no se alcanza) y con sus pausas de siempre.

- **La primera corrida falló** (09:32 a 09:56, programa de desarrollo). Terminó completa, sin repetir ni perder títulos y con cada página pedida una vez, en 23 min 31 s (12,8 páginas por minuto). Pero la ventana terminó con 71,3 MB, **2,47 veces** los 28,9 MB del principio.
- **Por qué:** con cada página del listado, la galería se volvía a dibujar entera: en 300 páginas, las mismas 600 tarjetas unas 250 veces. Medido aparte (entre las 10:03 y las 10:08, cada caso en un programa nuevo): 100 tarjetas suman 7,4 MB al proceso de la ventana, y 600, 27,1 MB; dibujar las 600 dos veces, 30,7 MB. Cada redibujo deja algo que el proceso no devuelve.
- **El arreglo, en dos partes** (`ui.js`). Mientras recorre, cada página agrega al final las tarjetas de sus títulos (las que entran en las 600 que se muestran) en vez de volver a dibujar (`sumarAGaleria`). Si la página trae un tipo o un idioma nuevo, la galería sí se dibuja entera, porque cambian los filtros que se ofrecen. Y cuando se dibuja entera (al terminar el recorrido, al volver a ella, al ponerla al día después de una bajada), se vuelven a usar las tarjetas que no cambiaron. Con la primera parte sola, 60 páginas daban 1,97 veces (10:03); con las dos, 1,67 (10:12).
- **La corrida con el arreglo, sobre el programa instalado** (10:45:15 a 11:09:02):

| | |
|---|---|
| Terminó | Completa, sin motivo de corte: 300 páginas de 300, con el tope en 400 |
| Tardó | **23 min 38 s: 12,7 páginas por minuto** (4,73 s por página: la pausa de la cola y lo que tarda cada página en armarse) |
| Títulos | 3.600, con 3.600 direcciones distintas, en el orden del catálogo: ninguno repetido ni perdido |
| Pedidos | Cada una de las 300 páginas, una vez y en orden |
| **Memoria de la ventana** (su proceso) | 28,6 MB al principio, 53,1 MB al final: **1,86 veces**. A lo largo del recorrido se quedó entre 46,5 y 48,9 MB desde la página 50 (cuando ya están las 600 tarjetas) hasta la 275 |
| Su JavaScript solo | 0,8 MB al principio y 2,7 MB al final (3,4 veces): son los 3.600 títulos, 550 bytes cada uno |
| La misma galería, abierta de nuevo desde el disco | 55,7 MB el proceso y 2,5 MB el JavaScript: el final del recorrido usaba 0,95 y 1,07 veces eso. No se fue juntando nada |
| Al cerrar | Salió a los 135 ms. `galerias.json` (1,3 MB, escrito 60 veces: cada 5 páginas y al terminar) tiene los 3.600 |
| Ventanas | Ninguna página quedó abierta |

- **Qué memoria se mide.** "La memoria de la ventana" es la de su proceso, la que muestra el administrador de tareas: ahí están su dibujo y su JavaScript. El JavaScript solo arranca casi vacío (0,8 MB) y crece con el catálogo mismo: con 3.600 títulos pasa del doble sin que sobre nada. Por eso la prueba compara también contra la misma galería recién abierta: eso es lo que dice si algo se juntó en el camino.
- **Es un recorte:** 24 minutos y 300 páginas contra un catálogo servido en esta máquina, sin internet de por medio y sin un sitio que tarde o cambie entre una página y otra.

**Las suites, con el repositorio como quedó.** La extensión no cambió: sus suites de navegador no se volvieron a correr (las últimas, el mismo día de 07:40 a 07:50, en 16.11).

| Suite | Comprobaciones | Tardó | Empezó |
|---|---|---|---|
| Programa: `npm run prueba` | 306 (eran 292) | 12 min 20 s | 10:14 |
| Lo mismo, sobre lo commiteado (`304ebbc`, sin cambios en la copia de trabajo) | 306 | 12 min 18 s | 15:52 |
| Programa, la galería en Node: `node tests/galeria.js` | 20 (eran 16) | 4,4 s (las nuevas esperan el segundo y medio de las marcas) | 15:17 |
| La sección de la galería, sola: `node tests/seccion.js` | 53 | 5 min 44 s | 15:16 |
| Lo mismo, sobre el instalado | 53 | 5 min 1 s | 10:28 |
| Los botones del aviso, sobre el instalado | 4 | 1 min 24 s | 10:43 |
| `npm run proxy-abierto` (se tocó la salida por su botón) | 4 | 9 s | 10:26 |
| `node tests/galeria-grande.js` (33.000 títulos) | 14, y nada de lo que se hace a mano pasa de 1 s | | 10:13, y sobre el instalado a las 10:44 |
| `node tests/galeria-larga.js`, sobre el instalado | 7 | 23 min 47 s | 10:45 |
| Extensión en Node: `bash tests/correr.sh` | 601 | 12 s | 10:48 |

Todas en verde.

**Lo que estaba abierto:**

- ~~La sección de la galería contra el paquete daba 41 de 42, sin decir cuál fallaba~~ (punto 3: era de la prueba).
- ~~El instalador no se había instalado~~ (punto 4).
- ~~"Mostrar 600 más" redibuja todas las tarjetas~~ (punto 2).
- ~~Al tocar una tapa, una serie escrita a mano de antes no se pisa~~ (punto 5).
- ~~Un 429 o un 503 en medio de un listado, más allá de la página 2 y con el proxy~~ (punto 6).
- ~~Un recorrido de más de 66 páginas~~ (punto 7, con un catálogo de prueba).

**Lo que sigue abierto:**

- **Un 429 o un 503 que mande un sitio por su cuenta.** Los de estas pruebas los pone el proxy o el sitio de prueba: dicen qué hace el programa con esa respuesta, no qué manda un sitio cuando de verdad se satura.
- **Una corrida de horas de verdad.** La de 300 páginas es un recorte: 24 minutos contra un catálogo servido en esta máquina. La Biblioteca de zonatmo.org son unas 1.360 páginas y más de dos horas; contra un sitio real, lo más largo sigue siendo 66 páginas (16.11).
- **`npm run avisos` contra el programa de desarrollo** no se volvió a correr después de cambiar `avisos.js` y `clic-aviso.ps1`: solo se corrió contra el instalado (10:43, 4 de 4).
- **Instalar con el asistente** (en otra carpeta, para todos los usuarios) no se probó: la 0.11.2 se instaló en silencio, como la 0.10.4. Está anotado en la sección 11, "No probado", "De la 0.10.4 (el programa)".

**Lo instalado es lo commiteado:** el paquete de las 10:27, sobre el que se corrió todo lo del punto 4, es igual a `72ffc15` (comparado archivo por archivo a las 15:52 y a las 16:05; el método y el resultado, en la sección 11, "Programa 0.11.2").

### 16.13 La 0.11.3: la galería se guarda al suspenderse la máquina y al apagarse Windows (05-12-2026)

Lo que la 0.11.2 dejó como opcional (guardar al suspenderse la máquina) y lo que quedaba abierto de los avisos. Horas de Argentina, Windows 11 (10.0.26200), Electron 45.4.1. Sin dependencias nuevas. `npm run prueba` quedó en **310 comprobaciones** (eran 306: las 4 nuevas de `tests/galeria.js`).

**Qué pasaba.** Lo de la galería que todavía no estaba en el disco (las marcas del último segundo y medio, y lo leído en un recorrido desde la última escritura, que es cada 5 páginas) se escribía al salir, con `before-quit`. Dos casos no pasaban por ahí:

- **La máquina se suspende y no vuelve** (se queda sin batería): el programa muere sin cerrarse. Medido con la 0.11.2 (el paquete que había quedado en `dist/win-unpacked`, con `node tests/suspender.js`, a las 08:36): un recorrido suspendido en la página 3 que muere ahí no deja nada en el disco, y al abrir el programa "Ver todo el sitio" empieza de cero y vuelve a pedir las páginas 1 a 3.
- **Windows se apaga, se reinicia o cierra la sesión** con el programa abierto: en Windows eso no avisa con `before-quit` (lo dice la documentación de Electron). Con la 0.11.2, una marca hecha justo antes no se escribía.

**Ahora** (`src/galeria.js`, `src/main.js`):

- **Al suspenderse** (`powerMonitor`, evento `suspend`), `alSuspender` escribe ya lo que esperaba, y nada más: las marcas, y un recorrido en curso tal como va ("recorriendo", con la página por la que sigue). Si la máquina vuelve, el recorrido sigue como si nada. Si no vuelve, al abrir el programa `leer()` lo deja como incompleta ("el programa se cerró en medio del recorrido") y "Seguir desde donde quedó" sigue desde esa página. Sin nada esperando, no escribe: con un catálogo grande, `galerias.json` pesa 10,8 MB.
- **No es `alSalir`,** que era lo propuesto: esa función marca como incompleta un recorrido en curso, y al despertar la galería diría "el programa se cerró en medio del recorrido" mientras sigue recorriendo.
- **Al apagarse Windows** (evento `session-end` de la ventana) se llama a `alSalir`, lo mismo que al salir: ahí el programa sí se cierra.

**Comprobación:**

- **En Node** (`node tests/galeria.js`, 4 nuevas; quedan 24): marcar dos y suspenderse, 1 escritura en ese momento y ninguna después; sin nada esperando, ninguna. Un recorrido retenido en la página 8: al suspenderse, 1 escritura con "recorriendo", 7 páginas, 14 títulos y la 8 como siguiente, y el recorrido sigue en curso; si la máquina no vuelve, al abrir queda incompleta con esas 7 páginas y se puede seguir; si vuelve, termina completa, con las 9 páginas pedidas una sola vez.
- **Que las de Node ven el arreglo:** con un `alSuspender` que no hace nada fallan 3; con uno que hace lo mismo que `alSalir`, 1 (la del recorrido: queda "incompleta" en el disco mientras sigue).
- **Con el programa de verdad** (`node tests/suspender.js`, nueva, 7; no es parte de `npm run prueba`, tarda un minuto; con `EJECUTABLE=` se corre contra el instalado). Abre el programa sin mostrar la ventana, con una carpeta de datos aparte, y le hace llegar los eventos desde su proceso principal, por el inspector de Node. Recorre un catálogo de 12 páginas y se suspende en la 3, cuando todavía no hay nada en el disco: queda escrito "recorriendo", con 3 páginas y 18 títulos. Después mata el proceso, como una máquina que se quedó sin batería: al abrirlo de nuevo la galería está, incompleta, con esas 3 páginas, y "Seguir desde donde quedó" pide de la 4 a la 12 y termina con los 72 títulos en su orden. Marcar dos y suspenderse: 1 escritura en ese momento y ninguna en los 2,5 s siguientes; suspenderse otra vez sin nada esperando: ninguna. Marcar otra y apagar Windows (`session-end`): 1 escritura, con las tres. **Contra el paquete de la 0.11.2, 4 fallas** (las tres escrituras y la galería al abrir de nuevo).
- **Lo que no cubre:** la máquina no se suspendió de verdad ni se apagó Windows: los eventos se le hicieron llegar al programa. Que Windows los mande a tiempo depende de Electron y de Windows. Y si el programa muere sin suspenderse ni cerrarse (desde el administrador de tareas, o un corte de luz con la máquina prendida), se sigue perdiendo lo mismo que en la 0.11.2: las marcas del último segundo y medio y lo leído desde la última escritura del recorrido.

**`npm run avisos` contra el programa de desarrollo,** que la 0.11.2 había dejado abierto: se corrió desde cero (`npm run avisos:limpio`) a las 09:05, **4 de 4**; el primer aviso salió en pantalla y se apretó al primer intento. Al terminar, `npm run avisos:limpiar` dejó Windows en "estado limpio".

**La pantalla, otra vez.** En la segunda vuelta (abajo), la prueba de avisos contra el programa de desarrollo del clon falló tres veces seguidas, de 10:07 a 10:20: 2 de 4, 0 de 4 y 0 de 4, siempre con "NO APARECIÓ EN PANTALLA: el aviso existe … pero sin lugar en la pantalla". No era el programa: la máquina llevaba 55 minutos sin que nadie la tocara (la última entrada, a las 09:16; `GetLastInputInfo`), y con corriente la pantalla se apaga a los 30. La sesión no estaba bloqueada y Windows decía que aceptaba avisos (`SHQueryUserNotificationState`: 5). Lo que se probó, en orden:

- **Reubicar el puntero un píxel y devolverlo** (`Cursor.Position`, lo que dice la 0.11.2): la pantalla se prendió y salieron los dos primeros avisos, pero se volvió a apagar antes del tercero (2 de 4). Reubicar el puntero no cuenta como uso: la inactividad seguía en 55 minutos.
- **Pedirle a Windows la pantalla prendida** (`SetThreadExecutionState` con `ES_DISPLAY_REQUIRED`, lo que hace un reproductor de video), solo y después junto con el puntero: 0 de 4 las dos veces. No prende una pantalla que ya estaba apagada.
- **Una entrada de verdad:** el mouse se mueve un píxel y vuelve con `SendInput`. La inactividad volvió a 0 s, y la corrida siguiente (10:21) dio **4 de 4**. Quedó como `programa/tests/prender-pantalla.ps1`, para correr antes de la prueba de avisos (dice cuánto hacía que la máquina estaba sin usarse, o "NO SE PUDO" si Windows no aceptó el movimiento).

**De paso, el `.gitignore`:** los archivos locales de las herramientas del editor salieron del `.gitignore` del proyecto. Los cubre el archivo de ignorados global de la máquina (`core.excludesFile`), comprobado con `git check-ignore -v`, también en subcarpetas.

**Las suites, dos veces.** La primera vuelta, en el repositorio, con el código ya commiteado (`69f9658`) y la copia de trabajo sin cambios antes y después. La segunda, en un clon nuevo de GitHub, sacado después de subir `69f9658`, con las dependencias instaladas de cero (`npm ci`) y su propio instalador.

| Suite | Comprobaciones | Primera vuelta (repositorio) | Segunda vuelta (clon de GitHub) |
|---|---|---|---|
| Extensión en Node: `bash tests/correr.sh` | 601 | 08:38, 8 s | 09:41, 9 s |
| Programa: `npm run prueba` | 310 | 08:39 a 08:51, 12 min 27 s | 09:42 a 09:54, 12 min 23 s |
| Extensión en el navegador, las 14 secciones de siempre: `SOLO=shadow node tests/e2e.js` | 174 | 08:52, 4 min 36 s | 09:54, 4 min 35 s |
| `e2e_211.js`, de a una tanda: `iframes,cola,insignia` · `ritmo,espera` · `orden,…,menores` · `fondos` · `imagenes` | 28 · 18 · 52 · 14 · 12 | 08:56 a 09:03, 6 min 36 s | 09:59 a 10:05, 6 min 33 s |
| `node tests/suspender.js` | 7 | 09:03, 1 min 3 s | 10:06, 1 min 3 s |
| `node tests/galeria-grande.js` (33.000 títulos) | 14 | 09:04 ("Mostrar 600 más" con 6.000: 44 ms) | 10:07 (50 ms) |
| `npm run avisos:limpio` (los botones del aviso, desde cero) | 4 | 09:05, 1 min 23 s | 10:21, 1 min 22 s (antes, las tres corridas que fallaron por la pantalla: arriba) |
| `node tests/galeria-larga.js` (300 páginas) | 7 | Sobre el instalado, 09:16 a 09:40 (sección 11) | Programa de desarrollo del clon, 10:32 a 10:56: completa, 3.600 títulos, 23 min 29 s, la ventana de 28,5 a 52,7 MB (1,85 veces) |
| Sobre el instalado: humo, `seccion.js`, `suspender.js`, galería grande, avisos | 53 · 7 · 14 · 4 | 09:08 a 09:16 (sección 11) | 10:23 a 10:31 (sección 11) |

Todas en verde, salvo las tres corridas de avisos de la segunda vuelta con la pantalla apagada, que se repitieron con la pantalla prendida y dieron 4 de 4.

**Lo que estaba abierto:**

- ~~`npm run avisos` contra el programa de desarrollo~~ (4 de 4, arriba).
- ~~Guardar al suspenderse la máquina~~ (lo opcional de la 0.11.2).

**Lo que sigue abierto:**

- **La suspensión y el apagado de Windows de verdad:** ver "Lo que no cubre", arriba.
- **Un 429 o un 503 que mande un sitio por su cuenta,** y **una corrida de horas de verdad contra un sitio real** (como en 16.12).
- **Instalar con el asistente** (en otra carpeta, para todos los usuarios): la 0.11.3 también se instaló en silencio. Está en la sección 11, "No probado", "De la 0.10.4 (el programa)".

### 16.14 La 0.11.4: un pedido que llega tarde, cortar mientras busca las páginas y el desplegable que dice "Cargando…" (05-12-2026)

Lo que salió de cerrar lo que quedaba abierto: dos comprobaciones que faltaban, y lo que encontraron. Horas de Argentina, Windows 11 (10.0.26200), Electron 45.4.1. Sin dependencias nuevas. `npm run prueba` quedó en **313 comprobaciones** (eran 310).

**Un pedido de la interfaz que llega con su ventana ya cerrada.** Corriendo sola la sección de cancelar y reintentar (16:36), al final, el proceso principal mostró `Error occurred in handler for 'registro:leer': TypeError: Object has been destroyed`. La interfaz había pedido el registro justo cuando se cerraba su ventana, y `atender` comparaba quién lo mandaba con `ui.webContents`, que en una ventana ya destruida rompe. No se veía nada (la ventana ya no estaba), pero el error quedaba en el registro del proceso, y no había salido en ninguna corrida anterior. Ahora, con la ventana destruida, contesta "Pedido de una ventana desconocida", como a cualquier ventana que no es la interfaz. Comprobación nueva, al final de `prueba.js` porque cierra la interfaz (con `--prueba` el programa sigue abierto sin ella): le pasa el pedido al manejador tal cual lo registró `atender`. Con la 0.11.3: "rompió: Object has been destroyed".

**Cortar un intento mientras busca las páginas** (la 0.10.4 lo había dejado sin comprobación propia, sección 11, "No probado"). El sitio de prueba suma `lento.paginas`: la página `/leer/lento-5/` agrega sus imágenes después de cargar, como un sitio dibujado con JavaScript, y mientras está retenida no les contesta. Así la página abre (el evento `load` no espera imágenes que todavía no existen) y el programa queda en "buscando páginas": con las imágenes sin cargar, `collectPages` mide cada una con un tope de 8 s. Ahí se cancela y se reintenta: la ventana del intento viejo se cierra en menos de 2 s, el nuevo sale y queda un solo PDF entero. **Que la comprobación ve lo que tiene que ver:** sin la línea que hace fallar el pedido a la ventana apenas se cierra (`wc.once('destroyed', alCerrar)` en `pedir`), se queda colgada ("La cola no terminó a tiempo", a los 3 min 30 s) y las otras cuatro de cortar pasan igual. Era lo único que cubría esa línea.

**El desplegable que dice "Cargando…"** (sección 4.21: one-piece-fans2.com lo llena recién con un clic). El explorador usa la misma regla que la extensión 2.11.5: antes de juntar los links lo despierta y espera hasta 10 s a que se llene, también en un capítulo abierto, que es donde suele estar (`explorar`, en `src/pagina/explorar.js`; `generar.js` saca `despertarDesplegables`, `CARGANDO_RE` y `opcionesDeLaPagina` de `content.js`). En el sitio de prueba, `/perezosa/leer/NN`, armado como el real. Comprobación nueva en "Capítulos con href hash y listas ocultas": la lista por número trae los 12, cada uno con su dirección, y la página no navegó. Sin la regla: "sin la lista por número (titulos 4)".

**Las páginas SVG con el ancho en %** (sección 4.18): el armador del programa es el `offscreen.js` de la extensión, que `generar.js` copia, así que el arreglo de la 2.11.5 (`medidaDeSvg`) llega igual.

**`tests/seccion.js` corre una sección a elección:** `galeria` (la de siempre, si no se dice ninguna), `cortar` ("Cancelar y reintentar en medio de una bajada") o `capitulos` ("Capítulos con href hash y listas ocultas"). La sección de cortar sola tarda 35 s.

**Las suites, dos veces.** La primera vuelta, en el repositorio, con el código ya commiteado (`1380cca`). Mientras corría se escribía esta documentación: la copia de trabajo cambió solo en los `.md`, nada que lean las pruebas ni que vaya en el paquete. La segunda, en un clon nuevo de GitHub, sacado después de subir `1380cca`.

| Suite | Comprobaciones | Primera vuelta (repositorio) | Segunda vuelta (clon de GitHub) |
|---|---|---|---|
| Extensión en Node: `bash tests/correr.sh` | 602 | **602 de 602** (17:09, 10 s, con la sintaxis de las herramientas de prueba) | **602 de 602** (21:05, 10 s) |
| Programa: `npm run prueba` | 313 | **313 de 313**, en 12 min 28 s | **313 de 313**, en 12 min 30 s |
| Extensión en el navegador, las 14 secciones de siempre: `SOLO=shadow node tests/e2e.js` | 174 | **174 de 174**, en 4 min 32 s | **174 de 174**, en 4 min 35 s |
| `e2e_211.js`, de a una tanda: `iframes,cola,insignia` · `ritmo,espera` · `orden,…,menores` · `fondos` · `imagenes` · `desplegable` | 28 · 18 · 52 · 15 · 12 · 3 | **28 · 18 · 52 · 15 · 12 · 3**, todas, en 6 min 43 s las seis tandas | **28 · 18 · 52 · 15 · 12 · 3**, todas, en 6 min 42 s las seis tandas |
| `node tests/suspender.js` | 7 | **7 de 7** (1 min 4 s) | **7 de 7** (1 min 3 s) |
| `node tests/galeria-grande.js` (33.000 títulos) | 14 | **14 de 14**. "Mostrar 600 más" con 6.000 a la vista: 42 ms; cerrar enseguida después de marcar: salió a los 159 ms, con las veinte | **14 de 14**. "Mostrar 600 más" con 6.000 a la vista: 41 ms; cerrar enseguida después de marcar: salió a los 167 ms, con las veinte |
| `node tests/seccion.js cortar` · `capitulos` | 7 · 15 | **7 de 7** (33 s) · **15 de 15** (24 s) | **7 de 7** (34 s) · **15 de 15** (24 s) |
| `npm run avisos:limpio` (los botones del aviso, desde cero; antes, `prender-pantalla.ps1`) | 4 | **4 de 4** (1 min 23 s) | **4 de 4** (1 min 23 s) |
| `probar_sitio.js` contra one-piece-fans2.com (el desplegable) | — | 1.201 capítulos, del 1 al 1201 (el desplegable decía "Cargando..."); guardar: 56 de 58 páginas, 2 de publicidad | Lo mismo: 1.201 capítulos, del 1 al 1201; guardar: 56 de 58 páginas |
| Instalado en otra carpeta: humo, `seccion.js` (galería, cortar, capítulos), `suspender.js`, galería grande, avisos | 54 · 7 · 15 · 7 · 14 · 4 | humo OK · **54 · 7 · 15 · 7 · 14 · 4**, todas (sección 11) | humo OK · **54 · 7 · 15 · 7 · 14**; avisos, **1 de 4** con el acceso directo del de desarrollo puesto y **4 de 4** con Windows limpio (sección 11) |
| `node tests/galeria-larga.js` (300 páginas) | 7 | **7 de 7**, 23 min 30 s (sobre el instalado; la primera corrida se cortó desde afuera: sección 11) | **7 de 7**, 23 min 30 s (sobre el instalado del clon) |

**Resumen de las dos vueltas:** al final pasó todo. En el camino fallaron dos corridas, ninguna por el código de la 0.11.4:

- **La galería larga de la primera vuelta se cortó desde afuera.** Sobre el instalado, a las 18:04:24, iba por la página 186 de 300 cuando se cortó la sesión de la terminal que la había lanzado; en ese mismo segundo el recorrido dejó de avanzar. Repetida con el mismo instalador, de 20:40 a 21:04: 7 de 7.
- **Los botones del aviso, sobre el instalado del clon: 1 de 4 la primera vez, 4 de 4 con Windows limpio.** El `Electron.lnk` que dejó la prueba de avisos del programa de desarrollo tenía el mismo identificador de avisos que el instalado, y Windows le mandó a él los clics (sección 11, "Programa 0.11.4"). La prueba falló por el procedimiento (faltaba `npm run avisos:limpiar` entre las dos), pero deja ver una limitación que ya estaba desde la 0.10.4: con el programa de desarrollo y el instalado en la misma máquina, los botones del aviso pueden ir a parar al que no corresponde. Quedó en "Lo que sigue abierto", con el arreglo propuesto.

Al terminar, el programa no quedó instalado (ni en la carpeta de siempre ni en las dos de prueba) y Windows quedó sin nada de sus avisos ("estado limpio", `limpiar-avisos.ps1 -Mirar`, con los tres ejecutables: el instalado, el de desarrollo del repositorio y el del clon).

**Lo que estaba abierto y se cerró:**

- ~~Cortar un intento mientras busca las páginas~~ (arriba).
- ~~Una página SVG con texto o trazos encima, sin prueba~~ (sección 11, "Lo que sumó la 2.11.5": la prueba encontró que con el ancho en % salía achicada).
- ~~El desplegable de capítulos del sitio real ya cargado~~ (sección 11, "Prueba en el sitio real").
- **Instalar en otra carpeta:** probado (sección 11, "Programa 0.11.4").

**Lo que sigue abierto:**

- **Instalar para todos los usuarios,** y el asistente con sus pantallas: pide permisos de administrador (la confirmación de Windows), que desde las pruebas no se puede aceptar.
- **La suspensión y el apagado de Windows de verdad** (16.13), **un 429 o un 503 que mande un sitio por su cuenta,** y **una corrida de horas de verdad contra un sitio real** (16.12).
- ~~**El programa de desarrollo y el instalado en la misma máquina:** usan el mismo identificador de avisos, y en la segunda vuelta los botones del aviso del instalado fueron a parar al de desarrollo (sección 11, "No probado", "De la 0.10.4 (el programa)"). Arreglo propuesto: un identificador distinto para el de desarrollo.~~ Resuelto el 07-12-2026: el de desarrollo tiene su propio identificador, y en el mismo caso el instalado dio 4 de 4 ([16.17](#1617-el-identificador-de-avisos-aparte-para-el-programa-de-desarrollo-07-12-2026)).

### 16.15 La 0.12.0, fase 0: los finales de línea (06-12-2026)

La 0.12.0 del programa viene por fases; la extensión pasa a la 2.11.6 con la fase 2, que toca `content.js`. La fase 0 no cambia nada de lo que hacen la extensión ni el programa: ordena cómo guarda git los archivos. Horas de Argentina, Windows 11 (10.0.26300), Git 2.42.0 para Windows con su bash (`GNU bash 5.2.15, x86_64-pc-msys`).

**Qué pasaba.** El repositorio no tenía `.gitattributes`, y en esta máquina git convierte los finales de línea (`core.autocrlf=true`): guardaba los archivos de texto en LF y, al sacarlos, los escribía en CRLF. Pero en la carpeta de trabajo casi todo estaba en LF (388 de los 390 archivos de texto: las herramientas de edición los escriben así), de modo que un clon nuevo no tenía los mismos bytes que la carpeta de donde salía. Por eso en la segunda vuelta de la 0.11.4 los dos paquetes del programa se compararon normalizando los finales de línea (20 de 20 iguales así, ninguno byte a byte). `git ls-files --eol` daba **390 archivos `i/lf`** y 44 binarios (`i/-text`).

**Qué quedó.**

- **`.gitattributes` en la raíz**, con `-text` para `programa/**`, para las carpetas de la extensión (`manga-reader-ext*/**`, todas las versiones) y para todo lo demás (pruebas, documentación, notas): git guarda cada archivo tal cual está en disco y no lo convierte al sacarlo, tenga `core.autocrlf` lo que tenga. Sin esa última línea quedaban en LF las pruebas de `tests/` y la documentación de la raíz, y la comprobación pedida (ningún `i/lf` en todo el repositorio) no daba vacía.
- **Los 390 archivos de texto, en CRLF**, en el índice y en disco, en un commit solo (`ab7e357`). **El contenido no cambió:** `git diff --ignore-cr-at-eol` de ese commit no tiene ningún bloque salvo el del `.gitattributes`, y sacando los CR cada archivo da el mismo hash que en el commit anterior (390 de 390).
- **Desde `ab7e357`, comparar contra un commit anterior muestra archivos enteros cambiados**, con todos sus renglones, por los finales de línea. Es esperado y no es contenido. Para ver solo el contenido: `git diff --ignore-cr-at-eol <commit anterior> <commit>`. Para saber de qué commit viene un renglón sin que aparezca este: `git blame --ignore-rev ab7e357 <archivo>`.
- **`tests/correr.sh` empieza por ahí** (`46ee6b7`): si un archivo de texto, versionado o nuevo y no ignorado, está en LF o mezclado, falla y dice cuál. Probado con un archivo LF de mentira (falla y lo nombra) y sin él (pasa).
- **Bash de Git lee bien los `.sh` en CRLF:** se probó un script con `set -e`, `if`, `for` y una comparación de texto, y `correr.sh` mismo. El clon de la segunda vuelta de la 0.11.4 ya había corrido `correr.sh` en CRLF.
- En la sección 11, "No probado", los dos ítems de la prueba de avisos (`npm run avisos` y los avisos con la pantalla apagada) salieron de la lista de la galería a una propia, "De las pruebas del programa".

| `git ls-files --eol` | Índice | Disco | Atributo | Archivos |
|---|---|---|---|---|
| Antes (`b43d07f`) | `i/lf` | `w/lf` | (ninguno) | 388 |
| | `i/lf` | `w/crlf` | (ninguno) | 2 (`programa/src/pagina/explorar.js` y `programa/tests/sitio.js`) |
| | `i/-text` | `w/-text` | (ninguno) | 44 (imágenes e íconos) |
| Después (`ab7e357`) | `i/crlf` | `w/crlf` | `-text` | 391 (los 390 y el `.gitattributes`) |
| | `i/-text` | `w/-text` | `-text` | 44 |

`git ls-files --eol | Select-String 'i/lf|i/mixed'`, en PowerShell: **ninguna línea**.

**Con qué se comprobó.**

- **Un checkout limpio:** con el commit hecho, se sacó todo del índice y se volvió a sacar de HEAD (`git rm --cached -r -q .` y `git reset --hard HEAD`, que obliga a git a reescribir cada archivo). Los 435 quedaron iguales byte a byte a como estaban, `git status` y `git diff` vacíos, y cada archivo del disco igual a su objeto del índice, sin filtros.
- **Un clon nuevo**, con `core.autocrlf=true`: los mismos 435 archivos, byte a byte, y `git status` vacío.
- **Las suites, sobre lo commiteado (`46ee6b7`):**

| Prueba | Resultado | Tiempo |
|---|---|---|
| `bash tests/correr.sh` (empieza por "Finales de línea OK") | 602 de 602 | 11 s |
| `npm run prueba` | 313 de 313 | 12 min 32 s |
| Extensión en el navegador: `SOLO=shadow node tests/e2e.js` | 174 de 174 | 4 min 46 s |
| `node tests/e2e_211.js`, una tanda por vez: `iframes,cola,insignia` · `ritmo,espera` · `orden,…,menores` · `fondos` · `imagenes` · `desplegable` | 28 · 18 · 52 · 15 · 12 · 3 (128) | 6 min 41 s |
| `npm run instalador`, desde `46ee6b7` (la carpeta de trabajo sin nada sin commitear fuera de los `.md`, antes y después) | armado (116 MB) | 42 s |
| Instalado en otra carpeta (`/currentuser /S /D=…`) y `--humo` | HUMO OK | 13 s + 1 s |
| Sobre el instalado: `tests/seccion.js` galería · cortar · capítulos | 54 · 7 · 15 | 5 min 1 s · 34 s · 24 s |
| Sobre el instalado: `suspender.js` · `galeria-grande.js` | 7 · 14 | 1 min 2 s · 15 s |
| Sobre el instalado: los avisos con sus botones apretados de verdad (`--prueba --avisos`, después de `prender-pantalla.ps1`) | 4 de 4 | 1 min 30 s |
| Sobre el instalado: `galeria-larga.js` (300 páginas de 12 títulos) | 7 de 7 (3600 títulos, la ventana de 29,5 a 51,3 MB) | 23 min 50 s |
| Desinstalado, `limpiar-avisos.ps1` y `-Mirar` con el instalado y el de desarrollo | "NADA DEL PROGRAMA: estado limpio", sin carpeta, clave, menú Inicio ni escritorio | 15 s + 5 s |

**El paquete, igual al commit byte a byte:** los 13 archivos de `src/` que lleva el `app.asar` son los de `46ee6b7` sin ninguna diferencia (ninguno "igual salvo los finales de línea"), y los 6 de `generado/` son los que `generar.js` acababa de sacar de la extensión. El instalado contra el `app.asar` de `dist/`: 20 de 20 iguales byte a byte. En la 0.11.4 los dos paquetes solo coincidían normalizando los finales de línea; con `-text`, la carpeta de trabajo, el commit y un clon tienen los mismos bytes, y lo que se arma desde cualquiera de ellos es igual.

**Lo que sigue abierto.**

- **Un archivo nuevo escrito en LF** queda en LF: algunas herramientas de edición crean los archivos así, y git ya no lo arregla (eso es justamente `-text`). Hay que pasarlo a CRLF antes de commitearlo; `correr.sh` lo avisa.
- **Las versiones viejas de la extensión** cambiaron sus finales de línea (no su contenido): la regla de no tocarlas es por su código, que sigue igual.
- **Un bash que no sea el de Git para Windows** (Linux, WSL) no lee un `.sh` en CRLF (`$'\r': command not found`): para correr `correr.sh` en otra máquina hace falta el bash de Git o pasarlo antes a LF.

### 16.16 La 0.12.0, fase 1: no perder trabajo (07-12-2026)

Que un capítulo cortado, roto o con páginas de menos no pase por bajado, y que lo que ya llegó no se vuelva a pedir. Horas de Argentina, Windows 11 (10.0.26300), Electron 45.4.1. Sin dependencias nuevas. El código está en `a95e816`. `npm run prueba` quedó en **381 comprobaciones** (eran 313).

**Qué pasaba.**

- **Saltear miraba solo el nombre.** Si había un archivo con el nombre del capítulo, o cualquiera con su número en la carpeta de la serie, contaba como bajado: un CBZ cortado por un corte de luz, uno dañado o uno con páginas de menos se salteaba para siempre.
- **Lo que salía con páginas de menos tenía el mismo nombre que uno entero.** La cola decía "incompleto", pero en la carpeta no había forma de distinguirlo, y no quedaba en el registro.
- **Lo escrito no se volvía a leer:** un archivo que quedaba distinto de lo que se armó (un disco que falla, una escritura cortada) pasaba por bueno.
- **Reintentar empezaba de cero:** borraba lo escrito y volvía a pedir todas las páginas, también las que ya habían llegado bien.
- **No se medía el espacio libre:** un disco lleno daba un error de escritura en medio de un capítulo.

**Qué quedó.**

1. **Contar → escribir → verificar → nombres y crudo**, en ese orden, en cada capítulo (`bajar`, en `src/main.js`):
   - **Contar:** las páginas que tendría que tener son las elegidas a mano o, si no, las juntadas más las que la página no llegó a cargar. Si el sitio declara un total, se usa (`r.total`); eso lo trae la fase 2.
   - **Verificar:** cada archivo se vuelve a leer del disco y tiene que dar el mismo SHA-1 que lo que armó el armador; además, el CBZ con el CRC de cada entrada, el PDF con su índice y su cantidad de páginas, y la carpeta de imágenes con la cabecera de cada una. Mientras tanto la cola dice "verificando lo escrito…".
   - **Recién después** se ponen los nombres finales y se borra el crudo. Si la verificación falla, el archivo queda con " (incompleto)", el crudo se conserva y la cola dice qué pasó ("la verificación falló: Roto 0007.cbz no quedó igual a lo que se armó").
2. **" (incompleto)" en el nombre**, puesto de fábrica (se apaga en Ajustes): lo que sale con páginas de menos, o sin pasar la verificación, se llama `Serie 0012 (incompleto).cbz`, con el sufijo antes de la extensión. Saltear lo reconoce como ese capítulo pero no lo da por bajado, y cuando se completa se renombra sin el sufijo. Con el sufijo apagado queda con su nombre, anotado como incompleto en el registro, y saltear tampoco lo da por bajado.
3. **El crudo** (`src/crudo.js`): cada página que llega bien se guarda en `cache/<sitio>/<serie>/<capítulo>/` de la carpeta de datos antes de seguir (lo hace `armador_antes.js`, que envuelve el `fetch` del armador). Un reintento, un corte de red o una pausa por espacio no vuelven a pedir lo que ya está ahí, y la cola lo dice ("6 páginas · 5 ya estaban bajadas"). Se borra cuando el capítulo sale entero y verificado; si no, se conserva. **Al abrir el programa** se borra el crudo que no se usa hace más de 30 días, salvo el de un capítulo en la cola o incompleto; la cola no arranca hasta que termina ese barrido, así que nunca corre en medio de una descarga. En las pruebas, el crudo va a una carpeta temporal.
4. **Saltear lee el archivo entero** (`src/integridad.js`, sin dependencias): el CBZ con el CRC de cada entrada, el PDF con su índice, la carpeta con la cabecera de cada imagen y, si el archivo lo escribió el programa, con las páginas que anotó el registro. Uno roto, corto o marcado no cuenta. Va formato por formato: si el CBZ está entero y el PDF roto, se baja solo el PDF. Lo que no sabe revisar (un CBR, un ZIP64, entradas cifradas) cuenta como que está. Lo ya verificado queda en `verificados.json` de la carpeta de datos (`src/verificados.js`), con su tamaño y su fecha: mientras no cambien, no se vuelve a leer (en Google Drive, leer un archivo es bajarlo entero). Se escribe un rato después del último cambio y al cerrar, al suspenderse la máquina y al apagarse Windows; en las pruebas no se lee ni se escribe.
5. **Revisar carpeta**, en la barra de "lo que ya está" de una serie y en cada serie del Historial: lee cada archivo de la serie (en la carpeta de descargas, en tu colección y en las carpetas atadas a mano) y lista los rotos, cortos e incompletos, con **Bajar lo que falta** (de a uno o todos) y **Marcar incompleto**. **Revisar todo de nuevo** lee también lo ya verificado que no cambió. Se puede cancelar en el medio.
6. **Bajar lo que falta** (una reparación): vuelve a abrir el capítulo (con la dirección del registro o la del `ComicInfo.xml` del CBZ), pone en el crudo las páginas que el archivo ya tiene enteras, baja el resto, escribe el nuevo con un nombre de paso (" (reparando)"), lo verifica y recién ahí reemplaza al viejo, en su misma carpeta y con su mismo nombre (sin el sufijo si salió entero); el viejo va a la papelera de Windows. Si el nuevo tampoco sale entero, el viejo se saca solo si no tiene más páginas que el nuevo. Las páginas del archivo viejo se reusan solo si se sabe cuál es cada una: lo escribió el programa, desde esa misma dirección, el capítulo sigue teniendo las mismas páginas y se sabe cuáles le faltaban. No se reusan las de un PDF (sus imágenes no siempre son las originales) ni las de uno marcado incompleto a mano.
7. **Al bajar con saltear**, un archivo roto con el nombre del capítulo, o marcado " (incompleto)", se reemplaza de la misma forma. Uno roto con otro nombre (en tu colección, por ejemplo) no se toca: el nuevo queda en la carpeta de descargas.
8. **El espacio libre** (`fs.statfs`), en la carpeta de destino y en la de datos (la del crudo), al empezar cada capítulo y cada 10 páginas. Con menos del mínimo (500 MB de fábrica; se cambia en Ajustes, y con 0 no se mide), la cola queda **en pausa**: el capítulo en curso se corta ahí y su renglón dice "pausado por espacio · quedan … libres en D:\ (el mínimo es 500 MB) · corté en la página 10 de 30: lo bajado quedó guardado y no se vuelve a pedir". Arriba de la cola aparecen **Seguir** (vuelve a medir: si alcanza, sigue donde quedó) y **Seguir igual** (no mide hasta que se vacíe la cola). Lo que se encola con poco espacio queda en la cola, en pausa y con el aviso. Con el programa fuera de la vista, además, un aviso de Windows y el ícono titilando. Cancelar levanta la pausa.
9. **Ajustes**, un apartado del panel Guardar: el sufijo, el mínimo de espacio libre y el crudo, con su tamaño y **Borrar el crudo** (que tampoco toca el de lo que está en la cola o quedó incompleto).
10. **Cancelar y Reintentar.** Cancelar no corta un capítulo que ya está verificando lo escrito: ya no le falta nada por bajar, y cortarlo ahí dejaría archivos con el nombre de paso. Reintentar, con saltear o en una reparación, ya no borra lo escrito: el intento nuevo lo mira por dentro, se queda con lo entero y reemplaza lo incompleto recién cuando lo nuevo sale verificado. Sin saltear borra como antes. En los dos casos, lo ya bajado sale del crudo.
11. **El registro anota también lo incompleto:** cada entrada suma `esperadas`, `faltan`, `incompleto` y `archivos` (por formato: la ruta, las páginas, si salió incompleto y cuáles le faltaron). En la lista de capítulos, lo incompleto cuenta como que falta ("Con páginas de menos: 1 (cuenta como que falta)"), y no entra en "ya lo bajaste".

**Con qué se comprobó.**

- **`tests/integridad.js`** (Node, 33 comprobaciones; corre dentro de `npm run prueba` y también sola, con `node -e "require('./tests/integridad').solo()"` desde `programa/`): ZIP, CBZ y PDF armados a mano, sanos y estropeados de cada forma (un byte cambiado, cortados, sin el final, una fila del índice corrida, un `startxref` que no lleva al índice, una página de error en lugar de un PDF, un ZIP64, entradas cifradas, un CBR); la carpeta de imágenes con un salto en la numeración y con una dañada; lo ya verificado (no se vuelve a leer si no cambió, sí si cambió el tamaño o la fecha, y con "de nuevo"; se recuerda entre una apertura y otra); el crudo (guardar, leer, contar, lo que ocupa, el barrido que respeta lo protegido, y que fuera de su carpeta no lee ni escribe).
- **La sección "(0.12.0) No perder trabajo" de `prueba.js`** (34 comprobaciones; sola, `node tests/seccion.js trabajo`: 36 con lo de la interfaz y el final, en 1 min 54 s), contra capítulos del sitio de prueba que cuentan cada pedido del armador (`/leer/np-<caso>-N/`). Las cinco del plan:
  1. **A un capítulo de 6 le falta una página** (la 4.ª le da 404 al armador), en PDF y CBZ: los dos salen con " (incompleto)"; el registro lo anota con la que falta, la lista no lo da por tenido y el historial lo cuenta; quedan 5 en el crudo. Al reintentar con el sitio sano, el armador pide solo la 4.ª, los dos salen enteros y sin el sufijo, y el crudo se borra.
  2. **Un CBZ de 10 cortado a mano** (sin el 40 % del final): "Revisar carpeta" lo da por roto, dice cuántas páginas quedaron enteras y de dónde se bajó; "Bajar lo que falta" pide solo las que no estaban enteras y lo deja entero, con el mismo nombre y en el mismo lugar; una segunda revisión no lo vuelve a leer, y "Revisar todo de nuevo" sí.
  3. **Se corta la conexión** en las últimas 5 de 10 páginas: queda incompleto, y lo que llegó, en el crudo; al reintentar con la red de vuelta, de la 1 a la 5 ningún pedido, y sale entero.
  4. **El espacio** (los MB libres se simulan desde la prueba; sin simular, toda la suite mide el disco de verdad): lo que se encola con 100 MB libres queda en pausa sin pedirle nada al sitio; "Seguir" sin espacio sigue en pausa, y con espacio lo baja. Un capítulo de 30 se corta en la página 10 y, al seguir, de la 1 a la 10 no se vuelven a pedir. "Seguir igual" baja con poco espacio, y cuando la cola se vacía se vuelve a medir.
  5. **Saltear con cuatro archivos:** el entero se saltea; uno roto con su nombre, uno entero pero marcado " (incompleto)" y uno roto con otro nombre, no. Los dos primeros quedan reemplazados por los nuevos; el de otro nombre no se toca.

  Y además: **la verificación que falla** (un byte del CBZ cambiado en el disco justo después de escribirlo: queda con el sufijo, así en el registro y con su crudo; al reintentar sale entero sin pedirle nada al sitio); el sufijo apagado; "Marcar incompleto" (saltear lo baja entero, sin reusar sus páginas, y le saca el sufijo); el barrido de los 30 días y "Borrar el crudo"; el mínimo de espacio (lo que no es un número queda en 500, también el cuadro vacío; tope de un millón; con 0 no se mide); y la interfaz: Ajustes en el panel Guardar, la pausa con sus dos botones, y "Revisar carpeta" desde el Historial, con "Bajar lo que falta" desde el panel.
- **En "Lo que ya está",** los archivos de prueba pasaron a ser un PDF, un CBZ y una imagen de verdad (antes eran una "x"): saltear ahora los lee por dentro. Y el botón "Revisar carpeta" en la barra.
- **Mutantes:** cinco cambios de una línea, cada uno apaga una parte, con la sección corrida contra cada uno (un script aparte, que no quedó en el repositorio, cambia la línea, corre `seccion.js trabajo` y devuelve el archivo comprobando que quede igual byte a byte). Los cinco fallan:

| Lo que se apaga | Dónde | Resultado |
|---|---|---|
| El crudo: el armador nunca lee lo ya bajado | `armador_antes.js` | 7 fallas (1 min 55 s): cada reintento y cada reparación vuelven a pedir todas las páginas ("pedidas de nuevo: 1,2,3,4,5,6") |
| Saltear lee el archivo (queda mirando solo el nombre) | `queFalta` | 2 fallas (1 min 54 s): el `Roto 0002.cbz` cortado sale "ya estaba" y queda roto |
| Contar (todo sale como entero) | `bajar` | la prueba se corta en la primera (5 s): al PDF que le falta una página no le pone " (incompleto)" |
| Medir el espacio | `faltaEspacio` | 2 fallas y la prueba se corta (1 min 23 s): con 100 MB libres baja igual ("No llegó: la pausa por espacio") |
| Verificar lo escrito | `verificar` | 4 fallas (1 min 50 s): el CBZ con un byte cambiado sale "listo" y se borra su crudo; además, lo verificado deja de anotarse y la revisión siguiente lo vuelve a leer |

- **Las suites, sobre lo commiteado (`a95e816`):**

| Prueba | Resultado | Tiempo |
|---|---|---|
| `bash tests/correr.sh` (empieza por "Finales de línea OK") | 602 de 602 | 10 s |
| `npm run prueba` | **381 de 381**: las 313 de antes, 33 en Node, 34 de la sección nueva y 1 en "Lo que ya está" | 14 min 23 s |
| `npm run instalador`, desde `a95e816` (la carpeta de trabajo sin nada sin commitear fuera de los `.md`, antes y después) | armado: 116 MB, SHA-256 `e6e0bd5b480586b3…` | 42 s |
| El paquete contra el commit | los 16 archivos de `src/`, iguales byte a byte (ninguno "igual salvo los finales de línea"); los 6 de `generado/`, iguales a lo que `generar.js` acababa de sacar de la extensión | — |
| Instalado en otra carpeta (`/currentuser /S /D=…`) y `--humo` | código 0, "Manga Reader 0.12.0"; HUMO OK, con 64 botones (eran 57: los 7 nuevos de Ajustes, la pausa y Revisar carpeta) | 12 s + 1 s |
| Sobre el instalado: `tests/seccion.js` trabajo · cortar · galería | **36 · 7 · 54**, todas | 1 min 54 s · 34 s · 5 min 1 s |
| Sobre el instalado: `suspender.js` (la fase tocó lo que pasa al suspenderse y al apagarse Windows: ahora se escribe también lo verificado) | **7 de 7** | 1 min 2 s |
| Los avisos con sus botones apretados de verdad: el de desarrollo, el instalado y otra vez el de desarrollo, sin limpiar entre una y otra (16.17) | **4 · 4 · 4** | 1 min 26 s · 1 min 26 s · 1 min 27 s |
| El paquete instalado contra el de `dist` | 23 de 23 iguales byte a byte, y el `app.asar` entero igual | — |
| Desinstalado, `limpiar-avisos.ps1` con los dos ejecutables y `-Mirar` | "NADA DEL PROGRAMA: estado limpio": sin carpeta, clave de desinstalación, menú Inicio, escritorio ni `Electron.lnk` | 16 s + 3 s |

El detalle, hora por hora, en la sección 11 ("Programa 0.12.0, fase 1"). Las pruebas de la extensión en el navegador no se corrieron: la fase no tocó la extensión.

**Lo que sigue abierto.**

- **El total que declara el sitio:** hoy se cuentan las páginas juntadas más las que la página no llegó a cargar. Si el sitio dice "30 páginas" y la página muestra 25 sin avisar, sale como entero. Es la fase 2.
- **En Google Drive, verificar un archivo es bajarlo entero** la primera vez (lo verificado se recuerda mientras no cambie).
- **Un PDF incompleto no reusa sus páginas:** se completa con lo que haya en el crudo, y lo demás se vuelve a pedir.
- **No se probó contra un sitio real con la red cortada ni con un disco lleno de verdad:** la red se corta en el sitio de prueba y el espacio se simula.
- **El aviso de Windows de la pausa por espacio** no se vio en pantalla: en las pruebas los avisos no se muestran, y `--avisos` prueba solo el de fin de cola.

### 16.17 El identificador de avisos aparte para el programa de desarrollo (07-12-2026)

Lo que la segunda vuelta de la 0.11.4 dejó abierto (16.14), en su propio commit (`00a0000`).

**Qué pasaba.** El programa de desarrollo (`npm start`) y el instalado usaban el mismo identificador de avisos de Windows (`ar.mangareader.programa`). La prueba de avisos del de desarrollo deja en el menú Inicio un `Electron.lnk` con ese identificador, que apunta a su `electron.exe`; con dos accesos directos del mismo identificador, Windows le mandaba al de desarrollo los clics del aviso del instalado. El 05-12-2026 la prueba de avisos del instalado dio 1 de 4 por eso, y con Windows limpio antes, 4 de 4 (sección 11, "Programa 0.11.4").

**Qué quedó.**

- El de desarrollo usa `ar.mangareader.programa.desarrollo` cuando no está empaquetado (`app.isPackaged`); el instalado conserva `ar.mangareader.programa`, que es el `appId` del instalador. A quien ya lo tenía instalado no le cambia nada.
- `tests/limpiar-avisos.ps1` borra lo de los dos identificadores: los accesos directos, las claves de los botones, el ajuste de avisos de cada uno y lo que haya quedado en el centro de notificaciones.
- La prueba de avisos dice al arrancar con qué identificador corre, y limpia el centro de notificaciones con ese.

**Con qué se comprobó** (sobre lo commiteado, `a95e816`, que lleva `00a0000`; "No molestar" apagado, `Unrestricted`, y la pantalla prendida antes de cada prueba con `prender-pantalla.ps1`):

| Hora | Qué | Resultado |
|---|---|---|
| 06-12, 23:42 a 23:46 | `npm run avisos` (el de desarrollo, con `00a0000`), con "No molestar" puesto (`AlarmsOnly`) | **0 de 4:** Windows no mostró ningún aviso ("NO APARECIÓ el aviso"). Era la configuración de Windows, no el programa: no se tocó, y se esperó a que se apagara sola |
| 07-12, 08:30 | El modo de los avisos (`ToastNotificationManager.GetDefault().NotificationMode`) | `Unrestricted` |
| 08:32:38 a 08:34:05 | `npm run avisos` (el de desarrollo), desde cero | **4 de 4**, con `ar.mangareader.programa.desarrollo` ("acceso directo creado al arrancar: Electron.lnk"). Después, `npm run avisos:limpiar` borró ese acceso directo, la clave de los botones y el ajuste de ese identificador; `-Mirar`: "estado limpio" |
| 08:49:09 a 08:50:35 | Otra vez, **sin limpiar después**: queda su `Electron.lnk` | **4 de 4** |
| 08:51:33 a 08:52:59 | El instalado (en otra carpeta), con ese `Electron.lnk` puesto: el caso que el 05-12 dio 1 de 4 | **4 de 4**, con `ar.mangareader.programa` ("el acceso directo ya estaba: Manga Reader.lnk"): el reintento salió al minuto del 503 y se guardó, "Limpiar terminados" vació la lista y "Abrir carpeta" abrió el Explorador |
| 09:01:33 a 09:03:00 | Al revés: el de desarrollo, con el instalado puesto | **4 de 4** ("el acceso directo ya estaba: Electron.lnk") |
| 09:03:00 a 09:03:19 | Desinstalado, `limpiar-avisos.ps1` con los dos ejecutables y `-Mirar` | Borró 5 cosas: el `Electron.lnk`, las dos claves de los botones y el ajuste de avisos de cada identificador. "Estado limpio" |

**Lo que sigue abierto.** Un acceso directo del de desarrollo que haya quedado de antes de la 0.12.0, con el identificador viejo, todavía puede recibir los clics del instalado: `npm run avisos:limpiar` lo borra. En esta máquina no quedaba ninguno: antes de empezar, `limpiar-avisos.ps1 -Mirar` dio "estado limpio".

### 16.18 La segunda revisión de la fase 1 (07-12-2026)

Después de cerrar la fase 1 (16.16), una segunda revisión de punta a punta: una propia y dos independientes, que no partieron de las conclusiones de la propia. Una de las independientes revisó la lectura de los archivos (`integridad.js`, `verificados.js`) con ZIP y PDF armados a mano con cada variante, 9.522 ZIP cortados, alterados o basura (ninguno hizo romper la lectura), PDF de otros programas y archivos reales. La otra revisó el crudo y la siembra, con el armador corrido en Node contra un sitio simulado. Todo lo que encontraron quedó arreglado y con su prueba, salvo lo que se dice al final. Sigue siendo la 0.12.0. El código está en `255d118`. `npm run prueba` quedó en **413 comprobaciones** (eran 381: 27 más en Node y 5 más en la sección de no perder trabajo).

**Qué pasaba, y qué quedó.**

Lo grave: un capítulo podía quedar mal y pasar por entero.

1. **Sembrar el crudo armaba capítulos "enteros" con páginas corridas.** Si la página no llegaba a cargar alguna imagen, el archivo se armaba con las que había, numeradas sin hueco: en un CBZ de 20 sin la 5.ª ni la 12.ª, su `005.jpg` es la 6.ª. Al reintentar con las 20, el crudo se sembraba por posición. El CBZ salía con páginas corridas y repetidas, pero pasaba la verificación, porque el CRC y la cantidad daban. El viejo iba a la papelera y el registro lo daba por entero. **Ahora** un archivo siembra solo si las páginas que tiene, más las que le faltaron, son las de la lista de hoy.
   - **Variante:** el mismo capítulo bajado de dos direcciones en dos formatos, en imágenes de una y en CBZ de otra. El registro tiene una entrada por capítulo, con la dirección de la última bajada, y las páginas de una se sembraban como si fueran de la otra. **Ahora** cada archivo del registro lleva su dirección y siembra solo con lo de esa. Uno anotado antes de esta revisión no la tiene, y no siembra: sus páginas se vuelven a pedir.
2. **Una página de error que llegaba con 200 quedaba para siempre.** Pasaba con un sitio que contesta "probá más tarde", o con el portal de un WiFi, en lugar de la imagen. El crudo guardaba cualquier respuesta que no fuera un error, y cada reintento reusaba esa página sin volver a pedirla. Con CBZ solo, además, entraba como `004.jpg` y el capítulo salía "entero": la verificación miraba el CRC de cada entrada, y el CRC daba, porque es el de lo que se guardó. **Ahora:**
   - Al crudo entra solo una imagen (también un SVG). Lo que ya estaba guardado y no es una imagen se saca y se vuelve a pedir.
   - Las páginas que el armador no pudo usar salen del crudo.
   - En un CBZ, una entrada con nombre de imagen tiene que empezar como imagen. Si no, el capítulo queda roto con su propio motivo: "la entrada 004.jpg no es una imagen".
3. **Imágenes nuevas mezcladas con las de antes.** Sin saltear, en imágenes sueltas y con la carpeta del capítulo ya bajada, lo nuevo se mezclaba con lo de antes ("pagina_001 (1).jpg"). La verificación contaba también las páginas viejas y fallaba, y "Reintentar" borraba todo lo que había en la carpeta, también las páginas de la bajada entera de antes. **Ahora** lo nuevo va a una carpeta suya ("Serie 0003 (1)"), como un PDF que ya existe.

Lo que se daba por roto, o por entero, sin serlo:

4. **Lo que no se podía leer se daba por roto, y quedaba recordado así.** Pasaba con un archivo tomado por otro programa, o en Google Drive sin conexión. Quedaba anotado como roto mientras no cambiara, y saltear lo volvía a bajar y lo reemplazaba. **Ahora** es "no se sabe" (como un CBR): no se recuerda, y saltear no lo toca. Lo mismo pasa con un CBZ de más de 2 GB, que Node no puede leer de una vez.
5. **Archivos sanos que se daban por rotos:**
   - Un PDF que solo se aparta de la norma en lo que los lectores de PDF aceptan:
     - renglones terminados en un CR solo, como los de Acrobat;
     - ceros o un Ctrl-Z después del final;
     - basura antes de `%PDF-`, dentro del primer KB;
     - filas del índice de 19 o 21 bytes en vez de 20;
     - una fila que apunta al salto de renglón de antes de su objeto;
     - una cabecera `k 0 obj` separada con otra cosa que un espacio.
   - Un RAR o un 7z con extensión `.cbz` (pasa con los cómics).
   - Una página SVG.
6. **Cuentas de páginas que no valían:**
   - Lo que agrega el "Comprimir" de macOS (`__MACOSX/`, `._nombre`) contaba como páginas.
   - Un nombre repetido contaba dos veces.
   - Una imagen comprimida de una forma que no se sabe leer quedaba afuera, y el CBZ pasaba por entero con una página de menos. Ahora no se sabe.
   - Los formatos que no se saben reconocer (`.jxl`, `.tif`, `.heic`) no contaban. Ahora cuentan, sin mirarlos.
7. **Lo recordado no siempre se volvía a leer cuando hacía falta:**
   - Renombrar una página de una carpeta no cambiaba la firma. Ahora la firma de una carpeta lleva los nombres.
   - Lo verificado con una regla vieja seguía valiendo. Ahora cada lectura guardada lleva la versión de la regla (`LECTURA`, en `verificados.js`), y con esta revisión todo se vuelve a leer una vez.
8. **Lo que el índice no dejaba ver:**
   - En un ZIP, un índice que lleva a la cabecera de otra entrada pasaba: con páginas iguales, hasta el CRC daba. Ahora el nombre tiene que coincidir.
   - En un PDF se revisaba solo la primera parte del índice, y solo la última sección: la de la última vez que se guardó. Ahora se revisan todas las partes y, siguiendo `/Prev`, todas las secciones (hasta 64), como en un PDF guardado encima al anotarlo en Acrobat.

Lo que colgaba o dejaba basura:

9. **Una carpeta con un número enorme en un nombre** (`pagina_999999999.jpg`, por ejemplo una fecha) armaba una lista de mil millones de páginas faltantes, y el programa se quedaba sin memoria. Ahora la lista se corta en 1000.
10. **Un ZIP armado para inflarse sin fin** no tenía tope. Ahora ninguna entrada se infla más de lo que dice el índice.
11. **El crudo de un capítulo incompleto no se borraba nunca.** Lo protegía lo que decía el propio crudo. Si el capítulo se completaba por otro lado (otra dirección, a mano), su crudo quedaba para siempre, y "Borrar el crudo" tampoco podía. Ahora lo protege lo que dice el registro hoy.
12. **Cancelar un reintento que todavía no había empezado** pasaba el crudo del intento anterior de "incompleto" a "cortado". Ahora cancelar cierra solo el crudo de un intento que estaba bajando.
13. **Guardar en el crudo dejaba basura:**
   - si fallaba, quedaba el `.tmp`;
   - una página que llegaba tarde, de un intento ya cortado, volvía a crear la carpeta de un crudo recién borrado, sin su `crudo.json` y sin protección.

   Ahora `guardar` no crea la carpeta (la crea el `crudo.json` al empezar el capítulo) y limpia lo que deja a medias.

**Con qué se comprobó.**

- **`tests/integridad.js`:** 60 comprobaciones; eran 33 (16.16). Las 27 nuevas son una por cada caso de los puntos 2 y 4 a 10 y del crudo:
  - **CBZ:**
    - una página de error como `002.jpg`;
    - una entrada vacía;
    - SVG, `.jxl` y `.tif`;
    - lo de macOS;
    - un nombre repetido;
    - LZMA;
    - RAR y 7z;
    - la cabecera con otro nombre;
    - el ZIP que se infla;
    - qué decide `cabeceraDeImagen`.
  - **PDF:**
    - cada variante del punto 5, salvo la cabecera separada con otra cosa que un espacio (esa la vio el barrido de bytes cambiados, más abajo);
    - el índice en dos partes y en dos secciones;
    - un `/Prev` que vuelve a su misma sección, que no da vueltas.
  - **Carpetas y archivos:**
    - una página SVG;
    - una que no se puede leer;
    - el número enorme;
    - un CBZ de más de 2 GB, con un archivo disperso que no ocupa disco.
  - **Lo verificado:**
    - un archivo tomado por PowerShell mientras se lee;
    - lo recordado sin versión;
    - la página renombrada.
  - **El crudo:**
    - `guardar` sin carpeta;
    - `quitar`.
- **La sección "(0.12.0) No perder trabajo" de `prueba.js`:** 39 comprobaciones en la suite; eran 34. Sola, con `node tests/seccion.js trabajo`, son 41 y tarda 2 min 44 s. Lo nuevo:
  - **Imágenes mezcladas:** "Mezcla 0003", entero en imágenes, se vuelve a bajar sin saltear con la 4.ª cortada. Lo nuevo va a "Mezcla 0003 (1)", y la carpeta de antes queda igual, también después de "Reintentar".
  - **Páginas que no cargaron:** "Carga 0001" tiene 8 páginas, cada una con su número escrito adentro. La página no carga la 3.ª ni la 6.ª, así que sale incompleto, con 6. Al reintentar con la página sana, se piden la 3.ª y la 6.ª, y el CBZ queda en orden, del 1 al 8. Con el código de antes salía "entero" sin pedir nada, con las páginas 1, 2, 4, 4, 5, 8, 7, 8.
  - **El mismo capítulo de dos direcciones:** "Cruce 0004" está en imágenes de una dirección y en CBZ de otra, sin la 4.ª. Al completar el CBZ, la 4.ª se le pide a su sitio. Antes salía de las imágenes de la otra dirección, sin pedir nada.
  - **Una página de error con 200:** el sitio contesta 200 con HTML en lugar de la 4.ª de "Html 0005":
    - el CBZ no pasa la verificación ("la entrada 004.jpg no es una imagen") y queda incompleto;
    - la página de error no entra al crudo, y al reintentar se pide de nuevo;
    - si una así ya estaba en el crudo (de antes de esta revisión), se saca y se pide ("Html 0006").
  - **El barrido de los 30 días,** rehecho con capítulos bajados de verdad: se borra el crudo anotado "incompleto" de un capítulo que el registro da por entero, y no se borra el de uno que el registro da por incompleto.
- **El rojo:** las pruebas nuevas se corrieron también con el código de antes (los cuatro archivos de `src/` como en `6f8c82e`).
  - **La sección:** dio **6 fallas de 41** (2 min 41 s): las cinco nuevas y el barrido. Los archivos se guardaron aparte con `git stash` y se repusieron al terminar.
  - **En Node,** con una copia de los archivos de antes, fallan las 27 nuevas:
    - 25 dan un resultado distinto del esperado;
    - la de `quitar` rompe, porque esa función no existía;
    - la del número enorme deja a Node sin memoria y corta la corrida, así que el resto se corrió sin ella.
- **Los PDF, además:**
  - **Cortes:** el PDF que arma el programa (de 1 y de 6 páginas) se cortó en cada largo posible, y ningún corte da "entero" antes del final.
  - **Bytes cambiados:** se cambiaron 920 bytes del índice y de las cabeceras de los objetos. Todos dan "roto", salvo un espacio cambiado por un salto de renglón dentro de `k 0 obj`, que sigue siendo un PDF válido. El lector de antes exigía un espacio justo.
  - **PDF reales:** se leyeron los 69 PDF que traen los programas instalados en esta máquina (`C:\Program Files`; nada del usuario). Con el lector de antes de la revisión, 10 daban "roto" estando sanos: los sellos de Acrobat, con renglones terminados en CR, y uno con un desplazamiento corrido. Con el de ahora, ninguno. 19 de ellos tienen `/Prev`, y sus cadenas se revisan enteras.
- **Las suites, sobre lo commiteado (`255d118`):**

| Prueba | Resultado | Tiempo |
|---|---|---|
| `bash tests/correr.sh` (empieza por "Finales de línea OK") | 602 de 602 | 11 s |
| `npm run prueba` | **413 de 413**: las 381 de antes, 27 más en Node y 5 más en la sección de no perder trabajo | 15 min 16 s |
| `npm run instalador`, desde `255d118` (la carpeta de trabajo sin nada sin commitear fuera de los `.md`, antes y después) | armado: 116 MB, SHA-256 `db456495783a07e8…` | 32 s |
| El paquete contra el commit | los 16 archivos de `src/`, iguales byte a byte; los 6 de `generado/`, iguales a lo que `generar.js` acababa de sacar de la extensión | — |
| Instalado en otra carpeta (`/currentuser /S /D=…`) y `--humo` | código 0, "Manga Reader 0.12.0"; HUMO OK, con 64 botones | 11 s + 1 s |
| Sobre el instalado: `tests/seccion.js` trabajo · cortar · galería (la galería baja capítulos con el mismo código) | **41 · 7 · 54**, todas | 2 min 46 s · 34 s · 5 min 1 s |
| Sobre el instalado: `suspender.js` (al suspenderse se escribe lo verificado, y la revisión cambió qué se recuerda) | **7 de 7** | 1 min 3 s |
| El paquete instalado contra el de `dist` | 23 de 23 iguales byte a byte, y el `app.asar` entero igual | — |
| Desinstalado, `limpiar-avisos.ps1` con los dos ejecutables y `-Mirar` | "NADA DEL PROGRAMA: estado limpio" (no había nada para borrar) | 16 s + 1 s |

Los avisos no se probaron de nuevo: la revisión no los tocó.

El detalle, hora por hora, en la sección 11 ("Programa 0.12.0, fase 1, segunda revisión"). Las pruebas de la extensión en el navegador no se corrieron: la revisión no tocó la extensión.

**Lo que sigue abierto.**

- **Una página cortada dentro de una carpeta de imágenes.** La carpeta se revisa por la cabecera de cada imagen, y una imagen cortada por la mitad empieza bien. Lo que el programa acaba de escribir se compara entero, con su SHA-1; lo que se rompió después, o lo escrito por otro programa, no se ve.
  - **Cómo se vería:** mirando el final de cada imagen (la marca de fin del JPG, el IEND del PNG).
  - **Por qué no se hizo:** también marcaría como cortada una página que el sitio mismo sirve cortada, y ese capítulo no se podría completar nunca. Pide decidir qué hacer con él.
- **Los PDF con el índice comprimido** (*xref stream*, el de la mayoría de los PDF nuevos de otros programas) se siguen revisando por encima: el final y el `/Count`. Además, el `/Count` es el más grande del archivo: en un PDF guardado encima al que le sacaron páginas, cuenta las de antes. Los PDF que arma el programa tienen el índice clásico.
- **Nada se fuerza al disco** (no hay `fsync`), ni el crudo ni los archivos finales. La verificación lee lo que el sistema tiene en memoria. Un corte de luz justo después de escribir puede dejar mal un archivo que se verificó bien. La próxima revisión lo vería, salvo que `verificados.json` también haya llegado al disco con su firma (el mismo tamaño y la misma fecha).
- **Dos capítulos con el mismo sitio, serie y número** (dos traducciones de una serie en un mismo sitio, por ejemplo) comparten la carpeta del crudo. Las páginas no se pisan, porque cada una lleva el nombre de su dirección, pero el `crudo.json` es uno solo. Cuando uno de los dos sale entero, se borra el crudo de los dos, y el otro vuelve a pedir lo que ya tenía.
- **"Ya estaba" no actualiza el registro.** Si un capítulo anotado incompleto aparece entero (completado a mano o desde otra dirección), saltear lo da por bajado, pero el registro lo sigue contando incompleto. La lista dice "con páginas de menos", y su crudo queda protegido.
- **La extensión no revisa lo que arma:** una página de error que llega con 200 entra a su CBZ como `004.jpg`. En el programa la verificación lo ve; en la extensión, va con la fase 2 (`offscreen.js`).
- **Una imagen válida que no es la página** (un "imagen no disponible" que el sitio sirve con 200) pasa todo: es una imagen.
- **Para decidir:**
  - **Lo verificado se reconoce por tamaño y fecha,** como se decidió. Un archivo cambiado por dentro sin cambiar ni el tamaño ni la fecha se sigue dando por revisado. La fecha de cambio de Windows (`ctime`) lo vería, pero en Google Drive puede cambiar al sincronizar: cada archivo se volvería a bajar entero para revisarlo.
  - **El crudo de un capítulo que nunca se va a completar** (una página que el sitio ya no tiene) queda para siempre: el barrido y "Borrar el crudo" no tocan lo incompleto.

### 16.19 La 0.12.0, fase 2: encontrar las páginas (08-12-2026)

El pedido del 08-12-2026, en 15 puntos, más las tres decisiones de la segunda revisión de la fase 1 ("seguí con las recomendaciones"): la fecha de cambio (`ctime`) no entra en la firma de lo verificado; "Borrar el crudo" ofrece borrar también el de los incompletos, con confirmación; una imagen cortada en una carpeta de imágenes se mira por su final y se acepta si el sitio la sirve así. La detección va en `content.js` y el armado en `offscreen.js` de la extensión (2.11.6, sección 4.22), y llega al programa por `generar.js`.

**Qué pasaba, y qué quedó.**

1. **Un lector que muestra una página por vez** ("1 / 18" y un botón "Siguiente") daba un capítulo de una página, o "Sin páginas (encontré 1)" en un lote. Ahora se lee el total y se completa: la lista que trae la página, caminar el lector o la secuencia del molde (verificada con un pedido de verdad, por la sesión y el proxy de las páginas: el pedido `pagina:traer` del proceso principal), y una imagen suelta da el listado de su carpeta. Nada de eso corre si el lector no dice su total ni tiene "siguiente".
2. **El hueco no se veía:** ahora "el lector dice 18 y encontré 12" en el diálogo de la extensión, en "Revisar páginas", en un lote y en la cola del programa. En el programa el capítulo queda incompleto (con el sufijo, según el ajuste); en la extensión, de a uno, con " (incompleto)", y en un lote no se guarda salvo que el intento anterior haya encontrado lo mismo.
3. **Cargar a mano:** "carpeta, total, desde, hasta" en el diálogo de guardar y en "Revisar páginas" (que ahora se abre aunque no encuentre imágenes). Arma la lista con el molde y no baja nada hasta confirmar.
4. **Un 429 o un 503 en una imagen** cortaba el capítulo antes de armarlo (en un lote de la extensión y en el programa), aunque el sitio se recuperara en un segundo. Ahora la imagen va a la lista en su lugar y el armador la reintenta hasta 3 veces con lo que pida el sitio (hasta 2 minutos por espera; antes, uno). Si dijo cuánto, el freno vale para todas las imágenes de ese sitio. Si no lo dijo, **un 503 y un 429 no son lo mismo**: con un 503 se espera 2, 4 y 8 s y cada imagen espera lo suyo; con un 429, un minuto cada vez, y mientras tanto no se pide ninguna otra imagen de ese sitio (el freno). Así desde la 0.12.1 y la extensión 2.11.7; en la 0.12.0 y la 2.11.6, el 429 sin cabecera esperaba 2, 4 y 8 s, sin freno (el detalle, al final de esta sección). Al agotarse, el motivo dice qué imagen fue.
5. **Una imagen cortada** entraba al archivo sin que nadie lo notara. Ahora se vuelve a pedir; si llega igual, va anotada "cortada en el sitio" (en el registro, por archivo, `cortadas`), y "Revisar carpeta" la acepta. Una carpeta de imágenes con una página cortada que el registro no tiene anotada es rota (`imagenCortada`, `veredicto(l, n, aceptadas)`; `LECTURA = 3` en `verificados.js`: lo ya verificado se lee de nuevo una vez). El crudo no guarda imágenes cortadas.
6. **Una página de error con 200** entraba al CBZ de la extensión como `004.jpg` (lo abierto de la 16.18). Ahora el armador no la acepta como página (en los dos lados), y la extensión vuelve a leer lo que arma antes de darlo por bueno.
7. **Topes del ZIP** al leer (4 GB, 200 MB por entrada, 200:1): en la extensión, al verificar; en el programa (`integridad.js`), pasados los topes un CBZ no se revisa ("desconocido").
8. **"Borrar el crudo"**, con crudo de capítulos incompletos, pregunta si borrar también ese ("2 capítulos incompletos tienen N MB de crudo. ¿Lo borro también?…"); el de un capítulo en la cola no se borra nunca.

**Topes** (sección 10): 3000 páginas por capítulo; sin el total, 50 números seguidos, cortando en el primero que falla dos veces; 5 s por paso al caminar el lector; 2 minutos por espera de una imagen; 4 GB, 200 MB y 200:1 al leer un ZIP; 4 minutos sin novedad para un capítulo de un lote de la extensión.

**Con qué se comprobó.**

- **En Node, la extensión** (`bash tests/correr.sh`): 647, todas en verde (eran 602). Nuevas: `test_paginas.js` (22), y 8 en `test_descargas.js`, 7 en `test_offscreen.js` y 8 en `test_ajustes.js` (sección 11). Contra la 2.11.5, con `FORZAR=1`: fallan 59.
- **En Node, el programa** (`tests/integridad.js`): 63 (eran 60): la imagen cortada en una carpeta (rota, y bien si el registro la acepta), el final de un PNG y de un JPEG con relleno, y los topes del ZIP. Con el `integridad.js` de `4f1c5ca`: fallan las 3.
- **La sección nueva de `prueba.js`** ("(0.12.0, fase 2) Encontrar las páginas"; sola, `node tests/seccion.js paginas`: 18 con el final, 1 min 14 s): un lector de una página por vez (18 páginas, en orden), la secuencia con ceros (y la última pedida de verdad antes de armar), la lista de un `<script>`, el listado de una carpeta, una imagen que responde 503 tres veces y después sirve (4 pedidos: la página y 3 del armador), una que responde 503 siempre (el motivo dice cuál), una cortada en el sitio (anotada por archivo en el registro, aceptada al revisar y salteada), una página de error con 200, un lector que dice 18 y tiene 12, "Revisar páginas" con el hueco y "Cargar a mano" (sin pedir nada hasta descargar), y "Borrar el crudo" con la pregunta por los incompletos. **El rojo:** con el código del programa de `4f1c5ca` y la extensión 2.11.5 (`MR_VERSION`), fallan las 10 primeras y la sección se corta en la siguiente (el explorador de antes no toma el lector de una página por capítulo): las 5 que siguen no llegan a correr.
- **Pruebas que cambiaron con la regla nueva** (en la primera corrida entera fallaron 7 y se ajustaron): el motivo de un capítulo que agota los reintentos de una imagen ahora la nombra ("Inestable", "Corte", "Cache"; `estados()` escribe "S" por el puerto del sitio o del proxy); el 503 que solo le llega a la página ya no corta el capítulo ("Proxy": ahora sale entero); la página de error con 200 la rechaza el armador antes de armar ("Html": "no bajó la página 4", en vez de una verificación que falla). Y la sección nueva deja la interfaz como la encontró (la página analizada, la serie y los recientes): la galería, que sigue, parte de ahí.
- **En el navegador, la extensión** (las 7 tandas de siempre y `paginas`, de a una): `e2e.js` 174 (296 s; la 2.11.5 también da 174), `iframes,cola,insignia` 28 (127 s), `ritmo,espera` 18, `orden…menores` 52 (67 s), `fondos` 15 (46 s), `imagenes` 12, `desplegable` 3 (5 s), `paginas` 16 (152 s): **318, todas en verde**. Tres cosas aparecieron en la primera vuelta y se arreglaron: un error propio (`collectPages` pisaba el `total` del lector de fondo, y el diálogo dejó de decir "muestra una página por vez"); el área `imagenes` y `ritmo` con la regla nueva (la imagen en el motivo; para que un capítulo siga fallando como antes, la imagen también le contesta 503 al armador durante los dos intentos; guardar de a uno ahora sale entero); y una carrera de `e2e.js` (contaba las pestañas antes de que se terminara de cerrar la de la sección anterior: ahora la espera).
- **Contra el sitio real** (`ESPERA=10 TOCAR=1 node tests/probar_sitio.js "https://one-piece-fans2.com/manga/es/todos/1134" guardar`): 15 de 17 páginas (2 descartadas como publicidad), el PDF de 15 páginas, 1201 capítulos y el rango del 1134 al 1201: igual que con la 2.11.5. La detección nueva no corre ahí (no dice su total ni tiene "siguiente" de página).
- **Las suites, sobre lo commiteado** (`fe4dc38`):

| Prueba | Resultado | Tiempo |
|---|---|---|
| `bash tests/correr.sh` | 647 de 647 | 11 s |
| `npm run prueba` | **432 de 432**: las 413 de antes, 3 más en `integridad.js` y 16 de la sección nueva | 16 min 38 s |
| Las tandas del navegador | 318 de 318. Con el código de `fe4dc38`: `e2e.js`, `ritmo,espera`, `imagenes`, `fondos` y `paginas`; `iframes,cola,insignia`, `orden…menores` y `desplegable` corrieron con el de `f844a1e`, antes del arreglo del `total` del lector de fondo (una línea de `collectPages`, que no usan) | ~13 min |
| `npm run instalador`, desde `fe4dc38` (la carpeta de trabajo sin nada sin commitear fuera de la documentación, antes y después) | armado: 116 MB, SHA-256 `7dd2517614b8a6aa…` | 38 s |
| El paquete contra el commit | los 16 archivos de `src/`, iguales byte a byte; los 6 de `generado/`, iguales a lo que `generar.js` acababa de sacar de la extensión 2.11.6 | — |
| Instalado en otra carpeta (`/currentuser /S /D=…`) y `--humo` | código 0, "Manga Reader 0.12.0"; HUMO OK, con 68 botones y el núcleo de la 2.11.6 | 11 s + 1 s |
| Sobre el instalado: `tests/seccion.js` paginas · trabajo · cortar · galería | **18 · 41 · 7 · 54**, todas | 1 min 14 s · 2 min 48 s · 34 s · 5 min 3 s |
| Sobre el instalado: `suspender.js` (escribe lo verificado, y la lectura pasó a la versión 3) | **7 de 7** | 1 min 3 s |
| El paquete instalado contra el de `dist` | 23 de 23 iguales byte a byte, y el `app.asar` entero igual | — |
| Desinstalado, `limpiar-avisos.ps1` con los dos ejecutables y `-Mirar` | "NADA DEL PROGRAMA: estado limpio" (no había nada para borrar) | 15 s + 1 s |

Los avisos de Windows no se probaron de nuevo: la fase no los tocó. El detalle, hora por hora, en la sección 11 ("Programa 0.12.0, fase 2").

**Lo que sigue abierto.**

- **Un lector con un link por página y uno que pasa de página con un gesto no se recorren; el total no se lee de la página de la serie.** El de un link por página (cada página es otra dirección que recarga todo): el control navega y se descarta; si sus imágenes siguen un molde, la secuencia lo cubre, y si no, va por adaptador. El de un gesto (arrastrar, la rueda) o de otra tecla que → y AvPág, tampoco; uno de doble página junta la imagen más grande de cada paso. Del total se leen solo el contador del lector, `data-total` y parecidos, un desplegable de páginas o un `aria-label`; dicho en otro lado (la página de la serie, un texto largo, un título), no. Un "Página 1 de 3" de un listado se leería como total; no hace daño mientras no haya una imagen grande sola (un listado no se completa: no tiene molde ni lector que caminar).
- **Una lista de la página con nombres sueltos** y ninguna página encontrada en esa carpeta se resuelve contra la dirección de la página: si no pasa la verificación, no se usa.
- **El tiempo de un capítulo** con muchas imágenes frenadas puede ser largo: hasta 3 esperas de 2 minutos por imagen. El lote de la extensión lo corta solo si pasan 4 minutos sin ninguna novedad.
- **Una imagen cortada en un GIF o un AVIF** no se ve (no dicen dónde terminan). Un JPEG con mucho relleno después de su final (más de 1 KB) parece cortado: se vuelve a pedir una vez y se acepta "cortada en el sitio".
- **En un CBZ que no armó el programa**, una imagen cortada no se ve (el CRC dice que está como se guardó); en una carpeta de imágenes, sí.
- **Una imagen válida que no es la página** ("imagen no disponible" con 200) sigue pasando: es una imagen.
- **El rojo de la sección del programa se corta** a las 10 fallas: con el código de antes el explorador no toma el lector de una página por capítulo y las 5 que siguen no llegan a correr.
- **Contra un sitio real** solo se miró que one-piece-fans2.com siga igual (la detección nueva no corre ahí: no dice su total ni tiene "siguiente" de página). No se probó un lector de una página por vez real: los casos son los de `tests/fixtures/lectores.js`.

**El 429 sin `Retry-After` en las imágenes (programa 0.12.1 y extensión 2.11.7, 08-12-2026).**

*Qué pasaba.* Con un 429 sin `Retry-After`, `esperaReintento` devolvía 2, 4 y 8 s, lo mismo que con un 503, y el freno compartido del armado se ponía solo si el sitio había dicho cuánto. Un sitio que acababa de pedir calma recibía 4 pedidos en 14 s por cada imagen, con cuatro obreros a la vez. Con un 503 ("estoy ocupado") esa espera está bien; con un 429 ("me estás pidiendo demasiado"), no.

*Qué quedó.* En `ajustes.js`, `esperaReintento(intento, retryAfter, ahora, status)`: un 429 sin cabecera (o con algo que no se entiende) espera `RITMO_DEFECTO.espera429` (60 s) cada vez, con el tope de `ESPERA_IMAGEN_TOPE` (2 min); con cabecera, lo que diga; con un 503, 2, 4 y 8 s, como antes. En `offscreen.js`, `fetchRetry` le pasa el estado y pone el freno del sitio también con un 429 sin cabecera (`if (freno && (e.retryAfter || status === 429))`); el resto del bucle quedó igual. El programa lo toma por `generado/`.

*Con qué se comprobó* (sobre `d2a9552`):

| Hora | Prueba | Resultado |
|---|---|---|
| 19:08 | El rojo, contra la 2.11.6 | `test_ajustes.js`: fallan 4 de las 7 nuevas o cambiadas (pasan las tres que dicen "como antes"); `test_descargas.js` con `FORZAR=1`: falla la de plomería (la 5.ª imagen sale 0 ms después del 429, y `esperaReintento` no recibe el estado) |
| 19:08 | La plomería, 30 veces | la 5.ª imagen de la misma carpeta se pide entre 13 y 24 ms después del 429 (mediana 17) con el freno de 10 ms; con la 2.11.6, entre 0 y 1 ms. 6 pedidos: la 1.ª dos veces (el 429 y la buena), las otras cuatro una |
| 19:09 | `bash tests/correr.sh` | **653 de 653** (eran 647), 13 s. Nuevas: la función pura en `test_ajustes.js` (429 sin cabecera: `60000,60000,60000` en los tres reintentos, y 120000 si el minuto fuera de 10, por el tope; 503 sin cabecera: `2000,4000,8000`; 429 con `Retry-After: 30`: `30000`; 429 con basura: `60000`) y `fetchRetry` con un 503 sin cabecera; la plomería en `test_descargas.js` |
| 19:10–19:26 | `npm run prueba` | **432 de 432**, 16 min 36 s |
| 19:27–19:28 | `node tests/seccion.js paginas` | **18 de 18**, 1 min 14 s |
| 19:28–19:31 | Las tres tandas del navegador que en la fase 2 habían corrido antes del arreglo del lector de fondo | `iframes,cola,insignia` **28** (iframes 11, cola 13, insignia 4; 128 s) · `orden…menores` **52** (orden 9, adaptadores 13, carpeta 7, pegar 8, teclado 9, menores 6; 67 s) · `desplegable` **3** (5 s): **83 de 83**. Las otras cinco (`e2e.js`, `ritmo,espera`, `fondos`, `imagenes`, `paginas`) ya habían corrido sobre `fe4dc38` |
| 19:32 | `npm run instalador`, desde `d2a9552` (sin nada sin commitear fuera de los `.md`) | 116 MB, SHA-256 `523ac2097efca66c…`, 33 s |
| 19:32 | El paquete contra el commit | los 16 de `src/` iguales byte a byte; los 6 de `generado/`, iguales a lo que `generar.js` sacó de la 2.11.7 |
| 19:32 | Instalado en otra carpeta (`/currentuser /S /D=…`) y `--humo` | código 0, "Manga Reader 0.12.1"; HUMO OK, 68 botones, núcleo `manga-reader-ext(ver 08-12-2026-2)` |
| 19:32 | Lo tocado, leído del paquete instalado | `generado/ajustes.js` y `generado/offscreen.js` iguales a los de la 2.11.7; `esperaReintento` de ahí: 429 sin cabecera `60000,60000,60000`, 503 `2000,4000,8000`, 429 con 30 → `30000`; la plomería sobre esos archivos, 30 veces: 13 a 22 ms |
| 19:32–19:37 | Sobre el instalado: `tests/seccion.js` paginas · trabajo · cortar | **18 · 41 · 7**, todas (74 s · 169 s · 34 s) |
| 19:37 | El paquete instalado contra el de `dist` | 23 de 23 iguales byte a byte, y el `app.asar` entero igual |
| 19:37 | Desinstalado, `limpiar-avisos.ps1` con los dos ejecutables y `-Mirar` | "NADA DEL PROGRAMA: estado limpio" (no había nada que borrar) |

La prueba `espera` que ya existía (en el área `paginas` del navegador y en la sección `paginas` del programa, las dos con `tests/fixtures/lectores.js`) usa un 503 con `Retry-After: 1`: no cambió. Las dos de `fetchRetry` con un 429 sin cabecera de `test_ajustes.js` corren con el reloj simulado: pasaron de esperar 2, 4 y 8 s a 60, 60 y 60, sin tardar.

*Lo que sigue abierto.*

- ~~**Ninguna prueba en el navegador ni en el programa manda un 429 sin cabecera a una imagen**~~ (lo cerró la 2.11.8: una prueba de punta a punta en Node contra un servidor en 127.0.0.1, con el minuto bajado a 1 s, y un lote en el navegador con el ritmo guardado en 2 s; ver abajo).
- **Un 429 que mande un sitio de verdad** sigue sin verse (el proxy y los sitios de prueba inyectan; ningún sitio real limitó hasta ahora).

**Lo que quedó alrededor del 429: el freno en `traer` y en `desdeSvg`, el ritmo y el segundo 429 (programa 0.12.2 y extensión 2.11.8, 08-12-2026).**

*Qué pasaba.* Tres huecos alrededor del arreglo de la 0.12.1 y una prueba que faltaba.
1. `traer` (la verificación de direcciones) y `desdeSvg` (la imagen que una página SVG trae por dirección) llamaban a `fetchRetry` sin freno: no respetaban uno ya puesto ni ponían uno si el sitio contestaba 429. `traer` pide de a una: detrás del último 429 de una dirección salía enseguida la siguiente.
2. `ritmo.espera429` estaba muerto para las imágenes, e incoherente: el lote lo respetaba (`esperaDelSitio` pasa por `normalizarRitmo`) y la imagen no (`esperaReintento` leía la constante). No tenía campo en las opciones.
3. Tres esperas de un minuto sobre la misma imagen eran tres minutos por página antes de darse por vencida, seis por capítulo contando el reintento del lote.
4. Ninguna prueba mandaba un 429 sin cabecera a una imagen de verdad.

*Qué quedó.*
1. `traer(urls, { ritmo })` arma un `Map` de freno para todo el pedido (no uno por dirección) y se lo pasa a cada `fetchRetry`. `desdeSvg(bytes, origen, { freno, ritmo })` recibe el freno del armado y lo pasa a su `fetchRetry`; no crea uno propio.
2. `esperaReintento(intento, retryAfter, ahora, status, ritmo)` saca la espera de un 429 sin cabecera de `normalizarRitmo(ritmo).espera429`, como `esperaDelSitio`; sin ritmo, 60 s. El ritmo llega hasta `fetchRetry`. El service worker lo lee de `chrome.storage.local` y lo manda en el pedido `build` (`runBuild`) y en el pedido `traer` (`traerImagenes`): el documento offscreen solo tiene `chrome.runtime` ([referencia de `chrome.offscreen`](https://developer.chrome.com/docs/extensions/reference/api/offscreen)). `build` lo pasa a `loadAll` (`ritmoDe`: el del pedido; si no vino, `chrome.storage` si lo hay, como en el armador abierto como página; si no, el de siempre), y `loadAll` a cada `fetchRetry` y a `desdeSvg`. Las opciones de `loadAll` y de `fetchRetry` pasan a un objeto (`{ jobId, wantPdf, cortar, ritmo }` y `{ freno, recargar, alEsperar, ritmo }`). En `opciones.html`, un campo más en el ritmo ("Si el sitio dice 'esperá' (429) sin decir cuánto, esperar N segundos", 0 a 600), con el aviso de que 0 reintenta enseguida (el piso de 250 ms hace el resto); se guarda con los otros cuatro y "Volver al de siempre" lo deja en 60. El programa no tiene ese ajuste: su armador llama a `build` sin ritmo y queda en 60 s.
3. En `fetchRetry`, un 429 sin cabecera (no vino, no se entiende o es una fecha vencida: lo mismo que mira `esperaPedida`) después de haber esperado por otro igual de la misma imagen la da por vencida con el motivo "HTTP 429: el sitio volvió a pedir esperar, sin decir cuánto", y pone el freno del sitio (lo que sigue de ese sitio no sale enseguida detrás del segundo "esperá"; sin eso, el freno de `traer` no se vería nunca: la dirección siguiente sale cuando terminó la anterior). Con cabecera, hasta `WAIT_RETRIES` esperas, como antes; con un 503, nada cambia. El freno se sigue poniendo solo con cada espera: un 503 o un 429 con cabecera que agotan sus esperas no lo ponen una vez más (una primera versión de este arreglo sí lo hacía; la prueba "cuántas veces se pone el freno" lo fija).
4. La prueba de punta a punta: `http.createServer` en 127.0.0.1, puerto 0, que a la primera respuesta de una imagen da 429 sin `Retry-After` y a la segunda el JPG; `RITMO_DEFECTO.espera429` bajado a 1 s y restituido en `finally`, y el servidor cerrado en `finally`; `fetch` de verdad, sin internet.

*Con qué se comprobó* (sobre `35c36ce`):

| Hora | Prueba | Resultado |
|---|---|---|
| 20:25 | El rojo del navegador: el área `ritmo` contra la 2.11.7, con `FORZAR=1` | fallan 3 y el área se corta en la siguiente: la imagen con 429 sin cabecera se pidió 2 veces con **60 017 ms** entre una y otra (con el ritmo guardado en 2 s); el campo `ritmoEspera` no existe ("(no está)", y 900 no se guarda como 600). Con la 2.11.8, a las 20:22, las 11 del área |
| antes del commit | Dos mutantes de una línea de `offscreen.js` | el freno fuera de la condición de las esperas (lo que hacía la primera versión de este arreglo): falla "cuántas veces se pone el freno" (4 en vez de 3 con un 503 y con un 429 con cabecera); sin freno en el corte: fallan esa y la de `traer` ("la 2.ª se pidió antes de que se fuera el freno") |
| 20:29–20:46 | `npm run prueba` | **432 de 432**, 16 min 51 s |
| 20:46–20:47 | `node tests/seccion.js paginas` | **18 de 18**, 1 min 15 s |
| 20:47–21:03 | Las ocho tandas del navegador, de a una | **321 de 321** (eran 318): `e2e.js` 174 (299 s) · `iframes,cola,insignia` 28 (128 s) · `ritmo,espera` 21 (ritmo 11, espera 10; 88 s) · `orden…menores` 52 (68 s) · `fondos` 15 (46 s) · `imagenes` 12 (154 s) · `desplegable` 3 (6 s) · `paginas` 16 (151 s) |
| 21:03–21:04 | `bash tests/correr.sh` | **665 de 665** (eran 653), 19 s, sobre lo commiteado (y a las 20:28, con el mismo código, antes del commit): `test_ajustes.js` 77 (+6), `test_descargas.js` 125 (+6) |
| 21:03–21:04 | `npm run instalador`, desde `35c36ce` (sin nada sin commitear fuera de los `.md`) | 116 MB, SHA-256 `ee6aaa7edeeb5626…`, 49 s |
| 21:04 | El paquete contra el commit | los 16 de `src/` iguales byte a byte; los 6 de `generado/`, iguales a lo que `generar.js` sacó de la 2.11.8 |
| 21:04 | Instalado en otra carpeta (`/currentuser /S /D=…`) y `--humo` | código 0, "Manga Reader 0.12.2"; HUMO OK, 68 botones, núcleo `manga-reader-ext(ver 08-12-2026-3)` |
| 21:04 | Lo tocado, leído del paquete instalado | `generado/ajustes.js` y `generado/offscreen.js` iguales a los de la 2.11.8; `esperaReintento` de ahí con un 429 sin cabecera: sin ritmo 60000, con 5 s 5000, con 600 s 120000, con 0 250; `test_ajustes.js` (77) y `test_descargas.js` (125) enteros sobre una copia de la 2.11.8 con esos dos archivos: todo en verde |
| 21:04–21:09 | Sobre el instalado: `tests/seccion.js` paginas · trabajo · cortar | **18 · 41 · 7**, todas (74 s · 168 s · 35 s) |
| 21:09 | El paquete instalado contra el de `dist` | 23 de 23 iguales byte a byte, y el `app.asar` entero igual |
| 21:09 | Desinstalado, `limpiar-avisos.ps1` con los dos ejecutables y `-Mirar` | "NADA DEL PROGRAMA: estado limpio" |
| 21:10 | El rojo de Node, con las pruebas commiteadas | contra la 2.11.7: `test_ajustes.js` 5 de 77 (las dos puras del ritmo, las dos que cambiaron de regla y la del `Retry-After` que no se entiende) y, con `FORZAR=1`, `test_descargas.js` 5 de 125 (`traer`, `desdeSvg`, `build`, cuántas veces se pone el freno, el service worker); contra la 2.11.6, `test_descargas.js` 7 (esas cinco, la de plomería de la 2.11.7 y la de punta a punta: 2016 ms) |

El rojo del programa es el de la extensión: la 0.12.1 trae en `generado/` el `ajustes.js` y el `offscreen.js` de la 2.11.7, que son los que fallan arriba, y su armador llama a `build` sin ritmo (en la 0.12.2 también: lo que cambia ahí es el corte del segundo 429 y el freno de `desdeSvg`). La sección `paginas` del programa no manda un 429 sin cabecera (usa un 503 con `Retry-After: 1`): pasa igual con la 0.12.1 y con la 0.12.2.

*Lo que sigue abierto.*

- ~~**El `pagina:traer` del programa** (`main.js`, la verificación de una secuencia en el programa) hace su propio pedido con la sesión de las páginas: no pasa por `fetchRetry` ni tiene freno.~~ (lo cerró la 0.12.4: es el `traer` de la extensión, con su corte y su freno; ver abajo).
- ~~**El programa no tiene el ajuste del ritmo:** su espera ante un 429 sin cabecera es siempre 60 s.~~ (lo cerró la 0.12.4: el campo está en Ajustes).
- **La prueba de punta a punta pasa con la 2.11.7** (también esperaba `RITMO_DEFECTO.espera429`): su rojo es contra la 2.11.6 (2016 ms). Lo nuevo de la 2.11.8 que mide (el ritmo hasta cada pedido, el corte) lo prueban la plomería, la función pura y el lote del navegador, que sí fallan contra la 2.11.7.
- **Un 429 que mande un sitio de verdad** sigue sin verse.

**La verificación que corta y el freno que pasa entre pedidos (programa 0.12.3 y extensión 2.11.9, 08-12-2026).**

*Qué pasaba.* La 2.11.8 le puso freno a `traer`, pero el freno moría con el pedido y la tanda seguía hasta el final. Contra un sitio que contesta 429 a todo, la verificación tardaba unos 2 minutos por dirección (una espera de un minuto, el segundo 429 y el freno de otro minuto antes de la siguiente): 6 minutos con tres direcciones, 40 con veinte. Mientras tanto la pestaña se cansaba de esperar a los 60 s (`30 s + 30 s por dirección`) y el armador seguía pidiendo de fondo. `extenderSecuencia` (sin el total) pide cada número en un pedido aparte, y cada uno armaba su freno desde cero. Y el diálogo, con las páginas sin probar, decía lo mismo que si no existieran ("el lector dice 8 y encontré 2"). Además, las dos pruebas de plomería de `traer` y `desdeSvg` medían el tiempo desde el último 429, no desde que se levantaba el freno: la del SVG podía pasar sin freno si entre el 429 y el pedido pasaban más de 8 ms (en esta máquina pasan 5; con la máquina cargada, más).

*Qué quedó.*
1. **La tanda corta** (`traer`, en `offscreen.js`): cuando una dirección queda en falla por un 429 (el corte del segundo 429 sin cabecera, o las esperas de una cabecera que se entiende, agotadas), no se pide ninguna más de ese sitio (`new URL(url).host`); las de otro sitio siguen. Las que no se piden vuelven igual, en su lugar y en el mismo orden, con `error: 'no se pidió: el sitio pidió esperar'` (`NO_SE_PIDIO`) y `esperar: true`: nada de devolver menos entradas, porque quien consume indexa por posición. Las que quedaron en falla por un 429 o un 503 llevan `esperar: true` y su `status`; una que no es una imagen o un 404, ninguna de las dos. Un 503 que agota sus esperas no corta: es "estoy ocupado" y sus esperas son de segundos.
2. **El freno pasa de un pedido al siguiente:** un `Map` de módulo por sitio (`frenoEntrePedidos`). Cada `traer` lo siembra en su freno local (`frenoSembrado`: una copia, con un `set` que además escribe el mayor en el de módulo, `anotarFreno`). Los vencidos se podan al leer y al escribir (`podarFreno`), y hay un tope de 50 sitios (`FRENO_TOPE`): si sobran, se descartan los escritos hace más tiempo (un sitio que se vuelve a escribir pasa al final). **El documento offscreen no vivía entre pedidos:** el service worker lo cierra apenas queda sin guardados ni pedidos (`closeOffscreenIfIdle`), y con él se habría ido el `Map`. Ahora `traer` contesta también `frenoHasta` (el más lejano que queda), el service worker lo guarda (`frenoVerificacion`) y, si queda freno, posterga el cierre hasta que se vaya (con 250 ms de margen).
3. **El diálogo** (`content.js`): `verificarSecuencia(urls, aviso)` y `extenderSecuencia(m, desde, aviso)` ponen `aviso.esperar` si el armador dice que el sitio pidió esperar (y `extenderSecuencia` no vuelve a pedir ese número). `completarPaginas` no prueba ninguna más después de eso (ni otro `desde`, ni el molde) y lo devuelto lleva `esperoAlVerificar: true`. El conteo del diálogo suma "· no pude probar las que faltan: el sitio pidió esperar (no quiere decir que no existan)", y el aviso al guardar de a uno, "(no pude probar las que faltan: el sitio pidió esperar)" después de "⚠️ El lector dice 8 y encontré 2". En un lote (`autoSave`), un capítulo con menos páginas que el total y `esperoAlVerificar` tira "el lector dice 8 y encontré 2: no pude probar las que faltan, el sitio pidió esperar": `pidioEsperar` lo reconoce y queda para reintentar como una espera, sin anotarse como intento corto (que al segundo intento igual se guardaría como incompleto). La pestaña espera a `traerImagenes` `30 s + 30 s por dirección + 2 × ESPERA_IMAGEN_TOPE` (el freno que trae el pedido y una espera de 429).
4. **Las pruebas miden el freno, no el reloj:** en las dos de plomería, un espía de `Map.prototype.set` anota cuándo se pone el freno de un sitio y hasta cuándo, y uno de `get` que se lo miró antes de pedir, con un contador de orden (el 429 simulado contesta en el mismo milisegundo). La afirmación principal es "el pedido salió en el momento del freno o después" (con 2 ms de margen: los temporizadores de Node se adelantan un poco); los 8 ms desde el último 429 quedan como comprobación secundaria. La de `traer` pasó a ser "el freno que pasa": con el corte, la 2.ª dirección del mismo pedido ya no se pide, así que son dos pedidos seguidos.
5. **La 4.22** dice ahora que la espera de una imagen tiene el tope de 2 minutos aunque `ritmo.espera429` sea mayor: un valor mayor que 120 solo alarga el freno del lote (también en la 4.14 y en la sección 10, que decían lo mismo).

El programa toma `offscreen.js` y las funciones de `content.js` por `generado/` (0.12.3, solo por eso). Su `traerImagenes` es otro (el de `explorar.js`, que llama a `pagina:traer` de `main.js`) y no devuelve `esperar`: `completarPaginas` se comporta ahí como antes. Desde la 0.12.4, sí lo devuelve (ver abajo).

*Con qué se comprobó* (sobre `916b09d`):

| Hora | Prueba | Resultado |
|---|---|---|
| antes del commit | `bash tests/correr.sh`, con el mismo código | **674 de 674** (eran 665), 19 s: `test_descargas.js` 131 (+6), `test_paginas.js` 25 (+3) |
| antes del commit | El área `paginas` del navegador | **18 de 18** (las 2 nuevas con `/lec/pide/`). Contra la 2.11.8, con `FORZAR=1`, fallan las 2: el diálogo dice solo "el lector dice 8 y encontré 2", el aviso al guardar no dice por qué, y el armador pidió la 8.ª 2 veces (con la 2.11.9, ninguna) |
| antes del commit | Un mutante de la 2.11.9 sin freno en `desdeSvg` (una línea) | la prueba nueva falla por no haber mirado el freno ("no se miró el freno con el freno puesto antes de pedirla", y "8 ms antes de que se fuera el freno"); la vieja (la de `35c36ce`) también falla acá, pero por el reloj: la imagen salió 5 ms después del 429, 5 veces de 5. Con la máquina cargada podían pasar más de 8 ms y la vieja no lo veía |
| 22:20–22:37 | `npm run prueba` | **432 de 432**, 16 min 48 s |
| durante la suite | El rojo de Node, con las pruebas commiteadas | contra la 2.11.8, con `FORZAR=1`: `test_descargas.js` 6 de 131 (el freno que pasa, el corte, otro sitio, la marca, la poda y el service worker; la del 503 que no corta pasa: es "como antes") y `test_paginas.js` 3 de 25; contra la 2.11.7, `test_descargas.js` 10 (esas seis, la de `desdeSvg`, "8 ms antes de que se fuera el freno", y tres de la 2.11.8) |
| 22:37–22:39 | `node tests/seccion.js paginas` | **18 de 18**, 1 min 14 s |
| 22:39–22:55 | Las ocho tandas del navegador, de a una | **323 de 323** (eran 321): `e2e.js` 174 (300 s) · `iframes,cola,insignia` 28 (128 s) · `ritmo,espera` 21 (88 s) · `orden…menores` 52 (69 s) · `fondos` 15 (46 s) · `imagenes` 12 (154 s) · `desplegable` 3 (5 s) · `paginas` 18 (157 s) |
| 22:55–22:56 | `npm run instalador`, desde `916b09d` (sin nada sin commitear fuera de los `.md`, antes y después) | 116 MB, SHA-256 `8a4fb405c9edfa37…`, 41 s |
| 22:56 | El paquete contra el commit | los 16 de `src/` iguales byte a byte; los 6 de `generado/`, iguales a lo que `generar.js` sacó de la 2.11.9 |
| 22:56 | Instalado en otra carpeta (`/currentuser /S /D=…`) y `--humo` | código 0; HUMO OK, 68 botones, núcleo `manga-reader-ext(ver 08-12-2026-4)` |
| 22:56 | Lo tocado, leído del paquete instalado | `generado/ajustes.js` y `generado/offscreen.js` iguales a los de la 2.11.9; en ese `offscreen.js`, `frenoEntrePedidos` (un `Map`), `FRENO_TOPE` 50 y `NO_SE_PIDIO`; `generado/pagina.js` con `completarPaginas` que pasa el aviso y `esperoAlVerificar`; `test_ajustes.js` (77) y `test_descargas.js` (131) enteros sobre una copia de la 2.11.9 con esos dos archivos: todo en verde |
| 22:56–23:01 | Sobre el instalado: `tests/seccion.js` paginas · trabajo · cortar | **18 · 41 · 7**, todas (74 s · 167 s · 33 s) |
| 23:01 | El paquete instalado contra el de `dist` | 23 de 23 iguales byte a byte, y el `app.asar` entero igual |
| 23:01 | Desinstalado, `limpiar-avisos.ps1` con los dos ejecutables y `-Mirar` | "NADA DEL PROGRAMA: estado limpio" (no había nada que borrar) |
| 23:01–23:02 | `bash tests/correr.sh` sobre lo commiteado (con esta documentación todavía sin commitear) | **674 de 674**, 18 s |

En el programa no cambia nada a la vista: su verificación (`pagina:traer`) no devuelve `esperar`, así que `completarPaginas` sigue como antes, y la sección `paginas` no manda un 429 sin cabecera (usa un 503 con `Retry-After: 1`). Lo que el programa estrena es el `offscreen.js` nuevo en su armador, donde `traer` no se usa.

*Lo que sigue abierto.*

- ~~**El `pagina:traer` del programa** sigue sin freno y sin corte (está arriba, en lo abierto de la 0.12.2).~~ (lo cerró la 0.12.4).
- **"Se descartan los más lejanos en el tiempo"** se tomó como "los escritos hace más tiempo" (el orden de escritura del `Map`; reescribir un sitio lo pasa al final). Si se quería "los que vencen más tarde", es una línea de `podarFreno`. Con menos de 50 sitios frenados a la vez, que es lo que pasa en la práctica, el tope no se usa.
- ~~**El freno que pasa vale solo entre verificaciones**, no para el armado: `build` arma su freno propio, sin leer `frenoEntrePedidos`. Guardar enseguida después de una verificación cortada pide las páginas sin esperar ese freno (en la prueba del navegador, las 2 que se ven, que el sitio sirve). El lote sí espera, por `esperaSitio`, si el sitio se lo pidió a la página o a las imágenes que carga.~~ (lo cerró la 2.11.10: `loadAll` siembra el freno; ver abajo).
- **Si el service worker se reinicia** mientras dura el freno, se olvida de hasta cuándo dura (`frenoVerificacion` vive en memoria): el documento offscreen queda abierto hasta el próximo trabajo, y al terminar ese se cierra aunque todavía quede freno.
- **El camino del lote** (`autoSave` con `esperoAlVerificar`: el error que `pidioEsperar` reconoce como espera, sin anotar un intento corto) no tiene prueba propia: se leyó el código, y las tandas del navegador (que corren lotes con el hueco y con 429) siguen en verde. La prueba del navegador del caso `/lec/pide/` guarda de a uno.
- **Un 429 que mande un sitio de verdad** sigue sin verse.

**El freno en el armado y la verificación del programa (programa 0.12.4 y extensión 2.11.10, 11-12-2026).**

*Qué pasaba.*
- **En la extensión, el freno de la 2.11.9 valía solo entre verificaciones.** `loadAll` armaba su freno con `new Map()`. Guardar enseguida después de una verificación cortada pedía las páginas sin esperar, y lo que frenaba el armado moría con él: la verificación siguiente del mismo sitio salía enseguida.
- **En el programa, `pagina:traer` (la verificación de una secuencia) hacía su propio pedido** con la sesión de las páginas: un `fetch` por dirección, con 20 s de tope, sin reintentos, sin esperas, sin freno y sin corte. Ante un 429 devolvía "HTTP 429" y seguía con la siguiente. Como no devolvía `esperar`, `completarPaginas` no distinguía "no existe" de "el sitio pidió esperar". El panel decía solo "el lector dice 8 y encontré 2", y la cola trataba el capítulo como corto.
- **El programa no tenía el ajuste del ritmo:** ante un 429 sin cabecera, la cola frenaba siempre 60 s. Su armador llamaba a `build` sin ritmo.

*Qué quedó.*
0. **Extensión 2.11.10, en `offscreen.js`:** `loadAll` arranca con `frenoSembrado()`, como `traer`. Lo que dejó una verificación cortada vale para el armado; lo que pone el armado queda en `frenoEntrePedidos` para la verificación siguiente. `desdeSvg` y el reintento de una imagen cortada siguen usando ese mismo freno. Además, la respuesta de `build` lleva `frenoHasta`, y el service worker no cierra el documento offscreen mientras dure el freno (`runBuild` actualiza `frenoVerificacion`). Sin eso, el documento se cerraba al terminar el armado y el freno se perdía antes de la verificación del capítulo siguiente.
1. **El corte en `pagina:traer` del programa:** es el `traer` de la extensión, el mismo código. `verificadorDe()` carga el `offscreen.js` generado una sola vez en el proceso principal, en un contexto aparte (`vm.createContext`). Ese contexto tiene un `fetch` que pide con `session.fromPartition('persist:paginas').fetch` y el Referer de la página que preguntó (`refererDe`, puesto mientras dura cada pedido), más `MR_AJUSTES`, `AbortController` y los temporizadores. De ahí salen:
   - los reintentos y las esperas de `fetchRetry`;
   - el corte al primer 429 vencido de un sitio: las direcciones no pedidas vuelven en su lugar y en su orden, con `error: 'no se pidió: el sitio pidió esperar'` y `esperar: true`;
   - las de otro sitio, que siguen;
   - el 503 agotado, que no corta;
   - `esperar: true` y el `status` en lo que quedó en falla por un 429 o un 503.

   Las direcciones que no son web vuelven con "dirección no válida", en su lugar, como antes. El tope de 20 por pedido sigue. Cada dirección tiene ahora el tope de 30 s del armado (antes, 20 s).
2. **El freno vive en el proceso principal:** es el `Map` por sitio de ese `offscreen.js` (`frenoEntrePedidos`), con su poda al leer y al escribir y su tope de 50 (`FRENO_TOPE`), sin copiarlo. Vive mientras el programa esté abierto: no hace falta postergar ningún cierre. Lo que pone cada pedido se anota, y lo que dejaron los anteriores se respeta antes de la primera dirección.
3. **El armado hereda el freno por el pedido:** `armar` le manda al armador `freno` (lo vigente por sitio, en milisegundos que faltan: `frenoVigente()`) y `ritmo` (el de Ajustes). En la ventana del armador, `armador.js` vacía `frenoEntrePedidos`, lo siembra con eso (así manda el del pedido) y, al terminar `build`, devuelve lo que el armado puso (`frenoPuesto`, por sitio, lo que falta), también con el error. `main.js` lo anota con `anotarFreno`: misma poda y mismo tope. Sin freno en el pedido, el armado arranca sin freno, como antes.
4. **`esperar` llega a la página:** `traerImagenes` (en `explorar.js`) devuelve lo que contesta `pagina:traer` tal cual, y `datosDelLector` suma `esperoAlVerificar`.
   - En el panel de "Revisar páginas": "· no pude probar las que faltan: el sitio pidió esperar (no quiere decir que no existan)", después de "el lector dice 8 y encontré 2".
   - En la cola (`bajar`): un capítulo sin páginas elegidas a mano, con `esperoAlVerificar` y menos páginas que el total, es una espera y no un intento corto. No se arma nada ("no guardé nada, para no dejarlo a medias · el lector dice 8 y encontré 2: no pude probar las que faltan, el sitio pidió esperar") y el sitio queda frenado (`anotarEspera`, que sin cabecera usa el ritmo de Ajustes).
5. **El ritmo en Ajustes:** el campo "Si el sitio dice «esperá» sin decir cuánto, esperar (segundos)" (`#ajEspera429`) y el botón "Volver al de siempre" (`#ajRitmoDefecto`).
   - Se guarda `config.ritmo` con `normalizarRitmo` de `ajustes.js`: de 0 a 600, 60 de fábrica, y un valor vacío o que no es un número da 60. Va entero, con los otros cuatro del ritmo, que el programa no usa (su pausa entre capítulos sigue fija en 1,5 s).
   - Un campo suelto no pisa los otros cuatro, y `ritmo: null` lo vuelve al de fábrica.
   - El ritmo va a `frenoDe` (y de ahí a `esperaDelSitio`, para la cola), al pedido del armador (`build`, y de ahí a `esperaReintento`, con el tope de 2 minutos de una imagen) y a `traer`.
6. **Pruebas.** En la extensión, 3 en `test_descargas.js` (sección 11). En el programa, 10 en la sección "Encontrar las páginas" de `prueba.js` (pasa a 28) y 1 en `tests/freno.js`, contra un lector cuyas imágenes le contestan 429 al armador (`/lec/pide/`) y otro, de un segundo sitio (el de las tapas, en otro puerto), que sirve todo; `lectores.js` anota la hora de cada pedido (`estado.horas`). Las del programa bajan el ritmo a 1 s con `guardarConfig` y lo devuelven al final, y vacían el freno entre una y otra (`api.olvidarFreno`, `api.olvidarEsperas`).

   | Prueba | Qué se espera |
   |---|---|
   | El campo de Ajustes | al abrir, 60; 900 se guarda como 600, 7 como 7, vacío como 60, y "Volver al de siempre" deja 60; en cada caso los otros cuatro del ritmo quedan como estaban (1,5 · 0 · 30 · 6) |
   | El corte | `traer` de cuatro direcciones (tres del sitio que contesta 429 y, en el 3.er lugar, una del otro): la 1.ª se pide dos veces (el 429, la espera, el segundo 429) y se da por vencida; la 2.ª y la 4.ª del mismo sitio vuelven en su lugar como no pedidas, sin un solo pedido |
   | Otro sitio sigue | la 3.ª, del otro sitio, se pide y es una imagen |
   | El 503 que no corta | una dirección que contesta 503 siempre se pide 6 veces (el primer pedido, sus 3 esperas y 2 reintentos, como en el armador) y la siguiente del mismo sitio se pide igual |
   | La marca y el `status` | `esperar: true` y 429 en la vencida y en las no pedidas; `esperar: true` y 503 en la del 503; sin marca en un 404 |
   | El freno que pasa | dos pedidos seguidos: el 2.º no le pide nada al sitio hasta que se va el freno que dejó el 1.º (0,9 s o más después del último 429) |
   | El freno llega al armado | con el freno puesto por una verificación, el armado de un capítulo de ese sitio no pide su primera página antes de que se vaya |
   | Y vuelve | el armado de un capítulo cuyas imágenes contestan 429 sin cabecera se corta (no guarda nada a medias), el freno que puso queda en `frenoVigente()` y la verificación siguiente de ese sitio pide 0,9 s o más después del último 429 del armado |
   | El texto del panel | "Revisar páginas" sobre `/lec/pide/9`: "2 de 2 imágenes · el lector dice 8 y encontré 2 · no pude probar las que faltan: el sitio pidió esperar (no quiere decir que no existan)" |
   | La cola | `/lec/pide/10`: "Capítulo 10: incompleto (no guardé nada, para no dejarlo a medias · el lector dice 8 y encontré 2: no pude probar las que faltan, el sitio pidió esperar)", sin carpeta, y el sitio frenado con el ritmo de Ajustes (1 s) |

*Con qué se comprobó* (sobre `6364c40`):

| Hora | Prueba | Resultado |
|---|---|---|
| antes del commit | `bash tests/correr.sh` y la sección `paginas`, con el mismo código | 677 de 677; 28 de 28 (1 min 39 s) |
| 20:41–20:42 | `bash tests/correr.sh` sobre `6364c40` | **677 de 677** (eran 674): `test_descargas.js` 134 (+3). Tardó 1 min 19 s, y no 19 s: ver abajo, "El arreglo de `test_ajustes.js`" |
| 20:42–20:59 | `npm run prueba` | **443 de 443** (eran 432: 10 de la sección "Encontrar las páginas" y 1 de `tests/freno.js`), 17 min 4 s |
| 20:59–21:03 | El rojo, con las pruebas commiteadas, contra `edca39a` | la sección `paginas`: 18 OK y **10 fallas**, las 10 nuevas (2 min 23 s); `tests/freno.js`: 4 OK y **1 falla**, la nueva; `test_descargas.js` contra la 2.11.9, con `FORZAR=1`: 131 OK y **3 fallas**, las 3 nuevas. El detalle, abajo |
| 21:03–21:04 | `node tests/seccion.js paginas` | **28 de 28**, 1 min 39 s |
| 21:04–21:20 | Las ocho tandas del navegador, de a una | **323 de 323**: `e2e.js` 174 (285 s) · `iframes,cola,insignia` 28 (127 s) · `ritmo,espera` 21 (87 s) · `orden…menores` 52 (68 s) · `fondos` 15 (45 s) · `imagenes` 12 (154 s) · `desplegable` 3 (5 s) · `paginas` 18 (143 s) |
| 21:24 | `npm run instalador`, desde `6364c40` (sin nada sin commitear fuera de los `.md`, antes y después) | 116 MB, SHA-256 `3bd3c8209caafa88…`, 37 s |
| 21:24 | El paquete contra el commit | los 16 de `src/` iguales byte a byte; los 6 de `generado/`, iguales a lo que `generar.js` sacó de la 2.11.10 |
| 21:24–21:25 | Instalado en otra carpeta (`/currentuser /S /D=…`) y `--humo` | código 0; HUMO OK, 69 botones (uno más: "Volver al de siempre" de Ajustes), núcleo `manga-reader-ext(ver 11-12-2026)` |
| 21:25–21:26 | Lo tocado, leído del paquete instalado | `generado/ajustes.js` y `generado/offscreen.js` iguales a los de la 2.11.10; en ese `offscreen.js`, `loadAll` con `frenoSembrado()` y `build` que contesta `frenoHasta`; cargado en un contexto aparte, como lo carga `main.js`: `traer`, `frenoEntrePedidos` (un `Map`), `FRENO_TOPE` 50 y `anotarFreno`; `src/main.js` con `verificadorDe`, `pagina:traer` → `traerDirecciones`, el freno al armado y lo que vuelve, y `frenoDe` con el ritmo; `armador.js` que siembra y devuelve `frenoPuesto`; `esperoAlVerificar` en `generado/pagina.js`; `#ajEspera429` en la interfaz. `test_ajustes.js` (77) y `test_descargas.js` (134) enteros sobre una copia de la 2.11.10 con esos dos archivos: todo en verde |
| 21:26–21:31 | Sobre el instalado: `tests/seccion.js` paginas · trabajo · cortar | **28 · 41 · 7**, todas (99 s · 167 s · 34 s) |
| 21:31 | El paquete instalado contra el de `dist` | 23 de 23 iguales byte a byte, y el `app.asar` entero igual |
| 21:31 | Desinstalado, `limpiar-avisos.ps1` con los dos ejecutables y `-Mirar` | "NADA DEL PROGRAMA: estado limpio" (no había nada que borrar) |
| 21:33–21:37 | El arreglo de `test_ajustes.js` (`e1cb4da`, solo la prueba) | `test_ajustes.js`: 77 de 77 en 1,3 s, con la 2.11.10 y con la 2.11.9, y sobre los dos archivos sacados del paquete instalado |
| 21:37 | `bash tests/correr.sh` sobre `e1cb4da` | **677 de 677**, 19 s |

"Sin nada sin commitear fuera de los `.md`": el paso del instalado contó 1, que es el `README.md` de la carpeta de la versión (git pone su ruta entre comillas, por los paréntesis, y el filtro no la reconoce como `.md`). Los avisos de Windows no se probaron de nuevo: este trabajo no los tocó.

*El arreglo de `test_ajustes.js` (`e1cb4da`).* `correr.sh` sobre `6364c40` dio 677 de 677, pero tardó 1 min 19 s; con la 2.11.9, 18 s. Medido archivo por archivo, `test_ajustes.js` tardaba 61 s (1,4 s con la 2.11.9), y todo el tiempo se iba en una sola prueba: "el freno del sitio vale para todo el capítulo" (la de 0,4 s, que corre con el reloj de verdad). Los capítulos de prueba de antes reciben un 429 de `s.com`. Desde que `loadAll` siembra `frenoEntrePedidos`, ese 429 dejaba su minuto puesto: las esperas de esas pruebas están simuladas, pero `Date.now` es el de verdad. La prueba de 0,4 s esperaba entonces ese minuto. Pasaba igual, porque pide que la 5.ª y la 6.ª esperen 380 ms o más, pero ya no medía lo que dice. El código hace lo pedido (el freno que deja un armado vale para el siguiente del mismo sitio); la que había perdido el aislamiento era la prueba. `capitulo()` vacía ahora `frenoEntrePedidos` al empezar, como ya hacía `test_descargas.js`. Es un commit aparte, solo de la prueba: el paquete no lleva `tests/`, así que lo demás del cierre sigue valiendo para `6364c40`.

*El rojo contra `edca39a`* (las pruebas commiteadas, sobre el código de antes):

- **La sección `paginas` del programa** (el árbol de `edca39a`, con la extensión 2.11.9 en `generado/`): 18 OK y 10 fallas, las 10 nuevas, cada una por lo que le faltaba al código de antes. Para que pudiera correr, a ese código se le agregó solo lo que la prueba llama: `api.traer` (el cuerpo del manejador `pagina:traer` de antes, sin cambios), y `api.frenoVigente` y `api.olvidarFreno`, que no hacen nada.
  - **Ajustes:** "(no está el campo)", las cinco veces.
  - **El corte:** "1 HTTP 429 | 2 HTTP 429 | 3 HTTP 429", un pedido a cada dirección: ni espera, ni segundo 429, ni corte, ni marca.
  - **Otro sitio:** la del otro sitio sale ("3 jpg"), pero la que viene después del sitio cortado se pide igual ("4 HTTP 429").
  - **El 503:** "1 HTTP 503 | 2 jpg", con un solo pedido a la 1.ª (sin esperas) y sin marca.
  - **La marca:** "429: false undefined · 503: false undefined".
  - **El freno entre pedidos:** "el freno quedó puesto: no", y el 2.º pedido sale sin esperar.
  - **El freno al armado:** el armado sale sin esperar (no hay freno que pasarle).
  - **Y vuelve:** el armado se corta igual, pero "el freno quedó puesto: no", y la verificación siguiente sale 59 ms después del último 429 del armado.
  - **El panel:** "2 de 2 imágenes · el lector dice 8 y encontré 2", sin la frase.
  - **La cola:** "Capítulo 10: falló (Sin páginas (encontré 2))" y "el sitio, frenado: 0 ms": un intento corto y no una espera.
- **`tests/freno.js`** (el `freno.js` de `edca39a`): 4 OK y 1 falla, "60 s · 60 s · 60 s · 3 s · false" en vez de "5 s · 600 s · 60 s · 3 s · true". `frenoDe` no recibía el ritmo: siempre 60 s, y `main.js` no le pasaba `config.ritmo`.
- **`test_descargas.js` contra la 2.11.9, con `FORZAR=1`:** 131 OK y 3 fallas, las 3 nuevas.
  - El armado con el freno puesto no lo miró y pidió su primera página 79 ms antes de que se fuera ("salieron con el freno puesto: /cap/1.jpg, /cap/2.jpg").
  - El `traer` posterior a un armado frenado salió 77 ms antes del freno.
  - El documento se cerró al terminar el armado ("al terminar el armado: cerrado").
- **El rojo de antes del commit** (con las pruebas tal como estaban antes de las últimas correcciones de redacción) dio lo mismo: 10, 1 y 3.

*Lo que se apartó del pedido, y por qué.*
- **El `Map` del programa no es una copia:** el pedido pedía "un `Map` de módulo por host en `main.js`, con poda… y tope de 50, como `frenoEntrePedidos`". Es el `frenoEntrePedidos` mismo, el del `offscreen.js` generado, cargado en el proceso principal con su `podarFreno`, `anotarFreno` y `FRENO_TOPE`. Así el corte, la marca y el freno del programa no pueden separarse de los de la extensión.
- **Un cambio en `background.js`, fuera de "lo único de la extensión":** con `loadAll` sembrado y nada más, el freno que pone el armado se perdía igual, porque el service worker cerraba el documento offscreen al terminar el armado. `build` contesta `frenoHasta` y `runBuild` lo suma a `frenoVerificacion`, lo mismo que ya hacía `traer`. Tiene su prueba (la 3.ª de `test_descargas.js`).
- **El ritmo se guarda entero** (los cinco campos, normalizados), aunque el programa use solo `espera429`: así un ritmo que llegue de la extensión o de una versión posterior no se pierde, y `normalizarRitmo` es la misma función.
- **El tope por dirección de la verificación pasó de 20 s a 30 s:** es el de `fetchRetry` (el del armado). No se tocó para no tener dos reglas.
- **El rojo del programa necesitó un ajuste mínimo en el código de antes:** la sección llama a `api.traer`, `api.frenoVigente` y `api.olvidarFreno`, que no existían. En el árbol de `edca39a` se agregaron a la API de prueba: `traer` es el cuerpo del manejador `pagina:traer` de antes, sin cambios; las otras dos no hacen nada. Está marcado "SOLO PARA EL ROJO" y no salió de esa copia.
- **Dos commits de código y no uno:** `6364c40` (todo lo pedido) y `e1cb4da`, solo el arreglo del aislamiento de `test_ajustes.js` que apareció en el cierre (arriba). No se reescribió el primero para no cambiar el commit sobre el que se corrió todo lo demás.
- **En la cola el capítulo se ve como "Capítulo 10", no con su nombre:** con menos de 3 páginas, `bajar` corta antes de armar el nombre (es así desde antes, para cualquier capítulo corto). La prueba lo espera así.

*Lo que sigue abierto.*
- **Un 429 que mande un sitio de verdad** sigue sin verse: los 429 de estas pruebas los pone el sitio de prueba.
- **El mínimo de páginas no es el mismo:** el programa pide 3 o más para armar un capítulo (salvo las elegidas a mano), la extensión acepta 1 o más cuando el lector dice su total. Un lector que dice 2 y tiene 2 sale en la extensión y no en el programa. No lo tocó este pedido.
- **El armador vacía su freno antes de cada armado** y lo siembra con lo que manda `main.js`: anda porque la cola arma de a un capítulo. Si alguna vez se arman dos a la vez en la misma ventana del armador, el segundo pisaría el freno del primero.
- **Si el service worker de la extensión se reinicia** mientras dura el freno, se olvida de hasta cuándo dura (`frenoVerificacion` vive en memoria), también el que deja un armado (lo de la 2.11.9, sin cambios).

**El catálogo del sitio (programa 0.12.5 y extensión 2.11.11, 11-12-2026).**

*Qué pasaba.*
- **Analizar entraba solo al listado únicamente desde la portada** (`esPortada`), y entraba al primer link que encontraba `catalogosDe` (por el texto: "Directorio", "Biblioteca"…), sin probarlo. En un sitio con "Populares" antes que "Todas", entraba a "Populares".
- **Lo que mostraba era la primera página del listado, como si fuera todo.** El resto había que pedirlo con "Traer más páginas" (de a 10) o "Traer todas" (hasta 50).
- **Fuera de la portada, el link al listado era un botón** ("📚 El catálogo del sitio: …") que había que apretar.
- **Una barra de páginas de solo números no se seguía:** la galería decía "quedó incompleta: … no tiene un enlace a la página siguiente".
- **Los géneros eran una pestaña más de la lista:** tocar uno abría su página y se salía del listado.
- **Pegar una dirección no hacía nada** hasta apretar Analizar.

*Qué quedó* (por los puntos del pedido).
0. **La detección, en la extensión 2.11.11:** `linksDeSerie` y `detectarCatalogo` en `content.js` (4.23). Llegan al programa por `generado/` (`FUNCIONES_PAGINA` de `generar.js`), y `explorar` las devuelve con cada análisis (`catalogo`, `series`). `catalogosDe` sigue: la usa la galería para subir. La extensión todavía no las usa.
1. **La entrada sola:** en `ir()`, `entraSola` pide que la página sea la portada o una página cualquiera (no un capítulo, ni una serie, ni ya un listado) y que `detectarCatalogo` traiga candidatos.
2. **Se clasifica antes de dibujar:** `clasificar(r)` da `capitulo` (con número; sin número, también, salvo en la portada), `serie` (su primera lista es de capítulos), `catalogo` (`esListado`), `portada` o `pagina`. La vista del catálogo sale de `catalogo`.
3. **Se elige, no se toma el primero:** se prueban hasta tres candidatos (`PROBAR_CANDIDATOS`), del mejor puntaje al peor. Cada uno se analiza, y vale si trae 3 o más links de serie. Entre los que valen gana el más grande: las series de su primera página por las páginas que dice su paginación (2 si sigue y no dice cuántas). Si empatan, el de más puntaje. Los demás quedan arriba de la lista, en texto: "Otros listados del sitio: Populares ›".
4. **Se recorre el listado entero:** `listar`, en `galeria.js`, con el mismo bucle que el recorrido de la galería (`caminar`, que ahora comparten). La página siguiente es la de la exploración o, si no hay, la de `detectarCatalogo` (el número que sigue). Deduplica por la dirección de cada serie. El total de la paginación (el más alto que se vio) dice cuándo parar. La pausa de la cola y el freno del sitio, como la galería. `listar` vive en memoria: no guarda nada.
5. **Se ve mientras carga, marcado:**
   - la primera página aparece enseguida;
   - arriba queda "cargando el resto · 3 de 47 páginas", con **Parar**;
   - el estado dice "Encontré el listado completo ("Todas las series"): leo el resto de sus páginas antes de dártelo por completo. Por ahora, 10 series.";
   - al terminar se va el cartel, y recién ahí dice "Entré al catálogo que encontré en la portada ("Todas las series"): 30 series en 3 páginas."
6. **Entradas reales y una cuenta que cierra:** cada fila es un link de `linksDeSerie` (la dirección de la serie, su título y su tapa). Si las páginas leídas no llegan al total, arriba de la lista dice "se listaron 2 de 4 páginas", el estado dice por qué, y **Seguir** lee desde la que faltó sin volver a pedir las leídas.
7. **Corte automático:** una página vacía, una que repite lo ya visto (ninguna serie nueva) o una que no abre (un 404). La página repetida no cuenta como leída. El tope es el de la galería, 5.000 páginas, y al llegar lo dice: "llegué al tope de 5000 páginas por corrida y el listado sigue". **Parar** corta en el acto.
8. **Los géneros filtran:** los links de filtro de la página del listado (la lista `filtros` de la exploración, sin el listado mismo ni los otros candidatos) son chips arriba de la lista: "Todas", "Acción"…
   - Elegir uno lee el listado de ese género con el mismo recorrido, una sola vez (queda guardado mientras dure el catálogo).
   - En la lista quedan solo las series del catálogo que están en ese género.
   - La ruta no cambia y el catálogo no se vuelve a leer. "Todas" vuelve a todas.
9. **Orden estable:** el de las páginas del sitio (lo que llega se agrega al final, en su orden); si el índice tiene una barra A-Z (10 o más links de una letra sola), por letra. Una página del medio del listado (`?page=2`) se lee entera desde la primera y queda en el orden del sitio.
10. **Pegar analiza:**
   - el evento `paste` del campo de la dirección analiza a los 150 ms;
   - al abrir la ventana, si el campo está vacío y el portapapeles trae una dirección `http(s)` de un sitio conocido, la pone y la analiza. Conocido es el de un favorito, una reciente, una serie seguida o una galería guardada.
11. **El botón se va:** `#pistas` se oculta cuando la vista es el catálogo. Fuera de él, los links al listado son texto: el primero dice "El listado completo ›", y los demás, su texto con "›". Tocarlo muestra ese listado como catálogo.
12. **Frenos contra el falso positivo:**
   - **Un solo salto:** lo que se abre desde el link de texto o desde los otros listados no vuelve a buscar candidatos (`ir(url, nivel, 'ver')`).
   - **Si ningún candidato trae series,** se vuelve a la página pegada con "Probé «Directorio» y no traía series: te dejo la página que pegaste." Se guarda con lo del sitio, en `config.sitios[origen].sinCatalogo` (la fecha y lo probado), y las próximas direcciones de ese sitio no prueban: queda el link de texto.
   - **Un capítulo con número nunca salta.**

*Las pruebas.* Una sección nueva de `prueba.js`, "El catálogo del sitio (0.12.5)": 15 comprobaciones, sola con `node tests/seccion.js catalogo`. Los sitios los arma `tests/catalogos.js`, un servidor en 127.0.0.1 por caso, que cuenta los pedidos de cada página. Además, 8 en Node, en `tests/galeria.js`, para `listar`.

| Prueba | Qué se espera |
|---|---|
| Un índice de tres páginas | pegar la portada termina con las 30 series en el orden del sitio, sin cartel; cada página del listado se pidió una vez; "Entré al catálogo que encontré en la portada ("Todas las series"): 30 series en 3 páginas"; ni la cuenta ni `#pistas` a la vista |
| "Populares" (5) y "Todas" (30) | probó los dos (un pedido a cada uno) y entró a "Todas": sus 30 series y sus tres páginas; "Otros listados del sitio: Populares ›" |
| La última página vacía | 20 series sin repetir; la página 3 vino vacía y la 4 no se pidió; "(la página 3 vino vacía, y ahí paré)" |
| La página 2 repite la 1 | 10 series sin repetir, la 3 sin pedir, sin cartel, "10 series en 1 página (la página 2 repetía lo de antes, y ahí paré)" |
| Un listado cortado a la mitad | "se listaron 2 de 4 páginas" y **Seguir** a la vista, con el motivo (el 404 de la página 3); con el sitio arreglado, **Seguir** pide la 3 y la 4 (no la 2 otra vez) y la cuenta cierra: 40 series en 4 páginas |
| Un capítulo | la página de un capítulo con número que trae el listado en su menú: queda el capítulo, el listado no se pide y queda "El listado completo ›" |
| Un sitio que ya falló | el listado ("Directorio") no trae series: vuelve a la portada con "Probé «Directorio» y no traía series…" y el link de texto; la segunda vez no lo pide (un solo pedido en total) y lo guardado con el sitio es "Directorio (0)" |
| Pegar | el evento `paste` analiza sin tocar Analizar, y un listado pegado se muestra como el catálogo, entero ("El catálogo del sitio: 30 series en 3 páginas"); al abrir, una dirección del portapapeles de un sitio conocido se analiza sola (la página 2: se lee desde la primera, en el orden del sitio), y la de uno desconocido, no |
| Un género | "Acción" deja las 6 series de ese género, con la misma ruta y el catálogo a la vista; "Todas" vuelve a las 20 sin pedir nada de nuevo |
| `listar`, en Node | el total manda aunque la última página diga que sigue; los avisos de cada página; la página vacía; la repetida (no cuenta como leída); el 404 (incompleta, con la página por la que sigue) y seguir desde ahí hasta que la cuenta cierra; el tope (3, y 5.000 el de siempre); uno por vez |

Además cambiaron cinco comprobaciones de antes, que esperaban lo viejo, y un clic:
- **Las pistas de la portada,** en el sitio de prueba y en el de tapas: el link de texto "El listado completo ›" en vez del botón "Directorio ›" o "📚 Biblioteca ›". El clic que abría el listado toca ese link.
- **El texto de la entrada sola,** en los mismos dos sitios: suma la cuenta ("Entré al catálogo que encontré en la portada ("Directorio"): 15 series en 1 página").
- **En la galería, la barra de solo números** (`/solo/`) ahora se recorre: "completa · 3 pág. · 8 títulos" (antes, "incompleta" con la primera página).

*Con qué se comprobó* (sobre `21ce129`):

| Hora | Prueba | Resultado |
|---|---|---|
| 22:07–22:26 | `npm run prueba`, antes del commit, con el mismo código | **466 de 466**, 19 min 17 s |
| 22:14 y 22:26–22:27 | El rojo contra `b4f80f7` | abajo |
| 22:28 | `bash tests/correr.sh` sobre `21ce129` | **677 de 677**, 19 s, contra la 2.11.11 |
| 22:28–22:48 | `npm run prueba` | **466 de 466** (eran 443: 15 de la sección "El catálogo del sitio" y 8 de `listar` en `tests/galeria.js`), 19 min 17 s (eran 17 min 4 s) |
| 22:48–22:50 | `node tests/seccion.js catalogo` | **15 de 15**, más "sin errores en la consola" y el pedido que llega con la ventana cerrada (17 OK), 2 min 5 s |
| 22:50–22:52 | `node tests/seccion.js paginas` | **28 de 28**, 1 min 39 s |
| 22:52–22:57 (11-12) | Las ocho tandas del navegador, de a una: la primera corrida | se cortó a las 22:57:16 con la sesión de la terminal (la máquina se reinició de noche: a la mañana todos los procesos eran de las 08:06): `e2e.js` ya había dado 174 de 174, y `iframes,cola,insignia` llevaba 10 OK y ninguna falla. No es una falla de la prueba |
| 08:07–08:22 (12-12) | Las ocho tandas, de nuevo desde el principio | **323 de 323**: `e2e.js` 174 (274 s) · `iframes,cola,insignia` 28 (128 s) · `ritmo,espera` 21 (87 s) · `orden…menores` 52 (67 s) · `fondos` 15 (46 s) · `imagenes` 12 (154 s) · `desplegable` 3 (5 s) · `paginas` 18 (157 s) |
| 08:22 | Estado antes | HEAD `21ce129`; ni carpeta, ni clave, ni accesos directos; `limpiar-avisos.ps1 -Mirar`: "estado limpio" |
| 08:22–08:23 | `npm run instalador`, desde `21ce129` (sin nada sin commitear fuera de la documentación, antes y después) | `dist/Manga-Reader-Instalador-0.12.5.exe`, 121.411.866 bytes (116 MB), SHA-256 `5f72474379d2e221…`, 41 s |
| 08:23 | El paquete contra el commit | los 16 de `src/` iguales byte a byte (`src/ui/ui.js`, 116.859 bytes; `src/galeria.js`, 35.344); los 6 de `generado/`, iguales a lo que `generar.js` sacó de la 2.11.11 |
| 08:23 | Instalado en otra carpeta (`/currentuser /S /D=…`) y `--humo` | código 0; HUMO OK, 71 botones (dos más: Parar y Seguir del catálogo), núcleo `manga-reader-ext(ver 11-12-2026-2)` |
| 08:23 | Lo tocado, leído del paquete instalado | `linksDeSerie` y `detectarCatalogo` en `generado/pagina.js`, iguales letra por letra a las del `content.js` de la 2.11.11, y `explorar` devolviendo `catalogo` y `series`; `src/galeria.js` con `caminar`, `listar` y `pararListado`, y `tests/galeria.js` corrido contra ese archivo: **32 de 32**; en `main.js`, `preload_ui.js`, `ui.js` e `index.html`, los canales, el pegado a los 150 ms, el link de texto y los seis elementos del catálogo |
| 08:23–08:33 | Sobre el instalado: `tests/seccion.js` paginas · catalogo · capitulos · la galería | **28 · 17 (15 de la sección y las 2 del final) · 15 · 54**, todas (98 s · 125 s · 24 s · 309 s) |
| 08:33 | El paquete instalado contra el de `dist` | 23 de 23 iguales byte a byte, y el `app.asar` entero igual |
| 08:33 | Desinstalado, `limpiar-avisos.ps1` con los dos ejecutables y `-Mirar` | código 0; "NADA DEL PROGRAMA: estado limpio" (no había nada que borrar) |

El paso del instalado contó "2 sin commitear fuera de los `.md`": son el `README.md` y el `DOCUMENTACION.md` de la carpeta de la versión, que van en el commit de documentación (git pone su ruta entre comillas, por los paréntesis, y el filtro no los reconoce como `.md`; pasó lo mismo en la 0.12.4). Los avisos de Windows no se probaron de nuevo: este trabajo no los tocó.

*El rojo contra `b4f80f7`* (las pruebas nuevas sobre el código de antes, en un árbol de trabajo aparte en ese commit, con la extensión 2.11.10 en `generado/`):

- **La sección del catálogo** (`node tests/seccion.js catalogo`, 22:26–22:27, 1 min 6 s): **15 fallas** y 1 OK (el pedido que llega con la ventana cerrada, que no es de esta sección). De las 15 comprobaciones nuevas, 11 fallan con su propio mensaje; las otras 4 no llegan a correr, porque el paso anterior toca algo que el código de antes no tiene, y se ven como 3 "no llegó". La 15.ª falla es "sin errores en la consola", por esos mismos toques. Cada una, por lo que le faltaba:
  - **El índice de tres páginas:** entra a "Todas las series" y muestra la primera página como si fuera todo: 10 series, sin cartel (no existe), y las páginas 2 y 3 sin pedir ("1 0 0"). El estado no dice cuántas series ni páginas.
  - **"Populares" y "Todas":** entra al primer candidato, "Populares": 5 series, "Todas" sin pedir ("0 0 0 0"), y no hay "Otros listados".
  - **La última página vacía:** 10 series de la primera página, ninguna otra pedida; no dice dónde paró.
  - **La página 2 repite la 1:** las 10 series coinciden por casualidad, pero la página 2 nunca se pidió ("0 0") y no dice nada de la repetición.
  - **El listado cortado:** 10 series, sin "se listaron 2 de 4 páginas" ni **Seguir** (dice "El listado sigue en más páginas: tocá Traer más páginas"). El paso siguiente, tocar **Seguir**, no llega: el botón no existe.
  - **El capítulo:** tampoco salta en el código de antes (y el listado no se pide), pero el link al listado es un botón y no el link de texto: "(sin link de texto)". Es la única que falla solo por el link: que un capítulo no salte ya era así.
  - **El sitio que ya falló:** entra a "Directorio", que no trae series, y se queda ahí, sin aviso. La segunda vez lo vuelve a pedir ("pidió el directorio: 2") y no guardó nada del sitio.
  - **Pegar:** el evento `paste` no hace nada ("No llegó: que analice lo pegado sin tocar Analizar"; en pantalla sigue lo anterior). La comprobación del portapapeles no llega.
  - **El género:** los géneros son una pestaña de la lista ("Géneros y filtros (4)"), no hay chips, y el catálogo tiene 10 series. El paso de "Todas" no llega.
- **`tests/galeria.js` en Node** (22:14, 5 s): 24 OK y **8 fallas**, las 8 nuevas, todas por lo mismo: `listar` no existe ("x.g.listar is not a function").
- **Para que la sección pudiera correr contra el código de antes** no se tocó ese código. La prueba está escrita para eso: cada caso sigue aunque el anterior no llegue, y `api.olvidarSitios` se llama solo si existe.

*Lo que se apartó del pedido, y por qué.*
- **`detectarCatalogo` no existía:** el pedido la nombra como si estuviera ("suma señales"). La detección del programa era `catalogosDe`, en `explorar.js`. Se creó en `content.js`, como pide el punto 0, y `catalogosDe` quedó para la galería.
- **La documentación de la extensión va en una 4.23 nueva,** no en la 4.22: la 4.22 es de encontrar las páginas de un capítulo.
- **Una serie y un capítulo sin número tampoco saltan:** el pedido pone como condición solo "no es un capítulo con número". Con eso, pegar la página de una serie llevaría al catálogo y se perdería la lista de capítulos, y lo mismo un capítulo cuyo número no se lee. Salta la portada o una página cualquiera.
- **La vista de catálogo se arma al entrar** (pegar, Analizar, el link de texto, los otros listados), no al tocar un título dentro de una lista, que sigue con la exploración de siempre.
- **Un género lee su listado y filtra:** el sitio no dice a qué género es cada serie en el listado general. Para saberlo, se lee el listado del género (con el mismo recorrido) y se cruza con el catálogo.
- **"Un sitio conocido" para el portapapeles:** el de un favorito, una reciente, una serie seguida o una galería guardada. El pedido no lo define.
- **Una página del medio del listado se lee desde la primera:** si no, el catálogo empezaría en la página pegada y el orden no sería el del sitio.
- **La sección del catálogo y las comprobaciones de `listar` siguen aunque falle una:** contra el código de antes, el primer caso que no llega no corta los demás (se ve el rojo entero). La sección llama a `api.olvidarSitios` solo si existe, por la misma razón.
- **Las dos funciones nuevas de la extensión no tienen pruebas de Node propias:** se prueban por el programa, sobre páginas de verdad en Electron. `correr.sh` sigue en 677.

*Lo que sigue abierto.*
- **Un listado con tapas del tamaño de una página** cuyos títulos cuelgan de la dirección del propio listado (16.8): la exploración lo sigue tomando por un capítulo, y `clasificar` también.
- **Sin prueba en la interfaz:** el orden A-Z (la regla de las 10 letras está en `detectarCatalogo`; el orden, en `ordenarCatalogo`), **Parar** y el tope de 5.000 (el tope se prueba en Node, con 3). El portapapeles de verdad tampoco: en `--prueba` no se lee, se simula.
- **Un sitio que ya falló no se vuelve a probar nunca solo:** no hay un botón para olvidarlo (queda en `config.json`). El link de texto lo abre igual.
- **Nada contra un sitio real:** todo se probó contra los sitios de `tests/catalogos.js` y `tests/sitio.js`, en 127.0.0.1.
- **La extensión no usa las funciones nuevas.**
