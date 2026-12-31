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
const waterIdx = level.road.routeGroups.water;
const wd = p => routes[waterIdx].distTo(p.x, p.y);
const padsByWater = level.pads.slice().sort((a, b) => wd(a) - wd(b));
const PICK = unlockEntry.unitsAvailable;
const DPS = ['v2_bolt', 'v2_crossbow', 'v2_fire', 'v2_beast', 'v2_siege', 'v2_rider', 'v2_guard', 'v2_sapper'].filter(id => PICK.includes(id));
const base = { unitDefs, heroes, bossDef: mechanics.bosses.find(x => x.node === 19), envDef: mechanics.environments.find(e => (e.nodes || []).includes(19)), nodeId: 19, phaseInheritance: dataMod.phaseInheritanceOf(), branchDefs, heroSchedule: content.heroes.schedule };

function buildPlan({ waterN, brIdx, actsMax, buildFirst, upgradeMax }) {
  const PL = [];
  const order = [...padsByWater.slice(0, waterN), ...level.pads.filter(p => !padsByWater.slice(0, waterN).includes(p))];
  order.forEach((p, i) => PL.push([p.id, DPS[i % DPS.length]]));
  return { earlyEveryWave: true, castUlt: true, delayFirstEarly: true, firstWaveMinTowers: 4, runStep: (ctx) => {
    const b = ctx.battle;
    if (b.phase !== 'prep' && !(b.phase === 'combat' && b.gold > 600 && b.towers.length < 8)) return;
    let acts = 0;
    const doBuild = () => { for (const [pid, unit] of PL) { const ex = b.pads.find(p => p.id === pid); if (!ex || ex.towerUid || b.gold < b.units[unit].cost) continue; if (b.build(pid, unit).ok && ++acts >= actsMax) return true; } return false; };
    const doUp = () => { for (const t of b.towers.slice()) { if (t.level < upgradeMax && b.gold >= (t.level === 1 ? b.units[t.unitId].upgrade.lv2 : b.units[t.unitId].upgrade.lv3)) { b.upgrade(t.uid); if (++acts >= actsMax) return true; } } return false; };
    const doBr = () => { for (const t of b.towers.slice()) { if (t.level >= 3 && !t.branch && (b.branchDefs[t.unitId] || []).length) { const arr = b.branchDefs[t.unitId]; b.upgrade(t.uid, arr[Math.min(brIdx, arr.length - 1)].branchId); if (++acts >= actsMax) return true; } } return false; };
    if (buildFirst) { if (doBuild()) return; doUp(); doBr(); }
    else { doUp(); doBr(); doBuild(); }
  } };
}
const variants = [];
for (const waterN of [2, 4, 6, 12]) for (const buildFirst of [false, true]) for (const brIdx of [0, 1]) {
  const r = runReplay({ level, seed: 20261229, plan: buildPlan({ waterN, brIdx, actsMax: 2, buildFirst, upgradeMax: 3 }), maxSteps: 200000, battleOverride: base });
  const res = r.result || {};
  variants.push({ waterN, buildFirst, brIdx, win: res.win, stars: res.stars, hp: res.hp, wave: res.wave, leaked: r.stats.leaked, kills: r.stats.kills });
}
console.log(variants.map(v => JSON.stringify(v)).join('\n'));
