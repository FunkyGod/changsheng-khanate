# 苍狼原 · 河源营地　首关美术样板

先看 [旧版与新构图对比](review/before_after.webp)、[交战](review/combat_390.png)、[末波战象](review/boss_360.png)、[敌射分镜](review/attack.png)。旧图来自 tests/refactor_v2/baseline/2026-12-29T06-15-03_5f0e203279/empty_390x844.png。新图是 Chrome 离屏 Canvas 与 Three.js 实际加载 GLB 的独立美术排演，战斗队列、资源与时间为示例，尚未接入游戏事件或触控。五档均有 home、deploy、build、combat、boss、upgrade、pause、victory、defeat 九张 2× PNG，360×800 文件后缀为 360x800，其余按宽度标记。首关强敌取第八波德里战象，未加入额外首领。

[首关契丹弩手、步兵、投石车](review/archer.webm) · [关键帧](review/archer_frames.webp) · [草原游哨版](review/motion.webm) · [蓝衣骑兵](review/rider.webm) · [模型和动作](#动态模型)

## 接入顺序

* 关卡原始文件 SHA-256 为 `7e4138aaa9a343cdaa2e1c32a794d679d82d601801cbb2121b20205af3451afd`。与关卡一致的 10 个塔位、4 处禁建区和 14 个路点见 [几何快照](studio/geometry.json)。
* 独立道路指纹 `roadGeometrySha256` 为 `5a35449b01c1c3fc93d8429277e9f2a00e989dabd54ec94889bd3d64e28a9747`。对 `JSON.stringify({w:100,h:178,roadWidth:6,waypoints:contract.road.waypoints})` 的无换行 UTF-8 字节取 SHA-256，字段顺序固定。经济改动只刷新整档哈希，路宽、路点、世界尺寸变化需重绘。另比对塔位与禁建区，避免场景装饰错位。

1. 以 data/refactor_v2/level_01_苍狼原.json 为权威。检查 manifest.json 的 waypoints 和 pads 后再使用含路图。首关的世界为 100×178，左上原点，入场 (14,4)，13 段，城门 (50,170)。浅色道路的弯角作短切线过渡，寻路仍按关卡折线。西岸河谷、岸石、军旗、云影、帐寨为装饰，没有涉水支路。
2. 推荐只加载 art/field_01_bleed.webp（1320×1780，含路和左右各16u延展，无塔位、箭头、文字）。安全区内宽 W、高 H，G=.08H，B=.86H，s=min(W/100,(B-G)/178)，left=(W-100s)/2，top=(B+G-178s)/2。画布裁到 [0,G,W,B-G]，底图画到 [left-16s,top,132s,178s]，世界点投到 [left+x*s,top+y*s]。勿拉伸、勿再画路。入口上加红色敌袭标，守门下沿加青底金字苍狼大帐，准备阶段每27u画小箭，开战撤箭。塔位、敌军、射程和地面使用同一 s。刘海与底部手势条应先从 W、H 剔除，所有层补回相同偏移。平台胶囊占区内不要放暂停和倍速。
3. 可替换图层为 valley.webp（同延展无路）配 road_01.png（1000×1780，透明，起点 left,top），或 field_01.webp（1000×1780 无延展含路）。steppe.webp 是未排景的原画底稿。props.png 为 3×2、每格 256 的透明图集，依次松林、山岩、毡帐、望楼、残车、战旗。已合成的底图无需重复叠加这些元素。
4. ui/pads.png 横向 4×192，依次可建、选中、占用、锁定。按 max(36,11.8s) 居中绘制，已建塔底座再乘 .91；单位自带实心底座时不加第二个。选中显示半透明青色射程圈和金边。ui/roster.png 横向 5×160，从原画取弓营、投石车、大帐、轻骑、火油。价格、可用性、解锁文本均由运行时数据控制。首关仅连弩手、投石兵、战鼓手三种可用，战鼓手沿用帐篷映射，轻骑与火油兵置灰不可交互。ui/icons.png 横向 12×96 为城防、金、暂停、倍速、设置、交兵、军书、图鉴、关闭、旗、进入、星。
5. 首页 art/home.webp（1086×1448）等比放满宽，画高 bh=4W/3，顶部 y=.398H-.43bh。顶端延展天空，底部从 y+.67bh 到 y+bh 渐隐到 #091C25，ui/title.png（1080×387）置于 (.036W,.071H)，宽 .928W。主按钮朱红 #C44324、次按钮深青 #102931、金边 #DDA953、正文 #FFF5D5。选关用同款主画下压暗幕，当前关卡一枚亮金编号，已通关用星、未开用锁。选塔后底栏切到当前塔图、升级收益、价格、出售和返回，保留射程。暂停与胜败用居中深青军令板，主操作继续或下一关，失败主操作重整布防。ui/actions.png 为 768×300，分上下两格，各 768×150，朱红主操作与深青次操作。见 [升级](review/upgrade_360.png)、[暂停](review/pause_360.png)、[胜利](review/victory_390.png) 和 [失败](review/defeat_390.png)。操作入口分别接购买升级、出售或关闭，继续或返回营地，下一关或选关，重试或选关。面板打开保留暂停意图，塔被摧毁立即收起升级栏。

## 手机投影与点击

| CSS 视口 | 可用战场高 | px/u | 路线首尾纵向跨度 | 只避路偏移 | 加避禁建区偏移 |
|---|---:|---:|---:|---:|---:|
| 360×640 | 499.20 | 2.8045 | 465.55 | 2.669 | 12.90 |
| 390×844 | 658.32 | 3.6984 | 613.94 | 0.000 | 0.00 |
| 412×915 | 713.70 | 4.0096 | 665.59 | 0.000 | 0.00 |
| 430×932 | 726.96 | 4.0840 | 677.95 | 0.000 | 0.00 |
| 360×800 | 624.00 | 3.5056 | 581.93 | 0.000 | 0.59 |

各档有效世界高占可用矩形 78%，道路中心首尾占 72.7%。上表未扣安全区。首关保持全图稳定，背景只裁两侧延展。建造栏与 HUD 在地图外。用 visualViewport.width/height 与平台可用矩形的交集，先排除刘海、圆角、手势区和原生胶囊，再算 W/H。浏览器已扣动态栏时不重复扣。CSS 左上偏移加到每层，点击用 client 坐标减同一偏移；DPR 只作用于绘制缓冲。地址栏收放、横竖切换、恢复时重新获取实际可用矩形并同步更新相机、像素比、底图、单位和触区。建议画布按 2× 采样，图集取物理像素，标题直接取图，不用系统 Emoji。中文正文按 PingFang SC、Noto Sans CJK SC、系统无衬线回退。教学阻塞时冻结模拟时钟与 FX。

[手机布局数据](review/safe-targets.json) 记录 5 个标准矩形、5 个模拟内边距以及其中 4 个再收缩 64 px 的合计 14 例。内边距顺序为左上右下，取值见 [参数](studio/screens.json)。各档映射后 10 个直径 44 CSS px 圆不跨战场、不相交、不进入宽 6u 道路和禁建区，覆盖可见中心，最小几何余量约 0.10 px。使用浮点坐标，最后绘制时再采样。顶部倍速、暂停均为 44 方形。底栏每格步长 (W−86)/5，卡宽减 4，图标独占上部，13 px 兵名和 14 px 价格分行，垂直居中。三张可用卡的实测文字边距和矩形见 [mobile.json](review/mobile.json)。更矮窗口需另测，空间不足先收起锁定卡、压缩空白并保留 44 px 目标，切勿截断路线与价格。

[触区计算](studio/hit.cjs) 传入 pads、{left,top,scale:s}、waypoints、6、noBuildZones。省略 zones 与 Lead 只避道路的测量一致。屏蔽 HUD、底栏、城门、道路及禁建区，再判有效点击圆。点空地取消，确认建造才扣费。点击区只移动响应圆，模型和逻辑坐标不动。[360 热区叠图](review/targets_360.webp) 的 P06 避让中央岩石会偏移 12.90 px，含安全区最坏样例偏移 15.18 px，需真机复核图标边缘误触。保留冻结几何。仅供规划参考的 [移岩对照](review/rock_option_360.png) 把 rock_c 从 (52,100,r6) 移至 (43,99,r5) 后标准 360 最大偏移降至 2.669 px，未用于正式图和数据。

## 模型

保留 assets/models 下原文件与 PBR 顶点色。OrthographicCamera 横纵范围 ±W/2 和 ±H/2，near=.1、far=4000，位置 (0,1500sin48°,1500cos48°)，朝原点。屏幕脚点 (u,v) 对应世界 (u-W/2,0,(v-H/2)/sin48°)。+X 为前向，Y 向上，旋转 Y=-atan2(Δy/sin48°,Δx)，转角约 100 ms 最短弧平滑。静止时以 Box3 实测一次，塔最大边缩放到 min(.147W,.085(B-G))，常规敌 max(37,min(.112W,.072(B-G)))，战象乘1.64。播放期间保持比例。英雄使用 SkeletonUtils.clone。塔和角色勿按 X/Z 分轴拉伸。脚底椭圆半径为最大边的 .55、纵横比 .49，中心 #231808BA 到边缘透明。血条遇塔位改脚侧，飘字向外分流。光照为 sRGB，半球光 #FFF9E6/#BBA285 1.78，主光 #FFEDC4 2.26 从 (-4,8,5)，轮廓 #BBF3FF 1.45 从 (4,5,-6)。战斗演示使用独立选角，接入后按目标实时转向。

## 动态模型

[清单](manifest.json) 的 models 逐件列出 SHA-256、字节数、部件、动作秒数和释放时间。[精简映射](models/manifest.json) 用 assetId + level 获取相对 models/ 的文件名。米制、Y 向上、朝 +X，静态底面中心落原点。使用刚性部件关键帧与内嵌顶点色。

| GLB | 三角形 | 字节 | SHA-256 |
|---|---:|---:|---|
| [enemy_steppe_scout.glb](models/enemy_steppe_scout.glb) | 720 | 116312 | `d4438e14ca5d20b5fac8f8905ba8a3535fdd40072df456b74826af5e86cda493` |
| [enemy_xiliao_foot.glb](models/enemy_xiliao_foot.glb) | 666 | 99484 | `13d4fd0759ec83dffe10cd1f423ca26fb14f43dc8c119bb3e5e75e30cb731117` |
| [siege_trebuchet_lv1.glb](models/siege_trebuchet_lv1.glb) | 668 | 57216 | `764788fe83da746c84e8fafdfefba2a10ea596289df33b9d3ddd1660d1999fdf` |
| [siege_trebuchet_lv2.glb](models/siege_trebuchet_lv2.glb) | 710 | 59924 | `97779b7390b8bea4bd9b41d45623349d75355794748c96088d53cabac9a4d30a` |
| [siege_trebuchet_lv3.glb](models/siege_trebuchet_lv3.glb) | 782 | 64632 | `0b89f0e2e310e26291a1beda19bb5135d932b08b59cb9cf0fa7729502581b43e` |
| [npc_mongol_blue.glb](models/npc_mongol_blue.glb) | 2384 | 201640 | `e17830f8d61e525334e35154622f2e90420953f5932a771d9a039d0db476c30f` |
| [npc_mongol_blue_lod1.glb](models/npc_mongol_blue_lod1.glb) | 1300 | 166560 | `9c2e645dbb1e9d3f6afe19a4d57b67b77166d39616139bf232ef7e854b4ee19b` |
| [enemy_xiliao_archer.glb](models/enemy_xiliao_archer.glb) | 724 | 115748 | `2160d78439d51e3aa42cf08f41474fde0e9661c395de0f6f07de65a1be5be140` |

* **首关远程**直接载入 enemy_xiliao_archer（契丹弩手）。平举横弩、弩托与腰挂箭匣。enemy_steppe_scout 是另一个竖弓资产。两者均有 Body、Head、Leg-1、Leg1、UpperL/R、ForeL/R 和 Bow、CordHigh、CordLow、Arrow。弓臂上举，弦的两个半段随箭尾伸缩。March 0.64 循环，Attack 0.90 单次，0.22 对准，0.44 蓄满，0.52 释放。Hit 0.32，Fall 0.54，落地停末帧。
* **步兵** enemy_xiliao_foot 的人体节点和四段时长同上，Spear、Shield 接替弓箭，0.52 为枪尖接触帧。投石车 Lv1–3 有 Carriage、ThrowArm、Sling、Rock，Attack 1.18，0.44 压臂到位，0.62 抛出，Hit 0.32。固定器械不挂行走与倒地。
* **蓝衣蒙古骑兵 NPC** 的 [近景](review/rider.png) 与 [同屏轻量版](review/rider_lod1.png) 共用 Idle 2.40、March 0.66 两段循环，Signal 1.32 单次转头举弓。11 个节点 Mount、HindL/R、ForeL/R、Bridle、Tail、Rider、Face、BowHand、Sash。路线位移由外层控制，适合营地、传令和护送。Signal 仅作示意，无伤害或释放点。近景为照片人物的风格化塑形，短黑发、蓝立领和浅灰裤保留，未嵌入照片。两个版本单独加载，远景优先 lod1。尚未绑定出场剧情。
* 每个单位克隆 gltf.scene 并独立建立 THREE.AnimationMixer。寻路与朝向放在外层 Group。以模拟时钟采样，暂停和切后台冻结，恢复不追赶。进度跨越释放点时只处理一次，先精确采样 releaseTime、updateWorldMatrix(true,true)，再取 ReleasePoint.getWorldPosition(v)。它是无网格标记，分别位于箭尖、枪尖或石心，保留节点名。Arrow、Rock 离手后缩至 0.001，交由弹道实例接替。各模型本地坐标在 [motion-validation.json](review/motion-validation.json) 的 clips.launch。
* 由游戏事件决定动作节奏。例如蓄力时长 0.94 秒时，Attack 的局部时间为 0.52 × clamp(已蓄力秒数 / 0.94,0,1)，收到有效 enemyShot 再播放余段。事件已定的 0.69 秒飞行不计入预备时间。释放前死亡或控制取消待发事件，死亡时终止其他动作、短过渡至 Fall，LoopOnce 且 clampWhenFinished。飞行中的弹体不依附已死单位。落点弹冻结落点，追踪弹共享同一模拟弹体坐标，伤害、受击与飘字以实际结算为准。

## 事件与分镜

fx/battle.png 为 1280×1600 透明图集，8 列 10 行，每格 160。行号从 0 起。以模拟时钟取列 min(7,floor(8*t))，t 为当前阶段进度。0 箭矢、1 投石、2 火团、3 斩弧、4 命中星、5 蹄尘、6 危险圈、7 爆裂、8 离场烟、9 冲击环。低画质 fx/core.png 为 5×2、每格 96，按同样顺序从左到右，取帧索引见 manifest.coreFrames。箭和火沿 +X 作画，绕格心转到速度切线，箭尖约在格宽 81%，到达事件要以箭尖对靶。

| 动作 | 预备和释放 | 飞行与结算 |
|---|---|---|
| 行军 | 步兵双步循环 640 ms，骑兵躯干随步 300 ms，转弯先朝向 | 蹄尘 5 每两步一次，停下立即停发 |
| 敌军弓弩 | 220 ms 对准，440 ms 蓄满，520 ms 离手 | 游哨八帧示意在 820 ms 命中，1040 ms 后仰，1340 ms 倒地，实际飞行按事件调速 |
| 近战 | 440 ms 引枪，520 ms 刺出 | 3 在枪尖接触时绘制，900 ms 收势 |
| 投石 | 440 ms 压臂、620 ms 离手 | 1 抛物线，屏幕高度额外减 4h·t(1-t)，h 取 20–55 px，落地触发范围伤害与 7，不能提前扣血 |
| 火焰 | 210 ms 喷口增亮后释放 | 2 飞到目标触发 7，后续灼烧只跟每次伤害事件闪一次 |
| 首领攻城 | 先鸣号、扬蹄，6 标落点 700 ms，再向门冲撞 280 ms | 接触门体才扣城防，9 沿墙根扩散，石屑 5，镜震不超 2 px/90 ms；战象沿用这套预警 |
| 控制与死亡 | 冰色描边和慢速动作持续到控制结束 | 死亡取消未释放攻击，仅一次倒地、消散和奖励，已发弹道按游戏事件处理 |

这些时长是美术节奏建议。运行时以真实事件决定释放、伤害与死亡，暂停冻结，倍速共用战斗时钟，后台恢复不补播堆叠反馈。低配保留箭、斩、危险圈与命中首帧，关尘雾、震屏和持续光晕。不得用评审图替代游戏渲染。

## 复核

studio 为离线评审源，不进入游戏包。项目根执行 node assets/refactor_v2/studio/render.cjs 和 node assets/refactor_v2/studio/audit.cjs，依赖本机 Chrome、game/node_modules 下的 Three.js 与 playwright-core，以及可解析的 sharp。geometry.json 存首关美术对位快照，关卡变化需先对齐再烘焙。audit 只检查样板投影与素材，不代表实机交互、性能或胜负验证。首页、草地与场景组图由 Art 生成，原有角色原画与 143 个 GLB 均只读。

Blender 4.2 运行 studio/motion.py -- --archer 可单独导出弩手，studio/rider.py 导出骑兵两档。用 node 执行 studio/check-motion.cjs（依赖 gltf-validator）验证 8 个 GLB 的 24 个动作，各采样 41 个姿态。studio/render.cjs --motion 与追加 --archer 参数分别生成游哨与弩手版，studio/rider-view.cjs --motion 生成骑兵版，需 FFMPEG 支持 VP9。[三段浏览器解码记录](review/reels.json) 由 studio/check-reels.cjs 生成。以上均为桌面 Chrome 离屏排演，尚无产品事件、真实点击、iOS Safari、三星浏览器、真机 WebView 或高 DPR 性能验收。

## 补充资产

已验收的 manifest.json 和 8 个动态文件保持冻结。新增资产使用各自的清单，开发按需接入。

* [透明动作图集与帧表](fallback/README.md) · [原画逐卡复核](review/fidelity/README.md) · [战区素材与适用范围](regions/README.md)
* 蓝衣骑兵的新面部版本为 [近景](models/npc_mongol_blue_portrait.json) 与 [同脸移动版](models/npc_mongol_blue_portrait_lod1.json)，使用各自 JSON.file 同目录的 GLB。按照片正面轮廓重塑颅骨、耳廓、眉骨、眼窝、鼻梁、唇与下颌，内嵌本人面部区域纹理，侧后轮廓据正面推断。面部使用 PBR 贴图和补光，保留其余部件的顶点色。不能统一覆盖所有材质。沿用 Idle、March、Signal，勿在移动端退回旧脸。仅供当前项目审阅，尚未发布。[三视角](review/portrait.png) · [移动版](review/portrait_lod1.png) · [动作](review/portrait.webm)。
* 公共 UI 继续使用 ui/actions.png、ui/icons.png、ui/roster.png。14 个排演矩形中可用卡的图文与价格余量最小 2.73 CSS px，仍需实测平台字体、动态栏与实际按钮。
