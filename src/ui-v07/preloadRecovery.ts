// After a deploy the file names change, so a tab left open from before asks for files that are gone (the server
// answers with the HTML page, or nothing). Vite reports that as `vite:preloadError`; the cure is to load the page
// again, once. A second failure soon after means reloading did not help, so it is left to surface instead of looping.

export const RELOAD_KEY = 'bmg.v07.preloadReload';
/** A reload this recent that did not cure it: do not try again. */
export const RELOAD_WINDOW_MS = 60_000;

export interface RecoveryEnv {
  readonly read: () => string | null;
  readonly write: (value: string) => void;
  readonly reload: () => void;
  readonly now: () => number;
}

/** Reloads unless it already did so within the window; true when it reloaded. */
export function recoverFromPreloadError(env: RecoveryEnv): boolean {
  const last = Number(env.read());
  if (Number.isFinite(last) && last > 0 && env.now() - last < RELOAD_WINDOW_MS) return false;
  env.write(String(env.now()));
  env.reload();
  return true;
}

/** Listens for Vite's preload failures on the page. */
export function installPreloadRecovery(target: Window = window): void {
  const env: RecoveryEnv = {
    read: () => {
      try {
        return target.sessionStorage.getItem(RELOAD_KEY);
      } catch {
        return null;
      }
    },
    write: (value) => {
      try {
        target.sessionStorage.setItem(RELOAD_KEY, value);
      } catch {
        // Without storage the window cannot be remembered; the reload still happens once per page load.
      }
    },
    reload: () => target.location.reload(),
    now: () => Date.now(),
  };
  target.addEventListener('vite:preloadError', (event) => {
    // The failure is handled here: no unhandled rejection for the stats to count.
    if (recoverFromPreloadError(env)) event.preventDefault();
  });
}
