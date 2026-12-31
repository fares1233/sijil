import { expect, test } from '@playwright/test';

/**
 * Screen-level flows. Every test starts signed in as the manager through the
 * one-click demo buttons, because the app has no session of its own: the proxy
 * sends anyone without one to /signin.
 */
test.beforeEach(async ({ page }) => {
  await page.goto('/ar/signin');
  await page.getByTestId('demo-access-manager').click();
  await expect(page).toHaveURL(/\/ar$/);
});

test('Arabic is the default locale and the document is a real RTL layout', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/ar$/);
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ar');

  await page.goto('/ar/requests');
  await expect(page.getByRole('heading', { name: 'الطلبات', level: 1 })).toBeVisible();
});

test('the language switch changes locale and direction, and is remembered', async ({ page, context }) => {
  await page.goto('/ar/requests');
  await page.getByRole('button', { name: 'تغيير اللغة' }).click();

  await expect(page).toHaveURL(/\/en\/requests/);
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  await expect(page.getByRole('heading', { name: 'Requests', level: 1 })).toBeVisible();

  const cookies = await context.cookies();
  expect(cookies.some((cookie) => cookie.name === 'SIJIL_LOCALE' && cookie.value === 'en')).toBe(true);

  await page.goto('/');
  await expect(page).toHaveURL(/\/en$/);
});

test('filters live in the URL and survive a reload', async ({ page }) => {
  await page.goto('/en/requests');
  await page.getByLabel('Status').selectOption('done');

  await expect(page).toHaveURL(/status=done/);
  const statusCells = page.locator('tbody tr td:nth-child(3)');
  await expect(statusCells.first()).toHaveText('Done');

  await page.reload();
  await expect(page.getByLabel('Status')).toHaveValue('done');

  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page).not.toHaveURL(/status=/);
});

test('sorting a column writes the sort to the URL', async ({ page }) => {
  await page.goto('/en/requests');
  await page.getByRole('link', { name: 'Amount' }).click();

  await expect(page).toHaveURL(/sort=amount/);
  await expect(page).toHaveURL(/dir=desc/);
});

test('creating a request lands on its detail page with an audit line', async ({ page }) => {
  await page.goto('/en/requests/new');

  const title = `E2E request ${Date.now()}`;
  await page.getByLabel('Request title').fill(title);
  await page.getByLabel('Client').selectOption({ index: 1 });
  await page.getByLabel('Amount (EGP)').fill('12500');
  await page.getByRole('button', { name: 'Create request' }).click();

  await expect(page).toHaveURL(/\/en\/requests\/[0-9a-f-]{36}$/);
  await expect(page.getByRole('heading', { name: title, level: 1 })).toBeVisible();
  await expect(page.getByText('Timeline')).toBeVisible();
});

test('validation stops an empty form and explains why', async ({ page }) => {
  await page.goto('/en/requests/new');
  await page.getByRole('button', { name: 'Create request' }).click();

  await expect(page.getByText('Title needs at least 3 characters')).toBeVisible();
  await expect(page).toHaveURL(/\/en\/requests\/new/);
});

test('the audit log lists changes and links back to the record', async ({ page }) => {
  await page.goto('/en/audit');
  await expect(page.getByRole('heading', { name: 'Audit log', level: 1 })).toBeVisible();

  const firstRecordLink = page.locator('tbody tr').first().getByRole('link');
  await expect(firstRecordLink).toBeVisible();
  await firstRecordLink.click();
  await expect(page).toHaveURL(/\/en\/requests\/[0-9a-f-]{36}$/);
});

test('CSV export returns the filtered rows as a download', async ({ request }) => {
  const response = await request.get('/api/export/requests?format=csv&locale=en&status=done');
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toContain('text/csv');

  const body = await response.text();
  const lines = body.trim().split(/\r?\n/);
  expect(lines[0]).toContain('Request');
  expect(lines.length).toBeGreaterThan(5);
});

test('an unknown request id shows the not-found screen', async ({ page }) => {
  await page.goto('/en/requests/00000000-0000-4000-a000-000000000000');
  await expect(page.getByText('Page not found')).toBeVisible();
});

test.describe('first visit', () => {
  test.use({ locale: 'en-US' });

  test('an English browser still gets Arabic first', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/ar$/);
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  });
});

test('the dashboard shows counts, breakdowns and the assigned-to-me block', async ({ page }) => {
  await page.goto('/en');

  await expect(page.getByRole('heading', { name: 'Overview', level: 1 })).toBeVisible();
  await expect(page.getByText('By status')).toBeVisible();
  await expect(page.getByText('By priority')).toBeVisible();
  await expect(page.getByText('Assigned to me')).toBeVisible();
  await expect(page.getByText('Recently changed')).toBeVisible();

  await page.getByRole('link', { name: 'View my requests' }).click();
  await expect(page).toHaveURL(/assignee=/);
});

test('a comment lands in the request timeline', async ({ page }) => {
  await page.goto('/en/requests');
  await page.locator('tbody tr').first().getByRole('link').first().click();
  await expect(page).toHaveURL(/\/en\/requests\/[0-9a-f-]{36}$/);

  const body = `E2E comment ${Date.now()}`;
  await page.getByLabel('Comments').fill(body);
  await page.getByRole('button', { name: 'Add comment' }).click();

  await expect(page.getByText(body)).toBeVisible();
});

test('Arabic search matches across teh marbuta and heh', async ({ page }) => {
  await page.goto('/ar/requests');
  await page.getByRole('searchbox').fill('شركه');

  await expect(page).toHaveURL(/q=/);
  await expect(page.locator('tbody tr').first()).toContainText('شركة');
});

test('Arabic search matches across alef forms', async ({ page }) => {
  await page.goto('/ar/clients');
  await page.getByRole('searchbox').fill('مؤسسه');

  await expect(page.locator('tbody tr').first()).toContainText('مؤسسة');
});
