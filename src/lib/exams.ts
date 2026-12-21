export interface ExamLike {
  id: string;
  quarter: string;
  courseCode: string;
  status: 'scheduled' | 'cancelled';
  date: string;
  periods?: [number, number] | undefined;
  startTime?: string | undefined;
  endTime?: string | undefined;
  room?: { ja: string } | null | undefined;
  rooms?: { ja: string }[] | undefined;
  notes?: { ja: string } | undefined;
  label: { ja: string };
}

/** "3〜4限" または "13:30〜15:10"。時限は公式に割り当てられた枠で、試験の正確な長さではない。 */
export function formatSlot(entry: ExamLike): string {
  if (entry.startTime && entry.endTime) return `${entry.startTime}〜${entry.endTime}`;
  if (entry.periods) {
    const [a, b] = entry.periods;
    return a === b ? `${a}限` : `${a}〜${b}限`;
  }
  return '';
}

/** 表示する教室の一覧。rooms があればそれを、なければ room を区切って使う。 */
export function roomList(entry: ExamLike): string[] {
  if (entry.rooms && entry.rooms.length > 0) return entry.rooms.map((r) => r.ja);
  if (!entry.room) return [];
  return entry.room.ja
    .split(/[,、]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export interface DayGroup<T> {
  date: string;
  entries: T[];
}

export interface SlotGroup<T> {
  slot: string;
  entries: T[];
}

/** 日付ごとにまとめ、同じ日の中は時限、科目コードの順に並べる。 */
export function groupByDate<T extends ExamLike>(entries: T[]): DayGroup<T>[] {
  const sorted = [...entries].sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||
      startKey(a).localeCompare(startKey(b)) ||
      a.courseCode.localeCompare(b.courseCode),
  );
  const groups: DayGroup<T>[] = [];
  for (const entry of sorted) {
    const last = groups.at(-1);
    if (last && last.date === entry.date) last.entries.push(entry);
    else groups.push({ date: entry.date, entries: [entry] });
  }
  return groups;
}

/** 1 日分の項目を時限（または時刻枠）ごとにまとめる。入力の並び順を保つ。 */
export function groupBySlot<T extends ExamLike>(entries: T[]): SlotGroup<T>[] {
  const groups: SlotGroup<T>[] = [];
  for (const entry of entries) {
    const slot = formatSlot(entry);
    const last = groups.at(-1);
    if (last && last.slot === slot) last.entries.push(entry);
    else groups.push({ slot, entries: [entry] });
  }
  return groups;
}

/** 項目一覧の最初と最後の日付を返す。 */
export function dateRangeOf(entries: ExamLike[]): { start: string; end: string } | undefined {
  if (entries.length === 0) return undefined;
  let start = entries[0]?.date ?? '';
  let end = start;
  for (const e of entries) {
    if (e.date < start) start = e.date;
    if (e.date > end) end = e.date;
  }
  return { start, end };
}

function startKey(entry: ExamLike): string {
  if (entry.periods) return `p${String(entry.periods[0]).padStart(2, '0')}`;
  return `t${entry.startTime ?? ''}`;
}

/** 科目コードの基本部分（"LAL.C203-04" → "LAL.C203"）。検索の別名に使う。 */
export function baseCourseCode(code: string): string {
  return code.replace(/-[0-9A-Z]+$/, '');
}

const QUARTER_ORDER = ['1Q', '2Q', '3Q', '4Q'];

/** "2026-3Q" のような、年度とクォーターの並べ替え用のキー。 */
export function quarterKey(year: number, quarter: string): string {
  return `${year}-${QUARTER_ORDER.indexOf(quarter)}`;
}
