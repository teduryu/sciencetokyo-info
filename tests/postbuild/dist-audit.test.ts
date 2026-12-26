import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { SITE } from '../../src/config/site';
import { ENTRANCES } from '../../src/lib/entrances';
import { HOWTO_MOVED, ROUTES, TOPICS } from '../../src/lib/routes';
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
      'registration/index.html',
      'classes/index.html',
      'exams/index.html',
      'grades/index.html',
      'places/index.html',
      'howto/index.html',
      'search-index.json',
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

  it('noindex は検索に載せるかの設定に合っている（404 と前の「使い方」は常に noindex）', () => {
    for (const file of htmlFiles()) {
      const html = fs.readFileSync(file, 'utf8');
      const has = html.includes('<meta name="robots" content="noindex">');
      const always = ['404.html', 'howto/index.html'].includes(path.relative(DIST_DIR, file));
      expect(has, `noindex の有無が違う: ${file}`).toBe(always || !SITE.indexable);
    }
  });

  it('JS は検索（全ページ）・日程の「今日」・地図の拡大だけで、ページごとの重さに上限がある', () => {
    for (const file of htmlFiles()) {
      const html = fs.readFileSync(file, 'utf8');
      const rel = path.relative(DIST_DIR, file);
      const modules = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)].filter(
        ([, attrs]) => !/type=["']application\/json["']/i.test(attrs ?? ''),
      );
      // 検索のほかにスクリプトがあるのは、日程（今日）と場所（地図）だけ。
      const extra = ['schedule/index.html', 'places/index.html'].includes(rel);
      expect(modules.length, `Unexpected <script> in ${rel}`).toBeLessThanOrEqual(extra ? 2 : 1);
      // 別ファイルになったものと、そこから読み込む共通の部品も数える。
      const files = new Set<string>();
      const follow = (url: string, base: string) => {
        const p = url.startsWith('/') ? path.join(DIST_DIR, url) : path.resolve(base, url);
        if (files.has(p)) return;
        files.add(p);
        const js = fs.readFileSync(p, 'utf8');
        for (const [, u] of js.matchAll(/(?:from|import)\s*["'](\.{0,2}\/[^"']+\.js)["']/g)) {
          if (u) follow(u, path.dirname(p));
        }
      };
      let bytes = 0;
      for (const [, attrs, body] of modules) {
        const src = attrs?.match(/\bsrc=["']([^"']+)["']/)?.[1];
        if (src) follow(src, DIST_DIR);
        bytes += Buffer.byteLength(body ?? '');
        for (const [, u] of (body ?? '').matchAll(/(?:from|import)\s*["'](\/[^"']+\.js)["']/g)) {
          if (u) follow(u, DIST_DIR);
        }
      }
      for (const p of files) bytes += fs.statSync(p).size;
      expect(bytes, `JS budget exceeded on ${rel}`).toBeLessThanOrEqual(16 * 1024);
    }
  });

  it('検索の索引は、サイト内にある節だけを指し、大きすぎない', () => {
    const file = path.join(DIST_DIR, 'search-index.json');
    expect(fs.statSync(file).size).toBeLessThanOrEqual(300 * 1024);
    const index = JSON.parse(fs.readFileSync(file, 'utf8')) as { t: string; u: string }[];
    expect(index.length).toBeGreaterThan(500);
    const pages = new Map<string, Set<string>>();
    for (const { t, u } of index) {
      const [route = '', id] = u.split('#');
      if (!pages.has(route)) {
        const html = fs.readFileSync(path.join(DIST_DIR, route, 'index.html'), 'utf8');
        pages.set(route, new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1] ?? '')));
      }
      if (id) expect(pages.get(route)?.has(id), `「${t}」の飛び先 ${u} がない`).toBe(true);
    }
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
  it('前の「使い方」の節への古いリンクは、いまの話題の節につながる', () => {
    const howto = fs.readFileSync(path.join(DIST_DIR, 'howto/index.html'), 'utf8');
    for (const [id, to] of Object.entries(HOWTO_MOVED)) {
      expect(howto, `#${id} がない`).toContain(`id="${id}"`);
      const page = fs.readFileSync(path.join(DIST_DIR, ROUTES[to.topic], 'index.html'), 'utf8');
      expect(page, `${to.topic} に #${to.id} がない`).toContain(`id="${to.id}"`);
    }
  });

  it('ホームの入口は、どれも飛び先のページにある節を指す', () => {
    const home = fs.readFileSync(path.join(DIST_DIR, 'index.html'), 'utf8');
    for (const topic of TOPICS) {
      const page = fs.readFileSync(path.join(DIST_DIR, ROUTES[topic], 'index.html'), 'utf8');
      for (const id of Object.values(ENTRANCES[topic])) {
        expect(home).toContain(`href="${ROUTES[topic]}#${id}"`);
        expect(page, `${topic} に #${id} がない`).toContain(`id="${id}"`);
      }
    }
  });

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
