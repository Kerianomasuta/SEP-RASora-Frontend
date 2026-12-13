/**
 * Keeps the demo's state in localStorage so a reload does not lose work.
 * Bump the version when the stored shape changes; old data is then ignored.
 */
const KEY = "rasora:state:v1";

export function loadState<T>(): Partial<T> | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? (parsed as Partial<T>) : null;
  } catch {
    return null;
  }
}

export function saveState<T>(state: T): boolean {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
    return true;
  } catch {
    // Full or blocked storage: the app keeps working, only without saving.
    return false;
  }
}

export function clearState() {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // Nothing to clear.
  }
}
