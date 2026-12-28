/** 下から出る窓を、下へ払って閉じるかどうか（ADR 0012）。 */

/** 指が触れて動いただけの揺れ（px）。これより小さい動きは押したものとみなす。 */
const JITTER = 12;
/** 速く払ったとみなす速さ（px/ms）。 */
const FLICK = 0.45;

/** moved: 下へ動いた量（px）、ms: 触れていた時間、height: 窓の高さ。 */
export function closesSheet(moved: number, ms: number, height: number): boolean {
  if (moved < JITTER) return false;
  return moved > height / 3 || moved / Math.max(ms, 1) > FLICK;
}
