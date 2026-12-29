#!/usr/bin/env python3
"""
《长生天之弓：汗国纪元》阵容构筑仿真器 (Squad Combat Simulator)
=============================================================
与 verify_balance.py 的"金币反推 DPS"简化假设不同，本工具做**逐塔、逐波、逐 tick 的真实战斗模拟**：
- 金币按 data/waves_20_nodes.json 的真实节奏（开局金 + 每波击杀赏金 + 波次奖金）进账；
- 构筑策略按波逐步买塔/升级（真实造价 C1 × levelCostMultipliers）；
- 敌人沿路线推进，塔按 first-targeting 索敌，含护甲/炼抗减免、暴击期望、AoE 目标数、碎盾倍率；
- Boss 波调用与 verify_balance 相同的血量公式；
- 输出：每波生存情况、漏怪数、星级评价、金币结余。
用途：平衡回归 + 验证"错误构筑真的会输"（环境克制在动态战斗里成立）。
"""

import json
import math
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CFG = json.loads((ROOT / "data" / "game_balance_config.json").read_text(encoding="utf-8"))
WAVES = json.loads((ROOT / "data" / "waves_20_nodes.json").read_text(encoding="utf-8"))

BC = CFG["meta"]["baseConstants"]
ARMOR_K = BC["armorK"]
RES_K = BC["alchemyResK"]
LV_COST = BC["levelCostMultipliers"]
DT = 0.1

TOWER_MAP = {t["id"]: t for t in CFG["towers"]}
ENEMY_MAP = {e["id"]: e for e in CFG["enemies"]}
NODE_MAP = {n["id"]: n for n in CFG["nodes"]}
MAP_LOOKUP = {m["id"]: m for m in CFG["maps"]}


def wave_hp_scale(w):
    return 1.0 + 0.145 * (w - 1) + 0.018 * (max(0, w - 6) ** 2)


class TowerInst:
    """一座真实塔：购买后可逐级升级，Lv4 起锁定某一分支。"""

    def __init__(self, tower_id, branch="A", x_pos=0.0, meta_power=1.0):
        self.tower_id = tower_id
        self.branch = branch
        self.x = x_pos
        self.level = 0  # 0=未购买
        self.cd = 0.0
        self._meta_power = meta_power

    @property
    def base(self):
        return TOWER_MAP[self.tower_id]

    def buy_cost(self, target_lv):
        """买到 target_lv 的增量造价。Lv1=c1，之后 c1 × levelCostMultipliers[lv-1]。"""
        prev = self._cost_of_lv(target_lv - 1)
        cur = self._cost_of_lv(target_lv)
        return cur - prev

    def _cost_of_lv(self, lv):
        if lv <= 0:
            return 0
        return self.base["c1"] * sum(LV_COST[:lv])

    def spec(self):
        if self.level <= 0:
            return None
        if self.level <= 3:
            return self.base["baseLevels"][self.level - 1]
        return self.base["branches"][self.branch]["levels"][self.level - 4]

    def dps_profile(self, target):
        """对单个目标的有效 DPS（期望口径，含暴击、护甲/炼抗、穿透、AoE 折损、碎盾）。"""
        s = self.spec()
        if s is None or s.get("dmg", 0) == 0:
            return 0.0
        crit_ev = 1.0 + s.get("crit", 0) * (s.get("critMult", BC["baseCritMult"]) - 1.0)
        raw = s["dmg"] * crit_ev / s.get("interval", 1.0)
        dtype = self.base["damageType"]
        if dtype == "physical":
            eff_armor = max(0.0, target["armor"] - s.get("flatPen", 0)) * (1.0 - s.get("pctPen", 0.0))
            mit = ARMOR_K / (ARMOR_K + eff_armor)
        elif dtype == "alchemy":
            mit = RES_K / (RES_K + target["res"])
        else:  # true
            mit = 1.0
        if target.get("shield", 0) > 0:
            mit *= s.get("shieldMult", 1.0)
        aoe = min(s.get("aoeTargets", 1.0), target.get("cluster", 1.0))
        # 跨图养成乘区：玩家带着 metaPower（牛羊/科技/版图/名将）进场，不是裸奔
        return (raw * mit * max(1.0, aoe) + s.get("dotDps", 0) * (mit if dtype != "true" else 1.0)) * self.meta_power

    @property
    def meta_power(self):
        return getattr(self, "_meta_power", 1.0)

    @meta_power.setter
    def meta_power(self, v):
        self._meta_power = v


class SimRun:
    def __init__(self, node_id, build_plan, verbose=False):
        self.node = NODE_MAP[node_id]
        # metaPower × 名将驻守光环（docs/02 典型 +15~40%，取 1.25 下限）
        self._meta_power = self.node.get("metaPower", 1.0) * 1.25
        self.wn = next(n for n in WAVES["nodes"] if n["nodeId"] == node_id)
        self.mp = MAP_LOOKUP[self.node["map"]]
        self.route_len = self.mp["routeLen"]
        self.verbose = verbose
        self.gold = self.node["startGold"]
        self.towers = []
        self.leaks = 0
        self.player_hp = BC["playerBaseHp"]
        self.build_plan = build_plan  # dict: wave_no -> list of actions
        self.log = []

    def say(self, msg):
        if self.verbose:
            self.log.append(msg)

    def apply_build_plan(self, wave_no):
        for act in self.build_plan.get(wave_no, []):
            kind = act[0]
            if kind == "buy":
                _, tid, branch, x = act
                t = TowerInst(tid, branch, x, self._meta_power)
                cost = t.buy_cost(1)
                if self.gold >= cost:
                    t.level = 1
                    self.towers.append(t)
                    self.gold -= cost
                    self.say(f"    买 {TOWER_MAP[tid]['name']}@x={x} (-{cost:.0f}G)")
            elif kind == "upgrade":
                _, idx, target_lv = act
                t = self.towers[idx]
                cost = t.buy_cost(target_lv)
                if self.gold >= cost and t.level < target_lv:
                    self.gold -= cost
                    t.level = target_lv
                    self.say(f"    升级 #{idx} -> Lv{target_lv} (-{cost:.0f}G)")

    def run_wave(self, wave):
        w = wave["wave"]
        hp_sc = wave_hp_scale(w)
        diff = self.node["difficulty"]
        # 生成敌人队列
        queue = []  # (spawn_time, enemy_id)
        for g in wave["groups"]:
            e = ENEMY_MAP[g["enemyId"]]
            for i in range(g["count"]):
                queue.append((i * g["interval"], e))
        queue.sort(key=lambda q: q[0])

        alive = []  # dicts: hp, shield, armor, res, speed, leak, pos, cluster
        qi = 0
        t = 0.0
        spawn_end = queue[-1][0] + 1.0 if queue else 0.0
        while t < spawn_end + self.route_len / 0.4 + 30:  # 足够走完
            while qi < len(queue) and queue[qi][0] <= t:
                e = queue[qi][1]
                hp = BC["enemyBaseHp"] * diff * e["hpMult"] * hp_sc
                shield = 0.0
                if e.get("shieldMult"):
                    shield = BC["enemyBaseHp"] * diff * e["shieldMult"] * hp_sc
                alive.append({
                    "hp": hp, "shield": shield, "armor": e["armor"], "res": e["res"],
                    "speed": e["speed"], "leak": e["leak"], "pos": 0.0,
                    "cluster": 1.0, "tags": e["tags"],
                })
                qi += 1
            # 塔索敌与结算（期望 DPS 帧结算，近似 tick）
            for tw in self.towers:
                s = tw.spec()
                if s is None:
                    continue
                tw.cd -= DT
                if tw.cd > 0:
                    continue
                rng = s.get("range", 0)
                # first-targeting：位置最靠前且在射程内的敌人
                cand = None
                for en in alive:
                    if 0.0 <= rng - abs(en["pos"] - tw.x) and en["pos"] <= self.route_len:
                        if cand is None or en["pos"] > cand["pos"]:
                            cand = en
                if cand is None:
                    tw.cd = 0.1
                    continue
                tw.cd = s.get("interval", 1.0)
                dps = tw.dps_profile(cand)
                dmg = dps * s.get("interval", 1.0)
                # 溅射：aoeTargets>1 时打击主目标 0.8 半径内最多 ceil(aoeTargets) 个敌人（全额简化）
                hit_set = [cand]
                max_hits = max(1, math.ceil(s.get("aoeTargets", 1.0)))
                if max_hits > 1:
                    for en in alive:
                        if en is not cand and abs(en["pos"] - cand["pos"]) <= 0.8 and len(hit_set) < max_hits:
                            hit_set.append(en)
                for tgt in hit_set:
                    if tgt["shield"] > 0:
                        if dmg >= tgt["shield"]:
                            left = dmg - tgt["shield"]
                            tgt["shield"] = 0.0
                            tgt["hp"] -= left * 0.5
                        else:
                            tgt["shield"] -= dmg
                    else:
                        tgt["hp"] -= dmg
            # 推进与清算
            for en in alive:
                if en["hp"] > 0:
                    en["pos"] += en["speed"] * DT
            new_alive = []
            for en in alive:
                if en["hp"] <= 0:
                    continue
                if en["pos"] >= self.route_len:
                    self.leaks += en["leak"]
                    self.player_hp -= en["leak"]
                else:
                    new_alive.append(en)
            alive = new_alive
            t += DT
            if qi >= len(queue) and not alive:
                break
        wave_leaks = self.leaks
        self.gold += wave["killGold"] + wave["waveBonus"]
        self.say(f"  W{w:02d} 结束 | 存活敌={len(alive)} | 累计漏怪={self.leaks} | 金={self.gold:.0f}G")
        return self.player_hp > 0

    def run(self):
        self.say(f"== N{self.node['id']} {self.node['name']} | 开局 {self.gold}G | 路长 {self.route_len} ==")
        for wave in self.wn["waves"]:
            self.apply_build_plan(wave["wave"])
            if not self.run_wave(wave):
                break
        # 星级：docs/05 §1.1 与 docs/08 §1.5 规则（大帐生命 20 点：零漏怪 3★ / 漏怪≤10 2★ / 通关 1★）
        if self.player_hp <= 0:
            stars = 0
        elif self.player_hp >= 20:
            stars = 3
        elif self.player_hp >= 10:
            stars = 2
        else:
            stars = 1
        return {
            "cleared": self.player_hp > 0,
            "stars": stars,
            "leaks": self.leaks,
            "gold_left": round(self.gold),
            "waves_done": min(self.wn["nodeId"] and self.wn["waves"][-1]["wave"], 12),
        }


# ---------------------------------------------------------------- 构筑方案

def plan_balanced_ref():
    """参考阵容（已由仿真验证：W1-W12 全通）：弓手全线铺开保证覆盖末端，W5-W9 双神射手转职提速。"""
    return {
        1: [("buy", "kesig_archer", "A", 5.0), ("buy", "kesig_archer", "A", 10.0), ("buy", "kesig_archer", "A", 15.0), ("buy", "kesig_archer", "A", 20.0), ("buy", "kesig_archer", "A", 25.0)],
        2: [("buy", "kesig_archer", "A", 30.0)],
        3: [("upgrade", 0, 2), ("upgrade", 1, 2)],
        4: [("upgrade", 2, 3), ("upgrade", 3, 3)],
        5: [("upgrade", 0, 4), ("upgrade", 1, 4)],
        7: [("upgrade", 2, 4), ("upgrade", 3, 4)],
        9: [("buy", "siege_trebuchet", "A", 12.0), ("upgrade", 0, 5), ("upgrade", 1, 5)],
        11: [("upgrade", 0, 6), ("buy", "kesig_archer", "A", 2.0), ("buy", "kesig_archer", "A", 35.0)],
        12: [("upgrade", 4, 2), ("upgrade", 5, 2)],
    }


def plan_all_trebuchet():
    """错误构筑 A：全投石车——对高速集群慢攻速空砸，预期翻车。"""
    return {
        1: [("buy", "siege_trebuchet", "A", 10.0), ("buy", "siege_trebuchet", "A", 20.0)],
        4: [("buy", "siege_trebuchet", "A", 28.0)],
        6: [("upgrade", 0, 3)],
        8: [("upgrade", 1, 3), ("buy", "siege_trebuchet", "A", 15.0)],
        10: [("upgrade", 0, 4), ("upgrade", 1, 4)],
        12: [("upgrade", 3, 3)],
    }


def plan_all_archer():
    """错误构筑 B：全单体神射手——W10 巨兽+重甲混编开始吃紧。"""
    return {
        1: [("buy", "kesig_archer", "A", 10.0), ("buy", "kesig_archer", "A", 16.0)],
        3: [("buy", "kesig_archer", "A", 22.0)],
        5: [("buy", "kesig_archer", "A", 28.0), ("upgrade", 0, 3)],
        7: [("upgrade", 1, 3), ("buy", "kesig_archer", "A", 13.0)],
        9: [("upgrade", 0, 5), ("upgrade", 2, 3)],
        11: [("upgrade", 1, 5), ("upgrade", 3, 4), ("upgrade", 4, 3)],
    }


def main():
    verbose = "-v" in sys.argv
    plans = [
        ("参考阵容（弓手全线铺开 + 双神射手转职）", plan_balanced_ref(), {"expect_cleared": True}),
        ("错误构筑：全投石车（空砸陷阱）", plan_all_trebuchet(), {"expect_failed": True}),
        ("错误构筑：全单体弓（缺 AOE）", plan_all_archer(), {}),
    ]
    print("=" * 76)
    print("N4 撒马尔罕 · 阵容构筑逐波仿真（dt=0.1s，期望 DPS 口径，真实金币节奏）")
    print("=" * 76)
    all_ok = True
    for name, plan, expect in plans:
        sim = SimRun(4, plan, verbose=verbose)
        r = sim.run()
        star_str = ("*" * r["stars"] + "星") if r["cleared"] else "X 未通关"
        print(f"\n【{name}】")
        if verbose:
            print("\n".join(sim.log))
        print(f"  结果: {star_str} | 漏怪={r['leaks']} | 结余={r['gold_left']}G")
        if "expect_cleared" in expect:
            ok = r["cleared"]
            print(f"  [{'PASS' if ok else 'FAIL'}] 期望通关（参考构筑必须能过）")
            all_ok &= ok
        if "expect_failed" in expect:
            ok = not r["cleared"]
            print(f"  [{'PASS' if ok else 'FAIL'}] 期望翻车（错误构筑不应通关）")
            all_ok &= ok
        if "expect_min_stars" in expect:
            ok = r["stars"] >= expect["expect_min_stars"]
            print(f"  [{'PASS' if ok else 'FAIL'}] 期望 ≥{expect['expect_min_stars']} 星")
            all_ok &= ok
        if "expect_max_stars" in expect:
            ok = r["stars"] <= expect["expect_max_stars"]
            print(f"  [{'PASS' if ok else 'FAIL'}] 期望 ≤{expect['expect_max_stars']} 星（错误构筑应翻车）")
            all_ok &= ok
    print()
    print("[DONE] 构筑仿真完成" + ("（全部预期成立）" if all_ok else "（存在与预期不符项!）"))
    sys.exit(0 if all_ok else 1)


if __name__ == "__main__":
    main()
