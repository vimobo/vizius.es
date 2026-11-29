# Seguridad del servidor: descargas y formularios

## Qué subir y dónde

| Carpeta | Destino en el servidor |
|---|---|
| `dist/` (tras `npm run build`) | La carpeta pública, p. ej. `public_html/` |
| `descargas/` (tras `npm run music`) | **Junto** a la carpeta pública, nunca dentro |

```
cuenta/
├── public_html/    ← contenido de dist/
└── descargas/      ← los MP3 de 320 kbps y catalogo.json
```

Si la carpeta tiene que estar en otro sitio, indícalo en `api/download.config.php`
(copia de `download.config.example.php`).

## Qué protege `api/download.php`

| Ataque | Defensa |
|---|---|
| Pedir otros archivos del servidor (`../`) | Solo se entrega lo que figura en `catalogo.json`; el visitante manda un nombre corto, nunca una ruta |
| Saltarse los límites entrando directo al archivo | Los MP3 están fuera de la carpeta pública |
| Gastar el ancho de banda descargando sin parar | 30 por hora y 80 al día por visitante, 600 al día en total |
| Agotar los procesos del servidor | 2 descargas a la vez por visitante, 8 en total y 15 minutos como máximo |
| Pedir muchos tramos en una sola petición | Solo se admite un tramo |
| Que otra web enlace tus descargas | Se rechazan las peticiones que vienen de otro dominio |
| Rotar direcciones IPv6 | Cuenta el bloque `/64` entero |
| Fallo del almacén de contadores | No se entrega nada |
| Guardar datos personales | Solo un resumen cifrado de la IP, que caduca |

## Lo que debe hacer el servidor

- **HTTPS** obligatorio.
- **nginx (el servidor de casa):** usa `nginx-vizius.es.conf` (pasos en
  [DESPLIEGUE.md](DESPLIEGUE.md)). Es el archivo de un solo sitio y repite el límite de 2 y 8
  descargas a la vez, porque nginx recoge la canción enseguida y PHP termina antes que el
  visitante.
- **Apache (otro alojamiento):** `public/.htaccess` ya viene en `dist/`. Comprueba que
  `AllowOverride` lo permita. En la configuración del servidor (no se puede desde `.htaccess`)
  pon `TraceEnable off`, activa `mod_reqtimeout` y usa un `Timeout` bajo (30 s).
- Si hay un proxy o CDN delante, configura el servidor para que PHP reciba la IP real del
  visitante en `REMOTE_ADDR`. Si no, todos compartirían los mismos límites.

## Lo que esto no cubre

- **Ataques de denegación de servicio a gran escala** (miles de máquinas): se frenan delante del
  servidor, con un CDN o cortafuegos como Cloudflare, o con el del proveedor.
- **Las canciones que suenan en la web** (`audio/` y `video/`, a 160 kbps) son archivos públicos:
  el reproductor las necesita. Se bloquea su uso desde otras webs y, en nginx, se limita el
  ritmo, pero alguien con conocimientos puede guardarlas.
