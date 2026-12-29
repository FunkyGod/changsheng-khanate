// TapTap H5 激励视频接入本地模拟验证：
// 1) 无 SDK 环境（本地 Web）降级为本地模拟计时，入口不被广告墙阻断；
// 2) TapTap 容器成功观看（isEnded=true）才发奖；
// 3) 中途取消（isEnded=false）不发奖、不关闭原弹窗、不报错；
// 4) 加载/展示失败不发奖、给出提示、游戏可继续；
// 5) TapTap Play（__TAP_PLAY__）即使存在 tap 对象也不调用广告。
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const { chromium } = require(path.join(ROOT, 'game/node_modules/playwright-core'));
const siteRoot = path.join(ROOT, 'game/dist/web');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json', '.glb': 'model/gltf-binary' };
const srv = http.createServer((req, res) => {
  let p = decodeURIComponent((req.url || '/').split('?')[0]);
  if (p === '/') p = '/index.html';
  const f = path.join(siteRoot, p);
  if (!f.startsWith(siteRoot) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const port = srv.address().port;
const chromePath = process.env.CHROME_PATH || 'C:/Users/11316/AppData/Local/ms-playwright/chromium-1255/chrome-win64/chrome.exe';
const browser = await chromium.launch({ executablePath: chromePath, args: ['--enable-unsafe-swiftshader'] });

const results = [];
const check = (name, ok, detail) => {
  results.push({ name, ok: !!ok, detail: detail || '' });
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' :: ' + detail : ''}`);
};

async function runCase(name, initFn, testFn) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e.message || e)));
  if (initFn) await page.addInitScript(initFn);
  await page.goto(`http://127.0.0.1:${port}/?reset=1`, { waitUntil: 'load' });
  await page.waitForTimeout(700);
  try {
    await testFn(page);
  } catch (e) {
    check(`${name}: 流程执行`, false, String(e && e.stack || e));
  }
  check(`${name}: 无 pageerror`, errs.length === 0, JSON.stringify(errs));
  await ctx.close();
}

const openRecruit = async (page) => {
  await page.locator('[data-action="open-recruit"]').first().click();
  await page.waitForTimeout(300);
};
const getState = (page) => page.evaluate(() => {
  const s = window.__gameTest.state;
  return { freeCount: s.ad.counts.free_ten_pull || 0, pulls: s.gacha.totalPulls || 0 };
});

// 1) 无 SDK 本地模拟
await runCase('web-no-sdk', null, async (page) => {
  await openRecruit(page);
  const btn = page.locator('[data-action="recruit-free"]');
  check('web-no-sdk: 免费奖励入口可见且可点', await btn.count() === 1 && await btn.isEnabled());
  await btn.click();
  await page.waitForTimeout(300);
  check('web-no-sdk: 打开本地模拟计时弹窗', await page.locator('.ad-card').count() === 1);
  await page.waitForTimeout(3300);
  const st = await getState(page);
  check('web-no-sdk: 本地模拟完成后发奖', st.freeCount === 1 && st.pulls === 10, JSON.stringify(st));
});

// 2) TapTap 容器：完整观看
await runCase('taptap-ended', () => {
  window.__tapCalls = [];
  window.tap = {
    createRewardedVideoAd(cfg) {
      window.__tapCalls.push(cfg);
      const handlers = {};
      return {
        onClose(fn) { handlers.close = fn; },
        onError(fn) { handlers.error = fn; },
        load() { return Promise.resolve(); },
        show() { setTimeout(() => handlers.close && handlers.close({ isEnded: true }), 80); return Promise.resolve(); },
      };
    },
  };
}, async (page) => {
  await openRecruit(page);
  await page.locator('[data-action="recruit-free"]').click();
  await page.waitForTimeout(400);
  const st = await getState(page);
  check('taptap-ended: 完整观看后发奖', st.freeCount === 1 && st.pulls === 10, JSON.stringify(st));
  const calls = await page.evaluate(() => window.__tapCalls);
  check('taptap-ended: 使用官方 createRewardedVideoAd 与竖屏广告位', calls.length === 1 && calls[0].orientation === 'portrait' && calls[0].adUnitId === '1065042', JSON.stringify(calls));
  check('taptap-ended: 未弹出本地模拟计时', await page.locator('.ad-card').count() === 0);
});

// 3) TapTap 容器：中途取消
await runCase('taptap-cancel', () => {
  window.tap = {
    createRewardedVideoAd() {
      const handlers = {};
      return {
        onClose(fn) { handlers.close = fn; },
        onError(fn) { handlers.error = fn; },
        load() { return Promise.resolve(); },
        show() { setTimeout(() => handlers.close && handlers.close({ isEnded: false }), 60); return Promise.resolve(); },
      };
    },
  };
}, async (page) => {
  await openRecruit(page);
  await page.locator('[data-action="recruit-free"]').click();
  await page.waitForTimeout(300);
  const st = await getState(page);
  check('taptap-cancel: 中途取消不发奖', st.freeCount === 0 && st.pulls === 0, JSON.stringify(st));
  check('taptap-cancel: 原招募弹窗仍在，未被广告墙阻断', await page.locator('[data-action="recruit-free"]').count() === 1);
  const toast = await page.locator('#toast-root').innerText();
  check('taptap-cancel: 提示已取消未发奖', /取消/.test(toast), toast.replace(/\s+/g, ' '));
});

// 4) TapTap 容器：广告加载/展示失败
await runCase('taptap-error', () => {
  window.tap = {
    createRewardedVideoAd() {
      const handlers = {};
      return {
        onClose(fn) { handlers.close = fn; },
        onError(fn) { handlers.error = fn; },
        load() { return Promise.reject({ errno: '2004', errMsg: 'no fill' }); },
        show() { return Promise.reject({ errno: '2004', errMsg: 'no fill' }); },
      };
    },
  };
}, async (page) => {
  await openRecruit(page);
  await page.locator('[data-action="recruit-free"]').click();
  await page.waitForTimeout(350);
  const st = await getState(page);
  check('taptap-error: 失败不发奖', st.freeCount === 0 && st.pulls === 0, JSON.stringify(st));
  check('taptap-error: 失败后仍可继续操作', await page.locator('[data-action="recruit-free"]').count() === 1 && await page.locator('[data-action="recruit-one"]').count() === 1);
  const toast = await page.locator('#toast-root').innerText();
  check('taptap-error: 给出降级提示', /广告|暂不可用/.test(toast), toast.replace(/\s+/g, ' '));
});

// 5) TapTap Play：存在 tap 也不调用广告，走本地模拟
await runCase('taptap-play', () => {
  window.__TAP_PLAY__ = { inFeed: false, mode: 'human', running: true };
  window.__tapCalls = 0;
  window.tap = { createRewardedVideoAd() { window.__tapCalls++; throw new Error('should not be called'); } };
}, async (page) => {
  await openRecruit(page);
  await page.locator('[data-action="recruit-free"]').click();
  await page.waitForTimeout(300);
  check('taptap-play: 未调用 TapTap 广告 SDK', await page.evaluate(() => window.__tapCalls) === 0);
  check('taptap-play: 走本地模拟弹窗', await page.locator('.ad-card').count() === 1);
  await page.waitForTimeout(3300);
  const st = await getState(page);
  check('taptap-play: 本地模拟完成后发奖', st.freeCount === 1 && st.pulls === 10, JSON.stringify(st));
});

await browser.close();
srv.close();
const failed = results.filter((r) => !r.ok);
console.log(`\nSUMMARY PASS=${results.length - failed.length} FAIL=${failed.length}`);
fs.mkdirSync(path.join(ROOT, 'tests/reports'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'tests/reports/taptap_ads_test.json'), JSON.stringify({ summary: { pass: results.length - failed.length, fail: failed.length }, results }, null, 2));
process.exit(failed.length ? 1 : 0);
