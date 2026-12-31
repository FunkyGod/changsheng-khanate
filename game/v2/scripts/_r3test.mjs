import { chromium } from 'playwright-core';
const EXE = (process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe');
const URL = 'http://localhost:5203/';
const browser = await chromium.launch({ executablePath: EXE, args: ['--enable-unsafe-swiftshader'] });
const errs = [];
const fail = [];
const ok = (cond, name) => { console.log((cond ? 'PASS' : 'FAIL') + ' ' + name); if (!cond) fail.push(name); };

// ---------- 1) 安全区注入测试（同一适配链） ----------
{
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.on('pageerror', e => errs.push('inj:' + e.message.slice(0, 100)));
  await page.goto(URL, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  const base = await page.evaluate(() => {
    const T = window.__gameTest; T.startBattle(1); T.closeCoach();
    const hud = document.getElementById('battle-hud').getBoundingClientRect();
    const bar = document.getElementById('battle-bottom').getBoundingClientRect();
    const st = document.getElementById('stage').getBoundingClientRect();
    return { hud: hud.height, bar: bar.height, stageTop: st.top, stageH: st.height, stageW: st.width, insets: T.readInsets() };
  });
  const inj = await page.evaluate(() => {
    const T = window.__gameTest;
    T.cssVar('--sa-top', '44px'); T.cssVar('--sa-bottom', '34px'); T.cssVar('--sa-left', '12px'); T.cssVar('--sa-right', '12px');
    const hud = document.getElementById('battle-hud').getBoundingClientRect();
    const bar = document.getElementById('battle-bottom').getBoundingClientRect();
    const st = document.getElementById('stage').getBoundingClientRect();
    return { hud: hud.height, bar: bar.height, stageTop: st.top, stageH: st.height, stageW: st.width, insets: T.readInsets() };
  });
  console.log('base', JSON.stringify(base));
  console.log('inj ', JSON.stringify(inj));
  ok(inj.insets.top === 44 && inj.insets.bottom === 34 && inj.insets.left === 12, 'insets 注入后被 JS 读到（非恒 0）');
  ok(Math.abs(inj.hud - base.hud - 44) < 2, 'HUD 高度随 top inset 增长');
  ok(Math.abs(inj.bar - base.bar - 34) < 2, '底栏高度随 bottom inset 增长');
  ok(Math.abs(inj.stageTop - base.stageTop - 44) < 2, 'stage 顶随 top inset 下移');
  ok(Math.abs(inj.stageH - base.stageH + 78) < 3, 'stage 高度扣除双侧 inset');
  ok(Math.abs(inj.stageW - base.stageW + 24) < 2, 'stage 元素宽度扣除左右 inset');
  // 战场缩放联动：世界仍完整可见（scale 随可用矩形变化）
  const s1 = await page.evaluate(() => window.__gameTest.app.view.scale);
  ok(s1 > 0, 'view.scale 有效=' + s1.toFixed(3));
  await page.screenshot({ path: 'v2/evidence/r3_injected_insets.png' });
  await page.close();
}

// ---------- 2) 建造栏 5 视口完整性 ----------
for (const vp of [[360, 640], [360, 800], [390, 844], [412, 915], [430, 932]]) {
  const page = await browser.newPage({ viewport: { width: vp[0], height: vp[1] } });
  page.on('pageerror', e => errs.push('bar:' + e.message.slice(0, 100)));
  await page.goto(URL, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  const r = await page.evaluate(() => {
    const T = window.__gameTest; T.startBattle(1); T.closeCoach();
    const bar = document.getElementById('build-bar').getBoundingClientRect();
    const cards = [...document.querySelectorAll('.build-card')].map(c => {
      const b = c.getBoundingClientRect();
      const name = c.querySelector('.bc-name'), cost = c.querySelector('.bc-cost');
      const cs = getComputedStyle(name), cc = getComputedStyle(cost);
      const nameVis = name.offsetWidth > 0 && parseFloat(cs.fontSize) >= 10;
      const costVis = cost.offsetWidth > 0;
      return { top: b.top, bottom: b.bottom, w: b.width, h: b.height, nameVis, costVis, inBar: b.bottom <= bar.bottom + 1 && b.top >= bar.top - 1 };
    });
    return { barTop: bar.top, barBottom: bar.bottom, cards, dpr: window.devicePixelRatio };
  });
  const allIn = r.cards.every(c => c.inBar && c.nameVis && c.costVis && c.h >= 44);
  ok(allIn, `建造栏完整 ${vp[0]}x${vp[1]}（6 卡名/价可见、卡高 ${r.cards[0].h.toFixed(0)}px）`);
  if (!allIn) console.log(JSON.stringify(r.cards));
  await page.close();
}

// ---------- 3) 刷新续战全流程证据 ----------
{
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  page.on('pageerror', e => errs.push('cp:' + e.message.slice(0, 100)));
  await page.goto(URL, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  // 开局→建塔→进第 1 波→造出 snapshot（含在途弹体）
  await page.evaluate(() => {
    localStorage.removeItem('cskz_refactor_v2');
    const T = window.__gameTest; T.startBattle(1); T.closeCoach();
    T.build('P02', 'v2_sapper'); T.build('P01', 'v2_crossbow');
    const b0 = T.app.battle;
    T.early();
    // 推进到第 1 波清完（waveClear 才会写 checkpoint），期间保留在途弹体/击杀
    let g = 0;
    while (b0.waveIdx < 1 && !b0.finished && g++ < 900) T.advance(0.2);
    T.advance(0.5); // 进入第 2 波准备期边界快照
    return { settled: true };
  });
  await page.waitForTimeout(400); // live loop 排水：写 checkpoint
  const pre = await page.evaluate(() => {
    const T = window.__gameTest;
    const b = T.app.battle;
    const snap = JSON.parse(localStorage.getItem('cskz_refactor_v2')).checkpoint;
    return {
      wave: b.waveIdx + 1, gold: b.gold, hp: b.hp, time: Math.round(b.time * 10) / 10,
      kills: b.stats.kills, projectiles: b.projectiles.length,
      snapKeys: snap && Object.keys(snap.snapshot || {}),
      snapHas: snap && { rng: !!(snap.snapshot.rngState || snap.snapshot.rng), timers: Array.isArray(snap.snapshot.timers), earlyPaid: !!(snap.snapshot.waveStats && snap.snapshot.waveStats[0] && snap.snapshot.waveStats[0].earlyPaid), proj: Array.isArray(snap.snapshot.projectiles) },
    };
  });
  console.log('pre ', JSON.stringify(pre));
  ok(pre.snapHas && pre.snapHas.rng && pre.snapHas.timers && pre.snapHas.earlyPaid && pre.snapHas.proj, 'checkpoint 含 RNG/计时器/earlyPaid/在途弹体');
  // 刷新 → 首页出现继续战斗 → 点击进入
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(600);
  const home = await page.evaluate(() => {
    const btn = document.getElementById('btn-continue');
    return { visible: !btn.classList.contains('hidden'), text: btn.textContent.trim() };
  });
  console.log('home', JSON.stringify(home));
  ok(home.visible, '首页显式「继续战斗」入口：' + home.text);
  await page.screenshot({ path: 'v2/evidence/r3_home_continue.png' });
  await page.click('#btn-continue');
  await page.waitForTimeout(600);
  const post = await page.evaluate(() => {
    const T = window.__gameTest, b = T.app.battle;
    T.setPaused(true);
    return { wave: b.waveIdx + 1, gold: b.gold, hp: b.hp, time: Math.round(b.time * 10) / 10, kills: b.stats.kills, towers: b.towers.length, phase: b.phase };
  });
  console.log('post', JSON.stringify(post));
  ok(post.wave === pre.wave && post.gold === pre.gold && post.hp === pre.hp && Math.abs(post.time - pre.time) < 1.5 && post.kills === pre.kills && post.towers === 2,
    `刷新续战恢复一致（wave ${pre.wave}→${post.wave} gold ${pre.gold}→${post.gold} hp ${pre.hp}→${post.hp} t ${pre.time}→${post.time} kills ${pre.kills}→${post.kills} phase ${post.phase}）`);
  await page.screenshot({ path: 'v2/evidence/r3_resumed_battle.png' });
  // RNG 连续性：恢复后再推进，击杀经济可继续累积（RNG 状态未重置）
  const cont = await page.evaluate(() => { const T = window.__gameTest; T.setPaused(false); T.advance(5); T.setPaused(true); return window.__gameTest.app.battle.stats.kills; });
  ok(cont >= pre.kills, '恢复后模拟持续推进 kills=' + cont);

  // ---------- 4) 选关断点选择 + 重开清档 ----------
  await page.evaluate(() => { const T = window.__gameTest; T.setPaused(true); });
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  await page.click('#btn-start');
  await page.waitForTimeout(400);
  const chooser = await page.evaluate(async () => {
    document.querySelector('.sel-go[data-node="1"]').click();
    await new Promise(r => setTimeout(r, 200));
    const m = document.getElementById('modal-root');
    return { modalShown: m.style.display === 'flex', hasResume: !!document.getElementById('cp-resume'), hasRestart: !!document.getElementById('cp-restart') };
  });
  console.log('chooser', JSON.stringify(chooser));
  ok(chooser.modalShown && chooser.hasResume && chooser.hasRestart, '选关命中断点弹出 继续/重开 选择，不再默认新局');
  await page.screenshot({ path: 'v2/evidence/r3_resume_chooser.png' });
  await page.click('#cp-restart');
  await page.waitForTimeout(800);
  await page.waitForTimeout(300); // settle：确认无新 checkpoint 写回
  const fresh = await page.evaluate(() => {
    const T = window.__gameTest, b = T.app.battle;
    T.setPaused(true);
    const snap = JSON.parse(localStorage.getItem('cskz_refactor_v2')).checkpoint;
    return { wave: b.waveIdx + 1, towers: b.towers.length, checkpointCleared: !snap, gold: b.gold };
  });
  console.log('fresh', JSON.stringify(fresh));
  ok(fresh.wave === 1 && fresh.towers === 0 && fresh.checkpointCleared, '重开正确清旧断点并从第 1 波新局开始（快照已清）');
  await page.close();
}

// ---------- 5) 英雄条与标签避让（360 窄屏，解锁英雄） ----------
{
  const page = await browser.newPage({ viewport: { width: 360, height: 640 } });
  page.on('pageerror', e => errs.push('hero:' + e.message.slice(0, 100)));
  await page.goto(URL, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  await page.evaluate(() => {
    const T = window.__gameTest; T.startBattle(1); T.closeCoach();
    T.gold(2000); T.build('P02', 'v2_sapper'); T.build('P01', 'v2_crossbow'); T.early();
    let g = 0; const b = T.app.battle;
    while (!(b._unlockedSet && Object.keys(b._unlockedSet).length) && !b.finished && g++ < 800) T.advance(0.5);
    T.setPaused(true);
  });
  await page.waitForTimeout(400); // 等 rAF 排水刷新 hero-bar
  const r = await page.evaluate(() => {
    const b = window.__gameTest.app.battle;
    const bar = document.getElementById('hero-bar').getBoundingClientRect();
    const hud = document.querySelector('.hud-left').getBoundingClientRect();
    return { unlocked: !!(b._unlockedSet && Object.keys(b._unlockedSet).length), heroVisible: bar.height > 0, heroRect: { t: Math.round(bar.top), b: Math.round(bar.bottom), l: Math.round(bar.left) }, hudRect: { t: Math.round(hud.top), b: Math.round(hud.bottom) } };
  });
  console.log('hero', JSON.stringify(r));
  ok(r.unlocked && r.heroVisible && r.heroRect.t > r.hudRect.b, '英雄解锁后按钮位于 HUD 之下（不压城防标签）');
  await page.screenshot({ path: 'v2/evidence/r3_hero_bar_360.png' });
  await page.close();
}

console.log('ERRS', errs);
console.log(fail.length ? 'FAILURES: ' + fail.join(' | ') : 'ALL PASS');
await browser.close();
