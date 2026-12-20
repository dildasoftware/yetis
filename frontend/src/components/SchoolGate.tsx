import { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { getSchoolSession } from '../api/client';
import { useApi } from '../hooks/useApi';
import { SchoolIdentity, schoolHome } from '../lib/schoolSession';
import { ErrorState, LoadingState } from './StateViews';

export function SchoolGate() {
  const { pathname, key } = useLocation();
  const { state, retry } = useApi(getSchoolSession, [key]);
  useEffect(() => {
    window.addEventListener('yetis-session-change', retry);
    return () => window.removeEventListener('yetis-session-change', retry);
  }, [retry]);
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
