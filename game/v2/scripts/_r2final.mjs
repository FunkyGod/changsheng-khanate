import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: (process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'), args: ['--enable-unsafe-swiftshader'] });
const errs = [];
// 1) N01 回归（GLB 档）
{
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  page.on('pageerror', e => errs.push('n01:' + e.message.slice(0, 120)));
  await page.goto('http://localhost:5202/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(700);
  await page.evaluate(() => { localStorage.removeItem('cskz_refactor_v2'); const T = window.__gameTest; T.startBattle(1); T.closeCoach(); });
  await page.waitForTimeout(1800);
  await page.evaluate(() => { const T = window.__gameTest; T.build('P02','v2_sapper'); T.build('P01','v2_crossbow'); T.build('P03','v2_crossbow'); T.early(); });
  await page.waitForTimeout(6000);
  await page.screenshot({ path: 'v2/evidence/r2_n01_combat.png' });
  const st = await page.evaluate(() => window.__gameTest.state());
  console.log('N01 state', JSON.stringify(st));
  await page.close();
}
// 2) N04 Boss（GLB 档，快进到 Boss 波）
{
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  page.on('pageerror', e => errs.push('n04:' + e.message.slice(0, 120)));
  await page.goto('http://localhost:5202/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(700);
  await page.evaluate(() => { localStorage.removeItem('cskz_refactor_v2'); const T = window.__gameTest; T.startBattle(4); T.closeCoach(); });
  await page.waitForTimeout(1500);
  const r = await page.evaluate(() => {
    const T = window.__gameTest, b = T.app.battle;
    // 强塔直通 Boss 波（仅取证 Boss 演出，非正常资金）
    for (const [p, u] of [['P01','v2_crossbow'],['P02','v2_sapper'],['P07','v2_crossbow'],['P08','v2_bolt'],['P10','v2_crossbow']]) { T.build(p, u); const t = b.towers.find(x => x.padId === p); if (t) { T.upgrade(t.uid); T.upgrade(t.uid); } }
    T.gold(3000);
    let g = 0;
    while (b.waveIdx < 11 && !b.finished && g++ < 1500) { if (b.phase === 'prep') { T.early(); T.advance(0.3); } else { const hs = b.heroStates.find(h => h.cd <= 0); if (hs) T.castUlt(hs.id); T.advance(1.0); } }
    if (b.phase === 'prep') T.early();
    T.advance(3);
    const boss = b.enemies.find(e => e.isBoss);
    return { wave: b.waveIdx + 1, boss: boss && { hp: boss.hp, maxHp: boss.maxHp, phase: boss.phase, x: Math.round(boss.x), y: Math.round(boss.y) }, finished: b.finished, hp: b.hp };
  });
  console.log('N04 boss', JSON.stringify(r));
  await page.waitForTimeout(2500);
  await page.screenshot({ path: 'v2/evidence/r2_n04_boss.png' });
  // Boss 阶段推进取证
  const r2 = await page.evaluate(() => {
    const T = window.__gameTest, b = T.app.battle;
    T.advance(6);
    const boss = b.enemies.find(e => e.isBoss);
    return { phase: boss && boss.phase, hp: boss && boss.hp, events: b.drainEvents().filter(e => e.type.startsWith('boss')).map(e => [e.type, e.phase || e.skill || '']) };
  });
  console.log('N04 boss phases', JSON.stringify(r2));
  await page.screenshot({ path: 'v2/evidence/r2_n04_boss_p2.png' });
  await page.close();
}
// 3) 降级档（fallback 图集）同场景对照
{
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  page.on('pageerror', e => errs.push('spr:' + e.message.slice(0, 120)));
  await page.goto('http://localhost:5202/?lowfx=1', { waitUntil: 'networkidle' });
  await page.waitForTimeout(700);
  await page.evaluate(() => { localStorage.removeItem('cskz_refactor_v2'); const T = window.__gameTest; T.startBattle(1); T.closeCoach(); });
  await page.waitForTimeout(1500);
  await page.evaluate(() => { const T = window.__gameTest; T.build('P02','v2_sapper'); T.build('P01','v2_crossbow'); T.early(); });
  await page.waitForTimeout(6000);
  await page.screenshot({ path: 'v2/evidence/r2_n01_sprite.png' });
  const st = await page.evaluate(() => { const s = window.__gameTest.state(); return { wave: s.wave, hp: s.hp, gold: s.gold, enemies: s.enemies }; });
  console.log('sprite N01 state', JSON.stringify(st));
  await page.close();
}
console.log('ERRS', errs);
await browser.close();
