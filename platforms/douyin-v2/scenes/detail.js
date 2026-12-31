// 详情场景（抖音单画布轻量版）：舆图选关 → 战场（模拟 / 绘制 / 命中区）→ 结算。
// 逻辑全部来自 game/v2 的引擎与契约数据（http 种子、攻击状态机、20 关契约），
// 渲染为 Canvas 2D 程序化棋子（不含网页版 GLB/精灵图集），控件全部画在画布上用命中区响应。
import {
  loadLevel, content, unitDefsFor, heroDefFor, bossDefFor, envDefFor, branchDefsFor,
  phaseInheritanceOf, nameOf,
} from '../lib/data.js';
import { Battle, serializeBattle, deserializeBattle } from '../lib/engine.js';
import { loadSave, update, setCheckpoint, clearCheckpoint, modsFromSave } from '../lib/save.js';
import { roundRect, radialFill } from '../ui-kit.js';

const UNIT_GLYPH = {
  v2_crossbow: '弩', v2_sapper: '投', v2_drum: '鼓', v2_fire: '火', v2_bolt: '狙', v2_rider: '骑',
  v2_guard: '盾', v2_beast: '兽', v2_siege: '炮', v2_court: '庭', v2_vassal: '盟',
};
const UNIT_COLOR = {
  v2_crossbow: '#f0c75a', v2_sapper: '#e08a3c', v2_drum: '#4fb7a4', v2_fire: '#e86a3a', v2_bolt: '#ffe07a',
  v2_rider: '#c08a4e', v2_guard: '#8fa6b8', v2_beast: '#d97a5a', v2_siege: '#c9a24a', v2_court: '#9fc97a', v2_vassal: '#7fb4d9',
};
const ENEMY_COLOR = {
  enemy_steppe_scout: '#b3905c', enemy_xiliao_foot: '#8f9a4e', enemy_xiliao_archer: '#7f8f3f',
  enemy_khwarazm_raider: '#b0603a', enemy_khwarazm_heavy: '#7a6a5c', enemy_desert_assassin: '#c2a45a',
  enemy_delhi_skirmisher: '#9a6b3f', enemy_delhi_elephant: '#8d8478', enemy_xiliao_rider: '#8a7a3c',
};
const ENEMY_GLYPH = {
  enemy_steppe_scout: '斥', enemy_xiliao_foot: '步', enemy_xiliao_archer: '弩', enemy_xiliao_rider: '骑',
  enemy_khwarazm_raider: '掠', enemy_khwarazm_heavy: '重', enemy_desert_assassin: '沙',
  enemy_delhi_skirmisher: '散', enemy_delhi_elephant: '象',
};
const ENV_BG = {
  clear: { img: 'assets/art/field_01_bleed.jpg', base: '#7f9a45' },
  sandstorm: { img: 'assets/regions/red_sands.jpg', base: '#b98a52' },
  ice_river: { img: 'assets/regions/frost.jpg', base: '#7e93a6' },
  jungle_mud: { img: 'assets/regions/jungle.jpg', base: '#4e7346' },
  siege_wall: { img: 'assets/regions/red_sands.jpg', base: '#a5744a' },
  typhoon: { img: 'assets/regions/frost.jpg', base: '#6f8794' },
  feigned_retreat: { img: 'assets/regions/court.jpg', base: '#8a8f56' },
};

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function fmt(n) {
  n = Number(n) || 0;
  if (Math.abs(n) >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'M';
  if (Math.abs(n) >= 1e4) return (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'K';
  return String(Math.round(n));
}

export function createDetail(env) {
  let W = 390, H = 844;
  let regions = null;
  let mode = 'map';                 // 'map' | 'battle'
  let battle = null;
  let levelObj = null;
  let entry = null;
  let nodeId = 1;
  let selectedUnit = null;
  let selectedTower = null;
  let activePad = null;
  let paused = false;
  let result = null;
  let view = { left: 0, top: 0, scale: 1, w: 0, h: 0, hudH: 52, barH: 132, availH: 0 };
  let hits = [];
  let toasts = [];
  let banners = [];
  let fx = [];
  let nums = [];
  let shake = 0;
  let checkpointWave = -1;
  let mapInfo = null;               // 舆图缓存（名称/波次/星）
  let loadingLevel = false;
  let groundImg = null, groundFor = '';

  const envImgCache = new Map();
  function envImage(key) {
    const cfg = ENV_BG[key] || ENV_BG.clear;
    if (envImgCache.has(cfg.img)) return envImgCache.get(cfg.img);
    const img = new Image();
    img.onload = () => { envImgCache.set(cfg.img, { img, ok: true }); };
    img.onerror = () => { envImgCache.set(cfg.img, { img: null, ok: false }); };
    img.src = cfg.img;
    envImgCache.set(cfg.img, { img, ok: false, loading: true });
    return envImgCache.get(cfg.img);
  }

  function save() { return loadSave(); }
  function font() { return env.font(); }

  function proj(x, y) { return [view.left + x * view.scale, view.top + y * view.scale]; }

  function toast(msg) {
    toasts.push({ msg, t: 0, dur: 1.5 });
    if (toasts.length > 3) toasts.shift();
  }
  function banner(title, tip, dur) {
    banners.push({ title, tip: tip || '', t: 0, dur: dur || 1.5 });
    if (banners.length > 3) banners.shift();
  }

  // ---------------- 布局 ----------------
  function layout(w, h, r) {
    W = Math.max(1, w); H = Math.max(1, h);
    regions = r || regions;
    if (mode === 'battle') battleLayout();
  }

  function inset() {
    const safe = regions && regions.safe;
    if (!safe) return { top: H * 0.12, bottom: H * 0.05, left: 0, right: 0 };
    return {
      top: Math.max(0, safe.top),
      bottom: Math.max(0, H - safe.bottom),
      left: Math.max(0, safe.left),
      right: Math.max(0, W - safe.right),
    };
  }

  function battleLayout() {
    const ins = inset();
    const hudH = Math.round(50 + ins.top);
    const barH = Math.round(136 + ins.bottom);
    const availW = Math.max(1, W - ins.left - ins.right);
    const availH = Math.max(1, H - hudH - barH);
    const s = Math.min(availW / 100, availH / 178);
    const left = ins.left + (availW - 100 * s) / 2;
    const top = hudH + (availH - 178 * s) / 2;
    const field = levelObj ? levelObj.level : null;
    view = {
      left, top, scale: s, w: availW, h: availH, hudH, barH, availH,
      ratio: s / 3.7, ins, field,
      nodeId: nodeId, env: field ? field.env : 'clear',
    };
  }

  // ---------------- 舆图 ----------------
  function progressOf(sv, node) { return (sv.progress || {})[node] || null; }
  function unlocked(sv, node) { return node === 1 || !!progressOf(sv, node - 1); }

  function mapRows() {
    const sv = save();
    const list = env.levels() || [];
    return list.map((e, i) => {
      const node = i + 1;
      const p = progressOf(sv, node);
      return {
        node, file: e.file, name: e.name || ('第 ' + node + ' 关'), zone: e.zone || '',
        waves: e.waves || 0, stars: p ? p.stars || 0 : 0, best: p ? p.bestHp : null,
        open: unlocked(sv, node),
      };
    });
  }

  function drawMap(ctx, W, H, time) {
    const ins = inset();
    const s = Math.max(0.9, Math.min(1.2, W / 390));
    const font_ = font();
    // 背景
    ctx.fillStyle = '#1b120c'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(44,30,20,0.55)'; ctx.fillRect(0, 0, W, H * 0.42);
    ctx.fillStyle = 'rgba(8,5,3,0.35)'; ctx.fillRect(0, H * 0.66, W, H * 0.34);
    ctx.save();
    ctx.globalAlpha = 0.16;
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.arc(W * 0.85, H * 0.1, (i + 2) * W * 0.16, 0, 7);
      ctx.strokeStyle = '#e6c07a'; ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.restore();

    const headY = ins.top + 20 * s;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f3dfb2';
    ctx.font = `700 ${Math.round(19 * s)}px ${font_}`;
    ctx.fillText('汗  国  舆  图', ins.left + 16 * s, headY + 4);
    ctx.font = `${Math.round(11.5 * s)}px ${font_}`;
    ctx.fillStyle = 'rgba(214,186,138,0.82)';
    ctx.fillText('选择战场 · 每关独立波次', ins.left + 16 * s, headY + 26 * s);

    const sv = save();
    const cleared = Object.keys(sv.progress || {}).length;
    ctx.textAlign = 'right';
    ctx.fillStyle = '#e9c877';
    ctx.font = `600 ${Math.round(12 * s)}px ${font_}`;
    ctx.fillText(`已通关 ${cleared}/20`, W - ins.right - 16 * s, headY + 6 * s);

    // 继续战斗（断点）
    let gridTop = headY + 46 * s;
    const cp = sv.checkpoint;
    if (cp && cp.node && cp.snapshot) {
      const bw = W - ins.left - ins.right - 32 * s;
      const bx = ins.left + 16 * s;
      const bh = 40 * s;
      const by = gridTop;
      roundRect(ctx, bx, by, bw, bh, 11 * s);
      ctx.fillStyle = 'rgba(52,96,86,0.94)'; ctx.fill();
      roundRect(ctx, bx + 1, by + 1, bw - 2, bh * 0.46, 10 * s);
      ctx.fillStyle = 'rgba(120,196,176,0.20)'; ctx.fill();
      ctx.strokeStyle = 'rgba(126,220,196,0.6)'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.textAlign = 'left';
      ctx.fillStyle = '#e7fff6';
      ctx.font = `600 ${Math.round(13 * s)}px ${font_}`;
      ctx.fillText(`继续战斗 · 第 ${cp.node} 关 · 第 ${(cp.waveIdx || 0) + 1} 波`, bx + 14 * s, by + bh / 2);
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(215,255,240,0.8)';
      ctx.font = `${Math.round(11 * s)}px ${font_}`;
      ctx.fillText('续战 ›', bx + bw - 14 * s, by + bh / 2);
      hits.push({ x: bx, y: by, w: bw, h: bh, fn: () => resumeCheckpoint(cp) });
      gridTop += bh + 12 * s;
    }

    // 3 列网格
    const rows = mapRows();
    const cols = 3;
    const gap = 8 * s;
    const gx = ins.left + 12 * s;
    const gw = W - ins.left - ins.right - 24 * s;
    const cw = (gw - gap * (cols - 1)) / cols;
    const bottomLimit = H - ins.bottom - 12 * s;
    const ch = Math.max(52 * s, Math.min(74 * s, (bottomLimit - gridTop - gap * (Math.ceil(rows.length / cols) - 1)) / Math.max(1, Math.ceil(rows.length / cols))));
    rows.forEach((r, i) => {
      const col = i % cols, row = Math.floor(i / cols);
      const x = gx + col * (cw + gap);
      const y = gridTop + row * (ch + gap);
      if (y + ch > bottomLimit + 1) return;
      const isCur = r.node === nodeId;
      roundRect(ctx, x, y, cw, ch, 9 * s);
      ctx.fillStyle = r.open ? 'rgba(62,47,32,0.97)' : 'rgba(38,31,25,0.92)';
      ctx.fill();
      ctx.strokeStyle = r.open ? 'rgba(226,182,96,0.55)' : 'rgba(120,100,80,0.35)';
      ctx.lineWidth = isCur ? 1.8 : 1.1; ctx.stroke();

      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillStyle = r.open ? '#f3dca6' : 'rgba(170,152,128,0.6)';
      ctx.font = `700 ${Math.round(11.5 * s)}px ${font_}`;
      ctx.fillText(`第 ${r.node} 关`, x + 8 * s, y + 15 * s);
      ctx.font = `${Math.round(10.5 * s)}px ${font_}`;
      ctx.fillStyle = r.open ? 'rgba(232,214,178,0.92)' : 'rgba(160,144,124,0.55)';
      let name = r.name || '';
      // 按卡片宽度裁字
      let cut = name;
      while (cut.length > 1 && ctx.measureText(cut).width > cw - 16 * s) cut = cut.slice(0, -1);
      ctx.fillText(cut, x + 8 * s, y + 32 * s);

      if (!r.open) {
        ctx.textAlign = 'right';
        ctx.fillStyle = 'rgba(190,168,140,0.75)';
        ctx.font = `700 ${Math.round(11 * s)}px ${font_}`;
        ctx.fillText('锁', x + cw - 8 * s, y + 15 * s);
      } else {
        ctx.textAlign = 'right';
        ctx.fillStyle = 'rgba(233,200,119,0.95)';
        ctx.font = `${Math.round(11 * s)}px ${font_}`;
        ctx.fillText('★'.repeat(r.stars) + '☆'.repeat(Math.max(0, 3 - r.stars)), x + cw - 7 * s, y + 15 * s);
      }
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(206,186,152,0.7)';
      ctx.font = `${Math.round(9.5 * s)}px ${font_}`;
      ctx.fillText(r.waves ? `${r.waves} 波` : '—', x + 8 * s, y + ch - 12 * s);
      if (r.best != null) {
        ctx.textAlign = 'right';
        ctx.fillStyle = 'rgba(206,186,152,0.7)';
        ctx.fillText(`城防 ${r.best}`, x + cw - 7 * s, y + ch - 12 * s);
      }
      if (r.open) hits.push({ x, y, w: cw, h: ch, fn: () => startBattle(r.node) });
    });

    // 底部说明
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(200,178,144,0.5)';
    ctx.font = `${Math.round(10 * s)}px ${font_}`;
    ctx.fillText('点卡片进入战场 · 守住 8 波即胜 · 断点自动保存', W / 2, H - ins.bottom + 6 * s);
  }

  // ---------------- 战斗 ----------------
  async function startBattle(node, opts) {
    opts = opts || {};
    if (loadingLevel) return;
    loadingLevel = true;
    try {
      const list = env.levels() || [];
      const e = list[node - 1];
      if (!e) { toast('关卡不存在'); return; }
      const lv = await loadLevel(e.file);
      const sv = save();
      const unitDefs = unitDefsFor(e);
      const heroes = (e.heroesUnlocked || ['hero_jelme']).map(heroDefFor).filter(Boolean);
      const bossDef = bossDefFor(node);
      const envDef = envDefFor(lv.level.env);
      const branchDefs = {};
      for (const uid of (e.unitsAvailable || [])) {
        branchDefs[uid] = branchDefsFor(uid).map((b) => {
          const lv4 = b.levels && b.levels[0] ? b.levels[0] : null;
          return {
            branchId: b.branchId, attackType: b.attackType,
            stats: lv4 ? { dmg: lv4.dmg, interval: lv4.interval, range: lv4.range ? Math.round(lv4.range * 4.4) : null, attackType: b.attackType } : null,
          };
        });
      }
      const mods = modsFromSave(sv);
      const phaseInheritance = phaseInheritanceOf();
      const recruited = ((sv.progression || {}).heroes) || {};
      const boosted = heroes.map((h) => {
        const st = recruited[h.id] || 0;
        if (!st) return h;
        return Object.assign({}, h, {
          ultDmg: Math.round((h.ultDmg || 0) * (1 + 0.1 * st)),
          cd: Math.round((h.cd || 30) / (1 + 0.05 * st)),
          localAtkSpeedAura: (h.localAtkSpeedAura || 0.15) * (1 + 0.05 * st),
        });
      });
      levelObj = lv;
      entry = e;
      nodeId = node;
      battle = new Battle(lv, { seed: opts.seed != null ? opts.seed : 20261229, nodeId: node, unitDefs, heroes: boosted, bossDef, envDef, branchDefs, mods, phaseInheritance });
      battle.levelHeroSchedule = (content() && content().heroes && content().heroes.schedule) || [];
      selectedUnit = null; selectedTower = null; activePad = null;
      paused = false; result = null; fx = []; nums = []; banners = []; toasts = [];
      checkpointWave = -1;
      mode = 'battle';
      battleLayout();
      groundFor = '';
      const cfg = ENV_BG[lv.level.env] || ENV_BG.clear;
      const imgRec = envImage(lv.level.env);
      groundImg = imgRec && imgRec.img; groundFor = cfg.img;
      if (opts.resume && opts.snapshot) {
        const full = battle;
        battle = deserializeBattle(lv, opts.snapshot);
        // 快照只带逻辑态：数值定义/英雄/Boss/环境从本关装配结果补齐，避免续战缺定义
        battle.units = full.units;
        battle.heroes = full.heroes;
        battle.bossDef = full.bossDef;
        battle.envDef = full.envDef;
        battle.branchDefs = full.branchDefs;
        battle.mods = full.mods;
        battle.levelHeroSchedule = full.levelHeroSchedule;
        battle.heroStates = opts.snapshot.heroStates || full.heroStates;
        battle.heroState = battle.heroStates[0];
        battle.paused = false;
        battle.autoStation();
        banner('续 战', '已从波次断点恢复', 1.6);
      } else {
        battle.startPrep();
        // 抖音轻量版：名将开局即入场驻守（v2 契约 unlockLevel=1），大招按钮从第一波就可用
        battle.autoStation();
        if (node === 1) banner('苍 狼 原', '先选兵种，再点路边的 + 建造', 2.0);
        else banner(lv.level.name, `第 ${node} 关 · ${lv.waves.length} 波`, 1.6);
      }
    } catch (err) {
      console.warn('[detail] startBattle failed', err && err.stack ? err.stack : err);
      toast('关卡加载失败，请重试');
      mode = 'map';
    } finally {
      loadingLevel = false;
    }
  }

  async function resumeCheckpoint(cp) {
    try {
      const list = env.levels() || [];
      const e = list[(cp.node || 1) - 1];
      if (!e) return;
      const lv = await loadLevel(e.file);
      await startBattle(cp.node, { resume: true, snapshot: cp.snapshot, seed: cp.snapshot.seed });
    } catch (e) { toast('断点恢复失败'); }
  }

  function battleToMap() {
    battle = null; levelObj = null; entry = null;
    mode = 'map'; paused = false; result = null;
    selectedUnit = null; selectedTower = null; activePad = null;
    banners = []; toasts = []; fx = []; nums = [];
  }

  // ---------------- 模拟推进 ----------------
  function update(dt, time) {
    for (const t of toasts) t.t += dt;
    toasts = toasts.filter((t) => t.t < t.dur);
    for (const b of banners) b.t += dt;
    banners = banners.filter((b) => b.t < b.dur);
    for (const f of fx) f.t += dt;
    fx = fx.filter((f) => f.t < f.dur);
    for (const n of nums) n.t += dt;
    nums = nums.filter((n) => n.t < n.dur);
    if (shake > 0) shake = Math.max(0, shake - dt * 2.6);
    if (mode !== 'battle' || !battle || battle.finished) return;
    if (!paused) {
      const dtSim = dt * (battle.speed || 1);
      try {
        battle.tick(dtSim);
      } catch (err) {
        battle.paused = true;
        console.error('[douyin] sim error', err && err.stack ? err.stack : err);
        toast('战斗模拟异常，已暂停');
      }
      consumeEvents(battle.drainEvents());
      autoCheckpoint();
      if (battle.finished) onFinish();
    }
  }

  function autoCheckpoint() {
    if (!battle || battle.finished) return;
    if (battle.phase === 'prep' && checkpointWave !== battle.waveIdx) {
      checkpointWave = battle.waveIdx;
      setCheckpoint({ node: nodeId, waveIdx: battle.waveIdx, snapshot: serializeBattle(battle) });
    }
  }

  function consumeEvents(evs) {
    for (const ev of evs) {
      switch (ev.type) {
        case 'shot': {
          fx.push({ kind: 'shot', x: ev.sx, y: ev.sy, tx: ev.tx, ty: ev.ty, t: 0, dur: Math.max(0.12, ev.flight || 0.2), arc: ev.attackType === 'parabolic_aoe' });
          break;
        }
        case 'attackCharge':
          if (ev.chargeDur > 0.1) nums.push({ x: ev.x, y: ev.y - 4, text: '蓄', color: '#ffe6a8', t: 0, dur: 0.4, vy: -14 });
          break;
        case 'impact':
          fx.push({ kind: 'ring', x: ev.x, y: ev.y, r: (ev.radius || 5) * (view.scale || 3), t: 0, dur: 0.5, color: '#ffce7a' });
          break;
        case 'hit':
          if (ev.dmg > 0) nums.push({ x: ev.x + (Math.random() - 0.5) * 3, y: ev.y - 4, text: String(ev.dmg), color: ev.crit ? '#ffd34d' : '#fff2d0', t: 0, dur: 0.62, vy: -22 });
          break;
        case 'kill':
          fx.push({ kind: 'puff', x: ev.x, y: ev.y, t: 0, dur: 0.45, color: ev.isBoss ? '#ff7a4a' : '#e8d2a8', r: ev.isBoss ? 26 : 12 });
          if (ev.gold) nums.push({ x: ev.x, y: ev.y - 8, text: '+' + ev.gold, color: '#f2c14e', t: 0, dur: 0.8, vy: -16 });
          break;
        case 'leak':
          shake = 1;
          break;
        case 'wavePreview':
          banner(`第 ${ev.wave} 波`, ev.title || '敌军来袭', 1.6);
          break;
        case 'waveClear':
          banner(`第 ${ev.wave} 波 · 守住`, `军饷 +${ev.bonus}`, 1.0);
          break;
        case 'heroUnlock':
          banner('名将入场', `${ev.name}已驻守`, 1.8);
          break;
        case 'bossIncoming':
          banner('首领压阵', '留意技能与阶段变化', 1.8);
          break;
        case 'bossPhase':
          banner('首领觉醒', `第 ${ev.phase} 阶段`, 1.4);
          break;
        case 'earlyStart':
          banner('提前出兵', `奖励 +${ev.bonus != null ? ev.bonus : 0} 军饷`, 1.0);
          break;
        case 'towerDamaged':
          break;
        case 'towerDown':
          fx.push({ kind: 'puff', x: ev.x, y: ev.y, t: 0, dur: 0.5, color: '#ff9a6a', r: 20 });
          if (battle && battle.towers) {
            const t = battle.towers.find((x) => x.uid === ev.tower);
            if (t && selectedTower === t.uid) { selectedTower = null; }
          }
          break;
        case 'dataError':
          console.error('[douyin] data error', ev.what);
          break;
        default:
          break;
      }
    }
  }

  function onFinish() {
    const r = battle.result || { win: false, stars: 0, hp: battle.hp };
    result = Object.assign({}, r, {
      gold: battle.gold,
      kills: battle.stats.kills,
      leaked: battle.stats.leaked,
      node: nodeId,
      waveCount: battle.level.waves.length,
    });
    if (r.win) {
      update((s) => {
        const prev = (s.progress || {})[nodeId] || {};
        s.progress[nodeId] = { stars: Math.max(prev.stars || 0, r.stars || 0), bestHp: Math.max(prev.bestHp || 0, r.hp || 0), clears: (prev.clears || 0) + 1 };
        s.checkpoint = null;
      });
    }
    selectedTower = null;
  }

  // ---------------- 绘制：战场 ----------------
  function drawBattle(ctx, W, H, time) {
    const field = levelObj.level;
    const cfg = ENV_BG[field.env] || ENV_BG.clear;
    ctx.fillStyle = '#241a12';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = cfg.base;
    ctx.fillRect(0, view.hudH, W, view.availH);
    // 先注册战场整块命中区，控件在后续绘制中注册（反向命中优先控件）
    hits.push({ x: 0, y: 0, w: W, h: H, fn: null, stage: true });

    ctx.save();
    if (shake > 0) {
      const m = shake * 5;
      ctx.translate((Math.random() - 0.5) * m, (Math.random() - 0.5) * m);
    }
    drawGround(ctx);
    drawPads(ctx);
    drawCastle(ctx);
    drawUnits(ctx, time);
    drawFx(ctx);
    ctx.restore();

    drawHud(ctx);
    drawBuildBar(ctx);
    if (selectedTower) drawTowerPanel(ctx);
    if (paused && !result) drawPause(ctx);
    if (result) drawResult(ctx);
    drawBanners(ctx);
    drawToasts(ctx);
  }

  function drawGround(ctx) {
    const { left, top, scale } = view;
    const sw = 100 * scale, sh = 178 * scale;
    const rec = groundImg || ((envImage((levelObj && levelObj.level.env) || 'clear') || {}).img);
    if (rec) {
      const iw = rec.naturalWidth || rec.width, ih = rec.naturalHeight || rec.height;
      if (iw && ih) {
        // 不用 clip：按目标矩形反算源矩形，只取需要的像素（平台策略过滤 clip）
        const f = Math.max(sw / iw, sh / ih);
        const srcW = Math.min(iw, sw / f), srcH = Math.min(ih, sh / f);
        const sx = (iw - srcW) / 2, sy = (ih - srcH) / 2;
        ctx.globalAlpha = 0.96;
        ctx.drawImage(rec, sx, sy, srcW, srcH, left, top, sw, sh);
        ctx.globalAlpha = 1;
      }
    }
    // 场地压边（纯色叠层，避免径向渐变在原生 Canvas 上继承透明度）
    ctx.fillStyle = 'rgba(20,10,4,0.22)';
    ctx.fillRect(left, top, sw, sh * 0.06);
    ctx.fillRect(left, top + sh * 0.94, sw, sh * 0.06);
    ctx.fillStyle = 'rgba(20,10,4,0.16)';
    ctx.fillRect(left, top, sw * 0.05, sh);
    ctx.fillRect(left + sw * 0.95, top, sw * 0.05, sh);

    // 道路
    const routes = battle ? battle.routes : [];
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    for (const r of routes) {
      ctx.beginPath();
      r.pts.forEach((p, i) => {
        const [x, y] = proj(p.x, p.y);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.strokeStyle = 'rgba(70,48,26,0.55)';
      ctx.lineWidth = (levelObj.world.roadWidth + 2.6) * view.scale;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(206,178,124,0.92)';
      ctx.lineWidth = levelObj.world.roadWidth * view.scale;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,240,204,0.28)';
      ctx.lineWidth = Math.max(1, levelObj.world.roadWidth * view.scale * 0.18);
      ctx.stroke();
    }
    // 出生箭头
    if (battle && battle.phase === 'prep') {
      for (const r of routes) {
        for (let s = 6; s < r.length - 10; s += 24) {
          const p = r.at(s);
          const [x, y] = proj(p.x, p.y);
          ctx.save(); ctx.translate(x, y); ctx.rotate(p.r);
          ctx.fillStyle = 'rgba(255,244,206,0.72)'; ctx.strokeStyle = '#7d4a22'; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(-4, -5); ctx.lineTo(5, 0); ctx.lineTo(-4, 5); ctx.lineTo(-1.5, 0); ctx.closePath();
          ctx.fill(); ctx.stroke();
          ctx.restore();
        }
      }
    }
    // 禁建区
    for (const z of (levelObj.noBuildZones || [])) {
      if (z.shape !== 'circle') continue;
      const [x, y] = proj(z.x, z.y);
      ctx.beginPath(); ctx.arc(x, y, z.r * view.scale, 0, 7);
      ctx.fillStyle = 'rgba(38,44,30,0.35)'; ctx.fill();
      ctx.strokeStyle = 'rgba(150,170,120,0.28)'; ctx.lineWidth = 1; ctx.stroke();
    }
    // 塔位
    const disks = padsOf();
    for (const d of disks) {
      if (d.towerUid) continue;
      const hot = activePad === d.id;
      const r = Math.max(13, Math.min(20, 6.4 * view.scale));
      ctx.beginPath(); ctx.ellipse(d.x, d.y, r, r * 0.56, 0, 0, 7);
      ctx.fillStyle = hot ? 'rgba(255,226,150,0.34)' : 'rgba(28,20,12,0.42)';
      ctx.fill();
      ctx.strokeStyle = hot ? '#ffe6a8' : 'rgba(240,214,160,0.72)';
      ctx.lineWidth = hot ? 2.2 : 1.5;
      ctx.stroke();
      ctx.save();
      ctx.fillStyle = hot ? '#fff6d8' : 'rgba(255,240,205,0.85)';
      ctx.font = `700 ${Math.round(Math.max(13, r * 1.15))}px ${font()}`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('+', d.x, d.y - 1);
      ctx.restore();
      hits.push({ x: d.x - Math.max(20, r), y: d.y - Math.max(16, r * 0.8), w: Math.max(40, r * 2), h: Math.max(32, r * 1.6), fn: () => padTap(d) });
    }
  }

  function padsOf() {
    if (!battle) return [];
    return battle.pads.map((p) => {
      const [x, y] = proj(p.x, p.y);
      return { id: p.id, x, y, towerUid: p.towerUid, p };
    });
  }

  function drawPads() { /* 塔位在 drawGround 中绘制（命中区随同注册） */ }

  function drawCastle(ctx) {
    const c = levelObj.castle;
    const [x, y] = proj(c.x, c.y);
    const w = c.w * view.scale, h = c.h * view.scale;
    ctx.save();
    roundRect(ctx, x - w / 2, y - h / 2 - 6, w, h, 4);
    ctx.fillStyle = '#e6d3b0'; ctx.fill();
    roundRect(ctx, x - w / 2 + 1, y + 1, w - 2, h * 0.42, 3);
    ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fill();
    ctx.strokeStyle = '#6d4a26'; ctx.lineWidth = 1.6; ctx.stroke();
    // 城垛
    for (let i = 0; i < 4; i++) ctx.fillRect(x - w / 2 + i * (w / 4) + 3, y - h / 2 - 11, w / 7, 7);
    ctx.fillStyle = '#8c2d2d';
    ctx.fillRect(x - w * 0.12, y - h * 0.12, w * 0.24, h * 0.42);
    ctx.fillStyle = '#f2c14e';
    ctx.fillRect(x - w * 0.03, y - h * 0.05, w * 0.06, h * 0.06);
    ctx.font = `700 ${Math.round(Math.max(9, 3.2 * view.scale))}px ${font()}`;
    ctx.fillStyle = '#4a2c12'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(nodeId === 1 ? '苍狼大帐' : '城防', x, y + h * 0.42);
    ctx.restore();
  }

  function unitRadius(kind, isBoss) {
    const base = view.scale * (isBoss ? 6.4 : kind === 'tower' ? 5.0 : kind === 'hero' ? 4.2 : 3.6);
    return clamp(base, isBoss ? 20 : 11, isBoss ? 34 : 24);
  }

  function drawUnits(ctx, time) {
    if (!battle) return;
    const list = [];
    for (const t of battle.towers) {
      if (t.dead) continue;
      const [x, y] = proj(t.x, t.y);
      list.push({ y, draw: () => drawTowerToken(ctx, t, x, y), kind: 'tower', uid: t.uid });
    }
    for (const s of battle.summons || []) {
      if (s.dead) continue;
      const [x, y] = proj(s.x, s.y);
      list.push({ y, draw: () => drawSummonToken(ctx, s, x, y) });
    }
    for (const e of battle.enemies) {
      if (e.dead) continue;
      const [x, y] = proj(e.x, e.y);
      list.push({ y, draw: () => drawEnemyToken(ctx, e, x, y), kind: 'enemy', uid: e.uid });
    }
    // 英雄（驻守塔位上方）
    for (const hs of battle.heroStates || []) {
      if (!hs.stationedTowerUid) continue;
      const t = battle.towers.find((x) => x.uid === hs.stationedTowerUid);
      if (!t) continue;
      const [x, y] = proj(t.x, t.y - 7);
      list.push({ y: y + 40, draw: () => drawHeroToken(ctx, hs, x, y) });
    }
    list.sort((a, b) => a.y - b.y);
    for (const it of list) it.draw();
    // 舞台金边
    ctx.strokeStyle = 'rgba(226,182,96,0.35)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(view.left + 0.5, view.top + 0.5, 100 * view.scale - 1, 178 * view.scale - 1);
    // 选中射程
    if (selectedTower) {
      const t = battle.towers.find((x) => x.uid === selectedTower);
      if (t) {
        const u = battle.units[t.unitId];
        const range = (t.branchStats && t.branchStats.range) || (u ? u.range : 14);
        const [x, y] = proj(t.x, t.y);
        ctx.beginPath(); ctx.arc(x, y, range * view.scale, 0, 7);
        ctx.fillStyle = 'rgba(24,74,70,0.20)'; ctx.fill();
        ctx.strokeStyle = 'rgba(255,245,153,0.85)'; ctx.lineWidth = 1.8; ctx.stroke();
      }
    }
    // 目标射程内的塔位提示（选中兵种时）高亮已空位
    if (selectedUnit) {
      for (const d of padsOf()) {
        if (d.towerUid) continue;
        ctx.beginPath(); ctx.arc(d.x, d.y, Math.max(18, view.scale * 7), 0, 7);
        ctx.strokeStyle = 'rgba(160,255,220,0.6)'; ctx.lineWidth = 1.6; ctx.stroke();
      }
    }
  }

  function drawTowerToken(ctx, t, x, y) {
    const u = battle.units[t.unitId] || {};
    const col = UNIT_COLOR[t.unitId] || '#e8c15a';
    const r = unitRadius('tower');
    // 底盘与接地影
    ctx.beginPath(); ctx.ellipse(x, y + r * 0.22, r * 0.9, r * 0.36, 0, 0, 7);
    ctx.fillStyle = 'rgba(20,12,6,0.4)'; ctx.fill();
    ctx.beginPath(); ctx.ellipse(x, y + 1, r, r * 0.42, 0, 0, 7);
    ctx.fillStyle = 'rgba(22,38,34,0.55)'; ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.stroke();
    // 塔身
    ctx.save();
    roundRect(ctx, x - r * 0.7, y - r * 1.5, r * 1.4, r * 1.6, r * 0.28);
    ctx.fillStyle = '#e4cfa8'; ctx.fill();
    roundRect(ctx, x - r * 0.62, y - r * 1.42, r * 1.24, r * 0.6, r * 0.22);
    ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fill();
    ctx.strokeStyle = 'rgba(78,52,26,0.85)'; ctx.lineWidth = 1.2; ctx.stroke();
    // 顶旗
    ctx.beginPath();
    ctx.moveTo(x, y - r * 1.5); ctx.lineTo(x, y - r * 2.15);
    ctx.strokeStyle = '#6d4a26'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y - r * 2.15); ctx.lineTo(x + r * 0.62, y - r * 1.95); ctx.lineTo(x, y - r * 1.72);
    ctx.closePath(); ctx.fillStyle = col; ctx.fill();
    ctx.restore();
    // 字形
    ctx.fillStyle = '#3a2410';
    ctx.font = `700 ${Math.round(r * 0.92)}px ${font()}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(UNIT_GLYPH[t.unitId] || '塔', x, y - r * 0.72);
    // 等级点
    for (let i = 0; i < t.level; i++) {
      ctx.beginPath();
      ctx.arc(x - (t.level - 1) * 3 + i * 6, y + r * 0.62, 1.9, 0, 7);
      ctx.fillStyle = '#ffdf9a'; ctx.fill();
    }
    // 塔血条（受损才显示）
    if (t.hp < t.maxHp) {
      const bw = r * 1.6, bh = 3;
      const bx = x - bw / 2, by = y - r * 2.3;
      ctx.fillStyle = 'rgba(20,12,6,0.65)'; ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = '#7fd6a8'; ctx.fillRect(bx, by, bw * clamp(t.hp / t.maxHp, 0, 1), bh);
    }
    hits.push({ x: x - r, y: y - r * 2.2, w: r * 2, h: r * 2.6, fn: () => towerTap(t) });
  }

  function drawEnemyToken(ctx, e, x, y) {
    const col = ENEMY_COLOR[e.enemyId] || '#a8763f';
    const r = unitRadius('enemy', e.isBoss);
    ctx.beginPath(); ctx.ellipse(x, y + r * 0.28, r * 0.78, r * 0.3, 0, 0, 7);
    ctx.fillStyle = 'rgba(18,10,4,0.36)'; ctx.fill();
    if (e.isBoss) {
      ctx.beginPath(); ctx.ellipse(x, y + 1, r * 1.32, r * 0.62, 0, 0, 7);
      ctx.strokeStyle = 'rgba(255,93,61,0.9)'; ctx.lineWidth = 2.4; ctx.stroke();
    }
    radialFill(ctx, x, y - r * 0.15, r * 0.82, 'rgba(255,244,220,0.95)', col, 5);
    ctx.beginPath(); ctx.arc(x - r * 0.26, y - r * 0.5, r * 0.22, 0, 7);
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fill();
    ctx.beginPath(); ctx.arc(x, y - r * 0.15, r * 0.82, 0, 7);
    ctx.fillStyle = 'rgba(40,22,10,0.16)'; ctx.fill();
    ctx.strokeStyle = e.isBoss ? '#ffd08a' : 'rgba(30,18,8,0.75)';
    ctx.lineWidth = e.isBoss ? 2 : 1.2; ctx.stroke();
    ctx.fillStyle = e.isBoss ? '#2a1104' : '#1d1006';
    ctx.font = `700 ${Math.round(r * 0.92)}px ${font()}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(ENEMY_GLYPH[e.enemyId] || (e.isBoss ? '首' : '敌'), x, y - r * 0.12);
    // 血条
    const bw = r * 1.9, bh = e.isBoss ? 4.4 : 3.2;
    const bx = x - bw / 2, by = y - r * 1.25;
    ctx.fillStyle = 'rgba(16,8,4,0.7)'; ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = e.isBoss ? '#ff6a4a' : '#e8623c';
    ctx.fillRect(bx, by, bw * clamp(e.hp / e.maxHp, 0, 1), bh);
    if (e.shieldHp > 0) {
      ctx.fillStyle = 'rgba(190,225,255,0.85)';
      ctx.fillRect(bx, by - 3, bw * clamp(e.shieldHp / Math.max(1, e.maxHp), 0, 1), 1.8);
    }
  }

  function drawSummonToken(ctx, s, x, y) {
    const r = unitRadius('enemy') * 0.82;
    ctx.beginPath(); ctx.arc(x, y - r * 0.1, r * 0.8, 0, 7);
    ctx.fillStyle = '#9fc97a'; ctx.fill();
    ctx.strokeStyle = 'rgba(20,30,16,0.8)'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = '#1e2a12';
    ctx.font = `700 ${Math.round(r * 0.9)}px ${font()}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('召', x, y - r * 0.1);
  }

  function drawHeroToken(ctx, hs, x, y) {
    const r = Math.max(14, view.scale * 4.6);
    const name = nameOf(hs.id);
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const rr = i % 2 ? r * 0.46 : r;
      const a = -Math.PI / 2 + i * Math.PI / 5;
      const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr * 0.9;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(78,214,208,0.92)'; ctx.fill();
    ctx.strokeStyle = '#e8fff8'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = '#08302c';
    ctx.font = `700 ${Math.round(r * 0.82)}px ${font()}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(name).slice(0, 1), x, y);
    // 冷却环
    const maxCd = hs.cdMax || 30;
    const p = clamp(1 - (hs.cd || 0) / maxCd, 0, 1);
    ctx.beginPath(); ctx.arc(x, y + r * 1.25, r * 0.52, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p);
    ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.restore();
  }

  function drawFx(ctx) {
    // 弹道：世界坐标插值
    if (battle) {
      for (const pr of battle.projectiles) {
        const total = Math.max(0.01, pr.flight);
        const p = clamp((battle.time - pr.tRelease) / total, 0, 1);
        const x0 = view.left + pr.sx * view.scale, y0 = view.top + pr.sy * view.scale;
        const x1 = view.left + pr.tx * view.scale, y1 = view.top + pr.ty * view.scale;
        let x = x0 + (x1 - x0) * p, y = y0 + (y1 - y0) * p;
        if (pr.kind === 'splash') y -= Math.sin(p * Math.PI) * 46;
        if (pr.kind === 'enemyBolt') {
          ctx.beginPath(); ctx.arc(x, y, 3, 0, 7); ctx.fillStyle = '#ff9a6a'; ctx.fill();
        } else if (pr.kind === 'splash') {
          ctx.beginPath(); ctx.arc(x, y, 4.2, 0, 7); ctx.fillStyle = '#d9d2c4'; ctx.fill();
          ctx.strokeStyle = 'rgba(80,60,40,0.6)'; ctx.lineWidth = 1; ctx.stroke();
        } else {
          const ang = Math.atan2(y1 - y0, x1 - x0);
          ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
          ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(5, -1.8); ctx.lineTo(5, 1.8); ctx.closePath();
          ctx.fillStyle = '#fff3cd'; ctx.fill();
          ctx.restore();
        }
      }
    }
    for (const f of fx) {
      const p = clamp(f.t / f.dur, 0, 1);
      if (f.kind === 'ring') {
        const [x, y] = proj(f.x, f.y);
        ctx.beginPath(); ctx.arc(x, y, Math.max(4, f.r * (0.35 + p * 0.75)), 0, 7);
        ctx.strokeStyle = `rgba(255,206,122,${0.75 * (1 - p)})`;
        ctx.lineWidth = 3 * (1 - p) + 0.6; ctx.stroke();
      } else if (f.kind === 'puff') {
        const [x, y] = proj(f.x, f.y);
        ctx.beginPath(); ctx.arc(x, y - p * 8, Math.max(2, f.r * (1 - p * 0.6)), 0, 7);
        ctx.fillStyle = `rgba(232,210,168,${0.5 * (1 - p)})`; ctx.fill();
      }
    }
    // 飘字
    for (const n of nums) {
      const [x, y] = proj(n.x, n.y);
      const p = clamp(n.t / n.dur, 0, 1);
      ctx.globalAlpha = 1 - p * p;
      ctx.fillStyle = n.color || '#fff';
      ctx.font = `700 ${Math.round(Math.max(11, view.scale * 3.4))}px ${font()}`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(n.text, x, y + n.vy * p);
      ctx.globalAlpha = 1;
    }
  }

  // ---------------- HUD ----------------
  function drawHud(ctx) {
    if (!battle) return;
    const ins = view.ins;
    const hudH = view.hudH;
    ctx.fillStyle = 'rgba(14,8,5,0.92)'; ctx.fillRect(0, 0, W, hudH);
    ctx.strokeStyle = 'rgba(226,182,96,0.32)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, hudH - 0.5); ctx.lineTo(W, hudH - 0.5); ctx.stroke();

    const s = Math.max(0.9, Math.min(1.12, W / 390));
    const y = ins.top + 24;
    const font_ = font();
    // 城防
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(226,200,150,0.8)';
    ctx.font = `${Math.round(10 * s)}px ${font_}`;
    ctx.fillText('城防', ins.left + 12 * s, y - 8 * s);
    ctx.fillStyle = battle.hp > 8 ? '#f3e3bc' : '#ff8a6a';
    ctx.font = `700 ${Math.round(13 * s)}px ${font_}`;
    ctx.fillText(`${battle.hp}/${battle.maxHp}`, ins.left + 34 * s, y - 8 * s);
    const bw = 62 * s, bh = 5 * s;
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    roundRect(ctx, ins.left + 12 * s, y + 1 * s, bw, bh, bh / 2); ctx.fill();
    ctx.fillStyle = battle.hp / battle.maxHp > 0.4 ? '#6fd39b' : '#e8623c';
    roundRect(ctx, ins.left + 12 * s, y + 1 * s, Math.max(2, bw * clamp(battle.hp / battle.maxHp, 0, 1)), bh, bh / 2); ctx.fill();

    // 中间：波次 / 阶段
    ctx.textAlign = 'center';
    const waveNo = clamp((battle.waveIdx + 1), 1, battle.level.waves.length);
    ctx.fillStyle = '#f6e3b6';
    ctx.font = `700 ${Math.round(15 * s)}px ${font_}`;
    ctx.fillText(`第 ${waveNo} / ${battle.level.waves.length} 波`, W / 2, y - 9 * s);
    ctx.font = `${Math.round(10.5 * s)}px ${font_}`;
    ctx.fillStyle = 'rgba(222,196,148,0.85)';
    let phaseText;
    if (battle.phase === 'prep') phaseText = `布防 ${Math.ceil(Math.max(0, battle.prepRemain))}s`;
    else if (battle.phase === 'combat') phaseText = `交战 · 余敌 ${battle.enemies.filter((e) => !e.dead).length}`;
    else if (battle.phase === 'between') phaseText = '整军备战';
    else phaseText = battle.finished ? '战事已结' : '备战';
    ctx.fillText(phaseText, W / 2, y + 10 * s);

    // 右侧：倍速 / 暂停（军饷在建造栏显示，避免与波次文字挤压）
    const btnW = 30 * s, btnH = 26 * s;
    const pauseX = W - ins.right - btnW - 6 * s, pauseY = y - 12 * s;
    roundRect(ctx, pauseX, pauseY, btnW, btnH, 8 * s);
    ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fill();
    ctx.strokeStyle = 'rgba(226,182,96,0.45)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = '#f3e3bc'; ctx.textAlign = 'center';
    ctx.font = `700 ${Math.round(13 * s)}px ${font_}`;
    ctx.fillText('Ⅱ', pauseX + btnW / 2, pauseY + btnH / 2);
    hits.push({ x: pauseX, y: pauseY, w: btnW, h: btnH, fn: () => { paused = !paused; } });

    const spX = pauseX - btnW - 6 * s;
    roundRect(ctx, spX, pauseY, btnW, btnH, 8 * s);
    ctx.fillStyle = battle.speed > 1 ? 'rgba(242,193,78,0.28)' : 'rgba(255,255,255,0.10)'; ctx.fill();
    ctx.strokeStyle = 'rgba(226,182,96,0.45)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = battle.speed > 1 ? '#ffe9b8' : '#e8d6b0';
    ctx.fillText(`${battle.speed}×`, spX + btnW / 2, pauseY + btnH / 2);
    hits.push({ x: spX, y: pauseY, w: btnW, h: btnH, fn: () => { battle.speed = battle.speed === 1 ? 2 : battle.speed === 2 ? 3 : 1; } });
  }

  // ---------------- 建造栏 ----------------
  function drawBuildBar(ctx) {
    if (!battle) return;
    const ins = view.ins;
    const barH = view.barH;
    const y0 = H - barH;
    ctx.fillStyle = 'rgba(13,8,5,0.95)'; ctx.fillRect(0, y0, W, barH);
    ctx.strokeStyle = 'rgba(226,182,96,0.26)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, y0 + 0.5); ctx.lineTo(W, y0 + 0.5); ctx.stroke();

    const s = Math.max(0.88, Math.min(1.12, W / 390));
    const font_ = font();
    // 提示行
    const hintY = y0 + 16 * s;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(230,208,170,0.88)';
    ctx.font = `${Math.round(11 * s)}px ${font_}`;
    let hint;
    if (selectedTower) hint = '塔位操作：升级 / 出售';
    else if (selectedUnit) {
      const u = battle.units[selectedUnit] || {};
      hint = `${u.name || ''} · 射程 ${u.range || 0} · 点塔位建造`;
    } else hint = battle.phase === 'prep' ? '点选兵种，再点路边 + 布防' : '敌军来袭！点塔可升级';
    ctx.fillText(hint, ins.left + 12 * s, hintY);

    // 军饷
    ctx.textAlign = 'right';
    ctx.fillStyle = '#f2c14e';
    ctx.font = `700 ${Math.round(12 * s)}px ${font_}`;
    ctx.fillText(`军饷 ${fmt(battle.gold)}`, W - ins.right - 12 * s, hintY);

    // 提前出兵 / 编队
    const btnH = 30 * s;
    const btnW = 88 * s;
    const by = hintY + 10 * s;
    const bx = W - ins.right - 12 * s - btnW;
    ctx.textAlign = 'center';
    if (battle.phase === 'prep') {
      roundRect(ctx, bx, by, btnW, btnH, 9 * s);
      ctx.fillStyle = '#d9a03a'; ctx.fill();
      roundRect(ctx, bx + 1, by + 1, btnW - 2, btnH * 0.45, 8 * s);
      ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fill();
      ctx.fillStyle = '#231304';
      ctx.font = `700 ${Math.round(12 * s)}px ${font_}`;
      ctx.fillText('提前出兵 ▶', bx + btnW / 2, by + btnH / 2);
      hits.push({ x: bx, y: by, w: btnW, h: btnH, fn: () => earlyWave() });
    } else {
      roundRect(ctx, bx, by, btnW, btnH, 9 * s);
      ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fill();
      ctx.strokeStyle = 'rgba(226,182,96,0.3)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = 'rgba(230,208,170,0.75)';
      ctx.font = `${Math.round(11 * s)}px ${font_}`;
      ctx.fillText('交战中', bx + btnW / 2, by + btnH / 2);
    }

    // 名将大招：只列出已入场英雄（与 v2 网页同语义：未入场不显示按钮）
    const heroStates = (battle.heroStates || []).filter((hs) => battle._unlockedSet && battle._unlockedSet[hs.id]).slice(0, 3);
    const heroRoom = Math.max(0, bx - ins.left - 24 * s);
    const heroGap = 6 * s;
    const hw = heroStates.length ? Math.max(52 * s, Math.min(76 * s, (heroRoom - heroGap * (heroStates.length - 1)) / heroStates.length)) : 0;
    const hh = btnH + 7 * s;
    heroStates.forEach((hs, i) => {
      const hx = ins.left + 12 * s + i * (hw + heroGap);
      const hy = by - 2 * s;
      const hero = battle.heroes.find((h) => h.id === hs.id);
      const ready = hs.cd <= 0;
      roundRect(ctx, hx, hy, hw, hh, 9 * s);
      ctx.fillStyle = ready ? 'rgba(70,150,142,0.92)' : 'rgba(255,255,255,0.08)';
      ctx.fill();
      ctx.strokeStyle = ready ? 'rgba(150,240,222,0.75)' : 'rgba(226,182,96,0.28)';
      ctx.lineWidth = 1; ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = ready ? '#ecfffb' : 'rgba(226,200,150,0.7)';
      ctx.font = `700 ${Math.round(Math.min(10, hw * 0.16))}px ${font_}`;
      ctx.fillStyle = ready ? '#ecfffb' : 'rgba(226,200,150,0.75)';
      const nm = nameOf(hs.id) || '名将';
      ctx.fillText(String(nm).slice(0, 2), hx + hw / 2, hy + hh * 0.32);
      ctx.font = `${Math.round(Math.min(8.6, hw * 0.14))}px ${font_}`;
      ctx.fillStyle = ready ? 'rgba(10,60,52,0.8)' : 'rgba(226,200,150,0.5)';
      ctx.fillText(ready ? '就绪' : `${Math.ceil(hs.cd)}s`, hx + hw / 2, hy + hh * 0.74);
      hits.push({ x: hx, y: hy, w: hw, h: hh, fn: () => castHeroUlt(hs.id) });
    });

    // 建牌：横排卡片
    const avail = (entry && entry.unitsAvailable) || ['v2_crossbow', 'v2_sapper', 'v2_drum'];
    const cards = avail.slice(0, 7);
    const cardTop = by + btnH + 8 * s;
    const cardH = Math.min(68 * s, H - ins.bottom - cardTop - 4 * s);
    const totalW = W - ins.left - ins.right - 20 * s;
    const gap = 6 * s;
    const cw = Math.min(88 * s, (totalW - gap * (cards.length - 1)) / Math.max(1, cards.length));
    const rowW = cw * cards.length + gap * (cards.length - 1);
    const startX = ins.left + (W - ins.left - ins.right - rowW) / 2;
    cards.forEach((uid, i) => {
      const u = battle.units[uid];
      const x = startX + i * (cw + gap);
      const y = cardTop;
      if (!u) return;
      const sel = selectedUnit === uid;
      const poor = battle.gold < Math.round(u.cost * battle.discount());
      roundRect(ctx, x, y, cw, cardH, 9 * s);
      ctx.fillStyle = sel ? 'rgba(52,104,96,0.97)' : 'rgba(46,35,24,0.97)'; ctx.fill();
      ctx.strokeStyle = sel ? '#8fe8d2' : poor ? 'rgba(150,90,70,0.5)' : 'rgba(226,182,96,0.4)';
      ctx.lineWidth = sel ? 1.8 : 1; ctx.stroke();
      // 图标底盘
      const r = Math.max(6, Math.min(10, cardH * 0.17, cw * 0.19));
      ctx.beginPath(); ctx.arc(x + cw / 2, y + cardH * 0.27, r, 0, 7);
      ctx.fillStyle = UNIT_COLOR[uid] || '#e8c15a'; ctx.globalAlpha = poor && !sel ? 0.55 : 1; ctx.fill(); ctx.globalAlpha = 1;
      ctx.fillStyle = '#2a1808';
      ctx.font = `700 ${Math.round(r * 1.1)}px ${font_}`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(UNIT_GLYPH[uid] || '兵', x + cw / 2, y + cardH * 0.27);
      // 名称
      ctx.fillStyle = sel ? '#f2fffb' : 'rgba(238,220,186,0.95)';
      ctx.font = `${Math.round(Math.max(8.5, Math.min(cw * 0.14, cardH * 0.185)))}px ${font_}`;
      let nm = u.name || '';
      while (nm.length > 1 && ctx.measureText(nm).width > cw - 5 * s) nm = nm.slice(0, -1);
      ctx.fillText(nm, x + cw / 2, y + cardH * 0.59);
      // 造价
      ctx.fillStyle = poor && !sel ? '#ff9c7a' : '#f2c14e';
      ctx.font = `700 ${Math.round(Math.max(8.5, Math.min(cw * 0.14, cardH * 0.185)))}px ${font_}`;
      ctx.fillText(String(Math.round(u.cost * battle.discount())), x + cw / 2, y + cardH * 0.83);
      hits.push({ x, y, w: cw, h: cardH, fn: () => { selectedUnit = selectedUnit === uid ? null : uid; selectedTower = null; } });
    });
  }

  // ---------------- 塔面板 ----------------
  function drawTowerPanel(ctx) {
    const t = battle && battle.towers.find((x) => x.uid === selectedTower);
    if (!t) { selectedTower = null; return; }
    const u = battle.units[t.unitId] || {};
    const s = Math.max(0.9, Math.min(1.12, W / 390));
    const font_ = font();
    const pw = Math.min(W - 28 * s, 340 * s);
    const ph = 132 * s;
    const px = (W - pw) / 2;
    const py = H - view.barH - ph - 10 * s;
    roundRect(ctx, px, py, pw, ph, 12 * s);
    ctx.fillStyle = 'rgba(32,24,16,0.98)'; ctx.fill();
    ctx.strokeStyle = 'rgba(226,182,96,0.55)'; ctx.lineWidth = 1.4; ctx.stroke();

    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f6e3b6';
    ctx.font = `700 ${Math.round(14 * s)}px ${font_}`;
    ctx.fillText(`${u.name || t.unitId}  Lv${t.level}`, px + 14 * s, py + 20 * s);
    const range = (t.branchStats && t.branchStats.range) || u.range || 0;
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(226,200,150,0.85)';
    ctx.font = `${Math.round(11 * s)}px ${font_}`;
    ctx.fillText(`射程 ${range}${t.branch ? ' · ' + nameOf(t.branch) : ''}`, px + pw - 14 * s, py + 20 * s);

    const nextCost = t.level < 3 && u.upgrade ? Math.round(u.upgrade[t.level === 1 ? 'lv2' : 'lv3'] * battle.discount()) : 0;
    const branches = (t.level >= 3 && !t.branch) ? (battle.branchDefs[t.unitId] || []) : [];
    let label;
    if (t.level >= 3 && !t.branch && branches.length) label = '可转职 ↓';
    else if (t.level >= 3) label = '已满级';
    else label = `升级 ${nextCost} 金`;
    const by = py + 40 * s;
    const bh = 30 * s;
    const bw = (pw - 28 * s - 16 * s) / 3;
    // 升级
    roundRect(ctx, px + 14 * s, by, bw, bh, 8 * s);
    ctx.fillStyle = (t.level >= 3 || battle.gold < nextCost) ? 'rgba(255,255,255,0.08)' : 'rgba(91,160,124,0.9)';
    ctx.fill();
    ctx.fillStyle = '#f2fff7';
    ctx.textAlign = 'center';
    ctx.font = `700 ${Math.round(11 * s)}px ${font_}`;
    ctx.fillText(label, px + 14 * s + bw / 2, by + bh / 2);
    if (!(t.level >= 3)) hits.push({ x: px + 14 * s, y: by, w: bw, h: bh, fn: () => doUpgrade(t, null) });
    // 出售
    const sx = px + 14 * s + bw + 8 * s;
    roundRect(ctx, sx, by, bw, bh, 8 * s);
    ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fill();
    ctx.strokeStyle = 'rgba(226,182,96,0.4)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = '#f3e3bc';
    ctx.fillText(`出售 ${Math.floor((t.spent || u.cost || 0) * 0.75)}`, sx + bw / 2, by + bh / 2);
    hits.push({ x: sx, y: by, w: bw, h: bh, fn: () => { const r = battle.sell(t.uid); if (r.ok) { selectedTower = null; refreshAfter(); } else toast(r.why); } });
    // 关闭
    const cx2 = px + pw - 14 * s - bw;
    roundRect(ctx, cx2, by, bw, bh, 8 * s);
    ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fill();
    ctx.fillStyle = 'rgba(226,200,150,0.86)';
    ctx.fillText('关闭', cx2 + bw / 2, by + bh / 2);
    hits.push({ x: cx2, y: by, w: bw, h: bh, fn: () => { selectedTower = null; } });

    // 转职按钮
    if (branches.length) {
      const bby = by + bh + 8 * s;
      const bbw = (pw - 28 * s - 8 * s * (branches.length - 1)) / branches.length;
      branches.slice(0, 2).forEach((br, i) => {
        const bx = px + 14 * s + i * (bbw + 8 * s);
        roundRect(ctx, bx, bby, bbw, bh, 8 * s);
        ctx.fillStyle = 'rgba(126,90,60,0.92)'; ctx.fill();
        ctx.strokeStyle = 'rgba(242,193,78,0.5)'; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = '#ffeec4';
        ctx.font = `${Math.round(10 * s)}px ${font_}`;
        let nm = `转职${i === 0 ? 'A' : 'B'}·${nameOf(br.branchId)}`;
        ctx.fillText(nm, bx + bbw / 2, bby + bh / 2);
        hits.push({ x: bx, y: bby, w: bbw, h: bh, fn: () => doUpgrade(t, br.branchId) });
      });
    }
  }

  function doUpgrade(t, branchId) {
    const r = battle.upgrade(t.uid, branchId || undefined);
    if (!r.ok) { toast(r.why || '无法升级'); if (!battle.towers.find((x) => x.uid === t.uid)) selectedTower = null; }
    else { if (branchId) toast('转职：' + nameOf(branchId)); refreshAfter(); }
  }

  function refreshAfter() { /* 面板与 HUD 每帧重绘，这里仅保持语义 */ }

  // ---------------- 暂停 / 结算 ----------------
  function drawPause(ctx) {
    ctx.fillStyle = 'rgba(8,5,3,0.72)'; ctx.fillRect(0, 0, W, H);
    const s = Math.max(0.92, Math.min(1.12, W / 390));
    const font_ = font();
    const pw = Math.min(W - 48 * s, 300 * s), ph = 208 * s;
    const px = (W - pw) / 2, py = (H - ph) / 2;
    roundRect(ctx, px, py, pw, ph, 14 * s);
    ctx.fillStyle = 'rgba(32,24,16,0.98)'; ctx.fill();
    ctx.strokeStyle = 'rgba(226,182,96,0.55)'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f6e3b6';
    ctx.font = `700 ${Math.round(17 * s)}px ${font_}`;
    ctx.fillText('已  暂  停', W / 2, py + 30 * s);
    const btn = (label, i, fn, primary) => {
      const bw = pw - 44 * s, bh = 38 * s;
      const bx = px + 22 * s, by = py + 56 * s + i * (bh + 10 * s);
      roundRect(ctx, bx, by, bw, bh, 10 * s);
      ctx.fillStyle = primary ? 'rgba(224,168,60,0.95)' : 'rgba(255,255,255,0.10)';
      ctx.fill();
      if (primary) ctx.fillStyle = '#231304'; else ctx.fillStyle = '#f3e3bc';
      ctx.font = `700 ${Math.round(13 * s)}px ${font_}`;
      ctx.fillText(label, bx + bw / 2, by + bh / 2);
      hits.push({ x: bx, y: by, w: bw, h: bh, fn });
    };
    btn('继  续', 0, () => { paused = false; }, true);
    btn('重 新 开 始', 1, () => { battleToMap(); startBattle(nodeId, {}); });
    btn('返 回 舆 图', 2, () => { battleToMap(); });
  }

  function drawResult(ctx) {
    const s = Math.max(0.92, Math.min(1.12, W / 390));
    const font_ = font();
    ctx.fillStyle = 'rgba(8,5,3,0.76)'; ctx.fillRect(0, 0, W, H);
    const pw = Math.min(W - 40 * s, 320 * s), ph = 288 * s;
    const px = (W - pw) / 2, py = (H - ph) / 2;
    roundRect(ctx, px, py, pw, ph, 14 * s);
    ctx.fillStyle = 'rgba(36,26,16,0.99)'; ctx.fill();
    ctx.strokeStyle = result.win ? 'rgba(242,193,78,0.7)' : 'rgba(212,96,66,0.7)';
    ctx.lineWidth = 1.6; ctx.stroke();

    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = result.win ? '#ffe9b8' : '#ffb39a';
    ctx.font = `700 ${Math.round(21 * s)}px ${font_}`;
    ctx.fillText(result.win ? '守 城 成 功' : '大 帐 失 守', W / 2, py + 36 * s);
    ctx.fillStyle = 'rgba(226,200,150,0.88)';
    ctx.font = `${Math.round(12 * s)}px ${font_}`;
    ctx.fillText(`第 ${result.node} 关 · 城防 ${result.hp}/${battle ? battle.maxHp : 20} · 击杀 ${result.kills} · 漏敌 ${result.leaked}`, W / 2, py + 66 * s);
    ctx.fillStyle = '#f2c14e';
    ctx.font = `700 ${Math.round(16 * s)}px ${font_}`;
    ctx.fillText(result.win ? '★'.repeat(result.stars || 0) + '☆'.repeat(3 - (result.stars || 0)) : '☆'.repeat(3), W / 2, py + 96 * s);
    ctx.fillStyle = 'rgba(226,200,150,0.8)';
    ctx.font = `${Math.round(11.5 * s)}px ${font_}`;
    ctx.fillText(result.win ? '进度与断点已保存到云端' : '调整布防再来一次，断点已保存上一波', W / 2, py + 122 * s);

    const bw = pw - 44 * s, bh = 38 * s;
    const btn = (label, i, fn, primary) => {
      const bx = px + 22 * s, by = py + 146 * s + i * (bh + 10 * s);
      roundRect(ctx, bx, by, bw, bh, 10 * s);
      ctx.fillStyle = primary ? 'rgba(224,168,60,0.95)' : 'rgba(255,255,255,0.10)';
      ctx.fill();
      ctx.fillStyle = primary ? '#231304' : '#f3e3bc';
      ctx.font = `700 ${Math.round(13 * s)}px ${font_}`;
      ctx.fillText(label, bx + bw / 2, by + bh / 2);
      hits.push({ x: bx, y: by, w: bw, h: bh, fn });
    };
    if (result.win) {
      const next = result.node + 1;
      const hasNext = next <= (env.levels() || []).length;
      btn(hasNext ? `进 军 第 ${next} 关` : '返 回 舆 图', 0, () => {
        battleToMap();
        if (hasNext) startBattle(next, {}); 
      }, true);
      btn('再 战 一 次', 1, () => { battleToMap(); startBattle(result.node, {}); });
      btn('返 回 舆 图', 2, () => { battleToMap(); });
    } else {
      btn('再 战 一 次', 0, () => { battleToMap(); startBattle(result.node, {}); }, true);
      btn('返 回 舆 图', 1, () => { battleToMap(); });
    }
  }

  function drawBanners(ctx) {
    if (!banners.length) return;
    const b = banners[banners.length - 1];
    const s = Math.max(0.9, Math.min(1.12, W / 390));
    const p = b.t < 0.16 ? b.t / 0.16 : b.t > b.dur - 0.24 ? Math.max(0, (b.dur - b.t) / 0.24) : 1;
    const y = view.hudH + 18 * s + (1 - p) * -12 * s;
    ctx.save();
    ctx.globalAlpha = p;
    const bw = Math.min(W - 60 * s, 260 * s), bh = 44 * s;
    const bx = (W - bw) / 2;
    roundRect(ctx, bx, y, bw, bh, 10 * s);
    ctx.fillStyle = 'rgba(30,21,12,0.94)'; ctx.fill();
    ctx.strokeStyle = 'rgba(242,193,78,0.6)'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffe9b8';
    ctx.font = `700 ${Math.round(13 * s)}px ${font()}`;
    ctx.fillText(b.title, W / 2, y + bh * 0.36);
    if (b.tip) {
      ctx.fillStyle = 'rgba(230,208,170,0.85)';
      ctx.font = `${Math.round(10 * s)}px ${font()}`;
      ctx.fillText(b.tip, W / 2, y + bh * 0.7);
    }
    ctx.restore();
  }

  function drawToasts(ctx) {
    if (!toasts.length) return;
    const s = Math.max(0.9, Math.min(1.12, W / 390));
    toasts.forEach((t, i) => {
      const p = Math.min(1, t.t / 0.14) * Math.min(1, (t.dur - t.t) / 0.2);
      const y = H * 0.4 + i * 34 * s;
      ctx.save();
      ctx.globalAlpha = clamp(p, 0, 1);
      ctx.font = `600 ${Math.round(12 * s)}px ${font()}`;
      const tw = Math.min(W - 40 * s, ctx.measureText(t.msg).width + 24 * s);
      roundRect(ctx, (W - tw) / 2, y - 15 * s, tw, 30 * s, 15 * s);
      ctx.fillStyle = 'rgba(14,42,48,0.92)'; ctx.fill();
      ctx.strokeStyle = 'rgba(221,169,83,0.7)'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = '#ffe9b8'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(t.msg, W / 2, y);
      ctx.restore();
    });
  }

  // ---------------- 交互 ----------------
  function padTap(d) {
    if (!battle) return;
    if (selectedTower) {
      const t = battle.towers.find((x) => x.uid === selectedTower);
      if (t && battle.units[t.unitId] && battle.units[t.unitId].mobile) {
        const r = battle.relocate(t.uid, d.id);
        if (r.ok) { toast('迁徙完成'); selectedTower = t.uid; return; }
        toast(r.why || '无法迁徙');
      }
    }
    if (!selectedUnit) {
      // 未选兵种：点塔位提示
      if (battle.pads.find((p) => p.id === d.id && p.towerUid)) return;
      toast(battle.phase === 'prep' ? '先在下方选兵种' : '交战中，先选兵种再建');
      return;
    }
    const r = battle.build(d.id, selectedUnit);
    if (r.ok) {
      const t = r.tower;
      selectedTower = t.uid;
      activePad = null;
      toast(`${(battle.units[selectedUnit] || {}).name || '守军'} 已布防`);
    } else {
      toast(r.why || '无法建造');
    }
  }

  function towerTap(t) {
    if (!battle) return;
    if (selectedUnit) { padTapFromTower(t); return; }
    selectedTower = selectedTower === t.uid ? null : t.uid;
  }
  function padTapFromTower(t) {
    selectedTower = t.uid;
    selectedUnit = null;
    toast('塔位已占用 · 可升级或出售');
  }

  function stageTap(x, y) {
    if (!battle) return;
    // 空白点击：取消选择；命中塔/塔位由各自命中区处理
    selectedUnit = null;
    selectedTower = null;
  }

  function castHeroUlt(heroId) {
    if (!battle) return;
    const r = battle.castUlt(heroId);
    if (!r || !r.ok) { toast((r && r.why) || '尚未就绪'); return; }
    const hero = battle.heroes.find((h) => h.id === heroId);
    banner(`${hero ? hero.name : '名将'} · ${hero ? hero.ult || '大招' : '大招'}`, r.support ? '全军受令' : '箭雨齐发', 1.1);
  }

  function earlyWave() {
    if (!battle || battle.phase !== 'prep') return;
    const before = battle.gold;
    try {
      battle.earlyStart();
    } catch (e) {}
    const gained = Math.max(0, Math.round(battle.gold - before));
    banner('提前出兵', gained ? `军饷 +${gained}` : '全军突击', 1.1);
  }

  function tap(x, y, r, w, h) {
    let hit = null;
    for (let i = hits.length - 1; i >= 0; i--) {
      const it = hits[i];
      if (x >= it.x && x <= it.x + it.w && y >= it.y && y <= it.y + it.h) { hit = it; break; }
    }
    if (hit && hit.fn) { hit.fn(); return; }
    if (hit && hit.stage) { stageTap(x, y); return; }
    stageTap(x, y);
  }

  function draw(ctx, w, h, regs, time) {
    W = w; H = h; regions = regs || regions;
    hits = [];
    if (mode === 'battle' && battle && levelObj) {
      if (view.w < 1 || view.nodeId !== nodeId) battleLayout();
      drawBattle(ctx, W, H, time);
    } else {
      drawMap(ctx, W, H, time);
    }
  }

  function enter() {
    // 从 Feed 进入详情：默认停在舆图；容器冷启动（直接详情）同样从舆图开始
    if (mode === 'battle' && !battle) mode = 'map';
    if (!regions) layout(W, H, null);
  }

  return { layout, draw, update, tap, enter };
}
