import {
  BattleEngine, CFG, nodeById, waveNodeById, MAPS, ENV_INFO, SYNERGY_LIST, BASE,
  towerById, specialById, heroById, DisplayName, envName,
} from '../engine.js';

const SHORT_TOWER = {
  kesig_archer: '弓', siege_trebuchet: '石', ordu_pavilion: '帐', chagatai_rider: '骑',
  chagatai_antibeast: '兽', ilkhan_alchemy: '炼', ilkhan_abbasid: '星', goldenhorde_barracks: '兵',
  goldenhorde_court: '庭', beacon_tower: '烽', rum_vassal_camp: '盟',
};
const BTN_NAMES = { kesig_archer: '怯羽弓营', siege_trebuchet: '投石车', ordu_pavilion: '金帐营帐', chagatai_rider: '苍原轻骑', chagatai_antibeast: '南境特攻', ilkhan_alchemy: '炼金工坊', ilkhan_abbasid: '星塔炮台', goldenhorde_barracks: '重装枪骑', goldenhorde_court: '霜狼王庭', beacon_tower: '烽火台', rum_vassal_camp: '双鹰同盟' };
const SHORT_BTN = { kesig_archer: '弓营', siege_trebuchet: '投石', ordu_pavilion: '营帐', chagatai_rider: '轻骑', chagatai_antibeast: '特攻', ilkhan_alchemy: '炼金', ilkhan_abbasid: '星塔', goldenhorde_barracks: '枪骑', goldenhorde_court: '霜庭', beacon_tower: '烽火', rum_vassal_camp: '同盟' };
const FACTION_COLOR = { yuan: '#33302E', chagatai: '#D4A13B', ilkhan: '#1F7A8C', goldenhorde: '#8A99A8', special: '#7E5A3C' };
const ROLE_GLYPH = { First: '前', Last: '后', Strongest: '强', Fastest: '快', Shielded: '盾', Cluster: '密' };
const RARITY_COLOR = { SSR: '#F2C14E', SR: '#B266FF', R: '#6FA8DC' };

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y); ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}
function fmt(n) {
  n = Number(n) || 0;
  if (Math.abs(n) >= 1e6) return (n / 1e6).toFixed(2).replace(/\.?0+$/, '') + 'M';
  if (Math.abs(n) >= 1e4) return (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'K';
  return String(Math.floor(n));
}
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function textFit(ctx, text, x, y, maxW, size, weight, color, align) {
  let sz = size;
  ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
  ctx.font = `${weight || 600} ${Math.round(sz)}px ${this_font(ctx)}`;
  while (ctx.measureText(text).width > maxW && sz > 7) {
    sz -= 0.8;
    ctx.font = `${weight || 600} ${Math.round(sz)}px ${this_font(ctx)}`;
  }
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  return sz;
}
let _font = 'sans-serif';
function this_font() { return _font; }

function makeMeta(nodeId) {
  const hs = {};
  const heroIds = ['hero_jelme', 'hero_genghis', 'hero_subutai', 'hero_hulagu', 'hero_guokan'];
  heroIds.forEach((id, i) => {
    hs[id] = { owned: true, level: Math.min(60, 1 + Math.floor(nodeId * 1.5)), stars: Math.min(5, 1 + Math.floor(nodeId / 5)) };
  });
  const n = nodeId;
  return {
    buffs: {
      atkMult: 1 + 0.105 * (n - 1), critAdd: 0.008 * (n - 1), rangeMult: 0.008 * (n - 1), cavAtkSpeed: 0.02 * (n - 1),
      allStats: 0, crit: 0, pctCap: 0.02 * n, giantDmg: 0.01 * n, alchemyDmg: 0.01 * n, trueDmg: 0.01 * n, navalDmg: 0.01 * n,
      beaconVisionDmg: 0.01 * n, burnDur: 0.1, fearIceDur: 0, killGold: 0.005 * n, summonHp: 0.02 * n, terrainPenalty: 0,
      siegeShieldDmg: 0.02 * n, heroCdReduce: 0.01 * Math.min(10, n), commandCap: 8 + (n >= 10 ? 1 : 0) + (n >= 17 ? 1 : 0),
      heroSlots: n >= 16 ? 3 : 2, hasAutoNext: true, hasRum: n >= 11, ruUnlocked: true, startGold: 0,
    },
    tech: { tech_y1: Math.min(5, Math.floor(n / 4)), tech_y2: Math.min(5, Math.floor(n / 4)), tech_y3: Math.min(3, Math.floor(n / 8)), tech_i1: Math.min(5, Math.floor(n / 4)), tech_i2: Math.min(5, Math.floor(n / 4)), tech_i3: Math.min(3, Math.floor(n / 7)), tech_g1: Math.min(5, Math.floor(n / 5)) },
    talents: {}, relics: { atk: 0, crit: 0, cd: 0 },
    formation: n >= 16 ? ['hero_genghis', 'hero_subutai', 'hero_hulagu'] : ['hero_jelme', 'hero_genghis'],
    heroState: hs,
    factionUnlocked: { yuan: true, chagatai: true, ilkhan: true, goldenhorde: true, special: true },
    chagataiUnlocked: true, ilkhanUnlocked: true, goldenhordeUnlocked: true, rumUnlocked: true, prestigeCount: Math.floor(n / 7),
  };
}

export function createDetail(gameState, env) {
  let mode = 'menu';
  let nodeId = gameState.progress.curNode || 1;
  let engine = null;
  let selectedTowerUid = null;
  let buildMode = null;
  let moveMode = false;
  let paused = false;
  let result = null;
  let hitAreas = [];
  let notice = '';
  let noticeT = 0;
  let fx = [];
  let lastSeq = 0;
  let banner = null;
  let W = 390, H = 844, s = 1, safe = { left: 0, top: 0, right: 390, bottom: 844, cx: 195 };
  let t0 = 0;

  function progress() { return gameState.progress; }
  function starsOf(n) { return progress().stars[n] || 0; }
  function conquered(n) { return !!progress().conquered[n]; }
  function unlocked(n) { return n === 1 || conquered(n - 1); }

  function say(msg) { notice = msg; noticeT = 2.2; }

  function startBattle(n) {
    nodeId = n;
    const meta = makeMeta(n);
    engine = new BattleEngine({ nodeId: n, mode: 'main', meta, speed: 2, autoUlt: true, autoNext: true, seed: (Date.now() ^ (n * 7919)) & 0x7fffffff });
    selectedTowerUid = null; buildMode = null; moveMode = false; paused = false; result = null; fx = []; lastSeq = 0; banner = null; notice = '';
    engine.paused = false;
    mode = 'battle';
  }

  function finishBattle() {
    if (!engine || !engine.finished) return;
    const r = engine.result;
    result = r;
    if (r && r.stars > 0) {
      const p = progress();
      p.stars[nodeId] = Math.max(p.stars[nodeId] || 0, r.stars);
      p.conquered[nodeId] = true;
      p.curNode = Math.min(20, Math.max(p.curNode || 1, nodeId + 1));
      env.saveProgress();
    }
    mode = 'result';
  }

  function onEvent(ev) {
    if (ev.type === 'shot') {
      fx.push({ kind: 'shot', x0: ev.from.x, y0: ev.from.y, x1: ev.to.x, y1: ev.to.y, t: 0, dur: ev.delay ? ev.delay + 0.12 : 0.14, type: ev.attackType, dmgType: ev.dmgType, r: ev.aoeRadius || 1 });
    } else if (ev.type === 'hit') {
      if (!ev.tiny || Math.random() < 0.35) fx.push({ kind: 'dmg', x: ev.x, y: ev.y, t: 0, dur: 0.55, text: String(Math.round(ev.dmg)), crit: ev.crit });
    } else if (ev.type === 'kill') {
      fx.push({ kind: 'burst', x: ev.x, y: ev.y, t: 0, dur: 0.35, boss: ev.boss });
    } else if (ev.type === 'impact' || ev.type === 'explosion' || ev.type === 'shock' || ev.type === 'stomp') {
      fx.push({ kind: 'ring', x: ev.x, y: ev.y, r: ev.radius || 1.6, t: 0, dur: 0.45 });
    } else if (ev.type === 'ult') {
      banner = { text: DisplayName('skill.ult.' + ev.heroId, '名将技'), t: 0, dur: 1.1, kind: 'ult' };
      fx.push({ kind: 'ring', x: ev.x, y: ev.y, r: ev.radius || 3, t: 0, dur: 0.7, ult: true });
    } else if (ev.type === 'waveStart') {
      banner = { text: '第 ' + ev.wave + ' 波' + (ev.bossId ? ' · ' + DisplayName(ev.bossId) : ''), t: 0, dur: 1.25, kind: 'wave' };
    } else if (ev.type === 'bossPhase') {
      banner = { text: DisplayName('skill.' + (ev.boss === 'boss_baibars' ? 'retreat.boss_baibars' : (ev.boss === 'boss_viet_java_tran' ? 'stake.boss_viet_java' : (ev.boss === 'boss_bahadur' ? 'storm.boss_bahadur' : (ev.charge ? 'ult.boss_baibars' : 'ult.boss_hojo')))), '首领阶段'), t: 0, dur: 1.2, kind: 'boss' };
    } else if (ev.type === 'bossSkill') {
      banner = { text: ev.name || '首领技能', t: 0, dur: 1.1, kind: 'boss' };
    } else if (ev.type === 'bossKill') {
      banner = { text: '首领击破 · ' + DisplayName(ev.boss), t: 0, dur: 1.6, kind: 'boss' };
    } else if (ev.type === 'leak') {
      fx.push({ kind: 'leak', x: ev.x, y: ev.y, t: 0, dur: 0.5 });
    }
  }

  function tapAt(x, y, regions, w, h) {
    if (noticeT > 0 && mode === 'battle') { /* allow buttons even with notice */ }
    for (let i = hitAreas.length - 1; i >= 0; i--) {
      const a = hitAreas[i];
      if (x >= a.x && x <= a.x + a.w && y >= a.y && y <= a.y + a.h) {
        handleAction(a.action, a);
        return;
      }
    }
  }

  function handleAction(action, a) {
    if (action === 'menu-play') { startBattle(Math.min(20, progress().curNode || 1)); return; }
    if (action === 'menu-map') { mode = 'map'; return; }
    if (action === 'map-back') { mode = 'menu'; return; }
    if (action === 'node') {
      if (!unlocked(a.n)) { say('通关上一关后解锁'); return; }
      startBattle(a.n); return;
    }
    if (action === 'pause-toggle') {
      if (paused) paused = false;
      else { paused = true; engine.paused = true; }
      return;
    }
    if (action === 'pause-resume') { paused = false; if (engine) engine.paused = false; return; }
    if (action === 'pause-retreat') { paused = false; if (engine) { engine.paused = false; engine.endBattle('retreat'); } return; }
    if (action === 'pause-restart') { paused = false; startBattle(nodeId); return; }
    if (action === 'speed') { engine.speed = engine.speed === 1 ? 2 : (engine.speed === 2 ? 3 : 1); return; }
    if (action === 'start-wave') { if (engine && engine.phase === 'prep') engine.startWave(true); return; }
    if (action === 'auto-toggle') { engine.autoUlt = !engine.autoUlt; engine.heroes.forEach(h => { h.auto = engine.autoUlt; }); return; }
    if (action === 'build-select') {
      if (buildMode === a.def) buildMode = null; else { buildMode = a.def; selectedTowerUid = null; moveMode = false; }
      return;
    }
    if (action === 'close-panel') { selectedTowerUid = null; moveMode = false; return; }
    if (action === 'upgrade') {
      const r = engine.upgradeTower(selectedTowerUid);
      if (r.ok) { say('升级至 Lv' + r.level); fx.push({ kind: 'ring', x: engine.towerMap[selectedTowerUid].x + 0.5, y: engine.towerMap[selectedTowerUid].y + 0.5, r: 0.7, t: 0, dur: 0.4 }); }
      else say(r.error === 'gold' ? '金币不足' : '已达当前上限');
      return;
    }
    if (action === 'branch') {
      const r = engine.chooseBranch(selectedTowerUid, a.br);
      if (r.ok) say('转职完成'); else say(r.error === 'gold' ? '金币不足' : '无法转职');
      return;
    }
    if (action === 'target') {
      const t = engine.towerMap[selectedTowerUid]; if (!t) return;
      const order = ['First', 'Last', 'Strongest', 'Fastest', 'Shielded', 'Cluster'];
      t.targetSelector = order[(order.indexOf(t.targetSelector) + 1) % order.length];
      return;
    }
    if (action === 'sell') {
      const r = engine.sellTower(selectedTowerUid);
      if (r.ok) { say('撤除返还 ' + r.refund + ' 金'); selectedTowerUid = null; }
      else say(r.error === 'boss' ? '首领战进行中不可撤除' : '无法撤除');
      return;
    }
    if (action === 'respec') {
      const r = engine.respecBranch(selectedTowerUid);
      if (r.ok) say('已重修至 Lv3 · 返还 ' + r.refund + ' 金'); else say('当前不可重修');
      return;
    }
    if (action === 'move') {
      const t = engine.towerMap[selectedTowerUid]; if (!t) return;
      if (t.relocateCd > 0) { say('迁徙冷却中'); return; }
      moveMode = true; buildMode = null; say('点选发光的 T/M 空位完成迁徙'); return;
    }
    if (action === 'hero') {
      const h = engine.heroByIdInBattle(a.hero); if (!h) return;
      if (h.cd <= 0 && h.towerUid) { engine.castUlt(h.heroId); }
      else if (h.cd > 0) say('大招冷却 ' + Math.ceil(h.cd) + '秒');
      else say('建造防御塔后名将自动驻守');
      return;
    }
    if (action === 'result-next') { if (nodeId < 20) startBattle(nodeId + 1); else mode = 'menu'; return; }
    if (action === 'result-retry') { startBattle(nodeId); return; }
    if (action === 'result-map') { engine = null; result = null; mode = 'map'; return; }
    if (action === 'result-menu') { engine = null; result = null; mode = 'menu'; return; }
    if (action === 'tile') {
      // 点击棋盘格
      if (!engine) return;
      const tile = a.tile;
      const t = engine.towers.find(o => !o.dead && o.x === tile.x && o.y === tile.y);
      if (moveMode && selectedTowerUid) {
        const r = engine.moveTower(selectedTowerUid, tile.x, tile.y);
        if (r.ok) say('迁徙完成'); else say(r.error === 'cd' ? '迁徙冷却中' : '只能迁往空置 T/M 位');
        moveMode = false; return;
      }
      if (buildMode) {
        if (t) { selectedTowerUid = t.uid; buildMode = null; return; }
        const slot = engine.slotMap[tile.x + ',' + tile.y];
        const r = engine.buildTower(buildMode, tile.x, tile.y);
        if (r.tower) {
          selectedTowerUid = null;
          fx.push({ kind: 'ring', x: tile.x + 0.5, y: tile.y + 0.5, r: 0.7, t: 0, dur: 0.4 });
        } else say(r.error === 'cap' ? '军令上限已满' : r.error === 'gold' ? '金币不足' : '此位置不可建造该塔');
        return;
      }
      if (t) { selectedTowerUid = t.uid; return; }
      if (engine.towers.length === 0 && engine.phase === 'prep') say('先在下方选择兵种，再点地图基座建造');
    }
  }

  // ---------- 绘制 ----------
  function btn(ctx, x, y, w, h, label, opts) {
    const o = opts || {};
    const dis = !!o.disabled;
    ctx.save();
    if (!dis) { ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 2; }
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    if (o.kind === 'gold') { g.addColorStop(0, '#f8d572'); g.addColorStop(1, '#bd8a22'); }
    else if (o.kind === 'red') { g.addColorStop(0, '#d9583f'); g.addColorStop(1, '#8e2417'); }
    else if (o.kind === 'teal') { g.addColorStop(0, '#3ba98a'); g.addColorStop(1, '#1d6b5a'); }
    else if (o.kind === 'dark') { g.addColorStop(0, '#4a3020'); g.addColorStop(1, '#2b1a10'); }
    else { g.addColorStop(0, '#f4e8ce'); g.addColorStop(1, '#d3bb92'); }
    if (dis) ctx.globalAlpha *= 0.45;
    ctx.fillStyle = g;
    roundRect(ctx, x, y, w, h, o.r != null ? o.r : 9); ctx.fill();
    ctx.restore();
    ctx.globalAlpha *= dis ? 0.45 : 1;
    ctx.strokeStyle = o.kind === 'gold' ? '#7c5a18' : o.kind === 'red' ? '#6d1f14' : o.kind === 'teal' ? '#134b40' : o.kind === 'dark' ? '#8a6c42' : '#8a6c42';
    ctx.lineWidth = o.lw || 1.4;
    roundRect(ctx, x, y, w, h, o.r != null ? o.r : 9); ctx.stroke();
    const color = o.kind === 'gold' ? '#2b1d08' : (o.kind === 'red' || o.kind === 'teal' || o.kind === 'dark') ? '#fff3d6' : '#2b2118';
    if (label) textFit(ctx, label, x + w / 2, y + h / 2, w - 8, o.size || Math.min(13 * s, h * 0.42), o.weight || 700, color);
    ctx.globalAlpha = 1;
    if (o.action) hitAreas.push({ x, y, w, h, action: o.action, def: o.def, br: o.br, hero: o.hero, n: o.n, tile: o.tile });
  }

  function chip(ctx, x, y, w, h, text, color) {
    ctx.fillStyle = 'rgba(34,22,13,0.72)';
    roundRect(ctx, x, y, w, h, h / 2); ctx.fill();
    ctx.strokeStyle = 'rgba(242,193,78,0.28)'; ctx.lineWidth = 1; roundRect(ctx, x, y, w, h, h / 2); ctx.stroke();
    textFit(ctx, text, x + w / 2, y + h / 2, w - 8, h * 0.56, 700, color || '#ffe9b8');
  }

  function drawMenu(ctx, W, H, regions) {
    ctx.globalAlpha = 1; ctx.fillStyle = '#180f09';
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgba(24,15,9,0.9)'); g.addColorStop(0.5, 'rgba(30,19,11,0.78)'); g.addColorStop(1, 'rgba(14,9,5,0.96)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const cx = W / 2; const top = Math.max(regions.safe.top + 40 * s, H * 0.16);
    const tg = ctx.createLinearGradient(0, top - 36 * s, 0, top + 34 * s);
    tg.addColorStop(0, '#fff1c4'); tg.addColorStop(0.55, '#f2c14e'); tg.addColorStop(1, '#b47a20');
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `900 ${Math.round(46 * s)}px ${_font}`;
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(30,18,8,0.85)';
    ctx.strokeText('长生天之弓', cx, top); ctx.fillStyle = tg; ctx.fillText('长生天之弓', cx, top);
    ctx.font = `700 ${Math.round(22 * s)}px ${_font}`; ctx.fillStyle = '#ffe9b8';
    ctx.fillText('汗 国 纪 元', cx, top + 42 * s);
    ctx.font = `600 ${Math.round(12 * s)}px ${_font}`; ctx.fillStyle = 'rgba(255,233,184,0.78)';
    ctx.fillText('20 个历史演义版图 · 塔防 × 名将 × 分封养成', cx, top + 70 * s);

    // 羊皮纸信息卡
    const cardW = Math.min(W - 34 * s, 340 * s), cardH = 148 * s, cardX = cx - cardW / 2, cardY = Math.max(top + 100 * s, H * 0.38);
    ctx.fillStyle = '#e8d5ae'; roundRect(ctx, cardX, cardY, cardW, cardH, 12); ctx.fill();
    ctx.strokeStyle = '#8a6c42'; ctx.lineWidth = 2; roundRect(ctx, cardX, cardY, cardW, cardH, 12); ctx.stroke();
    let nCleared = 0; for (let i = 1; i <= 20; i++) if (conquered(i)) nCleared++;
    ctx.fillStyle = '#6d2a1c'; ctx.font = `800 ${Math.round(14 * s)}px ${_font}`;
    ctx.fillText('大汗军报', cx, cardY + 24 * s);
    ctx.fillStyle = '#3f2e1c'; ctx.font = `600 ${Math.round(11.5 * s)}px ${_font}`;
    ctx.fillText('已平定版图  ' + nCleared + ' / 20', cx, cardY + 50 * s);
    ctx.fillText('当前推进  第 ' + nodeId + ' 关 · ' + DisplayName('node_' + String(nodeId).padStart(2, '0')), cx, cardY + 72 * s);
    ctx.font = `500 ${Math.round(10.5 * s)}px ${_font}`; ctx.fillStyle = '#6a5438';
    ctx.fillText('全 9 兵种 · 18 转职 · 13 名将 · 26 敌军 · 7 首领', cx, cardY + 98 * s);
    ctx.fillText('布防 → 升级转职 → 名将大招 → 三星通关', cx, cardY + 118 * s);

    const bw = Math.min(W - 48 * s, 260 * s);
    const by = cardY + cardH + 34 * s;
    btn(ctx, cx - bw / 2, by, bw, 56 * s, '继续征程 · 第 ' + Math.min(20, nodeId) + ' 关', { kind: 'red', size: 18 * s, weight: 800, action: 'menu-play', r: 14 });
    btn(ctx, cx - bw / 2, by + 68 * s, bw, 46 * s, '汗国舆图 · 选择关卡', { kind: 'gold', size: 14 * s, action: 'menu-map', r: 12 });
    ctx.fillStyle = 'rgba(255,233,184,0.6)'; ctx.font = `500 ${Math.round(10 * s)}px ${_font}`;
    ctx.fillText('点按操作 · 无复杂手势 · 进度自动保存', cx, by + 132 * s);
  }

  function drawMap(ctx, W, H, regions) {
    ctx.globalAlpha = 1; ctx.fillStyle = '#e8d7b4';
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgba(232,215,180,0.97)'); g.addColorStop(1, 'rgba(199,176,132,0.97)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const top = regions.safe.top + 10 * s;
    btn(ctx, regions.safe.left + 2, top, 52 * s, 42 * s, '‹ 返回', { kind: 'dark', size: 12 * s, action: 'map-back', r: 10 });
    textFit(ctx, '汗国舆图 · 点按选择关卡', W / 2, top + 18 * s, W - 150 * s, 18 * s, 800, '#3a2412');
    const startY = top + 62 * s;
    const cols = 4, gap = 6 * s;
    const gw = (W - 20 * s - gap * (cols - 1)) / cols;
    const gh = Math.min(86 * s, (H - startY - 30 * s) / 5 - gap);
    for (let n = 1; n <= 20; n++) {
      const idx = n - 1, col = idx % cols, row = Math.floor(idx / cols);
      const x = 10 * s + col * (gw + gap), y = startY + row * (gh + gap);
      const un = unlocked(n), c = conquered(n), st = starsOf(n), sel = n === nodeId;
      ctx.save();
      ctx.fillStyle = un ? (c ? '#f3e3bd' : '#f6ecd6') : 'rgba(150,135,110,0.45)';
      roundRect(ctx, x, y, gw, gh, 9); ctx.fill();
      ctx.strokeStyle = c ? '#b8862e' : un ? '#8a6c42' : 'rgba(90,70,45,0.4)';
      ctx.lineWidth = c ? 2.2 : 1.4; roundRect(ctx, x, y, gw, gh, 9); ctx.stroke();
      if (sel) { ctx.strokeStyle = 'rgba(196,62,43,0.8)'; ctx.lineWidth = 2; roundRect(ctx, x - 2, y - 2, gw + 4, gh + 4, 11); ctx.stroke(); }
      ctx.fillStyle = c ? '#8c2d1e' : (un ? '#3a2412' : '#7a6a50');
      ctx.font = `800 ${Math.round(11 * s)}px ${_font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('第' + n + '关', x + gw / 2, y + 15 * s);
      const nm = DisplayName('node_' + String(n).padStart(2, '0'));
      ctx.font = `600 ${Math.round(10 * s)}px ${_font}`; ctx.fillStyle = un ? '#3a2412' : '#7a6a50';
      ctx.fillText(nm.length > 7 ? nm.slice(0, 7) : nm, x + gw / 2, y + 34 * s);
      ctx.font = `600 ${Math.round(9 * s)}px ${_font}`;
      ctx.fillStyle = c ? '#b8862e' : '#6a5438';
      ctx.fillText(c ? '★'.repeat(st) + '☆'.repeat(3 - st) : (un ? '可挑战' : '未解锁'), x + gw / 2, y + 54 * s);
      ctx.font = `500 ${Math.round(8 * s)}px ${_font}`; ctx.fillStyle = '#6a5438';
      const mp = MAPS[nodeById[n].map];
      ctx.fillText(ENV_INFO[mp.env].name, x + gw / 2, y + 69 * s);
      ctx.restore();
      if (un) hitAreas.push({ x, y, w: gw, h: gh, action: 'node', n });
    }
  }

  function boardGeom(W, H, regions, bossActive) {
    const q = Math.max(0.82, Math.min(1.22, W / 390));
    const safeT = regions.safe.top, safeB = regions.safe.bottom;
    const by = safeT + (bossActive ? 88 : 56) * q;
    const panelH = 178 * q, panelBottom = safeB - 2 * q, panelTop = panelBottom - panelH;
    const heroTop = panelTop - 62 * q;
    let tile = (W - 12 * q) / 16;
    const availH = Math.max(84 * q, heroTop - 8 * q - by);
    tile = Math.min(tile, availH / 9);
    const bw = tile * 16, bh = tile * 9;
    const bx = (W - bw) / 2;
    return { q, bw, bh, bx, by, tile, heroTop, panelTop, panelBottom, panelH };
  }

  function drawBattle(ctx, W, H, regions, time) {
    const e = engine;
    const q = Math.max(0.82, Math.min(1.22, W / 390));
    s = q;
    ctx.globalAlpha = 1; ctx.fillStyle = '#1a110a';
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, 'rgba(26,17,10,0.92)'); bg.addColorStop(0.55, 'rgba(32,21,12,0.86)'); bg.addColorStop(1, 'rgba(16,10,6,0.96)');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    const safeL = regions.safe.left, safeR = regions.safe.right, safeT = regions.safe.top, safeB = regions.safe.bottom;
    const topY = safeT + 4 * q;
    const bosses = e.enemies.filter(en => en.alive && en.isBoss);
    const bossActive = bosses.length > 0;
    // 顶栏
    btn(ctx, safeL + 2, topY, 44 * q, 44 * q, paused ? '▶' : 'Ⅱ', { kind: 'dark', size: 16 * q, action: 'pause-toggle', r: 11 });
    const statY = topY + 5 * q, statH = 34 * q;
    chip(ctx, safeL + 52 * q, statY, 78 * q, statH, '帐 ' + e.tentHp + '/20', e.tentHp <= 5 ? '#ff9a8a' : '#ffe9b8');
    chip(ctx, safeL + 136 * q, statY, 86 * q, statH, '金 ' + Math.floor(e.gold), '#ffd97a');
    chip(ctx, safeL + 228 * q, statY, 86 * q, statH, (e.isEndless ? '第' + Math.max(1, e.wave) + '波' : '波 ' + Math.max(1, e.wave) + '/' + e.waveNode.totalWaves), '#ffe9b8');
    btn(ctx, safeR - 46 * q, topY, 44 * q, 44 * q, e.speed + '×', { kind: 'gold', size: 14 * q, action: 'speed', r: 11 });
    const envIcon = ENV_INFO[MAPS[e.mapId].env].icon;
    // 首领血条
    if (bossActive) {
      const b = bosses[0];
      const by0 = topY + 48 * q;
      const bw = Math.min(W - 24 * q, 330 * q), bx0 = (W - bw) / 2;
      ctx.fillStyle = 'rgba(40,12,10,0.88)'; roundRect(ctx, bx0, by0, bw, 26 * q, 8); ctx.fill();
      ctx.strokeStyle = '#b02a1a'; ctx.lineWidth = 1.2; roundRect(ctx, bx0, by0, bw, 26 * q, 8); ctx.stroke();
      const hpw = (bw - 10 * q) * clamp(b.hp / b.maxHp, 0, 1);
      ctx.fillStyle = '#d94e2a'; ctx.fillRect(bx0 + 5 * q, by0 + 12 * q, hpw, 9 * q);
      if (b.maxShield > 0) { ctx.fillStyle = '#7fd6ff'; ctx.fillRect(bx0 + 5 * q, by0 + 12 * q, (bw - 10 * q) * clamp(b.shield / b.maxShield, 0, 1), 3.5 * q); }
      textFit(ctx, DisplayName(b.nameId || b.defId, '首领') + (b.phase > 1 ? ' · 阶段' + b.phase : ''), bx0 + 8 * q, by0 + 6 * q, bw - 16 * q, 10.5 * q, 800, '#ffe1c8', 'left');
    }
    // 战场棋盘
    const G = boardGeom(W, H, regions, bossActive);
    const { bw, bh, bx, by, tile } = G;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3;
    ctx.fillStyle = '#e4d2ad'; roundRect(ctx, bx, by, bw, bh, 8); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#8a6c42'; ctx.lineWidth = 2; roundRect(ctx, bx, by, bw, bh, 8); ctx.stroke();
    const map = e.map;
    const cell = (gx, gy) => ({ x: bx + gx * tile, y: by + gy * tile });
    const world = (wx, wy) => ({ x: bx + wx * tile, y: by + wy * tile });
    // 地形
    ctx.save();
    roundRect(ctx, bx + 2, by + 2, bw - 4, bh - 4, 7); ctx.clip();
    ctx.fillStyle = '#ead9b8'; ctx.fillRect(bx, by, bw, bh);
    for (let gy = 0; gy < 9; gy++) {
      for (let gx = 0; gx < 16; gx++) {
        const ch = map.ascii[gy][gx];
        const px = bx + gx * tile, py = by + gy * tile;
        if (ch === '#') { ctx.fillStyle = 'rgba(183,155,110,0.28)'; ctx.fillRect(px, py, tile, tile); }
        else if (ch === 'W') { ctx.fillStyle = e.iceFrozen && map.env === 'ice_river' ? '#A9D2E2' : '#5b8294'; ctx.fillRect(px, py, tile, tile); }
        else if (ch === '=') {
          if (map.env === 'ice_river') { ctx.fillStyle = e.iceFrozen ? '#c6e8f3' : '#86a9ba'; ctx.fillRect(px + 1, py + 1, tile - 2, tile - 2); }
          else { ctx.fillStyle = e.wallIntact ? '#8a7a66' : '#6f665b'; ctx.fillRect(px + 1, py + 1, tile - 2, tile - 2); ctx.strokeStyle = '#5a4f42'; ctx.lineWidth = 1; ctx.strokeRect(px + 2, py + 2, tile - 4, tile - 4); }
        } else if (ch === '.' || ch === 'S' || ch === 'E') {
          ctx.fillStyle = ch === 'E' ? '#d0ad76' : '#c9ad7d';
          ctx.fillRect(px + 0.8, py + 0.8, tile - 1.6, tile - 1.6);
          if (ch === 'S') { ctx.fillStyle = '#b03a2e'; ctx.beginPath(); ctx.arc(px + tile / 2, py + tile / 2, tile * 0.28, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#fff3d6'; ctx.font = `700 ${Math.round(tile * 0.42)}px ${_font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('关', px + tile / 2, py + tile / 2 + 0.5); }
          else if (ch === 'E') { ctx.fillStyle = '#8c2d2d'; ctx.beginPath(); ctx.moveTo(px + tile * 0.2, py + tile * 0.78); ctx.lineTo(px + tile / 2, py + tile * 0.2); ctx.lineTo(px + tile * 0.8, py + tile * 0.78); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#fff3d6'; ctx.font = `700 ${Math.round(tile * 0.34)}px ${_font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('帐', px + tile / 2, py + tile * 0.62); }
        } else if (ch === 'T' || ch === 'H' || ch === 'M' || ch === 'B') {
          const cx0 = px + tile / 2, cy0 = py + tile / 2;
          ctx.strokeStyle = ch === 'B' ? '#7E5A3C' : ch === 'M' ? '#2D8A6E' : ch === 'H' ? '#C9972E' : '#8a7a60';
          ctx.fillStyle = ch === 'B' ? 'rgba(126,90,60,0.25)' : ch === 'M' ? 'rgba(45,138,110,0.16)' : ch === 'H' ? 'rgba(201,151,46,0.2)' : 'rgba(255,247,225,0.35)';
          ctx.lineWidth = 1.4;
          if (ch === 'B') { ctx.fillRect(cx0 - tile * 0.34, cy0 - tile * 0.34, tile * 0.68, tile * 0.68); ctx.strokeRect(cx0 - tile * 0.34, cy0 - tile * 0.34, tile * 0.68, tile * 0.68); }
          else if (ch === 'H') { ctx.beginPath(); ctx.moveTo(cx0, cy0 - tile * 0.38); ctx.lineTo(cx0 + tile * 0.38, cy0); ctx.lineTo(cx0, cy0 + tile * 0.38); ctx.lineTo(cx0 - tile * 0.38, cy0); ctx.closePath(); ctx.fill(); ctx.stroke(); }
          else { ctx.beginPath(); ctx.arc(cx0, cy0, tile * 0.34, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
          ctx.fillStyle = 'rgba(60,42,24,0.72)'; ctx.font = `700 ${Math.round(tile * 0.38)}px ${_font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(ch, cx0, cy0 + 0.5);
        }
      }
    }
    // 高亮可建造/迁徙基座
    if (buildMode || moveMode) {
      for (const sl of e.slots) {
        if (e.towers.some(o => !o.dead && o.x === sl.x && o.y === sl.y)) continue;
        let ok = false;
        if (buildMode) ok = e.canBuildOnSlot(sl, buildMode);
        if (moveMode && selectedTowerUid) ok = (sl.type === 'T' || sl.type === 'M') && e.canMoveTower(e.towerMap[selectedTowerUid], sl.x, sl.y).ok;
        if (ok) {
          const c0 = cell(sl.x, sl.y);
          const a = 0.55 + 0.35 * Math.sin(time * 5);
          ctx.strokeStyle = `rgba(255,225,120,${a})`; ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.arc(c0.x + tile / 2, c0.y + tile / 2, tile * 0.4, 0, Math.PI * 2); ctx.stroke();
        }
      }
    }
    // 地面持续区
    for (const z of e.zones) {
      const p = world(z.x, z.y); const r = z.radius * tile;
      ctx.fillStyle = z.kind === 'poison' ? 'rgba(123,201,80,0.22)' : z.kind === 'naphtha' ? 'rgba(255,107,26,0.24)' : 'rgba(232,93,42,0.18)';
      ctx.strokeStyle = z.kind === 'poison' ? 'rgba(123,201,80,0.8)' : 'rgba(255,150,50,0.85)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    for (const z of e.heroZones) {
      const p = world(z.x, z.y); const r = z.radius * tile;
      ctx.fillStyle = z.kind === 'icewall' ? 'rgba(169,210,226,0.38)' : z.kind === 'fire' ? 'rgba(255,107,26,0.22)' : 'rgba(110,231,183,0.18)';
      ctx.strokeStyle = z.kind === 'icewall' ? '#ffffff' : z.kind === 'fire' ? '#ffb347' : '#6ee7b7'; ctx.lineWidth = z.kind === 'icewall' ? 2.2 : 1.5;
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    for (const d of e.decoys) {
      if (!d.alive) continue;
      const p = world(d.x, d.y);
      ctx.strokeStyle = 'rgba(255,209,102,0.85)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(p.x, p.y, d.radius * tile, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#f2c14e'; ctx.beginPath(); ctx.moveTo(p.x, p.y - tile * 0.42); ctx.lineTo(p.x + tile * 0.35, p.y + tile * 0.25); ctx.lineTo(p.x - tile * 0.35, p.y + tile * 0.25); ctx.closePath(); ctx.fill();
    }
    // 导弹/特效
    for (const f of fx) {
      const k = clamp(f.t / f.dur, 0, 1);
      if (f.kind === 'ring') {
        const p = world(f.x, f.y);
        ctx.strokeStyle = f.ult ? (k < 0.8 ? 'rgba(255,209,102,0.9)' : 'rgba(255,209,102,0)') : `rgba(255,180,90,${0.8 * (1 - k)})`;
        ctx.lineWidth = f.ult ? 3 : 2;
        ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1, f.r * tile * (0.4 + k * 0.7)), 0, Math.PI * 2); ctx.stroke();
      } else if (f.kind === 'shot') {
        const a = world(f.x0, f.y0), b = world(f.x1, f.y1);
        ctx.save(); ctx.globalAlpha = 1 - k * 0.7;
        ctx.strokeStyle = f.dmgType === 'alchemy' || f.dmgType === 'hybrid' ? '#9be15d' : f.dmgType === 'true' ? '#ffb347' : '#ffe9b0';
        ctx.lineWidth = 1.7; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        ctx.fillStyle = ctx.strokeStyle; ctx.beginPath(); ctx.arc(b.x, b.y, 2.2, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      } else if (f.kind === 'burst') {
        const p = world(f.x, f.y);
        ctx.save(); ctx.globalAlpha = 1 - k;
        ctx.strokeStyle = f.boss ? '#FFD166' : '#fff0c8'; ctx.lineWidth = f.boss ? 2.5 : 1.4;
        ctx.beginPath(); ctx.arc(p.x, p.y, (f.boss ? 24 : 9) * (0.4 + k), 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      } else if (f.kind === 'dmg') {
        const p = world(f.x, f.y);
        ctx.save(); ctx.globalAlpha = 1 - k * 0.85;
        const size = Math.max(9, (f.crit ? 12 : 9) * q);
        ctx.font = `800 ${Math.round(size)}px ${_font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(30,20,12,0.85)'; ctx.strokeText(f.text, p.x, p.y - tile * 0.4 - k * 18 * q);
        ctx.fillStyle = f.crit ? '#ffd166' : '#fff2d8'; ctx.fillText(f.text, p.x, p.y - tile * 0.4 - k * 18 * q);
        ctx.restore();
      } else if (f.kind === 'leak') {
        const p = world(f.x, f.y);
        ctx.strokeStyle = `rgba(230,60,40,${1 - k})`; ctx.lineWidth = 2;
        ctx.strokeRect(p.x - 10 * q, p.y - 10 * q, 20 * q, 20 * q);
      }
    }
    // 召唤物
    for (const su of e.summons) {
      if (!su.alive) continue;
      const p = world(su.x, su.y);
      ctx.fillStyle = su.isRum ? '#3C8C7E' : su.defId === 'mahout_elephant' ? '#8A6A3A' : su.defId === 'ram' ? '#7E5A3C' : '#8A99A8';
      ctx.beginPath(); ctx.arc(p.x, p.y, tile * 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#f6ecd4'; ctx.lineWidth = 1.2; ctx.stroke();
      const hpR = clamp(su.hp / su.maxHp, 0, 1);
      ctx.fillStyle = 'rgba(20,16,12,0.7)'; ctx.fillRect(p.x - 9 * q, p.y - tile * 0.5, 18 * q, 3.5 * q);
      ctx.fillStyle = '#4ad66d'; ctx.fillRect(p.x - 9 * q, p.y - tile * 0.5, 18 * q * hpR, 3.5 * q);
    }
    // 防御塔棋子
    for (const t of e.towers) {
      if (t.dead) continue;
      const p = cell(t.x, t.y);
      const cx0 = p.x + tile / 2, cy0 = p.y + tile / 2;
      const base = t.baseId === 'beacon_tower' || t.baseId === 'rum_vassal_camp' ? (t.baseId === 'beacon_tower' ? 'special' : 'special') : (towerById[t.baseId] ? towerById[t.baseId].faction : 'yuan');
      const col = FACTION_COLOR[base] || '#7E5A3C';
      const sel = t.uid === selectedTowerUid;
      ctx.save();
      if (sel || (moveMode && sel)) { ctx.shadowColor = '#ffd166'; ctx.shadowBlur = 10; }
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(cx0, cy0, tile * 0.36, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0; ctx.lineWidth = 2; ctx.strokeStyle = t.level >= 4 ? '#f2c14e' : '#f6ecd4'; ctx.stroke();
      if (sel) { ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx0, cy0, tile * 0.47, 0, Math.PI * 2); ctx.stroke(); }
      ctx.fillStyle = t.frozen > 0 ? 'rgba(90,160,210,0.55)' : '#fff3d6';
      ctx.font = `800 ${Math.round(tile * 0.46)}px ${_font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const bspec = t.level >= 4 && t.branch && towerById[t.baseId] ? towerById[t.baseId].branches[t.branch] : null;
      const glyph = t.baseId === 'beacon_tower' ? '烽' : t.baseId === 'rum_vassal_camp' ? '盟' : SHORT_TOWER[t.baseId] || '塔';
      ctx.fillText(glyph, cx0, cy0 + 0.5);
      // 等级点
      for (let k = 0; k < t.level; k++) {
        ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(cx0 - (Math.min(t.level, 6) - 1) * 2.6 * q + k * 5.2 * q, cy0 + tile * 0.44, 1.8 * q, 0, Math.PI * 2); ctx.fill();
      }
      if (t.frozen > 0) { ctx.fillStyle = '#bfe9ff'; ctx.beginPath(); ctx.arc(cx0 + tile * 0.3, cy0 - tile * 0.3, tile * 0.16, 0, Math.PI * 2); ctx.fill(); }
      const hero = e.heroOnTower(t);
      if (hero) {
        const hr = RARITY_COLOR[heroById[hero.heroId].rarity] || '#6FA8DC';
        ctx.fillStyle = '#2b2118'; ctx.beginPath(); ctx.arc(cx0 + tile * 0.32, cy0 - tile * 0.32, tile * 0.28, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = hr; ctx.lineWidth = 1.8; ctx.stroke();
        ctx.fillStyle = hr; ctx.font = `800 ${Math.round(tile * 0.3)}px ${_font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(DisplayName(hero.heroId, '将').slice(-1), cx0 + tile * 0.32, cy0 - tile * 0.32 + 0.5);
      }
      ctx.restore();
      const tw = tile * 0.56 + 2;
      hitAreas.push({ x: cx0 - tw / 2, y: cy0 - tw / 2, w: tw, h: tw, action: 'tile', tile: { x: t.x, y: t.y } });
    }
    // 敌人棋子
    for (const en of e.enemies) {
      if (!en.alive) continue;
      const p = world(en.x, en.y);
      const isBoss = en.isBoss, giant = en.tags.includes('giant_beast');
      const rad = (isBoss ? 0.42 : giant ? 0.3 : 0.2) * tile;
      const stealthed = e.isStealthed(en);
      ctx.save();
      ctx.globalAlpha = stealthed ? 0.42 : 1;
      let col = '#6a4a30';
      if (isBoss) col = '#8C2D2D';
      else if (en.tags.includes('giant_beast')) col = '#8C2D2D';
      else if (en.tags.includes('heavy_armor')) col = '#3A3D42';
      else if (en.tags.includes('fast_raider')) col = '#D4A13B';
      else if (en.tags.includes('shield_wall')) col = '#4a789e';
      else if (en.tags.includes('stealth_ambush')) col = '#5a4a6a';
      else if (en.tags.includes('flying_naval')) col = '#2f6f8f';
      else if (en.tags.includes('ranged_slinger')) col = '#7a5c3a';
      else if (en.tags.includes('purify_support')) col = '#b8862e';
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(p.x, p.y, rad, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = isBoss ? 2.2 : 1.4;
      ctx.strokeStyle = isBoss ? '#ffd166' : (en.shield > 0 ? '#7fd6ff' : '#2b2118'); ctx.stroke();
      if (en.shield > 0) { ctx.strokeStyle = 'rgba(127,214,255,0.8)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(p.x, p.y, rad + 2.5 * q, 0, Math.PI * 2); ctx.stroke(); }
      if (isBoss) { ctx.fillStyle = '#ffd166'; ctx.font = `800 ${Math.round(tile * 0.38)}px ${_font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('♛', p.x, p.y + 0.5); }
      else if (giant) { ctx.fillStyle = '#ffe9b8'; ctx.font = `800 ${Math.round(tile * 0.34)}px ${_font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('巨', p.x, p.y + 0.5); }
      // HP 条与状态
      const barW = Math.max(20, rad * 2.1), barY = p.y - rad - 9 * q;
      ctx.fillStyle = 'rgba(20,14,10,0.78)'; ctx.fillRect(p.x - barW / 2 - 0.6, barY - 0.6, barW + 1.2, 5 * q);
      ctx.fillStyle = isBoss ? '#ff7a55' : giant ? '#e05a3a' : '#d94e2a';
      ctx.fillRect(p.x - barW / 2, barY, barW * clamp(en.hp / en.maxHp, 0, 1), 3.8 * q);
      if (en.maxShield > 0 && en.shield > 0) { ctx.fillStyle = '#7fd6ff'; ctx.fillRect(p.x - barW / 2, barY - 2.6 * q, barW * clamp(en.shield / en.maxShield, 0, 1), 2 * q); }
      // 状态简标（最多两个）
      const chips = [];
      if (en.st.stun > 0) chips.push('晕');
      if (en.st.fear > 0) chips.push('恐');
      if (en.st.burn.length) chips.push('灼');
      if (en.st.slow.length) chips.push('缓');
      if (en.st.armorPctList.length || en.st.armorFlatList.length) chips.push('破');
      if (en.st.vuln.length || en.st.shieldBreakVuln > 0) chips.push('易');
      if (chips.length) {
        ctx.fillStyle = '#ffd93d'; ctx.font = `700 ${Math.round(7.5 * q)}px ${_font}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillText(chips.slice(0, 2).join(''), p.x + rad + 2 * q, barY + 2 * q);
      }
      ctx.restore();
    }
    // 冰冻/冰河提示
    if (e.map.env === 'sandstorm' && (e.time < e.sandActiveUntil || (e.sandNextAt - e.time < 3 && e.sandNextAt > e.time))) {
      ctx.fillStyle = 'rgba(201,151,76,0.10)'; ctx.fillRect(bx, by, bw, bh);
    }
    ctx.restore(); // clip
    // 羁绊提示与开波按钮（棋盘下方中部）
    const stageTop = by + bh + 8 * q;
    const heroTop = G.heroTop;
    // 激活羁绊
    const actSyn = SYNERGY_LIST.filter(sy => e.hasSynergy(sy.id));
    if (actSyn.length) {
      const txt = actSyn.map(sy => sy.name).join(' · ');
      textFit(ctx, '羁绊：' + txt, W / 2, stageTop + 12 * q, bw - 10 * q, 10.5 * q, 700, '#ffd97a');
    } else {
      textFit(ctx, '凑齐骑射3座 / 投石2+炼金1 / 召唤2+王庭 等可激活羁绊', W / 2, stageTop + 12 * q, bw - 10 * q, 9.5 * q, 500, 'rgba(255,233,184,0.64)');
    }
    if (e.phase === 'prep') {
      const btnW = Math.min(bw * 0.62, 210 * q), btnH = 46 * q;
      const ctaY = Math.min(heroTop - btnH - 8 * q, stageTop + 34 * q);
      const bonus = Math.floor(Math.max(0, e.prepRemain) * BASE.earlyWaveBonusPerSec);
      const label = (e.wave === 0 ? '开战' : '下一波 ' + (e.wave + 1)) + (e.prepRemain > 0 && e.prepRemain < 500 ? ' · 提前 +' + bonus + '金' : '');
      btn(ctx, W / 2 - btnW / 2, ctaY, btnW, btnH, label, { kind: 'gold', size: 15 * q, weight: 800, action: 'start-wave', r: 16 });
    } else {
      const alive = e.enemies.filter(en => en.alive).length;
      textFit(ctx, '战斗中 · 场上敌军 ' + alive + ' · 点塔可升级/转职/迁徙', W / 2, stageTop + 34 * q, bw - 10 * q, 10.5 * q, 600, '#ffe9b8');
    }
    // 名字大招条
    const heroH = 56 * q;
    const heroBarTop = G.heroTop;
    const hCount = e.heroes.length;
    const slotW = Math.min(64 * q, (bw - 16 * q) / Math.max(2, hCount));
    for (let i = 0; i < hCount; i++) {
      const h = e.heroes[i];
      const hx = safeL + 6 * q + i * (slotW + 8 * q);
      const hy = heroBarTop;
      const r = Math.min(24 * q, slotW * 0.36);
      const cx0 = hx + slotW / 2, cy0 = hy + r + 2 * q;
      const rarity = heroById[h.heroId].rarity;
      const ready = h.cd <= 0 && h.towerUid;
      ctx.save();
      if (ready) { ctx.shadowColor = '#ffd166'; ctx.shadowBlur = 10; }
      ctx.fillStyle = '#2b2118'; ctx.beginPath(); ctx.arc(cx0, cy0, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = RARITY_COLOR[rarity] || '#6FA8DC'; ctx.lineWidth = 2.4; ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = ready ? '#fff3d6' : 'rgba(255,243,214,0.55)';
      ctx.font = `800 ${Math.round(r * 0.86)}px ${_font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(DisplayName(h.heroId, '将').slice(-1), cx0, cy0 + 0.5);
      if (h.cd > 0) {
        ctx.fillStyle = 'rgba(16,10,6,0.74)'; ctx.beginPath(); ctx.arc(cx0, cy0, r - 1, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = `800 ${Math.round(r * 0.62)}px ${_font}`;
        ctx.fillText(Math.ceil(h.cd) + '', cx0, cy0 + 0.5);
      }
      textFit(ctx, DisplayName(h.heroId, '名将').split('·').pop().slice(0, 3), cx0, cy0 + r + 8 * q, slotW + 4 * q, 9 * q, 700, '#ffe9b8');
      ctx.restore();
      hitAreas.push({ x: hx, y: hy, w: slotW, h: heroH, action: 'hero', hero: h.heroId });
    }
    // 自动大招开关
    btn(ctx, safeR - 92 * q, heroBarTop + 8 * q, 84 * q, 34 * q, '自动大招 ' + (e.autoUlt ? '开' : '关'), { kind: e.autoUlt ? 'teal' : 'dark', size: 10.5 * q, action: 'auto-toggle', r: 9 });
    // 底栏面板
    const panelH = G.panelH;
    const panelBottom = G.panelBottom;
    const panelTop = G.panelTop;
    const panelL = Math.max(safeL, 4 * q), panelW = Math.min(W - 2 * panelL, 400 * q);
    const panelX = (W - panelW) / 2;
    ctx.save();
    ctx.fillStyle = 'rgba(244,232,206,0.98)'; roundRect(ctx, panelX, panelTop, panelW, panelH, 14); ctx.fill();
    ctx.strokeStyle = '#8a6c42'; ctx.lineWidth = 2; roundRect(ctx, panelX, panelTop, panelW, panelH, 14); ctx.stroke();
    const selT = selectedTowerUid ? e.towerMap[selectedTowerUid] : null;
    if (selT && !selT.dead) {
      drawTowerPanel(ctx, selT, panelX, panelTop, panelW, panelH, q, e);
    } else {
      selectedTowerUid = null;
      const headY = panelTop + 13 * q;
      textFit(ctx, buildMode ? '布防：点选发光基座建造' : (moveMode ? '迁徙：点选发光空位' : '布防建塔 · 点选兵种再点基座'), panelX + 10 * q, headY, panelW - 112 * q, 11 * q, 800, '#8c2d1e', 'left');
      textFit(ctx, '金 ' + Math.floor(e.gold), panelX + panelW - 10 * q, headY, 80 * q, 11.5 * q, 800, '#3a2412', 'right');
      let defs = e.unlockedBaseTowers().filter(id => id !== 'rum_vassal_camp');
      if (e.slots.some(sl => sl.type === 'B')) defs.push('beacon_tower');
      if (e.meta.rumUnlocked) defs.push('rum_vassal_camp');
      const cols = 6, gap = 4 * q;
      const cw = (panelW - 12 * q - gap * (cols - 1)) / cols;
      const chH = (panelH - 34 * q - gap) / 2;
      const startX = panelX + 6 * q, startY = panelTop + 26 * q;
      defs.forEach((def, i) => {
        const col = i % cols, row = Math.floor(i / cols);
        if (row > 1) return;
        const x = startX + col * (cw + gap), y = startY + row * (chH + gap);
        const cost = e.buildCost(def);
        const on = buildMode === def;
        ctx.fillStyle = on ? '#fff2d2' : '#ecd9b5';
        roundRect(ctx, x, y, cw, chH, 7); ctx.fill();
        ctx.strokeStyle = on ? '#c43e2b' : '#9a7b4d'; ctx.lineWidth = on ? 2 : 1.1; roundRect(ctx, x, y, cw, chH, 7); ctx.stroke();
        const fcol = def === 'beacon_tower' ? '#7E5A3C' : def === 'rum_vassal_camp' ? '#3C8C7E' : FACTION_COLOR[towerById[def].faction] || '#7E5A3C';
        ctx.fillStyle = fcol; ctx.beginPath(); ctx.arc(x + cw / 2, y + chH * 0.34, Math.min(cw, chH) * 0.24, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = on ? '#c43e2b' : '#f6ecd4'; ctx.lineWidth = 1.2; ctx.stroke();
        ctx.fillStyle = '#fff3d6'; ctx.font = `800 ${Math.round(Math.min(cw, chH) * 0.28)}px ${_font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(SHORT_TOWER[def], x + cw / 2, y + chH * 0.35);
        textFit(ctx, SHORT_BTN[def], x + cw / 2, y + chH * 0.7, cw - 4, 9.5 * q, 700, '#3a2412');
        textFit(ctx, cost + '金', x + cw / 2, y + chH * 0.88, cw - 4, 9 * q, 700, e.gold >= cost ? '#8c2d1e' : '#a09078');
        hitAreas.push({ x, y, w: cw, h: chH, action: 'build-select', def });
      });
    }
    ctx.restore();
    // 棋盘点击热区（在 UI 之下：先加入先，pick last=>UI优先；需要先注册棋盘再注册按钮？我们先后加了 board tiles? board tiles added in tower loop before bottom UI so last picks UI.）
  }

  function drawTowerPanel(ctx, t, px, py, pw, ph, q, e) {
    const name = t.level >= 4 && t.branch && towerById[t.baseId] ? DisplayName(towerById[t.baseId].branches[t.branch].id, '') : DisplayName(t.baseId, BTN_NAMES[t.baseId] || '');
    btn(ctx, px + pw - 38 * q, py + 4 * q, 34 * q, 32 * q, '✕', { kind: 'dark', size: 12 * q, action: 'close-panel', r: 8 });
    textFit(ctx, name + ' Lv.' + t.level + (t.branch ? '·' + t.branch : ''), px + 10 * q, py + 16 * q, pw - 58 * q, 14 * q, 800, '#3a2412', 'left');
    const gold = Math.floor(e.gold);
    const st = e.getTowerStats(t, true);
    textFit(ctx, '伤害' + Math.round(st.dmg * st.dmgMult) + ' · 射速' + (st.interval ? (1 / st.interval).toFixed(2) : '-') + '/s · 射程' + st.range.toFixed(1) + ' · 目标:' + (ROLE_GLYPH[t.targetSelector] || '前'), px + 10 * q, py + 36 * q, pw - 20 * q, 10 * q, 600, '#5a4528', 'left');
    const heroOn = e.heroOnTower(t);
    const isBaseSix = t.baseId !== 'beacon_tower' && t.baseId !== 'rum_vassal_camp';
    const maxLv = t.baseId === 'beacon_tower' ? 2 : t.baseId === 'rum_vassal_camp' ? 3 : 6;
    const actions = [];
    if (isBaseSix && t.level === 3) {
      const cost = e.upgradeCost(t, 4);
      actions.push({ label: 'A ' + (towerById[t.baseId].branches.A ? DisplayName(towerById[t.baseId].branches.A.id, '分支A') : '分支A') + ' ' + cost + '金', action: 'branch', br: 'A', kind: 'red', dis: gold < cost, weight: 'left' });
      actions.push({ label: 'B ' + (towerById[t.baseId].branches.B ? DisplayName(towerById[t.baseId].branches.B.id, '分支B') : '分支B') + ' ' + cost + '金', action: 'branch', br: 'B', kind: 'teal', dis: gold < cost, weight: 'left' });
    } else {
      if (t.level < maxLv) {
        const c = e.upgradeCost(t, t.level + 1);
        actions.push({ label: '升级 Lv' + (t.level + 1) + ' · ' + c + '金', action: 'upgrade', kind: 'primary', dis: gold < c });
      } else actions.push({ label: '已满阶', action: 'none', kind: 'plain', dis: true });
      if (isBaseSix && t.level >= 4) actions.push({ label: '重修(返80%)', action: 'respec', kind: 'plain' });
    }
    actions.push({ label: '目标:' + (ROLE_GLYPH[t.targetSelector] || '前'), action: 'target', kind: 'plain' });
    if (st.mobile) actions.push({ label: t.relocateCd > 0 ? '迁徙 ' + Math.ceil(t.relocateCd) + 's' : '迁徙', action: 'move', kind: 'teal', dis: t.relocateCd > 0 });
    actions.push({ label: '撤除 +' + e.sellValue(t) + '金', action: 'sell', kind: 'red', dis: e.phase === 'combat' && e.currentWaveHasBoss() });
    const cols = actions.length > 4 ? 3 : 2;
    const gap = 5 * q;
    const aw = (pw - 14 * q - gap * (cols - 1)) / cols;
    const ah = 34 * q;
    const rows = Math.ceil(actions.length / cols);
    const totalH = rows * ah + (rows - 1) * gap;
    let y = py + ph - totalH - 8 * q;
    actions.forEach((a, i) => {
      const col = i % cols, row = Math.floor(i / cols);
      const x = px + 7 * q + col * (aw + gap);
      btn(ctx, x, y + row * (ah + gap), aw, ah, a.label, { kind: a.kind === 'primary' ? 'gold' : a.kind, size: 10 * q, action: a.action, br: a.br, disabled: a.dis, r: 8 });
    });
    if (heroOn) textFit(ctx, '驻守名将：' + DisplayName(heroOn.heroId, '') + '（点上方大招释放）', px + 10 * q, py + ph - totalH - 20 * q, pw - 20 * q, 9.5 * q, 600, '#1f6a56', 'left');
  }

  function drawPause(ctx, W, H) {
    ctx.fillStyle = 'rgba(12,8,5,0.72)'; ctx.fillRect(0, 0, W, H);
    const pw = Math.min(W - 44 * s, 300 * s), ph = 270 * s, px = (W - pw) / 2, py = (H - ph) / 2;
    ctx.fillStyle = '#f2e6c8'; roundRect(ctx, px, py, pw, ph, 14); ctx.fill();
    ctx.strokeStyle = '#8a6c42'; ctx.lineWidth = 2; roundRect(ctx, px, py, pw, ph, 14); ctx.stroke();
    textFit(ctx, '战斗暂停', W / 2, py + 28 * s, pw - 30, 18 * s, 800, '#3a2412');
    textFit(ctx, '第 ' + Math.max(1, engine.wave) + ' 波 · 大帐 ' + engine.tentHp + '/20 · 倍速 ' + engine.speed + '×', W / 2, py + 54 * s, pw - 24, 11 * s, 600, '#6a5438');
    const bw = pw - 40 * s, bx = px + 20 * s;
    btn(ctx, bx, py + 78 * s, bw, 46 * s, '继续战斗', { kind: 'red', size: 15 * s, action: 'pause-resume', r: 11 });
    btn(ctx, bx, py + 132 * s, bw, 42 * s, '重新开始本关', { kind: 'gold', size: 13 * s, action: 'pause-restart', r: 10 });
    btn(ctx, bx, py + 182 * s, bw, 42 * s, engine.isEndless ? '撤军结算' : '撤军返回', { kind: 'dark', size: 13 * s, action: 'pause-retreat', r: 10 });
    textFit(ctx, '进度自动保存于每波结束 · 无强制广告', W / 2, py + 246 * s, pw - 24, 9.5 * s, 500, '#6a5438');
  }

  function drawResult(ctx, W, H, regions) {
    ctx.fillStyle = 'rgba(12,8,5,0.78)'; ctx.fillRect(0, 0, W, H);
    const r = result || {};
    const win = r.stars > 0;
    const pw = Math.min(W - 32 * s, 330 * s), ph = 420 * s, px = (W - pw) / 2, py = Math.max(regions.safe.top + 20 * s, (H - ph) / 2);
    ctx.fillStyle = '#f6ecd6'; roundRect(ctx, px, py, pw, ph, 16); ctx.fill();
    ctx.strokeStyle = win ? '#f2c14e' : '#8c2d2d'; ctx.lineWidth = 2.6; roundRect(ctx, px, py, pw, ph, 16); ctx.stroke();
    textFit(ctx, DisplayName(win ? 'ui.result_victory' : 'ui.result_defeat', win ? '大捷' : '败退'), W / 2, py + 42 * s, pw - 30, 30 * s, 900, '#8c2d1e');
    textFit(ctx, '第 ' + nodeId + ' 关 · ' + DisplayName('node_' + String(nodeId).padStart(2, '0')), W / 2, py + 74 * s, pw - 24, 12 * s, 600, '#5a4528');
    const st = r.stars || 0;
    ctx.font = `800 ${Math.round(34 * s)}px ${_font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#e0a62a'; ctx.fillText('★'.repeat(st) + '☆'.repeat(3 - st), W / 2, py + 116 * s);
    const rows = [
      ['大帐生命', (r.tentHp || 0) + ' / 20'],
      ['漏怪', String(r.leaked || 0)],
      ['用时', Math.floor((r.duration || 0) / 60) + ':' + String(Math.floor((r.duration || 0) % 60)).padStart(2, '0')],
      ['击杀', String(r.kills || 0)],
      ['塔伤害', fmt(r.stats ? r.stats.towerDamage : 0)],
      ['名将伤害', fmt(r.stats ? r.stats.heroDamage : 0)],
    ];
    rows.forEach((row, i) => {
      const col = i % 2, rw = (pw - 36 * s) / 2, rx = px + 18 * s + col * rw, ry = py + 150 * s + Math.floor(i / 2) * 30 * s;
      ctx.fillStyle = 'rgba(43,33,24,0.07)'; roundRect(ctx, rx + 2, ry, rw - 4, 24 * s, 6); ctx.fill();
      textFit(ctx, row[0], rx + 8 * s, ry + 12 * s, rw * 0.5, 9.5 * s, 500, '#6a5438', 'left');
      textFit(ctx, row[1], rx + rw - 8 * s, ry + 12 * s, rw * 0.46, 11 * s, 800, '#3a2412', 'right');
    });
    textFit(ctx, win ? '版图已点亮，推进下一关可获得更多资源' : '升级兵种、转职二选一、搭配名将大招再来挑战', W / 2, py + 254 * s, pw - 30 * s, 10 * s, 500, '#6a5438');
    const bw = pw - 40 * s, bx = px + 20 * s;
    if (win && nodeId < 20) btn(ctx, bx, py + 278 * s, bw, 46 * s, '下一关 · 第 ' + (nodeId + 1) + ' 关', { kind: 'red', size: 15 * s, action: 'result-next', r: 11 });
    else btn(ctx, bx, py + 278 * s, bw, 46 * s, '返回舆图', { kind: 'red', size: 14 * s, action: 'result-map', r: 11 });
    btn(ctx, bx, py + 332 * s, (bw - 8 * s) / 2, 40 * s, '再战', { kind: 'gold', size: 12 * s, action: 'result-retry', r: 9 });
    btn(ctx, bx + (bw + 8 * s) / 2, py + 332 * s, (bw - 8 * s) / 2, 40 * s, win ? '返回舆图' : '大帐', { kind: 'gold', size: 12 * s, action: win ? 'result-map' : 'result-menu', r: 9 });
  }

  function draw(ctx, W_, H_, regions, time) {
    if (regions) { safe = regions.safe; }
    s = Math.max(0.82, Math.min(1.22, W_ / 390));
    W = W_; H = H_;
    hitAreas = [];
    if (mode === 'menu') drawMenu(ctx, W, H, regions);
    else if (mode === 'map') drawMap(ctx, W, H, regions);
    else if (mode === 'battle') {
      drawBattle(ctx, W, H, regions, time);
      if (paused) { drawPause(ctx, W, H); }
      if (banner) {
        const k = banner.t / banner.dur;
        const alpha = k < 0.15 ? k / 0.15 : (k > 0.72 ? (1 - k) / 0.28 : 1);
        ctx.save(); ctx.globalAlpha = clamp(alpha, 0, 1);
        const bw = Math.min(W - 30, 300 * s), bh = 44 * s, bx0 = (W - bw) / 2, by0 = H * 0.34;
        const kindColor = banner.kind === 'ult' ? '#ffd166' : banner.kind === 'boss' ? '#ff8a70' : '#ffe9b8';
        ctx.fillStyle = 'rgba(24,15,9,0.78)'; roundRect(ctx, bx0, by0, bw, bh, 10); ctx.fill();
        ctx.strokeStyle = kindColor; ctx.lineWidth = 1.6; roundRect(ctx, bx0, by0, bw, bh, 10); ctx.stroke();
        textFit(ctx, banner.text, W / 2, by0 + bh / 2, bw - 18, 17 * s, 800, kindColor);
        ctx.restore();
      }
      if (noticeT > 0) {
        ctx.save(); ctx.globalAlpha = Math.min(1, noticeT * 1.6);
        const nw = Math.min(W - 36, 300 * s), nh = 34 * s;
        ctx.fillStyle = 'rgba(24,15,9,0.86)'; roundRect(ctx, (W - nw) / 2, H * 0.42, nw, nh, 17); ctx.fill();
        ctx.strokeStyle = 'rgba(242,193,78,0.45)'; ctx.lineWidth = 1; roundRect(ctx, (W - nw) / 2, H * 0.42, nw, nh, 17); ctx.stroke();
        textFit(ctx, notice, W / 2, H * 0.42 + nh / 2, nw - 18, 11.5 * s, 700, '#ffe9b8');
        ctx.restore();
      }
    } else if (mode === 'result') drawResult(ctx, W, H, regions);
    // 棋盘点击层：在 tower 循环中已注册 tile hit，但若无塔的基座未注册；补充整块棋盘点按判定
    if (mode === 'battle' && engine && !paused) {
      const bosses = engine.enemies.filter(en => en.alive && en.isBoss);
      const G = boardGeom(W, H, regions, bosses.length > 0);
      // 只在没有其他按钮命中的位置加棋盘热区：通过 tile 命中特殊处理
      hitAreas.push({ x: G.bx, y: G.by, w: G.bw, h: G.bh, action: 'board-point' });
    }
  }

  // 将 board-point 转成 tile 并复用 tile 动作
  const origTap = tapAt;
  function tapPoint(x, y, regions, w, h) {
    // 优先按钮；如果命中的是棋盘，计算 tile
    for (let i = hitAreas.length - 1; i >= 0; i--) {
      const a = hitAreas[i];
      if (x >= a.x && x <= a.x + a.w && y >= a.y && y <= a.y + a.h) {
        if (a.action === 'board-point') {
          const bosses = engine ? engine.enemies.filter(en => en.alive && en.isBoss) : [];
          const G = boardGeom(W, H, regions, bosses.length > 0);
          const tile = { x: Math.floor((x - G.bx) / G.tile), y: Math.floor((y - G.by) / G.tile) };
          if (tile.x < 0 || tile.y < 0 || tile.x > 15 || tile.y > 8) return;
          handleAction('tile', { tile });
          return;
        }
        if (a.action === 'hero') { handleAction('hero', a); return; }
        handleAction(a.action, a);
        return;
      }
    }
  }

  return {
    resize(w, h, regions) { W = w || W; H = h || H; if (regions) safe = regions.safe; },
    draw,
    inputTap(x, y, regions, w, h) {
      safe = regions && regions.safe ? regions.safe : safe;
      if (mode === 'battle' && paused) {
        // 暂停层按钮只在最后绘制的 hitAreas 中，优先处理
        for (let i = hitAreas.length - 1; i >= 0; i--) {
          const a = hitAreas[i];
          if (a.action === 'pause-resume' || a.action === 'pause-restart' || a.action === 'pause-retreat') {
            if (x >= a.x && x <= a.x + a.w && y >= a.y && y <= a.y + a.h) { handleAction(a.action, a); return; }
          }
        }
        return;
      }
      tapPoint(x, y, regions, w, h);
    },
    update(dt) {
      _font = env.font();
      for (let i = hitAreas.length - 1; i >= 0; i--) { /* keep hitAreas from last draw */ }
      if (mode === 'battle' && engine) {
        // 事件转特效
        for (const ev of engine.events) {
          if (ev.seq != null && ev.seq > lastSeq) { lastSeq = ev.seq; onEvent(ev); }
        }
        if (banner) { banner.t += dt; if (banner.t >= banner.dur) banner = null; }
        if (noticeT > 0) noticeT -= dt;
        for (let i = fx.length - 1; i >= 0; i--) { fx[i].t += dt; if (fx[i].t >= fx[i].dur) fx.splice(i, 1); }
        if (fx.length > 120) fx.splice(0, fx.length - 120);
        if (!paused && !engine.finished) {
          engine.update(dt * (engine.speed || 1));
        }
        if (engine.finished) finishBattle();
      }
    },
  };
}
