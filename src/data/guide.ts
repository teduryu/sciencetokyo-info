/**
 * 履修・授業・試験・成績の案内（公式のページを読んで手書き）。
 * どの項目も「いつ・どうする・どこへ・元の資料」の同じ形で持ち、出典の URL と確認日を必ず持つ。
 */
import fs from 'node:fs';
import path from 'node:path';
import { z } from 'astro/zod';

const FILE = 'content/guide/guide.json';
const https = z.url().startsWith('https://');
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const slug = z.string().regex(/^[a-z0-9-]+$/);
const link = z.object({ title: z.string(), url: https });

const guideItem = z.object({
  id: slug,
  title: z.string(),
  /** 開かなくても見える答え。文にせず、行き先か物の名前で書く。 */
  answer: z.string(),
  /** 日付のない「いつ」（受付の時刻など）。日付のあるものは deadlineKind・dates・closures で持つ。 */
  when: z.array(z.string()).optional(),
  /** 履修の期限（content/deadlines）のどれを「いつ」に出すか。 */
  deadlineKind: z.enum(['register', 'add', 'cancel']).optional(),
  dates: z
    .array(
      z.object({
        label: z.string(),
        start: isoDate,
        end: isoDate,
        note: z.string().optional(),
      }),
    )
    .optional(),
  /** 使えない期間。過ぎたら出さない。 */
  closures: z.array(z.object({ label: z.string(), start: isoDate, end: isoDate })).optional(),
  /** 手順。Web と紙のように道が分かれるときは、見出しを付けて分ける。1 手順は 1 つの動作にする。 */
  how: z
    .array(z.object({ title: z.string().optional(), steps: z.array(z.string()).min(1) }))
    .min(1),
  /** 持ち物・対象など、名前を並べるもの。ng は「対象にならない」もの。 */
  lists: z
    .array(
      z.object({
        label: z.string(),
        items: z.array(z.string()).min(1),
        ng: z.boolean().optional(),
      }),
    )
    .optional(),
  /** 知らないと困ること。 */
  notes: z.array(z.string()).optional(),
  where: z.string(),
  /** 場所のページへつなぐ建物。building は教室表の書き方。 */
  places: z.array(z.object({ label: z.string(), building: z.string() })).optional(),
  /** 教務課・学生支援課の窓口に行く項目。今の開室時間を添える。 */
  office: z.boolean().optional(),
  links: z.array(link),
  aliases: z.array(z.string()),
  sourceIds: z.array(z.string()).min(1),
});

const sections = z.array(z.object({ id: slug, title: z.string(), items: z.array(guideItem) }));

const guideFile = z
  .object({
    sources: z.array(
      z.object({ id: z.string(), title: z.string(), url: https, checkedOn: isoDate }),
    ),
    /** ホームの「大学のシステムを開く」。note は用途、via は入口。 */
    portals: z.object({
      links: z.array(link.extend({ note: z.string(), via: z.string() })),
      sourceId: z.string(),
    }),
    officeHours: z.object({
      sourceId: z.string(),
      periods: z.array(z.object({ start: isoDate, end: isoDate, hours: z.string() })),
    }),
    topics: z.object({
      registration: sections,
      classes: sections,
      exams: sections,
      grades: sections,
    }),
  })
  .superRefine((file, ctx) => {
    const ids = new Set(file.sources.map((s) => s.id));
    const check = (owner: string, sourceId: string) => {
      if (!ids.has(sourceId))
        ctx.addIssue({ code: 'custom', message: `${owner}: 出典 ${sourceId} がありません` });
    };
    check('portals', file.portals.sourceId);
    check('officeHours', file.officeHours.sourceId);
    for (const [topic, list] of Object.entries(file.topics)) {
      const seen = new Set<string>();
      for (const id of list.flatMap((s) => [s.id, ...s.items.map((i) => i.id)])) {
        if (seen.has(id)) ctx.addIssue({ code: 'custom', message: `${topic}: ${id} が重複` });
        seen.add(id);
      }
      for (const item of list.flatMap((s) => s.items)) {
        for (const sourceId of item.sourceIds) check(item.id, sourceId);
      }
    }
  });

export type GuideFile = z.infer<typeof guideFile>;
export type GuideTopic = keyof GuideFile['topics'];
export type GuideSection = GuideFile['topics'][GuideTopic][number];
export type GuideItem = GuideSection['items'][number];

export function loadGuide(): GuideFile {
  const p = path.resolve(process.cwd(), FILE);
  const result = guideFile.safeParse(JSON.parse(fs.readFileSync(p, 'utf8')));
  if (!result.success) throw new Error(`${FILE}: ${z.prettifyError(result.error)}`);
  return result.data;
}
