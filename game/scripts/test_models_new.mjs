import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const errs = []; page.on('console', m => { if(m.type()==='error') errs.push(m.text()); }); page.on('pageerror', e => errs.push('PAGEERR ' + e.message + '\n' + (e.stack||'').split('\n').slice(0,5).join('\n')));
await page.goto('http://localhost:5177/?reset=1', { waitUntil: 'load' }); await page.waitForTimeout(500);
await page.evaluate(() => {
  const T = window.__gameTest; const s = T.state; for(let i=1;i<=20;i++) s.territory['N'+i]={stars:3};
  ['hero_genghis','hero_subutai','hero_hulagu'].forEach(id=>{ s.heroes[id].owned=true; s.heroes[id].level=30; });
  s.formation=['hero_genghis','hero_subutai','hero_hulagu'];
  T.startBattle(10, { speed: 1, gold: 99999, wave: 14 });
  const e = T.app.engine; e.meta.factionUnlocked={yuan:true,chagatai:true,ilkhan:true,goldenhorde:true,special:true}; e.meta.chagataiUnlocked=true; e.meta.ilkhanUnlocked=true; e.meta.goldenhordeUnlocked=true; e.commandCap=20;
  const slots=e.slots.filter(x=>x.type==='T'||x.type==='H');
  e._forceBuild('chagatai_rider', slots[0].x, slots[0].y, 3, null, true);
  e._forceBuild('chagatai_rider', slots[1].x, slots[1].y, 6, 'A', true);
  e._forceBuild('chagatai_rider', slots[2].x, slots[2].y, 6, 'B', true);
  e._forceBuild('kesig_archer', slots[3].x, slots[3].y, 6, 'A', true);
  e._forceBuild('ilkhan_abbasid', slots[4].x, slots[4].y, 4, 'B', true);
  T.startWave(true);
});
await page.waitForTimeout(3200);
const out = await page.evaluate(() => {
  const T=window.__gameTest, e=T.app.engine, r=T.app.renderer;
  const boss = e.enemies.find(x=>x.alive&&x.isBoss);
  const bossV = boss ? r.enemyViews.get(boss.uid) : null;
  const heroInfo = T.app.engine.heroes.map(h => { const v = r.heroViews.get(h.heroId); return { id:h.heroId, tower:h.towerUid, glb: v && !!v.userData.glb, scale: v && v.userData.modelScale ? +v.userData.modelScale.toFixed(3) : null }; });
  const towerInfo = e.towers.map(t => { const v = r.towerViews.get(t.uid); const m = v && v.userData.model; return { def: e.towerDefId(t), glb: !!(v && v.userData.glb), rot: m ? +m.rotation.y.toFixed(2) : null, y: m ? +m.position.y.toFixed(2) : null }; });
  return { glbReady: r.glb.ready, models: r.glb.models.length, heroInfo, towerInfo, boss: boss ? { def: boss.defId, phase: boss.phase, glb: !!(bossV&&bossV.userData.glb), glbPhase: bossV&&bossV.userData.glbPhase, scale: bossV&&bossV.userData.modelScale } : null, calls: (r.renderer.render(r.scene,r.camera), r.renderer.info.render.calls) };
});
// trigger boss shield break to test p2 swap
const p2 = await page.evaluate(async () => {
  const T=window.__gameTest, e=T.app.engine, r=T.app.renderer;
  const boss=e.enemies.find(x=>x.alive&&x.isBoss);
  if(!boss) return { err:'no boss' };
  e.applyToShield(boss, boss.shield + 100, {sourceKind:'test'});
  await new Promise(res=>setTimeout(res, 900));
  const v=r.enemyViews.get(boss.uid);
  return { phase: boss.phase, glb: !!(v&&v.userData.glb), glbPhase: v&&v.userData.glbPhase, phaseFlash: v&&v.userData.phaseFlash, banner: r.banner && r.banner.text, effects: r.effects.length };
});
console.log(JSON.stringify({ out, p2, errs: errs.slice(0,6) }, null, 1));
await browser.close();
