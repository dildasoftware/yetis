// Demo senaryosunun sabitleri (docs/PROJE.md bölüm 5). Ekranlar gerçek tarih yerine bunları kullanır.
export const DEMO_CLASS_ID = '6A';
export const DEMO_DATE = '2026-12-14';
export const DEMO_DASHBOARD_DATE = '2026-12-15';
export const DEMO_STUDENT_ID = 'S6A-01';
export const DEMO_PACKAGE_ID = 'PKG-2026-12-14-MON-2-6A';

const LONG_DATE = new Intl.DateTimeFormat('tr-TR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

/** "2026-12-14" → "14 Aralık 2026 Pazartesi"; saat dilimi kayması olmasın diye UTC'de okunur. */
export function formatLongDate(isoDate: string): string {
  return LONG_DATE.format(new Date(`${isoDate}T12:00:00Z`));
}
