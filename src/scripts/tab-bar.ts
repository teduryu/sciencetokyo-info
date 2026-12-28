/** スマホ幅の下のバー：押したらすぐ印を移す・いまのページをもう一度押すと上へ戻る・メニューの開け閉め（ADR 0012）。 */
import { closesSheet } from '../lib/sheet';

const bar = document.querySelector<HTMLElement>('[data-tab-bar]');
const menu = document.querySelector<HTMLDialogElement>('[data-menu]');
const sheet = menu?.querySelector<HTMLElement>('[data-menu-sheet]');

/** 新しいタブで開く押し方。 */
const elsewhere = (e: MouseEvent) => e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0;

if (bar && menu && sheet) {
  const opener = bar.querySelector<HTMLElement>('[data-open-menu]');

  const goingTo = (tab: Element | null | undefined) => {
    bar.classList.toggle('moving', Boolean(tab));
    for (const el of bar.querySelectorAll('.going')) el.classList.remove('going');
    tab?.classList.add('going');
  };

  const close = () => {
    if (menu.open) menu.close();
  };

  bar.addEventListener('click', (e) => {
    const link = e.target instanceof Element ? e.target.closest('a') : null;
    if (!link || elsewhere(e)) return;
    if (link.getAttribute('aria-current') !== 'page') {
      goingTo(link);
      return;
    }
    // いまのページなら読み直さず、いちばん上へ戻る
    e.preventDefault();
    window.scrollTo({ top: 0 });
  });

  opener?.addEventListener('click', () => {
    sheet.style.removeProperty('--drag');
    menu.showModal();
  });
  menu.querySelector('[data-close-menu]')?.addEventListener('click', close);
  menu.addEventListener('click', (e) => {
    if (!(e.target instanceof Element)) return;
    // 一覧の外（暗い所）を押したら閉じる
    if (!sheet.contains(e.target)) {
      close();
      return;
    }
    const link = e.target.closest('a');
    if (!link || elsewhere(e)) return;
    if (link.getAttribute('aria-current') === 'page') {
      e.preventDefault();
      close();
      window.scrollTo({ top: 0 });
      return;
    }
    const href = link.getAttribute('href');
    goingTo([...bar.querySelectorAll('a')].find((a) => a.getAttribute('href') === href) ?? opener);
    close();
  });

  // 一覧を下へ払って閉じる
  let from: { y: number; at: number } | undefined;
  sheet.addEventListener(
    'touchstart',
    (e) => {
      const t = e.touches.length === 1 ? e.touches[0] : undefined;
      from = t ? { y: t.clientY, at: e.timeStamp } : undefined;
    },
    { passive: true },
  );
  sheet.addEventListener(
    'touchmove',
    (e) => {
      const t = e.touches[0];
      if (!from || !t) return;
      sheet.classList.add('dragging');
      sheet.style.setProperty('--drag', `${Math.max(0, t.clientY - from.y)}px`);
    },
    { passive: true },
  );
  const release = (e: TouchEvent) => {
    const t = e.changedTouches[0];
    sheet.classList.remove('dragging');
    if (!from || !t) {
      // 途中で 2 本目の指が触れたときも、下がったまま止まらないように戻す
      sheet.style.removeProperty('--drag');
      return;
    }
    const moved = t.clientY - from.y;
    const ms = e.timeStamp - from.at;
    from = undefined;
    if (e.type === 'touchend' && closesSheet(moved, ms, sheet.offsetHeight)) close();
    else sheet.style.removeProperty('--drag');
  };
  sheet.addEventListener('touchend', release);
  sheet.addEventListener('touchcancel', release);

  // PC 幅に広げたら、バーと一緒に消えるので閉じる
  window.matchMedia('(min-width: 56rem)').addEventListener('change', close);
  // 「戻る」で前のページがそのまま出たときに、移る途中の印を残さない
  window.addEventListener('pageshow', () => goingTo(undefined));
}
