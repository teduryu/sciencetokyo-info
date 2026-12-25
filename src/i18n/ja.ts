/**
 * 画面の文言（日本語）。英語を後から足せるよう、文言はここにまとめ、ページに直書きしない。
 * 英語を足すときは同じ形の en.ts を作り、src/i18n/index.ts で言語ごとに選ぶ。
 */
export const ja = {
  siteName: '東京科学大学 学生情報サイト',
  siteDescription:
    '東京科学大学の学部生向けに、日程・履修・授業・試験・成績・場所を学期の順にまとめた非公式の案内サイトです。登録もログインもいりません。',
  unofficial: {
    badge: '非公式',
    note: '大学の公式サイトではありません。大事なことは必ず公式の元ページで確かめてください。',
    aboutLink: 'このサイトについて',
  },
  navLabel: '話題',
  skipToMain: '本文へ',
  nav: {
    schedule: '日程',
    registration: '履修',
    classes: '授業',
    exams: '試験',
    grades: '成績',
    places: '場所',
  },
  /** 検索で話題のページそのものを出すときの 1 行。 */
  topicNotes: {
    schedule: '授業期間・試験期間・休みと振替・履修の期限・行事',
    registration: '履修申告・追加申告・申告取消、卒業に要る単位',
    classes: 'LMS・シラバス・時間割・時限の時刻',
    exams: '期末試験の日時と教室、受け方、追試験',
    grades: '成績・証明書・届出・奨学金・問い合わせ先',
    places: '教室番号から建物、キャンパスの地図、食堂と店',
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
    yearBarLabel: (year: number) => `${year}年度の 1 年の流れ`,
    changedHeading: '授業がいつもと変わる日',
    changedNote:
      'これからの分です。曜日の振替・祝日・授業休みを、授業と試験の期間だけ出しています。',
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
      '東京科学大学（理工学系）の学士課程の期末試験の日時と教室、受け方、追試験の申請をまとめています。',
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
    backToIndex: 'ほかの建物を選ぶ',
    usedRoomsHeading: '授業・試験で使う部屋',
    otherRooms: (n: number) => `その他の部屋（${n}）`,
    allRooms: (n: number) => `部屋（${n}）`,
    noRooms: '教室表に載っている部屋はありません。',
    usedNote:
      '「授業・試験で使う部屋」は、Isct-Data の期末試験・試験期間中の授業のデータに出る部屋と、地図で講義室の印がある部屋です。漏れがあるので、見つからないときは「その他の部屋」も見てください。',
    campusNavLabel: 'キャンパスを切り替える',
    shopsHeading: '食堂・店',
    shopsNote: '営業時間と休業日は変わるので、公式の案内で確かめてください。',
    restaurants: 'レストラン',
    shops: 'ショップ',
    sourcesHeading: '出典',
    sourceNote:
      '建物と教室の一覧・建物の形は Isct-Data の教室表とキャンパスマップから、地図の道・線路・駅・緑地は OpenStreetMap から作っています。食堂・店は公式の案内を読んで書いています。',
  },
  guide: {
    when: 'いつ',
    how: 'どうする',
    where: 'どこへ',
    source: '元の資料',
    checkedOn: (date: string) => `${date} 確認`,
    /** 締切のある項目に付ける札。 */
    openUntil: (day: string) => `${day}まで`,
    closed: 'Web は終了',
    closedOn: (label: string, day: string) => `${label}は${day}で終わりました。`,
    openLine: (label: string, day: string) => `${label}は${day}まで。`,
    office: (hours: string, until: string) => `窓口は平日 ${hours}（${until}まで）`,
    closure: (label: string, range: string) => `${label}は${range}に止まります。`,
  },
  registration: {
    title: '履修',
    description:
      '東京科学大学（理工学系）の学士課程の履修申告・追加申告・申告取消を、いつ・どうする・どこへの順にまとめています。',
    stepsHeading: (term: string) => `${term}の流れ`,
    allDates: '日程で全部の期限を見る',
  },
  classes: {
    title: '授業',
    description:
      '東京科学大学（理工学系）の時限の時刻、LMS・シラバス・授業時間割表の開き方をまとめています。',
    periodsHeading: '時限の時刻',
    periodCol: '時限',
    timeCol: '時刻',
    periodName: (a: number, b: number) => `${a}〜${b}限`,
    saturday: '土曜日も授業期間に入りますが、土曜の授業は一部の科目だけです。',
  },
  grades: {
    title: '成績',
    description:
      '東京科学大学（理工学系）で、成績を見る・証明書をもらう・届出や奨学金の手続きをするときの、システムと窓口をまとめています。',
  },
  howto: {
    title: '使い方',
    description: '「使い方」のページは、履修・授業・成績などの話題に分かれました。',
    moved: '「使い方」は、話題ごとのページに分かれました。',
  },
  home: {
    /** {q} にクォーター、{n} に日数。トップのスクリプトにもこのまま渡す。 */
    term: {
      inClass: 'いまは {q} の授業期間',
      inExam: 'いまは {q} の期末試験の期間',
      inBreak: 'いまは {q} の途中の休み',
      between: 'いまは学期の間',
      toExam: '試験まで あと {n} 日',
      toExamEnd: '終わりまで あと {n} 日',
      toClass: '{q} の始まりまで あと {n} 日',
      lastDay: '今日が最終日',
    },
    segments: { class: '授業', exam: '試験', break: '休み' },
    termBarLabel: (quarter: string, start: string, exam: string, end: string) =>
      `${quarter} は${start}に始まり、期末試験は${exam}から${end}まで`,
    topicsHeading: 'いまの答え',
    shortcutsHeading: '大学のシステムを開く',
    shortcutsNote: 'LMS は Science Tokyo ポータルから、教務Web は理工学系ポータルから開きます。',
    shortcutsSource: (date: string) => `出典（${date} 確認）`,
  },
  search: {
    label: 'サイト内を検索',
    /** 検索欄の例。開いている話題に合わせる。 */
    placeholders: {
      home: '教室・締切・手続きを探す',
      schedule: '予定を探す　例：冬休み、4Q 試験',
      registration: '履修を探す　例：追加申告',
      classes: '授業を探す　例：シラバス、休講',
      exams: '試験を探す　例：線形代数、MTH.C211',
      grades: '手続きを探す　例：成績証明書、奨学金',
      places: '教室を探す　例：W9-323、本館',
    },
    button: '検索',
    clear: '消す',
    resultsLabel: '検索の結果',
    groups: {
      date: '予定',
      guide: 'やり方・手続き',
      exam: '試験の科目',
      place: '場所',
      page: 'ページ',
      past: '終わった予定',
    },
    until: 'あと {n} 日',
    ongoing: '{day}まで',
    more: 'ほか {n} 件。言葉を足すと絞れます。',
    loading: '検索しています…',
    empty: '見つかりませんでした。短い言葉や、別の言い方でも試してください。',
    error: '検索を読み込めませんでした。',
    noScript: '検索には JavaScript が要ります。下の話題から探せます。',
  },
  notFound: {
    title: 'ページが見つかりませんでした',
    body: 'お探しのページは移動または削除された可能性があります。',
    back: 'トップに戻る',
  },
} as const;

export type Messages = typeof ja;
