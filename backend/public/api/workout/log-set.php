<?php
declare(strict_types=1);

require_once __DIR__ . '/../../config/bootstrap.php';
require_method('POST');
require_auth();
require_csrf();

$uid  = current_user()['id'];
$body = json_body();

$setId     = (int) ($body['set_id'] ?? 0);
$weight    = isset($body['weight'])       && $body['weight']       !== '' && $body['weight']       !== null ? (float) $body['weight']       : null;
$reps      = isset($body['reps'])         && $body['reps']         !== '' && $body['reps']         !== null ? (int)   $body['reps']         : null;
$rpe       = isset($body['rpe'])          && $body['rpe']          !== '' && $body['rpe']          !== null ? (float) $body['rpe']          : null;
$duration  = isset($body['duration_sec']) && $body['duration_sec'] !== '' && $body['duration_sec'] !== null ? (int)   $body['duration_sec'] : null;

if (!$setId) {
    json_error('workout.missing_set_id', 400);
}
if ($weight !== null && ($weight < 0 || $weight > 1000)) {
    json_error('workout.weight_range', 422, ['field' => 'weight']);
}
if ($reps !== null && ($reps < 1 || $reps > 200)) {
    json_error('workout.reps_range', 422, ['field' => 'reps']);
}
if ($rpe !== null && ($rpe < 0 || $rpe > 10)) {
    json_error('workout.rpe_range', 422, ['field' => 'rpe']);
}
if ($duration !== null && ($duration < 0 || $duration > 7200)) {
    json_error('workout.duration_range', 422, ['field' => 'duration_sec']);
}

function calc_one_rm(float $w, int $r, string $formula): float
{
    if ($r <= 0 || $w <= 0) {
        return 0.0;
    }
    switch ($formula) {
        case 'brzycki':
            return $r === 1 ? $w : round($w * 36 / (37 - $r), 2);
        case 'lombardi':
            return round($w * pow($r, 0.10), 2);
        default: // epley
            return round($w * (1 + $r / 30), 2);
    }
}

$db = getDB();

try {
    $st = $db->prepare(
        'SELECT ws.id, ws.session_id, ws.exercise_id, ws.is_warmup, e.logging_mode
         FROM workout_sets ws
         JOIN workout_sessions sess ON sess.id = ws.session_id
         JOIN exercises e ON e.id = ws.exercise_id
         WHERE ws.id = ? AND sess.user_id = ? AND sess.finished_at IS NULL'
    );
    $st->execute([$setId, $uid]);
    $set = $st->fetch();
    if (!$set) {
        json_error('workout.set_not_found_or_finished', 404);
    }

    $isDuration = $set['logging_mode'] === 'duration';

    $stU = $db->prepare('SELECT rm_formula FROM user_settings WHERE user_id = ?');
    $stU->execute([$uid]);
    $uSettings = $stU->fetch();
    $formula   = $uSettings['rm_formula'] ?? 'epley';

    $oneRm = (!$isDuration && $weight !== null && $reps !== null) ? calc_one_rm($weight, $reps, $formula) : null;
    $vol   = (!$isDuration && $weight !== null && $reps !== null) ? round($weight * $reps, 2) : null;

    if ($isDuration) {
        $db->prepare(
            'UPDATE workout_sets
             SET duration_sec=?, rpe=?, is_logged=1, logged_at=NOW()
             WHERE id=?'
        )->execute([$duration, $rpe, $setId]);
    } else {
        $db->prepare(
            'UPDATE workout_sets
             SET weight_kg=?, reps=?, rpe=?, one_rm=?, volume=?, is_logged=1, logged_at=NOW()
             WHERE id=?'
        )->execute([$weight, $reps, $rpe, $oneRm, $vol, $setId]);
    }

    $prs = [];
    $exId = $set['exercise_id'];
    $prSt = $db->prepare('SELECT * FROM personal_records WHERE user_id=? AND exercise_id=?');
    $prSt->execute([$uid, $exId]);
    $pr = $prSt->fetch();

    if ($isDuration && $duration !== null) {
        $newDuration = $duration > (int) ($pr['best_duration_sec'] ?? 0);
        if (!$pr) {
            $db->prepare(
                'INSERT INTO personal_records (user_id, exercise_id, best_duration_sec) VALUES (?,?,?)'
            )->execute([$uid, $exId, $duration]);
            $prs = ['duration'];
        } elseif ($newDuration) {
            $db->prepare('UPDATE personal_records SET best_duration_sec=? WHERE user_id=? AND exercise_id=?')
               ->execute([$duration, $uid, $exId]);
            $prs = ['duration'];
        }
    } elseif (!$isDuration && $weight !== null && $reps !== null) {
        $newWeight = $weight > (float) ($pr['best_weight_kg'] ?? 0);
        $newReps   = $reps   > (int)   ($pr['best_reps']      ?? 0);
        $newOneRm  = $oneRm  > (float) ($pr['best_one_rm']    ?? 0);
        $newVol    = $vol    > (float) ($pr['best_volume']    ?? 0);

        if (!$pr) {
            $db->prepare(
                'INSERT INTO personal_records (user_id, exercise_id, best_weight_kg, best_reps, best_one_rm, best_volume)
                 VALUES (?,?,?,?,?,?)'
            )->execute([$uid, $exId, $weight, $reps, $oneRm, $vol]);
            $prs = ['weight', 'reps', '1rm', 'volume'];
        } else {
            $updates = [];
            if ($newWeight) { $updates['best_weight_kg'] = $weight; $prs[] = 'weight'; }
            if ($newReps)   { $updates['best_reps']      = $reps;   $prs[] = 'reps'; }
            if ($newOneRm)  { $updates['best_one_rm']    = $oneRm;  $prs[] = '1rm'; }
            if ($newVol)    { $updates['best_volume']    = $vol;    $prs[] = 'volume'; }
            if ($updates) {
                $cols = implode(',', array_map(fn($k) => "$k=?", array_keys($updates)));
                $vals = array_values($updates);
                $vals[] = $uid;
                $vals[] = $exId;
                $db->prepare("UPDATE personal_records SET $cols WHERE user_id=? AND exercise_id=?")->execute($vals);
            }
        }
    }

    json_response([
        'ok'           => true,
        'set_id'       => $setId,
        'one_rm'       => $oneRm,
        'volume'       => $vol,
        'duration_sec' => $duration,
        'prs'          => $prs,
    ]);
} catch (PDOException $e) {
    error_log('log-set.php: ' . $e->getMessage());
    json_error('common.database_error', 500);
}
