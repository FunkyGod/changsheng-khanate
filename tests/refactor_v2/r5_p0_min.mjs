// Minimal R5 P0: enter N01, build, select tower, check time advances.
import { chromium } from 'playwright-core';
import { startStaticServer } from './lib/session.mjs';
const RUN = process.argv[2];
const server = await startStaticServer(RUN);
const browser = await chromium.launch({ executablePath: (process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'), args: ['--use-gl=swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const page = await ctx.newPage();
page.on('pageerror', e => console.log('PAGEERR', String(e).slice(0, 120)));
page.on('crash', () => console.log('PAGE CRASHED'));
await page.goto(server.url + '?seed=5', { waitUntil: 'networkidle' });
await page.waitForFunction(() => window.__gameTest && window.__gameTest.app);
await page.evaluate(() => localStorage.clear());
await page.reload({ waitUntil: 'networkidle' });
await page.waitForFunction(() => window.__gameTest && window.__gameTest.app);
await page.tap('#btn-start'); await page.waitForSelector('#screen-select:not(.hidden)'); await page.waitForTimeout(300);
console.log('tapping [data-node=1]');
await page.tap('[data-node="1"]');
await page.waitForFunction(() => window.__gameTest.app.battle);
console.log('battle started');
await page.waitForTimeout(600);
const p = await page.evaluate(() => { const d = window.__gameTest.view().disks.find(d => d.id === 'P01'); const r = document.getElementById('stage').getBoundingClientRect(); return { x: r.left + d.x, y: r.top + d.y }; });
await page.tap('.build-card[data-unit="v2_crossbow"]');
console.log('card tapped');
await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(300);
console.log('P01 built, gold', await page.evaluate(() => window.__gameTest.state().gold));
// select tower
await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(300);
console.log('tower selected, panel open:', await page.evaluate(() => !document.getElementById('tower-panel').classList.contains('hidden')));
// dismiss coach
for (let i = 0; i < 10; i++) { const cv = await page.evaluate(() => { const c = document.getElementById('coach-bar'); return c && !c.classList.contains('hidden'); }); if (!cv) break; await page.tap('#coach-ok').catch(() => {}); await page.waitForTimeout(150); }
// early
await page.evaluate(() => { const b = window.__gameTest.app.battle; if (b.phase === 'prep') document.getElementById('btn-early').click(); }).catch(e => console.log('early err', String(e).slice(0, 80)));
await page.waitForTimeout(200);
const t1 = await page.evaluate(() => window.__gameTest.state().time);
await page.waitForTimeout(1500);
const t2 = await page.evaluate(() => window.__gameTest.state().time);
console.log('sim advancing:', t2 > t1, `(t ${t1.toFixed(2)} -> ${t2.toFixed(2)})`);
await browser.close(); await server.close();
