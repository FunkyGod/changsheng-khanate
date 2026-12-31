// economy_reconcile self-test — synthetic event streams only.
// PASS means the tool itself is trustworthy; it is NOT a product verdict.
import { reconcileCheckpoints, waveBonusAudit, goldEarnedAudit, periodicGoldAudit } from './lib/economy_reconcile.mjs';

let pass = 0, fail = 0;
const check = (name, cond, detail = '') => {
  if (cond) { pass++; console.log(`  ok   ${name}`); }
  else { fail++; console.log(`  FAIL ${name} ${detail}`); }
};

// --- clean stream: must produce zero problems ---
const clean = [
  { type: 'battleStart', t: 0, seq: 1 },
  { type: 'build', towerUid: 't1', cost: 100, t: 2, seq: 2 },
  { type: 'kill', uid: 'e1', gold: 5, t: 10, seq: 3 },
  { type: 'kill', uid: 'e2', gold: 5, t: 12, seq: 4 },
  { type: 'waveClear', wave: 1, bonus: 36, t: 14, seq: 5 },
  { type: 'earlyBonus', amount: 7, t: 15, seq: 6 },
  { type: 'auraGold', towerUid: 't2', amount: 6, t: 20, seq: 7 },
  { type: 'auraGold', towerUid: 't2', amount: 6, t: 32, seq: 8 },
  { type: 'sell', towerUid: 't1', refund: 70, t: 40, seq: 9 },
];
const cps = [
  { seq: 1, gold: 260 }, { seq: 2, gold: 160 }, { seq: 5, gold: 206 },
  { seq: 7, gold: 219 }, { seq: 8, gold: 225 }, { seq: 9, gold: 295 },
];
const cleanRecon = reconcileCheckpoints(clean, cps, undefined, 260);
check('clean stream: checkpoints reconcile', cleanRecon.problems.length === 0, JSON.stringify(cleanRecon.problems));
check('clean stream: wave audit clean', waveBonusAudit(clean).length === 0, JSON.stringify(waveBonusAudit(clean)));
const ge = goldEarnedAudit(clean, 65); // inflows excl. refund: 5+5+36+7+6+6 = 65
check('clean stream: goldEarned matches ledger (excluding refunds)', ge.problems.length === 0, `ledger=${ge.sum} reported=65 problems=${JSON.stringify(ge.problems)}`);
check('clean stream: periodic gold at 12s unit', periodicGoldAudit(clean).length === 0, JSON.stringify(periodicGoldAudit(clean)));

// --- injected stream: hidden +2497 per wave (old B-03 shape) must be flagged ---
const injected = [
  { type: 'earlyBonus', amount: 7, t: 11, seq: 1 },
  { type: 'waveClear', wave: 1, bonus: 36, t: 24, seq: 2 },
  { type: 'earlyBonus', amount: 2497, t: 25, seq: 3 }, // anomaly: large earlyBonus right after wave 1
  { type: 'waveClear', wave: 2, bonus: 44, t: 38, seq: 4 },
  { type: 'earlyBonus', amount: 2497, t: 39, seq: 5 },
];
const injWave = waveBonusAudit(injected);
check('injected stream: suspicious earlyBonus flagged', injWave.some(p => p.kind === 'early-bonus-suspicious'), JSON.stringify(injWave));
// Hidden injection: +2497 credited to the balance but NOT present in the event stream
// (the old B-03 shape appeared as an unexplained balance jump).
const hidden = [
  { type: 'earlyBonus', amount: 7, t: 11, seq: 1 },
  { type: 'waveClear', wave: 1, bonus: 36, t: 24, seq: 2 },
  { type: 'waveClear', wave: 2, bonus: 44, t: 38, seq: 3 },
];
const injCp = reconcileCheckpoints(hidden, [
  { seq: 2, gold: 260 + 7 + 36 },                 // 303, explained
  { seq: 3, gold: 260 + 7 + 36 + 44 + 2497 },     // observed balance hides +2497
], undefined, 260);
check('injected stream: unexplained +2497 caught by checkpoint', injCp.problems.length === 1 && injCp.problems[0].diff === 2497, JSON.stringify(injCp.problems));

// --- periodic double-tick must be flagged ---
const doubleTick = [
  { type: 'auraGold', towerUid: 't1', amount: 6, t: 20, seq: 1 },
  { type: 'auraGold', towerUid: 't1', amount: 6, t: 24, seq: 2 }, // 4s < 12s unit
];
check('double-tick flagged', periodicGoldAudit(doubleTick).some(p => p.kind === 'periodic-too-fast'), JSON.stringify(periodicGoldAudit(doubleTick)));

console.log(`\nEconomy reconcile self-test: ${fail === 0 ? 'PASS' : 'FAIL'} (${pass} ok, ${fail} fail) — tool self-check only, not a product verdict.`);
process.exit(fail === 0 ? 0 : 1);
