import { build, transform } from 'esbuild';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST_GAME = path.join(__dirname, 'dist', 'web');
const DIST_ROOT = path.join(ROOT, 'dist', 'web');
const target = process.argv.find(a => a.startsWith('--target='));
const TARGET = target ? target.split('=')[1] : 'web';
const skipAssets = process.argv.includes('--skip-assets');
const isXhs = TARGET === 'xhs';
const isTapTapPlay = TARGET === 'taptap-play';
const isBiliToy = TARGET === 'bilibili-toy';
const OUT = isXhs ? path.join(__dirname, 'dist', 'xhs-build') : isTapTapPlay ? path.join(__dirname, 'dist', 'taptap-play-build') : isBiliToy ? path.join(__dirname, 'dist', 'bilibili-toy-build') : DIST_GAME;

function copyDir(src, dst, filter) {
  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dst, entry.name);
    if (filter && !filter(entry.name, s)) continue;
    if (entry.isDirectory()) copyDir(s, d, filter);
    else fs.copyFileSync(s, d);
  }
}
function dirSize(dir) {
  let total = 0;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) total += dirSize(p); else total += fs.statSync(p).size;
  }
  return total;
}

if (!skipAssets) {
  console.log('[build] preparing optimized concept-art assets & data ...');
  execFileSync('python', [path.join(__dirname, 'scripts', 'prepare_assets.py')], { cwd: ROOT, stdio: 'inherit' });
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'assets'), { recursive: true });


// 构建期把内嵌配置中的内部历史名称替换为 display_names 演义化显示名（不修改权威源文件）
function buildSanitizer() {
  const rawNames = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'i18n', 'display_names.zhCN.json'), 'utf8'));
  const map = {};
  (function walk(o, pref) {
    if (!o || typeof o !== 'object') return;
    for (const k of Object.keys(o)) {
      if (k === '$schema') continue;
      const v = o[k];
      const key = pref ? (pref + '.' + k) : k;
      if (typeof v === 'string') { map[key] = v; if (!map[k]) map[k] = v; }
      else walk(v, key);
    }
  })(rawNames, '');
  const dn = (id, fallback) => map[id] || fallback || id;
  return function sanitizeJson(file) {
    const obj = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (obj.meta && obj.towers && obj.enemies) {
      obj.meta.gameTitle = '长生天之弓：汗国纪元';
      (obj.factions || []).forEach(f => { f.name = dn(f.id, f.name); });
      (obj.towers || []).forEach(t => {
        t.name = dn(t.id, t.name);
        Object.values(t.branches || {}).forEach(b => { b.name = dn(b.id, b.name); });
      });
      (obj.specialStructures || []).forEach(s => { s.name = dn(s.id, s.name); });
      (obj.heroes || []).forEach(h => { h.name = dn(h.id, h.name); });
      (obj.enemies || []).forEach(e => { e.name = dn(e.id, e.name); });
      (obj.bosses || []).forEach(b => { b.name = dn(b.id, b.name); });
      (obj.maps || []).forEach(m => { m.name = dn(m.id, m.name); });
      (obj.nodes || []).forEach(n => { n.name = dn('node_' + String(n.id).padStart(2, '0'), n.name); });
      (obj.synergies || []).forEach(sy => { sy.name = dn('syn.' + sy.id, sy.name); });
      if (obj.prestige && Array.isArray(obj.prestige.talents)) obj.prestige.talents.forEach(t => { t.name = dn('talent.' + t.id, t.name); });
      if (obj.metaProgression && Array.isArray(obj.metaProgression.silkTechTree)) obj.metaProgression.silkTechTree.forEach(t => { t.name = dn('tech.' + t.id, t.name); });
      if (obj.metaProgression && obj.metaProgression.endlessSinks && obj.metaProgression.endlessSinks.silverShardShop) obj.metaProgression.endlessSinks.silverShardShop.unlock = '通关「' + dn('node_04') + '」后开放';
    }
    if (obj.nodes && obj.totalWaveCount !== undefined) {
      obj.nodes.forEach(n => { if (n.nodeId != null) n.name = dn('node_' + String(n.nodeId).padStart(2, '0'), n.name); });
    }
    return obj;
  };
}
const sanitize = buildSanitizer();
const sanitizePlugin = {
  name: 'sanitize-display-json',
  setup(b) {
    for (const re of [/game_balance_config\.json$/, /waves_20_nodes\.json$/]) {
      b.onLoad({ filter: re }, (args) => ({ contents: JSON.stringify(sanitize(args.path)), loader: 'json' }));
    }
  },
};

const plugins = isXhs ? [{
  name: 'xhs-no-gltf',
  setup(b) {
    b.onResolve({ filter: /GLTFLoader\.js$/ }, () => ({ path: path.join(__dirname, 'src', 'gltf-stub.js') }));
  },
}] : (isTapTapPlay || isBiliToy) ? [{
  name: 'no-ads',
  setup(b) {
    b.onResolve({ filter: /taptap-ads\.js$/ }, () => ({ path: path.join(__dirname, 'src', 'taptap-ads-stub.js') }));
  },
}] : [];

console.log('[build] bundling ES2017 bundle for', TARGET, '...');
await build({
  entryPoints: [path.join(__dirname, 'src', 'main.js')],
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: ['es2017'],
  minify: false,
  outfile: path.join(OUT, 'assets', 'game.js'),
  loader: { '.css': 'css', '.json': 'json' },
  legalComments: 'none',
  define: isXhs ? { __NO_MODELS__: 'true', fetch: '__offlineRequest', __TAPTAP_ADS__: 'false', __NO_AD_SDK__: 'false' } : { __NO_MODELS__: (isXhs || isBiliToy) ? 'true' : 'false', __TAPTAP_ADS__: (isTapTapPlay || isBiliToy) ? 'false' : 'true', __NO_AD_SDK__: isBiliToy ? 'true' : 'false' },
  plugins: (plugins || []).concat([sanitizePlugin]),
  logLevel: 'warning',
});

// 仅压缩 JS（CSS 保持长写、避免 esbuild CSS 压缩器回退成 Chrome 61 不支持的 inset: 简写）
if (!process.argv.includes('--no-minify')) {
  const jsPath = path.join(OUT, 'assets', 'game.js');
  const rawJs = fs.readFileSync(jsPath, 'utf8');
  const min = await transform(rawJs, { loader: 'js', minify: true, target: ['es2017'], legalComments: 'none' });
  fs.writeFileSync(jsPath, min.code);
}

// index.html (for xhs remove offline fetch/model-related? none in html)
let html = fs.readFileSync(path.join(__dirname, 'public', 'index.html'), 'utf8');
fs.writeFileSync(path.join(OUT, 'index.html'), html);
copyDir(path.join(__dirname, 'public', 'assets'), path.join(OUT, 'assets'));
copyDir(path.join(__dirname, 'public', 'data'), path.join(OUT, 'data'));
if (!isXhs && !isBiliToy) {
  fs.mkdirSync(path.join(OUT, 'models'), { recursive: true });
  if (fs.existsSync(path.join(__dirname, 'public', 'models'))) copyDir(path.join(__dirname, 'public', 'models'), path.join(OUT, 'models'));
}

if (TARGET === 'web') {
  fs.mkdirSync(DIST_ROOT, { recursive: true });
  for (const entry of fs.readdirSync(DIST_ROOT)) {
    fs.rmSync(path.join(DIST_ROOT, entry), { recursive: true, force: true });
  }
  copyDir(DIST_GAME, DIST_ROOT);
}
console.log('[build] done. size: %.2f MB (%s)', (dirSize(OUT) / 1024 / 1024).toFixed(2), OUT);

// [adsense-google] Website-only Google AdSense + sitemap assets
{
  const __adsSite = "https://changsheng.funkygod.vip";
  const __adsWrite = (__dir) => {
    fs.mkdirSync(__dir, { recursive: true });
    fs.writeFileSync(path.join(__dir, 'ads.txt'), "google.com, pub-2318476626046237, DIRECT, f08c47fec0942fa0\n");
    fs.writeFileSync(path.join(__dir, 'sitemap.xml'), "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n  <url><loc>https://changsheng.funkygod.vip/</loc></url>\n</urlset>\n");
    const __idx = path.join(__dir, 'index.html');
    if (fs.existsSync(__idx)) {
      let h = fs.readFileSync(__idx, 'utf8');
      if (!h.includes('pub-2318476626046237')) {
        h = h.replace(/<head([^>]*)>/i, '<head$1>\n<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-2318476626046237" crossorigin="anonymous"></script>');
        fs.writeFileSync(__idx, h);
      }
    }
  };
  if (!isXhs && !isTapTapPlay) { __adsWrite(DIST_GAME); __adsWrite(DIST_ROOT); }
}
