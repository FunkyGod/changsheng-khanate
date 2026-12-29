// 合规演义化显示名表（权威源：data/i18n/display_names.zhCN.json）。
// 内部 ID 永不改动，显示层一律经 DisplayName(id) 查询；全部 miss 才回退内部 id/兜底。
import rawNames from '../../data/i18n/display_names.zhCN.json';

export const I18N_RAW = rawNames;
export const FLAT = {};

function flatten(obj, prefix) {
  if (obj == null) return;
  if (typeof obj === 'string') { if (prefix) FLAT[prefix] = obj; return; }
  if (typeof obj !== 'object') return;
  for (const k of Object.keys(obj)) {
    if (k === '$schema') continue;
    const v = obj[k];
    const key = prefix ? (prefix + '.' + k) : k;
    if (typeof v === 'string') {
      FLAT[key] = v;
      if (!FLAT[k]) FLAT[k] = v;
      else if (!prefix) FLAT[k] = v;
    } else if (v && typeof v === 'object') {
      flatten(v, key);
    }
  }
}
// entities/skills/status/terms/ui/env 分组内：叶子键直接可查（如 node_04 / map_steppe / enemy_xxx / skill.ult.xxx）
flatten(rawNames.entities || {}, '');
flatten(rawNames.skills || {}, '');
flatten(rawNames.status || {}, '');
flatten(rawNames.terms || {}, '');
flatten(rawNames.ui || {}, '');
flatten(rawNames.env || {}, 'env');
FLAT['boss_viet_java_tran'] = FLAT['boss_viet_java_tran'] || '藤江雾主';
FLAT['boss_viet_java_raden'] = FLAT['boss_viet_java_raden'] || '雨林象王';
// 兼容无前缀查询：node_04 / N4 / 4 / hero ult / status / env
export function DisplayName(id, fallback) {
  if (id == null) return fallback || '';
  const key = String(id);
  const candidates = [key];
  if (/^\d+$/.test(key)) candidates.push('node_' + key.padStart(2, '0'));
  else if (/^N\d+$/i.test(key)) candidates.push('node_' + key.slice(1).padStart(2, '0'));
  else if (/^node_?\d+$/i.test(key) && !FLAT[key]) candidates.push('node_' + key.replace(/\D/g, '').padStart(2, '0'));
  candidates.push('skill.ult.' + key, 'status.' + key, 'term.' + key, 'currency.' + key.toLowerCase(), 'env.' + key);
  for (const c of candidates) {
    if (Object.prototype.hasOwnProperty.call(FLAT, c) && FLAT[c]) return FLAT[c];
    if (Object.prototype.hasOwnProperty.call(runtimeOverride, c) && runtimeOverride[c]) return runtimeOverride[c];
  }
  if (Object.prototype.hasOwnProperty.call(runtimeOverride, key) && runtimeOverride[key]) return runtimeOverride[key];
  return fallback || key; // miss 回退内部 id
}

// 兼容别名：外部 JSON 覆盖（运行期扩展/热更）
let runtimeOverride = {};
export function mergeExternalDisplay(obj) {
  if (!obj || typeof obj !== 'object') return;
  const visit = (o, prefix) => {
    for (const k of Object.keys(o)) {
      if (k === '$schema') continue;
      const v = o[k];
      const key = prefix ? (prefix + '.' + k) : k;
      if (typeof v === 'string') runtimeOverride[key] = v;
      else if (v && typeof v === 'object') visit(v, key);
    }
  };
  visit(obj, '');
}
// 兼容旧接口
export function display(id, fallback) { return DisplayName(id, fallback); }
export function envName(id) {
  const k = 'env.' + id;
  return FLAT[k] || DisplayName(id, id);
}
export function ultName(heroId) {
  return DisplayName('skill.ult.' + heroId, '名将技');
}
export function statusName(id) {
  return DisplayName('status.' + id, id);
}
export function termName(key, fallback) {
  return DisplayName('term.' + key, fallback || key);
}
export function uiName(key, fallback) {
  return DisplayName('ui.' + key, fallback || key);
}

// 兜底映射：display_names 暂未覆盖的非实体类（阵营羁绊等），仍保持演义化
export const EXTRA_NAMES = {
  hero_genghis: '苍狼可汗·铁木', hero_subutai: '疾风统帅·速白', hero_hulagu: '焚炎领主·旭烈',
  hero_kublai: '龙纹大帝·忽必', hero_batu: '霜帐君主·拔都', hero_chagatai: '飓沙法王·察哈',
  hero_tolui: '虚影谋主·拖雷', hero_guokan: '轰雷将军·郭侃', hero_jebe: '穿杨神射·哲别',
  hero_jelme: '狼牙先锋·者勒', hero_muqali: '鎏金太师·木华', hero_uriyangkhadai: '藤林奇将·兀良',
  hero_rum_sultan: '双鹰盟主·凯霍',
  boss_viet_java_tran: '藤江雾主', boss_viet_java_raden: '雨林象王',
};
const origDisplayName = DisplayName;
export function displayName(id, fallback) {
  if (id != null && EXTRA_NAMES[String(id)]) return EXTRA_NAMES[String(id)];
  // 尝试把带前缀的敌对首领拆分 id 归并到显示名
  const s = String(id);
  if (s === 'boss_viet_java_tran' || s === 'boss_viet_java_raden') return EXTRA_NAMES[s];
  const r = origDisplayName(id, '');
  if (r && r !== String(id)) return r;
  return fallback || r || String(id);
}
export { origDisplayName as rawDisplayName };
