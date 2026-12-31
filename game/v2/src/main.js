// v2 主控制器：屏幕路由 / 战场装配 / 交互 / HUD / 统一模拟时钟 / 存档 / 测试接口
// 时钟纪律：所有模拟与动画推进只用 dtSim = dtReal × speed（暂停=0）；FX/动画/弹体全部走同一模拟时钟。
import { loadData, loadLevel, loadLevelIndex, level, content, mechanics, balance, unitDefsFor, heroDefFor, bossDefFor, envDefFor, nameOf , branchDefsFor, phaseInheritanceOf} from './data.js';
import { Battle, serializeBattle, deserializeBattle, setAnimMeta } from './engine.js';
import { Route, hitDisks } from './path.js';
import { loadSave, update, markCoach, setCheckpoint, clearCheckpoint, setSetting, resetSave, TECH_TREE, TALENTS, SYNERGY_LORE, RECRUIT_COST, heroStarsOf, modsFromSave, settleTribute, dailyCheckin } from './save.js';
import { Scene } from './scene.js';
import { SpriteUnits } from './units2d.js';
import { TapRewardAd } from './taptap-ads.js';

const $ = (sel, root) => (root || document).querySelector(sel);
const $$ = (sel, root) => [...(root || document).querySelectorAll(sel)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const App = {
  level: null, levelFile: null, levelList: [], unlockEntry: null,
  modelManifest: null, v2manifest: null,
  battle: null, scene: null, route: null,
  view: null,
  selectedUnit: null, selectedTower: null, activePad: null,
  coachKey: '', coachShown: false,
  running: false, rafId: 0, lastTs: 0,
  bannerTimer: 0,
  audioCtx: null, audioOn: false,
  // 自适应性能
  perf: { acc: 0, frames: 0, dprCap: 2, skip: false },
  lastCheckpointAt: -1,
};

// ---------- 启动 ----------
async function boot() {
  App.level = await loadData();
  App.levelList = await loadLevelIndex().catch(() => []);
  if (!App.levelList.length) {
    App.levelList = [{ file: 'level_01_苍狼原.json', id: 'v2_lv01', name: App.level.level.name, zone: App.level.level.zone, waves: App.level.level.waveCount, castleHp: App.level.level.castleHp, startGold: App.level.level.startGold, unitsAvailable: ['v2_crossbow','v2_sapper','v2_drum'], heroesUnlocked: ['hero_jelme'], heroSlots: 1 }];
  }
  const save = loadSave();
  App.scene = new Scene($('#units3d'));
  App.spriteUnits = new SpriteUnits();
  App.spriteUnits.loadManifest('./assets/fallback/');
  $('#opt-sound').checked = save.settings.sound;
  $('#opt-lowfx').checked = save.settings.lowFx;
  App.scene.lowFx = save.settings.lowFx;
  // 降级渲染档：?lowfx=1 显式启用；XHS 构建（GLB 桩）默认强制精灵档
  App.useSprites = new URLSearchParams(location.search).get('lowfx') === '1' || __V2_XHS__ === true; // esbuild define：xhs 构建 true，其它 false
  // UI 图集
  loadUi();
  // 数据/动画元数据
  App.modelManifest = await fetch('./data/manifest_models.json').then(r => r.ok ? r.json() : { models: [] });
  App.v2manifest = await fetch('./data/manifest_v2models.json').then(r => r.ok ? r.json() : null);
  App.fidelityOverrides = await fetch('./data/fidelity-overrides.json').then(r => r.ok ? r.json().then(j => j.overrides) : null).catch(() => null);
  if (App.v2manifest) setAnimMeta(Object.fromEntries(App.v2manifest.map(m => [m.assetId, { releaseTime: m.releaseTime }])));
  bindGlobal();
  bindStage();
  renderHome(save);
  window.addEventListener('resize', onViewportChange);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', onViewportChange);
  window.addEventListener('orientationchange', () => setTimeout(onViewportChange, 120));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && App.battle && !App.battle.finished) {
      App.battle.paused = true;
      $('#pause-overlay').classList.remove('hidden');
      refreshHud();
    }
  });
  // 音频：用户手势后激活
  document.addEventListener('pointerdown', () => {
    if (App.audioOn) return;
    App.audioOn = true;
    try { App.audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { App.audioCtx = null; }
  }, { once: true });
}
function onViewportChange() {
  renderHome(loadSave());
  if (!$('#screen-battle').classList.contains('hidden')) layoutBattle();
}

function showScreen(id) {
  for (const s of $$('.screen')) s.classList.add('hidden');
  $('#' + id).classList.remove('hidden');
}

// ---------- 首页（UI 图集图标，无 Emoji） ----------
function iconHtml(id, size, cls) {
  return `<span class="ui-icon ${cls || ''}" style="width:${size}px;height:${size}px;background-size:${size * 12}px ${size}px;background-position:-${(id % 12) * size}px 0"></span>`;
}
function renderHome(save) {
  const tribute = settleTribute(save); // 离线纳贡：入场结算，国库金 2/h，上限 16h
  const cleared = Object.keys(save.progress || {}).length;
  $('#home-record').textContent = cleared ? `已通关 ${cleared}/20 · 继续征伐` : '初来苍狼原，等你写下第一笔战功';
  const cp = save.checkpoint;
  const btn = $('#btn-continue');
  if (cp && cp.node != null && cp.snapshot) {
    btn.classList.remove('hidden');
    btn.textContent = `继 续 战 斗（第 ${cp.node} 关 · 第 ${(cp.waveIdx || 0) + 1} 波）`;
    btn.onclick = () => startBattle(cp.node, { resume: true });
  } else {
    btn.classList.add('hidden');
    btn.onclick = null;
  }
  const W = window.innerWidth, H = window.innerHeight;
  const bh = W * 4 / 3, by = H * 0.398 - bh * 0.43;
  const art = $('#home-art');
  art.style.top = by + 'px';
  art.style.height = bh + 'px';
}

function bindGlobal() {
  $('#btn-start').addEventListener('click', () => renderSelect(loadSave()));
  $('#btn-roster').addEventListener('click', () => openModal('名将图鉴 · 者勒蔑', `<p><b>${esc(nameOf('hero_jelme'))}</b>（R·开荒）</p><p>第 ${App.level.hero.unlockWave} 波自动驻守输出塔，提供攻速光环；主动大招「${esc(App.level.hero.ult)}」：箭雨打击最前方 6 名敌人。</p><p>首关英雄于第 ${App.level.hero.unlockWave} 波解锁。</p>`));
  $('#btn-realm').addEventListener('click', () => openRealmModal());
  $('#btn-guide').addEventListener('click', () => openModal('军阵要略', `<p>· 点选路边 <b>＋</b> 塔位建造，不可在道路与禁建区布防。</p><p>· 军饷来自击杀、波奖与「提前出兵」奖励；出售返还 75%。</p><p>· 守住 8 波且城防 &gt; 0 即胜；漏怪扣城防，归零败退。</p><p>· 弯道内敌人暴露在塔火下最久——交叉火力胜过直线堆塔。</p>`));
  $('#btn-settings-home').addEventListener('click', () => openModal('设置', `<p>· 音效：${$('#opt-sound').checked ? '开' : '关'}（战斗中可切换）</p><p>· 低画质：${$('#opt-lowfx').checked ? '开' : '关'}（减少特效，保留可辨识）</p><p>设置与进度保存在本机。</p>`));
  $('#btn-select-back').addEventListener('click', () => { showScreen('screen-home'); renderHome(loadSave()); });
}

// ---------- 选关 ----------
function renderSelect(save) {
  const list = $('#select-list');
  const progress = save.progress || {};
  const done = Object.keys(progress).length;
  list.innerHTML = App.levelList.map((lv, i) => {
    const node = i + 1;
    const stars = progress['N' + String(node).padStart(2, '0')] ? progress['N' + String(node).padStart(2, '0')].stars : 0;
    const unlocked = node === 1 || stars > 0 || progress['N' + String(node - 1).padStart(2, '0')];
    return `
    <div class="sel-card ${unlocked ? '' : 'locked'}">
      <div class="sel-num" ${unlocked ? '' : 'style="background:#5a6a63;border-color:#3a453f;color:#c8d0c8"'}>${node}</div>
      <div class="sel-info">
        <b>${esc(lv.name)}</b>
        <small>${unlocked ? `${lv.zone ? esc(lv.zone) + ' · ' : ''}${lv.waves} 波 · 城防 ${lv.castleHp} · 开局 ${lv.startGold} 金` : '通关上一节点后解锁'}</small>
      </div>
      <div class="sel-stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</div>
      <button class="plaque small sel-go" data-node="${node}" ${unlocked ? '' : 'disabled'}>${stars ? '再挑战' : '出击'}</button>
    </div>`;
  }).join('');
  showScreen('screen-select');
  for (const btn of $$('.sel-go[data-node]', list)) {
    btn.addEventListener('click', () => startBattle(parseInt(btn.dataset.node, 10)));
  }
}

// 断点选择弹窗：继续（完整快照恢复）/ 重开（清断点新局）
function openResumeChooser(node) {
  openModal('检测到未完成战局', `<p>第 ${node} 关存在波次断点。</p><div style="display:flex;gap:10px;margin-top:10px">
    <button id="cp-resume" class="plaque primary" style="flex:1;min-height:44px">继续战斗</button>
    <button id="cp-restart" class="plaque" style="flex:1;min-height:44px">重新开始</button>
  </div>`);
  $('#cp-resume').addEventListener('click', () => { closeModal(); startBattle(node, { resume: true }); });
  $('#cp-restart').addEventListener('click', () => { closeModal(); startBattle(node, { restart: true }); });
}

// ---------- 平台奖励适配：XHS 自愿赞赏（9.53.3+）/ TapTap 激励视频免费补给（非强制、无付费墙） ----------
function ymdToday() { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }
function isXhsEnv() {
  try {
    const x = typeof window !== 'undefined' && window.xhs;
    return !!(x && x.miniTool && typeof x.miniTool.rewardAuthor === 'function');
  } catch (e) { return false; }
}
function xhsClientVersion() {
  try {
    const x = window.xhs;
    const b = Number(x && x.launchOptions && x.launchOptions.miniToolEnv && x.launchOptions.miniToolEnv.buildVersion) || 0;
    return Math.floor(b / 1000);
  } catch (e) { return 0; }
}
// 小红书自愿赞赏：仅发布开启赞赏且客户端 9.53.3+ 时展示入口，不强制、不影响玩法与奖励
function xhsRewardReady() { return isXhsEnv() && xhsClientVersion() >= 9533; }
function xhsRequestReward() {
  return new Promise(function (resolve) {
    try {
      if (!xhsRewardReady()) { resolve({ ok: false, errMsg: '当前版本暂不支持赞赏' }); return; }
      Promise.resolve(window.xhs.miniTool.rewardAuthor()).then(function () { resolve({ ok: true }); }).catch(function (err) { resolve({ ok: false, errMsg: (err && err.errMsg) || '当前暂不支持赞赏' }); });
    } catch (err) { resolve({ ok: false, errMsg: '当前暂不支持赞赏' }); }
  });
}
// TapTap 激励视频免费补给：仅玩家点击时调用；isEnded===true 才发奖；取消/失败不发奖、不关弹窗；无宿主时本地计时模拟
function tapAdAvailable() { return __TAPTAP_ADS__ === true && TapRewardAd.available(); }
function adRewardClaimedToday() {
  const save = loadSave();
  const ar = save.progression && save.progression.adReward;
  return !!(ar && ar.lastDay === ymdToday());
}
function grantFreeSupply() {
  const today = ymdToday();
  update(function (s) {
    s.progression.gold = (s.progression.gold || 0) + 30;
    s.progression.horseshoes = (s.progression.horseshoes || 0) + 1;
    s.progression.adReward = { lastDay: today, count: ((s.progression.adReward && s.progression.adReward.count) || 0) + 1 };
  });
  toast('免费补给已领取：国库金 +30，马蹄银 +1');
}
// 返回：'tap' 弹出宿主激励视频（结果异步发奖）/ 'local' 本地模拟计时（1.2s 自动发奖）/ 'done' 今日已领 / 'error'
function claimFreeSupply() {
  if (adRewardClaimedToday()) { toast('今日免费补给已领取，明天再来（不影响正常游玩）'); return 'done'; }
  if (tapAdAvailable()) {
    TapRewardAd.show().then(function (res) {
      if (res && res.isEnded === true) { grantFreeSupply(); if (App.modalOpen === 'realm') openRealmModal(); }
      else toast('未看完视频，本次不发奖（不影响游玩）');
    }).catch(function (err) { toast((err && err.errMsg) || '激励视频暂不可用，可继续正常游玩'); });
    return 'tap';
  }
  // 无广告宿主：本地模拟计时（免费、不阻断），完成后发奖
  toast('免费补给准备中（1.2 秒）…');
  setTimeout(function () {
    if (adRewardClaimedToday()) return;
    grantFreeSupply();
    if (App.modalOpen === 'realm') openRealmModal();
  }, 1200);
  return 'local';
}

// ---------- 汗国经营（养成系统主面板：离线纳贡/科技树/招募/分封/签到/羁绊） ----------
function openRealmModal() {
  const save = loadSave();
  const p = save.progression;
  const tab = App.realmTab || 'tribute';
  const tabs = [['tribute', '纳贡'], ['tech', '科技树'], ['recruit', '招募'], ['enfeoff', '分封'], ['checkin', '签到']];
  let body = `<div class="realm-tabs">` + tabs.map(t => `<button class="plaque small ${tab === t[0] ? 'primary' : ''}" data-tab="${t[0]}">${t[1]}</button>`).join('') + `</div><div class="realm-body">`;
  if (tab === 'tribute') {
    const cleared = Object.keys(save.progress).length;
    const rate = 2 + Math.floor(cleared / 4);
    body += `<p>国库金 ◉${p.gold} · 马蹄银 ◆${p.horseshoes} · 丝绸 ✦${p.silk} · 长生天之印 ✧${p.mandate}</p>
    <p>离线纳贡：每小时 ◉${rate}，上限 16 小时（已结算入库）。</p>
    <p>来源：国库金=战斗结余 5%；马蹄银=关卡首通；丝绸=羁绊达成；长生天之印=Boss 首杀。</p>
    ${__PLAY_COMMUNITY__ === true ? '' : `<div class="realm-row"><b>免费补给</b><small>每日一次 · 自愿观看，不影响任何玩法</small><button class="plaque small" id="realm-ad">${adRewardClaimedToday() ? '今日已领' : (tapAdAvailable() ? '观看视频领取' : '领取免费补给')}</button></div>` + (xhsRewardReady() ? `<div class="realm-row"><b>赞赏支持</b><small>喜欢这款小工具？可自愿赞赏，不影响玩法与奖励</small><button class="plaque small" id="realm-xhs-reward">赞赏</button></div>` : '')}`;
  } else if (tab === 'tech') {
    body += `<p>四大汗国科技树（12 项，马蹄银升级，效果永久）：</p>` + TECH_TREE.map(t => {
      const lv = (p.tech || {})[t.id] || 0;
      const can = p.horseshoes >= t.cost;
      return `<div class="realm-row"><b>${t.name}</b><small>${t.desc} · ◆${t.cost}</small><button class="plaque small" data-tech="${t.id}" ${lv || !can ? 'disabled' : ''}>${lv ? '已研究' : '研究'}</button></div>`;
    }).join('');
  } else if (tab === 'recruit') {
    const roster = (content().heroes.schedule || []);
    body += `<p>名将招募与升星（马蹄银；升星提升驻守光环与大招 5%/星）：</p>` + roster.map(h => {
      const st = heroStarsOf(save, h.hero);
      const rar = ({ R: 1, SR: 3, SSR: 5 })[(balance().heroes[h.hero] || {}).rarity] || 1;
      const can = p.horseshoes >= rar;
      return `<div class="realm-row"><b>${nameOf(h.hero)}</b><small>${'★'.repeat(st) || '未招募'} · 解锁 N${h.unlockLevel}</small><button class="plaque small" data-recruit="${h.hero}" data-cost="${rar}" ${!can ? 'disabled' : ''}>${st ? '升星' : '招募'} ◆${rar}</button></div>`;
    }).join('');
  } else if (tab === 'enfeoff') {
    body += `<p>分封：将已通关节点分封给名将，离线纳贡速率 +1/h/节点（长生天之印点天赋）。</p>` + Object.keys(save.progress).map(nid => {
      const cur = (p.enfeoff || {})[nid];
      const opts = `<option value="">未分封</option>` + (content().heroes.schedule || []).map(h => `<option value="${h.hero}" ${cur === h.hero ? 'selected' : ''}>${nameOf(h.hero)}</option>`).join('');
      return `<div class="realm-row"><b>${nid}</b><select class="realm-sel" data-node="${nid}">${opts}</select></div>`;
    }).join('');
  } else if (tab === 'checkin') {
    const r = dailyCheckin(save);
    body += `<p>签到：每日 ◉20 + ◆1，连续 7 天加倍。当前连签 ${p.checkin.streak} 天。</p>` + (r ? `<p class="realm-gain">今日已领：◉${r.gold} ◆${r.horseshoes}</p>` : '<p>今日已签到。</p>');
  }
  body += `</div><div class="realm-syn"><p>羁绊（7 条，对局内按在场兵种自动激活，达成 +1 丝绸）：</p>` + SYNERGY_LORE.map(s2 => `<span class="syn-chip">${s2.name}</span>`).join('') + `</div>`;
  openModal('汗国经营', body);
  for (const tb of $$('.realm-tabs [data-tab]')) tb.addEventListener('click', () => { App.realmTab = tb.dataset.tab; openRealmModal(); });
  for (const bt of $$('[data-tech]')) bt.addEventListener('click', () => {
    const t = TECH_TREE.find(x => x.id === bt.dataset.tech);
    if (!t || p.horseshoes < t.cost) return;
    update(s => { s.progression.horseshoes -= t.cost; s.progression.tech[t.id] = 1; });
    toast('已研究 ' + t.name); openRealmModal();
  });
  for (const bt of $$('[data-recruit]')) bt.addEventListener('click', () => {
    const cost = parseInt(bt.dataset.cost, 10);
    if (p.horseshoes < cost) return;
    update(s => { s.progression.horseshoes -= cost; s.progression.heroes[bt.dataset.recruit] = (s.progression.heroes[bt.dataset.recruit] || 0) + 1; });
    toast(nameOf(bt.dataset.recruit) + ' 招募成功'); openRealmModal();
  });
  for (const sel of $$('.realm-sel')) sel.addEventListener('change', () => {
    update(s => { s.progression.enfeoff = s.progression.enfeoff || {}; s.progression.enfeoff[sel.dataset.node] = sel.value || null; });
  });
  if (__PLAY_COMMUNITY__ !== true) {
    const adBtn = $('#realm-ad');
    if (adBtn) adBtn.addEventListener('click', () => { claimFreeSupply(); });
    const xhsBtn = $('#realm-xhs-reward');
    if (xhsBtn) xhsBtn.addEventListener('click', () => {
      xhsRequestReward().then(r => { toast(r && r.ok ? '感谢你的支持' : ((r && r.errMsg) || '当前暂不支持赞赏')); });
    });
  }
}

// ---------- 弹窗 ----------
function openModal(title, bodyHtml) {
  App.modalOpen = title === '汗国经营' ? 'realm' : 'other';
  const root = $('#modal-root');
  root.innerHTML = `<div class="modal-card"><button class="modal-close" aria-label="关闭">✕</button><h3>${esc(title)}</h3>${bodyHtml}</div>`;
  root.style.display = 'flex';
  $('.modal-close', root).addEventListener('click', closeModal);
  root.addEventListener('click', e => { if (e.target === root) closeModal(); });
}
function closeModal() { App.modalOpen = null; const r = $('#modal-root'); r.innerHTML = ''; r.style.display = 'none'; }

// ---------- 视口/安全区 ----------
function layoutBattle() {
  // 安全区真实扣除：HUD 高度 = 56px + 顶部安全区；建造栏高度 = 内容 + 底部安全区
  const vs = window.visualViewport;
  const W = Math.round(vs ? vs.width : window.innerWidth);
  const H = Math.round(vs ? vs.height : window.innerHeight);
  const ins = readInsets();
  const topInset = ins.top, bottomInset = ins.bottom;
  const hudH = Math.round(52 + topInset);
  const stageEl = $('#stage');
  const barEl = $('#battle-bottom');
  const measuredBar = barEl ? barEl.offsetHeight : 0;
  const barH = Math.round(measuredBar > 0 ? measuredBar : 138 + bottomInset); // 内容驱动：信息行 + 84px 卡片 + padding；含安全区
  const availW = W - ins.left - ins.right;
  stageEl.style.marginLeft = ins.left + 'px';
  stageEl.style.width = availW + 'px';
  const availH = H - hudH - barH;
  // 地图上下安全留白 8px（垂直居中）：底部棋子/选中光环/Boss 大招特效不被 stage 下沿裁切
  const SAFE_V = 8;
  const s = Math.min(availW / 100, Math.max(10, availH - 2 * SAFE_V) / 178);
  const left = (availW - 100 * s) / 2;
  const top = Math.max(SAFE_V, (availH - 178 * s) / 2);
  App.view = { W: availW, H: availH, scale: s, left, top, topLocal: top, bottom: top + 178 * s, safeMargin: SAFE_V, insets: ins, nodeId: App.unlockEntry ? App.levelList.findIndex(x => x.file === App.levelFile) + 1 : 1, disks: hitDisks(App.level.pads, { left, top, scale: s }, Array.isArray(App.level.road.waypoints[0][0]) ? App.level.road.waypoints.flat() : App.level.road.waypoints, App.level.world.roadWidth, App.level.noBuildZones) };
  document.documentElement.style.setProperty('--hud-h', hudH + 'px');
  document.documentElement.style.setProperty('--bar-h', barH + 'px');
  stageEl.style.height = availH + 'px';
  const dpr = Math.min(App.perf.dprCap, window.devicePixelRatio || 1);
  App.scene.viewScale = s;
  App.scene.resize(availW, availH, dpr);
  drawGround();
}
function cssInset(name) {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name);
  return v ? parseFloat(v) || 0 : 0;
}
// 安全区四边：CSS 变量唯一取数缝（--sa-*），桌面 env 恒 0；测试注入同名变量即走同一适配链
function readInsets() {
  return { top: cssInset('--sa-top'), bottom: cssInset('--sa-bottom'), left: cssInset('--sa-left'), right: cssInset('--sa-right') };
}
const proj = (x, y) => [App.view.left + x * App.view.scale, App.view.top + y * App.view.scale];
// 屏幕坐标 → stage 内坐标（含 HUD 偏移，供触控用）
const projToScreen = (x, y) => { const [a, b] = proj(x, y); return [a, b + App.view.stageOffsetY]; };

let groundCache = {};
function routesOf(wp) { return (Array.isArray(wp[0][0]) ? wp : [wp]).map(w => new Route(w)); }
const REGION_ENV = { court: 'clear', red_sands: 'sandstorm', frost: 'ice_river', jungle: 'jungle_mud' };
function regionFileFor(env) {
  if (env === 'clear') return 'court.webp';
  if (env === 'sandstorm') return 'red_sands.webp';
  if (env === 'ice_river') return 'frost.webp';
  if (env === 'jungle_mud') return 'jungle.webp';
  return null;
}
function loadGround(file) {
  if (groundCache[file]) return groundCache[file];
  groundCache[file] = new Promise(res => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => res(null);
    img.src = file;
  });
  return groundCache[file];
}
function groundFileForLevel(node) {
  if (node === 1) return './assets/art/field_01_bleed.webp';
  const env = App.level.level.env;
  const region = palettes08?.levels.find(p => p.id === App.unlockEntry?.id);
  const f = region ? region.tile + '.webp' : (regionFileFor(env) || ({siege_wall:'red_sands.webp',typhoon:'frost.webp',feigned_retreat:'court.webp'})[env]);
  return f ? './assets/regions/' + f : null;
}
let regionsManifest = null, propsSheet = null;
function loadRegionsManifest() {
  if (regionsManifest) return regionsManifest;
  regionsManifest = fetch('./data/regions_manifest.json').then(r => r.ok ? r.json() : null).catch(() => null);
  return regionsManifest;
}
let fxImg = null, padsImg = null, iconsImg = null;
let rosterCards = [];
function loadUi() {
  if (!fxImg) { fxImg = new Image(); fxImg.src = './assets/fx/battle.png'; App.scene.fxImg = fxImg; }
  if (!padsImg) { padsImg = new Image(); padsImg.src = './assets/ui/pads.png'; }
  if (!iconsImg) { iconsImg = new Image(); iconsImg.src = './assets/ui/icons.png'; }
  if (!rosterCards.length) {
    const img = new Image();
    img.onload = () => {
      for (let i = 0; i < 5; i++) {
        const c = document.createElement('canvas');
        c.width = 160; c.height = 160;
        c.getContext('2d').drawImage(img, i * 160, 0, 160, 160, 0, 0, 160, 160);
        rosterCards[i] = c.toDataURL();
      }
      renderBuildBar();
    };
    img.src = './assets/ui/roster.png';
  }
}

function drawGround() {
  const c = $('#scene');
  const dpr = Math.min(App.perf.dprCap, window.devicePixelRatio || 1);
  c.width = App.view.W * dpr; c.height = App.view.H * dpr;
  const ctx = c.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#7a9b42'; ctx.fillRect(0, 0, App.view.W, App.view.H);
}

function renderBuildBar() {
  const bar = $('#build-bar');
  const b = App.battle;
  const defs = b ? b.units : unitDefsFor(App.unlockEntry);
  // levelUnlocks 消费链（P2-2）：levels.json 由 content_manifest.levelUnlocks 派生（构建期 flatten），
  // 运行时经 App.levelList[i].unitsAvailable → unitDefsFor → Battle.units → 建造栏/引擎；此处与权威表对账。
  const avail = (App.unlockEntry && App.unlockEntry.unitsAvailable) || ['v2_crossbow', 'v2_sapper', 'v2_drum'];
  const auth = content() && content().levelUnlocks && content().levelUnlocks.find(u => u.id === (App.unlockEntry && App.unlockEntry.id));
  if (auth && JSON.stringify(auth.unitsAvailable) !== JSON.stringify(avail)) {
    console.error('[v2] levelUnlocks 对账不一致', auth.id, auth.unitsAvailable, avail);
  }
  const cards = avail.slice(0, 11); // 11 兵种槽位全量（按关解锁）
  const unlockedNames = { v2_crossbow: 0, v2_sapper: 1, v2_drum: 2, v2_fire: 3, v2_bolt: 4 };
  bar.innerHTML = cards.map((id) => {
    if (!id) return `<button class="build-card locked" disabled><span class="bc-name">—</span><span class="bc-cost">—</span></button>`;
    const u = defs[id];
    if (!u) return `<button class="build-card locked" disabled><img src="" alt=""><span class="bc-name">${esc(id)}</span><span class="bc-cost">未实装</span></button>`;
    const ci = unlockedNames[id] != null ? unlockedNames[id] : 0;
    const poor = b && b.gold < u.cost;
    return `
    <button class="build-card ${App.selectedUnit === id ? 'sel' : ''} ${poor ? 'poor' : ''}" data-unit="${id}">
      <img src="${rosterCards[ci] || ''}" alt="">
      <span class="bc-name">${esc(u.name)}</span>
      <span class="bc-cost"><span class="ui-icon" style="width:12px;height:12px;background-size:144px 12px;background-position:-12px 0;vertical-align:-1px"></span> ${u.cost}</span>
    </button>`;
  }).join('');
  for (const el of $$('.build-card[data-unit]', bar)) {
    el.addEventListener('click', () => {
      const id = el.dataset.unit;
      App.selectedUnit = App.selectedUnit === id ? null : id;
      renderBuildBar();
      updateHint();
    });
  }
}

function updateHint() {
  const b = App.battle;
  if (!b) return;
  if (App.selectedTower) { $('#build-hint').textContent = '塔位操作'; return; }
  if (App.selectedUnit) {
    const u = (b && b.units) ? b.units[App.selectedUnit] : null;
    if (!u) return;
    $('#build-hint').textContent = `${u.name} · 射程 ${u.range}`;
    return;
  }
  $('#build-hint').textContent = b.phase === 'prep' ? '点选路边的 + 布防' : '敌军来袭！';
}

const tacticalHint = {
  v2_crossbow:'连续射击单个目标，适合布置在弯道内侧。',
  v2_sapper:'投石造成范围伤害，适合迎击密集敌群。',
  v2_drum:'战鼓强化周围守军，靠近主力布置。',
  v2_fire:'火油持续灼烧地面，压制成群敌人。',
  v2_bolt:'重弓可贯穿直线上的多个目标。',
  v2_rider:'可迁徙到空塔位，灵活支援薄弱路段。',
  v2_guard:'召唤步兵拦截敌军，掩护后方守军。',
  v2_beast:'针对巨兽，按目标生命值造成额外伤害。',
  v2_siege:'攻击护盾与重甲目标时获得加成。',
  v2_court:'提高周围击杀敌军获得的军饷。',
  v2_vassal:'召唤协防兵力，降低西亚兵种开销。'
};
function renderTowerPanel() {
  const panel = $('#tower-panel');
  const b = App.battle;
  if (!App.selectedTower) { panel.classList.add('hidden'); return; }
  const t = b.towers.find(x => x.uid === App.selectedTower);
  if (!t) { App.selectedTower = null; panel.classList.add('hidden'); return; }
  const u = b.units[t.unitId];
  if (!u) { App.selectedTower = null; panel.classList.add('hidden'); return; }
  const range = (t.branchStats && t.branchStats.range) || (u.range + (t.level >= 2 && u.upgrade && u.upgrade.rangeAdd ? (u.upgrade.rangeAdd[t.level - 2] || 0) : 0));
  let nextCost = 0;
  if (t.level < 3) nextCost = Math.round(u.upgrade?.[t.level === 1 ? 'lv2' : 'lv3'] * b.discount());
  const branches = (t.level >= 3 && !t.branch) ? (b.branchDefs[t.unitId] || []) : [];
  const branchBtns = branches.length
    ? `<div class="tp-branch">` + branches.map((br, i) => `<button class="plaque" data-branch="${esc(br.branchId)}">转职${i === 0 ? 'A' : 'B'}·${esc(nameOf(br.branchId))}</button>`).join('') + `</div>`
    : (t.branch ? `<div class="tp-stats">转职：${esc(nameOf(t.branch))}</div>` : '');
  const relocateBtn = u.mobile ? `<button class="plaque" id="tp-move" ${b.time < t.relocateCdUntil ? 'disabled' : ''}>迁徙${b.time < t.relocateCdUntil ? '(CD)' : ''}</button>` : '';
  panel.classList.remove('hidden');
  panel.innerHTML = `
    <div class="tp-head"><b>${esc(u.name)}</b><small>Lv${t.level} · 射程 ${range}</small></div>
    <div class="tp-stats">${esc(t.branch ? '' : tacticalHint[t.unitId] || u.note || '')}</div>
    ${branchBtns}
    <div class="tp-actions">
      <button class="plaque primary" id="tp-up" ${t.level >= 3 || !Number.isFinite(nextCost) ? 'disabled' : ''}>${branches.length ? '可转职' : (t.level >= 3 || !Number.isFinite(nextCost)) ? '已满级' : '升级 ' + nextCost + '金'}</button>
      ${relocateBtn}
      <button class="plaque" id="tp-sell">出售 ${Math.floor((t.spent || u.cost) * 0.75)}金</button>
      <button class="plaque" id="tp-close">关闭</button>
    </div>`;
  if (u.mobile) {
    const mv = $('#tp-move');
    if (mv) mv.addEventListener('click', () => {
      App.relocateFrom = t.uid;
      App.selectedTower = null; renderTowerPanel();
      toast('点空位迁徙');
    });
  }
  for (const bb of $$('.tp-branch [data-branch]', panel)) {
    bb.addEventListener('click', () => {
      const r = b.upgrade(t.uid, bb.dataset.branch);
      if (!r.ok) toast(r.why);
      else { refreshHud(); renderTowerPanel(); }
    });
  }
  $('#tp-up').addEventListener('click', () => {
    const r = b.upgrade(t.uid);
    if (!r.ok) { toast(r.why); if (!b.towers.find(x => x.uid === t.uid)) { App.selectedTower = null; panel.classList.add('hidden'); } }
    else { refreshHud(); renderTowerPanel(); }
  });
  $('#tp-sell').addEventListener('click', () => {
    const r = b.sell(t.uid);
    if (r.ok) { App.selectedTower = null; panel.classList.add('hidden'); refreshHud(); }
  });
  $('#tp-close').addEventListener('click', () => { App.selectedTower = null; panel.classList.add('hidden'); });
}

function toast(msg) {
  if (!$('#screen-battle').classList.contains('hidden') && !App.modalOpen && !App.selectedTower) {
    showBanner(msg, '', 1.4);
    return;
  }
  document.querySelector('.ui-feedback')?.remove();
  const el = document.createElement('div');
  el.textContent = msg;
  el.style.cssText = 'position:absolute;left:50%;top:42%;transform:translateX(-50%);z-index:30;background:#0e2a30ee;border:1.5px solid #dda953;border-radius:9px;padding:9px 16px;font-size:13px;max-width:80%;';
  el.className = 'ui-feedback';
  el.setAttribute('role', 'status');
  (App.selectedTower && !App.modalOpen && !$('#tower-panel').classList.contains('hidden') ? $('#tower-panel') : document.body).appendChild(el);
  setTimeout(() => el.remove(), 1400);
}

// ---------- 战斗 ----------
async function startBattle(node, opts) {
  opts = opts || {};
  const seed = opts.seed != null ? opts.seed : (parseInt(new URLSearchParams(location.search).get('seed'), 10) || 20261229);
  const entry = App.levelList[node - 1];
  if (!entry) { toast('关卡不存在'); return; }
  // 断点语义：默认/点击进关时若该关有断点 → 显式选择继续或重开；restart/resume 由入口显式指定
  const sv = loadSave();
  if (!opts.resume && !opts.restart && !opts.fresh && sv.checkpoint && sv.checkpoint.node === node && sv.checkpoint.snapshot) {
    openResumeChooser(node);
    return;
  }
  if (opts.restart) { clearCheckpoint(); App.suppressCheckpoint = true; } // 重开：清旧断点，且 wave0 不写新断点（W1 过关后才重建）
  // 断点续战（仅当前关）
  if (opts.resume) {
    const save = loadSave();
    if (save.checkpoint && save.checkpoint.node === node && save.checkpoint.snapshot) {
      App.level = await loadLevel(entry.file);
      App.levelFile = entry.file; App.unlockEntry = entry;
      App.battle = deserializeBattle(App.level, save.checkpoint.snapshot);
      App.routes = routesOf(App.level.road.waypoints); App.route = App.routes[0];
      App.battle.paused = false;
      App.resumeFromCheckpoint = true;
      finishStartCommon();
      toast('已从波次断点恢复');
      return;
    }
  }
  App.level = node === 1 ? level() : await loadLevel(entry.file);
  App.levelFile = entry.file; App.unlockEntry = entry;
  const unitDefs = unitDefsFor(entry);
  const heroes = (entry.heroesUnlocked || ['hero_jelme']).map(heroDefFor).filter(Boolean);
  const bossDef = bossDefFor(node);
  const envDef = envDefFor(App.level.level.env);
  const branchDefs = {};
  for (const uid of (entry.unitsAvailable || [])) {
    branchDefs[uid] = branchDefsFor(uid).map(b => {
      const lv4 = b.levels && b.levels[0] ? b.levels[0] : null;
      return { branchId: b.branchId, attackType: b.attackType, stats: lv4 ? { dmg: lv4.dmg, interval: lv4.interval, range: lv4.range ? Math.round(lv4.range * 4.4) : null, attackType: b.attackType } : null };
    });
  }
  const mods = modsFromSave(sv);
  const phaseInheritance = phaseInheritanceOf();
  // 招募升星：常驻英雄 +10%/星大招与光环
  const recruited = ((sv.progression || {}).heroes) || {};
  const boostedHeroes = heroes.map(h => {
    const st = recruited[h.id] || 0;
    return st > 0 ? Object.assign({}, h, { ultDmg: Math.round((h.ultDmg || 0) * (1 + 0.1 * st)), cd: Math.round((h.cd || 30) / (1 + 0.05 * st)), localAtkSpeedAura: (h.localAtkSpeedAura || 0.15) * (1 + 0.05 * st) }) : h;
  });
  App.battle = new Battle(App.level, { seed, nodeId: node, unitDefs, heroes: boostedHeroes, bossDef, envDef, branchDefs, mods, phaseInheritance });
  App.battle.levelHeroSchedule = (content() && content().heroes && content().heroes.schedule) || [];
  App.routes = routesOf(App.level.road.waypoints); App.route = App.routes[0];
  App.selectedUnit = null; App.selectedTower = null; App.activePad = null;
  App.coachKey = ''; App.coachShown = false;
  App.lastCheckpointAt = -1;
  finishStartCommon();
}
function finishStartCommon() {
  for (const id of ['#tower-panel','#banner','#coach-bar','#pause-overlay']) $(id).classList.add('hidden');
  App.relocateFrom = null;
  showScreen('screen-battle');
  if (App.unlockEntry && !propsSheet) loadRegionsManifest().then(m => { if (m && m.props) { const i = new Image(); i.onload = () => { propsSheet = {sprites:m.sprites, propsImg:i}; }; i.src = m.props; } });
  loadGroundForCurrent();
  loadUi();
  renderBuildBar();
  updateHint();
  layoutBattle();
  if (App.resumeFromCheckpoint) {
    // 断点恢复：快照 phase 已是 prep，直接呈现准备期，不再 startPrep 推波
    App.resumeFromCheckpoint = false;
  } else {
    App.battle.startPrep();
    if (App.battle.waveIdx === 0) coach('N01_start', '先选兵种，再点路边的 + 建造。弯道内侧适合连弩手。');
    if (App.view && App.view.nodeId === 16) coach('N16_bela', '冰河 Boss 贝拉护甲 130——神臂弩穿透与火油持续伤是破局关键。');
  }
  if (!App.running) {
    App.running = true;
    App.lastTs = performance.now();
    App.rafId = requestAnimationFrame(loop);
  }
  App.scene.levelEnv = App.level.level.env;
  if (!App.useSprites) {
    // 按需模型清单：仅本关出场敌军/首领（含 coBoss）、已解锁塔模型（lv1-3）、已解锁英雄
    const need = new Set();
    for (const w of (App.level.waves || [])) {
      for (const g of (w.groups || [])) if (g.enemy) need.add(g.enemy);
      if (w.bossId) need.add(w.bossId);
    }
    if (App.battle.bossDef) {
      need.add(App.battle.bossDef.assetId || App.battle.bossDef.bossId);
      for (const cb of (App.battle.bossDef.coBosses || [])) need.add(cb.bossId);
    }
    const defsNow = App.battle.units || {};
    for (const uid of Object.keys(defsNow)) {
      const u = defsNow[uid];
      if (u && u.towerModel) { need.add(u.towerModel(1)); need.add(u.towerModel(2)); need.add(u.towerModel(3)); }
    }
    for (const h of ((App.unlockEntry && App.unlockEntry.heroesUnlocked) || [])) need.add(h);
    need.add('hero_jelme');
    // 先覆盖（fidelity 精确匹配），再加载未被覆盖的基座模型 —— 避免双加载/双占内存
    (App.fidelityOverrides ? App.scene.loadOverrides(App.fidelityOverrides).catch(() => {}) : Promise.resolve())
      .then(() => App.scene.loadModels(App.modelManifest || { models: [] }, App.v2manifest, need, App.scene.overrideKeys))
      .catch(() => {});
  } else App.spriteUnits.clearBattle(); // 精灵档：换关清空图集缓存，防跨关泄漏
}

function loop(ts) {
  if (!App.running) return;
  const dtReal = Math.min(0.1, (ts - App.lastTs) / 1000);
  App.lastTs = ts;
  App._loopDt = App._loopDt || []; App._loopDt.push(dtReal); if (App._loopDt.length > 5) App._loopDt.shift();
  const b = App.battle;
  if (b && !b.finished) {
    // 统一模拟时钟：暂停或教程阻塞时 dtSim=0
    const blocked = App.coachKey !== '' && !$('#coach-bar').classList.contains('hidden');
    const dtSim = (b.paused || blocked) ? 0 : dtReal * b.speed;
    if (dtSim > 0) {
      try {
        b.tick(dtSim);
        if (App.useSprites) App.spriteUnits.advance(dtSim);
        else App.scene.advance(dtSim);
      } catch (err) {
        // 模拟异常不得静默：冻结模拟并上报，避免无声停钟
        b.paused = true;
        console.error('[v2] sim error:', err && err.stack || err);
        toast('战斗模拟异常，已暂停（详情见控制台）');
      }
    }
    consumeEvents(b.drainEvents());
    frameVisuals(dtReal);
    refreshHud();
    checkCoach();
    autoCheckpoint();
    if (b.finished) onBattleEnd();
  }
  App.rafId = requestAnimationFrame(loop);
}

function autoCheckpoint() {
  const b = App.battle;
  if (!b || b.finished) return;
  if (App.suppressCheckpoint && b.waveIdx === 0) return; // 重开后的新局起点不当作续战断点
  // 波次边界快照：waveClear 后或 prep 开始时
  if (b.phase === 'prep' && App.lastCheckpointAt !== b.waveIdx) {
    App.lastCheckpointAt = b.waveIdx;
    setCheckpoint({ node: App.unlockEntry ? App.levelList.indexOf(App.unlockEntry) + 1 : 1, waveIdx: b.waveIdx, snapshot: serializeBattle(b) });
  }
}

function consumeEvents(evs) {
  for (const ev of evs) {
    App.scene.handleEvent(ev, App.view, proj, App.battle);
    // lowfx 精灵档事件转发（攻击/释放/受击/死亡；不触发逻辑）
    if (App.useSprites && App.spriteUnits) {
      if (ev.type === 'attackCharge') App.spriteUnits.playClip(ev.owner, 'Attack');
      else if (ev.type === 'attackRelease') App.spriteUnits.markReleased(ev.owner);
      else if (ev.type === 'hit') App.spriteUnits.flashUnit(ev.enemy);
      else if (ev.type === 'kill') App.spriteUnits.markDead(ev.enemy);
    }
    switch (ev.type) {
      case 'wavePreview': showBanner(`第 ${ev.wave} 波`, ev.title || '敌军来袭', 1.5); break;
      case 'waveClear': showBanner(`第 ${ev.wave} 波 · 守住`, `军饷 +${ev.bonus}`, 1.1); break;
      case 'spawn': if (ev.elite) eliteTag(nameOf(ev.def) + ' 压阵'); break;
      case 'heroUnlock': showBanner('名将入场', `${ev.name}已驻守`, 1.7); break;
      case 'leak': $('#stage').classList.remove('shake'); void $('#stage').offsetWidth; $('#stage').classList.add('shake'); break;
      case 'dataError': console.error('v2 数据错误', ev.what); toast('数据错误：' + ev.what); break;
    }
  }
}

function frameVisuals(dtReal) {
  const b = App.battle;
  // 单位/动画同步（动画推进已在 loop 内按 dtSim 执行）
  // R19 棋子清晰度：整体放大约 16-25%，保持 near-sep 不重叠（见 computeLaneOffsets）
  const sizeFn = kind => {
    const fieldH = App.view.H;
    if (kind === 'tower') return Math.min(App.view.W * 0.17, 0.102 * fieldH);
    if (kind === 'hero') return Math.min(App.view.W * 0.125, 0.072 * fieldH);
    return Math.min(App.view.W * 0.13, 0.085 * fieldH);
  };
  if (App.useSprites) {
    App.spriteUnits.syncUnits(b, proj, sizeFn);
  } else {
    App.scene.syncUnits(b, proj, sizeFn);
    // H10/H09：为已驻守英雄初始化 jelmeDraw（模型加载完成后）
    for (const hs of b.heroStates || []) {
      if (!hs.stationedTowerUid) continue;
      const rec = App.scene.unitObjs.get('hero:' + hs.id);
      if (rec && rec.obj && (hs.id === 'hero_jelme' || hs.id === 'hero_jebe')) App.scene.initHeroDraw('hero:' + hs.id, rec.obj);
    }
    // F03：投石车塔初始化 trebuchet09 pose 驱动
    for (const t of b.towers) {
      if (t.unitId !== 'v2_sapper') continue;
      const rec = App.scene.unitObjs.get(t.uid);
      if (rec && rec.obj) App.scene.initTrebuchet(t.uid, rec.obj);
    }
  }
  // 2D 场景层
  const ctx = $('#scene').getContext('2d');
  const dpr = Math.min(App.perf.dprCap, window.devicePixelRatio || 1);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  redrawGroundOnly();
  // 棋子层：lowfx 精灵（两遍：脚影→按 y 排序本体）或 3D GLB
  if (App.useSprites) App.spriteUnits.draw(ctx);
  else App.scene.render3d();
  // 血条/选中高亮：置于棋子层之上、飘字/大招特效之下（不遮整图、不裁切）
  // GLB 与 2D 地面为独立画布，血条与弹道必须在 WebGL 之上。
  let overlay = ctx;
  if (!App.useSprites) {
    const layer = $('#unit-fx'), fxDpr = Math.min(2,dpr);
    const w = Math.round(App.view.W*fxDpr), h = Math.round(App.view.H*fxDpr);
    if (layer.width!==w || layer.height!==h) {layer.width=w;layer.height=h;}
    overlay=layer.getContext('2d');
    overlay.setTransform(fxDpr,0,0,fxDpr,0,0);
    overlay.clearRect(0,0,App.view.W+1,App.view.H+1);
  }
  drawUnitOverlay(overlay);
  // 特效/弹道/飘字覆盖（模拟时钟）
  if (fxImg && fxImg.complete) {
    App.scene.drawProjectiles(overlay, b, proj);
    App.scene.drawOverlay(overlay);
  }
  // 自适应性能：2 秒窗口测帧率，持续低帧降 DPR / 跳帧
  const perf = App.perf;
  perf.acc += dtReal; perf.frames++;
  if (perf.acc >= 2) {
    const fps = perf.frames / perf.acc;
    perf.acc = 0; perf.frames = 0;
    if (fps < 26 && perf.dprCap > 1) { perf.dprCap = Math.max(1, perf.dprCap - 0.5); layoutBattle(); }
    else if (fps < 24) App.scene.skip3d = true;
    else if (fps > 45 && App.scene.skip3d) App.scene.skip3d = false;
  }
}

let groundImgLoaded = false;
let palettes08 = null, terrain08Fn = null;
async function loadTerrain08() {
  if (palettes08) return;
  try {
    const [pj, tm] = await Promise.all([
      fetch('./assets/regions/palettes08.json').then(r => r.ok ? r.json() : null).catch(() => null),
      import('../terrain08-shim.js').then(m => m.terrain08).catch(() => null),
    ]);
    if (pj && tm) { palettes08 = pj; terrain08Fn = tm; }
    window.__terrain08Probe = { pj: !!pj, tm: typeof tm }; // 诊断缝
  } catch (e) { window.__terrain08Probe = { err: e.message }; }
}
// 调色缓存：按 source 文件 + level id；换关释放（只保留当前一张）
const tintedCache = new Map();
function tintGround(img, file, levelId) {
  // 100×178 逻辑场地对齐；tint RGB 保 alpha；N01 冻结不调色
  if (levelId === 'v2_lv01') return img;
  if (!palettes08 || !terrain08Fn) return img;
  const key = file + '|' + levelId;
  if (tintedCache.has(key)) return tintedCache.get(key);
  const p = terrain08Fn(palettes08, levelId, true); // batch08 候选：N02-N20 按 level.id 调色（previewOnly 表），N01 已在上游冻结
  if (!p) return img;
  const cv = document.createElement('canvas');
  cv.width = img.naturalWidth; cv.height = img.naturalHeight;
  const cx = cv.getContext('2d');
  cx.drawImage(img, 0, 0);
  const d = cx.getImageData(0, 0, cv.width, cv.height);
  p.tint(d.data, 4);
  cx.putImageData(d, 0, 0);
  // 只保留当前关一张，换场释放
  for (const k of [...tintedCache.keys()]) if (k !== key) tintedCache.delete(k);
  tintedCache.set(key, cv);
  return cv;
}
let groundRequest = 0;
async function loadGroundForCurrent() {
  const request = ++groundRequest;
  window.__groundImg = null;
  if (App.levelFile && App.unlockEntry?.id !== 'v2_lv01') await loadTerrain08();
  if (request !== groundRequest) return null;
  const f = App.levelFile ? groundFileForLevel(App.levelList.findIndex(x => x.file === App.levelFile) + 1) : null;
  if (!f) { window.__groundImg = null; return Promise.resolve(null); }
  return loadGround(f).then(img => {
    if (request !== groundRequest) return null;
    window.__groundImg = img ? tintGround(img, f, (App.unlockEntry && App.unlockEntry.id) || '') : null;
    return window.__groundImg;
  });
}
// 首关加载后再取配色表（N02+ 换关时应用调色）
loadGroundForCurrent().then(() => loadTerrain08());

function redrawGroundOnly() {
  const ctx = $('#scene').getContext('2d');
  const { W, H, scale, left, top } = App.view;
  const landscape = palettes08?.levels.find(p => p.id === App.unlockEntry?.id);
  ctx.fillStyle = landscape?.mid || '#8aa453'; ctx.fillRect(0, 0, W, H);
  if (window.__groundImg) {
    const f = App.levelFile ? groundFileForLevel(App.levelList.findIndex(x => x.file === App.levelFile) + 1) : null;
    const isBleed = f === './assets/art/field_01_bleed.webp';
    const g = window.__groundImg, gx = left - 16 * scale, gw = 132 * scale, gh = 178 * scale;
    // Unpainted terrain can fill the viewport. The painted N01 path stays pixel-aligned.
    if (!isBleed) {
      const factor = Math.max(W/g.width,H/g.height);
      ctx.drawImage(g,(W-factor*g.width)/2,(H-factor*g.height)/2,g.width*factor,g.height*factor);
    } else {
      if (gx>0) {
        ctx.save();ctx.scale(-1,1);
        for (let i=0;i*gw<gx;i++) {
          ctx.drawImage(g,-gx+i*gw,top,gw,gh);
          ctx.drawImage(g,-gx-(2+i)*gw,top,gw,gh);
        }
        ctx.restore();
      }
      if (top>0) {
        // The upper panorama and wall extend to the HUD without mirroring the road.
        ctx.drawImage(g,0,0,g.width,16,Math.min(gx,0),0,Math.max(W,gw),top+1);
        ctx.drawImage(g,0,g.height-16,g.width,16,Math.min(gx,0),top+gh-1,Math.max(W,gw),top+1);
      }
      ctx.drawImage(g,gx,top,gw,gh);
    }
    if (!isBleed) for (const r of App.routes || []) drawProceduralRoad(ctx, scale, left, top, r);
    // regions 道具（无路底图 + 受约束装饰）
    if (!isBleed && regionsManifest && App.view.nodeId > 1) drawRegionProps(ctx);
  } else if (App.routes && App.routes.length) {
    for (const r of App.routes) drawProceduralRoad(ctx, scale, left, top, r);
  }
  const b = App.battle;
  if (b && b.phase === 'prep') {
    for (const r of (App.routes || [App.route])) for (let s = 10; s < r.length - 16; s += 27) {
      const p = r.at(s);
      const [x, y] = proj(p.x, p.y);
      ctx.save(); ctx.translate(x, y); ctx.rotate(p.r);
      ctx.fillStyle = '#fff2bedd'; ctx.strokeStyle = '#93552a'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(-5, -7); ctx.lineTo(6, 0); ctx.lineTo(-5, 7); ctx.lineTo(-2, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
  }
  if (b) {
    const selTower = App.selectedTower ? b.towers.find(x => x.uid === App.selectedTower) : null;
    if (selTower) {
      const u = (b && b.units) ? b.units[selTower.unitId] : null;
      if (u) {
        const range = (selTower.branchStats && selTower.branchStats.range) || u.range + (selTower.level >= 2 && u.upgrade && u.upgrade.rangeAdd ? (u.upgrade.rangeAdd[selTower.level - 2] || 0) : 0);
        const [x, y] = proj(selTower.x, selTower.y);
        ctx.beginPath(); ctx.arc(x, y, range * scale, 0, 7);
        ctx.fillStyle = '#184a4655'; ctx.fill();
        ctx.lineWidth = 1.8; ctx.strokeStyle = '#fff599'; ctx.stroke();
      }
    }
  }
  if (padsImg && padsImg.complete) {
    const size = Math.max(36, 11.8 * scale);
    for (const p of b?.pads || App.level.pads) {
      if (p.towerUid) continue;
      const disk = App.view.disks.find(d => d.id === p.id);
      const x = disk ? disk.x : left + p.x * scale;
      const y = disk ? disk.y : top + p.y * scale;
      const hot = App.activePad === p.id;
      ctx.drawImage(padsImg, (hot ? 1 : 0) * 192, 0, 192, 192, x - size / 2, y - size / 2, size, size);
    }
  }
  if (b?.phase === 'prep') {
    const routes = App.routes || [], placed = [];
    for (const r of routes) {
      const first = r.pts[0];
      if (!first || routes.some(other=>other!==r && other.pts.some((q,i)=>i>0 && Math.hypot(first.x-q.x,first.y-q.y)<1))) continue;
      const [x,y] = proj(first.x,first.y);
      if (placed.some(q=>Math.hypot(q[0]-x,q[1]-y)<58)) continue;
      const sign = x < W/2 ? -1 : 1;
      for (const side of [sign,-sign]) {
        const cx = Math.min(W-24,Math.max(24,x+side*(28+App.level.world.roadWidth*scale/2)));
        const cy = Math.max(15, y);
        if (Math.abs(cx-x)<22+App.level.world.roadWidth*scale/2 || App.view.disks.some(d=>Math.abs(d.x-cx)<54&&d.y>cy-28&&d.y<cy+70)) continue;
        ctxLabel(cx,cy,'敌袭','#83291e'); placed.push([x,y]); break;
      }
    }
  }
  const exit = App.routes?.[App.routes.length-1]?.pts.slice(-1)[0];
  if (exit) {
    const [x,y] = proj(exit.x,exit.y);
    ctxLabel(x,Math.min(H-12,y+14),App.view.nodeId===1?'苍狼大帐':'守城','#102e32');
  }
  if (b) drawUnitBases(ctx);
}

// R19 接地阴影/阵营色底盘/细环：画在棋子层之下（#scene 地面层，GLB/webgl 与精灵均在其上），不遮本体
const TOWER_RING = { v2_crossbow: '#f0c75a', v2_sapper: '#e08a3c', v2_drum: '#4fb7a4', v2_fire: '#e86a3a', v2_bolt: '#ffe07a', v2_rider: '#c08a4e', v2_guard: '#8fa6b8', v2_beast: '#d97a5a', v2_siege: '#c9a24a', v2_court: '#9fc97a', v2_vassal: '#7fb4d9' };
function dispOf(uid, fallback) {
  if (App.useSprites) { const r = App.spriteUnits && App.spriteUnits.units.get(uid); if (r) return [r.u, r.v, r.size || 0]; }
  else { const r = App.scene && App.scene.unitObjs.get(uid); if (r) return [r.lastU, r.lastV, r.size || 0]; }
  return fallback;
}
function drawUnitBases(ctx) {
  const b = App.battle;
  if (!b) return;
  const ellipse = (x, y, rx, ry, fill, stroke, lw, alpha) => {
    ctx.save(); ctx.globalAlpha = alpha == null ? 1 : alpha;
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 2; ctx.stroke(); }
    ctx.restore();
  };
  // 敌方：脚影（+ Boss/精英 阵营红环）
  for (const e of b.enemies) {
    if (e.dead) continue;
    const fb = proj(e.x, e.y);
    const [x, y, sz] = dispOf(e.uid, [fb[0], fb[1], 0]);
    const s = sz || 36;
    ellipse(x, y + s * 0.03, s * 0.30, s * 0.115, 'rgba(22,14,6,0.34)', null, 0, 1);
    if (e.isBoss) {
      ellipse(x, y + 2, s * 0.52, s * 0.235, 'rgba(200,52,30,0.14)', '#ff5d3d', 2.6, 1);
      ellipse(x, y + 2, s * 0.44, s * 0.195, null, 'rgba(255,200,120,0.75)', 1.2, 0.9);
    } else if (e.elite || (e.tags && (e.tags.includes('elite') || e.tags.includes('heavy')))) {
      ellipse(x, y + 2, s * 0.42, s * 0.19, null, 'rgba(255,176,86,0.65)', 1.6, 1);
    } else {
      ellipse(x, y + 2, s * 0.36, s * 0.16, null, 'rgba(40,24,10,0.32)', 1.4, 1);
    }
  }
  // 我方塔：阵营色底盘 + 细环 + 接地影
  for (const t of b.towers) {
    if (t.dead) continue;
    const fb = proj(t.x, t.y);
    const [x, y, sz] = dispOf(t.uid, [fb[0], fb[1], 0]);
    const s = sz || 46;
    const col = TOWER_RING[t.unitId] || '#e8c15a';
    ellipse(x, y + s * 0.03, s * 0.36, s * 0.155, 'rgba(22,14,6,0.36)', null, 0, 1);
    ellipse(x, y + 2, s * 0.46, s * 0.205, 'rgba(16,36,32,0.24)', col, 2.2, 0.95);
    ellipse(x, y + 2, s * 0.38, s * 0.165, null, 'rgba(255,245,210,0.55)', 1.1, 0.9);
  }
  // 英雄：青蓝光环 + 影
  for (const hs of b.heroStates || []) {
    if (!hs.stationedTowerUid || !(b._unlockedSet && b._unlockedSet[hs.id])) continue;
    const t = b.towers.find(x => x.uid === hs.stationedTowerUid);
    if (!t) continue;
    const fb = proj(t.x, t.y);
    const [x, y, sz] = dispOf('hero:' + hs.id, [fb[0], fb[1] - 10, 0]);
    const s = sz || 38;
    ellipse(x, y + s * 0.02, s * 0.34, s * 0.14, 'rgba(22,14,6,0.32)', null, 0, 1);
    ellipse(x, y + 1, s * 0.44, s * 0.20, 'rgba(60,140,180,0.16)', 'rgba(130,220,255,0.85)', 1.8, 0.95);
  }
}

// 棋子显示位置（视觉错位后的屏幕坐标）：lowfx 取精灵 rec.u/v，GLB 取 lastU/lastV；缺省回逻辑 proj
function unitDisplayPos(uid, e) {
  if (App.useSprites) { const r = App.spriteUnits && App.spriteUnits.units.get(uid); if (r) return [r.u, r.v, r.size || 0]; }
  else { const r = App.scene && App.scene.unitObjs.get(uid); if (r) return [r.lastU, r.lastV, r.size || 0]; }
  const [x, y] = proj(e.x, e.y); return [x, y, 0];
}
// 棋子层之上：血条（置顶/上限/近邻错位避让）+ 选中塔/驻守英雄高亮描边
function drawUnitOverlay(ctx) {
  const b = App.battle;
  if (!b) return;
  const alive = b.enemies.filter(e => !e.dead).map(e => {
    const [x, y, sz] = unitDisplayPos(e.uid, e);
    return { e, x, y, sz };
  });
  // 优先级：Boss/精英/受伤 > 其余；上限 14 条，避免密集交火成团
  alive.sort((a, c) => ((c.e.isBoss || c.e.elite) ? 1 : 0) - ((a.e.isBoss || a.e.elite) ? 1 : 0)
    || ((c.e.hp < c.e.maxHp) ? 1 : 0) - ((a.e.hp < a.e.maxHp) ? 1 : 0));
  const bars = alive.slice(0, 14);
  const positions = [];
  for (const o of bars) {
    const e = o.e;
    const w = e.isBoss ? 34 : 22, h = e.isBoss ? 5 : 4;
    const topY = Math.max(12, o.y - (o.sz ? o.sz * 0.98 : 32) - 4);
    const bx = Math.max(w/2+2,Math.min(App.view.W-w/2-2,o.x));
    // 头顶附近无空位时隐藏次要满血条，保留 Boss 和受伤单位优先。
    const by = [topY,topY-8,topY-16,topY-24].find(y=>
      y>=5 && y<=App.view.H-h-2 &&
      !positions.some(r=>Math.abs(bx-r.x)<(r.w+w)/2+2&&Math.abs(y-r.y)<8) &&
      !App.view.disks.some(d=>Math.abs(d.x-bx)<w/2+18&&Math.abs(d.y-y-h/2)<19) &&
      (e.isBoss || e.elite || e.hp<e.maxHp || (o.y>o.sz*.78 && !bars.some(other=>other!==o && Math.abs(other.x-bx)<w/2+other.sz*.19 && y>other.y-other.sz*.65 && y<other.y+other.sz*.1)))
    );
    if (by===undefined) continue;
    positions.push({x:bx,y:by,w});
    ctx.fillStyle = 'rgba(30,10,8,0.85)'; ctx.fillRect(bx - w / 2 - 0.5, by - 0.5, w + 1, h + 1);
    ctx.fillStyle = e.isBoss ? '#ffb02e' : '#f55331';
    ctx.fillRect(bx - w / 2 + 0.5, by + 0.5, (w - 1) * Math.min(1,Math.max(0,e.hp / Math.max(1,e.maxHp))), h - 1);
    if (e.isBoss) { ctx.strokeStyle = '#ffe9a0'; ctx.lineWidth = 1; ctx.strokeRect(bx - w / 2 - 1, by - 1, w + 2, h + 2); }
  }
  // 横幅避让：若横幅区域与棋子头部重叠，自动降低透明度不遮棋子
  const bn = $('#banner');
  if (bn && bn.parentElement.id === 'stage' && !bn.classList.contains('hidden')) {
    const r = bn.getBoundingClientRect(), st = $('#stage').getBoundingClientRect();
    const bx0 = r.left - st.left, bx1 = r.right - st.left, by1 = r.bottom - st.top;
    let cover = false;
    for (const o of alive) if (o.y - (o.sz || 34) * 0.92 < by1 + 2 && o.x > bx0 - 4 && o.x < bx1 + 4) { cover = true; break; }
    bn.style.opacity = cover ? '0.4' : '';
  }
  // 选中塔 / 驻守英雄：明显描边高亮（双环 + 发光）
  if (App.selectedTower) {
    const t = b.towers.find(x => x.uid === App.selectedTower);
    if (t) {
      const rec = App.useSprites ? App.spriteUnits && App.spriteUnits.units.get(t.uid) : App.scene && App.scene.unitObjs.get(t.uid);
      const [px, py] = proj(t.x, t.y);
      const x = rec ? (rec.u != null ? rec.u : rec.lastU) : px;
      const y = rec ? (rec.v != null ? rec.v : rec.lastV) : py;
      const sz = (rec && rec.size) ? rec.size : 34;
      ctx.save();
      ctx.shadowColor = '#ffd65a'; ctx.shadowBlur = 9;
      ctx.strokeStyle = '#ffe589'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.ellipse(x, y, sz * 0.52, sz * 0.30, 0, 0, 7); ctx.stroke();
      ctx.strokeStyle = '#fff9d8'; ctx.lineWidth = 1.4; ctx.shadowBlur = 0;
      ctx.beginPath(); ctx.ellipse(x, y, sz * 0.62, sz * 0.37, 0, 0, 7); ctx.stroke();
      // 选中角标
      ctx.fillStyle = '#ffe589';
      ctx.beginPath(); ctx.moveTo(x, y + sz * 0.39); ctx.lineTo(x - 5, y + sz * 0.49); ctx.lineTo(x + 5, y + sz * 0.49); ctx.closePath(); ctx.fill();
      ctx.restore();
      // 驻守英雄高亮环（与塔区分色）
      const hs = (b.heroStates || []).find(h => h.stationedTowerUid === t.uid && b._unlockedSet && b._unlockedSet[h.id]);
      if (hs) {
        const hr = App.useSprites ? App.spriteUnits && App.spriteUnits.units.get('hero:' + hs.id) : App.scene && App.scene.unitObjs.get('hero:' + hs.id);
        if (hr) {
          const hx = hr.u != null ? hr.u : hr.lastU, hy = hr.v != null ? hr.v : hr.lastV, hsz = hr.size || 30;
          ctx.save(); ctx.shadowColor = '#5fd0ff'; ctx.shadowBlur = 9; ctx.strokeStyle = '#a8ebff'; ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.ellipse(hx, hy, hsz * 0.46, hsz * 0.26, 0, 0, 7); ctx.stroke(); ctx.restore();
        }
      }
    }
  }
}

// 程序化道路（无路底图：沿契约折线绘制可见道路，宽 roadWidth）
function drawProceduralRoad(ctx, scale, left, top, route) {
  // 多路线（N07/N10/N18）：每条折线独立绘制；road.waypoints 三层时逐折线
  const wp = App.level.road.waypoints;
  const lines = route ? [route.pts.map(p => [p.x, p.y])] : (Array.isArray(wp[0][0]) ? wp : [wp]);
  for (const wps of lines) drawRoadLine(ctx, wps, scale, left, top);
}
function drawRoadLine(ctx, wps, scale, left, top) {
  const rw = App.level.world.roadWidth * scale;
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // 路缘
  const pal = palettes08?.levels.find(p => p.id === App.unlockEntry?.id);
  ctx.strokeStyle = pal?.rim || '#6a5334'; ctx.lineWidth = rw + 4;
  ctx.beginPath();
  wps.forEach((p, i) => { const x = left + p[0] * scale, y = top + p[1] * scale; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
  ctx.stroke();
  // 路面
  ctx.strokeStyle = pal?.road || '#d8c39a'; ctx.lineWidth = rw;
  ctx.beginPath();
  wps.forEach((p, i) => { const x = left + p[0] * scale, y = top + p[1] * scale; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
  ctx.stroke();
  // 中线虚石
  ctx.strokeStyle = '#bfa87c'; ctx.lineWidth = Math.max(2, rw * 0.08);
  ctx.setLineDash([rw * 0.35, rw * 0.5]);
  ctx.beginPath();
  wps.forEach((p, i) => { const x = left + p[0] * scale, y = top + p[1] * scale; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}
// regions 道具（12 透明装饰，脚点对位，不遮路与塔位）
function drawRegionProps(ctx) {
  const m = propsSheet;
  if (!m || !m.sprites || !m.propsImg || !m.propsImg.complete) return;
  const { scale, left, top } = App.view;
  const region = palettes08?.levels.find(p=>p.id===App.unlockEntry?.id);
  if (!region || region.prop === 'sail') return;
  for (const sp of m.sprites.filter(s=>s.id===region.prop)) {
    const slot = [[91,45],[9,53],[90,138],[9,132]].find(([u,v]) => {
      const cx=left+u*scale, cy=top+v*scale;
      if (App.view.disks.some(d=>Math.abs(d.x-cx)<52 && d.y>cy-65 && d.y<cy+52)) return false;
      for (const line of App.routes) {
        for (let i=1;i<line.pts.length;i++) {
          const a=line.pts[i-1], b=line.pts[i], dx=b.x-a.x, dy=b.y-a.y;
          const t=Math.max(0,Math.min(1,((u-a.x)*dx+(v-5-a.y)*dy)/(dx*dx+dy*dy||1)));
          if(Math.hypot(u-a.x-dx*t,v-5-a.y-dy*t)<20) return false;
        }
      }
      return true;
    });
    if (!slot) continue;
    const x=left+slot[0]*scale,y=top+slot[1]*scale;
    const w = sp.width / 24 * scale, h = sp.height / 24 * scale;
    ctx.drawImage(m.propsImg, sp.x, sp.y, sp.width, sp.height, x - w * sp.foot[0], y - h * sp.foot[1], w, h);
  }
}
function labelTag(wx, wy, text, color) {
  const [x, y] = proj(wx, wy);
  ctxLabel(x, Math.max(14, y), text, color);
}
function ctxLabel(x, y, text, color) {
  const ctx = $('#scene').getContext('2d');
  const w = text.length * 13 + 16;
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = '#ffe8a4'; ctx.lineWidth = 1;
  roundRect(ctx, x - w / 2, y - 12, w, 22, 6); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff5d5'; ctx.font = '700 12px "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
  ctx.restore();
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
}

// ---------- HUD ----------
function refreshHud() {
  const b = App.battle;
  if (!b) return;
  const lv = App.level;
  $('#hud-hp').textContent = `${b.hp}/${lv.level.castleHp}`;
  const fill = $('#hud-hpfill');
  fill.style.width = (100 * b.hp / lv.level.castleHp) + '%';
  fill.classList.toggle('hurt', b.hp <= lv.level.castleHp * 0.4);
  const remain = b.phase === 'prep' ? b.prepRemain : Math.max(0, lv.level.parTimeSec - b.time);
  $('#hud-timer').textContent = formatSec(remain);
  $('#hud-wave').textContent = b.phase === 'prep' ? `布防 · 第 ${b.waveIdx + 1}/${lv.level.waveCount} 波` : `第 ${b.waveIdx + 1} / ${lv.level.waveCount} 波`;
  $('#hud-gold').textContent = b.gold;
  $('#btn-speed').textContent = b.speed + '×';
  $('#btn-pause').setAttribute('aria-label', b.paused ? '继续' : '暂停');
  $('#btn-early').classList.toggle('hidden', b.phase !== 'prep');
  // 多英雄大招按钮
  const bar = $('#hero-bar');
  const states = b.heroStates || [];
  if (!bar.dataset.n || parseInt(bar.dataset.n, 10) !== states.length) {
    bar.dataset.n = states.length;
    bar.innerHTML = states.map((hs, i) => `<button class="hero-btn hidden" data-hero="${hs.id}"><span class="hb-name"></span><i class="hb-cd"></i></button>`).join('');
    for (const btn of $$('.hero-btn', bar)) {
      btn.addEventListener('click', () => {
        const r = b.castUlt(btn.dataset.hero);
        if (!r.ok) toast(r.why);
      });
    }
  }
  states.forEach((hs, i) => {
    const btn = $$('.hero-btn', bar)[i];
    if (!btn) return;
    const unlocked = b._unlockedSet && b._unlockedSet[hs.id];
    btn.classList.toggle('hidden', !unlocked);
    const hero = b.heroes.find(h => h.id === hs.id);
    btn.querySelector('.hb-name').textContent = hero ? hero.name.slice(0, 4) : hs.id;
    const ready = hs.cd <= 0;
    btn.classList.toggle('ready', ready);
    btn.classList.toggle('cd', !ready);
    btn.querySelector('.hb-cd').textContent = ready ? '就绪' : Math.ceil(hs.cd) + 's';
  });
}
function formatSec(s) {
  s = Math.max(0, Math.ceil(s));
  return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
}
function flashGold() { const el = $('#hud-gold'); el.style.color = '#fff'; setTimeout(() => el.style.color = '', 180); }
function showBanner(title, tip, dur) {
  const b = $('#banner');
  $('#banner-title').textContent = title;
  $('#banner-tip').textContent = tip || '';
  b.classList.remove('hidden');
  clearTimeout(App.bannerTimer);
  // 紧凑顶部播报：停留上限 1.6s，不长时间盖地图
  App.bannerTimer = setTimeout(() => b.classList.add('hidden'), Math.min(dur || 1.6, 1.6) * 1000);
}
function eliteTag(text) {
  if ($('#hint-stack')) { showBanner('精锐出阵', text, 1.6); return; }
  const el = $('#elite-tag');
  el.textContent = text;
  el.classList.remove('hidden');
  setTimeout(() => el.classList.add('hidden'), 2000);
}

// ---------- 教练条（明确阻塞：教学期间暂停模拟） ----------
function coach(key, text) {
  const save = loadSave();
  if (save.coachSeen[key]) return;
  App.coachKey = key;
  $('#coach-text').textContent = text;
  $('#coach-bar').classList.remove('hidden');
}
function closeCoach() {
  markCoach(App.coachKey);
  $('#coach-bar').classList.add('hidden');
  App.coachKey = '';
}
function checkCoach() {
  const b = App.battle;
  if (!b) return;
  if (!App.selectedTower && b.phase === 'combat' && b.waveIdx === 0 && b.time > 8 && !App.coachShown) {
    App.coachShown = true;
    coach('N01_upgrade', '点已部署的守军升级，优先强化弯道附近的主力。');
  }
}

// ---------- 触控（Pointer Events 统一；无 hover 依赖；边缘手势不误建） ----------
function bindStage() {
  const stage = $('#stage');
  let downX = 0, downY = 0, downT = 0, active = false;
  stage.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    active = true; downX = e.clientX; downY = e.clientY; downT = performance.now();
  });
  stage.addEventListener('pointerup', e => {
    if (!active) return;
    active = false;
    // 滑动/长按不触发点击（多指/边缘手势防误建）
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > 12) return;
    if (performance.now() - downT > 450) return;
    if (e.clientX < 8 || e.clientX > window.innerWidth - 8) return; // 边缘手势区
    handleStageTap(e.clientX, e.clientY);
  });
  stage.addEventListener('pointercancel', () => { active = false; });
}
function handleStageTap(clientX, clientY) {
  const b = App.battle;
  const dbg = { clientX, clientY, stageRect: null, x: null, y: null, selectedUnit: App.selectedUnit, activePad: App.activePad, hitPad: null, padDist: null, action: 'ignored' };
  if (App.relocateFrom && b && !b.finished) {
    const bounds = $('#stage').getBoundingClientRect();
    const disk = App.view.disks.find(d => Math.hypot(d.x - (clientX - bounds.left), d.y - (clientY - bounds.top)) <= 22);
    const pad = disk && disk.id;
    if (pad) {
      const r = b.relocate(App.relocateFrom, pad);
      toast(r.ok ? '迁徙完成' : r.why);
      App.relocateFrom = null;
    } else { App.relocateFrom = null; toast('已取消迁徙'); }
    window.__lastTap = dbg; return;
  }
  if (!b || b.finished) { window.__lastTap = dbg; return; }
  const rect = $('#stage').getBoundingClientRect();
  const x = clientX - rect.left, y = clientY - rect.top;
  dbg.stageRect = { left: rect.left, top: rect.top, width: rect.width, height: rect.height };
  dbg.x = Math.round(x * 10) / 10; dbg.y = Math.round(y * 10) / 10;
  if (App.selectedTower) { App.selectedTower = null; renderTowerPanel(); dbg.action = 'closePanel'; window.__lastTap = dbg; return; }
  let hitPad = null, bestD = Infinity;
  for (const d of App.view.disks) {
    const dist = Math.hypot(x - d.x, y - d.y);
    if (dist <= 22 && dist < bestD) { bestD = dist; hitPad = d; }
  }
  dbg.hitPad = hitPad ? hitPad.id : null;
  dbg.padDist = Math.round(bestD * 10) / 10;
  dbg.viewScale = App.view && App.view.scale;
  window.__lastTap = dbg;
  if (hitPad) {
    const pad = b.pads.find(p => p.id === hitPad.id);
    if (pad.towerUid) {
      App.selectedTower = pad.towerUid;
      renderTowerPanel();
      dbg.action = 'openPanel';
    } else if (App.selectedUnit) {
      const r = b.build(pad.id, App.selectedUnit);
      dbg.action = 'build:' + (r.ok ? 'ok' : r.why);
      if (!r.ok) toast(r.why);
      else { App.activePad = null; refreshHud(); updateHint(); }
    } else {
      App.activePad = App.activePad === pad.id ? null : pad.id;
      dbg.action = App.activePad ? 'selectPad' : 'deselectPad';
      toast(App.activePad ? '选兵种，再点此塔位' : '已取消选中');
    }
    window.__lastTap = dbg;
    return;
  }
  App.selectedUnit = null; App.selectedTower = null; App.activePad = null;
  dbg.action = 'deselectAll';
  window.__lastTap = dbg;
  renderBuildBar(); renderTowerPanel(); updateHint();
}

// ---------- 胜败 ----------
function onBattleEnd() {
  const b = App.battle, r = b.result;
  const el = $('#result');
  el.classList.remove('hidden');
  clearCheckpoint();
  if (r.win) {
    const save = loadSave();
    const node = App.unlockEntry ? App.levelList.indexOf(App.unlockEntry) + 1 : 1;
    const key = 'N' + String(node).padStart(2, '0');
    const prev = save.progress[key] || { stars: 0 };
    update(s => { s.progress[key] = { stars: Math.max(prev.stars, r.stars), bestHp: Math.max(prev.bestHp || 0, r.hp), clears: (prev.clears || 0) + 1 }; });
  }
  el.innerHTML = `<div class="result-card">
    <h2>${r.win ? '守城成功' : '城防失守'}</h2>
    <div class="rs-stars">${'★'.repeat(r.stars)}${'☆'.repeat(3 - r.stars)}</div>
    <div class="rs-line">城防 <b>${r.hp}/${App.level.level.castleHp}</b> · 击杀 <b>${b.stats.kills}</b> · 漏怪 <b>${b.stats.leaked}</b></div>
    <div class="rs-line">军饷入账 <b>${b.stats.goldEarned}</b>（击杀+波奖+提前奖励）· 支出 <b>${b.stats.goldSpent}</b> · 退款 <b>${b.stats.refunds}</b></div>
    <div class="rs-line">提前出兵 <b>${b.stats.earlyTaken}</b> 次 / 奖励 <b>${b.stats.earlyAmount}</b>（上限 ${App.level.economy_v2.budgetExact.earlyRewardMaxAll}）</div>
    <button class="plaque primary" id="rs-retry">${r.win ? '再次挑战' : '重整布防'}</button>
    <button class="plaque" id="rs-home">返回舆图</button>
  </div>`;
  $('#rs-retry').addEventListener('click', () => { el.classList.add('hidden'); startBattle(App.unlockEntry ? App.levelList.indexOf(App.unlockEntry) + 1 : 1, { restart: true }); });
  $('#rs-home').addEventListener('click', () => { el.classList.add('hidden'); App.running = false; cancelAnimationFrame(App.rafId); renderSelect(loadSave()); });
}

// ---------- 战斗内按钮 ----------
$('#btn-pause').addEventListener('click', () => {
  const b = App.battle; if (!b || b.finished) return;
  b.paused = !b.paused;
  $('#pause-overlay').classList.toggle('hidden', !b.paused);
  refreshHud();
});
$('#btn-resume').addEventListener('click', () => { const b = App.battle; b.paused = false; $('#pause-overlay').classList.add('hidden'); });
$('#btn-restart').addEventListener('click', () => { $('#pause-overlay').classList.add('hidden'); startBattle(App.unlockEntry ? App.levelList.indexOf(App.unlockEntry) + 1 : 1, { restart: true }); });
$('#btn-quit').addEventListener('click', () => { $('#pause-overlay').classList.add('hidden'); App.running = false; cancelAnimationFrame(App.rafId); renderSelect(loadSave()); });
$('#btn-speed').addEventListener('click', () => {
  const b = App.battle; if (!b) return;
  b.speed = b.speed === 1 ? 2 : b.speed === 2 ? 3 : 1;
  refreshHud();
});
$('#btn-early').addEventListener('click', () => {
  const b = App.battle; if (!b) return;
  const r = b.earlyStart();
  if (!r.ok) toast(r.why);
  else showBanner('提前迎敌', `军饷 +${r.bonus}`, 1.4);
});
$('#coach-ok').addEventListener('click', closeCoach);
$('#opt-sound').addEventListener('change', e => setSetting('sound', e.target.checked));
$('#opt-lowfx').addEventListener('change', e => { setSetting('lowFx', e.target.checked); App.scene.lowFx = e.target.checked; });

// ---------- 测试接口 ----------
window.__gameTest = {
  app: App,
  startBattle: (node, opts) => startBattle(node || 1, opts || {}),
  reset: () => resetSave(),
  state: () => App.battle ? App.battle.state() : null,
  setPaused: p => { if (App.battle) App.battle.paused = p; },
  setSpeed: s => { if (App.battle) App.battle.speed = s; },
  advance: sec => { if (App.battle) { const step = 1 / 60; for (let i = 0; i < sec * 60; i++) { App.battle.tick(step); App.scene.advance(step); consumeEvents(App.battle.drainEvents()); } frameVisuals(1 / 60); if (App.battle.finished) onBattleEnd(); } },
  build: (padId, unitId) => App.battle ? App.battle.build(padId, unitId) : null,
  upgrade: uid => App.battle ? App.battle.upgrade(uid) : null,
  sell: uid => App.battle ? App.battle.sell(uid) : null,
  early: () => App.battle ? App.battle.earlyStart() : null,
  castUlt: () => App.battle ? App.battle.castUlt() : null,
  finish: () => { if (App.battle) App.battle.hp = 0; },
  gold: n => { if (App.battle) App.battle.gold += n; },
  view: () => App.view,
  serialize: () => App.battle ? serializeBattle(App.battle) : null,
  deserialize: snap => { App.battle = deserializeBattle(App.level, snap); App.routes = routesOf(App.level.road.waypoints); App.route = App.routes[0]; finishStartCommon(); },
  closeCoach,
  events: () => App.battle ? App.battle.events : [],
  lastTap: () => window.__lastTap,
  readInsets,
  freeSupply: () => claimFreeSupply(),
  adState: () => ({ available: tapAdAvailable(), xhs: xhsRewardReady(), xhsVersion: xhsClientVersion(), claimedToday: adRewardClaimedToday(), modal: App.modalOpen || null }),
  openRealm: () => openRealmModal(),
  overlay: () => ({ banner: !!$('#banner') && !$('#banner').classList.contains('hidden'), bannerRect: (() => { const el = $('#banner'); if (!el || el.classList.contains('hidden')) return null; const r = el.getBoundingClientRect(); const st = $('#stage').getBoundingClientRect(); return { x: r.left - st.left, y: r.top - st.top, w: r.width, h: r.height }; })(), view: { top: App.view.top, bottom: App.view.bottom, scale: App.view.scale, H: App.view.H, safeMargin: App.view.safeMargin } }),
  displayPos: (uid) => { const b = App.battle; if (!b) return null; const e = b.enemies.find(x => x.uid === uid); if (e) { const [x, y, sz] = unitDisplayPos(uid, e); return { x, y, sz, logicalX: e.x, logicalY: e.y }; } return null; },
  terrain: () => ({ loaded: !!palettes08, cacheKeys: [...tintedCache.keys()] }),
  relocate: (towerUid, padId) => App.battle.relocate(towerUid, padId),
  cssVar: (k, v) => { if (v === undefined) return getComputedStyle(document.documentElement).getPropertyValue(k); document.documentElement.style.setProperty(k, v); layoutBattle(); return v; },
};

boot();
