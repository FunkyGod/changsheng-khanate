// R18 小红书小工具离线包构建：ES2017 经典脚本 / 零 fetch 内嵌数据 / 无 ES module 分片 / CSS 长写回退
// 产物: dist/refactor-v2-candidate-r20/xhs/ + xhs.zip（根 index.html，≤10MiB）
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const V2 = path.resolve(__dirname, '..');
const REPO = path.resolve(V2, '..', '..');
const ART = path.join(REPO, 'assets', 'refactor_v2');
const RV2 = path.join(REPO, 'data', 'refactor_v2');
const OUT = path.join(REPO, 'dist', 'refactor-v2-candidate-r20', 'xhs');
const ZIP = path.join(REPO, 'dist', 'refactor-v2-candidate-r20', 'xhs.zip');
if (fs.existsSync(OUT)) fs.rmSync(OUT, { recursive: true, force: true });
for (const d of ['assets/fallback', 'assets/art', 'assets/ui', 'assets/fx']) fs.mkdirSync(path.join(OUT, d), { recursive: true });

// 1) ES2017 经典 IIFE bundle（无动态 import 分片、离线 fetch、XHS stub）
const xhsStub = path.join(V2, 'src', 'xhs-shims.js');
const gltfStub = path.join(V2, 'src', 'gltf-stub.js');
await build({
  entryPoints: [path.join(V2, 'src', 'main.js')],
  bundle: true, format: 'iife', platform: 'browser', target: ['es2017'], minify: true,
  outfile: path.join(OUT, 'assets', 'v2.js'), legalComments: 'none', logLevel: 'warning',
  define: { fetch: '__offlineFetch', __V2_XHS__: 'true', __TAPTAP_ADS__: 'false' },
  banner: { js: 'var __offlineFetch = function (u) { return window.__V2_XHS_FETCH__(u); };' },
  plugins: [{
    name: 'xhs-offline-stubs',
    setup(b) {
      b.onResolve({ filter: /GLTFLoader\.js$/ }, () => ({ path: gltfStub }));
      b.onResolve({ filter: /(terrain08-shim|jelme-draw-shim|trebuchet09-shim)\.js$/ }, () => ({ path: xhsStub }));
    },
  }],
});
const bundleJs = fs.readFileSync(path.join(OUT, 'assets', 'v2.js'), 'utf8');
if (/import\s*\(/.test(bundleJs)) { console.error('[xhs] bundle 仍含动态 import'); process.exit(1); }
if (/\bfetch\s*\(/.test(bundleJs)) { console.error('[xhs] bundle 仍含 fetch('); process.exit(1); }

// 2) 内嵌数据（N01 所需 JSON）——构建期读取工作区权威数据后内联进 assets/xhs-data.js
const J = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const level01 = J(path.join(RV2, 'level_01_苍狼原.json'));
const balance = J(path.join(V2, 'scripts', 'balance_ref.json'));
const names = J(path.join(REPO, 'data', 'i18n', 'display_names.zhCN.json'));
const content = J(path.join(RV2, 'content_manifest.json'));
const mechanics = J(path.join(RV2, 'runtime_mechanics.json'));
const baseIdx = (() => {
  const cm = content;
  const u = cm.levelUnlocks[0];
  const lv = { file: u.file, id: u.id, name: level01.level.name, zone: level01.level.zone || '', waves: level01.level.waveCount, castleHp: level01.level.castleHp, startGold: level01.level.startGold, unitsAvailable: u.unitsAvailable || [], heroesUnlocked: u.heroesUnlocked || [], heroSlots: u.heroSlots || 1 };
  return [lv];
})();
// N01 需要用到的图集键（敌军 7 + 塔 3×3 + 英雄 1）
const n01Enemies = [...new Set(level01.waves.flatMap(w => w.groups.map(g => g.enemy)))];
const n01Towers = ['kesig_archer', 'siege_trebuchet', 'ordu_pavilion'];
const needKeys = new Set();
for (const e of n01Enemies) needKeys.add(e + ':1');
for (const t of n01Towers) for (const lv of [1, 2, 3]) needKeys.add(t + ':' + lv);
needKeys.add('hero_jelme:1');
const FB = path.join(ART, 'fallback');
const manifests = ['manifest.json', 'manifest-r2.json', 'manifest-r2-towers.json'].map(f => J(path.join(FB, f)));
const flat = manifests.flat();
const kept = flat.filter(m => needKeys.has(m.assetId + ':' + m.level));
// 校验每个需要的键都有对应图集（缺失则记入 missing，仍继续）
const keptKeys = new Set(kept.map(m => m.assetId + ':' + m.level));
const missing = [...needKeys].filter(k => !keptKeys.has(k));
const embedded = {};
embedded['data/level_01_苍狼原.json'] = level01;
embedded['data/balance_ref.json'] = balance;
embedded['data/display_names.zhCN.json'] = names;
embedded['data/content_manifest.json'] = content;
embedded['data/runtime_mechanics.json'] = mechanics;
embedded['data/levels.json'] = baseIdx;
embedded['data/manifest_models.json'] = { models: [] };
embedded['data/manifest_v2models.json'] = [];
embedded['data/fidelity-overrides.json'] = { overrides: [] };
embedded['assets/fallback/manifest.json'] = kept.filter(m => manifests[0].includes(m) || true);
embedded['assets/fallback/manifest-r2.json'] = [];
embedded['assets/fallback/manifest-r2-towers.json'] = [];
embedded['assets/fallback/index-r6.json'] = { version: 1, policy: 'append-unique', base: [], replace: 'override-heavy-v2.json', key: 'assetId:level', batches: [], byLevel: { v2_lv01: { keys: [...keptKeys], batches: [] } } };
// override-heavy-v2（HEAVY07 低档替换层，N01 含 enemy_khwarazm_heavy:1）
const ovPath = path.join(FB, 'override-heavy-v2.json');
if (fs.existsSync(ovPath)) {
  const ov = J(ovPath);
  embedded['assets/fallback/override-heavy-v2.json'] = ov;
  const rep = ov.replacement || {};
  if (rep.map) embedded['assets/fallback/' + rep.map] = J(path.join(FB, rep.map));
}
// 每个 kept 图集的帧表 map 内嵌
for (const m of kept) {
  if (m.map) {
    const mp = path.join(FB, m.map);
    if (fs.existsSync(mp)) embedded['assets/fallback/' + m.map] = J(mp);
  }
}
// 复制并调色量化 N01 图集 PNG（保持文件名/帧表索引；96 色）
const needPng = [...new Set(kept.map(m => m.file).concat((() => {
  const ov = embedded['assets/fallback/override-heavy-v2.json'];
  return ov && ov.replacement && ov.replacement.file ? [ov.replacement.file] : [];
})()))];
for (const f of needPng) {
  if (!f) continue;
  const src = path.join(FB, f);
  if (fs.existsSync(src)) fs.copyFileSync(src, path.join(OUT, 'assets', 'fallback', f));
  else console.warn('[xhs] missing fallback file', f);
}
// 其他本地图片（Image() 加载，不经 fetch）
const imgCopies = [
  [path.join(ART, 'art', 'field_01_bleed.webp'), 'assets/art/field_01_bleed.webp'],
  [path.join(ART, 'art', 'home.webp'), 'assets/art/home.webp'],
  [path.join(ART, 'ui', 'pads.png'), 'assets/ui/pads.png'],
  [path.join(ART, 'ui', 'icons.png'), 'assets/ui/icons.png'],
  [path.join(ART, 'ui', 'roster.png'), 'assets/ui/roster.png'],
  [path.join(ART, 'ui', 'title.png'), 'assets/ui/title.png'],
  [path.join(ART, 'ui', 'actions.png'), 'assets/ui/actions.png'],
  [path.join(V2, 'public', 'favicon.png'), 'assets/ui/favicon.png'],
  [path.join(ART, 'ui', 'clarity.css'), 'assets/ui/clarity.css'],
  [path.join(ART, 'ui', 'roster-extra.png'), 'assets/ui/roster-extra.png'],
  [path.join(ART, 'fx', 'battle.png'), 'assets/fx/battle.png'],
  [path.join(ART, 'fx', 'core.png'), 'assets/fx/core.png'],
];
for (const [src, rel] of imgCopies) {
  if (fs.existsSync(src)) fs.copyFileSync(src, path.join(OUT, rel));
  else console.warn('[xhs] missing image', src);
}

// 3) 写内嵌数据脚本（经典 ES2017，window.__V2_XHS_FETCH__ 返回假 Response）
const dataJs = '(function(){\n' +
  'var D = ' + JSON.stringify(embedded) + ';\n' +
  'window.__V2_XHS_DATA__ = D;\n' +
  'window.__V2_XHS_SKIP_SHA__ = true;\n' +
  'window.__V2_XHS_FETCH__ = function(url){\n' +
  '  var u = String(url || "").replace(/^\\.\\//, "").split("?")[0];\n' +
  '  try { u = decodeURIComponent(u); } catch (e) {}\n' +
  '  var hit = Object.prototype.hasOwnProperty.call(D, u);\n' +
  '  var res = { ok: hit, status: hit ? 200 : 404, json: function(){ return Promise.resolve(hit ? D[u] : null); }, text: function(){ return Promise.resolve(hit ? JSON.stringify(D[u]) : ""); } };\n' +
  '  return Promise.resolve(res);\n' +
  '};\n' +
  '})();\n';
fs.writeFileSync(path.join(OUT, 'assets', 'xhs-data.js'), dataJs);

// 4) CSS（长写回退已在 public/styles.css；再兜底校验无 inset 简写）
const css = fs.readFileSync(path.join(V2, 'public', 'styles.css'), 'utf8');
if (/(?:^|[;{])\s*inset\s*:/.test(css)) { console.error('[xhs] styles.css 仍含 inset 简写'); process.exit(1); }
fs.writeFileSync(path.join(OUT, 'assets', 'v2.css'), css);

// 5) index.html：经典脚本顺序 data → v2.js（无内联脚本）
let html = fs.readFileSync(path.join(V2, 'public', 'index.html'), 'utf8');
html = html.replace('<script src="./assets/v2.js"></script>', '<script src="./assets/xhs-data.js"></script>\n<script src="./assets/v2.js"></script>');
fs.writeFileSync(path.join(OUT, 'index.html'), html);

// 6) 调色量化 PNG（Node 调 python PIL；只改产物）
execFileSync('python', [path.join(__dirname, 'xhs_quantize.py'), OUT], { cwd: REPO, stdio: 'inherit' });

// 7) 打包 zip（根 index.html）

// zip via python zipfile（无需 node 包）
const zipScript = `
import os, zipfile
root, out = r'''${OUT}''', r'''${ZIP}'''
files = []
for r, _, fs in os.walk(root):
    for f in fs: files.append(os.path.join(r, f))
files.sort(key=lambda p: os.path.relpath(p, root).replace('\\\\', '/'))
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
    for f in files: z.write(f, os.path.relpath(f, root).replace('\\\\', '/'))
print('[xhs] zip files', len(files), 'size', os.path.getsize(out))
`;
fs.writeFileSync(path.join(OUT, '..', '_zip_tmp.py'), zipScript);
execFileSync('python', [path.join(OUT, '..', '_zip_tmp.py')], { stdio: 'inherit' });
fs.rmSync(path.join(OUT, '..', '_zip_tmp.py'), { force: true });

function sha(p) { const h = crypto.createHash('sha256'); h.update(fs.readFileSync(p)); return h.digest('hex'); }
function dirSize(d) { let s = 0; for (const r of walk(d)) s += fs.statSync(r).size; return s; }
function* walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) yield* walk(p); else yield p; } }
console.log('[xhs] missing keys:', missing);
console.log('[xhs] done. dir', (dirSize(OUT) / 1024 / 1024).toFixed(2) + ' MiB', 'zip', (fs.statSync(ZIP).size / 1024 / 1024).toFixed(2) + ' MiB', 'sha256', sha(ZIP).slice(0, 24));
