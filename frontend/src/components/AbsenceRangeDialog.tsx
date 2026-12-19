import { useState, useRef } from 'react';
import { postRange } from '../api/client';
import type { Student } from '../api/types';
import type { SaveAttendance } from './AttendancePanel';
import { strings } from '../lib/strings';
import styles from './AttendancePanel.module.css';

const t = strings.pages.teacherToday;
export function AbsenceRangeDialog({
  students,
  save,
  busy,
}: {
  students: Student[];
  save: SaveAttendance;
  busy: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [start, setStart] = useState('');
  const [failed, setFailed] = useState(false);
  return (
    <>
      <button
        disabled={busy}
        onClick={() => {
          setFailed(false);
          dialog.current?.showModal();
        }}
      >
        {t.enterAbsenceRange}
      </button>
      <dialog
        ref={dialog}
        className={styles.dialog}
        aria-labelledby="range-title"
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
      >
        <h2 id="range-title">{t.enterAbsenceRange}</h2>
        <p>{t.rangeHint}</p>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const values = new FormData(form);
            setFailed(false);
            try {
              await save(
                async () =>
                  (await postRange(String(values.get('id')), start, String(values.get('end'))))
                    .length > 0,
              );
              dialog.current?.close();
              form.reset();
              setStart('');
            } catch {
              setFailed(true);
            }
          }}
        >
          <label>
            {t.student}
            <select name="id" required disabled={busy}>
              <option value="">{t.selectStudent}</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.display_name}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t.start}
            <input
              type="date"
              required
              value={start}
              onChange={(e) => setStart(e.target.value)}
              disabled={busy}
            />
          </label>
          <label>
            {t.end}
            <input name="end" type="date" required min={start} disabled={busy} />
          </label>
          {failed && <p role="alert">{t.failed}</p>}
          <div className={styles.bar}>
            <button type="button" disabled={busy} onClick={() => dialog.current?.close()}>
              {t.cancel}
            </button>
            <button disabled={busy}>{busy ? t.saving : t.record}</button>
          </div>
        </form>
      </dialog>
    </>
  );
}
