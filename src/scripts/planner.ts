/**
 * 日程のページのカレンダー：月をめくる・種類で絞る・日を押してその日の予定を見る（ADR 0011）。
 * JS が動かないときは、すべての月が並ぶ。
 */
import { tokyoDate } from '../lib/dates';
import { matches, type PlannerFilter, stepMonth } from '../lib/planner';

const root = document.querySelector<HTMLElement>('[data-planner]');
const bar = root?.querySelector<HTMLElement>('[data-planner-bar]');
if (root && bar) {
  const cards = [...root.querySelectorAll<HTMLElement>('.month-card')];
  const keys = cards.map((c) => c.dataset.month ?? '');
  const today = tokyoDate(new Date());
  const thisMonth = root.dataset.current ?? '';
  const pager = bar.querySelector<HTMLElement>('[data-pager]');
  const name = bar.querySelector<HTMLElement>('[data-month-name]');
  const toNow = bar.querySelector<HTMLButtonElement>('[data-to-now]');
  const steps = [...bar.querySelectorAll<HTMLButtonElement>('[data-step]')];
  const filters = [...bar.querySelectorAll<HTMLButtonElement>('[data-filter-by]')];
  const noMatch = root.querySelector<HTMLElement>('[data-no-match]');
  let shown = cards.find((c) => c.dataset.shown !== undefined)?.dataset.month ?? keys[0] ?? '';

  const unpick = () => {
    for (const el of root.querySelectorAll('.picked, .picking, .on')) {
      el.classList.remove('picked', 'picking', 'on');
    }
  };

  const show = (key: string | undefined) => {
    if (!key || !keys.includes(key)) return;
    unpick();
    if (key !== shown) root.dataset.dir = key > shown ? '1' : '-1';
    shown = key;
    for (const c of cards) c.toggleAttribute('data-shown', c.dataset.month === key);
    if (name) name.textContent = cards[keys.indexOf(key)]?.dataset.label ?? '';
    for (const b of steps) {
      b.disabled = !stepMonth(keys, shown, Number(b.dataset.step) as 1 | -1);
    }
    if (toNow) toNow.hidden = key === thisMonth || !keys.includes(thisMonth);
  };

  const filterBy = (filter: PlannerFilter) => {
    unpick();
    delete root.dataset.dir;
    if (filter === 'all') delete root.dataset.filter;
    else root.dataset.filter = filter;
    for (const b of filters) b.setAttribute('aria-pressed', String(b.dataset.filterBy === filter));
    if (pager) pager.hidden = filter !== 'all';
    let total = 0;
    for (const card of cards) {
      let count = 0;
      for (const li of card.querySelectorAll<HTMLElement>('[data-item]')) {
        const item = { kind: li.dataset.item ?? '', end: li.dataset.end ?? '' };
        li.hidden = !matches(item, filter, today);
        if (!li.hidden) count++;
      }
      card.hidden = filter !== 'all' && count === 0;
      total += count;
    }
    if (noMatch) noMatch.hidden = total > 0;
  };

  for (const b of steps) {
    b.addEventListener('click', () =>
      show(stepMonth(keys, shown, Number(b.dataset.step) as 1 | -1)),
    );
  }
  toNow?.addEventListener('click', () => show(thisMonth));
  for (const b of filters) {
    b.addEventListener('click', () => filterBy((b.dataset.filterBy ?? 'all') as PlannerFilter));
  }

  for (const card of cards) {
    const body = card.querySelector<HTMLElement>('.month-body');
    const calendar = card.querySelector<HTMLElement>('.cal-col');
    const items = [...card.querySelectorAll<HTMLElement>('[data-item]')];
    if (!body || !calendar) continue;
    const on = (date: string) =>
      items.filter((li) => (li.dataset.start ?? '') <= date && date <= (li.dataset.end ?? ''));

    for (const cell of calendar.querySelectorAll<HTMLElement>('td[data-date]')) {
      const list = on(cell.dataset.date ?? '');
      if (list.length === 0) continue;
      cell.classList.add('pickable');
      cell.addEventListener('click', (e) => {
        e.preventDefault();
        const again = cell.classList.contains('picked');
        unpick();
        if (again) return;
        cell.classList.add('picked');
        body.classList.add('picking');
        for (const li of list) li.classList.add('on');
        list.at(-1)?.scrollIntoView({ block: 'nearest' });
      });
    }

    // スマホでは、カレンダーを左右に払ってもめくれる
    let from: Touch | undefined;
    calendar.addEventListener('touchstart', (e) => {
      from = e.touches.length === 1 ? e.touches[0] : undefined;
    });
    calendar.addEventListener('touchend', (e) => {
      const to = e.changedTouches[0];
      if (!from || !to) return;
      const dx = to.clientX - from.clientX;
      const dy = to.clientY - from.clientY;
      from = undefined;
      if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      show(stepMonth(keys, shown, dx < 0 ? 1 : -1));
    });
  }

  /** 日付の札や検索の結果から飛んできたら、その予定のある月を開く。 */
  const follow = () => {
    const id = decodeURIComponent(location.hash.slice(1));
    const target = id ? document.getElementById(id) : null;
    const card = target?.closest<HTMLElement>('.month-card');
    if (!target || !card) return;
    if (root.dataset.filter) filterBy('all');
    show(card.dataset.month);
    (target.matches('h2') ? root : target).scrollIntoView();
  };
  window.addEventListener('hashchange', follow);

  bar.hidden = false;
  root.dataset.ready = '';
  show(shown);
  delete root.dataset.dir;
  follow();
}
