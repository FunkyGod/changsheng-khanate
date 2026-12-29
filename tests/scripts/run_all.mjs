#!/usr/bin/env node
/**
 * QA orchestrator: data validation / E2E core suites / platform package audits.
 * Usage:
 *   node tests/scripts/run_all.mjs --phase data
 *   node tests/scripts/run_all.mjs --phase e2e [--root dist/web]
 *   node tests/scripts/run_all.mjs --phase platform
 *   node tests/scripts/run_all.mjs --phase all
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { Recorder } from './lib/report.mjs';
import { startStaticServer, findArtifactRoot } from './lib/static-server.mjs';
import { launchBrowser, DEFAULT_CHROME } from '../e2e/lib/harness.mjs';
import { runSmoke, runLayout, runOffline, runModels, runPerf } from '../e2e/suites/core.mjs';
import { runFunctional } from '../e2e/suites/functional.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TESTS_DIR = path.resolve(__dirname, '..');
const ROOT = path.resolve(TESTS_DIR, '..');
const REPORTS = path.join(TESTS_DIR, 'reports');

const args = process.argv.slice(2);
const phaseIdx = args.indexOf('--phase');
const phase = phaseIdx >= 0 ? args[phaseIdx + 1] : 'all';
const rootIdx = args.indexOf('--root');
const explicitRoot = rootIdx >= 0 ? path.resolve(args[rootIdx + 1]) : null;
const shotsDir = path.join(TESTS_DIR, 'screenshots', new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19));

fs.mkdirSync(REPORTS, { recursive: true });

const suites = [];

function readJsonSafe(file, fallback = null) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; }
}

function runChild(script, childArgs, suiteName, jsonFile) {
  const r = spawnSync(process.execPath, [path.join(TESTS_DIR, script), ...childArgs, '--json', jsonFile], {
    cwd: ROOT, encoding: 'utf8', timeout: 600000,
    env: { ...process.env, PYTHONIOENCODING: 'utf-8' },
  });
  const j = readJsonSafe(jsonFile);
  if (j) suites.push(j);
  else suites.push({ suite: suiteName, summary: { PASS: 0, FAIL: 1, WARN: 0, PENDING: 0, INFO: 0 }, results: [{ status: 'FAIL', name: `${suiteName} 执行失败`, detail: (r.stderr || r.stdout || '').slice(0, 800) }] });
  if (r.stdout) process.stdout.write(r.stdout);
  if (r.stderr) process.stderr.write(r.stderr);
  return r.status;
}

function pendingSuite(name, reason) {
  const r = new Recorder(name, { log: true });
  r.pending(reason.title, reason.detail);
  return r.toJSON();
}

// ---------- 1. Data & assets ----------
if (phase === 'data' || phase === 'all') {
  runChild('scripts/validate_data.mjs', ['--quiet'], 'data_validation', path.join(REPORTS, 'data_validation.json'));
  runChild('scripts/validate_assets.mjs', ['--quiet'], 'assets_validation', path.join(REPORTS, 'assets_validation.json'));
}

// ---------- 2. E2E core ----------
let artifactRoot = explicitRoot || findArtifactRoot();
const wantsE2E = ['smoke', 'layout', 'offline', 'models', 'perf', 'e2e', 'functional', 'all'].includes(phase);
if (wantsE2E) {
  const coreRec = new Recorder('e2e_core', { log: true });
  const coreSuites = [];
  if (phase === 'smoke') coreSuites.push('smoke');
  else if (phase === 'e2e') coreSuites.push('smoke', 'layout', 'offline', 'models', 'perf', 'functional');
  else if (phase === 'functional') coreSuites.push('functional');
  else if (phase === 'all') coreSuites.push('smoke', 'layout', 'offline', 'models', 'perf', 'functional');
  else coreSuites.push(phase);

  if (!artifactRoot || !fs.existsSync(path.join(artifactRoot, 'index.html'))) {
    for (const s of coreSuites) {
      coreRec.pending(`E2E ${s}`, '首版 Web 构建尚未出现（dist/web/index.html 或 game/dist/web/index.html 不存在）');
    }
    const out = coreRec.toJSON();
    out.buildPending = true;
    suites.push(out);
    console.log('[QA] 首版构建尚未出现，E2E 标记 PENDING');
  } else {
    console.log(`[QA] 发现构建产物: ${artifactRoot}`);
    let server;
    let browser;
    try {
      server = await startStaticServer(artifactRoot, { port: 0 });
      browser = await launchBrowser();
      const baseCtx = { browser, rec: coreRec, origin: server.url, root: artifactRoot, shotsDir };
      if (coreSuites.includes('smoke')) await runSmoke(baseCtx);
      if (coreSuites.includes('layout')) await runLayout(baseCtx);
      if (coreSuites.includes('offline')) await runOffline(baseCtx);
      if (coreSuites.includes('models')) await runModels(baseCtx);
      if (coreSuites.includes('perf')) await runPerf(baseCtx);
      if (coreSuites.includes('functional')) await runFunctional(baseCtx);
    } catch (e) {
      coreRec.fail('E2E 运行环境异常', String(e?.stack || e));
    } finally {
      if (browser) await browser.close().catch(() => {});
      if (server) await server.close().catch(() => {});
    }
    const out = coreRec.toJSON();
    out.artifactRoot = artifactRoot;
    out.shotsDir = shotsDir;
    out.results.forEach((r) => { r.suite = 'e2e_core'; });
    // overwrite with raw e2e json for detail
    fs.writeFileSync(path.join(REPORTS, 'e2e_core.json'), JSON.stringify(out, null, 2), 'utf8');
    suites.push(out);
  }
}

// ---------- 3. Platform audits ----------
if (phase === 'platform' || phase === 'all') {
  const platformRec = new Recorder('platform_summary', { log: true });
  const scripts = [
    ['platform/audit_xhs.mjs', 'platform_xhs', path.join(REPORTS, 'platform_xhs.json')],
    ['platform/audit_douyin.mjs', 'platform_douyin', path.join(REPORTS, 'platform_douyin.json')],
    ['platform/audit_taptap.mjs', 'platform_taptap', path.join(REPORTS, 'platform_taptap.json')],
  ];
  for (const [script, name, jsonFile] of scripts) {
    const status = runChild(script, ['--quiet'], name, jsonFile);
    if (!readJsonSafe(jsonFile)) {
      suites.push(pendingSuite(name, { title: `${name} 审计未产出结果`, detail: `exit=${status}` }));
    }
  }
}

// ---------- 4. Aggregate report ----------
const totals = { PASS: 0, FAIL: 0, WARN: 0, PENDING: 0, INFO: 0 };
for (const s of suites) {
  for (const k of Object.keys(totals)) totals[k] += s.summary?.[k] || 0;
}
const latest = {
  generatedAt: new Date().toISOString(),
  phase,
  root: ROOT,
  artifactRoot: artifactRoot || null,
  chromium: DEFAULT_CHROME,
  node: process.version,
  totals,
  suites,
};
fs.writeFileSync(path.join(REPORTS, 'qa_latest.json'), JSON.stringify(latest, null, 2), 'utf8');

// Markdown report
const lines = [];
lines.push('# QA 测试报告（自动生成）', '');
lines.push(`- 生成时间：${latest.generatedAt}`);
lines.push(`- 阶段：${phase}`);
lines.push(`- 构建产物：${artifactRoot || '尚未交付（dist/web 不存在）'}`);
lines.push(`- 环境：Node ${latest.node} / Chromium ${DEFAULT_CHROME}`);
lines.push(`- 总计：**PASS ${totals.PASS} / FAIL ${totals.FAIL} / WARN ${totals.WARN} / PENDING ${totals.PENDING} / INFO ${totals.INFO}**`);
lines.push('');
lines.push('| 套件 | PASS | FAIL | WARN | PENDING | INFO |');
lines.push('| --- | ---: | ---: | ---: | ---: | ---: |');
for (const s of suites) {
  lines.push(`| ${s.suite} | ${s.summary?.PASS || 0} | ${s.summary?.FAIL || 0} | ${s.summary?.WARN || 0} | ${s.summary?.PENDING || 0} | ${s.summary?.INFO || 0} |`);
}
lines.push('');
for (const s of suites) {
  const fails = (s.results || []).filter((r) => r.status === 'FAIL');
  if (fails.length) {
    lines.push(`## ❌ ${s.suite} 失败项（${fails.length}）`, '');
    for (const f of fails) lines.push(`- **${f.name}** — ${f.detail}`);
    lines.push('');
  }
}
for (const s of suites) {
  const pending = (s.results || []).filter((r) => r.status === 'PENDING');
  if (pending.length) {
    lines.push(`## ⏳ ${s.suite} 待完成项（${pending.length}）`, '');
    for (const p of pending.slice(0, 40)) lines.push(`- ${p.name} — ${p.detail}`);
    if (pending.length > 40) lines.push(`- … 其余 ${pending.length - 40} 项见 qa_latest.json`);
    lines.push('');
  }
}
for (const s of suites) {
  const warns = (s.results || []).filter((r) => r.status === 'WARN');
  if (warns.length) {
    lines.push(`## ⚠️ ${s.suite} 警告项（${warns.length}）`, '');
    for (const w of warns) lines.push(`- ${w.name} — ${w.detail}`);
    lines.push('');
  }
}
fs.writeFileSync(path.join(TESTS_DIR, 'QA_REPORT.md'), lines.join('\n'), 'utf8');
fs.writeFileSync(path.join(REPORTS, 'QA_REPORT.md'), lines.join('\n'), 'utf8');

console.log(`\n[QA] 汇总: PASS=${totals.PASS} FAIL=${totals.FAIL} WARN=${totals.WARN} PENDING=${totals.PENDING} INFO=${totals.INFO}`);
console.log(`[QA] 报告: ${path.join(TESTS_DIR, 'QA_REPORT.md')}`);
console.log(`[QA] 原始数据: ${path.join(REPORTS, 'qa_latest.json')}`);
process.exit(totals.FAIL > 0 ? 1 : 0);
