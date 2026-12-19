import { useState } from 'react';
import { readLivePin, storeLivePin } from '../lib/livePin';
import { strings } from '../lib/strings';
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
    <details>
      <summary>{t.title}</summary>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          save(value.trim());
        }}
      >
        <label>
          {t.label}{' '}
          <input
            type="password"
            autoComplete="off"
            value={value}
            onChange={(event) => setValue(event.target.value)}
          />
        </label>
        <button disabled={!value.trim()}>{t.save}</button>
        <button type="button" onClick={() => save('')}>
          {t.clear}
        </button>
        <p role="status">{status}</p>
      </form>
    </details>
  );
}
