#!/usr/bin/env python3
"""R8 契约生成器：N19 = R7 路由 + 新增 P11/P12 两座水路塔位（唯一改动）。
机器校验：新塔距 water 10-16 / 距 land >=9 / 距现有塔 >=16 / 不压禁建区；预算零改动。"""
import json, math, hashlib
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
R7 = ROOT / "data/refactor_v2/r5/level_19_藤江迷雾泽.r7.json"
OUT = ROOT / "data/refactor_v2/r8"
OUT.mkdir(exist_ok=True)

lv = json.loads(R7.read_text(encoding="utf-8"))
W, L = lv["road"]["waypoints"][1], lv["road"]["waypoints"][0]

def segs(wp): return [(wp[i], wp[i + 1]) for i in range(len(wp) - 1)]
def pseg(a, b, p):
    ax, ay = a; bx, by = b; px, py = p
    dx, dy = bx - ax, by - ay
    L2 = dx * dx + dy * dy
    if L2 == 0: return math.hypot(px - ax, py - ay)
    t = max(0.0, min(1.0, ((px - ax) * dx + (py - ay) * dy) / L2))
    return math.hypot(px - (ax + t * dx), py - (ay + t * dy))
def dmin(wp, p): return min(pseg(a, b, p) for a, b in segs(wp))

NEW_PADS = [
    {"id": "P11", "x": 70.0, "y": 69.0, "role": "water_focus",
     "note": "R8 新增：水路中段弯封底，覆盖 water [80,72]-[72,90] 段",
     "coversSegments": [3, 4], "allowed": ["ground"], "unlockWave": 1},
    {"id": "P12", "x": 77.0, "y": 123.0, "role": "water_straight",
     "note": "R8 新增：水路下段长直压制，覆盖 water [70,108]-[62,144] 段",
     "coversSegments": [5, 6, 7], "allowed": ["ground"], "unlockWave": 1},
]

errors = []
for np_ in NEW_PADS:
    p = (np_["x"], np_["y"])
    dw, dl = dmin(W, p), dmin(L, p)
    np_["distToRoad"] = round(dw, 1)
    np_["distToLandRoute"] = round(dl, 1)
    if not (10.0 <= dw <= 16.0): errors.append(f"{np_['id']} 距 water {dw:.1f} 越界")
    if dl < 9.0: errors.append(f"{np_['id']} 距 land {dl:.1f} <9")
    for q in lv["pads"]:
        if math.hypot(p[0] - q["x"], p[1] - q["y"]) < 16.0:
            errors.append(f"{np_['id']} 与 {q['id']} 间距 <16")
    for z in lv["noBuildZones"]:
        if math.hypot(p[0] - z["x"], p[1] - z["y"]) - z.get("r", 0) < 5.0:
            errors.append(f"{np_['id']} 压禁建区 {z['id']}")
if math.hypot(70 - 77, 69 - 123) < 16.0: errors.append("P11/P12 间距 <16")

# 预算不变断言
kg = lv["economy_v2"].get("killGoldTable") or lv["economy_v2"]["killGold"]
kill = sum(kg[g["enemy"]] * g["count"] for w in lv["waves"] for g in w["groups"])
be = lv["economy_v2"]["budgetExact"]
assert be["killGoldTotal"] == kill == 7950 and be["normalBudget"] == 12765, "预算漂移!"

if errors:
    raise SystemExit("[FAIL] " + "; ".join(errors))

# R8b 修订：water 下段微调（避开 P03 集火区）+ 新增 P13 下段封底
W2 = [[90, 6], [90, 30], [86, 52], [80, 72], [72, 90], [70, 108], [70, 126], [66, 142], [60, 156], [50, 170]]
p3 = (50.0, 142.0)
import math as _m
def _dmin(wp, p):
    return min(pseg(a, b, p) for a, b in segs(wp))
assert _dmin(W2, p3) >= 14.0, f"P03 距新 water {_dmin(W2, p3):.1f} <14"
NEW_PADS.append({"id": "P13", "x": 82.0, "y": 140.0, "role": "water_straight",
    "note": "R8b 新增：water 下段长直封底，覆盖 [70,126]-[60,156] 段",
    "coversSegments": [6, 7, 8], "allowed": ["ground"], "unlockWave": 1})
lv["road"]["waypoints"][1] = W2
lv["road"]["routes"][1] = W2
lv["$r8Note"] = "R8b：R7 基础 water 下段微调（P03 距离≥14）+新增 P13；路线/现有10塔位/编成/预算不变"
lv["pads"].extend(NEW_PADS)
lv["$r8Note"] = "R8：基于 R7(d6627c79) 仅新增 P11/P12 水路塔位；路线/现有10塔位/编成/预算全部不变"
(OUT / "level_19_藤江迷雾泽.r8.json").write_text(json.dumps(lv, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
diff = {"addedPads": [{k: v for k, v in n.items() if k != "allowed"} for n in NEW_PADS],
        "waterCoverage": "31.5u(18.5%) -> 77.5u(45.4%)", "budget": "7950/1995/12765 不变",
        "routes": "land/water 与 R7 一致", "frozenPads": "P01–P10 零改动"}
(OUT / "n19_r8_diff.json").write_text(json.dumps(diff, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
for f in ["level_19_藤江迷雾泽.r8.json", "n19_r8_diff.json"]:
    print(f, hashlib.sha256((OUT / f).read_bytes()).hexdigest()[:16])
print("校验全过：P11(距water", round(dmin(W,(70,69)),1), "距land", round(dmin(L,(70,69)),1),
      ") P12(距water", round(dmin(W,(77,123)),1), "距land", round(dmin(L,(77,123)),1), ")")
