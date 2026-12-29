import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
const logs = []; page.on('console', m => { if (m.type()==='error') logs.push(m.text()); }); page.on('pageerror', e => logs.push('PAGEERR ' + e.message + '\n' + (e.stack||'').split('\n').slice(0,5).join('\n')));
await page.goto('http://localhost:5177/?reset=1', { waitUntil: 'load' }); await page.waitForTimeout(500);
const out = await page.evaluate(() => {
  const T = window.__gameTest, res = {};
  // ---- costs / all towers / branches ----
  T.startBattle(1); let e = T.app.engine; e.meta.factionUnlocked = { yuan:true, chagatai:true, ilkhan:true, goldenhorde:true, special:true }; e.meta.chagataiUnlocked=true; e.meta.ilkhanUnlocked=true; e.meta.goldenhordeUnlocked=true; e.meta.rumUnlocked=true; e.gold = 9999999; e.commandCap = 30;
  const slots = e.slots.filter(s => s.type === 'T' || s.type === 'H' || s.type === 'M' || s.type === 'B');
  let si = 0; const cfgs = T.app.engine.constructor ? null : null;
  const allTowers = ['kesig_archer','siege_trebuchet','ordu_pavilion','chagatai_rider','chagatai_antibeast','ilkhan_alchemy','ilkhan_abbasid','goldenhorde_barracks','goldenhorde_court'];
  const towerTests = [];
  for (const base of allTowers) {
    for (const br of ['A','B']) {
      // fresh battle for clean slot; place & upgrade
      T.startBattle(1); e = T.app.engine; e.meta.factionUnlocked = { yuan:true, chagatai:true, ilkhan:true, goldenhorde:true, special:true }; e.meta.chagataiUnlocked=true; e.meta.ilkhanUnlocked=true; e.meta.goldenhordeUnlocked=true; e.meta.rumUnlocked=true; e.gold=999999; e.commandCap=30;
      const sl = e.slots.find(s => s.type === 'T' || s.type === 'H');
      const r = e.buildTower(base, sl.x, sl.y); if (!r.tower) { towerTests.push({ base, br, err: 'build:' + r.error }); continue; }
      const t = r.tower; const steps = [];
      steps.push(e.upgradeTower(t.uid)); steps.push(e.upgradeTower(t.uid)); steps.push(e.chooseBranch(t.uid, br)); steps.push(e.upgradeTower(t.uid)); steps.push(e.upgradeTower(t.uid));
      const okSteps = steps.map(x => x && (x.ok || x.error));
      const spec = e.getTowerSpec(t);
      const st = e.getTowerStats(t, true);
      towerTests.push({ base, br, lv: t.level, def: e.towerDefId(t), ok: okSteps.every(x => x === true), okSteps, range: +st.range.toFixed(1), dmg: Math.round(st.dmg * st.dmgMult), inv: t.invested });
    }
  }
  res.towerTests = towerTests;
  // costs exact check for kesig
  T.startBattle(1); e = T.app.engine; e.gold=999999;
  const sl = e.slots.find(s => s.type === 'T');
  const b = e.buildTower('kesig_archer', sl.x, sl.y); const t0 = b.tower;
  res.costs = { build: t0.invested, lv2: e.upgradeCost(t0,2), lv3: e.upgradeCost(t0,3), lv4: e.upgradeCost(t0,4), lv5: e.upgradeCost(t0,5), lv6: e.upgradeCost(t0,6) };
  // beacon on B
  T.startBattle(3); e = T.app.engine; e.gold=500; const bs = e.slots.find(s => s.type === 'B');
  const bb = e.buildTower('beacon_tower', bs.x, bs.y); res.beacon = { ok: !!bb.tower, cmdUsed: e.commandUsed, lv1: e.getTowerStats(bb.tower, true).range, up: e.upgradeTower(bb.tower.uid), lv2: e.getTowerStats(bb.tower, true).range };
  // rum camp: meta.rumUnlocked
  T.startBattle(11); e = T.app.engine; e.meta.rumUnlocked = true; e.meta.factionUnlocked.rum = true; e.gold=9999; const rs = e.slots.find(s => s.type==='T');
  const rb = e.buildTower('rum_vassal_camp', rs.x, rs.y); res.rum = { ok: !!rb.tower, cost: rb.tower && rb.tower.invested, lv1: rb.tower && e.upgradeTower(rb.tower.uid), lv2: rb.tower && e.upgradeTower(rb.tower.uid) };
  if (rb.tower) { e.startWave(true); e.advance(5); res.rum.summons = e.summons.length; }
  // all heroes ults
  const heroIds = ['hero_genghis','hero_subutai','hero_hulagu','hero_kublai','hero_batu','hero_chagatai','hero_tolui','hero_guokan','hero_jebe','hero_jelme','hero_muqali','hero_uriyangkhadai','hero_rum_sultan'];
  const ultResults = [];
  for (const hid of heroIds) {
    T.startBattle(4, { speed: 1 });
    e = T.app.engine;
    e.meta.formation = [hid]; e.meta.buffs.heroSlots = 1;
    // recreate engine to pick formation (via api opts not support meta override) -> directly mutate heroes
    e.heroes = [{ heroId: hid, level: 30, stars: 3, ultMult: 2.3, towerUid: null, cd: 0, cdMax: 20, auto: false, auraScale: 1.25, star3: true, star5: false }];
    const sl2 = e.slots.filter(s => s.type === 'T' || s.type === 'H');
    e.gold = 9999999; e.commandCap = 30;
    const tw = e._forceBuild('kesig_archer', sl2[0].x, sl2[0].y, 3, null, true);
    // spawn enemies
    e.currentWaveData = e.currentWaveSpec(1);
    e.spawnEnemy('enemy_xiliao_foot', { progress: 5, silent: true });
    e.spawnEnemy('enemy_khwarazm_heavy', { progress: 8, silent: true });
    e.spawnEnemy('enemy_delhi_elephant', { progress: 10, silent: true });
    e.phase = 'combat'; e.spawnEvents = [];
    const ok = e.castUlt(hid);
    e.advance(2);
    ultResults.push({ hid, ok, cd: Math.round(e.heroes[0].cd), enemiesLeft: e.enemies.filter(x=>x.alive).length, stats: { hd: Math.round(e.stats.heroDamage) } });
  }
  res.ults = ultResults;
  // status / DR / formula
  T.startBattle(4); e = T.app.engine;
  e.currentWaveData = e.currentWaveSpec(1);
  const en = e.spawnEnemy('enemy_khwarazm_heavy', { progress: 3, silent: true });
  e.addSlow(en, 0.5, 5, 'a'); e.addSlow(en, 0.4, 5, 'b');
  res.slow = { ratio: +e.slowRatio(en).toFixed(3), eff: +e.effectiveSpeed(en).toFixed(3) };
  // armor mitigation: hit with 100 dmg physical no crit
  const hpBefore = en.hp;
  e.dealHit(en, { dmg: 100, damageType: 'physical', dmgMult: 1, critChance: 0, critMult: 1.6, flatPen: 0, pctPen: 0, shieldMult: 1, tags: [], canCrit: false });
  res.mitigation = { dealt: Math.round(hpBefore - en.hp), expected: Math.floor(100 * 100 / (100 + 85)) };
  // boss DR
  const boss = e.spawnEnemy('boss_jalal', { boss: true, silent: true });
  const dr1 = e.bossDR(boss, 2), dr2 = e.bossDR(boss, 2), dr3 = e.bossDR(boss, 2);
  res.dr = [dr1, dr2, dr3];
  // selector switching
  // endless
  T.startBattle(1, { mode: 'endless', speed: 1 }); e = T.app.engine; e.gold=999999; e.commandCap=30;
  const es = e.slots.filter(s => s.type === 'T' || s.type === 'H');
  es.forEach(sl3 => { e._forceBuild('kesig_archer', sl3.x, sl3.y, 6, 'A', true); });
  e.startWave(true);
  let guard = 0;
  while (e.wave < 6 && guard++ < 400) { e.advance(0.5); if (e.phase === 'prep') e.startWave(true); if (e.finished) break; }
  res.endless = { finished: e.finished, reason: e.result && e.result.reason, wave: e.wave, wavesCleared: e.wavesCleared, bossKills: e.bossKills, envelope: e.waveNode ? 'ok' : '' };
  // baghdad break + adds
  T.startBattle(10, { mode: 'main', speed: 1 }); e = T.app.engine; e._endHandled = false;
  T.jumpToWave(14); e.startWave(true); e.advance(1.5);
  let bg = e.enemies.find(x => x.defId === 'boss_baghdad');
  if (bg) {
    const before = e.enemies.length;
    e.applyToShield(bg, bg.shield + 100, { sourceKind: 'test' });
    res.baghdad = { phase: bg.phase, shield: Math.round(bg.shield), speed: bg.speedBase, spawned: e.enemies.length - before, adds: e.enemies.filter(x=>x.defId==='enemy_abbasid_shield').length };
  } else res.baghdad = { err: 'no boss' };
  // baibars retreat phases
  T.startBattle(20, { mode: 'main', speed: 1 }); e = T.app.engine;
  T.jumpToWave(18); e.startWave(true); e.advance(1.5);
  let bb2 = e.enemies.find(x => x.defId === 'boss_baibars');
  if (bb2) {
    e.startBaibarsRetreat(bb2);
    e.advance(1.4);
    const s1 = bb2.retreatState; e.advance(0.9);
    const s2 = bb2.retreatState, p2 = bb2.phase;
    e.advance(3.2);
    res.baibars = { s1, s2, p2, phase: bb2.phase, charging: bb2.charging, speed: +e.effectiveSpeed(bb2).toFixed(2), armor: bb2.armorBase };
  } else res.baibars = { err: 'no boss' };
  // test API methods
  res.apiMethods = Object.keys(T).filter(k => typeof T[k] === 'function');
  return res;
});
console.log(JSON.stringify(out, null, 1).slice(0, 12000));
console.log('LOGS:', logs.slice(0,10).join('\n'));
await browser.close();
