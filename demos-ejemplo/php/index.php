<?php
declare(strict_types=1);
require __DIR__ . '/bootstrap.php';

$error = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!hash_equals($_SESSION['token'], (string) ($_POST['token'] ?? ''))) {
        http_response_code(403);
        exit('Formulario caducado. Recarga la página.');
    }

    switch ($_POST['action'] ?? '') {
        case 'login':
            $userOk = hash_equals(TEST_USER, (string) ($_POST['user'] ?? ''));
            $passwordOk = hash_equals(TEST_PASSWORD, (string) ($_POST['password'] ?? ''));
            if ($userOk && $passwordOk) {
                session_regenerate_id(true);
                $_SESSION['user'] = TEST_USER;
                $_SESSION['notes'] = ['Esta nota vive en tu sesión.'];
            } else {
                $_SESSION['error'] = 'Usuario o contraseña incorrectos.';
            }
            break;

        case 'add':
            $note = trim((string) ($_POST['note'] ?? ''));
            if (isset($_SESSION['user']) && $note !== '' && count($_SESSION['notes']) < 20) {
                preg_match('/^.{0,120}/us', $note, $cut);
                $_SESSION['notes'][] = $cut[0] ?? '';
            }
            break;

        case 'delete':
            if (isset($_SESSION['user'])) {
                unset($_SESSION['notes'][(int) ($_POST['index'] ?? -1)]);
            }
            break;

        case 'logout':
            $_SESSION = [];
            session_regenerate_id(true);
            break;
    }

    // Redirigir evita reenviar el formulario al recargar.
    header('Location: ./', true, 303);
    exit;
}

$error = $_SESSION['error'] ?? '';
unset($_SESSION['error']);
$token = e($_SESSION['token']);
?>
<!doctype html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Ejemplo PHP</title>
    <style>
        body { margin: 0; font-family: system-ui, sans-serif; color: #eef2f8; background: #05070f; }
        main { max-width: 420px; margin: 0 auto; padding: 28px 16px; }
        input, button { min-height: 42px; padding: 0 12px; font: inherit; }
        input { width: 100%; box-sizing: border-box; margin-bottom: 12px; color: #fff; background: #11172c; border: 1px solid #2c3a68; }
        button { color: #fff; background: #1d66f2; border: 0; cursor: pointer; }
        ul { padding: 0; list-style: none; }
        li { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 8px 0; border-bottom: 1px solid #1c2646; }
        .error { color: #ffb4b4; }
    </style>
</head>
<body>
<main>
    <h1>Ejemplo PHP</h1>
<?php if (!isset($_SESSION['user'])): ?>
    <p>Inicia sesión con la cuenta de prueba.</p>
    <?php if ($error): ?><p class="error" role="alert"><?= e($error) ?></p><?php endif; ?>
    <form method="post">
        <input type="hidden" name="token" value="<?= $token ?>">
        <input type="hidden" name="action" value="login">
        <label>Usuario <input name="user" autocomplete="off" required></label>
        <label>Contraseña <input name="password" type="password" autocomplete="off" required></label>
        <button>Entrar</button>
    </form>
<?php else: ?>
    <p id="welcome">Sesión iniciada como <b><?= e($_SESSION['user']) ?></b>.</p>
    <ul>
    <?php foreach ($_SESSION['notes'] as $index => $note): ?>
        <li>
            <span><?= e($note) ?></span>
            <form method="post">
                <input type="hidden" name="token" value="<?= $token ?>">
                <input type="hidden" name="action" value="delete">
                <input type="hidden" name="index" value="<?= (int) $index ?>">
                <button aria-label="Borrar nota">✕</button>
            </form>
        </li>
    <?php endforeach; ?>
    </ul>
    <form method="post">
        <input type="hidden" name="token" value="<?= $token ?>">
        <input type="hidden" name="action" value="add">
        <label>Nueva nota <input name="note" maxlength="120" required></label>
        <button>Añadir</button>
    </form>
    <form method="post">
        <input type="hidden" name="token" value="<?= $token ?>">
        <input type="hidden" name="action" value="logout">
        <p><button>Cerrar sesión</button></p>
    </form>
<?php endif; ?>
</main>
</body>
</html>
