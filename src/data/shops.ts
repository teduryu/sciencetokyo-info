/** 学内の食堂・店（公式の案内から手書き）。営業時間は変わるので写さず、公式のページへつなぐ。 */
import fs from 'node:fs';
import path from 'node:path';
import { z } from 'astro/zod';

const place = z.object({ name: z.string(), building: z.string(), floor: z.string() });
const shopsFile = z
  .object({
    sources: z.array(
      z.object({
        id: z.string(),
        title: z.string(),
        url: z.url().startsWith('https://'),
        checkedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      }),
    ),
    campuses: z.array(
      z.object({
        campus: z.string(),
        restaurants: z.array(place),
        shops: z.array(place),
        sourceId: z.string(),
      }),
    ),
  })
  .superRefine((file, ctx) => {
    const ids = new Set(file.sources.map((s) => s.id));
    for (const c of file.campuses) {
      if (!ids.has(c.sourceId))
        ctx.addIssue({ code: 'custom', message: `${c.campus}: 出典がありません` });
    }
  });

export type ShopsFile = z.infer<typeof shopsFile>;

export function loadShops(): ShopsFile {
  const p = path.resolve(process.cwd(), 'content/places/shops.json');
  const result = shopsFile.safeParse(JSON.parse(fs.readFileSync(p, 'utf8')));
  if (!result.success)
    throw new Error(`content/places/shops.json: ${z.prettifyError(result.error)}`);
  return result.data;
}
