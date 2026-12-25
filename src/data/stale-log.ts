/** 手書きの項目（案内・食堂と店・履修の期限・時限）で確認日が古い出典を、ビルドのログで知らせる。 */
import { academicYearOf } from '../lib/dates';
import { staleSources } from '../lib/stale';
import { loadDeadlines } from './deadlines';
import { loadGuide } from './guide';
import { loadPeriods } from './periods';
import { loadShops } from './shops';

export function warnStaleSources(today: string): void {
  const handWritten = [
    ...loadGuide().sources,
    ...loadShops().sources,
    ...(loadDeadlines(academicYearOf(today)).file?.sources ?? []),
    { id: 'periods', ...loadPeriods().source },
  ];
  for (const s of staleSources(handWritten, today)) {
    console.warn(
      `[出典] 「${s.title}」の確認日 ${s.checkedOn} が古くなっています。見直してください。`,
    );
  }
}
