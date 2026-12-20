import { createContext } from 'react';
import type { SchoolRole, SchoolSession } from '../api/client';

export const SchoolIdentity = createContext<SchoolSession | null>(null);
export const loginPaths: Record<SchoolRole, string> = {
  student: '/giris/ogrenci',
  teacher: '/giris/ogretmen',
  parent: '/giris/veli',
};
export function schoolHome(session: SchoolSession) {
  if (session.role === 'student' && session.student_id)
    return '/student/' + encodeURIComponent(session.student_id);
  if (session.role === 'parent') return '/parent';
  return session.role === 'teacher' ? '/teacher' : '/';
}
