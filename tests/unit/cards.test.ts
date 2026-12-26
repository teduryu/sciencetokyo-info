import { describe, expect, it } from 'vitest';
import {
  allCards,
  cardView,
  changedCards,
  deadlineName,
  leftText,
  registrationCards,
  upcomingCards,
} from '../../src/lib/cards';
import { calendar2026 } from '../helpers/calendar';

const source = { title: '資料', url: 'https://example.com/a.pdf', checkedOn: '2026-12-25' };
const deadlines = [
  {
    id: 'reg',
    kind: 'register' as const,
    date: '2026-10-17',
    label: '3Q・4Q の履修申告（本登録）の締切',
    source,
  },
  {
    id: 'c',
    kind: 'cancel' as const,
    date: '2026-12-23',
    label: '4Q 開講科目の申告取消（Web）の締切',
    source,
  },
  {
    id: 'a',
    kind: 'add' as const,
    date: '2027-01-14',
    label: '4Q 開講科目の追加申告（Web）の締切',
    source,
  },
];
const input = {
  calendars: [calendar2026],
  deadlines,
  published: {},
  names: { noClass: '授業なし', exam: '期末試験', examPublished: '時間割あり', start: '授業開始' },
};
const words = {
  tags: { deadline: '締切', exam: '試験', off: '休み', swap: '振替', start: '開始', done: '終了' },
  left: 'あと {n} 日',
  today: '今日',
  tomorrow: '明日',
  untilToday: '今日まで',
  untilTomorrow: '明日まで',
  ongoing: 'いま',
};

describe('日付の札', () => {
  it('締切・休み・振替・試験を日付の順に並べ、過ぎたものは出さない', () => {
    expect(allCards('2026-12-25', input).map((c) => [c.kind, c.start, c.label])).toEqual([
      ['off', '2026-12-27', '授業なし'],
      ['off', '2027-01-11', '成人の日'],
      ['deadline', '2027-01-14', '4Q 追加申告（Web）'],
      ['swap', '2027-01-14', '月曜日の授業'],
      ['exam', '2027-02-01', '4Q 期末試験'],
    ]);
  });

  it('時間割が出たら、試験の札に書く', () => {
    const published = { ...input, published: { '2026-12-03': 120 } };
    expect(allCards('2027-01-20', published).at(-1)?.label).toBe('4Q 時間割あり');
  });

  it('枚数を絞っても、次の締切と次の試験は残す', () => {
    expect(upcomingCards('2026-12-25', input, 3).map((c) => c.kind)).toEqual([
      'off',
      'deadline',
      'exam',
    ]);
  });

  it('同じ理由で続く休みは 1 枚にまとめる', () => {
    const label = { ja: '入試関係業務のため授業休み' };
    const calendar = {
      ...calendar2026,
      days: [
        { date: '2027-01-22', type: 'no-class' as never, label },
        { date: '2027-01-23', type: 'no-class' as never, label },
      ],
    };
    expect(changedCards([calendar], '2026-12-25')).toMatchObject([
      { kind: 'off', start: '2027-01-22', end: '2027-01-23', label: '入試関係業務' },
    ]);
  });

  it('授業期間の外の祝日は出さない', () => {
    expect(changedCards([calendar2026], '2026-12-25').map((c) => c.start)).toEqual([
      '2027-01-11',
      '2027-01-14',
    ]);
  });

  it('履修は種類ごとに 1 枚。いまできるものが先、終わったものが後', () => {
    expect(registrationCards(deadlines, '2026-12-25').map((c) => [c.kind, c.label])).toEqual([
      ['deadline', '4Q 追加申告（Web）'],
      ['done', '3Q・4Q 履修申告'],
      ['done', '4Q 申告取消（Web）'],
    ]);
    expect(deadlineName('4Q 開講科目の追加申告（Web）の締切')).toBe('4Q 追加申告（Web）');
  });
});

describe('札の言葉', () => {
  const span = {
    kind: 'off' as const,
    label: 'x',
    href: '#',
    start: '2026-12-27',
    end: '2027-01-03',
  };
  const day = { ...span, end: '2026-12-27' };
  const deadline = { ...day, kind: 'deadline' as const };

  it('あと何日・明日・今日・期間の途中', () => {
    expect(leftText(span, '2026-12-20', words)).toBe('あと 7 日');
    expect(leftText(span, '2026-12-26', words)).toBe('明日');
    expect(leftText(span, '2026-12-30', words)).toBe('いま');
    expect(leftText(span, '2027-01-03', words)).toBe('今日まで');
    expect(leftText(day, '2026-12-27', words)).toBe('今日');
    expect(leftText(deadline, '2026-12-26', words)).toBe('明日まで');
    expect(leftText(deadline, '2026-12-27', words)).toBe('今日まで');
    expect(leftText({ ...deadline, kind: 'done' }, '2026-12-30', words)).toBe('');
  });

  it('日付と曜日を分け、1 日だけなら終わりの日を持たない', () => {
    expect(cardView(span, '2026-12-20', words)).toMatchObject({
      tag: '休み',
      start: { day: '12/27', week: '日' },
      end: { day: '1/3', week: '日' },
    });
    expect(cardView(day, '2026-12-20', words).end).toBeUndefined();
  });
});
