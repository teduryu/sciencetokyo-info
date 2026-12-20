import { defineConfig } from 'astro/config';
import { SITE } from './src/config/site';

export default defineConfig({
  site: SITE.url,
  output: 'static',
  // 内部 URL は末尾スラッシュありに統一する（Workers の auto-trailing-slash と canonical に合わせる）。
  trailingSlash: 'always',
  security: {
    csp: {
      directives: [
        "default-src 'self'",
        "img-src 'self' data:",
        "object-src 'none'",
        "base-uri 'self'",
      ],
      // Pagefind の検索は WebAssembly を使う（JS は検索と「今日」の切り替えだけ。ADR 0001）。
      scriptDirective: {
        resources: ["'self'", "'wasm-unsafe-eval'"],
      },
    },
  },
});
