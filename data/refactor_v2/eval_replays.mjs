// v2 实际 JS 引擎多策略评估 v5（策划数据脚本，不改 game/）
// 修正：actor 解析按 ownerDef 归属（enemyRegistry vs unitsRegistry）；统一 attackCharge/attackRelease 事件；
//      towerDamaged = 敌对塔命中；未带 attackId 的 hit 记 unattributable；敌侧 chargeToRelease 数组存在。
// 用法：node data/refactor_v2/eval_replays.mjs [--json-out=...]
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { runReplay } from '../../game/v2/src/replay.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');
const args = process.argv.slice(2);
const jsonOut = (args.find(a => a.startsWith('--json-out=')) || '').split('=')[1];

const sha = f => crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, f))).digest('hex').slice(0, 16);
const HASHES = {
  engine: sha('game/v2/src/engine.js'), replay: sha('game/v2/src/replay.js'),
  data: sha('game/v2/src/data.js'), level01: sha('data/refactor_v2/level_01_苍狼原.json'),
  schema: sha('data/refactor_v2/combat_schema_v2.json'),
  note: '源引擎 hash（开发中版本）；冻结 R1 包为 6d228858…（docs/22/23），本 hash 非 R1 证据' };

const level = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/refactor_v2/level_01_苍狼原.json'), 'utf8'));
const balance = JSON.parse(fs.readFileSync(path.join(ROOT, 'game/v2/scripts/balance_ref.json'), 'utf8'));
const dataMod = await import('../../game/v2/src/data.js');
dataMod.__setForReplay({ LEVEL: level, BALANCE: balance, NAMES: { entities: { enemies: {}, heroes: {}, towers: {} } } });

// ---------- actor 归属判定（v5 修正） ----------
const ENEMY_IDS = new Set(balance.enemies.map(e => e.id));
function actorSide(event) {
  // 优先 ownerDef（attackCharge/attackRelease 都带 ownerDef）
  if (event.ownerDef != null) return ENEMY_IDS.has(event.ownerDef) ? 'enemy' : 'tower';
  // spawn 事件：def 是敌人 ID
  if (event.type === 'spawn' && event.def != null) return 'enemy';
  // build 事件：unit 是 v2 单位 ID
  if (event.type === 'build' && event.unit != null) return 'tower';
  return null; // hit/impact 无 ownerDef 时不归属（记 unattributable）
}

// ---------- 策略 ----------
function unitCost(uid) { return uid === 'v2_crossbow' ? 60 : 95; }
function upCost(t) { return t.level === 1 ? (t.unitId === 'v2_crossbow' ? 55 : 85) : (t.unitId === 'v2_crossbow' ? 80 : 125); }

function makePlan(builds, upgrades, expand, earlyEveryWave, castUlt, opLog, tag) {
  return { earlyEveryWave, castUlt, runStep(ctx) {
    const b = ctx.battle;
    if (b.phase !== 'prep') return;
    for (const [pid, uid] of builds) {
      const pad = b.pads.find(p => p.id === pid);
      if (pad && !pad.towerUid && b.gold >= unitCost(uid)) {
        const r = b.build(pid, uid);
        opLog.push([tag, b.waveIdx, 'build', pid, uid, r.ok, r.why || '']);
        if (r.ok) return;
      }
    }
    for (const pid of upgrades) {
      const t = b.towers.find(t => t.padId === pid);
      if (t && t.level < 3 && b.gold >= upCost(t)) {
        const r = b.upgrade(t.uid);
        opLog.push([tag, b.waveIdx, 'upgrade', pid, `L${t.level}`, r.ok, r.why || '']);
        if (r.ok) return;
      }
    }
    for (const pid of expand) {
      const pad = b.pads.find(p => p.id === pid);
      if (pad && !pad.towerUid && b.gold >= 60) {
        const r = b.build(pid, 'v2_crossbow');
        opLog.push([tag, b.waveIdx, 'expand', pid, 'v2_crossbow', r.ok, r.why || '']);
        if (r.ok) return;
      }
    }
  } };
}
const OPLOG = [];
const STRAT_FACTORIES = {
  A_ref_balanced: () => makePlan([['P01','v2_crossbow'],['P03','v2_crossbow'],['P02','v2_sapper']],
    ['P01','P03','P02'], ['P05','P06'], true, true, OPLOG, 'A'),
  A2_ref_no_early: () => makePlan([['P01','v2_crossbow'],['P03','v2_crossbow'],['P02','v2_sapper']],
    ['P01','P03','P02'], ['P05','P06'], false, true, OPLOG, 'A2'),
  B_bend_aoe_drum: () => makePlan([['P01','v2_crossbow'],['P02','v2_drum'],['P03','v2_sapper']],
    ['P01','P03'], ['P06','P08'], true, true, OPLOG, 'B'),
  C_straight_no_up: () => makePlan([['P04','v2_crossbow'],['P07','v2_crossbow'],['P10','v2_crossbow']],
    [], [], false, false, OPLOG, 'C'),
};

// ---------- v5 攻击链路审计（统一事件 + ownerDef 归属） ----------
function auditChains(events) {
  const chains = new Map();
  let unattributableHits = 0;
  for (const e of events) {
    const aid = e.attackId;
    if (aid == null) {
      if (e.type === 'hit') unattributableHits++;   // 未带 attackId 的 hit 不可关联，如实记录
      continue;
    }
    if (!chains.has(aid)) chains.set(aid, { side: actorSide(e) });
    const c = chains.get(aid);
    if (e.type === 'attackCharge') { c.chargeT = e.t; c.chargeDur = e.chargeDur; if (c.side == null) c.side = actorSide(e); }
    else if (e.type === 'attackRelease') { c.releaseT = e.t; c.kind = e.kind; if (c.side == null) c.side = actorSide(e); }
    else if (e.type === 'shot') { c.shotT = e.t; if (c.side == null) c.side = actorSide(e); }
    else if (e.type === 'impact') c.impactT = e.t;
    else if (e.type === 'hit') c.hitT = e.t;
    else if (e.type === 'towerDamaged') c.damagedTowerT = e.t;
    else if (e.type === 'attackCancel') { c.cancel = e.reason; if (c.side == null) c.side = actorSide(e); }
  }
  const st = { tower: { n: 0, chargeToRelease: [], chargeDur: [], shotToHit: [], sameTShotHit: 0, cancels: 0 },
               enemy: { n: 0, chargeToRelease: [], chargeDur: [], shotToHit: [], sameTShotHit: 0, cancels: 0 } };
  for (const c of chains.values()) {
    const s = st[c.side];
    if (!s) continue;
    s.n++;
    if (c.cancel) { s.cancels++; continue; }
    if (c.chargeT != null && c.releaseT != null) {
      s.chargeToRelease.push(+(c.releaseT - c.chargeT).toFixed(3));
      if (c.chargeDur != null) s.chargeDur.push(+c.chargeDur.toFixed(3));
    }
    // 塔攻击：shot → hit（命中敌人）；敌攻击：attackRelease → towerDamaged（命中塔）
    const impactT = c.side === 'enemy' ? c.damagedTowerT : (c.hitT != null ? c.hitT : c.impactT);
    const releaseT = c.releaseT != null ? c.releaseT : c.shotT;
    if (releaseT != null && impactT != null) {
      const d = +(impactT - releaseT).toFixed(3);
      s.shotToHit.push(d);
      if (Math.abs(d) < 1e-6) s.sameTShotHit++;
    }
  }
  const med = a => a.length ? a.sort((x, y) => x - y)[Math.floor(a.length / 2)] : 0;
  return { tower: { chains: st.tower.n, chargeToReleaseMed: med(st.tower.chargeToRelease),
                    chargeDurMed: med(st.tower.chargeDur), releaseToImpactMed: med(st.tower.shotToHit),
                    sameTShotHit: st.tower.sameTShotHit, cancels: st.tower.cancels },
           enemy: { chains: st.enemy.n, chargeToReleaseMed: med(st.enemy.chargeToRelease),
                    chargeDurMed: med(st.enemy.chargeDur), releaseToImpactMed: med(st.enemy.shotToHit),
                    sameTShotHit: st.enemy.sameTShotHit, cancels: st.enemy.cancels },
           unattributableHits };
}

// ---------- 逐笔经济对账 ----------
function auditEconomy(events, stats, startGold) {
  const inBy = {}, outBy = {};
  for (const e of events) {
    if (e.type === 'goldIn') inBy[e.kind] = (inBy[e.kind] || 0) + e.amount;
    else if (e.type === 'goldOut') outBy[e.reason] = (outBy[e.reason] || 0) + e.amount;
  }
  const inTotal = Object.values(inBy).reduce((a, b) => a + b, 0);
  const outTotal = Object.values(outBy).reduce((a, b) => a + b, 0);
  return { inBy, outBy, inTotal, outTotal, inEqStats: inTotal === stats.goldEarned,
    finalGoldEq: startGold + inTotal - outTotal };
}

// ---------- 20 跑 ----------
const SEEDS = [20261229, 42, 7, 999, 31337];
const runs = [];
for (const [name, factory] of Object.entries(STRAT_FACTORIES)) {
  for (const seed of SEEDS) {
    const opStart = OPLOG.length;
    const res = runReplay({ level, seed, plan: factory() });
    const myOps = OPLOG.slice(opStart);
    const built = res.towerHp.map(t => `${t.pad}L${t.level}`).join(' ');
    const fails = myOps.filter(o => !o[5]);
    runs.push({ strategy: name, seed, win: !!(res.result && res.result.win), hp: res.result.hp,
      timeSec: Math.round(res.time), kills: res.stats.kills,
      leaks: res.waveStats.reduce((a, w) => a + w.leaked, 0),
      goldEarned: res.stats.goldEarned, earlyAmount: res.stats.earlyAmount,
      built, buildFails: fails.length, chains: auditChains(res.events),
      economy: auditEconomy(res.events, res.stats, level.level.startGold),
      waveLeaks: res.waveStats.map(w => w.leaked), earlyByWave: res.waveStats.map(w => w.early) });
  }
}

// ---------- 汇总 ----------
const stratNames = Object.keys(STRAT_FACTORIES);
console.log('== 20 跑汇总（4 策略 × 5 seed，每跑新建计划） ==');
for (const name of stratNames) {
  const rs = runs.filter(r => r.strategy === name);
  const wins = rs.filter(r => r.win).length;
  console.log(`  ${name}: ${wins}/5 胜 | HP=[${rs.map(r => r.hp).join(',')}] | 塔=${rs[0].built}${rs[0].buildFails ? ` (失败${rs[0].buildFails})` : ''}`);
}
console.log('\n== 攻击链路审计（主 seed 20261229，策略 A） ==');
const ra = runs.find(r => r.strategy === 'A_ref_balanced' && r.seed === 20261229);
console.log(`  塔: 链=${ra.chains.tower.chains} 蓄力中位=${ra.chains.tower.chargeToReleaseMed}s 释放→命中中位=${ra.chains.tower.releaseToImpactMed}s 同刻=${ra.chains.tower.sameTShotHit} 取消=${ra.chains.tower.cancels}`);
console.log(`  敌: 链=${ra.chains.enemy.chains} 蓄力中位=${ra.chains.enemy.chargeToReleaseMed}s 释放→伤塔中位=${ra.chains.enemy.releaseToImpactMed}s 同刻=${ra.chains.enemy.sameTShotHit} 取消=${ra.chains.enemy.cancels}`);
console.log(`  未带attackId的hit（不可关联）: ${ra.chains.unattributableHits}`);
console.log('\n== 逐笔经济对账（策略 A 主 seed） ==');
console.log(`  goldIn: ${JSON.stringify(ra.economy.inBy)} 合计=${ra.economy.inTotal} == stats ${ra.economy.inTotal === ra.goldEarned}`);
console.log(`  goldOut: ${JSON.stringify(ra.economy.outBy)} 合计=${ra.economy.outTotal}`);
console.log(`  期末恒等: 开局${level.level.startGold}+入${ra.economy.inTotal}-出${ra.economy.outTotal}=${ra.economy.finalGoldEq}`);
console.log('\n== 源 hash ==', JSON.stringify(HASHES));

const be = level.economy_v2.budgetExact;
if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify({ hashes: HASHES, runs, budgetExact: be, opLog: OPLOG }, null, 1));
process.exit(0);
