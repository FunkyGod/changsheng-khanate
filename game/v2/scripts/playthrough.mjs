// v2 首关全程普通资金自动 playthrough：验证可胜性 + 经济对账 + 攻击时序
// 策略：弯道交叉火力（P01/P03/P05 弓手+P02 投石），优先升满主力，波波提前开波，英雄大招必放
import { chromium } from 'playwright-core';
import fs from 'node:fs';
const OUT = 'tests/refactor_v2/dev_shots';
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: (process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'), args: ['--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const errors = [];
page.on('pageerror', e => errors.push('PAGEERR ' + (e.stack || e.message).slice(0, 300)));
page.on('console', m => { if (m.type() === 'error') errors.push('CONSOLE ' + m.text().slice(0, 200)); });
await page.goto('http://localhost:5199/', { waitUntil: 'networkidle' });
await page.waitForTimeout(700);
await page.evaluate(() => { localStorage.removeItem('cskz_refactor_v2'); window.__gameTest.startBattle(); });
await page.waitForTimeout(1500);

const result = await page.evaluate(() => {
  const T = window.__gameTest;
  const b = T.app.battle;
  const lv = T.app.level;
  const log = { builds: [], earlys: [], ults: 0 };
  // 起手：P01 弓(60) + P03 弓(60) + P02 投石(95) = 215，余 25
  for (const [pid, unit] of [['P01', 'v2_crossbow'], ['P03', 'v2_crossbow'], ['P02', 'v2_sapper']]) {
    const r = T.build(pid, unit); log.builds.push([pid, unit, r.ok]);
  }
  let steps = 0;
  while (!b.finished && steps < 1000) {
    steps++;
    if (b.phase === 'prep') {
      const gold = b.gold;
      const t1 = b.towers.find(t => t.padId === 'P01');
      const t3 = b.towers.find(t => t.padId === 'P03');
      const t2 = b.towers.find(t => t.padId === 'P02');
      // 优先升满三主力（弓手 55→80，投石 85→125）
      if (t1 && t1.level < 3 && gold >= (t1.level === 1 ? 55 : 80)) { T.upgrade(t1.uid); continue; }
      if (t3 && t3.level < 3 && gold >= (t3.level === 1 ? 55 : 80)) { T.upgrade(t3.uid); continue; }
      if (t2 && t2.level < 3 && gold >= (t2.level === 1 ? 85 : 125)) { T.upgrade(t2.uid); continue; }
      // 再补两座弓（P05 交叉区A副位 / P06 交叉区B）
      for (const pid of ['P05', 'P06']) {
        const pad = lv.pads.find(p => p.id === pid);
        if (!pad.towerUid && gold >= 60) { const r = T.build(pid, 'v2_crossbow'); log.builds.push([pid, 'v2_crossbow', r.ok]); if (r.ok) break; }
      }
      // 英雄解锁后第 3 波开始放
      const r = T.early();
      log.earlys.push([b.waveIdx + 1, r.ok ? r.bonus : r.why]);
      T.advance(0.3);
      continue;
    }
    if (b.phase === 'combat') {
      if (b.heroState.unlocked && b.heroState.cd <= 0) { const c = T.castUlt(); if (c.ok) log.ults++; }
      T.advance(1.5);
      continue;
    }
    T.advance(0.5);
  }
  return { log, ledger: { goldNow: b.gold, stats: b.stats, result: b.result, waveStats: b.waveStats.map(w => ({ kills: w.kills, spawned: w.spawned, leaked: w.leaked, early: w.early })) }, time: b.time };
});
console.log(JSON.stringify(result.log));
console.log('RESULT', JSON.stringify(result.ledger.result), 'time', result.time);
console.log('STATS', JSON.stringify(result.ledger.stats));
console.log('WAVES(k/s/l/e)', JSON.stringify(result.ledger.waveStats.map(w => [w.kills, w.spawned, w.leaked, w.early])));
console.log('ERRORS', errors.slice(0, 6));
await page.screenshot({ path: OUT + '/battle_end_390.png' });
await browser.close();
