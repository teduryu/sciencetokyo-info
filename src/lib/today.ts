import { addDays, weekdayIndex, weekdayName } from './dates';
import type { CalendarInput, ScheduleItem } from './schedule';

export type DayKind = 'class' | 'replacement' | 'exam' | 'off' | 'break';

export interface DayStatus {
  date: string;
  kind: DayKind;
  /** 「今日は」に続く 1 文。 */
  text: string;
}

const QUARTERS = ['1Q', '2Q', '3Q', '4Q'] as const;
const within = (date: string, r: { start: string; end: string }) =>
  r.start <= date && date <= r.end;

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
        text: `${day.label.ja}を行う日です（振替、${quarter}）。`,
      };
    }
    if (day && (teaching || exam)) {
      return { date, kind: 'off', text: `${day.label.ja}。授業はありません。` };
    }
    if (exam) {
      return { date, kind: 'exam', text: `${quarter} の期末試験・補講の期間です。` };
    }
    if (teaching) {
      const w = weekdayIndex(date);
      if (w === 0) return { date, kind: 'off', text: '日曜日で、授業はありません。' };
      // 土曜日も授業期間に入るが、土曜の授業がある人は多くない。
      if (w === 6) return { date, kind: 'class', text: `土曜日です（${quarter} の授業期間中）。` };
      return { date, kind: 'class', text: `${weekdayName(w)}曜日の授業の日です（${quarter}）。` };
    }
    return {
      date,
      kind: 'break',
      text: day ? `授業のない期間です（${day.label.ja}）。` : '授業のない期間です。',
    };
  }
  return { date, kind: 'break', text: '授業のない期間です。' };
}

/** start から days 日分の状態。トップの小さなスクリプトが今日の分を選ぶ。 */
export function dayStatuses(start: string, days: number, calendars: CalendarInput[]): DayStatus[] {
  return Array.from({ length: days }, (_, i) => dayStatus(addDays(start, i), calendars));
}

export interface UpcomingDeadline {
  id: string;
  /** この日まで「次の期限」として出す。 */
  end: string;
  label: string;
}

/** today 以降に締め切る期限（古い順）。スクリプトが今日以降の最初の 1 つを選ぶ。 */
export function upcomingDeadlines(items: ScheduleItem[], today: string): UpcomingDeadline[] {
  return items
    .filter((i) => i.kind === 'deadline' && i.end >= today)
    .sort((a, b) => a.end.localeCompare(b.end))
    .map((i) => ({ id: i.id, end: i.end, label: i.label }));
}
