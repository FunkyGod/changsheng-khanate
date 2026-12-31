// Probe: pause / speed visual-vs-logic clock sync (read-only observations).
import { chromium } from 'playwright-core';
import { startStaticServer } from './lib/session.mjs';
const RUN = process.argv[2];
const CHROME = (process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe');
const server = await startStaticServer(RUN);
const browser = await chromium.launch({ executablePath: CHROME, args: ['--use-gl=swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const page = await ctx.newPage();
await page.goto(server.url, { waitUntil: 'networkidle' });
await page.waitForFunction(() => window.__gameTest && window.__gameTest.app);
await page.evaluate(() => localStorage.clear());
await page.reload({ waitUntil: 'networkidle' });
await page.waitForFunction(() => window.__gameTest && window.__gameTest.app);
await page.tap('#btn-start'); await page.waitForSelector('#screen-select:not(.hidden)');
await page.tap('[data-action="enter-lv01"]');
await page.waitForFunction(() => window.__gameTest.app.battle);
await page.evaluate(() => {
  const b = window.__gameTest.app.battle; window.__ev = [];
  const orig = b.drainEvents.bind(b);
  b.drainEvents = () => { const o = orig(); window.__ev.push(...o); return o; };
});
// build two towers via real UI, early, wait for combat + shots in flight
await page.tap('.build-card[data-unit="v2_crossbow"]');
const pt = id => page.evaluate(pid => { const d = window.__gameTest.view().disks.find(d => d.id === pid); const r = document.getElementById('stage').getBoundingClientRect(); return { x: r.left + d.x, y: r.top + d.y }; }, id);
let p = await pt('P01'); await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(200);
await page.tap('.build-card[data-unit="v2_crossbow"]');
p = await pt('P02'); await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(200);
await page.evaluate(() => document.getElementById('btn-early').click());
// wait until shots exist (dismiss coach if it blocks sim)
for (let i = 0; i < 90; i++) {
  const has = await page.evaluate(() => (window.__ev || []).some(e => e.type === 'shot'));
  if (has) break;
  const coachVisible = await page.evaluate(() => { const c = document.getElementById('coach-bar'); return c && !c.classList.contains('hidden'); });
  if (coachVisible) { await page.tap('#coach-ok'); await page.waitForTimeout(150); }
  await page.waitForTimeout(500);
}
await page.waitForTimeout(1500); // ensure projectiles/FX active

// --- speed 3x: logic time vs wall clock + scene clock ---
await page.evaluate(() => { document.getElementById('btn-speed').click(); document.getElementById('btn-speed').click(); }); // 1x->2x->3x
const s1 = await page.evaluate(() => ({ t: window.__gameTest.state().time, sim: window.__gameTest.app.scene.simTime ?? null, wall: performance.now() }));
await page.waitForTimeout(2000);
const s2 = await page.evaluate(() => ({ t: window.__gameTest.state().time, sim: window.__gameTest.app.scene.simTime ?? null, wall: performance.now() }));
const logicRate = (s2.t - s1.t) / ((s2.wall - s1.wall) / 1000);
const sceneRate = (s2.sim != null && s1.sim != null) ? (s2.sim - s1.sim) / ((s2.wall - s1.wall) / 1000) : null;
console.log('speed=3x logic rate:', logicRate.toFixed(2), '| scene rate:', sceneRate == null ? 'n/a' : sceneRate.toFixed(2), '| engineDelta===sceneDelta:', sceneRate == null ? 'n/a' : Math.abs((s2.t - s1.t) - (s2.sim - s1.sim)) < 1e-6);

// --- pause: logic frozen? FX still animating? ---
await page.evaluate(() => { document.getElementById('btn-speed').click(); }); // back to 1x
await page.waitForTimeout(300);
await page.tap('#btn-pause');
const p1 = await page.evaluate(() => ({ t: window.__gameTest.state().time, paused: window.__gameTest.state().paused }));
await page.waitForTimeout(800);
const p2 = await page.evaluate(() => ({ t: window.__gameTest.state().time, paused: window.__gameTest.state().paused }));
console.log('paused:', p1.paused, 'logic dt over 800ms wall:', (p2.t - p1.t).toFixed(4));
// FX moving while paused? sample two canvas screenshots 400ms apart and diff
const shotA = await page.screenshot({ clip: { x: 0, y: 68, width: 390, height: 658 } });
await page.waitForTimeout(400);
const shotB = await page.screenshot({ clip: { x: 0, y: 68, width: 390, height: 658 } });
const diff = Buffer.compare(shotA, shotB) !== 0;
console.log('paused: battlefield pixels changed over 400ms (FX still animating):', diff);
await page.screenshot({ path: RUN + '/capture/pause_probe.png' });
await page.evaluate(() => document.getElementById('btn-resume').click());
await page.waitForTimeout(400);
const r1 = await page.evaluate(() => ({ t: window.__gameTest.state().time, paused: window.__gameTest.state().paused, coachVisible: !document.getElementById('coach-bar').classList.contains('hidden'), coachKey: window.__gameTest.app.coachKey }));
console.log('resumed: paused =', r1.paused, 'coachVisible =', r1.coachVisible, 'coachKey =', r1.coachKey, 'time advancing:', r1.t > p2.t);
if (r1.coachVisible) {
  await page.tap('#coach-ok');
  await page.waitForTimeout(300);
  const r2 = await page.evaluate(() => window.__gameTest.state().time);
  console.log('after coach dismissed: time advancing:', r2 > r1.t);
}
await browser.close();
await server.close();
