import { chromium } from 'playwright-core';
const EXE = (process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe');
const browser = await chromium.launch({ executablePath: EXE, args: ['--enable-unsafe-swiftshader'] });
const errs = [];
const fail = [];
const ok = (c, n, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? ' ' + x : '')); if (!c) fail.push(n); };

// A) XHS 包运行：无 pageerror/零运行时 fetch，N01 可玩（精灵档）
{
  const page = await browser.newPage({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 2 });
  page.on('pageerror', e => errs.push('xhs:' + e.message.slice(0, 120)));
  const reqs = [];
  page.on('request', r => reqs.push(r.url()));
  await page.addInitScript(() => {
    // XHS 宿主模拟（9.53.3+）：仅提供 miniTool.rewardAuthor，不提供 xhs.miniTool 之外的网络能力
    window.__xhsClicks = 0;
    window.xhs = { launchOptions: { miniToolEnv: { buildVersion: 9533000 } }, miniTool: { rewardAuthor: function () { window.__xhsClicks++; return Promise.resolve(); } } };
  });
  await page.goto('http://localhost:5211/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  const r = await page.evaluate(async () => {
    localStorage.removeItem('cskz_refactor_v2');
    const T = window.__gameTest; await T.startBattle(1); T.closeCoach();
    T.build('P02', 'v2_sapper'); T.early(); T.advance(8);
    const st = T.state();
    // 经营面板 → 赞赏入口
    T.openRealm();
    await new Promise(r => setTimeout(r, 200));
    const btn = document.getElementById('realm-xhs-reward');
    const visible = !!btn;
    if (btn) btn.click();
    await new Promise(r => setTimeout(r, 200));
    // 免费补给入口（xhs 无 tap → 本地模拟）
    const adBtn = document.getElementById('realm-ad');
    const adVisible = !!adBtn;
    if (adBtn) adBtn.click();
    await new Promise(r => setTimeout(r, 1700));
    const s2 = JSON.parse(localStorage.getItem('cskz_refactor_v2'));
    return { sprites: T.app.useSprites, wave: st.wave, kills: st.enemies !== undefined ? undefined : undefined, xhsVisible: visible, xhsClicks: window.__xhsClicks, adVisible, goldAfter: s2.progression.gold, adState: T.adState() };
  });
  console.log('xhsRun', JSON.stringify(r));
  const fetchReqs = reqs.filter(u => /\/data\/|\/assets\//.test(u) && !/\.(png|webp|css|js)$/.test(u));
  console.log('requests', reqs.length, 'non-asset', fetchReqs.slice(0, 5));
  ok(r.sprites === true, 'xhs 强制精灵档');
  ok(r.wave >= 1, 'xhs N01 战斗运行');
  ok(r.xhsVisible && r.xhsClicks === 1, 'XHS 赞赏入口 9.53.3+ 可见并可调用 rewardAuthor');
  ok(r.adVisible && r.goldAfter >= 30, 'XHS 免费补给（本地模拟）发放 gold=' + r.goldAfter);
  ok(fetchReqs.length === 0, 'xhs 运行零 data/fallback fetch 请求（全部内嵌）');
  await page.screenshot({ path: 'v2/evidence/r18_xhs_battle.png' });
  await page.close();
}
// B) 低版本客户端：赞赏入口隐藏
{
  const page = await browser.newPage({ viewport: { width: 360, height: 640 } });
  page.on('pageerror', e => errs.push('xhsLow:' + e.message.slice(0, 100)));
  await page.addInitScript(() => { window.xhs = { launchOptions: { miniToolEnv: { buildVersion: 9532999 } }, miniTool: { rewardAuthor: function () { return Promise.resolve(); } } }; });
  await page.goto('http://localhost:5211/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(700);
  const r = await page.evaluate(async () => {
    localStorage.removeItem('cskz_refactor_v2');
    const T = window.__gameTest; await T.startBattle(1); T.closeCoach();
    T.openRealm();
    await new Promise(r => setTimeout(r, 200));
    return { visible: !!document.getElementById('realm-xhs-reward'), adState: T.adState() };
  });
  ok(!r.visible, '低于 9.53.3 赞赏入口隐藏（v=' + r.adState.xhsVersion + '）');
  await page.close();
}
console.log('ERRS', errs);
console.log(fail.length ? 'FAILURES: ' + fail.join(' | ') : 'ALL PASS');
await browser.close();
