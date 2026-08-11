<?php
declare(strict_types=1);

require_once __DIR__ . '/../../config/bootstrap.php';
require_method('GET');
require_auth();

$uid = current_user()['id'];
$db  = getDB();

$stmt = $db->prepare(
    'SELECT p.id, p.name, p.description, p.created_at, p.updated_at,
            COUNT(pe.id) AS exercise_count
     FROM programs p
     LEFT JOIN program_exercises pe ON pe.program_id = p.id
     WHERE p.user_id = ?
     GROUP BY p.id
     ORDER BY p.updated_at DESC'
);
$stmt->execute([$uid]);

json_response(['programs' => $stmt->fetchAll()]);
