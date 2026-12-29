# 《长生天之弓：汗国纪元》全平台发布记录（PUBLISHING）

> 主成品 `dist/web/` 核心玩法保持不变（本次新增 TapTap H5 激励视频适配层与自愿领取说明；`dist/web/assets/game.js` sha256 `3776e50b81ec1fd30edcc0c27bcce19fc496f57dc672bf4017e23e0607ed8eae`，`game.css` `2575c5f38ec27757…`）。
> 平台适配产物放在 `publish/`（不入 Git）；发布工具同步保存在 `tools/publish/`。
> 发布账号：GitHub `FunkyGod`、TapTap Play「古妞妞」、TapTap 开发者平台 `588792`「猫咪不吃愚的taptap工作室」、小红书（redapp `thirdAgent`）、抖音小站 CLI、Cloudflare `funkygod.vip`。
> 按用户要求：**B站 Toy 不发布、微信小游戏不发布**。记录时间：2026-12-29（北京时间）。

## 状态总览

| 平台 | 真实状态 | 链接 / 编号 | 产物 / 回执 | 备注 |
| --- | --- | --- | --- | --- |
| TapTap Play（社区版） | ✅ 已上线（本次未重发，线上快照不变） | https://play.taptap.com/p/j9s4wn-changsheng-khanate （game id `u-ztqyr5w8zu`，code `j9s4wn`，快照 `15599dd01cbe6ed9862a`） | `publish/taptap-play/`（本地重建 367 文件，13,699,617 B；线上仍为已上线快照） | `check_game` ok（2 warn：`config.no_demo`、`code.local_storage`，宿主桥提供 localStorage shim）；首屏预估 533,704 B（<1.5 MiB）；首次提交因开放作品规则（免费无广告）拒绝：适配包内将「激励视频」文案适配为每日免费奖励后重新 `publish_game(public:true)` 通过，`status=live`、`check=passed`；本次本地重建以 `--target=taptap-play` 将广告适配器替换为存根，包内无 TapTap 广告 SDK 代码与广告文案（仅保留既有抖音分支的 `createRewardedVideoAd` 字符串），未重新上传/发布 |
| TapTap 开发者平台 | 🚧 已提交审核·审核中（激励广告已开启并接入；线上未生效） | app_id `1230622`，版本 `V-20261229`（version_id `1630259`，audit_id `1630259`，status `reviewing`）；资料页 https://developer.taptap.cn/v3/588792/app/1230622/store/update | H5 包 `dist/taptap/changsheng_khanate_taptap.zip`（4,915,221 B，350 文件，sha256 `cdb26941d05d40c18b4d148ab6918fe0cf8b0439dcc96434d6d524b3092feab9`）；上传包 `publish/taptap-platform/changsheng-khanate-h5.zip`（4,928,521 B，根目录 `changsheng-khanate/`，350 条目，sha256 `254b97410b28c83c9c65c558268576fa132715ae6b52d161cd9a9030303715c0`，`h5VersionId=1055521`，`h5PackageId=418582`，`artifactId=473946`） | 激励计划已签约（现金 100% · 激励点数 0%）；广告变现 `active`，`selected_space_id=1065042`（广告位 `1065044` 横屏 / `1065042` 竖屏）；`miniapp_ad_enabled=true` 已回读；代码已接入并构建进新 H5 包；`precheck-review` `preaudit_status=passed`、`blockers=[]`；`submit-review --yes` 于 2026-12-29 22:02:04（北京时间）成功：`audit_id=1630259`、`status=reviewing`。线上未上线，无广告收益。详见下方「TapTap 广告核验」 |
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
- 包体（2026-12-29 22:00 更新为激励广告接入版）：`dist/taptap/changsheng_khanate_taptap.zip`（根目录 `index.html`，350 文件，4,915,221 B，sha256 `cdb26941…feab9`）；上传包 `publish/taptap-platform/changsheng-khanate-h5.zip`（根目录唯一 `changsheng-khanate/`，入口 `changsheng-khanate/index.html`，350 条目，4,928,521 B，sha256 `254b9741…15c0`，预检 violations=[] warnings=[]）；`upload-h5-package` → h5VersionId `1055521`、h5PackageId `418582`、artifactId `473946`；`select-package` 绑定 main 槽位成功（revision/version_id `1630259`，`list-packages` 回读 main `package_id=1055521`）。旧包 `1043052` 仍保留为 ready 候选。
- 素材上传：icon asset `1910967`；banner v4 asset `1911273`（最终回填 `5838772157541c1564d07c5a9b2224bd.jpg`）；square v4 asset `1911279`（最终回填 `37184af081ed7a14805f1b30b848b498.jpg`）；截图 asset `1910979/1910980/1910983/1910984/1910985/1910988`；实机录屏 videoId `6389286`。共 10 个资料字段一批写入（`updated_fields` 10 项，`stale=[]`）。
- 平台设置：`region_flag_android=4`（正式上线）、`region_flag_ios=0`（正式上线）；`miniapp_ad_enabled=true`（2026-12-29 22:01 保存并回读 `current_value=true`，见下）。
- 简介：介绍 20 节点/262 波/9 类塔×18 转职/13 名将/7 羁绊/环境/Boss、离线单机、免费无内购，并补充制作说明：美术与 3D 模型开发阶段使用 AI 工具辅助生成并经人工精修，运行时不接入生成式 AI 服务、不收集个人信息。
- 开发者的话：介绍玩法、单手操作、断点续存与离线，无引导评价/评论表述。
- 首页推荐：`promotion_material_type=BANNER_4`，推荐语「布阵转职，名将驻守，守住大帐」（14 字符）。
- 资质：
  - 隐私：`save-mini-app-no-processing-draft`（audit `52844`，snapshot `e705ea89…`）→ `prepare-privacy-scan`（version_id 1043052，report_key `d93d3d49b707c61798b250ef6574046bad8dd1f1c3b2515deccb3633ab621cb2`，`state_partial`，limitations `["alias_limit"]`）→ `submit-privacy-review` 成功，`review_state=reviewing`（“不处理个人信息”声明审核中）。
  - AI 接入声明：`provide_aigc_service=false`（package_types `["h5"]`），事实 `is_internet_required=false / has_in_app_purchase=false / has_ip_authorization=false / release_intent=launch`；保存并提交成功，audit `549021`，`review_outcome=reviewing`。
  - 适龄分级：8+；保存并提交成功，audit `549021`，`review_outcome=reviewing`。
- 预检（2026-12-29 22:01）：`precheck-review` `preaudit_status=passed`、`preaudit_passed=true`、`blockers=[]`，warnings 仅 `QUALIFICATION_FACTS_UNCONFIRMED`（`has_ai_content` 历史事实提醒）。
- 提审（2026-12-29 22:02:04）：`submit-review --yes`（idempotency-key `cs-submit-review-ad-20261229`）**成功受理** → `audit_id=1630259`、`status=reviewing`、`version_id=1630259`；`list-versions` 回读 `last_event=review_submitted`、`status=reviewing`「审核中」。此前 2026-12-29 的 422 发布额度拒绝（log_id `cb90eea1-fb66-4456-8237-25a594c1f03d`）已不再阻塞本次提交；当前等待平台审核，线上尚未生效。
- 资料页：https://developer.taptap.cn/v3/588792/app/1230622/store/update

#### TapTap 广告核验（逐项，不把开关/意愿当作收益）

1. **签约与广告变现服务**：用户已于 2026-12-29 在 TapTap 开发者中心完成「激励计划」签约（**现金 100% · 激励点数 0%**），并确认《创意工坊内容运营协议》、开通「广告变现」；`taptap-cli game-service ad-config get --app-id 1230622 --dev-id 588792` 回读 `status=active`、`screen_orientation=1`、`selected_space_id=1065042`、`ad_spaces=[1065044(orientation 0 横屏), 1065042(orientation 1 竖屏)]`。
2. **版本广告开关**：2026-12-29 22:01 `app get-module package` 回读 `miniapp_ad_enabled.current_value="false"`，`hint="已开通广告变现，可开启小游戏广告。"`；`save-changes`（expected `"false"` → value `"true"`，dry-run 后 `--yes`，idempotency-key `cs-ad-enable-20261229`）返回 `updated_fields=[miniapp_ad_enabled]`、`stale=[]`、`revision/version_id=1630259`；随后 `get-module package` 回读 `miniapp_ad_enabled.current_value="true"`。**本次版本广告开关=开启（true）**。
3. **广告位 / 广告代码**：广告位与配置已就绪（`selected_space_id=1065042`）；`development integrate ads --runtime h5 --check` 确认 H5 仅支持激励视频（`rewarded_video`，banner/interstitial/custom 不支持），`development template ad-manager --runtime h5 --app-id 1230622` 可生成 `AdManager.js`。代码接入：新增 `game/src/taptap-ads.js`（`tap.createRewardedVideoAd({ adUnitId: '1065042', orientation: 'portrait' })`，单例复用，`onClose` 的 `isEnded === true` 才发奖，`onError`/load/show 失败与中途取消只提示不阻塞；错误码按 `Number(err.errCode ?? err.errno)` 兼容 iOS 字符串），`game/src/platform.js` 仅当 `window.tap` 且非 `window.__TAP_PLAY__` 时启用，`game/src/main.js` 在既有每日免费奖励入口（招募免费十连、离线双倍、快速纳贡）与设置说明中明确“免费自愿观看、不看也能正常游玩、取消/失败不发放”，不自动弹广告、不改变核心玩法平衡。`game/src/taptap-ads-stub.js` 供 TapTap Play 构建目标替换，社区版包不含 TapTap 广告 SDK 代码。**代码已构建进 `dist/web` 与 TapTap 开发者平台新 H5 包（h5VersionId `1055521` 已绑定 main）**。
4. **预检 / 提审 / 审核回执**：`precheck-review`（2026-12-29 22:01）`preaudit_status=passed`、`preaudit_passed=true`、`blockers=[]`，仅 warning `QUALIFICATION_FACTS_UNCONFIRMED`（`has_ai_content` 历史事实）；`submit-review --yes`（2026-12-29 22:02:04，idempotency-key `cs-submit-review-ad-20261229`）成功 → `audit_id=1630259`、`status=reviewing`、`version_id=1630259`；`list-versions` 回读 `status=reviewing`「审核中」。资质三项（隐私 `52844`、AI+适龄 `549021`）仍审核中。
5. **线上是否生效 / 收益**：**未生效，无广告收益**。版本处于 `reviewing`（审核中），尚未上线发布；广告位、开关与代码已就绪，待审核通过并上线后才会产生真实广告请求/收益。若审核驳回需按平台原因补正后再提交。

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

- 基线复核：本次 TapTap 激励广告接入后 `dist/web/assets/game.js` sha256 `3776e50b81ec1fd30edcc0c27bcce19fc496f57dc672bf4017e23e0607ed8eae`（核心玩法逻辑未改，仅新增平台广告适配与自愿领取文案）；`dist/web/assets/game.css` `2575c5f38ec27757…` 未改；TapTap 开发者 H5 新 zip `cdb26941…feab9`（4,915,221 B，350 文件）。
- 最终产物：TapTap Play 适配包本地重建 `publish/taptap-play/`（367 文件，13,699,617 B，未重新发布，线上快照不变）；TapTap 开发者 H5 zip `dist/taptap/changsheng_khanate_taptap.zip` 4,915,221 B / 上传包 `publish/taptap-platform/changsheng-khanate-h5.zip` 4,928,521 B；小红书 zip 2,738,023 B（200 文件，sha256 `e61e7349…`）；抖音上传包 383,836 B（sha256 `3ff3bf21…`）。
- TapTap 激励视频本地模拟验证：`node tests/platform/test_taptap_ads.mjs` **20 PASS / 0 FAIL**（无 SDK 降级本地模拟、完整观看 `isEnded=true` 发奖、中途取消不发奖且原弹窗保留、加载/展示失败不发奖并提示、TapTap Play `__TAP_PLAY__` 不调用广告 SDK）；`node tests/audit/audit_current_smoke.mjs` 48 PASS/0 FAIL；TapTap H5 包 `audit_taptap.mjs` PASS=11 FAIL=0 WARN=0。
- 本地验收沿用既有基线：`tests/QA_REPORT.md` 907 PASS/0 FAIL/2 WARN；`tests/AUDIT_ROUND3.md` 20/20 三星、262/262 波、143 GLB、17 Boss 阶段通过；本次新增/变更平台产物均重新做平台审计/无头自检：TapTap Play `check_game` ok（2 warn），小红书 `audit_artifact.py` PASS（200 文件/1 warning）与 `audit_xhs.mjs` 28 PASS/0 FAIL，抖音 `check` 0 error + preview 全 passed，Cloudflare 两域名无头实测无错误。
- 小红书自愿赞赏模拟验证：9533001 显示并调用成功；9532000 隐藏（见 `publish/tmp/test_xhs_reward.mjs`）。

## 未完成项 / 需要用户操作 / 剩余风险

1. **TapTap 开发者平台审核**：已成功提审（version_id `1630259`，audit_id `1630259`，status `reviewing`「审核中」），等待平台审核/发布结果；此前发布额度 422 已不再阻塞。当前无需用户操作；审核通过后按平台流程上线，若驳回按原因补正。
2. **TapTap 广告变现**：激励计划已签约（现金 100% · 激励点数 0%）、广告变现服务 `active`、竖屏广告位 `1065042` 已确认、版本开关 `miniapp_ad_enabled=true`、H5 激励视频代码已接入并构建进新包（h5VersionId `1055521` 已绑定 main）。**线上是否生效/收益：未生效、无收益**（版本审核中未上线）；待审核通过并上线后生效。
3. **TapTap 开发者资质审核**：隐私声明（audit `52844`）、AI 接入声明与适龄 8+（audit `549021`）均审核中，若被驳回需按平台原因补正后再提交（与版本审核独立）。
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


### 2026-12-29 22:02（北京时间）：TapTap 激励广告接入并成功提审

- 官方资料与配置：`taptap-cli development docs ads` / `docs /dev/tutorial/open-capabilities/ad/rewarded-video-ad/` / `docs /dev/engine/h5-adaptation/` 确认 H5 宿主自动注入 `window.tap`，仅支持激励视频；`development integrate ads --runtime h5 --check` 回读 `config.ads.status=active`、`selected_space_id=1065042`、`ad_spaces=[1065044(orientation 0), 1065042(orientation 1)]`；`development template ad-manager --runtime h5 --app-id 1230622` 成功生成 `AdManager.js`（此前 inactive 时 failed_precondition 已解除）。
- 代码接入（仅 TapTap 开发者平台 H5/Instant 生效）：新增 `game/src/taptap-ads.js`、`game/src/taptap-ads-stub.js`；修改 `game/src/platform.js`、`game/src/main.js`、`game/build.mjs`、`tools/publish/build-taptap-play.mjs`（同步 `publish/tools/build-taptap-play.mjs`）。入口为既有每日免费奖励（免费十连/双倍离线/快速纳贡）与设置说明，玩家主动点击、文案明确免费自愿、不看也能正常游玩；仅在 `onClose.isEnded===true` 发奖，取消/失败提示且不关闭原弹窗、不阻塞玩法；无自动弹广告。TapTap Play 构建目标使用广告存根，包内无 TapTap 广告 SDK 代码与广告/激励文案，未重新发布线上 TapTap Play。
- 构建与包体：`cd game && node build.mjs --skip-assets` → `dist/web/assets/game.js` sha256 `3776e50b81ec1fd30edcc0c27bcce19fc496f57dc672bf4017e23e0607ed8eae`；`python tools/publish/pack_taptap_h5.py` → `dist/taptap/changsheng_khanate_taptap.zip` 4,915,221 B / 350 文件 / sha256 `cdb26941d05d40c18b4d148ab6918fe0cf8b0439dcc96434d6d524b3092feab9`；上传包 `publish/taptap-platform/changsheng-khanate-h5.zip` 4,928,521 B / 350 条目 / sha256 `254b97410b28c83c9c65c558268576fa132715ae6b52d161cd9a9030303715c0`。`upload-h5-package` → `h5VersionId=1055521`、`h5PackageId=418582`、`artifactId=473946`；`select-package` 绑定 main 成功（revision/version_id `1630259`）。
- 平台字段：`save-changes` 将 `miniapp_ad_enabled` 由 `"false"` 改为 `"true"`（dry-run → `--yes` → 回读 `current_value="true"`，`updated_fields` 含该字段，`stale=[]`）。
- 预检与提审：`precheck-review` → `preaudit_status=passed`、`preaudit_passed=true`、`blockers=[]`、warnings 仅 `QUALIFICATION_FACTS_UNCONFIRMED`；`submit-review --yes`（idempotency-key `cs-submit-review-ad-20261229`）于 2026-12-29 22:02:04 成功 → `audit_id=1630259`、`status=reviewing`、`version_id=1630259`；`list-versions` 回读 `last_event=review_submitted`、`status=reviewing`「审核中」。当前版本已不在 draft；**尚未上线，广告线上未生效/无收益**。
- 本地验证：`node tests/platform/test_taptap_ads.mjs` 20 PASS/0 FAIL；`node tests/audit/audit_current_smoke.mjs` 48 PASS/0 FAIL；`node tests/platform/audit_taptap.mjs --zip dist/taptap/changsheng_khanate_taptap.zip` PASS=11 FAIL=0 WARN=0；`node tools/publish/build-taptap-play.mjs` 输出 `monetization wording left: []`，包内无 `TapRewardAd`/`激励视频`/`广告`/`观看` 字符串。
- 回执文件：`publish/taptap-platform/{upload-h5-ad-out.json,select-main-ad-out.json,module-package-before-ad.json,module-package-after-ad.json,changes-ad-enable.json,save-ad-dry.json,save-ad-out.json,precheck-ad.json,submit-review-ad-out.json,versions-after-submit.json,ad-config-after.json}`。


### 2026-12-30 07:35（北京时间）回查

- 《长生天之弓》TapTap 开发者平台 V-20261229（audit/version 1630259，含激励视频广告）已审核通过并上线；线上广告版本生效待平台报表验证；小红书最新 appId 6b33af798eb436001658c9c1 再次被驳回（status=3「名称、简介或图标审核不通过」），已另建排查任务继续重提；抖音仍已投稿；TapTap Play/Cloudflare/GitHub 正常。
