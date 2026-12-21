/** サイトの名義・URL・連絡先の単一ソース。ページやコンポーネントに直書きしない。 */
export const SITE = {
  url: process.env.SITE_URL ?? 'https://sciencetokyo-info.noyu.workers.dev',
  lang: 'ja',
  locale: 'ja_JP',
  /**
   * 検索に載せるか。段階1がそろった 2026-12-21 に true にした（ADR 0001）。
   * false に戻すときは public/_headers に X-Robots-Tag: noindex を足す（tests/unit/architecture.test.ts で検査）。
   * PR のプレビューは deploy.yml が配信の前に noindex を足すので、ここに関係なく検索に載らない。
   */
  indexable: true,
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
