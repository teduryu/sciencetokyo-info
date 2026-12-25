import { describe, expect, it } from 'vitest';
import { answersByDay, answersOn, changedDays, homeAnswers } from '../../src/lib/home';
import { calendar2026 } from '../helpers/calendar';

const source = { title: '資料', url: 'https://example.com/a.pdf', checkedOn: '2026-12-25' };
const input = {
  calendars: [calendar2026],
  deadlines: [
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
  ],
  published: {},
  closures: [{ start: '2026-12-26', end: '2027-01-03' }],
  firstPeriod: '8:50',
};

describe('ホームの答え', () => {
  it('日程：授業の終わりと再開、次に変わる日', () => {
    expect(homeAnswers('2026-12-25', input).schedule).toEqual({
      a: '授業は12/26（土）まで。再開は1/4（月）',
      b: '1/11（月）は成人の日で休み、1/14（木）は月曜日の授業',
    });
    expect(homeAnswers('2026-12-28', input).schedule.a).toBe(
      '授業のない期間です。4Q の授業は1/4（月）から',
    );
    expect(homeAnswers('2027-01-20', input).schedule.a).toBe('4Q の授業は1/30（土）まで');
    expect(homeAnswers('2027-02-03', input).schedule.a).toBe('4Q の期末試験・補講は2/8（月）まで');
  });

  it('履修：次の締切を出し、近ければ目立たせる。終わった締切は続きに書く', () => {
    expect(homeAnswers('2026-12-25', input).registration).toEqual({
      a: '4Q 開講科目の追加申告（Web）は1/14（木）まで',
      b: '4Q 開講科目の申告取消（Web）は12/23（水）で終了',
      hot: true,
    });
    expect(homeAnswers('2026-11-01', input).registration.hot).toBeUndefined();
    expect(homeAnswers('2027-01-15', input).registration.a).toBe('履修申告・追加・取消のやり方');
  });

  it('試験：期間と、時間割が出ているか', () => {
    expect(homeAnswers('2026-12-25', input).exams).toEqual({
      a: '4Q は2/1（月）〜2/8（月）',
      b: '時間割はまだ出ていません',
    });
    const published = { ...input, published: { '2026-12-03': 120 } };
    expect(homeAnswers('2027-01-25', published).exams).toEqual({
      a: '4Q は2/1（月）〜2/8（月）',
      b: '時間割が出ています（120 件）',
      hot: true,
    });
  });

  it('成績：自動発行機が止まる期間は、近いときだけ書く', () => {
    expect(homeAnswers('2026-12-25', input).grades.b).toBe(
      '自動発行機は12/26（土）〜1/3（日）に止まります',
    );
    expect(homeAnswers('2027-01-04', input).grades.b).toBe(
      '届出・奨学金の窓口、困ったときの連絡先',
    );
  });

  it('日ごとの答えは変わる日だけを持ち、開いた日のものを引ける', () => {
    const days = answersByDay('2026-12-24', 30, input);
    expect(days.length).toBeLessThan(15);
    expect(answersOn('2026-12-31', days)?.schedule.a).toBe(
      homeAnswers('2026-12-31', input).schedule.a,
    );
    expect(answersOn('2026-12-01', days)).toBeUndefined();
  });
});

describe('授業が変わる日', () => {
  it('授業期間の外の祝日は出さない', () => {
    expect(changedDays([calendar2026], '2026-12-25').map((d) => d.date)).toEqual([
      '2027-01-11',
      '2027-01-14',
    ]);
  });
});
