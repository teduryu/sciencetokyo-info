# ARCHITECTURE

## ページ（段階1）

トップと入口 4 つ。ページは情報の出どころではなく問いの種類で分ける。

| ページ             | URL          | 問い                                                         |
| :----------------- | :----------- | :----------------------------------------------------------- |
| トップ             | `/`          | 今日は？                                                     |
| 日程               | `/schedule/` | いつ？                                                       |
| 試験               | `/exams/`    | 私の試験はいつどこ？                                         |
| 場所               | `/places/`   | どこ？                                                       |
| 使い方             | `/howto/`    | どうやる？                                                   |
| このサイトについて | `/about/`    | 入口には並べず、ヘッダーの「非公式」バッジとフッターから開く |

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
- 場所のページの地図は、Isct-Data のキャンパスマップの建物の形と、`content/map-background/` の背景（OpenStreetMap から `scripts/fetch-map-background.ts` で取り出した道・線路・駅・緑地）を、ビルドで 1 枚の SVG にする（`src/components/CampusMap.astro`）。拡大は CSS の 3 段、建物の選択は `:target` で、どちらも JS なしで使える（ADR 0007）。
- `src/data/isct-data.ts` がビルド時に読み、使う部分の形を zod で確かめる。形が違えばビルドが止まる。
- `.github/workflows/sync-data.yml` が毎日 05:00 JST に動く。`pnpm verify` と E2E を通し、変更があれば main に直接コミットする。変更がなくても毎日作り直して本番へ配信する（ビルドした日で決まる表示を新しくするため）（GITHUB_TOKEN のプッシュでは `ci.yml` が動かないため、このワークフローから `deploy.yml` を呼ぶ）。

## JS（3 つだけ）

- **「今日」**（`src/scripts/today.ts`、トップだけ）：ビルド時に前日から 62 日分の「その日の状態」とこの先の予定（期限・休み・試験期間など）を JSON でページに入れ、端末の時計を東京の日付に直して今日の分と、今日以降の予定 3 件を選ぶ。JS が動かないときや範囲の外では、ビルドした日の表示のまま（毎日作り直すので、ふつうはずれない）。
- **検索**（`src/scripts/search.ts`、トップ・試験・場所のページ）：ビルドの最後に `pagefind --site dist` で索引を作る。検索欄に触れたときに `/pagefind/pagefind.js` を読み込み、見出しごとの結果を出す。抜粋は HTML として入れず、文字と `<mark>` に組み立て直す。Pagefind は WebAssembly を使うので、CSP の `script-src` に `'wasm-unsafe-eval'` を入れている。
- 試験の科目名の見出しには、日時と教室を「｜」の後ろに見えない形で入れている。Pagefind は見出しの文字を結果の題にするので、`search.ts` が区切りで分け、2 行目に切らずに出す（ADR 0004）。時限の時刻は `content/periods/periods.json`（公式の時間割表から手書き、出典と確認日つき）。
- **地図の拡大**（`src/scripts/map-zoom.ts`、場所のページだけ）：ホイール・ピンチで SVG の幅を 1〜8 倍に変え、指した点が動かないようにスクロールを合わせる。マウスはドラッグで動かす。計算は `src/lib/zoom.ts`。JS が動かないときは CSS の 3 段のボタンのまま（ADR 0008）。
- 索引に入るのは `searchPage` を渡したページの `<main>` だけ（日程・試験・場所・使い方・このサイトについて）。`data-pagefind-filter="page:…"` で、試験のページの検索は試験だけを、場所のページの検索は場所だけを返す。教室の別名は `data-pagefind-index-attrs` で索引にだけ入れ、画面には出さない。
