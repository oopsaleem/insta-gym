<?php
declare(strict_types=1);

require_once __DIR__ . '/../../config/bootstrap.php';
require_method('GET');
require_auth();

$db = getDB();
$stmt = $db->query('SELECT id, name FROM equipment ORDER BY name');

json_response(['equipment' => $stmt->fetchAll()]);
