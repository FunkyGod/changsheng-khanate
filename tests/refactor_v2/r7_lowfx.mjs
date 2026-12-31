// R7 lowfx incremental: N06-N20 placeholder gap filled? index-r6 3-batch merge? GLB vs sprite same-seed?
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { startStaticServer } from './lib/session.mjs';

const RUN = process.argv[2];
const OUT = path.join(RUN, 'capture');
const CHROME = (process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe');
const server = await startStaticServer(RUN);
const report = { build: 'c25ce9dd', levels: {}, glbVsSprite: {} };

async function tierRun(suffix, levelNode, seed, maxT) {
  const browser = await chromium.launch({ executablePath: CHROME, args: ['--use-gl=swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  const pageerrors = [];
  page.on('pageerror', e => pageerrors.push(String(e).slice(0, 100)));
  await page.addInitScript(() => { localStorage.clear(); const j = { version: 2, createdAt: Date.now(), settings: { sound: true, lowFx: false }, progress: {}, checkpoint: null, coachSeen: {}, progression: { gold: 0, silver: 0, tech: {}, heroes: {}, talents: {}, checkin: { lastDay: 0, streak: 0 }, lastTributeAt: 0 } }; for (let i = 1; i <= 20; i++) j.progress['N' + String(i).padStart(2, '0')] = { stars: 1, bestHp: 10, clears: 1 }; localStorage.setItem('cskz_refactor_v2', JSON.stringify(j)); });
  const url = server.url + (suffix ? suffix + '&' : '?') + 'seed=' + seed;
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__gameTest && window.__gameTest.app);
  await page.waitForTimeout(400);
  await page.tap('#btn-start'); await page.waitForSelector('#screen-select:not(.hidden)'); await page.waitForTimeout(300);
  await page.tap(`[data-node="${levelNode}"]`);
  await page.waitForFunction(() => window.__gameTest.app.battle);
  await page.evaluate(() => { const b = window.__gameTest.app.battle; window.__ev = []; const orig = b.drainEvents.bind(b); b.drainEvents = () => { const o = orig(); window.__ev.push(...o); return o; }; });
  await page.waitForTimeout(500);
  // build a few towers
  await page.tap('.build-card[data-unit="v2_crossbow"]').catch(() => {});
  const pt = id => page.evaluate(pid => { const d = window.__gameTest.view().disks.find(d => d.id === pid); const r = document.getElementById('stage').getBoundingClientRect(); return { x: r.left + d.x, y: r.top + d.y }; }, id);
  for (const pad of ['P01', 'P02', 'P05']) { const g = await page.evaluate(() => window.__gameTest.state().gold); if (g < 60) break; const p = await pt(pad); await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(180); }
  await page.evaluate(() => document.getElementById('btn-early').click());
  for (let i = 0; i < 200; i++) {
    const s = await page.evaluate(() => window.__gameTest.state());
    if (!s || s.finished || s.time > maxT) break;
    const cv = await page.evaluate(() => { const c = document.getElementById('coach-bar'); return c && !c.classList.contains('hidden'); });
    if (cv) await page.tap('#coach-ok').catch(() => {});
    if ((await page.evaluate(() => window.__gameTest.app.battle.speed)) < 3) await page.evaluate(() => { window.__gameTest.app.battle.speed = 3; });
    await page.waitForTimeout(500);
  }
  const evs = await page.evaluate(() => window.__ev || []);
  const kinds = {}; for (const e of evs) kinds[e.type] = (kinds[e.type] || 0) + 1;
  const gi = {}; for (const e of evs.filter(e => e.type === 'goldIn')) gi[e.kind] = (gi[e.kind] || 0) + e.amount;
  const st = await page.evaluate(() => window.__gameTest.state());
  const spriteInfo = await page.evaluate(() => { const su = window.__gameTest.app.spriteUnits; return su ? { hasDraw: typeof su.draw === 'function', units: su.units ? su.units.size : null } : null; });
  const requests = [];
  page.on('request', r => { if (/fallback/.test(r.url())) requests.push(r.url().split('/').pop()); });
  await page.waitForTimeout(300);
  await browser.close();
  return { kinds, gi, endGold: st?.gold, endTime: +st?.time?.toFixed(1), kills: evs.filter(e => e.type === 'kill').length, leaked: evs.filter(e => e.type === 'leak').length, spriteInfo, pageerrors, atlasRequests: requests.length };
}

// N19 & N20 & N06 GLB vs sprite at same seed
for (const node of [6, 19, 20]) {
  const seed = 11 * node;
  report.glbVsSprite[node] = {
    glb: await tierRun('', node, seed, 30),
    sprite: await tierRun('?lowfx=1', node, seed, 30),
  };
  const g = report.glbVsSprite[node].glb, s = report.glbVsSprite[node].sprite;
  console.log('N' + node, 'GLB', JSON.stringify(g.kinds), 'gold', g.endGold, 'kills', g.kills, '| SPRITE', JSON.stringify(s.kinds), 'gold', s.endGold, 'kills', s.kills, '| spriteUnits', JSON.stringify(s.spriteInfo), 'atlasReq', s.atlasRequests);
}
await server.close();
fs.writeFileSync(path.join(OUT, 'r7_lowfx_tiers.json'), JSON.stringify(report, null, 2));
console.log('written r7_lowfx_tiers.json');
