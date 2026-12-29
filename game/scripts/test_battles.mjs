import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 400, height: 800 }, deviceScaleFactor: 1 });
const logs = [];
page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') logs.push('[' + m.type() + '] ' + m.text()); });
page.on('pageerror', e => logs.push('[pageerror] ' + e.message + '\n' + (e.stack||'').split('\n').slice(0,5).join('\n')));
await page.goto('http://localhost:5177/?reset=1', { waitUntil: 'load' });
await page.waitForTimeout(600);
const res = await page.evaluate(() => {
  const T = window.__gameTest;
  function pickSlots(e) {
    const route = e.getRoute(0, false, false);
    const pts = route.route.map(r => ({ x: r[0] + 0.5, y: r[1] + 0.5 }));
    const scored = e.slots.filter(s => s.type === 'T' || s.type === 'H' || s.type === 'M').map(s => {
      let n = 0;
      for (const p of pts) if (Math.hypot(p.x - (s.x + 0.5), p.y - (s.y + 0.5)) <= 3.8) n++;
      return { s, score: n / (Math.hypot(pTs(pts, s)) + 2) + n * 0.1 };
    }).sort((a, b) => b.score - a.score);
    return scored.map(x => x.s);
  }
  function pTs(pts, s) { let m = 1e9; for (const p of pts) m = Math.min(m, Math.hypot(p.x - s.x - 0.5, p.y - s.y - 0.5)); return m; }
  function runNode(nodeId, maxTime = 900) {
    T.startBattle(nodeId, { speed: 1 });
    const e = T.app.engine;
    e.autoNext = true;
    const slots = pickSlots(e);
    // choose tower list based on unlock
    const avail = e.unlockedBaseTowers();
    const mix = ['kesig_archer', 'siege_trebuchet', 'chagatai_rider', 'ordu_pavilion', 'ilkhan_alchemy', 'ilkhan_abbasid', 'chagatai_antibeast', 'goldenhorde_barracks', 'goldenhorde_court'];
    const chosen = mix.filter(id => avail.includes(id));
    let guard = 0;
    let t = 0;
    const order = [];
    while (!e.finished && t < maxTime) {
      e.advance(0.25); t += 0.25;
      // ensure wave starts
      if (e.phase === 'prep') {
        // build/upgrade first then start
      }
      // spend loop
      let spendGuard = 0;
      while (spendGuard++ < 3) {
        // 1) build new if possible
        const towerTypes = chosen;
        let did = false;
        const capLeft = e.commandCap - e.commandUsed;
        if (e.towers.filter(x => !x.dead).length < Math.max(3, Math.min(e.commandCap, 8)) && capLeft > 0) {
          const free = slots.filter(s => !e.towers.some(x => !x.dead && x.x === s.x && s.y === s.y));
          for (const s of free) {
            // choose type: alternate mix but ensure siege etc; use cheapest affordable
            const pick = towerTypes[(order.length) % towerTypes.length];
            const cost = e.buildCost(pick);
            if (e.canBuildOnSlot(s, pick) && e.gold >= cost) {
              const r = e.buildTower(pick, s.x, s.y);
              if (r.tower) { order.push(pick); did = true; break; }
            }
          }
        }
        if (did) continue;
        // 2) upgrade lowest-level tower (prefer key)
        const ts = e.towers.filter(x => !x.dead);
        if (!ts.length) break;
        // sort by level asc then kills desc
        ts.sort((a, b) => a.level - b.level || (b.kills || 0) - (a.kills || 0));
        for (const tw of ts) {
          if (tw.level < 3) { const r = e.upgradeTower(tw.uid); if (r.ok) { did = true; break; } }
          else if (tw.level === 3) {
            const cfg = e.getTowerSpec(tw);
            let br = 'A';
            if (tw.baseId === 'chagatai_rider') br = 'A';
            if (tw.baseId === 'siege_trebuchet') br = 'A';
            if (tw.baseId === 'kesig_archer') br = 'A';
            const r = e.chooseBranch(tw.uid, br); if (r.ok) { did = true; break; }
          } else if (tw.level < (tw.baseId === 'beacon_tower' ? 2 : (tw.baseId === 'rum_vassal_camp' ? 3 : 6))) {
            const r = e.upgradeTower(tw.uid); if (r.ok) { did = true; break; }
          }
        }
        if (!did) break;
      }
      if (e.phase === 'prep') e.startWave(true);
    }
    return {
      nodeId, finished: e.finished, result: e.result ? { reason: e.result.reason, stars: e.result.stars, wave: e.result.wave, wavesCleared: e.result.wavesCleared, tentHp: e.result.tentHp } : null,
      wave: e.wave, hp: e.tentHp, time: Math.round(t), towers: e.towers.filter(x=>!x.dead).map(x => `${x.baseId}${x.branch||''}L${x.level}@${x.x},${x.y}`),
      kills: e.stats.kills, gold: Math.floor(e.gold), goldEarned: e.stats.goldEarned, dmg: Math.round(e.stats.towerDamage), heroDmg: Math.round(e.stats.heroDamage)
    };
  }
  const out = {};
  out.n1 = runNode(1, 400);
  return out;
});
console.log(JSON.stringify(res, null, 1));
console.log('LOGS:\n' + logs.slice(0, 20).join('\n'));
await browser.close();
