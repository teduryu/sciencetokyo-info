/**
 * 場所のページの地図を、ホイール・ピンチで拡大・縮小し、マウスのドラッグで動かせるようにする（ADR 0008）。
 * JS が動かないときは、今までどおり「全体・2倍・4倍」のボタン（CSS）と枠の中のスクロールで使える。
 */
import { clampZoom, distance, presetFor, scrollAfterZoom, wheelFactor } from '../lib/zoom';

/** Safari のジェスチャー（トラックパッドのピンチ）。lib.dom にないので自分で書く。 */
interface GestureLike extends UIEvent {
  scale: number;
  clientX: number;
  clientY: number;
}

const DRAG_START = 4;

for (const figure of document.querySelectorAll<HTMLElement>('.campus-map')) {
  const scroller = figure.querySelector<HTMLElement>('.scroller');
  const svg = scroller?.querySelector<SVGSVGElement>('svg');
  if (!scroller || !svg) continue;
  const radios = [...figure.querySelectorAll<HTMLInputElement>('.zoom-input')];
  const levelOf = (input: HTMLInputElement) => Number(input.dataset.level ?? '1');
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
    const preset = presetFor(to);
    for (const r of radios) r.checked = preset !== undefined && levelOf(r) === preset;
  };
  const center = () => [scroller.clientWidth / 2, scroller.clientHeight / 2] as const;
  const inBox = (clientX: number, clientY: number) => {
    const box = scroller.getBoundingClientRect();
    return [clientX - box.left, clientY - box.top] as const;
  };

  // ボタン：今見ている真ん中を中心に切り替える。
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
      // 端まで縮めたあとは、ページのスクロールに任せる。
      if (next === scale && !e.ctrlKey) return;
      e.preventDefault();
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
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    drag = {
      x: e.clientX,
      y: e.clientY,
      left: scroller.scrollLeft,
      top: scroller.scrollTop,
      moved: false,
    };
  });
  window.addEventListener('pointermove', (e) => {
    if (!drag) return;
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
    drag = undefined;
    figure.classList.remove('dragging');
  });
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
