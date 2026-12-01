import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS, type Settings } from '@/data/repositories/settingsRepository';

/** The settings and the Android plugin, faked. */
const fake = vi.hoisted(() => ({
  platform: 'android',
  settings: {} as Record<string, unknown>,
  removeAll: vi.fn(async () => ({ left: 0 })),
}));
vi.mock('@capacitor/core', () => ({
  Capacitor: { getPlatform: () => fake.platform },
  registerPlugin: () => ({ removeAll: fake.removeAll }),
}));
vi.mock('@/ui/useSettings', () => ({
  loadSettings: async () => fake.settings as unknown as Settings,
  updateSettings: async (patch: Record<string, unknown>) => {
    fake.settings = { ...fake.settings, ...patch };
  },
}));

const { removeOldGalleryCopies } = await import('@/ui/body/phoneGallery');

beforeEach(() => {
  fake.platform = 'android';
  fake.settings = { ...DEFAULT_SETTINGS };
  fake.removeAll.mockClear();
});

describe('copies of body photos left in the phone gallery by older versions', () => {
  it('are removed once, then the old option is forgotten', async () => {
    fake.settings = { ...DEFAULT_SETTINGS, photosInGallery: true };
    fake.removeAll.mockResolvedValueOnce({ left: 2 });
    await expect(removeOldGalleryCopies()).resolves.toBe(2);
    expect(fake.removeAll).toHaveBeenCalledOnce();
    expect(fake.settings['photosInGallery']).toBeUndefined();
    await removeOldGalleryCopies();
    expect(fake.removeAll).toHaveBeenCalledOnce();
  });

  it('nothing is touched when the option was never on', async () => {
    await expect(removeOldGalleryCopies()).resolves.toBe(0);
    expect(fake.removeAll).not.toHaveBeenCalled();
  });

  it('a plugin error does not block the launch', async () => {
    fake.settings = { ...DEFAULT_SETTINGS, photosInGallery: true };
    fake.removeAll.mockRejectedValueOnce(new Error('MediaStore'));
    await expect(removeOldGalleryCopies()).resolves.toBe(0);
  });

  it('outside Android, only the setting is cleared', async () => {
    fake.platform = 'web';
    fake.settings = { ...DEFAULT_SETTINGS, photosInGallery: true };
    await removeOldGalleryCopies();
    expect(fake.removeAll).not.toHaveBeenCalled();
    expect(fake.settings['photosInGallery']).toBeUndefined();
  });
});
