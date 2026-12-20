import { useRef, useState } from 'react';
import { Link, useParams, useOutletContext, useSearchParams } from 'react-router-dom';
import { getPackage, getStudentPackages, postProgress } from '../api/client';
import type { Package, StudentPackageCard } from '../api/types';
import { PlanetGlobe } from '../components/PlanetGlobe';
import { QuestionCard } from '../components/QuestionCard';
import { LoadingState, ErrorState } from '../components/StateViews';
import { useApi } from '../hooks/useApi';
import { DEMO_STUDENT_ID } from '../lib/demo';
import { strings } from '../lib/strings';
import styles from './Journey.module.css';

const j = strings.journey;
const maps = ['2k_earth_daymap', '2k_mars', '2k_jupiter'];
function Mission({
  pkg,
  student,
  card,
}: {
  pkg: Package;
  student: string;
  card: StudentPackageCard;
}) {
  const solved = card.solved_question_ids ?? [];
  const missing = pkg.questions.filter((q) => !solved.includes(q.id));
  const route = missing.length ? missing : pkg.questions;
  const completed = pkg.questions.length - route.length;
  const [index, setIndex] = useState(0);
  const [started, start] = useState(false);
  const [browse, setBrowse] = useState(0);
  const section = useRef<HTMLDivElement>(null);
  const total = pkg.questions.length;
  const done = started && index === route.length;
  const world = started ? (done ? 0 : (index + completed) % maps.length) : browse;
  const begin = () => {
    start(true);
    requestAnimationFrame(() => section.current?.focus({ preventScroll: false }));
  };
  const question = route[index];
  return (
    <>
      <Space world={world} onWorld={started ? undefined : setBrowse} onLand={begin}>
        <p>{done ? j.finished : started ? j.progress(index + completed, total) : j.instructions}</p>
        {!started && (
          <button className={styles.action} onClick={begin}>
            {j.launch} →
          </button>
        )}
      </Space>
      <div className={styles.panel} ref={section} tabIndex={-1}>
        <h2>{done ? j.arrival : j.mission}</h2>
        <label>
          {j.progress(index + completed, total)} <progress max={total} value={index + completed} />
        </label>
        {!started && (
          <>
            <p>{j.approach}</p>
            <p>{pkg.summary}</p>
          </>
        )}
        {started && question && (
          <QuestionCard
            key={question.id}
            number={index + completed + 1}
            total={total}
            question={question}
            initialHint={
              card.question_states?.[question.id] === 'in_progress' ? question.hint : null
            }
            onAnswer={(choice_index) =>
              postProgress({
                student_id: student,
                package_id: pkg.id,
                question_id: question.id,
                choice_index,
                channel: 'app',
              })
            }
            onNext={() => {
              setIndex(index + 1);
              section.current?.focus();
            }}
          />
        )}
        {done && <Link to={'/student/' + encodeURIComponent(student)}>{j.return} →</Link>}
      </div>
    </>
  );
}
function Space({
  world,
  onWorld,
  onLand,
  children,
}: {
  world: number;
  onWorld?: (n: number) => void;
  onLand: () => void;
  children: React.ReactNode;
}) {
  return (
    <section className={styles.sky}>
      <div className={styles.stage}>
        <div className={styles.copy}>
          <p className={styles.eyebrow}>{j.title}</p>
          <h1>{j.worlds[world]}</h1>
          {children}
        </div>
        {!onWorld && (
          <span key={world} className={styles.probe} aria-hidden="true">
            🚀
          </span>
        )}
        <PlanetGlobe
          name={j.worlds[world]}
          map={'/journey/' + maps[world] + '.jpg'}
          onLand={onLand}
        />
      </div>
      <div className={styles.bar}>
        <div className={styles.tabs}>
          {j.worlds.map((name, i) =>
            onWorld ? (
              <button key={name} aria-pressed={world === i} onClick={() => onWorld(i)}>
                {name}
              </button>
            ) : (
              <span key={name} aria-current={world === i ? 'step' : undefined}>
                {i === world ? '●' : '○'} {name}
              </span>
            ),
          )}
        </div>
      </div>
    </section>
  );
}
function Explore() {
  const [world, setWorld] = useState(0);
  const [show, setShow] = useState(false);
  return (
    <Space
      world={world}
      onWorld={(n) => {
        setWorld(n);
        setShow(false);
      }}
      onLand={() => setShow(true)}
    >
      <p>{j.noLesson}</p>
      <p>{show ? j.facts[world] : j.instructions}</p>
    </Space>
  );
}
function Lesson({ id, student, card }: { id: string; student: string; card: StudentPackageCard }) {
  const { state, retry } = useApi(() => getPackage(id), [id]);
  if (state.status === 'loading') return <LoadingState />;
  if (state.status === 'error') return <ErrorState error={state.error} onRetry={retry} />;
  return state.data.status === 'approved' && state.data.id === id ? (
    <Mission pkg={state.data} student={student} card={card} />
  ) : (
    <Explore />
  );
}
function Flights({ cards, student }: { cards: StudentPackageCard[]; student: string }) {
  const [params] = useSearchParams();
  const [selected, choose] = useState(
    cards.find((c) => c.package_id === params.get('package'))?.package_id ??
      cards.find((c) => c.state === 'in_progress')?.package_id ??
      cards.find((c) => c.state !== 'done')?.package_id ??
      cards[0]?.package_id,
  );
  if (!cards.length) return <Explore />;
  return (
    <>
      <label>
        {j.select}{' '}
        <select value={selected} onChange={(e) => choose(e.target.value)}>
          {cards.map((c) => (
            <option key={c.package_id} value={c.package_id}>
              {c.topic} · {c.date}
            </option>
          ))}
        </select>
      </label>
      <Lesson
        key={selected}
        student={student}
        id={selected}
        card={cards.find((c) => c.package_id === selected) ?? cards[0]}
      />
    </>
  );
}
function JourneyScreen() {
  const { id = DEMO_STUDENT_ID } = useParams();
  const { state, retry } = useApi(() => getStudentPackages(id), [id]);
  return (
    <div className={styles.page}>
      {state.status === 'loading' && <LoadingState />}
      {state.status === 'error' && <ErrorState error={state.error} onRetry={retry} />}
      {state.status === 'ready' && <Flights key={id} student={id} cards={state.data} />}
      <small>
        {j.credit} · <a href="https://www.solarsystemscope.com/textures/">Solar System Scope</a> ·{' '}
        <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>
      </small>
    </div>
  );
}

export default function Journey() {
  const flags = useOutletContext<Record<string, boolean>>();
  return flags?.journey ? <JourneyScreen /> : <p>{strings.journey.closed}</p>;
}
