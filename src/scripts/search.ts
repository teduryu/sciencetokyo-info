/**
 * サイト内検索。検索欄に触れたときに初めて索引（1 つの JSON）を読み込み、端末の中だけで引く。
 * 結果は文字と要素だけで組み立てる（innerHTML は使わない）。
 */
import {
  academicYearOf,
  daysBetween,
  formatDay,
  formatRange,
  tokyoDate,
} from '../lib/dates';
import { type EntryKind, type GroupKey, type SearchEntry, search } from '../lib/search';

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

function el(tag: string, className: string, text = ''): HTMLElement {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function link(entry: SearchEntry, className: string): HTMLAnchorElement {
  const a = document.createElement('a');
  a.href = entry.u;
  a.className = className;
  return a;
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

/** 答え：予定なら日付、教室なら番号、やり方なら 1 行の答えを大きく出す。 */
function answerNode(entry: SearchEntry, today: string, words: Words): HTMLElement {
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
}

function hitNode(entry: SearchEntry, today: string, words: Words): HTMLElement {
  const li = document.createElement('li');
  const a = link(entry, 'search-hit');
  a.append(el('span', 'search-title', entry.t));
  const sub = entry.k === 'date' ? [when(entry, today), untilText(entry, today, words)] : [entry.s];
  a.append(el('span', 'search-sub', sub.filter(Boolean).join('　')));
  li.append(a);
  return li;
}

const form = document.querySelector<HTMLFormElement>('form[data-search]');
const input = form?.querySelector<HTMLInputElement>('input[type="search"]');
const panel = document.querySelector<HTMLElement>('[data-search-panel]');
const status = panel?.querySelector<HTMLElement>('[data-search-status]');
const results = panel?.querySelector<HTMLElement>('[data-search-results]');

if (form && input && panel && status && results) {
  const words = JSON.parse(form.dataset.words ?? '{}') as Words;
  const favor = FAVOR[form.dataset.topic ?? ''] ?? [];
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

  const close = () => {
    panel.hidden = true;
    status.textContent = '';
    results.replaceChildren();
  };

  const run = async () => {
    const text = input.value;
    if (!text.trim()) return close();
    panel.hidden = false;
    if (!results.hasChildNodes()) status.textContent = words.loading;
    try {
      const entries = await load();
      if (text !== input.value) return; // 読み込みの間に打ち直された
      const today = tokyoDate(new Date());
      const { answer, groups } = search(entries, text, today, favor);
      results.replaceChildren();
      if (answer) results.append(answerNode(answer, today, words));
      for (const g of groups) {
        const section = el('section', `search-group search-${g.key}`);
        const list = document.createElement('ul');
        list.append(...g.hits.map((h) => hitNode(h, today, words)));
        section.append(el('h2', '', words.groups[g.key]), list);
        if (g.more > 0) {
          section.append(el('p', 'search-more', words.more.replace('{n}', String(g.more))));
        }
        results.append(section);
      }
      status.textContent = answer || groups.length > 0 ? '' : words.empty;
    } catch {
      results.replaceChildren();
      status.textContent = words.error;
    }
  };

  input.addEventListener('focus', () => void load().catch(() => undefined), { once: true });
  input.addEventListener('input', () => void run());
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    void run();
  });
  form.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      input.value = '';
      close();
    }
  });
  // 結果を開いたら閉じる。同じページの中へ飛ぶときに、結果の高さの分だけ位置がずれないようにする。
  results.addEventListener('click', (e) => {
    const inLink = e.target instanceof Element && e.target.closest('a');
    if (inLink && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
      input.value = '';
      close();
    }
  });
  // 戻るボタンで入力が残っていたら、結果も出し直す
  window.addEventListener('pageshow', () => {
    if (input.value.trim()) void run();
  });
}

/**
 * 結果やほかのページから飛んだ先が閉じた <details> の中にあるときは、開いて見せる。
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
