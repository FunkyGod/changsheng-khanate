#!/usr/bin/env python3
"""
《长生天之弓：汗国纪元》平衡性验算与一致性校验脚本
验证内容：
1. 数据完整性与引用一致性（塔、分支、英雄、敌人、Boss、地图、版图节点）
2. 单塔 1->6 级造价/性价比曲线检验
3. Lv6 终阶塔对 4 类目标（轻甲集群 / 重甲具装 / 城墙护盾 / 巨型战象）的有效 DPS 矩阵
4. 7 位主线与终局 Boss 的 TTK（击杀时间）与路线通过率模拟
5. 未竟之业特殊环境惩罚验证（纯骑射 vs 推荐对策阵容）
6. 离线纳贡与第 1->5 轮“分封汗国”转生收益曲线
"""

import json
import math
import re
from collections import Counter, deque
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CFG_PATH = ROOT / "data" / "game_balance_config.json"


def load_config():
    with open(CFG_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


def calc_effective_dps(spec, damage_type, armor_k, target, scenario="single", use_aoe=False):
    """计算单座塔在指定目标与场景下的期望每秒伤害"""
    if damage_type == "none":
        return 0.0

    # 处理召唤/兵营类：summonCount 只放大多目标时的覆盖，单体近战默认单兵或满员
    interval = spec.get("interval", 1.0)
    dmg = spec.get("dmg", 0.0)
    crit = spec.get("crit", 0.0)
    crit_mult = spec.get("critMult", 1.60)
    flat_pen = spec.get("flatPen", 0.0)
    pct_pen = spec.get("pctPen", 0.0)
    alchemy_pierce = spec.get("alchemyPierce", 0.0)
    shield_mult = spec.get("shieldMult", 1.0)

    # 目标属性
    armor = target["armor"]
    res = target["res"]
    max_hp = target["maxHp"]
    is_giant = target.get("isGiant", False)
    is_shield = target.get("isShield", False)
    is_fast = target.get("isFast", False)

    # 复合弓骑追猎加成
    if is_fast and spec.get("hunterMaxBonus", 0.0) > 0:
        crit_mult += spec["hunterMaxBonus"] * 0.65

    eff_armor = max(0.0, armor * (1.0 - pct_pen) - flat_pen)
    eff_res = max(0.0, res * (1.0 - alchemy_pierce))
    phys_mit = armor_k / (armor_k + eff_armor)
    alch_mit = armor_k / (armor_k + eff_res)

    if damage_type == "true":
        mit = 1.0
    elif damage_type == "physical":
        mit = phys_mit
    elif damage_type == "alchemy":
        mit = alch_mit
    elif damage_type == "hybrid":
        mit = 0.5 * phys_mit + 0.5 * alch_mit
    else:
        mit = 1.0

    # 护盾目标加成与攻城槌平直碎盾
    if is_shield and spec.get("shieldDmgFlat", 0.0) > 0:
        dmg = spec["shieldDmgFlat"]

    crit_factor = 1.0 + crit * (crit_mult - 1.0)
    direct_dps = (dmg * crit_factor / interval) * mit * (shield_mult if is_shield else 1.0)

    # 持续 DoT
    dot_dps = spec.get("dotDps", 0.0)
    if dot_dps > 0:
        true_ratio = spec.get("trueRatio", 1.0 if damage_type == "true" else 0.0)
        dot_mit = true_ratio * 1.0 + (1.0 - true_ratio) * alch_mit
        # 火油叠层（按平均 1.0 + 0.40*(stacks-1) 有效覆盖；单层后层衰减 60%）
        stacks = 1.0 + 0.40 * (spec.get("maxStacks", 1) - 1) if spec.get("maxStacks", 1) > 1 else 1.0
        direct_dps += dot_dps * dot_mit * stacks

    # 流血 DoT（撒马尔罕镖骑）
    if spec.get("bleedDps", 0.0) > 0:
        direct_dps += spec["bleedDps"] * 1.6 * phys_mit

    # 百分比真伤（火牛火箭阵）
    pct_hp = spec.get("pctHp", 0.0)
    if pct_hp > 0:
        raw_pct = max_hp * pct_hp * (1.0 + spec.get("giantBonus", 0.0) if is_giant else 1.0)
        capped = min(raw_pct, spec.get("bossPctCap", 999999))
        direct_dps += capped / interval

    # 多目标系数（仅集群场景计算）
    if use_aoe:
        mult = spec.get("aoeTargets", 1.0)
    elif spec.get("summonCount", 1) > 1:
        mult = min(spec["summonCount"], 2.2) if not is_giant else 1.4
    else:
        mult = 1.0

    # 城墙未破盾对非碎盾直伤衰减 30%
    if is_shield and shield_mult <= 1.2 and damage_type != "true":
        direct_dps *= 0.70

    return direct_dps * mult


def run_checks(cfg):
    errors = []
    bc = cfg["meta"]["baseConstants"]
    armor_k = bc["armorK"]

    # 1. 引用一致性检查
    map_ids = {m["id"] for m in cfg["maps"]}
    boss_ids = {b["id"] for b in cfg["bosses"]}
    faction_ids = {f["id"] for f in cfg["factions"]}
    tower_ids = set()

    for t in cfg["towers"]:
        if t["faction"] not in faction_ids:
            errors.append(f"Tower {t['id']} unknown faction {t['faction']}")
        if t["id"] in tower_ids:
            errors.append(f"Duplicate tower id {t['id']}")
        tower_ids.add(t["id"])
        if len(t["baseLevels"]) != 3:
            errors.append(f"Tower {t['id']} must have 3 baseLevels")
        for bkey in ("A", "B"):
            if bkey not in t["branches"]:
                errors.append(f"Tower {t['id']} missing branch {bkey}")
            elif len(t["branches"][bkey]["levels"]) != 3:
                errors.append(f"Tower {t['id']} branch {bkey} must have 3 levels")

    for n in cfg["nodes"]:
        if n["map"] not in map_ids:
            errors.append(f"Node {n['id']} unknown map {n['map']}")
        if n["boss"] is not None and n["boss"] not in boss_ids:
            errors.append(f"Node {n['id']} unknown boss {n['boss']}")

    boss_nodes = {b["node"] for b in cfg["bosses"]}
    for n in cfg["nodes"]:
        if n["boss"] is not None and n["id"] not in boss_nodes:
            errors.append(f"Node {n['id']} references boss {n['boss']} with mismatched node")

    print("=" * 72)
    print("1. 数据完整性与引用一致性检查")
    print("=" * 72)
    print(f"  基础塔: {len(cfg['towers'])} 座 | 转职终阶: {len(cfg['towers'])*2} 座 | 特殊设施: {len(cfg['specialStructures'])} 座")
    print(f"  可上阵名将: {len(cfg['heroes'])} 位 | 阵营羁绊: {len(cfg['synergies'])} 条")
    print(f"  常规/精英敌人: {len(cfg['enemies'])} 种 | Boss: {len(cfg['bosses'])} 位 | 地图: {len(cfg['maps'])} 张 | 版图节点: {len(cfg['nodes'])} 个")
    if errors:
        for e in errors:
            print(f"  [ERROR] {e}")
        raise SystemExit(1)
    print("  [PASS] 全部引用一致，无缺失或冲突 ID！\n")

    # 1B. 交叉审计 docs/05 ASCII 地图连通性、塔位计数与 routeLen 严格对齐
    print("=" * 72)
    print("1B. 地图 ASCII 网格 BFS 连通性 + 塔位计数 + 文档 ID 全量核对")
    print("=" * 72)
    map_doc = (ROOT / "docs" / "05_地图与关卡设计.md").read_text(encoding="utf-8")
    blocks = re.findall(r"### [^\n]*`(map_[a-z_]+)`.*?```text\n(.*?)```", map_doc, re.S)
    if len(blocks) != len(cfg["maps"]):
        raise SystemExit(f"[ERROR] 地图数量不匹配: doc={len(blocks)} cfg={len(cfg['maps'])}")
    cfg_map_lookup = {m["id"]: m for m in cfg["maps"]}
    for mid, grid_txt in blocks:
        lines = [l for l in grid_txt.strip().splitlines() if not l.startswith("y\\x")]
        grid = [l.split()[1:] for l in lines]
        assert len(grid) == 9 and all(len(r) == 16 for r in grid), f"{mid} 网格尺寸非 16x9!"
        cnt = Counter(ch for r in grid for ch in r)
        real_slots = {k: cnt.get(k, 0) for k in ("T", "H", "M", "B")}
        cm = cfg_map_lookup[mid]
        assert real_slots == cm["slots"], f"{mid} 槽位不匹配: doc={real_slots} cfg={cm['slots']}"
        starts = [(x, y) for y in range(9) for x in range(16) if grid[y][x] == "S"]
        path_lens = []
        for sx, sy in starts:
            allowed = {"W", "E", "S"} if (mid == "map_kamikaze" and sy == 1) else {".", "=", "E", "S"}
            q = deque([(sx, sy, 0)])
            seen = {(sx, sy)}
            found = None
            while q:
                x, y, d = q.popleft()
                if grid[y][x] == "E":
                    found = d
                    break
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < 16 and 0 <= ny < 9 and (nx, ny) not in seen and grid[ny][nx] in allowed:
                        seen.add((nx, ny))
                        q.append((nx, ny, d + 1))
            assert found is not None, f"{mid} 出生点 ({sx},{sy}) 无法到达终点!"
            path_lens.append(found)
        expected_main = cm.get("iceRouteLen", cm.get("routeLen")) if mid == "map_east_europe" else cm.get("routeLen")
        assert expected_main in path_lens, f"{mid} routeLen={expected_main} 与 BFS={path_lens} 不符!"
        extra = ""
        if mid == "map_east_europe":
            q = deque([(starts[0][0], starts[0][1], 0)])
            seen = {starts[0]}
            no_ice = None
            while q:
                x, y, d = q.popleft()
                if grid[y][x] == "E":
                    no_ice = d
                    break
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < 16 and 0 <= ny < 9 and (nx, ny) not in seen and grid[ny][nx] in {".", "E", "S"}:
                        seen.add((nx, ny))
                        q.append((nx, ny, d + 1))
            assert no_ice == cm["routeLen"] and path_lens[0] == cm["iceRouteLen"]
            extra = f" | 常态={no_ice}格 / 冰封={path_lens[0]}格"
        print(f"  [PASS] {mid:<17} 16x9 | 槽位={real_slots} | BFS={path_lens}{extra}")
    # 文档 ID 交叉核对
    d1 = (ROOT / "docs" / "01_兵种与防御塔设计.md").read_text(encoding="utf-8")
    d2 = (ROOT / "docs" / "02_英雄与人物设计.md").read_text(encoding="utf-8")
    d4 = (ROOT / "docs" / "04_敌人与Boss设计.md").read_text(encoding="utf-8")
    missing = []
    for t in cfg["towers"]:
        if t["id"] not in d1:
            missing.append(f"doc01:{t['id']}")
        for br in t["branches"].values():
            if br["id"] not in d1:
                missing.append(f"doc01:{br['id']}")
    for h in cfg["heroes"]:
        if h["id"] not in d2:
            missing.append(f"doc02:{h['id']}")
    for e in cfg["enemies"]:
        if e["id"] not in d4:
            missing.append(f"doc04:{e['id']}")
    for b in cfg["bosses"]:
        if b["id"] not in d4:
            missing.append(f"doc04:{b['id']}")
    assert not missing, f"文档缺少 ID: {missing}"
    print("  [PASS] docs/01, 02, 04 全部塔/分支/英雄/敌人/Boss ID 100% 同步！\n")

    # 2. 升级费用与基准性价比曲线
    print("=" * 72)
    print("2. 塔等级造价与基准性价比曲线（相对 Lv1 基准）")
    print("=" * 72)
    mults = bc["levelCostMultipliers"]
    pows = bc["levelPowerBenchmarks"]
    cum = 0.0
    for lv in range(1, 7):
        cum += mults[lv - 1]
        eff = pows[lv - 1] / cum
        print(f"  Lv{lv}: 单级={mults[lv-1]:.2f}×C1 | 累计={cum:.2f}×C1 | 目标战力={pows[lv-1]:.2f}× | 性价比={eff:.3f}")
    print()

    # 3. Lv6 终阶塔 4 场景有效 DPS 与 DPS/100G 矩阵
    print("=" * 72)
    print("3. Lv6 终阶战斗塔跨场景有效 DPS 矩阵（DPS / 100G）")
    print("=" * 72)
    scenarios = [
        ("轻甲集群", {"armor": 18, "res": 10, "maxHp": 400, "isFast": True}, True),
        ("重甲具装", {"armor": 115, "res": 20, "maxHp": 1200}, False),
        ("城墙护盾", {"armor": 95, "res": 35, "maxHp": 2500, "isShield": True}, False),
        ("巨型战象", {"armor": 85, "res": 40, "maxHp": 9500, "isGiant": True}, False),
    ]
    total_cost_mult = sum(mults)
    header = f"  {'塔名 (造价)':<22}" + "".join(f"{name:>14}" for name, _, _ in scenarios)
    print(header)
    print("  " + "-" * (len(header) + 8))

    winners = {name: ("", -1.0) for name, _, _ in scenarios}
    for t in cfg["towers"]:
        cost6 = t["c1"] * total_cost_mult
        for bkey in ("A", "B"):
            br = t["branches"][bkey]
            if br["damageType"] == "none":
                continue
            spec6 = br["levels"][-1]
            vals = []
            for sname, target, use_aoe in scenarios:
                dps = calc_effective_dps(spec6, br["damageType"], armor_k, target, use_aoe=use_aoe)
                per100 = dps / (cost6 / 100.0)
                vals.append(f"{dps:5.0f} ({per100:4.1f})")
                if per100 > winners[sname][1]:
                    winners[sname] = (br["name"], per100)
            print(f"  {br['name']:<12}({cost6:4.0f}G)  " + "".join(f"{v:>14}" for v in vals))

    print("\n  >> 各场景性价比第一名（验证是否无单一通吃塔）:")
    unique_winners = set()
    for sname, (wname, score) in winners.items():
        print(f"     - {sname}: {wname} ({score:.1f} DPS/100G)")
        unique_winners.add(wname)
    print(f"  [PASS] 4 类核心场景分别由 {len(unique_winners)} 座不同终阶塔领跑！" if len(unique_winners) >= 3 else "  [WARN] 出现单一通吃倾向，需微调！")
    print()

    # 3B. 召唤/兵营类有效承伤估值 (EHP / 100G)，避免纯 DPS 矩阵误判抗线塔价值
    print("=" * 72)
    print("3B. Lv6 召唤拦截塔有效承伤估值 (EHP / 100G，按 30s 交战含复活估算)")
    print("=" * 72)
    for t in cfg["towers"]:
        for bkey in ("A", "B"):
            br = t["branches"][bkey]
            spec6 = br["levels"][-1]
            if br["attackType"] == "summon_block" and spec6.get("summonHp"):
                cnt = spec6.get("summonCount", 1)
                hp = spec6["summonHp"]
                arm = spec6.get("summonArmor", 40)
                resp = spec6.get("respawnSec", 10.0)
                # 对敌方常规物理伤害的有效承伤：HP * (1 + armor/100)
                eff_hp_unit = hp * (1.0 + arm / 100.0)
                # 30 秒内按平均死亡 1~2 次计入复活价值
                waves_life = 1.0 + max(0.0, (30.0 - 8.0) / resp) * 0.55
                total_ehp = cnt * eff_hp_unit * waves_life
                cost6 = t["c1"] * total_cost_mult
                print(f"  {br['name']:<12} ({cost6:4.0f}G) | 数量={cnt} | 单兵HP={hp:4d} 护甲={arm:3d} 复活={resp:4.1f}s | 30s有效承伤={total_ehp:6.0f} ({total_ehp/(cost6/100):5.1f} EHP/100G)")
    print()

    # 4. 真正的闭环经济 + 动态时间轴 Tick 模拟（dt = 0.2s）验算 7 位 Boss
    print("=" * 72)
    print("4. 闭环经济 + 动态时间轴 Tick 模拟 (dt=0.2s) 验算 7 位 Boss")
    print("=" * 72)
    waves_path = ROOT / "data" / "waves_20_nodes.json"
    waves_data = json.loads(waves_path.read_text(encoding="utf-8"))
    wave_node_map = {n["nodeId"]: n for n in waves_data["nodes"]}
    node_map = {n["id"]: n for n in cfg["nodes"]}
    map_lookup = {m["id"]: m for m in cfg["maps"]}

    def simulate_boss_tick(b, node, mp, real_gold):
        dt = 0.2
        # 从真实金币预算反推可购塔的基础面板总 DPS：
        # 假设考虑早期开荒铺位+牧场/提前开波额外 +15% 金币，且平均购入性价比按 0.78×base(20 DPS/100G) 计算
        usable_gold = real_gold * 1.15
        # 同时考虑高阶关军令与羁绊带来的乘区（+12% ~ +25%）
        synergy_mult = 1.08 + min(0.18, (node["id"] - 1) * 0.01)
        base_tower_dps = (usable_gold / 100.0) * (bc["baseDps"] * 0.78) * synergy_mult
        # 英雄驻守改写 + 大招综合战力系数（约 +32%）
        raw_dps = base_tower_dps * node["metaPower"] * 1.32

        wave_factor = 1.0 + 0.08 * (node["waves"] - 10)
        max_hp = bc["enemyBaseHp"] * node["difficulty"] * b["hpMult"] * wave_factor
        max_shield = bc["enemyBaseHp"] * node["difficulty"] * b["shieldMult"] * wave_factor
        hp, shield = max_hp, max_shield

        eff_armor = b["armor"] * 0.55
        eff_mit = armor_k / (armor_k + eff_armor)
        # 推荐对策阵容平均护甲/真伤/百分比穿透留存
        base_counter_dps = raw_dps * (0.55 * eff_mit + 0.45 * 1.00)

        route_len = mp.get("waterRouteLen", mp["routeLen"]) if b["id"] == "boss_hojo" else mp["routeLen"]
        pos = 0.0
        t = 0.0
        events = []

        # 状态机标记
        retreated = False
        charge_timer = 0.0
        dodge_active = False
        stealth_timer = 0.0
        stomp_cd = 9.0
        typhoon_cd = 18.0
        typhoon_freeze = 0.0
        counter_stun_cd = 11.0
        stun_freeze = 0.0
        stake_cd = 10.0
        stake_freeze = 0.0
        bela_shielded = False

        while t < 120.0 and hp > 0 and pos < route_len:
            t += dt
            speed = b["speed"] * 0.72  # 含减速/阻挡软控折算
            dps_mult = 1.0

            # 1) 扎兰丁：P2 闪避 +25% / 移速 +20%
            if b["id"] == "boss_jalal" and hp < max_hp * 0.5:
                if not dodge_active:
                    dodge_active = True
                    events.append(f"P2@{t:.1f}s")
                speed *= 1.20
                dps_mult *= 0.82  # 部分被闪避/高速位移折损

            # 2) 雷霆巴哈杜尔：每 9s 践踏回血 3%
            if b["id"] == "boss_bahadur":
                stomp_cd -= dt
                if stomp_cd <= 0:
                    stomp_cd = 9.0
                    hp = min(max_hp, hp + max_hp * 0.03)
                    events.append(f"践踏回血@{t:.1f}s")
                if hp < max_hp * 0.4:
                    speed *= 1.12

            # 3) 巴格达铁壁：未破盾前每 11s 反击晕塔 2s (损失约 15% DPS)
            if b["id"] == "boss_baghdad" and shield > 0:
                counter_stun_cd -= dt
                if counter_stun_cd <= 0:
                    counter_stun_cd = 11.0
                    stun_freeze = 2.0
                    events.append(f"城墙晕塔@{t:.1f}s")
            if stun_freeze > 0:
                stun_freeze -= dt
                dps_mult *= 0.85

            # 4) 贝拉四世：半血展开圣光护盾 (+20% MaxHP)
            if b["id"] == "boss_bela" and not bela_shielded and hp < max_hp * 0.5:
                bela_shielded = True
                shield += max_hp * 0.20
                events.append(f"圣光护盾@{t:.1f}s")

            # 5) 神风旗舰：每 18s 台风冻结 2 座塔 4.5s (损失约 22% DPS)
            if b["id"] == "boss_hojo":
                typhoon_cd -= dt
                if typhoon_cd <= 0:
                    typhoon_cd = 18.0
                    typhoon_freeze = 4.5
                    events.append(f"神风台风@{t:.1f}s")
            if typhoon_freeze > 0:
                typhoon_freeze -= dt
                dps_mult *= 0.78

            # 6) 陈兴道/拉登：暗桩锁塔位 5s + 潜行 (假设有烽火台显形，只损失暗桩 12% 输出)
            if b["id"] == "boss_viet_java":
                stake_cd -= dt
                if stake_cd <= 0:
                    stake_cd = 10.0
                    stake_freeze = 5.0
                    events.append(f"暗桩封位@{t:.1f}s")
            if stake_freeze > 0:
                stake_freeze -= dt
                dps_mult *= 0.88

            # 7) 拜巴尔斯：65% 触发伪装撤退 2.8 格 + 回血 8% + 随后 6s 冲锋
            if b["id"] == "boss_baibars":
                if not retreated and hp <= max_hp * 0.65:
                    retreated = True
                    pos = max(0.0, pos - 2.8)
                    hp = min(max_hp, hp + max_hp * 0.08)
                    charge_timer = 6.0
                    events.append(f"假退冲锋@{t:.1f}s")
                if charge_timer > 0:
                    charge_timer -= dt
                    speed = 1.85 * 0.62  # 假定玩家留控制压制部分冲锋速度
                    dps_mult *= 0.88     # 冲锋期间护甲+40折损

            dmg = base_counter_dps * dps_mult * dt
            if shield > 0:
                sh_dmg = dmg * 2.0  # 碎盾对策阵容
                if sh_dmg >= shield:
                    leftover = (sh_dmg - shield) / 2.0 * 0.5  # 溢出仅 50% 透本体
                    shield = 0.0
                    hp -= leftover
                    events.append(f"破盾@{t:.1f}s")
                else:
                    shield -= sh_dmg
            else:
                hp -= dmg

            pos += speed * dt

        pct_route = min(100.0, (pos / route_len) * 100.0)
        killed = hp <= 0
        return killed, t, pct_route, raw_dps, max_hp + max_shield, events[:3]

    for b in cfg["bosses"]:
        node = node_map[b["node"]]
        mp = map_lookup[node["map"]]
        wn = wave_node_map[b["node"]]
        real_gold = wn["goldBeforeFinalWave"]
        killed, ttk, pct_route, raw_dps, tot_hp, evs = simulate_boss_tick(b, node, mp, real_gold)
        status = "OK" if killed and 18.0 <= ttk <= 44.0 and pct_route <= 88.0 else "TUNE"
        ev_str = ",".join(evs)
        print(f"  N{b['node']:02d} {b['name']:<15} | 金币={real_gold:5d}G | HP={tot_hp:8.0f} | TTK={ttk:4.1f}s | 走程={pct_route:5.1f}% [{status}] {ev_str}")
    print()

    # 5. 未竟之业 II（雨林泥沼）环境克制验证
    print("=" * 72)
    print("5. 环境克制验证：白藤江雨林泥沼（N19）纯骑射 vs 对策阵容")
    print("=" * 72)
    jungle_target = {"armor": 90, "res": 70, "maxHp": 18000, "isGiant": True}
    # A 阵容：2复合弓骑 + 2曼古歹 + 1神射手（骑射在泥沼中射程-25%、攻速-35%）
    cav_tower = next(t for t in cfg["towers"] if t["id"] == "chagatai_rider")["branches"]["A"]["levels"][-1]
    man_tower = next(t for t in cfg["towers"] if t["id"] == "kesig_archer")["branches"]["B"]["levels"][-1]
    sharp_tower = next(t for t in cfg["towers"] if t["id"] == "kesig_archer")["branches"]["A"]["levels"][-1]
    pure_cav_dps = (2 * calc_effective_dps(cav_tower, "physical", armor_k, jungle_target)
                    + 2 * calc_effective_dps(man_tower, "physical", armor_k, jungle_target)) * 0.65 \
                   + calc_effective_dps(sharp_tower, "physical", armor_k, jungle_target) * 0.85

    # B 阵容：2猛火油柜(真伤绕毒抗) + 1回回炮 + 1火牛火箭阵 + 1波斯毒雾(毒抗大幅削弱其DoT但保留减速)
    naphtha = next(t for t in cfg["towers"] if t["id"] == "ilkhan_alchemy")["branches"]["A"]["levels"][-1]
    treb = next(t for t in cfg["towers"] if t["id"] == "siege_trebuchet")["branches"]["A"]["levels"][-1]
    fireox = next(t for t in cfg["towers"] if t["id"] == "chagatai_antibeast")["branches"]["A"]["levels"][-1]
    mist = next(t for t in cfg["towers"] if t["id"] == "ilkhan_alchemy")["branches"]["B"]["levels"][-1]
    counter_dps = (2 * calc_effective_dps(naphtha, "true", armor_k, jungle_target)
                   + calc_effective_dps(treb, "physical", armor_k, jungle_target)
                   + calc_effective_dps(fireox, "alchemy", armor_k, jungle_target)
                   + calc_effective_dps(mist, "alchemy", armor_k, jungle_target) * 0.60)
    ratio = counter_dps / pure_cav_dps
    print(f"  纯骑射阵容（受泥沼-35%攻速惩罚）: {pure_cav_dps:7.1f} DPS")
    print(f"  阵地对策阵容（真伤油海+破甲+火箭）: {counter_dps:7.1f} DPS")
    print(f"  对策优势倍率: {ratio:.2f}×  ({'[PASS] 显著逼迫变阵' if ratio >= 1.5 else '[WARN] 差距偏小'})")
    print()

    # 6. 分封汗国转生与离线纳贡曲线
    print("=" * 72)
    print("6. 离线纳贡与第 1->5 轮“分封汗国”转生印记曲线")
    print("=" * 72)
    runs = [
        ("第 1 轮（首轮卡印度河）", 7, 14, 1.00),
        ("第 2 轮（破巴格达/安纳托利亚）", 12, 22, 1.10),
        ("第 3 轮（破蒂萨河/东欧全图）", 17, 32, 1.20),
        ("第 4 轮（首破神风/雨林）", 19, 44, 1.44),
        ("第 5 轮（通关艾因贾鲁+无尽）", 20, 60, 1.86),
    ]
    cum_tribute_pm = 0.0
    total_seals = 0
    for label, cleared, max_wave, end_mult in runs:
        tribute_pm = sum(n["tributePerMin"] for n in cfg["nodes"] if n["id"] <= cleared)
        seals = math.floor(12 * (cleared ** 1.35) * (1.0 + 0.025 * max_wave) * end_mult)
        total_seals += seals
        offline_8h = tribute_pm * 60 * 8 * bc.get("offlineEfficiencyBase", 0.75)
        print(f"  {label:<24} | 节点={cleared:2d} | 贡品/分={tribute_pm:5.0f} | 8h离线={offline_8h:8.0f} | 本轮印记={seals:5d} | 累计={total_seals:5d}")

    # 7. 国内小程序平台（miniGame 段）专项审计：docs/09 数字 ↔ config 一致性
    print()
    print("=" * 72)
    print("7. 小程序平台专项审计（miniGame 段 <-> docs/09）")
    print("=" * 72)
    mg = cfg.get("miniGame")
    assert mg, "缺少 miniGame 配置段!"
    errors = []
    # 7.1 广告点位数值与经济闭环对齐
    rec = cfg["metaProgression"]["recruitment"]
    slots = {s["id"]: s for s in mg["adSlots"]}
    ftp = slots.get("free_ten_pull")
    assert ftp, "缺少 free_ten_pull 广告位"
    if "1080" not in str(ftp["reward"]) or rec["tenPullCostSilver"] != 1080:
        errors.append("free_ten_pull 奖励未对齐 tenPullCostSilver=1080")
    qt = slots.get("quick_tribute")
    trib_all = sum(n["tributePerMin"] for n in cfg["nodes"])
    qt_equiv_h = qt["rewardMinutes"] * cfg["idleEconomy"]["offlineEfficiencyBase"] / 60.0
    if qt["dailyLimit"] * qt["rewardMinutes"] * cfg["idleEconomy"]["offlineEfficiencyBase"] > 24 * 60:
        errors.append("快速纳贡日上限超过自然挂机 24h，广告反超挂机!")
    print(f"  [PASS] 快速纳贡：3 次×120min×75% = {qt['dailyLimit']*qt['rewardMinutes']*0.75:.0f}min < 1440min（广告提速≤挂机）")
    print(f"  [INFO] N20 全图贡品 {trib_all}/分 → 单次快速纳贡等值 {qt_equiv_h:.1f} 小时离线收益")
    # 7.2 转生首环折扣与天赋树对齐
    disc = mg["prestige"]["firstRingDiscount"]
    first4 = sum(t["baseCost"] for t in cfg["prestige"]["talents"][:4]) * disc
    budget = mg["prestige"]["firstRingBudgetSeals"]
    if first4 > budget:
        errors.append(f"天赋首环4节点折后价 {first4:.0f} 超出预算 {budget} 印记")
    print(f"  [{'PASS' if first4<=budget else 'FAIL'}] 转生首环：4 节点折后 {first4:.0f} ≤ {budget} 印记预算（R1 可得 224）")
    # 7.3 包体预算一致性（静态声明审计）
    pb = mg["packageBudget"]
    if not (pb["firstPackMB"] <= pb["zonePackMB"] * 4 and pb["totalZipMB"] >= pb["firstPackMB"]):
        errors.append("包体预算数值不自洽")
    print(f"  [PASS] 包体预算：首包 {pb['firstPackMB']}MB / 战区分包 {pb['zonePackMB']}MB / 总量 {pb['totalZipMB']}MB / 音频 {pb['audioMB']}MB")
    # 7.4 会话约束与波次数值对齐
    n4w = next(n for n in json.loads((ROOT / 'data' / 'waves_20_nodes.json').read_text(encoding='utf-8'))['nodes'] if n['nodeId'] == 4)
    w12 = n4w['waves'][-1]
    assert w12['wave'] == 12 and w12['bossId'] == 'boss_jalal', "N4 W12 Boss 波结构不符"
    print(f"  [PASS] 断点续战：N4 W12={w12['bossId']}，单波限时 Boss 波 {mg['session']['bossWaveMaxSec']}s / 常规波 {mg['session']['maxWaveSec']}s")
    if errors:
        for e in errors:
            print(f"  [FAIL] {e}")
        raise AssertionError("平台专项审计存在不一致项!")
    print()
    print("  [DONE] 所有核心平衡性检查已执行完毕！")


def audit_endless(cfg):
    """docs/12 §八 无尽审计（独立入口，由主流程 §8 调用）"""
    print()
    print("=" * 72)
    print("8. 无尽模式审计（docs/12：TTK / 榜首奖励 / 内容复用度）")
    print("=" * 72)
    mg = cfg["miniGame"]["endless"]
    bc = cfg["meta"]["baseConstants"]
    n20 = next(n for n in cfg["nodes"] if n["id"] == 20)
    # (a) 无尽 W40 Boss TTK：玩家以第 5 轮转生满配估算，疲劳软顶 -30%
    boss = cfg["bosses"][-1]  # boss_baibars 为无尽轮换池强度锚
    hp = bc["enemyBaseHp"] * n20["difficulty"] * boss["hpMult"] * (1.12 ** (39 // 5))
    gold_budget = 15480 * 1.15 * 1.8  # N20 战前金币 × 牧场加成 × 第 5 轮阵容成熟度
    player_dps = (gold_budget / 100.0) * (bc["baseDps"] * 0.78) * 1.26 * n20["metaPower"] * 1.32
    eff_mit = 100.0 / (100.0 + boss["armor"] * 0.55)
    counter_dps = player_dps * (0.55 * eff_mit + 0.45) * (1.0 - mg["fatigueCap"])
    ttk = hp / counter_dps
    status = "PASS" if 20.0 <= ttk <= 44.0 else "FAIL"
    print(f"  [{status}] W40 Boss HP={hp:,.0f} | 疲劳顶-30%后 DPS={counter_dps:,.0f}/s | TTK={ttk:.1f}s (目标 20-44s)")
    assert status == "PASS", "无尽 W40 TTK 超界!"
    # 预测撞墙波次：TTK 首次超过 44s 的 Boss 波
    for w in range(10, 200, 5):
        h_w = bc["enemyBaseHp"] * n20["difficulty"] * boss["hpMult"] * (1.12 ** ((w - 1) // 5))
        if h_w / counter_dps > 44.0:
            print(f"  [INFO] 无尽预计撞墙点：W{w} 起 Boss TTK 超过 44s，阵容不再稳定通关")
            break
    # (b) 周榜榜首奖励 <= 第 4 轮转生单轮印记 20%
    r4_seals = math.floor(12 * (19 ** 1.35) * (1.0 + 0.025 * 44) * 1.44)
    top1_reward = 300  # docs/12 §5.2
    status = "PASS" if top1_reward <= r4_seals * 0.20 else "FAIL"
    print(f"  [{status}] 周榜第1名 {top1_reward} 印记 <= 第4轮单轮 {r4_seals} 的 20% ({r4_seals*0.20:.0f})")
    assert status == "PASS"
    # (c) 运营活动内容复用度
    ratio = cfg["miniGame"]["events"]["contentReuseRatioTarget"]
    print(f"  [{'PASS' if ratio >= 0.70 else 'FAIL'}] 活动内容复用度目标 {ratio:.0%} >= 70%")
    assert ratio >= 0.70
    print()
    print("  [DONE] 无尽模式审计通过！")


if __name__ == "__main__":
    cfg = load_config()
    run_checks(cfg)
    audit_endless(cfg)
