/** 時限の時刻（公式の時間割表を読んで手書き）。出典の URL と確認日を必ず持つ。 */
import fs from 'node:fs';
import path from 'node:path';
import { z } from 'astro/zod';
import type { PeriodPair } from '../lib/exams';

const FILE = path.resolve(process.cwd(), 'content/periods/periods.json');
const time = z.string().regex(/^\d{1,2}:\d{2}$/);

const periodsFile = z.object({
  source: z.object({
    title: z.string(),
    url: z.url().startsWith('https://'),
    checkedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  }),
  pairs: z
    .array(
      z.object({ periods: z.tuple([z.number().int(), z.number().int()]), start: time, end: time }),
    )
    .min(1),
});

export type PeriodsFile = z.infer<typeof periodsFile>;

export function loadPeriods(): { source: PeriodsFile['source']; pairs: PeriodPair[] } {
  const result = periodsFile.safeParse(JSON.parse(fs.readFileSync(FILE, 'utf8')));
  if (!result.success) {
    throw new Error(`content/periods/periods.json: ${z.prettifyError(result.error)}`);
  }
  return result.data;
}
