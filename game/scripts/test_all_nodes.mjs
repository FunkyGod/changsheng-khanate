import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 400, height: 800 }, deviceScaleFactor: 1 });
const logs = [];
page.on('console', m => { if (m.type() === 'error') logs.push('[' + m.text() + ']'); });
page.on('pageerror', e => logs.push('[pageerror] ' + e.message + '\n' + (e.stack||'').split('\n').slice(0,6).join('\n')));
await page.goto('http://localhost:5177/?reset=1', { waitUntil: 'load' });
await page.waitForTimeout(500);
const nodes = process.argv.slice(2).map(Number);
const res = await page.evaluate((nodes) => {
  const T = window.__gameTest;
  function pTs(pts, s) { let m = 1e9; for (const p of pts) m = Math.min(m, Math.hypot(p.x - s.x - 0.5, p.y - s.y - 0.5)); return m; }
  function pickSlots(e) {
    const pts = [];
    const starts = e.mapId === 'map_kamikaze' ? [1] : e.map.starts.map((_, i) => i);
    for (const si of starts) {
      const r = e.getRoute(si, false, false);
      if (!r) continue;
      for (const q of r.route) pts.push({ x: q[0] + 0.5, y: q[1] + 0.5 });
    }
    if (e.mapId === 'map_kamikaze') {
      const wr = e.getRoute(0, true, false);
      if (wr) for (const q of wr.route) pts.push({ x: q[0] + 0.5, y: q[1] + 0.5, w: 1 });
    }
    return e.slots.filter(s => s.type !== 'B').map(s => {
      let n = 0;
      for (const p of pts) if (Math.hypot(p.x - (s.x + 0.5), p.y - (s.y + 0.5)) <= 3.8) n++;
      return { s, score: n * 0.2 - pTs(pts, s) * 0.5 + (s.type === 'H' ? 0.5 : 0) + (s.type === 'M' ? 0.2 : 0) };
    }).sort((a, b) => b.score - a.score).map(x => x.s);
  }
  function setMetaFor(nodeId) {
    const s = T.state;
    s.territory = {};
    for (let i = 1; i < nodeId; i++) s.territory['N' + i] = { stars: 3, firstClearAt: Date.now(), endlessBest: 0 };
    s.cattleTrainingLv = nodeId >= 18 ? 30 : Math.min(30, Math.floor((nodeId - 1) * 1.5));
    s.tech = nodeId >= 18 ? { tech_y1:5, tech_y2:5, tech_y3:3, tech_c1:5, tech_i1:5, tech_i2:5, tech_g1:5, tech_i3:3 } : { tech_y1: Math.min(5, Math.floor(nodeId / 6)), tech_y2: Math.min(5, Math.floor(nodeId / 6)), tech_y3: Math.min(3, Math.floor(nodeId / 10)), tech_c1: Math.min(5, Math.floor(nodeId / 7)), tech_i1: Math.min(5, Math.floor(nodeId / 6)), tech_i2: Math.min(5, Math.floor(nodeId / 6)), tech_g1: Math.min(5, Math.floor(nodeId / 7)) };
    s.relics = nodeId >= 18 ? { atk: 20, crit: 20, cd: 20 } : { atk: Math.min(20, Math.floor(nodeId / 2)), crit: Math.min(20, Math.floor(nodeId / 3)), cd: Math.min(20, Math.floor(nodeId / 3)) };
    s.prestige.count = nodeId >= 13 ? Math.min(5, Math.floor((nodeId - 8) / 4)) : 0;
    s.currencies.cattle = 999999; s.currencies.silk = 999999; s.currencies.silver = 999999; s.currencies.enhStone = 999999;
    s.formation = ['hero_genghis', 'hero_subutai', 'hero_hulagu', 'hero_guokan'];
    // all heroes owned
    const ids = ['hero_genghis','hero_subutai','hero_hulagu','hero_kublai','hero_batu','hero_chagatai','hero_tolui','hero_guokan','hero_jebe','hero_jelme','hero_muqali','hero_uriyangkhadai','hero_rum_sultan'];
    ids.forEach(id => { s.heroes[id] = { owned: true, level: Math.min(60, 5 + nodeId * 2), stars: Math.min(5, 1 + Math.floor(nodeId / 5)), shards: 0 }; });
    s.talents = nodeId >= 18 ? { tal_base_power: 15, tal_command_cap: 4, tal_hero_cd: 5 } : { tal_base_power: Math.min(15, Math.floor(nodeId / 2)), tal_command_cap: Math.min(4, Math.floor(nodeId / 5)), tal_hero_cd: Math.min(5, Math.floor(nodeId / 5)) };
  }
  function runNode(nodeId, maxTime = 700) {
    setMetaFor(nodeId);
    T.startBattle(nodeId, { speed: 1 });
    const e = T.app.engine;
    e.autoNext = true;
    const slots = pickSlots(e);
    const avail = e.unlockedBaseTowers();
    // strategy: mix per node, but ensure anti-boss tools; prioritize branch A/B
    let buildList = [];
    if (avail.includes('kesig_archer')) buildList.push(['kesig_archer', 'A'], ['kesig_archer', 'B']);
    if (avail.includes('siege_trebuchet')) buildList.push(['siege_trebuchet', 'A'], ['siege_trebuchet', 'B']);
    if (avail.includes('chagatai_rider')) buildList.push(['chagatai_rider', 'A'], ['chagatai_rider', 'B']);
    if (avail.includes('ordu_pavilion')) buildList.push(['ordu_pavilion', 'A']);
    if (avail.includes('ilkhan_alchemy')) buildList.push(['ilkhan_alchemy', 'A'], ['ilkhan_alchemy', 'B']);
    if (avail.includes('ilkhan_abbasid')) buildList.push(['ilkhan_abbasid', 'A'], ['ilkhan_abbasid', 'B']);
    if (avail.includes('chagatai_antibeast')) buildList.push(['chagatai_antibeast', 'A'], ['chagatai_antibeast', 'B']);
    if (avail.includes('goldenhorde_barracks')) buildList.push(['goldenhorde_barracks', 'B'], ['goldenhorde_barracks', 'A']);
    if (avail.includes('goldenhorde_court')) buildList.push(['goldenhorde_court', 'B'], ['goldenhorde_court', 'A']);
    let bi = 0, t = 0, guard = 0;
    let bySlot = new Map();
    while (!e.finished && t < maxTime) {
      e.advance(0.25); t += 0.25;
      // build / upgrade (few iterations)
      for (let k = 0; k < 4; k++) {
        let did = false;
        const ts = e.towers.filter(x => !x.dead);
        const maxTowers = Math.min(e.commandCap, 10);
        if (ts.length < maxTowers && e.gold >= 135) {
          // beacon on B if any
          const bSlot = slots.find(s => s.type === 'B' && !e.towers.some(x => !x.dead && x.x === s.x && x.y === s.y));
          if (bSlot && e.gold >= e.buildCost('beacon_tower')) { const r = e.buildTower('beacon_tower', bSlot.x, bSlot.y); if (r.tower) { did = true; } }
        }
        if (!did && ts.length < maxTowers) {
          const free = slots.filter(s => !e.towers.some(x => !x.dead && x.x === s.x && x.y === s.y));
          // choose type from buildList rotating; check cost
          for (let tries = 0; tries < buildList.length && !did; tries++) {
            const [pick, prefBr] = buildList[bi % buildList.length];
            const cost = e.buildCost(pick);
            if (e.gold < cost) { bi++; continue; }
            for (const s of free) {
              if (!e.canBuildOnSlot(s, pick)) continue;
              const r = e.buildTower(pick, s.x, s.y);
              if (r.tower) { r.tower._prefBr = prefBr; bySlot.set(s.x + ',' + s.y, prefBr); did = true; bi++; break; }
            }
            if (!did) bi++;
          }
        }
        if (did) continue;
        if (!ts.length) break;
        // upgrade: prioritize lower level
        ts.sort((a, b) => a.level - b.level || b.x - a.x);
        for (const tw of ts) {
          if (tw.level < 3) { const r = e.upgradeTower(tw.uid); if (r.ok) { did = true; break; } }
          else if (tw.level === 3) {
            let br = bySlot.get(tw.x + ',' + tw.y) || 'A';
            const r = e.chooseBranch(tw.uid, br); if (r.ok) { did = true; break; }
          } else {
            const maxLv = tw.baseId === 'beacon_tower' ? 2 : (tw.baseId === 'rum_vassal_camp' ? 3 : 6);
            if (tw.level < maxLv) { const r = e.upgradeTower(tw.uid); if (r.ok) { did = true; break; } }
          }
        }
        if (!did) break;
      }
      if (e.phase === 'prep' && (e.prepRemain > 0 || e.prepRemain >= 900)) e.startWave(true);
    }
    const rr = e.result;
    return { nodeId, map: e.mapId, finished: e.finished, reason: rr ? rr.reason : null, stars: rr ? rr.stars : 0, wave: e.wave, wavesCleared: e.wavesCleared, hp: e.tentHp, leaked: e.leaked, time: Math.round(t), towers: e.towers.filter(x=>!x.dead).length, kills: e.stats.kills, gold: Math.floor(e.gold), goldEarned: e.stats.goldEarned, towerDmg: Math.round(e.stats.towerDamage), heroDmg: Math.round(e.stats.heroDamage), bosses: e.bossKills };
  }
  const out = [];
  for (const n of nodes) {
    try { out.push(runNode(n)); } catch (err) { out.push({ nodeId: n, error: String(err && err.stack || err) }); }
    T.state.pendingBattle = null;
  }
  return out;
}, nodes);
console.log(JSON.stringify(res, null, 1));
console.log('ERROR LOGS:', logs.slice(0, 10).join('\n'));
await browser.close();
