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

## Isct-Data の取り込み

- `pnpm sync:data`（`scripts/sync-isct-data.ts`）が Isct-Data の `index.json` を `index.sha256` で、使う各ファイルを `index.json` の `hash`（JSON は正規化した形、gzip はバイト）で確かめ、すべて通ったときだけ `data/isct-data/` を入れ替える。1 つでも失敗したら何も書かない。
- 写すのは校暦・重要日程・期末試験・試験期間中の授業・個別の授業日程（全年度）と、教室表（版 1）・キャンパスマップ（版 3）。授業カタログ・学系・科目は段階1では写さない。地図と教室表は版を決めて読み、新しい版が出ても勝手に切り替えない（`src/lib/isct-hash.ts`）。
- `src/data/isct-data.ts` がビルド時に読み、使う部分の形を zod で確かめる。形が違えばビルドが止まる。
- `.github/workflows/sync-data.yml` が毎日 05:00 JST に動く。`pnpm verify` と E2E を通し、変更があれば main に直接コミットする。変更がなくても毎日作り直して本番へ配信する（ビルドした日で決まる表示を新しくするため）（GITHUB_TOKEN のプッシュでは `ci.yml` が動かないため、このワークフローから `deploy.yml` を呼ぶ）。
