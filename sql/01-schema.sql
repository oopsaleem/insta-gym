-- ══════════════════════════════════════════════════════════════════════
-- InstaGym – Database Schema (v2)
-- Rebuilt around the RnD exercise/routine dataset (RnD/*.json).
-- ══════════════════════════════════════════════════════════════════════

-- ── Exercise Library ──────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS muscles (
    id         TINYINT UNSIGNED PRIMARY KEY,      -- RnD categories.json "id"
    name       VARCHAR(60)  NOT NULL,
    slug       VARCHAR(60)  NOT NULL UNIQUE,
    hidden     TINYINT(1)   NOT NULL DEFAULT 0,    -- secondary/rare muscle, not used as a primary target
    sort_order SMALLINT UNSIGNED DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS equipment (
    id   TINYINT UNSIGNED PRIMARY KEY,             -- RnD exercise_equipment.json "equipmentId"
    name VARCHAR(80) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS exercises (
    id              SMALLINT UNSIGNED PRIMARY KEY,     -- RnD exercises.json "id"
    identifier      SMALLINT UNSIGNED NOT NULL UNIQUE, -- RnD "identifier"; joins routines + image filenames (NNNN-k.png)
    muscle_id       TINYINT UNSIGNED NOT NULL,
    slug            VARCHAR(200) NOT NULL UNIQUE,
    name            VARCHAR(160) NOT NULL,
    name_ar         VARCHAR(160) DEFAULT NULL,        -- RnD exercises-ar.json "name"; NULL falls back to `name`
    -- exercise_type: 0 external-load reps (barbell/dumbbell/machine), 1 bodyweight timed
    -- interval (e.g. Jumping Jack, Push Up, Plank — RnD circuits these as fixed-duration
    -- stations, not rep targets), 2 isometric hold, 3 conditioning interval (sled/battle
    -- rope), 4 cardio machine.
    exercise_type   TINYINT UNSIGNED NOT NULL,
    -- logging_mode: 'reps' only for type 0; every other type (1, 2, 4) logs duration_sec.
    logging_mode    ENUM('reps','duration') NOT NULL, -- derived from exercise_type at import time
    experience      TINYINT UNSIGNED NOT NULL DEFAULT 1, -- 1 beginner/intermediate, 2 advanced
    gym_required    TINYINT(1) NOT NULL DEFAULT 0,
    two_sides       TINYINT(1) NOT NULL DEFAULT 0,     -- logged per-arm/per-leg
    is_stretch      TINYINT(1) NOT NULL DEFAULT 0,
    should_recommend TINYINT(1) NOT NULL DEFAULT 1,
    instructions    TEXT,
    instructions_ar TEXT,                              -- RnD exercises-ar.json "instructions"; NULL falls back to `instructions`
    CONSTRAINT fk_exercise_muscle FOREIGN KEY (muscle_id) REFERENCES muscles(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS exercise_images (
    id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    exercise_id SMALLINT UNSIGNED NOT NULL,
    sort_order  TINYINT UNSIGNED NOT NULL,
    filename    VARCHAR(40) NOT NULL,               -- e.g. "0194-1.png", served from /exercise-images/
    CONSTRAINT fk_eximg_exercise FOREIGN KEY (exercise_id) REFERENCES exercises(id) ON DELETE CASCADE,
    UNIQUE KEY uq_exercise_image_order (exercise_id, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS exercise_equipment (
    exercise_id  SMALLINT UNSIGNED NOT NULL,
    equipment_id TINYINT UNSIGNED NOT NULL,
    PRIMARY KEY (exercise_id, equipment_id),
    CONSTRAINT fk_exeq_exercise  FOREIGN KEY (exercise_id)  REFERENCES exercises(id) ON DELETE CASCADE,
    CONSTRAINT fk_exeq_equipment FOREIGN KEY (equipment_id) REFERENCES equipment(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS exercise_alternatives (
    exercise_id             SMALLINT UNSIGNED NOT NULL,
    alternative_exercise_id SMALLINT UNSIGNED NOT NULL,
    score                   DECIMAL(4,3) NOT NULL DEFAULT 0,
    PRIMARY KEY (exercise_id, alternative_exercise_id),
    CONSTRAINT fk_exalt_exercise FOREIGN KEY (exercise_id)             REFERENCES exercises(id) ON DELETE CASCADE,
    CONSTRAINT fk_exalt_alt      FOREIGN KEY (alternative_exercise_id) REFERENCES exercises(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Users ─────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS users (
    id                   INT UNSIGNED  AUTO_INCREMENT PRIMARY KEY,
    username             VARCHAR(60)   NOT NULL UNIQUE,
    email                VARCHAR(180)  NOT NULL UNIQUE,
    password_hash        VARCHAR(255)  NOT NULL,
    reset_token          VARCHAR(64)   DEFAULT NULL,
    reset_token_expires  DATETIME      DEFAULT NULL,
    remember_token       VARCHAR(64)   DEFAULT NULL,
    created_at           TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS user_settings (
    user_id              INT UNSIGNED PRIMARY KEY,
    autofill_exercises   TINYINT(1) NOT NULL DEFAULT 1,
    automatic_timer      TINYINT(1) NOT NULL DEFAULT 1,
    automatic_navigation TINYINT(1) NOT NULL DEFAULT 1,
    show_rpe_emoji       TINYINT(1) NOT NULL DEFAULT 0,
    show_rpe             TINYINT(1) NOT NULL DEFAULT 1,
    show_metrics         TINYINT(1) NOT NULL DEFAULT 1,
    show_previous        TINYINT(1) NOT NULL DEFAULT 1,
    show_rest_time       TINYINT(1) NOT NULL DEFAULT 1,
    weight_increment     DECIMAL(4,2) NOT NULL DEFAULT 2.50,
    rm_formula           ENUM('epley','brzycki','lombardi') NOT NULL DEFAULT 'epley',
    unit                 ENUM('kg','lb') NOT NULL DEFAULT 'kg',
    CONSTRAINT fk_us_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Routine Gallery (professional, curated) ──────────────────────────
-- Mirrors RnD/explore_routines.json: a named collection (e.g. "7 Minute
-- Workout (Home)", or a sport like "Cycling") groups several programs.

CREATE TABLE IF NOT EXISTS program_collections (
    id          SMALLINT UNSIGNED PRIMARY KEY,     -- RnD "identifier"
    name        VARCHAR(120) NOT NULL,
    name_ar     VARCHAR(120) DEFAULT NULL,         -- RnD explore_routines-ar.json category "name"; NULL falls back to `name`
    slug        VARCHAR(120) NOT NULL UNIQUE,
    description TEXT,
    description_ar TEXT,                           -- RnD explore_routines-ar.json category "description"; NULL falls back to `description`
    is_sport    TINYINT(1) NOT NULL DEFAULT 0,
    sort_order  SMALLINT UNSIGNED DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Programs ──────────────────────────────────────────────────────────
-- One table serves both professionally-authored gallery routines
-- (user_id NULL, collection_id set) and user-built custom programs
-- (user_id set, collection_id NULL).

CREATE TABLE IF NOT EXISTS programs (
    id               INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    collection_id    SMALLINT UNSIGNED DEFAULT NULL,
    user_id          INT UNSIGNED DEFAULT NULL,
    name             VARCHAR(160) NOT NULL,
    name_ar          VARCHAR(160) DEFAULT NULL,        -- RnD explore_routines-ar.json workout "name"; NULL falls back to `name`
    description      TEXT,
    description_ar   TEXT,                             -- RnD explore_routines-ar.json workout "description"; NULL falls back to `description`
    experience       TINYINT UNSIGNED DEFAULT NULL,   -- 1 beginner/intermediate, 2 advanced
    avg_duration_min SMALLINT UNSIGNED DEFAULT NULL,
    times_per_week   TINYINT UNSIGNED DEFAULT NULL,
    color            TINYINT UNSIGNED DEFAULT NULL,   -- palette index for the gallery card
    is_professional  TINYINT(1) NOT NULL DEFAULT 0,
    sort_order       SMALLINT UNSIGNED DEFAULT 0,
    created_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_prog_collection FOREIGN KEY (collection_id) REFERENCES program_collections(id) ON DELETE SET NULL,
    CONSTRAINT fk_prog_user       FOREIGN KEY (user_id)       REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS program_days (
    id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    program_id    INT UNSIGNED NOT NULL,
    day_index     TINYINT UNSIGNED NOT NULL DEFAULT 0,
    name          VARCHAR(80) DEFAULT NULL,          -- e.g. "Routine A", "Upper Body"
    name_ar       VARCHAR(80) DEFAULT NULL,          -- NULL falls back to `name` (see localized() in backend/config/i18n.php)
    note          TEXT,
    days_of_week  VARCHAR(20) DEFAULT NULL,          -- RnD routine "days" verbatim (e.g. "2,4,6"), 1=Sunday..7=Saturday; formatted client-side so it localizes. NULL for user-built programs, which have no fixed weekly schedule
    CONSTRAINT fk_pd_program FOREIGN KEY (program_id) REFERENCES programs(id) ON DELETE CASCADE,
    UNIQUE KEY uq_program_day (program_id, day_index)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS program_exercises (
    id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    program_day_id  INT UNSIGNED NOT NULL,
    exercise_id     SMALLINT UNSIGNED NOT NULL,
    sort_order      SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    rest_sec        SMALLINT UNSIGNED DEFAULT 60,
    notes           TEXT,
    CONSTRAINT fk_pe_day      FOREIGN KEY (program_day_id) REFERENCES program_days(id) ON DELETE CASCADE,
    CONSTRAINT fk_pe_exercise FOREIGN KEY (exercise_id)    REFERENCES exercises(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS program_exercise_sets (
    id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    program_exercise_id INT UNSIGNED NOT NULL,
    set_index           TINYINT UNSIGNED NOT NULL DEFAULT 0,
    repeat_count         TINYINT UNSIGNED NOT NULL DEFAULT 1,  -- how many identical consecutive sets this row represents
    target_value         SMALLINT UNSIGNED DEFAULT NULL,       -- reps, or seconds when exercise.logging_mode = 'duration'
    target_weight_kg     DECIMAL(6,2) DEFAULT NULL,
    CONSTRAINT fk_pes_pe FOREIGN KEY (program_exercise_id) REFERENCES program_exercises(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- A user "adding" a professional routine to their own programs list is a
-- bookmark, not a copy — the shared professional program row stays the
-- single source of truth. Custom (non-professional) programs never appear
-- here; they belong to their owner via programs.user_id directly.
CREATE TABLE IF NOT EXISTS user_saved_programs (
    user_id    INT UNSIGNED NOT NULL,
    program_id INT UNSIGNED NOT NULL,
    saved_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, program_id),
    CONSTRAINT fk_usp_user    FOREIGN KEY (user_id)    REFERENCES users(id)    ON DELETE CASCADE,
    CONSTRAINT fk_usp_program FOREIGN KEY (program_id) REFERENCES programs(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Professionally-curated "these two routines go great together" pairings
-- (RnD explore_routines.json "greatTogether"), surfaced in the Explore
-- gallery so a user can add both programs to their list in one action.
CREATE TABLE IF NOT EXISTS program_combos (
    id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    collection_id SMALLINT UNSIGNED NOT NULL,
    program_a_id  INT UNSIGNED NOT NULL,
    program_b_id  INT UNSIGNED NOT NULL,
    sort_order    SMALLINT UNSIGNED DEFAULT 0,
    CONSTRAINT fk_combo_collection FOREIGN KEY (collection_id) REFERENCES program_collections(id) ON DELETE CASCADE,
    CONSTRAINT fk_combo_program_a  FOREIGN KEY (program_a_id)  REFERENCES programs(id) ON DELETE CASCADE,
    CONSTRAINT fk_combo_program_b  FOREIGN KEY (program_b_id)  REFERENCES programs(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Workout Sessions & Set Tracking ───────────────────────────────────

CREATE TABLE IF NOT EXISTS workout_sessions (
    id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id        INT UNSIGNED NOT NULL,
    program_id     INT UNSIGNED DEFAULT NULL,
    program_day_id INT UNSIGNED DEFAULT NULL,
    title          VARCHAR(120) DEFAULT NULL,
    session_date   DATE         NOT NULL,
    started_at     TIMESTAMP    NULL DEFAULT NULL,
    notes          TEXT,
    finished_at    TIMESTAMP    NULL,
    created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_ws_user        FOREIGN KEY (user_id)        REFERENCES users(id)        ON DELETE CASCADE,
    CONSTRAINT fk_ws_program     FOREIGN KEY (program_id)     REFERENCES programs(id)     ON DELETE SET NULL,
    CONSTRAINT fk_ws_program_day FOREIGN KEY (program_day_id) REFERENCES program_days(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS workout_sets (
    id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    session_id          INT UNSIGNED NOT NULL,
    program_exercise_id INT UNSIGNED,
    exercise_id         SMALLINT UNSIGNED NOT NULL,
    set_number          TINYINT UNSIGNED NOT NULL DEFAULT 1,
    is_warmup           TINYINT(1)   NOT NULL DEFAULT 0,
    is_logged           TINYINT(1)   NOT NULL DEFAULT 0,
    weight_kg           DECIMAL(6,2) DEFAULT NULL,
    reps                SMALLINT UNSIGNED DEFAULT NULL,
    rpe                 DECIMAL(3,1) DEFAULT NULL,
    one_rm               DECIMAL(7,2) DEFAULT NULL,
    volume               DECIMAL(8,2) DEFAULT NULL,
    rest_time_sec        SMALLINT UNSIGNED DEFAULT NULL,
    duration_sec          SMALLINT UNSIGNED DEFAULT NULL,      -- logged hold/interval time for duration exercises
    notes                VARCHAR(255),
    logged_at             TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_wset_session  FOREIGN KEY (session_id)          REFERENCES workout_sessions(id) ON DELETE CASCADE,
    CONSTRAINT fk_wset_pe       FOREIGN KEY (program_exercise_id) REFERENCES program_exercises(id) ON DELETE SET NULL,
    CONSTRAINT fk_wset_exercise FOREIGN KEY (exercise_id)         REFERENCES exercises(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS workout_session_exercises (
    id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    session_id  INT UNSIGNED NOT NULL,
    exercise_id SMALLINT UNSIGNED NOT NULL,
    sort_order  SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    FOREIGN KEY (session_id) REFERENCES workout_sessions(id) ON DELETE CASCADE,
    FOREIGN KEY (exercise_id) REFERENCES exercises(id) ON DELETE CASCADE,
    UNIQUE KEY uq_session_exercise (session_id, exercise_id),
    INDEX idx_session_sort (session_id, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Personal records ──────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS personal_records (
    user_id        INT UNSIGNED NOT NULL,
    exercise_id    SMALLINT UNSIGNED NOT NULL,
    best_weight_kg DECIMAL(6,2) DEFAULT NULL,
    best_reps      SMALLINT UNSIGNED DEFAULT NULL,
    best_one_rm    DECIMAL(7,2) DEFAULT NULL,
    best_volume    DECIMAL(8,2) DEFAULT NULL,
    best_duration_sec SMALLINT UNSIGNED DEFAULT NULL,
    updated_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, exercise_id),
    CONSTRAINT fk_pr_user     FOREIGN KEY (user_id)     REFERENCES users(id)      ON DELETE CASCADE,
    CONSTRAINT fk_pr_exercise FOREIGN KEY (exercise_id) REFERENCES exercises(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Indexes ───────────────────────────────────────────────────────────

CREATE INDEX idx_exercises_muscle       ON exercises(muscle_id);
CREATE INDEX idx_exercises_type         ON exercises(exercise_type);
CREATE INDEX idx_programs_collection    ON programs(collection_id);
CREATE INDEX idx_programs_user          ON programs(user_id);
CREATE INDEX idx_program_days_program   ON program_days(program_id);
CREATE INDEX idx_program_exercises_day  ON program_exercises(program_day_id);
CREATE INDEX idx_workout_sets_session   ON workout_sets(session_id);
CREATE INDEX idx_workout_sets_exercise  ON workout_sets(exercise_id);
CREATE INDEX idx_program_combos_coll    ON program_combos(collection_id);
CREATE INDEX idx_usp_program            ON user_saved_programs(program_id);
