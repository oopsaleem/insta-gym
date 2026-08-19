<?php
declare(strict_types=1);

require_once __DIR__ . '/../../config/bootstrap.php';
require_method('POST');
require_auth();
require_csrf();

$uid  = current_user()['id'];
$body = json_body();
$pid  = (int) ($body['program_id'] ?? 0);
$dayId = isset($body['program_day_id']) && $body['program_day_id'] !== '' ? (int) $body['program_day_id'] : null;
if (!$pid) {
    json_error('workout.missing_program_id', 400);
}

$db = getDB();

// Guard against a second concurrent active session.
$activeStmt = $db->prepare('SELECT id FROM workout_sessions WHERE user_id = ? AND finished_at IS NULL LIMIT 1');
$activeStmt->execute([$uid]);
$activeSession = $activeStmt->fetchColumn();
if ($activeSession) {
    json_error('workout.active_session_exists', 409, ['session_id' => (int) $activeSession]);
}

// Verify accessibility: a professional (gallery) program, or one owned by this user.
$prog = $db->prepare('SELECT id FROM programs WHERE id = ? AND (is_professional = 1 OR user_id = ?)');
$prog->execute([$pid, $uid]);
$program = $prog->fetch();
if (!$program) {
    json_error('programs.not_found', 404);
}

$dayStmt = $db->prepare('SELECT id FROM program_days WHERE program_id = ? ORDER BY day_index');
$dayStmt->execute([$pid]);
$days = $dayStmt->fetchAll();
if (!$days) {
    json_error('workout.program_has_no_days', 422);
}

if ($dayId) {
    $day = null;
    foreach ($days as $d) {
        if ((int) $d['id'] === $dayId) {
            $day = $d;
            break;
        }
    }
    if (!$day) {
        json_error('workout.day_not_found', 404);
    }
} elseif (count($days) === 1) {
    $day = $days[0];
} else {
    json_error('workout.day_required', 422);
}

$peStmt = $db->prepare(
    'SELECT pe.id, pe.exercise_id, pe.sort_order, pe.rest_sec, e.logging_mode
     FROM program_exercises pe
     JOIN exercises e ON e.id = pe.exercise_id
     WHERE pe.program_day_id = ?
     ORDER BY pe.sort_order'
);
$peStmt->execute([$day['id']]);
$peList = $peStmt->fetchAll();

$setSpecStmt = $db->prepare(
    'SELECT set_index, repeat_count, target_value, target_weight_kg
     FROM program_exercise_sets WHERE program_exercise_id = ? ORDER BY set_index'
);

ensure_user_settings($db, $uid);
$setStmt = $db->prepare('SELECT * FROM user_settings WHERE user_id = ?');
$setStmt->execute([$uid]);
$settings = $setStmt->fetch() ?: ['autofill_exercises' => 1];

$db->beginTransaction();
try {
    // title is left NULL rather than baked in here: it's derived fresh from
    // programs/program_days (current locale) every time the session is read
    // (see workout/session.php, workout/result.php, dashboard/summary.php) —
    // a frozen string would keep showing whatever language was active when
    // the workout was started, even after switching the app's language.
    $db->prepare(
        'INSERT INTO workout_sessions (user_id, program_id, program_day_id, title, session_date, started_at)
         VALUES (?, ?, ?, NULL, CURDATE(), NOW())'
    )->execute([$uid, $pid, $day['id']]);
    $sid = (int) $db->lastInsertId();

    // Scoped to this same program: autofilling from, say, a soccer warm-up's
    // Plank into an unrelated HIIT program's Plank replaced that program's
    // own prescribed set count and targets with whatever was last logged
    // anywhere this exercise appeared, which reads as random/wrong rather
    // than "did more/less than last time."
    $lastSessStmt = $db->prepare(
        'SELECT wsess.id FROM workout_sessions wsess
         JOIN workout_sets ws2 ON ws2.session_id = wsess.id
         WHERE ws2.exercise_id = ? AND wsess.user_id = ? AND wsess.program_id = ?
           AND wsess.finished_at IS NOT NULL AND ws2.is_logged = 1
         ORDER BY wsess.session_date DESC, wsess.id DESC
         LIMIT 1'
    );
    $prevSetStmt = $db->prepare(
        'SELECT set_number, is_warmup, weight_kg, reps, duration_sec, rest_time_sec
         FROM workout_sets
         WHERE session_id = ? AND exercise_id = ? AND is_logged = 1
         ORDER BY is_warmup DESC, set_number ASC'
    );
    $insSet = $db->prepare(
        'INSERT INTO workout_sets
         (session_id, program_exercise_id, exercise_id, set_number, is_warmup, is_logged,
          weight_kg, reps, duration_sec, rest_time_sec)
         VALUES (?,?,?,?,?,0,?,?,?,?)'
    );

    foreach ($peList as $pe) {
        $prevSets = [];
        if (!empty($settings['autofill_exercises'])) {
            $lastSessStmt->execute([$pe['exercise_id'], $uid, $pid]);
            $lastSessId = $lastSessStmt->fetchColumn();
            if ($lastSessId) {
                $prevSetStmt->execute([$lastSessId, $pe['exercise_id']]);
                $prevSets = $prevSetStmt->fetchAll();
            }
        }

        if ($prevSets) {
            foreach ($prevSets as $ps) {
                $insSet->execute([
                    $sid, $pe['id'], $pe['exercise_id'],
                    $ps['set_number'], $ps['is_warmup'],
                    $ps['weight_kg'], $ps['reps'], $ps['duration_sec'],
                    $ps['rest_time_sec'] ?? $pe['rest_sec'],
                ]);
            }
            continue;
        }

        $setSpecStmt->execute([$pe['id']]);
        $specs = $setSpecStmt->fetchAll();
        if (!$specs) {
            // No template sets defined (ad-hoc custom exercise) — seed a single blank set.
            $insSet->execute([$sid, $pe['id'], $pe['exercise_id'], 1, 0, null, null, null, $pe['rest_sec']]);
            continue;
        }

        $setNumber = 1;
        foreach ($specs as $spec) {
            $repeat = max(1, (int) $spec['repeat_count']);
            for ($i = 0; $i < $repeat; $i++) {
                $reps     = $pe['logging_mode'] === 'reps' ? $spec['target_value'] : null;
                $duration = $pe['logging_mode'] === 'duration' ? $spec['target_value'] : null;
                $insSet->execute([
                    $sid, $pe['id'], $pe['exercise_id'],
                    $setNumber++, 0,
                    $spec['target_weight_kg'], $reps, $duration,
                    $pe['rest_sec'],
                ]);
            }
        }
    }

    $db->commit();
    json_response(['session_id' => $sid], 201);
} catch (Exception $e) {
    $db->rollBack();
    error_log('start-session.php: ' . $e->getMessage());
    json_error('workout.start_failed', 500);
}
