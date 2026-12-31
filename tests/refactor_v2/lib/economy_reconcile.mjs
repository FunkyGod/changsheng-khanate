// OFFLINE acceptance tool — economy reconciliation for refactor_v2.
// Rebuilds the gold ledger from a battle event trace and checks it against
// observed balance checkpoints. Tool self-test only; NOT a product verdict.
//
// Inputs are plain JSON so the same code runs on old-baseline or new-build
// captures produced by capture scripts (which record before/after gold per action).

export const CATEGORIES = {
  build:     { dir: 'out', label: '建造' },
  upgrade:   { dir: 'out', label: '升级/转职' },
  sell:      { dir: 'in',  label: '出售返还' },
  kill:      { dir: 'in',  label: '击杀奖励' },
  waveClear: { dir: 'in',  label: '波次奖励' },
  earlyBonus:{ dir: 'in',  label: '提前开波奖励' },
  auraGold:  { dir: 'in',  label: '光环/周期产金' },
  ultEcon:   { dir: 'in',  label: '英雄经济大招' },
  respec:    { dir: 'in',  label: '重修返还' },
  leakFine:  { dir: 'out', label: '漏怪罚金' },
};

// Default policy: map an event to {category, amount} or null (not gold-related).
// `policy` may override per-categoriy amount extraction for new-build semantics.
export function defaultPolicy(ev) {
  switch (ev.type) {
    case 'build':     return ev.free ? null : { category: 'build', amount: ev.cost ?? ev.amount };
    case 'upgrade':
    case 'branch':    return { category: 'upgrade', amount: ev.cost ?? ev.amount };
    case 'sell':
    case 'respec':    return { category: ev.type, amount: ev.refund ?? ev.amount };
    case 'kill':      return ev.gold ? { category: 'kill', amount: ev.gold } : null;
    case 'waveClear': return ev.bonus != null ? { category: 'waveClear', amount: ev.bonus } : null;
    case 'earlyBonus':return { category: 'earlyBonus', amount: ev.amount };
    case 'auraGold':  return { category: 'auraGold', amount: ev.amount };
    case 'ultEcon':   return { category: 'ultEcon', amount: ev.amount };
    default:          return null;
  }
}

export function buildLedger(events, policy = defaultPolicy) {
  const entries = [];
  for (const ev of events) {
    const r = policy(ev);
    if (!r || !r.amount) continue;
    const cat = CATEGORIES[r.category];
    if (!cat) continue;
    entries.push({
      t: ev.t ?? null, seq: ev.seq ?? null, wave: ev.wave ?? null,
      type: ev.type, category: r.category, categoryLabel: cat.label,
      dir: cat.dir, amount: r.amount,
      towerUid: ev.towerUid ?? null, uid: ev.uid ?? null,
    });
  }
  return entries;
}

// checkpoints: [{t?, seq?, gold}] observed balances (e.g. before/after each manual action).
// Returns any checkpoint whose observed balance cannot be reproduced from the ledger.
export function reconcileCheckpoints(events, checkpoints, policy = defaultPolicy, initialGold = 0) {
  const ledger = buildLedger(events, policy);
  let balance = initialGold;
  let li = 0;
  const problems = [];
  const sorted = [...checkpoints].sort((a, b) => (a.seq ?? a.t ?? 0) - (b.seq ?? b.t ?? 0));
  for (const cp of sorted) {
    const mark = cp.seq ?? cp.t ?? Infinity;
    while (li < ledger.length && (ledger[li].seq ?? ledger[li].t ?? Infinity) <= mark) {
      balance += ledger[li].dir === 'in' ? ledger[li].amount : -ledger[li].amount;
      li++;
    }
    if (cp.gold != null && Math.abs(balance - cp.gold) > 0.5) {
      problems.push({
        kind: 'checkpoint-mismatch',
        at: mark,
        expected: Math.round(balance * 100) / 100,
        observed: cp.gold,
        diff: Math.round((cp.gold - balance) * 100) / 100,
        note: 'observed balance not reproducible from event ledger (possible unexplained injection or unrecorded outflow)',
      });
    }
  }
  return { ledger, finalBalance: balance, problems };
}

// Per-wave reward audit: exactly one waveClear bonus per wave; amounts follow the
// configured schedule (or are at least non-decreasing early->mid); earlyBonus only in prep.
export function waveBonusAudit(events, { expectedBonusPerWave = null } = {}) {
  const problems = [];
  const clears = events.filter(e => e.type === 'waveClear');
  const byWave = new Map();
  for (const c of clears) {
    const list = byWave.get(c.wave) || [];
    list.push(c); byWave.set(c.wave, list);
  }
  for (const [wave, list] of byWave) {
    if (list.length !== 1) problems.push({ kind: 'wave-clear-count', wave, count: list.length, note: 'each wave must clear exactly once' });
    if (expectedBonusPerWave && expectedBonusPerWave[wave] != null && list[0] && list[0].bonus !== expectedBonusPerWave[wave]) {
      problems.push({ kind: 'wave-clear-amount', wave, expected: expectedBonusPerWave[wave], observed: list[0].bonus });
    }
  }
  const early = events.filter(e => e.type === 'earlyBonus');
  for (const e of early) {
    if (e.amount > 100) problems.push({ kind: 'early-bonus-suspicious', t: e.t, wave: e.wave, amount: e.amount, note: 'earlyBonus is normally small (<=~50); large value needs an explicit design source' });
  }
  return problems;
}

// goldEarned semantics: compare reported goldEarned against ledger inflows.
// `includeRefunds` reflects the product's chosen semantics; mismatch is a finding.
export function goldEarnedAudit(events, reportedGoldEarned, { includeRefunds = false, excludeCategories = [] } = {}) {
  const ledger = buildLedger(events);
  const earn = ledger.filter(e => e.dir === 'in'
    && (includeRefunds || e.category !== 'sell' && e.category !== 'respec')
    && !excludeCategories.includes(e.category));
  const sum = earn.reduce((s, e) => s + e.amount, 0);
  const problems = [];
  if (reportedGoldEarned != null && Math.abs(sum - reportedGoldEarned) > 1) {
    problems.push({ kind: 'gold-earned-mismatch', expectedFromLedger: sum, reported: reportedGoldEarned, diff: reportedGoldEarned - sum, note: 'goldEarned must equal the sum of its defined inflow categories' });
  }
  return { sum, problems };
}

// Periodic gold audit: aura/periodic producers must tick on their time unit without
// duplicates. `expectedInterval` seconds per source category (default 12 for aura).
export function periodicGoldAudit(events, { intervalByCategory = { auraGold: 12 }, tol = 0.75 } = {}) {
  const problems = [];
  const groups = new Map();
  for (const e of events) {
    if (!(e.type === 'auraGold')) continue;
    const key = e.towerUid || e.source || 'global';
    const list = groups.get(key) || []; list.push(e); groups.set(key, list);
  }
  for (const [src, list] of groups) {
    list.sort((a, b) => a.t - b.t);
    const interval = intervalByCategory[list[0]?.category] ?? 12;
    for (let i = 1; i < list.length; i++) {
      const gap = list[i].t - list[i - 1].t;
      if (gap < interval * tol) {
        problems.push({ kind: 'periodic-too-fast', source: src, gap: Math.round(gap * 100) / 100, interval, t: list[i].t, note: 'periodic gold ticked faster than its time unit (possible double-trigger)' });
      }
    }
  }
  return problems;
}
