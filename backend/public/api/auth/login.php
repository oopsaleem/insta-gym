<?php
declare(strict_types=1);

require_once __DIR__ . '/../../config/bootstrap.php';
require_method('POST');

$body = json_body();
$identifier = trim((string) ($body['identifier'] ?? ''));
$password   = (string) ($body['password'] ?? '');

if ($identifier === '' || $password === '') {
    json_error('Please enter your username/email and password', 422);
}

$db = getDB();
$stmt = $db->prepare('SELECT id, username, email, password_hash FROM users WHERE username = ? OR email = ? LIMIT 1');
$stmt->execute([$identifier, $identifier]);
$user = $stmt->fetch();

if (!$user || !password_verify($password, $user['password_hash'])) {
    json_error('Invalid username/email or password', 401);
}

ensure_user_settings($db, (int) $user['id']);
login_user($user);

json_response([
    'user'       => current_user(),
    'csrf_token' => csrf_token(),
]);
