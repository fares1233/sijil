import { test, expect, type Page } from '@playwright/test';

/**
 * The parts of the app that differ by role, driven through the browser.
 *
 * Each test signs in through the sign-in screen's one-click demo buttons,
 * because that is the path a person takes. The accounts are real Supabase
 * accounts, so the promotion test puts the viewer back when it is done.
 */

const VIEWER_EMAIL = 'viewer@sijil.app';
const MANAGER_EMAIL = 'manager@sijil.app';

async function signInAs(page: Page, role: 'manager' | 'employee' | 'viewer') {
  await page.goto('/ar/signin');
  await page.getByTestId(`demo-access-${role}`).click();
  await expect(page).toHaveURL(/\/ar$/);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
}

async function openFirstRequest(page: Page) {
  await page.goto('/ar/requests');
  await page.locator('tbody a[href*="/requests/"]').first().click();
  await expect(page).toHaveURL(/\/requests\/[0-9a-f-]{36}$/);
}

test('the sign-in screen offers the three demo accounts and lands on the dashboard', async ({
  page,
}) => {
  await page.goto('/ar/signin');

  await expect(page.getByTestId('demo-access-manager')).toBeVisible();
  await expect(page.getByTestId('demo-access-employee')).toBeVisible();
  await expect(page.getByTestId('demo-access-viewer')).toBeVisible();
  // It has to say out loud that these are demo accounts on a real project.
  await expect(page.getByTestId('demo-notice')).toBeVisible();

  await page.getByTestId('demo-access-viewer').click();

  await expect(page).toHaveURL(/\/ar$/);
  await expect(page.getByTestId('user-card')).toContainText('مطّلع');
});

test('the viewer dashboard shows the viewer, not the manager', async ({ page }) => {
  await signInAs(page, 'viewer');

  const card = page.getByTestId('user-card');
  await expect(card).toContainText('مطّلع');
  await expect(card).not.toContainText('مدير');
});

test('a viewer sees no edit action, no comment box and no audit entries', async ({ page }) => {
  await signInAs(page, 'viewer');
  await openFirstRequest(page);

  await expect(page.locator('a[href*="/edit"]')).toHaveCount(0);
  await expect(page.locator('textarea')).toHaveCount(0);
  await expect(page.getByText('حسابك للاطّلاع')).toBeVisible();
  await expect(page.locator('[data-kind="audit"]')).toHaveCount(0);
});

test('a viewer has no Users link and gets the restricted screen on the route', async ({ page }) => {
  await signInAs(page, 'viewer');

  await expect(page.locator('a[href="/ar/users"]')).toHaveCount(0);
  await expect(page.locator('a[href="/ar/audit"]')).toHaveCount(0);

  await page.goto('/ar/users');
  await expect(page.getByText('مخصصة للمدير فقط')).toBeVisible();
  await expect(page.locator('table')).toHaveCount(0);
});

test('the manager promotes the viewer, and that account can then comment', async ({ page }) => {
  await signInAs(page, 'manager');
  await page.goto('/ar/users');

  const row = page.getByTestId(`user-row-${VIEWER_EMAIL}`);
  await expect(row).toContainText('مطّلع');
  await expect(row.getByTestId('self-marker')).toHaveCount(0);

  await row.getByTestId(`role-select-${VIEWER_EMAIL}`).selectOption('employee');
  await row.getByTestId(`role-change-${VIEWER_EMAIL}`).click();
  await expect(row.getByText(/سيتغيّر دور/)).toBeVisible();
  await row.getByTestId(`role-confirm-${VIEWER_EMAIL}`).click();
  await expect(row.getByTestId(`role-saved-${VIEWER_EMAIL}`)).toBeVisible();
  await expect(row).toContainText('موظف');

  // The same account, signed in as itself, now has the comment box.
  await signInAs(page, 'viewer');
  await openFirstRequest(page);
  await expect(page.locator('textarea')).toBeVisible();
  await expect(page.locator('a[href*="/edit"]')).toHaveCount(1);

  // Put the demo data back the way it was.
  await signInAs(page, 'manager');
  await page.goto('/ar/users');
  const again = page.getByTestId(`user-row-${VIEWER_EMAIL}`);
  await again.getByTestId(`role-select-${VIEWER_EMAIL}`).selectOption('viewer');
  await again.getByTestId(`role-change-${VIEWER_EMAIL}`).click();
  await again.getByTestId(`role-confirm-${VIEWER_EMAIL}`).click();
  await expect(again.getByTestId(`role-saved-${VIEWER_EMAIL}`)).toBeVisible();
});

test('the manager row is marked as the signed-in user', async ({ page }) => {
  await signInAs(page, 'manager');
  await page.goto('/ar/users');

  const own = page.getByTestId(`user-row-${MANAGER_EMAIL}`);
  await expect(own.getByTestId('self-marker')).toBeVisible();
  // The last manager cannot be demoted, so that row offers no new role at all
  // and says why instead of showing a control that would be refused.
  await expect(own.getByText('هذا آخر مدير في النظام')).toBeVisible();
  await expect(own.getByTestId(`role-select-${MANAGER_EMAIL}`)).toHaveCount(0);
});

test('the audit log opens an entry and shows the old and the new value', async ({ page }) => {
  await signInAs(page, 'manager');
  await page.goto('/ar/audit');

  const first = page.locator('details[data-testid^="audit-diff-"]').first();
  await first.locator('summary').click();
  await expect(first.locator('table')).toBeVisible();
  await expect(first.locator('th').nth(0)).toHaveText('الحقل');
  await expect(first.locator('th').nth(1)).toHaveText('قبل');
  await expect(first.locator('th').nth(2)).toHaveText('بعد');
  await expect(first.locator('tbody tr').first()).toBeVisible();
});

test('the dashboard shows the stat cards and the chart headings in both locales', async ({ page }) => {
  await page.goto('/ar/signin');
  await page.getByTestId('demo-access-manager').click();
  await expect(page).toHaveURL(/\/ar$/);

  await expect(page.getByTestId('chart-status')).toBeVisible();
  await expect(page.getByTestId('chart-priority')).toBeVisible();
  await expect(page.getByTestId('chart-trend')).toBeVisible();
  await expect(page.getByTestId('chart-clients')).toBeVisible();
  await expect(page.getByText('الطلبات حسب الحالة')).toBeVisible();
  await expect(page.getByText('الطلبات الجديدة خلال 30 يومًا')).toBeVisible();

  await page.goto('/en');
  await expect(page.getByTestId('chart-status')).toBeVisible();
  await expect(page.getByText('Requests by status')).toBeVisible();
  await expect(page.getByText('Top 5 clients by value')).toBeVisible();
});
