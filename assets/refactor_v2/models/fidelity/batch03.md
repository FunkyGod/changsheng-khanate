# 第三批 · 三名敌军和两名英雄

本批供选择性替换，尚未接入产品。以 [替换表](../../fidelity-overrides.json) 中的 source、assetId、level 和 phase 四项同时匹配，5 件均为 level 1，phase null。source 相对 assets/models/，file 相对 assets/refactor_v2/。源文件与替换文件的完整 SHA-256、包围盒、材质及部件名见表中同名字段。

[原画、旧模、修形三视角](../../review/fidelity/batch03.webp) · [360 CSS px 同屏](../../review/fidelity/mobile03.webp) · [验证明细](../../review/fidelity/validation03.json)

## 接入与预算

| 卡号与 ID | 文件 | 原画卡目标 | 旧 → 新三角面 | 新 GLB 字节 | 图元数 |
| --- | --- | ---: | ---: | ---: | ---: |
| E-06 enemy_desert_assassin | [enemy_desert_assassin.glb](enemy_desert_assassin.glb) | 480 | 578 → 834 | 63972 | 7 |
| E-18 enemy_hungarian_xbow | [enemy_hungarian_xbow.glb](enemy_hungarian_xbow.glb) | 550 | 524 → 872 | 65428 | 6 |
| E-19 enemy_lithuanian_wolf | [enemy_lithuanian_wolf.glb](enemy_lithuanian_wolf.glb) | 850 | 784 → 1663 | 123784 | 10 |
| H-01 hero_genghis | [hero_genghis_piece.glb](hero_genghis_piece.glb) | 800 | 742 → 1760 | 194972 | 2 |
| H-02 hero_subutai | [hero_subutai_piece.glb](hero_subutai_piece.glb) | 780 | 782 → 1545 | 170068 | 2 |

五件合计从 309,720 增至 618,224 字节，增加 308,504 字节。原 3,410 个三角面，现 6,674 个。五件均超出原卡目标，为屈膝、握持、动物关节、披风和服甲增加了几何。cap 是导出时的单件保护上限。五件共 27 个图元，三种敌军每个实例各有 7、6、10 个图元，需实测大量同屏时的提交开销。建议共享几何及材质，按需加载替换模型，设备压力大时回落旧模。

geometryBytes 按 glTF bufferView 字节合计，含蒙皮逆绑定矩阵。5 件由 296,332 增至 586,952 字节，增加 290,620 字节。此数不含运行时对象、骨骼纹理和 GPU 复制，不能当作峰值显存。材质使用双面顶点色，无外链、无内嵌位图。不要覆盖顶点色，透明效果如需改材质先为该实例克隆。

## 造型和驱动

模型基准为米、+Y 向上、底面中心、+X 向前。没有内嵌动作。英雄用 SkeletonUtils.clone 克隆整棵场景，保留旧 13 骨与父子关系。三名敌军为具名刚性部件。使用时记录初始局部变换，按事件从初始姿态叠加小幅转动，取消事件时恢复原姿。独立网格不会自动继承其他同级部件的运动，不能只转躯干。坐骑和角色整体行进由外层实体驱动。

### E-06 荒漠斥候刺客

连肩兜帽、面巾眼孔、铜色镶边披风和双匕前冲姿势。潜行透明度交给状态逻辑。

网格 `Hood · KnifeL · KnifeR · LegL · LegR · Mantle · Torso`

KnifeL 和 KnifeR 的轴心都在肩部，含手臂、握拳和刀身。交替挥击并反向带动 Mantle。Hood 可独立偏转。

### E-18 匈牙利重弩

后膝落地，前脚支撑，弩托抵肩。右手扣机，左手承弩，箭与发射点跟随弩身。

网格 `Head · KneeL · KneeR · Bolt · Stock · Torso`

Stock 含双臂和弩，轴心靠近肩窝。Bolt 是 Stock 子节点，发射时隐藏 Bolt，回装时恢复。KneeL 与 KneeR 连着对应的靴子。

ReleasePoint 绑定 Stock。静止时整模局部坐标为 [0.209994, 0.247806, 0.015083]，aimLocal 为 [0.999879, -0.010999, -0.010999]。

### E-19 立陶宛冰原狼骑

低肩雪狼有独立头颈、下颌、四肢、趾爪和蓬尾。骑手前倾，短矛斜刺，青披风加白纹。

网格 `Brush · ForeL · ForeR · HindL · HindR · HunterCape · Lance · Rider · WolfBody · WolfHead`

WolfHead、Brush、四肢可绕各自连接点转动。Lance 包含持矛手臂，aimLocal 指向近战矛尖。冰迹由战场特效负责。

### H-01 成吉思汗

保留步战，白狼帽补耳、眼、鼻和垂毛，举金弓的手移到远侧，白纛、披裘与胸甲分层。

骨骼 `Root · Body · Head · Cloak · PeltHem · Arm1 · Hand1 · Arm-1 · Hand-1 · Weapon · BowUpper · Standard · Leg-1 · Boot-1 · Leg1 · Boot1`

Arm-1 → Hand-1 → Weapon 保留原链名，掌弓在远侧。BowUpper、Standard、PeltHem 可小幅摆动。没有独立箭和拉弦动作。

ReleasePoint 绑定 Weapon。静止时整模局部坐标为 [0.196560, 0.328327, -0.107388]，aimLocal 为 [0.9865, 0.163759, 0]。

### H-02 速不台

伏身跨骑，屈膝收靴，双刀向两侧展开，补黑鬃、缰绳、马鞍与接肩翠披风。

骨骼 `Root · Body · Head · Cloak · Streamers · Arm-1 · Hand-1 · Weapon · Arm1 · Hand1 · OffBlade · Leg-1 · Boot-1 · Leg1 · Boot1`

主刀 Weapon 随 Hand-1，副刀 OffBlade 随 Hand1。Streamers 继承 Cloak。马体、马腿与鞍具并入 Root，未分腿绑定，不能直接驱动马蹄步态。

E-18 与 H-01 的发射点只有位置标记，没有预设发射时刻。释放由技能实际事件发出。先更新姿态和 matrixWorld，再取 ReleasePoint.getWorldPosition。若瞄准随武器偏转，把 aimLocal 通过静止时父节点整模内旋转的逆变换转入父空间，再应用实时父节点世界旋转。发射前取消不创建弹体，出膛后弹体脱离模型。其余三件无远程发射点。

## 验证范围

Blender 4.2 回导检查网格合法性、顶点色、面积及跨度。glTF Validator 无错误和警告。项目 Three.js 离屏解码新旧文件，复核中心、顶点色与旧节点关系。逐个转动 54 个刚性部件或骨骼 0.09 弧度，两处发射点随父节点移动，重弩箭跟随弩身。指定连接对的静止姿态最近顶点至表面抽查换算最大 0.246 CSS px，不能据此推断任意姿势都无穿插。复查脚本为 studio/raiders.py、studio/raider_detail.py、studio/inspect-raiders.cjs 和 studio/check-raiders.cjs。

同屏图是 360 CSS px 宽的离屏场景局部，2 倍采样，48° 俯视，每组左旧右新。按包围盒最长边折算敌军 37、英雄 49 CSS px。未测产品动画、实际技能时序、设备性能和真机画面。
