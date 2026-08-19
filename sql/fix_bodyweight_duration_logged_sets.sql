-- Fix: fallout from the logging_mode bug fixed in fix_bodyweight_duration.sql.
-- While exercise_type=1 exercises were mislabeled logging_mode='reps',
-- start-session.php seeded their workout_sets.reps from what was actually a
-- duration target, and any session already logged before the fix went
-- through log-set.php's reps/weight branch — writing a user-entered weight
-- into weight_kg and deriving one_rm/volume from it for what should be a
-- bodyweight timed exercise with no weight field at all.
--
-- Moves the stray reps value to duration_sec (same number, correct column)
-- and clears the weight-derived columns, which don't apply to type 1.
-- Mirrors personal_records the same way. Idempotent — a no-op once applied
-- (duration_sec IS NULL stops matching already-fixed rows).
UPDATE workout_sets ws
JOIN exercises e ON e.id = ws.exercise_id
SET ws.duration_sec = ws.reps,
    ws.reps = NULL,
    ws.weight_kg = NULL,
    ws.one_rm = NULL,
    ws.volume = NULL
WHERE e.exercise_type = 1 AND ws.duration_sec IS NULL AND ws.reps IS NOT NULL;

UPDATE personal_records pr
JOIN exercises e ON e.id = pr.exercise_id
SET pr.best_duration_sec = pr.best_reps,
    pr.best_reps = NULL,
    pr.best_weight_kg = NULL,
    pr.best_one_rm = NULL,
    pr.best_volume = NULL
WHERE e.exercise_type = 1 AND pr.best_duration_sec IS NULL AND pr.best_reps IS NOT NULL;
