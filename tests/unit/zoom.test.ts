import { describe, expect, it } from 'vitest';
import {
  clampZoom,
  distance,
  easeOut,
  presetFor,
  scrollAfterZoom,
  wheelFactor,
  ZOOM_MAX,
  ZOOM_MIN,
} from '../../src/lib/zoom';

describe('easeOut', () => {
  it('0 から 1 へ、先に大きく進む', () => {
    expect(easeOut(0)).toBe(0);
    expect(easeOut(1)).toBe(1);
    expect(easeOut(0.5)).toBeGreaterThan(0.5);
  });
});

describe('clampZoom', () => {
  it('1〜8 倍に収める', () => {
    expect(clampZoom(0.5)).toBe(ZOOM_MIN);
    expect(clampZoom(20)).toBe(ZOOM_MAX);
    expect(clampZoom(3)).toBe(3);
    expect(clampZoom(Number.NaN)).toBe(ZOOM_MIN);
  });
});

describe('wheelFactor', () => {
  it('上へ回すと拡大、下へ回すと縮小', () => {
    expect(wheelFactor(-100)).toBeGreaterThan(1);
    expect(wheelFactor(100)).toBeLessThan(1);
    expect(wheelFactor(0)).toBe(1);
  });

  it('1 回で 2 倍を超えない', () => {
    expect(wheelFactor(-10_000)).toBe(2);
    expect(wheelFactor(10_000)).toBe(0.5);
  });

  it('行単位のホイールも px に直す', () => {
    expect(wheelFactor(-3, 1)).toBeCloseTo(wheelFactor(-48));
  });
});

describe('scrollAfterZoom', () => {
  it('指した点の下の場所が動かない', () => {
    // 枠の左から 100px の点を指して、1 倍から 2 倍へ
    expect(scrollAfterZoom(0, 100, 1, 2)).toBe(100);
    // 2 倍でスクロール 100 のとき、同じ点を指して 4 倍へ
    expect(scrollAfterZoom(100, 100, 2, 4)).toBe(300);
  });

  it('負のスクロールにはしない', () => {
    expect(scrollAfterZoom(0, 100, 2, 1)).toBe(0);
  });
});

describe('presetFor', () => {
  it('1・2・4 倍に近いときだけボタンを返す', () => {
    expect(presetFor(1)).toBe(1);
    expect(presetFor(2.01)).toBe(2);
    expect(presetFor(3)).toBeUndefined();
  });
});

describe('distance', () => {
  it('2 点の距離', () => {
    expect(distance({ x: 0, y: 0 }, { x: 3, y: 4 })).toBe(5);
  });
});
