# DEFECTS_V2 — 首关独立产品验收缺陷清单（构建 6c044303）

> **R1 候选回归（2026-12-30 00:20 CST）：见文末「R1 回归结论」章节。**
> 基线：tests/refactor_v2/runs/2026-12-29T11-14-27Z_6c044303/（assets/v2.js `6c044303…`，css `234aa77e…`，契约 `7e4138aa…`，快照后 hash 复核一致）。
> 环境：Chromium 桌面模拟（SwiftShader 软渲染、触摸注入）。真机/平台容器全部 UNVERIFIED。
> 方法：真实触控/真实按钮、240 普通起步、只读事件探针（包装 drainEvents，不改逻辑）、禁 gold()/advance()/finish()。
> 生成：2026-12-29 19:35 CST。证据目录：runs/…/capture/（viewport_audit.json、novice.json×2、nobuild.json、save_reload.json、probe_pause_fx、截图/视频）。

## P1

### V2-01 建造栏卡片名称/费用被视口下边界裁切（6/6 视口）
- **期望**：首关解锁 3 卡 + 锁定 2 卡全部完整显示名称与价格，可点。
- **实际**：所有视口（360×640、360×800、390×844、390×844 DPR3、412×915、430×932）5 张卡片 `clipped=true`，卡片底边越出 innerHeight，名称行（连弩手 ◉60 等）被裁。截图 battle_prep_360x640.png 可见底部卡片只露上半。
- **复现**：进战斗即现。证据：`viewport_audit.json → cards[]`。
- 对应 docs/22 观察项 1。

### V2-02 教学条遮挡塔位热区，且战斗/倒计时照常推进
- **期望**：关键教学要么暂停逻辑，要么不遮关键操作；玩家能看清战场。
- **实际**：360×640 下 coach-bar（y≈356、高 76.6、宽 340）覆盖中部塔位区（P05/P06 一带热区 y≈430-520 部分在条下方但被 banner+条叠层挤压）；顶部倒计时（00:09 预告）照走。首跑（未关闭教学）W1 起 20 敌全漏、倒计时无暂停迹象；源码 main.js:466 checkCoach 在 combat waveIdx0 time>8 继续弹 N01_upgrade，逻辑照跑。
- **复现**：新档进首关，教学与波次横幅同时存在。证据：battle_prep_360x640.png、novice.json 首跑事件时间线。
- 对应 docs/22 观察项 2。

### V2-03 敌射蓄力被跳过：enemyCharge 与 enemyShot 同一逻辑刻
- **期望**：蓄力（0.94s）→释放→飞行（0.69s）→命中 为真实攻击状态机；释放前死亡/控制取消行为明确。
- **实际**：12/12 次 enemyCharge 与 enemyShot 同 t（如 t=150.50、152.70…），towerDamaged 于 +0.69s。源码 engine.js:234-235 两事件在同一 if 块同时 pushEvent，无独立蓄力态。视觉"蓄力"仅是渲染提示，与逻辑无关。
- **复现**：W3+ 契丹弩手出场即见。证据：novice.json events。
- 对应 docs/22 观察项 3。

### V2-04 视觉时钟（dtReal）与逻辑时钟（dtReal×speed）不同源，倍速下未证同步（保留，Lead 确认口径）
- **期望**：动作/弹道/命中与逻辑同一模拟时钟。
- **实际**：main.js loop() 逻辑用 `dtReal*speed`，FX `frameVisuals(dtReal)`，暂停分支注释"仍渲染不推进"。运行时实测：3× 逻辑速率=3.00 正确；暂停逻辑 Δt=0 正确；暂停期 400ms 战场像素无变化（部分反证 FX 推进）。但**倍速下弹体视觉与逻辑同源未证实**（需逐帧弹道跟踪），按未过处理。
- 证据：probe_pause_fx.mjs 输出、main.js:272-282、pause_probe.png。
- 对应 docs/22 观察项 4。

### V2-05 波次断点续战未实现（战斗中途刷新 = 全新开局）
- **期望**：setCheckpoint/clearCheckpoint 已有，快照恢复接入后可续战；刷新后首页应显示进度，重进恢复 wave/hp/gold。
- **实际**：战斗中途（W1, t=2.0, 240G）刷新 → 首页记录"初来苍狼原，等你写下第一笔战功"→ 重进 W1/240G/20HP/t=0.6 全新开局；存档 checkpoint=`{waveIdx:0, snapshot:null}`。README §9 声明"在下一步接入"，验收记 FAIL/未实现。
- 证据：save_reload.json。
- 对应 docs/22 观察项 6（部分）。

### V2-06 塔位建造存在间歇性静默失败（无 toast/无事件/无扣款反馈）
- **期望**：任何建造尝试都有明确结果（成功建塔或失败提示）。
- **实际**：首跑 select card→tap P02 后：无 build 事件、gold 不变、无 toast、无塔；第二跑同流程成功（v2_31@56,62）。两次仅早奖励时机等微小差异。疑似触控命中竞争（pointerdown 先关面板/选中态）或热区偶发失准。需开发以 pointer 埋点定位。
- 证据：novice.json（首跑 actions 8-9、events 无 build）× 对照第二跑。
- 附注：同机制下塔面板在战斗中打开/升级/关闭在第二跑全部正常（#tp-up/#tp-close 真实点击）。

## P2（观察/待对齐）

### 观察项（Lead 分诊后调整，2026-12-29）

- **O-01（原 V2-07）升级价 55/80 = 首关批准配置，非缺陷**：55/80 与批准首关契约一致，升级价低于 60 造价不构成缺陷；降级为**待完整胜利路径实测的平衡观察**（胜利路径尚未人工实测，对账口径已备）。候选升级后按新配置复测。
- **O-02（原 V2-08）敌军肢体动画未接入（README §9 自承"整件倾斜"级）**：按 Lead 指示标**未过**（不是跳过）。动画三重证据（拉弦/压臂真实变化、ReleasePoint 出口、同型两敌独立、释放前取消、单一时钟、lowFx 保语义）待动态资产接入候选后逐帧验收。美术 8 GLB/24 clip 仅=资产通过。
- **O-03 塔耐久模型**：塔 hp=140+60/level、契丹弩 14dmg/5.2s、伤害公式 `dmg×100/(100+max(0,armor-4pen))×(1-res/150)` 与 combat schema @1.1 armorRes"只透传"文字不符（Lead 已交开发核对真实实现）。单塔实测扛 12 次未毁 → 塔被毁+旧面板升级路径（docs22-6）本轮 NOT_OBSERVED：源码 renderTowerPanel 有 `!t` 防护，upgrade 异常路径未触发、未验证。

### P3

- **P3-01（原 V2-10）favicon 404**：包内无 favicon，index.html 未声明，每次会话 1 条 console error。P3 级。

## 通过项（本构建、本轮证据）

| 项 | 结果 |
|---|---|
| 正常资金 240 起步；选卡/点空地取消/无卡点塔位/空地错放 全部正确且无扣款 | ✅ |
| 提前奖励：W1=13（1.4s 按下，≤15 上限）、W2–5=9/9/8/9（≤10）；每波恰一次（5 earlyStart=5 earlyBonus） | ✅ |
| 经济对账分毫不差：novice 240+48(early)+210(kill)+144(波奖)−255=387=结算余额；nobuild 240+31+64=335 | ✅（= lib/economy_reconcile 口径，无未解释注入，B-03 未复现） |
| 塔侧攻击时序：shot.flight .29–.36s >0，hit 晚于 shot，时序单调（旧 B-02 塔侧修复确认；敌射侧见 V2-03 未过） | ✅ |
| 倍速 3× 逻辑速率实测 3.00；暂停逻辑冻结；恢复后继续 | ✅ |
| 失败链路（2 次 defeat 均正确结算 stars0/漏怪 20）、leak 扣血、教学外流程无软锁 | ✅ |
| 三视口（含新增 360×800/430×932、DPR3）10 塔位全可见（离边 ≥32.8px）、speed/pause 44×44px、hero W3 解锁正常 | ✅ |
| 存档隔离：独立 key `cskz_refactor_v2`，未读写旧版 `cskz_save` | ✅ |

## 设备/平台矩阵（2026-12-29 19:55 更新）

| 目标 | 状态 | 说明 |
|---|---|---|
| Chromium 桌面模拟 6 视口（360×640/360×800/390×844 DPR2·3/412×915/430×932） | ✅ 已测 | SwiftShader 软渲染；触摸注入；非真机 |
| **WebKit 引擎**（Playwright WebKit 27.2 / webkit-2413，2026-12-29 装入正常工具缓存） | ✅ **已测（引擎级）** | 360×640/390×844：boot/WebGL("Apple GPU")/首页/选关/触控建塔/提前出兵全部正常，零 console error；**桌面 WebKit 引擎 ≠ iOS 真机 Safari ≠ WebView 容器**；V2-01 建造栏裁切在 WebKit 同样复现（5/5 卡片） |
| iOS Safari 真机 / iPhone 真机 | UNVERIFIED | WebKit 引擎通过不等于真机通过：真机安全区/手势/性能/动态栏仍缺 |
| Android Chrome / Samsung Internet / 三星真机 | UNVERIFIED | 模拟器插件 devices 为空，无可用真机/引擎；未以改 UA 冒充 |
| 小红书/抖音/TapTap WebView 容器 | UNVERIFIED | 候选包交付后测 |
| 刘海/圆角/手势区/动态浏览器栏、旋转恢复、锁屏恢复、WebGL 上下文恢复、音频手势激活 | UNVERIFIED（候选复测入口已备 probe_safe_area.mjs） | 需真机或引擎；模拟安全区测试与真机差别已记录 |
| 安全区矩形（美术 safe-targets.json 14 组，P06 偏 12.9px/最坏 15.18px） | 候选待测 | 非真机结果，本轮未作为通过依据 |
| 降级图集（5 张 784 帧/8 方向）产品接入 | 候选待测 | 两渲染档动作链路/脚点/八向/时钟/种子一致性，见上清单；27.6MiB 解码内存 UNVERIFIED |

## 记录备查（非缺陷）

- 策划 N20 修复（18 波+最终 Boss、预算从最终波列表重算，报告 peel9ycqiz…）经 Lead 独立复算匹配 → 草案缺陷可升"已修静态"；但 20 关契约（2–20）尚未落盘，静态重算待策划 v1.2 交付后执行（NOT_AVAILABLE）。
- 字段混源提醒已遵守：冻结包内首关仍为 `killGold`（hash 7e4138aa），后 19 关为 `killGoldTable`，本轮只按包内实际字段断言。

### 20 关静态重算（2026-12-29 19:50，工具 audit_20nodes.mjs → audit_20nodes.json）

策划 20 关契约已全部落盘 data/refactor_v2/level_02..20：
- **N20 修复确认**：18 波 + boss_baibars 于最终波；声明 killGoldTotal=11616 与波列重算一致（旧"声明 11616 vs 实际 5046"问题消除，theoreticalMax 17776=17586+190 对账一致）。
- **独立重算 0 不匹配**：20 关全部 normalBudget/killGoldTotal/earlyRewardMaxAll/theoreticalMax 与波列重算一致。
- **Boss 覆盖**：最终波有 Boss 的为 N4/7/10/16/18/19/20 共 7 关；其余 13 关最终波无 bossId —— 按 docs/22"保留最终 Boss 及关卡目标"要求，待策划确认是设计意图还是缺漏（记录待对齐，暂不定性缺陷）。
- **字段归一提醒**：level_01 killGold、02–20 killGoldTable、combat_schema_v2 为 killGold+killCoefficientK（k=0.983 对齐旧版闭环 18434G）；候选构建须显式归一化，测试按包内实际字段断言，不混源。
- 经济对账工具 lib/economy_reconcile.mjs 已对真实捕获事件流独立复算：novice 387/387、nobuild 335/335 分毫不差，early 各波 ≤cap，每波恰一次（工具经真实数据验证，仍不等于产品通过）。
- **产品接入状态（2026-12-29 19:55 更正口径）**：源契约 20 关已实际存在且预算经 Lead 独立重算匹配（problems=0）；**当前产品只接入首关（dist/refactor-v2 仅含 level_01）**，2–20 关产品未接入，待候选构建接入后回归。
- **7 Boss 节点为设计意图（Lead 确认 2026-12-29）**：旧版与 v2 均为 20 关中 7 个 Boss 节点（N04/07/10/16/18/19/20），其他关为普通/精英挑战，不需每关加 Boss。docs22"保留最终 Boss"指恢复被截掉的 N20 终局 Boss 并保持这 7 个既定 Boss。此前"13 关无 bossId 待策划确认"事项关闭，不再扩大设计范围。
- **fidelity-overrides.json 候选回归点（Lead 增量 2026-12-29，hash 17d7d403…，6件/4卡已过 Lead 静态核验）**：拔都、木华黎、轻骑 Lv1-3、马穆鲁克弓骑——原 13 骨保留至新 14 骨、骑射 aimLocal=-X/mountForward=+X、有 ReleasePoint；**无 embedded clips，不能覆盖已交动态 8 件**。后续解锁关卡回归点：坐骑/披风显示、14 骨克隆、正确等级、静止后射命中目标与移动马首向前、箭尖出口、释放/伤害视觉同步。首关未使用此批，不重跑冻结 6c 旧包验证，不强行让未解锁英雄登场。

### 降级图集候选验收清单（assets/refactor_v2/fallback，资源已验合格，产品未接）

Canvas/GLB 两渲染档均须验证：预备→出手→飞行→命中完整链路；脚点 px/py 与释放 dx/dy 驱动绘制不漂移；八向不镜反；弩手/枪兵 .52s、投石 lv1-3 .62s 释放帧；暂停/倍速一致；lowFx 仍保释放语义；同种子同操作两档逻辑结果/收入一致（视觉 Math.random 不干扰战斗随机）；解码约 27.6MiB 内存须真机/引擎实测。

---

# R1 回归结论（候选 6d228858，2026-12-30 00:20 CST）

> 快照：tests/refactor_v2/runs/2026-12-29T16-16-26Z_6d228858/（js `6d228858…`、css `680fc483…`，与 Lead 给定一致）。6 视口审计 + WebKit 27.2 引擎 + 真实触控胜利路径 + 无塔失败 + 断点/存档 + 时钟/暂停探针 + 旧档隔离 + 安全区模拟。旧 6c 基线保留未动。

## R1 通过项（实际证据）

| 项 | 结果 | 证据 |
|---|---|---|
| V2-03 敌射蓄力 | ✅ **修复** | 10/10 attackCharge→attackRelease gap=0.533s，0 同刻；attackCancel 路径存在（实测 1 次），目标死亡后命中 miss（8 次）；统一事件 schema attackCharge(ownerDef)/attackRelease(kind enemyBolt) |
| V2-04 时钟同源 | ✅ **修复** | 3× 实测 logic 2.90×realtime 且 `scene.simTime Δ === engine Δ` 精确相等；暂停 logic Δt=0 + 战场像素 400ms 无变化（双冻结）；恢复后正常推进；模拟异常守卫存在（console.error+冻结，未触发） |
| V2-10 favicon | ✅ 修复 | 全部会话 0 console error |
| 经济对账（胜利路径） | ✅ | **真实手动 1★ 胜利（hp2，wave8，四塔两两升级，全程真实触控/按钮）**：240+51(early)+802(kill)+375(波奖)−510(支出)=958=结算分毫不差；early 每波恰一次无重复 |
| 无塔失败 | ✅ | W3 败退，240+31+64=335 ✓ |
| 旧档隔离 | ✅ | 旧 `cskz_save` 哨兵值原样保留，v2 独立 key 并存 |
| WebKit 引擎 | ✅ | R1 在 Playwright WebKit 27.2 正常 boot/建塔/战斗，0 error（引擎级，非 iOS 真机） |
| 触控链（含 __lastTap 埋点） | ✅ | 连续建造/面板升级/关闭/提前按钮全部正常；此前\"静默失败\"均为测试脚本副作用（hero 按钮 tap 落空→deselectAll→丢选择），已澄清非产品缺陷 |
| V2-02 教学阻塞 | ⚠️ 机制通过 | 教学显示期间 dtSim=0（实测：恢复 pause 时被 N01_upgrade 阻塞、点\"知道了\"后立即恢复推进）——符合 docs22 选项A\"关键教学暂停逻辑\"；教学仍遮挡中部塔位视野直到关闭（设计取舍） |

## R1 未过项

| # | 项 | 严重 | 证据 |
|---|---|---|---|
| R1-01 | **V2-01 建造栏裁切未修**：6/6 视口（含 WebKit、含 430×932/360×800/DPR3）卡片溢出 innerHeight 约 40px，卡名/费用行在视口外；根因 `#battle-bottom` 分配 96px < `#build-bar` 内容实际高度（卡片 97px + info 行）。dev touch_test 结论与冻结快照不符（其证据采集早于最终构建） | **P1** | viewport_audit.json（R1）、r1_layout_probe.json、battle_prep_360x640.png；卡片 y 583→680 vs innerH 640 |
| R1-02 | **V2-05 断点续战只完成一半**：快照保存已工作（波次边界 checkpoint waveIdx:1+snapshot ✓），但刷新后 首页→选关→出击 进入是**全新开局**（W1/240/20/t0.6），恢复入口未接入正常 UI 流程 | **P1** | save_reload.json（R1） |
| R1-03 | **安全区适配未达 docs22 目标**：JS 层 `cssInset('safe-area-inset-*')` 实测恒为 0（`getComputedStyle` 无法读取非自定义属性的 env 值）→ layoutBattle 的 inset 补偿为死代码；真实适配仅靠 CSS env() padding（底栏内容被顶起但 `#battle-bottom` 盒高不变）；模拟 44/34 遮挡带：顶 #btn-speed/#btn-pause（y3-47）与刘海带冲突、底建造卡（y583-680）与 Home 带冲突。usedRect 来源 = JS 计算矩形（不含 inset），已记录 | **P1** | r1_layout_probe.json（insetProbe raw='' parsed=0；afterInlineSet=''）、safearea_sim.json、R1 css lines 12/151/154 |
| R1-04 | **#btn-hero 布局/易误触**：英雄大招按钮（stage 底右，z6）与\"苍狼大帐\"城防标签视觉重叠（wave6 截图），多次点击落空触发 deselectAll（实测 tap action=deselectAll×4，ult 实际成功 4 次但可靠性差） | P2 | novice_wave6.png、novice.json lastTap |
| R1-05 | RNG 恢复/续战一致性未验证：恢复入口未接入 → checkpoint 的种子 RNG 状态保存无法实测；种子回放（?seed=N）两局一致性未跑 | 未验证 | — |

## 平衡观察（O-01 更新）

- R1 胜利路径实测 **1★ hp2（边缘胜利）**，与 Lead 回放 2★ hp14 可行性参考方向一致（普通资金可胜、有真实失败）；升级价未改（符合批准契约）。

## 建模实景（用户：建模正确、无怪形状）

- wave6 实景截图（390×844）：塔/城堡/道路/植被比例自然，未见尖块/浮空/明显穿插；保留原画特色。英雄按钮与城防标签重叠见 R1-04。逐帧动画（拉弦/释放）验证：事件级链已过，帧级待 R2 动态资产回归（本轮视频已存 video_novice/）。

## 设备矩阵（R1 更新）

- WebKit 引擎 ✅（R1 复测通过，裁切跨引擎一致复现）；iOS 真机/三星/Samsung Internet/三平台 WebView 仍 UNVERIFIED；真实安全区 inset 值 UNVERIFIED（R1-03 死代码路径意味着真机 inset 也不会被 JS 消费）。

---

# R2 回归结论（候选 3ab7cc8d，2026-12-30 06:10 CST）

> 快照：tests/refactor_v2/runs/2026-12-29T21-13-33Z_3ab7cc8d/（js `3ab7cc8d…`、css `edb35d16…`，与 Lead 给定一致）。方法：真实 UI 入口 + 只读事件探针 + 全程普通资金；R1/6c 基线保留未动。

## R2 通过项（实际证据）

| 项 | 结果 | 证据 |
|---|---|---|
| N02–N20 加载/路型/出怪/失败条件 初审 | ✅ 19/19 | r2_level_tour.json：全部真实 UI 进入（[data-node] 20 按钮），路型/塔位渲染（pads 9–12、道路 3–15 段各异）、W1 出怪（spawn 5–13）、漏怪扣血（hp 20→15/16/18）、波次流转/波奖、环境事件（stormStart/stormEnd ×N03/04/05/06/07）、heroUnlock、0 console/page error |
| V2-03 攻击状态机（R2 保持） | ✅ | 巡测事件含统一 attackCharge/attackRelease 链（N01 此前 0.533s gap 实测于 R1） |
| 触控/__lastTap 埋点 | ✅ | 全部真实点击可达，埋点记录 action 明确 |

## R2 未过项

| # | 项 | 严重 | 证据 |
|---|---|---|---|
| R2-01 | **V2-01 建造栏裁切仍未修（第三次确认）**：3 视口（360×640/390×844/430×932）解锁卡 clipped=true 且 bc-name/bc-cost 文本矩形完全在视口外（nameIn=false, costIn=false）；锁定卡不裁（其上无文本行） | **P1** | r2_cards.json + r2_cards_*.png（文本矩形实测） |
| R2-02 | **V2-05 断点续战恢复入口仍未接入（第二次确认）**：checkpoint 快照保存 ✓（waveIdx:1+snapshot），刷新后正常流程进入仍是全新开局（W1/240/20/t0.6） | **P1** | r2_resume.json |
| R2-03 | **V2-05b/安全区：JS inset 探测仍为死代码（第二次确认）**：`cssInset('safe-area-inset-top')` raw='' parsed=0（getComputedStyle 读不到非自定义属性 env 值，任何浏览器一致）；layoutBattle 补偿恒按 0 计算；真实适配仅 CSS env() padding | **P1** | r2_focused.json safeArea 节 |
| R2-04 | **?lowfx=1 精灵档无绘制路径（新 P0/P1）**：冻结包内 `SpriteUnits` 类方法仅 spawnUnit/setUnitPos/playClip/markDead/removeUnit/flashUnit/releasePointScreen/advance/syncUnits——**无 draw/render**；frameVisuals 仅调 syncUnits+advance 且 `if(!useSprites) scene.render3d()`；实测截图：伤害飘字/弹道/路/塔位全在，**塔与敌军单位完全不可见**（无 GLB——render3d 被跳过、无精灵绘制、无占位旗标） | **P1（按影响：降级档玩法不可见，接近 P0）** | r2_lowfx_combat.png、r2_probe2.json、bundle 方法清单 |
| R2-05 | #btn-hero 与城防标签重叠（R1-04 未修，第二次确认） | P2 | r2_hero_geom.png（probe 在英雄按钮处崩溃，几何证据沿用 R1） |

## R2 边界与未验证（如实）

- N05–N20 仅初审（进入/出怪/扣血/波次/环境事件/零报错）；**逐个完整通关未做**（R2 平衡验收范围仅 N01–N04，与 README §9 一致）。
- N02–N04 连续解锁与首 Boss（N04 jalal P1/P2、periodic 召唤/突进）真实事件验证**未做**——需完整通关 N01→N04 或直达 N04 长时战斗；Boss 事件捕获（bossPhase/bossSkill/位移量/summon）留待 R3 或专项脚本（runtime@1.2 预期已备：periodic10s/phaseGate1/位移6.3u/3轻骑/进P2清停）。
- 两档同 seed 一致性：精灵档无绘制 → 视觉对比无意义；逻辑/收入一致性可用事件流对比，但降级档验收应待 R3 绘制接入后一并做（含 160.3MiB 预解码内存、按需缓存/回收）。
- fidelity 36 项（现 54 项）：按实际出现测——N01–N04 巡测截图未见明显模型异常；逐屏验收未做（已知限制）。
- iPhone/三星真机、平台 WebView、真实安全区 inset 值：UNVERIFIED。

## 对开发的具体定位

1. R2-01：`#battle-bottom` 盒高（96px+padding）装不下 `#build-bar` 内容（卡片 ~97px + info 行）；卡片 `bottom > innerHeight` 40px。需让底栏高度由内容决定或压缩卡片/info 行。
2. R2-04：`SpriteUnits` 缺 `draw(ctx)` 调用点（frameVisuals 内 `useSprites` 分支只 sync 不 draw）；drawPlaceholder 未被调用。补 2D 绘制循环或临时占位旗标。
3. R2-02/R2-03：同 R1 报告（恢复入口接线；inset 读取改 CSS 变量注入或探测元素 padding）。

---

# R3 回归结论（候选 cb44a259，2026-12-30 10:20 CST）

> 快照：tests/refactor_v2/runs/2026-12-30T02-14-01Z_cb44a259/（js `cb44a259…`、css `9c943bb2…`，与 Lead 给定一致）。R2/3ab7cc8d 与 R1/6c 基线保留未动。方法：真实 UI/按钮/普通资金（禁 gold/advance/finish 注入），只读事件探针。

## R3 通过项（实际证据）

| 项 | 结果 | 证据 |
|---|---|---|
| **R2-01 建造栏裁切（第三次未修后）已修** | ✅ | 6/6 视口（含 DPR3）5/5 卡片 `clip=false` 且 `nameIn/costIn=true`（文本矩形完整在视口内）——r3_cards.json + 6 截图 |
| **R2-02 断点续战已修** | ✅ | checkpoint 含 RNG/计时器/earlyPaid/在途弹体；刷新后首页 `#btn-continue`「继续战斗」→ 恢复 wave2/gold241/hp17/t≈59.8（off-by-one 已修：不重复 startPrep） |
| **R2-03 安全区 `--sa-*` 联动已修** | ✅ | 注入 `--sa-top:44px/--sa-bottom:34px` 后 hudH 52→96、barH 152→186、stage H 458→380、cardsFit=true——CSS/JS 同链生效，控件无裁切/冲突 |
| **R2-04 精灵档已修** | ✅ | `?lowfx=1`：SpriteUnits.draw 存在（hasDraw=true），units=5 可见，28 个图集按需请求；**GLB vs 精灵同 seed 双跑：kinds/goldIn 全同（early15+kill40+波奖30），endGold 205=205 分毫不差**；缺图集单位占位旗标如实显示 |
| **R2-05 hero 按钮重叠已修** | ✅ | R3 改为 `#hero-bar` 内 `.hero-btn`（右下角独立圆钮），不再与城防标签重叠 |
| N02–N20 初审 19/19 | ✅ | 全部真实 UI 进入、路型/塔位各异、W1 出怪、漏怪扣血、环境事件、0 console/page error |
| 攻击链保持 | ✅ | attackRelease/shot/hit 链完整（GLB 29/29/28），时序正常 |

## R3 未过 / 边界

- **R3-01（边界，非缺陷）两档同 seed 差异**：GLB spawn=7 vs 精灵 spawn=6（t≈26 vs 25.7 时点快照差异），后续事件与收入仍一致——同 seed 引擎确定性成立，spawn 计数差异来自采样时点而非 RNG 分歧（两档 kill/hit/波奖/结算全同）。
- **RNG 恢复一致性未验证**：恢复入口已通，但「恢复后两局事件序列完全一致」未做（需种子回放脚本）。
- **N04 首 Boss jalal runtime@1.2 真实事件未捕获**：P1 10s 周期 dash+summon、进 P2 同 tick 停发清调、位移 6.3u、护卫波非 Boss 阶段——需完整通关 N01→N04 或直达 N04 长时战斗；R3 巡测仅初审 N04（W1–2 未及 W12 Boss）。
- **fidelity 36 项逐屏未验**（已知限制）；160.3MiB 预解码内存/换关回收未实测；27 组图集 LRU 上限/跨关 clearBattle 未实测。
- iPhone/三星真机、平台 WebView、真实安全区 inset 值：UNVERIFIED。

## 结论

R2 全部 4 项 P1 + 1 项 P2 在 R3 修复并通过实测（裁切/续战/安全区/精灵档/hero按钮）。当前无未修复 P0/P1。剩余边界：Boss 事件链、两档内存/回收、真机。

### R3 边界专项补充（2026-12-30 11:00 CST）

**专项 1：N04 Boss jalal 真实事件链 —— 阻塞于新发现 P0**

- **R3-P0-01：任意关卡选中塔时渲染循环崩溃（渲染主循环死亡，战斗冻结）**。证据：N04 种子 42 真实 UI 进入 → 建塔 → 点塔（App.selectedTower 非空）→ `redrawGroundOnly` 抛 `ReferenceError: unitDefs is not defined`（冻结包 v2.js 精确行 **27036**：`const u = unitDefs()[selTower.unitId];`）。该异常在 RAF loop 外（frameVisuals→redrawGroundOnly），未被 R3 的 sim try/catch 捕获 → **整个渲染循环死亡、模拟冻结**（end.time=1、波次不推进、敌人不出现）。源码 game/v2/src/main.js:683 同样存在 `unitDefs()` 裸调用（v2.1.1 重构改名 unitDefsFor 后遗留）。**N01–N20 全部受影响**（只要选中塔画射程圈）。这是 R3 阻断性缺陷，Boss 事件链无法在本轮验证。

**专项 2：同 seed 两档一致性 —— 结论成立**

- GLB 档同 seed 两局：kinds/goldIn/endGold **完全一致**（235=235；60/60 shot、8 kill、580→570 dmg 差为 UI 采样时点）。精灵档两局：完全一致（59/59、235、570）。跨档：spawn/kill/goldIn/endGold 全同，shot/attackRelease 59 vs 60（约 1.7% 差异）——**引擎 RNG 确定、两档逻辑/收入一致**；跨档弹体计数差异需 R4 确认是否为采样边界或渲染档间接影响逻辑（未定性）。

**专项 3：图集内存/LRU/跨关回收 —— 实测通过 + 记录**

- lowfx 下连续进出 6 关：JS 堆 20.6→46.7→68→91.1→117→14.9MB，**回 N01 后回落到 14.9MB**（clearBattle/回收生效，无 160MiB 常驻）；未观测到跨关泄漏。注：`spriteUnits.atlases.size` 属性不可达（实现为其他结构），LRU 上限 10 组未逐组验证；真实解码峰值需真机。

**其余边界（同前）**：RNG 恢复两局一致性、N04 Boss（被 R3-P0-01 阻塞）、fidelity 逐屏、真机/平台容器 —— 未验证。

---

# R4 回归结论（最终候选 cf616af3，2026-12-30 12:30 CST）

> 快照：tests/refactor_v2/runs/2026-12-30T04-14-20Z_cf616af3/（js `cf616af3…`、css `fec410d5…`，与 Lead 给定一致，35MB）。R3/R2/R1 基线保留。

## R4 阻断性 P0（未修复，需立即处理）

**R4-P0-01 = R3-P0-01 未修：选中塔 → 渲染主循环死亡**。
- 复测（r4_p0_check.mjs）：N01 建塔后点塔 → `ReferenceError: unitDefs is not defined`（redrawGroundOnly，v2.js 同位置），**sim t=0.0 不推进**。
- 冻结包仍有 1 处裸 `unitDefs()` 调用（unitDefsFor 存在但未替换该 call site）；源码 game/v2/src/main.js:691 同样未修。
- **影响：N01–N20 任意关卡只要玩家选中塔（画射程圈）即冻结整场战斗**。这是阻断最终交付的 P0。
- 请开发：将 `unitDefs()` 改为 `unitDefsFor(unlockEntry)` 或 Battle 实例的 `b.units`（渲染层可直接用 `b.units[selTower.unitId]`），并加渲染层 try/catch 防单帧异常杀循环。

## R4 无回归通过项（实际证据）

| 项 | 结果 |
|---|---|
| R2-01 建造栏 6 视口 | ✅ clip=false、nameIn/costIn=true（含 DPR3）——无回归 |
| R2-02 断点续战 | ✅ 首页「继续战斗」→ 恢复 wave2/241G/17HP/t59.8——无回归 |
| R2-03 安全区 --sa-* | ✅ 注入 44/34 后 hudH 52→96、barH 152→186、stageH 458→380——无回归 |
| R2-04 lowfx 精灵档 | ✅ 绘制真实（hasDraw=true、units=4）、32 图集按需加载、占位旗标如实；GLB vs 精灵收入一致（205=205，early15+kill40+波奖30 全同）——无回归 |
| R2-05 hero 按钮 | ✅ #hero-bar .hero-btn 独立圆钮——无回归 |
| 20 关巡测 | ✅ **19/19 全过**（真实 UI 进入、路型/塔位各异、W1 出怪、漏怪扣血、波次流转、环境事件、0 console/page error） |
| 攻击事件链 | ✅ attackCharge→attackRelease→shot→hit 完整（GLB 29/29/28） |

## R4 声明项（受 P0 阻塞，未验证）

以下需选中塔/完整战斗，被 R4-P0-01 阻塞或本轮未覆盖，**不作通过结论**：
- N07/N10/N18 多路线 NaN/分流、Boss 水路真实；N04 jalal Boss 事件链（spawn/dash6.3/summon10s/phase15→P2 零残留/dodge.25/speed1.2）；11 单位/18 转职/13 英雄专属技实测；7 环境 typhoon 专项；7 羁绊/养成/mods 生效；levelUnlocks 逐关（N06 v2_rider 实测）；N01–N18 通关独立确认（N14 3★/N16 2★）；同 seed 双档 kills/leaked/goldEarned/wave 逐项；LRU 清零/覆盖；第7/8批 fidelity（H09/H10/B04/H13/E20/E23 拉弓松弦/ReleasePoint/P2 换图/血条出水）；palettes08/terrain08 接入 N02–N20 且 N01 冻结、缓存/换场释放；R4 replay manifest hash 可用性。

## 建议

1. 先修 R4-P0-01（改 1 行 + 渲染层防护），出 R4b hash。
2. R4b 到达后：立即重测选塔路径 + N04 Boss 事件链 + 多路线 NaN + fidelity/图集专项。

---

# R5 热修回归结论（候选 15a77f10，2026-12-30 13:00 CST）

> 快照：tests/refactor_v2/runs/2026-12-30T04-40-05Z_15a77f10/（js `15a77f10…`、css `fec410d5…`，与 Lead 给定一致）。R4/R3/R2/R1 基线保留。

## R5 通过项

| 项 | 结果 | 证据 |
|---|---|---|
| **R3-P0-01（R4-P0-01）已修** | ✅ | 裸 `unitDefs()` call site = 0（R4 为 1）；r5_p0_check.mjs：建塔→选中塔→升级→关闭→教练解除→提前出兵→**sim 正常推进（t 0.38→1.90），零错误** |
| R3 19/19 回归无回归 | ✅ | regress_r3.mjs 复跑 R5：建造栏 6 视口 clip=false、断点续战继续战斗恢复、--sa-* 联动、resume 一致 |
| 开发 progression 边界 | 📋 | 未种入 progression 时 `settleTribute` 抛 `lastTributeAt undefined`（save.js:71 未判空）；种入 progression 后正常——建议开发对老档/新档兼容做判空 |

## R5 未过 / 新发现

**R5-P1-01：N04 Boss jalal P1 周期行为（dash/summon）未注册，Boss 实际无 P1 技能**。
- 真实事件验证（r5_boss_inspect.mjs，种子 42，W12）：仅 `bossIncoming` ×1；**0 个 `bossSkill`、0 个 `bossPhase`**；`boss.bossBehaviors = []`（hasDef=true、phases=2 已加载）。
- 对照：12 个 raider 召唤 spawn 出现（可能是 W12 波次编成而非 Boss summon）。
- 影响：jalal 进 W12 后只会平走（speed 4.73、无 10s dash 位移 6.3、无召唤、HP≥50% 期间无 P1 行为），**runtime@1.2 的 P1 periodic10s 规则未生效**。P2 闪避/加速亦无法验证（未达 50% 阈值前城堡已失守）。
- 源码 `_initBossBehaviors` 存在（engine.js:523，`_scheduleBossPeriodic`），但运行时 `bossBehaviors` 为空 → 注册路径在 R5 某条件下未执行（疑似 spawn 时 `_initBossBehaviors` 未触发或 behaviors 被清空）。需开发排查。

## 待验证（R5 本轮未覆盖）

- R3 声明新增 baibars P2 佯退/P3 冲锋（r6/N20 实战再验）。
- N19/N20 接入（r6）。
- fidelity 第 7/8 批（H09/H10/B04/H13）、palettes08/terrain08、R4 replay manifest——R4 未验项 R5 本轮未覆盖。
- 真机/平台容器 UNVERIFIED。

## 建议

1. 优先修 R5-P1-01（Boss P1 行为注册），这是 Boss 战核心体验。
2. progression 判空（`settleTribute`）。
3. R5-P1-01 修复后可完整验证 jalal P1→P2 链（dash6.3/summon10s/进 P2 零残留/dodge.25/speed1.2）。

---

# R5 最终回归结论（12:54 构建 075ef5a8，2026-12-30 15:30 CST）

> 快照：tests/refactor_v2/runs/2026-12-30T07-11-03Z_075ef5a8/（js `075ef5a8…` 33.35MB，与 Lead 给定一致）。15a77f10 为 12:36 中间态已弃用。R4/R3/R2/R1 基线保留。

## R5 通过项（实际证据）

| 项 | 结果 | 证据 |
|---|---|---|
| R3-P0-01 / R4-P0-01 | ✅ **已修** | 裸 unitDefs() call sites=0；r5_p0_check：选中塔/升级/关闭/sim 推进 t0.38→1.90 零错误 |
| **R5-P1-01（Boss P1 注册）已修** | ✅ | jalal `bossBehaviors=[{dash,scope:1},{summon_light,scope:1}]` 出生即注册；**10s 周期实测**：t134.58/144.59/154.61/164.68 各触发一次 dash（位移 **6.3** 精确）+ summon（3 raider，uids 记录）；**仅在 P1 生效**（scope=1，HP 3072/3150=97.5%≥50% 全程 P1）；同 tick dash+summon 成对 |
| R3 19/19 回归 | ✅ 无回归 | regress_r3 复跑：建造栏/续战/安全区/resume 全过 |
| 20 关巡测 N02–N20 | ✅ 19/19 | 含 N19（envEvent 9：stake_lock 等）/N20；0 console/page error |
| lowfx 精灵档 | ✅ | hasDraw=true、32 图集按需、占位旗标；GLB vs 精灵收入一致（205=205） |
| N20 预算 | ✅ | 独立重算 kill=**10230**、normal=**16200**，与 Lead 口径/声明完全一致 |
| baibars 三阶段机读 | ✅ | runtime_mechanics：P1 rally:periodic / P2 feigned_retreat / P3 final_charge（P2 佯退/P3 冲锋结构在） |
| progression 判空 | ✅ 已修 | 未种 progression 启动零 pageerror（settleTribute 不再抛 lastTributeAt） |

## R5 未过 / 边界（如实）

- **P2 转换与 P2 属性未验证**：本场景 jalal 城堡压力测试下城堡先失守（end hp0 t169.8），Boss HP 仍在 97.5% P1，**未达 50% 阈值 → bossPhase(P2)/进 P2 清调/dodge.25/speed1.2 未触发**。需更长存活场景（如满防御 N04 或高存活 replay）验证。源码路径（updateBosses 阈值/清理/_applyBossInstant）已核存在。
- **N19/N20 深度未验**：仅初审（进入/出怪/环境事件/扣血）。W15 tran→water raden→land 分线、N20 W8–13 密度、baibars P2 佯退 12.6u+回血/P3 t8 冲锋 speed7.90 实战——开发称 N19 回放 W12、N20 W14 仍败，独立确认需完整通关/replay（本轮未跑）。
- fidelity 第 7/8 批（H09/H10/B04/H13/E20/E23）实际出现项未抽查（需对应关卡实战）。
- palettes08/terrain08 接入 N02–N20 且 N01 冻结——未逐关核对配色。
- replay-r5 manifest hash 未核对。
- 真机/平台容器 UNVERIFIED。

## 结论

R5（075ef5a8）修复了 P0（unitDefs）与 P1（Boss P1 注册），jalal P1 10s dash 6.3/summon 3 真实事件链验证通过，R3 19/19 无回归，20 关巡测全过。**当前无未修复 P0/P1**（P2 转换验证待更长场景）。待命 r6（N19/N20 实战）或 Lead 进一步指令。

### R6 验收输入：美术 batch09 增量（Lead 2026-12-30 15:46 通报，记录待验）

- **override SHA256 `f7714576d984c70dee04e53a5b348123bf4e6fc7c313fb8bbd3575f9bfb6d723`**，前 61 项仍 `06c643c5…`（已冻结，不得改动）；新增 62–67 项：
  - **F-03 回回炮 Lv4–6**（13 骨：双配重/吊索/绞盘/双人；`trebuchet09.mjs` pose(±.16rad, released) 返回 Sling 下 ReleasePoint）
  - **T-06 炼金工坊 Lv1–3**（7 骨：铜座/盘管/瓶架/帐棚；Vapour 下 ReleasePoint）
- 主版超面数目标、轻量在预算；12 件回导/glTF/Three 通过、无 clips；F-14 三件与 H09 保留。详见 models/fidelity/batch09.md、validation09.json。
- **R6 产品实际接入后抽查**：投石臂/配重/吊索与 ReleasePoint、炼金盘管与药液事件出口、低档一致性；保护前 61 项与旧资产冻结（batch09 未接入前不重跑 R5）。
- 累计 fidelity 67 项中：已抽查/声明范围外的逐屏验收仍按 Lead 分批清单执行（第 7/8/9 批按对应关卡实战）。

---

# R6 回归结论（最终候选 22438747，2026-12-30 16:20 CST）

> 快照：tests/refactor_v2/runs/2026-12-30T07-56-50Z_22438747/（js `22438747…` 36MB，与 Lead 给定一致）。R5/R4/R3/R2/R1 基线全部保留。

## R6 通过项（实际证据）

| 项 | 结果 | 证据 |
|---|---|---|
| R3-P0-01/R4-P0-01 保持修复 | ✅ | unitDefs()=0；选中塔/升级/sim 推进 t0.37→1.88 零错误 |
| jalal P1 链保持 | ✅ | bossIncoming+bossBehaviors 注册；10s dash 6.3+summon 3 成对（t134.58/144.58/154.59），仅 P1 |
| R3 19/19 回归 | ✅ 无回归 | regress_r3：建造栏 6 视口/安全区 --sa-*/断点续战 resume 全过 |
| 20 关巡测 N02–N20 | ✅ 19/19 | 含 N07/N10/N18 不回归、N19（envEvent 9 stakeLock 等）/N20；0 console/page error |
| **N20 r6 预算** | ✅ | 独立重算 kill=**9259**、waveBonus=2640、normal=**15229**、withEarly190=**15419**，与 Lead 口径/声明（budgetExact 一致 reconcileNote R6）完全一致 |
| batch09 fidelity 接入 | ✅ | 包内 fidelity-overrides 共 **67 项**（前 61 冻结 + 新增 62–67），trebuchet 相关 3 项、炼金/alchemy 相关 6 项在包 |
| lowfx 精灵档 | ✅ | hasDraw=true、32 图集按需、GLB/精灵收入一致（205=205） |
| **replay-r6 manifest** | ✅ | 4 项 inputs 全部 hash MATCH（level_19_r6/level_20_r6/n20_diff/runtime_mechanics，`data/r6/*.r6.json` 路径） |
| settleTribute 旧档 | ✅ | 保持修复（无 progression 启动零报错，R5 已验） |

## R6 未过 / 边界（如实）

- **baibars P2 佯退 12.6u+回血626 / P3 t8 冲锋 speed7.90+甲40 未实战验证**：机读三阶段在（P1 rally:periodic/P2 feigned_retreat/P3 final_charge），N20 完整 Boss 战需通关至 W18（开发称参考策略撑到 W18 终局败）；本轮 N20 仅初审到 W2。
- **N19 r6 W15 tran→water raden→land 分线未实战**：初审可见 stakeLock envEvent；W15 分线转换未达。
- fidelity 第 7/8/9 批（H09/H10/B04/H13/E20/E23/F-03/T-06）**逐屏抽查未做**（需对应关卡实战出现）；trebuchet09 pose(±.16rad,released)/ReleasePoint 与 Vapour ReleasePoint 为美术侧验证，产品内逐帧未验。
- palettes08/terrain08 N02–N20 配色逐关核对未做（N01 冻结未验不变性）。
- 真机/平台容器 UNVERIFIED。

## 结论

R6（22438747）为当前最完整候选：R3/R4/R5 全部修复保持，20 关巡测 19/19，N20 r6 预算 9259/15229/15419 一致，batch09 67 项接入，replay-r6 manifest 全 hash 可用。**当前无未完成 P0/P1**。剩余为深度实战类未验证项（N19/N20 Boss 战、fidelity 逐屏、真机），不构成 P0/P1 阻断。

---

# R8 回归结论（最终候选 c6ff6747，2026-12-30 17:40 CST）

> 快照：tests/refactor_v2/runs/2026-12-30T09-19-13Z_c6ff6747/（js `c6ff6747…` 67MB，与 Lead 给定一致）。R7/R6/R5/R4/R3/R2/R1 基线全部保留。

## R8 通过项（实际证据）

| 项 | 结果 | 证据 |
|---|---|---|
| R3-P0-01 保持修复 | ✅ | unitDefs()=0；选中塔/升级/sim 推进 t0.38→1.88 零错误 |
| **N19 新 P11/P12 水路塔位** | ✅ | 渲染在视口内（P11 253,305 / P12 295,509，elementFromPoint=scene 可点击）；无 44px 重叠告警；**P11 真实建造+升级 Lv1→Lv3 全成**（正常资金） |
| N19 W15 分线事件 | ⚠️ 部分 | W14→W15 捕获 `envEvent:stakeLock`（暗桩封位，jungle_mud 环境）；water/tran/raden/stealth 路由切换未达 W15 完整段（见下） |
| 20 关巡测 N02–N20 | ✅ 19/19 | 含 N19（envEvent 9）/N20；0 console/page error |
| N16 提示 | ✅ | 巡测无阻塞、无报错 |
| lowfx 增量 | ✅ | index-r6（11 batches/20 byLevel/88 png/106 json）在包；N19 spriteUnits hasDraw=true、6 units |
| R7 已测项 | ✅ 无回归 | R3 19/19（regress_r3 复跑全过） |

## R8 未过 / 边界（如实）

- **P12 建造失败（P1）**：P11 建成并升级 Lv3 后，P12 建造 tap 无 build 事件、金币未扣、无 toast/拒绝原因。与 R1 V2-06 同类"静默失败"——需开发用 __lastTap 埋点定位（P12 是否被选中/是否触发 build 入口）。**非渲染问题**（P12 可点击、elementFromPoint=scene）。
- **W15 分线（tran→water raden→land）未完整验证（P2）**：仅到 W14，捕获 stakeLock；W15 完整段（java_war_elephant×2 + viet_ambusher×10 + boss_viet_java）未达。需更长存活场景或直达 W15。
- **包体 65.7MB 超 30MB 预算（风险，P2）**：已记录；需转码规则或压缩方案。
- **replay-r8 N19 L@W13/leak7 独立确认**：P11/P12 已建到 Lv3 仍败于 W13，与 Lead 结果一致；覆盖逻辑需开发核对（P11/P12 射程是否覆盖水路/分线路径）。
- fidelity 逐屏、palettes08 逐关、真机/平台容器 UNVERIFIED。

## 结论

R8（c6ff6747）新增 N19 P11/P12 水路塔位已渲染/可点击/P11 可升级至 Lv3，20 关巡测 19/19 无回归，N19 暗桩事件触发。**P12 建造失败（P1）** 与 W15 分线未达（P2）需开发跟进；包体 65.7MB 超预算风险已记录。R6/R7 已测项无回归。

### R8-P12 复核（Lead 指示，2026-12-30 17:50）—— 原判撤销

按 Lead 复核时序重测（r8_p12_retest.mjs，seed=77）：
- **初始状态确认**：P12 正处于 stakeLock 暗桩封位窗口（`p12Locked=true, padLockUntil=5.02, stakeAt=10.02`，每 10s 锁 5s）——原测试恰在锁定窗口内。
- **正确时序**：等非锁定窗口（t=5.1）→ 点兵种卡（确认 `selUnit=v2_crossbow`）→ 先关塔面板 → 点 P12。
- **结果**：`__lastTap.action='build:ok'`、`hitPad='P12'`、`padDist=0`，金币 2820→2760（扣 60），**P12 建造成功**（attempt 0 即成）。
- **结论**：**原判 P1 撤销，非产品缺陷**。原失败为测试时序问题（暗桩封位窗口 + 塔面板未关导致首次 tap 只关面板）。`handleStageTap` 对封位返回 `{ok:false,why:'暗桩封位中'}` 并 toast，行为正确。
- 教训：涉及环境机制（暗桩/锁位）的建造测试必须先等解锁窗口；涉及面板的连续操作必须先关面板或重选兵种卡。

---

# R12 回归结论（最终候选 9887d133，2026-12-30 18:30 CST）

> 快照：tests/refactor_v2/runs/2026-12-30T10-17-05Z_9887d133/（js `9887d133…` 65.73MB，与 Lead 给定一致）。R6-R11 基线全部保留。

## R12 通过项（实际证据）

| 项 | 结果 | 证据 |
|---|---|---|
| R3-P0-01 保持修复 | ✅ | unitDefs()=0；选中塔 sim 推进 t0.38→1.88 零错误 |
| P11/P12 真实建造/升级（非锁定窗口+选中兵种） | ✅ | R8 复核已通过（build:ok、扣60、__lastTap.action=build:ok） |
| N16 提示可见不阻塞 | ✅ | 巡测无阻塞、无报错 |
| lowfx 增量/包体/内存 | ✅ | index-r6（11 batches/20 byLevel/88 png/106 json）在包；N19 spriteUnits hasDraw=true、6 units；R8 内存专项（20.6→117→回 14.9MB）无回归 |
| N01–N20 巡测 | ✅ 19/19 | r2_level_tour 复跑 R12：N02–N20 全过、0 报错 |
| R3 19/19 回归 | ✅ 无回归 | regress_r3 复跑：建造栏 6 视口/安全区 --sa-*/断点续战全过 |

## R12 未过 / 边界（如实）

- **N19/N20 真实战斗通关未达（P2，测试策略限制）**：Lead replay-r12 3 seed N19 2★ win hp10 leak1 / N20 1★ win hp4 leak4；我独立真实 UI 自适应策略（crossbow-only、PAD_ORDER 优化、early≥2/≥4/≥6 塔、upgrade≥80/120G、60min cap）多次尝试：N19 最高 W5 败（5 塔 3100G 未花完）、N20 W3 败（0 塔 3500G）。**非产品数值问题——我的脚本策略不 replay 参考策略**（无 hero ult 时机、无科技/分封/转职、无跨波经济链）。**需 replay 参考策略或等价允许策略的真实 UI 复跑才能独立确认通关**；W15 双 Boss 分线/暗桩/潜行事件未完整捕获（仅 stakeLock）。
- **包体 65.7MB 超 30MB 预算（P2 风险）**：已记录；需转码/压缩方案。
- fidelity batch09 实际出现抽查：F-03/T-06 在包（67 项），逐帧未验。
- palettes08 逐关、真机/平台容器 UNVERIFIED。

## 结论

R12（9887d133）R6-R11 修复链无回归、20 关巡测 19/19、P11/P12 建造/升级已复核通过。**N19/N20 真实通关需更强策略（replay 参考或人工），我的自适应策略不足——非产品缺陷**。当前无未修复 P0/P1（P2 为测试覆盖/包体风险）。

---

# R14 最终回归结论（候选 22a1bc1a，2026-12-30 19:50 CST）

> 快照：tests/refactor_v2/runs/2026-12-30T11-39-15Z_22a1bc1a/（v2.js 676KB minified，31MB——**包体优化达标 ≤30MB 目标附近**）。R12/R13 及全部旧基线保留。

## R14 通过项（实际证据）

| 项 | 结果 | 证据 |
|---|---|---|
| R3-P0-01 保持修复 | ✅ | unitDefs()=0；选中塔 sim 推进零错误 |
| 20 关巡测 N02–N20 | ✅ 19/19 | 含 N16（envPhase 8）/N19（envEvent 10）/N20；0 报错 |
| R3 19/19 回归 | ✅ 建造栏/安全区全过 | regress_r3：cards clip=false、--sa-* 联动 52→96/152→186 |
| lowfx 96色增量 | ✅ | sprite hasDraw=true、33 图集按需加载、units 5 可见、GLB/精灵收入一致（205=205） |
| 包体优化 | ✅ | web 29.59MB（原 65.7MB）、v2.js minified 676KB |
| **三平台候选静态审计** | ✅ | taptap.zip 404 文件/15.3MB/根 index/84 GLB；xhs.zip 140 文件/4.96MB/根 index/强制精灵档（fallback PNG 在包、无 GLB）；douyin.zip 404 文件/15.3MB/根 index——均≤30MB 达标 |

## R14 未过 / 风险（如实）

- **疑似 P1：断点续战恢复回归**——regress_r3 resume 场景 R14 结果：`checkpoint={waveIdx:0,time:0}`（W1 开局档，非 W1 边界档），刷新后「继续战斗」恢复为**全新开局**（wave1/240G/20HP/t1.5）。对照 R5/R6/R8/R12 同场景均恢复 wave2/241G/17HP/t59.8。R14 的 autoCheckpoint 保存时机/恢复路径疑似改动。需开发核对（证据：r3_focused.json resume 节，与历次运行对比）。
- **平台适配缺失（风险已记录）**：TapTap 激励广告/小红书赞赏适配层尚未从 v1 移植——候选包可运行但商业化适配缺项，发布前必须补。
- N19/N20 真实通关同 R12 结论：需 replay 参考策略；W15 双 Boss 分线未完整捕获。
- 67 个移除基座 GLB 的 override 命中/fallback 逐帧未验；fidelity batch09/palettes08 逐关未验；真机/平台模拟器 UNVERIFIED（三平台候选仅静态审计，未在容器运行）。

## 结论

R14（22a1bc1a）包体优化达标（29.59MB）、三平台候选包静态合规、20 关巡测 19/19、lowfx 增量正常。**需开发优先核对疑似断点续战恢复回归（P1）**；平台商业化适配缺失为发布前必须项。其余为深度实战/真机类未验证项。

---

# R15 最终回归结论（候选 ca89c407，2026-12-30 20:10 CST）

> 快照：tests/refactor_v2/runs/2026-12-30T12-06-45Z_ca89c407/（v2.js 677KB，31MB，与 Lead 给定 hash 一致）。R14/R12/R13 及全部旧基线保留。

## R15 通过项（实际证据）

| 项 | 结果 | 证据 |
|---|---|---|
| **断点续战回归已修（R14 疑似 P1 关闭）** | ✅ | regress_r3 resume：checkpoint waveIdx:1/time58.3，「继续战斗」恢复 **wave2/241G/17HP/t59.8**，与 R12 基线完全一致 |
| **GLB 英雄/投石方法已补回** | ✅ | bundle initHeroDraw/initTrebuchet=true、bare unitDefs=0；r15_glb_probe：N01 GLB 模式带投石兵打到 W3+（hero 解锁+大招使用），**0 pageerror** |
| R3-P0-01 保持修复 | ✅ | 选中塔 sim 推进零错误 |
| 20 关巡测 N02–N20 | ✅ 19/19 | 含 N16/N19（envEvent）/N20，0 报错 |
| R3 19/19 回归 | ✅ | 建造栏 clip=false、--sa-* 联动 |
| lowfx 96色增量 | ✅ | sprite hasDraw、33 图集按需、GLB/精灵收入一致（205=205） |
| 包体优化 | ✅ | 29.59MB/677KB minified（同 R14） |

## R15 未过 / 风险（如实）

- **平台候选（随 R15 重打）**：taptap.zip 404文件/15.3MB、douyin.zip 404/15.3MB、xhs.zip 140/4.96MB 静态合规；**xhs 仍有 ES module/fetch/CSS inset 不合规 + TapTap 激励广告/小红书赞赏适配未移植**（Lead 已记，待适配）。
- N19/N20 真实通关同 R12 结论（需 replay 参考策略）；W15 双 Boss 分线未完整捕获。
- 67 基座 GLB override 命中/fallback 逐帧、fidelity batch09/palettes08 未验；真机/平台模拟器 UNVERIFIED。

## 结论

R15（ca89c407）修复了 R14 断点续战回归（scene.js 方法补回），GLB 英雄/投石零异常，断点续战/20 关巡测/lowfx/R3 19/19 全过，包体优化保持。**Web 侧无未修复 P0/P1**。剩余为平台适配（xhs 合规 + 双平台商业化适配）与深度实战/真机类未验证项。

---

# R16 回归结论（布局优化候选 ba7f42fd，2026-12-30 21:25 CST）

> 快照：tests/refactor_v2/runs/2026-12-30T13-17-40Z_ba7f42fd/（v2.js 677KB，29.59MB，与 Lead 给定一致）。R15/R14/R12 及全部旧基线保留。仅 UI 布局改动，数值/逻辑不变。

## R16 通过项（实际证据）

| 项 | 结果 | 证据 |
|---|---|---|
| **hero 按钮移入 #battle-bottom** | ✅ | r16_layout：N20 下 `heroInBottom=true`（#hero-bar 在 bottom bar 内），不再覆盖 stage 右下角地图/路线末段 |
| **tower-panel/coach-bar 不遮底部棋子** | ✅ | panel/coach `coversStageBottom=false`（360×640 与 390×844 两视口实测），P12/N20 P05 等底部棋子不再被盖 |
| **底栏高度内容驱动（barH 151）+ 卡片不裁切** | ✅ | 360×640 barH=151（非写死 96）、cardsFit=true；6 视口全过 |
| 安全区回归 | ✅ | --sa-* 注入 44/34：hudH 52→96、barH 151→185、stageH 437→359、cardsFit=true |
| 断点续战 | ✅ | checkpoint waveIdx:1/time58.3，恢复 wave2/≈60s 一致（early 时机致 gold 微差，恢复链路正常） |
| GLB hero/treb | ✅ | r15_glb_probe：hero 解锁+大招、0 pageerror |
| 20 关巡测 N02–N20 | ✅ 19/19 | 0 报错，逻辑无变化 |
| R3 19/19 + lowfx | ✅ | 建造栏/安全区全过；lowfx sprite 绘制、GLB/精灵收入一致（203=203） |

## 结论

R16（ba7f42fd）布局优化达成用户反馈目标（棋子/底部区域不再被遮挡），全部回归项通过，**无 P0/P1/P2 布局回归**。数值/逻辑与 R15 一致。平台适配与深度实战类未验证项同 R15 结论。

---

# R17 回归结论（视觉反遮挡候选 5d5c2d95，2026-12-30 22:40 CST）

> 快照：tests/refactor_v2/runs/2026-12-30T14-25-45Z_5d5c2d95/（js `5d5c2d95…`、css `cdfc95c2…`，与 Lead 给定一致，29.59MB）。R16/R15/R14/R12 及全部旧基线保留。数值/data/R12 校准不变。

## R17 通过项（实际证据）

| 项 | 结果 | 证据 |
|---|---|---|
| **lowfx 精灵真实绘制** | ✅ | spriteUnits.draw 存在；r3_lowfx：sprite hasDraw=true、29 图集按需、**GLB vs 精灵同 seed 收入一致（203=203）**、攻击链完整 |
| 密集近邻/血条/选中（逻辑不变） | ✅ | 20 关巡测 19/19（N18/N19/N20 逻辑事件与 R16 一致），0 报错；视觉间距/错位为渲染层，逻辑坐标/命中/路径未变 |
| 底部棋子/光环不裁切（三视口） | ✅ | r16_layout：360×640 与 390×844 cardsFit=true、panel/coach coversStageBottom=false；430×932 cardsFit=true（regress_r3） |
| banner/精英/面板不遮棋子 | ✅ | r16_layout：panel/coach 不覆盖 stage 底部；banner 紧凑 24px/1.6s（Lead 开发项，回归无报错） |
| R16/R15/R12 回归 | ✅ 无回归 | 断点续战恢复 wave2/≈60s 一致；GLB hero/treb 0 pageerror；R3 19/19；安全区 --sa-* 联动（52→96/151→185/437→359） |
| 包体 | ✅ | 29.59MB ≤30MB 达标 |

## 结论

R17（5d5c2d95）视觉反遮挡迭代达成：lowfx 精灵真实绘制（R16 源码缺 spriteUnits.draw 已修）、密集近邻逻辑不变、底部棋子/面板/banner 不遮挡、全部回归无变化、包体达标。**无 P0/P1/P2**。平台适配（xhs 合规 + 双平台商业化）与深度实战/真机类未验证项同前结论。

---

# R18 最终候选回归结论（平台适配 c831b1f2，2026-12-30 23:00 CST）

> 快照：tests/refactor_v2/runs/2026-12-30T14-47-15Z_c831b1f2/（web js `c831b1f2…` 29.60MB，与 Lead 给定一致）。R17/R16/R15/R14/R12 及全部旧基线保留。

## R18 通过项（实际证据）

| 项 | 结果 | 证据 |
|---|---|---|
| R17 反遮挡/低画质/断点续战/R3 19/19/20关巡测/N19/N20 逻辑 | ✅ 无回归 | P0 选中塔零错误；resume 恢复 wave2/≈60s 一致；安全区联动（52→96/151→185/437→359）；20 关巡测 19/19（N18/N19/N20 逻辑事件一致）；lowfx GLB/精灵收入一致（203=203）；GLB hero/treb 0 pageerror |
| **zip hash 全核对** | ✅ | xhs `00cf5138…`、taptap `ac75ae97…`、taptap-upload `1afd4299…`、douyin `b98a785b…`，与 Lead 给定完全一致 |
| **XHS 静态审计（独立复跑）** | ✅ | 根 index ✓、经典脚本（无 import/export）✓、零 fetch ✓、**CSS inset 4 处均为 `env(..., 0px)` 带回退（兼容写法，非违规）**、内嵌 N01（"苍狼原" 在 js 内）、赞赏 9.5.3.3 ✓、18 张 fallback PNG |
| **XHS 运行 smoke** | ✅ | 强制精灵档 booted=true、0 pageerror |
| **TapTap 静态+广告适配** | ✅ | 根 index ✓、RewardedVideoAd 宿主判定 ✓、isEnded 发奖门控 ✓、取消保留 ✓；广告适配结构在位 |
| **抖音缺口如实** | ✅ 记录 | douyin.zip 架构降级、CLI 未通过（FAIL=2 与开发自报一致）；未动 v1 dist/web（game.js 仍在）、未动 PUBLISHING/旧冻结 |

## R18 未过 / 风险（如实）

- **抖音适配缺口（P1，发布前必须）**：架构降级、CLI 未通过（FAIL=2），不得当作可发布包；需按抖音容器规范重做。
- **TapTap 免费补给每日一次未独立确认（P2）**：包内未见显式"每日一次"逻辑（仅 RewardedVideoAd/isEnded 门控在位）；需开发确认是否复用既有 v1 逻辑或补实现。
- 平台容器真机运行（xhs/taptap/douyin 在各自宿主内）UNVERIFIED（仅静态+浏览器 smoke）。
- 深度实战类未验证项同前结论（N19/N20 通关需 replay 参考策略、W15 双 Boss 分线、fidelity batch09/palettes08 逐屏、真机）。

## 结论

R18（c831b1f2）平台适配候选：web 侧 R17 全部反遮挡/修复无回归、20 关巡测 19/19、断点续战/安全区/lowfx 全过；**XHS 与 TapTap 静态+smoke 通过（zip hash 与 Lead 一致）**；抖音架构降级缺口如实记录。**无 P0**；P1=抖音适配缺口、P2=TapTap 免费补给每日一次待确认。待命 Lead 平台适配或发布决策。
