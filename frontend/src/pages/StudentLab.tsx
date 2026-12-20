import type { KeyboardEvent } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { FenLabFrame } from '../components/FenLabFrame';
import { IconArrowLeft, IconLab } from '../components/Icons';
import { DEMO_STUDENT_ID } from '../lib/demo';
import { FENLAB_EXPERIMENTS, findFenLabExperiment, type FenLabExperiment } from '../lib/fenlab';
import { strings } from '../lib/strings';
import styles from './StudentLab.module.css';

const s = strings.pages.studentLab;
const DEFAULT_EXPERIMENT = FENLAB_EXPERIMENTS[0];

export default function StudentLab() {
  const { id = DEMO_STUDENT_ID } = useParams();
  const studentId = id || DEMO_STUDENT_ID;
  const [searchParams, setSearchParams] = useSearchParams();
  const activeExperiment: FenLabExperiment =
    findFenLabExperiment(searchParams.get('exp')) ?? DEFAULT_EXPERIMENT;
  const activeIndex = FENLAB_EXPERIMENTS.findIndex((exp) => exp.id === activeExperiment.id);

  const selectExperiment = (expId: FenLabExperiment['id']) => {
    const next = new URLSearchParams(searchParams);
    next.set('exp', expId);
    setSearchParams(next, { replace: true });
  };

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let targetIndex: number | null = null;
    if (event.key === 'ArrowRight') targetIndex = (index + 1) % FENLAB_EXPERIMENTS.length;
    else if (event.key === 'ArrowLeft')
      targetIndex = (index - 1 + FENLAB_EXPERIMENTS.length) % FENLAB_EXPERIMENTS.length;
    else if (event.key === 'Home') targetIndex = 0;
    else if (event.key === 'End') targetIndex = FENLAB_EXPERIMENTS.length - 1;

    if (targetIndex === null) return;
    event.preventDefault();
    const target = FENLAB_EXPERIMENTS[targetIndex];
    selectExperiment(target.id);
    const nextButton = document.getElementById(`fenlab-tab-${target.id}`);
    nextButton?.focus();
  };

  const studentBase = `/student/${encodeURIComponent(studentId)}`;

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerTop}>
          <nav className={styles.backLinks} aria-label={strings.nav.label}>
            <Link className={styles.backLink} to={`${studentBase}/lessons`}>
              <IconArrowLeft size={15} />
              <span>{s.backToLessons}</span>
            </Link>
            <Link className={styles.backLink} to={studentBase}>
              <IconArrowLeft size={15} />
              <span>{s.backToCatchup}</span>
            </Link>
          </nav>
          <span className={styles.eyebrow}>{s.eyebrow}</span>
        </div>

        <div className={styles.headerCopy}>
          <h1 className={styles.title}>{s.title}</h1>
          <p className={styles.lead}>{s.lead}</p>
        </div>
      </header>

      <div className={styles.selector} role="tablist" aria-label={s.selectorLabel}>
        {FENLAB_EXPERIMENTS.map((exp, index) => {
          const isSelected = index === activeIndex;
          return (
            <button
              key={exp.id}
              id={`fenlab-tab-${exp.id}`}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls="fenlab-panel"
              tabIndex={isSelected ? 0 : -1}
              className={`${styles.expBtn} ${isSelected ? styles.expBtnActive : ''}`}
              onClick={() => selectExperiment(exp.id)}
              onKeyDown={(e) => handleTabKeyDown(e, index)}
            >
              <span className={styles.expTitleRow}>
                <IconLab size={15} />
                <span className={styles.expTitle}>{exp.title}</span>
              </span>
              <span className={styles.expGrade}>{exp.grade}</span>
            </button>
          );
        })}
      </div>

      <div id="fenlab-panel" role="tabpanel" aria-labelledby={`fenlab-tab-${activeExperiment.id}`}>
        <FenLabFrame experiment={activeExperiment} />
      </div>
    </div>
  );
}
