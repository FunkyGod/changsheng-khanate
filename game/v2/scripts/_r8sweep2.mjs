import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';
const HERE = path.dirname(url.fileURLToPath(import.meta.url));
const RV2 = path.resolve(HERE, '../../../data/refactor_v2');
const J = f => JSON.parse(fs.readFileSync(path.join(RV2, f), 'utf8'));
const level = J('r8/level_19_藤江迷雾泽.r8.json');
const level01 = J('level_01_苍狼原.json');
const content = J('content_manifest.json');
const mechanics = J('runtime_mechanics.json');
const balance = JSON.parse(fs.readFileSync(path.join(HERE, 'balance_ref.json'), 'utf8'));
const dataMod = await import(url.pathToFileURL(path.resolve(HERE, '../src/data.js')).href);
dataMod.__setForReplay({ LEVEL: level01, BALANCE: balance, NAMES: { entities: {} }, CONTENT: content, MECHANICS: mechanics });
const { runReplay } = await import(url.pathToFileURL(path.resolve(HERE, '../src/replay.js')).href);
const unlockEntry = content.levelUnlocks.find(u => u.id === level.level.id);
const unitDefs = dataMod.unitDefsFor(unlockEntry);
const heroes = (unlockEntry.heroesUnlocked || []).map(id => dataMod.heroDefFor(id)).filter(Boolean);
const branchDefs = {};
for (const uid of (unlockEntry.unitsAvailable || [])) {
  branchDefs[uid] = dataMod.branchDefsFor(uid).map(b => {
    const lv4 = b.levels && b.levels[0] ? b.levels[0] : null;
    return { branchId: b.branchId, attackType: b.attackType, stats: lv4 ? { dmg: lv4.dmg, interval: lv4.interval, range: lv4.range ? Math.round(lv4.range * 4.4) : null, attackType: b.attackType } : null };
  });
}
const { Route } = await import(url.pathToFileURL(path.resolve(HERE, '../src/path.js')).href);
const routes = level.road.waypoints.map(w => new Route(w));
const wd = p => routes[level.road.routeGroups.water].distTo(p.x, p.y);
const padsByWater = level.pads.slice().sort((a, b) => wd(a) - wd(b));
const base = { unitDefs, heroes, bossDef: mechanics.bosses.find(x => x.node === 19), envDef: mechanics.environments.find(e => (e.nodes || []).includes(19)), nodeId: 19, phaseInheritance: dataMod.phaseInheritanceOf(), branchDefs, heroSchedule: content.heroes.schedule };
const patterns = {
  waterBoltBeast: { P12: 'v2_bolt', P11: 'v2_bolt', P03: 'v2_beast', P07: 'v2_siege', P10: 'v2_bolt', P02: 'v2_crossbow', P04: 'v2_fire', P08: 'v2_rider', P06: 'v2_guard', P09: 'v2_bolt', P01: 'v2_beast', P05: 'v2_crossbow' },
  waterGuard: { P12: 'v2_bolt', P11: 'v2_guard', P03: 'v2_bolt', P07: 'v2_beast', P10: 'v2_bolt', P02: 'v2_fire', P04: 'v2_crossbow', P08: 'v2_rider', P06: 'v2_guard', P09: 'v2_bolt', P01: 'v2_beast', P05: 'v2_crossbow' },
  waterVassal: { P12: 'v2_bolt', P11: 'v2_vassal', P03: 'v2_bolt', P07: 'v2_crossbow', P10: 'v2_beast', P02: 'v2_fire', P04: 'v2_bolt', P08: 'v2_rider', P06: 'v2_guard', P09: 'v2_bolt', P01: 'v2_beast', P05: 'v2_crossbow' },
  allBolt: { P12: 'v2_bolt', P11: 'v2_bolt', P03: 'v2_bolt', P07: 'v2_bolt', P10: 'v2_bolt', P02: 'v2_bolt', P04: 'v2_bolt', P08: 'v2_bolt', P06: 'v2_bolt', P09: 'v2_bolt', P01: 'v2_bolt', P05: 'v2_bolt' },
};
for (const seed of [20261229, 1, 42]) for (const [name, assign] of Object.entries(patterns)) {
  if (name !== 'allBolt' && name !== 'waterBoltBeast') continue;
  const PL = padsByWater.map(p => [p.id, assign[p.id] || 'v2_bolt']);
  const plan = { earlyEveryWave: true, castUlt: true, delayFirstEarly: true, firstWaveMinTowers: 4, runStep: (ctx) => {
    const b = ctx.battle;
    if (b.phase !== 'prep') return;
    let acts = 0;
    for (const t of b.towers.slice()) { if (t.level < 3 && b.gold >= (t.level === 1 ? b.units[t.unitId].upgrade.lv2 : b.units[t.unitId].upgrade.lv3)) { b.upgrade(t.uid); if (++acts >= 2) return; } }
    for (const t of b.towers.slice()) { if (t.level >= 3 && !t.branch && (b.branchDefs[t.unitId] || []).length) { b.upgrade(t.uid, b.branchDefs[t.unitId][0].branchId); if (++acts >= 2) return; } }
    for (const [pid, unit] of PL) { const ex = b.pads.find(p => p.id === pid); if (!ex || ex.towerUid || !b.units[unit] || b.gold < b.units[unit].cost) continue; if (b.build(pid, unit).ok && ++acts >= 2) return; }
  } };
  const res = runReplay({ level, seed, plan, maxSteps: 200000, battleOverride: base });
  const r = res.result || {};
  console.log(name, seed, JSON.stringify({ win: r.win, stars: r.stars, hp: r.hp, wave: r.wave, leaked: res.stats.leaked, kills: res.stats.kills }), 'towers', res.towerHp.slice(0, 4).map(t => t.pad + ':' + t.level).join(' '), 'leaks', res.waveStats.map((w, i) => [i + 1, w.leaked]).filter(x => x[1] > 0));
}
