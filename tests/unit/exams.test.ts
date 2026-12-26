import { describe, expect, it } from 'vitest';
import {
  baseCourseCode,
  dateRangeOf,
  examMatches,
  examText,
  firstDateFrom,
  formatSlot,
  groupByDate,
  groupBySlot,
  periodTime,
  roomList,
} from '../../src/lib/exams';

const base = {
  id: 'a',
  quarter: '3Q',
  courseCode: 'LAL.C203-04',
  status: 'scheduled' as const,
  date: '2026-11-25',
  label: { ja: '中国語初級３ C04' },
};

describe('試験の一覧の絞り込み', () => {
  const text = examText(base, ['W9-325'], ['西9号館']);

  it('科目名・コード・教室・建物の、どの語でも引ける', () => {
    expect(examMatches(text, '中国語')).toBe(true);
    expect(examMatches(text, 'lal.c203')).toBe(true);
    expect(examMatches(text, 'w9 325')).toBe(true);
    expect(examMatches(text, '中国語 西９号館')).toBe(true);
  });

  it('1 語でも合わなければ外し、何も打たなければ残す', () => {
    expect(examMatches(text, '中国語 本館')).toBe(false);
    expect(examMatches(text, '  ')).toBe(true);
  });
});

describe('試験の表示', () => {
  it('時限か時刻で枠を書く', () => {
    expect(formatSlot({ ...base, periods: [1, 2] })).toBe('1〜2限');
    expect(formatSlot({ ...base, periods: [3, 3] })).toBe('3限');
    expect(formatSlot({ ...base, startTime: '13:30', endTime: '15:10' })).toBe('13:30〜15:10');
  });

  it('教室は rooms を優先し、なければ room を区切る', () => {
    expect(roomList({ ...base, room: { ja: 'M-110,M-178' } })).toEqual(['M-110', 'M-178']);
    expect(roomList({ ...base, room: { ja: 'x' }, rooms: [{ ja: 'W9-325' }] })).toEqual(['W9-325']);
    expect(roomList({ ...base, room: null })).toEqual([]);
  });

  it('日付ごとにまとめ、時限の順に並べる', () => {
    const groups = groupByDate([
      { ...base, id: '1', date: '2026-11-26', periods: [1, 2] },
      { ...base, id: '2', date: '2026-11-25', periods: [5, 6] },
      { ...base, id: '3', date: '2026-11-25', periods: [1, 2] },
    ]);
    expect(groups.map((g) => [g.date, g.entries.map((e) => e.id)])).toEqual([
      ['2026-11-25', ['3', '2']],
      ['2026-11-26', ['1']],
    ]);
  });

  it('始まりが同じ時限は終わりの早い順にし、同じ枠を 1 か所にまとめる', () => {
    const [day] = groupByDate([
      { ...base, id: '1', periods: [5, 6], courseCode: 'A' },
      { ...base, id: '2', periods: [5, 8], courseCode: 'B' },
      { ...base, id: '3', periods: [5, 6], courseCode: 'C' },
      { ...base, id: '4', periods: [1, 4], courseCode: 'D' },
      { ...base, id: '5', periods: [1, 2], courseCode: 'E' },
    ]);
    const slots = groupBySlot(day?.entries ?? []);
    expect(slots.map((s) => [s.slot, s.entries.map((e) => e.id)])).toEqual([
      ['1〜2限', ['5']],
      ['1〜4限', ['4']],
      ['5〜6限', ['1', '3']],
      ['5〜8限', ['2']],
    ]);
  });

  it('2 時限ずつの枠の切れ目で始まって終わる範囲だけを時刻にする', () => {
    const pairs = [
      { periods: [1, 2] as [number, number], start: '8:50', end: '10:30' },
      { periods: [3, 4] as [number, number], start: '10:45', end: '12:25' },
      { periods: [7, 8] as [number, number], start: '15:25', end: '17:05' },
    ];
    expect(periodTime([1, 2], pairs)).toBe('8:50〜10:30');
    expect(periodTime([3, 8], pairs)).toBe('10:45〜17:05');
    expect(periodTime([2, 4], pairs)).toBeUndefined();
    expect(periodTime([5, 7], pairs)).toBeUndefined();
    expect(periodTime(undefined, pairs)).toBeUndefined();
  });

  it('その日以降で最初の日付を選ぶ', () => {
    const dates = ['2026-11-27', '2026-11-25', '2026-12-02'];
    expect(firstDateFrom(dates, '2026-11-26')).toBe('2026-11-27');
    expect(firstDateFrom(dates, '2026-11-25')).toBe('2026-11-25');
    expect(firstDateFrom(dates, '2026-12-21')).toBeUndefined();
  });

  it('1 日分を時限ごとにまとめる', () => {
    const slots = groupBySlot([
      { ...base, id: '1', periods: [1, 2] },
      { ...base, id: '2', periods: [1, 2] },
      { ...base, id: '3', periods: [3, 4] },
    ]);
    expect(slots.map((s) => [s.slot, s.entries.map((e) => e.id)])).toEqual([
      ['1〜2限', ['1', '2']],
      ['3〜4限', ['3']],
    ]);
  });

  it('一覧の最初と最後の日付を返す', () => {
    expect(dateRangeOf([])).toBeUndefined();
    expect(
      dateRangeOf([
        { ...base, id: '1', date: '2026-12-02' },
        { ...base, id: '2', date: '2026-11-25' },
        { ...base, id: '3', date: '2026-11-28' },
      ]),
    ).toEqual({ start: '2026-11-25', end: '2026-12-02' });
  });

  it('科目コードのクラス番号を外す', () => {
    expect(baseCourseCode('LAL.C203-04')).toBe('LAL.C203');
    expect(baseCourseCode('MTH.C211')).toBe('MTH.C211');
  });
});
