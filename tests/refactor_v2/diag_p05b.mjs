// Repro run-condition build failure: two towers + panel open/upgrade/close, then P05 build, reading __lastTap each step.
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
const tap = async id => { const p = await pt(id); await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(200); return page.evaluate(() => ({ tap: window.__lastTap, gold: window.__gameTest.state().gold, sel: window.__gameTest.app.selectedUnit, selTower: window.__gameTest.app.selectedTower })); };
await page.tap('.build-card[data-unit="v2_crossbow"]');
console.log('P01:', JSON.stringify((await tap('P01')).tap.action), 'gold', (await page.evaluate(() => window.__gameTest.state().gold)));
console.log('P02:', JSON.stringify((await tap('P02')).tap.action));
// simulate run: open P01 panel, close via tp-close
console.log('open P01 panel:', JSON.stringify((await tap('P01')).tap.action));
const panelState = await page.evaluate(() => ({ selTower: window.__gameTest.app.selectedTower, panelHidden: document.getElementById('tower-panel').classList.contains('hidden') }));
console.log('panel state:', JSON.stringify(panelState));
await page.tap('#tp-close'); await page.waitForTimeout(200);
console.log('after tp-close: selTower', await page.evaluate(() => window.__gameTest.app.selectedTower), 'panelHidden', await page.evaluate(() => document.getElementById('tower-panel').classList.contains('hidden')), 'selUnit', await page.evaluate(() => window.__gameTest.app.selectedUnit));
// give gold for third tower (diagnostic only; not part of acceptance) — no: use real remaining gold (120-60=60?) we spent 120, have 120, enough for one more crossbow(60)
console.log('P05 build attempt:', JSON.stringify(await tap('P05')));
await browser.close();
await server.close();
