/**
 * 履修の期限（公式の資料から手書き）。各項目は出典の URL と確認日を必ず持つ。
 */
import fs from 'node:fs';
import path from 'node:path';
import { z } from 'astro/zod';
import type { DeadlineInput } from '../lib/schedule';

const DIR = path.resolve(process.cwd(), 'content/deadlines');
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

const deadlinesFile = z
  .object({
    academicYear: z.number().int(),
    audience: z.string(),
    sources: z.array(
      z.object({
        id: z.string(),
        title: z.string(),
        url: z.url().startsWith('https://'),
        landingPageUrl: z.url().startsWith('https://').optional(),
        checkedOn: isoDate,
      }),
    ),
    entries: z.array(
      z.object({
        id: z.string(),
        kind: z.enum(['register', 'open', 'add', 'cancel']),
        date: isoDate,
        endDate: isoDate.optional(),
        label: z.string(),
        note: z.string().optional(),
        sourceId: z.string(),
      }),
    ),
  })
  .superRefine((file, ctx) => {
    const ids = new Set(file.sources.map((s) => s.id));
    for (const e of file.entries) {
      if (!ids.has(e.sourceId)) {
        ctx.addIssue({ code: 'custom', message: `${e.id}: 出典 ${e.sourceId} がありません` });
      }
    }
  });

export type DeadlinesFile = z.infer<typeof deadlinesFile>;

export function loadDeadlines(year: number): { file?: DeadlinesFile; items: DeadlineInput[] } {
  const p = path.join(DIR, `${year}.json`);
  if (!fs.existsSync(p)) return { items: [] };
  const result = deadlinesFile.safeParse(JSON.parse(fs.readFileSync(p, 'utf8')));
  if (!result.success) {
    throw new Error(`content/deadlines/${year}.json: ${z.prettifyError(result.error)}`);
  }
  const file = result.data;
  const items = file.entries.map((e) => {
    const s = file.sources.find((src) => src.id === e.sourceId);
    if (!s) throw new Error(`${e.id}: 出典がありません`);
    return {
      id: e.id,
      kind: e.kind,
      date: e.date,
      endDate: e.endDate,
      label: e.label,
      note: e.note,
      source: { title: s.title, url: s.url, checkedOn: s.checkedOn },
    };
  });
  return { file, items };
}
