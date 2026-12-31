# E-05 长刃 · 可选替换层 v2

[替换记录](override-heavy-v2.json) 只替换 enemy_khwarazm_heavy:1，明确指向 manifest-r2.json 里原图和原 map 的哈希。旧表、旧图、r2.mjs 都保留。开发侧先合并旧三表，再按原哈希验证、覆盖同一键，不将增量直接传入 mergeSheets。替换后仍为 27 个唯一键，并且旧图和新图不需要同时解码。打包需显式包含 override-heavy-v2.json 以及 replacement 所指 PNG 与 map。

```js
const sheets = mergeSheets(base, r2, towers)
const d = await fetch('./fallback/override-heavy-v2.json').then(r => r.json())
const old = sheets.get(d.key), next = d.replacement
if (old && d.operation === 'replace' &&
    old.sha256 === d.supersedes.sha256 && old.mapSha256 === d.supersedes.mapSha256 &&
    next.assetId + ':' + next.level === d.key) {
  // 校验替换图、map 后再替换，失败继续用 old
  sheets.set(d.key, next)
}
```

由 studio/heavy07.cjs 和 heavy07.js 加载第六批真实 GLB 的 SwordArm、Blade、Rider、Bridle 和四腿离线渲染。挥刀带动同侧盾，不复用旧枪画面。渲染时临时标记 Blade 上最远的实际刀尖顶点，224 帧逐帧对照蒙皮顶点，容差 0.001 渲染像素。这个标记不写回 GLB。

- 图集 1344 × 1536，单格 96，nominal 65，RGBA 解码约 7.875 MiB。八向依次 E、SE、S、SW、W、NW、N、NE。每向 March 8、Attack 9、Hit 4、Fall 7，共 224 帧。按 frames 中独立的 px、py 对齐脚点，沿用 sample.mjs 的 draw、direction、release 和 r2.mjs 的 sampleR2。
- Attack 的 0.44 秒为近战刀尖命中参考点，八向零基索引为 13、41、69、97、125、153、181、209。releases 的 dx、dy 相对脚点，按 size / nominal 放缩。不生成投射物、不从帧序列再次触发伤害，中断在事件层处理。E-10 未在该层新增。
- [八向和动作证据](../review/heavy07.png) 中青十字为脚点，黄圈为刀尖。[姿态记录](../review/heavy07-motion.json) 和 [校验](../review/heavy07-validation.json) 由 studio/check-heavy07.cjs 等生成。全图每格四侧最小透明余量 9 px，按非零 alpha 到最近边缘计。每向 9 帧 Attack 至少 8 个不同 RGBA。所有脚点在格内，八向帧索引与事件门控已离线核对。未在游戏中加载。

| 文件 | SHA-256 |
|---|---|
| fallback/override-heavy-v2.json | `8e3b300a6afaf1fa425e99fca531e8d0dd04ae72ef66b0e1adedec642bc1765d` |
| fallback/r2.mjs | `d7333cfbca8d13cf63504f5e68866de041ae3db27ed15cd1dc70a17f941b290f` |
| fallback/enemy_khwarazm_heavy_blade_v2.png | `e42625ff62d821ff3936f7e079e27dc3835fd572efa8338bb651e03556cfda1b` |
| fallback/enemy_khwarazm_heavy_blade_v2.json | `5074d00cd1bf688fe4631e52656bfad4d98e5a8785bfba70790e1e8df650cdaf` |
