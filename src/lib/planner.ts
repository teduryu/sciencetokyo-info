/** 日程のページのカレンダーの、月のめくりと種類での絞り込みの計算。DOM には触らない。 */
import type { ScheduleKind } from './schedule';

export type PlannerFilter = 'all' | 'deadline' | 'exam' | 'off' | 'event';

const KINDS: Record<Exclude<PlannerFilter, 'all'>, ScheduleKind[]> = {
  deadline: ['deadline'],
  exam: ['exam'],
  off: ['break', 'holiday', 'replacement'],
  event: ['event'],
};

/** 絞り込んだときに出す予定か。終わった予定は出さない。 */
export function matches(
  item: { kind: string; end: string },
  filter: PlannerFilter,
  today: string,
): boolean {
  if (filter === 'all') return true;
  return item.end >= today && KINDS[filter].some((kind) => kind === item.kind);
}

/** 最初に開いておく月。今月がなければ、次に予定のある月（もうなければ最後の月）。 */
export function initialMonth(keys: string[], current: string): string | undefined {
  return keys.find((key) => key >= current) ?? keys.at(-1);
}

/** step だけ先（後ろ）の月。端では undefined。 */
export function stepMonth(keys: string[], shown: string, step: 1 | -1): string | undefined {
  const at = keys.indexOf(shown);
  return at < 0 ? undefined : keys[at + step];
}
