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
    'SELECT id, title, session_date, started_at, finished_at, notes
     FROM workout_sessions WHERE id = ? AND user_id = ?'
);
$stmt->execute([$id, $uid]);
$session = $stmt->fetch();
if (!$session) {
    json_error('workout.session_not_found', 404);
}
if (!$session['finished_at']) {
    json_error('workout.session_not_finished_yet', 409);
}

$exNameCol = localized('e', 'name');
$setsStmt = $db->prepare(
    "SELECT ws.id, ws.exercise_id, ws.set_number, ws.is_warmup, ws.is_logged,
            ws.weight_kg, ws.reps, ws.duration_sec, ws.rpe, ws.one_rm, ws.volume,
            {$exNameCol} AS exercise_name, e.logging_mode, m.name AS muscle_name
     FROM workout_sets ws
     JOIN exercises e ON e.id = ws.exercise_id
     JOIN muscles m ON m.id = e.muscle_id
     WHERE ws.session_id = ? AND ws.is_logged = 1
     ORDER BY e.name, ws.is_warmup DESC, ws.set_number ASC"
);
$setsStmt->execute([$id]);
$sets = $setsStmt->fetchAll();

$prStmt = $db->prepare('SELECT * FROM personal_records WHERE user_id = ? AND exercise_id = ?');
$prCache = [];

$totalVolume = 0.0;
$exercises = [];
foreach ($sets as $set) {
    $totalVolume += (float) ($set['volume'] ?? 0);

    $exId = $set['exercise_id'];
    if (!isset($prCache[$exId])) {
        $prStmt->execute([$uid, $exId]);
        $prCache[$exId] = $prStmt->fetch() ?: null;
    }
    $pr = $prCache[$exId];

    $hitPrs = [];
    if ($pr) {
        $weight   = $set['weight_kg'] !== null ? (float) $set['weight_kg'] : null;
        $reps     = $set['reps'] !== null ? (int) $set['reps'] : null;
        $oneRm    = $set['one_rm'] !== null ? (float) $set['one_rm'] : null;
        $vol      = $set['volume'] !== null ? (float) $set['volume'] : null;
        $duration = $set['duration_sec'] !== null ? (int) $set['duration_sec'] : null;

        if ($weight !== null && $pr['best_weight_kg'] !== null && abs($weight - (float) $pr['best_weight_kg']) < 0.001) {
            $hitPrs[] = 'weight';
        }
        if ($reps !== null && $pr['best_reps'] !== null && $reps === (int) $pr['best_reps']) {
            $hitPrs[] = 'reps';
        }
        if ($oneRm !== null && $pr['best_one_rm'] !== null && abs($oneRm - (float) $pr['best_one_rm']) < 0.001) {
            $hitPrs[] = '1rm';
        }
        if ($vol !== null && $pr['best_volume'] !== null && abs($vol - (float) $pr['best_volume']) < 0.001) {
            $hitPrs[] = 'volume';
        }
        if ($duration !== null && $pr['best_duration_sec'] !== null && $duration === (int) $pr['best_duration_sec']) {
            $hitPrs[] = 'duration';
        }
    }

    if (!isset($exercises[$exId])) {
        $exercises[$exId] = [
            'exercise_id'   => $exId,
            'exercise_name' => $set['exercise_name'],
            'logging_mode'  => $set['logging_mode'],
            'muscle_name'   => $set['muscle_name'],
            'sets'          => [],
        ];
    }
    $exercises[$exId]['sets'][] = [
        'id'           => $set['id'],
        'set_number'   => $set['set_number'],
        'is_warmup'    => (bool) $set['is_warmup'],
        'weight_kg'    => $set['weight_kg'] !== null ? (float) $set['weight_kg'] : null,
        'reps'         => $set['reps'] !== null ? (int) $set['reps'] : null,
        'duration_sec' => $set['duration_sec'] !== null ? (int) $set['duration_sec'] : null,
        'rpe'          => $set['rpe'] !== null ? (float) $set['rpe'] : null,
        'one_rm'       => $set['one_rm'] !== null ? (float) $set['one_rm'] : null,
        'volume'       => $set['volume'] !== null ? (float) $set['volume'] : null,
        'prs'          => $hitPrs,
    ];
}

$durationSec = null;
if ($session['started_at'] && $session['finished_at']) {
    $durationSec = strtotime($session['finished_at']) - strtotime($session['started_at']);
}

json_response([
    'session' => [
        'id'           => (int) $session['id'],
        'title'        => $session['title'],
        'session_date' => $session['session_date'],
        'started_at'   => $session['started_at'],
        'finished_at'  => $session['finished_at'],
        'notes'        => $session['notes'],
        'duration_sec' => $durationSec,
        'total_volume' => round($totalVolume, 2),
        'set_count'    => count($sets),
        'exercises'    => array_values($exercises),
    ],
]);
