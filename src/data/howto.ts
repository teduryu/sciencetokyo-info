/** 使い方のページの案内文（公式のページを読んで手書き）。各項目は出典の URL と確認日を必ず持つ。 */
import fs from 'node:fs';
import path from 'node:path';
import { z } from 'astro/zod';

const https = z.url().startsWith('https://');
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
    sections: z.array(
      z.object({
        id: z.string().regex(/^[a-z0-9-]+$/),
        title: z.string(),
        items: z.array(
          z.object({
            id: z.string().regex(/^[a-z0-9-]+$/),
            title: z.string(),
            aliases: z.array(z.string()),
            body: z.string(),
            links: z.array(z.object({ title: z.string(), url: https })),
            sourceId: z.string(),
          }),
        ),
      }),
    ),
  })
  .superRefine((file, ctx) => {
    const ids = new Set(file.sources.map((s) => s.id));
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
