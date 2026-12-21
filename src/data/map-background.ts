/**
 * 場所のページの地図の背景（OpenStreetMap から取り出した道・線路・駅・緑地）。
 * scripts/fetch-map-background.ts が書く。ファイルがないキャンパスは背景なしで描く。
 */
import fs from 'node:fs';
import path from 'node:path';
import { z } from 'astro/zod';

const DIR = path.resolve(process.cwd(), 'content/map-background');
const position = z.tuple([z.number(), z.number()]);

const backgroundFile = z.object({
  source: z.object({
    title: z.string(),
    url: z.url().startsWith('https://'),
    attribution: z.string(),
    fetchedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  }),
  bbox: z.tuple([z.number(), z.number(), z.number(), z.number()]),
  areas: z.array(
    z.object({
      kind: z.enum(['campus', 'green', 'pitch', 'water']),
      rings: z.array(z.array(position)),
    }),
  ),
  lines: z.array(
    z.object({
      kind: z.enum(['major', 'street', 'path', 'rail', 'railTunnel', 'waterline']),
      coords: z.array(position),
    }),
  ),
  stations: z.array(z.object({ name: z.string(), coord: position })),
});

export type MapBackground = z.infer<typeof backgroundFile>;

export function loadMapBackground(campus: string): MapBackground | undefined {
  const file = path.join(DIR, `${campus}.json`);
  if (!fs.existsSync(file)) return undefined;
  const result = backgroundFile.safeParse(JSON.parse(fs.readFileSync(file, 'utf8')));
  if (!result.success) {
    throw new Error(`content/map-background/${campus}.json: ${z.prettifyError(result.error)}`);
  }
  return result.data;
}
