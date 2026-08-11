<?php
declare(strict_types=1);

require_once __DIR__ . '/../../config/bootstrap.php';
require_method('POST');
require_auth();
require_csrf();

$uid  = current_user()['id'];
$body = json_body();
$pid  = (int) ($body['program_id'] ?? 0);
if (!$pid) {
    json_error('Missing program_id', 400);
}

$db = getDB();

// Guard against a second concurrent active session.
$activeStmt = $db->prepare('SELECT id FROM workout_sessions WHERE user_id = ? AND finished_at IS NULL LIMIT 1');
$activeStmt->execute([$uid]);
$activeSession = $activeStmt->fetchColumn();
if ($activeSession) {
    json_error('You already have an active workout session', 409, ['session_id' => (int) $activeSession]);
}

// Verify ownership.
$prog = $db->prepare('SELECT id, name FROM programs WHERE id = ? AND user_id = ?');
$prog->execute([$pid, $uid]);
$program = $prog->fetch();
if (!$program) {
    json_error('Program not found', 404);
}

$peStmt = $db->prepare(
    'SELECT pe.id, pe.exercise_id, pe.sort_order, pe.target_sets,
            pe.target_reps, pe.target_weight_kg, pe.rest_time_sec
     FROM program_exercises pe
     WHERE pe.program_id = ?
     ORDER BY pe.sort_order'
);
$peStmt->execute([$pid]);
$peList = $peStmt->fetchAll();

ensure_user_settings($db, $uid);
$setStmt = $db->prepare('SELECT * FROM user_settings WHERE user_id = ?');
$setStmt->execute([$uid]);
$settings = $setStmt->fetch() ?: ['autofill_exercises' => 1];

$db->beginTransaction();
try {
    $db->prepare(
        'INSERT INTO workout_sessions (user_id, program_id, title, session_date, started_at)
         VALUES (?, ?, ?, CURDATE(), NOW())'
    )->execute([$uid, $pid, $program['name']]);
    $sid = (int) $db->lastInsertId();

    $lastSessStmt = $db->prepare(
        'SELECT wsess.id FROM workout_sessions wsess
         JOIN workout_sets ws2 ON ws2.session_id = wsess.id
         WHERE ws2.exercise_id = ? AND wsess.user_id = ? AND wsess.finished_at IS NOT NULL
           AND ws2.is_logged = 1
         ORDER BY wsess.session_date DESC, wsess.id DESC
         LIMIT 1'
    );
    $prevSetStmt = $db->prepare(
        'SELECT set_number, is_warmup, weight_kg, reps, rest_time_sec
         FROM workout_sets
         WHERE session_id = ? AND exercise_id = ? AND is_logged = 1
         ORDER BY is_warmup DESC, set_number ASC'
    );
    $insSet = $db->prepare(
        'INSERT INTO workout_sets
         (session_id, program_exercise_id, exercise_id, set_number, is_warmup, is_logged,
          weight_kg, reps, rest_time_sec)
         VALUES (?,?,?,?,?,0,?,?,?)'
    );

    foreach ($peList as $pe) {
        $prevSets = [];
        if (!empty($settings['autofill_exercises'])) {
            $lastSessStmt->execute([$pe['exercise_id'], $uid]);
            $lastSessId = $lastSessStmt->fetchColumn();
            if ($lastSessId) {
                $prevSetStmt->execute([$lastSessId, $pe['exercise_id']]);
                $prevSets = $prevSetStmt->fetchAll();
            }
        }

        $numSets = max(1, (int) $pe['target_sets']);

        if ($prevSets) {
            foreach ($prevSets as $ps) {
                $insSet->execute([
                    $sid, $pe['id'], $pe['exercise_id'],
                    $ps['set_number'], $ps['is_warmup'],
                    $ps['weight_kg'], $ps['reps'],
                    $ps['rest_time_sec'] ?? $pe['rest_time_sec'],
                ]);
            }
        } else {
            for ($i = 1; $i <= $numSets; $i++) {
                $insSet->execute([
                    $sid, $pe['id'], $pe['exercise_id'],
                    $i, 0,
                    $pe['target_weight_kg'], $pe['target_reps'],
                    $pe['rest_time_sec'],
                ]);
            }
        }
    }

    $db->commit();
    json_response(['session_id' => $sid], 201);
} catch (Exception $e) {
    $db->rollBack();
    error_log('start-session.php: ' . $e->getMessage());
    json_error('Could not start session', 500);
}
