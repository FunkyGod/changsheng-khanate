// R2: select-screen DOM inspection + ?lowfx=1 sprite-tier reality check.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { startStaticServer } from './lib/session.mjs';

const RUN = process.argv[2];
const OUT = path.join(RUN, 'capture');
const CHROME = (process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe');
const server = await startStaticServer(RUN);
const browser = await chromium.launch({ executablePath: CHROME, args: ['--use-gl=swiftshader'] });
const report = {};

// --- 1. select DOM ---
{
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })).newPage();
  await page.goto(server.url, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__gameTest && window.__gameTest.app);
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__gameTest && window.__gameTest.app);
  await page.tap('#btn-start');
  await page.waitForSelector('#screen-select:not(.hidden)');
  await page.waitForTimeout(500);
  report.selectDom = await page.evaluate(() => ({
    html: document.getElementById('select-list').innerHTML.slice(0, 1200),
    nButtons: document.querySelectorAll('#select-list button').length,
    firstBtns: [...document.querySelectorAll('#select-list button')].slice(0, 4).map(b => ({ cls: b.className, disabled: b.disabled, ds: { ...b.dataset } })),
  }));
  await page.screenshot({ path: path.join(OUT, 'r2_select_dom.png') });
  await page.close();
  console.log('select:', report.selectDom.nButtons, 'buttons;', report.selectDom.firstBtns.map(b => JSON.stringify(b.ds)).join(' '));
}

// --- 2. ?lowfx=1 ---
{
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })).newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(server.url + '?lowfx=1', { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__gameTest && window.__gameTest.app);
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__gameTest && window.__gameTest.app);
  report.lowfxBoot = await page.evaluate(() => ({ useSprites: window.__gameTest.app.useSprites, lowFx: window.__gameTest.app.scene?.lowFx }));
  await page.tap('#btn-start'); await page.waitForSelector('#screen-select:not(.hidden)'); await page.waitForTimeout(300);
  await page.tap('[data-node="1"]');
  await page.waitForFunction(() => window.__gameTest.app.battle);
  await page.waitForTimeout(800);
  // build a tower, start wave, let enemies walk in
  await page.tap('.build-card[data-unit="v2_crossbow"]');
  const p = await page.evaluate(() => { const d = window.__gameTest.view().disks.find(d => d.id === 'P01'); const r = document.getElementById('stage').getBoundingClientRect(); return { x: r.left + d.x, y: r.top + d.y }; });
  await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(200);
  await page.evaluate(() => document.getElementById('btn-early').click());
  for (let i = 0; i < 60; i++) {
    const s = await page.evaluate(() => window.__gameTest.state());
    if (s && (s.time > 12 || s.finished)) break;
    const cv = await page.evaluate(() => { const c = document.getElementById('coach-bar'); return c && !c.classList.contains('hidden'); });
    if (cv) await page.tap('#coach-ok').catch(() => {});
    await page.waitForTimeout(500);
  }
  report.lowfxRuntime = await page.evaluate(() => {
    const scene = window.__gameTest.app.scene;
    return {
      useSprites: window.__gameTest.app.useSprites,
      sceneKeys: Object.keys(scene).filter(k => /sprite|Sprite|atlas|fallback/i.test(k)),
      hasSpriteUnits: !!(scene.spriteUnits && (typeof scene.spriteUnits.draw === 'function' || Array.isArray(scene.spriteUnits.list) || scene.spriteUnits.size > 0)),
      glbChildren: scene.scene ? scene.scene.children.length : null,
      units3dChildren: document.getElementById('units3d').children.length,
    };
  });
  await page.screenshot({ path: path.join(OUT, 'r2_lowfx_combat.png') });
  report.lowfxErrors = errors;
  await page.close();
  console.log('lowfx:', JSON.stringify(report.lowfxBoot), JSON.stringify(report.lowfxRuntime));
}

await browser.close();
await server.close();
fs.writeFileSync(path.join(OUT, 'r2_probe2.json'), JSON.stringify(report, null, 2));
console.log('written r2_probe2.json');
