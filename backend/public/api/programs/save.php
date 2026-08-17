<?php
declare(strict_types=1);

require_once __DIR__ . '/../../config/bootstrap.php';
require_method('POST');
require_auth();
require_csrf();

$uid  = current_user()['id'];
$body = json_body();

$ids = $body['program_ids'] ?? (isset($body['program_id']) ? [$body['program_id']] : []);
$ids = array_values(array_unique(array_map('intval', is_array($ids) ? $ids : [])));
$ids = array_filter($ids, fn($id) => $id > 0);

if (empty($ids)) {
    json_error('programs.missing_program_ids', 400);
}

$db = getDB();

$placeholders = implode(',', array_fill(0, count($ids), '?'));
$check = $db->prepare("SELECT id FROM programs WHERE id IN ($placeholders) AND is_professional = 1");
$check->execute($ids);
$validIds = array_map('intval', $check->fetchAll(PDO::FETCH_COLUMN));

if (count($validIds) !== count($ids)) {
    json_error('programs.not_found', 404);
}

$insert = $db->prepare('INSERT IGNORE INTO user_saved_programs (user_id, program_id) VALUES (?, ?)');
foreach ($validIds as $id) {
    $insert->execute([$uid, $id]);
}

json_response(['ok' => true, 'saved' => $validIds]);
