// Only the page number is retained, never the lesson content or the child's answers.
export function readPosition(key: string): number {
  try {
    const value = Number(sessionStorage.getItem(key));
    return Number.isSafeInteger(value) && value > 0 ? value : 0;
  } catch {
    return 0;
  }
}

export function writePosition(key: string, value: number) {
  try {
    if (value > 0) sessionStorage.setItem(key, String(value));
    else sessionStorage.removeItem(key);
  } catch {
    // Server-side question progress remains available without browser storage.
  }
}
