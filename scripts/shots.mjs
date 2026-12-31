import { chromium } from 'playwright';
import fs from 'node:fs';

const BASE = 'http://localhost:3100';
const OUT = '/downloads/shots-final';
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });

async function session() {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    locale: 'ar-EG',
    deviceScaleFactor: 1,
  });
  return { context, page: await context.newPage() };
}

async function signIn(page, slot) {
  await page.goto(`${BASE}/ar/signin`);
  await page.getByTestId(`demo-access-${slot}`).click();
  await page.waitForURL(/\/ar$/);
  await page.waitForTimeout(400);
}

async function shot(page, name) {
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true });
  console.log('shot', name);
}

{
  const { context, page } = await session();
  await page.goto(`${BASE}/ar/signin`);
  await shot(page, '01-signin-ar');
  await context.close();
}

let requestHref = '';
{
  const { context, page } = await session();
  await signIn(page, 'manager');
  await shot(page, '02-dashboard-ar');
  await page.goto(`${BASE}/en`);
  await page.waitForTimeout(600);
  await shot(page, '03-dashboard-en');
  await page.goto(`${BASE}/ar/users`);
  await shot(page, '04-users-ar');
  await page.goto(`${BASE}/ar/audit`);
  await page.locator('details[data-testid^="audit-diff-"] summary').first().click();
  await page.waitForTimeout(400);
  await shot(page, '05-audit-ar-expanded');
  await page.goto(`${BASE}/ar/requests`);
  requestHref = await page.locator('tbody a[href*="/requests/"]').first().getAttribute('href');
  await shot(page, '09-requests-ar');
  await page.goto(`${BASE}/ar/clients`);
  await shot(page, '10-clients-ar');
  await context.close();
}

{
  const { context, page } = await session();
  await signIn(page, 'employee');
  await page.goto(`${BASE}${requestHref}`);
  await shot(page, '06-detail-employee-ar');
  await context.close();
}

{
  const { context, page } = await session();
  await signIn(page, 'viewer');
  await page.goto(`${BASE}${requestHref}`);
  await shot(page, '07-detail-viewer-ar');
  await page.goto(`${BASE}/ar`);
  await shot(page, '08-dashboard-viewer-ar');
  await context.close();
}

await browser.close();
console.log('done');
