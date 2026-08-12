<?php
declare(strict_types=1);

require_once __DIR__ . '/../../config/bootstrap.php';

if (!in_array($_SERVER['REQUEST_METHOD'] ?? '', ['POST', 'DELETE'], true)) {
    json_error('common.method_not_allowed', 405);
}
require_auth();
require_csrf();

$uid  = current_user()['id'];
$body = json_body();
$sid  = (int) ($body['session_id'] ?? ($_GET['id'] ?? 0));

if (!$sid) {
    json_error('workout.missing_session_id', 400);
}

$db = getDB();

// Deleting the workout_sessions row cascades to workout_sets via FK ON DELETE CASCADE.
$stmt = $db->prepare('DELETE FROM workout_sessions WHERE id = ? AND user_id = ? AND finished_at IS NULL');
$stmt->execute([$sid, $uid]);

if ($stmt->rowCount() === 0) {
    json_error('workout.active_session_not_found', 404);
}

json_response(['ok' => true]);
