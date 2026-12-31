// WebKit engine compatibility audit (Playwright WebKit 27.2, desktop engine — NOT iOS Safari真机).
// Covers boot/WebGL/home/battle-entry/UI audit/touch build/early button at 360x640 + 390x844.
import fs from 'node:fs';
import path from 'node:path';
import { webkit } from 'playwright-core';
import { startStaticServer } from './lib/session.mjs';

const RUN = process.argv[2];
const OUT = path.join(RUN, 'capture');
fs.mkdirSync(OUT, { recursive: true });
const server = await startStaticServer(RUN);
const report = { engine: 'Playwright WebKit 27.2 (webkit-2413, desktop)', note: 'WebKit 引擎兼容测试；非 iOS 真机 Safari，非 WebView 容器', viewports: {} };

for (const vp of [{ name: '360x640', width: 360, height: 640 }, { name: '390x844', width: 390, height: 844 }]) {
  const browser = await webkit.launch({ args: ['--no-startup-window'] });
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  const console_ = [], pageerrors = [], reqfail = [];
  page.on('console', m => { if (m.type() === 'error') console_.push(m.text()); });
  page.on('pageerror', e => pageerrors.push(String(e)));
  page.on('requestfailed', r => reqfail.push(r.url()));
  let fatal = null;
  try {
    await page.goto(server.url, { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForFunction(() => window.__gameTest && window.__gameTest.app, null, { timeout: 20000 });
    const info = await page.evaluate(() => ({
      webgl: (() => { try { const c = document.createElement('canvas'); const g = c.getContext('webgl2') || c.getContext('webgl'); const d = g && g.getExtension('WEBGL_debug_renderer_info'); return d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : 'unknown'; } catch (e) { return 'err:' + e; } })(),
      dpr: window.devicePixelRatio, ua: navigator.userAgent,
    }));
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(OUT, `webkit_home_${vp.name}.png`) });
    await page.tap('#btn-start');
    await page.waitForSelector('#screen-select:not(.hidden)');
    await page.tap('[data-action="enter-lv01"]');
    await page.waitForFunction(() => window.__gameTest.app.battle, null, { timeout: 15000 });
    await page.waitForTimeout(900);
    // touch build flow
    await page.tap('.build-card[data-unit="v2_crossbow"]');
    const pt = await page.evaluate(() => { const d = window.__gameTest.view().disks.find(d => d.id === 'P01'); const r = document.getElementById('stage').getBoundingClientRect(); return { x: r.left + d.x, y: r.top + d.y }; });
    await page.touchscreen.tap(pt.x, pt.y);
    await page.waitForTimeout(250);
    const afterBuild = await page.evaluate(() => ({ gold: window.__gameTest.state().gold, towers: window.__gameTest.app.battle.towers.length }));
    await page.evaluate(() => document.getElementById('btn-early').click());
    await page.waitForTimeout(2500);
    const mid = await page.evaluate(() => window.__gameTest.state());
    await page.screenshot({ path: path.join(OUT, `webkit_battle_${vp.name}.png`) });
    const audit = await page.evaluate(() => {
      const cards = [...document.querySelectorAll('.build-card')].map(c => { const r = c.getBoundingClientRect(); return { unit: c.dataset.unit, clipped: r.bottom > innerHeight + 0.5, h: r.height }; });
      const disks = (window.__gameTest.view().disks || []).map(d => { const sr = document.getElementById('stage').getBoundingClientRect(); const cx = sr.left + d.x, cy = sr.top + d.y; return { id: d.id, inViewport: cx >= 0 && cx <= innerWidth && cy >= 0 && cy <= innerHeight }; });
      const stage = document.getElementById('stage').getBoundingClientRect();
      return { cards, disksOk: disks.every(d => d.inViewport), nDisks: disks.length, stageShare: +(stage.height / innerHeight).toFixed(3), state: window.__gameTest.state() };
    });
    report.viewports[vp.name] = { info, afterBuild, mid: { phase: mid.phase, wave: mid.wave, gold: mid.gold }, audit, consoleErrors: console_, pageerrors, reqfail };
  } catch (e) { fatal = String(e); report.viewports[vp.name] = { fatal, consoleErrors: console_, pageerrors, reqfail }; }
  await browser.close();
  console.log('webkit', vp.name, fatal ? 'FATAL ' + fatal.slice(0, 120) : 'done', 'buildTowers', report.viewports[vp.name].afterBuild?.towers);
}
await server.close();
fs.writeFileSync(path.join(OUT, 'webkit_audit.json'), JSON.stringify(report, null, 2));
console.log('written webkit_audit.json');
