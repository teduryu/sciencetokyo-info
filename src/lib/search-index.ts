/** 検索の索引を作る。どの項目も 1 件ずつ入れ、答え（日時・場所・やり方の 1 行）を持たせる。 */
import { formatDay } from './dates';
import { baseCourseCode, type ExamLike, formatSlot, groupByDate, roomList } from './exams';
import { buildingHref, ROUTES, roomHref, TOPICS, type TopicKey } from './routes';
import type { ScheduleItem } from './schedule';
import type { SearchEntry } from './search';

export interface IndexInput {
  schedule: ScheduleItem[];
  guide: {
    topic: TopicKey;
    items: {
      id: string;
      title: string;
      answer: string;
      aliases: string[];
      /** いまの締切の 1 文 */
      now?: string | undefined;
    }[];
  }[];
  exams: { quarter: string; kind: 'exam' | 'class'; entries: ExamLike[] }[];
  /** 場所のページに出る建物だけ */
  buildings: {
    id: string;
    code?: string | undefined;
    name: string;
    campus: string;
    aliases: string[];
    rooms: {
      id: string;
      code?: string | undefined;
      name?: string | undefined;
      aliases: string[];
    }[];
  }[];
  shops: {
    kind: 'restaurant' | 'shop';
    name: string;
    building: string;
    floor: string;
    campus: string;
    buildingId?: string | undefined;
  }[];
  topics: Record<TopicKey, { title: string; note: string }>;
  words: { classKind: string; noRoom: string; campus: (name: string) => string };
}

/** 予定の別の言い方。 */
function scheduleAliases(item: ScheduleItem): string[] {
  switch (item.kind) {
    case 'exam':
      return ['期末試験', '定期試験', 'テスト', '試験期間', '補講'];
    case 'replacement': {
      const day = item.label.match(/^(.)曜日の授業/)?.[1];
      return ['振替', '振替授業', '曜日変更', ...(day ? [`${day}曜授業`, `${day}曜の授業`] : [])];
    }
    case 'break': {
      // 元日をまたぐ「授業のない期間」は冬休み
      const winter = item.start.slice(0, 4) < item.end.slice(0, 4);
      return ['休み', '休講日', ...(winter ? ['冬休み', '年末年始', '正月'] : [])];
    }
    case 'holiday':
      return ['祝日', '休み'];
    case 'class':
      return ['授業期間', '授業開始', '授業はいつから'];
    case 'deadline':
      return ['締切', '期限', ...(item.label.includes('履修申告') ? ['履修登録'] : [])];
    default:
      return ['行事'];
  }
}

/** 教室の別名のうち、番号や建物名から作れるものは入れない（索引を小さくする）。 */
function usefulAliases(aliases: string[], ...known: (string | undefined)[]): string[] {
  const seen = new Set(known.filter(Boolean));
  return aliases.filter((a) => !seen.has(a) && a.length <= 24);
}

export function buildSearchIndex(input: IndexInput): SearchEntry[] {
  const out: SearchEntry[] = [];

  for (const topic of TOPICS) {
    const { title, note } = input.topics[topic];
    out.push({ t: title, u: ROUTES[topic], k: 'page', s: note });
  }

  for (const { topic, items } of input.guide) {
    for (const i of items) {
      out.push({
        t: i.title,
        u: `${ROUTES[topic]}#${i.id}`,
        k: 'guide',
        s: i.answer,
        a: i.aliases,
        ...(i.now ? { n: i.now } : {}),
      });
    }
  }

  for (const item of input.schedule) {
    out.push({
      t: item.label,
      u: `${ROUTES.schedule}#${item.id}`,
      k: 'date',
      ...(item.note ? { s: item.note } : {}),
      a: scheduleAliases(item),
      d: [item.start, item.end],
    });
  }

  for (const { quarter, kind, entries } of input.exams) {
    const head = kind === 'class' ? `${quarter}・${input.words.classKind}` : quarter;
    for (const day of groupByDate(entries)) {
      for (const e of day.entries) {
        const rooms = roomList(e).join('、') || input.words.noRoom;
        out.push({
          t: e.label.ja,
          u: `${ROUTES.exams}#e-${e.id}`,
          k: 'exam',
          s: `${head}・${formatDay(e.date)} ${formatSlot(e)}・${rooms}`,
          a: [e.courseCode, baseCourseCode(e.courseCode)],
        });
      }
    }
  }

  for (const b of input.buildings) {
    const place = `${b.name}（${input.words.campus(b.campus)}）`;
    out.push({
      t: b.name,
      u: buildingHref(b.id),
      k: 'building',
      s: input.words.campus(b.campus),
      a: [...(b.code ? [b.code] : []), ...usefulAliases(b.aliases, b.name, b.code)],
    });
    for (const r of b.rooms) {
      const title = r.code ?? r.name;
      if (!title) continue;
      out.push({
        t: title,
        u: roomHref(r.id),
        k: 'room',
        s: r.code && r.name ? `${r.name}・${place}` : place,
        a: usefulAliases(r.aliases, r.code, r.name),
      });
    }
  }

  for (const s of input.shops) {
    out.push({
      t: s.name,
      u: s.buildingId ? buildingHref(s.buildingId) : `${ROUTES.places}#shops`,
      k: 'shop',
      s: `${s.building} ${s.floor}（${input.words.campus(s.campus)}）`,
      a:
        s.kind === 'restaurant'
          ? ['食堂', '学食', 'レストラン', 'カフェ', '昼ごはん']
          : ['店', '売店', '購買', 'コンビニ'],
    });
  }

  return out;
}
