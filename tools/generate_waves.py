#!/usr/bin/env python3
"""
《长生天之弓：汗国纪元》全 20 节点逐波出怪配表生成器
- 严格从 data/game_balance_config.json 的公式与敌人表出发，杜绝手算误差。
- 为每个节点生成 W1..Wn 的精确敌人组合、出怪间隔、单波总血量、公式精确 killGold 与 waveBonus。
- 输出 data/waves_20_nodes.json
"""

import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CFG_PATH = ROOT / "data" / "game_balance_config.json"
OUT_PATH = ROOT / "data" / "waves_20_nodes.json"

ACT_POOLS = {
    0: {  # 序幕·草原
        "swarm": ["enemy_steppe_scout", "enemy_xiliao_foot"],
        "fast": ["enemy_steppe_scout"],
        "ranged": ["enemy_xiliao_archer"],
        "heavy": ["enemy_khwarazm_heavy"],
        "stealth": ["enemy_desert_assassin"],
        "elite": ["enemy_khwarazm_heavy"],
    },
    1: {  # 中亚与南亚
        "swarm": ["enemy_xiliao_foot", "enemy_delhi_skirmisher"],
        "fast": ["enemy_khwarazm_raider"],
        "ranged": ["enemy_xiliao_archer"],
        "heavy": ["enemy_khwarazm_heavy"],
        "stealth": ["enemy_desert_assassin"],
        "elite": ["enemy_delhi_elephant"],
    },
    2: {  # 西亚与中东
        "swarm": ["enemy_arab_levy"],
        "fast": ["enemy_rum_ghazi"],
        "ranged": ["enemy_wall_catapult"],
        "heavy": ["enemy_crusader_knight", "enemy_abbasid_shield"],
        "stealth": ["enemy_desert_assassin"],
        "support": ["enemy_syrian_cleric"],
        "elite": ["enemy_abbasid_shield"],
    },
    3: {  # 东欧与中欧
        "swarm": ["enemy_rus_axeman"],
        "fast": ["enemy_polish_lancer"],
        "ranged": ["enemy_hungarian_xbow"],
        "heavy": ["enemy_rus_druzhina"],
        "stealth": ["enemy_lithuanian_wolf"],
        "elite": ["enemy_teutonic_warden"],
    },
    4: {  # 未竟之业（按节点细分）
        "swarm": ["enemy_kamikaze_samurai"],
        "fast": ["enemy_wakou_skiff"],
        "ranged": ["enemy_mamluk_archer"],
        "heavy": ["enemy_mamluk_lancer"],
        "stealth": ["enemy_viet_ambusher"],
        "elite": ["enemy_java_war_elephant"],
    },
}


def pick_pool(node):
    if node["id"] == 18:  # 博多湾（P2-11：增补 2 种敌人——随船盾卫 + 登陆潜行，全关 3 种 -> 5 种）
        return {
            "swarm": ["enemy_kamikaze_samurai"],
            "fast": ["enemy_wakou_skiff"],
            "ranged": ["enemy_hungarian_xbow"],
            "heavy": ["enemy_abbasid_shield"],
            "stealth": ["enemy_desert_assassin"],
            "elite": ["enemy_wakou_skiff"],
        }
    if node["id"] == 19:  # 白藤江雨林
        return {
            "swarm": ["enemy_delhi_skirmisher", "enemy_viet_ambusher"],
            "fast": ["enemy_viet_ambusher"],
            "ranged": ["enemy_arab_levy"],
            "heavy": ["enemy_java_war_elephant"],
            "stealth": ["enemy_viet_ambusher"],
            "elite": ["enemy_java_war_elephant"],
        }
    if node["id"] == 20:  # 艾因贾鲁
        return {
            "swarm": ["enemy_arab_levy", "enemy_rum_ghazi"],
            "fast": ["enemy_mamluk_archer"],
            "ranged": ["enemy_mamluk_archer"],
            "heavy": ["enemy_mamluk_lancer"],
            "stealth": ["enemy_desert_assassin"],
            "support": ["enemy_syrian_cleric"],
            "elite": ["enemy_mamluk_lancer"],
        }
    return ACT_POOLS[node["act"]]


def wave_hp_scale(w):
    return 1.0 + 0.145 * (w - 1) + 0.018 * (max(0, w - 6) ** 2)


def kill_gold_scale(difficulty, w, exp):
    # 单局塔造价固定，因此金币随关卡只温和增长(diff^0.16)，彻底消除后期 6× 通胀
    return (difficulty ** exp) * (0.42 + 0.015 * (w - 1))


def wave_bonus_gold(difficulty, w, base_wb=34, step_wb=8):
    return round(base_wb * (difficulty ** 0.22) + step_wb * w)


def generate_node_waves(cfg, node, enemy_map, boss_map):
    pool = pick_pool(node)
    total_w = node["waves"]
    diff = node["difficulty"]
    bc = cfg["meta"]["baseConstants"]
    gold_exp = cfg["idleEconomy"]["goldPerNodeExponent"]
    wb_base = cfg["idleEconomy"].get("waveBonusBase", 40)
    wb_step = cfg["idleEconomy"].get("waveBonusStep", 9)

    waves = []
    cum_gold = node["startGold"]

    for w in range(1, total_w + 1):
        hp_sc = wave_hp_scale(w)
        g_sc = kill_gold_scale(diff, w, gold_exp)
        groups = []
        boss_id = None

        # 按波次进度编排 5 阶段节奏
        if w == total_w and node["boss"]:
            boss_id = node["boss"]
            b = boss_map[boss_id]
            # 少量护卫杂兵
            if node["id"] == 4:
                groups = [
                    {"enemyId": "enemy_khwarazm_raider", "count": 6, "interval": 3.2},
                    {"enemyId": "enemy_desert_assassin", "count": 4, "interval": 4.0},
                ]
            elif node["id"] == 7:
                groups = [
                    {"enemyId": "enemy_delhi_elephant", "count": 1, "interval": 1.0},
                    {"enemyId": "enemy_delhi_skirmisher", "count": 12, "interval": 1.2},
                ]
            elif node["id"] == 10:
                groups = [
                    {"enemyId": "enemy_wall_catapult", "count": 2, "interval": 5.0},
                    {"enemyId": "enemy_abbasid_shield", "count": 4, "interval": 3.0},
                    {"enemyId": "enemy_syrian_cleric", "count": 2, "interval": 6.0},
                ]
            elif node["id"] == 16:
                groups = [
                    {"enemyId": "enemy_teutonic_warden", "count": 2, "interval": 6.0},
                    {"enemyId": "enemy_polish_lancer", "count": 6, "interval": 2.2},
                ]
            elif node["id"] == 18:
                groups = [
                    {"enemyId": "enemy_wakou_skiff", "count": 8, "interval": 2.0},
                    {"enemyId": "enemy_kamikaze_samurai", "count": 10, "interval": 1.8},
                ]
            elif node["id"] == 19:
                groups = [
                    {"enemyId": "enemy_java_war_elephant", "count": 2, "interval": 8.0},
                    {"enemyId": "enemy_viet_ambusher", "count": 10, "interval": 1.8},
                ]
            elif node["id"] == 20:
                groups = [
                    {"enemyId": "enemy_mamluk_lancer", "count": 3, "interval": 4.5},
                    {"enemyId": "enemy_mamluk_archer", "count": 8, "interval": 2.0},
                ]
        elif w == 1:
            # 仿真器校准：开局金币可建 5 塔的火力容量 ≈ 1200 EHP，W1 设 5 只宽间隔热身
            groups = [{"enemyId": pool["swarm"][0], "count": 5, "interval": 2.4}]
        elif w == 2:
            groups = [
                {"enemyId": pool["swarm"][-1], "count": 7, "interval": 1.6},
                {"enemyId": pool["fast"][0], "count": 2, "interval": 1.6},
            ]
        elif w == 3:
            groups = [
                {"enemyId": pool["fast"][0], "count": 5, "interval": 1.8},
                {"enemyId": pool["ranged"][0], "count": 2, "interval": 2.2},
            ]
        elif w == 4:
            # 首次重甲检定：Lv4 转职窗口在 W6，W4 仅放 1 个重兵（仿真器证实 2 个不可过）
            groups = [
                {"enemyId": pool["swarm"][0], "count": 8, "interval": 1.0},
                {"enemyId": pool["heavy"][0], "count": 1, "interval": 1.0},
            ]
        elif w == 5:
            groups = [
                {"enemyId": pool["stealth"][0], "count": 5, "interval": 1.4},
                {"enemyId": pool["fast"][0], "count": 5, "interval": 1.1},
            ]
        elif w == 6:
            # 首轮 Lv4 转职窗口波：承接从 W4 后移的 1 个重兵
            groups = [
                {"enemyId": pool["heavy"][0], "count": 2, "interval": 2.4},
                {"enemyId": pool["ranged"][0], "count": 5, "interval": 1.4},
            ]
        elif w <= total_w - 3:
            # 中盘混编推进
            idx_sw = w % len(pool["swarm"])
            idx_hv = w % len(pool["heavy"])
            cnt_sw = 8 + (w - 6) * 2
            cnt_hv = 2 + (w - 5) // 2
            groups = [
                {"enemyId": pool["swarm"][idx_sw], "count": cnt_sw, "interval": 0.85},
                {"enemyId": pool["heavy"][idx_hv], "count": cnt_hv, "interval": 2.1},
            ]
            if w % 2 == 1:
                groups.append({"enemyId": pool["stealth"][0], "count": 4 + (w // 4), "interval": 1.3})
            else:
                groups.append({"enemyId": pool["fast"][0], "count": 6 + (w // 3), "interval": 0.9})
            if "support" in pool and w >= 8:
                groups.append({"enemyId": pool["support"][0], "count": 1 + (w >= 11), "interval": 5.0})
        else:
            # 临近尾波的高压精英波（P0-1 修复：以波次索引做 3 相轮换，相邻尾波编成不再重复；
            # 仅轮换敌人种类——重兵/远程/潜行/快速，数量、公式、Boss 位置一律不变）
            ph = w % 3
            heavy_id = pool["heavy"][0] if ph != 1 else pool["heavy"][-1]
            if ph == 0:
                second_id = pool["ranged"][0]
            elif ph == 1:
                second_id = pool["stealth"][0]
            else:
                second_id = pool["fast"][0]
            groups = [
                {"enemyId": heavy_id, "count": 4 + (w >= 13), "interval": 1.8},
                {"enemyId": second_id, "count": 6, "interval": 1.2},
                {"enemyId": pool["elite"][0], "count": 1 + (node["id"] >= 13 and w >= total_w - 1), "interval": 6.0},
            ]
            if "support" in pool:
                groups.append({"enemyId": pool["support"][0], "count": 2, "interval": 4.5})

        # 精确核算本波 HP 与赏金（100% 由公式得出）
        wave_hp = 0.0
        wave_kill_gold = 0
        for g in groups:
            em = enemy_map[g["enemyId"]]
            unit_hp = bc["enemyBaseHp"] * diff * em["hpMult"] * hp_sc
            unit_shield = unit_hp * em.get("shieldMult", 0.0)
            wave_hp += (unit_hp + unit_shield) * g["count"]
            wave_kill_gold += round(em["gold"] * g_sc) * g["count"]

        wb = wave_bonus_gold(diff, w, wb_base, wb_step)
        if boss_id:
            b = boss_map[boss_id]
            wf = 1.0 + 0.08 * (total_w - 10)
            b_hp = bc["enemyBaseHp"] * diff * b["hpMult"] * wf
            b_sh = bc["enemyBaseHp"] * diff * b["shieldMult"] * wf
            wave_hp += b_hp + b_sh
            # Boss 击杀赏金
            wave_kill_gold += round(120 * g_sc)

        cum_gold_before = cum_gold
        cum_gold += wave_kill_gold + wb
        waves.append({
            "wave": w,
            "hpScale": round(hp_sc, 3),
            "goldScale": round(g_sc, 3),
            "groups": groups,
            "bossId": boss_id,
            "totalWaveHp": round(wave_hp),
            "killGold": wave_kill_gold,
            "waveBonus": wb,
            "cumGoldBeforeWave": cum_gold_before,
            "cumGoldAfterWave": cum_gold,
        })

    return {
        "nodeId": node["id"],
        "name": node["name"],
        "map": node["map"],
        "difficulty": diff,
        "startGold": node["startGold"],
        "totalWaves": total_w,
        "goldBeforeFinalWave": waves[-1]["cumGoldBeforeWave"],
        "totalStageGold": waves[-1]["cumGoldAfterWave"],
        "waves": waves,
    }


def main():
    cfg = json.loads(CFG_PATH.read_text(encoding="utf-8"))
    enemy_map = {e["id"]: e for e in cfg["enemies"]}
    boss_map = {b["id"]: b for b in cfg["bosses"]}
    all_nodes = [generate_node_waves(cfg, n, enemy_map, boss_map) for n in cfg["nodes"]]
    payload = {
        "version": cfg["meta"]["version"],
        "generatedBy": "tools/generate_waves.py",
        "nodeCount": len(all_nodes),
        "totalWaveCount": sum(n["totalWaves"] for n in all_nodes),
        "nodes": all_nodes,
    }
    OUT_PATH.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Generated {payload['nodeCount']} nodes / {payload['totalWaveCount']} waves -> {OUT_PATH}")
    for nd in all_nodes:
        if nd["nodeId"] in (1, 4, 7, 10, 16, 18, 19, 20):
            print(f"  N{nd['nodeId']:02d} {nd['name']:<12} | Start={nd['startGold']:3d}G | BeforeBoss={nd['goldBeforeFinalWave']:5d}G | Total={nd['totalStageGold']:5d}G")


if __name__ == "__main__":
    main()
