// R16 layout check: hero-btn in #battle-bottom (not covering stage), tower-panel/coach-bar repositioned, cards fit.
import { chromium } from 'playwright-core';
import { startStaticServer } from './lib/session.mjs';
const RUN = process.argv[2];
const CHROME = (process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe');
const server = await startStaticServer(RUN);
const browser = await chromium.launch({ executablePath: CHROME, args: ['--use-gl=swiftshader'] });
for (const vp of [{ name: '360x640', w: 360, h: 640 }, { name: '390x844', w: 390, h: 844 }]) {
  const ctx = await browser.newContext({ viewport: { width: vp.w, height: vp.h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  await page.addInitScript(() => { localStorage.clear(); const j = { version: 2, createdAt: Date.now(), settings: { sound: true, lowFx: false }, progress: {}, checkpoint: null, coachSeen: {}, progression: { gold: 0, silver: 0, tech: {}, heroes: {}, talents: {}, checkin: { lastDay: 0, streak: 0 }, lastTributeAt: 0 } }; for (let i = 1; i <= 20; i++) j.progress['N' + String(i).padStart(2, '0')] = { stars: 1, bestHp: 10, clears: 1 }; localStorage.setItem('cskz_refactor_v2', JSON.stringify(j)); });
  await page.goto(server.url + '?seed=5', { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__gameTest && window.__gameTest.app);
  await page.waitForTimeout(400);
  await page.tap('#btn-start'); await page.waitForSelector('#screen-select:not(.hidden)'); await page.waitForTimeout(300);
  await page.tap('[data-node="20"]');
  await page.waitForFunction(() => window.__gameTest.app.battle);
  await page.waitForTimeout(600);
  const layout = await page.evaluate(() => {
    const r = s => { const el = document.querySelector(s); if (!el) return null; const b = el.getBoundingClientRect(); return { y: +b.y.toFixed(1), bottom: +b.bottom.toFixed(1), h: +b.height.toFixed(1) }; };
    const stage = r('#stage'), bottom = r('#battle-bottom');
    const heroBar = document.getElementById('hero-bar');
    const heroInBottom = heroBar ? bottom && bottom.y <= (heroBar.getBoundingClientRect().y) && heroBar.getBoundingClientRect().bottom <= bottom.bottom + 1 : null;
    const heroBtn = document.querySelector('.hero-btn');
    const heroRect = heroBtn ? (() => { const b = heroBtn.getBoundingClientRect(); return { y: +b.y.toFixed(1), bottom: +b.bottom.toFixed(1) }; })() : null;
    const panel = r('#tower-panel'), coach = r('#coach-bar');
    const coversStageBottom = (el) => el && stage && el.bottom > stage.bottom - 5 && el.y < stage.bottom;
    const cards = [...document.querySelectorAll('.build-card')].map(c => { const b = c.getBoundingClientRect(); return b.bottom <= innerHeight + 0.5; });
    return { stage, bottom, heroInBottom, heroRect, panel, coach, panelCoversStageBottom: coversStageBottom(panel), coachCoversStageBottom: coversStageBottom(coach), cardsFit: cards.every(Boolean), innerH: innerHeight };
  });
  console.log(vp.name, JSON.stringify(layout));
  await ctx.close();
}
await browser.close(); await server.close();
