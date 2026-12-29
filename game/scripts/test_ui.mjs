import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const logs = [];
page.on('console', m => { if (m.type() === 'error') logs.push('[err] ' + m.text()); });
page.on('pageerror', e => logs.push('[pageerror] ' + e.message + '\n' + (e.stack||'').split('\n').slice(0,6).join('\n')));
await page.goto('http://localhost:5177/?reset=1', { waitUntil: 'load' });
await page.waitForTimeout(700);
const metrics = {};
metrics.home = await page.evaluate(() => ({
  scrollW: document.documentElement.scrollWidth, innerW: innerWidth, scrollH: document.documentElement.scrollHeight, innerH: innerHeight,
  buttons: Array.from(document.querySelectorAll('#screen-home button')).map(b => { const r = b.getBoundingClientRect(); return { t: b.textContent.trim().slice(0,10), w: Math.round(r.width), h: Math.round(r.height) }; }),
  overflow: Array.from(document.querySelectorAll('#screen-home *')).filter(el => { const r = el.getBoundingClientRect(); return r.right > innerWidth + 1 || r.left < -1; }).slice(0,5).map(el => el.className),
}));
// click map
await page.locator('[data-action="nav-map"]').click();
await page.waitForTimeout(500);
metrics.map = await page.evaluate(() => ({
  scrollW: document.documentElement.scrollWidth, innerW: innerWidth,
  detail: !!document.querySelector('.node-detail'), nodes: document.querySelectorAll('.map-node').length,
  nodeRects: Array.from(document.querySelectorAll('.map-node')).slice(0,3).map(n => { const r = n.getBoundingClientRect(); return {w: Math.round(r.width), h: Math.round(r.height)}; }),
  detailRect: (() => { const r = document.querySelector('.node-detail').getBoundingClientRect(); return {t: Math.round(r.top), b: Math.round(r.bottom), h: Math.round(r.height)}; })(),
}));
await page.screenshot({ path: './tests_tmp_map.png' });
// enter battle
await page.locator('[data-action="enter-battle"]').click();
await page.waitForTimeout(700);
metrics.battle = await page.evaluate(() => ({
  screen: window.__game.screen, tokens: !!document.querySelector('#gl-canvas'),
  stage: (() => { const r = document.querySelector('#battle-stage').getBoundingClientRect(); return {w: Math.round(r.width), h: Math.round(r.height)}; })(),
  panel: (() => { const r = document.querySelector('#bottom-panel').getBoundingClientRect(); return {w: Math.round(r.width), h: Math.round(r.height)}; })(),
  buildCards: document.querySelectorAll('.build-card').length,
  scrollW: document.documentElement.scrollWidth,
  heroSlots: document.querySelectorAll('.hero-slot').length,
}));
// click build card (kesig archer first)
await page.locator('.build-card').first().click();
await page.waitForTimeout(200);
const targetSlot = await page.evaluate(() => {
  const e = window.__game.engine; const slots = e.slots.filter(s => s.type === 'T');
  // choose slot that is visible: project using renderer
  let best = slots[0], bc = null;
  for (const s of slots) {
    const p = window.__game.renderer.project(s.x + 0.5, 0, s.y + 0.5);
    const r = document.querySelector('#battle-stage').getBoundingClientRect();
    if (p.x > 20 && p.x < r.width - 20 && p.y > 20 && p.y < r.height - 50) { best = s; bc = { x: r.left + p.x, y: r.top + p.y }; break; }
  }
  return { slot: best, client: bc };
});
console.log('targetSlot', JSON.stringify(targetSlot));
if (targetSlot.client) {
  await page.mouse.click(targetSlot.client.x, targetSlot.client.y);
  await page.waitForTimeout(300);
  metrics.afterBuild = await page.evaluate(() => ({ towers: window.__game.engine.towers.map(t => ({ def: t.baseId, x: t.x, y: t.y, lv: t.level })), gold: Math.floor(window.__game.engine.gold), hint: document.querySelector('#bp-hint') && document.querySelector('#bp-hint').textContent }));
  // click tower to select
  await page.mouse.click(targetSlot.client.x, targetSlot.client.y);
  await page.waitForTimeout(300);
  metrics.afterSelect = await page.evaluate(() => ({ towerPanel: !!document.querySelector('.tower-panel'), txt: (document.querySelector('.tower-panel')||{}).textContent ? document.querySelector('.tower-panel').textContent.slice(0,160) : '' }));
  // try upgrade button if visible
  const upg = page.locator('[data-action="b-upgrade"]');
  if (await upg.count()) { await upg.click(); await page.waitForTimeout(250); metrics.afterUpgrade = await page.evaluate(() => window.__game.engine.towers.map(t => ({ lv: t.level, gold: Math.floor(window.__game.engine.gold) }))); }
}
await page.screenshot({ path: './tests_tmp_battle_ui.png' });
// start wave button via UI
const sw = page.locator('#btn-start-wave');
if (await sw.count()) { await sw.click(); await page.waitForTimeout(1400); metrics.afterStart = await page.evaluate(() => ({ phase: window.__game.engine.phase, wave: window.__game.engine.wave, enemies: window.__game.engine.enemies.length })); }
metrics.logs = logs.slice(0, 8);
console.log(JSON.stringify(metrics, null, 1));
await browser.close();
