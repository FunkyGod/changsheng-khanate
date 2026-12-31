// attack_timing self-test — synthetic event streams only.
// PASS means the tool itself is trustworthy; it is NOT a product verdict.
import { auditShotTiming, auditLifeCycle, auditMonotonicTime, auditAttackTiming } from './lib/attack_timing.mjs';

let pass = 0, fail = 0;
const check = (name, cond, detail = '') => {
  if (cond) { pass++; console.log(`  ok   ${name}`); }
  else { fail++; console.log(`  FAIL ${name} ${detail}`); }
};

// --- clean: shot -> flight(0.4s) -> hit ---
const clean = [
  { type: 'spawn', uid: 'e1', t: 1, seq: 1 },
  { type: 'shot', towerUid: 't1', targetUid: 'e1', t: 2, seq: 2 },
  { type: 'hit', uid: 'e1', t: 2.4, seq: 3 },
  { type: 'kill', uid: 'e1', t: 3, seq: 4 },
];
check('clean stream: shot has positive flight', auditShotTiming(clean).length === 0, JSON.stringify(auditShotTiming(clean)));
check('clean stream: lifecycle ok', auditLifeCycle(clean).length === 0, JSON.stringify(auditLifeCycle(clean)));
check('clean stream: time monotonic', auditMonotonicTime(clean).length === 0);

// --- instant-hit regression (old B-02 shape): hit at same logical tick ---
const instant = [
  { type: 'spawn', uid: 'e1', t: 1, seq: 1 },
  { type: 'shot', towerUid: 't1', targetUid: 'e1', t: 2, seq: 2 },
  { type: 'hit', uid: 'e1', t: 2, seq: 3 }, // same tick => zero flight
];
const inst = auditShotTiming(instant, { minFlight: 0.05 });
check('instant-hit flagged', inst.some(p => p.kind === 'zero-flight'), JSON.stringify(inst));

// --- hit before shot ---
const reversed = [
  { type: 'spawn', uid: 'e1', t: 1, seq: 1 },
  { type: 'shot', towerUid: 't1', targetUid: 'e1', t: 2, seq: 2 },
  { type: 'hit', uid: 'e1', t: 1.8, seq: 3 },
];
check('hit-before-shot flagged', auditShotTiming(reversed).some(p => p.kind === 'hit-before-shot'), JSON.stringify(auditShotTiming(reversed)));

// --- shot without hit ---
const orphan = [
  { type: 'spawn', uid: 'e1', t: 1, seq: 1 },
  { type: 'shot', towerUid: 't1', targetUid: 'e1', t: 2, seq: 2 },
];
check('shot-without-hit flagged', auditShotTiming(orphan).some(p => p.kind === 'shot-without-hit'), JSON.stringify(auditShotTiming(orphan)));

// --- lifecycle violations ---
const badLife = [
  { type: 'hit', uid: 'e1', t: 1, seq: 1 },   // hit before spawn
  { type: 'spawn', uid: 'e1', t: 2, seq: 2 },
  { type: 'shot', towerUid: 't1', targetUid: 'e1', t: 3, seq: 3 },
  { type: 'hit', uid: 'e1', t: 3.5, seq: 4 },
  { type: 'kill', uid: 'e1', t: 3.6, seq: 5 },
];
const life = auditLifeCycle(badLife);
check('hit-before-spawn flagged', life.some(p => p.kind === 'hit-before-spawn'), JSON.stringify(life));

// --- time regression ---
const regress = [
  { type: 'shot', towerUid: 't1', targetUid: 'e1', t: 5, seq: 1 },
  { type: 'hit', uid: 'e1', t: 4, seq: 2 },
];
check('time-regression flagged', auditMonotonicTime(regress).some(p => p.kind === 'time-regression'), JSON.stringify(auditMonotonicTime(regress)));

// --- full audit composes ---
check('full audit composes and flags', auditAttackTiming(instant).length >= 1);

console.log(`\nAttack timing self-test: ${fail === 0 ? 'PASS' : 'FAIL'} (${pass} ok, ${fail} fail) — tool self-check only, not a product verdict.`);
process.exit(fail === 0 ? 0 : 1);
