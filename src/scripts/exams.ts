/** 試験の一覧を、日と、科目名・コード・教室の文字でその場で絞る（ADR 0011）。 */
import { examMatches } from '../lib/exams';

for (const root of document.querySelectorAll<HTMLElement>('[data-exam-table]')) {
  const tools = root.querySelector<HTMLElement>('[data-exam-tools]');
  const query = root.querySelector<HTMLInputElement>('[data-exam-query]');
  const found = root.querySelector<HTMLElement>('[data-exam-found]');
  if (!tools || !query || !found) continue;
  const buttons = [...tools.querySelectorAll<HTMLButtonElement>('[data-day]')];
  const days = [...root.querySelectorAll<HTMLDetailsElement>('.day-card')];
  /** 絞る前に開いていた日。絞り込みをやめたら、その形に戻す。 */
  const opened = new Set(days.filter((d) => d.open));
  let day = '';

  const apply = () => {
    const text = query.value.trim();
    const narrowed = day !== '' || text !== '';
    let total = 0;
    for (const card of days) {
      const inDay = day === '' || card.dataset.date === day;
      let count = 0;
      for (const group of card.querySelectorAll<HTMLElement>('[data-slot-group]')) {
        let rows = 0;
        for (const row of group.querySelectorAll<HTMLElement>('[data-text]')) {
          row.hidden = !inDay || !examMatches(row.dataset.text ?? '', text);
          if (!row.hidden) rows++;
        }
        group.hidden = rows === 0;
        count += rows;
      }
      card.hidden = count === 0;
      card.open = narrowed ? count > 0 : opened.has(card);
      total += count;
    }
    found.textContent = narrowed ? (found.dataset.words ?? '').replace('{n}', String(total)) : '';
  };

  const pick = (next: string) => {
    day = next;
    for (const b of buttons) b.setAttribute('aria-pressed', String((b.dataset.day ?? '') === next));
    apply();
  };

  for (const b of buttons) b.addEventListener('click', () => pick(b.dataset.day ?? ''));
  query.addEventListener('input', apply);

  // 検索の結果からこの一覧の科目へ飛んできたら、隠れないように絞り込みを外す
  window.addEventListener('hashchange', () => {
    const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (!target || !root.contains(target)) return;
    query.value = '';
    pick('');
    target.closest('details')?.setAttribute('open', '');
    target.scrollIntoView();
  });
  tools.hidden = false;
}
