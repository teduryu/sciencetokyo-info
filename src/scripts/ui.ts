/** どのページでも使う小さな操作：検索のキーの案内、リンクのコピー、飛び先の項目を開くこと。 */

const mac = /Mac|iPhone|iPad/.test(navigator.platform);
for (const key of document.querySelectorAll('[data-search-key]')) {
  key.textContent = mac ? '⌘ K' : 'Ctrl K';
}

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
function revealHash() {
  const id = decodeURIComponent(location.hash.slice(1));
  const target = id ? document.getElementById(id) : null;
  if (!target) return;
  let opened = false;
  for (let d = target.closest('details'); d; d = d.parentElement?.closest('details') ?? null) {
    if (!d.open) {
      d.open = true;
      opened = true;
    }
  }
  if (opened) target.scrollIntoView();
}
window.addEventListener('hashchange', revealHash);
revealHash();
