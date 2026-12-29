import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
const logs = []; page.on('console', m => { if (m.type()==='error') logs.push(m.text()); }); page.on('pageerror', e => logs.push('PAGEERR ' + e.message + '\n' + (e.stack||'').split('\n').slice(0,5).join('\n')));
await page.goto('http://localhost:5177/?reset=1', { waitUntil: 'load' });
await page.waitForTimeout(600);
const out = await page.evaluate(() => {
  const T = window.__gameTest;
  const res = { routes: {}, routesOk: [] };
  // ---- route lengths ----
  T.startBattle(1, { speed: 1 });
  let e = T.app.engine;
  res.routes.steppe = e.getRoute(0, false, false).len;
  T.startBattle(3); e = T.app.engine; res.routes.central = e.getRoute(0, false, false).len;
  T.startBattle(8); e = T.app.engine; res.routes.west = [e.getRoute(0,false,false).len, e.getRoute(1,false,false).len];
  T.startBattle(13); e = T.app.engine; res.routes.eastNormal = e.getRoute(0,false,false).len; res.routes.eastIce = e.getRoute(0,false,true).len;
  T.startBattle(18); e = T.app.engine; res.routes.kamWater = e.getRoute(0,true,false).len; res.routes.kamLand = e.getRoute(1,false,false).len;
  T.startBattle(19); e = T.app.engine; res.routes.jungle = e.getRoute(0,false,false).len;
  T.startBattle(20); e = T.app.engine; res.routes.ain = e.getRoute(0,false,false).len;
  // slot counts
  res.slots = {};
  const mapIds = ['map_steppe','map_central_asia','map_west_asia','map_east_europe','map_kamikaze','map_jungle','map_ain_jalut'];
  for (const n of [1,3,8,13,18,19,20]) {
    T.startBattle(n); const en = T.app.engine; const c = {};
    en.slots.forEach(s => c[s.type] = (c[s.type]||0)+1);
    res.slots[en.mapId] = c;
  }
  // ---- N4 gold audit ----
  T.startBattle(4, { speed: 1 });
  e = T.app.engine; e.autoNext = false;
  const goodSlots = e.slots.filter(s => s.type === 'T' || s.type === 'H');
  goodSlots.forEach(sl => { e._forceBuild('kesig_archer', sl.x, sl.y, 6, 'A', true); });
  e._forceBuild('siege_trebuchet', e.slots.find(s => s.type === 'M').x, e.slots.find(s => s.type === 'M').y, 6, 'A', true);
  const goldLog = []; let guard = 0; let t=0;
  while (!e.finished && guard++ < 800) {
    if (e.phase === 'prep') e.startWave(false);
    e.advance(0.25); t += 0.25;
    if (e.phase === 'prep' || e.finished) {
      if (goldLog.length !== e.wave) goldLog.push({ wave: e.wave, gold: Math.floor(e.gold), phase: e.phase });
    }
  }
  res.n4Gold = { goldLog, result: e.result && { reason: e.result.reason, stars: e.result.stars, wave: e.result.wave, time: Math.round(t) } };
  // ---- boss stats ----
  const bossCheck = {};
  for (const [n, id] of [[4,'boss_jalal'],[7,'boss_bahadur'],[10,'boss_baghdad'],[16,'boss_bela'],[18,'boss_hojo'],[20,'boss_baibars']]) {
    T.startBattle(n); const en = T.app.engine;
    const b = en.spawnEnemy(id, { boss: true, silent: true });
    bossCheck[id] = { hp: Math.round(b.maxHp), shield: Math.round(b.maxShield), armor: b.armorBase, res: b.resBase, speed: b.speedBase, leak: b.leak, routeLen: b.routeLen };
    T.app.engine.enemies = [];
  }
  res.bossCheck = bossCheck;
  // ---- synergies ----
  T.startBattle(4); e = T.app.engine; e.meta.chagataiUnlocked = true; e.meta.factionUnlocked.chagatai = true; e.meta.factionUnlocked.goldenhorde = true; e.meta.goldenhordeUnlocked = true; e.meta.ilkhanUnlocked = true; e.meta.factionUnlocked.ilkhan = true; e.meta.rumUnlocked = true; e.gold = 999999; e.commandCap = 20;
  const slots = e.slots; let idx = 0;
  const place = (def, lv, br) => { for (let i = idx; i < slots.length; i++) { const s = slots[i]; if (s.type === 'T' || s.type === 'H' || s.type === 'M') { const r = e._forceBuild(def, s.x, s.y, lv || 1, br || null, true); if (r.tower) { idx = i + 1; return r.tower; } } } return null; };
  place('kesig_archer', 6, 'A'); place('kesig_archer', 6, 'A'); place('chagatai_rider', 6, 'A'); // steppe
  place('siege_trebuchet', 6, 'A'); place('siege_trebuchet', 6, 'B'); place('ilkhan_alchemy', 6, 'A'); // ordnance
  place('goldenhorde_barracks', 6, 'A'); place('goldenhorde_barracks', 6, 'B'); place('goldenhorde_court', 3, null); // kipchak
  place('ordu_pavilion', 4, 'A'); // economy/support + factions? counts
  place('ilkhan_naphtha', 6, 'A'); // symphony
  e.computeSynergies();
  res.synergies = Array.from(e.synergies);
  res.towersBuilt = e.towers.map(t => ({ id: e.towerDefId(t), lv: t.level, tags: e.getTowerSpec(t).tags }));
  // ---- tower costs/branches quick ----
  const costTest = {};
  T.startBattle(1); e = T.app.engine;
  const t1 = e._forceBuild('kesig_archer', 3, 1, 1, null, true); // valid? map_steppe T at 3,1 yes
  const base = e.towers[0];
  e.gold = 99999; base.invested = 100;
  const seq = []; let ok = true;
  seq.push(e.upgradeTower(base.uid)); seq.push(e.upgradeTower(base.uid)); seq.push(e.chooseBranch(base.uid, 'B')); seq.push(e.upgradeTower(base.uid)); seq.push(e.upgradeTower(base.uid));
  costTest.levels = seq.map(x => x && (x.ok || x.error)); costTest.final = { lv: base.level, br: base.branch, invested: base.invested, def: e.towerDefId(base) };
  // move
  const mv = e.moveTower(base.uid, 6, 2);
  costTest.move = { mv: mv.ok, cd: mv.cd && Math.round(mv.cd*10)/10, stun: mv.stun };
  const mv2 = e.moveTower(base.uid, 7, 2); costTest.moveCdBlocked = mv2.error;
  // respec
  const rsp = e.respecBranch(base.uid); costTest.respec = { ok: rsp.ok, refund: rsp.refund, lv: base.level, br: base.branch };
  return res;
});
console.log(JSON.stringify(out, null, 1).slice(0, 6000));
console.log('LOGS:', logs.slice(0,10).join('\n'));
await browser.close();
