# QA 计划 — 《长生天之弓：汗国纪元》成品测试

> 角色：测试 / QA（不修改 `game/` 产品代码，只维护 `tests/` 与测试工具；缺陷统一报 Lead）
> 权威依据：`docs/16_成品实现约定.md`、`docs/08_MVP垂直切片与平台合规对照.md`、`docs/09_国内小程序平台专项策划.md`、`docs/10_引擎与数据工程规范.md`，数值以 `data/game_balance_config.json` / `data/waves_20_nodes.json` 为准。

## 1. 测试目标与用户要求

- 竖屏手机小游戏（360×640 / 390×844 / 430×932 及更长屏），触摸可玩，单手热区 ≥44px，无横向滚动。
- **全部 20 关**可进入、7 张 16×9 地图/262 波、Boss/英雄/塔/敌人/建模与设定一致且显示名准确演义化。
- 7 大系统闭环：主界面/世界地图、战斗（建塔/升级/转职/出售/移塔/目标选择/英雄大招/倍速/暂停/环境/Boss/三星结算）、养成（四货币/离线纳贡/版图加成/招募/英雄养成/分封转生天赋）、无尽、图鉴、日常/签到、设置。
- 本地存档 + 每波断点续战；离线可运行，无 console error，首屏与包体满足预算。
- 三平台兼容：TapTap H5 / 抖音小站 / 小红书小工具离线 zip；**只做本地审计/自检，不登录、不上传、不发布。**

## 2. 测试环境与工具

| 项 | 值 |
| --- | --- |
| Node | v22.13.0（`tests/package.json`：`playwright-core`、`esbuild`、`acorn`） |
| Chromium | `<Chrome 可执行文件路径，CHROME_PATH 可覆盖>`（`CHROME_PATH` 可覆盖） |
| Python | 3.13.1（`tools/verify_balance.py`、zip 审计/解包辅助） |
| 静态服务 | `tests/scripts/lib/static-server.mjs`（本地 HTTP、正确 MIME、Range、SPA 回退、禁缓存） |
| 报告 | `tests/reports/qa_latest.json`、`tests/QA_REPORT.md`、`tests/screenshots/<run>/` |
| 平台工具 | `audit_artifact.py`（minitool skill）、`douyin-interact-bridge-cli 1.3.1`、`redapp` 仅登记不登录 |

### 运行命令

```bash
cd game_MongolEmpire
node tests/scripts/run_all.mjs --phase data        # 数据/资产校验
node tests/scripts/run_all.mjs --phase e2e         # 构建出现后：smoke/layout/offline/models/perf/functional
node tests/scripts/run_all.mjs --phase platform    # 三平台包审计
node tests/scripts/run_all.mjs --phase all         # 全量 + 汇总报告
# 指定构建目录：
node tests/scripts/run_all.mjs --phase e2e --root dist/web
# 单测：
node tests/scripts/validate_data.mjs
python tools/verify_balance.py
```

## 3. 阶段一：数据与规则层自动化校验

脚本：`tests/scripts/validate_data.mjs`（当前 624 项断言，全部 PASS，覆盖如下）：

1. **基础常量**：16×9 网格、大帐 20 血、升级费用曲线 1.00/0.85/1.25/2.20/3.10/4.40 × C1、出售 75%/70%、洗点 80%、迁徙 12s/停射 1.5s、提前开波 2.5G/s、暴击/减速/Boss 百分比伤害钳制、军令 8→14。
2. **防御塔**：9 基础塔（Lv1–3）+ 18 转职分支（Lv4–6，A/B 各一）唯一 ID、attackType/damageType 合法、range/interval 合法、3 座 `[可移动]` 终阶塔；烽火台 Lv1–2/显形/反沙暴/不占军令、罗姆附庸营 Lv1–3/N11 解锁。
3. **英雄/敌人/Boss/阵营/羁绊**：13 英雄（SSR4/SR5/R4，CD/大招字段，五星命运，MVP 成吉思汗/速不台/郭侃 CD 42/38/30）、26 敌人（全部在波次出现）、7 Boss 与节点映射、5 阵营、7 羁绊。
4. **地图拓扑**：解析 `docs/05` 7 张 16×9 ASCII 图 → 校验 `T/H/M/B` 塔位计数、`S/E` 坐标、BFS 路长（含西亚城墙 18/17、东欧冰封捷径 24/18、神风海路 15/陆路 21、艾因贾鲁 32/37.6、N11 折扣位 `T(11,6)`）。
5. **20 节点 / 262 波**：节点 ID 连续、字段与波次表一致、尾波 Boss 唯一；**逐波独立重算** `hpScale` / `goldScale` / `killGold` / `waveBonus` / `totalWaveHp` / `cumGoldBefore/After` 与数据文件比对；全部 262 波公式与金币连续性。
6. **权威锚点**：N04 开局 500G、W12 前 2732G、总 3052G、W12 `hpScale=3.243`/`goldScale=0.661`、`boss_jalal` HP=17458/护甲 60/炼抗 25/移速 1.05/扣血 6、12 波；docs/09 `miniGame` 包体/性能/会话/广告点位/离线 12h/天赋 8 项。
7. **i18n 合规**：`data/i18n/display_names.zhCN.json` 已交付并通过：覆盖 20 节点/7 地图/7 Boss/13 英雄/9 塔/18 分支/26 敌人/2 设施/5 阵营，显示名与 docs/08 对照一致；敏感词扫描（屠杀/焚城/掠夺/神风/宗教词/真实人名/真实地名）0 命中。**后续需在构建产物运行期再次验证 DisplayName 走 i18n 覆盖（`names.js` 内置回退名与 i18n 有差异，如“怯薛军弓营 vs 怯羽弓营”“撒兰镖骑 vs 沙海镖骑”，构建必须加载外部映射表）。**
8. **资产模型**：`tests/scripts/validate_assets.mjs` —— `assets/models/manifest.json` 出现后校验全部 GLB 覆盖（27 基础塔阶 + 54 转职阶 + 5 设施 + 13 英雄 + 26 敌人 + 7 Boss 阶段/双首领拆分）、glTF2 文件头/长度、无外链资源、tris 预算（常规 800/终阶·Boss 1500/设施 900）、总体积 ≤12MB。当前 `PENDING`（美术建模进行中）。

## 4. 阶段二：E2E 测试矩阵（首版构建出现后执行）

### 4.1 通用/冒烟（每次构建必跑，P0）

| ID | 用例 | 视口/环境 | 判定 |
| --- | --- | --- | --- |
| SM-01 | 首屏启动到可交互 | 390×844 | ≤15s 就绪；启动耗时≤3.0s（>5s FAIL，3–5s WARN 待真机） |
| SM-02 | 无 console.error / pageerror / 同源 4xx·5xx | 全 | 0 容忍（FAIL） |
| SM-03 | 主界面渲染非白屏、canvas 有效、标题/中文 lang | 390×844 | 截图像素/尺寸检查 |
| LY-01 | 三视口 360×640 / 390×844 / 430×932 无横向滚动 | 三视口 | overflow ≤1px |
| LY-02 | viewport meta `width=device-width` + `viewport-fit=cover` | 三视口 | 存在且正确 |
| LY-03 | 可交互元素触摸热区 ≥44×44px | 三视口 | 主操作 0 违规；逐项列坐标 |
| OF-01 | 断外网/拦截外部请求仍可启动运行 | 390×844 | 运行期 0 外网请求 |
| OF-02 | 包内静态无外链 URL | 构建目录 | 0 外链 |
| MD-01 | WebGL 上下文可用、GLB 请求全部 200、content-type 合理 | 390×844 | 模型接入后 0 失败 |
| MD-02 | 模型未到位时回退原画可正常显示 | 390×844 | 不报错、不空白 |
| PF-01 | 总包体 ≤30MB、首包 ≤5MB、音频 ≤8MB | 构建目录 | 超限 FAIL |
| PF-02 | headless rAF FPS 采样（参考，不作真机结论） | 390×844 | 记录 fps/p50/p95 |

### 4.2 功能流程（P0/P1，依据构建 DOM 与 `window.__gameTest` 适配）

> 约定：`window.__gameTest` 至少提供 `isReady()` 与状态查询；建议暴露加速/跳波/直接布防/查询状态接口（docs/16 §3.9），测试优先通过接口造场景、再用真实触摸验证关键交互。

| ID | 模块 | 用例与断言 |
| --- | --- | --- |
| WM-01 | 世界地图 | 20 节点全部可见/可滚动，演义化名称与 i18n 一致；N1 解锁、后续按通关链解锁；显示星级/永久版图加成；无真实历史名/敏感词 |
| BT-01 | 进入战斗 | 选 N04 进入，开局金币=500，12 波，波次计数 W1/12，大帐 20 血，暂停/倍速控件存在 |
| BT-02 | 建塔 | 触摸塔位 T/H/M/B：普通塔限 T/H/M、烽火台限 B、军令占用正确；拖动/点选建塔；费用按 C1 扣金 |
| BT-03 | 升级 | Lv1→6 逐级费用符合 `C1×[1,0.85,1.25,2.2,3.1,4.4]`；Lv4 触发 A/B 转职二选一，分支后数值变化 |
| BT-04 | 转职/洗点 | Lv4 选 A/B 生效；备战间隙洗点返还转职及后续投入 80%，回到 Lv3 可重选 |
| BT-05 | 出售 | Lv1–3 返还 75%、Lv4–6 返还 70%；驻守英雄自动撤回大帐 |
| BT-06 | 移塔 | 3 座可移动终阶塔（曼古歹/复合弓骑/镖骑）拖动迁移；12s CD、1.5s 停射；M 营地攻速 +12%/CD −3s |
| BT-07 | 目标选择 | 五种选择器切换生效，索敌行为变化可复现（First/Last/Strongest/Fastest/Cluster） |
| BT-08 | 开波/倍速/暂停 | 开波、提前开波奖励 2.5G/s 入账；1×/2×/3× 切换；暂停冻结逻辑、恢复继续；Boss 波规则按 docs |
| BT-09 | 英雄 | 13 英雄驻守列表/上阵 3 槽；光环生效；大招 CD（42/38/30 等）与手动/自动释放；大招伤害/控制生效；Boss 波控递减 |
| BT-10 | 环境 | N04 沙暴（28s 周期 8s，范围−30%/命中−15%）；烽火台显形+反沙暴；其余 6 地图环境按 docs |
| BT-11 | 敌人/状态 | 26 敌人可出场；灼烧/流血/破甲/减速/击退/致盲/显形/恐惧/眩晕/嘲讽等状态与 7 步伤害公式抽查（护甲/抗性/暴击/闪避/护盾/真伤/百分比上限） |
| BT-12 | Boss | 7 Boss 入场、多阶段转换（boss_jalal <50% 闪避+25%/移速+20%，控递减）、双首领拆分、拜巴尔斯假退冲锋 |
| BT-13 | 结算 | 1 星通关 / 2 星生命 ≥10 / 3 星生命 =20；结算面板展示击杀/金币/星级/奖励；失败与重开 |
| BT-14 | 全 20 关 | 每节点波次数据加载（总 262 波）与地图匹配；N7/N10/N16/N18/N19/N20 Boss 节点可进入；地图塔位无越界/重叠 |
| SV-01 | 存档/续战 | 每波结束写 `pendingBattleSnapshot`（金币/阵容/已扣血/英雄 CD/环境相位）；刷新后从当前波开局恢复一致；通关/放弃清除；损坏存档回退/新档 |
| MT-01 | 养成/招募 | 四货币显示与扣除；招募单抽 120/十连 1080、概率与 75 硬保底/10 SR 保底公示；英雄升级/升星消耗；离线纳贡 12h/75% 领取；版图永久加成 |
| MT-02 | 分封天赋 | 转生条件/印记计算/天赋 8 项购买与效果生效；不可逆/重置保护 |
| EN-01 | 无尽模式 | 入口条件（任意战区三星）；波次≥5 Boss 轮换；疲劳每 10 波 −2% 上限 −30%；奖励结算 |
| CX-01 | 图鉴 | 塔/英雄/敌人/Boss/技能条目数与数据一致；显示名全部演义化且无敏感词 |
| ST-01 | 设置 | BGM/SFX 开关与音量持久化；倍速默认 2×；无自由文本输入；本地存档重置/清理确认 |
| CD-01 | 显示名运行期 | 抓取页面可见文本 + `DisplayName` 抽查：与 `data/i18n/display_names.zhCN.json` 一致；`names.js` 回退不被错误展示 |

### 4.3 多视口 / 触摸专项

- 3 个指定视口均跑冒烟 + 布局 + 截图；横屏/平板仅记录不阻断。
- 所有关键流程使用 `touchscreen.tap` / CDP touch 拖拽，不以鼠标 hover 为前置条件；触摸热区、拖动建塔/移塔、滚动列表用真实触摸事件。
- 安全区：检查 `viewport-fit=cover`、`env(safe-area-inset-*)`/`--safe-area-inset-*` 使用；不在刘海/底部手势区放关键按钮。

### 4.4 性能与资源预算

- 包体：总量 ≤30MB、首包（index + 直引资源）≤5MB、音频 ≤8MB、GLB/manifest ≤12MB（docs/16）。
- 运行：启动可交互 ≤3.0s（中端机目标；headless 本地仅参考）；战斗 2× 默认；帧率目标 60 / 底线 30（真机未实测，报告明确标注）；draw call ≤60、同屏单位 ≤120（开发提供计数接口时验证）。
- 模型：`assets/models/manifest.json` 覆盖率、glTF2 文件头、无外链、面数预算、总大小；运行期检查 `.glb` 请求 200 与 WebGL 无报错。
- 低端降级：检查 DPR 上限、低端降特效不降逻辑帧、context lost 兜底（代码审查 + 模拟）。

### 4.5 平台兼容包验证（仅本地，不登录/不上传/不发布）

| 平台 | 脚本 | 检查项 |
| --- | --- | --- |
| 小红书小工具 | `tests/platform/audit_xhs.mjs` + bundled `audit_artifact.py` | zip 根 index.html、禁止文件/类型、CSP（无内联脚本/行内事件/module/外链）、禁用 API（fetch/XHR/Worker/WASM/eval/WebSocket 等）、ES2017 语法（acorn script）、CSS 资源、Base64 大小；**zIP 硬限 10 MiB**（Skill 规范；项目 docs/09 总量 30MB，冲突时以 10 MiB 为准） |
| 抖音小站 | `tests/platform/audit_douyin.mjs` | `douyin-interact-bridge-cli version/check/pack/preview --no-open --selftest-browser`；解析 JSON 错误/警告；产物体积与 sha256；预览如要求登录则停在未验证 |
| TapTap H5 | `tests/platform/audit_taptap.mjs` | `dist/taptap/*.zip` 或目录：根 index.html、≤30MB、无外链/缺资源/开发文件、包体构成；可解包后用 E2E 冒烟复测 |

**已知规范冲突/风险（提前告知开发）**：
1. 小红书小工具 zip 上传硬限 **10 MiB**（minitool skill `audit_artifact.py`），而 docs/09 写总量 ≤30MB；小工具包必须按 ≤10 MiB 控制（建议 ≤2 MiB 目标）。
2. 小红书容器禁止 `fetch`/`XMLHttpRequest`、WASM（**Draco 解压依赖 WASM 不可用**）、Worker、内联脚本、`type="module"`、`eval`/`new Function`；GLB 若走 `fetch` 或 Draco 压缩会直接失效，需内嵌/经典脚本或非 Draco GLB 方案，且资源需本地打包。
3. Skill `zip-artifact-spec §2` 类型表未列音频（mp3/ogg 等），但 `device-capabilities` 允许包内 `<audio>`；含音频包需在模拟器/真机确认，审计先记 WARN。
4. 小工具存储按在线文档规则为准（本地基线未提供持久化保证），存档需在线文档/模拟器验证；本仓库未访问在线文档，标记“在线能力未核验”。
5. 在线文档能力核验与真机性能均**未验证**（离线本地审计不替代平台模拟器/Android/iOS 真机）。

## 5. 缺陷分级与汇报流程

| 级别 | 定义 | 示例 | 目标 |
| --- | --- | --- | --- |
| P0 阻塞 | 白屏/崩溃/无法进入关卡/存档丢失/无法运行 | console error、黑屏、无触摸响应 | 立即停测报 Lead |
| P1 严重 | 核心玩法/数值/合规错误 | 波次错误、Boss 不出、费用/返还错误、敏感词泄漏、平台包被拒 | 当轮修复 |
| P2 一般 | 体验/显示/次要功能异常 | 热区不足、布局溢出、文本截断、音效未播 | 交付前修 |
| P3 建议 | 优化项/非阻塞 | 加载动画、提示文案 | 记录跟进 |

- 缺陷报告字段：ID / 级别 / 环境(视口、构建时间) / 复现步骤 / 期望 / 实际 / 证据（截图路径、日志、console、请求）/ 首次发现构建 / 状态。
- 每轮修复后回归：全量 data 校验 + 冒烟 + 受影响用例 + 前轮全部 FAIL 清单；更新 `tests/QA_REPORT.md` 与 `tests/reports/defects.md`。
- 构建流转：发现 `dist/web/index.html` 出现（或 `game/dist/web/`）→ 立即跑 `--phase e2e` 冒烟并保存截图/console → 按优先级报 Lead → 每轮构建复跑。

## 6. 准入门禁与交付条件

**开始实测门禁**：`dist/web/index.html` 存在、静态服务可起、首屏无 P0。

**交付放行（Exit Criteria）**：
- 数据校验 0 FAIL（含 i18n 覆盖/敏感词）。
- 三视口冒烟/布局 0 FAIL；无 console error/pageerror、0 外网请求。
- 全部 20 关入口与代表战斗流程（N04 + 至少 6 个 Boss 节点）通过；核心塔/英雄/存档/E2E 用例 0 P0/P1。
- 全部 7 Boss、26 敌人、13 英雄、9 塔 × Lv1–6 + 18 分支在游戏内可验证（或由测试接口 + 数据驱动覆盖）。
- 三平台包审计通过（或明确记录不可在本地验证项与用户待办）；小红书 zip ≤10MiB。
- `tests/QA_REPORT.md` 最新一轮 0 FAIL；所有 WARN/PENDING 已说明原因与责任方。

## 7. 历史状态（首轮交付，2026-12-28；不代表当前构建）

- 数据校验：`tests/scripts/validate_data.mjs` 624 项 PASS / 0 FAIL；`python tools/verify_balance.py` 通过。
- i18n：`data/i18n/display_names.zhCN.json` 已出现并通过覆盖/敏感词校验（注意运行期需加载覆盖，`names.js` 回退名存在文本差异）。
- 资产模型：`assets/models/manifest.json` 尚未出现 → PENDING；`assets/models/towers` 已开始交付文件。
- 首版 Web 构建：`dist/web/` 尚未出现 → E2E/平台包全部 PENDING（骨架就绪，待构建自动执行）。
- E2E 自动化骨架：`tests/e2e/lib/harness.mjs`、`tests/e2e/suites/core.mjs`（smoke/layout/offline/models/perf）、`tests/e2e/suites/functional.mjs`（23 项功能用例清单，待首版 DOM/`__gameTest` 适配）。
- 平台审计骨架：`tests/platform/audit_xhs.mjs`、`audit_douyin.mjs`、`audit_taptap.mjs`。本机抖音小站CLI 1.3.1 已确认可用；小红书/抖音/TapTap 包均尚未生成。

## 8. 第3轮深度审查（2026-12-29）

以 tests/AUDIT_ROUND3.md 与 reports/round3_conclusion.json 为本轮结论，保留每轮构建 hash。

- audit/audit_nodes20.mjs：逐波模拟262波，不再以跳到尾波代替全关；满养成自动布防验证进关、阶段、环境、结算、存档、解锁链。
- audit/audit_scene_fx.mjs：七地图、143个模型实际解码、八类真实攻击事件、独立标记的粒子压力、暂停冻结、lowFx、四视口战斗性能。
- audit/audit_boss_hero.mjs：Boss全部17个阶段模型与驻守英雄视图数量；入场结束后测量，防止把0.42倍入场缩放误判为体积过小。
- audit/audit_repros.mjs：冰冻/海面/雨林崩溃回归与360px后五节点触摸拦截、滚动上限、上滑复测。
- audit/audit_ui_maps.mjs：四视口几何与44px热区；模态层开启时仅检查该层，过滤背景正常被盖住和按钮边框造成的误报。
- audit/audit_current_smoke.mjs：新构建四视口关键回归，记录测试前后hash；make_round3_report.mjs汇总本轮证据。

只改 tests/；平台包与真机验证需要按各自的新包hash独立验收，不继承旧轮通过状态。
