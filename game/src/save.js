import { CFG, BASE, towerById, specialById, heroById, nodeById, display, NODE_BUFFS } from './data.js';
import { DisplayName } from './names.js';

const SAVE_KEY = 'cm_empire_save_v1';

export const ALL_HERO_IDS = CFG.heroes.map(h => h.id);
export const HERO_UNLOCK_NODE = {
  hero_jelme: 0,
  hero_muqali: 2,
  hero_chagatai: 3,
  hero_tolui: 4,
  hero_uriyangkhadai: 6,
  hero_guokan: 8,
  hero_rum_sultan: 11,
  hero_batu: 13,
  hero_kublai: 12,
  hero_jebe: 0, // 草原三星通关或招募
  hero_genghis: 999, // 分封保底 / 招募
  hero_subutai: 17, // 东欧战区奖励 / 招募
  hero_hulagu: 12, // 西亚战区奖励 / 招募
};
export const HERO_ULT_NAME = {
  hero_genghis: '长生天之怒', hero_subutai: '千里奔袭', hero_hulagu: '星坠火雨',
  hero_kublai: '海东青齐鸣', hero_batu: '霜狼铁幕', hero_chagatai: '札撒律令',
  hero_tolui: '诱敌深入', hero_guokan: '火药轰鸣', hero_jebe: '一箭绝杀',
  hero_jelme: '狼矢齐发', hero_muqali: '太师阵令', hero_uriyangkhadai: '奇兵涉险',
  hero_rum_sultan: '安纳托利亚援军',
};
export const HERO_AURA_DESC = {
  hero_genghis: '驻守光环：全图攻击+22%、射程+8%；所驻守塔每第4击必暴',
  hero_subutai: '驻守光环：周围2.2格骑射塔攻速+40%；大招清空护甲5秒',
  hero_hulagu: '驻守光环：全图投石/炼金伤害+30%、破盾伤害+60%',
  hero_kublai: '驻守光环：周围2.5格投石/火器无视30%护甲并追加45%弹片',
  hero_batu: '驻守光环：召唤物生命+40%、复活-28%；大招立冰墙阻挡敌人',
  hero_chagatai: '驻守光环：周围2.4格友塔暴击+14%、暴伤+25%',
  hero_tolui: '驻守光环：精英击杀叠全图攻速；大招立虚影嘲讽聚怪',
  hero_guokan: '驻守光环：周围2.0格投石/火器攻速+28%、附带22%破甲',
  hero_jebe: '驻守光环：所在塔射程+1.2格、直射可斩杀残血',
  hero_jelme: '驻守光环：所在弓手/轻骑塔攻速+22%、暴击+8%；每5击追击箭',
  hero_muqali: '驻守光环：周围2.2格友塔攻击+15%；召唤物复活加速18%',
  hero_uriyangkhadai: '驻守光环：周围2.2格友塔减免60%地形减益；大招显形',
  hero_rum_sultan: '驻守光环：西亚战区伤害+25%；每18秒召唤2名双鹰骑兵',
};
export const HERO_ULT_DESC = {
  hero_genghis: '全屏420物理伤害，25%破甲并击退非Boss1.1格',
  hero_subutai: '密集敌群165/秒旋风斩4.5秒，护甲清零5秒',
  hero_hulagu: '3轮260混合伤害+3倍碎盾，留下9秒110/秒真实焦土',
  hero_kublai: '520物理齐射（对空/水军+40%），全图攻速+30%持续6秒',
  hero_batu: '寒冰重骑墙阻挡敌人5.5秒（Boss强减速70%），碎裂220炼金伤害',
  hero_chagatai: '锁定3名高血量敌人定身2.4秒并使承受伤害+45%持续5秒',
  hero_tolui: '虚影斡耳朵嘲讽4.5秒后自爆310物理并破甲20%',
  hero_guokan: '460无视护甲爆破（护盾+100%），击退非Boss0.8格',
  hero_jebe: '贯穿巨箭540物理伤害，对残血目标伤害+60%',
  hero_jelme: '所在塔射程内最多6名敌人各受180物理伤害',
  hero_muqali: '刷新全图召唤物血量并赋予25%护盾与+30%攻速4秒',
  hero_uriyangkhadai: '区域240伤害，显形潜行敌人6秒并减速30%',
  hero_rum_sultan: '召唤4名双鹰精锐并投掷火炬150炼金伤害+灼烧',
};
ALL_HERO_IDS.forEach(id => { HERO_ULT_NAME[id] = DisplayName('skill.ult.' + id, HERO_ULT_NAME[id]); });
export const HERO_ROLE = {};
CFG.heroes.forEach(h => { HERO_ROLE[h.id] = DisplayName('rarity.' + h.rarity, h.rarity) + ' · ' + DisplayName('role.' + h.role, h.role); });

export function todayStr(d) {
  const dt = d || new Date();
  return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0');
}
function yesterdayStr() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return todayStr(d);
}

export function defaultState() {
  const now = Date.now();
  const heroes = {};
  ALL_HERO_IDS.forEach(id => { heroes[id] = { owned: false, level: 1, stars: 1, shards: 0 }; });
  heroes.hero_jelme = { owned: true, level: 1, stars: 1, shards: 0 };
  return {
    schemaVersion: 1,
    saveId: 'save_' + Math.random().toString(36).slice(2) + now.toString(36),
    createdAt: now,
    updatedAt: now,
    profile: { name: '斡耳朵的主人', title: '草原新汗' },
    currencies: { cattle: 620, silk: 240, silver: 900, enhStone: 40 },
    territory: {},
    heroes,
    formation: ['hero_jelme'],
    tech: {},
    relics: { atk: 0, crit: 0, cd: 0 },
    talents: {},
    prestige: { count: 0, seals: 0, maxWaveRecord: 0, history: [] },
    gacha: { pitySSR: 0, pitySR: 0, totalPulls: 0, universalShards: 0 },
    items: { tenPullTickets: 0 },
    checkIn: { lastDate: null, streak: 0, totalDays: 0 },
    daily: { date: todayStr(), progress: {}, claimed: {} },
    ad: { date: todayStr(), counts: {} },
    offline: { lastTs: now, pending: null },
    codex: { seenEnemies: {}, seenBosses: {}, seenTowers: {} },
    tutorial: { seen: {}, skip: false },
    settings: { bgm: true, sfx: true, haptics: true, speed: 2, lowFx: false, autoUlt: true, autoNext: true, tutorialOn: true },
    stats: { battles: 0, wins: 0, kills: 0, ults: 0, maxEndlessWave: 0, totalGold: 0 },
    pendingBattle: null,
    flags: { endlessUnlocked: false, rumUnlocked: false, ngUnlocked: false, freeTenUsed: false },
  };
}

function storageGet(key) {
  try {
    if (typeof localStorage !== 'undefined') return localStorage.getItem(key);
  } catch (e) {}
  try {
    if (typeof window !== 'undefined' && window.__memStore) return window.__memStore[key] || null;
  } catch (e) {}
  return null;
}
function storageSet(key, val) {
  try {
    if (typeof localStorage !== 'undefined') { localStorage.setItem(key, val); return; }
  } catch (e) {}
  try {
    if (typeof window !== 'undefined') {
      window.__memStore = window.__memStore || {};
      window.__memStore[key] = val;
    }
  } catch (e) {}
}

export function loadState() {
  let raw = null;
  try {
    raw = storageGet(SAVE_KEY);
    if (!raw) return defaultState();
    const obj = JSON.parse(raw);
    const base = defaultState();
    // shallow-deep merge to keep new fields
    const merged = Object.assign(base, obj);
    merged.currencies = Object.assign(base.currencies, obj.currencies || {});
    merged.settings = Object.assign(base.settings, obj.settings || {});
    merged.prestige = Object.assign(base.prestige, obj.prestige || {});
    merged.gacha = Object.assign(base.gacha, obj.gacha || {});
    merged.items = Object.assign(base.items, obj.items || {});
    merged.daily = Object.assign(base.daily, obj.daily || {});
    merged.ad = Object.assign(base.ad, obj.ad || {});
    merged.stats = Object.assign(base.stats, obj.stats || {});
    merged.flags = Object.assign(base.flags, obj.flags || {});
    merged.offline = Object.assign(base.offline, obj.offline || {});
    merged.heroes = Object.assign(base.heroes, obj.heroes || {});
    ALL_HERO_IDS.forEach(id => {
      merged.heroes[id] = Object.assign({ owned: false, level: 1, stars: 1, shards: 0 }, base.heroes[id], merged.heroes[id] || {});
    });
    if (!Array.isArray(merged.formation)) merged.formation = ['hero_jelme'];
    // new day rollover
    const td = todayStr();
    if (merged.daily.date !== td) merged.daily = { date: td, progress: {}, claimed: {} };
    if (merged.ad.date !== td) merged.ad = { date: td, counts: {} };
    return merged;
  } catch (e) {
    console.warn('load save failed', e);
    return defaultState();
  }
}

let stateRef = null;
export function getState() {
  if (!stateRef) stateRef = loadState();
  return stateRef;
}
export function saveState() {
  const s = getState();
  s.updatedAt = Date.now();
  try { storageSet(SAVE_KEY, JSON.stringify(s)); } catch (e) {}
}
export function resetSave() {
  stateRef = defaultState();
  saveState();
  return stateRef;
}

// ---------- 版图 Buff / 解锁 ----------
export function clearedNodeIds(s) {
  s = s || getState();
  return Object.keys(s.territory).filter(k => (s.territory[k].stars || 0) > 0).map(k => Number(k.replace('N', ''))).sort((a, b) => a - b);
}
export function isNodeCleared(s, n) {
  s = s || getState();
  return !!(s.territory['N' + n] && s.territory['N' + n].stars > 0);
}
export function isNodeUnlocked(s, n) {
  s = s || getState();
  if (n <= 1) return true;
  return isNodeCleared(s, n - 1);
}
export function maxHeroSlots(s) {
  s = s || getState();
  let slots = 2;
  if (isNodeCleared(s, 4)) slots += 1;
  if (isNodeCleared(s, 16) || s.prestige.count >= 1) slots = Math.max(slots, 4);
  return Math.min(4, slots);
}
export function commandCap(s) {
  s = s || getState();
  let cap = BASE.baseCommandCap;
  if (isNodeCleared(s, 10)) cap += 1;
  if (isNodeCleared(s, 17)) cap += 1;
  cap += (s.talents.tal_command_cap || 0);
  return Math.min(BASE.maxCommandCap, cap);
}
export function factionUnlocked(s, faction) {
  s = s || getState();
  if (faction === 'yuan') return true;
  if (faction === 'chagatai') return isNodeCleared(s, 3);
  if (faction === 'ilkhan') return isNodeCleared(s, 9);
  if (faction === 'goldenhorde') return isNodeCleared(s, 13);
  if (faction === 'special') return true;
  return true;
}
export function rumUnlocked(s) {
  s = s || getState();
  return isNodeCleared(s, 11);
}
export function endlessUnlocked(s) {
  s = s || getState();
  return Object.keys(s.territory).some(k => (s.territory[k].stars || 0) >= 3);
}
export function genghisUnlockedViaPrestige(s) {
  s = s || getState();
  return s.prestige.count >= 1;
}

export function syncUnlocks(s) {
  s = s || getState();
  // heroes from node milestones
  const cleared = clearedNodeIds(s);
  // muqali N2
  if (cleared.includes(2) && !s.heroes.hero_muqali.owned) s.heroes.hero_muqali.owned = true;
  if (cleared.includes(3) && !s.heroes.hero_chagatai.owned) { /* SR 可招募，不自动赠送 */ }
  if (cleared.includes(6) && !s.heroes.hero_uriyangkhadai.owned) s.heroes.hero_uriyangkhadai.owned = true;
  if (cleared.includes(8) && !s.heroes.hero_guokan.owned) s.heroes.hero_guokan.owned = true;
  if (cleared.includes(11) && !s.heroes.hero_rum_sultan.owned) s.heroes.hero_rum_sultan.owned = true;
  if (cleared.includes(13) && !s.heroes.hero_batu.owned) s.heroes.hero_batu.owned = true;
  if (s.prestige.count >= 1 && !s.heroes.hero_genghis.owned) s.heroes.hero_genghis.owned = true;
  // Jebe from 3-star steppe node (N1 or N2)
  if ((s.territory.N1 && s.territory.N1.stars >= 3) || (s.territory.N2 && s.territory.N2.stars >= 3)) {
    if (!s.heroes.hero_jebe.owned) s.heroes.hero_jebe.owned = true;
  }
  // Formation trim
  const slots = maxHeroSlots(s);
  s.formation = s.formation.filter(id => s.heroes[id] && s.heroes[id].owned).slice(0, slots);
  if (s.formation.length === 0 && s.heroes.hero_jelme.owned) s.formation.push('hero_jelme');
  s.flags.ngUnlocked = factionUnlocked(s, 'goldenhorde');
  s.flags.rumUnlocked = rumUnlocked(s);
  s.flags.endlessUnlocked = endlessUnlocked(s);
}

// ---------- 塔造价 ----------
export function towerBuildCost(baseId, s, opts = {}) {
  s = s || getState();
  let cost;
  if (baseId === 'beacon_tower') cost = specialById.beacon_tower.costLv1;
  else if (baseId === 'rum_vassal_camp') cost = specialById.rum_vassal_camp.costLv1;
  else cost = towerById[baseId].c1 * 1.0;
  if (baseId === 'rum_vassal_camp' && opts.westAsia) cost *= (1 - specialById.rum_vassal_camp.westAsiaDiscount);
  return Math.round(cost);
}

export function towerUpgradeCost(baseId, targetLevel, s, opts = {}) {
  s = s || getState();
  let cost;
  if (baseId === 'beacon_tower') cost = targetLevel === 2 ? specialById.beacon_tower.upgradeCostLv2 : 0;
  else if (baseId === 'rum_vassal_camp') cost = targetLevel >= 2 ? specialById.rum_vassal_camp.upgradeCosts[targetLevel - 2] : 0;
  else {
    const t = towerById[baseId];
    cost = t.c1 * BASE.levelCostMultipliers[targetLevel - 1];
  }
  if (targetLevel <= 3 && (s.talents.tal_auto_branch || 0) > 0 && baseId !== 'beacon_tower' && baseId !== 'rum_vassal_camp') {
    cost *= (1 - 0.12 * s.talents.tal_auto_branch);
  }
  if (baseId === 'rum_vassal_camp' && opts.westAsia) cost *= (1 - specialById.rum_vassal_camp.westAsiaDiscount);
  return Math.round(cost);
}

export function sellRefund(tower) {
  const rate = tower.level >= 4 ? BASE.sellRefundAdvanced : BASE.sellRefundBase;
  return Math.floor((tower.invested || 0) * rate);
}

// ---------- 永久buff计算 ----------
export function computeBuffs(s) {
  s = s || getState();
  const has = n => isNodeCleared(s, n);
  const b = {
    startGold: has(1) ? 30 : 0,
    rangeMult: has(2) ? 0.03 : 0,
    cavAtkSpeed: has(3) ? 0.06 : 0,
    crit: has(4) ? 0.04 : 0,
    beaconVisionDmg: has(5) ? 0.08 : 0,
    pctCap: has(6) ? 0.10 : 0,
    giantDmg: has(7) ? 0.12 : 0,
    alchemyDmg: has(8) ? 0.08 : 0,
    burnDur: has(9) ? 0.15 : 0,
    siegeShieldDmg: has(10) ? 0.15 : 0,
    trueDmg: has(12) ? 0.08 : 0,
    summonHp: has(13) ? 0.10 : 0,
    killGold: has(15) ? 0.08 : 0,
    fearIceDur: has(16) ? 0.12 : 0,
    atkSpeed: has(17) ? 0.05 : 0,
    navalDmg: has(18) ? 0.20 : 0,
    terrainPenalty: has(19) ? 0.20 : 0,
    allStats: has(20) ? 0.10 : 0,
    sealMult: 1 + (has(18) ? 0.20 : 0) + (has(20) ? 0.35 : 0),
    hasAutoNext: has(1),
    hasRum: has(11),
    hasEndless: endlessUnlocked(s),
  };
  b.atkMult = (1 + 0.05 * (s.cattleTrainingLv || 0)) * (1 + 0.08 * (s.talents.tal_base_power || 0)) * (1 + 0.03 * (s.relics.atk || 0)) * (1 + b.allStats);
  b.critAdd = b.crit + 0.02 * (s.tech.tech_i2 || 0) + 0.008 * (s.relics.crit || 0);
  b.heroCdReduce = 0.05 * (s.talents.tal_hero_cd || 0) + 0.04 * (s.tech.tech_y3 || 0) + 0.006 * (s.relics.cd || 0);
  b.offlineEff = 0.75 + 0.05 * (s.talents.tal_offline_eff || 0);
  b.offlineCapHours = 12 + (s.talents.tal_offline_eff || 0);
  b.commandCap = commandCap(s);
  b.heroSlots = maxHeroSlots(s);
  b.cleared = clearedNodeIds(s);
  return b;
}

export function cattleTrainingCost(lv, s) {
  // 牛羊 → 兵种基础强化 Lv0→30，无尽军械 Lv31+
  let cost = Math.round(60 * Math.pow(1.18, lv));
  return cost;
}
export function techCost(techId, lv) {
  const item = CFG.metaProgression.silkTechTree.find(t => t.id === techId);
  return Math.round(item.baseSilk * Math.pow(item.mult, lv));
}
export function techLevel(techId, s) { return (s.tech[techId] || 0); }
export function relicCost(lv) { return Math.round(15 * Math.pow(1.32, lv)); }
export function talentCost(t, lv, s) {
  let c = Math.round(t.baseCost * Math.pow(t.costMult, lv));
  const firstRing = ['tal_start_gold', 'tal_command_cap', 'tal_offline_eff', 'tal_hero_cd'];
  if (lv === 0 && (s.prestige.count || 0) <= 1 && firstRing.includes(t.id)) c = Math.round(c * 0.5);
  return c;
}

// ---------- 离线贡品 ----------
export function tributePerMin(s) {
  s = s || getState();
  let sum = 0;
  for (const n of CFG.nodes) {
    const t = s.territory['N' + n.id];
    if (t && t.stars > 0) sum += n.tributePerMin;
  }
  const mult = 1 + 0.06 * (s.tech.tech_g2 || 0) + 0.10 * (s.talents.tal_offline_eff || 0) * 0;
  return sum * mult;
}

export function idleMultipliers(s) {
  s = s || getState();
  const own = id => !!(s.heroes[id] && s.heroes[id].owned);
  const starMult = id => own(id) ? (1 + 0.35 * Math.max(0, s.heroes[id].stars - 4) * 0) : 1; // 4★ idle +35% handled below
  let all = 0, cattle = 0, silk = 0, silver = 0, stone = 0;
  if (own('hero_genghis')) all += 0.25;
  if (own('hero_kublai')) { silk += 0.25; silver += 0.25; }
  if (own('hero_jelme')) all += 0.08;
  if (own('hero_muqali')) cattle += 0.12;
  if (own('hero_hulagu')) stone += 0.30;
  if (own('hero_guokan')) stone += 0.18;
  if (own('hero_rum_sultan')) silver += 0.12;
  if (own('hero_subutai')) all += 0.10;
  if (own('hero_uriyangkhadai')) all += 0.10;
  if (own('hero_jebe')) all += 0.05;
  // 4星锚点 +35% idle for that hero bonus
  for (const id of ALL_HERO_IDS) {
    if (own(id) && s.heroes[id].stars >= 4) all += 0.06;
  }
  if (isNodeCleared(s, 14)) cattle += 0.20;
  if (isNodeCleared(s, 11)) silver += 0.15;
  return { all: 1 + all, cattle: 1 + all + cattle, silk: 1 + all + silk, silver: 1 + all + silver, stone: 1 + all + stone };
}

export function computeOfflineAmounts(s, now) {
  s = s || getState();
  const b = computeBuffs(s);
  const elapsedMs = Math.max(0, (now || Date.now()) - (s.offline.lastTs || now || Date.now()));
  const maxMs = b.offlineCapHours * 3600 * 1000;
  const effMs = Math.min(elapsedMs, maxMs);
  const minutes = effMs / 60000;
  const rate = tributePerMin(s);
  const base = rate * minutes * b.offlineEff;
  const split = CFG.idleEconomy.resourceSplit;
  const im = idleMultipliers(s);
  return {
    elapsedMs, cappedMs: effMs, cappedHours: b.offlineCapHours, eff: b.offlineEff, rate,
    minutes, total: Math.floor(base),
    cattle: Math.floor(base * split.cattle * im.cattle),
    silk: Math.floor(base * split.silk * im.silk),
    silver: Math.floor(base * split.silver * im.silver),
    enhStone: Math.floor(base * split.enhStone * im.stone),
  };
}

export function claimOffline(s, doubled, now) {
  s = s || getState();
  const amt = computeOfflineAmounts(s, now);
  if (amt.total <= 0) return null;
  const mult = doubled ? 2 : 1;
  const grant = { cattle: amt.cattle * mult, silk: amt.silk * mult, silver: amt.silver * mult, enhStone: amt.enhStone * mult };
  addCurrency(s, 'cattle', grant.cattle);
  addCurrency(s, 'silk', grant.silk);
  addCurrency(s, 'silver', grant.silver);
  addCurrency(s, 'enhStone', grant.enhStone);
  s.offline.lastTs = now || Date.now();
  s.offline.pending = null;
  saveState();
  return grant;
}

export function addCurrency(s, key, n) {
  s = s || getState();
  s.currencies[key] = Math.max(0, Math.floor((s.currencies[key] || 0) + n));
}

export function spendCurrency(s, key, n) {
  s = s || getState();
  if ((s.currencies[key] || 0) < n) return false;
  s.currencies[key] -= n;
  return true;
}

// ---------- 抽卡 ----------
function rng() { return Math.random(); }
export function recruit(s, count, opts = {}) {
  s = s || getState();
  const rc = CFG.metaProgression.recruitment;
  const cost = count === 10 ? rc.tenPullCostSilver : rc.singleCostSilver;
  if (!opts.free) {
    if (!spendCurrency(s, 'silver', cost)) return { error: 'silver' };
  }
  const results = [];
  let gotSR = false;
  for (let i = 0; i < count; i++) {
    s.gacha.totalPulls = (s.gacha.totalPulls || 0) + 1;
    s.gacha.pitySSR = (s.gacha.pitySSR || 0) + 1;
    s.gacha.pitySR = (s.gacha.pitySR || 0) + 1;
    let ssrRate = rc.rates.SSR + Math.max(0, s.gacha.pitySSR - rc.softPityStart) * rc.softPityStep;
    let rarity = null;
    if (s.gacha.pitySSR >= rc.hardPitySSR) rarity = 'SSR';
    else if (rng() < ssrRate) rarity = 'SSR';
    if (!rarity) {
      const forceSR = s.gacha.pitySR >= rc.hardPitySR || (count === 10 && i === count - 1 && !gotSR);
      if (forceSR) rarity = rng() < 0.12 ? 'SSR' : 'SR';
      else {
        const r = rng();
        const pSSR = ssrRate;
        const pSR = pSSR + rc.rates.SR;
        const pR = pSR + rc.rates.R;
        if (r < pSSR) rarity = 'SSR';
        else if (r < pSR) rarity = 'SR';
        else if (r < pR) rarity = 'R';
        else rarity = 'shards';
      }
    }
    if (rarity === 'SSR') { s.gacha.pitySSR = 0; s.gacha.pitySR = 0; gotSR = true; }
    else if (rarity === 'SR') { s.gacha.pitySR = 0; gotSR = true; }
    let result;
    if (rarity === 'shards') {
      // 通用/名将碎片包：随机一位已拥有名将碎片 8~12
      const owned = ALL_HERO_IDS.filter(id => s.heroes[id].owned);
      const hid = owned[Math.floor(rng() * owned.length)] || 'hero_jelme';
      const amt = 8 + Math.floor(rng() * 5);
      s.heroes[hid].shards += amt;
      result = { type: 'shards', heroId: hid, amount: amt };
    } else {
      const pool = CFG.heroes.filter(h => h.rarity === rarity);
      const h = pool[Math.floor(rng() * pool.length)];
      const hero = s.heroes[h.id];
      if (!hero.owned) {
        hero.owned = true;
        if (s.formation.length < maxHeroSlots(s) && !s.formation.includes(h.id)) s.formation.push(h.id);
        result = { type: 'new', heroId: h.id, rarity };
      } else {
        const shards = rc.dupShards[rarity];
        hero.shards += shards;
        result = { type: 'dup', heroId: h.id, rarity, shards };
      }
    }
    results.push(result);
  }
  syncUnlocks(s);
  saveState();
  return { results };
}

// ---------- 英雄 ----------
export function heroLevelCost(hid, s) {
  s = s || getState();
  const lv = s.heroes[hid].level;
  return {
    cattle: Math.round(40 * Math.pow(1.095, lv - 1)),
    silver: Math.round(12 * Math.pow(1.085, lv - 1)),
  };
}
export function heroLevelUp(hid, s) {
  s = s || getState();
  const h = s.heroes[hid];
  if (!h || !h.owned || h.level >= CFG.metaProgression.heroLeveling.maxLv) return false;
  const c = heroLevelCost(hid, s);
  if (s.currencies.cattle < c.cattle || s.currencies.silver < c.silver) return false;
  s.currencies.cattle -= c.cattle; s.currencies.silver -= c.silver;
  h.level += 1; saveState(); return true;
}
export function heroStarCost(hid, s) {
  s = s || getState();
  const stars = s.heroes[hid].stars;
  if (stars >= 5) return null;
  return CFG.metaProgression.heroLeveling.starShardCosts[stars]; // [1]=30 for 1->2
}
export function heroStarUp(hid, s) {
  s = s || getState();
  const h = s.heroes[hid];
  const c = heroStarCost(hid, s);
  if (!h || !h.owned || c == null || h.shards < c) return false;
  h.shards -= c; h.stars += 1; saveState(); return true;
}
export function heroUltMult(hid, s) {
  s = s || getState();
  const h = s.heroes[hid];
  const base = 1 + 0.045 * (h.level - 1);
  const star = 1 + 0.08 * (h.stars - 1);
  return base * star;
}
export function toggleFormation(hid, s) {
  s = s || getState();
  if (!s.heroes[hid].owned) return false;
  const idx = s.formation.indexOf(hid);
  if (idx >= 0) { s.formation.splice(idx, 1); saveState(); return true; }
  if (s.formation.length >= maxHeroSlots(s)) return false;
  s.formation.push(hid); saveState(); return true;
}

// ---------- 签到 / 日常 / 广告 ----------
export const CHECKIN_REWARDS = [
  { day: 1, label: '牛羊×150 白银×100', grant: { cattle: 150, silver: 100 } },
  { day: 2, label: '白银×500', grant: { silver: 500 } },
  { day: 3, label: '强化石×30 丝绸×80', grant: { enhStone: 30, silk: 80 } },
  { day: 4, label: 'SR名将碎片×20', grant: { srShards: 20 } },
  { day: 5, label: '牛羊×300 丝绸×150', grant: { cattle: 300, silk: 150 } },
  { day: 6, label: '白银×400 强化石×40', grant: { silver: 400, enhStone: 40 } },
  { day: 7, label: '十连券×1 白银×800', grant: { tenPull: 1, silver: 800 } },
];
export function checkInStatus(s) {
  s = s || getState();
  const td = todayStr();
  const canClaim = s.checkIn.lastDate !== td;
  const nextStreak = canClaim ? (s.checkIn.lastDate === yesterdayStr() ? s.checkIn.streak + 1 : 1) : s.checkIn.streak;
  const day = ((nextStreak - 1) % 7) + 1;
  return { canClaim, day, nextStreak };
}
export function claimCheckIn(s) {
  s = s || getState();
  const st = checkInStatus(s);
  if (!st.canClaim) return null;
  const reward = CHECKIN_REWARDS[st.day - 1];
  const g = reward.grant;
  if (g.cattle) addCurrency(s, 'cattle', g.cattle);
  if (g.silver) addCurrency(s, 'silver', g.silver);
  if (g.silk) addCurrency(s, 'silk', g.silk);
  if (g.enhStone) addCurrency(s, 'enhStone', g.enhStone);
  if (g.tenPull) s.items.tenPullTickets += g.tenPull;
  if (g.srShards) {
    const sr = ALL_HERO_IDS.filter(id => s.heroes[id].owned && heroById[id].rarity === 'SR');
    if (sr.length) s.heroes[sr[0]].shards += g.srShards;
    else s.gacha.universalShards += g.srShards;
  }
  s.checkIn.lastDate = todayStr();
  s.checkIn.streak = st.nextStreak;
  s.checkIn.totalDays = (s.checkIn.totalDays || 0) + 1;
  saveState();
  return reward;
}

export const DAILY_TASKS = [
  { id: 'clear_battle', name: '通关任意关卡 1 次', target: 1, reward: { silver: 80 } },
  { id: 'kill_enemies', name: '击败 60 名敌人', target: 60, reward: { silver: 60 } },
  { id: 'cast_ults', name: '释放名将大招 3 次', target: 3, reward: { silk: 50 } },
  { id: 'build_towers', name: '建造/升级防御塔 5 次', target: 5, reward: { cattle: 120 } },
];
export function addDaily(s, id, n) {
  s = s || getState();
  s.daily.progress[id] = (s.daily.progress[id] || 0) + (n || 1);
}
export function claimDaily(s, id) {
  s = s || getState();
  const task = DAILY_TASKS.find(t => t.id === id);
  if (!task || s.daily.claimed[id]) return null;
  if ((s.daily.progress[id] || 0) < task.target) return null;
  s.daily.claimed[id] = true;
  for (const k of Object.keys(task.reward)) addCurrency(s, k, task.reward[k]);
  saveState();
  return task;
}

export function adCount(s, slot) {
  s = s || getState();
  return s.ad.counts[slot] || 0;
}
export function bumpAd(s, slot) {
  if (typeof s === 'string' || slot === undefined) { slot = s; s = getState(); }
  s = s || getState();
  s.ad.counts[slot] = (s.ad.counts[slot] || 0) + 1;
  saveState();
}
export function adLimit(slot) {
  const table = { double_offline: 2, free_ten_pull: 1, quick_tribute: 3, boss_revive: 1, branch_reroll: 1 };
  return table[slot] || 1;
}

// ---------- 分封 / 天赋 ----------
export function sealsPreview(s) {
  s = s || getState();
  const cleared = clearedNodeIds(s).length;
  if (cleared < 1) return 0;
  const endGameMult = 1 + (isNodeCleared(s, 18) ? 0.20 : 0) + (isNodeCleared(s, 20) ? 0.35 : 0);
  const gain = (1 + 0.10 * (s.talents.tal_seal_gain || 0));
  return Math.floor(12 * Math.pow(cleared, 1.35) * (1 + 0.025 * (s.prestige.maxWaveRecord || 0)) * endGameMult * gain);
}
export function canPrestige(s) {
  s = s || getState();
  return isNodeCleared(s, 4);
}
export function doPrestige(s) {
  s = s || getState();
  if (!canPrestige(s)) return null;
  const gain = sealsPreview(s);
  if (gain <= 0) return null;
  s.prestige.seals += gain;
  s.prestige.count += 1;
  s.prestige.history = s.prestige.history || [];
  s.prestige.history.push({ ts: Date.now(), gained: gain, keptNodes: clearedNodeIds(s) });
  s.territory = {};
  s.formation = s.formation.filter(id => s.heroes[id].owned);
  if (s.prestige.count >= 1) s.heroes.hero_genghis.owned = true;
  syncUnlocks(s);
  saveState();
  return gain;
}
export function buyTalent(tid, s) {
  s = s || getState();
  const t = CFG.prestige.talents.find(x => x.id === tid);
  if (!t) return false;
  const lv = s.talents[tid] || 0;
  if (lv >= t.maxLv) return false;
  const cost = talentCost(t, lv, s);
  if (s.prestige.seals < cost) return false;
  s.prestige.seals -= cost;
  s.talents[tid] = lv + 1;
  saveState();
  return true;
}

// ---------- 技能 / 科技 / 精炼 ----------
export function upgradeTech(tid, s) {
  s = s || getState();
  const item = CFG.metaProgression.silkTechTree.find(t => t.id === tid);
  if (!item) return false;
  const lv = s.tech[tid] || 0;
  if (lv >= item.maxLv) return false;
  const cost = techCost(tid, lv);
  if (s.currencies.silk < cost) return false;
  s.currencies.silk -= cost;
  s.tech[tid] = lv + 1;
  saveState();
  return true;
}
export function upgradeRelic(slot, s) {
  s = s || getState();
  const lv = s.relics[slot] || 0;
  if (lv >= 20) return false;
  const cost = relicCost(lv);
  if (s.currencies.enhStone < cost) return false;
  s.currencies.enhStone -= cost;
  s.relics[slot] = lv + 1;
  saveState();
  return true;
}
export function upgradeCattle(s) {
  s = s || getState();
  const lv = s.cattleTrainingLv || 0;
  if (lv >= 30) return false;
  const cost = cattleTrainingCost(lv);
  if (s.currencies.cattle < cost) return false;
  s.currencies.cattle -= cost;
  s.cattleTrainingLv = lv + 1;
  saveState();
  return true;
}

// ---------- 战斗结算 ----------
export function firstClearReward(nodeId, stars) {
  const n = nodeById[nodeId];
  const t = n.tributePerMin || 10;
  const extraSilver = stars >= 3 ? 1.5 : (stars >= 2 ? 1.3 : 1);
  const extraStone = stars >= 2 ? 1.3 : 1;
  return {
    cattle: Math.round(80 * t),
    silk: Math.round(30 * t),
    silver: Math.round(60 * t * extraSilver),
    enhStone: Math.round(8 * t * extraStone),
  };
}
export function replayReward(nodeId) {
  const n = nodeById[nodeId];
  const t = n.tributePerMin || 10;
  return { cattle: Math.round(12 * t), silk: Math.round(4 * t), silver: Math.round(10 * t), enhStone: Math.max(1, Math.round(t * 0.4)) };
}
export function sweepReward(nodeId) {
  const n = nodeById[nodeId];
  const base = n.tributePerMin * 30 * 0.75;
  return {
    cattle: Math.floor(base * 0.45), silk: Math.floor(base * 0.30),
    silver: Math.floor(base * 0.20), enhStone: Math.floor(base * 0.05),
  };
}
export function canSweepToday(s) {
  s = s || getState();
  return (s.daily.sweepsUsed || 0) < CFG.miniGame.daily.sweepFreeCount;
}
export function recordBattleResult(s, nodeId, stars, reward, isFirst, durationMs, stats, endless) {
  s = s || getState();
  s.stats.battles += 1;
  if (stars > 0) s.stats.wins += 1;
  s.stats.kills += stats.kills || 0;
  s.stats.ults += stats.ults || 0;
  s.stats.totalGold += stats.goldEarned || 0;
  if (endless) {
    s.prestige.maxWaveRecord = Math.max(s.prestige.maxWaveRecord || 0, endless.waves || 0);
    s.stats.maxEndlessWave = Math.max(s.stats.maxEndlessWave || 0, endless.waves || 0);
  } else if (stars > 0) {
    const key = 'N' + nodeId;
    const prev = s.territory[key] || { stars: 0, firstClearAt: 0, endlessBest: 0 };
    if (stars > prev.stars) {
      s.territory[key] = { stars: stars, firstClearAt: prev.firstClearAt || Date.now(), endlessBest: prev.endlessBest || 0, lastClearAt: Date.now() };
    } else {
      prev.lastClearAt = Date.now();
      s.territory[key] = prev;
    }
    if (stars === 3 && !s.territory[key].sweepUnlocked) s.territory[key].sweepUnlocked = true;
    // title N20
    if (nodeId >= 20) { s.profile.title = '征服世界者'; }
    else if (nodeId >= 10) { s.profile.title = '欧亚征服者'; }
    else if (nodeId >= 4) { s.profile.title = '草原雄主'; }
  }
  if (reward) {
    for (const k of Object.keys(reward)) addCurrency(s, k, reward[k]);
  }
  syncUnlocks(s);
  saveState();
}
export function grantEndlessRewards(s, waves, bossKills) {
  const silver = waves * 15;
  const seals = bossKills * 18;
  addCurrency(s, 'silver', silver);
  s.prestige.seals += seals;
  saveState();
  return { silver, seals };
}
