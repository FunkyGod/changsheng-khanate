import { chromium } from 'playwright-core';
const EXE = (process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe');
const browser = await chromium.launch({ executablePath: EXE, args: ['--enable-unsafe-swiftshader'] });
const errs = [];

// 1) N04 jalal 真实事件序列（R3 tester 专项）
{
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.on('pageerror', e => errs.push('jalal:' + e.message.slice(0, 100)));
  await page.goto('http://localhost:5204/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(600);
  const r = await page.evaluate(async () => {
    localStorage.removeItem('cskz_refactor_v2');
    const T = window.__gameTest; await T.startBattle(4); T.closeCoach();
    const b = T.app.battle;
    const boss = b.spawnDirect('boss_jalal', 12, 2);
    b.phase = 'combat';
    const evs = [];
    let simT = b.time;
    for (let i = 0; i < 60 * 40 && !boss.dead && !b.finished; i++) {
      b.tick(1 / 60); simT += 1 / 60;
      if (boss.phase === 1 && simT > 15 && boss.hp > boss.maxHp * 0.49) boss.hp = boss.maxHp * 0.49;
      for (const e of b.drainEvents()) if (e.type.startsWith('boss')) evs.push({ t: Math.round(simT * 10) / 10, type: e.type, skill: e.skill, phase: e.phase, dash: e.dash, count: e.count });
    }
    const p2t = (evs.find(x => x.type === 'bossPhase') || { t: -1 }).t;
    return {
      spawn: evs.filter(e => e.type === 'bossIncoming').length,
      dash: evs.filter(e => e.skill === 'dash').map(e => e.dash),
      summon: evs.filter(e => e.skill === 'summon_light').map(e => [e.t, e.count]),
      phase: evs.filter(e => e.type === 'bossPhase').map(e => [e.t, e.phase]),
      postP2Leak: p2t > 0 && evs.some(e => (e.skill === 'dash' || e.skill === 'summon_light') && e.t > p2t),
      endPhase: boss.phase, dodge: boss.dodge, speedMult: boss.speedMult,
    };
  });
  console.log('jalal', JSON.stringify(r));
  await page.close();
}

// 2) 同 seed 双档（GLB/精灵）逻辑与收入一致
{
  const run = async (q) => {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    page.on('pageerror', e => errs.push(q + ':' + e.message.slice(0, 80)));
    await page.goto('http://localhost:5204/' + q, { waitUntil: 'networkidle' });
    await page.waitForTimeout(700);
    const r = await page.evaluate(async () => {
      localStorage.removeItem('cskz_refactor_v2');
      const T = window.__gameTest; await T.startBattle(1); T.closeCoach();
      T.build('P02', 'v2_sapper'); T.build('P01', 'v2_crossbow'); T.early();
      let g = 0; const b = T.app.battle;
      while (b.waveIdx < 2 && !b.finished && g++ < 1200) T.advance(0.2);
      T.setPaused(true);
      return { mode: T.app.useSprites ? 'sprite' : 'glb', wave: b.waveIdx + 1, kills: b.stats.kills, leaked: b.stats.leaked, goldEarned: b.stats.goldEarned, gold: b.gold, time: Math.round(b.time * 10) / 10 };
    });
    await page.close();
    return r;
  };
  const a = await run(''), b2 = await run('?lowfx=1');
  console.log('sameSeed', JSON.stringify({ glb: a, sprite: b2 }));
  const eq = a.kills === b2.kills && a.leaked === b2.leaked && a.goldEarned === b2.goldEarned && a.gold === b2.gold && a.wave === b2.wave;
  console.log('EQUAL', eq);
}

// 3) LRU/换关回收 + 峰值 + heavy 覆盖 + 调色
{
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.on('pageerror', e => errs.push('lru:' + e.message.slice(0, 100)));
  await page.goto('http://localhost:5204/?lowfx=1', { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  const r = await page.evaluate(async () => {
    localStorage.removeItem('cskz_refactor_v2');
    const T = window.__gameTest; await T.startBattle(1); T.closeCoach();
    T.early();
    let g = 0; const b = T.app.battle;
    while (b.waveIdx < 1 && !b.finished && g++ < 900) T.advance(0.2);
    T.setPaused(true);
    await new Promise(r => setTimeout(r, 800));
    const su = T.app.spriteUnits;
    const peakN01 = su.cache.size;
    const overrideApplied = su.overrideApplied || null;
    // 换关：清 battle 缓存应全清
    su.clearBattle();
    const afterClear = su.cache.size;
    // N02 调色（N01 冻结）
    const t1 = T.terrain();
    await T.startBattle(2); T.closeCoach();
    await new Promise(r => setTimeout(r, 900));
    const t2 = T.terrain();
    return { peakN01, afterClear, overrideApplied, tintN01: t1.cacheKeys, tintN02: t2.cacheKeys };
  });
  console.log('lru/tint', JSON.stringify(r));
  await page.close();
}
console.log('ERRS', errs);
await browser.close();
