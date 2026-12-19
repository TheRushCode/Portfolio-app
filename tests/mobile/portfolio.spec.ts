import { expect, test } from '@playwright/test';

test('mobile navigation, project search, layouts, scroll and theme', async ({ page }) => {
  await page.goto('/');
  const tabs = page.getByRole('navigation', { name: 'App navigation' });
  await expect(page.getByRole('heading', { name: /Thoughtful code/ })).toBeVisible();
  for (const width of [320, 390, 768]) {
    await page.setViewportSize({ width, height: 844 });
    await expect(tabs).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
  }
  await page.locator('footer').scrollIntoViewIfNeeded();
  await expect(tabs).toBeInViewport();
  await page.getByRole('button', { name: 'Toggle color theme' }).click();
  const theme = await page.locator('html').getAttribute('data-theme');
  expect(theme).toMatch(/^(dark|light)$/);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme!);
  await tabs.getByRole('link', { name: 'Projects' }).click();
  await page.getByLabel('Search', { exact: true }).fill('Calculator');
  await page.getByRole('heading', { name: 'Calculator' }).getByRole('link').click();
  await expect(page.getByRole('heading', { level: 1, name: 'Calculator' })).toBeVisible();
  await page.goBack();
  await expect(tabs.getByRole('link', { name: 'Projects' })).toHaveAttribute(
    'aria-current',
    'page',
  );
});

test('mobile menus route visitors and dispatch secure browser handoffs', async ({ page }) => {
  await page.addInitScript(() => {
    window.open = (url) => {
      document.documentElement.dataset.openedUrl = String(url);
      return null;
    };
  });
  await page.goto('/');
  const tabs = page.getByRole('navigation', { name: 'App navigation' });
  await tabs.getByRole('link', { name: 'About' }).click();
  await expect(page).toHaveURL(/\/about$/);
  await tabs.getByRole('button', { name: 'More' }).click();
  const menu = page.getByRole('dialog', { name: 'Navigation' });
  await menu.getByRole('button', { name: 'Admin CMS' }).click();
  await expect(page.locator('html')).toHaveAttribute(
    'data-opened-url',
    'https://therushcode-portfolio.vercel.app/admin',
  );
  await menu.getByRole('link', { name: 'Resume' }).click();
  await expect(page).toHaveURL(/\/resume$/);
  await expect(page.getByText('A downloadable PDF will appear')).toBeVisible();
  await page.goto('/contact?service=Consulting');
  await page.getByRole('button', { name: 'Open secure contact form' }).click();
  await expect(page.locator('html')).toHaveAttribute(
    'data-opened-url',
    'https://therushcode-portfolio.vercel.app/contact?service=Consulting',
  );
});
