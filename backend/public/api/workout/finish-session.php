<?php
declare(strict_types=1);

require_once __DIR__ . '/../../config/bootstrap.php';
require_method('POST');
require_auth();
require_csrf();

$uid  = current_user()['id'];
$body = json_body();

$sid   = (int) ($body['session_id'] ?? 0);
$title = isset($body['title']) ? trim((string) $body['title']) : null;
$notes = isset($body['notes']) ? trim((string) $body['notes']) : null;

if (!$sid) {
    json_error('workout.missing_session_id', 400);
}

$db = getDB();

$st = $db->prepare('SELECT id, finished_at FROM workout_sessions WHERE id = ? AND user_id = ?');
$st->execute([$sid, $uid]);
$session = $st->fetch();
if (!$session) {
    json_error('workout.session_not_found', 404);
}
if ($session['finished_at']) {
    json_error('workout.session_already_finished', 409);
}

try {
    $db->prepare('UPDATE workout_sessions SET title = COALESCE(NULLIF(?, \'\'), title), notes = ?, finished_at = NOW() WHERE id = ?')
       ->execute([$title, $notes ?: null, $sid]);

    json_response(['ok' => true, 'session_id' => $sid]);
} catch (PDOException $e) {
    error_log('finish-session.php: ' . $e->getMessage());
    json_error('workout.finish_failed', 500);
}
