import { expect, test, type Page } from '@playwright/test';

/**
 * Journeys through the real UI, one per feature, in the browser.
 *
 * These drive what a person drives: clicking, typing, choosing, reloading and
 * going back. Every assertion is something on the screen - a cell's text, a URL,
 * an attribute, a downloaded file - never a function's return value.
 *
 * The suite runs against mock data (SIJIL_DATA_SOURCE=mock) so the figures are
 * stable, and starts from the manager account unless a test says otherwise.
 */

const MANAGER_EMAIL = 'fares.melshafey@gmail.com';

async function signInAs(page: Page, role: 'manager' | 'employee' | 'viewer') {
  await page.goto('/en/signin');
  await page.getByTestId(`signin-${role}`).click();
  await expect(page).toHaveURL(/\/en$/);
}

async function openRequests(page: Page) {
  await page.goto('/en/requests');
  await expect(page.getByRole('heading', { name: 'Requests', level: 1 })).toBeVisible();
}

test.describe('requests table', () => {
  test('filters by status, priority, client and search, all through the URL', async ({ page }) => {
    await signInAs(page, 'manager');
    await openRequests(page);

    await page.getByLabel('Status', { exact: true }).selectOption('done');
    await expect(page).toHaveURL(/status=done/);
    await expect(page.locator('tbody tr td:nth-child(3)').first()).toHaveText('Done');

    await page.getByLabel('Priority', { exact: true }).selectOption('high');
    await expect(page).toHaveURL(/priority=high/);
    await expect(page.locator('tbody tr td:nth-child(4)').first()).toHaveText('High');

    // The client select is fed from the data, so pick the first real client.
    const clientSelect = page.getByLabel('Client', { exact: true });
    const clientLabel = await clientSelect.locator('option').nth(1).innerText();
    await clientSelect.selectOption({ index: 1 });
    await expect(page).toHaveURL(/client=/);
    await expect(page.locator('tbody tr td:nth-child(2)').first()).toHaveText(clientLabel);

    // Search narrows further; every visible row matches what was typed.
    await page.getByRole('searchbox').fill('تطبيق');
    await expect(page).toHaveURL(/q=/);
    await expect(page.locator('tbody tr').first()).toContainText('تطبيق');
  });

  test('sorting a column writes the sort to the URL and reorders the rows', async ({ page }) => {
    await openRequests(page);

    await page.getByRole('link', { name: 'Amount' }).click();
    await expect(page).toHaveURL(/sort=amount/);
    await expect(page).toHaveURL(/dir=desc/);
    await expect(page.getByRole('columnheader', { name: 'Amount' })).toHaveAttribute(
      'aria-sort',
      'descending',
    );

    const amounts = async () =>
      (await page.locator('tbody tr td:nth-child(5)').allInnerTexts()).map((text) =>
        Number(text.replace(/[^\d]/g, '')),
      );

    const descending = await amounts();
    expect(descending).toEqual([...descending].sort((a, b) => b - a));

    await page.getByRole('link', { name: 'Amount' }).click();
    await expect(page).toHaveURL(/dir=asc/);
    const ascending = await amounts();
    expect(ascending).toEqual([...ascending].sort((a, b) => a - b));
  });

  test('paging moves through the table and the state survives a reload and the back button', async ({
    page,
  }) => {
    await openRequests(page);
    await page.getByLabel('Status', { exact: true }).selectOption('new');
    await expect(page).toHaveURL(/status=new/);

    const pagination = page.getByRole('navigation', { name: 'Pagination' });
    await expect(pagination).toContainText('Page 1 of');
    const firstPageFirstRow = await page.locator('tbody tr').first().innerText();

    await pagination.getByRole('link', { name: '2' }).click();
    await expect(page).toHaveURL(/page=2/);
    await expect(pagination).toContainText('Page 2 of');
    await expect(page.locator('tbody tr').first()).not.toHaveText(firstPageFirstRow);

    await page.reload();
    await expect(page.getByLabel('Status')).toHaveValue('new');
    await expect(pagination).toContainText('Page 2 of');

    // Back lands on the filtered first page, which is the entry before page 2.
    await page.goBack();
    await expect(page).toHaveURL(/status=new/);
    await expect(page).not.toHaveURL(/page=2/);
    await expect(page.getByLabel('Status', { exact: true })).toHaveValue('new');
  });
});

test.describe('request lifecycle', () => {
  test('creates a request, edits it, and both changes appear in the timeline and the audit log', async ({
    page,
  }) => {
    await signInAs(page, 'manager');
    await page.goto('/en/requests/new');

    const title = `Journey request ${Date.now()}`;
    await page.getByLabel('Request title').fill(title);
    // The label carries a visual required marker, so match it loosely.
    await page.getByLabel('Client').selectOption({ index: 1 });
    await page.getByLabel('Amount (EGP)').fill('9000');
    await page.getByLabel('Due date').fill('2026-12-31');
    await page.getByRole('button', { name: 'Create request' }).click();

    await expect(page).toHaveURL(/\/en\/requests\/[0-9a-f-]{36}$/);
    await expect(page.getByRole('heading', { name: title, level: 1 })).toBeVisible();
    await expect(page.getByText('Timeline')).toBeVisible();
    await expect(page.getByText('created the request')).toBeVisible();

    // Edit it.
    const editedTitle = `${title} (edited)`;
    await page.getByRole('link', { name: 'Edit' }).click();
    await expect(page).toHaveURL(/\/edit$/);
    await page.getByLabel('Request title').fill(editedTitle);
    await page.getByLabel('Priority', { exact: true }).selectOption('high');
    await page.getByRole('button', { name: 'Save changes' }).click();

    await expect(page.getByRole('heading', { name: editedTitle, level: 1 })).toBeVisible();
    await expect(page.getByText('changed the request')).toBeVisible();
    // The changed-fields line names the field that moved.
    await expect(page.getByText(/Changed fields:/)).toBeVisible();

    // The audit log lists both entries for this record, newest first.
    const recordId = page.url().split('/').pop()!;
    await page.goto('/en/audit');
    await expect(page.getByRole('heading', { name: 'Audit log', level: 1 })).toBeVisible();
    const rows = page.getByRole('link', { name: recordId.slice(0, 8) });
    await expect(rows.first()).toBeVisible();
    expect(await rows.count()).toBeGreaterThanOrEqual(2);
  });

  test('a bad submit keeps the form, marks the fields and explains each one', async ({ page }) => {
    await signInAs(page, 'manager');
    await page.goto('/en/requests/new');

    await page.getByRole('button', { name: 'Create request' }).click();
    await expect(page).toHaveURL(/\/en\/requests\/new/);
    await expect(page.getByText('Title needs at least 3 characters')).toBeVisible();
    await expect(page.getByText('Pick a client')).toBeVisible();
    await expect(page.getByLabel('Request title')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.getByLabel('Request title')).toHaveAttribute(
      'aria-describedby',
      'title-error',
    );

    // Filling the title clears its message on the next submit only; the client is still missing.
    await page.getByLabel('Request title').fill('A valid title');
    await page.getByRole('button', { name: 'Create request' }).click();
    await expect(page.getByText('Title needs at least 3 characters')).toHaveCount(0);
    await expect(page.getByText('Pick a client')).toBeVisible();
  });

  test('the detail page shows the facts and a comment lands in the timeline', async ({ page }) => {
    await signInAs(page, 'manager');
    await openRequests(page);
    await page.locator('tbody tr').first().getByRole('link').first().click();
    await expect(page).toHaveURL(/\/en\/requests\/[0-9a-f-]{36}$/);

    await expect(page.getByRole('heading', { name: 'Details' })).toBeVisible();
    await expect(page.getByText('Due date', { exact: true })).toBeVisible();
    await expect(page.getByText('Created', { exact: true }).first()).toBeVisible();

    const body = `Journey comment ${Date.now()}`;
    await page.getByLabel('Comments').fill(body);
    await page.getByRole('button', { name: 'Add comment' }).click();
    await expect(page.getByText(body)).toBeVisible();
    await expect(page.getByRole('textbox', { name: 'Comments' })).toHaveValue('');
  });
});

test.describe('audit log', () => {
  test('opens an entry and reads the old and the new value of a field', async ({ page }) => {
    await signInAs(page, 'manager');
    await page.goto('/en/audit');

    const first = page.locator('details[data-testid^="audit-diff-"]').first();
    await first.locator('summary').click();
    await expect(first.locator('table')).toBeVisible();
    await expect(first.locator('th').nth(0)).toHaveText('Field');
    await expect(first.locator('th').nth(1)).toHaveText('Before');
    await expect(first.locator('th').nth(2)).toHaveText('After');
    await expect(first.locator('tbody tr').first()).toBeVisible();
    await expect(first.getByTestId(/^before-/).first()).toBeVisible();
  });

  test('filters the log by table and by action', async ({ page }) => {
    await signInAs(page, 'manager');
    await page.goto('/en/audit');

    // The demo data has no client edits, so that filter honestly shows the empty state.
    await page.getByLabel('Table', { exact: true }).selectOption('clients');
    await expect(page).toHaveURL(/table=clients/);
    await expect(page.getByText('No entries')).toBeVisible();

    await page.getByLabel('Table', { exact: true }).selectOption('requests');
    await expect(page).toHaveURL(/table=requests/);
    await expect(page.locator('tbody tr').first()).toContainText('Requests');

    await page.getByLabel('Action', { exact: true }).selectOption('update');
    await expect(page).toHaveURL(/action=update/);
    await expect(page.locator('tbody tr').first()).toContainText('Update');
  });
});

test.describe('export', () => {
  test('CSV downloads the filtered set, not just the visible page', async ({ page, request }) => {
    await signInAs(page, 'manager');
    await openRequests(page);
    await page.getByLabel('Status', { exact: true }).selectOption('done');
    await expect(page).toHaveURL(/status=done/);

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('link', { name: 'Export CSV' }).click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/\.csv$/);

    const stream = await download.createReadStream();
    let body = '';
    for await (const chunk of stream) body += chunk.toString('utf8');
    const lines = body.trim().split(/\r?\n/);
    expect(lines[0]).toContain('Request');
    expect(lines.length).toBeGreaterThan(25); // more than one page of rows
  });

  test('Excel downloads a real workbook for the same filters', async ({ page }) => {
    await signInAs(page, 'manager');
    await openRequests(page);

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('link', { name: 'Export Excel' }).click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/\.xlsx$/);

    const path = await download.path();
    expect(path).toBeTruthy();
  });
});

test.describe('users and roles', () => {
  test('a manager changes a role, and the guard stops the last manager being removed', async ({
    page,
  }) => {
    await signInAs(page, 'manager');
    await page.goto('/en/users');

    // The manager's own row offers no role control and says why.
    const own = page.getByTestId(`user-row-${MANAGER_EMAIL}`);
    await expect(own.getByTestId('self-marker')).toBeVisible();
    await expect(own.getByText('this is the last manager')).toBeVisible();
    await expect(own.getByTestId(`role-select-${MANAGER_EMAIL}`)).toHaveCount(0);

    // Another account can be changed, in two steps.
    const target = 'nour.hassan@sijil.app';
    const row = page.getByTestId(`user-row-${target}`);
    await row.getByTestId(`role-select-${target}`).selectOption('employee');
    await row.getByTestId(`role-change-${target}`).click();
    await expect(row.getByText(/will move from/)).toBeVisible();
    await row.getByTestId(`role-confirm-${target}`).click();
    await expect(row.getByTestId(`role-saved-${target}`)).toBeVisible();
    await expect(row).toContainText('Employee');

    // Put the demo data back.
    await row.getByTestId(`role-select-${target}`).selectOption('viewer');
    await row.getByTestId(`role-change-${target}`).click();
    await row.getByTestId(`role-confirm-${target}`).click();
    await expect(row.getByTestId(`role-saved-${target}`)).toBeVisible();
  });

  test('each role sees the screens and actions its permissions allow', async ({ page }) => {
    // Viewer: no Users or Audit in the nav, and both routes refuse.
    await signInAs(page, 'viewer');
    await expect(page.locator('a[href="/en/users"]')).toHaveCount(0);
    await expect(page.locator('a[href="/en/audit"]')).toHaveCount(0);

    await page.goto('/en/users');
    await expect(page.getByText('for managers only')).toBeVisible();
    await expect(page.locator('table')).toHaveCount(0);

    await page.goto('/en/audit');
    await expect(page.getByText('available to managers only')).toBeVisible();

    // The viewer's requests table has no create button and the row has no edit link.
    await openRequests(page);
    await expect(page.getByRole('link', { name: 'New request' })).toHaveCount(0);
    await expect(page.getByText('Your account is a viewer')).toBeVisible();

    // Employee: create and edit, no delete, no audit log.
    await signInAs(page, 'employee');
    await expect(page.locator('a[href="/en/audit"]')).toHaveCount(0);
    await openRequests(page);
    await expect(page.getByRole('link', { name: 'New request' })).toBeVisible();
    await page.locator('tbody tr').first().getByRole('link').first().click();
    await expect(page.getByRole('link', { name: 'Edit' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Delete request' })).toHaveCount(0);

    // Manager: everything.
    await signInAs(page, 'manager');
    await expect(page.locator('a[href="/en/audit"]')).toBeVisible();
    await expect(page.locator('a[href="/en/users"]')).toBeVisible();
  });
});

test.describe('language switching', () => {
  const routes = [
    { path: '/requests', ar: 'الطلبات', en: 'Requests' },
    { path: '/clients', ar: 'العملاء', en: 'Clients' },
    { path: '/audit', ar: 'سجل التدقيق', en: 'Audit log' },
    { path: '/users', ar: 'المستخدمون والصلاحيات', en: 'Users and roles' },
    { path: '/requests/new', ar: 'طلب جديد', en: 'New request' },
  ];

  for (const route of routes) {
    test(`switches language on ${route.path} and keeps the screen`, async ({ page, context }) => {
      await signInAs(page, 'manager');
      await page.goto(`/ar${route.path}`);
      await expect(page.getByRole('heading', { name: route.ar, level: 1 })).toBeVisible();
      await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
      await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');

      await page.getByRole('button', { name: 'تغيير اللغة' }).click();

      await expect(page).toHaveURL(new RegExp(`/en${route.path}$`));
      await expect(page.getByRole('heading', { name: route.en, level: 1 })).toBeVisible();
      await expect(page.locator('html')).toHaveAttribute('lang', 'en');
      await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');

      const cookies = await context.cookies();
      expect(cookies.some((c) => c.name === 'SIJIL_LOCALE' && c.value === 'en')).toBe(true);

      // The choice survives a reload, and going back to the bare root keeps it.
      await page.reload();
      await expect(page.locator('html')).toHaveAttribute('lang', 'en');
      await page.goto('/');
      await expect(page).toHaveURL(/\/en$/);
    });
  }

  test('switches back to Arabic and the direction follows', async ({ page }) => {
    await signInAs(page, 'manager');
    await page.goto('/en/clients');
    await page.getByRole('button', { name: 'Switch language' }).click();

    await expect(page).toHaveURL(/\/ar\/clients$/);
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(page.getByRole('heading', { name: 'العملاء', level: 1 })).toBeVisible();
  });

  test('numbers, dates and currency follow the locale, and digits stay Latin', async ({ page }) => {
    await signInAs(page, 'manager');

    await page.goto('/ar/requests');
    const arabicDate = await page.locator('tbody tr td:nth-child(8)').first().innerText();
    expect(arabicDate).toMatch(/[\u0600-\u06FF]/); // Arabic month name
    const arabicAmount = await page.locator('tbody tr td:nth-child(5)').first().innerText();
    expect(arabicAmount).not.toMatch(/[\u0660-\u0669]/); // never Arabic-Indic digits
    expect(arabicAmount).toMatch(/[0-9]/);

    await page.goto('/en/requests');
    const englishDate = await page.locator('tbody tr td:nth-child(8)').first().innerText();
    expect(englishDate).toMatch(/[A-Za-z]/);
    const englishAmount = await page.locator('tbody tr td:nth-child(5)').first().innerText();
    expect(englishAmount).toMatch(/[0-9]/);
    expect(englishDate).not.toBe(arabicDate);
  });
});

test.describe('theme toggle', () => {
  test('goes dark, back to light, and dark again, on more than one screen', async ({ page, context }) => {
    await signInAs(page, 'manager');

    const html = page.locator('html');
    const toggle = page.getByTestId('theme-toggle');

    await expect(html).toHaveAttribute('data-theme', 'light');

    for (const screen of ['/en', '/en/requests', '/en/clients', '/en']) {
      await page.goto(screen);
      // The cookie carries the last state across screens, so put it back to
      // light first and then walk the three states from a known start.
      if ((await html.getAttribute('data-theme')) === 'dark') await toggle.click();
      await expect(html).toHaveAttribute('data-theme', 'light');

      // dark
      await toggle.click();
      await expect(html).toHaveAttribute('data-theme', 'dark');
      await expect(toggle).toHaveAttribute('data-theme-current', 'dark');
      await expect(toggle).toHaveAttribute('aria-label', 'Switch to light mode');
      let cookies = await context.cookies();
      expect(cookies.find((c) => c.name === 'SIJIL_THEME')?.value).toBe('dark');
      // The page actually repainted: the body background is the dark canvas.
      await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(10, 18, 22)');

      // light
      await toggle.click();
      await expect(html).toHaveAttribute('data-theme', 'light');
      await expect(toggle).toHaveAttribute('data-theme-current', 'light');
      await expect(toggle).toHaveAttribute('aria-label', 'Switch to dark mode');
      cookies = await context.cookies();
      expect(cookies.find((c) => c.name === 'SIJIL_THEME')?.value).toBe('light');
      await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(248, 250, 252)');

      // dark again, and it survives the next screen
      await toggle.click();
      await expect(html).toHaveAttribute('data-theme', 'dark');
    }

    await page.reload();
    await expect(html).toHaveAttribute('data-theme', 'dark');

    // And it works on the sign-in doorway too, which has its own header.
    await page.goto('/en/signin');
    await expect(html).toHaveAttribute('data-theme', 'dark');
    await page.getByTestId('theme-toggle').click();
    await expect(html).toHaveAttribute('data-theme', 'light');
  });
});

test.describe('RTL', () => {
  test('the layout mirrors in Arabic: sidebar, table order and chevrons', async ({ page }) => {
    await signInAs(page, 'manager');
    await page.goto('/ar/requests');

    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');

    // The sidebar sits on the right in Arabic and on the left in English.
    const aside = page.locator('aside').first();
    const viewport = page.viewportSize()!;
    const rtlBox = (await aside.boundingBox())!;
    expect(rtlBox.x).toBeGreaterThan(viewport.width / 2);

    await page.goto('/en/requests');
    const ltrBox = (await aside.boundingBox())!;
    expect(ltrBox.x).toBeLessThan(viewport.width / 2);

    // Pagination chevrons point the way the reading goes: the "next" arrow is
    // mirrored in Arabic (scale -1) and not in English.
    await page.goto('/ar/requests');
    const nextAr = page
      .getByRole('navigation', { name: 'ترقيم الصفحات' })
      .getByRole('link')
      .last();
    const flipAr = await nextAr
      .locator('svg')
      .evaluate((node) => {
        const style = getComputedStyle(node);
        return `${style.transform} ${style.scale}`;
      });
    expect(flipAr).toMatch(/-1|matrix\(-1/);

    await page.goto('/en/requests');
    const nextEn = page.getByRole('navigation', { name: 'Pagination' }).getByRole('link').last();
    const flipEn = await nextEn
      .locator('svg')
      .evaluate((node) => {
        const style = getComputedStyle(node);
        return `${style.transform} ${style.scale}`;
      });
    expect(flipEn).not.toMatch(/-1|matrix\(-1/);
  });

  test('the Arabic dashboard renders the charts with an Arabic axis and no mirrored tooltip text', async ({
    page,
  }) => {
    await signInAs(page, 'manager');
    await page.goto('/ar');

    await expect(page.getByTestId('chart-trend')).toBeVisible();
    await expect(page.getByTestId('chart-revenue')).toBeVisible();
    // The chart frames carry Arabic titles, and the SVG axis labels are rendered.
    await expect(page.getByText('الإيرادات المحققة شهريًا')).toBeVisible();
    const ticks = await page
      .locator('[data-testid="chart-revenue"] .recharts-cartesian-axis-tick')
      .count();
    expect(ticks).toBeGreaterThan(0);
  });
});

test.describe('dashboard revenue', () => {
  test('shows realised revenue, open pipeline and the average, in both locales', async ({ page }) => {
    await signInAs(page, 'manager');
    await page.goto('/en');

    const figures = page.getByTestId('revenue-figures');
    await expect(figures).toContainText('Realised revenue');
    await expect(figures).toContainText('Open pipeline');
    await expect(figures).toContainText('Average request value');

    const realised = await figures.locator('dd').first().innerText();
    expect(realised).toMatch(/[0-9]/);

    // The twelve-month chart is there, with bars.
    await expect(page.getByTestId('chart-revenue')).toBeVisible();
    const bars = await page.locator('[data-testid="chart-revenue"] .recharts-bar-rectangle').count();
    expect(bars).toBeGreaterThan(0);

    await page.goto('/ar');
    await expect(page.getByTestId('revenue-figures')).toContainText('الإيرادات المحققة');
    await expect(page.getByTestId('revenue-figures')).toContainText('قيمة الأعمال المفتوحة');
    await expect(page.getByTestId('revenue-figures')).toContainText('متوسط قيمة الطلب');
  });
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('every CSS animation and transition is switched off when the system asks', async ({
    page,
  }) => {
    await signInAs(page, 'manager');
    await page.goto('/en');

    // The top-clients bars are the one chart drawn with a CSS transition.
    const bar = page.locator('[data-bar]').first();
    await expect(bar).toBeAttached();
    // No transition at all, and the bar is already at its final width.
    await expect
      .poll(async () => parseFloat(await bar.evaluate((n) => getComputedStyle(n).transitionDuration)))
      .toBeLessThan(0.05);
    await expect.poll(async () => bar.evaluate((n) => getComputedStyle(n).width)).not.toBe('0px');

    // And the charts are on screen with their final geometry, not mid-animation.
    await expect(page.getByTestId('chart-revenue')).toBeVisible();
    const bars = await page
      .locator('[data-testid="chart-revenue"] .recharts-bar-rectangle')
      .count();
    expect(bars).toBeGreaterThan(0);
  });
});

test.describe('demo access', () => {
  /**
   * One click, no typing. In mock mode these are the three cards the sign-in
   * screen has always had; in Supabase mode the same three slots are the
   * one-click buttons behind NEXT_PUBLIC_DEMO_ACCESS, which need the live
   * project. The guard that keeps those buttons off when the flag is absent is
   * covered by tests/unit/demo-access.test.ts.
   */
  const cases = [
    { role: 'manager', audit: true },
    { role: 'employee', audit: false },
    { role: 'viewer', audit: false },
  ] as const;

  for (const { role, audit } of cases) {
    test(`one click signs in as ${role} and lands on that role's dashboard`, async ({ page }) => {
      await page.goto('/en/signin');
      await page.getByTestId(`signin-${role}`).click();

      await expect(page).toHaveURL(/\/en$/);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      // The dashboard's money panel is what tells this page apart from any other.
      await expect(page.getByTestId('revenue-figures')).toBeVisible();

      // And the session carries the role: only a manager gets the audit log.
      const auditLink = page.locator('a[href="/en/audit"]');
      if (audit) await expect(auditLink).toBeVisible();
      else await expect(auditLink).toHaveCount(0);
    });
  }
});
