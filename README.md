# 📖 Manga Reader

Dos herramientas para guardar capítulos de manga y cómics como **PDF**, **CBZ** o **imágenes sueltas**, con nombre y carpetas automáticos y sin las páginas de publicidad:

| | Qué es | Versión | Dónde está |
|---|---|---|---|
| 🧩 **La extensión** | Se usa desde Chrome, sobre la página que tenés abierta | 2.11.11 | `manga-reader-ext(ver 11-12-2026-2)/manga-reader-ext` |
| 🖥 **El programa** | Aplicación de escritorio: pegás una dirección y explorás lo que hay | 0.12.5 | `programa/` |

Funcionan por separado y comparten el mismo código para detectar páginas, armar nombres y generar los archivos. Son de uso personal, están en español y todo corre en tu máquina, sin servidor.

Lo último que cambió está en [Actualizaciones](#actualizaciones).

---

# 🧩 La extensión

JavaScript plano (Manifest V3), sin dependencias ni compilación.

## Qué hace

| | |
|---|---|
| 💾 **Guardar el capítulo abierto** | Detecta las páginas, arma el nombre y lo guarda en el formato que elijas |
| 📦 **Descargar varios capítulos** | Un rango ("del 1 al 50"), los que tildes en la lista, o una lista de links pegada. Si la lista de capítulos del sitio es un desplegable que dice "Cargando…" hasta que lo tocás, lo despierta sola |
| 📚 **Tomos** | Si la página separa los capítulos en tomos o sagas, los muestra agrupados y se marca un tomo entero con un clic |
| 🧹 **Filtro de publicidad** | Deja afuera logos, banners, avisos y páginas de créditos; se corrige con un clic en las miniaturas |
| 🔀 **Orden de las páginas** | Las miniaturas se arrastran o se mueven con ▲▼, se invierten o se ordenan por número: ese orden es el del PDF y el del CBZ |
| 🧭 **Adaptadores por sitio** | Donde el filtro no acierta, le decís con selectores CSS dónde están las páginas, y lo probás antes de guardarlo |
| 🪟 **Lectores en un iframe** | Encuentra las páginas aunque estén en un marco aparte, incluso de otro sitio |
| 📖 **Lectores de una página por vez** | Si el lector dice cuántas páginas tiene ("1 / 18") y muestra una sola, junta las que faltan: de la lista que trae la página, recorriendo el lector con "Siguiente" (y lo deja en la primera página) o armando la secuencia (`001.jpg`, `?p=`) que verifica antes de usar. Una imagen suelta (`…/01.jpg`) da el listado de su carpeta. Si faltan, lo dice: "el lector dice 18 y encontré 12" (y si no las pudo probar porque el sitio pidió esperar, lo dice así, en vez de darlas por inexistentes); también se cargan a mano (carpeta, total, desde y hasta) |
| 🛡 **Lo que llega mal** | Una imagen que el sitio frena (429, 503) se vuelve a pedir hasta 3 veces con lo que pida (hasta 2 minutos). Si no dice cuánto: con un 429, un minuto (se cambia en las opciones), sin pedirle otra imagen a ese sitio mientras tanto, y si la misma imagen vuelve a recibir un 429 se da por vencida y dice por qué (al probar si existen las páginas que faltan, ahí deja de pedirle a ese sitio, y la espera vale también para la prueba siguiente); con un 503, 2, 4 y 8 segundos. Una cortada se vuelve a pedir y, si el sitio la sirve así, va anotada; una página de error no entra. Lo que se arma se vuelve a leer antes de darlo por bueno, y lo incompleto lleva " (incompleto)" en el nombre |
| 🎨 **Páginas dibujadas de fondo** | Lectores que no usan `<img>` y pintan cada página como fondo (CSS, `image-set()`, SVG): toma las de una misma serie, en orden, y lo dice ("páginas dibujadas de fondo"). Las tapas de otras cosas alrededor no se ofrecen como si fueran el capítulo |
| ⏯ **Cola del lote** | Queda guardada: si se corta o algo falla, se reanuda o se reintenta. El ícono muestra el avance y al terminar llega una notificación, con botones para reintentar lo que falló (por el mismo camino que el botón del diálogo) y abrir la carpeta |
| 🐢 **Ritmo** | Pausa entre capítulos, descansos y espera automática cuando el sitio responde "esperá" (429 o 503), con la página de un capítulo o con sus imágenes (también las que carga la página: el capítulo no se guarda a medias): lo que el sitio pida (con tope de un minuto), o un minuto si no dice cuánto (ese minuto se cambia en las opciones, de 0 a 600 segundos, y vale también para cada imagen). Es la misma regla que usa el programa |
| ⌨️ **Teclado** | Los diálogos se usan sin mouse: Tab, flechas entre las miniaturas, espacio para incluir o quitar |
| 🗂 **Nombre y carpetas automáticos** | `Serie/Saga/Serie 0012`, con ceros adelante para que ordenen bien. Se cambia con una plantilla (`{serie}/{volumen}/{serie} {numero}`) |
| ✔ **Registro de guardados** | Avisa lo que ya guardaste, lo saltea en los lotes y muestra los capítulos que te faltan |
| 🔖 **Tu lista de sitios** | Accesos directos a tus sitios, divididos en descargables y para leer, con filtros |

---

## Instalación

No está en la tienda de Chrome: se carga a mano.

1. Bajá el repositorio: **Code → Download ZIP** y descomprimilo, o `git clone`.
2. Abrí `chrome://extensions` y activá **Modo desarrollador** (arriba a la derecha).
3. Tocá **Cargar descomprimida** y elegí la carpeta de la versión más nueva:

   ```
   manga-reader-ext(ver 22-11-2026-6)/manga-reader-ext
   ```

4. Fijá el ícono de la extensión en la barra para tenerlo a mano.

Funciona en Chrome de escritorio y en navegadores basados en Chromium que acepten extensiones descomprimidas.

### Actualizar a una versión nueva

Cada versión vive en su propia carpeta, así que actualizar es cargar otra carpeta:

1. En la versión que tenés cargada: ícono → **⚙️ Guardados, sagas, sitios y opciones** → **Exportar copia**. Al quitar la extensión se borra su registro, y la copia lo conserva.
2. En `chrome://extensions`, quitá la tarjeta vieja y cargá la carpeta nueva con **Cargar descomprimida**.
3. En la versión nueva: ⚙️ → **Importar copia**.

No hace falta recargar las pestañas abiertas.

> **Ojo con el nombre de las carpetas:** la más nueva no siempre es la última por orden alfabético. `manga-reader-ext(ver 22-11-2026)`, sin sufijo, es una versión vieja (2.6) que no funciona. La versión de cada carpeta está en su `manifest.json`, y `node tests/ultima_version.js` dice cuál es la última.

---

## Cómo se usa

### Guardar un capítulo

1. Abrí el capítulo.
2. Apretá `Alt+S`, o la burbuja 💾, o clic derecho → **Guardar capítulo**, o el ícono de la extensión.
3. Revisá el nombre y las miniaturas, y tocá **Guardar** (`Enter`).

- **El nombre se arma solo** con el título de la página: serie, saga y número. Se puede editar; cada `/` crea una carpeta.
- **La página se recorre sola** hasta el final para que carguen todas las imágenes, y vuelve a donde estabas.
- **Las miniaturas** muestran cada imagen encontrada. Las que parecen publicidad vienen destildadas con la etiqueta **AD**. Un clic incluye o quita cualquiera.
- **Guardar y siguiente ▶** (`Ctrl+Enter`) guarda y abre el capítulo que sigue, con el diálogo ya listo.
- Los archivos van a `Descargas/MangaReader/…`.

### Descargar varios capítulos

Ícono de la extensión → **📦 Descargar varios capítulos**. Funciona desde la página de un capítulo y desde la portada o el listado de la serie.

1. Escribí **Del … al …** y tocá **Marcar**, o tildá capítulos en la lista.
2. Elegí los formatos.
3. Tocá **Descargar**. El mismo botón después dice **Cancelar**.

Cada capítulo se abre solo en una pestaña al lado, se guarda con el mismo filtro y los mismos nombres que a mano, y la pestaña se cierra. Dejá abierta la pestaña desde donde lo iniciaste.

- **De dónde sale la lista:** de los links de la página, de un desplegable de capítulos, o de la dirección del capítulo si lleva el número al final.
- **Los ya guardados** figuran con ✔ y se saltean.
- **Al terminar** dice cuántos salieron y, de los que no, por qué.
- **Si 3 seguidos no tienen páginas**, el lote para solo en vez de seguir abriendo pestañas.
- **Tomos:** si la página separa los capítulos con títulos ("Tomo 3", "Volumen 2", "Saga de…"), arriba de la lista aparece la pestaña **Tomos**, con un renglón por tomo. Tildar uno marca todos sus capítulos.

### Pegar los links de los capítulos

Para cuando la lista no aparece sola, o ya tenés los links. En el mismo diálogo, abrí **Pegar los links de los capítulos**.

1. Pegá los links como los tengas: uno por renglón o todos juntos. Lo que no sea un link (títulos, texto suelto) se ignora.
2. Tocá **Usar estos links**. Quedan en la lista, marcados, cada uno con su número:
   - el que escribas adelante (`12: link`),
   - o el que trae el propio link (`…-manga-07-espanol.html` es el 7),
   - o, si no lo traen, el orden en que los pegaste, desde el número que elijas. También al revés, para listas que van del último al primero.
3. Escribí el nombre en **Serie**: los archivos salen como `Serie/Serie 0007`.
4. Tocá **Descargar**.

Abajo del cuadro dice cuántos links tomó, qué números faltan en el medio y cuántos estaban repetidos.

### Formatos

| Formato | Qué guarda |
|---|---|
| **PDF** | Una página por imagen, en su tamaño original. JPG y PNG van sin recomprimir; WebP se convierte a JPG de alta calidad. Marcado para leer de derecha a izquierda |
| **CBZ** | El formato de las apps de cómics: las imágenes originales numeradas y un `ComicInfo.xml` con serie, número y saga |
| **Imágenes** | Las originales en una carpeta, como `pagina_001.jpg`, con la extensión de su tipo real |

Los tres se pueden combinar: cada página se baja una sola vez.

### Burbuja flotante

En las páginas que parecen un capítulo aparece una burbuja 💾.

- **Clic:** abre "Guardar capítulo".
- **Arrastrar:** la movés a donde no moleste, y recuerda la posición.
- **i:** accesos rápidos, **No mostrar en este sitio** y **Ocultar en todos lados**.

### Tu lista de sitios

Ícono de la extensión → **📚 Sitios de manga y cómics**. La extensión no trae sitios cargados: la lista es la tuya.

- **Para cargarla:** ⚙️ → **Mis sitios de manga y cómics** → **Pegar una lista**. Se pega el texto como venga, con una dirección por renglón, y se detectan solos el nombre, la descripción, el tipo y el idioma.
- **Dos secciones:** 📥 Descargables y 👁 Para leer en el sitio, que se pliegan tocando el título.
- **Filtros** por tipo (manga, cómics) e idioma, y un buscador.
- **Tocar el nombre** abre el sitio en una pestaña nueva. La **i** muestra qué tiene.

### Guardados, sagas y opciones

Ícono de la extensión → **⚙️ Guardados, sagas, sitios y opciones**.

- **Capítulos guardados** por serie, con los que te faltan en el medio. **Exportar copia** e **Importar copia** para no perder el registro.
- **Sagas:** para que los capítulos de una serie se guarden en una carpeta por saga. Se cargan una por línea (`desde-hasta Nombre`).
- **Mis sitios:** pegar la lista, y agregar, editar o quitar de a uno.
- **Sitios donde la burbuja no aparece.**
- **Cómo se guardan los archivos:** la plantilla del nombre y las carpetas.
- **Ritmo de las descargas:** pausa entre capítulos, descansos, imágenes a la vez y cuánto esperar cuando el sitio dice "esperá" (429) sin decir cuánto (60 segundos de fábrica; con 0 reintenta enseguida).

### Plantilla de nombres

Por defecto los archivos salen como `Serie/Saga/Serie 0012`. En opciones → **Cómo se guardan los archivos** se puede escribir otra plantilla: una `/` crea una carpeta y lo que va entre llaves se reemplaza por el dato de cada capítulo.

| Marcador | Qué pone |
|---|---|
| `{serie}` | El nombre de la serie |
| `{numero}` | El número del capítulo, con 4 cifras (`0005`) |
| `{saga}` | La saga, si la serie las tiene cargadas |
| `{volumen}` | El tomo del capítulo. Solo al bajar varios desde una página que los separa en tomos |
| `{titulo}` | El nombre del capítulo en la lista. Solo al bajar varios |
| `{anio}` | El año en que lo guardás |
| `{sitio}` | El sitio de donde sale |

- **Hay cuatro armadas:** Predeterminada, Sin sagas, Por tomo (`{serie}/{volumen}/{serie} {numero}`) y Por año.
- **Vista previa:** debajo del campo se ve cómo quedaría un capítulo bajado en un lote y uno guardado de a uno.
- **Un dato vacío no deja rastro:** ni la carpeta, ni el guion que lo separaba.
- **Avisa** si faltan `{numero}` y `{titulo}` (todos los capítulos se llamarían igual) o si un marcador no existe.

El atajo `Alt+S` se cambia en `chrome://extensions/shortcuts`.

---

## Qué no hace

- **No guarda páginas protegidas.** Si un sitio entrega las páginas cifradas y su lector las arma en el momento, la extensión no las guarda: dice que no encontró páginas.
- **No adivina direcciones.** Si la dirección de un capítulo no lleva su número y la página no tiene links a los capítulos, el diálogo lo explica en vez de inventar una. Para eso está pegar los links.
- **Un lector de fondo tiene que parecerlo:** las páginas dibujadas de fondo entran si son una serie (dos o más con números, como `01.png`, `02.png`) y si no queda ninguna `<img>` que pueda ser una página. Un lector que dibuja una sola página por vez solo se reconoce dentro de un iframe; si no, hace falta un adaptador con "Las páginas están dibujadas de fondo".
- **No mira el disco:** si borrás un archivo a mano, el registro sigue diciendo que lo guardaste hasta que lo quites en opciones.

Usala con contenido que tengas derecho a guardar.

---

# 🖥 El programa

Aplicación de escritorio para Windows, hecha con Electron y JavaScript plano. Hace lo mismo que la extensión sin depender del navegador, y suma un explorador: pegás una dirección y te muestra por niveles lo que hay ahí.

## Qué hace

| | |
|---|---|
| 🔎 **Explorar por niveles** | De una página saca sus listas de links: títulos, capítulos numerados y en orden, y páginas. Tocar un título lo abre y muestra sus capítulos; solo los capítulos se tildan para bajar. Los géneros y filtros van en una pestaña aparte |
| 🗃 **El catálogo del sitio** | Pegás la dirección de un sitio y aparece su catálogo solo, completo y real, sin apretar nada. Prueba hasta tres links al listado ("Todas", "Catálogo", "Biblioteca"…) y se queda con el que trae series: "Todas" le gana a "Populares". Lee el listado entero, página por página, hasta el total que dice su paginación, con un cartel "cargando el resto · 3 de 47 páginas" y **Parar**; si se corta, dice "se listaron 30 de 47 páginas" y **Seguir** lee lo que falta. Cada serie es un link real, con su tapa y su título, en el orden del sitio (o de la A a la Z si el índice va por letra). Los géneros filtran el catálogo sin salir de él. Un capítulo no salta a ningún lado, y si en un sitio el listado no traía series, no lo vuelve a probar: queda el link "El listado completo ›". Una portada llena de tapas no la confunde con un capítulo |
| 🖼 **Tapas** | Si la página muestra la tapa de cada título, la lista se ve como un mosaico de tapas. Un botón vuelve a la lista de renglones |
| 🌐 **Ver todo el sitio** | La galería del sitio: todos los títulos de su listado, cada uno con su tapa, juntados recorriendo las páginas del listado (con tope, Cancelar y "Seguir desde donde quedó"). Con buscador y filtros: lo que ya tengo, lo que me falta, con y sin tapa, desaparecidas, tipo e idioma. Queda guardada por sitio (también si la máquina se suspende o Windows se apaga en el medio) y se refresca cuando lo pedís. Desde ahí se abren los títulos, se marcan series y se baja lo nuevo de todas juntas |
| 🔎 **Buscar en el sitio** | Si la página tiene buscador, queda un cuadro en el programa: escribís un nombre y muestra lo que trae el buscador del propio sitio |
| 🧩 **Listas incompletas o escondidas** | Abre la pestaña "Capítulos", toca "Ver más", baja los paneles con barra propia y despierta el desplegable de capítulos que dice "Cargando…" hasta que se lo toca. Si la página muestra solo el primer capítulo y el último, "Completar" suma los del medio por número |
| 📑 **Listados largos** | Baja hasta el final para ver lo que la página carga de a poco. "Traer más páginas" suma las 10 siguientes y "Traer todas" sigue hasta el final |
| 📚 **Volúmenes y sagas** | Si la página separa los capítulos en volúmenes o sagas, aparecen agrupados y se tilda el grupo entero |
| 🧹 **Revisar páginas** | En un capítulo, muestra todas sus imágenes con lo que tomó por publicidad apagado y el motivo. Un toque pone o saca cada una |
| 📖 **Lectores de una página por vez** | Igual que la extensión: si el lector dice "1 / 18" y muestra una sola, junta las demás (la lista de la página, recorrerlo, la secuencia verificada, el listado de una carpeta). "Revisar páginas" dice el hueco ("el lector dice 18 y encontré 12"), y si no pudo probar las que faltan porque el sitio pidió esperar, también lo dice. Tiene "Cargar a mano": carpeta, total, desde y hasta |
| ✔ **Lo que ya tenés** | Marca en la lista los capítulos que ya están en la carpeta, dice cuáles faltan y los tilda. Los reconoce aunque estén con otro nombre. Lo que quedó con páginas de menos cuenta como que falta |
| 🩺 **Revisar carpeta** | Lee por dentro los archivos de una serie (también los de tu colección) y lista los rotos, los cortos y los incompletos. "Bajar lo que falta" pide solo las páginas que les faltan y reemplaza el archivo, con el mismo nombre y en el mismo lugar, cuando el nuevo sale entero |
| 🛟 **No perder trabajo** | Cuenta las páginas de cada capítulo antes de escribirlo y relee el archivo escrito. Lo que sale con páginas de menos lleva "(incompleto)" en el nombre y no pasa por bajado. Lo que ya llegó queda guardado: un corte de red, un reintento o una pausa no lo vuelven a pedir. Con poco espacio en el disco, la cola se pausa sola |
| 🗂 **Registro e historial** | Anota todo lo que baja. Lo que ya bajaste queda marcado aunque muevas o borres los archivos, y en un catálogo se ve qué títulos ya tenés empezados |
| 💽 **Tu colección** | Otras carpetas donde mirar lo que ya tenés, como la de Google Drive de tu máquina. Avisa si alguna no está a la vista, y deja atar a una serie una carpeta que se llama distinto |
| 📌 **Siguiendo** | Las series que seguís: "Buscar lo nuevo" dice qué capítulos hay que no tenés y los baja de un toque |
| 📦 **Cola de descargas** | Baja de a un capítulo y muestra en qué anda cada uno. Se cancela (el capítulo en curso se corta en el acto, sin dejar nada a medias), y se reintenta todo lo que falló sin volver a pedir lo que ya había llegado. Si el sitio pide esperar, frena igual que la extensión, también entre una prueba de páginas y la bajada; cuánto esperar cuando no dice cuánto se cambia en Ajustes. Avisa al terminar con los botones de la ventana (Reintentar, Limpiar, Abrir carpeta) y muestra el avance en la barra de tareas |
| 📁 **Carpeta a elección** | Guarda donde quieras, y saltea lo que ya está mirando el disco: lee cada archivo por dentro, así que uno roto o cortado se vuelve a bajar |
| 🗂 **Nombres y sagas** | `Serie/Saga/Serie 0012` por defecto. Se cambia con una plantilla (`{serie}/{volumen}/{serie} {numero} - {titulo}`) y se cargan sagas propias |
| 🔗 **Pegar links** | Igual que en la extensión: una lista de links con el número de cada uno |
| ⭐ **Favoritos** | Tu lista de sitios, catálogos y series: pegás un link o muchos y quedan guardados; cada uno se analiza con un clic. Se filtran por tipo e idioma |
| 🕘 **Recientes** | Las últimas direcciones que analizaste a mano, a un toque |
| 📄 **Mismos formatos** | PDF, CBZ e imágenes, armados con el mismo código que la extensión |

## Cómo abrirlo

**Con el instalador.** Hace falta [Node.js](https://nodejs.org) 22 o más nuevo para armarlo una vez:

```bash
cd programa
npm install            # una sola vez
npm run instalador     # arma dist/Manga-Reader-Instalador-<versión>.exe
```

Ese `.exe` se instala como cualquier programa y deja su acceso directo. No está firmado: la primera vez Windows puede mostrar "Windows protegió su PC"; se sigue con **Más información → Ejecutar de todas formas**.

**Desde el código**, sin instalar: `npm start` en la carpeta `programa`.

De las dos formas usa los mismos datos (favoritos, opciones y sagas).

## Cómo se usa

1. Pegá una dirección arriba: se analiza sola (también se puede escribir y tocar **Analizar**). Puede ser la portada de un sitio, un catálogo, una serie o un capítulo. Si al abrir el programa tenés copiada una dirección de un sitio que ya usaste, la analiza solo.
2. Si es la portada de un sitio, entra sola a su catálogo y lo lee entero (el cartel de arriba dice cuántas páginas lleva). Tocá un título (o su tapa): se abre su página y aparece la lista de **Capítulos**. La ruta de arriba sirve para volver al catálogo tal como quedó, y los chips de géneros lo filtran.
3. Si un listado que no es el catálogo sigue en más páginas, tocá **Traer más páginas** o **Traer todas**. Para ir directo a una serie, escribí su nombre en **🔎 Buscar en este sitio…** (aparece cuando el sitio tiene buscador).
4. Tildá los capítulos que querés, elegí formatos y carpeta a la derecha, y tocá **Descargar**.

Al entrar a un título, su nombre queda puesto como **Serie** y la lista marca con **✔ ya está** los capítulos que ya tenés en la carpeta. **Marcar los que faltan** tilda el resto.

En la página de un capítulo, **Revisar páginas** muestra todas sus imágenes antes de bajarlo:

- Las que van tienen borde verde y su número; las que tomó por publicidad están apagadas, con el motivo.
- Un toque sobre una imagen la pone o la saca.
- **Descargar N páginas** baja exactamente las elegidas.

Para ver un sitio entero de una vez está **Ver todo el sitio**, al lado de Analizar. Con cualquier dirección del sitio (su listado, una serie o un capítulo) arma la galería: todos los títulos del listado, con su tapa.

- Mientras recorre el listado muestra cuántas páginas y cuántos títulos lleva. **Cancelar** corta y deja lo juntado.
- Lee hasta el **tope** de páginas (60; se cambia ahí mismo). Si el listado es más largo, dice que quedó incompleta y por qué, y **Seguir desde donde quedó** continúa.
- Arriba están el **buscador** y los **filtros**: lo que ya tengo, lo que me falta, con tapa, sin tapa, desaparecidas y, si el sitio los dice, tipo e idioma. Se combinan, y quedan puestos para la próxima vez.
- **Tocar una tapa** abre sus capítulos, como siempre; un botón vuelve a la galería. El nombre de ese título se pone en "Serie"; si habías escrito otro a mano, queda en un chip al lado ("escrito: …") y con un clic vuelve.
- Con la **casilla** de cada tapa se marcan series: **Buscar lo nuevo** dice qué capítulos hay que no tenés, y **Encolar lo nuevo** los baja todos. Las marcas se guardan solas.
- Con más de 600 títulos, **Mostrar 600 más** agrega la tanda siguiente al final.
- La galería queda **guardada**: la próxima vez aparece al instante, con su fecha. **Refrescar** la recorre de nuevo; lo que ya no está en el sitio queda marcado como desaparecido.

Para no pegar siempre las mismas direcciones está **⭐ Favoritos**. Al abrirlo aparecen el cuadro para pegar y, debajo, tu lista:

- **Pegá un link o muchos** en el cuadro y quedan guardados en el momento, todos juntos. Uno por renglón y escritos como los tengas (`Nombre: https://sitio.com/ — nota`), igual que "Mis sitios" en la extensión. También sirve el archivo de sitios que exporta la extensión.
- **＋ La dirección de arriba** guarda la que estás mirando.
- **Tocar un favorito** lo analiza. Se puede buscar, filtrar por tipo e idioma, y quitar de a uno o todos.

Lo que todavía le falta y cómo está armado: [programa/README.md](programa/README.md).

---

# Actualizaciones

Lo más nuevo arriba. El historial completo de la extensión está en la sección 15 de [DOCUMENTACION.md](DOCUMENTACION.md).

### 11-12-2026 · Programa 0.12.5 y extensión 2.11.11: el catálogo del sitio, solo, completo y real

La carpeta de la extensión es `manga-reader-ext(ver 11-12-2026-2)`. El detalle está al final de la sección 16.19 de [DOCUMENTACION.md](DOCUMENTACION.md).

- **Pegar la dirección de un sitio muestra su catálogo, sin apretar nada.** Pegar ya analiza (sin tocar Analizar), y al abrir el programa se usa la dirección copiada si es de un sitio que ya usaste.
- **Elige el listado, no toma el primero:** desde la portada (o una página que no es un capítulo, ni una serie, ni ya un listado) prueba hasta tres links al listado completo y se queda con el que trae series. "Todas" le gana a "Populares", que queda arriba como "Otros listados del sitio: Populares ›".
- **Lo lee entero antes de llamarlo catálogo:** la primera página se ve enseguida, con "cargando el resto · 3 de 47 páginas" y **Parar**. Sigue los números de página o "Siguiente" hasta el total de la paginación, sin repetir series. Para si una página viene vacía, repite lo de antes o no abre (y al tope de 5.000 páginas, avisando). Si no llegó al total: "se listaron 30 de 47 páginas" y **Seguir**.
- **Entradas reales y en orden:** cada serie es un link a su página, con tapa y título. El orden es el del sitio, o de la A a la Z si el índice va por letra.
- **Los géneros filtran** el catálogo sin salir de él.
- **Sin botones que apretar:** en el catálogo no queda el botón del listado; fuera de él, el link de texto "El listado completo ›".
- **Frenos:** un capítulo con número nunca salta. Si el listado no traía series, vuelve a la página pegada y lo dice, y no lo vuelve a probar en ese sitio.
- **La galería ("Ver todo el sitio") ahora sigue una barra de páginas de solo números.**
- **La extensión (2.11.11)** suma las dos funciones que reconocen un listado (sus links de serie y su paginación). Las usa el programa; la extensión no cambia lo que hace.
- **Probado sobre lo commiteado** (`21ce129`):
  - 466 comprobaciones del programa (eran 443): la sección nueva del catálogo (15: el índice de tres páginas, "Populares" contra "Todas", la última página vacía, la página que repite, el listado cortado y "Seguir", el capítulo que no salta, el sitio que ya falló, pegar y el portapapeles, el género que filtra) y 8 de Node del recorrido del listado;
  - contra `b4f80f7` (lo de antes) no pasa ninguna de las 23 nuevas: 19 fallan, cada una por lo que le faltaba, y 4 no llegan a correr porque el paso anterior toca algo que no existía;
  - las 677 de Node de la extensión y, en el navegador, las ocho tandas de a una: 323 de 323 (`e2e.js` 174 · `iframes,cola,insignia` 28 · `ritmo,espera` 21 · `orden…menores` 52 · `fondos` 15 · `imagenes` 12 · `desplegable` 3 · `paginas` 18);
  - el instalador, armado desde el commit, instalado en otra carpeta y probado ahí (el catálogo, la galería, las listas de capítulos y encontrar las páginas). El paquete es igual byte a byte al commit; al final se desinstaló y Windows quedó sin nada del programa.
- **Sigue abierto:** un listado con tapas del tamaño de una página sigue pasando por capítulo; el orden A-Z, Parar y el tope de 5.000 no se prueban desde la interfaz; un sitio que ya falló no tiene botón para olvidarlo; nada se probó contra un sitio real.

### 11-12-2026 · Programa 0.12.4 y extensión 2.11.10: el freno en el armado y en la verificación del programa

La carpeta de la extensión es `manga-reader-ext(ver 11-12-2026)`. El detalle está al final de la sección 16.19 de [DOCUMENTACION.md](DOCUMENTACION.md).

- **La extensión (2.11.10):** guardar un capítulo enseguida después de una prueba de páginas cortada ahora espera lo que el sitio pidió, y lo que el sitio le pide al guardado vale para la prueba que siga. Hasta la 2.11.9 cada guardado arrancaba sin freno y lo que frenaba moría con él. La extensión tampoco cierra el documento donde se arma todo mientras dure ese freno.
- **El programa prueba las páginas con el mismo código que la extensión:** cuando un lector dice "1 / 8" y muestra 2, el programa prueba si existen las que faltan. Antes lo hacía por su cuenta, sin reintentos ni esperas: ante un "esperá" (429) seguía pidiendo y daba las páginas por inexistentes. Ahora, como la extensión:
  - corta al primer "esperá" vencido de un sitio, y las que no pidió vuelven marcadas;
  - las de otro sitio siguen, y un "estoy ocupado" (503) no corta;
  - el freno pasa de una prueba a la siguiente y del programa a la bajada, ida y vuelta.
- **Lo dice:** "Revisar páginas" agrega "no pude probar las que faltan: el sitio pidió esperar (no quiere decir que no existan)". En la cola, ese capítulo es una espera: no se arma con las 2 que hay y el sitio queda frenado.
- **En Ajustes**, cuánto esperar cuando el sitio dice "esperá" sin decir cuánto (de 0 a 600 segundos; 60 de fábrica) y "Volver al de siempre". Vale para la cola, la bajada y la prueba de páginas. Una imagen no espera más de 2 minutos de una vez.
- **Probado sobre lo commiteado** (`6364c40`):
  - las 677 comprobaciones de Node de la extensión (eran 674): el guardado que espera el freno, el freno del guardado que ve la prueba siguiente, y el documento que no se cierra;
  - las 443 del programa (eran 432) y su sección "encontrar las páginas" sola (28): el corte, el otro sitio, el 503 que no corta, la marca, el freno entre dos pruebas, el freno que llega a la bajada y vuelve, el campo de Ajustes, el texto de "Revisar páginas" y la cola;
  - contra `edca39a` (lo de antes) fallan las 3 nuevas de Node de la extensión, 1 de `tests/freno.js` y las 10 nuevas de la sección del programa, cada una por lo que le faltaba;
  - en el navegador, las ocho tandas de a una: 323 de 323;
  - el instalador, armado desde el commit, instalado en otra carpeta y probado ahí (el código nuevo leído del paquete instalado, con las pruebas de Node de la espera y del freno corridas sobre esos archivos; encontrar las páginas, no perder trabajo, cortar). El paquete es igual byte a byte al commit; al final se desinstaló y Windows quedó sin nada del programa.
- **Sigue abierto:** un 429 de un sitio real sigue sin verse; el programa pide 3 páginas o más para armar un capítulo y la extensión, 1 si el lector dice su total.

### 08-12-2026 · Programa 0.12.3 y extensión 2.11.9: la verificación que corta y el freno que pasa

La carpeta de la extensión es `manga-reader-ext(ver 08-12-2026-4)`. El detalle está al final de la sección 16.19 de [DOCUMENTACION.md](DOCUMENTACION.md).

- **Lo que pasaba:** cuando la extensión prueba si existen las páginas que el lector no muestra (la primera, la del medio y la última de una secuencia), un sitio que contesta 429 a todo la hacía esperar unos 2 minutos por dirección: 6 minutos con tres, 40 con veinte. La pestaña se cansaba antes y el armador seguía pidiendo de fondo. Y el diálogo decía "el lector dice 8 y encontré 2", como si las que faltaban no existieran.
- **Ahora corta:** cuando una dirección se da por vencida por un 429, no se le pide ninguna más a ese sitio en esa prueba. Las que no se pidieron vuelven en su lugar, marcadas "no se pidió: el sitio pidió esperar". Las de otro sitio siguen, y un 503 ("estoy ocupado") no corta.
- **El freno pasa de una prueba a la siguiente:** la espera queda guardada por sitio (los vencidos se borran solos, y hay un tope de 50 sitios), y la prueba siguiente la respeta. La extensión cerraba el documento donde se arma todo apenas quedaba sin trabajo, y el freno se perdía: ahora no lo cierra mientras dure. Con las dos cosas, una prueba contra un sitio que contesta 429 a todo se resuelve en una espera y no en veinte.
- **El diálogo lo dice:** "no pude probar las que faltan: el sitio pidió esperar (no quiere decir que no existan)", y el aviso al guardar también. En un lote, ese capítulo queda para reintentar como cualquier espera.
- **La documentación aclara** que una imagen no espera más de 2 minutos de una vez: en las opciones, un tiempo mayor que 120 segundos solo alarga lo que frena el lote.
- **Probado sobre lo commiteado** (`916b09d`):
  - las 674 comprobaciones de Node de la extensión (eran 665): el corte, la dirección de otro sitio, el 503 que no corta, la marca, la poda y el tope del freno, el documento que no se cierra, y los avisos de la verificación; las dos pruebas del freno en la verificación y en el SVG ahora miden contra el momento en que se puso el freno, no contra el reloj;
  - contra la 2.11.8 fallan 9 en Node y 2 en el navegador; contra la 2.11.7, 10 de las de descargas;
  - las 432 del programa y su sección "encontrar las páginas" sola (18);
  - en el navegador, las ocho tandas de a una: 323 de 323 (eran 321), con un lector de prueba nuevo cuyas imágenes le contestan 429 al armador;
  - el instalador, armado desde el commit, instalado en otra carpeta y probado ahí (el código nuevo leído del paquete instalado, con las pruebas de Node de la espera y del freno corridas sobre esos archivos; encontrar las páginas, no perder trabajo, cortar). El paquete es igual byte a byte al commit; al final se desinstaló y Windows quedó sin nada del programa.
- **Sigue abierto:** el freno que pasa vale entre pruebas, no al guardar (guardar enseguida después de una prueba cortada no espera ese freno); el capítulo de un lote cuya prueba se cortó no tiene una prueba propia (de a uno sí); la verificación del programa no tiene freno ni corta; el programa no tiene el ajuste del ritmo (usa siempre 60 segundos); un 429 de un sitio real sigue sin verse.

### 08-12-2026 · Programa 0.12.2 y extensión 2.11.8: lo que quedó alrededor del 429

La carpeta de la extensión es `manga-reader-ext(ver 08-12-2026-3)`. El detalle está al final de la sección 16.19 de [DOCUMENTACION.md](DOCUMENTACION.md).

- **La verificación de direcciones respeta el freno:** cuando la extensión prueba si una secuencia de páginas existe (la primera, la del medio y la última), si el sitio pide esperar con una, la siguiente no sale antes. Y la imagen que una página SVG trae por dirección espera el mismo freno que las demás del capítulo.
- **El minuto que se espera ante un 429 sin decir cuánto se cambia en las opciones** (⚙️ → Ritmo de las descargas, de 0 a 600 segundos; 60 si no tocás nada, con 0 reintenta enseguida) y vale igual para el lote y para cada imagen. Antes el lote lo respetaba y las imágenes no, y no había dónde cambiarlo.
- **Si la misma imagen vuelve a recibir un 429 sin decir cuánto, se da por vencida** y dice por qué ("el sitio volvió a pedir esperar, sin decir cuánto"): una espera de un minuto por imagen en vez de tres. Si el sitio dice cuánto, se respeta hasta 3 veces como antes; con un 503 no cambió nada.
- **Probado sobre lo commiteado** (`35c36ce`):
  - las 665 comprobaciones de Node de la extensión (eran 653), con la plomería del freno en la verificación y en el SVG, el ritmo hasta cada pedido y una prueba de punta a punta contra un servidor de verdad en la máquina (la imagen responde 429 sin decir cuánto, se espera, y sale entera);
  - contra la 2.11.7 fallan 10 en Node (las nuevas y las dos que cambiaron de regla) y 3 en el navegador (ahí la imagen esperó 60 segundos en vez de los 2 del ritmo guardado);
  - las 432 del programa y su sección "encontrar las páginas" sola (18);
  - en el navegador, las ocho tandas de a una: 321 de 321 (eran 318);
  - el instalador, armado desde el commit, instalado en otra carpeta y probado ahí (lo tocado leído del paquete instalado, con las pruebas de Node de la espera y del freno corridas sobre esos archivos; encontrar las páginas, no perder trabajo, cortar). El paquete es igual byte a byte al commit; al final se desinstaló y Windows quedó sin nada del programa.
- **Quedaba abierto:** contra un sitio que contesta 429 a todo, la verificación tardaba unos 2 minutos por dirección, y el freno no pasaba de un pedido de verificación al siguiente (las dos las cerró la 2.11.9). Siguen abiertas: la verificación del programa no tiene freno, y el programa no tiene el ajuste del ritmo (usa siempre 60 segundos).

### 08-12-2026 · Programa 0.12.1 y extensión 2.11.7: el 429 en las imágenes

La carpeta de la extensión es `manga-reader-ext(ver 08-12-2026-2)`. El detalle está al final de la sección 16.19 de [DOCUMENTACION.md](DOCUMENTACION.md).

- **Lo que pasaba:** si una imagen recibía un 429 ("me estás pidiendo demasiado") sin decir cuánto esperar, se volvía a pedir a los 2, 4 y 8 segundos, como con un 503, y las demás imágenes del sitio seguían pidiendo. Un sitio que acababa de pedir calma recibía 4 pedidos en 14 segundos por cada imagen, con cuatro a la vez.
- **Ahora:** con un 429 sin `Retry-After` se espera un minuto antes de cada reintento (hasta 3), y mientras tanto no se le pide ninguna otra imagen a ese sitio. Con un 503 sigue siendo 2, 4 y 8 segundos, y si el sitio dice cuánto, se espera eso (hasta 2 minutos). Vale para la extensión y para el programa.
- **Probado sobre lo commiteado** (`d2a9552`):
  - las 653 comprobaciones de Node de la extensión (eran 647), con la espera sobre la función pura (429 sin cabecera: 60 s en cada reintento; 503: 2, 4 y 8 s; 429 con `Retry-After: 30`: 30 s) y la del freno en el armador (6 pedidos; la 5.ª imagen espera el freno);
  - contra la 2.11.6 fallan 5: 4 de la espera y la del freno;
  - las 432 del programa, y su sección "encontrar las páginas" sola (18);
  - en el navegador, de nuevo las tres tandas que en la fase 2 habían corrido antes del último arreglo: 83 de 83;
  - el instalador, armado desde el commit, instalado en otra carpeta y probado ahí (la espera y el freno leídos del paquete instalado, encontrar las páginas, no perder trabajo, cortar). El paquete es igual byte a byte al commit; al final se desinstaló y Windows quedó sin nada del programa.
- **Quedaba abierto** que ninguna prueba del navegador ni del programa mandaba un 429 sin cabecera a una imagen (con la regla nueva tardaría tres minutos por imagen): lo cerró la 2.11.8.

### 08-12-2026 · Programa 0.12.0, fase 2, y extensión 2.11.6: encontrar las páginas

La detección nueva está en la extensión y el programa la usa igual. El detalle está en las secciones 4.22 y 16.19 de [DOCUMENTACION.md](DOCUMENTACION.md).

- **Lectores que muestran una página por vez.** Si el lector dice cuántas tiene ("1 / 18"), se juntan las demás:
  - de la lista que trae la página;
  - recorriendo el lector con "Siguiente", y después vuelve a la primera página;
  - armando la secuencia (`001.jpg`, `?p=7`), que se prueba antes de usarla.

  Si el lector no dice su total ni tiene "Siguiente", todo queda como antes.
- **Una imagen suelta** (`…/01.jpg`) da el listado de su carpeta.
- **Si faltan páginas, se dice:** "el lector dice 18 y encontré 12". De a uno se guarda con " (incompleto)"; en un lote queda para reintentar, salvo que el intento anterior haya encontrado lo mismo.
- **Cargar a mano:** carpeta, total, desde y hasta, en el diálogo de guardar y en "Revisar páginas". No baja nada hasta confirmar.
- **Lo que llega mal:**
  - una imagen que el sitio frena (429 o 503) ya no corta el capítulo: se vuelve a pedir hasta 3 veces, con lo que pida el sitio (hasta 2 minutos), y si no sale se dice cuál fue;
  - una imagen cortada se vuelve a pedir y, si el sitio la sirve así, va anotada "cortada en el sitio";
  - una página de error no entra como página;
  - la extensión vuelve a leer lo que arma antes de darlo por bueno.
- **"Borrar el crudo"** pregunta si borrar también el de los capítulos incompletos.
- **Probado sobre lo commiteado** (`fe4dc38`):
  - las 432 comprobaciones del programa (eran 413) y las 647 de Node de la extensión (eran 602);
  - en el navegador, las 318 de las ocho tandas, con un área nueva de 16;
  - las pruebas nuevas, corridas también con el código de antes, fallan: 59 en Node, las 16 del navegador, 3 de la integridad del programa, y la sección nueva del programa se corta después de 10;
  - contra one-piece-fans2.com, igual que antes (15 páginas, 1201 capítulos);
  - el instalador, armado desde el commit, instalado en otra carpeta y probado ahí (encontrar las páginas, no perder trabajo, cortar, la galería y la suspensión). El paquete es igual byte a byte al commit; al final se desinstaló y Windows quedó sin nada del programa.
- **Sigue abierto:**
  - un lector con un link por página, o que pasa de página con un gesto, no se recorre;
  - el total se lee solo del contador del lector (no de la página de la serie);
  - no se probó un lector de una página por vez de un sitio real: los casos son los del sitio de prueba.

### 07-12-2026 · Programa 0.12.0, fase 1: la segunda revisión

Una revisión de punta a punta de lo que hizo la fase 1, con dos revisiones independientes además de la propia. Lo que encontraron quedó arreglado y con su prueba. El detalle está en la sección 16.18 de [DOCUMENTACION.md](DOCUMENTACION.md).

- **Reintentar podía armar un capítulo "entero" con páginas corridas o repetidas.** Pasaba si la vez anterior la página no había cargado alguna imagen, o si el mismo capítulo se había bajado de dos direcciones. Ahora las páginas de un archivo ya bajado se reusan solo si se sabe cuál es cada una.
- **Una página de error que el sitio manda en lugar de la imagen** (un "probá más tarde" con código 200) quedaba guardada y entraba al CBZ como una página más. Ahora no se guarda, el CBZ no pasa la verificación y, al reintentar, esa página se vuelve a pedir.
- **Bajar de nuevo en imágenes, sin saltear, un capítulo que ya estaba** mezclaba las páginas nuevas con las de antes, y "Reintentar" podía borrar las de antes. Ahora lo nuevo va a una carpeta aparte ("Serie 0003 (1)").
- **Revisar carpeta y saltear se equivocan menos:**
  - un archivo que no se pudo leer (tomado por otro programa, o en Drive sin conexión) ya no se da por roto;
  - tampoco un PDF que los lectores abren bien, un RAR con extensión `.cbz` ni una página SVG;
  - lo que agrega macOS al comprimir y los nombres repetidos ya no cuentan como páginas;
  - una carpeta con una página renombrada se vuelve a leer.
- **El crudo de un capítulo que se completó por otro lado** ya se puede borrar.
- **Probado sobre lo commiteado** (`255d118`):
  - las 413 comprobaciones del programa (eran 381) y las 602 de Node de la extensión;
  - las pruebas nuevas, corridas también con el código de antes: fallan todas;
  - el instalador, armado desde el commit, instalado en otra carpeta y probado ahí: no perder trabajo, cortar, la galería y la suspensión.

  El paquete es igual byte a byte al commit. Al final se desinstaló y Windows quedó sin nada del programa.
- **Sigue abierto:**
  - una imagen cortada dentro de una carpeta de imágenes no se ve, porque se mira su cabecera;
  - un PDF de otro programa con el índice comprimido se revisa por encima;
  - quedan dos cosas para decidir: si lo ya verificado se reconoce también por la fecha de cambio de Windows, y qué hacer con el crudo de un capítulo que nunca se va a completar.

### 07-12-2026 · Programa 0.12.0, fase 1: no perder trabajo

Que un capítulo cortado, roto o con páginas de menos no pase por bajado, y que lo que ya llegó no se vuelva a pedir.

- **Cada capítulo se cuenta antes de escribirlo y se relee después:** el CBZ con el control de cada página, el PDF con su índice. Lo que sale con páginas de menos, o no queda igual a lo que se armó, lleva " (incompleto)" en el nombre y queda así en el registro. El sufijo se apaga en Ajustes.
- **Saltear ya no se fía del nombre:** lee el archivo entero, y uno roto o cortado se vuelve a bajar. Lo que ya revisó no lo vuelve a leer mientras no cambie (en Google Drive, leer es bajar).
- **Lo que ya llegó no se vuelve a pedir:** queda guardado en la carpeta de datos del programa (el "crudo") hasta que el capítulo sale entero. Un corte de red, Reintentar o una pausa siguen desde ahí, y la cola lo dice: "5 ya estaban bajadas". Al abrir el programa se borra solo el crudo que no se usa hace 30 días, salvo el de lo que está en la cola o quedó incompleto.
- **Revisar carpeta**, en la lista de capítulos de una serie y en el Historial: lista los archivos rotos, cortos e incompletos, con **Bajar lo que falta** (pide solo lo que no estaba entero y reemplaza el archivo, con el mismo nombre y en el mismo lugar, cuando el nuevo sale verificado; el viejo va a la papelera) y **Marcar incompleto**.
- **Espacio en disco:** con menos de 500 MB libres (se cambia en Ajustes), la cola se pausa sola, también en medio de un capítulo, sin perder lo bajado. **Seguir** vuelve a medir; **Seguir igual** sigue hasta que termine la cola.
- **Ajustes**, en el panel Guardar: el sufijo, el espacio mínimo, y el tamaño del crudo con un botón para borrarlo.
- **Los avisos de Windows del programa de desarrollo** (`npm start`) usan su propio identificador: con el programa instalado en la misma máquina, los botones de su aviso ya no van a parar al de desarrollo.
- **Probado sobre lo commiteado** (`a95e816`): las 381 comprobaciones del programa (eran 313) y las 602 de Node de la extensión. Las pruebas nuevas se probaron a sí mismas: con cada una de cinco partes apagadas a propósito (el crudo, leer el archivo al saltear, contar, medir el espacio, verificar), fallan. El instalador, armado desde el commit, se instaló en otra carpeta y se probó ahí (no perder trabajo, cortar, la galería y la suspensión). El paquete es igual byte a byte al commit. Los botones del aviso dieron 4 de 4 con el de desarrollo, con el instalado (con el acceso directo del de desarrollo puesto, el caso que antes daba 1 de 4) y al revés. Al final se desinstaló y Windows quedó sin nada del programa.
- **Sigue abierto:** el total de páginas que declara el sitio (es la fase 2: hoy cuenta las que juntó más las que no cargaron); un corte de red y un disco lleno de verdad (se probaron con el sitio de prueba y simulando el espacio); el aviso de Windows de la pausa por espacio, que no se vio en pantalla.

### 06-12-2026 · Finales de línea (fase 0 de la 0.12.0)

La casa en orden antes de la 0.12.0. No cambia nada de lo que hacen la extensión ni el programa.

- **Git guarda los archivos tal cual, y todos los de texto van en CRLF** (`.gitattributes` con `-text`). Antes git los convertía al sacarlos y casi todos estaban en LF en la carpeta de trabajo, así que un clon nuevo no tenía los mismos bytes que esta carpeta y un instalador armado desde un clon no salía igual al armado acá. Ahora un clon trae exactamente lo mismo. El contenido no cambió: solo los finales de línea, en un commit aparte.
- **`correr.sh` avisa** si un archivo de texto quedó en LF o mezclado, y dice cuál.
- **Documentación:** los ítems de la prueba de avisos salieron de la lista de la galería a una propia.
- Probado sobre lo commiteado (`46ee6b7`): las 602 comprobaciones en Node, las 313 del programa, las de la extensión en el navegador (174 y 128), y el instalador armado desde el commit, instalado en otra carpeta y probado ahí (las secciones de la galería, de cortar y de capítulos, la suspensión, la galería grande y la larga, y los avisos con sus botones). El paquete es igual byte a byte al commit. Al final se desinstaló y Windows quedó sin nada del programa.

### 05-12-2026 · Extensión 2.11.5 y programa 0.11.4

Lo que quedaba abierto, cerrado, y lo que encontraron las pruebas nuevas.

- **Tu sitio principal, entero en "Descargar varios capítulos".** En one-piece-fans2.com la lista de capítulos es un desplegable que dice "Cargando..." hasta que alguien lo toca; recién ahí trae los 1.201 capítulos. La extensión veía uno solo y sugería "del 1 al 1". Ahora lo despierta sola al abrir el diálogo (un clic que no elige nada ni cambia de página) y la lista sale con los 1.201, del 1 al 1201. Probado contra el sitio real: lista completa y un lote del 1200 y el 1201, enteros, en 13 s. El programa usa la misma regla en el explorador.
- **Páginas SVG con texto encima,** que se dibujan enteras: la primera prueba de ese camino en un navegador encontró que con el ancho en % (como en Issuu) salían achicadas a la mitad. Arreglado.
- **El programa, un error al cerrar:** si la interfaz pedía algo justo cuando se cerraba su ventana, el pedido rompía con "Object has been destroyed". Ahora contesta como a una ventana desconocida.
- **Cancelar mientras busca las páginas** tiene su prueba (era lo único que faltaba de cortar un capítulo en el medio).
- **Instalado en otra carpeta,** en silencio, dos veces. Para todos los usuarios no se pudo: pide permisos de administrador.
- **Herramientas de prueba:** `probar_sitio.js` no arrancaba desde la 2.11.4 (un error de sintaxis): arreglado, con `TOCAR=1` para tocar los desplegables antes de mirar. `correr.sh` revisa ahora la sintaxis de todas las herramientas de prueba. `seccion.js` corre la sección que se elija (`galeria`, `cortar` o `capitulos`).
- **Probado dos veces sobre lo commiteado:** en el repositorio y en un clon nuevo de GitHub, con su propio instalador instalado en otra carpeta. Pasaron las 602 de Node, las 313 de `npm run prueba`, las 174 + 128 del navegador, la suspensión, la galería con 33.000 títulos, la de 300 páginas y los botones del aviso. Contra one-piece-fans2.com, los 1.201 capítulos las dos veces. En la segunda vuelta, los botones del aviso fallaron una vez: había quedado el acceso directo del programa de desarrollo, que usa el mismo identificador de avisos, y Windows le mandó los clics a él. Con Windows limpio, 4 de 4.
- **Sigue abierto:** los botones del aviso cuando en la misma máquina están el programa de desarrollo (`npm start`) y el instalado (usan el mismo identificador y Windows elige uno; arreglo propuesto: un identificador distinto para el de desarrollo); instalar para todos los usuarios; la suspensión y el apagado de Windows de verdad; un 429 o un 503 que mande un sitio por su cuenta; una corrida de horas contra un sitio real.

### 05-12-2026 · Programa 0.11.3

La galería ya no pierde nada si la máquina se suspende o Windows se apaga con el programa abierto.

- **Al suspenderse la máquina,** lo de la galería que esperaba se escribe en ese momento: las marcas de series, y un recorrido en curso tal como va. Si la máquina vuelve, el recorrido sigue como si nada. Si no vuelve (se quedó sin batería), al abrir el programa la galería está con lo juntado y "Seguir desde donde quedó" sigue desde esa página. Antes, un recorrido suspendido en la página 3 que moría ahí no dejaba nada, y había que empezar de cero.
- **Al apagarse, reiniciarse o cerrarse la sesión de Windows,** se guarda lo mismo que al cerrar el programa (Windows no le avisa al programa como cuando lo cerrás vos).
- **`node tests/suspender.js`** (nueva): el programa de verdad, con los eventos de Windows hechos llegar desde adentro: 7 de 7, y contra la 0.11.2, 4 fallas. Y 4 casos nuevos en `tests/galeria.js`.
- **Los botones del aviso contra el programa de desarrollo,** que habían quedado sin correr en la 0.11.2: 4 de 4.
- **Probado dos veces, sobre lo commiteado:** primero en el repositorio, después en un clon nuevo de GitHub con su propio instalador. Cada vez, todas las suites de la extensión (601 en Node y 298 en el navegador) y del programa (310), las pruebas sueltas de la galería, y el programa instalado en limpio y desinstalado. Todo en verde. En la segunda vuelta, la prueba de avisos falló tres veces porque la pantalla estaba apagada (nadie usaba la máquina desde hacía casi una hora); con la pantalla prendida, 4 de 4.
- **`tests/prender-pantalla.ps1`** (nuevo): prende la pantalla antes de la prueba de avisos con un movimiento de mouse de verdad. Mover el puntero, como se hacía, no alcanza si la máquina lleva rato sin usarse: se prende y se vuelve a apagar.
- **Sigue abierto:** la suspensión y el apagado de verdad (los eventos se le hicieron llegar al programa); un 429 o un 503 que mande un sitio por su cuenta; una corrida de horas contra un sitio real; e instalar con el asistente.

### 26-11-2026 · Programa 0.11.2

Lo que quedaba abierto de la galería, cerrado punto por punto.

- **Las marcas se guardan juntas:** cada casilla escribía en el disco la galería entera (10,8 MB con 33.000 títulos: diez marcas eran 10 escrituras y 107,7 MB). Ahora es una sola escritura, un segundo y medio después de la última marca. Se escribe antes si hace falta: al cerrar el programa, al empezar un recorrido y al pasar a otro sitio.
- **"Mostrar 600 más" agrega las tarjetas al final** en vez de volver a dibujar todas: con 6.000 a la vista tardaba 420 ms y ahora 37, y las que ya estaban no se tocan. La casilla de una tapa tampoco redibuja la grilla: con 6.600 a la vista tardaba medio segundo, y ahora 19 ms.
- **Desde la galería, el título que tocás manda:** su nombre se pone siempre en "Serie". Si habías escrito otro a mano, queda en un chip ("escrito: One Piece") y con un clic vuelve. Desde la exploración por nivel, la regla de siempre: lo escrito a mano no se pisa.
- **Lo que fallaba contra el paquete (41 de 42)** era una comprobación que esperaba capítulos bajados por otra parte de la suite: era de la prueba, no de la galería ni del ejecutable. Ahora la sección se basta sola, y `node tests/seccion.js` (nuevo) la corre sola; con `--ejecutable=`, contra el instalado.
- **Instalada y probada instalada:** el instalador de la 0.11.2 se instaló en limpio y, sobre el instalado, pasaron la sección de la galería (53 de 53), los botones del aviso apretados de verdad (4 de 4), la galería con 33.000 títulos y la corrida de 300 páginas. Después se desinstaló. El instalador queda en `programa/dist/`.
- **Un 503 y un 429 en la quinta página de un listado, con el proxy de prueba:** la galería corta, dice el motivo y deja el sitio frenado. Al retomar no pierde ni repite ningún título, y no vuelve a pedir las páginas que ya tenía.
- **Una corrida larga** (`node tests/galeria-larga.js`, nuevo): un catálogo de prueba de 300 páginas con 12 títulos cada una, de punta a punta, en 23 min 38 s (12,7 páginas por minuto), sin repetir ni perder ninguno de los 3.600. La primera vez la ventana terminó usando 2,5 veces la memoria del principio, porque la galería se volvía a dibujar entera con cada página. Ahora suma las tarjetas al final, y terminó en 1,86 veces.
- **Pruebas:** 306 comprobaciones del programa en 12 min 20 s (eran 292).
- **Lo instalado es lo commiteado:** el paquete sobre el que se corrió todo es igual, archivo por archivo, al código commiteado, y la suite sobre lo commiteado dio 306 de 306 en 12 min 18 s.
- **Sigue abierto:** un 429 o un 503 que mande un sitio por su cuenta; una corrida de horas contra un sitio real (la de 300 páginas es un recorte, con un catálogo de prueba); `npm run avisos` contra el programa de desarrollo, que no se volvió a correr después de cambiar la prueba (solo contra el instalado); e instalar con el asistente, en otra carpeta o para todos los usuarios (se instaló en silencio).

### 26-11-2026 · Programa 0.11.1

Lo que la 0.11.0 había dejado sin probar, y un arreglo que salió de ahí.

- **Marcar series en una galería grande:** con 33.000 títulos, cada casilla tardaba de 0,6 a 0,7 s, porque cada marca traía de nuevo la galería entera. Ahora tarda menos de 0,1 s.
- **La galería con un catálogo grande** (`node tests/galeria-grande.js`, nuevo): con una galería guardada de 33.000 títulos y una colección de 1.540 carpetas, abrirla lleva 0,7 s, y buscar o filtrar, menos de 50 ms. Al abrir se piden solo las 20 tapas que quedan a la vista. Nada de lo que se hace a mano pasa de un segundo.
- **Corrida real con el tope de fábrica** (zonatmo.org, 07:18): 1.435 títulos en 60 páginas, en 5 min 28 s, todos con tapa. "Seguir desde donde quedó" sumó 144 más en 6 páginas, y "Buscar lo nuevo" de 2 series marcadas encontró 139 capítulos, sin bajar nada.
- **El programa empaquetado:** se armó el instalador de la 0.11.1 (`programa/dist/`, 116 MB). Su paquete pasa la prueba de humo y la sección de la galería. No se instaló.
- **Pruebas:** 292 comprobaciones del programa en 10 min 42 s (una más: lo que devuelve marcar). Las de navegador de la extensión, que no se corrían desde la 2.11.4, se corrieron de nuevo: las 14 secciones de siempre (174) y las cinco tandas de la 2.11 (28, 18, 52, 14 y 12), todas en verde.
- **Sigue abierto:** un recorrido de horas de punta a punta (el más largo es de 66 páginas) y un 429 o un 503 que mande un sitio por su cuenta en medio de un listado.

### 25-11-2026 · Programa 0.11.0

La galería del sitio: un botón nuevo, **Ver todo el sitio**, al lado de Analizar.

- **Qué hace:** toma la dirección pegada y arma la galería del sitio: todos los títulos de su listado, cada uno con su tapa, con buscador y filtros. No cambia la exploración por niveles: la usa por detrás, y lo que se ve es la galería y el avance.
- **Por dónde empieza:** si la dirección es un listado, ahí. Si es un capítulo o una serie, sube sola hasta el listado (por el link al listado completo, o por la dirección). Si el sitio no tiene un listado recorrible, lo dice con esas palabras y muestra la página con la exploración de siempre.
- **El recorrido:** cada página se analiza con lo mismo que usa Analizar, y se pasa a la siguiente por la paginación que ya lee (enlace siguiente, números con la siguiente marcada, "Cargar más", lo que carga al bajar). Para cuando no hay más páginas, cuando dos seguidas no traen nada nuevo, al llegar al tope (60 páginas por corrida, se sube hasta 5.000) o al cancelar. Va con la pausa de la cola y respeta el freno del sitio. Lo que queda incompleto dice por qué, y "Seguir desde donde quedó" continúa.
- **Todas las tarjetas de cada página:** en la primera prueba real (zonatmo.org) la galería traía una parte chica del catálogo, solo los manhwas. Ese sitio pone el tipo en la dirección (`/library/manga/…`, `/library/manhwa/…`) y la exploración arma una lista por tipo; la galería tomaba una sola. Ahora toma la lista y, además, las otras tarjetas con tapa de la misma grilla: 24 de 24 por página.
- **Tapas:** las del sitio, pedidas con el Referer de la página donde se vieron. Si una no carga, un recuadro con la inicial; sin tapas, la galería funciona igual.
- **Filtros:** por nombre, lo que ya tengo, lo que me falta, con tapa, sin tapa, desaparecidas, y tipo e idioma si el sitio los dice. Se combinan y se recuerdan.
- **Guardada por sitio,** con su fecha: se refresca cuando lo pedís. Lo que deja de aparecer queda marcado como desaparecido, no se borra. Un recorrido largo se guarda cada 5 páginas y al cerrar el programa.
- **Desde la galería:** tocar una tapa abre sus capítulos con la exploración de siempre; se marcan series, "Buscar lo nuevo" junta lo de todas y "Encolar lo nuevo" lo baja por la cola de siempre.
- **Corridas reales:** contra zonatmo.org (22:03, tope 12), 284 títulos en 12 páginas en 71,7 s, de cinco tipos, y las 36 tapas pedidas cargaron. Su Biblioteca tiene unas 1.360 páginas (unos 33.000 títulos): entera son más de dos horas, y con el tope de fábrica una corrida trae 1.440. Contra one-piece-fans2.com (22:01), que no tiene catálogo, lo dice ("no tiene un listado recorrible") y muestra el capítulo con la exploración de siempre. Contra ahira.com.ar (22:05), 66 títulos en una página, completa y con sus tapas.
- **Lo que no recorre:** una barra de páginas de solo números (lo dice y queda incompleta); un listado con tapas del tamaño de una página cuyos títulos cuelgan de su propia dirección (la exploración lo toma por un capítulo); y un catálogo grande entero de una sola vez (son horas: se sube el tope o se sigue de a corridas).
- **Pruebas:** 291 comprobaciones (eran 234), en 10 min 47 s: 15 en Node (`node tests/galeria.js`) y 42 contra un sitio de prueba nuevo, por la interfaz y por el programa. `node tests/galeria-real.js <dirección> [tope]` hace la corrida real sin dejar nada.

### 25-11-2026 · Programa 0.10.4

Lo que había quedado abierto de la 0.10.3: el primer aviso, cortar un intento en el medio, el proxy sin caché, el 429 sin cuerpo, el proxy con el programa ya abierto y los botones del aviso en el programa instalado.

- **El primer aviso de fin de cola sale en pantalla.** Electron crea su acceso directo en el menú Inicio con el primer aviso, y ese aviso se iba al centro de notificaciones. Ahora el programa lo prepara al arrancar: si el acceso directo no está, muestra un aviso mudo (con eso Electron lo crea), y si la cola termina en los primeros segundos su aviso espera hasta 5 s, porque Windows tarda en tomar un acceso directo nuevo (medido: un aviso en el primer segundo se pierde y arrastra al siguiente; a los 2 s sale). Con el programa instalado no hace falta nada. La prueba ya no vuelve a mostrar un aviso que no aparece, y `npm run avisos:limpio` la corre desde cero: borra antes el acceso directo y las claves del programa. Desde cero pasó tres veces (19:45, 20:00 y 20:06), y con el acceso directo ya creado, una (20:08).
- **Cancelar y Reintentar cortan en el acto.** El intento viejo seguía con su ventana abierta hasta terminar el paso en el que estaba. Ahora se cierra su ventana, se corta el armador y se borra lo que alcanzó a escribir antes de que salga el nuevo. Probado con la página tardando en abrir, con el armador bajando y con los archivos escribiéndose: la ventana vieja se cerró en menos de 2 s y quedó un solo archivo entero, sin "(1)". Cancelar solo tampoco deja nada del capítulo.
- **El proxy pide sin caché.** Con el proxy en uso, el programa limpia la caché al empezar y pide lo de ese sitio con `no-cache`: el armador vuelve a pedir por el proxy las imágenes que la página ya bajó, y el proxy lo puede cortar. Sin el proxy, todo sigue como siempre.
- **Corrida real** contra one-piece-fans2.com (`node programa/tests/proxy-real.js`, nuevo): con `--codigo 503 --solo imagenes --desde 3 --veces 2` (19:56), el capítulo 1104 quedó incompleto, sin ningún archivo y con el motivo, y al reintentar (un minuto después) bajó las 13 páginas en un solo PDF. Y lo que la 0.10.3 no podía, cortar al armador en un sitio real (19:58, capítulo 1105, 503 en sus 6 pedidos de una página que la página había bajado bien): incompleto sin archivo, y al reintentar, entero.
- **El 429 sin cuerpo: el arreglo era preventivo.** En Electron 45.4.1 un 429 o un 503 sin cuerpo llega como cualquier otro, con su código; el camino que agregó la 0.10.3 no ocurre. Quedó en el código marcado como preventivo, y la comprobación ahora mira por dónde se supo de verdad.
- **`MR_PROXY` con el programa ya abierto:** la ventana que estaba lo dice, con un botón para cerrar y abrir de nuevo con el proxy (`npm run proxy-abierto`, 4 de 4).
- **El programa instalado:** se armó el instalador, se instaló y se apretaron los tres botones del aviso con clics reales sobre el instalado: tres corridas (20:11, 20:13 y, con el instalador del código final, 20:41), 4 de 4 las tres. En las dos instalaciones limpias, el primer aviso después de instalar salió en pantalla. Después se desinstaló; el instalador queda en `programa/dist/`.
- **Pruebas:** 234 comprobaciones (eran 226), en 7 min 46 s. Aparte, con ventanas y avisos de verdad: `npm run avisos` y `npm run avisos:limpio` (4), `npm run proxy-abierto` (4) y `node tests/proxy-real.js` contra un sitio real.
- **Sigue abierto:** un 429 o un 503 que mande un sitio por su cuenta. El proxy inyecta, no observa: one-piece-fans2.com contestó 200 a todo lo que le llegó.

### 25-11-2026 · Extensión 2.11.4

Un 503 en las imágenes que carga la página corta el capítulo de un lote, igual que uno en la página. La carpeta es `manga-reader-ext(ver 24-11-2026-3)`.

- **Lo que pasaba:** si el sitio contestaba 429 o 503 a una página cuando la cargaba la página misma, la imagen quedaba rota sin decir por qué y el lote guardaba el capítulo con las que habían cargado (en la prueba, un PDF de 5 páginas de un capítulo de 6), sin frenar al sitio. El programa ya lo veía desde la 0.10.3; el lote, que es el uso principal de la extensión, no.
- **Ahora:** mientras un lote tiene un capítulo abierto, la extensión escucha también las imágenes; cada marco dice sus páginas y cuáles cargaron, y antes de pedirle que guarde se decide con la regla del programa: cuenta una página que no cargó (o una de su carpeta); un banner o un aviso de otra carpeta no corta nada, y una que después cargó no faltó. Si cuenta, el sitio queda frenado por el mismo camino de siempre, no se escribe nada y el capítulo queda para Reintentar con "el sitio pidió esperar (HTTP 503)". Si ya estaba guardado, sigue siendo "ya estaba". Guardando de a uno se guarda lo que bajó, con el motivo, y no queda anotado como guardado.
- **Un lector de una página por vez** (como Issuu): el diálogo lo dice ("el lector muestra una página por vez: se guarda la que está a la vista").
- **Los botones de la notificación:** cada uno hace lo que dice aunque la cola haya cambiado desde que se mostró (antes "Mostrar la carpeta" podía reintentar); Reintentar llega a la pestaña de la serie por el mismo camino que el botón del diálogo, también si estaba descartada, y respeta el freno. Se prueban disparando la acción como Chrome; el toque real sigue a mano.
- **Un tercer intento** de un capítulo que falló dos veces, desde la cola: probado, respeta el freno.
- **Revisión:** cuatro revisores con un escéptico por hallazgo confirmaron 24 problemas de la primera versión (carga diferida, adaptadores, una carpeta por página, redirecciones, `srcset`, reintentos con otra consulta, la notificación de otro lote, pestañas descartadas, pruebas que no podían fallar); quedaron arreglados, cada uno con su prueba.
- **En el programa:** `pareceListado` mira primero las imágenes grandes: un catálogo con un capítulo destacado dibujado de fondo ya no pasa por un capítulo (va sin cambio de versión hasta la 0.10.4).
- **Pruebas:** 601 en Node (35 nuevas) y un área nueva en el navegador, `imagenes` (12; 10 fallan contra la 2.11.3); las 14 secciones de siempre (174), las otras áreas de la 2.11 y `fondos` siguen en verde; el programa, 226.
- **Sigue abierto:** un 429 o un 503 que mande un sitio por su cuenta. El proxy de prueba inyecta, no observa: dice qué hacen la extensión y el programa con esas respuestas, no qué manda un sitio cuando de verdad se satura.

### 24-11-2026 · Programa 0.10.3

El mismo freno que la extensión, un proxy para provocar un 429 o un 503 de verdad, y botones en el aviso de fin de cola.

- **El freno es uno solo.** Ante un 429 o un 503 sin `Retry-After`, el programa seguía con la pausa de siempre (1,5 s) y la extensión frenaba un minuto; el que baja de a muchos es el programa. Ahora los dos usan la misma regla (`esperaDelSitio` de la extensión, sobre `esperaPedida`): lo pedido con tope de un minuto; un minuto sin cabecera, con basura o con una fecha vencida; nada con `Retry-After: 0`. Está escrita una sola vez, en la sección 4.19 de [DOCUMENTACION.md](DOCUMENTACION.md).
- **Nada a medias.** Si una imagen queda afuera porque el sitio pidió esperar, el capítulo queda "incompleto · no guardé nada, para no dejarlo a medias", sin ningún archivo. Lo mismo si el sitio contesta 429 o 503 a las páginas que carga la página misma: una corrida real lo encontró guardando 3 páginas de 17 como "listo", y ya no pasa (decide la carpeta de las páginas, así que un aviso o la tapa de un "relacionado" que fallan no cortan el capítulo). Un 429 sin cuerpo también frena.
- **Proxy de prueba** (`programa/tests/proxy.js`, sin dependencias): reenvía a un sitio de verdad e inyecta 429 o 503, con o sin `Retry-After`, con contador y corte desde el pedido N. El programa lo usa con `MR_PROXY=…` o `--proxy=…`; sin eso, todo va directo.
- **Corrida real** contra one-piece-fans2.com a través del proxy (24-11-2026, 08:59 a 09:02, y antes 07:58 a 08:01 con el mismo resultado): con un 503 y `Retry-After: 5`, el pedido siguiente salió a los 5,1 s; con un 429 sin cabecera, a los 60,1 s; con un 503 en tres imágenes de la página, quedó incompleto sin archivo y al reintentar esperó el minuto y bajó las 14 páginas.
- **Botones en el aviso de fin de cola:** "Reintentar N que falló", "Limpiar terminados" y "Abrir carpeta", los mismos de la ventana y por el mismo camino. Apretados de verdad con UI Automation (`npm run avisos`, dos corridas seguidas a las 08:56 y 08:57): el reintento respetó el freno (clic a los 3,9 s de un 503 sin cabecera, pedido nuevo a los 60,1 s), y los otros dos hicieron lo suyo. En el camino apareció un error: el programa guardaba solo el último aviso y Electron perdía los botones de uno anterior; ahora guarda los últimos 10.
- **El reintento no se gasta:** un capítulo que falló dos veces se vuelve a reintentar, respetando el freno. Y si se cancela y se reintenta en medio de una bajada, el reintento ya no se pierde (arreglado por una revisión; sin prueba automática).
- **El explorador usa la detección nueva de la extensión:** la página de prueba de fondos sale como capítulo, con sus 8 páginas y ninguna tapa.
- **Pruebas:** 224 comprobaciones (eran 191), en 6 min 28 s (la 0.10.2 tardaba 5 min 3 s; la espera real que suma el proxy son unos 15 s: el minuto sin cabecera se lee y se cancela, no se espera).
- **Falta:** el programa instalado (con su propio acceso directo) no se probó con los botones; el corte en las imágenes que pide el armador no se puede provocar en un sitio real a través del proxy (las toma de la caché de la página); y el primer aviso después de que Electron crea su acceso directo en el menú Inicio no sale en pantalla.

### 24-11-2026 · Extensión 2.11.3

Páginas dibujadas de fondo, sin ofrecer las tapas de alrededor. La carpeta es `manga-reader-ext(ver 24-11-2026-2)`.

- **Lo que pasaba:** un lector que pinta cada página de fondo (CSS o SVG, como Issuu) no tenía `<img>` que la extensión viera, y se quedaba con cualquier imagen suelta de la página. En Issuu guardó 18 tapas de otras publicaciones: peor que fallar, porque parecía que anduvo.
- **Ahora** junta las imágenes de fondo del estilo calculado, de los atributos de carga diferida (`data-bg`), de las reglas (con `image-set()`) y de los `<image>` de SVG, y toma la serie que parece un lector (`01.png`, `02.png`… juntas en un bloque), en orden. Sin el mínimo de 250 px. Con imágenes de las dos clases, ganan las `<img>`; los fondos entran si no hay ninguna, o si un adaptador lo pide (casilla nueva "Las páginas están dibujadas de fondo"). El diálogo lo dice: "páginas dibujadas de fondo".
- **Lo que no son páginas:** tarjetas de un listado (aunque el link esté al lado y no envolviendo la imagen), recomendados de otro sitio, tiras de miniaturas, adornos desparramados por la página (también los de un sitio empaquetado), íconos incrustados, solo degradés. Si el lector de fondo no se puede leer, dice que no encontró páginas y no ofrece las imágenes sueltas.
- **Issuu, de verdad (24-11-2026):** con el lector cargado, el diálogo se abre en su iframe con "1 de 1 páginas · páginas dibujadas de fondo" y guarda la página que el lector tiene dibujada; si se abre antes de que cargue, dice "Lo que hay son tapas que llevan a otras páginas del sitio" y no guarda nada. **Las 18 tapas no volvieron a aparecer.** Comic Rocket (lector `<img>` en un iframe de otro sitio) quedó igual que con la 2.11.2.
- **Revisión:** tres pasadas adversariales encontraron casos donde la primera versión ofrecía adornos como páginas o hacía aparecer la burbuja en páginas comunes (diarios, foros, catálogos); quedaron arreglados y cada uno con su prueba.
- **Páginas SVG:** se usa el escaneo de adentro sin recodificar (embebido o por dirección), y si hay algo más dibujado, se dibuja entero.
- **Pruebas:** 566 comprobaciones en Node (`test_fondos.js`, 50, nueva) y un área nueva en el navegador (`fondos`, 14: contra la 2.11.2 fallan 11, que guardaba las 18 tapas de la página de prueba); las 14 secciones de siempre (174) y las otras áreas de la 2.11 (98) siguen en verde.
- **Falta:** un lector que muestra de a una página en la página de arriba (no en un iframe), uno cuyas páginas llevan cada una a otra página, y una página SVG con texto encima (se dibuja, sin prueba en el navegador). En la extensión, un 503 en las imágenes que carga la página no se veía (en el programa sí): resuelto en la 2.11.4.

### 24-11-2026 · Extensión 2.11.2

El sitio dice cuánto esperar, también con la página del capítulo. La carpeta es `manga-reader-ext(ver 24-11-2026)`.

- **`Retry-After` de la página del capítulo.** Hasta la 2.11.1 la extensión lo leía solo de las imágenes; si lo pedía la página, el lote paraba siempre un minuto. Ahora lo lee de la respuesta de la página (con el permiso `webRequest`) y frena lo que el sitio pidió: 12 s si dice 12, un minuto si dice 300 (el tope), y un minuto si no dice cuánto o manda algo que no se entiende. Un sitio que no dice cuánto pidió un minuto: no se baja a los 2, 4 u 8 s de una imagen suelta.
- **Frena todo el lote de ese sitio**, con la cuenta regresiva que ya existía ("sigo en N s"): el reintento del capítulo y también el capítulo que sigue, que antes salía enseguida.
- **El permiso nuevo no cambia nada al instalar:** Chromium muestra las mismas tres advertencias que antes, y `chrome://extensions` no marca advertencias ni errores. Se escucha solo mientras un lote tiene un capítulo abierto.
- **Pruebas:** 510 comprobaciones en Node (13 nuevas) y un área nueva en el navegador (`espera`, 10): con `Retry-After: 4` el reintento llegó a los 4,7 s y el capítulo siguiente a los 4,5 s; sin cabecera la cuenta arranca en 60 y el capítulo no se vuelve a pedir antes. Contra la 2.11.1, 4 de esas fallan (esperaba 60,9 s y el siguiente no esperaba). Los pedidos que cuenta el área `ritmo` ya no están escritos a mano: salen de las constantes del armador.
- **Contra sitios reales** (detalle y horas en la sección 11 de la documentación): un capítulo **dentro de un iframe** de otro sitio (Comic Rocket mostrando The Oatmeal) se guardó entero con un adaptador, y sin él salieron 2 de 7 viñetas por el tamaño mínimo. Issuu va en un iframe pero dibuja las páginas como fondo CSS y la extensión no las ve, e Internet Archive no usa iframe. Para provocar un **429 o un 503**: 20 capítulos seguidos sin pausa con la extensión, 20 con el programa y una ráfaga de 120 pedidos; one-piece-fans2.com no limitó nunca.
- **`probar_sitio.js`** dice qué marcos tiene la página y en cuál se abrió el diálogo, baja el capítulo abierto con `guardar`, y acepta `PAUSA`, `CONCURRENCIA` y `ADAPTADOR`.
- **También se corrigió la documentación del aviso de versión nueva:** el popup de la 2.11.0 mostró "Hay una versión nueva: 2.11.1" el 23-11-2026, ya subida la 2.11.1; el documento decía que eso no se había visto.
- **Falta:** el freno no mira la respuesta de un iframe del lector (solo la de la página); los botones de la notificación siguen sin poder apretarse desde una prueba; y un 429 o un 503 real no se pudo provocar.

### 23-11-2026 · Programa 0.10.2

Lee lo que el sitio pide esperar:

- **`Retry-After` se respeta.** Cuando un sitio responde 429 o 503 y dice cuánto esperar, el programa no le vuelve a pedir nada antes de ese tiempo (con tope de un minuto): ni el capítulo que sigue en la cola ni un reintento, aunque toques **Reintentar** enseguida. El renglón muestra "el sitio pidió esperar: sigo en N s". Si el sitio no dice cuánto, corre la pausa de siempre. Antes seguía con la pausa fija entre capítulos, dijera lo que dijera el sitio.
- **Vale para la página del capítulo y para sus imágenes.** El armador ahora carga las mismas reglas que la extensión (`ajustes.js`): una imagen que responde 503 con `Retry-After: 3` se vuelve a pedir a los 3 segundos, no a los 2 de siempre.
- **El motivo queda a la vista:** "La página respondió HTTP 503: el sitio pidió esperar", o "no bajó la página 3 · el sitio pidió esperar (HTTP 503)" en un capítulo incompleto.
- **Pruebas:** `npm run prueba` hace 191 comprobaciones. La página "inestable" vuelve a fallar con 503 (en la 0.10.1 había pasado a 500 y el 503 quedaba sin probar): lo hace las seis veces que el armador la pide, y se comprueba que las esperas ocurrieron contando los pedidos y midiendo el tiempo entre el primero y el último (más de 16 s). Hay capítulos nuevos de un sitio "ocupado": 503 en la página sin `Retry-After` y con él, y en una imagen; en cada caso se mide cuánto pasó hasta el pedido siguiente.
- **Falta:** la espera es por sitio y solo para la cola de descargas; explorar una página no la mira. Sin `Retry-After` no se inventa una espera: queda la pausa de siempre.

### 23-11-2026 · Extensión 2.11.1

Cierre de la 2.11: una revisión, sin funciones nuevas. La carpeta es `manga-reader-ext(ver 23-11-2026-2)`.

- **Un 503 vale lo mismo que un 429, lo responda la página del capítulo o sus imágenes.** Antes, si eran las imágenes, se reintentaban unos segundos y después contaba como una falla común: el lote seguía pidiéndole al sitio. Ahora el lote para un minuto (una vez), reintenta ese capítulo y, si sigue igual, lo deja en la cola con "el sitio pidió esperar" para **Reintentar**.
- **Un capítulo de un lote no se guarda a medias por eso.** Apenas una página queda afuera porque el sitio pidió esperar, el armador deja de pedir las demás y no arma nada: cuando se reintenta sale entero y con su nombre, sin un `nombre (1)` al lado. Guardando de a uno se sigue guardando lo que bajó, y el aviso dice el motivo.
- **Reintentar y Reanudar ya no dejan a la vista el final del lote anterior.** El estado cambia a "Preparando el lote…" en el momento del clic (como ya pasaba al arrancar un lote común), y un segundo clic apurado no cancela lo que recién arrancó. Si todo lo que le faltaba a una cola ya lo guardaste de a uno, Reanudar lo dice y la cierra en vez de quedar ofrecida para siempre.
- **Con un adaptador no queda nada del filtro automático.** Seguían valiendo el lado mínimo, la carpeta con más imágenes y el mínimo de 3 páginas: un capítulo en tiras (más bajas que 250 px), o con cada página en su carpeta, no se encontraba aunque el adaptador las señalara. Y un adaptador con un selector inválido ahora se avisa en el diálogo.
- **Limpieza:** se sacó el manejador de un mensaje (`count`) que ya nadie mandaba.
- **Pruebas:** 17 comprobaciones más en Node (497) y 15 más en el navegador (`tests/e2e_211.js`, 96); 8 de esas 15 fallan contra la 2.11.0. Quedó probada la casilla "Saltear los que ya guardé" destildada (los links ya guardados entran igual y no hay aviso de descartados), que andaba pero no tenía prueba. Las dos comprobaciones de `e2e.js` que dependían de que la versión trajera `ajustes.js` ahora comparan siempre, contra el texto de la versión que se corre.
- **A mano y contra un sitio real:** el pedido a GitHub del aviso de versión nueva se hizo de verdad (`tests/probar_version.js`: respondió 200 y leyó la 2.11.0, también desde el popup), y la sección 11 de la documentación trae los pasos para probar a mano los botones de la notificación y lo que se corrió contra un sitio real.
- **Falta:** los botones de la notificación siguen sin poder apretarse desde una prueba (los dibuja Windows); no se provocó un 503 en un sitio real; y la extensión no lee `Retry-After` de la página de un capítulo, solo de las imágenes (para el lote usa la parada de un minuto).

### 23-11-2026 · Extensión 2.11.0

Diez cambios y tres menores. La carpeta es `manga-reader-ext(ver 23-11-2026)`.

- **El diálogo y la burbuja, a salvo del sitio.** Van adentro de un shadow root: el estilo de la página ya no los desarma (un `button { display: none }` escondía el botón Guardar) y, si el sitio los saca, vuelven como estaban.
- **Lectores en un iframe.** El script corre en la página y en sus marcos; la burbuja y el diálogo van al que tiene las páginas, aunque sea de otro sitio, y el nombre sale del título de la página. Las mismas imágenes en la página y en el marco cuentan una vez.
- **La cola del lote queda guardada.** Si se cierra la pestaña o algo falla, al volver ofrece **Reanudar**; al terminar con fallas, **Reintentar los N que fallaron** o **Descartar la cola**. Cada falla guarda su motivo.
- **Ritmo y espera.** Opciones para la pausa entre capítulos, un descanso cada tantos y las imágenes que se miden a la vez. Ante un 429 o un 503 espera lo que diga el sitio (`Retry-After`) y reintenta; si es el capítulo entero, el lote para un minuto una vez y lo reintenta.
- **Insignia y notificación.** El ícono muestra `hecho/total` mientras corre el lote y queda verde o rojo; al terminar avisa, con botones para reintentar lo que falló y para abrir la carpeta. Pide un permiso nuevo: notificaciones.
- **Orden de las páginas.** Arrastrar, ▲▼, **Invertir** y **Ordenar por número**. Es el orden del PDF, del CBZ y de la numeración de las imágenes.
- **Adaptadores por sitio.** Contenedor, imágenes, lo que hay que ignorar y la dirección de los capítulos, por sitio y con **Probar en esta página**. Un selector mal escrito se avisa y no rompe nada.
- **Carpeta base.** `MangaReader` se puede cambiar por otra, con `{sitio}`, `{serie}` y `{anio}`. No acepta `..` ni rutas completas.
- **Pegar links.** Descarta los que ya tenías guardados y dice cuántos; la lista se puede ordenar por número o invertir, y en ese orden se baja.
- **Teclado y accesibilidad.** Los diálogos se anuncian como tales, el foco no se escapa, las flechas recorren las miniaturas, el espacio las incluye o las quita, y al cerrar el foco vuelve a donde estaba.
- **Menores:** el registro se exporta también en CSV; antes de un lote se estima cuánto va a ocupar (y avisa si pasa de 200 MB); y el popup muestra un punto cuando en el repositorio hay una versión más nueva.
- **En el programa:** como comparte el armador de archivos con la extensión, también espera y reintenta una página que responde 429 o 503 (2, 4 y 8 segundos; lo que pida el sitio en `Retry-After` todavía no lo lee). Su página de prueba "inestable" pasó a fallar con un 500 para seguir probando el reintento a mano.
- **Pruebas:** cada área se probó en un navegador real contra páginas armadas para eso (`tests/e2e_211.js`, que se puede correr solo) y contra la 2.10.0, para ver que lo nuevo fallaba antes.
- **Falta:** desde un iframe no se ofrece "Guardar y siguiente"; `Alt+S` no se puede apretar desde las pruebas (se prueba el mismo pedido que hace el atajo); y los botones de la notificación se probaron con `chrome` simulado, no con un clic real.

### 23-11-2026 · Programa 0.10.1

Cierra seis agujeros que la 0.10.0 dejó en los capítulos con link `#`:

- **Un renglón sin link real ya no se queda con el del renglón de al lado.** Buscaba el link subiendo por la página: el capítulo 1 tomaba la dirección del 2 y el 2 desaparecía de la lista. Ahora busca solo dentro de su renglón (una fila de tabla, un ítem de lista, un artículo o el elemento que lleva el número) y, si no hay, el renglón se descarta.
- **El número por atributo sale solo del renglón.** Un `data-number` puesto en el bloque que envuelve la lista ya no numera todo, y un `data-chapter-number="extra"` ya no tapa un `data-number` válido. Si el texto del renglón dice otro número, vale el texto: un `data-number` con la posición de la fila no pisa a "Capítulo 101". Y `data-number` solo, sin que nada nombre un capítulo, no cuenta: también lo llevan los puestos de un ranking de series.
- **El link `#` puede ser un ícono.** Alcanza con que el renglón nombre el capítulo ("Capítulo 5" escrito al lado).
- **Los botones "Empezar a leer" y "Último capítulo"** ya no dejan a su capítulo numerado por el código de la dirección, o afuera de la lista: cuando llega su renglón, le pasa el número y el nombre.
- **Un capítulo subido varias veces** ya no hace que quede primera la lista "por número" (que numera por la dirección y lo trae repetido): para compararlas se cuentan los links, no los renglones.
- **Los errores de una página llegan limpios.** La interfaz mostraba la pila entera ("at Object.buscar (…pagina.js:1246:25)"); ahora muestra el mensaje, y la pila queda aparte para diagnosticar.
- **Pruebas:** `npm run prueba` hace 180 comprobaciones. `/capitulos-prueba/` ahora trae códigos en la dirección, los dos botones y un capítulo subido tres veces; `/capitulos-raros/` suma un renglón sin link real, y hay tres páginas nuevas (`/capitulos-envueltos/`, `/capitulos-ranking/` y `/mas-leidas/`). Las nuevas fallaban todas con la 0.10.0.
- **Falta:** el renglón huérfano (con `#` y sin link real) se descarta por diseño, no se rescata. En un listado con miniaturas y links `#`, las imágenes se registran todas bajo la dirección de la página y se pisan: esos renglones quedan sin miniatura. Y sin atributo, un código corto en la dirección (hasta 5 cifras) sigue pasando por número de capítulo aunque el texto diga otro.

### 23-11-2026 · Programa 0.10.0

- **Capítulos cuyo link es `#`.** En algunos sitios el link del renglón es un hash de la misma página (`href="#"`: abre el renglón ahí mismo) y los links para leer están adentro. Ahora el programa usa el link real que el renglón tiene adentro, y si no hay ninguno, el renglón se descarta. Vale solo para los renglones que nombran un capítulo: el botón `#` de un menú desplegable o de una pestaña se saltea, como antes.
- **El número de capítulo sale también de `data-chapter-number` / `data-number`**, para cuando la dirección trae un código y no el número. Si el atributo no es un número ("extra"), no cuenta.
- **Las listas ocultas y "Ver todo" se leen:** entran los capítulos que la página trae escondidos, y "Ver todo" está entre los botones que el programa toca para desplegar la lista.
- **Los repetidos se juntan en uno**, con `versiones` (cuántos links tiene ese capítulo).
- **Pruebas:** la ruta `/capitulos-prueba/` del sitio de prueba da 109 capítulos del 1 al 109, sin repetidos, y `/capitulos-raros/` cubre el menú con `#` y el atributo que no es un número. `npm run prueba` hace 174 comprobaciones (172 más esas dos).
- **Falta:** un renglón sin link real que es el primero de su lista toma el link del renglón siguiente; un `data-number` que no es el número del capítulo (la posición del renglón, o puesto en el contenedor de la lista) le gana al número que dicen la dirección y el texto; y si la dirección trae un código corto y un capítulo está subido dos veces, la lista que queda primera es la numerada por código.

### 23-11-2026 · Programa 0.9.0

- **El buscador del sitio, dentro del programa.** Cuando la página tiene un buscador, aparece el cuadro "🔎 Buscar en este sitio…" al lado del catálogo. Escribís un nombre y el programa usa el buscador del propio sitio y muestra los resultados como títulos para entrar. Lo encuentra en un formulario, en lo que el sitio declara, o en un cuadro suelto donde escribe por vos.
- **Completar por número.** Si la página de una serie muestra solo el primer capítulo y el último y las direcciones solo cambian en el número, "Completar del N al M" suma los del medio.
- **Abre lo que la página esconde:** la pestaña "Capítulos", los botones "Ver más" / "Mostrar todos" y las listas en un panel con barra propia.
- **Las tarjetas con tapa ya no pasan por capítulos.** Los títulos de la portada que dicen "Cap. 12" o llevan un código en la dirección son títulos para entrar, no capítulos para descargar.
- **De una tarjeta queda el nombre.** Antes, al entrar a un título, "Serie" se llenaba con todo lo que decía la tarjeta ("Nombre MANHWA 9.00 Finalizado 204 caps"). Ahora va solo el nombre, y lo demás se muestra al lado.
- **Arreglo:** entre los botones de la serie aparecía la palabra "null".

### 23-11-2026 · Programa 0.8.1

- **El catálogo, siempre a la vista.** El link al listado completo del sitio queda en una barra con su botón ("📚 El catálogo del sitio"). Ahora lo encuentra también cuando el link trae el orden o el número de página (`/biblioteca?orden=populares&page=1`), que antes se descartaba, y por más nombres ("Explorar", "Ver todo", "Lista de mangas").
- **Ya no ofrece descargar géneros ni títulos.** Los links a géneros, etiquetas, tipos o autores van en su pestaña, al final. Las listas de títulos son para entrar: tocás uno y se abre; solo los capítulos tienen casilla. Si una serie nombra sus capítulos sin número, "Son capítulos" deja tildarlos.
- **Arma la lista de capítulos aunque el número no esté en el link.** Lo toma del renglón ("Capítulo 5 · Leer") o del título que tiene encima. Si un capítulo tiene varios links (lo subió más de un grupo), deja uno y dice cuántas versiones hay. Y si al entrar a una serie no encuentra capítulos, lo dice.

### 23-11-2026 · Programa 0.8.0

- **Siguiendo:** se marca una serie como seguida desde su lista de capítulos, y "Buscar lo nuevo" revisa todas y dice qué hay que no tenés ("3 nuevos: 1200–1202"). Se baja lo nuevo de una o de todas con un toque. Siempre arranca con un clic.
- **Aviso si una carpeta no está a la vista.** Con Google Drive cerrado o un disco sin conectar, antes no marcaba nada como tenido y no decía por qué. Ahora lo avisa arriba, y no deja descargar a una carpeta que no está.
- **Atar una carpeta a una serie** cuando se llaman distinto: "Elegir su carpeta…" o, si encontró una parecida, "Es «…»".

### 23-11-2026 · Programa 0.7.1

- **"Ya está" cuenta cualquier formato.** Si un capítulo está en CBZ y tenés tildado PDF, figura igual como que ya lo tenés y dice "✔ ya está en CBZ". Antes aparecía como faltante.
- **La serie se completa sola también al abrir un capítulo directo**, con la que dice el título de la página. Al analizar otra dirección, la puesta sola se borra.
- **En tu colección se reconocen más números de capítulo:** "#12" y los de tres cifras ("Avengers 012"), sin contar el año entre paréntesis.
- **Pistas de nombres parecidos:** si en tu colección no hay una carpeta con el nombre de la serie pero sí una que empieza igual, lo avisa ("≈ parecido"), sin darla por tenida.
- Probado contra una carpeta real de Google Drive (`G:\Mi unidad`), además del sitio de prueba.

### 23-11-2026 · Programa 0.7.0

- **Registro de descargas:** el programa anota cada capítulo que baja. Lo que ya bajaste aparece marcado ("✔ ya lo bajaste") aunque hayas movido o borrado los archivos, y en un catálogo los títulos que ya tenés empezados dicen cuántos capítulos bajaste.
- **Historial:** el registro completo por serie, con cuántos capítulos, de cuál a cuál y cuáles faltan en el medio.
- **Tu colección:** otras carpetas donde mirar lo que ya tenés, con cualquier organización hasta dos niveles (`Mangas/One Piece`). Sirve para la carpeta de Google Drive de tu máquina: no hace falta dar acceso a la cuenta.

### 22-11-2026 · Programa 0.6.0

- **Revisar páginas:** en un capítulo se ven todas sus imágenes, con lo que el filtro tomó por publicidad apagado y el motivo. Un toque pone o saca cada una, y se bajan exactamente las elegidas. La cola dice cuántas descartó el filtro en cada capítulo.
- **Lo que ya tenés y lo que te falta:** la lista de capítulos marca los que ya están en la carpeta, dice cuáles faltan y los tilda. Se fija en el número y no en el nombre exacto, así que reconoce lo guardado con otro nombre o en una carpeta que se llama casi igual, y al descargar no lo duplica.
- **La serie se completa sola** al entrar a un título, para que todos sus capítulos vayan a la misma carpeta.
- **Plantilla de nombres y sagas propias**, como en la extensión. El tomo y el nombre de cada capítulo de la lista se pueden usar en el nombre del archivo.
- **Reintentar lo que falló:** vuelve a la cola todo lo que falló, quedó incompleto o se canceló.
- **Si el sitio pide esperar** (429 o 503 con `Retry-After`), no le vuelve a pedir nada antes de ese tiempo, con tope de un minuto: ni el capítulo siguiente ni un reintento.
- **Traer todas** las páginas de un listado, hasta el final (para a las 50, con una pausa entre cada una).
- **Favoritos con filtros** por tipo e idioma, y cada uno muestra los suyos.
- **Direcciones recientes:** las últimas que se analizaron a mano.
- **Aviso al terminar la cola** y avance en el ícono de la barra de tareas.
- **Instalador de Windows:** `npm run instalador` arma el `.exe`. Usa los mismos datos que `npm start`.

### 22-11-2026 · Programa 0.5.0

- **Tapas:** cuando la página pone una imagen junto a sus títulos, la lista se muestra como un mosaico, con la tapa de cada uno. Tocar una tapa entra a ese título y la casilla de la esquina lo tilda. El botón 🖼 Tapas vuelve a la lista de renglones y se recuerda.
- Las miniaturas se piden a medida que quedan a la vista, con la misma sesión y el mismo Referer que las páginas, y no se guardan en el disco.

### 22-11-2026 · Programa 0.4.0

- **Una portada llena de tapas ya no pasa por capítulo.** Antes, al pegar la portada de un sitio con muchas tapas, el programa ofrecía "Descargar este capítulo" y no buscaba el catálogo. Ahora reconoce las tapas (imágenes que llevan cada una a la página de su serie), muestra los títulos y entra al listado completo.
- **Encuentra mejor el listado completo:** también cuando el link tiene un ícono pegado al texto, cuando no tiene texto, o cuando lo dice su dirección (`/biblioteca`, `/directorio`, `/library`, `/series`…). El acceso "¿Buscás el listado completo?" ahora se muestra en cualquier página.
- **"Guardados" pasa a llamarse Favoritos.** Al abrirlo, el cuadro para pegar ya está a la vista: se pega un link o muchos y quedan guardados en el momento, sin más pasos.

### 22-11-2026 · Programa 0.3.0

- **Links guardados:** el botón ⭐ Guardados abre tu lista de sitios, catálogos y series. Se carga de a un link ("Guardar esta dirección") o pegando una lista entera, que se lee igual que "Mis sitios" en la extensión. Tocar un link lo analiza; se puede buscar, quitar de a uno o todos.
- La lista queda en tu máquina (`links.json`, en la carpeta de datos del programa) y los repetidos no entran.

### 22-11-2026 · Extensión 2.10.0

- **Pestaña "Tomos"** en el diálogo de varios capítulos: cuando la página separa los capítulos con títulos ("Tomo 3", "Volumen 2", "Saga de…"), los muestra agrupados, con el rango de cada tomo, y un tomo entero se marca con un clic. Los que no están en ningún tomo van a "Sin volumen".
- **Plantilla de nombres** en opciones → "Cómo se guardan los archivos": marcadores `{serie} {saga} {volumen} {numero} {titulo} {anio} {sitio}`, cuatro plantillas armadas, vista previa y avisos. La predeterminada sigue siendo `Serie/Saga/Serie 0012`.
- El diálogo muestra un **ejemplo** de cómo va a quedar guardado el primer capítulo marcado.
- **Revisión antes de subirla**, con estos arreglos sobre la primera versión de la 2.10.0:
  - Tildar un tomo no marcaba nada: trabajaba sobre copias de los capítulos.
  - La pestaña no aparecía nunca: la lista de capítulos no traía el título que cada uno tiene encima.
  - `{volumen}` y `{titulo}` no llegaban al guardar (se perdían en el camino a la pestaña del capítulo).
  - En una pestaña abierta antes de actualizar, el diálogo de varios capítulos se rompía: no se inyectaba el archivo nuevo.
  - La vista previa de opciones usaba otro código que el guardado. Ahora es el mismo (`plantilla.js`).
  - Con una plantilla propia, la página de guardados agrupaba mal las series. Ahora cada capítulo queda anotado con su serie y su número.

### 22-11-2026 · Programa 0.2.0

- **Encuentra el catálogo:** desde la portada de un sitio, entra solo al listado completo cuando la página lo enlaza, y lo ofrece como acceso rápido en las demás.
- **Listados que cargan al bajar:** recorre la página hasta el final antes de leer los links.
- **Traer más páginas:** sigue la paginación de un listado, de a 10 páginas, y suma los títulos sin repetir.

### 22-11-2026 · Programa 0.1.0, primera versión

- Explorador por niveles: títulos, capítulos y páginas, con volúmenes y sagas cuando la página los separa.
- Descarga a PDF, CBZ e imágenes en la carpeta elegida, con cola y cancelar.
- Pegar links, saltear lo que ya está en el disco, y pedido de imágenes con el Referer del capítulo.

### 22-11-2026 · Extensión 2.9.1

- Se saca el aviso de páginas protegidas. Esas páginas siguen sin guardarse: el diálogo dice que no encontró páginas.

### 22-11-2026 · Extensión 2.9.0

- **Pegar los links de los capítulos** en el diálogo de varios capítulos, con el número de cada uno: el escrito adelante, el del propio link o el orden en que se pegaron.

### 22-11-2026 · Extensión 2.8.5 a 2.8.7

- La lista de sitios pasa a ser la del usuario, y se carga pegándola entera.
- El archivo por mes de un sitio ("enero 2021") ya no se toma como capítulos.
- No se inventan direcciones cuando la página del capítulo termina en un archivo.

---

# El repositorio

## Qué hay en el repositorio

| Carpeta o archivo | Qué es |
|---|---|
| `manga-reader-ext(ver DD-MM-AAAA)/manga-reader-ext/` | Una carpeta por versión, lista para cargar en Chrome. Cada una trae su `README.md` y su `DOCUMENTACION.md` |
| `DOCUMENTACION.md` | La referencia completa de la última versión: arquitectura, mensajes, formatos, constantes, limitaciones, solución de problemas e historial |
| `programa/` | El programa de escritorio (Electron). Tiene su propio `README.md` y sus pruebas |
| `tests/` | Las pruebas |
| `reports/`, `research_notes/` | Un estudio de sitios legítimos de manga y cómics y sus fuentes |

Dentro de cada versión:

| Archivo | Rol |
|---|---|
| `manifest.json` | Permisos, atajo y scripts |
| `content.js` | Detección de páginas, filtro, nombres, lista de capítulos, diálogos y burbuja |
| `background.js` | Service worker: menú, atajo, descargas y lotes |
| `offscreen.js` | Baja las páginas y arma PDF, CBZ e imágenes, sin librerías |
| `popup.*`, `opciones.*` | El menú del ícono y la página de guardados, sagas, sitios y opciones |
| `sagas.js`, `sitios.js` | Sagas incluidas y funciones de la lista de sitios |
| `agrupar.js`, `plantilla.js` | Agrupado de capítulos por tomo y plantilla de nombres. Los dos se comparten con el programa |
| `estilos.js` | La hoja de estilos del diálogo y de la burbuja, como texto: va adentro de su shadow root (desde la 2.11) |
| `ajustes.js` | Las reglas de los ajustes (ritmo, esperas, adaptadores, carpeta base, versión nueva), las mismas para opciones, las pestañas, el armador y el service worker (desde la 2.11) |

---

## Pruebas

No hacen falta dependencias: alcanza con Node 22 o más nuevo.

```bash
bash tests/correr.sh        # sintaxis y pruebas en Node contra la última versión
node tests/e2e.js           # navegador real, sobre sitios de prueba servidos en la máquina
node tests/e2e_211.js       # solo lo que sumó la 2.11 (SOLO=cola,ritmo… para elegir áreas); e2e.js también lo corre
node tests/lote_largo.js    # un lote de decenas de capítulos seguidos
```

- El programa tiene las suyas: `cd programa` y `npm run prueba` (443 comprobaciones, unos 17 minutos: no entra en los 10 minutos de un comando, va de fondo). `npm run avisos` aprieta de verdad los botones del aviso de fin de cola (muestra avisos en la pantalla). `node programa/tests/proxy.js --sitio <dirección> --codigo 503` es el proxy que provoca un 429 o un 503 de verdad delante de un sitio real; el programa lo usa con `MR_PROXY=<dirección del proxy> npm start` (detalle en la sección 11 de [DOCUMENTACION.md](DOCUMENTACION.md)).
- `bash tests/correr.sh` son 677 comprobaciones en Node (y revisa los finales de línea y la sintaxis de todas las herramientas de prueba); en el navegador, `SOLO=shadow node tests/e2e.js` (174) y `node tests/e2e_211.js` por tandas (`SOLO=iframes,cola,insignia`, `SOLO=ritmo,espera`, `SOLO=orden,adaptadores,carpeta,pegar,teclado,menores`, `SOLO=fondos`, `SOLO=imagenes`, `SOLO=desplegable` y `SOLO=paginas`): cada comando tiene que entrar en 10 minutos, y van de a una (dos a la vez hacen fallar las de tiempo).
- Las pruebas en navegador necesitan el Chromium de Playwright (`%LOCALAPPDATA%\ms-playwright\chromium-*`) o el de la variable `CHROMIUM`. El Chrome común ya no acepta cargar extensiones por línea de comandos.
- `node tests/probar_sitio.js "<dirección>"` informa qué detecta la extensión en una página, sin dejar archivos: también si el lector está en un iframe y en qué marco se abre el diálogo. Con un rango (`1100 1119`) baja esos capítulos, y con `guardar` el capítulo abierto, a una carpeta temporal que se borra. `PAUSA=0 CONCURRENCIA=8` ponen el ritmo del lote y `ADAPTADOR='{"sitio":"…","contenedor":"…"}'` un adaptador.
- `node tests/probar_version.js` hace de verdad el pedido a GitHub del aviso de versión nueva y dice qué contestó (con `--navegador`, además desde el popup). No es parte de ninguna suite: depende de la red.
- Las dos pruebas en navegador aceptan la carpeta de otra versión como argumento: `node tests/e2e_211.js "manga-reader-ext(ver 22-11-2026-7)"` muestra qué de lo nuevo fallaba antes.
- Las páginas de prueba de la 2.11 (y las de fondos de la 2.11.3: `fondo*.html`) están en `tests/fixtures/`.
- Todas las descargas de las pruebas van a una carpeta temporal que se borra al terminar.

## Cómo se cambia algo

Las versiones no se editan: se copia la última carpeta a una nueva con la fecha del día, se sube `version` en `manifest.json` y se trabaja ahí. Con cada versión se actualiza su `DOCUMENTACION.md` y se copia a la raíz. El detalle está en la sección 13 de [DOCUMENTACION.md](DOCUMENTACION.md).
