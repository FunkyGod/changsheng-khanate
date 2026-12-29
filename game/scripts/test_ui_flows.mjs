import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const logs = []; page.on('console', m => { if (m.type()==='error') logs.push('[err] ' + m.text()); }); page.on('pageerror', e => logs.push('[PAGEERR] ' + e.message + '\n' + (e.stack||'').split('\n').slice(0,6).join('\n')));
await page.goto('http://localhost:5177/?reset=1', { waitUntil: 'load' });
await page.waitForTimeout(500);
const out = {};
const step = async (name, fn) => { try { await fn(); out[name] = 'ok'; } catch (e) { out[name] = 'FAIL: ' + e.message.split('\n')[0]; } };
await step('recruit', async () => {
  await page.locator('[data-action="open-recruit"]').first().click();
  await page.waitForSelector('.modal-card');
  await page.locator('[data-action="recruit-one"]').click();
  await page.waitForTimeout(200);
  out.recruitRes = await page.locator('.recruit-card').count();
  await page.locator('[data-action="open-odds"]').click();
  await page.waitForTimeout(100);
  out.odds = await page.locator('.odds-table').count();
  await page.locator('.modal-close').click();
});
await step('heroes', async () => {
  await page.locator('[data-action="open-heroes"]').first().click();
  await page.waitForSelector('.hero-card');
  out.heroCards = await page.locator('.hero-card').count();
  const before = await page.evaluate(() => window.__gameTest.state.heroes.hero_jelme.level);
  await page.locator('[data-action="hero-level"]').first().click();
  await page.waitForTimeout(150);
  const after = await page.evaluate(() => window.__gameTest.state.heroes.hero_jelme.level);
  out.heroLevel = before + '->' + after;
  await page.locator('.modal-close').click();
});
await step('tech', async () => {
  await page.locator('[data-action="open-tech"]').first().click();
  await page.waitForSelector('.tech-item');
  await page.locator('[data-action="cattle-up"]').click();
  await page.waitForTimeout(150);
  out.cattleLv = await page.evaluate(() => window.__gameTest.state.cattleTrainingLv);
  await page.locator('.modal-close').click();
});
await step('daily', async () => {
  await page.locator('[data-action="open-daily"]').first().click();
  await page.waitForSelector('.checkin-grid');
  await page.locator('[data-action="checkin-claim"]').click();
  await page.waitForTimeout(150);
  out.checkin = await page.evaluate(() => window.__gameTest.state.checkIn.streak);
  await page.locator('.modal-close').click();
});
await step('codex', async () => {
  await page.locator('[data-action="open-codex"]').first().click();
  await page.waitForSelector('.codex-card');
  out.codexCards = await page.locator('.codex-card').count();
  await page.locator('[data-action="codex-tab"][data-tab="enemies"]').click();
  await page.waitForTimeout(100);
  out.enemyCards = await page.locator('.codex-card').count();
  await page.locator('.codex-card').first().click();
  await page.waitForSelector('.codex-detail');
  out.codexDetail = (await page.locator('.codex-detail').innerText()).slice(0, 60).replace(/\n/g, ' ');
  await page.locator('[data-action="codex-back"]').click();
  await page.locator('.modal-close').click();
});
await step('settings', async () => {
  await page.locator('[data-action="open-settings"]').first().click();
  await page.waitForSelector('.set-row');
  await page.locator('[data-action="toggle-setting"][data-key="sfx"]').click();
  await page.waitForTimeout(100);
  out.sfx = await page.evaluate(() => window.__gameTest.state.settings.sfx);
  await page.locator('[data-action="toggle-setting"][data-key="sfx"]').click();
  await page.locator('.modal-close').click();
});
await step('prestige-modal', async () => {
  await page.locator('[data-action="open-prestige"]').first().click();
  await page.waitForSelector('.tal-grid');
  await page.locator('.modal-close').click();
});
// seed offline & map
const seed = await page.evaluate(() => {
  const s = window.__gameTest.state;
  s.territory.N1 = { stars: 3, firstClearAt: Date.now() - 3600*1000, endlessBest: 0 };
  s.offline.lastTs = Date.now() - 3600*1000;
  return true;
});
await step('idle-modal', async () => {
  await page.locator('[data-action="open-idle"]').first().click();
  await page.waitForSelector('.idle-amounts');
  out.idleAmt = await page.locator('.ia').allInnerTexts();
  await page.locator('[data-action="idle-claim"]').click();
  await page.waitForTimeout(150);
  out.idleAfter = await page.evaluate(() => window.__gameTest.state.currencies.cattle);
  await page.locator('.modal-close').click();
});
await step('map', async () => {
  await page.locator('[data-action="nav-map"]').first().click();
  await page.waitForSelector('.map-node');
  out.mapNodes = await page.locator('.map-node').count();
  await page.locator('.map-node[data-node="1"]').click();
  await page.waitForTimeout(100);
  await page.locator('[data-action="sweep-node"]').click();
  await page.waitForTimeout(200);
  out.toast = await page.locator('.toast').last().innerText().catch(() => '');
  await page.locator('[data-action="enter-battle"]').click();
  await page.waitForTimeout(500);
  out.entered = await page.evaluate(() => window.__game.screen);
});
// start battle & finish via test API
await step('result-flow', async () => {
  await page.evaluate(() => { window.__gameTest.finishBattle(true, 3); });
  await page.waitForSelector('.result-card');
  out.resultStars = await page.locator('.res-stars .lit').count();
  out.resultRewards = await page.locator('.rw-chip').count();
  out.resultUnlock = await page.locator('.res-unlock').count();
  await page.locator('[data-action="result-map"]').click();
  await page.waitForTimeout(200);
  out.backScreen = await page.evaluate(() => window.__game.screen);
  out.territoryN1 = await page.evaluate(() => window.__gameTest.state.territory.N1 && window.__gameTest.state.territory.N1.stars);
});
await step('pause-flow', async () => {
  await page.locator('.map-node[data-node="2"]').click();
  await page.waitForTimeout(150);
  await page.locator('[data-action="enter-battle"][data-node="2"]').click();
  await page.waitForTimeout(400);
  out.inBattle = await page.evaluate(() => window.__game.screen);
  await page.locator('[data-action="battle-pause"]').click();
  await page.waitForTimeout(150);
  out.paused = await page.evaluate(() => !!document.querySelector('.pause-card') && window.__game.engine.paused);
  await page.locator('[data-action="pause-resume"]').first().click();
  await page.waitForTimeout(150);
  out.resumed = await page.evaluate(() => window.__game.engine.paused);
  // test drag move: place chagatai rider via API
  const drag = await page.evaluate(() => {
    const T = window.__gameTest, e = T.app.engine;
    e.meta.factionUnlocked.chagatai = true; e.meta.chagataiUnlocked = true;
    const s = e.slots.find(s => s.type === 'T');
    const r = T.placeTower('chagatai_rider', s.x, s.y, 1, null, { targetSelector: 'First' });
    const route = e.getRoute(0, false, false);
    const p = window.__game.renderer.project(s.x + 0.5, 0, s.y + 0.5);
    const rct = document.querySelector('#battle-stage').getBoundingClientRect();
    return { from: s, fromClient: { x: rct.left + p.x, y: rct.top + p.y }, uid: e.towers[0] && e.towers[0].uid };
  });
  const target = await page.evaluate(() => {
    const e = window.__game.engine;
    const s = e.slots.find(s => s.type === 'M' && !e.towers.some(t => !t.dead && t.x === s.x && t.y === s.y));
    const p = window.__game.renderer.project(s.x + 0.5, 0, s.y + 0.5);
    const rct = document.querySelector('#battle-stage').getBoundingClientRect();
    return { slot: s, client: { x: rct.left + p.x, y: rct.top + p.y } };
  });
  await page.mouse.move(drag.fromClient.x, drag.fromClient.y);
  await page.mouse.down();
  await page.mouse.move((drag.fromClient.x + target.client.x) / 2, (drag.fromClient.y + target.client.y) / 2, { steps: 4 });
  await page.mouse.move(target.client.x, target.client.y, { steps: 4 });
  await page.mouse.up();
  await page.waitForTimeout(250);
  out.drag = await page.evaluate(() => window.__game.engine.towers.filter(t => !t.dead).map(t => ({ x: t.x, y: t.y, stun: t.relocateStun, cd: t.relocateCd, type: t.slotType })));
});
console.log(JSON.stringify(out, null, 1));
console.log('LOGS:', logs.slice(0, 12).join('\n'));
await browser.close();
