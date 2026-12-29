// 战斗核心模拟（纯逻辑，固定 60 tick/s，倍速仅增加 tick 数）
import {
  CFG, BASE, MAPS, towerById, specialById, heroById, enemyById, bossById, nodeById, waveNodeById,
  mapCfgById, buildRoute, mapSlots, gridOf, display, ENV_INFO, SYNERGY_LIST,
} from './data.js';
import { HERO_ULT_NAME, heroUltMult } from './save.js';

const TICK = 1 / 60;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const d2 = (a, b) => { const dx = a.x - b.x, dy = a.y - b.y; return dx * dx + dy * dy; };
const dist = (a, b) => Math.sqrt(d2(a, b));
const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ROLE_START = {
  // 默认目标选择器
  direct_single: 'First', pierce_line: 'First', parabolic_aoe: 'Cluster',
  chain_arc: 'Shielded', ground_dot: 'Cluster', displacement_shot: 'First',
  percent_execute: 'Strongest', summon_block: 'First', aura_econ: 'First',
};

export class BattleEngine {
  constructor(opts = {}) {
    this.opts = opts;
    this.mode = opts.mode || 'main';
    this.isEndless = this.mode === 'endless';
    this.autoUlt = opts.autoUlt !== false;
    this.nodeId = opts.nodeId || 1;
    this.node = Object.assign({}, nodeById[this.nodeId]);
    this.waveNode = waveNodeById[this.nodeId];
    this.mapId = opts.mapId || this.node.map;
    this.map = MAPS[this.mapId];
    this.mapCfg = mapCfgById[this.mapId];
    this.meta = opts.meta || {};
    this.buffs = this.meta.buffs || {};
    this.tech = this.meta.tech || {};
    this.talents = this.meta.talents || {};
    this.relics = this.meta.relics || {};
    this.speed = opts.speed || 2;
    this.paused = false;
    this.rng = mulberry32(opts.seed || (Date.now() & 0x7fffffff));
    this.time = 0;
    this.wave = 0;
    this.wavesCleared = 0;
    this.phase = 'prep';
    this.prepRemain = opts.startWave ? 0 : 14;
    this.gold = opts.gold != null ? opts.gold : this.computeStartGold();
    this.tentHp = BASE.playerBaseHp;
    this.leaked = 0;
    this.uid = 1;
    this.towers = [];
    this.towerMap = {};
    this.enemies = [];
    this.summons = [];
    this.zones = [];
    this.decoys = [];
    this.heroZones = [];
    this.pendingImpacts = [];
    this.events = [];
    this.slots = mapSlots(this.mapId);
    this.slotMap = {};
    this.slots.forEach(s => { this.slotMap[s.key] = s; });
    this.commandCap = this.buffs.commandCap || 8;
    this.commandUsed = 0;
    this.wallIntact = true;
    this.iceFrozen = false;
    this.icePhase = 'melt';
    this.iceWarn = 0;
    this.iceCycleAt = 14;
    this.typhoonScatterUntil = 0;
    this.typhoonAt = 14;
    this.typhoonWarnUntil = 0;
    this.sandNextAt = 20;
    this.sandActiveUntil = 0;
    this.sandWarnUntil = 0;
    this.jungleStakeAt = 12;
    this.econTimers = {};
    this.synergies = new Set();
    this.heroSynergies = new Set();
    this.formation = (this.meta.formation || []).slice(0, this.buffs.heroSlots || 2);
    this.heroes = this.formation.map(id => {
      const hcfg = heroById[id];
      const hs = (this.meta.heroState && this.meta.heroState[id]) || { level: 1, stars: 1 };
      const ultMult = heroUltMult(id, { heroes: { [id]: hs } });
      const cdMax = hcfg.cd * (1 - (hs.stars >= 2 ? 0.10 : 0) - (this.buffs.heroCdReduce || 0) - 0.12 * (this.hasSynergy('syn_silk_road') ? 1 : 0) - 0.18 * (this.hasHeroSyn('tengri') ? 1 : 0));
      return {
        heroId: id, level: hs.level || 1, stars: hs.stars || 1, ultMult,
        towerUid: null, cd: Math.max(4, cdMax * 0.5), cdMax: Math.max(6, cdMax), auto: this.autoUlt,
        auraScale: (hs.stars >= 3) ? 1.25 : 1, star3: hs.stars >= 3, star5: hs.stars >= 5,
      };
    });
    this.toluiStacks = 0;
    this.kublaiWaveGold = 0;
    this.waveGoldKublai = false;
    this.bonusSilver = 0;
    this.currentWaveScales = { hpScale: 1, goldScale: 0.42 };
    this.spawnEvents = [];
    this.spawnIdx = 0;
    this.waveTime = 0;
    this.bossKills = 0;
    this.fatigueMult = 1;
    this.endlessEnvs = [];
    this.stats = { kills: 0, goldEarned: 0, damage: 0, towerDamage: 0, heroDamage: 0, ults: 0, leaks: 0, damageByTower: {} };
    this.envStacks = [];
    this.codexSeen = {};
    this.autoNext = this.buffs.hasAutoNext ? true : (opts.autoNext != null ? opts.autoNext : false);
    this.routeCache = {};
    this._statCache = new Map();
    this._statCacheAt = -1;
    this.deck = 0;
    this._evSeq = 0;
    this.result = null;
    this.finished = false;
    this.onEnd = null;
    this.pendingEndTimer = 0;
    this.waveLog = [];
    if (opts.wave) {
      // jump to a specific wave (test/debug/checkpoint)
      this.prepRemain = 0;
      this.wave = Math.max(0, opts.wave - 1);
      this.phase = 'prep';
    }
    if (opts.towers) {
      // restore/seed tower layout via test hooks
      opts.towers.forEach(t => this._forceBuild(t.defId, t.x, t.y, t.level || 1, t.branch || null, true));
    }
    this.pushEvent({ type: 'battleStart', nodeId: this.nodeId, map: this.mapId });
  }

  hasSynergy(id) { return this.synergies.has(id); }
  hasHeroSyn(id) { return this.heroSynergies.has(id); }

  computeStartGold() {
    const b = this.buffs;
    let g = this.node.startGold + (b.startGold || 0);
    g += 45 * (this.talents.tal_start_gold || 0);
    if (this.meta.heroState && this.meta.heroState.hero_kublai && this.meta.heroState.hero_kublai.owned && (this.meta.prestigeCount || 0) > 0) g += 120;
    if (this.opts.endlessStartGold) g = this.opts.endlessStartGold;
    return Math.round(g);
  }

  pushEvent(ev) {
    ev.t = this.time;
    ev.seq = ++this._evSeq;
    this.events.push(ev);
    if (this.events.length > 300) this.events.splice(0, this.events.length - 300);
  }

  // ---------- 路径 ----------
  getGroundStartPair(startIdx) {
    if (this.mapId === 'map_kamikaze') return { from: this.map.starts[1], to: this.map.ends[1] };
    return { from: this.map.starts[startIdx] || this.map.starts[0], to: this.map.ends[0] };
  }
  getWaterPair() {
    return { from: this.map.starts[0], to: this.map.ends[0] };
  }
  getRoute(startIdx, flying, allowIce) {
    if (this.mapId === 'map_kamikaze' && flying) {
      const key = 'water';
      if (!this.routeCache[key]) {
        const p = this.getWaterPair();
        this.routeCache[key] = buildRoute(this.mapId, { from: p.from, to: p.to, flying: true });
      }
      return this.routeCache[key];
    }
    const pair = this.getGroundStartPair(startIdx);
    const key = 'g' + startIdx + (allowIce ? 'i' : 'n');
    if (!this.routeCache[key]) {
      this.routeCache[key] = buildRoute(this.mapId, { from: pair.from, to: pair.to, allowIce: !!allowIce, flying: false });
    }
    return this.routeCache[key];
  }
  posAt(route, p) {
    if (!route) return { x: 0.5, y: 0.5 };
    const r = route.route;
    const f = clamp(p, 0, r.length - 1);
    const i = Math.min(r.length - 2, Math.floor(f));
    const frac = clamp(f - i, 0, 1);
    const a = r[i], b = r[i + 1];
    return { x: a[0] + 0.5 + (b[0] - a[0]) * frac, y: a[1] + 0.5 + (b[1] - a[1]) * frac };
  }

  // ---------- 波次生成 ----------
  currentWaveSpec(w) {
    if (!this.isEndless) {
      const data = this.waveNode.waves[w - 1];
      return {
        wave: w, hpScale: data.hpScale, goldScale: data.goldScale, groups: data.groups,
        bossId: data.bossId, waveBonus: data.waveBonus, totalWaves: this.waveNode.totalWaves,
      };
    }
    // 无尽模式：前4波复用本关模板，每5波 Boss 轮换，HP 走 1.12^floor((w-1)/5)
    const bossOrder = ['boss_jalal', 'boss_bahadur', 'boss_baghdad', 'boss_bela', 'boss_hojo', 'boss_viet_java', 'boss_baibars'];
    const hpScale = Math.pow(1.12, Math.floor((w - 1) / 5));
    const goldScale = Math.pow(this.node.difficulty, 0.16) * (0.42 + 0.015 * (w - 1));
    const baseIdx = ((w - 1) % 4) + 1;
    let groups = [];
    let bossId = null;
    if (w % 5 === 0) {
      bossId = bossOrder[Math.floor(w / 5 - 1) % bossOrder.length];
      const template = this.waveNode.waves[Math.min(this.waveNode.waves.length - 1, 4)];
      groups = template.groups.map(g => ({ enemyId: g.enemyId, count: g.count, interval: g.interval }));
    } else {
      const template = this.waveNode.waves[Math.min(this.waveNode.waves.length - 1, baseIdx)] || this.waveNode.waves[0];
      groups = template.groups.map(g => ({ enemyId: g.enemyId, count: g.count + Math.floor((w - 1) / 5), interval: g.interval }));
    }
    return {
      wave: w, hpScale, goldScale, groups, bossId,
      waveBonus: Math.round(34 * Math.pow(this.node.difficulty, 0.22) + 8 * w),
      totalWaves: Infinity,
    };
  }

  computeSynergies() {
    const s = this.synergies;
    s.clear();
    const hs = this.heroSynergies;
    hs.clear();
    const ts = this.towers.filter(t => !t.dead);
    const cnt = pred => ts.filter(pred).length;
    const hasBase = id => ts.some(t => t.baseId === id);
    const hasBranch = id => ts.some(t => t.level >= 4 && t.branch && towerById[t.baseId].branches[t.branch].id === id);
    const tagsOf = t => this.getTowerSpec(t).tags || [];
    const cav = cnt(t => tagsOf(t).includes('cavalry_archer'));
    const siege = cnt(t => tagsOf(t).includes('siege'));
    const alch = cnt(t => tagsOf(t).includes('alchemy'));
    const summon = cnt(t => tagsOf(t).includes('summon'));
    const supportEcon = cnt(t => tagsOf(t).includes('support') || tagsOf(t).includes('econ'));
    const factions = new Set(ts.map(t => t.faction || (towerById[t.baseId] && towerById[t.baseId].faction) || null).filter(Boolean));
    const beacon = cnt(t => t.baseId === 'beacon_tower');
    if (cav >= 3) s.add('syn_steppe_storm');
    if (siege >= 2 && alch >= 1) s.add('syn_imperial_ordnance');
    if (summon >= 2 && hasBase('goldenhorde_court')) s.add('syn_kipchak_curtain');
    if (supportEcon >= 2 && factions.size >= 2) s.add('syn_silk_road');
    if (beacon >= 1 && (hasBranch('kesig_sharpshooter') || hasBranch('trebuchet_counterweight'))) s.add('syn_desert_beacon');
    if ((hasBranch('ilkhan_battering_ram') || hasBranch('trebuchet_counterweight')) && hasBranch('ilkhan_naphtha')) s.add('syn_siege_symphony');
    const deployed = new Set(this.heroes.filter(h => h.towerUid).map(h => h.heroId));
    if (deployed.has('hero_genghis') && deployed.has('hero_subutai') && deployed.has('hero_tolui')) s.add('syn_tengri_majesty');
    // 5 组名将羁绊（docs/02 §四）
    const anyDeployed = deployed;
    if (anyDeployed.has('hero_subutai') && anyDeployed.has('hero_jebe')) hs.add('west_pair');
    if (anyDeployed.has('hero_hulagu') && (anyDeployed.has('hero_guokan') || anyDeployed.has('hero_kublai'))) hs.add('firepowder');
    if (anyDeployed.has('hero_jelme') && (anyDeployed.has('hero_jebe') || anyDeployed.has('hero_subutai'))) hs.add('four_dogs');
    if (anyDeployed.has('hero_subutai') && anyDeployed.has('hero_uriyangkhadai')) hs.add('father_son');
    if (anyDeployed.has('hero_genghis') && anyDeployed.has('hero_subutai') && anyDeployed.has('hero_tolui')) hs.add('tengri');
  }

  // ---------- 塔规格与面板 ----------
  getTowerSpec(t) {
    if (t.baseId === 'beacon_tower') {
      const sp = specialById.beacon_tower;
      return {
        attackType: 'beacon', damageType: 'none', tags: ['beacon', 'support'], mobile: false,
        dmg: 0, interval: 1, range: sp.range[t.level - 1], crit: 0, critMult: 1.6, flatPen: 0, pctPen: 0,
        shieldMult: 1, critAura: sp.critAura[t.level - 1], revealsStealth: true, countersSandstorm: true,
      };
    }
    if (t.baseId === 'rum_vassal_camp') {
      const sp = specialById.rum_vassal_camp;
      const lv = sp.levels[t.level - 1];
      return Object.assign({
        attackType: 'rum_camp', damageType: 'physical', tags: ['summon', 'blocker', 'support', 'ranged'],
        mobile: false, dmg: lv.volleyDmg, interval: lv.volleyInterval, range: 3.4 + 0.1 * (t.level - 1),
        crit: 0.05, critMult: 1.6, flatPen: 0, pctPen: 0, shieldMult: 1, aoeTargets: 1,
      }, lv);
    }
    const cfg = towerById[t.baseId];
    if (t.level <= 3) {
      const spec = cfg.baseLevels[t.level - 1];
      return Object.assign({}, spec, {
        attackType: cfg.attackType, damageType: cfg.damageType, tags: cfg.tags, mobile: !!cfg.mobile,
        specId: cfg.id,
      });
    }
    const br = cfg.branches[t.branch] || cfg.branches.A;
    const spec = br.levels[clamp(t.level - 4, 0, br.levels.length - 1)];
    return Object.assign({}, spec, {
      attackType: br.attackType, damageType: br.damageType, tags: br.tags, mobile: !!br.mobile,
      specId: br.id, faction: cfg.faction,
    });
  }

  towerDefId(t) {
    if (t.level >= 4 && t.branch && towerById[t.baseId]) return towerById[t.baseId].branches[t.branch].id;
    return t.baseId;
  }

  heroByIdInBattle(id) { return this.heroes.find(h => h.heroId === id); }
  heroTower(id) {
    const h = this.heroByIdInBattle(id);
    if (!h || !h.towerUid) return null;
    return this.towerMap[h.towerUid] || null;
  }
  heroOnTower(t) {
    return this.heroes.find(h => h.towerUid === t.uid) || null;
  }

  getTowerStats(t, force) {
    if (!force && this._statCacheAt === this.time && this._statCache.has(t.uid)) return this._statCache.get(t.uid);
    const b = this.buffs, tech = this.tech;
    const spec = this.getTowerSpec(t);
    const tags = spec.tags || [];
    const isAttack = spec.attackType !== 'beacon' && spec.attackType !== 'aura_econ' || (spec.dmg || 0) > 0;
    const tc = { x: t.x + 0.5, y: t.y + 0.5 };
    let dmgMult = (b.atkMult || 1) * (this.fatigueMult || 1);
    if (b.allStats) { /* 已含在 b.atkMult */ }
    let critAdd = (b.critAdd || 0);
    let critMultAdd = 0;
    let atkSpeed = 1;
    let rangeMult = 1 + (b.rangeMult || 0);
    let rangeFlat = 0;
    let shieldMult = spec.shieldMult || 1;
    let armorPierce = 0;
    let flatArmorBreak = 0;
    let pctArmorBreak = 0;
    let extraShots = 0;
    let everyNCrit = 0, everyNExtra = 0, executeThreshold = 0;
    let burnOnHit = null, slowOnHit = null, bleedOnHit = null;
    let stunOnHit = 0, fearOnHit = 0, blindOnHit = false, revealOnHit = 0;
    let critAuraPerTower = 0;
    let terrainResist = 0;
    let beaconProtected = false;
    let beaconBonus = 0;
    let kublaiMissile = 0;
    let hunterMax = spec.hunterMaxBonus || 0;
    let statusPower = 1 + 0.08 * (tech.tech_g3 || 0);

    // 兵种标签
    const isCav = tags.includes('cavalry_archer');
    const isSiege = tags.includes('siege') || tags.includes('gunpowder');
    const isAlchemy = tags.includes('alchemy') || spec.damageType === 'alchemy' || spec.damageType === 'true' || spec.damageType === 'hybrid';
    if (isCav) { atkSpeed += (b.cavAtkSpeed || 0) + 0.04 * (tech.tech_y1 || 1 ? tech.tech_y1 || 0 : 0); }
    if (isSiege) { dmgMult *= (1 + 0.06 * (tech.tech_y2 || 0)); }
    if (isAlchemy && (spec.damageType === 'alchemy' || spec.attackType === 'ground_dot' || spec.damageType === 'true' || spec.damageType === 'hybrid')) {
      dmgMult *= (1 + (b.alchemyDmg || 0) + 0.07 * (tech.tech_i1 || 0) * (spec.attackType === 'ground_dot' || spec.burnDps || spec.dotDps ? 1 : 0));
    }
    if (spec.damageType === 'true') dmgMult *= (1 + (b.trueDmg || 0));
    if (isAttack) critAdd += 0.02 * (tech.tech_i2 || 0);
    if (isSiege) shieldMult *= (1 + 0.15 * (b.siegeShieldDmg || 0) / 0.15 * 0 + 0); // placeholder
    if (b.siegeShieldDmg && (isSiege || tags.includes('shield_breaker'))) shieldMult *= (1 + b.siegeShieldDmg);
    shieldMult *= (1 + 0.10 * (tech.tech_i3 || 0));

    // 英雄光环
    for (const h of this.heroes) {
      const ht = this.towerMap[h.towerUid];
      if (!ht) continue;
      const sc = h.auraScale || 1;
      const hc = { x: ht.x + 0.5, y: ht.y + 0.5 };
      const d = Math.sqrt(d2(tc, hc));
      switch (h.heroId) {
        case 'hero_genghis':
          dmgMult *= 1 + 0.22 * sc * ((1 + (b.allStats || 0)));
          rangeMult *= 1 + 0.08 * sc;
          break;
        case 'hero_hulagu':
          if (isSiege || isAlchemy) dmgMult *= 1 + 0.30 * sc;
          if (isSiege || isAlchemy || spec.attackType === 'percent_execute') shieldMult *= 1 + 0.60 * sc;
          break;
        case 'hero_kublai':
          if (d <= 2.5 && isSiege) { armorPierce += 0.30; kublaiMissile = 0.45 * sc; }
          break;
        case 'hero_chagatai':
          if (d <= 2.4) { critAdd += 0.14 * sc; critMultAdd += 0.25 * sc; }
          break;
        case 'hero_subutai':
          if (isCav && d <= 2.2) atkSpeed += 0.40 * sc;
          break;
        case 'hero_guokan':
          if (isSiege && d <= 2.0) { atkSpeed += 0.28 * sc; pctArmorBreak = Math.max(pctArmorBreak, 0.22 * Math.min(1.5, sc)); }
          break;
        case 'hero_jebe':
          if (h.towerUid === t.uid) { rangeFlat += 1.2; executeThreshold = Math.max(executeThreshold, 0.15); }
          break;
        case 'hero_jelme':
          if (h.towerUid === t.uid && (isCav || tags.includes('ranged'))) {
            atkSpeed += 0.22 * sc; critAdd += 0.08 * sc; everyNExtra = 5;
          }
          break;
        case 'hero_muqali':
          if (d <= 2.2) dmgMult *= 1 + 0.15 * sc;
          break;
        case 'hero_uriyangkhadai':
          if (d <= 2.2) terrainResist = Math.max(terrainResist, 0.60);
          break;
        case 'hero_rum_sultan':
          if (this.mapId === 'map_west_asia' && isAttack) dmgMult *= 1 + 0.25 * sc;
          break;
        case 'hero_batu':
          if (tags.includes('summon')) dmgMult *= 1;
          break;
      }
    }
    if (this.toluiStacks > 0) atkSpeed += this.toluiStacks * 0.025;

    // 友塔光环（斡耳朵/烽火台/观星台）
    let auraSpeed = 0, auraRange = 0, auraHeroCd = 0;
    for (const o of this.towers) {
      if (o === t || o.dead || !o.built) continue;
      const os = this.getTowerSpec(o);
      const oc = { x: o.x + 0.5, y: o.y + 0.5 };
      const d = Math.sqrt(d2(tc, oc));
      if (o.baseId === 'beacon_tower') {
        if (d <= os.range) {
          beaconProtected = true;
          critAdd += os.critAura || 0;
          beaconBonus = b.beaconVisionDmg || 0;
        }
        continue;
      }
      if (os.attackType === 'aura_econ') {
        if (d <= (os.range || 0) + 0.43) {
          if (os.atkSpeedAura) auraSpeed = Math.max(auraSpeed, os.atkSpeedAura);
          if (os.rangeAura) auraRange = Math.max(auraRange, os.rangeAura);
          if (os.heroCdReduce) auraHeroCd = Math.max(auraHeroCd, os.heroCdReduce);
        }
      }
      if (o.level >= 4 && o.branch === 'A' && o.baseId === 'ilkhan_abbasid') {
        // 观星台星图共鸣
        let near = 0;
        for (const q of this.towers) if (q !== o && !q.dead && q.built && dist({ x: q.x + 0.5, y: q.y + 0.5 }, oc) <= 2.2) near++;
        if (d <= 2.2 || o === t) critAdd += (os.critAuraPerTower || 0) * Math.min(5, near - 1 >= 0 ? near - 1 : 0);
      }
    }
    atkSpeed += auraSpeed;
    rangeMult *= 1 + auraRange;

    // 羁绊
    if (this.hasSynergy('syn_tengri_majesty')) critAdd += 0.15;
    if (this.hasSynergy('syn_desert_beacon') && beaconProtected) { /* damage handled per hit */ }
    if (this.hasSynergy('syn_imperial_ordnance')) shieldMult *= 1 + 0.25;
    if (this.hasSynergy('syn_steppe_storm') && isCav && spec.attackType === 'direct_single') { /* double shot handled on fire */ }
    if (this.hasHeroSyn('west_pair') && isCav) rangeFlat += 0.5;

    // 地形
    if (t.slotType === 'H' && isAttack) rangeFlat += 0.5;
    if (t.slotType === 'M' && spec.mobile) atkSpeed += 0.12;
    if (this.map.env === 'jungle_mud' && isCav && t.slotType !== 'H') {
      const resist = clamp(Math.max(terrainResist, b.terrainPenalty || 0, this.hasHeroSyn('father_son') ? 0.5 : 0), 0, 0.85);
      rangeMult *= (1 - 0.25 * (1 - resist));
      atkSpeed *= (1 - 0.35 * (1 - resist));
    }
    if (this.hasEndlessEnv('sandstorm')) { /* handled like sandstorm below */ }
    // 沙暴
    const sandActive = this.time < this.sandActiveUntil || this.hasEndlessEnv('sandstorm');
    let sandPenalty = false;
    if (sandActive && !beaconProtected && isAttack && this.map.env === 'sandstorm' || (sandActive && !beaconProtected && isAttack && this.hasEndlessEnv('sandstorm'))) {
      sandPenalty = true;
      rangeMult *= 0.70;
      dmgMult *= 0.85;
    }
    // 泥沼无尽叠加
    if (this.hasEndlessEnv('jungle_mud') && isCav && t.slotType !== 'H') {
      rangeMult *= 0.85; atkSpeed *= 0.8;
    }

    let range = (spec.range || 0) * rangeMult + rangeFlat;
    let interval = (spec.interval || 1) / Math.max(0.2, atkSpeed);
    let critChance = clamp((spec.crit || 0) + critAdd, 0, 0.90);
    const dmgType = spec.damageType || 'physical';
    const stats = {
      dmg: spec.dmg || 0, damageType: dmgType,
      dmgMult, crit: critChance, critMult: (spec.critMult || 1.6) + critMultAdd,
      flatPen: spec.flatPen || 0, pctPen: (spec.pctPen || 0) + armorPierce + pctArmorBreak,
      shieldMult, aoeRadius: (spec.aoeRadius || 0) * (this.hasSynergy('syn_imperial_ordnance') ? 1.25 : 1),
      pierceMax: spec.pierceMax || 1, chainTargets: spec.chainTargets || 2,
      attackType: spec.attackType, tags, mobile: !!spec.mobile, range, interval, atkSpeed,
      critAdd, rangeFlat, executeThreshold, everyNCrit, everyNExtra, extraShots, kublaiMissile,
      burnOnHit, slowOnHit, bleedOnHit, stunOnHit, fearOnHit, blindOnHit, revealOnHit,
      beaconProtected, beaconBonus, sandPenalty, statusPower,
      heroCdReduce: (b.heroCdReduce || 0) + auraHeroCd + (this.hasSynergy('syn_silk_road') ? 0.12 : 0),
      spec, faction: spec.faction || (towerById[t.baseId] && towerById[t.baseId].faction) || 'special',
      hunterMax, percentHp: spec.pctHp || 0, bossPctCap: spec.bossPctCap || 0, giantBonus: spec.giantBonus || 0,
      antiAirBonus: spec.antiAirBonus || 0, alchemyPierce: spec.alchemyPierce || 0,
      armorBreakPct: spec.armorBreakPct || 0, maxBurnStacks: (spec.maxStacks || 2) + (this.hasSynergy('syn_imperial_ordnance') ? 2 : 0),
      dotDps: spec.dotDps || 0, dotDur: spec.dotDur || 0, trueRatio: spec.trueRatio, dmgDps: spec.dps,
      stunSec: spec.stunSec || 0, fearSec: spec.fearSec || 0, knockbackEvery: spec.knockbackEvery || 0, knockbackDist: spec.knockbackDist || 0,
      slow: spec.slow || 0, bleedDps: spec.bleedDps || 0, alchemyVuln: spec.alchemyVuln || 0, blind: !!spec.blind,
      atkSpeedMult: atkSpeed, rangeMult, wallBonus: (spec.tags && spec.tags.includes('shield_breaker')) ? 1 : 0,
      isAttack, dmgBase: spec.dmg || 0,
    };
    if (this._statCacheAt !== this.time) { this._statCache.clear(); this._statCacheAt = this.time; }
    this._statCache.set(t.uid, stats);
    return stats;
  }

  // ---------- 建造 / 升级 / 出售 / 迁徙 / 洗点 ----------
  unlockedBaseTowers() {
    const arr = [];
    const meta = this.meta;
    for (const t of CFG.towers) {
      if (!meta.factionUnlocked || meta.factionUnlocked[t.faction] !== false) arr.push(t.id);
      else if (t.faction === 'chagatai' && meta.chagataiUnlocked) arr.push(t.id);
      else if (t.faction === 'ilkhan' && meta.ilkhanUnlocked) arr.push(t.id);
      else if (t.faction === 'goldenhorde' && meta.goldenhordeUnlocked) arr.push(t.id);
    }
    if (this.meta.rumUnlocked) arr.push('rum_vassal_camp');
    return arr;
  }

  canBuildOnSlot(slot, defId) {
    if (!slot) return false;
    const occ = this.towers.find(t => t.x === slot.x && t.y === slot.y && !t.dead);
    if (occ) return false;
    if (slot.type === 'B') return defId === 'beacon_tower';
    if (defId === 'beacon_tower') return false;
    if (defId === 'rum_vassal_camp') return !!this.meta.rumUnlocked;
    const base = towerById[defId];
    if (!base) return false;
    if (base.faction === 'chagatai' && !this.meta.chagataiUnlocked && !this.meta.factionUnlocked) return false;
    if (base.faction === 'ilkhan' && !this.meta.ilkhanUnlocked && !this.meta.factionUnlocked) return false;
    if (base.faction === 'goldenhorde' && !this.meta.goldenhordeUnlocked && !this.meta.factionUnlocked) return false;
    return true;
  }

  buildCost(defId) {
    if (defId === 'beacon_tower') return specialById.beacon_tower.costLv1;
    let cost;
    if (defId === 'rum_vassal_camp') cost = specialById.rum_vassal_camp.costLv1;
    else cost = towerById[defId].c1;
    if (defId === 'rum_vassal_camp' && this.mapId === 'map_west_asia') cost *= (1 - specialById.rum_vassal_camp.westAsiaDiscount);
    return Math.round(cost);
  }
  upgradeCost(t, targetLevel) {
    const lv = targetLevel || t.level + 1;
    let cost;
    if (t.baseId === 'beacon_tower') cost = lv === 2 ? specialById.beacon_tower.upgradeCostLv2 : 0;
    else if (t.baseId === 'rum_vassal_camp') cost = specialById.rum_vassal_camp.upgradeCosts[lv - 2] || 0;
    else cost = towerById[t.baseId].c1 * BASE.levelCostMultipliers[lv - 1];
    if (lv <= 3 && (this.talents.tal_auto_branch || 0) > 0 && t.baseId !== 'beacon_tower' && t.baseId !== 'rum_vassal_camp') cost *= (1 - 0.12 * this.talents.tal_auto_branch);
    if (t.baseId === 'rum_vassal_camp' && this.mapId === 'map_west_asia') cost *= (1 - specialById.rum_vassal_camp.westAsiaDiscount);
    return Math.round(cost);
  }

  buildTower(defId, x, y) {
    const slot = this.slotMap[x + ',' + y];
    if (!this.canBuildOnSlot(slot, defId)) return { error: 'slot' };
    const cost = this.buildCost(defId);
    if (this.gold < cost) return { error: 'gold' };
    const noCap = defId === 'beacon_tower';
    if (!noCap && this.commandUsed >= this.commandCap) return { error: 'cap' };
    return this._forceBuild(defId, x, y, 1, null, false, cost);
  }

  _forceBuild(defId, x, y, level, branch, free, costOverride, silent) {
    const slot = this.slotMap[x + ',' + y];
    if (!slot) return { error: 'slot' };
    if (!towerById[defId] && !specialById[defId]) return { error: 'def' };
    if (slot.type === 'B' && defId !== 'beacon_tower') return { error: 'slot' };
    if (slot.type !== 'B' && defId === 'beacon_tower') return { error: 'slot' };
    if (this.towers.some(t => t.x === x && t.y === y && !t.dead)) return { error: 'occupied' };
    const cost = costOverride != null ? costOverride : this.buildCost(defId);
    if (!free && this.gold < cost) return { error: 'gold' };
    if (!free && defId !== 'beacon_tower' && this.commandUsed >= this.commandCap) return { error: 'cap' };
    if (!free) this.gold -= cost;
    const base = defId !== 'beacon_tower' && defId !== 'rum_vassal_camp' ? towerById[defId] : null;
    const spec0 = defId === 'beacon_tower' || defId === 'rum_vassal_camp' ? null : base;
    let atk = 'First';
    if (base) atk = ROLE_START[base.attackType] || 'First';
    if (defId === 'rum_vassal_camp') atk = 'First';
    if (defId === 'beacon_tower') atk = 'First';
    const t = {
      uid: 't' + (this.uid++), baseId: defId, level: level || 1, branch: branch || null, x, y,
      slotType: slot.type, invested: cost, targetSelector: atk, cooldown: 0.1, atkCount: 0,
      frozen: 0, relocateCd: 0, relocateStun: 0, summonCd: 0, volleyCd: 0, roarCd: 9, taxCount: 0,
      econTimer: 0, pulseTimer: 0, heroId: null, built: true, dead: false, atkSlowT: 0, atkSlowMult: 1,
      summonRespawnCd: 0, courtTimer: 0, daruTimer: 0, rumCd: 0, starter: 0,
    };
    this.towers.push(t);
    this.towerMap[t.uid] = t;
    if (defId !== 'beacon_tower') this.commandUsed++;
    // 自动驻守空闲名将
    const freeHero = this.heroes.find(h => !h.towerUid);
    if (freeHero) { freeHero.towerUid = t.uid; t.heroId = freeHero.heroId; }
    this.computeSynergies();
    this._statCacheAt = -1;
    this.pushEvent({ type: 'build', towerUid: t.uid, x, y, defId, level: t.level, branch: t.branch, free: !!free });
    return { tower: t };
  }

  upgradeTower(uid) {
    const t = this.towerMap[uid];
    if (!t || t.dead) return { error: 'none' };
    const maxLv = t.baseId === 'beacon_tower' ? 2 : (t.baseId === 'rum_vassal_camp' ? 3 : 6);
    if (t.level >= maxLv) return { error: 'max' };
    if (t.level === 3 && t.baseId !== 'beacon_tower' && t.baseId !== 'rum_vassal_camp') return { error: 'branch' };
    const cost = this.upgradeCost(t, t.level + 1);
    if (this.gold < cost) return { error: 'gold' };
    this.gold -= cost; t.invested += cost;
    t.level += 1;
    if (t.level >= 4 && t.baseId !== 'beacon_tower' && t.baseId !== 'rum_vassal_camp' && !t.branch) {
      // shouldn't happen without branch call
      t.level -= 1; this.gold += cost; t.invested -= cost; return { error: 'branch' };
    }
    this.computeSynergies();
    this._statCacheAt = -1;
    this.pushEvent({ type: 'upgrade', towerUid: uid, level: t.level, x: t.x, y: t.y });
    return { ok: true, level: t.level, cost };
  }

  chooseBranch(uid, branch) {
    const t = this.towerMap[uid];
    if (!t || t.dead || t.level !== 3 || (branch !== 'A' && branch !== 'B')) return { error: 'branch' };
    if (t.baseId === 'beacon_tower' || t.baseId === 'rum_vassal_camp') return { error: 'branch' };
    const cost = this.upgradeCost(t, 4);
    if (this.gold < cost) return { error: 'gold' };
    this.gold -= cost; t.invested += cost; t.level = 4; t.branch = branch;
    this.computeSynergies();
    this._statCacheAt = -1;
    this.pushEvent({ type: 'branch', towerUid: uid, branch, x: t.x, y: t.y, name: this.towerDefId(t) });
    return { ok: true, cost };
  }

  sellValue(t) {
    const rate = t.level >= 4 ? BASE.sellRefundAdvanced : BASE.sellRefundBase;
    return Math.floor(t.invested * rate);
  }

  sellTower(uid) {
    const t = this.towerMap[uid];
    if (!t || t.dead) return { error: 'none' };
    if (this.phase === 'combat' && this.currentWaveHasBoss()) return { error: 'boss' };
    const refund = this.sellValue(t);
    this.gold += refund;
    t.dead = true;
    if (t.baseId !== 'beacon_tower') this.commandUsed = Math.max(0, this.commandUsed - 1);
    // 撤回驻守英雄，6秒后可改派
    const h = this.heroOnTower(t);
    if (h) { h.towerUid = null; h.cd = Math.min(h.cd, 0); }
    this.summons = this.summons.filter(s => { if (s.towerUid === uid) { s.alive = false; } return s.towerUid !== uid; });
    this.computeSynergies();
    this._statCacheAt = -1;
    this.pushEvent({ type: 'sell', towerUid: uid, x: t.x, y: t.y, refund });
    return { ok: true, refund };
  }

  respecBranch(uid) {
    const t = this.towerMap[uid];
    if (!t || t.dead || t.level < 4 || !t.branch) return { error: 'respec' };
    if (this.phase === 'combat' && this.currentWaveHasBoss()) return { error: 'boss' };
    // 仅返还转职及后续投入的80%，塔回到Lv3
    const lv4cost = this.upgradeCost(t, 4);
    let lv5cost = 0, lv6cost = 0;
    if (t.level >= 5) lv5cost = this.upgradeCost(Object.assign({}, t, { level: 4 }), 5);
    if (t.level >= 6) lv6cost = this.upgradeCost(Object.assign({}, t, { level: 5 }), 6);
    const spent = lv4cost + lv5cost + lv6cost;
    const refund = Math.floor(spent * BASE.respecBranchRefund);
    // 恢复为升级成本计算：升级费基数用塔c1
    const c1 = towerById[t.baseId].c1;
    const lv4base = c1 * BASE.levelCostMultipliers[3];
    const lv5base = c1 * BASE.levelCostMultipliers[4];
    const lv6base = c1 * BASE.levelCostMultipliers[5];
    const actualSpent = lv4base + (t.level >= 5 ? lv5base : 0) + (t.level >= 6 ? lv6base : 0);
    const actualRefund = Math.floor(actualSpent * BASE.respecBranchRefund);
    this.gold += actualRefund;
    t.invested -= actualSpent;
    t.level = 3; t.branch = null;
    this.computeSynergies();
    this._statCacheAt = -1;
    this.pushEvent({ type: 'respec', towerUid: uid, refund: actualRefund, x: t.x, y: t.y });
    return { ok: true, refund: actualRefund };
  }

  canMoveTower(t, toX, toY) {
    if (!t || t.dead) return { error: 'none' };
    const spec = this.getTowerSpec(t);
    if (!spec.mobile) return { error: 'immobile' };
    if (t.relocateCd > 0) return { error: 'cd' };
    const slot = this.slotMap[toX + ',' + toY];
    if (!slot) return { error: 'slot' };
    if (slot.type !== 'T' && slot.type !== 'M') return { error: 'slot' };
    if (t.x === toX && t.y === toY) return { error: 'same' };
    if (this.towers.some(o => !o.dead && o.x === toX && o.y === toY)) return { error: 'occupied' };
    if (t.stakeBlocked > 0) return { error: 'blocked' };
    return { ok: true };
  }

  moveTower(uid, toX, toY) {
    const t = this.towerMap[uid];
    const chk = this.canMoveTower(t, toX, toY);
    if (!chk.ok) return chk;
    let cd = BASE.mobileMoveCooldownSec;
    if (t.slotType === 'M') cd -= 3; // 从营地出发减3s
    cd -= 1 * (this.tech.tech_c1 || 0);
    if (this.map.env === 'jungle_mud') cd *= 2;
    cd = Math.max(4, cd);
    const stun = BASE.mobileRelocateStunSec * (this.hasHeroSyn('father_son') && this.map.env === 'jungle_mud' ? 0.5 : 1);
    const fromX = t.x, fromY = t.y;
    t.x = toX; t.y = toY; t.slotType = this.slotMap[toX + ',' + toY].type;
    t.relocateCd = cd; t.relocateStun = stun; t.cooldown = Math.max(t.cooldown, 0.1);
    this._statCacheAt = -1;
    this.pushEvent({ type: 'move', towerUid: uid, fromX, fromY, toX, toY });
    return { ok: true, cd, stun };
  }

  setTargetSelector(uid, sel) {
    const t = this.towerMap[uid];
    if (!t) return false;
    t.targetSelector = sel;
    return true;
  }

  // ---------- 波次开始 ----------
  currentWaveHasBoss() {
    const w = this.currentWaveSpec(this.wave);
    return !!w.bossId;
  }

  startWave(early) {
    if (this.phase !== 'prep') return false;
    if (early && this.prepRemain > 0.5) {
      const bonus = Math.floor(this.prepRemain * BASE.earlyWaveBonusPerSec);
      if (bonus > 0) {
        this.gold += bonus; this.stats.goldEarned += bonus;
        this.pushEvent({ type: 'earlyBonus', amount: bonus });
      }
    }
    this.wave += 1;
    const wd = this.currentWaveSpec(this.wave);
    this.currentWaveData = wd;
    this.currentWaveScales = { hpScale: wd.hpScale, goldScale: wd.goldScale };
    this.phase = 'combat';
    this.waveTime = 0;
    this.spawnIdx = 0;
    this.spawnEvents = this.buildSpawnEvents(wd);
    this.waveStartTime = this.time;
    if (this.isEndless && this.wave > 10) this.fatigueMult = Math.max(BASE.fatigueCap ? 0.7 : 0.7, 1 - 0.02 * (this.wave - 10));
    this.pushEvent({ type: 'waveStart', wave: this.wave, bossId: wd.bossId, endless: this.isEndless });
    return true;
  }

  buildSpawnEvents(wd) {
    const ev = [];
    const fly = defId => {
      if (bossById[defId]) return (defId === 'boss_hojo');
      const e = enemyById[defId];
      return !!(e && (e.tags.includes('flying_naval')));
    };
    if (wd.bossId) {
      if (wd.bossId === 'boss_viet_java') {
        ev.push({ t: 0.6, defId: 'boss_viet_java_tran', boss: true, startIdx: 0 });
        ev.push({ t: 1.6, defId: 'boss_viet_java_raden', boss: true, startIdx: 0 });
      } else {
        ev.push({ t: 0.6, defId: wd.bossId, boss: true, startIdx: this.mapId === 'map_kamikaze' ? 0 : 0 });
      }
    }
    (wd.groups || []).forEach((g, gi) => {
      for (let i = 0; i < g.count; i++) {
        let startIdx = 0;
        if (this.mapId === 'map_kamikaze') startIdx = fly(g.enemyId) ? 0 : 1;
        else if (this.mapId === 'map_west_asia') startIdx = (gi + i) % 2;
        ev.push({ t: 1.4 + gi * 1.0 + i * g.interval, defId: g.enemyId, boss: false, startIdx });
      }
    });
    ev.sort((a, b) => a.t - b.t);
    return ev;
  }

  // ---------- 敌人生成 ----------
  spawnEnemy(defId, opts = {}) {
    const isBoss = !!opts.boss || !!bossById[defId] || defId.startsWith('boss_viet_java_');
    let baseDef, hpMult, armor, res, speed, leak, shieldMult, tags, nameId, gold;
    if (isBoss) {
      if (defId === 'boss_viet_java_tran') {
        baseDef = bossById.boss_viet_java;
        hpMult = 64; armor = 90; res = 70; speed = 0.70; leak = 5; shieldMult = 0; tags = ['boss', 'stealth_ambush']; nameId = 'boss_viet_java_tran';
      } else if (defId === 'boss_viet_java_raden') {
        baseDef = bossById.boss_viet_java;
        hpMult = 71; armor = 90; res = 70; speed = 0.62; leak = 5; shieldMult = 0; tags = ['boss', 'giant_beast']; nameId = 'boss_viet_java_raden';
      } else {
        baseDef = bossById[defId];
        if (!baseDef) return null;
        hpMult = baseDef.hpMult; armor = baseDef.armor; res = baseDef.res; speed = baseDef.speed; leak = baseDef.leak; shieldMult = baseDef.shieldMult || 0;
        tags = ['boss'];
        nameId = defId;
      }
    } else {
      baseDef = enemyById[defId];
      if (!baseDef) return null;
      hpMult = baseDef.hpMult; armor = baseDef.armor; res = baseDef.res; speed = baseDef.speed; leak = baseDef.leak; shieldMult = baseDef.shieldMult || 0;
      tags = baseDef.tags.slice();
      nameId = defId;
    }
    const wd = this.currentWaveData || this.currentWaveSpec(Math.max(1, this.wave));
    const diff = this.node.difficulty;
    let hp, shield;
    if (isBoss) {
      if (this.isEndless) {
        hp = BASE.enemyBaseHp * diff * hpMult * wd.hpScale;
        shield = BASE.enemyBaseHp * diff * shieldMult * wd.hpScale;
      } else {
        const wf = 1 + 0.08 * (this.waveNode.totalWaves - 10);
        hp = BASE.enemyBaseHp * diff * hpMult * wf;
        shield = BASE.enemyBaseHp * diff * shieldMult * wf;
      }
    } else {
      hp = BASE.enemyBaseHp * diff * hpMult * (this.isEndless ? wd.hpScale : wd.hpScale);
      shield = BASE.enemyBaseHp * diff * (baseDef.shieldMult || 0) * (this.isEndless ? wd.hpScale : wd.hpScale);
    }
    const flying = defId === 'boss_hojo' || tags.includes('flying_naval');
    const startIdx = opts.startIdx != null ? opts.startIdx : (this.mapId === 'map_kamikaze' ? (flying ? 0 : 1) : 0);
    const route = opts.route || this.getRoute(startIdx, flying, this.iceFrozen);
    if (!route) return null;
    const e = {
      uid: 'e' + (this.uid++), defId, nameId, baseDef, isBoss, tags, wave: this.wave,
      maxHp: hp, hp, maxShield: shield, shield,
      armorBase: armor, resBase: res, speedBase: speed, speedMult: opts.speedMult || 1,
      progress: opts.progress != null ? opts.progress : 0,
      route: route.route, routeLen: route.len, startIdx, flyingFlag: flying,
      radius: isBoss ? 0.48 : (tags.includes('giant_beast') ? 0.34 : 0.21),
      leak, gold: opts.goldOverride != null ? opts.goldOverride : (isBoss ? Math.round(120 * (wd.goldScale || 0.42)) : Math.round(baseDef.gold * (wd.goldScale || 0.42))),
      bonusGold: 0, alive: true, x: 0, y: 0, phase: 1,
      st: this.newStatus(), stealthUntil: 0, revealedT: 0, dodge: tags.includes('stealth_ambush') ? 0.30 : (defId === 'enemy_rum_ghazi' ? 0.18 : 0),
      abilityTimer: 0, abilityTimer2: 0, blockTimer: 0, meleeCd: 0, targetSummon: null,
      shieldBroken: false, retreatDone: false, enraged: false, mamlukRetreat: 0, chargeT: 0,
      pctUsed: 0, pctTimer: 0, slowList: [], vulnList: [], armorPctList: [], armorFlatList: [],
      hitFlash: 0, spawnedAt: this.time, pctCapUsed: {},
    };
    if (tags.includes('stealth_ambush')) e.stealthUntil = this.time + 4.0;
    if (defId === 'target_boss_baghdad' || defId === 'boss_baghdad') { e.hasWall = true; e.maxShield = shield; }
    if (defId === 'enemy_abbasid_shield' || defId === 'enemy_wall_catapult') e.hasWall = tags.includes('shield_wall');
    if (defId.startsWith('boss_')) e.hasWall = e.hasWall || defId === 'boss_baghdad' || defId === 'boss_bela' || defId === 'boss_teutonic';
    const p = this.posAt(route, e.progress);
    e.x = p.x; e.y = p.y;
    this.enemies.push(e);
    if (!opts.silent) this.pushEvent({ type: 'spawn', uid: e.uid, defId, isBoss, x: e.x, y: e.y });
    return e;
  }

  newStatus() {
    return {
      burn: [], bleed: [], slow: [], vuln: [], armorPctList: [], armorFlatList: [], stun: 0, root: 0, fear: 0, confuse: 0, taunt: 0, blind: 0, reveal: 0,
      shieldBreakVuln: 0, slowImmune: 0, drWinStart: -99, drCount: 0, drImmuneUntil: -1, dotAcc: 0,
    };
  }

  // ---------- 苏生/环境 ----------
  updateEnvironment(dt) {
    const env = this.map.env;
    // 沙暴（own or endless stack）
    if (env === 'sandstorm' || this.hasEndlessEnv('sandstorm')) {
      if (this.time >= this.sandNextAt) {
        this.sandActiveUntil = this.time + 8;
        this.sandWarnUntil = 0;
        this.sandNextAt += 28;
        this.pushEvent({ type: 'env', env: 'sandstorm', active: true });
      } else if (this.time >= this.sandNextAt - 3 && this.sandWarnUntil < this.sandNextAt) {
        this.sandWarnUntil = this.sandNextAt;
        this.pushEvent({ type: 'env', env: 'sandstorm', warn: true });
      }
    }
    // 冰河
    if (env === 'ice_river') {
      if (this.icePhase === 'melt' && this.time >= this.iceCycleAt - 2 && !this.iceWarn) {
        this.iceWarn = 1;
        this.pushEvent({ type: 'env', env: 'ice_river', warn: 'freeze' });
      }
      if (this.time >= this.iceCycleAt && this.icePhase === 'melt') {
        this.icePhase = 'frozen'; this.iceFrozen = true; this.iceWarn = 0;
        this.iceCycleAt = this.time + 10;
        this.switchIceRoutes(true);
        this.pushEvent({ type: 'env', env: 'ice_river', active: 'frozen' });
      } else if (this.icePhase === 'frozen' && this.time >= this.iceCycleAt - 2 && !this.iceWarn) {
        this.iceWarn = 1;
        this.pushEvent({ type: 'env', env: 'ice_river', warn: 'melt' });
      } else if (this.icePhase === 'frozen' && this.time >= this.iceCycleAt) {
        this.icePhase = 'melt'; this.iceFrozen = false; this.iceWarn = 0;
        this.iceCycleAt = this.time + 14;
        // 融化期：桥上敌人受25%最大生命伤害并减速40%
        for (const e of this.enemies) {
          if (!e.alive) continue;
          const tx = Math.floor(e.x), ty = Math.floor(e.y);
          const g = this.gridChar(tx, ty);
          const nearBridge = g === '=' || (Math.abs(tx - 6) <= 1 && Math.abs(ty - 2) <= 1);
          if (nearBridge) {
            this.hitEnemyRaw(e, e.maxHp * 0.25, 'true', { label: '冰溺' });
            this.addSlow(e, 0.40, 3.0, 'ice_melt');
          }
        }
        this.switchIceRoutes(false);
        this.pushEvent({ type: 'env', env: 'ice_river', active: 'melt' });
      }
    }
    // 台风
    if (env === 'typhoon' || this.hasEndlessEnv('typhoon')) {
      if (this.time >= this.typhoonAt) {
        this.typhoonWarnUntil = this.time + 2.5;
        this.typhoonAt = this.time + 18;
        this.pushEvent({ type: 'env', env: 'typhoon', warn: true });
        this.scheduleTyphoonStrike(this.time + 2.5);
      }
    }
    // 雨林暗桩
    if (env === 'jungle_mud') {
      if (this.time >= this.jungleStakeAt) {
        this.jungleStakeAt = this.time + 10;
        const cands = this.towers.filter(t => !t.dead && (t.slotType === 'B' || this.nearWater(t.x, t.y)));
        const pool = cands.length ? cands : this.towers.filter(t => !t.dead);
        if (pool.length) {
          const t = pool[Math.floor(this.rng() * pool.length)];
          t.frozen = Math.max(t.frozen, 5);
          this.pushEvent({ type: 'env', env: 'jungle_mud', stake: true, x: t.x, y: t.y });
        }
      }
    }
    if (this.typhoonWarnUntil && this.time > this.typhoonWarnUntil) this.typhoonWarnUntil = 0;
    this.pendingEnv = this.pendingEnv || [];
    for (let i = this.pendingEnv.length - 1; i >= 0; i--) {
      if (this.time >= this.pendingEnv[i].at) {
        this.triggerTyphoon(this.pendingEnv[i].src);
        this.pendingEnv.splice(i, 1);
      }
    }
  }
  scheduleTyphoonStrike(at, src) { this.pendingEnv = this.pendingEnv || []; this.pendingEnv.push({ at, src: src || 'env' }); }
  triggerTyphoon(src) {
    const attackTowers = this.towers.filter(t => !t.dead && t.baseId !== 'beacon_tower');
    const shuffled = attackTowers.slice().sort(() => this.rng() - 0.5);
    for (let i = 0; i < Math.min(2, shuffled.length); i++) {
      shuffled[i].frozen = Math.max(shuffled[i].frozen, 4.5);
      this.pushEvent({ type: 'env', env: 'typhoon', freeze: true, x: shuffled[i].x, y: shuffled[i].y });
    }
    this.typhoonScatterUntil = this.time + 6;
    this.pushEvent({ type: 'env', env: 'typhoon', active: true, src });
  }
  hasEndlessEnv(id) { return this.endlessEnvs.includes(id); }
  nearWater(x, y) {
    const g = gridOf(this.mapId);
    for (const [dx, dy] of DIRS) {
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < 16 && ny < 9 && g[ny][nx] === 'W') return true;
    }
    return false;
  }
  gridChar(x, y) {
    if (x < 0 || y < 0 || x >= 16 || y >= 9) return '#';
    return this.map.ascii[y][x];
  }
  switchIceRoutes(frozen) {
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const p = this.posAt({ route: e.route, len: e.routeLen }, e.progress);
      const nr = this.getRoute(e.startIdx, e.flyingFlag, frozen);
      if (!nr) continue;
      let bestI = 0, bestD = 1e9;
      for (let i = 0; i < nr.route.length; i++) {
        const c = { x: nr.route[i][0] + 0.5, y: nr.route[i][1] + 0.5 };
        const dd = d2(c, p);
        if (dd < bestD) { bestD = dd; bestI = i; }
      }
      e.route = nr.route; e.routeLen = nr.len; e.progress = bestI;
    }
    for (const s of this.summons) {
      const nr = this.getRoute(s.startIdx || 0, false, frozen);
      s.route = nr ? nr.route : s.route; s.routeLen = nr ? nr.len : s.routeLen;
    }
  }

  // ---------- 主循环 ----------
  update(dt) {
    if (this.finished || this.paused) return;
    dt = Math.min(dt, 0.1);
    // 固定步长子步进
    this._acc = (this._acc || 0) + dt;
    let steps = 0;
    while (this._acc >= TICK && steps < 12) {
      this.tick(TICK);
      this._acc -= TICK;
      steps++;
      if (this.finished) { this._acc = 0; break; }
    }
  }
  advance(seconds) {
    let left = seconds;
    while (left > 0 && !this.finished) {
      const d = Math.min(TICK, left);
      this.tick(d);
      left -= d;
    }
  }

  tick(dt) {
    if (this.finished) return;
    this.time += dt;
    this.updateEnvironment(dt);
    if (this.phase === 'prep') {
      if (this.prepRemain > 0 && this.prepRemain < 900) {
        this.prepRemain -= dt;
        if (this.prepRemain <= 0) {
          this.prepRemain = 0;
          if (this.wave + 1 <= this.totalWaves()) this.startWave(false);
        }
      }
    } else if (this.phase === 'combat') {
      this.waveTime += dt;
      // 出怪
      while (this.spawnIdx < this.spawnEvents.length && this.waveTime >= this.spawnEvents[this.spawnIdx].t) {
        const ev = this.spawnEvents[this.spawnIdx++];
        this.spawnEnemy(ev.defId, { boss: ev.boss, startIdx: ev.startIdx });
      }
    }
    this.computeSynergies();
    this.updateTowers(dt);
    this.updateHeroes(dt);
    this.updatePendingImpacts(dt);
    this.updateZones(dt);
    this.updateSummons(dt);
    this.updateEnemies(dt);
    this.updateDecoys(dt);
    this.updateHeroZones(dt);
    if (this.phase === 'combat') this.checkWaveEnd();
    if (this.finished) return;
    // 清理已被击杀的敌人
    if (this.enemies.some(e => !e.alive)) {
      this.enemies = this.enemies.filter(e => e.alive);
    }
  }
  totalWaves() { return this.isEndless ? Infinity : this.waveNode.totalWaves; }

  // ---------- 塔更新 ----------
  updateTowers(dt) {
    for (const t of this.towers) {
      if (t.dead) continue;
      if (t.frozen > 0) { t.frozen -= dt; continue; }
      if (t.relocateCd > 0) t.relocateCd -= dt;
      if (t.relocateStun > 0) { t.relocateStun -= dt; continue; }
      if (t.atkSlowT > 0) t.atkSlowT -= dt;
      const spec = this.getTowerSpec(t);
      const stats = this.getTowerStats(t);
      t.specCache = spec;
      const center = { x: t.x + 0.5, y: t.y + 0.5 };
      // 塔的眩晕/暗桩状态等
      if (t.stakeBlocked > 0) { t.stakeBlocked -= dt; continue; }
      // 经济/辅助脉冲
      if (spec.attackType === 'aura_econ') {
        if (spec.goldPer15s || spec.goldPer12s) {
          t.econTimer += dt;
          const per = spec.goldPer12s ? 12 : 15;
          if (t.econTimer >= per) {
            t.econTimer -= per;
            let amt = spec.goldPer12s || spec.goldPer15s;
            if ((spec.goldPer12s || 0) > 0) {
              const econCount = this.towers.filter(o => !o.dead && (o.baseId === 'ordu_pavilion' || (o.baseId === 'ordu_pavilion' && o.branch === 'B') || (o.baseId === 'goldenhorde_court' && o.branch === 'A'))).length;
              if (econCount > 2) amt *= 0.5;
            }
            this.addGold(Math.round(amt));
            this.pushEvent({ type: 'goldPop', x: t.x, y: t.y, amount: Math.round(amt) });
          }
        }
      }
      // 钦察汗庭/督税官
      if (t.baseId === 'goldenhorde_court') {
        if (t.branch === 'A' && t.level >= 4) {
          t.daruTimer += dt;
          const sec = spec.taxTributeSec || 10;
          if (t.daruTimer >= 20) {
            t.daruTimer -= 20;
            if (t.taxCount < 8) {
              t.taxCount++;
              const amt = Math.max(10, Math.round(this.node.tributePerMin * sec / 60));
              this.addGold(amt);
              this.pushEvent({ type: 'goldPop', x: t.x, y: t.y, amount: amt, tax: true });
            }
          }
        } else if (!t.branch || t.level < 4) {
          // 基础钦察汗庭：每4.5秒轻雷击（炼金）
          t.courtTimer += dt;
          if (t.courtTimer >= stats.interval) {
            t.courtTimer = 0;
            const tgt = this.findTarget(t, Object.assign({}, stats, { dmg: spec.dmg || 0, attackType: 'direct_single', damageType: 'alchemy', dmgMult: stats.dmgMult }));
            if (tgt) {
              const srcObj = this.makeHit(t, Object.assign({}, stats, { dmg: spec.dmg || 0, damageType: 'alchemy' }), tgt);
              this.dealHit(tgt, srcObj);
              this.pushEvent({ type: 'shot', attackType: 'chain_arc', from: { x: t.x + 0.5, y: t.y + 0.5 }, to: { x: tgt.x, y: tgt.y }, dmgType: 'alchemy', towerUid: t.uid });
            }
          }
        }
      }
      if (spec.attackType === 'beacon') continue;
      if (spec.attackType === 'rum_camp') {
        this.updateSummonTower(t, spec, stats, dt, center);
        this.updateRumCamp(t, spec, stats, dt, center);
        continue;
      }
      if (spec.attackType === 'summon_block') {
        this.updateSummonTower(t, spec, stats, dt, center);
        continue;
      }
      if (spec.attackType === 'aura_econ') {
        if (spec.dmg && (t.baseId === 'goldenhorde_court')) continue; // handled above
        continue;
      }
      // 普通攻击塔
      t.cooldown -= dt * (t.atkSlowT > 0 ? 0.8 : 1);
      if (t.cooldown > 0) continue;
      const tgt = this.findTarget(t, stats);
      if (!tgt) { t.cooldown = 0.05; continue; }
      this.fireTower(t, stats, tgt);
      let interval = stats.interval;
      t.cooldown = interval * (t.atkSlowT > 0 ? 1.25 : 1);
    }
  }

  updateRumCamp(t, spec, stats, dt, center) {
    const lv = spec;
    t.volleyCd -= dt;
    if (t.volleyCd <= 0) {
      const targets = this.enemies.filter(e => e.alive && this.canTarget(e) && dist(center, e) <= stats.range + e.radius).slice(0, lv.volleyCount || 2);
      if (targets.length) {
        t.volleyCd = lv.volleyInterval || 4;
        const isWest = this.mapId === 'map_west_asia';
        const mult = isWest ? 1.2 : 1;
        for (const e of targets) {
          const src = { dmg: lv.volleyDmg * mult, damageType: 'physical', dmgMult: stats.dmgMult, critChance: 0.05, critMult: 1.6, flatPen: 0, pctPen: 0, shieldMult: 1, tags: ['ranged'], sourceKind: 'summon', burnDps: lv.burnDps || 0 };
          this.dealHit(e, src);
          this.pushEvent({ type: 'shot', attackType: 'direct_single', from: { x: t.x + 0.5, y: t.y + 0.5 }, to: { x: e.x, y: e.y }, dmgType: 'physical', delay: 0 });
        }
      } else t.volleyCd = 0.1;
    }
  }

  updateSummonTower(t, spec, stats, dt, center) {
    const isRum = t.baseId === 'rum_vassal_camp';
    const summonCount = spec.summonCount || 1;
    const cfg = Object.assign({}, spec);
    // 雨林/英雄召唤光环
    let hpBonus = 1 + (this.buffs.summonHp || 0) + 0.08 * (this.tech.tech_g1 || 0);
    let respawnMult = 1;
    for (const h of this.heroes) {
      if (!h.towerUid) continue;
      if (h.heroId === 'hero_batu') { hpBonus += 0.40 * h.auraScale; respawnMult *= (1 - 0.28); }
      if (h.heroId === 'hero_muqali') respawnMult *= (1 - 0.18);
    }
    if (this.hasSynergy('syn_kipchak_curtain')) hpBonus += 0.0;
    const aliveOnes = this.summons.filter(s => s.alive && s.towerUid === t.uid);
    if (aliveOnes.length < summonCount) {
      t.summonRespawnCd -= dt;
      if (t.summonRespawnCd <= 0) {
        // 找塔射程内最靠前的路径点
        const pos = this.bestSummonPoint(t, spec.range || 2.8);
        if (pos) {
          const s = this.createSummon(t, spec, stats, pos, hpBonus);
          this.summons.push(s);
          t.summonRespawnCd = (spec.respawnSec || 10) * respawnMult / Math.max(1,summonCount);
          this.pushEvent({ type: 'summon', x: s.x, y: s.y, towerUid: t.uid });
        }
      }
    }
    // 驯象师混乱咆哮
    if (spec.id === 'chagatai_mahout' || (t.baseId === 'chagatai_antibeast' && t.branch === 'B')) {
      t.roarCd -= dt;
      if (t.roarCd <= 0) {
        t.roarCd = 9;
        const tgt = this.findTarget(t, stats);
        if (tgt) {
          const dur = t.level >= 6 ? 3.0 : (t.level >= 5 ? 2.6 : 2.2);
          for (const e of this.enemies) {
            if (e.alive && !e.isBoss && !e.tags.includes('giant_beast') && dist(center, e) <= 1.8 + 0.5) {
              this.addConfuse(e, dur, 'roar');
            }
          }
          this.pushEvent({ type: 'roar', x: center.x, y: center.y, radius: 1.8 });
        }
      }
    }
    // 攻城槌破城一击（每6s）
    if (t.level >= 4 && t.branch === 'B' && t.baseId === 'ilkhan_abbasid') {
      t.ramCd = (t.ramCd || 0) + dt;
      if (t.ramCd >= 6) {
        t.ramCd = 0;
        const shielded = this.enemies.find(e => e.alive && e.shield > 0 && dist(center, e) <= stats.range + 0.5);
        if (shielded) {
          const dmg = Math.max(1, Math.floor(shielded.shield * 0.35));
          this.applyToShield(shielded, dmg, { sourceKind: 'tower', sourceTowerUid: t.uid, label: '破城一击' });
          this.addStun(shielded, 0.8, 'ram');
          this.pushEvent({ type: 'ramHit', x: shielded.x, y: shielded.y, uid: shielded.uid });
        }
      }
    }
  }

  createSummon(t, spec, stats, pos, hpBonus) {
    const isRam = t.branch === 'B' && t.baseId === 'ilkhan_abbasid';
    const isMahout = t.branch === 'B' && t.baseId === 'chagatai_antibeast';
    const isRum = t.baseId === 'rum_vassal_camp';
    let summHp = (spec.summonHp || 150) * hpBonus;
    let armor = spec.summonArmor != null ? spec.summonArmor : (isRam ? 60 : 20);
    let dmg = spec.dmg || 10;
    let interval = spec.interval || 1.0;
    let blockCount = spec.blockCount || 2;
    let reflect = spec.reflect || 0;
    let ranged = false;
    if (isRum) { dmg = spec.meleeDmg || 10; interval = spec.meleeInterval || 1.1; armor = spec.summonArmor || 35; blockCount = 2; }
    if (t.baseId === 'goldenhorde_barracks' && t.branch !== 'A' && t.branch !== 'B') { blockCount = 2; }
    if (this.hasSynergy('syn_kipchak_curtain')) { armor += 15; reflect += 0.12; }
    const isWest = isRum && this.mapId === 'map_west_asia';
    if (isWest) dmg *= 1.2;
    const summon = {
      uid: 's' + (this.uid++), towerUid: t.uid, defId: isRum ? 'rum_summon' : (isMahout ? 'mahout_elephant' : (isRam ? 'ram' : 'horde_rider')),
      hp: summHp, maxHp: summHp, armor, dmg, interval, blockCount, reflect,
      route: pos.route, routeLen: pos.len, startIdx: pos.startIdx, progress: pos.progress, x: pos.x, y: pos.y,
      alive: true, attackCd: 0, attackCount: 0, shield: 0, shieldT: 0, lifetime: 0, isRum, ranged, dmgMult: stats.dmgMult,
      atkSpeedBuff: 0, level: t.level, chill: 0,
    };
    return summon;
  }

  bestSummonPoint(t, range) {
    const center = { x: t.x + 0.5, y: t.y + 0.5 };
    let best = null;
    for (let si = 0; si < (this.mapId === 'map_kamikaze' ? 1 : this.map.starts.length); si++) {
      const r = this.getRoute(si, false, this.iceFrozen);
      if (!r) continue;
      for (let i = 0; i < r.route.length; i++) {
        const p = { x: r.route[i][0] + 0.5, y: r.route[i][1] + 0.5 };
        if (dist(center, p) <= range + 0.1) {
          // 靠近出怪口最前段，略向终点推进0.4
          const prog = Math.min(r.len - 0.2, i + 0.4);
          if (!best || prog < best.progress) best = { route: r.route, len: r.len, startIdx: si, progress: prog, x: this.posAt(r, prog).x, y: this.posAt(r, prog).y };
        }
      }
    }
    if (!best) {
      // 没有任何路线在射程内：放到最接近的路径点
      const si = this.mapId === 'map_kamikaze' ? 1 : 0;
      const r = this.getRoute(si, false, this.iceFrozen);
      if (!r) return null;
      let bi = 0, bd = 1e9;
      for (let i = 0; i < r.route.length; i++) {
        const p = { x: r.route[i][0] + 0.5, y: r.route[i][1] + 0.5 };
        const dd = d2(center, p);
        if (dd < bd) { bd = dd; bi = i; }
      }
      const prog = Math.min(r.len - 0.2, bi + 0.4);
      const p = this.posAt(r, prog);
      best = { route: r.route, len: r.len, startIdx: si, progress: prog, x: p.x, y: p.y };
    }
    return best;
  }

  // ---------- 目标选择 ----------
  canTarget(e) {
    if (!e.alive) return false;
    const stealth = this.time < e.stealthUntil && !(e.revealedT > this.time) && e.st.reveal <= 0;
    if (stealth) return false;
    return true;
  }
  isStealthed(e) {
    return (this.time < e.stealthUntil && !(e.revealedT > this.time) && e.st.reveal <= 0);
  }

  findTarget(t, stats) {
    const center = { x: t.x + 0.5, y: t.y + 0.5 };
    const effRange = stats.range;
    let cands = [];
    for (const e of this.enemies) {
      if (!e.alive || !this.canTarget(e)) continue;
      // 近战/地面类不能打飞行（召唤塔不攻击；地面区域不能打水流？docs 神射对空，允许 ranged/chain/parabolic/direct/percent）
      if (e.flyingFlag && (stats.attackType === 'summon_block' || stats.attackType === 'ground_dot')) continue;
      if (dist(center, e) <= effRange + e.radius + 0.05) cands.push(e);
    }
    if (!cands.length) return null;
    const sel = t.targetSelector || 'First';
    let arr = cands;
    if (sel === 'First') arr.sort((a, b) => (a.routeLen - a.progress) - (b.routeLen - b.progress) || (a.uid < b.uid ? -1 : 1));
    else if (sel === 'Last') arr.sort((a, b) => (b.routeLen - b.progress) - (a.routeLen - a.progress) || (a.uid < b.uid ? -1 : 1));
    else if (sel === 'Strongest') arr.sort((a, b) => b.hp - a.hp || (a.uid < b.uid ? -1 : 1));
    else if (sel === 'Fastest') arr.sort((a, b) => this.effectiveSpeed(b) - this.effectiveSpeed(a) || (a.uid < b.uid ? -1 : 1));
    else if (sel === 'Shielded') {
      const sh = cands.filter(e => e.shield > 0);
      arr = (sh.length ? sh : cands).sort((a, b) => (a.routeLen - a.progress) - (b.routeLen - b.progress) || (a.uid < b.uid ? -1 : 1));
    } else if (sel === 'Cluster') {
      const rad = stats.aoeRadius || 1.2;
      let best = null, bestN = -1;
      for (const e of cands) {
        let n = 1;
        for (const o of this.enemies) {
          if (o === e || !o.alive || !this.canTarget(o)) continue;
          if (dist(e, o) <= rad + o.radius * 0.5) n++;
        }
        if (n > bestN || (n === bestN && best && e.routeLen - e.progress < best.routeLen - best.progress)) { bestN = n; best = e; }
      }
      return best;
    }
    return arr[0];
  }

  // ---------- 开火 ----------
  fireTower(t, stats, target) {
    t.atkCount = (t.atkCount || 0) + 1;
    const from = { x: t.x + 0.5, y: t.y + 0.5 };
    const at = stats.attackType;
    const heroOn = this.heroOnTower(t);
    const genghis = heroOn && heroOn.heroId === 'hero_genghis';
    const genCrit = genghis && (t.atkCount % 4 === 0);
    const hitBase = this.makeHit(t, stats, target);
    if (at === 'direct_single' || at === 'displacement_shot' || at === 'percent_execute') {
      // 追猎/暴击
      if (stats.hunterMax) {
        const sp = this.effectiveSpeed(target);
        const bonus = Math.min(stats.hunterMax, Math.max(0, (sp - 1.2) / 0.1 * 0.08));
        hitBase.critMultBonus = bonus;
      }
      if (genCrit) hitBase.forceCrit = true;
      const res = this.dealHit(target, hitBase);
      // 位移击退
      if (at === 'displacement_shot' && stats.knockbackEvery && t.atkCount % stats.knockbackEvery === 0) {
        this.knockback(target, stats.knockbackDist * (1 + (stats.knockbackEvery ? 0 : 0)), 0.0);
      }
      // 镖骑
      if (stats.specId === 'chagatai_javelin' || (t.baseId === 'chagatai_rider' && t.level >= 4 && t.branch === 'B')) {
        this.addSlow(target, stats.slow || 0.22, 3.0, 'javelin' + t.uid);
        this.addBleed(target, (stats.bleedDps || 18) * stats.dmgMult, 3.0, 3);
        this.addArmorFlat(target, Math.round(15 + 7.5 * Math.max(0, t.level - 4)), 3.0, 'javelin');
      }
      // 火牛火箭阵：巨型减速/标签
      if (stats.specId === 'chagatai_fireox' && target.tags.includes('giant_beast')) this.addSlow(target, 0.15, 2.0, 'fireox');
      // 弩手/火器附加状态由 onHit 字段处理
      this.applyOnHitStatus(target, hitBase, res);
      // 哲别每5击额外箭 / 忽必烈弹片 / 草原风暴双箭
      if (stats.everyNExtra && t.atkCount % stats.everyNExtra === 0) {
        const extra = this.makeHit(t, stats, target);
        extra.dmgMult *= 1.4; extra.canCrit = false;
        this.dealHit(target, extra);
      }
      if (stats.kublaiMissile) {
        const extra = this.makeHit(t, stats, target);
        extra.dmgMult *= stats.kublaiMissile; extra.canCrit = false;
        this.dealHit(target, extra);
      }
      if (this.hasSynergy('syn_steppe_storm') && stats.tags.includes('cavalry_archer') && this.rng() < 0.22) {
        const extra = this.makeHit(t, stats, target);
        extra.dmgMult *= 0.75; extra.canCrit = true;
        this.dealHit(target, extra);
      }
      if (stats.executeThreshold && !target.isBoss && target.hp > 0 && target.hp / target.maxHp <= stats.executeThreshold) {
        this.killEnemy(target, { sourceKind: 'tower', sourceTowerUid: t.uid, label: '斩杀' });
      }
      this.pushEvent({ type: 'shot', attackType: at, from, to: { x: target.x, y: target.y }, dmgType: stats.damageType, towerUid: t.uid, targetUid: target.uid, crit: res && res.crit });
      return;
    }
    if (at === 'pierce_line') {
      const dx = target.x - from.x, dy = target.y - from.y;
      const len = Math.max(0.001, Math.sqrt(dx * dx + dy * dy));
      const ux = dx / len, uy = dy / len;
      const hits = [];
      for (const e of this.enemies) {
        if (!e.alive || !this.canTarget(e) || e === target) continue;
        const ex = e.x - from.x, ey = e.y - from.y;
        const proj = ex * ux + ey * uy;
        if (proj < 0 || proj > stats.range) continue;
        const perp = Math.abs(ex * uy - ey * ux);
        if (perp <= 0.15 + e.radius) hits.push({ e, proj });
      }
      hits.push({ e: target, proj: len });
      hits.sort((a, b) => a.proj - b.proj);
      const maxN = stats.pierceMax || 1;
      const chosen = hits.slice(0, maxN);
      let critRes = null;
      for (let i = 0; i < chosen.length; i++) {
        const hb = this.makeHit(t, stats, chosen[i].e);
        hb.dmgMult *= Math.pow(0.85, i);
        if (i === 0) { if (genCrit) hb.forceCrit = true; critRes = this.dealHit(chosen[i].e, hb); }
        else { hb.forceCritResult = critRes ? critRes.crit : false; critRes = this.dealHit(chosen[i].e, hb); }
      }
      this.pushEvent({ type: 'shot', attackType: at, from, to: { x: from.x + ux * stats.range, y: from.y + uy * stats.range }, dmgType: stats.damageType, towerUid: t.uid });
      return;
    }
    if (at === 'parabolic_aoe') {
      const d = dist(from, target);
      let T = 0.85 + 0.15 * clamp(d / Math.max(0.1, stats.range), 0, 1);
      if (stats.specId === 'trebuchet_thunderbomb' || (t.baseId === 'siege_trebuchet' && t.branch === 'B')) T += 0.45;
      let tx = target.x, ty = target.y;
      if (this.time < this.typhoonScatterUntil) {
        const ang = this.rng() * Math.PI * 2;
        const off = 0.25 * (stats.aoeRadius || 1.5);
        tx += Math.cos(ang) * off; ty += Math.sin(ang) * off;
      }
      // 投石车对墙/护盾加成
      const impact = {
        time: this.time + T, x: tx, y: ty, radius: stats.aoeRadius || 1.2, towerUid: t.uid,
        hit: this.makeHit(t, stats, target), forceCrit: genCrit,
        onHit: {
          stunSec: stats.stunSec || 0, burnDps: stats.dotDps || 0, burnDur: stats.dotDur || 0,
          armorBreakPct: stats.armorBreakPct || 0, slow: 0,
        },
        kind: 'parabolic',
      };
      if (this.time < this.typhoonScatterUntil || true) {
        // 旋转/土地震等由目标落点决定
      }
      this.pendingImpacts.push(impact);
      this.pushEvent({ type: 'shot', attackType: at, from, to: { x: tx, y: ty }, dmgType: stats.damageType, towerUid: t.uid, delay: T, aoeRadius: stats.aoeRadius || 1.2 });
      return;
    }
    if (at === 'chain_arc') {
      const chainMax = stats.chainTargets || 2;
      let cur = target;
      const hitSet = new Set();
      for (let j = 0; j < chainMax && cur; j++) {
        hitSet.add(cur.uid);
        const hb = this.makeHit(t, stats, cur);
        hb.dmgMult *= Math.pow(0.88, j);
        if (j === 0) { if (genCrit) hb.forceCrit = true; hb.forceCritResult = null; }
        const r = this.dealHit(cur, hb);
        if (stats.fearSec) this.addFear(cur, stats.fearSec, 'shaman');
        this.critInherit = r;
        // next nearest within 1.8
        let next = null, bd = 1.8 * 1.8;
        for (const e of this.enemies) {
          if (!e.alive || hitSet.has(e.uid) || !this.canTarget(e)) continue;
          if (e.flyingFlag && stats.attackType === 'summon_block') continue;
          const dd = d2(cur, e);
          if (dd <= bd) { bd = dd; next = e; }
        }
        cur = next;
      }
      this.pushEvent({ type: 'shot', attackType: at, from, to: { x: target.x, y: target.y }, dmgType: stats.damageType, towerUid: t.uid, chain: chainMax });
      return;
    }
    if (at === 'ground_dot') {
      let tx = target.x, ty = target.y;
      if (this.time < this.typhoonScatterUntil) {
        const ang = this.rng() * Math.PI * 2;
        tx += Math.cos(ang) * 0.25 * (stats.aoeRadius || 1.5); ty += Math.sin(ang) * 0.25 * (stats.aoeRadius || 1.5);
      }
      this.createZone(t, stats, tx, ty, target);
      this.pushEvent({ type: 'shot', attackType: at, from, to: { x: tx, y: ty }, dmgType: stats.damageType, towerUid: t.uid, aoeRadius: stats.aoeRadius || 1.2 });
      return;
    }
  }

  makeHit(t, stats, target) {
    let critMult = stats.critMult;
    if (this.hasSynergy('syn_steppe_storm') && stats.tags.includes('cavalry_archer') && target && this.effectiveSpeed(target) > 1.15) critMult += 0.25;
    return {
      dmg: stats.dmg, damageType: stats.damageType, dmgMult: stats.dmgMult,
      critChance: stats.crit, critMult,
      flatPen: stats.flatPen, pctPen: stats.pctPen, shieldMult: stats.shieldMult,
      percentHp: stats.percentHp, bossPctCap: stats.bossPctCap, giantBonus: stats.giantBonus,
      antiAirBonus: stats.antiAirBonus, alchemyPierce: stats.alchemyPierce,
      tags: stats.tags, sourceKind: 'tower', sourceTowerUid: t.uid, label: stats.specId || t.baseId,
      forceCrit: false, forceCritResult: null, critMultBonus: 0, canCrit: true,
      onHit: {
        burnDps: stats.dotDps || stats.burnDps || 0, burnDur: stats.dotDur || 4,
        armorBreakPct: stats.armorBreakPct || 0, stunSec: stats.stunSec || 0,
        slow: 0, blind: stats.blind || false, alchemyVuln: stats.alchemyVuln || 0,
      },
      maxBurnStacks: stats.maxBurnStacks || 2, isFire: stats.damageType === 'true' || stats.specId === 'ilkhan_naphtha',
      genTowerUid: t.uid,
    };
  }

  // ---------- 通用伤害结算（7步公式） ----------
  dealHit(e, src) {
    if (!e.alive) return { dmg: 0, crit: false };
    const res = this.computeHit(e, src);
    this.applyHitResult(e, res, src);
    return res;
  }

  computeHit(e, src) {
    const b = this.buffs;
    const st = e.st;
    // Step1
    let d0 = (src.dmg || 0) * (src.dmgMult || 1);
    // Step2 crit
    let crit = false;
    let critMult = src.critMult || 1.6;
    if (src.critMultBonus) critMult += src.critMultBonus;
    if (src.canCrit !== false) {
      let critAddBonus = (this.hasSynergy('syn_desert_beacon') && (e.st.reveal > 0 || e.revealedT > this.time || e.inBeacon)) ? 0.10 : 0;
      let chance = clamp((src.critChance || 0) + critAddBonus, 0, 0.90);
      if (src.forceCrit) crit = true;
      else if (src.forceCritResult != null) crit = src.forceCritResult;
      else if (chance > 0) crit = this.rng() < chance;
      if (e.dodge && !(st.blind > 0)) {
        if (this.rng() < (e.dodge * (e.isBoss && e.phase >= 2 && e.defId === 'boss_jalal' ? 1 : 1))) return { dmg: 0, crit: false, miss: true };
      }
    }
    let d1 = crit ? d0 * critMult : d0;
    // Step3 mitigation
    const dt = src.damageType || 'physical';
    const armorPct = this.sumList(e.st.armorPctList) + (src.pctPen || 0);
    const armorFlat = this.sumList(e.st.armorFlatList) + (src.flatPen || 0);
    const effArmor = Math.max(0, e.armorBase * (1 - clamp(armorPct, 0, 1)) - armorFlat);
    const effRes = Math.max(0, e.resBase * (1 - clamp(src.alchemyPierce || 0, 0, 1)));
    let effResV = effRes;
    if (e.defId === 'enemy_teutonic_warden') effResV += 20 * 0;
    const armorAura = this.enemyArmorAura(e);
    const effArmorV = effArmor + armorAura;
    const mitPhys = 100 / (100 + effArmorV);
    const mitAlch = 100 / (100 + effResV);
    let mit = 1;
    if (dt === 'true') mit = 1;
    else if (dt === 'physical') mit = mitPhys;
    else if (dt === 'alchemy') mit = mitAlch;
    else if (dt === 'hybrid') mit = 0.5 * mitPhys + 0.5 * mitAlch;
    else mit = 1;
    // Step4 percent
    let extraTrue = 0;
    if (src.percentHp) {
      extraTrue = e.maxHp * src.percentHp * (e.tags.includes('giant_beast') ? (1 + (src.giantBonus || 0)) : 1);
      if (e.isBoss) {
        let cap = (src.bossPctCap || 0) * (1 + (this.buffs.pctCap || 0) + 0.08 * (this.tech.tech_c2 || 0));
        if (cap > 0) extraTrue = Math.min(extraTrue, cap);
        // 每秒 6% MaxHP 上限
        if (e.pctTimer <= 0) { e.pctTimer = 1; e.pctUsed = 0; }
        const allowed = Math.max(0, e.maxHp * BASE.bossPercentDpsCapRatio - e.pctUsed);
        extraTrue = Math.min(extraTrue, allowed);
      }
    }
    // Step6 final multipliers
    const vuln = clamp(this.sumList(e.st.vuln) + (st.shieldBreakVuln > 0 ? 0.20 : 0) + (st.poisonVuln || 0) * ((src.damageType === 'alchemy' || src.damageType === 'hybrid' || src.isFire) ? 1 : 0) + (e.mamlukVuln || 0), 0, 1);
    let tagBonus = 0;
    const isPhys = dt === 'physical';
    if (src.antiAirBonus && (e.tags.includes('flying_naval'))) tagBonus += src.antiAirBonus;
    if (this.buffs.navalDmg && e.tags.includes('flying_naval')) tagBonus += this.buffs.navalDmg;
    if (this.buffs.giantDmg && e.tags.includes('giant_beast')) tagBonus += this.buffs.giantDmg;
    if (this.hasSynergy('syn_desert_beacon') && e.inBeacon && src.tags && (src.tags.includes('ranged') || src.tags.includes('siege')) && isPhys) tagBonus += 0.12;
    if (this.buffs.beaconVisionDmg && e.inBeacon && isPhys) tagBonus += 0; // N5 territory handled via tower? add
    if (this.buffs.beaconVisionDmg && e.inBeacon) tagBonus += this.buffs.beaconVisionDmg;
    if (src.label && (src.label === 'trebuchet_counterweight' || src.label === 'ilkhan_battering_ram') && (e.hasWall || e.shield > 0)) tagBonus += 0.0;
    const finalMult = (1 + vuln) * (1 + tagBonus) * (1 + (this.buffs.allStats ? 0 : 0));
    // Step5 shield/body
    let shieldDmg = 0, bodyDmg = 0, brokeShield = false;
    const shieldMultEff = (src.shieldMult || 1) * (e.shield > 0 && this.hasSynergy('syn_imperial_ordnance') ? 1.0 : 1);
    if (e.shield > 0) {
      let mult = shieldMultEff;
      if (e.hasWall && !(src.tags && (src.tags.includes('shield_breaker') || src.tags.includes('siege')))) mult *= 0.7;
      let raw = (d1 * mit * mult + extraTrue);
      // Boss baghdad body resistance while shield up handled by overflow; wall cover
      if (e.defId === 'enemy_wall_catapult' && this.wallIntact) raw *= 0.85;
      let finalDmg = Math.max(1, Math.floor(raw * finalMult));
      if (finalDmg >= e.shield) {
        const overflow = finalDmg - e.shield;
        shieldDmg = e.shield;
        e.shield = 0;
        brokeShield = true;
        bodyDmg = Math.max(0, Math.floor(overflow * 0.5));
      } else {
        shieldDmg = finalDmg;
        e.shield -= finalDmg;
      }
    } else {
      let raw = d1 * mit + extraTrue;
      if (e.defId === 'boss_baghdad' && e.hasWall && this.wallIntact) raw *= 0.85;
      bodyDmg = Math.max(1, Math.floor(raw * finalMult));
    }
    return {
      dmg: bodyDmg + shieldDmg, bodyDmg, shieldDmg, crit, brokeShield, extraTrue,
      finalMult, mit, d0, d1, miss: false,
    };
  }

  applyHitResult(e, res, src) {
    if (res.miss) { this.pushEvent({ type: 'miss', uid: e.uid, x: e.x, y: e.y }); return; }
    if (res.shieldDmg > 0) this.stats.damage += res.shieldDmg;
    if (e.shield <= 0 && res.brokeShield) {
      e.st.shieldBreakVuln = 2.5;
      if (!e.shieldBroken) { e.shieldBroken = true; this.onShieldBroken(e, src); }
    }
    // percent cap tracking
    if (e.isBoss && res.extraTrue > 0) { if (e.pctTimer <= 0) { e.pctTimer = 1; e.pctUsed = 0; } e.pctUsed += res.extraTrue; }
    if (src.sourceKind === 'tower' && src.sourceTowerUid) {
      this.stats.towerDamage += res.dmg;
      this.stats.damageByTower[src.sourceTowerUid] = (this.stats.damageByTower[src.sourceTowerUid] || 0) + res.dmg;
    } else if (src.sourceKind === 'hero') this.stats.heroDamage += res.dmg;
    if (res.dmg > 0 && src.sourceKind !== 'dot') {
      this.stats.damage += res.bodyDmg;
      this.pushEvent({ type: 'hit', uid: e.uid, x: e.x, y: e.y, dmg: res.dmg, crit: res.crit, body: res.bodyDmg, shield: res.shieldDmg, broken: !!res.brokeShield, dmgType: src.damageType || 'physical', label: src.label || null });
    }
    if (res.bodyDmg > 0) {
      e.hp -= res.bodyDmg;
      e.hitFlash = 0.08;
      if (e.hp <= 0) this.killEnemy(e, src);
    }
    if (e.alive && e.defId === 'boss_baibars' && !e.retreatDone && e.hp <= e.maxHp * 0.65) this.startBaibarsRetreat(e);
  }

  onShieldBroken(e, src) {
    if (e.defId === 'boss_baghdad' && e.phase < 2) this.onBaghdadBroken(e);
    if (e.defId === 'enemy_wall_catapult') { /* wall cover gone for this */ }
    if (this.hasSynergy('syn_siege_symphony')) {
      const dmg = Math.floor(e.maxShield * 0.30);
      this.pushEvent({ type: 'explosion', x: e.x, y: e.y, radius: 1.4, kind: 'synergy' });
      for (const o of this.enemies) {
        if (!o.alive || o === e) continue;
        if (d2(o, e) <= (1.4 + o.radius) ** 2) this.hitEnemyRaw(o, dmg, 'true', { label: '余烬殉爆' });
      }
    }
    if (e.shield <= 0 && e.defId === 'enemy_abbasid_shield') e.hasWall = false;
  }

  enemyArmorAura(e) {
    let add = 0;
    for (const o of this.enemies) {
      if (!o.alive || o === e) continue;
      if (o.defId === 'enemy_teutonic_warden' && d2(o, e) <= 3 * 3) add += 20;
    }
    return add;
  }

  // on-hit statuses from tower spec
  applyOnHitStatus(e, src, res) {
    if (!e.alive && e.hp <= 0) { /* still allow on dead? skip */ }
    const oh = src.onHit || {};
    if (oh.armorBreakPct) this.addArmorPct(e, oh.armorBreakPct, 4.0, src.label);
    if (oh.stunSec) this.addStun(e, oh.stunSec, src.label);
    if (oh.burnDps) this.addBurn(e, oh.burnDps * (src.dmgMult || 1), oh.burnDur || 4, src.maxBurnStacks || 2, src.isFire ? 'true' : (src.damageType === 'hybrid' ? 'alchemy' : 'alchemy'));
    if (oh.slow) this.addSlow(e, oh.slow, 3, src.label);
    if (oh.blind) this.addBlind(e, 3.0);
    if (oh.alchemyVuln) { e.poisonVulnT = Math.max(e.poisonVulnT || 0, 3.0); e.st.poisonVuln = Math.max(e.st.poisonVuln || 0, oh.alchemyVuln); }
  }

  // ---------- 伤害通用辅助 ----------
  hitEnemyRaw(e, amount, dmgType, opts = {}) {
    if (!e.alive) return;
    let mit = 1;
    if (dmgType === 'physical') mit = 100 / (100 + Math.max(0, e.armorBase - this.sumList(e.st.armorFlatList)));
    else if (dmgType === 'alchemy') mit = 100 / (100 + Math.max(0, e.resBase));
    let vuln = clamp(this.sumList(e.st.vuln) + (e.st.shieldBreakVuln > 0 ? 0.2 : 0), 0, 1);
    let val = Math.max(1, Math.floor(amount * mit * (1 + vuln)));
    if (opts.dmgMult) val = Math.max(1, Math.floor(val * opts.dmgMult));
    // shield first
    if (e.shield > 0) {
      if (val >= e.shield) {
        val -= e.shield; e.shield = 0;
        if (!e.shieldBroken) { e.shieldBroken = true; this.onShieldBroken(e, { sourceKind: opts.sourceKind || 'dot' }); }
        val = Math.floor(val * 0.5);
      } else { e.shield -= val; return; }
    }
    e.hp -= val; e.hitFlash = 0.06;
    this.stats.damage += val;
    if (opts.sourceKind === 'tower' && opts.towerUid) {
      this.stats.towerDamage += val;
      this.stats.damageByTower[opts.towerUid] = (this.stats.damageByTower[opts.towerUid] || 0) + val;
    } else if (opts.sourceKind === 'hero') this.stats.heroDamage += val;
    if (opts.show !== false) this.pushEvent({ type: 'hit', uid: e.uid, x: e.x, y: e.y, dmg: val, crit: false, tiny: true, dmgType, label: opts.label || null });
    if (e.hp <= 0) this.killEnemy(e, { sourceKind: opts.sourceKind || 'dot', label: opts.label });
  }

  applyToShield(e, amount, opts = {}) {
    if (!e.alive) return;
    if (e.shield > 0) {
      const s = Math.min(e.shield, amount);
      e.shield -= s;
      if (e.shield <= 0 && !e.shieldBroken) { this.onShieldBroken(e, { sourceKind: opts.sourceKind || 'tower', sourceTowerUid: opts.sourceTowerUid }); e.shieldBroken = true; }
      this.pushEvent({ type: 'hit', uid: e.uid, x: e.x, y: e.y, dmg: Math.floor(amount), crit: false, tiny: true, label: opts.label });
    } else this.hitEnemyRaw(e, amount, 'true', { label: opts.label });
  }

  // 状态施加
  addBurn(e, dps, dur, maxStacks, dmgType) {
    if (!e.alive || e.st.slowImmune > 0 && false) return;
    dur *= 1 + (this.buffs.burnDur || 0);
    const list = e.st.burn;
    if (list.length >= (maxStacks || 2)) list.shift();
    list.push({ dps: dps, remain: dur, nextTick: 0, type: dmgType || 'alchemy' });
  }
  addBleed(e, dps, dur, maxStacks) {
    if (!e.alive) return;
    const list = e.st.bleed;
    if (list.length >= (maxStacks || 3)) list.shift();
    list.push({ dps, remain: dur });
  }
  addSlow(e, ratio, dur, id) {
    if (!e.alive) return;
    if (e.isBoss) ratio = Math.min(ratio, 0.4);
    const list = e.st.slow || (e.st.slow = []);
    const ex = list.find(s => s.id === id);
    if (ex) { ex.ratio = Math.max(ex.ratio, ratio); ex.remain = Math.max(ex.remain, dur); }
    else list.push({ ratio, remain: dur, id });
    if (list.length > 6) list.shift();
  }
  addVuln(e, ratio, dur, id) {
    if (!e.alive) return;
    const list = e.st.vuln || (e.st.vuln = []);
    list.push({ ratio, remain: dur, id });
  }
  addArmorPct(e, value, dur, id) {
    const list = e.st.armorPctList || (e.st.armorPctList = []);
    list.push({ value, remain: dur, id });
  }
  addArmorFlat(e, value, dur, id) {
    const list = e.st.armorFlatList || (e.st.armorFlatList = []);
    const ex = list.find(x => x.id === id);
    if (ex) { ex.value = Math.max(ex.value, value); ex.remain = Math.max(ex.remain, dur); }
    else list.push({ value, remain: dur, id });
  }
  addStun(e, dur, id) {
    if (!e.alive) return;
    if (e.isBoss) dur = this.bossDR(e, dur);
    else dur *= 1 + 0.08 * (this.tech.tech_g3 || 0);
    if (dur <= 0) return;
    e.st.stun = Math.max(e.st.stun, dur);
    this.interruptEnemy(e);
  }
  addRoot(e, dur, id) {
    if (!e.alive) return;
    if (e.isBoss) dur = this.bossDR(e, dur);
    if (dur <= 0) return;
    e.st.root = Math.max(e.st.root || 0, dur);
  }
  addFear(e, dur, id) {
    if (!e.alive) return;
    if (e.tags.includes('giant_beast') || e.isBoss) {
      if (e.isBoss) { e.atkDownT = Math.max(e.atkDownT || 0, 3); return; }
      return;
    }
    dur *= 1 + 0.08 * (this.tech.tech_g3 || 0) + (this.buffs.fearIceDur || 0);
    e.st.fear = Math.max(e.st.fear || 0, dur);
    this.interruptEnemy(e);
  }
  addConfuse(e, dur, id) {
    if (!e.alive || e.isBoss) return;
    e.st.confuse = Math.max(e.st.confuse || 0, dur);
  }
  addBlind(e, dur) { if (e.alive) e.st.blind = Math.max(e.st.blind || 0, dur); }
  addReveal(e, dur) { if (e.alive) e.st.reveal = Math.max(e.st.reveal || 0, dur); }
  bossDR(e, dur) {
    const st = e.st;
    if (this.time < (st.drImmuneUntil || -1)) return 0;
    if (st.drWinStart == null || this.time - st.drWinStart > 10) { st.drWinStart = this.time; st.drCount = 0; }
    st.drCount++;
    if (st.drCount === 1) return dur * 0.5;
    if (st.drCount === 2) return dur * 0.25;
    st.drImmuneUntil = this.time + 4;
    return 0;
  }
  knockback(e, distVal, _unused) {
    if (!e.alive) return;
    if (e.isBoss || e.tags.includes('giant_beast') || e.st.immunity) { this.pushEvent({ type: 'immune', uid: e.uid }); return; }
    e.progress = Math.max(0, e.progress - distVal);
    this.interruptEnemy(e);
  }
  interruptEnemy(e) { e.mamlukRetreat = 0; if (e.castWindup) e.castWindup = 0; }
  sumList(list) { let s = 0; if (list) for (const it of list) s += it.value != null ? it.value : (it.ratio || 0); return s; }
  slowRatio(e) {
    const list = e.st.slow || [];
    if (!list.length) return 0;
    const maxCap = e.isBoss ? BASE.bossMaxSlowRatio : BASE.maxSlowRatio;
    let vals = list.map(s => s.ratio).sort((a, b) => b - a);
    let total = vals[0] + vals.slice(1).reduce((a, b) => a + b * 0.2, 0);
    return clamp(total, 0, maxCap);
  }
  effectiveSpeed(e) {
    let sp = e.speedBase * (e.speedMult || 1);
    const slow = this.slowRatio(e);
    sp *= (1 - slow);
    if (e.defId === 'enemy_lithuanian_wolf' && this.map.env === 'ice_river') sp *= 1.2;
    if (e.enraged) sp *= 1.35;
    if (e.chargeT > 0) sp *= 1.6;
    if (e.defId === 'boss_jalal' && e.phase >= 2) sp *= 1.2;
    if (e.defId === 'boss_baghdad' && e.shieldBroken) sp = Math.max(sp, 0.78);
    if (e.defId === 'boss_baibars' && e.charging) sp = 1.85;
    if (e.isBoss) sp = Math.max(sp, e.speedBase * 0.6 * (1 - slow * 0.5));
    else sp = Math.max(sp, 0.35);
    return sp;
  }

  // ---------- 持续区 / 女英雄 ----------
  createZone(t, stats, x, y, target) {
    const isPoison = stats.specId === 'ilkhan_poison_mist';
    const isNaphtha = stats.specId === 'ilkhan_naphtha';
    let dps = (stats.dotDps || 0) * stats.dmgMult;
    if (isPoison && this.map.env === 'jungle_mud') dps *= 0.6;
    // 同塔同类型区域刷新时长不叠加：移除同一塔旧区域
    this.zones = this.zones.filter(z => !(z.towerUid === t.uid && z.kind === (isPoison ? 'poison' : (isNaphtha ? 'naphtha' : 'oil'))));
    const kind = isPoison ? 'poison' : (isNaphtha ? 'naphtha' : 'oil');
    const zone = {
      uid: 'z' + (this.uid++), towerUid: t.uid, kind, x, y, radius: stats.aoeRadius || 1.2,
      remain: stats.dotDur || 3.5, tick: 0, dps,
      damageType: isPoison ? 'alchemy' : (stats.damageType === 'true' ? 'true' : (stats.trueRatio != null ? 'mixed' : 'alchemy')),
      trueRatio: stats.trueRatio != null ? stats.trueRatio : (isPoison ? 0 : 0.4),
      slow: stats.slow || 0, blind: !!stats.blind, alchemyVuln: stats.alchemyVuln || 0,
      maxStacks: stats.maxStacks || 2, isFire: isNaphtha, sourceKind: 'tower', towerStats: stats,
      tickAcc: 0, enemySet: new Set(),
    };
    // 直击伤害（非毒雾）
    if (stats.spec && stats.spec.dmg > 0) {
      const src = this.makeHit(t, stats, target);
      src.dmg = stats.spec.dmg;
      for (const e of this.enemies) {
        if (e.alive && d2(e, { x, y }) <= (zone.radius + e.radius) ** 2) {
          this.dealHit(e, Object.assign({}, src, { dmg: stats.spec.dmg }));
          if (isNaphtha) this.addBurn(e, dps * 0.5, zone.remain, zone.maxStacks, 'true');
        }
      }
    }
    this.zones.push(zone);
    this.pushEvent({ type: 'zone', kind, x, y, radius: zone.radius, remain: zone.remain });
  }

  updateZones(dt) {
    for (let i = this.zones.length - 1; i >= 0; i--) {
      const z = this.zones[i];
      z.remain -= dt;
      if (z.remain <= 0) { this.zones.splice(i, 1); continue; }
      // 区域持续状态
      for (const e of this.enemies) {
        if (!e.alive) continue;
        if (d2(e, z) > (z.radius + e.radius) ** 2) continue;
        if (z.slow) this.addSlow(e, z.slow, 0.55, 'zone' + z.kind + z.towerUid);
        if (z.blind) this.addBlind(e, 0.6);
        if (z.alchemyVuln) { e.st.poisonVuln = Math.max(e.st.poisonVuln || 0, z.alchemyVuln); e.poisonVulnT = Math.max(e.poisonVulnT || 0, 0.6); }
      }
      z.tickAcc += dt;
      while (z.tickAcc >= 0.5) {
        z.tickAcc -= 0.5;
        for (const e of this.enemies) {
          if (!e.alive) continue;
          if (d2(e, z) > (z.radius + e.radius) ** 2) continue;
          let amt = z.dps * 0.5;
          if (z.damageType === 'mixed') {
            const mitP = 100 / (100 + Math.max(0, e.armorBase - this.sumList(e.st.armorFlatList)));
            const mitA = 100 / (100 + e.resBase);
            amt *= (z.trueRatio * 1 + (1 - z.trueRatio) * ((mitP + mitA) / 2));
          }
          this.hitEnemyRaw(e, amt, z.damageType === 'mixed' ? 'true' : z.damageType, { sourceKind: 'tower', towerUid: z.towerUid, show: false, label: z.kind });
          if (z.isFire && e.alive) this.addBurn(e, z.dps * 0.35, Math.min(2, z.remain), z.maxStacks, 'true');
        }
      }
    }
  }

  updateHeroZones(dt) {
    for (let i = this.heroZones.length - 1; i >= 0; i--) {
      const z = this.heroZones[i];
      z.remain -= dt;
      z.tickAcc += dt;
      if (z.kind === 'subutai') {
        while (z.tickAcc >= 1.0) {
          z.tickAcc -= 1.0;
          for (const e of this.enemies) {
            if (e.alive && d2(e, z) <= (z.radius + e.radius) ** 2) {
              this.dealHeroHit(e, z.dmg, z.dmgType, { armorZero: true, label: '千里奔袭' });
              this.addArmorFlat(e, 9999, 0.6, 'subutai');
            }
          }
        }
      } else if (z.kind === 'fire') {
        while (z.tickAcc >= 0.5) {
          z.tickAcc -= 0.5;
          for (const e of this.enemies) {
            if (e.alive && d2(e, z) <= (z.radius + e.radius) ** 2) {
              this.hitEnemyRaw(e, z.dps * 0.5, 'true', { sourceKind: 'hero', show: false, label: '星坠火雨' });
              this.addSlow(e, 0.20, 0.6, 'hulaguFire');
            }
          }
        }
      } else if (z.kind === 'icewall') {
        for (const e of this.enemies) {
          if (!e.alive) continue;
          if (d2(e, z) <= (z.radius + 0.4) ** 2) {
            if (e.isBoss) this.addSlow(e, 0.70, 0.5, 'icewall');
            else { this.addRoot(e, 0.4, 'icewall'); e.wallBlocked = true; }
          }
        }
      } else if (z.kind === 'oilfire') {
        // uriyang leftover fire road (simplified)
        while (z.tickAcc >= 0.5) {
          z.tickAcc -= 0.5;
          for (const e of this.enemies) if (e.alive && d2(e, z) <= (z.radius + e.radius) ** 2) this.hitEnemyRaw(e, z.dps * 0.5, 'true', { sourceKind: 'hero', show: false });
        }
      }
      if (z.remain <= 0) {
        if (z.kind === 'icewall' && z.onEnd) z.onEnd();
        this.heroZones.splice(i, 1);
      }
    }
  }

  dealHeroHit(e, amount, dmgType, opts = {}) {
    const src = {
      dmg: amount, damageType: dmgType || 'physical', dmgMult: this.heroDmgMult(),
      critChance: 0, critMult: 1.6, flatPen: opts.armorZero ? 0 : 0, pctPen: opts.armorZero ? 1 : 0,
      shieldMult: opts.shieldMult || 1, tags: opts.tags || [], sourceKind: 'hero', label: opts.label || 'hero',
      canCrit: false, isFire: opts.isFire || false,
    };
    if (opts.armorZero) this.addArmorFlat(e, 9999, 5.0, 'subutai');
    if (opts.vuln) this.addVuln(e, opts.vuln, opts.vulnDur || 5, opts.label || 'heroVuln');
    if (opts.stun) this.addStun(e, opts.stun, opts.label);
    if (opts.slow) this.addSlow(e, opts.slow, opts.slowDur || 3, opts.label);
    if (opts.burn) this.addBurn(e, opts.burn, opts.burnDur || 3, 2, 'alchemy');
    if (opts.reveal) this.addReveal(e, opts.reveal);
    return this.dealHit(e, src);
  }
  heroDmgMult() {
    return (this.buffs.atkMult || 1) * (1 + 0.10 * 0) * (1 + (this.buffs.allStats || 0) * 0 + 0.08 * (this.relics.atk || 0) / 0.03 * 0);
  }

  // ---------- 召唤物 ----------
  updateSummons(dt) {
    for (const s of this.summons) s.blockedCount = 0;
    if (this.enemies) for (const e of this.enemies) if (e.blockSummon) { const s = this.summons.find(x => x.uid === e.blockSummon); if (s && s.alive) s.blockedCount++; else e.blockSummon = null; }
    for (let i = this.summons.length - 1; i >= 0; i--) {
      const s = this.summons[i];
      if (!s.alive) { this.summons.splice(i, 1); continue; }
      if (s.lifetime > 0) { s.lifetime -= dt; if (s.lifetime <= 0) { s.alive = false; this.summons.splice(i, 1); continue; } }
      if (s.shieldT > 0) { s.shieldT -= dt; if (s.shieldT <= 0) s.shield = 0; }
      if (s.attackCd > 0) s.attackCd -= dt;
      if (s.attackCd <= 0) {
        // 攻击一个被挡住/相邻的敌人
        let tgt = null, bd = 0.85 * 0.85;
        for (const e of this.enemies) {
          if (!e.alive || e.flyingFlag) continue;
          const dd = d2(e, s);
          if (dd < bd && e.progress >= s.progress - 0.6 && e.progress <= s.progress + 1.0) { bd = dd; tgt = e; }
        }
        if (tgt) {
          s.attackCd = s.interval * (1 - Math.min(0.3, s.atkSpeedBuff || 0));
          s.attackCount++;
          const dmg = s.dmg * (s.dmgMult || 1) * (1 + (this.hasSynergy('syn_kipchak_curtain') ? 0.0 : 0));
          if (s.towerUid && this.hasSynergy('syn_kipchak_curtain')) { /* +? handled partly */ }
          const src = {
            dmg, damageType: 'physical', dmgMult: 1, critChance: 0.05, critMult: 1.6,
            flatPen: 0, pctPen: 0, shieldMult: 1, tags: ['melee'], sourceKind: 'tower',
            sourceTowerUid: s.towerUid, label: 'summon', canCrit: true, onHit: {},
          };
          if (s.towerUid && (this.towerMap[s.towerUid] && this.towerMap[s.towerUid].level >= 4 && this.towerMap[s.towerUid].branch === 'B' && this.towerMap[s.towerUid].baseId === 'chagatai_antibeast')) {
            // mahout attack generic
          }
          this.dealHit(tgt, src);
          this.pushEvent({ type: 'melee', from: { x: s.x, y: s.y }, to: { x: tgt.x, y: tgt.y }, dmg: Math.floor(dmg) });
          if (s.chill && tgt.alive) this.addSlow(tgt, 0.2, 0.3, 'batuChill');
        } else s.attackCd = 0.1;
      }
    }
  }

  damageSummon(s, dmg, attacker) {
    if (!s.alive) return;
    const mit = 100 / (100 + s.armor + (this.hasSynergy('syn_kipchak_curtain') ? 15 : 0));
    let val = dmg * mit;
    if (s.shield > 0) { const ab = Math.min(s.shield, val); s.shield -= ab; val -= ab; }
    s.hp -= val;
    if (s.reflect && attacker) this.hitEnemyRaw(attacker, val * s.reflect, 'physical', { show: false });
    if (s.hp <= 0) {
      s.alive = false;
      const t = this.towerMap[s.towerUid];
      if (t) t.summonRespawnCd = Math.max(t.summonRespawnCd, 0.6);
      if (this.hasSynergy('syn_kipchak_curtain')) {
        for (const o of this.summons) {
          if (o.alive && o !== s && d2(o, s) <= 1.5 * 1.5) { o.shield = Math.max(o.shield, o.maxHp * 0.2); o.shieldT = 4; }
        }
      }
      // 罗斯同袍怒吼
      if (s.defId === 'horde_rider' && this.towerMap[s.towerUid] && this.towerMap[s.towerUid].branch === 'B' && this.towerMap[s.towerUid].baseId === 'goldenhorde_barracks') {
        for (const o of this.summons) if (o.alive && o !== s && d2(o, s) <= 2 * 2) o.hp = Math.min(o.maxHp, o.hp + o.maxHp * 0.12);
      }
      this.pushEvent({ type: 'summonDie', x: s.x, y: s.y });
    }
  }

  // ---------- 敌人更新 ----------
  updateEnemies(dt) {
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (!e.alive) continue;
      this.updateStatuses(e, dt);
      if (!e.alive) continue;
      // 位置刷新
      const p = this.posAt({ route: e.route, len: e.routeLen }, e.progress);
      e.x = p.x; e.y = p.y;
      // 更新是否在烽火台视野
      e.inBeacon = false;
      e.revealedByBeacon = false;
      for (const t of this.towers) {
        if (t.dead || t.baseId !== 'beacon_tower' || t.frozen > 0) continue;
        const spec = this.getTowerSpec(t);
        const d = Math.sqrt(d2({ x: t.x + 0.5, y: t.y + 0.5 }, e));
        if (d <= spec.range + e.radius) {
          e.inBeacon = true;
          this.addReveal(e, 0.4);
          break;
        }
      }
      // 潜行状态
      if (this.time < e.stealthUntil && !(e.revealedT > this.time) && e.st.reveal <= 0) {
        // still stealthed
      } else if (e.stealthed) {
        e.stealthed = false;
      }
      if (e.st.reveal > 0) e.revealedT = Math.max(e.revealedT, this.time + 0.05);

      // Boss逻辑
      if (e.isBoss) this.updateBoss(e, dt);

      // 特殊敌人技能
      if (!e.isBoss) this.updateEnemyAbilities(e, dt);

      // 硬控/停住
      let move = true;
      if (e.st.stun > 0 || e.st.root > 0 || e.st.confuse > 0) move = false;
      if (e.wallBlocked) { move = false; e.wallBlocked = false; }
      // 嘲讽（拖雷虚影）
      for (const dec of this.decoys) {
        if (dec.alive && d2(dec, e) <= (dec.radius + e.radius) ** 2) {
          move = false;
          const dmg = (e.isBoss ? 22 : 14) * Math.sqrt(this.node.difficulty) * dt;
          dec.hp -= dmg;
          if (dec.hp <= 0) { this.explodeDecoy(dec); }
          break;
        }
      }
      // 冰墙阻挡/减速
      for (const z of this.heroZones) {
        if (z.kind === 'icewall' && d2(z, e) <= (z.radius + 0.4) ** 2) {
          if (!e.isBoss) { move = false; e.rootVisual = 0.1; }
          break;
        }
      }
      // 召唤物阻挡
      let blocker = null;
      if (move && !e.flyingFlag && !e.tags.includes('flying_naval')) {
        for (const s of this.summons) {
          if (!s.alive) continue;
          if (s.towerUid === e.ignoreSummonUid) continue;
          if (e.progress >= s.progress - 0.32 && e.progress <= s.progress + 0.65) {
            const already = e.blockSummon === s.uid;
            if (already || (s.blockedCount || 0) < s.blockCount) {
              if (!already) { s.blockedCount = (s.blockedCount || 0) + 1; }
              e.blockSummon = s.uid;
              blocker = s; break;
            }
          }
        }
        if (!blocker && e.blockSummon) {
          const s = this.summons.find(x => x.uid === e.blockSummon);
          if (s && s.alive && e.progress >= s.progress - 0.32 && e.progress <= s.progress + 0.65 && e.blockSummon === s.uid) blocker = s;
          else e.blockSummon = null;
        }
      }
      if (blocker) {
        move = false;
        // 敌人近战攻击召唤物
        e.blockTimer = (e.blockTimer || 0) + dt;
        if (e.blockTimer >= 1.0) {
          e.blockTimer -= 1.0;
          const baseDmg = (e.isBoss ? 55 : (e.tags.includes('heavy_armor') ? 30 : 18)) * Math.sqrt(this.node.difficulty) * (e.atkDownT > 0 ? 0.75 : 1);
          this.damageSummon(blocker, baseDmg, e);
        }
        if (!blocker.alive) { e.blockSummon = null; if (blocker.blockedCount) blocker.blockedCount = Math.max(0, blocker.blockedCount - 1); }
      } else if (e.blockSummon) {
        e.blockSummon = null;
      }
      // 移动
      if (move) {
        if (e.st.fear > 0) {
          const sp = this.effectiveSpeed(e);
          e.progress = Math.max(0, e.progress - sp * 0.85 * dt);
        } else if (e.mamlukRetreat > 0) {
          e.mamlukRetreat -= dt;
        } else if (e.retreatState === 'warn' || e.retreatState === 'pull') {
          // 拜巴尔斯回撤由 updateBoss 处理位移，不向前移动
        } else {
          const sp = this.effectiveSpeed(e);
          e.progress += sp * dt;
        }
      }
      // 到达大帐
      if (e.progress >= e.routeLen) {
        this.leakEnemy(e);
        continue;
      }
      // 计时器衰减
      if (e.hitFlash > 0) e.hitFlash -= dt;
      if (e.pctTimer > 0) { e.pctTimer -= dt; }
      if (e.atkDownT > 0) e.atkDownT -= dt;
      if (e.chargeT > 0) e.chargeT -= dt;
      if (e.retreatState === 'charge') {
        e.chargeTimer -= dt;
        if (e.chargeTimer <= 0) { e.chargeTimer = 0; e.retreatState = 'idle'; e.charging = false; }
      }
      // 净化/回血计时
      if (e.poisonVulnT > 0) { e.poisonVulnT -= dt; if (e.poisonVulnT <= 0) e.st.poisonVuln = 0; }
    }
  }

  updateStatuses(e, dt) {
    const st = e.st;
    // decrement simple timers
    if (st.stun > 0) st.stun = Math.max(0, st.stun - dt);
    if (st.root > 0) st.root = Math.max(0, st.root - dt);
    if (st.fear > 0) st.fear = Math.max(0, st.fear - dt);
    if (st.confuse > 0) st.confuse = Math.max(0, st.confuse - dt);
    if (st.blind > 0) st.blind = Math.max(0, st.blind - dt);
    if (st.reveal > 0) st.reveal = Math.max(0, st.reveal - dt);
    if (st.shieldBreakVuln > 0) st.shieldBreakVuln = Math.max(0, st.shieldBreakVuln - dt);
    for (const key of ['slow', 'vuln', 'armorPctList', 'armorFlatList']) {
      const list = st[key];
      if (list && list.length) {
        for (let i = list.length - 1; i >= 0; i--) { list[i].remain -= dt; if (list[i].remain <= 0) list.splice(i, 1); }
      }
    }
    // DoT
    st.dotAcc = (st.dotAcc || 0) + dt;
    while (st.dotAcc >= 0.5) {
      st.dotAcc -= 0.5;
      if (st.burn.length) {
        let dps = 0; for (const b of st.burn) dps += b.dps;
        const type = st.burn[0].type || 'alchemy';
        this.dotTick(e, dps * 0.5, type, '灼烧');
      }
      if (st.bleed.length) {
        let dps = 0; for (const b of st.bleed) dps += b.dps;
        const moving = st.stun <= 0 && st.root <= 0 && st.fear <= 0 && e.mamlukRetreat <= 0;
        this.dotTick(e, dps * 0.5 * (moving ? 1.3 : 1), 'physical', '流血');
      }
    }
    for (let i = st.burn.length - 1; i >= 0; i--) { st.burn[i].remain -= dt; if (st.burn[i].remain <= 0) st.burn.splice(i, 1); }
    for (let i = st.bleed.length - 1; i >= 0; i--) { st.bleed[i].remain -= dt; if (st.bleed[i].remain <= 0) st.bleed.splice(i, 1); }
  }
  dotTick(e, amount, type, label) {
    if (!e.alive || amount <= 0) return;
    let mit = 1;
    if (type === 'physical') mit = 100 / (100 + Math.max(0, e.armorBase - this.sumList(e.st.armorFlatList)));
    else if (type === 'alchemy') mit = 100 / (100 + e.resBase);
    let val = Math.max(1, Math.floor(amount * mit));
    this.hitEnemyRaw(e, val, 'true', { sourceKind: 'dot', show: false, label });
  }

  updateEnemyAbilities(e, dt) {
    const id = e.defId;
    e.abilityTimer += dt;
    // 远程压制召唤物
    if (e.tags.includes('ranged_slinger')) {
      if (e.abilityTimer >= 2.8) {
        e.abilityTimer = 0;
        let tgt = null, bd = 2.6 * 2.6;
        for (const s of this.summons) {
          if (!s.alive) continue;
          const dd = d2(e, s);
          if (dd <= bd) { bd = dd; tgt = s; }
        }
        if (tgt) {
          const dmg = (e.isBoss ? 30 : 14) * Math.sqrt(this.node.difficulty);
          this.damageSummon(tgt, dmg, null);
          this.pushEvent({ type: 'enemyShot', from: { x: e.x, y: e.y }, to: { x: tgt.x, y: tgt.y } });
        }
      }
    }
    // 祭司净化/治疗
    if (e.tags.includes('purify_support')) {
      if (e.abilityTimer >= 8) {
        e.abilityTimer = 0;
        for (const o of this.enemies) {
          if (!o.alive || d2(o, e) > 2.0 * 2.0) continue;
          if (o === e || (id === 'enemy_mamluk_lancer' && o.isBoss)) {
            this.cleanseEnemy(o);
            o.hp = Math.min(o.maxHp, o.hp + o.maxHp * 0.08);
            this.pushEvent({ type: 'cleanse', x: o.x, y: o.y });
          }
        }
      }
    }
    // 战象践踏
    if (id === 'enemy_delhi_elephant' || id === 'enemy_java_war_elephant') {
      if (e.abilityTimer >= 7 || e.abilityTimer >= 5.5) {
        e.abilityTimer = 0;
        for (const s of this.summons) {
          if (s.alive && d2(s, e) <= 1.8 * 1.8) { s.stunned = 1.8; s.attackCd = Math.max(s.attackCd, 1.8); }
        }
        if (id === 'enemy_java_war_elephant') {
          for (const t of this.towers) if (!t.dead && d2({ x: t.x + 0.5, y: t.y + 0.5 }, e) <= 2.2 * 2.2) t.atkSlowT = 3;
        }
        this.pushEvent({ type: 'stomp', x: e.x, y: e.y, radius: 1.8 });
      }
    }
    // 幕府武士残血狂暴
    if (id === 'enemy_kamikaze_samurai' && !e.enraged && e.hp <= e.maxHp * 0.3) {
      e.enraged = true;
      this.pushEvent({ type: 'enrage', uid: e.uid });
    }
    // 马穆鲁克重骑 60% 伪装撤退
    if (id === 'enemy_mamluk_lancer' && !e.retreatDone && e.hp <= e.maxHp * 0.6) {
      e.retreatDone = true;
      e.mamlukRetreat = 1.8;
      e.progress = Math.max(0, e.progress - 1.2);
      this.cleanseEnemy(e);
      e.chargeT = 3.0;
      this.pushEvent({ type: 'retreat', uid: e.uid, x: e.x, y: e.y });
    }
  }

  cleanseEnemy(e) {
    e.st.burn = []; e.st.bleed = []; e.st.slow = []; e.st.vuln = []; e.st.armorPctList = []; e.st.armorFlatList = [];
    e.st.stun = 0; e.st.root = 0; e.st.fear = 0; e.st.poisonVuln = 0;
    e.st.slowImmune = 2.0;
  }

  // ---------- Boss ----------
  updateBoss(e, dt) {
    const id = e.defId;
    e.skillT = (e.skillT || 0) + dt;
    e.skillT2 = (e.skillT2 || 0) + dt;
    if (id === 'boss_jalal') {
      if (e.skillT >= 10) {
        e.skillT = 0;
        e.progress = Math.min(e.routeLen - 0.1, e.progress + 1.4);
        for (let i = 0; i < 3; i++) this.spawnEnemy('enemy_khwarazm_raider', { progress: Math.max(0, e.progress - 1.2), startIdx: e.startIdx, careful: true });
        this.pushEvent({ type: 'bossSkill', boss: id, name: '突进召骑', x: e.x, y: e.y });
      }
      if (e.phase < 2 && e.hp <= e.maxHp * 0.5) {
        e.phase = 2; e.dodge = 0.25; e.speedMult *= 1.2;
        this.pushEvent({ type: 'bossPhase', boss: id, phase: 2, x: e.x, y: e.y });
      }
    } else if (id === 'boss_bahadur') {
      if (e.skillT >= 9) {
        e.skillT = 0;
        e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.03);
        for (const s of this.summons) if (s.alive && d2(s, e) <= 2.2 * 2.2) { s.stunned = 2.0; s.attackCd = Math.max(s.attackCd, 2.0); }
        this.pushEvent({ type: 'bossSkill', boss: id, name: '象群践踏', x: e.x, y: e.y, radius: 2.2 });
      }
      if (e.phase < 2 && e.hp <= e.maxHp * 0.4) {
        e.phase = 2; e.speedMult *= 1.12;
        this.pushEvent({ type: 'bossPhase', boss: id, phase: 2, x: e.x, y: e.y });
      }
    } else if (id === 'boss_baghdad') {
      if (e.shield > 0) {
        if (e.skillT >= 11) {
          e.skillT = 0;
          // 反击晕眩最近塔2秒
          let best = null, bd = 1e9;
          for (const t of this.towers) {
            if (t.dead) continue;
            const dd = d2({ x: t.x + 0.5, y: t.y + 0.5 }, e);
            if (dd < bd) { bd = dd; best = t; }
          }
          if (best) { best.frozen = Math.max(best.frozen, 2.0); this.pushEvent({ type: 'bossSkill', boss: id, name: '城壁反击', x: best.x, y: best.y, freeze: true }); }
        }
      } else if (e.phase < 2) {
        // handled in onBaghdadBroken
      }
    } else if (id === 'boss_bela') {
      if (e.skillT >= 16) {
        e.skillT = 0;
        for (let i = 0; i < 2; i++) this.spawnEnemy('enemy_teutonic_warden', { progress: 0.4 + i * 0.8, startIdx: e.startIdx });
        for (let i = 0; i < 4; i++) this.spawnEnemy('enemy_polish_lancer', { progress: 0.2 + i * 0.5, startIdx: e.startIdx });
        this.pushEvent({ type: 'bossSkill', boss: id, name: '冰河增援', x: e.x, y: e.y });
      }
      if (e.phase < 2 && e.hp <= e.maxHp * 0.5) {
        e.phase = 2;
        e.shield += e.maxHp * 0.20; e.maxShield = Math.max(e.maxShield, e.shield);
        this.cleanseEnemy(e);
        this.pushEvent({ type: 'bossPhase', boss: id, phase: 2, x: e.x, y: e.y });
      }
    } else if (id === 'boss_hojo') {
      if (e.skillT >= 18) {
        e.skillT = 0;
        this.triggerTyphoon('boss_hojo');
        this.pushEvent({ type: 'bossSkill', boss: id, name: '沧溟风暴', x: e.x, y: e.y });
      }
      if (e.phase < 2 && e.hp <= e.maxHp * 0.5) {
        e.phase = 2;
        for (let i = 0; i < 6; i++) this.spawnEnemy('enemy_wakou_skiff', { progress: Math.max(0, e.progress - 1 - i * 0.5), startIdx: 0 });
        this.pushEvent({ type: 'bossPhase', boss: id, phase: 2, x: e.x, y: e.y });
      }
    } else if (id === 'boss_viet_java_tran') {
      // 周期潜行伏击 + 暗桩封锁近河塔
      if (e.skillT >= 10) {
        e.skillT = 0;
        e.stealthUntil = this.time + 3.0;
        const cands = this.towers.filter(t => !t.dead && (t.slotType === 'B' || this.nearWater(t.x, t.y)));
        if (cands.length) {
          const t = cands[Math.floor(this.rng() * cands.length)];
          t.frozen = Math.max(t.frozen, 5);
          this.pushEvent({ type: 'bossSkill', boss: id, name: '白藤暗桩', x: t.x, y: t.y, freeze: true });
        }
      }
      if (e.phase < 2 && e.hp <= e.maxHp * 0.55) { e.phase = 2; this.pushEvent({ type: 'bossPhase', boss: id, phase: 2, x: e.x, y: e.y }); }
    } else if (id === 'boss_viet_java_raden') {
      if (e.skillT >= 8) {
        e.skillT = 0;
        for (const t of this.towers) {
          if (!t.dead && d2({ x: t.x + 0.5, y: t.y + 0.5 }, e) <= 2.5 * 2.5) t.atkSlowT = 3;
        }
        this.pushEvent({ type: 'bossSkill', boss: id, name: '象阵践踏', x: e.x, y: e.y, radius: 2.5 });
      }
      if (e.phase < 2 && e.hp <= e.maxHp * 0.55) { e.phase = 2; this.pushEvent({ type: 'bossPhase', boss: id, phase: 2, x: e.x, y: e.y }); }
    } else if (id === 'boss_baibars') {
      if (e.retreatState === 'warn') {
        e.retreatTimer -= dt;
        if (e.retreatTimer <= 0) {
          e.retreatState = 'pull'; e.retreatTimer = 0.8;
          this.pushEvent({ type: 'bossRetreat', boss: id, stage: 'pull', x: e.x, y: e.y });
        }
      } else if (e.retreatState === 'pull') {
        e.retreatTimer -= dt;
        e.progress = Math.max(0, e.progress - (2.8 / 0.8) * dt);
        if (e.retreatTimer <= 0) {
          e.retreatState = 'idle'; e.phase = 2;
          e.skillT2 = 0;
          this.pushEvent({ type: 'bossPhase', boss: id, phase: 2, x: e.x, y: e.y });
        }
      } else if (e.retreatState === 'idle' && e.phase >= 2 && !e.chargeStarted) {
        e.skillT2 += dt;
        if (e.skillT2 >= 3.0) {
          e.chargeStarted = true; e.charging = true; e.chargeTimer = 6.0; e.phase = 3;
          e.armorBase += 40;
          this.pushEvent({ type: 'bossPhase', boss: id, phase: 3, charge: true, x: e.x, y: e.y });
        }
      }
      if (e.chargeStarted && e.chargeTimer <= 0) {
        e.charging = false; e.phase = 3; e.armorBase = Math.max(0, e.armorBase - 0);
        e.chargeStarted = true; // stays exhausted
      }
      if (e.skillT >= 12) {
        e.skillT = 0;
        for (let i = 0; i < 2; i++) this.spawnEnemy('enemy_mamluk_archer', { progress: Math.max(0, e.progress - 1.2), startIdx: e.startIdx });
        this.pushEvent({ type: 'bossSkill', boss: id, name: '禁卫鼓舞', x: e.x, y: e.y });
      }
    }
  }
  startBaibarsRetreat(e) {
    e.retreatDone = true;
    e.retreatState = 'warn'; e.retreatTimer = 1.2;
    e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.08);
    this.cleanseEnemy(e);
    this.pushEvent({ type: 'bossRetreat', boss: e.defId, stage: 'warn', x: e.x, y: e.y });
  }
  onBaghdadBroken(e) {
    e.shieldBroken = true; e.phase = 2; e.speedBase = 0.78; e.charging = false;
    e.hasWall = false; this.wallIntact = false;
    for (let i = 0; i < 4; i++) this.spawnEnemy('enemy_abbasid_shield', { progress: Math.max(0, e.progress - 1.5 - i * 0.6), startIdx: e.startIdx });
    this.spawnEnemy('enemy_syrian_cleric', { progress: Math.max(0, e.progress - 2.4), startIdx: e.startIdx });
    this.pushEvent({ type: 'bossPhase', boss: e.defId, phase: 2, x: e.x, y: e.y, wallBreak: true });
  }

  // ---------- 女英雄更新 / 大招 ----------
  updateHeroes(dt) {
    for (const h of this.heroes) {
      // 冷却
      if (h.cd > 0) h.cd = Math.max(0, h.cd - dt);
      const ht = this.towerMap[h.towerUid];
      if (!ht || ht.dead) { h.towerUid = null; continue; }
      // 驿站光环进一步减 CD
      // 统计大招冷却：实时重算上限
      const cfg = heroById[h.heroId];
      let cdMax = cfg.cd * (1 - (h.stars >= 2 ? 0.10 : 0) - (this.buffs.heroCdReduce || 0) - 0.12 * (this.hasSynergy('syn_silk_road') ? 1 : 0) - 0.18 * (this.hasSynergy('syn_tengri_majesty') ? 1 : 0));
      for (const o of this.towers) {
        if (o.dead) continue;
        const os = this.getTowerSpec(o);
        if (os.attackType === 'aura_econ' && os.heroCdReduce && d2({ x: o.x + 0.5, y: o.y + 0.5 }, { x: ht.x + 0.5, y: ht.y + 0.5 }) <= (os.range + 0.43) ** 2) {
          cdMax *= (1 - os.heroCdReduce);
        }
      }
      h.cdMax = Math.max(6, cdMax);
      if (h.cd > h.cdMax) h.cd = h.cdMax;
      if (h.auto && h.cd <= 0 && this.phase === 'combat' && this.enemies.some(e => e.alive && this.canTarget(e))) {
        this.castUlt(h.heroId);
      }
    }
  }

  castUlt(heroId) {
    const h = this.heroByIdInBattle(heroId);
    if (!h || h.cd > 0) return false;
    if (this.phase !== 'combat') return false;
    if (!h.towerUid || !this.towerMap[h.towerUid] || this.towerMap[h.towerUid].dead) return false;
    const ht = this.towerMap[h.towerUid];
    const center = { x: ht.x + 0.5, y: ht.y + 0.5 };
    const mult = h.ultMult * (1 + (this.buffs.allStats || 0));
    const enemiesAlive = this.enemies.filter(e => e.alive);
    if (!enemiesAlive.length) return false;
    const densest = (radius, filter) => {
      let best = null, bestN = -1;
      for (const e of enemiesAlive) {
        if (filter && !filter(e)) continue;
        let n = 1;
        for (const o of enemiesAlive) if (o !== e && d2(o, e) <= radius * radius) n++;
        if (n > bestN || (n === bestN && e.routeLen - e.progress < (best ? best.routeLen - best.progress : 1e9))) { bestN = n; best = e; }
      }
      return best;
    };
    const cfg = heroById[heroId];
    const ultName = HERO_ULT_NAME[heroId] || '';
    let evt = { type: 'ult', heroId, name: ultName, x: center.x, y: center.y };
    switch (heroId) {
      case 'hero_genghis': {
        const dmg = 420 * mult;
        for (const e of enemiesAlive) {
          this.dealHeroHit(e, dmg, 'physical', { label: '苍狼号令', vuln: 0, armorZero: false });
          if (e.alive) {
            this.addArmorPct(e, 0.25, 3.0, 'genghis');
            this.addSlow(e, 0.30, 1.5, 'genghis');
            this.knockback(e, 1.1);
          }
        }
        evt = Object.assign(evt, { x: 8, y: 4.5, radius: 12 });
        break;
      }
      case 'hero_subutai': {
        const tgt = densest(2.2);
        const z = { kind: 'subutai', x: tgt.x, y: tgt.y, radius: 2.2, remain: 4.5, tickAcc: 0, dmg: 165 * mult, dmgType: 'physical' };
        this.heroZones.push(z);
        for (const e of enemiesAlive) if (d2(e, z) <= (2.2 + e.radius) ** 2) this.addArmorFlat(e, 9999, 5.0, 'subutai');
        evt = Object.assign(evt, { x: tgt.x, y: tgt.y, radius: 2.2 });
        break;
      }
      case 'hero_hulagu': {
        const tgt = densest(2.6);
        const dmg = 260 * mult;
        for (let k = 0; k < 3; k++) {
          this.pendingImpacts.push({
            time: this.time + k * 0.35, x: tgt.x + (this.rng() - 0.5) * 1.2, y: tgt.y + (this.rng() - 0.5) * 1.2,
            radius: 2.6, kind: 'hero', heroId, hit: { dmg, damageType: 'hybrid', dmgMult: 1, critChance: 0, shieldMult: 3.0, tags: [], sourceKind: 'hero', label: '星坠火雨', canCrit: false },
          });
        }
        this.heroZones.push({ kind: 'fire', x: tgt.x, y: tgt.y, radius: 2.6, remain: 9 + (this.hasHeroSyn('firepowder') ? 2 : 0), tickAcc: 0, dps: 110 * (1 + 0.08 * 0), dmgMult: 1 });
        evt = Object.assign(evt, { x: tgt.x, y: tgt.y, radius: 2.6, fire: true });
        break;
      }
      case 'hero_kublai': {
        const dmg = 520 * mult;
        for (const e of enemiesAlive) {
          this.dealHeroHit(e, dmg, 'physical', { label: '百铳齐鸣·海东青', tags: ['gunpowder'] });
        }
        this.towerSpeedBuffUntil = this.time + 6;
        this.towerSpeedBuffMult = 0.30;
        evt = Object.assign(evt, { x: 8, y: 4.5, radius: 12 });
        break;
      }
      case 'hero_batu': {
        const tgt = densest(2.0);
        const wall = { kind: 'icewall', x: tgt.x, y: tgt.y, radius: 1.6, remain: 5.5, tickAcc: 0,
          onEnd: () => {
            for (const e of this.enemies) if (e.alive && d2(e, wall) <= (1.6 + e.radius) ** 2) this.hitEnemyRaw(e, 220 * mult, 'alchemy', { sourceKind: 'hero', label: '霜幕铁壁' });
            this.pushEvent({ type: 'explosion', x: wall.x, y: wall.y, radius: 1.6, kind: 'ice' });
          } };
        this.heroZones.push(wall);
        evt = Object.assign(evt, { x: tgt.x, y: tgt.y, radius: 1.6, ice: true });
        break;
      }
      case 'hero_chagatai': {
        const top = enemiesAlive.slice().sort((a, b) => (b.hp + b.shield) - (a.hp + a.shield)).slice(0, 3);
        for (const e of top) {
          this.addStun(e, 2.4, 'chagatai');
          this.addVuln(e, 0.45, 5.0, 'chagatai');
        }
        evt = Object.assign(evt, { x: top[0] ? top[0].x : center.x, y: top[0] ? top[0].y : center.y, radius: 2, targets: top.map(e => ({ x: e.x, y: e.y })) });
        break;
      }
      case 'hero_tolui': {
        const tgt = densest(2.4);
        this.decoys.push({ uid: 'd' + (this.uid++), x: tgt.x, y: tgt.y, radius: 2.4, remain: (cfg.tauntSec || 4.5) + (h.star3 ? 0.6 : 0), hp: 400 + 120 * h.level, maxHp: 400 + 120 * h.level, alive: true, dmg: 310 * mult, armorBreak: 0.20 });
        evt = Object.assign(evt, { x: tgt.x, y: tgt.y, radius: 2.4, decoy: true });
        break;
      }
      case 'hero_guokan': {
        const tgt = densest(2.1);
        for (const e of enemiesAlive) {
          if (d2(e, tgt) <= (2.1 + e.radius) ** 2) {
            this.dealHeroHit(e, 460 * mult, 'true', { label: '火药轰鸣', shieldMult: 2.0, tags: ['gunpowder'], slow: 0 });
            if (e.alive && !e.isBoss) this.knockback(e, 0.8);
          }
        }
        this.pushEvent({ type: 'explosion', x: tgt.x, y: tgt.y, radius: 2.1, kind: 'thunder' });
        evt = Object.assign(evt, { x: tgt.x, y: tgt.y, radius: 2.1 });
        break;
      }
      case 'hero_jebe': {
        const tgt = enemiesAlive.slice().sort((a, b) => (b.hp + b.shield) - (a.hp + a.shield))[0];
        let dmg = 540 * mult;
        if (tgt.hp / tgt.maxHp < 0.35) dmg *= 1.6;
        this.dealHeroHit(tgt, dmg, 'physical', { label: '一箭绝杀' });
        // 贯穿路径小怪
        const dx = tgt.x - center.x, dy = tgt.y - center.y;
        const len = Math.max(0.001, Math.hypot(dx, dy));
        const ux = dx / len, uy = dy / len;
        for (const e of enemiesAlive) {
          if (e === tgt) continue;
          const ex = e.x - center.x, ey = e.y - center.y;
          const proj = ex * ux + ey * uy;
          if (proj < 0 || proj > 12) continue;
          const perp = Math.abs(ex * uy - ey * ux);
          if (perp <= 0.4 + e.radius) this.dealHeroHit(e, dmg * 0.5, 'physical', { label: '一箭绝杀' });
        }
        evt = Object.assign(evt, { x: tgt.x, y: tgt.y, from: center, pierce: true });
        break;
      }
      case 'hero_jelme': {
        const near = enemiesAlive.filter(e => d2(e, center) <= (3.4 + e.radius) ** 2).slice(0, 6);
        const list = near.length ? near : enemiesAlive.slice(0, 6);
        const dmg = 180 * mult;
        for (const e of list) this.dealHeroHit(e, dmg, 'physical', { label: '狼矢齐发' });
        evt = Object.assign(evt, { radius: 3.4, targets: list.map(e => ({ x: e.x, y: e.y })) });
        break;
      }
      case 'hero_muqali': {
        for (const s of this.summons) {
          if (!s.alive) continue;
          s.hp = s.maxHp;
          s.shield = s.maxHp * 0.25; s.shieldT = 4; s.atkSpeedBuff = Math.max(s.atkSpeedBuff || 0, 0.30);
          s.atkSpeedBuffT = 4;
        }
        evt = Object.assign(evt, { x: center.x, y: center.y, radius: 3 });
        break;
      }
      case 'hero_uriyangkhadai': {
        const tgt = densest(1.9);
        for (const e of enemiesAlive) {
          if (d2(e, tgt) <= (1.9 + e.radius) ** 2) {
            this.dealHeroHit(e, 240 * mult, 'alchemy', { label: '奇兵涉险', reveal: 6.0 });
            this.addSlow(e, 0.30, 3.0, 'uriyang');
          }
        }
        this.heroZones.push({ kind: 'oilfire', x: tgt.x, y: tgt.y, radius: 1.9, remain: 3.0, tickAcc: 0, dps: 80 });
        evt = Object.assign(evt, { x: tgt.x, y: tgt.y, radius: 1.9, smoke: true });
        break;
      }
      case 'hero_rum_sultan': {
        const tgt = densest(2.2);
        for (const e of enemiesAlive) {
          if (d2(e, tgt) <= (2.2 + e.radius) ** 2) this.dealHeroHit(e, 150 * mult, 'alchemy', { label: '双鹰援军', burn: 40, burnDur: 3 });
        }
        // 召唤4名双鹰精锐（临时召唤物）
        const r = this.getRoute(0, false, this.iceFrozen);
        if (r) {
          for (let i = 0; i < 4; i++) {
            const prog = clamp((enemiesAlive[0] ? enemiesAlive[0].progress : 5) - 0.4 - i * 0.35, 0.2, r.len - 0.5);
            const p = this.posAt(r, prog);
            this.summons.push({
              uid: 's' + (this.uid++), towerUid: null, defId: 'rum_elite', hp: 300, maxHp: 300, armor: 45, dmg: 32 * (1 + (this.buffs.allStats || 0)), interval: 1.0,
              blockCount: 2, reflect: 0, route: r.route, routeLen: r.len, startIdx: 0, progress: prog, x: p.x, y: p.y, alive: true,
              attackCd: 0, attackCount: 0, shield: 0, shieldT: 0, lifetime: 12, isRum: true, dmgMult: 1, level: 3, atkSpeedBuff: 0,
            });
          }
        }
        evt = Object.assign(evt, { x: tgt.x, y: tgt.y, radius: 2.2 });
        break;
      }
      default: break;
    }
    h.cd = h.cdMax;
    this.stats.ults++;
    this.pushEvent(evt);
    // 长生天之威：大招命中带负面状态敌人追加1秒定身
    if (this.hasSynergy('syn_tengri_majesty')) {
      // applied loosely: any enemy with harmful status gets root 1s (boss 0.5)
      for (const e of enemiesAlive) {
        if (!e.alive) continue;
        if (e.st.slow.length || e.st.burn.length || e.st.vuln.length) {
          if (e.isBoss) this.addRoot(e, 0.5, 'tengri');
          else this.addRoot(e, 1.0, 'tengri');
        }
      }
    }
    return true;
  }

  updateDecoys(dt) {
    for (let i = this.decoys.length - 1; i >= 0; i--) {
      const d = this.decoys[i];
      d.remain -= dt;
      if (d.remain <= 0 || d.hp <= 0) { this.explodeDecoy(d); }
    }
  }
  explodeDecoy(d) {
    if (!d.alive) return;
    d.alive = false;
    this.decoys = this.decoys.filter(x => x !== d);
    for (const e of this.enemies) {
      if (e.alive && d2(e, d) <= (d.radius + e.radius) ** 2) {
        this.dealHeroHit(e, d.dmg, 'physical', { label: '诱敌深入' });
        this.addArmorPct(e, d.armorBreak || 0.2, 4.0, 'tolui');
        if (d.stunOnEnd) this.addStun(e, 1.2, 'tolui');
      }
    }
    this.pushEvent({ type: 'explosion', x: d.x, y: d.y, radius: d.radius, kind: 'decoy' });
  }

  // ---------- 延迟弹道与打击 ----------
  updatePendingImpacts(dt) {
    for (let i = this.pendingImpacts.length - 1; i >= 0; i--) {
      const im = this.pendingImpacts[i];
      if (this.time < im.time) continue;
      this.pendingImpacts.splice(i, 1);
      const hitSrc = im.hit;
      const targets = this.enemies.filter(e => e.alive && (im.kind === 'hero' || this.canTarget(e)) && d2(e, im) <= (im.radius + e.radius) ** 2);
      if (im.kind === 'parabolic') {
        let critRes = null;
        for (let j = 0; j < targets.length; j++) {
          const e = targets[j];
          const src = Object.assign({}, hitSrc, { onHit: im.onHit });
          if (j === 0) { if (im.forceCrit) src.forceCrit = true; critRes = this.dealHit(e, src); }
          else { src.forceCritResult = critRes ? critRes.crit : false; this.dealHit(e, src); }
          if (e.alive) {
            if (im.onHit.stunSec) this.addStun(e, im.onHit.stunSec, 'thunder');
            if (im.onHit.armorBreakPct) this.addArmorPct(e, im.onHit.armorBreakPct, 4.0, 'counterweight');
            if (im.onHit.burnDps) this.addBurn(e, im.onHit.burnDps * (hitSrc.dmgMult || 1), im.onHit.burnDur || 4, hitSrc.maxBurnStacks || 2, 'alchemy');
            if (im.onHit.armorBreakPct && this.hasSynergy('syn_desert_beacon')) {}
          }
        }
        this.pushEvent({ type: 'impact', x: im.x, y: im.y, radius: im.radius, dmgType: hitSrc.damageType, attackType: 'parabolic_aoe', crit: critRes ? critRes.crit : false });
      } else if (im.kind === 'hero') {
        for (const e of targets) this.dealHit(e, im.hit);
        this.pushEvent({ type: 'impact', x: im.x, y: im.y, radius: im.radius, dmgType: 'hybrid', hero: true });
      }
    }
  }

  // ---------- 泄漏 / 击杀 / 清波 ----------
  leakEnemy(e) {
    if (!e.alive) return;
    e.alive = false;
    const leak = e.leak || 1;
    this.tentHp = Math.max(0, this.tentHp - leak);
    this.leaked += leak;
    this.stats.leaks += leak;
    this.pushEvent({ type: 'leak', x: e.x, y: e.y, uid: e.uid, amount: leak, isBoss: e.isBoss });
    if (this.tentHp <= 0) this.endBattle('defeat');
  }

  killEnemy(e, src) {
    if (!e.alive) return;
    e.alive = false;
    this.stats.kills++;
    // 击杀金币
    let g = e.gold || 0;
    g = Math.round(g * (1 + (this.buffs.killGold || 0)));
    // 经济塔/羁绊/四狗
    let bonusRate = 0;
    for (const t of this.towers) {
      if (t.dead) continue;
      const sp = this.getTowerSpec(t);
      if (sp.killGoldBonus && d2({ x: t.x + 0.5, y: t.y + 0.5 }, e) <= (sp.range + 0.5) ** 2) {
        bonusRate = Math.max(bonusRate, sp.killGoldBonus);
        if (sp.silverDropChance && this.rng() < sp.silverDropChance) { this.bonusSilver += 1; }
      }
    }
    if (this.hasSynergy('syn_silk_road')) bonusRate += 0.15;
    if (this.hasHeroSyn('four_dogs') && this.wave <= 5) bonusRate += 0.10;
    if (this.kublaiWaveGold) bonusRate += 0.0;
    g = Math.round(g * (1 + bonusRate));
    if (e.bonusGold) g += e.bonusGold;
    this.addGold(g);
    if (src.sourceKind === 'tower' && src.sourceTowerUid) {
      const t = this.towerMap[src.sourceTowerUid];
      if (t) t.kills = (t.kills || 0) + 1;
    }
    if (e.isBoss) {
      this.bossKills++;
      this.pushEvent({ type: 'bossKill', uid: e.uid, x: e.x, y: e.y, boss: e.defId });
      if (this.map.env === 'siege_wall') { this.wallIntact = false; }
    } else {
      if (this.hasHeroSyn('tolui') && e.tags.includes('giant_beast')) {
        this.toluiStacks = Math.min(16, this.toluiStacks + 1);
      }
      if (e.tags.includes('giant_beast')) this.toluiStacks = Math.min(16, this.toluiStacks + 1);
    }
    this.pushEvent({ type: 'kill', uid: e.uid, x: e.x, y: e.y, gold: g, boss: e.isBoss, defId: e.defId });
  }

  addGold(n) {
    if (n <= 0) return;
    this.gold += n;
    this.stats.goldEarned += n;
    if (this.waveGoldKublai) this.gold += Math.round(n * 0.0);
  }

  checkWaveEnd() {
    if (this.phase !== 'combat') return;
    if (this.spawnIdx < this.spawnEvents.length) return;
    if (this.enemies.some(e => e.alive)) return;
    // 清波
    const wd = this.currentWaveData || this.currentWaveSpec(this.wave);
    let bonus = wd.waveBonus || 0;
    // 忽必烈驻守经济塔：每波结算金币 +18%
    const kublaiOnEcon = this.heroes.some(h => h.heroId === 'hero_kublai' && h.towerUid && (() => { const t = this.towerMap[h.towerUid]; return t && (t.baseId === 'ordu_pavilion' || (t.baseId === 'goldenhorde_court' && t.branch === 'A')); })());
    if (kublaiOnEcon) bonus = Math.round(bonus * 1.18);
    this.addGold(bonus);
    this.wavesCleared = this.wave;
    this.waveLog.push({ wave: this.wave, kills: this.stats.kills, leaks: this.leaked, gold: this.gold, tentHp: this.tentHp });
    this.pushEvent({ type: 'waveClear', wave: this.wave, bonus });
    if (this.isEndless) {
      this.addSilverReward(15);
      if (this.wave % 5 === 0) { /* rewards granted at end or accumulate */ }
      // 每25波随机叠加环境
      if (this.wave % 25 === 0) {
        const envs = ['sandstorm', 'jungle_mud', 'typhoon'];
        const pick = envs[Math.floor(this.rng() * envs.length)];
        if (!this.endlessEnvs.includes(pick)) this.endlessEnvs.push(pick);
        this.envStacks.push(pick);
        this.pushEvent({ type: 'envStack', env: pick });
      }
      this.phase = 'prep';
      this.prepRemain = 5;
      return;
    }
    if (this.wave >= this.waveNode.totalWaves) {
      this.endBattle('victory');
      return;
    }
    this.phase = 'prep';
    this.prepRemain = this.autoNext ? 8 : 999;
  }

  addSilverReward(n) { this.bonusSilver += n; }

  endBattle(reason) {
    if (this.finished) return;
    this.finished = true;
    this.phase = reason === 'victory' ? 'victory' : 'defeat';
    let stars = 0;
    if (reason === 'victory') stars = this.tentHp >= 20 ? 3 : (this.tentHp >= 10 ? 2 : 1);
    this.result = {
      reason, stars, tentHp: this.tentHp, leaked: this.leaked, wave: this.wave, wavesCleared: this.wavesCleared,
      gold: this.gold, kills: this.stats.kills, goldEarned: this.stats.goldEarned, bonusSilver: this.bonusSilver,
      duration: this.time, stats: this.stats, bossKills: this.bossKills, endless: this.isEndless,
    };
    this.pushEvent({ type: 'battleEnd', reason, stars });
    if (this.onEnd) this.onEnd(this.result);
  }

  // ---------- 测试接口 ----------
  getState() {
    return {
      phase: this.phase, wave: this.wave, totalWaves: this.isEndless ? -1 : this.waveNode.totalWaves,
      gold: Math.floor(this.gold), tentHp: this.tentHp, leaked: this.leaked, prepRemain: this.prepRemain,
      speed: this.speed, paused: this.paused, time: this.time,
      enemies: this.enemies.filter(e => e.alive).length,
      enemiesList: this.enemies.filter(e => e.alive).slice(0, 20).map(e => ({ uid: e.uid, defId: e.defId, hp: Math.round(e.hp), maxHp: Math.round(e.maxHp), shield: Math.round(e.shield), progress: e.progress, isBoss: e.isBoss })),
      towers: this.towers.filter(t => !t.dead).map(t => ({ uid: t.uid, defId: this.towerDefId(t), baseId: t.baseId, level: t.level, branch: t.branch, x: t.x, y: t.y, kills: t.kills || 0, invested: t.invested, targetSelector: t.targetSelector, heroId: t.heroId })),
      heroes: this.heroes.map(h => ({ heroId: h.heroId, towerUid: h.towerUid, cd: h.cd, cdMax: h.cdMax, auto: h.auto })),
      synergies: Array.from(this.synergies), commandUsed: this.commandUsed, commandCap: this.commandCap,
      env: this.map.env, iceFrozen: this.iceFrozen, sandActive: this.time < this.sandActiveUntil,
      stats: this.stats, result: this.result,
      checkedSynergyList: SYNERGY_LIST.length,
    };
  }
}
