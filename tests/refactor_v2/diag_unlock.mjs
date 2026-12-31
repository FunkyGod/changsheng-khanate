// Why are level buttons disabled despite seeded progress?
import { chromium } from 'playwright-core';
import { startStaticServer } from './lib/session.mjs';
const RUN = process.argv[2];
const server = await startStaticServer(RUN);
const browser = await chromium.launch({ executablePath: (process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'), args: ['--use-gl=swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
const page = await ctx.newPage();
await page.addInitScript(() => {
  localStorage.clear();
  const j = { version: 2, createdAt: Date.now(), settings: { sound: true, lowFx: false }, progress: {}, checkpoint: null, coachSeen: {} };
  for (let i = 1; i <= 20; i++) j.progress['N' + String(i).padStart(2, '0')] = { stars: 1, bestHp: 10, clears: 1 };
  localStorage.setItem('cskz_refactor_v2', JSON.stringify(j));
});
await page.goto(server.url, { waitUntil: 'networkidle' });
await page.waitForFunction(() => window.__gameTest && window.__gameTest.app);
await page.waitForTimeout(500);
const state = await page.evaluate(() => ({
  ls: localStorage.getItem('cskz_refactor_v2')?.slice(0, 200),
}));
console.log('localStorage after boot:', state.ls);
await page.tap('#btn-start');
await page.waitForSelector('#screen-select:not(.hidden)');
await page.waitForTimeout(400);
const dom = await page.evaluate(() => ({
  n01: document.querySelector('[data-node="1"]')?.disabled,
  n02: document.querySelector('[data-node="2"]')?.disabled,
  n05: document.querySelector('[data-node="5"]')?.disabled,
  n20: document.querySelector('[data-node="20"]')?.disabled,
  lsNow: localStorage.getItem('cskz_refactor_v2')?.slice(0, 200),
}));
console.log('disabled flags:', JSON.stringify(dom));
await browser.close();
await server.close();
