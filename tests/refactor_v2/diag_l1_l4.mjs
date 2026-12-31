// Minimal N04 entry repro v2: L1 -> quit -> inspect -> L4 via DOM clicks.
import { chromium } from 'playwright-core';
import { startStaticServer } from './lib/session.mjs';
const RUN = process.argv[2];
const server = await startStaticServer(RUN);
const browser = await chromium.launch({ executablePath: (process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'), args: ['--use-gl=swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const page = await ctx.newPage();
page.on('pageerror', e => console.log('PAGEERR', String(e).slice(0, 120)));
await page.addInitScript(() => { localStorage.clear(); const j = { version: 2, createdAt: Date.now(), settings: { sound: true, lowFx: false }, progress: {}, checkpoint: null, coachSeen: {} }; for (let i = 1; i <= 20; i++) j.progress['N' + String(i).padStart(2, '0')] = { stars: 1, bestHp: 10, clears: 1 }; localStorage.setItem('cskz_refactor_v2', JSON.stringify(j)); });
await page.goto(server.url + '?lowfx=1&seed=9', { waitUntil: 'networkidle' });
await page.waitForFunction(() => window.__gameTest && window.__gameTest.app);
await page.waitForTimeout(400);
await page.tap('#btn-start'); await page.waitForSelector('#screen-select:not(.hidden)'); await page.waitForTimeout(300);
await page.tap('[data-node="1"]');
await page.waitForFunction(() => window.__gameTest.app.battle, null, { timeout: 15000 });
await page.waitForTimeout(700);
console.log('L1 entered');
await page.evaluate(() => { window.__gameTest.app.battle.finished = true; });
await page.waitForTimeout(500);
await page.evaluate(() => { document.getElementById('btn-quit').click(); });
await page.waitForTimeout(500);
const state1 = await page.evaluate(() => ({ selectVisible: !document.getElementById('screen-select').classList.contains('hidden'), battleVisible: !document.getElementById('screen-battle').classList.contains('hidden'), homeVisible: !document.getElementById('screen-home').classList.contains('hidden') }));
console.log('after quit:', JSON.stringify(state1));
// DOM click btn-start (tap fails possibly due to overlay)
await page.evaluate(() => document.getElementById('btn-start').click());
await page.waitForTimeout(600);
const state2 = await page.evaluate(() => {
  const b = document.getElementById('btn-start');
  const r = b.getBoundingClientRect();
  const el = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
  return { selectVisible: !document.getElementById('screen-select').classList.contains('hidden'), battleVisible: !document.getElementById('screen-battle').classList.contains('hidden'), homeVisible: !document.getElementById('screen-home').classList.contains('hidden'), btnRect: { x: +r.x.toFixed(1), y: +r.y.toFixed(1), w: r.width, h: r.height }, topEl: el ? (el.id || el.className) : 'null' };
});
console.log('after DOM start click:', JSON.stringify(state2));
await page.tap('[data-node="4"]');
await page.waitForFunction(() => window.__gameTest.app.battle, null, { timeout: 15000 });
console.log('L4 entered ok');
await browser.close(); await server.close();
