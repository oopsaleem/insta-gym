<?php
declare(strict_types=1);

require_once __DIR__ . '/../../config/bootstrap.php';
require_method('GET');
require_auth();

$db = getDB();
$stmt = $db->query(
    'SELECT e.id, e.name, e.body_part, e.weight_type, e.category_id, c.name AS category_name
     FROM exercises e
     JOIN categories c ON c.id = e.category_id
     ORDER BY e.name'
);

json_response(['exercises' => $stmt->fetchAll()]);
