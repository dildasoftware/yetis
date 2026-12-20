import { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { getSchoolSession } from '../api/client';
import { useApi } from '../hooks/useApi';
import { SchoolIdentity, schoolHome } from '../lib/schoolSession';
import { ErrorState, LoadingState } from './StateViews';
import { accountGeneration, offlineStudent, rememberStudent } from '../lib/offlineSession';
import { networkFailure, offlineEnabled, savedCards, savedLesson } from '../lib/offlineQueue';

async function schoolSession(pathname: string) {
  try {
    const session = await getSchoolSession();
    rememberStudent(session);
    return session;
  } catch (error) {
    const owner = offlineStudent();
    if (!networkFailure(error) || !owner || !offlineEnabled()) throw error;
    const home = '/student/' + encodeURIComponent(owner.student);
    const route = /^\/student\/[^/]+\/package\/([^/]+)\/?$/.exec(pathname);
    const allowed =
      pathname === home
        ? (await savedCards(owner.student)).length > 0
        : pathname.startsWith(home + '/package/') &&
          route &&
          (await savedLesson(owner.student, decodeURIComponent(route[1])));
    if (!allowed) throw error;
    return {
      role: 'student' as const,
      student_id: owner.student,
      setup: false,
      offline_until: owner.until,
    };
  }
}

export function SchoolGate() {
  const { pathname, key } = useLocation();
  const { state, retry } = useApi(() => schoolSession(pathname), [key, pathname]);
  useEffect(() => {
    window.addEventListener('yetis-session-change', retry);
    window.addEventListener('online', retry);
    const switched = (event: StorageEvent) => {
      if (event.key === accountGeneration) retry();
    };
    window.addEventListener('storage', switched);
    return () => {
      window.removeEventListener('yetis-session-change', retry);
      window.removeEventListener('online', retry);
      window.removeEventListener('storage', switched);
    };
  }, [retry]);
  const until = state.status === 'ready' ? state.data.offline_until : undefined;
  useEffect(() => {
    if (!until) return;
    const timer = window.setTimeout(retry, Math.max(0, until * 1000 - Date.now()));
    return () => window.clearTimeout(timer);
  }, [until, retry]);
  if (state.status === 'loading') return <LoadingState />;
  if (state.status === 'error') return <ErrorState error={state.error} onRetry={retry} />;
  const session = state.data;
  if (!session.role) return <Navigate to="/" replace />;
  const home = schoolHome(session);
  if (session.role === 'student') {
    if (pathname === '/lab' || pathname === '/oyun')
      return <Navigate to={home + (pathname === '/lab' ? '/lab' : '/journey')} replace />;
    if (pathname !== home && !pathname.startsWith(home + '/') && !pathname.startsWith('/print/'))
      return <Navigate to={home} replace />;
  }
  if (session.role === 'parent' && pathname !== '/parent') return <Navigate to={home} replace />;
  return (
    <SchoolIdentity.Provider value={session}>
      <Outlet />
    </SchoolIdentity.Provider>
  );
}
