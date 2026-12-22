const KEY = "flatops:last-flat";

/** The flat this browser opened last. Storage can be blocked, so failures are ignored. */
export function getLastFlat() {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function setLastFlat(id: string) {
  try {
    localStorage.setItem(KEY, id);
  } catch {}
}
