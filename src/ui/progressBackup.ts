import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { openAppDatabase } from '@/data/appDatabase';
import { exportProgress, importBackup, type Backup } from '@/data/repositories/backupRepository';
import type { Settings } from '@/data/repositories/settingsRepository';
import type { SqlDatabase } from '@/data/sqlite/database';
import { loadSettings } from '@/ui/useSettings';

/**
 * The Google backup of the progression (Android only, off until the user agrees).
 *
 * Android's Auto Backup copies the files the rules of
 * android/app/src/main/res/xml/ name to the user's Google Drive, encrypted
 * end-to-end with their screen lock: only that one file, never the database
 * (photos, weighings, measurements are in it). With the user's agreement, the
 * app keeps that file up to date; without, it deletes it.
 * https://developer.android.com/identity/data/autobackup
 */
export const PROGRESS_FILE = 'backup/progression.json';
const file = { path: PROGRESS_FILE, directory: Directory.Data } as const;

export const googleBackupSupported = (): boolean => Capacitor.getPlatform() === 'android';

/**
 * Writes or deletes the file, as the user chose. Nothing before the
 * questionnaire: on a new phone, the file Android brought back is still
 * waiting to be restored.
 */
export async function syncProgressFile(db: SqlDatabase, settings: Settings): Promise<void> {
  if (!googleBackupSupported() || !settings.onboarded) return;
  if (settings.googleBackup !== true) return deleteProgressFile();
  await Filesystem.writeFile({
    ...file,
    data: JSON.stringify(await exportProgress(db)),
    encoding: Encoding.UTF8,
    recursive: true,
  });
}

/** Deleting all data deletes the backed-up file too: the next backup is empty. */
export async function deleteProgressFile(): Promise<void> {
  await Filesystem.deleteFile(file).catch(() => undefined);
}

/** At launch and each time the app goes to the background: the next backup has the latest sessions. */
export async function updateProgressFile(): Promise<void> {
  if (!googleBackupSupported()) return;
  const { db } = await openAppDatabase();
  await syncProgressFile(db, await loadSettings());
}

/** The progression Android brought back from the Google backup, if any. */
export async function savedProgress(): Promise<Backup | undefined> {
  if (!googleBackupSupported()) return undefined;
  try {
    const { data } = await Filesystem.readFile({ ...file, encoding: Encoding.UTF8 });
    const backup = JSON.parse(typeof data === 'string' ? data : await data.text()) as Backup;
    return backup.app === 'trainerr' && backup.scope === 'progress' ? backup : undefined;
  } catch {
    return undefined;
  }
}

export async function restoreProgress(backup: Backup): Promise<void> {
  const { db } = await openAppDatabase();
  await importBackup(db, backup);
}

/**
 * Temporary photos the camera wrote for the file picker (Capacitor puts them
 * in the app's own Pictures folder): they are not needed once imported.
 */
export async function removeCameraLeftovers(): Promise<void> {
  if (!googleBackupSupported()) return;
  try {
    const { files } = await Filesystem.readdir({ path: 'Pictures', directory: Directory.External });
    for (const f of files.filter((f) => f.type === 'file' && f.name.startsWith('JPEG_'))) {
      await Filesystem.deleteFile({ path: `Pictures/${f.name}`, directory: Directory.External });
    }
  } catch {
    // No folder yet: nothing to clean.
  }
}
