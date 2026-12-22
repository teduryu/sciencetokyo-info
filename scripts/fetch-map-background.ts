/**
 * 場所のページの地図の背景（道・線路・駅・緑地・水・キャンパスの敷地）を OpenStreetMap から取り出し、
 * content/map-background/<キャンパス>.json に書く。見る人の端末は外の地図サーバーに通信しない
 * （ビルドで SVG に焼き込む。ADR 0007）。データは ODbL（© OpenStreetMap contributors）。
 *
 *   node scripts/fetch-map-background.ts
 *
 * 範囲は Isct-Data のキャンパスマップの建物の外側に余白を足したもの。取り直すときだけ動かす
 * （.github/workflows/map-background.yml）。毎日は動かさない。
 */
import fs from 'node:fs';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';
import { type Position, roundPosition, simplifyLine } from '../src/lib/map.ts';

/** 混んでいて断られたら次の Overpass へ回す。 */
const ENDPOINTS = process.env.OVERPASS_URL
  ? [process.env.OVERPASS_URL]
  : [
      'https://overpass-api.de/api/interpreter',
      'https://overpass.private.coffee/api/interpreter',
      'https://overpass.kumi.systems/api/interpreter',
    ];
const OUT_DIR = path.resolve('content/map-background');
const CAMPUSES: Record<string, { margin: [number, number] }> = {
  ookayama: { margin: [0.0012, 0.001] },
  suzukakedai: { margin: [0.0012, 0.001] },
  // 田町はキャンパスが小さいので、田町駅と三田駅が入るまで広げる。
  tamachi: { margin: [0.0025, 0.0022] },
};
/** 線を間引くずれの上限（メートル）。 */
const TOLERANCE = 1.5;

type Kind = 'major' | 'street' | 'path' | 'rail' | 'railTunnel' | 'waterline';
type AreaKind = 'campus' | 'green' | 'pitch' | 'water';

interface OsmGeom {
  lat: number;
  lon: number;
}
interface OsmElement {
  type: 'node' | 'way' | 'relation';
  tags?: Record<string, string>;
  lat?: number;
  lon?: number;
  geometry?: OsmGeom[];
  members?: { role: string; type: string; geometry?: OsmGeom[] }[];
}

function readCampusMap(): { campus: string; footprint: Position[][][] }[] {
  const index = JSON.parse(fs.readFileSync('data/isct-data/index.json', 'utf8'));
  const entry = index.campusMap?.v3 ?? Object.values(index.campusMap ?? {}).at(-1);
  const json = gunzipSync(fs.readFileSync(path.join('data/isct-data', entry.source))).toString();
  return JSON.parse(json).buildings;
}

function bboxOf(campus: string, margin: [number, number]): [number, number, number, number] {
  let w = 180;
  let s = 90;
  let e = -180;
  let n = -90;
  for (const b of readCampusMap()) {
    if (b.campus !== campus) continue;
    for (const polygon of b.footprint) {
      for (const ring of polygon) {
        for (const [x, y] of ring) {
          w = Math.min(w, x);
          e = Math.max(e, x);
          s = Math.min(s, y);
          n = Math.max(n, y);
        }
      }
    }
  }
  const r = (v: number) => Math.round(v * 1e5) / 1e5;
  return [r(w - margin[0]), r(s - margin[1]), r(e + margin[0]), r(n + margin[1])];
}

function query([w, s, e, n]: [number, number, number, number]): string {
  return `[out:json][timeout:90][bbox:${s},${w},${n},${e}];
(
  way["highway"~"^(motorway|trunk|primary|secondary|tertiary|residential|unclassified|living_street|service|pedestrian|footway|path|steps|cycleway)$"];
  way["railway"~"^(rail|subway|light_rail|narrow_gauge)$"];
  way["leisure"~"^(park|garden|playground|pitch|track)$"];
  way["landuse"~"^(grass|forest|meadow)$"];
  way["natural"~"^(water|wood|scrub|grassland)$"];
  way["waterway"];
  way["amenity"="university"];
  relation["amenity"="university"];
  node["railway"="station"];
);
out tags geom qt;`;
}

function lineKind(tags: Record<string, string>): Kind | undefined {
  const h = tags.highway;
  if (h && /^(motorway|trunk|primary|secondary|tertiary)$/.test(h)) return 'major';
  if (h && /^(residential|unclassified|living_street|service)$/.test(h)) return 'street';
  if (h) return 'path';
  if (tags.railway) return tags.tunnel && tags.tunnel !== 'no' ? 'railTunnel' : 'rail';
  if (tags.waterway) return 'waterline';
  return undefined;
}

function areaKind(tags: Record<string, string>): AreaKind | undefined {
  if (tags.amenity === 'university') return 'campus';
  if (tags.natural === 'water') return 'water';
  if (tags.leisure === 'pitch' || tags.leisure === 'track') return 'pitch';
  if (tags.leisure || tags.landuse || tags.natural) return 'green';
  return undefined;
}

const toPositions = (g: OsmGeom[]): Position[] => g.map((p) => roundPosition([p.lon, p.lat]));
const closed = (ps: Position[]) =>
  ps.length > 3 && ps[0]?.[0] === ps.at(-1)?.[0] && ps[0]?.[1] === ps.at(-1)?.[1];

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function overpass(campus: string, q: string): Promise<{ elements: OsmElement[] }> {
  const errors: string[] = [];
  for (let attempt = 0; attempt < 3; attempt++) {
    for (const endpoint of ENDPOINTS) {
      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            'User-Agent': 'sciencetokyo-info map background (static site build)',
          },
          body: new URLSearchParams({ data: q }),
        });
        if (res.ok) return (await res.json()) as { elements: OsmElement[] };
        errors.push(`${endpoint}: HTTP ${res.status}`);
      } catch (e) {
        errors.push(`${endpoint}: ${(e as Error).message}`);
      }
      await sleep(5000);
    }
    await sleep(20000 * (attempt + 1));
  }
  throw new Error(`${campus}: ${errors.join(' / ')}`);
}

async function fetchCampus(campus: string, margin: [number, number]) {
  const bbox = bboxOf(campus, margin);
  const json = await overpass(campus, query(bbox));

  const lines: { kind: Kind; coords: Position[] }[] = [];
  const areas: { kind: AreaKind; rings: Position[][] }[] = [];
  const stations = new Map<string, Position>();

  for (const el of json.elements) {
    const tags = el.tags ?? {};
    if (el.type === 'node' && el.lat !== undefined && el.lon !== undefined) {
      const name = tags.name;
      if (name && !stations.has(name)) stations.set(name, roundPosition([el.lon, el.lat]));
      continue;
    }
    if (el.type === 'way' && el.geometry) {
      const ps = toPositions(el.geometry);
      const area = areaKind(tags);
      if (area && closed(ps)) {
        areas.push({ kind: area, rings: [simplifyLine(ps, TOLERANCE)] });
        continue;
      }
      const kind = lineKind(tags);
      if (kind) lines.push({ kind, coords: simplifyLine(ps, TOLERANCE) });
      continue;
    }
    if (el.type === 'relation' && el.members) {
      const area = areaKind(tags);
      if (!area) continue;
      const rings = el.members
        .filter((m) => m.role === 'outer' && m.geometry)
        .map((m) => toPositions(m.geometry as OsmGeom[]))
        .filter(closed)
        .map((ps) => simplifyLine(ps, TOLERANCE));
      if (rings.length > 0) areas.push({ kind: area, rings });
    }
  }

  const order: AreaKind[] = ['campus', 'green', 'pitch', 'water'];
  areas.sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
  return {
    source: {
      title: 'OpenStreetMap',
      url: 'https://www.openstreetmap.org/copyright',
      attribution: '© OpenStreetMap contributors (ODbL)',
      fetchedOn: new Date().toISOString().slice(0, 10),
    },
    bbox,
    areas,
    lines,
    stations: [...stations].map(([name, coord]) => ({ name, coord })),
  };
}

async function main(): Promise<void> {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  for (const [campus, { margin }] of Object.entries(CAMPUSES)) {
    const data = await fetchCampus(campus, margin);
    fs.writeFileSync(path.join(OUT_DIR, `${campus}.json`), `${JSON.stringify(data)}\n`);
    console.log(
      `${campus}: areas ${data.areas.length}, lines ${data.lines.length}, stations ${data.stations.length}`,
    );
    // Overpass の利用の決まりに合わせて、続けて問い合わせない。
    await sleep(5000);
  }
}

await main();
