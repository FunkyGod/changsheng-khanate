// Confirm: card stays selected after build; second pad builds without re-tapping card.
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
await page.waitForTimeout(800);
const pt = id => page.evaluate(pid => { const d = window.__gameTest.view().disks.find(d => d.id === pid); const r = document.getElementById('stage').getBoundingClientRect(); return { x: r.left + d.x, y: r.top + d.y }; }, id);

await page.tap('.build-card[data-unit="v2_crossbow"]');
console.log('selected after card tap:', await page.evaluate(() => window.__gameTest.app.selectedUnit));
let p = await pt('P01'); await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(250);
console.log('after P01 build: gold', await page.evaluate(() => window.__gameTest.state().gold), '| selectedUnit still:', await page.evaluate(() => window.__gameTest.app.selectedUnit), '| towers:', await page.evaluate(() => window.__gameTest.app.battle.towers.length));
// WITHOUT re-tapping card, tap P02
p = await pt('P02'); await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(250);
console.log('after P02 tap (no re-select): gold', await page.evaluate(() => window.__gameTest.state().gold), '| towers:', await page.evaluate(() => window.__gameTest.app.battle.towers.map(t => t.padId)));
// toggle off then on again
await page.tap('.build-card[data-unit="v2_crossbow"]');
console.log('after re-tap card (toggle off):', await page.evaluate(() => window.__gameTest.app.selectedUnit));
await page.tap('.build-card[data-unit="v2_crossbow"]');
console.log('after third tap (toggle on):', await page.evaluate(() => window.__gameTest.app.selectedUnit));
p = await pt('P05'); await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(250);
console.log('after P05: gold', await page.evaluate(() => window.__gameTest.state().gold), '| towers:', await page.evaluate(() => window.__gameTest.app.battle.towers.map(t => t.padId)));
await browser.close();
await server.close();
