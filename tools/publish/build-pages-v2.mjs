// Cloudflare Pages 构建 v2 站点：node tools/publish/build-pages-v2.mjs
// 本地默认输出 dist/pages-v2/web（不覆盖 v1 的 dist/web）；CI（CF_PAGES=1）才覆盖 dist/web。
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const isCI = process.env.CF_PAGES === '1';
const outBase = 'dist/pages-v2';

execFileSync('node', [path.join(root, 'game', 'v2', 'build.mjs'), `--out=${outBase}`], { cwd: root, stdio: 'inherit' });

const built = path.join(root, outBase, 'web');
const target = isCI ? path.join(root, 'dist', 'web') : built;
if (isCI) {
  fs.rmSync(target, { recursive: true, force: true });
  fs.cpSync(built, target, { recursive: true });
}

// 站点级 Google AdSense / ads.txt / sitemap（与 v1 站点一致）
{
  const ads = 'google.com, pub-2318476626046237, DIRECT, f08c47fec0942fa0\n';
  const sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>https://changsheng.funkygod.vip/</loc></url>\n</urlset>\n';
  fs.writeFileSync(path.join(target, 'ads.txt'), ads);
  fs.writeFileSync(path.join(target, 'sitemap.xml'), sitemap);
  const idx = path.join(target, 'index.html');
  let h = fs.readFileSync(idx, 'utf8');
  if (!h.includes('pub-2318476626046237')) {
    h = h.replace(/<head([^>]*)>/i, '<head$1>\n<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-2318476626046237" crossorigin="anonymous"></script>');
    fs.writeFileSync(idx, h);
  }
}
console.log('[pages-v2] done ->', target);
