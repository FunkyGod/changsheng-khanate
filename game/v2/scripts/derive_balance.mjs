// v2 平衡派生源（构建期从权威 data/game_balance_config.json 提取，不修改权威文件）
// 输出 balance_ref.json：26 敌完整表（hpMult/armor/res/speed/leak/tags/gold 兜底）+ 13 英雄 + 派生单位源
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..', '..', '..');
const cfg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'data', 'game_balance_config.json'), 'utf8'));

const out = {
  enemies: cfg.enemies.map(e => ({
    id: e.id, hpMult: e.hpMult, armor: e.armor, res: e.res, speed: e.speed, leak: e.leak, tags: e.tags || [],
    gold: e.gold,
  })),
  heroes: Object.fromEntries(cfg.heroes.map(h => [h.id, {
    id: h.id, rarity: h.rarity, role: h.role, cd: h.cd, ultDmg: h.ultDmg, ultType: h.ultType,
    localAtkSpeedAura: h.localAtkSpeedAura || 0.15,
  }])),
  hero: (() => {
    const h = cfg.heroes.find(x => x.id === 'hero_jelme');
    return { ultDmg: h.ultDmg, ultTargets: 6, cd: h.cd, localAtkSpeedAura: h.localAtkSpeedAura };
  })(),
  // 派生单位源（N02+ 解锁单位，数值为开发派生待策划统一 schema 确认）
  derivedUnits: (() => {
    const t = id => cfg.towers.find(x => x.id === id);
    const br = (towerId, branchId) => Object.values(t(towerId).branches).find(b => b.id === branchId);
    const naphtha = br('ilkhan_alchemy', 'ilkhan_naphtha');
    const sharp = br('kesig_archer', 'kesig_sharpshooter');
    const rider = t('chagatai_rider');
    const guard = br('goldenhorde_barracks', 'gh_rus_infantry');
    const beast = br('chagatai_antibeast', 'chagatai_fireox');
    const siege = br('ilkhan_abbasid', 'ilkhan_battering_ram');
    const court = br('goldenhorde_court', 'gh_darughachi');
    const vassal = cfg.specialStructures.find(x => x.id === 'rum_vassal_camp');
    // 18 转职分支完整数值（legacy A/B lv4-6，mapsTo active 6 支 + future 12 支）
    const branches = {};
    for (const tw of cfg.towers) {
      for (const [k, b] of Object.entries(tw.branches || {})) {
        branches[b.id] = { id: b.id, name: b.name, sourceTower: tw.id, attackType: b.attackType, levels: b.levels || null, c2: b.c2 || 0, tags: b.tags || [] };
      }
    }
    return {
      naphtha: naphtha.levels[0], sharpshooter: sharp.levels[0],
      rider: { c1: rider.c1, baseLevels: rider.baseLevels },
      guard: guard.levels, beast: beast.levels, siege: siege.levels, court: court.levels,
      vassal: { levels: vassal.levels || null, cost: vassal.cost || 0 },
      branches,
    };
  })(),
  synergies: cfg.synergies || [],
};
fs.writeFileSync(path.join(__dirname, 'balance_ref.json'), JSON.stringify(out, null, 1));
console.log('[v2-balance] derived', out.enemies.length, 'enemies,', Object.keys(out.heroes).length, 'heroes');
