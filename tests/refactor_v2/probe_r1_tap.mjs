// Decisive: what element receives taps at the visible build-card location in R1 @360x640?
import { chromium } from 'playwright-core';
import { startStaticServer } from './lib/session.mjs';
const RUN = process.argv[2];
const CHROME = (process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe');
const server = await startStaticServer(RUN);
const browser = await chromium.launch({ executablePath: CHROME, args: ['--use-gl=swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const page = await ctx.newPage();
await page.goto(server.url, { waitUntil: 'networkidle' });
await page.waitForFunction(() => window.__gameTest && window.__gameTest.app);
await page.evaluate(() => localStorage.clear());
await page.reload({ waitUntil: 'networkidle' });
await page.waitForFunction(() => window.__gameTest && window.__gameTest.app);
await page.tap('#btn-start'); await page.waitForSelector('#screen-select:not(.hidden)');
await page.tap('[data-action="enter-lv01"]');
await page.waitForFunction(() => window.__gameTest.app.battle);
await page.waitForTimeout(700);
const probe = await page.evaluate(() => {
  const card = document.querySelector('.build-card[data-unit="v2_crossbow"]');
  const r = card.getBoundingClientRect();
  const cx = r.x + r.width / 2, cy = r.y + r.height / 2;
  const at = document.elementFromPoint(cx, cy);
  const stage = document.getElementById('stage').getBoundingClientRect();
  return { cardRect: { x: r.x, y: r.y, w: r.width, h: r.height, bottom: r.bottom }, center: { cx, cy }, hit: at ? (at.id || at.className || at.tagName) : 'null', stageRect: { y: stage.y, bottom: stage.bottom, h: stage.height }, scrollY: scrollY, visualViewport: { h: visualViewport.height, offsetTop: visualViewport.offsetTop } };
});
console.log('probe:', JSON.stringify(probe, null, 1));
// real tap at card center
await page.touchscreen.tap(probe.center.cx, probe.center.cy);
await page.waitForTimeout(250);
console.log('selectedUnit after card-center tap:', await page.evaluate(() => window.__gameTest.app.selectedUnit));
// tap again to confirm toggle
await page.touchscreen.tap(probe.center.cx, probe.center.cy);
await page.waitForTimeout(250);
console.log('after 2nd tap (toggle off):', await page.evaluate(() => window.__gameTest.app.selectedUnit));
await page.screenshot({ path: RUN + '/capture/r1_tap_probe.png' });
await browser.close();
await server.close();
