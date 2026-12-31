# 抖音小站单画布版（v2.1 / R20 移植）

《长生天之弓：汗国纪元》在抖音小站容器里的单画布轻量版。玩法、关卡契约与数值直接来自 `game/v2`（R20 成品源码），渲染与交互换成容器可用的一块屏幕画布。

## 1. 为什么是单画布 + 程序化棋子

抖音小站容器只显示一块画布，DOM 文字/按钮既不显示也点不到；`clip`、`isPointInPath`、多块屏幕画布同样被容器策略过滤。因此本工程：

- 入口 `index.html` 只有一块 `<canvas>`，没有任何可见 DOM 控件；
- 所有界面（信息流首屏、舆图、战斗 HUD、建造栏、塔面板、名将大招、暂停、结算）都用 Canvas 2D 绘制，交互用自绘命中区；
- 不引入 Three.js / GLB / 精灵图集（包体与首屏都按容器预算裁剪），棋子用程序化图形 + 阵营色 + 字形；
- 不使用 `clip`：贴图裁切改成 `drawImage` 源矩形；不使用 `CanvasGradient`（原生 2D 的渐变会继承上一次填充透明度），渐变一律用带状纯色。

## 2. 目录

```
platforms/douyin-v2/
  index.html                 单画布入口 + dy SDK
  openplay.json              detailEntry=scenes/detail.js（模块脚本动态导入详情分包）
  main.js                    启动层：dy 云存档 → 存储适配层 → 动态加载 app.js
  app.js                     画布外壳：多 DPR、安全区、Feed/详情路由、输入、首屏就绪
  ui-kit.js                  roundRect / 带状渐变 / 纯色分层（避开平台口头限制）
  scenes/feed.js             Feed 首屏（标题、进度、出征入口）
  scenes/detail.js           详情：舆图选关 + 战斗 + 塔面板 + 结算 + 断点续战
  lib/{engine,data,path,save}.js   R20 引擎/数据层原样复用（save.js 仅把 localStorage 换成可注入存储）
  data/                      20 关契约、balance_ref、content_manifest、display_names、runtime_mechanics
  assets/art、assets/regions 780px JPEG 底图（R20 烘焙图缩放后使用）
  fonts/                     NotoSansSC 子集（宿主字体不可用时兜底）
  tests/douyin_actions_v2.json  双 DPR 无头自检用例（Feed→详情→建造→开波→倍速→返回再进）
```

## 3. 玩法与输入

- 舆图：3 列卡片列出 20 关，按上一关通关解锁；有断点时顶部出现「继续战斗」。
- 战斗：点兵种卡 → 点路边 `+` 建造；点塔开面板（升级 / 转职 A·B / 出售）；名将入场后底栏出现大招按钮；`提前出兵` 拿提前开波奖励；右上角切 1×/2×/3× 与暂停。
- 每波清完或布防开始时自动写断点；胜利写进度（星级、最佳城防），进度与设置经 `dy.saveArchive` 存云档。
- 首屏：`dy.deferFeedReady()` 后第一帧 Feed 画完即 `ready()`，随即空闲预取详情分包。

## 4. 已核验

| 项 | 结果 |
| --- | --- |
| `check` | ok，0 error；1 条非阻断 warning（`perf.three-lifecycle-pause-no-resume`，静态启发式：本工程在生命周期回调里恢复绘制，未取消 rAF） |
| `preview` 双 DPR 操作用例 | `--dpr both` 9 步全 passed，`pageerror=0`，DPR1/DPR2 布局差异 `mean_diff ≤ 0.0017`、`dpr_layout_mismatch=false` |
| Feed / 详情冷启动 | `--scene feed`、`--scene detail` 均 `startup=passed`、`stability=passed` |
| `pack` | 46 文件；主包压缩 968,298 B（< 4 MiB）；分包 detail 27,049 B；无分包超限 |
| 上传 | task `7725365241399511851`，app `tt92ece4510dc2074d21`，包 1,002,936 B / sha256 `f0608b3f8a1b9d564ec35e45f5424654f3016d864d928848f7de42f29e704bdb`，平台处理成功（stage 3）、首屏样式审核 stage 3 通过 |
| 引擎回归（Node，无 DOM） | 首关用「P01/P03 连弩 + P02 投石 + P05/P06 连弩」策略 + 大招，跑通 8 波胜利（城防 14/20，17 次大招），20 关契约全部可加载 |

未验证项：真机（安全区、手势、GPU 出画、性能）、20 关逐关人工试玩（本轮只做首关全流程 + 全关卡加载）、原网页版的招募/科技/分封/签到等外围养成（本版不含）。

## 5. 范围与差异（如实）

保留：20 关契约与波次、塔/转职/羁绊/英雄大招/环境机制、经济与提前出兵、断点续战、云存档、结算星级。

裁剪：网页版的 GLB 建模与精灵图集改成程序化棋子；招募/科技树/分封/签到/名将图鉴等外围 UI 未移植；无背景音乐（宿主限制下不做运行时合成音频）。

## 6. 重新构建与自检

```bash
douyin-interact-bridge-cli check platforms/douyin-v2 --json
douyin-interact-bridge-cli pack  platforms/douyin-v2 --json
douyin-interact-bridge-cli preview platforms/douyin-v2 --json --no-open --port 0 \
  --selftest-browser auto --actions platforms/douyin-v2/tests/douyin_actions_v2.json \
  --evidence <证据目录> --dpr both
```

上传（用户明确要求时）：

```bash
douyin-interact-bridge-cli upload platforms/douyin-v2 --new --title "长生天之弓：汗国纪元" \
  --cover <900x1200 封面> --first-screen <同版 Feed 首屏截图> --json
```
