import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { DEMO_STUDENT_ID } from '../lib/demo';
import { strings } from '../lib/strings';
import styles from './AppShell.module.css';
import { Logo } from './Logo';
import { getHealth } from '../api/client';
import { useApi } from '../hooks/useApi';
import { DEMO_CLASS_ID } from '../lib/demo';
import { ModeIndicator } from './ModeBadge';
import { ReadingControls } from './ReadingControls';
import { RoleSwitch, type Role } from './RoleSwitch';
import { roleFromPath } from '../lib/roles';
import { useEffect } from 'react';
import { configureOffline, flushAnswers, offlineEnabled } from '../lib/offlineQueue';

interface NavItem {
  to: string;
  label: string;
  icon: 'today' | 'board' | 'chart' | 'lessons' | 'message';
  end?: boolean;
}

const NAV: Record<Role, NavItem[]> = {
  teacher: [
    { to: '/teacher', label: strings.nav.today, icon: 'today', end: true },
    { to: '/teacher/dashboard', label: strings.nav.dashboard, icon: 'board' },
    { to: '/eval', label: strings.nav.eval, icon: 'chart' },
  ],
  student: [{ to: `/student/${DEMO_STUDENT_ID}`, label: strings.nav.myLessons, icon: 'lessons' }],
  parent: [{ to: '/parent', label: strings.nav.parentMessage, icon: 'message' }],
};

const ICONS: Record<NavItem['icon'], string> = {
  today: 'M3 5 h18 v16 H3 z M3 10 h18 M8 3 v4 M16 3 v4',
  board: 'M4 12 l5 5 l11 -11',
  chart: 'M4 20 V12 M10 20 V6 M16 20 V14 M22 20 V3',
  lessons: 'M4 5 h7 v15 H4 z M13 5 h7 v15 h-7 z',
  message: 'M4 5 h16 v11 H9 l-5 4 z',
};

function NavIcon({ name }: { name: NavItem['icon'] }) {
  return (
    <span className={`${styles.icon} ${styles[`icon_${name}`]}`} aria-hidden="true">
      <svg width="18" height="18" viewBox="0 0 24 24" focusable="false">
        <path
          d={ICONS[name]}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

function RoleNav({ role, warmup }: { role: Role; warmup?: boolean }) {
  const items: NavItem[] = [...NAV[role]];
  if (warmup)
    items.splice(2, 0, {
      to: '/teacher/warmup/' + DEMO_CLASS_ID + '/MATH',
      label: strings.nav.warmup,
      icon: 'lessons',
    });
  return (
    <nav aria-label={strings.nav.label} className={styles.nav}>
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navActive : ''}`}
        >
          <NavIcon name={item.icon} />
          <span>{item.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}

/** Üst çubuk + (öğretmen için) yan menü; 768 px altında yan menü alt gezintiye döner. */
export function AppShell() {
  const { state, retry } = useApi(getHealth, []);
  const flags = state.status === 'ready' ? state.data.features : {};
  const role = roleFromPath(useLocation().pathname);
  const hasSideNav = role === 'teacher';
  const offlineFlag = state.status === 'ready' ? !!flags.offline : undefined;
  useEffect(() => {
    if (offlineFlag === false && offlineEnabled()) void configureOffline(false).catch(() => {});
    if (role !== 'student') return;
    const sync = () => {
      void flushAnswers().catch(() => {});
    };
    if (offlineFlag)
      void configureOffline(true).then((ok) => {
        if (ok) sync();
      });
    window.addEventListener('online', retry);
    return () => window.removeEventListener('online', retry);
  }, [role, offlineFlag, retry]);
  return (
    <div className={`${styles.shell} ${hasSideNav ? styles.withNav : ''}`}>
      <a className={styles.skip} href="#main">
        {strings.app.skipToContent}
      </a>
      <header className={styles.topbar}>
        <Link to="/" className={styles.brand}>
          <Logo withName name={strings.app.name} />
        </Link>
        <div className={styles.roles}>
          <RoleSwitch current={role} />
        </div>
        <div className={styles.tools}>
          {role === 'student' ? <ReadingControls /> : null}
          <ModeIndicator state={state} />
        </div>
      </header>
      {hasSideNav && role ? (
        <aside className={styles.side}>
          <Link className={styles.sideBrand} to="/">
            <Logo withName name={strings.app.name} />
          </Link>
          <RoleNav role={role} warmup={flags.warmup} />
          <p className={styles.school}>{strings.app.schoolLine}</p>
        </aside>
      ) : null}
      <main id="main" className={styles.main} tabIndex={-1}>
        <Outlet context={flags} />
      </main>
    </div>
  );
}
