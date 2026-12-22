/**
 * トップの「今日」を、端末の時計を東京の日付に直して切り替える。
 * JS が動かないときや、用意した日付の外では、ビルドした日の表示のまま。
 */
import { formatDay, tokyoDate } from '../lib/dates';
import type { ScheduleKind } from '../lib/schedule';
import {
  type DayStatus,
  pickUpcoming,
  type UntilWords,
  type UpcomingItem,
  untilText,
  upcomingDate,
} from '../lib/today';

interface TodayData {
  statuses: DayStatus[];
  upcoming: UpcomingItem[];
  limit: number;
  scheduleHref: string;
  kindLabels: Record<ScheduleKind, string>;
  untilWords: UntilWords;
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

    const list = root.querySelector<HTMLElement>('[data-upcoming-list]');
    const none = root.querySelector<HTMLElement>('[data-upcoming-none]');
    const shown = pickUpcoming(data.upcoming, today, data.limit);
    if (list) {
      list.replaceChildren(
        ...shown.map((item) => {
          const li = document.createElement('li');
          const kind = document.createElement('span');
          kind.className = `kind kind-${item.kind}`;
          kind.textContent = data.kindLabels[item.kind];
          const link = document.createElement('a');
          link.href = `${data.scheduleHref}#${item.id}`;
          link.textContent = `${upcomingDate(item)} ${item.label}`;
          const left = document.createElement('span');
          left.className = 'left';
          left.textContent = untilText(item, today, data.untilWords);
          li.append(kind, link, left);
          return li;
        }),
      );
      list.hidden = shown.length === 0;
    }
    if (none) none.hidden = shown.length > 0;
  }
}
