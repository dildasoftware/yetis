import type { KeyboardEvent } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { FenLabFrame } from '../components/FenLabFrame';
import { IconArrowLeft, IconLab, IconMath } from '../components/Icons';
import { MathLabFrame } from '../components/MathLabFrame';
import { SimulationCard } from '../components/SimulationCard';
import { useOnline } from '../hooks/useOnline';
import { CATALOG_LINKS } from '../lib/curriculum';
import { DEMO_STUDENT_ID } from '../lib/demo';
import { FENLAB_EXPERIMENTS, findFenLabExperiment, type FenLabExperiment } from '../lib/fenlab';
import { MATHLAB_THEMES, findMathLabTheme, type MathLabItem } from '../lib/matlab';
import { strings } from '../lib/strings';
import styles from './StudentLab.module.css';

const s = strings.pages.studentLab;
const DEFAULT_EXPERIMENT = FENLAB_EXPERIMENTS[0];
const DEFAULT_MATH_THEME = MATHLAB_THEMES[0];

const phetLabs = CATALOG_LINKS.filter(
  (link) => link.kind === 'simulation_embed' && link.provider === 'PhET',
);
type LabTab = 'fen' | 'math' | 'phet';

export default function StudentLab() {
  const { id = DEMO_STUDENT_ID } = useParams();
  const studentId = id || DEMO_STUDENT_ID;
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get('tab');
  const activeTab: LabTab = tab === 'math' || tab === 'phet' ? tab : 'fen';
  const online = useOnline();
  const activePhet = phetLabs.find((link) => link.id === searchParams.get('exp')) ?? phetLabs[0];

  const activeExperiment: FenLabExperiment =
    findFenLabExperiment(searchParams.get('exp')) ?? DEFAULT_EXPERIMENT;
  const activeFenIndex = FENLAB_EXPERIMENTS.findIndex((exp) => exp.id === activeExperiment.id);

  const activeMathTheme: MathLabItem =
    findMathLabTheme(searchParams.get('exp')) ?? DEFAULT_MATH_THEME;
  const activeMathIndex = MATHLAB_THEMES.findIndex((item) => item.id === activeMathTheme.id);

  const selectLabTab = (nextTab: LabTab) => {
    const next = new URLSearchParams(searchParams);
    next.set('tab', nextTab);
    next.delete('exp');
    setSearchParams(next, { replace: true });
  };

  const selectExperiment = (expId: string) => {
    const next = new URLSearchParams(searchParams);
    next.set('exp', expId);
    setSearchParams(next, { replace: true });
  };

  const handleTabKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
    items: Array<{ id: string }>,
    idPrefix: string,
  ) => {
    let targetIndex: number | null = null;
    if (event.key === 'ArrowRight') targetIndex = (index + 1) % items.length;
    else if (event.key === 'ArrowLeft') targetIndex = (index - 1 + items.length) % items.length;
    else if (event.key === 'Home') targetIndex = 0;
    else if (event.key === 'End') targetIndex = items.length - 1;

    if (targetIndex === null) return;
    event.preventDefault();
    const target = items[targetIndex];
    selectExperiment(target.id);
    const nextButton = document.getElementById(`${idPrefix}-${target.id}`);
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

        <div className={styles.labTypeSwitcher} role="group" aria-label={s.labTypeLabel}>
          <button
            type="button"
            aria-pressed={activeTab === 'fen'}
            className={`${styles.labTypeBtn} ${activeTab === 'fen' ? styles.labTypeBtnActiveFen : ''}`}
            onClick={() => selectLabTab('fen')}
          >
            <IconLab size={16} />
            <span>{s.fenTab}</span>
          </button>
          <button
            type="button"
            aria-pressed={activeTab === 'math'}
            className={`${styles.labTypeBtn} ${activeTab === 'math' ? styles.labTypeBtnActiveMath : ''}`}
            onClick={() => selectLabTab('math')}
          >
            <IconMath size={16} />
            <span>{s.mathTab}</span>
          </button>
          <button
            type="button"
            aria-pressed={activeTab === 'phet'}
            className={`${styles.labTypeBtn} ${activeTab === 'phet' ? styles.labTypeBtnActiveFen : ''}`}
            onClick={() => selectLabTab('phet')}
          >
            <IconLab size={16} />
            <span>{s.phetTab}</span>
          </button>
        </div>
      </header>

      {activeTab === 'phet' ? (
        <section className={styles.header} aria-label={s.phetTab}>
          <label className={styles.phetSelector}>
            {s.phetSelect}
            <select
              value={activePhet.id}
              onChange={(event) => selectExperiment(event.target.value)}
            >
              {phetLabs.map((link) => (
                <option key={link.id} value={link.id}>
                  {link.title}
                </option>
              ))}
            </select>
          </label>
          <SimulationCard link={activePhet} online={online} />
        </section>
      ) : activeTab === 'fen' ? (
        <>
          <div className={styles.selector} role="tablist" aria-label={s.selectorLabel}>
            {FENLAB_EXPERIMENTS.map((exp, index) => {
              const isSelected = index === activeFenIndex;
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
                  onKeyDown={(e) => handleTabKeyDown(e, index, FENLAB_EXPERIMENTS, 'fenlab-tab')}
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

          <div
            id="fenlab-panel"
            role="tabpanel"
            aria-labelledby={`fenlab-tab-${activeExperiment.id}`}
          >
            <FenLabFrame experiment={activeExperiment} />
          </div>
        </>
      ) : (
        <>
          <div className={styles.selector} role="tablist" aria-label={s.mathSelectorLabel}>
            {MATHLAB_THEMES.map((item, index) => {
              const isSelected = index === activeMathIndex;
              return (
                <button
                  key={item.id}
                  id={`matlab-tab-${item.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-controls="matlab-panel"
                  tabIndex={isSelected ? 0 : -1}
                  className={`${styles.expBtn} ${styles.expBtnMath} ${isSelected ? styles.expBtnMathActive : ''}`}
                  onClick={() => selectExperiment(item.id)}
                  onKeyDown={(e) => handleTabKeyDown(e, index, MATHLAB_THEMES, 'matlab-tab')}
                >
                  <span className={styles.expTitleRow}>
                    <IconMath size={15} />
                    <span className={styles.expTitle}>{item.title}</span>
                  </span>
                  <span className={styles.expGradeMath}>{item.grade}</span>
                </button>
              );
            })}
          </div>

          <div
            id="matlab-panel"
            role="tabpanel"
            aria-labelledby={`matlab-tab-${activeMathTheme.id}`}
          >
            <MathLabFrame key={activeMathTheme.id} lab={activeMathTheme} />
          </div>
        </>
      )}
    </div>
  );
}
