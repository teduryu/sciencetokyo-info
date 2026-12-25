/** 学期の帯（授業・休み・試験の長さを比で描く）と、「4Q 授業期間」「試験まで 38 日」の言い方。 */
import { addDays, daysBetween, formatDay } from './dates';
import type { CalendarInput } from './schedule';

export interface Span {
  start: string;
  end: string;
}

export type SegmentKind = 'class' | 'exam' | 'break';

export interface TermSegment extends Span {
  kind: SegmentKind;
  /** 帯の左端からの位置と幅（%）。 */
  x: number;
  width: number;
}

const round = (n: number) => Math.round(n * 100) / 100;
const lengthOf = (r: Span) => daysBetween(r.start, r.end) + 1;

/** 帯の中の位置（%）。日の真ん中を指す。外なら undefined。 */
export function positionIn(range: Span, date: string): number | undefined {
  if (date < range.start || range.end < date) return undefined;
  return round(((daysBetween(range.start, date) + 0.5) / lengthOf(range)) * 100);
}

/** range を授業・試験・それ以外（休み）の区間に切る。 */
export function buildSegments(range: Span, teaching: Span[], exams: Span[]): TermSegment[] {
  const total = lengthOf(range);
  const place = (kind: SegmentKind, r: Span): TermSegment => ({
    kind,
    start: r.start,
    end: r.end,
    x: round((daysBetween(range.start, r.start) / total) * 100),
    width: round((lengthOf(r) / total) * 100),
  });
  const known = [
    ...teaching.map((r) => ({ kind: 'class' as const, r })),
    ...exams.map((r) => ({ kind: 'exam' as const, r })),
  ]
    .filter(({ r }) => range.start <= r.start && r.end <= range.end)
    .sort((a, b) => a.r.start.localeCompare(b.r.start));
  const out: TermSegment[] = [];
  let next = range.start;
  for (const { kind, r } of known) {
    if (next < r.start) out.push(place('break', { start: next, end: addDays(r.start, -1) }));
    out.push(place(kind, r));
    next = addDays(r.end, 1);
  }
  if (next <= range.end) out.push(place('break', { start: next, end: range.end }));
  return out;
}

export interface TermLabel {
  text: string;
  x: number;
}

/**
 * 帯の下に書く名前。短い区間が続く学期（1Q の終わりなど）で字が重ならないよう、
 * 前の名前から gap（%）より近いものは出さない。試験の始まりは大事なので、先に場所を取る。
 */
export function segmentLabels(
  segments: TermSegment[],
  words: Record<SegmentKind, string>,
  gap = 14,
): TermLabel[] {
  const day = (date: string) => formatDay(date).replace(/（.*$/, '');
  const picked: { x: number; end: number; text: string }[] = [];
  const add = (s: TermSegment, needs: number) => {
    const text = s.kind === 'break' ? words.break : `${day(s.start)} ${words[s.kind]}`;
    const end = s.x + needs;
    if (picked.some((p) => s.x < p.end && p.x < end)) return;
    picked.push({ x: s.x, end, text });
  };
  const exam = segments.find((s) => s.kind === 'exam');
  if (exam) add(exam, gap);
  for (const s of segments) {
    if (s.kind === 'class') add(s, gap);
    if (s.kind === 'break' && s.width >= gap / 2) add(s, gap / 2);
  }
  return picked.sort((a, b) => a.x - b.x).map(({ x, text }) => ({ x, text }));
}

export interface Term extends Span {
  quarter: string;
  teaching: Span[];
  exams: Span[];
}

const QUARTERS = ['1Q', '2Q', '3Q', '4Q'] as const;

/** 年度の校暦を、クォーターの並びにする（古い順）。 */
export function termsOf(calendars: CalendarInput[]): Term[] {
  return calendars
    .flatMap((cal) =>
      QUARTERS.flatMap((quarter) => {
        const range = cal.quarters[quarter];
        if (!range) return [];
        return [
          {
            quarter,
            start: range.start,
            end: range.end,
            teaching: cal.teachingRanges[quarter] ?? [],
            exams: cal.examRanges[quarter] ?? [],
          },
        ];
      }),
    )
    .sort((a, b) => a.start.localeCompare(b.start));
}

const has = (r: Span, date: string) => r.start <= date && date <= r.end;

/** その日のクォーター。学期の間なら次のクォーター。 */
export function termFor(date: string, terms: Term[]): Term | undefined {
  return terms.find((t) => date <= t.end);
}

/** {q} に次のクォーターが入る。 */
export interface TermWords {
  inClass: string;
  inExam: string;
  inBreak: string;
  between: string;
  toExam: string;
  toExamEnd: string;
  toClass: string;
  lastDay: string;
}

export interface TermHeadline {
  /** 大きく出すクォーター。学期の間はない。 */
  quarter: string;
  now: string;
  /** 「試験まで」など。days があれば、その日数を大きく続ける。 */
  next: string;
  days?: number;
}

/** 帯の上の 2 つの答え。左は「いま」、右は「次まで何日」。 */
export function termHeadline(date: string, terms: Term[], words: TermWords): TermHeadline {
  const term = termFor(date, terms);
  if (!term) return { quarter: '', now: '', next: '' };
  const { quarter } = term;
  if (date < term.start) {
    return {
      quarter: '',
      now: words.between,
      next: words.toClass.replace('{q}', quarter),
      days: daysBetween(date, term.start),
    };
  }
  const exam = term.exams.find((r) => has(r, date));
  if (exam) {
    const days = daysBetween(date, (term.exams.at(-1) ?? exam).end);
    return days === 0
      ? { quarter, now: words.inExam, next: words.lastDay }
      : { quarter, now: words.inExam, next: words.toExamEnd, days };
  }
  const nextExam = term.exams.find((r) => date < r.start);
  const now = term.teaching.some((r) => has(r, date)) ? words.inClass : words.inBreak;
  if (!nextExam) return { quarter, now, next: '' };
  return { quarter, now, next: words.toExam, days: daysBetween(date, nextExam.start) };
}
