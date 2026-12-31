#!/usr/bin/env python3
"""R10 契约：N19 基于 R9(f5dde702) 二次下修 W9–W13——重点 W12/W13。
梯度：W9–W11 ×0.9；W12 ×0.85（三象再 ×0.9）；W13 ×0.9 + interval ×1.15。
W1–W8、W14–W15 双 Boss、路线/塔位/P11/P12/禁建区不变；预算重算。"""
import json, hashlib
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
SRC = ROOT / "data/refactor_v2/r9/level_19_藤江迷雾泽.r9.json"
OUT = ROOT / "data/refactor_v2/r10"
OUT.mkdir(exist_ok=True)

lv = json.loads(SRC.read_text(encoding="utf-8"))
before = {}
for w in lv["waves"]:
    n = w["n"]
    if 9 <= n <= 13:
        before[n] = [(g["enemy"], g["count"], g["interval"]) for g in w["groups"]]
        for g in w["groups"]:
            mult = 0.85 if n == 12 else 0.9
            if g["enemy"] == "enemy_java_war_elephant":
                mult *= 0.9
            g["count"] = max(1, round(g["count"] * mult))
            g["interval"] = round(g["interval"] * 1.15, 2)

kg = lv["economy_v2"].get("killGoldTable") or lv["economy_v2"]["killGold"]
kill = sum(kg[g["enemy"]] * g["count"] for w in lv["waves"] for g in w["groups"])
bonus = sum(w["bonus"] for w in lv["waves"])
start = lv["level"]["startGold"]
caps = [min(w.get("prepareSeconds", 5) * 2, int(w["bonus"] * 0.5), 40) for w in lv["waves"]]
be = lv["economy_v2"]["budgetExact"]
be["killGoldTotal"] = kill
be["waveBonusTotal"] = bonus
be["normalBudget"] = start + kill + bonus
be["earlyRewardMaxAll"] = sum(caps)
be["theoreticalMax"] = start + kill + bonus + sum(caps)
be["reconcileNote"] = "R10：W9-11/W13 ×0.9、W12 ×0.85（三象×0.81）、间隔×1.15；W15 与路线塔位不变"

diff = [{"wave": n, "r8": None, "r9": None,
         "after": [(g["enemy"], g["count"], g["interval"]) for g in next(w for w in lv["waves"] if w["n"] == n)["groups"]]}
        for n in range(9, 14)]
(OUT / "level_19_藤江迷雾泽.r10.json").write_text(json.dumps(lv, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
(OUT / "n19_r10_diff.json").write_text(json.dumps({
    "r9_before": {str(n): before[n] for n in before},
    "r10_after": {str(d["wave"]): d["after"] for d in diff},
    "budget": {"killGoldTotal": {"r9": 7233, "r10": kill},
               "normalBudget": {"r9": 12048, "r10": start + kill + bonus},
               "theoreticalMax": start + kill + bonus + sum(caps)}}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
for f in ["level_19_藤江迷雾泽.r10.json", "n19_r10_diff.json"]:
    print(f, hashlib.sha256((OUT / f).read_bytes()).hexdigest()[:16])
print(f"budget: kill={kill} bonus={bonus} normal={start+kill+bonus} earlyMax={sum(caps)} theoMax={start+kill+bonus+sum(caps)}")
assert lv["road"]["routeGroups"] == {"land": 0, "water": 1}
assert "P11" in [p["id"] for p in lv["pads"]] and "P12" in [p["id"] for p in lv["pads"]]
assert lv["waves"][-1].get("bossId") == "boss_viet_java" and len(lv["waves"]) == 15
w12 = next(w for w in lv["waves"] if w["n"] == 12)
print("W12 groups:", [(g['enemy'], g['count']) for g in w12['groups']])
print("invariants PASS")
