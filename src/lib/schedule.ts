import { monthKey } from './dates';

export type ScheduleKind =
  'class' | 'exam' | 'break' | 'replacement' | 'holiday' | 'event' | 'deadline';

export interface ScheduleItem {
  /** 節の固定リンクに使う。 */
  id: string;
  start: string;
  end: string;
  kind: ScheduleKind;
  label: string;
  note?: string;
  /** 手書きの項目だけが持つ出典（Isct-Data の項目はページ下の出典にまとめる）。 */
  source?: { title: string; url: string; checkedOn: string };
}

export const KIND_LABELS: Record<ScheduleKind, string> = {
  class: '授業',
  exam: '試験',
  break: '休み',
  replacement: '振替',
  holiday: '祝日',
  event: '行事',
  deadline: '履修',
};

/** 1 日の中での並び。同じ日なら期限を先に、祝日を後に出す。 */
const KIND_ORDER: ScheduleKind[] = [
  'deadline',
  'exam',
  'class',
  'replacement',
  'break',
  'event',
  'holiday',
];

export interface CalendarInput {
  quarters: Partial<Record<string, { start: string; end: string }>>;
  teachingRanges: Partial<Record<string, { start: string; end: string }[]>>;
  examRanges: Partial<Record<string, { start: string; end: string }[]>>;
  days: { date: string; type: 'holiday' | 'no-class' | 'replacement'; label: { ja: string } }[];
}

export interface ImportantDateInput {
  id: string;
  startDate: string;
  endDate: string;
  label: { ja: string };
}

export interface DeadlineInput {
  id: string;
  date: string;
  endDate?: string | undefined;
  label: string;
  note?: string | undefined;
  source: { title: string; url: string; checkedOn: string };
}

const QUARTERS = ['1Q', '2Q', '3Q', '4Q'] as const;

/** 授業期間・試験期間・休みと振替・行事・履修の期限を 1 本の時系列にする。 */
export function buildSchedule(
  calendar: CalendarInput,
  importantDates: ImportantDateInput[],
  deadlines: DeadlineInput[],
): ScheduleItem[] {
  const items: ScheduleItem[] = [];

  for (const q of QUARTERS) {
    const ranges = calendar.teachingRanges[q] ?? [];
    ranges.forEach((range, i) => {
      const resumed = i > 0;
      items.push({
        id: `${q.toLowerCase()}-class-${i + 1}`,
        start: range.start,
        end: range.end,
        kind: 'class',
        label: resumed ? `${q} の授業（続き）` : `${q} の授業`,
      });
      const next = ranges[i + 1];
      if (next) {
        // 授業期間の切れ目（冬休みなど）。試験期間と重なる切れ目は試験期間の側で出す。
        const gapStart = nextDay(range.end);
        const gapEnd = prevDay(next.start);
        const inExam = (calendar.examRanges[q] ?? []).some(
          (e) => e.start <= gapStart && gapEnd <= e.end,
        );
        if (gapStart <= gapEnd && !inExam && !isListedDayOff(calendar, gapStart, gapEnd)) {
          items.push({
            id: `${q.toLowerCase()}-break-${i + 1}`,
            start: gapStart,
            end: gapEnd,
            kind: 'break',
            label: '授業のない期間',
          });
        }
      }
    });
    (calendar.examRanges[q] ?? []).forEach((range, i) => {
      items.push({
        id: `${q.toLowerCase()}-exam-${i + 1}`,
        start: range.start,
        end: range.end,
        kind: 'exam',
        label: `${q} の期末試験・補講`,
      });
    });
  }

  for (const day of calendar.days) {
    items.push({
      id: `day-${day.date}`,
      start: day.date,
      end: day.date,
      kind: day.type === 'holiday' ? 'holiday' : day.type === 'no-class' ? 'break' : 'replacement',
      label: day.type === 'replacement' ? `${day.label.ja}を行う日` : day.label.ja,
    });
  }

  for (const entry of importantDates) {
    items.push({
      id: `event-${entry.id}`,
      start: entry.startDate,
      end: entry.endDate,
      kind: 'event',
      label: entry.label.ja,
    });
  }

  for (const d of deadlines) {
    items.push({
      id: `deadline-${d.id}`,
      start: d.date,
      end: d.endDate ?? d.date,
      kind: 'deadline',
      label: d.label,
      ...(d.note ? { note: d.note } : {}),
      source: d.source,
    });
  }

  return items.sort(
    (a, b) =>
      a.start.localeCompare(b.start) ||
      KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind) ||
      a.end.localeCompare(b.end),
  );
}

/** 切れ目が、日ごとに載っている休み（祝日・授業休み）だけでできているなら、別に出さない。 */
function isListedDayOff(calendar: CalendarInput, start: string, end: string): boolean {
  const listed = new Set(calendar.days.filter((d) => d.type !== 'replacement').map((d) => d.date));
  for (let d = start; d <= end; d = nextDay(d)) {
    if (!listed.has(d)) return false;
  }
  return true;
}

function shift(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number);
  const t = new Date(Date.UTC(y ?? 0, (m ?? 1) - 1, (d ?? 1) + days));
  return t.toISOString().slice(0, 10);
}
const nextDay = (date: string) => shift(date, 1);
const prevDay = (date: string) => shift(date, -1);

export interface MonthGroup {
  key: string;
  items: ScheduleItem[];
}

/** 始まりの日の月でまとめる。月は古い順。 */
export function groupByMonth(items: ScheduleItem[]): MonthGroup[] {
  const groups = new Map<string, ScheduleItem[]>();
  for (const item of items) {
    const key = monthKey(item.start);
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, list]) => ({ key, items: list }));
}

/** 今日より後に始まるか、今日を含む項目のうち、いちばん近い期限。 */
export function nextDeadline(items: ScheduleItem[], today: string): ScheduleItem | undefined {
  return items.find((i) => i.kind === 'deadline' && i.end >= today);
}
