// R2 focused regression: safe-area chain, card visibility, resume flow, hero button, level unlocks.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { startStaticServer } from './lib/session.mjs';

const RUN = process.argv[2];
const OUT = path.join(RUN, 'capture');
fs.mkdirSync(OUT, { recursive: true });
const CHROME = (process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe');
const server = await startStaticServer(RUN);
const report = { build: '3ab7cc8d', note: 'R2 focused regression', checks: {} };
const save = (n, o) => fs.writeFileSync(path.join(OUT, n), JSON.stringify(o, null, 2));

async function launch(vp) {
  const browser = await chromium.launch({ executablePath: CHROME, args: ['--use-gl=swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: vp.dpr || 2, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  const console_ = [], pageerrors = [];
  page.on('console', m => { if (m.type() === 'error') console_.push(m.text()); });
  page.on('pageerror', e => pageerrors.push(String(e)));
  return { browser, page, console_, pageerrors };
}

// ---------- 1. safe-area chain (R1-03) ----------
async function safeArea() {
  const vp = { width: 360, height: 640 };
  const { browser, page, console_ } = await launch(vp);
  await page.goto(server.url, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__gameTest && window.__gameTest.app);
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__gameTest && window.__gameTest.app);
  // what does the app read for insets now?
  const insetChain = await page.evaluate(() => {
    const cssVar = getComputedStyle(document.documentElement).getPropertyValue('safe-area-inset-top');
    const inlineSet = (() => { document.documentElement.style.setProperty('--sat', '44px'); const v = getComputedStyle(document.documentElement).getPropertyValue('--sat'); document.documentElement.style.removeProperty('--sat'); return v; })();
    return { cssVarRaw: cssVar, inlineSet };
  });
  await page.tap('#btn-start'); await page.waitForSelector('#screen-select:not(.hidden)');
  await page.tap('[data-node="1"]');
  await page.waitForFunction(() => window.__gameTest.app.battle);
  await page.waitForTimeout(600);
  const rects = await page.evaluate(() => {
    const r = s => { const el = document.querySelector(s); if (!el) return null; const b = el.getBoundingClientRect(); return { y: +b.y.toFixed(1), bottom: +b.bottom.toFixed(1), h: +b.height.toFixed(1) }; };
    const view = window.__gameTest.view();
    return { hud: r('#battle-hud'), bottom: r('#battle-bottom'), bar: r('#build-bar'), stage: r('#stage'), view: { H: view.H, stageOffsetY: view.stageOffsetY }, innerH: innerHeight };
  });
  report.checks.safeArea = { insetChain, rects, consoleErrors: console_.length };
  await browser.close();
  console.log('safeArea:', JSON.stringify({ insetChain, rects }));
}

// ---------- 2. card visibility (R1-01) ----------
async function cards() {
  const out = {};
  for (const vp of [{ name: '360x640', width: 360, height: 640 }, { name: '390x844', width: 390, height: 844 }, { name: '430x932', width: 430, height: 932 }]) {
    const { browser, page, console_ } = await launch(vp);
    await page.goto(server.url, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => window.__gameTest && window.__gameTest.app);
    await page.evaluate(() => localStorage.clear());
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForFunction(() => window.__gameTest && window.__gameTest.app);
    await page.tap('#btn-start'); await page.waitForSelector('#screen-select:not(.hidden)');
    await page.tap('[data-node="1"]');
    await page.waitForFunction(() => window.__gameTest.app.battle);
    await page.waitForTimeout(600);
    const res = await page.evaluate(() => {
      const cards = [...document.querySelectorAll('.build-card')].map(c => {
        const b = c.getBoundingClientRect();
        const name = c.querySelector('.bc-name'), cost = c.querySelector('.bc-cost');
        const inside = el => { if (!el) return null; const r = el.getBoundingClientRect(); return { y: +r.y.toFixed(1), bottom: +r.bottom.toFixed(1), fullyIn: r.top >= -0.5 && r.bottom <= innerHeight + 0.5 }; };
        return { unit: c.dataset.unit || 'locked', cardBottom: +b.bottom.toFixed(1), cardH: +b.height.toFixed(1), name: name?.textContent, cost: cost?.textContent, nameRect: inside(name), costRect: inside(cost), clipped: b.bottom > innerHeight + 0.5 || name ? !inside(name)?.fullyIn : null };
      });
      return { innerH: innerHeight, cards };
    });
    out[vp.name] = { innerH: res.innerH, cards: res.cards.map(c => ({ unit: c.unit, cardBottom: c.cardBottom, clipped: c.clipped, nameFullyIn: c.nameRect?.fullyIn, costFullyIn: c.costRect?.fullyIn, name: c.name, cost: c.cost })), consoleErrors: console_.length };
    await page.screenshot({ path: path.join(OUT, `r2_cards_${vp.name}.png`) });
    await browser.close();
    console.log('cards', vp.name, JSON.stringify(out[vp.name].cards.map(c => `${c.unit}:clip=${c.clipped},nameIn=${c.nameFullyIn},costIn=${c.costFullyIn}`)));
  }
  report.checks.cards = out;
  save('r2_cards.json', out);
}

// ---------- 3. resume flow + RNG (R1-02/05) ----------
async function resume() {
  const vp = { width: 390, height: 844 };
  const { browser, page, console_ } = await launch(vp);
  await page.goto(server.url, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__gameTest && window.__gameTest.app);
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__gameTest && window.__gameTest.app);
  // enter battle, build 1 tower, early, reach wave 2
  await page.tap('#btn-start'); await page.waitForSelector('#screen-select:not(.hidden)');
  await page.tap('[data-node="1"]');
  await page.waitForFunction(() => window.__gameTest.app.battle);
  await page.waitForTimeout(600);
  await page.tap('.build-card[data-unit="v2_crossbow"]');
  const p = await page.evaluate(() => { const d = window.__gameTest.view().disks.find(d => d.id === 'P01'); const r = document.getElementById('stage').getBoundingClientRect(); return { x: r.left + d.x, y: r.top + d.y }; });
  await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(200);
  await page.evaluate(() => document.getElementById('btn-early').click());
  for (let i = 0; i < 240; i++) {
    const s = await page.evaluate(() => window.__gameTest.state());
    if (s && s.wave >= 2) break;
    const cv = await page.evaluate(() => { const c = document.getElementById('coach-bar'); return c && !c.classList.contains('hidden'); });
    if (cv) { await page.tap('#coach-ok'); await page.waitForTimeout(150); }
    await page.waitForTimeout(500);
  }
  await page.waitForTimeout(1200);
  const mid = await page.evaluate(() => window.__gameTest.state());
  const cp = await page.evaluate(() => { const j = JSON.parse(localStorage.getItem('cskz_refactor_v2') || 'null'); return j && j.checkpoint ? { waveIdx: j.checkpoint.waveIdx, hasSnap: !!j.checkpoint.snapshot, snapWave: j.checkpoint.snapshot?.waveIdx, snapGold: j.checkpoint.snapshot?.gold, snapHp: j.checkpoint.snapshot?.hp } : null; });
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__gameTest && window.__gameTest.app);
  await page.waitForTimeout(500);
  const homeRecord = await page.evaluate(() => document.getElementById('home-record').textContent);
  // re-enter via normal flow
  await page.tap('#btn-start'); await page.waitForSelector('#screen-select:not(.hidden)');
  await page.tap('[data-node="1"]');
  await page.waitForTimeout(1200);
  const resumed = await page.evaluate(() => window.__gameTest.state());
  // also check what the battle screen offers on entry (resume prompt?)
  const entryUi = await page.evaluate(() => ({
    resultVisible: !document.getElementById('result')?.classList.contains('hidden'),
    pauseVisible: !document.getElementById('pause-overlay')?.classList.contains('hidden'),
    bodyText: document.body.innerText.slice(0, 400),
  }));
  report.checks.resume = { mid, cp, homeRecord, resumed, entryUi };
  save('r2_resume.json', report.checks.resume);
  await browser.close();
  console.log('resume:', JSON.stringify({ midWave: mid?.wave, midGold: mid?.gold, cp, resumed: { wave: resumed?.wave, gold: resumed?.gold, hp: resumed?.hp }, homeRecord }));
}

// ---------- 4. hero button reliability (R1-04) ----------
async function hero() {
  const vp = { width: 390, height: 844 };
  const { browser, page, console_ } = await launch(vp);
  await page.goto(server.url, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__gameTest && window.__gameTest.app);
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__gameTest && window.__gameTest.app);
  await page.tap('#btn-start'); await page.waitForSelector('#screen-select:not(.hidden)');
  await page.tap('[data-node="1"]');
  await page.waitForFunction(() => window.__gameTest.app.battle);
  await page.waitForTimeout(600);
  // geometry overlap check
  const geom = await page.evaluate(() => {
    const hero = document.getElementById('btn-hero').getBoundingClientRect();
    const castle = [...document.querySelectorAll('#stage div,#stage span,#stage b')].find(e => e.textContent.includes('苍狼大帐'));
    const castleR = castle ? castle.getBoundingClientRect() : null;
    return { hero: { x: hero.x, y: hero.y, w: hero.width, h: hero.height }, castle: castleR ? { x: castleR.x, y: castleR.y, w: castleR.width, h: castleR.height } : null, overlap: castleR ? !(hero.right < castleR.x || castleR.right < hero.x || hero.bottom < castleR.y || castleR.bottom < hero.y) : null, heroHidden: document.getElementById('btn-hero').classList.contains('hidden') };
  });
  report.checks.hero = geom;
  await page.screenshot({ path: path.join(OUT, 'r2_hero_geom.png') });
  await browser.close();
  console.log('hero geom:', JSON.stringify(geom));
}

await safeArea();
await cards();
await resume();
await hero();
await server.close();
save('r2_focused.json', report);
console.log('written r2_focused.json');
