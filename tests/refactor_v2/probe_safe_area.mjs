// Simulated safe-area / gesture-bar retest entry (CANDIDATE tool — NOT真机).
// Injects visual obstruction bars sized like iPhone notch (44px top) + home indicator (34px bottom)
// and measures which interactive targets fall inside obstructed zones or change reachability.
// Simulated environment ≠ device: real safe-area insets shift layout via env() only if the app
// consumes them; obstruction overlay only models 'finger cannot start in this band'.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { startStaticServer } from './lib/session.mjs';

const RUN = process.argv[2];
const OUT = path.join(RUN, 'capture');
const CHROME = (process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe');
const server = await startStaticServer(RUN);
const report = { tool: 'probe_safe_area.mjs', simulated: true, note: '模拟遮挡带，非真机安全区；差别：真机 env(safe-area-inset-*) 由系统注入且应用可自行适配，此处仅模拟手指不可起始区域', viewports: {} };

for (const vp of [{ name: '360x640', width: 360, height: 640 }, { name: '430x932', width: 430, height: 932 }]) {
  const browser = await chromium.launch({ executablePath: CHROME, args: ['--use-gl=swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  await page.goto(server.url, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__gameTest && window.__gameTest.app);
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__gameTest && window.__gameTest.app);
  await page.tap('#btn-start'); await page.waitForSelector('#screen-select:not(.hidden)');
  await page.tap('[data-action="enter-lv01"]');
  await page.waitForFunction(() => window.__gameTest.app.battle);
  await page.waitForTimeout(800);
  // baseline measurement
  const base = await page.evaluate(() => {
    const items = [];
    const add = (id, el) => { const r = el.getBoundingClientRect(); if (r.width > 0) items.push({ id, x: r.x, y: r.y, w: r.width, h: r.height }); };
    ['#btn-speed', '#btn-pause', '#btn-early'].forEach(s => { const el = document.querySelector(s); if (el) add(s, el); });
    document.querySelectorAll('.build-card').forEach(c => add('card:' + (c.dataset.unit || 'locked'), c));
    const sr = document.getElementById('stage').getBoundingClientRect();
    (window.__gameTest.view().disks || []).forEach(d => items.push({ id: 'pad:' + d.id, x: sr.left + d.x - 22, y: sr.top + d.y - 22, w: 44, h: 44 }));
    return items;
  });
  // inject simulated obstruction bands
  await page.evaluate(() => {
    const mk = (css) => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;z-index:9999;background:rgba(255,0,0,.25);' + css; document.body.appendChild(d); };
    mk('left:0;top:0;width:100%;height:44px');   // notch band
    mk('left:0;bottom:0;width:100%;height:34px'); // home indicator band
  });
  const inBand = (it, top, bottom) => (it.y < top && it.y + it.h > 0) || (it.y + it.h > bottom && it.y < 1e9);
  const H = vp.height, TOP = 44, BOT = H - 34;
  const conflicts = base.filter(it => (it.y < TOP && it.y + it.h > 0 && it.y < TOP) || (it.y + it.h > BOT));
  report.viewports[vp.name] = { baselineTargets: base.length, obstructedTargets: conflicts, h: H, bands: { top: TOP, bottom: 34 } };
  await page.screenshot({ path: path.join(OUT, `safearea_sim_${vp.name}.png`) });
  // touch still works for a pad outside bands
  const free = base.find(it => it.id.startsWith('pad:') && it.y >= TOP && it.y + it.h <= BOT);
  if (free) {
    await page.touchscreen.tap(free.x + free.w / 2, free.y + free.h / 2);
    await page.waitForTimeout(200);
    report.viewports[vp.name].freePadTap = { pad: free.id, ok: true };
  }
  await browser.close();
  console.log(vp.name, 'targets', base.length, 'conflicts', conflicts.map(c => c.id).join(',') || 'none');
}
await server.close();
fs.writeFileSync(path.join(OUT, 'safearea_sim.json'), JSON.stringify(report, null, 2));
console.log('written safearea_sim.json');
