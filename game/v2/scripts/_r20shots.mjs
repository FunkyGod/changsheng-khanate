import { chromium } from 'playwright-core';
import path from 'node:path';
import { startStaticServer } from '../../../tests/scripts/lib/static-server.mjs';
const EVID = path.resolve('game/v2/evidence');
const srv = await startStaticServer('dist/refactor-v2-candidate-r20/web', { port: 5235 });
const browser = await chromium.launch({ executablePath: (process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'), args: ['--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
page.on('pageerror', e => console.log('ERR', e.message));
await page.goto(srv.url, { waitUntil: 'networkidle' });
await page.waitForFunction(() => window.__gameTest?.app?.levelList?.length >= 20);
await page.waitForTimeout(500);
await page.screenshot({ path: path.join(EVID, 'r20_home_390.png') });
await page.click('#btn-start'); await page.waitForTimeout(300);
await page.screenshot({ path: path.join(EVID, 'r20_select_390.png') });
for (const [node, name] of [[4, 'r20_combat_n04.png'], [19, 'r20_map_n19.png']]) {
  await page.evaluate(async (node) => {
    localStorage.removeItem('cskz_refactor_v2');
    const T = window.__gameTest; await T.startBattle(node, { fresh: true }); T.closeCoach();
    T.gold(2000); const b = T.app.battle;
    const us = Object.keys(b.units).filter(k => k !== 'v2_drum');
    b.pads.slice(0, 4).forEach((p, i) => b.build(p.id, us[i % us.length]));
    T.early(); T.advance(node === 4 ? 8 : 3.5); T.setPaused(true);
  }, node);
  await page.waitForTimeout(700);
  await page.screenshot({ path: path.join(EVID, name) });
}
await browser.close(); await srv.close();
