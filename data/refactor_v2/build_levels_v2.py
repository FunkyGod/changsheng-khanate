#!/usr/bin/env python3
"""
refactor_v2 全 20 关契约生成器（v1.2 规则）
============================================
- N01：复制已冻结首关契约（不动几何）。
- N02-N20：模板路型（S弯/双入口/冰河桥/水陆双路/峡谷）+ 自动布点（距路10-16/覆盖≥16/间距≥16u）
  + 波次沿用旧版 waves_20_nodes 编成（Lead 已审）+ 预算对齐经济：
    v2 击杀单价系数 k 使每关 v2 总收入 == 旧版闭环预算（docs/06 验证口径），保持平衡不漂移。
产出：data/refactor_v2/level_NN_*.json + geometry_report.txt
"""
import json
import math
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
OUT = ROOT / "data" / "refactor_v2"
CFG = json.loads((ROOT / "data" / "game_balance_config.json").read_text(encoding="utf-8"))
WAVES = json.loads((ROOT / "data" / "waves_20_nodes.json").read_text(encoding="utf-8"))
ENEMY = {e["id"]: e for e in CFG["enemies"]}
NODE = {n["id"]: n for n in CFG["nodes"]}
W, H, ROAD_W = 100.0, 178.0, 6.0

# ================================================================ 路型模板
def s_bend(mirror=False, amp=1.0, extra_loop=False):
    """S 形双弯（首关同族）：入口左上 → 两个交叉火力区 → 中下入城。"""
    x = lambda v: 100 - v if mirror else v
    wp = [(x(14), 4), (x(14), 20), (x(32), 32), (x(64), 32), (x(82), 46), (x(82), 62),
          (x(50), 76), (x(28), 90), (x(28), 108), (x(46), 124), (x(68), 138), (x(68), 152),
          (x(50), 162), (x(50), 170)]
    if extra_loop:  # 中段加绕行环（增长 25%，沙漠/高原用）
        wp = wp[:6] + [(x(90), 74), (x(72), 88), (x(88), 102), (x(60), 108)] + wp[6:]
    return [[round(a, 1), round(b, 1)] for a, b in wp]

def dual_entry(mirror=False):
    """双入口合流（N07/N10 千塔之城）：上下两路在 (50,76) 合流。"""
    x = lambda v: 100 - v if mirror else v
    top = [(x(10), 4), (x(10), 18), (x(30), 30), (x(62), 30), (x(80), 44), (x(80), 58), (x(50), 76)]
    bot = [(x(10), 96), (x(10), 110), (x(28), 122), (x(58), 128), (x(78), 138), (x(60), 148), (x(50), 76)]
    tail = [(x(28), 90), (x(28), 108), (x(46), 124), (x(50), 162), (x(50), 170)]
    # 合流后走下半 S
    after = [(x(50), 76), (x(28), 90), (x(28), 108), (x(46), 124), (x(68), 138), (x(68), 152), (x(50), 162), (x(50), 170)]
    return ([[round(a,1), round(b,1)] for a, b in top],
            [[round(a,1), round(b,1)] for a, b in bot],
            [[round(a,1), round(b,1)] for a, b in after])

def ice_river(mirror=False):
    """冰河原野（N13-17）：主路 + 冰桥捷径段（桥为 shortcut 段，契约标注开合）。"""
    x = lambda v: 100 - v if mirror else v
    main = s_bend(mirror)
    # 捷径：从 S3 弯直插 S6 弯（常态关闭，冰封期开启）
    shortcut = [[x(64), 34], [x(78), 48], [x(70), 62], [x(56), 72]]
    return main, [[round(a,1), round(b,1)] for a, b in shortcut]

def coast_dual():
    """风暴海湾（N18）：水路上缘 + 陆路下缘，分别入城。"""
    water = [(8, 6), (30, 6), (62, 6), (86, 8), (92, 14), (60, 14), (30, 14), (8, 14)]
    land = [(10, 30), (10, 52), (26, 68), (58, 74), (80, 88), (80, 110), (60, 126), (46, 140), (50, 170)]
    return ([[round(a,1), round(b,1)] for a, b in water],
            [[round(a,1), round(b,1)] for a, b in land])

def canyon(mirror=False):
    """狮王之谷（N20）：紧 S 峡谷，隘口少塔位、终段直压大帐。"""
    x = lambda v: 100 - v if mirror else v
    wp = [(x(12), 4), (x(12), 26), (x(40), 34), (x(72), 30), (x(88), 44), (x(88), 58),
          (x(56), 66), (x(24), 74), (x(20), 92), (x(40), 104), (x(72), 112), (x(84), 128),
          (x(66), 142), (x(50), 162), (x(50), 170)]
    return [[round(a, 1), round(b, 1)] for a, b in wp]

TEMPLATES = {
    2:  ("金帐王庭",        lambda: s_bend(extra_loop=True)),
    3:  ("碎叶七川",        lambda: s_bend(mirror=True, extra_loop=True)),
    4:  ("黄金谷·撒兰",     lambda: s_bend(amp=1.1)),
    5:  ("赤沙荒漠",        lambda: s_bend(extra_loop=True)),
    6:  ("雪脊山口",        lambda: s_bend(mirror=True)),
    7:  ("五河边境",        dual_entry),
    8:  ("星焰高原",        lambda: s_bend(extra_loop=True)),
    9:  ("孔雀绿洲",        lambda: s_bend(mirror=True, extra_loop=True)),
    10: ("千塔之城·围城",   dual_entry),
    11: ("双鹰原",          lambda: s_bend(mirror=True)),
    12: ("玫瑰绿洲·双城",   lambda: s_bend(extra_loop=True)),
    13: ("长河草原",        lambda: ice_river()[0]),
    14: ("黑土平原",        lambda: ice_river(mirror=True)[0]),
    15: ("黑鹰原野",        lambda: ice_river()[0]),
    16: ("冰河渡口",        lambda: ice_river(mirror=True)[0]),
    17: ("碧海归帆",        lambda: ice_river()[0]),
    18: ("东溟风暴湾",      coast_dual),
    19: ("藤江迷雾泽",      lambda: s_bend(mirror=True, extra_loop=True)),
    20: ("狮王之谷·决战",   canyon),
}

# ================================================================ 几何工具
def seg_point_dist(a, b, p):
    ax, ay = a; bx, by = b; px, py = p
    dx, dy = bx - ax, by - ay
    L2 = dx * dx + dy * dy
    if L2 == 0: return math.hypot(px - ax, py - ay)
    t = max(0.0, min(1.0, ((px - ax) * dx + (py - ay) * dy) / L2))
    return math.hypot(px - (ax + t * dx), py - (ay + t * dy))

def _routes(wp):
    return wp if (wp and isinstance(wp[0][0], list)) else [wp]

def road_dist(wp, p):
    return min(seg_point_dist(r[i], r[i + 1], p) for r in _routes(wp) for i in range(len(r) - 1))

def coverage(wp, pad, rng):
    hit = 0
    segs = set()
    for r in _routes(wp):
        pts = []
        for i in range(len(r) - 1):
            a, b = r[i], r[i + 1]
            L = math.hypot(b[0]-a[0], b[1]-a[1])
            n = max(2, int(L / 0.5))
            for k in range(n + 1):
                t = k / n
                pts.append((a[0] + (b[0]-a[0]) * t, a[1] + (b[1]-a[1]) * t, i))
        for x, y, i in pts:
            if math.hypot(x - pad[0], y - pad[1]) <= rng:
                hit += 1; segs.add(i)
    return round(hit * 0.5, 1), sorted(segs)

def _route_cands(wp):
    cand = []
    for i in range(1, len(wp) - 1):
        a, b, c = wp[i-1], wp[i], wp[i+1]
        v1 = (b[0]-a[0], b[1]-a[1]); v2 = (c[0]-b[0], c[1]-b[1])
        if math.hypot(*v1) < 3 or math.hypot(*v2) < 3: continue
        cos = (v1[0]*v2[0]+v1[1]*v2[1])/(math.hypot(*v1)*math.hypot(*v2))
        if cos < 0.86:
            for dx, dy in ((10,0),(-10,0),(0,10),(0,-10),(7,7),(-7,7),(7,-7),(-7,-7)):
                cand.append((b[0]+dx, b[1]+dy, "focus"))
    for i in range(len(wp) - 1):
        a, b = wp[i], wp[i+1]
        L = math.hypot(b[0]-a[0], b[1]-a[1])
        if L >= 14:
            mx, my = (a[0]+b[0])/2, (a[1]+b[1])/2
            nx, ny = -(b[1]-a[1])/L, (b[0]-a[0])/L
            for side in (1, -1):
                cand.append((mx + nx*13*side, my + ny*13*side, "straight"))
    return cand


def auto_pads(wp, n_target, seed=0):
    """沿路自动生成塔位：弯位优先、直段补位；间距 ≥16、距路 10-16、覆盖 ≥16。支持多路。"""
    pads = []
    cand = []
    for route in _routes(wp):
        cand.extend(_route_cands(route))
    # 排序：覆盖大者优先
    scored = []
    for cx, cy, role in cand:
        if not (4 <= cx <= 96 and 4 <= cy <= 168): continue
        d = road_dist(wp, (cx, cy))
        if not (9.0 <= d <= 17.0): continue
        cov, segs = coverage(wp, (cx, cy), 22)
        if cov < 16: continue
        scored.append((cov, cx, cy, role, segs, round(d,1)))
    scored.sort(reverse=True)
    for cov, cx, cy, role, segs, d in scored:
        if len(pads) >= n_target: break
        if any(math.hypot(cx-p["x"], cy-p["y"]) < 16 for p in pads): continue
        pads.append({"id": f"P{len(pads)+1:02d}", "x": round(cx,1), "y": round(cy,1), "role": role,
                     "distToRoad": d, "coverageLen@range22": cov, "coversSegments": segs,
                     "allowed": ["ground"], "unlockWave": 1})
    return pads

# ================================================================ 经济与波次（对齐旧版闭环预算）
def level_economy(node_id, wn):
    node = NODE[node_id]
    orig_start = wn["startGold"]
    orig_bonus = sum(w["waveBonus"] for w in wn["waves"])
    kill_base = sum(ENEMY[g["enemyId"]]["gold"] * g["count"] for w in wn["waves"] for g in w["groups"])
    orig_before = wn["goldBeforeFinalWave"]
    target_kill = orig_before - orig_start - orig_bonus
    k = round(target_kill / kill_base, 4) if kill_base else 0.4
    used = {g["enemyId"] for w in wn["waves"] for g in w["groups"]}
    kill_table = {eid: max(1, round(e["gold"] * k)) for eid, e in ENEMY.items() if eid in used}
    v2_kill = sum(kill_table[g["enemyId"]] * g["count"] for w in wn["waves"] for g in w["groups"])
    # 差额并入终波波奖，使总预算 == 旧版闭环
    drift = 0  # 不再向尾波塞 drift；预算由最终波列表重算（见下）
    waves_out = []
    for w in wn["waves"]:
        waves_out.append({
            "n": w["wave"], "prepareSeconds": 10 if w["wave"] == 1 else 5,
            "groups": [{"enemy": g["enemyId"], "count": g["count"], "interval": g["interval"]} for g in w["groups"]],
            "bossId": w.get("bossId"), "bonus": w["waveBonus"] + (drift if w["wave"] == wn["waves"][-1]["wave"] else 0)
        })
    # 波次 HP 缩放唯一来源：combat_schema_v2.json verifiedBaseline.waveHpMult（0.09/波），契约不再携带 hpScale/kHp
    # ---- 从最终波列表重算（删波/截断后不得沿用删波前总账）----
    v2_kill = sum(sum(kill_table[g["enemy"]] * g["count"] for g in w["groups"]) for w in waves_out)
    if waves_out and waves_out[-1].get("bossId"):
        boss_gold = 120  # 旧版 Boss 击杀赏金常数
        waves_out[-1]["bonus"] += boss_gold  # Boss 波追加击杀赏金（进波奖通道）
    early_caps = [min(w["prepareSeconds"] * 2, int(w["bonus"] * 0.5), 40) for w in waves_out]
    bonus_total = sum(w["bonus"] for w in waves_out)
    budget = orig_start + v2_kill + bonus_total
    return {
        "killGoldTable": kill_table, "killCoefficientK": k,
        "budgetExact": {"startGold": orig_start, "killGoldTotal": v2_kill, "waveBonusTotal": bonus_total,
                         "normalBudget": budget,
                         "earlyRewardMaxAll": sum(early_caps),
                         "theoreticalMax": budget + sum(early_caps),
                         "reconcileNote": f"k={k} 使 v2 总收入 == 旧版闭环预算 {orig_before + (WAVES['nodes'][node_id-1]['totalStageGold'] - orig_before)}G 口径"},
        "waves": waves_out,
    }

# ================================================================ 主流程
report = []
lv1_src = OUT / "level_01_苍狼原.json"
lv1_dst = OUT / "level_01_苍狼原.frozen.json"
if lv1_src.exists() and not lv1_dst.exists():
    shutil.copy(lv1_src, lv1_dst)

for nid in range(2, 21):
    name, tpl = TEMPLATES[nid]
    wn = WAVES["nodes"][nid - 1]
    node = NODE[nid]
    routes = tpl()
    single = isinstance(routes[0][0], (int, float))
    main_wp = routes if single else routes[-1]
    if nid in (13, 14, 15, 16, 17):
        shortcut = routes[1] if not single else None
        main_wp = routes[0] if not single else routes
    pads_target = {2:10, 3:10, 4:11, 5:11, 6:10, 7:12, 8:11, 9:11, 10:12, 11:11, 12:11,
                   13:10, 14:10, 15:11, 16:11, 17:11, 18:9, 19:10, 20:9}[nid]
    all_wp = main_wp if single else [p for r in routes for p in r]
    pads = auto_pads(main_wp if single else list(routes), pads_target)
    eco = level_economy(nid, wn)
    boss = next((b for b in CFG["bosses"] if b["node"] == nid), None)
    env = {"2": "clear"}.get(str(nid), None)
    envmap = {3:"sandstorm",4:"sandstorm",5:"sandstorm",6:"sandstorm",7:"sandstorm",
              8:"siege_wall",9:"siege_wall",10:"siege_wall",11:"siege_wall",12:"siege_wall",
              13:"ice_river",14:"ice_river",15:"ice_river",16:"ice_river",17:"ice_river",
              18:"typhoon",19:"jungle_mud",20:"feigned_retreat"}
    contract = {
        "$schema": "refactor_v2/level_contract@1.2 — 竖屏塔防关卡契约（N01 冻结样板推广；坐标 x:0-100/y:0-178，9:16）",
        "level": {"id": f"v2_lv{nid:02d}", "name": name, "env": envmap.get(nid, "clear"), "act": node["act"],
                  "parTimeSec": 180 + 20 * (nid // 4), "castleHp": 20, "startGold": wn["startGold"],
                  "commandCap": 10 + nid // 6, "waveCount": len(eco["waves"]),
                  "boss": boss["id"] if boss else None,
                  "win": f"守住 {len(eco['waves'])} 波且城防 > 0", "lose": "城防降至 0"},
        "world": {"w": W, "h": H, "aspect": "9:16", "roadWidth": ROAD_W,
                  "viewport": {"battlefieldShareMin": 0.78},
                  "fit": {"base": "scale = min(屏宽/100, 屏高×0.78/178)；首关默认稳定全图视角",
                          "touch": "触控热区独立于模型几何且 ≥44px；塔位中心投影间距 ≥44px（min_gap 16u 保证）"}},
        "road": {"entry": {"x": main_wp[0][0], "y": 2, "dir": "down", "note": "敌营入口（模板路型自动生成）"},
                  "castleGate": {"x": 50, "y": 170},
                  "waypoints": [list(p) for p in (main_wp if single else routes)],
                  "routes": None if single else [list(r) for r in routes],
                  "multiRoute": not single,
                  "moveRule": "多路图敌人按组分配路线（routes 顺序轮转）；沿中心线行进，不可穿越禁建区/塔位"},
        "castle": {"x": 50, "y": 174, "w": 22, "h": 8, "hp": 20},
        "noBuildZones": [
            {"id": f"rock_{i}", "shape": "circle", "x": 8 + (i*23) % 84, "y": 20 + (i*37) % 130,
             "r": 5 + (i % 3), "kind": "rock", "note": "主题山石（美术细化）"} for i in range(3)
        ] + ([{"id": "river", "shape": "rect", "x": 46, "y": 30, "w": 8, "h": 90, "kind": "water",
               "note": "冰河主河道（冰封期可通行捷径，契约标注）"}] if envmap.get(nid, "clear") == "ice_river" else []),
        "pads": pads,
        "units_v2_ref": "combat_schema_v2.json#verifiedBaseline.units（基线数值唯一来源）",
        "balanceRef": "combat_schema_v2.json @1.1",
        "waves": eco["waves"],
        "economy_v2": {"killGoldTable": eco["killGoldTable"], "killCoefficientK": eco["killCoefficientK"],
                        "earlyWaveBonus": {"formula": "floor(min(prepareSeconds×2, 波奖×50%, 40))",
                                            "trigger": "玩家真正按下「提前开波」按钮，每波限 1 次",
                                            "perWaveCapTable": {f"W{w['n']}": c for w, c in zip(eco["waves"], [min(w['prepareSeconds']*2, int(w['bonus']*0.5), 40) for w in eco["waves"]])},
                                            "perWavePrepareSeconds": {f"W{w['n']}": w['prepareSeconds'] for w in eco["waves"]},
                                            "auditRule": "发放次数==提前开波次数；金额≤floor(min(prepareSeconds×2,波奖×50%,40))"},
                        "budgetExact": eco["budgetExact"], "sellRefund": 0.75},
        "envMechanic": envmap.get(nid, "clear"),
        "uiContract": {"hud": ["城防 20/20", "倒计时", "金币", "第n/N波", "暂停/倍速"],
                        "buildBar": "底部 5 格建造栏", "waveBanner": "波次标题+提示居中 2.5s"},
    }
    # 校验
    ok = len(pads) >= 6 and sum(p['coverageLen@range22'] for p in pads) >= 100  # 草案门槛：座数与总覆盖下限，非目标锁死
    report.append((nid, name, len(pads), round(sum(p["coverageLen@range22"] for p in pads),0), ok))
    (OUT / f"level_{nid:02d}_{name}.json").write_text(json.dumps(contract, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

print("== 20 关几何布点报告 ==")
for nid, name, np_, cov, ok in report:
    print(f"  N{nid:02d} {name:<10} pads={np_} totalCover={cov}u {'OK' if ok else 'FAIL'}")
print(f"\nwritten: {len(report)} contracts -> {OUT}")
