// R18 TapTap H5 激励视频本地模拟验证（v1 tests/platform/test_taptap_ads.mjs 的 v2 对应）
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
const OUT = process.env.ADS_REPORT || 'tests/refactor_v2/r18_audit_taptap_ads.json';
const browser = await chromium.launch({ executablePath: (process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'), args: ['--enable-unsafe-swiftshader'] });
const results = [];
const check = (name, ok, detail) => { results.push({ name, ok: !!ok, detail: detail || '' }); console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' :: ' + detail : '')); };

async function runCase(name, initFn, testFn) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(String(e.message || e)));
  if (initFn) await page.addInitScript(initFn);
  await page.goto('http://localhost:5212/', { waitUntil: 'load' });
  await page.waitForTimeout(600);
  try { await testFn(page); } catch (e) { check(name + ': 流程执行', false, String(e && e.stack || e).slice(0, 300)); }
  check(name + ': 无 pageerror', errs.length === 0, JSON.stringify(errs));
  await ctx.close();
}
const openRealm = async (page) => { await page.evaluate(() => { localStorage.removeItem('cskz_refactor_v2'); window.__gameTest.openRealm(); }); await page.waitForTimeout(250); };
const state = (page) => page.evaluate(() => {
  const s = JSON.parse(localStorage.getItem('cskz_refactor_v2') || 'null');
  const p = s && s.progression || {};
  return { gold: p.gold || 0, horseshoes: p.horseshoes || 0, ad: p.adReward || null, adState: window.__gameTest.adState(), modalOpen: !!document.querySelector('#modal-root .modal-card') };
});

// 1) 无 SDK（本地模拟）：入口可见、点击 1.2s 后发奖
await runCase('web-no-sdk', null, async (page) => {
  await openRealm(page);
  const btn = await page.locator('#realm-ad');
  check('web-no-sdk: 免费补给入口可见', await btn.count() === 1);
  await btn.click();
  await page.waitForTimeout(1500);
  const st = await state(page);
  check('web-no-sdk: 本地模拟完成后发奖 (+30金 +1银)', st.gold === 30 && st.horseshoes === 1 && st.ad && st.ad.lastDay > 0, JSON.stringify(st));
});

// 2) TapTap 容器：完整观看（isEnded===true）才发奖
await runCase('taptap-ended', () => {
  window.__adCalls = [];
  window.tap = { createRewardedVideoAd(cfg) {
    window.__adCalls.push(cfg);
    const ad = { _cbs: [], onClose(cb) { ad._cbs.push(cb); }, onError(cb) { window.__adErr = cb; }, load() { return Promise.resolve(); }, show() { return Promise.resolve().then(() => { setTimeout(() => ad._cbs.forEach(cb => cb({ isEnded: true })), 60); }); } };
    window.__ad = ad; return ad;
  } };
}, async (page) => {
  await openRealm(page);
  await page.locator('#realm-ad').click();
  await page.waitForTimeout(400);
  const st = await state(page);
  const calls = await page.evaluate(() => window.__adCalls);
  check('taptap-ended: 调用宿主 createRewardedVideoAd（竖屏广告位）', calls.length === 1 && calls[0].orientation === 'portrait' && typeof calls[0].adUnitId === 'string', JSON.stringify(calls));
  check('taptap-ended: isEnded===true 发奖', st.gold === 30 && st.horseshoes === 1 && st.ad && st.ad.lastDay > 0, JSON.stringify({ gold: st.gold, horseshoes: st.horseshoes }));
  // 当日已领：再次点击不再弹广告
  await page.locator('#realm-ad').click();
  await page.waitForTimeout(200);
  const calls2 = await page.evaluate(() => window.__adCalls.length);
  check('taptap-ended: 当日已领后不再弹出广告', calls2 === 1, 'calls=' + calls2);
});

// 3) 中途取消（isEnded===false）：不发奖、不关原弹窗、可继续游玩
await runCase('taptap-cancel', () => {
  window.__adCalls = 0;
  window.tap = { createRewardedVideoAd() {
    window.__adCalls++;
    const ad = { _cbs: [], onClose(cb) { ad._cbs.push(cb); }, onError(cb) { window.__adErr = cb; }, load() { return Promise.resolve(); }, show() { return Promise.resolve().then(() => { setTimeout(() => ad._cbs.forEach(cb => cb({ isEnded: false })), 60); }); } };
    return ad;
  } };
}, async (page) => {
  await openRealm(page);
  await page.locator('#realm-ad').click();
  await page.waitForTimeout(400);
  const st = await state(page);
  check('taptap-cancel: 不发奖', st.gold === 0 && st.horseshoes === 0 && !st.ad, JSON.stringify({ gold: st.gold, hs: st.horseshoes }));
  check('taptap-cancel: 原弹窗（经营面板）仍打开', st.modalOpen === true, 'modalOpen=' + st.modalOpen);
  // 不看广告也能正常游玩：关闭弹窗并进战斗
  const play = await page.evaluate(async () => { const T = window.__gameTest; document.querySelector('.modal-close').click(); await T.startBattle(1); T.closeCoach(); T.advance(2); return { wave: T.state().wave, phase: T.state().phase }; });
  check('taptap-cancel: 不观看仍可正常游玩', play.wave >= 1, JSON.stringify(play));
});

// 4) 加载/展示失败：不发奖、给出提示、游戏可继续
await runCase('taptap-error', () => {
  window.tap = { createRewardedVideoAd() {
    return { _cbs: [], onClose(cb) { this._cbs.push(cb); }, onError(cb) { window.__adErr = cb; }, load() { return Promise.reject({ errCode: 1004, errMsg: 'no fill' }); }, show() { return Promise.reject({ errCode: 1004, errMsg: 'no fill' }); } };
  } };
}, async (page) => {
  await openRealm(page);
  await page.locator('#realm-ad').click();
  await page.waitForTimeout(500);
  const st = await state(page);
  const toast = await page.evaluate(() => document.body.textContent.includes('激励视频') || document.body.textContent.includes('no fill') || document.body.textContent.includes('正常游玩'));
  check('taptap-error: 失败不发奖', st.gold === 0 && st.horseshoes === 0 && !st.ad, JSON.stringify({ gold: st.gold }));
  check('taptap-error: 给出提示且弹窗仍在', st.modalOpen === true && toast, 'toast=' + toast);
  const play = await page.evaluate(async () => { const T = window.__gameTest; document.querySelector('.modal-close').click(); await T.startBattle(1); T.closeCoach(); T.advance(2); return { wave: T.state().wave }; });
  check('taptap-error: 失败后仍可继续游玩', play.wave >= 1, JSON.stringify(play));
});

// 5) TapTap Play 社区版（__TAP_PLAY__）：不调用广告，走免费本地模拟
await runCase('taptap-play', () => {
  window.__TAP_PLAY__ = true; window.__adCalls = 0;
  window.tap = { createRewardedVideoAd() { window.__adCalls++; return { onClose() {}, onError() {}, load() { return Promise.resolve(); }, show() { return Promise.resolve(); } }; } };
}, async (page) => {
  await openRealm(page);
  await page.locator('#realm-ad').click();
  await page.waitForTimeout(1500);
  const st = await state(page);
  const calls = await page.evaluate(() => window.__adCalls);
  check('taptap-play: 不调用广告（免费无广告）', calls === 0, 'calls=' + calls);
  check('taptap-play: 免费补给本地模拟发奖', st.gold === 30, JSON.stringify({ gold: st.gold }));
});

await browser.close();
const pass = results.filter(r => r.ok).length, fail = results.filter(r => !r.ok).length;
const out = { suite: 'platform_taptap_ads_v2', finishedAt: new Date().toISOString(), summary: { PASS: pass, FAIL: fail }, results };
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(out, null, 2), 'utf8');
console.log(`\n[SUMMARY] platform_taptap_ads_v2: PASS=${pass} FAIL=${fail}`);
process.exit(fail ? 1 : 0);
