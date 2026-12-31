import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const GAME_ROOT = path.resolve(__dirname, '..');          // game/
const REPO_ROOT = path.resolve(GAME_ROOT, '..');          // 项目根

// ---- 受控输出：--rev=r2 独立轮次候选；--out= 显式指定；--target 分平台子目录；绝不覆盖基线/旧候选/旧发布包 ----
const argOut = process.argv.find(a => a.startsWith('--out='));
const argTarget = process.argv.find(a => a.startsWith('--target='));
const argRev = process.argv.find(a => a.startsWith('--rev='));
const REV = argRev ? argRev.split('=')[1] : 'r2';
const optimizePack = process.argv.includes('--optimize-pack');
const TARGET = argTarget ? argTarget.split('=')[1] : 'web';
const VALID_TARGETS = ['web', 'xhs', 'douyin', 'taptap', 'play'];
if (!VALID_TARGETS.includes(TARGET)) { console.error('[v2-build] unknown target', TARGET); process.exit(1); }
const BASE_OUT = argOut ? path.resolve(REPO_ROOT, argOut.slice(6)) : path.join(REPO_ROOT, 'dist', 'refactor-v2-candidate-' + REV);
const OUT = path.join(BASE_OUT, TARGET);
const isXhs = TARGET === 'xhs';
const isPlay = TARGET === 'play';
// 基线与旧发布包/旧候选保护
for (const guard of ['dist/refactor-v2', 'dist/refactor-v2-candidate', 'dist/refactor-v2-candidate-r2', 'dist/refactor-v2-candidate-r3', 'dist/refactor-v2-candidate-r4', 'dist/refactor-v2-candidate-r4-frozen', 'dist/refactor-v2-candidate-r5', 'dist/refactor-v2-candidate-r5-frozen', 'dist/refactor-v2-candidate-r6', 'dist/refactor-v2-candidate-r6-frozen', 'dist/refactor-v2-candidate-r7', 'dist/refactor-v2-candidate-r8', 'dist/refactor-v2-candidate-r9', 'dist/refactor-v2-candidate-r10', 'dist/refactor-v2-candidate-r11', 'dist/refactor-v2-candidate-r12', 'dist/refactor-v2-candidate-r13', 'dist/refactor-v2-candidate-r14', 'dist/refactor-v2-candidate-r15', 'dist/refactor-v2-candidate-r16', 'dist/refactor-v2-candidate-r17', 'dist/refactor-v2-replay-r2', 'dist/refactor-v2-replay-r4', 'dist/refactor-v2-replay-r4-frozen', 'dist/refactor-v2-replay-r5', 'dist/refactor-v2-replay-r5-frozen', 'dist/refactor-v2-replay-r6', 'dist/refactor-v2-replay-r6-frozen', 'dist/refactor-v2-replay-r8', 'dist/refactor-v2-replay-r12', 'dist/web', 'dist/xiaohongshu', 'dist/taptap', 'dist/douyin']) {
  const g = path.resolve(REPO_ROOT, guard);
  if (OUT === g || OUT.startsWith(g + path.sep)) { console.error('[v2-build] REFUSED: output would overwrite protected', guard); process.exit(1); }
}

function copyDir(src, dst, filter) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dst, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    if (filter && !filter(e.name)) continue;
    const s = path.join(src, e.name), d = path.join(dst, e.name);
    if (e.isDirectory()) copyDir(s, d, filter);
    else fs.copyFileSync(s, d);
  }
}
function dirSize(dir) {
  let t = 0;
  if (!fs.existsSync(dir)) return 0;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    t += e.isDirectory() ? dirSize(p) : fs.statSync(p).size;
  }
  return t;
}

console.log('[v2-build] bundling to', OUT, '(target:', TARGET + ')');
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

const plugins = [];
if (isPlay) {
  plugins.push({
    name: 'v2-taptap-ads-stub',
    setup(b) {
      b.onResolve({ filter: /taptap-ads\.js$/ }, () => ({ path: path.join(__dirname, 'src', 'taptap-ads-stub.js') }));
    },
  });
}
if (isXhs) {
  plugins.push({
    name: 'v2-no-gltf',
    setup(b) {
      b.onResolve({ filter: /GLTFLoader\.js$/ }, () => ({ path: path.join(__dirname, 'src', 'gltf-stub.js') }));
    },
  });
}

await build({
  entryPoints: [path.join(__dirname, 'src', 'main.js')],
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: ['es2017'],
  minify: optimizePack,
  outfile: path.join(OUT, 'assets', 'v2.js'),
  loader: { '.css': 'css', '.json': 'json' },
  legalComments: 'none',
  plugins,
  define: { __V2_XHS__: isXhs ? 'true' : 'false', __TAPTAP_ADS__: (isXhs || isPlay) ? 'false' : 'true', __PLAY_COMMUNITY__: isPlay ? 'true' : 'false' },
  logLevel: 'warning',
});

// 样式（保持长写，不压缩）
fs.copyFileSync(path.join(__dirname, 'public', 'styles.css'), path.join(OUT, 'assets', 'v2.css'));
fs.copyFileSync(path.join(__dirname, 'public', 'index.html'), path.join(OUT, 'index.html'));
// 运行时动态 import shim（调色/拉弓驱动）
for (const f of ['terrain08-shim.js', 'jelme-draw-shim.js', 'trebuchet09-shim.js']) {
  if (fs.existsSync(path.join(__dirname, 'public', f))) fs.copyFileSync(path.join(__dirname, 'public', f), path.join(OUT, f));
}
if (fs.existsSync(path.join(__dirname, 'public', 'favicon.png'))) {
  fs.mkdirSync(path.join(OUT, 'assets', 'ui'), { recursive: true });
  fs.copyFileSync(path.join(__dirname, 'public', 'favicon.png'), path.join(OUT, 'assets', 'ui', 'favicon.png'));
}

// 数据（权威契约 + 平衡派生源 + 演义化显示名 + 20 关索引）
fs.mkdirSync(path.join(OUT, 'data'), { recursive: true });
const RV2 = path.join(REPO_ROOT, 'data', 'refactor_v2');
for (const f of fs.readdirSync(RV2).filter(x => /^level_\d+/.test(x) && x.endsWith('.json'))) {
  fs.copyFileSync(path.join(RV2, f), path.join(OUT, 'data', f));
}
fs.copyFileSync(path.join(__dirname, 'scripts', 'balance_ref.json'), path.join(OUT, 'data', 'balance_ref.json'));
fs.copyFileSync(path.join(REPO_ROOT, 'data', 'i18n', 'display_names.zhCN.json'), path.join(OUT, 'data', 'display_names.zhCN.json'));
if (fs.existsSync(path.join(RV2, 'content_manifest.json'))) fs.copyFileSync(path.join(RV2, 'content_manifest.json'), path.join(OUT, 'data', 'content_manifest.json'));
if (fs.existsSync(path.join(RV2, 'runtime_mechanics.json'))) fs.copyFileSync(path.join(RV2, 'runtime_mechanics.json'), path.join(OUT, 'data', 'runtime_mechanics.json'));
// 关卡索引（策划 manifest.levelUnlocks + 关卡名/波数）
{
  const cm = JSON.parse(fs.readFileSync(path.join(RV2, 'content_manifest.json'), 'utf8'));
  const idx = [];
  for (const u of cm.levelUnlocks) {
    const f = u.file;
    let lv = { file: f, id: u.id, name: f.replace(/^level_\d+_/, '').replace('.json', ''), zone: '', waves: 0, castleHp: 20, startGold: 0, unitsAvailable: u.unitsAvailable || [], heroesUnlocked: u.heroesUnlocked || [], heroSlots: u.heroSlots || 1 };
    try {
      const d = JSON.parse(fs.readFileSync(path.join(RV2, f), 'utf8'));
      lv.name = d.level.name; lv.zone = d.level.zone || ''; lv.waves = d.level.waveCount; lv.castleHp = d.level.castleHp; lv.startGold = d.level.startGold;
    } catch (e) { console.warn('[v2-build] level index warn', f, e.message); }
    idx.push(lv);
  }
  fs.writeFileSync(path.join(OUT, 'data', 'levels.json'), JSON.stringify(idx, null, 1));
}

// 美术 v2 资产（已审核接入范围）
const ART = path.join(REPO_ROOT, 'assets', 'refactor_v2');
fs.mkdirSync(path.join(OUT, 'assets', 'art'), { recursive: true });
fs.copyFileSync(path.join(ART, 'art', 'field_01_bleed.webp'), path.join(OUT, 'assets', 'art', 'field_01_bleed.webp'));
fs.copyFileSync(path.join(ART, 'art', 'home.webp'), path.join(OUT, 'assets', 'art', 'home.webp'));
copyDir(path.join(ART, 'ui'), path.join(OUT, 'assets', 'ui'));
copyDir(path.join(ART, 'fx'), path.join(OUT, 'assets', 'fx'));
// 派生动态模型（带 clips/releaseTime，manifest 在 assets/refactor_v2/models/）
if (fs.existsSync(path.join(ART, 'models'))) {
  // 仅 8 动态 GLB + manifest（fidelity/portrait 另走 allowlist）
  copyDir(path.join(ART, 'models'), path.join(OUT, 'assets', 'v2models'), n => n !== 'fidelity' && !n.startsWith('npc_mongol_blue_portrait'));
  fs.copyFileSync(path.join(ART, 'models', 'manifest.json'), path.join(OUT, 'data', 'manifest_v2models.json'));
}
// regions 无路底图 + 道具图集（02+ 关）
const REGIONS = path.join(ART, 'regions');
if (fs.existsSync(REGIONS)) {
  fs.mkdirSync(path.join(OUT, 'assets', 'regions'), { recursive: true });
  for (const f of fs.readdirSync(REGIONS).filter(x => x.endsWith('.webp') || x.endsWith('.png'))) {
    fs.copyFileSync(path.join(REGIONS, f), path.join(OUT, 'assets', 'regions', f));
  }
  const rm = JSON.parse(fs.readFileSync(path.join(REGIONS, 'manifest.json'), 'utf8'));
  fs.writeFileSync(path.join(OUT, 'data', 'regions_manifest.json'), JSON.stringify(Object.assign({}, rm, { props: './assets/regions/props.png' })));
}
// fallback 透明动作图集（降级渲染档）
const FALLBACK = path.join(ART, 'fallback');
if (fs.existsSync(FALLBACK)) {
  fs.mkdirSync(path.join(OUT, 'assets', 'fallback'), { recursive: true });
  for (const f of fs.readdirSync(FALLBACK).filter(x => x.endsWith('.png') || x.endsWith('.json'))) {
    fs.copyFileSync(path.join(FALLBACK, f), path.join(OUT, 'assets', 'fallback', f));
  }
}
// 地域配色候选（batch08：N02-N20 调色，N01 冻结不启用；terrain08.mjs 纯函数随包）
for (const f of ['palettes08.json', 'terrain08.js']) {
  if (fs.existsSync(path.join(ART, 'regions', f))) fs.copyFileSync(path.join(ART, 'regions', f), path.join(OUT, 'assets', 'regions', f));
}
// 低档替换层（HEAVY07：supersedes 校验后按原键覆盖，不拼表）
const OVR = path.join(ART, 'fallback', 'override-heavy-v2.json');
if (fs.existsSync(OVR)) {
  fs.copyFileSync(OVR, path.join(OUT, 'assets', 'fallback', 'override-heavy-v2.json'));
  const ov = JSON.parse(fs.readFileSync(OVR, 'utf8'));
  const rep = ov.replacement || {};
  for (const f of [rep.file, rep.map]) {
    if (f && fs.existsSync(path.join(ART, 'fallback', f))) fs.copyFileSync(path.join(ART, 'fallback', f), path.join(OUT, 'assets', 'fallback', f));
  }
}
// XHS 裁剪：小工具容器（单页离线、无 WebGL/大文件）——仅保 N01 契约 + 精灵图集 + 核心资产
if (isXhs) {
  const keepData = ['level_01_苍狼原.json', 'levels.json', 'content_manifest.json', 'runtime_mechanics.json', 'balance_ref.json', 'display_names.zhCN.json', 'manifest.json', 'manifest-r2.json', 'manifest-r2-towers.json', 'override-heavy-v2.json', 'fidelity-overrides.json', 'regions_manifest.json'];
  for (const f of fs.readdirSync(path.join(OUT, 'data'))) {
    if (!keepData.includes(f) && f.endsWith('.json')) fs.rmSync(path.join(OUT, 'data', f));
  }
  // 精灵图集只保 N01 相关（8 组），砍 fidelity GLB/肖像/旧 v2models
  const keepFb = ['manifest.json', 'manifest-r2.json', 'manifest-r2-towers.json', 'override-heavy-v2.json', 'enemy_steppe_scout', 'enemy_xiliao_archer', 'enemy_xiliao_foot', 'hero_jelme_piece', 'hero_muqali_piece', 'siege_trebuchet_lv', 'kesig_archer_lv', 'ordu_pavilion_lv', 'ilkhan_alchemy_lv'];
  for (const f of fs.readdirSync(path.join(OUT, 'assets', 'fallback'))) {
    if (!keepFb.some(k => f.startsWith(k))) fs.rmSync(path.join(OUT, 'assets', 'fallback', f));
  }
  for (const d of ['fidelity', 'v2models']) fs.rmSync(path.join(OUT, 'assets', d), { recursive: true, force: true });
  const lvPath = path.join(OUT, 'data', 'levels.json');
  if (fs.existsSync(lvPath)) {
    const lv1 = JSON.parse(fs.readFileSync(lvPath, 'utf8'));
    fs.writeFileSync(lvPath, JSON.stringify(lv1.slice(0, 1)));
  }
  // GLB manifest 空表（xhs 无 GLB，fetch 后走空列表分支）
  fs.writeFileSync(path.join(OUT, 'data', 'manifest_models.json'), JSON.stringify([]));
  fs.writeFileSync(path.join(OUT, 'data', 'manifest_v2models.json'), JSON.stringify([]));
  fs.rmSync(path.join(OUT, 'models'), { recursive: true, force: true });
  fs.rmSync(path.join(OUT, 'assets', 'art', 'field_01_bleed.webp'), { force: true });
}
// R5/R6 契约覆盖（策划交付 data/refactor_v2/r5|r6/*.r{5,6}.json；r6 优先；只覆盖构建产物）
for (const sub of ['r5', 'r6', 'r7', 'r8', 'r9', 'r10', 'r11', 'r12']) {
  const dir = path.join(REPO_ROOT, 'data', 'refactor_v2', sub);
  if (!fs.existsSync(dir)) continue;
  for (const f of fs.readdirSync(dir).filter(x => /\.r[5-9]\.json$|\.r1[012]\.json$/.test(x))) {
    const m = f.match(/^level_(\d+)_/);
    if (!m) continue;
    const target = fs.readdirSync(path.join(OUT, 'data')).find(x => x.startsWith('level_' + m[1] + '_') && x.endsWith('.json') && !x.includes('.frozen.'));
    if (target) fs.copyFileSync(path.join(dir, f), path.join(OUT, 'data', target));
  }
}
// fidelity override（allowlist，后续关卡英雄/骑射/Boss 精确替换；不复制参考照片/studio）
const FIDELITY = path.join(ART, 'models', 'fidelity');
if (fs.existsSync(FIDELITY) && fs.existsSync(path.join(ART, 'fidelity-overrides.json'))) {
  const fo = JSON.parse(fs.readFileSync(path.join(ART, 'fidelity-overrides.json'), 'utf8'));
  fs.mkdirSync(path.join(OUT, 'assets', 'fidelity'), { recursive: true });
  // H10/H09 拉弓-松弦驱动（资产侧权威，随包）
  const jd = path.join(FIDELITY, 'jelme-draw.mjs');
  if (fs.existsSync(jd)) { fs.copyFileSync(jd, path.join(OUT, 'assets', 'fidelity', 'jelme-draw.js')); }
  // F03 回回炮 pose 驱动（batch09）
  const t9 = path.join(FIDELITY, 'trebuchet09.mjs');
  if (fs.existsSync(t9)) fs.copyFileSync(t9, path.join(OUT, 'assets', 'fidelity', 'trebuchet09.js'));
  fs.mkdirSync(path.join(OUT, 'assets', 'fidelity'), { recursive: true });
  const files = new Set((fo.overrides || []).map(o => o.file.split('/').pop()));
  for (const f of files) {
    const src = path.join(FIDELITY, f);
    if (fs.existsSync(src)) fs.copyFileSync(src, path.join(OUT, 'assets', 'fidelity', f));
  }
  fs.copyFileSync(path.join(ART, 'fidelity-overrides.json'), path.join(OUT, 'data', 'fidelity-overrides.json'));
}

// 模型（143 GLB 全量，离线可跑；xhs 目标跳过）
if (!isXhs) {
  fs.mkdirSync(path.join(OUT, 'models'), { recursive: true });
  copyDir(path.join(GAME_ROOT, 'public', 'models'), path.join(OUT, 'models'));
  const manifest = JSON.parse(fs.readFileSync(path.join(GAME_ROOT, 'public', 'models', 'manifest.json'), 'utf8'));
  fs.writeFileSync(path.join(OUT, 'data', 'manifest_models.json'), JSON.stringify(manifest));
}

// 可选包体优化（R14+）：只改构建产物，不改源资产/权威表
if (optimizePack) {
  execFileSync('python', [path.join(__dirname, 'scripts', 'optimize_pack.py'), OUT, REPO_ROOT], { cwd: REPO_ROOT, stdio: 'inherit' });
}

// TapTap 上传包要求全 ASCII 路径：关卡契约文件按序号重命名，并同步各引用（仅构建产物）
if (TARGET === 'taptap' || isPlay) {
  const dataDir = path.join(OUT, 'data');
  const map = new Map();
  for (const f of fs.readdirSync(dataDir)) {
    const m = f.match(/^level_(\d+)_(.+)\.json$/);
    if (m) map.set(f, `level_${m[1]}.json`);
  }
  for (const [from, to] of map) fs.renameSync(path.join(dataDir, from), path.join(dataDir, to));
  const repl = [];
  for (const [from, to] of map) {
    repl.push([from, to]);
    const esc = Array.from(from).map(ch => ch.charCodeAt(0) > 127 ? '\\u' + ch.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0') : ch).join('');
    repl.push([esc, to]);
  }
  const walkText = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) { walkText(p); continue; }
      if (!/\.(json|js|html)$/.test(e.name)) continue;
      let t = fs.readFileSync(p, 'utf8');
      let changed = false;
      for (const [a, b] of repl) { if (t.includes(a)) { t = t.split(a).join(b); changed = true; } }
      if (changed) fs.writeFileSync(p, t);
    }
  };
  walkText(OUT);
  console.log('[v2-build] taptap ascii-renamed level files:', map.size);
}

// 源码说明同步进产物（避免只在产物保留旧 README）
if (fs.existsSync(path.join(__dirname, 'README.md'))) {
  fs.copyFileSync(path.join(__dirname, 'README.md'), path.join(OUT, 'README.md'));
}

console.log('[v2-build] done. size: %.2f MB (%s)', (dirSize(OUT) / 1024 / 1024).toFixed(2), OUT);
