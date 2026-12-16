# Publicar en tu servidor (Ubuntu 24.04 con nginx) usando git

```
PC ── git push ──> GitHub ── git pull ──> servidor ── compila ──> nginx
```

## Hay otras webs: reglas

- Solo **añades** una carpeta y un archivo de sitio. No edites `nginx.conf` ni archivos de otras webs.
- Antes de recargar, siempre `sudo nginx -t`. Se usa `reload`, **nunca `restart`**.
- Si `nginx -t` falla después de activar tu sitio, quita el enlace enseguida: con una
  configuración rota, el siguiente reinicio del equipo dejaría **todas** las webs caídas.
- `sudo` solo donde aparece escrito. Nunca con `git`, `npm` ni `desplegar.sh`.
- El repositorio <https://github.com/vimobo/vizius.es> es **público**: no guardes en él claves.

```
/var/www/vizius.es/
├─ app/                 el repositorio (no se sirve)
├─ public/              la web compilada: lo único que se sirve
├─ descargas/           canciones de 320 kbps (se copian aparte)
└─ booking.config.php   correo de los formularios (se crea a mano)
```

## 0. Mira qué hay (no cambia nada)

```bash
nginx -v; sudo nginx -t
grep -n include /etc/nginx/nginx.conf
ls /etc/nginx/sites-enabled /etc/nginx/conf.d
sudo grep -rln vizius /etc/nginx
sudo nginx -T 2>/dev/null | grep -E '^\s*listen' | sort | uniq -c
ps -eo user,comm | grep -E 'nginx|php-fpm' | sort | uniq -c
ls -l /run/php/
sudo certbot certificates 2>/dev/null | grep -E 'Name|Domains'
```

| Debe salir | Si no |
|---|---|
| `test is successful` | **Para.** Ya hay un error: no toques nada hasta arreglarlo |
| `nginx.conf` incluye `sites-enabled` | El archivo del paso 5 va en `/etc/nginx/conf.d/vizius.es.conf`, sin enlace |
| Nada al buscar `vizius` | Ya hay un sitio con ese nombre: revísalo antes de seguir |
| `listen 80` sin dirección | Si las otras usan `listen 192.168.x.x:80`, pon la misma dirección en tu archivo |
| nginx y php-fpm con el usuario `www-data` | Cambia `www-data` por ese usuario en el paso 1 |
| `php-fpm.sock` en `/run/php/` | Falta PHP: mira abajo |

Si falta PHP: `sudo apt install php-fpm`, leyendo antes la lista que muestra. **No instales el
paquete `php` a secas**: puede traer Apache, que chocaría con nginx en el puerto 80.

## 1. Tu carpeta

```bash
sudo install -d -o "$USER" -g www-data -m 2750 /var/www/vizius.es
```

Solo entran tu usuario y el servidor web.

## 2. Node, solo para tu usuario

No cambia el Node que usen otros servicios.

```bash
curl -fsSL https://raw.githubusercontent.com/nvm-sh/nvm/v0.41.0/install.sh -o nvm-install.sh
less nvm-install.sh
bash nvm-install.sh
source ~/.bashrc
nvm install 24
node -v
```

`node -v` debe responder `v24`.

## 3. El proyecto, el correo y las canciones

```bash
git clone https://github.com/vimobo/vizius.es.git /var/www/vizius.es/app
cp /var/www/vizius.es/app/public/api/booking.config.example.php /var/www/vizius.es/booking.config.php
nano /var/www/vizius.es/booking.config.php
chmod 640 /var/www/vizius.es/booking.config.php
```

Rellena `script_url` y `script_secret` (ver [CORREO.md](CORREO.md)).

Las canciones se copian desde tu PC, en PowerShell, con el mismo usuario, dirección y puerto que
usas en PuTTY:

```powershell
scp -P 22 -r E:\vizius.es\descargas TU_USUARIO@DIRECCION_DEL_SERVIDOR:/var/www/vizius.es/
```

Y en el servidor:

```bash
chmod -R u=rwX,go=rX /var/www/vizius.es/descargas
```

## 4. Compila

```bash
bash /var/www/vizius.es/app/server/desplegar.sh
```

Baja los cambios, instala, prueba, compila y copia el resultado a `public/`. Todavía no se ve:
nginx no sabe que existe. Si avisa de que no hay PHP para las pruebas, puedes seguir.

## 5. Activa el sitio

Anota cómo responden ahora las webs y guarda una copia de la configuración:

```bash
bash /var/www/vizius.es/app/server/comprobar-sitios.sh > ~/antes.txt
sudo cp -a /etc/nginx /root/nginx-antes-de-vizius
```

Añade el sitio y revísalo:

```bash
sudo cp /var/www/vizius.es/app/server/nginx-vizius.es.conf /etc/nginx/sites-available/vizius.es
sudo ln -s /etc/nginx/sites-available/vizius.es /etc/nginx/sites-enabled/
sudo nginx -t
```

**Sigue solo si dice `test is successful` y no hay avisos sobre `vizius`.** Si no:

```bash
sudo rm /etc/nginx/sites-enabled/vizius.es
```

Recarga y compara:

```bash
sudo systemctl reload nginx
bash /var/www/vizius.es/app/server/comprobar-sitios.sh > ~/despues.txt
diff ~/antes.txt ~/despues.txt
```

Las únicas diferencias deben ser dos líneas nuevas: `vizius-x.es http=200` y
`www.vizius-x.es http=301`. Su columna `https` no cuenta hasta el paso 6.

## 6. Dominio y HTTPS

1. `vizius-x.es` está registrado en DonDominio. Como la IP de casa cambia, en su **Zona DNS** se
   apunta al nombre de DNS dinámico que ya usan las otras webs:

   | Nombre | Tipo | Destino |
   |---|---|---|
   | `vizius-x.es` | `ANAME` | el nombre de DNS dinámico |
   | `www.vizius-x.es` | `CNAME` | `vizius-x.es` |

   El router, si ya atiende esas webs, no hace falta tocarlo.
2. Cuando `getent hosts vizius-x.es` y `getent hosts www.vizius-x.es` muestren la IP de casa,
   pide el certificado como las demás. Con certbot:

```bash
sudo certbot --nginx -d vizius-x.es -d www.vizius-x.es
```

Certbot escribe las líneas de HTTPS en `/etc/nginx/sites-available/vizius.es`. Desde ese momento
**no vuelvas a copiar encima** el archivo del repositorio.

## Cada vez que cambies algo

En el PC:

```powershell
npm test
git add -A
git commit -m "Describe el cambio"
git push
```

En el servidor, sin `sudo`:

```bash
bash /var/www/vizius.es/app/server/desplegar.sh
```

- La web se actualiza sin recargar nginx.
- **Música nueva:** `npm run music` en el PC, sube los cambios, vuelve a copiar `descargas` y
  repite su `chmod`.
- Si cambia `server/nginx-vizius.es.conf`, pasa el cambio a mano:
  `diff /etc/nginx/sites-available/vizius.es /var/www/vizius.es/app/server/nginx-vizius.es.conf`.
  Después, `sudo nginx -t` y `reload`.
- **No edites archivos dentro de `app/`** en el servidor: `git pull` se negaría a actualizar.

## Que los datos de GitHub se actualicen solos

Hay dos piezas, y las dos son necesarias:

1. **GitHub** (ya incluida en el repositorio): el flujo `.github/workflows/github-data.yml` descarga
   cada día tus commits, lenguajes y foto, y los guarda en el repositorio si hay novedades. Para
   comprobarlo, entra en la pestaña **Actions** del repositorio y pulsa **Run workflow**. Si falla al
   subir los cambios: **Settings → Actions → General → Workflow permissions → Read and write**.
2. **El servidor**: una tarea programada que, cada día, mira si hay commits nuevos y, solo
   entonces, compila y publica. Sin `sudo`; solo toca tu carpeta. Ejecuta `crontab -e` y añade:

```cron
30 6 * * * SOLO_SI_HAY_CAMBIOS=1 bash /var/www/vizius.es/app/server/desplegar.sh >> /var/www/vizius.es/desplegar.log 2>&1
```

Prueba antes la misma orden a mano, sin la parte de la hora, y mira `desplegar.log`.
Sin commits nuevos escribe «Sin cambios» y no cambia nada.

## Si algo falla

| Síntoma | Qué hacer |
|---|---|
| Otra web responde distinto | Quita tu sitio (abajo) y compara de nuevo |
| El script se detiene en las pruebas | La web publicada no ha cambiado. Pega el error antes de usar `SIN_PRUEBAS=1` |
| Error 403 | `namei -l /var/www/vizius.es/public/index.html` muestra qué carpeta cierra el paso |
| Error 502 en formularios o descargas | Compara `ls -l /run/php/` con la ruta `fastcgi_pass` de tu archivo |
| Cualquier otro error | `sudo tail -n 30 /var/log/nginx/vizius.error.log` |
| `npm: command not found` | `source ~/.bashrc` |
| `git pull` da error | `git status` en `/var/www/vizius.es/app` |

## Quitar el sitio

```bash
sudo rm /etc/nginx/sites-enabled/vizius.es
sudo nginx -t && sudo systemctl reload nginx
```

Las medidas de seguridad están en [SEGURIDAD.md](SEGURIDAD.md).
