import { chromium } from 'playwright-core';
const EXE = (process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe');
const browser = await chromium.launch({ executablePath: EXE, args: ['--enable-unsafe-swiftshader'] });
const errs = [];
// N01 精灵档：多敌军+塔+英雄
{
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  page.on('pageerror', e => errs.push(e.message.slice(0, 120)));
  await page.goto('http://localhost:5203/?lowfx=1', { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  const r = await page.evaluate(async () => {
    localStorage.removeItem('cskz_refactor_v2');
    const T = window.__gameTest; await T.startBattle(1); T.closeCoach();
    T.gold(3000); T.build('P02', 'v2_sapper'); T.build('P01', 'v2_crossbow'); T.build('P03', 'v2_fire'); T.early();
    let g = 0; const b = T.app.battle;
    while (!(b._unlockedSet && Object.keys(b._unlockedSet).length) && !b.finished && g++ < 800) T.advance(0.5);
    T.advance(3); T.setPaused(true);
    await new Promise(r => setTimeout(r, 900)); // 让出主线程：图集异步加载完成
    const su = T.app.spriteUnits;
    return {
      sheetsSize: su.sheets ? su.sheets.size : -1,
      units: [...su.units.values()].map(u => ({ uid: u.uid.slice(0, 18), asset: u.assetId, lv: u.level, clip: u.clip, dir: u.dir, ready: u.ready, kind: u.kind })),
      cacheKeys: [...su.cache.keys()],
    };
  });
  console.log('units', JSON.stringify(r.units, null, 0));
  console.log('cache', JSON.stringify(r.cacheKeys));
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'v2/evidence/r3_sprite_n01.png' });
  await page.close();
}
// N04 精灵档：Boss P1→P2 换图保持 uid
{
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  page.on('pageerror', e => errs.push(e.message.slice(0, 120)));
  await page.goto('http://localhost:5203/?lowfx=1', { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  const r = await page.evaluate(async () => {
    localStorage.removeItem('cskz_refactor_v2');
    const T = window.__gameTest; await T.startBattle(4); T.closeCoach();
    const b = T.app.battle;
    const boss = b.spawnDirect('boss_jalal', 12, 2);
    b.phase = 'combat';
    T.advance(2);
    const su = T.app.spriteUnits;
    const before = su.units.get(boss.uid) && { key: su.units.get(boss.uid)._key, u: su.units.get(boss.uid).u, v: su.units.get(boss.uid).v, dir: su.units.get(boss.uid).dir };
    // 压血进 P2
    boss.hp = boss.maxHp * 0.4;
    T.advance(1);
    const afterRec = su.units.get(boss.uid);
    const after = afterRec && { key: afterRec._key, phase: afterRec.phase, sameUid: afterRec.uid === boss.uid, u: afterRec.u, v: afterRec.v, dir: afterRec.dir };
    T.setPaused(true);
    await new Promise(r => setTimeout(r, 900));
    return { before, after, cacheKeys: [...su.cache.keys()] };
  });
  console.log('boss phase switch', JSON.stringify(r));
  await page.waitForTimeout(600);
  await page.screenshot({ path: 'v2/evidence/r3_sprite_n04_boss.png' });
  await page.close();
}
console.log('ERRS', errs);
await browser.close();
