/** 場所のページの地図の拡大（ホイール・ピンチ）の計算。DOM には触らない。 */

export const ZOOM_MIN = 1;
export const ZOOM_MAX = 8;
/** ボタンで選べる大きさ。ホイールやピンチでこの値に近づいたら、そのボタンを選んだ形にする。 */
export const ZOOM_PRESETS = [1, 2, 4] as const;

export function clampZoom(scale: number): number {
  if (!Number.isFinite(scale)) return ZOOM_MIN;
  return Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, scale));
}

/**
 * ホイール 1 回分の倍率。deltaMode が 1（行）のときは 1 行を 16px と見る。
 * 下へ回すと縮小、上へ回すと拡大。1 回で 2 倍を超えないようにする。
 */
export function wheelFactor(deltaY: number, deltaMode = 0): number {
  const px = deltaMode === 1 ? deltaY * 16 : deltaMode === 2 ? deltaY * 400 : deltaY;
  const limited = Math.max(-200, Math.min(200, px));
  return 2 ** (-limited / 200);
}

/**
 * 倍率を変えたあとも、枠の中の点 at（枠の左上から）の下にある地図の場所が動かないようにする、
 * 新しいスクロール位置。
 */
export function scrollAfterZoom(scroll: number, at: number, from: number, to: number): number {
  const content = (scroll + at) / from;
  return Math.max(0, content * to - at);
}

/** 今の倍率が合うボタン（1・2・4 倍）。どれでもなければ undefined。 */
export function presetFor(scale: number): (typeof ZOOM_PRESETS)[number] | undefined {
  return ZOOM_PRESETS.find((p) => Math.abs(p - scale) < 0.02);
}

/** 2 本の指の距離。 */
export function distance(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** 動きの終わりをゆるめる（0〜1）。 */
export function easeOut(p: number): number {
  return 1 - (1 - p) ** 3;
}
