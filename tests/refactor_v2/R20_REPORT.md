# R20 验收报告（2026-12-31）

## 构建与校验

- 源码：`game/v2`（合入 `assets/refactor_v2/review/ui-clarity/clarity.patch`，SHA256 `73e81418c17d1518e5cf16f2c90aaec1776901939c13d5df1b008700ae057b7b`；并修复 `onBattleEnd` 按当前关写进度）
- 构建：`node game/v2/build.mjs --out=dist/refactor-v2-candidate-r20 --optimize-pack`
- Web 产物：`dist/refactor-v2-candidate-r20/web`，29.77 MB
  - `assets/v2.js` SHA256 `8615c91d558c02858433fd3721302bdcf358ba212c89cc88697ca4120b0c82a9`
  - `assets/v2.css` SHA256 `198fb05152e38d99220368befd335d702cee34ea588944359655ba394a1ac987`
  - `index.html` SHA256 `f13c1c980e6e4779925335e67198f457063fc04c52dcb8bb3a27cd03b9ccdc59`
- 平台包：
  - `taptap.zip` 15.46 MB / 405 文件，SHA256 `addd652cce1ed70f05bb06078ab866729f07645c51bf10b01d3ca83f66b3d7be`
  - `taptap-upload.zip` 15.48 MB / 405 文件，SHA256 `3e5ec8c076fc34c1a6b2ef619eaccdca8460b4e894eff2f7185c4ec06e60adab`
  - `xhs.zip` 2.88 MB / 34 文件，SHA256 `1259346e0a2bccbeff7ad3d60a95f43cd8c74698cfcb24d35ad0b1ba74ddda54`
  - `douyin.zip` 15.47 MB / 408 文件，SHA256 `7de24515009fc6161fad06213aa2c5de72e11412f4de0ca523510f031ee6fa65`

## 自动化验收（全 PASS）

命令：`node game/v2/scripts/_r20test.mjs`

| 项 | 结果 | 证据 |
| --- | --- | --- |
| 5 视口布局 | PASS | 360×640/360×800/390×844/412×915/430×932：教学条位于底栏、3 张建造卡完整可见 |
| 390×844 交互 | PASS | 选卡→塔位建塔→升级 Lv3→转职中文按钮（神射手·重弓/曼古歹·游骑）→转职生效；面板无溢出 |
| GLB 前景层 | PASS | `#unit-fx` 在 WebGL 画布之后；战斗中非透明像素 470（血条/弹道实际绘制） |
| 波次横幅 | PASS | 位于 `#bottom-info #banner` 底栏提示区，不遮战场 |
| 结算文本 | PASS | 无 `NaN/undefined`；提前出兵上限读 `earlyRewardMaxAll` |
| 关卡进度存档 | PASS | N01 胜利写 `N01`；N02 胜利写 `N02` 且不误写 `N01` |
| 地域地图与道路 | PASS | N02/N04/N16/N19 地形调色表加载；道路采样 34/34、26/26、26/26、52/52 |
| 低画质档 | PASS | `?lowfx=1` 强制精灵档，`spriteUnits.draw` 生效 |
| 游骑哨迁徙 | PASS | N06 迁徙到空塔位成功（P04） |
| 20 关巡测 | PASS | N01–N20 逐关进入/建塔/开波无异常；多路线关 N07/N10 3 路、N18/N19 2 路 |
| 运行错误 | PASS | 全流程 0 pageerror、0 404 |

## 平台审计

- TapTap 激励广告本地模拟（`tests/refactor_v2/r20_audit_taptap_ads.json`）：**18 PASS / 0 FAIL**
- 平台静态+运行（`tests/refactor_v2/r20_platform_audit.json`）：
  - XHS：根 index、无 import/export、无 fetch、无 inset 简写、clarity.css + roster-extra.png 在包、18 fallback PNG；启动/建塔/开波成功、0 pageerror、0 外网请求
  - TapTap：启动/建塔/开波成功、0 pageerror、0 外网请求
  - 抖音：启动/建塔/开波成功、0 pageerror、0 外网请求（架构降级候选，CLI 未通过）
- 引擎回放：N01/N02/N04 `--contract=r12` 正常；数值未改。

## 边界说明

- 抖音官方 CLI 单画布适配未完成，抖音包仅为降级候选；
- 真机/平台容器安全区/WebGL 性能未验证；
- N16/N19/N20 平衡沿用 R12 校准，未改数值；
- 2026-12-31 发布 v2.1：TapTap Play 上线（`da361fafed19ae6d1325`）、TapTap H5 提审（`1663452`）、Cloudflare Pages v2.1 上线、GitHub 已提交；v1 线上包/部署保留。
