import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: (process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'), args: ['--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const errs = [];
page.on('pageerror', e => errs.push((e.stack || e.message).slice(0, 250)));
page.on('console', m => { if (m.type() === 'error') errs.push('C:' + m.text().slice(0, 150)); });
await page.goto('http://localhost:5202/', { waitUntil: 'networkidle' });
await page.waitForTimeout(800);
// 选关屏 20 关
await page.click('#btn-start');
await page.waitForTimeout(400);
const selInfo = await page.evaluate(() => ({ cards: document.querySelectorAll('.sel-card').length, locked: document.querySelectorAll('.sel-card.locked').length }));
console.log('select', JSON.stringify(selInfo));
await page.screenshot({ path: 'v2/evidence/r2_select.png' });
// N01 回归
await page.evaluate(() => { localStorage.removeItem('cskz_refactor_v2'); const T = window.__gameTest; T.startBattle(1); T.closeCoach(); });
await page.waitForTimeout(1500);
const n01 = await page.evaluate(() => {
  const T = window.__gameTest, b = T.app.battle;
  T.build('P01','v2_crossbow'); T.build('P03','v2_crossbow'); T.build('P02','v2_sapper');
  let g = 0;
  while (!b.finished && g++ < 800) { if (b.phase==='prep') { T.early(); T.advance(0.3);} else { const hs=b.heroStates.find(h=>h.cd<=0); if(hs) T.castUlt(hs.id); T.advance(1.2);} }
  return { result: b.result, kills: b.stats.kills, leaked: b.stats.leaked, gold: b.stats.goldEarned, spent: b.stats.goldSpent, early: b.stats.earlyAmount };
});
console.log('N01', JSON.stringify(n01));
// 直接 N04（Boss 关）
await page.evaluate(() => { localStorage.removeItem('cskz_refactor_v2'); const T = window.__gameTest; T.startBattle(4); T.closeCoach(); });
await page.waitForTimeout(2500);
console.log('N04 state', await page.evaluate(() => { const s = window.__gameTest.state(); return JSON.stringify({ wave: s.wave, gold: s.gold, hp: s.hp }); }));
await page.screenshot({ path: 'v2/evidence/r2_n04_empty.png' });
// 普通资金策略推进到 Boss 波（W12）：紧凑十字 + 投石 + 火油
const bossRun = await page.evaluate(() => {
  const T = window.__gameTest, b = T.app.battle, lv = T.app.level;
  const plan = [['P01','v2_crossbow'],['P03','v2_crossbow'],['P02','v2_sapper'],['P05','v2_fire'],['P06','v2_crossbow']];
  for (const [p, u] of plan) { const r = T.build(p, u); if (!r.ok) log_buildFail = (log_buildFail||[]).concat([p+':'+r.why]); }
  const log = { earlys: [] }; var log_buildFail = [];
  let g = 0;
  const orig = b.pushEvent.bind(b);
  b.pushEvent = ev => { if (ev.type === 'bossIncoming' || ev.type === 'bossPhase' || ev.type === 'bossDown') log.boss = (log.boss || []).concat ? null : null; if (['bossIncoming','bossPhase','bossDown','bossSkill','stormStart'].includes(ev.type)) (log.events = log.events || []).push([Math.round(ev.t), ev.type, ev.phase || ev.skill || '']); return orig(ev); };
  while (!b.finished && g++ < 1500) {
    if (b.phase === 'prep') {
      // 升级/补塔
      const t1 = b.towers.find(t => t.padId === 'P01');
      if (t1 && t1.level < 3 && b.gold >= (t1.level === 1 ? 55 : 80)) T.upgrade(t1.uid);
      else { const r = T.early(); log.earlys.push(r.ok ? r.bonus : r.why); }
      T.advance(0.3);
    } else {
      const hs = b.heroStates.find(h => h.cd <= 0);
      if (hs) T.castUlt(hs.id);
      T.advance(1.2);
    }
  }
  return { result: b.result, stats: b.stats, wave: b.waveIdx + 1, events: (log.events || []).slice(0, 12), earlyCount: log.earlys.length, gold: b.gold, buildFail: log_buildFail || [] };
});
console.log('N04 bossRun', JSON.stringify(bossRun, null, 1).slice(0, 1600));
await page.waitForTimeout(400);
await page.screenshot({ path: 'v2/evidence/r2_n04_end.png' });
console.log('ERRS', errs.slice(0, 6));
await browser.close();
