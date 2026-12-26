import { describe, expect, it } from 'vitest';
import { liveState, tokyoTime } from '../../src/lib/live';

const slots = [
  { start: '8:50', end: '10:30' },
  { start: '10:45', end: '12:25' },
];

describe('いまの時限', () => {
  it('前・中・後を分け、残りの分を出す', () => {
    expect(liveState(slots, '08:30')).toEqual({ kind: 'before', index: 0, left: 20 });
    expect(liveState(slots, '08:50')).toEqual({ kind: 'in', index: 0, left: 100 });
    expect(liveState(slots, '10:30')).toEqual({ kind: 'before', index: 1, left: 15 });
    expect(liveState(slots, '12:25')).toEqual({ kind: 'done' });
  });

  it('端末の場所に関係なく、東京の時刻で見る', () => {
    expect(tokyoTime(new Date('2026-12-26T01:05:00Z'))).toBe('10:05');
  });
});
