import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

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
});

test('どのページからもホームと 6 つの話題へ移れ、今いるページが分かる', async ({ page }) => {
  await page.goto('/exams/');
  const nav = page.getByRole('navigation', { name: 'ページ', exact: true });
  await expect(nav.getByRole('link')).toHaveText(PAGES);
  await expect(nav.getByRole('link', { name: '試験' })).toHaveAttribute('aria-current', 'page');
  await nav.getByRole('link', { name: '場所' }).click();
  await expect(page).toHaveURL(/\/places\/$/);
  await nav.getByRole('link', { name: 'ホーム' }).click();
  await expect(nav.getByRole('link', { name: 'ホーム' })).toHaveAttribute('aria-current', 'page');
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
  await page.getByRole('searchbox', { name: 'サイト内を検索' }).fill('W9-323');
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
  await page.getByRole('searchbox', { name: 'サイト内を検索' }).fill('申告取消');
  await page.locator('.search-answer').click();
  await expect(page).toHaveURL(/\/registration\/#cancel$/);
  await expect(page.locator('details:has(#cancel)')).toHaveAttribute('open', '');
  await expect(page.locator('details:has(#cancel) dl')).toBeVisible();
});

test('検索の結果と、開いた項目にも a11y 違反と横スクロールがない', async ({ page }) => {
  await page.goto('/registration/#add');
  await expect(page.locator('details:has(#add)')).toHaveAttribute('open', '');
  await page.getByRole('searchbox', { name: 'サイト内を検索' }).fill('試験');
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
  await page.goto('/exams/');
  const code = (await page.locator('.code').first().textContent())?.trim() ?? '';
  await page.getByRole('searchbox', { name: 'サイト内を検索' }).fill(code);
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

test('地図は JS なしで 2 倍に拡大できる', async ({ page }) => {
  await page.goto('/places/');
  const map = page.locator('.campus-map').first();
  const before = (await map.locator('svg').boundingBox())?.width ?? 0;
  await map.getByText('2倍', { exact: true }).click();
  const after = (await map.locator('svg').boundingBox())?.width ?? 0;
  expect(after).toBeGreaterThan(before * 1.5);
});

test('地図はホイールで拡大・縮小できる', async ({ page }) => {
  await page.goto('/places/');
  const map = page.locator('.campus-map').first();
  await expect(map).toHaveClass(/zoomable/);
  const svg = map.locator('svg');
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
