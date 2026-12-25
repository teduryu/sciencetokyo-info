import { describe, expect, it } from 'vitest';
import { CARD_LIMIT, homeByDay, homeDay, homeOn, shortRange } from '../../src/lib/home';
import { calendar2026 } from '../helpers/calendar';

const input = {
  calendars: [calendar2026],
  deadlines: [],
  published: {},
  names: { noClass: '授業なし', exam: '期末試験', examPublished: '期末試験', start: '授業開始' },
  closures: [{ start: '2026-12-26', end: '2027-01-03' }],
};

describe('ホームの日ごとの内容', () => {
  it('発行機が止まる期間は、近いときだけ書く', () => {
    expect(homeDay('2026-12-25', input).stop).toEqual({ start: '2026-12-26', end: '2027-01-03' });
    expect(homeDay('2026-12-01', input).stop).toBeUndefined();
    expect(homeDay('2027-01-04', input).stop).toBeUndefined();
  });

  it('札は決めた枚数まで', () => {
    expect(homeDay('2026-10-05', input).cards.length).toBeLessThanOrEqual(CARD_LIMIT);
  });

  it('変わる日だけを持ち、開いた日のものを引ける', () => {
    const days = homeByDay('2026-12-24', 30, input);
    expect(days.length).toBeLessThan(10);
    expect(homeOn('2026-12-31', days)?.cards).toEqual(homeDay('2026-12-31', input).cards);
    expect(homeOn('2026-12-01', days)).toBeUndefined();
  });

  it('ボタンに添える期間は短く書く', () => {
    expect(shortRange({ start: '2026-12-26', end: '2027-01-03' })).toBe('12/26–1/3');
    expect(shortRange({ start: '2026-12-26', end: '2026-12-26' })).toBe('12/26');
  });
});
