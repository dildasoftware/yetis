import type { Role } from '../components/RoleSwitch';

/** Adresten hangi rolün ekranında olunduğunu bulur; başlangıç ve A4 için null. */
export function roleFromPath(pathname: string): Role | null {
  if (pathname.startsWith('/teacher') || pathname.startsWith('/eval')) return 'teacher';
  if (pathname.startsWith('/student')) return 'student';
  if (pathname.startsWith('/parent')) return 'parent';
  return null;
}
