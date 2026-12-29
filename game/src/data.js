import configJson from '../../data/game_balance_config.json';
import wavesJson from '../../data/waves_20_nodes.json';
import { DisplayName, EXTRA_NAMES, envName } from './names.js';

export const CFG = configJson;
export const WAVES = wavesJson;

export const BASE = CFG.meta.baseConstants;

export const towerById = {};
CFG.towers.forEach(t => { towerById[t.id] = t; });
export const specialById = {};
CFG.specialStructures.forEach(s => { specialById[s.id] = s; });
export const heroById = {};
CFG.heroes.forEach(h => { heroById[h.id] = h; });
export const enemyById = {};
CFG.enemies.forEach(e => { enemyById[e.id] = e; });
export const bossById = {};
CFG.bosses.forEach(b => { bossById[b.id] = b; });
export const nodeById = {};
CFG.nodes.forEach(n => { nodeById[n.id] = n; });
export const synById = {};
CFG.synergies.forEach(s => { synById[s.id] = s; });
export const waveNodeById = {};
WAVES.nodes.forEach(n => { waveNodeById[n.nodeId] = n; });
export const mapCfgById = {};
CFG.maps.forEach(m => { mapCfgById[m.id] = m; });

// ---- 7 张 16x9 地图（权威来源 docs/05 §二，已用 BFS 校验）----
export const MAPS = {
  map_steppe: {
    id: 'map_steppe', name: '苍狼原', env: 'clear', routeLen: 35,
    ascii: [
      '################',
      '###T......H#####',
      'S....#TM#..#####',
      '##########.#T###',
      '##T........#####',
      '###.#TMT########',
      '###............E',
      '####T###T##H####',
      '################',
    ],
    starts: [[0, 2]], ends: [[15, 6]],
  },
  map_central_asia: {
    id: 'map_central_asia', name: '黄金谷沙海', env: 'sandstorm', routeLen: 33,
    ascii: [
      '################',
      '##T##B###T##B###',
      'S......#......##',
      '###M##.#.##M#.##',
      '###T...H...T#..E',
      '####.#####.#####',
      '##T........#H###',
      '########T###T###',
      '################',
    ],
    starts: [[0, 2]], ends: [[15, 4]],
  },
  map_west_asia: {
    id: 'map_west_asia', name: '千塔之城', env: 'siege_wall', routeLen: 18,
    ascii: [
      '######WW########',
      'S....#WW#T...###',
      '###T..=...=#.###',
      '######=H##=H.###',
      '##....=...=....E',
      '#B.#T#=.T#=#T###',
      'S..###WW#T#TM###',
      '####T#WW########',
      '######WW########',
    ],
    starts: [[0, 1], [0, 6]], ends: [[15, 4]],
  },
  map_east_europe: {
    id: 'map_east_europe', name: '冰河原野', env: 'ice_river', routeLen: 24,
    ascii: [
      '######W#########',
      'S....TW#T..#####',
      '##T#..=...######',
      '####.HW##.#H####',
      '###T.#W##......E',
      '####.#W###M#.###',
      '##M..#W####T.###',
      '####.........###',
      '####T#W#T##T####',
    ],
    starts: [[0, 1]], ends: [[15, 4]],
  },
  map_kamikaze: {
    id: 'map_kamikaze', name: '风暴海湾', env: 'typhoon', routeLen: 21,
    ascii: [
      'WWWWWWWWWWWWWWWW',
      'SWWWWWWWWWWWWWWE',
      '##T#H##T##H##T##',
      '################',
      'S....#M##.....##',
      '###T.##H#.#M#.##',
      '####......#T#..E',
      '##T###T###T#####',
      '################',
    ],
    starts: [[0, 1], [0, 4]], ends: [[15, 1], [15, 6]],
    waterRouteStart: 0, landRouteStart: 1, waterRouteEnd: 0, landRouteEnd: 1,
  },
  map_jungle: {
    id: 'map_jungle', name: '藤江雨泽', env: 'jungle_mud', routeLen: 23,
    ascii: [
      '################',
      '##B#########B###',
      'S....#WW#....###',
      '##T#.#WW#.#T.###',
      '####.#H##.##...E',
      '###T......#H#T##',
      '#####T##T#######',
      '######T#####T###',
      '################',
    ],
    starts: [[0, 2]], ends: [[15, 4]],
  },
  map_ain_jalut: {
    id: 'map_ain_jalut', name: '狮王之谷', env: 'feigned_retreat', routeLen: 32,
    ascii: [
      '################',
      'S.....#T#......#',
      '###M#..H..##M#.#',
      '#TT##.###.#B##.#',
      '####...H....T#.E',
      '###T.#####.#####',
      '####.......#HT##',
      '######T##T######',
      '################',
    ],
    starts: [[0, 1]], ends: [[15, 4]],
  },
};

const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const MAP_W = 16, MAP_H = 9;

export function gridOf(mapId) {
  const m = MAPS[mapId];
  const g = [];
  for (let y = 0; y < MAP_H; y++) {
    g.push(m.ascii[y].split(''));
  }
  return g;
}

// 根据地图与状态生成可用路线（BFS 反向距离场）
export function buildRoute(mapId, opts = {}) {
  const map = MAPS[mapId];
  const grid = gridOf(mapId);
  const from = opts.from || map.starts[0];
  const to = opts.to || map.ends[0];
  const allowIce = !!opts.allowIce;
  const flying = !!opts.flying;
  const passable = (x, y) => {
    if (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H) return false;
    const c = grid[y][x];
    if (flying) return c === 'W' || c === 'S' || c === 'E';
    if (c === '=') {
      if (map.env === 'ice_river') return allowIce;
      return true; // west asia walls are traversable gate lanes
    }
    return c === '.' || c === 'S' || c === 'E';
  };
  const key = (x, y) => y * MAP_W + x;
  const dist = new Int16Array(MAP_W * MAP_H).fill(-1);
  const q = [[to[0], to[1]]];
  dist[key(to[0], to[1])] = 0;
  let head = 0;
  while (head < q.length) {
    const [x, y] = q[head++];
    for (const [dx, dy] of DIRS) {
      const nx = x + dx, ny = y + dy;
      if (!passable(nx, ny)) continue;
      if (dist[key(nx, ny)] !== -1) continue;
      dist[key(nx, ny)] = dist[key(x, y)] + 1;
      q.push([nx, ny]);
    }
  }
  if (dist[key(from[0], from[1])] < 0) return null;
  const route = [[from[0], from[1]]];
  let cx = from[0], cy = from[1];
  let guard = 0;
  while (!(cx === to[0] && cy === to[1]) && guard++ < 200) {
    let best = null, bestD = dist[key(cx, cy)];
    for (const [dx, dy] of DIRS) {
      const nx = cx + dx, ny = cy + dy;
      if (!passable(nx, ny)) continue;
      const d = dist[key(nx, ny)];
      if (d >= 0 && d < bestD) { bestD = d; best = [nx, ny]; }
    }
    if (!best) break;
    route.push(best);
    cx = best[0]; cy = best[1];
  }
  return { route, dist, from, to, len: route.length - 1 };
}

// 将 map 中所有可建塔位整理成数组
export function mapSlots(mapId) {
  const grid = gridOf(mapId);
  const slots = [];
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const c = grid[y][x];
      if (c === 'T' || c === 'H' || c === 'M' || c === 'B') slots.push({ x, y, type: c, key: x + ',' + y });
    }
  }
  return slots;
}

export function nodeDisplayName(nodeId) {
  return DisplayName('N' + nodeId);
}
export function display(id, fallback) {
  if (id != null && EXTRA_NAMES[String(id)]) return EXTRA_NAMES[String(id)];
  const r = DisplayName(id, '');
  if (r && r !== String(id)) return r;
  return fallback || r || String(id);
}

// 资源 / 塔 / 英雄美术路径
export function towerArtUrl(baseId, level, branch) {
  if (baseId === 'beacon_tower') return 'assets/towers/beacon_tower_lv' + (level >= 2 ? 2 : 1) + '.webp';
  if (baseId === 'rum_vassal_camp') return 'assets/towers/rum_vassal_camp_lv' + Math.min(3, level) + '.webp';
  let assetId = baseId;
  if (level >= 4 && branch) {
    const t = towerById[baseId];
    if (t && t.branches[branch]) assetId = t.branches[branch].id;
  }
  const url = 'assets/towers/' + assetId + '_lv' + level + '.webp';
  return url;
}

export function enemyArtUrl(defId) {
  return 'assets/enemies/' + defId + '.webp';
}

const BOSS_ART_BASE = {
  boss_viet_java_tran: 'boss_viet_java_tran',
  boss_viet_java_raden: 'boss_viet_java_raden',
};
export function bossArtUrl(defId, phase) {
  const p = Math.max(1, Math.min(3, phase || 1));
  if (defId === 'boss_viet_java_tran') return 'assets/bosses/boss_viet_java_tran_piece_p' + Math.min(2, p) + '.webp';
  if (defId === 'boss_viet_java_raden') return 'assets/bosses/boss_viet_java_raden_piece_p' + Math.min(2, p) + '.webp';
  if (defId === 'boss_baibars') return 'assets/bosses/boss_baibars_piece_p' + p + '.webp';
  return 'assets/bosses/' + defId + '_piece_p' + Math.min(2, p) + '.webp';
}
export function bossIconUrl(defId) {
  if (defId === 'boss_viet_java') return 'assets/bosses/boss_viet_java_tran_icon.webp';
  return 'assets/bosses/' + defId + '_icon.webp';
}
export function bossPortraitUrl(defId) {
  if (defId === 'boss_viet_java') return 'assets/bosses/boss_viet_java_tran_portrait.webp';
  return 'assets/bosses/' + defId + '_portrait.webp';
}
export function heroPortraitUrl(hid) { return 'assets/heroes/' + hid + '_portrait.webp'; }
export function heroIconUrl(hid) { return 'assets/heroes/' + hid + '_icon.webp'; }
export function heroPieceUrl(hid) { return 'assets/heroes/' + hid + '_piece.webp'; }
export function heroSkillUrl(hid) { return 'assets/heroes/' + hid + '_skill.webp'; }

export const ENV_INFO = {
  clear: { name: envName('clear'), icon: '☀', desc: '无负面地形', color: '#8a6a3a' },
  sandstorm: { name: envName('sandstorm'), icon: '≋', desc: '每28秒沙暴8秒：无烽火台庇护的塔射程-30%、命中-15%', color: '#C9974C' },
  siege_wall: { name: envName('siege_wall'), icon: '▦', desc: '双道城墙掩护：墙内护盾守军受35%掩体减伤；破盾后失效', color: '#8a7a66' },
  ice_river: { name: envName('ice_river'), icon: '❄', desc: '每24秒冰封10秒/融化14秒：冰桥近道开启，融化时桥上敌人受25%最大生命伤害', color: '#A9D2E2' },
  typhoon: { name: envName('typhoon'), icon: '🌀', desc: '每18秒风暴：冻结最多2座塔4.5秒，抛物线散射偏移25%', color: '#D94E2A' },
  jungle_mud: { name: envName('jungle_mud'), icon: '♧', desc: '非高地骑射塔射程-25%、攻速-35%、迁徙冷却×2；每10秒暗桩封锁1座近水塔位5秒', color: '#5A6B4A' },
  feigned_retreat: { name: envName('feigned_retreat'), icon: '♞', desc: '金沙狮王在65%血量伪装回撤并净化负面，随后发动绝命冲锋', color: '#E2B447' },
};

// 羁绊判定 & 效果说明
export const SYNERGY_LIST = CFG.synergies.map(s => ({
  id: s.id, name: DisplayName('syn.' + s.id, EXTRA_NAMES[s.id] || s.name), req: s.req, effect: s.effect,
  desc: {
    syn_steppe_storm: '骑射/游骑类塔≥3：22%概率双箭(副箭75%)；对高速目标暴伤+25%',
    syn_imperial_ordnance: '投石≥2且炼金≥1：爆炸半径+25%；灼烧叠层+2；碎盾+25%',
    syn_kipchak_curtain: '召唤塔≥2且霜狼汗庭≥1：召唤物抗性+15、反伤+12%，阵亡护盾20%',
    syn_silk_road: '辅助/经济塔≥2且覆盖≥2势力：击杀金币+15%，英雄大招CD-12%',
    syn_desert_beacon: '烽火台≥1且神射手/回回炮≥1：视野内远程物理伤害+12%，显形目标暴击+10%',
    syn_siege_symphony: '攻城槌/回回炮≥1且猛火油柜≥1：破盾触发30%护盾值真伤殉爆',
    syn_tengri_majesty: '上阵铁木+速白+拖雷：全图暴击+15%，大招CD-18%，大招命中减益追加1秒定身',
  }[s.id] || s.effect,
}));

// 节点永久版图 Buff（docs/05 §1.2）
export const NODE_BUFFS = {
  1: { text: '初始局内金币 +30', unlock: '解锁自动下一波' },
  2: { text: '全塔射程 +3%', unlock: '解锁木华黎' },
  3: { text: '骑射类攻速 +6%', unlock: '解锁飓沙汗国兵种' },
  4: { text: '暴击率 +4%', unlock: '开第3英雄位' },
  5: { text: '烽火台视野内伤害 +8%', unlock: '' },
  6: { text: '百分比伤害上限 +10%', unlock: '解锁兀良' },
  7: { text: '对巨型伤害 +12%', unlock: '' },
  8: { text: '炼金伤害 +8%', unlock: '解锁郭侃碎片任务' },
  9: { text: '灼烧持续时间 +15%', unlock: '解锁星焰汗国兵种' },
  10: { text: '投石/碎盾伤害 +15%', unlock: '军令上限 +1' },
  11: { text: '西亚离线白银 +15%', unlock: '解锁双鹰同盟营与凯霍' },
  12: { text: '真实伤害 +8%', unlock: '招募池开启忽必' },
  13: { text: '召唤物血量 +10%', unlock: '解锁霜狼汗国兵种' },
  14: { text: '离线牛羊产出 +20%', unlock: '' },
  15: { text: '击杀金币掉落 +8%', unlock: '' },
  16: { text: '恐惧/冰控时长 +12%', unlock: '开第4英雄位' },
  17: { text: '军令上限 +1 / 攻速 +5%', unlock: '解锁长生天试炼（无尽）' },
  18: { text: '对空/水军伤害 +20%', unlock: '印记倍率 +20%' },
  19: { text: '恶劣地形减益 -20%', unlock: '' },
  20: { text: '全属性 +10%', unlock: '称号「征服世界者」/ 印记倍率 +35%' },
};
