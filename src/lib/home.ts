/**
 * ホームに出す、日で変わるもの（日付の札と、証明書の発行機が止まる期間）。
 * 作った日と開いた日がずれても正しいように、この先の日の分も作っておき、トップのスクリプトが選ぶ。
 */
import { type CardsInput, type DateCard, homeCards } from './cards';
import { addDays } from './dates';
import type { Span } from './term';

/** ホームの札の枚数（スマホ幅で 2 列 3 段、PC 幅で 3 列 2 段）。 */
export const CARD_LIMIT = 6;
/** 発行機の停止は、この日数より近いときだけ書く。 */
const NOTICE_DAYS = 14;

export interface HomeInput extends CardsInput {
  /** 証明書の自動発行機の停止期間。 */
  closures: Span[];
}

export interface HomeDay {
  cards: DateCard[];
  /** 証明書の発行機が止まる期間。近くになければない。 */
  stop?: Span;
}

export function homeDay(date: string, input: HomeInput): HomeDay {
  const stop = input.closures.find((c) => date <= c.end && c.start <= addDays(date, NOTICE_DAYS));
  return {
    cards: homeCards(date, input, CARD_LIMIT),
    ...(stop ? { stop: { start: stop.start, end: stop.end } } : {}),
  };
}

export interface DatedHome extends HomeDay {
  from: string;
}

/** start から days 日分。前の日と同じ日は省く（日付で引くときは from <= 今日 の最後のもの）。 */
export function homeByDay(start: string, days: number, input: HomeInput): DatedHome[] {
  const out: DatedHome[] = [];
  let last = '';
  for (let i = 0; i < days; i++) {
    const from = addDays(start, i);
    const day = homeDay(from, input);
    const key = JSON.stringify(day);
    if (key !== last) out.push({ from, ...day });
    last = key;
  }
  return out;
}

export function homeOn(date: string, days: DatedHome[]): DatedHome | undefined {
  return days.filter((d) => d.from <= date).at(-1);
}

/** "12/26–1/3"。ボタンの中に添える短い書き方。 */
export function shortRange(r: Span): string {
  const day = (date: string) => date.slice(5).split('-').map(Number).join('/');
  return r.start === r.end ? day(r.start) : `${day(r.start)}–${day(r.end)}`;
}
