# ARCHITECTURE

## ページ（段階1）

ホームと 6 つの話題。話題は学期の進む順に並べる（ADR 0009）。

| ページ             | URL              | 中身                                                         |
| :----------------- | :--------------- | :----------------------------------------------------------- |
| ホーム             | `/`              | 検索と、各ページへの入口。中身は持たない（ADR 0010）         |
| 日程               | `/schedule/`     | いまの学期、これからの日付の札、クォーターの表、月ごとの予定 |
| 履修               | `/registration/` | 履修申告・追加・取消の流れとやり方                           |
| 授業               | `/classes/`      | 時限の時刻、LMS、シラバス                                    |
| 試験               | `/exams/`        | 期末試験の日時と教室、受け方、追試験                         |
| 成績               | `/grades/`       | 成績、証明書、届出、問い合わせ先                             |
| 場所               | `/places/`       | 教室・建物と地図、食堂と店                                   |
| このサイトについて | `/about/`        | ナビには並べず、ヘッダーの「非公式」バッジとフッターから開く |
| 使い方             | `/howto/`        | 前のリンクを、移った先へつなぐだけ（noindex）                |

- 日付の札は `src/lib/cards.ts`（日程のページの日ごとの分は `src/lib/upcoming.ts`）が校暦・期限・試験のデータから作る。ホームの入口は `src/lib/entrances.ts`。案内は `content/guide/guide.json` を `src/components/Guide.astro` が同じ形（いつ・どうする・どこへ・元の資料）で出す。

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

- **今日**（`src/scripts/today.ts`、日程のページだけ）：ビルド時に前日から 62 日分の「その日の状態」と日付の札（変わる日の分だけ）を JSON でページに入れ、端末の時計を東京の日付に直して今日の分を選ぶ。JS が動かないときや範囲の外では、ビルドした日の表示のまま（毎日作り直すので、ふつうはずれない）。
- **検索**（`src/scripts/search.ts`、全ページ）：索引は `src/pages/search-index.json.ts` がビルドで作る 1 つの JSON。予定・やり方・試験の科目・教室・建物・店を 1 件ずつ入れる（`src/lib/search-index.ts`）。検索欄に触れたときに読み込み、端末の中で引く（`src/lib/search.ts`）。結果は文字と要素だけで組み立て、`innerHTML` は使わない。科目は、時間割が出ているいちばん新しいクォーターだけ。
- **地図の拡大**（`src/scripts/map-zoom.ts`、場所のページだけ）：ホイール・ピンチで SVG の幅を 1〜8 倍に変え、指した点が動かないようにスクロールを合わせる。マウスはドラッグで動かす。計算は `src/lib/zoom.ts`。JS が動かないときは CSS の 3 段のボタンのまま（ADR 0008）。
