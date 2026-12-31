/**
 * Captures every screen in both themes and both locales, and checks each one for
 * horizontal overflow and console errors while it is on screen.
 *
 * Run it against a built app with the demo buttons on:
 * `NEXT_PUBLIC_DEMO_ACCESS=1 npm start &` then `node scripts/shots3.mjs`. The
 * screenshots land in /downloads/shots-v2.
 */
import { chromium } from 'playwright';
import fs from 'node:fs';

const BASE = 'http://localhost:3100';
const OUT = '/downloads/shots-v2';
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });

const report = [];

async function run({ locale, theme, width = 1440, height = 1000 }) {
  const context = await browser.newContext({
    viewport: { width, height },
    locale: locale === 'ar' ? 'ar-EG' : 'en-GB',
  });
  await context.addCookies([
    { name: 'SIJIL_THEME', value: theme, url: BASE },
    { name: 'SIJIL_LOCALE', value: locale, url: BASE },
  ]);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text().slice(0, 200));
  });

  await page.goto(`${BASE}/${locale}/signin`);
  await page.getByTestId('demo-access-manager').click();
  await page.waitForURL(new RegExp(`/${locale}$`));
  await page.waitForTimeout(700);

  const tag = `${locale}-${theme}${width < 800 ? '-mobile' : ''}`;
  const screens = [
    ['signin', `/${locale}/signin`],
    ['dashboard', `/${locale}`],
    ['requests', `/${locale}/requests`],
    ['clients', `/${locale}/clients`],
    ['audit', `/${locale}/audit`],
    ['users', `/${locale}/users`],
    ['new-request', `/${locale}/requests/new`],
  ];

  for (const [name, path] of screens) {
    await page.goto(`${BASE}${path}`);
    await page.waitForTimeout(900);
    await page.screenshot({ path: `${OUT}/${tag}-${name}.png`, fullPage: true });

    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      dir: document.documentElement.dir,
      lang: document.documentElement.lang,
      theme: document.documentElement.dataset.theme,
    }));
    report.push({
      tag,
      name,
      path,
      overflowX: overflow.scrollWidth > overflow.clientWidth + 1,
      width: overflow.clientWidth,
      scrollWidth: overflow.scrollWidth,
      dir: overflow.dir,
      lang: overflow.lang,
      theme: overflow.theme,
    });
  }

  // The detail page of the first request, and its edit form.
  await page.goto(`${BASE}/${locale}/requests`);
  await page.locator('tbody tr').first().getByRole('link').first().click();
  await page.waitForURL(/\/requests\/[0-9a-f-]{36}$/);
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${OUT}/${tag}-detail.png`, fullPage: true });
  const detailUrl = page.url();

  await page.goto(`${detailUrl}/edit`);
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${OUT}/${tag}-edit.png`, fullPage: true });

  // The not-found screen, which renders outside the locale layout.
  await page.goto(`${BASE}/${locale}/requests/00000000-0000-4000-a000-000000000000`);
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${OUT}/${tag}-not-found.png` });

  // Header close-up: the lockup at its real size, in this theme and locale.
  await page.goto(`${BASE}/${locale}`);
  await page.waitForTimeout(600);
  const header = await page.locator('header').first().boundingBox();
  if (header) {
    await page.screenshot({
      path: `${OUT}/${tag}-header.png`,
      clip: { x: 0, y: 0, width: Math.min(720, header.width), height: 64 },
    });
  }

  if (errors.length) report.push({ tag, name: 'console', errors: [...new Set(errors)] });
  await context.close();
}

for (const locale of ['ar', 'en']) {
  for (const theme of ['light', 'dark']) {
    await run({ locale, theme });
  }
}

// Narrow screens: the layout has to hold at 390px in both themes.
for (const theme of ['light', 'dark']) {
  await run({ locale: 'ar', theme, width: 390, height: 844 });
}

await browser.close();

fs.writeFileSync(`${OUT}/report.json`, JSON.stringify(report, null, 2));
const overflows = report.filter((entry) => entry.overflowX);
const consoles = report.filter((entry) => entry.errors);
console.log(`screens: ${report.filter((entry) => entry.name !== 'console').length}`);
console.log(`horizontal overflow: ${overflows.length}`);
for (const entry of overflows) console.log('  overflow', entry.tag, entry.name, entry.scrollWidth, '>', entry.width);
console.log(`console errors: ${consoles.length}`);
for (const entry of consoles) console.log('  error', entry.tag, JSON.stringify(entry.errors));
