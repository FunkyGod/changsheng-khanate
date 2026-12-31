# 第四批 · 驿站、战象、油柜、盾墙和附庸营

[逐级原画对照](../../review/fidelity/batch04.webp) · [360 宽主版](../../review/fidelity/mobile04.webp) · [轻量对照](../../review/fidelity/lod04.webp) · [360 宽轻量版](../../review/fidelity/mobile04_lod1.webp) · [逐件验证](../../review/fidelity/validation04.json)

## 20 张优先卡覆盖

[增量覆盖表](../../fidelity-overrides.json) 保持原有 21 项，新增 15 项。表内 36 项来自 20 张优先卡。每项以 source、assetId、level、phase 对应一个旧文件，逐项和旧 manifest 比对。按批列出如下。

| 批次 | 卡号及对应主文件数 | 合计 |
| --- | --- | ---: |
| [01](../../review/fidelity/batch01.webp) | H-05 × 1、H-11 × 1、T-04 × 3、E-25 × 1 | 6 |
| [02](../../review/fidelity/batch02.webp) | B-01 × 2、B-02 × 2、B-03 × 2、B-05 × 2、E-08 × 1、E-13 × 1 | 10 |
| [03](../../review/fidelity/batch03.webp) | E-06 × 1、E-18 × 1、E-19 × 1、H-01 × 1、H-02 × 1 | 5 |
| [04](../../review/fidelity/batch04.webp) | F-05 × 3、F-10 × 3、F-11 × 3、F-16 × 3、S-02 × 3 | 15 |

总计 36 个主文件 4,416,868 字节、46,648 个三角面。前 21 项保留既有接口，第 4 批额外 15 个可选轻量模型不计入 36 项。20 卡有替换候选，尚余 56 卡、107 个旧模型列在[对照清单](../../review/fidelity/README.md)继续细化。36 项均无内嵌动画。已交付的 8 个动态模型和照片版骑兵单独管理。

## 第四批逐件规格

[完整数据](../../fidelity-overrides.json) 中 source 相对 assets/models/，file 相对 assets/refactor_v2/。本批 phase 全为 null，文件同名，主版在 models/fidelity/，可选轻量版在 models/fidelity/lod1/。lod1 与主版共用骨骼名称、父子关系、材质和瞄准方向，文件、哈希、字节、面数、尺寸、发射点和缓冲大小取 lod1 内字段。建议按画质选一套。现有加载器按文件名平铺，不能将同名两套放到同一层。

| 卡号与等级 | assetId | 原面数 | 卡目标 | 主版 | 轻量 | 骨骼 | 主版 / 轻量字节 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| F-05 L4 | ordu_yam_station | 996 | 700 | [1107](ordu_yam_station_lv4.glb) | [803](lod1/ordu_yam_station_lv4.glb) | 5 | 123960 / 93212 |
| F-05 L5 | ordu_yam_station | 1071 | 900 | [1233](ordu_yam_station_lv5.glb) | [917](lod1/ordu_yam_station_lv5.glb) | 5 | 137096 / 105028 |
| F-05 L6 | ordu_yam_station | 1146 | 900 | [1522](ordu_yam_station_lv6.glb) | [1129](lod1/ordu_yam_station_lv6.glb) | 6 | 168688 / 128824 |
| F-10 L4 | chagatai_mahout | 1258 | 1300 | [1350](chagatai_mahout_lv4.glb) | [967](lod1/chagatai_mahout_lv4.glb) | 14 | 150028 / 111064 |
| F-10 L5 | chagatai_mahout | 1302 | 1500 | [1566](chagatai_mahout_lv5.glb) | [1093](lod1/chagatai_mahout_lv5.glb) | 14 | 174208 / 125240 |
| F-10 L6 | chagatai_mahout | 1346 | 1500 | [1664](chagatai_mahout_lv6.glb) | [1173](lod1/chagatai_mahout_lv6.glb) | 14 | 183324 / 132476 |
| F-11 L4 | ilkhan_naphtha | 792 | 1100 | [1153](ilkhan_naphtha_lv4.glb) | [785](lod1/ilkhan_naphtha_lv4.glb) | 4 | 125808 / 88952 |
| F-11 L5 | ilkhan_naphtha | 908 | 1500 | [1338](ilkhan_naphtha_lv5.glb) | [896](lod1/ilkhan_naphtha_lv5.glb) | 4 | 142880 / 99448 |
| F-11 L6 | ilkhan_naphtha | 1024 | 1500 | [1496](ilkhan_naphtha_lv6.glb) | [996](lod1/ilkhan_naphtha_lv6.glb) | 4 | 159404 / 110320 |
| F-16 L4 | gh_rus_infantry | 1054 | 1100 | [1452](gh_rus_infantry_lv4.glb) | [1044](lod1/gh_rus_infantry_lv4.glb) | 26 | 158556 / 119176 |
| F-16 L5 | gh_rus_infantry | 1082 | 1400 | [1542](gh_rus_infantry_lv5.glb) | [1080](lod1/gh_rus_infantry_lv5.glb) | 26 | 168464 / 123140 |
| F-16 L6 | gh_rus_infantry | 1158 | 1400 | [1516](gh_rus_infantry_lv6.glb) | [1084](lod1/gh_rus_infantry_lv6.glb) | 26 | 162888 / 120564 |
| S-02 L1 | rum_vassal_camp | 702 | 700 | [1028](rum_vassal_camp_lv1.glb) | [726](lod1/rum_vassal_camp_lv1.glb) | 11 | 114328 / 83724 |
| S-02 L2 | rum_vassal_camp | 750 | 900 | [1848](rum_vassal_camp_lv2.glb) | [1292](lod1/rum_vassal_camp_lv2.glb) | 20 | 203952 / 147680 |
| S-02 L3 | rum_vassal_camp | 790 | 900 | [2418](rum_vassal_camp_lv3.glb) | [1683](lod1/rum_vassal_camp_lv3.glb) | 28 | 264916 / 191004 |

原卡斜线两档按首级与后两级估算。主版 13 件超过对应目标，油柜 Lv5、Lv6 在目标内。轻量版的驿站和附庸营各三级仍超对应目标。为保留并排驿马、三人队形、战象四肢及门前骑兵，未删主体。轻量版保留人物数量和武器，只减少截面分段、局部饰纹与小件。未制作原规范中的远距第三档，轻量版也没有达到原规范的中距极低面数。

| 15 件 | 三角面 | 总字节 | bufferView 字节合计 |
| --- | ---: | ---: | ---: |
| 原版 | 15,379 | 1,076,372 | 1,042,386 |
| 主版 | 22,233 | 2,438,500 | 2,370,634 |
| 轻量 | 15,668 | 1,779,852 | 1,712,080 |

每件两个图元，Dye、Gilt 使用顶点色，没有外链或图片。bufferView 含逆绑定矩阵，不等于显存实测。轻量版降低三角面和传输量，关节数及图元数与主版相同。没有测低端机帧率、峰值内存及大批同屏表现。

## 造型和节点

- **F-05** 马牌横梁和铃铛、拴马桩、木棚及两匹驿马。升阶换红边白帐、金边蓝帐并添第三匹马。
- **F-10** 浅色战象抬前足、长牙卷鼻，驯手前置握钩。亭顶后移，分青鞍、结纹金鞍、鹰徽红披风。
- **F-11** 四脚支架承卧罐，沿弯管接龙首，下颚分件。增压表、副罐、红色火徽逐级增加。
- **F-16** 按原画三名步兵错位举盾，外斧侧伸，内斧穿盾缝。木盾、蓝铁盾、金边鹰盾。
- **S-02** 尖帐、双头鹰旗、卫兵与火箭架。火箭三至五支，二级加骑手，三级再添一名护卫。

- **F-05** Root 为棚帐和桩架，HorseSign 绕上方挂点小幅摆动，Banner 绕旗杆转动。Horse0 至 Horse2 包括各自缰绳，适合固定陈列。缰绳另一端没有约束求解，不宜整马位移。
- **F-10** Spine 连接 FrontR、FrontL、BackR、BackL、Head、Pavilion、Mahout。Head 带双耳、双牙及 Trunk，HookArm 跟随 Mahout。14 骨刚性分区，手和钩合动，抬起左前足。亭架与象背在静止时接合，未做象鼻多段弯曲和践踏动画。
- **F-11** Root 支撑固定卧罐和压力管，Valve 转动，DragonHead 带 LowerJaw 及 ReleasePoint。喷口保留橙色内芯，喷流与地面油迹走事件特效。此卡原画为四脚固定架，没有车轮。
- **F-16** 按原画三人，卡片文字列两人。Rus0、Rus1、Rus2 各带 Body、Head、LegR、LegL、GuardArm、Shield、Arm、Weapon。盾柄和斧柄随各自手臂运动。旗帜独立，无单独号角件。
- **S-02** Banner 在旗杆，Launcher 控制整架。Rocket0 起的 3、4、5 个连续标记分别对应各箭尖，ReleasePoint 与索引 1、2、2 重合。箭体随架，不能逐支隐藏。Guard、Rider 和 Elite 使用同一套八关节后缀，Rider 和 Remount 在 Root 下分开，马腿不能独立跑动。不可将营地直接当作跑动召唤物。

### 运行接入要点

+Y 向上，+X 为攻击正前方，米制，根节点底面中心。用 SkeletonUtils.clone 克隆整棵场景，避免不同实例共享骨骼。技能时间由战斗事件确定。F-11、S-02 的发射点随父骨变换，表内 releasePointLocal 是整模静止局部坐标，运行时更新世界矩阵后取具名节点世界坐标。检查 game/v2/src/scene.js 时发现目前只在 m.animations.length 分支中记录 releaseObj，接入无片段模型时需要开发把节点查找移到该分支外。此批没有改产品代码。基座、光环、喷火、齐射和召唤状态由游戏层提供。

### 核验边界

Blender 4.2 回导检查主版及轻量版 30 件的网格、三角形面积、顶点色及边界。glTF Validator 零错误零警告，项目 Three.js 实际解码、克隆、逐骨试转 0.09 弧度，合计 414 次，复核 12 个发射点与 24 个箭尖。静止抽查包括斧头与相邻盾、驿马之间、象牙与象鼻、驯手与亭架、武器与盾/头、卫兵和发射架等。另对支撑足的最低点和象背亭架等连接做抽查。极限姿势、连续动作穿插、动态碰撞及产品事件仍未验。主体配色取自原画与规范，未逐像素验证色差。

离屏评审使用 360 CSS px 局部、2 倍采样、俯角 48°、包围盒最长边 54 CSS px，按题材分别选择能看到主轮廓的水平角。没有在真机或产品内截图。脚本位于 studio/garrison.py、studio/garrison_lod.py、studio/inspect-garrison.cjs、studio/check-garrison.cjs。

### SHA-256 与骨骼清单

**F-05 L4** ordu_yam_station_lv4.glb

- 主版 `77c0442fc1478a3dab6063e9d320a59bcebc58d5c813b50d09166046c4d62b03`
- 轻量 `e10c958d2bb6ae26468982e4c80bfd93aaa00a9e88d1252573cde561f435f777`
- 骨骼 `Root · HorseSign · Banner · Horse0 · Horse1`

**F-05 L5** ordu_yam_station_lv5.glb

- 主版 `ac81f4f91016f45cc5754755f94a084259ffd2e7721da2a1499044f6a6ca6ed2`
- 轻量 `3d82c9a929fda9d51757a0cba6756a839dcdd000e2a0f58b451d06764acbe8e8`
- 骨骼 `Root · HorseSign · Banner · Horse0 · Horse1`

**F-05 L6** ordu_yam_station_lv6.glb

- 主版 `fb98200a2f5503947edabd5da02b50c91454a46066dc68448492d23cd02aa31a`
- 轻量 `66ac7459f1330edb31df61b63d042b09f400a9e1251f60876afc74008581b72e`
- 骨骼 `Root · HorseSign · Banner · Horse0 · Horse1 · Horse2`

**F-10 L4** chagatai_mahout_lv4.glb

- 主版 `26b40e4bc6b496a90bff072f15bd229c3be9a2b48fd8ae346d89d294e23c7d55`
- 轻量 `3f8fde1af1325a89c4ec9492d0881ca39aed764ffc04594f48870d1255ac58f3`
- 骨骼 `Spine · BackR · FrontR · BackL · FrontL · Head · EarR · TuskR · EarL · TuskL · Trunk · Pavilion · Mahout · HookArm`

**F-10 L5** chagatai_mahout_lv5.glb

- 主版 `1aff0ce4d15512ef6920da2f02901c266746022b41b89cebee327a5368ad445f`
- 轻量 `9f7a3815ae4bd343132110a807c79a9031f4cfc95d1904d6a34610e285b1c374`
- 骨骼 `Spine · BackR · FrontR · BackL · FrontL · Head · EarR · TuskR · EarL · TuskL · Trunk · Pavilion · Mahout · HookArm`

**F-10 L6** chagatai_mahout_lv6.glb

- 主版 `8651ae758818f9fa3c9bd9427eb31dc0a163702b5e7d6a1ce594531b761e63d7`
- 轻量 `cadd8453db0bb2fcfa3a6533a25674b27d6f608956fbc5480c3323c5abe0f3ff`
- 骨骼 `Spine · BackR · FrontR · BackL · FrontL · Head · EarR · TuskR · EarL · TuskL · Trunk · Pavilion · Mahout · HookArm`

**F-11 L4** ilkhan_naphtha_lv4.glb

- 主版 `d1bf33f86365398f07cf82a6ae33a6e24e524582e2fb73d9e965743f7324ddaa`
- 轻量 `5b5bf9adde4225cbe13cb69be53e470a24061701479b0d3e313bcbaaf3367621`
- 骨骼 `Root · Valve · DragonHead · LowerJaw`
- 发射点父骨 DragonHead，aimLocal = [0.997418, -0.071814, 0]

**F-11 L5** ilkhan_naphtha_lv5.glb

- 主版 `9d0d235ad52e19004142ff6e1c3d3cb6d42a3db1e20151d333679aa553674a46`
- 轻量 `378235d391b03279281d8911cba11031827a28d50afbdb32fac98bff5d9ad7a6`
- 骨骼 `Root · Valve · DragonHead · LowerJaw`
- 发射点父骨 DragonHead，aimLocal = [0.997418, -0.071814, 0]

**F-11 L6** ilkhan_naphtha_lv6.glb

- 主版 `5f54bc58a24ddccf69a9ac03b0bd703e58427391195aa11b86abf421a281440a`
- 轻量 `4bbc5ac5c382771b43ca74a624a91b9476702f1e4c3f83cdfd75f0109066a14a`
- 骨骼 `Root · Valve · DragonHead · LowerJaw`
- 发射点父骨 DragonHead，aimLocal = [0.997418, -0.071814, 0]

**F-16 L4** gh_rus_infantry_lv4.glb

- 主版 `c9dfc929e60242d042f74e99de525e3ff50ad0b74df9ecb6fd667fb8e0aceed2`
- 轻量 `86c081778e3ae0a304ed493a5d1e550d6ac90a2220b89ef44025622674a5fb85`
- 骨骼 `Root · Banner · Rus0Body · Rus0Head · Rus0LegR · Rus0LegL · Rus0GuardArm · Rus0Shield · Rus0Arm · Rus0Weapon · Rus1Body · Rus1Head · Rus1LegR · Rus1LegL · Rus1GuardArm · Rus1Shield · Rus1Arm · Rus1Weapon · Rus2Body · Rus2Head · Rus2LegR · Rus2LegL · Rus2GuardArm · Rus2Shield · Rus2Arm · Rus2Weapon`

**F-16 L5** gh_rus_infantry_lv5.glb

- 主版 `c64b495a592f4f674acd4bc8772dc76a2ea64af1628915f2c6b73049a4fafdbf`
- 轻量 `ffc29ced5ad0b7e195c08989a95484a79dc569a3b0657f8d3b13eb5ead0f4c10`
- 骨骼 `Root · Banner · Rus0Body · Rus0Head · Rus0LegR · Rus0LegL · Rus0GuardArm · Rus0Shield · Rus0Arm · Rus0Weapon · Rus1Body · Rus1Head · Rus1LegR · Rus1LegL · Rus1GuardArm · Rus1Shield · Rus1Arm · Rus1Weapon · Rus2Body · Rus2Head · Rus2LegR · Rus2LegL · Rus2GuardArm · Rus2Shield · Rus2Arm · Rus2Weapon`

**F-16 L6** gh_rus_infantry_lv6.glb

- 主版 `4fd54a40babf021c2c152bfe53a6a24068d8338a078837d825ba37ce3aaa727e`
- 轻量 `190eee4e466f362df3ea1b11d306a9001ea4ecdc42be48044a093470bb709633`
- 骨骼 `Root · Banner · Rus0Body · Rus0Head · Rus0LegR · Rus0LegL · Rus0GuardArm · Rus0Shield · Rus0Arm · Rus0Weapon · Rus1Body · Rus1Head · Rus1LegR · Rus1LegL · Rus1GuardArm · Rus1Shield · Rus1Arm · Rus1Weapon · Rus2Body · Rus2Head · Rus2LegR · Rus2LegL · Rus2GuardArm · Rus2Shield · Rus2Arm · Rus2Weapon`

**S-02 L1** rum_vassal_camp_lv1.glb

- 主版 `a0500d6d9f1232f3808c043b9c1acba7e3f59fba53168c9e55a03816382e9b87`
- 轻量 `c94969eef45132a9f37a657f4bdfd83a5c9e312f638948dbaf8c3bad9cc1751c`
- 骨骼 `Root · Banner · Launcher · GuardBody · GuardHead · GuardLegR · GuardLegL · GuardGuardArm · GuardShield · GuardArm · GuardWeapon`
- 发射点父骨 Launcher，aimLocal = [0.629802, 0.776756, 0]

**S-02 L2** rum_vassal_camp_lv2.glb

- 主版 `2410ff3fb258d86aa52a483467261857f47a0f5e333677a917b08cf4681285bb`
- 轻量 `3c9a92d4cdb7849efcdfed303c7946cd13ae6fc136d3be15f215d20d306b94fe`
- 骨骼 `Root · Banner · Launcher · GuardBody · GuardHead · GuardLegR · GuardLegL · GuardGuardArm · GuardShield · GuardArm · GuardWeapon · Remount · RiderBody · RiderHead · RiderLegR · RiderLegL · RiderGuardArm · RiderShield · RiderArm · RiderWeapon`
- 发射点父骨 Launcher，aimLocal = [0.629802, 0.776756, 0]

**S-02 L3** rum_vassal_camp_lv3.glb

- 主版 `b83e98af91c026c35bfa93c65a60e56acefcf6b4a9a93f9b686aa757555e02cb`
- 轻量 `c90b670532b78d9797be2c8fc64be61d2cf4c33a69e656b401b76bd2ee999980`
- 骨骼 `Root · Banner · Launcher · GuardBody · GuardHead · GuardLegR · GuardLegL · GuardGuardArm · GuardShield · GuardArm · GuardWeapon · Remount · RiderBody · RiderHead · RiderLegR · RiderLegL · RiderGuardArm · RiderShield · RiderArm · RiderWeapon · EliteBody · EliteHead · EliteLegR · EliteLegL · EliteGuardArm · EliteShield · EliteArm · EliteWeapon`
- 发射点父骨 Launcher，aimLocal = [0.629802, 0.776756, 0]
