# 修形批次 01 · 骑乘与回马箭

[覆盖表](../../fidelity-overrides.json) 以 source 相对于 assets/models/ 精确匹配，复核 assetId、level、phase。替换文件为 fileBase + file。未匹配则走原资源。已接入的动态资产和人物照片版各用原先的清单，避免兜底匹配覆盖动作。

[原画与新旧模型对照](../../review/fidelity/batch01.webp) · [360 CSS px 设计尺寸](../../review/fidelity/mobile01.webp)。对照顺序为旧左新右。使用原画对应等级，Three.js 侧面、斜前、48°俯视。手机画面按 2 倍渲染，英雄 49 px、轻骑塔 42 px、敌弓骑 37 px，合成排演与实际落位测试分开。

| 卡片 | 替换文件 | 三角形 | 上限 | 字节 |
|---|---|---:|---:|---:|
| H-05 | hero_batu_piece.glb | 731 | 740 | 83560 |
| H-11 | hero_muqali_piece.glb | 719 | 720 | 83176 |
| T-04 | chagatai_rider_lv1.glb | 699 | 700 | 49384 |
| T-04 | chagatai_rider_lv2.glb | 726 | 800 | 51176 |
| T-04 | chagatai_rider_lv3.glb | 773 | 800 | 54628 |
| E-25 | enemy_mamluk_archer.glb | 755 | 800 | 53312 |

* 拔都新增 Shield，木华黎新增 Banner。保留原 13 个骨骼名称与亲子关系，新增各 1 根。马与马具挂 Root，转身不带动马头，英雄用 SkeletonUtils.clone，动作按骨名驱动。高低差按新 bbox 计算。抓持与连接处的位置已经按新造型校准。
* 轻骑与弓骑仍是静态 GLB，新增独立 ReleasePoint 空节点，坐标位于箭尖。读取完整 gltf.scene，取该节点世界坐标或以 releasePointLocal 乘场景根的世界矩阵。局部 +X 是马首，箭朝 −X。移动朝向沿路线，静止瞄准时让后方箭头对准目标。三档轻骑依次增加一至三枚铜牌、胸肩甲、马络和衣缘。原版弓本来就向后，本批修正的是箭杆、拉弦手与回射姿势可读性。
* 沿用原模型的静态或骨架接口，无新增动画片段。检查通过 Blender 4.2 重导入、网格有效性、非零三角面积、包围盒与轴向原点，glTF Validator 零错误和警告。Three.js 验证保留所有旧节点名、顶点色和可渲染尺寸。未在产品中播放动作或测试点击。
* 制作源为 studio/fidelity.py，检查与评审板脚本为 studio/inspect-fidelity.cjs。
