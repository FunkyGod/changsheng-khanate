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
const PICK = unlockEntry.unitsAvailable;
const DPS = ['v2_bolt', 'v2_crossbow', 'v2_fire', 'v2_beast', 'v2_siege', 'v2_rider', 'v2_guard', 'v2_sapper'].filter(id => PICK.includes(id));
const PL = [];
[...padsByWater.slice(0, 4), ...level.pads.filter(p => !padsByWater.slice(0, 4).includes(p))].forEach((p, i) => PL.push([p.id, DPS[i % DPS.length]]));
const plan = { earlyEveryWave: true, castUlt: true, delayFirstEarly: true, firstWaveMinTowers: 4, runStep: (ctx) => {
  const b = ctx.battle;
  if (b.phase !== 'prep') return;
  let acts = 0;
  for (const t of b.towers.slice()) {
    if (t.level < 3 && b.gold >= (t.level === 1 ? b.units[t.unitId].upgrade.lv2 : b.units[t.unitId].upgrade.lv3)) { b.upgrade(t.uid); if (++acts >= 2) return; }
  }
  for (const t of b.towers.slice()) {
    if (t.level >= 3 && !t.branch && (b.branchDefs[t.unitId] || []).length) { b.upgrade(t.uid, b.branchDefs[t.unitId][0].branchId); if (++acts >= 2) return; }
  }
  for (const [pid, unit] of PL) {
    const ex = b.pads.find(p => p.id === pid);
    if (!ex || ex.towerUid || b.gold < b.units[unit].cost) continue;
    if (b.build(pid, unit).ok && ++acts >= 2) return;
  }
} };
const res = runReplay({ level, seed: 20261229, plan, maxSteps: 200000, battleOverride: { unitDefs, heroes, bossDef: mechanics.bosses.find(x => x.node === 19), envDef: mechanics.environments.find(e => (e.nodes || []).includes(19)), nodeId: 19, phaseInheritance: dataMod.phaseInheritanceOf(), branchDefs, heroSchedule: content.heroes.schedule } });
console.log('result', JSON.stringify(res.result), 'kills', res.stats.kills, 'leaked', res.stats.leaked);
console.log('leaks', res.waveStats.map((w, i) => [i + 1, w.leaked, w.kills]).filter(x => x[1] > 0));
console.log('towers', res.towerHp.map(t => t.pad + ':' + t.level + ':' + t.hp).join(' '));
// leak 明细
const evs = res.events.filter(e => e.type === 'leak');
console.log('leak evs', evs.map(e => [Math.round(e.t), e.enemyId || e.def, e.leak, e.hp]));
