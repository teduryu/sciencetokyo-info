# ARCHITECTURE

## ページ（段階1）

トップと入口 4 つ。ページは情報の出どころではなく問いの種類で分ける。

| ページ             | URL          | 問い                                           |
| :----------------- | :----------- | :--------------------------------------------- |
| トップ             | `/`          | 今日は？                                       |
| 日程               | `/schedule/` | いつ？                                         |
| 試験               | `/exams/`    | 私の試験はいつどこ？                           |
| 場所               | `/places/`   | どこ？                                         |
| 使い方             | `/howto/`    | どうやる？                                     |
| このサイトについて | `/about/`    | 入口には並べず、各ページの非公式の表示から開く |

## 構成

- Astro 6 の静的出力（`output: 'static'`）を Cloudflare Workers の静的配信（`wrangler.jsonc` の `assets`）で出す。住所は `sciencetokyo-info.noyu.workers.dev`。
- CSS は `@layer reset, tokens, base, prose, utilities;`（`src/styles/main.css`）。トークンは teduryu-web と同じで、「非公式」の表示の色（`--notice-*`）だけを足している。
- CSP は Astro の組み込み CSP（`astro.config.mjs`）。`frame-ancestors` は `public/_headers` で送る。

## 配信

- PR：`ci.yml` の検査（`pnpm verify`・E2E・axe）が通ると、`deploy.yml` が Workers のプレビュー版を上げ、PR に URL を書く。鍵（`CLOUDFLARE_API_TOKEN`・`CLOUDFLARE_ACCOUNT_ID`）が未登録なら、警告を出してプレビューを飛ばす。
- main：同じ検査の後に `wrangler deploy` で本番へ。鍵がなければ失敗する。
