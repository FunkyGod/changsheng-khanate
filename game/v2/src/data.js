// v2 数据层：契约加载 + 派生数值（单位/敌人/英雄/经济/Boss/环境）
// 兼容字段：killGold（冻结首关）/ killGoldTable（02-20 关）；缺失时明确抛错。
let LEVEL = null;
let BALANCE = null;
let NAMES = null;
let CONTENT = null;   // content_manifest@2.0
let MECHANICS = null; // runtime_mechanics@1.0

export async function loadData() {
  const [level, balance, names, content, mechanics] = await Promise.all([
    fetch('./data/level_01_苍狼原.json').then(r => { if (!r.ok) throw new Error('level_01 ' + r.status); return r.json(); }),
    fetch('./data/balance_ref.json').then(r => { if (!r.ok) throw new Error('balance_ref ' + r.status); return r.json(); }),
    fetch('./data/display_names.zhCN.json').then(r => { if (!r.ok) throw new Error('display_names ' + r.status); return r.json(); }),
    fetch('./data/content_manifest.json').then(r => r.ok ? r.json() : null),
    fetch('./data/runtime_mechanics.json').then(r => r.ok ? r.json() : null),
  ]);
  LEVEL = level; BALANCE = balance; NAMES = names; CONTENT = content; MECHANICS = mechanics;
  validateEconomy(level);
  return level;
}

export async function loadLevel(file) {
  const r = await fetch('./data/' + encodeURIComponent(file));
  if (!r.ok) throw new Error('关卡加载失败 ' + file + ' ' + r.status);
  const lv = await r.json();
  validateEconomy(lv);
  return lv;
}
export function loadLevelIndex() {
  return fetch('./data/levels.json').then(r => r.ok ? r.json() : []);
}
export function levelIndexEntry(file) {
  return loadLevelIndex().then(list => list.find(x => x.file === file) || null);
}

// 经济字段版本兼容：killGold（旧）→ killGoldTable（新统一字段）；缺失时明确抛错，绝不静默跳敌
function validateEconomy(level) {
  const econ = level.economy_v2;
  if (!econ) throw new Error('关卡契约缺少 economy_v2');
  econ.killGold = econ.killGold || econ.killGoldTable;
  if (!econ.killGold || typeof econ.killGold !== 'object') {
    throw new Error('economy_v2 缺少 killGold/killGoldTable（请同步最新 data/refactor_v2 契约）');
  }
  if (!Array.isArray(level.waves) || !level.waves.length) throw new Error('关卡契约缺少 waves');
  if (!Array.isArray(level.pads) || !level.pads.length) throw new Error('关卡契约缺少 pads');
  if (!level.road || !Array.isArray(level.road.waypoints) || level.road.waypoints.length < 2) throw new Error('关卡契约缺少 road.waypoints');
}

export function level() { return LEVEL; }
export function content() { return CONTENT; }
export function balance() { return BALANCE; }
// 18 转职分支：v2Id → 两支候选（Lv3 二选一）；数值=legacy 分支 lv4 段
export function branchDefsFor(v2Id) {
  if (!CONTENT || !BALANCE.derivedUnits || !BALANCE.derivedUnits.branches) return [];
  const reg = (CONTENT.branchRegistry || []).filter(b => b.mapsTo === v2Id || (v2Id === 'v2_crossbow' && b.sourceTower === 'kesig_archer') || (v2Id === 'v2_sapper' && b.sourceTower === 'siege_trebuchet') || (v2Id === 'v2_drum' && b.sourceTower === 'ordu_pavilion'));
  return reg.map(b => ({ branchId: b.branchId, attackType: b.attackType, mapsTo: b.mapsTo, levels: (BALANCE.derivedUnits.branches[b.branchId] || {}).levels || null, name: b.branchId }));
}
export function gridToUnitOf() { return (MECHANICS && MECHANICS.conversion && MECHANICS.conversion.gridToUnit) || 4.5; }
export function phaseInheritanceOf() { return (MECHANICS && MECHANICS.phaseInheritance && MECHANICS.phaseInheritance.perBoss) || null; }
export function mechanics() { return MECHANICS; }
// 模型 id → 中文展示名兜底（display_names 未收录时；策划统一命名后可删）
const CN_FALLBACK = {
  kesig_archer: '连弩手', ordu_pavilion: '战鼓手', ilkhan_alchemy: '火油兵', ilkhan_naphtha: '火油兵',
  kesig_sharpshooter: '神射手', siege_trebuchet: '投石兵',
  enemy_steppe_scout: '斥候', enemy_khwarazm_heavy: '重甲兵', enemy_khwarazm_raider: '劫掠骑',
  enemy_desert_assassin: '沙行者', enemy_delhi_skirmisher: '象辇散兵', enemy_delhi_elephant: '战象',
  enemy_xiliao_archer: '契丹弩手', enemy_xiliao_foot: '契丹步卒', boss_jalal: '撒兰',
  hero_jelme: '者勒蔑', hero_muqali: '木华黎',
};
export function nameOf(id) {
  const e = NAMES && NAMES.entities;
  const hit = e ? ((e.enemies && e.enemies[id]) || (e.heroes && e.heroes[id]) || (e.towers && e.towers[id]) || (e.branches && e.branches[id]) || (e.special_structures && e.special_structures[id]) || (e.bosses && e.bosses[id])) : null;
  return hit || CN_FALLBACK[id] || id;
}

// ---------- 单位定义 ----------
// 首关 3 单位：LEVEL.units_v2 权威（verifiedBaseline）
// N02+ 解锁单位：content_manifest unlockLevel + legacy 派生（derived-units，待策划统一 schema 后替换）
const DERIVED_MARK = 'derived-legacy';
export function unitDefsFor(unlockEntry) {
  const defs = {};
  // 权威三单位（取首关契约数值，所有关一致）
  for (const u of (LEVEL.units_v2 || [])) defs[u.id] = makeBaseUnit(u);
  // 派生单位
  const du = BALANCE.derivedUnits || {};
  if (unlockEntry && CONTENT) {
    const avail = unlockEntry.unitsAvailable || ['v2_crossbow', 'v2_sapper', 'v2_drum'];
    for (const v2Id of avail) {
      if (defs[v2Id]) continue;
      if (v2Id === 'v2_fire' && du.naphtha) {
        const s = du.naphtha;
        defs[v2Id] = {
          id: 'v2_fire', name: nameOf('ilkhan_naphtha'), tags: ['alchemy','naphtha'], cost: 85, range: Math.round(s.range * 4.4),
          dps: 15, attackType: 'ground_dot', interval: Math.round(s.interval * 0.8 * 100) / 100,
          dotDps: 25, dotDur: 3, aoeRadius: Math.round(s.aoeRadius * 4.4),
          shotDmg: [15, 23, 35], upgrade: { lv2: 75, lv3: 110 },
          towerModel: () => 'ilkhan_alchemy', towerLevel: lv => Math.min(3, lv),
          status: DERIVED_MARK,
          note: '火油兵：燃烧地面 DoT 克集群（数值为 legacy 派生，待统一 schema）',
        };
      } else if (v2Id === 'v2_rider' && du.rider) {
        const s = du.rider;
        const l1 = s.baseLevels[0];
        defs[v2Id] = {
          id: 'v2_rider', name: nameOf('chagatai_rider'), tags: ['cavalry_archer','mobile'], cost: s.c1, range: Math.round(l1.range * 4.4),
          dps: Math.round(l1.dmg / l1.interval), attackType: 'direct_single', interval: l1.interval,
          mobile: true, relocateCd: 12, relocateSilence: 1.5, // 迁徙：收0.3/停射1.5/放0.3 近似为放后 1.5s 静默（演出简化）
          shotDmg: [l1.dmg, Math.round(l1.dmg * 1.5), Math.round(l1.dmg * 2.2)], upgrade: { lv2: 90, lv3: 130 },
          towerModel: () => 'chagatai_rider', towerLevel: lv => Math.min(3, lv),
          status: 'pendingActualEngineValidation',
          note: '游骑哨[可移动]：迁徙是旧版招牌特色；数值 legacy 派生待实机标定',
        };
      } else if (v2Id === 'v2_guard' && du.guard) {
        const s = du.guard[0];
        defs[v2Id] = {
          id: 'v2_guard', name: nameOf('gh_rus_infantry'), tags: ['summon','blocker'], cost: 110, range: Math.round(s.range * 4.4),
          dps: Math.round(s.dmg / s.interval), attackType: 'summon_block', interval: s.interval,
          summonCount: s.summonCount, summonHp: s.summonHp, summonArmor: s.summonArmor, respawnSec: s.respawnSec,
          shotDmg: [s.dmg, Math.round(s.dmg * 1.4), Math.round(s.dmg * 2)], upgrade: { lv2: 90, lv3: 130 },
          towerModel: () => 'gh_rus_infantry', towerLevel: lv => Math.min(3, lv),
          status: 'pendingActualEngineValidation',
          note: '长河步卫：summon_block 拦截，重甲/Boss 对策维度',
        };
      } else if (v2Id === 'v2_beast' && du.beast) {
        const s = du.beast[0];
        defs[v2Id] = {
          id: 'v2_beast', name: nameOf('chagatai_fireox'), tags: ['antibeast'], cost: 140, range: Math.round(s.range * 4.4),
          dps: Math.round(s.dmg / s.interval), attackType: 'percent_anti_giant', interval: s.interval,
          pctHp: s.pctHp, bossPctCap: s.bossPctCap, giantBonus: s.giantBonus, // 百分比上限 6% MaxHP/s 共用规则（bossPctCap 为 boss 单日上限派生）
          shotDmg: [s.dmg, Math.round(s.dmg * 1.4), Math.round(s.dmg * 2)], upgrade: { lv2: 100, lv3: 150 },
          towerModel: () => 'chagatai_fireox', towerLevel: lv => Math.min(3, lv),
          status: 'pendingActualEngineValidation',
          note: '火牛驯手：反巨兽，百分比伤害受 6% MaxHP/s 共用规则限',
        };
      } else if (v2Id === 'v2_siege' && du.siege) {
        const s = du.siege[0];
        defs[v2Id] = {
          id: 'v2_siege', name: nameOf('ilkhan_battering_ram'), tags: ['siege'], cost: 135, range: Math.round(s.range * 4.4),
          dps: Math.round(s.dmg / s.interval), attackType: 'siege_shieldbreak', interval: s.interval,
          shieldDmgFlat: s.shieldDmgFlat, shieldMult: s.shieldMult,
          shotDmg: [s.dmg, Math.round(s.dmg * 1.4), Math.round(s.dmg * 2)], upgrade: { lv2: 100, lv3: 150 },
          towerModel: () => 'ilkhan_battering_ram', towerLevel: lv => Math.min(3, lv),
          status: 'pendingActualEngineValidation',
          note: '星塔炮组：碎盾/攻城（对盾/甲加成）',
        };
      } else if (v2Id === 'v2_court' && du.court) {
        const s = du.court[0];
        defs[v2Id] = {
          id: 'v2_court', name: nameOf('gh_darughachi'), tags: ['court','support_econ'], cost: 100, range: Math.round(s.range * 4.4),
          dps: 0, attackType: 'econ_aura', interval: 0,
          killGoldBonus: s.killGoldBonus, taxTributeSec: s.taxTributeSec, auraRadius: 16,
          shotDmg: [0, 0, 0], upgrade: { lv2: 80, lv3: 120 },
          towerModel: () => 'gh_darughachi', towerLevel: lv => Math.min(3, lv),
          status: 'pendingActualEngineValidation',
          note: '王庭税吏：经济光环，范围击杀 +28% 军饷',
        };
      } else if (v2Id === 'v2_vassal' && du.vassal && du.vassal.levels) {
        const s = du.vassal.levels[0];
        defs[v2Id] = {
          id: 'v2_vassal', name: nameOf('rum_vassal_camp'), tags: ['summon','vassal'], cost: 150, range: 0,
          dps: Math.round((s.summonCount * s.meleeDmg / s.meleeInterval + s.volleyCount * s.volleyDmg / s.volleyInterval)), attackType: 'summon_volley', interval: s.volleyInterval,
          summonCount: s.summonCount, summonHp: s.summonHp, summonArmor: s.summonArmor, respawnSec: s.respawnSec,
          volleyCount: s.volleyCount, volleyDmg: s.volleyDmg, volleyInterval: s.volleyInterval,
          discount: 0.1, // 西亚折扣：全场建造成本 -10%（特殊设施）
          shotDmg: [s.volleyDmg, s.volleyDmg, s.volleyDmg], upgrade: { lv2: 120, lv3: 180 },
          towerModel: () => 'rum_vassal_camp', towerLevel: lv => Math.min(3, lv),
          status: 'pendingActualEngineValidation',
          note: '双鹰同盟营：协防召唤 + 西亚折扣',
        };
      } else if (v2Id === 'v2_bolt' && du.sharpshooter) {
        const s = du.sharpshooter;
        defs[v2Id] = {
          id: 'v2_bolt', name: nameOf('kesig_sharpshooter'), tags: ['sharpshooter'], cost: 125, range: Math.round(s.range * 4.4),
          dps: 40, attackType: 'pierce_line', interval: Math.round(s.interval * 0.8 * 100) / 100,
          pierceMax: s.pierceMax || 3,
          shotDmg: [46, 66, 96], upgrade: { lv2: 95, lv3: 140 },
          towerModel: () => 'kesig_sharpshooter', towerLevel: lv => Math.min(3, lv),
          status: DERIVED_MARK,
          note: '神臂弩：贯穿一线最多 3 目标（数值为 legacy 派生，待统一 schema）',
        };
      }
    }
  }
  return defs;
}
function makeBaseUnit(u) {
  if (u.id === 'v2_crossbow') {
    return Object.assign({}, u, {
      attackType: 'direct_single', interval: 0.8, tags: ['kesig'],
      shotDmg: [Math.round(u.dps * 0.8), Math.round(u.dps * 1.55 * 0.75), Math.round(u.dps * 2.35 * 0.7)],
      towerModel: () => 'kesig_archer', towerLevel: lv => Math.min(3, lv), status: 'verified-baseline',
    });
  }
  if (u.id === 'v2_sapper') {
    return Object.assign({}, u, {
      attackType: 'parabolic_aoe', interval: 2.2, tags: ['trebuchet'], aoeRadius: u.aoeRadius || 4,
      shotDmg: [Math.round(u.dps * 2.2), Math.round(u.dps * 1.55 * 2.1), Math.round(u.dps * 2.35 * 2.0)],
      towerModel: () => 'siege_trebuchet', towerLevel: lv => Math.min(3, lv), status: 'verified-baseline',
    });
  }
  if (u.id === 'v2_drum') {
    return Object.assign({}, u, {
      attackType: 'aura', interval: 0, tags: ['ordu'], auraRadius: 18, auraAtkSpeed: 0.18,
      towerModel: () => 'ordu_pavilion', towerLevel: lv => Math.min(3, lv), status: 'verified-baseline',
    });
  }
  return u;
}

// ---------- 敌人派生 ----------
// HP = hpBase(关卡) × hpMult × waveHpMult(1 + 0.09×(n-1))；speed 格子/秒 × 4.5（两位小数）
// hpBase：唯一换算点。N01=70（verifiedBaseline 冻结）；其余关按“总HP/常规预算”压力比与 N01 对齐推导：
//   hpBase(N) = 70 × (HP01/预算01) / (HPn(基70)/预算n)，clamp [40,70]——不逐关手调、不砍挑战。
const SPEED_SCALE = 4.5;
const HP_BASE = 70;
const hpBaseCache = {};
function hpBaseFor(levelRef) {
  if (!levelRef || levelRef.level.id === 'v2_lv01') return 70;
  if (levelRef.level && Number.isFinite(levelRef.level.hpBase)) return Math.max(20, Math.min(90, levelRef.level.hpBase));
  if (hpBaseCache[levelRef.level.id]) return hpBaseCache[levelRef.level.id];
  const hpMultOf = id => { const b = BALANCE.enemies.find(e => e.id === id); return b ? b.hpMult : 1; };
  let total = 0;
  levelRef.waves.forEach((w, i) => {
    const mult = 1 + 0.09 * i;
    for (const g of w.groups) total += Math.round(70 * hpMultOf(g.enemy) * mult) * g.count;
    if (w.bossId && MECHANICS) {
      const bd = (MECHANICS.bosses || []).find(x => x.bossId === w.bossId);
      if (bd) total += Math.round(70 * bd.hpMult);
    }
  });
  const budget = levelRef.economy_v2.budgetExact ? levelRef.economy_v2.budgetExact.normalBudget : 1639;
  const ratioN = total / budget;
  const refRatio = 10684 / 1639; // N01 实测总HP/常规预算
  const base = Math.max(40, Math.min(70, Math.round(70 * refRatio / ratioN)));
  hpBaseCache[levelRef.level.id] = base;
  return base;
}
export function hpBaseOf(levelRef) { return hpBaseFor(levelRef); }
export function enemyStats(enemyId, waveN, levelRef) {
  const base = BALANCE.enemies.find(e => e.id === enemyId);
  if (!base) return null;
  const lvl = levelRef || LEVEL;
  const waveHpMult = 1 + 0.09 * (waveN - 1);
  const hp = Math.round(hpBaseFor(lvl) * base.hpMult * waveHpMult);
  const tbl = lvl.economy_v2.killGold || {};
  return {
    id: enemyId, name: nameOf(enemyId),
    hp, armor: base.armor, res: base.res,
    speed: Math.round(base.speed * SPEED_SCALE * 100) / 100,
    gold: tbl[enemyId] != null ? tbl[enemyId] : base.gold,
    leak: base.leak, tags: base.tags || [],
  };
}

// ---------- 英雄 ----------
export function heroDefFor(heroId) {
  const h = (BALANCE.heroes || {})[heroId];
  if (!h) return null;
  return {
    id: heroId, name: nameOf(heroId), cd: h.cd, ultDmg: h.ultDmg || 0, ultType: h.ultType || 'physical',
    auraAtkSpeed: h.localAtkSpeedAura || 0.15,
    // 者勒蔑 verified：6 目标；其余按 legacy ultDmg 单体/小范围
    ultTargets: heroId === 'hero_jelme' ? 6 : 3,
  };
}

// ---------- Boss / 环境 ----------
export function bossDefFor(nodeId) {
  if (!MECHANICS) return null;
  return (MECHANICS.bosses || []).find(b => b.node === nodeId) || null;
}
export function envDefFor(envName) {
  if (!MECHANICS) return null;
  return (MECHANICS.environments || []).find(e => e.env === envName) || null;
}

export function heroLegacyDef() { return BALANCE.hero; }
export const ECON = () => LEVEL.economy_v2;
export const SELL_REFUND = () => (LEVEL.economy_v2.sellRefund != null ? LEVEL.economy_v2.sellRefund : 0.75);

// 无 DOM 回放/测试注入
export function __setForReplay(env) {
  LEVEL = env.LEVEL; BALANCE = env.BALANCE; NAMES = env.NAMES;
  CONTENT = env.CONTENT || null; MECHANICS = env.MECHANICS || null;
  validateEconomy(LEVEL);
}
