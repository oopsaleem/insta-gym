<?php
declare(strict_types=1);

require_once __DIR__ . '/../../config/bootstrap.php';
require_method('GET');
require_auth();

$id = (int) ($_GET['id'] ?? 0);
if (!$id) {
    json_error('common.missing_id', 400);
}

$db = getDB();

$nameCol = localized('e', 'name');
$instrCol = localized('e', 'instructions');
$stmt = $db->prepare(
    "SELECT e.id, {$nameCol} AS name, e.slug, e.muscle_id, m.name AS muscle_name,
            e.exercise_type, e.logging_mode, e.experience, e.gym_required,
            e.two_sides, e.is_stretch, {$instrCol} AS instructions
     FROM exercises e
     JOIN muscles m ON m.id = e.muscle_id
     WHERE e.id = ?"
);
$stmt->execute([$id]);
$exercise = $stmt->fetch();
if (!$exercise) {
    json_error('exercises.not_found', 404);
}

$imgStmt = $db->prepare('SELECT filename FROM exercise_images WHERE exercise_id = ? ORDER BY sort_order');
$imgStmt->execute([$id]);
$exercise['images'] = array_column($imgStmt->fetchAll(), 'filename');

$eqStmt = $db->prepare(
    'SELECT eq.id, eq.name FROM exercise_equipment xe
     JOIN equipment eq ON eq.id = xe.equipment_id
     WHERE xe.exercise_id = ? ORDER BY eq.name'
);
$eqStmt->execute([$id]);
$exercise['equipment'] = $eqStmt->fetchAll();

$altNameCol = localized('e2', 'name');
$altStmt = $db->prepare(
    "SELECT a.alternative_exercise_id AS id, {$altNameCol} AS name, e2.logging_mode,
            (SELECT ei.filename FROM exercise_images ei
             WHERE ei.exercise_id = e2.id ORDER BY ei.sort_order LIMIT 1) AS thumbnail,
            a.score
     FROM exercise_alternatives a
     JOIN exercises e2 ON e2.id = a.alternative_exercise_id
     WHERE a.exercise_id = ?
     ORDER BY a.score DESC, e2.name
     LIMIT 12"
);
$altStmt->execute([$id]);
$exercise['alternatives'] = $altStmt->fetchAll();

json_response(['exercise' => $exercise]);
