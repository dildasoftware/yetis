import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useParams, useLocation } from 'react-router-dom';
import {
  ApiError,
  NETWORK_ERROR,
  enrollTeacher,
  getSchoolSession,
  loginSchool,
  request,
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
function entryError(err: unknown) {
  if (!(err instanceof ApiError)) return copy.serviceError;
  if (err.code === NETWORK_ERROR) return copy.serverHelp;
  if (err.status === 401) return copy.invalid;
  if (err.status === 403) return copy.forbiddenLogin;
  if (err.status === 429) return copy.limited;
  return err.status >= 500 ? copy.serviceError : err.message;
}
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

function Credentials({
  role,
  setup,
  quickDemo,
}: {
  role: SchoolRole;
  setup: boolean;
  quickDemo: boolean;
}) {
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [pin, setPin] = useState('');
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [enrolled, setEnrolled] = useState(false);
  const first = role === 'teacher' && setup && !enrolled;
  async function signIn(studentCode: string, enteredPin: string, enroll: boolean) {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      if (enroll) {
        await enrollTeacher(enteredPin);
        setEnrolled(true);
      }
      const session = await loginSchool(role, studentCode, enteredPin);
      navigate(schoolHome(session), { replace: true });
    } catch (err) {
      setError(entryError(err));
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
      {quickDemo && (
        <aside className={styles.demoHelp}>
          <strong>{copy.demoTitle}</strong>
          <p>{copy.demoEnterHelp}</p>
          <button
            type="button"
            disabled={busy}
            onClick={() => void signIn(role === 'teacher' ? '' : '1', '1', false)}
          >
            {busy ? copy.busy : copy.demoEnter}
          </button>
        </aside>
      )}
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void signIn(code.trim(), pin, first);
        }}
      >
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
            minLength={quickDemo ? 1 : 6}
            maxLength={128}
            required
            value={pin}
            onChange={(e) => setPin(e.target.value)}
          />
          <button type="button" aria-pressed={visible} onClick={() => setVisible(!visible)}>
            {visible ? copy.hide : copy.show}
          </button>
        </div>
        <button className={styles.submit} disabled={busy}>
          {busy ? copy.busy : copy.submit} <span aria-hidden="true">→</span>
        </button>
        {!quickDemo && (
          <small>
            {first ? copy.teacherSetup : role === 'teacher' ? copy.teacherHelp : copy.memberHelp}
          </small>
        )}
      </form>
    </>
  );
}

function Register({ demo }: { demo: boolean }) {
  const [invite, setInvite] = useState('');
  const publicInvite = demo && invite.trim() === '1';
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [account, setAccount] = useState<{ role: 'student' | 'parent'; student_id: string } | null>(
    null,
  );
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const pin = String(data.get('pin'));
    if (pin !== data.get('repeat')) {
      setError(copy.mismatch);
      return;
    }
    setError('');
    setBusy(true);
    try {
      const result = await request<{ role: 'student' | 'parent'; student_id: string }>(
        'POST',
        '/auth/register',
        {
          invite: invite.trim(),
          pin,
          ...(publicInvite ? { demo_role: data.get('demoRole') } : {}),
        },
      );
      setAccount(result);
    } catch (err) {
      setError(entryError(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Link className={styles.back} to="/">
        ← {copy.back}
      </Link>
      <h1>{account ? copy.activated : copy.register}</h1>
      {account ? (
        <>
          <p>
            {copy[account.role]} · {copy.code} <strong>{account.student_id}</strong>
          </p>
          <Link className={styles.registerLink} to={loginPaths[account.role]}>
            {copy.enterAccount} →
          </Link>
        </>
      ) : (
        <>
          <p>{copy.registerHelp}</p>
          <form onSubmit={submit}>
            <label>
              {copy.inviteLabel}
              <input
                name="invite"
                required
                maxLength={128}
                autoComplete="off"
                spellCheck={false}
                value={invite}
                onChange={(e) => setInvite(e.target.value)}
              />
            </label>
            {publicInvite && (
              <label>
                {copy.inviteRole}
                <select name="demoRole">
                  <option value="student">{copy.inviteStudent}</option>
                  <option value="parent">{copy.inviteParent}</option>
                </select>
              </label>
            )}
            <label>
              {copy.newPin}
              <input
                name="pin"
                type="password"
                required
                minLength={6}
                maxLength={128}
                autoComplete="new-password"
                aria-describedby="pin-help"
              />
            </label>
            <small id="pin-help">{copy.pinHint}</small>
            <label>
              {copy.pinRepeat}
              <input
                name="repeat"
                type="password"
                required
                minLength={6}
                maxLength={128}
                autoComplete="new-password"
              />
            </label>
            {error && (
              <p className={styles.error} role="alert">
                {error}
              </p>
            )}
            <button className={styles.submit} disabled={busy}>
              {copy.register}
            </button>
            {demo && (
              <aside className={styles.demoHelp}>
                <strong>{copy.demoTitle}</strong>
                <p>{copy.demoRegister}</p>
                <button type="button" onClick={() => setInvite('1')}>
                  {copy.demoFill}
                </button>
              </aside>
            )}
          </form>
        </>
      )}
    </>
  );
}

export default function Login() {
  const { kind } = useParams();
  const registration = useLocation().pathname === '/kayit';
  const role = roles.find((r) => loginPaths[r] === '/giris/' + kind);
  const { state, retry } = useApi(getSchoolSession, []);
  const needsHttps = state.status === 'ready' && state.data.secure_entry_required;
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
          {state.status === 'error' && (
            <div role="alert" className={styles.demoHelp}>
              <p>{copy.serverHelp}</p>
              <button type="button" onClick={retry}>
                {copy.retryConnection}
              </button>
            </div>
          )}
          {needsHttps ? (
            <div role="status">
              <h1>{copy.secureTitle}</h1>
              <p>{copy.secureHelp}</p>
            </div>
          ) : registration ? (
            <Register demo={state.status === 'ready' && state.data.demo_registration === true} />
          ) : role ? (
            <Credentials
              key={role}
              role={role}
              setup={state.status === 'ready' && state.data.setup}
              quickDemo={state.status === 'ready' && state.data.quick_demo === true}
            />
          ) : (
            <>
              <h1>{copy.choose}</h1>
              {state.status === 'ready' && state.data.quick_demo ? (
                <p className={styles.demoEntry}>
                  <strong>{copy.demoTitle}</strong> · {copy.demoChoose}
                </p>
              ) : (
                <p>{copy.lead}</p>
              )}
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
          {!registration && !needsHttps && (
            <Link className={styles.registerLink} to="/kayit">
              {role === 'teacher' ? copy.familyRegistration : copy.register} →
            </Link>
          )}
        </section>
      </div>
      <footer className={styles.footer}>
        <div>
          <strong>{copy.resources}</strong>
          <small>{copy.portals}</small>
        </div>
        <a href="https://www.eba.gov.tr/" target="_blank" rel="noopener noreferrer">
          {copy.officialSites[0]} ↗
        </a>
        <a href="https://e-okul.meb.gov.tr/" target="_blank" rel="noopener noreferrer">
          {copy.officialSites[1]} ↗
        </a>
        <a href="https://www.meb.gov.tr/" target="_blank" rel="noopener noreferrer">
          {copy.officialSites[2]} ↗
        </a>
      </footer>
    </main>
  );
}
