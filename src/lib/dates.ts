/** 日付は "YYYY-MM-DD"（東京の暦の日）の文字列で扱う。時刻の計算に Date のローカル時刻を使わない。 */

const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土'] as const;

/** その時刻の東京の日付。 */
export function tokyoDate(now: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Tokyo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

function toUtc(date: string): Date {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y ?? 0, (m ?? 1) - 1, d ?? 1));
}

/** 曜日の番号（0 = 日曜）。 */
export function weekdayIndex(date: string): number {
  return toUtc(date).getUTCDay();
}

export function weekdayName(index: number): string {
  return WEEKDAYS[index] ?? '';
}

/** "12/23（水）" の形。年が違うときだけ年を付けたいときは withYear。 */
export function formatDay(date: string, withYear = false): string {
  const [y, m, d] = date.split('-').map(Number);
  const head = withYear ? `${y}/${m}/${d}` : `${m}/${d}`;
  return `${head}（${weekdayName(weekdayIndex(date))}）`;
}

export function formatRange(start: string, end: string): string {
  return start === end ? formatDay(start) : `${formatDay(start)}〜${formatDay(end)}`;
}

export function addDays(date: string, days: number): string {
  const t = toUtc(date);
  t.setUTCDate(t.getUTCDate() + days);
  return t.toISOString().slice(0, 10);
}

/** 日数の差（b - a）。 */
export function daysBetween(a: string, b: string): number {
  return Math.round((toUtc(b).getTime() - toUtc(a).getTime()) / 86_400_000);
}

/** 年度（4月始まり）。 */
export function academicYearOf(date: string): number {
  const [y, m] = date.split('-').map(Number);
  return (m ?? 1) >= 4 ? (y ?? 0) : (y ?? 0) - 1;
}

/** "2026-12" の形の月。 */
export function monthKey(date: string): string {
  return date.slice(0, 7);
}

export function formatMonth(key: string): string {
  const [y, m] = key.split('-').map(Number);
  return `${y}年${m}月`;
}
