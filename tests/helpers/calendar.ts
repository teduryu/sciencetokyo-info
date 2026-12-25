/** 2026 年度後期の校暦（テスト用。形は Isct-Data と同じ）。 */
export const calendar2026 = {
  quarters: {
    '3Q': { start: '2026-10-01', end: '2026-12-02' },
    '4Q': { start: '2026-12-03', end: '2027-02-08' },
  },
  teachingRanges: {
    '3Q': [{ start: '2026-10-01', end: '2026-11-24' }],
    '4Q': [
      { start: '2026-12-03', end: '2026-12-26' },
      { start: '2027-01-04', end: '2027-01-30' },
    ],
  },
  examRanges: {
    '3Q': [{ start: '2026-11-25', end: '2026-12-02' }],
    '4Q': [{ start: '2027-02-01', end: '2027-02-08' }],
  },
  days: [
    { date: '2027-01-01', type: 'holiday' as const, label: { ja: '元日（国民の祝日）' } },
    { date: '2027-01-11', type: 'holiday' as const, label: { ja: '成人の日（国民の祝日）' } },
    { date: '2027-01-14', type: 'replacement' as const, label: { ja: '月曜日の授業' } },
    { date: '2027-02-11', type: 'holiday' as const, label: { ja: '建国記念の日（国民の祝日）' } },
  ],
};
