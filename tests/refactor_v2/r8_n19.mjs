// R8 N19: P11/P12 render/click/upgrade + no overlap; W15 split-route events (tran/water/raden/stakeLock/stealth).
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { startStaticServer } from './lib/session.mjs';

const RUN = process.argv[2];
const OUT = path.join(RUN, 'capture');
const CHROME = (process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe');
const server = await startStaticServer(RUN);
const browser = await chromium.launch({ executablePath: CHROME, args: ['--use-gl=swiftshader'] });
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

// --- P11/P12 geometry: render, clickability, overlap ---
const geom = await page.evaluate(() => {
  const v = window.__gameTest.view();
  const disks = (v.disks || []).filter(d => ['P11', 'P12'].includes(d.id));
  const sr = document.getElementById('stage').getBoundingClientRect();
  const out = [];
  for (const d of disks) {
    const cx = sr.left + d.x, cy = sr.top + d.y;
    const el = document.elementFromPoint(cx, cy);
    out.push({ id: d.id, cx: +cx.toFixed(1), cy: +cy.toFixed(1), inViewport: cx >= 0 && cx <= innerWidth && cy >= 0 && cy <= innerHeight, topEl: el ? (el.id || el.className || el.tagName) : 'null' });
  }
  // overlap between P11/P12 and other pads (44px touch zones)
  const all = v.disks || [];
  for (const d of disks) {
    for (const o of all) {
      if (o.id === d.id) continue;
      const dist = Math.hypot(d.x - o.x, d.y - o.y);
      if (dist < 44) out.push({ overlapWarning: d.id + ' vs ' + o.id, dist: +dist.toFixed(1) });
    }
  }
  return out;
});
console.log('P11/P12 geom:', JSON.stringify(geom));
// build + upgrade on P11/P12 via real taps (normal funds: N19 startGold is large)
const pt = id => page.evaluate(pid => { const d = window.__gameTest.view().disks.find(d => d.id === pid); const r = document.getElementById('stage').getBoundingClientRect(); return { x: r.left + d.x, y: r.top + d.y }; }, id);
for (const pad of ['P11', 'P12']) {
  const g = await page.evaluate(() => window.__gameTest.state().gold);
  if (g < 60) break;
  await page.tap('.build-card[data-unit="v2_crossbow"]').catch(() => {});
  const p = await pt(pad); await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(200);
}
const built = await page.evaluate(() => window.__gameTest.app.battle.towers.map(t => t.padId));
console.log('built on P11/P12:', JSON.stringify(built));
// upgrade P11 twice via real panel
for (let lv = 0; lv < 2; lv++) {
  const p = await pt('P11'); await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(200);
  await page.evaluate(() => { const u = document.getElementById('tp-up'); if (u && !u.disabled) u.click(); });
  await page.waitForTimeout(200);
  await page.evaluate(() => { const c = document.getElementById('tp-close'); if (c) c.click(); });
  await page.waitForTimeout(150);
}
const p11lv = await page.evaluate(() => { const t = window.__gameTest.app.battle.towers.find(t => t.padId === 'P11'); return t ? t.level : null; });
console.log('P11 level after 2 upgrades:', p11lv);
await page.screenshot({ path: path.join(OUT, 'r8_n19_p11p12.png') });

// --- jump to W14 prep (read-only), early, run W15, capture split events ---
await page.evaluate(() => { const b = window.__gameTest.app.battle; while (b.waveIdx < 13) b.startPrep(); });
await page.evaluate(() => document.getElementById('btn-early').click());
const dismissCoach = async () => { const v = await page.evaluate(() => { const c = document.getElementById('coach-bar'); return c && !c.classList.contains('hidden'); }); if (v) { await page.tap('#coach-ok').catch(() => {}); await page.waitForTimeout(120); } };
const t0 = Date.now();
while (Date.now() - t0 < 12 * 60 * 1000) {
  const s = await page.evaluate(() => window.__gameTest.state());
  if (!s || s.finished || s.time > 40) break;
  await dismissCoach();
  if (s.speed < 3) await page.evaluate(() => { window.__gameTest.app.battle.speed = 3; });
  await page.waitForTimeout(700);
}
const all = await page.evaluate(() => window.__ev || []);
const envEvs = all.filter(e => /env|stake|stealth|route|water|tran|raden|split/i.test(e.type) || /stake|stealth|water|tran|raden/i.test(JSON.stringify(e)));
const out = { geom, built, p11lv, envEventKinds: [...new Set(all.filter(e => /env/i.test(e.type)).map(e => e.type + ':' + (e.kind || e.env || '')))], waveReached: await page.evaluate(() => window.__gameTest.state().wave), sample: envEvs.slice(0, 15) };
fs.writeFileSync(path.join(OUT, 'r8_n19_split.json'), JSON.stringify(out, null, 2));
console.log('W15 env events:', JSON.stringify(out.envEventKinds), '| wave:', out.waveReached);
await browser.close(); await server.close();
