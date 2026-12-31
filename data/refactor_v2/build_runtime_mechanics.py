#!/usr/bin/env python3
"""生成 data/refactor_v2/runtime_mechanics.json @1.0
7 环境机制 + 7 Boss 多阶段的机读行为表（引擎可直接实现）。
来源：docs/04（Boss/环境文案）、docs/05 §三（环境周期）、docs/03 §3.2（DR 曲线）、
game_balance_config.json（DR/百分比上限常数键）、assets/models/bosses/（分阶段模型族）。
换算规则：旧版"格"→v2 逻辑单位 ×4.5；秒保持；数值键标注来源，不能直接换算者标 proposal+原因。
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
OUT = ROOT / "data" / "refactor_v2" / "runtime_mechanics.json"
CFG = json.loads((ROOT / "data" / "game_balance_config.json").read_text(encoding="utf-8"))
BOSS = {b["id"]: b for b in CFG["bosses"]}
BOSS_DIR = ROOT / "assets" / "models" / "bosses"
TILE_TO_UNIT = 4.5

def has_boss_model(bid, phases):
    ok = []
    for p in phases:
        f = list(BOSS_DIR.glob(f"{bid}_p{p}.glb"))
        ok.append(bool(f))
    return all(ok)

DR = {"windowSec": 10, "curve": [0.5, 0.25, 0.0], "immuneAfterSec": 4,
      "source": "docs/03 §3.2", "appliesTo": ["root", "stun", "full_block"],
      "note": "Boss 受 DR；免疫恐惧/混乱改为攻击力-25%（docs/03）"}

shared = {
    "version": "1.0",
    "controlDiminishingReturns": DR,
    "percentDamageCap": {"value": CFG["meta"]["baseConstants"]["bossPercentDpsCapRatio"],
                          "unit": "maxHpPerSec", "source": "baseConstants.bossPercentDpsCapRatio"},
    "maxSlowRatio": CFG["meta"]["baseConstants"]["maxSlowRatio"],
    "bossMaxSlowRatio": CFG["meta"]["baseConstants"]["bossMaxSlowRatio"],
    "conversionNote": "旧版格→v2 逻辑单位 ×4.5（与 SPEED_SCALE 同源）；时间秒不变；标注 proposal 者为换算或实现提案，未实测"
}

# ================================================================ 7 环境机制（docs/05 §三 真实周期）
ENVS = [
    {"env": "clear", "nodes": [1, 2], "behaviors": [],
     "note": "晴原，无周期机制"},
    {"env": "sandstorm", "nodes": [3, 4, 5, 6, 7],
     "behaviors": [
        {"id": "storm_pulse", "trigger": "periodic", "periodSec": 24, "activeSec": 10, "recessSec": 14,
         "effects": [{"type": "vision_reduce", "range": 1.5, "note": "全屏视距压缩（proposal：v2 表现层参数）"},
                      {"type": "stealth_unrevealable", "note": "潜行敌人不显形，需烽火台反制"}],
         "counters": ["beacon_tower"], "source": "docs/05 §三 + docs/01 烽火台"},
        {"id": "stealth_reveal", "trigger": "beacon_field", "note": "烽火台 revealsStealth=true 时潜行敌人持续显形（config.specialStructures.beacon_tower 实键）"}
     ]},
    {"env": "siege_wall", "nodes": [8, 9, 10, 11, 12],
     "behaviors": [
        {"id": "wall_cover", "trigger": "while_wall_intact", "effects": [{"type": "damage_reduction", "target": "shielded", "value": 0.35}],
         "routeEffect": {"type": "gate_block", "note": "双道城墙掩体：未破盾前守军受 35% 掩体减伤（docs/05）；破盾后失效"},
         "source": "docs/05 §三 siege_wall"},
        {"id": "dual_gate", "trigger": "always", "note": "双出怪口（config.maps.west_asia.starts 实键），两路实/虚箭头区分"}
     ]},
    {"env": "ice_river", "nodes": [13, 14, 15, 16, 17],
     "behaviors": [
        {"id": "ice_bridge_cycle", "trigger": "periodic", "cycleSec": 24, "frozenSec": 10, "meltedSec": 14,
         "routeEffect": {"type": "shortcut_toggle", "routeGroup": "ice_bridge",
                          "frozenState": "open", "meltedState": "closed",
                          "note": "冰桥捷径常态关闭、冰封期开启（docs/05 冰河双态；v2 契约 routes 增补 ice_bridge 组）"},
         "effects": [{"type": "melt_damage", "value": 0.25, "valueUnit": "maxHpFraction",
                       "note": "融化瞬间桥上敌人受 25% 最大生命伤害（docs/05）"}],
         "source": "docs/05 §三 ice_river"},
        {"id": "ice_spawn", "trigger": "boss_bela_only", "note": "贝拉 Boss 战每 16s 冰面增援（见 boss_bela.ice_reinforce）"}
     ]},
    {"env": "typhoon", "nodes": [18],
     "behaviors": [
        {"id": "typhoon_freeze", "trigger": "periodic", "periodSec": 18,
         "effects": [{"type": "tower_freeze", "count": 2, "durationSec": 4.5, "targetSelect": "random_towers",
                       "note": "冻结最多 2 座塔 4.5s（docs/05 typhoon；Boss 神风台风同源）"},
                      {"type": "parabolic_spread_offset", "value": 0.25, "note": "抛物线散射偏移 25%"}],
         "warningSec": 3, "source": "docs/05 §三 typhoon + docs/04 boss_hojo"},
        {"id": "water_route", "trigger": "always", "routeGroup": "water", "note": "水路敌人无视地面兵营（docs/04 boss_hojo）"}
     ]},
    {"env": "jungle_mud", "nodes": [19],
     "behaviors": [
        {"id": "mud_debuff", "trigger": "terrain", "note": "非高地骑射塔射程-25%、攻速-35%、迁徙冷却×2（docs/05 jungle_mud）"},
        {"id": "stake_lock", "trigger": "periodic", "periodSec": 10,
         "effects": [{"type": "pad_lock", "count": 1, "durationSec": 5, "targetSelect": "near_water_towers",
                       "note": "暗桩封锁 1 座近水塔位 5s（docs/05；Boss 陈兴道白藤暗桩同源）"}],
         "warningSec": 2, "source": "docs/05 §三 jungle_mud + docs/04 boss_viet_java"}
     ]},
    {"env": "feigned_retreat", "nodes": [20],
     "behaviors": [
        {"id": "canyon_ambush", "trigger": "always", "note": "峡谷伏击：反曲弓诱伏谷（docs/05；表现为 Boss 佯退机制，见 boss_baibars）"}
     ]},
]

# ================================================================ 7 Boss 多阶段（docs/04 权威 + config 实键）
def boss_entry(bid, node, phases, extra=None, asset_base=None):
    b = BOSS[bid]
    asset = asset_base or bid
    e = {"bossId": bid, "node": node, "displayNameKey": f"display_names.zhCN.json#entities.bosses.{bid}",
         "hpMult": b["hpMult"], "armor": b["armor"], "res": b["res"], "speedGrid": b["speed"],
         "speedUnitsPerSec": round(b["speed"] * TILE_TO_UNIT, 2), "leak": b["leak"],
         "assetId": asset, "phaseModels": has_boss_model(asset, [p["phase"] for p in phases]),
         "phases": phases}
    if extra:
        e.update(extra)
    return e

BOSSES = [
    boss_entry("boss_jalal", 4, [
        {"phase": 1, "from": 1.0, "to": 0.5, "behaviors": [
            {"id": "dash", "trigger": "periodic", "periodSec": 10, "phaseGate": {"phase": 1},
             "effects": [{"type": "move_forward", "distanceTiles": 1.4}], "note": "突进 1.4 格（Lead 决定：与 summon_light 同 10s 触发，仅 P1 生效）"},
            {"id": "summon_light", "trigger": "periodic", "periodSec": 10, "phaseGate": {"phase": 1},
             "effects": [{"type": "spawn", "enemy": "enemy_khwarazm_raider", "count": 3}], "note": "召唤 3 轻骑（同 10s tick）"}]},
        {"phase": 2, "from": 0.5, "to": 0.0, "behaviors": [
            {"id": "evasion_boost", "effects": [{"type": "dodge_plus", "value": 0.25}, {"type": "speed_mult", "value": 1.20}], "note": "闪避+25%/移速+20%"}]}],
        extra={"routeGroup": "land", "escortNote": "W12 护卫组为波次编成，不构成 Boss 第三 phase；Boss 阶段=P1/P2 两阶段"}),
    boss_entry("boss_bahadur", 7, [
        {"phase": 1, "from": 1.0, "to": 0.4, "behaviors": [
            {"id": "stomp", "trigger": "periodic", "periodSec": 9, "effects": [
                {"type": "stun_summons", "rangeTiles": 2.2, "durationSec": 2, "note": "晕眩 2.2 格召唤物 2s"},
                {"type": "self_heal", "value": 0.03, "valueUnit": "maxHpFraction"}], "note": "象群践踏回血 3%"},
            {"id": "immunity", "effects": [{"type": "immunity", "tags": ["knockback", "fear"]}]}]},
        {"phase": 2, "from": 0.4, "to": 0.0, "behaviors": [
            {"id": "rage", "effects": [{"type": "speed_mult", "value": 1.12, "note": "狂暴踏步（docs/04 P2 增速）"}], "note": "狂暴"}]}],
        extra={"routeGroup": "land"}),
    boss_entry("boss_baghdad", 10, [
        {"phase": 1, "from": 1.0, "to": 0.0, "behaviors": [
            {"id": "wall_shield", "trigger": "on_start", "effects": [{"type": "shield", "mult": 46, "note": "巴格达城墙护盾层先行"}], "note": "未破盾前本体减伤穿透 40%"},
            {"id": "counter_stun", "trigger": "periodic", "periodSec": 11, "effects": [{"type": "tower_stun", "count": 1, "durationSec": 2}]}]},
        {"phase": 2, "afterShieldBreak": True, "behaviors": [
            {"id": "summon_guard", "effects": [{"type": "spawn", "enemy": "enemy_abbasid_shield", "count": 4},
                                                 {"type": "spawn", "enemy": "enemy_syrian_cleric", "count": 1}], "note": "破盾后 4 铁卫 + 1 祭司"},
            {"id": "speed_up", "effects": [{"type": "speed_set", "value": 0.78}]}]}],
        extra={"routeGroup": "land", "shieldBreakEvent": "破盾触发召唤与加速（docs/04）"}),
    boss_entry("boss_bela", 16, [
        {"phase": 1, "from": 1.0, "to": 0.5, "behaviors": [
            {"id": "ice_reinforce", "trigger": "periodic", "periodSec": 16, "effects": [
                {"type": "spawn", "enemy": "enemy_teutonic_warden", "count": 2},
                {"type": "spawn", "enemy": "enemy_hungarian_xbow", "count": 4}],
                "routeGroup": "ice_bridge", "note": "号令河流结冰，侧翼冰面增援"}]},
        {"phase": 2, "from": 0.5, "to": 0.0, "behaviors": [
            {"id": "holy_shield", "effects": [{"type": "aura_shield", "rangeTiles": 2.2, "value": 0.20},
                                                 {"type": "purify_slow", "count": 1}],
                "note": "圣光方阵：周围敌人护盾+20%、净化减速 1 次（docs/04；v2 显示名霜晶方阵/晶壁护盾）"}]}],
        extra={"routeGroup": "land"}),
    boss_entry("boss_hojo", 18, [
        {"phase": 1, "from": 1.0, "to": 0.5, "behaviors": [
            {"id": "water_route", "routeGroup": "water", "note": "属 flying_naval 走海陆主航道（无视地面兵营）"},
            {"id": "typhoon", "trigger": "periodic", "periodSec": 18, "effects": [
                {"type": "tower_freeze", "count": 2, "durationSec": 4.5},
                {"type": "parabolic_offset", "value": 0.25}], "note": "神风台风（v2 显示名沧溟风暴）"}]},
        {"phase": 2, "from": 0.5, "to": 0.0, "behaviors": [
            {"id": "split_skiff", "effects": [{"type": "spawn", "enemy": "enemy_wakou_skiff", "count": 6, "routeGroup": "water"}],
                "note": "半血释放 6 艘倭寇快船分流（v2 显示名海上快船）"}]}],
        extra={"routeGroup": "water", "ignoreGroundBarracks": True}),
    {
        "bossId": "boss_viet_java", "node": 19,
        "displayNameKey": "display_names.zhCN.json#entities.bosses.boss_viet_java",
        "isDualBoss": True, "routeGroups": {"water": "tran", "land": "raden"},
        "coBosses": [
            {"bossId": "boss_viet_java_tran", "node": 19, "routeGroup": "water", "assetId": "boss_viet_java_tran",
             "phaseModels": True,
             "phases": [{"phase": 1, "behaviors": [
                 {"id": "stealth_loop", "trigger": "periodic", "periodSec": 10,
                  "effects": [{"type": "stealth", "durationSec": 3}], "note": "水路潜行伏击（每10s隐身3s）"}]}]},
            {"bossId": "boss_viet_java_raden", "node": 19, "routeGroup": "land", "assetId": "boss_viet_java_raden",
             "phaseModels": True,
             "phases": [{"phase": 1, "behaviors": [
                 {"id": "elephant_trample", "trigger": "on_contact",
                  "effects": [{"type": "tower_attack_speed_down", "note": "爪哇象阵践踏减速塔攻速"}]}]}]}
        ],
        "stakeLock": {"trigger": "periodic", "periodSec": 10,
                       "effects": [{"type": "pad_lock", "count": 1, "durationSec": 5, "targetSelect": "near_water_towers"}],
                       "note": "白藤江暗桩（docs/04）"},
        "shared": "双首领同场，任一全灭才算击杀；毒抗 res=70（config 实键）",
        "hpMult": BOSS["boss_viet_java"]["hpMult"], "armor": BOSS["boss_viet_java"]["armor"],
        "res": BOSS["boss_viet_java"]["res"], "leak": BOSS["boss_viet_java"]["leak"]
    },
    boss_entry("boss_baibars", 20, [
        {"phase": 1, "from": 1.0, "to": 0.65, "behaviors": [
            {"id": "rally", "trigger": "periodic", "periodSec": 12,
             "effects": [{"type": "spawn", "enemy": "enemy_mamluk_archer", "count": 2}], "note": "鼓舞马穆鲁克轻骑"}]},
        {"phase": 2, "triggerAt": 0.65, "behaviors": [
            {"id": "feigned_retreat", "effects": [{"type": "move_backward", "distanceTiles": 2.8},
                                                    {"type": "purify_all_debuffs"}, {"type": "self_heal", "value": 0.08}],
                "note": "伪装撤退 2.8 格+净化+回血 8%（docs/04）"}]},
        {"phase": 3, "triggerAfter": 3.0, "afterUnit": "sec", "behaviors": [
            {"id": "final_charge", "effects": [{"type": "speed_set", "value": 1.85}, {"type": "armor_plus", "value": 40}],
                "durationSec": 6, "note": "绝命狮王冲锋：移速 1.85 格/s、护甲+40、6s，击溃前排召唤物"}]}],
        extra={"routeGroup": "land", "finalBoss": True})
]

# ================================================================ 校验
errors = []
for b in BOSSES:
    if b.get("isDualBoss"):
        for cb in b["coBosses"]:
            if not cb.get("assetId") or not cb.get("routeGroup"):
                errors.append(f"{b['bossId']} 双首领缺 assetId/routeGroup")
    else:
        if not b.get("assetId") or not has_boss_model(b["assetId"], [p["phase"] for p in b["phases"]]):
            errors.append(f"{b['bossId']} 分阶段模型缺失")
    if "speedUnitsPerSec" not in b and not b.get("isDualBoss"):
        errors.append(f"{b['bossId']} 缺速度换算")
for e in ENVS:
    for beh in e["behaviors"]:
        if "source" in beh and not beh["source"].startswith(("docs/", "config")):
            errors.append(f"{e['env']}.{beh['id']} source 非权威源")

doc = {"$schema": "refactor_v2/runtime_mechanics@1.2", "shared": shared,
        "tickPolicy": {"phaseTransitionFirst": True,
                        "sameTickRule": "阶段转换先于周期触发结算；进入 P2 的 tick 不触发 P1 周期技能",
                        "phaseGateMiss": "周期技能在 phaseGate 不匹配时停调（定义保留，重新匹配可恢复）"},
        "triggerTaxonomy": {"periodic": {"required": ["periodSec"], "optional": ["phaseGate", "warningSec"]},
                            "on_phase1_period": {"deprecated": True, "rewriteTo": {"trigger": "periodic", "phaseGate": {"phase": 1}}},
                            "on_start": {}, "on_contact": {}, "threshold": {"required": ["hpBelow"]},
                            "afterShieldBreak": {}, "beacon_field": {}},
        "conversion": {"gridToUnit": 4.5, "rule": "格字段统一×4.5，禁止其他系数",
                        "knownViolation": {"boss_jalal.dash": {"distanceTiles": 1.4, "expectedUnits": 6.3, "staticCodeFactor": 19.8}}},
        "phaseInheritance": {"default": "未定——默认继承不代替逐项依据；每项须标 source 或 未定",
            "perBoss": {
                "boss_jalal": {"P1_continues_into_P2": False, "P1_cleared_on_phase2": True,
                                "P2_adds": ["evasion_boost"],
                                "decision": "Lead 2026-12-30：dash/summon_light 同 10s 触发仅 P1 生效，进 P2 停调/清除",
                                "source": "docs/04 §Boss表 L76：P1(100-50%)每10s突进1.4格并召唤3轻骑；P2(<50%)绝地反击"},
                "boss_bahadur": {"P1_continues_into_P2": "未定", "P2_adds": ["rage"], "source": "docs/04（践踏周期是否跨 P2 未写明，标未定）"},
                "boss_baghdad": {"P1_continues_into_P2": False, "trigger": "afterShieldBreak", "source": "docs/04 破盾后召唤+加速（护盾行为随破盾终结）"},
                "boss_bela": {"P1_continues_into_P2": "未定", "P2_adds": ["holy_shield"], "source": "docs/04（增援周期跨 P2 未写明，标未定）"},
                "boss_hojo": {"P1_continues_into_P2": "未定", "P2_adds": ["split_skiff"], "source": "docs/04（台风周期跨 P2 未写明，标未定）"},
                "boss_baibars": {"P1_ends_at": 0.65, "P2_oneShot": True, "P3_trigger": "P2+3s", "P3_durationSec": 6,
                                  "source": "docs/04 P1/P2/P3 显式描述"}}},

        "environments": ENVS, "bosses": BOSSES,
        "validation": {"errors": errors,
                        "modelCheck": "assets/models/bosses/ 实存 glob",
                        "conversion": "格×4.5→v2 逻辑单位；不可换算者已在 proposal 字段标原因"}}
for _e in ENVS:
    for _b in _e["behaviors"]:
        if _b.get("trigger") == "periodic" and "periodSec" not in _b and "cycleSec" in _b:
            _b["periodSec"] = _b["cycleSec"]
OUT.write_text(json.dumps(doc, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
if errors:
    print("[FAIL] " + "; ".join(errors))
    raise SystemExit(1)
print(f"written: {OUT}")
print(f"envs={len(ENVS)} bosses={len(BOSSES)} 模型实存校验全过")
for b in BOSSES:
    print(f"  {b['bossId']:<18} phases={len(b['phases']) if not b.get('isDualBoss') else 'dual'} "
          f"speed={b.get('speedUnitsPerSec')} model={b.get('phaseModels', 'n/a')}")
