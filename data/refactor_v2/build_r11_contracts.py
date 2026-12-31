#!/usr/bin/env python3
"""R11 契约：N19 基于 R10(7b7d9097)。重点 W14（×0.8/间隔×1.15），W9/W12/W13 微调（×0.95），W15 终局不动。"""
import json, hashlib
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
SRC = ROOT / "data/refactor_v2/r10/level_19_藤江迷雾泽.r10.json"
OUT = ROOT / "data/refactor_v2/r11"
OUT.mkdir(exist_ok=True)

lv = json.loads(SRC.read_text(encoding="utf-8"))
before = {}
for w in lv["waves"]:
    n = w["n"]
    if n in (9, 12, 13):
        before[n] = [(g["enemy"], g["count"], g["interval"]) for g in w["groups"]]
        for g in w["groups"]:
            g["count"] = max(1, round(g["count"] * 0.95))
    elif n == 14:
        before[n] = [(g["enemy"], g["count"], g["interval"]) for g in w["groups"]]
        for g in w["groups"]:
            g["count"] = max(1, round(g["count"] * 0.8))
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
be["reconcileNote"] = "R11：W14 ×0.8/间隔×1.15（重点）；W9/W12/W13 ×0.95；W15 终局不动"

(OUT / "level_19_藤江迷雾泽.r11.json").write_text(json.dumps(lv, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
(OUT / "n19_r11_diff.json").write_text(json.dumps({
    "r10_before": {str(n): before[n] for n in sorted(before)},
    "budget": {"killGoldTotal": {"r10": 6583, "r11": kill},
               "normalBudget": {"r10": 11398, "r11": start + kill + bonus},
               "theoreticalMax": start + kill + bonus + sum(caps)}}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
for f in ["level_19_藤江迷雾泽.r11.json", "n19_r11_diff.json"]:
    print(f, hashlib.sha256((OUT / f).read_bytes()).hexdigest()[:16])
print(f"budget: kill={kill} bonus={bonus} normal={start+kill+bonus} earlyMax={sum(caps)} theoMax={start+kill+bonus+sum(caps)}")
w14 = next(w for w in lv["waves"] if w["n"] == 14)
print("W14 groups:", [(g['enemy'], g['count'], g['interval']) for g in w14['groups']])
assert lv["road"]["routeGroups"] == {"land": 0, "water": 1}
assert "P11" in [p["id"] for p in lv["pads"]] and "P12" in [p["id"] for p in lv["pads"]]
assert lv["waves"][-1].get("bossId") == "boss_viet_java" and len(lv["waves"]) == 15
w15 = lv["waves"][-1]
assert w15["groups"] == json.loads((ROOT / "data/refactor_v2/r10/level_19_藤江迷雾泽.r10.json").read_text(encoding="utf-8"))["waves"][-1]["groups"]
print("invariants PASS: routes/P11P12/W15 unchanged/15 waves")
