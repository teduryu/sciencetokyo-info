/** 時限の時刻と、いまの時刻を比べる計算。 */

export interface Slot {
  start: string;
  end: string;
}

export type LiveState =
  /** 時限の中。left は終わりまでの分。 */
  | { kind: 'in'; index: number; left: number }
  /** 時限の前。left は次の始まりまでの分。 */
  | { kind: 'before'; index: number; left: number }
  | { kind: 'done' };

const minutes = (time: string) => {
  const [h, m] = time.split(':').map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
};

/** time は "10:50"。slots は早い順。 */
export function liveState(slots: Slot[], time: string): LiveState {
  const now = minutes(time);
  for (const [index, slot] of slots.entries()) {
    if (now < minutes(slot.start))
      return { kind: 'before', index, left: minutes(slot.start) - now };
    if (now < minutes(slot.end)) return { kind: 'in', index, left: minutes(slot.end) - now };
  }
  return { kind: 'done' };
}

/** 東京のいまの時刻（"10:50"）。 */
export function tokyoTime(now: Date): string {
  return now.toLocaleTimeString('ja-JP', {
    timeZone: 'Asia/Tokyo',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
}
