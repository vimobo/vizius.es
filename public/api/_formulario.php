<?php
// Lo común a los formularios (bookings y contacto): comprobar el envío, limitarlo y mandarlo.
declare(strict_types=1);

// Solo se incluye desde los formularios: pedido directamente no hay nada.
if (realpath(__FILE__) === realpath($_SERVER['SCRIPT_FILENAME'] ?? '')) {
    http_response_code(404);
    exit;
}

// Un aviso de PHP nunca debe colarse en la respuesta.
ini_set('display_errors', '0');
header_remove('X-Powered-By');

const MAX_BODY = 10000;
const MAX_PER_HOUR = 5;

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function reply(int $status, array $data): never
{
    http_response_code($status);
    echo json_encode($data);
    exit;
}

/** Los datos enviados, solo si son un POST en JSON de la propia web. */
function submission(): array
{
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
        header('Allow: POST');
        reply(405, ['ok' => false, 'error' => 'method']);
    }
    if (($_SERVER['HTTP_SEC_FETCH_SITE'] ?? '') === 'cross-site') {
        reply(403, ['ok' => false, 'error' => 'origin']);
    }
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    if ($origin !== '') {
        $port = parse_url($origin, PHP_URL_PORT);
        $source = parse_url($origin, PHP_URL_HOST) . ($port ? ":$port" : '');
        if ($source !== ($_SERVER['HTTP_HOST'] ?? '')) {
            reply(403, ['ok' => false, 'error' => 'origin']);
        }
    }
    if (!str_starts_with($_SERVER['CONTENT_TYPE'] ?? '', 'application/json')) {
        reply(415, ['ok' => false, 'error' => 'type']);
    }
    $raw = file_get_contents('php://input', false, null, 0, MAX_BODY + 1);
    if ($raw === false || strlen($raw) > MAX_BODY) {
        reply(413, ['ok' => false, 'error' => 'size']);
    }
    $data = json_decode($raw, true, 8);
    if (!is_array($data)) {
        reply(400, ['ok' => false, 'error' => 'json']);
    }
    // Campo trampa: si viene relleno es un robot. Se le responde como si todo fuera bien.
    if (!empty($data['website'])) {
        reply(200, ['ok' => true]);
    }
    return $data;
}

function text(array $data, string $key): string
{
    $value = $data[$key] ?? '';
    return is_string($value) ? trim($value) : '';
}

// Los campos de una línea no admiten saltos: evita inyectar cabeceras de correo.
function line(array $data, string $key): string
{
    return preg_replace('/[\x00-\x1F\x7F]+/u', ' ', text($data, $key)) ?? '';
}

// Cuenta caracteres UTF-8 sin depender de extensiones. Si no es UTF-8 válido, no pasa.
function length(string $value): int
{
    $count = preg_match_all('/./us', $value);
    return $count === false ? PHP_INT_MAX : $count;
}

function between(string $value, int $min, int $max): bool
{
    $length = length($value);
    return $length >= $min && $length <= $max;
}

function valid_email(string $value): bool
{
    return between($value, 5, 120) && filter_var($value, FILTER_VALIDATE_EMAIL) !== false;
}

/** Configuración: booking.config.php en el servidor o variables de entorno. */
function settings(): array
{
    // La configuración solo puede elegirla quien administra el servidor.
    $file = getenv('BOOKING_CONFIG') ?: __DIR__ . '/booking.config.php';
    $config = is_file($file) ? require $file : [];
    return [
        'to' => getenv('BOOKING_TO') ?: ($config['to'] ?? ''),
        'contact_to' => getenv('CONTACT_TO') ?: ($config['contact_to'] ?? ''),
        'from' => getenv('BOOKING_FROM') ?: ($config['from'] ?? ''),
        'log' => getenv('BOOKING_LOG') ?: '', // solo en desarrollo: escribe en vez de enviar
        // Envío por Google Apps Script. Desde el archivo solo se admite una dirección segura.
        'script_url' => getenv('SCRIPT_URL')
            ?: (str_starts_with((string) ($config['script_url'] ?? ''), 'https://') ? $config['script_url'] : ''),
        'script_secret' => getenv('SCRIPT_SECRET') ?: (string) ($config['script_secret'] ?? ''),
    ];
}

/** Una petición web sin seguir redirecciones; `null` si no hay respuesta. */
function ask_url(string $url, array $request): ?array
{
    $options = $request + ['follow_location' => 0, 'ignore_errors' => true, 'timeout' => 10];
    $stream = @fopen($url, 'rb', false, stream_context_create(['http' => $options]));
    if (!$stream) return null;
    $headers = stream_get_meta_data($stream)['wrapper_data'] ?? [];
    $body = (string) stream_get_contents($stream, 10000);
    fclose($stream);
    preg_match('#^HTTP/\S+\s+(\d{3})#', $headers[0] ?? '', $status);
    $location = '';
    foreach ($headers as $header) {
        if (stripos($header, 'Location:') === 0) $location = trim(substr($header, 9));
    }
    return ['status' => (int) ($status[1] ?? 0), 'location' => $location, 'body' => $body];
}

/** Envía a través de tu Google Apps Script (server/google-script.gs). */
function send_by_script(string $url, array $message): bool
{
    $answer = ask_url($url, [
        'method' => 'POST',
        'header' => 'Content-Type: application/json',
        'content' => json_encode($message),
    ]);
    // Google ejecuta el script y redirige a donde deja su respuesta.
    $scheme = parse_url($url, PHP_URL_SCHEME) . '://';
    if ($answer && in_array($answer['status'], [301, 302, 303], true) && str_starts_with($answer['location'], $scheme)) {
        $answer = ask_url($answer['location'], ['method' => 'GET']);
    }
    $result = $answer ? json_decode($answer['body'], true) : null;
    return is_array($result) && ($result['ok'] ?? false) === true;
}

/** Una vez al día borra las huellas de IP de hace más de un día. */
function forget_old(string $folder): void
{
    $mark = "$folder/limpieza";
    if ((int) @filemtime($mark) >= time() - 86400 || !@touch($mark)) return;
    foreach (glob("$folder/*-*") ?: [] as $file) {
        if (preg_match('/^(booking|contacto)-[0-9a-f]{64}$/D', basename($file)) && filemtime($file) < time() - 86400) {
            @unlink($file);
        }
    }
}

/**
 * Valida el destino, aplica el límite por visitante y envía.
 * Se guarda un resumen de la IP, no la IP. Si no se puede contar, no se envía.
 */
function deliver(string $form, string $to, string $subject, string $body, array $record): never
{
    $settings = settings();
    $script = $settings['script_url'] !== '';
    $ready = $script ? $settings['script_secret'] !== '' : $to && $settings['from'];
    if ($settings['log'] === '' && !$ready) {
        reply(503, ['ok' => false, 'error' => 'not_configured']);
    }

    $folder = getenv('BOOKING_RATE_DIR');
    if (!$folder) {
        $folder = sys_get_temp_dir() . '/vizius-formularios';
        if (!is_dir($folder)) @mkdir($folder, 0700, true);
    }
    forget_old($folder);
    $counter = "$folder/$form-" . hash('sha256', 'vizius' . ($_SERVER['REMOTE_ADDR'] ?? ''));
    $handle = @fopen($counter, 'c+');
    if (!$handle || !flock($handle, LOCK_EX)) {
        reply(503, ['ok' => false, 'error' => 'unavailable']);
    }
    $recent = array_filter(
        array_map('intval', explode(',', (string) stream_get_contents($handle))),
        static fn (int $time): bool => $time > time() - 3600
    );
    if (count($recent) >= MAX_PER_HOUR) {
        reply(429, ['ok' => false, 'error' => 'rate']);
    }
    $recent[] = time();
    ftruncate($handle, 0);
    rewind($handle);
    fwrite($handle, implode(',', $recent));
    flock($handle, LOCK_UN);
    fclose($handle);

    if ($settings['log'] !== '') {
        $sent = file_put_contents($settings['log'], json_encode($record) . "\n", FILE_APPEND | LOCK_EX) !== false;
    } elseif ($script) {
        $sent = send_by_script($settings['script_url'], [
            'secret' => $settings['script_secret'],
            'subject' => $subject,
            'body' => $body,
            'replyTo' => $record['email'],
        ]);
    } else {
        $sent = mail($to, '=?UTF-8?B?' . base64_encode($subject) . '?=', $body, [
            'From' => $settings['from'],
            'Reply-To' => $record['email'],
            'Content-Type' => 'text/plain; charset=UTF-8',
        ]);
    }
    reply($sent ? 200 : 500, $sent ? ['ok' => true] : ['ok' => false, 'error' => 'mail']);
}
