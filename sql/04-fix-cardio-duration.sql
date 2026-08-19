-- Fix: cardio-machine exercises (Treadmill, Recumbent Biking — exercise_type
-- 4) were seeded as "N sets x 0 seconds" for every professional program that
-- includes them (e.g. program #30 "Slim Fit").
--
-- Root cause: RnD/explore_routines.json encodes a continuous cardio activity
-- as a single set with firstValue = suggested duration in *minutes* and
-- secondValue = 0 (unused). Every other exercise in that dataset uses
-- firstValue = number of sets, secondValue = target reps/seconds per set.
-- sql/02-seed.sql's import mapped firstValue -> repeat_count and
-- secondValue -> target_value uniformly for all exercises, which is correct
-- for ordinary weight/rep exercises but turned "10 minutes of treadmill"
-- into "10 sets of 0 seconds" for these type=4 cardio-machine entries.
--
-- Fix: one continuous set (repeat_count = 1), target_value = minutes * 60,
-- matching how every other duration-mode exercise in this dataset stores a
-- continuous hold (e.g. High Plank: repeat_count = 1, target_value = seconds).
-- Idempotent — a no-op once applied (WHERE target_value = 0 stops matching).
UPDATE program_exercise_sets pes
JOIN program_exercises pe ON pe.id = pes.program_exercise_id
JOIN exercises e ON e.id = pe.exercise_id
SET pes.target_value = pes.repeat_count * 60,
    pes.repeat_count = 1
WHERE pes.target_value = 0 AND e.exercise_type = 4;
