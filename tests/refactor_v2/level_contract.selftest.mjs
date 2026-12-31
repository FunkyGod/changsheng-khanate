// level_contract self-test — synthetic contracts only.
// PASS means the checker itself is trustworthy; NOT a product verdict.
import { auditLevelContract, LEAD_EXPECT } from './lib/level_contract.mjs';

let pass = 0, fail = 0;
const check = (name, cond, detail = '') => {
  if (cond) { pass++; console.log(`  ok   ${name}`); }
  else { fail++; console.log(`  FAIL ${name} ${detail}`); }
};

// docs/21 numbers: bonuses sum 375; W1 bonus>=30 so 50% share >=15; W2-8 >=20
const BONUSES = [30, 45, 45, 45, 45, 50, 55, 60];
const PREP = [10, 5, 5, 5, 5, 5, 5, 5];
const mk = () => ({
  level: { startGold: 240 },
  world: {
    w: 100, h: 178, roadWidth: 6,
    fit: {
      targets: [
        { viewport: '360x640', scale: 2.8045, roadPx: 16.8 },
        { viewport: '390x844', scale: 3.6984, roadPx: 22.2 },
      ],
    },
  },
  road: {
    waypoints: [[10, 4], [10, 60], [90, 60], [90, 120], [50, 120], [50, 170]],
    lengthApprox: 60 + 80 + 60 + 40 + 50,
  },
  pads: [
    { id: 'P0', x: 20, y: 20, role: 'straight', touchRadiusPx: 44 },
    { id: 'P1', x: 20, y: 50, role: 'focus', touchRadiusPx: 44 },
    { id: 'P2', x: 50, y: 70, role: 'focus', touchRadiusPx: 44 },
    { id: 'P5', x: 80, y: 62, role: 'straight', touchRadiusPx: 44 },
    { id: 'P6', x: 83, y: 88, role: 'straight', touchRadiusPx: 44 },
    { id: 'P7', x: 76, y: 113, role: 'focus', touchRadiusPx: 44 },
    { id: 'P3', x: 56, y: 128, role: 'focus', touchRadiusPx: 44 },
    { id: 'P4', x: 60, y: 160, role: 'final', touchRadiusPx: 44 },
  ],
  waves: BONUSES.map((bonus, i) => ({
    n: i + 1, bonus, prepareSeconds: PREP[i],
    groups: [{ enemy: i < 4 ? 'scout' : 'heavy', count: 4, interval: 2 }],
  })),
  economy_v2: {
    killGold: { scout: 20, heavy: 44 },   // 16×20 + 16×44 = 1024
    earlyWaveBonus: {
      capPerWaveAbsolute: 40, capShareOfWaveBonus: 0.5, ratePerSec: 2,
      perWaveCapTable: { W1: 15, W2: 10, W3: 10, W4: 10, W5: 10, W6: 10, W7: 10, W8: 10 },
    },
    budgetExact: { startGold: 240, killGoldTotal: 1024, waveBonusTotal: 375, normalBudget: 1639, earlyRewardMaxAll: 1724, earlyRewardMaxNoW1: 1709 },
  },
});

const goodFindings = auditLevelContract(mk());
check('good contract: zero findings', goodFindings.length === 0, JSON.stringify(goodFindings));

// A: wrong 360 scale (full-screen 3.6)
const badScale = mk(); badScale.world.fit.targets[0].scale = 3.6; badScale.world.fit.targets[0].roadPx = 21.6;
check('A: 3.6 full-screen scale flagged', auditLevelContract(badScale).some(p => p.kind === 'fit360-exceeds-hud-limit' || p.kind === 'fit-scale-mismatch'), JSON.stringify(auditLevelContract(badScale)));

// B: budget drift + stale theoreticalMax
const badBudget = mk(); badBudget.economy_v2.killGold = { scout: 20, heavy: 50 };
badBudget.economy_v2.budgetExact.killGoldTotal = 1024; // constant lies about derived total
const bb = auditLevelContract(badBudget);
check('B: kill total drift flagged', bb.some(p => p.kind === 'budget-kill-total' && p.derived !== 1024), JSON.stringify(bb));
const staleMax = mk(); staleMax.economy_v2.budgetExact.theoreticalMax = 1790;
check('B: theoreticalMax (1790) flagged as removed口径', auditLevelContract(staleMax).some(p => p.kind === 'budget-theoretical-max-removed'), JSON.stringify(auditLevelContract(staleMax)));

// C: cap table disagrees with recomputed values (with prepareSeconds present)
const badCap = mk();
badCap.economy_v2.earlyWaveBonus.perWaveCapTable = { W1: 19, W2: 22, W3: 25, W4: 25, W5: 25, W6: 25, W7: 25, W8: 30 }; // v1.1 style, wrong under docs/21
const bc = auditLevelContract(badCap);
check('C: wrong cap values flagged', bc.some(p => p.kind === 'early-cap-value' && p.wave === 'W2'), JSON.stringify(bc));

// C: missing prepareSeconds machine-readable field
const noPrep = mk();
noPrep.waves = noPrep.waves.map(w => { const { prepareSeconds, ...rest } = w; return rest; });
check('C: missing prepareSeconds flagged', auditLevelContract(noPrep).some(p => p.kind === 'early-prep-missing'), JSON.stringify(auditLevelContract(noPrep)));

// E: 360 touch target shrunk to 33.6
const badTouch = mk(); badTouch.pads[0].touchRadiusPx = 33.6;
check('E: 33.6px touch target flagged', auditLevelContract(badTouch).some(p => p.kind === 'touch-too-small'), JSON.stringify(auditLevelContract(badTouch)));

// F: default auto-pan small-screen mode (v1.1 wording)
const badCam = mk(); badCam.world.fit.smallScreenMode = '360 宽小屏保持 scale≈2.8，战场纵向平移（跟波次焦点段）+ 右侧迷你全览条';
check('F: default pan/mini-map flagged', auditLevelContract(badCam).some(p => p.kind === 'small-screen-pan-default'), JSON.stringify(auditLevelContract(badCam)));

// D: remote pad with no road coverage
const badPad = mk();
badPad.pads.push({ id: 'P9', x: 95, y: 10, role: 'straight', touchRadiusPx: 44 });
check('D: zero-coverage pad flagged', auditLevelContract(badPad).some(p => p.kind === 'pad-cover-px' && p.pad === 'P9'), JSON.stringify(auditLevelContract(badPad)));

console.log(`\nLevel contract self-test: ${fail === 0 ? 'PASS' : 'FAIL'} (${pass} ok, ${fail} fail) — tool self-check only, not a product verdict.`);
process.exit(fail === 0 ? 0 : 1);
