import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const errs = []; page.on('console', m => { if (m.type()==='error') errs.push(m.text()); }); page.on('pageerror', e => errs.push('PAGEERR ' + e.message + '\n' + (e.stack||'').split('\n').slice(0,5).join('\n')));
await page.goto('http://localhost:5177/?reset=1', { waitUntil: 'load' }); await page.waitForTimeout(500);
const out = {};
// lowFx N4 with sandstorm & many enemies
await page.evaluate(() => {
  const T = window.__gameTest; const s = T.state; s.settings.lowFx = true; s.territory.N1={stars:3}; s.territory.N2={stars:3}; s.territory.N3={stars:3};
  T.startBattle(4, { speed: 3, wave: 11, gold: 99999, autostart: true });
  const e = T.app.engine; e.meta.factionUnlocked = { yuan:true, chagatai:true, ilkhan:true, goldenhorde:true, special:true }; e.meta.chagataiUnlocked=true; e.commandCap=14;
  const slots = e.slots.filter(x=>x.type==='T'||x.type==='H'||x.type==='M');
  const defs=['kesig_archer','siege_trebuchet','chagatai_rider','ilkhan_alchemy','ilkhan_abbasid'];
  e.gold=99999; slots.slice(0,8).forEach((sl,i)=>{ e._forceBuild(defs[i%defs.length], sl.x, sl.y, 6, i%2?'B':'A', true); });
  const bs=e.slots.find(x=>x.type==='B'); if(bs) e._forceBuild('beacon_tower', bs.x, bs.y, 2, null, true);
  T.startWave(true);
});
await page.waitForTimeout(2600);
out.lowFx = await page.evaluate(() => { const r=window.__game.renderer; return { lowFx: r.lowFx, particles: r.particles.length, effects: r.effects.length, maxParticles: 70 }; });
// N20 boss wave full render + ult + phase
await page.evaluate(() => {
  const T = window.__gameTest; T.state.settings.lowFx = false; for(let i=1;i<=20;i++) T.state.territory['N'+i]={stars:3};
  T.startBattle(20, { speed: 2, wave: 18, gold: 99999, autostart: true });
  const e = T.app.engine; e.meta.factionUnlocked = { yuan:true, chagatai:true, ilkhan:true, goldenhorde:true, special:true }; e.meta.chagataiUnlocked=true; e.meta.ilkhanUnlocked=true; e.meta.goldenhordeUnlocked=true; e.meta.rumUnlocked=true; e.commandCap=20;
  e.gold=99999; e.slots.filter(x=>x.type!=='B').slice(0,11).forEach((sl,i)=>{ e._forceBuild(['kesig_archer','siege_trebuchet','chagatai_rider','ilkhan_alchemy','chagatai_antibeast','goldenhorde_barracks'][i%6], sl.x, sl.y, 6, i%2?'B':'A', true); });
  e.heroes.forEach(h=>{ h.cd=0; });
  T.startWave(true);
});
await page.waitForTimeout(4200);
out.n20 = await page.evaluate(() => { const r=window.__game.renderer, e=window.__game.engine; const bosses=e.enemies.filter(x=>x.alive&&x.isBoss); return { bosses: bosses.map(b=>({def:b.defId, phase:b.phase, hp:Math.round(b.hp)})), effects:r.effects.length, particles:r.particles.length, ghosts:r.ghosts.length, banner: r.banner && r.banner.text, glbBoss: Array.from(r.enemyViews.values()).filter(v=>v.userData.glb).length, bossView: bosses.length ? (()=>{const v=r.enemyViews.get(bosses[0].uid); return v ? {glb:!!v.userData.glb, glbPhase:v.userData.glbPhase} : null})() : null }; });
await page.waitForTimeout(2500);
out.n20b = await page.evaluate(() => { const r=window.__game.renderer, e=window.__game.engine; const bosses=e.enemies.filter(x=>x.alive&&x.isBoss); return { finished:e.finished, hp:e.tentHp, effects:r.effects.length, particles:r.particles.length, ghosts:r.ghosts.length, bossViews: Array.from(r.enemyViews.values()).length, errs:0 }; });
out.errs = errs.slice(0,8);
console.log(JSON.stringify(out, null, 1));
await browser.close();
