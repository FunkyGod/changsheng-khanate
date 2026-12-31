// 采集真实实机截图（780×1688）与实机录屏（780×1688，H.264）
// 运行：node publish/tools/capture_media.mjs
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const { chromium } = require(path.join(ROOT, 'game', 'node_modules', 'playwright-core'));
const WEB = path.join(ROOT, 'dist', 'web');
const OUT = path.join(ROOT, 'publish', 'materials');
const SHOTS = path.join(OUT, 'shots');
fs.mkdirSync(SHOTS, { recursive: true });

const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const FFMPEG = process.env.FFMPEG_PATH || 'ffmpeg';

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.glb': 'model/gltf-binary' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent((req.url || '/').split('?')[0]);
  if (p === '/') p = '/index.html';
  const file = path.join(WEB, p);
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
const base = `http://127.0.0.1:${port}`;

const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
const errors = [];
async function newPage() {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  return { ctx, page };
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- 1) 静态实机截图 ----------
{
  const { ctx, page } = await newPage();
  await page.goto(base + '/?reset=1', { waitUntil: 'load' });
  await wait(1200);
  await page.evaluate(() => {
    const s = window.__gameTest.state;
    for (let i = 1; i <= 6; i++) s.territory['N' + i] = { stars: i === 6 ? 2 : 3, firstClearAt: Date.now() - (7 - i) * 3600e3 };
    s.currencies = { cattle: 5240, silk: 1280, silver: 3620, enhStone: 86 };
    const ids = Object.keys(s.heroes);
    const lv = [45, 40, 36, 32, 28, 24];
    const stars = [4, 4, 3, 3, 3, 2];
    ids.slice(0, 6).forEach((id, i) => { s.heroes[id] = { owned: true, level: lv[i], stars: stars[i], shards: 30 }; });
    s.formation = ids.slice(0, 3);
    s.tutorial.seen = { map: 1, battle: 1, build: 1, coach_hero: 1, hero_garrison: 1 };
  });
  await page.locator('[data-action="nav-map"]').first().click();
  await wait(900);
  await page.screenshot({ path: path.join(SHOTS, 'shot-02-map.png') });
  await page.locator('[data-action="nav-home"]').first().click();
  await wait(700);
  await page.screenshot({ path: path.join(SHOTS, 'shot-01-home.png') });
  await page.locator('[data-action="open-heroes"]').first().click();
  await wait(600);
  await page.screenshot({ path: path.join(SHOTS, 'shot-06-heroes.png') });
  await page.locator('.modal-close').first().click();
  await wait(300);
  await page.locator('[data-action="open-recruit"]').first().click();
  await wait(500);
  await page.screenshot({ path: path.join(SHOTS, 'shot-05-recruit.png') });
  await ctx.close();
}

// 辅助：在战斗中用 API 布置一支成型阵容
async function seedBattleTowers(page, level = 5, maxTowers = 8) {
  await page.evaluate(({ level, maxTowers }) => {
    const T = window.__gameTest, e = T.app.engine;
    e.meta.factionUnlocked = { yuan: true, chagatai: true, ilkhan: true, goldenhorde: true, special: true };
    e.meta.chagataiUnlocked = true;
    e.commandCap = 16;
    const slots = e.slots.filter((s) => ['T', 'H', 'M', 'B'].includes(s.type));
    const defs = ['kesig_archer', 'siege_trebuchet', 'chagatai_rider', 'ordu_pavilion', 'chagatai_antibeast', 'ilkhan_alchemy', 'kesig_archer', 'siege_trebuchet'];
    const used = [];
    for (let i = 0; i < slots.length && used.length < maxTowers; i++) {
      const s = slots[i];
      const def = defs[used.length % defs.length];
      const lv = used.length < 2 ? Math.min(6, level + 1) : level;
      const r = T.placeTower(def, s.x, s.y, lv, used.length % 2 ? 'B' : 'A');
      if (r && r.uid) used.push(s);
    }
    if (T.app && T.app.selectedTowerUid) T.app.selectedTowerUid = null;
  }, { level, maxTowers });
}

{
  const { ctx, page } = await newPage();
  await page.goto(base + '/?node=10&mode=main&speed=1&gold=99999&wave=10&autostart=0', { waitUntil: 'load' });
  await wait(2000);
  const ok = page.locator('[data-action="coach-ok"]');
  if (await ok.count()) await ok.first().click();
  await wait(300);
  await seedBattleTowers(page, 4, 6);
  await wait(600);
  await page.locator('[data-action="b-start-wave"]').first().click();
  await wait(1500);
  // 若有教练提示则点掉，再等待到交火高潮
  if (await ok.count()) { try { await ok.first().click({ timeout: 500 }); } catch (e) {} }
  await wait(700);
  const st = await page.evaluate(() => ({ wave: window.__gameTest.battle.wave, enemies: window.__gameTest.battle.enemiesList ? window.__gameTest.battle.enemiesList.length : window.__gameTest.battle.enemies, towers: window.__gameTest.battle.towers.length }));
  console.log('battle shot state', JSON.stringify(st));
  await page.screenshot({ path: path.join(SHOTS, 'shot-03-battle.png') });
  await ctx.close();
}

{
  const { ctx, page } = await newPage();
  await page.goto(base + '/?node=4&mode=main&speed=1&gold=99999&wave=12&autostart=0', { waitUntil: 'load' });
  await wait(2000);
  const ok = page.locator('[data-action="coach-ok"]');
  if (await ok.count()) await ok.first().click();
  await wait(200);
  await seedBattleTowers(page);
  await wait(500);
  await page.locator('[data-action="b-start-wave"]').first().click();
  let bossSeen = false;
  for (let i = 0; i < 30; i++) {
    await wait(400);
    bossSeen = await page.evaluate(() => {
      const e = window.__gameTest.app.engine;
      return (e.enemies || []).some((en) => en.alive && (en.isBoss || en.bossId || (en.def && en.def.isBoss)));
    });
    if (bossSeen) break;
  }
  console.log('boss seen', bossSeen);
  if (await ok.count()) { try { await ok.first().click({ timeout: 500 }); } catch (e) {} }
  await wait(900);
  if (await ok.count()) { try { await ok.first().click({ timeout: 500 }); } catch (e) {} }
  await wait(300);
  await page.screenshot({ path: path.join(SHOTS, 'shot-04-boss.png') });
  await ctx.close();
}

// ---------- 2) 实机录屏：部署 → 升级 → 开波 → 释放大招 → Boss 战 ----------
{
  const { ctx, page } = await newPage();
  const cdp = await ctx.newCDPSession(page);
  const frames = [];
  let recording = false;
  const t0Ref = { t: 0 };
  cdp.on('Page.screencastFrame', async (ev) => {
    if (recording) {
      const ts = Date.now() - t0Ref.t;
      if (!frames.length || ts - frames[frames.length - 1].ts >= 29) frames.push({ ts, data: ev.data });
    }
    try { await cdp.send('Page.screencastFrameAck', { sessionId: ev.sessionId }); } catch (e) {}
  });
  await page.goto(base + '/?node=4&mode=main&speed=1&gold=99999&wave=12&autostart=0', { waitUntil: 'load' });
  await wait(1800);
  const ok = page.locator('[data-action="coach-ok"]');
  if (await ok.count()) await ok.first().click();
  await wait(400);
  t0Ref.t = Date.now();
  recording = true;
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 90, everyNthFrame: 1, maxWidth: 780, maxHeight: 1688 });
  const canvasRect = await page.evaluate(() => { const r = document.querySelector('#fx-canvas').getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  const tapSlot = async (pred) => {
    const pt = await page.evaluate((src) => {
      const fn = new Function('s', 'return ' + src + ';');
      const r = window.__game.renderer, rect = document.querySelector('#fx-canvas').getBoundingClientRect();
      const slot = window.__game.engine.slots.find((s) => fn(s) && !window.__game.engine.towers.some((t) => t.x === s.x && t.y === s.y && !t.dead));
      if (!slot) return null;
      const scr = r.project(slot.x + 0.5, 0, slot.y + 0.5);
      return { x: rect.x + scr.x, y: rect.y + scr.y };
    }, pred);
    if (!pt) return false;
    await page.touchscreen.tap(pt.x, pt.y);
    return true;
  };
  const buildTower = async (def, pred) => {
    await page.locator(`.build-card[data-def="${def}"]`).first().click();
    await wait(420);
    await tapSlot(pred);
    await wait(950);
  };
  await buildTower('kesig_archer', "s.type==='T' || s.type==='H'");
  await buildTower('siege_trebuchet', "s.type==='T' || s.type==='H'");
  // 升级第一座塔
  const t = await page.evaluate(() => { const e = window.__game.engine; const t = e.towers.find((x) => !x.dead); const r = window.__game.renderer, rect = document.querySelector('#fx-canvas').getBoundingClientRect(); const p = r.project(t.x + 0.5, 0, t.y + 0.5); return { x: rect.x + p.x, y: rect.y + p.y }; });
  await page.touchscreen.tap(t.x, t.y); await wait(500);
  const up = page.locator('[data-action="t-upgrade"]');
  if (await up.count()) { await up.first().click(); await wait(800); }
  const closePanel = page.locator('[data-action="tp-close"], .tower-panel .modal-close');
  // 点击空白关闭面板
  await page.touchscreen.tap(canvasRect.x + canvasRect.w - 20, canvasRect.y + 20); await wait(300);
  await page.evaluate(() => { const T = window.__gameTest, e = T.app.engine; const s = e.slots.find((s) => s.type === 'B' && !e.towers.some((t) => t.x === s.x && t.y === s.y && !t.dead)); if (s) T.placeTower('ordu_pavilion', s.x, s.y, 2, null); });
  await wait(600);
  // 开战
  await page.locator('[data-action="b-start-wave"]').first().click();
  await wait(3000);
  // 点英雄头像放大招
  const hc = page.locator('[data-action="hero-card"]');
  if (await hc.count()) { await hc.first().click(); await wait(2200); }
  // 2 倍速继续观看交火
  const sp = page.locator('[data-action="b-speed"]'); if (await sp.count()) await sp.first().click();
  await wait(4200);
  await wait(500);
  if (await ok.count()) { try { await ok.first().click({ timeout: 500 }); } catch (e) {} }
  await wait(1200);
  if (await hc.count()) { await hc.first().click(); await wait(1200); }
  await wait(4500);
  await wait(1200);
  recording = false;
  const total = Date.now() - t0Ref.t;
  try { await cdp.send('Page.stopScreencast'); } catch (e) {}
  const st = await page.evaluate(() => ({ wave: window.__gameTest.battle.wave, enemies: window.__gameTest.battle.enemiesList ? window.__gameTest.battle.enemiesList.length : 0, towers: window.__gameTest.battle.towers.length, tentHp: window.__gameTest.battle.tentHp, phase: window.__gameTest.battle.phase }));
  console.log('video end state', JSON.stringify(st), 'captured frames', frames.length, 'dur', (total / 1000).toFixed(2));
  const framesDir = path.join(ROOT, 'publish', 'tmp', 'video-frames');
  fs.rmSync(framesDir, { recursive: true, force: true });
  fs.mkdirSync(framesDir, { recursive: true });
  const outFps = 30, count = Math.floor((total / 1000) * outFps);
  let fi = 0, written = 0;
  for (let i = 0; i < count && frames.length; i++) {
    const tt = i * (1000 / outFps);
    while (fi + 1 < frames.length && frames[fi + 1].ts <= tt) fi++;
    fs.writeFileSync(path.join(framesDir, `f_${String(written).padStart(4, '0')}.jpg`), Buffer.from(frames[fi].data, 'base64'));
    written++;
  }
  const mp4 = path.join(OUT, 'gameplay-demo.mp4');
  execFileSync(FFMPEG, ['-y', '-framerate', String(outFps), '-i', path.join(framesDir, 'f_%04d.jpg'), '-vf', 'scale=780:1688:flags=lanczos,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '21', '-movflags', '+faststart', '-r', String(outFps), '-an', mp4], { stdio: 'ignore' });
  const stat = fs.statSync(mp4);
  fs.writeFileSync(path.join(OUT, 'gameplay-demo.json'), JSON.stringify({ recordedAt: new Date().toISOString(), durationSec: +(total / 1000).toFixed(2), fps: outFps, frames: written, bytes: stat.size, endState: st, errors }, null, 2));
  console.log('video', mp4, (stat.size / 1048576).toFixed(2), 'MB');
  await ctx.close();
}
console.log('errors:', JSON.stringify(errors));
await browser.close();
server.close();
