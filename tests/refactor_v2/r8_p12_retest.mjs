// R8 P12 retest with correct sequencing: non-locked window + selectedUnit confirmed + __lastTap/toast evidence.
import { chromium } from 'playwright-core';
import { startStaticServer } from './lib/session.mjs';
const RUN = process.argv[2];
const server = await startStaticServer(RUN);
const browser = await chromium.launch({ executablePath: (process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'), args: ['--use-gl=swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const page = await ctx.newPage();
page.on('pageerror', e => console.log('PAGEERR', String(e).slice(0, 120)));
await page.addInitScript(() => { localStorage.clear(); const j = { version: 2, createdAt: Date.now(), settings: { sound: true, lowFx: false }, progress: {}, checkpoint: null, coachSeen: {}, progression: { gold: 0, silver: 0, tech: {}, heroes: {}, talents: {}, checkin: { lastDay: 0, streak: 0 }, lastTributeAt: 0 } }; for (let i = 1; i <= 20; i++) j.progress['N' + String(i).padStart(2, '0')] = { stars: 1, bestHp: 10, clears: 1 }; localStorage.setItem('cskz_refactor_v2', JSON.stringify(j)); });
await page.goto(server.url + '?seed=77', { waitUntil: 'networkidle' });
await page.waitForFunction(() => window.__gameTest && window.__gameTest.app);
await page.waitForTimeout(400);
await page.tap('#btn-start'); await page.waitForSelector('#screen-select:not(.hidden)'); await page.waitForTimeout(300);
await page.tap('[data-node="19"]');
await page.waitForFunction(() => window.__gameTest.app.battle);
await page.evaluate(() => { const b = window.__gameTest.app.battle; window.__ev = []; const orig = b.drainEvents.bind(b); b.drainEvents = () => { const o = orig(); window.__ev.push(...o); return o; }; });
await page.waitForTimeout(500);
const pt = id => page.evaluate(pid => { const d = window.__gameTest.view().disks.find(d => d.id === pid); const r = document.getElementById('stage').getBoundingClientRect(); return { x: r.left + d.x, y: r.top + d.y }; }, id);
const state = () => page.evaluate(() => {
  const b = window.__gameTest.app.battle;
  return { t: +b.time.toFixed(2), gold: b.gold, selUnit: window.__gameTest.app.selectedUnit, selTower: window.__gameTest.app.selectedTower, p12Locked: b.padLocked ? b.padLocked('P12') : null, padLockUntil: b.padLocks ? b.padLocks['P12'] || 0 : 0, stakeAt: b.envState ? b.envState.stakeAt : null };
});
const lastTap = () => page.evaluate(() => window.__lastTap || null);
const toasts = () => page.evaluate(() => [...document.querySelectorAll('#stage div')].filter(d => d.style.position === 'absolute' && d.textContent).map(d => d.textContent).slice(-3));

// dismiss coach, ensure nothing selected, build P12 in a non-locked window
for (let i = 0; i < 8; i++) { const cv = await page.evaluate(() => { const c = document.getElementById('coach-bar'); return c && !c.classList.contains('hidden'); }); if (!cv) break; await page.tap('#coach-ok').catch(() => {}); await page.waitForTimeout(150); }
console.log('initial:', JSON.stringify(await state()));
// wait for non-locked window (padLockUntil < time)
for (let i = 0; i < 30; i++) {
  const s = await state();
  if (!s.p12Locked) break;
  await page.waitForTimeout(400);
}
console.log('non-locked state:', JSON.stringify(await state()));
// select card (confirm toggle state)
await page.tap('.build-card[data-unit="v2_crossbow"]');
await page.waitForTimeout(200);
console.log('after card tap:', JSON.stringify(await state()));
// ensure no tower panel open
await page.evaluate(() => { window.__gameTest.app.selectedTower = null; const p = document.getElementById('tower-panel'); if (p) p.classList.add('hidden'); });
const p = await pt('P12');
await page.touchscreen.tap(p.x, p.y);
await page.waitForTimeout(300);
console.log('after P12 tap: state', JSON.stringify(await state()));
console.log('  __lastTap:', JSON.stringify(await lastTap()));
console.log('  toasts:', JSON.stringify(await toasts()));
// retry in case of lock; try up to 3 windows
for (let attempt = 0; attempt < 3; attempt++) {
  const s = await state();
  const built = await page.evaluate(() => window.__gameTest.app.battle.towers.some(t => t.padId === 'P12'));
  if (built) { console.log('P12 BUILT on attempt', attempt); break; }
  if (s.p12Locked) { console.log('attempt', attempt, 'locked, waiting...'); for (let i = 0; i < 20; i++) { const s2 = await state(); if (!s2.p12Locked) break; await page.waitForTimeout(400); } continue; }
  const sel = await state();
  if (sel.selUnit !== 'v2_crossbow') { await page.tap('.build-card[data-unit="v2_crossbow"]'); await page.waitForTimeout(200); }
  await page.evaluate(() => { window.__gameTest.app.selectedTower = null; });
  const p2 = await pt('P12'); await page.touchscreen.tap(p2.x, p2.y); await page.waitForTimeout(300);
  console.log('attempt', attempt, 'state', JSON.stringify(await state()), 'tap', JSON.stringify(await lastTap()), 'toasts', JSON.stringify(await toasts()));
}
const finalBuilt = await page.evaluate(() => window.__gameTest.app.battle.towers.filter(t => t.padId === 'P12').map(t => t.level));
console.log('P12 towers at end:', JSON.stringify(finalBuilt));
await browser.close(); await server.close();
