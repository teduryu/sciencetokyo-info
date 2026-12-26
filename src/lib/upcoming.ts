/**
 * 日程のページのいちばん上に出す、日で変わる日付の札。
 * 作った日と開いた日がずれても正しいように、この先の日の分も作っておき、scripts/today.ts が選ぶ。
 */
import { type CardsInput, type DateCard, upcomingCards } from './cards';
import { addDays } from './dates';

/** 札の枚数（スマホ幅で 2 列 3 段、PC 幅で 3 列 2 段）。 */
export const CARD_LIMIT = 6;

export interface DatedCards {
  /** この日から、次の区切りまで同じ札を出す。 */
  from: string;
  cards: DateCard[];
}

/** start から days 日分。前の日と同じ日は省く（日付で引くときは from <= 今日 の最後のもの）。 */
export function cardsByDay(start: string, days: number, input: CardsInput): DatedCards[] {
  const out: DatedCards[] = [];
  let last = '';
  for (let i = 0; i < days; i++) {
    const from = addDays(start, i);
    const cards = upcomingCards(from, input, CARD_LIMIT);
    const key = JSON.stringify(cards);
    if (key !== last) out.push({ from, cards });
    last = key;
  }
  return out;
}

export function cardsOn(date: string, days: DatedCards[]): DateCard[] | undefined {
  return days.filter((d) => d.from <= date).at(-1)?.cards;
}
