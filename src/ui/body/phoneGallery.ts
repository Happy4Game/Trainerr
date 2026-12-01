import { Capacitor, registerPlugin } from '@capacitor/core';
import { loadSettings, updateSettings } from '@/ui/useSettings';

/**
 * Body photos never leave the app. Older versions could put a copy of each
 * one in the phone's Photos app (Trainerr album), where a backup app such as
 * Google Photos could send it online: the option is gone, and the copies it
 * made are taken away once (PhotoGalleryPlugin.java).
 * https://developer.android.com/training/data-storage/shared/media
 */
interface PhotoGalleryPlugin {
  removeAll(): Promise<{ left: number }>;
}

const PhotoGallery = registerPlugin<PhotoGalleryPlugin>('PhotoGallery');

/** At launch, once: answers how many copies Android did not let the app remove. */
export async function removeOldGalleryCopies(): Promise<number> {
  const settings = await loadSettings();
  if (settings.photosInGallery !== true) return 0;
  const left =
    Capacitor.getPlatform() === 'android'
      ? await PhotoGallery.removeAll().then(
          (r) => r.left,
          () => 0,
        )
      : 0;
  await updateSettings({ photosInGallery: undefined });
  return left;
}
