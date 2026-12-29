import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const errs = []; page.on('console', m => { if (m.type()==='error') errs.push(m.text()); }); page.on('pageerror', e => errs.push('PAGEERR ' + e.message + '\n' + (e.stack||'').split('\n').slice(0,4).join('\n')));
await page.goto('http://localhost:5177/?reset=1', { waitUntil: 'load' }); await page.waitForTimeout(500);
const out = {};
// D-01: screens hidden
out.screenStyles = await page.evaluate(() => Array.from(document.querySelectorAll('.screen')).map(el => ({ id: el.id, disp: getComputedStyle(el).display, active: el.classList.contains('active') })));
// D-02: mainline victory doesn't pollute maxWaveRecord
await page.evaluate(() => { const T = window.__gameTest; T.startBattle(4, { speed: 1 }); T.finishBattle(true, 3); });
await page.waitForTimeout(300);
out.mainline = await page.evaluate(() => ({ maxWaveRecord: window.__gameTest.state.prestige.maxWaveRecord, stars: window.__gameTest.state.territory.N4 && window.__gameTest.state.territory.N4.stars }));
await page.locator('[data-action="result-home"]').click(); await page.waitForTimeout(300);
// D-03 ad flow
await page.locator('[data-action="open-recruit"]').first().click(); await page.waitForTimeout(200);
const before = await page.evaluate(() => ({ pulls: window.__gameTest.state.gacha.totalPulls || 0, ad: JSON.stringify(window.__gameTest.state.ad.counts || {}) }));
await page.locator('[data-action="recruit-free"]').click(); await page.waitForTimeout(4200);
out.ad = await page.evaluate(() => ({ modalClosed: !document.querySelector('.ad-card'), pulls: window.__gameTest.state.gacha.totalPulls || 0, adCount: window.__gameTest.state.ad.counts.free_ten_pull || 0, results: document.querySelectorAll('.recruit-card').length }));
out.ad.before = before;
if (await page.locator('.modal-close').count()) await page.locator('.modal-close').first().click();
// D-07 texts: tech/talent
await page.locator('[data-action="open-tech"]').first().click(); await page.waitForTimeout(200);
out.techText = await page.evaluate(() => document.querySelector('.modal-card').innerText.slice(0, 600));
out.badTech = await page.evaluate(() => /波斯|阿拔斯|钦察|萨满|八思巴|卍/.test(document.body.innerText));
await page.locator('.modal-close').first().click();
await page.evaluate(() => { const s = window.__gameTest.state; s.territory.N5={stars:3,firstClearAt:Date.now()}; s.prestige.seals=500; });
await page.locator('[data-action="open-prestige"]').first().click(); await page.waitForTimeout(200);
out.talentHas = await page.evaluate(() => /金帐驿网/.test(document.querySelector('.modal-card').innerText));
out.badTalent = await page.evaluate(() => /八思巴|卅|卍/.test(document.body.innerText));
await page.locator('.modal-close').first().click();
// display name lookups
out.display = await page.evaluate(() => {
  const list = window.__gameTest && window.__gameTest.app; return null;
});
// D-01 + elementFromPoint on battle screen
await page.evaluate(() => { const T = window.__gameTest; T.startBattle(4, { speed: 1 }); });
await page.waitForTimeout(400);
out.battleVisibility = await page.evaluate(() => ({
  homeDisp: getComputedStyle(document.querySelector('#screen-home')).display,
  mapDisp: getComputedStyle(document.querySelector('#screen-map')).display,
  battleDisp: getComputedStyle(document.querySelector('#screen-battle')).display,
  elAtBuild: (() => { const b = document.querySelector('.build-card'); const r = b.getBoundingClientRect(); const el = document.elementFromPoint(r.left + r.width/2, r.top + r.height/2); return { hit: el && (el.closest('.build-card') ? 'build-card' : el.className || el.id), rect: [Math.round(r.width), Math.round(r.height)] }; })(),
  sizes: {
    speed: (() => { const r = document.querySelector('#hud-speed').getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; })(),
    chip: (() => { const r = document.querySelector('.stage-chip').getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; })(),
  },
}));
// coach button size
await page.evaluate(() => { window.__gameTest.startBattle(1, { speed: 1 }); });
await page.waitForTimeout(400);
out.coach = await page.evaluate(() => { const b = document.querySelector('#coach-bar button'); if (!b) return null; const r = b.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; });
// touch build via real click
const card = page.locator('.build-card').first(); await card.click(); await page.waitForTimeout(150);
const tileClick = await page.evaluate(() => { const e = window.__game.engine; const s = e.slots.find(x => x.type === 'T'); const p = window.__game.renderer.project(s.x + 0.5, 0, s.y + 0.5); const r = document.querySelector('#battle-stage').getBoundingClientRect(); return { x: r.left + p.x, y: r.top + p.y, slot: s }; });
await page.mouse.click(tileClick.x, tileClick.y); await page.waitForTimeout(200);
out.buildByTap = await page.evaluate(() => ({ towers: window.__game.engine.towers.length, gold: Math.floor(window.__game.engine.gold) }));
// D-05 Lv3 panel
await page.evaluate(() => { const e = window.__game.engine; const t = e.towers[0]; e.gold = 5000; e.upgradeTower(t.uid); e.upgradeTower(t.uid); });
await page.waitForTimeout(150);
// click the tower
await page.evaluate(() => { const T = window.__gameTest; const e = T.app.engine; const t = e.towers[0]; T.app.selectedTowerUid = t.uid; T.app.renderer.selectedUid = t.uid; });
await page.locator('[data-action="b-close-panel"]').click().catch(()=>{});
await page.evaluate(() => { const T = window.__gameTest; const e = T.app.engine; const t = e.towers[0]; T.app.selectedTowerUid = t.uid; T.app.renderer.selectedUid = t.uid; document.querySelector('[data-action="select-build"][data-def="kesig_archer"]').click(); });
await page.waitForTimeout(100);
// trigger tower panel via app render
await page.evaluate(() => { const T=window.__gameTest; const e=T.app.engine; const t=e.towers[0]; T.app.selectedTowerUid=t.uid; T.app.buildMode=null; });
// force re-render by clicking the tile coordinate
await page.mouse.click(tileClick.x, tileClick.y); await page.waitForTimeout(200);
out.lv3 = await page.evaluate(() => ({ lv: window.__game.engine.towers[0].level, branchCards: document.querySelectorAll('.branch-card').length, sell: !!document.querySelector('#tp-sell'), target: !!document.querySelector('[data-action="b-target"]') }));
// model matching exact
out.glb = await page.evaluate(() => {
  const g = window.__game.renderer.glb; const f = (a,p,b) => { const m = g.find('boss', a, null, p, b); return m ? { aid: m.assetId, phase: m.phase, file: m.file } : null; };
  return { tran1: f('boss_viet_java_tran', 1, 'boss_viet_java'), tran2: f('boss_viet_java_tran', 2, 'boss_viet_java'), raden1: f('boss_viet_java_raden', 1, 'boss_viet_java'), raden2: f('boss_viet_java_raden', 2, 'boss_viet_java'), jalal2: f('boss_jalal', 2, 'boss_viet_java') };
});
// display names
out.displayNames = await page.evaluate(() => { const s = window.__gameTest.state; return null; });
console.log(JSON.stringify(out, null, 1));
console.log('ERRS:', errs.slice(0,8));
await browser.close();
