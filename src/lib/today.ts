import { addDays, daysBetween, formatDay, formatRange, weekdayIndex, weekdayName } from './dates';
import type { CalendarInput, ScheduleItem, ScheduleKind } from './schedule';

export type DayKind = 'class' | 'replacement' | 'exam' | 'off' | 'break';

export interface DayStatus {
  date: string;
  kind: DayKind;
  /** 今日の日付に添える短い言葉。 */
  text: string;
}

const QUARTERS = ['1Q', '2Q', '3Q', '4Q'] as const;
const within = (date: string, r: { start: string; end: string }) =>
  r.start <= date && date <= r.end;

/** 「元日（国民の祝日）」「入試関係業務のため授業休み」から、理由だけを残す。 */
const short = (label: string) =>
  label.replace(/（国民の祝日）$/, '').replace(/のため授業休み$/, '');

/**
 * その日が授業日か、何曜日の授業か。校暦の days に載る日（祝日・授業休み・振替）を先に見る。
 * 校暦の days は休講を意味する（Isct-Data の docs/data.md）。
 */
export function dayStatus(date: string, calendars: CalendarInput[]): DayStatus {
  for (const cal of calendars) {
    const quarter = QUARTERS.find((q) => cal.quarters[q] && within(date, cal.quarters[q]));
    if (!quarter) continue;
    const day = cal.days.find((d) => d.date === date);
    const teaching = (cal.teachingRanges[quarter] ?? []).some((r) => within(date, r));
    const exam = (cal.examRanges[quarter] ?? []).some((r) => within(date, r));

    if (day?.type === 'replacement') {
      return {
        date,
        kind: 'replacement',
        text: `${day.label.ja}（振替）`,
      };
    }
    if (day && (teaching || exam)) {
      return { date, kind: 'off', text: `授業なし（${short(day.label.ja)}）` };
    }
    if (exam) {
      return { date, kind: 'exam', text: '期末試験・補講の期間' };
    }
    if (teaching) {
      const w = weekdayIndex(date);
      if (w === 0) return { date, kind: 'off', text: '授業なし（日曜日）' };
      // 土曜日も授業期間に入るが、土曜の授業がある人は多くない。
      if (w === 6) return { date, kind: 'class', text: '土曜日（授業は一部の科目だけ）' };
      return { date, kind: 'class', text: `${weekdayName(w)}曜日の授業` };
    }
    return {
      date,
      kind: 'break',
      text: day ? `授業なし（${short(day.label.ja)}）` : '授業なし',
    };
  }
  return { date, kind: 'break', text: '授業なし' };
}

/** start から days 日分の状態。日程のページのスクリプトが今日の分を選ぶ。 */
export function dayStatuses(start: string, days: number, calendars: CalendarInput[]): DayStatus[] {
  return Array.from({ length: days }, (_, i) => dayStatus(addDays(start, i), calendars));
}

export interface UpcomingItem {
  id: string;
  kind: ScheduleKind;
  /** 並べる日。期限は締切の日、それ以外は始まりの日。 */
  on: string;
  start: string;
  end: string;
  label: string;
}

/**
 * from 以降に来る予定（期限・試験期間・休み・振替・祝日・行事）を、来る順に並べる。
 * 期限は締切の日で、それ以外は始まりの日で見る。授業期間そのものは「今日」の文が言うので出さない。
 * 日程のページのスクリプトが、今日以降の最初の数件を選ぶ。
 */
export function upcomingItems(items: ScheduleItem[], from: string): UpcomingItem[] {
  // 休みや試験の期間の中にある 1 日だけの休み（冬休みの中の元日など）は、期間の側で足りるので出さない。
  const spans = items.filter((i) => i.kind !== 'class' && i.kind !== 'deadline' && i.start < i.end);
  const insideSpan = (i: ScheduleItem) =>
    i.kind !== 'deadline' &&
    i.start === i.end &&
    spans.some((s) => s.start <= i.start && i.start <= s.end);
  return items
    .filter((i) => !insideSpan(i))
    .filter((i) => i.kind !== 'class')
    .map((i) => ({
      id: i.id,
      kind: i.kind,
      on: i.kind === 'deadline' ? i.end : i.start,
      start: i.start,
      end: i.end,
      label: i.label,
    }))
    .filter((i) => i.on >= from)
    .sort(
      (a, b) =>
        a.on.localeCompare(b.on) || Number(b.kind === 'deadline') - Number(a.kind === 'deadline'),
    );
}

/** today 以降の最初の limit 件。 */
export function pickUpcoming(items: UpcomingItem[], today: string, limit: number): UpcomingItem[] {
  return items.filter((i) => i.on >= today).slice(0, limit);
}

/** 予定の日付の書き方。期限は締切の日だけ、それ以外は期間で書く。 */
export function upcomingDate(item: UpcomingItem): string {
  return item.kind === 'deadline' ? formatDay(item.end) : formatRange(item.start, item.end);
}

export interface UntilWords {
  left: string;
  todayEnd: string;
  todayStart: string;
  todayOnly: string;
}

/** today から予定までの言い方。期限は「今日まで」、期間は「今日から」、1 日だけの予定は「今日」。 */
export function untilText(item: UpcomingItem, today: string, words: UntilWords): string {
  const n = daysBetween(today, item.on);
  if (n > 0) return words.left.replace('{n}', String(n));
  if (item.kind === 'deadline') return words.todayEnd;
  return item.start === item.end ? words.todayOnly : words.todayStart;
}
