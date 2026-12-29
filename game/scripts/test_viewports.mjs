import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'] });
for (const vp of [{ w: 360, h: 640 }, { w: 390, h: 844 }, { w: 430, h: 932 }, { w: 320, h: 568 }]) {
  const page = await browser.newPage({ viewport: { width: vp.w, height: vp.h }, deviceScaleFactor: 2 });
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.goto('http://localhost:5177/?reset=1', { waitUntil: 'load' }); await page.waitForTimeout(400);
  const home = await page.evaluate(() => {
    const vis = Array.from(document.querySelectorAll('#screen-home button')).filter(b => b.offsetParent !== null);
    const small = vis.map(b => { const r = b.getBoundingClientRect(); return { t: b.textContent.trim().slice(0,6), w: Math.round(r.width), h: Math.round(r.height), bot: Math.round(r.bottom) }; }).filter(x => x.w < 44 || x.h < 44);
    return { sw: document.documentElement.scrollWidth, iw: innerWidth, sh: document.documentElement.scrollHeight, ih: innerHeight, small, offscreen: vis.filter(b => b.getBoundingClientRect().bottom > innerHeight + 1).length };
  });
  await page.locator('[data-action="nav-map"]').first().click(); await page.waitForTimeout(200);
  const map = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth, nodes: document.querySelectorAll('.map-node').length, detailH: Math.round(document.querySelector('.node-detail').getBoundingClientRect().height) }));
  await page.locator('[data-action="enter-battle"]').click(); await page.waitForTimeout(500);
  const battle = await page.evaluate(() => {
    const st = document.querySelector('#battle-stage').getBoundingClientRect();
    const panel = document.querySelector('#bottom-panel').getBoundingClientRect();
    const cards = Array.from(document.querySelectorAll('.build-card')).map(c => { const r = c.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) }; });
    const btns = Array.from(document.querySelectorAll('#screen-battle button')).filter(b => b.offsetParent !== null).map(b => { const r = b.getBoundingClientRect(); return { a: b.dataset.action || b.id || b.className, w: Math.round(r.width), h: Math.round(r.height) }; }).filter(x => x.w < 32 || x.h < 32);
    return { sw: document.documentElement.scrollWidth, iw: innerWidth, stage: { w: Math.round(st.width), h: Math.round(st.height) }, panelH: Math.round(panel.height), cards: cards[0], smallBtns: btns.slice(0,8) };
  });
  console.log(vp.w + 'x' + vp.h, JSON.stringify({ home, map, battle, errs }));
  await page.close();
}
await browser.close();
