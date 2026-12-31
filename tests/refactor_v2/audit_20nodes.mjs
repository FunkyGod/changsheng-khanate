// Independent static audit of refactor_v2 20-level contracts (data/refactor_v2/level_*.json).
// Recomputes budgets from final wave lists (never trusting declared constants alone) and
// checks final-Boss presence per Lead's N20 findings. Static only — NOT simulator/product evidence.
import fs from 'node:fs';
import path from 'node:path';

const DIR = 'data/refactor_v2';
const files = fs.readdirSync(DIR).filter(f => /^level_\d+_.*\.json$/.test(f) && !f.endsWith('.frozen.json')).sort();
const rows = []; const problems = [];

for (const f of files) {
  const c = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'));
  const eco = c.economy_v2 || {};
  const kgt = eco.killGoldTable || eco.killGold || {};
  const waves = c.waves || [];
  const L = c.level || {};
  // kill gold recomputed from final wave list
  let killTotal = 0; let missingEnemy = new Set();
  for (const w of waves) for (const g of w.groups || []) {
    const gk = kgt[g.enemy];
    if (gk == null) missingEnemy.add(g.enemy); else killTotal += gk * (g.count || 0);
  }
  const waveBonusTotal = waves.reduce((s, w) => s + (w.bonus || 0), 0);
  const startGold = L.startGold || 0;
  const normal = startGold + killTotal + waveBonusTotal;
  // early caps from machine-readable prepareSeconds
  const er = eco.earlyWaveBonus || {};
  let earlySum = 0, earlyNoW1 = 0, prepMissing = 0;
  waves.forEach((w, i) => {
    if (w.prepareSeconds == null) { prepMissing++; return; }
    const cap = Math.min(er.capPerWaveAbsolute ?? 40, (w.bonus || 0) * (er.capShareOfWaveBonus ?? 0.5), w.prepareSeconds * (er.ratePerSec ?? 2));
    earlySum += Math.floor(cap); if (i > 0) earlyNoW1 += Math.floor(cap);
  });
  // bosses
  const bossWaves = waves.filter(w => w.bossId || (w.groups || []).some(g => /boss/i.test(g.enemy))).map(w => w.n);
  const finalWave = waves[waves.length - 1] || {};
  const finalHasBoss = !!(finalWave.bossId || (finalWave.groups || []).some(g => /boss/i.test(g.enemy)));
  const declared = eco.budgetExact || {};
  const row = {
    file: f, id: L.id, waves: waves.length, startGold, killTotal, waveBonusTotal,
    normalBudget: normal, earlyCapSum: earlySum, withEarlyMax: normal + earlySum, noW1Max: normal + earlyNoW1,
    prepMissing, bossWaves, finalHasBoss, declared: { normal: declared.normalBudget, withEarly: declared.earlyRewardMaxAll ?? declared.withEarlyMax, kill: declared.killGoldTotal },
  };
  rows.push(row);
  if (missingEnemy.size) problems.push({ level: L.id, kind: 'killGold-missing-enemy', enemies: [...missingEnemy] });
  if (prepMissing) problems.push({ level: L.id, kind: 'prepareSeconds-missing', count: prepMissing });
    if (declared.normalBudget != null && declared.normalBudget !== normal) problems.push({ level: L.id, kind: 'budget-declared-mismatch', declared: declared.normalBudget, recomputed: normal, parts: { startGold, killTotal, waveBonusTotal } });
    if (declared.killGoldTotal != null && declared.killGoldTotal !== killTotal) problems.push({ level: L.id, kind: 'killGold-declared-mismatch', declared: declared.killGoldTotal, recomputed: killTotal });
    if (declared.earlyRewardMaxAll != null && declared.earlyRewardMaxAll !== earlySum) problems.push({ level: L.id, kind: 'earlyMax-declared-mismatch', declared: declared.earlyRewardMaxAll, recomputed: earlySum, note: 'earlyRewardMaxAll 语义=提前奖励总和；总预算另见 normalBudget/theoreticalMax' });
    if (declared.theoreticalMax != null && declared.theoreticalMax !== normal + earlySum) problems.push({ level: L.id, kind: 'theoreticalMax-declared-mismatch', declared: declared.theoreticalMax, recomputed: normal + earlySum });
}

// N20 specific (Lead: previously truncated 18->11 with no final boss, declared 11616 vs real 5046)
const n20 = rows.find(r => r.id === 'v2_lv20' || r.file.includes('20_'));
if (n20) {
  if (!n20.finalHasBoss) problems.push({ level: 'v2_lv20', kind: 'final-boss-missing', note: '最终波无 Boss — Lead 已退修，此处复核' });
  console.log('N20:', JSON.stringify(n20, null, 1));
}

fs.writeFileSync('tests/refactor_v2/audit_20nodes.json', JSON.stringify({ timestamp: new Date().toISOString(), scope: 'static recompute from final wave lists; NOT simulator/product evidence', rows, problems }, null, 2));
console.log('\nlevel | waves | start | kill | waveBonus | normal | +early | bosses(final)');
for (const r of rows) console.log(r.id, '|', r.waves, '|', r.startGold, '|', r.killTotal, '|', r.waveBonusTotal, '|', r.normalBudget, '|', r.withEarlyMax, '|', r.bossWaves.join(',') || '-', r.finalHasBoss ? '(final✓)' : '(final✗)');
console.log('\nproblems:', problems.length);
for (const p of problems) console.log(' ', JSON.stringify(p));
