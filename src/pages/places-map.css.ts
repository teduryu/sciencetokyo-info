/** 場所のページの、選んだ建物に色を付けるスタイルシート（ADR 0007）。建物の数はキャンパスマップから。 */
import type { APIRoute } from 'astro';
import { loadCampusMap } from '../data/isct-data';
import { PLACE_CAMPUSES, selectionCss } from '../lib/routes';

export const GET: APIRoute = () => {
  const map = loadCampusMap();
  const css = PLACE_CAMPUSES.map((campus) =>
    selectionCss(campus, map.buildings.filter((b) => b.campus === campus).length),
  ).join('\n');
  return new Response(`${css}\n`, { headers: { 'Content-Type': 'text/css; charset=utf-8' } });
};
