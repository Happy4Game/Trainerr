import { describe, expect, it, vi } from 'vitest';

vi.mock('@capacitor/core', () => ({
  Capacitor: { getPlatform: () => 'web', isNativePlatform: () => false },
  registerPlugin: () => ({}),
}));
vi.mock('@capacitor/local-notifications', () => ({ LocalNotifications: {} }));

const { keepScreenOn } = await import('@/ui/session/sessionNotification');

/** The browser's Screen Wake Lock: it lets go of the lock when the page is hidden. */
function fakeWakeLock() {
  const locks: { released: boolean; release: () => Promise<void> }[] = [];
  const request = vi.fn(async () => {
    const lock = {
      released: false,
      release: async () => {
        lock.released = true;
      },
    };
    locks.push(lock);
    return lock;
  });
  vi.stubGlobal('navigator', { wakeLock: { request } });
  /** What the browser does when the page is hidden. */
  const hidePage = () => locks.forEach((lock) => (lock.released = true));
  return { locks, request, hidePage };
}

describe('keepScreenOn (browser)', () => {
  it('asks the lock once while it holds', async () => {
    const { request } = fakeWakeLock();
    await keepScreenOn(true);
    await keepScreenOn(true);
    expect(request).toHaveBeenCalledTimes(1);
    await keepScreenOn(false);
  });

  it('asks again once the browser let go of it (page hidden then shown)', async () => {
    const { locks, request, hidePage } = fakeWakeLock();
    await keepScreenOn(true);
    hidePage();
    await keepScreenOn(true);
    expect(request).toHaveBeenCalledTimes(2);
    await keepScreenOn(false);
    expect(locks.map((lock) => lock.released)).toEqual([true, true]);
  });
});
