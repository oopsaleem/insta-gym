<?php
declare(strict_types=1);

require_once __DIR__ . '/../../config/bootstrap.php';
require_method('GET');

if (!is_logged_in()) {
    json_response(['user' => null, 'csrf_token' => csrf_token()]);
}

json_response([
    'user'       => current_user(),
    'csrf_token' => csrf_token(),
]);
