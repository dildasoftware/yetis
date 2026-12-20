import { useState } from 'react';
import { readLivePin, storeLivePin } from '../lib/livePin';
import { strings } from '../lib/strings';
import styles from './LivePinField.module.css';

const t = strings.livePin;

export function LivePinField() {
  const [value, setValue] = useState('');
  const [status, setStatus] = useState<string>(() => (readLivePin() ? t.saved : t.empty));
  function save(pin: string) {
    try {
      storeLivePin(pin);
      setValue('');
      setStatus(pin ? t.saved : t.empty);
    } catch {
      setStatus(t.error);
    }
  }
  return (
    <details className={styles.wrap}>
      <summary className={styles.trigger}>{t.title}</summary>
      <form
        className={styles.popover}
        onSubmit={(event) => {
          event.preventDefault();
          save(value.trim());
        }}
      >
        <label className={styles.field}>
          <span>{t.label}</span>
          <input
            type="password"
            autoComplete="off"
            value={value}
            onChange={(event) => setValue(event.target.value)}
          />
        </label>
        <div className={styles.actions}>
          <button className={styles.saveBtn} disabled={!value.trim()}>
            {t.save}
          </button>
          <button className={styles.clearBtn} type="button" onClick={() => save('')}>
            {t.clear}
          </button>
        </div>
        <p className={styles.status} role="status">
          {status}
        </p>
      </form>
    </details>
  );
}
