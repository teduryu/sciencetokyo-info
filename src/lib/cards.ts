/**
 * 日付の札。締切・試験・休み・振替を、文ではなく「種類・大きな日付・短い名前・あと何日」の同じ形で見せる。
 * 日程・履修・試験のページで同じものを使う（ADR 0010）。
 */
import { addDays, daysBetween, weekdayIndex, weekdayName } from './dates';
import { ROUTES } from './routes';
import { type CalendarInput, type DeadlineInput, deadlineState } from './schedule';
import { buildSegments, type Span, termsOf } from './term';

export type CardKind = 'deadline' | 'exam' | 'off' | 'swap' | 'start' | 'done';

export interface DateCard extends Span {
  kind: CardKind;
  label: string;
  href: string;
}

export interface CardWords {
  tags: Record<CardKind, string>;
  /** {n} に日数が入る。 */
  left: string;
  today: string;
  tomorrow: string;
  untilToday: string;
  untilTomorrow: string;
  ongoing: string;
}

/** これより短い授業の切れ目（試験前の日曜日など）は、休みとして出さない。 */
const MIN_BREAK_DAYS = 3;

const has = (r: Span, date: string) => r.start <= date && date <= r.end;
const byDate = (a: DateCard, b: DateCard) =>
  a.start.localeCompare(b.start) || a.end.localeCompare(b.end);

/** 日程のページの、その月へのリンク。 */
const monthHref = (date: string) => `${ROUTES.schedule}#m-${date.slice(0, 7)}`;

/** "4Q 開講科目の追加申告（Web）の締切" → "4Q 追加申告（Web）" */
export function deadlineName(label: string): string {
  return label
    .replace(/の締切$/, '')
    .replace(/ 開講科目の/, ' ')
    .replace(/（本登録）$/, '')
    .replace(/(\dQ) の/, '$1 ');
}

/**
 * 授業がいつもと変わる日（祝日・授業休み・振替）。from 以降で、授業期間か試験期間の中にある日だけ。
 * もともと授業のない日曜日と、冬休みなどの中の祝日は出さない。同じ理由で続く日は 1 枚にまとめる。
 */
export function changedCards(calendars: CalendarInput[], from: string): DateCard[] {
  const terms = termsOf(calendars);
  const open = (date: string) =>
    terms.some((t) => [...t.teaching, ...t.exams].some((r) => has(r, date)));
  const out: DateCard[] = [];
  const days = calendars
    .flatMap((c) => c.days)
    .filter((d) => d.date >= from && weekdayIndex(d.date) !== 0)
    .filter((d) => d.type !== 'holiday' || open(d.date))
    .filter((d) => d.type === 'replacement' || terms.some((t) => has(t, d.date)))
    .sort((a, b) => a.date.localeCompare(b.date));
  for (const d of days) {
    const name = d.label.ja.replace(/（国民の祝日）$/, '').replace(/のため授業休み$/, '');
    const kind = d.type === 'replacement' ? 'swap' : 'off';
    const label = name === '休日' ? '祝日' : name;
    const last = out.at(-1);
    if (last && last.kind === kind && last.label === label && addDays(last.end, 1) === d.date) {
      last.end = d.date;
    } else {
      out.push({ kind, label, start: d.date, end: d.date, href: monthHref(d.date) });
    }
  }
  return out;
}

export interface CardsInput {
  calendars: CalendarInput[];
  deadlines: DeadlineInput[];
  /** 時間割が出ているクォーター（クォーターの初日 → 件数）。 */
  published: Record<string, number>;
  names: { noClass: string; exam: string; examPublished: string; start: string };
}

/** date 以降の札を、日付の順に全部。 */
export function allCards(date: string, input: CardsInput): DateCard[] {
  const { names } = input;
  const cards: DateCard[] = [];
  const add = (kind: CardKind, r: Span, label: string, href: string) =>
    cards.push({ kind, label, start: r.start, end: r.end, href });

  for (const term of termsOf(input.calendars)) {
    if (date < term.start) {
      const first = { start: term.start, end: term.start };
      add('start', first, `${term.quarter} ${names.start}`, monthHref(term.start));
    }
    for (const s of buildSegments(term, term.teaching, term.exams)) {
      if (s.kind === 'break' && daysBetween(s.start, s.end) + 1 >= MIN_BREAK_DAYS) {
        add('off', s, names.noClass, monthHref(s.start));
      }
    }
    const first = term.exams[0];
    const last = term.exams.at(-1);
    if (first && last) {
      const name = input.published[term.start] ? names.examPublished : names.exam;
      add('exam', { start: first.start, end: last.end }, `${term.quarter} ${name}`, ROUTES.exams);
    }
  }
  for (const d of input.deadlines) {
    if (d.kind === 'open' || d.endDate) continue;
    const href = d.kind ? `${ROUTES.registration}#${d.kind}` : ROUTES.registration;
    add('deadline', { start: d.date, end: d.date }, deadlineName(d.label), href);
  }
  cards.push(...changedCards(input.calendars, date));
  return cards.filter((c) => c.end >= date).sort(byDate);
}

/** 日程のいちばん上に出す札。次の締切と次の試験は必ず入れ、残りを近いものから足して、日付の順に並べる。 */
export function upcomingCards(date: string, input: CardsInput, limit: number): DateCard[] {
  const all = allCards(date, input);
  const must = (['deadline', 'exam'] as const).flatMap((kind) => {
    const card = all.find((c) => c.kind === kind);
    return card ? [card] : [];
  });
  const rest = all.filter((c) => !must.includes(c)).slice(0, limit - must.length);
  return [...must, ...rest].sort(byDate);
}

/**
 * 履修申告・申告取消・追加申告が、いまできるか。種類ごとに次の締切を 1 枚ずつ出し、
 * できるものを先に、終わったものを後に並べる。
 */
export function registrationCards(items: DeadlineInput[], today: string): DateCard[] {
  return (['register', 'cancel', 'add'] as const)
    .flatMap((kind) => {
      const state = deadlineState(items, kind, today);
      if (!state) return [];
      const { date, label } = state.entry;
      const href = `${ROUTES.registration}#${kind}`;
      const card: DateCard = {
        kind: state.open ? 'deadline' : 'done',
        label: deadlineName(label),
        start: date,
        end: date,
        href,
      };
      return [card];
    })
    .sort((a, b) => Number(a.kind === 'done') - Number(b.kind === 'done') || byDate(a, b));
}

/** 右上の「あと何日」。 */
export function leftText(card: DateCard, today: string, words: CardWords): string {
  if (card.kind === 'done') return '';
  const n = daysBetween(today, card.start);
  if (card.kind === 'deadline' && n === 0) return words.untilToday;
  if (card.kind === 'deadline' && n === 1) return words.untilTomorrow;
  if (n > 1) return words.left.replace('{n}', String(n));
  if (n === 1) return words.tomorrow;
  if (card.start === card.end) return words.today;
  return today === card.end ? words.untilToday : words.ongoing;
}

export interface CardView {
  tag: string;
  left: string;
  /** 大きく出す日付（"1/14"）と曜日（"木"）。1 日だけなら end はない。 */
  start: { day: string; week: string };
  end?: { day: string; week: string };
  label: string;
}

function big(date: string) {
  const [, m, d] = date.split('-').map(Number);
  return { day: `${m}/${d}`, week: weekdayName(weekdayIndex(date)) };
}

export function cardView(card: DateCard, today: string, words: CardWords): CardView {
  return {
    tag: words.tags[card.kind],
    left: leftText(card, today, words),
    start: big(card.start),
    ...(card.start === card.end ? {} : { end: big(card.end) }),
    label: card.label,
  };
}
