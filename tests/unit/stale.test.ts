import { describe, expect, it } from 'vitest';
import { loadDeadlines } from '../../src/data/deadlines';
import { loadGuide } from '../../src/data/guide';
import { loadShops } from '../../src/data/shops';
import { staleSources } from '../../src/lib/stale';

describe('手書きの項目の出典', () => {
  it('確認日から日数が過ぎたものを拾う', () => {
    const sources = [
      { id: 'a', title: 'A', checkedOn: '2026-06-01' },
      { id: 'b', title: 'B', checkedOn: '2026-12-01' },
    ];
    expect(staleSources(sources, '2026-12-20', 180).map((s) => s.id)).toEqual(['a']);
  });

  it('手書きのファイルはすべて形が正しく、出典がある', () => {
    const { topics } = loadGuide();
    for (const sections of Object.values(topics)) expect(sections.length).toBeGreaterThan(0);
    expect(loadShops().campuses.length).toBeGreaterThan(0);
    expect(loadDeadlines(2026).items.every((i) => i.source.url.startsWith('https://'))).toBe(true);
  });
});
