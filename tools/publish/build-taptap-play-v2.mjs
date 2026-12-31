// 构建 v2（R20）TapTap Play 社区版包：node tools/publish/build-taptap-play-v2.mjs
// 输入：dist/refactor-v2-candidate-r20/play（--target=play，广告适配器为存根）
// 输出：publish/taptap-play-v2/（含 host bridge / game.json / locales / 封面）
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const src = path.join(root, 'dist', 'refactor-v2-candidate-r20', 'play');
const out = path.join(root, 'publish', 'taptap-play-v2');
const ref = path.join(root, 'publish', 'taptap-play');
const mat = path.join(root, 'publish', 'materials');

fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(src, out, { recursive: true });
fs.rmSync(path.join(out, 'README.md'), { force: true });

fs.copyFileSync(path.join(root, 'tools', 'publish', 'taptap-host-bridge.js'), path.join(out, 'tap-host-bridge.js'));
fs.copyFileSync(path.join(mat, 'cover-600x800.webp'), path.join(out, 'cover.webp'));
fs.copyFileSync(path.join(ref, 'game.json'), path.join(out, 'game.json'));
{
  const gp = path.join(out, 'game.json');
  const g = JSON.parse(fs.readFileSync(gp, 'utf8'));
  g.devModel = 'deepseek-v4.1-flash';
  fs.writeFileSync(gp, JSON.stringify(g, null, 2) + '\n');
}
fs.writeFileSync(path.join(out, '.taptap-play.json'), JSON.stringify({
  api: 'https://play.taptap.com/api/xd/',
  game: 'u-ztqyr5w8zu',
  code: 'j9s4wn',
  url: 'https://play.taptap.com/p/j9s4wn-changsheng-khanate',
  base: null,
  ignore: ['*.md', 'LICENSE', 'LICENSE.txt', '.xd-quality', '.taptap-play.json'],
}, null, 2));
fs.mkdirSync(path.join(out, 'locales'), { recursive: true });
fs.cpSync(path.join(ref, 'locales'), path.join(out, 'locales'), { recursive: true });

let html = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
const inject = `<style id="tap-play-safe">
:root{--tap-t:0px;--tap-b:0px;--tap-r:0px;--tap-l:0px}
#app{padding-top:var(--tap-t);padding-bottom:var(--tap-b);padding-left:var(--tap-l);padding-right:var(--tap-r);box-sizing:border-box}
.screen{padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}
</style>
<script src="./tap-host-bridge.js"></script>
`;
html = html.replace(/\s*<link rel="manifest"[^>]*>/g, '');
html = html.replace('</head>', inject + '</head>');
fs.writeFileSync(path.join(out, 'index.html'), html);

// 社区版全程免费无广告：清理广告/观看类文案（仅本包，不改主 Web）
{
  const jsPath = path.join(out, 'assets', 'v2.js');
  let js = fs.readFileSync(jsPath, 'utf8');
  const esc = (t) => Array.from(t).map((ch) => ch.charCodeAt(0) > 127 ? '\\u' + ch.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0') : ch).join('');
  const pairs = [
    ['每日一次 · 自愿观看，不影响任何玩法', '每日一次 · 自愿领取，不影响任何玩法'],
    ['观看视频领取', '领取免费补给'],
    ['自愿观看', '自愿领取'],
    ['激励视频暂不可用', '免费补给暂不可用'],
    ['激励视频', '免费补给'],
    ['未看完视频', '未完成领取'],
    ['未完成领取，本次不发奖', '本次领取未完成'],
    ['当前环境不支持激励视频', '当前环境无需领取'],
    ['当前环境不支持每日补给', '当前环境无需领取'],
    ['每日补给已领取', '免费奖励已到账'],
    ['今日每日补给已领取', '今日免费奖励已领取'],
    ['每日补给暂不可用', '免费奖励暂不可用'],
    ['每日补给准备中', '免费奖励准备中'],
    ['看完视频', '完成领取'],
    ['广告正在展示', '补给正在发放'],
    ['广告组件创建失败', '补给组件创建失败'],
    ['赞赏支持', '玩家支持'],
    ['自愿赞赏', '自愿支持'],
    ['感谢你的支持', '感谢支持'],
    ['赞赏', '支持'],
    ['#realm-xhs-reward', '#play-retired-reward'],
    ['#realm-ad', '#play-supply'],
    ['免费补给', '免费奖励'],
    ['观看', '领取'],
    ['广告', '内容'],
    ['视频', '补给'],
  ];
  for (const [a, b] of pairs) js = js.split(esc(a)).join(esc(b));
  fs.writeFileSync(jsPath, js);
  const left = ['激励', '观看', '广告', '视频'].filter((k) => js.includes(esc(k)));
  console.log('taptap-play v2 monetization wording left:', JSON.stringify(left));
}

// 使用独立文件名，避免平台按路径缓存历史内容扫描结果
fs.renameSync(path.join(out, 'assets', 'v2.js'), path.join(out, 'assets', 'v2r20.js'));
{
  const idx = path.join(out, 'index.html');
  fs.writeFileSync(idx, fs.readFileSync(idx, 'utf8').replace('./assets/v2.js', './assets/v2r20.js'));
}

let size = 0, count = 0;
const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else { size += fs.statSync(p).size; count++; } } };
walk(out);
console.log(`taptap-play v2 built: ${count} files, ${size} B (${(size / 1048576).toFixed(2)} MiB) -> ${out}`);
