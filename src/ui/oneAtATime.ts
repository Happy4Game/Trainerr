/**
 * Actions that must not run twice at once: a double tap on "Set done" or
 * "Start" would otherwise store the set or the session twice. While one
 * action of the group runs, a new call does nothing.
 */
export function oneAtATime() {
  let running = false;
  return <A extends unknown[]>(action: (...args: A) => Promise<void>) =>
    async (...args: A): Promise<void> => {
      if (running) return;
      running = true;
      try {
        await action(...args);
      } finally {
        running = false;
      }
    };
}
