## 概要

<!-- 何を変更したか（1〜3 行） -->

## 検証結果

- [ ] `pnpm verify`（lint / typecheck / unit / build / postbuild）通過

## 設計・中身のチェック

- [ ] どのページにも「非公式」の表示と報告先がある
- [ ] JS は Pagefind の検索・トップの「今日」の切り替え・場所の地図の拡大だけ。追跡・外部フォントなし
- [ ] 手書きの項目に出典の URL と確認日がある。TitechApp 由来のデータ（授業レビュー・教室地図）を載せていない
- [ ] 保護ファイル（`public/_headers`, `wrangler.jsonc`, `src/config/site.ts`, `.github/workflows/*`）の変更：なし / あり（理由を下記に記載）
