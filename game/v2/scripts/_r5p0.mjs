import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: (process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'), args: ['--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const errs = [];
page.on('pageerror', e => errs.push(e.message.slice(0, 120)));
await page.goto('http://localhost:5206/', { waitUntil: 'networkidle' });
await page.waitForTimeout(700);
const r = await page.evaluate(async () => {
  localStorage.removeItem('cskz_refactor_v2');
  const T = window.__gameTest; await T.startBattle(1); T.closeCoach();
  T.build('P02', 'v2_sapper'); T.build('P01', 'v2_crossbow');
  T.app.selectedTower = T.app.battle.towers[0].uid;
  T.early();
  const t0 = T.app.battle.time;
  await new Promise(r => setTimeout(r, 2500));
  const b = T.app.battle;
  return { sel: !!T.app.selectedTower, timeAdvanced: b.time > t0 + 1, wave: b.waveIdx + 1, kills: b.stats.kills, rafAlive: b.time > 1 };
});
console.log('selectTower', JSON.stringify(r), 'ERRS', errs);
await page.screenshot({ path: 'v2/evidence/r5_p0_selected_tower.png' });
const r2 = await page.evaluate(async () => {
  const T = window.__gameTest;
  await T.startBattle(4); T.closeCoach();
  const b = T.app.battle;
  T.gold(3000); T.build('P01', 'v2_crossbow');
  T.app.selectedTower = b.towers[0].uid;
  const boss = b.spawnDirect('boss_jalal', 12, 2);
  b.phase = 'combat';
  // 直接拦 drain：T.advance 会同步 tick+排水，先取走事件
  const seen = [];
  const origDrain = b.drainEvents.bind(b);
  b.drainEvents = () => { const e = origDrain(); seen.push(...e); return e; };
  T.advance(12);
  const evs = seen.filter(e => e.type.startsWith('boss')).map(e => [Math.round(e.t * 10) / 10, e.type, e.skill || e.phase || '', e.dash || '']);
  return { bossHp: boss.hp, bossPhase: boss.phase, time: Math.round(b.time), evs: evs.slice(0, 8), simAlive: b.time > 10 };
});
console.log('n04boss', JSON.stringify(r2), 'ERRS', errs);
await browser.close();
