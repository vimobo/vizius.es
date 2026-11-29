# Demos de ejemplo

Tres servicios locales para probar la ventana de demos. No se publican.

| Ejemplo | Dirección |
|---|---|
| JavaScript | http://localhost:5181 |
| PHP con inicio de sesión | http://localhost:5182 |
| API sin interfaz | http://localhost:5183 |

Se arrancan con `npm run demos`. PHP se busca en la variable `PHP_BIN`, en el
`PATH` y en `C:/xampp/php/php.exe`.

## Qué necesita una demo real

1. HTTPS y, a ser posible, un subdominio de `vizius-x.es`.
2. Permitir que la web la incruste:
   `Content-Security-Policy: frame-ancestors https://vizius-x.es`
3. No enviar un `X-Frame-Options` que lo impida.
4. Opcional: una ruta de estado (`healthUrl`) con CORS para `https://vizius-x.es`.
5. Las APIs sin interfaz (`"mode": "api"`) deben permitir CORS y declarar sus
   peticiones de muestra en `projects.json`.

Son públicas: sin datos ni claves reales, sin envío de correos, y con los datos
de ejemplo restaurados cada cierto tiempo.
