import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const ROUTES = ['/', '/about/', '/schedule/', '/exams/', '/places/', '/howto/'] as const;

for (const route of ROUTES) {
  test(`${route} が描画され、非公式の表示があり、a11y 違反と横スクロールがない`, async ({
    page,
  }) => {
    await page.goto(route);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('complementary', { name: '非公式' })).toBeVisible();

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
  await page.getByRole('complementary', { name: '非公式' }).getByRole('link').click();
  await expect(page).toHaveURL(/\/about\/$/);
});
