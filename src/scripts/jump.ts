/**
 * 飛び先まで一度に移る。飛び先が閉じた <details> の中にあれば開く。
 * 開く動きやなめらかなスクロールの途中では、着く場所がずれるので、その間だけ動きを止める（base.css の .instant）。
 */
export function jumpTo(target: Element) {
  const root = document.documentElement;
  root.classList.add('instant');
  openAround(target);
  target.scrollIntoView();
  // 開いた中身の高さは、次の描画で決まることがある。決まってから、もう一度合わせる
  requestAnimationFrame(() => {
    target.scrollIntoView();
    root.classList.remove('instant');
  });
}

/** target を中に持つ <details> をすべて開く。 */
function openAround(target: Element) {
  for (let d = target.closest('details'); d; d = d.parentElement?.closest('details') ?? null) {
    d.open = true;
  }
}

/**
 * ページを開いたときの飛び先を見せる。「戻る」や読み直しで来たときは、前に見ていた位置をブラウザが
 * 戻すので、開くだけにして位置は動かさない。
 */
export function arriveAt(target: Element) {
  const [entry] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
  if (!entry || entry.type === 'navigate') jumpTo(target);
  else openAround(target);
}

/** いまの # の指す要素。 */
export function hashTarget(): HTMLElement | null {
  const id = decodeURIComponent(location.hash.slice(1));
  return id ? document.getElementById(id) : null;
}
