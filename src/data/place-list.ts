/** 場所のページと検索の索引が使う、キャンパスごとの建物と部屋の一覧。 */
import { compareRoomCodes } from '../lib/rooms';
import { PLACE_CAMPUSES } from '../lib/routes';
import { loadCampusMap, loadRooms } from './isct-data';

export function loadPlaceList() {
  const rooms = loadRooms();
  const map = loadCampusMap();
  const mapById = new Map(map.buildings.map((b) => [b.id, b]));
  return PLACE_CAMPUSES.map((key) => {
    const buildings = rooms.buildings
      .filter((b) => b.campus === key)
      .map((b) => ({
        ...b,
        code: mapById.get(b.id)?.codes[0],
        rooms: rooms.rooms
          .filter((r) => r.buildingId === b.id)
          .sort((x, y) => compareRoomCodes(x.code ?? x.name?.ja ?? '', y.code ?? y.name?.ja ?? '')),
      }))
      .sort((a, b) =>
        a.code && b.code
          ? compareRoomCodes(a.code, b.code)
          : a.code
            ? -1
            : b.code
              ? 1
              : a.name.ja.localeCompare(b.name.ja, 'ja'),
      );
    // 地図にだけある建物（教室表にない）も、押したときに名前を出す。
    const listed = new Set(buildings.map((b) => b.id));
    const mapOnly = map.buildings
      .filter((b) => b.campus === key && !listed.has(b.id))
      .map((b) => ({
        id: b.id,
        code: b.codes[0],
        name: b.name,
        aliases: [] as string[],
        rooms: [] as typeof rooms.rooms,
      }));
    return { key, name: rooms.campuses[key]?.ja ?? key, buildings, mapOnly };
  });
}
