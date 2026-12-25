import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { SITE } from '../../src/config/site';
import { walkFiles } from '../helpers/files';

const ROOT = process.cwd();

function extractCssBlocks(file: string, content: string): string {
  if (file.endsWith('.css')) return content;
  return [...content.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)]
    .map((m) => m[1] ?? '')
    .join('\n');
}

describe('設計の決まり（静的）', () => {
  it('CSS フレームワーク・ESLint/Prettier・Chromium 系を入れない', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    const allDeps = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
    for (const dep of ['tailwindcss', '@astrojs/tailwind', 'eslint', 'prettier', 'puppeteer']) {
      expect(allDeps, `Forbidden dependency: ${dep}`).not.toContain(dep);
    }
  });

  it('色は tokens.css のトークンだけを使い、追跡スクリプトや外部フォントを入れない', () => {
    for (const file of walkFiles(path.join(ROOT, 'src'), ['.css', '.astro', '.ts'])) {
      const content = fs.readFileSync(file, 'utf8');
      if (file.endsWith('.css') || file.endsWith('.astro')) {
        const css = extractCssBlocks(file, content);
        expect(css, `light-dark() in ${file}`).not.toMatch(/light-dark\(/);
        if (!file.endsWith('tokens.css')) {
          expect(css, `Dark mode media query in ${file}; use tokens.css`).not.toMatch(
            /prefers-color-scheme/,
          );
          expect(css, `Hardcoded color in ${file}`).not.toMatch(
            /:\s*[^;\n]*(?:#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\()/,
          );
        }
      }
      expect(content, `Tracking script or external web font in ${file}`).not.toMatch(
        /googletagmanager|google-analytics|plausible\.io|cloudflareinsights|fonts\.googleapis\.com/i,
      );
    }
  });

  it('角丸・transition・文字の大きさと太さはトークンの段を使う', () => {
    const files = walkFiles(path.join(ROOT, 'src'), ['.css', '.astro']).filter(
      (file) => !file.endsWith('tokens.css'),
    );
    for (const file of files) {
      const css = extractCssBlocks(file, fs.readFileSync(file, 'utf8'));
      expect(css, `Raw border-radius in ${file}`).not.toMatch(
        /border-radius\s*:[^;]*\d(?:px|rem|em)/,
      );
      expect(css, `Raw transition duration in ${file}`).not.toMatch(
        /transition\s*:[^;]*\d(?:ms|s)\b/,
      );
      expect(css, `Raw font-size in ${file}`).not.toMatch(/font-size\s*:[^;]*\d(?:px|rem)/);
      for (const [, weight] of css.matchAll(/font-weight\s*:\s*(\d+)/g)) {
        expect(['400', '600'], `font-weight ${weight} in ${file}`).toContain(weight);
      }
    }
  });

  it('public/_headers に必須のセキュリティヘッダがあり、検索に載せるかの設定とそろっている', () => {
    const headers = fs.readFileSync(path.join(ROOT, 'public/_headers'), 'utf8');
    expect(headers).toContain('X-Content-Type-Options: nosniff');
    expect(headers).toContain('Referrer-Policy:');
    expect(headers).toContain('Permissions-Policy:');
    expect(headers).toContain("Content-Security-Policy: frame-ancestors 'none'");
    expect(headers).toContain('X-Frame-Options: DENY');
    const hasNoindexHeader = /^\s+X-Robots-Tag:\s*noindex/m.test(headers);
    expect(
      hasNoindexHeader,
      'SITE.indexable と public/_headers の X-Robots-Tag: noindex は一緒に切り替える',
    ).toBe(!SITE.indexable);
  });

  it('PR のプレビューは本番の設定に関係なく noindex で配信する', () => {
    const deploy = fs.readFileSync(path.join(ROOT, '.github/workflows/deploy.yml'), 'utf8');
    const preview = deploy.slice(
      deploy.indexOf('deploy-preview:'),
      deploy.indexOf('deploy-production:'),
    );
    expect(preview).toMatch(/X-Robots-Tag: noindex\\n' >> dist\/_headers/);
  });

  it('サイト内 URL は src/lib/routes.ts の外で直書きしない', () => {
    const routesFile = path.join(ROOT, 'src/lib/routes.ts');
    for (const file of walkFiles(path.join(ROOT, 'src'), ['.astro', '.ts'])) {
      if (file === routesFile) continue;
      const content = fs.readFileSync(file, 'utf8');
      expect(content, `Hardcoded site path in ${file}; use src/lib/routes.ts`).not.toMatch(
        /['"`]\/(?:schedule|registration|classes|exams|grades|places|howto|about)\//,
      );
    }
  });
});
