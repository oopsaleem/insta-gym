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
$stmt = $db->prepare(
    'SELECT s.id, s.title, s.session_date, s.started_at, s.finished_at, s.notes, s.program_id, s.program_day_id
     FROM workout_sessions s WHERE s.id = ? AND s.user_id = ?'
);
$stmt->execute([$id, $uid]);
$session = $stmt->fetch();
if (!$session) {
    json_error('workout.session_not_found', 404);
}

$exNameCol = localized('e', 'name');
$setsStmt = $db->prepare(
    "SELECT ws.id, ws.exercise_id, ws.set_number, ws.is_warmup, ws.is_logged,
            ws.weight_kg, ws.reps, ws.duration_sec, ws.rpe, ws.one_rm, ws.volume, ws.rest_time_sec, ws.notes,
            {$exNameCol} AS exercise_name, e.logging_mode, e.two_sides, m.name AS muscle_name
     FROM workout_sets ws
     JOIN exercises e ON e.id = ws.exercise_id
     JOIN muscles m ON m.id = e.muscle_id
     WHERE ws.session_id = ?
     ORDER BY e.name, ws.is_warmup DESC, ws.set_number ASC"
);
$setsStmt->execute([$id]);
$sets = $setsStmt->fetchAll();

// Group sets by exercise, preserving first-seen order.
$exercises = [];
foreach ($sets as $set) {
    $exId = $set['exercise_id'];
    if (!isset($exercises[$exId])) {
        $exercises[$exId] = [
            'exercise_id'   => $exId,
            'exercise_name' => $set['exercise_name'],
            'logging_mode'  => $set['logging_mode'],
            'two_sides'     => (bool) $set['two_sides'],
            'muscle_name'   => $set['muscle_name'],
            'sets'          => [],
        ];
    }
    $exercises[$exId]['sets'][] = [
        'id'            => $set['id'],
        'set_number'    => $set['set_number'],
        'is_warmup'     => (bool) $set['is_warmup'],
        'is_logged'     => (bool) $set['is_logged'],
        'weight_kg'     => $set['weight_kg'] !== null ? (float) $set['weight_kg'] : null,
        'reps'          => $set['reps'] !== null ? (int) $set['reps'] : null,
        'duration_sec'  => $set['duration_sec'] !== null ? (int) $set['duration_sec'] : null,
        'rpe'           => $set['rpe'] !== null ? (float) $set['rpe'] : null,
        'one_rm'        => $set['one_rm'] !== null ? (float) $set['one_rm'] : null,
        'volume'        => $set['volume'] !== null ? (float) $set['volume'] : null,
        'rest_time_sec' => $set['rest_time_sec'] !== null ? (int) $set['rest_time_sec'] : null,
        'notes'         => $set['notes'],
    ];
}

$session['exercises'] = array_values($exercises);

json_response(['session' => $session]);
