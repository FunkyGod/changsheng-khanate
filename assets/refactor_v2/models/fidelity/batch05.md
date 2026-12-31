# 第五批 · 陆路主将、狮影、翼骑、鼓象与牧场

这批提供 9 个造型和对应的 9 个轻量版。累计 45 条候选映射涉及 25 张卡，B-06 水师和 B-07 P1 沿用原件。另有 98 件未替换。此处是离线静态造型与结构检查，未修改游戏、打包或上线。

[原画、旧版与新版各视角](../../review/fidelity/batch05.webp) · [轻量对照](../../review/fidelity/lod05.webp) · [360 主版](../../review/fidelity/mobile05.webp) · [360 轻量](../../review/fidelity/mobile05_lod1.webp) · [逐件验证](../../review/fidelity/validation05.json)

## 接入

[覆盖表](../../fidelity-overrides.json) 第 37–45 项，SHA-256 为 `3e390a7722f60e484fb7ac040623bba8ea17595a205a6fb19691f746b110e20e`。前 36 项序列化校验为 `143ada7b4725c6d95fa2e90b1637ec40f632bda6bc1c4399a77ffa0f08da424e`。按 source、assetId、level、phase 四项精确匹配。source 相对 assets/models/，file 和 lod1.file 相对 assets/refactor_v2/。B-06 使用实际 raden 键，禁止按 boss_viet_java 前缀覆盖另一首领。包内 +Y 向上，+X 为正前，地面中心为主体包围盒底心。没有旧棋盘底盘，外部地影跟主体走。

主轻二选一。建议手机先用轻量版，按场景实测决定是否启用主版。每件都有一个单权重骨架，使用 SkeletonUtils.clone 独立实例。材质 Dye 和 Gilt 使用顶点色。B-07 多一个独立半透明发光网格，使用各自的材质。需要改透明度时请先克隆该材质，避免影响同屏实例。默认显示的两个特效各自只在对应阶段模型内存在，攻击窗口外可隐藏。

- B-06 两阶段保留藤绿与金边，开顶露出羽冠。Spine 下的 Head 带动 EarL/R、TuskL/R 和 Trunk → TrunkCurl，FrontL/R、BackL/R 可独立摆动。Basket 承托 Drum 和 Commander，后者带 MalletArm 和 RestArm。P1 槌低、鼻下卷，P2 举槌抬鼻、抬右前腿，毡饰换色。未制作瘴气和双首领联动。
- E-24 使用同一象体关节命名和 Drummer。后置顶棚属于 Basket，前缘给红鼓面留空。高俯角仍会遮住鼓手部分头身。象腿是整段刚性件，耳、牙、卷鼻可分别驱动。两种象的鼓位已避开额头。
- B-07 保留白马、缰侧 Buckler、握刀手与深蓝披风。Mount 下有 Bridle、ForeL/R 和 HindL/R。Rider 下有 Helm、ReinArm、Mantle、SwordArm → Scimitar。P2 的 LionEcho 和 P3 的 BladeArc 都是独立网格，不是人物骨骼。用 visible 控制，驱动刀光时按 Scimitar 当前世界矩阵乘静止世界矩阵的逆，作用于刀光静止世界矩阵后转回父节点局部空间。狮影不跟随刀。bbox 排除特效，bboxWithFX 列完整尺寸，避免狮影导致主体缩小或位移。P2 主版含影宽 1.12877 m，主体宽 0.96 m。头巾盔、狮影与曲刀为简化轮廓，未复刻所有狮纹。
- E-17 保留棕马长枪，弧形羽根通过背甲与 Rider 连接。WingL、WingR 控制整侧羽翼，PikeArm → Lance 按握持点联动。羽面不逐片模拟，马腿也未细分膝踝。
- F-06 在 Yard 下分出 Flag、Sheep0 至 Sheep2 和各自的 Sheep0Head 至 Sheep2Head。三羊各四足，脚和身体一体，不支持单腿行走。Lv4–6 的 Coin0 至 Coin2 随袋数逐级增加，可由经济事件驱动。Lv4 红旗，Lv5 蓝旗加双袋，Lv6 金边鹰顶加三袋。

全部为静态绑定，不含 clips 或 ReleasePoint。aimLocal 记录前向，不是弹道。无自动播放、攻击时序或掉币判定。骨骼兼容主轻切换，切换时需重取对应骨骼和网格引用。

## 预算和精确映射

原 9 件共 11,278 三角面、782,124 字节。主版为 14,137 面、1,542,572 字节。轻量为 8,564 面、972,596 字节。原版、主版、轻量版的 bufferViews 字节和分别为 763,796、1,500,978、931,096，不包含引擎实例、骨骼纹理或显存对齐。主版 7 件超过 docs/15 对应近景目标，主要增加四足、羽毛、鼓手与连接结构。轻量 9 件均在近景目标内，仍高于原卡更远距离的面数，不作中远景性能承诺。B-07 各 3 个 primitive，其他各 2 个。

| 卡片 | source | assetId | level / phase | 旧 → 主 / 轻 | 原卡目标 | 主 / 轻字节 | 骨数 |
|---|---|---|---|---:|---:|---:|---:|
| B-06 P1 | bosses/boss_viet_java_raden_p1.glb | boss_viet_java_raden | 1 / 1 | 1224 → 1802 / 1227 | 1300 | 198356 / 140036 | 17 |
| B-06 P2 | bosses/boss_viet_java_raden_p2.glb | boss_viet_java_raden | 2 / 2 | 1304 → 1862 / 1277 | 1300 | 203352 / 144016 | 17 |
| B-07 P2 | bosses/boss_baibars_p2.glb | boss_baibars | 2 / 2 | 1470 → 1397 / 978 | 1400 | 142368 / 103324 | 13 |
| B-07 P3 | bosses/boss_baibars_p3.glb | boss_baibars | 3 / 3 | 1360 → 1105 / 760 | 1400 | 122308 / 87932 | 13 |
| E-17 L1 | enemies/enemy_polish_lancer.glb | enemy_polish_lancer | 1 / null | 760 → 1452 / 866 | 950 | 161100 / 99024 | 13 |
| E-24 L1 | enemies/enemy_java_war_elephant.glb | enemy_java_war_elephant | 1 / null | 1164 → 1750 / 1229 | 1500 | 192292 / 140236 | 17 |
| F-06 L4 | towers/ordu_pasture_lv4.glb | ordu_pasture | 4 / null | 1202 → 1398 / 663 | 700 | 154320 / 77264 | 9 |
| F-06 L5 | towers/ordu_pasture_lv5.glb | ordu_pasture | 5 / null | 1346 → 1560 / 737 | 900 | 171152 / 85872 | 10 |
| F-06 L6 | towers/ordu_pasture_lv6.glb | ordu_pasture | 6 / null | 1448 → 1811 / 827 | 900 | 197324 / 94892 | 11 |

### SHA-256

| 卡片 | 源 | 主 | 轻 |
|---|---|---|---|
| B-06 P1 | `f791d8e05ceb7f7139aaba8a2c7ef78b226be5fc0ceca4f96f8f52663c4f0038` | [`bb00342aa07a4cd4203e86dfb1b89f01da33fb7110a69645f70019aaedb5171a`](boss_viet_java_raden_p1.glb) | [`c6f460bc557a868ec989ecdd6b80c8d8837886013ad60b0e63c1cb0f7594f3e2`](lod1/boss_viet_java_raden_p1.glb) |
| B-06 P2 | `6a1a7cdcc414f18c75d752ffa4e1f5d74e910eacabd84f1e042342caa4556d6e` | [`ddebd627d9d65db8d3dab1593a2fef98594f593719aac78d817cef55a9e4b77c`](boss_viet_java_raden_p2.glb) | [`7128a6b25f897224b1f844da2ee6c411ab89ee7843001481df7bccfaff576c5a`](lod1/boss_viet_java_raden_p2.glb) |
| B-07 P2 | `c07606f7fb72502f8945eb57d3d6ecd4525b09eab3dce41c498a31eb726cbc3f` | [`dea079a7779697484ebebd46a1be08cb0c215ffe0e9654ca6aaf2a0e24b30ffe`](boss_baibars_p2.glb) | [`4088be568de37b6a008c7937c3558a344daa2810f6020f2b79bdb27eb3c18a4a`](lod1/boss_baibars_p2.glb) |
| B-07 P3 | `77f15bd580d1b016d553e43f0edd6934e28e4e6bfff536b20f2e610d403e0913` | [`462caa6bbf2c96dbb800d16df9b16a1d695d84a848d0dc5ce9c9fa0928af165c`](boss_baibars_p3.glb) | [`b3639cdd1dfd7bfac1e57a123869d7ea365b4a727d42215db16272010bbc891a`](lod1/boss_baibars_p3.glb) |
| E-17 L1 | `a326b8595d698f4cd327b7713b0d2586a2d2d81f6c3853a6adea4a8d1482db5a` | [`5ce2a381bd17dcda2e1f874bc43784b39fa2e94d67c2079e5b43f592089830e6`](enemy_polish_lancer.glb) | [`f7605ed24646f65840b68d9195662dfd443ac8304212f0a1fec56c0d75a0764a`](lod1/enemy_polish_lancer.glb) |
| E-24 L1 | `6f63f8a3a38b8ccf16fb31060915ddc3afc91779e9f11bde439ca77f65a1764e` | [`89b72242c63869d45f579f3ba5b4caa0acd2c5cbef04e67d9b8d5396528b870d`](enemy_java_war_elephant.glb) | [`b9783173bead81f8e9768635651d57487fd1dab68e02d6c30b9758655f8ef5c3`](lod1/enemy_java_war_elephant.glb) |
| F-06 L4 | `38d8cc0f6a9ca97671402095f5962008834bb1ffdee2754da4cf50b4f1fccfea` | [`d40cea616f8e284122641f2471477203b1da2ebdb9833d097f2558c09c4d477a`](ordu_pasture_lv4.glb) | [`aa21600b5a5fc731c76ba452a6e7f970b6011349643ddb8941d1e75018a2fbb7`](lod1/ordu_pasture_lv4.glb) |
| F-06 L5 | `d27ba2201695cd9738153ae54c1a131a5623f5789960a846ab78d95c1477d3c4` | [`eaaf96e1a335668d0bc4de3440f6c105ab31a10e2f42e55bb2c40c2ca99de71c`](ordu_pasture_lv5.glb) | [`35919ef489cdc127551abde7bd9af5fac943c7c8bacae64daacd5c094ed01ea1`](lod1/ordu_pasture_lv5.glb) |
| F-06 L6 | `e863e7f7bdbaf151e2e7805c9760311939680a8331844f200e4face2100dff7b` | [`c768bf196aca6874886ff66e9a87f2c41ebd09db736192720d2a0e865b9b40a6`](ordu_pasture_lv6.glb) | [`b719ee4a7403765a21f4ce93c2c2298899f355f4d2a00dfaf2bb92cb993972d4`](lod1/ordu_pasture_lv6.glb) |

## 核验边界

Blender 4.2 回导 18 件并检查网格、三角面积、颜色、内嵌数据和主体原点。gltf-validator 零错零警告。项目 Three.js GLTFLoader 复核 18 件、22,701 三角面，SkeletonUtils 克隆骨架独立。244 个骨骼或特效节点各绕局部轴试转 0.09 rad，检查轴心与包围盒，未做全行程动画测试。静止姿态的 128 组指定接合有网面交点，124 组指定避让对未检出边穿面。每只羊的接地顶点聚类得到四个蹄点。nearestVertexToSurfaceCSS 是顶点到表面的抽样值，不能当真实间隙，地面上的羊不需要碰到围栏。

360×381 CSS px 的 2× 画布是离线比例样板，48° 正交，主体最长轴按 Boss 68、翼骑 37、鼓象 60.68、牧场 53 CSS px 排演。未验证产品内朝向、实时透明排序、事件、极限姿态、动画穿插、真机负载或 R3 画面。复核脚本为 studio/steppe.py、studio/inspect-steppe.cjs 和 studio/check-steppe.cjs。后者另查原覆盖、源与轻量哈希、8 件动态、两件 portrait 及三份图集表与 27 个 PNG。未替换任何已交图集。
