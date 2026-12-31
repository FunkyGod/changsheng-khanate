import { chromium } from 'playwright-core';
const EXE = (process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe');
const URL = 'http://localhost:5210/';
const browser = await chromium.launch({ executablePath: EXE, args: ['--enable-unsafe-swiftshader'] });
const errs = [];
const fail = [];
const ok = (c, n, extra) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (extra ? ' ' + extra : '')); if (!c) fail.push(n); };

// 1) 布局安全留白 3 视口
for (const vp of [[360, 640], [390, 844], [430, 932]]) {
  const page = await browser.newPage({ viewport: { width: vp[0], height: vp[1] }, deviceScaleFactor: 2 });
  page.on('pageerror', e => errs.push('vp' + vp[0] + ':' + e.message.slice(0, 100)));
  await page.goto(URL, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  const r = await page.evaluate(async () => {
    localStorage.removeItem('cskz_refactor_v2');
    const T = window.__gameTest; await T.startBattle(1); T.closeCoach();
    const v = T.overlay().view;
    return { top: v.top, bottom: v.bottom, H: v.H, scale: v.scale, safe: v.safeMargin };
  });
  ok(r.top >= 6 && (r.H - r.bottom) >= 6, `安全留白 ${vp[0]}x${vp[1]} top=${r.top.toFixed(1)} bottomGap=${(r.H - r.bottom).toFixed(1)}`);
  if (vp[0] === 360 || vp[0] === 390) {
    await page.evaluate(() => { const T = window.__gameTest; T.build('P02', 'v2_sapper'); T.early(); T.advance(14); T.setPaused(true); });
    await page.waitForTimeout(600);
    await page.screenshot({ path: `v2/evidence/r17_${vp[0]}x${vp[1]}.png` });
  }
  await page.close();
}

// 2) 棋子近邻错位 + 血条置顶 + banner 紧凑（360x640）
{
  const page = await browser.newPage({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 2 });
  page.on('pageerror', e => errs.push('ov:' + e.message.slice(0, 100)));
  await page.goto(URL, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  const r = await page.evaluate(async () => {
    localStorage.removeItem('cskz_refactor_v2');
    const T = window.__gameTest; await T.startBattle(1); T.closeCoach();
    T.gold(1200); T.build('P02', 'v2_sapper'); T.build('P01', 'v2_crossbow');
    T.early(); T.advance(6); // 战斗期：多敌同路
    const b = T.app.battle;
    const es = b.enemies.filter(e => !e.dead);
    const dps = es.map(e => T.displayPos(e.uid));
    const logical = es.map(e => { const p = [T.app.view.left + e.x * T.app.view.scale, T.app.view.top + e.y * T.app.view.scale]; return { x: p[0], y: p[1] }; });
    // 近邻对（逻辑间距 < 14px）的显示间距
    let pairs = 0, minDisp = Infinity, moved = 0;
    for (let i = 0; i < es.length; i++) for (let j = i + 1; j < es.length; j++) {
      const ld = Math.hypot(logical[i].x - logical[j].x, logical[i].y - logical[j].y);
      if (ld < 14) { pairs++; const dd = Math.hypot(dps[i].x - dps[j].x, dps[i].y - dps[j].y); minDisp = Math.min(minDisp, dd); }
      if (Math.hypot(dps[i].x - logical[i].x, dps[i].y - logical[i].y) > 1) moved++;
    }
    const dispOk = pairs === 0 || minDisp > 4;
    // 底部不裁切：所有棋子显示脚点在 stage 内且底部留边
    const maxV = Math.max(...dps.map(d => d.y + (d.sz || 0) * 0.15));
    const bottomSafe = maxV <= T.overlay().view.H - 4;
    // banner 紧凑 + 不遮中部棋子
    const ov = T.overlay();
    return { pairs, minDisp, moved, n: es.length, dispOk, bottomSafe, maxV, H: ov.view.H, banner: ov.banner, bannerRect: ov.bannerRect, logical };
  });
  ok(r.n > 0 && (r.pairs === 0 || r.minDisp > 4), `近邻错位 近邻对=${r.pairs} 显示最小间距=${r.minDisp === Infinity ? 'n/a' : r.minDisp.toFixed(1)} 位移棋子=${r.moved}/${r.n}`);
  ok(r.bottomSafe, `底部不裁切 maxV=${r.maxV.toFixed(1)} H=${r.H}`);
  console.log('banner', JSON.stringify(r.bannerRect), 'visible', r.banner);
  // 触发 banner 测尺寸
  const br = await page.evaluate(() => { const T = window.__gameTest; T.app.battle.phase; T.early && null; return T.overlay().bannerRect; });
  await page.waitForTimeout(200);
  const b2 = await page.evaluate(() => window.__gameTest.overlay().bannerRect);
  console.log('bannerRect', JSON.stringify(b2 || br));
  if (b2) ok(b2.h <= 40 && b2.y <= 12, `banner 紧凑顶部 h=${b2.h.toFixed(1)} y=${b2.y.toFixed(1)}`);
  await page.screenshot({ path: 'v2/evidence/r17_360x640_combat.png' });
  await page.close();
}

// 3) lowfx 档：真实绘制 + 近邻错位 + 选中塔高亮
{
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  page.on('pageerror', e => errs.push('low:' + e.message.slice(0, 100)));
  await page.goto(URL + '?lowfx=1', { waitUntil: 'networkidle' });
  await page.waitForTimeout(600);
  const r = await page.evaluate(async () => {
    localStorage.removeItem('cskz_refactor_v2');
    const T = window.__gameTest; await T.startBattle(1); T.closeCoach();
    T.gold(1200); T.build('P02', 'v2_sapper'); T.build('P01', 'v2_crossbow');
    T.early(); T.advance(7); T.setPaused(true);
    await new Promise(r => setTimeout(r, 900));
    const b = T.app.battle;
    const es = b.enemies.filter(e => !e.dead);
    const su = T.app.spriteUnits;
    // 像素探针：在首个敌人显示位置取 canvas 像素，确认精灵真的画了（非纯地面）
    const ctx = document.getElementById('scene').getContext('2d');
    const dpr = Math.min(T.app.perf.dprCap, window.devicePixelRatio || 1);
    let nonBg = 0, samples = 0;
    for (const e of es.slice(0, 3)) {
      const d = T.displayPos(e.uid);
      if (!d) continue;
      const px = Math.round(d.x * dpr), py = Math.round((d.y - d.sz * 0.45) * dpr);
      const im = ctx.getImageData(Math.max(0, px - 6), Math.max(0, py - 6), 12, 12).data;
      for (let i = 0; i < im.length; i += 4) { samples++; if (im[i] + im[i + 1] + im[i + 2] < 560) nonBg++; }
    }
    // 选中塔高亮
    T.app.selectedTower = b.towers[0].uid;
    await new Promise(r => setTimeout(r, 300));
    return { sprites: T.app.useSprites, n: es.length, ready: [...su.units.values()].filter(u => u.ready).length, nonBg, samples, sel: !!T.app.selectedTower, units: su.units.size };
  });
  console.log('lowfx', JSON.stringify(r));
  ok(r.sprites && r.units > 0 && r.nonBg > 0, `lowfx 精灵真实绘制 darkPx=${r.nonBg}/${r.samples} units=${r.units}`);
  await page.screenshot({ path: 'v2/evidence/r17_390x844_lowfx.png' });
  await page.close();
}
console.log('ERRS', errs);
console.log(fail.length ? 'FAILURES: ' + fail.join(' | ') : 'ALL PASS');
await browser.close();
