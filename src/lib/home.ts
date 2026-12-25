/**
 * ホームの目次に書く「答え」。話題ごとに 1 行目（答え）と 2 行目（つづき）を、その日のデータから作る。
 * 作った日と開いた日がずれても正しいように、この先の日の分も作っておき、トップのスクリプトが選ぶ。
 */
import { addDays, daysBetween, formatDay, formatRange, weekdayIndex } from './dates';
import type { TopicKey } from './routes';
import type { CalendarInput, DeadlineInput } from './schedule';
import { type Span, type Term, termsOf } from './term';

export interface Answer {
  a: string;
  b: string;
  /** 締切が近い・試験期間中など、いま目を引かせる行。 */
  hot?: true;
}

export type HomeAnswers = Record<TopicKey, Answer>;

export interface HomeInput {
  calendars: CalendarInput[];
  deadlines: DeadlineInput[];
  /** 時間割が出ているクォーター（クォーターの初日 → 件数）。 */
  published: Record<string, number>;
  /** 証明書の自動発行機の停止期間。 */
  closures: Span[];
  /** 1〜2 限の始まり（"8:50"）。 */
  firstPeriod: string;
}

/** 締切がこの日数より近ければ、行を目立たせる。 */
const HOT_DAYS = 21;
/** 終わった締切・発行機の停止を書くのは、この日数の間だけ。 */
const RECENT_DAYS = 60;
const NOTICE_DAYS = 14;

const has = (r: Span, date: string) => r.start <= date && date <= r.end;

export interface ChangedDay {
  date: string;
  text: string;
}

/**
 * 授業がいつもと変わる日（祝日・授業休み・振替）。from 以降で、授業期間か試験期間の中にある日だけ。
 * もともと授業のない日曜日と、冬休みなどの中の祝日は出さない。
 */
export function changedDays(calendars: CalendarInput[], from: string): ChangedDay[] {
  const terms = termsOf(calendars);
  const open = (date: string) =>
    terms.some((t) => [...t.teaching, ...t.exams].some((r) => has(r, date)));
  return calendars
    .flatMap((c) => c.days)
    .filter((d) => d.date >= from && weekdayIndex(d.date) !== 0)
    .filter((d) => d.type !== 'holiday' || open(d.date))
    .filter((d) => d.type === 'replacement' || terms.some((t) => has(t, d.date)))
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((d) => {
      const name = d.label.ja.replace(/（国民の祝日）$/, '');
      if (d.type === 'holiday') {
        return { date: d.date, text: name === '休日' ? '祝日で休み' : `${name}で休み` };
      }
      return { date: d.date, text: name };
    });
}

function schedule(date: string, terms: Term[], calendars: CalendarInput[]): Answer {
  const spans = terms
    .flatMap((t) => [
      ...t.teaching.map((r) => ({ ...r, quarter: t.quarter, kind: 'class' as const })),
      ...t.exams.map((r) => ({ ...r, quarter: t.quarter, kind: 'exam' as const })),
    ])
    .sort((x, y) => x.start.localeCompare(y.start));
  const i = spans.findIndex((s) => date <= s.end);
  const now = spans[i];
  const next = spans[i + 1];
  const b = changedDays(calendars, date)
    .slice(0, 2)
    .map((d) => `${formatDay(d.date)}は${d.text}`)
    .join('、');
  if (!now) return { a: '', b };
  if (date < now.start) {
    const what = now.kind === 'class' ? '授業' : '期末試験・補講';
    return { a: `授業のない期間です。${now.quarter} の${what}は${formatDay(now.start)}から`, b };
  }
  if (now.kind === 'exam') {
    return { a: `${now.quarter} の期末試験・補講は${formatDay(now.end)}まで`, b };
  }
  if (next?.kind === 'class' && next.quarter === now.quarter) {
    return { a: `授業は${formatDay(now.end)}まで。再開は${formatDay(next.start)}`, b };
  }
  return { a: `${now.quarter} の授業は${formatDay(now.end)}まで`, b };
}

function registration(date: string, deadlines: DeadlineInput[]): Answer {
  const end = (d: DeadlineInput) => d.endDate ?? d.date;
  const name = (d: DeadlineInput) => d.label.replace(/ 開講科目の/, ' の').replace(/の締切$/, '');
  const closing = deadlines.filter((d) => d.kind !== 'open' && !d.endDate);
  const sorted = [...closing].sort((x, y) => end(x).localeCompare(end(y)));
  const next = sorted.find((d) => end(d) >= date);
  const last = sorted.filter((d) => end(d) < date && daysBetween(end(d), date) <= RECENT_DAYS);
  const passed = last.at(-1);
  const b = passed ? `${name(passed)}は${formatDay(end(passed))}で終了` : '';
  if (!next) return { a: '履修申告・追加・取消のやり方', b: b || '卒業に要る単位の調べ方' };
  const answer = { a: `${name(next)}は${formatDay(end(next))}まで`, b };
  return daysBetween(date, end(next)) <= HOT_DAYS ? { ...answer, hot: true } : answer;
}

function exams(date: string, terms: Term[], published: Record<string, number>): Answer {
  const term = terms.find((t) => t.exams.some((r) => date <= r.end));
  const first = term?.exams[0];
  const last = term?.exams.at(-1);
  if (!term || !first || !last) return { a: '期末試験の日時と教室', b: '' };
  const count = published[term.start];
  return {
    a: `${term.quarter} は${formatRange(first.start, last.end)}`,
    b: count ? `時間割が出ています（${count} 件）` : '時間割はまだ出ていません',
    ...(first.start <= addDays(date, NOTICE_DAYS) ? { hot: true as const } : {}),
  };
}

function grades(date: string, closures: Span[]): Answer {
  const stop = closures.find((c) => date <= c.end && c.start <= addDays(date, NOTICE_DAYS));
  return {
    a: '成績は教務Web、証明書は自動発行機',
    b: stop
      ? `自動発行機は${formatRange(stop.start, stop.end)}に止まります`
      : '届出・奨学金の窓口、困ったときの連絡先',
  };
}

/** その日のホームの 6 行。 */
export function homeAnswers(date: string, input: HomeInput): HomeAnswers {
  const terms = termsOf(input.calendars);
  return {
    schedule: schedule(date, terms, input.calendars),
    registration: registration(date, input.deadlines),
    classes: {
      a: '課題と資料は LMS。ポータルから開く',
      b: `1〜2限は ${input.firstPeriod} から。時限の時刻、シラバス`,
    },
    exams: exams(date, terms, input.published),
    grades: grades(date, input.closures),
    places: {
      a: '教室番号か棟の名前で地図へ',
      b: '大岡山・すずかけ台・田町、食堂と店',
    },
  };
}

export interface DatedAnswers {
  from: string;
  rows: HomeAnswers;
}

/** start から days 日分。前の日と同じ日は省く（日付で引くときは from <= 今日 の最後のもの）。 */
export function answersByDay(start: string, days: number, input: HomeInput): DatedAnswers[] {
  const out: DatedAnswers[] = [];
  for (let i = 0; i < days; i++) {
    const from = addDays(start, i);
    const rows = homeAnswers(from, input);
    const last = out.at(-1);
    if (!last || JSON.stringify(last.rows) !== JSON.stringify(rows)) out.push({ from, rows });
  }
  return out;
}

export function answersOn(date: string, days: DatedAnswers[]): HomeAnswers | undefined {
  return days.filter((d) => d.from <= date).at(-1)?.rows;
}
