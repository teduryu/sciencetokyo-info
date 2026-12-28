/**
 * サイト内検索の窓。開いたときに初めて索引（1 つの JSON）を読み込み、端末の中だけで引く。
 * 結果は文字と要素だけで組み立てる（innerHTML は使わない）。
 */
import { academicYearOf, daysBetween, formatDay, formatRange, tokyoDate } from '../lib/dates';
import {
  type EntryKind,
  type GroupKey,
  highlight,
  inScope,
  type Scope,
  type SearchEntry,
  search,
} from '../lib/search';

interface Words {
  groups: Record<GroupKey, string>;
  until: string;
  ongoing: string;
  more: string;
  loading: string;
  empty: string;
  error: string;
}

/** 開いている話題で先に出す種類。 */
const FAVOR: Record<string, EntryKind[]> = {
  schedule: ['date'],
  registration: ['guide'],
  classes: ['guide'],
  exams: ['exam'],
  grades: ['guide'],
  places: ['room', 'building', 'shop'],
};

/** 結果に添える絵（話題の絵を使う）。 */
const ICON_OF: Partial<Record<EntryKind, string>> = {
  date: 'schedule',
  guide: 'registration',
  exam: 'exams',
  room: 'places',
  building: 'places',
  shop: 'places',
};

function el(tag: string, className: string, text = ''): HTMLElement {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

/** 予定までの日数。始まっていれば終わりの日。 */
function untilText(entry: SearchEntry, today: string, words: Words): string {
  if (!entry.d || entry.d[1] < today) return '';
  const [start, end] = entry.d;
  if (start <= today) return words.ongoing.replace('{day}', formatDay(end));
  return words.until.replace('{n}', String(daysBetween(today, start)));
}

/** 予定の日付。今年度でないものには年を付ける。 */
function when(entry: SearchEntry, today: string): string {
  if (!entry.d) return '';
  const [start, end] = entry.d;
  if (academicYearOf(start) === academicYearOf(today)) return formatRange(start, end);
  return start === end ? formatDay(start, true) : `${formatDay(start, true)}〜${formatDay(end)}`;
}

const dialog = document.querySelector<HTMLDialogElement>('[data-search-dialog]');
const form = dialog?.querySelector<HTMLFormElement>('form[data-search]');
const input = form?.querySelector<HTMLInputElement>('input[type="search"]');
const status = dialog?.querySelector<HTMLElement>('[data-search-status]');
const results = dialog?.querySelector<HTMLElement>('[data-search-results]');
const quick = dialog?.querySelector<HTMLElement>('[data-search-quick]');

if (dialog && form && input && status && results && quick) {
  const words = JSON.parse(form.dataset.words ?? '{}') as Words;
  const favor = FAVOR[form.dataset.topic ?? ''] ?? [];
  const scopes = [...dialog.querySelectorAll<HTMLButtonElement>('[data-scope]')];
  let scope: Scope = 'all';
  const canHover = window.matchMedia('(hover: hover)');

  let loading: Promise<SearchEntry[]> | undefined;
  const load = () => {
    loading ??= fetch(form.dataset.index ?? '').then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.json() as Promise<SearchEntry[]>;
    });
    // 失敗したら、次の入力でもう一度読みに行く
    loading.catch(() => {
      loading = undefined;
    });
    return loading;
  };

  const link = (entry: SearchEntry, className: string) => {
    const a = document.createElement('a');
    a.href = entry.u;
    a.className = className;
    // ページそのものの結果は、そのページの絵にする
    const page = entry.u.split('/')[1] ?? '';
    const topic = ICON_OF[entry.k] ?? page;
    a.dataset.topic = topic;
    const icon = dialog.querySelector<HTMLTemplateElement>(`template[data-icon="${topic}"]`);
    if (icon) {
      const mark = el('span', 'topic-mark');
      mark.append(icon.content.cloneNode(true));
      a.append(mark);
    }
    return a;
  };

  /** 答え：予定なら日付、教室なら番号、やり方なら 1 行の答えを大きく出す。 */
  const answerNode = (entry: SearchEntry, today: string) => {
    const isDate = entry.k === 'date';
    const isGuide = entry.k === 'guide';
    const a = link(entry, isGuide ? 'search-answer search-guide-answer' : 'search-answer');
    a.append(
      el('span', 'search-label', isDate || isGuide ? entry.t : (entry.s ?? '')),
      el('strong', '', isDate ? when(entry, today) : isGuide ? (entry.s ?? '') : entry.t),
    );
    const rest = isDate
      ? [untilText(entry, today, words), entry.s].filter(Boolean).join('。')
      : (entry.n ?? '');
    if (rest) a.append(el('span', 'search-sub', rest));
    return a;
  };

  const hitNode = (entry: SearchEntry, today: string, text: string) => {
    const li = document.createElement('li');
    const a = link(entry, 'search-hit');
    const title = el('span', 'search-title');
    for (const part of highlight(entry.t, text)) {
      title.append(part.hit ? el('mark', '', part.text) : part.text);
    }
    a.append(title);
    const sub =
      entry.k === 'date' ? [when(entry, today), untilText(entry, today, words)] : [entry.s];
    const line = sub.filter(Boolean).join('　');
    if (line) a.append(el('span', 'search-sub', line));
    li.append(a);
    return li;
  };

  const run = async () => {
    const text = input.value;
    const empty = !text.trim();
    quick.hidden = !empty;
    if (empty) {
      status.textContent = '';
      results.replaceChildren();
      return;
    }
    if (!results.hasChildNodes()) status.textContent = words.loading;
    const picked = scope;
    try {
      const all = await load();
      if (text !== input.value || picked !== scope) return; // 読み込みの間に打ち直された
      const today = tokyoDate(new Date());
      const entries = picked === 'all' ? all : all.filter((e) => inScope(e, picked));
      const { answer, groups } = search(entries, text, today, favor);
      results.replaceChildren();
      if (answer) results.append(answerNode(answer, today));
      for (const g of groups) {
        const section = el('section', `search-group search-${g.key}`);
        const list = document.createElement('ul');
        list.append(...g.hits.map((h) => hitNode(h, today, text)));
        section.append(el('h2', '', words.groups[g.key]), list);
        if (g.more > 0) {
          section.append(el('p', 'search-more', words.more.replace('{n}', String(g.more))));
        }
        results.append(section);
      }
      results.parentElement?.scrollTo({ top: 0 });
      status.textContent = answer || groups.length > 0 ? '' : words.empty;
    } catch {
      results.replaceChildren();
      status.textContent = words.error;
    }
  };

  const pickScope = (next: Scope) => {
    scope = next;
    for (const b of scopes) b.setAttribute('aria-pressed', String(b.dataset.scope === next));
    void run();
  };

  const open = (next: Scope = 'all') => {
    if (!dialog.open) dialog.showModal();
    pickScope(next);
    input.focus();
    input.select();
    void load().catch(() => undefined);
  };

  for (const b of document.querySelectorAll<HTMLElement>('[data-open-search]')) {
    b.addEventListener('click', () => open((b.dataset.openSearch || 'all') as Scope));
    // 押す前に触れた・指したところで読み始め、開いたらすぐ引けるようにする
    b.addEventListener('pointerenter', () => void load().catch(() => undefined), { once: true });
  }
  dialog.querySelector('[data-close-search]')?.addEventListener('click', () => dialog.close());
  // 窓の外（背景）を押したら閉じる。欄の字をなぞって窓の外で離しただけのときは閉じない
  let pressed: EventTarget | null = null;
  dialog.addEventListener('pointerdown', (e) => {
    pressed = e.target;
  });
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog && pressed === dialog) dialog.close();
  });

  document.addEventListener('keydown', (e) => {
    const typing =
      e.target instanceof HTMLElement &&
      e.target.matches('input, textarea, select, [contenteditable]');
    const combo = (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k';
    if (!combo && (e.key !== '/' || typing || e.metaKey || e.ctrlKey || e.altKey)) return;
    e.preventDefault();
    if (combo && dialog.open) dialog.close();
    else open();
  });

  // 上下の矢印で結果を選び、文字を打ち始めたら欄に戻る
  dialog.addEventListener('keydown', (e) => {
    if (e.isComposing) return;
    const step = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
    if (step !== 0) {
      const links = [...dialog.querySelectorAll<HTMLElement>('.body a')].filter(
        (a) => a.offsetParent !== null,
      );
      const at = links.indexOf(document.activeElement as HTMLElement);
      const next = at + step;
      e.preventDefault();
      if (next < 0) input.focus();
      else links[Math.min(next, links.length - 1)]?.focus();
      return;
    }
    const onLink = document.activeElement?.closest('.body a');
    if (onLink && e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) input.focus();
  });

  for (const b of scopes) {
    b.addEventListener('click', () => {
      pickScope((b.dataset.scope ?? 'all') as Scope);
      // スマホでは、種類を選ぶたびにキーボードが出て結果が隠れないようにする
      if (canHover.matches) input.focus();
    });
  }
  // 結果を指で送り始めたら、キーボードをしまって結果を広く見せる
  results.parentElement?.addEventListener('touchmove', () => input.blur(), { passive: true });
  input.addEventListener('input', () => void run());
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    results.querySelector<HTMLAnchorElement>('a')?.click();
  });
  // 結果を開いたら閉じる。同じページの中へ飛ぶときに、窓が残らないようにする。
  dialog.addEventListener('click', (e) => {
    const inLink = e.target instanceof Element && e.target.closest('a');
    if (inLink && !e.metaKey && !e.ctrlKey && !e.shiftKey) dialog.close();
  });
}
