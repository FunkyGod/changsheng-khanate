# 《长生天之弓：汗国纪元》全平台发布记录（PUBLISHING）

> 主成品 `dist/web/` 与 `game/src` 核心玩法保持不变（`dist/web/assets/game.js` sha256 `245cd6e0c1e9a31ec974cb0afd6e3cd2793dc7d1986a25bd71203ff2f7749353`，`game.css` `2575c5f38ec27757…`）。
> 平台适配产物放在 `publish/`（不入 Git）；发布工具同步保存在 `tools/publish/`。
> 发布账号：GitHub `FunkyGod`、TapTap Play「古妞妞」、TapTap 开发者平台 `588792`「猫咪不吃愚的taptap工作室」、小红书（redapp `thirdAgent`）、抖音小站 CLI、Cloudflare `funkygod.vip`。
> 按用户要求：**B站 Toy 不发布、微信小游戏不发布**。记录时间：2026-12-29（北京时间）。

## 状态总览

| 平台 | 真实状态 | 链接 / 编号 | 产物 / 回执 | 备注 |
| --- | --- | --- | --- | --- |
| TapTap Play（社区版） | ✅ 已上线 | https://play.taptap.com/p/j9s4wn-changsheng-khanate （game id `u-ztqyr5w8zu`，code `j9s4wn`，快照 `15599dd01cbe6ed9862a`） | `publish/taptap-play/`（366 文件，13,692,040 B） | `check_game` ok（2 warn：`config.no_demo`、`code.local_storage`，宿主桥提供 localStorage shim）；首屏预估 533,704 B（<1.5 MiB）；首次提交因开放作品规则（免费无广告）拒绝：适配包内将「激励视频」文案适配为每日免费奖励后重新 `publish_game(public:true)` 通过，`status=live`、`check=passed`；此前草稿 `u-ftvf35ycaq`/`jy7axk` 未上线 |
| TapTap 开发者平台 | 🚧 已备齐·预检通过·提审被发布额度拒绝；广告变现未开通（待用户签激励计划） | app_id `1230622`，版本 `V-20261229`（version_id `1630259`）；资料页 https://developer.taptap.cn/v3/588792/app/1230622/store/update | H5 包 `publish/taptap-platform/changsheng-khanate-h5.zip`（4,911,491 B，根目录 `changsheng-khanate/`，349 条目，`h5VersionId=1043052`，`h5PackageId=411585`，`artifactId=466354`） | 新建 → 上传 H5 → 绑定 main → 资料/素材/资质 → 预检 `passed`、blockers=[]。`submit-review --yes` 返回 422：**发布额度不足：滚动 168 小时最多首次发布 10 款**（log_id `cb90eea1-fb66-4456-8237-25a594c1f03d`，平台未给具体恢复时间）。详见下方「TapTap 广告核验」 |
| 小红书小工具 | ✅ 已送审·审核中（两次被驳回，已再次改名/换角色原画图标重提） | 最新 appId `6b3386538eb436001658c5ab`，名称「布阵小英雄」，简介「点一点，布阵守住营地」，v1.0.0，status 1「审核中」；前次 `6b332f19261c1b0015446427`（名称「长生天之弓」，简介「布阵转职，守住大帐」）status 3「未通过」；首次 `6b332ac6fae1a50015a1714a` 未通过，名称「长生天之弓」，v1.0.0，status `1`「审核中」，rejectReason `""`；被驳回的旧记录 appId `6b332ac6fae1a50015a1714a`（status `3` 未通过：名称、简介或图标审核不通过） | `dist/xiaohongshu/changsheng_khanate_xiaohongshu.zip`（2,738,023 B，200 文件，根目录 `index.html`，md5 `13cdf146cddc7fb34ab8f088a3090608`，sha256 `e61e734959a48dd3815038b3760810ab1b6916f7fcf2ce50d855c1217e77827a`） | `audit_artifact.py` PASS（200 文件，1 条建议 warning「2.61 MiB>2 MiB 建议值」）；`audit_xhs.mjs` 28 PASS/0 FAIL/2 WARN；`submit.json` 开启非强制自愿赞赏 `rewardAbility:{rewardEnabled:true,rewardMessage:"免费畅玩，赞赏随心"}`，`payAbility.payMode=0` 免费；已回读 `rewardEnabled=true`。游戏内设置新增自愿赞赏入口（仅小红书且客户端 9.53.3+ 显示） |
| 抖音小站 | ✅ 已投稿·审核中 | task_id `7724538277298080546`，app_id `tt6ba71d1af48eeace21`，版本 `0.0.1`，作品页 https://creator.douyin.com/doubridge/?task_id=7724538277298080546 | 工程 `platforms/douyin/`；上传包 383,836 B，sha256 `3ff3bf219476f09516a6ab1d529f028fee2e0048f4ca6c8ddf4ea4580f999b28`；封面 `publish/materials/cover-900x1200.jpg`；首屏 `publish/douyin-verify/actions/dpr-1-feed-first-screen.png` | `check` ok/0 errors；`preview` Feed 自检 + 详情冷启动 + 双 DPR 6 步 `startup/round_trip/actions` 全 passed；首屏样式校验 stage 3 通过；门户勾选《抖音小站服务协议》与自主声明「内容由AI生成」后点击「发布到抖音」，`status` 回读 `publish_status=2`「已投稿」、`published_at=2026-12-29T03:43:50.491Z`。审核结果以创作者中心「内容管理」为准 |
| Cloudflare Pages | ✅ 已部署 | https://changsheng-khanate.pages.dev ＋ 自定义域 https://changsheng.funkygod.vip | 项目 `changsheng-khanate`（id `717368ad-b469-4a88-a4d1-021ccf070908`），部署 `84dcbf7e-249d-4333-97a0-21301e47d253`（commit `41606a8`） | 连接 GitHub `FunkyGod/changsheng-khanate` `main` 自动构建（`cd game && npm ci && node build.mjs --skip-assets` → `dist/web`，`NODE_VERSION=22`）；CNAME `changsheng` → `changsheng-khanate.pages.dev`（record `9052a9eda58a5937f2d781cd9f10bbe1`，proxied）。两个域名均实测 HTTP 200、标题正确、20 节点舆图、进入战斗、GLB 加载、0 控制台错误/0 404 |
| GitHub | ✅ 已开源 | https://github.com/FunkyGod/changsheng-khanate （MIT） | 仓库根 `main`，首个提交 `41606a8`（本记录随后的提交见 `git log`） | 已脱敏（无本机用户路径/邮箱/凭据；测试脚本 Chrome 路径改为环境变量/通用路径，QA 文档改相对路径）；`.gitignore` 排除 `dist/`、`publish/`、`node_modules/`、`tests/fixtures`、`tests/screenshots`、`tests/reports`、`tests/douyin_actions*`、`assets/concept_art/source/`、CLI 过程产物；含 `game/` 源码与 `game/public/` 运行素材、`data/`、原画/模型（`assets/concept_art`、`assets/models`、`assets/models_preview`）、`docs/`、`platforms/douyin/`、`tests/`、`tools/` 与 `tools/publish/` |
| B站 Toy | ⏭️ 按用户要求不发布 | — | — | 未适配、未登录、未提审 |
| 微信小游戏 | ⏭️ 按用户要求不发布 | — | — | 未适配、未登录、未提审 |

## 发布素材（`publish/materials/`，不入 Git；工具见 `tools/publish/`）

- `icon-512.png`：512×512 PNG（营地原画 + 标题，用于 TapTap）；`icon-xhs-512.png`：512×512 PNG（纯净营地原画 + 金边，无文字，用于小红书重提）。
- `cover-600x800.webp/.jpg`（600×800）、`cover-900x1200.jpg`（900×1200）：营地原画 + 标题 + 真实战斗画面卡。
- `banner-1920x1080.png/.jpg`（1920×1080）与 `square-1440x1440.png/.jpg`（1440×1440）：统一营地原画主视觉 + 标题 + 金色纹饰，**无拼接、无额外宣传文字**（前两版含多余文案/实机拼接被 TapTap 机审 PREAUDIT 提示，第三版通过）。
- `shots/shot-01-home.png` … `shot-06-heroes.png`：6 张 780×1688 真实实机截图（首页、舆图、战斗、Boss 战、招募、名将养成），由 `tools/publish/capture_media.mjs` 驱动真实游戏采集。
- `gameplay-demo.mp4`：780×1688，30fps，H.264，22.44s，3,141,981 B，真实游戏录屏（部署→升级→开波→名将大招→Boss 战；`?node=4&mode=main&wave=12` 真实对局，无浏览器 UI）。TapTap videoId `6389286`。

素材生成：`python tools/publish/make_materials.py`；截图与录屏：`node tools/publish/capture_media.mjs`。

## 平台适配与验证明细

### 1. TapTap Play（社区版）

- 构建：`node tools/publish/build-taptap-play.mjs` → `publish/taptap-play/`（366 文件，13,692,040 B；单文件上限 8MB、总上限 64MB、文件数上限 500 均满足）。
- 入口注入 `tap-host-bridge.js`（localStorage→feedStore shim、`--tap-t/b/r/l` 安全区变量、ready/state 心跳）与安全区 CSS；`game.json`（strategy、portrait、tap/mouse、ai:false、devModel:"undisclosed"）与 14 语言 `locales/*.json`；封面 `cover.webp`（600×800）。
- 开放作品规则适配：TapTap Play 要求全程免费无广告。首次 `publish_game` 被 `behavior.monetization` 规则拒绝（包内“观看激励视频”文案）。适配包内把 `激励视频/观看激励` 等文案替换为「免费奖励/今日免费」，免费十连与双倍领取改为每日免费奖励（主 `dist/web` 不改动）；重新 `check_game` ok（2 warn：`config.no_demo`、`code.local_storage`，桥接层已 shim）后 `publish_game(public:true)` 成功，快照 `15599dd01cbe6ed9862a` `check=passed`、`status=live`。
- 首次调用返回 `write_result_unknown`，先用 `manage_game list/status` 核对到新建草稿 `u-ftvf35ycaq`，未重复创建；修正规则后重推生成正式作品 `u-ztqyr5w8zu`（`j9s4wn`）。草稿未上线，保留为草稿。

### 2. TapTap 开发者平台

- 新游戏：`app create` → app_id `1230622`（title 长生天之弓：汗国纪元，category `strategy`，developer_role `developer`，package_type `h5`，is_level false，author_name `FunkyGod`，age_rating 8）。
- 包体：`publish/taptap-platform/changsheng-khanate-h5.zip`（根目录唯一 `changsheng-khanate/`，入口 `changsheng-khanate/index.html`，349 条目，预检 violations=[] warnings=[]）；`upload-h5-package` → h5VersionId `1043052`、h5PackageId `411585`、artifactId `466354`；`select-package` 绑定 main 槽位成功（version_id/revision `1630259`）。
- 素材上传：icon asset `1910967`；banner v4 asset `1911273`（最终回填 `5838772157541c1564d07c5a9b2224bd.jpg`）；square v4 asset `1911279`（最终回填 `37184af081ed7a14805f1b30b848b498.jpg`）；截图 asset `1910979/1910980/1910983/1910984/1910985/1910988`；实机录屏 videoId `6389286`。共 10 个资料字段一批写入（`updated_fields` 10 项，`stale=[]`）。
- 平台设置：`region_flag_android=4`（正式上线）、`region_flag_ios=0`（正式上线）；`miniapp_ad_enabled=false`（见下）。
- 简介：介绍 20 节点/262 波/9 类塔×18 转职/13 名将/7 羁绊/环境/Boss、离线单机、免费无内购，并补充制作说明：美术与 3D 模型开发阶段使用 AI 工具辅助生成并经人工精修，运行时不接入生成式 AI 服务、不收集个人信息。
- 开发者的话：介绍玩法、单手操作、断点续存与离线，无引导评价/评论表述。
- 首页推荐：`promotion_material_type=BANNER_4`，推荐语「布阵转职，名将驻守，守住大帐」（14 字符）。
- 资质：
  - 隐私：`save-mini-app-no-processing-draft`（audit `52844`，snapshot `e705ea89…`）→ `prepare-privacy-scan`（version_id 1043052，report_key `d93d3d49b707c61798b250ef6574046bad8dd1f1c3b2515deccb3633ab621cb2`，`state_partial`，limitations `["alias_limit"]`）→ `submit-privacy-review` 成功，`review_state=reviewing`（“不处理个人信息”声明审核中）。
  - AI 接入声明：`provide_aigc_service=false`（package_types `["h5"]`），事实 `is_internet_required=false / has_in_app_purchase=false / has_ip_authorization=false / release_intent=launch`；保存并提交成功，audit `549021`，`review_outcome=reviewing`。
  - 适龄分级：8+；保存并提交成功，audit `549021`，`review_outcome=reviewing`。
- 预检：`precheck-review` 最终 `preaudit_status=passed`、`preaudit_passed=true`、`blockers=[]`（仅剩 `QUALIFICATION_FACTS_UNCONFIRMED` 历史事实提醒 `has_ai_content`）。
- 提审：`submit-review --yes`（idempotency-key `cs-submit-review-20261229`）返回 422 **发布额度不足：滚动 168 小时最多首次发布 10 款，请调整发布安排**（log_id `cb90eea1-fb66-4456-8237-25a594c1f03d`，未提供具体恢复时间）。该阻塞为账号级首次发布额度，非资料/素材问题；资料、包体、资质提交均已就绪，额度恢复后重新运行 `submit-review --yes` 即可。
- 资料页：https://developer.taptap.cn/v3/588792/app/1230622/store/update

#### TapTap 广告核验（逐项，不把开关/意愿当作收益）

1. **版本广告开关**：目标为开启激励广告；`save-changes` 写 `miniapp_ad_enabled=true` 被平台 422 拒绝：「当前状态不允许本次操作（暂无法开启小游戏广告，请前往开发者中心「广告变现」查看，无权限请联系厂商管理员）」。因预检强制要求本次版本选择广告（`MINIAPP_AD_CHOICE_REQUIRED`，当前可选仅 `false`），已写入 `miniapp_ad_enabled=false`（`updated_fields` 回读含该字段）以便资料预检通过；**本次版本广告开关=关闭，未开启广告**。
2. **广告位 / 广告代码**：`development integrate ads --app-id 1230622 --runtime h5 --check` 回读 `config.ads.status=inactive`、`status_reason=NOT_ENABLED`、`ad_spaces=[]`、`activation_url=https://developer.taptap.cn/forge/588792/app/1230622/operation/ad-monetization`；`development template ad-manager --runtime h5 --app-id 1230622` 返回 failed_precondition（`cannot generate AdManager.js: advertising status is "inactive"`）。**未创建广告位，未接入真实广告位/广告 SDK 代码**（现有包内仅为本地免费奖励流程）。H5 运行时能力矩阵：仅支持 `rewarded_video`（degraded），banner/interstitial/custom 不支持。
3. **提审 / 审核回执**：因上述发布额度 422，**未进入审核**（无 audit_id/version 审核回执）；资质三项（隐私 `52844`、AI+适龄 `549021`）处于审核中。
4. **线上是否生效 / 收益**：**未生效，无广告收益**。广告变现真实阻塞（已在开发者中心页面核实）：服务状态「待签约」，开通准备 3 项中「开发者认证 已完成」「收款信息 已完成」「激励计划 未签约（前往签约）」，页面文案「开通广告前，需先完成激励计划签约」。该步骤涉及协议签署/主体结算，需用户本人在上面 `activation_url` 点击「前往签约」并完成签署；完成后我方可重新读取 `ad-config`、创建激励视频广告位并接入真实广告代码、将 `miniapp_ad_enabled` 改为 true 后重新提审。
5. 资质事实 `has_ai_content` 未确认提示为历史字段，不影响 AI 接入声明提交与预检通过。

### 3. 小红书小工具

- 适配构建：`cd game && node build.mjs --target=xhs --skip-assets`（不含 GLB，`game/dist/xhs-build`），再 `python tools/publish/pack_xhs.py`。为满足平台 **200 文件上限**并保持功能：
  - 内联 `game.css` 与 favicon（data URI）到 `index.html`，删除独立文件；移除运行期不需要且已内嵌进 `game.js` 的 `data/*.json`；移除未引用占位图 `boss_jalal_piece_phase_transition.webp` → 共 200 文件（2.61 MiB）。
  - 新增自愿赞赏入口：`game/src/platform.js` 检测 `window.xhs.miniTool`，读取 `buildVersion`（忽略末三位编译号，`>=9533` 即客户端 9.53.3+）并确认 `rewardAuthor` 方法存在；`game/src/main.js` 设置弹窗中仅小红书且满足条件时显示「赞赏支持 / 赞赏」入口，点击调用 `miniTool.rewardAuthor()`，失败/放弃只 toast 提示，不影响任何玩法与奖励，不设付费门槛。发布配置 `submit.json` 已开启 `rewardAbility.rewardEnabled=true`，`rewardMessage="免费畅玩，赞赏随心"`，未设付费模式。
  - 无头模拟验证（`publish/tmp/test_xhs_reward.mjs`）：客户端 `9533001` → 入口可见且点击调用 `rewardAuthor` 1 次、无报错；客户端 `9532000` → 入口隐藏。说明：随包基线无运行时查询发布配置的独立 API，入口按客户端版本 + SDK 方法 + 发布配置已开启三重约束；若平台侧关闭赞赏，客户端 `rewardAuthor()` 会返回失败并由 UI 降级提示。
- 审计：`audit_artifact.py` 目录 `PASS: 200 file(s), 0 warning(s)`，zip `PASS: 200 file(s), 1 warning(s)`（仅「2.61 MiB > 建议 2 MiB」，低于 10 MiB 硬限）；`node tests/platform/audit_xhs.mjs --zip …` → **PASS=28 FAIL=0 WARN=2**（体积建议 + Three `Array.at` 静态误报）。
- 上传：zip fileId `red_app/rYPtOppFuiG-F6vLqzBUNnN2I4G0ce_s-aD_DCjBLQyXgJk.zip`（md5 `13cdf146cddc7fb34ab8f088a3090608`）；封面 fileId `red_skill_tool_image/Nesg30GBUkkfFg45iaVEpTlHbuITKzESCySjx4ph4JbF5ZE.jpg`；新图标 fileId `red_skill_tool_image/-_t3Wmkthp9-vCq42swB5q9msiVhEEIE2dL94VJ4LnPRzds.png`。
- 提交记录：
  1. 首次提交 appName「长生天之弓：汗国纪元」+ 带字图标 → appId `6b332ac6fae1a50015a1714a`，后回查 `status=3`「未通过」，`rejectReason="名称、简介或图标审核不通过"`；尝试 `edit` 被拒（`无可提审的开发包`）。
  2. 修正：名称缩为「长生天之弓」，简介「布阵转职，守住大帐」，换为无文字纯净营地原画图标，重新 `submit --confirm` → appId `6b332f19261c1b0015446427`，v1.0.0，回执 `status: submitted`，`status=1`「审核中」，`rejectReason=""`，`rewardAbility.rewardEnabled=true`、`payAbility.payMode=0`（免费）。
- 已知限制：未在创服平台模拟器/Android/iOS 真机实测（本次按用户授权直接上传送审，未扫码预览）；容器在线文档已读取（2026-12-28 版，确认 9.53.3+ 赞赏 API 与 200 文件限制）。

### 4. 抖音小站

- 工程 `platforms/douyin/`（单画布 Canvas 2D + Three.js r160 轻量版，含全 20 关战斗/塔/转职/英雄/Boss/环境与舆图推进/云存档，不含网页版完整招募/科技/分封/签到等外围养成 UI）。
- 校验：`check` → `ok:true`、`errors:[]`（7 条非阻断 warnings：动态 RegExp、SDK/Three 能力探测、CanvasGradient 提示、API 静态追踪预算等，均为 CLI 注入层/静态启发式，不阻断）。
- 自检（CLI 内置无头浏览器）：
  - `--scene feed`：`startup=passed`、`stability=passed`（non_black_ratio 0.788）。
  - `--scene detail`：`startup=passed`、`stability=passed`（non_black_ratio 0.926、luma_std 76.8）。
  - `--actions tests/dy_actions_gameplay.json`：DPR1 与 DPR2 双 DPR 的 `startup/round_trip/actions` 全部 passed（6 步：Feed 进入详情→继续征程→选弓营→建造→提前开波→返回 Feed 再入详情）。
- 打包与上传：`pack` 成功；`upload --new --title "长生天之弓：汗国纪元" --cover publish/materials/cover-900x1200.jpg --first-screen publish/douyin-verify/actions/dpr-1-feed-first-screen.png` → task_id `7724538277298080546`、app_id `tt6ba71d1af48eeace21`、版本 `0.0.1`、包体 383,836 B、sha256 `3ff3bf21…f999b28`、封面 URI `tos-cn-i-bgurc648h6/095dcaaf1f6646dc98a866e9b20d492e.jpg`、首屏样式校验 stage 3 通过。
- 投稿：在门户（用户浏览器会话）勾选「内容由AI生成」自主声明与《抖音小站服务协议》后点击「发布到抖音」；`status` 回读 `publish_status=2`「已投稿」、`published_at=2026-12-29T03:43:50.491Z`。审核结果请在创作者中心「内容管理」查看，不以已投稿推断审核通过；模拟器通过不等于真机通过。

### 5. Cloudflare Pages

- 项目 `changsheng-khanate`（id `717368ad-b469-4a88-a4d1-021ccf070908`，账户 `10be1d93655424fcd323ee3b7b65da2c`），连接 GitHub `FunkyGod/changsheng-khanate` `main`；构建命令 `cd game && npm ci && node build.mjs --skip-assets`，输出目录 `dist/web`，环境变量 `NODE_VERSION=22`。
- 部署 `84dcbf7e-249d-4333-97a0-21301e47d253`（commit `41606a8`）：queued/initialize/clone_repo/build/deploy 全部 `success`。
- 域名：默认 https://changsheng-khanate.pages.dev ；自定义域 https://changsheng.funkygod.vip （Pages domain id `2ac9037e-2f2f-4b74-a108-36925ca9d999`；DNS CNAME `changsheng` → `changsheng-khanate.pages.dev`，proxied，record `9052a9eda58a5937f2d781cd9f10bbe1`）。
- 线上验证（无头 Chromium 390×844，经本机代理）：两个域名均 HTTP 200、`HTTP/1.1 200 OK`；标题「长生天之弓：汗国纪元」；首页可操作→20 个舆图节点→进入战斗成功（screen=battle）；GLB 资源请求成功；0 控制台错误、0 失败请求（4xx/5xx=0）。站点由 GitHub 源码重新构建，`game.js` 与本地构建哈希不同（属正常重建，功能一致）。

### 6. GitHub 开源

- 仓库：https://github.com/FunkyGod/changsheng-khanate （public，MIT，作者 FunkyGod）；`main` 分支；首个提交 `41606a8`，本发布记录另提交。
- 内容：`game/`（源码、构建脚本、`game/public` 运行素材与模型）、`data/`、`assets/concept_art/`（成品原画与评审板；原始大图分件 `source/` 因体积由 `.gitignore` 排除）、`assets/models/`（143 GLB + manifest）、`assets/models_preview/`、`docs/`（含本记录）、`platforms/douyin/`、`platforms/README.md`、`tests/`（报告与审计/测试脚本）、`tools/`（数值/显示名校验）、`tools/publish/`（素材、采图录屏、TapTap Play 适配、小红书打包工具）、`README.md`、`LICENSE`。
- 脱敏：全仓扫描并替换本机路径（`C:/Users/11316/...`、`D:/Code/...`）为 `CHROME_PATH`/通用 Chrome 路径与相对路径；无邮箱、Token、密钥、凭据文件；`.gitignore` 排除 `dist/`、`publish/`、`node_modules/`、测试大体积证据（`tests/fixtures`、`tests/screenshots`、`tests/reports`、`tests/douyin_actions*`）、`*.log`、CLI 过程产物。
- 授予：MIT License；素材与 AI 辅助说明见 `README.md` 与 `LICENSE`。

## 验证方式与基线复核

- 基线复核：`dist/web/assets/game.js` sha256 `245cd6e0c1e9a31ec974cb0afd6e3cd2793dc7d1986a25bd71203ff2f7749353` 与交付基线一致（主网页包未改动）；`dist/web/assets/game.css` `2575c5f38ec27757…` 一致；TapTap 原 zip `da55ac58736dfe62…` 未改动。
- 最终产物：Web 未改动；TapTap Play 适配包 `publish/taptap-play/`（366 文件，13,692,040 B）；TapTap 开发者 H5 zip 4,911,491 B；小红书 zip 2,738,023 B（200 文件，sha256 `e61e7349…`）；抖音上传包 383,836 B（sha256 `3ff3bf21…`）。
- 本地验收沿用既有基线：`tests/QA_REPORT.md` 907 PASS/0 FAIL/2 WARN；`tests/AUDIT_ROUND3.md` 20/20 三星、262/262 波、143 GLB、17 Boss 阶段通过；本次新增/变更平台产物均重新做平台审计/无头自检：TapTap Play `check_game` ok（2 warn），小红书 `audit_artifact.py` PASS（200 文件/1 warning）与 `audit_xhs.mjs` 28 PASS/0 FAIL，抖音 `check` 0 error + preview 全 passed，Cloudflare 两域名无头实测无错误。
- 小红书自愿赞赏模拟验证：9533001 显示并调用成功；9532000 隐藏（见 `publish/tmp/test_xhs_reward.mjs`）。

## 未完成项 / 需要用户操作 / 剩余风险

1. **TapTap 开发者平台提审额度（账号级阻塞）**：资料/包体/资质/预检全部就绪，但滚动 168 小时首次发布额度已满，`submit-review` 返回 422。平台未给恢复时间；额度恢复后运行 `taptap-cli app submit-review --app-id 1230622 --dev-id 588792 --idempotency-key cs-submit-review-retry-1 --yes` 即可提审。无需用户补充资料。
2. **TapTap 广告变现（需用户本人签约）**：打开 https://developer.taptap.cn/forge/588792/app/1230622/operation/ad-monetization ，「激励计划」显示**未签约**（开发者认证、收款信息已完成）——请点击「前往签约」完成协议签署。完成后：广告变现可开通 → 我方可读取 `ad-config`、创建激励视频广告位并接入真实广告 SDK 代码 → 将版本 `miniapp_ad_enabled` 改为 `true` 并重新提审。当前：广告开关=false（版本要求选择且平台仅允许 false）、广告位未创建、无广告代码接入、未审核、线上未生效、无收益。
3. **TapTap 开发者资质审核**：隐私声明（audit `52844`）、AI 接入声明与适龄 8+（audit `549021`）均审核中，若被驳回需按平台原因补正后再提交（与发布额度独立）。
4. **小红书小工具**：当前 v1.0.0 审核中（appId `6b332f19261c1b0015446427`），审核通过前不等于已发布；未做平台模拟器/真机扫码实测；zip 2.61 MiB 高于 2 MiB 建议值（低于 10 MiB 硬限）；若审核再次驳回，按 rejectReason 调整名称/图标/简介后重提。
5. **抖音小站**：已投稿（`publish_status=2`），审核结果需在创作者中心「内容管理」查看；模拟器通过不等于真机通过，真机安全区/手势/性能仍需真机验证；抖音版为轻量单画布版，不含网页版完整养成 UI。
6. **TapTap Play**：已上线；推荐评审需额外申请，本次未申请；无自动演示（`ai:false`）导致 `config.no_demo` 建议项保留，不影响发布。
7. **Cloudflare / GitHub**：已上线/已开源；站点由源码重建，若后续修改源码并 push 会自动触发新部署。
8. B站 Toy、微信小游戏按用户要求未发布。


### 2026-12-29 18:00（北京时间）回查：小红书再次驳回并已再次修正重提

- 小红书小工具：appId `6b332f19261c1b0015446427`（名称「长生天之弓」，简介「布阵转职，守住大帐」，纯营地原画图标）被驳回 `status=3`「未通过」，rejectReason「名称、简介或图标审核不通过」。
- 修正重提：新名称「布阵小英雄」（5/14）、简介「点一点，布阵守住营地」（10/14）、图标换为英雄角色原画（`publish/materials/icon-xhs-v3-512.png`，512×512，fileId `red_skill_tool_image/LFLAVZVMDexUiGPX86FUnX4L2VmipuDiKyjDNsG4_0hWHes.png`）；包体/封面沿用已上传 fileId；保持非强制自愿赞赏 `rewardEnabled=true, rewardMessage="免费畅玩，赞赏随心"`、`payMode=0` 免费。已按授权直接 `submit --confirm` -> 新 appId `6b3386538eb436001658c5ab`，v1.0.0，status=1「审核中」，rejectReason 空（提交记录 `submit-v4.json`，旧版已存 `submit-v3.json`）。
- 抖音小站：task `7724538277298080546` 仍处理成功/已投稿（0.0.1）。
- TapTap 开发者平台 app `1230622` 仍 draft「未发布」；广告变现仍 `inactive/NOT_ENABLED`、`ad_spaces=[]`（激励计划未签约，需用户本人签约）。
- TapTap Play、Cloudflare Pages（changsheng.funkygod.vip）、GitHub 均 HTTP 200。


### 2026-12-29 21:00（北京时间）回查：第三次驳回后再次修正重提（去除逗号/统一封面）

- 小红书小工具：appId `6b3386538eb436001658c5ab`（名称「布阵小英雄」，简介「点一点，布阵守住营地」，英雄原画图标，沿用旧封面）再次未通过（`status=3`），rejectReason「名称、简介或图标审核不通过」。
- 再次修正：名称保留「布阵小英雄」，简介改为无标点「点一下布阵守营地」（8/14）；图标沿用英雄原画（512×512，`LFLAVZVMDexUiGPX86FUnX4L2VmipuDiKyjDNsG4_0hWHes.png`）；**新做与名称一致的封面** `publish/materials/cover-xhs-600x800-v2.jpg`（600×800，原画+「布阵小英雄」标题，fileId `red_skill_tool_image/WMO6z3SLcvimUBPAVJLb4cF6Vu6jYjWxw9T9Oxaqvz_J-ms.jpg`）；包体沿用（md5 13cdf146…）；保持免费 `payMode=0` 与非强制自愿赞赏 `rewardEnabled=true`。已按授权直接 `submit --confirm` → 新 appId `6b33af798eb436001658c9c1`，v1.0.0，status=1「审核中」，rejectReason 空（`submit-v5.json`）。
- 其余平台无变化：TapTap Play/Cloudflare/GitHub 正常；抖音 task `7724538277298080546` 已投稿；TapTap 开发者 app `1230622` 仍 draft（额度拒绝 + 激励计划未签约，广告 ad-config inactive/NOT_ENABLED）。
