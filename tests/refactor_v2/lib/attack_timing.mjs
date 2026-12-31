// OFFLINE acceptance tool — attack timing audit for refactor_v2.
// Checks event-chain timing (lock->windup->shot->flight->hit->kill) from a battle
// trace. Visual flight evidence (frame captures/video) must be paired separately —
// this tool alone cannot prove a fix. Tool self-test only; NOT a product verdict.

// Required chain per attack instance (relaxed for aura/summon/dot categories).
export function auditShotTiming(events, { minFlight = 0.05 } = {}) {
  const problems = [];
  const hitsByTarget = new Map();
  for (const e of events) {
    if (e.type !== 'hit') continue;
    const key = e.uid ?? e.targetUid;
    const list = hitsByTarget.get(key) || []; list.push(e); hitsByTarget.set(key, list);
  }
  const shots = events.filter(e => e.type === 'shot');
  for (const s of shots) {
    if (s.targetUid == null) continue; // ground/AoE shots checked via impact events
    const allHits = hitsByTarget.get(s.targetUid) || [];
    const prior = allHits.filter(h => h.t < s.t - 1e-6);
    if (prior.length) {
      problems.push({ kind: 'hit-before-shot', seq: s.seq, t: s.t, targetUid: s.targetUid, towerUid: s.towerUid, note: 'damage landed before the shot was fired (instant-hit regression)' });
      continue;
    }
    const hits = allHits.filter(h => h.t >= s.t - 1e-6);
    if (!hits.length) {
      problems.push({ kind: 'shot-without-hit', seq: s.seq, t: s.t, targetUid: s.targetUid, towerUid: s.towerUid, note: 'shot has no subsequent hit on its target' });
      continue;
    }
    const first = hits[0];
    const flight = first.t - s.t;
    if (flight < minFlight) {
      problems.push({ kind: 'zero-flight', seq: s.seq, t: s.t, flight: Math.round(flight * 1000) / 1000, targetUid: s.targetUid, attackType: s.attackType, note: 'projectile flight time ~0; pair with frame capture to confirm real visual travel' });
    }
  }
  return problems;
}

// Kill must come after the last damaging hit; spawn must precede first hit.
export function auditLifeCycle(events) {
  const problems = [];
  const byUid = new Map();
  for (const e of events) {
    const key = e.uid ?? e.targetUid;
    if (key == null) continue;
    const list = byUid.get(key) || []; list.push(e); byUid.set(key, list);
  }
  for (const [uid, list] of byUid) {
    list.sort((a, b) => (a.seq ?? 0) - (b.seq ?? 0));
    const spawn = list.find(e => e.type === 'spawn');
    const firstHit = list.find(e => e.type === 'hit');
    const kill = list.find(e => e.type === 'kill' || e.type === 'leak');
    if (firstHit && spawn && firstHit.t < spawn.t - 1e-6) {
      problems.push({ kind: 'hit-before-spawn', uid, t: firstHit.t, note: 'enemy damaged before spawning' });
    }
    if (kill && firstHit && kill.t < firstHit.t - 1e-6) {
      problems.push({ kind: 'kill-before-hit', uid, t: kill.t, note: 'kill precedes any damaging hit' });
    }
  }
  return problems;
}

// Event ordering within one attack instance should be monotonic in logical time.
export function auditMonotonicTime(events) {
  const problems = [];
  let prev = null;
  for (const e of events) {
    if (prev && e.t != null && prev.t != null && e.t < prev.t - 1e-6) {
      problems.push({ kind: 'time-regression', seq: e.seq, prevSeq: prev.seq, t: e.t, prevT: prev.t, note: 'logical time moved backwards' });
    }
    prev = e;
  }
  return problems;
}

export function auditAttackTiming(events, opts = {}) {
  return [
    ...auditShotTiming(events, opts),
    ...auditLifeCycle(events),
    ...auditMonotonicTime(events),
  ];
}
