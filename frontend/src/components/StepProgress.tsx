import { strings } from '../lib/strings';
import { Logo } from './Logo';
import styles from './StepProgress.module.css';

const s = strings.pages.studentPackage;

interface StepProgressProps {
  /** 0'dan başlayan etkin adım. */
  current: number;
}

/** Öğrencinin dört adımı; logodaki kutu adım adım dolar, son adımda tam dolar. */
export function StepProgress({ current }: StepProgressProps) {
  const total = s.steps.length;
  const fill = (current + 1) / total;
  return (
    <nav className={styles.wrap} aria-label={s.stepsLabel}>
      <Logo fill={fill} size={48} />
      <div className={styles.body}>
        <p className={styles.count}>
          {s.stepOf(current + 1, total)} · {s.steps[current]}
        </p>
        <ol className={styles.steps}>
          {s.steps.map((name, index) => {
            const state = index < current ? 'done' : index === current ? 'active' : 'pending';
            return (
              <li
                key={name}
                className={styles.step}
                data-state={state}
                aria-current={index === current ? 'step' : undefined}
              >
                <span className={styles.name}>{name}</span>
              </li>
            );
          })}
        </ol>
      </div>
    </nav>
  );
}
