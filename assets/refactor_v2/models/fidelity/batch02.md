# 修形批次 02 · 骑将、战象、城门和旗舰

[原画 → 旧模 → 新侧面、斜前与俯视](../../review/fidelity/batch02.webp) · [360 CSS px 旧左新右](../../review/fidelity/mobile02.webp) · [结构检查](../../review/fidelity/validation02.json) · [替换映射](../../fidelity-overrides.json)

本批 6 卡、10 件，保留原始模型根名及 +X 行进、Y 向上、底面中心原点。匹配 sourceBase + source，核对 assetId、level 和 phase，改载 fileBase + file。敌军 phase 为 null，Boss 的 level 与 phase 都按 1 / 2 记录。不要把同名首关动态 GLB 或骑兵人像替换掉。各部件都在原模型名下，材质分组时由 GLTFLoader 自动生成部件子网格，驱动对象取 getObjectByName(part)，不要依赖 children 的顺序。整组克隆可用 scene.clone(true)，材质仍共享，变色时先克隆单实例材质。

## 交付指标

| 文件 | 旧→新三角面 | 上限 | GLB 字节 | 图元数 | SHA-256 前 12 位 |
|---|---:|---:|---:|---:|---|
| boss_jalal_p1.glb | 1188 → 1186 | 1400 | 87336 | 6 | a9f3a86de36a |
| boss_jalal_p2.glb | 1304 → 1198 | 1400 | 89212 | 7 | d3e40e87e628 |
| boss_bahadur_p1.glb | 1286 → 1433 | 1500 | 106440 | 12 | 6669c1dcd8ca |
| boss_bahadur_p2.glb | 1372 → 1489 | 1500 | 112288 | 14 | 2da47bde4ea3 |
| boss_baghdad_p1.glb | 1270 → 1411 | 1500 | 101768 | 8 | 9c6c17fee4d9 |
| boss_baghdad_p2.glb | 1470 → 1362 | 1500 | 99040 | 7 | 720182a695bd |
| boss_hojo_p1.glb | 1204 → 1405 | 1500 | 104080 | 8 | 032dc80a7c4f |
| boss_hojo_p2.glb | 1316 → 1465 | 1500 | 110148 | 9 | 88d987a7e631 |
| enemy_delhi_elephant.glb | 1258 → 1267 | 1500 | 93668 | 10 | 66366739bd0c |
| enemy_wall_catapult.glb | 590 → 1122 | 1200 | 80928 | 8 | 7693bacdd27c |

* 10 件合计 12258 → 13338 三角面。GLB 从 862456 增到 984908 字节，多 122452 字节。逐件完整摘要、材质名、尺寸和部件名见覆盖表。
* bufferView 字节合计从 840908 增到 902538，增加 61630 字节，无贴图和外链。以上是同时加载所有阶段时的几何数据量，实际常驻量另受 GPU 对齐、渲染队列和 JS 对象影响。单件 6–14 个图元，含动态部件的绘制开销高于原单体，宜只加载当前阶段。Dye 顶点色、Gilt 金属、Ember 红眼保留独立着色，勿统一覆盖。
* 无原生骨骼或嵌入动作，沿用旧文件静态接口，改为 70 个可驱动刚性部件。每支模型在场景下的原始位置和部件支点见 validation02.json。姿态试调一律从绑定变换开始，不能每帧累加。释放点取当前世界坐标，表内 releasePointLocal 是休息姿态下相对模型原点的米制值。

## 接入提示

| 卡 | 轮廓和结构 | 动作部件 |
|---|---|---|
| B-01 扎兰丁 | 一阶段白马收步、银面甲、下垂弯刀，二阶段骑手俯冲、长跨、红眼、青披风扬起。无几何沙团。 | Root 为马，Rider、SwordArm、Mantle 同级。跨步用整体位移与小幅起伏，近战围绕 SwordArm 肩点摆动，Mantle 以披挂端轻摆。 |
| B-02 巴哈杜尔 | 猩红王盖与骑手前后错开，包覆额甲及双牙套。二阶段抬鼻、红眼、前腿抬起、红披风展开。 | Hull、FrontL/R、BackL/R、EarL/R、Trunk、Howdah、Mahout，二阶段增加 Mantle。腿绕髋关节小角摆动，足底按地面约束，象鼻绕根部上扬。 |
| B-03 黄金禁卫 | 黑金长袍站在盾侧，手伸出施法。一阶段闭门金符，二阶段去盾、门板沿门轴打开，裂纹贴在城墙上。 | Hull、Guard、CastingHand、DefenderGun。GateShield 在一阶段，BrokenGate 在二阶段。守炮从 DefenderGun 下的 ReleasePoint 发射。 |
| B-05 北条时宗 | 主将前移，双刀分手，双帆移到其后，楼船封船尾并补舷栏桅杆。二阶段鼓帆、增旗、朱色风圈。 | Hull、Captain、BladeL、BladeR、SternSail、ForeSail。二阶段 Gale 是独立风效，可绕 Y 转动或低配关闭，甲板人物不随帆摆。 |
| E-08 德里战象 | 红棕额甲、上卷象鼻和双牙，背部从伞盖改为垛口箭楼与两名弓手。 | 象身部件同象王一阶段，Mahout 同时带两人和箭楼射手的 ReleasePoint。只有实际远射事件才调用。 |
| E-13 城墙守炮车 | 车轴与轮组、砖垛、双层盾和撑杆、炮管、瞭望亭各自有连接。 | WheelForeL/R、WheelRearL/R 绕局部 Z 转，Barrel 沿炮轴短距后坐，ReleasePoint 挂在炮口。Hull、Shield、Lookout 独立。 |

不新增攻击规则。ReleasePoint 仅提供起点，按原战斗事件时序发射。朝向 aimLocal 用于取炮口或默认前向，不与弹道伤害重复计算。部件配合摆动时，骑手、刀、披风应同步跟随主体偏移。

## 复核边界

Blender 4.2 逐件回导并检查面积、索引有效性、底面、包围盒和上限。glTF Validator 全部零错误、零警告。Three.js 检查节点、顶点色、部件绕轴转动和四个发射点的从属关系。另计算部件间最近顶点到对方表面的距离，按手机模型尺寸折算；该项仅作显著悬空的筛查，不排除动作极限时局部穿插。风圈为刻意与船体分开的特效，未纳入接触距离。单张 360 CSS px 排演使用 2× 缓冲，48° 正交俯角，Boss 最大边取 68 px，德里战象 60.68 px，炮车 37 px。旧版黄金禁卫在侧面图中为盾的侧缘，不能据此推断原盾不存在。此处未改产品代码，真实镜头、战斗时序、触控与真机性能尚待接入验证。

重建入口是 studio/frontier.py，可设置 V2_CARDS 如 B-03,E-13 限定重建。其后依次执行 studio/inspect-frontier.cjs 和 studio/check-frontier.cjs。

