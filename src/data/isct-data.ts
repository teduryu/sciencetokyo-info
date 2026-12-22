/**
 * data/isct-data/（Isct-Data の写し）をビルド時に読み、使う部分の形を確かめる。
 * 形が合わなければビルドを止める（壊れたデータで配信しない）。
 */
import fs from 'node:fs';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';
import { z } from 'astro/zod';
import { CAMPUS_MAP_VERSION, type IndexEntry, ROOMS_VERSION } from '../lib/isct-hash';

export const DATA_DIR = path.resolve(process.cwd(), 'data/isct-data');

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const localized = z.object({ ja: z.string(), en: z.string().optional() });
const range = z.object({ start: isoDate, end: isoDate });
const quarterKey = z.enum(['1Q', '2Q', '3Q', '4Q']);

const academicCalendar = z.object({
  academicYear: z.number().int(),
  source: z.array(z.object({ title: z.string(), url: z.url() })),
  quarters: z.record(quarterKey, range),
  teachingRanges: z.record(quarterKey, z.array(range)),
  examRanges: z.record(quarterKey, z.array(range)),
  days: z.array(
    z.object({
      date: isoDate,
      type: z.enum(['holiday', 'no-class', 'replacement']),
      replacementDay: z.number().int().min(1).max(7).optional(),
      label: localized,
    }),
  ),
});

const sourceRef = z.object({
  id: z.string(),
  title: z.string(),
  url: z.url(),
  landingPageUrl: z.url().optional(),
  retrievedAt: z.string().optional(),
});

const importantDates = z.object({
  academicYear: z.number().int(),
  source: z.array(sourceRef),
  entries: z.array(
    z.object({
      id: z.string(),
      startDate: isoDate,
      endDate: isoDate,
      label: localized,
      category: z.string(),
      sourceIds: z.array(z.string()),
    }),
  ),
});

const timetableEntry = z.object({
  id: z.string(),
  kind: z.enum(['exam', 'class']),
  quarter: quarterKey,
  courseCode: z.string(),
  status: z.enum(['scheduled', 'cancelled']),
  date: isoDate,
  /** 公式に割り当てられた最初と最後の時限。試験の正確な長さではない。 */
  periods: z.tuple([z.number().int(), z.number().int()]).optional(),
  startTime: z.string().optional(),
  endTime: z.string().optional(),
  room: localized.nullable().optional(),
  rooms: z.array(localized).optional(),
  notes: localized.optional(),
  label: localized,
  sourceIds: z.array(z.string()),
});

const timetable = z.object({
  academicYear: z.number().int(),
  source: z.array(sourceRef),
  entries: z.array(timetableEntry),
});

const roomsTable = z.object({
  formatVersion: z.literal(1),
  campuses: z.record(z.string(), localized),
  buildings: z.array(
    z.object({
      id: z.string(),
      campus: z.string(),
      name: localized,
      aliases: z.array(z.string()),
    }),
  ),
  rooms: z.array(
    z.object({
      id: z.string(),
      buildingId: z.string(),
      code: z.string().optional(),
      name: localized.optional(),
      aliases: z.array(z.string()),
    }),
  ),
  lists: z.array(z.object({ alias: z.string(), rooms: z.array(z.string()) })),
  notRooms: z.array(z.string()),
});

const position = z.tuple([z.number(), z.number()]);
const campusMap = z.object({
  formatVersion: z.literal(3),
  attribution: z.array(z.string()),
  campuses: z.record(
    z.string(),
    z.object({
      name: localized,
      bounds: z.tuple([z.number(), z.number(), z.number(), z.number()]),
    }),
  ),
  buildings: z.array(
    z.object({
      id: z.string(),
      campus: z.string(),
      name: localized,
      codes: z.array(z.string()),
      center: position,
      footprint: z.array(z.array(z.array(position))),
    }),
  ),
  /** 部屋の形。ここでは「講義室」の印（category: classroom）と教室表の id だけを読む。 */
  units: z.array(
    z.object({
      category: z.string(),
      roomId: z.string().nullable().optional(),
    }),
  ),
});

export type AcademicCalendar = z.infer<typeof academicCalendar>;
export type ImportantDates = z.infer<typeof importantDates>;
export type Timetable = z.infer<typeof timetable>;
export type TimetableEntry = z.infer<typeof timetableEntry>;
export type RoomsTable = z.infer<typeof roomsTable>;
export type CampusMap = z.infer<typeof campusMap>;

type YearIndex = Record<string, IndexEntry | IndexEntry[] | undefined>;
type IndexJson = {
  academicYears: Record<string, YearIndex>;
  campusMap: Record<string, IndexEntry>;
  rooms: Record<string, IndexEntry>;
};

function readJson(source: string): unknown {
  return JSON.parse(fs.readFileSync(path.join(DATA_DIR, source), 'utf8'));
}

function parse<T>(schema: z.ZodType<T>, source: string, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw new Error(
      `data/isct-data/${source} の形が想定と違います: ${z.prettifyError(result.error)}`,
    );
  }
  return result.data;
}

export function loadIndex(): IndexJson {
  return readJson('index.json') as IndexJson;
}

function asList(value: IndexEntry | IndexEntry[] | undefined): IndexEntry[] {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

/** 年度ごとのデータ。index にある年度だけを返す。 */
export function loadYear(year: string) {
  const entry = loadIndex().academicYears[year];
  if (!entry) return undefined;
  const one = <T>(key: string, schema: z.ZodType<T>): T | undefined => {
    const [first] = asList(entry[key]);
    return first ? parse(schema, first.source, readJson(first.source)) : undefined;
  };
  const many = (key: string): { source: string; data: Timetable }[] =>
    asList(entry[key]).map(({ source }) => ({
      source,
      data: parse(timetable, source, readJson(source)),
    }));
  return {
    year: Number(year),
    calendar: one('academicCalendar', academicCalendar),
    importantDates: one('importantDates', importantDates),
    exams: many('exams'),
    examWeekClasses: many('examWeekClasses'),
  };
}

export function loadYears() {
  return Object.keys(loadIndex().academicYears)
    .sort()
    .map((year) => loadYear(year))
    .filter((y) => y !== undefined);
}

export function loadRooms(): RoomsTable {
  const entry = loadIndex().rooms[ROOMS_VERSION];
  if (!entry) throw new Error('rooms がありません');
  return parse(roomsTable, entry.source, readJson(entry.source));
}

export function loadCampusMap(): CampusMap {
  const entry = loadIndex().campusMap[CAMPUS_MAP_VERSION];
  if (!entry) throw new Error('campusMap がありません');
  const json = gunzipSync(fs.readFileSync(path.join(DATA_DIR, entry.source))).toString('utf8');
  return parse(campusMap, entry.source, JSON.parse(json));
}
