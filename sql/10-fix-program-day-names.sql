-- Fix: program_days.name ("Routine A"/"Routine B"/"Routine C" — the only 3 distinct
-- values that exist, always matching day_index 0/1/2 exactly) had no `_ar`
-- sibling column, unlike every other translatable table in this schema
-- (programs.name_ar, exercises.name_ar, program_collections.name_ar, ...).
-- So a professional program's day tabs — and now the derived session title
-- built from them (see workout/session.php, workout/result.php) — always
-- showed "Routine A"/"Routine B" even in Arabic.
--
-- Assumes program_days.name_ar already exists (added to the CREATE TABLE in
-- sql/01-schema.sql). A database initialized before that change needs a
-- one-time `ALTER TABLE program_days ADD COLUMN name_ar VARCHAR(80) DEFAULT
-- NULL;` first. Idempotent — a no-op once applied.
--
-- SET NAMES pins the session charset for this script regardless of how the
-- invoking client was started (a client defaulting to latin1 would otherwise
-- double-encode these multi-byte UTF-8 literals on UPDATE — see sql/03-seed-ar.sql).
SET NAMES utf8mb4;

UPDATE program_days SET name_ar = 'الروتين أ' WHERE name = 'Routine A' AND name_ar IS NULL;
UPDATE program_days SET name_ar = 'الروتين ب' WHERE name = 'Routine B' AND name_ar IS NULL;
UPDATE program_days SET name_ar = 'الروتين ج' WHERE name = 'Routine C' AND name_ar IS NULL;
