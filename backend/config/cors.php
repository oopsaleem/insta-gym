<?php
declare(strict_types=1);

/**
 * CORS handling for the JSON API. The React dev server runs on a different
 * origin/port, so we echo back the matching FRONTEND_ORIGIN (not '*', since
 * credentials are involved) and allow the headers/methods the SPA needs.
 *
 * FRONTEND_ORIGIN accepts a comma-separated allowlist, since the frontend
 * may run either in Docker (localhost:5180) or locally via `npm run dev`
 * against this same backend (localhost:5173).
 */
$allowedOrigins = array_filter(array_map(
    'trim',
    explode(',', app_env('FRONTEND_ORIGIN', 'http://localhost:5173'))
));

$requestOrigin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (in_array($requestOrigin, $allowedOrigins, true)) {
    header('Access-Control-Allow-Origin: ' . $requestOrigin);
}

header('Access-Control-Allow-Credentials: true');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, X-CSRF-Token, X-App-Locale');
header('Vary: Origin');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}
