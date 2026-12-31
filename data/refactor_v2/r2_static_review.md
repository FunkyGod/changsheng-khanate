# R2 冻结包数据静态审查与跨关标定需求（策划评审 · v2 修订）

> **对象**：`dist/refactor-v2-candidate-r2/web`（JS SHA256 `3ab7cc8d…` / CSS `edb35d16…`，docs/22 R2 收件）。
> **范围**：纯静态审查——只读冻结包内 data/ 与 assets/v2.js，**未采样 game/v2/src、未跑引擎、未改任何数值**。Lead 已批首关数值不撤换；本审查不批准任何新数值。
> **v2 修订（2026-12-30）**：按 Lead 独立核正更新——①预算比 hpBase 数值与量纲论证更正；②迁移缺口按包内真实代码证据重写；③N04"三阶段"表述撤回；④新增 R2 已证实缺陷（触发调度/换算系数/阶段继承）机读修复需求。**supersedes v1 的"仅3单位1英雄/教学关反证/三Boss阶段"结论**。

---

## 1. N01 HP 分子 10684：独立重算不符（blocker，口径待开发公布）

- 冻结包数据按文档曲线（`HP_BASE=70 × hpMult × (1+0.09×(n-1))`）逐敌 round 重算 = **11213**，与 Lead 独立核算一致；不 round=11208；旧 0.075 曲线=10643。**10684 四口径无一命中**，缺口 529 无解释。
- **要求开发公布 hpBaseFor 精确口径**（取整方式/输入版本/是否含额外项）；20 关 hpBase 在此之前不可审计。
- `10684/1639=6.5186`：比值单位 HP/G，相邻关比例可抵消——表述到此为止，不争量纲。未批准理由：来源/时序与玩法解释不充分（见 §2）。

## 2. hpBaseFor 预算比策略：未批准（理由修正）

- Lead 核算 N02 预算比结果 **hpBase=53**（非 v1 误写的 40 下限）；不用量纲或"未实测教学难度"论证，如实记录。
- 未批准理由（可审计版）：开发未提供 ①10684 的可复现口径；②预算比与可玩性指标（漏怪率/星级分布/拦截窗口）的关联验证；③各关 hpBase 结果的逐关玩法解释（为何 N02=53、N07=？）。
- **20 关基线对照表（完整保留，供标定对照，非批准值）**：

| 关 | 波 | base70总HP | normalBudget | HP/G | Boss |
| --- | ---: | ---: | ---: | ---: | --- |
| N01 | 8 | 11213 | 1639 | 6.8 | — |
| N02 | 10 | 13565 | 1575 | 8.6 | — |
| N03 | 12 | 26595 | 2579 | 10.3 | — |
| N04 | 12 | 24688 | 2910 | 8.5 | jalal |
| N05 | 12 | 26595 | 2897 | 9.2 | — |
| N06 | 12 | 26595 | 3040 | 8.7 | — |
| N07 | 14 | 38345 | 4302 | 8.9 | bahadur |
| N08 | 12 | 32781 | 3801 | 8.6 | — |
| N09 | 12 | 32781 | 3970 | 8.3 | — |
| N10 | 14 | 45461 | 5711 | 8.0 | baghdad |
| N11 | 12 | 32781 | 4406 | 7.4 | — |
| N12 | 14 | 46948 | 5969 | 7.9 | — |
| N13 | 12 | 39579 | 5201 | 7.6 | — |
| N14 | 12 | 39579 | 5405 | 7.3 | — |
| N15 | 14 | 57627 | 7104 | 8.1 | — |
| N16 | 15 | 67916 | 8613 | 7.9 | bela |
| N17 | 15 | 69402 | 8905 | 7.8 | — |
| N18 | 15 | 78216 | 10782 | 7.3 | hojo |
| N19 | 15 | 108374 | 12765 | 8.5 | viet_java |
| N20 | 18 | 128083 | 17586 | 7.3 | baibars |


## 3. N04 第 12 波：两阶段 Boss + 波次护卫编成（撤回"三阶段"）

- 契约与 `runtime_mechanics.json`：boss_jalal 仅 **P1（dash+summon）/ P2（evasion_boost）两阶段**；W12 的 6 轻骑+4 刺客是**波次护卫编成，不构成 Boss 第三 phase**。
- v1"三阶段=护卫+P1+P2"表述**撤回**；开发的"三阶段"表述同步建议撤回，统一为"W12 = 护卫编成 + Boss 两阶段"。

## 4. 内容迁移核对（按包内真实代码证据更正）

| 层 | 证据（冻结包内） | 结论 |
| --- | --- | --- |
| 关卡数据 | levels.json 逐关含 unitsAvailable / heroesUnlocked / heroSlots | 20 关解锁数据完整 ✓ |
| 单位定义 | unitDefsFor 含 v2_fire / v2_bolt 派生分支；balance_ref.derivedUnits 含 naphtha / sharpshooter | **3 基线已验 + 2 派生分支存在待验**，其余 6 单位（rider/guard/beast/siege/court/vassal）逐项查代码证据，不按 pending 标签直接判无 |
| 英雄定义 | heroDefFor 读取 13 英雄；castUlt 有通用伤害/盾墙处理 | **13 通用定义存在**；专属机制（各英雄 ult 效果差异）/驻守光环/逐关解锁逻辑**待核** |
| 模型资产 | manifest_models / manifest_v2models | 11 单位族 + 13 英雄 GLB 全在包内 ✓ |

> 更正声明：v1"仅 3 单位 1 英雄可玩、其余无代码证据"的表述过强——**pending 是设计状态标签，不是无代码证据**；以本表为准。

## 5. R2 静态发现缺陷与机读修复（@1.2 已在行为层落地，不改冻结包）

已写入 `data/refactor_v2/runtime_mechanics.json` **@1.2**（实际 behavior 字段直接规范，非仅 taxonomy 说明）：

1. **触发调度**：jalal `dash`/`summon_light` 两周期技能在**实际行为层**统一 `trigger=periodic, periodSec=10, phaseGate.phase=1`（Lead 决定：同 10s tick，仅 P1 生效）；`on_phase1_period` 标记 deprecated。
2. **同 tick 优先级**：`tickPolicy.phaseTransitionFirst=true`——阶段转换先于周期触发结算，进入 P2 的 tick 不触发 P1 周期技能；phaseGate 不匹配时**停调**（定义保留，重匹配可恢复）。
3. **换算系数**：`boss_jalal.dash.distanceTiles=1.4` 按单一来源 ×4.5 应为 **6.3 逻辑单位**；R2 冻结代码**静态发现** ×**19.8** 与机读不符（未跑引擎，非实测）→ `conversion.knownViolation` 登记待修。
4. **阶段继承逐项 source**：jalal `P1_continues_into_P2=false` + `P1_cleared_on_phase2=true`（Lead 决定 2026-12-30，source=docs/04 §Boss表 L76）；bahadur/bela/hojo 标 **未定**（docs/04 未写明周期跨 P2，不代开发批准）；baghdad afterShieldBreak（source=docs/04）；baibars P1 止 65%/P2 一次性/P3=P2+3s×6s（source=docs/04 显式）。

## 6. 跨关标定需求（完整保留）

前置：开发交自包含冻结 Node 回放产物（包内 engine ESM 入口 + 每关输入 hash + 固定 seed 集，不 import 工作区）。入口由 Lead 明确后跑多策略 seed 标定；未获入口不跑实时源码。

标定指标（每关每策略）：
1. 参考构筑 ×2（均衡/环境对策）+ 错误构筑 ×1，≥3 seed，报 win/HP/逐波漏怪/建塔清单；
2. 逐笔经济对账（goldIn/goldOut reduce 对 budgetExact）；
3. 攻击链路分侧审计（ownerDef 归属，charge→release→impact 时序与同刻计数）；
4. 关键出口/最后防线真实拦截窗口（首杀位置 ≤ 路线 80% 处）；
5. Boss 关附加：阶段转换事件序列 vs runtime_mechanics@1.2 逐条比对。

---

*审查人：游戏策划 Worker；v2 修订 2026-12-30。静态审查结论，不构成数值批准。*
