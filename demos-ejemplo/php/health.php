<?php
// La web consulta este archivo para saber si la demo está activa (necesita CORS).
declare(strict_types=1);
require __DIR__ . '/bootstrap.php';

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (in_array($origin, PORTFOLIO_ORIGINS, true)) {
    header('Access-Control-Allow-Origin: ' . $origin);
    header('Vary: Origin');
}
header('Content-Type: application/json');
echo json_encode(['ok' => true]);
