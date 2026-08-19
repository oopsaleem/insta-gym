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
// title is only ever a stored override (see workout/start-session.php) — the
// display title is otherwise derived fresh from the program/day names every
// read, so it follows the request's current locale instead of freezing
// whatever language was active when the session was started.
$progNameCol = localized('p', 'name');
$dayNameCol = localized('pd', 'name');
$stmt = $db->prepare(
    "SELECT s.id, s.title, s.session_date, s.started_at, s.finished_at, s.notes, s.program_id, s.program_day_id,
            {$progNameCol} AS program_name, {$dayNameCol} AS day_name
     FROM workout_sessions s
     LEFT JOIN programs p ON p.id = s.program_id
     LEFT JOIN program_days pd ON pd.id = s.program_day_id
     WHERE s.id = ? AND s.user_id = ?"
);
$stmt->execute([$id, $uid]);
$session = $stmt->fetch();
if (!$session) {
    json_error('workout.session_not_found', 404);
}

$derivedTitle = $session['day_name'] ? "{$session['program_name']} — {$session['day_name']}" : $session['program_name'];
$session['title'] = $session['title'] ?: $derivedTitle;
unset($session['program_name'], $session['day_name']);

$exNameCol = localized('e', 'name');
// Exercise groups are ordered by the routine's own exercise order
// (program_exercises.sort_order, i.e. RnD "idx" — see sql/01-schema.sql), not
// alphabetically. Ad-hoc exercises added mid-session via add-exercise.php
// have no program_exercise_id, so they sort after every routine exercise
// (COALESCE sentinel) in the order they were added (ex_group_seq, the first
// workout_sets.id inserted for that exercise).
$setsStmt = $db->prepare(
    "SELECT ws.id, ws.exercise_id, ws.set_number, ws.is_warmup, ws.is_logged,
            ws.weight_kg, ws.reps, ws.duration_sec, ws.rpe, ws.one_rm, ws.volume, ws.rest_time_sec, ws.notes,
            {$exNameCol} AS exercise_name, e.exercise_type, e.logging_mode, e.two_sides, m.name AS muscle_name,
            COALESCE(pe.sort_order, 32767) AS ex_sort_order,
            MIN(ws.id) OVER (PARTITION BY ws.exercise_id) AS ex_group_seq
     FROM workout_sets ws
     JOIN exercises e ON e.id = ws.exercise_id
     JOIN muscles m ON m.id = e.muscle_id
     LEFT JOIN program_exercises pe ON pe.id = ws.program_exercise_id
     WHERE ws.session_id = ?
     ORDER BY ex_sort_order ASC, ex_group_seq ASC, ws.is_warmup DESC, ws.set_number ASC"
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
            'exercise_type' => (int) $set['exercise_type'],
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
