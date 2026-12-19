import { NavLink } from 'react-router-dom';
import { DEMO_STUDENT_ID } from '../lib/demo';
import { strings } from '../lib/strings';
import styles from './RoleSwitch.module.css';

export type Role = 'teacher' | 'student' | 'parent';

const ROLES: { role: Role; to: string; label: string }[] = [
  { role: 'teacher', to: '/teacher', label: strings.roles.teacher },
  { role: 'student', to: `/student/${DEMO_STUDENT_ID}`, label: strings.roles.student },
  { role: 'parent', to: '/parent', label: strings.roles.parent },
];

/** Jüri demosunda ekranlar arası geçiş (tasarım kararı 3). */
export function RoleSwitch({ current }: { current: Role | null }) {
  return (
    <nav aria-label={strings.roles.label} className={styles.switch}>
      {ROLES.map(({ role, to, label }) => (
        <NavLink
          key={role}
          to={to}
          className={`${styles.item} ${current === role ? styles.active : ''}`}
          aria-current={current === role ? 'page' : undefined}
        >
          {label}
        </NavLink>
      ))}
    </nav>
  );
}
