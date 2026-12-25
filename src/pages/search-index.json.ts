/** サイト内検索の索引。ビルドで 1 つの JSON にする（ADR 0009）。 */
import type { APIRoute } from 'astro';
import { loadExamQuarters } from '../data/exam-quarters';
import { type GuideItem, loadGuide } from '../data/guide';
import { loadRooms } from '../data/isct-data';
import { loadPlaceList } from '../data/place-list';
import { loadShops } from '../data/shops';
import { loadSiteYears, registrationYear } from '../data/site-year';
import { t } from '../i18n';
import { formatDay, tokyoDate } from '../lib/dates';
import { createRoomLookup } from '../lib/rooms';
import { TOPICS, type TopicKey } from '../lib/routes';
import { deadlineState } from '../lib/schedule';
import { buildSearchIndex } from '../lib/search-index';

export const GET: APIRoute = () => {
  const today = tokyoDate(new Date());
  const { current, next } = loadSiteYears(today);
  const deadlines = registrationYear(today)?.deadlines ?? [];
  /** 締切のある項目の、いまの状態。 */
  const now = (item: GuideItem) => {
    const state = item.deadlineKind && deadlineState(deadlines, item.deadlineKind, today);
    if (!state) return undefined;
    const label = state.entry.label.replace(/の締切$/, '');
    const day = formatDay(state.entry.date);
    return state.open ? t.guide.openLine(label, day) : t.guide.closedOn(label, day);
  };
  const guide = loadGuide();
  const lookup = createRoomLookup(loadRooms());
  const campuses = loadPlaceList();
  // 科目は、時間割が出ているいちばん新しいクォーターだけを載せる。
  const latest = loadExamQuarters()[0];
  const buildingId = (name: string) => {
    const r = lookup.read(name);
    return r.kind === 'building' && r.buildingIds.length === 1 ? r.buildingIds[0] : undefined;
  };

  const index = buildSearchIndex({
    schedule: [...(current?.items ?? []), ...(next?.items ?? [])],
    guide: Object.entries(guide.topics).map(([topic, sections]) => ({
      topic: topic as TopicKey,
      items: sections.flatMap((s) => s.items.map((i) => ({ ...i, now: now(i) }))),
    })),
    exams: latest
      ? [
          {
            quarter: latest.quarter,
            kind: 'exam' as const,
            entries: latest.exams.undergraduate?.entries ?? [],
          },
          {
            quarter: latest.quarter,
            kind: 'class' as const,
            entries: latest.classes.undergraduate?.entries ?? [],
          },
        ]
      : [],
    buildings: campuses.flatMap((c) =>
      [...c.buildings, ...c.mapOnly].map((b) => ({
        id: b.id,
        code: b.code,
        name: b.name.ja,
        campus: c.name,
        aliases: b.aliases,
        rooms: b.rooms.map((r) => ({
          id: r.id,
          code: r.code,
          name: r.name?.ja,
          aliases: r.aliases,
        })),
      })),
    ),
    shops: loadShops().campuses.flatMap((c) => {
      const campus = campuses.find((p) => p.key === c.campus)?.name ?? c.campus;
      return [
        ...c.restaurants.map((s) => ({ ...s, kind: 'restaurant' as const })),
        ...c.shops.map((s) => ({ ...s, kind: 'shop' as const })),
      ].map((s) => ({ ...s, campus, buildingId: buildingId(s.building) }));
    }),
    topics: Object.fromEntries(
      TOPICS.map((key) => [key, { title: t.nav[key], note: t.topicNotes[key] }]),
    ) as Record<TopicKey, { title: string; note: string }>,
    words: {
      classKind: t.exams.classKind,
      noRoom: t.exams.noRoom,
      campus: t.places.buildingsHeading,
    },
  });
  return new Response(JSON.stringify(index), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
