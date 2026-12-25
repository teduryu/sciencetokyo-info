/** 期末試験の時間割を、年度とクォーターごとにまとめて新しい順に返す。 */
import { quarterKey } from '../lib/exams';
import { loadYears, type Timetable } from './isct-data';

type Level = 'undergraduate' | 'graduate';

export interface QuarterData {
  key: string;
  year: number;
  quarter: string;
  exams: Partial<Record<Level, Timetable>>;
  classes: Partial<Record<Level, Timetable>>;
}

/** 学士課程の時間割が出ているクォーターだけ。 */
export function loadExamQuarters(): QuarterData[] {
  const quarters = new Map<string, QuarterData>();
  const put = (
    year: number,
    files: { source: string; data: Timetable }[],
    kind: 'exams' | 'classes',
  ) => {
    for (const { source, data } of files) {
      const level: Level = source.includes('/graduate/') ? 'graduate' : 'undergraduate';
      const quarter = data.entries[0]?.quarter ?? source.match(/(\d)q\.json$/)?.[1]?.concat('Q');
      if (!quarter) continue;
      const key = quarterKey(year, quarter);
      const q = quarters.get(key) ?? { key, year, quarter, exams: {}, classes: {} };
      q[kind][level] = data;
      quarters.set(key, q);
    }
  };
  for (const y of loadYears()) {
    put(y.year, y.exams, 'exams');
    put(y.year, y.examWeekClasses, 'classes');
  }
  return [...quarters.values()]
    .filter((q) => q.exams.undergraduate)
    .sort((a, b) => b.key.localeCompare(a.key));
}
