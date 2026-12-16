# Prompt: portafolio personal VIZIUS_X

> Borrador v37. Lo que está entre `[CORCHETES]` falta por rellenar.

## 1. Rol y objetivo

Actúa como desarrollador creativo senior especializado en WebGL, shaders y motion design. Vas a construir **VIZIUS_X**, mi portafolio personal bajo mi nombre artístico, sobre dos mundos: **programación** y **música**. El nombre se escribe siempre así, con guion bajo.

Prioridades, en este orden:

1. **Impacto visual.** Tiene que ser espectacular y sentirse hecha a medida, no una plantilla.
2. **Eficiencia.** Animaciones fluidas también en equipos modestos y móviles.
3. **Claridad.** Mi trabajo y mi contacto se encuentran sin esfuerzo.

## 2. Stack

- Vue 3 (Composition API, `<script setup>`) + Vite + Vue Router. **JavaScript, sin TypeScript.**
- Three.js con shaders GLSL propios para todo lo que sea partículas y líneas.
- GSAP + ScrollTrigger para líneas de tiempo y animaciones de scroll. Lenis para el scroll suave.
- Web Audio API (`AnalyserNode`) para la reactividad al audio.
- La web principal no tiene backend propio en la primera versión, salvo el envío del formulario de bookings (sección 7). El contenido vive en `profile.json`, `projects.json`, `releases.json` y `videos.json`. Los backends son solo los de los proyectos de demostración (sección 6).
- Usa las últimas versiones estables y justifica cualquier dependencia adicional antes de añadirla.

## 3. Arquitectura de render

- **Un único `<canvas>` a pantalla completa y un único renderer**, persistente entre rutas.
- Los dos mundos conviven en la misma escena. Un uniform `uSplit` (0 a 1) indica a los shaders dónde está la barra, y por tanto qué estilo y color se dibuja a cada lado.
- El movimiento de las partículas se calcula en la GPU (vertex shader). Nada de bucles en JavaScript partícula a partícula.
- El motor gráfico es JavaScript independiente de Vue (`/src/engine`). Los valores que cambian en cada frame (barra, ratón, scroll, audio) no pasan por la reactividad de Vue.
- El texto y los controles son HTML real por encima del canvas.

## 4. Dirección de arte

| | Programación (izquierda) | Música (derecha) |
|---|---|---|
| Formas | Cuadrados, píxeles, rejillas | Círculos, puntos suaves, halos |
| Líneas | Rectas y ángulos de 90°, tipo circuito | Curvas, ondas, cintas |
| Movimiento | Rígido: pasos discretos, ajuste a rejilla | Fluido: ruido curl, inercia, oscilación |
| Color | **Azul**, con blancos y negros | **Rojo del logo** (`#f04e4c`), con tonos negros |
| Tipografía | Monoespaciada | Display redondeada u orgánica |
| Transiciones | Cortes, escaneos, construcción por bloques | Fundidos, deformaciones líquidas |

Las dos mitades deben parecer parte del mismo universo: mismo espacio profundo, misma cámara, mismo sistema de partículas que cambia de comportamiento al cruzar la barra.

El guion bajo de **VIZIUS_X** es un recurso de marca: en el lado de programación parpadea como un cursor de terminal y en el de música se convierte en una onda.

El **icono de la pestaña** es la **V** del logotipo en Programación: trazo blanco recto, extremos cuadrados y punta afilada, sin borde ni resplandor, sobre el negro azulado de la web. Debe reconocerse a 16 px (`public/favicon.svg`, `favicon.ico` y `apple-touch-icon.png`).

## 5. Landing

### 5.1 Animación de entrada (4 a 5 segundos, saltable)

1. Oscuridad con polvo de partículas en profundidad.
2. La cámara viaja por el espacio; partículas y fragmentos (símbolos de código, ondas de sonido) pasan a distintas velocidades.
3. Los elementos se ordenan y forman un lugar habitado y con identidad (un espacio **no liminal**): a la izquierda una arquitectura de código, a la derecha un paisaje sonoro.
4. Aparece el nombre VIZIUS_X y se dibuja la barra vertical central.

Se reproduce cada vez que se carga la portada y se puede saltar; navegar dentro de la web no la repite. Después responde al ratón con paralaje y atracción o repulsión de partículas. La huella que las aparta cambia de forma y tamaño al azar y la velocidad solo la hace más grande, sin estela. En música es una mancha que cambia de forma fluida, más grande que el bloque y con borde progresivo: sobre las imágenes distorsiona con fuerza, en remolino y con ondas; sobre las cintas y partículas del fondo, apenas las dobla; en programación, un bloque que cambia a tirones, sin halo de luz. Los bordes del efecto son progresivos. Sobre las imágenes de Programación los píxeles se dispersan cada uno en su dirección, sin halo ni aguas a su alrededor. Su coste debe ser mínimo.

### 5.2 Barra divisoria

- Vertical, centrada al inicio, arrastrable en horizontal con ratón y dedo, con inercia y rebote suave.
- Al arrastrar hacia un lado se revela progresivamente información del otro (hacia la derecha revela programación; hacia la izquierda, música):
  - **50 %:** título de cada mundo. En móvil y tablet los dos entran **alineados a la misma altura**, aunque un lado tenga más contenido; ese se recoloca cuando aparecen los elementos que lo desplazan.
  - **A partir del 65 %:** resumen y destacados.
  - **A partir del 85 %:** se completa sola y entra en la sección (`/code` o `/music`).
- Dentro de una sección, la barra queda anclada en el borde y permite volver o cambiar de mundo.
- En móvil y tablet queda **pegada al borde**, sin margen inútil: asoma medio mando, que es lo único que se toca, y el contenido queda centrado. En las dos secciones, el margen izquierdo y el derecho son iguales a esa mitad que asoma.
- El mando flotante **nunca se superpone con el reproductor**.
- Debe tener su propio diseño y reaccionar: chispas cuadradas por un lado, ondas por el otro.
- Accesible: manejable con flechas y Enter, además de botones directos a cada sección.

## 6. Sección Programación (`/code`)

Narrativa guiada por scroll; los elementos se construyen a medida que se baja.

1. **Quién soy:** presentación en bloques que se ensamblan, estilo terminal o editor. El texto es un **resumen corto del README de mi perfil de GitHub**.
2. **GitHub:** avatar, repositorios destacados, lenguajes y actividad de mi usuario `vimobo`. Los datos se obtienen con un script y se guardan como JSON. **Se actualizan solos cada día**: un flujo de GitHub Actions (`.github/workflows/github-data.yml`) vuelve a descargar commits, lenguajes y foto y los sube al repositorio si hay novedades, y una tarea programada del servidor (`SOLO_SI_HAY_CAMBIOS=1 server/desplegar.sh`) compila y publica solo cuando hay commits nuevos. Ningún token llega al navegador.
3. **Proyectos:** mayoritariamente PHP y JavaScript, incluidos backends y fullstack de todo tipo. Filtrables por tecnología y tipo. Cada tarjeta tiene vista previa, tecnologías, enlace al código y botón **Probar**.

**Currículum técnico:** en GitHub, justo debajo de **Lenguajes**, tres apartados con lo que sé usar, cada uno con su estética y animado al bajar:

- **Frameworks y herramientas** (Git, GitHub, VS Code, IntelliJ IDEA, NetBeans, Spring Boot, Vue, React, Node.js y Angular): piezas como las de una tabla periódica que llegan desordenadas y encajan.
- **Bases de datos** (MySQL, Oracle DB, MongoDB y Firebase): una consola que escribe la consulta y devuelve las filas.
- **Sistemas y herramientas** (Linux y Windows): dos pantallas con sus dibujos pintados píxel a píxel.

Los dibujos son propios: no se cargan insignias ni imágenes de otras webs.

- **Para clientes** y **Juegos** son dos de los tipos del filtro. Las webs hechas para clientes van arriba del todo de la lista y su portada es una captura de lo que se ve en la portada del cliente.

- La portada de cada proyecto es una captura de cómo se ve en marcha (`media-src/projects/` y `npm run projects`); las únicas dibujadas son las prácticas de clase **Entorno servidor**, **Entorno cliente**, **Bases de datos** y **Lenguaje de marcas** (van las últimas de la lista), que muestran «PHP SERVER», «JS CLIENT», «DATABASES» y «HTML CSS» en letras de píxeles (campo `art`). El título enlaza a su repositorio de GitHub.
- Las portadas deben verse **nítidas** en cualquier pantalla: capturas de al menos 1920 px de ancho, generadas en varios tamaños (640, 1280 y 1920) para que cada dispositivo descargue solo el que necesita.

- **The Great Fish Meme Archive** (web con Firebase y inicio de sesión de Google) figura entre los proyectos web y se prueba en su ventana de demos. **Pizarra** también se prueba en esa ventana: está publicada en `https://landlight.es/Pizarra/` (su configuración de Firebase no está en el repositorio, se inyecta al publicarla).
- **vizius-x.es** figura entre las webs para clientes y se abre dentro de su propia ventana de demos.

### Juegos

- Los juegos de Desarrollo Web en Entorno Cliente, con sus reglas originales y una estética común (la de Programación).
- Viven en `public/juegos/`, así que son la excepción a «un servicio por demo»: los sirve la propia web y se juegan en la ventana de demos, aislados y en el idioma activo.
- Se manejan con ratón, dedo y teclado, y se adaptan a móvil en vertical y horizontal.

### Contacto profesional

- Último apartado de Programación (`/code#contact`), con tono profesional y de usted.
- Formulario con nombre, correo, empresa (opcional), motivo y mensaje, enviado por `api/contact.php` con las mismas protecciones que bookings; enlace al perfil de GitHub.

### Demos de proyectos

- **Probar** abre el proyecto dentro de la web, en una ventana simulada con barra de título, recarga, pantalla completa, cambio entre vista escritorio y móvil, y cierre.
- En las tarjetas de proyecto, **Probar** es el botón principal (relleno de color) y **Código** el secundario (solo borde), porque lo principal es probarlo. Es la clase `button--main` de `ProjectCard.vue`.
- Cada demo es un **servicio independiente con su propia URL**, desplegado y ejecutado aparte de la web. La web solo necesita esa URL: añadir un proyecto es añadir una entrada en `projects.json`, sin tocar el código.

```json
{
  "slug": "mi-proyecto",
  "title": "Mi proyecto",
  "stack": ["PHP", "MySQL", "JavaScript"],
  "repo": "https://github.com/vimobo/mi-proyecto",
  "demoUrl": "https://mi-proyecto.vizius-x.es",
  "mode": "iframe",
  "healthUrl": "https://mi-proyecto.vizius-x.es/health",
  "testUser": { "user": "demo", "password": "demo" },
  "screenshots": ["/projects/mi-proyecto/1.webp"]
}
```

- Valores de `mode`:
  - `iframe`: se abre en la ventana simulada.
  - `api`: backend sin interfaz, con una consola para lanzar peticiones de ejemplo y ver las respuestas. La API debe permitir CORS desde `vizius-x.es`.
  - `external`: se abre en pestaña nueva si el sitio no permite incrustarse.
- Requisitos de una demo incrustada:
  - HTTPS.
  - Permitir que `vizius-x.es` la incruste (`frame-ancestors`, sin un `X-Frame-Options` que lo bloquee).
  - Usar un subdominio de `vizius-x.es`, aunque esté alojada en otro servidor, para que las sesiones y cookies funcionen dentro del `iframe`.
- El `iframe` lleva `sandbox` con los permisos mínimos, solo se carga al pulsar y se destruye al cerrar. Mientras está abierto, la animación de fondo se pausa.
- La ventana muestra el estado (cargando, activa o caída, consultando `healthUrl` si existe, que debe permitir CORS) y el usuario de prueba. Si la demo falla, enseña capturas.

### Seguridad de las demos

- Son públicas, así que cada una se trata como si pudiera ser atacada: aislada de la web principal y de las demás, con su propia base de datos.
- Sin claves ni datos personales reales, sin envío de correos y sin ejecutar archivos subidos.
- Datos de ejemplo restaurados automáticamente cada cierto tiempo.
- Docker es opcional: recomendable cuando varios proyectos comparten servidor.

## 7. Sección Música (`/music`)

- **Previews:** las canciones completas alojadas junto a la web, que empiezan a sonar en su momento más fuerte y se pueden recorrer enteras, con portada, título, fecha y enlaces a plataformas. Toda la música es mía, con el 100 % de los derechos, y tengo los archivos de audio.

### Introducción y destacados

- La sección abre con quién soy como músico: trayectoria, sonido, estilos y accesos a la discografía y al booking.
- En la discografía, **ODAMAR** y **DEVOCIÓN** sustituyen a sus singles como tarjetas «Vídeo», con la miniatura de YouTube como portada y su propio filtro. Al reproducirlas, el vídeo completo aparece en el hueco de las imágenes, dibujado con partículas y reaccionando a la música con menos intensidad.

### Discografía

- Cada lanzamiento es un **single** o un **álbum** y se identifica como tal en su tarjeta.
- **Fecha:** cada canción muestra su fecha completa en el idioma activo (por ejemplo, «14 de marzo de 2026» o «March 14, 2026»). Las canciones de un álbum heredan la fecha del álbum, salvo que tengan una propia.
- Orden de más reciente a más antiguo.
- Un álbum muestra portada, fecha, número de canciones y la lista, cada una con su botón de reproducir. Un single se reproduce directamente desde su tarjeta.
- El botón de cada canción dice **Reproducir** / **Play** (y **Pausar** mientras suena). La palabra «preview» no aparece en lo que ve el visitante.

### Filtros

- Por **año** y por **tipo** (todo, singles, álbumes), combinables.
- Los años salen automáticamente de las fechas de lanzamiento, así que no se mantienen a mano. Cada opción indica cuántos resultados tiene y las que no tienen ninguno se desactivan.
- El filtro elegido queda en la dirección (`/music?year=2026&type=album`) para compartirlo y usar el botón de volver.
- Al filtrar, las tarjetas se reordenan con una animación fluida y la canción que esté sonando no se interrumpe.
- En móvil, los filtros van en una fila que se desliza en horizontal.

### Datos y audio

- **Preparación:** dejo los originales en `media-src/`, que no se publica, y las portadas en `media-src/images/`. Un script con ffmpeg recorta cada preview según `releases.json`, aplica fundidos, iguala el volumen, la exporta comprimida a `public/audio/` y precalcula la forma de onda. El script avisa si falta un archivo o una fecha no es válida. Publicar música es añadir sus archivos y una entrada:

```json
[
  {
    "type": "single",
    "slug": "mi-single",
    "title": "Mi single",
    "date": "2026-03-14",
    "cover": "media-src/images/music--mi-single.jpg",
    "links": { "spotify": "", "youtube": "" },
    "tracks": [
      { "slug": "mi-single", "title": "Mi single", "source": "media-src/mi-single.wav", "previewStart": 45, "previewDuration": 45 }
    ]
  },
  {
    "type": "album",
    "slug": "mi-album",
    "title": "Mi álbum",
    "date": "2025-11-02",
    "cover": "media-src/images/music--mi-album.jpg",
    "links": { "spotify": "", "youtube": "" },
    "tracks": [
      { "slug": "intro", "title": "Intro", "source": "media-src/mi-album/01.wav", "previewStart": 0, "previewDuration": 30 },
      { "slug": "adelanto", "title": "Adelanto", "date": "2025-08-20", "source": "media-src/mi-album/02.wav", "previewStart": 60, "previewDuration": 45 }
    ]
  }
]
```

### Reproducción y fondo

- **Reproductor:** play, pausa, barra de progreso con forma de onda, anterior, siguiente y volumen. Sigue sonando al navegar por la web. Nunca arranca solo. En pantallas pequeñas va centrado, con el mismo margen a los dos lados.
- **Fondo reactivo:** al elegir una canción, su portada pasa a ser el fondo con el tratamiento de la sección 8, mediante una transición líquida, y reacciona al audio:
  - Graves: pulso, zoom y deformación.
  - Medios: velocidad y turbulencia del flujo.
  - Agudos: destellos y brillo de partículas.
  - La paleta de las partículas se extrae de la portada.
  - Suaviza la señal para evitar parpadeos y oscurece lo necesario para que el texto se lea.
- **Vídeos:** YouTube incrustado con carga diferida (miniatura primero, `iframe` de `youtube-nocookie.com` al pulsar). Al reproducir un vídeo se pausa la preview.

### Descargas

- Cada canción propia se descarga desde su ficha, desde la lista del álbum y desde el reproductor, en MP3 a 320 kbps con sus etiquetas. Una canción se puede excluir con `"download": false`.
- **Seguridad:** los archivos de descarga viven fuera de la carpeta pública y solo los entrega `api/download.php`, con catálogo cerrado, límites por visitante y totales, descargas simultáneas acotadas y rechazo de peticiones desde otras webs. Detalles en `server/SEGURIDAD.md`.

### Pantalla completa

- Se entra desde el reproductor o desde la presentación. Muestra solo la imagen o el vídeo, el título, el reproductor y el fondo reactivo, con casi el doble de partículas y más reacción al sonido. Ondas y partículas se adaptan a los píxeles cercanos: toman su color y su relieve y, sobre las zonas claras, se apagan para no tapar la imagen.
- Los controles se esconden al estar quieto y vuelven al mover o tocar. Se sale con Escape o con su botón; espacio pausa y las flechas avanzan.
- Se puede abrir **desde cualquier página**: lleva al reproductor de Música y, al salir, devuelve a donde se estaba.
- En el móvil **intenta ponerse en horizontal**. Si el navegador no deja girar la pantalla, pide al visitante que gire el móvil.
- Donde el navegador no permite la pantalla completa (iPhone), el modo ocupa la ventana.

### Próximos eventos

- Apartado propio dentro de Música, antes de bookings, con enlace directo (`/music#events`).
- Lista de eventos del más cercano al más lejano. Los que ya han pasado desaparecen solos.
- Cada evento muestra fecha, hora, nombre, sala, ciudad y quién lo organiza, con enlaces a su **contacto** y a la **publicación del organizador**; las entradas, si las hay.
- El contacto puede ser una web, un `@usuario` de Instagram, un correo o un teléfono. Solo se publican contactos que el organizador quiera hacer públicos.
- Cartel opcional: se prepara con `npm run events` y hace de fondo con partículas.
- Sin fechas, se indica «Ningún evento programado» y se ofrece el booking.
- El contenido vive en `events.json`, que empieza vacío. `events.template.json` es la plantilla para añadir eventos y `events.LEEME.md` explica sus campos.

### Bookings como DJ

- Apartado propio dentro de Música, con enlace directo (`/music#bookings`) y un botón **Booking** visible al entrar en la sección.
- **Presentación:** nombre artístico, biografía corta, estilos, fotos y sesiones de ejemplo.
- **Material para promotores:** dossier de prensa, fotos en alta resolución y rider técnico descargables.
- **Formulario de contratación:** nombre, email, fecha, ciudad y sala, tipo de evento, presupuesto orientativo y mensaje.
  - Envía un correo mediante un pequeño script en PHP, la única parte con backend de la web principal.
  - Validación en navegador y servidor, protección contra spam (campo trampa y límite de envíos), casilla de privacidad obligatoria y confirmación clara de envío o error.
  - Los datos no se guardan en base de datos y el correo de destino no aparece en el código del navegador.
  - Como alternativa, un enlace de contacto directo con `[EMAIL_BOOKING]`.
- El contenido vive en `bookings.json`, en español e inglés.

## 8. Imágenes de fondo: filtro de color y partículas

Ninguna imagen se usa como fondo tal cual. Se reconstruye a partir de la original, en tiempo real, en dos capas:

1. **Base:** la imagen desenfocada y oscurecida, con un filtro de color (mapa de degradado) según su paleta.
2. **Partículas:** una rejilla de puntos en la que cada partícula toma su color y su posición del píxel correspondiente de la original, de modo que la imagen se reconoce. El brillo da profundidad y relieve.

- **Aparición:** las partículas llegan desde el espacio y se ensamblan hasta formar la imagen.
- **Cambio de imagen:** se dispersan y se recomponen formando la siguiente.
- **Interacción:** el ratón o el dedo las apartan y vuelven a su sitio.
- En el móvil, un **aviso emergente** («Interactúa con las partículas», botón «Entendido»; en inglés «OK») lo da a conocer para que no pase desapercibido. Sale una sola vez, tras la entrada, y se quita con su botón o al probarlo. El aviso dice también que **se activa el sonido** para una experiencia más inmersiva: tocar «Entendido» o jugar con las partículas lo activa, aunque el visitante lo hubiera silenciado antes. Arrastrar el dedo donde no hay nada que desplazar no lo corta el navegador.
- **Estilo por mundo:** en música, portadas con partículas redondas, flujo líquido y reacción al audio; en programación, capturas de proyectos con píxeles cuadrados que encajan en rejilla.
- Las miniaturas y tarjetas muestran la imagen original sin alterar.
- **Eficiencia:** el color se lee de la textura en el shader, sin recorrer píxeles en JavaScript. Se reutilizan las mismas partículas del fondo, sin sumar un sistema nuevo. La paleta, la versión desenfocada y las texturas reducidas se generan en el build. Solo se mantienen en memoria la imagen actual y la siguiente.
- Rejilla orientativa: 256 × 256 en escritorio, 180 × 180 en tablet y 128 × 128 en móvil.

## 9. Animaciones de scroll y apariciones

Todo elemento entra en escena con intención y según su mundo:

| Momento | Programación | Música |
|---|---|---|
| Textos | Escritura tipo terminal y escaneo | Fundido con desenfoque y flujo |
| Tarjetas | Se construyen por bloques | Flotan y entran con inercia |
| Cambio de apartado | Las partículas se reordenan en rejilla | Las partículas se deforman en ondas |

- **Quién soy y GitHub:** bloques que se ensamblan, cifras que cuentan y gráficos que se dibujan al bajar.
- **Proyectos:** al pasar por cada uno, el fondo se transforma en su captura.
- **Música:** los lanzamientos aparecen en secuencia, el fondo cambia de portada y los vídeos entran con fundido.
- Las animaciones ligadas al scroll avanzan y retroceden con él, sin secuestrarlo ni bloquear la navegación.
- Un único sistema reutilizable (directiva `v-reveal` y composables sobre ScrollTrigger). En HTML solo se animan `transform` y `opacity`, con los desenfoques reservados para pocos elementos en escritorio.

## 10. Contacto

- Se contacta con el formulario profesional de Programación y el de bookings de Música; ambos llegan a mi correo personal.
- **Mi correo no se publica**: no aparece en la web ni en el repositorio. Solo se configura en el servidor o en el propio Google Apps Script.
- El servidor valida y limita cada envío y lo entrega mediante un **Google Apps Script** propio, como en Land Light pero llamado desde PHP: su dirección y su frase secreta no llegan al navegador. `server/CORREO.md`.
- **Pie** pequeño al final del scroll de Programación y de Música: Instagram **@vizius_x**, Spotify, YouTube y GitHub, con el estilo de cada mundo. La portada no lo tiene.
- **Privacidad**, desplegable en el pie y en la casilla de cada formulario: los datos se usan solo para responder y comunicarse sobre la petición, y no se conservan más allá del correo.
- Cada sección sigue ofreciendo, antes del pie, accesos al otro mundo y al inicio.

## 11. Diseño adaptativo

Móvil, tablet y escritorio son diseños pensados cada uno, no una versión encogida. Se diseña desde el móvil.

| | Móvil (menos de 640 px) | Tablet (640 a 1024 px) | Escritorio (más de 1024 px) |
|---|---|---|---|
| Partículas | ~20.000 | ~40.000 | ~80.000 |
| Barra divisoria | Táctil, con asa grande y títulos compactos | Táctil | Ratón, teclado y efecto al pasar por encima |
| Contenido | Una columna | Dos columnas | Composición amplia |
| Reproductor | Barra inferior desplegable | Barra inferior | Panel completo |
| Demos | Pantalla completa | Ventana amplia | Ventana con selector de vista |

- La barra no interfiere con el scroll vertical y hay botones alternativos.
- Nada depende solo de pasar el ratón: se detecta el tipo de puntero.
- Funciona en vertical y horizontal, con unidades `dvh` y márgenes seguros en pantallas con muesca.
- Texto fluido con `clamp()` y zonas táctiles de al menos 44 px.
- Se comprueba a 360, 768, 1024 y 1440 px, incluidos Safari en iOS y Chrome en Android.

## 12. Rendimiento y accesibilidad

- Objetivo: 60 fps en un portátil de gama media y un mínimo de 30 fps estables en móvil.
- La calidad se decide por los fps medidos y no solo por el ancho de pantalla: si bajan, se reducen partículas, resolución y efectos.
- Limitar `devicePixelRatio` (máximo 1,75) y usar postprocesado solo donde se note.
- Pausar el render con la pestaña oculta. Liberar geometrías, texturas y listeners al desmontar.
- Carga diferida por ruta, imágenes en WebP o AVIF y audio solo al pedirlo. JavaScript inicial por debajo de 300 KB comprimidos y LCP inferior a 2,5 s.
- Respetar `prefers-reduced-motion`. Sin WebGL, mostrar una versión estática cuidada con todo el contenido.

### Diseño sonoro

Toda la interfaz tiene sonido, **sintetizado al momento** con Web Audio nativo (sin archivos de
audio ni librerías). Cada sonido sale de una receta con partes al azar (semilla), así que dos
pulsaciones nunca suenan igual pero se reconocen. Código en `src/sound/`.

- **Qué suena:** pasar por encima (hover) de botones, enlaces y tarjetas; pulsar y soltar; abrir y
  cerrar; interruptores y selectores; teclear en los campos; deslizadores; foco con teclado;
  scroll; arrastrar la barra divisoria; cambiar de mundo; abrir y cerrar demos; reproductor
  (play, pausa, anterior, siguiente); resultado de los formularios (enviado o error); las
  **partículas de las fotos** de programación y música (ver más abajo); y la entrada.
- **La entrada, solo con ruido blanco:** sin sintetizadores que suban de tono. Una cama de aire
  (ruido blanco con un paso bajo suave y sin resonancia, para que no silbe) que se abre como un
  soplo durante el viaje, y granos de polvo sueltos (ráfagas brevísimas de ruido) que pasan de un
  lado a otro: pocos al principio, una lluvia en lo más rápido del viaje y silencio al final. Se
  apaga cuando aparece la barra. Encima, un golpe corto en cada aparición (nombre, barra, textos) y
  un acorde final.
- **Partículas de las fotos:** al mover el puntero (o el dedo) por la foto de fondo de una sección
  suena una chispa muy corta y baja de volumen cada ~45 px de recorrido, más aguda cuanto más arriba, con estéreo
  según la posición y más fuerte cuanto más deprisa. Programación: pulso digital con grano.
  Música: gota de cristal con reverberación. Parado, sobre un botón o justo después de hacer
  scroll no suena. Con movimiento reducido (sin partículas) tampoco.
- **Que sea satisfactorio:** sonidos muy cortos (20 a 90 ms, salvo los de cambio de mundo y de
  intro), ataque de 2 a 5 ms y caída exponencial (sin clics). Todas las notas salen de una escala
  **pentatónica menor** (la raíz es La, 220 Hz), así que nada desentona. El hover **sube por la
  escala** si se pasa rápido de un elemento a otro y se reinicia tras ~650 ms quieto. El scroll
  es un arpegio por **distancia recorrida** (no por tiempo): más rápido, más brillante y fuerte.
  Estéreo según la posición del puntero.
- **Dos paletas:** programación (cuadrada y triangular, saltos de tono y un grano digital) y
  música (senos, cálidos). La mezcla depende de dónde ocurre el gesto: a la izquierda de la barra,
  programación; a la derecha, música.
- **Eficiencia:** un único `AudioContext` que se crea al primer gesto, limitador de salida,
  reverberación compartida, tope de voces (18, con prioridades), intervalo mínimo por tipo de
  sonido, contexto suspendido tras 20 s sin sonido y con la pestaña oculta, y sin reservar memoria
  en los eventos de scroll y hover. Un solo conjunto de escuchadores globales, sin código por
  componente. Cuesta unos 0,03 ms por sonido.
- **Navegadores:** no dejan sonar sin un gesto. Hasta entonces, la intro muestra el botón
  «Activar sonido» (no salta la animación). Si el navegador ya lo permite, suena desde el inicio.
- **Control:** interruptor de sonido fijo junto al selector de idioma, con `aria-pressed`, zona
  táctil de 46 px y la preferencia guardada (`vx-sound`). **Mientras suena la música del
  reproductor, todos los efectos callan del todo** (y ni se generan); al pausar, vuelven. No suena
  dentro de las demos.
- **Personalizar sin tocar código:** `data-sound="none"` silencia un elemento,
  `data-sound="<receta>"` le da otra (`open`, `close`, `play`, `pause`…) y `data-hover="card"` le
  da el hover suave de las tarjetas.
- **Laboratorio:** `/?sonidos` abre un panel con todas las recetas (clic para oír una, clic
  derecho para 12 variantes), controles de semilla, escala y mezcla, y «medir todo», que comprueba
  sin conexión picos, duración, clics y desplazamiento de continua de cada receta.
- Pruebas: `tests/sound.test.js` (receta × mezcla × 25 semillas: ataque, nivel y duración).

- Toda la web está disponible en **español e inglés**.
- Selector **ES | EN** fijo en la esquina superior derecha, visible en la portada y en todas las secciones, con el idioma activo resaltado. Es **neutro** (blanco y gris), sin los colores de ningún mundo, para no competir con el contenido. Funciona con teclado, tiene zonas táctiles de al menos 44 px y respeta los márgenes de pantallas con muesca. No tapa otros controles y aparece junto al resto de la interfaz al terminar la entrada.
- Idioma inicial: el que el visitante eligió antes. En la primera visita, español si su navegador está en español e inglés en cualquier otro caso. `?lang=es` o `?lang=en` en la dirección fuerzan el idioma, para compartir enlaces.
- El cambio es instantáneo: no recarga la página, no repite la entrada, no corta la música y no mueve la barra ni el scroll.
- Ningún texto fijo en los componentes. La interfaz sale de `src/locales/es.json` y `en.json`, incluidos los textos para lectores de pantalla, el título, la descripción de la página y el atributo `lang`.
- En los JSON de contenido, los campos traducibles se escriben como `{ "es": "…", "en": "…" }`. Los nombres propios, como VIZIUS_X o los títulos de canciones y álbumes, no se traducen.
- Las fechas y los números usan el formato del idioma activo (`Intl`).
- Se implementa con un composable propio, sin librerías adicionales.
- Se comprueba que ambos idiomas tienen las mismas claves y que los textos caben en móvil.
- A partir de la fase 3, todo texto nuevo se entrega en los dos idiomas.

## Buscadores y redes (SEO)

- Cada página tiene título, descripción y dirección canónica propios en los dos idiomas (`?lang=es`, `?lang=en` y sin parámetro, que se adapta al visitante), con sus enlaces `hreflang`.
- Al compilar se genera un HTML por página e idioma con el texto, la imagen para compartir (1200 × 630) y datos estructurados de la persona, el artista, los proyectos y la discografía. La aplicación lo sustituye al arrancar y no cambia el aspecto.
- `sitemap.xml`, `robots.txt` y una página «404» real para las direcciones que no existen.
- Dominio: `https://vizius-x.es`. Solo se publican datos que ya se ven en la web.
- La web debe encontrarse también buscando «Vizius»: figura como nombre alternativo en los datos estructurados.
- **Al buscar «vizius x» debe salir la portada**, no `/music` ni `/code`. Solo la portada empieza su título por el nombre («VIZIUS-X · Web oficial…»), se presenta como web oficial, figura como la dirección del artista en los datos estructurados y recibe los enlaces internos. `/music` y `/code` siguen indexadas. Google decide el orden: esto lo favorece, no lo garantiza.

## 14. Despliegue

La web es estática (build de Vite), con un poco de PHP para los formularios y las descargas. Se publica en mi **servidor de casa** (Ubuntu 24.04 con **nginx**), que ya atiende **muchas otras webs**: el despliegue solo añade una carpeta y un archivo de sitio, no cambia nada de las demás y se comprueba antes y después. Se actualiza con git (`git push` y `server/desplegar.sh`, sin `sudo`); la primera instalación, en `server/DESPLIEGUE.md`. Dominio: `vizius-x.es`, registrado en DonDominio; las carpetas del servidor, el archivo de nginx y el repositorio se siguen llamando `vizius.es`. Cada demo se despliega por separado donde mejor le convenga, con un registro DNS de su subdominio. El desarrollo se hace en Windows 11 y todo debe poder probarse en local, con demos de ejemplo en otros puertos.

## 15. Forma de trabajar

Antes de programar, presenta el plan y la estructura de carpetas. Avanza por fases y espera mi aprobación al terminar cada una:

1. Base del proyecto, motor gráfico y prototipo de la barra con los dos estilos. **Hecho cuando** se arrastra con fluidez y los mundos se distinguen claramente.
2. Animación de entrada, efecto de imagen a partículas y pulido visual de la landing.
3. Selector de idioma ES | EN, con la adaptación de lo ya construido, y sección Programación.
4. Sistema de demos. **Hecho cuando** un ejemplo en PHP con inicio de sesión y otro en JavaScript, cada uno en su propia URL, funcionan dentro de la ventana.
5. Sección Música: discografía con filtros, audio reactivo, vídeos y bookings de DJ. **Hecho cuando** singles y álbumes muestran su fecha y se filtran por año y tipo, el fondo reacciona a la canción que suena y el formulario de bookings envía correctamente.
6. Accesibilidad y repaso final de rendimiento y diseño adaptativo.
7. Despliegue.

En cada fase, prueba en el navegador en tamaños de móvil, tablet y escritorio, indica los fps medidos y di qué queda pendiente. Usa contenido de ejemplo claramente marcado cuando falte el real.
