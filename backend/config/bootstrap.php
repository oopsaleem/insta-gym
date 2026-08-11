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
if (file_exists(__DIR__ . '/env.local.php')) {
    require_once __DIR__ . '/env.local.php';
}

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

function json_error(string $message, int $status = 400, array $extra = []): void
{
    http_response_code($status);
    echo json_encode(array_merge(['error' => $message], $extra), JSON_UNESCAPED_UNICODE);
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
        json_error('Method not allowed', 405);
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
