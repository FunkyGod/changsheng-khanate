import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
const logs = []; page.on('console', m => { if (m.type()==='error') logs.push(m.text()); }); page.on('pageerror', e => logs.push('PAGEERR ' + e.message + '\n' + (e.stack||'').split('\n').slice(0,5).join('\n')));
await page.goto('http://localhost:5177/?reset=1', { waitUntil: 'load' });
await page.waitForTimeout(500);
const out = await page.evaluate(() => {
  const T = window.__gameTest; const res = {};
  const nodes = [4,7,10,16,18,19,20];
  for (const nodeId of nodes) {
    T.startBattle(nodeId, { speed: 1 });
    const e = T.app.engine;
    e.meta.all = null; e.meta.factionUnlocked = { yuan:true, chagatai:true, ilkhan:true, goldenhorde:true, special:true }; e.meta.chagataiUnlocked = true; e.meta.ilkhanUnlocked = true; e.meta.goldenhordeUnlocked = true; e.meta.rumUnlocked = true;
    e.meta.heroState = {};
    ['hero_genghis','hero_subutai','hero_hulagu','hero_guokan'].forEach(id => { e.meta.heroState[id] = { owned: true, level: 60, stars: 5 }; });
    e.buffs.atkMult = 10; e.buffs.allStats = 0.2; e.buffs.hasAutoNext = true;
    e.formation = ['hero_genghis','hero_subutai','hero_hulagu','hero_guokan'];
    e.heroes = e.formation.map(id => ({ heroId: id, level: 60, stars: 5, ultMult: 3.655 * 1.32, towerUid: null, cd: 0, cdMax: 10, auto: true, auraScale: 1.25, star3: true, star5: true }));
    e.commandCap = 20; e.gold = 999999;
    // build maxed towers on all slots
    let idx = 0;
    const defs = ['kesig_archer','siege_trebuchet','chagatai_rider','ilkhan_alchemy','ilkhan_abbasid','chagatai_antibeast','goldenhorde_barracks','goldenhorde_court','ordu_pavilion','ilkhan_alchemy'];
    for (const sl of e.slots) {
      if (sl.type === 'B') { e._forceBuild('beacon_tower', sl.x, sl.y, 2, null, true); continue; }
      const def = defs[idx % defs.length]; idx++;
      let lv = (number) => number;
      const r = e._forceBuild(def, sl.x, sl.y, 3, null, true);
      if (r.tower) { const t = r.tower; e.gold = 999999; e.upgradeTower(t.uid); e.gold=999999; e.upgradeTower(t.uid); e.gold=999999; const br = (def==='goldenhorde_barracks') ? 'B' : 'A'; e.chooseBranch(t.uid, br); e.gold=999999; e.upgradeTower(t.uid); e.gold=999999; e.upgradeTower(t.uid); }
    }
    e.gold = 0;
    T.jumpToWave(e.waveNode.totalWaves);
    e.startWave(true);
    let t = 0; let maxPhase = 1; let sawBoss = false; let bossStart = null; let bossKilledAt = null; let leakedBoss = false;
    const startTime = e.time;
    for (let i = 0; i < 2000 && !e.finished; i++) {
      e.advance(0.25); t += 0.25;
      const bosses = e.enemies.filter(x => x.alive && x.isBoss);
      if (bosses.length) { if (!sawBoss) { sawBoss = true; bossStart = t; } maxPhase = Math.max(maxPhase, ...bosses.map(b => b.phase)); }
      else if (sawBoss && bossKilledAt == null && e.bossKills > 0) { bossKilledAt = t; break; }
    }
    // let clear
    for (let i = 0; i < 200 && !e.finished; i++) e.advance(0.25);
    res['N' + nodeId] = { finished: e.finished, reason: e.result && e.result.reason, stars: e.result && e.result.stars, bossKills: e.bossKills, sawBoss, bossStart: bossStart && +bossStart.toFixed(1), bossKilledAt: bossKilledAt && +bossKilledAt.toFixed(1), ttk: bossStart != null && bossKilledAt != null ? +(bossKilledAt - bossStart).toFixed(1) : null, maxPhase, tentHp: e.tentHp, leaked: e.leaked, totalTime: +t.toFixed(1), kills: e.stats.kills };
    e.events.filter(x=>x.type==='bossPhase'||x.type==='bossSkill'||x.type==='bossRetreat'||x.type==='bossKill').slice(-6).forEach(ev => { (res['N'+nodeId].ev = res['N'+nodeId].ev || []).push((ev.type+':'+(ev.boss||'')+':'+(ev.phase||ev.stage||'')+':'+(ev.name||''))); });
  }
  return res;
});
console.log(JSON.stringify(out, null, 1));
console.log('LOGS:', logs.slice(0,10).join('\n'));
await browser.close();
