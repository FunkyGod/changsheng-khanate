// ../data/game_balance_config.json
var game_balance_config_default = { meta: { gameTitle: "\u957F\u751F\u5929\u4E4B\u5F13\uFF1A\u6C57\u56FD\u7EAA\u5143", version: "1.0.0", gridSize: { cols: 16, rows: 9 }, baseConstants: { baseTowerCost: 100, baseDps: 20, armorK: 100, alchemyResK: 100, baseCritMult: 1.6, maxCritChance: 0.9, maxVulnerability: 1, maxSlowRatio: 0.65, bossMaxSlowRatio: 0.4, bossPercentDpsCapRatio: 0.06, playerBaseHp: 20, baseCommandCap: 8, maxCommandCap: 14, earlyWaveBonusPerSec: 2.5, sellRefundBase: 0.75, sellRefundAdvanced: 0.7, respecBranchRefund: 0.8, mobileMoveCooldownSec: 12, mobileRelocateStunSec: 1.5, econTowerSoftCap: 2, econTowerOverflowMult: 0.5, levelCostMultipliers: [1, 0.85, 1.25, 2.2, 3.1, 4.4], levelPowerBenchmarks: [1, 1.55, 2.35, 4.05, 5.95, 8.6], enemyBaseHp: 100 } }, factions: [{ id: "yuan", name: "\u5929\u7A79\u738B\u5EAD", unlockNode: 1 }, { id: "chagatai", name: "\u98D3\u6C99\u6C57\u56FD", unlockNode: 3 }, { id: "ilkhan", name: "\u661F\u7130\u6C57\u56FD", unlockNode: 9 }, { id: "goldenhorde", name: "\u971C\u72FC\u6C57\u56FD", unlockNode: 13 }, { id: "special", name: "\u540C\u76DF\u8BBE\u65BD", unlockNode: 1 }], towers: [{ id: "kesig_archer", name: "\u602F\u7FBD\u5F13\u8425", faction: "yuan", c1: 100, tags: ["ranged", "cavalry_archer", "anti_air"], attackType: "direct_single", damageType: "physical", mobile: false, baseLevels: [{ lv: 1, dmg: 20, interval: 1, range: 3.4, crit: 0.08, critMult: 1.6, flatPen: 0, pctPen: 0, aoeTargets: 1, shieldMult: 1 }, { lv: 2, dmg: 27, interval: 0.87, range: 3.6, crit: 0.1, critMult: 1.6, flatPen: 5, pctPen: 0, aoeTargets: 1, shieldMult: 1 }, { lv: 3, dmg: 37, interval: 0.79, range: 3.8, crit: 0.12, critMult: 1.6, flatPen: 10, pctPen: 0, aoeTargets: 1, shieldMult: 1 }], branches: { A: { id: "kesig_sharpshooter", name: "\u795E\u5C04\u624B\xB7\u91CD\u5F13", attackType: "pierce_line", damageType: "physical", mobile: false, tags: ["ranged", "cavalry_archer", "anti_air", "pierce"], levels: [{ lv: 4, dmg: 92, interval: 0.9, range: 5, crit: 0.22, critMult: 1.85, flatPen: 25, pctPen: 0, aoeTargets: 1.9, pierceMax: 3, shieldMult: 1, antiAirBonus: 0.35 }, { lv: 5, dmg: 126, interval: 0.84, range: 5.3, crit: 0.26, critMult: 1.85, flatPen: 35, pctPen: 0, aoeTargets: 2.1, pierceMax: 4, shieldMult: 1, antiAirBonus: 0.35 }, { lv: 6, dmg: 172, interval: 0.78, range: 5.6, crit: 0.3, critMult: 1.85, flatPen: 45, pctPen: 0, aoeTargets: 2.3, pierceMax: 5, shieldMult: 1, antiAirBonus: 0.35 }] }, B: { id: "kesig_mangudai", name: "\u66FC\u53E4\u6B79\xB7\u6E38\u9A91", attackType: "displacement_shot", damageType: "physical", mobile: true, tags: ["ranged", "cavalry_archer", "mobile", "control"], levels: [{ lv: 4, dmg: 44, interval: 0.56, range: 3.6, crit: 0.14, critMult: 1.65, flatPen: 10, pctPen: 0, aoeTargets: 1, knockbackEvery: 3, knockbackDist: 0.45, shieldMult: 1 }, { lv: 5, dmg: 60, interval: 0.51, range: 3.8, crit: 0.16, critMult: 1.65, flatPen: 15, pctPen: 0, aoeTargets: 1, knockbackEvery: 3, knockbackDist: 0.55, shieldMult: 1 }, { lv: 6, dmg: 82, interval: 0.47, range: 4, crit: 0.18, critMult: 1.65, flatPen: 20, pctPen: 0, aoeTargets: 1, knockbackEvery: 3, knockbackDist: 0.65, shieldMult: 1 }] } } }, { id: "siege_trebuchet", name: "\u5DE5\u5175\u6295\u77F3\u8F66", faction: "yuan", c1: 175, tags: ["siege", "aoe"], attackType: "parabolic_aoe", damageType: "physical", mobile: false, baseLevels: [{ lv: 1, dmg: 68, interval: 2.6, range: 4.4, aoeRadius: 1.15, crit: 0.05, critMult: 1.6, flatPen: 0, pctPen: 0, aoeTargets: 2.3, shieldMult: 1.35 }, { lv: 2, dmg: 98, interval: 2.45, range: 4.6, aoeRadius: 1.25, crit: 0.06, critMult: 1.6, flatPen: 0, pctPen: 0.05, aoeTargets: 2.5, shieldMult: 1.45 }, { lv: 3, dmg: 138, interval: 2.3, range: 4.8, aoeRadius: 1.35, crit: 0.07, critMult: 1.6, flatPen: 0, pctPen: 0.1, aoeTargets: 2.7, shieldMult: 1.55 }], branches: { A: { id: "trebuchet_counterweight", name: "\u56DE\u56DE\u70AE\xB7\u5DE8\u77F3", attackType: "parabolic_aoe", damageType: "physical", mobile: false, tags: ["siege", "aoe", "shield_breaker"], levels: [{ lv: 4, dmg: 295, interval: 2.85, range: 6, aoeRadius: 1.55, crit: 0.1, critMult: 1.7, flatPen: 0, pctPen: 0.3, aoeTargets: 2.9, shieldMult: 2.4, armorBreakPct: 0.25 }, { lv: 5, dmg: 420, interval: 2.7, range: 6.3, aoeRadius: 1.7, crit: 0.12, critMult: 1.7, flatPen: 0, pctPen: 0.4, aoeTargets: 3.2, shieldMult: 2.7, armorBreakPct: 0.25 }, { lv: 6, dmg: 595, interval: 2.55, range: 6.6, aoeRadius: 1.85, crit: 0.14, critMult: 1.7, flatPen: 0, pctPen: 0.5, aoeTargets: 3.5, shieldMult: 3, armorBreakPct: 0.25 }] }, B: { id: "trebuchet_thunderbomb", name: "\u9707\u5929\u96F7\xB7\u706B\u836F", attackType: "parabolic_aoe", damageType: "hybrid", mobile: false, tags: ["siege", "aoe", "gunpowder", "control"], levels: [{ lv: 4, dmg: 215, interval: 2.25, range: 4.6, aoeRadius: 1.65, crit: 0.1, critMult: 1.6, flatPen: 0, pctPen: 0.15, aoeTargets: 3.4, dotDps: 22, dotDur: 4, stunSec: 0.55, shieldMult: 1.7 }, { lv: 5, dmg: 305, interval: 2.12, range: 4.8, aoeRadius: 1.8, crit: 0.12, critMult: 1.6, flatPen: 0, pctPen: 0.2, aoeTargets: 3.7, dotDps: 32, dotDur: 4, stunSec: 0.65, shieldMult: 1.85 }, { lv: 6, dmg: 435, interval: 2, range: 5, aoeRadius: 1.95, crit: 0.14, critMult: 1.6, flatPen: 0, pctPen: 0.25, aoeTargets: 4, dotDps: 46, dotDur: 4, stunSec: 0.75, shieldMult: 2 }] } } }, { id: "ordu_pavilion", name: "\u91D1\u5E10\u8425\u5E10", faction: "yuan", c1: 150, tags: ["support", "econ"], attackType: "aura_econ", damageType: "none", mobile: false, baseLevels: [{ lv: 1, range: 2, atkSpeedAura: 0.1, rangeAura: 0.05, goldPer15s: 8 }, { lv: 2, range: 2.2, atkSpeedAura: 0.14, rangeAura: 0.07, goldPer15s: 12 }, { lv: 3, range: 2.4, atkSpeedAura: 0.18, rangeAura: 0.09, goldPer15s: 17 }], branches: { A: { id: "ordu_yam_station", name: "\u9A7F\u7AD9\xB7\u75BE\u98CE\u8425", attackType: "aura_econ", damageType: "none", tags: ["support"], levels: [{ lv: 4, range: 2.6, atkSpeedAura: 0.26, rangeAura: 0.12, heroCdReduce: 0.12 }, { lv: 5, range: 2.9, atkSpeedAura: 0.33, rangeAura: 0.15, heroCdReduce: 0.16 }, { lv: 6, range: 3.2, atkSpeedAura: 0.4, rangeAura: 0.18, heroCdReduce: 0.2 }] }, B: { id: "ordu_pasture", name: "\u65A1\u8033\u6735\u7267\u573A", attackType: "aura_econ", damageType: "none", tags: ["support", "econ"], levels: [{ lv: 4, range: 2.4, atkSpeedAura: 0.1, goldPer12s: 24, killGoldBonus: 0.18, silverDropChance: 0.04 }, { lv: 5, range: 2.6, atkSpeedAura: 0.1, goldPer12s: 36, killGoldBonus: 0.24, silverDropChance: 0.06 }, { lv: 6, range: 2.8, atkSpeedAura: 0.1, goldPer12s: 52, killGoldBonus: 0.32, silverDropChance: 0.08 }] } } }, { id: "chagatai_rider", name: "\u82CD\u539F\u8F7B\u9A91", faction: "chagatai", c1: 120, tags: ["cavalry_archer", "mobile"], attackType: "direct_single", damageType: "physical", mobile: true, baseLevels: [{ lv: 1, dmg: 25, interval: 1.05, range: 3.5, crit: 0.16, critMult: 1.7, flatPen: 0, pctPen: 0, aoeTargets: 1, shieldMult: 1 }, { lv: 2, dmg: 35, interval: 0.95, range: 3.7, crit: 0.2, critMult: 1.75, flatPen: 0, pctPen: 0, aoeTargets: 1, shieldMult: 1 }, { lv: 3, dmg: 48, interval: 0.86, range: 3.9, crit: 0.24, critMult: 1.8, flatPen: 5, pctPen: 0, aoeTargets: 1, shieldMult: 1 }], branches: { A: { id: "chagatai_composite_cav", name: "\u590D\u5408\u5F13\u9A91", attackType: "direct_single", damageType: "physical", mobile: true, tags: ["cavalry_archer", "mobile", "anti_fast"], levels: [{ lv: 4, dmg: 82, interval: 0.8, range: 4.1, crit: 0.3, critMult: 1.95, flatPen: 10, pctPen: 0, aoeTargets: 1, shieldMult: 1, hunterMaxBonus: 0.48 }, { lv: 5, dmg: 114, interval: 0.74, range: 4.3, crit: 0.35, critMult: 2.05, flatPen: 15, pctPen: 0, aoeTargets: 1, shieldMult: 1, hunterMaxBonus: 0.48 }, { lv: 6, dmg: 156, interval: 0.69, range: 4.5, crit: 0.4, critMult: 2.15, flatPen: 20, pctPen: 0, aoeTargets: 1, shieldMult: 1, hunterMaxBonus: 0.48 }] }, B: { id: "chagatai_javelin", name: "\u6C99\u6D77\u9556\u9A91", attackType: "direct_single", damageType: "physical", mobile: true, tags: ["cavalry_archer", "mobile", "control"], levels: [{ lv: 4, dmg: 62, interval: 0.88, range: 3.5, crit: 0.16, critMult: 1.65, flatPen: 15, pctPen: 0, aoeTargets: 1, slow: 0.22, bleedDps: 18, shieldMult: 1 }, { lv: 5, dmg: 86, interval: 0.82, range: 3.7, crit: 0.18, critMult: 1.65, flatPen: 22, pctPen: 0, aoeTargets: 1, slow: 0.28, bleedDps: 26, shieldMult: 1 }, { lv: 6, dmg: 118, interval: 0.76, range: 3.9, crit: 0.2, critMult: 1.65, flatPen: 30, pctPen: 0, aoeTargets: 1, slow: 0.34, bleedDps: 38, shieldMult: 1 }] } } }, { id: "chagatai_antibeast", name: "\u5357\u5883\u7279\u653B\u8425", faction: "chagatai", c1: 190, tags: ["ranged", "anti_giant"], attackType: "percent_execute", damageType: "alchemy", mobile: false, baseLevels: [{ lv: 1, dmg: 34, interval: 1.65, range: 4, crit: 0.05, critMult: 1.6, pctHp: 0.012, bossPctCap: 45, aoeTargets: 1, shieldMult: 1 }, { lv: 2, dmg: 48, interval: 1.55, range: 4.2, crit: 0.06, critMult: 1.6, pctHp: 0.015, bossPctCap: 70, aoeTargets: 1, shieldMult: 1 }, { lv: 3, dmg: 66, interval: 1.45, range: 4.4, crit: 0.07, critMult: 1.6, pctHp: 0.018, bossPctCap: 105, aoeTargets: 1, shieldMult: 1 }], branches: { A: { id: "chagatai_fireox", name: "\u706B\u725B\u706B\u7BAD\u9635", attackType: "percent_execute", damageType: "alchemy", mobile: false, tags: ["ranged", "anti_giant", "gunpowder"], levels: [{ lv: 4, dmg: 110, interval: 1.55, range: 4.4, crit: 0.1, critMult: 1.6, pctHp: 0.026, bossPctCap: 190, giantBonus: 0.4, aoeTargets: 1.4, shieldMult: 1.1 }, { lv: 5, dmg: 155, interval: 1.45, range: 4.6, crit: 0.12, critMult: 1.6, pctHp: 0.032, bossPctCap: 280, giantBonus: 0.4, aoeTargets: 1.5, shieldMult: 1.15 }, { lv: 6, dmg: 215, interval: 1.35, range: 4.8, crit: 0.14, critMult: 1.6, pctHp: 0.038, bossPctCap: 410, giantBonus: 0.4, aoeTargets: 1.6, shieldMult: 1.2 }] }, B: { id: "chagatai_mahout", name: "\u9A6F\u8C61\u5E08\xB7\u53CD\u5236", attackType: "summon_block", damageType: "physical", mobile: false, tags: ["summon", "control", "anti_giant"], levels: [{ lv: 4, dmg: 42, interval: 1.3, range: 3, crit: 0.05, critMult: 1.6, summonCount: 1, summonHp: 520, summonArmor: 70, blockCount: 3, respawnSec: 14, aoeTargets: 1, shieldMult: 1 }, { lv: 5, dmg: 58, interval: 1.3, range: 3, crit: 0.05, critMult: 1.6, summonCount: 1, summonHp: 760, summonArmor: 95, blockCount: 3, respawnSec: 12, aoeTargets: 1, shieldMult: 1 }, { lv: 6, dmg: 80, interval: 1.3, range: 3, crit: 0.05, critMult: 1.6, summonCount: 1, summonHp: 1080, summonArmor: 120, blockCount: 4, respawnSec: 10, aoeTargets: 1, shieldMult: 1 }] } } }, { id: "ilkhan_alchemy", name: "\u70BC\u91D1\u5DE5\u574A", faction: "ilkhan", c1: 165, tags: ["alchemy", "dot"], attackType: "ground_dot", damageType: "alchemy", mobile: false, baseLevels: [{ lv: 1, dmg: 12, interval: 2, range: 3.4, dotDps: 22, dotDur: 3.5, trueRatio: 0.4, aoeRadius: 1.05, aoeTargets: 2.2 }, { lv: 2, dmg: 18, interval: 1.9, range: 3.6, dotDps: 34, dotDur: 4, trueRatio: 0.4, aoeRadius: 1.15, aoeTargets: 2.4 }, { lv: 3, dmg: 25, interval: 1.8, range: 3.8, dotDps: 50, dotDur: 4.5, trueRatio: 0.4, aoeRadius: 1.25, aoeTargets: 2.6 }], branches: { A: { id: "ilkhan_naphtha", name: "\u731B\u706B\u6CB9\u67DC", attackType: "ground_dot", damageType: "true", mobile: false, tags: ["alchemy", "dot", "true_dmg"], levels: [{ lv: 4, dmg: 30, interval: 1.85, range: 3.6, dotDps: 72, dotDur: 5, trueRatio: 1, aoeRadius: 1.35, aoeTargets: 2.6, maxStacks: 2 }, { lv: 5, dmg: 42, interval: 1.85, range: 3.8, dotDps: 102, dotDur: 5, trueRatio: 1, aoeRadius: 1.45, aoeTargets: 2.8, maxStacks: 2 }, { lv: 6, dmg: 58, interval: 1.85, range: 4, dotDps: 142, dotDur: 5, trueRatio: 1, aoeRadius: 1.55, aoeTargets: 3, maxStacks: 3 }] }, B: { id: "ilkhan_poison_mist", name: "\u661F\u7130\u6BD2\u96FE\u5F39", attackType: "ground_dot", damageType: "alchemy", mobile: false, tags: ["alchemy", "dot", "control"], levels: [{ lv: 4, dmg: 0, interval: 2, range: 3.9, dotDps: 46, dotDur: 5.5, aoeRadius: 1.65, aoeTargets: 3.4, slow: 0.3, alchemyVuln: 0.2, blind: true }, { lv: 5, dmg: 0, interval: 2, range: 4.1, dotDps: 68, dotDur: 5.5, aoeRadius: 1.8, aoeTargets: 3.7, slow: 0.36, alchemyVuln: 0.26, blind: true }, { lv: 6, dmg: 0, interval: 2, range: 4.3, dotDps: 98, dotDur: 5.5, aoeRadius: 1.95, aoeTargets: 4, slow: 0.42, alchemyVuln: 0.32, blind: true }] } } }, { id: "ilkhan_abbasid", name: "\u661F\u5854\u70AE\u53F0", faction: "ilkhan", c1: 160, tags: ["alchemy", "shield_breaker"], attackType: "chain_arc", damageType: "alchemy", mobile: false, baseLevels: [{ lv: 1, dmg: 28, interval: 1.35, range: 3.8, crit: 0.08, critMult: 1.6, chainTargets: 2, aoeTargets: 1.88, shieldMult: 1.3 }, { lv: 2, dmg: 40, interval: 1.28, range: 4, crit: 0.1, critMult: 1.6, chainTargets: 2, aoeTargets: 1.88, shieldMult: 1.4 }, { lv: 3, dmg: 56, interval: 1.2, range: 4.2, crit: 0.12, critMult: 1.6, chainTargets: 3, aoeTargets: 2.65, shieldMult: 1.5 }], branches: { A: { id: "ilkhan_observatory", name: "\u661F\u8C61\u5854\xB7\u5965\u672F", attackType: "chain_arc", damageType: "alchemy", mobile: false, tags: ["alchemy", "support", "chain"], levels: [{ lv: 4, dmg: 82, interval: 1.15, range: 4.4, crit: 0.15, critMult: 1.7, alchemyPierce: 0.3, chainTargets: 3, aoeTargets: 2.65, critAuraPerTower: 0.03, shieldMult: 1.4 }, { lv: 5, dmg: 118, interval: 1.08, range: 4.7, crit: 0.18, critMult: 1.7, alchemyPierce: 0.3, chainTargets: 4, aoeTargets: 3.34, critAuraPerTower: 0.04, shieldMult: 1.5 }, { lv: 6, dmg: 166, interval: 1, range: 5, crit: 0.22, critMult: 1.7, alchemyPierce: 0.3, chainTargets: 5, aoeTargets: 3.94, critAuraPerTower: 0.05, shieldMult: 1.6 }] }, B: { id: "ilkhan_battering_ram", name: "\u653B\u57CE\u69CC\u8425\u5730", attackType: "summon_block", damageType: "physical", mobile: false, tags: ["summon", "siege", "shield_breaker"], levels: [{ lv: 4, dmg: 55, interval: 1.7, range: 2.8, crit: 0.05, critMult: 1.6, shieldDmgFlat: 165, shieldMult: 3, summonHp: 480, respawnSec: 11, aoeTargets: 1 }, { lv: 5, dmg: 80, interval: 1.7, range: 2.8, crit: 0.05, critMult: 1.6, shieldDmgFlat: 245, shieldMult: 3.06, summonHp: 700, respawnSec: 11, aoeTargets: 1 }, { lv: 6, dmg: 115, interval: 1.7, range: 2.8, crit: 0.05, critMult: 1.6, shieldDmgFlat: 355, shieldMult: 3.09, summonHp: 980, respawnSec: 11, aoeTargets: 1 }] } } }, { id: "goldenhorde_barracks", name: "\u91CD\u88C5\u67AA\u9A91\u8425", faction: "goldenhorde", c1: 135, tags: ["summon", "blocker"], attackType: "summon_block", damageType: "physical", mobile: false, baseLevels: [{ lv: 1, dmg: 10, interval: 1, range: 2.6, crit: 0.05, critMult: 1.6, summonCount: 2, summonHp: 150, summonArmor: 20, respawnSec: 10, aoeTargets: 2 }, { lv: 2, dmg: 15, interval: 1, range: 2.6, crit: 0.05, critMult: 1.6, summonCount: 2, summonHp: 225, summonArmor: 32, respawnSec: 9, aoeTargets: 2 }, { lv: 3, dmg: 22, interval: 1, range: 2.6, crit: 0.05, critMult: 1.6, summonCount: 2, summonHp: 320, summonArmor: 45, respawnSec: 8.5, aoeTargets: 2 }], branches: { A: { id: "gh_heavy_lancer", name: "\u602F\u859B\u91CD\u9A91", attackType: "summon_block", damageType: "physical", mobile: false, tags: ["summon", "blocker"], levels: [{ lv: 4, dmg: 38, interval: 1.15, range: 2.8, crit: 0.08, critMult: 1.6, summonCount: 2, summonHp: 420, summonArmor: 75, reflect: 0.28, respawnSec: 12, aoeTargets: 2 }, { lv: 5, dmg: 54, interval: 1.15, range: 2.8, crit: 0.08, critMult: 1.6, summonCount: 2, summonHp: 610, summonArmor: 100, reflect: 0.35, respawnSec: 11, aoeTargets: 2 }, { lv: 6, dmg: 74, interval: 1.15, range: 2.8, crit: 0.08, critMult: 1.6, summonCount: 3, summonHp: 820, summonArmor: 125, reflect: 0.42, respawnSec: 10, aoeTargets: 3 }] }, B: { id: "gh_rus_infantry", name: "\u957F\u6CB3\u96C7\u4F63\u6B65\u5175", attackType: "summon_block", damageType: "physical", mobile: false, tags: ["summon", "blocker", "swarm_block"], levels: [{ lv: 4, dmg: 16, interval: 1, range: 2.8, crit: 0.05, critMult: 1.6, summonCount: 4, summonHp: 210, summonArmor: 35, respawnSec: 5.5, aoeTargets: 3.2 }, { lv: 5, dmg: 22, interval: 1, range: 2.8, crit: 0.05, critMult: 1.6, summonCount: 5, summonHp: 275, summonArmor: 45, respawnSec: 4.8, aoeTargets: 3.8 }, { lv: 6, dmg: 30, interval: 1, range: 2.8, crit: 0.05, critMult: 1.6, summonCount: 6, summonHp: 360, summonArmor: 55, respawnSec: 4.2, aoeTargets: 4.4 }] } } }, { id: "goldenhorde_court", name: "\u971C\u72FC\u738B\u5EAD", faction: "goldenhorde", c1: 155, tags: ["support", "econ"], attackType: "aura_econ", damageType: "alchemy", mobile: false, baseLevels: [{ lv: 1, dmg: 16, interval: 4.5, range: 2.6, killGoldBonus: 0.1, aoeTargets: 1 }, { lv: 2, dmg: 24, interval: 4.5, range: 2.6, killGoldBonus: 0.14, aoeTargets: 1 }, { lv: 3, dmg: 35, interval: 4.5, range: 2.6, killGoldBonus: 0.18, aoeTargets: 1 }], branches: { A: { id: "gh_darughachi", name: "\u738B\u5EAD\u7A0E\u5B98", attackType: "aura_econ", damageType: "none", tags: ["support", "econ"], levels: [{ lv: 4, range: 2.8, killGoldBonus: 0.28, taxTributeSec: 10 }, { lv: 5, range: 3.1, killGoldBonus: 0.36, taxTributeSec: 15 }, { lv: 6, range: 3.5, killGoldBonus: 0.45, taxTributeSec: 22 }] }, B: { id: "gh_shaman_altar", name: "\u5DEB\u795D\u796D\u575B\xB7\u8BC5\u5492", attackType: "chain_arc", damageType: "alchemy", mobile: false, tags: ["alchemy", "control", "chain"], levels: [{ lv: 4, dmg: 95, interval: 3, range: 3.6, crit: 0.1, critMult: 1.6, chainTargets: 3, aoeTargets: 2.65, fearSec: 1.6 }, { lv: 5, dmg: 138, interval: 2.7, range: 3.9, crit: 0.12, critMult: 1.6, chainTargets: 4, aoeTargets: 3.34, fearSec: 1.9 }, { lv: 6, dmg: 195, interval: 2.4, range: 4.2, crit: 0.14, critMult: 1.6, chainTargets: 5, aoeTargets: 3.94, fearSec: 2.2 }] } } }], specialStructures: [{ id: "beacon_tower", name: "\u70FD\u706B\u53F0", costLv1: 90, upgradeCostLv2: 110, range: [3.2, 4.2], critAura: [0.06, 0.1], revealsStealth: true, countersSandstorm: true, occupiesCommandCap: false }, { id: "rum_vassal_camp", name: "\u53CC\u9E70\u540C\u76DF\u8425", costLv1: 140, upgradeCosts: [120, 180], westAsiaDiscount: 0.25, westAsiaDmgBonus: 0.2, unlockNode: 11, levels: [{ lv: 1, summonCount: 2, summonHp: 240, summonArmor: 35, meleeDmg: 18, meleeInterval: 1.1, volleyCount: 2, volleyDmg: 32, volleyInterval: 4, respawnSec: 10 }, { lv: 2, summonCount: 3, summonHp: 350, summonArmor: 50, meleeDmg: 26, meleeInterval: 1.05, volleyCount: 3, volleyDmg: 44, volleyInterval: 3.6, respawnSec: 9 }, { lv: 3, summonCount: 3, summonHp: 500, summonArmor: 68, meleeDmg: 38, meleeInterval: 1, volleyCount: 3, volleyDmg: 62, volleyInterval: 3.2, burnDps: 14, respawnSec: 8 }] }], heroes: [{ id: "hero_genghis", name: "\u82CD\u72FC\u53EF\u6C57\xB7\u94C1\u6728", rarity: "SSR", role: "\u7EDF\u5E05", cd: 42, ultDmg: 420, ultType: "physical", globalAtkAura: 0.22, globalRangeAura: 0.08, idleMult: 0.25, star5Destiny: { name: "\u4E5D\u65BF\u540C\u8F89", effect: "\u5168\u56FE\u5854\u5171\u4EAB\u66B4\u51FB\u8BA1\u6570\uFF0C\u6BCF\u7B2C4\u6B21\u66B4\u51FB\u53EC\u5524\u4E5D\u65BF\u72FC\u9A91\u5E7B\u5F71\u51B2\u523A4\u683C(300\u7269\u7406+\u51FB\u90000.6\u683C)\uFF1B\u5927\u62DB\u547D\u4E2D\u88AB\u51FB\u9000\u76EE\u6807CD\u989D\u5916-6s" } }, { id: "hero_subutai", name: "\u75BE\u98CE\u7EDF\u5E05\xB7\u901F\u767D", rarity: "SSR", role: "\u5947\u88AD", cd: 38, ultDmg: 742, ultType: "physical", localAtkSpeedAura: 0.4, armorShred: 1, idleAutoPush: 0.25, star5Destiny: { name: "\u795E\u7B56\u65E0\u95F4", effect: "\u3010\u5343\u91CC\u5954\u88AD\u3011\u8FFD\u52A0\u7B2C\u4E8C\u843D\u70B9\u56DE\u9A6C\u65A9(\u534A\u5F842.2\u683C,220\u7269\u7406,\u91CD\u7F6E\u7834\u7532\u81F35s)\uFF1B\u65CB\u98CE\u65A9\u671F\u95F4\u81EA\u8EAB\u89C6\u4E3A[\u53EF\u79FB\u52A8]\u5854\u5E76\u514D\u75AB\u53F0\u98CE\u5439\u98DE" } }, { id: "hero_hulagu", name: "\u711A\u708E\u9886\u4E3B\xB7\u65ED\u70C8", rarity: "SSR", role: "\u653B\u57CE", cd: 46, ultDmg: 1770, ultType: "hybrid_true", siegeBonus: 0.3, shieldBonus: 0.6, idleEnhStone: 0.3, star5Destiny: { name: "\u7126\u571F\u738B\u5EA7", effect: "\u7126\u571F\u6301\u7EED9s\u219213s\uFF0C\u7126\u571F\u4E0A\u654C\u4EBA\u6B7B\u4EA1\u6B89\u7206(140\u771F\u4F24,\u534A\u5F841.0\u683C,\u53EF\u8FDE\u9501)\uFF1B\u7126\u571F\u8986\u76D6\u57CE\u5899\u63098.0\xD7\u788E\u76FE\u6301\u7EED\u7194\u6BC1" } }, { id: "hero_kublai", name: "\u9F99\u7EB9\u5927\u5E1D\xB7\u5FFD\u5FC5", rarity: "SSR", role: "\u5143\u671D\u706B\u5668", cd: 44, ultDmg: 520, ultType: "physical", armorPierce: 0.3, startGoldBonus: 120, idleSilverSilk: 0.25, star5Destiny: { name: "\u5929\u5DE5\u5F00\u7269", effect: "\u9F50\u5C04\u540E\u53EF\u6807\u8BB0\u53EC\u5524\u56DE\u56DE\u70AE\u652F\u63F4(3\xD73\u683C,380\u6DF7\u5408+4.0\xD7\u788E\u76FE)\uFF1B\u5168\u56FE\u706B\u836F/\u5DE5\u7A0B\u5854\u5F39\u7247\u8FDE\u53D1\u75311\u6B21\u63D0\u5347\u81F32\u6B21(\u7B2C\u4E8C\u53D135%)" } }, { id: "hero_batu", name: "\u971C\u5E10\u541B\u4E3B\xB7\u62D4\u90FD", rarity: "SR", role: "\u5B88\u5907", cd: 36, ultDmg: 220, ultType: "alchemy", summonHpBonus: 0.4, iceWallSec: 5.5, idleFloor: 0.85, star5Destiny: { name: "\u94C1\u5E55\u6C38\u7EED", effect: "\u51B0\u5899\u788E\u88C2\u540E\u584C\u7F29\u4E3A4s\u5BD2\u51B0\u8FDF\u6EDE\u5E26(\u79FB\u901F-55%/\u653B\u901F-25%)\uFF1B\u53EC\u5524\u5355\u4F4D\u590D\u6D3B\u51CF\u76CA\u989D\u5916\u63D0\u5347\u81F3-40%" } }, { id: "hero_chagatai", name: "\u98D3\u6C99\u6CD5\u738B\xB7\u5BDF\u54C8", rarity: "SR", role: "\u6CD5\u5EA6", cd: 34, ultDmg: 0, ultType: "control", localCritAura: 0.14, vulnBonus: 0.45, firstClearBonus: 0.15, star5Destiny: { name: "\u672D\u6492\u70D9\u5370", effect: "\u88AB\u66B4\u51FB\u654C\u4EBA\u53E0\u3010\u5F8B\u4EE4\u70D9\u5370\u30116s\uFF0C\u6B7B\u4EA1\u7206\u70B8(180\u771F\u4F24,\u534A\u5F840.9\u683C)\u5E76\u4F20\u67D3\u76F8\u90BB1\u4EBA\uFF1BBoss\u5B9A\u8EAB2.4s\u21923.0s" } }, { id: "hero_tolui", name: "\u865A\u5F71\u8C0B\u4E3B\xB7\u62D6\u96F7", rarity: "SR", role: "\u5947\u88AD", cd: 36, ultDmg: 310, ultType: "physical", tauntSec: 4.5, eliteLootBonus: 0.22, star5Destiny: { name: "\u65A1\u8033\u6735\u4E0D\u7834", effect: "\u865A\u5F71\u88AB\u51FB\u7834\u65F6\u89E6\u53D1\u534A\u5F843.0\u683C\u4E8C\u6B21\u5632\u8BBD2.0s\u5E76\u5237\u65B0\u81EA\u7206(310\u7269\u7406)\uFF1B\u653B\u901F\u53E0\u5C42\u4E0A\u965016\u219224\u5C42(+60%)" } }, { id: "hero_guokan", name: "\u8F70\u96F7\u5C06\u519B\xB7\u90ED\u4F83", rarity: "SR", role: "\u653B\u57CE", cd: 30, ultDmg: 460, ultType: "true", localSiegeSpd: 0.28, idleEnhStone: 0.18, star5Destiny: { name: "\u96F7\u516C\u4E5D\u5B50", effect: "\u9707\u5929\u96F7\u5206\u88C23\u9897\u5EF6\u65F6\u5B50\u96F7(\u5404160\u65E0\u89C6\u62A4\u7532,1.2s\u540E\u5F15\u7206,1.5\xD7\u788E\u76FE)\uFF1B\u5B50\u96F7\u5BF9\u57CE\u5899\u76EE\u6807\u4F24\u5BB3+50%" } }, { id: "hero_jebe", name: "\u7A7F\u6768\u795E\u5C04\xB7\u54F2\u522B", rarity: "SR", role: "\u72D9\u51FB", cd: 28, ultDmg: 540, ultType: "physical", rangeBonus: 1.2, executeThreshold: 0.15, idleSkip: 0.15, star5Destiny: { name: "\u9E70\u773C\u65E0\u754C", effect: "\u8D2F\u7A7F\u5DE8\u7BAD\u5BF9\u7CBE\u82F1/Boss\u751F\u6548(50%\u8D2F\u7A7F\u4F24\u5BB3)\uFF1B\u7A7F\u6768\u7BAD\u65A9\u6740\u9608\u503C15%\u219222%\uFF0C\u8D2F\u7A7F\u51FB\u6740\u56DE\u590D25%\u5927\u62DBCD" } }, { id: "hero_jelme", name: "\u72FC\u7259\u5148\u950B\xB7\u8005\u52D2", rarity: "R", role: "\u5F00\u8352", cd: 26, ultDmg: 180, ultType: "physical", localAtkSpeedAura: 0.22, idleGold: 0.08, star5Destiny: { name: "\u7FA4\u72FC\u73AF\u4F3A", effect: "\u3010\u72FC\u77E2\u9F50\u53D1\u3011\u76EE\u68076\u21929\u540D\uFF0C\u6BCF\u7BAD\u751F\u621070%\u4F24\u5BB3\u8FFD\u72FC\u7BAD\u56DE\u5C04\u7B2C\u4E8C\u76EE\u6807\uFF1B\u6240\u5728\u5F13\u624B/\u8F7B\u9A91\u5854\u653B\u901F+22%\u2192+30%" } }, { id: "hero_muqali", name: "\u938F\u91D1\u592A\u5E08\xB7\u6728\u534E", rarity: "R", role: "\u9635\u5730", cd: 30, ultDmg: 0, ultType: "support", localAtkAura: 0.15, idleCattle: 0.12, star5Destiny: { name: "\u592A\u5E08\u9547\u56FD", effect: "\u9635\u4EE4\u62A4\u76FE25%\u219240% HP\u4E14\u514D\u75AB\u51FB\u9000/\u7729\u6655\uFF1B\u6BCF\u6CE2\u9996\u6B21\u9635\u4EA1\u53EC\u5524\u5355\u4F4D\u4EE550%\u8840\u91CF\u539F\u5730\u590D\u6D3B(\u6BCF\u6CE2\u96501\u6B21)" } }, { id: "hero_uriyangkhadai", name: "\u85E4\u6797\u5947\u5C06\xB7\u5140\u826F", rarity: "R", role: "\u96E8\u6797\u5BF9\u7B56", cd: 32, ultDmg: 240, ultType: "alchemy", terrainPenaltyResist: 0.6, revealsStealth: true, star5Destiny: { name: "\u711A\u7634\u5F00\u8DEF", effect: "\u70DF\u969C\u663E\u5F626s\u219210s\uFF0C\u6563\u53BB\u75593s\u71C3\u6CB9\u706B\u8DEF(80/s\u771F\u4F24)\uFF1B\u5730\u5F62/\u6CE5\u6CBC\u51CF\u76CA\u514D\u75AB60%\u219285%" } }, { id: "hero_rum_sultan", name: "\u53CC\u9E70\u76DF\u4E3B\xB7\u51EF\u970D", rarity: "R", role: "\u9644\u5EB8", cd: 35, ultDmg: 150, ultType: "alchemy", westAsiaDmgBonus: 0.25, westAsiaGold: 0.12, star5Destiny: { name: "\u82CF\u4E39\u8A93\u7EA6", effect: "\u63F4\u519B4\u21926\u540D\uFF1B\u81EA\u52A8\u534F\u9632\u9A91\u51752\u21923\u540D\u3001\u6301\u7EED12s\u219220s\uFF0C\u9635\u4EA130%\u6982\u7387\u7559\u519B\u65D7(+10%\u653B\u901F,8s)" } }], synergies: [{ id: "syn_steppe_storm", name: "\u82CD\u539F\u98CE\u66B4", req: "cavalry_archer >= 3", effect: "double_shot_22pct_and_fast_crit_dmg_25pct" }, { id: "syn_imperial_ordnance", name: "\u5929\u7A79\u70AE\u706B", req: "siege >= 2 and alchemy >= 1", effect: "radius_25pct_burn_stacks_plus2_shield_25pct" }, { id: "syn_kipchak_curtain", name: "\u971C\u72FC\u94C1\u5E55", req: "summon >= 2 and court >= 1", effect: "summon_res_15_reflect_12pct_death_shield" }, { id: "syn_silk_road", name: "\u4E1D\u8DEF\u53CC\u8F68", req: "support_econ >= 2 and factions >= 2", effect: "tribute_15pct_hero_cd_minus12pct" }, { id: "syn_desert_beacon", name: "\u5927\u6F20\u70FD\u70DF", req: "beacon >= 1 and (sharpshooter or trebuchet)", effect: "revealed_phys_vuln_12pct_crit_10pct" }, { id: "syn_siege_symphony", name: "\u7834\u57CE\u534F\u594F", req: "battering_or_trebuchet >= 1 and naphtha >= 1", effect: "shield_break_blast_30pct_true" }, { id: "syn_tengri_majesty", name: "\u957F\u751F\u5929\u4E4B\u5A01", req: "genghis + subutai + tolui", effect: "global_crit_15pct_ult_cd_minus18pct_stun_combo" }], enemies: [{ id: "enemy_steppe_scout", name: "\u82CD\u72FC\u6E38\u54E8", tags: ["fast_raider"], hpMult: 0.7, armor: 5, res: 0, speed: 1.35, gold: 8, leak: 1 }, { id: "enemy_xiliao_foot", name: "\u94F6\u6C99\u957F\u67AA\u624B", tags: ["light_swarm"], hpMult: 1, armor: 18, res: 5, speed: 0.95, gold: 10, leak: 1 }, { id: "enemy_xiliao_archer", name: "\u94F6\u6C99\u6295\u77F3\u624B", tags: ["ranged_slinger"], hpMult: 0.85, armor: 12, res: 10, speed: 0.9, gold: 12, leak: 1 }, { id: "enemy_khwarazm_raider", name: "\u94F6\u6C99\u8F7B\u9A91", tags: ["fast_raider"], hpMult: 1.25, armor: 20, res: 5, speed: 1.55, gold: 15, leak: 1 }, { id: "enemy_khwarazm_heavy", name: "\u94F6\u6C99\u91CD\u7532\u536B", tags: ["heavy_armor"], hpMult: 2.8, armor: 85, res: 15, speed: 0.88, gold: 28, leak: 2 }, { id: "enemy_desert_assassin", name: "\u6C99\u6D77\u523A\u5BA2", tags: ["stealth_ambush"], hpMult: 1.15, armor: 15, res: 10, speed: 1.4, gold: 20, leak: 1 }, { id: "enemy_delhi_skirmisher", name: "\u938F\u91D1\u6563\u5175", tags: ["light_swarm"], hpMult: 1.3, armor: 25, res: 10, speed: 1.05, gold: 14, leak: 1 }, { id: "enemy_delhi_elephant", name: "\u938F\u91D1\u6218\u8C61", tags: ["giant_beast"], hpMult: 9.5, armor: 75, res: 35, speed: 0.62, gold: 75, leak: 3 }, { id: "enemy_arab_levy", name: "\u6C99\u6D77\u5F81\u53EC\u5175", tags: ["light_swarm"], hpMult: 1.2, armor: 20, res: 15, speed: 1, gold: 13, leak: 1 }, { id: "enemy_rum_ghazi", name: "\u53CC\u9E70\u6597\u58EB", tags: ["fast_raider"], hpMult: 1.5, armor: 30, res: 15, speed: 1.45, gold: 18, leak: 1 }, { id: "enemy_abbasid_shield", name: "\u661F\u5854\u76FE\u536B", tags: ["shield_wall"], hpMult: 2.6, shieldMult: 1.2, armor: 65, res: 25, speed: 0.82, gold: 30, leak: 2 }, { id: "enemy_crusader_knight", name: "\u767D\u7FBD\u9A91\u58EB", tags: ["heavy_armor"], hpMult: 3.4, armor: 115, res: 20, speed: 0.85, gold: 36, leak: 2 }, { id: "enemy_wall_catapult", name: "\u57CE\u57A3\u6295\u77F3\u8F66", tags: ["shield_wall", "ranged_slinger"], hpMult: 4.2, shieldMult: 1, armor: 80, res: 30, speed: 0.48, gold: 44, leak: 2 }, { id: "enemy_syrian_cleric", name: "\u661F\u5854\u796D\u53F8", tags: ["purify_support"], hpMult: 2.2, armor: 30, res: 50, speed: 0.88, gold: 34, leak: 2 }, { id: "enemy_rus_axeman", name: "\u957F\u6CB3\u65A7\u5175", tags: ["light_swarm"], hpMult: 1.55, armor: 35, res: 15, speed: 0.95, gold: 15, leak: 1 }, { id: "enemy_rus_druzhina", name: "\u957F\u6CB3\u4EB2\u536B", tags: ["heavy_armor"], hpMult: 3.2, armor: 95, res: 25, speed: 0.8, gold: 32, leak: 2 }, { id: "enemy_polish_lancer", name: "\u9ED1\u9E70\u67AA\u9A91", tags: ["fast_raider", "heavy_armor"], hpMult: 2.9, armor: 70, res: 15, speed: 1.42, gold: 35, leak: 2 }, { id: "enemy_hungarian_xbow", name: "\u51B0\u6CB3\u5F29\u624B", tags: ["ranged_slinger"], hpMult: 1.8, armor: 45, res: 20, speed: 0.88, gold: 22, leak: 1 }, { id: "enemy_lithuanian_wolf", name: "\u7070\u6797\u72FC\u9A91", tags: ["stealth_ambush", "fast_raider"], hpMult: 2.1, armor: 35, res: 25, speed: 1.5, gold: 28, leak: 1 }, { id: "enemy_teutonic_warden", name: "\u9ED1\u5CA9\u9A91\u58EB", tags: ["heavy_armor", "shield_wall"], hpMult: 7.5, shieldMult: 0.6, armor: 135, res: 35, speed: 0.76, gold: 80, leak: 3 }, { id: "enemy_kamikaze_samurai", name: "\u4E1C\u6E9F\u6D6A\u5BA2", tags: ["heavy_armor"], hpMult: 3, armor: 65, res: 25, speed: 1.12, gold: 34, leak: 2 }, { id: "enemy_wakou_skiff", name: "\u6D77\u4E0A\u5FEB\u8239", tags: ["flying_naval", "fast_raider"], hpMult: 2.4, armor: 30, res: 15, speed: 1.38, gold: 30, leak: 2 }, { id: "enemy_viet_ambusher", name: "\u85E4\u6CFD\u4F0F\u51FB\u8005", tags: ["stealth_ambush"], hpMult: 2.3, armor: 35, res: 65, speed: 1.18, gold: 30, leak: 2 }, { id: "enemy_java_war_elephant", name: "\u96E8\u6797\u5DE8\u8C61", tags: ["giant_beast"], hpMult: 11, armor: 85, res: 60, speed: 0.68, gold: 95, leak: 3 }, { id: "enemy_mamluk_archer", name: "\u6C99\u6D77\u7981\u536B\u5F13\u624B", tags: ["fast_raider", "ranged_slinger"], hpMult: 3.1, armor: 55, res: 35, speed: 1.42, gold: 38, leak: 2 }, { id: "enemy_mamluk_lancer", name: "\u6C99\u6D77\u7981\u536B\u67AA\u9A91", tags: ["heavy_armor", "purify_support"], hpMult: 6.2, armor: 125, res: 45, speed: 1.22, gold: 78, leak: 3 }], bosses: [{ id: "boss_jalal", name: "\u94F6\u6C99\u72FC\u4E3B\xB7\u624E\u5170", node: 4, hpMult: 70, shieldMult: 0, armor: 60, res: 25, speed: 1.05, leak: 6 }, { id: "boss_bahadur", name: "\u938F\u91D1\u8C61\u738B\xB7\u96F7\u5CB3", node: 7, hpMult: 84, shieldMult: 0, armor: 95, res: 40, speed: 0.52, leak: 8 }, { id: "boss_baghdad", name: "\u5343\u5854\u4E4B\u57CE\xB7\u9EC4\u91D1\u7981\u536B", node: 10, hpMult: 72, shieldMult: 46, armor: 110, res: 45, speed: 0.45, leak: 8 }, { id: "boss_bela", name: "\u971C\u51A0\u541B\u4E3B\xB7\u8D1D\u6D1B", node: 16, hpMult: 92, shieldMult: 0, armor: 130, res: 40, speed: 0.72, leak: 9 }, { id: "boss_hojo", name: "\u6CA7\u6E9F\u98CE\u4E3B\xB7\u5317\u6761", node: 18, hpMult: 128, shieldMult: 0, armor: 85, res: 45, speed: 0.48, leak: 10 }, { id: "boss_viet_java", name: "\u85E4\u6C5F\u96FE\u4E3B & \u96E8\u6797\u8C61\u738B", node: 19, hpMult: 135, shieldMult: 0, armor: 90, res: 70, speed: 0.66, leak: 10 }, { id: "boss_baibars", name: "\u91D1\u6C99\u72EE\u738B\xB7\u62DC\u5DF4", node: 20, hpMult: 135, shieldMult: 0, armor: 120, res: 50, speed: 0.95, leak: 10 }], maps: [{ id: "map_steppe", name: "\u82CD\u72FC\u539F", routeLen: 35, slots: { T: 8, H: 2, M: 2, B: 0 }, env: "clear", starts: [[0, 2]], ends: [[15, 6]] }, { id: "map_central_asia", name: "\u9EC4\u91D1\u8C37\u6C99\u6D77", routeLen: 33, slots: { T: 7, H: 2, M: 2, B: 2 }, env: "sandstorm", starts: [[0, 2]], ends: [[15, 4]] }, { id: "map_west_asia", name: "\u5343\u5854\u4E4B\u57CE", routeLen: 18, secondaryRouteLen: 17, slots: { T: 8, H: 2, M: 1, B: 1 }, env: "siege_wall", starts: [[0, 1], [0, 6]], ends: [[15, 4]], vassalDiscountSlot: [11, 6] }, { id: "map_east_europe", name: "\u51B0\u6CB3\u539F\u91CE", routeLen: 24, iceRouteLen: 18, slots: { T: 8, H: 2, M: 2, B: 0 }, env: "ice_river", starts: [[0, 1]], ends: [[15, 4]] }, { id: "map_kamikaze", name: "\u98CE\u66B4\u6D77\u6E7E", routeLen: 21, waterRouteLen: 15, slots: { T: 8, H: 3, M: 2, B: 0 }, env: "typhoon", starts: [[0, 1], [0, 4]], ends: [[15, 1], [15, 6]] }, { id: "map_jungle", name: "\u85E4\u6C5F\u96E8\u6CFD", routeLen: 23, slots: { T: 8, H: 2, M: 0, B: 2 }, env: "jungle_mud", starts: [[0, 2]], ends: [[15, 4]] }, { id: "map_ain_jalut", name: "\u72EE\u738B\u4E4B\u8C37", routeLen: 32, effectiveBossRouteLen: 37.6, slots: { T: 8, H: 3, M: 2, B: 1 }, env: "feigned_retreat", starts: [[0, 1]], ends: [[15, 4]] }], nodes: [{ id: 1, act: 0, name: "\u82CD\u72FC\u539F\xB7\u6CB3\u6E90\u8425\u5730", map: "map_steppe", difficulty: 1, waves: 10, startGold: 260, metaPower: 1, boss: null, tributePerMin: 12 }, { id: 2, act: 0, name: "\u91D1\u5E10\u738B\u5EAD", map: "map_steppe", difficulty: 1.25, waves: 10, startGold: 310, metaPower: 1.15, boss: null, tributePerMin: 16 }, { id: 3, act: 1, name: "\u788E\u53F6\u4E03\u5DDD", map: "map_central_asia", difficulty: 1.6, waves: 12, startGold: 400, metaPower: 1.35, boss: null, tributePerMin: 22 }, { id: 4, act: 1, name: "\u9EC4\u91D1\u8C37\xB7\u6492\u5170", map: "map_central_asia", difficulty: 2.15, waves: 12, startGold: 500, metaPower: 1.6, boss: "boss_jalal", tributePerMin: 30 }, { id: 5, act: 1, name: "\u8D64\u6C99\u8352\u6F20", map: "map_central_asia", difficulty: 2.7, waves: 12, startGold: 570, metaPower: 1.9, boss: null, tributePerMin: 38 }, { id: 6, act: 1, name: "\u96EA\u810A\u5C71\u53E3", map: "map_central_asia", difficulty: 3.35, waves: 12, startGold: 660, metaPower: 2.25, boss: null, tributePerMin: 48 }, { id: 7, act: 1, name: "\u4E94\u6CB3\u8FB9\u5883", map: "map_central_asia", difficulty: 4.2, waves: 14, startGold: 760, metaPower: 2.65, boss: "boss_bahadur", tributePerMin: 62 }, { id: 8, act: 2, name: "\u661F\u7130\u9AD8\u539F", map: "map_west_asia", difficulty: 5.1, waves: 12, startGold: 870, metaPower: 3.1, boss: null, tributePerMin: 78 }, { id: 9, act: 2, name: "\u5B54\u96C0\u7EFF\u6D32", map: "map_west_asia", difficulty: 6.15, waves: 12, startGold: 980, metaPower: 3.55, boss: null, tributePerMin: 96 }, { id: 10, act: 2, name: "\u5343\u5854\u4E4B\u57CE\xB7\u56F4\u57CE", map: "map_west_asia", difficulty: 7.6, waves: 14, startGold: 1140, metaPower: 4.1, boss: "boss_baghdad", tributePerMin: 120 }, { id: 11, act: 2, name: "\u53CC\u9E70\u539F", map: "map_west_asia", difficulty: 8.8, waves: 12, startGold: 1240, metaPower: 4.6, boss: null, tributePerMin: 145 }, { id: 12, act: 2, name: "\u73AB\u7470\u7EFF\u6D32\xB7\u53CC\u57CE", map: "map_west_asia", difficulty: 10.2, waves: 14, startGold: 1350, metaPower: 5.15, boss: null, tributePerMin: 175 }, { id: 13, act: 3, name: "\u957F\u6CB3\u8349\u539F", map: "map_east_europe", difficulty: 12, waves: 12, startGold: 1480, metaPower: 5.8, boss: null, tributePerMin: 210 }, { id: 14, act: 3, name: "\u9ED1\u571F\u5E73\u539F", map: "map_east_europe", difficulty: 14.1, waves: 12, startGold: 1620, metaPower: 6.45, boss: null, tributePerMin: 250 }, { id: 15, act: 3, name: "\u9ED1\u9E70\u539F\u91CE", map: "map_east_europe", difficulty: 16.6, waves: 14, startGold: 1790, metaPower: 7.15, boss: null, tributePerMin: 295 }, { id: 16, act: 3, name: "\u51B0\u6CB3\u6E21\u53E3", map: "map_east_europe", difficulty: 20, waves: 15, startGold: 2e3, metaPower: 8, boss: "boss_bela", tributePerMin: 360 }, { id: 17, act: 3, name: "\u78A7\u6D77\u5F52\u5E06", map: "map_east_europe", difficulty: 23.5, waves: 15, startGold: 2230, metaPower: 8.9, boss: null, tributePerMin: 430 }, { id: 18, act: 4, name: "\u4E1C\u6E9F\u98CE\u66B4\u6E7E", map: "map_kamikaze", difficulty: 29, waves: 15, startGold: 2530, metaPower: 10.2, boss: "boss_hojo", tributePerMin: 520 }, { id: 19, act: 4, name: "\u85E4\u6C5F\u8FF7\u96FE\u6CFD", map: "map_jungle", difficulty: 34, waves: 15, startGold: 2820, metaPower: 11.6, boss: "boss_viet_java", tributePerMin: 630 }, { id: 20, act: 4, name: "\u72EE\u738B\u4E4B\u8C37\xB7\u51B3\u6218", map: "map_ain_jalut", difficulty: 42, waves: 18, startGold: 3330, metaPower: 13.5, boss: "boss_baibars", tributePerMin: 800 }], idleEconomy: { maxOfflineHours: 12, offlineEfficiencyBase: 0.75, resourceSplit: { cattle: 0.45, silk: 0.3, silver: 0.2, enhStone: 0.05 }, tributeFormula: "sum(unlockedNode.tributePerMin) * (1 + idleBonusSum) * elapsedMin * offlineEfficiency", waveGoldScale: "0.42 + 0.015 * (wave - 1)", waveHpScale: "1 + 0.145 * (wave - 1) + 0.018 * max(0, wave - 6)^2", goldPerNodeExponent: 0.16, waveBonusBase: 28, waveBonusStep: 8, endlessMode: { unlockCondition: "\u4EFB\u610F\u6218\u533A\u4E09\u661F\u901A\u5173", hpScalePerWave: "1.12^floor((wave - 1) / 5)", bossEveryNWaves: 5, rewardSealPer5Waves: 18, rewardSilverPerWave: 15 }, sweepRewards: { unlockStar: 3, tributeMinutesEquivalent: 30, dailyFreeSweeps: 3 } }, prestige: { name: "\u5206\u5C01\u6C57\u56FD", currency: "\u957F\u751F\u5929\u4E4B\u5370", minNodeRequired: 4, sealFormula: "floor(12 * (nodesCleared ** 1.35) * (1 + 0.025 * maxWaveRecord) * endGameMult)", endGameBonusByBoss: { boss_hojo: 0.2, boss_baibars: 0.35 }, talents: [{ id: "tal_start_gold", branch: "\u5F00\u8352\u6548\u7387", name: "\u82CD\u539F\u519B\u9700", maxLv: 10, baseCost: 15, costMult: 1.45, effectPerLv: "+45 \u521D\u59CB\u5C40\u5185\u91D1\u5E01" }, { id: "tal_command_cap", branch: "\u673A\u5236\u89E3\u9501", name: "\u5343\u6237\u6269\u5F20", maxLv: 4, baseCost: 60, costMult: 2.2, effectPerLv: "\u519B\u4EE4\u4E0A\u9650 +1" }, { id: "tal_auto_branch", branch: "\u5F00\u8352\u6548\u7387", name: "\u519B\u5236\u76F4\u5C5E", maxLv: 1, baseCost: 120, costMult: 1, effectPerLv: "Lv1-3 \u5347\u7EA7\u8D39\u7528 -12%" }, { id: "tal_offline_eff", branch: "\u79BB\u7EBF\u4FDD\u5E95", name: "\u91D1\u5E10\u9A7F\u7F51", maxLv: 8, baseCost: 25, costMult: 1.55, effectPerLv: "\u79BB\u7EBF\u6536\u76CA\u6548\u7387 +5% (\u5C01\u9876 115%) \u4E14\u4E0A\u9650 +1h" }, { id: "tal_hero_cd", branch: "\u673A\u5236\u89E3\u9501", name: "\u91D1\u724C\u8C03\u4EE4", maxLv: 5, baseCost: 45, costMult: 1.8, effectPerLv: "\u5168\u82F1\u96C4\u4E3B\u52A8\u5927\u62DB\u51B7\u5374 -5%" }, { id: "tal_terrain_resist", branch: "\u673A\u5236\u89E3\u9501", name: "\u56DB\u65B9\u6C34\u571F", maxLv: 5, baseCost: 55, costMult: 1.75, effectPerLv: "\u6C99\u66B4/\u6CE5\u6CBC/\u53F0\u98CE\u51CF\u76CA\u964D\u4F4E 10%" }, { id: "tal_base_power", branch: "\u6570\u503C\u4E0A\u9650", name: "\u957F\u751F\u5929\u795D\u4F51", maxLv: 15, baseCost: 30, costMult: 1.5, effectPerLv: "\u5168\u6C57\u56FD\u57FA\u7840\u653B\u51FB +8% (\u52A0\u7B97)" }, { id: "tal_seal_gain", branch: "\u6570\u503C\u4E0A\u9650", name: "\u5B97\u738B\u5206\u5C01\u6CD5", maxLv: 10, baseCost: 50, costMult: 1.65, effectPerLv: "\u5206\u5C01\u957F\u751F\u5929\u4E4B\u5370\u83B7\u53D6 +10%" }] }, metaProgression: { cattleTraining: { maxLv: 30, atkBonusPerLv: 0.05, baseCost: 60, costMult: 1.18, formula: "TowerAtkMult = 1 + 0.05 * lv" }, heroLeveling: { maxLv: 60, ultDmgMultPerLv: 0.045, cattleCostFormula: "round(40 * 1.095^(lv-1))", silverCostFormula: "round(12 * 1.085^(lv-1))", starShardCosts: [0, 30, 60, 120, 200] }, silkTechTree: [{ id: "tech_y1", faction: "yuan", name: "\u82CD\u72FC\u89D2\u5F13\u5DE5\u827A", maxLv: 5, baseSilk: 80, mult: 1.55, effect: "\u5F13\u624B/\u9A91\u5C04\u653B\u901F +4%/\u7EA7" }, { id: "tech_y2", faction: "yuan", name: "\u914D\u91CD\u673A\u68B0\u5B66", maxLv: 5, baseSilk: 120, mult: 1.6, effect: "\u6295\u77F3/\u706B\u836F\u4F24\u5BB3 +6%/\u7EA7" }, { id: "tech_y3", faction: "yuan", name: "\u9A7F\u9053\u5FEB\u9A6C", maxLv: 3, baseSilk: 180, mult: 1.8, effect: "\u5168\u56FE\u82F1\u96C4\u5927\u62DB CD -4%/\u7EA7" }, { id: "tech_c1", faction: "chagatai", name: "\u98D3\u6C99\u53CC\u978D", maxLv: 5, baseSilk: 110, mult: 1.55, effect: "\u53EF\u79FB\u52A8\u5854\u8FC1\u5F99\u51B7\u5374 -1s/\u7EA7" }, { id: "tech_c2", faction: "chagatai", name: "\u706B\u836F\u706B\u7BAD\u6539\u826F", maxLv: 5, baseSilk: 150, mult: 1.65, effect: "\u767E\u5206\u6BD4\u4F24\u5BB3\u4E0A\u9650 +8%/\u7EA7" }, { id: "tech_c3", faction: "chagatai", name: "\u6C99\u6D77\u70FD\u706B\u7F51", maxLv: 3, baseSilk: 160, mult: 1.75, effect: "\u70FD\u706B\u53F0\u534A\u5F84 +0.4 \u683C/\u7EA7" }, { id: "tech_i1", faction: "ilkhan", name: "\u661F\u7130\u70BC\u6CB9\u672F", maxLv: 5, baseSilk: 160, mult: 1.6, effect: "\u707C\u70E7/\u6CB9\u6D77 DoT +7%/\u7EA7" }, { id: "tech_i2", faction: "ilkhan", name: "\u661F\u5854\u661F\u76D8", maxLv: 5, baseSilk: 190, mult: 1.65, effect: "\u5168\u56FE\u66B4\u51FB\u7387 +2%/\u7EA7" }, { id: "tech_i3", faction: "ilkhan", name: "\u7834\u57CE\u94C1\u9524", maxLv: 3, baseSilk: 220, mult: 1.85, effect: "\u788E\u76FE\u500D\u7387 +10%/\u7EA7" }, { id: "tech_g1", faction: "goldenhorde", name: "\u5177\u88C5\u94C1\u9A6C\u94E0", maxLv: 5, baseSilk: 210, mult: 1.6, effect: "\u53EC\u5524\u7269\u6700\u5927 HP +8%/\u7EA7" }, { id: "tech_g2", faction: "goldenhorde", name: "\u971C\u72FC\u7763\u7A0E\u5F8B", maxLv: 5, baseSilk: 240, mult: 1.65, effect: "\u79BB\u7EBF\u8D21\u54C1\u603B\u91CF +6%/\u7EA7" }, { id: "tech_g3", faction: "goldenhorde", name: "\u5DEB\u795D\u94DC\u9F13", maxLv: 3, baseSilk: 260, mult: 1.85, effect: "\u6050\u60E7/\u7729\u6655\u975EBoss\u65F6\u957F +8%/\u7EA7" }], recruitment: { singleCostSilver: 120, tenPullCostSilver: 1080, rates: { SSR: 0.025, SR: 0.145, R: 0.43, shards: 0.4 }, softPityStart: 50, softPityStep: 0.025, hardPitySSR: 75, hardPitySR: 10, dupShards: { SSR: 30, SR: 20, R: 10 } }, relicRefinement: { slots: ["\u5175\u7B26(\u653B)", "\u9A6C\u956B(\u901F/\u66B4)", "\u5B9D\u73BA(\u6302\u673A/CD)"], maxLv: 20, baseStoneCost: 15, costMult: 1.32, statPerLv: { atk: 0.03, crit: 8e-3, ultCdReduce: 6e-3 } }, endlessSinks: { cattleWarForge: { name: "\u65E0\u5C3D\u519B\u68B0", unlock: "\u725B\u7F8A\u5F3A\u5316 Lv30 \u6EE1\u7EA7\u540E\u5F00\u653E", effectPerLv: "\u5168\u5854\u57FA\u7840\u653B\u51FB +2%\uFF08\u65E0\u4E0A\u9650\uFF0C\u53E0\u4E58\u4E8E Lv30 \u7684 +150% \u4E4B\u4E0A\uFF09", costFormula: "round(60 * 1.18 ^ lv)", note: "\u6307\u6570\u6210\u672C\uFF0CLv31 \u7EA6 4.7 \u4E07\u725B\u7F8A\uFF0CLv40 \u7EA6 24 \u4E07\u2014\u2014\u6C38\u4E45\u6D88\u8017\u53E3" }, silkAstronomy: { name: "\u65E0\u5C3D\u661F\u8C61\u63A8\u6F14", unlock: "\u56DB\u5927\u6C57\u56FD 12 \u9879\u79D1\u6280\u5168\u90E8\u6EE1\u7EA7\u540E\u5F00\u653E", effectPerLv: "\u5168\u5854\u5168\u4F24\u5BB3 +1.5%\uFF08\u65E0\u4E0A\u9650\uFF09", costFormula: "round(300 * 1.62 ^ lv)", note: "Lv1 \u9700 300 \u4E1D\u7EF8\u3001Lv10 \u7EA6 3.7 \u4E07\u4E1D\u7EF8\uFF0C\u5339\u914D N20 \u540E\u8D21\u54C1\u66F2\u7EBF" }, enhStoneDivine: { name: "\u795E\u94F8", unlock: "\u4FE1\u7269\u4E09\u69FD Lv20 \u6EE1\u7EA7\u540E\u5F00\u653E", effectPerLv: "\u5168\u5854\u653B\u51FB +0.6%\u3001\u66B4\u51FB\u7387 +0.15%\uFF08\u65E0\u4E0A\u9650\uFF09", costFormula: "round(15 * 1.32 ^ lv)" }, silverShardShop: { name: "\u6C57\u5EAD\u519B\u5E02", unlock: "\u901A\u5173\u300C\u9EC4\u91D1\u8C37\xB7\u6492\u5170\u300D\u540E\u5F00\u653E", offers: [{ item: "\u901A\u7528\u788E\u7247 \u2192 \u6307\u5B9A\u540D\u5C06\u788E\u7247", price: "3 : 1 \u5151\u6362" }, { item: "SSR \u540D\u5C06\u5916\u89C2\uFF08\u975E\u6570\u503C\uFF09", price: "2000 \u767D\u94F6/\u4E2A" }, { item: "\u8F6C\u751F\u5370\u8BB0\u5305\uFF08+50 \u5370\u8BB0\uFF09", price: "1500 \u767D\u94F6/\u5305\uFF0C\u6BCF\u5468\u9650\u8D2D 2" }] } } }, miniGame: { platforms: ["TapTap Play", "\u6296\u97F3\u5C0F\u7AD9", "\u5C0F\u7EA2\u4E66\u5C0F\u5DE5\u5177(\u540E\u7EED)"], packageBudget: { totalZipMB: 30, firstPackMB: 5, zonePackMB: 3, audioMB: 8, bootToClickSec: 3 }, performance: { targetFps: 60, minFps: 30, maxDrawCalls: 60, maxUnitsOnScreen: 120, defaultBattleSpeed: 2 }, session: { waveCheckpoint: true, maxWaveSec: 55, bossWaveMaxSec: 90, autoBattleUnlock: "\u4EFB\u610F\u6218\u533A\u4E09\u661F\u901A\u5173", bannerSec: { show: 15, interval: 60 } }, adSlots: [{ id: "double_offline", reward: "\u672C\u6B21\u79BB\u7EBF\u8D21\u54C1\xD72", dailyLimit: 2 }, { id: "free_ten_pull", reward: "\u5341\u8FDE\u4E00\u6B21(1080\u767D\u94F6\u7B49\u503C)", dailyLimit: 1 }, { id: "boss_revive", reward: "\u6E05\u7A7A\u6F0F\u602A+Boss\u56DE\u8DEF\u7EBF3\u683C\u5B9A\u8EAB3s", perStageLimit: 1 }, { id: "quick_tribute", rewardMinutes: 120, dailyLimit: 3 }, { id: "branch_reroll", reward: "Lv4\u8F6C\u804C\u514D\u8D39\u91CD\u9009", perRunLimit: 1, goldAlternative: 80 }], shop: { monthlyCardCNY: 6, permanentPassCNY: 12, growthFundCNY: 18, ssrDirectCNY: 30 }, prestige: { firstRingDiscount: 0.5, firstRingBudgetSeals: 200 }, daily: { tasksTotal: 6, tasksPick: 4, sweepFreeCount: 3, signIn: { d2: "500\u767D\u94F6", d4: "SR\u788E\u7247\u5305\xD720", d7: "\u5341\u8FDE\u5238\xD71" } }, endless: { fatiguePerWave: 0.02, fatigueCap: 0.3, fatigueStackWaves: 10, envStackEvery: 25, rewardShardsBoss: 2, shardDropChance: 0.15, appearanceShardsNeed: 30 }, events: { festival_signin: { type: "\u7B7E\u5230\u52A0\u6210", params: { bonusPercent: 50, durationDays: 7, rewardPool: "\u767D\u94F6/\u788E\u7247/\u5370\u8BB0" } }, limited_stage: { type: "\u9650\u5B9A\u5173\u5361", params: { reuseMechanics: true, rewardScale: 1.5, durationDays: 5 } }, prestige_week: { type: "\u53CC\u500D\u5370\u8BB0\u5468", params: { sealMult: 2, durationDays: 7 } }, contentReuseRatioTarget: 0.7 } } };

// ../data/waves_20_nodes.json
var waves_20_nodes_default = { version: "1.0.0", generatedBy: "tools/generate_waves.py", nodeCount: 20, totalWaveCount: 262, nodes: [{ nodeId: 1, name: "\u82CD\u72FC\u539F\xB7\u6CB3\u6E90\u8425\u5730", map: "map_steppe", difficulty: 1, startGold: 260, totalWaves: 10, goldBeforeFinalWave: 1476, totalStageGold: 1730, waves: [{ wave: 1, hpScale: 1, goldScale: 0.42, groups: [{ enemyId: "enemy_steppe_scout", count: 5, interval: 2.4 }], bossId: null, totalWaveHp: 350, killGold: 15, waveBonus: 36, cumGoldBeforeWave: 260, cumGoldAfterWave: 311 }, { wave: 2, hpScale: 1.145, goldScale: 0.435, groups: [{ enemyId: "enemy_xiliao_foot", count: 7, interval: 1.6 }, { enemyId: "enemy_steppe_scout", count: 2, interval: 1.6 }], bossId: null, totalWaveHp: 962, killGold: 34, waveBonus: 44, cumGoldBeforeWave: 311, cumGoldAfterWave: 389 }, { wave: 3, hpScale: 1.29, goldScale: 0.45, groups: [{ enemyId: "enemy_steppe_scout", count: 5, interval: 1.8 }, { enemyId: "enemy_xiliao_archer", count: 2, interval: 2.2 }], bossId: null, totalWaveHp: 671, killGold: 30, waveBonus: 52, cumGoldBeforeWave: 389, cumGoldAfterWave: 471 }, { wave: 4, hpScale: 1.435, goldScale: 0.465, groups: [{ enemyId: "enemy_steppe_scout", count: 8, interval: 1 }, { enemyId: "enemy_khwarazm_heavy", count: 1, interval: 1 }], bossId: null, totalWaveHp: 1205, killGold: 45, waveBonus: 60, cumGoldBeforeWave: 471, cumGoldAfterWave: 576 }, { wave: 5, hpScale: 1.58, goldScale: 0.48, groups: [{ enemyId: "enemy_desert_assassin", count: 5, interval: 1.4 }, { enemyId: "enemy_steppe_scout", count: 5, interval: 1.1 }], bossId: null, totalWaveHp: 1462, killGold: 70, waveBonus: 68, cumGoldBeforeWave: 576, cumGoldAfterWave: 714 }, { wave: 6, hpScale: 1.725, goldScale: 0.495, groups: [{ enemyId: "enemy_khwarazm_heavy", count: 2, interval: 2.4 }, { enemyId: "enemy_xiliao_archer", count: 5, interval: 1.4 }], bossId: null, totalWaveHp: 1699, killGold: 58, waveBonus: 76, cumGoldBeforeWave: 714, cumGoldAfterWave: 848 }, { wave: 7, hpScale: 1.888, goldScale: 0.51, groups: [{ enemyId: "enemy_xiliao_foot", count: 10, interval: 0.85 }, { enemyId: "enemy_khwarazm_heavy", count: 3, interval: 2.1 }, { enemyId: "enemy_desert_assassin", count: 5, interval: 1.3 }], bossId: null, totalWaveHp: 4560, killGold: 142, waveBonus: 84, cumGoldBeforeWave: 848, cumGoldAfterWave: 1074 }, { wave: 8, hpScale: 2.087, goldScale: 0.525, groups: [{ enemyId: "enemy_khwarazm_heavy", count: 4, interval: 1.8 }, { enemyId: "enemy_steppe_scout", count: 6, interval: 1.2 }, { enemyId: "enemy_khwarazm_heavy", count: 1, interval: 6 }], bossId: null, totalWaveHp: 3798, killGold: 99, waveBonus: 92, cumGoldBeforeWave: 1074, cumGoldAfterWave: 1265 }, { wave: 9, hpScale: 2.322, goldScale: 0.54, groups: [{ enemyId: "enemy_khwarazm_heavy", count: 4, interval: 1.8 }, { enemyId: "enemy_xiliao_archer", count: 6, interval: 1.2 }, { enemyId: "enemy_khwarazm_heavy", count: 1, interval: 6 }], bossId: null, totalWaveHp: 4435, killGold: 111, waveBonus: 100, cumGoldBeforeWave: 1265, cumGoldAfterWave: 1476 }, { wave: 10, hpScale: 2.593, goldScale: 0.555, groups: [{ enemyId: "enemy_khwarazm_heavy", count: 4, interval: 1.8 }, { enemyId: "enemy_desert_assassin", count: 6, interval: 1.2 }, { enemyId: "enemy_khwarazm_heavy", count: 1, interval: 6 }], bossId: null, totalWaveHp: 5419, killGold: 146, waveBonus: 108, cumGoldBeforeWave: 1476, cumGoldAfterWave: 1730 }] }, { nodeId: 2, name: "\u91D1\u5E10\u738B\u5EAD", map: "map_steppe", difficulty: 1.25, startGold: 310, totalWaves: 10, goldBeforeFinalWave: 1565, totalStageGold: 1826, waves: [{ wave: 1, hpScale: 1, goldScale: 0.435, groups: [{ enemyId: "enemy_steppe_scout", count: 5, interval: 2.4 }], bossId: null, totalWaveHp: 438, killGold: 15, waveBonus: 37, cumGoldBeforeWave: 310, cumGoldAfterWave: 362 }, { wave: 2, hpScale: 1.145, goldScale: 0.451, groups: [{ enemyId: "enemy_xiliao_foot", count: 7, interval: 1.6 }, { enemyId: "enemy_steppe_scout", count: 2, interval: 1.6 }], bossId: null, totalWaveHp: 1202, killGold: 43, waveBonus: 45, cumGoldBeforeWave: 362, cumGoldAfterWave: 450 }, { wave: 3, hpScale: 1.29, goldScale: 0.466, groups: [{ enemyId: "enemy_steppe_scout", count: 5, interval: 1.8 }, { enemyId: "enemy_xiliao_archer", count: 2, interval: 2.2 }], bossId: null, totalWaveHp: 838, killGold: 32, waveBonus: 53, cumGoldBeforeWave: 450, cumGoldAfterWave: 535 }, { wave: 4, hpScale: 1.435, goldScale: 0.482, groups: [{ enemyId: "enemy_steppe_scout", count: 8, interval: 1 }, { enemyId: "enemy_khwarazm_heavy", count: 1, interval: 1 }], bossId: null, totalWaveHp: 1507, killGold: 45, waveBonus: 61, cumGoldBeforeWave: 535, cumGoldAfterWave: 641 }, { wave: 5, hpScale: 1.58, goldScale: 0.497, groups: [{ enemyId: "enemy_desert_assassin", count: 5, interval: 1.4 }, { enemyId: "enemy_steppe_scout", count: 5, interval: 1.1 }], bossId: null, totalWaveHp: 1827, killGold: 70, waveBonus: 69, cumGoldBeforeWave: 641, cumGoldAfterWave: 780 }, { wave: 6, hpScale: 1.725, goldScale: 0.513, groups: [{ enemyId: "enemy_khwarazm_heavy", count: 2, interval: 2.4 }, { enemyId: "enemy_xiliao_archer", count: 5, interval: 1.4 }], bossId: null, totalWaveHp: 2124, killGold: 58, waveBonus: 77, cumGoldBeforeWave: 780, cumGoldAfterWave: 915 }, { wave: 7, hpScale: 1.888, goldScale: 0.529, groups: [{ enemyId: "enemy_xiliao_foot", count: 10, interval: 0.85 }, { enemyId: "enemy_khwarazm_heavy", count: 3, interval: 2.1 }, { enemyId: "enemy_desert_assassin", count: 5, interval: 1.3 }], bossId: null, totalWaveHp: 5699, killGold: 150, waveBonus: 85, cumGoldBeforeWave: 915, cumGoldAfterWave: 1150 }, { wave: 8, hpScale: 2.087, goldScale: 0.544, groups: [{ enemyId: "enemy_khwarazm_heavy", count: 4, interval: 1.8 }, { enemyId: "enemy_steppe_scout", count: 6, interval: 1.2 }, { enemyId: "enemy_khwarazm_heavy", count: 1, interval: 6 }], bossId: null, totalWaveHp: 4748, killGold: 99, waveBonus: 93, cumGoldBeforeWave: 1150, cumGoldAfterWave: 1342 }, { wave: 9, hpScale: 2.322, goldScale: 0.56, groups: [{ enemyId: "enemy_khwarazm_heavy", count: 4, interval: 1.8 }, { enemyId: "enemy_xiliao_archer", count: 6, interval: 1.2 }, { enemyId: "enemy_khwarazm_heavy", count: 1, interval: 6 }], bossId: null, totalWaveHp: 5544, killGold: 122, waveBonus: 101, cumGoldBeforeWave: 1342, cumGoldAfterWave: 1565 }, { wave: 10, hpScale: 2.593, goldScale: 0.575, groups: [{ enemyId: "enemy_khwarazm_heavy", count: 4, interval: 1.8 }, { enemyId: "enemy_desert_assassin", count: 6, interval: 1.2 }, { enemyId: "enemy_khwarazm_heavy", count: 1, interval: 6 }], bossId: null, totalWaveHp: 6774, killGold: 152, waveBonus: 109, cumGoldBeforeWave: 1565, cumGoldAfterWave: 1826 }] }, { nodeId: 3, name: "\u788E\u53F6\u4E03\u5DDD", map: "map_central_asia", difficulty: 1.6, startGold: 400, totalWaves: 12, goldBeforeFinalWave: 2573, totalStageGold: 2867, waves: [{ wave: 1, hpScale: 1, goldScale: 0.453, groups: [{ enemyId: "enemy_xiliao_foot", count: 5, interval: 2.4 }], bossId: null, totalWaveHp: 800, killGold: 25, waveBonus: 39, cumGoldBeforeWave: 400, cumGoldAfterWave: 464 }, { wave: 2, hpScale: 1.145, goldScale: 0.469, groups: [{ enemyId: "enemy_delhi_skirmisher", count: 7, interval: 1.6 }, { enemyId: "enemy_khwarazm_raider", count: 2, interval: 1.6 }], bossId: null, totalWaveHp: 2125, killGold: 63, waveBonus: 47, cumGoldBeforeWave: 464, cumGoldAfterWave: 574 }, { wave: 3, hpScale: 1.29, goldScale: 0.485, groups: [{ enemyId: "enemy_khwarazm_raider", count: 5, interval: 1.8 }, { enemyId: "enemy_xiliao_archer", count: 2, interval: 2.2 }], bossId: null, totalWaveHp: 1641, killGold: 47, waveBonus: 55, cumGoldBeforeWave: 574, cumGoldAfterWave: 676 }, { wave: 4, hpScale: 1.435, goldScale: 0.501, groups: [{ enemyId: "enemy_xiliao_foot", count: 8, interval: 1 }, { enemyId: "enemy_khwarazm_heavy", count: 1, interval: 1 }], bossId: null, totalWaveHp: 2480, killGold: 54, waveBonus: 63, cumGoldBeforeWave: 676, cumGoldAfterWave: 793 }, { wave: 5, hpScale: 1.58, goldScale: 0.517, groups: [{ enemyId: "enemy_desert_assassin", count: 5, interval: 1.4 }, { enemyId: "enemy_khwarazm_raider", count: 5, interval: 1.1 }], bossId: null, totalWaveHp: 3034, killGold: 90, waveBonus: 71, cumGoldBeforeWave: 793, cumGoldAfterWave: 954 }, { wave: 6, hpScale: 1.725, goldScale: 0.534, groups: [{ enemyId: "enemy_khwarazm_heavy", count: 2, interval: 2.4 }, { enemyId: "enemy_xiliao_archer", count: 5, interval: 1.4 }], bossId: null, totalWaveHp: 2719, killGold: 60, waveBonus: 79, cumGoldBeforeWave: 954, cumGoldAfterWave: 1093 }, { wave: 7, hpScale: 1.888, goldScale: 0.55, groups: [{ enemyId: "enemy_delhi_skirmisher", count: 10, interval: 0.85 }, { enemyId: "enemy_khwarazm_heavy", count: 3, interval: 2.1 }, { enemyId: "enemy_desert_assassin", count: 5, interval: 1.3 }], bossId: null, totalWaveHp: 8201, killGold: 180, waveBonus: 87, cumGoldBeforeWave: 1093, cumGoldAfterWave: 1360 }, { wave: 8, hpScale: 2.087, goldScale: 0.566, groups: [{ enemyId: "enemy_xiliao_foot", count: 12, interval: 0.85 }, { enemyId: "enemy_khwarazm_heavy", count: 3, interval: 2.1 }, { enemyId: "enemy_khwarazm_raider", count: 8, interval: 0.9 }], bossId: null, totalWaveHp: 10151, killGold: 184, waveBonus: 95, cumGoldBeforeWave: 1360, cumGoldAfterWave: 1639 }, { wave: 9, hpScale: 2.322, goldScale: 0.582, groups: [{ enemyId: "enemy_delhi_skirmisher", count: 14, interval: 0.85 }, { enemyId: "enemy_khwarazm_heavy", count: 4, interval: 2.1 }, { enemyId: "enemy_desert_assassin", count: 6, interval: 1.3 }], bossId: null, totalWaveHp: 13486, killGold: 248, waveBonus: 103, cumGoldBeforeWave: 1639, cumGoldAfterWave: 1990 }, { wave: 10, hpScale: 2.593, goldScale: 0.598, groups: [{ enemyId: "enemy_khwarazm_heavy", count: 4, interval: 1.8 }, { enemyId: "enemy_desert_assassin", count: 6, interval: 1.2 }, { enemyId: "enemy_delhi_elephant", count: 1, interval: 6 }], bossId: null, totalWaveHp: 11451, killGold: 185, waveBonus: 111, cumGoldBeforeWave: 1990, cumGoldAfterWave: 2286 }, { wave: 11, hpScale: 2.9, goldScale: 0.615, groups: [{ enemyId: "enemy_khwarazm_heavy", count: 4, interval: 1.8 }, { enemyId: "enemy_khwarazm_raider", count: 6, interval: 1.2 }, { enemyId: "enemy_delhi_elephant", count: 1, interval: 6 }], bossId: null, totalWaveHp: 13085, killGold: 168, waveBonus: 119, cumGoldBeforeWave: 2286, cumGoldAfterWave: 2573 }, { wave: 12, hpScale: 3.243, goldScale: 0.631, groups: [{ enemyId: "enemy_khwarazm_heavy", count: 4, interval: 1.8 }, { enemyId: "enemy_xiliao_archer", count: 6, interval: 1.2 }, { enemyId: "enemy_delhi_elephant", count: 1, interval: 6 }], bossId: null, totalWaveHp: 13387, killGold: 167, waveBonus: 127, cumGoldBeforeWave: 2573, cumGoldAfterWave: 2867 }] }, { nodeId: 4, name: "\u9EC4\u91D1\u8C37\xB7\u6492\u5170", map: "map_central_asia", difficulty: 2.15, startGold: 500, totalWaves: 12, goldBeforeFinalWave: 2774, totalStageGold: 3094, waves: [{ wave: 1, hpScale: 1, goldScale: 0.475, groups: [{ enemyId: "enemy_xiliao_foot", count: 5, interval: 2.4 }], bossId: null, totalWaveHp: 1075, killGold: 25, waveBonus: 41, cumGoldBeforeWave: 500, cumGoldAfterWave: 566 }, { wave: 2, hpScale: 1.145, goldScale: 0.492, groups: [{ enemyId: "enemy_delhi_skirmisher", count: 7, interval: 1.6 }, { enemyId: "enemy_khwarazm_raider", count: 2, interval: 1.6 }], bossId: null, totalWaveHp: 2856, killGold: 63, waveBonus: 49, cumGoldBeforeWave: 566, cumGoldAfterWave: 678 }, { wave: 3, hpScale: 1.29, goldScale: 0.509, groups: [{ enemyId: "enemy_khwarazm_raider", count: 5, interval: 1.8 }, { enemyId: "enemy_xiliao_archer", count: 2, interval: 2.2 }], bossId: null, totalWaveHp: 2205, killGold: 52, waveBonus: 57, cumGoldBeforeWave: 678, cumGoldAfterWave: 787 }, { wave: 4, hpScale: 1.435, goldScale: 0.526, groups: [{ enemyId: "enemy_xiliao_foot", count: 8, interval: 1 }, { enemyId: "enemy_khwarazm_heavy", count: 1, interval: 1 }], bossId: null, totalWaveHp: 3332, killGold: 55, waveBonus: 65, cumGoldBeforeWave: 787, cumGoldAfterWave: 907 }, { wave: 5, hpScale: 1.58, goldScale: 0.543, groups: [{ enemyId: "enemy_desert_assassin", count: 5, interval: 1.4 }, { enemyId: "enemy_khwarazm_raider", count: 5, interval: 1.1 }], bossId: null, totalWaveHp: 4076, killGold: 95, waveBonus: 73, cumGoldBeforeWave: 907, cumGoldAfterWave: 1075 }, { wave: 6, hpScale: 1.725, goldScale: 0.559, groups: [{ enemyId: "enemy_khwarazm_heavy", count: 2, interval: 2.4 }, { enemyId: "enemy_xiliao_archer", count: 5, interval: 1.4 }], bossId: null, totalWaveHp: 3653, killGold: 67, waveBonus: 81, cumGoldBeforeWave: 1075, cumGoldAfterWave: 1223 }, { wave: 7, hpScale: 1.888, goldScale: 0.576, groups: [{ enemyId: "enemy_delhi_skirmisher", count: 10, interval: 0.85 }, { enemyId: "enemy_khwarazm_heavy", count: 3, interval: 2.1 }, { enemyId: "enemy_desert_assassin", count: 5, interval: 1.3 }], bossId: null, totalWaveHp: 11021, killGold: 188, waveBonus: 89, cumGoldBeforeWave: 1223, cumGoldAfterWave: 1500 }, { wave: 8, hpScale: 2.087, goldScale: 0.593, groups: [{ enemyId: "enemy_xiliao_foot", count: 12, interval: 0.85 }, { enemyId: "enemy_khwarazm_heavy", count: 3, interval: 2.1 }, { enemyId: "enemy_khwarazm_raider", count: 8, interval: 0.9 }], bossId: null, totalWaveHp: 13641, killGold: 195, waveBonus: 97, cumGoldBeforeWave: 1500, cumGoldAfterWave: 1792 }, { wave: 9, hpScale: 2.322, goldScale: 0.61, groups: [{ enemyId: "enemy_delhi_skirmisher", count: 14, interval: 0.85 }, { enemyId: "enemy_khwarazm_heavy", count: 4, interval: 2.1 }, { enemyId: "enemy_desert_assassin", count: 6, interval: 1.3 }], bossId: null, totalWaveHp: 18122, killGold: 266, waveBonus: 105, cumGoldBeforeWave: 1792, cumGoldAfterWave: 2163 }, { wave: 10, hpScale: 2.593, goldScale: 0.627, groups: [{ enemyId: "enemy_khwarazm_heavy", count: 4, interval: 1.8 }, { enemyId: "enemy_desert_assassin", count: 6, interval: 1.2 }, { enemyId: "enemy_delhi_elephant", count: 1, interval: 6 }], bossId: null, totalWaveHp: 15387, killGold: 197, waveBonus: 113, cumGoldBeforeWave: 2163, cumGoldAfterWave: 2473 }, { wave: 11, hpScale: 2.9, goldScale: 0.644, groups: [{ enemyId: "enemy_khwarazm_heavy", count: 4, interval: 1.8 }, { enemyId: "enemy_khwarazm_raider", count: 6, interval: 1.2 }, { enemyId: "enemy_delhi_elephant", count: 1, interval: 6 }], bossId: null, totalWaveHp: 17583, killGold: 180, waveBonus: 121, cumGoldBeforeWave: 2473, cumGoldAfterWave: 2774 }, { wave: 12, hpScale: 3.243, goldScale: 0.661, groups: [{ enemyId: "enemy_khwarazm_raider", count: 6, interval: 3.2 }, { enemyId: "enemy_desert_assassin", count: 4, interval: 4 }], bossId: "boss_jalal", totalWaveHp: 25895, killGold: 191, waveBonus: 129, cumGoldBeforeWave: 2774, cumGoldAfterWave: 3094 }] }, { nodeId: 5, name: "\u8D64\u6C99\u8352\u6F20", map: "map_central_asia", difficulty: 2.7, startGold: 570, totalWaves: 12, goldBeforeFinalWave: 2889, totalStageGold: 3195, waves: [{ wave: 1, hpScale: 1, goldScale: 0.492, groups: [{ enemyId: "enemy_xiliao_foot", count: 5, interval: 2.4 }], bossId: null, totalWaveHp: 1350, killGold: 25, waveBonus: 43, cumGoldBeforeWave: 570, cumGoldAfterWave: 638 }, { wave: 2, hpScale: 1.145, goldScale: 0.51, groups: [{ enemyId: "enemy_delhi_skirmisher", count: 7, interval: 1.6 }, { enemyId: "enemy_khwarazm_raider", count: 2, interval: 1.6 }], bossId: null, totalWaveHp: 3586, killGold: 65, waveBonus: 51, cumGoldBeforeWave: 638, cumGoldAfterWave: 754 }, { wave: 3, hpScale: 1.29, goldScale: 0.528, groups: [{ enemyId: "enemy_khwarazm_raider", count: 5, interval: 1.8 }, { enemyId: "enemy_xiliao_archer", count: 2, interval: 2.2 }], bossId: null, totalWaveHp: 2769, killGold: 52, waveBonus: 59, cumGoldBeforeWave: 754, cumGoldAfterWave: 865 }, { wave: 4, hpScale: 1.435, goldScale: 0.545, groups: [{ enemyId: "enemy_xiliao_foot", count: 8, interval: 1 }, { enemyId: "enemy_khwarazm_heavy", count: 1, interval: 1 }], bossId: null, totalWaveHp: 4184, killGold: 55, waveBonus: 67, cumGoldBeforeWave: 865, cumGoldAfterWave: 987 }, { wave: 5, hpScale: 1.58, goldScale: 0.563, groups: [{ enemyId: "enemy_desert_assassin", count: 5, interval: 1.4 }, { enemyId: "enemy_khwarazm_raider", count: 5, interval: 1.1 }], bossId: null, totalWaveHp: 5119, killGold: 95, waveBonus: 75, cumGoldBeforeWave: 987, cumGoldAfterWave: 1157 }, { wave: 6, hpScale: 1.725, goldScale: 0.58, groups: [{ enemyId: "enemy_khwarazm_heavy", count: 2, interval: 2.4 }, { enemyId: "enemy_xiliao_archer", count: 5, interval: 1.4 }], bossId: null, totalWaveHp: 4588, killGold: 67, waveBonus: 83, cumGoldBeforeWave: 1157, cumGoldAfterWave: 1307 }, { wave: 7, hpScale: 1.888, goldScale: 0.598, groups: [{ enemyId: "enemy_delhi_skirmisher", count: 10, interval: 0.85 }, { enemyId: "enemy_khwarazm_heavy", count: 3, interval: 2.1 }, { enemyId: "enemy_desert_assassin", count: 5, interval: 1.3 }], bossId: null, totalWaveHp: 13840, killGold: 191, waveBonus: 91, cumGoldBeforeWave: 1307, cumGoldAfterWave: 1589 }, { wave: 8, hpScale: 2.087, goldScale: 0.615, groups: [{ enemyId: "enemy_xiliao_foot", count: 12, interval: 0.85 }, { enemyId: "enemy_khwarazm_heavy", count: 3, interval: 2.1 }, { enemyId: "enemy_khwarazm_raider", count: 8, interval: 0.9 }], bossId: null, totalWaveHp: 17130, killGold: 195, waveBonus: 99, cumGoldBeforeWave: 1589, cumGoldAfterWave: 1883 }, { wave: 9, hpScale: 2.322, goldScale: 0.633, groups: [{ enemyId: "enemy_delhi_skirmisher", count: 14, interval: 0.85 }, { enemyId: "enemy_khwarazm_heavy", count: 4, interval: 2.1 }, { enemyId: "enemy_desert_assassin", count: 6, interval: 1.3 }], bossId: null, totalWaveHp: 22758, killGold: 276, waveBonus: 107, cumGoldBeforeWave: 1883, cumGoldAfterWave: 2266 }, { wave: 10, hpScale: 2.593, goldScale: 0.651, groups: [{ enemyId: "enemy_khwarazm_heavy", count: 4, interval: 1.8 }, { enemyId: "enemy_desert_assassin", count: 6, interval: 1.2 }, { enemyId: "enemy_delhi_elephant", count: 1, interval: 6 }], bossId: null, totalWaveHp: 19323, killGold: 199, waveBonus: 115, cumGoldBeforeWave: 2266, cumGoldAfterWave: 2580 }, { wave: 11, hpScale: 2.9, goldScale: 0.668, groups: [{ enemyId: "enemy_khwarazm_heavy", count: 4, interval: 1.8 }, { enemyId: "enemy_khwarazm_raider", count: 6, interval: 1.2 }, { enemyId: "enemy_delhi_elephant", count: 1, interval: 6 }], bossId: null, totalWaveHp: 22081, killGold: 186, waveBonus: 123, cumGoldBeforeWave: 2580, cumGoldAfterWave: 2889 }, { wave: 12, hpScale: 3.243, goldScale: 0.686, groups: [{ enemyId: "enemy_khwarazm_heavy", count: 4, interval: 1.8 }, { enemyId: "enemy_xiliao_archer", count: 6, interval: 1.2 }, { enemyId: "enemy_delhi_elephant", count: 1, interval: 6 }], bossId: null, totalWaveHp: 22591, killGold: 175, waveBonus: 131, cumGoldBeforeWave: 2889, cumGoldAfterWave: 3195 }] }, { nodeId: 6, name: "\u96EA\u810A\u5C71\u53E3", map: "map_central_asia", difficulty: 3.35, startGold: 660, totalWaves: 12, goldBeforeFinalWave: 3053, totalStageGold: 3373, waves: [{ wave: 1, hpScale: 1, goldScale: 0.51, groups: [{ enemyId: "enemy_xiliao_foot", count: 5, interval: 2.4 }], bossId: null, totalWaveHp: 1675, killGold: 25, waveBonus: 45, cumGoldBeforeWave: 660, cumGoldAfterWave: 730 }, { wave: 2, hpScale: 1.145, goldScale: 0.528, groups: [{ enemyId: "enemy_delhi_skirmisher", count: 7, interval: 1.6 }, { enemyId: "enemy_khwarazm_raider", count: 2, interval: 1.6 }], bossId: null, totalWaveHp: 4449, killGold: 65, waveBonus: 53, cumGoldBeforeWave: 730, cumGoldAfterWave: 848 }, { wave: 3, hpScale: 1.29, goldScale: 0.546, groups: [{ enemyId: "enemy_khwarazm_raider", count: 5, interval: 1.8 }, { enemyId: "enemy_xiliao_archer", count: 2, interval: 2.2 }], bossId: null, totalWaveHp: 3436, killGold: 54, waveBonus: 61, cumGoldBeforeWave: 848, cumGoldAfterWave: 963 }, { wave: 4, hpScale: 1.435, goldScale: 0.564, groups: [{ enemyId: "enemy_xiliao_foot", count: 8, interval: 1 }, { enemyId: "enemy_khwarazm_heavy", count: 1, interval: 1 }], bossId: null, totalWaveHp: 5192, killGold: 64, waveBonus: 69, cumGoldBeforeWave: 963, cumGoldAfterWave: 1096 }, { wave: 5, hpScale: 1.58, goldScale: 0.582, groups: [{ enemyId: "enemy_desert_assassin", count: 5, interval: 1.4 }, { enemyId: "enemy_khwarazm_raider", count: 5, interval: 1.1 }], bossId: null, totalWaveHp: 6352, killGold: 105, waveBonus: 77, cumGoldBeforeWave: 1096, cumGoldAfterWave: 1278 }, { wave: 6, hpScale: 1.725, goldScale: 0.601, groups: [{ enemyId: "enemy_khwarazm_heavy", count: 2, interval: 2.4 }, { enemyId: "enemy_xiliao_archer", count: 5, interval: 1.4 }], bossId: null, totalWaveHp: 5692, killGold: 69, waveBonus: 85, cumGoldBeforeWave: 1278, cumGoldAfterWave: 1432 }, { wave: 7, hpScale: 1.888, goldScale: 0.619, groups: [{ enemyId: "enemy_delhi_skirmisher", count: 10, interval: 0.85 }, { enemyId: "enemy_khwarazm_heavy", count: 3, interval: 2.1 }, { enemyId: "enemy_desert_assassin", count: 5, interval: 1.3 }], bossId: null, totalWaveHp: 17172, killGold: 201, waveBonus: 93, cumGoldBeforeWave: 1432, cumGoldAfterWave: 1726 }, { wave: 8, hpScale: 2.087, goldScale: 0.637, groups: [{ enemyId: "enemy_xiliao_foot", count: 12, interval: 0.85 }, { enemyId: "enemy_khwarazm_heavy", count: 3, interval: 2.1 }, { enemyId: "enemy_khwarazm_raider", count: 8, interval: 0.9 }], bossId: null, totalWaveHp: 21254, killGold: 206, waveBonus: 101, cumGoldBeforeWave: 1726, cumGoldAfterWave: 2033 }, { wave: 9, hpScale: 2.322, goldScale: 0.655, groups: [{ enemyId: "enemy_delhi_skirmisher", count: 14, interval: 0.85 }, { enemyId: "enemy_khwarazm_heavy", count: 4, interval: 2.1 }, { enemyId: "enemy_desert_assassin", count: 6, interval: 1.3 }], bossId: null, totalWaveHp: 28237, killGold: 276, waveBonus: 109, cumGoldBeforeWave: 2033, cumGoldAfterWave: 2418 }, { wave: 10, hpScale: 2.593, goldScale: 0.673, groups: [{ enemyId: "enemy_khwarazm_heavy", count: 4, interval: 1.8 }, { enemyId: "enemy_desert_assassin", count: 6, interval: 1.2 }, { enemyId: "enemy_delhi_elephant", count: 1, interval: 6 }], bossId: null, totalWaveHp: 23975, killGold: 205, waveBonus: 117, cumGoldBeforeWave: 2418, cumGoldAfterWave: 2740 }, { wave: 11, hpScale: 2.9, goldScale: 0.692, groups: [{ enemyId: "enemy_khwarazm_heavy", count: 4, interval: 1.8 }, { enemyId: "enemy_khwarazm_raider", count: 6, interval: 1.2 }, { enemyId: "enemy_delhi_elephant", count: 1, interval: 6 }], bossId: null, totalWaveHp: 27396, killGold: 188, waveBonus: 125, cumGoldBeforeWave: 2740, cumGoldAfterWave: 3053 }, { wave: 12, hpScale: 3.243, goldScale: 0.71, groups: [{ enemyId: "enemy_khwarazm_heavy", count: 4, interval: 1.8 }, { enemyId: "enemy_xiliao_archer", count: 6, interval: 1.2 }, { enemyId: "enemy_delhi_elephant", count: 1, interval: 6 }], bossId: null, totalWaveHp: 28029, killGold: 187, waveBonus: 133, cumGoldBeforeWave: 3053, cumGoldAfterWave: 3373 }] }, { nodeId: 7, name: "\u4E94\u6CB3\u8FB9\u5883", map: "map_central_asia", difficulty: 4.2, startGold: 760, totalWaves: 14, goldBeforeFinalWave: 4189, totalStageGold: 4622, waves: [{ wave: 1, hpScale: 1, goldScale: 0.528, groups: [{ enemyId: "enemy_xiliao_foot", count: 5, interval: 2.4 }], bossId: null, totalWaveHp: 2100, killGold: 25, waveBonus: 46, cumGoldBeforeWave: 760, cumGoldAfterWave: 831 }, { wave: 2, hpScale: 1.145, goldScale: 0.547, groups: [{ enemyId: "enemy_delhi_skirmisher", count: 7, interval: 1.6 }, { enemyId: "enemy_khwarazm_raider", count: 2, interval: 1.6 }], bossId: null, totalWaveHp: 5578, killGold: 72, waveBonus: 54, cumGoldBeforeWave: 831, cumGoldAfterWave: 957 }, { wave: 3, hpScale: 1.29, goldScale: 0.566, groups: [{ enemyId: "enemy_khwarazm_raider", count: 5, interval: 1.8 }, { enemyId: "enemy_xiliao_archer", count: 2, interval: 2.2 }], bossId: null, totalWaveHp: 4307, killGold: 54, waveBonus: 62, cumGoldBeforeWave: 957, cumGoldAfterWave: 1073 }, { wave: 4, hpScale: 1.435, goldScale: 0.585, groups: [{ enemyId: "enemy_xiliao_foot", count: 8, interval: 1 }, { enemyId: "enemy_khwarazm_heavy", count: 1, interval: 1 }], bossId: null, totalWaveHp: 6509, killGold: 64, waveBonus: 70, cumGoldBeforeWave: 1073, cumGoldAfterWave: 1207 }, { wave: 5, hpScale: 1.58, goldScale: 0.604, groups: [{ enemyId: "enemy_desert_assassin", count: 5, interval: 1.4 }, { enemyId: "enemy_khwarazm_raider", count: 5, interval: 1.1 }], bossId: null, totalWaveHp: 7963, killGold: 105, waveBonus: 78, cumGoldBeforeWave: 1207, cumGoldAfterWave: 1390 }, { wave: 6, hpScale: 1.725, goldScale: 0.623, groups: [{ enemyId: "enemy_khwarazm_heavy", count: 2, interval: 2.4 }, { enemyId: "enemy_xiliao_archer", count: 5, interval: 1.4 }], bossId: null, totalWaveHp: 7136, killGold: 69, waveBonus: 86, cumGoldBeforeWave: 1390, cumGoldAfterWave: 1545 }, { wave: 7, hpScale: 1.888, goldScale: 0.642, groups: [{ enemyId: "enemy_delhi_skirmisher", count: 10, interval: 0.85 }, { enemyId: "enemy_khwarazm_heavy", count: 3, interval: 2.1 }, { enemyId: "enemy_desert_assassin", count: 5, interval: 1.3 }], bossId: null, totalWaveHp: 21529, killGold: 209, waveBonus: 94, cumGoldBeforeWave: 1545, cumGoldAfterWave: 1848 }, { wave: 8, hpScale: 2.087, goldScale: 0.661, groups: [{ enemyId: "enemy_xiliao_foot", count: 12, interval: 0.85 }, { enemyId: "enemy_khwarazm_heavy", count: 3, interval: 2.1 }, { enemyId: "enemy_khwarazm_raider", count: 8, interval: 0.9 }], bossId: null, totalWaveHp: 26647, killGold: 218, waveBonus: 102, cumGoldBeforeWave: 1848, cumGoldAfterWave: 2168 }, { wave: 9, hpScale: 2.322, goldScale: 0.679, groups: [{ enemyId: "enemy_delhi_skirmisher", count: 14, interval: 0.85 }, { enemyId: "enemy_khwarazm_heavy", count: 4, interval: 2.1 }, { enemyId: "enemy_desert_assassin", count: 6, interval: 1.3 }], bossId: null, totalWaveHp: 35401, killGold: 300, waveBonus: 110, cumGoldBeforeWave: 2168, cumGoldAfterWave: 2578 }, { wave: 10, hpScale: 2.593, goldScale: 0.698, groups: [{ enemyId: "enemy_xiliao_foot", count: 16, interval: 0.85 }, { enemyId: "enemy_khwarazm_heavy", count: 4, interval: 2.1 }, { enemyId: "enemy_khwarazm_raider", count: 9, interval: 0.9 }], bossId: null, totalWaveHp: 41874, killGold: 282, waveBonus: 118, cumGoldBeforeWave: 2578, cumGoldAfterWave: 2978 }, { wave: 11, hpScale: 2.9, goldScale: 0.717, groups: [{ enemyId: "enemy_delhi_skirmisher", count: 18, interval: 0.85 }, { enemyId: "enemy_khwarazm_heavy", count: 5, interval: 2.1 }, { enemyId: "enemy_desert_assassin", count: 6, interval: 1.3 }], bossId: null, totalWaveHp: 53957, killGold: 364, waveBonus: 126, cumGoldBeforeWave: 2978, cumGoldAfterWave: 3468 }, { wave: 12, hpScale: 3.243, goldScale: 0.736, groups: [{ enemyId: "enemy_khwarazm_heavy", count: 4, interval: 1.8 }, { enemyId: "enemy_xiliao_archer", count: 6, interval: 1.2 }, { enemyId: "enemy_delhi_elephant", count: 1, interval: 6 }], bossId: null, totalWaveHp: 35141, killGold: 193, waveBonus: 134, cumGoldBeforeWave: 3468, cumGoldAfterWave: 3795 }, { wave: 13, hpScale: 3.622, goldScale: 0.755, groups: [{ enemyId: "enemy_khwarazm_heavy", count: 5, interval: 1.8 }, { enemyId: "enemy_desert_assassin", count: 6, interval: 1.2 }, { enemyId: "enemy_delhi_elephant", count: 1, interval: 6 }], bossId: null, totalWaveHp: 46246, killGold: 252, waveBonus: 142, cumGoldBeforeWave: 3795, cumGoldAfterWave: 4189 }, { wave: 14, hpScale: 4.037, goldScale: 0.774, groups: [{ enemyId: "enemy_delhi_elephant", count: 1, interval: 1 }, { enemyId: "enemy_delhi_skirmisher", count: 12, interval: 1.2 }], bossId: "boss_bahadur", totalWaveHp: 89128, killGold: 283, waveBonus: 150, cumGoldBeforeWave: 4189, cumGoldAfterWave: 4622 }] }, { nodeId: 8, name: "\u661F\u7130\u9AD8\u539F", map: "map_west_asia", difficulty: 5.1, startGold: 870, totalWaves: 12, goldBeforeFinalWave: 3771, totalStageGold: 4288, waves: [{ wave: 1, hpScale: 1, goldScale: 0.545, groups: [{ enemyId: "enemy_arab_levy", count: 5, interval: 2.4 }], bossId: null, totalWaveHp: 3060, killGold: 35, waveBonus: 48, cumGoldBeforeWave: 870, cumGoldAfterWave: 953 }, { wave: 2, hpScale: 1.145, goldScale: 0.565, groups: [{ enemyId: "enemy_arab_levy", count: 7, interval: 1.6 }, { enemyId: "enemy_rum_ghazi", count: 2, interval: 1.6 }], bossId: null, totalWaveHp: 6657, killGold: 69, waveBonus: 56, cumGoldBeforeWave: 953, cumGoldAfterWave: 1078 }, { wave: 3, hpScale: 1.29, goldScale: 0.584, groups: [{ enemyId: "enemy_rum_ghazi", count: 5, interval: 1.8 }, { enemyId: "enemy_wall_catapult", count: 2, interval: 2.2 }], bossId: null, totalWaveHp: 15987, killGold: 107, waveBonus: 64, cumGoldBeforeWave: 1078, cumGoldAfterWave: 1249 }, { wave: 4, hpScale: 1.435, goldScale: 0.603, groups: [{ enemyId: "enemy_arab_levy", count: 8, interval: 1 }, { enemyId: "enemy_crusader_knight", count: 1, interval: 1 }], bossId: null, totalWaveHp: 9514, killGold: 86, waveBonus: 72, cumGoldBeforeWave: 1249, cumGoldAfterWave: 1407 }, { wave: 5, hpScale: 1.58, goldScale: 0.623, groups: [{ enemyId: "enemy_desert_assassin", count: 5, interval: 1.4 }, { enemyId: "enemy_rum_ghazi", count: 5, interval: 1.1 }], bossId: null, totalWaveHp: 10677, killGold: 115, waveBonus: 80, cumGoldBeforeWave: 1407, cumGoldAfterWave: 1602 }, { wave: 6, hpScale: 1.725, goldScale: 0.642, groups: [{ enemyId: "enemy_crusader_knight", count: 2, interval: 2.4 }, { enemyId: "enemy_wall_catapult", count: 5, interval: 1.4 }], bossId: null, totalWaveHp: 42932, killGold: 186, waveBonus: 88, cumGoldBeforeWave: 1602, cumGoldAfterWave: 1876 }, { wave: 7, hpScale: 1.888, goldScale: 0.662, groups: [{ enemyId: "enemy_arab_levy", count: 10, interval: 0.85 }, { enemyId: "enemy_abbasid_shield", count: 3, interval: 2.1 }, { enemyId: "enemy_desert_assassin", count: 5, interval: 1.3 }], bossId: null, totalWaveHp: 33614, killGold: 215, waveBonus: 96, cumGoldBeforeWave: 1876, cumGoldAfterWave: 2187 }, { wave: 8, hpScale: 2.087, goldScale: 0.681, groups: [{ enemyId: "enemy_arab_levy", count: 12, interval: 0.85 }, { enemyId: "enemy_crusader_knight", count: 3, interval: 2.1 }, { enemyId: "enemy_rum_ghazi", count: 8, interval: 0.9 }, { enemyId: "enemy_syrian_cleric", count: 1, interval: 5 }], bossId: null, totalWaveHp: 41298, killGold: 302, waveBonus: 104, cumGoldBeforeWave: 2187, cumGoldAfterWave: 2593 }, { wave: 9, hpScale: 2.322, goldScale: 0.701, groups: [{ enemyId: "enemy_arab_levy", count: 14, interval: 0.85 }, { enemyId: "enemy_abbasid_shield", count: 4, interval: 2.1 }, { enemyId: "enemy_desert_assassin", count: 6, interval: 1.3 }, { enemyId: "enemy_syrian_cleric", count: 1, interval: 5 }], bossId: null, totalWaveHp: 57766, killGold: 318, waveBonus: 112, cumGoldBeforeWave: 2593, cumGoldAfterWave: 3023 }, { wave: 10, hpScale: 2.593, goldScale: 0.72, groups: [{ enemyId: "enemy_abbasid_shield", count: 4, interval: 1.8 }, { enemyId: "enemy_desert_assassin", count: 6, interval: 1.2 }, { enemyId: "enemy_abbasid_shield", count: 1, interval: 6 }, { enemyId: "enemy_syrian_cleric", count: 2, interval: 4.5 }], bossId: null, totalWaveHp: 52765, killGold: 242, waveBonus: 120, cumGoldBeforeWave: 3023, cumGoldAfterWave: 3385 }, { wave: 11, hpScale: 2.9, goldScale: 0.74, groups: [{ enemyId: "enemy_crusader_knight", count: 4, interval: 1.8 }, { enemyId: "enemy_rum_ghazi", count: 6, interval: 1.2 }, { enemyId: "enemy_abbasid_shield", count: 1, interval: 6 }, { enemyId: "enemy_syrian_cleric", count: 2, interval: 4.5 }], bossId: null, totalWaveHp: 48393, killGold: 258, waveBonus: 128, cumGoldBeforeWave: 3385, cumGoldAfterWave: 3771 }, { wave: 12, hpScale: 3.243, goldScale: 0.759, groups: [{ enemyId: "enemy_crusader_knight", count: 4, interval: 1.8 }, { enemyId: "enemy_wall_catapult", count: 6, interval: 1.2 }, { enemyId: "enemy_abbasid_shield", count: 1, interval: 6 }, { enemyId: "enemy_syrian_cleric", count: 2, interval: 4.5 }], bossId: null, totalWaveHp: 122589, killGold: 381, waveBonus: 136, cumGoldBeforeWave: 3771, cumGoldAfterWave: 4288 }] }, { nodeId: 9, name: "\u5B54\u96C0\u7EFF\u6D32", map: "map_west_asia", difficulty: 6.15, startGold: 980, totalWaves: 12, goldBeforeFinalWave: 3963, totalStageGold: 4494, waves: [{ wave: 1, hpScale: 1, goldScale: 0.562, groups: [{ enemyId: "enemy_arab_levy", count: 5, interval: 2.4 }], bossId: null, totalWaveHp: 3690, killGold: 35, waveBonus: 50, cumGoldBeforeWave: 980, cumGoldAfterWave: 1065 }, { wave: 2, hpScale: 1.145, goldScale: 0.582, groups: [{ enemyId: "enemy_arab_levy", count: 7, interval: 1.6 }, { enemyId: "enemy_rum_ghazi", count: 2, interval: 1.6 }], bossId: null, totalWaveHp: 8028, killGold: 76, waveBonus: 58, cumGoldBeforeWave: 1065, cumGoldAfterWave: 1199 }, { wave: 3, hpScale: 1.29, goldScale: 0.602, groups: [{ enemyId: "enemy_rum_ghazi", count: 5, interval: 1.8 }, { enemyId: "enemy_wall_catapult", count: 2, interval: 2.2 }], bossId: null, totalWaveHp: 19278, killGold: 107, waveBonus: 66, cumGoldBeforeWave: 1199, cumGoldAfterWave: 1372 }, { wave: 4, hpScale: 1.435, goldScale: 0.622, groups: [{ enemyId: "enemy_arab_levy", count: 8, interval: 1 }, { enemyId: "enemy_crusader_knight", count: 1, interval: 1 }], bossId: null, totalWaveHp: 11473, killGold: 86, waveBonus: 74, cumGoldBeforeWave: 1372, cumGoldAfterWave: 1532 }, { wave: 5, hpScale: 1.58, goldScale: 0.642, groups: [{ enemyId: "enemy_desert_assassin", count: 5, interval: 1.4 }, { enemyId: "enemy_rum_ghazi", count: 5, interval: 1.1 }], bossId: null, totalWaveHp: 12875, killGold: 125, waveBonus: 82, cumGoldBeforeWave: 1532, cumGoldAfterWave: 1739 }, { wave: 6, hpScale: 1.725, goldScale: 0.662, groups: [{ enemyId: "enemy_crusader_knight", count: 2, interval: 2.4 }, { enemyId: "enemy_wall_catapult", count: 5, interval: 1.4 }], bossId: null, totalWaveHp: 51771, killGold: 193, waveBonus: 90, cumGoldBeforeWave: 1739, cumGoldAfterWave: 2022 }, { wave: 7, hpScale: 1.888, goldScale: 0.682, groups: [{ enemyId: "enemy_arab_levy", count: 10, interval: 0.85 }, { enemyId: "enemy_abbasid_shield", count: 3, interval: 2.1 }, { enemyId: "enemy_desert_assassin", count: 5, interval: 1.3 }], bossId: null, totalWaveHp: 40535, killGold: 220, waveBonus: 98, cumGoldBeforeWave: 2022, cumGoldAfterWave: 2340 }, { wave: 8, hpScale: 2.087, goldScale: 0.702, groups: [{ enemyId: "enemy_arab_levy", count: 12, interval: 0.85 }, { enemyId: "enemy_crusader_knight", count: 3, interval: 2.1 }, { enemyId: "enemy_rum_ghazi", count: 8, interval: 0.9 }, { enemyId: "enemy_syrian_cleric", count: 1, interval: 5 }], bossId: null, totalWaveHp: 49800, killGold: 311, waveBonus: 106, cumGoldBeforeWave: 2340, cumGoldAfterWave: 2757 }, { wave: 9, hpScale: 2.322, goldScale: 0.722, groups: [{ enemyId: "enemy_arab_levy", count: 14, interval: 0.85 }, { enemyId: "enemy_abbasid_shield", count: 4, interval: 2.1 }, { enemyId: "enemy_desert_assassin", count: 6, interval: 1.3 }, { enemyId: "enemy_syrian_cleric", count: 1, interval: 5 }], bossId: null, totalWaveHp: 69659, killGold: 323, waveBonus: 114, cumGoldBeforeWave: 2757, cumGoldAfterWave: 3194 }, { wave: 10, hpScale: 2.593, goldScale: 0.742, groups: [{ enemyId: "enemy_abbasid_shield", count: 4, interval: 1.8 }, { enemyId: "enemy_desert_assassin", count: 6, interval: 1.2 }, { enemyId: "enemy_abbasid_shield", count: 1, interval: 6 }, { enemyId: "enemy_syrian_cleric", count: 2, interval: 4.5 }], bossId: null, totalWaveHp: 63628, killGold: 250, waveBonus: 122, cumGoldBeforeWave: 3194, cumGoldAfterWave: 3566 }, { wave: 11, hpScale: 2.9, goldScale: 0.762, groups: [{ enemyId: "enemy_crusader_knight", count: 4, interval: 1.8 }, { enemyId: "enemy_rum_ghazi", count: 6, interval: 1.2 }, { enemyId: "enemy_abbasid_shield", count: 1, interval: 6 }, { enemyId: "enemy_syrian_cleric", count: 2, interval: 4.5 }], bossId: null, totalWaveHp: 58356, killGold: 267, waveBonus: 130, cumGoldBeforeWave: 3566, cumGoldAfterWave: 3963 }, { wave: 12, hpScale: 3.243, goldScale: 0.782, groups: [{ enemyId: "enemy_crusader_knight", count: 4, interval: 1.8 }, { enemyId: "enemy_wall_catapult", count: 6, interval: 1.2 }, { enemyId: "enemy_abbasid_shield", count: 1, interval: 6 }, { enemyId: "enemy_syrian_cleric", count: 2, interval: 4.5 }], bossId: null, totalWaveHp: 147828, killGold: 393, waveBonus: 138, cumGoldBeforeWave: 3963, cumGoldAfterWave: 4494 }] }, { nodeId: 10, name: "\u5343\u5854\u4E4B\u57CE\xB7\u56F4\u57CE", map: "map_west_asia", difficulty: 7.6, startGold: 1140, totalWaves: 14, goldBeforeFinalWave: 5554, totalStageGold: 6048, waves: [{ wave: 1, hpScale: 1, goldScale: 0.581, groups: [{ enemyId: "enemy_arab_levy", count: 5, interval: 2.4 }], bossId: null, totalWaveHp: 4560, killGold: 40, waveBonus: 52, cumGoldBeforeWave: 1140, cumGoldAfterWave: 1232 }, { wave: 2, hpScale: 1.145, goldScale: 0.602, groups: [{ enemyId: "enemy_arab_levy", count: 7, interval: 1.6 }, { enemyId: "enemy_rum_ghazi", count: 2, interval: 1.6 }], bossId: null, totalWaveHp: 9920, killGold: 78, waveBonus: 60, cumGoldBeforeWave: 1232, cumGoldAfterWave: 1370 }, { wave: 3, hpScale: 1.29, goldScale: 0.623, groups: [{ enemyId: "enemy_rum_ghazi", count: 5, interval: 1.8 }, { enemyId: "enemy_wall_catapult", count: 2, interval: 2.2 }], bossId: null, totalWaveHp: 23824, killGold: 109, waveBonus: 68, cumGoldBeforeWave: 1370, cumGoldAfterWave: 1547 }, { wave: 4, hpScale: 1.435, goldScale: 0.643, groups: [{ enemyId: "enemy_arab_levy", count: 8, interval: 1 }, { enemyId: "enemy_crusader_knight", count: 1, interval: 1 }], bossId: null, totalWaveHp: 14178, killGold: 87, waveBonus: 76, cumGoldBeforeWave: 1547, cumGoldAfterWave: 1710 }, { wave: 5, hpScale: 1.58, goldScale: 0.664, groups: [{ enemyId: "enemy_desert_assassin", count: 5, interval: 1.4 }, { enemyId: "enemy_rum_ghazi", count: 5, interval: 1.1 }], bossId: null, totalWaveHp: 15911, killGold: 125, waveBonus: 84, cumGoldBeforeWave: 1710, cumGoldAfterWave: 1919 }, { wave: 6, hpScale: 1.725, goldScale: 0.685, groups: [{ enemyId: "enemy_crusader_knight", count: 2, interval: 2.4 }, { enemyId: "enemy_wall_catapult", count: 5, interval: 1.4 }], bossId: null, totalWaveHp: 63977, killGold: 200, waveBonus: 92, cumGoldBeforeWave: 1919, cumGoldAfterWave: 2211 }, { wave: 7, hpScale: 1.888, goldScale: 0.706, groups: [{ enemyId: "enemy_arab_levy", count: 10, interval: 0.85 }, { enemyId: "enemy_abbasid_shield", count: 3, interval: 2.1 }, { enemyId: "enemy_desert_assassin", count: 5, interval: 1.3 }], bossId: null, totalWaveHp: 50092, killGold: 223, waveBonus: 100, cumGoldBeforeWave: 2211, cumGoldAfterWave: 2534 }, { wave: 8, hpScale: 2.087, goldScale: 0.726, groups: [{ enemyId: "enemy_arab_levy", count: 12, interval: 0.85 }, { enemyId: "enemy_crusader_knight", count: 3, interval: 2.1 }, { enemyId: "enemy_rum_ghazi", count: 8, interval: 0.9 }, { enemyId: "enemy_syrian_cleric", count: 1, interval: 5 }], bossId: null, totalWaveHp: 61541, killGold: 315, waveBonus: 108, cumGoldBeforeWave: 2534, cumGoldAfterWave: 2957 }, { wave: 9, hpScale: 2.322, goldScale: 0.747, groups: [{ enemyId: "enemy_arab_levy", count: 14, interval: 0.85 }, { enemyId: "enemy_abbasid_shield", count: 4, interval: 2.1 }, { enemyId: "enemy_desert_assassin", count: 6, interval: 1.3 }, { enemyId: "enemy_syrian_cleric", count: 1, interval: 5 }], bossId: null, totalWaveHp: 86083, killGold: 343, waveBonus: 116, cumGoldBeforeWave: 2957, cumGoldAfterWave: 3416 }, { wave: 10, hpScale: 2.593, goldScale: 0.768, groups: [{ enemyId: "enemy_arab_levy", count: 16, interval: 0.85 }, { enemyId: "enemy_crusader_knight", count: 4, interval: 2.1 }, { enemyId: "enemy_rum_ghazi", count: 9, interval: 0.9 }, { enemyId: "enemy_syrian_cleric", count: 1, interval: 5 }], bossId: null, totalWaveHp: 95578, killGold: 424, waveBonus: 124, cumGoldBeforeWave: 3416, cumGoldAfterWave: 3964 }, { wave: 11, hpScale: 2.9, goldScale: 0.789, groups: [{ enemyId: "enemy_arab_levy", count: 18, interval: 0.85 }, { enemyId: "enemy_abbasid_shield", count: 5, interval: 2.1 }, { enemyId: "enemy_desert_assassin", count: 6, interval: 1.3 }, { enemyId: "enemy_syrian_cleric", count: 2, interval: 5 }], bossId: null, totalWaveHp: 135546, killGold: 450, waveBonus: 132, cumGoldBeforeWave: 3964, cumGoldAfterWave: 4546 }, { wave: 12, hpScale: 3.243, goldScale: 0.809, groups: [{ enemyId: "enemy_crusader_knight", count: 4, interval: 1.8 }, { enemyId: "enemy_wall_catapult", count: 6, interval: 1.2 }, { enemyId: "enemy_abbasid_shield", count: 1, interval: 6 }, { enemyId: "enemy_syrian_cleric", count: 2, interval: 4.5 }], bossId: null, totalWaveHp: 182682, killGold: 412, waveBonus: 140, cumGoldBeforeWave: 4546, cumGoldAfterWave: 5098 }, { wave: 13, hpScale: 3.622, goldScale: 0.83, groups: [{ enemyId: "enemy_abbasid_shield", count: 5, interval: 1.8 }, { enemyId: "enemy_desert_assassin", count: 6, interval: 1.2 }, { enemyId: "enemy_abbasid_shield", count: 1, interval: 6 }, { enemyId: "enemy_syrian_cleric", count: 2, interval: 4.5 }], bossId: null, totalWaveHp: 125579, killGold: 308, waveBonus: 148, cumGoldBeforeWave: 5098, cumGoldAfterWave: 5554 }, { wave: 14, hpScale: 4.037, goldScale: 0.851, groups: [{ enemyId: "enemy_wall_catapult", count: 2, interval: 5 }, { enemyId: "enemy_abbasid_shield", count: 4, interval: 3 }, { enemyId: "enemy_syrian_cleric", count: 2, interval: 6 }], bossId: "boss_baghdad", totalWaveHp: 253620, killGold: 338, waveBonus: 156, cumGoldBeforeWave: 5554, cumGoldAfterWave: 6048 }] }, { nodeId: 11, name: "\u53CC\u9E70\u539F", map: "map_west_asia", difficulty: 8.8, startGold: 1240, totalWaves: 12, goldBeforeFinalWave: 4381, totalStageGold: 4939, waves: [{ wave: 1, hpScale: 1, goldScale: 0.595, groups: [{ enemyId: "enemy_arab_levy", count: 5, interval: 2.4 }], bossId: null, totalWaveHp: 5280, killGold: 40, waveBonus: 53, cumGoldBeforeWave: 1240, cumGoldAfterWave: 1333 }, { wave: 2, hpScale: 1.145, goldScale: 0.616, groups: [{ enemyId: "enemy_arab_levy", count: 7, interval: 1.6 }, { enemyId: "enemy_rum_ghazi", count: 2, interval: 1.6 }], bossId: null, totalWaveHp: 11487, killGold: 78, waveBonus: 61, cumGoldBeforeWave: 1333, cumGoldAfterWave: 1472 }, { wave: 3, hpScale: 1.29, goldScale: 0.637, groups: [{ enemyId: "enemy_rum_ghazi", count: 5, interval: 1.8 }, { enemyId: "enemy_wall_catapult", count: 2, interval: 2.2 }], bossId: null, totalWaveHp: 27585, killGold: 111, waveBonus: 69, cumGoldBeforeWave: 1472, cumGoldAfterWave: 1652 }, { wave: 4, hpScale: 1.435, goldScale: 0.659, groups: [{ enemyId: "enemy_arab_levy", count: 8, interval: 1 }, { enemyId: "enemy_crusader_knight", count: 1, interval: 1 }], bossId: null, totalWaveHp: 16416, killGold: 96, waveBonus: 77, cumGoldBeforeWave: 1652, cumGoldAfterWave: 1825 }, { wave: 5, hpScale: 1.58, goldScale: 0.68, groups: [{ enemyId: "enemy_desert_assassin", count: 5, interval: 1.4 }, { enemyId: "enemy_rum_ghazi", count: 5, interval: 1.1 }], bossId: null, totalWaveHp: 18423, killGold: 130, waveBonus: 85, cumGoldBeforeWave: 1825, cumGoldAfterWave: 2040 }, { wave: 6, hpScale: 1.725, goldScale: 0.701, groups: [{ enemyId: "enemy_crusader_knight", count: 2, interval: 2.4 }, { enemyId: "enemy_wall_catapult", count: 5, interval: 1.4 }], bossId: null, totalWaveHp: 74078, killGold: 205, waveBonus: 93, cumGoldBeforeWave: 2040, cumGoldAfterWave: 2338 }, { wave: 7, hpScale: 1.888, goldScale: 0.722, groups: [{ enemyId: "enemy_arab_levy", count: 10, interval: 0.85 }, { enemyId: "enemy_abbasid_shield", count: 3, interval: 2.1 }, { enemyId: "enemy_desert_assassin", count: 5, interval: 1.3 }], bossId: null, totalWaveHp: 58001, killGold: 226, waveBonus: 101, cumGoldBeforeWave: 2338, cumGoldAfterWave: 2665 }, { wave: 8, hpScale: 2.087, goldScale: 0.743, groups: [{ enemyId: "enemy_arab_levy", count: 12, interval: 0.85 }, { enemyId: "enemy_crusader_knight", count: 3, interval: 2.1 }, { enemyId: "enemy_rum_ghazi", count: 8, interval: 0.9 }, { enemyId: "enemy_syrian_cleric", count: 1, interval: 5 }], bossId: null, totalWaveHp: 71259, killGold: 330, waveBonus: 109, cumGoldBeforeWave: 2665, cumGoldAfterWave: 3104 }, { wave: 9, hpScale: 2.322, goldScale: 0.765, groups: [{ enemyId: "enemy_arab_levy", count: 14, interval: 0.85 }, { enemyId: "enemy_abbasid_shield", count: 4, interval: 2.1 }, { enemyId: "enemy_desert_assassin", count: 6, interval: 1.3 }, { enemyId: "enemy_syrian_cleric", count: 1, interval: 5 }], bossId: null, totalWaveHp: 99675, killGold: 348, waveBonus: 117, cumGoldBeforeWave: 3104, cumGoldAfterWave: 3569 }, { wave: 10, hpScale: 2.593, goldScale: 0.786, groups: [{ enemyId: "enemy_abbasid_shield", count: 4, interval: 1.8 }, { enemyId: "enemy_desert_assassin", count: 6, interval: 1.2 }, { enemyId: "enemy_abbasid_shield", count: 1, interval: 6 }, { enemyId: "enemy_syrian_cleric", count: 2, interval: 4.5 }], bossId: null, totalWaveHp: 91045, killGold: 270, waveBonus: 125, cumGoldBeforeWave: 3569, cumGoldAfterWave: 3964 }, { wave: 11, hpScale: 2.9, goldScale: 0.807, groups: [{ enemyId: "enemy_crusader_knight", count: 4, interval: 1.8 }, { enemyId: "enemy_rum_ghazi", count: 6, interval: 1.2 }, { enemyId: "enemy_abbasid_shield", count: 1, interval: 6 }, { enemyId: "enemy_syrian_cleric", count: 2, interval: 4.5 }], bossId: null, totalWaveHp: 83501, killGold: 284, waveBonus: 133, cumGoldBeforeWave: 3964, cumGoldAfterWave: 4381 }, { wave: 12, hpScale: 3.243, goldScale: 0.828, groups: [{ enemyId: "enemy_crusader_knight", count: 4, interval: 1.8 }, { enemyId: "enemy_wall_catapult", count: 6, interval: 1.2 }, { enemyId: "enemy_abbasid_shield", count: 1, interval: 6 }, { enemyId: "enemy_syrian_cleric", count: 2, interval: 4.5 }], bossId: null, totalWaveHp: 211527, killGold: 417, waveBonus: 141, cumGoldBeforeWave: 4381, cumGoldAfterWave: 4939 }] }, { nodeId: 12, name: "\u73AB\u7470\u7EFF\u6D32\xB7\u53CC\u57CE", map: "map_west_asia", difficulty: 10.2, startGold: 1350, totalWaves: 14, goldBeforeFinalWave: 5960, totalStageGold: 6462, waves: [{ wave: 1, hpScale: 1, goldScale: 0.609, groups: [{ enemyId: "enemy_arab_levy", count: 5, interval: 2.4 }], bossId: null, totalWaveHp: 6120, killGold: 40, waveBonus: 55, cumGoldBeforeWave: 1350, cumGoldAfterWave: 1445 }, { wave: 2, hpScale: 1.145, goldScale: 0.631, groups: [{ enemyId: "enemy_arab_levy", count: 7, interval: 1.6 }, { enemyId: "enemy_rum_ghazi", count: 2, interval: 1.6 }], bossId: null, totalWaveHp: 13314, killGold: 78, waveBonus: 63, cumGoldBeforeWave: 1445, cumGoldAfterWave: 1586 }, { wave: 3, hpScale: 1.29, goldScale: 0.653, groups: [{ enemyId: "enemy_rum_ghazi", count: 5, interval: 1.8 }, { enemyId: "enemy_wall_catapult", count: 2, interval: 2.2 }], bossId: null, totalWaveHp: 31974, killGold: 118, waveBonus: 71, cumGoldBeforeWave: 1586, cumGoldAfterWave: 1775 }, { wave: 4, hpScale: 1.435, goldScale: 0.674, groups: [{ enemyId: "enemy_arab_levy", count: 8, interval: 1 }, { enemyId: "enemy_crusader_knight", count: 1, interval: 1 }], bossId: null, totalWaveHp: 19028, killGold: 96, waveBonus: 79, cumGoldBeforeWave: 1775, cumGoldAfterWave: 1950 }, { wave: 5, hpScale: 1.58, goldScale: 0.696, groups: [{ enemyId: "enemy_desert_assassin", count: 5, interval: 1.4 }, { enemyId: "enemy_rum_ghazi", count: 5, interval: 1.1 }], bossId: null, totalWaveHp: 21354, killGold: 135, waveBonus: 87, cumGoldBeforeWave: 1950, cumGoldAfterWave: 2172 }, { wave: 6, hpScale: 1.725, goldScale: 0.718, groups: [{ enemyId: "enemy_crusader_knight", count: 2, interval: 2.4 }, { enemyId: "enemy_wall_catapult", count: 5, interval: 1.4 }], bossId: null, totalWaveHp: 85864, killGold: 212, waveBonus: 95, cumGoldBeforeWave: 2172, cumGoldAfterWave: 2479 }, { wave: 7, hpScale: 1.888, goldScale: 0.74, groups: [{ enemyId: "enemy_arab_levy", count: 10, interval: 0.85 }, { enemyId: "enemy_abbasid_shield", count: 3, interval: 2.1 }, { enemyId: "enemy_desert_assassin", count: 5, interval: 1.3 }], bossId: null, totalWaveHp: 67228, killGold: 241, waveBonus: 103, cumGoldBeforeWave: 2479, cumGoldAfterWave: 2823 }, { wave: 8, hpScale: 2.087, goldScale: 0.761, groups: [{ enemyId: "enemy_arab_levy", count: 12, interval: 0.85 }, { enemyId: "enemy_crusader_knight", count: 3, interval: 2.1 }, { enemyId: "enemy_rum_ghazi", count: 8, interval: 0.9 }, { enemyId: "enemy_syrian_cleric", count: 1, interval: 5 }], bossId: null, totalWaveHp: 82595, killGold: 339, waveBonus: 111, cumGoldBeforeWave: 2823, cumGoldAfterWave: 3273 }, { wave: 9, hpScale: 2.322, goldScale: 0.783, groups: [{ enemyId: "enemy_arab_levy", count: 14, interval: 0.85 }, { enemyId: "enemy_abbasid_shield", count: 4, interval: 2.1 }, { enemyId: "enemy_desert_assassin", count: 6, interval: 1.3 }, { enemyId: "enemy_syrian_cleric", count: 1, interval: 5 }], bossId: null, totalWaveHp: 115533, killGold: 355, waveBonus: 119, cumGoldBeforeWave: 3273, cumGoldAfterWave: 3747 }, { wave: 10, hpScale: 2.593, goldScale: 0.805, groups: [{ enemyId: "enemy_arab_levy", count: 16, interval: 0.85 }, { enemyId: "enemy_crusader_knight", count: 4, interval: 2.1 }, { enemyId: "enemy_rum_ghazi", count: 9, interval: 0.9 }, { enemyId: "enemy_syrian_cleric", count: 1, interval: 5 }], bossId: null, totalWaveHp: 128276, killGold: 429, waveBonus: 127, cumGoldBeforeWave: 3747, cumGoldAfterWave: 4303 }, { wave: 11, hpScale: 2.9, goldScale: 0.827, groups: [{ enemyId: "enemy_arab_levy", count: 18, interval: 0.85 }, { enemyId: "enemy_abbasid_shield", count: 5, interval: 2.1 }, { enemyId: "enemy_desert_assassin", count: 6, interval: 1.3 }, { enemyId: "enemy_syrian_cleric", count: 2, interval: 5 }], bossId: null, totalWaveHp: 181917, killGold: 481, waveBonus: 135, cumGoldBeforeWave: 4303, cumGoldAfterWave: 4919 }, { wave: 12, hpScale: 3.243, goldScale: 0.848, groups: [{ enemyId: "enemy_crusader_knight", count: 4, interval: 1.8 }, { enemyId: "enemy_wall_catapult", count: 6, interval: 1.2 }, { enemyId: "enemy_abbasid_shield", count: 1, interval: 6 }, { enemyId: "enemy_syrian_cleric", count: 2, interval: 4.5 }], bossId: null, totalWaveHp: 245179, killGold: 429, waveBonus: 143, cumGoldBeforeWave: 4919, cumGoldAfterWave: 5491 }, { wave: 13, hpScale: 3.622, goldScale: 0.87, groups: [{ enemyId: "enemy_abbasid_shield", count: 5, interval: 1.8 }, { enemyId: "enemy_desert_assassin", count: 6, interval: 1.2 }, { enemyId: "enemy_abbasid_shield", count: 1, interval: 6 }, { enemyId: "enemy_syrian_cleric", count: 2, interval: 4.5 }], bossId: null, totalWaveHp: 168540, killGold: 318, waveBonus: 151, cumGoldBeforeWave: 5491, cumGoldAfterWave: 5960 }, { wave: 14, hpScale: 4.037, goldScale: 0.892, groups: [{ enemyId: "enemy_crusader_knight", count: 5, interval: 1.8 }, { enemyId: "enemy_rum_ghazi", count: 6, interval: 1.2 }, { enemyId: "enemy_abbasid_shield", count: 1, interval: 6 }, { enemyId: "enemy_syrian_cleric", count: 2, interval: 4.5 }], bossId: null, totalWaveHp: 148733, killGold: 343, waveBonus: 159, cumGoldBeforeWave: 5960, cumGoldAfterWave: 6462 }] }, { nodeId: 13, name: "\u957F\u6CB3\u8349\u539F", map: "map_east_europe", difficulty: 12, startGold: 1480, totalWaves: 12, goldBeforeFinalWave: 5161, totalStageGold: 5671, waves: [{ wave: 1, hpScale: 1, goldScale: 0.625, groups: [{ enemyId: "enemy_rus_axeman", count: 5, interval: 2.4 }], bossId: null, totalWaveHp: 9300, killGold: 45, waveBonus: 56, cumGoldBeforeWave: 1480, cumGoldAfterWave: 1581 }, { wave: 2, hpScale: 1.145, goldScale: 0.647, groups: [{ enemyId: "enemy_rus_axeman", count: 7, interval: 1.6 }, { enemyId: "enemy_polish_lancer", count: 2, interval: 1.6 }], bossId: null, totalWaveHp: 22877, killGold: 116, waveBonus: 64, cumGoldBeforeWave: 1581, cumGoldAfterWave: 1761 }, { wave: 3, hpScale: 1.29, goldScale: 0.67, groups: [{ enemyId: "enemy_polish_lancer", count: 5, interval: 1.8 }, { enemyId: "enemy_hungarian_xbow", count: 2, interval: 2.2 }], bossId: null, totalWaveHp: 28019, killGold: 145, waveBonus: 72, cumGoldBeforeWave: 1761, cumGoldAfterWave: 1978 }, { wave: 4, hpScale: 1.435, goldScale: 0.692, groups: [{ enemyId: "enemy_rus_axeman", count: 8, interval: 1 }, { enemyId: "enemy_rus_druzhina", count: 1, interval: 1 }], bossId: null, totalWaveHp: 26863, killGold: 102, waveBonus: 80, cumGoldBeforeWave: 1978, cumGoldAfterWave: 2160 }, { wave: 5, hpScale: 1.58, goldScale: 0.714, groups: [{ enemyId: "enemy_lithuanian_wolf", count: 5, interval: 1.4 }, { enemyId: "enemy_polish_lancer", count: 5, interval: 1.1 }], bossId: null, totalWaveHp: 47400, killGold: 225, waveBonus: 88, cumGoldBeforeWave: 2160, cumGoldAfterWave: 2473 }, { wave: 6, hpScale: 1.725, goldScale: 0.737, groups: [{ enemyId: "enemy_rus_druzhina", count: 2, interval: 2.4 }, { enemyId: "enemy_hungarian_xbow", count: 5, interval: 1.4 }], bossId: null, totalWaveHp: 31878, killGold: 128, waveBonus: 96, cumGoldBeforeWave: 2473, cumGoldAfterWave: 2697 }, { wave: 7, hpScale: 1.888, goldScale: 0.759, groups: [{ enemyId: "enemy_rus_axeman", count: 10, interval: 0.85 }, { enemyId: "enemy_rus_druzhina", count: 3, interval: 2.1 }, { enemyId: "enemy_lithuanian_wolf", count: 5, interval: 1.3 }], bossId: null, totalWaveHp: 80655, killGold: 287, waveBonus: 104, cumGoldBeforeWave: 2697, cumGoldAfterWave: 3088 }, { wave: 8, hpScale: 2.087, goldScale: 0.781, groups: [{ enemyId: "enemy_rus_axeman", count: 12, interval: 0.85 }, { enemyId: "enemy_rus_druzhina", count: 3, interval: 2.1 }, { enemyId: "enemy_polish_lancer", count: 8, interval: 0.9 }], bossId: null, totalWaveHp: 128726, killGold: 435, waveBonus: 112, cumGoldBeforeWave: 3088, cumGoldAfterWave: 3635 }, { wave: 9, hpScale: 2.322, goldScale: 0.804, groups: [{ enemyId: "enemy_rus_axeman", count: 14, interval: 0.85 }, { enemyId: "enemy_rus_druzhina", count: 4, interval: 2.1 }, { enemyId: "enemy_lithuanian_wolf", count: 6, interval: 1.3 }], bossId: null, totalWaveHp: 131239, killGold: 410, waveBonus: 120, cumGoldBeforeWave: 3635, cumGoldAfterWave: 4165 }, { wave: 10, hpScale: 2.593, goldScale: 0.826, groups: [{ enemyId: "enemy_rus_druzhina", count: 4, interval: 1.8 }, { enemyId: "enemy_lithuanian_wolf", count: 6, interval: 1.2 }, { enemyId: "enemy_teutonic_warden", count: 1, interval: 6 }], bossId: null, totalWaveHp: 116374, killGold: 308, waveBonus: 128, cumGoldBeforeWave: 4165, cumGoldAfterWave: 4601 }, { wave: 11, hpScale: 2.9, goldScale: 0.848, groups: [{ enemyId: "enemy_rus_druzhina", count: 4, interval: 1.8 }, { enemyId: "enemy_polish_lancer", count: 6, interval: 1.2 }, { enemyId: "enemy_teutonic_warden", count: 2, interval: 6 }], bossId: null, totalWaveHp: 188616, killGold: 424, waveBonus: 136, cumGoldBeforeWave: 4601, cumGoldAfterWave: 5161 }, { wave: 12, hpScale: 3.243, goldScale: 0.871, groups: [{ enemyId: "enemy_rus_druzhina", count: 4, interval: 1.8 }, { enemyId: "enemy_hungarian_xbow", count: 6, interval: 1.2 }, { enemyId: "enemy_teutonic_warden", count: 2, interval: 6 }], bossId: null, totalWaveHp: 185240, killGold: 366, waveBonus: 144, cumGoldBeforeWave: 5161, cumGoldAfterWave: 5671 }] }, { nodeId: 14, name: "\u9ED1\u571F\u5E73\u539F", map: "map_east_europe", difficulty: 14.1, startGold: 1620, totalWaves: 12, goldBeforeFinalWave: 5406, totalStageGold: 5930, waves: [{ wave: 1, hpScale: 1, goldScale: 0.641, groups: [{ enemyId: "enemy_rus_axeman", count: 5, interval: 2.4 }], bossId: null, totalWaveHp: 10928, killGold: 50, waveBonus: 58, cumGoldBeforeWave: 1620, cumGoldAfterWave: 1728 }, { wave: 2, hpScale: 1.145, goldScale: 0.664, groups: [{ enemyId: "enemy_rus_axeman", count: 7, interval: 1.6 }, { enemyId: "enemy_polish_lancer", count: 2, interval: 1.6 }], bossId: null, totalWaveHp: 26881, killGold: 116, waveBonus: 66, cumGoldBeforeWave: 1728, cumGoldAfterWave: 1910 }, { wave: 3, hpScale: 1.29, goldScale: 0.687, groups: [{ enemyId: "enemy_polish_lancer", count: 5, interval: 1.8 }, { enemyId: "enemy_hungarian_xbow", count: 2, interval: 2.2 }], bossId: null, totalWaveHp: 32922, killGold: 150, waveBonus: 74, cumGoldBeforeWave: 1910, cumGoldAfterWave: 2134 }, { wave: 4, hpScale: 1.435, goldScale: 0.71, groups: [{ enemyId: "enemy_rus_axeman", count: 8, interval: 1 }, { enemyId: "enemy_rus_druzhina", count: 1, interval: 1 }], bossId: null, totalWaveHp: 31564, killGold: 111, waveBonus: 82, cumGoldBeforeWave: 2134, cumGoldAfterWave: 2327 }, { wave: 5, hpScale: 1.58, goldScale: 0.733, groups: [{ enemyId: "enemy_lithuanian_wolf", count: 5, interval: 1.4 }, { enemyId: "enemy_polish_lancer", count: 5, interval: 1.1 }], bossId: null, totalWaveHp: 55695, killGold: 235, waveBonus: 90, cumGoldBeforeWave: 2327, cumGoldAfterWave: 2652 }, { wave: 6, hpScale: 1.725, goldScale: 0.756, groups: [{ enemyId: "enemy_rus_druzhina", count: 2, interval: 2.4 }, { enemyId: "enemy_hungarian_xbow", count: 5, interval: 1.4 }], bossId: null, totalWaveHp: 37457, killGold: 133, waveBonus: 98, cumGoldBeforeWave: 2652, cumGoldAfterWave: 2883 }, { wave: 7, hpScale: 1.888, goldScale: 0.779, groups: [{ enemyId: "enemy_rus_axeman", count: 10, interval: 0.85 }, { enemyId: "enemy_rus_druzhina", count: 3, interval: 2.1 }, { enemyId: "enemy_lithuanian_wolf", count: 5, interval: 1.3 }], bossId: null, totalWaveHp: 94770, killGold: 305, waveBonus: 106, cumGoldBeforeWave: 2883, cumGoldAfterWave: 3294 }, { wave: 8, hpScale: 2.087, goldScale: 0.802, groups: [{ enemyId: "enemy_rus_axeman", count: 12, interval: 0.85 }, { enemyId: "enemy_rus_druzhina", count: 3, interval: 2.1 }, { enemyId: "enemy_polish_lancer", count: 8, interval: 0.9 }], bossId: null, totalWaveHp: 151253, killGold: 446, waveBonus: 114, cumGoldBeforeWave: 3294, cumGoldAfterWave: 3854 }, { wave: 9, hpScale: 2.322, goldScale: 0.825, groups: [{ enemyId: "enemy_rus_axeman", count: 14, interval: 0.85 }, { enemyId: "enemy_rus_druzhina", count: 4, interval: 2.1 }, { enemyId: "enemy_lithuanian_wolf", count: 6, interval: 1.3 }], bossId: null, totalWaveHp: 154206, killGold: 410, waveBonus: 122, cumGoldBeforeWave: 3854, cumGoldAfterWave: 4386 }, { wave: 10, hpScale: 2.593, goldScale: 0.848, groups: [{ enemyId: "enemy_rus_druzhina", count: 4, interval: 1.8 }, { enemyId: "enemy_lithuanian_wolf", count: 6, interval: 1.2 }, { enemyId: "enemy_teutonic_warden", count: 1, interval: 6 }], bossId: null, totalWaveHp: 136739, killGold: 320, waveBonus: 130, cumGoldBeforeWave: 4386, cumGoldAfterWave: 4836 }, { wave: 11, hpScale: 2.9, goldScale: 0.87, groups: [{ enemyId: "enemy_rus_druzhina", count: 4, interval: 1.8 }, { enemyId: "enemy_polish_lancer", count: 6, interval: 1.2 }, { enemyId: "enemy_teutonic_warden", count: 2, interval: 6 }], bossId: null, totalWaveHp: 221624, killGold: 432, waveBonus: 138, cumGoldBeforeWave: 4836, cumGoldAfterWave: 5406 }, { wave: 12, hpScale: 3.243, goldScale: 0.893, groups: [{ enemyId: "enemy_rus_druzhina", count: 4, interval: 1.8 }, { enemyId: "enemy_hungarian_xbow", count: 6, interval: 1.2 }, { enemyId: "enemy_teutonic_warden", count: 2, interval: 6 }], bossId: null, totalWaveHp: 217657, killGold: 378, waveBonus: 146, cumGoldBeforeWave: 5406, cumGoldAfterWave: 5930 }] }, { nodeId: 15, name: "\u9ED1\u9E70\u539F\u91CE", map: "map_east_europe", difficulty: 16.6, startGold: 1790, totalWaves: 14, goldBeforeFinalWave: 7080, totalStageGold: 7757, waves: [{ wave: 1, hpScale: 1, goldScale: 0.658, groups: [{ enemyId: "enemy_rus_axeman", count: 5, interval: 2.4 }], bossId: null, totalWaveHp: 12865, killGold: 50, waveBonus: 60, cumGoldBeforeWave: 1790, cumGoldAfterWave: 1900 }, { wave: 2, hpScale: 1.145, goldScale: 0.682, groups: [{ enemyId: "enemy_rus_axeman", count: 7, interval: 1.6 }, { enemyId: "enemy_polish_lancer", count: 2, interval: 1.6 }], bossId: null, totalWaveHp: 31647, killGold: 118, waveBonus: 68, cumGoldBeforeWave: 1900, cumGoldAfterWave: 2086 }, { wave: 3, hpScale: 1.29, goldScale: 0.705, groups: [{ enemyId: "enemy_polish_lancer", count: 5, interval: 1.8 }, { enemyId: "enemy_hungarian_xbow", count: 2, interval: 2.2 }], bossId: null, totalWaveHp: 38759, killGold: 157, waveBonus: 76, cumGoldBeforeWave: 2086, cumGoldAfterWave: 2319 }, { wave: 4, hpScale: 1.435, goldScale: 0.729, groups: [{ enemyId: "enemy_rus_axeman", count: 8, interval: 1 }, { enemyId: "enemy_rus_druzhina", count: 1, interval: 1 }], bossId: null, totalWaveHp: 37161, killGold: 111, waveBonus: 84, cumGoldBeforeWave: 2319, cumGoldAfterWave: 2514 }, { wave: 5, hpScale: 1.58, goldScale: 0.752, groups: [{ enemyId: "enemy_lithuanian_wolf", count: 5, interval: 1.4 }, { enemyId: "enemy_polish_lancer", count: 5, interval: 1.1 }], bossId: null, totalWaveHp: 65570, killGold: 235, waveBonus: 92, cumGoldBeforeWave: 2514, cumGoldAfterWave: 2841 }, { wave: 6, hpScale: 1.725, goldScale: 0.776, groups: [{ enemyId: "enemy_rus_druzhina", count: 2, interval: 2.4 }, { enemyId: "enemy_hungarian_xbow", count: 5, interval: 1.4 }], bossId: null, totalWaveHp: 44098, killGold: 135, waveBonus: 100, cumGoldBeforeWave: 2841, cumGoldAfterWave: 3076 }, { wave: 7, hpScale: 1.888, goldScale: 0.799, groups: [{ enemyId: "enemy_rus_axeman", count: 10, interval: 0.85 }, { enemyId: "enemy_rus_druzhina", count: 3, interval: 2.1 }, { enemyId: "enemy_lithuanian_wolf", count: 5, interval: 1.3 }], bossId: null, totalWaveHp: 111573, killGold: 308, waveBonus: 108, cumGoldBeforeWave: 3076, cumGoldAfterWave: 3492 }, { wave: 8, hpScale: 2.087, goldScale: 0.823, groups: [{ enemyId: "enemy_rus_axeman", count: 12, interval: 0.85 }, { enemyId: "enemy_rus_druzhina", count: 3, interval: 2.1 }, { enemyId: "enemy_polish_lancer", count: 8, interval: 0.9 }], bossId: null, totalWaveHp: 178071, killGold: 454, waveBonus: 116, cumGoldBeforeWave: 3492, cumGoldAfterWave: 4062 }, { wave: 9, hpScale: 2.322, goldScale: 0.846, groups: [{ enemyId: "enemy_rus_axeman", count: 14, interval: 0.85 }, { enemyId: "enemy_rus_druzhina", count: 4, interval: 2.1 }, { enemyId: "enemy_lithuanian_wolf", count: 6, interval: 1.3 }], bossId: null, totalWaveHp: 181548, killGold: 434, waveBonus: 124, cumGoldBeforeWave: 4062, cumGoldAfterWave: 4620 }, { wave: 10, hpScale: 2.593, goldScale: 0.87, groups: [{ enemyId: "enemy_rus_axeman", count: 16, interval: 0.85 }, { enemyId: "enemy_rus_druzhina", count: 4, interval: 2.1 }, { enemyId: "enemy_polish_lancer", count: 9, interval: 0.9 }], bossId: null, totalWaveHp: 274189, killGold: 590, waveBonus: 132, cumGoldBeforeWave: 4620, cumGoldAfterWave: 5342 }, { wave: 11, hpScale: 2.9, goldScale: 0.893, groups: [{ enemyId: "enemy_rus_axeman", count: 18, interval: 0.85 }, { enemyId: "enemy_rus_druzhina", count: 5, interval: 2.1 }, { enemyId: "enemy_lithuanian_wolf", count: 6, interval: 1.3 }], bossId: null, totalWaveHp: 271991, killGold: 529, waveBonus: 140, cumGoldBeforeWave: 5342, cumGoldAfterWave: 6011 }, { wave: 12, hpScale: 3.243, goldScale: 0.917, groups: [{ enemyId: "enemy_rus_druzhina", count: 4, interval: 1.8 }, { enemyId: "enemy_hungarian_xbow", count: 6, interval: 1.2 }, { enemyId: "enemy_teutonic_warden", count: 1, interval: 6 }], bossId: null, totalWaveHp: 191648, killGold: 309, waveBonus: 148, cumGoldBeforeWave: 6011, cumGoldAfterWave: 6468 }, { wave: 13, hpScale: 3.622, goldScale: 0.941, groups: [{ enemyId: "enemy_rus_druzhina", count: 5, interval: 1.8 }, { enemyId: "enemy_lithuanian_wolf", count: 6, interval: 1.2 }, { enemyId: "enemy_teutonic_warden", count: 2, interval: 6 }], bossId: null, totalWaveHp: 316259, killGold: 456, waveBonus: 156, cumGoldBeforeWave: 6468, cumGoldAfterWave: 7080 }, { wave: 14, hpScale: 4.037, goldScale: 0.964, groups: [{ enemyId: "enemy_rus_druzhina", count: 5, interval: 1.8 }, { enemyId: "enemy_polish_lancer", count: 6, interval: 1.2 }, { enemyId: "enemy_teutonic_warden", count: 2, interval: 6 }], bossId: null, totalWaveHp: 384662, killGold: 513, waveBonus: 164, cumGoldBeforeWave: 7080, cumGoldAfterWave: 7757 }] }, { nodeId: 16, name: "\u51B0\u6CB3\u6E21\u53E3", map: "map_east_europe", difficulty: 20, startGold: 2e3, totalWaves: 15, goldBeforeFinalWave: 8496, totalStageGold: 9170, waves: [{ wave: 1, hpScale: 1, goldScale: 0.678, groups: [{ enemyId: "enemy_rus_axeman", count: 5, interval: 2.4 }], bossId: null, totalWaveHp: 15500, killGold: 50, waveBonus: 62, cumGoldBeforeWave: 2e3, cumGoldAfterWave: 2112 }, { wave: 2, hpScale: 1.145, goldScale: 0.703, groups: [{ enemyId: "enemy_rus_axeman", count: 7, interval: 1.6 }, { enemyId: "enemy_polish_lancer", count: 2, interval: 1.6 }], bossId: null, totalWaveHp: 38128, killGold: 127, waveBonus: 70, cumGoldBeforeWave: 2112, cumGoldAfterWave: 2309 }, { wave: 3, hpScale: 1.29, goldScale: 0.727, groups: [{ enemyId: "enemy_polish_lancer", count: 5, interval: 1.8 }, { enemyId: "enemy_hungarian_xbow", count: 2, interval: 2.2 }], bossId: null, totalWaveHp: 46698, killGold: 157, waveBonus: 78, cumGoldBeforeWave: 2309, cumGoldAfterWave: 2544 }, { wave: 4, hpScale: 1.435, goldScale: 0.751, groups: [{ enemyId: "enemy_rus_axeman", count: 8, interval: 1 }, { enemyId: "enemy_rus_druzhina", count: 1, interval: 1 }], bossId: null, totalWaveHp: 44772, killGold: 112, waveBonus: 86, cumGoldBeforeWave: 2544, cumGoldAfterWave: 2742 }, { wave: 5, hpScale: 1.58, goldScale: 0.775, groups: [{ enemyId: "enemy_lithuanian_wolf", count: 5, interval: 1.4 }, { enemyId: "enemy_polish_lancer", count: 5, interval: 1.1 }], bossId: null, totalWaveHp: 79e3, killGold: 245, waveBonus: 94, cumGoldBeforeWave: 2742, cumGoldAfterWave: 3081 }, { wave: 6, hpScale: 1.725, goldScale: 0.799, groups: [{ enemyId: "enemy_rus_druzhina", count: 2, interval: 2.4 }, { enemyId: "enemy_hungarian_xbow", count: 5, interval: 1.4 }], bossId: null, totalWaveHp: 53130, killGold: 142, waveBonus: 102, cumGoldBeforeWave: 3081, cumGoldAfterWave: 3325 }, { wave: 7, hpScale: 1.888, goldScale: 0.824, groups: [{ enemyId: "enemy_rus_axeman", count: 10, interval: 0.85 }, { enemyId: "enemy_rus_druzhina", count: 3, interval: 2.1 }, { enemyId: "enemy_lithuanian_wolf", count: 5, interval: 1.3 }], bossId: null, totalWaveHp: 134426, killGold: 313, waveBonus: 110, cumGoldBeforeWave: 3325, cumGoldAfterWave: 3748 }, { wave: 8, hpScale: 2.087, goldScale: 0.848, groups: [{ enemyId: "enemy_rus_axeman", count: 12, interval: 0.85 }, { enemyId: "enemy_rus_druzhina", count: 3, interval: 2.1 }, { enemyId: "enemy_polish_lancer", count: 8, interval: 0.9 }], bossId: null, totalWaveHp: 214544, killGold: 477, waveBonus: 118, cumGoldBeforeWave: 3748, cumGoldAfterWave: 4343 }, { wave: 9, hpScale: 2.322, goldScale: 0.872, groups: [{ enemyId: "enemy_rus_axeman", count: 14, interval: 0.85 }, { enemyId: "enemy_rus_druzhina", count: 4, interval: 2.1 }, { enemyId: "enemy_lithuanian_wolf", count: 6, interval: 1.3 }], bossId: null, totalWaveHp: 218732, killGold: 438, waveBonus: 126, cumGoldBeforeWave: 4343, cumGoldAfterWave: 4907 }, { wave: 10, hpScale: 2.593, goldScale: 0.896, groups: [{ enemyId: "enemy_rus_axeman", count: 16, interval: 0.85 }, { enemyId: "enemy_rus_druzhina", count: 4, interval: 2.1 }, { enemyId: "enemy_polish_lancer", count: 9, interval: 0.9 }], bossId: null, totalWaveHp: 330348, killGold: 603, waveBonus: 134, cumGoldBeforeWave: 4907, cumGoldAfterWave: 5644 }, { wave: 11, hpScale: 2.9, goldScale: 0.921, groups: [{ enemyId: "enemy_rus_axeman", count: 18, interval: 0.85 }, { enemyId: "enemy_rus_druzhina", count: 5, interval: 2.1 }, { enemyId: "enemy_lithuanian_wolf", count: 6, interval: 1.3 }], bossId: null, totalWaveHp: 327700, killGold: 553, waveBonus: 142, cumGoldBeforeWave: 5644, cumGoldAfterWave: 6339 }, { wave: 12, hpScale: 3.243, goldScale: 0.945, groups: [{ enemyId: "enemy_rus_axeman", count: 20, interval: 0.85 }, { enemyId: "enemy_rus_druzhina", count: 5, interval: 2.1 }, { enemyId: "enemy_polish_lancer", count: 10, interval: 0.9 }], bossId: null, totalWaveHp: 492936, killGold: 760, waveBonus: 150, cumGoldBeforeWave: 6339, cumGoldAfterWave: 7249 }, { wave: 13, hpScale: 3.622, goldScale: 0.969, groups: [{ enemyId: "enemy_rus_druzhina", count: 5, interval: 1.8 }, { enemyId: "enemy_lithuanian_wolf", count: 6, interval: 1.2 }, { enemyId: "enemy_teutonic_warden", count: 1, interval: 6 }], bossId: null, totalWaveHp: 294106, killGold: 395, waveBonus: 158, cumGoldBeforeWave: 7249, cumGoldAfterWave: 7802 }, { wave: 14, hpScale: 4.037, goldScale: 0.993, groups: [{ enemyId: "enemy_rus_druzhina", count: 5, interval: 1.8 }, { enemyId: "enemy_polish_lancer", count: 6, interval: 1.2 }, { enemyId: "enemy_teutonic_warden", count: 2, interval: 6 }], bossId: null, totalWaveHp: 463448, killGold: 528, waveBonus: 166, cumGoldBeforeWave: 7802, cumGoldAfterWave: 8496 }, { wave: 15, hpScale: 4.488, goldScale: 1.017, groups: [{ enemyId: "enemy_teutonic_warden", count: 2, interval: 6 }, { enemyId: "enemy_polish_lancer", count: 6, interval: 2.2 }], bossId: "boss_bela", totalWaveHp: 629206, killGold: 500, waveBonus: 174, cumGoldBeforeWave: 8496, cumGoldAfterWave: 9170 }] }, { nodeId: 17, name: "\u78A7\u6D77\u5F52\u5E06", map: "map_east_europe", difficulty: 23.5, startGold: 2230, totalWaves: 15, goldBeforeFinalWave: 8899, totalStageGold: 9546, waves: [{ wave: 1, hpScale: 1, goldScale: 0.696, groups: [{ enemyId: "enemy_rus_axeman", count: 5, interval: 2.4 }], bossId: null, totalWaveHp: 18212, killGold: 50, waveBonus: 64, cumGoldBeforeWave: 2230, cumGoldAfterWave: 2344 }, { wave: 2, hpScale: 1.145, goldScale: 0.721, groups: [{ enemyId: "enemy_rus_axeman", count: 7, interval: 1.6 }, { enemyId: "enemy_polish_lancer", count: 2, interval: 1.6 }], bossId: null, totalWaveHp: 44801, killGold: 127, waveBonus: 72, cumGoldBeforeWave: 2344, cumGoldAfterWave: 2543 }, { wave: 3, hpScale: 1.29, goldScale: 0.746, groups: [{ enemyId: "enemy_polish_lancer", count: 5, interval: 1.8 }, { enemyId: "enemy_hungarian_xbow", count: 2, interval: 2.2 }], bossId: null, totalWaveHp: 54870, killGold: 162, waveBonus: 80, cumGoldBeforeWave: 2543, cumGoldAfterWave: 2785 }, { wave: 4, hpScale: 1.435, goldScale: 0.771, groups: [{ enemyId: "enemy_rus_axeman", count: 8, interval: 1 }, { enemyId: "enemy_rus_druzhina", count: 1, interval: 1 }], bossId: null, totalWaveHp: 52607, killGold: 121, waveBonus: 88, cumGoldBeforeWave: 2785, cumGoldAfterWave: 2994 }, { wave: 5, hpScale: 1.58, goldScale: 0.795, groups: [{ enemyId: "enemy_lithuanian_wolf", count: 5, interval: 1.4 }, { enemyId: "enemy_polish_lancer", count: 5, interval: 1.1 }], bossId: null, totalWaveHp: 92825, killGold: 250, waveBonus: 96, cumGoldBeforeWave: 2994, cumGoldAfterWave: 3340 }, { wave: 6, hpScale: 1.725, goldScale: 0.82, groups: [{ enemyId: "enemy_rus_druzhina", count: 2, interval: 2.4 }, { enemyId: "enemy_hungarian_xbow", count: 5, interval: 1.4 }], bossId: null, totalWaveHp: 62428, killGold: 142, waveBonus: 104, cumGoldBeforeWave: 3340, cumGoldAfterWave: 3586 }, { wave: 7, hpScale: 1.888, goldScale: 0.845, groups: [{ enemyId: "enemy_rus_axeman", count: 10, interval: 0.85 }, { enemyId: "enemy_rus_druzhina", count: 3, interval: 2.1 }, { enemyId: "enemy_lithuanian_wolf", count: 5, interval: 1.3 }], bossId: null, totalWaveHp: 157950, killGold: 331, waveBonus: 112, cumGoldBeforeWave: 3586, cumGoldAfterWave: 4029 }, { wave: 8, hpScale: 2.087, goldScale: 0.87, groups: [{ enemyId: "enemy_rus_axeman", count: 12, interval: 0.85 }, { enemyId: "enemy_rus_druzhina", count: 3, interval: 2.1 }, { enemyId: "enemy_polish_lancer", count: 8, interval: 0.9 }], bossId: null, totalWaveHp: 252089, killGold: 480, waveBonus: 120, cumGoldBeforeWave: 4029, cumGoldAfterWave: 4629 }, { wave: 9, hpScale: 2.322, goldScale: 0.895, groups: [{ enemyId: "enemy_rus_axeman", count: 14, interval: 0.85 }, { enemyId: "enemy_rus_druzhina", count: 4, interval: 2.1 }, { enemyId: "enemy_lithuanian_wolf", count: 6, interval: 1.3 }], bossId: null, totalWaveHp: 257011, killGold: 448, waveBonus: 128, cumGoldBeforeWave: 4629, cumGoldAfterWave: 5205 }, { wave: 10, hpScale: 2.593, goldScale: 0.92, groups: [{ enemyId: "enemy_rus_axeman", count: 16, interval: 0.85 }, { enemyId: "enemy_rus_druzhina", count: 4, interval: 2.1 }, { enemyId: "enemy_polish_lancer", count: 9, interval: 0.9 }], bossId: null, totalWaveHp: 388159, killGold: 628, waveBonus: 136, cumGoldBeforeWave: 5205, cumGoldAfterWave: 5969 }, { wave: 11, hpScale: 2.9, goldScale: 0.945, groups: [{ enemyId: "enemy_rus_axeman", count: 18, interval: 0.85 }, { enemyId: "enemy_rus_druzhina", count: 5, interval: 2.1 }, { enemyId: "enemy_lithuanian_wolf", count: 6, interval: 1.3 }], bossId: null, totalWaveHp: 385048, killGold: 558, waveBonus: 144, cumGoldBeforeWave: 5969, cumGoldAfterWave: 6671 }, { wave: 12, hpScale: 3.243, goldScale: 0.969, groups: [{ enemyId: "enemy_rus_axeman", count: 20, interval: 0.85 }, { enemyId: "enemy_rus_druzhina", count: 5, interval: 2.1 }, { enemyId: "enemy_polish_lancer", count: 10, interval: 0.9 }], bossId: null, totalWaveHp: 579200, killGold: 795, waveBonus: 152, cumGoldBeforeWave: 6671, cumGoldAfterWave: 7618 }, { wave: 13, hpScale: 3.622, goldScale: 0.994, groups: [{ enemyId: "enemy_rus_druzhina", count: 5, interval: 1.8 }, { enemyId: "enemy_lithuanian_wolf", count: 6, interval: 1.2 }, { enemyId: "enemy_teutonic_warden", count: 1, interval: 6 }], bossId: null, totalWaveHp: 345575, killGold: 408, waveBonus: 160, cumGoldBeforeWave: 7618, cumGoldAfterWave: 8186 }, { wave: 14, hpScale: 4.037, goldScale: 1.019, groups: [{ enemyId: "enemy_rus_druzhina", count: 5, interval: 1.8 }, { enemyId: "enemy_polish_lancer", count: 6, interval: 1.2 }, { enemyId: "enemy_teutonic_warden", count: 2, interval: 6 }], bossId: null, totalWaveHp: 544551, killGold: 545, waveBonus: 168, cumGoldBeforeWave: 8186, cumGoldAfterWave: 8899 }, { wave: 15, hpScale: 4.488, goldScale: 1.044, groups: [{ enemyId: "enemy_rus_druzhina", count: 5, interval: 1.8 }, { enemyId: "enemy_hungarian_xbow", count: 6, interval: 1.2 }, { enemyId: "enemy_teutonic_warden", count: 2, interval: 6 }], bossId: null, totalWaveHp: 535777, killGold: 471, waveBonus: 176, cumGoldBeforeWave: 8899, cumGoldAfterWave: 9546 }] }, { nodeId: 18, name: "\u4E1C\u6E9F\u98CE\u66B4\u6E7E", map: "map_kamikaze", difficulty: 29, startGold: 2530, totalWaves: 15, goldBeforeFinalWave: 10672, totalStageGold: 11607, waves: [{ wave: 1, hpScale: 1, goldScale: 0.72, groups: [{ enemyId: "enemy_kamikaze_samurai", count: 5, interval: 2.4 }], bossId: null, totalWaveHp: 43500, killGold: 120, waveBonus: 67, cumGoldBeforeWave: 2530, cumGoldAfterWave: 2717 }, { wave: 2, hpScale: 1.145, goldScale: 0.746, groups: [{ enemyId: "enemy_kamikaze_samurai", count: 7, interval: 1.6 }, { enemyId: "enemy_wakou_skiff", count: 2, interval: 1.6 }], bossId: null, totalWaveHp: 85669, killGold: 219, waveBonus: 75, cumGoldBeforeWave: 2717, cumGoldAfterWave: 3011 }, { wave: 3, hpScale: 1.29, goldScale: 0.771, groups: [{ enemyId: "enemy_wakou_skiff", count: 5, interval: 1.8 }, { enemyId: "enemy_hungarian_xbow", count: 2, interval: 2.2 }], bossId: null, totalWaveHp: 58360, killGold: 149, waveBonus: 83, cumGoldBeforeWave: 3011, cumGoldAfterWave: 3243 }, { wave: 4, hpScale: 1.435, goldScale: 0.797, groups: [{ enemyId: "enemy_kamikaze_samurai", count: 8, interval: 1 }, { enemyId: "enemy_abbasid_shield", count: 1, interval: 1 }], bossId: null, totalWaveHp: 123680, killGold: 240, waveBonus: 91, cumGoldBeforeWave: 3243, cumGoldAfterWave: 3574 }, { wave: 5, hpScale: 1.58, goldScale: 0.823, groups: [{ enemyId: "enemy_desert_assassin", count: 5, interval: 1.4 }, { enemyId: "enemy_wakou_skiff", count: 5, interval: 1.1 }], bossId: null, totalWaveHp: 81330, killGold: 205, waveBonus: 99, cumGoldBeforeWave: 3574, cumGoldAfterWave: 3878 }, { wave: 6, hpScale: 1.725, goldScale: 0.848, groups: [{ enemyId: "enemy_abbasid_shield", count: 2, interval: 2.4 }, { enemyId: "enemy_hungarian_xbow", count: 5, interval: 1.4 }], bossId: null, totalWaveHp: 102251, killGold: 145, waveBonus: 107, cumGoldBeforeWave: 3878, cumGoldAfterWave: 4130 }, { wave: 7, hpScale: 1.888, goldScale: 0.874, groups: [{ enemyId: "enemy_kamikaze_samurai", count: 10, interval: 0.85 }, { enemyId: "enemy_abbasid_shield", count: 3, interval: 2.1 }, { enemyId: "enemy_desert_assassin", count: 5, interval: 1.3 }], bossId: null, totalWaveHp: 289693, killGold: 463, waveBonus: 115, cumGoldBeforeWave: 4130, cumGoldAfterWave: 4708 }, { wave: 8, hpScale: 2.087, goldScale: 0.9, groups: [{ enemyId: "enemy_kamikaze_samurai", count: 12, interval: 0.85 }, { enemyId: "enemy_abbasid_shield", count: 3, interval: 2.1 }, { enemyId: "enemy_wakou_skiff", count: 8, interval: 0.9 }], bossId: null, totalWaveHp: 437944, killGold: 669, waveBonus: 123, cumGoldBeforeWave: 4708, cumGoldAfterWave: 5500 }, { wave: 9, hpScale: 2.322, goldScale: 0.926, groups: [{ enemyId: "enemy_kamikaze_samurai", count: 14, interval: 0.85 }, { enemyId: "enemy_abbasid_shield", count: 4, interval: 2.1 }, { enemyId: "enemy_desert_assassin", count: 6, interval: 1.3 }], bossId: null, totalWaveHp: 483352, killGold: 660, waveBonus: 131, cumGoldBeforeWave: 5500, cumGoldAfterWave: 6291 }, { wave: 10, hpScale: 2.593, goldScale: 0.951, groups: [{ enemyId: "enemy_kamikaze_samurai", count: 16, interval: 0.85 }, { enemyId: "enemy_abbasid_shield", count: 4, interval: 2.1 }, { enemyId: "enemy_wakou_skiff", count: 9, interval: 0.9 }], bossId: null, totalWaveHp: 695422, killGold: 889, waveBonus: 139, cumGoldBeforeWave: 6291, cumGoldAfterWave: 7319 }, { wave: 11, hpScale: 2.9, goldScale: 0.977, groups: [{ enemyId: "enemy_kamikaze_samurai", count: 18, interval: 0.85 }, { enemyId: "enemy_abbasid_shield", count: 5, interval: 2.1 }, { enemyId: "enemy_desert_assassin", count: 6, interval: 1.3 }], bossId: null, totalWaveHp: 752695, killGold: 859, waveBonus: 147, cumGoldBeforeWave: 7319, cumGoldAfterWave: 8325 }, { wave: 12, hpScale: 3.243, goldScale: 1.003, groups: [{ enemyId: "enemy_kamikaze_samurai", count: 20, interval: 0.85 }, { enemyId: "enemy_abbasid_shield", count: 5, interval: 2.1 }, { enemyId: "enemy_wakou_skiff", count: 10, interval: 0.9 }], bossId: null, totalWaveHp: 1058969, killGold: 1130, waveBonus: 155, cumGoldBeforeWave: 8325, cumGoldAfterWave: 9610 }, { wave: 13, hpScale: 3.622, goldScale: 1.028, groups: [{ enemyId: "enemy_abbasid_shield", count: 5, interval: 1.8 }, { enemyId: "enemy_desert_assassin", count: 6, interval: 1.2 }, { enemyId: "enemy_wakou_skiff", count: 1, interval: 6 }], bossId: null, totalWaveHp: 398094, killGold: 312, waveBonus: 163, cumGoldBeforeWave: 9610, cumGoldAfterWave: 10085 }, { wave: 14, hpScale: 4.037, goldScale: 1.054, groups: [{ enemyId: "enemy_abbasid_shield", count: 5, interval: 1.8 }, { enemyId: "enemy_wakou_skiff", count: 6, interval: 1.2 }, { enemyId: "enemy_wakou_skiff", count: 2, interval: 6 }], bossId: null, totalWaveHp: 559609, killGold: 416, waveBonus: 171, cumGoldBeforeWave: 10085, cumGoldAfterWave: 10672 }, { wave: 15, hpScale: 4.488, goldScale: 1.08, groups: [{ enemyId: "enemy_wakou_skiff", count: 8, interval: 2 }, { enemyId: "enemy_kamikaze_samurai", count: 10, interval: 1.8 }], bossId: "boss_hojo", totalWaveHp: 1160028, killGold: 756, waveBonus: 179, cumGoldBeforeWave: 10672, cumGoldAfterWave: 11607 }] }, { nodeId: 19, name: "\u85E4\u6C5F\u8FF7\u96FE\u6CFD", map: "map_jungle", difficulty: 34, startGold: 2820, totalWaves: 15, goldBeforeFinalWave: 12609, totalStageGold: 13463, waves: [{ wave: 1, hpScale: 1, goldScale: 0.738, groups: [{ enemyId: "enemy_delhi_skirmisher", count: 5, interval: 2.4 }], bossId: null, totalWaveHp: 22100, killGold: 50, waveBonus: 69, cumGoldBeforeWave: 2820, cumGoldAfterWave: 2939 }, { wave: 2, hpScale: 1.145, goldScale: 0.765, groups: [{ enemyId: "enemy_viet_ambusher", count: 7, interval: 1.6 }, { enemyId: "enemy_viet_ambusher", count: 2, interval: 1.6 }], bossId: null, totalWaveHp: 80585, killGold: 207, waveBonus: 77, cumGoldBeforeWave: 2939, cumGoldAfterWave: 3223 }, { wave: 3, hpScale: 1.29, goldScale: 0.791, groups: [{ enemyId: "enemy_viet_ambusher", count: 5, interval: 1.8 }, { enemyId: "enemy_arab_levy", count: 2, interval: 2.2 }], bossId: null, totalWaveHp: 60965, killGold: 140, waveBonus: 85, cumGoldBeforeWave: 3223, cumGoldAfterWave: 3448 }, { wave: 4, hpScale: 1.435, goldScale: 0.818, groups: [{ enemyId: "enemy_delhi_skirmisher", count: 8, interval: 1 }, { enemyId: "enemy_java_war_elephant", count: 1, interval: 1 }], bossId: null, totalWaveHp: 104411, killGold: 166, waveBonus: 93, cumGoldBeforeWave: 3448, cumGoldAfterWave: 3707 }, { wave: 5, hpScale: 1.58, goldScale: 0.844, groups: [{ enemyId: "enemy_viet_ambusher", count: 5, interval: 1.4 }, { enemyId: "enemy_viet_ambusher", count: 5, interval: 1.1 }], bossId: null, totalWaveHp: 123556, killGold: 250, waveBonus: 101, cumGoldBeforeWave: 3707, cumGoldAfterWave: 4058 }, { wave: 6, hpScale: 1.725, goldScale: 0.87, groups: [{ enemyId: "enemy_java_war_elephant", count: 2, interval: 2.4 }, { enemyId: "enemy_arab_levy", count: 5, interval: 1.4 }], bossId: null, totalWaveHp: 164220, killGold: 221, waveBonus: 109, cumGoldBeforeWave: 4058, cumGoldAfterWave: 4388 }, { wave: 7, hpScale: 1.888, goldScale: 0.897, groups: [{ enemyId: "enemy_viet_ambusher", count: 10, interval: 0.85 }, { enemyId: "enemy_java_war_elephant", count: 3, interval: 2.1 }, { enemyId: "enemy_viet_ambusher", count: 5, interval: 1.3 }], bossId: null, totalWaveHp: 433296, killGold: 660, waveBonus: 117, cumGoldBeforeWave: 4388, cumGoldAfterWave: 5165 }, { wave: 8, hpScale: 2.087, goldScale: 0.923, groups: [{ enemyId: "enemy_delhi_skirmisher", count: 12, interval: 0.85 }, { enemyId: "enemy_java_war_elephant", count: 3, interval: 2.1 }, { enemyId: "enemy_viet_ambusher", count: 8, interval: 0.9 }], bossId: null, totalWaveHp: 475419, killGold: 644, waveBonus: 125, cumGoldBeforeWave: 5165, cumGoldAfterWave: 5934 }, { wave: 9, hpScale: 2.322, goldScale: 0.949, groups: [{ enemyId: "enemy_viet_ambusher", count: 14, interval: 0.85 }, { enemyId: "enemy_java_war_elephant", count: 4, interval: 2.1 }, { enemyId: "enemy_viet_ambusher", count: 6, interval: 1.3 }], bossId: null, totalWaveHp: 710532, killGold: 920, waveBonus: 133, cumGoldBeforeWave: 5934, cumGoldAfterWave: 6987 }, { wave: 10, hpScale: 2.593, goldScale: 0.976, groups: [{ enemyId: "enemy_delhi_skirmisher", count: 16, interval: 0.85 }, { enemyId: "enemy_java_war_elephant", count: 4, interval: 2.1 }, { enemyId: "enemy_viet_ambusher", count: 9, interval: 0.9 }], bossId: null, totalWaveHp: 753785, killGold: 857, waveBonus: 141, cumGoldBeforeWave: 6987, cumGoldAfterWave: 7985 }, { wave: 11, hpScale: 2.9, goldScale: 1.002, groups: [{ enemyId: "enemy_viet_ambusher", count: 18, interval: 0.85 }, { enemyId: "enemy_java_war_elephant", count: 5, interval: 2.1 }, { enemyId: "enemy_viet_ambusher", count: 6, interval: 1.3 }], bossId: null, totalWaveHp: 1086572, killGold: 1195, waveBonus: 149, cumGoldBeforeWave: 7985, cumGoldAfterWave: 9329 }, { wave: 12, hpScale: 3.243, goldScale: 1.028, groups: [{ enemyId: "enemy_delhi_skirmisher", count: 20, interval: 0.85 }, { enemyId: "enemy_java_war_elephant", count: 5, interval: 2.1 }, { enemyId: "enemy_viet_ambusher", count: 10, interval: 0.9 }], bossId: null, totalWaveHp: 1146725, killGold: 1080, waveBonus: 157, cumGoldBeforeWave: 9329, cumGoldAfterWave: 10566 }, { wave: 13, hpScale: 3.622, goldScale: 1.055, groups: [{ enemyId: "enemy_java_war_elephant", count: 5, interval: 1.8 }, { enemyId: "enemy_viet_ambusher", count: 6, interval: 1.2 }, { enemyId: "enemy_java_war_elephant", count: 1, interval: 6 }], bossId: null, totalWaveHp: 982721, killGold: 792, waveBonus: 165, cumGoldBeforeWave: 10566, cumGoldAfterWave: 11523 }, { wave: 14, hpScale: 4.037, goldScale: 1.081, groups: [{ enemyId: "enemy_java_war_elephant", count: 5, interval: 1.8 }, { enemyId: "enemy_viet_ambusher", count: 6, interval: 1.2 }, { enemyId: "enemy_java_war_elephant", count: 2, interval: 6 }], bossId: null, totalWaveHp: 1246303, killGold: 913, waveBonus: 173, cumGoldBeforeWave: 11523, cumGoldAfterWave: 12609 }, { wave: 15, hpScale: 4.488, goldScale: 1.108, groups: [{ enemyId: "enemy_java_war_elephant", count: 2, interval: 8 }, { enemyId: "enemy_viet_ambusher", count: 10, interval: 1.8 }], bossId: "boss_viet_java", totalWaveHp: 1329264, killGold: 673, waveBonus: 181, cumGoldBeforeWave: 12609, cumGoldAfterWave: 13463 }] }, { nodeId: 20, name: "\u72EE\u738B\u4E4B\u8C37\xB7\u51B3\u6218", map: "map_ain_jalut", difficulty: 42, startGold: 3330, totalWaves: 18, goldBeforeFinalWave: 17415, totalStageGold: 18434, waves: [{ wave: 1, hpScale: 1, goldScale: 0.764, groups: [{ enemyId: "enemy_arab_levy", count: 5, interval: 2.4 }], bossId: null, totalWaveHp: 25200, killGold: 50, waveBonus: 72, cumGoldBeforeWave: 3330, cumGoldAfterWave: 3452 }, { wave: 2, hpScale: 1.145, goldScale: 0.791, groups: [{ enemyId: "enemy_rum_ghazi", count: 7, interval: 1.6 }, { enemyId: "enemy_mamluk_archer", count: 2, interval: 1.6 }], bossId: null, totalWaveHp: 80310, killGold: 158, waveBonus: 80, cumGoldBeforeWave: 3452, cumGoldAfterWave: 3690 }, { wave: 3, hpScale: 1.29, goldScale: 0.818, groups: [{ enemyId: "enemy_mamluk_archer", count: 5, interval: 1.8 }, { enemyId: "enemy_mamluk_archer", count: 2, interval: 2.2 }], bossId: null, totalWaveHp: 117571, killGold: 217, waveBonus: 88, cumGoldBeforeWave: 3690, cumGoldAfterWave: 3995 }, { wave: 4, hpScale: 1.435, goldScale: 0.846, groups: [{ enemyId: "enemy_arab_levy", count: 8, interval: 1 }, { enemyId: "enemy_mamluk_lancer", count: 1, interval: 1 }], bossId: null, totalWaveHp: 95227, killGold: 154, waveBonus: 96, cumGoldBeforeWave: 3995, cumGoldAfterWave: 4245 }, { wave: 5, hpScale: 1.58, goldScale: 0.873, groups: [{ enemyId: "enemy_desert_assassin", count: 5, interval: 1.4 }, { enemyId: "enemy_mamluk_archer", count: 5, interval: 1.1 }], bossId: null, totalWaveHp: 141015, killGold: 250, waveBonus: 104, cumGoldBeforeWave: 4245, cumGoldAfterWave: 4599 }, { wave: 6, hpScale: 1.725, goldScale: 0.9, groups: [{ enemyId: "enemy_mamluk_lancer", count: 2, interval: 2.4 }, { enemyId: "enemy_mamluk_archer", count: 5, interval: 1.4 }], bossId: null, totalWaveHp: 202136, killGold: 310, waveBonus: 112, cumGoldBeforeWave: 4599, cumGoldAfterWave: 5021 }, { wave: 7, hpScale: 1.888, goldScale: 0.927, groups: [{ enemyId: "enemy_rum_ghazi", count: 10, interval: 0.85 }, { enemyId: "enemy_mamluk_lancer", count: 3, interval: 2.1 }, { enemyId: "enemy_desert_assassin", count: 5, interval: 1.3 }], bossId: null, totalWaveHp: 312030, killGold: 481, waveBonus: 120, cumGoldBeforeWave: 5021, cumGoldAfterWave: 5622 }, { wave: 8, hpScale: 2.087, goldScale: 0.955, groups: [{ enemyId: "enemy_arab_levy", count: 12, interval: 0.85 }, { enemyId: "enemy_mamluk_lancer", count: 3, interval: 2.1 }, { enemyId: "enemy_mamluk_archer", count: 8, interval: 0.9 }, { enemyId: "enemy_syrian_cleric", count: 1, interval: 5 }], bossId: null, totalWaveHp: 525924, killGold: 686, waveBonus: 128, cumGoldBeforeWave: 5622, cumGoldAfterWave: 6436 }, { wave: 9, hpScale: 2.322, goldScale: 0.982, groups: [{ enemyId: "enemy_rum_ghazi", count: 14, interval: 0.85 }, { enemyId: "enemy_mamluk_lancer", count: 4, interval: 2.1 }, { enemyId: "enemy_desert_assassin", count: 6, interval: 1.3 }, { enemyId: "enemy_syrian_cleric", count: 1, interval: 5 }], bossId: null, totalWaveHp: 535407, killGold: 713, waveBonus: 136, cumGoldBeforeWave: 6436, cumGoldAfterWave: 7285 }, { wave: 10, hpScale: 2.593, goldScale: 1.009, groups: [{ enemyId: "enemy_arab_levy", count: 16, interval: 0.85 }, { enemyId: "enemy_mamluk_lancer", count: 4, interval: 2.1 }, { enemyId: "enemy_mamluk_archer", count: 9, interval: 0.9 }, { enemyId: "enemy_syrian_cleric", count: 1, interval: 5 }], bossId: null, totalWaveHp: 806993, killGold: 900, waveBonus: 144, cumGoldBeforeWave: 7285, cumGoldAfterWave: 8329 }, { wave: 11, hpScale: 2.9, goldScale: 1.037, groups: [{ enemyId: "enemy_rum_ghazi", count: 18, interval: 0.85 }, { enemyId: "enemy_mamluk_lancer", count: 5, interval: 2.1 }, { enemyId: "enemy_desert_assassin", count: 6, interval: 1.3 }, { enemyId: "enemy_syrian_cleric", count: 2, interval: 5 }], bossId: null, totalWaveHp: 844074, killGold: 943, waveBonus: 152, cumGoldBeforeWave: 8329, cumGoldAfterWave: 9424 }, { wave: 12, hpScale: 3.243, goldScale: 1.064, groups: [{ enemyId: "enemy_arab_levy", count: 20, interval: 0.85 }, { enemyId: "enemy_mamluk_lancer", count: 5, interval: 2.1 }, { enemyId: "enemy_mamluk_archer", count: 10, interval: 0.9 }, { enemyId: "enemy_syrian_cleric", count: 2, interval: 5 }], bossId: null, totalWaveHp: 1231302, killGold: 1167, waveBonus: 160, cumGoldBeforeWave: 9424, cumGoldAfterWave: 10751 }, { wave: 13, hpScale: 3.622, goldScale: 1.091, groups: [{ enemyId: "enemy_rum_ghazi", count: 22, interval: 0.85 }, { enemyId: "enemy_mamluk_lancer", count: 6, interval: 2.1 }, { enemyId: "enemy_desert_assassin", count: 7, interval: 1.3 }, { enemyId: "enemy_syrian_cleric", count: 2, interval: 5 }], bossId: null, totalWaveHp: 1257305, killGold: 1178, waveBonus: 168, cumGoldBeforeWave: 10751, cumGoldAfterWave: 12097 }, { wave: 14, hpScale: 4.037, goldScale: 1.118, groups: [{ enemyId: "enemy_arab_levy", count: 24, interval: 0.85 }, { enemyId: "enemy_mamluk_lancer", count: 6, interval: 2.1 }, { enemyId: "enemy_mamluk_archer", count: 10, interval: 0.9 }, { enemyId: "enemy_syrian_cleric", count: 2, interval: 5 }], bossId: null, totalWaveHp: 1719278, killGold: 1378, waveBonus: 176, cumGoldBeforeWave: 12097, cumGoldAfterWave: 13651 }, { wave: 15, hpScale: 4.488, goldScale: 1.146, groups: [{ enemyId: "enemy_rum_ghazi", count: 26, interval: 0.85 }, { enemyId: "enemy_mamluk_lancer", count: 7, interval: 2.1 }, { enemyId: "enemy_desert_assassin", count: 7, interval: 1.3 }, { enemyId: "enemy_syrian_cleric", count: 2, interval: 5 }], bossId: null, totalWaveHp: 1787885, killGold: 1408, waveBonus: 184, cumGoldBeforeWave: 13651, cumGoldAfterWave: 15243 }, { wave: 16, hpScale: 4.975, goldScale: 1.173, groups: [{ enemyId: "enemy_mamluk_lancer", count: 5, interval: 1.8 }, { enemyId: "enemy_desert_assassin", count: 6, interval: 1.2 }, { enemyId: "enemy_mamluk_lancer", count: 1, interval: 6 }, { enemyId: "enemy_syrian_cleric", count: 2, interval: 4.5 }], bossId: null, totalWaveHp: 1013407, killGold: 764, waveBonus: 192, cumGoldBeforeWave: 15243, cumGoldAfterWave: 16199 }, { wave: 17, hpScale: 5.498, goldScale: 1.2, groups: [{ enemyId: "enemy_mamluk_lancer", count: 5, interval: 1.8 }, { enemyId: "enemy_mamluk_archer", count: 6, interval: 1.2 }, { enemyId: "enemy_mamluk_lancer", count: 2, interval: 6 }, { enemyId: "enemy_syrian_cleric", count: 2, interval: 4.5 }], bossId: null, totalWaveHp: 1533282, killGold: 1016, waveBonus: 200, cumGoldBeforeWave: 16199, cumGoldAfterWave: 17415 }, { wave: 18, hpScale: 6.057, goldScale: 1.228, groups: [{ enemyId: "enemy_mamluk_lancer", count: 3, interval: 4.5 }, { enemyId: "enemy_mamluk_archer", count: 8, interval: 2 }], bossId: "boss_baibars", totalWaveHp: 2033950, killGold: 811, waveBonus: 208, cumGoldBeforeWave: 17415, cumGoldAfterWave: 18434 }] }] };

// ../data/i18n/display_names.zhCN.json
var display_names_zhCN_default = {
  $schema: {
    \u8BF4\u660E: "\u6E38\u620F\u5185\u663E\u793A\u540D\u6620\u5C04\u8868\uFF08zhCN\uFF09\u3002\u5185\u90E8 ID \u4E3A\u552F\u4E00 key\uFF1B\u4EFB\u4F55\u5408\u89C4\u6539\u540D\u53EA\u6539\u672C\u6587\u4EF6\uFF0C\u4E0D\u6539\u4EE3\u7801\u4E0E\u6570\u503C\u914D\u7F6E\u3002",
    \u67E5\u8BE2\u65B9\u5F0F: "DisplayName(id)\uFF1A\u5148\u67E5 entities/skills/status/terms/ui/env \u5404\u7EC4\u7684\u6241\u5E73 key\uFF0C\u5168\u90E8 miss \u65F6\u56DE\u9000\u5185\u90E8\u540D\u5E76\u5728\u5F00\u53D1\u73AF\u5883\u62A5\u8B66\u3002",
    \u8282\u70B9\u952E\u683C\u5F0F: "node_01 ... node_20\uFF08\u5BF9\u5E94 config nodes.id \u4E0E waves_20_nodes.json nodeId\uFF09\u3002",
    \u7248\u672C: "1.0",
    \u6765\u6E90: "docs/08 \xA72.3 \u6F14\u4E49\u5316\u547D\u540D\u5BF9\u7167\u8868"
  },
  entities: {
    nodes: {
      node_01: "\u82CD\u72FC\u539F\xB7\u6CB3\u6E90\u8425\u5730",
      node_02: "\u91D1\u5E10\u738B\u5EAD",
      node_03: "\u788E\u53F6\u4E03\u5DDD",
      node_04: "\u9EC4\u91D1\u8C37\xB7\u6492\u5170",
      node_05: "\u8D64\u6C99\u8352\u6F20",
      node_06: "\u96EA\u810A\u5C71\u53E3",
      node_07: "\u4E94\u6CB3\u8FB9\u5883",
      node_08: "\u661F\u7130\u9AD8\u539F",
      node_09: "\u5B54\u96C0\u7EFF\u6D32",
      node_10: "\u5343\u5854\u4E4B\u57CE\xB7\u56F4\u57CE",
      node_11: "\u53CC\u9E70\u539F",
      node_12: "\u73AB\u7470\u7EFF\u6D32\xB7\u53CC\u57CE",
      node_13: "\u957F\u6CB3\u8349\u539F",
      node_14: "\u9ED1\u571F\u5E73\u539F",
      node_15: "\u9ED1\u9E70\u539F\u91CE",
      node_16: "\u51B0\u6CB3\u6E21\u53E3",
      node_17: "\u78A7\u6D77\u5F52\u5E06",
      node_18: "\u4E1C\u6E9F\u98CE\u66B4\u6E7E",
      node_19: "\u85E4\u6C5F\u8FF7\u96FE\u6CFD",
      node_20: "\u72EE\u738B\u4E4B\u8C37\xB7\u51B3\u6218"
    },
    maps: {
      map_steppe: "\u82CD\u72FC\u539F",
      map_central_asia: "\u9EC4\u91D1\u8C37\u6C99\u6D77",
      map_west_asia: "\u5343\u5854\u4E4B\u57CE",
      map_east_europe: "\u51B0\u6CB3\u539F\u91CE",
      map_kamikaze: "\u98CE\u66B4\u6D77\u6E7E",
      map_jungle: "\u85E4\u6C5F\u96E8\u6CFD",
      map_ain_jalut: "\u72EE\u738B\u4E4B\u8C37"
    },
    bosses: {
      boss_jalal: "\u94F6\u6C99\u72FC\u4E3B\xB7\u624E\u5170",
      boss_bahadur: "\u938F\u91D1\u8C61\u738B\xB7\u96F7\u5CB3",
      boss_baghdad: "\u5343\u5854\u4E4B\u57CE\xB7\u9EC4\u91D1\u7981\u536B",
      boss_bela: "\u971C\u51A0\u541B\u4E3B\xB7\u8D1D\u6D1B",
      boss_hojo: "\u6CA7\u6E9F\u98CE\u4E3B\xB7\u5317\u6761",
      boss_viet_java: "\u85E4\u6C5F\u96FE\u4E3B & \u96E8\u6797\u8C61\u738B",
      boss_baibars: "\u91D1\u6C99\u72EE\u738B\xB7\u62DC\u5DF4"
    },
    heroes: {
      hero_genghis: "\u82CD\u72FC\u53EF\u6C57\xB7\u94C1\u6728",
      hero_subutai: "\u75BE\u98CE\u7EDF\u5E05\xB7\u901F\u767D",
      hero_hulagu: "\u711A\u708E\u9886\u4E3B\xB7\u65ED\u70C8",
      hero_kublai: "\u9F99\u7EB9\u5927\u5E1D\xB7\u5FFD\u5FC5",
      hero_batu: "\u971C\u5E10\u541B\u4E3B\xB7\u62D4\u90FD",
      hero_chagatai: "\u98D3\u6C99\u6CD5\u738B\xB7\u5BDF\u54C8",
      hero_tolui: "\u865A\u5F71\u8C0B\u4E3B\xB7\u62D6\u96F7",
      hero_guokan: "\u8F70\u96F7\u5C06\u519B\xB7\u90ED\u4F83",
      hero_jebe: "\u7A7F\u6768\u795E\u5C04\xB7\u54F2\u522B",
      hero_jelme: "\u72FC\u7259\u5148\u950B\xB7\u8005\u52D2",
      hero_muqali: "\u938F\u91D1\u592A\u5E08\xB7\u6728\u534E",
      hero_uriyangkhadai: "\u85E4\u6797\u5947\u5C06\xB7\u5140\u826F",
      hero_rum_sultan: "\u53CC\u9E70\u76DF\u4E3B\xB7\u51EF\u970D"
    },
    towers: {
      kesig_archer: "\u602F\u7FBD\u5F13\u8425",
      siege_trebuchet: "\u5DE5\u5175\u6295\u77F3\u8F66",
      ordu_pavilion: "\u91D1\u5E10\u8425\u5E10",
      chagatai_rider: "\u82CD\u539F\u8F7B\u9A91",
      chagatai_antibeast: "\u5357\u5883\u7279\u653B\u8425",
      ilkhan_alchemy: "\u70BC\u91D1\u5DE5\u574A",
      ilkhan_abbasid: "\u661F\u5854\u70AE\u53F0",
      goldenhorde_barracks: "\u91CD\u88C5\u67AA\u9A91\u8425",
      goldenhorde_court: "\u971C\u72FC\u738B\u5EAD"
    },
    branches: {
      kesig_sharpshooter: "\u795E\u5C04\u624B\xB7\u91CD\u5F13",
      kesig_mangudai: "\u66FC\u53E4\u6B79\xB7\u6E38\u9A91",
      trebuchet_counterweight: "\u56DE\u56DE\u70AE\xB7\u5DE8\u77F3",
      trebuchet_thunderbomb: "\u9707\u5929\u96F7\xB7\u706B\u836F",
      ordu_yam_station: "\u9A7F\u7AD9\xB7\u75BE\u98CE\u8425",
      ordu_pasture: "\u65A1\u8033\u6735\u7267\u573A",
      chagatai_composite_cav: "\u590D\u5408\u5F13\u9A91",
      chagatai_javelin: "\u6C99\u6D77\u9556\u9A91",
      chagatai_fireox: "\u706B\u725B\u706B\u7BAD\u9635",
      chagatai_mahout: "\u9A6F\u8C61\u5E08\xB7\u53CD\u5236",
      ilkhan_naphtha: "\u731B\u706B\u6CB9\u67DC",
      ilkhan_poison_mist: "\u661F\u7130\u6BD2\u96FE\u5F39",
      ilkhan_observatory: "\u661F\u8C61\u5854\xB7\u5965\u672F",
      ilkhan_battering_ram: "\u653B\u57CE\u69CC\u8425\u5730",
      gh_heavy_lancer: "\u602F\u859B\u91CD\u9A91",
      gh_rus_infantry: "\u957F\u6CB3\u96C7\u4F63\u6B65\u5175",
      gh_darughachi: "\u738B\u5EAD\u7A0E\u5B98",
      gh_shaman_altar: "\u5DEB\u795D\u796D\u575B\xB7\u8BC5\u5492"
    },
    special_structures: {
      beacon_tower: "\u70FD\u706B\u53F0",
      rum_vassal_camp: "\u53CC\u9E70\u540C\u76DF\u8425"
    },
    enemies: {
      enemy_steppe_scout: "\u82CD\u72FC\u6E38\u54E8",
      enemy_xiliao_foot: "\u94F6\u6C99\u957F\u67AA\u624B",
      enemy_xiliao_archer: "\u94F6\u6C99\u6295\u77F3\u624B",
      enemy_khwarazm_raider: "\u94F6\u6C99\u8F7B\u9A91",
      enemy_khwarazm_heavy: "\u94F6\u6C99\u91CD\u7532\u536B",
      enemy_desert_assassin: "\u6C99\u6D77\u523A\u5BA2",
      enemy_delhi_skirmisher: "\u938F\u91D1\u6563\u5175",
      enemy_delhi_elephant: "\u938F\u91D1\u6218\u8C61",
      enemy_arab_levy: "\u6C99\u6D77\u5F81\u53EC\u5175",
      enemy_rum_ghazi: "\u53CC\u9E70\u6597\u58EB",
      enemy_abbasid_shield: "\u661F\u5854\u76FE\u536B",
      enemy_crusader_knight: "\u767D\u7FBD\u9A91\u58EB",
      enemy_wall_catapult: "\u57CE\u57A3\u6295\u77F3\u8F66",
      enemy_syrian_cleric: "\u661F\u5854\u796D\u53F8",
      enemy_rus_axeman: "\u957F\u6CB3\u65A7\u5175",
      enemy_rus_druzhina: "\u957F\u6CB3\u4EB2\u536B",
      enemy_polish_lancer: "\u9ED1\u9E70\u67AA\u9A91",
      enemy_hungarian_xbow: "\u51B0\u6CB3\u5F29\u624B",
      enemy_lithuanian_wolf: "\u7070\u6797\u72FC\u9A91",
      enemy_teutonic_warden: "\u9ED1\u5CA9\u9A91\u58EB",
      enemy_kamikaze_samurai: "\u4E1C\u6E9F\u6D6A\u5BA2",
      enemy_wakou_skiff: "\u6D77\u4E0A\u5FEB\u8239",
      enemy_viet_ambusher: "\u85E4\u6CFD\u4F0F\u51FB\u8005",
      enemy_java_war_elephant: "\u96E8\u6797\u5DE8\u8C61",
      enemy_mamluk_archer: "\u6C99\u6D77\u7981\u536B\u5F13\u624B",
      enemy_mamluk_lancer: "\u6C99\u6D77\u7981\u536B\u67AA\u9A91"
    },
    factions: {
      yuan: "\u5929\u7A79\u738B\u5EAD",
      chagatai: "\u98D3\u6C99\u6C57\u56FD",
      ilkhan: "\u661F\u7130\u6C57\u56FD",
      goldenhorde: "\u971C\u72FC\u6C57\u56FD",
      special: "\u540C\u76DF\u8BBE\u65BD"
    }
  },
  skills: {
    "skill.ult.hero_genghis": "\u82CD\u72FC\u53F7\u4EE4",
    "skill.ult.hero_subutai": "\u5343\u91CC\u5954\u88AD",
    "skill.ult.hero_hulagu": "\u661F\u5760\u706B\u96E8",
    "skill.ult.hero_kublai": "\u767E\u94F3\u9F50\u9E23\xB7\u6D77\u4E1C\u9752",
    "skill.ult.hero_batu": "\u971C\u5E55\u94C1\u58C1",
    "skill.ult.hero_chagatai": "\u672D\u6492\u5F8B\u4EE4",
    "skill.ult.hero_tolui": "\u8BF1\u654C\u6DF1\u5165",
    "skill.ult.hero_guokan": "\u706B\u836F\u8F70\u9E23",
    "skill.ult.hero_jebe": "\u4E00\u7BAD\u7EDD\u6740",
    "skill.ult.hero_jelme": "\u72FC\u77E2\u9F50\u53D1",
    "skill.ult.hero_muqali": "\u592A\u5E08\u9635\u4EE4",
    "skill.ult.hero_uriyangkhadai": "\u5947\u5175\u6D89\u9669",
    "skill.ult.hero_rum_sultan": "\u53CC\u9E70\u63F4\u519B",
    "skill.ult.boss_hojo": "\u6CA7\u6E9F\u98CE\u66B4",
    "skill.ult.boss_bela": "\u971C\u6676\u65B9\u9635",
    "skill.shield.boss_bela": "\u6676\u58C1\u62A4\u76FE",
    "skill.ult.boss_baibars": "\u72EE\u738B\u7EDD\u547D\u51B2\u950B",
    "skill.retreat.boss_baibars": "\u4F2A\u88C5\u540E\u64A4",
    "skill.stake.boss_viet_java": "\u767D\u85E4\u6697\u6869",
    "skill.storm.boss_bahadur": "\u8C61\u7FA4\u8DF5\u8E0F",
    "skill.wall.boss_baghdad": "\u9EC4\u91D1\u57CE\u58C1"
  },
  status: {
    "status.burn": "\u707C\u70E7",
    "status.poison": "\u6BD2\u96FE\u4FB5\u8680",
    "status.slow": "\u51CF\u901F",
    "status.frost": "\u971C\u51BB",
    "status.stun": "\u7729\u6655",
    "status.fear": "\u6050\u60E7",
    "status.taunt": "\u5632\u8BBD",
    "status.execute": "\u65A9\u6740",
    "status.vulnerable": "\u6613\u4F24",
    "status.shred": "\u7834\u7532",
    "status.break_shield": "\u788E\u76FE",
    "status.stealth": "\u6F5C\u884C",
    "status.reveal": "\u663E\u5F62",
    "status.knockback": "\u51FB\u9000",
    "status.immunity": "\u9738\u4F53",
    "status.dot": "\u6301\u7EED\u4F24\u5BB3",
    "status.heal_block": "\u7981\u7597",
    "status.armor_up": "\u62A4\u7532\u5F3A\u5316",
    "status.speed_up": "\u75BE\u884C",
    "status.freeze": "\u51BB\u7ED3"
  },
  terms: {
    "currency.cattle": "\u725B\u7F8A",
    "currency.silk": "\u4E1D\u7EF8",
    "currency.silver": "\u767D\u94F6",
    "currency.enhstone": "\u5F3A\u5316\u77F3",
    "currency.seal": "\u957F\u751F\u5929\u4E4B\u5370",
    "currency.tribute": "\u6C57\u56FD\u8D21\u54C1",
    "currency.shard": "\u540D\u5C06\u788E\u7247",
    "currency.gold": "\u91D1\u5E01",
    "term.branch": "\u8F6C\u804C",
    "term.relocate": "\u8FC1\u5F99",
    "term.command_cap": "\u519B\u4EE4\u4E0A\u9650",
    "term.prestige": "\u5206\u5C01\u6C57\u56FD",
    "term.endless": "\u65E0\u5C3D\u8BD5\u70BC",
    "term.sweep": "\u626B\u8361",
    "term.star1": "\u4E00\u661F\u5927\u6377",
    "term.star2": "\u4E8C\u661F\u5B8C\u80DC",
    "term.star3": "\u4E09\u661F\u6A2A\u626B",
    "term.slot_t": "\u5854\u4F4D",
    "term.slot_high": "\u9AD8\u5730",
    "term.slot_mob": "\u8425\u5730",
    "term.slot_beacon": "\u70FD\u706B\u4F4D",
    "term.slot_barracks": "\u5175\u8425\u4F4D",
    "term.recruit": "\u62DB\u52DF",
    "term.tech": "\u6C57\u56FD\u79D1\u6280",
    "term.market": "\u6C57\u5EAD\u519B\u5E02",
    "term.daily": "\u65E5\u5E38\u8BD5\u70BC",
    "term.signin": "\u4E03\u65E5\u7B7E\u5230",
    "term.aura": "\u9A7B\u5B88\u5149\u73AF",
    "term.dr": "\u63A7\u5236\u6297\u6027",
    "term.leak": "\u6F0F\u602A",
    "term.wave": "\u6CE2\u6B21",
    "term.difficulty": "\u519B\u60C5\u7B49\u7EA7",
    "tech.tech_y1": "\u82CD\u72FC\u89D2\u5F13\u5DE5\u827A",
    "tech.tech_y2": "\u914D\u91CD\u673A\u68B0\u5B66",
    "tech.tech_y3": "\u9A7F\u9053\u5FEB\u9A6C",
    "tech.tech_c1": "\u98D3\u6C99\u53CC\u978D",
    "tech.tech_c2": "\u706B\u836F\u706B\u7BAD\u6539\u826F",
    "tech.tech_c3": "\u6C99\u6D77\u70FD\u706B\u7F51",
    "tech.tech_i1": "\u661F\u7130\u70BC\u6CB9\u672F",
    "tech.tech_i2": "\u661F\u5854\u661F\u76D8",
    "tech.tech_i3": "\u7834\u57CE\u94C1\u9524",
    "tech.tech_g1": "\u5177\u88C5\u94C1\u9A6C\u94E0",
    "tech.tech_g2": "\u971C\u72FC\u7763\u7A0E\u5F8B",
    "tech.tech_g3": "\u5DEB\u795D\u94DC\u9F13",
    "talent.tal_start_gold": "\u82CD\u539F\u519B\u9700",
    "talent.tal_command_cap": "\u5343\u6237\u6269\u5F20",
    "talent.tal_auto_branch": "\u519B\u5236\u76F4\u5C5E",
    "talent.tal_offline_eff": "\u91D1\u5E10\u9A7F\u7F51",
    "talent.tal_hero_cd": "\u91D1\u724C\u8C03\u4EE4",
    "talent.tal_terrain_resist": "\u56DB\u65B9\u6C34\u571F",
    "talent.tal_base_power": "\u957F\u751F\u5929\u795D\u4F51",
    "talent.tal_seal_gain": "\u5B97\u738B\u5206\u5C01\u6CD5",
    "syn.syn_steppe_storm": "\u82CD\u539F\u98CE\u66B4",
    "syn.syn_imperial_ordnance": "\u5929\u7A79\u70AE\u706B",
    "syn.syn_kipchak_curtain": "\u971C\u72FC\u94C1\u5E55",
    "syn.syn_silk_road": "\u4E1D\u8DEF\u53CC\u8F68",
    "syn.syn_desert_beacon": "\u5927\u6F20\u70FD\u70DF",
    "syn.syn_siege_symphony": "\u7834\u57CE\u534F\u594F",
    "syn.syn_tengri_majesty": "\u957F\u751F\u5929\u4E4B\u5A01",
    "role.\u7EDF\u5E05": "\u7EDF\u5E05",
    "role.\u5947\u88AD": "\u5947\u88AD",
    "role.\u5B88\u5907": "\u5B88\u5907",
    "role.\u5F00\u8352": "\u5F00\u8352",
    "role.\u653B\u57CE": "\u653B\u57CE",
    "role.\u6CD5\u5EA6": "\u6CD5\u5EA6",
    "role.\u72D9\u51FB": "\u72D9\u51FB",
    "role.\u9635\u5730": "\u9635\u5730",
    "role.\u96E8\u6797\u5BF9\u7B56": "\u96E8\u6797\u5BF9\u7B56",
    "role.\u5143\u671D\u706B\u5668": "\u5929\u7A79\u706B\u5668",
    "role.\u9644\u5EB8": "\u540C\u76DF",
    "rarity.SSR": "\u5929\u9A84",
    "rarity.SR": "\u9A81\u5C06",
    "rarity.R": "\u9510\u5352"
  },
  ui: {
    "ui.battle_start": "\u5F00\u6218",
    "ui.battle_next_wave": "\u4E0B\u4E00\u6CE2",
    "ui.speed2": "\u4E8C\u500D\u901F",
    "ui.pause": "\u6682\u505C",
    "ui.auto": "\u81EA\u52A8\u6218\u6597",
    "ui.result_victory": "\u5927\u6377",
    "ui.result_defeat": "\u8D25\u9000",
    "ui.resume": "\u7EED\u6218",
    "ui.exit": "\u64A4\u519B",
    "ui.upgrade": "\u5347\u7EA7",
    "ui.sell": "\u64A4\u9664",
    "ui.respec": "\u91CD\u4FEE",
    "ui.hero_ult": "\u540D\u5C06\u6280",
    "ui.settings": "\u8BBE\u7F6E",
    "ui.atlas": "\u56FE\u9274",
    "ui.world_map": "\u6C57\u56FD\u8206\u56FE",
    "ui.camp": "\u65A1\u8033\u6735\u5927\u5E10",
    "ui.odds_notice": "\u6982\u7387\u516C\u793A"
  },
  env: {
    "env.clear": "\u6674\u539F",
    "env.sandstorm": "\u6C99\u66B4",
    "env.siege_wall": "\u56F4\u57CE\u57CE\u58C1",
    "env.ice_river": "\u51B0\u6CB3\u5C01\u51BB",
    "env.typhoon": "\u98CE\u66B4\u6D77\u51B5",
    "env.jungle_mud": "\u96E8\u6797\u6CE5\u6CBC",
    "env.feigned_retreat": "\u5CE1\u8C37\u4F0F\u51FB"
  }
};

// src/names.js
var FLAT = {};
function flatten(obj, prefix) {
  if (obj == null) return;
  if (typeof obj === "string") {
    if (prefix) FLAT[prefix] = obj;
    return;
  }
  if (typeof obj !== "object") return;
  for (const k of Object.keys(obj)) {
    if (k === "$schema") continue;
    const v = obj[k];
    const key = prefix ? prefix + "." + k : k;
    if (typeof v === "string") {
      FLAT[key] = v;
      if (!FLAT[k]) FLAT[k] = v;
      else if (!prefix) FLAT[k] = v;
    } else if (v && typeof v === "object") {
      flatten(v, key);
    }
  }
}
flatten(display_names_zhCN_default.entities || {}, "");
flatten(display_names_zhCN_default.skills || {}, "");
flatten(display_names_zhCN_default.status || {}, "");
flatten(display_names_zhCN_default.terms || {}, "");
flatten(display_names_zhCN_default.ui || {}, "");
flatten(display_names_zhCN_default.env || {}, "env");
FLAT["boss_viet_java_tran"] = FLAT["boss_viet_java_tran"] || "\u85E4\u6C5F\u96FE\u4E3B";
FLAT["boss_viet_java_raden"] = FLAT["boss_viet_java_raden"] || "\u96E8\u6797\u8C61\u738B";
function DisplayName(id, fallback) {
  if (id == null) return fallback || "";
  const key = String(id);
  const candidates = [key];
  if (/^\d+$/.test(key)) candidates.push("node_" + key.padStart(2, "0"));
  else if (/^N\d+$/i.test(key)) candidates.push("node_" + key.slice(1).padStart(2, "0"));
  else if (/^node_?\d+$/i.test(key) && !FLAT[key]) candidates.push("node_" + key.replace(/\D/g, "").padStart(2, "0"));
  candidates.push("skill.ult." + key, "status." + key, "term." + key, "currency." + key.toLowerCase(), "env." + key);
  for (const c of candidates) {
    if (Object.prototype.hasOwnProperty.call(FLAT, c) && FLAT[c]) return FLAT[c];
    if (Object.prototype.hasOwnProperty.call(runtimeOverride, c) && runtimeOverride[c]) return runtimeOverride[c];
  }
  if (Object.prototype.hasOwnProperty.call(runtimeOverride, key) && runtimeOverride[key]) return runtimeOverride[key];
  return fallback || key;
}
var runtimeOverride = {};
function envName(id) {
  const k = "env." + id;
  return FLAT[k] || DisplayName(id, id);
}
var EXTRA_NAMES = {
  hero_genghis: "\u82CD\u72FC\u53EF\u6C57\xB7\u94C1\u6728",
  hero_subutai: "\u75BE\u98CE\u7EDF\u5E05\xB7\u901F\u767D",
  hero_hulagu: "\u711A\u708E\u9886\u4E3B\xB7\u65ED\u70C8",
  hero_kublai: "\u9F99\u7EB9\u5927\u5E1D\xB7\u5FFD\u5FC5",
  hero_batu: "\u971C\u5E10\u541B\u4E3B\xB7\u62D4\u90FD",
  hero_chagatai: "\u98D3\u6C99\u6CD5\u738B\xB7\u5BDF\u54C8",
  hero_tolui: "\u865A\u5F71\u8C0B\u4E3B\xB7\u62D6\u96F7",
  hero_guokan: "\u8F70\u96F7\u5C06\u519B\xB7\u90ED\u4F83",
  hero_jebe: "\u7A7F\u6768\u795E\u5C04\xB7\u54F2\u522B",
  hero_jelme: "\u72FC\u7259\u5148\u950B\xB7\u8005\u52D2",
  hero_muqali: "\u938F\u91D1\u592A\u5E08\xB7\u6728\u534E",
  hero_uriyangkhadai: "\u85E4\u6797\u5947\u5C06\xB7\u5140\u826F",
  hero_rum_sultan: "\u53CC\u9E70\u76DF\u4E3B\xB7\u51EF\u970D",
  boss_viet_java_tran: "\u85E4\u6C5F\u96FE\u4E3B",
  boss_viet_java_raden: "\u96E8\u6797\u8C61\u738B"
};

// src/data.js
var CFG = game_balance_config_default;
var WAVES = waves_20_nodes_default;
var BASE = CFG.meta.baseConstants;
var towerById = {};
CFG.towers.forEach((t) => {
  towerById[t.id] = t;
});
var specialById = {};
CFG.specialStructures.forEach((s) => {
  specialById[s.id] = s;
});
var heroById = {};
CFG.heroes.forEach((h) => {
  heroById[h.id] = h;
});
var enemyById = {};
CFG.enemies.forEach((e) => {
  enemyById[e.id] = e;
});
var bossById = {};
CFG.bosses.forEach((b) => {
  bossById[b.id] = b;
});
var nodeById = {};
CFG.nodes.forEach((n) => {
  nodeById[n.id] = n;
});
var synById = {};
CFG.synergies.forEach((s) => {
  synById[s.id] = s;
});
var waveNodeById = {};
WAVES.nodes.forEach((n) => {
  waveNodeById[n.nodeId] = n;
});
var mapCfgById = {};
CFG.maps.forEach((m) => {
  mapCfgById[m.id] = m;
});
var MAPS = {
  map_steppe: {
    id: "map_steppe",
    name: "\u82CD\u72FC\u539F",
    env: "clear",
    routeLen: 35,
    ascii: [
      "################",
      "###T......H#####",
      "S....#TM#..#####",
      "##########.#T###",
      "##T........#####",
      "###.#TMT########",
      "###............E",
      "####T###T##H####",
      "################"
    ],
    starts: [[0, 2]],
    ends: [[15, 6]]
  },
  map_central_asia: {
    id: "map_central_asia",
    name: "\u9EC4\u91D1\u8C37\u6C99\u6D77",
    env: "sandstorm",
    routeLen: 33,
    ascii: [
      "################",
      "##T##B###T##B###",
      "S......#......##",
      "###M##.#.##M#.##",
      "###T...H...T#..E",
      "####.#####.#####",
      "##T........#H###",
      "########T###T###",
      "################"
    ],
    starts: [[0, 2]],
    ends: [[15, 4]]
  },
  map_west_asia: {
    id: "map_west_asia",
    name: "\u5343\u5854\u4E4B\u57CE",
    env: "siege_wall",
    routeLen: 18,
    ascii: [
      "######WW########",
      "S....#WW#T...###",
      "###T..=...=#.###",
      "######=H##=H.###",
      "##....=...=....E",
      "#B.#T#=.T#=#T###",
      "S..###WW#T#TM###",
      "####T#WW########",
      "######WW########"
    ],
    starts: [[0, 1], [0, 6]],
    ends: [[15, 4]]
  },
  map_east_europe: {
    id: "map_east_europe",
    name: "\u51B0\u6CB3\u539F\u91CE",
    env: "ice_river",
    routeLen: 24,
    ascii: [
      "######W#########",
      "S....TW#T..#####",
      "##T#..=...######",
      "####.HW##.#H####",
      "###T.#W##......E",
      "####.#W###M#.###",
      "##M..#W####T.###",
      "####.........###",
      "####T#W#T##T####"
    ],
    starts: [[0, 1]],
    ends: [[15, 4]]
  },
  map_kamikaze: {
    id: "map_kamikaze",
    name: "\u98CE\u66B4\u6D77\u6E7E",
    env: "typhoon",
    routeLen: 21,
    ascii: [
      "WWWWWWWWWWWWWWWW",
      "SWWWWWWWWWWWWWWE",
      "##T#H##T##H##T##",
      "################",
      "S....#M##.....##",
      "###T.##H#.#M#.##",
      "####......#T#..E",
      "##T###T###T#####",
      "################"
    ],
    starts: [[0, 1], [0, 4]],
    ends: [[15, 1], [15, 6]],
    waterRouteStart: 0,
    landRouteStart: 1,
    waterRouteEnd: 0,
    landRouteEnd: 1
  },
  map_jungle: {
    id: "map_jungle",
    name: "\u85E4\u6C5F\u96E8\u6CFD",
    env: "jungle_mud",
    routeLen: 23,
    ascii: [
      "################",
      "##B#########B###",
      "S....#WW#....###",
      "##T#.#WW#.#T.###",
      "####.#H##.##...E",
      "###T......#H#T##",
      "#####T##T#######",
      "######T#####T###",
      "################"
    ],
    starts: [[0, 2]],
    ends: [[15, 4]]
  },
  map_ain_jalut: {
    id: "map_ain_jalut",
    name: "\u72EE\u738B\u4E4B\u8C37",
    env: "feigned_retreat",
    routeLen: 32,
    ascii: [
      "################",
      "S.....#T#......#",
      "###M#..H..##M#.#",
      "#TT##.###.#B##.#",
      "####...H....T#.E",
      "###T.#####.#####",
      "####.......#HT##",
      "######T##T######",
      "################"
    ],
    starts: [[0, 1]],
    ends: [[15, 4]]
  }
};
var DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
var MAP_W = 16;
var MAP_H = 9;
function gridOf(mapId) {
  const m = MAPS[mapId];
  const g = [];
  for (let y = 0; y < MAP_H; y++) {
    g.push(m.ascii[y].split(""));
  }
  return g;
}
function buildRoute(mapId, opts = {}) {
  const map = MAPS[mapId];
  const grid = gridOf(mapId);
  const from = opts.from || map.starts[0];
  const to = opts.to || map.ends[0];
  const allowIce = !!opts.allowIce;
  const flying = !!opts.flying;
  const passable = (x, y) => {
    if (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H) return false;
    const c = grid[y][x];
    if (flying) return c === "W" || c === "S" || c === "E";
    if (c === "=") {
      if (map.env === "ice_river") return allowIce;
      return true;
    }
    return c === "." || c === "S" || c === "E";
  };
  const key = (x, y) => y * MAP_W + x;
  const dist2 = new Int16Array(MAP_W * MAP_H).fill(-1);
  const q = [[to[0], to[1]]];
  dist2[key(to[0], to[1])] = 0;
  let head = 0;
  while (head < q.length) {
    const [x, y] = q[head++];
    for (const [dx, dy] of DIRS) {
      const nx = x + dx, ny = y + dy;
      if (!passable(nx, ny)) continue;
      if (dist2[key(nx, ny)] !== -1) continue;
      dist2[key(nx, ny)] = dist2[key(x, y)] + 1;
      q.push([nx, ny]);
    }
  }
  if (dist2[key(from[0], from[1])] < 0) return null;
  const route = [[from[0], from[1]]];
  let cx = from[0], cy = from[1];
  let guard = 0;
  while (!(cx === to[0] && cy === to[1]) && guard++ < 200) {
    let best = null, bestD = dist2[key(cx, cy)];
    for (const [dx, dy] of DIRS) {
      const nx = cx + dx, ny = cy + dy;
      if (!passable(nx, ny)) continue;
      const d = dist2[key(nx, ny)];
      if (d >= 0 && d < bestD) {
        bestD = d;
        best = [nx, ny];
      }
    }
    if (!best) break;
    route.push(best);
    cx = best[0];
    cy = best[1];
  }
  return { route, dist: dist2, from, to, len: route.length - 1 };
}
function mapSlots(mapId) {
  const grid = gridOf(mapId);
  const slots = [];
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const c = grid[y][x];
      if (c === "T" || c === "H" || c === "M" || c === "B") slots.push({ x, y, type: c, key: x + "," + y });
    }
  }
  return slots;
}
function nodeDisplayName(nodeId) {
  return DisplayName("N" + nodeId);
}
function towerArtUrl(baseId, level, branch) {
  if (baseId === "beacon_tower") return "assets/towers/beacon_tower_lv" + (level >= 2 ? 2 : 1) + ".webp";
  if (baseId === "rum_vassal_camp") return "assets/towers/rum_vassal_camp_lv" + Math.min(3, level) + ".webp";
  let assetId = baseId;
  if (level >= 4 && branch) {
    const t = towerById[baseId];
    if (t && t.branches[branch]) assetId = t.branches[branch].id;
  }
  const url = "assets/towers/" + assetId + "_lv" + level + ".webp";
  return url;
}
function enemyArtUrl(defId) {
  return "assets/enemies/" + defId + ".webp";
}
function bossArtUrl(defId, phase) {
  const p = Math.max(1, Math.min(3, phase || 1));
  if (defId === "boss_viet_java_tran") return "assets/bosses/boss_viet_java_tran_piece_p" + Math.min(2, p) + ".webp";
  if (defId === "boss_viet_java_raden") return "assets/bosses/boss_viet_java_raden_piece_p" + Math.min(2, p) + ".webp";
  if (defId === "boss_baibars") return "assets/bosses/boss_baibars_piece_p" + p + ".webp";
  return "assets/bosses/" + defId + "_piece_p" + Math.min(2, p) + ".webp";
}
function bossIconUrl(defId) {
  if (defId === "boss_viet_java") return "assets/bosses/boss_viet_java_tran_icon.webp";
  return "assets/bosses/" + defId + "_icon.webp";
}
function bossPortraitUrl(defId) {
  if (defId === "boss_viet_java") return "assets/bosses/boss_viet_java_tran_portrait.webp";
  return "assets/bosses/" + defId + "_portrait.webp";
}
function heroPortraitUrl(hid) {
  return "assets/heroes/" + hid + "_portrait.webp";
}
function heroIconUrl(hid) {
  return "assets/heroes/" + hid + "_icon.webp";
}
function heroPieceUrl(hid) {
  return "assets/heroes/" + hid + "_piece.webp";
}
var ENV_INFO = {
  clear: { name: envName("clear"), icon: "\u2600", desc: "\u65E0\u8D1F\u9762\u5730\u5F62", color: "#8a6a3a" },
  sandstorm: { name: envName("sandstorm"), icon: "\u224B", desc: "\u6BCF28\u79D2\u6C99\u66B48\u79D2\uFF1A\u65E0\u70FD\u706B\u53F0\u5E87\u62A4\u7684\u5854\u5C04\u7A0B-30%\u3001\u547D\u4E2D-15%", color: "#C9974C" },
  siege_wall: { name: envName("siege_wall"), icon: "\u25A6", desc: "\u53CC\u9053\u57CE\u5899\u63A9\u62A4\uFF1A\u5899\u5185\u62A4\u76FE\u5B88\u519B\u53D735%\u63A9\u4F53\u51CF\u4F24\uFF1B\u7834\u76FE\u540E\u5931\u6548", color: "#8a7a66" },
  ice_river: { name: envName("ice_river"), icon: "\u2744", desc: "\u6BCF24\u79D2\u51B0\u5C0110\u79D2/\u878D\u531614\u79D2\uFF1A\u51B0\u6865\u8FD1\u9053\u5F00\u542F\uFF0C\u878D\u5316\u65F6\u6865\u4E0A\u654C\u4EBA\u53D725%\u6700\u5927\u751F\u547D\u4F24\u5BB3", color: "#A9D2E2" },
  typhoon: { name: envName("typhoon"), icon: "\u{1F300}", desc: "\u6BCF18\u79D2\u98CE\u66B4\uFF1A\u51BB\u7ED3\u6700\u591A2\u5EA7\u58544.5\u79D2\uFF0C\u629B\u7269\u7EBF\u6563\u5C04\u504F\u79FB25%", color: "#D94E2A" },
  jungle_mud: { name: envName("jungle_mud"), icon: "\u2667", desc: "\u975E\u9AD8\u5730\u9A91\u5C04\u5854\u5C04\u7A0B-25%\u3001\u653B\u901F-35%\u3001\u8FC1\u5F99\u51B7\u5374\xD72\uFF1B\u6BCF10\u79D2\u6697\u6869\u5C01\u95011\u5EA7\u8FD1\u6C34\u5854\u4F4D5\u79D2", color: "#5A6B4A" },
  feigned_retreat: { name: envName("feigned_retreat"), icon: "\u265E", desc: "\u91D1\u6C99\u72EE\u738B\u572865%\u8840\u91CF\u4F2A\u88C5\u56DE\u64A4\u5E76\u51C0\u5316\u8D1F\u9762\uFF0C\u968F\u540E\u53D1\u52A8\u7EDD\u547D\u51B2\u950B", color: "#E2B447" }
};
var SYNERGY_LIST = CFG.synergies.map((s) => ({
  id: s.id,
  name: DisplayName("syn." + s.id, EXTRA_NAMES[s.id] || s.name),
  req: s.req,
  effect: s.effect,
  desc: {
    syn_steppe_storm: "\u9A91\u5C04/\u6E38\u9A91\u7C7B\u5854\u22653\uFF1A22%\u6982\u7387\u53CC\u7BAD(\u526F\u7BAD75%)\uFF1B\u5BF9\u9AD8\u901F\u76EE\u6807\u66B4\u4F24+25%",
    syn_imperial_ordnance: "\u6295\u77F3\u22652\u4E14\u70BC\u91D1\u22651\uFF1A\u7206\u70B8\u534A\u5F84+25%\uFF1B\u707C\u70E7\u53E0\u5C42+2\uFF1B\u788E\u76FE+25%",
    syn_kipchak_curtain: "\u53EC\u5524\u5854\u22652\u4E14\u971C\u72FC\u6C57\u5EAD\u22651\uFF1A\u53EC\u5524\u7269\u6297\u6027+15\u3001\u53CD\u4F24+12%\uFF0C\u9635\u4EA1\u62A4\u76FE20%",
    syn_silk_road: "\u8F85\u52A9/\u7ECF\u6D4E\u5854\u22652\u4E14\u8986\u76D6\u22652\u52BF\u529B\uFF1A\u51FB\u6740\u91D1\u5E01+15%\uFF0C\u82F1\u96C4\u5927\u62DBCD-12%",
    syn_desert_beacon: "\u70FD\u706B\u53F0\u22651\u4E14\u795E\u5C04\u624B/\u56DE\u56DE\u70AE\u22651\uFF1A\u89C6\u91CE\u5185\u8FDC\u7A0B\u7269\u7406\u4F24\u5BB3+12%\uFF0C\u663E\u5F62\u76EE\u6807\u66B4\u51FB+10%",
    syn_siege_symphony: "\u653B\u57CE\u69CC/\u56DE\u56DE\u70AE\u22651\u4E14\u731B\u706B\u6CB9\u67DC\u22651\uFF1A\u7834\u76FE\u89E6\u53D130%\u62A4\u76FE\u503C\u771F\u4F24\u6B89\u7206",
    syn_tengri_majesty: "\u4E0A\u9635\u94C1\u6728+\u901F\u767D+\u62D6\u96F7\uFF1A\u5168\u56FE\u66B4\u51FB+15%\uFF0C\u5927\u62DBCD-18%\uFF0C\u5927\u62DB\u547D\u4E2D\u51CF\u76CA\u8FFD\u52A01\u79D2\u5B9A\u8EAB"
  }[s.id] || s.effect
}));
var NODE_BUFFS = {
  1: { text: "\u521D\u59CB\u5C40\u5185\u91D1\u5E01 +30", unlock: "\u89E3\u9501\u81EA\u52A8\u4E0B\u4E00\u6CE2" },
  2: { text: "\u5168\u5854\u5C04\u7A0B +3%", unlock: "\u89E3\u9501\u6728\u534E\u9ECE" },
  3: { text: "\u9A91\u5C04\u7C7B\u653B\u901F +6%", unlock: "\u89E3\u9501\u98D3\u6C99\u6C57\u56FD\u5175\u79CD" },
  4: { text: "\u66B4\u51FB\u7387 +4%", unlock: "\u5F00\u7B2C3\u82F1\u96C4\u4F4D" },
  5: { text: "\u70FD\u706B\u53F0\u89C6\u91CE\u5185\u4F24\u5BB3 +8%", unlock: "" },
  6: { text: "\u767E\u5206\u6BD4\u4F24\u5BB3\u4E0A\u9650 +10%", unlock: "\u89E3\u9501\u5140\u826F" },
  7: { text: "\u5BF9\u5DE8\u578B\u4F24\u5BB3 +12%", unlock: "" },
  8: { text: "\u70BC\u91D1\u4F24\u5BB3 +8%", unlock: "\u89E3\u9501\u90ED\u4F83\u788E\u7247\u4EFB\u52A1" },
  9: { text: "\u707C\u70E7\u6301\u7EED\u65F6\u95F4 +15%", unlock: "\u89E3\u9501\u661F\u7130\u6C57\u56FD\u5175\u79CD" },
  10: { text: "\u6295\u77F3/\u788E\u76FE\u4F24\u5BB3 +15%", unlock: "\u519B\u4EE4\u4E0A\u9650 +1" },
  11: { text: "\u897F\u4E9A\u79BB\u7EBF\u767D\u94F6 +15%", unlock: "\u89E3\u9501\u53CC\u9E70\u540C\u76DF\u8425\u4E0E\u51EF\u970D" },
  12: { text: "\u771F\u5B9E\u4F24\u5BB3 +8%", unlock: "\u62DB\u52DF\u6C60\u5F00\u542F\u5FFD\u5FC5" },
  13: { text: "\u53EC\u5524\u7269\u8840\u91CF +10%", unlock: "\u89E3\u9501\u971C\u72FC\u6C57\u56FD\u5175\u79CD" },
  14: { text: "\u79BB\u7EBF\u725B\u7F8A\u4EA7\u51FA +20%", unlock: "" },
  15: { text: "\u51FB\u6740\u91D1\u5E01\u6389\u843D +8%", unlock: "" },
  16: { text: "\u6050\u60E7/\u51B0\u63A7\u65F6\u957F +12%", unlock: "\u5F00\u7B2C4\u82F1\u96C4\u4F4D" },
  17: { text: "\u519B\u4EE4\u4E0A\u9650 +1 / \u653B\u901F +5%", unlock: "\u89E3\u9501\u957F\u751F\u5929\u8BD5\u70BC\uFF08\u65E0\u5C3D\uFF09" },
  18: { text: "\u5BF9\u7A7A/\u6C34\u519B\u4F24\u5BB3 +20%", unlock: "\u5370\u8BB0\u500D\u7387 +20%" },
  19: { text: "\u6076\u52A3\u5730\u5F62\u51CF\u76CA -20%", unlock: "" },
  20: { text: "\u5168\u5C5E\u6027 +10%", unlock: "\u79F0\u53F7\u300C\u5F81\u670D\u4E16\u754C\u8005\u300D/ \u5370\u8BB0\u500D\u7387 +35%" }
};

// src/douyin-save-stub.js
var HERO_ULT_NAME = {};
CFG.heroes.forEach((h) => {
  HERO_ULT_NAME[h.id] = DisplayName("skill.ult." + h.id, h.id);
});
function heroUltMult(hid, s) {
  const h = s && s.heroes && s.heroes[hid] ? s.heroes[hid] : { level: 1, stars: 1 };
  return (1 + 0.045 * ((h.level || 1) - 1)) * (1 + 0.08 * ((h.stars || 1) - 1));
}

// src/battle.js
var TICK = 1 / 60;
var clamp = (v, a, b) => Math.max(a, Math.min(b, v));
var d2 = (a, b) => {
  const dx = a.x - b.x, dy = a.y - b.y;
  return dx * dx + dy * dy;
};
var dist = (a, b) => Math.sqrt(d2(a, b));
var DIRS2 = [[1, 0], [0, 1], [-1, 0], [0, -1]];
function mulberry32(seed) {
  let a = seed >>> 0;
  return function() {
    a |= 0;
    a = a + 1831565813 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
var ROLE_START = {
  // 默认目标选择器
  direct_single: "First",
  pierce_line: "First",
  parabolic_aoe: "Cluster",
  chain_arc: "Shielded",
  ground_dot: "Cluster",
  displacement_shot: "First",
  percent_execute: "Strongest",
  summon_block: "First",
  aura_econ: "First"
};
var BattleEngine = class {
  constructor(opts = {}) {
    this.opts = opts;
    this.mode = opts.mode || "main";
    this.isEndless = this.mode === "endless";
    this.autoUlt = opts.autoUlt !== false;
    this.nodeId = opts.nodeId || 1;
    this.node = Object.assign({}, nodeById[this.nodeId]);
    this.waveNode = waveNodeById[this.nodeId];
    this.mapId = opts.mapId || this.node.map;
    this.map = MAPS[this.mapId];
    this.mapCfg = mapCfgById[this.mapId];
    this.meta = opts.meta || {};
    this.buffs = this.meta.buffs || {};
    this.tech = this.meta.tech || {};
    this.talents = this.meta.talents || {};
    this.relics = this.meta.relics || {};
    this.speed = opts.speed || 2;
    this.paused = false;
    this.rng = mulberry32(opts.seed || Date.now() & 2147483647);
    this.time = 0;
    this.wave = 0;
    this.wavesCleared = 0;
    this.phase = "prep";
    this.prepRemain = opts.startWave ? 0 : 14;
    this.gold = opts.gold != null ? opts.gold : this.computeStartGold();
    this.tentHp = BASE.playerBaseHp;
    this.leaked = 0;
    this.uid = 1;
    this.towers = [];
    this.towerMap = {};
    this.enemies = [];
    this.summons = [];
    this.zones = [];
    this.decoys = [];
    this.heroZones = [];
    this.pendingImpacts = [];
    this.events = [];
    this.slots = mapSlots(this.mapId);
    this.slotMap = {};
    this.slots.forEach((s) => {
      this.slotMap[s.key] = s;
    });
    this.commandCap = this.buffs.commandCap || 8;
    this.commandUsed = 0;
    this.wallIntact = true;
    this.iceFrozen = false;
    this.icePhase = "melt";
    this.iceWarn = 0;
    this.iceCycleAt = 14;
    this.typhoonScatterUntil = 0;
    this.typhoonAt = 14;
    this.typhoonWarnUntil = 0;
    this.sandNextAt = 20;
    this.sandActiveUntil = 0;
    this.sandWarnUntil = 0;
    this.jungleStakeAt = 12;
    this.econTimers = {};
    this.synergies = /* @__PURE__ */ new Set();
    this.heroSynergies = /* @__PURE__ */ new Set();
    this.formation = (this.meta.formation || []).slice(0, this.buffs.heroSlots || 2);
    this.heroes = this.formation.map((id) => {
      const hcfg = heroById[id];
      const hs = this.meta.heroState && this.meta.heroState[id] || { level: 1, stars: 1 };
      const ultMult = heroUltMult(id, { heroes: { [id]: hs } });
      const cdMax = hcfg.cd * (1 - (hs.stars >= 2 ? 0.1 : 0) - (this.buffs.heroCdReduce || 0) - 0.12 * (this.hasSynergy("syn_silk_road") ? 1 : 0) - 0.18 * (this.hasHeroSyn("tengri") ? 1 : 0));
      return {
        heroId: id,
        level: hs.level || 1,
        stars: hs.stars || 1,
        ultMult,
        towerUid: null,
        cd: Math.max(4, cdMax * 0.5),
        cdMax: Math.max(6, cdMax),
        auto: this.autoUlt,
        auraScale: hs.stars >= 3 ? 1.25 : 1,
        star3: hs.stars >= 3,
        star5: hs.stars >= 5
      };
    });
    this.toluiStacks = 0;
    this.kublaiWaveGold = 0;
    this.waveGoldKublai = false;
    this.bonusSilver = 0;
    this.currentWaveScales = { hpScale: 1, goldScale: 0.42 };
    this.spawnEvents = [];
    this.spawnIdx = 0;
    this.waveTime = 0;
    this.bossKills = 0;
    this.fatigueMult = 1;
    this.endlessEnvs = [];
    this.stats = { kills: 0, goldEarned: 0, damage: 0, towerDamage: 0, heroDamage: 0, ults: 0, leaks: 0, damageByTower: {} };
    this.envStacks = [];
    this.codexSeen = {};
    this.autoNext = this.buffs.hasAutoNext ? true : opts.autoNext != null ? opts.autoNext : false;
    this.routeCache = {};
    this._statCache = /* @__PURE__ */ new Map();
    this._statCacheAt = -1;
    this.deck = 0;
    this._evSeq = 0;
    this.result = null;
    this.finished = false;
    this.onEnd = null;
    this.pendingEndTimer = 0;
    this.waveLog = [];
    if (opts.wave) {
      this.prepRemain = 0;
      this.wave = Math.max(0, opts.wave - 1);
      this.phase = "prep";
    }
    if (opts.towers) {
      opts.towers.forEach((t) => this._forceBuild(t.defId, t.x, t.y, t.level || 1, t.branch || null, true));
    }
    this.pushEvent({ type: "battleStart", nodeId: this.nodeId, map: this.mapId });
  }
  hasSynergy(id) {
    return this.synergies.has(id);
  }
  hasHeroSyn(id) {
    return this.heroSynergies.has(id);
  }
  computeStartGold() {
    const b = this.buffs;
    let g = this.node.startGold + (b.startGold || 0);
    g += 45 * (this.talents.tal_start_gold || 0);
    if (this.meta.heroState && this.meta.heroState.hero_kublai && this.meta.heroState.hero_kublai.owned && (this.meta.prestigeCount || 0) > 0) g += 120;
    if (this.opts.endlessStartGold) g = this.opts.endlessStartGold;
    return Math.round(g);
  }
  pushEvent(ev) {
    ev.t = this.time;
    ev.seq = ++this._evSeq;
    this.events.push(ev);
    if (this.events.length > 300) this.events.splice(0, this.events.length - 300);
  }
  // ---------- 路径 ----------
  getGroundStartPair(startIdx) {
    if (this.mapId === "map_kamikaze") return { from: this.map.starts[1], to: this.map.ends[1] };
    return { from: this.map.starts[startIdx] || this.map.starts[0], to: this.map.ends[0] };
  }
  getWaterPair() {
    return { from: this.map.starts[0], to: this.map.ends[0] };
  }
  getRoute(startIdx, flying, allowIce) {
    if (this.mapId === "map_kamikaze" && flying) {
      const key2 = "water";
      if (!this.routeCache[key2]) {
        const p = this.getWaterPair();
        this.routeCache[key2] = buildRoute(this.mapId, { from: p.from, to: p.to, flying: true });
      }
      return this.routeCache[key2];
    }
    const pair = this.getGroundStartPair(startIdx);
    const key = "g" + startIdx + (allowIce ? "i" : "n");
    if (!this.routeCache[key]) {
      this.routeCache[key] = buildRoute(this.mapId, { from: pair.from, to: pair.to, allowIce: !!allowIce, flying: false });
    }
    return this.routeCache[key];
  }
  posAt(route, p) {
    if (!route) return { x: 0.5, y: 0.5 };
    const r = route.route;
    const f = clamp(p, 0, r.length - 1);
    const i = Math.min(r.length - 2, Math.floor(f));
    const frac = clamp(f - i, 0, 1);
    const a = r[i], b = r[i + 1];
    return { x: a[0] + 0.5 + (b[0] - a[0]) * frac, y: a[1] + 0.5 + (b[1] - a[1]) * frac };
  }
  // ---------- 波次生成 ----------
  currentWaveSpec(w) {
    if (!this.isEndless) {
      const data = this.waveNode.waves[w - 1];
      return {
        wave: w,
        hpScale: data.hpScale,
        goldScale: data.goldScale,
        groups: data.groups,
        bossId: data.bossId,
        waveBonus: data.waveBonus,
        totalWaves: this.waveNode.totalWaves
      };
    }
    const bossOrder = ["boss_jalal", "boss_bahadur", "boss_baghdad", "boss_bela", "boss_hojo", "boss_viet_java", "boss_baibars"];
    const hpScale = Math.pow(1.12, Math.floor((w - 1) / 5));
    const goldScale = Math.pow(this.node.difficulty, 0.16) * (0.42 + 0.015 * (w - 1));
    const baseIdx = (w - 1) % 4 + 1;
    let groups = [];
    let bossId = null;
    if (w % 5 === 0) {
      bossId = bossOrder[Math.floor(w / 5 - 1) % bossOrder.length];
      const template = this.waveNode.waves[Math.min(this.waveNode.waves.length - 1, 4)];
      groups = template.groups.map((g) => ({ enemyId: g.enemyId, count: g.count, interval: g.interval }));
    } else {
      const template = this.waveNode.waves[Math.min(this.waveNode.waves.length - 1, baseIdx)] || this.waveNode.waves[0];
      groups = template.groups.map((g) => ({ enemyId: g.enemyId, count: g.count + Math.floor((w - 1) / 5), interval: g.interval }));
    }
    return {
      wave: w,
      hpScale,
      goldScale,
      groups,
      bossId,
      waveBonus: Math.round(34 * Math.pow(this.node.difficulty, 0.22) + 8 * w),
      totalWaves: Infinity
    };
  }
  computeSynergies() {
    const s = this.synergies;
    s.clear();
    const hs = this.heroSynergies;
    hs.clear();
    const ts = this.towers.filter((t) => !t.dead);
    const cnt = (pred) => ts.filter(pred).length;
    const hasBase = (id) => ts.some((t) => t.baseId === id);
    const hasBranch = (id) => ts.some((t) => t.level >= 4 && t.branch && towerById[t.baseId].branches[t.branch].id === id);
    const tagsOf = (t) => this.getTowerSpec(t).tags || [];
    const cav = cnt((t) => tagsOf(t).includes("cavalry_archer"));
    const siege = cnt((t) => tagsOf(t).includes("siege"));
    const alch = cnt((t) => tagsOf(t).includes("alchemy"));
    const summon = cnt((t) => tagsOf(t).includes("summon"));
    const supportEcon = cnt((t) => tagsOf(t).includes("support") || tagsOf(t).includes("econ"));
    const factions = new Set(ts.map((t) => t.faction || towerById[t.baseId] && towerById[t.baseId].faction || null).filter(Boolean));
    const beacon = cnt((t) => t.baseId === "beacon_tower");
    if (cav >= 3) s.add("syn_steppe_storm");
    if (siege >= 2 && alch >= 1) s.add("syn_imperial_ordnance");
    if (summon >= 2 && hasBase("goldenhorde_court")) s.add("syn_kipchak_curtain");
    if (supportEcon >= 2 && factions.size >= 2) s.add("syn_silk_road");
    if (beacon >= 1 && (hasBranch("kesig_sharpshooter") || hasBranch("trebuchet_counterweight"))) s.add("syn_desert_beacon");
    if ((hasBranch("ilkhan_battering_ram") || hasBranch("trebuchet_counterweight")) && hasBranch("ilkhan_naphtha")) s.add("syn_siege_symphony");
    const deployed = new Set(this.heroes.filter((h) => h.towerUid).map((h) => h.heroId));
    if (deployed.has("hero_genghis") && deployed.has("hero_subutai") && deployed.has("hero_tolui")) s.add("syn_tengri_majesty");
    const anyDeployed = deployed;
    if (anyDeployed.has("hero_subutai") && anyDeployed.has("hero_jebe")) hs.add("west_pair");
    if (anyDeployed.has("hero_hulagu") && (anyDeployed.has("hero_guokan") || anyDeployed.has("hero_kublai"))) hs.add("firepowder");
    if (anyDeployed.has("hero_jelme") && (anyDeployed.has("hero_jebe") || anyDeployed.has("hero_subutai"))) hs.add("four_dogs");
    if (anyDeployed.has("hero_subutai") && anyDeployed.has("hero_uriyangkhadai")) hs.add("father_son");
    if (anyDeployed.has("hero_genghis") && anyDeployed.has("hero_subutai") && anyDeployed.has("hero_tolui")) hs.add("tengri");
  }
  // ---------- 塔规格与面板 ----------
  getTowerSpec(t) {
    if (t.baseId === "beacon_tower") {
      const sp = specialById.beacon_tower;
      return {
        attackType: "beacon",
        damageType: "none",
        tags: ["beacon", "support"],
        mobile: false,
        dmg: 0,
        interval: 1,
        range: sp.range[t.level - 1],
        crit: 0,
        critMult: 1.6,
        flatPen: 0,
        pctPen: 0,
        shieldMult: 1,
        critAura: sp.critAura[t.level - 1],
        revealsStealth: true,
        countersSandstorm: true
      };
    }
    if (t.baseId === "rum_vassal_camp") {
      const sp = specialById.rum_vassal_camp;
      const lv = sp.levels[t.level - 1];
      return Object.assign({
        attackType: "rum_camp",
        damageType: "physical",
        tags: ["summon", "blocker", "support", "ranged"],
        mobile: false,
        dmg: lv.volleyDmg,
        interval: lv.volleyInterval,
        range: 3.4 + 0.1 * (t.level - 1),
        crit: 0.05,
        critMult: 1.6,
        flatPen: 0,
        pctPen: 0,
        shieldMult: 1,
        aoeTargets: 1
      }, lv);
    }
    const cfg = towerById[t.baseId];
    if (t.level <= 3) {
      const spec2 = cfg.baseLevels[t.level - 1];
      return Object.assign({}, spec2, {
        attackType: cfg.attackType,
        damageType: cfg.damageType,
        tags: cfg.tags,
        mobile: !!cfg.mobile,
        specId: cfg.id
      });
    }
    const br = cfg.branches[t.branch] || cfg.branches.A;
    const spec = br.levels[clamp(t.level - 4, 0, br.levels.length - 1)];
    return Object.assign({}, spec, {
      attackType: br.attackType,
      damageType: br.damageType,
      tags: br.tags,
      mobile: !!br.mobile,
      specId: br.id,
      faction: cfg.faction
    });
  }
  towerDefId(t) {
    if (t.level >= 4 && t.branch && towerById[t.baseId]) return towerById[t.baseId].branches[t.branch].id;
    return t.baseId;
  }
  heroByIdInBattle(id) {
    return this.heroes.find((h) => h.heroId === id);
  }
  heroTower(id) {
    const h = this.heroByIdInBattle(id);
    if (!h || !h.towerUid) return null;
    return this.towerMap[h.towerUid] || null;
  }
  heroOnTower(t) {
    return this.heroes.find((h) => h.towerUid === t.uid) || null;
  }
  getTowerStats(t, force) {
    if (!force && this._statCacheAt === this.time && this._statCache.has(t.uid)) return this._statCache.get(t.uid);
    const b = this.buffs, tech = this.tech;
    const spec = this.getTowerSpec(t);
    const tags = spec.tags || [];
    const isAttack = spec.attackType !== "beacon" && spec.attackType !== "aura_econ" || (spec.dmg || 0) > 0;
    const tc = { x: t.x + 0.5, y: t.y + 0.5 };
    let dmgMult = (b.atkMult || 1) * (this.fatigueMult || 1);
    if (b.allStats) {
    }
    let critAdd = b.critAdd || 0;
    let critMultAdd = 0;
    let atkSpeed = 1;
    let rangeMult = 1 + (b.rangeMult || 0);
    let rangeFlat = 0;
    let shieldMult = spec.shieldMult || 1;
    let armorPierce = 0;
    let flatArmorBreak = 0;
    let pctArmorBreak = 0;
    let extraShots = 0;
    let everyNCrit = 0, everyNExtra = 0, executeThreshold = 0;
    let burnOnHit = null, slowOnHit = null, bleedOnHit = null;
    let stunOnHit = 0, fearOnHit = 0, blindOnHit = false, revealOnHit = 0;
    let critAuraPerTower = 0;
    let terrainResist = 0;
    let beaconProtected = false;
    let beaconBonus = 0;
    let kublaiMissile = 0;
    let hunterMax = spec.hunterMaxBonus || 0;
    let statusPower = 1 + 0.08 * (tech.tech_g3 || 0);
    const isCav = tags.includes("cavalry_archer");
    const isSiege = tags.includes("siege") || tags.includes("gunpowder");
    const isAlchemy = tags.includes("alchemy") || spec.damageType === "alchemy" || spec.damageType === "true" || spec.damageType === "hybrid";
    if (isCav) {
      atkSpeed += (b.cavAtkSpeed || 0) + 0.04 * (tech.tech_y1 || 1 ? tech.tech_y1 || 0 : 0);
    }
    if (isSiege) {
      dmgMult *= 1 + 0.06 * (tech.tech_y2 || 0);
    }
    if (isAlchemy && (spec.damageType === "alchemy" || spec.attackType === "ground_dot" || spec.damageType === "true" || spec.damageType === "hybrid")) {
      dmgMult *= 1 + (b.alchemyDmg || 0) + 0.07 * (tech.tech_i1 || 0) * (spec.attackType === "ground_dot" || spec.burnDps || spec.dotDps ? 1 : 0);
    }
    if (spec.damageType === "true") dmgMult *= 1 + (b.trueDmg || 0);
    if (isAttack) critAdd += 0.02 * (tech.tech_i2 || 0);
    if (isSiege) shieldMult *= 1 + 0.15 * (b.siegeShieldDmg || 0) / 0.15 * 0 + 0;
    if (b.siegeShieldDmg && (isSiege || tags.includes("shield_breaker"))) shieldMult *= 1 + b.siegeShieldDmg;
    shieldMult *= 1 + 0.1 * (tech.tech_i3 || 0);
    for (const h of this.heroes) {
      const ht = this.towerMap[h.towerUid];
      if (!ht) continue;
      const sc = h.auraScale || 1;
      const hc = { x: ht.x + 0.5, y: ht.y + 0.5 };
      const d = Math.sqrt(d2(tc, hc));
      switch (h.heroId) {
        case "hero_genghis":
          dmgMult *= 1 + 0.22 * sc * (1 + (b.allStats || 0));
          rangeMult *= 1 + 0.08 * sc;
          break;
        case "hero_hulagu":
          if (isSiege || isAlchemy) dmgMult *= 1 + 0.3 * sc;
          if (isSiege || isAlchemy || spec.attackType === "percent_execute") shieldMult *= 1 + 0.6 * sc;
          break;
        case "hero_kublai":
          if (d <= 2.5 && isSiege) {
            armorPierce += 0.3;
            kublaiMissile = 0.45 * sc;
          }
          break;
        case "hero_chagatai":
          if (d <= 2.4) {
            critAdd += 0.14 * sc;
            critMultAdd += 0.25 * sc;
          }
          break;
        case "hero_subutai":
          if (isCav && d <= 2.2) atkSpeed += 0.4 * sc;
          break;
        case "hero_guokan":
          if (isSiege && d <= 2) {
            atkSpeed += 0.28 * sc;
            pctArmorBreak = Math.max(pctArmorBreak, 0.22 * Math.min(1.5, sc));
          }
          break;
        case "hero_jebe":
          if (h.towerUid === t.uid) {
            rangeFlat += 1.2;
            executeThreshold = Math.max(executeThreshold, 0.15);
          }
          break;
        case "hero_jelme":
          if (h.towerUid === t.uid && (isCav || tags.includes("ranged"))) {
            atkSpeed += 0.22 * sc;
            critAdd += 0.08 * sc;
            everyNExtra = 5;
          }
          break;
        case "hero_muqali":
          if (d <= 2.2) dmgMult *= 1 + 0.15 * sc;
          break;
        case "hero_uriyangkhadai":
          if (d <= 2.2) terrainResist = Math.max(terrainResist, 0.6);
          break;
        case "hero_rum_sultan":
          if (this.mapId === "map_west_asia" && isAttack) dmgMult *= 1 + 0.25 * sc;
          break;
        case "hero_batu":
          if (tags.includes("summon")) dmgMult *= 1;
          break;
      }
    }
    if (this.toluiStacks > 0) atkSpeed += this.toluiStacks * 0.025;
    let auraSpeed = 0, auraRange = 0, auraHeroCd = 0;
    for (const o of this.towers) {
      if (o === t || o.dead || !o.built) continue;
      const os = this.getTowerSpec(o);
      const oc = { x: o.x + 0.5, y: o.y + 0.5 };
      const d = Math.sqrt(d2(tc, oc));
      if (o.baseId === "beacon_tower") {
        if (d <= os.range) {
          beaconProtected = true;
          critAdd += os.critAura || 0;
          beaconBonus = b.beaconVisionDmg || 0;
        }
        continue;
      }
      if (os.attackType === "aura_econ") {
        if (d <= (os.range || 0) + 0.43) {
          if (os.atkSpeedAura) auraSpeed = Math.max(auraSpeed, os.atkSpeedAura);
          if (os.rangeAura) auraRange = Math.max(auraRange, os.rangeAura);
          if (os.heroCdReduce) auraHeroCd = Math.max(auraHeroCd, os.heroCdReduce);
        }
      }
      if (o.level >= 4 && o.branch === "A" && o.baseId === "ilkhan_abbasid") {
        let near = 0;
        for (const q of this.towers) if (q !== o && !q.dead && q.built && dist({ x: q.x + 0.5, y: q.y + 0.5 }, oc) <= 2.2) near++;
        if (d <= 2.2 || o === t) critAdd += (os.critAuraPerTower || 0) * Math.min(5, near - 1 >= 0 ? near - 1 : 0);
      }
    }
    atkSpeed += auraSpeed;
    rangeMult *= 1 + auraRange;
    if (this.hasSynergy("syn_tengri_majesty")) critAdd += 0.15;
    if (this.hasSynergy("syn_desert_beacon") && beaconProtected) {
    }
    if (this.hasSynergy("syn_imperial_ordnance")) shieldMult *= 1 + 0.25;
    if (this.hasSynergy("syn_steppe_storm") && isCav && spec.attackType === "direct_single") {
    }
    if (this.hasHeroSyn("west_pair") && isCav) rangeFlat += 0.5;
    if (t.slotType === "H" && isAttack) rangeFlat += 0.5;
    if (t.slotType === "M" && spec.mobile) atkSpeed += 0.12;
    if (this.map.env === "jungle_mud" && isCav && t.slotType !== "H") {
      const resist = clamp(Math.max(terrainResist, b.terrainPenalty || 0, this.hasHeroSyn("father_son") ? 0.5 : 0), 0, 0.85);
      rangeMult *= 1 - 0.25 * (1 - resist);
      atkSpeed *= 1 - 0.35 * (1 - resist);
    }
    if (this.hasEndlessEnv("sandstorm")) {
    }
    const sandActive = this.time < this.sandActiveUntil || this.hasEndlessEnv("sandstorm");
    let sandPenalty = false;
    if (sandActive && !beaconProtected && isAttack && this.map.env === "sandstorm" || sandActive && !beaconProtected && isAttack && this.hasEndlessEnv("sandstorm")) {
      sandPenalty = true;
      rangeMult *= 0.7;
      dmgMult *= 0.85;
    }
    if (this.hasEndlessEnv("jungle_mud") && isCav && t.slotType !== "H") {
      rangeMult *= 0.85;
      atkSpeed *= 0.8;
    }
    let range = (spec.range || 0) * rangeMult + rangeFlat;
    let interval = (spec.interval || 1) / Math.max(0.2, atkSpeed);
    let critChance = clamp((spec.crit || 0) + critAdd, 0, 0.9);
    const dmgType = spec.damageType || "physical";
    const stats = {
      dmg: spec.dmg || 0,
      damageType: dmgType,
      dmgMult,
      crit: critChance,
      critMult: (spec.critMult || 1.6) + critMultAdd,
      flatPen: spec.flatPen || 0,
      pctPen: (spec.pctPen || 0) + armorPierce + pctArmorBreak,
      shieldMult,
      aoeRadius: (spec.aoeRadius || 0) * (this.hasSynergy("syn_imperial_ordnance") ? 1.25 : 1),
      pierceMax: spec.pierceMax || 1,
      chainTargets: spec.chainTargets || 2,
      attackType: spec.attackType,
      tags,
      mobile: !!spec.mobile,
      range,
      interval,
      atkSpeed,
      critAdd,
      rangeFlat,
      executeThreshold,
      everyNCrit,
      everyNExtra,
      extraShots,
      kublaiMissile,
      burnOnHit,
      slowOnHit,
      bleedOnHit,
      stunOnHit,
      fearOnHit,
      blindOnHit,
      revealOnHit,
      beaconProtected,
      beaconBonus,
      sandPenalty,
      statusPower,
      heroCdReduce: (b.heroCdReduce || 0) + auraHeroCd + (this.hasSynergy("syn_silk_road") ? 0.12 : 0),
      spec,
      faction: spec.faction || towerById[t.baseId] && towerById[t.baseId].faction || "special",
      hunterMax,
      percentHp: spec.pctHp || 0,
      bossPctCap: spec.bossPctCap || 0,
      giantBonus: spec.giantBonus || 0,
      antiAirBonus: spec.antiAirBonus || 0,
      alchemyPierce: spec.alchemyPierce || 0,
      armorBreakPct: spec.armorBreakPct || 0,
      maxBurnStacks: (spec.maxStacks || 2) + (this.hasSynergy("syn_imperial_ordnance") ? 2 : 0),
      dotDps: spec.dotDps || 0,
      dotDur: spec.dotDur || 0,
      trueRatio: spec.trueRatio,
      dmgDps: spec.dps,
      stunSec: spec.stunSec || 0,
      fearSec: spec.fearSec || 0,
      knockbackEvery: spec.knockbackEvery || 0,
      knockbackDist: spec.knockbackDist || 0,
      slow: spec.slow || 0,
      bleedDps: spec.bleedDps || 0,
      alchemyVuln: spec.alchemyVuln || 0,
      blind: !!spec.blind,
      atkSpeedMult: atkSpeed,
      rangeMult,
      wallBonus: spec.tags && spec.tags.includes("shield_breaker") ? 1 : 0,
      isAttack,
      dmgBase: spec.dmg || 0
    };
    if (this._statCacheAt !== this.time) {
      this._statCache.clear();
      this._statCacheAt = this.time;
    }
    this._statCache.set(t.uid, stats);
    return stats;
  }
  // ---------- 建造 / 升级 / 出售 / 迁徙 / 洗点 ----------
  unlockedBaseTowers() {
    const arr = [];
    const meta = this.meta;
    for (const t of CFG.towers) {
      if (!meta.factionUnlocked || meta.factionUnlocked[t.faction] !== false) arr.push(t.id);
      else if (t.faction === "chagatai" && meta.chagataiUnlocked) arr.push(t.id);
      else if (t.faction === "ilkhan" && meta.ilkhanUnlocked) arr.push(t.id);
      else if (t.faction === "goldenhorde" && meta.goldenhordeUnlocked) arr.push(t.id);
    }
    if (this.meta.rumUnlocked) arr.push("rum_vassal_camp");
    return arr;
  }
  canBuildOnSlot(slot, defId) {
    if (!slot) return false;
    const occ = this.towers.find((t) => t.x === slot.x && t.y === slot.y && !t.dead);
    if (occ) return false;
    if (slot.type === "B") return defId === "beacon_tower";
    if (defId === "beacon_tower") return false;
    if (defId === "rum_vassal_camp") return !!this.meta.rumUnlocked;
    const base = towerById[defId];
    if (!base) return false;
    if (base.faction === "chagatai" && !this.meta.chagataiUnlocked && !this.meta.factionUnlocked) return false;
    if (base.faction === "ilkhan" && !this.meta.ilkhanUnlocked && !this.meta.factionUnlocked) return false;
    if (base.faction === "goldenhorde" && !this.meta.goldenhordeUnlocked && !this.meta.factionUnlocked) return false;
    return true;
  }
  buildCost(defId) {
    if (defId === "beacon_tower") return specialById.beacon_tower.costLv1;
    let cost;
    if (defId === "rum_vassal_camp") cost = specialById.rum_vassal_camp.costLv1;
    else cost = towerById[defId].c1;
    if (defId === "rum_vassal_camp" && this.mapId === "map_west_asia") cost *= 1 - specialById.rum_vassal_camp.westAsiaDiscount;
    return Math.round(cost);
  }
  upgradeCost(t, targetLevel) {
    const lv = targetLevel || t.level + 1;
    let cost;
    if (t.baseId === "beacon_tower") cost = lv === 2 ? specialById.beacon_tower.upgradeCostLv2 : 0;
    else if (t.baseId === "rum_vassal_camp") cost = specialById.rum_vassal_camp.upgradeCosts[lv - 2] || 0;
    else cost = towerById[t.baseId].c1 * BASE.levelCostMultipliers[lv - 1];
    if (lv <= 3 && (this.talents.tal_auto_branch || 0) > 0 && t.baseId !== "beacon_tower" && t.baseId !== "rum_vassal_camp") cost *= 1 - 0.12 * this.talents.tal_auto_branch;
    if (t.baseId === "rum_vassal_camp" && this.mapId === "map_west_asia") cost *= 1 - specialById.rum_vassal_camp.westAsiaDiscount;
    return Math.round(cost);
  }
  buildTower(defId, x, y) {
    const slot = this.slotMap[x + "," + y];
    if (!this.canBuildOnSlot(slot, defId)) return { error: "slot" };
    const cost = this.buildCost(defId);
    if (this.gold < cost) return { error: "gold" };
    const noCap = defId === "beacon_tower";
    if (!noCap && this.commandUsed >= this.commandCap) return { error: "cap" };
    return this._forceBuild(defId, x, y, 1, null, false, cost);
  }
  _forceBuild(defId, x, y, level, branch, free, costOverride, silent) {
    const slot = this.slotMap[x + "," + y];
    if (!slot) return { error: "slot" };
    if (!towerById[defId] && !specialById[defId]) return { error: "def" };
    if (slot.type === "B" && defId !== "beacon_tower") return { error: "slot" };
    if (slot.type !== "B" && defId === "beacon_tower") return { error: "slot" };
    if (this.towers.some((t2) => t2.x === x && t2.y === y && !t2.dead)) return { error: "occupied" };
    const cost = costOverride != null ? costOverride : this.buildCost(defId);
    if (!free && this.gold < cost) return { error: "gold" };
    if (!free && defId !== "beacon_tower" && this.commandUsed >= this.commandCap) return { error: "cap" };
    if (!free) this.gold -= cost;
    const base = defId !== "beacon_tower" && defId !== "rum_vassal_camp" ? towerById[defId] : null;
    const spec0 = defId === "beacon_tower" || defId === "rum_vassal_camp" ? null : base;
    let atk = "First";
    if (base) atk = ROLE_START[base.attackType] || "First";
    if (defId === "rum_vassal_camp") atk = "First";
    if (defId === "beacon_tower") atk = "First";
    const t = {
      uid: "t" + this.uid++,
      baseId: defId,
      level: level || 1,
      branch: branch || null,
      x,
      y,
      slotType: slot.type,
      invested: cost,
      targetSelector: atk,
      cooldown: 0.1,
      atkCount: 0,
      frozen: 0,
      relocateCd: 0,
      relocateStun: 0,
      summonCd: 0,
      volleyCd: 0,
      roarCd: 9,
      taxCount: 0,
      econTimer: 0,
      pulseTimer: 0,
      heroId: null,
      built: true,
      dead: false,
      atkSlowT: 0,
      atkSlowMult: 1,
      summonRespawnCd: 0,
      courtTimer: 0,
      daruTimer: 0,
      rumCd: 0,
      starter: 0
    };
    this.towers.push(t);
    this.towerMap[t.uid] = t;
    if (defId !== "beacon_tower") this.commandUsed++;
    const freeHero = this.heroes.find((h) => !h.towerUid);
    if (freeHero) {
      freeHero.towerUid = t.uid;
      t.heroId = freeHero.heroId;
    }
    this.computeSynergies();
    this._statCacheAt = -1;
    this.pushEvent({ type: "build", towerUid: t.uid, x, y, defId, level: t.level, branch: t.branch, free: !!free });
    return { tower: t };
  }
  upgradeTower(uid) {
    const t = this.towerMap[uid];
    if (!t || t.dead) return { error: "none" };
    const maxLv = t.baseId === "beacon_tower" ? 2 : t.baseId === "rum_vassal_camp" ? 3 : 6;
    if (t.level >= maxLv) return { error: "max" };
    if (t.level === 3 && t.baseId !== "beacon_tower" && t.baseId !== "rum_vassal_camp") return { error: "branch" };
    const cost = this.upgradeCost(t, t.level + 1);
    if (this.gold < cost) return { error: "gold" };
    this.gold -= cost;
    t.invested += cost;
    t.level += 1;
    if (t.level >= 4 && t.baseId !== "beacon_tower" && t.baseId !== "rum_vassal_camp" && !t.branch) {
      t.level -= 1;
      this.gold += cost;
      t.invested -= cost;
      return { error: "branch" };
    }
    this.computeSynergies();
    this._statCacheAt = -1;
    this.pushEvent({ type: "upgrade", towerUid: uid, level: t.level, x: t.x, y: t.y });
    return { ok: true, level: t.level, cost };
  }
  chooseBranch(uid, branch) {
    const t = this.towerMap[uid];
    if (!t || t.dead || t.level !== 3 || branch !== "A" && branch !== "B") return { error: "branch" };
    if (t.baseId === "beacon_tower" || t.baseId === "rum_vassal_camp") return { error: "branch" };
    const cost = this.upgradeCost(t, 4);
    if (this.gold < cost) return { error: "gold" };
    this.gold -= cost;
    t.invested += cost;
    t.level = 4;
    t.branch = branch;
    this.computeSynergies();
    this._statCacheAt = -1;
    this.pushEvent({ type: "branch", towerUid: uid, branch, x: t.x, y: t.y, name: this.towerDefId(t) });
    return { ok: true, cost };
  }
  sellValue(t) {
    const rate = t.level >= 4 ? BASE.sellRefundAdvanced : BASE.sellRefundBase;
    return Math.floor(t.invested * rate);
  }
  sellTower(uid) {
    const t = this.towerMap[uid];
    if (!t || t.dead) return { error: "none" };
    if (this.phase === "combat" && this.currentWaveHasBoss()) return { error: "boss" };
    const refund = this.sellValue(t);
    this.gold += refund;
    t.dead = true;
    if (t.baseId !== "beacon_tower") this.commandUsed = Math.max(0, this.commandUsed - 1);
    const h = this.heroOnTower(t);
    if (h) {
      h.towerUid = null;
      h.cd = Math.min(h.cd, 0);
    }
    this.summons = this.summons.filter((s) => {
      if (s.towerUid === uid) {
        s.alive = false;
      }
      return s.towerUid !== uid;
    });
    this.computeSynergies();
    this._statCacheAt = -1;
    this.pushEvent({ type: "sell", towerUid: uid, x: t.x, y: t.y, refund });
    return { ok: true, refund };
  }
  respecBranch(uid) {
    const t = this.towerMap[uid];
    if (!t || t.dead || t.level < 4 || !t.branch) return { error: "respec" };
    if (this.phase === "combat" && this.currentWaveHasBoss()) return { error: "boss" };
    const lv4cost = this.upgradeCost(t, 4);
    let lv5cost = 0, lv6cost = 0;
    if (t.level >= 5) lv5cost = this.upgradeCost(Object.assign({}, t, { level: 4 }), 5);
    if (t.level >= 6) lv6cost = this.upgradeCost(Object.assign({}, t, { level: 5 }), 6);
    const spent = lv4cost + lv5cost + lv6cost;
    const refund = Math.floor(spent * BASE.respecBranchRefund);
    const c1 = towerById[t.baseId].c1;
    const lv4base = c1 * BASE.levelCostMultipliers[3];
    const lv5base = c1 * BASE.levelCostMultipliers[4];
    const lv6base = c1 * BASE.levelCostMultipliers[5];
    const actualSpent = lv4base + (t.level >= 5 ? lv5base : 0) + (t.level >= 6 ? lv6base : 0);
    const actualRefund = Math.floor(actualSpent * BASE.respecBranchRefund);
    this.gold += actualRefund;
    t.invested -= actualSpent;
    t.level = 3;
    t.branch = null;
    this.computeSynergies();
    this._statCacheAt = -1;
    this.pushEvent({ type: "respec", towerUid: uid, refund: actualRefund, x: t.x, y: t.y });
    return { ok: true, refund: actualRefund };
  }
  canMoveTower(t, toX, toY) {
    if (!t || t.dead) return { error: "none" };
    const spec = this.getTowerSpec(t);
    if (!spec.mobile) return { error: "immobile" };
    if (t.relocateCd > 0) return { error: "cd" };
    const slot = this.slotMap[toX + "," + toY];
    if (!slot) return { error: "slot" };
    if (slot.type !== "T" && slot.type !== "M") return { error: "slot" };
    if (t.x === toX && t.y === toY) return { error: "same" };
    if (this.towers.some((o) => !o.dead && o.x === toX && o.y === toY)) return { error: "occupied" };
    if (t.stakeBlocked > 0) return { error: "blocked" };
    return { ok: true };
  }
  moveTower(uid, toX, toY) {
    const t = this.towerMap[uid];
    const chk = this.canMoveTower(t, toX, toY);
    if (!chk.ok) return chk;
    let cd = BASE.mobileMoveCooldownSec;
    if (t.slotType === "M") cd -= 3;
    cd -= 1 * (this.tech.tech_c1 || 0);
    if (this.map.env === "jungle_mud") cd *= 2;
    cd = Math.max(4, cd);
    const stun = BASE.mobileRelocateStunSec * (this.hasHeroSyn("father_son") && this.map.env === "jungle_mud" ? 0.5 : 1);
    const fromX = t.x, fromY = t.y;
    t.x = toX;
    t.y = toY;
    t.slotType = this.slotMap[toX + "," + toY].type;
    t.relocateCd = cd;
    t.relocateStun = stun;
    t.cooldown = Math.max(t.cooldown, 0.1);
    this._statCacheAt = -1;
    this.pushEvent({ type: "move", towerUid: uid, fromX, fromY, toX, toY });
    return { ok: true, cd, stun };
  }
  setTargetSelector(uid, sel) {
    const t = this.towerMap[uid];
    if (!t) return false;
    t.targetSelector = sel;
    return true;
  }
  // ---------- 波次开始 ----------
  currentWaveHasBoss() {
    const w = this.currentWaveSpec(this.wave);
    return !!w.bossId;
  }
  startWave(early) {
    if (this.phase !== "prep") return false;
    if (early && this.prepRemain > 0.5) {
      const bonus = Math.floor(this.prepRemain * BASE.earlyWaveBonusPerSec);
      if (bonus > 0) {
        this.gold += bonus;
        this.stats.goldEarned += bonus;
        this.pushEvent({ type: "earlyBonus", amount: bonus });
      }
    }
    this.wave += 1;
    const wd = this.currentWaveSpec(this.wave);
    this.currentWaveData = wd;
    this.currentWaveScales = { hpScale: wd.hpScale, goldScale: wd.goldScale };
    this.phase = "combat";
    this.waveTime = 0;
    this.spawnIdx = 0;
    this.spawnEvents = this.buildSpawnEvents(wd);
    this.waveStartTime = this.time;
    if (this.isEndless && this.wave > 10) this.fatigueMult = Math.max(BASE.fatigueCap ? 0.7 : 0.7, 1 - 0.02 * (this.wave - 10));
    this.pushEvent({ type: "waveStart", wave: this.wave, bossId: wd.bossId, endless: this.isEndless });
    return true;
  }
  buildSpawnEvents(wd) {
    const ev = [];
    const fly = (defId) => {
      if (bossById[defId]) return defId === "boss_hojo";
      const e = enemyById[defId];
      return !!(e && e.tags.includes("flying_naval"));
    };
    if (wd.bossId) {
      if (wd.bossId === "boss_viet_java") {
        ev.push({ t: 0.6, defId: "boss_viet_java_tran", boss: true, startIdx: 0 });
        ev.push({ t: 1.6, defId: "boss_viet_java_raden", boss: true, startIdx: 0 });
      } else {
        ev.push({ t: 0.6, defId: wd.bossId, boss: true, startIdx: this.mapId === "map_kamikaze" ? 0 : 0 });
      }
    }
    (wd.groups || []).forEach((g, gi) => {
      for (let i = 0; i < g.count; i++) {
        let startIdx = 0;
        if (this.mapId === "map_kamikaze") startIdx = fly(g.enemyId) ? 0 : 1;
        else if (this.mapId === "map_west_asia") startIdx = (gi + i) % 2;
        ev.push({ t: 1.4 + gi * 1 + i * g.interval, defId: g.enemyId, boss: false, startIdx });
      }
    });
    ev.sort((a, b) => a.t - b.t);
    return ev;
  }
  // ---------- 敌人生成 ----------
  spawnEnemy(defId, opts = {}) {
    const isBoss = !!opts.boss || !!bossById[defId] || defId.startsWith("boss_viet_java_");
    let baseDef, hpMult, armor, res, speed, leak, shieldMult, tags, nameId, gold;
    if (isBoss) {
      if (defId === "boss_viet_java_tran") {
        baseDef = bossById.boss_viet_java;
        hpMult = 64;
        armor = 90;
        res = 70;
        speed = 0.7;
        leak = 5;
        shieldMult = 0;
        tags = ["boss", "stealth_ambush"];
        nameId = "boss_viet_java_tran";
      } else if (defId === "boss_viet_java_raden") {
        baseDef = bossById.boss_viet_java;
        hpMult = 71;
        armor = 90;
        res = 70;
        speed = 0.62;
        leak = 5;
        shieldMult = 0;
        tags = ["boss", "giant_beast"];
        nameId = "boss_viet_java_raden";
      } else {
        baseDef = bossById[defId];
        if (!baseDef) return null;
        hpMult = baseDef.hpMult;
        armor = baseDef.armor;
        res = baseDef.res;
        speed = baseDef.speed;
        leak = baseDef.leak;
        shieldMult = baseDef.shieldMult || 0;
        tags = ["boss"];
        nameId = defId;
      }
    } else {
      baseDef = enemyById[defId];
      if (!baseDef) return null;
      hpMult = baseDef.hpMult;
      armor = baseDef.armor;
      res = baseDef.res;
      speed = baseDef.speed;
      leak = baseDef.leak;
      shieldMult = baseDef.shieldMult || 0;
      tags = baseDef.tags.slice();
      nameId = defId;
    }
    const wd = this.currentWaveData || this.currentWaveSpec(Math.max(1, this.wave));
    const diff = this.node.difficulty;
    let hp, shield;
    if (isBoss) {
      if (this.isEndless) {
        hp = BASE.enemyBaseHp * diff * hpMult * wd.hpScale;
        shield = BASE.enemyBaseHp * diff * shieldMult * wd.hpScale;
      } else {
        const wf = 1 + 0.08 * (this.waveNode.totalWaves - 10);
        hp = BASE.enemyBaseHp * diff * hpMult * wf;
        shield = BASE.enemyBaseHp * diff * shieldMult * wf;
      }
    } else {
      hp = BASE.enemyBaseHp * diff * hpMult * (this.isEndless ? wd.hpScale : wd.hpScale);
      shield = BASE.enemyBaseHp * diff * (baseDef.shieldMult || 0) * (this.isEndless ? wd.hpScale : wd.hpScale);
    }
    const flying = defId === "boss_hojo" || tags.includes("flying_naval");
    const startIdx = opts.startIdx != null ? opts.startIdx : this.mapId === "map_kamikaze" ? flying ? 0 : 1 : 0;
    const route = opts.route || this.getRoute(startIdx, flying, this.iceFrozen);
    if (!route) return null;
    const e = {
      uid: "e" + this.uid++,
      defId,
      nameId,
      baseDef,
      isBoss,
      tags,
      wave: this.wave,
      maxHp: hp,
      hp,
      maxShield: shield,
      shield,
      armorBase: armor,
      resBase: res,
      speedBase: speed,
      speedMult: opts.speedMult || 1,
      progress: opts.progress != null ? opts.progress : 0,
      route: route.route,
      routeLen: route.len,
      startIdx,
      flyingFlag: flying,
      radius: isBoss ? 0.48 : tags.includes("giant_beast") ? 0.34 : 0.21,
      leak,
      gold: opts.goldOverride != null ? opts.goldOverride : isBoss ? Math.round(120 * (wd.goldScale || 0.42)) : Math.round(baseDef.gold * (wd.goldScale || 0.42)),
      bonusGold: 0,
      alive: true,
      x: 0,
      y: 0,
      phase: 1,
      st: this.newStatus(),
      stealthUntil: 0,
      revealedT: 0,
      dodge: tags.includes("stealth_ambush") ? 0.3 : defId === "enemy_rum_ghazi" ? 0.18 : 0,
      abilityTimer: 0,
      abilityTimer2: 0,
      blockTimer: 0,
      meleeCd: 0,
      targetSummon: null,
      shieldBroken: false,
      retreatDone: false,
      enraged: false,
      mamlukRetreat: 0,
      chargeT: 0,
      pctUsed: 0,
      pctTimer: 0,
      slowList: [],
      vulnList: [],
      armorPctList: [],
      armorFlatList: [],
      hitFlash: 0,
      spawnedAt: this.time,
      pctCapUsed: {}
    };
    if (tags.includes("stealth_ambush")) e.stealthUntil = this.time + 4;
    if (defId === "target_boss_baghdad" || defId === "boss_baghdad") {
      e.hasWall = true;
      e.maxShield = shield;
    }
    if (defId === "enemy_abbasid_shield" || defId === "enemy_wall_catapult") e.hasWall = tags.includes("shield_wall");
    if (defId.startsWith("boss_")) e.hasWall = e.hasWall || defId === "boss_baghdad" || defId === "boss_bela" || defId === "boss_teutonic";
    const p = this.posAt(route, e.progress);
    e.x = p.x;
    e.y = p.y;
    this.enemies.push(e);
    if (!opts.silent) this.pushEvent({ type: "spawn", uid: e.uid, defId, isBoss, x: e.x, y: e.y });
    return e;
  }
  newStatus() {
    return {
      burn: [],
      bleed: [],
      slow: [],
      vuln: [],
      armorPctList: [],
      armorFlatList: [],
      stun: 0,
      root: 0,
      fear: 0,
      confuse: 0,
      taunt: 0,
      blind: 0,
      reveal: 0,
      shieldBreakVuln: 0,
      slowImmune: 0,
      drWinStart: -99,
      drCount: 0,
      drImmuneUntil: -1,
      dotAcc: 0
    };
  }
  // ---------- 苏生/环境 ----------
  updateEnvironment(dt) {
    const env = this.map.env;
    if (env === "sandstorm" || this.hasEndlessEnv("sandstorm")) {
      if (this.time >= this.sandNextAt) {
        this.sandActiveUntil = this.time + 8;
        this.sandWarnUntil = 0;
        this.sandNextAt += 28;
        this.pushEvent({ type: "env", env: "sandstorm", active: true });
      } else if (this.time >= this.sandNextAt - 3 && this.sandWarnUntil < this.sandNextAt) {
        this.sandWarnUntil = this.sandNextAt;
        this.pushEvent({ type: "env", env: "sandstorm", warn: true });
      }
    }
    if (env === "ice_river") {
      if (this.icePhase === "melt" && this.time >= this.iceCycleAt - 2 && !this.iceWarn) {
        this.iceWarn = 1;
        this.pushEvent({ type: "env", env: "ice_river", warn: "freeze" });
      }
      if (this.time >= this.iceCycleAt && this.icePhase === "melt") {
        this.icePhase = "frozen";
        this.iceFrozen = true;
        this.iceWarn = 0;
        this.iceCycleAt = this.time + 10;
        this.switchIceRoutes(true);
        this.pushEvent({ type: "env", env: "ice_river", active: "frozen" });
      } else if (this.icePhase === "frozen" && this.time >= this.iceCycleAt - 2 && !this.iceWarn) {
        this.iceWarn = 1;
        this.pushEvent({ type: "env", env: "ice_river", warn: "melt" });
      } else if (this.icePhase === "frozen" && this.time >= this.iceCycleAt) {
        this.icePhase = "melt";
        this.iceFrozen = false;
        this.iceWarn = 0;
        this.iceCycleAt = this.time + 14;
        for (const e of this.enemies) {
          if (!e.alive) continue;
          const tx = Math.floor(e.x), ty = Math.floor(e.y);
          const g = this.gridChar(tx, ty);
          const nearBridge = g === "=" || Math.abs(tx - 6) <= 1 && Math.abs(ty - 2) <= 1;
          if (nearBridge) {
            this.hitEnemyRaw(e, e.maxHp * 0.25, "true", { label: "\u51B0\u6EBA" });
            this.addSlow(e, 0.4, 3, "ice_melt");
          }
        }
        this.switchIceRoutes(false);
        this.pushEvent({ type: "env", env: "ice_river", active: "melt" });
      }
    }
    if (env === "typhoon" || this.hasEndlessEnv("typhoon")) {
      if (this.time >= this.typhoonAt) {
        this.typhoonWarnUntil = this.time + 2.5;
        this.typhoonAt = this.time + 18;
        this.pushEvent({ type: "env", env: "typhoon", warn: true });
        this.scheduleTyphoonStrike(this.time + 2.5);
      }
    }
    if (env === "jungle_mud") {
      if (this.time >= this.jungleStakeAt) {
        this.jungleStakeAt = this.time + 10;
        const cands = this.towers.filter((t) => !t.dead && (t.slotType === "B" || this.nearWater(t.x, t.y)));
        const pool = cands.length ? cands : this.towers.filter((t) => !t.dead);
        if (pool.length) {
          const t = pool[Math.floor(this.rng() * pool.length)];
          t.frozen = Math.max(t.frozen, 5);
          this.pushEvent({ type: "env", env: "jungle_mud", stake: true, x: t.x, y: t.y });
        }
      }
    }
    if (this.typhoonWarnUntil && this.time > this.typhoonWarnUntil) this.typhoonWarnUntil = 0;
    this.pendingEnv = this.pendingEnv || [];
    for (let i = this.pendingEnv.length - 1; i >= 0; i--) {
      if (this.time >= this.pendingEnv[i].at) {
        this.triggerTyphoon(this.pendingEnv[i].src);
        this.pendingEnv.splice(i, 1);
      }
    }
  }
  scheduleTyphoonStrike(at, src) {
    this.pendingEnv = this.pendingEnv || [];
    this.pendingEnv.push({ at, src: src || "env" });
  }
  triggerTyphoon(src) {
    const attackTowers = this.towers.filter((t) => !t.dead && t.baseId !== "beacon_tower");
    const shuffled = attackTowers.slice().sort(() => this.rng() - 0.5);
    for (let i = 0; i < Math.min(2, shuffled.length); i++) {
      shuffled[i].frozen = Math.max(shuffled[i].frozen, 4.5);
      this.pushEvent({ type: "env", env: "typhoon", freeze: true, x: shuffled[i].x, y: shuffled[i].y });
    }
    this.typhoonScatterUntil = this.time + 6;
    this.pushEvent({ type: "env", env: "typhoon", active: true, src });
  }
  hasEndlessEnv(id) {
    return this.endlessEnvs.includes(id);
  }
  nearWater(x, y) {
    const g = gridOf(this.mapId);
    for (const [dx, dy] of DIRS2) {
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < 16 && ny < 9 && g[ny][nx] === "W") return true;
    }
    return false;
  }
  gridChar(x, y) {
    if (x < 0 || y < 0 || x >= 16 || y >= 9) return "#";
    return this.map.ascii[y][x];
  }
  switchIceRoutes(frozen) {
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const p = this.posAt({ route: e.route, len: e.routeLen }, e.progress);
      const nr = this.getRoute(e.startIdx, e.flyingFlag, frozen);
      if (!nr) continue;
      let bestI = 0, bestD = 1e9;
      for (let i = 0; i < nr.route.length; i++) {
        const c = { x: nr.route[i][0] + 0.5, y: nr.route[i][1] + 0.5 };
        const dd = d2(c, p);
        if (dd < bestD) {
          bestD = dd;
          bestI = i;
        }
      }
      e.route = nr.route;
      e.routeLen = nr.len;
      e.progress = bestI;
    }
    for (const s of this.summons) {
      const nr = this.getRoute(s.startIdx || 0, false, frozen);
      s.route = nr ? nr.route : s.route;
      s.routeLen = nr ? nr.len : s.routeLen;
    }
  }
  // ---------- 主循环 ----------
  update(dt) {
    if (this.finished || this.paused) return;
    dt = Math.min(dt, 0.1);
    this._acc = (this._acc || 0) + dt;
    let steps = 0;
    while (this._acc >= TICK && steps < 12) {
      this.tick(TICK);
      this._acc -= TICK;
      steps++;
      if (this.finished) {
        this._acc = 0;
        break;
      }
    }
  }
  advance(seconds) {
    let left = seconds;
    while (left > 0 && !this.finished) {
      const d = Math.min(TICK, left);
      this.tick(d);
      left -= d;
    }
  }
  tick(dt) {
    if (this.finished) return;
    this.time += dt;
    this.updateEnvironment(dt);
    if (this.phase === "prep") {
      if (this.prepRemain > 0 && this.prepRemain < 900) {
        this.prepRemain -= dt;
        if (this.prepRemain <= 0) {
          this.prepRemain = 0;
          if (this.wave + 1 <= this.totalWaves()) this.startWave(false);
        }
      }
    } else if (this.phase === "combat") {
      this.waveTime += dt;
      while (this.spawnIdx < this.spawnEvents.length && this.waveTime >= this.spawnEvents[this.spawnIdx].t) {
        const ev = this.spawnEvents[this.spawnIdx++];
        this.spawnEnemy(ev.defId, { boss: ev.boss, startIdx: ev.startIdx });
      }
    }
    this.computeSynergies();
    this.updateTowers(dt);
    this.updateHeroes(dt);
    this.updatePendingImpacts(dt);
    this.updateZones(dt);
    this.updateSummons(dt);
    this.updateEnemies(dt);
    this.updateDecoys(dt);
    this.updateHeroZones(dt);
    if (this.phase === "combat") this.checkWaveEnd();
    if (this.finished) return;
    if (this.enemies.some((e) => !e.alive)) {
      this.enemies = this.enemies.filter((e) => e.alive);
    }
  }
  totalWaves() {
    return this.isEndless ? Infinity : this.waveNode.totalWaves;
  }
  // ---------- 塔更新 ----------
  updateTowers(dt) {
    for (const t of this.towers) {
      if (t.dead) continue;
      if (t.frozen > 0) {
        t.frozen -= dt;
        continue;
      }
      if (t.relocateCd > 0) t.relocateCd -= dt;
      if (t.relocateStun > 0) {
        t.relocateStun -= dt;
        continue;
      }
      if (t.atkSlowT > 0) t.atkSlowT -= dt;
      const spec = this.getTowerSpec(t);
      const stats = this.getTowerStats(t);
      t.specCache = spec;
      const center = { x: t.x + 0.5, y: t.y + 0.5 };
      if (t.stakeBlocked > 0) {
        t.stakeBlocked -= dt;
        continue;
      }
      if (spec.attackType === "aura_econ") {
        if (spec.goldPer15s || spec.goldPer12s) {
          t.econTimer += dt;
          const per = spec.goldPer12s ? 12 : 15;
          if (t.econTimer >= per) {
            t.econTimer -= per;
            let amt = spec.goldPer12s || spec.goldPer15s;
            if ((spec.goldPer12s || 0) > 0) {
              const econCount = this.towers.filter((o) => !o.dead && (o.baseId === "ordu_pavilion" || o.baseId === "ordu_pavilion" && o.branch === "B" || o.baseId === "goldenhorde_court" && o.branch === "A")).length;
              if (econCount > 2) amt *= 0.5;
            }
            this.addGold(Math.round(amt));
            this.pushEvent({ type: "goldPop", x: t.x, y: t.y, amount: Math.round(amt) });
          }
        }
      }
      if (t.baseId === "goldenhorde_court") {
        if (t.branch === "A" && t.level >= 4) {
          t.daruTimer += dt;
          const sec = spec.taxTributeSec || 10;
          if (t.daruTimer >= 20) {
            t.daruTimer -= 20;
            if (t.taxCount < 8) {
              t.taxCount++;
              const amt = Math.max(10, Math.round(this.node.tributePerMin * sec / 60));
              this.addGold(amt);
              this.pushEvent({ type: "goldPop", x: t.x, y: t.y, amount: amt, tax: true });
            }
          }
        } else if (!t.branch || t.level < 4) {
          t.courtTimer += dt;
          if (t.courtTimer >= stats.interval) {
            t.courtTimer = 0;
            const tgt2 = this.findTarget(t, Object.assign({}, stats, { dmg: spec.dmg || 0, attackType: "direct_single", damageType: "alchemy", dmgMult: stats.dmgMult }));
            if (tgt2) {
              const srcObj = this.makeHit(t, Object.assign({}, stats, { dmg: spec.dmg || 0, damageType: "alchemy" }), tgt2);
              this.dealHit(tgt2, srcObj);
              this.pushEvent({ type: "shot", attackType: "chain_arc", from: { x: t.x + 0.5, y: t.y + 0.5 }, to: { x: tgt2.x, y: tgt2.y }, dmgType: "alchemy", towerUid: t.uid });
            }
          }
        }
      }
      if (spec.attackType === "beacon") continue;
      if (spec.attackType === "rum_camp") {
        this.updateSummonTower(t, spec, stats, dt, center);
        this.updateRumCamp(t, spec, stats, dt, center);
        continue;
      }
      if (spec.attackType === "summon_block") {
        this.updateSummonTower(t, spec, stats, dt, center);
        continue;
      }
      if (spec.attackType === "aura_econ") {
        if (spec.dmg && t.baseId === "goldenhorde_court") continue;
        continue;
      }
      t.cooldown -= dt * (t.atkSlowT > 0 ? 0.8 : 1);
      if (t.cooldown > 0) continue;
      const tgt = this.findTarget(t, stats);
      if (!tgt) {
        t.cooldown = 0.05;
        continue;
      }
      this.fireTower(t, stats, tgt);
      let interval = stats.interval;
      t.cooldown = interval * (t.atkSlowT > 0 ? 1.25 : 1);
    }
  }
  updateRumCamp(t, spec, stats, dt, center) {
    const lv = spec;
    t.volleyCd -= dt;
    if (t.volleyCd <= 0) {
      const targets = this.enemies.filter((e) => e.alive && this.canTarget(e) && dist(center, e) <= stats.range + e.radius).slice(0, lv.volleyCount || 2);
      if (targets.length) {
        t.volleyCd = lv.volleyInterval || 4;
        const isWest = this.mapId === "map_west_asia";
        const mult = isWest ? 1.2 : 1;
        for (const e of targets) {
          const src = { dmg: lv.volleyDmg * mult, damageType: "physical", dmgMult: stats.dmgMult, critChance: 0.05, critMult: 1.6, flatPen: 0, pctPen: 0, shieldMult: 1, tags: ["ranged"], sourceKind: "summon", burnDps: lv.burnDps || 0 };
          this.dealHit(e, src);
          this.pushEvent({ type: "shot", attackType: "direct_single", from: { x: t.x + 0.5, y: t.y + 0.5 }, to: { x: e.x, y: e.y }, dmgType: "physical", delay: 0 });
        }
      } else t.volleyCd = 0.1;
    }
  }
  updateSummonTower(t, spec, stats, dt, center) {
    const isRum = t.baseId === "rum_vassal_camp";
    const summonCount = spec.summonCount || 1;
    const cfg = Object.assign({}, spec);
    let hpBonus = 1 + (this.buffs.summonHp || 0) + 0.08 * (this.tech.tech_g1 || 0);
    let respawnMult = 1;
    for (const h of this.heroes) {
      if (!h.towerUid) continue;
      if (h.heroId === "hero_batu") {
        hpBonus += 0.4 * h.auraScale;
        respawnMult *= 1 - 0.28;
      }
      if (h.heroId === "hero_muqali") respawnMult *= 1 - 0.18;
    }
    if (this.hasSynergy("syn_kipchak_curtain")) hpBonus += 0;
    const aliveOnes = this.summons.filter((s) => s.alive && s.towerUid === t.uid);
    if (aliveOnes.length < summonCount) {
      t.summonRespawnCd -= dt;
      if (t.summonRespawnCd <= 0) {
        const pos = this.bestSummonPoint(t, spec.range || 2.8);
        if (pos) {
          const s = this.createSummon(t, spec, stats, pos, hpBonus);
          this.summons.push(s);
          t.summonRespawnCd = (spec.respawnSec || 10) * respawnMult / Math.max(1, summonCount);
          this.pushEvent({ type: "summon", x: s.x, y: s.y, towerUid: t.uid });
        }
      }
    }
    if (spec.id === "chagatai_mahout" || t.baseId === "chagatai_antibeast" && t.branch === "B") {
      t.roarCd -= dt;
      if (t.roarCd <= 0) {
        t.roarCd = 9;
        const tgt = this.findTarget(t, stats);
        if (tgt) {
          const dur = t.level >= 6 ? 3 : t.level >= 5 ? 2.6 : 2.2;
          for (const e of this.enemies) {
            if (e.alive && !e.isBoss && !e.tags.includes("giant_beast") && dist(center, e) <= 1.8 + 0.5) {
              this.addConfuse(e, dur, "roar");
            }
          }
          this.pushEvent({ type: "roar", x: center.x, y: center.y, radius: 1.8 });
        }
      }
    }
    if (t.level >= 4 && t.branch === "B" && t.baseId === "ilkhan_abbasid") {
      t.ramCd = (t.ramCd || 0) + dt;
      if (t.ramCd >= 6) {
        t.ramCd = 0;
        const shielded = this.enemies.find((e) => e.alive && e.shield > 0 && dist(center, e) <= stats.range + 0.5);
        if (shielded) {
          const dmg = Math.max(1, Math.floor(shielded.shield * 0.35));
          this.applyToShield(shielded, dmg, { sourceKind: "tower", sourceTowerUid: t.uid, label: "\u7834\u57CE\u4E00\u51FB" });
          this.addStun(shielded, 0.8, "ram");
          this.pushEvent({ type: "ramHit", x: shielded.x, y: shielded.y, uid: shielded.uid });
        }
      }
    }
  }
  createSummon(t, spec, stats, pos, hpBonus) {
    const isRam = t.branch === "B" && t.baseId === "ilkhan_abbasid";
    const isMahout = t.branch === "B" && t.baseId === "chagatai_antibeast";
    const isRum = t.baseId === "rum_vassal_camp";
    let summHp = (spec.summonHp || 150) * hpBonus;
    let armor = spec.summonArmor != null ? spec.summonArmor : isRam ? 60 : 20;
    let dmg = spec.dmg || 10;
    let interval = spec.interval || 1;
    let blockCount = spec.blockCount || 2;
    let reflect = spec.reflect || 0;
    let ranged = false;
    if (isRum) {
      dmg = spec.meleeDmg || 10;
      interval = spec.meleeInterval || 1.1;
      armor = spec.summonArmor || 35;
      blockCount = 2;
    }
    if (t.baseId === "goldenhorde_barracks" && t.branch !== "A" && t.branch !== "B") {
      blockCount = 2;
    }
    if (this.hasSynergy("syn_kipchak_curtain")) {
      armor += 15;
      reflect += 0.12;
    }
    const isWest = isRum && this.mapId === "map_west_asia";
    if (isWest) dmg *= 1.2;
    const summon = {
      uid: "s" + this.uid++,
      towerUid: t.uid,
      defId: isRum ? "rum_summon" : isMahout ? "mahout_elephant" : isRam ? "ram" : "horde_rider",
      hp: summHp,
      maxHp: summHp,
      armor,
      dmg,
      interval,
      blockCount,
      reflect,
      route: pos.route,
      routeLen: pos.len,
      startIdx: pos.startIdx,
      progress: pos.progress,
      x: pos.x,
      y: pos.y,
      alive: true,
      attackCd: 0,
      attackCount: 0,
      shield: 0,
      shieldT: 0,
      lifetime: 0,
      isRum,
      ranged,
      dmgMult: stats.dmgMult,
      atkSpeedBuff: 0,
      level: t.level,
      chill: 0
    };
    return summon;
  }
  bestSummonPoint(t, range) {
    const center = { x: t.x + 0.5, y: t.y + 0.5 };
    let best = null;
    for (let si = 0; si < (this.mapId === "map_kamikaze" ? 1 : this.map.starts.length); si++) {
      const r = this.getRoute(si, false, this.iceFrozen);
      if (!r) continue;
      for (let i = 0; i < r.route.length; i++) {
        const p = { x: r.route[i][0] + 0.5, y: r.route[i][1] + 0.5 };
        if (dist(center, p) <= range + 0.1) {
          const prog = Math.min(r.len - 0.2, i + 0.4);
          if (!best || prog < best.progress) best = { route: r.route, len: r.len, startIdx: si, progress: prog, x: this.posAt(r, prog).x, y: this.posAt(r, prog).y };
        }
      }
    }
    if (!best) {
      const si = this.mapId === "map_kamikaze" ? 1 : 0;
      const r = this.getRoute(si, false, this.iceFrozen);
      if (!r) return null;
      let bi = 0, bd = 1e9;
      for (let i = 0; i < r.route.length; i++) {
        const p2 = { x: r.route[i][0] + 0.5, y: r.route[i][1] + 0.5 };
        const dd = d2(center, p2);
        if (dd < bd) {
          bd = dd;
          bi = i;
        }
      }
      const prog = Math.min(r.len - 0.2, bi + 0.4);
      const p = this.posAt(r, prog);
      best = { route: r.route, len: r.len, startIdx: si, progress: prog, x: p.x, y: p.y };
    }
    return best;
  }
  // ---------- 目标选择 ----------
  canTarget(e) {
    if (!e.alive) return false;
    const stealth = this.time < e.stealthUntil && !(e.revealedT > this.time) && e.st.reveal <= 0;
    if (stealth) return false;
    return true;
  }
  isStealthed(e) {
    return this.time < e.stealthUntil && !(e.revealedT > this.time) && e.st.reveal <= 0;
  }
  findTarget(t, stats) {
    const center = { x: t.x + 0.5, y: t.y + 0.5 };
    const effRange = stats.range;
    let cands = [];
    for (const e of this.enemies) {
      if (!e.alive || !this.canTarget(e)) continue;
      if (e.flyingFlag && (stats.attackType === "summon_block" || stats.attackType === "ground_dot")) continue;
      if (dist(center, e) <= effRange + e.radius + 0.05) cands.push(e);
    }
    if (!cands.length) return null;
    const sel = t.targetSelector || "First";
    let arr = cands;
    if (sel === "First") arr.sort((a, b) => a.routeLen - a.progress - (b.routeLen - b.progress) || (a.uid < b.uid ? -1 : 1));
    else if (sel === "Last") arr.sort((a, b) => b.routeLen - b.progress - (a.routeLen - a.progress) || (a.uid < b.uid ? -1 : 1));
    else if (sel === "Strongest") arr.sort((a, b) => b.hp - a.hp || (a.uid < b.uid ? -1 : 1));
    else if (sel === "Fastest") arr.sort((a, b) => this.effectiveSpeed(b) - this.effectiveSpeed(a) || (a.uid < b.uid ? -1 : 1));
    else if (sel === "Shielded") {
      const sh = cands.filter((e) => e.shield > 0);
      arr = (sh.length ? sh : cands).sort((a, b) => a.routeLen - a.progress - (b.routeLen - b.progress) || (a.uid < b.uid ? -1 : 1));
    } else if (sel === "Cluster") {
      const rad = stats.aoeRadius || 1.2;
      let best = null, bestN = -1;
      for (const e of cands) {
        let n = 1;
        for (const o of this.enemies) {
          if (o === e || !o.alive || !this.canTarget(o)) continue;
          if (dist(e, o) <= rad + o.radius * 0.5) n++;
        }
        if (n > bestN || n === bestN && best && e.routeLen - e.progress < best.routeLen - best.progress) {
          bestN = n;
          best = e;
        }
      }
      return best;
    }
    return arr[0];
  }
  // ---------- 开火 ----------
  fireTower(t, stats, target) {
    t.atkCount = (t.atkCount || 0) + 1;
    const from = { x: t.x + 0.5, y: t.y + 0.5 };
    const at = stats.attackType;
    const heroOn = this.heroOnTower(t);
    const genghis = heroOn && heroOn.heroId === "hero_genghis";
    const genCrit = genghis && t.atkCount % 4 === 0;
    const hitBase = this.makeHit(t, stats, target);
    if (at === "direct_single" || at === "displacement_shot" || at === "percent_execute") {
      if (stats.hunterMax) {
        const sp = this.effectiveSpeed(target);
        const bonus = Math.min(stats.hunterMax, Math.max(0, (sp - 1.2) / 0.1 * 0.08));
        hitBase.critMultBonus = bonus;
      }
      if (genCrit) hitBase.forceCrit = true;
      const res = this.dealHit(target, hitBase);
      if (at === "displacement_shot" && stats.knockbackEvery && t.atkCount % stats.knockbackEvery === 0) {
        this.knockback(target, stats.knockbackDist * (1 + (stats.knockbackEvery ? 0 : 0)), 0);
      }
      if (stats.specId === "chagatai_javelin" || t.baseId === "chagatai_rider" && t.level >= 4 && t.branch === "B") {
        this.addSlow(target, stats.slow || 0.22, 3, "javelin" + t.uid);
        this.addBleed(target, (stats.bleedDps || 18) * stats.dmgMult, 3, 3);
        this.addArmorFlat(target, Math.round(15 + 7.5 * Math.max(0, t.level - 4)), 3, "javelin");
      }
      if (stats.specId === "chagatai_fireox" && target.tags.includes("giant_beast")) this.addSlow(target, 0.15, 2, "fireox");
      this.applyOnHitStatus(target, hitBase, res);
      if (stats.everyNExtra && t.atkCount % stats.everyNExtra === 0) {
        const extra = this.makeHit(t, stats, target);
        extra.dmgMult *= 1.4;
        extra.canCrit = false;
        this.dealHit(target, extra);
      }
      if (stats.kublaiMissile) {
        const extra = this.makeHit(t, stats, target);
        extra.dmgMult *= stats.kublaiMissile;
        extra.canCrit = false;
        this.dealHit(target, extra);
      }
      if (this.hasSynergy("syn_steppe_storm") && stats.tags.includes("cavalry_archer") && this.rng() < 0.22) {
        const extra = this.makeHit(t, stats, target);
        extra.dmgMult *= 0.75;
        extra.canCrit = true;
        this.dealHit(target, extra);
      }
      if (stats.executeThreshold && !target.isBoss && target.hp > 0 && target.hp / target.maxHp <= stats.executeThreshold) {
        this.killEnemy(target, { sourceKind: "tower", sourceTowerUid: t.uid, label: "\u65A9\u6740" });
      }
      this.pushEvent({ type: "shot", attackType: at, from, to: { x: target.x, y: target.y }, dmgType: stats.damageType, towerUid: t.uid, targetUid: target.uid, crit: res && res.crit });
      return;
    }
    if (at === "pierce_line") {
      const dx = target.x - from.x, dy = target.y - from.y;
      const len = Math.max(1e-3, Math.sqrt(dx * dx + dy * dy));
      const ux = dx / len, uy = dy / len;
      const hits = [];
      for (const e of this.enemies) {
        if (!e.alive || !this.canTarget(e) || e === target) continue;
        const ex = e.x - from.x, ey = e.y - from.y;
        const proj = ex * ux + ey * uy;
        if (proj < 0 || proj > stats.range) continue;
        const perp = Math.abs(ex * uy - ey * ux);
        if (perp <= 0.15 + e.radius) hits.push({ e, proj });
      }
      hits.push({ e: target, proj: len });
      hits.sort((a, b) => a.proj - b.proj);
      const maxN = stats.pierceMax || 1;
      const chosen = hits.slice(0, maxN);
      let critRes = null;
      for (let i = 0; i < chosen.length; i++) {
        const hb = this.makeHit(t, stats, chosen[i].e);
        hb.dmgMult *= Math.pow(0.85, i);
        if (i === 0) {
          if (genCrit) hb.forceCrit = true;
          critRes = this.dealHit(chosen[i].e, hb);
        } else {
          hb.forceCritResult = critRes ? critRes.crit : false;
          critRes = this.dealHit(chosen[i].e, hb);
        }
      }
      this.pushEvent({ type: "shot", attackType: at, from, to: { x: from.x + ux * stats.range, y: from.y + uy * stats.range }, dmgType: stats.damageType, towerUid: t.uid });
      return;
    }
    if (at === "parabolic_aoe") {
      const d = dist(from, target);
      let T = 0.85 + 0.15 * clamp(d / Math.max(0.1, stats.range), 0, 1);
      if (stats.specId === "trebuchet_thunderbomb" || t.baseId === "siege_trebuchet" && t.branch === "B") T += 0.45;
      let tx = target.x, ty = target.y;
      if (this.time < this.typhoonScatterUntil) {
        const ang = this.rng() * Math.PI * 2;
        const off = 0.25 * (stats.aoeRadius || 1.5);
        tx += Math.cos(ang) * off;
        ty += Math.sin(ang) * off;
      }
      const impact = {
        time: this.time + T,
        x: tx,
        y: ty,
        radius: stats.aoeRadius || 1.2,
        towerUid: t.uid,
        hit: this.makeHit(t, stats, target),
        forceCrit: genCrit,
        onHit: {
          stunSec: stats.stunSec || 0,
          burnDps: stats.dotDps || 0,
          burnDur: stats.dotDur || 0,
          armorBreakPct: stats.armorBreakPct || 0,
          slow: 0
        },
        kind: "parabolic"
      };
      if (this.time < this.typhoonScatterUntil || true) {
      }
      this.pendingImpacts.push(impact);
      this.pushEvent({ type: "shot", attackType: at, from, to: { x: tx, y: ty }, dmgType: stats.damageType, towerUid: t.uid, delay: T, aoeRadius: stats.aoeRadius || 1.2 });
      return;
    }
    if (at === "chain_arc") {
      const chainMax = stats.chainTargets || 2;
      let cur = target;
      const hitSet = /* @__PURE__ */ new Set();
      for (let j = 0; j < chainMax && cur; j++) {
        hitSet.add(cur.uid);
        const hb = this.makeHit(t, stats, cur);
        hb.dmgMult *= Math.pow(0.88, j);
        if (j === 0) {
          if (genCrit) hb.forceCrit = true;
          hb.forceCritResult = null;
        }
        const r = this.dealHit(cur, hb);
        if (stats.fearSec) this.addFear(cur, stats.fearSec, "shaman");
        this.critInherit = r;
        let next = null, bd = 1.8 * 1.8;
        for (const e of this.enemies) {
          if (!e.alive || hitSet.has(e.uid) || !this.canTarget(e)) continue;
          if (e.flyingFlag && stats.attackType === "summon_block") continue;
          const dd = d2(cur, e);
          if (dd <= bd) {
            bd = dd;
            next = e;
          }
        }
        cur = next;
      }
      this.pushEvent({ type: "shot", attackType: at, from, to: { x: target.x, y: target.y }, dmgType: stats.damageType, towerUid: t.uid, chain: chainMax });
      return;
    }
    if (at === "ground_dot") {
      let tx = target.x, ty = target.y;
      if (this.time < this.typhoonScatterUntil) {
        const ang = this.rng() * Math.PI * 2;
        tx += Math.cos(ang) * 0.25 * (stats.aoeRadius || 1.5);
        ty += Math.sin(ang) * 0.25 * (stats.aoeRadius || 1.5);
      }
      this.createZone(t, stats, tx, ty, target);
      this.pushEvent({ type: "shot", attackType: at, from, to: { x: tx, y: ty }, dmgType: stats.damageType, towerUid: t.uid, aoeRadius: stats.aoeRadius || 1.2 });
      return;
    }
  }
  makeHit(t, stats, target) {
    let critMult = stats.critMult;
    if (this.hasSynergy("syn_steppe_storm") && stats.tags.includes("cavalry_archer") && target && this.effectiveSpeed(target) > 1.15) critMult += 0.25;
    return {
      dmg: stats.dmg,
      damageType: stats.damageType,
      dmgMult: stats.dmgMult,
      critChance: stats.crit,
      critMult,
      flatPen: stats.flatPen,
      pctPen: stats.pctPen,
      shieldMult: stats.shieldMult,
      percentHp: stats.percentHp,
      bossPctCap: stats.bossPctCap,
      giantBonus: stats.giantBonus,
      antiAirBonus: stats.antiAirBonus,
      alchemyPierce: stats.alchemyPierce,
      tags: stats.tags,
      sourceKind: "tower",
      sourceTowerUid: t.uid,
      label: stats.specId || t.baseId,
      forceCrit: false,
      forceCritResult: null,
      critMultBonus: 0,
      canCrit: true,
      onHit: {
        burnDps: stats.dotDps || stats.burnDps || 0,
        burnDur: stats.dotDur || 4,
        armorBreakPct: stats.armorBreakPct || 0,
        stunSec: stats.stunSec || 0,
        slow: 0,
        blind: stats.blind || false,
        alchemyVuln: stats.alchemyVuln || 0
      },
      maxBurnStacks: stats.maxBurnStacks || 2,
      isFire: stats.damageType === "true" || stats.specId === "ilkhan_naphtha",
      genTowerUid: t.uid
    };
  }
  // ---------- 通用伤害结算（7步公式） ----------
  dealHit(e, src) {
    if (!e.alive) return { dmg: 0, crit: false };
    const res = this.computeHit(e, src);
    this.applyHitResult(e, res, src);
    return res;
  }
  computeHit(e, src) {
    const b = this.buffs;
    const st = e.st;
    let d0 = (src.dmg || 0) * (src.dmgMult || 1);
    let crit = false;
    let critMult = src.critMult || 1.6;
    if (src.critMultBonus) critMult += src.critMultBonus;
    if (src.canCrit !== false) {
      let critAddBonus = this.hasSynergy("syn_desert_beacon") && (e.st.reveal > 0 || e.revealedT > this.time || e.inBeacon) ? 0.1 : 0;
      let chance = clamp((src.critChance || 0) + critAddBonus, 0, 0.9);
      if (src.forceCrit) crit = true;
      else if (src.forceCritResult != null) crit = src.forceCritResult;
      else if (chance > 0) crit = this.rng() < chance;
      if (e.dodge && !(st.blind > 0)) {
        if (this.rng() < e.dodge * (e.isBoss && e.phase >= 2 && e.defId === "boss_jalal" ? 1 : 1)) return { dmg: 0, crit: false, miss: true };
      }
    }
    let d1 = crit ? d0 * critMult : d0;
    const dt = src.damageType || "physical";
    const armorPct = this.sumList(e.st.armorPctList) + (src.pctPen || 0);
    const armorFlat = this.sumList(e.st.armorFlatList) + (src.flatPen || 0);
    const effArmor = Math.max(0, e.armorBase * (1 - clamp(armorPct, 0, 1)) - armorFlat);
    const effRes = Math.max(0, e.resBase * (1 - clamp(src.alchemyPierce || 0, 0, 1)));
    let effResV = effRes;
    if (e.defId === "enemy_teutonic_warden") effResV += 20 * 0;
    const armorAura = this.enemyArmorAura(e);
    const effArmorV = effArmor + armorAura;
    const mitPhys = 100 / (100 + effArmorV);
    const mitAlch = 100 / (100 + effResV);
    let mit = 1;
    if (dt === "true") mit = 1;
    else if (dt === "physical") mit = mitPhys;
    else if (dt === "alchemy") mit = mitAlch;
    else if (dt === "hybrid") mit = 0.5 * mitPhys + 0.5 * mitAlch;
    else mit = 1;
    let extraTrue = 0;
    if (src.percentHp) {
      extraTrue = e.maxHp * src.percentHp * (e.tags.includes("giant_beast") ? 1 + (src.giantBonus || 0) : 1);
      if (e.isBoss) {
        let cap = (src.bossPctCap || 0) * (1 + (this.buffs.pctCap || 0) + 0.08 * (this.tech.tech_c2 || 0));
        if (cap > 0) extraTrue = Math.min(extraTrue, cap);
        if (e.pctTimer <= 0) {
          e.pctTimer = 1;
          e.pctUsed = 0;
        }
        const allowed = Math.max(0, e.maxHp * BASE.bossPercentDpsCapRatio - e.pctUsed);
        extraTrue = Math.min(extraTrue, allowed);
      }
    }
    const vuln = clamp(this.sumList(e.st.vuln) + (st.shieldBreakVuln > 0 ? 0.2 : 0) + (st.poisonVuln || 0) * (src.damageType === "alchemy" || src.damageType === "hybrid" || src.isFire ? 1 : 0) + (e.mamlukVuln || 0), 0, 1);
    let tagBonus = 0;
    const isPhys = dt === "physical";
    if (src.antiAirBonus && e.tags.includes("flying_naval")) tagBonus += src.antiAirBonus;
    if (this.buffs.navalDmg && e.tags.includes("flying_naval")) tagBonus += this.buffs.navalDmg;
    if (this.buffs.giantDmg && e.tags.includes("giant_beast")) tagBonus += this.buffs.giantDmg;
    if (this.hasSynergy("syn_desert_beacon") && e.inBeacon && src.tags && (src.tags.includes("ranged") || src.tags.includes("siege")) && isPhys) tagBonus += 0.12;
    if (this.buffs.beaconVisionDmg && e.inBeacon && isPhys) tagBonus += 0;
    if (this.buffs.beaconVisionDmg && e.inBeacon) tagBonus += this.buffs.beaconVisionDmg;
    if (src.label && (src.label === "trebuchet_counterweight" || src.label === "ilkhan_battering_ram") && (e.hasWall || e.shield > 0)) tagBonus += 0;
    const finalMult = (1 + vuln) * (1 + tagBonus) * (1 + (this.buffs.allStats ? 0 : 0));
    let shieldDmg = 0, bodyDmg = 0, brokeShield = false;
    const shieldMultEff = (src.shieldMult || 1) * (e.shield > 0 && this.hasSynergy("syn_imperial_ordnance") ? 1 : 1);
    if (e.shield > 0) {
      let mult = shieldMultEff;
      if (e.hasWall && !(src.tags && (src.tags.includes("shield_breaker") || src.tags.includes("siege")))) mult *= 0.7;
      let raw = d1 * mit * mult + extraTrue;
      if (e.defId === "enemy_wall_catapult" && this.wallIntact) raw *= 0.85;
      let finalDmg = Math.max(1, Math.floor(raw * finalMult));
      if (finalDmg >= e.shield) {
        const overflow = finalDmg - e.shield;
        shieldDmg = e.shield;
        e.shield = 0;
        brokeShield = true;
        bodyDmg = Math.max(0, Math.floor(overflow * 0.5));
      } else {
        shieldDmg = finalDmg;
        e.shield -= finalDmg;
      }
    } else {
      let raw = d1 * mit + extraTrue;
      if (e.defId === "boss_baghdad" && e.hasWall && this.wallIntact) raw *= 0.85;
      bodyDmg = Math.max(1, Math.floor(raw * finalMult));
    }
    return {
      dmg: bodyDmg + shieldDmg,
      bodyDmg,
      shieldDmg,
      crit,
      brokeShield,
      extraTrue,
      finalMult,
      mit,
      d0,
      d1,
      miss: false
    };
  }
  applyHitResult(e, res, src) {
    if (res.miss) {
      this.pushEvent({ type: "miss", uid: e.uid, x: e.x, y: e.y });
      return;
    }
    if (res.shieldDmg > 0) this.stats.damage += res.shieldDmg;
    if (e.shield <= 0 && res.brokeShield) {
      e.st.shieldBreakVuln = 2.5;
      if (!e.shieldBroken) {
        e.shieldBroken = true;
        this.onShieldBroken(e, src);
      }
    }
    if (e.isBoss && res.extraTrue > 0) {
      if (e.pctTimer <= 0) {
        e.pctTimer = 1;
        e.pctUsed = 0;
      }
      e.pctUsed += res.extraTrue;
    }
    if (src.sourceKind === "tower" && src.sourceTowerUid) {
      this.stats.towerDamage += res.dmg;
      this.stats.damageByTower[src.sourceTowerUid] = (this.stats.damageByTower[src.sourceTowerUid] || 0) + res.dmg;
    } else if (src.sourceKind === "hero") this.stats.heroDamage += res.dmg;
    if (res.dmg > 0 && src.sourceKind !== "dot") {
      this.stats.damage += res.bodyDmg;
      this.pushEvent({ type: "hit", uid: e.uid, x: e.x, y: e.y, dmg: res.dmg, crit: res.crit, body: res.bodyDmg, shield: res.shieldDmg, broken: !!res.brokeShield, dmgType: src.damageType || "physical", label: src.label || null });
    }
    if (res.bodyDmg > 0) {
      e.hp -= res.bodyDmg;
      e.hitFlash = 0.08;
      if (e.hp <= 0) this.killEnemy(e, src);
    }
    if (e.alive && e.defId === "boss_baibars" && !e.retreatDone && e.hp <= e.maxHp * 0.65) this.startBaibarsRetreat(e);
  }
  onShieldBroken(e, src) {
    if (e.defId === "boss_baghdad" && e.phase < 2) this.onBaghdadBroken(e);
    if (e.defId === "enemy_wall_catapult") {
    }
    if (this.hasSynergy("syn_siege_symphony")) {
      const dmg = Math.floor(e.maxShield * 0.3);
      this.pushEvent({ type: "explosion", x: e.x, y: e.y, radius: 1.4, kind: "synergy" });
      for (const o of this.enemies) {
        if (!o.alive || o === e) continue;
        if (d2(o, e) <= (1.4 + o.radius) ** 2) this.hitEnemyRaw(o, dmg, "true", { label: "\u4F59\u70EC\u6B89\u7206" });
      }
    }
    if (e.shield <= 0 && e.defId === "enemy_abbasid_shield") e.hasWall = false;
  }
  enemyArmorAura(e) {
    let add = 0;
    for (const o of this.enemies) {
      if (!o.alive || o === e) continue;
      if (o.defId === "enemy_teutonic_warden" && d2(o, e) <= 3 * 3) add += 20;
    }
    return add;
  }
  // on-hit statuses from tower spec
  applyOnHitStatus(e, src, res) {
    if (!e.alive && e.hp <= 0) {
    }
    const oh = src.onHit || {};
    if (oh.armorBreakPct) this.addArmorPct(e, oh.armorBreakPct, 4, src.label);
    if (oh.stunSec) this.addStun(e, oh.stunSec, src.label);
    if (oh.burnDps) this.addBurn(e, oh.burnDps * (src.dmgMult || 1), oh.burnDur || 4, src.maxBurnStacks || 2, src.isFire ? "true" : src.damageType === "hybrid" ? "alchemy" : "alchemy");
    if (oh.slow) this.addSlow(e, oh.slow, 3, src.label);
    if (oh.blind) this.addBlind(e, 3);
    if (oh.alchemyVuln) {
      e.poisonVulnT = Math.max(e.poisonVulnT || 0, 3);
      e.st.poisonVuln = Math.max(e.st.poisonVuln || 0, oh.alchemyVuln);
    }
  }
  // ---------- 伤害通用辅助 ----------
  hitEnemyRaw(e, amount, dmgType, opts = {}) {
    if (!e.alive) return;
    let mit = 1;
    if (dmgType === "physical") mit = 100 / (100 + Math.max(0, e.armorBase - this.sumList(e.st.armorFlatList)));
    else if (dmgType === "alchemy") mit = 100 / (100 + Math.max(0, e.resBase));
    let vuln = clamp(this.sumList(e.st.vuln) + (e.st.shieldBreakVuln > 0 ? 0.2 : 0), 0, 1);
    let val = Math.max(1, Math.floor(amount * mit * (1 + vuln)));
    if (opts.dmgMult) val = Math.max(1, Math.floor(val * opts.dmgMult));
    if (e.shield > 0) {
      if (val >= e.shield) {
        val -= e.shield;
        e.shield = 0;
        if (!e.shieldBroken) {
          e.shieldBroken = true;
          this.onShieldBroken(e, { sourceKind: opts.sourceKind || "dot" });
        }
        val = Math.floor(val * 0.5);
      } else {
        e.shield -= val;
        return;
      }
    }
    e.hp -= val;
    e.hitFlash = 0.06;
    this.stats.damage += val;
    if (opts.sourceKind === "tower" && opts.towerUid) {
      this.stats.towerDamage += val;
      this.stats.damageByTower[opts.towerUid] = (this.stats.damageByTower[opts.towerUid] || 0) + val;
    } else if (opts.sourceKind === "hero") this.stats.heroDamage += val;
    if (opts.show !== false) this.pushEvent({ type: "hit", uid: e.uid, x: e.x, y: e.y, dmg: val, crit: false, tiny: true, dmgType, label: opts.label || null });
    if (e.hp <= 0) this.killEnemy(e, { sourceKind: opts.sourceKind || "dot", label: opts.label });
  }
  applyToShield(e, amount, opts = {}) {
    if (!e.alive) return;
    if (e.shield > 0) {
      const s = Math.min(e.shield, amount);
      e.shield -= s;
      if (e.shield <= 0 && !e.shieldBroken) {
        this.onShieldBroken(e, { sourceKind: opts.sourceKind || "tower", sourceTowerUid: opts.sourceTowerUid });
        e.shieldBroken = true;
      }
      this.pushEvent({ type: "hit", uid: e.uid, x: e.x, y: e.y, dmg: Math.floor(amount), crit: false, tiny: true, label: opts.label });
    } else this.hitEnemyRaw(e, amount, "true", { label: opts.label });
  }
  // 状态施加
  addBurn(e, dps, dur, maxStacks, dmgType) {
    if (!e.alive || e.st.slowImmune > 0 && false) return;
    dur *= 1 + (this.buffs.burnDur || 0);
    const list = e.st.burn;
    if (list.length >= (maxStacks || 2)) list.shift();
    list.push({ dps, remain: dur, nextTick: 0, type: dmgType || "alchemy" });
  }
  addBleed(e, dps, dur, maxStacks) {
    if (!e.alive) return;
    const list = e.st.bleed;
    if (list.length >= (maxStacks || 3)) list.shift();
    list.push({ dps, remain: dur });
  }
  addSlow(e, ratio, dur, id) {
    if (!e.alive) return;
    if (e.isBoss) ratio = Math.min(ratio, 0.4);
    const list = e.st.slow || (e.st.slow = []);
    const ex = list.find((s) => s.id === id);
    if (ex) {
      ex.ratio = Math.max(ex.ratio, ratio);
      ex.remain = Math.max(ex.remain, dur);
    } else list.push({ ratio, remain: dur, id });
    if (list.length > 6) list.shift();
  }
  addVuln(e, ratio, dur, id) {
    if (!e.alive) return;
    const list = e.st.vuln || (e.st.vuln = []);
    list.push({ ratio, remain: dur, id });
  }
  addArmorPct(e, value, dur, id) {
    const list = e.st.armorPctList || (e.st.armorPctList = []);
    list.push({ value, remain: dur, id });
  }
  addArmorFlat(e, value, dur, id) {
    const list = e.st.armorFlatList || (e.st.armorFlatList = []);
    const ex = list.find((x) => x.id === id);
    if (ex) {
      ex.value = Math.max(ex.value, value);
      ex.remain = Math.max(ex.remain, dur);
    } else list.push({ value, remain: dur, id });
  }
  addStun(e, dur, id) {
    if (!e.alive) return;
    if (e.isBoss) dur = this.bossDR(e, dur);
    else dur *= 1 + 0.08 * (this.tech.tech_g3 || 0);
    if (dur <= 0) return;
    e.st.stun = Math.max(e.st.stun, dur);
    this.interruptEnemy(e);
  }
  addRoot(e, dur, id) {
    if (!e.alive) return;
    if (e.isBoss) dur = this.bossDR(e, dur);
    if (dur <= 0) return;
    e.st.root = Math.max(e.st.root || 0, dur);
  }
  addFear(e, dur, id) {
    if (!e.alive) return;
    if (e.tags.includes("giant_beast") || e.isBoss) {
      if (e.isBoss) {
        e.atkDownT = Math.max(e.atkDownT || 0, 3);
        return;
      }
      return;
    }
    dur *= 1 + 0.08 * (this.tech.tech_g3 || 0) + (this.buffs.fearIceDur || 0);
    e.st.fear = Math.max(e.st.fear || 0, dur);
    this.interruptEnemy(e);
  }
  addConfuse(e, dur, id) {
    if (!e.alive || e.isBoss) return;
    e.st.confuse = Math.max(e.st.confuse || 0, dur);
  }
  addBlind(e, dur) {
    if (e.alive) e.st.blind = Math.max(e.st.blind || 0, dur);
  }
  addReveal(e, dur) {
    if (e.alive) e.st.reveal = Math.max(e.st.reveal || 0, dur);
  }
  bossDR(e, dur) {
    const st = e.st;
    if (this.time < (st.drImmuneUntil || -1)) return 0;
    if (st.drWinStart == null || this.time - st.drWinStart > 10) {
      st.drWinStart = this.time;
      st.drCount = 0;
    }
    st.drCount++;
    if (st.drCount === 1) return dur * 0.5;
    if (st.drCount === 2) return dur * 0.25;
    st.drImmuneUntil = this.time + 4;
    return 0;
  }
  knockback(e, distVal, _unused) {
    if (!e.alive) return;
    if (e.isBoss || e.tags.includes("giant_beast") || e.st.immunity) {
      this.pushEvent({ type: "immune", uid: e.uid });
      return;
    }
    e.progress = Math.max(0, e.progress - distVal);
    this.interruptEnemy(e);
  }
  interruptEnemy(e) {
    e.mamlukRetreat = 0;
    if (e.castWindup) e.castWindup = 0;
  }
  sumList(list) {
    let s = 0;
    if (list) for (const it of list) s += it.value != null ? it.value : it.ratio || 0;
    return s;
  }
  slowRatio(e) {
    const list = e.st.slow || [];
    if (!list.length) return 0;
    const maxCap = e.isBoss ? BASE.bossMaxSlowRatio : BASE.maxSlowRatio;
    let vals = list.map((s) => s.ratio).sort((a, b) => b - a);
    let total = vals[0] + vals.slice(1).reduce((a, b) => a + b * 0.2, 0);
    return clamp(total, 0, maxCap);
  }
  effectiveSpeed(e) {
    let sp = e.speedBase * (e.speedMult || 1);
    const slow = this.slowRatio(e);
    sp *= 1 - slow;
    if (e.defId === "enemy_lithuanian_wolf" && this.map.env === "ice_river") sp *= 1.2;
    if (e.enraged) sp *= 1.35;
    if (e.chargeT > 0) sp *= 1.6;
    if (e.defId === "boss_jalal" && e.phase >= 2) sp *= 1.2;
    if (e.defId === "boss_baghdad" && e.shieldBroken) sp = Math.max(sp, 0.78);
    if (e.defId === "boss_baibars" && e.charging) sp = 1.85;
    if (e.isBoss) sp = Math.max(sp, e.speedBase * 0.6 * (1 - slow * 0.5));
    else sp = Math.max(sp, 0.35);
    return sp;
  }
  // ---------- 持续区 / 女英雄 ----------
  createZone(t, stats, x, y, target) {
    const isPoison = stats.specId === "ilkhan_poison_mist";
    const isNaphtha = stats.specId === "ilkhan_naphtha";
    let dps = (stats.dotDps || 0) * stats.dmgMult;
    if (isPoison && this.map.env === "jungle_mud") dps *= 0.6;
    this.zones = this.zones.filter((z) => !(z.towerUid === t.uid && z.kind === (isPoison ? "poison" : isNaphtha ? "naphtha" : "oil")));
    const kind = isPoison ? "poison" : isNaphtha ? "naphtha" : "oil";
    const zone = {
      uid: "z" + this.uid++,
      towerUid: t.uid,
      kind,
      x,
      y,
      radius: stats.aoeRadius || 1.2,
      remain: stats.dotDur || 3.5,
      tick: 0,
      dps,
      damageType: isPoison ? "alchemy" : stats.damageType === "true" ? "true" : stats.trueRatio != null ? "mixed" : "alchemy",
      trueRatio: stats.trueRatio != null ? stats.trueRatio : isPoison ? 0 : 0.4,
      slow: stats.slow || 0,
      blind: !!stats.blind,
      alchemyVuln: stats.alchemyVuln || 0,
      maxStacks: stats.maxStacks || 2,
      isFire: isNaphtha,
      sourceKind: "tower",
      towerStats: stats,
      tickAcc: 0,
      enemySet: /* @__PURE__ */ new Set()
    };
    if (stats.spec && stats.spec.dmg > 0) {
      const src = this.makeHit(t, stats, target);
      src.dmg = stats.spec.dmg;
      for (const e of this.enemies) {
        if (e.alive && d2(e, { x, y }) <= (zone.radius + e.radius) ** 2) {
          this.dealHit(e, Object.assign({}, src, { dmg: stats.spec.dmg }));
          if (isNaphtha) this.addBurn(e, dps * 0.5, zone.remain, zone.maxStacks, "true");
        }
      }
    }
    this.zones.push(zone);
    this.pushEvent({ type: "zone", kind, x, y, radius: zone.radius, remain: zone.remain });
  }
  updateZones(dt) {
    for (let i = this.zones.length - 1; i >= 0; i--) {
      const z = this.zones[i];
      z.remain -= dt;
      if (z.remain <= 0) {
        this.zones.splice(i, 1);
        continue;
      }
      for (const e of this.enemies) {
        if (!e.alive) continue;
        if (d2(e, z) > (z.radius + e.radius) ** 2) continue;
        if (z.slow) this.addSlow(e, z.slow, 0.55, "zone" + z.kind + z.towerUid);
        if (z.blind) this.addBlind(e, 0.6);
        if (z.alchemyVuln) {
          e.st.poisonVuln = Math.max(e.st.poisonVuln || 0, z.alchemyVuln);
          e.poisonVulnT = Math.max(e.poisonVulnT || 0, 0.6);
        }
      }
      z.tickAcc += dt;
      while (z.tickAcc >= 0.5) {
        z.tickAcc -= 0.5;
        for (const e of this.enemies) {
          if (!e.alive) continue;
          if (d2(e, z) > (z.radius + e.radius) ** 2) continue;
          let amt = z.dps * 0.5;
          if (z.damageType === "mixed") {
            const mitP = 100 / (100 + Math.max(0, e.armorBase - this.sumList(e.st.armorFlatList)));
            const mitA = 100 / (100 + e.resBase);
            amt *= z.trueRatio * 1 + (1 - z.trueRatio) * ((mitP + mitA) / 2);
          }
          this.hitEnemyRaw(e, amt, z.damageType === "mixed" ? "true" : z.damageType, { sourceKind: "tower", towerUid: z.towerUid, show: false, label: z.kind });
          if (z.isFire && e.alive) this.addBurn(e, z.dps * 0.35, Math.min(2, z.remain), z.maxStacks, "true");
        }
      }
    }
  }
  updateHeroZones(dt) {
    for (let i = this.heroZones.length - 1; i >= 0; i--) {
      const z = this.heroZones[i];
      z.remain -= dt;
      z.tickAcc += dt;
      if (z.kind === "subutai") {
        while (z.tickAcc >= 1) {
          z.tickAcc -= 1;
          for (const e of this.enemies) {
            if (e.alive && d2(e, z) <= (z.radius + e.radius) ** 2) {
              this.dealHeroHit(e, z.dmg, z.dmgType, { armorZero: true, label: "\u5343\u91CC\u5954\u88AD" });
              this.addArmorFlat(e, 9999, 0.6, "subutai");
            }
          }
        }
      } else if (z.kind === "fire") {
        while (z.tickAcc >= 0.5) {
          z.tickAcc -= 0.5;
          for (const e of this.enemies) {
            if (e.alive && d2(e, z) <= (z.radius + e.radius) ** 2) {
              this.hitEnemyRaw(e, z.dps * 0.5, "true", { sourceKind: "hero", show: false, label: "\u661F\u5760\u706B\u96E8" });
              this.addSlow(e, 0.2, 0.6, "hulaguFire");
            }
          }
        }
      } else if (z.kind === "icewall") {
        for (const e of this.enemies) {
          if (!e.alive) continue;
          if (d2(e, z) <= (z.radius + 0.4) ** 2) {
            if (e.isBoss) this.addSlow(e, 0.7, 0.5, "icewall");
            else {
              this.addRoot(e, 0.4, "icewall");
              e.wallBlocked = true;
            }
          }
        }
      } else if (z.kind === "oilfire") {
        while (z.tickAcc >= 0.5) {
          z.tickAcc -= 0.5;
          for (const e of this.enemies) if (e.alive && d2(e, z) <= (z.radius + e.radius) ** 2) this.hitEnemyRaw(e, z.dps * 0.5, "true", { sourceKind: "hero", show: false });
        }
      }
      if (z.remain <= 0) {
        if (z.kind === "icewall" && z.onEnd) z.onEnd();
        this.heroZones.splice(i, 1);
      }
    }
  }
  dealHeroHit(e, amount, dmgType, opts = {}) {
    const src = {
      dmg: amount,
      damageType: dmgType || "physical",
      dmgMult: this.heroDmgMult(),
      critChance: 0,
      critMult: 1.6,
      flatPen: opts.armorZero ? 0 : 0,
      pctPen: opts.armorZero ? 1 : 0,
      shieldMult: opts.shieldMult || 1,
      tags: opts.tags || [],
      sourceKind: "hero",
      label: opts.label || "hero",
      canCrit: false,
      isFire: opts.isFire || false
    };
    if (opts.armorZero) this.addArmorFlat(e, 9999, 5, "subutai");
    if (opts.vuln) this.addVuln(e, opts.vuln, opts.vulnDur || 5, opts.label || "heroVuln");
    if (opts.stun) this.addStun(e, opts.stun, opts.label);
    if (opts.slow) this.addSlow(e, opts.slow, opts.slowDur || 3, opts.label);
    if (opts.burn) this.addBurn(e, opts.burn, opts.burnDur || 3, 2, "alchemy");
    if (opts.reveal) this.addReveal(e, opts.reveal);
    return this.dealHit(e, src);
  }
  heroDmgMult() {
    return (this.buffs.atkMult || 1) * (1 + 0.1 * 0) * (1 + (this.buffs.allStats || 0) * 0 + 0.08 * (this.relics.atk || 0) / 0.03 * 0);
  }
  // ---------- 召唤物 ----------
  updateSummons(dt) {
    for (const s of this.summons) s.blockedCount = 0;
    if (this.enemies) {
      for (const e of this.enemies) if (e.blockSummon) {
        const s = this.summons.find((x) => x.uid === e.blockSummon);
        if (s && s.alive) s.blockedCount++;
        else e.blockSummon = null;
      }
    }
    for (let i = this.summons.length - 1; i >= 0; i--) {
      const s = this.summons[i];
      if (!s.alive) {
        this.summons.splice(i, 1);
        continue;
      }
      if (s.lifetime > 0) {
        s.lifetime -= dt;
        if (s.lifetime <= 0) {
          s.alive = false;
          this.summons.splice(i, 1);
          continue;
        }
      }
      if (s.shieldT > 0) {
        s.shieldT -= dt;
        if (s.shieldT <= 0) s.shield = 0;
      }
      if (s.attackCd > 0) s.attackCd -= dt;
      if (s.attackCd <= 0) {
        let tgt = null, bd = 0.85 * 0.85;
        for (const e of this.enemies) {
          if (!e.alive || e.flyingFlag) continue;
          const dd = d2(e, s);
          if (dd < bd && e.progress >= s.progress - 0.6 && e.progress <= s.progress + 1) {
            bd = dd;
            tgt = e;
          }
        }
        if (tgt) {
          s.attackCd = s.interval * (1 - Math.min(0.3, s.atkSpeedBuff || 0));
          s.attackCount++;
          const dmg = s.dmg * (s.dmgMult || 1) * (1 + (this.hasSynergy("syn_kipchak_curtain") ? 0 : 0));
          if (s.towerUid && this.hasSynergy("syn_kipchak_curtain")) {
          }
          const src = {
            dmg,
            damageType: "physical",
            dmgMult: 1,
            critChance: 0.05,
            critMult: 1.6,
            flatPen: 0,
            pctPen: 0,
            shieldMult: 1,
            tags: ["melee"],
            sourceKind: "tower",
            sourceTowerUid: s.towerUid,
            label: "summon",
            canCrit: true,
            onHit: {}
          };
          if (s.towerUid && (this.towerMap[s.towerUid] && this.towerMap[s.towerUid].level >= 4 && this.towerMap[s.towerUid].branch === "B" && this.towerMap[s.towerUid].baseId === "chagatai_antibeast")) {
          }
          this.dealHit(tgt, src);
          this.pushEvent({ type: "melee", from: { x: s.x, y: s.y }, to: { x: tgt.x, y: tgt.y }, dmg: Math.floor(dmg) });
          if (s.chill && tgt.alive) this.addSlow(tgt, 0.2, 0.3, "batuChill");
        } else s.attackCd = 0.1;
      }
    }
  }
  damageSummon(s, dmg, attacker) {
    if (!s.alive) return;
    const mit = 100 / (100 + s.armor + (this.hasSynergy("syn_kipchak_curtain") ? 15 : 0));
    let val = dmg * mit;
    if (s.shield > 0) {
      const ab = Math.min(s.shield, val);
      s.shield -= ab;
      val -= ab;
    }
    s.hp -= val;
    if (s.reflect && attacker) this.hitEnemyRaw(attacker, val * s.reflect, "physical", { show: false });
    if (s.hp <= 0) {
      s.alive = false;
      const t = this.towerMap[s.towerUid];
      if (t) t.summonRespawnCd = Math.max(t.summonRespawnCd, 0.6);
      if (this.hasSynergy("syn_kipchak_curtain")) {
        for (const o of this.summons) {
          if (o.alive && o !== s && d2(o, s) <= 1.5 * 1.5) {
            o.shield = Math.max(o.shield, o.maxHp * 0.2);
            o.shieldT = 4;
          }
        }
      }
      if (s.defId === "horde_rider" && this.towerMap[s.towerUid] && this.towerMap[s.towerUid].branch === "B" && this.towerMap[s.towerUid].baseId === "goldenhorde_barracks") {
        for (const o of this.summons) if (o.alive && o !== s && d2(o, s) <= 2 * 2) o.hp = Math.min(o.maxHp, o.hp + o.maxHp * 0.12);
      }
      this.pushEvent({ type: "summonDie", x: s.x, y: s.y });
    }
  }
  // ---------- 敌人更新 ----------
  updateEnemies(dt) {
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (!e.alive) continue;
      this.updateStatuses(e, dt);
      if (!e.alive) continue;
      const p = this.posAt({ route: e.route, len: e.routeLen }, e.progress);
      e.x = p.x;
      e.y = p.y;
      e.inBeacon = false;
      e.revealedByBeacon = false;
      for (const t of this.towers) {
        if (t.dead || t.baseId !== "beacon_tower" || t.frozen > 0) continue;
        const spec = this.getTowerSpec(t);
        const d = Math.sqrt(d2({ x: t.x + 0.5, y: t.y + 0.5 }, e));
        if (d <= spec.range + e.radius) {
          e.inBeacon = true;
          this.addReveal(e, 0.4);
          break;
        }
      }
      if (this.time < e.stealthUntil && !(e.revealedT > this.time) && e.st.reveal <= 0) {
      } else if (e.stealthed) {
        e.stealthed = false;
      }
      if (e.st.reveal > 0) e.revealedT = Math.max(e.revealedT, this.time + 0.05);
      if (e.isBoss) this.updateBoss(e, dt);
      if (!e.isBoss) this.updateEnemyAbilities(e, dt);
      let move = true;
      if (e.st.stun > 0 || e.st.root > 0 || e.st.confuse > 0) move = false;
      if (e.wallBlocked) {
        move = false;
        e.wallBlocked = false;
      }
      for (const dec of this.decoys) {
        if (dec.alive && d2(dec, e) <= (dec.radius + e.radius) ** 2) {
          move = false;
          const dmg = (e.isBoss ? 22 : 14) * Math.sqrt(this.node.difficulty) * dt;
          dec.hp -= dmg;
          if (dec.hp <= 0) {
            this.explodeDecoy(dec);
          }
          break;
        }
      }
      for (const z of this.heroZones) {
        if (z.kind === "icewall" && d2(z, e) <= (z.radius + 0.4) ** 2) {
          if (!e.isBoss) {
            move = false;
            e.rootVisual = 0.1;
          }
          break;
        }
      }
      let blocker = null;
      if (move && !e.flyingFlag && !e.tags.includes("flying_naval")) {
        for (const s of this.summons) {
          if (!s.alive) continue;
          if (s.towerUid === e.ignoreSummonUid) continue;
          if (e.progress >= s.progress - 0.32 && e.progress <= s.progress + 0.65) {
            const already = e.blockSummon === s.uid;
            if (already || (s.blockedCount || 0) < s.blockCount) {
              if (!already) {
                s.blockedCount = (s.blockedCount || 0) + 1;
              }
              e.blockSummon = s.uid;
              blocker = s;
              break;
            }
          }
        }
        if (!blocker && e.blockSummon) {
          const s = this.summons.find((x) => x.uid === e.blockSummon);
          if (s && s.alive && e.progress >= s.progress - 0.32 && e.progress <= s.progress + 0.65 && e.blockSummon === s.uid) blocker = s;
          else e.blockSummon = null;
        }
      }
      if (blocker) {
        move = false;
        e.blockTimer = (e.blockTimer || 0) + dt;
        if (e.blockTimer >= 1) {
          e.blockTimer -= 1;
          const baseDmg = (e.isBoss ? 55 : e.tags.includes("heavy_armor") ? 30 : 18) * Math.sqrt(this.node.difficulty) * (e.atkDownT > 0 ? 0.75 : 1);
          this.damageSummon(blocker, baseDmg, e);
        }
        if (!blocker.alive) {
          e.blockSummon = null;
          if (blocker.blockedCount) blocker.blockedCount = Math.max(0, blocker.blockedCount - 1);
        }
      } else if (e.blockSummon) {
        e.blockSummon = null;
      }
      if (move) {
        if (e.st.fear > 0) {
          const sp = this.effectiveSpeed(e);
          e.progress = Math.max(0, e.progress - sp * 0.85 * dt);
        } else if (e.mamlukRetreat > 0) {
          e.mamlukRetreat -= dt;
        } else if (e.retreatState === "warn" || e.retreatState === "pull") {
        } else {
          const sp = this.effectiveSpeed(e);
          e.progress += sp * dt;
        }
      }
      if (e.progress >= e.routeLen) {
        this.leakEnemy(e);
        continue;
      }
      if (e.hitFlash > 0) e.hitFlash -= dt;
      if (e.pctTimer > 0) {
        e.pctTimer -= dt;
      }
      if (e.atkDownT > 0) e.atkDownT -= dt;
      if (e.chargeT > 0) e.chargeT -= dt;
      if (e.retreatState === "charge") {
        e.chargeTimer -= dt;
        if (e.chargeTimer <= 0) {
          e.chargeTimer = 0;
          e.retreatState = "idle";
          e.charging = false;
        }
      }
      if (e.poisonVulnT > 0) {
        e.poisonVulnT -= dt;
        if (e.poisonVulnT <= 0) e.st.poisonVuln = 0;
      }
    }
  }
  updateStatuses(e, dt) {
    const st = e.st;
    if (st.stun > 0) st.stun = Math.max(0, st.stun - dt);
    if (st.root > 0) st.root = Math.max(0, st.root - dt);
    if (st.fear > 0) st.fear = Math.max(0, st.fear - dt);
    if (st.confuse > 0) st.confuse = Math.max(0, st.confuse - dt);
    if (st.blind > 0) st.blind = Math.max(0, st.blind - dt);
    if (st.reveal > 0) st.reveal = Math.max(0, st.reveal - dt);
    if (st.shieldBreakVuln > 0) st.shieldBreakVuln = Math.max(0, st.shieldBreakVuln - dt);
    for (const key of ["slow", "vuln", "armorPctList", "armorFlatList"]) {
      const list = st[key];
      if (list && list.length) {
        for (let i = list.length - 1; i >= 0; i--) {
          list[i].remain -= dt;
          if (list[i].remain <= 0) list.splice(i, 1);
        }
      }
    }
    st.dotAcc = (st.dotAcc || 0) + dt;
    while (st.dotAcc >= 0.5) {
      st.dotAcc -= 0.5;
      if (st.burn.length) {
        let dps = 0;
        for (const b of st.burn) dps += b.dps;
        const type = st.burn[0].type || "alchemy";
        this.dotTick(e, dps * 0.5, type, "\u707C\u70E7");
      }
      if (st.bleed.length) {
        let dps = 0;
        for (const b of st.bleed) dps += b.dps;
        const moving = st.stun <= 0 && st.root <= 0 && st.fear <= 0 && e.mamlukRetreat <= 0;
        this.dotTick(e, dps * 0.5 * (moving ? 1.3 : 1), "physical", "\u6D41\u8840");
      }
    }
    for (let i = st.burn.length - 1; i >= 0; i--) {
      st.burn[i].remain -= dt;
      if (st.burn[i].remain <= 0) st.burn.splice(i, 1);
    }
    for (let i = st.bleed.length - 1; i >= 0; i--) {
      st.bleed[i].remain -= dt;
      if (st.bleed[i].remain <= 0) st.bleed.splice(i, 1);
    }
  }
  dotTick(e, amount, type, label) {
    if (!e.alive || amount <= 0) return;
    let mit = 1;
    if (type === "physical") mit = 100 / (100 + Math.max(0, e.armorBase - this.sumList(e.st.armorFlatList)));
    else if (type === "alchemy") mit = 100 / (100 + e.resBase);
    let val = Math.max(1, Math.floor(amount * mit));
    this.hitEnemyRaw(e, val, "true", { sourceKind: "dot", show: false, label });
  }
  updateEnemyAbilities(e, dt) {
    const id = e.defId;
    e.abilityTimer += dt;
    if (e.tags.includes("ranged_slinger")) {
      if (e.abilityTimer >= 2.8) {
        e.abilityTimer = 0;
        let tgt = null, bd = 2.6 * 2.6;
        for (const s of this.summons) {
          if (!s.alive) continue;
          const dd = d2(e, s);
          if (dd <= bd) {
            bd = dd;
            tgt = s;
          }
        }
        if (tgt) {
          const dmg = (e.isBoss ? 30 : 14) * Math.sqrt(this.node.difficulty);
          this.damageSummon(tgt, dmg, null);
          this.pushEvent({ type: "enemyShot", from: { x: e.x, y: e.y }, to: { x: tgt.x, y: tgt.y } });
        }
      }
    }
    if (e.tags.includes("purify_support")) {
      if (e.abilityTimer >= 8) {
        e.abilityTimer = 0;
        for (const o of this.enemies) {
          if (!o.alive || d2(o, e) > 2 * 2) continue;
          if (o === e || id === "enemy_mamluk_lancer" && o.isBoss) {
            this.cleanseEnemy(o);
            o.hp = Math.min(o.maxHp, o.hp + o.maxHp * 0.08);
            this.pushEvent({ type: "cleanse", x: o.x, y: o.y });
          }
        }
      }
    }
    if (id === "enemy_delhi_elephant" || id === "enemy_java_war_elephant") {
      if (e.abilityTimer >= 7 || e.abilityTimer >= 5.5) {
        e.abilityTimer = 0;
        for (const s of this.summons) {
          if (s.alive && d2(s, e) <= 1.8 * 1.8) {
            s.stunned = 1.8;
            s.attackCd = Math.max(s.attackCd, 1.8);
          }
        }
        if (id === "enemy_java_war_elephant") {
          for (const t of this.towers) if (!t.dead && d2({ x: t.x + 0.5, y: t.y + 0.5 }, e) <= 2.2 * 2.2) t.atkSlowT = 3;
        }
        this.pushEvent({ type: "stomp", x: e.x, y: e.y, radius: 1.8 });
      }
    }
    if (id === "enemy_kamikaze_samurai" && !e.enraged && e.hp <= e.maxHp * 0.3) {
      e.enraged = true;
      this.pushEvent({ type: "enrage", uid: e.uid });
    }
    if (id === "enemy_mamluk_lancer" && !e.retreatDone && e.hp <= e.maxHp * 0.6) {
      e.retreatDone = true;
      e.mamlukRetreat = 1.8;
      e.progress = Math.max(0, e.progress - 1.2);
      this.cleanseEnemy(e);
      e.chargeT = 3;
      this.pushEvent({ type: "retreat", uid: e.uid, x: e.x, y: e.y });
    }
  }
  cleanseEnemy(e) {
    e.st.burn = [];
    e.st.bleed = [];
    e.st.slow = [];
    e.st.vuln = [];
    e.st.armorPctList = [];
    e.st.armorFlatList = [];
    e.st.stun = 0;
    e.st.root = 0;
    e.st.fear = 0;
    e.st.poisonVuln = 0;
    e.st.slowImmune = 2;
  }
  // ---------- Boss ----------
  updateBoss(e, dt) {
    const id = e.defId;
    e.skillT = (e.skillT || 0) + dt;
    e.skillT2 = (e.skillT2 || 0) + dt;
    if (id === "boss_jalal") {
      if (e.skillT >= 10) {
        e.skillT = 0;
        e.progress = Math.min(e.routeLen - 0.1, e.progress + 1.4);
        for (let i = 0; i < 3; i++) this.spawnEnemy("enemy_khwarazm_raider", { progress: Math.max(0, e.progress - 1.2), startIdx: e.startIdx, careful: true });
        this.pushEvent({ type: "bossSkill", boss: id, name: "\u7A81\u8FDB\u53EC\u9A91", x: e.x, y: e.y });
      }
      if (e.phase < 2 && e.hp <= e.maxHp * 0.5) {
        e.phase = 2;
        e.dodge = 0.25;
        e.speedMult *= 1.2;
        this.pushEvent({ type: "bossPhase", boss: id, phase: 2, x: e.x, y: e.y });
      }
    } else if (id === "boss_bahadur") {
      if (e.skillT >= 9) {
        e.skillT = 0;
        e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.03);
        for (const s of this.summons) if (s.alive && d2(s, e) <= 2.2 * 2.2) {
          s.stunned = 2;
          s.attackCd = Math.max(s.attackCd, 2);
        }
        this.pushEvent({ type: "bossSkill", boss: id, name: "\u8C61\u7FA4\u8DF5\u8E0F", x: e.x, y: e.y, radius: 2.2 });
      }
      if (e.phase < 2 && e.hp <= e.maxHp * 0.4) {
        e.phase = 2;
        e.speedMult *= 1.12;
        this.pushEvent({ type: "bossPhase", boss: id, phase: 2, x: e.x, y: e.y });
      }
    } else if (id === "boss_baghdad") {
      if (e.shield > 0) {
        if (e.skillT >= 11) {
          e.skillT = 0;
          let best = null, bd = 1e9;
          for (const t of this.towers) {
            if (t.dead) continue;
            const dd = d2({ x: t.x + 0.5, y: t.y + 0.5 }, e);
            if (dd < bd) {
              bd = dd;
              best = t;
            }
          }
          if (best) {
            best.frozen = Math.max(best.frozen, 2);
            this.pushEvent({ type: "bossSkill", boss: id, name: "\u57CE\u58C1\u53CD\u51FB", x: best.x, y: best.y, freeze: true });
          }
        }
      } else if (e.phase < 2) {
      }
    } else if (id === "boss_bela") {
      if (e.skillT >= 16) {
        e.skillT = 0;
        for (let i = 0; i < 2; i++) this.spawnEnemy("enemy_teutonic_warden", { progress: 0.4 + i * 0.8, startIdx: e.startIdx });
        for (let i = 0; i < 4; i++) this.spawnEnemy("enemy_polish_lancer", { progress: 0.2 + i * 0.5, startIdx: e.startIdx });
        this.pushEvent({ type: "bossSkill", boss: id, name: "\u51B0\u6CB3\u589E\u63F4", x: e.x, y: e.y });
      }
      if (e.phase < 2 && e.hp <= e.maxHp * 0.5) {
        e.phase = 2;
        e.shield += e.maxHp * 0.2;
        e.maxShield = Math.max(e.maxShield, e.shield);
        this.cleanseEnemy(e);
        this.pushEvent({ type: "bossPhase", boss: id, phase: 2, x: e.x, y: e.y });
      }
    } else if (id === "boss_hojo") {
      if (e.skillT >= 18) {
        e.skillT = 0;
        this.triggerTyphoon("boss_hojo");
        this.pushEvent({ type: "bossSkill", boss: id, name: "\u6CA7\u6E9F\u98CE\u66B4", x: e.x, y: e.y });
      }
      if (e.phase < 2 && e.hp <= e.maxHp * 0.5) {
        e.phase = 2;
        for (let i = 0; i < 6; i++) this.spawnEnemy("enemy_wakou_skiff", { progress: Math.max(0, e.progress - 1 - i * 0.5), startIdx: 0 });
        this.pushEvent({ type: "bossPhase", boss: id, phase: 2, x: e.x, y: e.y });
      }
    } else if (id === "boss_viet_java_tran") {
      if (e.skillT >= 10) {
        e.skillT = 0;
        e.stealthUntil = this.time + 3;
        const cands = this.towers.filter((t) => !t.dead && (t.slotType === "B" || this.nearWater(t.x, t.y)));
        if (cands.length) {
          const t = cands[Math.floor(this.rng() * cands.length)];
          t.frozen = Math.max(t.frozen, 5);
          this.pushEvent({ type: "bossSkill", boss: id, name: "\u767D\u85E4\u6697\u6869", x: t.x, y: t.y, freeze: true });
        }
      }
      if (e.phase < 2 && e.hp <= e.maxHp * 0.55) {
        e.phase = 2;
        this.pushEvent({ type: "bossPhase", boss: id, phase: 2, x: e.x, y: e.y });
      }
    } else if (id === "boss_viet_java_raden") {
      if (e.skillT >= 8) {
        e.skillT = 0;
        for (const t of this.towers) {
          if (!t.dead && d2({ x: t.x + 0.5, y: t.y + 0.5 }, e) <= 2.5 * 2.5) t.atkSlowT = 3;
        }
        this.pushEvent({ type: "bossSkill", boss: id, name: "\u8C61\u9635\u8DF5\u8E0F", x: e.x, y: e.y, radius: 2.5 });
      }
      if (e.phase < 2 && e.hp <= e.maxHp * 0.55) {
        e.phase = 2;
        this.pushEvent({ type: "bossPhase", boss: id, phase: 2, x: e.x, y: e.y });
      }
    } else if (id === "boss_baibars") {
      if (e.retreatState === "warn") {
        e.retreatTimer -= dt;
        if (e.retreatTimer <= 0) {
          e.retreatState = "pull";
          e.retreatTimer = 0.8;
          this.pushEvent({ type: "bossRetreat", boss: id, stage: "pull", x: e.x, y: e.y });
        }
      } else if (e.retreatState === "pull") {
        e.retreatTimer -= dt;
        e.progress = Math.max(0, e.progress - 2.8 / 0.8 * dt);
        if (e.retreatTimer <= 0) {
          e.retreatState = "idle";
          e.phase = 2;
          e.skillT2 = 0;
          this.pushEvent({ type: "bossPhase", boss: id, phase: 2, x: e.x, y: e.y });
        }
      } else if (e.retreatState === "idle" && e.phase >= 2 && !e.chargeStarted) {
        e.skillT2 += dt;
        if (e.skillT2 >= 3) {
          e.chargeStarted = true;
          e.charging = true;
          e.chargeTimer = 6;
          e.phase = 3;
          e.armorBase += 40;
          this.pushEvent({ type: "bossPhase", boss: id, phase: 3, charge: true, x: e.x, y: e.y });
        }
      }
      if (e.chargeStarted && e.chargeTimer <= 0) {
        e.charging = false;
        e.phase = 3;
        e.armorBase = Math.max(0, e.armorBase - 0);
        e.chargeStarted = true;
      }
      if (e.skillT >= 12) {
        e.skillT = 0;
        for (let i = 0; i < 2; i++) this.spawnEnemy("enemy_mamluk_archer", { progress: Math.max(0, e.progress - 1.2), startIdx: e.startIdx });
        this.pushEvent({ type: "bossSkill", boss: id, name: "\u7981\u536B\u9F13\u821E", x: e.x, y: e.y });
      }
    }
  }
  startBaibarsRetreat(e) {
    e.retreatDone = true;
    e.retreatState = "warn";
    e.retreatTimer = 1.2;
    e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.08);
    this.cleanseEnemy(e);
    this.pushEvent({ type: "bossRetreat", boss: e.defId, stage: "warn", x: e.x, y: e.y });
  }
  onBaghdadBroken(e) {
    e.shieldBroken = true;
    e.phase = 2;
    e.speedBase = 0.78;
    e.charging = false;
    e.hasWall = false;
    this.wallIntact = false;
    for (let i = 0; i < 4; i++) this.spawnEnemy("enemy_abbasid_shield", { progress: Math.max(0, e.progress - 1.5 - i * 0.6), startIdx: e.startIdx });
    this.spawnEnemy("enemy_syrian_cleric", { progress: Math.max(0, e.progress - 2.4), startIdx: e.startIdx });
    this.pushEvent({ type: "bossPhase", boss: e.defId, phase: 2, x: e.x, y: e.y, wallBreak: true });
  }
  // ---------- 女英雄更新 / 大招 ----------
  updateHeroes(dt) {
    for (const h of this.heroes) {
      if (h.cd > 0) h.cd = Math.max(0, h.cd - dt);
      const ht = this.towerMap[h.towerUid];
      if (!ht || ht.dead) {
        h.towerUid = null;
        continue;
      }
      const cfg = heroById[h.heroId];
      let cdMax = cfg.cd * (1 - (h.stars >= 2 ? 0.1 : 0) - (this.buffs.heroCdReduce || 0) - 0.12 * (this.hasSynergy("syn_silk_road") ? 1 : 0) - 0.18 * (this.hasSynergy("syn_tengri_majesty") ? 1 : 0));
      for (const o of this.towers) {
        if (o.dead) continue;
        const os = this.getTowerSpec(o);
        if (os.attackType === "aura_econ" && os.heroCdReduce && d2({ x: o.x + 0.5, y: o.y + 0.5 }, { x: ht.x + 0.5, y: ht.y + 0.5 }) <= (os.range + 0.43) ** 2) {
          cdMax *= 1 - os.heroCdReduce;
        }
      }
      h.cdMax = Math.max(6, cdMax);
      if (h.cd > h.cdMax) h.cd = h.cdMax;
      if (h.auto && h.cd <= 0 && this.phase === "combat" && this.enemies.some((e) => e.alive && this.canTarget(e))) {
        this.castUlt(h.heroId);
      }
    }
  }
  castUlt(heroId) {
    const h = this.heroByIdInBattle(heroId);
    if (!h || h.cd > 0) return false;
    if (this.phase !== "combat") return false;
    if (!h.towerUid || !this.towerMap[h.towerUid] || this.towerMap[h.towerUid].dead) return false;
    const ht = this.towerMap[h.towerUid];
    const center = { x: ht.x + 0.5, y: ht.y + 0.5 };
    const mult = h.ultMult * (1 + (this.buffs.allStats || 0));
    const enemiesAlive = this.enemies.filter((e) => e.alive);
    if (!enemiesAlive.length) return false;
    const densest = (radius, filter) => {
      let best = null, bestN = -1;
      for (const e of enemiesAlive) {
        if (filter && !filter(e)) continue;
        let n = 1;
        for (const o of enemiesAlive) if (o !== e && d2(o, e) <= radius * radius) n++;
        if (n > bestN || n === bestN && e.routeLen - e.progress < (best ? best.routeLen - best.progress : 1e9)) {
          bestN = n;
          best = e;
        }
      }
      return best;
    };
    const cfg = heroById[heroId];
    const ultName = HERO_ULT_NAME[heroId] || "";
    let evt = { type: "ult", heroId, name: ultName, x: center.x, y: center.y };
    switch (heroId) {
      case "hero_genghis": {
        const dmg = 420 * mult;
        for (const e of enemiesAlive) {
          this.dealHeroHit(e, dmg, "physical", { label: "\u82CD\u72FC\u53F7\u4EE4", vuln: 0, armorZero: false });
          if (e.alive) {
            this.addArmorPct(e, 0.25, 3, "genghis");
            this.addSlow(e, 0.3, 1.5, "genghis");
            this.knockback(e, 1.1);
          }
        }
        evt = Object.assign(evt, { x: 8, y: 4.5, radius: 12 });
        break;
      }
      case "hero_subutai": {
        const tgt = densest(2.2);
        const z = { kind: "subutai", x: tgt.x, y: tgt.y, radius: 2.2, remain: 4.5, tickAcc: 0, dmg: 165 * mult, dmgType: "physical" };
        this.heroZones.push(z);
        for (const e of enemiesAlive) if (d2(e, z) <= (2.2 + e.radius) ** 2) this.addArmorFlat(e, 9999, 5, "subutai");
        evt = Object.assign(evt, { x: tgt.x, y: tgt.y, radius: 2.2 });
        break;
      }
      case "hero_hulagu": {
        const tgt = densest(2.6);
        const dmg = 260 * mult;
        for (let k = 0; k < 3; k++) {
          this.pendingImpacts.push({
            time: this.time + k * 0.35,
            x: tgt.x + (this.rng() - 0.5) * 1.2,
            y: tgt.y + (this.rng() - 0.5) * 1.2,
            radius: 2.6,
            kind: "hero",
            heroId,
            hit: { dmg, damageType: "hybrid", dmgMult: 1, critChance: 0, shieldMult: 3, tags: [], sourceKind: "hero", label: "\u661F\u5760\u706B\u96E8", canCrit: false }
          });
        }
        this.heroZones.push({ kind: "fire", x: tgt.x, y: tgt.y, radius: 2.6, remain: 9 + (this.hasHeroSyn("firepowder") ? 2 : 0), tickAcc: 0, dps: 110 * (1 + 0.08 * 0), dmgMult: 1 });
        evt = Object.assign(evt, { x: tgt.x, y: tgt.y, radius: 2.6, fire: true });
        break;
      }
      case "hero_kublai": {
        const dmg = 520 * mult;
        for (const e of enemiesAlive) {
          this.dealHeroHit(e, dmg, "physical", { label: "\u767E\u94F3\u9F50\u9E23\xB7\u6D77\u4E1C\u9752", tags: ["gunpowder"] });
        }
        this.towerSpeedBuffUntil = this.time + 6;
        this.towerSpeedBuffMult = 0.3;
        evt = Object.assign(evt, { x: 8, y: 4.5, radius: 12 });
        break;
      }
      case "hero_batu": {
        const tgt = densest(2);
        const wall = {
          kind: "icewall",
          x: tgt.x,
          y: tgt.y,
          radius: 1.6,
          remain: 5.5,
          tickAcc: 0,
          onEnd: () => {
            for (const e of this.enemies) if (e.alive && d2(e, wall) <= (1.6 + e.radius) ** 2) this.hitEnemyRaw(e, 220 * mult, "alchemy", { sourceKind: "hero", label: "\u971C\u5E55\u94C1\u58C1" });
            this.pushEvent({ type: "explosion", x: wall.x, y: wall.y, radius: 1.6, kind: "ice" });
          }
        };
        this.heroZones.push(wall);
        evt = Object.assign(evt, { x: tgt.x, y: tgt.y, radius: 1.6, ice: true });
        break;
      }
      case "hero_chagatai": {
        const top = enemiesAlive.slice().sort((a, b) => b.hp + b.shield - (a.hp + a.shield)).slice(0, 3);
        for (const e of top) {
          this.addStun(e, 2.4, "chagatai");
          this.addVuln(e, 0.45, 5, "chagatai");
        }
        evt = Object.assign(evt, { x: top[0] ? top[0].x : center.x, y: top[0] ? top[0].y : center.y, radius: 2, targets: top.map((e) => ({ x: e.x, y: e.y })) });
        break;
      }
      case "hero_tolui": {
        const tgt = densest(2.4);
        this.decoys.push({ uid: "d" + this.uid++, x: tgt.x, y: tgt.y, radius: 2.4, remain: (cfg.tauntSec || 4.5) + (h.star3 ? 0.6 : 0), hp: 400 + 120 * h.level, maxHp: 400 + 120 * h.level, alive: true, dmg: 310 * mult, armorBreak: 0.2 });
        evt = Object.assign(evt, { x: tgt.x, y: tgt.y, radius: 2.4, decoy: true });
        break;
      }
      case "hero_guokan": {
        const tgt = densest(2.1);
        for (const e of enemiesAlive) {
          if (d2(e, tgt) <= (2.1 + e.radius) ** 2) {
            this.dealHeroHit(e, 460 * mult, "true", { label: "\u706B\u836F\u8F70\u9E23", shieldMult: 2, tags: ["gunpowder"], slow: 0 });
            if (e.alive && !e.isBoss) this.knockback(e, 0.8);
          }
        }
        this.pushEvent({ type: "explosion", x: tgt.x, y: tgt.y, radius: 2.1, kind: "thunder" });
        evt = Object.assign(evt, { x: tgt.x, y: tgt.y, radius: 2.1 });
        break;
      }
      case "hero_jebe": {
        const tgt = enemiesAlive.slice().sort((a, b) => b.hp + b.shield - (a.hp + a.shield))[0];
        let dmg = 540 * mult;
        if (tgt.hp / tgt.maxHp < 0.35) dmg *= 1.6;
        this.dealHeroHit(tgt, dmg, "physical", { label: "\u4E00\u7BAD\u7EDD\u6740" });
        const dx = tgt.x - center.x, dy = tgt.y - center.y;
        const len = Math.max(1e-3, Math.hypot(dx, dy));
        const ux = dx / len, uy = dy / len;
        for (const e of enemiesAlive) {
          if (e === tgt) continue;
          const ex = e.x - center.x, ey = e.y - center.y;
          const proj = ex * ux + ey * uy;
          if (proj < 0 || proj > 12) continue;
          const perp = Math.abs(ex * uy - ey * ux);
          if (perp <= 0.4 + e.radius) this.dealHeroHit(e, dmg * 0.5, "physical", { label: "\u4E00\u7BAD\u7EDD\u6740" });
        }
        evt = Object.assign(evt, { x: tgt.x, y: tgt.y, from: center, pierce: true });
        break;
      }
      case "hero_jelme": {
        const near = enemiesAlive.filter((e) => d2(e, center) <= (3.4 + e.radius) ** 2).slice(0, 6);
        const list = near.length ? near : enemiesAlive.slice(0, 6);
        const dmg = 180 * mult;
        for (const e of list) this.dealHeroHit(e, dmg, "physical", { label: "\u72FC\u77E2\u9F50\u53D1" });
        evt = Object.assign(evt, { radius: 3.4, targets: list.map((e) => ({ x: e.x, y: e.y })) });
        break;
      }
      case "hero_muqali": {
        for (const s of this.summons) {
          if (!s.alive) continue;
          s.hp = s.maxHp;
          s.shield = s.maxHp * 0.25;
          s.shieldT = 4;
          s.atkSpeedBuff = Math.max(s.atkSpeedBuff || 0, 0.3);
          s.atkSpeedBuffT = 4;
        }
        evt = Object.assign(evt, { x: center.x, y: center.y, radius: 3 });
        break;
      }
      case "hero_uriyangkhadai": {
        const tgt = densest(1.9);
        for (const e of enemiesAlive) {
          if (d2(e, tgt) <= (1.9 + e.radius) ** 2) {
            this.dealHeroHit(e, 240 * mult, "alchemy", { label: "\u5947\u5175\u6D89\u9669", reveal: 6 });
            this.addSlow(e, 0.3, 3, "uriyang");
          }
        }
        this.heroZones.push({ kind: "oilfire", x: tgt.x, y: tgt.y, radius: 1.9, remain: 3, tickAcc: 0, dps: 80 });
        evt = Object.assign(evt, { x: tgt.x, y: tgt.y, radius: 1.9, smoke: true });
        break;
      }
      case "hero_rum_sultan": {
        const tgt = densest(2.2);
        for (const e of enemiesAlive) {
          if (d2(e, tgt) <= (2.2 + e.radius) ** 2) this.dealHeroHit(e, 150 * mult, "alchemy", { label: "\u53CC\u9E70\u63F4\u519B", burn: 40, burnDur: 3 });
        }
        const r = this.getRoute(0, false, this.iceFrozen);
        if (r) {
          for (let i = 0; i < 4; i++) {
            const prog = clamp((enemiesAlive[0] ? enemiesAlive[0].progress : 5) - 0.4 - i * 0.35, 0.2, r.len - 0.5);
            const p = this.posAt(r, prog);
            this.summons.push({
              uid: "s" + this.uid++,
              towerUid: null,
              defId: "rum_elite",
              hp: 300,
              maxHp: 300,
              armor: 45,
              dmg: 32 * (1 + (this.buffs.allStats || 0)),
              interval: 1,
              blockCount: 2,
              reflect: 0,
              route: r.route,
              routeLen: r.len,
              startIdx: 0,
              progress: prog,
              x: p.x,
              y: p.y,
              alive: true,
              attackCd: 0,
              attackCount: 0,
              shield: 0,
              shieldT: 0,
              lifetime: 12,
              isRum: true,
              dmgMult: 1,
              level: 3,
              atkSpeedBuff: 0
            });
          }
        }
        evt = Object.assign(evt, { x: tgt.x, y: tgt.y, radius: 2.2 });
        break;
      }
      default:
        break;
    }
    h.cd = h.cdMax;
    this.stats.ults++;
    this.pushEvent(evt);
    if (this.hasSynergy("syn_tengri_majesty")) {
      for (const e of enemiesAlive) {
        if (!e.alive) continue;
        if (e.st.slow.length || e.st.burn.length || e.st.vuln.length) {
          if (e.isBoss) this.addRoot(e, 0.5, "tengri");
          else this.addRoot(e, 1, "tengri");
        }
      }
    }
    return true;
  }
  updateDecoys(dt) {
    for (let i = this.decoys.length - 1; i >= 0; i--) {
      const d = this.decoys[i];
      d.remain -= dt;
      if (d.remain <= 0 || d.hp <= 0) {
        this.explodeDecoy(d);
      }
    }
  }
  explodeDecoy(d) {
    if (!d.alive) return;
    d.alive = false;
    this.decoys = this.decoys.filter((x) => x !== d);
    for (const e of this.enemies) {
      if (e.alive && d2(e, d) <= (d.radius + e.radius) ** 2) {
        this.dealHeroHit(e, d.dmg, "physical", { label: "\u8BF1\u654C\u6DF1\u5165" });
        this.addArmorPct(e, d.armorBreak || 0.2, 4, "tolui");
        if (d.stunOnEnd) this.addStun(e, 1.2, "tolui");
      }
    }
    this.pushEvent({ type: "explosion", x: d.x, y: d.y, radius: d.radius, kind: "decoy" });
  }
  // ---------- 延迟弹道与打击 ----------
  updatePendingImpacts(dt) {
    for (let i = this.pendingImpacts.length - 1; i >= 0; i--) {
      const im = this.pendingImpacts[i];
      if (this.time < im.time) continue;
      this.pendingImpacts.splice(i, 1);
      const hitSrc = im.hit;
      const targets = this.enemies.filter((e) => e.alive && (im.kind === "hero" || this.canTarget(e)) && d2(e, im) <= (im.radius + e.radius) ** 2);
      if (im.kind === "parabolic") {
        let critRes = null;
        for (let j = 0; j < targets.length; j++) {
          const e = targets[j];
          const src = Object.assign({}, hitSrc, { onHit: im.onHit });
          if (j === 0) {
            if (im.forceCrit) src.forceCrit = true;
            critRes = this.dealHit(e, src);
          } else {
            src.forceCritResult = critRes ? critRes.crit : false;
            this.dealHit(e, src);
          }
          if (e.alive) {
            if (im.onHit.stunSec) this.addStun(e, im.onHit.stunSec, "thunder");
            if (im.onHit.armorBreakPct) this.addArmorPct(e, im.onHit.armorBreakPct, 4, "counterweight");
            if (im.onHit.burnDps) this.addBurn(e, im.onHit.burnDps * (hitSrc.dmgMult || 1), im.onHit.burnDur || 4, hitSrc.maxBurnStacks || 2, "alchemy");
            if (im.onHit.armorBreakPct && this.hasSynergy("syn_desert_beacon")) {
            }
          }
        }
        this.pushEvent({ type: "impact", x: im.x, y: im.y, radius: im.radius, dmgType: hitSrc.damageType, attackType: "parabolic_aoe", crit: critRes ? critRes.crit : false });
      } else if (im.kind === "hero") {
        for (const e of targets) this.dealHit(e, im.hit);
        this.pushEvent({ type: "impact", x: im.x, y: im.y, radius: im.radius, dmgType: "hybrid", hero: true });
      }
    }
  }
  // ---------- 泄漏 / 击杀 / 清波 ----------
  leakEnemy(e) {
    if (!e.alive) return;
    e.alive = false;
    const leak = e.leak || 1;
    this.tentHp = Math.max(0, this.tentHp - leak);
    this.leaked += leak;
    this.stats.leaks += leak;
    this.pushEvent({ type: "leak", x: e.x, y: e.y, uid: e.uid, amount: leak, isBoss: e.isBoss });
    if (this.tentHp <= 0) this.endBattle("defeat");
  }
  killEnemy(e, src) {
    if (!e.alive) return;
    e.alive = false;
    this.stats.kills++;
    let g = e.gold || 0;
    g = Math.round(g * (1 + (this.buffs.killGold || 0)));
    let bonusRate = 0;
    for (const t of this.towers) {
      if (t.dead) continue;
      const sp = this.getTowerSpec(t);
      if (sp.killGoldBonus && d2({ x: t.x + 0.5, y: t.y + 0.5 }, e) <= (sp.range + 0.5) ** 2) {
        bonusRate = Math.max(bonusRate, sp.killGoldBonus);
        if (sp.silverDropChance && this.rng() < sp.silverDropChance) {
          this.bonusSilver += 1;
        }
      }
    }
    if (this.hasSynergy("syn_silk_road")) bonusRate += 0.15;
    if (this.hasHeroSyn("four_dogs") && this.wave <= 5) bonusRate += 0.1;
    if (this.kublaiWaveGold) bonusRate += 0;
    g = Math.round(g * (1 + bonusRate));
    if (e.bonusGold) g += e.bonusGold;
    this.addGold(g);
    if (src.sourceKind === "tower" && src.sourceTowerUid) {
      const t = this.towerMap[src.sourceTowerUid];
      if (t) t.kills = (t.kills || 0) + 1;
    }
    if (e.isBoss) {
      this.bossKills++;
      this.pushEvent({ type: "bossKill", uid: e.uid, x: e.x, y: e.y, boss: e.defId });
      if (this.map.env === "siege_wall") {
        this.wallIntact = false;
      }
    } else {
      if (this.hasHeroSyn("tolui") && e.tags.includes("giant_beast")) {
        this.toluiStacks = Math.min(16, this.toluiStacks + 1);
      }
      if (e.tags.includes("giant_beast")) this.toluiStacks = Math.min(16, this.toluiStacks + 1);
    }
    this.pushEvent({ type: "kill", uid: e.uid, x: e.x, y: e.y, gold: g, boss: e.isBoss, defId: e.defId });
  }
  addGold(n) {
    if (n <= 0) return;
    this.gold += n;
    this.stats.goldEarned += n;
    if (this.waveGoldKublai) this.gold += Math.round(n * 0);
  }
  checkWaveEnd() {
    if (this.phase !== "combat") return;
    if (this.spawnIdx < this.spawnEvents.length) return;
    if (this.enemies.some((e) => e.alive)) return;
    const wd = this.currentWaveData || this.currentWaveSpec(this.wave);
    let bonus = wd.waveBonus || 0;
    const kublaiOnEcon = this.heroes.some((h) => h.heroId === "hero_kublai" && h.towerUid && (() => {
      const t = this.towerMap[h.towerUid];
      return t && (t.baseId === "ordu_pavilion" || t.baseId === "goldenhorde_court" && t.branch === "A");
    })());
    if (kublaiOnEcon) bonus = Math.round(bonus * 1.18);
    this.addGold(bonus);
    this.wavesCleared = this.wave;
    this.waveLog.push({ wave: this.wave, kills: this.stats.kills, leaks: this.leaked, gold: this.gold, tentHp: this.tentHp });
    this.pushEvent({ type: "waveClear", wave: this.wave, bonus });
    if (this.isEndless) {
      this.addSilverReward(15);
      if (this.wave % 5 === 0) {
      }
      if (this.wave % 25 === 0) {
        const envs = ["sandstorm", "jungle_mud", "typhoon"];
        const pick = envs[Math.floor(this.rng() * envs.length)];
        if (!this.endlessEnvs.includes(pick)) this.endlessEnvs.push(pick);
        this.envStacks.push(pick);
        this.pushEvent({ type: "envStack", env: pick });
      }
      this.phase = "prep";
      this.prepRemain = 5;
      return;
    }
    if (this.wave >= this.waveNode.totalWaves) {
      this.endBattle("victory");
      return;
    }
    this.phase = "prep";
    this.prepRemain = this.autoNext ? 8 : 999;
  }
  addSilverReward(n) {
    this.bonusSilver += n;
  }
  endBattle(reason) {
    if (this.finished) return;
    this.finished = true;
    this.phase = reason === "victory" ? "victory" : "defeat";
    let stars = 0;
    if (reason === "victory") stars = this.tentHp >= 20 ? 3 : this.tentHp >= 10 ? 2 : 1;
    this.result = {
      reason,
      stars,
      tentHp: this.tentHp,
      leaked: this.leaked,
      wave: this.wave,
      wavesCleared: this.wavesCleared,
      gold: this.gold,
      kills: this.stats.kills,
      goldEarned: this.stats.goldEarned,
      bonusSilver: this.bonusSilver,
      duration: this.time,
      stats: this.stats,
      bossKills: this.bossKills,
      endless: this.isEndless
    };
    this.pushEvent({ type: "battleEnd", reason, stars });
    if (this.onEnd) this.onEnd(this.result);
  }
  // ---------- 测试接口 ----------
  getState() {
    return {
      phase: this.phase,
      wave: this.wave,
      totalWaves: this.isEndless ? -1 : this.waveNode.totalWaves,
      gold: Math.floor(this.gold),
      tentHp: this.tentHp,
      leaked: this.leaked,
      prepRemain: this.prepRemain,
      speed: this.speed,
      paused: this.paused,
      time: this.time,
      enemies: this.enemies.filter((e) => e.alive).length,
      enemiesList: this.enemies.filter((e) => e.alive).slice(0, 20).map((e) => ({ uid: e.uid, defId: e.defId, hp: Math.round(e.hp), maxHp: Math.round(e.maxHp), shield: Math.round(e.shield), progress: e.progress, isBoss: e.isBoss })),
      towers: this.towers.filter((t) => !t.dead).map((t) => ({ uid: t.uid, defId: this.towerDefId(t), baseId: t.baseId, level: t.level, branch: t.branch, x: t.x, y: t.y, kills: t.kills || 0, invested: t.invested, targetSelector: t.targetSelector, heroId: t.heroId })),
      heroes: this.heroes.map((h) => ({ heroId: h.heroId, towerUid: h.towerUid, cd: h.cd, cdMax: h.cdMax, auto: h.auto })),
      synergies: Array.from(this.synergies),
      commandUsed: this.commandUsed,
      commandCap: this.commandCap,
      env: this.map.env,
      iceFrozen: this.iceFrozen,
      sandActive: this.time < this.sandActiveUntil,
      stats: this.stats,
      result: this.result,
      checkedSynergyList: SYNERGY_LIST.length
    };
  }
};
export {
  BASE,
  BattleEngine,
  CFG,
  DisplayName,
  ENV_INFO,
  MAPS,
  NODE_BUFFS,
  SYNERGY_LIST,
  WAVES,
  bossArtUrl,
  bossById,
  bossIconUrl,
  bossPortraitUrl,
  enemyArtUrl,
  enemyById,
  envName,
  heroById,
  heroIconUrl,
  heroPieceUrl,
  heroPortraitUrl,
  mapCfgById,
  mapSlots,
  nodeById,
  nodeDisplayName,
  specialById,
  towerArtUrl,
  towerById,
  waveNodeById
};
