import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const logs = []; page.on('console', m => { if (m.type()==='error') logs.push(m.text()); }); page.on('pageerror', e => logs.push('ERR ' + e.message));
await page.goto('http://localhost:5177/?reset=1', { waitUntil: 'load' }); await page.waitForTimeout(900);
await page.screenshot({ path: '../tests/web_screenshots/web_home.png' });
await page.locator('[data-action="nav-map"]').first().click(); await page.waitForTimeout(500);
await page.screenshot({ path: '../tests/web_screenshots/web_map.png' });
// seed some territory for a richer map view
await page.evaluate(() => { const T = window.__gameTest; const s = T.state; for (let i=1;i<=4;i++) s.territory['N'+i]={stars:3,firstClearAt:Date.now()}; s.currencies.cattle=5000; s.currencies.silk=1200; s.currencies.silver=3600; });
await page.locator('[data-action="nav-home"]').first().click(); await page.waitForTimeout(300);
await page.locator('[data-action="open-recruit"]').first().click(); await page.waitForTimeout(250);
await page.screenshot({ path: '../tests/web_screenshots/web_recruit.png' });
await page.locator('.modal-close').first().click();
await page.locator('[data-action="nav-map"]').first().click(); await page.waitForTimeout(300);
await page.locator('.map-node[data-node="4"]').click(); await page.waitForTimeout(250);
await page.locator('[data-action="enter-battle"]').click(); await page.waitForTimeout(700);
// place several towers & start wave
await page.evaluate(() => {
  const T = window.__gameTest, e = T.app.engine; e.gold = 9999; e.meta.factionUnlocked = { yuan:true, chagatai:true, ilkhan:true, goldenhorde:true, special:true }; e.meta.chagataiUnlocked=true; e.commandCap=14;
  const slots = e.slots.filter(s => s.type === 'T' || s.type === 'H' || s.type === 'M');
  const defs = ['kesig_archer','siege_trebuchet','chagatai_rider','ordu_pavilion','chagatai_antibeast','ilkhan_alchemy'];
  slots.slice(0, 8).forEach((s, i) => { e._forceBuild(defs[i % defs.length], s.x, s.y, i < 2 ? 6 : 4, i % 2 ? 'B' : 'A', true); });
  e.breach = null; e.startWave(true);
});
await page.waitForTimeout(1800);
await page.screenshot({ path: '../tests/web_screenshots/web_battle.png' });
// tower panel
await page.evaluate(() => { const T = window.__gameTest, e = T.app.engine; const t = e.towers.find(x => !x.dead); T.app.selectedTowerUid = t.uid; T.app.renderer.selectedUid = t.uid; });
await page.locator('.build-card').first().click(); await page.waitForTimeout(200);
const st = await page.evaluate(() => ({ screen: window.__game.screen, towers: window.__gameTest.battle.towers.length, enemies: window.__gameTest.battle.enemies, warm: window.__gameTest.battle.wave, tabs: document.querySelectorAll('.build-card').length }));
console.log(JSON.stringify({ st, logs }, null, 1));
await browser.close();
