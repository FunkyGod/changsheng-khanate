#!/usr/bin/env node
/**
 * Data & rules validation for 《长生天之弓：汗国纪元》
 * - Cross-checks data/game_balance_config.json, data/waves_20_nodes.json,
 *   docs/05 ASCII maps (16x9), docs/08 MVP anchors and docs/09 platform budgets.
 * - Optionally checks data/i18n/display_names.zhCN.json coverage & sensitive words.
 * Does not modify product data or game code.
 * Usage: node tests/scripts/validate_data.mjs [--json <file>] [--quiet]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Recorder } from './lib/report.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');
const args = process.argv.slice(2);
const quiet = args.includes('--quiet');
const jsonIdx = args.indexOf('--json');
const outFile = jsonIdx >= 0 ? path.resolve(args[jsonIdx + 1]) : path.join(ROOT, 'tests/reports/data_validation.json');

const rec = new Recorder('data_validation', { log: !quiet });

function readJSON(rel) {
  const p = path.join(ROOT, rel);
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

function pyRound(x) {
  // Python round(): bankers rounding (half to even).
  const f = Math.floor(x);
  const diff = x - f;
  if (Math.abs(diff - 0.5) < 1e-9) return f % 2 === 0 ? f : f + 1;
  return Math.round(x);
}

function isValid16x9(m) {
  return Array.isArray(m) && m.length === 9 && m.every((r) => Array.isArray(r) && r.length === 16);
}

function parseDocsMaps() {
  const doc = fs.readFileSync(path.join(ROOT, 'docs/05_地图与关卡设计.md'), 'utf8').replace(/\r\n/g, '\n');
  const maps = {};
  const re = /### 2\.\d+[^\n]*`(map_[a-z_]+)`[\s\S]*?```text\n([\s\S]*?)```/g;
  let m;
  while ((m = re.exec(doc))) {
    const rows = m[2]
      .trim()
      .split('\n')
      .slice(1)
      .map((line) => line.trim().split(/\s+/).slice(1));
    maps[m[1]] = rows;
  }
  return maps;
}

function i18nKeyMatches(key, id) {
  const flat = key.toLowerCase();
  const leaf = flat.split('.').pop();
  if (id.match(/^N\d{2}$/)) {
    const num = Number(id.slice(1));
    return [id.toLowerCase(), `n${num}`, `node_${String(num).padStart(2, '0')}`, `node_${num}`, `node${num}`].includes(leaf) ||
      [id.toLowerCase(), `node_${String(num).padStart(2, '0')}`].includes(flat.split('.').slice(-2).join('.'));
  }
  return leaf === id || flat.endsWith(`.${id}`) || flat.split(/[.\]:]/).includes(id) || flat.includes(id);
}

function bfsShortest(grid, start, ends, passable) {
  const [sx, sy] = start;
  if (!grid[sy] || grid[sy][sx] === undefined) return null;
  const seen = new Set([`${sx},${sy}`]);
  const q = [[sx, sy, 0]];
  const endSet = new Set(ends.map(([x, y]) => `${x},${y}`));
  while (q.length) {
    const [x, y, d] = q.shift();
    if (endSet.has(`${x},${y}`)) return d;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || nx >= 16 || ny < 0 || ny >= 9) continue;
      const k = `${nx},${ny}`;
      if (seen.has(k)) continue;
      if (!passable.has(grid[ny][nx])) continue;
      seen.add(k);
      q.push([nx, ny, d + 1]);
    }
  }
  return null;
}

function flatten(obj, prefix = '') {
  const out = [];
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) out.push(...flatten(v, key));
    else out.push([key, v]);
  }
  return out;
}

// ---------------------------------------------------------------------------
rec.section('1. 文件与基础结构');
let cfg;
let waves;
try {
  cfg = readJSON('data/game_balance_config.json');
  rec.pass('game_balance_config.json 可解析');
} catch (e) {
  rec.fail('game_balance_config.json 解析失败', e.message);
  process.exit(1);
}
try {
  waves = readJSON('data/waves_20_nodes.json');
  rec.pass('waves_20_nodes.json 可解析');
} catch (e) {
  rec.fail('waves_20_nodes.json 解析失败', e.message);
  process.exit(1);
}

const bc = cfg.meta?.baseConstants || {};
rec.check(cfg.meta?.gridSize?.cols === 16 && cfg.meta?.gridSize?.rows === 9,
  '逻辑网格 16×9', `gridSize=${JSON.stringify(cfg.meta?.gridSize)}`, '16 cols × 9 rows');
rec.check(cfg.meta?.gridSize && bc.enemyBaseHp !== undefined, 'baseConstants 存在');
rec.check(bc.playerBaseHp === 20, '大帐初始生命 20', `实际 ${bc.playerBaseHp}`);
rec.check(JSON.stringify(bc.levelCostMultipliers) === JSON.stringify([1.0, 0.85, 1.25, 2.2, 3.1, 4.4]),
  '升级费用曲线 1.00/0.85/1.25/2.20/3.10/4.40 × C1', `实际 ${JSON.stringify(bc.levelCostMultipliers)}`);
rec.check(bc.sellRefundBase === 0.75 && bc.sellRefundAdvanced === 0.7, '出售返还 75%/70%');
rec.check(bc.respecBranchRefund === 0.8, '转职洗点返还 80%');
rec.check(bc.mobileMoveCooldownSec === 12 && bc.mobileRelocateStunSec === 1.5, '迁徙冷却 12s / 停射 1.5s');
rec.check(bc.earlyWaveBonusPerSec === 2.5, '提前开波奖励 2.5G/s');
rec.check(bc.maxCritChance === 0.9 && bc.bossMaxSlowRatio === 0.4 && bc.bossPercentDpsCapRatio === 0.06,
  '数值边界钳制（暴击≤0.9 / Boss减速≤0.4 / Boss百分比秒伤≤6%）');
rec.check(bc.baseCommandCap === 8 && bc.maxCommandCap === 14, '军令上限 8→14');

// ---------------------------------------------------------------------------
rec.section('2. 防御塔 / 转职 / 特殊设施');
const allowedAttackTypes = new Set([
  'direct_single', 'pierce_line', 'parabolic_aoe', 'displacement_shot',
  'chain_arc', 'ground_dot', 'percent_execute', 'summon_block', 'aura_econ',
]);
const allowedDamageTypes = new Set(['physical', 'alchemy', 'hybrid', 'true', 'none']);
const towerFactions = new Set(cfg.factions.map((f) => f.id));
const towerIds = [];
const branchIds = [];
let mobileBranchCount = 0;

for (const t of cfg.towers || []) {
  const prefix = `tower ${t.id}`;
  towerIds.push(t.id);
  rec.check(!!t.id && t.name && t.faction, `${prefix} 基础字段`);
  rec.check(towerFactions.has(t.faction), `${prefix} faction 引用`, `未知 faction=${t.faction}`);
  rec.check(Number.isFinite(t.c1) && t.c1 > 0, `${prefix} C1 为正数`, `c1=${t.c1}`);
  rec.check(allowedAttackTypes.has(t.attackType), `${prefix} attackType 合法`, `实际 ${t.attackType}`);
  rec.check(allowedDamageTypes.has(t.damageType), `${prefix} damageType 合法`, `实际 ${t.damageType}`);
  rec.check(Array.isArray(t.baseLevels) && JSON.stringify(t.baseLevels.map((l) => l.lv)) === '[1,2,3]',
    `${prefix} 基础等级 Lv1–3`, `实际 ${JSON.stringify((t.baseLevels || []).map((l) => l.lv))}`);
  rec.check(t.baseLevels?.every((l) => l.range > 0 && (t.attackType === 'aura_econ' || l.interval > 0)),
    `${prefix} Lv1–3 range/（攻击塔）interval > 0`);
  for (const [key, b] of Object.entries(t.branches || {})) {
    branchIds.push(b.id);
    const bp = `branch ${b.id}`;
    rec.check(['A', 'B'].includes(key), `${prefix} 分支槽位 ${key}`);
    rec.check(allowedAttackTypes.has(b.attackType), `${bp} attackType 合法`, `实际 ${b.attackType}`);
    rec.check(allowedDamageTypes.has(b.damageType), `${bp} damageType 合法`, `实际 ${b.damageType}`);
    rec.check(JSON.stringify((b.levels || []).map((l) => l.lv)) === '[4,5,6]', `${bp} 等级 Lv4–6`,
      `实际 ${JSON.stringify((b.levels || []).map((l) => l.lv))}`);
    rec.check(b.levels?.every((l) => l.range > 0 && (b.attackType === 'aura_econ' || l.interval > 0)),
      `${bp} Lv4–6 range/（攻击塔）interval > 0`);
  }
  rec.check(t.branches && Object.keys(t.branches).length === 2, `${prefix} 含 A/B 双转职分支`);
  // mobile branch flags: only 3 movable branches expected per docs/08
  for (const b of Object.values(t.branches || {})) {
    const mobile = b.mobile === true || (b.tags || []).includes('mobile');
    if (mobile) mobileBranchCount++;
  }
}
rec.check((cfg.towers || []).length === 9, '9 座基础塔', `实际 ${(cfg.towers || []).length}`);
rec.check(new Set(towerIds).size === towerIds.length, '基础塔 ID 唯一');
rec.check(branchIds.length === 18, '18 个转职终阶塔（9×2）', `实际 ${branchIds.length}`);
rec.check(new Set(branchIds).size === branchIds.length, '转职分支 ID 唯一');
rec.check(mobileBranchCount === 3, '可移动终阶塔 3 座（曼古歹/复合弓骑/镖骑）', `实际 ${mobileBranchCount}`);

const specials = Object.fromEntries((cfg.specialStructures || []).map((s) => [s.id, s]));
rec.check(!!specials.beacon_tower, '特殊设施 beacon_tower 存在');
rec.check(specials.beacon_tower?.range?.length === 2 && specials.beacon_tower?.critAura?.length === 2 &&
  specials.beacon_tower?.revealsStealth === true && specials.beacon_tower?.countersSandstorm === true &&
  specials.beacon_tower?.occupiesCommandCap === false, '烽火台 Lv1–2 / 显形 / 反沙暴 / 不占军令');
rec.check(specials.rum_vassal_camp?.levels?.length === 3 && specials.rum_vassal_camp?.unlockNode === 11,
  '罗姆附庸营 Lv1–3 / N11 解锁');

// ---------------------------------------------------------------------------
rec.section('3. 英雄 / 敌人 / Boss / 阵营 / 羁绊');
const heroes = cfg.heroes || [];
const heroIds = heroes.map((h) => h.id);
rec.check(heroes.length === 13 && new Set(heroIds).size === 13, '13 位英雄且 ID 唯一', `实际 ${heroes.length}`);
const rarityCount = heroes.reduce((a, h) => { a[h.rarity] = (a[h.rarity] || 0) + 1; return a; }, {});
rec.check(rarityCount.SSR === 4 && rarityCount.SR === 5 && rarityCount.R === 4,
  '稀有度分布 SSR4/SR5/R4', JSON.stringify(rarityCount));
for (const h of heroes) {
  rec.check(Number.isFinite(h.cd) && h.cd > 0 && Number.isFinite(h.ultDmg) && h.ultDmg >= 0 &&
    (h.ultDmg > 0 || ['control', 'support'].includes(h.ultType)) && !!h.ultType,
    `hero ${h.id} cd/ultDmg/ultType 合法`, `cd=${h.cd} ultDmg=${h.ultDmg} type=${h.ultType}`);
  rec.check(!!h.star5Destiny?.name && !!h.star5Destiny?.effect, `hero ${h.id} 五星命运存在`);
}
const heroBy = Object.fromEntries(heroes.map((h) => [h.id, h]));
rec.check(heroBy.hero_genghis?.cd === 42 && heroBy.hero_subutai?.cd === 38 && heroBy.hero_guokan?.cd === 30,
  'MVP 三英雄大招 CD 42/38/30', `实际 ${heroBy.hero_genghis?.cd}/${heroBy.hero_subutai?.cd}/${heroBy.hero_guokan?.cd}`);
rec.check(heroBy.hero_genghis?.rarity === 'SSR' && heroBy.hero_subutai?.rarity === 'SSR' && heroBy.hero_guokan?.rarity === 'SR',
  'MVP 三英雄稀有度 SSR/SSR/SR');

const enemies = cfg.enemies || [];
const enemyIds = enemies.map((e) => e.id);
const enemyBy = Object.fromEntries(enemies.map((e) => [e.id, e]));
rec.check(enemies.length === 26 && new Set(enemyIds).size === 26, '26 种敌人且 ID 唯一', `实际 ${enemies.length}`);
for (const e of enemies) {
  rec.check(e.hpMult > 0 && e.speed > 0 && Number.isFinite(e.gold) && e.gold >= 0 && Number.isFinite(e.leak) &&
    e.leak >= 0 && e.armor >= 0 && (e.res ?? 0) >= 0 && Array.isArray(e.tags) && e.tags.length > 0,
    `enemy ${e.id} 字段合法`);
}
const bosses = cfg.bosses || [];
const bossIds = bosses.map((b) => b.id);
const bossBy = Object.fromEntries(bosses.map((b) => [b.id, b]));
rec.check(bosses.length === 7 && new Set(bossIds).size === 7, '7 位 Boss 且 ID 唯一', `实际 ${bosses.length}`);
const expectedBossNodes = { boss_jalal: 4, boss_bahadur: 7, boss_baghdad: 10, boss_bela: 16, boss_hojo: 18, boss_viet_java: 19, boss_baibars: 20 };
for (const b of bosses) {
  rec.check(b.node === expectedBossNodes[b.id], `boss ${b.id} 节点=${expectedBossNodes[b.id]}`, `实际 node=${b.node}`);
  rec.check(b.hpMult > 0 && b.speed > 0 && b.leak > 0, `boss ${b.id} 数值字段合法`);
}
rec.check((cfg.factions || []).length === 5, '5 个阵营');
rec.check((cfg.synergies || []).length === 7 && new Set(cfg.synergies.map((s) => s.id)).size === 7, '7 条羁绊且 ID 唯一');

// ---------------------------------------------------------------------------
rec.section('4. 地图拓扑（docs/05 ASCII 解析 + BFS）');
const docsMaps = parseDocsMaps();
const cfgMaps = cfg.maps || [];
rec.check(cfgMaps.length === 7, '7 张地图', `实际 ${cfgMaps.length}`);
rec.check(Object.keys(docsMaps).length === 7, 'docs/05 可解析 7 张 ASCII 地图', `实际 ${Object.keys(docsMaps).length}`);
const mapById = Object.fromEntries(cfgMaps.map((m) => [m.id, m]));
for (const [id, grid] of Object.entries(docsMaps)) {
  rec.check(isValid16x9(grid), `map ${id} ASCII 为 16×9`, `rows=${grid.length}`);
  const cfgMap = mapById[id];
  if (!cfgMap) { rec.fail(`map ${id} 存在于 docs 但未在 config 中`); continue; }
  const counts = {};
  const starts = [];
  const ends = [];
  for (let y = 0; y < 9; y++) for (let x = 0; x < 16; x++) {
    const c = grid[y][x];
    counts[c] = (counts[c] || 0) + 1;
    if (c === 'S') starts.push([x, y]);
    if (c === 'E') ends.push([x, y]);
  }
  for (const t of ['T', 'H', 'M', 'B']) {
    rec.check((cfgMap.slots?.[t] || 0) === (counts[t] || 0), `map ${id} 塔位 ${t} 计数一致`,
      `config=${cfgMap.slots?.[t]} grid=${counts[t] || 0}`);
  }
  const sortPts = (a) => [...a].sort((p, q) => p[0] - q[0] || p[1] - q[1]).map((p) => p.join(',')).join(';');
  rec.check(sortPts(starts) === sortPts(cfgMap.starts || []), `map ${id} starts 坐标一致`,
    `config=${JSON.stringify(cfgMap.starts)} grid=${JSON.stringify(starts)}`);
  rec.check(sortPts(ends) === sortPts(cfgMap.ends || []), `map ${id} ends 坐标一致`,
    `config=${JSON.stringify(cfgMap.ends)} grid=${JSON.stringify(ends)}`);
  // BFS: routes differ by environment rules (walls breakable in siege_wall, ice shortcut separately, naval path)
  let passable = new Set(['S', 'E', '.']);
  if (cfgMap.env === 'siege_wall') passable = new Set(['S', 'E', '.', '=']);
  if (cfgMap.env === 'typhoon') passable = new Set(['S', 'E', '.', 'W']);
  const dists = (cfgMap.starts || []).map((s) => bfsShortest(grid, s, cfgMap.ends || [], passable));
  const finite = dists.filter((d) => d !== null);
  const route = finite.length ? Math.max(...finite) : null;
  rec.check(route === cfgMap.routeLen, `map ${id} BFS 路长=${cfgMap.routeLen}`, `实际 ${route} (dists=${JSON.stringify(dists)})`);
  if (cfgMap.env === 'siege_wall') {
    rec.check(Math.min(...finite) === cfgMap.secondaryRouteLen, `map ${id} 次路长=${cfgMap.secondaryRouteLen}`, `实际 ${Math.min(...finite)}`);
  }
  if (cfgMap.env === 'ice_river') {
    const iceD = bfsShortest(grid, cfgMap.starts[0], cfgMap.ends, new Set(['S', 'E', '.', '=']));
    rec.check(iceD === cfgMap.iceRouteLen, `map ${id} 冰封捷径=${cfgMap.iceRouteLen}`, `实际 ${iceD}`);
  }
  if (cfgMap.env === 'typhoon') {
    const water = bfsShortest(grid, [0, 1], [[15, 1]], new Set(['S', 'E', 'W']));
    rec.check(water === cfgMap.waterRouteLen, `map ${id} 水路长=${cfgMap.waterRouteLen}`, `实际 ${water}`);
  }
  if (cfgMap.vassalDiscountSlot) {
    const [vx, vy] = cfgMap.vassalDiscountSlot;
    rec.check(grid[vy]?.[vx] === 'T', `map ${id} 附庸营折扣位 ${cfgMap.vassalDiscountSlot} 为 T`, `实际 ${grid[vy]?.[vx]}`);
  }
}
const expectedEnvs = {
  map_steppe: 'clear', map_central_asia: 'sandstorm', map_west_asia: 'siege_wall',
  map_east_europe: 'ice_river', map_kamikaze: 'typhoon', map_jungle: 'jungle_mud', map_ain_jalut: 'feigned_retreat',
};
for (const [id, env] of Object.entries(expectedEnvs)) {
  rec.check(mapById[id]?.env === env, `map ${id} 环境=${env}`, `实际 ${mapById[id]?.env}`);
}
rec.check(mapById.map_ain_jalut?.effectiveBossRouteLen === 37.6, 'N20 有效首领路长 37.6（32+2.8*2）',
  `实际 ${mapById.map_ain_jalut?.effectiveBossRouteLen}`);

// ---------------------------------------------------------------------------
rec.section('5. 20 节点与 262 波次一致性');
const cfgNodes = cfg.nodes || [];
const waveNodes = waves.nodes || [];
const nodeById = Object.fromEntries(cfgNodes.map((n) => [n.id, n]));
rec.check(cfgNodes.length === 20 && new Set(cfgNodes.map((n) => n.id)).size === 20, '20 个节点且 ID 唯一', `实际 ${cfgNodes.length}`);
rec.check(cfgNodes.every((n, i) => n.id === i + 1), '节点 ID 连续 N1–N20');
rec.check(waves.nodeCount === 20 && waveNodes.length === 20, '波次表含 20 节点');
rec.check(waves.totalWaveCount === 262 && waveNodes.reduce((s, n) => s + n.totalWaves, 0) === 262,
  '总波次 262', `declared=${waves.totalWaveCount} sum=${waveNodes.reduce((s, n) => s + n.totalWaves, 0)}`);
rec.check(waves.version === cfg.meta.version, '波次表 version 与 config meta.version 一致');

const mapIds = new Set(cfgMaps.map((m) => m.id));
let totalComputedWaves = 0;
let allWavesOk = true;

for (const n of cfgNodes) {
  const p = `N${String(n.id).padStart(2, '0')}`;
  const wv = waveNodes.find((x) => x.nodeId === n.id);
  rec.check(!!wv, `${p} 在波次表存在`);
  if (!wv) { allWavesOk = false; continue; }
  rec.check(mapIds.has(n.map), `${p} 地图引用存在`, `未知 map=${n.map}`);
  rec.check(n.boss === null ? bossBy : true, `${p} 无 Boss 节点 boss=null`, `实际 ${n.boss}`);
  if (n.boss) rec.check(!!bossBy[n.boss], `${p} Boss 引用存在`, `未知 boss=${n.boss}`);
  if (n.boss) rec.check(!!bossBy[n.boss] && bossBy[n.boss].node === n.id, `${p} Boss.node 与节点一致`);
  rec.check(wv.map === n.map && wv.difficulty === n.difficulty && wv.startGold === n.startGold &&
    wv.totalWaves === n.waves && wv.waves.length === n.waves &&
    wv.name === n.name, `${p} 波次表头与 config 一致`, `name/map/difficulty/startGold/waves`);
  rec.check(n.tributePerMin > 0, `${p} tributePerMin > 0`);
  const bossWaves = wv.waves.filter((w) => w.bossId).map((w) => w.wave);
  if (n.boss) {
    rec.check(bossWaves.length === 1 && bossWaves[0] === wv.waves.length && wv.waves.at(-1).bossId === n.boss,
      `${p} 仅尾波 W${wv.waves.length} 出现 Boss ${n.boss}`, `bossWaves=${JSON.stringify(bossWaves)}`);
  } else {
    rec.check(bossWaves.length === 0, `${p} 非 Boss 节点无 Boss 波次`, `bossWaves=${JSON.stringify(bossWaves)}`);
  }

  let cum = n.startGold;
  for (let i = 0; i < wv.waves.length; i++) {
    const w = wv.waves[i];
    const wNum = i + 1;
    const wp = `${p} W${wNum}`;
    if (w.wave !== wNum) { rec.fail(`${wp} 波次序号连续`, `实际 wave=${w.wave}`); allWavesOk = false; }
    if (!Array.isArray(w.groups) || w.groups.length === 0) { rec.fail(`${wp} 含出怪组`); allWavesOk = false; continue; }
    let ok = true;
    for (const g of w.groups) {
      if (!enemyBy[g.enemyId]) { rec.fail(`${wp} 敌人引用存在`, `未知 ${g.enemyId}`); ok = false; }
      if (!(Number.isInteger(g.count) && g.count > 0)) { rec.fail(`${wp} count 正整数`, JSON.stringify(g)); ok = false; }
      if (!(g.interval > 0)) { rec.fail(`${wp} interval > 0`, JSON.stringify(g)); ok = false; }
    }
    // Recompute formulas from config (independent of generator output)
    const hpScExact = 1.0 + 0.145 * (wNum - 1) + 0.018 * Math.max(0, wNum - 6) ** 2;
    const gScExact = n.difficulty ** cfg.idleEconomy.goldPerNodeExponent * (0.42 + 0.015 * (wNum - 1));
    const hpSc = pyRound(hpScExact * 1000) / 1000;
    const gSc = pyRound(gScExact * 1000) / 1000;
    if (Math.abs(hpSc - w.hpScale) > 1e-9) { rec.fail(`${wp} hpScale 公式`, `expect ${hpSc} actual ${w.hpScale}`); ok = false; }
    if (Math.abs(gSc - w.goldScale) > 1e-9) { rec.fail(`${wp} goldScale 公式`, `expect ${gSc} actual ${w.goldScale}`); ok = false; }
    let waveHp = 0;
    let killGold = 0;
    for (const g of w.groups) {
      const em = enemyBy[g.enemyId];
      if (!em) continue;
      const unitHp = bc.enemyBaseHp * n.difficulty * em.hpMult * hpScExact;
      const unitShield = unitHp * (em.shieldMult ?? 0);
      waveHp += (unitHp + unitShield) * g.count;
      killGold += pyRound(em.gold * gScExact) * g.count;
    }
    if (w.bossId) {
      const bm = bossBy[w.bossId];
      if (bm) {
        const wf = 1.0 + 0.08 * (wv.totalWaves - 10);
        const bHp = bc.enemyBaseHp * n.difficulty * bm.hpMult * wf;
        const bSh = bc.enemyBaseHp * n.difficulty * bm.shieldMult * wf;
        waveHp += bHp + bSh;
        killGold += pyRound(120 * gScExact);
      }
    }
    const expectHp = pyRound(waveHp);
    const wbBase = cfg.idleEconomy.waveBonusBase ?? 34;
    const wbStep = cfg.idleEconomy.waveBonusStep ?? 8;
    const expectBonus = pyRound(wbBase * n.difficulty ** 0.22 + wbStep * wNum);
    if (Math.abs(expectHp - w.totalWaveHp) > 1) { rec.fail(`${wp} totalWaveHp 公式`, `expect ${expectHp} actual ${w.totalWaveHp}`); ok = false; }
    if (killGold !== w.killGold) { rec.fail(`${wp} killGold 公式`, `expect ${killGold} actual ${w.killGold}`); ok = false; }
    if (expectBonus !== w.waveBonus) { rec.fail(`${wp} waveBonus 公式`, `expect ${expectBonus} actual ${w.waveBonus}`); ok = false; }
    if (w.cumGoldBeforeWave !== cum) { rec.fail(`${wp} cumGoldBeforeWave 连续性`, `expect ${cum} actual ${w.cumGoldBeforeWave}`); ok = false; }
    cum = w.cumGoldBeforeWave + w.killGold + w.waveBonus;
    if (cum !== w.cumGoldAfterWave) { rec.fail(`${wp} cumGoldAfterWave`, `expect ${cum} actual ${w.cumGoldAfterWave}`); ok = false; }
    if (!ok) allWavesOk = false;
    totalComputedWaves++;
  }
  rec.check(wv.goldBeforeFinalWave === wv.waves.at(-1).cumGoldBeforeWave &&
    wv.totalStageGold === wv.waves.at(-1).cumGoldAfterWave, `${p} 金币汇总字段一致`,
    `before=${wv.goldBeforeFinalWave} after=${wv.totalStageGold}`);
}
rec.check(totalComputedWaves === 262, '逐波校验覆盖 262 波', `覆盖 ${totalComputedWaves}`);
rec.check(allWavesOk, '全部 262 波公式/引用/金币连续校验');
const usedEnemyIds = new Set(waveNodes.flatMap((n) => n.waves.flatMap((w) => w.groups.map((g) => g.enemyId))));
rec.check(usedEnemyIds.size === 26 && enemyIds.every((id) => usedEnemyIds.has(id)), '26 种敌人全部在波次中出现',
  `used=${usedEnemyIds.size} missing=${enemyIds.filter((id) => !usedEnemyIds.has(id)).join(',')}`);

// MVP N04 anchors (docs/08 §1.5)
rec.section('6. 权威锚点（docs/08 MVP N04 / docs/09 平台预算）');
const n4 = nodeById[4];
const w4 = waveNodes.find((n) => n.nodeId === 4);
const last4 = w4?.waves?.at(-1);
rec.check(n4?.startGold === 500, 'N04 开局金币 500G', `实际 ${n4?.startGold}`);
// docs/18 approved wave-pool rotation; docs/08 + docs/17 update the anchor.
rec.check(w4?.goldBeforeFinalWave === 2774, 'N04 W12 前累计金币 2774G', `实际 ${w4?.goldBeforeFinalWave}`);
rec.check(w4?.totalStageGold === 3094, 'N04 总金币 3094G', `实际 ${w4?.totalStageGold}`);
rec.check(last4?.hpScale === 3.243 && last4?.goldScale === 0.661, 'N04 W12 hpScale=3.243 / goldScale=0.661',
  `实际 ${last4?.hpScale}/${last4?.goldScale}`);
const bj = bossBy.boss_jalal;
rec.check(bj?.armor === 60 && bj?.res === 25 && bj?.speed === 1.05 && bj?.leak === 6 && bj?.hpMult === 70,
  'boss_jalal 面板 护甲60/炼抗25/移速1.05/扣血6/hpMult70', JSON.stringify(bj));
const bjHp = bc.enemyBaseHp * n4?.difficulty * bj?.hpMult * (1 + 0.08 * (w4?.totalWaves - 10));
rec.check(bjHp === 17458, 'boss_jalal 入场 HP=17458', `实际 ${bjHp}`);
rec.check(w4?.waves?.length === 12, 'N04 共 12 波', `实际 ${w4?.waves?.length}`);

const mg = cfg.miniGame || {};
rec.check(mg.packageBudget?.totalZipMB === 30 && mg.packageBudget?.firstPackMB === 5 &&
  mg.packageBudget?.zonePackMB === 3 && mg.packageBudget?.audioMB === 8 &&
  mg.packageBudget?.bootToClickSec === 3.0, 'miniGame 包体/首屏预算 30/5/3/8MB & 3.0s');
rec.check(mg.performance?.targetFps === 60 && mg.performance?.minFps === 30 &&
  mg.performance?.maxDrawCalls === 60 && mg.performance?.maxUnitsOnScreen === 120 &&
  mg.performance?.defaultBattleSpeed === 2, 'miniGame 性能预算 60/30fps · 60 draw · 120 单位 · 2×');
rec.check(mg.session?.waveCheckpoint === true && mg.session?.maxWaveSec === 55 && mg.session?.bossWaveMaxSec === 90,
  'miniGame 断点续战/单波限时 55s/Boss 90s');
rec.check((mg.adSlots || []).length === 5, 'miniGame 5 个广告点位', `实际 ${(mg.adSlots || []).length}`);
rec.check(cfg.idleEconomy?.maxOfflineHours === 12 && cfg.idleEconomy?.offlineEfficiencyBase === 0.75,
  '离线纳贡 12h 上限 / 75% 效率');
rec.check((cfg.prestige?.talents || []).length === 8, '分封天赋 8 项', `实际 ${(cfg.prestige?.talents || []).length}`);

// ---------------------------------------------------------------------------
rec.section('7. i18n 显示名覆盖与合规敏感词');
const i18nRel = 'data/i18n/display_names.zhCN.json';
const i18nPath = path.join(ROOT, i18nRel);
const expectedDisplay = {
  nodes: {
    N01: '苍狼原·河源营地', N02: '金帐王庭', N03: '碎叶七川', N04: '黄金谷·撒兰', N05: '赤沙荒漠',
    N06: '雪脊山口', N07: '五河边境', N08: '星焰高原', N09: '孔雀绿洲', N10: '千塔之城·围城',
    N11: '双鹰原', N12: '玫瑰绿洲·双城', N13: '长河草原', N14: '黑土平原', N15: '黑鹰原野',
    N16: '冰河渡口', N17: '碧海归帆', N18: '东溟风暴湾', N19: '藤江迷雾泽', N20: '狮王之谷·决战',
  },
  maps: {
    map_steppe: '苍狼原', map_central_asia: '黄金谷沙海', map_west_asia: '千塔之城',
    map_east_europe: '冰河原野', map_kamikaze: '风暴海湾', map_jungle: '藤江雨泽', map_ain_jalut: '狮王之谷',
  },
  bosses: {
    boss_jalal: '银沙狼主·扎兰', boss_bahadur: '鎏金象王·雷岳', boss_baghdad: '千塔之城·黄金禁卫',
    boss_bela: '霜冠君主·贝洛', boss_hojo: '沧溟风主·北条', boss_viet_java: '藤江雾主 & 雨林象王',
    boss_baibars: '金沙狮王·拜巴',
  },
  heroes: {
    hero_genghis: '苍狼可汗·铁木', hero_subutai: '疾风统帅·速白', hero_hulagu: '焚炎领主·旭烈',
    hero_kublai: '龙纹大帝·忽必', hero_batu: '霜帐君主·拔都', hero_chagatai: '飓沙法王·察哈',
    hero_tolui: '虚影谋主·拖雷', hero_guokan: '轰雷将军·郭侃', hero_jebe: '穿杨神射·哲别',
    hero_jelme: '狼牙先锋·者勒', hero_muqali: '鎏金太师·木华', hero_uriyangkhadai: '藤林奇将·兀良',
    hero_rum_sultan: '双鹰盟主·凯霍',
  },
};
const sensitivePatterns = [
  ['真实历史屠杀/焚城类', /屠城|灭族|大屠杀|斩首|焚城|焚毁|火烧巴格达|京观/],
  ['掠夺/殖民用语', /掠夺|洗劫|附庸|臣服|岁贡/],
  ['神风/中日历史情绪', /神风|元寇|倭寇|kamikaze/i],
  ['宗教战争元素', /十字军|圣战|哈里发|圣殿骑士|异教徒|圣光|阿拔斯/],
  ['真实历史宿敌/人名', /成吉思汗|扎兰丁|拜巴尔斯|速不台|旭烈兀|忽必烈|花剌子模|马穆鲁克|铁木真|凯霍斯鲁|北条时宗|陈兴道|拉登·维查亚|贝拉四世|巴哈杜尔/],
  ['真实地名+征服叙事', /征服撒马尔罕|踏破巴格达|日本败退|巴格达|撒马尔罕/],
];

if (!fs.existsSync(i18nPath)) {
  rec.pending('i18n display_names.zhCN.json 尚未交付（覆盖/敏感词校验待文件出现后自动启用）');
} else {
  let i18n;
  try {
    i18n = JSON.parse(fs.readFileSync(i18nPath, 'utf8'));
    rec.pass('i18n display_names.zhCN.json 可解析');
  } catch (e) {
    rec.fail('i18n display_names.zhCN.json 解析失败', e.message);
    i18n = null;
  }
  if (i18n) {
    const flat = flatten(i18n);
    const values = flat.map(([, v]) => (typeof v === 'string' ? v : JSON.stringify(v)));
    rec.check(flat.length >= 90, '显示名条目数量 ≥ 90（覆盖节点/地图/Boss/英雄/塔/敌人/技能等）', `实际 ${flat.length}`);
    for (const [cat, table] of Object.entries(expectedDisplay)) {
      for (const [id, expected] of Object.entries(table)) {
        const hasKey = flat.some(([k]) => i18nKeyMatches(k, id));
        rec.check(hasKey, `i18n 覆盖 ${cat}.${id}`, '未找到以该内部 ID 为键的条目');
        const hasValue = values.some((v) => v === expected || v.includes(expected));
        rec.check(hasValue, `i18n 显示名 ${id} = 「${expected}」`, '未找到对应演义化显示名');
      }
    }
    const requiredIds = [
      ...towerIds, ...branchIds, ...heroIds, ...enemyIds, ...bossIds, ...cfgMaps.map((m) => m.id),
      'beacon_tower', 'rum_vassal_camp', ...(cfg.factions || []).map((f) => f.id),
    ];
    const missingIds = [];
    for (const id of requiredIds) {
      const found = flat.some(([k]) => i18nKeyMatches(k, id));
      if (!found) missingIds.push(id);
    }
    rec.check(missingIds.length === 0, 'i18n 覆盖全部内部 ID（塔/分支/英雄/敌人/Boss/地图/设施/阵营）',
      `缺失 ${missingIds.length}: ${missingIds.slice(0, 20).join(', ')}`);
    for (let i = 1; i <= 20; i++) {
      const id = `N${String(i).padStart(2, '0')}`;
      rec.check(flat.some(([k]) => i18nKeyMatches(k, id)), `i18n 覆盖 nodes.${id}`, '缺少 node_XX 键');
    }
    for (const [label, re] of sensitivePatterns) {
      const hits = flat.filter(([, v]) => typeof v === 'string' && re.test(v));
      rec.check(hits.length === 0, `i18n 敏感词扫描：${label}`, `命中 ${hits.length}: ${hits.slice(0, 5).map(([k, v]) => `${k}=${v}`).join('; ')}`);
    }
  }
}

// ---------------------------------------------------------------------------
const out = rec.write(outFile);
rec.printSummary();
console.log(`[REPORT] ${out}`);
process.exit(rec.exitCode());
