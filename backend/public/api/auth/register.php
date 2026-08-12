<?php
declare(strict_types=1);

require_once __DIR__ . '/../../config/bootstrap.php';
require_method('POST');

$body = json_body();

$username  = trim((string) ($body['username'] ?? ''));
$email     = trim((string) ($body['email'] ?? ''));
$password  = (string) ($body['password'] ?? '');
$password2 = (string) ($body['password_confirmation'] ?? $body['password2'] ?? '');

if (strlen($username) < 3 || strlen($username) > 60) {
    json_error('auth.username_length', 422, ['field' => 'username']);
}
if (!preg_match('/^[a-zA-Z0-9_.\-]+$/', $username)) {
    json_error('auth.username_chars', 422, ['field' => 'username']);
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    json_error('auth.email_invalid', 422, ['field' => 'email']);
}
if (strlen($password) < 8) {
    json_error('auth.password_length', 422, ['field' => 'password']);
}
if ($password !== $password2) {
    json_error('auth.passwords_mismatch', 422, ['field' => 'password_confirmation']);
}

try {
    $db = getDB();
    $hash = password_hash($password, PASSWORD_BCRYPT, ['cost' => 12]);
    $stmt = $db->prepare('INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)');
    $stmt->execute([$username, $email, $hash]);
    $userId = (int) $db->lastInsertId();

    ensure_user_settings($db, $userId);

    login_user(['id' => $userId, 'username' => $username, 'email' => $email]);

    json_response([
        'user'       => current_user(),
        'csrf_token' => csrf_token(),
    ], 201);
} catch (PDOException $e) {
    if ($e->getCode() === '23000') {
        $msg = $e->getMessage();
        if (str_contains($msg, 'username')) {
            json_error('auth.username_taken', 409, ['field' => 'username']);
        }
        if (str_contains($msg, 'email')) {
            json_error('auth.email_taken', 409, ['field' => 'email']);
        }
        json_error('auth.account_exists', 409);
    }
    error_log('register.php: ' . $e->getMessage());
    $extra = filter_var(app_env('APP_DEBUG', 'false'), FILTER_VALIDATE_BOOLEAN)
        ? ['detail' => $e->getMessage()]
        : [];
    json_error('common.server_error', 500, $extra);
}
