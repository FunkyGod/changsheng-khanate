// R20 merged clarity patch + victory-save fix verification against built candidate.
import { chromium } from 'playwright-core';
import path from 'node:path';
import fs from 'node:fs';
import { startStaticServer } from '../../../tests/scripts/lib/static-server.mjs';

const ROOT = path.resolve('dist/refactor-v2-candidate-r20/web');
const EVID = path.resolve('game/v2/evidence');
const EXE = (process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe');
const server = await startStaticServer(ROOT, { port: 5231 });
const browser = await chromium.launch({ executablePath: EXE, args: ['--enable-unsafe-swiftshader'] });
const fails = [], errs = [];
const ok = (c, n, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? ' ' + (typeof x === 'string' ? x : JSON.stringify(x)) : '')); if (!c) fails.push(n); };
const newPage = async (w, h, query = '') => {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'zh-CN' });
  const page = await ctx.newPage();
  page.on('pageerror', e => errs.push(String(e.message || e).slice(0, 160)));
  const bad = [];
  page.on('response', r => { if (r.status() >= 400) bad.push(r.url().split('/').slice(-2).join('/') + ':' + r.status()); });
  await page.goto(server.url + '/' + query, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__gameTest && window.__gameTest.app && window.__gameTest.app.levelList && window.__gameTest.app.levelList.length >= 20, null, { timeout: 25000 });
  await page.waitForTimeout(300);
  return { ctx, page, bad };
};
const padPos = async (page, i) => page.evaluate(i => {
  const T = window.__gameTest; const d = T.view().disks[i]; const r = document.querySelector('#stage').getBoundingClientRect();
  return [r.left + d.x, r.top + d.y];
}, i);

// 1) 5 viewports layout: coach off stage, cards fully visible, banner in bottom
for (const [w, h] of [[360, 640], [360, 800], [390, 844], [412, 915], [430, 932]]) {
  const { ctx, page, bad } = await newPage(w, h);
  await page.evaluate(() => localStorage.removeItem('cskz_refactor_v2'));
  await page.evaluate(async () => { const T = window.__gameTest; await T.startBattle(1); });
  await page.waitForTimeout(200);
  const r = await page.evaluate(() => {
    const q = s => document.querySelector(s).getBoundingClientRect();
    const st = q('#stage'), c = q('#coach-bar'), b = q('#build-bar'), bi = q('#bottom-info');
    const cards = [...document.querySelectorAll('.build-card')].map(e => { const r = e.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, name: e.innerText.replace(/\s+/g, ' ').trim() }; });
    return {
      coachBelowStage: c.top >= st.bottom - 1 && c.top < bi.bottom + 1,
      cardsVisible: cards.every(x => x.bottom <= innerHeight + 0.5 && x.top >= b.top - 1 && x.right <= innerWidth + 0.5 && x.left >= -0.5),
      cards: cards.length, cardsOverflow: cards.filter(x => x.bottom > innerHeight + 0.5),
      hudW: q('#battle-hud').height, stageH: st.height, barH: b.height,
    };
  });
  ok(r.coachBelowStage, `${w}x${h} 教学条在底栏内不遮战场`, { stageH: Math.round(r.stageH), barH: Math.round(r.barH) });
  ok(r.cardsVisible && r.cards === 3, `${w}x${h} 3 张建造卡完整可见`, r.cardsOverflow);
  await ctx.close();
}

// 2) 390x844 interactions: build → panel → upgrade → branch names/branch → select overlay → settlement
{
  const { ctx, page, bad } = await newPage(390, 844);
  await page.evaluate(() => localStorage.removeItem('cskz_refactor_v2'));
  await page.evaluate(async () => { const T = window.__gameTest; await T.startBattle(1); });
  await page.waitForTimeout(350);
  await page.screenshot({ path: path.join(EVID, 'r20_deploy_390.png') });
  const coachOk = await page.locator('#coach-ok').isVisible();
  ok(coachOk, '教学条关闭按钮可见');
  await page.click('#coach-ok');
  await page.click('.build-card[data-unit="v2_crossbow"]');
  const p0 = await padPos(page, 0);
  await page.mouse.click(p0[0], p0[1]);
  await page.waitForTimeout(300);
  const b1 = await page.evaluate(() => ({ towers: window.__gameTest.app.battle.towers.length, lastTap: window.__lastTap }));
  ok(b1.towers >= 1, '点击卡片+塔位成功建塔', b1);
  await page.mouse.click(p0[0], p0[1]);
  await page.waitForSelector('#tp-up', { timeout: 2000 });
  await page.evaluate(() => window.__gameTest.gold(900));
  await page.click('#tp-up'); await page.click('#tp-up');
  await page.waitForTimeout(150);
  const br = await page.evaluate(() => ({
    btns: [...document.querySelectorAll('.tp-branch button')].map(e => e.innerText),
    panelFits: (() => { const e = document.querySelector('#tower-panel'); return e.scrollHeight <= e.clientHeight + 1; })(),
    branch: window.__gameTest.app.battle.towers.find(t => t.level >= 3)?.branch || null,
    overlayOrder: (() => { const a = document.querySelector('#units3d'), b = document.querySelector('#unit-fx'); return !!(a && b && (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)); })(),
    unitFx: !!document.querySelector('#unit-fx'),
  }));
  ok(br.btns.length === 2 && br.btns.every(t => !/[a-z_]/.test(t)), '转职按钮为中文名且无内部 ID', br.btns);
  ok(br.panelFits, '塔面板无溢出');
  ok(br.overlayOrder && br.unitFx, '#unit-fx 前景层在 WebGL 画布之后');
  await page.screenshot({ path: path.join(EVID, 'r20_branch_390.png') });
  await page.click('.tp-branch button:first-child');
  await page.waitForTimeout(120);
  ok(!!(await page.evaluate(() => { const t = window.__gameTest.app.battle.towers[0]; return t && t.branch; })), '转职点击生效');
  // combat + overlay pixels (fresh battle, one low-level tower so enemies survive)
  await page.evaluate(() => { const T = window.__gameTest; document.querySelector('#tower-panel').classList.add('hidden'); });
  const fx = await page.evaluate(async () => {
    localStorage.removeItem('cskz_refactor_v2');
    const T = window.__gameTest; await T.startBattle(1, { fresh: true }); T.closeCoach();
    T.gold(500); T.app.battle.build('P02', 'v2_crossbow'); T.early(); T.advance(2.2); T.setPaused(true);
    await new Promise(r => setTimeout(r, 600));
    const c = document.querySelector('#unit-fx'); const ctx = c.getContext('2d');
    const d = ctx.getImageData(0, 0, c.width, c.height).data; let n = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++;
    return { nonblank: n > 20, n, w: c.width, h: c.height, bannerInBottom: !!document.querySelector('#bottom-info #banner') };
  });
  ok(fx.nonblank, 'GLB 模式血条/弹道前景层实际绘制', { pixels: fx.n, canvas: fx.w + 'x' + fx.h });
  ok(fx.bannerInBottom, '波次/敌袭横幅位于底栏提示区');
  await page.screenshot({ path: path.join(EVID, 'r20_combat_390.png') });
  // settlement NaN check (fresh unpaused battle -> defeat)
  await page.evaluate(() => { document.querySelector('#pause-overlay')?.classList.add('hidden'); });
  const res = await page.evaluate(async () => {
    localStorage.removeItem('cskz_refactor_v2');
    const T = window.__gameTest; await T.startBattle(1, { fresh: true }); T.closeCoach();
    T.finish(); T.advance(0.3);
    await new Promise(r => setTimeout(r, 150));
    return document.querySelector('#result').innerText;
  });
  ok(!!res && !/NaN|undefined/.test(res), '结算面板无 NaN/undefined', (res || '').replace(/\n+/g, ' | ').slice(0, 160));
  ok(bad.length === 0, '390 交互无 404', bad);
  await ctx.close();
}

// 3) N02 victory saves progress N02 and unlocks N03; N01 winner still saves N01
for (const node of [1, 2]) {
  const { ctx, page } = await newPage(390, 844);
  await page.evaluate(() => localStorage.removeItem('cskz_refactor_v2'));
  const r = await page.evaluate(async (node) => {
    const T = window.__gameTest;
    await T.startBattle(node, { fresh: true }); T.closeCoach();
    const b = T.app.battle;
    b.waveIdx = b.level.waves.length - 1;
    b.completeWave();
    T.advance(0.2);
    await new Promise(r => setTimeout(r, 150));
    const save = JSON.parse(localStorage.getItem('cskz_refactor_v2') || '{}');
    const key = 'N' + String(node).padStart(2, '0');
    const unlockedNext = (() => { document.querySelector('#rs-home')?.click(); return [...document.querySelectorAll('.sel-card')].filter(e => !e.classList.contains('locked')).length; })();
    return { keys: Object.keys(save.progress || {}), key, val: (save.progress || {})[key] || null, unlockedNext, resultText: document.querySelector('#result').innerText };
  }, node);
  ok(r.val && r.val.stars >= 1, `N0${node} 胜利存档写入 ${r.key}`, r.keys);
  if (node === 2) ok(!r.keys.includes('N01'), 'N02 胜利不会误写 N01', r.keys);
  ok(!/NaN|undefined/.test(r.resultText), `N0${node} 结算文本正常`);
  await ctx.close();
}

// 4) Region maps + roads for N02/N04/N16/N19: terrain loaded, palette tile matched, road pixels present
for (const node of [2, 4, 16, 19]) {
  const { ctx, page } = await newPage(390, 844);
  await page.evaluate(() => localStorage.removeItem('cskz_refactor_v2'));
  const r = await page.evaluate(async (node) => {
    const T = window.__gameTest;
    await T.startBattle(node, { fresh: true }); T.closeCoach();
    await new Promise(r => setTimeout(r, 900));
    T.setPaused(true);
    const app = T.app;
    const pal = await fetch('./assets/regions/palettes08.json').then(r => r.json());
    const p = pal.levels.find(x => x.id === app.unlockEntry.id);
    const groundFile = app.levelFile ? null : null;
    const cv = document.querySelector('#scene'); const ctx2 = cv.getContext('2d');
    const { W, H, left, top, scale } = T.view();
    const sx = cv.width / W, sy = cv.height / H;
    let warm = 0, total = 0;
    for (const route of app.routes) {
      for (let i = 1; i < route.pts.length; i++) {
        const a = route.pts[i - 1], b = route.pts[i];
        for (let k = 0.25; k < 1; k += 0.5) {
          const x = left + (a.x + (b.x - a.x) * k) * scale, y = top + (a.y + (b.y - a.y) * k) * scale;
          if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1) continue;
          const d = ctx2.getImageData(Math.round(x * sx), Math.round(y * sy), 1, 1).data;
          total++; if (d[0] > d[2] + 12 && d[0] > 90) warm++;
        }
      }
    }
    return { terrainLoaded: T.terrain().loaded, tile: p.tile, env: p.env, routes: app.routes.length, warm, total, bgNonzero: !!window.__groundImg, coachText: document.querySelector('#coach-bar').classList.contains('hidden') || document.querySelector('#coach-bar').innerText.slice(0, 30) };
  }, node);
  ok(r.terrainLoaded && r.routes >= 1, `N${node} 地形调色表加载 (tile=${r.tile}, routes=${r.routes})`, { warm: r.warm, total: r.total });
  ok(r.warm >= Math.ceil(r.total * 0.5), `N${node} 道路按路线绘制可见`, `${r.warm}/${r.total}`);
  await ctx.close();
}

// 5) lowfx mode + N06 relocate flow
{
  const { ctx, page } = await newPage(390, 844, '?lowfx=1');
  await page.evaluate(() => localStorage.removeItem('cskz_refactor_v2'));
  const r = await page.evaluate(async () => {
    const T = window.__gameTest;
    await T.startBattle(1, { fresh: true }); T.closeCoach();
    T.gold(500); const b = T.app.battle;
    const r1 = b.build('P02', 'v2_crossbow');
    T.early(); T.advance(2); T.setPaused(true);
    await new Promise(r => setTimeout(r, 400));
    return { sprites: T.app.useSprites, hasDraw: !!(T.app.spriteUnits && T.app.spriteUnits.draw), built: r1.ok, wave: T.state().wave };
  });
  ok(r.sprites && r.hasDraw, 'lowfx 精灵档启用并绘制', r);
  await page.screenshot({ path: path.join(EVID, 'r20_lowfx_390.png') });
  await ctx.close();
}
{
  const { ctx, page } = await newPage(390, 844);
  await page.evaluate(() => localStorage.removeItem('cskz_refactor_v2'));
  const r = await page.evaluate(async () => {
    const T = window.__gameTest;
    await T.startBattle(6, { fresh: true }); T.closeCoach();
    T.gold(1000); const b = T.app.battle;
    const tb = b.build('P01', 'v2_rider') || b.build('P02', 'v2_rider');
    if (!tb || !tb.ok) return { skipped: true, tb, units: Object.keys(b.units) };
    const t = b.towers[0];
    const res = b.relocate(t.uid, 'P04');
    return { skipped: false, ok: res.ok, why: res.why, tx: t.x, ty: t.y, pad: t.padId };
  });
  ok(!r.skipped && r.ok, 'N06 游骑哨迁徙到塔位成功', r);
  await ctx.close();
}

// 6) 20-level boot & short battle patrol
{
  const { ctx, page } = await newPage(390, 844);
  await page.evaluate(() => localStorage.removeItem('cskz_refactor_v2'));
  const r = await page.evaluate(async () => {
    const T = window.__gameTest; const out = [];
    for (let n = 1; n <= 20; n++) {
      try {
        await T.startBattle(n, { fresh: true }); T.closeCoach();
        const b = T.app.battle;
        T.gold(1000);
        const u0 = Object.keys(b.units).find(k => k !== 'v2_drum');
        const pad = b.pads[0].id;
        b.build(pad, u0);
        T.early(); T.advance(2);
        const st = T.state();
        out.push({ n, ok: !!(st && st.wave >= 1 && Number.isFinite(st.hp) && Number.isFinite(st.gold)), wave: st && st.wave, hp: st && st.hp, units: Object.keys(b.units).length, routes: T.app.routes.length, name: T.app.level.level.name });
      } catch (e) { out.push({ n, ok: false, err: String(e).slice(0, 120) }); }
    }
    return out;
  });
  ok(r.every(x => x.ok), '20 关逐关进入/建塔/开波无异常', r.filter(x => !x.ok));
  console.log('levels', JSON.stringify(r.map(x => `${x.n}:${x.wave}/${x.hp}/${x.units}u/${x.routes}r`)));
  await ctx.close();
}

console.log('PAGEERRORS', JSON.stringify(errs));
ok(errs.length === 0, '全流程 0 pageerror');
console.log(fails.length ? 'FAILURES: ' + fails.join(' | ') : 'ALL PASS');
fs.writeFileSync(path.join(EVID, 'r20_test_result.json'), JSON.stringify({ at: new Date().toISOString(), fails, errs }, null, 2));
await browser.close();
await server.close();
process.exit(fails.length ? 1 : 0);
