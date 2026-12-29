#!/usr/bin/env node
/** Aggregate all suite JSON reports into tests/QA_REPORT.md (and tests/reports/QA_REPORT.md). */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TESTS = path.resolve(__dirname, '..');
const REPORTS = path.join(TESTS, 'reports');

const files = [
  ['data_validation', 'data_validation.json'],
  ['assets_validation', 'assets_validation.json'],
  ['e2e_core', 'e2e_core.json'],
  ['platform_xhs', 'platform_xhs.json'],
  ['platform_douyin', 'platform_douyin.json'],
  ['platform_taptap', 'platform_taptap.json'],
];

const suites = [];
for (const [name, file] of files) {
  const p = path.join(REPORTS, file);
  if (!fs.existsSync(p)) continue;
  try {
    const j = JSON.parse(fs.readFileSync(p, 'utf8'));
    j.suite = j.suite || name;
    suites.push(j);
  } catch {}
}
const baseline = fs.existsSync(path.join(REPORTS, 'build_baseline.json'))
  ? JSON.parse(fs.readFileSync(path.join(REPORTS, 'build_baseline.json'), 'utf8')) : null;

const totals = { PASS: 0, FAIL: 0, WARN: 0, PENDING: 0, INFO: 0 };
for (const s of suites) for (const k of Object.keys(totals)) totals[k] += s.summary?.[k] || 0;

const lines = [];
lines.push('# QA 测试报告 — 《长生天之弓：汗国纪元》', '');
lines.push(`- 生成时间：${new Date().toISOString()}`);
if (baseline) {
  lines.push(`- 被测构建：\`game/dist/web\`（hash \`${baseline.buildSha256 || '?'}\`，game.js ${baseline.gameJsMtime || '?'}）`);
  lines.push(`- 构建备注：${baseline.note || ''}`);
}
lines.push(`- 环境：Node ${process.version} / Chromium 1255 headless (SwiftShader WebGL2) / 视口 360×640, 390×844, 430×932, 412×915 DPR2 触控`);
lines.push(`- 总计：**PASS ${totals.PASS} / FAIL ${totals.FAIL} / WARN ${totals.WARN} / PENDING ${totals.PENDING} / INFO ${totals.INFO}**`);
const deepFile = path.join(REPORTS, 'round3_conclusion.json');
if (fs.existsSync(deepFile)) {
  const deep = JSON.parse(fs.readFileSync(deepFile, 'utf8'));
  lines.push(`- 另有第3轮深度审查：P1=${deep.open.P1} / P2=${deep.open.P2} / P3=${deep.open.P3}（被测 game.js ${deep.hash}）。上述套件计数不涵盖这些缺陷，不能作为成品全部通过的结论。详见 [AUDIT_ROUND3.md](AUDIT_ROUND3.md)。`);
}
lines.push('');
lines.push('> 缺陷详情（含复现步骤/期望/实际/证据路径）见 [tests/reports/defects.md](tests/reports/defects.md)。');
lines.push('');
lines.push('| 套件 | PASS | FAIL | WARN | PENDING | INFO |');
lines.push('| --- | ---: | ---: | ---: | ---: | ---: |');
for (const s of suites) {
  lines.push(`| ${s.suite} | ${s.summary?.PASS || 0} | ${s.summary?.FAIL || 0} | ${s.summary?.WARN || 0} | ${s.summary?.PENDING || 0} | ${s.summary?.INFO || 0} |`);
}
lines.push('');

const defectFile = path.join(REPORTS, 'defects.md');
if (fs.existsSync(defectFile)) {
  lines.push(fs.readFileSync(defectFile, 'utf8'));
  lines.push('');
}

for (const s of suites) {
  lines.push(`## 套件明细：${s.suite}`, '');
  const fails = (s.results || []).filter((r) => r.status === 'FAIL');
  const warns = (s.results || []).filter((r) => r.status === 'WARN');
  const pend = (s.results || []).filter((r) => r.status === 'PENDING');
  if (fails.length) {
    lines.push(`### ❌ FAIL（${fails.length}）`, '');
    for (const f of fails) lines.push(`- **${f.name}** — ${f.detail}`);
    lines.push('');
  }
  if (warns.length) {
    lines.push(`### ⚠️ WARN（${warns.length}）`, '');
    for (const w of warns) lines.push(`- ${w.name} — ${w.detail}`);
    lines.push('');
  }
  if (pend.length) {
    lines.push(`### ⏳ PENDING（${pend.length}）`, '');
    for (const p of pend.slice(0, 30)) lines.push(`- ${p.name} — ${p.detail}`);
    lines.push('');
  }
  if (!fails.length && !warns.length && !pend.length) lines.push('全部断言通过。', '');
}
const text = lines.join('\n');
fs.writeFileSync(path.join(TESTS, 'QA_REPORT.md'), text, 'utf8');
fs.writeFileSync(path.join(REPORTS, 'QA_REPORT.md'), text, 'utf8');
console.log(`report regenerated: ${totals.PASS} PASS / ${totals.FAIL} FAIL / ${totals.WARN} WARN / ${totals.PENDING} PENDING`);
