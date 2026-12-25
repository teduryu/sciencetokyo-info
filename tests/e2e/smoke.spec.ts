import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const ROUTES = ['/', '/about/', '/schedule/', '/exams/', '/places/', '/howto/'] as const;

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

test('トップに今日の状態と入口 4 つがある', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('[data-today-text]')).not.toBeEmpty();
  // JS が動けば「作った日の表示です」の注記は消える
  await expect(page.locator('[data-today-built]')).toHaveCount(0);
  const entrances = page.getByRole('navigation', { name: '入口' });
  for (const name of ['日程', '試験', '場所', '使い方']) {
    await expect(entrances.getByRole('link', { name: new RegExp(`^${name}`) })).toBeVisible();
  }
});

test('どのページにもナビがあり、今いるページが分かる', async ({ page }) => {
  await page.goto('/exams/');
  const nav = page.getByRole('navigation', { name: 'サイトのページ' });
  await expect(nav.getByRole('link', { name: '試験' })).toHaveAttribute('aria-current', 'page');
  await nav.getByRole('link', { name: '場所' }).click();
  await expect(page).toHaveURL(/\/places\/$/);
  await expect(
    page.getByRole('navigation', { name: 'サイトのページ' }).getByRole('link', { name: '検索' }),
  ).toHaveCount(0);
});

test('試験期間でない日は、トップに試験の検索欄を出さない', async ({ page }) => {
  // ページに入っているのは作った日の前日からの分だけなので、日付を書かず、その中から試験期間でない日を選ぶ
  // （日付を固定すると、その日を過ぎたときに毎日の作り直しが止まる）。
  await page.goto('/');
  const data = JSON.parse((await page.locator('#today-data').textContent()) ?? '{}') as {
    statuses: { date: string; kind: string }[];
    upcoming: { on: string; label: string }[];
    limit: number;
  };
  const day = data.statuses.find((s) => s.kind !== 'exam')?.date;
  if (!day) throw new Error('試験期間でない日がない');
  await page.clock.setFixedTime(new Date(`${day}T09:00:00+09:00`));
  await page.reload();
  await expect(page.locator('[data-today-text]')).not.toBeEmpty();
  await expect(page.locator('[data-exam-search]')).toBeHidden();
  // この先の予定は、その日以降に来るものを近い順に、決めた件数まで
  const expected = data.upcoming.filter((u) => u.on >= day).slice(0, data.limit);
  const upcoming = page.locator('[data-upcoming-list] li');
  await expect(upcoming).toHaveCount(expected.length);
  if (expected[0]) await expect(upcoming.first()).toContainText(expected[0].label);
});

test('サイト内検索で教室番号から場所のページの節に行ける', async ({ page }) => {
  await page.goto('/');
  const box = page.getByRole('searchbox', { name: 'サイト内を検索' });
  await box.fill('W9-323');
  const first = page.locator('[data-search-results] a.title').first();
  await expect(first).toBeVisible({ timeout: 15_000 });
  await first.click();
  await expect(page).toHaveURL(/\/places\/.*#/);
  // 教室は閉じた建物のカードの中にある。飛んだ先の教室が見えている（カードが開いている）ことまで確かめる。
  await expect(page.locator(':target')).toBeVisible();
});

test('地図の横の一覧から建物を選ぶと、その建物の部屋が横の欄に出る', async ({ page }) => {
  await page.goto('/places/');
  const link = page.locator('.building-index a').first();
  const href = await link.getAttribute('href');
  await link.click();
  await expect(page).toHaveURL(new RegExp(`${href?.split('#')[1]}$`));
  await expect(page.locator(':target')).toBeVisible();
  // 一覧は隠れ、建物の欄に戻るリンクがある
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

test('試験のページの検索は試験のページだけを返す', async ({ page }) => {
  await page.goto('/exams/');
  await page.getByRole('searchbox', { name: '試験を科目名・科目コードで検索' }).fill('MTH.C211');
  const links = page.locator('[data-search-results] a.title');
  await expect(links.first()).toBeVisible({ timeout: 15_000 });
  for (const href of await links.evaluateAll((as) => as.map((a) => a.getAttribute('href')))) {
    expect(href).toMatch(/^\/exams\//);
  }
});
