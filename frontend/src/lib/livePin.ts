const key = 'yetis.livePin';
export function readLivePin() {
  try {
    return sessionStorage.getItem(key) ?? '';
  } catch {
    return '';
  }
}
export function storeLivePin(value: string) {
  if (value) sessionStorage.setItem(key, value);
  else sessionStorage.removeItem(key);
}
