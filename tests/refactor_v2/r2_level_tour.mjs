// R2 level tour: N02-N20 initial audit via real UI (entry, road render, wave spawn, no-build fail, quit).
// Uses per-level: enter via [data-node=N], dismiss coach, early x1, wait for spawn events, verify
// road rendered (disks>0), then force-fail via leaks? No forcing — instead verify: preview events,
// first spawns, hp loss without towers, then quit to select. Records per-level pass/fail evidence.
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
let console_ = [], pageerrors = [];
page.on('console', m => { if (m.type() === 'error') console_.push(m.text()); });
page.on('pageerror', e => pageerrors.push(String(e)));

// seed unlock progress before app scripts run on every navigation
await page.addInitScript(() => {
  localStorage.clear();
  const j = { version: 2, createdAt: Date.now(), settings: { sound: true, lowFx: false }, progress: {}, checkpoint: null, coachSeen: {} };
  for (let i = 1; i <= 20; i++) j.progress['N' + String(i).padStart(2, '0')] = { stars: 1, bestHp: 10, clears: 1 };
  localStorage.setItem('cskz_refactor_v2', JSON.stringify(j));
});
await page.goto(server.url, { waitUntil: 'networkidle' });
await page.waitForFunction(() => window.__gameTest && window.__gameTest.app);
await page.waitForTimeout(400);
// belt-and-braces: if the save module cached DEFAULTS before our seed, re-seed and reload once
const seedOk = await page.evaluate(() => { const j = JSON.parse(localStorage.getItem('cskz_refactor_v2') || '{}'); return !!(j.progress && j.progress['N02']); });
if (!seedOk) {
  await page.evaluate(() => {
    const j = { version: 2, createdAt: Date.now(), settings: { sound: true, lowFx: false }, progress: {}, checkpoint: null, coachSeen: {} };
    for (let i = 1; i <= 20; i++) j.progress['N' + String(i).padStart(2, '0')] = { stars: 1, bestHp: 10, clears: 1 };
    localStorage.setItem('cskz_refactor_v2', JSON.stringify(j));
  });
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__gameTest && window.__gameTest.app);
  await page.waitForTimeout(400);
}

const results = [];
for (let n = 2; n <= 20; n++) {
  const rec = { node: n };
  try {
    await page.evaluate(() => { const b = window.__gameTest.app.battle; if (b) { window.__gameTest.app.running = false; } });
    await page.tap('#btn-start').catch(() => {});
    await page.waitForSelector('#screen-select:not(.hidden)', { timeout: 8000 });
    await page.waitForTimeout(300);
    const entry = await page.evaluate(nn => {
      const btn = document.querySelector(`[data-node="${nn}"]`);
      if (!btn) return { missing: true };
      return { disabled: btn.disabled, text: btn.textContent.slice(0, 30) };
    }, n);
    rec.entry = entry;
    if (entry.missing || entry.disabled) { rec.status = 'NOT_ACCESSIBLE'; results.push(rec); continue; }
    await page.tap(`[data-node="${n}"]`);
    await page.waitForFunction(() => window.__gameTest.app.battle, null, { timeout: 15000 });
    // read-only event tap
    await page.evaluate(() => {
      const b = window.__gameTest.app.battle; window.__ev = [];
      if (b && !b.__tapped) { b.__tapped = true; const orig = b.drainEvents.bind(b); b.drainEvents = () => { const o = orig(); window.__ev.push(...o); return o; }; }
    });
    await page.waitForTimeout(600);
    const geo = await page.evaluate(() => {
      const v = window.__gameTest.view();
      const lv = window.__gameTest.app.level;
      return { disks: (v.disks || []).length, levelName: lv?.level?.name, waves: lv?.waves?.length, roadSegs: lv?.road?.waypoints?.length, env: lv?.level?.env };
    });
    rec.geo = geo;
    // dismiss coach, press early once, observe spawns/leaks for up to 45s at 2x
    const cv = await page.evaluate(() => { const c = document.getElementById('coach-bar'); return c && !c.classList.contains('hidden'); });
    if (cv) { await page.tap('#coach-ok').catch(() => {}); await page.waitForTimeout(150); }
    await page.evaluate(() => { const b = window.__gameTest.app.battle; if (b) b.speed = 2; });
    await page.evaluate(() => document.getElementById('btn-early').click()).catch(() => {});
    const t0 = Date.now();
    while (Date.now() - t0 < 45000) {
      const s = await page.evaluate(() => window.__gameTest.state());
      if (!s || s.finished) break;
      const cv2 = await page.evaluate(() => { const c = document.getElementById('coach-bar'); return c && !c.classList.contains('hidden'); });
      if (cv2) { await page.tap('#coach-ok').catch(() => {}); }
      await page.waitForTimeout(1500);
    }
    const evs = await page.evaluate(() => window.__ev || []);
    const kinds = {}; for (const e of evs) kinds[e.type] = (kinds[e.type] || 0) + 1;
    rec.events = { total: evs.length, kinds, firstSpawn: evs.find(e => e.type === 'spawn')?.def, leaks: evs.filter(e => e.type === 'leak').length };
    const end = await page.evaluate(() => window.__gameTest.state());
    rec.end = end ? { wave: end.wave, hp: end.hp, gold: end.gold, finished: end.finished, result: end.result } : null;
    rec.screenshot = `r2_lv${String(n).padStart(2, '0')}.png`;
    await page.screenshot({ path: path.join(OUT, rec.screenshot) });
    // quit to select for next iteration via the real result modal buttons (onBattleEnd path)
    await page.evaluate(() => { const b = window.__gameTest.app.battle; if (b) { b.finished = true; b.result = { win: false, stars: 0, hp: 0, wave: 1, auditQuit: true }; } });
    await page.waitForTimeout(600);
    const quitClicked = await page.evaluate(() => { const q = document.getElementById('btn-quit'); if (q && q.getBoundingClientRect().width > 0) { q.click(); return true; } return false; });
    await page.waitForTimeout(600);
    if (!quitClicked) {
      await page.goto(server.url, { waitUntil: 'networkidle' });
      await page.waitForFunction(() => window.__gameTest && window.__gameTest.app);
    }
    await page.waitForTimeout(300);
    rec.status = 'OK';
  } catch (e) {
    rec.status = 'ERROR';
    rec.error = String(e).slice(0, 200);
    await page.screenshot({ path: path.join(OUT, `r2_lv${String(n).padStart(2, '0')}_err.png`) }).catch(() => {});
    await page.goto(server.url, { waitUntil: 'networkidle' }).catch(() => {});
    await page.waitForFunction(() => window.__gameTest && window.__gameTest.app).catch(() => {});
    await page.waitForTimeout(300);
  }
  results.push(rec);
  console.log('N' + String(n).padStart(2, '0'), rec.status, JSON.stringify(rec.geo?.levelName || ''), 'ev:', rec.events?.total, JSON.stringify(rec.events?.kinds || ''), 'end:', JSON.stringify(rec.end || ''));
  if (console_.length) { rec.consoleErrors = console_.slice(); console_ = []; }
  if (pageerrors.length) { rec.pageerrors = pageerrors.slice(); pageerrors = []; }
}
fs.writeFileSync(path.join(OUT, 'r2_level_tour.json'), JSON.stringify({ timestamp: new Date().toISOString(), results }, null, 2));
await browser.close();
await server.close();
console.log('written r2_level_tour.json');
