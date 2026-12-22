/** キャンパスの建物の形（WGS84 の [経度, 緯度]）を、静的な SVG の座標に直す。 */

export type Position = [number, number];
export type MultiPolygon = Position[][][];

export interface Projection {
  width: number;
  height: number;
  project: (p: Position) => [number, number];
}

/** 建物の形が収まる範囲に合わせ、緯度の分だけ経度を縮めて（正距円筒）、幅 width にする。 */
export function fitProjection(shapes: MultiPolygon[], width = 1000, padding = 16): Projection {
  let minX = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  for (const shape of shapes) {
    for (const polygon of shape) {
      for (const ring of polygon) {
        for (const [x, y] of ring) {
          minX = Math.min(minX, x);
          maxX = Math.max(maxX, x);
          minY = Math.min(minY, y);
          maxY = Math.max(maxY, y);
        }
      }
    }
  }
  const k = Math.cos((((minY + maxY) / 2) * Math.PI) / 180);
  const spanX = Math.max((maxX - minX) * k, 1e-9);
  const spanY = Math.max(maxY - minY, 1e-9);
  const scale = (width - padding * 2) / spanX;
  const height = Math.round(spanY * scale + padding * 2);
  return {
    width,
    height,
    project: ([x, y]) => [
      round(padding + (x - minX) * k * scale),
      round(padding + (maxY - y) * scale),
    ],
  };
}

const round = (n: number) => Math.round(n * 10) / 10;

/** SVG の path の d。外側と穴の輪を 1 本にまとめる（fill-rule="evenodd" で穴を抜く）。 */
export function shapePath(shape: MultiPolygon, projection: Projection): string {
  return shape
    .flatMap((polygon) =>
      polygon.map((ring) => `M${ring.map((p) => projection.project(p).join(' ')).join('L')}Z`),
    )
    .join('');
}

/** 2 点の間の距離（メートル、近いところだけの近似）。 */
function metersBetween(a: Position, b: Position): number {
  const k = Math.cos((((a[1] + b[1]) / 2) * Math.PI) / 180);
  const dx = (a[0] - b[0]) * k * 111_320;
  const dy = (a[1] - b[1]) * 111_320;
  return Math.hypot(dx, dy);
}

/** 点 p から線分 ab までの距離（メートル）。 */
function distanceToSegment(p: Position, a: Position, b: Position): number {
  const k = Math.cos((a[1] * Math.PI) / 180);
  const ax = a[0] * k;
  const bx = b[0] * k;
  const px = p[0] * k;
  const dx = bx - ax;
  const dy = b[1] - a[1];
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (p[1] - a[1]) * dy) / len2));
  const q: Position = [(ax + t * dx) / k, a[1] + t * dy];
  return metersBetween(p, q);
}

/** 線を間引く（Douglas–Peucker）。tolerance メートル以内のずれの点を落とす。端の点は残す。 */
export function simplifyLine(points: Position[], tolerance: number): Position[] {
  if (points.length <= 2) return points;
  const keep = new Array<boolean>(points.length).fill(false);
  keep[0] = true;
  keep[points.length - 1] = true;
  const stack: [number, number][] = [[0, points.length - 1]];
  while (stack.length > 0) {
    const [start, end] = stack.pop() as [number, number];
    let worst = -1;
    let worstDistance = tolerance;
    for (let i = start + 1; i < end; i++) {
      const d = distanceToSegment(
        points[i] as Position,
        points[start] as Position,
        points[end] as Position,
      );
      if (d > worstDistance) {
        worst = i;
        worstDistance = d;
      }
    }
    if (worst >= 0) {
      keep[worst] = true;
      stack.push([start, worst], [worst, end]);
    }
  }
  return points.filter((_, i) => keep[i]);
}

/** 経度・緯度を小数 6 桁（約 10 cm）に丸める。 */
export function roundPosition([x, y]: Position): Position {
  return [Math.round(x * 1e6) / 1e6, Math.round(y * 1e6) / 1e6];
}

/** 範囲 [西, 南, 東, 北] を、外側の輪 1 本の形にする（投影の枠に使う）。 */
export function bboxShape([w, s, e, n]: [number, number, number, number]): MultiPolygon {
  return [
    [
      [
        [w, s],
        [e, s],
        [e, n],
        [w, n],
        [w, s],
      ],
    ],
  ];
}
