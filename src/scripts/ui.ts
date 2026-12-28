/** どのページでも使う小さな操作：検索のキーの案内、先読み、リンクのコピー、飛び先の項目を開くこと。 */
import { prefetch } from 'astro:prefetch';
import { arriveAt, hashTarget, jumpTo } from './jump';

const mac = /Mac|iPhone|iPad/.test(navigator.platform);
for (const key of document.querySelectorAll('[data-search-key]')) {
  key.setAttribute('data-search-key', mac ? '⌘ K' : 'Ctrl K');
}

// 飛び先に着いてから、ページの中の移動をなめらかにする（base.css の .smooth）
window.addEventListener('load', () =>
  requestAnimationFrame(() => document.documentElement.classList.add('smooth')),
);

// 指が触れたところで次のページを読み始める（Astro の先読みは、絵や字の上に触れると働かない）
document.addEventListener(
  'touchstart',
  (e) => {
    const link = e.target instanceof Element ? e.target.closest('a') : null;
    if (!(link instanceof HTMLAnchorElement) || link.origin !== location.origin) return;
    if (link.pathname !== location.pathname) prefetch(link.href);
  },
  { passive: true },
);

const toast = document.querySelector<HTMLElement>('[data-toast]');
let timer: number | undefined;
function notify(text: string) {
  if (!toast) return;
  toast.textContent = text;
  // 中身を入れてから出す（空のときは display: none なので、1 回描いてから動かす）
  requestAnimationFrame(() => toast.classList.add('shown'));
  window.clearTimeout(timer);
  timer = window.setTimeout(() => toast.classList.remove('shown'), 2000);
}

for (const button of document.querySelectorAll<HTMLButtonElement>('[data-copy-link]')) {
  button.hidden = false;
  button.addEventListener('click', async () => {
    const url = new URL(`#${button.dataset.copyLink}`, location.href).toString();
    try {
      await navigator.clipboard.writeText(url);
      notify(button.dataset.done ?? '');
    } catch {
      // コピーが許されていないときは、住所の欄にその項目のリンクを出しておく
      location.hash = button.dataset.copyLink ?? '';
    }
  });
}

/**
 * 検索の結果やほかのページから飛んだ先が閉じた <details> の中にあるときは、開いて見せる。
 * 項目の見出し（summary の中）に飛んだときも、その項目を開く。
 */
function reveal(go: (target: Element) => void) {
  const target = hashTarget();
  if (target?.closest('details')) go(target);
}
window.addEventListener('hashchange', () => reveal(jumpTo));
reveal(arriveAt);

// いま開いているのと同じ項目へのリンクをもう一度押しても hashchange は来ないので、自分で知らせる
// （項目を閉じたあとや、カレンダーをほかの月へめくったあとに、押しても何も起きなくなるのを防ぐ）
document.addEventListener('click', (e) => {
  const link = e.target instanceof Element ? e.target.closest('a') : null;
  if (!(link instanceof HTMLAnchorElement) || e.defaultPrevented || e.button !== 0) return;
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  if (!link.hash || link.href !== location.href) return;
  e.preventDefault();
  hashTarget()?.scrollIntoView();
  window.dispatchEvent(new HashChangeEvent('hashchange'));
});
