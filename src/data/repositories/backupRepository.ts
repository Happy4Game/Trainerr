import { AppError } from '@/domain/appError';
import { restsBefore } from '@/domain/restTaken';
import type { SqlDatabase, SqlValue } from '../sqlite/database';
import { OBSOLETE_SETTINGS } from './settingsRepository';
import { latestSchemaVersion } from '../sqlite/migrations';
import { sqlLiteral as q } from '../sqlite/sqlLiteral';

/** User data only: the exercise catalog is rebuilt from the app itself. */
const USER_TABLES = [
  'gym',
  'gym_machine',
  'session',
  'set_log',
  'cardio_log',
  'reference_load',
  'availability',
  'badge',
  'body_measurement',
  'training_cycle',
] as const;
/** Settings and other per-user values kept in app_meta. */
const USER_META_KEYS = ['settings'];

export interface Backup {
  readonly app: 'trainerr';
  /**
   * 'progress': the progression only (the Google backup, see exportProgress).
   * Restoring it keeps the body data already on the phone.
   */
  readonly scope?: 'progress';
  readonly schemaVersion: number;
  readonly exportedAt: string;
  readonly tables: Readonly<Record<string, readonly Record<string, SqlValue>[]>>;
  readonly meta: Readonly<Record<string, string>>;
}

export async function exportBackup(db: SqlDatabase, now = new Date()): Promise<Backup> {
  const tables: Record<string, Record<string, SqlValue>[]> = {};
  for (const table of USER_TABLES) {
    tables[table] = await db.query<Record<string, SqlValue>>(
      `SELECT * FROM ${table} ORDER BY rowid`,
    );
  }
  const metaRows = await db.query<{ key: string; value: string }>(
    `SELECT key, value FROM app_meta WHERE key IN (${USER_META_KEYS.map(q).join(', ')})`,
  );
  return {
    app: 'trainerr',
    schemaVersion: latestSchemaVersion,
    exportedAt: now.toISOString(),
    tables,
    meta: Object.fromEntries(metaRows.map((r) => [r.key, r.value])),
  };
}

/** Never in the Google backup: body photos, weighings, measurements. */
const BODY_TABLES: readonly string[] = ['body_measurement'];
/** Settings that never leave the phone in the Google backup: health, and old server ones. */
const PRIVATE_SETTINGS = ['discomforts', 'photosInGallery', ...OBSOLETE_SETTINGS];

/**
 * The progression only, for the Google backup the user agreed to: sessions,
 * sets, cardio, loads, planning and settings. No photo of any kind (body
 * photos, plate photos), no weighing or measurement, no discomfort.
 */
export async function exportProgress(db: SqlDatabase, now = new Date()): Promise<Backup> {
  const full = await exportBackup(db, now);
  const tables = Object.fromEntries(
    Object.entries(full.tables)
      .filter(([table]) => !BODY_TABLES.includes(table))
      .map(([table, rows]) => [
        table,
        table === 'gym_machine' ? rows.map((row) => ({ ...row, plate_photo: null })) : rows,
      ]),
  );
  const settings = full.meta['settings'];
  const meta: Record<string, string> = {};
  if (settings) {
    const parsed = Object.entries(JSON.parse(settings) as Record<string, unknown>);
    meta['settings'] = JSON.stringify(
      Object.fromEntries(parsed.filter(([key]) => !PRIVATE_SETTINGS.includes(key))),
    );
  }
  return { ...full, scope: 'progress', tables, meta };
}

/** Removes every piece of user data (sessions, sets, body, settings) in one transaction. */
export async function deleteAllUserData(db: SqlDatabase): Promise<void> {
  await db.executeScript(deleteStatements().join('\n'));
}

/**
 * Replaces the user data by a backup, in one transaction: a broken file
 * leaves the phone data untouched.
 */
export async function importBackup(db: SqlDatabase, backup: Backup): Promise<void> {
  if (typeof backup !== 'object' || backup === null || backup.app !== 'trainerr') {
    throw new AppError('notABackup');
  }
  if (backup.schemaVersion > latestSchemaVersion) throw new AppError('backupTooNew');
  if (typeof backup.tables !== 'object' || backup.tables === null) {
    throw new AppError('invalidBackup');
  }
  if (backup.meta !== undefined && (typeof backup.meta !== 'object' || backup.meta === null)) {
    throw new AppError('invalidBackup');
  }
  // The progression backup has no body data: what is on the phone stays.
  const kept = backup.scope === 'progress' ? BODY_TABLES : [];
  const statements = deleteStatements(kept);
  for (const table of USER_TABLES) {
    if (kept.includes(table)) continue;
    for (const row of backup.tables[table] ?? []) {
      const columns = Object.keys(row);
      if (!columns.every((c) => /^\w+$/.test(c))) throw new AppError('invalidBackup');
      statements.push(
        `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${columns.map((c) => q(row[c])).join(', ')});`,
      );
    }
  }
  for (const [key, value] of Object.entries(backup.meta ?? {})) {
    if (!USER_META_KEYS.includes(key)) continue;
    statements.push(`INSERT INTO app_meta (key, value) VALUES (${q(key)}, ${q(value)});`);
  }
  await db.executeScript(statements.join('\n'));
}

function deleteStatements(kept: readonly string[] = []): string[] {
  // Children first, because of the foreign keys.
  return [
    ...[...USER_TABLES]
      .reverse()
      .filter((table) => !kept.includes(table))
      .map((table) => `DELETE FROM ${table};`),
    `DELETE FROM app_meta WHERE key IN (${USER_META_KEYS.map(q).join(', ')});`,
  ];
}

/** CSV of every set, for spreadsheets or other apps. */
export async function exportSetsCsv(db: SqlDatabase): Promise<string> {
  const rows = await db.query<Record<string, SqlValue>>(
    `SELECT s.id AS session_id, s.date, s.template, l.exercise_id, e.name AS exercise, l.load_kg,
            l.reps, l.difficulty, l.warmup, l.slow_tempo, l.complete_reps, l.rir, l.note, l.done_at
       FROM set_log l JOIN session s ON s.id = l.session_id
       LEFT JOIN exercise e ON e.id = l.exercise_id
      ORDER BY s.date, s.rowid, l.position`,
  );
  const header = [
    'date',
    'template',
    'exercise_id',
    'exercise',
    'load_kg',
    'reps',
    'difficulty',
    'warmup',
    'slow_tempo',
    'complete_reps',
    'rir',
    'note',
    'rest_seconds',
  ];
  // Rest really taken: the time since the set just before, in the same session.
  const rests = restsBefore(
    rows.map((r) => (typeof r['done_at'] === 'number' ? { doneAt: r['done_at'] } : {})),
  );
  const withRest = rows.map((row, index): Record<string, SqlValue> => ({
    ...row,
    rest_seconds:
      rows[index - 1]?.['session_id'] === row['session_id'] ? (rests[index] ?? null) : null,
  }));
  const cell = (value: SqlValue | undefined) => {
    const text = value === null || value === undefined ? '' : String(value);
    return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
  };
  return [header.join(','), ...withRest.map((r) => header.map((h) => cell(r[h])).join(','))].join(
    '\n',
  );
}
