# 长生天之弓：汗国纪元

竖屏 9:16 HTML5 策略塔防 + 轻度养成小游戏，Three.js r160、esbuild 打包、ES2017、完全离线单机，可静态部署或打包为各平台小工具/小站。

- 20 个舆图节点 / 262 波 / 7 张地形战场 / 7 位多阶段首领
- 9 类基础塔 × Lv1–Lv6 × 18 条转职分支；13 位名将（驻守光环 + 主动大招）；7 大羁绊
- 143 个精修 GLB 3D 模型 + 原画立绘与 Canvas 特效；Web Audio 本地合成音效
- 招募、养成、科技、分封、无尽、签到、日常、图鉴、本地存档与断点续战
- 合家欢向历史幻想题材，角色/地名采用演义化 Q 版表达，无血腥、无付费内购

## 目录

| 路径 | 说明 |
| --- | --- |
| `game/` | 网页游戏源码与构建脚本（`game/src/`、`game/public/`、`build.mjs`） |
| `data/` | 权威数值/波次配置与演义化显示名表 |
| `assets/` | 原画（`assets/concept_art/`）、3D 模型（`assets/models/`）与预览 |
| `platforms/douyin/` | 抖音小站 H5 适配工程（单画布 Canvas 2D + Three.js） |
| `docs/` | 策划、美术、数值、平台合规文档与发布记录 `docs/PUBLISHING.md` |
| `tests/` | 自动化验收报告、审查报告与审计脚本 |
| `tools/` | 数值与显示名校验脚本 |
| `publish/` | 各平台适配产物（不随仓库分发，见 `.gitignore`） |

## 运行

```bash
cd game
npm install
node scripts/serve.mjs          # http://localhost:5177
# 或任意静态服务器：cd dist/web && python -m http.server 8080
```

重新构建：

```bash
cd game
python scripts/prepare_assets.py   # 由 assets/concept_art 生成优化 webp 并同步 GLB（需 Pillow）
node build.mjs                     # 输出 game/dist/web 并镜像到 dist/web
node build.mjs --target=xhs        # 小红书小工具构建（不含 GLB）
```

若已有 `game/public` 中的优化素材/模型，可跳过 Python 预处理：`node build.mjs --skip-assets`。

## 平台适配

- **TapTap Play**：`publish/tools/build-taptap-play.mjs` 生成适配包（注入宿主桥/安全区，按开放作品规范将激励文案改为每日免费奖励）。
- **TapTap 开发者平台**：H5 zip（根目录 `changsheng-khanate/index.html`）由 `dist/web` 打包。
- **小红书小工具**：`game/build.mjs --target=xhs` 后用 `publish/tools/pack_xhs.py` 内联样式/favicon、精简到 200 文件以内并打包；设置内提供仅客户端 9.53.3+ 可见的自愿赞赏入口（`rewardAuthor`）。
- **抖音小站**：`platforms/douyin/` 工程，`douyin-interact-bridge-cli check / preview / pack / upload`。
- **Cloudflare Pages**：连接本仓库 `main`，构建命令 `cd game && npm ci && node build.mjs --skip-assets`，输出目录 `dist/web`。

各平台真实发布状态、作品 ID 与审核/阻塞详见 [docs/PUBLISHING.md](docs/PUBLISHING.md)。

## 测试与验收

- `tests/QA_REPORT.md`：自动化总验 907 PASS / 0 FAIL / 2 WARN
- `tests/AUDIT_ROUND3.md`：深度审查 20/20 三星、262/262 波、143 模型 / 17 Boss 阶段
- 测试脚本：`tests/audit/*.mjs`、`tests/e2e/`、`tests/platform/*.mjs`

## 授权与素材声明

- 代码以 [MIT License](LICENSE) 开源，作者 FunkyGod。
- 游戏内原画、3D 模型与音效为本项目自制/本地合成；美术与 3D 模型在开发阶段借助 AI 工具辅助生成并经人工筛选、排版、建模与精修。游戏运行时不含生成式 AI 服务，也不收集个人信息（仅 localStorage 本地存档）。
