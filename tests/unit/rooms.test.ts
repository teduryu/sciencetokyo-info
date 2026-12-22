import { describe, expect, it } from 'vitest';
import { loadRooms } from '../../src/data/isct-data';
import {
  compareRoomCodes,
  createPlaceResolver,
  createRoomLookup,
  roomIdsUsed,
  roomKey,
  splitByUse,
} from '../../src/lib/rooms';

const table = {
  buildings: [{ id: 'b6', aliases: ['南6号館', 'S6'] }],
  rooms: [
    { id: 'r1', aliases: ['S6-219', 'S621'] },
    { id: 'r2', aliases: ['W9-402'] },
    { id: 'r3', aliases: ['W9-403'] },
    { id: 'm112', aliases: ['M112'] },
    { id: 'mi1', aliases: ['M112'] },
  ],
  lists: [{ alias: 'W9-402,403', rooms: ['r2', 'r3'] }],
  notRooms: ['オンライン'],
};

describe('教室の引き方（Isct-Data の docs/rooms.md）', () => {
  const lookup = createRoomLookup(table);

  it('検索キーは NFKC・ダッシュを - に・空白を除いて大文字', () => {
    expect(roomKey('ｓ６－２１９')).toBe('S6-219');
    expect(roomKey('s6 ‐ 219')).toBe('S6-219');
    expect(roomKey('オンライン ー')).toBe('オンラインー');
  });

  it('1 つの教室・lists・建物・教室でないものを読み分ける', () => {
    expect(lookup.read('s6-219')).toEqual({ kind: 'rooms', roomIds: ['r1'] });
    expect(lookup.read('W9-402,403')).toEqual({ kind: 'rooms', roomIds: ['r2', 'r3'] });
    expect(lookup.read('南6号館')).toEqual({ kind: 'building', buildingIds: ['b6'] });
    expect(lookup.read('オンライン')).toEqual({ kind: 'not-room' });
  });

  it('区切って読むのは、すべての部分が教室のときだけ', () => {
    expect(lookup.read('S6-219、W9-402')).toEqual({ kind: 'rooms', roomIds: ['r1', 'r2'] });
    expect(lookup.read('S6-219、どこか')).toEqual({ kind: 'unknown' });
  });

  it('複数の教室に当たる書き方は選ばない', () => {
    expect(lookup.read('M112')).toEqual({ kind: 'unknown' });
  });

  it('教室番号は数の大きさで並べる', () => {
    expect(['W9-1001', 'W9-323'].sort(compareRoomCodes)).toEqual(['W9-323', 'W9-1001']);
  });

  it('写しの教室表で、表の書き方はすべて検索キーの形', () => {
    const rooms = loadRooms();
    for (const item of [...rooms.rooms, ...rooms.buildings]) {
      for (const alias of item.aliases) expect(roomKey(alias)).toBe(alias);
    }
  });
});

describe('教室から建物名とキャンパスを引く', () => {
  const { placesOf } = createPlaceResolver({
    campuses: { ookayama: { ja: '大岡山' } },
    buildings: [
      { id: 'bm', campus: 'ookayama', name: { ja: '本館' }, aliases: ['本館', 'M'] },
      { id: 'bw9', campus: 'ookayama', name: { ja: '大岡山西9号館' }, aliases: ['西9号館', 'W9'] },
    ],
    rooms: [
      { id: 'rm1', buildingId: 'bm', aliases: ['M-374'] },
      { id: 'rw1', buildingId: 'bw9', aliases: ['W9-323'] },
      { id: 'rw2', buildingId: 'bw9', aliases: ['W9-324'] },
    ],
    lists: [],
    notRooms: ['オンライン'],
  });

  it('建物名にキャンパス名が含まれなければ後ろに付け、含まれれば重複させない', () => {
    expect(placesOf(['M-374'])).toEqual(['本館（大岡山）']);
    expect(placesOf(['W9-323'])).toEqual(['大岡山西9号館']);
  });

  it('同じ建物の教室が複数あっても 1 つにまとめ、建物名指定や不明な書き方も扱う', () => {
    expect(placesOf(['W9-323', 'W9-324'])).toEqual(['大岡山西9号館']);
    expect(placesOf(['本館', 'オンライン', '不明'])).toEqual(['本館（大岡山）']);
  });
});

describe('授業・試験で使う教室', () => {
  const lookup = createRoomLookup(table);

  it('教室として読める書き方だけを集める（まとめ書き・重なりも 1 つずつ）', () => {
    const ids = roomIdsUsed(['S6-219', 'W9-402,403', 'オンライン', 'M112', 'S621'], lookup);
    expect([...ids].sort()).toEqual(['r1', 'r2', 'r3']);
  });

  it('使う部屋とそれ以外に分け、並びは保つ', () => {
    const rooms = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
    expect(splitByUse(rooms, new Set(['c', 'a']))).toEqual({
      used: [{ id: 'a' }, { id: 'c' }],
      others: [{ id: 'b' }],
    });
  });
});
