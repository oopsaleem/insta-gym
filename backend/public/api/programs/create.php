<?php
declare(strict_types=1);

require_once __DIR__ . '/../../config/bootstrap.php';
require_method('POST');
require_auth();
require_csrf();

$uid  = current_user()['id'];
$body = json_body();

$name        = trim((string) ($body['name'] ?? ''));
$nameAr      = trim((string) ($body['name_ar'] ?? ''));
$description = trim((string) ($body['description'] ?? ''));
$descriptionAr = trim((string) ($body['description_ar'] ?? ''));
$days        = is_array($body['days'] ?? null) ? $body['days'] : [];

if ($name === '' || strlen($name) > 160) {
    json_error('programs.name_required', 422, ['field' => 'name']);
}
if (strlen($nameAr) > 160) {
    json_error('programs.name_required', 422, ['field' => 'name_ar']);
}

// Normalize + validate: at least one day with at least one exercise.
$hasExercise = false;
foreach ($days as $day) {
    if (!empty($day['exercises']) && is_array($day['exercises'])) {
        $hasExercise = true;
        break;
    }
}
if (!$hasExercise) {
    json_error('programs.exercises_required', 422, ['field' => 'exercises']);
}

$db = getDB();
$db->beginTransaction();
try {
    $db->prepare(
        'INSERT INTO programs (user_id, collection_id, name, name_ar, description, description_ar, is_professional)
         VALUES (?, NULL, ?, ?, ?, ?, 0)'
    )->execute([$uid, $name, $nameAr ?: null, $description ?: null, $descriptionAr ?: null]);
    $programId = (int) $db->lastInsertId();

    $insDay = $db->prepare('INSERT INTO program_days (program_id, day_index, name, note) VALUES (?,?,?,?)');
    $insPe  = $db->prepare(
        'INSERT INTO program_exercises (program_day_id, exercise_id, sort_order, rest_sec, notes)
         VALUES (?,?,?,?,?)'
    );
    $insSet = $db->prepare(
        'INSERT INTO program_exercise_sets (program_exercise_id, set_index, repeat_count, target_value, target_weight_kg)
         VALUES (?,?,?,?,?)'
    );
    $checkEx = $db->prepare('SELECT exercise_type FROM exercises WHERE id = ?');

    $dayIndex = 0;
    foreach ($days as $day) {
        $exercises = is_array($day['exercises'] ?? null) ? $day['exercises'] : [];
        if (!$exercises) {
            continue;
        }

        $dayName = isset($day['name']) ? trim((string) $day['name']) : '';
        $dayNote = isset($day['note']) ? trim((string) $day['note']) : '';
        $insDay->execute([$programId, $dayIndex, $dayName !== '' ? $dayName : null, $dayNote !== '' ? $dayNote : null]);
        $dayId = (int) $db->lastInsertId();
        $dayIndex++;

        $order = 0;
        foreach ($exercises as $ex) {
            $exerciseId = (int) ($ex['exercise_id'] ?? 0);
            if (!$exerciseId) {
                continue;
            }
            $checkEx->execute([$exerciseId]);
            $exerciseType = $checkEx->fetchColumn();
            if ($exerciseType === false) {
                continue;
            }
            $exerciseType = (int) $exerciseType;

            $restSec = isset($ex['rest_sec']) && $ex['rest_sec'] !== '' ? (int) $ex['rest_sec'] : 60;
            $notes   = isset($ex['notes']) ? trim((string) $ex['notes']) : null;

            $insPe->execute([$dayId, $exerciseId, $order++, $restSec, $notes ?: null]);
            $peId = (int) $db->lastInsertId();

            // exercise_type: 0 external-load reps, 1 bodyweight timed interval, 2
            // isometric hold, 4 cardio machine (see sql/01-schema.sql — only type 0
            // logs reps). Weight only applies to type 0, and a cardio-machine set
            // is one continuous duration, not a set count — the client can't be
            // trusted to enforce either.
            $targetSets   = $exerciseType === 4 ? 1 : (isset($ex['target_sets']) ? max(1, (int) $ex['target_sets']) : 3);
            $targetValue  = isset($ex['target_value']) && $ex['target_value'] !== '' ? (int) $ex['target_value'] : null;
            $targetWeight = $exerciseType === 0 && isset($ex['target_weight_kg']) && $ex['target_weight_kg'] !== ''
                ? (float) $ex['target_weight_kg']
                : null;

            $insSet->execute([$peId, 0, $targetSets, $targetValue, $targetWeight]);
        }
    }

    $db->commit();
    json_response(['id' => $programId], 201);
} catch (PDOException $e) {
    $db->rollBack();
    error_log('programs/create.php: ' . $e->getMessage());
    json_error('programs.create_failed', 500);
}
