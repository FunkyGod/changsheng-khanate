# 平台适配说明

- `douyin/`：抖音小站 CLI 兼容工程（Three.js r160 本地 vendor、Feed/详情分离：`scenes/feed.js` + `scenes/detail.js`、`openplay.json` 自绘详情入口、`dy` SDK、单画布 Canvas 2D HUD + Three 3D 沙盘）。
  - 详情战斗核心由 `game/src/douyin-entry.js` 经 esbuild 打包为 `engine.js`（与网页版共用 BattleEngine）。
  - 校验：`douyin-interact-bridge-cli check platforms/douyin --json`
  - 预览：`douyin-interact-bridge-cli preview platforms/douyin --json --no-open --port 0 --selftest-browser auto --scene feed`
  - 详情冷启动：`--scene detail`
  - 操作验收：`--actions tests/dy_actions_gameplay.json --evidence tests/douyin_actions_full`
  - 打包：`douyin-interact-bridge-cli pack platforms/douyin --json`（产物已复制到 `dist/douyin/changsheng_khanate_douyin.zip`）
- `douyin-v2/`：v2.1（R20）抖音小站单画布移植版（当前用于抖音投稿的新工程）。
  - 复用 `game/v2/src` 的引擎/数据/关卡契约（`lib/` 副本），渲染换成一块 Canvas 2D：程序化棋子 + 自绘命中区，不含 GLB/精灵图集；20 关、波次、塔/转职/羁绊、英雄大招、环境、经济、断点续战、结算全部保留，招募/科技/分封/签到等外围养成未移植。
  - 容器适配：不用 `clip` / `CanvasGradient` / `isPointInPath`；`dy.deferFeedReady` 首帧就绪、`dy.loadArchive/saveArchive` 云存档、`dy.watchSafeArea` 安全区。
  - 校验/自检/打包/上传命令见 `platforms/douyin-v2/README.md`；双 DPR 用例在 `platforms/douyin-v2/tests/douyin_actions_v2.json`。
  - 发布记录与回执：`docs/PUBLISHING.md` §4b、`docs/receipts/2026-12-31-douyin-v2.md`。
- 小红书离线 zip：由 `game/dist/xhs-build`（`node build.mjs --target=xhs --skip-assets`）平铺压缩得到，根目录 `index.html`，无 GLB/fetch/外链；见 `dist/xiaohongshu/`。
- TapTap H5：`dist/web` 剔除 `.md/.map` 后压缩，见 `dist/taptap/`。
