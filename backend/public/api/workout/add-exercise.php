<?php
declare(strict_types=1);

require_once __DIR__ . '/../../config/bootstrap.php';
require_method('POST');
require_auth();
require_csrf();

$uid  = current_user()['id'];
$body = json_body();

$sid = (int) ($body['session_id'] ?? 0);
$eid = (string) ($body['exercise_id'] ?? '');

if (!$sid || $eid === '') {
    json_error('workout.missing_session_or_exercise', 400);
}

$db = getDB();

try {
    $sessStmt = $db->prepare('SELECT id FROM workout_sessions WHERE id = ? AND user_id = ? AND finished_at IS NULL');
    $sessStmt->execute([$sid, $uid]);
    if (!$sessStmt->fetchColumn()) {
        json_error('workout.session_not_found_or_finished', 404);
    }

    $exStmt = $db->prepare('SELECT id FROM exercises WHERE id = ?');
    $exStmt->execute([$eid]);
    if (!$exStmt->fetchColumn()) {
        json_error('workout.exercise_not_found', 404);
    }

    $maxStmt = $db->prepare('SELECT MAX(set_number) AS max_set FROM workout_sets WHERE session_id = ? AND exercise_id = ?');
    $maxStmt->execute([$sid, $eid]);
    $result = $maxStmt->fetch();
    $nextSetNum = ((int) ($result['max_set'] ?? 0)) + 1;

    $insStmt = $db->prepare(
        'INSERT INTO workout_sets (session_id, exercise_id, set_number, program_exercise_id, is_logged)
         VALUES (?, ?, ?, NULL, 0)'
    );
    $insStmt->execute([$sid, $eid, $nextSetNum]);

    json_response(['ok' => true, 'set_id' => (int) $db->lastInsertId(), 'set_number' => $nextSetNum], 201);
} catch (PDOException $e) {
    error_log('add-exercise.php: ' . $e->getMessage());
    json_error('common.database_error', 500);
}
