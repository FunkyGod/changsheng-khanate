#!/usr/bin/env python3
"""
生成 data/i18n/display_names.zhCN.json
- 以 data/game_balance_config.json 的全部实体 ID 为权威清单（漏一个都会在此报错）；
- 显示名遵循 docs/08 §2.3 演义化对照表；
- 输出结构：entities（按类型分组，key = 内部 ID）/ skills / status / terms / ui。
"""

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CFG = json.loads((ROOT / "data" / "game_balance_config.json").read_text(encoding="utf-8"))
OUT = ROOT / "data" / "i18n" / "display_names.zhCN.json"

# ------------------------------------------------ 实体显示名映射（docs/08 §2.3 为准）
BOSS = {
    "boss_jalal": "银沙狼主·扎兰",
    "boss_bahadur": "鎏金象王·雷岳",
    "boss_baghdad": "千塔之城·黄金禁卫",
    "boss_bela": "霜冠君主·贝洛",
    "boss_hojo": "沧溟风主·北条",
    "boss_viet_java": "藤江雾主 & 雨林象王",
    "boss_baibars": "金沙狮王·拜巴",
}

HERO = {
    "hero_genghis": "苍狼可汗·铁木",
    "hero_subutai": "疾风统帅·速白",
    "hero_hulagu": "焚炎领主·旭烈",
    "hero_kublai": "龙纹大帝·忽必",
    "hero_batu": "霜帐君主·拔都",
    "hero_chagatai": "飓沙法王·察哈",
    "hero_tolui": "虚影谋主·拖雷",
    "hero_guokan": "轰雷将军·郭侃",
    "hero_jebe": "穿杨神射·哲别",
    "hero_jelme": "狼牙先锋·者勒",
    "hero_muqali": "鎏金太师·木华",
    "hero_uriyangkhadai": "藤林奇将·兀良",
    "hero_rum_sultan": "双鹰盟主·凯霍",
}

TOWER = {
    "kesig_archer": "怯羽弓营",
    "siege_trebuchet": "工兵投石车",
    "ordu_pavilion": "金帐营帐",
    "chagatai_rider": "苍原轻骑",
    "chagatai_antibeast": "南境特攻营",
    "ilkhan_alchemy": "炼金工坊",
    "ilkhan_abbasid": "星塔炮台",
    "goldenhorde_barracks": "重装枪骑营",
    "goldenhorde_court": "霜狼王庭",
}

BRANCH = {
    "kesig_sharpshooter": "神射手·重弓",
    "kesig_mangudai": "曼古歹·游骑",
    "trebuchet_counterweight": "回回炮·巨石",
    "trebuchet_thunderbomb": "震天雷·火药",
    "ordu_yam_station": "驿站·疾风营",
    "ordu_pasture": "斡耳朵牧场",
    "chagatai_composite_cav": "复合弓骑",
    "chagatai_javelin": "沙海镖骑",
    "chagatai_fireox": "火牛火箭阵",
    "chagatai_mahout": "驯象师·反制",
    "ilkhan_naphtha": "猛火油柜",
    "ilkhan_poison_mist": "星焰毒雾弹",
    "ilkhan_observatory": "星象塔·奥术",
    "ilkhan_battering_ram": "攻城槌营地",
    "gh_heavy_lancer": "怯薛重骑",
    "gh_rus_infantry": "长河雇佣步兵",
    "gh_darughachi": "王庭税官",
    "gh_shaman_altar": "巫祝祭坛·诅咒",
}

SPECIAL = {
    "beacon_tower": "烽火台",
    "rum_vassal_camp": "双鹰同盟营",
}

ENEMY = {
    "enemy_steppe_scout": "苍狼游哨",
    "enemy_xiliao_foot": "银沙长枪手",
    "enemy_xiliao_archer": "银沙投石手",
    "enemy_khwarazm_raider": "银沙轻骑",
    "enemy_khwarazm_heavy": "银沙重甲卫",
    "enemy_desert_assassin": "沙海刺客",
    "enemy_delhi_skirmisher": "鎏金散兵",
    "enemy_delhi_elephant": "鎏金战象",
    "enemy_arab_levy": "沙海征召兵",
    "enemy_rum_ghazi": "双鹰斗士",
    "enemy_abbasid_shield": "星塔盾卫",
    "enemy_crusader_knight": "白羽骑士",
    "enemy_wall_catapult": "城垣投石车",
    "enemy_syrian_cleric": "星塔祭司",
    "enemy_rus_axeman": "长河斧兵",
    "enemy_rus_druzhina": "长河亲卫",
    "enemy_polish_lancer": "黑鹰枪骑",
    "enemy_hungarian_xbow": "冰河弩手",
    "enemy_lithuanian_wolf": "灰林狼骑",
    "enemy_teutonic_warden": "黑岩骑士",
    "enemy_kamikaze_samurai": "东溟浪客",
    "enemy_wakou_skiff": "海上快船",
    "enemy_viet_ambusher": "藤泽伏击者",
    "enemy_java_war_elephant": "雨林巨象",
    "enemy_mamluk_archer": "沙海禁卫弓手",
    "enemy_mamluk_lancer": "沙海禁卫枪骑",
}

MAP = {
    "map_steppe": "苍狼原",
    "map_central_asia": "黄金谷沙海",
    "map_west_asia": "千塔之城",
    "map_east_europe": "冰河原野",
    "map_kamikaze": "风暴海湾",
    "map_jungle": "藤江雨泽",
    "map_ain_jalut": "狮王之谷",
}

NODE = {
    1: "苍狼原·河源营地", 2: "金帐王庭", 3: "碎叶七川", 4: "黄金谷·撒兰",
    5: "赤沙荒漠", 6: "雪脊山口", 7: "五河边境", 8: "星焰高原", 9: "孔雀绿洲",
    10: "千塔之城·围城", 11: "双鹰原", 12: "玫瑰绿洲·双城", 13: "长河草原",
    14: "黑土平原", 15: "黑鹰原野", 16: "冰河渡口", 17: "碧海归帆",
    18: "东溟风暴湾", 19: "藤江迷雾泽", 20: "狮王之谷·决战",
}

FACTION = {
    "yuan": "天穹王庭",
    "chagatai": "飓沙汗国",
    "ilkhan": "星焰汗国",
    "goldenhorde": "霜狼汗国",
    "special": "同盟设施",
}

SKILL = {  # 英雄大招（内部名 -> 显示名；含 5★ 天命）
    "skill.ult.hero_genghis": "苍狼号令",
    "skill.ult.hero_subutai": "千里奔袭",
    "skill.ult.hero_hulagu": "星坠火雨",
    "skill.ult.hero_kublai": "百铳齐鸣·海东青",
    "skill.ult.hero_batu": "霜幕铁壁",
    "skill.ult.hero_chagatai": "札撒律令",
    "skill.ult.hero_tolui": "诱敌深入",
    "skill.ult.hero_guokan": "火药轰鸣",
    "skill.ult.hero_jebe": "一箭绝杀",
    "skill.ult.hero_jelme": "狼矢齐发",
    "skill.ult.hero_muqali": "太师阵令",
    "skill.ult.hero_uriyangkhadai": "奇兵涉险",
    "skill.ult.hero_rum_sultan": "双鹰援军",
    "skill.ult.boss_hojo": "沧溟风暴",
    "skill.ult.boss_bela": "霜晶方阵",
    "skill.shield.boss_bela": "晶壁护盾",
    "skill.ult.boss_baibars": "狮王绝命冲锋",
    "skill.retreat.boss_baibars": "伪装后撤",
    "skill.stake.boss_viet_java": "白藤暗桩",
    "skill.storm.boss_bahadur": "象群践踏",
    "skill.wall.boss_baghdad": "黄金城壁",
}

STATUS = {
    "status.burn": "灼烧", "status.poison": "毒雾侵蚀", "status.slow": "减速",
    "status.frost": "霜冻", "status.stun": "眩晕", "status.fear": "恐惧",
    "status.taunt": "嘲讽", "status.execute": "斩杀", "status.vulnerable": "易伤",
    "status.shred": "破甲", "status.break_shield": "碎盾", "status.stealth": "潜行",
    "status.reveal": "显形", "status.knockback": "击退", "status.immunity": "霸体",
    "status.dot": "持续伤害", "status.heal_block": "禁疗", "status.armor_up": "护甲强化",
    "status.speed_up": "疾行", "status.freeze": "冻结",
}

TECH = {  # 丝绸科技（key 查询约定：tech.<id>，例 DisplayName('tech.tech_y1')）
    "tech.tech_y1": "苍狼角弓工艺", "tech.tech_y2": "配重机械学", "tech.tech_y3": "驿道快马",
    "tech.tech_c1": "飓沙双鞍", "tech.tech_c2": "火药火箭改良", "tech.tech_c3": "沙海烽火网",
    "tech.tech_i1": "星焰炼油术", "tech.tech_i2": "星塔星盘", "tech.tech_i3": "破城铁锤",
    "tech.tech_g1": "具装铁马铠", "tech.tech_g2": "霜狼督税律", "tech.tech_g3": "巫祝铜鼓",
}

TALENT = {  # 分封天赋（key 查询约定：talent.<id>）
    "talent.tal_start_gold": "苍原军需", "talent.tal_command_cap": "千户扩张",
    "talent.tal_auto_branch": "军制直属", "talent.tal_offline_eff": "金帐驿网",
    "talent.tal_hero_cd": "金牌调令", "talent.tal_terrain_resist": "四方水土",
    "talent.tal_base_power": "长生天祝佑", "talent.tal_seal_gain": "宗王分封法",
}

SYNERGY = {  # 阵营羁绊（key 查询约定：syn.<id>）
    "syn.syn_steppe_storm": "苍原风暴", "syn.syn_imperial_ordnance": "天穹炮火",
    "syn.syn_kipchak_curtain": "霜狼铁幕", "syn.syn_silk_road": "丝路双轨",
    "syn.syn_desert_beacon": "大漠烽烟", "syn.syn_siege_symphony": "破城协奏",
    "syn.syn_tengri_majesty": "长生天之威",
}

ROLE = {  # 英雄定位（key 查询约定：role.<内部定位名>）
    "role.统帅": "统帅", "role.奇袭": "奇袭", "role.守备": "守备", "role.开荒": "开荒",
    "role.攻城": "攻城", "role.法度": "法度", "role.狙击": "狙击", "role.阵地": "阵地",
    "role.雨林对策": "雨林对策", "role.元朝火器": "天穹火器", "role.附庸": "同盟",
}

RARITY = {  # 英雄品质（key 查询约定：rarity.SSR/SR/R）
    "rarity.SSR": "天骄", "rarity.SR": "骁将", "rarity.R": "锐卒",
}

TERMS = {
    "currency.cattle": "牛羊", "currency.silk": "丝绸", "currency.silver": "白银",
    "currency.enhstone": "强化石", "currency.seal": "长生天之印",
    "currency.tribute": "汗国贡品", "currency.shard": "名将碎片", "currency.gold": "金币",
    "term.branch": "转职", "term.relocate": "迁徙", "term.command_cap": "军令上限",
    "term.prestige": "分封汗国", "term.endless": "无尽试炼", "term.sweep": "扫荡",
    "term.star1": "一星大捷", "term.star2": "二星完胜", "term.star3": "三星横扫",
    "term.slot_t": "塔位", "term.slot_high": "高地", "term.slot_mob": "营地",
    "term.slot_beacon": "烽火位", "term.slot_barracks": "兵营位",
    "term.recruit": "招募", "term.tech": "汗国科技", "term.market": "汗庭军市",
    "term.daily": "日常试炼", "term.signin": "七日签到", "term.aura": "驻守光环",
    "term.dr": "控制抗性", "term.leak": "漏怪", "term.wave": "波次",
    "term.difficulty": "军情等级",
    **TECH, **TALENT, **SYNERGY, **ROLE, **RARITY,
}

UI = {
    "ui.battle_start": "开战", "ui.battle_next_wave": "下一波", "ui.speed2": "二倍速",
    "ui.pause": "暂停", "ui.auto": "自动战斗", "ui.result_victory": "大捷",
    "ui.result_defeat": "败退", "ui.resume": "续战", "ui.exit": "撤军",
    "ui.upgrade": "升级", "ui.sell": "撤除", "ui.respec": "重修",
    "ui.hero_ult": "名将技", "ui.settings": "设置", "ui.atlas": "图鉴",
    "ui.world_map": "汗国舆图", "ui.camp": "斡耳朵大帐", "ui.odds_notice": "概率公示",
}

ENV = {  # 地图环境机制显示名（key = config maps[].env）
    "env.clear": "晴原", "env.sandstorm": "沙暴", "env.siege_wall": "围城城壁",
    "env.ice_river": "冰河封冻", "env.typhoon": "风暴海况", "env.jungle_mud": "雨林泥沼",
    "env.feigned_retreat": "峡谷伏击",
}


def main():
    # 权威清单校验：config 里每个实体都必须有显示名，缺一个直接报错
    missing = []
    for b in CFG["bosses"]:
        if b["id"] not in BOSS:
            missing.append(b["id"])
    for h in CFG["heroes"]:
        if h["id"] not in HERO:
            missing.append(h["id"])
    for t in CFG["towers"]:
        if t["id"] not in TOWER:
            missing.append(t["id"])
        for key in ("A", "B"):
            if t["branches"][key]["id"] not in BRANCH:
                missing.append(t["branches"][key]["id"])
    for s in CFG.get("specialStructures", []):
        if s["id"] not in SPECIAL:
            missing.append(s["id"])
    for e in CFG["enemies"]:
        if e["id"] not in ENEMY:
            missing.append(e["id"])
    for m in CFG["maps"]:
        if m["id"] not in MAP:
            missing.append(m["id"])
    for n in CFG["nodes"]:
        if n["id"] not in NODE:
            missing.append(f"node_{n['id']}")
    for f in CFG["factions"]:
        if f["id"] not in FACTION:
            missing.append(f["id"])
    for t in CFG["metaProgression"]["silkTechTree"]:
        if f"tech.{t['id']}" not in TECH:
            missing.append(f"tech.{t['id']}")
    for t in CFG["prestige"]["talents"]:
        if f"talent.{t['id']}" not in TALENT:
            missing.append(f"talent.{t['id']}")
    for s in CFG.get("synergies", []):
        if f"syn.{s['id']}" not in SYNERGY:
            missing.append(f"syn.{s['id']}")
    for r in {h["role"] for h in CFG["heroes"]}:
        if f"role.{r}" not in ROLE:
            missing.append(f"role.{r}")
    for ra in {h["rarity"] for h in CFG["heroes"]}:
        if f"rarity.{ra}" not in RARITY:
            missing.append(f"rarity.{ra}")
    if missing:
        raise SystemExit(f"缺少显示名映射: {missing}")

    doc = {
        "$schema": {
            "说明": "游戏内显示名映射表（zhCN）。内部 ID 为唯一 key；任何合规改名只改本文件，不改代码与数值配置。",
            "查询方式": "DisplayName(id)：先查 entities/skills/status/terms/ui/env 各组的扁平 key，全部 miss 时回退内部名并在开发环境报警。",
            "节点键格式": "node_01 ... node_20（对应 config nodes.id 与 waves_20_nodes.json nodeId）。",
            "版本": "1.0",
            "来源": "docs/08 §2.3 演义化命名对照表",
        },
        "entities": {
            "nodes": {f"node_{i:02d}": name for i, name in NODE.items()},
            "maps": MAP,
            "bosses": BOSS,
            "heroes": HERO,
            "towers": TOWER,
            "branches": BRANCH,
            "special_structures": SPECIAL,
            "enemies": ENEMY,
            "factions": FACTION,
        },
        "skills": SKILL,
        "status": STATUS,
        "terms": TERMS,
        "ui": UI,
        "env": ENV,
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(doc, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    total = sum(len(v) for v in doc["entities"].values()) + len(SKILL) + len(STATUS) + len(TERMS) + len(UI) + len(ENV)
    print(f"written: {OUT} | entities={sum(len(v) for v in doc['entities'].values())} | total_keys={total}")


if __name__ == "__main__":
    main()
