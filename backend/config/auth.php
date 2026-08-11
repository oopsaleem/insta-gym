<?php
declare(strict_types=1);

/**
 * Session helpers for the JSON API. Default cookie mode is cross-origin
 * (SameSite=None; Secure) for the React dev server on a different
 * port/origin via credentials: 'include'. When frontend and backend are
 * served from the same origin (e.g. a shared-hosting deploy where the API
 * lives under /api on the same domain as the built SPA), set
 * SESSION_COOKIE_SAMESITE=Lax — SameSite=None requires Secure, and Lax
 * needs no cross-site cookie exception at all. Browsers silently drop
 * SameSite=None cookies that aren't also Secure, so that combination is
 * never allowed here.
 */
if (session_status() === PHP_SESSION_NONE) {
    $secure   = filter_var(getenv('SESSION_COOKIE_SECURE') ?: 'false', FILTER_VALIDATE_BOOLEAN);
    $sameSite = getenv('SESSION_COOKIE_SAMESITE') ?: 'None';
    if ($sameSite === 'None') {
        $secure = true;
    }

    session_set_cookie_params([
        'lifetime' => 0,
        'path'     => '/',
        'secure'   => $secure,
        'httponly' => true,
        'samesite' => $sameSite,
    ]);
    session_start();
}

function login_user(array $user): void
{
    session_regenerate_id(true);
    $_SESSION['user_id']  = $user['id'];
    $_SESSION['username'] = $user['username'];
    $_SESSION['email']    = $user['email'];
}

function logout_user(): void
{
    $_SESSION = [];
    $p = session_get_cookie_params();
    setcookie(session_name(), '', time() - 42000, $p['path'], $p['domain'], $p['secure'], $p['httponly']);
    session_destroy();
}

function is_logged_in(): bool
{
    return !empty($_SESSION['user_id']);
}

function require_auth(): void
{
    if (!is_logged_in()) {
        json_error('Unauthorized', 401);
    }
}

function current_user(): ?array
{
    if (!is_logged_in()) {
        return null;
    }
    return [
        'id'       => (int) $_SESSION['user_id'],
        'username' => $_SESSION['username'] ?? null,
        'email'    => $_SESSION['email'] ?? null,
    ];
}

function csrf_token(): string
{
    if (empty($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf_token'];
}

function verify_csrf(?string $token): bool
{
    return !empty($_SESSION['csrf_token'])
        && !empty($token)
        && hash_equals($_SESSION['csrf_token'], $token);
}

/** Read the CSRF token from the X-CSRF-Token header (JSON API, not a form field). */
function csrf_from_header(): ?string
{
    foreach (['HTTP_X_CSRF_TOKEN', 'HTTP_X_CSRF_Token'] as $key) {
        if (!empty($_SERVER[$key])) {
            return $_SERVER[$key];
        }
    }
    // Some SAPIs normalize differently; fall back to a case-insensitive scan.
    foreach ($_SERVER as $key => $value) {
        if (stripos($key, 'HTTP_X_CSRF') === 0) {
            return $value;
        }
    }
    return null;
}

function require_csrf(): void
{
    if (!verify_csrf(csrf_from_header())) {
        json_error('Invalid or missing CSRF token', 403);
    }
}
