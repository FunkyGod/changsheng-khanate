// v2 首关独立产品验收 — build 6c044303 snapshot under runs/.
// Real touch only; read-only event tap; no gold()/advance()/finish() during play.
// Usage: node tests/refactor_v2/capture_v2.mjs <runDir> [scenario]
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { startStaticServer } from './lib/session.mjs';

const RUN = process.argv[2];
const SCENARIO = process.argv[3] || 'all';
const OUT = path.join(RUN, 'capture');
fs.mkdirSync(OUT, { recursive: true });
const CHROME = (process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe');

const log = (...a) => console.log('[capture_v2]', ...a);
const results = { build: '6c044303cc2d799380d02fc536d48c175e388012715263559a932ccc5e526e40', scenario: SCENARIO, viewports: {}, runs: {}, problems: [] };
const save = (name, obj) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(obj, null, 2));

const VIEWPORTS = [
  { name: '360x640', width: 360, height: 640, dpr: 2 },
  { name: '360x800', width: 360, height: 800, dpr: 2 },
  { name: '390x844', width: 390, height: 844, dpr: 2 },
  { name: '390x844_dpr3', width: 390, height: 844, dpr: 3 },
  { name: '412x915', width: 412, height: 915, dpr: 2 },
  { name: '430x932', width: 430, height: 932, dpr: 2 },
];

async function launch(vp, video = null) {
  const browser = await chromium.launch({ executablePath: CHROME, args: ['--use-gl=swiftshader', '--mute-audio'] });
  const ctxOpt = { viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: vp.dpr || 2, hasTouch: true, isMobile: true, userAgent: 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36' };
  if (video) ctxOpt.recordVideo = { dir: video, size: { width: vp.width, height: vp.height } };
  const ctx = await browser.newContext(ctxOpt);
  const page = await ctx.newPage();
  const console_ = [], pageerrors = [], reqfail = [];
  page.on('console', m => { if (m.type() === 'error') console_.push(m.text()); });
  page.on('pageerror', e => pageerrors.push(String(e)));
  page.on('requestfailed', r => reqfail.push(r.url() + ' ' + (r.failure()?.errorText || '')));
  return { browser, ctx, page, console_, pageerrors, reqfail };
}

async function bootPage(page, server) {
  await page.goto(server.url, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__gameTest && window.__gameTest.app, null, { timeout: 20000 });
  return page.evaluate(() => ({
    webgl: (() => { try { const c = document.createElement('canvas'); const g = c.getContext('webgl2') || c.getContext('webgl'); const d = g && g.getExtension('WEBGL_debug_renderer_info'); return d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : 'unknown'; } catch (e) { return 'err:' + e; } })(),
    dpr: window.devicePixelRatio, screen: { w: innerWidth, h: innerHeight },
    saveKeys: Object.keys(localStorage),
  }));
}

// ---------- Phase A: viewport UI audit (home + battle entry) ----------
async function auditViewports(server) {
  for (const vp of VIEWPORTS) {
    const { browser, page, console_, pageerrors, reqfail } = await launch(vp);
    const info = await bootPage(page, server);
    await page.waitForTimeout(400);
    const home = await page.screenshot({ path: path.join(OUT, `home_${vp.name}.png`) });
    // enter battle
    await page.tap('#btn-start');
    await page.waitForSelector('#screen-select:not(.hidden)');
    await page.tap('[data-action="enter-lv01"]');
    await page.waitForFunction(() => window.__gameTest.app.battle, null, { timeout: 10000 });
    await page.waitForTimeout(900); // prep + banner + coach
    const battleShot = await page.screenshot({ path: path.join(OUT, `battle_prep_${vp.name}.png`) });
    const audit = await page.evaluate(() => {
      const vis = el => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return { id: el.id || el.dataset.unit || el.className, rect: { x: r.x, y: r.y, w: r.width, h: r.height }, visible: r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' }; };
      const stage = document.getElementById('stage').getBoundingClientRect();
      const cards = [...document.querySelectorAll('.build-card')].map(c => {
        const r = c.getBoundingClientRect();
        const name = c.querySelector('.bc-name, b, .name'); const cost = c.querySelector('.bc-cost, .cost, small');
        const overflow = [...c.querySelectorAll('*')].some(el => el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1);
        const clipped = r.bottom > innerHeight + 0.5 || r.right > innerWidth + 0.5 || r.top < -0.5 || r.left < -0.5;
        return { unit: c.dataset.unit, rect: { x: r.x, y: r.y, w: r.width, h: r.height }, clipped, innerOverflow: overflow, nameText: name?.textContent, costText: cost?.textContent, hPx: r.height };
      });
      const buttons = ['#btn-speed', '#btn-pause', '#btn-early', '#btn-hero', '#btn-settings-home'].map(s => { const el = document.querySelector(s); return el ? { sel: s, ...vis(el) } : { sel: s, missing: true }; });
      const coach = document.getElementById('coach-bar');
      const coachRect = coach.getBoundingClientRect();
      const disks = (window.__gameTest.view().disks || []).map(d => {
        const sr = document.getElementById('stage').getBoundingClientRect();
        const cx = sr.left + d.x, cy = sr.top + d.y;
        return { id: d.id, cx: +cx.toFixed(1), cy: +cy.toFixed(1), inViewport: cx >= 0 && cx <= innerWidth && cy >= 0 && cy <= innerHeight, minEdge: +Math.min(cx, cy, innerWidth - cx, innerHeight - cy).toFixed(1) };
      });
      return {
        stage: { x: stage.x, y: stage.y, w: stage.width, h: stage.height },
        hud: { top: stage.top, bottom: innerHeight - stage.bottom },
        stageShare: +(stage.height / innerHeight).toFixed(3),
        cards, buttons, disks,
        coach: { hidden: coach.classList.contains('hidden'), rect: { x: coachRect.x, y: coachRect.y, w: coachRect.width, h: coachRect.height } },
        state: window.__gameTest.state(),
      };
    });
    results.viewports[vp.name] = { info, audit, consoleErrors: console_, pageerrors, reqfail, shotBytes: { home: home.length, battle: battleShot.length } };
    await browser.close();
    log('audited', vp.name);
  }
  save('viewport_audit.json', results.viewports);
}

// ---------- helpers for real play ----------
async function installTap(page) {
  await page.evaluate(() => {
    const b = window.__gameTest.app.battle;
    if (!b || b.__tapped) return;
    b.__tapped = true;
    window.__ev = [];
    const orig = b.drainEvents.bind(b);
    b.drainEvents = () => { const out = orig(); window.__ev.push(...out); return out; };
  });
}
const drain = page => page.evaluate(() => { const e = window.__ev || []; window.__ev = []; return e; });
const snap = page => page.evaluate(() => window.__gameTest.state());
async function padPoint(page, padId) {
  return page.evaluate(id => {
    const v = window.__gameTest.view(); const d = (v.disks || []).find(d => d.id === id);
    if (!d) return null;
    const r = document.getElementById('stage').getBoundingClientRect();
    return { x: r.left + d.x, y: r.top + d.y };
  }, padId);
}
async function tapPad(page, padId) { const p = await padPoint(page, padId); if (!p) return false; await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(160); return true; }
async function tapUnitCard(page, unitId) { await page.tap(`.build-card[data-unit="${unitId}"]`); await page.waitForTimeout(140); }
async function ensureCardSelected(page, unitId) {
  const cur = await page.evaluate(() => window.__gameTest.app.selectedUnit);
  if (cur !== unitId) await tapUnitCard(page, unitId);
  return page.evaluate(() => window.__gameTest.app.selectedUnit);
}
async function clickEarly(page) { const r = await page.evaluate(() => { const el = document.getElementById('btn-early'); const rr = el.getBoundingClientRect(); return { x: rr.x + rr.width / 2, y: rr.y + rr.height / 2, hidden: rr.width === 0 }; }); if (r.hidden) return { ok: false, why: 'hidden' }; await page.touchscreen.tap(r.x, r.y); await page.waitForTimeout(160); return { ok: true }; }
async function openPanelTapAction(page, action) {
  // panel must be open; tap tp-up / tp-sell / tp-close
  const sel = { upgrade: '#tp-up', sell: '#tp-sell', close: '#tp-close' }[action];
  const vis = await page.evaluate(s => { const el = document.querySelector(s); if (!el) return false; const r = el.getBoundingClientRect(); return r.width > 0; }, sel);
  if (!vis) return { ok: false, why: 'no-panel' };
  await page.tap(sel); await page.waitForTimeout(180);
  return { ok: true };
}
async function waitPhase(page, phase, timeoutMs = 30000) {
  await page.waitForFunction(ph => { const s = window.__gameTest.state(); return s && s.phase === ph; }, phase, { timeout: timeoutMs }).catch(() => {});
}
async function waitWave(page, n, timeoutMs = 90000) {
  await page.waitForFunction(w => { const s = window.__gameTest.state(); return s && (s.wave > w || (s.finished)); }, n, { timeout: timeoutMs }).catch(() => {});
}

// ---------- Phase B: novice full run (real play) ----------
async function playNovice(server) {
  const vp = { width: 390, height: 844, dpr: 2 };
  const { browser, ctx, page, console_, pageerrors, reqfail } = await launch(vp, path.join(OUT, 'video_novice'));
  const boot = await bootPage(page, server);
  await page.waitForTimeout(300);
  await page.tap('#btn-start'); await page.waitForSelector('#screen-select:not(.hidden)');
  await page.screenshot({ path: path.join(OUT, 'novice_select.png') });
  await page.tap('[data-action="enter-lv01"]');
  await page.waitForFunction(() => window.__gameTest.app.battle, null, { timeout: 10000 });
  await installTap(page);
  const events = []; const states = [];
  const pump = async () => { events.push(...await drain(page)); states.push({ wall: Date.now(), ...(await snap(page)) }); };
  await pump();

  const actions = [];
  const act = async (name, fn) => {
    const before = await snap(page);
    let out = null; try { out = await fn(); } catch (e) { out = { error: String(e) }; }
    await page.waitForTimeout(120);
    const after = await snap(page);
    const lastTap = await page.evaluate(() => window.__lastTap || null);
    const overlay = lastTap ? await page.evaluate(x => { const el = document.elementFromPoint(x.clientX, x.clientY); return el ? (el.id || el.className || el.tagName) : 'null'; }, lastTap) : null;
    await pump();
    actions.push({ name, before: { gold: before.gold, hp: before.hp, wave: before.wave, phase: before.phase, towers: beforeTowers(before) }, after: { gold: after.gold, hp: after.hp, wave: after.wave, phase: after.phase }, out, lastTap, overlay });
    return { before, after };
  };
  const beforeTowers = s => s; // towers not in state(); enriched via events
  await page.screenshot({ path: path.join(OUT, 'novice_prep1.png') });

  // --- W1 prep: select card, cancel by tapping empty ground, road/illegal rejection, build P01+P02 ---
  await act('select crossbow card', () => tapUnitCard(page, 'v2_crossbow'));
  await act('cancel by tapping empty ground', async () => {
    const pt = await page.evaluate(() => { const r = document.getElementById('stage').getBoundingClientRect(); return { x: r.left + r.width * 0.5, y: r.top + r.height * 0.12 }; });
    await page.touchscreen.tap(pt.x, pt.y); await page.waitForTimeout(150);
  });
  await act('attempt build without card (tap P03)', () => tapPad(page, 'P03'));
  await act('select crossbow again', () => tapUnitCard(page, 'v2_crossbow'));
  await act('attempt build on empty ground (should reject, no charge)', async () => {
    const pt = await page.evaluate(() => { const r = document.getElementById('stage').getBoundingClientRect(); return { x: r.left + r.width * 0.5, y: r.top + r.height * 0.3 }; });
    await page.touchscreen.tap(pt.x, pt.y); await page.waitForTimeout(150);
  });
  await act('re-select crossbow (empty-ground tap cancels selection)', () => tapUnitCard(page, 'v2_crossbow'));
  await act('build P01 crossbow', () => tapPad(page, 'P01'));
  await act('build P02 crossbow (selection persists, no re-tap)', () => tapPad(page, 'P02'));
  // early W1 via real button
  await act('early W1 via button', () => clickEarly(page));
  await pump();

  // --- combat loop with real speed/pause controls ---
  let lastWave = 1;
  const t0 = Date.now();
  const dismissCoach = async () => {
    const vis = await page.evaluate(() => { const c = document.getElementById('coach-bar'); return c && !c.classList.contains('hidden'); });
    if (vis) { await page.tap('#coach-ok'); await page.waitForTimeout(150); }
  };
  while (Date.now() - t0 < 10 * 60 * 1000) {
    const s = await snap(page); await pump();
    if (!s || s.finished) break;
    await dismissCoach();
    if (s.phase === 'prep') {
      await act(`early W${s.wave} via button`, () => clickEarly(page));
      continue;
    }
    if (s.phase === 'combat') {
      if (s.wave !== lastWave) {
        lastWave = s.wave;
        await page.screenshot({ path: path.join(OUT, `novice_wave${s.wave}.png`) });
        const gold = s.gold;
        const towerCount = await page.evaluate(() => window.__gameTest.app.battle.towers.length);
        // adaptive real-play strategy: upgrade weakest tower first, then expand
        if (gold >= 150 && towerCount > 0) {
          const pads = await page.evaluate(() => window.__gameTest.app.battle.towers.map(t => t.padId));
          const target = pads.find(p => p === 'P01') || pads[0];
          await act(`open ${target} panel W${s.wave}`, () => tapPad(page, target));
          await act(`upgrade ${target} W${s.wave}`, () => openPanelTapAction(page, 'upgrade'));
          await act('close panel', () => openPanelTapAction(page, 'close'));
          const s2 = await snap(page);
          if (s2.gold >= 150) {
            const pads2 = await page.evaluate(() => window.__gameTest.app.battle.towers.map(t => t.padId));
            const next = pads2.find(p => p !== target) || pads2[0];
            if (next) {
              await act(`open ${next} panel W${s.wave}`, () => tapPad(page, next));
              await act(`upgrade ${next} W${s.wave}`, () => openPanelTapAction(page, 'upgrade'));
              await act('close panel 2', () => openPanelTapAction(page, 'close'));
            }
          }
        }
        const s3 = await snap(page);
        const towerCount2 = await page.evaluate(() => window.__gameTest.app.battle.towers.length);
        const usedPads = await page.evaluate(() => window.__gameTest.app.battle.towers.map(t => t.padId));
        const freePad = ['P03', 'P05', 'P06', 'P08'].find(p => !usedPads.includes(p));
        if (s3.gold >= 200 && towerCount2 < 4 && freePad) {
          const selNow = await ensureCardSelected(page, 'v2_crossbow');
          await act(`build ${freePad} crossbow W${s.wave} (sel=${selNow})`, () => tapPad(page, freePad));
        }
        // hero ult via element handle tap (stage child button at bottom-right of battlefield)
        const heroVisible = await page.evaluate(() => { const el = document.getElementById('btn-hero'); const r = el.getBoundingClientRect(); return r.width > 0; });
        if (heroVisible) await act(`ult W${s.wave}`, async () => { await page.locator('#btn-hero').tap(); await page.waitForTimeout(200); });
        // speed 2x via real button for wall-clock economy
        const spd = await page.evaluate(() => document.getElementById('btn-speed').textContent);
        if (spd === '1×') await act('speed 2x', () => page.tap('#btn-speed'));
      }
      await page.waitForTimeout(1200);
    } else await page.waitForTimeout(600);
  }
  const end = await snap(page); await pump();
  await page.screenshot({ path: path.join(OUT, 'novice_end.png') });
  // result modal interactions
  const resultUi = await page.evaluate(() => {
    const modal = document.querySelector('#result, #result-modal, .result');
    return { htmlSnippet: document.body.innerHTML.slice(0, 0), hasResult: !!document.querySelector('[class*="result"]') };
  });
  // pause/resume real control on result screen if present
  await pump();
  const video = page.video ? await page.video().path().catch(() => null) : null;
  await browser.close();
  save('novice.json', { boot, actions, end, states: states.filter((_, i) => i % 5 === 0), events, resultUi, consoleErrors: console_, pageerrors, reqfail, video });
  results.runs.novice = { end: { result: end?.result, gold: end?.gold, hp: end?.hp, wave: end?.wave }, actions: actions.length, events: events.length, consoleErrors: console_.length, pageerrors };
  log('novice done', end?.result?.reason, 'gold', end?.gold);
}

// ---------- Phase C: no-build failure ----------
async function playNoBuild(server) {
  const vp = { width: 360, height: 640, dpr: 2 };
  const { browser, page, console_, pageerrors, reqfail } = await launch(vp);
  await bootPage(page, server);
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__gameTest && window.__gameTest.app, null, { timeout: 20000 });
  await page.tap('#btn-start'); await page.waitForSelector('#screen-select:not(.hidden)');
  await page.tap('[data-action="enter-lv01"]');
  await page.waitForFunction(() => window.__gameTest.app.battle, null, { timeout: 10000 });
  await installTap(page);
  const events = [];
  const t0 = Date.now();
  while (Date.now() - t0 < 8 * 60 * 1000) {
    const s = await snap(page); events.push(...await drain(page));
    if (!s || s.finished) break;
    const coachVisible = await page.evaluate(() => { const c = document.getElementById('coach-bar'); return c && !c.classList.contains('hidden'); });
    if (coachVisible) { await page.tap('#coach-ok'); await page.waitForTimeout(150); }
    if (s.phase === 'prep') await clickEarly(page);
    else await page.waitForTimeout(1000);
  }
  const end = await snap(page); events.push(...await drain(page));
  await page.screenshot({ path: path.join(OUT, 'nobuild_end.png') });
  await browser.close();
  save('nobuild.json', { end, events, consoleErrors: console_, pageerrors, reqfail });
  results.runs.nobuild = { end: { result: end?.result, hp: end?.hp, wave: end?.wave, gold: end?.gold }, events: events.length };
  log('nobuild done', end?.result?.reason);
}

// ---------- Phase D: save / reload persistence ----------
async function saveReload(server) {
  const vp = { width: 390, height: 844, dpr: 2 };
  const { browser, page } = await launch(vp);
  await bootPage(page, server);
  await page.waitForTimeout(300);
  await page.tap('#btn-start'); await page.waitForSelector('#screen-select:not(.hidden)');
  await page.tap('[data-action="enter-lv01"]');
  await page.waitForFunction(() => window.__gameTest.app.battle, null, { timeout: 10000 });
  await installTap(page);
  // progress into wave 2+ so checkpoint resume is meaningful (R1: resume from last waveClear boundary)
  await page.tap('.build-card[data-unit="v2_crossbow"]');
  const pt2 = await page.evaluate(() => { const d = window.__gameTest.view().disks.find(d => d.id === 'P01'); const r = document.getElementById('stage').getBoundingClientRect(); return { x: r.left + d.x, y: r.top + d.y }; });
  await page.touchscreen.tap(pt2.x, pt2.y);
  await page.waitForTimeout(200);
  await page.evaluate(() => document.getElementById('btn-early').click());
  // dismiss coach if it pops (R1: coach blocks sim) and wait until W2
  for (let i = 0; i < 240; i++) {
    const s = await snap(page);
    if (s && s.wave >= 2) break;
    const coachVisible = await page.evaluate(() => { const c = document.getElementById('coach-bar'); return c && !c.classList.contains('hidden'); });
    if (coachVisible) { await page.tap('#coach-ok'); await page.waitForTimeout(150); }
    await page.waitForTimeout(500);
  }
  await page.waitForTimeout(1500); // into W2
  const midState = await snap(page);
  const cpBefore = await page.evaluate(() => JSON.parse(localStorage.getItem('cskz_refactor_v2') || 'null'));
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__gameTest && window.__gameTest.app, null, { timeout: 20000 });
  await page.waitForTimeout(400);
  const homeRecord = await page.evaluate(() => document.getElementById('home-record').textContent);
  // re-enter battle: does it resume from checkpoint?
  await page.tap('#btn-start'); await page.waitForSelector('#screen-select:not(.hidden)');
  await page.tap('[data-action="enter-lv01"]');
  await page.waitForFunction(() => window.__gameTest.app.battle, null, { timeout: 10000 });
  await page.waitForTimeout(500);
  const resumed = await snap(page);
  const cpAfter = await page.evaluate(() => JSON.parse(localStorage.getItem('cskz_refactor_v2') || 'null'));
  await browser.close();
  save('save_reload.json', { midState, homeRecord, resumed, cpBefore, cpAfter });
  results.runs.saveReload = { homeRecord, resumedWave: resumed?.wave, resumedGold: resumed?.gold, resumedHp: resumed?.hp, checkpoint: cpAfter?.checkpoint };
  log('saveReload done', homeRecord, 'resumed wave', resumed?.wave);
}

// ---------- main ----------
const server = await startStaticServer(RUN);
log('serving', RUN, 'on', server.port);
try {
  if (SCENARIO === 'all' || SCENARIO === 'audit') await auditViewports(server);
  if (SCENARIO === 'all' || SCENARIO === 'novice') await playNovice(server);
  if (SCENARIO === 'all' || SCENARIO === 'nobuild') await playNoBuild(server);
  if (SCENARIO === 'all' || SCENARIO === 'savereload') await saveReload(server);
} finally {
  await server.close();
  save('capture_results.json', results);
  log('done');
}
