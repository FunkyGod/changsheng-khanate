#!/usr/bin/env node
/**
 * Static audit of 3D model deliverable (assets/models/manifest.json + GLB files).
 * Pending (not FAIL) until art delivers models; then checks coverage, GLB headers, budgets.
 * Usage: node tests/scripts/validate_assets.mjs [--json <file>] [--quiet]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Recorder } from './lib/report.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');
const args = process.argv.slice(2);
const quiet = args.includes('--quiet');
const jsonIdx = args.indexOf('--json');
const outFile = jsonIdx >= 0 ? path.resolve(args[jsonIdx + 1]) : path.join(ROOT, 'tests/reports/assets_validation.json');
const rec = new Recorder('assets_validation', { log: !quiet });

const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/game_balance_config.json'), 'utf8'));
const modelsDir = path.join(ROOT, 'assets/models');
const manifestPath = path.join(modelsDir, 'manifest.json');

function readGlbHeader(file) {
  const buf = fs.readFileSync(file);
  if (buf.length < 20) return { error: '文件过短 (<20B)' };
  const magic = buf.toString('ascii', 0, 4);
  if (magic !== 'glTF') return { error: `magic=${JSON.stringify(magic)} 非 glTF` };
  const version = buf.readUInt32LE(4);
  const length = buf.readUInt32LE(8);
  const jsonLen = buf.readUInt32LE(12);
  const jsonType = buf.toString('ascii', 16, 20);
  let gltf = null;
  if (jsonLen > 0 && jsonLen < buf.length && jsonType === 'JSON') {
    try { gltf = JSON.parse(buf.toString('utf8', 20, 20 + jsonLen)); } catch {}
  }
  return { magic, version, length, actualLength: buf.length, gltf };
}

function externalRefs(gltf) {
  if (!gltf) return { refs: [], issue: null };
  const refs = [];
  const uris = [
    ...(gltf.buffers || []).map((b) => b.uri),
    ...(gltf.images || []).map((i) => i.uri),
  ].filter(Boolean);
  for (const u of uris) {
    if (!/^data:/.test(u) && !/^blob:/.test(u)) refs.push(u);
  }
  return { refs };
}

function triangleCount(gltf) {
  if (!gltf || !Array.isArray(gltf.meshes)) return null;
  const accessors = gltf.accessors || [];
  let tris = 0;
  for (const mesh of gltf.meshes) {
    for (const prim of mesh.primitives || []) {
      const mode = prim.mode ?? 4;
      if (mode !== 4) continue;
      const idx = prim.indices !== undefined ? accessors[prim.indices]?.count : accessors[prim.attributes?.POSITION]?.count;
      if (idx) tris += idx / 3;
    }
  }
  return Math.round(tris);
}

rec.section('模型交付状态');
if (!fs.existsSync(manifestPath)) {
  rec.pending('assets/models/manifest.json 尚未交付', '美术建模进行中；运行时将回退原画/立绘，模型到位后启用本项审计');
  rec.printSummary();
  const out = rec.write(outFile);
  console.log(`[REPORT] ${out}`);
  process.exit(0);
}

let manifest;
try {
  manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  rec.pass('assets/models/manifest.json 可解析');
} catch (e) {
  rec.fail('assets/models/manifest.json 解析失败', e.message);
  rec.printSummary();
  rec.write(outFile);
  process.exit(1);
}

const models = Array.isArray(manifest.models) ? manifest.models : [];
rec.check(models.length > 0, 'manifest.models 非空', `实际 ${models.length}`);
const byId = new Map();
const listByAsset = new Map();
for (const m of models) {
  const file = m.file || m.id;
  byId.set(file, m);
  const asset = m.assetId || m.asset || m.asset_id;
  if (asset) {
    if (!listByAsset.has(asset)) listByAsset.set(asset, []);
    listByAsset.get(asset).push(m);
  }
}

rec.section('覆盖度（塔/分支/设施/英雄/敌人/Boss）');
let totalBytes = 0;
const missing = [];
const missingFiles = [];
const badGlbs = [];
const external = [];
const overTris = [];
let glbCount = 0;

function checkModel(m, kindLabel, maxTris) {
  const file = m.file || m.id;
  if (!file) { missingFiles.push(`${kindLabel}: manifest 条目缺 file`); return; }
  const abs = path.join(modelsDir, file);
  if (!fs.existsSync(abs)) { missingFiles.push(`${kindLabel}: manifest 声明但缺文件 ${file}`); return; }
  glbCount++;
  const st = fs.statSync(abs);
  totalBytes += st.size;
  const h = readGlbHeader(abs);
  if (h.error) { badGlbs.push(`${file}: ${h.error}`); return; }
  if (h.version !== 2) badGlbs.push(`${file}: glTF version=${h.version}`);
  if (h.length !== h.actualLength) badGlbs.push(`${file}: header length ${h.length} != file ${h.actualLength}`);
  const ext = externalRefs(h.gltf);
  if (ext.refs.length) external.push(`${file}: ${ext.refs.join(',')}`);
  const tris = triangleCount(h.gltf);
  if (tris !== null && tris > maxTris) overTris.push(`${file}: ${tris} tris > ${maxTris}`);
  if (m.tris !== undefined && tris !== null && Math.abs(m.tris - tris) > Math.max(5, m.tris * 0.1)) {
    badGlbs.push(`${file}: manifest tris=${m.tris} 与实测 ${tris} 偏差过大`);
  }
}

for (const t of cfg.towers) {
  for (let lv = 1; lv <= 3; lv++) {
    const id = `${t.id}_lv${lv}`;
    const m = models.find((x) => (x.assetId || x.asset || x.asset_id) === t.id && x.level === lv) ||
      models.find((x) => (x.file || x.id) === `towers/${id}.glb`);
    if (!m) missing.push(`tower ${t.id} Lv${lv}`); else checkModel(m, `tower ${t.id} Lv${lv}`, 800);
  }
  for (const b of Object.values(t.branches || {})) {
    for (let lv = 4; lv <= 6; lv++) {
      const m = models.find((x) => (x.assetId || x.asset || x.asset_id) === b.id && x.level === lv) ||
        models.find((x) => (x.file || x.id) === `towers/${b.id}_lv${lv}.glb`);
      if (!m) missing.push(`branch ${b.id} Lv${lv}`); else checkModel(m, `branch ${b.id} Lv${lv}`, 1500);
    }
  }
}
for (const s of cfg.specialStructures) {
  const levels = s.id === 'beacon_tower' ? [1, 2] : [1, 2, 3];
  for (const lv of levels) {
    const m = models.find((x) => (x.assetId || x.asset || x.asset_id) === s.id && x.level === lv) ||
      models.find((x) => (x.file || x.id) === `towers/${s.id}_lv${lv}.glb`);
    if (!m) missing.push(`special ${s.id} Lv${lv}`); else checkModel(m, `special ${s.id} Lv${lv}`, 900);
  }
}
for (const h of cfg.heroes) {
  const m = models.find((x) => (x.assetId || x.asset || x.asset_id) === h.id) ||
    models.find((x) => (x.file || x.id) === `heroes/${h.id}_piece.glb`);
  if (!m) missing.push(`hero ${h.id}`); else checkModel(m, `hero ${h.id}`, 800);
}
for (const e of cfg.enemies) {
  const m = models.find((x) => (x.assetId || x.asset || x.asset_id) === e.id) ||
    models.find((x) => (x.file || x.id) === `enemies/${e.id}.glb`);
  if (!m) missing.push(`enemy ${e.id}`); else checkModel(m, `enemy ${e.id}`, 1500);
}
for (const b of cfg.bosses) {
  const assetMatches = models.filter((x) => {
    const a = x.assetId || x.asset || x.asset_id || '';
    return a === b.id || a.startsWith(`${b.id}_`) || (x.file || x.id || '').includes(`${b.id}_`);
  });
  const stages = new Set();
  for (const m of assetMatches) {
    const p = m.stage || m.phase || (/\_p(\d+)/.exec(m.file || m.id || '') || [])[1];
    if (p) stages.add(Number(p));
  }
  if (b.id === 'boss_viet_java') {
    const hasTran = assetMatches.some((x) => /tran/i.test((x.assetId || x.asset || x.asset_id || '') + (x.file || x.id || '')));
    const hasRaden = assetMatches.some((x) => /raden/i.test((x.assetId || x.asset || x.asset_id || '') + (x.file || x.id || '')));
    if (!hasTran || !hasRaden) missing.push(`boss ${b.id} 双首领拆分(tran/raden)`);
  }
  const minStages = b.id === 'boss_baibars' ? 3 : 2;
  if (stages.size < minStages) missing.push(`boss ${b.id} phases p1..p${minStages} (found ${[...stages].join(',') || 'none'})`);
  for (const m of assetMatches) checkModel(m, `boss ${b.id}`, 1500);
}

const EXPECTED_MODELS = 142;
if (missing.length === 0) {
  rec.check(models.length >= EXPECTED_MODELS, '全部 GLB 覆盖（27 基础塔阶 + 54 转职阶 + 5 设施 + 13 英雄 + 26 敌人 + 17 Boss 阶段）',
    `manifest 条目=${models.length}, 期望≥${EXPECTED_MODELS}`);
} else {
  rec.pending('GLB 覆盖度（建模交付中）', `manifest 条目=${models.length}/${EXPECTED_MODELS}；缺失/不足 ${missing.length} 项，首批：${missing.slice(0, 12).join('; ')}`);
}
rec.check(missingFiles.length === 0, 'manifest 声明的 GLB 文件均存在', missingFiles.slice(0, 15).join('; '));
rec.check(badGlbs.length === 0, 'GLB 文件头/版本/长度校验', badGlbs.slice(0, 10).join('; '));
rec.check(external.length === 0, 'GLB 无外链 uri（资源全部内嵌）', external.slice(0, 10).join('; '));
rec.check(overTris.length === 0, '面数预算（常规/终阶/Boss ≤ 预算）', overTris.slice(0, 10).join('; '));
const totalMB = totalBytes / 1024 / 1024;
rec.check(totalMB <= 12, 'assets/models 总体积 ≤12MB', `实际 ${totalMB.toFixed(2)}MB`, `${totalMB.toFixed(2)}MB`);
rec.info('模型统计', `manifest 条目=${models.length} GLB 实测=${glbCount} 合计=${totalMB.toFixed(2)}MB`);

rec.printSummary();
const out = rec.write(outFile);
console.log(`[REPORT] ${out}`);
process.exit(rec.exitCode());
