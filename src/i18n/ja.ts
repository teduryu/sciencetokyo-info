/**
 * 画面の文言（日本語）。英語を後から足せるよう、文言はここにまとめ、ページに直書きしない。
 * 英語を足すときは同じ形の en.ts を作り、src/i18n/index.ts で言語ごとに選ぶ。
 */
export const ja = {
  siteName: '東京科学大学 学生情報サイト',
  siteDescription:
    '東京科学大学の学部生向けに、授業日程・期末試験・場所・システムの使い方をまとめた非公式の案内サイトです。',
  unofficial: {
    badge: '非公式',
    note: '大学の公式サイトではありません。大事なことは必ず公式の元ページで確かめてください。',
    aboutLink: 'このサイトについて',
  },
  nav: {
    home: 'トップ',
    schedule: '日程',
    exams: '試験',
    places: '場所',
    howto: '使い方',
  },
  report: {
    heading: '誤りを見つけたら',
    data: '日程・試験・教室のデータの誤り',
    dataLink: 'Isct-Data の報告フォーム',
    text: '案内文の誤り',
    textLink: 'このサイトの issue',
    mailLead: 'GitHub がなければメールでも受け付けます',
  },
  schedule: {
    title: '日程',
    question: 'いつ？',
    description:
      '授業期間・期末試験・休みと振替授業・履修申告の期限・行事を、月ごとの 1 本の時系列にまとめています。',
    lead: '授業期間・期末試験・休みと振替授業・履修申告の期限・行事を、月ごとに並べています。',
    thisMonth: '今月',
    earlierMonths: 'これより前の月',
    nextYear: (year: number) => `${year}年度の日程`,
    builtOn: (date: string) => `${date} 時点の表示です。`,
    sourcesHeading: '出典',
    checkedOn: (date: string) => `${date} 確認`,
    isctDataNote: '授業期間・試験期間・休み・振替・行事は Isct-Data のデータから作っています。',
    deadlineNote: '履修申告の期限は、公式の資料を読んで手で書いています（学士課程）。',
    noData: 'この年度の日程はまだありません。',
  },
  notFound: {
    title: 'ページが見つかりませんでした',
    body: 'お探しのページは移動または削除された可能性があります。',
    back: 'トップに戻る',
  },
} as const;

export type Messages = typeof ja;
