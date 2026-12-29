// Saving that survives a full phone.
// iOS can empty a web view's localStorage when space runs low, which is exactly when
// someone is deciding what to delete. On the iPhone everything is also written to
// UserDefaults, which iOS leaves alone, and copied back when the app opens.
import { Capacitor } from "@capacitor/core";
import { Preferences } from "@capacitor/preferences";

export const KEPT_KEYS = ["pulsestudio-tunes", "pulsestudio-learner", "pulsestudio-song", "pulsestudio-five", "pulsestudio-feel-beat", "pulsestudio-reminder"];

export function readKept(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeKept(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // Storage can be full or blocked. On the iPhone the copy below still lands.
  }
  if (!Capacitor.isNativePlatform()) return;
  void (value === null ? Preferences.remove({ key }) : Preferences.set({ key, value })).catch(() => {});
}

let restoring: Promise<void> | null = null;
/** Wait for this before the first screen. */
export const restoreKept = () => (restoring ??= restore());

async function restore(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  await Promise.all(
    KEPT_KEYS.map(async (key) => {
      try {
        const { value } = await Preferences.get({ key });
        const here = localStorage.getItem(key);
        if (value !== null && value !== here) localStorage.setItem(key, value);
        else if (value === null && here !== null) await Preferences.set({ key, value: here });
      } catch {
        // Carry on with whatever the web view still has.
      }
    })
  );
}
