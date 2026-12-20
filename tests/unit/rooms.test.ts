import { describe, expect, it } from 'vitest';
import { loadRooms } from '../../src/data/isct-data';
import { compareRoomCodes, createRoomLookup, roomKey } from '../../src/lib/rooms';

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
