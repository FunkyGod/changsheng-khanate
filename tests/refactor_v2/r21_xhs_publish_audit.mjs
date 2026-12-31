// R21 XHS 重提前审计：针对 dist/refactor-v2-candidate-r20/xhs.zip 解包目录做首屏/流程/错误/外链检查
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { startStaticServer } from '../scripts/lib/static-server.mjs';

const ROOT = process.env.XHS_VERIFY_DIR || path.join(os.tmpdir(), 'xhs_r20_verify');
const EXE = process.env.CHROME_PATH;
if (!EXE) { console.error('请设置 CHROME_PATH 指向本机 Chrome/Chromium 可执行文件'); process.exit(2); }
const OUT = 'tests/refactor_v2/r21_xhs_publish_audit.json';
const report = { dir: 'zip 解包目录（本地临时目录，未记录绝对路径）', firstScreen: {}, runtime: {}, staticChecks: {} };

// ---- static ----
{
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const js = fs.readFileSync(path.join(ROOT, 'assets/v2.js'), 'utf8');
  const data = fs.readFileSync(path.join(ROOT, 'assets/xhs-data.js'), 'utf8');
  report.staticChecks = {
    rootIndex: true,
    inlineScripts: (html.match(/<script(?![^>]*\bsrc=)[^>]*>/gi) || []).length,
    inlineEventHandlers: (html.match(/\son[a-z]+\s*=/gi) || []).length,
    fetchInBundle: /(^|[^\w$.])fetch\s*\(/.test(js),
    dynamicImportInBundle: /(^|[^\w$.])import\s*\(/.test(js),
    xhsDataLoadedFirst: html.indexOf('xhs-data.js') >= 0 && html.indexOf('xhs-data.js') < html.indexOf('v2.js'),
    embeddedLevelFiles: (data.match(/data\/level_[0-9]+_[^"]+\.json/g) || []).length,
    externalUrlInHtml: (html.match(/https?:\/\//g) || []).length,
  };
}

const srv = await startStaticServer(ROOT, { port: 5237 });
const browser = await chromium.launch({ executablePath: EXE, args: ['--enable-unsafe-swiftshader', '--mute-audio'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'zh-CN' });
const page = await ctx.newPage();
const errs = [], reqs = [], bad = [];
page.on('pageerror', e => errs.push(String(e.message || e).slice(0, 200)));
page.on('request', r => { if (!r.url().startsWith(srv.url) && !/^(data:|blob:|about:)/.test(r.url())) reqs.push(r.url()); });
page.on('response', r => { if (r.status() >= 400) bad.push({ url: r.url(), status: r.status() }); });
await page.goto(srv.url, { waitUntil: 'networkidle' });
await page.waitForFunction(() => window.__gameTest?.app, null, { timeout: 20000 }).catch(() => {});
await page.waitForTimeout(600);

report.firstScreen = await page.evaluate(() => {
  const vis = (sel) => { const e = document.querySelector(sel); if (!e) return false; const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 0 && r.height > 0; };
  const T = window.__gameTest;
  return {
    booted: !!T?.app,
    screen: T?.app?.screen,
    homeVisible: vis('#screen-home'),
    titleVisible: vis('#home-title'),
    startVisible: vis('#btn-start'),
    levelCount: T?.app?.levelList?.length ?? null,
    levelNames: (T?.app?.levelList || []).map(l => l.name),
  };
});

report.runtime = await page.evaluate(async () => {
  const T = window.__gameTest; if (!T) return { ok: false };
  await T.startBattle(1, { fresh: true }); T.closeCoach();
  T.gold(500);
  const built = T.app.battle.build('P02', 'v2_crossbow');
  T.early(); T.advance(2);
  await new Promise(r => setTimeout(r, 500));
  return { ok: true, built: built && built.ok, wave: T.state().wave, towers: T.state().towers?.length ?? null, phase: T.state().phase };
});

await page.screenshot({ path: path.join(os.tmpdir(), 'xhs_r20_battle.png') });
report.pageerrors = errs;
report.externalRequests = reqs;
report.httpErrors = bad;
await browser.close();
await srv.close();
fs.writeFileSync(OUT, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 1));
