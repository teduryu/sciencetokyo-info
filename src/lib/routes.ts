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

/** トップのサイト内検索の節の id。ナビの「検索」から飛ぶ。 */
export const SEARCH_ID = 'search';

/** 場所のページの建物・教室への固定のリンク。 */
export const buildingHref = (id: string) => `${ROUTES.places}#b-${id}`;
export const roomHref = (id: string) => `${ROUTES.places}#r-${id}`;
