// Repro: why does build P05 (or any 3rd tower) silently fail with sufficient gold?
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
const st = () => page.evaluate(() => ({ sel: window.__gameTest.app.selectedUnit, tower: window.__gameTest.app.selectedTower, gold: window.__gameTest.state().gold, towers: window.__gameTest.app.battle.towers.map(t => t.padId), lastTap: window.__gameTest.app.lastTap || window.__lastTap || null }));
// build P01, P02 via real touch (selection persists)
await page.tap('.build-card[data-unit="v2_crossbow"]');
await page.touchscreen.tap(...Object.values(await pt('P01'))); await page.waitForTimeout(200);
await page.touchscreen.tap(...Object.values(await pt('P02'))); await page.waitForTimeout(200);
console.log('after P01/P02:', JSON.stringify(await st()));
// now P05 with same selection state
await page.touchscreen.tap(...Object.values(await pt('P05'))); await page.waitForTimeout(250);
console.log('after P05 tap:', JSON.stringify(await st()));
// check toast presence and any reject log
const toasts = await page.evaluate(() => [...document.querySelectorAll('#stage div')].filter(d => d.style.position === 'absolute').map(d => d.textContent));
console.log('toasts:', toasts);
// direct API compare (read-only diagnostic of intent result): call engine build via UI? Use __gameTest.build (allowed? it's a test interface; but we avoid state-changing it — use only for diagnosis, then reset)
const direct = await page.evaluate(() => window.__gameTest.build('P05', 'v2_crossbow'));
console.log('direct engine build P05:', JSON.stringify(direct), 'gold after:', await page.evaluate(() => window.__gameTest.state().gold));
// what does handleStageTap log say?
const taplog = await page.evaluate(() => window.__lastTap || window.__gameTest.app.lastTap || null);
console.log('taplog:', JSON.stringify(taplog));
await browser.close();
await server.close();
