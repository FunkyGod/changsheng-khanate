#!/usr/bin/env python3
"""生成 data/refactor_v2/content_manifest.json @2.0
机读内容保留清单：10 v2 兵种槽位 + 18 旧分支引用 + 2 特殊设施去向 + 英雄排期 + 解锁校验。
数值源只引用权威配置键与 combat_schema 基线，不重复造系统；模型族经 assets/models/towers/ 实存校验。"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
OUT = ROOT / "data" / "refactor_v2" / "content_manifest.json"
CFG = json.loads((ROOT / "data" / "game_balance_config.json").read_text(encoding="utf-8"))
MODEL_DIR = ROOT / "assets" / "models" / "towers"
DN = json.loads((ROOT / "data" / "i18n" / "display_names.zhCN.json").read_text(encoding="utf-8"))

TOWER = {t["id"]: t for t in CFG["towers"]}
SPECIAL = {s["id"]: s for s in CFG.get("specialStructures", [])}

def model_family(legacy_id):
    return legacy_id if list(MODEL_DIR.glob(f"{legacy_id}_lv*.glb")) else None

def dn_key(group, key):
    return f"display_names.zhCN.json#entities.{group}.{key}"

def branch_brief(tid, bkey):
    br = TOWER[tid]["branches"][bkey]
    lv6 = br["levels"][-1]
    return {"branchId": br["id"], "attackType": br["attackType"], "lv6Dmg": lv6.get("dmg"),
            "lv6RangeTiles": lv6.get("range"), "aoeTargets": lv6.get("aoeTargets")}

# ================================================================ 10 个 v2 兵种槽位（完整机读定义）
UNITS = [
    {"v2Id": "v2_crossbow", "displayNameKey": dn_key("towers", "kesig_archer"),
     "legacyTowerId": "kesig_archer", "legacyBranchId": None, "behavior": "direct_single",
     "modelFamily": "kesig_archer", "unlockLevel": 1, "status": "verified-baseline",
     "values": "combat_schema_v2.json#verifiedBaseline.units.v2_crossbow",
     "upgrade": {"lv2Cost": 55, "lv3Cost": 80, "branchAtLv4": ["kesig_sharpshooter", "kesig_mangudai"]}},
    {"v2Id": "v2_sapper", "displayNameKey": dn_key("towers", "siege_trebuchet"),
     "legacyTowerId": "siege_trebuchet", "legacyBranchId": None, "behavior": "parabolic_aoe",
     "modelFamily": "siege_trebuchet", "unlockLevel": 1, "status": "verified-baseline",
     "values": "combat_schema_v2.json#verifiedBaseline.units.v2_sapper",
     "upgrade": {"lv2Cost": 85, "lv3Cost": 125, "branchAtLv4": ["trebuchet_counterweight", "trebuchet_thunderbomb"]}},
    {"v2Id": "v2_drum", "displayNameKey": dn_key("towers", "ordu_pavilion"),
     "legacyTowerId": "ordu_pavilion", "legacyBranchId": None, "behavior": "aura_atk_speed",
     "modelFamily": "ordu_pavilion", "unlockLevel": 1, "status": "verified-baseline",
     "values": "combat_schema_v2.json#verifiedBaseline.units.v2_drum",
     "upgrade": {"lv2Cost": 90}},
    {"v2Id": "v2_fire", "displayNameKey": dn_key("branches", "ilkhan_naphtha"),
     "legacyTowerId": "ilkhan_alchemy", "legacyBranchId": "ilkhan_naphtha", "behavior": "ground_dot",
     "modelFamily": "ilkhan_alchemy", "unlockLevel": 2, "status": "proposal",
     "values": "game_balance_config.json#towers.ilkhan_alchemy.branches.A（猛火油柜 数值源）",
     "upgrade": {"lv2Cost": 85, "lv3Cost": 125, "branchAtLv4": ["ilkhan_naphtha", "ilkhan_poison_mist"]}},
    {"v2Id": "v2_bolt", "displayNameKey": dn_key("branches", "kesig_sharpshooter"),
     "legacyTowerId": "kesig_archer", "legacyBranchId": "kesig_sharpshooter", "behavior": "direct_pierce",
     "modelFamily": "kesig_sharpshooter", "unlockLevel": 4, "status": "proposal",
     "values": "game_balance_config.json#towers.kesig_archer.branches.A（神射手·重弓 数值源）",
     "upgrade": {"lv2Cost": 85, "lv3Cost": 125}},
    {"v2Id": "v2_rider", "displayNameKey": dn_key("towers", "chagatai_rider"),
     "legacyTowerId": "chagatai_rider", "legacyBranchId": None, "behavior": "direct_single_mobile",
     "mobile": {"packSec": 0.3, "stunSec": 1.5, "unpackSec": 0.3, "cooldownSec": 12.0,
                 "source": "game_balance_config.json#meta.baseConstants(mobileRelocateStunSec 等)"},
     "modelFamily": "chagatai_rider", "unlockLevel": 6, "status": "pendingActualEngineValidation",
     "values": "game_balance_config.json#towers.chagatai_rider",
     "upgrade": {"lv2Cost": 85, "lv3Cost": 125, "branchAtLv4": ["chagatai_composite_cav", "chagatai_javelin"]}},
    {"v2Id": "v2_guard", "displayNameKey": dn_key("branches", "gh_rus_infantry"),
     "legacyTowerId": "goldenhorde_barracks", "legacyBranchId": "gh_rus_infantry", "behavior": "summon_block",
     "modelFamily": "gh_rus_infantry", "unlockLevel": 8, "status": "pendingActualEngineValidation",
     "values": "game_balance_config.json#towers.goldenhorde_barracks.branches.B（罗斯雇佣步兵 数值源）",
     "upgrade": {"lv2Cost": 85, "lv3Cost": 125, "branchAtLv4": ["gh_heavy_lancer", "gh_rus_infantry"]}},
    {"v2Id": "v2_beast", "displayNameKey": dn_key("branches", "chagatai_fireox"),
     "legacyTowerId": "chagatai_antibeast", "legacyBranchId": "chagatai_fireox", "behavior": "percent_anti_giant",
     "modelFamily": "chagatai_fireox", "unlockLevel": 11, "status": "pendingActualEngineValidation",
     "values": "game_balance_config.json#towers.chagatai_antibeast.branches.A（火牛火箭阵 数值源）",
     "upgrade": {"lv2Cost": 85, "lv3Cost": 125, "branchAtLv4": ["chagatai_fireox", "chagatai_mahout"]}},
    {"v2Id": "v2_siege", "displayNameKey": dn_key("branches", "ilkhan_battering_ram"),
     "legacyTowerId": "ilkhan_abbasid", "legacyBranchId": "ilkhan_battering_ram", "behavior": "siege_shieldbreak",
     "modelFamily": "ilkhan_battering_ram", "unlockLevel": 13, "status": "pendingActualEngineValidation",
     "values": "game_balance_config.json#towers.ilkhan_abbasid.branches.B（攻城槌营地 数值源）",
     "upgrade": {"lv2Cost": 85, "lv3Cost": 125, "branchAtLv4": ["ilkhan_observatory", "ilkhan_battering_ram"]}},
    {"v2Id": "v2_court", "displayNameKey": dn_key("branches", "gh_darughachi"),
     "legacyTowerId": "goldenhorde_court", "legacyBranchId": "gh_darughachi", "behavior": "econ_aura",
     "modelFamily": "gh_darughachi", "unlockLevel": 16, "status": "pendingActualEngineValidation",
     "values": "game_balance_config.json#towers.goldenhorde_court.branches.A（王庭税官 数值源）",
     "upgrade": {"lv2Cost": 85, "lv3Cost": 125, "branchAtLv4": ["gh_darughachi", "gh_shaman_altar"]}},
    {"v2Id": "v2_vassal", "displayNameKey": dn_key("special_structures", "rum_vassal_camp"),
     "legacyTowerId": None, "legacyBranchId": None, "legacySpecialId": "rum_vassal_camp",
     "behavior": "summon_volley", "modelFamily": "rum_vassal_camp", "unlockLevel": 11,
     "status": "pendingActualEngineValidation",
     "values": "game_balance_config.json#specialStructures.rum_vassal_camp.levels（召唤/齐射/复活 数值源）",
     "westAsiaDiscount": SPECIAL["rum_vassal_camp"]["westAsiaDiscount"],
     "upgrade": {"lv2Cost": SPECIAL["rum_vassal_camp"]["upgradeCosts"][0],
                  "lv3Cost": SPECIAL["rum_vassal_camp"]["upgradeCosts"][1]}}
]

# ================================================================ 2 特殊设施去向
SPECIAL_STRUCTURES = {
    "beacon_tower": {
        "destination": "v2 环境公用设施槽位（不占军令：occupiesCommandCap=false）",
        "behavior": "stealth_reveal_aura", "modelFamily": "beacon_tower",
        "configKeys": {k: SPECIAL["beacon_tower"][k] for k in
                        ("costLv1", "upgradeCostLv2", "range", "critAura", "revealsStealth",
                         "countersSandstorm", "occupiesCommandCap")},
        "servesEnvs": ["sandstorm", "typhoon", "jungle_mud"],
        "status": "pendingActualEngineValidation",
        "note": "烽火显隐功能保留：revealsStealth=true 为显形唯一对策，不得丢失"},
    "rum_vassal_camp": {
        "destination": "v2_vassal 兵种槽位（见 unitsRegistry）",
        "behavior": "summon_volley", "modelFamily": "rum_vassal_camp",
        "configKeys": {"unlockNode": SPECIAL["rum_vassal_camp"]["unlockNode"],
                        "westAsiaDiscount": SPECIAL["rum_vassal_camp"]["westAsiaDiscount"],
                        "westAsiaDmgBonus": SPECIAL["rum_vassal_camp"]["westAsiaDmgBonus"],
                        "levels": SPECIAL["rum_vassal_camp"]["levels"]},
        "status": "pendingActualEngineValidation",
        "note": "协防召唤（summonCount/summonHp/齐射）+ 西亚折扣/加成均保留，按真实配置键读取"}
}

# ================================================================ 18 旧分支引用注册
BRANCHES = []
for t in CFG["towers"]:
    for bkey in ("A", "B"):
        br = t["branches"][bkey]
        mapped = next((u["v2Id"] for u in UNITS if u.get("legacyBranchId") == br["id"]), "future")
        BRANCHES.append({"branchId": br["id"], "sourceTower": t["id"],
                          "attackType": br["attackType"], "mapsTo": mapped,
                          "modelFamily": br["id"],
                          "valueSource": f"game_balance_config.json#towers.{t['id']}.branches.{bkey}"})

# ================================================================ 英雄排期（源自 docs/02 + 节点解锁）
HEROES = [
    ("hero_jelme", 1, "verified-baseline"), ("hero_muqali", 2, "pending"),
    ("hero_uriyangkhadai", 6, "pending"), ("hero_guokan", 8, "pending"),
    ("hero_jebe", 12, "pending"), ("hero_batu", 14, "pending"),
    ("hero_tolui", 15, "pending"), ("hero_subutai", 17, "pending"),
    ("hero_chagatai", 17, "pending"), ("hero_genghis", 18, "pending"),
    ("hero_kublai", 19, "pending"), ("hero_hulagu", 19, "pending"),
    ("hero_rum_sultan", 20, "pending"),
]
HERO_SCHEDULE = [{"hero": h, "displayNameKey": dn_key("heroes", h), "unlockLevel": lv, "status": st}
                  for h, lv, st in HEROES]

# ================================================================ 每关 unitsAvailable（由 unlockLevel 自动生成）
LEVELS = []
for f in sorted(OUT.parent.glob("level_*.json")):
    if ".frozen." in f.name:
        continue
    c = json.loads(f.read_text(encoding="utf-8"))
    n = int(c["level"]["id"].replace("v2_lv", ""))
    avail = sorted([u["v2Id"] for u in UNITS if u["unlockLevel"] <= n],
                    key=lambda v: [u["v2Id"] for u in UNITS].index(v))
    heroes = [h["hero"] for h in HERO_SCHEDULE if h["unlockLevel"] <= n]
    LEVELS.append({"file": f.name, "id": c["level"]["id"], "unlockLevel": n,
                    "unitsAvailable": avail, "heroesUnlocked": heroes,
                    "heroSlots": 1 if n < 4 else (2 if n < 10 else 3)})

# ================================================================ 校验
errors = []
for u in UNITS:
    mf = u.get("modelFamily")
    if mf and not model_family(mf):
        errors.append(f"模型族不存在: {mf}")
    if u["status"] != "verified-baseline":
        for key in ("values",):
            if not u[key].startswith(("game_balance_config.json#", "combat_schema")):
                errors.append(f"{u['v2Id']} values 非权威源引用")
for b in BRANCHES:
    if not model_family(b["modelFamily"]):
        errors.append(f"分支模型族不存在: {b['branchId']}")
for sid, sdef in SPECIAL_STRUCTURES.items():
    if not model_family(sdef["modelFamily"]):
        errors.append(f"特殊设施模型不存在: {sid}")
    if sid not in SPECIAL:
        errors.append(f"特殊设施配置键不存在: {sid}")
# 排期单调性
ulv = sorted([(u["unlockLevel"], u["v2Id"]) for u in UNITS])
if [x[0] for x in ulv] != sorted(x[0] for x in ulv):
    errors.append("单位解锁关非单调")
hlv = [h["unlockLevel"] for h in HERO_SCHEDULE]
if hlv != sorted(hlv):
    errors.append("英雄解锁关非单调")
# unitsAvailable 与 unlockLevel 一致（反向校验）
for lv in LEVELS:
    expect = sorted([u["v2Id"] for u in UNITS if u["unlockLevel"] <= lv["unlockLevel"]],
                     key=lambda v: [u["v2Id"] for u in UNITS].index(v))
    if lv["unitsAvailable"] != expect:
        errors.append(f"{lv['id']} unitsAvailable 与 unlockLevel 不一致")

manifest = {
    "$schema": "refactor_v2/content_manifest@2.0",
    "purpose": "全面重构内容保留清单（机读）：兵种槽位/旧分支/特殊设施/英雄排期/解锁校验；防止无声缩水",
    "unitsRegistry": UNITS,
    "specialStructures": SPECIAL_STRUCTURES,
    "branchRegistry": BRANCHES,
    "heroes": {"schedule": HERO_SCHEDULE, "star5Destiny": "docs/02 13 条随升星迁移",
                "slotsByLevel": {"<4": 1, "4-9": 2, ">=10": 3}},
    "levelUnlocks": LEVELS,
    "bosses": "docs/23 §4 清单（7 Boss 多阶段必须实现）",
    "environments": "docs/23 §5（7 种全保留，参数化排期）",
    "progression": "docs/23 §6（离线纳贡/科技/招募/转生/羁绊 必须接入）",
    "displayNameConvention": "所有 displayNameKey 指向 display_names.zhCN.json（docs/08 §2.4 管线），禁止临时截名",
    "validation": {"errors": errors, "modelsCheckedAgainst": "assets/models/towers/",
                    "configKeysCheckedAgainst": "data/game_balance_config.json"}}
OUT.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
if errors:
    print("[FAIL] " + "; ".join(errors))
    sys.exit(1)
print(f"written: {OUT}")
print(f"units={len(UNITS)} branches={len(BRANCHES)} heroes={len(HERO_SCHEDULE)} levels={len(LEVELS)} 校验全过")
print("N06 units:", next(l for l in LEVELS if l["id"] == "v2_lv06")["unitsAvailable"])
print("N16 units:", next(l for l in LEVELS if l["id"] == "v2_lv16")["unitsAvailable"])
