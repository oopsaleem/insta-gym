<?php
declare(strict_types=1);

/**
 * This is not a router - every endpoint under api/ is its own self-contained
 * PHP file (require bootstrap, check method, check auth, validate, respond).
 * This file only serves as a friendly landing page / 404 for the docroot.
 */

header('Content-Type: application/json; charset=utf-8');
http_response_code(200);
echo json_encode([
    'name'    => 'InstaGym API',
    'status'  => 'ok',
    'note'    => 'Each endpoint is a standalone file under /api, e.g. /api/auth/login.php',
]);
