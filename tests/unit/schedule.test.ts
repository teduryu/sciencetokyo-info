import { describe, expect, it } from 'vitest';
import {
  buildMonthCalendar,
  buildQuarterSummaries,
  buildSchedule,
  deadlineState,
  deadlineSteps,
  groupByMonth,
  splitMonthItems,
} from '../../src/lib/schedule';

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

  it('手書きの項目は出典を持つ', () => {
    expect(items.find((i) => i.kind === 'deadline')?.source).toEqual(source);
  });

  it('クォーター概要を作り、今日を含むクォーターを current にする', () => {
    const summaries = buildQuarterSummaries(calendar, '2026-12-21');
    expect(summaries).toHaveLength(1);
    expect(summaries[0]).toMatchObject({
      quarter: '4Q',
      current: true,
    });
    expect(buildQuarterSummaries(calendar, '2027-03-01')[0]?.current).toBe(false);
  });

  it('月の項目を期間（授業・試験）と個別の予定に分ける', () => {
    const jan = groupByMonth(items).find((g) => g.key === '2027-01');
    const split = splitMonthItems(jan?.items ?? []);
    expect(split.periods.map((i) => i.kind)).toEqual(['class']);
    expect(split.events.map((i) => i.kind)).toEqual([
      'holiday',
      'deadline',
      'replacement',
      'event',
    ]);
  });

  it('月間カレンダーは月をまたぐ期間も反映し、締切を最優先にする', () => {
    const janItems = groupByMonth(items).find((g) => g.key === '2027-01')?.items ?? [];
    const weeks = buildMonthCalendar('2027-01', items, janItems, '2027-01-14');
    const flat = weeks.flat().filter((c): c is NonNullable<typeof c> => c !== null);
    expect(flat).toHaveLength(31);

    // 1/2 は前月から続く「授業のない期間」が反映される
    const jan2 = flat.find((c) => c.day === 2);
    expect(jan2?.primaryKind).toBe('break');

    // 1/14 は締切と振替と授業が重なり、締切が最優先＆今日扱いになる
    const jan14 = flat.find((c) => c.day === 14);
    expect(jan14?.isToday).toBe(true);
    expect(jan14?.primaryKind).toBe('deadline');
    expect(jan14?.anchorId).toBe('deadline-add');
  });
});

describe('履修の期限の流れ', () => {
  const list = [
    {
      id: 'reg',
      kind: 'register' as const,
      date: '2026-09-28',
      endDate: '2026-10-17',
      label: '申告期間',
      source,
    },
    { id: 'reg-end', kind: 'register' as const, date: '2026-10-17', label: '本登録の締切', source },
    { id: 'open', kind: 'open' as const, date: '2026-10-19', label: '受付開始', source },
    { id: 'add', kind: 'add' as const, date: '2027-01-14', label: '追加申告の締切', source },
    { id: 'cancel', kind: 'cancel' as const, date: '2026-12-23', label: '申告取消の締切', source },
  ];

  it('期間・締切を終わりの順に並べ、終わっていない最初のものを now にする', () => {
    expect(deadlineSteps(list, '2026-12-25').map((s) => [s.id, s.state])).toEqual([
      ['reg', 'done'],
      ['cancel', 'done'],
      ['add', 'now'],
    ]);
    expect(deadlineSteps(list, '2026-12-23').map((s) => s.state)).toEqual(['done', 'now', 'later']);
    expect(deadlineSteps(list, '2026-12-23')[2]).toMatchObject({
      when: '1/14（木）まで',
      label: '追加申告',
    });
  });

  it('種類ごとに、次の締切か、最後に過ぎた締切を返す', () => {
    expect(deadlineState(list, 'cancel', '2026-12-23')).toMatchObject({ open: true });
    expect(deadlineState(list, 'cancel', '2026-12-24')).toMatchObject({
      open: false,
      entry: { id: 'cancel' },
    });
    expect(deadlineState(list, 'register', '2026-10-01')?.entry.id).toBe('reg-end');
    expect(deadlineState([], 'add', '2026-10-01')).toBeUndefined();
  });
});
