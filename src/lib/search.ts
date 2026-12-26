/**
 * サイト内検索。ビルドで作った索引（予定・やり方・試験・教室を 1 件ずつ）を、端末の中だけで引く（ADR 0009）。
 * 予定はこれから来るものを近い順に、終わったものは最後に出す。
 */
import { daysBetween } from './dates';

export type EntryKind = 'date' | 'guide' | 'exam' | 'room' | 'building' | 'shop' | 'page';

/** 索引の 1 件。ファイルを小さくするため、名前は 1 文字にする。 */
export interface SearchEntry {
  /** 題 */
  t: string;
  /** 開く先 */
  u: string;
  k: EntryKind;
  /** 題の下に出す 1 行（答え・日時・建物） */
  s?: string;
  /** やり方の項目の、いまの締切（「…は1/14（木）まで。」など） */
  n?: string;
  /** 画面に出さない別の言い方 */
  a?: string[];
  /** 予定の始まりと終わり */
  d?: [string, string];
}

export type GroupKey = 'date' | 'guide' | 'exam' | 'place' | 'page' | 'past';

export interface SearchGroup {
  key: GroupKey;
  hits: SearchEntry[];
  /** 出し切れなかった件数 */
  more: number;
}

export interface SearchResult {
  /** いちばん合う 1 件。大きく出す。 */
  answer?: SearchEntry;
  groups: SearchGroup[];
}

const HYPHENS = /[-\u2010-\u2015\u2212]/g;
/** 答えの種類を決めるだけの言葉。索引の文字とは比べない。 */
const ASK_WHEN = /いつまで|いつから|いつ|何日|期限|締め?切り?/g;
const ASK_WHERE = /どこ|場所|行き方/g;
const ASK_HOW =
  /どうやって|どうすれば|どうする|やり方|やりかた|仕方|しかた|方法|したい|教えて|ですか|とは/g;

/** 比べるための形：全角・大文字・空白・記号・ハイフンの違いをなくす。長音の「ー」は残す。 */
export function normalize(text: string): string {
  return text
    .normalize('NFKC')
    .toLowerCase()
    .replace(HYPHENS, '')
    .replace(/[\s・,、。.:：/()（）「」【】〜~?？!！&]/g, '');
}

interface Query {
  tokens: string[];
  when: boolean;
  where: boolean;
}

export function parseQuery(text: string): Query {
  const raw = text.normalize('NFKC');
  const when = raw.search(ASK_WHEN) >= 0;
  const where = raw.search(ASK_WHERE) >= 0;
  const split = (s: string) =>
    s
      .split(/[\s、。,?？]+/)
      .map(normalize)
      .filter(Boolean);
  const tokens = split(raw.replace(ASK_WHEN, ' ').replace(ASK_WHERE, ' ').replace(ASK_HOW, ' '))
    // 「W9-323は」「成績の」のように、語の後ろに残った助詞を落とす
    .map((s) => (s.length > 2 ? s.replace(/(?<=[^ぁ-ん])[はがをのにでもへと]$/, '') : s))
    // 助詞だけになった語は捨てる
    .filter((s) => !/^[ぁ-ん]$/.test(s));
  return { tokens: tokens.length > 0 ? tokens : split(raw), when, where };
}

/** 「4q試験」→「4q」「試験」。字の種類の変わり目で切り、短いひらがなは捨てる。 */
function runs(token: string): string[] {
  return token.match(/[a-z0-9]+|[ァ-ヶー]+|[一-龠々〆]+|[ぁ-ん]{2,}/g) ?? [];
}

interface Prepared {
  entry: SearchEntry;
  title: string;
  aliases: string[];
  sub: string;
  all: string;
}

const prepared = new WeakMap<SearchEntry[], Prepared[]>();
function prepare(entries: SearchEntry[]): Prepared[] {
  const known = prepared.get(entries);
  if (known) return known;
  const list = entries.map((entry) => {
    const title = normalize(entry.t);
    const aliases = (entry.a ?? []).map(normalize);
    const sub = normalize(entry.s ?? '');
    return { entry, title, aliases, sub, all: [title, ...aliases, sub].join(' ') };
  });
  prepared.set(entries, list);
  return list;
}

function wordScore(p: Prepared, word: string): number {
  if (p.title === word) return 100;
  if (p.aliases.includes(word)) return 80;
  if (p.title.startsWith(word)) return 50;
  if (p.title.includes(word)) return 40;
  if (p.aliases.some((a) => a.includes(word))) return 30;
  return p.sub.includes(word) ? 12 : 0;
}

/** どの語もそのまま入っているもの。1 語でも欠ければ 0。 */
function strict(p: Prepared, words: string[]): number {
  let total = 0;
  for (const word of words) {
    const s = wordScore(p, word);
    if (s === 0) return 0;
    total += s;
  }
  return words.length > 0 ? total / words.length : 0;
}

/** 「月曜授業」と「月曜日の授業」のように少し違う言い方。2 文字ずつの重なりが 6 割以上のもの。 */
function loose(p: Prepared, words: string[]): number {
  let hit = 0;
  let total = 0;
  for (const word of words) {
    const size = Math.max(1, word.length - 1);
    total += size;
    if (p.all.includes(word)) hit += size;
    else for (let i = 0; i < size; i++) if (p.all.includes(word.slice(i, i + 2))) hit++;
  }
  const rate = total > 0 ? hit / total : 0;
  return rate >= 0.6 ? rate * 30 : 0;
}

const isPast = (e: SearchEntry, today: string) => e.k === 'date' && (e.d?.[1] ?? today) < today;

function bonus(e: SearchEntry, today: string, q: Query, favor: EntryKind[]): number {
  let n = favor.includes(e.k) ? 15 : 0;
  const isPlace = e.k === 'room' || e.k === 'building' || e.k === 'shop';
  if (e.k === 'guide') n += 8;
  if (e.k === 'date') {
    n += q.when ? 45 : 5;
    // 近い予定ほど上に。1 年先でほぼ 0 になる。
    if (e.d && e.d[1] >= today) n += Math.max(0, 15 - daysBetween(today, e.d[1]) / 24);
  }
  if (q.where && isPlace) n += 25;
  return n;
}

const GROUP_OF: Record<EntryKind, GroupKey> = {
  date: 'date',
  guide: 'guide',
  exam: 'exam',
  room: 'place',
  building: 'place',
  shop: 'place',
  page: 'page',
};
const LIMITS: Record<GroupKey, number> = {
  date: 5,
  guide: 5,
  exam: 8,
  place: 8,
  page: 3,
  past: 3,
};
const LIMIT_FAVORED = 40;

/** 検索の窓で選べる種類。 */
export type Scope = 'all' | 'date' | 'guide' | 'exam' | 'place';

export function inScope(entry: SearchEntry, scope: Scope): boolean {
  return scope === 'all' || GROUP_OF[entry.k] === scope;
}

/** 題の中の、打った語と同じところ。結果で色を付けるために切り分ける。 */
export function highlight(title: string, text: string): { text: string; hit: boolean }[] {
  const lower = title.toLowerCase();
  const word = text
    .normalize('NFKC')
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .sort((a, b) => b.length - a.length)
    .find((w) => lower.includes(w));
  if (!word) return [{ text: title, hit: false }];
  const at = lower.indexOf(word);
  return [
    { text: title.slice(0, at), hit: false },
    { text: title.slice(at, at + word.length), hit: true },
    { text: title.slice(at + word.length), hit: false },
  ].filter((part) => part.text !== '');
}

/** favor は、いま開いている話題の種類（試験のページなら exam）。同じくらい合うなら先に、たくさん出す。 */
export function search(
  entries: SearchEntry[],
  text: string,
  today: string,
  favor: EntryKind[] = [],
): SearchResult {
  const q = parseQuery(text);
  if (q.tokens.length === 0) return { groups: [] };
  const list = prepare(entries);
  const rank = (score: (p: Prepared) => number) =>
    list.map((p) => ({ entry: p.entry, score: score(p) })).filter((h) => h.score > 0);

  // そのまま → 字の種類の変わり目で切る → 少し違う言い方、の順にゆるめる。
  let hits = rank((p) => strict(p, q.tokens));
  if (hits.length === 0) hits = rank((p) => strict(p, q.tokens.flatMap(runs)));
  if (hits.length === 0) hits = rank((p) => loose(p, q.tokens));

  const sorted = hits
    .map((h) => ({ entry: h.entry, score: h.score + bonus(h.entry, today, q, favor) }))
    .sort((a, b) => b.score - a.score);

  const byGroup = new Map<GroupKey, SearchEntry[]>();
  for (const { entry } of sorted) {
    const key = isPast(entry, today) ? 'past' : GROUP_OF[entry.k];
    byGroup.set(key, [...(byGroup.get(key) ?? []), entry]);
  }

  // 科目と店は並べて選ぶものなので、大きく出す 1 件にはしない。話題のページは中身の答えに譲る。
  const top = sorted.find((h) => h.entry.k !== 'page' && !isPast(h.entry, today))?.entry;
  const answer = top && top.k !== 'exam' && top.k !== 'shop' ? top : undefined;

  const groups = [...byGroup.entries()].flatMap(([key, all]) => {
    let rest = all.filter((e) => e !== answer);
    if (key === 'date')
      rest = [...rest].sort((a, b) => (a.d?.[1] ?? '').localeCompare(b.d?.[1] ?? ''));
    if (key === 'past')
      rest = [...rest].sort((a, b) => (b.d?.[1] ?? '').localeCompare(a.d?.[1] ?? ''));
    if (rest.length === 0) return [];
    const favored = rest.some((e) => favor.includes(e.k));
    const limit = favored ? LIMIT_FAVORED : LIMITS[key];
    return [{ key, hits: rest.slice(0, limit), more: Math.max(0, rest.length - limit) }];
  });
  // いちばん合う組から並べ、話題のページと終わった予定は最後。
  const order = (key: GroupKey) => (key === 'past' ? 2 : key === 'page' ? 1 : 0);
  groups.sort((a, b) => order(a.key) - order(b.key));
  return { ...(answer ? { answer } : {}), groups };
}
