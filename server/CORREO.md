# Envío de los formularios

Los formularios de contacto y booking pasan por tu servidor (PHP), que los valida y limita los
envíos. Para que lleguen a tu correo hay dos formas; usa **una**.

La dirección del script y su frase quedan solo en el servidor: el navegador nunca las ve.

## A. Google Apps Script (recomendada)

No necesita contraseñas de tu cuenta ni instalar nada.

### 1. Crear el script

1. Entra en [script.google.com](https://script.google.com) y crea un proyecto nuevo.
2. Borra lo que haya y pega el contenido de [google-script.gs](google-script.gs). Guarda.
3. Genera una frase secreta. En el servidor:

   ```bash
   openssl rand -hex 32
   ```

4. En **Configuración del proyecto** (la rueda) → **Propiedades del script**, añade dos
   propiedades: `SECRETO`, con esa frase, y `DESTINO`, con el correo donde quieres recibir los
   mensajes. Así tu correo no aparece en el código.

### 2. Publicarlo

1. **Implementar → Nueva implementación → Aplicación web**.
2. **Ejecutar como:** tú. **Quién tiene acceso:** cualquier usuario.
3. Autoriza el envío de correo cuando lo pida y copia la dirección que termina en `/exec`.

«Cualquier usuario» permite que tu servidor llegue al script; sin la frase no envía nada, y solo
escribe a tu correo.

### 3. Conectar el servidor

En `api/booking.config.php`:

```php
'script_url' => 'https://script.google.com/macros/s/…/exec',
'script_secret' => 'la frase del paso 1',
```

El build copia `public/api/booking.config.php` a `dist/api/`. No lo subas a un repositorio público.

### 4. Comprobar

Envía los dos formularios desde la web. Deben llegarte (mira también en spam). Si la web dice que
no se ha podido enviar, revisa que la frase sea idéntica y que PHP permita direcciones externas
(`allow_url_fopen`, activado por defecto).

Si cambias el código del script, publica una versión nueva en **Implementar → Gestionar
implementaciones**; la dirección no cambia. Una cuenta de Gmail normal puede enviar unos 100
correos al día así.

## B. Correo desde el servidor (msmtp, Ubuntu)

Deja vacíos `script_url` y `script_secret`.

1. En tu cuenta de Google activa la verificación en dos pasos y crea una
   [contraseña de aplicación](https://myaccount.google.com/apppasswords). **No la guardes en el
   proyecto ni la compartas.**
2. Instala el envío con `sudo apt install msmtp msmtp-mta ca-certificates` y crea
   `/etc/msmtprc`:

   ```
   defaults
   auth on
   tls on
   tls_trust_file /etc/ssl/certs/ca-certificates.crt

   account gmail
   host smtp.gmail.com
   port 587
   from TU_CORREO@gmail.com
   user TU_CORREO@gmail.com
   password CONTRASEÑA_DE_APLICACION

   account default : gmail
   ```

3. Protégelo: `sudo chown root:www-data /etc/msmtprc` y `sudo chmod 640 /etc/msmtprc`.
4. En `api/booking.config.php`, `to` es el destino y `from` la cuenta que envía.

## Destino y respuestas

Con la forma A el destino está en la propiedad `DESTINO` del script; con la B, en
`booking.config.php` (`to`, `contact_to`). En ambas, «Responder» contesta a quien rellenó el
formulario. Ninguno de los dos se guarda en git.
