import { useState } from 'react';
import { getClass, getMissed, postAttendance } from '../api/client';
import type { MissedResponse } from '../api/types';
import { useApi } from '../hooks/useApi';
import { strings } from '../lib/strings';
import { ErrorState, LoadingState } from './StateViews';
import { AbsenceRangeDialog } from './AbsenceRangeDialog';
import styles from './AttendancePanel.module.css';

const t = strings.pages.teacherToday;
const days = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
export type SaveAttendance = (send: () => Promise<boolean>) => Promise<void>;

export function AttendancePanel({
  data,
  onChange,
}: {
  data: MissedResponse;
  onChange: (data: MissedResponse) => void;
}) {
  const { class_id, date } = data;
  const { state, retry } = useApi(() => getClass(class_id), [class_id]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const save: SaveAttendance = async (send) => {
    setBusy(true);
    setMessage('');
    try {
      const added = await send();
      setMessage(added ? t.saved : t.unchanged);
      if (added)
        try {
          onChange(await getMissed(class_id, date));
        } catch {
          setMessage(t.refreshFailed);
        }
    } finally {
      setBusy(false);
    }
  };
  if (state.status === 'loading') return <LoadingState />;
  if (state.status === 'error') return <ErrorState error={state.error} onRetry={retry} />;
  const { students, timetable } = state.data;
  const day = days[new Date(date).getUTCDay()];
  return (
    <section className={styles.panel}>
      <div className={styles.bar}>
        <h2>{t.markAttendance}</h2>
        <AbsenceRangeDialog students={students} save={save} busy={busy} />
      </div>
      {timetable
        .filter((slot) => slot.day === day)
        .map((slot) => {
          const absent = data.slots.find((s) => s.slot_id === slot.slot_id)?.absent_students ?? [];
          return (
            <details key={slot.slot_id}>
              <summary>
                {t.period(slot.period)} · {strings.subjects[slot.subject]} ·{' '}
                {t.absentCount(absent.length)}
              </summary>
              <Entry
                disabled={busy}
                submit={(ids) =>
                  save(async () => {
                    await postAttendance(date, slot.slot_id, ids);
                    return true;
                  })
                }
              >
                {students.map((s) => {
                  const recorded = absent.some((a) => a.id === s.id);
                  return (
                    <label key={s.id + String(recorded)}>
                      <input
                        name="student"
                        type="checkbox"
                        value={s.id}
                        disabled={recorded}
                        defaultChecked={recorded}
                      />
                      {s.display_name}
                    </label>
                  );
                })}
              </Entry>
            </details>
          );
        })}
      <div role="status">{message}</div>
    </section>
  );
}

function Entry({
  children,
  submit,
  disabled,
}: {
  children: React.ReactNode;
  submit: (ids: string[]) => Promise<void>;
  disabled: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const [selected, setSelected] = useState(false);
  return (
    <form
      onChange={(e) => setSelected(new FormData(e.currentTarget).has('student'))}
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const ids = new FormData(form).getAll('student').map(String);
        if (!ids.length || disabled) return;
        setFailed(false);
        try {
          await submit(ids);
          setSelected(false);
          form.reset();
        } catch {
          setFailed(true);
        }
      }}
    >
      <fieldset disabled={disabled}>
        <legend>{t.absentLabel}</legend>
        {children}
      </fieldset>
      {failed && <p role="alert">{t.failed}</p>}
      <button disabled={!selected || disabled}>{t.record}</button>
    </form>
  );
}
