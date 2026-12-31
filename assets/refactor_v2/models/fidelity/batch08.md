# 第八批 · 肩鹰、盾带与伏击低姿

[原画、原件与主版](../../review/fidelity/batch08.webp) · [轻量版](../../review/fidelity/lod08.webp) · [360 主版](../../review/fidelity/mobile08.webp) · [360 轻量](../../review/fidelity/mobile08_lod1.webp) · [哲别拉弓](../../review/fidelity/draw08.webp) · [轻量拉弓](../../review/fidelity/draw08_lod1.webp)

[覆盖表](../../fidelity-overrides.json) 仅末尾新增第 59–61 项。整体 SHA-256 为 `06c643c53cd598a959509bfc136fc7eed31b6ebd92f595b207765af3831d2d58`。前 58 项还原第七批序列化的 SHA-256 为 `f699c67961ea14feac6f3b6ae832f2078599cd00262b14db1306b2f842f2069b`。原模型相对 assets/models，主版与轻量均相对 assets/refactor_v2。三者都是 level 1、phase null，+Y 向上，瞄准轴 +X。用主项叠加对应 lod1 字段，每个实例任选一档。没有内嵌 clips。表内骨名是可驱动绑定，不自动产生游戏动作。

## 造型依据与驱动限制

[旧件接合复核](../../review/fidelity/source08.json) · [主轻几何与驱动采样](../../review/fidelity/validation08.json)

**H-09 哲别** 对应 hero_jebe。者勒蔑为 H-10，沿用第七批。旧拉弦手与弦、持弓手与弓均无接触，顶点到对侧表面的采样距离为 0.067751、0.023180 m，非严格最小距离。旧双筒有连接，猎鹰与头部有 4 对面重叠。新件压低重心，跪姿、双箭筒、黑弓和肩鹰按原画调整，猎鹰在 Body 下。静态鹰头净距主轻约 12.71 / 13.84 mm。保留原 13 个骨名及父链，武器随 Hand-1，单独驱动 StringHigh、StringLow、Arrow，标记 TipHigh、TipLow、DrawGrip、Nock 与 ReleasePoint。

复用 [第七批拉弓函数](jelme-draw.mjs)。对未变形的每个 SkeletonUtils.clone 单独初始化，勿并行改写弓臂和弦。Weapon 下的 ReleasePoint 取事件时世界坐标。两档静态模型坐标分别为 [0.110895,0.202284,0.053538] 与 [0.110895,0.202284,0.052744] m。

```js
const pose = jelmeDraw(instance)
pose(t, false) // 蓄力 0→1
// 仅真实出手事件到达时执行以下两行。出手前取消则反向收势，不派发弹道
const socket = pose(1, true)
const start = socket.getWorldPosition(new THREE.Vector3())
pose(recovery, true) // 余势 1→0，弓上箭缩小，已射弹道独立
pose(0, false) // 下轮准备
```

两档各 42 个采样，弦和拉弦握点等被检查的对位误差小于 6×10⁻⁸ m。松弦瞬间手停在颊旁，弦回弹 0.08617 m。释放时间由产品事件给定。

**E-20 条顿骑士** 原盾不穿马颈，先前记录的 18 对相交仅来自盾面十字，未找到手或前臂的支撑。两者到盾的采样约 29.7 / 24.6 mm。用闭合内把手连接 GuardArm → Gauntlet → Enarme → Shield。GripCenter 与 Palm 的距离小于 3×10⁻⁸ m。盾到 Bridle 组静态净距约 96.39 mm。以原画黑十字长盾、浅色披风和骑马轮廓为准，移除旧红方盾、可见长枪与圆底座，光环和阵营圈留给外部效果。攻击数值和玩法未变更。GuardArm 从静态局部 Z 角叠加 ±0.07 rad，五点抽检。无发射点，依赖枪尖的演出不可直接套用。

**E-23 雨林藤甲伏击者** 旧盾臂 5 对面、手刀 22 对面相交，刀盾分离，原有接合成立。原画中一手撑地、另一手贴地持弯刃，旧立姿与原画相差明显。重排膝、双靴和 BracePalm 至地面，保留小盾移到背带上。宽檐笠遮住部分俯视面部，刀手单独绑定 KnifeArm → KnifeHand → Blade，KnifeGrip 与 Palm 重合。KnifeArm 在静态局部 Z 角上 ±0.09 rad，五点抽检。无发射点。水面与隐身由产品处理，需复核蹲姿血条高度、行走和出水衔接。

## 资源与验证

Sculta 0.4.7 的 [正式配方](../../studio/sculta08/parts/recipe.sculta)、[封闭性报告](../../studio/sculta08/parts/report.json) 与 [OBJ](../../studio/sculta08/parts/model.obj) 在 parts 子目录。OBJ SHA-256 为 `16138b7eb6f65ef0ce4497528c23f4f577f5ec92cc6618b15fcca6fac65e0d06`。弓双档、内握把、盾坯、弯刀、斗笠双档共七个封闭件。配方分开放置的零接触仅验证零件排布。父目录的首轮试排不参与组装。Blender 4.2 在 studio/falcon08.py 中取正式网格组装、着色、蒙皮、导出。成品接触按绑定姿态另验。

六件均经 Blender 回导检查、glTF Validator 零错误零警告、项目 Three.js 解码与深克隆、96 次节点局部驱动和两次出口跟随检查。Dye、Gilt 加顶点色，无外链图。原三件 2474 tris / 206988 B，主版 3840 tris / 424476 B，轻量 2174 tris / 254720 B。主轻几何缓冲分别 409664 / 240028 B，未计 JS 对象、骨矩阵、渲染临时资源及 GPU 驱动开销。H-09、E-23 主版允许超原卡目标，以手弓接合与伏地结构为先，三件轻量均在原卡目标内。

### H-09 哲别 · hero_jebe

原画 `heroes/hero_jebe_piece.webp`。卡目标 760 tris。主版 XYZ 尺寸 0.4 × 0.30641 × 0.18642 m，轻量 0.4 × 0.30694 × 0.18873 m。

| 档位与路径 | tris | 字节 | SHA-256 |
|---|---:|---:|---|
| 原 `heroes/hero_jebe_piece.glb` | 764 | 90152 | `9fb5347602ec0a1b969596153537b93d5455ab362ce68ee6fe0677f6d753344e` |
| 主 `models/fidelity/hero_jebe_piece.glb` | 1303 | 144240 | `ccc8d921890f91f9138dd2e42a792371b1b96daea05c6c8deb3b033721c9f156` |
| 轻 `models/fidelity/lod1/hero_jebe_piece.glb` | 717 | 85904 | `9cb7d075544ac2ae636843da1b07bcdd07e98c907e53f1c8a1c18e007cf29255` |

骨骼共 19 个。Root、Leg-1、Boot-1、Leg1、Boot1、Body、Case-1、Case1、Cloak、Head、Falcon、Arm-1、Hand-1、Weapon、StringHigh、StringLow、Arrow、Arm1、Hand1。

### E-20 条顿骑士 · enemy_teutonic_warden

原画 `enemies/enemy_teutonic_warden_concept.webp`。卡目标 1500 tris。主版 XYZ 尺寸 0.68 × 0.72975 × 0.41775 m，轻量 0.68 × 0.72627 × 0.41775 m。

| 档位与路径 | tris | 字节 | SHA-256 |
|---|---:|---:|---|
| 原 `enemies/enemy_teutonic_warden.glb` | 958 | 66112 | `73f4ef9fd7aef138ee8627d6e5fbe4b5cb62c81e6365247b4b8de3081448520c` |
| 主 `models/fidelity/enemy_teutonic_warden.glb` | 1488 | 163300 | `1a99367b7c41defd0213c33d0f8aba7d5a90133f262b1d041951a280a65d220a` |
| 轻 `models/fidelity/lod1/enemy_teutonic_warden.glb` | 878 | 99644 | `4d252f82ac17b9d6b05e72a61a04a822c2f762c2239e828ebd208fc5fb4c5520` |

骨骼共 14 个。Mount、HindR、ForeR、HindL、ForeL、Bridle、Rider、ReinArm、Helm、Mantle、GuardArm、Gauntlet、Enarme、Shield。

### E-23 雨林藤甲伏击者 · enemy_viet_ambusher

原画 `enemies/enemy_viet_ambusher_concept.webp`。卡目标 600 tris。主版 XYZ 尺寸 0.42 × 0.22445 × 0.22825 m，轻量 0.42 × 0.22237 × 0.23085 m。

| 档位与路径 | tris | 字节 | SHA-256 |
|---|---:|---:|---|
| 原 `enemies/enemy_viet_ambusher.glb` | 752 | 50724 | `3f9264bca3e05316ce9f160e50f8933b37dab04e91fd5af45780d81bfd61b3cd` |
| 主 `models/fidelity/enemy_viet_ambusher.glb` | 1049 | 116936 | `8024b4d6f54479a7c55e1f3da18c30ba6755a53b2df7446978207ae2bfd2a484` |
| 轻 `models/fidelity/lod1/enemy_viet_ambusher.glb` | 579 | 69172 | `6cffebc2d0d56a7e1bd504cd4536ec5db3d5e65889679b9f33d892a18cb1e970` |

骨骼共 15 个。Root、Leg-1、Boot-1、Leg1、Boot1、Body、BackStrap、Wicker、Head、Hat、KnifeArm、KnifeHand、Blade、BraceArm、BracePalm。

## 范围

48° 俯视以 360 CSS px 宽、2 倍栅格展示，三件设计尺度分别为 48、60、37 CSS px。图像为离线排演。未验证产品替换、完整行走与攻击动画、所有极端关节组合、天气遮挡、设备帧率或真实内存。原 143 件、前 58 项、动态 8 件、portrait、图集及 r2.mjs 均保留。本批不更新低档动作图集，仍可能与新轮廓有差异。

累计 36 卡 61 件替换候选。保留 [原来 B 档 9 件及 C 档 73 件](../../review/fidelity/triage-107.md)，不将无明显连接问题等同逐像素还原。新增独立的[地域调色样片](../../regions/COLORS08.md)，不改变当前路点和塔位。
