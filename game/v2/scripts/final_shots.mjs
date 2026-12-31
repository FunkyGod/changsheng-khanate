import { chromium } from 'playwright-core';
import fs from 'node:fs';
const OUT = 'tests/refactor_v2/dev_shots';
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: (process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'), args: ['--enable-unsafe-swiftshader'] });
// 360 视口
for (const [w, h, tag] of [[360, 640, '360'], [390, 844, '390']]) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  const errs = [];
  page.on('pageerror', e => errs.push(e.message.slice(0, 100)));
  await page.goto('http://localhost:5199/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  await page.evaluate(() => { localStorage.removeItem('cskz_refactor_v2'); window.__gameTest.startBattle(); window.__gameTest.closeCoach(); });
  await page.waitForTimeout(2200);
  await page.screenshot({ path: `${OUT}/v2_empty_${tag}.png` });
  await page.evaluate(() => {
    const T = window.__gameTest;
    T.build('P01','v2_crossbow'); T.build('P03','v2_crossbow'); T.build('P02','v2_sapper');
    T.early();
  });
  await page.waitForTimeout(5200);
  await page.screenshot({ path: `${OUT}/v2_combat_${tag}.png` });
  console.log(tag, 'errs', errs);
  await page.close();
}
await browser.close();
