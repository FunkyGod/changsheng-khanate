// 真实触摸（CDP touchscreen）验收：三视口 10 塔位全点可及 + 道路点无效
import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: (process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'), args: ['--enable-unsafe-swiftshader'] });
const out = {};
for (const [w, h] of [[360, 640], [360, 800], [390, 844], [412, 915], [430, 932]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(e.message.slice(0, 120)));
  await page.goto('http://localhost:5199/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  await page.evaluate(() => { localStorage.removeItem('cskz_refactor_v2'); window.__gameTest.startBattle(); });
  await page.waitForTimeout(1200);
  const client = await ctx.newCDPSession(page);
  const disks = await page.evaluate(() => {
    const rect = document.querySelector('#stage').getBoundingClientRect();
    return window.__gameTest.view().disks.map(d => ({ id: d.id, x: Math.round(rect.left + d.x), y: Math.round(rect.top + d.y) }));
  });
  const results = [];
  for (const d of disks) {
    // 真实触摸点塔位中心
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: d.x, y: d.y }] });
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForTimeout(60);
    const got = await page.evaluate(() => {
      const T = window.__gameTest;
      // 选中塔位后 activePad 或提示
      return T.app.activePad || (T.app.selectedUnit ? 'unitSel' : null);
    });
    results.push({ id: d.id, hit: !!got });
  }
  // 道路点验证（选兵种后点道路中央 (48,32) 应不建塔）
  await page.evaluate(() => { const T = window.__gameTest; T.app.selectedUnit = 'v2_crossbow'; });
  const roadHit = await page.evaluate(() => {
    const rect = document.querySelector('#stage').getBoundingClientRect();
    const v = window.__gameTest.view();
    return { x: rect.left + v.left + 48 * v.scale, y: rect.top + v.top + 32 * v.scale };
  });
  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: Math.round(roadHit.x), y: Math.round(roadHit.y) }] });
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(60);
  const towers = await page.evaluate(() => window.__gameTest.app.battle.towers.length);
  // 建造栏控件：图/名/费可视完整 + 可点矩形 ≥44
  const ui = await page.evaluate(() => {
    const bar = document.querySelector('#build-bar').getBoundingClientRect();
    const cards = [...document.querySelectorAll('.build-card')].map(el => {
      const r = el.getBoundingClientRect();
      const name = el.querySelector('.bc-name').getBoundingClientRect();
      const cost = el.querySelector('.bc-cost').getBoundingClientRect();
      const img = el.querySelector('img').getBoundingClientRect();
      const vis = (x) => x.bottom <= bar.bottom + 1 && x.top >= bar.top - 1;
      return { w: Math.round(r.width), h: Math.round(r.height), nameVis: vis(name), costVis: vis(cost), imgVis: vis(img), nameH: Math.round(name.height) };
    });
    const early = document.querySelector('#btn-early').getBoundingClientRect();
    return { cards, early: { w: Math.round(early.width), h: Math.round(early.height) } };
  });
  out[`${w}x${h}`] = { disks: disks.length, touchedOk: results.filter(r => r.hit).length, roadBuildTowers: towers, ui, errs };
  await ctx.close();
}
console.log(JSON.stringify(out, null, 1));
await browser.close();
