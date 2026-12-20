import { describe, expect, it } from 'vitest';
import { buildSchedule, groupByMonth, nextDeadline } from '../../src/lib/schedule';

const calendar = {
  quarters: { '4Q': { start: '2026-12-03', end: '2027-02-08' } },
  teachingRanges: {
    '4Q': [
      { start: '2026-12-03', end: '2026-12-26' },
      { start: '2027-01-04', end: '2027-01-30' },
    ],
  },
  examRanges: { '4Q': [{ start: '2027-02-01', end: '2027-02-08' }] },
  days: [
    { date: '2027-01-01', type: 'holiday' as const, label: { ja: '元日（国民の祝日）' } },
    { date: '2027-01-14', type: 'replacement' as const, label: { ja: '月曜日の授業' } },
  ],
};

const source = { title: '資料', url: 'https://example.com/a.pdf', checkedOn: '2026-12-20' };

describe('日程の時系列', () => {
  const items = buildSchedule(
    calendar,
    [{ id: 'x', startDate: '2027-01-22', endDate: '2027-01-24', label: { ja: '入試関係業務' } }],
    [{ id: 'add', date: '2027-01-14', label: '追加申告の締切', source }],
  );

  it('授業期間の切れ目を「授業のない期間」として出す', () => {
    const gap = items.find((i) => i.kind === 'break');
    expect(gap).toMatchObject({ start: '2026-12-27', end: '2027-01-03' });
  });

  it('同じ日なら期限を先に出す', () => {
    const sameDay = items.filter((i) => i.start === '2027-01-14').map((i) => i.kind);
    expect(sameDay).toEqual(['deadline', 'replacement']);
  });

  it('振替は「〜を行う日」と書く', () => {
    expect(items.find((i) => i.kind === 'replacement')?.label).toBe('月曜日の授業を行う日');
  });

  it('始まりの月でまとめる', () => {
    expect(groupByMonth(items).map((g) => g.key)).toEqual(['2026-12', '2027-01', '2027-02']);
  });

  it('次の期限は今日以降でいちばん近いもの', () => {
    expect(nextDeadline(items, '2027-01-14')?.id).toBe('deadline-add');
    expect(nextDeadline(items, '2027-01-15')).toBeUndefined();
  });

  it('手書きの項目は出典を持つ', () => {
    expect(items.find((i) => i.kind === 'deadline')?.source).toEqual(source);
  });
});
