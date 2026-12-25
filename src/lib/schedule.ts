import { addDays, formatDay, formatRange, monthKey, weekdayIndex } from './dates';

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

/** カレンダーの日セルで強調する優先順位。授業日は背景を白く保ち、特別な日を浮かせる。 */
const CALENDAR_PRIORITY: ScheduleKind[] = [
  'deadline',
  'exam',
  'replacement',
  'break',
  'holiday',
  'event',
  'class',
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

/** 履修の期限の種類。open は受付の開始で、締切ではない。 */
export type DeadlineKind = 'register' | 'open' | 'add' | 'cancel';

export interface DeadlineInput {
  id: string;
  kind?: DeadlineKind | undefined;
  date: string;
  endDate?: string | undefined;
  label: string;
  note?: string | undefined;
  source: { title: string; url: string; checkedOn: string };
}

const QUARTERS = ['1Q', '2Q', '3Q', '4Q'] as const;

export interface QuarterSummary {
  quarter: (typeof QUARTERS)[number];
  teaching: { start: string; end: string }[];
  exam: { start: string; end: string }[];
  current: boolean;
}

/** 1Q〜4Q の授業期間・期末試験期間の概要を作る。 */
export function buildQuarterSummaries(calendar: CalendarInput, today?: string): QuarterSummary[] {
  const result: QuarterSummary[] = [];
  for (const quarter of QUARTERS) {
    const teaching = calendar.teachingRanges[quarter] ?? [];
    const exam = calendar.examRanges[quarter] ?? [];
    const qRange = calendar.quarters[quarter];
    if (teaching.length === 0 && exam.length === 0 && !qRange) continue;
    const inRange = (r: { start: string; end: string }) =>
      Boolean(today && r.start <= today && today <= r.end);
    const current = Boolean(
      (qRange && inRange(qRange)) || teaching.some(inRange) || exam.some(inRange),
    );
    result.push({ quarter, teaching, exam, current });
  }
  return result;
}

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
        const gapStart = addDays(range.end, 1);
        const gapEnd = addDays(next.start, -1);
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
  for (let d = start; d <= end; d = addDays(d, 1)) {
    if (!listed.has(d)) return false;
  }
  return true;
}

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

/** 月の項目を「期間（授業・試験）」と「個別の予定」に分ける。 */
export function splitMonthItems(items: ScheduleItem[]): {
  periods: ScheduleItem[];
  events: ScheduleItem[];
} {
  const periods: ScheduleItem[] = [];
  const events: ScheduleItem[] = [];
  for (const item of items) {
    if (item.kind === 'class' || item.kind === 'exam') {
      periods.push(item);
    } else {
      events.push(item);
    }
  }
  return { periods, events };
}

export interface CalendarDay {
  date: string;
  day: number;
  weekday: number;
  isToday: boolean;
  kinds: ScheduleKind[];
  primaryKind?: ScheduleKind;
  /** この日に始まる同月の予定があれば、その先頭項目の id。 */
  anchorId?: string;
  labels: string[];
}

/** 指定月（"YYYY-MM"）の日曜始まり 7 列カレンダーを作る。月をまたぐ予定も反映する。 */
export function buildMonthCalendar(
  month: string,
  allItems: ScheduleItem[],
  monthItems: ScheduleItem[],
  today?: string,
): (CalendarDay | null)[][] {
  const [y, m] = month.split('-').map(Number);
  const year = y ?? 2000;
  const mon = m ?? 1;
  const daysInMonth = new Date(Date.UTC(year, mon, 0)).getUTCDate();
  const monthItemIds = new Set(monthItems.map((i) => i.id));

  const cells: (CalendarDay | null)[] = [];
  const firstDate = `${month}-01`;
  const leading = weekdayIndex(firstDate);
  for (let i = 0; i < leading; i++) cells.push(null);

  for (let day = 1; day <= daysInMonth; day++) {
    const date = `${month}-${String(day).padStart(2, '0')}`;
    const weekday = weekdayIndex(date);
    const active = allItems.filter((item) => item.start <= date && date <= item.end);
    const kindSet = new Set(active.map((i) => i.kind));
    const kinds = CALENDAR_PRIORITY.filter((k) => kindSet.has(k));
    const primaryKind = kinds[0];

    // 同月リスト上でこの日に始まる項目のうち、最も優先度の高いものへリンクする（授業期間より個別予定を優先）。
    const startingToday = active
      .filter((i) => i.start === date && monthItemIds.has(i.id))
      .sort((a, b) => CALENDAR_PRIORITY.indexOf(a.kind) - CALENDAR_PRIORITY.indexOf(b.kind));
    const anchorId = startingToday[0]?.id;

    // ツールチップ／読み上げ用ラベル（授業期間以外の具体的な予定を優先して列挙）
    const notable = active.filter((i) => i.kind !== 'class');
    const labels = (notable.length > 0 ? notable : active).map((i) => i.label);

    cells.push({
      date,
      day,
      weekday,
      isToday: date === today,
      kinds,
      ...(primaryKind ? { primaryKind } : {}),
      ...(anchorId ? { anchorId } : {}),
      labels,
    });
  }

  while (cells.length % 7 !== 0) cells.push(null);

  const weeks: (CalendarDay | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) {
    weeks.push(cells.slice(i, i + 7));
  }
  return weeks;
}

export interface DeadlineStep {
  id: string;
  when: string;
  label: string;
  note?: string | undefined;
  state: 'done' | 'now' | 'later';
}

/**
 * 学期の履修の流れ（履修申告 → 取消 → 追加）。期間の終わりの日の順に並べ、まだ終わっていない最初のものを now にする。
 * 受付の開始（open）と、期間の終わりと同じ日の締切は、期間の行で足りるので出さない。
 */
export function deadlineSteps(items: DeadlineInput[], today: string): DeadlineStep[] {
  const end = (d: DeadlineInput) => d.endDate ?? d.date;
  const spans = new Set(items.filter((d) => d.endDate).map((d) => `${d.kind}:${end(d)}`));
  const shown = items
    .filter((d) => d.kind !== 'open')
    .filter((d) => d.endDate || !spans.has(`${d.kind}:${d.date}`))
    .sort((a, b) => end(a).localeCompare(end(b)));
  const now = shown.find((d) => end(d) >= today);
  return shown.map((d) => ({
    id: d.id,
    when: d.endDate ? formatRange(d.date, d.endDate) : `${formatDay(d.date)}まで`,
    label: d.label.replace(/の締切$/, ''),
    note: d.note,
    state: d === now ? 'now' : end(d) < today ? 'done' : 'later',
  }));
}

/** 種類ごとの、次に来る締切。すべて過ぎていれば、最後に過ぎた締切。 */
export function deadlineState(
  items: DeadlineInput[],
  kind: DeadlineKind,
  today: string,
): { open: boolean; entry: DeadlineInput } | undefined {
  const list = items
    .filter((d) => d.kind === kind && !d.endDate)
    .sort((a, b) => a.date.localeCompare(b.date));
  const next = list.find((d) => d.date >= today);
  if (next) return { open: true, entry: next };
  const last = list.at(-1);
  return last ? { open: false, entry: last } : undefined;
}
