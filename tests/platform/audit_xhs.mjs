#!/usr/bin/env node
/**
 * 小红书小工具离线 zip 容器审计（基于 minitool-zip-builder Skill 规范）
 * - zip 根 index.html / 无多余包装目录 / 禁止文件与类型
 * - 容器 CSP：无内联脚本、无行内事件、无 module/import、无外部资源
 * - 设备能力禁用 API 扫描（无网络请求/Worker/WASM/eval 等）
 * - Chrome 61 / ES2017 语法检查（acorn ecmaVersion 2017, script）
 * - 体积上限：Skill 硬限 10 MiB（注意：project docs/09 写 30MB，以严格者为准）
 * 不登录、不上传、不发布。
 * Usage: node tests/platform/audit_xhs.mjs [--zip <path>] [--json <file>] [--quiet]
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import * as acorn from 'acorn';
import { Recorder } from '../scripts/lib/report.mjs';
import { listZip, extractZip, makeTempDir, walkFiles } from './lib/zip-util.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');
const args = process.argv.slice(2);
const quiet = args.includes('--quiet');
const jsonIdx = args.indexOf('--json');
const outFile = jsonIdx >= 0 ? path.resolve(args[jsonIdx + 1]) : path.join(ROOT, 'tests/reports/platform_xhs.json');
const zipIdx = args.indexOf('--zip');
const rec = new Recorder('platform_xhs', { log: !quiet });

const SKILL_DIR = process.env.MINITOOL_SKILL_DIR || path.join(process.env.USERPROFILE || process.env.HOME || '', '.agents/skills/minitool-zip-builder');
const skillAudit = path.join(SKILL_DIR, 'scripts/audit_artifact.py');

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
if (!zipPath) {
  const dir = path.join(ROOT, 'dist/xiaohongshu');
  const zips = findZips(dir);
  if (zips.length === 0 && fs.existsSync(path.join(dir, 'index.html'))) {
    // Packaged directory only, not zipped yet.
    rec.pending('dist/xiaohongshu zip 尚未生成', '发现 dist/xiaohongshu/index.html 但未找到 .zip；先对目录做静态检查建议由打包脚本产出 zip');
    rec.printSummary();
    rec.write(outFile);
    process.exit(0);
  }
  if (zips.length === 0) {
    rec.pending('dist/xiaohongshu/*.zip 尚未交付', '平台适配包生成后自动审计');
    rec.printSummary();
    rec.write(outFile);
    process.exit(0);
  }
  // Prefer zip with "xiaohongshu" or largest
  zips.sort((a, b) => fs.statSync(b).size - fs.statSync(a).size);
  zipPath = zips[0];
  if (zips.length > 1) rec.info('发现多个 zip', zips.map((z) => path.relative(ROOT, z)).join(', '));
}

rec.section('小红书小工具 zip 审计');
const zipSha = crypto.createHash('sha256').update(fs.readFileSync(zipPath)).digest('hex');
rec.info('审计对象', `${path.relative(ROOT, zipPath)} sha256=${zipSha}`);
let entries;
let size;
try {
  size = fs.statSync(zipPath).size;
  entries = listZip(zipPath).filter((e) => !e.isDir);
  rec.pass('zip 可读取', `文件数=${entries.length}, 体积=${(size / 1024 / 1024).toFixed(2)} MiB`);
} catch (e) {
  rec.fail('zip 无法读取', String(e.message || e));
  rec.printSummary();
  rec.write(outFile);
  process.exit(1);
}

// 1. Size limits
const MIB = 1024 * 1024;
rec.check(size <= 10 * MIB, 'Skill 硬限：zip ≤10 MiB', `实际 ${(size / MIB).toFixed(2)} MiB > 10 MiB（docs/09 的 30MB 总预算不等于小工具上传限制）`);
if (size > 2 * MIB && size <= 10 * MIB) rec.warn('zip 超过建议目标 2 MiB', `${(size / MIB).toFixed(2)} MiB`);

// 2. Run bundled skill audit script
if (fs.existsSync(skillAudit)) {
  const r = spawnSync('python', [skillAudit, zipPath], { encoding: 'utf8' });
  const out = `${r.stdout || ''}${r.stderr || ''}`.trim();
  if (r.status === 0) rec.pass('Skill audit_artifact.py 通过', out.split('\n').slice(-2).join(' | ').slice(0, 300));
  else rec.fail('Skill audit_artifact.py 未通过', out.slice(0, 800));
} else {
  rec.warn('未找到 Skill audit_artifact.py', skillAudit);
}

const names = entries.map((e) => e.name.replace(/\\/g, '/'));
rec.check(names.includes('index.html'), 'zip 根目录存在 index.html（无多套一层目录）',
  `顶层条目: ${names.slice(0, 8).join(', ')}`);
const nestedHtmlIdx = names.find((n) => n.endsWith('/index.html'));
if (nestedHtmlIdx) rec.fail('index.html 不应位于子目录', nestedHtmlIdx);

// 3. Forbidden files/extensions
const forbidden = names.filter((n) =>
  /(^|\/)(node_modules|\.git|\.DS_Store)(\/|$)/.test(n) ||
  /\.map$/i.test(n) ||
  /(^|\/)(vite|webpack|rollup|esbuild|tsconfig)\.config\./i.test(n) ||
  /(^|\/)(package(-lock)?\.json|yarn\.lock|pnpm-lock\.yaml)$/i.test(n));
rec.check(forbidden.length === 0, '无禁止文件（node_modules/.git/.DS_Store/*.map/构建配置）', forbidden.slice(0, 10).join(', '));

const allowedExt = new Set(['.html', '.css', '.js', '.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.woff', '.woff2', '.json']);
const unsupported = names.filter((n) => !allowedExt.has(path.extname(n).toLowerCase()));
if (unsupported.length) {
  const audio = unsupported.filter((n) => /\.(mp3|ogg|wav|m4a|aac|mp4|webm)$/i.test(n));
  const other = unsupported.filter((n) => !audio.includes(n));
  if (audio.length) rec.warn('包含音频/视频文件（不在 zip-artifact-spec §2 类型表，容器真机需验证）', audio.slice(0, 10).join(', '));
  rec.check(other.length === 0, '仅含 zip-artifact-spec §2 支持的文件类型', `不支持: ${other.slice(0, 10).join(', ')}`);
}
const htmlFiles = names.filter((n) => n.toLowerCase().endsWith('.html'));
rec.check(htmlFiles.length === 1 && htmlFiles[0] === 'index.html', '仅有一个入口 index.html', `实际 ${htmlFiles.join(', ')}`);

// Extract for content checks
const tmp = makeTempDir('qa-xhs-');
try {
  extractZip(zipPath, tmp);
  const indexHtml = fs.readFileSync(path.join(tmp, 'index.html'), 'utf8');

  rec.section('index.html 与容器 CSP 检查');
  rec.check(/<!doctype\s+html>/i.test(indexHtml), '含 <!DOCTYPE html>');
  rec.check(/<html[^>]*\blang=["']zh-CN["']/i.test(indexHtml), 'html lang="zh-CN"');
  rec.check(/<meta[^>]+charset=["']?utf-8/i.test(indexHtml), 'charset=UTF-8');
  const vp = /<meta[^>]+name=["']viewport["'][^>]*content=["']([^"']+)["']/i.exec(indexHtml)?.[1] || '';
  rec.check(/width=device-width/.test(vp) && /viewport-fit=cover/.test(vp), 'viewport 含 width=device-width / viewport-fit=cover', `实际 "${vp}"`);
  rec.check(!/<base\b/i.test(indexHtml), '无 <base href>');
  rec.check(!/<iframe\b|<object\b/i.test(indexHtml), '无 iframe/object');
  rec.check(!/<meta[^>]+http-equiv=["']content-security-policy/i.test(indexHtml), '未自建 CSP meta');
  rec.check(!/<a\b[^>]*\bdownload\b/i.test(indexHtml), '无 <a download>');
  rec.check(!/\btarget=["']_blank["']/i.test(indexHtml), '无 target="_blank"');
  const extAttr = [...indexHtml.matchAll(/\b(?:src|href)\s*=\s*["']([^"']+)["']/gi)].map((m) => m[1])
    .filter((u) => /^(https?:)?\/\//i.test(u));
  rec.check(extAttr.length === 0, 'index.html 无外部域名资源引用', extAttr.slice(0, 5).join(', '));
  const absRefs = [...indexHtml.matchAll(/\b(?:src|href)\s*=\s*["'](\/[^"']+)["']/gi)].map((m) => m[1]);
  rec.check(absRefs.length === 0, 'index.html 资源均非以 / 开头的绝对路径', absRefs.slice(0, 5).join(', '));

  // inline script & handlers
  const scriptTags = [...indexHtml.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
  const inlineScripts = scriptTags.filter((m) => !/\bsrc\s*=/i.test(m[1]) && m[2].trim().length > 0);
  rec.check(inlineScripts.length === 0, '无内联 <script> 内容（容器 CSP 禁止 unsafe-inline）', `发现 ${inlineScripts.length} 段内联脚本`);
  const moduleScripts = scriptTags.filter((m) => /\btype\s*=\s*["']module["']/i.test(m[1]));
  rec.check(moduleScripts.length === 0, '脚本均为经典脚本（无 type="module"）', `发现 ${moduleScripts.length} 个 module 脚本`);
  const eventAttrs = [...indexHtml.matchAll(/<[^>]*\s(on[a-z]+)\s*=\s*["'][^"']+["'][^>]*>/gi)].map((m) => m[1]);
  rec.check(eventAttrs.length === 0, '无行内事件属性（onclick 等）', [...new Set(eventAttrs)].join(', '));
  rec.check(!/javascript:/i.test(indexHtml), '无 javascript: URI');

  // Referenced local assets exist
  const refs = [...indexHtml.matchAll(/\b(?:src|href)\s*=\s*["']([^"']+)["']/gi)].map((m) => m[1])
    .filter((u) => !/^(https?:|data:|blob:|#|mailto:|tel:)/i.test(u));
  const missingRefs = refs.filter((u) => {
    const rel = u.replace(/^\.\//, '').replace(/^\//, '').split(/[?#]/)[0];
    return rel && !fs.existsSync(path.join(tmp, rel));
  });
  rec.check(missingRefs.length === 0, 'index.html 引用的本地资源均在包内', missingRefs.slice(0, 10).join(', '));

  rec.section('JS 兼容性与禁用能力扫描');
  const files = walkFiles(tmp);
  const jsFiles = files.filter((f) => /\.(js|mjs)$/i.test(f));
  rec.check(jsFiles.length > 0, '包内含 JS 脚本');
  const parseErrors = [];
  const bannedHits = [];
  const apiWarnings = [];
  const banned = [
    [/\bfetch\s*\(/g, 'fetch() 网络请求'],
    [/XMLHttpRequest/g, 'XMLHttpRequest'],
    [/new\s+WebSocket\s*\(/g, 'WebSocket'],
    [/new\s+EventSource\s*\(/g, 'EventSource'],
    [/new\s+RTCPeerConnection\s*\(/g, 'RTCPeerConnection'],
    [/navigator\.geolocation/g, 'geolocation'],
    [/navigator\.clipboard/g, 'clipboard'],
    [/document\.execCommand\s*\(\s*['"](copy|cut|paste)/g, 'execCommand copy'],
    [/navigator\.(bluetooth|usb|hid|serial)\b/g, '硬件连接 API'],
    [/navigator\.getBattery|navigator\.connection/g, '设备信息 API'],
    [/navigator\.credentials|navigator\.locks/g, 'credentials/locks'],
    [/navigator\.mediaDevices\.(enumerateDevices|getDisplayMedia)/g, 'mediaDevices 禁用项'],
    [/navigator\.storage\.persist|navigator\.serviceWorker\.register/g, 'persist/serviceWorker'],
    [/new\s+Worker\s*\(|new\s+SharedWorker\s*\(/g, 'Web Worker'],
    [/new\s+(Accelerometer|Gyroscope|Magnetometer)\s*\(/g, '传感器构造器'],
    [/DeviceMotionEvent|DeviceOrientationEvent/g, '设备方向/运动事件'],
    [/requestFullscreen|webkitRequestFullscreen/g, 'requestFullscreen'],
    [/\beval\s*\(/g, 'eval()'],
    [/new\s+Function\s*\(/g, 'new Function()'],
    [/WebAssembly\./g, 'WebAssembly（Draco 等 WASM 不可用）'],
    [/window\.open\s*\(|window\.prompt\s*\(/g, 'window.open/prompt'],
    [/location\.href\s*=|location\.assign\s*\(/g, 'location 跳转'],
  ];
  for (const f of jsFiles) {
    const rel = path.relative(tmp, f).replace(/\\/g, '/');
    const src = fs.readFileSync(f, 'utf8');
    if (/\.mjs$/i.test(f)) parseErrors.push(`${rel}: .mjs 模块文件（容器仅支持经典 .js）`);
    try {
      acorn.parse(src, { ecmaVersion: 2017, sourceType: 'script', allowHashBang: true, locations: true });
    } catch (e) {
      parseErrors.push(`${rel}: ${e.message} @${e.loc?.line}:${e.loc?.column}`);
    }
    for (const [re, label] of banned) {
      re.lastIndex = 0;
      const m = re.exec(src);
      if (m) {
        const line = src.slice(0, m.index).split('\n').length;
        bannedHits.push(`${rel}:${line} ${label}`);
      }
    }
    for (const [re, label] of [
      [/\bimport\s+/, 'ES import'],
      [/\bexport\s+(default|const|function|class|\{)/, 'ES export'],
      [/\.replaceAll\s*\(/g, 'String.replaceAll (ES2021 运行时 API)'],
      [/\.at\s*\(/g, 'Array.at (ES2022 运行时 API，需核实是否业务方法)'],
      [/Object\.hasOwn/g, 'Object.hasOwn'],
      [/structuredClone/g, 'structuredClone'],
      [/\?\.[A-Za-z_$[(]/g, '可选链（需转译为 ES2017）'],
      [/\?\?/g, '空值合并（需转译为 ES2017）'],
    ]) {
      re.lastIndex = 0;
      const m = re.exec(src);
      if (m) apiWarnings.push(`${rel} ${label}`);
    }
  }
  rec.check(parseErrors.length === 0, 'JS 均为可解析的 ES2017 经典脚本（Chrome 61 基线）', parseErrors.slice(0, 8).join('; '));
  if (apiWarnings.length) rec.warn('JS 兼容性提示（可能为误报/需转译确认）', [...new Set(apiWarnings)].slice(0, 12).join('; '));
  rec.check(bannedHits.length === 0, '未使用容器禁用 Web API（fetch/Worker/WASM/eval 等）',
    bannedHits.slice(0, 15).join('; '));

  // 4. CSS references / external urls
  rec.section('CSS / 图片 / Base64 体积');
  const cssFiles = files.filter((f) => /\.css$/i.test(f));
  const cssBad = [];
  for (const f of cssFiles) {
    const rel = path.relative(tmp, f).replace(/\\/g, '/');
    const src = fs.readFileSync(f, 'utf8');
    if (/url\(\s*["']?https?:\/\//i.test(src) || /@import\s+(?:url\()?["']?https?:\/\//i.test(src)) cssBad.push(`${rel}: 外部资源 URL`);
    for (const m of src.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/gi)) {
      const u = m[1];
      if (/^(data:|blob:|#)/i.test(u)) continue;
      const relp = u.replace(/^\.\//, '').split(/[?#]/)[0];
      if (relp && !fs.existsSync(path.join(path.dirname(f), relp)) && !fs.existsSync(path.join(tmp, relp))) {
        cssBad.push(`${rel}: 引用缺失 ${u}`);
      }
    }
  }
  rec.check(cssBad.length === 0, 'CSS 无外链/缺失资源', cssBad.slice(0, 8).join('; '));
  // CSS compatibility baseline (Chrome 61 / WebView 61 per minitool skill)
  const cssAll = cssFiles.map((f) => fs.readFileSync(f, 'utf8')).join('\n') + '\n' + indexHtml;
  const insetHits = [...cssAll.matchAll(/(?:^|[;{])\s*inset\s*:\s*([^;}\n]+)/g)].map((m) => m[1].trim());
  rec.check(insetHits.length === 0, 'CSS 兼容 Chrome 61 基线：未使用 inset 简写（Chrome 87+）',
    `命中 ${insetHits.length} 处（如 inset:${insetHits.slice(0, 3).join(', inset:')}）；缺少 top/right/bottom/left 回退，旧 WebView 定位会失效`);
  const modernCss = [];
  for (const [name, re] of [
    ['aspect-ratio (Chrome 88+)', /aspect-ratio\s*:/g],
    ['CSS min()/max()/clamp() (Chrome 79+)', /\b(?:min|max|clamp)\(/g],
    [':is()/:where() (Chrome 88+)', /:(?:is|where)\(/g],
    ['backdrop-filter (Chrome 76+)', /backdrop-filter\s*:/g],
  ]) {
    const m = cssAll.match(re);
    if (m) modernCss.push(`${name}×${m.length}`);
  }
  if (modernCss.length) rec.warn('CSS 现代特性需 Chrome 61 回退/验证', modernCss.join('; '));

  // inline style ok; base64 in html/js/css
  const b64 = [];
  for (const f of [...files.filter((x) => /\.(html|js|css|json)$/i.test(x))]) {
    const src = fs.readFileSync(f, 'utf8');
    for (const m of src.matchAll(/data:([a-z0-9.+-]+\/[a-z0-9.+-]+)?;base64,([A-Za-z0-9+/=]+)/gi)) {
      const bytes = Math.floor(m[2].length * 3 / 4);
      if (bytes > 100 * 1024) b64.push({ file: path.relative(tmp, f).replace(/\\/g, '/'), bytes });
    }
  }
  const over1m = b64.filter((b) => b.bytes > MIB);
  rec.check(over1m.length === 0, '无单条 Base64 >1 MiB', over1m.map((b) => `${b.file}:${(b.bytes / 1024).toFixed(0)}KB`).join(', '));
  if (b64.length) rec.warn('存在 Base64 >100 KiB（建议改独立包内文件）', b64.slice(0, 6).map((b) => `${b.file}:${(b.bytes / 1024).toFixed(0)}KB`).join('; '));

  // Largest text files
  const textSizes = entries.filter((e) => /\.(html|js|css|json)$/i.test(e.name)).sort((a, b) => b.size - a.size).slice(0, 5);
  rec.info('最大文本文件', textSizes.map((e) => `${e.name}=${(e.size / 1024).toFixed(0)}KB`).join(', '));
  const anyLarge = textSizes.filter((e) => e.size > 2 * MIB);
  if (anyLarge.length) rec.warn('单个文本文件 >2 MiB（解析/峰值内存风险）', anyLarge.map((e) => `${e.name}=${(e.size / MIB).toFixed(2)}MiB`).join(', '));
} catch (e) {
  rec.fail('解包/静态检查异常', String(e?.stack || e));
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}

rec.info('未验证项', '真机/模拟器运行、GPU 性能、平台在线文档能力校验未在本脚本内执行（不登录/不上传）');
rec.printSummary();
const out = rec.write(outFile);
console.log(`[REPORT] ${out}`);
process.exit(rec.exitCode());
