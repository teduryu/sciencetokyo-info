import { describe, expect, it } from 'vitest';
import { parseExcerpt } from '../../src/lib/excerpt';
import {
  dayStatus,
  dayStatuses,
  pickUpcoming,
  untilText,
  upcomingDate,
  upcomingItems,
} from '../../src/lib/today';

const calendar = {
  quarters: {
    '3Q': { start: '2026-10-01', end: '2026-12-02' },
    '4Q': { start: '2026-12-03', end: '2027-02-08' },
  },
  teachingRanges: {
    '3Q': [{ start: '2026-10-01', end: '2026-11-24' }],
    '4Q': [
      { start: '2026-12-03', end: '2026-12-26' },
      { start: '2027-01-04', end: '2027-01-30' },
    ],
  },
  examRanges: {
    '3Q': [{ start: '2026-11-25', end: '2026-12-02' }],
    '4Q': [{ start: '2027-02-01', end: '2027-02-08' }],
  },
  days: [
    { date: '2026-11-23', type: 'holiday' as const, label: { ja: '勤労感謝の日（国民の祝日）' } },
    { date: '2027-01-01', type: 'holiday' as const, label: { ja: '元日（国民の祝日）' } },
    { date: '2027-01-14', type: 'replacement' as const, label: { ja: '月曜日の授業' } },
  ],
};

describe('今日の状態', () => {
  it('授業期間の平日は何曜日の授業か', () => {
    expect(dayStatus('2026-12-21', [calendar])).toMatchObject({
      kind: 'class',
      text: '月曜日の授業の日です（4Q）。',
    });
  });

  it('振替の日は振替先の曜日', () => {
    expect(dayStatus('2027-01-14', [calendar]).text).toBe('月曜日の授業を行う日です（振替、4Q）。');
  });

  it('授業期間中の祝日は授業なし', () => {
    expect(dayStatus('2026-11-23', [calendar])).toMatchObject({ kind: 'off' });
  });

  it('日曜日は授業なし、土曜日は授業期間中とだけ書く', () => {
    expect(dayStatus('2026-12-20', [calendar]).kind).toBe('off');
    expect(dayStatus('2026-12-19', [calendar]).text).toBe('土曜日です（4Q の授業期間中）。');
  });

  it('試験期間', () => {
    expect(dayStatus('2026-11-30', [calendar]).kind).toBe('exam');
  });

  it('授業期間の切れ目と、クォーターの外', () => {
    expect(dayStatus('2026-12-30', [calendar]).kind).toBe('break');
    expect(dayStatus('2027-01-01', [calendar]).text).toBe(
      '授業のない期間です（元日（国民の祝日））。',
    );
    expect(dayStatus('2026-09-15', [calendar]).kind).toBe('break');
  });

  it('連続した日付を作る', () => {
    expect(dayStatuses('2026-12-31', 3, [calendar]).map((s) => s.date)).toEqual([
      '2026-12-31',
      '2027-01-01',
      '2027-01-02',
    ]);
  });

  it('この先の予定は、期限は締切の日、ほかは始まりの日で並べ、授業期間は出さない', () => {
    const source = { title: 's', url: 'https://example.com', checkedOn: '2026-12-20' };
    const items = [
      { id: 'c', start: '2026-12-01', end: '2027-02-01', kind: 'class' as const, label: 'C' },
      {
        id: 'd',
        start: '2026-12-10',
        end: '2026-12-23',
        kind: 'deadline' as const,
        label: 'D',
        source,
      },
      { id: 'w', start: '2026-12-26', end: '2027-01-04', kind: 'break' as const, label: 'W' },
      { id: 'e', start: '2027-02-01', end: '2027-02-08', kind: 'exam' as const, label: 'E' },
      { id: 'old', start: '2026-12-01', end: '2026-12-01', kind: 'holiday' as const, label: 'O' },
      { id: 'ny', start: '2027-01-01', end: '2027-01-01', kind: 'holiday' as const, label: '元日' },
    ];
    const up = upcomingItems(items, '2026-12-20');
    expect(up.map((i) => [i.id, i.on])).toEqual([
      ['d', '2026-12-23'],
      ['w', '2026-12-26'],
      ['e', '2027-02-01'],
    ]);
    expect(pickUpcoming(up, '2026-12-24', 3).map((i) => i.id)).toEqual(['w', 'e']);
    expect(pickUpcoming(up, '2026-12-20', 2).map((i) => i.id)).toEqual(['d', 'w']);
    expect(up.slice(0, 2).map(upcomingDate)).toEqual(['12/23（水）', '12/26（土）〜1/4（月）']);
  });

  it('同じ日なら期限を先に出す', () => {
    const source = { title: 's', url: 'https://example.com', checkedOn: '2026-12-20' };
    const items = [
      { id: 'h', start: '2027-01-11', end: '2027-01-11', kind: 'holiday' as const, label: 'H' },
      {
        id: 'd',
        start: '2027-01-11',
        end: '2027-01-11',
        kind: 'deadline' as const,
        label: 'D',
        source,
      },
    ];
    expect(upcomingItems(items, '2027-01-01').map((i) => i.id)).toEqual(['d', 'h']);
  });

  it('予定までの言い方', () => {
    const words = {
      left: 'あと {n} 日',
      todayEnd: '今日まで',
      todayStart: '今日から',
      todayOnly: '今日',
    };
    const base = { id: 'x', label: 'X' };
    const deadline = {
      ...base,
      kind: 'deadline' as const,
      on: '2026-12-23',
      start: '2026-12-23',
      end: '2026-12-23',
    };
    const range = {
      ...base,
      kind: 'break' as const,
      on: '2026-12-26',
      start: '2026-12-26',
      end: '2027-01-04',
    };
    const day = {
      ...base,
      kind: 'holiday' as const,
      on: '2027-01-11',
      start: '2027-01-11',
      end: '2027-01-11',
    };
    expect(untilText(deadline, '2026-12-21', words)).toBe('あと 2 日');
    expect(untilText(deadline, '2026-12-23', words)).toBe('今日まで');
    expect(untilText(range, '2026-12-26', words)).toBe('今日から');
    expect(untilText(day, '2027-01-11', words)).toBe('今日');
  });
});

describe('検索の抜粋', () => {
  it('強調と文字に分け、タグと実体参照は文字に戻す', () => {
    expect(parseExcerpt('教室 <mark>W9-323</mark> &amp; <b>x</b>')).toEqual([
      { text: '教室 ', mark: false },
      { text: 'W9-323', mark: true },
      { text: ' & x', mark: false },
    ]);
  });
});
