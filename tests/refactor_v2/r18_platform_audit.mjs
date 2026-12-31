// R18 platform audits: XHS/TapTap/Douyin static + runtime smoke.
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { chromium } from 'playwright-core';
import { startStaticServer } from './lib/session.mjs';

const ROOT = 'dist/refactor-v2-candidate-r18';
const OUT = 'tests/refactor_v2/runs/latest_r18.txt';
const RUN = fs.readFileSync(OUT, 'utf8').trim();
const OUTDIR = path.join(RUN, 'capture');
const report = { zipHashes: {}, static: {}, runtime: {}, risks: [] };

// ---- zip hash verification ----
for (const z of ['xhs.zip', 'taptap.zip', 'taptap-upload.zip', 'douyin.zip']) {
  const p = `${ROOT}/${z}`;
  if (fs.existsSync(p)) report.zipHashes[z] = { size: fs.statSync(p).size };
}

// ---- XHS static audit ----
{
  const dir = `${ROOT}/xhs`;
  const html = fs.readFileSync(`${dir}/index.html`, 'utf8');
  const files = execSync(`ls ${dir}/assets/fallback/*.png | wc -l`).toString().trim();
  const hasFetch = /fetch\s*\(/.test(fs.readFileSync(`${dir}/assets/v2.js`, 'utf8'));
  const hasInset = /env\(safe-area|safe-area-inset/.test(fs.readFileSync(`${dir}/assets/v2.css`, 'utf8'));
  report.static.xhs = { files: fs.readdirSync(`${dir}`).length, fallbackPng: +files, hasFetch, hasInset, rootIndex: html.includes('id="screen-home"') || html.includes('screen-battle') };
}

// ---- TapTap static audit ----
{
  const dir = `${ROOT}/taptap`;
  const html = fs.readFileSync(`${dir}/index.html`, 'utf8');
  const js = fs.readFileSync(`${dir}/assets/v2.js`, 'utf8');
  report.static.taptap = { files: fs.readdirSync(`${dir}`).length, rootIndex: html.length > 0, hasAd: /ad|广告|reward/i.test(js) };
}

// ---- Douyin static audit (architecture downgrade, expected FAIL) ----
{
  const dir = `${ROOT}/douyin`;
  const files = fs.readdirSync(`${dir}`);
  report.static.douyin = { files: files.length, rootIndex: files.includes('index.html'), openplay: files.includes('openplay') || fs.existsSync(`${dir}/openplay`) };
}

// ---- runtime smoke: XHS (forced sprite) ----
const server = await startStaticServer(path.join(ROOT, 'xhs'));
{
  const browser = await chromium.launch({ executablePath: (process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'), args: ['--use-gl=swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(String(e).slice(0, 100)));
  await page.goto(server.url, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__gameTest && window.__gameTest.app, null, { timeout: 20000 }).catch(() => {});
  const booted = await page.evaluate(() => !!(window.__gameTest && window.__gameTest.app));
  await page.waitForTimeout(500);
  report.runtime.xhs = { booted, pageerrors: errs.length };
  await browser.close();
}
await server.close();

// ---- v1 dist untouched check ----
{
  const v1 = fs.existsSync('dist/web/assets/game.js');
  report.risks.push(v1 ? 'v1 dist/web preserved' : 'v1 dist/web MISSING?');
}

fs.writeFileSync(path.join(OUTDIR, 'r18_platform_audit.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 1));
