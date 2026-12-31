// v2 战斗引擎：纯逻辑（无 DOM），可注入数据 + 种子确定回放。
// 攻击状态机：attackCharge(蓄力 releaseTime) → attackRelease(冻结落点/追踪目标) → flight → impact/hit
// 弹体状态与伤害同源（engine.projectiles 唯一事实）；事件带逻辑时刻 t 与 attackId。
import { enemyStats, unitDefsFor, heroDefFor, hpBaseOf, SELL_REFUND, nameOf, gridToUnitOf } from './data.js';
import { Route, inNoBuild } from './path.js';

let uidSeed = 1;
const uid = () => 'v2_' + (uidSeed++);
let attackSeq = 1;
const HP_BASE = 70;

// 动画元数据（releaseTime/clips）：由场景层注入（assets/refactor_v2/models/manifest.json）
let ANIM_META = {};
export function setAnimMeta(meta) { ANIM_META = meta || {}; }
function releaseTimeOf(assetId, fallback) {
  const m = ANIM_META[assetId];
  return (m && m.releaseTime != null) ? m.releaseTime : (fallback != null ? fallback : 0.25);
}

export class Battle {
  constructor(level, opts) {
    opts = opts || {};
    this.level = level;
    // 种子 RNG（mulberry32）：暴击等随机项可确定回放
    this.seed = (opts.seed != null ? opts.seed : 20261229) >>> 0;
    this._rngState = this.seed;
    this.rng = () => {
      this._rngState |= 0; this._rngState = (this._rngState + 0x6D2B79F5) | 0;
      let t = Math.imul(this._rngState ^ (this._rngState >>> 15), 1 | this._rngState);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    // 多路线（N07/N10 双道、N18 水陆）：waypoints 可为折线数组
    const wp = level.road.waypoints;
    this.routes = (Array.isArray(wp[0][0]) ? wp : [wp]).map(w => new Route(w));
    this.route = this.routes[0]; // 兼容旧引用（塔位/射程等全局语义用主路）
    this.roadWidth = level.world.roadWidth;
    this.zones = level.noBuildZones;
    this.nodeId = opts.nodeId || 1;
    this.units = opts.unitDefs || unitDefsFor(null);
    this.econ = level.economy_v2;
    this.econ.killGold = this.econ.killGold || this.econ.killGoldTable || {};
    this.castle = { x: level.castle.x, y: level.castle.y, w: level.castle.w, h: level.castle.h };
    // 英雄（本关解锁列表）
    this.heroes = (opts.heroes && opts.heroes.length ? opts.heroes : [heroDefFor('hero_jelme')]).filter(Boolean);
    this.heroStates = this.heroes.map(h => ({ id: h.id, cd: 0, cdMax: (h.cd || 30), stationedTowerUid: null }));
    this.heroSlots = this.nodeId >= 10 ? 3 : (this.nodeId >= 4 ? 2 : 1); // 槽位 1→2(N04)→3(N10)
    this.summons = [];           // 召唤物（guard/vassal/rum_sultan）
    this.branchDefs = opts.branchDefs || {}; // v2Id -> [{branchId, attackType, stats}]
    this.synergies = [];         // 本局激活羁绊
    this.padLocks = {};          // 暗桩封位 padId -> until
    this.envState = { frozenUntil: 0, typhoonAt: 0, stakeAt: 0 };
    this.mods = opts.mods || {}; // 养成系统增益（科技树/分封/签到）
    this.mechanicsInheritance = opts.phaseInheritance || null; // runtime_mechanics.phaseInheritance.perBoss
    // 环境机制（runtime_mechanics）
    this.envDef = opts.envDef || null;
    this.storm = { active: false, t: 0, nextAt: 12 };
    // Boss 定义
    this.bossDef = opts.bossDef || null;
    this.time = 0;
    this.paused = false;
    this.finished = false;
    this.result = null;
    this.speed = 1;
    this.hp = level.level.castleHp + ((opts.mods && opts.mods.startHpBonus) || 0);
    this.maxHp = level.level.castleHp + ((opts.mods && opts.mods.startHpBonus) || 0);
    this.gold = level.level.startGold + ((opts.mods && opts.mods.startGoldBonus) || 0);
    this.waveIdx = -1;
    this.phase = 'prep';
    this.prepRemain = level.waves[0].prepareSeconds;
    this.enemies = [];
    this.towers = [];
    this.pads = level.pads.map(p => Object.assign({}, p, { towerUid: null }));
    this.spawnQueue = [];
    this.projectiles = [];   // 在途弹体（伤害与视觉同源）
    this.events = [];
    this.evSeq = 0;
    this.stats = { kills: 0, leaked: 0, built: 0, goldEarned: 0, goldSpent: 0, refunds: 0, earlyTaken: 0, earlyAmount: 0 };
    this.waveStats = level.waves.map(() => ({ kills: 0, leaked: 0, early: 0, earlyPaid: false, spawned: 0 }));
    this.heroState = this.heroStates[0]; // 兼容旧引用
    // 描述符计时器（可序列化）：{at, kind, payload}
    this._timers = [];
  }

  pushEvent(ev) { ev.seq = ++this.evSeq; ev.t = this.time; this.events.push(ev); }
  drainEvents() { const out = this.events; this.events = []; return out; }
  pushTimer(at, kind, payload) { this._timers.push({ at, kind, payload }); }
  _runTimers() {
    for (let i = this._timers.length - 1; i >= 0; i--) {
      if (this._timers[i].at <= this.time) {
        const tm = this._timers[i];
        this._timers.splice(i, 1);
        this._execTimer(tm);
      }
    }
  }
  _execTimer(tm) {
    const p = tm.payload || {};
    switch (tm.kind) {
      case 'towerImpact': this._towerImpact(p.attackId); break;
      case 'enemyImpact': this._enemyImpact(p.attackId); break;
      case 'nextPrep': if (!this.finished) { this.startPrep(); this.autoStation(); } break;
      case 'ultVolley': this._ultVolley(p); break;
      case 'bossPhaseBehaviors': {
        const boss = this.enemies.find(x => x.uid === p.bossUid && !x.dead);
        if (boss && boss.bossDef) {
          const ph = (boss.bossDef.phases || []).find(x => x.phase === p.phase);
          for (const beh of ph.behaviors || []) {
            this._applyBossInstant(boss, beh);
            this._execBossEffects(boss, beh);
            this.pushEvent({ type: 'bossSkill', boss: boss.uid, def: boss.bossDef.bossId, skill: beh.id, phase: p.phase });
          }
        }
        break;
      }
      case 'shieldEnd': this.pushEvent({ type: 'shieldEnd' }); break;
      case 'stealthEnd': { const bs = this.enemies.find(x => x.uid === p.bossUid); if (bs) this.pushEvent({ type: 'stealth_end', boss: bs.uid, def: bs.enemyId }); break; }
      case 'buffEnd': if (p.kind === 'genghis') for (const t of this.towers) t.auraMult = Math.max(1, (t.auraMult || 1) - 0.25); this.pushEvent({ type: 'buffEnd', kind: p.kind }); break;
    }
  }

  // ---------- 经济 ----------
  spend(n, reason) {
    this.gold -= n;
    this.stats.goldSpent += n;
    this.pushEvent({ type: 'goldOut', amount: n, reason });
  }
  earn(n, kind, extra) {
    this.gold += n;
    this.stats.goldEarned += n;
    this.pushEvent(Object.assign({ type: 'goldIn', amount: n, kind }, extra || {}));
  }

  // ---------- 建造 ----------
  canBuild(padId) {
    const pad = this.pads.find(p => p.id === padId);
    if (!pad || pad.towerUid) return { ok: false, why: '塔位已占用' };
    return { ok: true };
  }
  discount() { return Math.max(0.8, (this.towers.some(t => t.unitId === 'v2_vassal' && !t.dead) ? 0.9 : 1) - (this.mods.discountSub || 0)); } // 西亚折扣+科技
  padLocked(padId) { return (this.padLocks[padId] || 0) > this.time; }
  build(padId, unitId) {
    const pad = this.pads.find(p => p.id === padId);
    const u = this.units[unitId];
    if (!pad || !u) return { ok: false, why: '无效目标' };
    if (pad.towerUid) return { ok: false, why: '塔位已占用' };
    if (this.routes.some(r => r.distTo(pad.x, pad.y) < this.roadWidth / 2 + 4.5)) return { ok: false, why: '不可在道路建造' };
    if (inNoBuild(pad.x, pad.y, this.zones)) return { ok: false, why: '禁建区' };
    if (this.padLocked(padId)) return { ok: false, why: '暗桩封位中' };
    const cost = Math.round(u.cost * this.discount());
    if (this.gold < cost) return { ok: false, why: '军饷不足' };
    this.spend(cost, 'build:' + unitId);
    const t = {
      uid: uid(), padId, unitId, x: pad.x, y: pad.y, level: 1,
      cd: 0, attack: null, auraMult: 1, spent: cost,
      hp: Math.round(140 * (this.mods.towerHpMult || 1)), maxHp: Math.round(140 * (this.mods.towerHpMult || 1)), branch: null, relocateCdUntil: 0, silenceUntil: 0,
    };
    this.towers.push(t);
    pad.towerUid = t.uid;
    this.stats.built++;
    this.pushEvent({ type: 'build', tower: t.uid, unit: unitId, x: pad.x, y: pad.y, cost });
    if (unitId === 'v2_drum') this.refreshAuras();
    return { ok: true, tower: t };
  }
  upgrade(towerUid, branchId) {
    const t = this.towers.find(x => x.uid === towerUid);
    if (!t) return { ok: false, why: '守军已不存在' };   // 塔毁后旧面板入口守卫
    const u = this.units[t.unitId];
    if (!u) return { ok: false, why: '单位定义缺失' };
    if (t.level >= 3 && t.branch) return { ok: false, why: '已满级' };
    if (t.level >= 3 && branchId) {
      // Lv3 转职二选一：应用分支数值与攻击方式
      const cand = (this.branchDefs[t.unitId] || []).find(b => b.branchId === branchId);
      if (!cand) return { ok: false, why: '分支不可用' };
      t.branch = branchId;
      t.branchStats = cand.stats || null;
      t.hp = t.maxHp = Math.round((140 + (t.level - 1) * 60 + 40) * (this.mods.towerHpMult || 1)); // 转职加固
      this.pushEvent({ type: 'upgrade', tower: t.uid, level: 3, branch: branchId, x: t.x, y: t.y, cost: 0 });
      return { ok: true, tower: t, branch: true };
    }
    const rawCost = u.upgrade[t.level === 1 ? 'lv2' : 'lv3'];
    const cost = Math.round(rawCost * this.discount());
    if (this.gold < cost) return { ok: false, why: '军饷不足' };
    this.spend(cost, 'upgrade:' + t.unitId);
    t.level++;
    t.spent = (t.spent || 0) + cost;
    t.hp = t.maxHp = Math.round((140 + (t.level - 1) * 60) * (this.mods.towerHpMult || 1));
    this.pushEvent({ type: 'upgrade', tower: t.uid, level: t.level, x: t.x, y: t.y, cost });
    return { ok: true, tower: t };
  }
  // 羁绊：按在场塔 tags 匹配 7 条规则（数值为 legacy 派生，标注近似）
  computeSynergies() {
    const count = {};
    for (const t of this.towers) {
      const tags = this.units[t.unitId].tags || [];
      for (const g of tags) count[g] = (count[g] || 0) + 1;
    }
    const acts = [];
    const add = (id, cond) => { if (cond) acts.push(id); };
    add('syn_steppe_storm', (count.cavalry_archer || 0) >= 3);
    add('syn_imperial_ordnance', (count.siege || 0) >= 2 && (count.alchemy || 0) >= 1);
    add('syn_kipchak_curtain', (count.summon || 0) >= 2 && (count.court || 0) >= 1);
    add('syn_silk_road', (count.support_econ || 0) >= 2 && (count.vassal || 0) >= 1);
    add('syn_desert_beacon', (count.beacon || 0) >= 1 && ((count.sharpshooter || 0) >= 1 || (count.trebuchet || 0) >= 1));
    add('syn_siege_symphony', ((count.battering || 0) + (count.trebuchet || 0)) >= 1 && (count.naphtha || 0) >= 1);
    add('syn_tengri_majesty', ['hero_genghis', 'hero_subutai', 'hero_tolui'].every(h => this._unlockedSet && this._unlockedSet[h]));
    this.synergies = acts;
    if (acts.length) this.pushEvent({ type: 'synergy', list: acts.slice() });
    // 羁绊副作用
    if (acts.includes('syn_kipchak_curtain')) for (const sm of this.summons) sm.armor += 15;
    if (acts.includes('syn_siege_symphony')) this.envState.shieldBlast = 0.3; // 碎盾 30% 真实爆破（近似）
  }
  // 召唤塔：guard 拦截 / vassal 协防（召唤物实体在 updateEnemies 中拦截敌军）
  updateSummonTower(t, u, dt) {
    if (t.frozenUntil && t.frozenUntil > this.time) return;
    // 补充召唤物
    const alive = this.summons.filter(sm => sm.ownerUid === t.uid && !sm.dead).length;
    const want = u.summonCount || 2;
    if (alive < want && (t.nextSummonAt || 0) <= this.time) {
      t.nextSummonAt = this.time + (u.respawnSec || 6);
      const ang = this.rng() * Math.PI * 2;
      const sm = {
        uid: uid(), ownerUid: t.uid, kind: u.attackType,
        hp: (u.summonHp || 200) * (1 + 0.25 * (t.level - 1)) * (this.mods.summonHpMult || 1), maxHp: (u.summonHp || 200) * (1 + 0.25 * (t.level - 1)) * (this.mods.summonHpMult || 1),
        armor: (u.summonArmor || 30) + (this.synergies.includes('syn_kipchak_curtain') ? 15 : 0),
        x: t.x + Math.cos(ang) * 3, y: t.y + Math.sin(ang) * 3,
        atkCd: 0, dead: false, dmg: (u.shotDmg ? (u.shotDmg[t.level - 1] || u.shotDmg[0]) : 16),
        interval: u.interval || 1.2, aoeTargets: u.aoeTargets || 2,
      };
      this.summons.push(sm);
      this.pushEvent({ type: 'summonSpawn', owner: t.uid, summon: sm.uid, x: sm.x, y: sm.y, kind: u.attackType });
    }
    // vassal 齐射
    if (u.attackType === 'summon_volley') {
      t.cd -= dt;
      if (t.cd <= 0) {
        t.cd = u.volleyInterval || 4;
        const targets = this.enemies.filter(e => !e.dead).sort((a, b2) => b2.s - a.s).slice(0, (u.volleyCount || 2) + t.level - 1);
        for (const e of targets) { this.damage(e, (u.volleyDmg || 30) * (1 + 0.3 * (t.level - 1)), { pen: 6, attackId: 'volley_' + (attackSeq++), towerUid: t.uid }); }
        if (targets.length) this.pushEvent({ type: 'volley', owner: t.uid, count: targets.length, x: t.x, y: t.y });
      }
    }
  }
  // 召唤物战斗：攻击最近敌人；被 stun_summons 等减速
  updateSummons(dt) {
    for (const sm of this.summons) {
      if (sm.dead) continue;
      if (sm.stunUntil && sm.stunUntil > this.time) continue;
      sm.atkCd -= dt;
      if (sm.atkCd > 0) continue;
      const targets = this.enemies.filter(e => !e.dead && Math.hypot(e.x - sm.x, e.y - sm.y) <= 8).sort((a, b2) => b2.s - a.s).slice(0, sm.aoeTargets);
      if (!targets.length) continue;
      sm.atkCd = sm.interval;
      for (const e of targets) this.damage(e, sm.dmg, { pen: 4, attackId: 'summon_' + (attackSeq++), towerUid: sm.ownerUid, fromTower: true });
    }
    this.summons = this.summons.filter(sm => !sm.dead);
  }
  // 游骑哨迁徙：换塔位（放置后 1.5s 静默；CD 12s；泥沼 ×2）
  relocate(towerUid, padId) {
    const t = this.towers.find(x => x.uid === towerUid);
    if (!t) return { ok: false, why: '守军已不存在' };
    const u = this.units[t.unitId];
    if (!u || !u.mobile) return { ok: false, why: '该单位不可迁徙' };
    if (this.time < t.relocateCdUntil) return { ok: false, why: '迁徙冷却中' };
    const pad = this.pads.find(p => p.id === padId);
    if (!pad || pad.towerUid) return { ok: false, why: '目标塔位不可用' };
    if (this.padLocked(padId)) return { ok: false, why: '暗桩封位中' };
    const old = this.pads.find(p => p.id === t.padId);
    if (old) old.towerUid = null;
    pad.towerUid = t.uid;
    t.padId = padId; t.x = pad.x; t.y = pad.y;
    const mud = this.envDef && (this.envDef.behaviors || []).some(b => b.id === 'mud_debuff');
    t.relocateCdUntil = this.time + Math.max(6, (u.relocateCd || 12) - (this.mods.relocateCdSub || 0)) * (mud ? 2 : 1);
    t.silenceUntil = this.time + (u.relocateSilence || 1.5);
    this.pushEvent({ type: 'towerMoved', tower: t.uid, pad: padId, x: t.x, y: t.y, silence: u.relocateSilence || 1.5 });
    return { ok: true };
  }
  sell(towerUid) {
    const t = this.towers.find(x => x.uid === towerUid);
    if (!t) return { ok: false, why: '守军已不存在' };
    const u = this.units[t.unitId];
    let paid = u.cost;
    for (let lv = 2; lv <= t.level; lv++) paid += u.upgrade[lv === 2 ? 'lv2' : 'lv3'];
    const refund = Math.floor(paid * SELL_REFUND());
    this.gold += refund;
    this.stats.refunds += refund;
    this.towers = this.towers.filter(x => x.uid !== towerUid);
    const pad = this.pads.find(p => p.towerUid === towerUid);
    if (pad) pad.towerUid = null;
    if (t.unitId === 'v2_drum') this.refreshAuras();
    if (this.heroState.stationedTowerUid === towerUid) this.heroState.stationedTowerUid = null;
    this.pushEvent({ type: 'sell', tower: towerUid, x: t.x, y: t.y, refund });
    return { ok: true, refund };
  }

  // ---------- 波次 ----------
  startPrep() {
    this.waveIdx++;
    const w = this.level.waves[this.waveIdx];
    if (!w) { this.phase = 'between'; return; }
    this.phase = 'prep';
    this.prepRemain = w.prepareSeconds;
    this.pushEvent({ type: 'wavePreview', wave: w.n, title: w.title, tip: w.tip, prepareSeconds: w.prepareSeconds, groups: w.groups.map(g => ({ enemy: g.enemy, name: nameOf(g.enemy), count: g.count })) });
  }
  earlyStart() {
    if (this.phase !== 'prep') return { ok: false, why: '当前无预告波' };
    const ws = this.waveStats[this.waveIdx];
    if (ws.earlyPaid) return { ok: false, why: '本波奖励已领取' };
    const w = this.level.waves[this.waveIdx];
    const bonus = Math.round(Math.floor(Math.min(this.prepRemain * 2, w.bonus * 0.5, 40)) * (this.mods.earlyMult || 1));
    ws.earlyPaid = true;
    ws.early = bonus;
    this.stats.earlyTaken++;
    this.stats.earlyAmount += bonus;
    this.prepRemain = 0;
    if (bonus > 0) this.earn(bonus, 'earlyBonus', { wave: w.n });
    this.pushEvent({ type: 'earlyStart', wave: w.n });
    this.beginWave();
    return { ok: true, bonus };
  }
  beginWave() {
    this.phase = 'combat';
    const w = this.level.waves[this.waveIdx];
    this.spawnQueue = [];
    let t = 0.4;
    for (const g of w.groups) {
      for (let i = 0; i < g.count; i++) {
        this.spawnQueue.push({ at: this.time + t, enemy: g.enemy, wave: w.n });
        t += g.interval;
      }
    }
    if (w.bossId) {
      // Boss 不混入普通 groups：独立入队并携带精确 bossId；N19 双首领=两位 coBoss 同时上场（不生成父 id）
      if (this.bossDef && this.bossDef.isDualBoss && this.bossDef.coBosses) {
        this.bossDef.coBosses.forEach((cb, i) => this.spawnQueue.push({ at: this.time + 0.8 + i * 0.8, enemy: cb.bossId, wave: w.n, isBoss: true }));
      } else {
        this.spawnQueue.push({ at: this.time + 0.8, enemy: w.bossId, wave: w.n, isBoss: true });
      }
      this.pushEvent({ type: 'bossIncoming', boss: w.bossId, wave: w.n, dual: !!(this.bossDef && this.bossDef.isDualBoss) });
    }
    if (this.waveIdx === 0 || this.towers.length) this.computeSynergies();
    this.pushEvent({ type: 'waveStart', wave: w.n, title: w.title });
  }
  bossStats(bossId, waveN) {
    let def = this.bossDef;
    if (def && def.isDualBoss && def.coBosses) {
      const cb = def.coBosses.find(x => x.bossId === bossId);
      if (cb) {
        const shared = def.shared || {};
        const hp = Math.round((hpBaseOf(this.level) || HP_BASE) * (shared.hpMult || def.hpMult || 40));
        return { id: bossId, name: nameOf(bossId), isBoss: true, bossDef: Object.assign({ bossId: cb.bossId, phases: cb.phases, phaseModels: true }, cb), hp, maxHp: hp, armor: shared.armor != null ? shared.armor : (def.armor || 40), res: shared.res != null ? shared.res : (def.res || 10), speed: cb.speedUnitsPerSec || shared.speedUnitsPerSec || 3, gold: this.econ.killGold[bossId] || 60, leak: shared.leak != null ? shared.leak : (def.leak || 6), tags: ['boss'], phase: 1, dodge: 0 };
      }
    }
    if (!def || def.bossId !== bossId) return null;
    const hp = Math.round((hpBaseOf(this.level) || HP_BASE) * def.hpMult);
    return {
      id: bossId, name: nameOf(bossId), isBoss: true, bossDef: def,
      hp, maxHp: hp, armor: def.armor, res: def.res,
      speed: def.speedUnitsPerSec, gold: this.econ.killGold[bossId] || 60,
      leak: def.leak, tags: ['boss'], phase: 1, dodge: 0,
    };
  }
  routeFor(enemyId, st, waveN) {
    if (this.routes.length === 1) return 0;
    // 契约 routeGroups={land:0,water:1}（N19 r5）；未声明时水师走末路
    const rg = (this.level.road.routeGroups) || null;
    if (st.isBoss && st.bossDef && st.bossDef.routeGroup === 'water') return rg ? (rg.water != null ? rg.water : 0) : this.routes.length - 1;
    if (st.isBoss && st.bossDef && st.bossDef.routeGroup === 'land') return rg ? (rg.land || 0) : 0;
    if (st.isBoss) return 0;
    // 普通敌兵 W1–W14 轮转分流（r5 契约）
    this._routeCursor = ((this._routeCursor || 0) + 1) % this.routes.length;
    return this._routeCursor;
  }
  spawn(enemyId, waveN) {
    // Boss：按精确 assetId+phase 定义派生（hpMult 直接用 runtime_mechanics，不再乘波次缩放）
    const isBoss = enemyId.startsWith('boss_');
    const st = isBoss ? this.bossStats(enemyId, waveN) : enemyStats(enemyId, waveN, this.level);
    if (!st) {
      this.pushEvent({ type: 'dataError', what: 'enemy:' + enemyId });
      throw new Error('未知敌人定义: ' + enemyId + '（请检查契约/派生数据）');
    }
    const routeIdx = this.routeFor(enemyId, st, waveN);
    const start = this.routes[routeIdx].at(0);
    const e = {
      uid: uid(), enemyId, wave: waveN,
      hp: st.hp, maxHp: st.hp, armor: st.armor, res: st.res,
      speed: st.speed, gold: st.gold, leak: st.leak, tags: st.tags,
      s: 0, routeIdx, x: start.x, y: start.y, r: start.r,
      atkCd: 2.0, attack: null, dot: null, flash: 0, dead: false, diedAt: 0, sieged: false,
      isBoss: !!st.isBoss, bossDef: st.bossDef || null, phase: 1, dodge: 0, dashT: 0, bossBehaviors: [],
    };
    this.enemies.push(e);
    this.waveStats[this.waveIdx].spawned++;
    this.pushEvent({ type: 'spawn', enemy: e.uid, def: enemyId, name: st.name, x: start.x, y: start.y, wave: waveN, elite: enemyId === 'enemy_delhi_elephant' || st.isBoss, isBoss: !!st.isBoss });
    if (st.isBoss) { this._initBossBehaviors(e); this.pushEvent({ type: 'bossIncoming', boss: e.uid, def: enemyId, wave: waveN, x: e.x, y: e.y }); }
  }

  // ---------- 主推进 ----------
  advance(dt) {
    if (this.paused || this.finished) return;
    this.time += dt;
    if (this.phase === 'prep') {
      this.prepRemain -= dt;
      if (this.prepRemain <= 0) this.beginWave();
    }
    for (let i = this.spawnQueue.length - 1; i >= 0; i--) {
      if (this.spawnQueue[i].at <= this.time) {
        const s = this.spawnQueue[i];
        this.spawnQueue.splice(i, 1);
        this.spawn(s.enemy, s.wave);
      }
    }
    this.updateEnv(dt);
    this.updateEnvCycles();
    this.updateEnemies(dt);
    this.updateBosses(dt);
    this.updateTowers(dt);
    this.updateDots(dt);
    this.updateProjectiles(dt);
    if (this.heroState.cd > 0) this.heroState.cd = Math.max(0, this.heroState.cd - dt);
    if (this.phase === 'combat' && this.spawnQueue.length === 0 && this.enemies.length === 0 && this.projectiles.length === 0) {
      this.completeWave();
    }
    if (this.hp <= 0 && !this.finished) {
      this.finished = true;
      this.result = { win: false, stars: 0, hp: 0, wave: this.waveIdx + 1 };
      this.pushEvent({ type: 'defeat' });
    }
  }
  tick(dt) { this.advance(dt); this._runTimers(); }

  // ---------- 环境机制 ----------
  updateEnv(dt) {
    if (!this.envDef) return;
    for (const b of this.envDef.behaviors || []) {
      if (b.id === 'storm_pulse') {
        const period = b.periodSec || 24, activeSec = b.activeSec || 10;
        this.storm.t += dt;
        if (!this.storm.active && this.storm.t >= this.storm.nextAt) {
          this.storm.active = true;
          this.storm.t = 0;
          this.pushEvent({ type: 'stormStart', dur: activeSec });
        } else if (this.storm.active && this.storm.t >= activeSec) {
          this.storm.active = false;
          this.storm.t = 0;
          this.storm.nextAt = period - activeSec;
          this.pushEvent({ type: 'stormEnd' });
        }
      }
    }
  }
  stormStealth() { return this.storm.active; }
  // 环境周期行为（ice_bridge 封冻 / typhoon_freeze / stake_lock）——advance 每 tick 调用
  updateEnvCycles() {
    if (!this.envDef) return;
    for (const b of this.envDef.behaviors || []) {
      if (b.id === 'ice_bridge_cycle') {
        const cyc = b.cycleSec || 24, frozen = b.frozenSec || 10;
        const ph = (this.time % cyc) < frozen;
        if (ph && !this.envState.iceFrozen) { this.envState.iceFrozen = true; this.pushEvent({ type: 'envPhase', env: 'ice_river', phase: 'frozen', dur: frozen }); }
        else if (!ph && this.envState.iceFrozen) { this.envState.iceFrozen = false; this.pushEvent({ type: 'envPhase', env: 'ice_river', phase: 'melted' }); }
      } else if (b.id === 'typhoon_freeze') {
        if (this.time >= (this.envState.typhoonAt || 0)) {
          this.envState.typhoonAt = this.time + (b.periodSec || 18);
          const effs = (b.effects || []);
          const f = effs.find(e => e.type === 'tower_freeze');
          if (f) {
            const ts = this.towers.filter(t => !t.dead && t.attack && this.units[t.unitId].attackType !== 'aura').sort(() => this.rng() - 0.5).slice(0, f.count || 2);
            for (const t of ts) t.frozenUntil = this.time + (f.durationSec || 4.5);
            this.pushEvent({ type: 'envEvent', env: 'typhoon', kind: 'tower_freeze', count: ts.length, dur: f.durationSec || 4.5 });
          }
        }
      } else if (b.id === 'stake_lock') {
        // 契约 envContract.stakeLock 参数优先（N19 r5：10s/封 5s/near_water_towers）
        const ec = (this.level.envContract && this.level.envContract.stakeLock) || null;
        const eff = ec && (ec.effects || [])[0] ? ec.effects[0] : { durationSec: 6, count: 1 };
        const period = (ec && ec.periodSec) || b.periodSec || 10;
        if (this.time >= (this.envState.stakeAt || 0)) {
          this.envState.stakeAt = this.time + period;
          let free = this.pads.filter(p => !p.towerUid && !this.padLocked(p.id));
          if (eff.targetSelect === 'near_water_towers' && this.routes.length > 1 && this.level.road.routeGroups) {
            const wr = this.routes[this.level.road.routeGroups.water || 1];
            free = free.slice().sort((a, b2) => wr.distTo(a.x, a.y) - wr.distTo(b2.x, b2.y));
          }
          for (let k = 0; k < (eff.count || 1) && k < free.length; k++) {
            this.padLocks[free[k].id] = this.time + (eff.durationSec || 5);
            this.pushEvent({ type: 'envEvent', env: 'jungle_mud', kind: 'stakeLock', pad: free[k].id, dur: eff.durationSec || 5 });
          }
        }
      }
    }
  }
  // 冰河封冻：敌军减速 30%（shortcut_toggle 几何近似，不改路线）
  envSpeedMult(e) {
    if (this.envState.iceFrozen && e.s > this.routes[e.routeIdx || 0].length * 0.35) return 0.7;
    return 1;
  }

  // ---------- Boss 阶段与周期行为 ----------
  // trigger 规范化（runtime_mechanics.triggerTaxonomy）：on_phase1_period(deprecated) → periodic + phaseGate{phase:1}
  _normTrigger(beh) {
    if (beh.trigger === 'on_phase1_period') return { t: 'periodic', gate: 1, periodSec: beh.periodSec || 10 };
    if (beh.trigger === 'periodic') return { t: 'periodic', gate: beh.phaseGate ? beh.phaseGate.phase : null, periodSec: beh.periodSec || 10 };
    return { t: beh.trigger || 'always', gate: null, periodSec: 0 };
  }
  _applyBossInstant(e, beh) {
    for (const eff of beh.effects || []) {
      if (eff.type === 'dodge_plus') e.dodge = Math.max(e.dodge, eff.value || 0.25);
      if (eff.type === 'speed_mult') e.speedMult = (e.speedMult || 1) * (eff.value || 1.2);
      if (eff.type === 'speed_set') { e.speed = e.baseSpeed * (eff.value || 1); e.speedMult = 1; }
      if (eff.type === 'armor_plus') { e.armorBoost = (e.armorBoost || 0) + (eff.value || 0); e.armorBoostUntil = this.time + (beh.durationSec || 6); }
      if (eff.type === 'purify_all_debuffs') { e.blockedUntil = 0; e.smokeUntil = 0; }
    }
  }
  _scheduleBossPeriodic(e, beh, def, scopePhase) {
    const n = this._normTrigger(beh);
    if (n.t !== 'periodic') return;
    e.bossBehaviors = e.bossBehaviors || [];
    if (e.bossBehaviors.some(pb => pb.id === beh.id)) return;
    // 周期技能作用域=定义它的阶段（Lead 按 docs/04#76：N04 dash/summon 每 10s 同触发、仅 P1，进 P2 停止；继承优先级待 planner v1.1 归一）
    e.bossBehaviors.push({ id: beh.id, beh, scope: scopePhase != null ? scopePhase : (n.gate != null ? n.gate : null), nextAt: this.time + n.periodSec });
  }
  _initBossBehaviors(e) {
    const def = e.bossDef;
    if (!def || !def.phases) return;
    e.baseSpeed = e.speed;
    e.armorBoost = 0; e.armorBoostUntil = 0;
    const p1 = def.phases.find(p => p.phase === 1) || def.phases[0];
    for (const beh of p1.behaviors || []) {
      this._applyBossInstant(e, beh);
      if (beh.trigger === 'on_start') { this._execBossEffects(e, beh); continue; }
      this._scheduleBossPeriodic(e, beh, def, p1.phase);
    }
  }
  _execBossEffects(e, beh) {
    for (const eff of beh.effects || []) {
      if (eff.type === 'shield') {
        // 黄金禁卫：46× 护盾先行（碎盾教学）
        e.shieldHp = Math.round(e.maxHp * (eff.mult || 46));
        this.pushEvent({ type: 'bossSkill', boss: e.uid, def: e.enemyId, skill: beh.id, shield: e.shieldHp });
      } else if (eff.type === 'aura_shield') {
        // 圣光方阵：周围敌人 2s 承伤 -20%
        e.auraGuardedUntil = this.time + 2;
        for (const o of this.enemies) if (o !== e && !o.dead && Math.hypot(o.x - e.x, o.y - e.y) <= (eff.rangeTiles || 2.2) * 4.5) o.guardedUntil = this.time + 2;
        this.pushEvent({ type: 'bossSkill', boss: e.uid, def: e.enemyId, skill: beh.id, auraShield: true });
      } else if (eff.type === 'purify_slow') {
        for (const t of this.towers) if (!t.dead) t.slowUntil = this.time + (eff.durationSec || 2);
        this.pushEvent({ type: 'bossSkill', boss: e.uid, def: e.enemyId, skill: beh.id, purify: true });
      } else if (eff.type === 'self_heal') {
        const heal = Math.round(e.maxHp * (eff.value || 0.03));
        e.hp = Math.min(e.maxHp, e.hp + heal);
        this.pushEvent({ type: 'bossSkill', boss: e.uid, def: e.enemyId, skill: beh.id, heal });
      }
    }
  }
  updateBosses(dt) {
    const gridToUnit = (typeof gridToUnitOf === 'function') ? gridToUnitOf() : 4.5; // 机读约定：格×4.5，禁其他系数
    for (const e of this.enemies) {
      if (!e.isBoss || e.dead) continue;
      const def = e.bossDef;
      if (!def || !def.phases) continue;
      const frac = e.hp / e.maxHp;
      const inherit = (this.mechanicsInheritance && this.mechanicsInheritance[def.bossId]) || {};
      // P3_trigger='P2+3s'：P3 与 P2 同阈值进场，行为延迟 3s 触发（phaseInheritance 机读规则）
      const gv = ph2 => (ph2.from != null ? ph2.from : (ph2.phase === 2 ? (inherit.P1_ends_at != null ? inherit.P1_ends_at : 0.5) : (ph2.phase === 3 ? 0 : 1))); // P3 排最后（延迟触发场景由 oneShot 分支携带）
      const phases = def.phases.slice().sort((a, b2) => gv(b2) - gv(a));
      for (const ph of phases) {
        // 阈值：显式 from，或继承表 P1_ends_at（P2 起）
        let gate = ph.from;
        if (gate == null && inherit.P1_ends_at != null) gate = ph.phase === 2 ? inherit.P1_ends_at : (ph.phase === 3 ? (inherit.P3_trigger === 'P2+3s' ? 0 : 0) : 1);
        if (gate == null && ph.phase === 2) gate = 0.5;
        if (gate == null && ph.phase === 3 && inherit.P3_trigger === 'P2+3s') gate = 0; // P2+3s：由 P2 进场定时器携带
        if (gate == null) continue;
        if (ph.phase === 1) continue; // P1 是出生阶段（spawn 即注册行为），不参与转换
        if (e.phase >= ph.phase) continue; // 已到达/越过该阶段
        if (frac <= gate) {
          e.phase = ph.phase;
          // 阶段清理：仅移除严格低于新阶段的周期技能（P1→P2 停 dash/summon；同阶段 scope 保留）
          e.bossBehaviors = (e.bossBehaviors || []).filter(pb => pb.scope == null || pb.scope >= e.phase);
          // P3 延迟触发（P2+3s）：随 P2 同阈进场即调度其行为定时器
          if (ph.phase === 2 && inherit.P2_oneShot && inherit.P3_trigger === 'P2+3s' && def.phases.some(x => x.phase === 3)) {
            this.pushTimer(this.time + (inherit.P3_durationSec != null ? 3 : 3), 'bossPhaseBehaviors', { bossUid: e.uid, phase: 3 });
          }
          for (const beh of ph.behaviors || []) {
            if (beh.trigger === 'threshold' && beh.hpBelow != null && frac > beh.hpBelow) continue; // 阈值未到
            const oneShot = inherit.P2_oneShot && ph.phase === 2;
            const delayed = inherit.P3_trigger === 'P2+3s' && ph.phase === 3;
            if (delayed) {
              this.pushTimer(this.time + 3, 'bossPhaseBehaviors', { bossUid: e.uid, phase: ph.phase });
              e.phase = ph.phase; // P3 与 P2 同阈进场，行为延后 3s
              this.pushEvent({ type: 'bossPhase', boss: e.uid, def: def.bossId, phase: ph.phase, frac: Math.round(frac * 1000) / 1000, x: e.x, y: e.y, delayed: 3 });
              break;
            } else if (oneShot) {
              this._execBossEffects(e, beh);
              for (const eff of beh.effects || []) {
                if (eff.type === 'move_backward') {
                  const dist = (eff.distanceTiles || 2.8) * gridToUnit;
                  e.s = Math.max(0, e.s - dist);
                  const p2 = this.routes[e.routeIdx || 0].at(e.s); e.x = p2.x; e.y = p2.y; e.r = p2.r;
                  this.pushEvent({ type: 'bossSkill', boss: e.uid, def: def.bossId, skill: beh.id, retreat: dist });
                }
              }
            } else {
              this._applyBossInstant(e, beh);
              this._scheduleBossPeriodic(e, beh, def, ph.phase);
            }
          }
          this.pushEvent({ type: 'bossPhase', boss: e.uid, def: def.bossId, phase: ph.phase, frac: Math.round(frac * 1000) / 1000, x: e.x, y: e.y });
          break;
        }
      }
      // 周期行为（突进/召唤）；阶段清理不清除既有周期行为（phaseInheritance 默认继承）
      for (const pb of e.bossBehaviors || []) {
        if (this.time < pb.nextAt) continue;
        pb.nextAt = this.time + (pb.beh.periodSec || 10);
        if (pb.scope != null && e.phase !== pb.scope) continue; // 作用域外不触发（调度已随阶段清理移除旧阶段的）
        this._execBossEffects(e, pb.beh);
        for (const eff of pb.beh.effects || []) {
          if (eff.type === 'move_forward') {
            const dist = (eff.distanceTiles || 1.4) * gridToUnit;
            const before = e.s;
            const er2 = this.routes[e.routeIdx || 0];
            e.s = Math.min(er2.length - 0.5, e.s + dist);
            const p = er2.at(e.s); e.x = p.x; e.y = p.y; e.r = p.r;
            this.pushEvent({ type: 'bossSkill', boss: e.uid, def: def.bossId, skill: pb.beh.id, x: e.x, y: e.y, dash: Math.round((e.s - before) * 100) / 100 });
          } else if (eff.type === 'move_backward') {
            const dist = (eff.distanceTiles || 2.8) * gridToUnit;
            const before = e.s;
            const er3 = this.routes[e.routeIdx || 0];
            e.s = Math.max(0, e.s - dist);
            const p = er3.at(e.s); e.x = p.x; e.y = p.y; e.r = p.r;
            this.pushEvent({ type: 'bossSkill', boss: e.uid, def: def.bossId, skill: pb.beh.id, x: e.x, y: e.y, retreat: Math.round((before - e.s) * 100) / 100 });
          } else if (eff.type === 'spawn') {
            const uids = [];
            for (let i = 0; i < (eff.count || 3); i++) {
              const spawnS = Math.max(0, e.s - 3 - i * 1.5);
              const en = this.spawnDirect(eff.enemy, e.wave, spawnS);
              if (en) uids.push(en.uid);
            }
            if (uids.length) this.pushEvent({ type: 'bossSkill', boss: e.uid, def: def.bossId, skill: pb.beh.id, spawn: eff.enemy, count: uids.length, uids });
          } else if (eff.type === 'tower_stun' || eff.type === 'tower_freeze') {
            const ts = this.towers.filter(t => !t.dead).sort(() => this.rng() - 0.5).slice(0, eff.count || 2);
            for (const t of ts) { t.frozenUntil = this.time + (eff.durationSec || 4.5); t.slowUntil = this.time + (eff.durationSec || 2); }
            this.pushEvent({ type: 'bossSkill', boss: e.uid, def: def.bossId, skill: pb.beh.id, freezeTowers: ts.length, dur: eff.durationSec || 4.5 });
          } else if (eff.type === 'parabolic_offset') {
            this.envState.parabolicOffset = eff.value || 0.25;
            this.pushEvent({ type: 'bossSkill', boss: e.uid, def: def.bossId, skill: pb.beh.id, parabolicOffset: eff.value || 0.25 });
          } else if (eff.type === 'stealth') {
            e.stealthUntil = this.time + (eff.durationSec || 3);
            this.pushEvent({ type: 'stealth_start', boss: e.uid, def: e.enemyId, dur: eff.durationSec || 3 });
            this.pushTimer(this.time + (eff.durationSec || 3), 'stealthEnd', { bossUid: e.uid });
            this.pushEvent({ type: 'bossSkill', boss: e.uid, def: e.enemyId, skill: pb.beh.id, stealth: eff.durationSec || 3 });
          } else if (eff.type === 'stun_summons') {
            // 象王践踏：我方塔 2s 减攻速（summons 被踩晕表现为减攻速）
            for (const t of this.towers) if (!t.dead && Math.hypot(t.x - e.x, t.y - e.y) <= (eff.rangeTiles || 2.2) * 4.5) t.slowUntil = this.time + (eff.durationSec || 2);
            this.pushEvent({ type: 'bossSkill', boss: e.uid, def: def.bossId, skill: pb.beh.id, stomp: true, range: eff.rangeTiles });
          } else if (eff.type === 'tower_attack_speed_down') {
            for (const t of this.towers) if (!t.dead) t.slowUntil = Math.max(t.slowUntil || 0, this.time + 1.5);
            this.pushEvent({ type: 'bossSkill', boss: e.uid, def: e.enemyId, skill: pb.beh.id, trample: true });
          }
        }
      }
    }
  }
  spawnDirect(enemyId, waveN, atS, routeIdx) {
    const isBoss = enemyId.startsWith('boss_');
    const st = isBoss ? this.bossStats(enemyId, waveN) : enemyStats(enemyId, waveN, this.level);
    if (!st) return null;
    routeIdx = routeIdx != null ? routeIdx : this.routeFor(enemyId, st, waveN);
    const p = this.routes[routeIdx].at(atS);
    const e = {
      uid: uid(), enemyId, wave: waveN,
      hp: st.hp, maxHp: st.hp, armor: st.armor, res: st.res,
      speed: st.speed, gold: st.gold, leak: st.leak, tags: st.tags,
      s: atS, routeIdx, x: p.x, y: p.y, r: p.r,
      atkCd: 2.0, attack: null, dot: null, flash: 0, dead: false, diedAt: 0, sieged: false,
      isBoss: !!st.isBoss, bossDef: st.bossDef || null, phase: 1, dodge: 0, dashT: 0, bossBehaviors: [],
    };
    this.enemies.push(e);
    if (st.isBoss) { this._initBossBehaviors(e); this.pushEvent({ type: 'bossIncoming', boss: e.uid, def: enemyId, wave: waveN, x: e.x, y: e.y }); }
    return e;
  }

  updateEnemies(dt) {
    this.updateSummons(dt);
    const left = [];
    for (const e of this.enemies) {
      if (e.dead) continue;
      // 召唤物拦截：summon_block 拦截者使敌军减速 40%（重甲/Boss 对策维度）
      if (this.summons.length) {
        for (const sm of this.summons) {
          if (sm.dead || sm.kind !== 'summon_block') continue;
          if (Math.hypot(e.x - sm.x, e.y - sm.y) <= 6) { e.blockedUntil = this.time + 0.4; break; }
        }
      }
      if (e.flash > 0) e.flash -= dt;
      // 蓄力期继续行军（弓骑扰阵），死亡/控制由 cancelAttack 处理
      let blockSlow = (e.blockedUntil && e.blockedUntil > this.time) ? 0.6 : 1;
      if (e.smokeUntil && e.smokeUntil > this.time) blockSlow *= 0.7; // 烟障
      e.s += e.speed * (e.speedMult || 1) * blockSlow * this.envSpeedMult(e) * dt;
      const er = this.routes[e.routeIdx || 0];
      const p = er.at(e.s);
      e.x = p.x; e.y = p.y; e.r = p.r;
      // 敌军远程状态机（契丹弩手）
      if (e.enemyId === 'enemy_xiliao_archer' && this.phase === 'combat' && !e.attack) {
        e.atkCd -= dt;
        if (e.atkCd <= 0) {
          const target = this.nearestTower(e.x, e.y, 16);
          if (target) this.startEnemyAttack(e, target);
        }
      }
      // 重甲/战象攻城演出
      const er4 = this.routes[e.routeIdx || 0];
      if ((e.enemyId === 'enemy_khwarazm_heavy' || e.enemyId === 'enemy_delhi_elephant') && !e.sieged && e.s >= er4.length - 8) {
        e.sieged = true;
        const gate = this.routes[e.routeIdx || 0].at(this.routes[e.routeIdx || 0].length);
        this.pushEvent({ type: 'siege', enemy: e.uid, def: e.enemyId, x: gate.x, y: gate.y });
      }
      if (e.s >= er.length) {
        e.dead = true;
        this.stats.leaked++;
        this.waveStats[this.waveIdx].leaked++;
        this.hp = Math.max(0, this.hp - e.leak);
        this.pushEvent({ type: 'leak', enemy: e.uid, def: e.enemyId, hp: this.hp, leak: e.leak });
        continue;
      }
      left.push(e);
    }
    this.enemies = left;
  }

  startEnemyAttack(e, target) {
    const attackId = 'atk_' + (attackSeq++);
    e.atkCd = 5.2;
    e.attack = {
      attackId, phase: 'charge', targetUid: target.uid,
      t0: this.time, chargeDur: releaseTimeOf(e.enemyId, 0.52),
      flight: 0.69, dmg: 14,
    };
    this.pushEvent({ type: 'attackCharge', attackId, owner: e.uid, ownerDef: e.enemyId, target: target.uid, x: e.x, y: e.y, tx: target.x, ty: target.y, chargeDur: e.attack.chargeDur });
  }
  cancelAttack(owner, attackId, reason) {
    const clear = (o) => { if (o && o.attack && (attackId == null || o.attack.attackId === attackId)) { o.attack = null; return true; } return false; };
    let ok = clear(owner);
    if (ok) this.pushEvent({ type: 'attackCancel', attackId, owner: owner.uid, reason });
    return ok;
  }
  // 蓄力→释放推进（敌我共用时钟检查）
  updateAttacksCommon() {
    for (const e of this.enemies) {
      if (e.dead || !e.attack || e.attack.phase !== 'charge') continue;
      if (this.time - e.attack.t0 >= e.attack.chargeDur) this.releaseEnemyAttack(e);
    }
    for (const t of this.towers) {
      if (!t.attack || t.attack.phase !== 'charge') continue;
      if (this.time - t.attack.t0 >= t.attack.chargeDur) this.releaseTowerAttack(t);
    }
  }
  releaseEnemyAttack(e) {
    const a = e.attack;
    const target = this.towers.find(x => x.uid === a.targetUid);
    const tx = target ? target.x : a.fallbackTx, ty = target ? target.y : a.fallbackTy;
    a.phase = 'released';
    a.sx = e.x; a.sy = e.y; a.tx = tx; a.ty = ty;
    this.projectiles.push({
      attackId: a.attackId, kind: 'enemyBolt', ownerUid: e.uid,
      targetUid: target ? target.uid : null,
      sx: e.x, sy: e.y, tx, ty, tRelease: this.time, flight: a.flight, dmg: a.dmg,
    });
    this.pushEvent({ type: 'attackRelease', attackId: a.attackId, owner: e.uid, sx: e.x, sy: e.y, tx, ty, flight: a.flight, kind: 'enemyBolt' });
    e.attack = null;
  }
  _enemyImpact(attackId) {
    const pr = this.projectiles.find(x => x.attackId === attackId);
    if (!pr) return;
    this.projectiles = this.projectiles.filter(x => x.attackId !== attackId);
    const tw = pr.targetUid ? this.towers.find(x => x.uid === pr.targetUid) : null;
    if (!tw) { this.pushEvent({ type: 'miss', attackId, x: pr.tx, y: pr.ty }); return; }
    if (tw.shieldT && tw.shieldT > 0) {
      this.pushEvent({ type: 'towerShielded', attackId, tower: tw.uid, x: tw.x, y: tw.y });
    } else {
      tw.hp -= pr.dmg;
      this.pushEvent({ type: 'towerDamaged', attackId, tower: tw.uid, dmg: pr.dmg, hp: tw.hp, x: tw.x, y: tw.y });
    }
    if (tw.hp <= 0) {
      this.towers = this.towers.filter(x => x.uid !== tw.uid);
      const pad = this.pads.find(p => p.towerUid === tw.uid);
      if (pad) pad.towerUid = null;
      if (this.heroState.stationedTowerUid === tw.uid) this.heroState.stationedTowerUid = null;
      this.refreshAuras();
      this.pushEvent({ type: 'towerDown', tower: tw.uid, x: tw.x, y: tw.y });
    }
  }

  nearestTower(x, y, range) {
    let best = null, bd = range * range;
    for (const t of this.towers) {
      const d = (t.x - x) * (t.x - x) + (t.y - y) * (t.y - y);
      if (d < bd) { bd = d; best = t; }
    }
    return best;
  }

  damage(e, dmg, source) {
    if (e.dead) return;
    if (e.dodge && this.rng() < e.dodge) {
      this.pushEvent({ type: 'bossDodge', enemy: e.uid, x: e.x, y: e.y });
      return;
    }
    let raw = dmg;
    if (source.fromTower && this.mods.dmgMult) raw *= this.mods.dmgMult; // 科技树：塔伤
    // Boss 护盾（baghdad 46×）：先扣盾；碎盾触发阶段事件；星塔炮组对盾 ×shieldMult
    if (e.shieldHp && e.shieldHp > 0) {
      const mult = source.shieldMult || 1;
      const toShield = Math.min(e.shieldHp, Math.round(raw * mult));
      e.shieldHp -= toShield;
      raw -= Math.round(toShield / mult);
      if (e.shieldHp <= 0) { e.shieldHp = 0; this.pushEvent({ type: 'bossShieldBreak', boss: e.uid, def: e.enemyId, x: e.x, y: e.y }); }
      if (raw <= 0) { this.pushEvent({ type: 'hit', attackId: source.attackId || null, enemy: e.uid, x: e.x, y: e.y, dmg: 0, shield: true }); return; }
    }
    // 火牛驯手百分比加成（6% MaxHP/s 共用规则：单次 ≤ 6%×(interval) 且 ≤ bossPctCap）
    if (source.pctHp && (e.tags.includes('giant') || e.isBoss || e.tags.includes('beast'))) {
      const cap = Math.min(e.maxHp * 0.06 * (source.interval || 1), source.bossPctCap || 190);
      raw += Math.round(Math.min(e.maxHp * source.pctHp, cap) * (1 + (source.giantBonus || 0)));
    }
    // 城墙掩体：前 40% 路段敌军受塔伤 -35%（siege_wall 参数化近似，几何不变）
    if (this.envDef && (this.envDef.behaviors || []).some(b => b.id === 'wall_cover') && e.s < this.routes[e.routeIdx || 0].length * 0.4) raw *= 0.65;
    // 羁绊·漠上烽火：显形/潜行敌人 +12% 承伤
    if (this.synergies.includes('syn_desert_beacon') && (e.stealthUntil > this.time || e.tags.includes('stealth_ambush'))) raw *= 1.12;
    // 圣光方阵：Boss 周围友军承伤 -20%
    if (e.auraGuardedUntil && e.auraGuardedUntil > this.time) raw *= 0.8;
    // 札撒律令：承伤 +20%
    if (e.vulnUntil && e.vulnUntil > this.time) raw *= 1.2;
    const armor = e.armor + (e.armorBoostUntil > this.time ? (e.armorBoost || 0) : 0);
    const mitig = raw * (100 / (100 + Math.max(0, armor - 4 * (source.pen || 0))));
    const applied = Math.max(1, Math.round(mitig * (1 - e.res / 150)));
    e.hp -= applied;
    e.flash = 0.12;
    this.pushEvent({ type: 'hit', attackId: source.attackId || null, enemy: e.uid, x: e.x, y: e.y, dmg: applied, crit: source.crit || false });
    if (e.hp <= 0) this.kill(e, source);
  }
  kill(e, source) {
    if (e.dead) return;
    e.dead = true;
    e.diedAt = this.time;
    if (e.attack) this.cancelAttack(e, e.attack.attackId, 'owner-dead');
    this.stats.kills++;
    this.waveStats[this.waveIdx].kills++;
    let gold = e.gold;
    // 王庭税吏光环：范围内击杀 +28%（等级每+1 +4%）
    const court = this.towers.find(t => t.unitId === 'v2_court' && !t.dead && Math.hypot(e.x - t.x, e.y - t.y) <= this.units.v2_court.auraRadius + (t.level - 1) * 2);
    if (court) { const u = this.units.v2_court; gold = Math.round(gold * (1 + (u.killGoldBonus || 0.28) + (court.level - 1) * 0.04)); }
    // 丝路双市：纳贡 +15%
    if (this.synergies.includes('syn_silk_road')) gold = Math.round(gold * 1.15);
    if (this.mods.killGoldMult) gold = Math.round(gold * this.mods.killGoldMult);
    this.earn(gold, 'kill', { enemy: e.uid, def: e.enemyId });
    this.pushEvent({ type: 'kill', enemy: e.uid, def: e.enemyId, name: nameOf(e.enemyId), x: e.x, y: e.y, gold: e.gold, isBoss: !!e.isBoss });
    if (e.isBoss) this.pushEvent({ type: 'bossDown', boss: e.uid, def: e.enemyId, x: e.x, y: e.y });
    this.enemies = this.enemies.filter(x => x !== e);
  }

  refreshAuras() {
    for (const t of this.towers) t.auraMult = 1;
    for (const drum of this.towers.filter(x => x.unitId === 'v2_drum')) {
      const r = this.units.v2_drum.auraRadius + (drum.level - 1) * 2;
      for (const t of this.towers) {
        if (t.uid === drum.uid) continue;
        if (Math.hypot(t.x - drum.x, t.y - drum.y) <= r) t.auraMult = 1 + this.units.v2_drum.auraAtkSpeed;
      }
    }
    for (const hs of this.heroStates) {
      if (!hs.stationedTowerUid) continue;
      const ht = this.towers.find(x => x.uid === hs.stationedTowerUid);
      const hero = this.heroes.find(h => h.id === hs.id);
      if (ht && hero) ht.auraMult = (ht.auraMult || 1) + hero.auraAtkSpeed;
    }
  }

  updateTowers(dt) {
    for (const t of this.towers) {
      if (t.shieldT && t.shieldT > 0) t.shieldT = Math.max(0, t.shieldT - dt);
      const u = this.units[t.unitId];
      if (u.attackType === 'aura' || u.attackType === 'econ_aura') continue;
      if (u.attackType === 'summon_block' || u.attackType === 'summon_volley') { this.updateSummonTower(t, u, dt); continue; } // 召唤塔走召唤链
      if (t.frozenUntil && t.frozenUntil > this.time) continue; // 台风/冰结冻结
      if (t.silenceUntil && t.silenceUntil > this.time) continue; // 迁徙停射
      if (t.attack && t.attack.phase === 'charge') continue; // 蓄力中不索敌
      let rate = t.auraMult || 1;
      if (t.slowUntil && t.slowUntil > this.time) rate *= 0.75; // 践踏减攻速（raden）
      t.cd -= dt * rate;
      const range = (t.branchStats && t.branchStats.range) || (u.range + (t.level >= 2 && u.upgrade && u.upgrade.rangeAdd ? u.upgrade.rangeAdd[t.level - 2] : 0));
      let target = null, bs = -1;
      for (const e of this.enemies) {
        if (e.dead) continue;
        if (e.stealthUntil && e.stealthUntil > this.time) continue; // 主动潜行（tran 水路）
        if (this.stormStealth() && e.tags.includes('stealth_ambush')) continue; // 沙暴潜行不显形
        if (Math.hypot(e.x - t.x, e.y - t.y) <= range * (this.storm.active ? 0.9 : 1) && e.s > bs) { bs = e.s; target = e; }
      }
      if (target && t.cd <= 0) {
        t.cd = u.interval;
        this.startTowerAttack(t, target, u);
      }
    }
  }
  startTowerAttack(t, target, u) {
    const attackId = 'atk_' + (attackSeq++);
    const lvIdx = t.level - 1;
    let dmg = u.shotDmg[lvIdx] || u.shotDmg[u.shotDmg.length - 1];
    let interval = u.interval;
    if (t.branchStats) {
      if (t.branchStats.dmg) dmg = Math.round(t.branchStats.dmg * 1.0); // 分支 lv4 段数值直接承载
      if (t.branchStats.interval) interval = t.branchStats.interval;
    }
    // 羁绊：草原风暴（cavalry_archer≥3）→ 游骑 22% 双发
    if (t.unitId === 'v2_rider' && this.synergies.includes('syn_steppe_storm') && this.rng() < 0.22) dmg = Math.round(dmg * 1.6);
    // releaseTime：投石车用动画释放点 0.62s，连弩直射 0（即时释放）
    const chargeDur = u.attackType === 'parabolic_aoe' ? releaseTimeOf('siege_trebuchet', 0.62) : 0;
    t.attack = {
      attackId, phase: 'charge', unitId: t.unitId, attackType: (t.branchStats && t.branchStats.attackType) || u.attackType,
      targetUid: target.uid, t0: this.time, chargeDur,
      flight: u.attackType === 'parabolic_aoe' ? 0.948 : 0, dmg,
      aoeRadius: u.aoeRadius || 0,
      fallbackTx: target.x, fallbackTy: target.y,
    };
    if (chargeDur === 0) this.releaseTowerAttack(t);
    else this.pushEvent({ type: 'attackCharge', attackId, owner: t.uid, ownerDef: t.unitId, target: target.uid, x: t.x, y: t.y, tx: target.x, ty: target.y, chargeDur });
  }
  releaseTowerAttack(t) {
    const a = t.attack;
    if (!a) return;
    const target = this.enemies.find(x => x.uid === a.targetUid);
    const tx = target ? target.x : a.fallbackTx, ty = target ? target.y : a.fallbackTy;
    a.phase = 'released';
    const flight = a.attackType === 'parabolic_aoe' ? a.flight || 0.948 : Math.max(0.14, Math.hypot(tx - t.x, ty - t.y) / 42);
    this.projectiles.push({
      attackId: a.attackId, kind: a.attackType === 'parabolic_aoe' ? 'splash' : 'direct',
      ownerUid: t.uid, targetUid: a.attackType === 'parabolic_aoe' ? null : (target ? target.uid : null),
      sx: t.x, sy: t.y, tx, ty, tRelease: this.time, flight, dmg: a.dmg, aoeRadius: a.aoeRadius, level: t.level,
    });
    this.pushEvent({ type: 'attackRelease', attackId: a.attackId, owner: t.uid, ownerDef: t.unitId, sx: t.x, sy: t.y, tx, ty, flight, kind: a.attackType });
    this.pushEvent({ type: 'shot', attackId: a.attackId, tower: t.uid, unit: t.unitId, attackType: a.attackType, sx: t.x, sy: t.y, tx, ty, enemy: a.targetUid, level: t.level, flight });
    t.attack = null;
  }
  _towerImpact(attackId) {
    const pr = this.projectiles.find(x => x.attackId === attackId);
    if (!pr) return;
    this.projectiles = this.projectiles.filter(x => x.attackId !== attackId);
    if (pr.kind === 'direct') {
      const e = pr.targetUid ? this.enemies.find(x => x.uid === pr.targetUid) : null;
      if (e && !e.dead) {
        const t = this.towers.find(x => x.uid === pr.ownerUid);
        const lvl = pr.level || 1;
        this.damage(e, pr.dmg, { pen: 4 + lvl * 2, crit: this.rng() < 0.08 + lvl * 0.02, attackId: pr.attackId, fromTower: true, towerUid: pr.ownerUid });
      } else {
        this.pushEvent({ type: 'miss', attackId, x: pr.tx, y: pr.ty });
      }
    } else {
      this.pushEvent({ type: 'impact', attackId, x: pr.tx, y: pr.ty, radius: pr.aoeRadius, kind: 'aoe' });
      for (const e of this.enemies) {
        if (e.dead) continue;
        const d = Math.hypot(e.x - pr.tx, e.y - pr.ty);
        if (d <= pr.aoeRadius) this.damage(e, d < pr.aoeRadius * 0.5 ? pr.dmg : Math.round(pr.dmg * 0.7), { pen: 4 + (pr.level || 1) * 2, crit: this.rng() < 0.05 + (pr.level || 1) * 0.02, attackId: pr.attackId });
      }
    }
  }
  updateProjectiles() {
    // 释放检查（蓄力→释放）与在途弹体命中统一走模拟时钟
    this.updateAttacksCommon();
    for (const pr of this.projectiles.slice()) {
      if (this.time - pr.tRelease >= pr.flight) {
        if (pr.kind === 'enemyBolt') this._enemyImpact(pr.attackId);
        else this._towerImpact(pr.attackId);
      } else if (!pr.scheduled) {
        pr.scheduled = true;
        this.pushTimer(pr.tRelease + pr.flight, pr.kind === 'enemyBolt' ? 'enemyImpact' : 'towerImpact', { attackId: pr.attackId });
      }
    }
  }

  updateDots(dt) {
    for (const e of this.enemies.slice()) {
      if (e.dead || !e.dot) continue;
      e.dot.t -= dt;
      e.dot.acc = (e.dot.acc || 0) + dt;
      if (e.dot.acc >= 0.5) {
        e.dot.acc = 0;
        e.hp -= e.dot.dps * 0.5;
        this.pushEvent({ type: 'dot', enemy: e.uid, x: e.x, y: e.y, dmg: Math.round(e.dot.dps * 0.5) });
        if (e.hp <= 0) this.kill(e, { pen: 0 });
      }
      if (e.dot && e.dot.t <= 0) e.dot = null;
    }
  }

  castUlt(heroId) {
    const hs = heroId ? this.heroStates.find(h => h.id === heroId) : this.heroStates.find(h => h.cd <= 0);
    if (!hs) return { ok: false, why: '未解锁' };
    if (hs.cd > 0 || this.finished) return { ok: false, why: '未就绪' };
    const hero = this.heroes.find(h => h.id === hs.id);
    const cdMult = this.synergies.includes('syn_tengri_majesty') ? 0.82 : 1; // 长生天威仪：ult cd -18%
    hs.cd = Math.round((hero.cd || 30) * cdMult * (this.mods.heroCdMult || 1));
    hs.cdMax = hs.cd;
    const src = hs.stationedTowerUid ? this.towers.find(x => x.uid === hs.stationedTowerUid) : null;
    const sx = src ? src.x : 50, sy = src ? src.y : 89;
    const front = (n) => this.enemies.filter(e => !e.dead).sort((a, b) => b.s - a.s).slice(0, n);
    const dmgAll = (list, dmg, opts) => { for (const e of list) this.damage(e, dmg, Object.assign({ pen: 12, attackId: 'ult_' + (attackSeq++), towerUid: src ? src.uid : null }, opts || {})); };
    switch (hs.id) {
      case 'hero_muqali': { // 太师阵令：刷新召唤物 + 全体护盾
        for (const t of this.towers) { t.shieldT = 5; if (this.units[t.unitId].summonCount) t.nextSummonAt = 0; }
        this.pushEvent({ type: 'ultCast', hero: hs.id, name: hero.name, ult: '太师阵令', sx, sy, support: true, dur: 5 });
        this.pushTimer(this.time + 5, 'shieldEnd', {});
        return { ok: true, support: true };
      }
      case 'hero_uriyangkhadai': { // 奇兵涉险：显形 + 烟障减速
        for (const e of this.enemies) { e.stealthUntil = 0; e.smokeUntil = this.time + 5; }
        this.pushEvent({ type: 'ultCast', hero: hs.id, name: hero.name, ult: '奇兵涉险', sx, sy, reveal: true });
        return { ok: true };
      }
      case 'hero_guokan': { // 火药轰鸣：无视护甲爆破前 4
        const ts = front(4); if (!ts.length) return { ok: false, why: '无敌军' };
        dmgAll(ts, hero.ultDmg, { pen: 999 });
        this.pushEvent({ type: 'ultCast', hero: hs.id, name: hero.name, ult: '火药轰鸣', sx, sy, targets: ts.length });
        return { ok: true };
      }
      case 'hero_jebe': { // 一箭绝杀：贯穿斩杀（最前 + 最低血）
        const ts = front(1).concat(this.enemies.filter(e => !e.dead && e.hp < e.maxHp * 0.15).slice(0, 2));
        if (!ts.length) return { ok: false, why: '无敌军' };
        dmgAll(ts, hero.ultDmg, { pen: 40 });
        this.pushEvent({ type: 'ultCast', hero: hs.id, name: hero.name, ult: '一箭绝杀', sx, sy, targets: ts.length });
        return { ok: true };
      }
      case 'hero_batu': { // 霜幕铁壁：冻结前段敌军 3s
        const ts = front(6); if (!ts.length) return { ok: false, why: '无敌军' };
        for (const e of ts) e.blockedUntil = this.time + 3;
        this.pushEvent({ type: 'ultCast', hero: hs.id, name: hero.name, ult: '霜幕铁壁', sx, sy, freeze: ts.length });
        return { ok: true };
      }
      case 'hero_tolui': { // 诱敌深入：嘲讽聚怪（全体减速 60% 4s）
        for (const e of this.enemies) if (!e.dead) e.blockedUntil = this.time + 4;
        this.pushEvent({ type: 'ultCast', hero: hs.id, name: hero.name, ult: '诱敌深入', sx, sy, taunt: true });
        return { ok: true };
      }
      case 'hero_subutai': { // 千里奔袭：前 6 目标 742
        const ts = front(6); if (!ts.length) return { ok: false, why: '无敌军' };
        dmgAll(ts, Math.round(hero.ultDmg / 6), { pen: 20 });
        this.pushEvent({ type: 'ultCast', hero: hs.id, name: hero.name, ult: '千里奔袭', sx, sy, targets: ts.length });
        return { ok: true };
      }
      case 'hero_chagatai': { // 札撒律令：敌军承伤 +20% 6s
        for (const e of this.enemies) if (!e.dead) e.auraGuardedUntil = 0, e.vulnUntil = this.time + 6;
        this.pushEvent({ type: 'ultCast', hero: hs.id, name: hero.name, ult: '札撒律令', sx, sy, law: true });
        return { ok: true };
      }
      case 'hero_genghis': { // 苍狼号令：全图攻速 +25% 8s
        for (const t of this.towers) t.auraMult = (t.auraMult || 1) + 0.25;
        this.pushTimer(this.time + 8, 'buffEnd', { kind: 'genghis' });
        this.pushEvent({ type: 'ultCast', hero: hs.id, name: hero.name, ult: '苍狼号令', sx, sy, globalBuff: true });
        return { ok: true };
      }
      case 'hero_kublai': { // 百铳齐鸣·海东青：前区 10 目标
        const ts = front(10); if (!ts.length) return { ok: false, why: '无敌军' };
        dmgAll(ts, Math.round(hero.ultDmg / 10), { pen: 15 });
        this.pushEvent({ type: 'ultCast', hero: hs.id, name: hero.name, ult: '百铳齐鸣', sx, sy, targets: ts.length });
        return { ok: true };
      }
      case 'hero_hulagu': { // 星坠火雨：3 波 1770 总量
        const ts = front(8); if (!ts.length) return { ok: false, why: '无敌军' };
        dmgAll(ts, Math.round(hero.ultDmg / 3), { pen: 25, aoe: true });
        this.pushTimer(this.time + 0.8, 'ultVolley', { targets: ts.map(t => t.uid), dmg: Math.round(hero.ultDmg / 3) });
        this.pushTimer(this.time + 1.6, 'ultVolley', { targets: ts.map(t => t.uid), dmg: Math.round(hero.ultDmg / 3) });
        this.pushEvent({ type: 'ultCast', hero: hs.id, name: hero.name, ult: '星坠火雨', sx, sy, meteor: true });
        return { ok: true };
      }
      case 'hero_rum_sultan': { // 双鹰援军：召唤 2 协防步卒
        const pad = this.pads.find(p => p.towerUid) || { x: 50, y: 100 };
        for (let i = 0; i < 2; i++) this.summons.push({ uid: uid(), ownerUid: hs.id, kind: 'summon_volley', hp: 240, maxHp: 240, armor: 35, x: pad.x + i * 3, y: pad.y, atkCd: 0, dead: false, dmg: 20, interval: 1.1, aoeTargets: 2, lifeUntil: this.time + 20 });
        this.pushEvent({ type: 'ultCast', hero: hs.id, name: hero.name, ult: '双鹰援军', sx, sy, reinforce: 2 });
        return { ok: true };
      }
      default: { // hero_jelme 狼矢齐发：6 目标箭雨（0.55s 引擎 volley 裁定）
        const ts = front(6); if (!ts.length) return { ok: false, why: '无敌军' };
        this.pushEvent({ type: 'ultCast', hero: hs.id, name: hero.name, ult: '狼矢齐发', sx, sy, targets: ts.map(t => ({ x: t.x, y: t.y, enemy: t.uid })) });
        this.pushTimer(this.time + 0.55, 'ultVolley', { targets: ts.map(t => t.uid), dmg: hero.ultDmg });
        return { ok: true, targets: ts.length };
      }
    }
  }
  _ultVolley(p) {
    const targetUids = p.targets || [];
    for (const id of targetUids) {
      const e = this.enemies.find(x => x.uid === id);
      if (e && !e.dead && !this.finished) this.damage(e, Math.round((p.dmg || 180) * (this.mods.ultDmgMult || 1)), { pen: 12, crit: false, fromTower: true });
    }
  }
  autoStation() {
    const unlocked = this.heroes.filter(h => this.waveIdx + 1 >= (this.unlockWaveOf(h.id) || 1));
    for (const h of unlocked) {
      if (!this._unlockedSet) this._unlockedSet = {};
      if (!this._unlockedSet[h.id]) {
        this._unlockedSet[h.id] = true;
        this.pushEvent({ type: 'heroUnlock', hero: h.id, name: h.name });
      }
    }
    const used = new Set(this.heroStates.map(hs => hs.stationedTowerUid).filter(Boolean));
    let stationed = used.size;
    for (const hs of this.heroStates) {
      if (stationed >= this.heroSlots) break; // 英雄位 1→2→3
      if (hs.stationedTowerUid || !this._unlockedSet || !this._unlockedSet[hs.id]) continue;
      const t = this.towers.find(x => x.unitId !== 'v2_drum' && x.unitId !== 'v2_court' && !used.has(x.uid));
      if (t) { hs.stationedTowerUid = t.uid; used.add(t.uid); stationed++; this.refreshAuras(); }
    }
  }
  unlockWaveOf(heroId) {
    const sch = (this.levelHeroSchedule || []) ;
    const it = sch.find(x => x.hero === heroId);
    return it ? it.unlockLevel : 1;
  }

  completeWave() {
    const w = this.level.waves[this.waveIdx];
    this.earn(w.bonus, 'waveBonus', { wave: w.n });
    this.pushEvent({ type: 'waveClear', wave: w.n, bonus: w.bonus });
    if (this.waveIdx >= this.level.waves.length - 1) {
      this.finished = true;
      if (this.hp <= 0) {
        // 末波清完与城防归零同刻：判定失败优先（不允许 hp0/0星 记为胜利）
        this.result = { win: false, stars: 0, hp: 0, wave: this.waveIdx + 1 };
        this.pushEvent({ type: 'defeat' });
      } else {
        const stars = this.hp >= this.maxHp ? 3 : this.hp >= 10 ? 2 : this.hp >= 1 ? 1 : 0;
        this.result = { win: true, stars, hp: this.hp };
        this.pushEvent({ type: 'victory', stars, hp: this.hp });
      }
    } else {
      this.phase = 'between';
      this.pushTimer(this.time + 2.2, 'nextPrep', {});
    }
  }

  state() {
    return {
      time: this.time, phase: this.phase, hp: this.hp, gold: this.gold,
      wave: this.waveIdx + 1, waveCount: this.level.waves.length,
      prepRemain: Math.max(0, this.prepRemain),
      enemies: this.enemies.filter(e => !e.dead).length,
      projectiles: this.projectiles.length,
      finished: this.finished, result: this.result, paused: this.paused,
      seed: this.seed,
    };
  }
}

// ---------- 快照（真实恢复：计时器/弹体/一次性奖励/RNG 全量序列化） ----------
export function serializeBattle(b) {
  return JSON.parse(JSON.stringify({
    v: 2,
    time: b.time, waveIdx: b.waveIdx, phase: b.phase, prepRemain: b.prepRemain,
    hp: b.hp, gold: b.gold, seed: b.seed, rngState: b._rngState,
    stats: b.stats, waveStats: b.waveStats, heroState: b.heroState,
    pads: b.pads.map(p => p.towerUid),
    towers: b.towers,
    enemies: b.enemies,
    spawnQueue: b.spawnQueue,
    projectiles: b.projectiles,
    timers: b._timers,
    storm: b.storm,
    heroStates: b.heroStates,
  }));
}
export function deserializeBattle(level, snap) {
  const b = new Battle(level, { seed: snap.seed });
  b.time = snap.time; b.waveIdx = snap.waveIdx; b.phase = snap.phase; b.prepRemain = snap.prepRemain;
  b.hp = snap.hp; b.gold = snap.gold; b._rngState = snap.rngState;
  b.stats = snap.stats; b.waveStats = snap.waveStats; b.heroState = snap.heroState;
  b.pads = b.pads.map((p, i) => Object.assign(p, { towerUid: snap.pads[i] }));
  b.towers = snap.towers.map(t => Object.assign({}, t));
  b.enemies = snap.enemies.map(e => Object.assign({}, e));
  b.spawnQueue = (snap.spawnQueue || []).map(s => Object.assign({}, s));
  b.projectiles = (snap.projectiles || []).map(p => Object.assign({}, p));
  b._timers = (snap.timers || []).map(t => Object.assign({}, t));
  b.storm = snap.storm || { active: false, t: 0, nextAt: 12 };
  b.heroStates = snap.heroStates || b.heroStates;
  b.heroState = b.heroStates[0];
  for (const e of b.enemies) { const p = b.route.at(e.s); e.x = p.x; e.y = p.y; e.r = p.r; }
  return b;
}
