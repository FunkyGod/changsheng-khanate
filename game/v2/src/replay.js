// v2 无 DOM 回放入口：注入同一实际 JS 引擎 + 契约 + 种子，确定模拟整关。
// 供策划/测试做平衡验证与回放审计；与浏览器内运行完全同一 engine.js（无渲染/无 UI 依赖）。
// 用法（Node）：node game/v2/scripts/replay.mjs --level=N [--seed=N] [--no-early] [--json-out=path]
import { Battle, serializeBattle, deserializeBattle } from './engine.js';
import { Route } from './path.js';

export function runReplay({ level, seed = 20261229, plan = null, maxSteps = 120000, dt = 1 / 60, battleOverride = null, onStep = null }) {
  const b = new Battle(level, Object.assign({ seed }, battleOverride || {}));
  if (battleOverride && battleOverride.heroSchedule) b.levelHeroSchedule = battleOverride.heroSchedule;
  const route = new Route(level.road.waypoints);
  const events = [];
  const drain = () => { const evs = b.drainEvents(); for (const e of evs) events.push(e); };
  b.startPrep();
  let steps = 0;
  let prepGrace = 0;
  const ctx = { battle: b, route, plan, events };
  while (!b.finished && steps < maxSteps) {
    steps++;
    if (plan && plan.runStep) plan.runStep(ctx);
    b.tick(dt);
    drain();
    if (onStep && steps % 600 === 0) onStep(ctx, steps);
    if (b.phase === 'prep') {
      if (prepGrace > 0) prepGrace--;
      else if (plan && plan.earlyEveryWave) {
        // 首波铺塔期：塔数未达下限不提前（真实玩家行为）
        if (!(plan.delayFirstEarly && b.waveIdx === 0 && b.towers.length < (plan.firstWaveMinTowers || 4))) { b.earlyStart(); drain(); }
      }
    } else prepGrace = 8;
    if (b.phase === 'combat' && plan && plan.castUlt) {
      const hs = b.heroStates.find(h => h.cd <= 0 && b._unlockedSet && b._unlockedSet[h.id]);
      if (hs) { b.castUlt(hs.id); drain(); }
    }
    if (b.phase === 'prep' && plan && plan.resumeAt != null && b.waveIdx >= plan.resumeAt) {
      const snap = serializeBattle(b);
      const restored = deserializeBattle(level, snap);
      if (restored.gold !== b.gold || restored.hp !== b.hp || restored.towers.length !== b.towers.length) {
        throw new Error('快照恢复不一致 wave=' + b.waveIdx);
      }
      plan.resumeAt = null;
    }
  }
  return {
    result: b.result, stats: b.stats, time: b.time,
    waveStats: b.waveStats.map(w => ({ kills: w.kills, spawned: w.spawned, leaked: w.leaked, early: w.early, earlyPaid: w.earlyPaid })),
    eventCount: events.length, events,
    towerHp: b.towers.map(t => ({ pad: t.padId, level: t.level, hp: Math.round(t.hp) })),
    enemiesAlive: b.enemies.filter(e => !e.dead).map(e => e.enemyId),
  };
}

export default function defaultPlan(earlyEveryWave = true, castUlt = true) {
  return { earlyEveryWave, castUlt };
}
