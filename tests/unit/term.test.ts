import { describe, expect, it } from 'vitest';
import {
  buildSegments,
  positionIn,
  segmentLabels,
  termFor,
  termHeadline,
  termsOf,
} from '../../src/lib/term';
import { calendar2026 } from '../helpers/calendar';

const terms = termsOf([calendar2026]);
const words = {
  inClass: 'いまは {q} の授業期間',
  inExam: 'いまは {q} の期末試験の期間',
  inBreak: 'いまは授業のない期間（{q}）',
  between: 'いまは学期の間',
  toExam: '試験まで あと {n} 日',
  toExamEnd: '終わりまで あと {n} 日',
  toClass: '{q} の始まりまで あと {n} 日',
  lastDay: '今日が最終日',
};

describe('学期の帯', () => {
  const q4 = terms[1];
  if (!q4) throw new Error('4Q がない');
  const segments = buildSegments(q4, q4.teaching, q4.exams);

  it('授業・休み・試験に切り、幅の合計は 100% になる', () => {
    expect(segments.map((s) => [s.kind, s.start])).toEqual([
      ['class', '2026-12-03'],
      ['break', '2026-12-27'],
      ['class', '2027-01-04'],
      ['break', '2027-01-31'],
      ['exam', '2027-02-01'],
    ]);
    expect(Math.round(segments.reduce((n, s) => n + s.width, 0))).toBe(100);
  });

  it('名前は重ならないものだけを左から順に出し、試験は必ず出す', () => {
    const labels = segmentLabels(segments, { class: '授業', exam: '試験', break: '休み' });
    expect(labels.map((l) => l.text)).toEqual(['12/3 授業', '休み', '1/4 授業', '2/1 試験']);
  });

  it('今日の位置は、期間の外では出さない', () => {
    expect(positionIn(q4, '2026-12-02')).toBeUndefined();
    expect(positionIn(q4, '2026-12-25')).toBeCloseTo(33.09, 1);
  });
});

describe('いまの言い方', () => {
  it('授業期間は試験まで、試験期間は終わりまで、学期の間は次の始まりまでを数える', () => {
    expect(termHeadline('2026-12-25', terms, words)).toEqual({
      now: 'いまは 4Q の授業期間',
      next: '試験まで あと 38 日',
    });
    expect(termHeadline('2026-12-30', terms, words).now).toBe('いまは授業のない期間（4Q）');
    expect(termHeadline('2027-02-05', terms, words).next).toBe('終わりまで あと 3 日');
    expect(termHeadline('2027-02-08', terms, words).next).toBe('今日が最終日');
    expect(termHeadline('2026-09-30', terms, words)).toEqual({
      now: 'いまは学期の間',
      next: '3Q の始まりまで あと 1 日',
    });
    expect(termHeadline('2027-02-09', terms, words)).toEqual({ now: '', next: '' });
  });

  it('学期の間は次のクォーターを選ぶ', () => {
    expect(termFor('2026-09-01', terms)?.quarter).toBe('3Q');
  });
});
