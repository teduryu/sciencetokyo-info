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

export interface RoomPlaceTableLike extends RoomTableLike {
  campuses: Record<string, { ja: string }>;
  buildings: { id: string; campus: string; name: { ja: string }; aliases: string[] }[];
  rooms: { id: string; buildingId: string; aliases: string[] }[];
}

/** 教室や建物の書き方から、表示用の建物名（必要に応じてキャンパス付き）を引く。 */
export function createPlaceResolver(table: RoomPlaceTableLike) {
  const lookup = createRoomLookup(table);
  const buildingById = new Map(table.buildings.map((b) => [b.id, b]));
  const buildingOfRoom = new Map(table.rooms.map((r) => [r.id, r.buildingId]));

  function placeName(buildingId: string | undefined): string | undefined {
    const b = buildingId ? buildingById.get(buildingId) : undefined;
    if (!b) return undefined;
    const campus = table.campuses[b.campus]?.ja;
    return campus && !b.name.ja.includes(campus) ? `${b.name.ja}（${campus}）` : b.name.ja;
  }

  /** 行の教室がある建物の名前（重なりは 1 つにまとめる）。 */
  function placesOf(rooms: string[]): string[] {
    const names = rooms.flatMap((room) => {
      const r = lookup.read(room);
      if (r.kind === 'rooms') return r.roomIds.map((id) => placeName(buildingOfRoom.get(id)));
      if (r.kind === 'building' && r.buildingIds.length === 1) return [placeName(r.buildingIds[0])];
      return [];
    });
    return [...new Set(names.filter((n): n is string => n !== undefined))];
  }

  return { lookup, placeName, placesOf };
}

/**
 * 授業や試験の教室の書き方（「M-B104」「I3-301～3,310」など）から、使われている教室の id を集める。
 * 教室として読めない書き方は飛ばす。
 */
export function roomIdsUsed(texts: Iterable<string>, lookup: ReturnType<typeof createRoomLookup>) {
  const ids = new Set<string>();
  for (const text of texts) {
    const r = lookup.read(text);
    if (r.kind === 'rooms') for (const id of r.roomIds) ids.add(id);
  }
  return ids;
}

/** 建物の部屋を、授業・試験で使う部屋とそれ以外に分ける（並びはそのまま）。 */
export function splitByUse<T extends { id: string }>(
  rooms: T[],
  used: ReadonlySet<string>,
): { used: T[]; others: T[] } {
  return {
    used: rooms.filter((r) => used.has(r.id)),
    others: rooms.filter((r) => !used.has(r.id)),
  };
}
