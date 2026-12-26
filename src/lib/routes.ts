/** サイト内の URL の単一ソース。末尾スラッシュありに統一する（astro.config.mjs の trailingSlash）。 */
export const ROUTES = {
  home: '/',
  schedule: '/schedule/',
  registration: '/registration/',
  classes: '/classes/',
  exams: '/exams/',
  grades: '/grades/',
  places: '/places/',
  about: '/about/',
  /** 前の「使い方」。古いリンクから来た人を、新しい話題へつなぐだけのページ（ADR 0009）。 */
  howto: '/howto/',
} as const;

export type RouteKey = keyof typeof ROUTES;

/** 6 つの話題。学期の進む順に並べ、ホームの入口とナビで同じ順に使う（ADR 0009）。 */
export const TOPICS = [
  'schedule',
  'registration',
  'classes',
  'exams',
  'grades',
  'places',
] as const satisfies readonly RouteKey[];

export type TopicKey = (typeof TOPICS)[number];

/** ナビ（PC は左の列、スマホは画面の下）に並べるページ。 */
export const NAV = ['home', ...TOPICS] as const satisfies readonly RouteKey[];

export type NavKey = (typeof NAV)[number];

/** スマホの画面の下のバーに、検索・メニューと並べて出しておくページ。歩きながらよく開くものに絞る（ADR 0012）。 */
export const TAB_PAGES = ['home', 'schedule', 'places'] as const satisfies readonly NavKey[];

/** 検索の索引（ビルドで作る 1 つの JSON）。 */
export const SEARCH_INDEX = '/search-index.json';

/** 「使い方」にあった節・項目の id と、いまある所。 */
export const HOWTO_MOVED: Record<string, { topic: TopicKey; id: string }> = {
  portals: { topic: 'classes', id: 'lms' },
  lectures: { topic: 'classes', id: 'lectures' },
  lms: { topic: 'classes', id: 'lms' },
  syllabus: { topic: 'classes', id: 'syllabus' },
  registration: { topic: 'registration', id: 'registration' },
  'registration-how': { topic: 'registration', id: 'registration' },
  grades: { topic: 'grades', id: 'grades' },
  'kyomu-web': { topic: 'grades', id: 'kyomu-web' },
  portfolio: { topic: 'classes', id: 'portfolio' },
  certificates: { topic: 'grades', id: 'certificates' },
  'certificate-machine': { topic: 'grades', id: 'certificate-machine' },
  procedures: { topic: 'grades', id: 'procedures' },
  notifications: { topic: 'grades', id: 'notifications' },
  help: { topic: 'grades', id: 'help' },
  'registration-help': { topic: 'registration', id: 'registration-help' },
  contact: { topic: 'grades', id: 'contact' },
};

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
    return `.sel-${cls}:target~.campus-map .${cls},.sel-${cls}:has(:target)~.campus-map .${cls}{fill:var(--map-selected-fill);stroke:var(--marker);stroke-width:2.5px}`;
  }).join('\n');
}
