// R15 GLB hero/trebuchet no-error probe: play N01 GLB mode past hero unlock with a sapper built; watch pageerrors.
import { chromium } from 'playwright-core';
import { startStaticServer } from './lib/session.mjs';
const RUN = process.argv[2];
const server = await startStaticServer(RUN);
const browser = await chromium.launch({ executablePath: (process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'), args: ['--use-gl=swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const page = await ctx.newPage();
const errs = [];
page.on('pageerror', e => errs.push(String(e).slice(0, 140)));
await page.addInitScript(() => { localStorage.clear(); const j = { version: 2, createdAt: Date.now(), settings: { sound: true, lowFx: false }, progress: {}, checkpoint: null, coachSeen: {}, progression: { gold: 0, silver: 0, tech: {}, heroes: {}, talents: {}, checkin: { lastDay: 0, streak: 0 }, lastTributeAt: 0 } }; for (let i = 1; i <= 20; i++) j.progress['N' + String(i).padStart(2, '0')] = { stars: 1, bestHp: 10, clears: 1 }; localStorage.setItem('cskz_refactor_v2', JSON.stringify(j)); });
await page.goto(server.url + '?seed=7', { waitUntil: 'networkidle' });
await page.waitForFunction(() => window.__gameTest && window.__gameTest.app);
await page.waitForTimeout(400);
await page.tap('#btn-start'); await page.waitForSelector('#screen-select:not(.hidden)'); await page.waitForTimeout(300);
await page.tap('[data-node="1"]');
await page.waitForFunction(() => window.__gameTest.app.battle);
await page.waitForTimeout(600);
const pt = id => page.evaluate(pid => { const d = window.__gameTest.view().disks.find(d => d.id === pid); const r = document.getElementById('stage').getBoundingClientRect(); return d ? { x: r.left + d.x, y: r.top + d.y } : null; }, id);
// build crossbow + sapper (trebuchet) + crossbow
await page.tap('.build-card[data-unit="v2_crossbow"]');
let p = await pt('P01'); await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(200);
p = await pt('P02'); await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(200);
await page.tap('.build-card[data-unit="v2_sapper"]');
p = await pt('P05'); if (p) { await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(200); }
await page.evaluate(() => document.getElementById('btn-early').click());
const t0 = Date.now();
let heroSeen = false;
while (Date.now() - t0 < 8 * 60 * 1000) {
  const s = await page.evaluate(() => window.__gameTest.state());
  if (!s || s.finished || s.time > 60) break;
  const cv = await page.evaluate(() => { const c = document.getElementById('coach-bar'); return c && !c.classList.contains('hidden'); });
  if (cv) await page.tap('#coach-ok').catch(() => {});
  if (s.speed < 3) await page.evaluate(() => { window.__gameTest.app.battle.speed = 3; });
  const hb = await page.evaluate(() => { const b = document.querySelector('.hero-btn:not(.hidden)'); if (b) { b.click(); return true; } return false; });
  if (hb) heroSeen = true;
  await page.waitForTimeout(800);
}
console.log('GLB hero/treb probe: heroUnlocked+ultUsed:', heroSeen, '| pageerrors:', errs.length, JSON.stringify(errs.slice(0, 3)));
await browser.close(); await server.close();
