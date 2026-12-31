// baibars 全流程（P1→P2 佯退→P2+3s P3 冲锋）——独立脚本固化
const fs = await import('node:fs');
const path = (await import('node:path')).default;
const RV2 = path.resolve('../data/refactor_v2');
const load = f => JSON.parse(fs.readFileSync(RV2 + '/' + f, 'utf8'));
const level = load(fs.readdirSync(RV2).find(f => f.startsWith('level_20_') && !f.includes('.frozen.')));
const level01 = load('level_01_苍狼原.json');
const content = load('content_manifest.json');
const mechanics = load('runtime_mechanics.json');
const balance = JSON.parse(fs.readFileSync('v2/scripts/balance_ref.json', 'utf8'));
const dataMod = await import('../src/data.js');
dataMod.__setForReplay({ LEVEL: level01, BALANCE: balance, NAMES: { entities: {} }, CONTENT: content, MECHANICS: mechanics });
const { Battle } = await import('../src/engine.js');
const unlockEntry = content.levelUnlocks.find(u => u.id === level.level.id);
const b = new Battle(level, { seed: 1, nodeId: 20, unitDefs: dataMod.unitDefsFor(unlockEntry), heroes: (unlockEntry.heroesUnlocked || []).map(dataMod.heroDefFor).filter(Boolean), bossDef: mechanics.bosses.find(x => x.node === 20), envDef: mechanics.environments.find(e => (e.nodes || []).includes(20)), phaseInheritance: dataMod.phaseInheritanceOf() });
b.startPrep();
const boss = b.spawnDirect('boss_baibars', 14, 30);
let simT = b.time;
for (let i = 0; i < 60 * 60 && !boss.dead; i++) {
  b.tick(1 / 60); simT += 1 / 60;
  if (boss.phase === 1 && simT > 5) boss.hp = Math.min(boss.hp, boss.maxHp * 0.63); // 持续压血（Boss 会回血）
}
const evs = b.events.filter(e => e.type.startsWith('boss'));
console.log('phases', JSON.stringify(evs.filter(e => e.type === 'bossPhase').map(e => [Math.round(e.t * 10) / 10, e.phase, e.delayed || 0])));
console.log('P2 retreat', JSON.stringify(evs.find(e => e.skill === 'feigned_retreat') || null));
console.log('P3 charge', JSON.stringify(evs.find(e => e.skill === 'final_charge') || null));
console.log('end phase', boss.phase, 'speed', boss.speed.toFixed(2), 'armorBoost', boss.armorBoost, 'hp', Math.round(boss.hp), 'armorBoostUntil', boss.armorBoostUntil);
