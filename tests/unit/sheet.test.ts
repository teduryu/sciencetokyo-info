import { describe, expect, it } from 'vitest';
import { closesSheet } from '../../src/lib/sheet';

describe('下から出る窓を払って閉じる', () => {
  it('3 分の 1 より大きく下げたら、ゆっくりでも閉じる', () => {
    expect(closesSheet(120, 2000, 300)).toBe(true);
    expect(closesSheet(90, 2000, 300)).toBe(false);
  });

  it('短くても速く払えば閉じる', () => {
    expect(closesSheet(60, 100, 300)).toBe(true);
  });

  it('押したときの小さな揺れや、上への動きでは閉じない', () => {
    expect(closesSheet(8, 5, 300)).toBe(false);
    expect(closesSheet(-200, 100, 300)).toBe(false);
  });
});
