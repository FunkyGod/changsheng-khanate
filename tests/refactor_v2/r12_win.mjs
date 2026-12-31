// R12 win-attempt: real UI playthrough of a level (default N19) with normal funds at 3x lowfx.
// Adaptive strategy: build/upgrade towers each wave, early every wave, ult on CD. Records events + result.
// Usage: node r12_win.mjs <runDir> <node> [seed] [maxMin]
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { startStaticServer } from './lib/session.mjs';

const RUN = process.argv[2];
const NODE = +(process.argv[3] || 19);
const SEED = process.argv[4] || '101';
const MAXMIN = +(process.argv[5] || 60);
const OUT = path.join(RUN, 'capture');
const CHROME = (process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe');
const server = await startStaticServer(RUN);
const browser = await chromium.launch({ executablePath: CHROME, args: ['--use-gl=swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const page = await ctx.newPage();
page.on('pageerror', e => console.log('PAGEERR', String(e).slice(0, 120)));
await page.addInitScript(() => { localStorage.clear(); const j = { version: 2, createdAt: Date.now(), settings: { sound: true, lowFx: false }, progress: {}, checkpoint: null, coachSeen: {}, progression: { gold: 0, silver: 0, tech: {}, heroes: {}, talents: {}, checkin: { lastDay: 0, streak: 0 }, lastTributeAt: 0 } }; for (let i = 1; i <= 20; i++) j.progress['N' + String(i).padStart(2, '0')] = { stars: 1, bestHp: 10, clears: 1 }; localStorage.setItem('cskz_refactor_v2', JSON.stringify(j)); });
await page.goto(server.url + `?lowfx=1&seed=${SEED}`, { waitUntil: 'networkidle' });
await page.waitForFunction(() => window.__gameTest && window.__gameTest.app);
await page.waitForTimeout(400);
await page.tap('#btn-start'); await page.waitForSelector('#screen-select:not(.hidden)'); await page.waitForTimeout(300);
await page.tap(`[data-node="${NODE}"]`);
await page.waitForFunction(() => window.__gameTest.app.battle, null, { timeout: 20000 });
await page.evaluate(() => { const b = window.__gameTest.app.battle; window.__ev = []; const orig = b.drainEvents.bind(b); b.drainEvents = () => { const o = orig(); window.__ev.push(...o); return o; }; });
const pt = id => page.evaluate(pid => { const d = window.__gameTest.view().disks.find(d => d.id === pid); const r = document.getElementById('stage').getBoundingClientRect(); return d ? { x: r.left + d.x, y: r.top + d.y } : null; }, id);
const dismissCoach = async () => { const v = await page.evaluate(() => { const c = document.getElementById('coach-bar'); return c && !c.classList.contains('hidden'); }); if (v) { await page.tap('#coach-ok').catch(() => {}); await page.waitForTimeout(120); } };
const snap = () => page.evaluate(() => window.__gameTest.state());

const t0 = Date.now();
let lastWave = 0;
let towersBuilt = 0;
const PAD_ORDER = ['P10', 'P07', 'P05', 'P09', 'P04', 'P06', 'P01', 'P02', 'P08', 'P03', 'P11', 'P12', 'P01', 'P02', 'P05', 'P04', 'P06', 'P10', 'P03', 'P09'];
while (Date.now() - t0 < MAXMIN * 60 * 1000) {
  const s = await snap();
  if (!s || s.finished) break;
  await dismissCoach();
  if (s.paused) await page.evaluate(() => document.getElementById('btn-resume').click()).catch(() => {});
  if (s.speed < 3) await page.evaluate(() => { window.__gameTest.app.battle.speed = 3; });
  if (s.phase === 'prep') {
    // prep: build/upgrade aggressively BEFORE early; only early after first towers exist
    const usedNow = await page.evaluate(() => window.__gameTest.app.battle.towers.map(t => t.padId));
    if (usedNow.length === 0 && s.gold >= 60) {
      // fill several pads quickly
      for (let i = 0; i < 12; i++) {
        const s0 = await snap();
        if (s0.gold < 60) break;
        const u0 = await page.evaluate(() => window.__gameTest.app.battle.towers.map(t => t.padId));
        const free0 = PAD_ORDER.find(p => !u0.includes(p));
        if (!free0) break;
        const sel0 = await page.evaluate(() => window.__gameTest.app.selectedUnit);
        if (sel0 !== 'v2_crossbow') await page.tap('.build-card[data-unit="v2_crossbow"]').catch(() => {}); else await page.tap('.build-card[data-unit="v2_crossbow"]').catch(() => {});
        await dismissCoach();
        await page.evaluate(() => { window.__gameTest.app.selectedTower = null; });
        const p0 = await pt(free0);
        if (p0) { await page.touchscreen.tap(p0.x, p0.y); await page.waitForTimeout(200); }
      }
    } else if (s.gold >= 150) {
      // upgrade lowest
      const towers = await page.evaluate(() => window.__gameTest.app.battle.towers.map(t => ({ pad: t.padId, lv: t.level })));
      const target = (towers.find(t => t.lv < 3) || towers[0])?.pad;
      if (target) {
        const p = await pt(target);
        if (p) { await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(180); await dismissCoach(); }
        await page.evaluate(() => { const u = document.getElementById('tp-up'); if (u && !u.disabled) u.click(); }).catch(() => {});
        await page.waitForTimeout(150);
        await page.evaluate(() => { const c = document.getElementById('tp-close'); if (c) c.click(); }).catch(() => {});
        await page.waitForTimeout(120);
      }
    }
    // early only after we have at least 2 towers (so W1 has defense)
    const cnt = await page.evaluate(() => window.__gameTest.app.battle.towers.length);
    if (cnt >= 2) await page.evaluate(() => document.getElementById('btn-early').click()).catch(() => {});
    await page.waitForTimeout(250);
    continue;
  }
  if (s.wave !== lastWave) {
    lastWave = s.wave;
    // management: upgrade lowest tower if affordable; build next free pad if rich
    const used = await page.evaluate(() => window.__gameTest.app.battle.towers.map(t => t.padId));
    const towers = await page.evaluate(() => window.__gameTest.app.battle.towers.map(t => ({ pad: t.padId, lv: t.level })));
    if (s.gold >= 80 && towers.length) {
      const target = (towers.find(t => t.lv < 3) || towers[0]).pad;
      const p = await pt(target);
      if (p) { await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(180); await dismissCoach(); }
      await page.evaluate(() => { const u = document.getElementById('tp-up'); if (u && !u.disabled) u.click(); }).catch(() => {});
      await page.waitForTimeout(150);
      await page.evaluate(() => { const c = document.getElementById('tp-close'); if (c) c.click(); }).catch(() => {});
      await page.waitForTimeout(120);
    }
    const s2 = await snap();
    const used2 = await page.evaluate(() => window.__gameTest.app.battle.towers.map(t => t.padId));
    const free = PAD_ORDER.find(p => !used2.includes(p));
    if (s2.gold >= 60 && free) {
      const sel = await page.evaluate(() => window.__gameTest.app.selectedUnit);
      if (sel !== 'v2_crossbow') await page.tap('.build-card[data-unit="v2_crossbow"]').catch(() => {}); else await page.tap('.build-card[data-unit="v2_crossbow"]').catch(() => {});
      await dismissCoach();
      await page.evaluate(() => { window.__gameTest.app.selectedTower = null; });
      const p = await pt(free);
      if (p) { await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(180); towersBuilt++; }
    }
    const hero = await page.evaluate(() => { const b = document.querySelector('.hero-btn:not(.hidden)'); if (b) { b.click(); return true; } return false; });
    if (NODE === 19 && (s.wave === 14 || s.wave === 15)) await page.screenshot({ path: path.join(OUT, `r12_n19_w${s.wave}.png`) });
  }
  await page.waitForTimeout(900);
}
const all = await page.evaluate(() => window.__ev || []);
const end = await snap();
const kinds = {}; for (const e of all) kinds[e.type] = (kinds[e.type] || 0) + 1;
const envKinds = [...new Set(all.filter(e => /env/i.test(e.type)).map(e => (e.kind || e.env || e.type)))];
const out = { node: NODE, seed: SEED, end: end ? { win: end.result?.win, stars: end.result?.stars, wave: end.wave, hp: end.hp, gold: end.gold, time: +end.time.toFixed(1) } : null, kinds, envKinds, bossEvents: all.filter(e => /boss/i.test(e.type)).map(e => ({ type: e.type, t: +e.t.toFixed(2), skill: e.skill, phase: e.phase, def: e.def })), towersBuilt, goldIn: all.filter(e => e.type === 'goldIn').reduce((m, e) => ((m[e.kind] = (m[e.kind] || 0) + e.amount), m), {}) };
fs.writeFileSync(path.join(OUT, `r12_n${NODE}_win.json`), JSON.stringify(out, null, 2));
console.log('N' + NODE, JSON.stringify(out.end), '| env:', JSON.stringify(envKinds), '| bossEvs:', out.bossEvents.length, '| towersBuilt:', towersBuilt, '| goldIn:', JSON.stringify(out.goldIn));
await browser.close(); await server.close();
