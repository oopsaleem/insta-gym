<?php
declare(strict_types=1);

require_once __DIR__ . '/../../config/bootstrap.php';
require_method('GET');
require_auth();

$uid = current_user()['id'];
$id  = (int) ($_GET['id'] ?? 0);
if (!$id) {
    json_error('common.missing_id', 400);
}

$db = getDB();
$stmt = $db->prepare('SELECT id, name, description, created_at, updated_at FROM programs WHERE id = ? AND user_id = ?');
$stmt->execute([$id, $uid]);
$program = $stmt->fetch();
if (!$program) {
    json_error('programs.not_found', 404);
}

$exStmt = $db->prepare(
    'SELECT pe.id, pe.exercise_id, pe.sort_order, pe.target_sets, pe.target_reps,
            pe.target_weight_kg, pe.rest_time_sec, pe.notes,
            e.name AS exercise_name, e.body_part, e.weight_type
     FROM program_exercises pe
     JOIN exercises e ON e.id = pe.exercise_id
     WHERE pe.program_id = ?
     ORDER BY pe.sort_order'
);
$exStmt->execute([$id]);
$program['exercises'] = $exStmt->fetchAll();

json_response(['program' => $program]);
