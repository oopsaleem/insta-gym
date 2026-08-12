<?php
declare(strict_types=1);

/**
 * CORS handling for the JSON API. The React dev server runs on a different
 * origin/port, so we echo back a configurable FRONTEND_ORIGIN (not '*',
 * since credentials are involved) and allow the headers/methods the SPA needs.
 */
$frontendOrigin = app_env('FRONTEND_ORIGIN', 'http://localhost:5173');

$requestOrigin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($requestOrigin !== '' && $requestOrigin === $frontendOrigin) {
    header('Access-Control-Allow-Origin: ' . $frontendOrigin);
} else {
    header('Access-Control-Allow-Origin: ' . $frontendOrigin);
}

header('Access-Control-Allow-Credentials: true');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, X-CSRF-Token, X-App-Locale');
header('Vary: Origin');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}
