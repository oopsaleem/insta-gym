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
    json_error('Username must be between 3 and 60 characters', 422, ['field' => 'username']);
}
if (!preg_match('/^[a-zA-Z0-9_.\-]+$/', $username)) {
    json_error('Username may only contain letters, numbers, underscores, dots and hyphens', 422, ['field' => 'username']);
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    json_error('Please enter a valid email address', 422, ['field' => 'email']);
}
if (strlen($password) < 8) {
    json_error('Password must be at least 8 characters', 422, ['field' => 'password']);
}
if ($password !== $password2) {
    json_error('Passwords do not match', 422, ['field' => 'password_confirmation']);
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
            json_error('That username is already taken', 409, ['field' => 'username']);
        }
        if (str_contains($msg, 'email')) {
            json_error('That email is already registered', 409, ['field' => 'email']);
        }
        json_error('Account already exists', 409);
    }
    error_log('register.php: ' . $e->getMessage());
    $extra = filter_var(app_env('APP_DEBUG', 'false'), FILTER_VALIDATE_BOOLEAN)
        ? ['detail' => $e->getMessage()]
        : [];
    json_error('Something went wrong, please try again', 500, $extra);
}
