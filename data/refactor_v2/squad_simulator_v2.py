#!/usr/bin/env python3
"""
[弃用校准权] 本模拟器与 v2 JS 引擎不等价（HP 100×diff vs 70×hpMult、速度×4 vs ×4.5、
全塔近似溅射、波奖开波前入账、队列 eid 引用 bug），其结果不作为正式数值证据。
正式战斗数值以 data/refactor_v2/combat_schema_v2.json 为准，经 JS 引擎（window.__gameTest）回放标定。
（保留仅用于几何覆盖/预算数量级的粗查。）
"""
=============================================================================
按 docs/20 v1.2 契约跑逐波战斗：真实买塔/升级、真实金币节奏、敌人沿契约路型行进。
用途：20 关草案的**设计目标压力比验证**（草案未实机化，结果只证几何+预算自洽，不证成品平衡）。
"""
import json
import math
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
OUT = ROOT / "data" / "refactor_v2"
CFG = json.loads((ROOT / "data" / "game_balance_config.json").read_text(encoding="utf-8"))
ENEMY = {e["id"]: e for e in CFG["enemies"]}
ARMOR_K, RES_K = 100.0, 100.0
DT = 0.1


def seg_point_dist(a, b, p):
    ax, ay = a; bx, by = b; px, py = p
    dx, dy = bx - ax, by - ay
    L2 = dx * dx + dy * dy
    if L2 == 0: return math.hypot(px - ax, py - ay)
    t = max(0.0, min(1.0, ((px - ax) * dx + (py - ay) * dy) / L2))
    return math.hypot(px - (ax + t * dx), py - (ay + t * dy))


def route_len(wp):
    return sum(math.hypot(wp[i+1][0]-wp[i][0], wp[i+1][1]-wp[i][1]) for i in range(len(wp)-1))


def route_point(wp, d):
    """沿路里程 d -> (x,y)"""
    acc = 0.0
    for i in range(len(wp) - 1):
        seg = math.hypot(wp[i+1][0]-wp[i][0], wp[i+1][1]-wp[i][1])
        if acc + seg >= d:
            t = (d - acc) / seg
            return (wp[i][0] + (wp[i+1][0]-wp[i][0]) * t, wp[i][1] + (wp[i+1][1]-wp[i][1]) * t)
        acc += seg
    return wp[-1]


def sim_level(lv_file, auto_build=True, verbose=False):
    c = json.loads(Path(lv_file).read_text(encoding="utf-8"))
    lv = c["level"]
    kg = c["economy_v2"].get("killGoldTable") or c["economy_v2"].get("killGold") or {}
    routes = c["road"]["routes"] if c["road"].get("routes") else [c["road"]["waypoints"]]
    rlens = [route_len(r) for r in routes]
    total_len = max(rlens)
    gold = lv["startGold"]
    gold_earned_total = 0
    gold_spent = 0
    hp = lv["castleHp"]
    towers = []  # dict: x,y,lv,dps,range,cd
    pads = c["pads"]

    nid = int(lv["id"].replace("v2_lv", ""))
    node = CFG["nodes"][nid - 1]
    meta_power = node.get("metaPower", 1.0) * 1.25  # 跨图养成乘区 × 名将驻守光环（沿用旧版口径）

    def eff_dps(t, tgt):
        mit = ARMOR_K / (ARMOR_K + max(0, tgt["armor"]))
        crit = 1 + t["crit"] * 0.6
        return t["dps"] * crit * mit * (1 + (t["lv"] - 1) * 0.35) * meta_power

    def try_build(wave_n):
        nonlocal gold, gold_spent
        if not auto_build: return
        order = sorted(pads, key=lambda p: -(p.get("coverageLen@range22", 0) or 0))  # 覆盖大者优先
        for p in order:
            t = next((t for t in towers if t["pad"] == p["id"]), None)
            if t is None and len(towers) < lv.get("commandCap", 10):
                if gold >= 60:
                    gold -= 60; gold_spent += 60
                    towers.append({"pad": p["id"], "x": p["x"], "y": p["y"], "lv": 1,
                                    "dps": 13, "range": 22, "crit": 0.1, "cd": 0.0})
            elif t is not None and t["lv"] < 3 and gold >= 55 * t["lv"]:
                gold -= 55 * t["lv"]; gold_spent += 55 * t["lv"]
                t["lv"] += 1
                t["range"] += 3

    results = []
    ult_cd = 0.0  # 者勒蔑 W3 起：狼矢齐发 26s CD，6 目标 ×180 物理
    for w in c["waves"]:
        try_build(w["n"])
        gold += w["bonus"]
        hp_sc = w.get("hpScale") or 1.0 + 0.09 * (w["n"] - 1)  # 契约显式（v2 草案系数），首关缺省用 0.09
        diff = node["difficulty"]
        # 敌人队列（按路线轮转分配）
        queue = []
        ri = 0
        for g in w["groups"]:
            e = ENEMY[g["enemy"]]
            for i in range(g["count"]):
                queue.append((i * g["interval"], ri, e, g["enemy"]))
                ri += 1
        queue.sort()
        alive = []
        qi = 0
        t = 0.0
        leaks = 0
        spawn_end = queue[-1][0] + 1 if queue else 0
        while t < spawn_end + total_len / 0.35 + 20:
            while qi < len(queue) and queue[qi][0] <= t:
                _, ri, e, eid0 = queue[qi]
                ehp = 100 * diff * e["hpMult"] * hp_sc
                alive.append({"hp": ehp, "armor": e["armor"], "res": e["res"],
                               "speed": e["speed"], "leak": e["leak"], "eid": eid0,
                               "pos": 0.0, "route": ri % len(routes),
                               "x": routes[ri % len(routes)][0][0], "y": routes[ri % len(routes)][0][1]})
                qi += 1
            ult_cd -= DT
            if w["n"] >= 3 and ult_cd <= 0 and alive:
                ult_cd = 26.0
                targets = sorted(alive, key=lambda en: -en["pos"])[:6]
                for en in targets:
                    en["hp"] -= 180 * ARMOR_K / (ARMOR_K + max(0, en["armor"]))
            for tw in towers:
                tw["cd"] -= DT
                if tw["cd"] > 0: continue
                cand = None
                for en in alive:
                    d = math.hypot(en["x"] - tw["x"], en["y"] - tw["y"])
                    if d <= tw["range"] and (cand is None or en["pos"] > cand["pos"]):
                        cand = en
                if cand is None:
                    tw["cd"] = 0.1; continue
                tw["cd"] = 0.78
                cand["hp"] -= eff_dps(tw, cand) * 0.78
                # 溅射：0.5s 内同目标区（pos 差 <2）额外 50% 伤害（连弩手 AoE 1.9 / 投石兵 AoE 4 近似）
                for en in alive:
                    if en is not cand and en["hp"] > 0 and abs(en["pos"] - cand["pos"]) < 3.0:
                        en["hp"] -= eff_dps(tw, en) * 0.78 * 0.5
            for en in alive:
                if en["hp"] <= 0: continue
                en["pos"] += en["speed"] * DT * 4  # 逻辑单位/s（旧版口径 ×4 换算）
                en["x"], en["y"] = route_point(routes[en["route"]], en["pos"])
            na = []
            for en in alive:
                if en["hp"] <= 0:
                    gold += kg.get(en["eid"], 8); gold_earned_total += kg.get(en["eid"], 8)
                    continue
                if en["pos"] >= rlens[en["route"]]:
                    leaks += en["leak"]; hp -= en["leak"]
                else:
                    na.append(en)
            alive = na
            t += DT
            if qi >= len(queue) and not alive: break
        results.append({"wave": w["n"], "leaks": leaks, "gold": round(gold), "hp": hp})
        if hp <= 0:
            break
    stars = 0 if hp <= 0 else (3 if hp >= 20 else 2 if hp >= 10 else 1)
    return {"id": lv["id"], "cleared": hp > 0, "stars": stars, "hp": hp,
            "gold_left": round(gold), "gold_earned_total": round(gold_earned_total),
            "gold_spent": round(gold_spent),
            "waves_run": len(results), "results": results}


def main():
    files = sorted(OUT.glob("level_*.json"))
    files = [f for f in files if not f.name.endswith(".frozen.json")]
    print("=" * 88)
    print("refactor_v2 战斗模拟（草案数值验证：几何+预算自洽；非成品平衡结论）")
    print("=" * 88)
    ok = 0
    for f in files:
        r = sim_level(f)
        tag = "PASS" if r["cleared"] else "FAIL"
        print(f"  {r['id']:<10} {'通关' if r['cleared'] else '败退'} {r['stars']}* HP={r['hp']:3d} 结余={r['gold_left']:5d}G 击杀入={r['gold_earned_total']:5d}G 建升支={r['gold_spent']:5d}G 跑{r['waves_run']}波 [{tag}]")
        ok += r["cleared"]
    print(f"\n{ok}/{len(files)} 关草案可通关（自动构筑基线；失败关=草案压力目标待调，不是成品结论）")
    sys.exit(0)


if __name__ == "__main__":
    main()
