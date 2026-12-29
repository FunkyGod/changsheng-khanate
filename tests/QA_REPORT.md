# QA 测试报告（自动生成）

- 生成时间：2026-12-29T02:15:23.752Z
- 阶段：all
- 构建产物：.\dist\web
- 环境：Node v22.13.0 / Chromium <Chrome 可执行文件路径，CHROME_PATH 可覆盖>
- 总计：**PASS 907 / FAIL 0 / WARN 2 / PENDING 0 / INFO 28**

| 套件 | PASS | FAIL | WARN | PENDING | INFO |
| --- | ---: | ---: | ---: | ---: | ---: |
| data_validation | 624 | 0 | 0 | 0 | 0 |
| assets_validation | 8 | 0 | 0 | 0 | 1 |
| e2e_core | 231 | 0 | 0 | 0 | 15 |
| platform_xhs | 28 | 0 | 2 | 0 | 3 |
| platform_douyin | 5 | 0 | 0 | 0 | 4 |
| platform_taptap | 11 | 0 | 0 | 0 | 5 |

## ⚠️ platform_xhs 警告项（2）

- zip 超过建议目标 2 MiB — 2.64 MiB
- JS 兼容性提示（可能为误报/需转译确认） — assets/game.js Array.at (ES2022 运行时 API，需核实是否业务方法)

---

## 最终深度审查与优化验收（Lead 复核，2026-12-29 10:15）

- 被测构建：`dist/web` 最终优化版，`assets/game.js` sha256 `245cd6e0c1e9a31ec974cb0afd6e3cd2793dc7d1986a25bd71203ff2f7749353`（10:07:22）。
- 自动化总验（`node tests/scripts/run_all.mjs --phase all --root dist/web`）：**907 PASS / 0 FAIL / 2 WARN**（数据 624、模型资产 8、E2E 231、小红书 28、TapTap 11、抖音 5）。
- 深度审查复测（Lead 独立执行）：`audit_repros.mjs` exit 0（360×640 N16–N20 真实触摸 5/5 + 上滑后 5/5）；`audit_ui_maps.mjs` exit 0（四视口 overlaps=[]、actOverlaps=[]、coveredNodes=[]、clipped=[]、small=0、20/20 点选）；`audit_nodes20.mjs` exit 0（20/20 胜利、20/20 三星、262/262 波、0 失败）；`audit_scene_fx.mjs` exit 0（8 类攻击/7 地图/143 GLB/17 Boss 阶段/压力/容量/暂停冻结）；`audit_boss_hero.mjs` exit 0；`audit_current_smoke.mjs` 48 PASS / 0 FAIL。
- 策划/平衡：`check_display_names.py` PASS（246 键/敏感词 0 命中/20 节点一致）；`verify_balance.py` exit 0；`squad_simulator.py` exit 0。
- 最终平台包：小红书 `9740b47efee6fc79…`（2.64MB/205 文件，28 PASS/0 FAIL/2 WARN）；TapTap `da55ac58736dfe62…`（4.67MB，11 PASS/0 FAIL）；抖音 `22dd11464fe1f0c1…`（0.37MB，5 PASS/0 FAIL，check 0 errors/7 非阻断 warnings）。
- 结论：R3-01~R3-07 与 R-01/D-01~D-07 均已关闭；无已知阻断缺陷；剩余 2 条 WARN 与真机/平台上传验证项见交付说明。
