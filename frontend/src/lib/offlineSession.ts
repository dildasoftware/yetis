import type { SchoolSession } from '../api/client';

// Session storage limits offline access to a previously verified browser tab.
// The generation invalidates older tabs when a shared browser switches accounts.
export const accountGeneration = 'yetis.account.generation';
const grant = 'yetis.offline.grant';
const logoutPending = 'yetis.offline.signout';
export function pendingSignOut() {
  try {
    return localStorage.getItem(logoutPending) === '1';
  } catch {
    return false;
  }
}
export function deferSignOut() {
  localStorage.setItem(logoutPending, '1');
  changeAccount();
}
export function finishSignOut() {
  try {
    localStorage.removeItem(logoutPending);
  } catch {
    /* Storage is optional online. */
  }
}
export function changeAccount() {
  try {
    sessionStorage.removeItem(grant);
    localStorage.setItem(accountGeneration, crypto.randomUUID());
  } catch {
    /* Storage may be unavailable. Online login still works. */
  }
}
export function rememberStudent(session: SchoolSession) {
  try {
    if (
      pendingSignOut() ||
      session.role !== 'student' ||
      !session.student_id ||
      !session.offline_until
    ) {
      sessionStorage.removeItem(grant);
      return;
    }
    const generation = localStorage.getItem(accountGeneration) ?? crypto.randomUUID();
    localStorage.setItem(accountGeneration, generation);
    sessionStorage.setItem(
      grant,
      JSON.stringify({ student: session.student_id, until: session.offline_until, generation }),
    );
  } catch {
    /* No offline access without local storage. */
  }
}
export function offlineStudent(): { student: string; until: number } | null {
  try {
    const value = JSON.parse(sessionStorage.getItem(grant) ?? 'null');
    if (
      value &&
      !pendingSignOut() &&
      typeof value.student === 'string' &&
      Number.isFinite(value.until) &&
      value.until * 1000 > Date.now() &&
      value.generation === localStorage.getItem(accountGeneration)
    )
      return value;
  } catch {
    /* Treat a missing or outdated grant as signed out. */
  }
  return null;
}
