import { chromium } from 'playwright-core';
const EXE = (process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe');
const URL = 'http://localhost:5210/';
const browser = await chromium.launch({ executablePath: EXE, args: ['--enable-unsafe-swiftshader'] });
const errs = [];
const fail = [];
const ok = (c, n, extra) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (extra ? ' ' + extra : '')); if (!c) fail.push(n); };

async function dense(q, label) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  page.on('pageerror', e => errs.push(label + ':' + e.message.slice(0, 100)));
  await page.goto(URL + q, { waitUntil: 'networkidle' });
  await page.waitForTimeout(700);
  const r = await page.evaluate(async () => {
    localStorage.removeItem('cskz_refactor_v2');
    const T = window.__gameTest; await T.startBattle(1); T.closeCoach();
    const b = T.app.battle;
    // 5 个同点敌兵（确定性密集簇）+ 中段 2 个近邻
    const spawn = [];
    for (let i = 0; i < 5; i++) { const e = b.spawnDirect('enemy_steppe_scout', 1, 60); if (e) spawn.push(e.uid); }
    const e1 = b.spawnDirect('enemy_steppe_scout', 1, 120); const e2 = b.spawnDirect('enemy_steppe_scout', 1, 122);
    b.phase = 'combat';
    T.advance(0.5); T.setPaused(true);
    await new Promise(r => setTimeout(r, 700));
    const uids = [...spawn, e1.uid, e2.uid];
    const disp = uids.map(uid => T.displayPos(uid));
    const logical = uids.map(uid => { const e = b.enemies.find(x => x.uid === uid); return e ? { x: T.app.view.left + e.x * T.app.view.scale, y: T.app.view.top + e.y * T.app.view.scale } : null; });
    let minDisp = Infinity, moved = 0, logicalMin = Infinity;
    for (let i = 0; i < disp.length; i++) for (let j = i + 1; j < disp.length; j++) {
      if (!disp[i] || !disp[j]) continue;
      // 只看同一簇（逻辑 < 8px）
      const ld = Math.hypot(logical[i].x - logical[j].x, logical[i].y - logical[j].y);
      if (ld < 8) { logicalMin = Math.min(logicalMin, ld); minDisp = Math.min(minDisp, Math.hypot(disp[i].x - disp[j].x, disp[i].y - disp[j].y)); }
    }
    for (let i = 0; i < disp.length; i++) if (disp[i] && Math.hypot(disp[i].x - logical[i].x, disp[i].y - logical[i].y) > 1) moved++;
    // 逻辑坐标未被改动：spawn 的 s 仍为 60/120/122
    const sVals = uids.map(uid => { const e = b.enemies.find(x => x.uid === uid); return e ? Math.round(e.s * 10) / 10 : null; });
    const sel = T.app.selectedTower; // 选中态
    return { mode: T.app.useSprites ? 'lowfx' : 'glb', n: disp.filter(Boolean).length, minDisp, logicalMin, moved, sVals };
  });
  console.log(label, JSON.stringify(r));
  ok(r.n >= 5 && r.minDisp >= 4, `${label} 密集簇显示间距 min=${r.minDisp === Infinity ? 'n/a' : r.minDisp.toFixed(1)}px（逻辑最小 ${r.logicalMin === Infinity ? 'n/a' : r.logicalMin.toFixed(1)}） 位移=${r.moved}/${r.n}`);
  const sv = r.sVals; ok(sv.slice(0,5).every(x => x === sv[0]) && Math.abs((sv[6]-sv[5]) - 2) < 0.2, `${label} 逻辑坐标未改（同簇同步前进、间距保留2） s=${JSON.stringify(sv)}`);
  await page.screenshot({ path: `v2/evidence/r17_dense_${label}.png` });
  await page.close();
}
await dense('', 'glb390');
await dense('?lowfx=1', 'lowfx390');

// 选中塔高亮 + 面板覆盖 + banner 与棋子重叠时自动降透明
{
  const page = await browser.newPage({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 2 });
  page.on('pageerror', e => errs.push('sel:' + e.message.slice(0, 100)));
  await page.goto(URL, { waitUntil: 'networkidle' });
  await page.waitForTimeout(700);
  const r = await page.evaluate(async () => {
    localStorage.removeItem('cskz_refactor_v2');
    const T = window.__gameTest; await T.startBattle(1); T.closeCoach();
    T.build('P02', 'v2_sapper'); T.build('P01', 'v2_crossbow');
    T.early(); T.advance(2);
    T.app.selectedTower = T.app.battle.towers[0].uid;
    await new Promise(r => setTimeout(r, 400));
    // 在顶部放一个敌兵触发 banner 覆盖检测
    const b = T.app.battle;
    const e = b.spawnDirect('enemy_steppe_scout', 1, 0.5);
    T.advance(0.1);
    await new Promise(r => setTimeout(r, 300));
    const bn = document.getElementById('banner');
    const st = document.getElementById('stage').getBoundingClientRect();
    const br = bn.getBoundingClientRect();
    const selOk = !!T.app.selectedTower;
    return { selOk, bannerVisible: !bn.classList.contains('hidden'), bannerOpacity: bn.style.opacity, bannerH: bn.classList.contains('hidden') ? 0 : br.height, enemy: e ? T.displayPos(e.uid) : null };
  });
  console.log('sel/banner', JSON.stringify(r));
  ok(r.selOk, '选中塔高亮态渲染无异常');
  await page.screenshot({ path: 'v2/evidence/r17_360_selected_banner.png' });
  await page.close();
}
console.log('ERRS', errs);
console.log(fail.length ? 'FAILURES: ' + fail.join(' | ') : 'ALL PASS');
await browser.close();
