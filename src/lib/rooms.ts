/**
 * 教室の文字列を Isct-Data の教室表（rooms/v1）で引く。引き方は Isct-Data の docs/rooms.md と
 * scripts/room_table.py の key・Lookup に合わせる。読めない書き方は、ここで規則を足さずに、学校の文字列のまま出す。
 */

const HYPHENS = /[\u2010-\u2015\u2212]/g;
const SEPARATORS = /[,、;/・]/;

/** 検索キー：NFKC、ダッシュを "-" に、空白をすべて除去、大文字化。長音の「ー」はそのまま。 */
export function roomKey(text: string): string {
  return text.normalize('NFKC').replace(HYPHENS, '-').replace(/\s/g, '').toUpperCase();
}

export interface RoomTableLike {
  buildings: { id: string; aliases: string[] }[];
  rooms: { id: string; aliases: string[] }[];
  lists: { alias: string; rooms: string[] }[];
  notRooms: string[];
}

export type Reading =
  | { kind: 'rooms'; roomIds: string[] }
  | { kind: 'building'; buildingIds: string[] }
  | { kind: 'not-room' }
  | { kind: 'unknown' };

export function createRoomLookup(table: RoomTableLike) {
  const rooms = new Map<string, string[]>();
  const buildings = new Map<string, string[]>();
  for (const [index, items] of [
    [rooms, table.rooms],
    [buildings, table.buildings],
  ] as const) {
    for (const item of items) {
      for (const alias of item.aliases) index.set(alias, [...(index.get(alias) ?? []), item.id]);
    }
  }
  const lists = new Map(table.lists.map((l) => [l.alias, l.rooms]));
  const notRooms = new Set(table.notRooms);

  /** 1 つの書き方として読む。複数の教室に当たる書き方は、どれかを選ばない。 */
  function whole(text: string): Reading | { kind: 'ambiguous' } {
    const name = roomKey(text);
    const r = rooms.get(name);
    if (r) return r.length === 1 ? { kind: 'rooms', roomIds: r } : { kind: 'ambiguous' };
    const l = lists.get(name);
    if (l) return { kind: 'rooms', roomIds: l };
    const b = buildings.get(name);
    if (b) return { kind: 'building', buildingIds: b };
    return notRooms.has(name) ? { kind: 'not-room' } : { kind: 'unknown' };
  }

  /** 全体で読めなければ区切って読み、すべての部分が教室のときだけ教室として扱う。 */
  function read(text: string): Reading {
    const all = whole(text);
    if (all.kind !== 'unknown' && all.kind !== 'ambiguous') return all;
    if (all.kind === 'ambiguous') return { kind: 'unknown' };
    const parts = roomKey(text).split(SEPARATORS).filter(Boolean);
    if (parts.length < 2) return { kind: 'unknown' };
    const ids: string[] = [];
    for (const part of parts) {
      const r = whole(part);
      if (r.kind !== 'rooms') return { kind: 'unknown' };
      ids.push(...r.roomIds);
    }
    return { kind: 'rooms', roomIds: ids };
  }

  return { read };
}

/** 教室番号の自然な並び（"W9-323" と "W9-1001" を数の大きさで比べる）。 */
export function compareRoomCodes(a: string, b: string): number {
  return a.localeCompare(b, 'ja', { numeric: true });
}
