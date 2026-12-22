/** 使い方のページの案内文（公式のページを読んで手書き）。各項目は出典の URL と確認日を必ず持つ。 */
import fs from 'node:fs';
import path from 'node:path';
import { z } from 'astro/zod';

const https = z.url().startsWith('https://');
const link = z.object({ title: z.string(), url: https });
const slug = z.string().regex(/^[a-z0-9-]+$/);

const howtoFile = z
  .object({
    sources: z.array(
      z.object({
        id: z.string(),
        title: z.string(),
        url: https,
        checkedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      }),
    ),
    /** どのやりたいことにも共通する、ポータルの説明（ページの上に出す）。 */
    portals: z.object({
      body: z.string(),
      links: z.array(link),
      aliases: z.array(z.string()),
      sourceId: z.string(),
    }),
    /** やりたいことごとの節。どの項目も「どこで」「開き方」などを同じ形で持つ。 */
    sections: z.array(
      z.object({
        id: slug,
        title: z.string(),
        items: z.array(
          z.object({
            id: slug,
            title: z.string(),
            facts: z.array(z.object({ label: z.string(), value: z.string() })).min(1),
            body: z.string().optional(),
            links: z.array(link),
            aliases: z.array(z.string()),
            sourceId: z.string(),
          }),
        ),
      }),
    ),
  })
  .superRefine((file, ctx) => {
    const ids = new Set(file.sources.map((s) => s.id));
    if (!ids.has(file.portals.sourceId)) {
      ctx.addIssue({
        code: 'custom',
        message: `portals: 出典 ${file.portals.sourceId} がありません`,
      });
    }
    const seen = new Set<string>();
    for (const section of file.sections) {
      for (const item of section.items) {
        if (!ids.has(item.sourceId)) {
          ctx.addIssue({
            code: 'custom',
            message: `${item.id}: 出典 ${item.sourceId} がありません`,
          });
        }
        if (seen.has(item.id))
          ctx.addIssue({ code: 'custom', message: `${item.id} が重複しています` });
        seen.add(item.id);
      }
    }
  });

export type HowtoFile = z.infer<typeof howtoFile>;

export function loadHowto(): HowtoFile {
  const p = path.resolve(process.cwd(), 'content/howto/howto.json');
  const result = howtoFile.safeParse(JSON.parse(fs.readFileSync(p, 'utf8')));
  if (!result.success)
    throw new Error(`content/howto/howto.json: ${z.prettifyError(result.error)}`);
  return result.data;
}
