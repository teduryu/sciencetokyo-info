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
