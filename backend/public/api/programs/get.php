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
$progNameCol = localized('p', 'name');
$progDescCol = localized('p', 'description');
$collNameCol = localized('c', 'name');
$stmt = $db->prepare(
    "SELECT p.id, {$progNameCol} AS name, {$progDescCol} AS description, p.experience, p.avg_duration_min, p.times_per_week,
            p.color, p.is_professional, p.collection_id, {$collNameCol} AS collection_name,
            p.name AS name_en, p.name_ar, p.description AS description_en, p.description_ar,
            p.created_at, p.updated_at,
            EXISTS(SELECT 1 FROM user_saved_programs usp WHERE usp.program_id = p.id AND usp.user_id = ?) AS is_saved
     FROM programs p
     LEFT JOIN program_collections c ON c.id = p.collection_id
     WHERE p.id = ? AND (p.is_professional = 1 OR p.user_id = ?)"
);
$stmt->execute([$uid, $id, $uid]);
$program = $stmt->fetch();
if (!$program) {
    json_error('programs.not_found', 404);
}

$dayNameCol = localized('program_days', 'name');
$dayStmt = $db->prepare("SELECT id, day_index, {$dayNameCol} AS name, note, days_of_week FROM program_days WHERE program_id = ? ORDER BY day_index");
$dayStmt->execute([$id]);
$days = $dayStmt->fetchAll();

$exNameCol = localized('e', 'name');
$peStmt = $db->prepare(
    "SELECT pe.id, pe.exercise_id, pe.sort_order, pe.rest_sec, pe.notes,
            {$exNameCol} AS exercise_name, e.exercise_type, e.logging_mode, e.muscle_id, m.name AS muscle_name,
            (SELECT ei.filename FROM exercise_images ei
             WHERE ei.exercise_id = e.id ORDER BY ei.sort_order LIMIT 1) AS thumbnail
     FROM program_exercises pe
     JOIN exercises e ON e.id = pe.exercise_id
     JOIN muscles m ON m.id = e.muscle_id
     WHERE pe.program_day_id = ?
     ORDER BY pe.sort_order"
);
$setStmt = $db->prepare(
    'SELECT set_index, repeat_count, target_value, target_weight_kg
     FROM program_exercise_sets WHERE program_exercise_id = ? ORDER BY set_index'
);

foreach ($days as &$day) {
    $peStmt->execute([$day['id']]);
    $exercises = $peStmt->fetchAll();
    foreach ($exercises as &$ex) {
        $setStmt->execute([$ex['id']]);
        $ex['sets'] = $setStmt->fetchAll();
    }
    unset($ex);
    $day['exercises'] = $exercises;
}
unset($day);

$program['days'] = $days;

json_response(['program' => $program]);
