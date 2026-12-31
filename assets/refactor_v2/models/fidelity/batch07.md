# 第七批 · 冰壁、角弓与号嘴

[主版对照](../../review/fidelity/batch07.webp) · [轻量对照](../../review/fidelity/lod07.webp) · [360 主版](../../review/fidelity/mobile07.webp) · [360 轻量](../../review/fidelity/mobile07_lod1.webp) · [主版拉弓](../../review/fidelity/draw07.webp) · [轻量拉弓](../../review/fidelity/draw07_lod1.webp) · [低档重骑接入](../../fallback/HEAVY07.md)

[覆盖表](../../fidelity-overrides.json) 第 55–58 项，SHA-256 为 `f699c67961ea14feac6f3b6ae832f2078599cd00262b14db1306b2f842f2069b`。前 54 项按原顺序序列化哈希 `a237481dd0a608f83e4fe509a6aeb1edd971d4b5dca4f77bbd7ae4b4d943de3e`。source 相对 assets/models/，file 与 lod1.file 相对 assets/refactor_v2/，按 source、assetId、level、phase 精确匹配。主轻只取一套。

## 旧模型复核

[原件数据](../../review/fidelity/source07.json) 来自 studio/source07.py。按旧生成器调用点归类零件，顶点位置与真实 GLB 回导点集双向核对，最大误差小于 0.0000001 m。每一对记录的是 BVH 相交面配对数与顶点到对侧表面的采样距离。距离值不能代替完整净距，尤其是两面中部相交时。

- B-04 二阶段一侧冰晶和号角有 10 对相交面。两侧冰晶均未检出与臂或手相交，旧表中的前臂重叠属于视角遮挡。两阶段的手都没有握到号角管，P1 的采样间隔约 0.0173 m，故同步修正 P1。新的冰壁在背侧留开口朝向剑与号角。两套 P2 角臂至冰壁的最小三角面净距不小于 0.159 m，号角不小于 0.220 m，剑不小于 0.122 m。净距计算覆盖点到面及线段内部最近点，已先排除相交。P1 衣摆后展，P2 收起以避开冰片，两个阶段主体高度相差约 1.3%。
- H-10 的 Hand1 到弦、Hand-1 到弓分别约 0.0710 m、0.0243 m。参考图呈挥令姿势，本批为战斗态搭箭姿势，保留发辫、狼齿、皮甲和角弓，不含独立指令表演。
- H-13 的旧号嘴与口部无接触，采样间隔约 0.040 m。现用 Lips 和 Mouthpiece 锚点对齐，主轻静态误差均小于 0.000001 m，号身与握持手、号嘴与头部另有实际网面接合。号口外扩方向保留，不将宽口端塞到脸上。

## 制作与驱动

Sculta 0.4.7 实际生成角弓扫掠件、号角旋转体、晶壁放样件和对应轻量版。[配方](../../studio/sculta07/recipe.sculta) · [OBJ](../../studio/sculta07/model.obj) · [检查报告](../../studio/sculta07/report.json)。六件源零件各自封闭，非流形边和退化面均为零。Blender 4.2 的 studio/crown07.py 直接读 OBJ 的顶点和面，调整朝向、晶簇高度和倾角，配合角色网格编组、上色、绑定和导出。封闭性仅针对六件独立源零件。运行 GLB 使用 Dye 与 Gilt 顶点色和刚性单权重骨架，底心原点，+Y 朝上，+X 朝前。没有内嵌 clips。

- B-04 两阶段用 Arm1 → Hand1 → Horn 控制持号侧，Arm-1 → Hand-1 → Weapon 控制剑。P2 独有 IceWall 骨骼，随 Root，不随上身。它是蒙皮分组，不能通过 bone.visible 隐藏网格。阶段切换以产品事件换件。
- H-13 保留原 13 根骨骼及所有父链，增加 Shield。左手盾随 Hand1，号角 Weapon 随 Hand-1。吹号期间优先共同驱动 Body。单独转头或抬号需要同步校正 Lips 与 Mouthpiece。H-13 和 B-04 均没有弹体出口。
- H-10 保留 13 根旧骨与旧父链，新增 StringHigh、StringLow、Arrow，合计 16 骨。Weapon 在 Hand-1 下，两个弦段与箭均在 Weapon 下。发射定位 ReleasePoint 固定在箭托前，局部 +X。TipHigh、TipLow 是弓梢，DrawGrip 在 Hand1，Nock 是箭尾处的弦心。搭箭时手跟随弦心，释放时 Nock 回弹而 DrawGrip 留在脸侧。Arrow 只代表手上搭的箭，弹道由游戏另建。使用 SkeletonUtils.clone 后在未变形状态初始化 [jelme-draw.mjs](jelme-draw.mjs)，每个实例只初始化一次。它控制两段弦、箭、Arm1 与 Hand1，调用期间不要另写这四类变换或移动持弓臂超出关节范围。

```js
import { jelmeDraw } from './jelme-draw.mjs'
const pose = jelmeDraw(clone)
pose(0, false) // 搭箭
pose(1, false) // 满弓，蓄力期间在 0 与 1 间插值
// 仅在真实发射事件发生时
const socket = pose(1, true)
clone.updateMatrixWorld(true)
socket.getWorldPosition(projectileOrigin)
pose(0, true)  // 随后逐步放松手，弦已回位
pose(0, false) // 下一次搭箭
```

取消或控制中断时降低 draw 并保持 released=false，不从预览帧触发发射。已离弦的弹体独立运行。驱动器不调度时间和战斗逻辑。手臂使用二段定长逆运动学，弦段沿各骨局部 Y 缩放。随附驱动器在 2 套共 84 个姿态检查握点、弓梢、两段弦末端以及选定的手臂、箭、躯干避让。最大跟踪误差小于 0.00000003 m，释放后手与弦心分离约 0.0876 m。没有验证任意叠加动作或所有极限姿态。

## 预算和文件

| 卡片 | source | assetId | level / phase | 原 / 主 / 轻面数 | 原卡目标 | 主 / 轻字节 | 骨数 |
|---|---|---|---|---:|---:|---:|---:|
| B-04 | bosses/boss_bela_p1.glb | boss_bela | 1 / 1 | 1048 / 1260 / 734 | 1400 | 137548 / 84556 | 14 |
| B-04 | bosses/boss_bela_p2.glb | boss_bela | 2 / 2 | 1240 / 1612 / 954 | 1400 | 173912 / 108488 | 15 |
| H-10 | heroes/hero_jelme_piece.glb | hero_jelme | 1 / null | 742 / 1084 / 661 | 700 | 120712 / 79116 | 16 |
| H-13 | heroes/hero_rum_sultan_piece.glb | hero_rum_sultan | 1 / null | 786 / 1312 / 720 | 720 | 142684 / 82384 | 14 |

原四件 3,816 面、336,956 字节。主版 5,268 面、574,856 字节。轻量 3,069 面、354,544 字节。三套 bufferViews 分别为 322,936、556,164、335,906 字节，不代表真机显存。主版的 P2 和两位英雄高于近景面数目标。轻量均满足近景目标，建议手机优先使用，未按中远景预算验收。

| 卡片 | 源 SHA-256 | 主 SHA-256 | 轻 SHA-256 |
|---|---|---|---|
| B-04 L1 | `1eb1cb664667b74c969dbab333ab6539a6b2c71f8e7fa8295f7b5f3505bbd56d` | [`30e9f7f8f18d6a62668c347512f479786c3b37bcac059a36cab6719baaa428ca`](boss_bela_p1.glb) | [`a953e194fb453bb98aaae047198091a54cb0713f729868676c75e67ab6d2d02f`](lod1/boss_bela_p1.glb) |
| B-04 L2 | `b2a39f6860254a681f8e9f93f4c82c914be51c7b268cf950199c12d67a471e88` | [`da71ea83275c2e0c5c2a6ed245be6765d02433fd1d4227fb743ed1084887c814`](boss_bela_p2.glb) | [`bfa5d6c506fa32627ebbfd592899e55b2637a21689cca02e7768fe9ae6fe6a87`](lod1/boss_bela_p2.glb) |
| H-10 L1 | `e263c4ccb9660236f46480a18ee5cc96e94b930fd130c8e3ed97cba57e3504ba` | [`10b3c4d7cb1f3ca9e78bc01ee0c16e4a3b9a90f3d35e7b813e403deed4e892fd`](hero_jelme_piece.glb) | [`ee32ebd652ca43b61f40f5ec8d668812d52c59598ea96d87e6d14625b868ed13`](lod1/hero_jelme_piece.glb) |
| H-13 L1 | `0dcc8a2328f87cb0a2b5c331f9141a110ef425adda5f8057cf30c1744ef1e715` | [`2c2846c712d8ab6035b6d1c7342ef15e0f39589b0827d14fade168b76c51be9f`](hero_rum_sultan_piece.glb) | [`a43c01acbcecd51afb6e4250dcf93a254223c265249bf5a22f9a35ea0c2140ba`](lod1/hero_rum_sultan_piece.glb) |

驱动器 SHA-256 为 `067870edd31f4f0435fabb40774e33f87c936a4af295f5617f426834fdf9b10c`。[验证记录](../../review/fidelity/validation07.json) 由 studio/check-crown.cjs 生成。8 件通过 Blender 回导、glTF 零错误零警告、Three 解码与骨架独立克隆。静态 114 处指定连接均有交点，80 组避让无穿插。360 图是 2 倍采样、正交 48°、Boss 68 与英雄 48 CSS px 的离线比例排演。未接产品、未改战斗代码，动画衔接、低档切换与真机性能待测。
