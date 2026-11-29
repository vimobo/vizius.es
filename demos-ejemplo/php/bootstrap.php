<?php
// Ejemplo local: cabeceras para poder incrustarse, sesión y protección CSRF.
declare(strict_types=1);

// Solo estas webs pueden incrustar la demo o consultar su estado.
const PORTFOLIO_ORIGINS = ['http://localhost:5173', 'http://localhost:4173'];

// Cuenta de prueba pública, sin datos reales.
const TEST_USER = 'demo';
const TEST_PASSWORD = 'demo';

header('Content-Security-Policy: frame-ancestors ' . implode(' ', PORTFOLIO_ORIGINS));
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');

session_name('ejemplo_php');
session_set_cookie_params([
    'httponly' => true,
    // `Lax` basta si la demo y la web comparten dominio principal.
    'samesite' => 'Lax',
    'secure' => !empty($_SERVER['HTTPS']),
]);
session_start();

$_SESSION['token'] ??= bin2hex(random_bytes(16));

function e(string $text): string
{
    return htmlspecialchars($text, ENT_QUOTES, 'UTF-8');
}
