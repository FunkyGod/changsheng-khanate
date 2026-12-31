// R3 focused regression: safe-area --sa-* injection, cards 6 viewports, hero overlap, resume flow.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { startStaticServer } from './lib/session.mjs';

const RUN = process.argv[2];
const OUT = path.join(RUN, 'capture');
fs.mkdirSync(OUT, { recursive: true });
const CHROME = (process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe');
const server = await startStaticServer(RUN);
const report = { build: 'cb44a259', checks: {} };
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

// ---------- 1. safe-area: --sa-* injection drives layout chain ----------
async function safeArea() {
  const { browser, page, console_ } = await launch({ width: 360, height: 640 });
  await page.addInitScript(() => {
    localStorage.clear();
    const st = document.createElement('style');
    st.id = 'sa-inject';
    document.documentElement.appendChild(st);
  });
  await page.goto(server.url, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__gameTest && window.__gameTest.app);
  await page.waitForTimeout(400);
  await page.tap('#btn-start'); await page.waitForSelector('#screen-select:not(.hidden)');
  await page.waitForTimeout(300);
  await page.tap('[data-node="1"]');
  await page.waitForFunction(() => window.__gameTest.app.battle);
  await page.waitForTimeout(700);
  const base = await page.evaluate(() => {
    const r = s => { const el = document.querySelector(s); if (!el) return null; const b = el.getBoundingClientRect(); return { y: +b.y.toFixed(1), bottom: +b.bottom.toFixed(1), h: +b.height.toFixed(1) }; };
    const v = window.__gameTest.view();
    return { hud: r('#battle-hud'), bottom: r('#battle-bottom'), stage: r('#stage'), view: { H: v.H, stageOffsetY: v.stageOffsetY }, innerH: innerHeight };
  });
  // inject 44/34 via --sa-* (same chain as real device env)
  await page.evaluate(() => {
    let st = document.getElementById('sa-inject');
    if (!st) { st = document.createElement('style'); st.id = 'sa-inject'; document.head.appendChild(st); }
    st.textContent = ':root { --sa-top: 44px; --sa-bottom: 34px; }';
  });
  await page.waitForTimeout(500);
  await page.evaluate(() => { window.dispatchEvent(new Event('resize')); });
  await page.waitForTimeout(400);
  const shifted = await page.evaluate(() => {
    const r = s => { const el = document.querySelector(s); if (!el) return null; const b = el.getBoundingClientRect(); return { y: +b.y.toFixed(1), bottom: +b.bottom.toFixed(1), h: +b.height.toFixed(1) }; };
    const v = window.__gameTest.view();
    const cards = [...document.querySelectorAll('.build-card')].map(c => { const b = c.getBoundingClientRect(); return +(b.bottom <= innerHeight + 0.5); });
    return { hud: r('#battle-hud'), bottom: r('#battle-bottom'), stage: r('#stage'), view: { H: v.H, stageOffsetY: v.stageOffsetY }, innerH: innerHeight, cardsFit: cards.every(Boolean) };
  });
  await page.screenshot({ path: path.join(OUT, 'r3_sa_injected.png') });
  report.checks.safeArea = { base, shifted, consoleErrors: console_.length };
  await browser.close();
  console.log('safeArea base:', JSON.stringify(base.view), 'shifted:', JSON.stringify(shifted.view), 'cardsFit:', shifted.cardsFit, 'hudH', base.hud?.h, '->', shifted.hud?.h, 'barH', base.bottom?.h, '->', shifted.bottom?.h);
}

// ---------- 2. cards 6 viewports ----------
async function cards() {
  const out = {};
  for (const vp of [{ name: '360x640', width: 360, height: 640 }, { name: '360x800', width: 360, height: 800 }, { name: '390x844', width: 390, height: 844 }, { name: '390x844_dpr3', width: 390, height: 844, dpr: 3 }, { name: '412x915', width: 412, height: 915 }, { name: '430x932', width: 430, height: 932 }]) {
    const { browser, page, console_ } = await launch(vp);
    await page.goto(server.url, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => window.__gameTest && window.__gameTest.app);
    await page.evaluate(() => localStorage.clear());
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForFunction(() => window.__gameTest && window.__gameTest.app);
    await page.tap('#btn-start'); await page.waitForSelector('#screen-select:not(.hidden)');
    await page.waitForTimeout(300);
    await page.tap('[data-node="1"]');
    await page.waitForFunction(() => window.__gameTest.app.battle);
    await page.waitForTimeout(600);
    const res = await page.evaluate(() => {
      const cards = [...document.querySelectorAll('.build-card')].map(c => {
        const b = c.getBoundingClientRect();
        const name = c.querySelector('.bc-name'), cost = c.querySelector('.bc-cost');
        const inV = el => { if (!el) return null; const r = el.getBoundingClientRect(); return r.top >= -0.5 && r.bottom <= innerHeight + 0.5; };
        return { unit: c.dataset.unit || 'locked', cardBottom: +b.bottom.toFixed(1), clipped: b.bottom > innerHeight + 0.5, nameIn: inV(name), costIn: inV(cost), name: name?.textContent, cost: cost?.textContent };
      });
      return { innerH: innerHeight, cards };
    });
    out[vp.name] = { cards: res.cards.map(c => ({ unit: c.unit, clipped: c.clipped, nameIn: c.nameIn, costIn: c.costIn, name: c.name, cost: c.cost })), consoleErrors: console_.length };
    await page.screenshot({ path: path.join(OUT, `r3_cards_${vp.name}.png`) });
    await browser.close();
    console.log('cards', vp.name, out[vp.name].cards.map(c => `${c.unit}:clip=${c.clipped},n=${c.nameIn},c=${c.costIn}`).join(' '));
  }
  report.checks.cards = out;
  save('r3_cards.json', out);
}

// ---------- 3. hero button vs castle label ----------
async function hero() {
  const { browser, page } = await launch({ width: 390, height: 844 });
  await page.goto(server.url, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__gameTest && window.__gameTest.app);
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__gameTest && window.__gameTest.app);
  await page.tap('#btn-start'); await page.waitForSelector('#screen-select:not(.hidden)');
  await page.waitForTimeout(300);
  await page.tap('[data-node="1"]');
  await page.waitForFunction(() => window.__gameTest.app.battle);
  await page.waitForTimeout(1500);
  // hero button = R3 .hero-btn in #hero-bar (replaces R1 #btn-hero)
  const geom = await page.evaluate(() => {
    const hero = document.querySelector('.hero-btn');
    if (!hero) return { missing: true, heroBarExists: !!document.getElementById('hero-bar') };
    const hr = hero.getBoundingClientRect();
    const label = [...document.querySelectorAll('#stage *')].find(e => e.children.length === 0 && e.textContent.trim() === '苍狼大帐');
    const lr = label ? label.getBoundingClientRect() : null;
    const hit = document.elementFromPoint(hr.x + hr.width / 2, hr.y + hr.height / 2);
    return { hero: { x: +hr.x.toFixed(1), y: +hr.y.toFixed(1), w: hr.width, h: hr.height }, label: lr ? { x: +lr.x.toFixed(1), y: +lr.y.toFixed(1), w: lr.width, h: lr.height } : null, heroHidden: hero.classList.contains('hidden'), hitEl: hit ? (hit.id || hit.className || hit.tagName) : 'null' };
  });
  report.checks.hero = geom;
  await page.screenshot({ path: path.join(OUT, 'r3_hero_geom.png') });
  await browser.close();
  console.log('hero:', JSON.stringify(geom));
}

// ---------- 4. resume flow (R2-02) ----------
async function resume() {
  const { browser, page, console_ } = await launch({ width: 390, height: 844 });
  await page.goto(server.url, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__gameTest && window.__gameTest.app);
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__gameTest && window.__gameTest.app);
  await page.tap('#btn-start'); await page.waitForSelector('#screen-select:not(.hidden)');
  await page.waitForTimeout(300);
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
  const cp = await page.evaluate(() => { const j = JSON.parse(localStorage.getItem('cskz_refactor_v2') || 'null'); return j && j.checkpoint ? { waveIdx: j.checkpoint.waveIdx, hasSnap: !!j.checkpoint.snapshot, snap: j.checkpoint.snapshot ? { waveIdx: j.checkpoint.snapshot.waveIdx, gold: j.checkpoint.snapshot.gold, hp: j.checkpoint.snapshot.hp, time: j.checkpoint.snapshot.time, kills: j.checkpoint.snapshot.stats?.kills } : null } : null; });
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__gameTest && window.__gameTest.app);
  await page.waitForTimeout(500);
  const homeUi = await page.evaluate(() => ({ record: document.getElementById('home-record').textContent, continueBtn: (() => { const b = document.getElementById('btn-continue'); return b ? { id: b.id, text: b.textContent.trim(), hidden: b.classList.contains('hidden'), rect: b.getBoundingClientRect().width > 0 } : null; })(), resumeBtn: [...document.querySelectorAll('button')].filter(b => /继续战斗|续战/.test(b.textContent)).map(b => ({ id: b.id, text: b.textContent.trim() })), bodyHasResume: /继续战斗/.test(document.body.innerText) }));
  // enter via 继续战斗 if present, else via select
  let resumed = null, entryPath = 'none';
  if (homeUi.continueBtn && homeUi.continueBtn.rect) {
    await page.click('#btn-continue');
    entryPath = 'home-continue-btn';
    await page.waitForTimeout(1500);
    resumed = await page.evaluate(() => window.__gameTest.state());
  } else if (homeUi.resumeBtn.length) {
    await page.click('#' + homeUi.resumeBtn[0].id);
    entryPath = 'home-resume-btn';
    await page.waitForTimeout(1500);
    resumed = await page.evaluate(() => window.__gameTest.state());
  }
  if (!resumed || !resumed.time) {
    await page.tap('#btn-start'); await page.waitForSelector('#screen-select:not(.hidden)');
    await page.waitForTimeout(400);
    const selUi = await page.evaluate(() => ({ resumePrompt: /继续/.test(document.body.innerText), snippet: document.body.innerText.replace(/\s+/g, ' ').slice(0, 300) }));
    // if a resume dialog appears, click 继续
    const cont = await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(b => b.textContent.trim() === '继续' && b.getBoundingClientRect().width > 0); if (b) { b.click(); return true; } return false; });
    if (cont) { entryPath = 'select-resume-dialog'; await page.waitForTimeout(1500); resumed = await page.evaluate(() => window.__gameTest.state()); }
    else { await page.tap('[data-node="1"]'); entryPath = 'select-fresh'; await page.waitForTimeout(1500); resumed = await page.evaluate(() => window.__gameTest.state()); }
    report.checks.resumeSelectUi = selUi;
  }
  report.checks.resume = { mid, cp, homeUi, entryPath, resumed: resumed ? { wave: resumed.wave, gold: resumed.gold, hp: resumed.hp, time: +resumed.time.toFixed(2) } : null };
  save('r3_resume.json', report.checks.resume);
  await browser.close();
  console.log('resume:', JSON.stringify({ midWave: mid?.wave, midT: +mid?.time?.toFixed(1), cp: cp?.snap, entryPath, resumed: report.checks.resume.resumed }));
}

await safeArea();
await cards();
await hero();
await resume();
await server.close();
save('r3_focused.json', report);
console.log('written r3_focused.json');
