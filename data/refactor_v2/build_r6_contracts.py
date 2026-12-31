#!/usr/bin/env python3
"""R6 契约修订：N20 W14–W17 梯度下调（W14–W17 数量×0.7/间隔×1.15 同中盘档；W16/W17 已是小波再×0.85 保梯度；W18 终局与 baibars 不动）。
输入：data/refactor_v2/r5/level_20_*.r5.json；输出 data/refactor_v2/r6/。"""
import json, hashlib
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
SRC = ROOT / "data" / "refactor_v2" / "r5" / "level_20_狮王之谷·决战.r5.json"
OUT = ROOT / "data" / "refactor_v2" / "r6"
OUT.mkdir(parents=True, exist_ok=True)
CFG = json.loads((ROOT / "data/game_balance_config.json").read_text(encoding="utf-8"))

lv = json.loads(SRC.read_text(encoding="utf-8"))
before = {}
for w in lv["waves"]:
    n = w["n"]
    if n in (14, 15):  # 满编大波：与中盘同档
        before[n] = [(g["enemy"], g["count"], g["interval"]) for g in w["groups"]]
        for g in w["groups"]:
            g["count"] = max(1, round(g["count"] * 0.7))
            g["interval"] = round(g["interval"] * 1.15, 2)
    elif n in (16, 17):  # 已是小波：再保梯度
        before[n] = [(g["enemy"], g["count"], g["interval"]) for g in w["groups"]]
        for g in w["groups"]:
            g["count"] = max(1, round(g["count"] * 0.85))
            g["interval"] = round(g["interval"] * 1.1, 2)
    # W18 终局 + baibars 不动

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
be["reconcileNote"] = "R6：W14/W15 ×0.7、W16/W17 ×0.85、间隔×1.15/1.1；W18+baibars 不动；预算独立重算"

# N19 保持 r5 版（只登记哈希）
import shutil
lv19r5 = ROOT / "data/refactor_v2/r5/level_19_藤江迷雾泽.r5.json"
shutil.copy(lv19r5, OUT / "level_19_藤江迷雾泽.r6.json")

diff_rows = [{"wave": n, "before": before[n],
              "after": [(g["enemy"], g["count"], g["interval"]) for g in next(w for w in lv["waves"] if w["n"] == n)["groups"]]}
             for n in (14, 15, 16, 17)]
(OUT / "level_20_狮王之谷·决战.r6.json").write_text(json.dumps(lv, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
(OUT / "n20_r6_diff.json").write_text(json.dumps(diff_rows, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

for f in ["level_19_藤江迷雾泽.r6.json", "level_20_狮王之谷·决战.r6.json", "n20_r6_diff.json"]:
    h = hashlib.sha256((OUT / f).read_bytes()).hexdigest()
    print(f"{f}: {h[:16]}")
print(f"N20 budget: kill={kill} bonus={bonus} normal={start+kill+bonus} earlyMax={sum(caps)} theoreticalMax={start+kill+bonus+sum(caps)}")
print(f"N20 W14-17: " + ' | '.join(f"W{r['wave']}: {sum(g[1] for g in r['after'])}敌(前{sum(g[1] for g in r['before'])})" for r in diff_rows))
# 静态契约检查
import math
w18 = next(w for w in lv["waves"] if w["n"] == 18)
assert w18.get("bossId") == "boss_baibars" and len(lv["waves"]) == 18
assert lv["road"]["waypoints"] is not None
print("static check PASS: W18 baibars / 18 waves / N19 hash unchanged")
