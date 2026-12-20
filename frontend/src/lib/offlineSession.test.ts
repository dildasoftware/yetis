import { afterEach, expect, it, vi } from 'vitest';
import {
  accountGeneration,
  changeAccount,
  offlineStudent,
  rememberStudent,
} from './offlineSession';

afterEach(() => {
  sessionStorage.clear();
  localStorage.clear();
  vi.useRealTimers();
});

it('expires access at the deadline supplied by the authenticated session', () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-14T08:00:00Z'));
  const until = Date.now() / 1000 + 10;
  rememberStudent({ role: 'student', student_id: 'S6A-01', offline_until: until, setup: false });
  expect(offlineStudent()?.student).toBe('S6A-01');
  vi.advanceTimersByTime(10000);
  expect(offlineStudent()).toBeNull();
});

it('revokes the saved grant on account switches, sign-out and feature disablement', () => {
  const session = {
    role: 'student' as const,
    student_id: 'S6A-01',
    offline_until: Date.now() / 1000 + 60,
    setup: false,
  };
  rememberStudent(session);
  localStorage.setItem(accountGeneration, 'other-tab-login');
  expect(offlineStudent()).toBeNull();
  rememberStudent(session);
  changeAccount();
  expect(offlineStudent()).toBeNull();
  rememberStudent(session);
  rememberStudent({ ...session, offline_until: undefined });
  expect(offlineStudent()).toBeNull();
});
