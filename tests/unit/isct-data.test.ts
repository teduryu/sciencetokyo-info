import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadCampusMap, loadRooms, loadYears } from '../../src/data/isct-data';
import {
  assertSafeSource,
  canonicalJson,
  selectSources,
  sha256Hex,
  sourceHash,
} from '../../src/lib/isct-hash';

const DATA = path.join(process.cwd(), 'data/isct-data');

describe('Isct-Data の写し', () => {
  it('index.json が index.sha256 と合う', () => {
    const index = fs.readFileSync(path.join(DATA, 'index.json'));
    const sha = fs.readFileSync(path.join(DATA, 'index.sha256'), 'utf8').trim();
    expect(sha256Hex(index)).toBe(sha);
  });

  it('使うファイルがすべてあり、index の hash と合う', () => {
    const index = JSON.parse(fs.readFileSync(path.join(DATA, 'index.json'), 'utf8'));
    const sources = selectSources(index);
    expect(sources.length).toBeGreaterThan(0);
    for (const entry of sources) {
      const bytes = fs.readFileSync(path.join(DATA, entry.source));
      expect(sourceHash(entry.source, bytes), entry.source).toBe(entry.hash);
    }
  });

  it('使う部分の形が想定どおり', () => {
    const years = loadYears();
    expect(years.some((y) => y.calendar)).toBe(true);
    expect(loadRooms().rooms.length).toBeGreaterThan(0);
    expect(loadCampusMap().buildings.length).toBeGreaterThan(0);
  });
});

describe('正規化した JSON（Isct-Data の hash の計算）', () => {
  it('キーを並べ替え、空白を消し、整数になる小数は整数にする', () => {
    expect(canonicalJson('{ "b": 1.0, "a": [2.5, "é"] }')).toBe('{"a":[2.5,"é"],"b":1}');
  });

  it('Python と同じ指数の書き方にする', () => {
    expect(canonicalJson('[0.00001, 0.0001, 1.5e16, 123.456, -0.5, 2.5e-7]')).toBe(
      '[1e-05,0.0001,15000000000000000,123.456,-0.5,2.5e-07]',
    );
    expect(canonicalJson('[1.5e300]')).toBe(`[${BigInt(1.5e300).toString()}]`);
  });
});

describe('index の source の検査', () => {
  it('写し先の外を指すパスを拒む', () => {
    expect(() => assertSafeSource('../etc/passwd')).toThrow();
    expect(() => assertSafeSource('/abs/path.json')).toThrow();
    expect(() => assertSafeSource('exam/../../x.json')).toThrow();
    expect(() => assertSafeSource('exam/undergraduate/2026-3q.json')).not.toThrow();
  });
});
