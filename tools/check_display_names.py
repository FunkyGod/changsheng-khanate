#!/usr/bin/env python3
"""
tools/check_display_names.py — 显示名合规校验 + 20 节点验收对照清单生成
=======================================================================
校验项：
1. 覆盖性：config 全部实体 ID（塔/分支/特殊设施/英雄/敌人/Boss/地图/节点/势力）
   与全部英雄大招 key 在 data/i18n/display_names.zhCN.json 中都有显示名；
2. 敏感词：所有显示名 value 命中 docs/08 §2.1 敏感词黑名单即 [FAIL]；
3. 冲突：同一组内不同 ID 映射到相同显示名即 [FAIL]；
4. 一致性：config 20 节点（地图/波次/Boss/开局金）与 data/waves_20_nodes.json 逐字段对齐；
5. 生成 docs/17_验收对照清单.md 供测试对照。
退出码：全部通过 0，任一 FAIL 为 1。
"""

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CFG = json.loads((ROOT / "data" / "game_balance_config.json").read_text(encoding="utf-8"))
WAVES = json.loads((ROOT / "data" / "waves_20_nodes.json").read_text(encoding="utf-8"))
DN = json.loads((ROOT / "data" / "i18n" / "display_names.zhCN.json").read_text(encoding="utf-8"))

# docs/08 §2.1 敏感词黑名单（游戏内显示名不得出现）
BANNED = [
    "神风", "倭寇", "元寇", "十字军", "圣殿", "条顿", "哈里发", "阿拔斯", "马穆鲁克",
    "圣战", "屠城", "灭族", "京观", "俘虏", "奴役", "洗劫", "掠夺", "焚城",
    "撒马尔罕", "巴格达", "白藤江", "艾因贾鲁", "博多湾", "斡难河", "兴都库什",
    "安纳托利亚", "大马士革", "伏尔加", "基辅", "立陶宛", "波兰", "匈牙利", "叙利亚",
    "罗姆苏丹", "成吉思汗", "忽必烈", "旭烈兀", "速不台", "木华黎",
    "波斯", "八思巴", "萨满", "卍", "万字符", "焚书", "屠戮",
    # 注：哲别/拔都/拖雷/郭侃/者勒 等无争议人名按 docs/08 §2.3.5 既定方案保留，不列黑名单
    "兀良合台", "凯霍斯鲁", "扎兰丁", "巴哈杜尔", "贝拉四世",
    "北条时宗", "陈兴道", "拉登·维查亚", "拜巴尔斯", "蒙古", "元朝", "察合台汗国",
    "伊利汗国", "钦察", "西辽", "花剌子模", "德里", "爪哇", "越南", "日本",
    "罗斯", "十字", "圣骑士", "祭司长老",
]

ENT = DN["entities"]
ALL_KEYS = {}
for group, mapping in ENT.items():
    for k, v in mapping.items():
        ALL_KEYS[k] = (group, v)
for group in ("skills", "status", "terms", "ui", "env"):
    for k, v in DN[group].items():
        ALL_KEYS[k] = (group, v)

fails = []
warns = []


def flat_name(tid):
    return ALL_KEYS.get(tid, (None, None))[1]


# ---------- 1. 覆盖性
print("=" * 72)
print("1. 实体覆盖性检查")
print("=" * 72)
covered, missing = 0, []
for t in CFG["towers"]:
    if not flat_name(t["id"]):
        missing.append(t["id"])
    else:
        covered += 1
    for k in ("A", "B"):
        bid = t["branches"][k]["id"]
        if not flat_name(bid):
            missing.append(bid)
        else:
            covered += 1
for s in CFG.get("specialStructures", []):
    if not flat_name(s["id"]):
        missing.append(s["id"])
    else:
        covered += 1
for h in CFG["heroes"]:
    if not flat_name(h["id"]):
        missing.append(h["id"])
    else:
        covered += 1
    if not flat_name(f"skill.ult.{h['id']}"):
        missing.append(f"skill.ult.{h['id']}")
    else:
        covered += 1
for e in CFG["enemies"]:
    if not flat_name(e["id"]):
        missing.append(e["id"])
    else:
        covered += 1
for b in CFG["bosses"]:
    if not flat_name(b["id"]):
        missing.append(b["id"])
    else:
        covered += 1
for m in CFG["maps"]:
    if not flat_name(m["id"]):
        missing.append(m["id"])
    else:
        covered += 1
for n in CFG["nodes"]:
    if not flat_name(f"node_{n['id']:02d}"):
        missing.append(f"node_{n['id']:02d}")
    else:
        covered += 1
for f in CFG["factions"]:
    if not flat_name(f["id"]):
        missing.append(f["id"])
    else:
        covered += 1
# 科技 / 天赋 / 羁绊 / 定位 / 品质（docs/08 §2.3 演义化，key 约定见 $schema）
for t in CFG["metaProgression"]["silkTechTree"]:
    if not flat_name(f"tech.{t['id']}"):
        missing.append(f"tech.{t['id']}")
    else:
        covered += 1
for t in CFG["prestige"]["talents"]:
    if not flat_name(f"talent.{t['id']}"):
        missing.append(f"talent.{t['id']}")
    else:
        covered += 1
for s in CFG.get("synergies", []):
    if not flat_name(f"syn.{s['id']}"):
        missing.append(f"syn.{s['id']}")
    else:
        covered += 1
for r in {h["role"] for h in CFG["heroes"]}:
    if not flat_name(f"role.{r}"):
        missing.append(f"role.{r}")
    else:
        covered += 1
for ra in {h["rarity"] for h in CFG["heroes"]}:
    if not flat_name(f"rarity.{ra}"):
        missing.append(f"rarity.{ra}")
    else:
        covered += 1
if missing:
    fails.append(f"缺少显示名: {missing}")
    print(f"  [FAIL] 缺失 {len(missing)} 个: {missing[:6]}...")
else:
    print(f"  [PASS] 全部 {covered} 个实体/技能 ID 均有显示名")

# ---------- 2. 敏感词扫描
print()
print("=" * 72)
print("2. 敏感词黑名单扫描（docs/08 §2.1）")
print("=" * 72)
hits = []
for key, (group, val) in ALL_KEYS.items():
    for word in BANNED:
        if word in val:
            hits.append((key, val, word))
if hits:
    for key, val, word in hits[:10]:
        print(f"  [FAIL] {key} = 「{val}」命中「{word}」")
    fails.append(f"敏感词命中 {len(hits)} 处")
else:
    print(f"  [PASS] {len(ALL_KEYS)} 个显示名无一命中 {len(BANNED)} 个敏感词")

# ---------- 3. 组内重名冲突
print()
print("=" * 72)
print("3. 显示名冲突检查")
print("=" * 72)
dupes = []
for group, mapping in ENT.items():
    seen = {}
    for k, v in mapping.items():
        if v in seen:
            dupes.append((group, seen[v], k, v))
        seen[v] = k
if dupes:
    for group, k1, k2, v in dupes:
        print(f"  [FAIL] {group}: {k1} 与 {k2} 同名「{v}」")
    fails.append(f"重名冲突 {len(dupes)} 处")
else:
    print("  [PASS] 各组内无重名冲突")

# ---------- 4. 20 节点与 waves 一致性
print()
print("=" * 72)
print("4. 20 节点 config <-> waves_20_nodes 一致性")
print("=" * 72)
wn_map = {n["nodeId"]: n for n in WAVES["nodes"]}
node_rows = []
mismatch = []
for n in CFG["nodes"]:
    wn = wn_map.get(n["id"])
    if not wn:
        mismatch.append(f"N{n['id']:02d} 在 waves_20_nodes.json 中缺失")
        continue
    if len(wn["waves"]) != n["waves"]:
        mismatch.append(f"N{n['id']:02d} 波次 config={n['waves']} vs waves={len(wn['waves'])}")
    last_boss = wn["waves"][-1].get("bossId") if wn.get("waves") else None
    if (last_boss or None) != (n.get("boss") or None):
        mismatch.append(f"N{n['id']:02d} Boss config={n.get('boss')} vs waves={last_boss}")
    if wn["startGold"] != n["startGold"]:
        mismatch.append(f"N{n['id']:02d} 开局金 config={n['startGold']} vs waves={wn['startGold']}")
    mp = next((m for m in CFG["maps"] if m["id"] == n["map"]), None)
    node_rows.append({
        "id": n["id"], "name": flat_name(f"node_{n['id']:02d}"),
        "map": flat_name(n["map"]), "env": DN["env"].get(f"env.{mp['env']}", mp["env"]),
        "waves": n["waves"], "boss": flat_name(n["boss"]) if n.get("boss") else "—",
        "start": n["startGold"], "before": wn["goldBeforeFinalWave"], "total": wn["totalStageGold"],
        "unlock": n.get("firstClearUnlock", n.get("unlockNote", "—")),
    })
if mismatch:
    for m in mismatch:
        print(f"  [FAIL] {m}")
    fails.append(f"节点一致性 {len(mismatch)} 处不符")
else:
    print(f"  [PASS] 20 节点地图/波次/Boss/开局金与 waves_20_nodes 100% 对齐")

# ---------- 5. 输出 docs/17
print()
print("=" * 72)
print("5. 生成 docs/17_验收对照清单.md")
print("=" * 72)
lines = []
lines.append("# 《长生天之弓：汗国纪元》验收对照清单")
lines.append("")
lines.append("> **生成方式**：`python tools/check_display_names.py` 自动生成，数据实时取自")
lines.append("> `data/game_balance_config.json` / `data/waves_20_nodes.json` / `data/i18n/display_names.zhCN.json`。")
lines.append("> 游戏内显示名一律走 `DisplayName(id)` 管线（docs/08 §2.4），本表是测试对照基准。")
lines.append("")
lines.append("## 一、 20 节点验收总表")
lines.append("")
lines.append("| 节点 | 显示名 | 地图 | 环境 | 波次 | Boss | 开局金 | 战前金币 | 全关金币 |")
lines.append("| :---: | --- | --- | --- | :---: | --- | :---: | :---: | :---: |")
for r in node_rows:
    lines.append(f"| N{r['id']:02d} | {r['name']} | {r['map']} | {r['env']} | {r['waves']} | {r['boss']} | `{r['start']}` | `{r['before']}` | `{r['total']}` |")
lines.append("")
lines.append("## 二、 实体显示名覆盖统计")
lines.append("")
lines.append("| 类型 | 数量 |")
lines.append("| --- | :---: |")
for group, mapping in ENT.items():
    lines.append(f"| {group} | {len(mapping)} |")
lines.append(f"| skills | {len(DN['skills'])} |")
lines.append(f"| status | {len(DN['status'])} |")
lines.append(f"| terms | {len(DN['terms'])} |")
lines.append(f"| └ tech（丝绸科技） | {len([k for k in DN['terms'] if k.startswith('tech.')])} |")
lines.append(f"| └ talent（分封天赋） | {len([k for k in DN['terms'] if k.startswith('talent.')])} |")
lines.append(f"| └ syn（阵营羁绊） | {len([k for k in DN['terms'] if k.startswith('syn.')])} |")
lines.append(f"| └ role（英雄定位） | {len([k for k in DN['terms'] if k.startswith('role.')])} |")
lines.append(f"| └ rarity（品质） | {len([k for k in DN['terms'] if k.startswith('rarity.')])} |")
lines.append(f"| ui | {len(DN['ui'])} |")
lines.append(f"| env | {len(DN['env'])} |")
lines.append(f"| **合计** | **{len(ALL_KEYS)}** |")
lines.append("")
lines.append("## 三、 测试用验收要点")
lines.append("")
lines.append("- [ ] 游戏内任意界面出现的实体名均能在 `display_names.zhCN.json` 按 ID 查到，无内部名泄漏；")
lines.append("- [ ] 断点续战恢复后，波次/金币/阵容与本表「战前金币」列逻辑一致；")
lines.append("- [ ] 每关结算三星评价与 docs/05 §1.1 一致（大帐生命 ==20 即零漏怪为 3 星 / 生命 ≥10 即漏怪 ≤10 为 2 星 / 生命 ≥1 为 1 星）；")
lines.append("- [ ] Boss 关 TTK 体感落在 18–44s（对照 docs/06 §6.3 实测表）；")
lines.append("- [ ] 概率公示页数值与 `metaProgression.recruitment` 完全一致（SSR 2.5% / SR 14.5% / R 43% / 碎片 40%）；")
lines.append("- [ ] 科技树 12 项、分封天赋 8 项、羁绊 7 条、英雄定位/品质一律经 `DisplayName('tech.<id>' / 'talent.<id>' / 'syn.<id>' / 'role.<内部定位>' / 'rarity.SSR|SR|R')` 渲染，无内部名泄漏。")
lines.append("")
(ROOT / "docs" / "17_验收对照清单.md").write_text("\n".join(lines), encoding="utf-8")
print(f"  [PASS] 已写入 docs/17_验收对照清单.md（20 节点 + {len(ALL_KEYS)} 键统计）")

# ---------- 汇总
print()
print("=" * 72)
if fails:
    for f_ in fails:
        print(f"  [FAIL] {f_}")
    print("\n[DONE] 校验未通过，请修复后重跑！")
    sys.exit(1)
print("  [DONE] 显示名合规校验全部通过！")
sys.exit(0)
