<?php
declare(strict_types=1);

require_once __DIR__ . '/../../config/bootstrap.php';
require_method('GET');
require_auth();

$uid = current_user()['id'];
$db  = getDB();

$st = $db->prepare('SELECT COUNT(*) FROM programs WHERE user_id = ? AND is_professional = 0');
$st->execute([$uid]);
$programCount = (int) $st->fetchColumn();

$st = $db->prepare('SELECT COUNT(*) FROM workout_sessions WHERE user_id = ? AND finished_at IS NOT NULL');
$st->execute([$uid]);
$workoutCount = (int) $st->fetchColumn();

$st = $db->prepare('SELECT COUNT(*) FROM personal_records WHERE user_id = ?');
$st->execute([$uid]);
$prCount = (int) $st->fetchColumn();

$st = $db->prepare(
    "SELECT COALESCE(SUM(ws.volume),0) FROM workout_sessions s
     JOIN workout_sets ws ON ws.session_id = s.id AND ws.is_logged = 1
     WHERE s.user_id = ? AND s.finished_at IS NOT NULL
       AND s.finished_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)"
);
$st->execute([$uid]);
$weekVolume = (float) $st->fetchColumn();

$st = $db->prepare(
    "SELECT COALESCE(SUM(ws.volume),0) FROM workout_sessions s
     JOIN workout_sets ws ON ws.session_id = s.id AND ws.is_logged = 1
     WHERE s.user_id = ? AND s.finished_at IS NOT NULL
       AND s.finished_at >= DATE_SUB(NOW(), INTERVAL 14 DAY)
       AND s.finished_at < DATE_SUB(NOW(), INTERVAL 7 DAY)"
);
$st->execute([$uid]);
$lastWeekVolume = (float) $st->fetchColumn();

$progNameCol = localized('p', 'name');
$st = $db->prepare(
    "SELECT s.id, s.title, s.session_date, s.started_at, s.finished_at,
            {$progNameCol} AS program_name,
            COUNT(ws.id) AS set_count,
            COALESCE(SUM(ws.volume),0) AS total_volume
     FROM workout_sessions s
     LEFT JOIN programs p ON p.id = s.program_id
     LEFT JOIN workout_sets ws ON ws.session_id = s.id AND ws.is_logged = 1
     WHERE s.user_id = ? AND s.finished_at IS NOT NULL
     GROUP BY s.id
     ORDER BY s.finished_at DESC
     LIMIT 5"
);
$st->execute([$uid]);
$recentWorkouts = array_map(function ($row) {
    $duration = null;
    if ($row['started_at'] && $row['finished_at']) {
        $duration = strtotime($row['finished_at']) - strtotime($row['started_at']);
    }
    return [
        'id'           => (int) $row['id'],
        'title'        => $row['title'] ?: $row['program_name'],
        'session_date' => $row['session_date'],
        'set_count'    => (int) $row['set_count'],
        'total_volume' => round((float) $row['total_volume'], 2),
        'duration_sec' => $duration,
    ];
}, $st->fetchAll());

$st = $db->prepare(
    "SELECT s.id, s.title, s.started_at, {$progNameCol} AS program_name,
            COUNT(ws.id) AS sets_completed
     FROM workout_sessions s
     LEFT JOIN programs p ON p.id = s.program_id
     LEFT JOIN workout_sets ws ON ws.session_id = s.id AND ws.is_logged = 1
     WHERE s.user_id = ? AND s.finished_at IS NULL
     GROUP BY s.id
     LIMIT 1"
);
$st->execute([$uid]);
$active = $st->fetch();
$activeSession = $active ? [
    'id'             => (int) $active['id'],
    'title'          => $active['title'] ?: $active['program_name'],
    'started_at'     => $active['started_at'],
    'sets_completed' => (int) $active['sets_completed'],
] : null;

$st = $db->prepare(
    "SELECT p.id, {$progNameCol} AS name,
            (SELECT COUNT(*) FROM program_exercises pe
             JOIN program_days pd ON pd.id = pe.program_day_id
             WHERE pd.program_id = p.id) AS exercise_count
     FROM programs p
     WHERE p.user_id = ? AND p.is_professional = 0
     ORDER BY p.updated_at DESC
     LIMIT 4"
);
$st->execute([$uid]);
$myPrograms = array_map(fn($r) => [
    'id'             => (int) $r['id'],
    'name'           => $r['name'],
    'exercise_count' => (int) $r['exercise_count'],
], $st->fetchAll());

json_response([
    'programCount'    => $programCount,
    'workoutCount'    => $workoutCount,
    'prCount'         => $prCount,
    'weekVolume'      => round($weekVolume, 2),
    'lastWeekVolume'  => round($lastWeekVolume, 2),
    'recentWorkouts'  => $recentWorkouts,
    'activeSession'   => $activeSession,
    'myPrograms'      => $myPrograms,
]);
