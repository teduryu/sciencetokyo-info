/**
 * サイト内検索（Pagefind）。検索欄に触れたときに初めて索引を読み込む。
 * 見出しごとの結果（sub_results）を出し、開くとその節に飛ぶ。
 */
import { type ExcerptPart, parseExcerpt } from '../lib/excerpt';

interface SubResult {
  title: string;
  url: string;
  excerpt: string;
  weighted_locations?: { balanced_score: number }[];
}

/** 見出しの中で一致した語の点数の合計。Pagefind は見出しをページの順に返すので、点数で並べ直す。 */
const score = (s: SubResult) =>
  (s.weighted_locations ?? []).reduce((sum, w) => sum + w.balanced_score, 0);
interface ResultData {
  url: string;
  meta: { title?: string };
  excerpt: string;
  sub_results?: SubResult[];
}
interface Pagefind {
  options: (o: Record<string, unknown>) => Promise<void>;
  debouncedSearch: (
    q: string,
    o?: { filters?: Record<string, string> },
    ms?: number,
  ) => Promise<{ results: { data: () => Promise<ResultData> }[] } | null>;
}

let loading: Promise<Pagefind> | undefined;
function pagefind(): Promise<Pagefind> {
  loading ??= (async () => {
    const url = '/pagefind/pagefind.js';
    const pf = (await import(/* @vite-ignore */ url)) as Pagefind;
    await pf.options({ excerptLength: 24 });
    return pf;
  })();
  return loading;
}

function excerptNode(html: string): HTMLElement {
  const p = document.createElement('p');
  p.className = 'excerpt';
  for (const part of parseExcerpt(html) as ExcerptPart[]) {
    if (part.mark) {
      const m = document.createElement('mark');
      m.textContent = part.text;
      p.append(m);
    } else {
      p.append(document.createTextNode(part.text));
    }
  }
  return p;
}

/** 試験の見出しは「科目名｜3Q・11/26（木） 1〜2限・M-B104」の形。区切りで題と 2 行目に分ける。 */
const CONTEXT_SEPARATOR = '｜';

function context(text: string): HTMLParagraphElement {
  const p = document.createElement('p');
  p.className = 'context';
  p.textContent = text;
  return p;
}

function link(href: string, text: string, className: string): HTMLAnchorElement {
  const a = document.createElement('a');
  a.href = href;
  a.textContent = text;
  a.className = className;
  return a;
}

/**
 * 1 ページから出す見出しの数。サイト全体の検索ではページを並べるので少なく、
 * 1 ページに絞った検索（試験）では科目がそのまま答えなので多く出す。
 */
const SUBS_PER_PAGE = { site: 4, filtered: 30 } as const;

function render(list: HTMLElement, results: ResultData[], maxSubs: number, filtered: boolean) {
  list.replaceChildren();
  for (const r of results) {
    // 点数が同じなら元の順（ページの順）を保つ。sort は安定。
    const subs = (r.sub_results ?? [])
      .filter((s) => s.url !== r.url)
      .sort((a, b) => score(b) - score(a))
      .slice(0, maxSubs);
    const items =
      subs.length > 0 ? subs : [{ title: r.meta.title ?? r.url, url: r.url, excerpt: r.excerpt }];
    for (const s of items) {
      const li = document.createElement('li');
      const [title = s.title, ctx] = s.title.split(CONTEXT_SEPARATOR);
      li.append(link(s.url, title.trim(), 'title'));
      if (ctx) {
        // 日時と教室は切らずに出す。1 ページに絞った検索ではページ名（「試験」）も出さない。
        if (!filtered) {
          const page = document.createElement('span');
          page.className = 'page';
          page.textContent = r.meta.title ?? '';
          li.append(page);
        }
        li.append(context(ctx.trim()));
      } else {
        const page = document.createElement('span');
        page.className = 'page';
        page.textContent = r.meta.title ?? '';
        li.append(page, excerptNode(s.excerpt));
      }
      list.append(li);
    }
  }
}

for (const form of document.querySelectorAll<HTMLFormElement>('form[data-search]')) {
  const input = form.querySelector<HTMLInputElement>('input[type="search"]');
  const list = form.parentElement?.querySelector<HTMLElement>('[data-search-results]');
  const status = form.parentElement?.querySelector<HTMLElement>('[data-search-status]');
  if (!input || !list || !status) continue;
  const filter = form.dataset.searchFilter;
  form.hidden = false;
  form.parentElement?.querySelector('[data-search-noscript]')?.remove();

  const run = async () => {
    const q = input.value.trim();
    if (!q) {
      list.replaceChildren();
      status.textContent = '';
      return;
    }
    status.textContent = form.dataset.loading ?? '';
    try {
      const pf = await pagefind();
      const search = await pf.debouncedSearch(q, filter ? { filters: { page: filter } } : {}, 250);
      if (search === null) return; // 新しい入力で取り消された
      const data = await Promise.all(search.results.slice(0, 8).map((r) => r.data()));
      render(list, data, filter ? SUBS_PER_PAGE.filtered : SUBS_PER_PAGE.site, Boolean(filter));
      status.textContent = data.length === 0 ? (form.dataset.empty ?? '') : '';
    } catch {
      status.textContent = form.dataset.error ?? '';
    }
  };

  input.addEventListener('focus', () => void pagefind().catch(() => undefined), { once: true });
  input.addEventListener('input', () => void run());
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    void run();
  });
}

/**
 * 結果から飛んだ先が閉じた <details> の中にあるときは、外側から開いて見せる。
 * Chrome は自分で開くが、開かないブラウザ（古い Safari など）でも見えるようにする。
 */
function revealHash() {
  const id = decodeURIComponent(location.hash.slice(1));
  if (!id) return;
  const target = document.getElementById(id);
  if (!target) return;
  let closed = false;
  for (let d = target.closest('details'); d; d = d.parentElement?.closest('details') ?? null) {
    if (!d.open) {
      d.open = true;
      closed = true;
    }
  }
  if (closed) target.scrollIntoView();
}
window.addEventListener('hashchange', revealHash);
revealHash();
