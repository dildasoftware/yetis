import { Link } from 'react-router-dom';
import type { LessonSlot } from '../api/types';
import { strings } from '../lib/strings';
import styles from '../pages/TeacherToday.module.css';

const weekdays = ['MON', 'TUE', 'WED', 'THU', 'FRI'];

export function WeekSchedule({ date, slots }: { date: string; slots: LessonSlot[] }) {
  const periods = [...new Set(slots.map((slot) => slot.period))].sort((a, b) => a - b);
  return (
    <aside className={styles.week}>
      <h2 className={styles.weekTitle}>{strings.design.week}</h2>
      <ul className={styles.weekLegend} aria-hidden="true">
        <li data-subject="MATH">
          <span className={styles.legendDot} />
          {strings.design.weekLegend[0]}
        </li>
        <li data-subject="SCI">
          <span className={styles.legendDot} />
          {strings.design.weekLegend[1]}
        </li>
      </ul>
      <table aria-label={strings.design.week}>
        <thead>
          <tr>
            <th scope="col" className={styles.periodHeader}>
              #
            </th>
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
              <th scope="row" className={styles.periodHeader}>
                {period}
              </th>
              {weekdays.map((day) => {
                const slot = slots.find((s) => s.day === day && s.period === period);
                return (
                  <td
                    key={day}
                    data-subject={slot?.subject}
                    data-empty={slot ? undefined : 'true'}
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
      <p className={styles.weekCaption}>{strings.design.weekCaption}</p>
      <Link className={styles.weekCta} to={'/teacher/dashboard?date=' + encodeURIComponent(date)}>
        {strings.design.board}
      </Link>
    </aside>
  );
}
