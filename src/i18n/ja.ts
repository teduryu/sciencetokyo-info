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
  navLabel: 'ページ',
  skipToMain: '本文へ',
  nav: {
    home: 'ホーム',
    schedule: '日程',
    registration: '履修',
    classes: '授業',
    exams: '試験',
    grades: '成績',
    places: '場所',
  },
  /** スマホの下のバーから開く、ページの一覧。 */
  menu: { label: 'メニュー', heading: 'ページを選ぶ', close: 'メニューを閉じる' },
  /** 検索で話題のページそのものを出すときの 1 行。 */
  topicNotes: {
    schedule: '授業期間・試験期間・休みと振替・履修の期限・行事',
    registration: '履修申告・追加申告・申告取消、卒業に要る単位',
    classes: 'LMS・シラバス・時間割・時限の時刻',
    exams: '期末試験の日時と教室、受け方、追試験',
    grades: '成績・証明書・届出・奨学金・問い合わせ先',
    places: '教室番号から建物、キャンパスの地図、食堂と店',
  },
  /** 日付の札（lib/cards.ts）。{n} に日数。scripts/today.ts にもこのまま渡す。 */
  cards: {
    tags: {
      deadline: '締切',
      exam: '試験',
      off: '休み',
      swap: '振替',
      start: '開始',
      done: '終了',
    },
    left: 'あと {n} 日',
    today: '今日',
    tomorrow: '明日',
    untilToday: '今日まで',
    untilTomorrow: '明日まで',
    ongoing: 'いま',
  },
  cardNames: {
    noClass: '授業なし',
    exam: '期末試験',
    examPublished: '期末試験（時間割あり）',
    start: '授業開始',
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
    upcomingHeading: 'これからの予定',
    /** {q} に次のクォーター。scripts/today.ts にもこのまま渡す。 */
    term: {
      inClass: '授業期間',
      inExam: '期末試験の期間',
      inBreak: '授業のない期間',
      between: '学期の間',
      toExam: '試験まで',
      toExamEnd: '終わりまで',
      toClass: '{q} まで',
      lastDay: '今日が最終日',
    },
    days: '日',
    today: '今日',
    segments: { class: '授業', exam: '試験', break: '休み' },
    termBarLabel: (quarter: string, start: string, exam: string, end: string) =>
      `${quarter} は${start}に始まり、期末試験は${exam}から${end}まで`,
    quartersHeading: (year: number) => `${year}年度のクォーター`,
    quartersTableLabel: (year: number) => `${year}年度のクォーターの表`,
    currentQuarter: '今期',
    quarterCol: '学期',
    teachingCol: '授業期間',
    examCol: '期末試験・補講',
    calendarLabel: (month: string) => `${month}のカレンダー`,
    legendOff: '休み・祝日',
    /** カレンダーの上の並び。 */
    plannerHeading: 'カレンダー',
    prevMonth: '前の月',
    nextMonth: '次の月',
    toThisMonth: '今月へ',
    filterLabel: '予定の種類で絞る',
    filters: { all: 'すべて', deadline: '履修', exam: '試験', off: '休み・振替', event: '行事' },
    noMatch: 'この種類の、これからの予定はありません。',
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
    notPublished: '時間割はまだ出ていません。公式に出たら、翌朝までにここに載ります。',
    classesNote: '試験期間中も授業をする科目です（英語の演習など）。',
    graduateNote: '大学院の授業を取る学部生向けです。',
    classKind: '授業',
    cancelled: '中止',
    noRoom: '教室は未定',
    filterLabel: 'この一覧を絞る',
    filterPlaceholder: '科目名・コード・教室で絞る',
    dayLabel: '日で絞る',
    allDays: 'すべての日',
    /** {n} に件数。絞っている間だけ出す。 */
    found: '{n} 件',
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
    findRoom: '教室番号で探す',
    zoomIn: '拡大',
    zoomOut: '縮小',
    zoomReset: '全体を見る',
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
    /** 締切が過ぎた項目に付ける札。 */
    closed: 'Web は終了',
    left: (n: number) => (n === 0 ? '今日まで' : `あと ${n} 日`),
    until: 'まで',
    notes: '注意',
    closedOn: (label: string, day: string) => `${label}は${day}で終わりました。`,
    openLine: (label: string, day: string) => `${label}は${day}まで。`,
    office: (hours: string, until: string) => `窓口は平日 ${hours}（${until}まで）`,
    copy: 'この項目のリンクをコピー',
    copied: 'リンクをコピーしました',
    closure: (label: string, range: string) => `${label}は${range}に止まります。`,
  },
  registration: {
    title: '履修',
    description:
      '東京科学大学（理工学系）の学士課程の履修申告・追加申告・申告取消を、いつ・どうする・どこへの順にまとめています。',
    statusHeading: 'いまできること',
    allDates: '日程ですべての期限を見る',
  },
  classes: {
    title: '授業',
    description:
      '東京科学大学（理工学系）の時限の時刻、LMS・シラバス・授業時間割表の開き方をまとめています。',
    periodsHeading: '時限の時刻',
    periodName: (a: number, b: number) => `${a}–${b}限`,
    periodTo: 'から',
    /** 授業のある日に、いまの時限の下に出す。 */
    live: { in: 'いま {name}。終わりまで {n} 分', before: '次は {name}。始まりまで {n} 分' },
    saturday: '土曜の授業は、一部の科目だけです。',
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
    heading: '何を探していますか？',
    /** 各ページの入口（lib/entrances.ts と同じ形）。 */
    entrances: {
      schedule: {
        upcoming: '次の締切・休み',
        quarters: '授業と試験の期間',
        months: 'カレンダー',
      },
      registration: {
        register: '履修申告',
        add: '科目を追加',
        cancel: '科目を取消',
        requirements: '卒業に要る単位',
      },
      classes: {
        periods: '時限の時刻',
        lms: '課題・休講',
        syllabus: 'シラバス',
        timetable: '時間割',
      },
      exams: { dates: '日時と教室', rules: '持ち物・受け方', makeup: '追試験' },
      grades: {
        view: '成績を見る',
        certificates: '証明書',
        tuition: '奨学金・免除',
        notifications: '住所変更・休学',
        contact: '問い合わせ先',
      },
      places: {
        ookayama: '大岡山',
        suzukakedai: 'すずかけ台',
        tamachi: '田町',
        shops: '食堂・店',
        codes: '教室番号の読み方',
      },
    },
    systemsHeading: '大学のシステムを開く',
  },
  search: {
    label: 'サイト内を検索',
    /** スマホの下のバーに出す短い名前。 */
    short: '検索',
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
    close: '検索を閉じる',
    keys: '↑ ↓ で選ぶ　Enter で開く　Esc で閉じる',
    /** 結果をしぼる種類。 */
    scopeLabel: '探すものの種類',
    scopes: { all: 'すべて', date: '予定', guide: 'やり方', exam: '試験', place: '場所' },
    quickHeading: 'よく探すもの',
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
    noScript: '検索と絞り込みには JavaScript が要ります。どのページも、読むだけなら使えます。',
  },
  notFound: {
    title: 'ページが見つかりませんでした',
    body: 'お探しのページは移動または削除された可能性があります。',
    back: 'トップに戻る',
  },
} as const;

export type Messages = typeof ja;
