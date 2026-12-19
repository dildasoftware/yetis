import { Link } from 'react-router-dom';
import { getClass } from '../api/client';
import { useApi } from '../hooks/useApi';
import { DEMO_CLASS_ID } from '../lib/demo';
import { strings } from '../lib/strings';
import styles from '../pages/TeacherToday.module.css';
const weekdays = ['MON', 'TUE', 'WED', 'THU', 'FRI'];
export function WeekSchedule({ date }: { date: string }) {
  const { state } = useApi(() => getClass(DEMO_CLASS_ID), []);
  if (state.status !== 'ready') return null;
  const slots = state.data.timetable;
  const periods = [...new Set(slots.map((slot) => slot.period))].sort((a, b) => a - b);
  return (
    <aside className={styles.week}>
      <h2>{strings.design.week}</h2>
      <table aria-label={strings.design.week}>
        <thead>
          <tr>
            <th scope="col">#</th>
            {strings.design.days.map((day) => (
              <th scope="col" key={day}>
                {day}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {periods.map((period) => (
            <tr key={period}>
              <th scope="row">{period}</th>
              {weekdays.map((day) => {
                const slot = slots.find((s) => s.day === day && s.period === period);
                return (
                  <td
                    key={day}
                    data-subject={slot?.subject}
                    title={slot ? strings.subjects[slot.subject] : strings.design.empty}
                  >
                    {slot ? strings.subjects[slot.subject].slice(0, 3) : '–'}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <Link to={'/teacher/dashboard?date=' + encodeURIComponent(date)}>
        {strings.design.board} →
      </Link>
    </aside>
  );
}
