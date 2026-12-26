import { describe, expect, it } from 'vitest';
import { initialMonth, matches, stepMonth } from '../../src/lib/planner';

describe('日程のカレンダー', () => {
  const keys = ['2026-04', '2026-05', '2026-08', '2026-12'];

  it('今月を開き、予定のない月なら次の月を開く', () => {
    expect(initialMonth(keys, '2026-05')).toBe('2026-05');
    expect(initialMonth(keys, '2026-06')).toBe('2026-08');
    expect(initialMonth(keys, '2027-01')).toBe('2026-12');
    expect(initialMonth([], '2027-01')).toBeUndefined();
  });

  it('月を前後にめくり、端で止まる', () => {
    expect(stepMonth(keys, '2026-05', 1)).toBe('2026-08');
    expect(stepMonth(keys, '2026-05', -1)).toBe('2026-04');
    expect(stepMonth(keys, '2026-04', -1)).toBeUndefined();
    expect(stepMonth(keys, '2026-12', 1)).toBeUndefined();
  });

  it('種類で絞ると、これからの予定だけになる', () => {
    const holiday = { kind: 'holiday', end: '2027-01-11' };
    expect(matches(holiday, 'off', '2026-12-26')).toBe(true);
    expect(matches(holiday, 'off', '2027-01-12')).toBe(false);
    expect(matches(holiday, 'exam', '2026-12-26')).toBe(false);
    expect(matches(holiday, 'all', '2027-01-12')).toBe(true);
  });
});
