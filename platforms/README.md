# 平台适配说明

- `douyin/`：抖音小站 CLI 兼容工程（Three.js r160 本地 vendor、Feed/详情分离：`scenes/feed.js` + `scenes/detail.js`、`openplay.json` 自绘详情入口、`dy` SDK、单画布 Canvas 2D HUD + Three 3D 沙盘）。
  - 详情战斗核心由 `game/src/douyin-entry.js` 经 esbuild 打包为 `engine.js`（与网页版共用 BattleEngine）。
  - 校验：`douyin-interact-bridge-cli check platforms/douyin --json`
  - 预览：`douyin-interact-bridge-cli preview platforms/douyin --json --no-open --port 0 --selftest-browser auto --scene feed`
  - 详情冷启动：`--scene detail`
  - 操作验收：`--actions tests/dy_actions_gameplay.json --evidence tests/douyin_actions_full`
  - 打包：`douyin-interact-bridge-cli pack platforms/douyin --json`（产物已复制到 `dist/douyin/changsheng_khanate_douyin.zip`）
- 小红书离线 zip：由 `game/dist/xhs-build`（`node build.mjs --target=xhs --skip-assets`）平铺压缩得到，根目录 `index.html`，无 GLB/fetch/外链；见 `dist/xiaohongshu/`。
- TapTap H5：`dist/web` 剔除 `.md/.map` 后压缩，见 `dist/taptap/`。
