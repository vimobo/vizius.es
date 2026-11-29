<?php
// Contacto profesional (sección Programación): valida y manda un correo. No guarda los datos.
declare(strict_types=1);

require __DIR__ . '/_formulario.php';

const REASONS = [
    'job' => 'Oferta de empleo o prácticas',
    'project' => 'Proyecto web',
    'collaboration' => 'Colaboración',
    'other' => 'Otra consulta',
];

$data = submission();
$form = [
    'name' => line($data, 'name'),
    'email' => line($data, 'email'),
    'company' => line($data, 'company'),
    'reason' => line($data, 'reason'),
    'message' => text($data, 'message'),
];

$errors = [];
if (!between($form['name'], 2, 80)) $errors['name'] = 'length';
if (!valid_email($form['email'])) $errors['email'] = 'email';
if (!between($form['company'], 0, 120)) $errors['company'] = 'length';
if (!isset(REASONS[$form['reason']])) $errors['reason'] = 'choice';
if (!between($form['message'], 10, 2000)) $errors['message'] = 'length';
if (($data['privacy'] ?? false) !== true) $errors['privacy'] = 'privacy';

if ($errors) {
    reply(422, ['ok' => false, 'errors' => $errors]);
}

$body = implode("\n", [
    'Nombre: ' . $form['name'],
    'Email: ' . $form['email'],
    'Empresa: ' . ($form['company'] ?: '-'),
    'Motivo: ' . REASONS[$form['reason']],
    '',
    $form['message'],
]);

$settings = settings();
deliver(
    'contacto',
    $settings['contact_to'] ?: $settings['to'],
    'Contacto profesional: ' . REASONS[$form['reason']],
    $body,
    ['form' => 'contact'] + $form,
);
