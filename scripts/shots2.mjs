import { chromium } from 'playwright';
const BASE = 'http://localhost:3100';
const OUT = '/downloads/shots-final';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });

async function run(slot, fn) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: 'ar-EG' });
  const page = await context.newPage();
  await page.goto(`${BASE}/ar/signin`);
  await page.getByTestId(`demo-access-${slot}`).click();
  await page.waitForURL(/\/ar$/);
  await page.waitForTimeout(600);
  await fn(page);
  await context.close();
}

await run('manager', async (page) => {
  await page.screenshot({ path: `${OUT}/02-dashboard-ar.png`, fullPage: true });
  await page.goto(`${BASE}/en`);
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${OUT}/03-dashboard-en.png`, fullPage: true });
});
await run('viewer', async (page) => {
  await page.screenshot({ path: `${OUT}/08-dashboard-viewer-ar.png`, fullPage: true });
});
await browser.close();
console.log('reshot dashboards');
