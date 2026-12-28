/** 飛び先に合わせ直す描画の回数（60Hz でおよそ 0.2 秒）。 */
const SETTLE_FRAMES = 12;
let latest = 0;

/**
 * 飛び先まで一度に移る。飛び先が閉じた <details> の中にあれば開く。
 * 開いた中身の高さはあとの描画で決まることがあり、ブラウザ自身の # への移動とも重なるので、落ち着くまでの
 * 数回の描画の間、動きを止めたまま合わせ直す（base.css の .instant）。続けて呼ばれたら、最後の飛び先に合わせる。
 */
export function jumpTo(target: Element) {
  const root = document.documentElement;
  const mine = ++latest;
  let left = SETTLE_FRAMES;
  root.classList.add('instant');
  openAround(target);
  const align = () => {
    if (mine !== latest) return;
    target.scrollIntoView();
    if (left-- > 0) requestAnimationFrame(align);
    else root.classList.remove('instant');
  };
  align();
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
