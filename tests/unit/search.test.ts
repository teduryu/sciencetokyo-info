import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { ExamLike } from '../../src/lib/exams';
import type { TopicKey } from '../../src/lib/routes';
import { buildSchedule, type CalendarInput, type DeadlineInput } from '../../src/lib/schedule';
import { highlight, inScope, normalize, parseQuery, search } from '../../src/lib/search';
import { buildSearchIndex } from '../../src/lib/search-index';

const read = (p: string) => JSON.parse(fs.readFileSync(path.resolve(process.cwd(), p), 'utf8'));

// 実際のデータで引く。毎日変わる試験の件数などには頼らず、固定した日付（12/25）で見る。
const calendar = read('data/isct-data/academic-calendar/2026.json') as CalendarInput;
const deadlines = read('content/deadlines/2026.json').entries as Omit<DeadlineInput, 'source'>[];
const guide = read('content/guide/guide.json').topics as Record<
  TopicKey,
  { items: { id: string; title: string; answer: string; aliases: string[] }[] }[]
>;
const rooms = read('data/isct-data/rooms/v1/rooms.json') as {
  campuses: Record<string, { ja: string }>;
  buildings: { id: string; campus: string; name: { ja: string }; aliases: string[] }[];
  rooms: {
    id: string;
    buildingId: string;
    code?: string;
    name?: { ja: string };
    aliases: string[];
  }[];
};
const exams = read('data/isct-data/exam/undergraduate/2026-3q.json').entries as ExamLike[];
const source = { title: 's', url: 'https://example.com', checkedOn: '2026-12-25' };

const index = buildSearchIndex({
  schedule: buildSchedule(
    calendar,
    [],
    deadlines.map((d) => ({ ...d, source })),
  ),
  guide: Object.entries(guide).map(([key, sections]) => ({
    topic: key as TopicKey,
    items: sections.flatMap((s) => s.items),
  })),
  exams: [{ quarter: '3Q', kind: 'exam', entries: exams }],
  buildings: rooms.buildings
    .filter((b) => b.campus !== 'konodai' && b.campus !== 'yushima')
    .map((b) => ({
      id: b.id,
      name: b.name.ja,
      campus: rooms.campuses[b.campus]?.ja ?? '',
      aliases: b.aliases,
      rooms: rooms.rooms
        .filter((r) => r.buildingId === b.id)
        .map((r) => ({ id: r.id, code: r.code, name: r.name?.ja, aliases: r.aliases })),
    })),
  shops: [
    {
      kind: 'restaurant',
      name: 'つばめテラス',
      building: '西5号館',
      floor: '2階',
      campus: '大岡山',
    },
  ],
  topics: {
    schedule: { title: '日程', note: '' },
    registration: { title: '履修', note: '' },
    classes: { title: '授業', note: '' },
    exams: { title: '試験', note: '' },
    grades: { title: '成績', note: '' },
    places: { title: '場所', note: '' },
  },
  words: { classKind: '授業', noRoom: '教室は未定', campus: (name) => `${name}キャンパス` },
});
const TODAY = '2026-12-25';
const find = (q: string) => search(index, q, TODAY);

describe('検索の語の読み方', () => {
  it('全角・ハイフン・記号の違いをなくす', () => {
    expect(normalize('Ｗ９－３２３')).toBe('w9323');
    expect(normalize('MTH.C211')).toBe('mthc211');
  });

  it('「いつ」「どこ」は答えの種類として読み、語からは外す', () => {
    expect(parseQuery('4Q 試験 いつ')).toEqual({
      tokens: ['4q', '試験'],
      when: true,
      where: false,
    });
    expect(parseQuery('W9-323はどこ')).toMatchObject({ tokens: ['w9323'], where: true });
  });
});

describe('検索の答え', () => {
  it('試験の日を聞くと、これからの試験が答えになり、終わった試験は最後に回る', () => {
    const r = find('4Q 試験 いつ');
    expect(r.answer).toMatchObject({ k: 'date', d: ['2027-02-01', '2027-02-08'] });
    expect(find('4Q試験').answer?.d?.[0]).toBe('2027-02-01');
    const all = find('試験 いつ');
    expect(all.answer?.d?.[0]).toBe('2027-02-01');
    expect(all.groups.at(-1)?.key).toBe('past');
  });

  it('申告取消・追加申告は、やり方が答えになり、締切も並ぶ', () => {
    expect(find('申告取消').answer?.u).toBe('/registration/#cancel');
    const add = find('追加申告');
    expect(add.answer?.u).toBe('/registration/#add');
    expect(add.groups.find((g) => g.key === 'date')?.hits[0]?.d?.[1]).toBe('2027-01-14');
    expect(find('追加申告はいつまで').answer?.d?.[1]).toBe('2027-01-14');
  });

  it('月曜授業・冬休みなど、データと違う言い方でも見つかる', () => {
    expect(find('月曜授業').answer?.d?.[0]).toBe('2027-01-14');
    expect(find('月曜の授業 いつ').answer?.d?.[0]).toBe('2027-01-14');
    expect(find('冬休み').answer?.d?.[0]).toBe('2026-12-27');
    expect(find('テスト').answer?.d?.[0]).toBe('2027-02-01');
  });

  it('教室番号は、ハイフンがなくてもその教室が答えになる', () => {
    expect(find('W9-323').answer).toMatchObject({ t: 'W9-323', k: 'room' });
    expect(find('w9323').answer?.t).toBe('W9-323');
    expect(find('W9-323はどこ').answer?.t).toBe('W9-323');
    expect(find('西9号館').answer?.k).toBe('building');
  });

  it('科目名と科目コードで試験を引ける', () => {
    const byName = find('中国語初級');
    expect(byName.groups.find((g) => g.key === 'exam')?.hits.length).toBeGreaterThan(1);
    const byCode = search(index, 'LAL.C203', TODAY, ['exam']);
    expect(byCode.groups[0]?.key).toBe('exam');
    expect(byCode.groups[0]?.hits.every((h) => h.u.startsWith('/exams/#'))).toBe(true);
  });

  it('手続きの言い方いろいろ', () => {
    for (const [q, url] of [
      ['追試', '/exams/#makeup'],
      ['在学証明書', '/grades/#enrollment-certificate'],
      ['成績証明書', '/grades/#certificate-machine'],
      ['T2SCHOLA', '/classes/#lms'],
      ['奨学金', '/grades/#tuition'],
      ['履修登録', '/registration/#register'],
      ['学生証', '/grades/#notifications'],
      ['GPA', '/grades/#kyomu-web'],
      ['卒業要件', '/registration/#requirements'],
    ] as const) {
      expect(find(q).answer?.u, q).toBe(url);
    }
  });

  it('食堂・店は 1 件に決めず並べる', () => {
    const r = find('学食');
    expect(r.answer).toBeUndefined();
    expect(r.groups[0]?.hits[0]?.t).toBe('つばめテラス');
  });

  it('見つからないときは空、空の入力も空', () => {
    expect(find('ぬりかべ妖怪図鑑')).toEqual({ groups: [] });
    expect(find('   ')).toEqual({ groups: [] });
  });
});

describe('検索の窓', () => {
  it('種類で絞る。教室・建物・店は「場所」にまとまる', () => {
    const room = { t: 'W9-323', u: '/', k: 'room' as const };
    expect(inScope(room, 'place')).toBe(true);
    expect(inScope(room, 'all')).toBe(true);
    expect(inScope(room, 'exam')).toBe(false);
  });

  it('題の中の、打った語と同じところを切り分ける', () => {
    expect(highlight('4Q の期末試験', '期末')).toEqual([
      { text: '4Q の', hit: false },
      { text: '期末', hit: true },
      { text: '試験', hit: false },
    ]);
    expect(highlight('W9-323', 'w9')).toEqual([
      { text: 'W9', hit: true },
      { text: '-323', hit: false },
    ]);
    expect(highlight('本館', '南館')).toEqual([{ text: '本館', hit: false }]);
  });
});
