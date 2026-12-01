import { beforeEach, describe, expect, it, vi } from 'vitest';
import { exportProgress } from '@/data/repositories/backupRepository';
import { DEFAULT_SETTINGS, type Settings } from '@/data/repositories/settingsRepository';
import { migrate } from '@/data/sqlite/migrate';
import { SqlJsDatabase } from '../support/sqlJsDatabase';

/** A fake Android: the platform and the app's files, in memory. */
const android = vi.hoisted(() => ({ platform: 'android', files: new Map<string, string>() }));
vi.mock('@capacitor/core', () => ({
  Capacitor: { getPlatform: () => android.platform },
  registerPlugin: () => ({}),
}));
vi.mock('@capacitor/filesystem', () => {
  const key = (o: { path: string; directory: string }) => `${o.directory}/${o.path}`;
  return {
    Directory: { Data: 'DATA', External: 'EXTERNAL' },
    Encoding: { UTF8: 'utf8' },
    Filesystem: {
      writeFile: vi.fn(async (o: { path: string; directory: string; data: string }) => {
        android.files.set(key(o), o.data);
      }),
      readFile: vi.fn(async (o: { path: string; directory: string }) => {
        const data = android.files.get(key(o));
        if (data === undefined) throw new Error('File does not exist');
        return { data };
      }),
      deleteFile: vi.fn(async (o: { path: string; directory: string }) => {
        if (!android.files.delete(key(o))) throw new Error('File does not exist');
      }),
      readdir: vi.fn(async (o: { path: string; directory: string }) => {
        const prefix = `${key(o)}/`;
        const names = [...android.files.keys()].filter((k) => k.startsWith(prefix));
        if (names.length === 0) throw new Error('Folder does not exist');
        return { files: names.map((k) => ({ name: k.slice(prefix.length), type: 'file' })) };
      }),
    },
  };
});

const { PROGRESS_FILE, removeCameraLeftovers, savedProgress, syncProgressFile } =
  await import('@/ui/progressBackup');
const saved = `DATA/${PROGRESS_FILE}`;
const settings = (patch: Partial<Settings>): Settings => ({
  ...DEFAULT_SETTINGS,
  onboarded: true,
  ...patch,
});

let db: SqlJsDatabase;
beforeEach(async () => {
  android.platform = 'android';
  android.files.clear();
  db = await SqlJsDatabase.create();
  await migrate(db);
});

describe('the progression file of the Google backup', () => {
  it('is written only once the user agreed, with the progression only', async () => {
    await syncProgressFile(db, settings({ googleBackup: true }));
    const written = JSON.parse(android.files.get(saved) ?? '{}');
    expect(written).toMatchObject({ app: 'trainerr', scope: 'progress' });
    expect(Object.keys(written.tables)).not.toContain('body_measurement');
    expect(Object.keys(written.tables)).toEqual(Object.keys((await exportProgress(db)).tables));
  });

  it('is never written while the user has not answered', async () => {
    await syncProgressFile(db, settings({}));
    expect(android.files.has(saved)).toBe(false);
  });

  it('is deleted when the user says no, or changes their mind', async () => {
    await syncProgressFile(db, settings({ googleBackup: true }));
    await syncProgressFile(db, settings({ googleBackup: false }));
    expect(android.files.has(saved)).toBe(false);
  });

  it('is left alone before the questionnaire: on a new phone it is waiting to be restored', async () => {
    android.files.set(saved, '{"app":"trainerr"}');
    await syncProgressFile(db, settings({ onboarded: false }));
    expect(android.files.get(saved)).toBe('{"app":"trainerr"}');
  });

  it('does not exist outside Android', async () => {
    android.platform = 'web';
    await syncProgressFile(db, settings({ googleBackup: true }));
    expect(android.files.size).toBe(0);
    await expect(savedProgress()).resolves.toBeUndefined();
  });
});

describe('a progression brought back on a new phone', () => {
  it('is offered when the file holds a progression backup', async () => {
    await syncProgressFile(db, settings({ googleBackup: true }));
    await expect(savedProgress()).resolves.toMatchObject({ scope: 'progress' });
  });

  it('is not offered without a file, with a broken file, or with a full backup', async () => {
    await expect(savedProgress()).resolves.toBeUndefined();
    android.files.set(saved, 'not json');
    await expect(savedProgress()).resolves.toBeUndefined();
    android.files.set(saved, '{"app":"trainerr","tables":{}}');
    await expect(savedProgress()).resolves.toBeUndefined();
  });
});

describe('photos the camera left for the file picker', () => {
  it('are deleted, and only them', async () => {
    android.files.set('EXTERNAL/Pictures/JPEG_20261201_1234_1.jpg', 'x');
    android.files.set('EXTERNAL/Pictures/other.jpg', 'x');
    await removeCameraLeftovers();
    expect([...android.files.keys()]).toEqual(['EXTERNAL/Pictures/other.jpg']);
  });

  it('nothing to do without the folder', async () => {
    await expect(removeCameraLeftovers()).resolves.toBeUndefined();
  });
});
