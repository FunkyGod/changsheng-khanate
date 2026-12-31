# 《长生天之弓·汗国纪元》v2 重构 · 开发源码说明（game/v2/）

> 本文件是 v2 产品代码的唯一权威说明，构建时同步到各候选产物目录。
> 15:40 基线 `dist/refactor-v2/`（6c044303…）继续冻结；首关修复候选 R1（docs/22 + DEFECTS_V2 首轮）已构建到 `dist/refactor-v2-candidate/`，不覆盖基线与旧版发布包。

## 1. 构建（受控输出）

```bash
node game/v2/scripts/derive_balance.mjs        # 从 data/game_balance_config.json 派生 balance_ref.json
node game/v2/build.mjs                         # → dist/refactor-v2-candidate/web
node game/v2/build.mjs --target=xhs            # → dist/refactor-v2-candidate/xhs（无 GLB 降级；平台合规另按规范适配）
node game/v2/build.mjs --target=douyin         # → dist/refactor-v2-candidate/douyin
node game/v2/build.mjs --target=taptap         # → dist/refactor-v2-candidate/taptap
node game/v2/build.mjs --out=dist/my-candidate # 显式输出基目录（target 子目录在其下）
```

- 保护：`dist/refactor-v2`、`dist/web`、`dist/xiaohongshu`、`dist/taptap`、`dist/douyin` 任一作为输出目标即拒绝执行。
- `--target=xhs` 目前仅跳过 GLB/模型拷贝（小容器起步），**不等于平台合规**；小红书/抖音/TapTap 的容器规范（离线 zip、SDK、白名单、CSP 等）在 20 关阶段按各 Skill/规范真适配。
- ES2017 IIFE，无外网/CDN 依赖，可静态离线运行。

## 2. 目录

```
game/v2/
  build.mjs           受控构建（§1）
  public/             index.html + styles.css（安全区/视口适配见 §5）
  src/
    data.js           契约加载 + v2 派生数值（单位/敌人/英雄/经济）
    path.js           折线路由采样 / 道路距离 / 塔位合法性 / 44px 触控区
    engine.js         纯逻辑战斗模拟（无 DOM；事件带逻辑时刻 t；攻击状态机；种子 RNG；快照）
    scene.js          渲染：烘焙底图(2D) + GLB 单位(Three.js) + AnimationMixer 动画 + 事件特效(2D)
    save.js           独立存档 cskz_refactor_v2（版本 2，与旧版隔离）
    main.js           屏幕路由 / 交互 / HUD / 统一模拟时钟 / 测试接口 __gameTest
  scripts/            derive_balance.mjs / smoke.mjs / playthrough.mjs / touch_test.mjs / record.mjs / serve2.mjs
  evidence/           开发证据（截图/录像/日志），不写入 tests/
```

## 3. 契约与权威源

- 关卡契约：`data/refactor_v2/level_01_苍狼原.json`（10 塔位版，SHA256 `7e4138aa…`）；docs/20/21 为解释层，冲突以 JSON + docs/21 决议为准。
- 单位/波次/经济直接读 JSON；敌人 HP/速度为开发标定（见产物 README §3），待策划统一机读 schema 后替换。

## 4. 事件与攻击状态机（测试断言契约）

事件全部携带 `seq` 与逻辑时刻 `t`（模拟时钟）：
`wavePreview / waveStart / waveClear / spawn / attackCharge / attackRelease / shot / impact / hit / dot / kill / leak / enemyCharge→(attackCharge) / enemyShot / enemyHit / towerDamaged / towerDown / siege / goldIn / goldOut / build / upgrade / sell / ultCast / heroUnlock / earlyStart / victory / defeat`

攻击状态机（敌我同构）：
1. `attackCharge {attackId,owner,target,tCharge}` —— 蓄力起点；releaseTime 取自动画 manifest（无动画单位用默认 0.25s）。
2. 蓄力期死亡/控制/目标离场 → `attackCancel {attackId,reason}`，不释放。
3. `attackRelease / shot {attackId,sx,sy,tx,ty,flight}` —— 释放即冻结确定落点 `(tx,ty)`；**直射弹**为追踪弹（impact 时按目标 uid 现位结算，视觉逐帧飞向目标现位）；**投石弹**为落点弹（伤害=落点半径 aoe，视觉/伤害同源同一点）。
4. `impact/hit` —— flight 后由逻辑计时器结算；目标已死/离场则 `miss`。
5. 死亡：取消未释放攻击（已发弹道按规则继续结算）。

## 5. 移动端兼容（iPhone Safari/WebView、Android Chrome/Samsung Internet/WebView）

- `viewport-fit=cover` + `env(safe-area-inset-*)`：HUD 顶用 `safe-top`、建造栏底用 `padding-bottom: env(safe-area-inset-bottom)`；战场舞台取两者之间的真实可用矩形（JS 用 `visualViewport`/`getBoundingClientRect` 计算，不假设固定 8%/14%）。
- `visualviewport` resize + window resize + orientationchange → 统一 `layoutBattle()` 重排（横屏返回竖屏同路径）；动态地址栏收起/展开不裁切底栏。
- 触控：`pointerdown`（Pointer Events 统一触摸/鼠标），无 hover 依赖；`touch-action: manipulation` 禁双击缩放幽灵点击；按钮实际可点区 ≥44×44 CSS px（含伪元素外扩）。
- 舞台画布：DPR=min(设备DPR,2)，持续低帧自适应降 DPR/3D 隔帧；WebGL `contextlost` 自动恢复重建，`visibilitychange` 后台自动暂停。
- 音频：首次用户手势后激活；设置可关；无声不阻塞。
- 已测（Chromium 桌面模拟）：360×640、360×800、390×844、412×915、430×932 布局/触控/断点续战/暂停/倍速/后台；未测（待 tester 真机）：iPhone Safari/WebView、Samsung Internet、真实安全区 inset 值、WebGL 真机性能。

## 6. 存档

- key `cskz_refactor_v2`，version 2；不读/不迁移/不清空旧版 `cskz_save`。
- 断点续战快照：波次边界自动保存 `{snapshot: serializeBattle()}`，刷新后从下一波准备期恢复；含计时器/在途弹体/一次性奖励标记/种子 RNG 状态，重复入金在结构上被 `earlyPaid`/seq 防重。

## 7. 测试接口 `window.__gameTest`

`startBattle/reset/state/setPaused/setSpeed/advance/build/upgrade/sell/early/castUlt/finish/gold/view`；种子回放 `?seed=N`（engine 内 mulberry32）。

## 8. 首轮修复候选 R1 对照（DEFECTS_V2 / docs/22）

| 项 | 处理 | 证据 |
|---|---|---|
| V2-01 建造栏裁切 | ~~R1 已修~~ **撤回**：R1/R2 安全区取数读了不存在的 CSS 属性（恒 0），底栏高度被 96px 写死，6/6 卡在部分视口仍裁切。**R3 已修**：`--sa-*` 变量唯一取数缝（CSS/JS 同链、可注入测试）+ 底栏内容驱动高度；5 视口 6/6 卡名/价完整 | _r3test.mjs 19/19 PASS |
| V2-02 教学遮挡仍跑 | 教练条=明确教学阻塞：显示期间 dtSim=0（模拟+动画同冻结），关闭即恢复，不覆盖玩家暂停意图；模拟异常不再静默（冻结+toast+console） | cand_combat_360.png、loop 探针 |
| V2-03 敌射蓄力跳过 | 真实状态机 attackCharge(releaseTime 0.52)→attackRelease→flight 0.69→命中；实测 gap=0.533s、0 同刻；死亡/目标消失规则：蓄力期取消（attackCancel），释放后弹道独立结算 | _v203d 输出 |
| V2-04 视觉/逻辑时钟 | 统一模拟时钟：scene.simTime 仅由 dtSim 推进；实测 1×/3× engineΔ=sceneΔ，暂停双冻结+像素一致；弹体由 engine.projectiles 同源状态绘制 | _v204b 输出、v2_pause_a.png |
| V2-05 断点续战 | ~~R1 已修~~ **部分撤回**：快照本身完整，但 R2 及之前「刷新无正常续战入口」（点关默认新局）+ 恢复路径 off-by-one（重复 startPrep 推波）+ 重开不清断点。**R3 已修**：首页显式「继续战斗」、选关命中断点弹 继续/重开 选择、resume 不重复 startPrep、restart 清断点且抑制 wave0 快照 | _r3test.mjs：checkpoint 含 RNG/计时器/earlyPaid/在途弹体；恢复 wave/gold/hp/time/kills 一致 |
| V2-06 间歇静默失败 | 触控全链路只读埋点 window.__lastTap（stageRect/坐标/命中盘/距离/action/rejectReason）；任何建造意图必有事件或 toast；待 tester 复现后读埋点定位 | main.js handleStageTap |
| V2-10 favicon 404 | 包内 favicon.png + link 声明 | 构建产物 |
| V2-07 升级价格 | 不改价：与批准首关契约一致（55/80/85/125 来自 units_v2.upgrade），难度以实际引擎普通资金验证（Node 回放 2★ win hp14） | replay.mjs |
| V2-09 塔耐久/减免 | 实现与文档对齐：engine.damage 保持 100/(100+max(armor-4pen,0))×(1-res/150)；塔 hp=140+60/lv、弩手 14dmg 已实测 towerDamaged/towerDown 路径；旧面板升级入口有守卫 | engine.js |

已测（Chromium 桌面模拟）：布局+触控、暂停/倍速/后台意图、断点恢复、敌射状态机、经济对账。
安全区（R3 起）：`--sa-top/bottom/left/right` 由 env() 定义，CSS 与 JS 同一取数链；测试注入同名变量即验证 HUD/底栏/stage 四边联动（证据 r3_injected_insets.png）。桌面 env 恒 0 属正常，真机 inset 待 tester 实测。
未测（需 tester 真机/容器）：iPhone Safari/WebView、Samsung Internet、真实 safe-area inset、WebGL 上下文恢复真机路径、27.6MiB 图集档内存、平台 WebView 容器。

## 8.5 R2 阶段交付（多关卡 + Boss + 降级渲染 + fidelity 覆盖）

- **构建**：`node game/v2/build.mjs --rev=r2` → `dist/refactor-v2-candidate-r2/<target>`（约 22MB web 起步）；R1 与基线目录受保护不覆盖。
- **多关卡**：`data/refactor_v2/level_01..20_*.json` 全部打包；主界面 20 关卡卡片（按 `content_manifest.levelUnlocks` 锁进度）；`main.js` 按关卡渲染对应区域图（court/red_sands/frost/jungle）+ 程序化道路（由道路路径点生成，不烧录进区域图）。
- **敌人标定按关卡缩放**：`data.js hpBaseFor(nodeId)` = 70 × (首关 总HP/预算 比) ÷ (本关 比)，夹取 [40,70]；N01 保持 70 不变（verifiedBaseline 冻结）。Boss 用 runtime_mechanics 的 hpMult 直乘 hpBase（不再乘波次）。
- **首 Boss**：N04 第 12 波 `boss_jalal`（撒兰·火油将军，P1 纵火/P2 召唤/P3 冲刺），事件 `bossIncoming/bossPhase/bossSkill/bossDown/bossDodge`；敌我 dodge/phase 机、攻城、环境钩子已入引擎。
- **降级渲染档**：URL `?lowfx=1` 切换 Canvas 精灵图集（`assets/fallback/`，弩手/枪兵/投石 Lv1-3 共 784 帧/8 方向/释放点），与 GLB 档共用同一 engine/事件/释放时序；存档 lowFx 仍只减粒子。缺图集单位显示占位旗标（如实缺项，不冒充）。映射：`main.js App.useSprites`。
- **fidelity override**：`assets/fidelity/` 按 `fidelity-overrides.json`（36 项）allowlist 打包（仅模型文件，无参考图/studio/文档）；`scene.js loadFidelityOverrides()` 按 `sourceBase+source/assetId/level/phase` 精确替换，保护 8 个动态 GLB 与立绘；ReleasePoint 解析移出 clip 分支（Lead 指出的 bug）。
- **Node 回放入口**：`node game/v2/scripts/replay.mjs --level=N [--seed=S]`，注入 level_NN 契约 + content/mechanics + 按关解锁单位 + Boss 定义；通用策略（铺塔→升3→提前波→英雄技）；返回 result/stats/事件流/towers。当前：N1 2★、N2 2★、N3 3★、N4 1★（普通资金通关，N4 含首 Boss）。

### R3 追加（tester a0s51vwkd0dug5tep9s33y6v + Lead 静态审查修正）

- **安全区**：见 V2-01/V2-05 行；`readInsets()`/`__gameTest.cssVar` 为测试缝。
- **英雄条压标签（P2）**：`#hero-bar` 移入 stage 内右下、限宽换行、按钮 ≥44px；rAF 渲染与引擎解锁状态同步（证据 r3_hero_bar_360.png）。
- **Boss 行为按 runtime_mechanics@1.2**（cc906cac…）：jalal dash+summon_light = periodic/10s/仅 P1（HP≥50%），进 P2 同 tick 停发并清调，P2 闪避+25%/速度×1.2；突进 1.4 格 × 4.5 = 6.3 单位（实测位移集合 [6.3]，boss_selftest.mjs）。spawn 即注册 P1（修 spawnDirect 未注册）。**撤回**此前「P1 纵火/P2 召唤/P3 冲刺」与「护卫波=第三 Boss 阶段」的说法；W12 护卫是普通波次。
- **攻击事件链补齐**：塔 release 现在恒定发 `attackRelease`（此前直射弹只发 shot，charge→release 审计断链 12/12 匹配，间隙 0.633s，0 同刻）。
- **精灵降级档全链**：27 组/4560 帧三清单合并；LRU 上限 10 组 + 换关 clearBattle（防 160MiB 全解码与跨关泄漏）；严格 f.x/f.y/f.px/f.py；动作内序号→全表映射；released 门闩仅接真实 attackCharge/attackRelease（Boss .40 刀锋/英雄 .32 松弦仅视觉，逻辑 .55 仍引擎）；Boss P1/P2 换图保 uid/脚点/时钟；英雄按 stationedTowerUid 驻守同步；弩神射 sprite lv1-3 ↔ GLB Lv4-6；缺图集单位仍占位旗标（缺项）。证据 r3_sprite_n01.png / r3_sprite_n04_boss.png。
- **卡名**：display_names 未收录模型 id 时走 game 侧中文兜底（data.js CN_FALLBACK），N01–N04 卡名完整。
- **数值口径**：首关总 HP 以包内 L01 重算为 11213（JS Math.round 逐敌），10684 不可复现；hpBase 按预算比缩放是**未批准提案**，N01 冻结 70 不变，待策划用冻结回放包标定。
- **R2 冻结回放包**：`dist/refactor-v2-replay-r2/`（自包含 src+@1.0 输入+全 hash 清单+run.mjs；`--r2-boss-compat` 复现 R2 实机 Boss 行为）。

### R4 追加（内容全量迁移，docs/23 对照）

- **11 兵种槽位全量**：v2_crossbow/sapper/drum（基线）+ v2_fire/v2_bolt（派生）+ **v2_rider 游骑哨[可移动]**（迁徙：换塔位+1.5s 停射+CD12s，泥沼×2）+ **v2_guard 长河步卫**（summon_block 召唤拦截，4 步卒 210hp/35 甲，5.5s 补员）+ v2_beast 火牛驯手（百分比反巨兽，6% MaxHP/s 共用上限）+ v2_siege 星塔炮组（碎盾×3+flat）+ v2_court 王庭税吏（击杀+28% 军饷光环）+ **v2_vassal 双鹰同盟营**（协防召唤+齐射+全场建造 9 折）。建造栏 11 槽横滑，按 levelUnlocks 逐关解锁。
- **18 转职分支**：Lv3 后塔面板二选一（A/B），数值=legacy 分支 lv4 段（active 6 支 mapsTo 实装单位 + future 12 支按 attackType 承载）；引擎 `upgrade(uid, branchId)` + 事件带 branch。
- **13 英雄**：专属主动技全部实装（者勒蔑箭雨/木华黎盾墙刷新/兀良合台显形烟障/郭侃破甲爆破/哲别斩杀/拔都冰墙/拖雷嘲讽/速不台奔袭/察合台律令/铁木全图号令/忽必烈百铳/旭烈兀火雨/凯霍斯鲁援军）；驻守光环按 heroStates+stationedTowerUid；英雄位 1→2（N04）→3（N10）；招募升星 +10%/星大招。
- **7 Boss 全阶段**（@1.2）：jalal（10s dash+summon 仅 P1，位移实测 6.3）、bahadur（9s 践踏+3% 回血/P2 狂暴）、baghdad（on_start 46× 护盾+11s 反制冻结/破盾召唤）、bela（16s 冰河增援/P2 圣光方阵）、hojo（水路线+18s 台风冻结 2 塔/半血 6 快船）、viet_java **双首领**（tran 水路潜行 10s/3s + raden 践踏减攻速）、baibars（12s 集结/P2 佯退 2.8 格+回血/P3 冲锋 1.85 格/s+40 甲 6s）。
- **7 环境参数化**：沙暴潜行（烽火台显形=beacon tag）、城墙掩体（前 40% 路段 -35%）、冰河封冻周期（-30% 捷径段，几何近似）、台风冻结塔、泥沼（骑射 -25%/迁徙 CD×2）、暗桩封位（10s 锁随机空塔位 6s）、峡谷伏击（Boss 佯退承载）。
- **多路线**（N07/N10 双道、N18 水陆）：引擎 routes[]，敌兵分流、Boss 按 routeGroup 走水路；渲染/触控/弹道全部按自身路线。
- **7 羁绊**：按在场 tags 自动激活（草原风暴双发/帝弓巨炮/钦察幕帘/丝路双市/漠上烽火/攻城协奏/长生天威仪），事件 synergy 列出。
- **养成系统**（主页「汗国经营」）：离线纳贡（2/h 上限 16h）/四大汗国科技树 12 项（马蹄银研究，mods 实装进引擎）/名将招募升星/分封（节点→名将，纳贡速率）/每日签到（连签加倍）/四货币入账（战斗结余 5%、首通、羁绊、Boss 首杀）。引擎 `opts.mods` 全链路生效。
- **fidelity 61 项**（batch04–07）按 manifest 精确匹配接入；FX 独立透明网格（狮影/刀光/齐射筒口）clone 材质默认隐藏，按 ultCast/bossPhase 事件窗口显隐。

### R4.1 追加（batch07/08 美术 + 地图配色 + 标定复核）

- **fidelity 61 项**（batch04–08，06c643c5…）：H10 hero_jelme / H09 hero_jebe 拉弓-松弦由随包 `jelme-draw.js` 纯函数驱动，只在真实 attackCharge/attackRelease 事件触发（Rotate 整模不算）；B04 boss_bela P1/P2 精确 phase 换图（P2 无 IceWall 骨，不依赖 visible 隐藏）；H13 hero_rum_sultan 号角随 Hand-1；E20/E23 接入（E23 蹲姿血条高度/行走出水列为复核项）。
- **低档替换层 HEAVY07**：`override-heavy-v2.json` 校验 supersedes 的 sha256/mapSha256 与 operation 后按原键 `enemy_khwarazm_heavy:1` 覆盖（Web Crypto 不可用时逐字节 SHA-256 回退）；旧三表/动态8/27图 hash 不变，唯一键总数不变；实测 overrideApplied 生效。
- **地域配色（用户候选）**：palettes08 按 level.id 对 N02–N20 区域图调色（tint RGB 保 alpha，独立副本缓存，换场释放；N01 冻结不调色），路面/水缘仍独立绘制后叠层；实测 N02 调色缓存命中、N01 为空。
- **标定复核（docs/26）**：P0 多路线/typhoon/8单位2设施已在此前 R4 实现并复跑（N07/N10/N18 非 NULL、spawn 无 NaN；N18 台风冻结事件入流）；N04 jalal 事件序列实测（spawn 1 / dash 位移 6.3 / summon t10 n3 / P2 t15 / 进 P2 无残留 / dodge 0.25 / speed×1.2）；同 seed GLB 与精灵档 kills/leaked/goldEarned/gold/wave 全等；LRU 换关 clearBattle 实测清零。
- **R4 冻结回放包**：`dist/refactor-v2-replay-r4/`（自包含 src+@1.2 输入+全 hash；`node scripts/run.mjs --level=N [--seed=S]`；R2 包保留不动）。

### R7 候选（三平台包 + r6 低档图集增量接口）

- **三平台候选**（R6 功能基线，独立目录不覆盖 v1 发布包）：
  - TapTap H5：`dist/refactor-v2-candidate-r7/taptap.zip`（根 index.html 审计包）+ `taptap-upload.zip`（changsheng-khanate/ 前缀上传包），各 471 文件/48.9MB。
  - 小红书小工具：`dist/refactor-v2-candidate-r7/xiaohongshu.zip`（139 文件/10.2MB，css 内联、根 index.html、强制精灵档、N01 起步、GLB 桩构建）。冒烟：精灵档生效、零 pageerror。**待用户**：创服平台模拟器 + Android/iOS 真机扫码验证（浏览器直运不可信）。
  - 抖音小站：`dist/refactor-v2-candidate-r7/douyin.zip`（472 文件 + openplay.json 骨架）。**降级方案**：复用 web 构建 + 单画布精灵档可跑；douyin-interact-bridge-cli 转换/校验/上传待授权（v1 有 platforms/douyin 适配可复用评估）。
  - web 主候选：`dist/refactor-v2-candidate-r7/web`（v2.js c25ce9ddad216009a6806086…）。
- **r6 低档图集增量接口**（美术已交付 assets/fallback 208 文件/index-r6.json）：units2d 按 `index-r6.json` 的 byLevel 映射在**进入该关时**合并对应 manifest-r6-NN 批次（append-unique 不覆盖 27 组/HEAVY07），LRU 10 组上限与换关 clearBattle 不变。实测 N19 进入时自动加载 3 个批次（27→42 组）。
- 平台合规声明：三 zip 均为候选包；小红书/抖音容器规范（CSP/文件数/首屏预算）已按基线自查（139/472 文件、根 index.html、资源全本地），TapTap 激励广告/自愿赞赏适配层未做（v1 有现成适配器可移植）。R6 冻结未动。

### R6 交付（r6 契约 + replay-r6 真消费 + batch09）

- **N20 r6 契约**（0db12ac288f2b7c5）：W14/15 42→29、W16/17 14→12/15→13；W18+baibars 不动。预算对账 kill 9259/bonus 2640/normal 15229/earlyMax 190/theoreticalMax 15419 逐笔一致。实测：参考策略撑到 W18，W14–W17 单波漏 ≤2（达标）；W18 终局败（数值/策略空间，未改规则）。
- **N19 r6**（3fd09d45，R5 双路线保持）：分线 stakeLock/潜行复验——tran route1+stealth_loop 10.8s 潜行 3s 窗、stakeLock 10s 节奏、敌兵分流 0:4/1:5。
- **replay-r6**（dist/refactor-v2-replay-r6/）：`--contract=r6` 真正消费 r6 契约（r6→r5→基线，修掉 R5 run.mjs 未消费修订输入问题）；manifest 记录 r6/r5 契约 hash（核对一致）；bundle 内 N1 base 3★/N19 r6 W12/N20 r6 W18 复跑通过。
- **batch09**（f7714576，67 项）：随包接入；F-03 回回炮 trebuchet09 pose(±.16rad,released) 事件驱动（charge 拉角/release 释放+0.5s 复位），仅 F-03 新骨（Stone/Boom/Ballast）模型启用，旧基线缺骨静默跳过不冒充；T-06 从 Vapour 取释放点（override releasePointLocal）。
- **多路线不回归**：N07 2★/N10 2★/N18 2★ 全通。
- R6 产物 dist/refactor-v2-candidate-r6/web（v2.js 22438747ce9f9ee4b4cbf72c…）。

### R6 候选（R5 冻结后的边界修复）

- **R5 冻结**：`dist/refactor-v2-candidate-r5/`（v2.js 075ef5a8…）+ `dist/refactor-v2-candidate-r5-frozen/` 只读快照 + `dist/refactor-v2-replay-r5-frozen/`；构建器保护列表已含。后续一律 R6 独立目录。
- **存档边界**：`loadSave` 对旧档/缺字段档按 DEFAULTS 合并补齐（progression/checkin 等），不丢已有进度；`settleTribute`/`dailyCheckin`/`modsFromSave` 全部安全初始化、缺失返回 0/不抛错。实测：无 progression 旧档重载后自动补齐且 progress.N01 保留、无异常。
- 产物 dist/refactor-v2-candidate-r6/web（v2.js a7a5760b94fec64c989eebe1…）。

### R5 候选（P0 热修复 + Boss 阶段机读规则 + r5 契约）

- **P0**：redrawGroundOnly 选中塔 `unitDefs()` 裸调用修复（见下）。
- **r5 契约接入**（策划 docs/26 §8）：N19 双路线（land 365.9u + water 170.8u，`routeGroups={land:0,water:1}`，W1–W14 轮转、W15 tran→water/raden→land 强制分派）；envContract stakeLock 10s/封 5s/near_water_towers 参数化 + tran 潜行 stealth_start/stealth_end 事件对。实测：tran route1+stealth_loop 10.8s 触发 3s 潜行窗、stakeLock 10s 节奏、敌兵双线分流。修复 spawn 路径漏注册 Boss P1 行为（spawnQueue→spawn 现在同样 _initBossBehaviors）。
- **N20 r5**：W8–W13 密度修订（数量×0.7/间隔×1.15）已入构建产物（工作区契约不动）。
- **预算对账**：N19 kill 7950 / bonus 1995 / normal 12765 逐笔一致；N20 kill 10230 / normal 16200 一致。
- **R5 回放**：N19 改进至 W12（原 W10），N20 W14（原 W14，密度修订后中盘漏怪 1-2/波达标，W14 6 漏为高压波）；两关未通关，判定为策略质量+数值待策划继续标定，未改规则数字。
- **replay-r5**：dist/refactor-v2-replay-r5/（r5 契约 hash 已核：N19 3fd09d45…/N20 dc69144d…，全文件 SHA256 manifest）。

### R5 候选（P0 热修复 + Boss 阶段机读规则）

- **P0 修复**：`redrawGroundOnly` 选中塔射程圈的 `unitDefs()` 裸调用（v2.1.1 改名遗留）改为 `b.units[...]` 并加空守卫；全库扫描无其它裸调用。证据：选中塔后 rAF 存活、模拟推进（截图 r5_p0_selected_tower.png）；N04 Boss 链在选中态下事件齐（dash 6.3/summon）。
- **baibars 三阶段按机读规则**：P1_ends_at=0.65 阈值、P2_oneShot（佯退 2.8 格+净化+回血 8% 同 tick）、P3_trigger='P2+3s'（进场即调 3s 定时器，speed_set 1.85/护甲+40 6s）。实测：P2 t5 佯退位移 12.6u+回血 626；P3 t8 冲锋（end speed 7.90 armorBoost 40）。修复伴随：`e.phase >= ph.phase` 防重入、阶段排序键、P1 不参与转换。
- 产物 dist/refactor-v2-candidate-r5/web（v2.js 15a77f105b4319bb8fb50775… / css fec410d5…）；R4/r4-frozen/r4.1 全部保护。

### R4.1 候选与冻结纪律

- **R4 冻结**：`dist/refactor-v2-candidate-r4/`（v2.js `cf616af353cbe6cf6a250fa0…` / v2.css `fec410d5861be08a3513d175…`）已停止原地改动，另存只读快照 `dist/refactor-v2-candidate-r4-frozen/`。后续修复一律输出 `dist/refactor-v2-candidate-r4.1/`（当前 v2.js `a2ec79c747edad2e8a199550…`）。构建器保护列表已加入 r2/r3/r4/r4-frozen/replay 包，拒绝覆盖。
- **levelUnlocks 消费链（P2-2）**：运行链路为 `content_manifest.levelUnlocks →（构建期 flatten）data/levels.json → App.levelList[i].unitsAvailable → unitDefsFor(unlockEntry) → Battle.units → 建造栏/引擎`；浏览器 bundle 以派生表消费故不含原 key。R4.1 起 renderBuildBar 每局与权威 levelUnlocks 对账，不一致 console.error。证据：N06 建造栏 6 卡与 v2_lv06.unitsAvailable 完全一致（match:true）。
- **R4 冻结回放包**：`dist/refactor-v2-replay-r4/`（自包含 src + @1.2 输入 + 全 SHA256 manifest；`node scripts/run.mjs --level=N`；R2 包不动）。

## 9. 已知限制

- 动态骨骼动画覆盖 5 模型（游哨/长枪/弩手/投石×3）；其余单位静态 GLB + 程序化微动效；fidelity override 36 项已按精确 assetId+level+phase 接入加载器（主/简双档按质量分层取一），但尚未对全部 36 项做逐屏验收。
- 20 关全部可构建加载，但平衡验收仅 N01–N04（Node 回放 + 浏览器冒烟）；N05–N20 未逐个验收，且 10 兵种全槽位/18 转职/2 设施/13 英雄/7 Boss 全阶段/7 环境机制/6 养成仍属缺项。
- 三平台候选目录可分别构建（web/xhs/douyin/taptap），平台容器合规未实施。
- 降级图集 N01–N04 覆盖 27 组；N05+ 单位无图集，降级档显示占位旗标（缺项，非最终形态）。
- 真机（iPhone/Samsung）与 27.6MiB 图集档内存实测未做；Boss 阶段推进演出（P2/P3 技能视觉）浏览器冒烟覆盖有限。
- 回放接口：浏览器 `__gameTest` + Node `game/v2/scripts/replay.mjs`（同一 engine.js、种子确定）；策划侧 replayInterface 期望可经 Lead 对齐后使用。
