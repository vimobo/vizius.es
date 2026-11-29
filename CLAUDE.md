# VIZIUS_X: notas para Claude

Portafolio del artista VIZIUS_X, con un mundo de programación y otro de música. Vue 3 + Vite +
Three.js en JavaScript, con un poco de PHP para los formularios y las descargas. Dominio previsto:
`vizius-x.es` (las carpetas, el archivo de nginx y el repositorio se siguen llamando
`vizius.es`). **Responde siempre en español**, claro y sin dar nada por sabido.

## Dónde está cada cosa

| Archivo | Contenido |
|---|---|
| [PROMPT.md](PROMPT.md) | Todo lo pedido. Cada decisión nueva se anota aquí y sube su versión |
| [README.md](README.md) | Resumen y estado |
| [docs/GUIA.md](docs/GUIA.md) | Cómo modificar la web |
| [server/DESPLIEGUE.md](server/DESPLIEGUE.md) | Publicarla, paso a paso |
| [server/SEGURIDAD.md](server/SEGURIDAD.md) | Protección de descargas y formularios |
| [server/CORREO.md](server/CORREO.md) | Envío de los formularios |

## Normas

- El repositorio es **público**: nada de contraseñas, claves, direcciones ni usuarios del servidor,
  ni el correo personal (tampoco en la web).
- Commit y push solo cuando se pidan.
- Pide permiso antes de descargar o instalar cualquier cosa.
- Las contraseñas y la frase del correo las escribe la persona en su archivo: no las pidas por
  el chat.
- Los audios, vídeos e imágenes originales solo se leen, nunca se modifican.
- Comprueba los cambios con `npm test`.

## Si estás en el servidor (Linux)

Es un equipo **compartido**: aloja muchas otras webs y servicios, y hay otra cuenta
administradora. El encargo es publicar esta web **sin cambiar nada de lo demás**.

- Empieza por el paso 0 de `server/DESPLIEGUE.md`, que solo consulta, y explica lo que encuentres
  antes de tocar nada. Sigue los pasos en orden.
- Antes de cada orden con `sudo`, di qué hace y qué podría afectar, y espera el visto bueno.
  Si pide contraseña, la ejecuta la persona en su terminal.
- Solo se añade la carpeta `/var/www/vizius.es` y el archivo de un sitio de nginx. No edites
  `nginx.conf`, sitios ajenos, contenedores ni servicios.
- `sudo nginx -t` antes de cada `reload`; nunca `restart`. Si falla con el sitio activado, quita
  su enlace enseguida. Compara las otras webs con `server/comprobar-sitios.sh` antes y después.
- De la configuración ajena, mira solo lo imprescindible y no copies sus claves.
- No edites archivos dentro de `app/`: `git pull` dejaría de actualizar. Las correcciones del
  repositorio se hacen en el PC y llegan por git. La copia del sitio en `/etc/nginx` sí se
  puede ajustar.

## Estado a 29 de noviembre de 2026

- Decidido: se publica en el servidor de casa (Ubuntu 24.04) con el nginx que ya tiene. Los
  puertos 80 y 443 ya están en uso y hay acceso a `sudo`.
- Probado en el PC con Windows: 114 pruebas, y el sitio de nginx con nginx 1.24 junto a otra web
  simulada (páginas, bloqueos, audio, descargas y formularios).
- **Sin probar en el servidor:** nada se ha ejecutado allí todavía. Faltan por comprobar
  php-fpm, `npm test` en Linux, certbot y el envío real por Google Apps Script.
- `vizius-x.es` está registrado en DonDominio y con el DNS configurado; el 29 de noviembre
  todavía no resolvía.
- Pendiente: pasos 0 a 6 de la guía; crear el Google Apps Script; comprobar que el dominio
  apunta a casa; certificado; y darlo de alta en Search Console (ver la guía).
- No están en git: `media-src/` (solo en el PC), `descargas/` (se copia al servidor) y
  `booking.config.php` (se crea allí).
