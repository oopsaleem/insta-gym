<?php
declare(strict_types=1);

require_once __DIR__ . '/../../config/bootstrap.php';
require_method('POST');
require_auth();
require_csrf();

$uid  = current_user()['id'];
$body = json_body();

$name        = trim((string) ($body['name'] ?? ''));
$description = trim((string) ($body['description'] ?? ''));
$exercises   = is_array($body['exercises'] ?? null) ? $body['exercises'] : [];

if ($name === '' || strlen($name) > 120) {
    json_error('Program name is required (max 120 characters)', 422, ['field' => 'name']);
}
if (empty($exercises)) {
    json_error('Add at least one exercise to the program', 422, ['field' => 'exercises']);
}

$db = getDB();
$db->beginTransaction();
try {
    $db->prepare('INSERT INTO programs (user_id, name, description) VALUES (?, ?, ?)')
       ->execute([$uid, $name, $description ?: null]);
    $programId = (int) $db->lastInsertId();

    $insertPe = $db->prepare(
        'INSERT INTO program_exercises
         (program_id, exercise_id, sort_order, target_sets, target_reps, target_weight_kg, rest_time_sec, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    );

    $order = 0;
    foreach ($exercises as $ex) {
        $exerciseId = (string) ($ex['exercise_id'] ?? '');
        if ($exerciseId === '') {
            continue;
        }
        $targetSets   = isset($ex['target_sets']) ? max(1, (int) $ex['target_sets']) : 3;
        $targetReps   = isset($ex['target_reps']) && $ex['target_reps'] !== '' ? (int) $ex['target_reps'] : null;
        $targetWeight = isset($ex['target_weight_kg']) && $ex['target_weight_kg'] !== '' ? (float) $ex['target_weight_kg'] : null;
        $restSec      = isset($ex['rest_time_sec']) && $ex['rest_time_sec'] !== '' ? (int) $ex['rest_time_sec'] : 120;
        $notes        = isset($ex['notes']) ? trim((string) $ex['notes']) : null;

        $insertPe->execute([
            $programId, $exerciseId, $order++, $targetSets, $targetReps, $targetWeight, $restSec, $notes ?: null,
        ]);
    }

    $db->commit();
    json_response(['id' => $programId], 201);
} catch (PDOException $e) {
    $db->rollBack();
    if ($e->getCode() === '23000') {
        json_error('One or more exercises do not exist', 422);
    }
    error_log('programs/create.php: ' . $e->getMessage());
    json_error('Could not create program', 500);
}
