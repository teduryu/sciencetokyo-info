/** サイト内の URL の単一ソース。末尾スラッシュありに統一する（astro.config.mjs の trailingSlash）。 */
export const ROUTES = {
  home: '/',
  schedule: '/schedule/',
  exams: '/exams/',
  places: '/places/',
  howto: '/howto/',
  about: '/about/',
} as const;

export type RouteKey = keyof typeof ROUTES;

/** トップから入る入口 4 つ（日程・試験・場所・使い方）の並び。 */
export const ENTRANCES = [
  'schedule',
  'exams',
  'places',
  'howto',
] as const satisfies readonly RouteKey[];

/** トップのサイト内検索の節の id。 */
export const SEARCH_ID = 'search';

/** 場所のページの建物・教室への固定のリンク。 */
export const buildingHref = (id: string) => `${ROUTES.places}#b-${id}`;
export const roomHref = (id: string) => `${ROUTES.places}#r-${id}`;

/** 場所のページで扱うキャンパス（段階1は理工学系だけ）。 */
export const PLACE_CAMPUSES = ['ookayama', 'suzukakedai', 'tamachi'] as const;

/** 場所のページの、選んだ建物に色を付けるスタイルシート（ビルドで作る。ADR 0007）。 */
export const PLACES_MAP_CSS = '/places-map.css';

/** 場所のページの地図で、建物の形に付ける class。横の欄には sel- を前に付けた class を付け、選んだ建物に色を付ける。 */
export function buildingShapeClass(campus: string, index: number): string {
  return `bld-${campus}-${index}`;
}

/**
 * 選んだ建物に色を付ける規則。欄（class="sel-<建物の class>"）が :target か、その中の教室が :target のとき、
 * 地図より後ろの兄弟（.campus-map）の中の同じ建物の形に色を付ける。CSP があるので、ページの中ではなく
 * 別のスタイルシートにする。
 */
export function selectionCss(campus: string, count: number): string {
  return Array.from({ length: count }, (_, i) => {
    const cls = buildingShapeClass(campus, i);
    return `.sel-${cls}:target~.campus-map .${cls},.sel-${cls}:has(:target)~.campus-map .${cls}{fill:var(--map-selected-fill);stroke:var(--accent);stroke-width:2.5px}`;
  }).join('\n');
}
