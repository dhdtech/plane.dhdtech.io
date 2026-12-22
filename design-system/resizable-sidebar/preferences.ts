/**
 * Same-browser preference storage for navigation components. Storage is hostile input: a missing key is
 * "no preference", while an unreadable, corrupt or unwritable store reports `failed` so the caller can
 * fall back to defaults and announce a non-blocking notice (FR-10).
 */

export interface PreferenceRead<T> {
  value: T | null;
  failed: boolean;
}

/**
 * Read one JSON preference and accept it only when the validator returns a value.
 *
 * @param key - The declared storage key.
 * @param validate - Pure validator returning the accepted value or null.
 * @returns The accepted value (or null) and whether storage failed.
 */
export function readPreference<T>(key: string, validate: (raw: unknown) => T | null): PreferenceRead<T> {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
    return { value: null, failed: false };
  }
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return { value: null, failed: false };
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw) as unknown;
    } catch {
      return { value: null, failed: true };
    }
    const value = validate(parsed);
    return value === null ? { value: null, failed: true } : { value, failed: false };
  } catch {
    return { value: null, failed: true };
  }
}

/**
 * Write one JSON preference.
 *
 * @param key - The declared storage key.
 * @param value - JSON-serializable preference value.
 * @returns Whether the write succeeded.
 */
export function writePreference(key: string, value: unknown): boolean {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') return false;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/**
 * Remove one preference, ignoring an unavailable store.
 *
 * @param key - The declared storage key.
 * @returns Nothing.
 */
export function clearPreference(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    /* a blocked store is not an error; defaults apply */
  }
}
