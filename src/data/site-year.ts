/** 年度ごとの校暦・行事・履修の期限を、日程の 1 本の時系列にして読む。ホーム・日程・検索の索引が同じものを使う。 */
import { academicYearOf } from '../lib/dates';
import { buildSchedule, type DeadlineInput, type ScheduleItem } from '../lib/schedule';
import { type DeadlinesFile, loadDeadlines } from './deadlines';
import { loadYear } from './isct-data';

type YearData = NonNullable<ReturnType<typeof loadYear>>;

export interface SiteYear {
  year: number;
  data: YearData;
  calendar: NonNullable<YearData['calendar']>;
  deadlines: DeadlineInput[];
  deadlinesFile?: DeadlinesFile | undefined;
  items: ScheduleItem[];
}

function siteYear(year: number, prefix: string): SiteYear | undefined {
  const data = loadYear(String(year));
  if (!data?.calendar) return undefined;
  const { file, items: deadlines } = loadDeadlines(year);
  const items = buildSchedule(data.calendar, data.importantDates?.entries ?? [], deadlines);
  return {
    year,
    data,
    calendar: data.calendar,
    deadlines,
    deadlinesFile: file,
    // 次の年度の id（1q-class-1 など）は今年度と重なるので、前に印を付ける。
    items: items.map((i) => ({ ...i, id: `${prefix}${i.id}` })),
  };
}

/**
 * 履修の期限を出す年度。次の年度の期限が書けたら、今年度の分がすべて過ぎたあとはそちらに切り替える。
 */
export function registrationYear(today: string): SiteYear | undefined {
  const { current, next } = loadSiteYears(today);
  const open = (y: SiteYear | undefined) =>
    y?.deadlines.some((d) => (d.endDate ?? d.date) >= today);
  return [current, next].find(open) ?? current;
}

/** 今年度と次の年度。まだデータのない年度は undefined。 */
export function loadSiteYears(today: string): {
  current: SiteYear | undefined;
  next: SiteYear | undefined;
} {
  const year = academicYearOf(today);
  return { current: siteYear(year, ''), next: siteYear(year + 1, 'next-') };
}
