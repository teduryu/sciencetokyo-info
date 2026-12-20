import { describe, expect, it } from 'vitest';
import {
  academicYearOf,
  addDays,
  daysBetween,
  formatDay,
  formatRange,
  tokyoDate,
  weekdayIndex,
} from '../../src/lib/dates';

describe('日付', () => {
  it('東京の日付で日をまたぐ', () => {
    expect(tokyoDate(new Date('2026-12-20T14:59:59Z'))).toBe('2026-12-20');
    expect(tokyoDate(new Date('2026-12-20T15:00:00Z'))).toBe('2026-12-21');
  });

  it('曜日と書き方', () => {
    expect(weekdayIndex('2026-12-23')).toBe(3);
    expect(formatDay('2027-01-14')).toBe('1/14（木）');
    expect(formatDay('2027-01-14', true)).toBe('2027/1/14（木）');
    expect(formatRange('2026-12-27', '2027-01-03')).toBe('12/27（日）〜1/3（日）');
    expect(formatRange('2026-12-23', '2026-12-23')).toBe('12/23（水）');
  });

  it('年度は 4 月始まり', () => {
    expect(academicYearOf('2027-03-31')).toBe(2026);
    expect(academicYearOf('2027-04-01')).toBe(2027);
  });

  it('日数の足し引き', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(daysBetween('2026-12-20', '2026-12-23')).toBe(3);
  });
});
