<?php
// Formulario de bookings como DJ: valida y manda un correo. No guarda los datos.
declare(strict_types=1);

require __DIR__ . '/_formulario.php';

const TYPES = ['club' => 'Club', 'festival' => 'Festival', 'rave' => 'Rave', 'private' => 'Fiesta privada', 'other' => 'Otro'];

$data = submission();
$form = [
    'name' => line($data, 'name'),
    'email' => line($data, 'email'),
    'date' => line($data, 'date'),
    'city' => line($data, 'city'),
    'venue' => line($data, 'venue'),
    'type' => line($data, 'type'),
    'budget' => line($data, 'budget'),
    'message' => text($data, 'message'),
];

$errors = [];
if (!between($form['name'], 2, 80)) $errors['name'] = 'length';
if (!valid_email($form['email'])) $errors['email'] = 'email';
$date = DateTimeImmutable::createFromFormat('!Y-m-d', $form['date']);
if (!$date || $date->format('Y-m-d') !== $form['date'] || $date < new DateTimeImmutable('yesterday')) $errors['date'] = 'date';
if (!between($form['city'], 2, 80)) $errors['city'] = 'length';
if (!between($form['venue'], 0, 120)) $errors['venue'] = 'length';
if (!isset(TYPES[$form['type']])) $errors['type'] = 'choice';
if (!between($form['budget'], 0, 60)) $errors['budget'] = 'length';
if (!between($form['message'], 10, 2000)) $errors['message'] = 'length';
if (($data['privacy'] ?? false) !== true) $errors['privacy'] = 'privacy';

if ($errors) {
    reply(422, ['ok' => false, 'errors' => $errors]);
}

$body = implode("\n", [
    'Nombre: ' . $form['name'],
    'Email: ' . $form['email'],
    'Fecha: ' . $form['date'],
    'Ciudad: ' . $form['city'],
    'Sala: ' . ($form['venue'] ?: '-'),
    'Tipo: ' . TYPES[$form['type']],
    'Presupuesto: ' . ($form['budget'] ?: '-'),
    '',
    $form['message'],
]);

deliver('booking', settings()['to'], 'Booking VIZIUS_X: ' . $form['city'] . ' ' . $form['date'], $body, $form);
