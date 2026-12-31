// R1 layout/safe-area adaptation probe (simulation, NOT device).
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { startStaticServer } from './lib/session.mjs';
const RUN = process.argv[2];
const OUT = path.join(RUN, 'capture');
const CHROME = (process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe');
const server = await startStaticServer(RUN);
const report = { simulated: true, viewports: {} };

for (const vp of [{ name: '360x640', width: 360, height: 640 }, { name: '430x932', width: 430, height: 932 }]) {
  const browser = await chromium.launch({ executablePath: CHROME, args: ['--use-gl=swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  await page.goto(server.url, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__gameTest && window.__gameTest.app);
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__gameTest && window.__gameTest.app);
  // 1) empirical cssInset (app's JS-level inset source)
  const insetProbe = await page.evaluate(() => ({
    raw: getComputedStyle(document.documentElement).getPropertyValue('safe-area-inset-top'),
    parsed: parseFloat(getComputedStyle(document.documentElement).getPropertyValue('safe-area-inset-top')) || 0,
    afterInlineSet: (() => { document.documentElement.style.setProperty('safe-area-inset-top', '44px'); const v = getComputedStyle(document.documentElement).getPropertyValue('safe-area-inset-top'); document.documentElement.style.removeProperty('safe-area-inset-top'); return v; })(),
  }));
  await page.tap('#btn-start'); await page.waitForSelector('#screen-select:not(.hidden)');
  await page.tap('[data-action="enter-lv01"]');
  await page.waitForFunction(() => window.__gameTest.app.battle);
  await page.waitForTimeout(700);
  // 2) real rects @ battle
  const measure = () => page.evaluate(() => {
    const r = s => { const el = document.querySelector(s); if (!el) return null; const b = el.getBoundingClientRect(); return { x: +b.x.toFixed(1), y: +b.y.toFixed(1), w: +b.width.toFixed(1), h: +b.height.toFixed(1), bottom: +b.bottom.toFixed(1) }; };
    const cards = [...document.querySelectorAll('.build-card')].map(c => {
      const b = c.getBoundingClientRect();
      const name = c.querySelector('.bc-name'); const cost = c.querySelector('.bc-cost');
      const nameClip = name ? (name.getBoundingClientRect().bottom > b.bottom + 0.5 || name.getBoundingClientRect().top < b.top - 0.5) : null;
      const costClip = cost ? (cost.getBoundingClientRect().bottom > b.bottom + 0.5) : null;
      return { unit: c.dataset.unit || 'locked', y: +b.y.toFixed(1), h: +b.height.toFixed(1), bottom: +b.bottom.toFixed(1), nameClip, costClip, innerOverflow: [...c.querySelectorAll('*')].some(el => el.scrollHeight > el.clientHeight + 1 && el.clientHeight > 0) };
    });
    return {
      hud: r('#battle-hud'), bottom: r('#battle-bottom'), bar: r('#build-bar'), stage: r('#stage'),
      speed: r('#btn-speed'), pause: r('#btn-pause'), early: r('#btn-early'),
      innerH: innerHeight, cards,
      view: { W: window.__gameTest.view().W, H: window.__gameTest.view().H, stageOffsetY: window.__gameTest.view().stageOffsetY },
      selT: (window.__gameTest.app.perf && window.__gameTest.app.perf.lastTaps) || (window.__gameTest.app && (window.__gameTest.app.__tapLog || null)),
    };
  });
  const base = await measure();
  // 3) controlled CSS-var adaptation: shift layout as if 44/34 insets were consumed by layout layer
  await page.evaluate(() => {
    document.documentElement.style.setProperty('--hud-h', '100px');   // 56+44
    document.documentElement.style.setProperty('--bar-h', '130px');   // 96+34
  });
  await page.waitForTimeout(400);
  const shifted = await measure();
  await page.screenshot({ path: path.join(OUT, `r1_layout_${vp.name}.png`) });
  // 4) tap top button in shifted layout (its rect moved) — real coordinate tap
  const sp = shifted.speed;
  await page.touchscreen.tap(sp.x + sp.w / 2, sp.y + sp.h / 2);
  await page.waitForTimeout(250);
  const speedText = await page.evaluate(() => document.getElementById('btn-speed').textContent);
  report.viewports[vp.name] = { insetProbe, base, shifted, speedTextAfterTap: speedText, usedRectSource: 'JS layoutBattle: hudH=56+cssInset(top), barH=96+cssInset(bottom); css 消费 --hud-h/--bar-h 与 env() padding；App.view(usedRect) 由 JS 计算' };
  await browser.close();
  console.log(vp.name, 'insetProbe', JSON.stringify(insetProbe), '| base cards bottom', base.cards[0].bottom, 'innerH', base.innerH, '| shifted speed y', base.speed.y, '->', shifted.speed.y, '| tap speed =>', speedText);
}
await server.close();
fs.writeFileSync(path.join(OUT, 'r1_layout_probe.json'), JSON.stringify(report, null, 2));
console.log('written r1_layout_probe.json');
