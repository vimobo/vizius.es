<?php
// Descargas de canciones. Los archivos viven fuera de la carpeta pública y solo salen por aquí,
// con límites que protegen el ancho de banda y los procesos del servidor.
//   GET  /api/download.php?track=<slug>   entrega el MP3 y cuenta como descarga
//   HEAD /api/download.php?track=<slug>   dice si se podría descargar, sin contar
declare(strict_types=1);

// Un aviso de PHP nunca debe colarse en la respuesta ni revelar rutas.
ini_set('display_errors', '0');
header_remove('X-Powered-By');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');
header('X-Robots-Tag: noindex');
header('Cache-Control: private, no-store');

function refuse(int $status, string $reason, array $headers = []): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    foreach ($headers as $name => $value) header("$name: $value");
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'HEAD') echo json_encode(['ok' => false, 'error' => $reason]);
    exit;
}

// La configuración solo puede elegirla quien administra el servidor.
$file = getenv('DOWNLOAD_CONFIG') ?: __DIR__ . '/download.config.php';
$config = (is_file($file) ? require $file : []) + [
    'folder' => dirname(__DIR__, 2) . '/descargas', // junto a la carpeta pública, no dentro
    'limits_folder' => sys_get_temp_dir() . '/vizius-descargas',
    'secret' => '',                 // si está vacío se genera uno y se guarda con los contadores
    'per_hour' => 30,               // descargas por visitante en una hora
    'per_day' => 80,                // y en un día
    'daily_total' => 600,           // entre todos: unos 8 GB al día como mucho
    'per_visitor_at_once' => 2,     // simultáneas por visitante
    'at_once' => 8,                 // simultáneas en total: el resto del servidor sigue libre
    'max_seconds' => 900,           // una descarga no puede ocupar un proceso más tiempo
    'allowed_hosts' => [],          // otros dominios propios desde los que se permite
];
if (getenv('DOWNLOAD_DIR')) $config['folder'] = getenv('DOWNLOAD_DIR');
if (getenv('DOWNLOAD_LIMITS_DIR')) $config['limits_folder'] = getenv('DOWNLOAD_LIMITS_DIR');

$method = $_SERVER['REQUEST_METHOD'] ?? '';
if ($method !== 'GET' && $method !== 'HEAD') refuse(405, 'method', ['Allow' => 'GET, HEAD']);

// Otras webs no pueden enlazar ni incrustar las descargas.
if (($_SERVER['HTTP_SEC_FETCH_SITE'] ?? '') === 'cross-site') refuse(403, 'origin');
$referer = $_SERVER['HTTP_REFERER'] ?? '';
if ($referer !== '') {
    $port = parse_url($referer, PHP_URL_PORT);
    $source = strtolower((string) parse_url($referer, PHP_URL_HOST) . ($port ? ":$port" : ''));
    $own = array_map('strtolower', [$_SERVER['HTTP_HOST'] ?? '', ...$config['allowed_hosts']]);
    if (!in_array($source, $own, true)) refuse(403, 'origin');
}

// Solo se entrega lo que figura en el catálogo: el visitante nunca elige una ruta.
$slug = $_GET['track'] ?? null;
if (!is_string($slug) || !preg_match('/^[a-z0-9-]{1,64}$/D', $slug)) refuse(400, 'track');
$folder = realpath($config['folder']);
if ($folder === false) refuse(503, 'unavailable');
$catalog = json_decode((string) @file_get_contents("$folder/catalogo.json"), true);
$entry = is_array($catalog) ? ($catalog[$slug] ?? null) : null;
if (!is_array($entry) || !is_string($entry['file'] ?? null) || !is_string($entry['name'] ?? null)) {
    refuse(404, 'missing');
}
$path = realpath($folder . '/' . basename($entry['file']));
if ($path === false || !str_starts_with($path, $folder . DIRECTORY_SEPARATOR) || !is_file($path)) {
    refuse(404, 'missing');
}
$size = filesize($path);

// Reanudar una descarga pide un solo tramo; varios tramos a la vez no se atienden.
$start = 0;
$end = $size - 1;
$range = $_SERVER['HTTP_RANGE'] ?? '';
if ($range !== '') {
    $unsatisfiable = ['Content-Range' => "bytes */$size"];
    if (!preg_match('/^bytes=(\d{0,15})-(\d{0,15})$/D', $range, $m) || $m[1] . $m[2] === '') {
        refuse(416, 'range', $unsatisfiable);
    }
    if ($m[1] === '') {
        $start = max(0, $size - (int) $m[2]);
    } else {
        $start = (int) $m[1];
        if ($m[2] !== '') $end = min($end, (int) $m[2]);
    }
    if ($start > $end || $start >= $size) refuse(416, 'range', $unsatisfiable);
}

// ───── Límites. Ante cualquier fallo del almacén no se entrega nada.
$state = $config['limits_folder'];
if (!is_dir($state) && !@mkdir($state, 0700, true) && !is_dir($state)) refuse(503, 'unavailable');
$lock = @fopen("$state/lock", 'c');
if (!$lock || !flock($lock, LOCK_EX)) refuse(503, 'unavailable');

$secret = $config['secret'];
if ($secret === '') {
    $secret = (string) @file_get_contents("$state/secret");
    if ($secret === '') {
        $secret = bin2hex(random_bytes(32));
        if (@file_put_contents("$state/secret", $secret) === false) refuse(503, 'unavailable');
    }
}

// Se guarda un resumen de la IP, no la IP. En IPv6 cuenta el bloque entero (/64),
// porque un mismo equipo puede cambiar de dirección dentro de él.
$address = $_SERVER['REMOTE_ADDR'] ?? '';
$packed = @inet_pton($address);
if ($packed !== false && strlen($packed) === 16) {
    $mapped = str_repeat("\0", 10) . "\xff\xff"; // una IPv4 escrita como IPv6
    $packed = str_starts_with($packed, $mapped) ? substr($packed, 12) : substr($packed, 0, 8);
}
$visitor = substr(hash_hmac('sha256', $packed === false ? $address : $packed, $secret), 0, 32);

$now = time();
$history = json_decode((string) @file_get_contents("$state/v-$visitor"), true);
$day = array_values(array_filter(is_array($history) ? $history : [], static fn ($t) => $t > $now - 86400));
$hour = array_values(array_filter($day, static fn ($t) => $t > $now - 3600));
if (count($hour) >= $config['per_hour']) {
    refuse(429, 'limit', ['Retry-After' => max(1, $hour[0] + 3600 - $now)]);
}
if (count($day) >= $config['per_day']) {
    refuse(429, 'limit', ['Retry-After' => max(1, $day[0] + 86400 - $now)]);
}
$today = "$state/total-" . gmdate('Y-m-d', $now);
$total = (int) @file_get_contents($today);
if ($total >= $config['daily_total']) {
    refuse(503, 'busy', ['Retry-After' => 86400 - $now % 86400]);
}

/** Ocupa uno de los huecos libres hasta que termine la petición; `null` si no queda ninguno. */
function slot(string $prefix, int $count)
{
    for ($i = 0; $i < $count; $i++) {
        $handle = @fopen("$prefix-$i", 'c');
        if (!$handle) refuse(503, 'unavailable');
        if (flock($handle, LOCK_EX | LOCK_NB)) return $handle;
        fclose($handle);
    }
    return null;
}
$mine = slot("$state/slot-$visitor", $config['per_visitor_at_once']);
if (!$mine) refuse(429, 'busy', ['Retry-After' => 30]);
$shared = slot("$state/slot", $config['at_once']);
if (!$shared) refuse(503, 'busy', ['Retry-After' => 30]);

if ($method === 'GET') {
    $day[] = $now;
    if (
        @file_put_contents("$state/v-$visitor", json_encode($day)) === false
        || @file_put_contents($today, (string) ($total + 1)) === false
    ) {
        refuse(503, 'unavailable');
    }
    // Una vez al día se borran los archivos viejos. Un hueco solo si nadie lo está usando.
    if ((int) @filemtime("$state/limpieza") < $now - 86400) {
        @touch("$state/limpieza");
        $stale = static fn (string $f): bool => (int) @filemtime($f) < $now - 2 * 86400;
        foreach (array_merge(glob("$state/v-*") ?: [], glob("$state/total-*") ?: []) as $old) {
            if ($stale($old)) @unlink($old);
        }
        foreach (glob("$state/slot-*-*") ?: [] as $old) {
            if (!$stale($old) || !($probe = @fopen($old, 'c'))) continue;
            $free = flock($probe, LOCK_EX | LOCK_NB);
            fclose($probe);
            if ($free) @unlink($old);
        }
    }
}
flock($lock, LOCK_UN);
fclose($lock);

// ───── Entrega.
$name = preg_replace('/[\x00-\x1F\x7F]+/', ' ', $entry['name']);
$plain = preg_replace('/[^A-Za-z0-9 ._()-]+/', '_', $name);
if ($range !== '') {
    http_response_code(206);
    header("Content-Range: bytes $start-$end/$size");
}
header('Content-Type: audio/mpeg');
header("Content-Disposition: attachment; filename=\"$plain\"; filename*=UTF-8''" . rawurlencode($name));
header('Content-Length: ' . ($end - $start + 1));
header('Accept-Ranges: bytes');
header('Cross-Origin-Resource-Policy: same-origin');
header("Content-Security-Policy: default-src 'none'");
if ($method === 'HEAD') exit;

$handle = fopen($path, 'rb');
if (!$handle || fseek($handle, $start) !== 0) {
    http_response_code(500);
    exit;
}
ini_set('zlib.output_compression', '0');
while (ob_get_level() > 0) ob_end_clean();
set_time_limit($config['max_seconds']);
$left = $end - $start + 1;
// A trozos, sin cargar el archivo en memoria; se para si el visitante se va o tarda demasiado.
while ($left > 0 && !connection_aborted() && time() - $now < $config['max_seconds']) {
    $chunk = fread($handle, min(65536, $left));
    if ($chunk === false || $chunk === '') break;
    echo $chunk;
    flush();
    $left -= strlen($chunk);
}
fclose($handle);
