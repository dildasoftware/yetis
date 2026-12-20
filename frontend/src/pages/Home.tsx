import { Link } from 'react-router-dom';
import { IconLab, IconMath, IconScience, IconSocial, IconTurkish } from '../components/Icons';
import { Logo } from '../components/Logo';
import { Mascot } from '../components/Mascot';
import { StateMark } from '../components/StateMark';
import { DEMO_STUDENT_ID } from '../lib/demo';
import { strings } from '../lib/strings';
import styles from './Home.module.css';

const home = strings.pages.home;

function SubjectIcon({ id }: { id: 'math' | 'sci' | 'tur' | 'soc' }) {
  if (id === 'math') return <IconMath size={20} />;
  if (id === 'sci') return <IconScience size={20} />;
  if (id === 'tur') return <IconTurkish size={20} />;
  return <IconSocial size={20} />;
}

const SUBJECT_SWATCHES = [
  { key: 'math', label: home.subjectItems.math },
  { key: 'sci', label: home.subjectItems.sci },
  { key: 'tur', label: home.subjectItems.tur },
  { key: 'soc', label: home.subjectItems.soc },
] as const;

const STATE_ITEMS = [
  { state: 'not_started', label: strings.status.progress.not_started },
  { state: 'in_progress', label: strings.status.progress.in_progress },
  { state: 'done', label: strings.status.progress.done },
  { state: 'stuck', label: strings.status.progress.stuck },
  { state: 'guidance', label: strings.status.progress.guidance },
] as const;

export default function Home() {
  return (
    <div className={styles.page}>
      <div className={styles.topGrid}>
        <section className={styles.hero} aria-labelledby="page-title">
          <div className={styles.heroMeta}>
            <Logo size={36} withName name={strings.app.name} />
            <span className={styles.designTag}>{strings.design.designTag}</span>
          </div>
          <h1 id="page-title" className={styles.title}>
            <span>{home.titleStart} </span>
            <span className={styles.accent}>{home.titleAccent}</span>
          </h1>
          <p className={styles.lead}>{home.lead}</p>
          <div className={styles.ctaRow}>
            <Link to={`/student/${DEMO_STUDENT_ID}`} className={styles.ctaSun}>
              {home.studentCta}
            </Link>
            <Link to="/teacher" className={styles.ctaLight}>
              {home.teacherCta}
            </Link>
            <Link to={`/student/${DEMO_STUDENT_ID}/lab`} className={styles.ctaLab}>
              <IconLab size={18} />
              <span>{home.labCta}</span>
            </Link>
          </div>
        </section>

        <section className={styles.mascotCard} aria-label={strings.design.maskot}>
          <Mascot size={156} variant="turtle" />
          <h2 className={styles.mascotTitle}>{strings.design.maskot}</h2>
          <p className={styles.mascotDesc}>{strings.design.maskotDesc}</p>
        </section>
      </div>

      <div className={styles.midGrid}>
        <section className={styles.subjectsCard} aria-labelledby="subjects-title">
          <h2 id="subjects-title" className={styles.cardTitle}>
            {home.subjectsTitle}
          </h2>
          <ul className={styles.subjectList}>
            {SUBJECT_SWATCHES.map((item) => (
              <li key={item.key} className={styles.subjectPill} data-subject={item.key}>
                <span className={styles.subjectIcon} aria-hidden="true">
                  <SubjectIcon id={item.key} />
                </span>
                <span>{item.label}</span>
              </li>
            ))}
          </ul>
          <p className={styles.note}>{home.subjectsNote}</p>
        </section>

        <section className={styles.statesCard} aria-labelledby="states-title">
          <h2 id="states-title" className={styles.statesTitle}>
            {home.statesTitle}
          </h2>
          <ul className={styles.stateList}>
            {STATE_ITEMS.map((item) => (
              <li key={item.state} className={styles.stateItem}>
                <StateMark state={item.state} size={48} surface="dark" />
                <span>{item.label}</span>
              </li>
            ))}
          </ul>
          <p className={styles.statesNote}>{home.statesNote}</p>
        </section>
      </div>

      <section className={styles.principlesSection} aria-labelledby="principles-title">
        <h2 id="principles-title" className={styles.sectionTitle}>
          {home.principlesTitle}
        </h2>
        <div className={styles.principlesGrid}>
          {home.principles.map((item) => (
            <article key={item.title} className={styles.principleCard} data-tone={item.tone}>
              <h3>{item.title}</h3>
              <p>{item.body}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
