<?php
declare(strict_types=1);

/**
 * Common bootstrap required by every api/*.php endpoint file:
 *   require CORS handling, DB connection helper, and session/auth helpers,
 *   then set the JSON content type and provide small response helpers.
 */

// Shared hosting (e.g. InfinityFree) has no env-var dashboard, so real
// credentials live in this gitignored file instead — see
// DEPLOY-INFINITYFREE.md. Local/Docker dev sets real env vars directly and
// never needs this file.
//
// InfinityFree's PHP sandboxes putenv()/getenv() — a putenv() call and a
// getenv() read of the same key in the same request can still disagree, so
// env.local.php uses define() constants instead. app_env() checks a
// constant first (production) and falls back to getenv() (Docker, which
// sets real process-level env vars via docker-compose.yml, unaffected by
// the putenv() sandboxing).
function app_env(string $name, ?string $default = null): ?string
{
    if (defined($name)) {
        return constant($name);
    }
    $value = getenv($name);
    return $value !== false ? $value : $default;
}

if (file_exists(__DIR__ . '/env.local.php')) {
    require_once __DIR__ . '/env.local.php';
}

require_once __DIR__ . '/i18n.php';
require_once __DIR__ . '/database.php';
require_once __DIR__ . '/cors.php';
require_once __DIR__ . '/auth.php';

header('Content-Type: application/json; charset=utf-8');

function json_response(array $data, int $status = 200): void
{
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

/**
 * $messageKey is a translation key (see config/locales/*.php), translated
 * for the current request's locale. $params fill {{placeholders}} in the
 * message; $extra is merged into the response body as-is (e.g. ['field' => ...]).
 */
function json_error(string $messageKey, int $status = 400, array $extra = [], array $params = []): void
{
    http_response_code($status);
    echo json_encode(array_merge(['error' => t($messageKey, $params)], $extra), JSON_UNESCAPED_UNICODE);
    exit;
}

function json_body(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || $raw === '') {
        return [];
    }
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

function require_method(string $method): void
{
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== $method) {
        json_error('common.method_not_allowed', 405);
    }
}

/** Ensure a user_settings row exists for the given user, with defaults. */
function ensure_user_settings(PDO $db, int $userId): void
{
    $stmt = $db->prepare('SELECT 1 FROM user_settings WHERE user_id = ?');
    $stmt->execute([$userId]);
    if (!$stmt->fetchColumn()) {
        $db->prepare('INSERT INTO user_settings (user_id) VALUES (?)')->execute([$userId]);
    }
}
