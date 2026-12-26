import { defineConfig } from 'astro/config';
import { SITE } from './src/config/site';

export default defineConfig({
  site: SITE.url,
  output: 'static',
  // 内部 URL は末尾スラッシュありに統一する（Workers の auto-trailing-slash と canonical に合わせる）。
  trailingSlash: 'always',
  // リンクに触れた・指したところで先に読んでおき、押したらすぐ開くようにする（ADR 0011）。
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  security: {
    csp: {
      directives: [
        "default-src 'self'",
        "img-src 'self' data:",
        "object-src 'none'",
        "base-uri 'self'",
      ],
    },
  },
});
