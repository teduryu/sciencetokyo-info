/**
 * 場所のページの地図を、ホイール・ピンチで拡大・縮小し、マウスのドラッグで動かせるようにする（ADR 0008）。
 * JS が動かないときは、今までどおり「全体・2倍・4倍」のボタン（CSS）と枠の中のスクロールで使える。
 */
import { clampZoom, distance, easeOut, presetFor, scrollAfterZoom, wheelFactor } from '../lib/zoom';

/** Safari のジェスチャー（トラックパッドのピンチ）。lib.dom にないので自分で書く。 */
interface GestureLike extends UIEvent {
  scale: number;
  clientX: number;
  clientY: number;
}

const DRAG_START = 4;
const GLIDE_MS = 280;
/** スマホ幅で最初に出す倍率。 */
const PHONE_START = 2;
const wide = window.matchMedia('(min-width: 56rem)');

/**
 * ホイールを 1 回の続いた動きと見る間（ミリ秒）。ページを送っている途中で地図が矢印の下に来ても拡大せず、
 * 地図を縮めている途中で端まで来てもページを送らない。
 */
const WHEEL_RUN_MS = 250;
let pageWheelAt = Number.NEGATIVE_INFINITY;
let mapWheelAt = Number.NEGATIVE_INFINITY;
window.addEventListener(
  'wheel',
  (e) => {
    const onMap = e.target instanceof Element && e.target.closest('.campus-map .scroller');
    if (!onMap) pageWheelAt = e.timeStamp;
  },
  { passive: true, capture: true },
);

for (const figure of document.querySelectorAll<HTMLElement>('.campus-map')) {
  const scroller = figure.querySelector<HTMLElement>('.scroller');
  const svg = scroller?.querySelector<SVGSVGElement>('svg');
  if (!scroller || !svg) continue;
  const radios = [...figure.querySelectorAll<HTMLInputElement>('.zoom-input')];
  const levelOf = (input: HTMLInputElement) => Number(input.dataset.level ?? '1');
  const buttons = figure.querySelector<HTMLElement>('[data-map-controls]');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const checked = radios.find((r) => r.checked);
  let scale = checked ? levelOf(checked) : 1;

  figure.classList.add('zoomable');
  for (const el of figure.querySelectorAll<HTMLElement>('[data-note-nojs]')) el.hidden = true;
  for (const el of figure.querySelectorAll<HTMLElement>('[data-note-js]')) el.hidden = false;

  /** 枠の中の点 (x, y) を動かさずに、倍率を next にする。 */
  const zoomTo = (next: number, x: number, y: number) => {
    const to = clampZoom(next);
    if (to === scale) return;
    const left = scrollAfterZoom(scroller.scrollLeft, x, scale, to);
    const top = scrollAfterZoom(scroller.scrollTop, y, scale, to);
    svg.style.width = `${to * 100}%`;
    scroller.scrollLeft = left;
    scroller.scrollTop = top;
    scale = to;
    figure.classList.toggle('zoomed', to > 1);
    const preset = presetFor(to);
    for (const r of radios) r.checked = preset !== undefined && levelOf(r) === preset;
  };
  let frame = 0;
  /** ボタンで向かっている倍率。続けて押したら、途中の倍率ではなくここから数える。 */
  let goal: number | undefined;
  const stopGlide = () => {
    cancelAnimationFrame(frame);
    goal = undefined;
  };
  /** なめらかに倍率を変える。途中でホイールやピンチが来たら、そこで止めて譲る。 */
  const glideTo = (next: number, x: number, y: number) => {
    stopGlide();
    const from = scale;
    const to = clampZoom(next);
    if (calm.matches) return zoomTo(to, x, y);
    goal = to;
    const start = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / GLIDE_MS);
      zoomTo(from * (to / from) ** easeOut(p), x, y);
      if (p < 1) frame = requestAnimationFrame(step);
      else goal = undefined;
    };
    frame = requestAnimationFrame(step);
  };
  const center = () => [scroller.clientWidth / 2, scroller.clientHeight / 2] as const;
  const inBox = (clientX: number, clientY: number) => {
    const box = scroller.getBoundingClientRect();
    return [clientX - box.left, clientY - box.top] as const;
  };

  // 地図の上のボタン：今見ている真ん中を中心に、なめらかに拡大・縮小する。
  if (buttons) {
    buttons.hidden = false;
    for (const b of buttons.querySelectorAll<HTMLButtonElement>('[data-zoom]')) {
      b.addEventListener('click', () => {
        const kind = b.dataset.zoom;
        const now = goal ?? scale;
        glideTo(kind === 'in' ? now * 1.7 : kind === 'out' ? now / 1.7 : 1, ...center());
      });
    }
  }

  // 建物を選んだら、その建物が枠の真ん中に来るように地図を寄せる。
  const showBuilding = () => {
    const id = location.hash.slice(1);
    const panel = id ? document.getElementById(id)?.closest('.building-panel') : null;
    if (!panel || !figure.parentElement?.contains(panel)) return;
    const shape = svg.querySelector(`a[href$="#${CSS.escape(panel.id)}"]`);
    if (!shape) return;
    const box = shape.getBoundingClientRect();
    const view = scroller.getBoundingClientRect();
    scroller.scrollBy({
      left: box.left + box.width / 2 - (view.left + view.width / 2),
      top: box.top + box.height / 2 - (view.top + view.height / 2),
      behavior: calm.matches ? 'auto' : 'smooth',
    });
  };
  window.addEventListener('hashchange', showBuilding);

  // スマホ幅で全体を出すと建物の記号が読めないので、はじめは建物の集まる所を 2 倍で出す（ADR 0012）。
  const start = () => {
    if (!wide.matches && scale === 1) {
      zoomTo(PHONE_START, 0, 0);
      const view = scroller.getBoundingClientRect();
      const boxes = [...svg.querySelectorAll('.building')].map((b) => b.getBoundingClientRect());
      const middle = (at: (box: DOMRect) => number) =>
        boxes.reduce((sum, box) => sum + at(box), 0) / Math.max(1, boxes.length);
      scroller.scrollLeft += middle((b) => b.left + b.width / 2) - view.left - view.width / 2;
      scroller.scrollTop += middle((b) => b.top + b.height / 2) - view.top - view.height / 2;
    }
    showBuilding();
  };
  if (scroller.clientWidth > 0) start();
  else {
    // ほかのキャンパスの地図は隠れていて大きさが決まらないので、出てきたときに合わせる
    const shown = new ResizeObserver(() => {
      if (scroller.clientWidth === 0) return;
      shown.disconnect();
      start();
    });
    shown.observe(scroller);
  }

  // 3 段の切り替え（ボタンを出さないとき用）。
  for (const r of radios) {
    r.addEventListener('change', () => {
      if (r.checked) zoomTo(levelOf(r), ...center());
    });
  }

  // ホイール（Chrome などのトラックパッドのピンチは ctrlKey つきのホイールで来る）。
  scroller.addEventListener(
    'wheel',
    (e) => {
      if (e.deltaY === 0) return;
      const next = clampZoom(scale * wheelFactor(e.deltaY, e.deltaMode));
      // 端まで縮めたあとにあらためて回したときは、ページのスクロールに任せる。
      const paging = e.timeStamp - pageWheelAt < WHEEL_RUN_MS;
      const zooming = e.timeStamp - mapWheelAt < WHEEL_RUN_MS;
      if (!e.ctrlKey && (paging || (next === scale && !zooming))) {
        pageWheelAt = e.timeStamp;
        return;
      }
      e.preventDefault();
      mapWheelAt = e.timeStamp;
      stopGlide();
      zoomTo(next, ...inBox(e.clientX, e.clientY));
    },
    { passive: false },
  );

  // 2 本指のピンチ。1 本指はふつうのスクロールのまま。
  let pinch: { dist: number; scale: number; x: number; y: number } | undefined;
  const touchPoints = (e: TouchEvent) => {
    const [a, b] = [e.touches[0], e.touches[1]];
    if (!a || !b) return undefined;
    const pa = { x: a.clientX, y: a.clientY };
    const pb = { x: b.clientX, y: b.clientY };
    const [x, y] = inBox((pa.x + pb.x) / 2, (pa.y + pb.y) / 2);
    return { dist: distance(pa, pb), x, y };
  };
  scroller.addEventListener(
    'touchstart',
    (e) => {
      const p = touchPoints(e);
      if (p) stopGlide();
      pinch = p ? { ...p, scale } : undefined;
    },
    { passive: true },
  );
  scroller.addEventListener(
    'touchmove',
    (e) => {
      const p = touchPoints(e);
      if (!pinch || !p || pinch.dist === 0) return;
      e.preventDefault();
      zoomTo(pinch.scale * (p.dist / pinch.dist), p.x, p.y);
      // 2 本の指の真ん中が動いた分だけ地図も動かす。
      scroller.scrollLeft -= p.x - pinch.x;
      scroller.scrollTop -= p.y - pinch.y;
      pinch.x = p.x;
      pinch.y = p.y;
    },
    { passive: false },
  );
  const endPinch = (e: TouchEvent) => {
    if (e.touches.length < 2) pinch = undefined;
  };
  scroller.addEventListener('touchend', endPinch);
  scroller.addEventListener('touchcancel', endPinch);

  // Safari：ページごとの拡大を止め、Mac のトラックパッドのピンチで地図を拡大する。
  let gestureScale = scale;
  scroller.addEventListener('gesturestart', (e) => {
    e.preventDefault();
    gestureScale = scale;
  });
  scroller.addEventListener('gesturechange', (e) => {
    e.preventDefault();
    if (pinch) return; // iPhone・iPad はタッチの方で扱う
    const g = e as GestureLike;
    zoomTo(gestureScale * g.scale, ...inBox(g.clientX, g.clientY));
  });

  // マウスのドラッグで動かす。動かしたあとのクリックでは建物を選ばない。
  let drag: { x: number; y: number; left: number; top: number; moved: boolean } | undefined;
  let suppressClick = false;
  scroller.addEventListener('pointerdown', (e) => {
    suppressClick = false;
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    drag = {
      x: e.clientX,
      y: e.clientY,
      left: scroller.scrollLeft,
      top: scroller.scrollTop,
      moved: false,
    };
  });
  const endDrag = () => {
    drag = undefined;
    figure.classList.remove('dragging');
  };
  window.addEventListener('pointermove', (e) => {
    if (!drag) return;
    // 画面の外でボタンを離していたら、戻ってきた矢印に地図がついてこないようにする
    if (e.buttons === 0) {
      endDrag();
      return;
    }
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < DRAG_START) return;
    drag.moved = true;
    figure.classList.add('dragging');
    scroller.scrollLeft = drag.left - dx;
    scroller.scrollTop = drag.top - dy;
  });
  window.addEventListener('pointerup', () => {
    if (drag?.moved) suppressClick = true;
    endDrag();
  });
  window.addEventListener('pointercancel', endDrag);
  scroller.addEventListener(
    'click',
    (e) => {
      if (!suppressClick) return;
      suppressClick = false;
      e.preventDefault();
      e.stopPropagation();
    },
    true,
  );
  scroller.addEventListener('dragstart', (e) => e.preventDefault());
}

/** 飛び先だけを変え、ページの位置は動かさない。 */
function stayAndGo(hash: string) {
  const top = window.scrollY;
  location.hash = hash;
  window.scrollTo({ top, behavior: 'instant' });
}

// キャンパスの札を押したときは、札の並びが画面の外へ出ないように、ページの位置を動かさない。
for (const link of document.querySelectorAll<HTMLAnchorElement>('[data-campus-tab]')) {
  link.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    stayAndGo(link.hash.slice(1));
  });
}

// 「食堂・店」は下へ送るだけ。飛び先を変えると、見ていたキャンパスの地図が最初のものに戻ってしまう。
for (const link of document.querySelectorAll<HTMLAnchorElement>('[data-scroll-only]')) {
  link.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    document.getElementById(link.hash.slice(1))?.scrollIntoView();
  });
}

// PC 幅で地図か一覧から建物を選んだときも、ページの位置を動かさない（欄は地図の横に出る）。
for (const layout of document.querySelectorAll<HTMLElement>('[data-campus-layout]')) {
  layout.addEventListener('click', (e) => {
    const link = e.target instanceof Element ? e.target.closest('a[href*="#"]') : null;
    const hash = link?.getAttribute('href')?.split('#')[1];
    if (!hash || !wide.matches || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    stayAndGo(hash);
  });
}
