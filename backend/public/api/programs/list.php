<?php
declare(strict_types=1);

require_once __DIR__ . '/../../config/bootstrap.php';
require_method('GET');
require_auth();

$uid = current_user()['id'];
$db  = getDB();

$progNameCol = localized('p', 'name');
$progDescCol = localized('p', 'description');
$stmt = $db->prepare(
    "SELECT p.id, {$progNameCol} AS name, {$progDescCol} AS description, p.is_professional, p.created_at, p.updated_at,
            usp.saved_at,
            (SELECT COUNT(*) FROM program_days pd WHERE pd.program_id = p.id) AS day_count,
            (SELECT COUNT(*) FROM program_exercises pe
             JOIN program_days pd2 ON pd2.id = pe.program_day_id
             WHERE pd2.program_id = p.id) AS exercise_count
     FROM programs p
     LEFT JOIN user_saved_programs usp ON usp.program_id = p.id AND usp.user_id = ?
     WHERE (p.user_id = ? AND p.is_professional = 0) OR usp.user_id = ?
     ORDER BY COALESCE(usp.saved_at, p.updated_at) DESC"
);
$stmt->execute([$uid, $uid, $uid]);

json_response(['programs' => $stmt->fetchAll()]);
