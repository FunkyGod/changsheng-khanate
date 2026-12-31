#!/usr/bin/env python3
"""生成 R5 契约修订：N19 双路线（water/land）+ N20 中盘密度下调。
不改冻结塔位/不删波次/Boss；独立重算预算；输出到 data/refactor_v2/r5/。"""
import json, hashlib, math, shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
SRC = ROOT / "dist/refactor-v2-replay-r4/data"
OUT = ROOT / "data/refactor_v2/r5"
OUT.mkdir(parents=True, exist_ok=True)
CFG = json.loads((ROOT / "data/game_balance_config.json").read_text(encoding="utf-8"))
EM = {e["id"]: e for e in CFG["enemies"]}

def seg(a, b):
    return math.hypot(b[0]-a[0], b[1]-a[1])

def route_len(wp):
    return round(sum(seg(wp[i], wp[i+1]) for i in range(len(wp)-1)), 1)

def seg_point_dist(a, b, p):
    ax, ay = a; bx, by = b; px, py = p
    dx, dy = bx-ax, by-ay
    L2 = dx*dx + dy*dy
    if L2 == 0: return math.hypot(px-ax, py-ay)
    t = max(0.0, min(1.0, ((px-ax)*dx + (py-ay)*dy)/L2))
    return math.hypot(px-(ax+t*dx), py-(ay+t*dy))

def min_dist(wp, p):
    return min(seg_point_dist(wp[i], wp[i+1], p) for i in range(len(wp)-1))

# ================================================================ N19：单路线 → water/land 双路线
lv19 = json.loads((SRC / "level_19_藤江迷雾泽.json").read_text(encoding="utf-8"))
old_wp = lv19["road"]["waypoints"]

# 陆路=现有路线不变；水路=右侧新折线（入口 (86,2) 南侧水域→沿右缘下行→中段横切→汇入 (50,162) 前段）
WATER = [[90, 6], [90, 30], [86, 52], [80, 72], [72, 90], [70, 108], [66, 126], [62, 144], [56, 158], [50, 170]]
LAND = [list(p) for p in old_wp]

# 校验：水路与全部 10 塔位距离 ≥ 9（不压塔位、可布防）
viol = []
for p in lv19["pads"]:
    d = min_dist(WATER, (p["x"], p["y"]))
    if d < 9.0:
        viol.append((p["id"], round(d, 1)))
print("N19 水路与塔位最小距离:", [(p['id'], round(min_dist(WATER, (p['x'], p['y'])),1)) for p in lv19['pads']])
assert not viol, f"水路压塔位: {viol}"

lv19["road"]["waypoints"] = [LAND, WATER]
lv19["road"]["routes"] = [LAND, WATER]
lv19["road"]["multiRoute"] = True
lv19["road"]["routeGroups"] = {"land": 0, "water": 1}
lv19["road"]["entry"] = {"x": 86, "y": 2, "dir": "down", "note": "东北敌营入口；W15 起 tran 走 water 路由、raden 走 land 路由"}
lv19["road"]["moveRule"] = "多路图：W1–W14 敌人按 routes 顺序轮转；W15 双首领强制分线（tran→water，raden→land）；water 自 W9 段切入，与 land 中段弯无重叠"
# 环境行为契约（供开发实现 stakeLock/潜行事件）
lv19["envContract"] = {
    "stakeLock": {"trigger": "periodic", "periodSec": 10, "effects": [{"type": "pad_lock", "count": 1, "durationSec": 5, "targetSelect": "near_water_towers"}], "routeScope": "both"},
    "tranStealth": {"trigger": "periodic", "periodSec": 10, "effects": [{"type": "stealth", "durationSec": 3, "target": "boss_viet_java_tran"}], "note": "潜行仅 water 路由首领"},
    "eventNames": ["stakeLock", "stealth_start", "stealth_end"]
}

# 预算重算：W15 编成不变（trans/raden 由 Boss 定义承载），普通波次不变 → 预算与原版一致，仅路长变化
def budget_of(lv):
    kg = lv["economy_v2"].get("killGoldTable") or lv["economy_v2"].get("killGold")
    kill = sum(kg[g["enemy"]] * g["count"] for w in lv["waves"] for g in w["groups"])
    bonus = sum(w["bonus"] for w in lv["waves"])
    return {"killGoldTotal": kill, "waveBonusTotal": bonus, "normalBudget": lv["level"]["startGold"] + kill + bonus}

b19 = budget_of(lv19)
lv19["economy_v2"]["budgetExact"].update(b19)
lv19["economy_v2"]["budgetExact"]["reconcileNote"] = "R7 修订：water 从 W9 切入避开 land 中段弯，改双路线不改编成；路长 land={} water={}".format(route_len(LAND), route_len(WATER))
lv19["road"]["lengthApprox"] = {"land": route_len(LAND), "water": route_len(WATER)}
(OUT / "level_19_藤江迷雾泽.r7.json").write_text(json.dumps(lv19, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

# ================================================================ N20：W8–W13 中盘密度下调（-30% 数量，interval 放宽）
lv20 = json.loads((SRC / "level_20_狮王之谷·决战.json").read_text(encoding="utf-8"))
before = {}
for w in lv20["waves"]:
    if 8 <= w["n"] <= 13:
        before[w["n"]] = [(g["enemy"], g["count"], g["interval"]) for g in w["groups"]]
        for g in w["groups"]:
            g["count"] = max(1, round(g["count"] * 0.7))
            g["interval"] = round(g["interval"] * 1.15, 2)
# W13 保留高压（终盘前哨），仅 -15%
w13 = next(w for w in lv20["waves"] if w["n"] == 13)
for g in w13["groups"]:
    g["count"] = max(1, round(g["count"] / 0.7 * 0.85))

b20 = budget_of(lv20)
be = lv20["economy_v2"]["budgetExact"]
be.update(b20)
be["reconcileNote"] = "R5 修订：W8-W13 数量×0.7/间隔×1.15（W13 ×0.85），独立重算"

# 修订对照
diff_rows = []
for w in lv20["waves"]:
    if 8 <= w["n"] <= 13:
        b = before[w["n"]]
        a = [(g["enemy"], g["count"], g["interval"]) for g in w["groups"]]
        diff_rows.append({"wave": w["n"], "before": b, "after": a})
(OUT / "level_20_狮王之谷·决战.r5.json").write_text(json.dumps(lv20, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
(OUT / "n20_diff.json").write_text(json.dumps(diff_rows, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

# SHA256
for f in ["level_19_藤江迷雾泽.r5.json", "level_20_狮王之谷·决战.r5.json", "n20_diff.json"]:
    h = hashlib.sha256((OUT / f).read_bytes()).hexdigest()[:16]
    print(f"{f}: sha256[:16]={h}")
print(f"N19 budget: kill={b19['killGoldTotal']} bonus={b19['waveBonusTotal']} normal={b19['normalBudget']} | land={route_len(LAND)} water={route_len(WATER)}")
print(f"N20 budget: kill {be['killGoldTotal']} (原11616) normal={be['normalBudget']} (原17586)")
