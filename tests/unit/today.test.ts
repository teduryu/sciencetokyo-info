import { describe, expect, it } from 'vitest';
import { parseExcerpt } from '../../src/lib/excerpt';
import { dayStatus, dayStatuses, upcomingDeadlines } from '../../src/lib/today';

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

  it('期限は締切の早い順に、今日以降のものだけ', () => {
    const source = { title: 's', url: 'https://example.com', checkedOn: '2026-12-20' };
    const items = [
      {
        id: 'b',
        start: '2027-01-14',
        end: '2027-01-14',
        kind: 'deadline' as const,
        label: 'B',
        source,
      },
      {
        id: 'a',
        start: '2026-12-23',
        end: '2026-12-23',
        kind: 'deadline' as const,
        label: 'A',
        source,
      },
      {
        id: 'x',
        start: '2026-11-10',
        end: '2026-11-10',
        kind: 'deadline' as const,
        label: 'X',
        source,
      },
      { id: 'c', start: '2026-12-21', end: '2026-12-21', kind: 'class' as const, label: 'C' },
    ];
    expect(upcomingDeadlines(items, '2026-12-20').map((d) => d.id)).toEqual(['a', 'b']);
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
