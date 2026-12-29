import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
const logs = []; page.on('console', m => { if (m.type()==='error') logs.push(m.text()); }); page.on('pageerror', e => logs.push('ERR ' + e.message + ' ' + (e.stack||'').slice(0,300)));
await page.goto('http://localhost:5177/?reset=1', { waitUntil: 'load' });
await page.waitForTimeout(500);
await page.evaluate(() => { const T = window.__gameTest; T.startBattle(4, { speed: 1 }); T.placeTower('kesig_archer', 3, 1, 1, null); });
await page.evaluate(() => { const T=window.__gameTest; const e=T.app.engine; e.gold=99999; T.placeTower('siege_trebuchet', 5, 1, 1, null); T.upgradeTower(e.towers[0].uid); T.startWave(true); });
await page.waitForTimeout(2500);
const info = await page.evaluate(() => {
  const r = window.__game.renderer; const glb = r.glb;
  return { ready: glb.ready, total: glb.models.length, failed: glb.failed, towerViews: r.towerViews.size, enemyViews: r.enemyViews.size, glbFlags: Array.from(r.towerViews.values()).map(v => ({ glb: !!v.userData.glb, children: v.children.length })), enemyFlags: Array.from(r.enemyViews.values()).map(v => ({ glb: !!v.userData.glb, children: v.children.length })), sceneChildren: r.scene.children.length };
});
console.log(JSON.stringify(info, null, 1)); console.log('logs', logs.slice(0,10));
await browser.close();
