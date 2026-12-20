import { createHash } from 'node:crypto';

/**
 * Isct-Data の index.json の hash と同じ計算（Isct-Data の scripts/update_subscription_index.py）。
 * JSON は正規化してから（キーを並べ替え、空白なし、整数になる小数は整数にして）SHA-256、
 * それ以外のファイル（gzip の地図）はバイトの SHA-256。
 */
export function sha256Hex(bytes: Uint8Array | string): string {
  return createHash('sha256').update(bytes).digest('hex');
}

function canonicalize(value: unknown): string {
  if (value === null || typeof value === 'boolean' || typeof value === 'string') {
    return JSON.stringify(value);
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new Error('non-finite JSON number is not supported');
    return Number.isInteger(value) ? pythonInt(value) : pythonFloat(value);
  }
  if (Array.isArray(value)) return `[${value.map(canonicalize).join(',')}]`;
  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>).sort(([a], [b]) =>
      a < b ? -1 : a > b ? 1 : 0,
    );
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonicalize(v)}`).join(',')}}`;
  }
  throw new Error(`unsupported JSON value: ${typeof value}`);
}

/**
 * Python の float の repr に合わせる。桁は JS と同じ最短表記で、指数が -4 以上 16 未満なら固定小数、
 * それ以外は 1e-05 のように指数を 2 桁以上で書く。
 */
function pythonFloat(value: number): string {
  const [mantissa = '', expText = '0'] = value.toExponential().split('e');
  const exp = Number(expText);
  if (exp >= -4 && exp < 16) {
    const negative = mantissa.startsWith('-');
    const digits = mantissa.replace('-', '').replace('.', '');
    const point = exp + 1;
    const body =
      point <= 0
        ? `0.${'0'.repeat(-point)}${digits}`
        : `${digits.padEnd(point, '0').slice(0, point)}.${digits.slice(point) || '0'}`;
    return negative ? `-${body}` : body;
  }
  const sign = exp < 0 ? '-' : '+';
  return `${mantissa}e${sign}${String(Math.abs(exp)).padStart(2, '0')}`;
}

/** Python の int(float)。安全な範囲を超える整数も、float の値どおりの全桁で書く。 */
function pythonInt(value: number): string {
  return Number.isSafeInteger(value) ? String(value) : BigInt(value).toString();
}

export function canonicalJson(text: string): string {
  return canonicalize(JSON.parse(text));
}

/** Isct-Data の index に書かれた hash と同じ方法で、そのファイルの hash を求める。 */
export function sourceHash(path: string, bytes: Uint8Array): string {
  if (path.endsWith('.json')) {
    return sha256Hex(canonicalJson(new TextDecoder('utf-8', { fatal: true }).decode(bytes)));
  }
  return sha256Hex(bytes);
}

export interface IndexEntry {
  source: string;
  hash: string;
  ts: string;
}

/**
 * このサイトが使うファイルを index.json から選ぶ。授業カタログ・学系・科目は段階1では使わない。
 * 地図と教室表は版を決めて読む（新しい版のキーが増えても、勝手に切り替えない）。
 */
export const CAMPUS_MAP_VERSION = '3';
export const ROOMS_VERSION = '1';

const YEAR_KEYS = [
  'academicCalendar',
  'importantDates',
  'exams',
  'examWeekClasses',
  'classSchedules',
] as const;

type IndexJson = {
  academicYears?: Record<string, Record<string, IndexEntry | IndexEntry[]>>;
  campusMap?: Record<string, IndexEntry>;
  rooms?: Record<string, IndexEntry>;
};

export function selectSources(index: IndexJson): IndexEntry[] {
  const picked: IndexEntry[] = [];
  for (const year of Object.values(index.academicYears ?? {})) {
    for (const key of YEAR_KEYS) {
      const value = year[key];
      if (!value) continue;
      picked.push(...(Array.isArray(value) ? value : [value]));
    }
  }
  const map = index.campusMap?.[CAMPUS_MAP_VERSION];
  if (!map) throw new Error(`campusMap version ${CAMPUS_MAP_VERSION} is missing from index.json`);
  picked.push(map);
  const rooms = index.rooms?.[ROOMS_VERSION];
  if (!rooms) throw new Error(`rooms version ${ROOMS_VERSION} is missing from index.json`);
  picked.push(rooms);
  for (const entry of picked) assertSafeSource(entry.source);
  return picked.sort((a, b) => (a.source < b.source ? -1 : 1));
}

/** index の source が写し先の外を指さないこと（../ や絶対パスを拒む）。 */
export function assertSafeSource(source: string): void {
  if (!/^[a-z0-9-]+(?:\/[A-Za-z0-9._-]+)+$/.test(source) || source.split('/').includes('..')) {
    throw new Error(`unexpected source path in index.json: ${source}`);
  }
}
