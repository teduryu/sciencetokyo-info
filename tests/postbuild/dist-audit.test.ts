import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { SITE } from '../../src/config/site';
import { walkFiles } from '../helpers/files';

const DIST_DIR = path.join(process.cwd(), 'dist');
const htmlFiles = () => walkFiles(DIST_DIR, ['.html']);

describe('ビルド後の dist/ の検査', () => {
  it('必要なページがある', () => {
    for (const required of [
      'index.html',
      '404.html',
      'about/index.html',
      'schedule/index.html',
      'exams/index.html',
    ]) {
      expect(fs.existsSync(path.join(DIST_DIR, required)), `Missing ${required}`).toBe(true);
    }
  });

  it('どのページにも「非公式」の表示があり、「このサイトについて」に報告先がある', () => {
    for (const file of htmlFiles()) {
      const html = fs.readFileSync(file, 'utf8');
      expect(html, `非公式の表示がない: ${file}`).toMatch(/data-unofficial\b[^>]*>非公式<\/a>/);
      expect(html, `タイトルに非公式がない: ${file}`).toMatch(/<title>[^<]*非公式[^<]*<\/title>/);
      expect(html, `フッターに /about/ リンクがない: ${file}`).toMatch(
        /<footer[\s\S]*href="\/about\/"[\s\S]*<\/footer>/,
      );
    }
    const aboutHtml = fs.readFileSync(path.join(DIST_DIR, 'about/index.html'), 'utf8');
    expect(aboutHtml, '報告先のメールがない: about/index.html').toContain(
      `mailto:${SITE.report.email}`,
    );
  });

  it('noindex は検索に載せるかの設定に合っている（404 は常に noindex）', () => {
    for (const file of htmlFiles()) {
      const html = fs.readFileSync(file, 'utf8');
      const has = html.includes('<meta name="robots" content="noindex">');
      const is404 = path.relative(DIST_DIR, file) === '404.html';
      expect(has, `noindex の有無が違う: ${file}`).toBe(is404 || !SITE.indexable);
    }
  });

  it('JS は検索・「今日」の切り替え・地図の拡大だけで、トップ・試験・場所のページにだけある', () => {
    const allowed = new Set(['index.html', 'exams/index.html', 'places/index.html']);
    for (const file of htmlFiles()) {
      const html = fs.readFileSync(file, 'utf8');
      const rel = path.relative(DIST_DIR, file);
      const modules = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)].filter(
        ([, attrs]) => !/type=["']application\/json["']/i.test(attrs ?? ''),
      );
      if (!allowed.has(rel)) {
        expect(modules.length, `Unexpected <script> in ${rel}`).toBe(0);
        continue;
      }
      const bytes = modules.reduce((sum, [, , body]) => sum + Buffer.byteLength(body ?? ''), 0);
      expect(bytes, `JS budget exceeded on ${rel}`).toBeLessThanOrEqual(6 * 1024);
    }
  });

  it('Pagefind の索引ができていて、CSP が WebAssembly を許している', () => {
    expect(fs.existsSync(path.join(DIST_DIR, 'pagefind/pagefind.js'))).toBe(true);
    const html = fs.readFileSync(path.join(DIST_DIR, 'index.html'), 'utf8');
    expect(html).toMatch(/script-src[^;"]*'wasm-unsafe-eval'/);
  });

  it('外部の script を読まない', () => {
    for (const file of htmlFiles()) {
      const html = fs.readFileSync(file, 'utf8');
      for (const [, src] of html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/gi)) {
        expect(src, `Non-local <script src> in ${file}`).toMatch(/^\//);
      }
    }
  });

  it('サイト内リンクは末尾スラッシュ付き（ファイルへのリンクを除く）', () => {
    for (const file of htmlFiles()) {
      const html = fs.readFileSync(file, 'utf8');
      for (const [, href] of html.matchAll(/<a\b[^>]*\bhref="(\/[^"#?]*)/gi)) {
        if (!href || /\.[a-z0-9]+$/i.test(href)) continue;
        expect(href, `Link without trailing slash in ${file}`).toMatch(/\/$/);
      }
    }
  });
});

describe('ページの間のリンク', () => {
  it('試験の教室から場所のページへのリンクは、場所のページにある節を指す', () => {
    const places = fs.readFileSync(path.join(DIST_DIR, 'places/index.html'), 'utf8');
    const exams = fs.readFileSync(path.join(DIST_DIR, 'exams/index.html'), 'utf8');
    const anchors = [...exams.matchAll(/href="\/places\/#([^"]+)"/g)].map((m) => m[1]);
    expect(anchors.length).toBeGreaterThan(0);
    for (const anchor of new Set(anchors)) {
      expect(places, `場所のページに #${anchor} がない`).toContain(`id="${anchor}"`);
    }
  });
});
