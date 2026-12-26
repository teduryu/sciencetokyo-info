import { normalize } from './search';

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

/** 並べ替えの鍵。始まりが同じなら終わりの早い順にし、同じ枠が 1 か所にまとまるようにする。 */
function startKey(entry: ExamLike): string {
  if (entry.periods) {
    const [a, b] = entry.periods;
    return `p${String(a).padStart(2, '0')}-${String(b).padStart(2, '0')}`;
  }
  return `t${(entry.startTime ?? '').padStart(5, '0')}-${(entry.endTime ?? '').padStart(5, '0')}`;
}

/** 公式の時間割の 2 時限ずつの枠（1〜2 限 8:50〜10:30 など）。 */
export interface PeriodPair {
  periods: [number, number];
  start: string;
  end: string;
}

/**
 * 時限の範囲を時刻にする（"3〜8限" → "10:45〜17:05"）。公式の表は 2 時限ずつなので、
 * 枠の切れ目で始まって終わる範囲だけを時刻にし、それ以外（2〜4限など）は出さない。
 */
export function periodTime(
  periods: [number, number] | undefined,
  pairs: PeriodPair[],
): string | undefined {
  if (!periods) return undefined;
  const [a, b] = periods;
  const first = pairs.find((p) => p.periods[0] === a);
  const last = pairs.find((p) => p.periods[1] === b);
  if (!first || !last || a > b) return undefined;
  return `${first.start}〜${last.end}`;
}

/** その日以降で最初の日付（試験の日のうち、開いておく日）。なければ undefined。 */
export function firstDateFrom(dates: string[], from: string): string | undefined {
  return [...dates].sort().find((d) => d >= from);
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

/** 一覧をその場で絞るときに比べる文字（科目名・科目コード・教室・建物）。 */
export function examText(entry: ExamLike, rooms: string[], places: string[]): string {
  return [entry.label.ja, entry.courseCode, ...rooms, ...places].map(normalize).join(' ');
}

/** 空白で区切ったどの語も入っているか。何も打っていなければ、すべて出す。 */
export function examMatches(text: string, query: string): boolean {
  return query
    .split(/\s+/)
    .map(normalize)
    .every((word) => text.includes(word));
}
