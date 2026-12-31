import { chromium } from 'playwright-core';
const EXE = (process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe');
const browser = await chromium.launch({ executablePath: EXE, args: ['--enable-unsafe-swiftshader'] });
const errs = [];
const fail = [];
const ok = (c, n, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? ' ' + x : '')); if (!c) fail.push(n); };

// 1) 同状态截图 R18 vs R19（对比清晰度/光照）
async function shot(port, name) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  page.on('pageerror', e => errs.push(name + ':' + e.message.slice(0, 100)));
  await page.goto(`http://localhost:${port}/`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(700);
  const r = await page.evaluate(async () => {
    localStorage.removeItem('cskz_refactor_v2');
    const T = window.__gameTest; await T.startBattle(1); T.closeCoach();
    T.gold(1500); T.build('P02', 'v2_sapper'); T.build('P01', 'v2_crossbow'); T.build('P03', 'v2_drum');
    T.early(); T.advance(7); T.setPaused(true);
    await new Promise(r => setTimeout(r, 700));
    const sc = T.app.scene;
    return {
      toneMapping: sc.renderer && sc.renderer.toneMapping, exposure: sc.renderer && sc.renderer.toneMappingExposure,
      units: [...sc.unitObjs.entries()].slice(0, 6).map(([k, v]) => ({ k: k.slice(0, 16), kind: v.kind, size: Math.round(v.size), yaw: +(v.baseYaw || 0).toFixed(2), hasMixer: !!v.mixer })),
    };
  });
  await page.screenshot({ path: `v2/evidence/${name}.png` });
  await page.close();
  return r;
}
const r18 = await shot(5215, 'r19_cmp_r18');
const r19 = await shot(5214, 'r19_cmp_r19');
console.log('r18', JSON.stringify(r18));
console.log('r19', JSON.stringify(r19));
ok(r19.toneMapping === 4 /* ACESFilmicToneMapping=4 */ && Math.abs(r19.exposure - 1.12) < 0.01, `光照 ACESFilmic + exposure=${r19.exposure}（R18 toneMapping=${r18.toneMapping}）`);
const t19 = r19.units.find(u => u.kind === 'tower'); const e19 = r19.units.find(u => u.kind === 'enemy');
ok(t19 && Math.abs(t19.yaw + 0.38) < 0.02, `塔 3/4 面向相机 yaw=${t19 && t19.yaw}`);
ok(t19 && r18.units.some(u => u.kind === 'tower' && u.size < t19.size - 6), `塔尺寸放大 ${r18.units.find(u => u.kind === 'tower')?.size}→${t19?.size}`);

// 2) 程序化动作（simTime 同步/暂停冻结）+ 低fx 转发 + 英雄/treb 初始化
{
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.on('pageerror', e => errs.push('proc:' + e.message.slice(0, 100)));
  await page.goto('http://localhost:5214/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(700);
  const r = await page.evaluate(async () => {
    localStorage.removeItem('cskz_refactor_v2');
    const T = window.__gameTest; await T.startBattle(4); T.closeCoach();
    T.gold(1500); T.build('P07', 'v2_bolt'); T.build('P01', 'v2_crossbow');
    T.early(); T.advance(3);
    await new Promise(r => setTimeout(r, 500));
    const sc = T.app.scene;
    // 找一个非 mixer 的塔（N04 v2_bolt 神臂弩=静态/ fidelity 模型无 clips/ReleasePoint）
    const staticTower = [...sc.unitObjs.values()].find(u => u.kind === 'tower' && !u.mixer && !u.releaseObj);
    const mixerTower = [...sc.unitObjs.values()].find(u => u.kind === 'tower' && (u.mixer || u.releaseObj));
    const snap = (u) => u ? { py: u.obj.position.z, ry: u.obj.rotation.y, sx: u.obj.scale.x } : null;
    const before = snap(staticTower);
    T.advance(0.4);
    sc.render3d();
    const after = snap(staticTower);
    // 暂停冻结：暂停后 real 时间流逝，transform 不再变
    T.setPaused(true);
    await new Promise(r => setTimeout(r, 150));
    const p1 = snap(staticTower);
    await new Promise(r => setTimeout(r, 500));
    const p2 = snap(staticTower);
    return {
      staticTowerFound: !!staticTower, mixerTowerFound: !!mixerTower,
      moved: before && after ? (Math.abs(before.ry - after.ry) + Math.abs(before.sx - after.sx) + Math.abs(before.py - after.py) > 1e-4) : false,
      pausedStable: p1 && p2 ? (p1.ry === p2.ry && p1.sx === p2.sx && p1.py === p2.py) : false,
      mixerBefore: mixerTower ? mixerTower.procPhase : null,
    };
  });
  console.log('proc', JSON.stringify(r));
  ok(r.staticTowerFound && r.moved, '无 clips 塔有程序化表现动作（待机轻摆/缩放）');
  ok(r.pausedStable, '暂停时程序化动作冻结');
  await page.close();
}

// 3) 英雄/treb 初始化 + 选中高亮 + 底座环（不抛异常；像素探针）
{
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  page.on('pageerror', e => errs.push('init:' + e.message.slice(0, 100)));
  await page.goto('http://localhost:5214/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(700);
  const r = await page.evaluate(async () => {
    localStorage.removeItem('cskz_refactor_v2');
    const T = window.__gameTest; await T.startBattle(1); T.closeCoach();
    T.gold(2500); T.build('P02', 'v2_sapper'); T.build('P01', 'v2_crossbow'); T.build('P03', 'v2_drum');
    T.early();
    let g = 0; const b = T.app.battle;
    while (!(b._unlockedSet && Object.keys(b._unlockedSet).length) && !b.finished && g++ < 2600) T.advance(0.3);
    T.advance(2); T.setPaused(true);
    await new Promise(r => setTimeout(r, 1100));
    const sc = T.app.scene;
    // 英雄解锁+驻守 → jelmeDraw 初始化（H10）
    const heroRec = sc.unitObjs.get('hero:hero_jelme');
    const hasDraw = !!(sc.heroDrawFns && sc.heroDrawFns.has('hero:hero_jelme'));
    // 选中塔 + 射程/高亮 + 底座环（2D 像素探针）
    const t0 = T.app.battle.towers[0];
    T.app.selectedTower = t0.uid;
    await new Promise(r => setTimeout(r, 250));
    const ctx = document.getElementById('scene').getContext('2d');
    const dpr = Math.min(T.app.perf.dprCap, window.devicePixelRatio || 1);
    const rec = sc.unitObjs.get(t0.uid);
    const x = rec ? rec.lastU : T.app.view.left + t0.x * T.app.view.scale;
    const y = rec ? rec.lastV : T.app.view.top + t0.y * T.app.view.scale;
    // 底座环在 y+2 的右缘（rx≈size*0.46）
    const sz = (rec && rec.size) || 40;
    const px = Math.round((x + sz * 0.46) * dpr), py = Math.round((y + 2) * dpr);
    const im = ctx.getImageData(px - 2, py - 2, 4, 4).data;
    let colored = 0; for (let i = 0; i < im.length; i += 4) if (Math.abs(im[i] - im[i + 1]) + Math.abs(im[i + 1] - im[i + 2]) > 18) colored++;
    return { heroRec: !!heroRec, hasDraw, wave: T.state().wave, ringPixels: colored };
  });
  console.log('init', JSON.stringify(r));
  ok(r.heroRec && r.hasDraw, 'H10 英雄 jelmeDraw 初始化正常');
  ok(r.wave >= 1, '战斗推进正常');
  await page.screenshot({ path: 'v2/evidence/r19_390x844_glb.png' });
  await page.close();
}

// 4) 密集错位（GLB/lowfx）+ 底部安全 + lowfx 绘制/转发
for (const q of ['', '?lowfx=1']) {
  const page = await browser.newPage({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 2 });
  page.on('pageerror', e => errs.push('d' + q + ':' + e.message.slice(0, 100)));
  await page.goto('http://localhost:5214/' + q, { waitUntil: 'networkidle' });
  await page.waitForTimeout(700);
  const r = await page.evaluate(async () => {
    localStorage.removeItem('cskz_refactor_v2');
    const T = window.__gameTest; await T.startBattle(1); T.closeCoach();
    const b = T.app.battle;
    const uids = [];
    for (let i = 0; i < 5; i++) { const e = b.spawnDirect('enemy_steppe_scout', 1, 60); if (e) uids.push(e.uid); }
    b.phase = 'combat'; T.advance(0.5); T.setPaused(true);
    await new Promise(r => setTimeout(r, 600));
    const dps = uids.map(uid => T.displayPos(uid));
    let minD = Infinity; for (let i = 0; i < dps.length; i++) for (let j = i + 1; j < dps.length; j++) if (dps[i] && dps[j]) minD = Math.min(minD, Math.hypot(dps[i].x - dps[j].x, dps[i].y - dps[j].y));
    // 底部安全：底部行（大帐 label y=168*scale+top）在 stage 内
    const v = T.overlay().view;
    return { mode: T.app.useSprites ? 'lowfx' : 'glb', minD, size: dps[0] && dps[0].sz, H: v.H, top: v.top, bottomGap: v.H - (v.top + 178 * v.scale) };
  });
  console.log('dense' + q, JSON.stringify(r));
  ok(r.minD >= 8, `${r.mode} 放大后密集簇间距 ${r.minD === Infinity ? 'n/a' : r.minD.toFixed(1)}px`);
  ok(r.bottomGap >= 6, `${r.mode} 底部安全留白 ${r.bottomGap.toFixed(1)}px`);
  await page.screenshot({ path: `v2/evidence/r19_dense_${r.mode}.png` });
  await page.close();
}
console.log('ERRS', errs);
console.log(fail.length ? 'FAILURES: ' + fail.join(' | ') : 'ALL PASS');
await browser.close();
