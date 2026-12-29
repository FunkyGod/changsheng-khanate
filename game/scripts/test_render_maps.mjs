import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const errs = []; page.on('console', m => { if (m.type()==='error') errs.push(m.text()); }); page.on('pageerror', e => errs.push('PAGEERR ' + e.message + '\n' + (e.stack||'').split('\n').slice(0,5).join('\n')));
await page.goto('http://localhost:5177/?reset=1', { waitUntil: 'load' }); await page.waitForTimeout(500);
// seed all nodes unlocked & rich meta
await page.evaluate(() => {
  const T = window.__gameTest; const s = T.state;
  for (let i=1;i<=20;i++) s.territory['N'+i] = { stars: 3, firstClearAt: Date.now() };
  s.heroes.hero_genghis.owned=true; s.heroes.hero_subutai.owned=true; s.heroes.hero_hulagu.owned=true; s.heroes.hero_genghis.level=30; s.heroes.hero_subutai.level=30; s.heroes.hero_hulagu.level=30;
  s.heroes.hero_elme = undefined;
  s.formation = ['hero_genghis','hero_subutai','hero_hulagu'];
});
const out = {};
const nodes = [[1,false],[3,false],[8,false],[13,true],[16,false],[18,false],[19,false],[20,false]];
for (const [node, ice] of nodes) {
  await page.evaluate(({node}) => {
    const T = window.__gameTest;
    T.startBattle(node, { speed: 2 });
    const e = T.app.engine; e.autoNext = true; e.gold = 99999; T.app.renderer.lowFx = false;
    e.meta.factionUnlocked = { yuan:true, chagatai:true, ilkhan:true, goldenhorde:true, special:true }; e.meta.chagataiUnlocked=true; e.meta.ilkhanUnlocked=true; e.meta.goldenhordeUnlocked=true; e.meta.rumUnlocked=true; e.commandCap = 20;
    const slots = e.slots.filter(s => s.type !== 'B');
    const defs = ['kesig_archer','siege_trebuchet','chagatai_rider','ilkhan_alchemy','ilkhan_abbasid','chagatai_antibeast','goldenhorde_barracks','goldenhorde_court'];
    slots.slice(0, 10).forEach((sl, i) => { const r = e._forceBuild(defs[i % defs.length], sl.x, sl.y, i < 3 ? 6 : 4, i % 2 ? 'B' : 'A', true); if (r.tower) r.tower.targetSelector = ['First','Cluster','Fastest','Strongest','Shielded'][i % 5]; });
    const bs = e.slots.find(s => s.type === 'B'); if (bs) e._forceBuild('beacon_tower', bs.x, bs.y, 2, null, true);
    e.startWave(true);
  }, {node});
  await page.waitForTimeout(2600);
  // cast ult & collect renderer state
  const info = await page.evaluate(() => {
    const T = window.__gameTest; const r = T.app.renderer; const e = T.app.engine;
    const ults = ['hero_genghis','hero_subutai','hero_hulagu'];
    if (e && e.phase === 'combat') { e.heroes.forEach(h => { if (h.cd <= 0) { e.castUlt(h.heroId); } else h.cd = 0; }); e.heroes.forEach(h => { if (h.cd <= 0) e.castUlt(h.heroId); }); }
    const posFinite = r.scene.children.length >= 0;
    return { screen: T.app.screen, rendererW: r.W, rendererH: r.H, towers: r.towerViews.size, enemies: r.enemyViews.size, effects: r.effects.length, particles: r.particles.length, zone: e.zones.length, glbKeys: Array.from(r.towerViews.values()).filter(v => v.userData.glb).length, canvas: [r.renderer.domElement.width, r.renderer.domElement.height] };
  });
  await page.waitForTimeout(600);
  out['N' + node] = info;
}
// pause freeze test
await page.evaluate(() => { const T=window.__gameTest; T.app.engine.paused = true; });
const before = await page.evaluate(() => ({ anim: window.__game.renderer.animTime, parts: window.__game.renderer.particles.length }));
await page.waitForTimeout(500);
const after = await page.evaluate(() => ({ anim: window.__game.renderer.animTime, parts: window.__game.renderer.particles.length }));
out.pauseFreeze = { before, after };
out.errs = errs.slice(0, 10);
console.log(JSON.stringify(out, null, 1));
await browser.close();
