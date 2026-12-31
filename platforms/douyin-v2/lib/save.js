// ---- 抖音单画布适配：存储适配层 ----
// 浏览器/localStorage 可用时沿用；抖音容器内由宿主注入 globalThis.__DY_STORE__（dy 云存档承载），
// 避免把跨次进度只留在这台设备。缺失时降级为内存存储，绝不影响开局。
const MEM = new Map();
function store() {
  if (globalThis.__DY_STORE__) return globalThis.__DY_STORE__;
  try {
    if (typeof localStorage !== 'undefined' && localStorage) return localStorage;
  } catch (e) { /* ignore */ }
  return {
    getItem: (k) => (MEM.has(k) ? MEM.get(k) : null),
    setItem: (k, v) => { MEM.set(k, String(v)); },
    removeItem: (k) => { MEM.delete(k); },
  };
}

// v2 存档：独立 key 与版本，绝不触碰旧版 cskz_save
const SAVE_KEY = 'cskz_refactor_v2';
const SAVE_VERSION = 2;

const DEFAULTS = () => ({
  version: SAVE_VERSION,
  createdAt: Date.now(),
  settings: { sound: true, lowFx: false },
  // progress[nodeId] = { stars, bestHp, clears }
  progress: {},
  // 波次断点续战
  checkpoint: null,
  coachSeen: {},
  // 养成系统（docs/23 §6）：四货币 + 科技树 12 + 招募升星 + 分封天赋 + 签到 + 羁绊
  progression: {
    gold: 0,         // 国库金（战斗结余 5%）
    horseshoes: 0,   // 马蹄银（关卡首通）
    silk: 0,         // 丝绸（羁绊达成）
    mandate: 0,      // 长生天之印（Boss 首杀）
    tech: {},        // techId -> level（四大汗国科技树 12 项）
    heroes: {},      // heroId -> stars（名将招募升星）
    talents: {},     // 分封转生天赋（长生天之印点天赋）
    checkin: { lastDay: 0, streak: 0 },
    lastTributeAt: 0, // 离线纳贡结算
  },
});

// ---- 科技树 12 项（docs/06 §5.2 简化参数化：每项 1 级，马蹄银消耗） ----
export const TECH_TREE = [
  { id: 't_atk_kesig', name: '怯薛箭术', branch: 'goldenhorde', cost: 2, effect: { dmgMult: 1.05 }, desc: '塔伤 +5%' },
  { id: 't_atk_treb', name: '回回炮技', branch: 'ilkhan', cost: 2, effect: { dmgMult: 1.05 }, desc: '塔伤 +5%（叠加）' },
  { id: 't_atk_barracks', name: '罗斯枪阵', branch: 'goldenhorde', cost: 3, effect: { dmgMult: 1.08 }, desc: '塔伤 +8%' },
  { id: 't_hp_wall', name: '城防加固', branch: 'goldenhorde', cost: 2, effect: { towerHpMult: 1.15 }, desc: '塔耐久 +15%' },
  { id: 't_econ_tax', name: '达鲁花赤税册', branch: 'goldenhorde', cost: 2, effect: { killGoldMult: 1.08 }, desc: '击杀军饷 +8%' },
  { id: 't_econ_silk', name: '丝路商站', branch: 'ilkhan', cost: 3, effect: { discountSub: 0.05 }, desc: '建造成本 -5%' },
  { id: 't_early_yam', name: '站赤驿传', branch: 'chagatai', cost: 2, effect: { earlyMult: 1.2 }, desc: '提前出兵奖励 +20%' },
  { id: 't_ult_cd', name: '那可儿侍从', branch: 'chagatai', cost: 3, effect: { heroCdMult: 0.9 }, desc: '英雄技 CD -10%' },
  { id: 't_ult_dmg', name: '蒙古弓力', branch: 'chagatai', cost: 2, effect: { ultDmgMult: 1.15 }, desc: '英雄技伤害 +15%' },
  { id: 't_summon_hp', name: '签军令', branch: 'ilkhan', cost: 2, effect: { summonHpMult: 1.2 }, desc: '召唤物生命 +20%' },
  { id: 't_move_cd', name: '骑术轮训', branch: 'chagatai', cost: 2, effect: { relocateCdSub: 2 }, desc: '迁徙 CD -2s' },
  { id: 't_castle', name: '石构城垣', branch: 'goldenhorde', cost: 3, effect: { startHpBonus: 5 }, desc: '开局城防 +5' },
];
// ---- 分封天赋（长生天之印） ----
export const TALENTS = [
  { id: 'talent_gold2', name: '分封采邑', cost: 2, effect: { startGoldBonus: 120 }, desc: '开局军饷 +120' },
  { id: 'talent_crit', name: '那颜亲卫', cost: 2, effect: { critBonus: 0.05 }, desc: '暴击 +5%' },
  { id: 'talent_all', name: '诸王贡表', cost: 3, effect: { dmgMult: 1.06, killGoldMult: 1.06 }, desc: '塔伤/军饷 +6%' },
];
// ---- 羁绊（7 条，docs/01 §7；对局内自动计算，此处为档案与丝绸奖励） ----
export const SYNERGY_LORE = [
  { id: 'syn_steppe_storm', name: '草原风暴' }, { id: 'syn_imperial_ordnance', name: '帝弓巨炮' },
  { id: 'syn_kipchak_curtain', name: '钦察幕帘' }, { id: 'syn_silk_road', name: '丝路双市' },
  { id: 'syn_desert_beacon', name: '漠上烽火' }, { id: 'syn_siege_symphony', name: '攻城协奏' },
  { id: 'syn_tengri_majesty', name: '长生天威仪' },
];
// ---- 名将招募（马蹄银+碎片） ----
export const RECRUIT_COST = { SR: 3, R: 1, SSR: 5 }; // 升星每级
export function heroStarsOf(save, id) { return (save.progression.heroes || {})[id] || 0; }
export function modsFromSave(save) {
  const p = (save && save.progression) || {};
  const mods = { critBonus: 0 };
  const apply = eff => { for (const [k, v] of Object.entries(eff || {})) { if (k === 'dmgMult') mods.dmgMult = (mods.dmgMult || 1) * v; else if (k === 'critBonus') mods.critBonus += v; else mods[k] = (typeof v === 'number' && mods[k] != null && k !== 'discountSub' && k !== 'relocateCdSub') ? mods[k] * v : v; } };
  for (const t of TECH_TREE) if ((p.tech || {})[t.id]) apply(t.effect);
  for (const t of TALENTS) if ((p.talents || {})[t.id]) apply(t.effect);
  return mods;
}
// ---- 离线纳贡（docs/06 §3.2：每小时国库金 2，上限 16 小时） ----
export function settleTribute(save) {
  // 边界：旧档/损坏档无 progression 时安全初始化，不裸取 lastTributeAt
  if (!save || typeof save !== 'object') return 0;
  if (!save.progression || typeof save.progression !== 'object') save.progression = DEFAULTS().progression;
  const p = save.progression;
  const now = Date.now();
  const last = p.lastTributeAt || now;
  const hours = Math.min(16, Math.max(0, Math.floor((now - last) / 3600000)));
  const gained = hours * 2;
  if (gained > 0) { p.gold = (p.gold || 0) + gained; p.lastTributeAt = now; persist(); }
  return gained;
}
// ---- 签到（每日国库金+马蹄银；连续 7 天加倍） ----
export function dailyCheckin(save) {
  if (!save || typeof save !== 'object') return null;
  if (!save.progression || typeof save.progression !== 'object') save.progression = DEFAULTS().progression;
  if (!save.progression.checkin) save.progression.checkin = { lastDay: 0, streak: 0 };
  const now = new Date();
  const today = now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
  const c = save.progression.checkin;
  if (c.lastDay === today) return null;
  const yest = new Date(now.getTime() - 86400000);
  const yestDay = yest.getFullYear() * 10000 + (yest.getMonth() + 1) * 100 + yest.getDate();
  c.streak = (c.lastDay === yestDay) ? c.streak + 1 : 1;
  c.lastDay = today;
  const mult = c.streak >= 7 ? 2 : 1;
  save.progression.gold += 20 * mult;
  save.progression.horseshoes += 1 * mult;
  persist();
  return { gold: 20 * mult, horseshoes: 1 * mult, streak: c.streak };
}

let cache = null;

export function saveState() {
  if (!cache) return DEFAULTS();
  return cache;
}

export function loadSave() {
  if (cache) return cache;
  let data = null;
  try {
    const raw = store().getItem(SAVE_KEY);
    if (raw) {
      data = JSON.parse(raw);
      if (!data || data.version !== SAVE_VERSION) data = null; // 版本不符：重新开局（不迁移旧版 v1 档）
      else {
        // 旧档字段补齐（如 progression 缺失）：与 DEFAULTS 合并，不丢已有进度
        const d = DEFAULTS();
        for (const k of Object.keys(d)) if (data[k] === undefined || data[k] === null) data[k] = d[k];
        if (!data.progression.checkin) data.progression.checkin = d.progression.checkin;
      }
    }
  } catch (e) { data = null; }
  cache = data || DEFAULTS();
  persist();
  return cache;
}

export function persist() {
  try { store().setItem(SAVE_KEY, JSON.stringify(cache)); } catch (e) { /* 存储不可用时仅内存运行 */ }
}

export function update(mutator) {
  mutator(cache);
  persist();
}

export function setCheckpoint(cp) { update(s => { s.checkpoint = cp; }); }
export function clearCheckpoint() { update(s => { s.checkpoint = null; }); }
export function markCoach(key) { update(s => { s.coachSeen[key] = 1; }); }
export function setSetting(k, v) { update(s => { s.settings[k] = v; }); }

// 测试/重置支持：只清 v2 自己的 key
export function resetSave() {
  try { store().removeItem(SAVE_KEY); } catch (e) {}
  cache = null;
  return loadSave();
}

export const SAVE_KEY_NAME = SAVE_KEY;
