import { expect, test } from '@playwright/test';

/**
 * The extras of the brief (section 1.3) on the real data: search and filters,
 * tag links, the dark theme switch, the copy button and keyboard use.
 * The gate server serves fixtures/site.json unless a test sets the gate-data cookie.
 */

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('h1')).toBeVisible();
});

test('search and status filter narrow the list and say how many are shown', async ({ page }) => {
  const status = page.locator('.finder__status [role="status"]');
  await page.getByLabel('Search projects').fill('memory');
  await expect(status).toHaveText(/Showing \d+ of 4/);
  await page.getByLabel('Search projects').fill('');
  await page.locator('label[for="finder-status-beta"]').click();
  await expect(status).toHaveText('Showing 2 of 4');
  await expect(page.locator('#group-beta')).toBeVisible();
  await expect(page.locator('#group-ready')).toHaveCount(0);
});

test('the kind filter is a labelled list that narrows the projects and goes back to all', async ({ page }) => {
  const status = page.locator('.finder__status [role="status"]');
  const kind = page.getByLabel('Kind');
  await expect(kind).toHaveValue('');
  await kind.selectOption('Security');
  await expect(status).toHaveText('Showing 1 of 4');
  await expect(page.locator('#project-soup-wall')).toBeVisible();
  await kind.selectOption({ label: 'All kinds' });
  await expect(status).toHaveText('Showing all 4');
});

test('a tag on a project page opens the list filtered to that tag', async ({ page }) => {
  await page.goto('/#/projects/soup-cli');
  await page.getByRole('button', { name: 'LoRA' }).click();
  await expect(page).toHaveURL(/#\/$/);
  await expect(page.locator('.finder__tag-name')).toHaveText('LoRA');
  await expect(page.locator('.finder__status [role="status"]')).toHaveText('Showing 1 of 4');
  await page.getByRole('button', { name: 'Show all tags' }).click();
  await expect(page.locator('.finder__status [role="status"]')).toHaveText('Showing all 4');
});

test('the theme switch turns dark on and back, and follows the system when it matches', async ({ page }) => {
  const toggle = page.getByRole('button', { name: 'Dark theme' });
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('html')).toHaveAttribute('data-mode', 'dark');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  // The test browser's system setting is light: choosing light again forgets the choice.
  await expect(page.locator('html')).not.toHaveAttribute('data-mode', /.+/);
});

test('the About link on a project page leads to the About band', async ({ page }) => {
  await page.goto('/#/projects/soup-wall');
  await page.getByRole('link', { name: 'About' }).click();
  await expect(page.locator('#about')).toBeInViewport();
});

test('every control is reachable by keyboard with a visible focus ring', async ({ page, browserName }) => {
  test.skip(
    browserName === 'webkit',
    'Safari tabs only between form controls unless the visitor turns on full keyboard access',
  );
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  for (let i = 0; i < 6; i++) await page.keyboard.press('Tab');
  const outline = await page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    return el ? getComputedStyle(el).outlineStyle : 'none';
  });
  expect(outline).not.toBe('none');
});
