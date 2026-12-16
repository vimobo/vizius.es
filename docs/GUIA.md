# Guía para modificar VIZIUS_X

Un resumen de la web está en el [README](../README.md).

## Cómo trabajar

1. Arranca la web: `npm run dev` y abre <http://localhost:5173>.
2. Haz el cambio. La página se actualiza al guardar.
3. Si has tocado imágenes, música o carteles, ejecuta su script.
4. Ejecuta `npm test`. Si algo falla, el mensaje dice qué dato revisar.
5. Para publicar: `npm run build` (ver [Publicar](#publicar-en-internet)).

Antes de un cambio grande, haz una copia de la carpeta (o usa git).

**Reglas que no conviene saltarse**
- Los textos visibles van siempre en los dos idiomas.
- Los JSON no admiten comentarios ni una coma después del último elemento.
- No edites a mano lo que escriben los scripts: `music.json`, `project-images.json`,
  `event-images.json` y `github.json`.

## Quiero cambiar…

| Qué | Dónde | Después |
|---|---|---|
| Textos de botones, títulos y avisos | `src/locales/es.json` y `en.json` | — |
| Textos de la portada y «Sobre mí» | `src/data/profile.json` | — |
| Biografía de músico | `src/data/artist.json` | — |
| Tecnologías, bases de datos y sistemas | `src/data/skills.json` | — |
| Proyectos | `src/data/projects.json` | `npm run projects` |
| Canciones y discos | `src/data/releases.json` | `npm run music` |
| Sesiones y videoclips | `src/data/videos.json` | `npm run music` |
| Eventos | `src/data/events.json` | `npm run events` si hay cartel |
| Estilos y material de booking | `src/data/bookings.json` | — |
| Correo visible (ahora ninguno) | `src/data/contact.json`, `bookings.json` | — |
| Correo que recibe los formularios | `public/api/booking.config.php` (en el servidor) | — |
| Foto y cifras de GitHub | Tu cuenta de GitHub | `npm run github` |
| Colores y tipografías | `src/styles/main.css` (arriba del todo) | — |
| Cómo suena cada cosa | `src/sound/recipes.js` (ver «Sonido») | `npm test` |
| Cómo sale en Google y al compartir | `src/data/seo.json` | `npm run build` |

## Textos e idiomas

- `src/locales/es.json` y `en.json` tienen las **mismas claves**. Si añades una en un archivo,
  añádela en el otro; la prueba de idiomas lo comprueba, incluidos los huecos como `{title}`.
- En los archivos de datos, un texto traducible se escribe `{ "es": "…", "en": "…" }`.
- En un componente: `t('clave.del.texto')` para los textos fijos y `tr(campo)` para los datos.
- `?lang=en` o `?lang=es` en la dirección fuerza el idioma.

## Presentación y contacto

- `profile.json` → `about`: párrafos de «Sobre mí». `showRealName` muestra u oculta tu nombre.
  `worlds`: título, lema y resumen de cada lado de la portada.
- `artist.json`: nombre artístico y biografía de la sección Música.
- **Correo visible:** ahora no se publica ninguno (`null`). Tu correo personal no debe estar en
  la web ni en git. Si quieres mostrar otro, que cualquiera podrá ver (por ejemplo uno del
  dominio), ponlo en `contact.json` → `email` (pie y botón en Programación) y en
  `bookings.json` → `contactEmail` (Booking).
- **Redes:** `seo.json` → `profiles` (GitHub, Spotify, YouTube e Instagram). Salen en el pie y en
  los datos para buscadores. El `@usuario` visible está en `src/components/SiteFooter.vue`.
- **Privacidad:** el texto del pie es `footer.privacy` y el de las casillas, `privacy` en cada
  formulario. Si cambias lo que haces con los datos, cámbialo en los dos idiomas.
- **Destino de los formularios:** `public/api/booking.config.php` (`to`, `contact_to`, `from`). No se
  guarda en git. Para que lleguen de verdad, sigue
  [CORREO.md](../server/CORREO.md) (Google Apps Script o `msmtp`).
- En local no se envía nada: los mensajes se escriben en
  `vizius-bookings.log`, dentro de la carpeta temporal de Windows (`%TEMP%`).
- Cada visitante puede hacer 5 envíos por hora y formulario (`MAX_PER_HOUR` en
  `public/api/_formulario.php`).

## Currículum técnico

Sale en Programación, bajo «Lenguajes». Todo está en `src/data/skills.json`:

- `tools`: una pieza por tecnología, con su nombre, una abreviatura de dos letras y su color.
  Van de cinco en cinco (de dos en dos en un móvil estrecho).
- `databases`: una fila por base de datos, con su modelo (`SQL`, `NoSQL`…) y su color.
- `systems`: cada sistema con la orden que se escribe y su dibujo en píxeles; cada letra de
  `pixels` es un color de `colors` y el punto, un hueco. Todas las filas miden lo mismo.

Los títulos de los tres apartados están en los idiomas (`code.skills`). El diseño y la animación,
en `src/components/code/SkillsCards.vue`. Los colores se escriben con seis cifras (`#4fc08d`).

## Proyectos

Añade un bloque en `src/data/projects.json`. **El orden del archivo es el orden en la web.**

```json
{
  "slug": "mi-proyecto",
  "title": "Mi proyecto",
  "type": "web",
  "stack": ["PHP", "JavaScript"],
  "repo": "https://github.com/vimobo/mi-proyecto",
  "demoUrl": "https://ejemplo.vizius-x.es/",
  "mode": "iframe",
  "description": { "es": "Qué hace.", "en": "What it does." }
}
```

| Campo | Valores |
|---|---|
| `slug` | Único, en minúsculas y con guiones. Da nombre a la captura |
| `type` | `client`, `fullstack`, `web`, `game` o `practice` |
| `stack` | Libre. Solo filtran `PHP`, `JavaScript`, `Java` y `TypeScript` |
| `repo` | Opcional. Las pruebas solo aceptan las cuentas `vimobo` y `ProfitCoder` |
| `demoUrl` | Dirección `https://`, ruta propia (`/juegos/…`) o `null` si no hay demo |
| `mode` | `iframe` (dentro de la web), `api` (consola de peticiones) o `external` (pestaña nueva) |

Opcionales: `testUser` (`{ "user": "", "password": "" }`, **solo cuentas de prueba**),
`healthUrl` (para saber si la demo está viva), `screenshots` (lista de imágenes si la demo falla),
`requests` (modo `api`: lista de `{ "method", "path", "label": { "es", "en" }, "body" }`),
`localized` (la demo propia recibe `?lang=`) y `art` (portada dibujada con ese texto).

**Portada**

1. Haz una captura de **1920 px de ancho o más**, en proporción 16:10 (por ejemplo 1920 × 1200).
2. Guárdala como `media-src/projects/<slug>.png`.
3. Ejecuta `npm run projects`.

Para ampliar el filtro o los tipos: `src/lib/projects.js` y el nombre en
`code.projects.types` de los dos idiomas.

**Una demo que se vea dentro de la web** necesita HTTPS y que su servidor permita incrustarla
(cabecera `Content-Security-Policy: frame-ancestors https://vizius-x.es`). Si no, usa `external`.

**Juegos propios:** cada uno está en `public/juegos/<slug>/` (`index.html`, `style.css`,
`rules.js` con las reglas y `game.js` con la pantalla). Lo común está en `public/juegos/comun/`.

## Música

### Publicar una canción o un disco

1. Copia el audio original (WAV o FLAC) a la carpeta indicada en `music.config.json` →
   `audioDir`.
2. Añade el lanzamiento en `src/data/releases.json`:

```json
{
  "slug": "mi-single",
  "type": "single",
  "title": "MI SINGLE",
  "date": "2027-01-15",
  "cover": "ab67616d0000b273xxxxxxxxxxxxxxxxxxxxxxxx",
  "spotify": "ID_DEL_ALBUM_EN_SPOTIFY",
  "tracks": [
    {
      "slug": "mi-single-tema",
      "title": "MI SINGLE",
      "duration": 245,
      "source": "mi single.wav",
      "spotify": "ID_DE_LA_PISTA_22_CARACTERES",
      "youtube": "ID_DEL_VIDEO"
    }
  ]
}
```

3. Ejecuta `npm run music` y después `npm test`.

| Dato | Dónde sacarlo |
|---|---|
| `type` | `single`, `album` (varias pistas) o `video` |
| `cover` | Abre la portada de Spotify en el navegador: es el final de `https://i.scdn.co/image/…` (usa la grande, de 640 px) |
| `spotify` | Lo que va después de `/album/` o `/track/` en el enlace de Spotify |
| `youtube` | Lo que va después de `v=` en el enlace de YouTube |
| `duration` | Segundos. El archivo preparado puede variar como mucho 12 |
| `source` | Nombre del archivo dentro de `audioDir`, o su ruta completa |

Todas las pistas necesitan `spotify` y `youtube`, o las pruebas fallan.

Las portadas se descargan una sola vez. Para cambiar una, borra
`media-src/images/music--<slug>.jpg` antes de ejecutar el script.

Opcionales por pista: `previewStart` (segundo en el que empieza; si no, se elige el tramo con más
energía), `trimStart` y `trimEnd` (recortan silencios sin tocar el original) y
`"download": false` (no se ofrece la descarga). En un álbum, `youtubeList` enlaza su lista de
reproducción.

> **Pruebas que fallarán al publicar algo nuevo.** `tests/music.test.js` tiene escrito el
> catálogo actual. Actualiza lo que corresponda:
> - «la lista de reproducción va de lo nuevo a lo antiguo»: el nombre del lanzamiento más
>   reciente (ahora `odamar`).
> - «los años salen de las fechas»: los álbumes de 2024 (ahora solo `mr-teknoman`).
> - «los vídeos sustituyen a sus singles»: los lanzamientos de tipo vídeo (ahora `odamar` y
>   `devocion`).

### Un lanzamiento con videoclip

Pon `"type": "video"` y `"video": "ID_DE_YOUTUBE"` en el lanzamiento, añade en
`music.config.json` → `videos` la ruta de tu archivo de vídeo con ese mismo ID, y añade el clip
en `videos.json`. El `source` de la pista sigue siendo el audio original, que es lo que se
descarga.

### Sesiones y videoclips de YouTube

En `src/data/videos.json`:

```json
{ "id": "ID_DE_YOUTUBE", "kind": "session", "title": "Nombre", "styles": "Acidcore", "date": "2027-01-15", "duration": 3600 }
```

`kind` es `session` o `clip`. Opcionales: `credit` y `channel`. Ejecuta `npm run music` para
bajar la miniatura.

### Los originales

`music.config.json` apunta a carpetas fuera del proyecto: `audioDir` (en `I:\`) y dos vídeos en
`C:\Users\vicen\Videos` y `Downloads`. Si los mueves, actualiza las rutas. Sin los originales la
web conserva lo ya generado, pero no podrás regenerarlo. Los scripts nunca los modifican.

## Eventos

Copia el bloque de `src/data/events.template.json` dentro de `events.json`. Los campos están
explicados en [events.LEEME.md](../src/data/events.LEEME.md).

- Carteles en `media-src/events/` y `npm run events`.
- Los eventos pasados desaparecen solos.
- Con `"example": true` un evento solo se ve en local, nunca en la web publicada.

## Bookings

`bookings.json`: `styles` (lista de estilos) y `downloads` (material para promotores:
`{ "label": { "es": "Dossier", "en": "Press kit" }, "url": "/dossier.pdf" }`, con el archivo en
`public/`).

## Foto y datos de GitHub

```powershell
npm run github
```

**No hace falta ejecutarla a mano:** un flujo de GitHub Actions (`.github/workflows/github-data.yml`)
la lanza cada día y sube el resultado al repositorio; el servidor lo publica con su tarea diaria
(ver `server/DESPLIEGUE.md`). Después de un `git push` tuyo, haz `git pull` antes de seguir, por si
el flujo ha subido datos nuevos. La orden de arriba sirve para forzar la actualización en el PC.

Descarga tus cifras y tu foto **actual de GitHub**. Para cambiar la foto de la web, cámbiala
primero en GitHub y ejecuta la orden. Sin token hay 60 peticiones por hora; si falla, espera o
define la variable `GITHUB_TOKEN`. El token nunca llega al navegador. Tu usuario está en
`scripts/github.mjs`.

La foto retocada con fondo gris está en `media-src/foto/` y todavía no se usa.

## Aspecto

| Qué | Dónde |
|---|---|
| Colores de cada mundo | `src/styles/main.css`: `--code…` y `--music…` |
| Tipografías | `--font-code` y `--font-music` |
| Logotipo VIZIUS_X | `src/components/WordMark.vue`: cada letra tiene su versión `sharp` y `soft` |
| Icono de la pestaña | `public/favicon.svg` |
| Orden de los apartados | `PARTS` en `CodeView.vue` y `MusicView.vue` |

Si cambias el icono, sustituye también `favicon.ico` (16, 32 y 48 px) y `apple-touch-icon.png`
(180 × 180): no hay script que los genere. Después sube el número `?v=` de los tres enlaces en
`index.html`, porque los navegadores guardan el icono antiguo.

Algunos tonos (halos, bordes translúcidos) están escritos dentro de cada componente. Si cambias
un color principal, busca también su valor `rgba(…)`.

## Animaciones y efectos

| Qué | Archivo | Valor |
|---|---|---|
| Duración de la entrada | `src/engine/intro.js` | `INTRO_DURATION`, `STEPS` |
| Paradas y muelle de la barra | `src/engine/split.js` | `STOPS`, `STIFFNESS`, `DAMPING` |
| Efecto del ratón | `src/engine/brush.js` | `FULL_SPEED`, `FLOW_BASE`, `FLOW_GROW`, `LOBES` |
| Fuerza del efecto en imágenes | `src/engine/shaders/particleStages.js` | — |
| Montaje y cambio de imágenes | `src/engine/images.js` | `ASSEMBLE_SECONDS`, `SWAP_SECONDS` |
| Calidad según el equipo | `src/engine/quality.js` | `LEVELS`, `LOW_FPS`, `HIGH_FPS` |
| Partículas en pantalla completa | `src/engine/picture.js` | `IMMERSIVE_BOOST` |
| Apariciones al hacer scroll | `src/scroll/reveal.js` | — |

- Añade `?stats` a la dirección para ver fps y número de partículas.
- El aviso «Interactúa con las partículas» sale una sola vez en móvil (`src/components/PlayHint.vue`;
  textos en `playHint`). Para volver a verlo, añade `?pista` a la dirección.
- Los shaders son texto entre comillas invertidas: **no uses comillas invertidas** en sus
  comentarios.
- Comprueba los cambios también con el movimiento reducido activado en Windows y en pantalla de
  móvil.

## Sonido

Todos los sonidos se fabrican al momento (no hay archivos de audio). Para probarlos, abre
`http://localhost:5173/?sonidos`: un panel con todos, y «medir todo» para comprobar que ninguno
da clics ni suena demasiado fuerte.

| Qué | Archivo | Valor |
|---|---|---|
| Cómo es cada sonido (tono, duración, brillo) | `src/sound/recipes.js` | una función por receta |
| Escala musical y nota base | `src/sound/scale.js` | `ROOT`, `PENTATONIC` |
| Volumen general y tope de voces | `src/sound/engine.js` | `VOLUME`, `MAX_VOICES` |
| Tiempo mínimo entre sonidos del mismo tipo | `src/sound/recipes.js` | `GAPS` |
| Paso de cada nota al hacer scroll | `src/sound/ui.js` | `pitch` (84 px con ratón, 130 en móvil) |
| Qué hace sonar cada elemento | `src/sound/classify.js` | — |
| Música de la entrada | `src/sound/introScore.js`, `intro.js` | — |

- **Silenciar un elemento:** `data-sound="none"`. **Darle otro sonido:** `data-sound="open"`
  (o `close`, `play`, `pause`, `next`, `prev`, `select`, `release`…). **Hover suave de tarjeta:**
  `data-hover="card"`. Los elementos nuevos suenan solos, sin tocar nada más.
- **Hacer sonar algo desde el código:** `import { sfx } from '../sound/index.js'` y `sfx('open')`.
- El visitante puede silenciar todo con el botón de altavoz de arriba (se recuerda). Con música
  sonando, los efectos callan del todo (`src/sound/ducking.js`; para dejarlos bajos en vez de
  mudos, cambia `0` por, p. ej., `0.3`).
- **Partículas de las fotos:** `src/sound/particles.js` (`PITCH_FINE` es los píxeles entre
  chispas; `MIN_SPEED`, la velocidad mínima) y la receta `sparkle` en `recipes.js`.
- **La entrada** es solo ruido blanco, en `introScore.js`: el aire (`AIR_FROM`, `AIR_TO`: hasta
  dónde se abre el filtro) y los granos de polvo (`dust.rate`: granos por segundo). Cada grano es
  la receta `dust`. Los golpes son `stinger1` a `stinger3` y `resolve`.
- **Volumen del scroll y de las chispas:** `SCROLL_LEVEL` y `SPARKLE_LEVEL` arriba de
  `recipes.js` (1 = como el resto de efectos).
