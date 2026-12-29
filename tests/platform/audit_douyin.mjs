#!/usr/bin/env node
/**
 * 抖音小站互动内容包自检：版本 → check → pack → preview(-selftest)
 * 只做本地校验/打包/无头自检；不登录、不上传、不发布、不打开浏览器。
 * Usage: node tests/platform/audit_douyin.mjs [--dir <project dir>] [--json <file>] [--quiet] [--skip-preview]
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import { Recorder } from '../scripts/lib/report.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');
const args = process.argv.slice(2);
const quiet = args.includes('--quiet');
const skipPreview = args.includes('--skip-preview');
const jsonIdx = args.indexOf('--json');
const outFile = jsonIdx >= 0 ? path.resolve(args[jsonIdx + 1]) : path.join(ROOT, 'tests/reports/platform_douyin.json');
const dirIdx = args.indexOf('--dir');
const rec = new Recorder('platform_douyin', { log: !quiet });
const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';

function parseJsonLoose(text) {
  if (!text) return null;
  const trimmed = text.trim();
  try { return JSON.parse(trimmed); } catch {}
  // find last JSON object in output
  for (let i = trimmed.lastIndexOf('{'); i >= 0; i = trimmed.lastIndexOf('{', i - 1)) {
    try { return JSON.parse(trimmed.slice(i)); } catch {}
  }
  return null;
}

function runCli(cliArgs, timeout = 180000) {
  const r = spawnSync('douyin-interact-bridge-cli', [...cliArgs, '--json'], {
    encoding: 'utf8',
    timeout,
    shell: process.platform === 'win32',
    maxBuffer: 10 * 1024 * 1024,
  });
  return {
    status: r.status,
    stdout: r.stdout || '',
    stderr: r.stderr || '',
    error: r.error ? String(r.error.message || r.error) : null,
    json: parseJsonLoose(r.stdout || r.stderr),
  };
}

function findProject(base) {
  if (!fs.existsSync(base)) return null;
  const markers = ['.douyin-interact-bridge-cli', 'game.json', 'project.config.json', 'dy.json', 'openplay.json'];
  const candidates = [];
  const walk = (d, depth) => {
    if (depth > 3) return;
    for (const ent of fs.readdirSync(d, { withFileTypes: true })) {
      if (ent.name === 'node_modules' || ent.name.startsWith('.')) {
        if (ent.name === '.douyin-interact-bridge-cli') {
          candidates.push(d);
          continue;
        }
        if (ent.name === 'node_modules') continue;
      }
      const p = path.join(d, ent.name);
      if (ent.isDirectory()) walk(p, depth + 1);
      else if (markers.includes(ent.name)) candidates.push(d);
    }
  };
  walk(base, 0);
  const uniq = [...new Set(candidates)].filter((d) => !/[\\/]_dy_/.test(d));
  if (uniq.length === 0) return null;
  // Prefer a directory with .douyin-interact-bridge-cli or game.json/index.html
  uniq.sort((a, b) => {
    const score = (d) => (fs.existsSync(path.join(d, '.douyin-interact-bridge-cli')) ? 3 : 0) +
      (fs.existsSync(path.join(d, 'game.json')) ? 2 : 0) + (fs.existsSync(path.join(d, 'index.html')) ? 1 : 0);
    return score(b) - score(a);
  });
  return uniq[0];
}

rec.section('抖音小站 CLI 环境');
let versionRun = runCli(['version'], 30000);
if (versionRun.error || versionRun.status !== 0) {
  if (versionRun.error && /ENOENT/.test(versionRun.error)) {
    rec.pending('抖音小站CLI 未安装', '未找到 douyin-interact-bridge-cli，跳过 check/preview/pack');
  } else {
    rec.warn('抖音小站CLI version 查询失败', `${versionRun.status} ${versionRun.error || versionRun.stderr}`.slice(0, 300));
  }
  rec.printSummary();
  rec.write(outFile);
  process.exit(0);
}
const ver = versionRun.json?.version || versionRun.stdout.trim().split('\n')[0];
rec.pass('抖音小站CLI 可用', `version=${ver}`);

rec.section('工程定位');
let projectDir = dirIdx >= 0 ? path.resolve(args[dirIdx + 1]) : null;
if (!projectDir) {
  projectDir = findProject(path.join(ROOT, 'dist/douyin')) || findProject(path.join(ROOT, 'platforms/douyin')) ||
    findProject(path.join(ROOT, 'dist')) || findProject(path.join(ROOT, 'platforms'));
}
if (!projectDir) {
  rec.pending('抖音小站工程尚未交付', '未在 dist/douyin、platforms 找到带 .douyin-interact-bridge-cli/game.json/project.config.json 的工程目录');
  rec.printSummary();
  rec.write(outFile);
  process.exit(0);
}
rec.info('工程目录', path.relative(ROOT, projectDir));
const logsDir = path.join(ROOT, 'tests/reports/platform_douyin_logs');
fs.mkdirSync(logsDir, { recursive: true });
const stamp = new Date().toISOString().replace(/[:.]/g, '-');

function saveLog(name, run) {
  const f = path.join(logsDir, `${stamp}_${name}.json`);
  fs.writeFileSync(f, JSON.stringify({ command: name, status: run.status, json: run.json, stdout: run.stdout, stderr: run.stderr, error: run.error }, null, 2), 'utf8');
  return path.relative(ROOT, f);
}

rec.section('dist/douyin 最终包核验');
const distDouyinDir = path.join(ROOT, 'dist/douyin');
const distZips = fs.existsSync(distDouyinDir) ? fs.readdirSync(distDouyinDir).filter((f) => /\.zip$/i.test(f)).map((f) => path.join(distDouyinDir, f)) : [];
if (distZips.length) {
  for (const z of distZips) {
    const buf = fs.readFileSync(z);
    const sha = crypto.createHash('sha256').update(buf).digest('hex');
    rec.pass('dist/douyin 最终 zip 存在', `${path.relative(ROOT, z)} ${(buf.length / 1024).toFixed(1)}KB sha256=${sha}`);
  }
} else {
  rec.pending('dist/douyin 最终 zip 未找到', '仅校验了 CLI pack 产物（tests/reports/packed）');
}

rec.section('check 校验');
const checkRun = runCli(['check', projectDir], 180000);
saveLog('check', checkRun);
if (checkRun.status === 0) {
  const errs = checkRun.json?.errors?.length ?? 0;
  const warns = checkRun.json?.warnings?.length ?? 0;
  rec.pass('douyin check 通过', `errors=${errs} warnings=${warns}${checkRun.json?.product ? ` product=${checkRun.json.product}` : ''}`);
  if (warns) rec.info('check warnings', JSON.stringify(checkRun.json.warnings).slice(0, 600));
} else {
  const errs = checkRun.json?.errors || [];
  rec.fail('douyin check 未通过', `exit=${checkRun.status} errors=${Array.isArray(errs) ? errs.length : '?'} ` +
    `${JSON.stringify(errs).slice(0, 800)} ${(checkRun.stderr || '').slice(0, 300)}`);
}

rec.section('pack 打包');
const packOut = path.join(ROOT, 'tests/reports/packed', `douyin_pack_${stamp}.zip`);
fs.mkdirSync(path.dirname(packOut), { recursive: true });
const packRun = runCli(['pack', projectDir, '--out', packOut], 240000);
saveLog('pack', packRun);
if (packRun.status === 0) {
  const zip = packRun.json?.zip || packOut;
  const exists = fs.existsSync(zip);
  rec.check(exists, 'douyin pack 产物存在', `zip=${zip}`);
  if (exists) rec.info('互动内容包', `${zip} ${(fs.statSync(zip).size / 1024 / 1024).toFixed(2)}MB sha256=${packRun.json?.sha256 || 'n/a'}`);
} else {
  rec.fail('douyin pack 未通过', `exit=${packRun.status} ${JSON.stringify(packRun.json?.errors || packRun.json || {}).slice(0, 600)}`);
}

if (!skipPreview) {
  rec.section('preview 无头自检');
  const previewArgs = ['preview', projectDir, '--no-open', '--port', '0', '--selftest-browser', CHROME];
  const previewRun = runCli(previewArgs, 240000);
  saveLog('preview', previewRun);
  if (previewRun.status === 0) {
    const j = previewRun.json || {};
    rec.pass('douyin preview 无头自检通过', `keys=${Object.keys(j).slice(0, 12).join(',')} ${JSON.stringify(j).slice(0, 300)}`);
  } else if (previewRun.status === 4) {
    rec.pending('douyin preview 需要登录，未继续（不擅自登录）', `exit=4 ${(previewRun.stderr || previewRun.stdout).slice(0, 300)}`);
  } else {
    rec.fail('douyin preview 无头自检未通过', `exit=${previewRun.status} ${JSON.stringify(previewRun.json || previewRun.stderr || '').slice(0, 800)}`);
  }
}

rec.info('未验证项', '未登录、未上传、未生成真机二维码、未提交投稿；按流程需用户在抖音小站模拟器/真机确认');
rec.printSummary();
const out = rec.write(outFile);
console.log(`[REPORT] ${out}`);
process.exit(rec.exitCode());
