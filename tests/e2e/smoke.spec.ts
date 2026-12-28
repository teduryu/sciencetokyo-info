import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

const ROUTES = [
  '/',
  '/schedule/',
  '/registration/',
  '/classes/',
  '/exams/',
  '/grades/',
  '/places/',
  '/about/',
  '/howto/',
] as const;
const PAGES = ['ホーム', '日程', '履修', '授業', '試験', '成績', '場所'];

/** 検索の窓を開いて、言葉を打つ。 */
async function searchFor(page: Page, text: string) {
  await page.getByRole('button', { name: 'サイト内を検索' }).first().click();
  const box = page.getByRole('searchbox', { name: 'サイト内を検索' });
  await expect(box).toBeFocused();
  await box.fill(text);
}

for (const route of ROUTES) {
  test(`${route} が描画され、非公式の表示があり、a11y 違反と横スクロールがない`, async ({
    page,
  }) => {
    await page.goto(route);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.locator('header').getByRole('link', { name: '非公式' })).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);

    const axe = await new AxeBuilder({ page }).analyze();
    expect(axe.violations).toEqual([]);
  });
}

test('非公式の表示から「このサイトについて」を開ける', async ({ page }) => {
  await page.goto('/');
  await page.locator('header').getByRole('link', { name: '非公式' }).click();
  await expect(page).toHaveURL(/\/about\/$/);
});

test('日程の札と「いま」は、今日の日付のものに切り替わる', async ({ page }) => {
  // ページに入っているのは作った日の前日からの分だけなので、日付を書かず、その中の日で見る
  // （日付を固定すると、その日を過ぎたときに毎日の作り直しが止まる）。
  await page.goto('/schedule/');
  const data = JSON.parse((await page.locator('#today-data').textContent()) ?? '{}') as {
    statuses: { date: string; text: string }[];
    days: { from: string; cards: { label: string; kind: string }[] }[];
  };
  const day = data.statuses[20];
  if (!day) throw new Error('20 日先の用意がない');
  await page.clock.setFixedTime(new Date(`${day.date}T09:00:00+09:00`));
  await page.reload();
  await expect(page.locator('[data-today-text]')).toHaveText(day.text);
  const cards = data.days.filter((d) => d.from <= day.date).at(-1)?.cards ?? [];
  const tiles = page.locator('[data-tile]:visible');
  await expect(tiles).toHaveCount(cards.length);
  await expect(tiles.locator('[data-label]')).toHaveText(cards.map((c) => c.label));
  // カレンダーの「今日」の印も、作った日ではなく今日に付く
  const cell = page.locator(`td[data-date="${day.date}"]`);
  const marked = page.locator('.month-card td.today');
  await expect(marked).toHaveCount(await cell.count());
  if ((await cell.count()) > 0) await expect(cell).toHaveClass(/today/);
});

test('左の列が出てすぐの狭い PC 幅でも、横にはみ出さない', async ({ page, isMobile }) => {
  test.skip(isMobile, 'PC 幅だけの並べ方を見る');
  for (const width of [900, 1024, 1180]) {
    await page.setViewportSize({ width, height: 800 });
    for (const route of ROUTES) {
      await page.goto(route);
      const over = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(over, `${route} を ${width}px で`).toBeLessThanOrEqual(0);
    }
  }
});

test('閉じた項目へのリンクをもう一度押すと、また開く', async ({ page }) => {
  await page.goto('/registration/');
  const item = page.locator('details:has(#cancel)');
  for (let i = 0; i < 2; i++) {
    await searchFor(page, '申告取消');
    await page.locator('.search-answer').click();
    await expect(item).toHaveAttribute('open', '');
    await item.locator('summary').click();
    await expect(item).not.toHaveAttribute('open', '');
  }
});

test('検索の欄の字をなぞって窓の外で離しても、窓は閉じない', async ({ page, isMobile }) => {
  test.skip(isMobile, 'スマホ幅では窓が画面いっぱいに出る');
  await page.goto('/');
  await searchFor(page, '試験');
  const box = await page.getByRole('searchbox', { name: 'サイト内を検索' }).boundingBox();
  if (!box) throw new Error('検索の欄がない');
  await page.mouse.move(box.x + 30, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(10, box.y + box.height / 2, { steps: 4 });
  await page.mouse.up();
  const dialog = page.getByRole('dialog', { name: 'サイト内を検索' });
  await expect(dialog).toBeVisible();
  await page.mouse.click(10, box.y);
  await expect(dialog).toBeHidden();
});

test('PC 幅では、どのページからもホームと 6 つの話題へ移れ、今いるページが分かる', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'スマホ幅は下のバーで見る');
  await page.goto('/exams/');
  const nav = page.getByRole('navigation', { name: 'ページ', exact: true });
  await expect(nav.getByRole('link')).toHaveText(PAGES);
  await expect(nav.getByRole('link', { name: '試験' })).toHaveAttribute('aria-current', 'page');
  await nav.getByRole('link', { name: '場所' }).click();
  await expect(page).toHaveURL(/\/places\/$/);
  await nav.getByRole('link', { name: 'ホーム' }).click();
  await expect(nav.getByRole('link', { name: 'ホーム' })).toHaveAttribute('aria-current', 'page');
});

test('スマホ幅では、下のバーとメニューからどのページへも移れ、今いるページが分かる', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'PC 幅は左の列で見る');
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'ページ', exact: true });
  await expect(nav.getByRole('link')).toHaveText(['ホーム', '日程', '場所']);
  // 指で押し間違えない大きさで、画面の下の端まで続いている
  const view = page.viewportSize() ?? { width: 0, height: 0 };
  for (const tab of await nav.locator('.tab').all()) {
    const box = await tab.boundingBox();
    expect(box?.width ?? 0).toBeGreaterThanOrEqual(60);
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(56);
  }
  const bar = await nav.boundingBox();
  expect(Math.round((bar?.y ?? 0) + (bar?.height ?? 0))).toBe(view.height);

  const opener = nav.getByRole('button', { name: 'メニュー' });
  const menu = page.getByRole('dialog', { name: 'ページを選ぶ' });
  await opener.tap();
  await expect(menu.locator('.page')).toHaveText(PAGES.slice(1));
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations).toEqual([]);
  // 外を押すと閉じる
  await page.touchscreen.tap(view.width / 2, 40);
  await expect(menu).toBeHidden();

  await opener.tap();
  await menu.getByRole('link', { name: '試験' }).tap();
  await expect(page).toHaveURL(/\/exams\/$/);
  await expect(opener).toHaveClass(/here/);
  await nav.getByRole('link', { name: '場所' }).tap();
  await expect(page).toHaveURL(/\/places\/$/);
  await expect(nav.getByRole('link', { name: '場所' })).toHaveAttribute('aria-current', 'page');

  // いまのページをもう一度押すと、いちばん上へ戻る
  await page.evaluate(() => window.scrollTo(0, 600));
  await nav.getByRole('link', { name: '場所' }).tap();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
});

test('スマホ幅のどのページも、いちばん下の文が下のバーに隠れない', async ({ page, isMobile }) => {
  test.skip(!isMobile, '下のバーはスマホ幅だけ');
  const nav = page.getByRole('navigation', { name: 'ページ', exact: true });
  for (const route of ROUTES) {
    await page.goto(route);
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const bar = await nav.boundingBox();
    const last = await page.locator('footer a').last().boundingBox();
    expect((last?.y ?? 0) + (last?.height ?? 0), route).toBeLessThanOrEqual(bar?.y ?? 0);
  }
});

test('ホームの入口から、答えのある項目が開いた状態で出る', async ({ page }) => {
  await page.goto('/');
  await page.locator('main').getByRole('link', { name: '追試験' }).click();
  await expect(page).toHaveURL(/\/exams\/#makeup$/);
  await expect(page.locator('details:has(#makeup)')).toHaveAttribute('open', '');
  await expect(page.locator('details:has(#makeup) dl')).toBeInViewport();
});

test('検索で教室番号を引くと答えが先頭に出て、開くと教室・建物・地図が 1 画面に収まる', async ({
  page,
}) => {
  await page.goto('/');
  await searchFor(page, 'W9-323');
  const answer = page.locator('.search-answer');
  await expect(answer).toContainText('W9-323');
  await answer.click();
  await expect(page).toHaveURL(/\/places\/#r-/);
  const room = page.locator(':target');
  await expect(room).toBeInViewport();
  await expect(room).toContainText('W9-323');
  await expect(page.locator('.building-panel:has(:target) .building-title')).toBeInViewport();
  await expect(page.locator('.campus-map:visible')).toHaveCount(1);
  await expect(page.locator('.campus-map:visible .scroller')).toBeInViewport({ ratio: 0.5 });
});

test('検索で手続きを引くと、その項目が開いた状態で出る', async ({ page }) => {
  await page.goto('/grades/');
  await searchFor(page, '申告取消');
  await page.locator('.search-answer').click();
  await expect(page).toHaveURL(/\/registration\/#cancel$/);
  await expect(page.locator('details:has(#cancel)')).toHaveAttribute('open', '');
  await expect(page.locator('details:has(#cancel) dl')).toBeVisible();
});

test('検索の窓はキーで開き、矢印で選んで Enter で進める', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('/');
  const dialog = page.getByRole('dialog', { name: 'サイト内を検索' });
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await page.keyboard.press('ControlOrMeta+k');
  await page.getByRole('searchbox', { name: 'サイト内を検索' }).fill('証明書');
  await expect(page.locator('.search-hit').first()).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('.search-answer, .search-hit').first()).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#/);
  await expect(dialog).toBeHidden();
});

test('検索は種類で絞れる', async ({ page }) => {
  await page.goto('/');
  await searchFor(page, '試験');
  await page.getByRole('button', { name: '場所', exact: true }).click();
  await expect(page.locator('.search-exam')).toHaveCount(0);
  await expect(page.locator('.search-date')).toHaveCount(0);
});

test('日程のカレンダーは、月をめくれて、種類で絞れて、日を押せる', async ({ page }) => {
  await page.goto('/schedule/');
  const cards = page.locator('.month-card:visible');
  await expect(cards).toHaveCount(1);
  const name = page.locator('[data-month-name]');
  const before = (await name.textContent()) ?? '';
  const prev = page.getByRole('button', { name: '前の月' });
  const step = (await prev.isEnabled()) ? prev : page.getByRole('button', { name: '次の月' });
  await step.click();
  await expect(name).not.toHaveText(before);
  await expect(cards).toHaveCount(1);

  const cell = cards.locator('td.pickable').first();
  await cell.click();
  await expect(cell).toHaveClass(/picked/);
  await expect(cards.locator('[data-item].on').first()).toBeVisible();

  await page.getByRole('button', { name: '休み・振替' }).click();
  await expect(page.locator('.cal-col:visible')).toHaveCount(0);
  await expect(page.locator('[data-item="deadline"]:visible')).toHaveCount(0);
  await page.getByRole('button', { name: 'すべて', exact: true }).click();
  await expect(cards).toHaveCount(1);
});

test('試験の一覧は、科目コードと日でその場で絞れる', async ({ page }) => {
  await page.goto('/exams/');
  // 今のクォーターの時間割がまだないときは「これまで」の中にあるので、開いてから見る
  const table = page.locator('[data-exam-table]:has([data-exam-tools])').first();
  await table.evaluate((el) => {
    for (let d = el.closest('details'); d; d = d.parentElement?.closest('details') ?? null)
      d.open = true;
  });
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow, '開いても横にはみ出さない').toBeLessThanOrEqual(0);
  const code = ((await table.locator('.code').first().textContent()) ?? '').trim();
  await table.locator('[data-exam-query]').fill(code);
  await expect(table.locator('.row:visible')).toHaveCount(
    await table
      .locator('.code')
      .evaluateAll((all, c) => all.filter((el) => el.textContent?.includes(c)).length, code),
  );
  await expect(table.locator('[data-exam-found]')).toContainText('件');
  await table.locator('[data-exam-query]').fill('');
  await table.locator('[data-day]').nth(1).click();
  await expect(table.locator('.day-card:visible')).toHaveCount(1);

  // 一覧の下の方で絞っても、欄と結果が画面に残る
  await table.locator('[data-day]').first().click();
  await table.locator('.day-card').last().scrollIntoViewIfNeeded();
  await table.locator('[data-exam-query]').fill(code);
  await expect(table.locator('[data-exam-tools]')).toBeInViewport();
  await expect(table.locator('.row:visible').first()).toBeInViewport();
});

test('地図のボタンで拡大でき、建物を選ぶとページは動かずに欄が出る', async ({ page, isMobile }) => {
  await page.goto('/places/');
  const map = page.locator('.campus-map').first();
  const svg = map.locator('.scroller svg');
  const before = (await svg.boundingBox())?.width ?? 0;
  await map.getByRole('button', { name: '拡大' }).click();
  await expect
    .poll(async () => (await svg.boundingBox())?.width ?? 0)
    .toBeGreaterThan(before * 1.5);
  if (isMobile) return;
  const top = await page.evaluate(() => window.scrollY);
  await page.locator('.building-index a').first().click();
  await expect(page.locator('.building-panel:target')).toBeVisible();
  expect(Math.abs((await page.evaluate(() => window.scrollY)) - top)).toBeLessThan(4);
});

test('検索の結果と、開いた項目にも a11y 違反と横スクロールがない', async ({ page }) => {
  await page.goto('/registration/#add');
  await expect(page.locator('details:has(#add)')).toHaveAttribute('open', '');
  await searchFor(page, '試験');
  await expect(page.locator('.search-group').first()).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(overflow).toBe(false);
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations).toEqual([]);
});

test('ダークモードでも、文字の濃さに a11y 違反がない', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  for (const route of [
    '/',
    '/registration/#add',
    '/schedule/',
    '/exams/#exam-rules',
    '/places/#suzukakedai',
  ]) {
    await page.goto(route);
    await page.reload();
    const axe = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
    expect(axe.violations, route).toEqual([]);
  }
});

test('試験のページで科目コードを引くと、科目の一覧が出る', async ({ page }) => {
  // 開く動きの途中で着く場所がずれないかを見る
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/exams/');
  const code = (await page.locator('.code').first().textContent())?.trim() ?? '';
  await searchFor(page, code);
  const hit = page.locator('.search-exam a').first();
  await expect(hit).toHaveAttribute('href', /^\/exams\/#e-/);
  await hit.click();
  await expect(page.locator(':target')).toBeInViewport();
});

test('キャンパスは 1 つずつ出し、札で切り替わる', async ({ page }) => {
  await page.goto('/places/');
  await expect(page.locator('.campus-map:visible')).toHaveCount(1);
  await page.locator('.campus-nav').getByRole('link', { name: 'すずかけ台' }).click();
  await expect(page.getByRole('heading', { name: 'すずかけ台キャンパス' })).toBeVisible();
  await expect(page.locator('.campus-map:visible')).toHaveCount(1);
  // 「食堂・店」へ送っても、見ていたキャンパスのまま
  await page.locator('.campus-nav').getByRole('link', { name: '食堂・店' }).click();
  await expect(page.locator('#shops')).toBeInViewport();
  await expect(page.getByRole('heading', { name: 'すずかけ台キャンパス' })).toHaveCount(1);
});

test('一覧から建物を選ぶと、その建物の部屋が出る', async ({ page }) => {
  await page.goto('/places/');
  const link = page.locator('.building-index a').first();
  const href = await link.getAttribute('href');
  await link.click();
  await expect(page).toHaveURL(new RegExp(`${href?.split('#')[1]}$`));
  await expect(page.locator(':target')).toBeVisible();
  await expect(page.locator('.building-panel:target + .building-rooms')).toBeVisible();
  // 一覧は隠れ、ほかの建物を選ぶリンクがある
  await expect(page.locator('.panel-index').first()).toBeHidden();
});

test('地図は JS なしで 2 倍に拡大できる', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL: baseURL ?? '' });
  const page = await context.newPage();
  await page.goto('/places/');
  const map = page.locator('.campus-map').first();
  const svg = map.locator('.scroller svg');
  const before = (await svg.boundingBox())?.width ?? 0;
  await map.getByText('2倍', { exact: true }).click();
  const after = (await svg.boundingBox())?.width ?? 0;
  expect(after).toBeGreaterThan(before * 1.5);
  await context.close();
});

test('地図はホイールで拡大・縮小できる', async ({ page }) => {
  await page.goto('/places/');
  const map = page.locator('.campus-map').first();
  await expect(map).toHaveClass(/zoomable/);
  const svg = map.locator('.scroller svg');
  const scroller = map.locator('.scroller');
  // ホイールは指した点に届くので、地図の枠を画面の中に出してから回す
  await scroller.scrollIntoViewIfNeeded();
  const before = (await svg.boundingBox())?.width ?? 0;
  const box = await scroller.boundingBox();
  if (!box) throw new Error('地図の枠がない');
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  // スマホの画面（Pixel 7）では、ホイールの量が画面の密度で小さくなるので、1.2 倍で見る
  await page.mouse.wheel(0, -200);
  await expect
    .poll(async () => (await svg.boundingBox())?.width ?? 0)
    .toBeGreaterThan(before * 1.2);
  await page.mouse.wheel(0, 200);
  await expect.poll(async () => (await svg.boundingBox())?.width ?? 0).toBeLessThan(before * 1.1);
});
