import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import {
  ApiError,
  enrollTeacher,
  getSchoolSession,
  loginSchool,
  type SchoolRole,
} from '../api/client';
import { Logo } from '../components/Logo';
import { Mascot } from '../components/Mascot';
import { useApi } from '../hooks/useApi';
import { loginPaths, schoolHome } from '../lib/schoolSession';
import { strings } from '../lib/strings';
import styles from './Login.module.css';

const copy = strings.login;
const roles: SchoolRole[] = ['student', 'teacher', 'parent'];
const icons = {
  student: 'm2 9 10-5 10 5-10 5L2 9Zm4 2v5c4 3 8 3 12 0v-5',
  teacher: 'M3 4h18v12H3z M12 16v4 M7 21l5-3 5 3 M7 9h6',
  parent: 'm2 11 10-8 10 8 M5 10v11h14V10 M10 21v-6h4v6',
};
function RoleIcon({ role }: { role: SchoolRole }) {
  return (
    <span className={styles.icon} data-role={role}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d={icons[role]} />
      </svg>
    </span>
  );
}

function Credentials({ role, setup }: { role: SchoolRole; setup: boolean }) {
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [pin, setPin] = useState('');
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [enrolled, setEnrolled] = useState(false);
  const first = role === 'teacher' && setup && !enrolled;
  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (first) {
        await enrollTeacher(pin);
        setEnrolled(true);
      }
      const session = await loginSchool(role, code.trim(), pin);
      navigate(schoolHome(session), { replace: true });
    } catch (err) {
      setError(
        err instanceof ApiError && err.status === 429
          ? copy.limited
          : err instanceof ApiError && err.status === 401
            ? copy.invalid
            : copy.offline,
      );
      setPin('');
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Link className={styles.back} to="/">
        ← {copy.back}
      </Link>
      <RoleIcon role={role} />
      <h1>{copy[role]}</h1>
      <p>{copy.descriptions[role]}</p>
      <form onSubmit={submit}>
        {role !== 'teacher' && (
          <label>
            {role === 'parent' ? copy.familyCode : copy.code}
            <input
              autoComplete="username"
              required
              maxLength={80}
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
          </label>
        )}
        <label htmlFor="school-pin">{copy.pin}</label>
        <div className={styles.pin}>
          <input
            id="school-pin"
            type={visible ? 'text' : 'password'}
            autoComplete={first ? 'new-password' : 'current-password'}
            minLength={6}
            maxLength={128}
            required
            value={pin}
            onChange={(e) => setPin(e.target.value)}
          />
          <button type="button" aria-pressed={visible} onClick={() => setVisible(!visible)}>
            {visible ? copy.hide : copy.show}
          </button>
        </div>
        {error && (
          <p role="alert" className={styles.error}>
            {error}
          </p>
        )}
        <button className={styles.submit} disabled={busy}>
          {busy ? copy.busy : copy.submit} <span aria-hidden="true">→</span>
        </button>
        <small>{first ? copy.teacherSetup : copy.help}</small>
      </form>
    </>
  );
}

export default function Login() {
  const { kind } = useParams();
  const role = roles.find((r) => loginPaths[r] === '/giris/' + kind);
  const { state } = useApi(getSchoolSession, []);
  if (kind && !role) return <Navigate to="/" replace />;
  if (state.status === 'ready' && state.data.role)
    return <Navigate to={schoolHome(state.data)} replace />;
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link to="/" aria-label={strings.app.name}>
          <Logo withName name={strings.app.name} />
        </Link>
        <Link to="/tanitim">
          {copy.about} <span aria-hidden="true">↗</span>
        </Link>
      </header>
      <div className={styles.layout}>
        <section className={styles.hero}>
          <h2>
            {copy.headline} <em>{copy.accent}</em>
          </h2>
          <p>{copy.intro}</p>
          <div className={styles.art} aria-hidden="true">
            <div className={styles.sheet}>
              <i />
              <i />
              <i />
            </div>
            <div className={styles.figure}>
              <Mascot size={148} variant="turtle" />
            </div>
            <b>✦</b>
          </div>
        </section>
        <section className={styles.panel}>
          {role ? (
            <Credentials
              key={role}
              role={role}
              setup={state.status === 'ready' && state.data.setup}
            />
          ) : (
            <>
              <h1>{copy.choose}</h1>
              <p>{copy.lead}</p>
              <nav className={styles.cards} aria-label={copy.choose}>
                {roles.map((r) => (
                  <Link to={loginPaths[r]} key={r}>
                    <RoleIcon role={r} />
                    <span>
                      <strong>{copy[r]}</strong>
                      <small>{copy.descriptions[r]}</small>
                    </span>
                    <b aria-hidden="true">→</b>
                  </Link>
                ))}
              </nav>
            </>
          )}
        </section>
      </div>
      <footer className={styles.footer}>
        <strong>{copy.resources}</strong>
        <a href="https://www.eba.gov.tr/" target="_blank" rel="noopener noreferrer">
          EBA ↗
        </a>
        <a href="https://e-okul.meb.gov.tr/" target="_blank" rel="noopener noreferrer">
          e-Okul ↗
        </a>
      </footer>
    </main>
  );
}
