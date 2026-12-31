// R3-专项2/3: (2) same-seed GLB vs lowfx consistency incl. 2 replays each; (3) atlas memory/LRU/clearBattle on level switch.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { startStaticServer } from './lib/session.mjs';

const RUN = process.argv[2];
const OUT = path.join(RUN, 'capture');
const CHROME = (process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe');
const server = await startStaticServer(RUN);
const report = { seed: 7, glb: [], sprite: [], levelSwitch: {} };

async function tierRun(suffix, tierName) {
  const browser = await chromium.launch({ executablePath: CHROME, args: ['--use-gl=swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  page.on('pageerror', e => console.log('PAGEERR', String(e).slice(0, 120)));
  await page.addInitScript(() => localStorage.clear());
  await page.goto(server.url + (suffix ? suffix + '&seed=7' : '?seed=7'), { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__gameTest && window.__gameTest.app);
  await page.waitForTimeout(400);
  await page.tap('#btn-start'); await page.waitForSelector('#screen-select:not(.hidden)'); await page.waitForTimeout(300);
  await page.tap('[data-node="1"]');
  await page.waitForFunction(() => window.__gameTest.app.battle);
  await page.evaluate(() => {
    const b = window.__gameTest.app.battle; window.__ev = [];
    const orig = b.drainEvents.bind(b);
    b.drainEvents = () => { const o = orig(); window.__ev.push(...o); return o; };
  });
  await page.waitForTimeout(600);
  await page.tap('.build-card[data-unit="v2_crossbow"]');
  const pt = id => page.evaluate(pid => { const d = window.__gameTest.view().disks.find(d => d.id === pid); const r = document.getElementById('stage').getBoundingClientRect(); return { x: r.left + d.x, y: r.top + d.y }; }, id);
  let p = await pt('P01'); await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(200);
  p = await pt('P02'); await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(200);
  await page.evaluate(() => document.getElementById('btn-early').click());
  for (let i = 0; i < 140; i++) {
    const s = await page.evaluate(() => window.__gameTest.state());
    if (!s || s.finished || s.time > 40) break;
    const cv = await page.evaluate(() => { const c = document.getElementById('coach-bar'); return c && !c.classList.contains('hidden'); });
    if (cv) await page.tap('#coach-ok').catch(() => {});
    if ((await page.evaluate(() => window.__gameTest.app.battle.speed)) === 1) await page.evaluate(() => { window.__gameTest.app.battle.speed = 3; });
    await page.waitForTimeout(500);
  }
  const evs = await page.evaluate(() => window.__ev || []);
  const kinds = {}; for (const e of evs) kinds[e.type] = (kinds[e.type] || 0) + 1;
  const gi = {}; for (const e of evs.filter(e => e.type === 'goldIn')) gi[e.kind] = (gi[e.kind] || 0) + e.amount;
  const go = evs.filter(e => e.type === 'goldOut').reduce((s, e) => s + e.amount, 0);
  const dmgSum = evs.filter(e => e.type === 'hit').reduce((s, e) => s + (e.dmg || 0), 0);
  const st = await page.evaluate(() => window.__gameTest.state());
  await browser.close();
  return { tier: tierName, kinds, gi, go, dmgSum, endGold: st?.gold, endTime: +st?.time?.toFixed(1), kills: evs.filter(e => e.type === 'kill').length };
}

report.glb.push(await tierRun('', 'glb-1'));
report.glb.push(await tierRun('', 'glb-2'));
console.log('glb1:', JSON.stringify(report.glb[0].kinds), 'gold', report.glb[0].endGold, 'dmg', report.glb[0].dmgSum);
console.log('glb2:', JSON.stringify(report.glb[1].kinds), 'gold', report.glb[1].endGold, 'dmg', report.glb[1].dmgSum);
report.sprite.push(await tierRun('?lowfx=1', 'sprite-1'));
report.sprite.push(await tierRun('?lowfx=1', 'sprite-2'));
console.log('sp1:', JSON.stringify(report.sprite[0].kinds), 'gold', report.sprite[0].endGold, 'dmg', report.sprite[0].dmgSum);
console.log('sp2:', JSON.stringify(report.sprite[1].kinds), 'gold', report.sprite[1].endGold, 'dmg', report.sprite[1].dmgSum);

// --- 3. atlas memory/LRU on level switch (sprite tier) ---
{
  const browser = await chromium.launch({ executablePath: CHROME, args: ['--use-gl=swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    localStorage.clear();
    const j = { version: 2, createdAt: Date.now(), settings: { sound: true, lowFx: false }, progress: {}, checkpoint: null, coachSeen: {} };
    for (let i = 1; i <= 20; i++) j.progress['N' + String(i).padStart(2, '0')] = { stars: 1, bestHp: 10, clears: 1 };
    localStorage.setItem('cskz_refactor_v2', JSON.stringify(j));
  });
  await page.goto(server.url + '?lowfx=1&seed=9', { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__gameTest && window.__gameTest.app);
  await page.waitForTimeout(400);
  const enterLevel = async n => {
    const onSelect = await page.evaluate(() => !document.getElementById('screen-select').classList.contains('hidden'));
    if (!onSelect) { await page.tap('#btn-start'); await page.waitForSelector('#screen-select:not(.hidden)'); await page.waitForTimeout(300); }
    await page.tap(`[data-node="${n}"]`);
    await page.waitForFunction(() => window.__gameTest.app.battle, null, { timeout: 15000 });
    await page.waitForTimeout(700);
  };
  const exitLevel = async () => {
    await page.evaluate(() => { document.getElementById('btn-quit').click(); }); await page.waitForTimeout(300);
    await page.evaluate(() => { document.getElementById('pause-overlay').classList.add('hidden'); document.getElementById('result').classList.add('hidden'); });
    await page.waitForTimeout(200);
  };
  const mem = () => page.evaluate(() => ({
    atlasLoaded: window.__gameTest.app.spriteUnits?.atlases?.size ?? null,
    units: window.__gameTest.app.spriteUnits?.units?.size ?? null,
    heapUsedMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null,
    heapTotalMB: performance.memory ? +(performance.memory.totalJSHeapSize / 1048576).toFixed(1) : null,
  }));
  const samples = [];
  for (const n of [1, 4, 10, 16, 20, 1]) { await enterLevel(n); samples.push({ level: n, ...(await mem()) }); await page.evaluate(() => { window.__gameTest.app.battle.finished = true; }); await page.waitForTimeout(400); await exitLevel(); }
  report.levelSwitch = samples;
  console.log('levelSwitch atlas/heap:', JSON.stringify(samples));
  await browser.close();
}

fs.writeFileSync(path.join(OUT, 'r3_consistency_memory.json'), JSON.stringify(report, null, 2));
await server.close();
console.log('written r3_consistency_memory.json');
