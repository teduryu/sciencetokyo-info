/**
 * ホームの「いま」と 6 つの話題の答えを、端末の時計を東京の日付に直して、今日のものに切り替える。
 * JS が動かないときや、用意した日付の外では、ビルドした日の表示のまま。
 */
import { formatDay, tokyoDate } from '../lib/dates';
import { answersOn, type DatedAnswers } from '../lib/home';
import { positionIn, type Term, type TermWords, termFor, termHeadline } from '../lib/term';
import type { DayStatus } from '../lib/today';

interface TodayData {
  statuses: DayStatus[];
  answers: DatedAnswers[];
  terms: Term[];
  words: TermWords;
}

const root = document.querySelector<HTMLElement>('[data-today]');
const raw = document.getElementById('today-data')?.textContent;
if (root && raw) {
  const data = JSON.parse(raw) as TodayData;
  const today = tokyoDate(new Date());
  const status = data.statuses.find((s) => s.date === today);
  const rows = status && answersOn(today, data.answers);
  if (rows) {
    const set = (from: ParentNode, sel: string, text: string) => {
      const el = from.querySelector(sel);
      if (el) el.textContent = text;
    };
    const headline = termHeadline(today, data.terms, data.words);
    set(root, '[data-term-now]', headline.now);
    set(root, '[data-term-next]', headline.next);
    set(root, '[data-today-date]', formatDay(today, true));
    set(root, '[data-today-text]', status.text);

    // 帯そのものは作った日の学期のまま（毎日作り直すので、ふつうは同じ）。印だけを動かす。
    const term = termFor(today, data.terms);
    const x = term && positionIn(term, today);
    if (x !== undefined) root.querySelector('[data-term-marker]')?.setAttribute('x', `${x}%`);

    for (const row of document.querySelectorAll<HTMLElement>('[data-topic-row]')) {
      const answer = rows[row.dataset.topicRow as keyof typeof rows];
      if (!answer) continue;
      set(row, '[data-a]', answer.a);
      set(row, '[data-b]', answer.b);
      row.classList.toggle('hot', Boolean(answer.hot));
    }
  }
}
