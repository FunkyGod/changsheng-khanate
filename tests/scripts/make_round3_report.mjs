import fs from 'node:fs';
const read=n=>JSON.parse(fs.readFileSync('tests/reports/'+n+'.json','utf8'));
const scene=read('audit_scene_fx'),nodes=read('audit_nodes20'),repro=read('audit_repros_current'),boss=read('audit_boss_hero_current'),smoke=read('round3_current_smoke'),data=read('data_validation'),assets=read('assets_validation');
const e2e=JSON.parse(fs.readFileSync('tests/reports/round3_0935/e2e_core.json','utf8'));
const hash=smoke.hashBefore;
if ([scene.hash,scene.hashAfter,nodes.hashBefore,nodes.hashAfter,repro.hashBefore,repro.hashAfter,boss.hash,smoke.hashAfter].some(h=>h!==hash)) throw new Error('Round3 report refuses mixed current-build evidence');
const checks=[
  ['数据与规则',`${data.summary.PASS} PASS / ${data.summary.FAIL} FAIL`,'当前权威数据；N04 金币锚点经批准更新为 2774 / 3094。'],
  ['静态模型资产',`${assets.summary.PASS} PASS / ${assets.summary.FAIL} FAIL`,'143 个 GLB 覆盖、体积、结构与 manifest。'],
  ['当前构建冒烟 / 四视口 / 模型',`${smoke.summary.PASS} PASS / ${smoke.summary.FAIL} FAIL`,hash.slice(0,16)],
  ['20 关逐波战斗',`${nodes.summary.victories}/20 胜利；${nodes.summary.threeStars}/20 三星；${nodes.summary.wavesChecked}/262 波结构通过`,'另逐波记录 262 次 waveClear、真实结算/存档/下一关解锁。'],
  ['GLTFLoader 逐个解码',`${scene.models.filter(x=>x.loaded&&x.exact&&!x.invalid).length}/${scene.models.length} 通过`,'实际加载而非仅检查 HTTP 200。'],
  ['Boss 运行时阶段模型',`${boss.bosses.filter(x=>x.model&&x.loadedPhase===x.phase).length}/${boss.bosses.length} 通过`,'8 个独立首领实体（含双首领）×全部阶段，等待入场动画结束测量。'],
  ['旧用例全面回归',`${e2e.summary.PASS} PASS / ${e2e.summary.FAIL} FAIL`,'09:35 a28ed1c7 快照；该结果不代替下面新增的深度检查。'],
];
const table='| 范围 | 实测结果 | 说明 |\n| --- | --- | --- |\n'+checks.map(r=>'| '+r.join(' | ')+' |').join('\n');
const perf='| 视口 | 启动 ms | 战斗 rAF FPS | P95 ms | draw calls | triangles | JS heap MiB |\n| --- | ---: | ---: | ---: | ---: | ---: | ---: |\n'+scene.perf.map(p=>`| ${p.viewport} | ${p.bootMs} | ${p.fps.toFixed(1)} | ${p.p95.toFixed(1)} | ${p.drawCalls} | ${p.triangles} | ${(p.heapBytes/1048576).toFixed(1)} |`).join('\n');
const defects=`## 本轮结论与优先级

**暂不满足最终验收：1 项 P1、2 项 P2、3 项 P3 仍待修复/优化。** 英雄棋子缺失已随09:45构建修复并复测；小屏末段地图遮挡仍存在。旧自动化231项通过不能代替新增深度检查。

| ID | 级别 | 当前状态与问题 | 直接证据 |
| --- | --- | --- | --- |
| R3-01 | P1（已修复） | 09:35/09:40版驻守英雄视图缺失；09:45版恢复 | audit_boss_hero_current.json 与四视口 scene 记录：英雄视图1、GLB实际加载；历史证据保留在 live.json |
| R3-02 | P1 | 360×640 舆图 N16–N20 被关卡详情覆盖，滚动到底仍无法触摸选择 | audit_repros_current.json：5 次 tap 超时，pointer events 被 node-detail 拦截；上滑后仍 5/5 失败 |
| R3-03 | P2 | 四视口舆图相邻节点/章节标签重叠 | audit_ui_maps.json：5–6 对节点矩形相交、3 处章节标签压节点 |
| R3-04 | P2 | 弹窗与塔操作小按钮触控高度不足 44px | 设置开关 46×26；设置/英雄/科技等按钮 36px；塔目标/撤除 36px |
| R3-05 | P3 | 密集交火伤害飘字挤成连续数字，遮挡棋子与血条 | round3_scene_fx/battle_390x844.png；8 塔 + 24 敌的受控高密度场景 |
| R3-06 | P3 | 软件 GPU 战斗采样帧率低于 30，需真机核实及优化 | audit_scene_fx.json；见性能表，不能将菜单 60FPS 当作战斗性能 |
| R3-07 | P3 | VFX 容量守卫有边界溢出 1 个 | 1500 条注入事件：effects=141（代码目标140）、ghosts=19（目标18）；可清理，无持续增长 |

### R3-01：英雄棋子缺失（已修复并复测）

- 复现：打开任一新存档，进入 N4；用真实 buildTower 在合法塔位建怯羽弓营；等待 500ms。查询 engine.heroes[0].towerUid 与 renderer.heroViews。
- 期望：英雄驻守塔后生成可见英雄 GLB/回退棋子，并展示待机/大招反馈。
- 旧版实际：hero_jelme 已驻守 t1，但 heroViews=0、viewIds 为空、未请求 models/heroes。单独对 143 个模型解码成功不能证明战斗中使用了英雄模型。
- 旧版根因：setupHeroViews() 只有定义，没有调用；syncObjects 只遍历已有 heroViews。09:45版已补初始化调用；当前实测英雄视图1、驻守英雄GLB加载成功，四视口投影均未裁切。
- 建议：在合适的初始化时机创建英雄视图，同时处理 manifest 尚未就绪与重开战斗的重建/清理；回归英雄数量与模型请求、驻守位置、大招、暂停、撤回与断点恢复。
- 证据：[旧版缺失](reports/audit_boss_hero_live.json)、[当前复测](reports/audit_boss_hero_current.json)、[当前截图](screenshots/round3_boss_hero/current_hero_garrison.png)。测试未手动调用 setupHeroViews，以免掩盖产品缺陷。

### R3-02：小屏地图末段无法选择

- 复现：360×640 新存档主界面→汗国舆图；尝试选择 N16–N20（锁定节点也应能查看详情）。自动滚入可见区后点击，再在露出的地图上上滑并重试。
- 期望：全部 20 节点均可触摸查看，已解锁节点可从地图进关。
- 实际：5 个节点的中心被 node-detail 内文/按钮挡住；每次 2s 超时；滚动已到 223px 上限，再上滑不变，末段节点仍被同一详情面板覆盖。390×844 的 20 节点触摸全部成功；属于小屏布局缺陷。
- 建议：让详情面板脱离滚动内容或为地图预留真正可达的净空；在 360×640 对所有节点使用无 force 的真实触摸验收。
- 证据：[完整拦截日志与滚动数据](reports/audit_repros_current.json)、[滚动到底截图](screenshots/round3_repros/current_map360_scrolled.png)、[初始地图](screenshots/round3_ui/map_360x640.png)。

### R3-03：地图标签相互压盖

- 复现：四个视口打开舆图，查看 N5/N6、N9/N10、N10/N11、N14/N15、N19/N20 与章节条；360px 另有 N4/N5。
- 实际：节点外框相交约 36–260px²；章节 II 标签直接压住 N10 圆圈；终局章节标签压 N19。没有横向溢出或名称错误，问题是排布拥挤。
- 建议：章节名放独立带，按最小视口增加节点间距或调整曲线，保持名称与星级不侵入下一节点。
- 证据：[四视口几何数据](reports/audit_ui_maps.json)、[360px 截图](screenshots/round3_ui/map_360x640.png)。

### R3-04：触控热区不足

- 复现：360×640 打开设置、名将养成、科技、签到；查看控件 boundingClientRect；战斗 Lv3 塔面板向下滚动查看目标/撤除。
- 实际：设置 7 个开关为 46×26px，三个小按钮约 36px 高；英雄升级/上阵 36px，科技研发 36px，签到领取 43×36px，招募概率链接高 14px；塔目标/撤除约 36px。弹窗均可滚动且关闭按钮 44×44，没有把滚出容器的内容误记为被截断。
- 建议：增加实际可点击区域至至少 44×44；概率链接可用整行。Lv3 缺少普通升级/重修按钮是分支选择状态的正确行为；非移动塔没有迁徙按钮也不是缺陷。
- 证据：[控件尺寸 JSON](reports/audit_ui_maps.json)、[Lv3 小屏面板](screenshots/round3_ui/battle_lv3_panel_360x640.png)。

### R3-05 / R3-06 / R3-07：优化建议

- 高密度场景的飘字可按单位/0.25s 合并、错位或优先暴击/技能，lowFx 进一步减少普通飘字；避免压住血条与路径。
- 软件 GPU 采样是受控 8 塔+24 敌战斗，不能推断真机帧率。建议用低档 DPR/光照/粒子设置做真机对照；本轮 draw calls 与三角形数见性能表。
- 将所有效果入队统一执行长度裁剪，并用 >= 修复 ghosts 边界。注入压力下普通/低特效粒子分别稳定在 230/70、飘字28；暂停冻结通过，推进3秒后效果、飘字、粒子、残影全部归零。
`;
const build=`## 构建与测试边界

- 本轮主结论针对 game.js SHA256：${hash}；当前冒烟测试前后 hash 一致。
- 09:31 初始构建：4b5844575a5674d03e817274b496b4988bf21aa3ac2cfde5950aa8b20d45bec9，发现 drawBoard 中 s0 越作用域导致 N18/N19 无法进入、冰河绘制报错。
- 09:35 快照：a28ed1c77b14c8a513c4e6d85277012fe99309f8b12b5928b3b21f7b3d273976，已复测上述崩溃修复；20 关全部逐波三星、旧 E2E 231 项通过；各轮快照保存在 tests/fixtures，便于重现不同构建。
- 当前09:45构建已隔离为 round3_web_current，英雄初始化修复已验证；报告生成器拒绝混合不同当前hash的场景/冒烟/全关证据。
- 当前构建再测：N13 推进14.1秒触发封冻、N18/N19 进入通过；当前20关再次完整逐波三星。该历史 P0 已关闭，**不列为当前未修复问题**。
- 数据金钱锚点的两个初始失败属于测试期望过时：docs/18 明确批准重新生成轮换波次，docs/08 与 docs/17 已更新为 2774 / 3094；仅更新 tests 校验期望后624项通过，没有修改产品数据或 game/。
- 环境：Node v22.13.0、Chromium 1255、SwiftShader WebGL2、DPR2（渲染上限1.5）、四个手机视口。只修改 tests/，没有提交代码、登录、上传或发布。
`;
const coverage=`## 地图、模型与攻击覆盖

- 20关：进关→每一波自然出怪/伤害/清波→Boss/阶段→真实胜利→结算→领土存档→下一关解锁。全局养成设为满级并增加局内金币，自动布防；没有用 finishBattle/killAllEnemies 代替通关。因此证明链路与机制可运行，**不证明普通新玩家的难度、经济与5–7分钟节奏**。
- 七地图：逐一截图，已观察沙暴、冰冻/融化、台风预警/冻结与雨林暗桩真实事件；城壁破坏在 N10 Boss 战观察，非Boss围城关保留城墙不是失败；N20 观察诱退与第三阶段。双首领分别记录到第二阶段。
- 模型：143/143 GLB 实际解码、精确 manifest 匹配、Mesh 存在且位置数值有限。塔/敌实测投影未超出画布；塔与格中心吻合，敌人受击后坐的偏差约0.02–0.04格。Boss全部17个阶段视图匹配成功，等入场结束后约38–49px宽、50–63px高，位置对齐；英雄视图已恢复，四视口模型约16–19px宽、20–24px高。没有将数学加载检查等同于143个模型逐张艺术审校。
- 八种攻击：直射、贯穿、击退变体、抛物线、连锁、地面DoT、召唤、百分比均由实际战斗代码产生事件与伤害；召唤场景可见3个实体并记录近战命中。英雄主动大招实测 cast=true，出现 ultring、9个飘字与“狼矢齐发”横幅；不代表英雄3D棋子已经出现。
- 表现层寿命参数（源码与真实事件对照，并非录像计时）：普通/击退/百分比/地面出手0.16s，贯穿0.24s，连锁0.26s；本轮抛物线事件 delay=0.948s，对应弹道效果约1.108s；普通飘字0.72s、DoT小字0.55s、死亡爆散0.42s、英雄大招圈0.95s、横幅1.18s。地面区域与召唤物另有逻辑生命周期，不能按0.16s出手特效等同为持续时长。
- VFX 压测独立标注为1500条人工注入事件，不冒充普通实战。暂停冻结、lowFx粒子降级和生命周期回收通过；读图发现高密度飘字遮挡需要优化。
- 本轮阻断外网仍可运行；当前深度场景和冒烟无 pageerror/console.error/HTTP资源错误。离线回归、触摸建塔/升级/转职/出售/迁徙/目标/大招/开波/倍速/暂停/结算/存档/养成/设置由09:35完整E2E覆盖；当前版本只追加对应关键回归。
`;
const remaining=`## 尚未覆盖与后续回归

- 当前三平台发布包没有在本轮重新验包；00:37 的44项平台审计是上一轮结果，不能视作当前09:xx源码/模型已重新打包。需要开发重打包后按新包hash复审。
- Android/iOS 真机、平台容器、真实GPU、发热、后台切换与安全区均未在本轮验证；当前只做本地审查，不登录上传。
- 修复优先顺序：360px地图可达性→标签/44px热区→飘字/低档性能与容量边界；修复后按新hash复跑相关深度脚本与关键冒烟。

## 复跑入口与证据

- 全20关：node tests/audit/audit_nodes20.mjs；逐波 JSON 在 reports/audit_nodes20.json，日志 reports/evidence/audit_nodes20_current.log。
- 模型/七地图/八种攻击/性能：node tests/audit/audit_scene_fx.mjs；reports/audit_scene_fx.json。
- 英雄/Boss：node tests/audit/audit_boss_hero.mjs；reports/audit_boss_hero_current.json（英雄视图缺失会返回非零）。
- 崩溃与小屏复现：node tests/audit/audit_repros.mjs；reports/audit_repros_current.json（触摸仍被拦截则返回非零）。
- 四视口关键回归：node tests/audit/audit_current_smoke.mjs；reports/round3_current_smoke.json。
- 全UI几何：node tests/audit/audit_ui_maps.mjs；reports/audit_ui_maps.json。
- 所有脚本可用 QA_ARTIFACT_ROOT 指定隔离构建；repros / boss_hero 可用 QA_LABEL 区分证据文件。本轮报告生成：node tests/scripts/make_round3_report.mjs。
`;
const text='# 第3轮深度审查 — 地图、模型、交互与攻击特效\n\n生成时间：'+new Date().toISOString()+'\n\n'+defects+'\n'+build+'\n'+table+'\n\n'+coverage+'\n## 四视口性能参考\n\n'+perf+'\n\n软件GPU、2秒rAF采样，仅作比较。JS heap 不包含原生/GPU内存；首屏毫秒数来自本地服务，不代表真机网络首屏。\n\n'+remaining;
fs.writeFileSync('tests/AUDIT_ROUND3.md',text);
const archive='tests/reports/round2_defects_archive.md';
if(!fs.existsSync(archive))fs.copyFileSync('tests/reports/defects.md',archive);
fs.writeFileSync('tests/reports/defects.md','# 当前缺陷清单 — 第3轮\n\n'+defects.replaceAll('(reports/','(').replaceAll('(screenshots/','(../screenshots/')+'\n历史 s0 崩溃已在 a28ed1c7 / 当前构建复测关闭。旧 D-01～D-07 与 R-01 历史记录见 [第2轮归档](round2_defects_archive.md)。\n');
const qa='# QA 测试报告 — 第3轮\n\n**当前仍有1项P1：360px小屏地图末段无法选择；暂不通过最终验收。英雄棋子缺失与地图渲染崩溃已复测修复。**\n\n'+build+'\n'+table+'\n\n详细步骤、截图、优化建议与未验证项见 [第3轮深度审查](AUDIT_ROUND3.md)，当前缺陷见 [defects](reports/defects.md)。\n\n'+perf+'\n\n'+remaining;
fs.writeFileSync('tests/QA_REPORT.md',qa);fs.writeFileSync('tests/reports/QA_REPORT.md',qa.replaceAll('(AUDIT_ROUND3.md)','(../AUDIT_ROUND3.md)').replaceAll('(reports/defects.md)','(defects.md)'));
fs.writeFileSync('tests/reports/round3_conclusion.json',JSON.stringify({timestamp:new Date().toISOString(),hash,open:{P0:0,P1:1,P2:2,P3:3},data:data.summary,assets:assets.summary,smoke:smoke.summary,nodes:nodes.summary,models:{total:scene.models.length,valid:scene.models.filter(m=>m.loaded&&m.exact&&!m.invalid).length},bossPhases:boss.bosses.length,heroViewCount:boss.hero.heroViews},null,2));
console.log('Updated tests/AUDIT_ROUND3.md, QA_REPORT.md, reports/defects.md and round3_conclusion.json');
