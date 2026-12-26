import { describe, expect, it } from 'vitest';
import { upcomingCards } from '../../src/lib/cards';
import { CARD_LIMIT, cardsByDay, cardsOn } from '../../src/lib/upcoming';
import { calendar2026 } from '../helpers/calendar';

const input = {
  calendars: [calendar2026],
  deadlines: [],
  published: {},
  names: { noClass: '授業なし', exam: '期末試験', examPublished: '期末試験', start: '授業開始' },
};

describe('日ごとの日付の札', () => {
  it('札は決めた枚数まで', () => {
    for (const { cards } of cardsByDay('2026-10-05', 60, input)) {
      expect(cards.length).toBeLessThanOrEqual(CARD_LIMIT);
    }
  });

  it('変わる日だけを持ち、開いた日のものを引ける', () => {
    const days = cardsByDay('2026-12-24', 30, input);
    expect(days.length).toBeLessThan(10);
    expect(cardsOn('2026-12-31', days)).toEqual(upcomingCards('2026-12-31', input, CARD_LIMIT));
    expect(cardsOn('2026-12-01', days)).toBeUndefined();
  });
});
