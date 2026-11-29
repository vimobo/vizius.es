<?php
// Copia este archivo como booking.config.php en el servidor y rellénalo.
// booking.config.php no se guarda en el repositorio.
return [
    'to' => '',         // correo donde quieres recibir las peticiones de booking
    'contact_to' => '', // correo del contacto profesional; vacío usa el de arriba
    'from' => '',       // remitente de tu dominio, p. ej. web@vizius-x.es
    // Envío con Google Apps Script (server/CORREO.md). Si se rellenan, se usa en lugar de mail().
    'script_url' => '',    // https://script.google.com/macros/s/…/exec
    'script_secret' => '', // la misma frase que guardes en el script
];
