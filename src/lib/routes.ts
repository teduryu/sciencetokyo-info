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
