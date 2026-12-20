import { describe, expect, it } from 'vitest';
import { fitProjection, type MultiPolygon, shapePath } from '../../src/lib/map';

const square: MultiPolygon = [
  [
    [
      [139.68, 35.6],
      [139.69, 35.6],
      [139.69, 35.61],
      [139.68, 35.61],
      [139.68, 35.6],
    ],
  ],
];

describe('地図の座標', () => {
  it('北が上になり、幅に収まる', () => {
    const p = fitProjection([square], 1000, 10);
    const [x0, y0] = p.project([139.68, 35.61]);
    const [x1, y1] = p.project([139.69, 35.6]);
    expect([x0, y0]).toEqual([10, 10]);
    expect(x1).toBe(990);
    expect(y1).toBeGreaterThan(y0);
    expect(p.height).toBe(Math.round(y1 + 10));
  });

  it('輪ごとに M で始まり Z で閉じる', () => {
    const d = shapePath(square, fitProjection([square]));
    expect(d.startsWith('M')).toBe(true);
    expect(d.endsWith('Z')).toBe(true);
  });
});
