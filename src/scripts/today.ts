/**
 * トップの「今日」を、端末の時計を東京の日付に直して切り替える。
 * JS が動かないときや、用意した日付の外では、ビルドした日の表示のまま。
 */
import { daysBetween, formatDay, tokyoDate } from '../lib/dates';
import type { DayStatus, UpcomingDeadline } from '../lib/today';

interface TodayData {
  statuses: DayStatus[];
  deadlines: UpcomingDeadline[];
  deadlineHref: string;
}

const root = document.querySelector<HTMLElement>('[data-today]');
const raw = document.getElementById('today-data')?.textContent;
if (root && raw) {
  const data = JSON.parse(raw) as TodayData;
  const today = tokyoDate(new Date());
  const status = data.statuses.find((s) => s.date === today);
  if (status) {
    const set = (sel: string, text: string) => {
      const el = root.querySelector(sel);
      if (el) el.textContent = text;
    };
    set('[data-today-date]', formatDay(today, true));
    set('[data-today-text]', status.text);
    root.dataset.kind = status.kind;
    root.querySelector('[data-today-built]')?.remove();

    const exam = document.querySelector<HTMLElement>('[data-exam-search]');
    if (exam) exam.hidden = status.kind !== 'exam';

    const next = data.deadlines.find((d) => d.end >= today);
    const link = root.querySelector<HTMLAnchorElement>('[data-deadline-link]');
    const left = root.querySelector('[data-deadline-left]');
    const none = root.querySelector<HTMLElement>('[data-deadline-none]');
    if (next && link && left) {
      link.href = `${data.deadlineHref}#${next.id}`;
      link.textContent = `${formatDay(next.end)} ${next.label}`;
      const n = daysBetween(today, next.end);
      left.textContent = n === 0 ? '今日まで' : `あと ${n} 日`;
    } else if (none) {
      link?.closest('p')?.setAttribute('hidden', '');
      none.hidden = false;
    }
  }
}
