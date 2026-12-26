/** 授業のある日に、いまの時限と、次の始まりまでの時間を出す。 */
import { tokyoDate } from '../lib/dates';
import { liveState, tokyoTime } from '../lib/live';

const root = document.querySelector<HTMLElement>('[data-periods]');
const live = root?.querySelector<HTMLElement>('[data-live]');
if (root && live) {
  const items = [...root.querySelectorAll<HTMLElement>('[data-from]')];
  const slots = items.map((li) => ({ start: li.dataset.from ?? '', end: li.dataset.to ?? '' }));
  const days = new Set((root.dataset.days ?? '').split(','));
  const words = JSON.parse(root.dataset.words ?? '{}') as Record<'in' | 'before', string>;

  const tick = () => {
    const now = new Date();
    const state = days.has(tokyoDate(now)) ? liveState(slots, tokyoTime(now)) : undefined;
    for (const [i, li] of items.entries()) {
      if (state?.kind === 'in' && state.index === i) li.setAttribute('aria-current', 'time');
      else li.removeAttribute('aria-current');
    }
    live.hidden = !state || state.kind === 'done';
    if (!state || state.kind === 'done') return;
    const name = items[state.index]?.querySelector('span')?.textContent ?? '';
    live.textContent = words[state.kind].replace('{name}', name).replace('{n}', String(state.left));
  };
  tick();
  window.setInterval(tick, 20_000);
}
