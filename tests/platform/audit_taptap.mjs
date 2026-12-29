#!/usr/bin/env node
/**
 * TapTap H5 包静态检查：zip 结构 / 资源完整性 / 外部依赖 / 包体预算 / 禁止开发文件
 * 不登录、不上传、不发布。
 * Usage: node tests/platform/audit_taptap.mjs [--zip <path> | --dir <dir>] [--json <file>] [--quiet]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import { Recorder } from '../scripts/lib/report.mjs';
import { listZip, extractZip, makeTempDir, walkFiles } from './lib/zip-util.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');
const args = process.argv.slice(2);
const quiet = args.includes('--quiet');
const jsonIdx = args.indexOf('--json');
const outFile = jsonIdx >= 0 ? path.resolve(args[jsonIdx + 1]) : path.join(ROOT, 'tests/reports/platform_taptap.json');
const zipIdx = args.indexOf('--zip');
const dirIdx = args.indexOf('--dir');
const rec = new Recorder('platform_taptap', { log: !quiet });
const MIB = 1024 * 1024;

function findZips(dir) {
  const zips = [];
  if (!fs.existsSync(dir)) return zips;
  const walk = (d) => {
    for (const ent of fs.readdirSync(d, { withFileTypes: true })) {
      if (ent.name === 'node_modules' || ent.name === '.git') continue;
      const p = path.join(d, ent.name);
      if (ent.isDirectory()) walk(p);
      else if (/\.zip$/i.test(ent.name)) zips.push(p);
    }
  };
  walk(dir);
  return zips;
}

let zipPath = zipIdx >= 0 ? path.resolve(args[zipIdx + 1]) : null;
let dirPath = dirIdx >= 0 ? path.resolve(args[dirIdx + 1]) : null;
if (!zipPath && !dirPath) {
  const base = path.join(ROOT, 'dist/taptap');
  const zips = findZips(base);
  if (zips.length) {
    zips.sort((a, b) => fs.statSync(b).size - fs.statSync(a).size);
    zipPath = zips[0];
  } else if (fs.existsSync(path.join(base, 'index.html'))) {
    dirPath = base;
  } else {
    rec.pending('dist/taptap H5 包尚未交付', '未找到 dist/taptap/*.zip 或 index.html；产物生成后自动审计');
    rec.printSummary(); rec.write(outFile); process.exit(0);
  }
}

rec.section('TapTap H5 包审计');
let tmp = null;
let rootDir;
try {
  if (zipPath) {
    const zipSha = crypto.createHash('sha256').update(fs.readFileSync(zipPath)).digest('hex');
    rec.info('审计对象', `${path.relative(ROOT, zipPath)} sha256=${zipSha}`);
    const size = fs.statSync(zipPath).size;
    const entries = listZip(zipPath);
    const files = entries.filter((e) => !e.isDir);
    const names = files.map((e) => e.name.replace(/\\/g, '/'));
    rec.check(names.includes('index.html'), 'zip 根目录存在 index.html', `顶层: ${names.slice(0, 8).join(', ')}`);
    rec.check(size <= 30 * MIB, 'TapTap H5 包 ≤30MB（项目总量预算）', `实际 ${(size / MIB).toFixed(2)} MiB`);
    rec.info('zip 体积', `${(size / MIB).toFixed(2)} MiB / ${files.length} 文件`);
    const forbidden = names.filter((n) =>
      /(^|\/)(node_modules|\.git|\.DS_Store)(\/|$)/.test(n) || /\.map$/i.test(n) ||
      /(^|\/)(vite|webpack|rollup|esbuild|tsconfig)\.config\./i.test(n));
    rec.check(forbidden.length === 0, '无开发垃圾文件（node_modules/.git/*.map/构建配置）', forbidden.slice(0, 10).join(', '));
    const htmls = names.filter((n) => /\.html$/i.test(n));
    rec.check(htmls.includes('index.html') && !names.some((n) => n !== 'index.html' && n.endsWith('/index.html')), '入口 index.html 位于根且无嵌套入口', names.filter((n) => n.endsWith('index.html')).join(', '));
    tmp = makeTempDir('qa-taptap-');
    extractZip(zipPath, tmp);
    rootDir = tmp;
  } else {
    rec.info('审计对象', path.relative(ROOT, dirPath));
    rootDir = dirPath;
    rec.check(fs.existsSync(path.join(dirPath, 'index.html')), '目录含 index.html', '缺少 index.html');
  }

  const files = walkFiles(rootDir);
  const rels = files.map((f) => path.relative(rootDir, f).replace(/\\/g, '/'));
  let total = 0;
  for (const f of files) total += fs.statSync(f).size;
  rec.check(total <= 30 * MIB, '解包总体积 ≤30MB', `实际 ${(total / MIB).toFixed(2)} MiB`);
  rec.info('解包构成', `files=${rels.length} total=${(total / MIB).toFixed(2)}MB glb=${rels.filter((r) => r.endsWith('.glb')).length} ` +
    `webp=${rels.filter((r) => r.endsWith('.webp')).length}`);

  const indexHtml = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
  rec.check(/<!doctype\s+html>/i.test(indexHtml), '含 <!DOCTYPE html>');
  const vp = /<meta[^>]+name=["']viewport["'][^>]*content=["']([^"']+)["']/i.exec(indexHtml)?.[1] || '';
  rec.check(/width=device-width/.test(vp) && /viewport-fit=cover/.test(vp), 'viewport 含 width=device-width / viewport-fit=cover', `实际 "${vp}"`);
  const extAttr = [...indexHtml.matchAll(/\b(?:src|href)\s*=\s*["']([^"']+)["']/gi)].map((m) => m[1])
    .filter((u) => /^(https?:)?\/\//i.test(u));
  rec.check(extAttr.length === 0, 'index.html 无外链资源', extAttr.slice(0, 5).join(', '));
  const refs = [...indexHtml.matchAll(/\b(?:src|href)\s*=\s*["']([^"']+)["']/gi)].map((m) => m[1])
    .filter((u) => !/^(https?:|data:|blob:|#)/i.test(u));
  const missingRefs = refs.filter((u) => {
    const rel = u.replace(/^\.\//, '').replace(/^\//, '').split(/[?#]/)[0];
    return rel && !fs.existsSync(path.join(rootDir, rel));
  });
  rec.check(missingRefs.length === 0, 'index.html 引用资源均在包内', missingRefs.slice(0, 10).join(', '));

  // external url scan across code
  const codeFiles = files.filter((f) => /\.(html|css|js|mjs|json)$/i.test(f));
  const hits = [];
  for (const f of codeFiles) {
    const text = fs.readFileSync(f, 'utf8');
    const matches = (text.match(/https?:\/\/[^\s"'`<>)\\]*/g) || []).filter((u) =>
      !/w3\.org|localhost|127\.0\.0\.1|schema\.org|json-schema|github\.com|threejs\.org|mrdoob|example\.com/i.test(u));
    if (matches.length) hits.push({ file: path.relative(rootDir, f), urls: [...new Set(matches)].slice(0, 3) });
  }
  rec.check(hits.length === 0, '包内代码无外链 URL', JSON.stringify(hits).slice(0, 800));

  // CSS external / missing refs
  const cssBad = [];
  for (const f of files.filter((x) => /\.css$/i.test(x))) {
    const rel = path.relative(rootDir, f);
    const src = fs.readFileSync(f, 'utf8');
    if (/url\(\s*["']?https?:\/\//i.test(src)) cssBad.push(`${rel}: external`);
    for (const m of src.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/gi)) {
      const u = m[1];
      if (/^(data:|blob:|#)/i.test(u)) continue;
      const relp = u.replace(/^\.\//, '').split(/[?#]/)[0];
      if (relp && !fs.existsSync(path.join(path.dirname(f), relp)) && !fs.existsSync(path.join(rootDir, relp))) cssBad.push(`${rel}: missing ${u}`);
    }
  }
  rec.check(cssBad.length === 0, 'CSS 无外链/缺失资源', cssBad.slice(0, 8).join('; '));

  // H5 offline: static HTML/JS require no network; local fetch/json allowed for TapTap H5
  const configJsons = rels.filter((r) => /\.json$/i.test(r));
  rec.info('数据文件', configJsons.slice(0, 10).join(', ') || '无');
  if (rels.some((r) => /\.mjs$/i.test(r))) rec.warn('包含 .mjs 文件', '部分小游戏 WebView/静态服务器可能不支持 .mjs MIME');
} catch (e) {
  rec.fail('TapTap 包审计异常', String(e?.stack || e));
} finally {
  if (tmp) fs.rmSync(tmp, { recursive: true, force: true });
}
rec.info('未验证项', '未在 TapTap 开发者后台/云真机上传运行；需用户在平台侧验证');
rec.printSummary();
const out = rec.write(outFile);
console.log(`[REPORT] ${out}`);
process.exit(rec.exitCode());
