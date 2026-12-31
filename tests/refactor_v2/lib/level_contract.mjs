// Refactor v2 level contract checker — per docs/21_重构审查与接入决议.md (2026-12-29 Lead review).
// Encodes the Lead's corrected numbers as independent recomputation: the JSON must
// provide machine-readable inputs (prepareSeconds, killGold, wave bonuses) and this
// tool re-derives every cap/budget from them. Self-written constants that merely
// equal themselves are flagged. Findings against a draft JSON are DRAFT REVIEW
// findings, not product verdicts.
//
// Checks:
//  A. fit scale with 22% HUD: 360x640 <= 2.8045 (not 3.6), 390x844≈3.6984, 412x915≈4.0096
//  B. budgets re-derived: normal 1639 = 240+1024+375; with-early max 1724; no-W1 1709
//  C. early reward: per wave floor(min(prepSec*2, bonus*0.5, 40)); W1=10s, W2-8=5s → 15,10×7 = 85
//  D. real road/pad projected coverage in screen px (not stage-container area)
//  E. touch targets: pad hit areas >= 44px at every viewport incl. 360; overlaps must be
//     solved by moving/removing pads, never by shrinking the hot zone
//  F. camera: default stable full-route-visible camera; pan/mini-map only as separately reviewed add-on

export const LEAD_EXPECT = {
  hudFraction: 0.08 + 0.14,          // 22% HUD
  fitScales: { '360x640': 2.8045, '390x844': 3.6984, '412x915': 4.0096 },
  normalBudget: 1639,                // 240 + 1024 + 375（全击杀口径，非必得）
  killGoldTotal: 1024,
  waveBonusTotal: 375,
  withEarlyMax: 1724,                // 1639 + 85
  noW1Max: 1709,                     // 1639 + 70（首波不领）
  earlyCapTotal: 85,                 // 15 + 10×7
  minTouchPx: 44,
};

const segPointDist = (a, b, p) => {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const L2 = dx * dx + dy * dy;
  if (!L2) return Math.hypot(p[0] - a[0], p[1] - a[1]);
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2));
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
};

export function fitScaleFor(viewportH, viewportW, world, hudFraction) {
  const availH = viewportH * (1 - hudFraction);
  return Math.min(viewportW / world.w, availH / world.h);
}

// ---- A. fit scale with HUD ----
export function checkFitTargets(contract, expect = LEAD_EXPECT) {
  const problems = [];
  const { world } = contract;
  const targets = contract.world?.fit?.targets || [];
  for (const t of targets) {
    const m = /^(\d+)x(\d+)$/.exec(t.viewport || '');
    if (!m) { problems.push({ kind: 'fit-viewport-format', viewport: t.viewport }); continue; }
    const w = +m[1], h = +m[2];
    const scale = fitScaleFor(h, w, world, expect.hudFraction);
    if (w === 360 && scale > (expect.fitScales['360x640'] ?? 2.8045) + 1e-3) {
      problems.push({ kind: 'fit360-exceeds-hud-limit', viewport: t.viewport, computed: +scale.toFixed(4), declared: t.scale, note: `扣 22% HUD 后可用高 ${h * (1 - expect.hudFraction)}，scale 上限 ≈2.8045；取 3.6 属整屏折算错误` });
    }
    const expectedScale = expect.fitScales?.[`${w}x${h}`];
    if (expectedScale != null && t.scale != null && Math.abs(t.scale - expectedScale) > 0.02) {
      problems.push({ kind: 'fit-scale-mismatch', viewport: t.viewport, computed: +scale.toFixed(4), declared: t.scale, expected: expectedScale });
    }
    if (t.roadPx != null && Math.abs(t.roadPx - world.roadWidth * scale) > 0.5) {
      problems.push({ kind: 'fit-roadpx-mismatch', viewport: t.viewport, computed: +(world.roadWidth * scale).toFixed(1), declared: t.roadPx });
    }
  }
  if (!targets.some(t => (t.viewport || '').startsWith('360'))) {
    problems.push({ kind: 'fit360-missing', note: 'fit.targets 缺少 360x640 小屏条目（smallScreenMode 依赖它）' });
  }
  return problems;
}

// ---- B. normal budget, re-derived from waves ----
export function checkBudget(contract, expect = LEAD_EXPECT) {
  const problems = [];
  const e = contract.economy_v2 || {};
  const waves = contract.waves || [];
  const killGold = e.killGold || {};
  let killTotal = 0;
  for (const w of waves) {
    for (const g of w.groups || []) killTotal += (killGold[g.enemy] || 0) * (g.count || 0);
  }
  const waveBonusTotal = waves.reduce((s, w) => s + (w.bonus || 0), 0);
  const startGold = contract.level?.startGold ?? 0;
  if (killTotal !== expect.killGoldTotal) {
    problems.push({ kind: 'budget-kill-total', expected: expect.killGoldTotal, derived: killTotal, note: '击杀总金须由 waves×killGold 重算得出，不得只抄字段' });
  }
  if (waveBonusTotal !== expect.waveBonusTotal) {
    problems.push({ kind: 'budget-wave-total', expected: expect.waveBonusTotal, derived: waveBonusTotal });
  }
  const normalBudget = startGold + killTotal + waveBonusTotal;
  if (normalBudget !== expect.normalBudget) {
    problems.push({ kind: 'budget-normal', expected: expect.normalBudget, derived: normalBudget, parts: { startGold, killTotal, waveBonusTotal }, note: '普通预算 = 起始 + 击杀 + 波奖，口径须与 Lead 复核一致' });
  }
  const be = e.budgetExact;
  if (be) {
    if (be.normalBudget !== normalBudget || be.killGoldTotal !== killTotal || be.waveBonusTotal !== waveBonusTotal || be.startGold !== startGold) {
      problems.push({ kind: 'budget-exact-inconsistent', budgetExact: be, derived: { startGold, killTotal, waveBonusTotal, normalBudget }, note: '不能只验证自写常数与自身相等；须由 waves×killGold 独立重算' });
    }
    if (be.earlyRewardMaxAll != null && be.earlyRewardMaxAll !== normalBudget + expect.earlyCapTotal) {
      problems.push({ kind: 'budget-with-early-inconsistent', expected: normalBudget + expect.earlyCapTotal, declared: be.earlyRewardMaxAll, note: '含提前奖励上限=普通预算+85=1724' });
    }
    if (be.earlyRewardMaxNoW1 != null && be.earlyRewardMaxNoW1 !== normalBudget + expect.earlyCapTotal - 15) {
      problems.push({ kind: 'budget-no-w1-inconsistent', expected: normalBudget + expect.earlyCapTotal - 15, declared: be.earlyRewardMaxNoW1, note: '不领首波=普通预算+70=1709' });
    }
    if (be.theoreticalMax != null) {
      problems.push({ kind: 'budget-theoretical-max-removed', declared: be.theoreticalMax, note: '全击杀预算非必得（漏怪无击杀收入）；theoreticalMax 口径已撤销，只保留 1639/1724/1709' });
    }
  }
  return problems;
}

// ---- D. real road/pad projected coverage at each viewport ----
// Projects road centerline samples into screen px using the fit scale and the
// battlefield rectangle (top HUD offset), then measures, per combat pad, the
// covered road length in SCREEN PIXELS, plus union coverage of the whole road.
export function roadSamples(contract, step = 0.5) {
  const wps = contract.road?.waypoints || [];
  const pts = [];
  for (let i = 0; i < wps.length - 1; i++) {
    const a = wps[i], b = wps[i + 1];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.max(2, Math.round(L / step));
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return pts;
}

export function checkProjectedCoverage(contract, expect = LEAD_EXPECT, { minPadCoverPx = 60, minUnionCover = 0.85, step = 0.5 } = {}) {
  const problems = [];
  const { world } = contract;
  const pads = (contract.pads || []).filter(p => p.role !== 'support');
  const samples = roadSamples(contract);
  const totalLenPx = {};
  for (const t of contract.world?.fit?.targets || []) {
    const m = /^(\d+)x(\d+)$/.exec(t.viewport || '');
    if (!m) continue;
    const vw = +m[1], vh = +m[2];
    const scale = fitScaleFor(vh, vw, world, expect.hudFraction);
    const offY = vh * 0.08; // hudTop
    const proj = samples.map(([x, y]) => [x * scale, offY + y * scale]);
    totalLenPx[t.viewport] = contract.road?.lengthApprox ? contract.road.lengthApprox * scale : null;
    const covered = new Array(proj.length).fill(false);
    for (const p of pads) {
      const rng = 15 * scale;
      const px = p.x * scale, py = offY + p.y * scale;
      let lenPx = 0;
      for (let i = 0; i < proj.length; i++) {
        if (Math.hypot(proj[i][0] - px, proj[i][1] - py) <= rng) { covered[i] = true; lenPx += step * scale; }
      }
      if (lenPx < minPadCoverPx) {
        problems.push({ kind: 'pad-cover-px', viewport: t.viewport, pad: p.id, coverPx: Math.round(lenPx), min: minPadCoverPx, note: '塔位在屏幕上的实际道路覆盖过小，玩家感知不到价值' });
      }
    }
    const union = covered.filter(Boolean).length / covered.length;
    if (union < minUnionCover) {
      problems.push({ kind: 'road-union-cover', viewport: t.viewport, union: +union.toFixed(3), min: minUnionCover, note: '整路联合覆盖不足：存在明显火力真空段' });
    }
  }
  if (!problems.length && !Object.keys(totalLenPx).length) {
    problems.push({ kind: 'fit-targets-missing', note: '无可用视口做投影覆盖计算' });
  }
  return problems;
}

// ---- C. early-reward cap: re-derived from machine-readable prepareSeconds ----
// Rule (docs/21): each wave's cap = floor(min(prepSeconds*2, waveBonus*0.5, 40)).
// v1.1's 151/1790 mixed countdown, rate and wave-bonus cap — must be revoked.
// The generator must expose per-wave prepareSeconds; totals must be recomputable here.
export function checkEarlyRewardCap(contract, expect = LEAD_EXPECT) {
  const problems = [];
  const e = contract.economy_v2 || {};
  const er = e.earlyWaveBonus;
  if (!er) return [{ kind: 'early-reward-missing' }];
  const waves = contract.waves || [];
  const table = er.perWaveCapTable || {};
  let capSum = 0, noW1Sum = 0;
  waves.forEach((w, i) => {
    const key = `W${i + 1}`;
    // machine-readable prepareSeconds required; fall back to declared defaults only if present
    const prepSec = w.prepareSeconds ?? er.prepareSeconds?.[key] ?? null;
    if (prepSec == null) { problems.push({ kind: 'early-prep-missing', wave: key, note: 'prepareSeconds 必须机读（W1 应=10s，W2-8 应=5s），不能只给手写 cap 常数' }); return; }
    const expectedCap = Math.min(er.capPerWaveAbsolute ?? 40, (w.bonus || 0) * (er.capShareOfWaveBonus ?? 0.5), prepSec * (er.ratePerSec ?? 2));
    capSum += expectedCap;
    if (key !== 'W1') noW1Sum += expectedCap;
    const declared = table[key];
    if (declared == null) { problems.push({ kind: 'early-cap-missing', wave: key }); return; }
    if (Math.abs(declared - Math.floor(expectedCap)) > 1e-6) {
      problems.push({ kind: 'early-cap-value', wave: key, expected: Math.floor(expectedCap), declared, note: 'cap=floor(min(prepSec×rate, 波奖×50%, 40))，须向下取整' });
    }
    if (!Number.isInteger(declared)) problems.push({ kind: 'early-cap-not-integer', wave: key, declared });
  });
  if (Math.abs(capSum - expect.earlyCapTotal) > 0.01) {
    problems.push({ kind: 'early-cap-total', expected: expect.earlyCapTotal, derived: +capSum.toFixed(2), note: '8 波 cap 总和须=85（W1 10s→15，W2-8 5s→10）；151 为混用倒计时/速度/波奖上限的旧值' });
  }
  if (Math.abs(capSum - er.earlyRewardMaxAll) > 0.01 && er.earlyRewardMaxAll != null) {
    problems.push({ kind: 'early-max-all-inconsistent', expectedFromRecompute: +capSum.toFixed(2), declared: er.earlyRewardMaxAll });
  }
  if (er.earlyRewardMaxNoW1 != null && Math.abs(capSum - (er.earlyRewardMaxAll ?? capSum) - noW1Sum + (table.W1 ?? 0) - (er.earlyRewardMaxAll ?? 0)) > 1e-6 && Math.abs((er.earlyRewardMaxAll ?? capSum) - (table.W1 ?? 0) - (er.earlyRewardMaxNoW1 ?? (capSum - (table.W1 ?? 0)))) > 0.01) {
    problems.push({ kind: 'early-no-w1-inconsistent', declared: er.earlyRewardMaxNoW1, derivedFromTable: capSum - (table.W1 ?? 0), note: '不领首波=总额−W1 cap；须与 1709 口径一致' });
  }
  if (!table.W1) problems.push({ kind: 'early-cap-w1-missing', note: '首波奖励条目缺失（W1 准备倒计时 10s 内可领）' });
  return problems;
}

// ---- E. touch targets >= 44px incl. 360 (docs/21: never shrink to 33.6px) ----
export function checkTouchTargets(contract, expect = LEAD_EXPECT) {
  const problems = [];
  const { world } = contract;
  // touch zone: independent of model geometry (world.fit.touch).
  // Default when unspecified: logical pad footprint 10u projected, floored at 44px.
  const t = world.fit?.touch || {};
  if (typeof world.fit?.touch === 'string' && /33\.6/.test(world.fit.touch)) {
    problems.push({ kind: 'touch-33.6-revoked', note: 'v1.1「360 热区=min(44,≈33.6)」已被 docs/21 撤销：360 点击目标仍须≥44px，策划可移/减塔位' });
  }
  const minLogicalPx = t.minLogicalPx ?? expect.minTouchPx;   // px floor (44 at every viewport incl. 360)
  const minSpacingPx = t.padSpacingMinPx ?? null;             // optional: pads must be at least this far apart
  const scale360 = fitScaleFor(640, 360, world, expect.hudFraction);
  for (const target of contract.world?.fit?.targets || []) {
    const m = /^(\d+)x(\d+)$/.exec(target.viewport || '');
    if (!m) continue;
    const scale = fitScaleFor(+m[2], +m[1], world, expect.hudFraction);
    for (const p of contract.pads || []) {
      const declared = p.touchRadiusPx ?? p.touchPx ?? null;
      const eff = declared != null ? declared : Math.max(minLogicalPx, (p.touchLogical ?? 10) * scale);
      if (eff < minSpacingPx || eff < expect.minTouchPx - 0.01) {
        problems.push({ kind: 'touch-too-small', viewport: target.viewport, pad: p.id, px: +eff.toFixed(1), min: expect.minTouchPx, note: '点击目标须≥44px（含360），不可降为33.6px；应移动/减少相邻塔位而非缩小热区' });
      }
    }
    // overlap: declared or logical spacing must keep 44px zones disjoint
    if (minSpacingPx != null && contract.pads?.length) {
      for (let i = 0; i < contract.pads.length; i++) {
        for (let j = i + 1; j < contract.pads.length; j++) {
          const a = contract.pads[i], b = contract.pads[j];
          const dPx = Math.hypot(a.x - b.x, a.y - b.y) * scale;
          if (dPx < minSpacingPx) {
            problems.push({ kind: 'touch-zone-overlap', viewport: target.viewport, pads: [a.id, b.id], px: +dPx.toFixed(1), min: minSpacingPx, note: '44px 热区不得互抢事件：调整塔位间距' });
          }
        }
      }
    }
  }
  return problems;
}

// ---- F. camera: default stable full-route-visible camera ----
export function checkCamera(contract, expect = LEAD_EXPECT) {
  const problems = [];
  const fit = contract.world?.fit || {};
  const mode = fit.camera ?? contract.camera ?? null;
  if (mode && /pan|follow|auto/i.test(String(mode))) {
    problems.push({ kind: 'camera-auto-pan-default', mode, note: '首关默认全路线可见稳定镜头；自动平移/迷你全览条须另审，不得默认遮路' });
  }
  if (fit.smallScreenMode && /平移|迷你全览/.test(String(fit.smallScreenMode))) {
    problems.push({ kind: 'small-screen-pan-default', smallScreenMode: fit.smallScreenMode, note: 'v1.1 小屏自动平移+迷你全览条已撤销；360 用 fit≈2.8045 全图可见，触控热区不缩小' });
  }
  return problems;
}

export function auditLevelContract(contract, opts = {}) {
  const expect = { ...LEAD_EXPECT, ...(opts.expect || {}) };
  return [
    ...checkFitTargets(contract, expect).map(p => ({ ...p, area: 'A-fit' })),
    ...checkBudget(contract, expect).map(p => ({ ...p, area: 'B-budget' })),
    ...checkEarlyRewardCap(contract, expect).map(p => ({ ...p, area: 'C-early-cap' })),
    ...checkProjectedCoverage(contract, expect, opts.coverage).map(p => ({ ...p, area: 'D-projected-coverage' })),
    ...checkTouchTargets(contract, expect).map(p => ({ ...p, area: 'E-touch' })),
    ...checkCamera(contract, expect).map(p => ({ ...p, area: 'F-camera' })),
  ];
}
