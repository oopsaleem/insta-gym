<?php
declare(strict_types=1);

require_once __DIR__ . '/../../config/bootstrap.php';
require_method('GET');
require_auth();

$uid = current_user()['id'];
$db  = getDB();

$stmt = $db->prepare(
    'SELECT p.id, p.name, p.description, p.created_at, p.updated_at,
            (SELECT COUNT(*) FROM program_days pd WHERE pd.program_id = p.id) AS day_count,
            (SELECT COUNT(*) FROM program_exercises pe
             JOIN program_days pd2 ON pd2.id = pe.program_day_id
             WHERE pd2.program_id = p.id) AS exercise_count
     FROM programs p
     WHERE p.user_id = ? AND p.is_professional = 0
     ORDER BY p.updated_at DESC'
);
$stmt->execute([$uid]);

json_response(['programs' => $stmt->fetchAll()]);
