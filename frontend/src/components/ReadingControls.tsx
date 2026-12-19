import { useEffect, useState } from 'react';
import { applyPreferences, loadHighContrast, loadTextSize, nextTextSize } from '../lib/preferences';
import { strings } from '../lib/strings';
import styles from './ReadingControls.module.css';

/** Yazı boyutu (A / A+ / A++) ve yüksek kontrast; seçim bu tarayıcıda saklanır. */
export function ReadingControls() {
  const [textSize, setTextSize] = useState(loadTextSize);
  const [highContrast, setHighContrast] = useState(loadHighContrast);

  useEffect(() => applyPreferences(textSize, highContrast), [textSize, highContrast]);

  const sizeName = strings.reading.textSizeNames[textSize];
  return (
    <div role="group" aria-label={strings.reading.label} className={styles.group}>
      <button
        type="button"
        className={styles.button}
        onClick={() => setTextSize(nextTextSize(textSize))}
        aria-label={`${strings.reading.textSize}: ${sizeName}`}
      >
        {strings.reading.textSizes[textSize]}
      </button>
      <button
        type="button"
        className={styles.button}
        aria-pressed={highContrast}
        onClick={() => setHighContrast(!highContrast)}
      >
        <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
          <circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="M10 2 a8 8 0 0 1 0 16 z" fill="currentColor" />
        </svg>
        <span className="visually-hidden">{strings.reading.highContrast}</span>
      </button>
    </div>
  );
}
