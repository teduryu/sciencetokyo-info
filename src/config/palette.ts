/**
 * CSS 変数を読めない描画先のための色。CSS からは src/styles/tokens.css のカスタムプロパティを使う。
 */
export const PALETTE = {
  /** ブラウザの枠の色（<meta name="theme-color">）。面（--bg-canvas）を 16 進にしたもの。 */
  themeColor: {
    light: '#fcfcfd',
    dark: '#101214',
  },
} as const;
