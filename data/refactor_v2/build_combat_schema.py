#!/usr/bin/env python3
"""
v2 引擎战斗数值契约（combat_schema_v2.json @1.1）
====================================================
结构：verifiedBaseline（逐项标 verified-from-v2.js，含提取位置）
     + proposals（显式提案，经实际 JS 回放调，不得当现状消费）
     + algorithms（机读枚举+参数，无公式字符串）
基线包：dist/refactor-v2/assets/v2.js（SHA256 6c044303…）
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
OUT = ROOT / "data" / "refactor_v2" / "combat_schema_v2.json"

CFG = json.loads((ROOT / "data" / "game_balance_config.json").read_text(encoding="utf-8"))
ENEMY_REGISTRY = [{k: e[k] for k in ("id", "hpMult", "armor", "res", "speed", "leak", "gold")} for e in CFG["enemies"]]
MANIFEST = json.loads((ROOT / "data" / "refactor_v2" / "content_manifest.json").read_text(encoding="utf-8"))
_MU = {l["id"]: l for l in MANIFEST["levelUnlocks"]}
LEVEL_REGISTRY = []
for f in sorted(OUT.parent.glob("level_*.json")):
    if ".frozen." in f.name:
        continue
    c = json.loads(f.read_text(encoding="utf-8"))
    econ = c["economy_v2"]
    mid = c["level"]["id"]
    mu = _MU.get(mid, {"unitsAvailable": [], "heroesUnlocked": [], "heroSlots": 1})
    LEVEL_REGISTRY.append({"file": f.name, "id": mid, "name": c["level"]["name"],
        "startGold": c["level"]["startGold"], "waveCount": c["level"]["waveCount"],
        "commandCap": c["level"]["commandCap"], "bossId": c["level"].get("boss"),
        "env": c["level"]["env"], "pads": len(c["pads"]),
        "killGoldField": "killGold" if "killGold" in econ and "killGoldTable" not in econ else "killGoldTable",
        "unitsAvailable": mu["unitsAvailable"], "heroesUnlocked": mu["heroesUnlocked"],
        "heroSlots": mu["heroSlots"],
        "contentSource": "content_manifest.json@2.0#unitsRegistry+heroes.schedule"})

schema = {
    "$schema": "refactor_v2/combat_schema@1.1",
    "version": "1.1",
    "baseline": {
        "package": "dist/refactor-v2/assets/v2.js",
        "sha256": "6c044303cc2d799380d02fc536d48c175e388012715263559a932ccc5e526e40",
        "verifiedAt": "2026-12-29",
        "note": "仅本块为已核实基线；proposals 块是显式提案，须 JS 回放标定后升级进基线"
    },
    "verifiedBaseline": {
        "HP_BASE": {"value": 70, "where": "var HP_BASE = 70"},
        "waveHpMult": {"algorithm": "linear_wave", "params": {"base": 1.0, "perWave": 0.09},
                        "where": "const waveHpMult = 1 + 0.09 * (waveN - 1)"},
        "enemyHp": {"algorithm": "mul_round", "params": {"factors": ["HP_BASE", "enemy.hpMult", "waveHpMult"]},
                     "where": "Math.round(HP_BASE * base.hpMult * waveHpMult)"},
        "SPEED_SCALE": {"value": 4.5, "where": "var SPEED_SCALE = 4.5"},
        "enemySpeed": {"algorithm": "mul_round2", "params": {"factor": "SPEED_SCALE", "decimals": 2},
                        "where": "Math.round(base.speed * SPEED_SCALE * 100) / 100"},
        "killGoldSource": {"order": ["level.economy_v2.killGold", "enemy.gold"],
                            "where": "enemyStats(): LEVEL.economy_v2.killGold[id] ?? base.gold"},
        "killGoldFieldAdaptation": {
            "frozenLevel01": "首关（SHA 7e4138aa… 冻结版及其基线包）保留旧字段 killGold——不改冻结档防漂移",
            "levels02_20": "level_02-20 用新字段 killGoldTable",
            "loaderNormalization": "加载器显式归一化：读 killGold ?? killGoldTable，两字段语义等价（敌人ID→单价）；禁止读侧自动写档"
        },
        "earlyReward": {"algorithm": "early_click_remaining",
                         "params": {"ratePerSec": 2, "waveBonusShare": 0.5, "capAbsolute": 40,
                                     "secondsSource": "prepRemain_at_click"},
                         "where": "Math.floor(Math.min(this.prepRemain * 2, w.bonus * 0.5, 40))；每波 earlyPaid 一次，earlyStart 按钮唯一触发"},
        "units": {
            "v2_crossbow": {"attackType": "direct_single", "dps": 13, "range": 15, "interval": 0.8,
                             "shotDmgByLv": [10, 15, 21],
                             "derivation": "round(dps×interval)=[10]; round(dps×1.55×0.75)≈15; round(dps×2.35×0.7)≈21",
                             "verified": "unitDefs() in v2.js"},
            "v2_sapper": {"attackType": "parabolic_aoe", "dps": 18, "range": 18, "interval": 2.2,
                           "aoeRadius": 4, "shotDmgByLv": [40, 59, 85],
                           "derivation": "round(dps×2.2)=40; round(dps×1.55×2.1)≈59; round(dps×2.35×2)=85",
                           "verified": "unitDefs() in v2.js"},
            "v2_drum": {"auraRange": 18, "auraAtkSpeedBonus": 0.18, "verified": "level_01 契约 units_v2"}
        },
        "hero": {"id": "hero_jelme", "ultTargets": 6, "cd": 26, "unlockWave": 3,
                  "ultDmg_source": "game_balance_config.json hero_jelme.ultDmg",
                  "verified": "heroDef() in v2.js + 契约"},
        "armorRes": {"storedOnEnemy": True, "mitigationAlgorithm": "UNVERIFIED_IN_V2_BUILD",
                      "note": "v2 基线包中减免算法未独立核实，保持 UNVERIFIED 边界；待开发输出同一算法实现后回填"},
        "metaPower": {"presentInV2Engine": False,
                       "note": "v2.js 全文检索 metaPower 无命中：v2 引擎当前不应用旧版节点养成乘区；难度仅由波次编成承载"},
        "boss": {"presentInV2Engine": False,
                  "note": "基线包仅首关，无 Boss 代码；Boss 公式见 proposals"}
    },
    "algorithms": {
        "linear_wave": {"desc": "mult = base + perWave × (waveN - 1)"},
        "mul_round": {"desc": "round(∏ factors)，四舍五入取整"},
        "mul_round2": {"desc": "round(x × 100) / 100，保留 2 位小数"},
        "early_click_remaining": {"desc": "floor(min(点击时剩余秒 × ratePerSec, 波奖 × waveBonusShare, capAbsolute))，每波一次"}
    },
    "proposals": {
        "_note": "以下为显式提案（非现状），须与开发用同一 JS 引擎回放标定后逐项升级进 verifiedBaseline；首关基线保持可回归",
        "range_buff": {"target": ["v2_crossbow.range 15→22", "v2_sapper.range 18→26"],
                        "reason": "草案模拟发现旧射程覆盖分数过低（几何死区）", "status": "proposal"},
        "meta_reintroduction": {"target": "v2 引入受控养成乘区（如 metaPower 上限钳制 1.0-1.6）",
                                 "reason": "N02-N20 需要节点成长区分度；当前引擎无该乘区", "status": "proposal"},
        "node_hp_scaling": {"target": "N02-N20 波次 HP 在 0.09 曲线上加节点系数（草案 kHp 表 2.198→0.14 作废，重新标定）",
                             "reason": "后期节点难度递进", "status": "proposal", "supersedes": "waves[].hpScale 草案字段（已删）"},
        "boss_formula": {"target": {"algorithm": "mul_round",
                                     "params": {"factors": ["HP_BASE", "node.difficulty", "boss.hpMult", "waveCountFactor"],
                                                 "waveCountFactor": {"algorithm": "linear_wave", "params": {"base": 1.0, "perWave": 0.08, "offsetWave": 10}}}},
                          "status": "proposal"},
        "armor_mitigation": {"target": {"algorithm": "k_over_k_plus", "params": {"k": 100, "flatPenSupport": True}},
                              "reason": "沿用旧版公式，待 JS 实现并核实后转基线", "status": "proposal"}
    },
    "enemyRegistry": ENEMY_REGISTRY,
    "unitRegistry": {
        "unitRegistryRef": "content_manifest.json@2.0#unitsRegistry",
        "note": "单位白名单单一来源在 content_manifest，本 schema 不另建（勿回退成两套）；verifiedBaseline.units 仅承载 3 基线实测战斗数值"
    },
    "levelRegistry": LEVEL_REGISTRY,
    "replayInterface": {
        "status": "desiredInterface/browserAutomation——以下为期望接口定义，实际无 DOM 引擎待开发实现后再验，不得当作已实现",
        "engineLoader": "engine 读取 levelRegistry.file 任意关契约 + 本 schema 的 verifiedBaseline 计算波次 HP/速度；killGold 两字段归一化；unitsAvailable 控制建造栏（由 content_manifest@2.0 同源生成）",
        "testHook": "window.__gameTest（浏览器内自动化，非无 DOM；当前基线包已具备 advance/build/upgrade/early，无 DOM 运行能力未实现）",
        "flow": "startBattle -> 逐波 advance -> 记录 goldIn/goldOut/kills/leaks -> victory/defeat"
    },
    "fieldCompatibility": {
        "killGold": "legacy 冻结首关（7e4138aa）保留 killGold；canonical level_02-20 用 killGoldTable；加载器显式归一化两字段（见 verifiedBaseline.killGoldFieldAdaptation），不要求改冻结档",
        "hpScaleInWaves": "已删除：引擎唯一来源为 verifiedBaseline.waveHpMult；契约 waves[] 不再携带 hpScale/kHp 草案值"
    },
    "validation": {
        "method": "浏览器内自动化（window.__gameTest：advance/build/upgrade/early 等）驱动真实 JS 引擎回放；不是无 DOM 环境",
        "pending": ["参考构筑+错误构筑多策略标定（与开发同引擎）", "N02-N20 节点系数重标定", "Boss/环境机制实装后补基线"]
    }
}
OUT.write_text(json.dumps(schema, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(f"written: {OUT}")
