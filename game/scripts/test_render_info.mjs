import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const errs = []; page.on('pageerror', e => errs.push(e.message));
await page.goto('http://localhost:5177/?reset=1', { waitUntil: 'load' }); await page.waitForTimeout(400);
await page.evaluate(() => {
  const T = window.__gameTest; const s = T.state; for (let i=1;i<=20;i++) s.territory['N'+i]={stars:3};
  T.startBattle(4, { speed: 1, gold: 99999, wave: 11 }); const e = T.app.engine;
  e.meta.factionUnlocked={yuan:true,chagatai:true,ilkhan:true,goldenhorde:true,special:true}; e.meta.chagataiUnlocked=true; e.commandCap=20; e.gold=99999;
  e.slots.filter(x=>x.type!=='B').slice(0,10).forEach((sl,i)=>{ e._forceBuild(['kesig_archer','siege_trebuchet','chagatai_rider','ilkhan_alchemy','ilkhan_abbasid'][i%5], sl.x, sl.y, 5, 'A', true); });
  const bs=e.slots.find(x=>x.type==='B'); if(bs) e._forceBuild('beacon_tower',bs.x,bs.y,2,null,true);
  T.startWave(true);
});
await page.waitForTimeout(2500);
const info = await page.evaluate(async () => {
  const r = window.__game.renderer; const gl = r.renderer;
  r.renderer.render(r.scene, r.camera);
  const calls = gl.info.render.calls, tris = gl.info.render.triangles;
  // measure rAF frame delta over 500ms
  const t0 = performance.now(); let n = 0;
  await new Promise(res => { function f(){ n++; if (performance.now()-t0 < 500) requestAnimationFrame(f); else res(); } requestAnimationFrame(f); });
  return { calls, tris, fps: Math.round(n / 0.5), towerViews: r.towerViews.size, enemyViews: r.enemyViews.size, W: r.W, H: r.H, dpr: r.dpr, canvas: [gl.domElement.width, gl.domElement.height] };
});
console.log(JSON.stringify({ info, errs }));
await browser.close();
