<?php
// Opcional. Copia este archivo como download.config.php en el servidor para cambiar los límites
// de las descargas. Lo que no pongas conserva el valor por defecto de download.php.
return [
    // Carpeta con los MP3 y catalogo.json. Tiene que quedar FUERA de la carpeta pública.
    // 'folder' => '/home/usuario/descargas',
    // Carpeta para los contadores; solo PHP necesita escribir en ella.
    // 'limits_folder' => '/home/usuario/limites-descargas',
    // 'secret' => 'una frase larga y aleatoria',
    'per_hour' => 30,
    'per_day' => 80,
    'daily_total' => 600,
    'per_visitor_at_once' => 2,
    'at_once' => 8,
    'max_seconds' => 900,
    // 'allowed_hosts' => ['www.vizius-x.es'],
];
