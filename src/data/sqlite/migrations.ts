export interface Migration {
  readonly version: number;
  readonly description: string;
  readonly sql: string;
}

/**
 * Versioned schema. A migration is never edited once released: any schema
 * change is a new entry appended at the end (see docs/adr/0003).
 *
 * Arrays (load steps, aliases) are stored as JSON text. Dates are ISO 8601,
 * in UTC for timestamps. Loads are always stored in kg.
 */
export const migrations: readonly Migration[] = [
  {
    version: 1,
    description: 'Initial schema',
    sql: `
      CREATE TABLE exercise (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        machine_name TEXT,
        aliases TEXT NOT NULL DEFAULT '[]',
        ppl_group TEXT NOT NULL CHECK (ppl_group IN ('push', 'pull', 'legs', 'core')),
        kind TEXT NOT NULL CHECK (kind IN ('heavyCompound', 'machineCompound', 'isolation')),
        equipment TEXT NOT NULL,
        rep_range_min INTEGER,
        rep_range_max INTEGER
      );

      CREATE TABLE muscle (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        svg_zone TEXT NOT NULL,
        muscle_group TEXT NOT NULL
      );

      CREATE TABLE exercise_muscle (
        exercise_id TEXT NOT NULL REFERENCES exercise (id) ON DELETE CASCADE,
        muscle_id TEXT NOT NULL REFERENCES muscle (id) ON DELETE CASCADE,
        role TEXT NOT NULL CHECK (role IN ('primary', 'secondary')),
        PRIMARY KEY (exercise_id, muscle_id)
      );

      CREATE TABLE gym (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL
      );

      CREATE TABLE gym_machine (
        id TEXT PRIMARY KEY,
        gym_id TEXT NOT NULL REFERENCES gym (id) ON DELETE CASCADE,
        exercise_id TEXT NOT NULL REFERENCES exercise (id) ON DELETE CASCADE,
        load_steps_kg TEXT NOT NULL DEFAULT '[]',
        favorite INTEGER NOT NULL DEFAULT 0 CHECK (favorite IN (0, 1)),
        plate_photo TEXT,
        settings TEXT,
        UNIQUE (gym_id, exercise_id)
      );

      CREATE TABLE session (
        id TEXT PRIMARY KEY,
        date TEXT NOT NULL,
        template TEXT NOT NULL,
        status TEXT NOT NULL CHECK (status IN ('planned', 'inProgress', 'done', 'skipped')),
        gym_id TEXT REFERENCES gym (id) ON DELETE SET NULL,
        note TEXT
      );
      CREATE INDEX session_date ON session (date);

      CREATE TABLE set_log (
        id TEXT PRIMARY KEY,
        session_id TEXT NOT NULL REFERENCES session (id) ON DELETE CASCADE,
        exercise_id TEXT NOT NULL REFERENCES exercise (id),
        position INTEGER NOT NULL,
        load_kg REAL NOT NULL,
        reps REAL NOT NULL,
        difficulty TEXT NOT NULL CHECK (difficulty IN ('easy', 'ok', 'hard', 'fail')),
        warmup INTEGER NOT NULL DEFAULT 0 CHECK (warmup IN (0, 1)),
        slow_tempo INTEGER NOT NULL DEFAULT 0 CHECK (slow_tempo IN (0, 1)),
        complete_reps INTEGER NOT NULL DEFAULT 1 CHECK (complete_reps IN (0, 1)),
        discomfort_zone TEXT
      );
      CREATE INDEX set_log_exercise ON set_log (exercise_id);
      CREATE INDEX set_log_session ON set_log (session_id);

      CREATE TABLE reference_load (
        exercise_id TEXT PRIMARY KEY REFERENCES exercise (id) ON DELETE CASCADE,
        load_kg REAL NOT NULL,
        reps REAL NOT NULL,
        date TEXT NOT NULL
      );

      CREATE TABLE availability (
        id TEXT PRIMARY KEY,
        weekday INTEGER NOT NULL CHECK (weekday BETWEEN 1 AND 7),
        start_time TEXT NOT NULL,
        end_time TEXT NOT NULL,
        kind TEXT NOT NULL CHECK (kind IN ('free', 'blocked', 'tiredLegs'))
      );

      CREATE TABLE badge (
        code TEXT PRIMARY KEY,
        earned_on TEXT NOT NULL
      );

      CREATE TABLE body_measurement (
        id TEXT PRIMARY KEY,
        date TEXT NOT NULL,
        weight_kg REAL,
        measurements TEXT NOT NULL DEFAULT '{}',
        photo_path TEXT
      );

      CREATE TABLE training_cycle (
        id TEXT PRIMARY KEY,
        start_date TEXT NOT NULL,
        end_date TEXT NOT NULL,
        kind TEXT NOT NULL
      );
    `,
  },
  {
    version: 2,
    description: 'Exercise catalog content (free-exercise-db) and app metadata',
    sql: `
      ALTER TABLE exercise ADD COLUMN name_en TEXT NOT NULL DEFAULT '';
      ALTER TABLE exercise ADD COLUMN cues TEXT;
      ALTER TABLE exercise ADD COLUMN cues_source TEXT;
      ALTER TABLE exercise ADD COLUMN instructions_en TEXT NOT NULL DEFAULT '[]';
      ALTER TABLE exercise ADD COLUMN source TEXT NOT NULL DEFAULT 'user';

      CREATE TABLE app_meta (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );
    `,
  },
  {
    version: 3,
    description: 'Session plan (exercise order, waiting queue) to resume a session in progress',
    sql: `
      ALTER TABLE session ADD COLUMN plan TEXT NOT NULL DEFAULT '{}';
    `,
  },
  {
    version: 4,
    description: 'Technique cues in English',
    sql: `
      ALTER TABLE exercise ADD COLUMN cues_en TEXT;
    `,
  },
  {
    version: 5,
    description: 'Machine setup: fine load step, add-on weights, seat and notch',
    sql: `
      ALTER TABLE gym_machine ADD COLUMN machine_setup TEXT NOT NULL DEFAULT '{}';
    `,
  },
  {
    version: 6,
    description: 'Optional reps in reserve and note on each set',
    sql: `
      ALTER TABLE set_log ADD COLUMN rir INTEGER CHECK (rir BETWEEN 0 AND 4);
      ALTER TABLE set_log ADD COLUMN note TEXT;
    `,
  },
  {
    version: 7,
    description: 'Pose of a body photo (front, side, back) for the gallery',
    sql: `
      ALTER TABLE body_measurement ADD COLUMN photo_pose TEXT
        CHECK (photo_pose IN ('front', 'side', 'back'));
    `,
  },
  {
    version: 8,
    description: 'Cardio done with a session: machine, time and what the machine shows',
    sql: `
      CREATE TABLE cardio_log (
        id TEXT PRIMARY KEY,
        session_id TEXT REFERENCES session (id) ON DELETE CASCADE,
        date TEXT NOT NULL,
        cardio_id TEXT NOT NULL,
        position TEXT CHECK (position IN ('before', 'after')),
        minutes REAL NOT NULL CHECK (minutes > 0),
        distance_km REAL,
        speed_kmh REAL,
        incline_pct REAL,
        level REAL,
        cadence REAL,
        avg_hr INTEGER,
        calories INTEGER,
        effort TEXT CHECK (effort IN ('light', 'moderate', 'vigorous')),
        note TEXT
      );
      CREATE INDEX cardio_log_date ON cardio_log (date);
      CREATE INDEX cardio_log_session ON cardio_log (session_id);
    `,
  },
  {
    version: 9,
    description: 'When each set was logged (ms since 1970), for the rest really taken',
    sql: `
      ALTER TABLE set_log ADD COLUMN done_at INTEGER;
    `,
  },
  {
    version: 10,
    description: 'Biceps poses of a body photo: the pose check of version 7 refused them',
    // SQLite cannot change a CHECK in place: the table is rebuilt with the same columns.
    sql: `
      CREATE TABLE body_measurement_v10 (
        id TEXT PRIMARY KEY,
        date TEXT NOT NULL,
        weight_kg REAL,
        measurements TEXT NOT NULL DEFAULT '{}',
        photo_path TEXT,
        photo_pose TEXT
          CHECK (photo_pose IN ('front', 'side', 'back', 'frontBiceps', 'backBiceps'))
      );
      INSERT INTO body_measurement_v10 (id, date, weight_kg, measurements, photo_path, photo_pose)
        SELECT id, date, weight_kg, measurements, photo_path, photo_pose FROM body_measurement;
      DROP TABLE body_measurement;
      ALTER TABLE body_measurement_v10 RENAME TO body_measurement;
    `,
  },
];

export const latestSchemaVersion = migrations.at(-1)?.version ?? 0;
