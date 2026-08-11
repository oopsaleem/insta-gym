<?php
declare(strict_types=1);

require_once __DIR__ . '/../../config/bootstrap.php';
if (!in_array($_SERVER['REQUEST_METHOD'] ?? '', ['POST', 'DELETE'], true)) {
    json_error('Method not allowed', 405);
}
require_auth();
require_csrf();

$uid  = current_user()['id'];
$body = json_body();
$id   = (int) ($body['id'] ?? ($_GET['id'] ?? 0));
if (!$id) {
    json_error('Missing id', 400);
}

$db = getDB();
$stmt = $db->prepare('DELETE FROM programs WHERE id = ? AND user_id = ?');
$stmt->execute([$id, $uid]);

if ($stmt->rowCount() === 0) {
    json_error('Program not found', 404);
}

json_response(['ok' => true]);
