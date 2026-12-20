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
