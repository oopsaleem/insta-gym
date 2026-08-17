<?php
declare(strict_types=1);

require_once __DIR__ . '/../../config/bootstrap.php';
require_method('GET');
require_auth();

$db = getDB();
$stmt = $db->query('SELECT id, name, slug, hidden FROM muscles ORDER BY sort_order');

json_response(['muscles' => $stmt->fetchAll()]);
