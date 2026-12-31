// Node 无 DOM 回放：真实 engine.js 跑首关普通资金，输出对账与事件摘要。
// 用法：node game/v2/scripts/replay.mjs [--seed=N] [--no-early] [--json-out=path]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runReplay } from '../src/replay.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const seedArg = args.find(a => a.startsWith('--seed='));
const seed = seedArg ? parseInt(seedArg.split('=')[1], 10) : 20261229;
const levelArg = args.find(a => a.startsWith('--level='));
const nodeN = levelArg ? parseInt(levelArg.split('=')[1], 10) : 1;
const noEarly = args.includes('--no-early');
const jsonOut = (args.find(a => a.startsWith('--json-out=')) || '').split('=')[1];

// 数据装配（与 data.js 同源派生）
const RV2 = path.join(__dirname, '../../../data/refactor_v2');
const lvFile = fs.readdirSync(RV2).filter(x => x.startsWith('level_' + String(nodeN).padStart(2, '0')) && x.endsWith('.json'))[0];
if (!lvFile) { console.error('未找到关卡', nodeN); process.exit(2); }
// 契约覆盖优先级：r8（若指定/存在）→ r7/r6（若指定）→ r5 → 基线；仅覆盖已交付对应关的修订文件
const CONTRACT = (process.argv.find(a => a.startsWith('--contract=')) || '--contract=r8').slice(11);
const pick = (dir, re) => fs.existsSync(dir) ? fs.readdirSync(dir).find(f => f.startsWith(`level_${String(nodeN).padStart(2, '0')}_`) && re.test(f)) : null;
let levelFile = null, levelDir = null, level = null;
if (CONTRACT === 'r12') { const f12 = pick(path.join(RV2, 'r12'), /\.r12\.json$/); if (f12) { levelFile = f12; levelDir = 'r12'; } }
if (!levelFile && (CONTRACT === 'r12' || CONTRACT === 'r11')) { const f11 = pick(path.join(RV2, 'r11'), /\.r11\.json$/); if (f11) { levelFile = f11; levelDir = 'r11'; } }
if (!levelFile && (CONTRACT === 'r11' || CONTRACT === 'r10')) { const f10 = pick(path.join(RV2, 'r10'), /\.r10\.json$/); if (f10) { levelFile = f10; levelDir = 'r10'; } }
if (!levelFile && (CONTRACT === 'r11' || CONTRACT === 'r10' || CONTRACT === 'r9')) { const f9 = pick(path.join(RV2, 'r9'), /\.r9\.json$/); if (f9) { levelFile = f9; levelDir = 'r9'; } }
if (!levelFile && (CONTRACT === 'r11' || CONTRACT === 'r10' || CONTRACT === 'r9' || CONTRACT === 'r8')) { const f8 = pick(path.join(RV2, 'r8'), /\.r8\.json$/); if (f8) { levelFile = f8; levelDir = 'r8'; } }
if (!levelFile && CONTRACT === 'r7') { const f7 = pick(path.join(RV2, 'r5'), /\.r7\.json$/); if (f7) { levelFile = f7; levelDir = 'r5'; } }
if (!levelFile && (CONTRACT === 'r11' || CONTRACT === 'r10' || CONTRACT === 'r9' || CONTRACT === 'r8' || CONTRACT === 'r7' || CONTRACT === 'r6')) { const f6 = pick(path.join(RV2, 'r6'), /\.r6\.json$/); if (f6) { levelFile = f6; levelDir = 'r6'; } }
if (!levelFile) { const f5 = pick(path.join(RV2, 'r5'), /\.r5\.json$/); if (f5) { levelFile = f5; levelDir = 'r5'; } }
level = levelFile ? JSON.parse(fs.readFileSync(path.join(RV2, levelDir, levelFile), 'utf8')) : JSON.parse(fs.readFileSync(path.join(RV2, lvFile), 'utf8'));
const level01 = JSON.parse(fs.readFileSync(path.join(RV2, 'level_01_苍狼原.json'), 'utf8'));
const content = JSON.parse(fs.readFileSync(path.join(RV2, 'content_manifest.json'), 'utf8'));
const mechanics = JSON.parse(fs.readFileSync(path.join(RV2, 'runtime_mechanics.json'), 'utf8'));
const balance = JSON.parse(fs.readFileSync(path.join(__dirname, 'balance_ref.json'), 'utf8'));
const SPEED_SCALE = 4.5, HP_BASE = 70;

const dataMod = await import('../src/data.js');
const phaseInheritance = dataMod.phaseInheritanceOf ? dataMod.phaseInheritanceOf() : null;
dataMod.__setForReplay({ LEVEL: level01, BALANCE: balance, NAMES: { entities: { enemies: {}, heroes: {}, towers: {} } }, CONTENT: content, MECHANICS: mechanics });

// 通用策略：铺满 focus/straight/final 位 → 升满 → early → ult
const unlockEntry = content.levelUnlocks.find(u => u.id === level.level.id) || content.levelUnlocks[0];
const unitDefs = dataMod.unitDefsFor(unlockEntry);
const heroesAvail = (unlockEntry.heroesUnlocked || ['hero_jelme']).map(id => dataMod.heroDefFor(id)).filter(Boolean);
const bossDef = (mechanics.bosses || []).find(b => b.node === nodeN) || null;
const envDef = (mechanics.environments || []).find(e => e.env === level.level.env) || null;
const byRole = r => level.pads.filter(p => p.role === r).map(p => p.id);
const PICK_ORDER = (unlockEntry.unitsAvailable || ['v2_crossbow', 'v2_sapper', 'v2_drum']).filter(id => unitDefs[id]);
const PLACEMENT = [];
{
  const straight = byRole('straight'), focus = byRole('focus'), final = byRole('final');
  let pads = straight.concat(focus, final).filter(Boolean);
  // 多路线（N07/N10/N18）：按各道路覆盖度分组轮换，避免水师/侧路裸奔
  if (Array.isArray(level.road.waypoints[0][0])) {
    const { Route } = await import('../src/path.js');
    const routes = level.road.waypoints.map(w => new Route(w));
    const groups = routes.map(() => []);
    for (const pid of pads) {
      const pad = level.pads.find(p => p.id === pid);
      let best = 0, bd = 1e9;
      routes.forEach((r, i) => { const d = r.distTo(pad.x, pad.y); if (d < bd) { bd = d; best = i; } });
      groups[best].push(pid);
    }
    // r5 双路线（N19 水陆分线）：水路组优先（Boss 强制水线，侧翼需先覆盖）
    const rg = level.road.routeGroups || null;
    const order = groups.map((g, i) => i);
    if (rg && rg.water != null) { const wi = order.indexOf(rg.water); if (wi > 0) { order.splice(wi, 1); order.unshift(rg.water); } }
    pads = [];
    const maxlen = Math.max(...groups.map(g => g.length));
    for (let i = 0; i < maxlen; i++) for (const gi of order) if (groups[gi][i]) pads.push(groups[gi][i]);
  }
  const DPS_ORDER = ['v2_bolt', 'v2_crossbow', 'v2_fire', 'v2_beast', 'v2_siege', 'v2_rider', 'v2_guard', 'v2_sapper'];
  const dps = DPS_ORDER.filter(id => PICK_ORDER.includes(id));
  const funcs = ['v2_court', 'v2_vassal', 'v2_drum'].filter(id => PICK_ORDER.includes(id));
  // 贪心覆盖排序：按对路线的边际射程覆盖选塔位（仅高压尾段关 N14+ 用，前段保持角色序保经济节奏）
  if (false) try { // 贪心覆盖序实测不稳（N16/N19 回归），保留角色序
    const { Route } = await import('../src/path.js');
    const routes = (Array.isArray(level.road.waypoints[0][0]) ? level.road.waypoints : [level.road.waypoints]).map(w => new Route(w));
    const cov = new Set();
    const chosen = [];
    const rem = pads.slice();
    const rangeOf = u => Math.max(12, (unitDefs[u] && unitDefs[u].range) || 15);
    while (rem.length) {
      let best = null, bestGain = -1;
      for (const pid of rem) {
        const pad = level.pads.find(p => p.id === pid);
        let gain = 0;
        const unit = dps[chosen.length % Math.max(1, dps.length)] || 'v2_crossbow';
        for (const r of routes) for (let s = 0; s < r.length; s += 3) {
          const p = r.at(s);
          if (Math.hypot(p.x - pad.x, p.y - pad.y) <= rangeOf(unit)) gain++;
        }
        if (gain > bestGain) { bestGain = gain; best = pid; }
      }
      chosen.push(best);
      const pad = level.pads.find(p => p.id === best);
      for (const r of routes) for (let s = 0; s < r.length; s += 3) { const p = r.at(s); if (Math.hypot(p.x - pad.x, p.y - pad.y) <= 40) cov.add(best + '@' + s); }
      rem.splice(rem.indexOf(best), 1);
    }
    pads = chosen;
  } catch (e) { /* 覆盖排序失败退回角色序 */ }
  let di = 0;
  for (const pid of pads) {
    PLACEMENT.push([pid, dps[di % Math.max(1, dps.length)] || PICK_ORDER[0]]);
    di++;
  }
  for (const f of funcs) { const free = level.pads.find(p => !PLACEMENT.some(x => x[0] === p.id)); if (free) PLACEMENT.push([free.id, f]); }
  // 剩余空闲塔位补主力（高压关 N20 用）
  for (const p of level.pads) { if (!PLACEMENT.some(x => x[0] === p.id)) PLACEMENT.push([p.id, dps[(PLACEMENT.length) % Math.max(1, dps.length)] || PICK_ORDER[0]]); }
}
const strategy = { earlyEveryWave: !noEarly, castUlt: true, resumeAt: 2, delayFirstEarly: true, firstWaveMinTowers: 5 };
strategy.runStep = (ctx) => {
  const b = ctx.battle;
  if (b.phase !== 'prep' && !(b.phase === 'combat' && b.gold > 600 && b.towers.length < 8)) return; // 战斗期资金富余可补位（不代打）
  let acts = 0;
  for (const t of b.towers.slice()) {
    if (t.level < 3 && b.gold >= (t.level === 1 ? (b.units[t.unitId].upgrade.lv2) : (b.units[t.unitId].upgrade.lv3))) { b.upgrade(t.uid); if (++acts >= 2) return; }
  }
  for (const t of b.towers.slice()) {
    if (t.level >= 3 && !t.branch && (b.branchDefs[t.unitId] || []).length) { b.upgrade(t.uid, b.branchDefs[t.unitId][0].branchId); if (++acts >= 2) return; }
  }
  for (const [pid, unit] of PLACEMENT) {
    const existing = b.pads.find(p => p.id === pid);
    if (!existing || existing.towerUid) continue;
    const cost = b.units[unit] ? b.units[unit].cost : 60;
    if (b.gold < cost) continue;
    const r = b.build(pid, unit);
    if (r.ok && ++acts >= 2) return;
  }
};
const battle = new (await import('../src/engine.js')).Battle(level, { seed, nodeId: nodeN, unitDefs, heroes: heroesAvail, bossDef, envDef });
battle.levelHeroSchedule = (content.heroes && content.heroes.schedule) || [];
// runReplay 自建 Battle——改为注入式：临时挂到 plan 里由 replay 使用
const branchDefs = {};
for (const uid of (unlockEntry.unitsAvailable || [])) {
  branchDefs[uid] = dataMod.branchDefsFor(uid).map(b => {
    const lv4 = b.levels && b.levels[0] ? b.levels[0] : null;
    return { branchId: b.branchId, attackType: b.attackType, stats: lv4 ? { dmg: lv4.dmg, interval: lv4.interval, range: lv4.range ? Math.round(lv4.range * 4.4) : null, attackType: b.attackType } : null };
  });
}
const res = runReplay({ level, seed, plan: strategy, maxSteps: 120000, battleOverride: { unitDefs, heroes: heroesAvail, bossDef, envDef, nodeId: nodeN, phaseInheritance, branchDefs, heroSchedule: (content.heroes && content.heroes.schedule) || [] } });

// 对账
const lv = level.level;
const expectedKill = level.economy_v2.budgetExact.killGoldTotal;
const expectedWave = level.economy_v2.budgetExact.waveBonusTotal;
const killSum = res.stats.goldEarned - res.stats.earlyAmount - expectedWave;
const report = {
  seed, noEarly,
  result: res.result, time: Math.round(res.time),
  stats: res.stats,
  waveStats: res.waveStats,
  budget: { startGold: lv.startGold, killGoldTotal: expectedKill, waveBonusTotal: expectedWave, earlyActual: res.stats.earlyAmount, killActual: killSum },
  earlyCaps: res.waveStats.map((w, i) => [i + 1, w.early, w.early <= Math.floor(Math.min(level.waves[i].prepareSeconds * 2, level.waves[i].bonus * 0.5, 40)) ? 'ok' : 'OVER']),
  towers: res.towerHp,
  eventCount: res.eventCount,
  leaks: res.events.filter(e=>e.type==='leak').map(e=>({def:e.def,leak:e.leak,hp:e.hp,t:Math.round(e.t)})),
};
console.log(JSON.stringify(report, null, 1));
if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify(report, null, 1));
process.exit(res.result && res.result.win ? 0 : 1);
