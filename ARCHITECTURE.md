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

- ナビ：PC 幅は左の列に全ページを並べる（`BaseLayout.astro`）。スマホ幅は画面の下のバーに、ホーム・日程・検索・場所・メニューを置き、残りの話題はメニューの一覧から選ぶ（`TabBar.astro`、ADR 0012）。バーに出すページは `src/lib/routes.ts` の `TAB_PAGES`。

## 構成

- Astro 6 の静的出力（`output: 'static'`）を Cloudflare Workers の静的配信（`wrangler.jsonc` の `assets`）で出す。住所は `sciencetokyo-info.noyu.workers.dev`。
- CSS は `@layer reset, tokens, base, prose, utilities;`（`src/styles/main.css`）。トークンはこのサイトのもの（ADR 0011）。話題の色は `data-topic` を付けた要素の中で `--topic` として使う。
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

## JS（ADR 0011）

中身はすべて HTML に書き出してあり、JS は絞る・めくる・動かすことだけを受け持つ。計算は `src/lib/` の純粋関数に置く。

| スクリプト（`src/scripts/`） | ページ   | 役目                                                                                                             |
| :--------------------------- | :------- | :--------------------------------------------------------------------------------------------------------------- |
| `ui.ts`                      | 全ページ | 飛び先の項目を開く、リンクのコピー、検索のキーの案内、触れたリンクの先読み                                       |
| `tab-bar.ts`                 | 全ページ | スマホの下のバー：押したらすぐ印を移す、もう一度押すと上へ戻る、メニューの開け閉め（`src/lib/sheet.ts`）         |
| `search.ts`                  | 全ページ | 検索の窓。開いたときに `search-index.json` を読み、端末の中で引く（`src/lib/search.ts`）。`innerHTML` は使わない |
| `today.ts`                   | 日程     | 「いま」と日付の札を東京の今日に合わせる。ビルド時に前日から 62 日分を JSON で入れておく                         |
| `planner.ts`                 | 日程     | 月をめくる、種類で絞る、日を押す、「今日」「今月」の印を合わせる（`src/lib/planner.ts`）                         |
| `periods.ts`                 | 授業     | 授業のある日に、いまの時限へ印を付ける（`src/lib/live.ts`）                                                      |
| `exams.ts`                   | 試験     | 日と文字で一覧を絞る（`src/lib/exams.ts`）                                                                       |
| `map-zoom.ts`                | 場所     | 地図の拡大・移動、選んだ建物へ寄せる（`src/lib/zoom.ts`）                                                        |

- 飛び先を開いて見せるのは `jump.ts`。「戻る」や読み直しで来たときは開くだけにして、位置はブラウザに任せる。日付で変わる表示は `new-day.ts` を通し、開いたままのページに日をまたいで戻ってきたときも合わせ直す。
- 検索の索引は `src/pages/search-index.json.ts` がビルドで作る 1 つの JSON。予定・やり方・試験の科目・教室・建物・店を 1 件ずつ入れる（`src/lib/search-index.ts`）。科目は、時間割が出ているいちばん新しいクォーターだけ。
- ページの切り替えの動きは CSS の View Transitions（`src/styles/base.css`）。リンクの先読みは Astro の prefetch（`astro.config.mjs`）。
