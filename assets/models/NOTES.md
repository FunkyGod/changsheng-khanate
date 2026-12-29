# 长生天之弓 · 三维战棋

本目录提供 76 张原画卡对应的 143 个 glTF 2.0 二进制模型。以 `manifest.json` 的 `file` 为相对路径。每个 GLB 自包含网格、材质及 COLOR_0 顶点色。原画只用于造型和配色参考，未修改原图。

| 分类 | 数量 | 选择方式 |
|---|---:|---|
| 基础塔 | 27 | tower，等级 1–3 |
| 分支塔 | 54 | tower，等级 4–6 |
| 设施 | 5 | tower，烽火台 1–2，双鹰同盟营 1–3 |
| 英雄 | 13 | hero，13 根骨骼 |
| 敌军 | 26 | enemy |
| 首领 | 17 | boss，匹配 assetId 和 phase |
| 主帐 | 1 | scene |

先按 `assetId` 精确匹配。双首领分别使用 `boss_viet_java_tran` 与 `boss_viet_java_raden`，两人各自有 P1、P2。拜巴尔斯有 P1、P2、P3。顶层 aliases 仅说明拆分关系。克隆带骨骼的英雄时使用 Three.js SkeletonUtils.clone。

模型按米计，导出为 Y 轴向上，局部前向为 +X。原点在包围盒底面中心，bbox 按 X、Y、Z 记录。塔位公共地台和战斗光效由游戏独立绘制。旗帜与部分装饰使用双面几何。甲片、披风、鞍毯和徽记以鲜艳染料色搭配木质、金属色表现。

本批提供游戏用 LOD0 棋子和静态阶段造型，英雄有骨骼与刚性分件权重。未附动作片段、独立中远景 LOD 或共享纹理图集。技能粒子、半透明潜行、变身过渡和血条由运行时处理。主帐是可独立展示的营地组合。

## 复查与重建

在仓库根目录执行。使用 Blender 4.2、Node 22、游戏已安装的 Three.js 0.160.0，以及可供 Node require 读取的 gltf-validator 2.0.0-dev.3.10 和 sharp 0.35.6。只检查已有 GLB 时执行最后一条命令并省略 --boards。

```powershell
$blender = 'C:/Program Files/Blender Foundation/Blender 4.2/blender.exe'
& $blender --background --factory-startup --python-exit-code 1 --python tools/build_chess.py -- all
& $blender --background --factory-startup --python-exit-code 1 --python tools/preview_chess.py -- all
node tools/check_chess.cjs --boards
```

生成脚本可按 mvp 和 rest 分批执行。它在写入正式路径前逐件回导，检查网格有效性、三角形面积、有限坐标、面数、原点及内嵌资源。预览脚本使用 Blender Cycles 正交相机渲染，临时输出位于 assets/.model-staging。最终评审板与逐件验证数据位于 assets/models_preview。

## 精修评审

模型按最大可用等比尺寸导出。帐门、城门和石阶沿局部 +X，草原轻骑的马首沿 +X，弓手回身向后。金属和染色布料在主要角色及转职塔上分材质，棱镜、药液和部分火焰带自发光。单件最多三个材质。模型保留卡片定义的主辅色，受光面与暗面另有深浅层次。

- `../models_preview/board.png` 展示 50 个代表模型。由 `node tools/board_chess.cjs` 使用本机 Chrome 和 game 下的 playwright-core、Three.js 渲染，沿用游戏相机俯角、光照、旋转和缩放。陈列间距、台座和背景仅供评审。
- `views_hero1–3.webp`、`views_boss1–4.webp`、`views_tower1–6.webp`、`views_enemy1–6.webp` 展示正面、侧面、等距三个角度，塔和设施取最高级。全等级另见 `tower1–3.webp`。
- `validation.json` 逐件记录 glTF 检查、Three.js 包围盒、骨骼数和颜色核查。每个指定色的误差为所有顶点中最接近该色的顶点与目标 sRGB 的最大通道差，单位为 0 至 255。它只检查用色是否存在，不衡量面积或屏幕受光后的色差。
- `optimization.json` 保留本轮前后逐件 SHA-256、字节数和三角面数。`GLB.sha256` 按相对文件路径排序，每行由 SHA-256、两个空格、相对路径和 LF 组成。两表是本轮快照。下次迭代可在重建前保存 manifest 的 models 数组并为每项补上 bytes 和 sha256，重建后用 `node tools/check_chess.cjs --baseline=基线文件路径` 重新比较。

