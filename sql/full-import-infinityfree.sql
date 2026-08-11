-- ══════════════════════════════════════════════════════════════════════
-- InstaGym – Combined schema + seed, ready for a single phpMyAdmin import
-- against your already-created InfinityFree database (utf8mb4_unicode_ci).
-- ══════════════════════════════════════════════════════════════════════

-- ── Exercise Library ──────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS categories (
    id         TINYINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name       VARCHAR(60)  NOT NULL,
    slug       VARCHAR(60)  NOT NULL UNIQUE,
    image_url  TEXT,
    sort_order TINYINT UNSIGNED DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS exercises (
    id              CHAR(36)    NOT NULL PRIMARY KEY,   -- UUID
    category_id     TINYINT UNSIGNED NOT NULL,
    slug            VARCHAR(200) NOT NULL DEFAULT '',
    name            VARCHAR(160) NOT NULL,
    body_part       VARCHAR(40),
    weight_type     ENUM('BARBELL','DUMBBELL','MACHINE','BODYWEIGHT',
                         'BAND','WEIGHTED','UNWEIGHTED','ASSISTED_WEIGHT') NOT NULL,
    subtitle        VARCHAR(120),
    description     TEXT,
    thumbnail_url   TEXT,
    video_url       TEXT,
    video_dark_url  TEXT,
    video_light_url TEXT,
    CONSTRAINT fk_exercise_category FOREIGN KEY (category_id) REFERENCES categories(id),
    UNIQUE KEY uq_exercise_cat_slug (category_id, slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS exercise_tags (
    exercise_id CHAR(36)   NOT NULL,
    tag         VARCHAR(40) NOT NULL,
    PRIMARY KEY (exercise_id, tag),
    CONSTRAINT fk_tag_exercise FOREIGN KEY (exercise_id) REFERENCES exercises(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS exercise_instructions (
    id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    exercise_id CHAR(36)      NOT NULL,
    step_order  TINYINT UNSIGNED NOT NULL,
    instruction TEXT          NOT NULL,
    CONSTRAINT fk_instr_exercise FOREIGN KEY (exercise_id) REFERENCES exercises(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS exercise_tips (
    id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    exercise_id CHAR(36)      NOT NULL,
    tip_order   TINYINT UNSIGNED NOT NULL,
    tip         TEXT          NOT NULL,
    CONSTRAINT fk_tip_exercise FOREIGN KEY (exercise_id) REFERENCES exercises(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS exercise_common_mistakes (
    id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    exercise_id CHAR(36)      NOT NULL,
    sort_order  TINYINT UNSIGNED NOT NULL,
    mistake     TEXT          NOT NULL,
    CONSTRAINT fk_mistake_exercise FOREIGN KEY (exercise_id) REFERENCES exercises(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS exercise_muscles (
    exercise_id    CHAR(36)     NOT NULL,
    muscle_name    VARCHAR(80)  NOT NULL,
    activation_pct TINYINT UNSIGNED NOT NULL DEFAULT 0,
    PRIMARY KEY (exercise_id, muscle_name),
    CONSTRAINT fk_muscle_exercise FOREIGN KEY (exercise_id) REFERENCES exercises(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS exercise_recommended (
    exercise_id             CHAR(36) NOT NULL,
    recommended_exercise_id CHAR(36) NOT NULL,
    score                   TINYINT UNSIGNED DEFAULT 0,
    PRIMARY KEY (exercise_id, recommended_exercise_id),
    CONSTRAINT fk_rec_exercise FOREIGN KEY (exercise_id) REFERENCES exercises(id) ON DELETE CASCADE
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

-- ── Training Programs ─────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS programs (
    id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id     INT UNSIGNED NOT NULL,
    name        VARCHAR(120) NOT NULL,
    description TEXT,
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_prog_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS program_exercises (
    id               INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    program_id       INT UNSIGNED NOT NULL,
    exercise_id      CHAR(36)     NOT NULL,
    sort_order       SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    target_sets      TINYINT UNSIGNED DEFAULT 3,
    target_reps      SMALLINT UNSIGNED DEFAULT NULL,
    target_weight_kg DECIMAL(6,2) DEFAULT NULL,
    rest_time_sec    SMALLINT UNSIGNED DEFAULT 120,
    notes            TEXT,
    CONSTRAINT fk_pe_program  FOREIGN KEY (program_id)  REFERENCES programs(id)  ON DELETE CASCADE,
    CONSTRAINT fk_pe_exercise FOREIGN KEY (exercise_id) REFERENCES exercises(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Workout Sessions & Set Tracking ───────────────────────────────────

CREATE TABLE IF NOT EXISTS workout_sessions (
    id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id      INT UNSIGNED NOT NULL,
    program_id   INT UNSIGNED,
    title        VARCHAR(120) DEFAULT NULL,
    session_date DATE         NOT NULL,
    started_at   TIMESTAMP    NULL DEFAULT NULL,
    notes        TEXT,
    finished_at  TIMESTAMP    NULL,
    created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_ws_user    FOREIGN KEY (user_id)    REFERENCES users(id)    ON DELETE CASCADE,
    CONSTRAINT fk_ws_program FOREIGN KEY (program_id) REFERENCES programs(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS workout_sets (
    id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    session_id          INT UNSIGNED NOT NULL,
    program_exercise_id INT UNSIGNED,
    exercise_id         CHAR(36)     NOT NULL,
    set_number          TINYINT UNSIGNED NOT NULL DEFAULT 1,
    is_warmup           TINYINT(1)   NOT NULL DEFAULT 0,
    is_logged           TINYINT(1)   NOT NULL DEFAULT 0,
    weight_kg           DECIMAL(6,2) DEFAULT NULL,
    reps                SMALLINT UNSIGNED DEFAULT NULL,
    rpe                 DECIMAL(3,1) DEFAULT NULL,
    one_rm              DECIMAL(7,2) DEFAULT NULL,
    volume              DECIMAL(8,2) DEFAULT NULL,
    rest_time_sec       SMALLINT UNSIGNED DEFAULT NULL,
    duration_sec        SMALLINT UNSIGNED DEFAULT NULL,
    notes               VARCHAR(255),
    logged_at           TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_wset_session  FOREIGN KEY (session_id)          REFERENCES workout_sessions(id) ON DELETE CASCADE,
    CONSTRAINT fk_wset_pe       FOREIGN KEY (program_exercise_id) REFERENCES program_exercises(id) ON DELETE SET NULL,
    CONSTRAINT fk_wset_exercise FOREIGN KEY (exercise_id)         REFERENCES exercises(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Session Exercise Order (temporary reorder) ────────────────────────

CREATE TABLE IF NOT EXISTS workout_session_exercises (
    id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    session_id  INT UNSIGNED NOT NULL,
    exercise_id CHAR(36) NOT NULL,
    sort_order  SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    FOREIGN KEY (session_id) REFERENCES workout_sessions(id) ON DELETE CASCADE,
    FOREIGN KEY (exercise_id) REFERENCES exercises(id) ON DELETE CASCADE,
    UNIQUE KEY uq_session_exercise (session_id, exercise_id),
    INDEX idx_session_sort (session_id, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Indexes ───────────────────────────────────────────────────────────

CREATE INDEX idx_exercises_category     ON exercises(category_id);
CREATE INDEX idx_exercises_body_part    ON exercises(body_part);
CREATE INDEX idx_exercises_weight_type  ON exercises(weight_type);
CREATE INDEX idx_program_exercises_prog ON program_exercises(program_id);
CREATE INDEX idx_workout_sets_session   ON workout_sets(session_id);
CREATE INDEX idx_workout_sets_exercise  ON workout_sets(exercise_id);

-- ── User workout settings ─────────────────────────────────────────────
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

-- ── Personal records ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS personal_records (
    user_id        INT UNSIGNED NOT NULL,
    exercise_id    CHAR(36)     NOT NULL,
    best_weight_kg DECIMAL(6,2) DEFAULT NULL,
    best_reps      SMALLINT UNSIGNED DEFAULT NULL,
    best_one_rm    DECIMAL(7,2) DEFAULT NULL,
    best_volume    DECIMAL(8,2) DEFAULT NULL,
    updated_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, exercise_id),
    CONSTRAINT fk_pr_user     FOREIGN KEY (user_id)     REFERENCES users(id)      ON DELETE CASCADE,
    CONSTRAINT fk_pr_exercise FOREIGN KEY (exercise_id) REFERENCES exercises(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Seed data ────────────────────────────────────────────────────────

-- ══════════════════════════════════════════════════════════════════════
-- InstaGym – Seed data (hand-written, small enough to eyeball)
-- ══════════════════════════════════════════════════════════════════════

INSERT INTO categories (id, name, slug, sort_order) VALUES
    (1, 'Chest',    'chest',    1),
    (2, 'Legs',     'legs',     2),
    (3, 'Back',     'back',     3),
    (4, 'Shoulders','shoulders',4),
    (5, 'Arms',     'arms',     5),
    (6, 'Core',     'core',     6);

INSERT INTO exercises (id, category_id, slug, name, body_part, weight_type, subtitle) VALUES
    ('11111111-1111-1111-1111-111111111101', 1, 'barbell-bench-press', 'Barbell Bench Press', 'Chest',     'BARBELL',    'Flat bench pressing movement'),
    ('11111111-1111-1111-1111-111111111102', 2, 'barbell-back-squat',  'Barbell Back Squat',  'Legs',      'BARBELL',    'Classic lower-body compound lift'),
    ('11111111-1111-1111-1111-111111111103', 3, 'barbell-deadlift',    'Barbell Deadlift',    'Back',      'BARBELL',    'Full posterior-chain pull'),
    ('11111111-1111-1111-1111-111111111104', 4, 'overhead-press',      'Overhead Press',      'Shoulders', 'BARBELL',    'Standing barbell shoulder press'),
    ('11111111-1111-1111-1111-111111111105', 3, 'lat-pulldown',        'Lat Pulldown',        'Back',      'MACHINE',    'Cable lat-focused pulldown'),
    ('11111111-1111-1111-1111-111111111106', 5, 'dumbbell-bicep-curl', 'Dumbbell Bicep Curl', 'Arms',      'DUMBBELL',   'Isolated biceps curl'),
    ('11111111-1111-1111-1111-111111111107', 6, 'plank',               'Plank',               'Core',      'BODYWEIGHT', 'Isometric core hold'),
    ('11111111-1111-1111-1111-111111111108', 2, 'leg-press',           'Leg Press',           'Legs',      'MACHINE',    'Machine-based quad/glute press');
