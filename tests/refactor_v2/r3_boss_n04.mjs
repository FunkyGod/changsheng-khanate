// R3-专项1: N04 Boss jalal event chain. Reach W12 with normal funds at 3x, capture boss events.
// Uses real UI entry [data-node=4] (unlock seeded), real builds/upgrades/early/ult only.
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
page.on('pageerror', e => console.log('PAGEERR', String(e).slice(0, 150)));
await page.addInitScript(() => {
  localStorage.clear();
  const j = { version: 2, createdAt: Date.now(), settings: { sound: true, lowFx: false }, progress: {}, checkpoint: null, coachSeen: {} };
  for (let i = 1; i <= 20; i++) j.progress['N' + String(i).padStart(2, '0')] = { stars: 1, bestHp: 10, clears: 1 };
  j.progression = { gold: 0, silver: 0, tech: {}, heroes: {}, talents: {}, checkin: { lastDay: 0, streak: 0 }, lastTributeAt: 0 };
  localStorage.setItem('cskz_refactor_v2', JSON.stringify(j));
});
await page.goto(server.url + '?lowfx=1&seed=42', { waitUntil: 'networkidle' });
await page.waitForFunction(() => window.__gameTest && window.__gameTest.app);
await page.waitForTimeout(400);
// diagnostic shim: frozen R3 bundle main.js calls bare unitDefs() when a tower panel opens (ReferenceError → sim freeze). Record every throw site.
await page.evaluate(() => {
  window.__ueShim = [];
  const handler = (e) => {
    window.__ueShim.push({ msg: String(e.message || e).slice(0, 120), stack: (e.error && e.error.stack ? String(e.error.stack) : '').split('\n').slice(0, 4) });
    e.preventDefault();
  };
  window.addEventListener('error', handler, true);
  window.addEventListener('unhandledrejection', handler, true);
});
await page.tap('#btn-start'); await page.waitForSelector('#screen-select:not(.hidden)'); await page.waitForTimeout(300);
await page.tap('[data-node="4"]');
await page.waitForFunction(() => window.__gameTest.app.battle);
await page.evaluate(() => {
  const b = window.__gameTest.app.battle; window.__ev = [];
  const orig = b.drainEvents.bind(b);
  b.drainEvents = () => { const o = orig(); window.__ev.push(...o); return o; };
});
const pt = id => page.evaluate(pid => { const d = window.__gameTest.view().disks.find(d => d.id === pid); const r = document.getElementById('stage').getBoundingClientRect(); return { x: r.left + d.x, y: r.top + d.y }; }, id);
const tapPad = async id => { const p = await pt(id); await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(180); };
const dismissCoach = async () => { const v = await page.evaluate(() => { const c = document.getElementById('coach-bar'); return c && !c.classList.contains('hidden'); }); if (v) { await page.tap('#coach-ok').catch(() => {}); await page.waitForTimeout(120); } };
const snap = () => page.evaluate(() => window.__gameTest.state());

// build initial defense: 2 crossbows (N04 units: crossbow/sapper/drum/fire?)
await page.waitForTimeout(600);
await dismissCoach();
await page.tap('.build-card[data-unit="v2_crossbow"]');
await tapPad('P01'); await tapPad('P02');
let lastWave = 0;
const t0 = Date.now();
let bossEvents = [];
while (Date.now() - t0 < 40 * 60 * 1000) {
  const s = await snap();
  if (!s || s.finished) break;
  await dismissCoach();
  if (s.paused) { await page.evaluate(() => document.getElementById('btn-resume').click()).catch(() => {}); }
  if (s.speed < 3) await page.evaluate(() => { window.__gameTest.app.battle.speed = 3; });
  if (s.phase === 'prep') {
    await page.evaluate(() => document.getElementById('btn-early').click()).catch(() => {});
    await page.waitForTimeout(300);
    continue;
  }
  if (s.wave !== lastWave) {
    lastWave = s.wave;
    // per-wave management with normal funds
    const gold = s.gold;
    const towers = await page.evaluate(() => window.__gameTest.app.battle.towers.map(t => ({ pad: t.padId, lv: t.level })));
    if (gold >= 120 && towers.length) {
      const t1 = towers[0];
      await tapPad(t1.pad); await dismissCoach();
      await page.evaluate(() => { const u = document.getElementById('tp-up'); if (u && !u.disabled) u.click(); }).catch(() => {});
      await page.evaluate(() => { const c = document.getElementById('tp-close'); if (c) c.click(); }).catch(() => {});
      await page.waitForTimeout(150);
    }
    const s2 = await snap();
    const towers2 = await page.evaluate(() => window.__gameTest.app.battle.towers.map(t => t.padId));
    if (s2.gold >= 200 && towers2.length < 5) {
      const free = ['P03', 'P05', 'P06', 'P08', 'P04'].find(p => !towers2.includes(p));
      if (free) {
        const sel = await page.evaluate(() => window.__gameTest.app.selectedUnit);
        if (sel !== 'v2_crossbow') await page.tap('.build-card[data-unit="v2_crossbow"]').catch(() => {});
        await dismissCoach();
        await tapPad(free);
      }
    }
    // hero ult
    const heroBtn = await page.evaluate(() => { const b = document.querySelector('.hero-btn:not(.hidden)'); if (b) { b.click(); return true; } return false; });
    if (s.wave >= 11 || s.wave === 8 || s.wave === 10) await page.screenshot({ path: path.join(OUT, `r3_n04_w${s.wave}.png`) });
  }
  // capture boss event stream live
  const evs = await page.evaluate(() => window.__ev || []);
  const boss = evs.filter(e => /boss/i.test(e.type) || e.type === 'spawn' && /jalal/i.test(e.def || ''));
  if (boss.length) bossEvents = boss;
  await page.waitForTimeout(1000);
}
const all = await page.evaluate(() => window.__ev || []);
const end = await snap();
const bossEvs = all.filter(e => /boss/i.test(e.type));
const spawns = all.filter(e => e.type === 'spawn').map(e => e.def);
const out = {
  seed: 42, end: end ? { win: end.result?.win, stars: end.result?.stars, wave: end.wave, hp: end.hp, gold: end.gold, time: +end.time.toFixed(1) } : null,
  bossEventCount: bossEvs.length,
  bossEvents: bossEvs.slice(0, 60),
  spawnKinds: [...new Set(spawns)],
  totalEvents: all.length,
  unitDefsErrors: await page.evaluate(() => window.__ueShim || []),
};
fs.writeFileSync(path.join(OUT, 'r3_n04_boss.json'), JSON.stringify(out, null, 2));
console.log('END:', JSON.stringify(out.end), '| bossEvents:', bossEvs.length, '| spawnKinds:', out.spawnKinds.join(','));
for (const e of bossEvs.slice(0, 24)) console.log(' ', e.type, 't=' + (e.t != null ? e.t.toFixed(2) : '?'), JSON.stringify({ ...e, type: undefined, t: undefined, seq: undefined }).slice(0, 120));
await browser.close();
await server.close();
