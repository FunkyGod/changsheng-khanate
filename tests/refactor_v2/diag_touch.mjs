// Diagnostic: why do real touch taps on pads/cards/panel not reach the game?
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
await page.evaluate(() => {
  window.__taps = [];
  document.getElementById('stage').addEventListener('pointerdown', e => window.__taps.push({ kind: 'pointerdown', type: e.pointerType, x: e.clientX, y: e.clientY, ts: Date.now() }), true);
  document.getElementById('stage').addEventListener('touchstart', e => window.__taps.push({ kind: 'touchstart', touches: e.touches.length }), true);
  document.getElementById('stage').addEventListener('click', e => window.__taps.push({ kind: 'click', x: e.clientX, y: e.clientY }), true);
});
await page.tap('#btn-start');
await page.waitForSelector('#screen-select:not(.hidden)');
await page.tap('[data-action="enter-lv01"]');
await page.waitForFunction(() => window.__gameTest.app.battle);
await page.waitForTimeout(1500);
const disks = await page.evaluate(() => (window.__gameTest.view().disks || []).map(d => ({ id: d.id, x: d.x, y: d.y })));
const stageRect = await page.evaluate(() => { const r = document.getElementById('stage').getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
console.log('disks (view-local):', JSON.stringify(disks.slice(0, 3)));
console.log('stageRect:', JSON.stringify(stageRect));

// attempt 1: touchscreen.tap on P01 client coords
const p01 = disks.find(d => d.id === 'P01');
const cx = stageRect.x + p01.x, cy = stageRect.y + p01.y;
await page.touchscreen.tap(cx, cy);
await page.waitForTimeout(300);
console.log('after touchscreen.tap P01:', JSON.stringify(await page.evaluate(() => window.__taps)));
console.log('selectedUnit after:', await page.evaluate(() => window.__gameTest.app.selectedUnit));

// attempt 2: real mouse click at same coords
await page.touchscreen.tap(100, 300);
await page.waitForTimeout(300);
await page.mouse.click(cx, cy);
await page.waitForTimeout(300);
console.log('after mouse.click:', JSON.stringify(await page.evaluate(() => window.__taps)));
console.log('selectedUnit after mouse:', await page.evaluate(() => window.__gameTest.app.selectedUnit));

// build via card then mouse-click pad
await page.tap('.build-card[data-unit="v2_crossbow"]');
await page.waitForTimeout(200);
console.log('card tap -> selectedUnit:', await page.evaluate(() => window.__gameTest.app.selectedUnit));
await page.mouse.click(cx, cy);
await page.waitForTimeout(300);
console.log('after build click, gold:', await page.evaluate(() => window.__gameTest.state().gold));
console.log('towers:', await page.evaluate(() => window.__gameTest.app.battle.towers.map(t => ({ uid: t.uid, pad: t.padId }))));
await browser.close();
await server.close();
