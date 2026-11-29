#!/usr/bin/env bash
# Anota qué responde cada web de este nginx, para comparar antes y después de un cambio.
# Solo consulta: pide la portada de cada dominio desde el propio servidor.
#
#   bash comprobar-sitios.sh > ~/antes.txt
#   (se hace el cambio)
#   bash comprobar-sitios.sh > ~/despues.txt
#   diff ~/antes.txt ~/despues.txt
#
# «000» significa que no hubo respuesta por esa vía (por ejemplo, un sitio sin HTTPS).
set -euo pipefail

# «sudo nginx -T» muestra la configuración que nginx está usando.
configuracion="$(sudo nginx -T 2> /dev/null)" || {
  echo "nginx -T ha fallado: ejecuta «sudo nginx -t» para ver el motivo." >&2
  exit 1
}

# Los dominios de todos los «server_name» (sin comodines ni expresiones). Se quitan los
# comentarios y se separa por instrucciones, estén en una línea o repartidas en varias.
nombres="$(printf '%s\n' "$configuracion" | sed 's/#.*//' | tr '\r\n\t' '   ' | tr ';{}' '\n\n\n' |
  awk '$1 == "server_name" {
    for (i = 2; i <= NF; i++) if ($i ~ /^[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/) print $i
  }' | sort -u)"

for nombre in $nombres; do
  http="$(curl -s -o /dev/null -m 10 -w '%{http_code}' --resolve "$nombre:80:127.0.0.1" "http://$nombre/" || true)"
  https="$(curl -sk -o /dev/null -m 10 -w '%{http_code}' --resolve "$nombre:443:127.0.0.1" "https://$nombre/" || true)"
  echo "$nombre http=$http https=$https"
done
