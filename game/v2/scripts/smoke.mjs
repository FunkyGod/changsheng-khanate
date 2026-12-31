import { chromium } from 'playwright-core';
import fs from 'node:fs';
const OUT = 'tests/refactor_v2/dev_shots';
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: (process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'), args: ['--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const errors = [];
page.on('pageerror', e => errors.push('PAGEERR ' + e.message));
page.on('console', m => { if (m.type() === 'error') errors.push('CONSOLE ' + m.text().slice(0, 200)); });
await page.goto('http://localhost:5199/?reset=1', { waitUntil: 'networkidle' });
await page.waitForTimeout(1200);
console.log('home screenshot');
await page.screenshot({ path: OUT + '/home_390.png' });
// 选关
await page.click('#btn-start');
await page.waitForTimeout(400);
await page.screenshot({ path: OUT + '/select_390.png' });
// 进战斗
await page.click('[data-action="enter-lv01"]');
await page.waitForTimeout(2500);
await page.screenshot({ path: OUT + '/battle_empty_390.png' });
// 建两座塔
const r1 = await page.evaluate(() => window.__gameTest.build('P01', 'v2_crossbow'));
console.log('build P01', r1 && r1.ok);
const r2 = await page.evaluate(() => window.__gameTest.build('P02', 'v2_crossbow'));
console.log('build P02', r2 && r2.ok);
await page.waitForTimeout(800);
await page.screenshot({ path: OUT + '/battle_deployed_390.png' });
// 快进到战斗（提前开波）
const early = await page.evaluate(() => window.__gameTest.early());
console.log('early', JSON.stringify(early));
await page.evaluate(() => window.__gameTest.advance(12));
await page.waitForTimeout(600);
await page.screenshot({ path: OUT + '/battle_combat_390.png' });
const state = await page.evaluate(() => window.__gameTest.state());
console.log('state', JSON.stringify(state));
console.log('errors', errors.slice(0, 10));
await browser.close();
