import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { chromium } from 'playwright-core';
import { startStaticServer } from '../../../tests/scripts/lib/static-server.mjs';
const ROOT = 'dist/refactor-v2-candidate-r20';
const EXE = (process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe');
const results = {};
// static zip checks
for (const z of ['xhs.zip','taptap.zip','taptap-upload.zip','douyin.zip']) {
  const p = `${ROOT}/${z}`;
  const n = execSync(`python -c "import zipfile;print(len(zipfile.ZipFile(r'${p}').namelist()))"`).toString().trim();
  results[z] = { size: fs.statSync(p).size, files: +n };
}
// XHS static
{
  const dir = `${ROOT}/xhs`;
  const js = fs.readFileSync(`${dir}/assets/v2.js`, 'utf8');
  const css = fs.readFileSync(`${dir}/assets/v2.css`, 'utf8');
  const html = fs.readFileSync(`${dir}/index.html`, 'utf8');
  results.xhsStatic = {
    rootIndex: fs.existsSync(`${dir}/index.html`),
    hasImport: /(^|[^\w$.])import\s*\(/.test(js) || /\bexport\s/.test(js),
    hasFetch: /(^|[^\w$.])fetch\s*\(/.test(js),
    insetShorthand: /(?:^|[;{])\s*inset\s*:/.test(css),
    clarityLinked: html.includes('clarity.css') && fs.existsSync(`${dir}/assets/ui/clarity.css`),
    rosterExtra: fs.existsSync(`${dir}/assets/ui/roster-extra.png`),
    fallbackPng: fs.readdirSync(`${dir}/assets/fallback`).filter(f => f.endsWith('.png')).length,
    embeddedN01: js.includes('苍狼原'),
  };
}
// runtime smoke XHS (no fetch, sprite forced)
for (const target of ['xhs','taptap','douyin']) {
  const srv = await startStaticServer(`${ROOT}/${target}`, { port: 5234 });
  const browser = await chromium.launch({ executablePath: EXE, args: ['--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const errs = [], reqs = [];
  page.on('pageerror', e => errs.push(String(e.message || e).slice(0, 120)));
  page.on('request', r => { if (!r.url().startsWith(srv.url) && !/^(data:|blob:|about:)/.test(r.url())) reqs.push(r.url()); });
  await page.goto(srv.url, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__gameTest?.app?.levelList?.length, null, { timeout: 20000 }).catch(() => {});
  const r = await page.evaluate(async () => {
    const T = window.__gameTest; if (!T) return { booted: false };
    await T.startBattle(1, { fresh: true }); T.closeCoach();
    T.gold(500); const b = T.app.battle;
    const built = b.build('P02', 'v2_crossbow'); T.early(); T.advance(2);
    await new Promise(r => setTimeout(r, 300));
    return { booted: true, sprites: T.app.useSprites, built: built && built.ok, wave: T.state().wave, levels: T.app.levelList.length, overlay: !!document.querySelector('#unit-fx'), clarity: [...document.styleSheets].some(s => (s.href || '').includes('clarity.css')) };
  });
  results[`runtime_${target}`] = { ...r, pageerrors: errs.length, externalReqs: reqs.length };
  await browser.close(); await srv.close();
}
fs.writeFileSync('tests/refactor_v2/r20_platform_audit.json', JSON.stringify(results, null, 2));
console.log(JSON.stringify(results, null, 1));
