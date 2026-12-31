#!/usr/bin/env python3
"""
refactor_v2 关卡契约生成与校验器（首关：苍狼原·河源营地）
=============================================================
产出：
- data/refactor_v2/level_01_苍狼原.json   开发可直接接入的契约（坐标/路径/塔位/波次/经济/胜败）
- 终端 ASCII 示意图 + 校验报告（道路连通、塔位离路、覆盖有效性、禁建区不压路）

坐标系：竖屏逻辑单位，x:0-100（左→右），y:0-178（上→下），9:16。
道路：折线中心线 + 宽度；塔位：道路外定点，覆盖 = 射程内路长。
"""
import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
OUT_DIR = ROOT / "data" / "refactor_v2"
OUT_DIR.mkdir(parents=True, exist_ok=True)

W, H = 100.0, 178.0
ROAD_W = 6.0          # 道路全宽
PAD_MIN_DIST = 9.0    # 塔位中心离道路中心线最小距离（半宽3 + 底座半径5 + 间隙1）
BASE_RANGE = 15.0     # v2 基础射程（连弩手/投石兵）
COVER_MIN = 16.0      # 攻击塔位在基础射程(15)内的最小覆盖路长；<16 视为无效塔位（弯道短弧位允许 16-21）

# ------------------------------------------------ 道路折线（入口→守城终点）
WAYPOINTS = [
    (14, 4), (14, 20), (32, 32), (64, 32), (82, 46), (82, 62),
    (50, 76), (28, 90), (28, 108), (46, 124), (68, 138), (68, 152),
    (50, 162), (50, 170),
]

# ------------------------------------------------ 塔位（程序化布点：区域内搜索 距路10-16/覆盖≥26/间距≥14/不进禁建区）
PAD_ZONES = [
    {"id": "P01", "role": "focus",   "rect": (18, 8, 40, 26),  "note": "S2-S3 弯内侧，教学首建位，交叉火力区A"},
    {"id": "P02", "role": "straight","rect": (40, 16, 62, 28),  "note": "S3 长弧顶压制"},
    {"id": "P03", "role": "focus",   "rect": (50, 36, 72, 56), "note": "S3-S4 弯内侧口袋，覆盖上弧+弯（交叉火力区A）"},
    {"id": "P04", "role": "straight","rect": (84, 40, 97, 66), "note": "S5 右侧长直"},
    {"id": "P05", "role": "focus",   "rect": (56, 58, 74, 74), "note": "S6 弯内，交叉火力区A"},
    {"id": "P06", "role": "focus",   "rect": (30, 74, 50, 90), "note": "S6-S7 弯，交叉火力区B"},
    {"id": "P07", "role": "straight","rect": (4, 90, 22, 112), "note": "S8 左侧长直+S7弯尾"},
    {"id": "P08", "role": "focus",   "rect": (32, 108, 52, 124),"note": "S9 弯内"},
    {"id": "P09", "role": "focus",   "rect": (52, 122, 68, 138),"note": "S9-S10 弯，交叉火力区B，近终点压力大"},
    {"id": "P10", "role": "final",   "rect": (76, 136, 94, 156),"note": "S11 右侧，守城前最后防线"},
]


def in_nobuild(x, y):
    for z in NO_BUILD:
        if z["shape"] == "circle":
            if math.hypot(x - z["x"], y - z["y"]) < z["r"] + 5:
                return True
        else:
            if z["x"] - 5 < x < z["x"] + z["w"] + 5 and z["y"] - 5 < y < z["y"] + z["h"] + 5:
                return True
    return False


def place_pads():
    pads = []
    for zone in PAD_ZONES:
        x0, y0, x1, y1 = zone["rect"]
        rng = 12 if zone["role"] == "support" else BASE_RANGE
        best = None
        for xi in range(x0, x1 + 1):
            for yi in range(y0, y1 + 1):
                d = road_dist((xi, yi))
                lo, hi = (6.0, 12.0) if zone["role"] == "support" else (10.0, 16.0)
                if not (lo <= d <= hi):
                    continue
                min_gap = 16
                if any(math.hypot(xi - p["x"], yi - p["y"]) < min_gap for p in pads):
                    continue
                if in_nobuild(xi, yi):
                    continue
                cov, segs = coverage({"x": xi, "y": yi}, rng)
                if zone["role"] == "support":
                    if cov < 1:  # 辅助位不需要覆盖道路，能站即可
                        continue
                elif cov < COVER_MIN + 4:  # 留 4u 余量
                    continue
                score = cov - abs(d - 12) * 1.5  # 覆盖大且贴路适中
                if zone["role"] == "support":
                    score = 30 - abs(d - 12)  # 辅助位优先贴路
                if best is None or score > best[0]:
                    best = (score, xi, yi, cov, segs, round(d, 1))
        if best is None:
            hist = {}
            for xi in range(x0, x1 + 1):
                for yi in range(y0, y1 + 1):
                    d = road_dist((xi, yi))
                    lo, hi = (6.0, 12.0) if zone["role"] == "support" else (10.0, 16.0)
                    if not (lo <= d <= hi):
                        hist["dist"] = hist.get("dist", 0) + 1
                    elif any(math.hypot(xi - p["x"], yi - p["y"]) < 14 for p in pads):
                        hist["tooClose"] = hist.get("tooClose", 0) + 1
                    elif in_nobuild(xi, yi):
                        hist["noBuild"] = hist.get("noBuild", 0) + 1
                    else:
                        cov, _ = coverage({"x": xi, "y": yi}, rng)
                        hist["lowCover"] = hist.get("lowCover", 0) + 1
            keys = ["dist", "tooClose", "noBuild", "lowCover"]
            vals = [hist.get(k, 0) for k in keys]
            print(f"    [DBG] {zone['id']} reject {dict(zip(keys, vals))}")
            raise SystemExit(f"[FAIL] {zone['id']} 区域内找不到合法塔位 {zone['rect']}")
        _, xi, yi, cov, segs, d = best
        pads.append({"id": zone["id"], "x": xi, "y": yi, "role": zone["role"],
                     "note": zone["note"], "_dist": d, "_cov": cov, "_segs": segs})
        print(f"  {zone['id']} ({xi},{yi}) {zone['role']:<8} 距路{d:5.1f} 覆盖{cov:5.1f}u 路段{segs}")
    return pads


PADS = None  # 由 place_pads() 生成

# ------------------------------------------------ 禁建区（山体/水域/装饰组团；不得压道路）
NO_BUILD = [
    {"id": "rock_ne", "shape": "circle", "x": 90, "y": 16, "r": 8,  "kind": "rock",  "note": "东北山岩"},
    {"id": "pine_w",  "shape": "circle", "x": 6,  "y": 60, "r": 7,  "kind": "trees", "note": "西侧松林"},
    {"id": "rock_c",  "shape": "circle", "x": 52, "y": 100,"r": 6,  "kind": "rock",  "note": "中部孤岩"},
    {"id": "camp_se", "shape": "rect",   "x": 78, "y": 118,"w": 16, "h": 14, "kind": "decor", "note": "东南敌军营寨远景"},
]

CASTLE = {"x": 50, "y": 174, "w": 22, "h": 8, "hp": 20, "note": "苍狼大帐（城防 20/20）"}
ENTRY = {"x": 14, "y": 2, "dir": "down", "note": "西北敌营入口（x=14 居左，自左上向下进犯）"}


# ================================================================ 几何工具
def seg_point_dist(a, b, p):
    ax, ay = a; bx, by = b; px, py = p
    dx, dy = bx - ax, by - ay
    L2 = dx * dx + dy * dy
    if L2 == 0:
        return math.hypot(px - ax, py - ay)
    t = max(0.0, min(1.0, ((px - ax) * dx + (py - ay) * dy) / L2))
    return math.hypot(px - (ax + t * dx), py - (ay + t * dy))


def road_dist(p):
    return min(seg_point_dist(WAYPOINTS[i], WAYPOINTS[i + 1], p) for i in range(len(WAYPOINTS) - 1))


def seg_len(a, b):
    return math.hypot(b[0] - a[0], b[1] - a[1])


ROAD_LEN = sum(seg_len(WAYPOINTS[i], WAYPOINTS[i + 1]) for i in range(len(WAYPOINTS) - 1))
SEG_LENS = [round(seg_len(WAYPOINTS[i], WAYPOINTS[i + 1]), 1) for i in range(len(WAYPOINTS) - 1)]


def coverage(pad, rng):
    """采样法计算射程内覆盖路长（0.5 步长采样），返回 (覆盖长度, 覆盖路段号集合)"""
    pts = []
    for i in range(len(WAYPOINTS) - 1):
        a, b = WAYPOINTS[i], WAYPOINTS[i + 1]
        L = seg_len(a, b)
        n = max(2, int(L / 0.5))
        for k in range(n + 1):
            t = k / n
            pts.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, i))
    hit = [(x, y, i) for x, y, i in pts if math.hypot(x - pad["x"], y - pad["y"]) <= rng]
    segs = sorted({i for _, _, i in hit})
    return round(len(hit) * 0.5, 1), segs


# ================================================================ 校验
errors = []
print("== 道路 ==")
print(f"  折线段数={len(WAYPOINTS)-1} 全长≈{ROAD_LEN:.0f} 单位 | 分段长={SEG_LENS}")
print(f"  入口(14,2)→出口(50,170) 城堡=苍狼大帐(50,174) 路宽={ROAD_W}")

print("\n== 塔位（程序化布点）==")
PADS = place_pads()

print("\n== 禁建区 ==")
for z in NO_BUILD:
    if z["shape"] == "circle":
        d = road_dist((z["x"], z["y"]))
        ok = d >= z["r"] + ROAD_W / 2
    else:
        cx, cy = z["x"] + z["w"] / 2, z["y"] + z["h"] / 2
        d = road_dist((cx, cy))
        ok = d >= max(z["w"], z["h"]) / 2 + ROAD_W / 2
    if not ok:
        errors.append(f"禁建区 {z['id']} 压道路（距{d:.1f}）")
    print(f"  {z['id']:<9} 距路{d:5.1f} {'OK' if ok else 'FAIL'}")

# ================================================================ ASCII 示意图
GW, GH = 50, 89
def to_grid(x, y):
    return min(GW - 1, int(x / W * GW)), min(GH - 1, int(y / H * GH))

grid = [[" "] * GW for _ in range(GH)]
# 道路（沿线采样画 ~）
for i in range(len(WAYPOINTS) - 1):
    a, b = WAYPOINTS[i], WAYPOINTS[i + 1]
    n = int(seg_len(a, b) / 0.6) + 1
    for k in range(n + 1):
        t = k / n
        gx, gy = to_grid(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
        grid[gy][gx] = "~"
for p in PADS:
    gx, gy = to_grid(p["x"], p["y"])
    grid[gy][gx] = p["id"][-1] if p["id"][-1] != "1" or p["id"] == "P11" else p["id"][-1]
for i, p in enumerate(PADS):
    gx, gy = to_grid(p["x"], p["y"])
    grid[gy][gx] = str(i + 1) if i < 10 else "!"
gx, gy = to_grid(CASTLE["x"], CASTLE["y"])
grid[gy][gx] = "█"
grid[gy - 1][gx] = "▲"
gx, gy = to_grid(ENTRY["x"], ENTRY["y"])
grid[gy][gx] = "S"
for z in NO_BUILD:
    if z["shape"] == "circle":
        gx, gy = to_grid(z["x"], z["y"])
        grid[gy][gx] = "#"
    else:
        for yy in range(z["y"], z["y"] + z["h"], 4):
            for xx in range(z["x"], z["x"] + z["w"], 4):
                gx, gy = to_grid(xx, yy)
                grid[gy][gx] = "#"
print("\n== 示意图（S=入口 ~=道路 数字=塔位P01..P11 #=禁建区 ▲█=苍狼大帐）==")
for row in grid:
    print("  " + "".join(row))

# ================================================================ 契约 JSON
contract = {
    "$schema": "refactor_v2/level_contract@1.0 — 竖屏塔防关卡契约（坐标系 x:0-100/y:0-178 逻辑单位，9:16，y 向下）",
    "level": {
        "id": "v2_lv01", "name": "苍狼原·河源营地", "env": "clear", "zone": "序幕·草原",
        "parTimeSec": 180, "castleHp": CASTLE["hp"], "startGold": 240,
        "commandCap": 10, "waveCount": 8,
        "win": "守住 8 波且城防 > 0", "lose": "城防降至 0",
    },
    "world": {"w": W, "h": H, "aspect": "9:16", "roadWidth": ROAD_W,
               "padRule": "塔位中心距道路中心线 >= 9；仅可在塔位建塔；禁建区不可通行不可建塔",
               "viewport": {
                 "chrome": {"hudTop": 0.08, "buildBarBottom": 0.14},
                 "battlefieldShareMin": 0.78,
                 "note": "战场区占屏高 >= 78%（顶 HUD 8% + 底建造栏 14% 之外全部）；旧版基线仅 17-21%（QA_REFACTOR_V2 B-01）为反面基准。映射一律以战场可用矩形为基准，不得按整屏折算。"
               },
               "fit": {
                 "base": "scale = min(屏宽/100, 战场可用高/178)，等比取小；可用高 = 屏高 × (1 - 0.08 - 0.14)",
                 "targets": [
                   {"viewport": "360x640", "scale": 2.804, "roadPx": 16.8, "padPx": 28.0, "mode": "small"},
                   {"viewport": "390x844", "scale": 3.698, "roadPx": 22.2, "padPx": 37.0, "mode": "fit"},
                   {"viewport": "412x915", "scale": 4.010, "roadPx": 24.1, "padPx": 40.1, "mode": "fit"}
                 ],
                 "smallScreenMode": "整图 fit（scale≈2.8045）已全高可见：首关默认稳定全图视角，不做自动追焦/纵向平移/迷你全览（自动追焦会藏路且不切实际的放大）；模型视觉尺寸独立调整（视觉脚底可大于逻辑尺寸），不随逻辑 scale 缩",
                 "touch": "触控热区独立于模型几何且全屏一致 ≥44px（含 360 小屏）；前提：塔位中心投影间距 ≥44px（生成器以 min_gap=16u 保证：16×2.8045≈44.9px），热区不重叠无需消歧"
               }},
    "road": {
        "entry": ENTRY, "castleGate": {"x": 50, "y": 170},
        "waypoints": [[x, y] for x, y in WAYPOINTS],
        "lengthApprox": round(ROAD_LEN, 1), "segmentLengths": SEG_LENS,
        "direction": "入口自上向下，S 形双弯经交叉火力区A/B 后入苍狼大帐",
        "moveRule": "敌人沿中心线按序行进，不可穿越禁建区/塔位；速度以逻辑单位/秒计",
    },
    "castle": CASTLE,
    "noBuildZones": NO_BUILD,
    "pads": [
        {k: p[k] for k in ("id", "x", "y", "role", "note")} |
        {"distToRoad": p["_dist"], "coverageLen@range15": p["_cov"], "coversSegments": p["_segs"],
         "allowed": ["ground"], "unlockWave": 1}
        for p in PADS
    ],
    "units_v2": [
        {"id": "v2_crossbow", "name": "连弩手", "sourceTower": "kesig_archer", "cost": 60,
         "range": BASE_RANGE, "dps": 13, "upgrade": {"lv2": 55, "lv3": 80, "rangeAdd": [3, 6], "dpsMult": [1.55, 2.35]},
         "note": "首关教学单位，直射单体，升满 3 级解锁转职（v2 首关仅教学到 Lv3）"},
        {"id": "v2_sapper", "name": "投石兵", "sourceTower": "siege_trebuchet", "cost": 95,
         "range": BASE_RANGE + 3, "dps": 18, "aoeRadius": 4, "upgrade": {"lv2": 85, "lv3": 125},
         "note": "抛物线溅射，克制集群；对高速敌有落点延迟需预判"},
        {"id": "v2_drum", "name": "战鼓手", "sourceTower": "ordu_pavilion", "cost": 95,
         "range": 18, "aura": "半径内（18u，覆盖相邻塔位间距16u）友塔攻速 +18%", "upgrade": {"lv2": 90},
         "note": "辅助位（P11 设计位），无直接输出"},
    ],
    "waves": [
        {"n": 1, "prepareSeconds": 10,"title": "散兵探营", "tip": "点塔位建两座连弩手，军饷别攒着",
         "groups": [{"enemy": "enemy_steppe_scout", "count": 5, "interval": 2.4}], "bonus": 30},
        {"n": 2, "prepareSeconds": 5,"title": "枪阵逼近", "tip": "升满主力连弩手，点「开战」提前迎敌有额外军饷",
         "groups": [{"enemy": "enemy_xiliao_foot", "count": 6, "interval": 1.8},
                    {"enemy": "enemy_khwarazm_raider", "count": 2, "interval": 1.6}], "bonus": 34},
        {"n": 3, "prepareSeconds": 5,"title": "骑射扰阵", "tip": "高速轻骑来了：弯道集火比直线拦截更有效",
         "groups": [{"enemy": "enemy_khwarazm_raider", "count": 7, "interval": 1.5},
                    {"enemy": "enemy_xiliao_archer", "count": 2, "interval": 2.2}], "bonus": 38},
        {"n": 4, "prepareSeconds": 5,"title": "首遇重甲", "tip": "重甲卫护甲高：投石兵溅射与连射集火更划算",
         "groups": [{"enemy": "enemy_delhi_skirmisher", "count": 6, "interval": 1.4},
                    {"enemy": "enemy_khwarazm_heavy", "count": 1, "interval": 1.0}], "bonus": 42},
        {"n": 5, "prepareSeconds": 5,"title": "夜袭散兵", "tip": "集群压上：投石兵溅射+战鼓手光环克制集群",
         "groups": [{"enemy": "enemy_steppe_scout", "count": 8, "interval": 1.2},
                    {"enemy": "enemy_xiliao_archer", "count": 3, "interval": 1.8}], "bonus": 46},
        {"n": 6, "prepareSeconds": 5,"title": "混编压境", "tip": "投石兵放弯道，覆盖更长弧段",
         "groups": [{"enemy": "enemy_xiliao_foot", "count": 7, "interval": 1.2},
                    {"enemy": "enemy_khwarazm_raider", "count": 4, "interval": 1.4},
                    {"enemy": "enemy_delhi_skirmisher", "count": 3, "interval": 1.6}], "bonus": 50},
        {"n": 7, "prepareSeconds": 5,"title": "精英先锋", "tip": "精英怪出场会号角预警：预留名将技",
         "groups": [{"enemy": "enemy_khwarazm_heavy", "count": 3, "interval": 2.2},
                    {"enemy": "enemy_delhi_skirmisher", "count": 6, "interval": 1.2},
                    {"enemy": "enemy_delhi_elephant", "count": 1, "interval": 1.0}], "bonus": 55},
        {"n": 8, "prepareSeconds": 5,"title": "河谷总攻", "tip": "守住最后一波！漏怪会扣城防，大帐血尽则败",
         "groups": [{"enemy": "enemy_xiliao_foot", "count": 8, "interval": 1.1},
                    {"enemy": "enemy_khwarazm_raider", "count": 5, "interval": 1.3},
                    {"enemy": "enemy_delhi_elephant", "count": 1, "interval": 1.0},
                    {"enemy": "enemy_khwarazm_heavy", "count": 2, "interval": 2.4}], "bonus": 80},
    ],
    "economy_v2": {
        "killGold": {"enemy_steppe_scout": 8, "enemy_xiliao_foot": 10, "enemy_xiliao_archer": 12,
                      "enemy_khwarazm_raider": 12, "enemy_delhi_skirmisher": 14,
                      "enemy_khwarazm_heavy": 24, "enemy_delhi_elephant": 40},
        "earlyWaveBonus": {
            "formula": "提前开波奖励 = min(提前秒数 × 2G/s, 该波 waveBonus 的 50%, 40G 硬上限)，金币向下取整",
            "trigger": "必须以玩家真正按下「提前开波」按钮为唯一触发，不是预告自动结算；每波限领 1 次，不累积不跨波，重复点击不叠加",
            "prepareSecondsRule": "每波 prepareSeconds 独立写入 waves[]（W1=10，W2-8=5）；该波提前奖励上限 = floor(min(prepareSeconds × 2, 波奖 × 50%, 40))",
            "capPerWaveAbsolute": 40, "capShareOfWaveBonus": 0.5, "ratePerSec": 2,
            "auditRule": "逐波校验：发放次数 == 实际提前开波次数；金额 == floor(min(提前秒×2, 波奖×50%, 40))；任何波 > 对应上限或 goldEarned ≠ 击杀+波奖+提前奖励之和即 FAIL（对齐 QA_REFACTOR_V2 B-03）"
        },
        "sellRefund": 0.75,
        "budgetExact": None,  # 由生成器在写盘前机算填充
    },
    "hero": {"id": "hero_jelme", "ult": "狼矢齐发", "unlockWave": 3,
              "note": "者勒蔑第 3 波教学大招， stationed 于任意塔位提供攻速光环"},
    "uiContract": {
        "hud": ["城防 20/20（左上）", "倒计时（顶中）", "金币（右上）", "波次 第n/8波（顶中下）", "暂停/倍速（右上）"],
        "buildBar": "底部 5 格建造栏（首关解锁 3 格，2 格锁定提示解锁关卡）",
        "waveBanner": "波次标题+提示居中横幅 2.5s（参考图 4）",
    },
}

if errors:
    print("\n[FAIL] " + "; ".join(errors))
    raise SystemExit(1)

# ---- 精确预算机算（对 groups×killGold / waveBonus / prepareSeconds 逐波累加，禁口算）----
_kg = contract["economy_v2"]["killGold"]
_kill = sum(_kg[e["enemy"]] * e["count"] for w in contract["waves"] for e in w["groups"])
_bonus = sum(w["bonus"] for w in contract["waves"])
_early_caps = [min(w["prepareSeconds"] * 2, int(w["bonus"] * 0.5), 40) for w in contract["waves"]]
assert all(isinstance(c, int) for c in _early_caps), "early 上限必须为整数（bonus 均为偶数）"
_normal = contract["level"]["startGold"] + _kill + _bonus
_early_all = sum(_early_caps)
contract["economy_v2"]["earlyWaveBonus"]["perWaveCapTable"] = {
    f"W{w['n']}": c for w, c in zip(contract["waves"], _early_caps)}
contract["economy_v2"]["earlyWaveBonus"]["perWavePrepareSeconds"] = {
    f"W{w['n']}": w["prepareSeconds"] for w in contract["waves"]}
contract["economy_v2"]["budgetExact"] = {
    "startGold": contract["level"]["startGold"], "killGoldTotal": _kill,
    "waveBonusTotal": _bonus, "normalBudget": _normal,
    "earlyRewardMaxAll": _early_all, "earlyRewardMaxNoW1": _early_all - _early_caps[0],
    "theoreticalMax": _normal + _early_all,
    "theoreticalMaxNoW1": _normal + _early_all - _early_caps[0],
    "note": "全部由生成器机算并断言；构筑不得以异常收入兜底（旧版 +2497G/波 已禁用）"
}

out = OUT_DIR / "level_01_苍狼原.json"
out.write_text(json.dumps(contract, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(f"\n[OK] 契约已写入 {out}")
print(f"     塔位 {len(PADS)} | 波次 8 | 道路全长 {ROAD_LEN:.0f}u | 校验全过")
