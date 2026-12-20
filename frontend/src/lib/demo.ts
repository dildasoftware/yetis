// Demo senaryosunun sabitleri (docs/PROJE.md bölüm 5). Ekranlar gerçek tarih yerine bunları kullanır.
export const DEMO_CLASS_ID = '6A';
export const DEMO_DATE = '2026-12-14';
export const DEMO_STUDENT_ID = 'S6A-01';
export const DEMO_PACKAGE_ID = 'PKG-2026-12-14-MON-2-6A';

/** Ders seçici, üst başlık ve pano aynı takvim gününü kullanır. */
export function lessonDateFromQuery(params: URLSearchParams): string {
  const raw = params.get('date') ?? '';
  const parsed = new Date(raw + 'T12:00:00Z');
  return /^\d{4}-\d{2}-\d{2}$/.test(raw) &&
    !Number.isNaN(parsed.valueOf()) &&
    parsed.toISOString().startsWith(raw + 'T')
    ? raw
    : DEMO_DATE;
}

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
