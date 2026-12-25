/**
 * ホームの「いま」と日付の札を、端末の時計を東京の日付に直して、今日のものに切り替える。
 * JS が動かないときや、用意した日付の外では、ビルドした日の表示のまま。
 */
import { type CardWords, cardView } from '../lib/cards';
import { formatDay, tokyoDate } from '../lib/dates';
import { type DatedHome, homeOn, shortRange } from '../lib/home';
import { positionIn, type Term, type TermWords, termFor, termHeadline } from '../lib/term';
import type { DayStatus } from '../lib/today';

interface TodayData {
  statuses: DayStatus[];
  days: DatedHome[];
  terms: Term[];
  words: TermWords;
  cards: CardWords;
  stop: string;
}

function set(from: ParentNode, name: string, text: string | undefined) {
  const el = from.querySelector<HTMLElement>(`[data-${name}]`);
  if (!el) return;
  el.textContent = text ?? '';
}

function show(from: ParentNode, name: string, shown: boolean) {
  const el = from.querySelector<HTMLElement>(`[data-${name}]`);
  if (el) el.hidden = !shown;
}

const root = document.querySelector<HTMLElement>('[data-today]');
const raw = document.getElementById('today-data')?.textContent;
if (root && raw) {
  const data = JSON.parse(raw) as TodayData;
  const today = tokyoDate(new Date());
  const status = data.statuses.find((s) => s.date === today);
  const home = status && homeOn(today, data.days);
  if (home) {
    const headline = termHeadline(today, data.terms, data.words);
    set(root, 'term-quarter', headline.quarter);
    set(root, 'term-now', headline.now);
    set(root, 'term-next', headline.next);
    set(root, 'term-days', headline.days?.toString());
    show(root, 'term-count', headline.days !== undefined);
    set(root, 'today-date', formatDay(today));
    set(root, 'today-text', status.text);

    // 帯そのものは作った日の学期のまま（毎日作り直すので、ふつうは同じ）。印だけを動かす。
    const term = termFor(today, data.terms);
    const x = term && positionIn(term, today);
    if (x !== undefined) root.querySelector('[data-term-marker]')?.setAttribute('x', `${x}%`);

    for (const [i, tile] of [
      ...document.querySelectorAll<HTMLElement>('[data-tile]'),
    ].entries()) {
      const card = home.cards[i];
      const link = tile.querySelector('a');
      tile.hidden = !card;
      if (!card || !link) continue;
      const v = cardView(card, today, data.cards);
      link.href = card.href;
      link.dataset.kind = card.kind;
      set(tile, 'tag', v.tag);
      set(tile, 'left', v.left);
      set(tile, 'day', v.start.day);
      set(tile, 'week', v.start.week);
      show(tile, 'to', Boolean(v.end));
      set(tile, 'end-day', v.end?.day);
      set(tile, 'end-week', v.end?.week);
      set(tile, 'label', v.label);
    }
    set(document, 'stop', home.stop && data.stop.replace('{range}', shortRange(home.stop)));
  }
}
