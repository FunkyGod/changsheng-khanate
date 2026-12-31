// Boss 机读规则单测：spawn 即注册 P1 周期技能 / dash×4.5 真实位移 / summon 召唤 / 进 P2 清调+闪避速度
const fs = await import('node:fs');
const path = (await import('node:path')).default;
const runDir = path.resolve('../tests/refactor_v2/runs/2026-12-29T21-13-33Z_3ab7cc8d/data');
const level = JSON.parse(fs.readFileSync(runDir + '/level_04_黄金谷·撒兰.json', 'utf8'));
const content = JSON.parse(fs.readFileSync(runDir + '/content_manifest.json', 'utf8'));
const mechanics = JSON.parse(fs.readFileSync(runDir + '/runtime_mechanics.json', 'utf8'));
const balance = JSON.parse(fs.readFileSync(runDir + '/balance_ref.json', 'utf8'));
const level01 = JSON.parse(fs.readFileSync(runDir + '/level_01_苍狼原.json', 'utf8'));
const dataMod = await import('../src/data.js');
dataMod.__setForReplay({ LEVEL: level01, BALANCE: balance, NAMES: { entities: {} }, CONTENT: content, MECHANICS: mechanics });
const { Battle } = await import('../src/engine.js');
const bossDef = mechanics.bosses.find(b => b.node === 4);
const b = new Battle(level, { seed: 1, nodeId: 4, unitDefs: dataMod.unitDefsFor(content.levelUnlocks[3]), heroes: [dataMod.heroDefFor('hero_jelme')], bossDef, envDef: null });
b.startPrep();
const boss = b.spawnDirect('boss_jalal', 12, 2);
console.log('boss', !!boss, 'phase@spawn', boss.phase, 'behaviors@spawn', (boss.bossBehaviors || []).map(p => p.id + ' scope=P' + p.scope + ' nextAt=' + p.nextAt.toFixed(1)));
const events = [];
let simT = b.time;
for (let i = 0; i < 60 * 45 && !boss.dead && !b.finished; i++) {
  b.tick(1 / 60); simT += 1 / 60;
  if (boss.phase === 1 && simT > 15 && boss.hp > boss.maxHp * 0.49) boss.hp = boss.maxHp * 0.49; // 先让 P1 技能各触发两轮再压血进 P2
  for (const e of b.drainEvents()) if (e.type.startsWith('boss')) events.push({ t: Math.round(simT * 10) / 10, type: e.type, skill: e.skill, phase: e.phase, dash: e.dash, count: e.count });
}
const p2t = (events.find(x => x.type === 'bossPhase') || { t: -1 }).t;
const dashes = events.filter(e => e.skill === 'dash');
const summons = events.filter(e => e.skill === 'summon_light');
console.log('dash 次数', dashes.length, '真实位移集合', [...new Set(dashes.map(d => d.dash))]);
console.log('summon 次数', summons.length, '首三次', summons.slice(0, 3).map(s => 't' + s.t + ' n=' + s.count));
console.log('phase 事件', events.filter(e => e.type === 'bossPhase').map(e => 't' + e.t + '→P' + e.phase));
console.log('P2 后残留触发?', p2t > 0 && events.some(e => (e.skill === 'dash' || e.skill === 'summon_light') && e.t > p2t));
console.log('boss 终态 phase', boss.phase, 'dodge', boss.dodge, 'speedMult', boss.speedMult, '剩余behaviors', (boss.bossBehaviors || []).map(p => p.id));
