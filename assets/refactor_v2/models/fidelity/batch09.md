# 第九批 · 回回炮配重和炼金工坊盘管

[主版](../../review/fidelity/batch09.webp) · [轻量版](../../review/fidelity/lod09.webp) · [360 主版](../../review/fidelity/mobile09.webp) · [360 轻量](../../review/fidelity/mobile09_lod1.webp) · [九张器械原画](../../review/fidelity/reference09.webp)

[覆盖表](../../fidelity-overrides.json) 只追加第 62–67 项，SHA-256 为 `f7714576d984c70dee04e53a5b348123bf4e6fc7c313fb8bbd3575f9bfb6d723`。前 61 项按原顺序序列化仍为 `06c643c53cd598a959509bfc136fc7eed31b6ebd92f595b207765af3831d2d58`。单独[六项增量](../../studio/next09.json) 不应重复拼接。累计 38 卡 67 件候选，其余 F-14 三件、C 档 73 件保留。

## 四卡复核

- **F-03 回回炮 Lv4–6，修形。** 旧主轴与投臂确有接合，吊绳不缺。重新分离固定支撑与活动配重后，三阶每件的配重与斜柱有 34 对面相交，与侧横梁有 32 对，直接转动会穿架。新件将两只配重收进内侧独立悬挂，轮轴、绞盘、两名操作员、投石索和石弹按原画重建。Lv4 木梁与皮衣，Lv5 加青布与银箍，Lv6 金梁、青金轴饰和红衣。随等级保留双配重和双人剪影。
- **T-06 炼金工坊 Lv1–3，修形。** 旧管两端确实接触锅和收液罐。旧 Lv1、2 的徽饰到锅体未直接接合，顶点到面的双向采样约 33.1、16.3 mm，非严格最小值。Lv2 与饰边有 6 对接触，不能笼统判为悬空。Lv3 已接锅。依原画三阶统一改为入锅铜座、架高的接液瓶、帐篷和盘管。Lv1 一圈、Lv2 一又四分之一圈、Lv3 两圈，递增侧罐、锅饰和红檐。炉火使用几何色块，未另加动态火焰。
- **F-14 攻城槌营地 Lv4–6，保留。** 原撞木和吊索相接，静态及沿局部 X 平移 ±0.04、±0.08 个原建模单位的四个假设位置均不碰轮和斜架。仅用于检查直线通道，原件仍为单网格，未增加可运动骨链。
- **H-09 哲别，保留第八批。** 两档重验共 84 个拉弓和松弦姿态，手弦误差低于 0.000001 m。另在 Head 局部 Y 上从 −0.12 到 +0.12 rad 取七点，主轻鹰头最小采样净距分别 11.94、13.81 mm。未组合极限转头与手臂动作。

[重分组旧件和假设行程](../../review/fidelity/rig-source09.json) 用 Blender 回导原网格与旧生成器坐标比对后按部件取 BVH 面交。旧件没有嵌入动作，上述相交为修形依据，不代表游戏动作已触发。

## 资产与接口

[Sculta 0.4.7 配方](../../studio/sculta09/recipe.sculta) · [封闭报告](../../studio/sculta09/report.json) · [自交复核](../../review/fidelity/sculta09.json) · [Blender 组装脚本](../../studio/mill09.py) · [验证记录](../../review/fidelity/validation09.json)

三种铜盘管与一组投石兜各有主轻档，共 8 个封闭件，Sculta 检查无警告，Blender BVH 未发现非共顶点面自交。实际采用的 OBJ SHA-256 为 `28626549b3aed199efa77c218b41759d7167daa979a385a726c8b90884fa6526`。封闭检查范围仅限上述 8 件，布面等游戏网格不要求封闭。

- +Y 向上，+X 为对敌轴。所有 phase 为 null，保留旧 mesh 节点名，Dye / Gilt 加顶点色，无外链图。无内嵌 clips。按 source、assetId、level、phase 精确选取记录，轻量用主项叠加 lod1 字段。始终取实际 ReleasePoint 的世界坐标。
- F-03 共 13 骨。Frame、RearR、RearL、ForeR、ForeL、Winch、Boom、BallastR、BallastL、Sling、Stone、CrewR、CrewL。ReleasePoint 位于 Sling 下。每个未变形的 SkeletonUtils.clone 初始化一次 [trebuchet09](trebuchet09.mjs)。pose 接收相对于静态位置的投臂角，自动夹在 ±0.16 rad 内，配重和吊索反转保持下垂。投臂抬高时释放点上移。每件 17 个离散位置测试配重、吊索、弹石对车架、车轮、绞盘、人员的避让，以及配重与臂、吊索与石弹的接触。主轴与投臂是接合处，未作为碰撞对。车轮与双人靴底贴地。绞盘含支架，不应整组转动。人物为固定工作姿势。
- T-06 共 7 骨。Hearth、Kettle、Vapour、Serpent、Rack、Flask、Awning。ReleasePoint 在 Vapour 下供药液起效时取点，盘管是连续固定件。不可独立大幅移动瓶、盘管或炉锅。炉架、侧桌和帐脚落地，检查瓶身与托架、盘管与瓶颈和蒸汽柱、蒸汽柱与锅面接合。

```js
const pose = trebuchet09(instance)
pose(-0.16, false) // 蓄力，出手前取消则回到 pose(0,false)
pose(angle, false) // 实际攻击时间推进至 +0.16
const socket = pose(0.16, true) // 仅释放事件时，缩小兜内石弹
const from = socket.getWorldPosition(new THREE.Vector3())
pose(recoverAngle, true) // 弹道独立
pose(0, false) // 重装
```

## 开销和逐件记录

六个原件 4944 tris、345004 B，主版 9611 tris、1017912 B，轻量 5540 tris、632116 B。三组几何缓冲分别 331232、993970、608248 B，不含 GPU、骨骼和 JS 实例开销。主版为保住人形、轮廓与器械而超出 F-03 的 1500、T-06 的 800 tris 目标。六件轻量均在目标内，低档优先单独加载。路径分别相对 assets/models 和 assets/refactor_v2。

### F-03 · trebuchet_counterweight · Lv4

| 档位与文件 | tris | 字节 | SHA-256 |
|---|---:|---:|---|
| 原 `towers/trebuchet_counterweight_lv4.glb` | 888 | 62572 | `4c830d3740c2919e5e52f7198dcfa1c352d6e2bac0ec264d48dcf22bccc2d029` |
| 主 `models/fidelity/trebuchet_counterweight_lv4.glb` | 1822 | 189660 | `d6d21b1d3ec3b6e99482fabe364c4bbf44d7944a36946a6bf32f3073654e28f1` |
| 轻 `models/fidelity/lod1/trebuchet_counterweight_lv4.glb` | 1058 | 119656 | `1ada9fedc066be49e2f05968e9a458a821a9c322277c1f16716a735296af9a98` |

XYZ 尺寸主 / 轻为 0.9 × 0.68209 × 0.70004 / 0.9 × 0.6774 × 0.70004 m。静态出口主 / 轻为 [0.393845, 0.501981, 0.000000] / [0.393845, 0.501981, 0.000000] m。

### F-03 · trebuchet_counterweight · Lv5

| 档位与文件 | tris | 字节 | SHA-256 |
|---|---:|---:|---|
| 原 `towers/trebuchet_counterweight_lv5.glb` | 954 | 66932 | `5014fa6e815211e7302e291cb7f9dc29ff518542509463240716462ccf9f1b99` |
| 主 `models/fidelity/trebuchet_counterweight_lv5.glb` | 1936 | 201892 | `aee0c49e3e228768794245709fec5481ad29cd7a0e266f32507b47f0eed203ca` |
| 轻 `models/fidelity/lod1/trebuchet_counterweight_lv5.glb` | 1172 | 133132 | `883e8db836d1f02511fcb60b5f5dc077ecd5eda5cb31a175577e53eea0cbb363` |

XYZ 尺寸主 / 轻为 0.9 × 0.68209 × 0.70004 / 0.9 × 0.6774 × 0.70004 m。静态出口主 / 轻为 [0.393845, 0.501981, 0.000000] / [0.393845, 0.501981, 0.000000] m。

### F-03 · trebuchet_counterweight · Lv6

| 档位与文件 | tris | 字节 | SHA-256 |
|---|---:|---:|---|
| 原 `towers/trebuchet_counterweight_lv6.glb` | 1050 | 73336 | `9a22519e213ede4c891d21a23dcb96d11b6b1ac2acab9f7e83cb984e57cbac1a` |
| 主 `models/fidelity/trebuchet_counterweight_lv6.glb` | 2056 | 213848 | `67441628e856cce1741ee7c31764b95082875bc4273674295ca3df168d128102` |
| 轻 `models/fidelity/lod1/trebuchet_counterweight_lv6.glb` | 1236 | 140380 | `129478df8692c774be0463ea47b107f7bf9b6f19ca711ed1db57bdba1c1540df` |

XYZ 尺寸主 / 轻为 0.9 × 0.68209 × 0.70004 / 0.9 × 0.6774 × 0.70004 m。静态出口主 / 轻为 [0.393845, 0.501981, 0.000000] / [0.393845, 0.501981, 0.000000] m。

### T-06 · ilkhan_alchemy · Lv1

| 档位与文件 | tris | 字节 | SHA-256 |
|---|---:|---:|---|
| 原 `towers/ilkhan_alchemy_lv1.glb` | 620 | 43220 | `74598ea0d3a24395d1084a6f94c4d4d8bbd760633bf0a9b805794d99e6a93e21` |
| 主 `models/fidelity/ilkhan_alchemy_lv1.glb` | 1093 | 118916 | `2db455ef1c7f806456e9e96b2283d31b777e9855b8e4945c4253c3d9668bb9d5` |
| 轻 `models/fidelity/lod1/ilkhan_alchemy_lv1.glb` | 607 | 70276 | `db91db9536e854817e337cb4c56e3377abd57d87b4f531ee9f383e54d168514f` |

XYZ 尺寸主 / 轻为 0.78 × 0.6124 × 0.39561 / 0.78 × 0.61971 × 0.39649 m。静态出口主 / 轻为 [0.034969, 0.340822, 0.048370] / [0.026192, 0.344589, 0.047155] m。

### T-06 · ilkhan_alchemy · Lv2

| 档位与文件 | tris | 字节 | SHA-256 |
|---|---:|---:|---|
| 原 `towers/ilkhan_alchemy_lv2.glb` | 684 | 47392 | `2e01e44ae4e27a70d063931160ea18eff613fb1f823dc10847ba3cd25a2b0620` |
| 主 `models/fidelity/ilkhan_alchemy_lv2.glb` | 1252 | 136044 | `1097cb023d6b664e017ccce746107ff6eda4428216b7345d781411d5b720a096` |
| 轻 `models/fidelity/lod1/ilkhan_alchemy_lv2.glb` | 683 | 78744 | `c32d719dcb03cc085d4135b9ef5e8d3bd45c34f27a96254f783ce574f9287e12` |

XYZ 尺寸主 / 轻为 0.78 × 0.61387 × 0.40161 / 0.78 × 0.62124 × 0.40255 m。静态出口主 / 轻为 [0.034969, 0.340822, 0.045374] / [0.026192, 0.344589, 0.044126] m。

### T-06 · ilkhan_alchemy · Lv3

| 档位与文件 | tris | 字节 | SHA-256 |
|---|---:|---:|---|
| 原 `towers/ilkhan_alchemy_lv3.glb` | 748 | 51552 | `a159bf5ff5b814c7cacf90c164ac4c56424de3a79f142eb932e2e8b902dc86a3` |
| 主 `models/fidelity/ilkhan_alchemy_lv3.glb` | 1452 | 157552 | `567a234951539cde71044253ac418697d4f411d58348a0f907eab2ac6986e455` |
| 轻 `models/fidelity/lod1/ilkhan_alchemy_lv3.glb` | 784 | 89928 | `58cc49f585332d62325e5c4764ce3630dee51caf79b8cb4538a0896f73a93cea` |

XYZ 尺寸主 / 轻为 0.78 × 0.61455 × 0.40816 / 0.78 × 0.62203 × 0.4092 m。静态出口主 / 轻为 [0.035429, 0.340380, 0.042870] / [0.026620, 0.344184, 0.041588] m。

## 验收边界

12 个新增 GLB 均经 Blender 4.2 导出回读、网格/面积/边界检查、glTF Validator 零错零警告、项目 Three.js 解码与独立克隆。120 个新增骨节点及 12 个出口跟随抽检。验证 JSON 另含 H-09 两档，合计 158 骨、14 个出口。运行 `node assets/refactor_v2/studio/check-mill09.cjs` 可复核，需提供 gltf-validator 依赖。原动态 8 件、portrait、旧覆盖和 27 组图集未改。主轻 360 CSS px 宽预览采用 48° 离线投影，回回炮按 60、工坊按 55 CSS px 设计。未验连续极限碰撞、游戏事件衔接、低档图集同步、手持真机渲染和性能。未改关卡、代码和发布物。
