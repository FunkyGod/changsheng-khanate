// Check #tower-panel geometry: does it cover P05's tap point while open?
import { chromium } from 'playwright-core';
import { startStaticServer } from './lib/session.mjs';
const RUN = process.argv[2];
const CHROME = (process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe');
const server = await startStaticServer(RUN);
const browser = await chromium.launch({ executablePath: CHROME, args: ['--use-gl=swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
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
const pt = id => page.evaluate(pid => { const d = window.__gameTest.view().disks.find(d => d.id === pid); const r = document.getElementById('stage').getBoundingClientRect(); return { x: r.left + d.x, y: r.top + d.y }; }, id);
await page.tap('.build-card[data-unit="v2_crossbow"]');
let p = await pt('P01'); await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(200);
p = await pt('P02'); await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(200);
p = await pt('P01'); await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(200); // open panel
const geom = await page.evaluate(() => {
  const panel = document.getElementById('tower-panel');
  const pr = panel.getBoundingClientRect();
  const d = window.__gameTest.view().disks.find(d => d.id === 'P05');
  const sr = document.getElementById('stage').getBoundingClientRect();
  const px = sr.left + d.x, py = sr.top + d.y;
  return { panelRect: { x: pr.x, y: pr.y, w: pr.width, h: pr.height, bottom: pr.bottom, right: pr.right }, p05: { px, py }, coversP05: pr.x <= px && px <= pr.right && pr.y <= py && py <= pr.bottom, elementAtP05: (() => { const el = document.elementFromPoint(px, py); return el ? (el.id || el.className || el.tagName) : 'null'; })() };
});
console.log('panel geometry:', JSON.stringify(geom, null, 1));
await page.screenshot({ path: RUN + '/capture/panel_open_390.png' });
await browser.close();
await server.close();
