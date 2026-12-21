import { describe, expect, it } from 'vitest';
import {
  bboxShape,
  fitProjection,
  type MultiPolygon,
  roundPosition,
  shapePath,
  simplifyLine,
} from '../../src/lib/map';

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

describe('線の間引き', () => {
  it('ほぼ一直線の途中の点を落とし、端は残す', () => {
    const line: [number, number][] = [
      [139.68, 35.6],
      [139.6805, 35.600001],
      [139.681, 35.6],
    ];
    expect(simplifyLine(line, 1.5)).toEqual([
      [139.68, 35.6],
      [139.681, 35.6],
    ]);
  });

  it('曲がり角は残す', () => {
    const line: [number, number][] = [
      [139.68, 35.6],
      [139.681, 35.6],
      [139.681, 35.601],
    ];
    expect(simplifyLine(line, 1.5)).toHaveLength(3);
  });

  it('座標を 6 桁に丸め、範囲を輪にする', () => {
    expect(roundPosition([139.12345678, 35.98765432])).toEqual([139.123457, 35.987654]);
    expect(bboxShape([1, 2, 3, 4])[0]?.[0]).toHaveLength(5);
  });
});
