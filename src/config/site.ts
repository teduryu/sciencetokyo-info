/** サイトの名義・URL・連絡先の単一ソース。ページやコンポーネントに直書きしない。 */
export const SITE = {
  url: process.env.SITE_URL ?? 'https://sciencetokyo-info.noyu.workers.dev',
  lang: 'ja',
  locale: 'ja_JP',
  /**
   * 検索に載せるか。段階1がそろうまで false にして、全ページに noindex を付ける。
   * true にするときは public/_headers の X-Robots-Tag も外す（tests/unit/architecture.test.ts で検査）。
   */
  indexable: false,
  /** 誤りの報告先。GitHub のない学生はメールで送れる。 */
  report: {
    email: 'sciencetokyoexam@gmail.com',
    repoIssues: 'https://github.com/teduryu/sciencetokyo-info/issues/new',
    dataIssues: 'https://github.com/isct-companion/Isct-Data/issues/new/choose',
  },
  links: {
    repo: 'https://github.com/teduryu/sciencetokyo-info',
    isctData: 'https://github.com/isct-companion/Isct-Data',
    officialStudents: 'https://students.isct.ac.jp/',
  },
} as const;
