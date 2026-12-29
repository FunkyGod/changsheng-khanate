import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
const logs = []; page.on('console', m => { if (m.type()==='error') logs.push(m.text()); }); page.on('pageerror', e => logs.push('PAGEERR ' + e.message + '\n' + (e.stack||'').split('\n').slice(0,4).join('\n')));
await page.goto('http://localhost:5177/?reset=1', { waitUntil: 'load' }); await page.waitForTimeout(400);
const out = {};
// prestige flow
await page.evaluate(() => {
  const s = window.__gameTest.state;
  for (let i=1;i<=4;i++) s.territory['N'+i] = { stars: 3, firstClearAt: Date.now() };
  s.offline.lastTs = Date.now();
});
await page.locator('[data-action="open-prestige"]').first().click(); await page.waitForTimeout(200);
const before = await page.evaluate(() => window.__gameTest.state.prestige.seals);
await page.locator('[data-action="prestige-ask"]').click(); await page.waitForTimeout(150);
await page.locator('[data-action="confirm-yes"]').click(); await page.waitForTimeout(250);
out.prestige = await page.evaluate(() => ({ seals: window.__gameTest.state.prestige.seals, count: window.__gameTest.state.prestige.count, territory: Object.keys(window.__gameTest.state.territory).length, genghis: window.__gameTest.state.heroes.hero_genghis.owned }));
// buy talent
const talBtn = page.locator('[data-action="talent-up"]').first();
if (await talBtn.count()) { const b = await page.evaluate(() => JSON.stringify(window.__gameTest.state.talents)); await talBtn.click(); await page.waitForTimeout(150); out.talent = await page.evaluate(() => window.__gameTest.state.talents); }
await page.locator('.modal-close').first().click();
// seed for endless
await page.evaluate(() => { const s = window.__gameTest.state; s.territory['N1'] = { stars: 3, firstClearAt: Date.now() }; s.currencySnapshot = JSON.stringify(s.currencies); });
// reload state sync? syncUnlocks ran after prestige? N1 just added manually; UI endless modal checks endlessUnlocked(s) directly yes
await page.locator('[data-action="open-endless"]').first().click(); await page.waitForTimeout(200);
out.endlessModal = await page.locator('[data-action="endless-start"]').count();
if (await page.locator('[data-action="endless-start"]').count()) {
  await page.locator('[data-action="endless-start"]').click(); await page.waitForTimeout(500);
  out.mode = await page.evaluate(() => window.__gameTest.app.engine && window.__gameTest.app.engine.mode);
  const r = await page.evaluate(() => {
    const e = window.__gameTest.app.engine; const s = window.__gameTest.state;
    const before = { silver: s.currencies.silver, seals: s.prestige.seals };
    e.wavesCleared = 5; e.bossKills = 1; e.bonusSilver = 20; e.endBattle('defeat');
    return { before };
  });
  await page.waitForTimeout(400);
  out.endlessResult = await page.evaluate(() => ({ silverDelta: window.__gameTest.state.currencies.silver, seals: window.__gameTest.state.prestige.seals, modal: !!document.querySelector('.result-card'), title: (document.querySelector('.res-banner')||{}).textContent }));
  await page.locator('[data-action="result-map"]').click(); await page.waitForTimeout(200);
}
// loop errors test: start battle N4, place towers, run boss wave 12, finish
out.resumeCheck = await page.evaluate(() => JSON.stringify(window.__gameTest.state.pendingBattle));
out.logs = logs.slice(0,8);
console.log(JSON.stringify(out, null, 1));
await browser.close();
