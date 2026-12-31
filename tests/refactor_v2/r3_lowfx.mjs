// R2-04: ?lowfx=1 sprite tier — real draw, placeholder flags, atlas loading, GLB vs sprite same-seed logic/income.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { startStaticServer } from './lib/session.mjs';

const RUN = process.argv[2];
const OUT = path.join(RUN, 'capture');
const CHROME = (process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe');
const server = await startStaticServer(RUN);
const report = {};

async function runBattle(suffix, seed) {
  const browser = await chromium.launch({ executablePath: CHROME, args: ['--use-gl=swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  const requests = [];
  page.on('request', r => { if (/fallback|atlas|\.png|\.json/.test(r.url())) requests.push(r.url().split('/').pop()); });
  await page.addInitScript(() => localStorage.clear());
  await page.goto(server.url + suffix, { waitUntil: 'networkidle' });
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
  // build two crossbows via real taps
  await page.tap('.build-card[data-unit="v2_crossbow"]');
  const pt = id => page.evaluate(pid => { const d = window.__gameTest.view().disks.find(d => d.id === pid); const r = document.getElementById('stage').getBoundingClientRect(); return { x: r.left + d.x, y: r.top + d.y }; }, id);
  let p = await pt('P01'); await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(200);
  p = await pt('P02'); await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(200);
  await page.evaluate(() => document.getElementById('btn-early').click());
  // run to ~t=25 (2x speed for wall clock), dismissing coach
  for (let i = 0; i < 120; i++) {
    const s = await page.evaluate(() => window.__gameTest.state());
    if (!s || s.finished || s.time > 25) break;
    const cv = await page.evaluate(() => { const c = document.getElementById('coach-bar'); return c && !c.classList.contains('hidden'); });
    if (cv) await page.tap('#coach-ok').catch(() => {});
    const spd = await page.evaluate(() => window.__gameTest.app.battle.speed);
    if (spd === 1) await page.evaluate(() => { window.__gameTest.app.battle.speed = 2; });
    await page.waitForTimeout(500);
  }
  await page.screenshot({ path: path.join(OUT, `r3_tier_${suffix ? suffix.replace(/[?=&]/g, '') : 'glb'}.png`) });
  const evs = await page.evaluate(() => window.__ev || []);
  const kinds = {}; for (const e of evs) kinds[e.type] = (kinds[e.type] || 0) + 1;
  const gi = {}; for (const e of evs.filter(e => e.type === 'goldIn')) gi[e.kind] = (gi[e.kind] || 0) + e.amount;
  const go = evs.filter(e => e.type === 'goldOut').reduce((s, e) => s + e.amount, 0);
  const state = await page.evaluate(() => window.__gameTest.state());
  const spriteInfo = await page.evaluate(() => {
    const su = window.__gameTest.app.spriteUnits;
    if (!su) return null;
    return { hasDraw: typeof su.draw === 'function', units: su.units ? su.units.size : null, loaded: su.atlases ? su.atlases.size : null };
  });
  await browser.close();
  return { suffix: suffix || 'glb', kinds, gi, go, endGold: state?.gold, endTime: +state?.time?.toFixed(1), requests: [...new Set(requests)], spriteInfo, errors };
}

report.glb = await runBattle('', 7);
console.log('GLB:', JSON.stringify({ kinds: report.glb.kinds, gi: report.glb.gi, endGold: report.glb.endGold, t: report.glb.endTime }));
report.sprite = await runBattle('?lowfx=1', 7);
console.log('SPRITE:', JSON.stringify({ kinds: report.sprite.kinds, gi: report.sprite.gi, endGold: report.sprite.endGold, t: report.sprite.endTime, spriteInfo: report.sprite.spriteInfo, atlasReqs: report.sprite.requests.length }));
fs.writeFileSync(path.join(OUT, 'r3_tiers.json'), JSON.stringify(report, null, 2));
await server.close();
console.log('written r3_tiers.json');
