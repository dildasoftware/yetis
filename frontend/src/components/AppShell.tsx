import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { getHealth } from '../api/client';
import { useApi } from '../hooks/useApi';
import { DEMO_CLASS_ID, DEMO_STUDENT_ID, formatLongDate, lessonDateFromQuery } from '../lib/demo';
import { roleFromPath } from '../lib/roles';
import { strings } from '../lib/strings';
import styles from './AppShell.module.css';
import { Logo } from './Logo';
import { ModeIndicator } from './ModeBadge';
import { ReadingControls } from './ReadingControls';
import { ScienceChatbot } from './ScienceChatbot';
import { ChatLauncherSlot } from './ChatLauncherSlot';
import { useContext, useEffect, useState } from 'react';
import { logoutTeacher } from '../api/client';
import { configureOffline, flushAnswers } from '../lib/offlineQueue';
import { SchoolIdentity, schoolHome } from '../lib/schoolSession';

interface NavItem {
  to: string;
  label: string;
  icon:
    | 'today'
    | 'review'
    | 'board'
    | 'warmup'
    | 'ladder'
    | 'chart'
    | 'lessons'
    | 'courses'
    | 'lab'
    | 'journey'
    | 'message';
  end?: boolean;
}

const ICONS: Record<NavItem['icon'], string> = {
  today: 'M4 6 h16 v12 H4 z M4 10 h16 M9 3 v3 M15 3 v3',
  review: 'M12 7 v6 M12 17 h.01',
  board: 'M5 13 l4 4 l10 -10',
  warmup: 'M13 3 L5 14 h6 l-1 7 l9 -11 h-6 z',
  ladder: 'M12 12 a4 4 0 1 0 0 -8 a4 4 0 0 0 0 8 M5 20 c0 -4 3 -6 7 -6 s7 2 7 6',
  chart: 'M5 20 V13 M11 20 V6 M17 20 V10 M21 20 V3',
  lessons: 'M4 6 h16 M4 12 h16 M4 18 h10',
  courses: 'M4 5 h7 v15 H4 z M13 5 h7 v15 h-7 z',
  lab: 'M9 3 h6 M10 3 v6 l-5 9 a2 2 0 0 0 1.7 3 h10.6 a2 2 0 0 0 1.7 -3 l-5 -9 v-6 M7.5 16 h9',
  journey: 'M12 3 l2.5 5.5 L20 11 l-5.5 2.5 L12 19 l-2.5 -5.5 L4 11 l5.5 -2.5 z',
  message: 'M4 5 h16 v11 H9 l-5 4 z',
};

function NavIcon({ name }: { name: NavItem['icon'] }) {
  return (
    <span className={`${styles.icon} ${styles[`icon_${name}`]}`} aria-hidden="true">
      <svg width="17" height="17" viewBox="0 0 24 24" focusable="false">
        <path
          d={ICONS[name]}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

function studentIdFromPath(pathname: string): string {
  const match = /^\/student\/([^/]+)/.exec(pathname);
  return match ? decodeURIComponent(match[1]) : DEMO_STUDENT_ID;
}

function teacherNavItems(flags: Record<string, boolean>): NavItem[] {
  const items: NavItem[] = [
    { to: '/teacher', label: strings.nav.today, icon: 'today', end: true },
    { to: '/teacher#lessons-title', label: strings.nav.review, icon: 'review' },
    { to: '/teacher/dashboard', label: strings.nav.dashboard, icon: 'board' },
    { to: '/teacher/davetler', label: strings.login.inviteTitle, icon: 'ladder' },
  ];
  if (flags.warmup) {
    items.push({
      to: `/teacher/warmup/${DEMO_CLASS_ID}/MATH`,
      label: strings.nav.warmup,
      icon: 'warmup',
    });
  }
  if (flags.ladder) {
    items.push({
      to: '/teacher/dashboard#catchup',
      label: strings.nav.ladder,
      icon: 'ladder',
    });
  }
  items.push({ to: '/lab', label: strings.nav.fenlab, icon: 'lab' });
  items.push({ to: '/eval', label: strings.nav.eval, icon: 'chart' });
  return items;
}

function studentNavItems(studentId: string, flags: Record<string, boolean>): NavItem[] {
  const base = `/student/${encodeURIComponent(studentId)}`;
  const items: NavItem[] = [
    { to: base, label: strings.nav.myLessons, icon: 'lessons', end: true },
    { to: `${base}/lessons`, label: strings.nav.courses, icon: 'courses' },
    { to: `${base}/lab`, label: strings.nav.fenlab, icon: 'lab' },
  ];
  if (flags.journey) {
    items.push({ to: `${base}/journey`, label: strings.nav.journey, icon: 'journey' });
  }
  return items;
}

function RoleNav({ flags }: { flags: Record<string, boolean> }) {
  const { pathname } = useLocation();
  const items = teacherNavItems(flags);
  return (
    <nav aria-label={strings.nav.label} className={styles.nav}>
      {items.map((item) => {
        const isReview = item.icon === 'review' && pathname.startsWith('/teacher/package/');
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `${styles.navItem} ${(isActive && !item.to.includes('#')) || isReview ? styles.navActive : ''}`
            }
          >
            <NavIcon name={item.icon} />
            <span className={styles.navLabel}>{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}

function StudentNav({ studentId, flags }: { studentId: string; flags: Record<string, boolean> }) {
  const items = studentNavItems(studentId, flags);
  return (
    <nav aria-label={strings.nav.label} className={styles.studentNav}>
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          className={({ isActive }) =>
            `${styles.studentNavItem} ${isActive ? styles.studentNavActive : ''}`
          }
        >
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}

/** Üst çubuk + öğretmen için koyu lacivert yan menü + öğrenci için sade ortaokul üst menüsü. */
export function AppShell() {
  const identity = useContext(SchoolIdentity);
  const [exitError, setExitError] = useState(false);
  const home = identity ? schoolHome(identity) : '/';
  async function signOut() {
    try {
      await logoutTeacher();
      if (navigator.onLine) window.location.replace('/');
    } catch {
      setExitError(true);
    }
  }
  const { state, retry } = useApi(getHealth, []);
  const offline = state.status === 'ready' ? Boolean(state.data.features.offline) : undefined;
  const student = identity?.role === 'student' ? identity.student_id : null;
  useEffect(() => {
    if (offline === false) void configureOffline(false).catch(() => {});
    if (!student || offline !== true) return;
    const sync = () => {
      void configureOffline(true)
        .then(async (ok) => {
          if (ok) await flushAnswers(student);
        })
        .catch(() => {});
    };
    sync();
    window.addEventListener('online', sync);
    const interval = window.setInterval(sync, 30000);
    return () => {
      window.removeEventListener('online', sync);
      window.clearInterval(interval);
    };
  }, [student, offline]);
  useEffect(() => {
    window.addEventListener('online', retry);
    return () => window.removeEventListener('online', retry);
  }, [retry]);
  const flags = state.status === 'ready' ? state.data.features : {};
  const { pathname, search } = useLocation();
  const [chatSlot, setChatSlot] = useState<HTMLDivElement | null>(null);
  const role = roleFromPath(pathname);
  const hasSideNav = role === 'teacher';
  const isHome = pathname === '/';
  const isStudent = role === 'student';
  const studentId = studentIdFromPath(pathname);

  return (
    <div
      className={`${styles.shell} ${hasSideNav ? styles.withNav : ''} ${isStudent ? styles.studentShell : ''} ${isHome ? styles.homeShell : ''}`}
    >
      <a className={styles.skip} href="#main">
        {strings.app.skipToContent}
      </a>
      <header className={styles.topbar}>
        {hasSideNav ? (
          <span className={styles.topDate}>
            {formatLongDate(lessonDateFromQuery(new URLSearchParams(search)))}
          </span>
        ) : null}
        {!isHome ? (
          <Link to={home} className={styles.brand}>
            <Logo withName name={strings.app.name} size={36} />
          </Link>
        ) : null}
        {isStudent ? <StudentNav studentId={studentId} flags={flags} /> : null}
        <div className={styles.roles}>
          {identity?.role && (
            <>
              <span>{strings.roles[identity.role]}</span>{' '}
              <button type="button" onClick={signOut}>
                {strings.login.exit}
              </button>
            </>
          )}
          {exitError && <span role="alert">{strings.login.exitError}</span>}
        </div>
        <div className={styles.tools}>
          {isStudent ? <ReadingControls /> : null}
          {!hasSideNav && !isHome && !isStudent ? <ModeIndicator state={state} /> : null}
        </div>
      </header>
      {hasSideNav && role ? (
        <aside className={styles.side}>
          <Link className={styles.sideBrand} to={home}>
            <Logo withName name={strings.app.name} size={36} />
          </Link>
          <RoleNav flags={flags} />
          <div className={styles.schoolCard}>
            <p className={styles.schoolName}>{strings.app.schoolLine}</p>
            <p className={styles.schoolMeta}>{strings.design.schoolMeta}</p>
            <div className={styles.schoolMode}>
              <ModeIndicator state={state} />
            </div>
          </div>
        </aside>
      ) : null}
      <main id="main" className={styles.main} tabIndex={-1}>
        <ChatLauncherSlot.Provider value={isStudent ? setChatSlot : null}>
          <Outlet context={flags} />
        </ChatLauncherSlot.Provider>
        {identity?.role === 'student' || identity?.role === 'teacher' ? (
          <ScienceChatbot hasBottomNav={hasSideNav} slot={chatSlot} />
        ) : null}
      </main>
    </div>
  );
}
