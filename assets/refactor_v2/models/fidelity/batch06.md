# 第六批 · 牵引结构、杖顶与骑兵武器

[主版原画和正斜侧对照](../../review/fidelity/batch06.webp) · [轻量对照](../../review/fidelity/lod06.webp) · [360 主版](../../review/fidelity/mobile06.webp) · [360 轻量](../../review/fidelity/mobile06_lod1.webp) · [逐件验证](../../review/fidelity/validation06.json)

## 接入范围

本批 5 张卡共 9 个主模型，各有 1 个轻量版。[覆盖表](../../fidelity-overrides.json) 新增第 46–54 项，SHA-256 为 `a237481dd0a608f83e4fe509a6aeb1edd971d4b5dca4f77bbd7ae4b4d943de3e`。此前 45 项按原顺序序列化复算为 `3e390a7722f60e484fb7ac040623bba8ea17595a205a6fb19691f746b110e20e`。第 46–52 项为第一组结构修正，53–54 为兵器决议。按 source（相对 assets/models/）、assetId、level、phase 四项匹配。file 和 lod1.file 相对 assets/refactor_v2/，两套择一。旧 143 件和已交替换项未改。累计 54 条候选，余下 89 件中还有 16 件 B 档待复核。保留 C 档 73 件。

全部使用 glTF +Y 向上、+X 朝前，主体底心原点。每件 2 个 primitive，Dye 和 Gilt 读取内嵌顶点色。采用刚性单权重骨架，实例用 SkeletonUtils.clone，切换 LOD 后重取骨骼和定位节点。不提供内嵌动画或事件逻辑。旧件没有绑定或 clips，保留了原同名节点。塔底座和阴影由场景层处理。

### 牛车与火牛

旧生成器 tools/build_chess.py 第 252–258、596–606、1420–1429 行能确认四足和牛头。旧车板前缘到 0.815，牛体中心 0.832、半长 0.512，车板伸进后半身。火牛侧斜杆通向发射架，没有双辕和横跨肩胛的受力链。按两套已批横图可见的**单轴双轮**修正旧件的两轴四轮，在车架和牛之间留空。两轮接同一 Axle，轮子分别为 WheelL、WheelR，绕过轮心的模型 Z 轴滚动。两条 ShaftL、ShaftR 前接肩轭 Yoke，后接木车 Cart。轭面与 Ox 肩部接合。牛的 ForeL/R、HindL/R 四足落地，OxHead 独立，带铃者使用 Bell。轭和车辕固定于车，不能只移动牛体拉开支撑。转头和抬腿均需限幅。

T-05 依次为 3、4、5 筒，后两级有牛铃，第三级有小顶棚。F-09 为俯首红甲、后排抬高的 6、7、8 筒，逐级增加颈圈、金边和额羽。原画中的密排火箭按 docs/15 第 210 行的 6–8 枚控制实际发射口。装饰栅栏为低矮木栏，保留旗、肩轭和轮廓，避免大排尖刺。

- Launcher 下每支 TubeN 分别带 RocketN 骨骼和 MuzzleN 定位空节点。编号从 0 起，先近侧，F-09 末三支为第二层。rocketNames 是骨名列表。RocketN 只控制弹头，不是独立网格，不可用骨骼 visible 隐藏蒙皮。使用外部飞行物时可沿各筒轴移动或缩小弹头，补弹时恢复绑定变换。
- 唯一 ReleasePoint 对准近侧中筒，偶数筒取偏前一支。主、轻版分别读取 releasePointLocal。真实齐射逐一取 MuzzleN 的世界位置，轴向由 TubeN 骨心指向 MuzzleN。更新世界矩阵后再采样。validation06.json 的 sample.sockets 给出逐筒静止坐标和方向。aimLocal 是中央参考筒方向，不能用作所有筒的同一发射方向。

### 阿拔斯祭司

旧件第 845–850 行的杖身顶高 1.863，新月中心线最低处 2.039，扣掉半径 0.062 仍有至少 0.114 建模单位的断距。原画中握持杖有托座，头顶另有悬浮符光。GripArm → Staff → Finial 形成相连的手、杖、托座和新月。ReleasePoint 在两瓣之间供净化效果定位，aimLocal 为杖顶向上。Halo 独立挂在 Head 上，悬空是原画设定。BlessArm 可抬起。法杖随握持臂转动，抬臂时需顾及杖底与地面。

### 两件骑兵的武器依据

- [E-05 原画](../../../concept_art/enemies/enemy_khwarazm_heavy_concept.webp) 从手套前方伸出细长直刃，尖端向前下方收束。与 docs/15 第 471 行长刀一致，旧生成器第 357 行为 spear。采用前下倾的长直刃、同侧前臂盾、封闭铁面盔和深色具装马。原 R2 降级图集 fallback/enemy_khwarazm_heavy.png 依要求保持已交哈希，仍绘制老式长枪，切换渲染路径会看到兵器差异。
- [E-10 原画](../../../concept_art/enemies/enemy_rum_ghazi_concept.webp) 表现的是较长的金色握柄配前端短而上翘的银色曲刃。docs/15 第 510–513 行为弯枪，旧生成器第 834–837 行从 spear 起形。依 Lead 原画优先决议保留双头鹰青旗和短曲刃，未换成枪尖。
- Mount、Bridle、Rider、Helm、ReinArm、SwordArm、Blade 及四肢各自可驱动，E-05 的 Shield 随前臂，E-10 的 Pennant 随骑手。刀柄与手接合，刀与盾、马头避让。这两件没有 ReleasePoint。未变更射程、战斗属性或事件。

## 预算与文件

原 9 件 7,884 面、541,588 字节。主版 12,313 面、1,368,300 字节，9 件都高于各卡原近景目标，增加的主要是车轴与双辕、肩轭、筒弹、服甲和可动关节。轻量版 6,533 面、781,324 字节，9 件均在近景预算内，建议手机默认使用。轻量版不是原规范的中远景预算。三套 bufferViews 合计分别为 527,112、1,319,778、732,858 字节，未计 Three.js 实例、蒙皮矩阵与设备显存布局。

| 卡片 | source | assetId | level / phase | 旧 → 主 / 轻面数 | 原卡目标 | 主 / 轻字节 | 骨数 | ReleasePoint 父节点 |
|---|---|---|---|---:|---:|---:|---:|---|
| T-05 L1 | towers/chagatai_antibeast_lv1.glb | chagatai_antibeast | 1 / null | 700 → 1243 / 628 | 700 | 138412 / 75900 | 21 | Tube1 |
| T-05 L2 | towers/chagatai_antibeast_lv2.glb | chagatai_antibeast | 2 / null | 748 → 1391 / 699 | 800 | 155444 / 84844 | 24 | Tube2 |
| T-05 L3 | towers/chagatai_antibeast_lv3.glb | chagatai_antibeast | 3 / null | 796 → 1516 / 755 | 800 | 169080 / 91672 | 26 | Tube2 |
| F-09 L4 | towers/chagatai_fireox_lv4.glb | chagatai_fireox | 4 / null | 1060 → 1609 / 817 | 1200 | 178948 / 98784 | 27 | Tube1 |
| F-09 L5 | towers/chagatai_fireox_lv5.glb | chagatai_fireox | 5 / null | 1140 → 1695 / 847 | 1500 | 188496 / 102600 | 29 | Tube2 |
| F-09 L6 | towers/chagatai_fireox_lv6.glb | chagatai_fireox | 6 / null | 1220 → 1827 / 907 | 1500 | 203068 / 109880 | 31 | Tube2 |
| E-14 L1 | enemies/enemy_syrian_cleric.glb | enemy_syrian_cleric | 1 / null | 678 → 716 / 484 | 500 | 80176 / 57128 | 7 | Finial |
| E-05 L1 | enemies/enemy_khwarazm_heavy.glb | enemy_khwarazm_heavy | 1 / null | 794 → 1197 / 716 | 900 | 131788 / 82344 | 12 | 无 |
| E-10 L1 | enemies/enemy_rum_ghazi.glb | enemy_rum_ghazi | 1 / null | 748 → 1119 / 680 | 700 | 122888 / 78172 | 12 | 无 |

### SHA-256

| 卡片 | 源 | 主 | 轻 |
|---|---|---|---|
| T-05 L1 | `8e91312c4e40e3d23ee17d27fd13752dd983e2b7d78233f42848871a820a5190` | [`9e715a4fab7c6440baab4a580e4d8771c43f600499a1110e09954a2ec2b10ea9`](chagatai_antibeast_lv1.glb) | [`fa0e73a838e7ab108721517efc5be57c903ebe889473b553dc41e3a868eb5f38`](lod1/chagatai_antibeast_lv1.glb) |
| T-05 L2 | `f9bdf63735c94c8e330828e76dc0af74bd1072c847b163e18e5ca8b6b7e1d0f8` | [`dc89d706c13d15b38560a276ffb967d98819b495a4b0637b2601db77c1f0f476`](chagatai_antibeast_lv2.glb) | [`2f63de80dd90d739613b07af2e6f74bd24c28ff7b4018f7e15955c1bb3325a37`](lod1/chagatai_antibeast_lv2.glb) |
| T-05 L3 | `4e7a413840012dc7d074c5550e3ea9ed9978f633d8b17268ed6087fa8af2bba3` | [`f193051fdca13cb6be4a4b600884bea18586b27f5db6a1b9f3979949e9ac370d`](chagatai_antibeast_lv3.glb) | [`365acc4129113486af2c889d7cc09ae1c754beca78d4d770958afdc7278667ac`](lod1/chagatai_antibeast_lv3.glb) |
| F-09 L4 | `ad4955bd7f64026a88be89be0d5f84344cf5be8fb9210d9178568804393c735d` | [`fbbae54e1928ba3da5ab5a48073e6c37cc7664aef60ffa4d10debdcca0bb70cb`](chagatai_fireox_lv4.glb) | [`22eef8b5f5c824f1599ea7e502bc5b4aa1b871817eb6dfb1645b9fbc811b0b60`](lod1/chagatai_fireox_lv4.glb) |
| F-09 L5 | `b85efb616426fb6f96bedc16fe6c514b5f7deae7dafe13c10ed800555e8865d7` | [`9fba14134f49e4e97f9b616fc45939da66f0703a403b24662fde7b84cd8a1f41`](chagatai_fireox_lv5.glb) | [`aa56a27d265cfd0ed2bf84fcb23c027d27b7ceb0e9002fba287243bee6c08b13`](lod1/chagatai_fireox_lv5.glb) |
| F-09 L6 | `7e53742595e0a3ee417444e24cdc6d674b9196e803e90d76c898e909e8c65614` | [`1106804cb2813379dfca94b19e29ad582a13d20cbaf5fc53c50467023209f440`](chagatai_fireox_lv6.glb) | [`a1461ff8f5ae82384a6626a60cc02b14d3a4948042858b735d6108d28f1f8678`](lod1/chagatai_fireox_lv6.glb) |
| E-14 L1 | `8444fa6ae0e02072f62cdf17b97c0ebb908511a3c399fba83c3147ba99d52b23` | [`03ba70c6f0eb1bd0cf6d64891fd9e07a1084b7beac0c45db0c2f384e8db75b7f`](enemy_syrian_cleric.glb) | [`1c42dbd8e0425353e568dfa9dddb28ae7e981e36794f28456d7bcf587d755f7c`](lod1/enemy_syrian_cleric.glb) |
| E-05 L1 | `cf0ef59dbc397f6883397da26376f656be301cc5d2164acd0c7b271d9e7f1a33` | [`74d7d731b4e7374a2bd7999f9779a5bfba982669f2898ad8691458c568a57de8`](enemy_khwarazm_heavy.glb) | [`64c8590fdc7306254721514b648ebd14223c903bc3bc1a79d946593a5e2abe58`](lod1/enemy_khwarazm_heavy.glb) |
| E-10 L1 | `8a1709c0be1bd3e6034a0de9173e0f3bf3c62e43da5a13ac63592650d1fa68b8` | [`527742535101bf63466ea274aa1786b6a583226d6b0b3049c18e3688a2d77774`](enemy_rum_ghazi.glb) | [`c8196663a3b7b44efa122286b4e1cf255ea519590da9b7021a84b01b3d52c7f1`](lod1/enemy_rum_ghazi.glb) |

## 核验与限制

Blender 4.2 回导 18 件，检查合法网格、非零面、内嵌数据、底心与包围盒。gltf-validator 零错误零警告。Three.js 解码与独立骨架克隆，核 18,846 面。378 个骨骼逐个试转 0.09 rad，14 个 ReleasePoint 随父骨移动。指定 370 处接合均有面相交，1,586 组静止避让对未检出边穿面。车轮与车架、双辕做 96 次离散转角检查。66 个发射口各取 7 个等方向离筒位置，共 462 次，检查脱离本筒后与其他结构、同步弹头避让。采样不覆盖任意连续姿态。nearestVertexToSurfaceCSS 是抽样距离，不可当作实际接合间隙，Yoke 通过两侧车辕连接 Cart，头顶光环有意悬空。

脚本在 studio/yoke.py、studio/inspect-yoke.cjs、studio/check-yoke.cjs。studio/struct06.json 只记录 7 件结构子集。复核包含前 45 条原件、主件及已有 LOD，8 件动态、两件 portrait 及三份图集表与 27 个 PNG。所有 360 视图是 360×381 CSS px、2× 采样、48° 正交的离线排演，T-05、F-09、敌军最长轴分别按 53、57、37 CSS px。没有实机接入、全行程穿插、帧率、技能事件或极限视角的验收结论。
