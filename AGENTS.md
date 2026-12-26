# AGENTS.md — sciencetokyo-info

東京科学大学の理工学系の学部生向けの**非公式**の案内サイト「東京科学大学 学生情報サイト」。公式の情報を学期の順の 6 つの話題に並べ直し、必ず公式の元ページへつなぐ。日々の学習管理は既存のアプリに任せ、「誰が見ても同じ答えになること」だけを載せる（ADR 0009）。構成と見た目は [teduryu-web](https://github.com/teduryu/teduryu-web) を写している。本ファイルはコードから推測できない制約とポインタだけを書く。

## 1. 最優先の決まり

1. **非公式であることを隠さない**：どのページにもヘッダーのサイト名横に「非公式」バッジ（`/about/` へのリンク。ADR 0003）を置き、フッター（`ReportFooter`）に控えめな注意文と「このサイトについて」へのリンクを出す（誤りの報告先は `/about/` に集約）。`<title>` にも「非公式」を入れる（`tests/postbuild` で検査）。
2. **載せないもの**：TitechApp 運営由来のデータ（授業レビュー・教室地図・titechapp-web が写したシラバス）、過去問の中身、公式にないうわさ、個人データ。ユーザー登録・アクセス解析・広告は置かない。
3. **JS は 3 つだけ**：全ページのサイト内検索（`src/scripts/search.ts`、ADR 0009）、日程のページの「いま」と日付の札を東京時刻で切り替えるスクリプト、場所のページの地図をホイール・ピンチで拡大するスクリプト（ADR 0008）。JS が動かなくても、作った日の表示で読めること。地図の 3 段の拡大・移動・建物とキャンパスの選択は JS なしでも CSS で使えること（ADR 0007・0009）。
4. **色・文字・ダークモード**：teduryu-web と同じ（ナビ・ページの幅・非公式の表示だけは情報サイト向けに分けた。ADR 0002・0003）。色は `src/styles/tokens.css` の OKLCH トークンだけを使い、直書きしない。ダークは `prefers-color-scheme: dark` でトークンの値を入れ替えるだけ。システムフォントのみ。
5. **文言の置き場所**：画面の文言は `src/i18n/ja.ts` に置く（英語を後で足すため）。サイト内 URL は `src/lib/routes.ts`、名義・URL・報告先は `src/config/site.ts` だけに書く。
6. **正確さ**：手書きの項目には出典の URL と確認日を必須にする。日付・期限は本文に手で書かず、データから作る。案内は `content/guide/guide.json` に「いつ・どうする・どこへ・元の資料」の形で書く（ADR 0009）。文を並べず、日付は札、手順は番号、持ち物は名前の札にする。ホームは各ページへの入口だけを置き、答えの中身は書かない（ADR 0010）。
7. **検索**：本番は 2026-12-21 から検索に載せている（`SITE.indexable: true`）。PR のプレビューは `deploy.yml` が配信の前に `X-Robots-Tag: noindex` を足すので載らない。`indexable` を `false` に戻すときは `public/_headers` に `X-Robots-Tag: noindex` を足す。

## 2. データ

- `data/isct-data/` は [Isct-Data](https://github.com/isct-companion/Isct-Data) の写し。手で直さない（誤りは Isct-Data の issue へ）。この写しはサイトのライセンスの対象外。
- `content/map-background/` は OpenStreetMap（ODbL）から取り出した地図の背景。手で直さず、ブランチで「Fetch map background」ワークフローを動かして取り直す（main には直接入れない。ADR 0007）。
- データの取り込みだけは、検査に通れば定期処理が main に直接入れて自動で公開してよい。コード・文章の変更は必ず PR にして、Ryota さんのマージを待つ。

## 3. ツールと標準コマンド

Node.js 24 と `pnpm`（`npm` / `yarn` は使わない）。Lint / Format は Biome。

| 目的                    | コマンド                             |
| :---------------------- | :----------------------------------- |
| Lint / 自動修正         | `pnpm lint` / `pnpm format`          |
| 型検査                  | `pnpm typecheck`                     |
| ユニットテスト          | `pnpm test:unit`                     |
| ビルド / ビルド後の検査 | `pnpm build` / `pnpm test:postbuild` |
| **PR 前の一括検査**     | **`pnpm verify`**                    |
| E2E / a11y（CI で実行） | `pnpm test:e2e`                      |

## 4. 開発の進め方

1. 1 タスク ＝ 1 ブランチ ＝ 1 PR（`feat/*`, `fix/*`, `chore/*`, `data/*`）。
2. 禁止：コード・文章の `main` への直接プッシュ、`git push --force`、AI による自己マージ、手動の `wrangler deploy`、Lefthook のバイパス。本番の配信は `ci.yml` の成功後にだけ走る。
3. `public/_headers`, `wrangler.jsonc`, `src/config/site.ts`, `.github/workflows/*` を変えたら、PR 本文に理由と影響範囲を書く。
4. `src/lib/` は純粋関数のみとし、`tests/unit/` にテストを書く。

## 5. 参照先

| 目的             | 参照先            |
| :--------------- | :---------------- |
| 全体の作り       | `ARCHITECTURE.md` |
| 決めたことの背景 | `docs/adr/`       |
