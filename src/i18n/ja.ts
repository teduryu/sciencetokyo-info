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
  navLabel: 'サイトのページ',
  nav: {
    home: 'ホーム',
    schedule: '日程',
    exams: '試験',
    places: '場所',
    howto: '使い方',
  },
  entranceNotes: {
    schedule: '授業期間・試験期間・休みと振替・履修の期限',
    exams: '期末試験の日時と教室、試験期間中の授業',
    places: '教室番号から建物、キャンパスの地図、食堂と店',
    howto: '授業・履修申告・成績・証明書・届出の、使うシステムと窓口',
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
    description:
      '授業期間・期末試験・休みと振替授業・履修申告の期限・行事を、月ごとの 1 本の時系列にまとめています。',
    thisMonth: '今月',
    quartersHeading: (year: number) => `${year}年度のクォーター`,
    quartersTableLabel: (year: number) => `${year}年度のクォーターの表`,
    currentQuarter: '今期',
    quarterCol: 'クォーター',
    teachingCol: '授業期間',
    examCol: '期末試験・補講',
    monthJumpLabel: '月へ移動',
    calendarLabel: (month: string) => `${month}のカレンダー`,
    legendOff: '休み・祝日',
    earlierMonths: 'これより前の月',
    nextYear: (year: number) => `${year}年度の日程`,
    builtOn: (date: string) => `${date}更新`,
    sourcesHeading: '出典',
    checkedOn: (date: string) => `${date} 確認`,
    isctDataNote: '授業期間・試験期間・休み・振替・行事は Isct-Data のデータから作っています。',
    deadlineNote: '履修申告の期限は、公式の資料を読んで手で書いています（学士課程）。',
    noData: 'この年度の日程はまだありません。',
  },
  exams: {
    title: '試験',
    description:
      '東京科学大学（理工学系）の学士課程の期末試験の日時と教室を、科目名と科目コードで探せます。',
    slotNote:
      '時刻は公式の時間割の時限の時刻です。試験の正確な開始・終了時刻は授業の案内（LMS など）で確かめてください。',
    examsHeading: (q: string) => `${q} の期末試験`,
    classesHeading: (q: string) => `${q} の試験期間中の授業`,
    graduateHeading: (q: string) => `大学院の ${q} の期末試験`,
    notPublished: '時間割は、公式に出たら翌朝までにここに載ります。',
    classesNote: '試験期間中も授業をする科目です（英語の演習など）。',
    graduateNote: '大学院の授業を取る学部生向けです。',
    classKind: '授業',
    cancelled: '中止',
    noRoom: '教室は未定',
    /** 検索結果の題（科目名）と 2 行目（日時と教室）の区切り。search.ts と同じ文字。 */
    searchSeparator: '｜',
    searchContext: (context: string, day: string, slot: string, rooms: string) =>
      `${context}・${day} ${slot}・${rooms}`,
    count: (n: number) => `${n} 件`,
    sourcesHeading: '出典',
    sourceNote: 'この時間割は Isct-Data が公式の PDF から作ったデータです。',
    missingNote: '載っていない試験は、公式の時間割と授業の案内で確かめてください。',
    periodSource: (checkedOn: string) => `時限の時刻、${checkedOn} 確認`,
    olderHeading: 'これまでのクォーター',
  },
  places: {
    title: '場所',
    description:
      '東京科学大学の大岡山・すずかけ台・田町キャンパスの建物と教室、教室番号の読み方、学内の食堂と店をまとめています。',
    codeHeading: '教室番号の読み方',
    codeBody:
      '教室番号のハイフンの前は建物の記号です。たとえば W9-323 は西9号館（大岡山）の 323、M-278 は本館の 278 です。S1〜S8 は大岡山の南1〜8号館と、すずかけ台の S1〜S8 棟の両方にあるので、キャンパスに注意してください。',
    mapLabel: (campus: string) => `${campus}キャンパスの地図`,
    mapScrollLabel: (campus: string) =>
      `${campus}キャンパスの地図（枠の中をスクロールして動かせます）`,
    mapNote: '建物を押すと、その建物の教室が出ます。拡大したら枠の中をスクロールして動かせます。',
    mapNoteJs:
      '建物を押すと、その建物の教室が出ます。ホイールや 2 本指で拡大・縮小、ドラッグで動かせます。',
    zoomLegend: (campus: string) => `${campus}キャンパスの地図の大きさ`,
    zoomAll: '全体',
    zoomTimes: (n: number) => `${n}倍`,
    buildingsHeading: (campus: string) => `${campus}キャンパス`,
    panelHint: '地図か下の記号から建物を選んでください。',
    panelIndexLabel: (campus: string) => `${campus}キャンパスの教室のある建物`,
    backToIndex: '建物の一覧に戻る',
    usedRoomsHeading: '授業・試験で使う部屋',
    otherRooms: (n: number) => `その他の部屋（${n}）`,
    allRooms: (n: number) => `部屋（${n}）`,
    roomContext: (building: string, campus: string) => `${building}（${campus}キャンパス）`,
    noRooms: '教室表に載っている部屋はありません。',
    usedNote:
      '「授業・試験で使う部屋」は、Isct-Data の期末試験・試験期間中の授業のデータに出る部屋と、地図で講義室の印がある部屋です。漏れがあるので、見つからないときは「その他の部屋」も見てください。',
    campusNavLabel: 'キャンパスと施設',
    shopsHeading: '食堂・店',
    shopsNote: '営業時間と休業日は変わるので、公式の案内で確かめてください。',
    restaurants: 'レストラン',
    shops: 'ショップ',
    sourcesHeading: '出典',
    sourceNote:
      '建物と教室の一覧・建物の形は Isct-Data の教室表とキャンパスマップから、地図の道・線路・駅・緑地は OpenStreetMap から作っています。食堂・店は公式の案内を読んで書いています。',
  },
  howto: {
    title: '使い方',
    description:
      '東京科学大学（理工学系）で、授業を受ける・履修申告をする・成績を見る・証明書をもらう・届出をするときに使うシステムと窓口を、やりたいことごとにまとめています。',
    portalsHeading: 'まずはポータルから',
    tocLabel: 'やりたいこと',
    nextDeadline: '次の期限',
    allDeadlines: '日程のページですべての期限を見る',
    sourcesHeading: '出典',
    checkedOn: (date: string) => `${date} 確認`,
  },
  home: {
    todayHeading: '今日',
    upcomingHeading: 'この先の予定',
    /** 予定までの日数の言い方。{n} に日数が入る。トップのスクリプトにもこのまま渡す。 */
    untilWords: {
      left: 'あと {n} 日',
      todayEnd: '今日まで',
      todayStart: '今日から',
      todayOnly: '今日',
    },
    noUpcoming: '載せている予定はありません。',
    builtNote: (date: string) => `${date} に作った表示です。`,
    examSearchHeading: '試験を探す',
    entrancesHeading: '入口',
    shortcutsHeading: '公式の入口',
    shortcutsNote: 'Science Tokyo LMS は Science Tokyo ポータルから開きます。',
    shortcutsSource: (date: string) => `出典（${date} 確認）`,
  },
  search: {
    label: 'サイト内を検索',
    examLabel: '試験を科目名・科目コードで検索',
    placeholder: '例：追加申告、W9-323、教務Web',
    examPlaceholder: '例：線形代数、MTH.C211',
    placesLabel: '教室番号・建物の名前で検索',
    placesPlaceholder: '例：W9-323、本館、西8号館',
    button: '検索',
    loading: '検索しています…',
    empty: '見つかりませんでした。別の言い方でも試してください。',
    error: '検索を読み込めませんでした。',
    noScript: '検索には JavaScript が要ります。',
  },
  notFound: {
    title: 'ページが見つかりませんでした',
    body: 'お探しのページは移動または削除された可能性があります。',
    back: 'トップに戻る',
  },
} as const;

export type Messages = typeof ja;
