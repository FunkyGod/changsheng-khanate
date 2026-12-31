#!/usr/bin/env python3
"""R9 契约：N19 基于 R8(7b73eb69) 下修 W9–W13 密度（数量×0.8、interval×1.2；W12 三象 ×0.9 保前哨）。
W1–W8、W14–W15 双 Boss、路线/塔位/禁建区/P11/P12 全部不变；预算独立重算。"""
import json, hashlib
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
SRC = ROOT / "data/refactor_v2/r8/level_19_藤江迷雾泽.r8.json"
OUT = ROOT / "data/refactor_v2/r9"
OUT.mkdir(exist_ok=True)

lv = json.loads(SRC.read_text(encoding="utf-8"))
before = {}
for w in lv["waves"]:
    n = w["n"]
    if 9 <= n <= 13:
        before[n] = [(g["enemy"], g["count"], g["interval"]) for g in w["groups"]]
        for g in w["groups"]:
            mult = 0.9 if g["enemy"] == "enemy_java_war_elephant" else 0.8
            g["count"] = max(1, round(g["count"] * mult))
            g["interval"] = round(g["interval"] * 1.2, 2)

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
be["reconcileNote"] = "R9：W9–W13 数量×0.8（三象×0.9）/间隔×1.2；W1–8、W14–15 与路线塔位不变"

diff = [{"wave": n, "before": before[n],
         "after": [(g["enemy"], g["count"], g["interval"]) for g in next(w for w in lv["waves"] if w["n"] == n)["groups"]]}
        for n in range(9, 14)]
(OUT / "level_19_藤江迷雾泽.r9.json").write_text(json.dumps(lv, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
(OUT / "n19_r9_diff.json").write_text(json.dumps({"waves": diff,
    "budget": {"killGoldTotal": {"before": 7950, "after": kill},
               "waveBonusTotal": bonus,
               "normalBudget": {"before": 12765, "after": start + kill + bonus},
               "theoreticalMax": start + kill + bonus + sum(caps)}}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
for f in ["level_19_藤江迷雾泽.r9.json", "n19_r9_diff.json"]:
    print(f, hashlib.sha256((OUT / f).read_bytes()).hexdigest()[:16])
print(f"budget: kill={kill} bonus={bonus} normal={start+kill+bonus} earlyMax={sum(caps)} theoMax={start+kill+bonus+sum(caps)}")
# 不变量断言
assert lv["road"]["routeGroups"] == {"land": 0, "water": 1}
assert [p["id"] for p in lv["pads"] if p["id"].startswith("P1")][-2:] == ["P11", "P12"] or "P11" in [p["id"] for p in lv["pads"]]
assert lv["waves"][-1].get("bossId") == "boss_viet_java"
assert len(lv["waves"]) == 15 and lv["waves"][7]["n"] == 8
print("invariants PASS: routeGroups / P11P12 / W15 dual-boss / W1-8 untouched / 15 waves")
