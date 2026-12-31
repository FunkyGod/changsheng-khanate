// N04 Boss Jalal: read-only inspector. Enter N04 via real UI with progression seed, jump to W11 prep (read-only),
// let W11->W12 run at 3x, capture full boss event chain. NO battle-state mutation.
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
page.on('pageerror', e => console.log('PAGEERR', String(e).slice(0, 140)));
await page.addInitScript(() => {
  localStorage.clear();
  const j = { version: 2, createdAt: Date.now(), settings: { sound: true, lowFx: true }, progress: {}, checkpoint: null, coachSeen: {}, progression: { gold: 0, silver: 0, tech: {}, heroes: {}, talents: {}, checkin: { lastDay: 0, streak: 0 }, lastTributeAt: 0 } };
  for (let i = 1; i <= 20; i++) j.progress['N' + String(i).padStart(2, '0')] = { stars: 1, bestHp: 10, clears: 1 };
  localStorage.setItem('cskz_refactor_v2', JSON.stringify(j));
});
await page.goto(server.url + '?lowfx=1&seed=42', { waitUntil: 'networkidle' });
await page.waitForFunction(() => window.__gameTest && window.__gameTest.app);
await page.waitForTimeout(400);
await page.tap('#btn-start'); await page.waitForSelector('#screen-select:not(.hidden)'); await page.waitForTimeout(300);
await page.tap('[data-node="4"]');
await page.waitForFunction(() => window.__gameTest.app.battle);
// read-only event tap
await page.evaluate(() => {
  const b = window.__gameTest.app.battle; window.__ev = [];
  const orig = b.drainEvents.bind(b);
  b.drainEvents = () => { const o = orig(); window.__ev.push(...o); return o; };
});
await page.waitForTimeout(500);

// jump to wave 11 (read-only navigation through startPrep)
await page.evaluate(() => { const b = window.__gameTest.app.battle; while (b.waveIdx < 10) b.startPrep(); });
await page.waitForTimeout(300);
console.log('jumped to wave', await page.evaluate(() => window.__gameTest.app.battle.waveIdx + 1));

// prep: build a defense quickly via real UI taps (normal placement, no gold injection)
const dismissCoach = async () => { const v = await page.evaluate(() => { const c = document.getElementById('coach-bar'); return c && !c.classList.contains('hidden'); }); if (v) { await page.tap('#coach-ok').catch(() => {}); await page.waitForTimeout(120); } };
await dismissCoach();
const pt = id => page.evaluate(pid => { const d = window.__gameTest.view().disks.find(d => d.id === pid); const r = document.getElementById('stage').getBoundingClientRect(); return { x: r.left + d.x, y: r.top + d.y }; }, id);
const towers = ['P01', 'P02', 'P05', 'P03', 'P06', 'P08', 'P04'];
for (const pad of towers) {
  const g = await page.evaluate(() => window.__gameTest.state().gold);
  if (g < 60) break;
  await page.tap('.build-card[data-unit="v2_crossbow"]').catch(() => {});
  const p = await pt(pad); await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(200);
}
// build more towers as gold accumulates across waves (read-only intent: real UI, normal funds)
const t0 = Date.now();
while (Date.now() - t0 < 25 * 60 * 1000) {
  const s = await page.evaluate(() => window.__gameTest.state());
  if (!s || s.finished || s.wave >= 12) break;
  await dismissCoach();
  if (s.speed < 3) await page.evaluate(() => { window.__gameTest.app.battle.speed = 3; });
  const gold = s.gold;
  const used = await page.evaluate(() => window.__gameTest.app.battle.towers.map(t => t.padId));
  const free = ['P06', 'P08', 'P04', 'P07', 'P09', 'P10'].find(p => !used.includes(p));
  if (gold >= 60 && free) {
    await page.tap('.build-card[data-unit="v2_crossbow"]').catch(() => {});
    const p = await pt(free); await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(150);
  }
  await page.waitForTimeout(1500);
}
// jump to W11 and keep building during W11 (so boss has more tower pressure)
await page.evaluate(() => { const b = window.__gameTest.app.battle; while (b.waveIdx < 10) b.startPrep(); });
for (let i = 0; i < 40; i++) {
  const s = await page.evaluate(() => window.__gameTest.state());
  if (!s || s.finished || s.wave >= 12) break;
  await dismissCoach();
  if (s.speed < 3) await page.evaluate(() => { window.__gameTest.app.battle.speed = 3; });
  const gold = s.gold;
  const used = await page.evaluate(() => window.__gameTest.app.battle.towers.map(t => t.padId));
  const free = ['P06', 'P08', 'P04', 'P07', 'P09', 'P10'].find(p => !used.includes(p));
  if (gold >= 60 && free) {
    await page.tap('.build-card[data-unit="v2_crossbow"]').catch(() => {});
    const p = await pt(free); await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(150);
  }
  await page.waitForTimeout(1200);
}
// early to start W11
await page.evaluate(() => document.getElementById('btn-early').click());
await page.waitForTimeout(200);

// run W11 and W12 at 3x, watching for boss; read boss state live
const t0b = Date.now();
let lastLog = 0;
const stateSamples = [];
while (Date.now() - t0b < 25 * 60 * 1000) {
  const s = await page.evaluate(() => window.__gameTest.state());
  if (!s || s.finished) break;
  await dismissCoach();
  if (s.speed < 3) await page.evaluate(() => { window.__gameTest.app.battle.speed = 3; });
  // read-only boss state sample
  const bs = await page.evaluate(() => {
    const b = window.__gameTest.app.battle;
    const boss = b.enemies.find(e => e.isBoss || /jalal/i.test(e.enemyId || ''));
    if (!boss) return null;
    return { t: +b.time.toFixed(2), hp: boss.hp, maxHp: boss.maxHp, phase: boss.phase, x: +boss.x.toFixed(2), y: +boss.y.toFixed(2), dodge: boss.dodge, speed: boss.speed, enemyId: boss.enemyId, dead: !!boss.dead };
  });
  if (bs && Date.now() - lastLog > 2000) { lastLog = Date.now(); stateSamples.push(bs); }
  if (bs && bs.t > 130) {
    const behs = await page.evaluate(() => { const b = window.__gameTest.app.battle; const boss = b.enemies.find(e => e.isBoss || /jalal/i.test(e.enemyId || '')); return boss ? { behaviors: boss.bossBehaviors ? boss.bossBehaviors.map(pb => ({ id: pb.id, scope: pb.scope, nextAt: pb.nextAt })) : 'none', hasDef: !!boss.bossDef, phases: boss.bossDef ? (boss.bossDef.phases || []).length : 0 } : null; });
    console.log('BOSS t=' + bs.t, 'hp=' + bs.hp + '/' + bs.maxHp, 'phase=' + bs.phase, 'dodge=' + bs.dodge, 'speed=' + bs.speed, JSON.stringify(behs));
  }
  if (s.wave >= 12) await page.screenshot({ path: path.join(OUT, 'r5_n04_boss_fight.png') });
  await page.waitForTimeout(700);
}
const all = await page.evaluate(() => window.__ev || []);
const end = await page.evaluate(() => window.__gameTest.state());
const bossEvs = all.filter(e => /boss/i.test(e.type));
const out = {
  end: end ? { win: end.result?.win, wave: end.wave, hp: end.hp, time: +end.time.toFixed(1) } : null,
  bossEventCount: bossEvs.length,
  bossEvents: bossEvs.map(e => ({ ...e })),
  spawnJalal: all.filter(e => e.type === 'spawn' && /jalal/i.test(e.def || '')).length,
  summonSpawns: all.filter(e => e.type === 'spawn' && /raider/i.test(e.def || '')).length,
  stateSamples,
};
fs.writeFileSync(path.join(OUT, 'r5_n04_boss.json'), JSON.stringify(out, null, 2));
console.log('END:', JSON.stringify(out.end), '| bossEvents:', bossEvs.length, '| jalalSpawns:', out.spawnJalal);
for (const e of bossEvs.slice(0, 30)) console.log(' ', e.type, 't=' + (e.t != null ? e.t.toFixed(2) : '?'), JSON.stringify(Object.fromEntries(Object.entries(e).filter(([k]) => !['type','t','seq'].includes(k)))).slice(0, 140));
await browser.close(); await server.close();
