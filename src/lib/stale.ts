import { daysBetween } from './dates';

/** 手書きの項目の確認日がこの日数より古ければ、見直しの対象にする。 */
export const STALE_AFTER_DAYS = 180;

export interface CheckedSource {
  id: string;
  title: string;
  checkedOn: string;
}

/** 確認日から STALE_AFTER_DAYS 日を過ぎた出典。 */
export function staleSources<T extends CheckedSource>(
  sources: T[],
  today: string,
  afterDays = STALE_AFTER_DAYS,
): T[] {
  return sources.filter((s) => daysBetween(s.checkedOn, today) > afterDays);
}
