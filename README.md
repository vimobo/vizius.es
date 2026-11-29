# VIZIUS_X

Portafolio web de **VIZIUS_X** con dos mundos separados por una barra que se arrastra:
**Programación** (azul, formas cuadradas y rígidas) y **Música** (rojo, formas redondas y fluidas).
El fondo es un espacio de partículas en WebGL que reconstruye las imágenes y reacciona al sonido.

- **Para modificarlo:** [docs/GUIA.md](docs/GUIA.md)
- **Qué se pidió y por qué (especificación):** [PROMPT.md](PROMPT.md)
- **Publicarlo en el servidor:** [server/DESPLIEGUE.md](server/DESPLIEGUE.md)
- **Servidor y seguridad:** [server/SEGURIDAD.md](server/SEGURIDAD.md)
- **Envío de los formularios:** [server/CORREO.md](server/CORREO.md)

## Arrancarlo

```powershell
cd E:\vizius.es
npm install
npm run dev
```

Se abre en <http://localhost:5173>. `npm install` solo hace falta la primera vez o si falta
`node_modules/`.

| Orden | Para qué |
|---|---|
| `npm run dev` | Web en local, con recarga al guardar y PHP para formularios y descargas |
| `npm test` | Comprueba datos, textos, reglas y los scripts PHP |
| `npm run build` | Genera la web publicable en `dist/`, con los archivos para buscadores |
| `npm run preview` | Enseña `dist/` en local (sin PHP) |
| `npm run music` | Prepara canciones, vídeos, portadas y descargas |
| `npm run projects` | Prepara las portadas de los proyectos |
| `npm run events` | Prepara los carteles de los eventos |
| `npm run github` | Actualiza los datos y la foto desde GitHub |

## Requisitos

| Programa | Versión | Para qué |
|---|---|---|
| Node.js | 20.19 o superior, o 22.12 o superior | Todo |
| PHP | El de XAMPP (`C:\xampp\php\php.exe`), el del `PATH` o la variable `PHP_BIN` | Formularios, descargas y sus pruebas |
| ffmpeg y ffprobe | En el `PATH` | `music`, `projects`, `events` y `github` |

## Qué tiene la web

**Portada** (`/`)
- Entrada animada de unos 5 segundos que se puede saltar.
- Barra divisoria: se arrastra para descubrir cada mundo y entrar en él.
- Selector de idioma ES | EN en toda la web.

**Programación** (`/code`)
- Presentación en una ventana de terminal y datos de GitHub (lenguajes y actividad).
- 19 proyectos con filtros por tecnología y tipo. Muchos se prueban sin salir de la web.
- Juegos propios y Pixel Paint, alojados en la misma web.
- Contacto profesional.

**Música** (`/music`)
- Presentación, discografía con filtros por año y tipo, sesiones y videoclips.
- Reproductor que sigue sonando al navegar, con el fondo reaccionando al sonido.
- Descarga de las canciones en MP3 a 320 kbps, con límites en el servidor.
- Modo pantalla completa.
- Próximos eventos y formulario de bookings como DJ.

## Con qué está hecho

Vue 3 y Vue Router, Vite, JavaScript sin TypeScript, Three.js con shaders propios, GSAP y Lenis
para el scroll, Web Audio para el análisis del sonido, y PHP para formularios y descargas.
Sin base de datos: el contenido son archivos JSON.

```
Archivos JSON (src/data) ─┐
Originales (música, fotos) ─> scripts/ ─> public/ ─> npm run build ─> dist/ ─> servidor
Textos (src/locales) ─────┘                         PHP (public/api) ─┘
```

## Carpetas

| Carpeta | Contenido | ¿Se puede regenerar? |
|---|---|---|
| `src/data/` | **El contenido**: proyectos, música, eventos, biografía… | Parte la escriben los scripts |
| `src/locales/` | Textos fijos de la interfaz en español e inglés | No |
| `src/views/`, `src/components/` | Páginas y piezas de la interfaz | No |
| `src/engine/` | Motor gráfico: partículas, barra, entrada, calidad | No |
| `src/music/`, `src/scroll/`, `src/lib/` | Reproductor, animaciones de scroll y lógica probada | No |
| `public/` | Archivos que se publican tal cual: juegos, apps, PHP, iconos | — |
| `public/audio`, `public/video`, `public/media` | Audio, vídeo e imágenes ya preparados | Sí, con los originales |
| `media-src/` | Originales: capturas de proyectos, carteles, portadas | **No. Haz copia** |
| `descargas/` | MP3 de 320 kbps y su catálogo | Sí, con los originales |
| `scripts/` | Preparación de imágenes, música y datos | No |
| `server/` | Configuración y guía del servidor | No |
| `tests/` | Pruebas automáticas | No |
| `dist/`, `node_modules/` | Generadas | Sí |

Restos sin uso, que se pueden borrar: `demos-ejemplo/`, `scripts/demos.mjs`,
`src/data/demo-examples.json`, la orden `demos` de `package.json` y la entrada `demos` de
`.claude/launch.json`.

## Estado a 29 de noviembre de 2026

Funciona en local y las 115 pruebas pasan. Falta:

- [ ] **Publicarla.** `vizius-x.es` está registrado en DonDominio, pero el 29 de noviembre aún no
      resolvía. Hace falta seguir [server/DESPLIEGUE.md](server/DESPLIEGUE.md) en el servidor
      de casa.
- [ ] **Activar el envío de correo en el servidor** ([server/CORREO.md](server/CORREO.md)); sin eso
      los formularios no envían. El correo de destino se pone allí, nunca en git.
- [ ] **Copia de `media-src/`, `descargas/` y los originales:** git no los guarda.
- [ ] **Probarla** en móviles reales, Safari, Firefox y con lector de pantalla.
- [ ] Añadir eventos cuando los haya (ahora la lista está vacía).
