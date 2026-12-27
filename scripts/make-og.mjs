// Renders public/og.png (1200x630) and the icons from tools/og.html. Needs Google Chrome installed.
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const server = await createServer({ configFile: false, logLevel: 'error', server: { port: 5197 } });
await server.listen();
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
  await page.goto(`${server.resolvedUrls.local[0]}tools/og.html`);
  await page.waitForSelector('[data-ready]');
  await page.locator('#og').screenshot({ path: 'public/og.png' });
  await page.locator('#icon').screenshot({ path: 'public/apple-touch-icon.png' });
  await page.locator('#icon').screenshot({ path: 'public/favicon.png' });
  console.log('public/og.png, apple-touch-icon.png, favicon.png written');
} finally {
  await browser.close();
  await server.close();
}
