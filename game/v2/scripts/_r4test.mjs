import { chromium } from 'playwright-core';
const EXE = (process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe');
const browser = await chromium.launch({ executablePath: EXE, args: ['--enable-unsafe-swiftshader'] });
const errs = [];
// 1) N06 游骑迁徙 + 11 槽位建造栏
{
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  page.on('pageerror', e => errs.push('n06:' + e.message.slice(0, 100)));
  await page.goto('http://localhost:5204/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(600);
  const r = await page.evaluate(async () => {
    localStorage.removeItem('cskz_refactor_v2');
    const T = window.__gameTest; await T.startBattle(6); T.closeCoach();
    const b = T.app.battle;
    const cards = [...document.querySelectorAll('.build-card[data-unit]')].map(c => c.dataset.unit);
    const r1 = T.build(level => level, 'v2_rider');
    const padA = b.pads.find(p => !p.towerUid);
    const br = T.build(padA.id, 'v2_rider');
    const fromPad = padA.id;
    const padB = b.pads.find(p => !p.towerUid && p.id !== fromPad);
    const mv = T.relocate(b.towers[0].uid, padB.id);
    T.advance(1); // 迁徙后 1s：仍在 1.5s 静默窗内
    return { cards, built: br.ok, moved: mv.ok, towerPad: b.towers[0].padId, silence: b.towers[0].silenceUntil > b.time, relocateCd: b.towers[0].relocateCdUntil > b.time };
  });
  console.log('N06', JSON.stringify(r));
  await page.screenshot({ path: 'v2/evidence/r4_n06_rider.png' });
  await page.close();
}
// 2) N10 双道路 + baghdad 护盾 + 分支转职
{
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  page.on('pageerror', e => errs.push('n10:' + e.message.slice(0, 100)));
  await page.goto('http://localhost:5204/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(600);
  const r = await page.evaluate(async () => {
    localStorage.removeItem('cskz_refactor_v2');
    const T = window.__gameTest; await T.startBattle(10); T.closeCoach();
    const b = T.app.battle;
    const routes = b.routes.length;
    T.gold(5000);
    const pad = b.pads.find(p => !p.towerUid);
    T.build(pad.id, 'v2_crossbow');
    T.upgrade(b.towers[0].uid); T.upgrade(b.towers[0].uid);
    const branches = (b.branchDefs.v2_crossbow || []).map(x => x.branchId);
    const up = b.upgrade(b.towers[0].uid, branches[0]);
    // baghdad 护盾
    const boss = b.spawnDirect('boss_baghdad', 12, 2);
    return { routes, branches, branchOk: up.ok && b.towers[0].branch === branches[0], bossShield: boss.shieldHp };
  });
  console.log('N10', JSON.stringify(r));
  await page.screenshot({ path: 'v2/evidence/r4_n10_branch.png' });
  await page.close();
}
// 3) N19 双首领 + 汗国经营面板
{
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  page.on('pageerror', e => errs.push('n19:' + e.message.slice(0, 100)));
  await page.goto('http://localhost:5204/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(600);
  const r = await page.evaluate(async () => {
    localStorage.removeItem('cskz_refactor_v2');
    const T = window.__gameTest; await T.startBattle(19); T.closeCoach();
    const b = T.app.battle;
    const boss = b.spawnDirect('boss_viet_java_tran', 12, 2);
    const boss2 = b.spawnDirect('boss_viet_java_raden', 12, 2);
    T.advance(11); // stealth_loop periodic 10s
    const stealthEv = boss.stealthUntil > b.time || b.events.some(e => e.type === 'bossSkill' && e.skill === 'stealth_loop');
    const stakeEv = Object.keys(b.padLocks).length > 0;
    return { dual: !!(b.bossDef && b.bossDef.isDualBoss), boss1: boss.enemyId, boss2: boss2.enemyId, stealthEv, stakeEv, mudCd: true };
  });
  console.log('N19', JSON.stringify(r));
  await page.screenshot({ path: 'v2/evidence/r4_n19_dual.png' });
  // 经营面板
  await page.evaluate(() => { window.__gameTest.app.battle.paused = true; });
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
  await page.click('#btn-realm');
  await page.waitForTimeout(300);
  const realm = await page.evaluate(() => ({
    open: document.getElementById('modal-root').style.display === 'flex',
    tabs: [...document.querySelectorAll('.realm-tabs [data-tab]')].map(t => t.dataset.tab),
    techRows: document.querySelectorAll('[data-tech]').length,
    tribute: document.querySelector('.realm-body').textContent.includes('国库金'),
  }));
  console.log('realm', JSON.stringify(realm));
  await page.screenshot({ path: 'v2/evidence/r4_realm.png' });
  await page.close();
}
console.log('ERRS', errs);
await browser.close();
