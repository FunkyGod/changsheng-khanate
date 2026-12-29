import './styles.css';
import {
  CFG, BASE, MAPS, ENV_INFO, SYNERGY_LIST, NODE_BUFFS, nodeById, towerById, heroById, enemyById, bossById,
  waveNodeById, mapCfgById, towerArtUrl, enemyArtUrl, bossArtUrl, bossIconUrl, bossPortraitUrl, heroPortraitUrl,
  heroIconUrl, heroPieceUrl, heroSkillUrl, nodeDisplayName, display,
} from './data.js';
import { DisplayName, envName, ultName } from './names.js';
import {
  getState, saveState, resetSave, syncUnlocks, computeBuffs, clearedNodeIds, isNodeCleared, isNodeUnlocked,
  maxHeroSlots, commandCap, factionUnlocked, rumUnlocked, endlessUnlocked, towerBuildCost, towerUpgradeCost,
  sellRefund, tributePerMin, computeOfflineAmounts, claimOffline, addCurrency, spendCurrency, recruit,
  ALL_HERO_IDS, HERO_ULT_NAME, HERO_ULT_DESC, HERO_AURA_DESC, HERO_ROLE, heroLevelCost, heroLevelUp, heroStarCost,
  heroStarUp, toggleFormation, checkInStatus, CHECKIN_REWARDS, claimCheckIn, DAILY_TASKS, claimDaily, addDaily,
  adCount, bumpAd, adLimit, sealsPreview, canPrestige, doPrestige, buyTalent, upgradeTech, techCost, upgradeRelic,
  relicCost, upgradeCattle, cattleTrainingCost, firstClearReward, replayReward, sweepReward, canSweepToday,
  recordBattleResult, grantEndlessRewards, idleMultipliers, todayStr, HERO_UNLOCK_NODE, techLevel,
} from './save.js';
import { BattleEngine } from './battle.js';
import { BattleRenderer, GlbManager } from './render3d.js';
import { Platform } from './platform.js';
import { sfx, setAudioEnabled, unlockAudio, startBgm, stopBgm } from './audio.js';

const $ = (sel, root) => (root || document).querySelector(sel);
const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fmt = (n) => {
  n = Number(n) || 0;
  if (Math.abs(n) >= 1e6) return (n / 1e6).toFixed(2).replace(/\.?0+$/, '') + 'M';
  if (Math.abs(n) >= 1e4) return (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'K';
  return String(Math.floor(n));
};
const pct = (v) => Math.round((v || 0) * 100) + '%';
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const starStr = (n) => '★'.repeat(n) + '☆'.repeat(Math.max(0, 3 - n));
const heroName = (id) => DisplayName(id, id);
const heroRole = (h) => DisplayName('role.' + h.role, h.role);
const rarityName = (r) => (r === 'SSR' || r === 'SR' || r === 'R') ? DisplayName('rarity.' + r, r) : r;
const towerName = (baseId, level, branch) => {
  if (level >= 4 && branch && towerById[baseId] && towerById[baseId].branches[branch]) return DisplayName(towerById[baseId].branches[branch].id, towerById[baseId].branches[branch].name);
  return DisplayName(baseId, baseId);
};

const App = {
  screen: 'home',
  engine: null,
  renderer: null,
  glb: null,
  modal: null,
  mapNode: null,
  selectedNode: null,
  selectedTowerUid: null,
  buildMode: null,
  moveMode: false,
  heroSelect: null,
  codexTab: 'towers',
  techTab: 'yuan',
  recruitResults: null,
  result: null,
  drag: null,
  dragBuild: null,
  _lastCheckpointWave: -1,
  _endHandled: false,
  _lastBossPhase: {},
  _hudAcc: 0,
  _modalTick: null,
};

function state() { return getState(); }
function buffs() { const s = state(); return computeBuffs(s); }

// ---------- 通用 UI ----------
function toast(msg, kind) {
  const root = $('#toast-root');
  const el = document.createElement('div');
  el.className = 'toast ' + (kind || '');
  el.textContent = msg;
  root.appendChild(el);
  setTimeout(() => el.classList.add('show'), 10);
  setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 260); }, 2100);
}
function resChip(kind, label) {
  const s = state();
  return `<div class="res-chip"><span class="res-badge ${kind}">${label}</span><b>${fmt(s.currencies[kind] || 0)}</b></div>`;
}
function resourceBar() {
  const s = state();
  return `<div class="res-row">
    ${resChip('cattle', '牛')}${resChip('silk', '丝')}${resChip('silver', '银')}${resChip('enhStone', '石')}
    <div class="res-chip seal"><span class="res-badge seal">印</span><b>${fmt(s.prestige.seals || 0)}</b></div>
  </div>`;
}
function safeAreaInset() {
  const sa = Platform.safeArea();
  if (sa && typeof sa.top === 'number') return sa;
  return null;
}

// ---------- 屏幕切换 ----------
function showScreen(name) {
  App.screen = name;
  $$('.screen').forEach(el => el.classList.toggle('active', el.id === 'screen-' + name));
  if (name !== 'battle') { /* keep audio bgm */ }
}
function navHome() {
  if (App.engine && !App.engine.finished) { /* leaving battle? only called outside battle */ }
  closeModal();
  showScreen('home');
  renderHome();
  saveState();
}
function navMap(focusNode) {
  if (focusNode != null) App.selectedNode = focusNode;
  else if (App.selectedNode == null) {
    const cleared = clearedNodeIds(state());
    const maxCleared = cleared.length ? Math.max(...cleared) : 0;
    App.selectedNode = Math.min(20, maxCleared + 1);
  }
  closeModal();
  showScreen('map');
  renderMap();
  saveState();
}

// ---------- 首页 ----------
function renderHome() {
  const s = state();
  syncUnlocks(s);
  const cleared = clearedNodeIds(s);
  const nextNode = Math.min(20, cleared.length ? Math.max(...cleared) + 1 : 1);
  const offline = computeOfflineAmounts(s, Date.now());
  const pending = offline.total > 0 ? offline : null;
  const nd = nodeById[nextNode];
  const slots = maxHeroSlots(s);
  const title = s.profile.title || '草原新汗';
  const root = $('#screen-home');
  root.innerHTML = `
    <div class="home-bg" style="background-image:url('assets/scene/camp.webp')"></div>
    <div class="home-shade"></div>
    <div class="home-top safe-top">
      <div class="profile-row">
        <div class="profile-badge">汗</div>
        <div class="profile-info">
          <div class="pname">${esc(s.profile.name)}</div>
          <div class="ptitle">${esc(title)} · 已占领 ${cleared.length}/20 · 名将位 ${slots}</div>
        </div>
        <button class="icon-btn" data-action="open-settings" aria-label="设置">⚙</button>
      </div>
      ${resourceBar()}
    </div>
    <div class="home-center">
      <div class="title-ornament top"></div>
      <h1 class="game-title"><span class="t-small">长生天之弓</span><span class="t-big">汗国纪元</span></h1>
      <div class="title-sub">CHANG SHENG · KHANATE ERA</div>
      <div class="home-stats">
        <span>贡品 ${fmt(tributePerMin(s))}/分</span>
        <span>·</span>
        <span>分封 ${s.prestige.count} 次</span>
        <span>·</span>
        <span>无尽最高 ${s.prestige.maxWaveRecord || 0} 波</span>
      </div>
      ${pending ? `<button class="offline-banner" data-action="open-idle">
        <span class="ob-icon">贡</span>
        <span class="ob-text">离线纳贡待领取 <b>${fmt(pending.total)}</b></span>
        <span class="ob-arrow">领取 ›</span>
      </button>` : ''}
    </div>
    <div class="home-bottom safe-bottom">
      <button class="cta-main" data-action="nav-map">
        <span class="cta-icon">⚔</span>
        <span class="cta-main-text"><b>继续征程</b><small>${DisplayName('node_' + String(nextNode).padStart(2, '0'))} · ${ENV_INFO[MAPS[nd.map].env].name}</small></span>
        <span class="cta-arrow">›</span>
      </button>
      <div class="home-grid">
        <button class="grid-btn" data-action="open-recruit"><span class="gb-ico">✦</span><span>招募名将</span></button>
        <button class="grid-btn" data-action="open-heroes"><span class="gb-ico">⚑</span><span>名将养成</span></button>
        <button class="grid-btn" data-action="open-tech"><span class="gb-ico">❖</span><span>汗国养成</span></button>
        <button class="grid-btn" data-action="open-prestige"><span class="gb-ico">封</span><span>分封汗国</span></button>
        <button class="grid-btn" data-action="open-endless"><span class="gb-ico">∞</span><span>无尽试炼</span>${endlessUnlocked(s) ? '' : '<i class="lock-dot"></i>'}</button>
        <button class="grid-btn" data-action="open-idle"><span class="gb-ico">贡</span><span>斡耳朵纳贡</span>${pending ? '<i class="red-dot"></i>' : ''}</button>
        <button class="grid-btn" data-action="open-daily"><span class="gb-ico">签</span><span>签到日常</span>${checkInStatus(s).canClaim ? '<i class="red-dot"></i>' : ''}</button>
        <button class="grid-btn" data-action="open-codex"><span class="gb-ico">卷</span><span>图鉴</span></button>
        <button class="grid-btn" data-action="open-settings"><span class="gb-ico">⚙</span><span>设置</span></button>
      </div>
    </div>
  `;
}

// ---------- 舆图 ----------
// 4 列 × 5 行蛇形网格（坐标百分比）：节点固定 74×58，四视口无相交且全部在可视区
const NODE_POS = [
  [12.5, 10], [37.5, 10], [62.5, 10], [87.5, 10],
  [87.5, 30], [62.5, 30], [37.5, 30], [12.5, 30],
  [12.5, 50], [37.5, 50], [62.5, 50], [87.5, 50],
  [87.5, 70], [62.5, 70], [37.5, 70], [12.5, 70],
  [12.5, 90], [37.5, 90], [62.5, 90], [87.5, 90],
];
const ACTS = [
  { name: '序幕 · 苍狼原', range: [1, 2], color: '#8a6a3a' },
  { name: 'I · 黄金谷沙海', range: [3, 7], color: '#C9974C' },
  { name: 'II · 千塔之城', range: [8, 12], color: '#1F7A8C' },
  { name: 'III · 冰河原野', range: [13, 17], color: '#30527A' },
  { name: '未竟之业 · 终局', range: [18, 20], color: '#8C2D2D' },
];

function renderMap() {
  const s = state();
  syncUnlocks(s);
  if (App.selectedNode == null) App.selectedNode = 1;
  const nodesHtml = CFG.nodes.map(n => {
    const pos = NODE_POS[n.id - 1];
    const cleared = s.territory['N' + n.id];
    const unlocked = isNodeUnlocked(s, n.id);
    const sel = App.selectedNode === n.id;
    const boss = n.boss ? 'boss' : '';
    const stateCls = (cleared ? 'cleared' : '') + (unlocked ? ' unlocked' : ' locked') + (sel ? ' selected' : '') + (boss ? ' is-boss' : '');
    return `<button class="map-node ${stateCls}" style="left:${pos[0]}%;top:${pos[1]}%" data-action="select-node" data-node="${n.id}">
      <span class="mn-medal">${n.id}${n.boss ? '<i class="boss-crown">♛</i>' : ''}</span>
      <span class="mn-name">${esc(DisplayName('node_' + String(n.id).padStart(2, '0')))}</span>
      <span class="mn-stars">${cleared ? starStr(cleared.stars) : (unlocked ? '可挑战' : '未解锁')}</span>
    </button>`;
  }).join('');
  // 蛇形行军连接路径（viewBox 0..100，随容器等比）
  let pathD = '';
  NODE_POS.forEach((p, i) => {
    const x = p[0], y = p[1];
    if (i === 0) pathD += `M ${x} ${y}`;
    else {
      const prev = NODE_POS[i - 1];
      const px = prev[0], py = prev[1];
      const mx = (px + x) / 2, my = (py + y) / 2;
      pathD += ` Q ${mx} ${my} ${x} ${y}`;
    }
  });
  // 章节标题独立带（位于地图滚动区上方，不与节点相交）
  const actsHtml = ACTS.map(a => `<div class="act-label" style="border-color:${a.color}"><i style="background:${a.color}"></i>${esc(a.name)}</div>`).join('');
  const sel = nodeById[App.selectedNode];
  const clearedSel = s.territory['N' + sel.id];
  const selUnlocked = isNodeUnlocked(s, sel.id);
  const mapDef = MAPS[sel.map];
  const env = ENV_INFO[mapDef.env] || ENV_INFO.clear;
  const buff = NODE_BUFFS[sel.id];
  const hasCheckpoint = s.pendingBattle && s.pendingBattle.nodeId === sel.id && s.pendingBattle.mode === 'main';
  const detail = `<div class="node-detail" id="node-detail">
      <div class="nd-head">
        <div class="nd-title"><b>第 ${sel.id} 关 · ${esc(DisplayName('node_' + String(sel.id).padStart(2, '0')))}</b>
          <span class="nd-stars">${starStr(clearedSel ? clearedSel.stars : 0)}</span></div>
        <div class="nd-sub">${esc(DisplayName(mapDef.id))} · ${esc(env.name)} · ${waveNodeById[sel.id].totalWaves} 波 · 军情 ${sel.difficulty.toFixed(2)}×</div>
      </div>
      <div class="nd-meta">
        <div class="nd-line"><span class="tag">环境</span>${esc(env.desc)}</div>
        <div class="nd-line"><span class="tag">版图</span>${esc(buff.text)}${buff.unlock ? ' · ' + esc(buff.unlock) : ''}</div>
        ${sel.boss ? `<div class="nd-line"><span class="tag boss">首领</span>${esc(DisplayName(sel.boss))}</div>` : ''}
      </div>
      <div class="nd-actions">
        ${hasCheckpoint ? `<button class="btn primary" data-action="resume-battle" data-node="${sel.id}">继续战斗</button>` : ''}
        <button class="btn primary ${selUnlocked ? '' : 'disabled'}" data-action="enter-battle" data-node="${sel.id}" ${selUnlocked ? '' : 'disabled'}>${clearedSel ? '再次挑战' : '进入战斗'}</button>
        ${clearedSel && clearedSel.stars >= 3 ? `<button class="btn gold" data-action="sweep-node" data-node="${sel.id}">扫荡 (${Math.max(0, 3 - (s.daily.sweepsUsed || 0))}/3)</button>` : ''}
      </div>
      ${selUnlocked ? '' : '<div class="nd-lock">通关上一节点后解锁</div>'}
    </div>`;
  const root = $('#screen-map');
  root.innerHTML = `
    <div class="map-top safe-top">
      <button class="icon-btn" data-action="nav-home" aria-label="返回">‹</button>
      <div class="map-title"><b>汗国舆图</b><small>贡品 ${fmt(tributePerMin(s))}/分 · 已占领 ${clearedNodeIds(s).length}/20</small></div>
      <div class="map-res">${resChip('silver', '银')}${resChip('cattle', '牛')}</div>
    </div>
    <div class="map-acts">${actsHtml}</div>
    <div class="map-scroll">
      <div class="map-canvas">
        <div class="parchment-texture"></div>
        <svg class="map-svg" viewBox="0 0 100 100" preserveAspectRatio="none">
          <path d="${pathD}" fill="none" stroke="rgba(120,86,44,0.32)" stroke-width="7" stroke-linecap="round" stroke-dasharray="2 10" vector-effect="non-scaling-stroke"/>
          <path d="${pathD}" fill="none" stroke="rgba(140,45,45,0.55)" stroke-width="2.2" stroke-dasharray="8 7" vector-effect="non-scaling-stroke"/>
        </svg>
        ${nodesHtml}
      </div>
    </div>
    ${detail}
  `;
}

// ---------- 弹窗框架 ----------
function openModal(type, data) {
  App.modal = { type, data: data || {} };
  renderModal();
}
function closeModal() {
  App.modal = null;
  $('#modal-root').innerHTML = '';
}
function refreshModal() { if (App.modal) renderModal(); }
function modalShell(title, body, opts = {}) {
  return `<div class="modal-backdrop ${opts.cls || ''}" data-action="${opts.noClose ? '' : 'close-modal-bg'}">
    <div class="modal-card ${opts.wide ? 'wide' : ''}">
      <div class="modal-head"><h3>${title}</h3><button class="modal-close" data-action="close-modal">✕</button></div>
      <div class="modal-body">${body}</div>
      ${opts.foot || ''}
    </div>
  </div>`;
}
function renderModal() {
  const m = App.modal;
  const root = $('#modal-root');
  if (!m) { root.innerHTML = ''; return; }
  let html = '';
  switch (m.type) {
    case 'recruit': html = modalRecruit(); break;
    case 'heroes': html = modalHeroes(); break;
    case 'tech': html = modalTech(); break;
    case 'prestige': html = modalPrestige(); break;
    case 'idle': html = modalIdle(); break;
    case 'daily': html = modalDaily(); break;
    case 'codex': html = modalCodex(m.data); break;
    case 'settings': html = modalSettings(); break;
    case 'endless': html = modalEndless(); break;
    case 'odds': html = modalOdds(); break;
    case 'ad': html = modalAd(m.data); break;
    case 'confirm': html = modalConfirm(m.data); break;
    case 'result': html = modalResult(m.data); break;
    case 'codex-detail': html = modalCodexDetail(m.data); break;
    case 'pause': html = modalPause(); break;
    default: html = modalShell('提示', '敬请期待');
  }
  root.innerHTML = html;
}

function modalOdds() {
  const r = CFG.metaProgression.recruitment;
  return modalShell('招募概率公示', `
    <div class="odds-table">
      <div class="odds-row"><span>${esc(rarityName('SSR'))}名将 · ${esc(rarityName('SSR'))}（SSR）</span><b>${(r.rates.SSR * 100).toFixed(1)}%</b></div>
      <div class="odds-row"><span>${esc(rarityName('SR'))}名将（SR）</span><b>${(r.rates.SR * 100).toFixed(1)}%</b></div>
      <div class="odds-row"><span>${esc(rarityName('R'))}武将（R）</span><b>${(r.rates.R * 100).toFixed(1)}%</b></div>
      <div class="odds-row"><span>名将碎片包</span><b>${(r.rates.shards * 100).toFixed(1)}%</b></div>
      <div class="odds-note">${esc(rarityName('SR'))}保底：每 ${r.hardPitySR} 抽必出${esc(rarityName('SR'))}或以上；${esc(rarityName('SSR'))}软保底：第 ${r.softPityStart} 抽起每抽 +${(r.softPityStep * 100).toFixed(1)}%；${esc(rarityName('SSR'))}硬保底：${r.hardPitySSR} 抽必出。重复名将转化为碎片：${esc(rarityName('SSR'))} ${r.dupShards.SSR} / ${esc(rarityName('SR'))} ${r.dupShards.SR} / ${esc(rarityName('R'))} ${r.dupShards.R}。单抽 ${r.singleCostSilver} 白银，十连 ${r.tenPullCostSilver} 白银。</div>
    </div>
  `);
}

function modalRecruit() {
  const s = state();
  const rc = CFG.metaProgression.recruitment;
  const freeUsed = adCount(s, 'free_ten_pull') >= adLimit('free_ten_pull');
  const results = App.recruitResults || [];
  const heroCard = (h, name, rarity, sub) => `<div class="recruit-card ${['SSR','SR','R'].includes(rarity) ? rarity : ''}">
      <img src="${heroPortraitUrl(h.id)}" alt="${esc(name)}" loading="lazy"/>
      <div class="rc-name">${esc(name)}</div><div class="rc-rar">${esc(rarityName(rarity))}</div><div class="rc-sub">${esc(sub || '')}</div></div>`;
  const resHtml = results.length ? `<div class="recruit-results">${results.map(r => {
    if (r.type === 'shards') return heroCard(heroById[r.heroId] || heroById.hero_jelme, heroName(r.heroId), '碎片', '碎片 +' + r.amount);
    const h = heroById[r.heroId];
    const nm = HERO_ROLE[r.heroId] ? r.rarity : '';
    return heroCard(h, heroName(r.heroId), r.rarity, r.type === 'new' ? '新名将加入' : (r.type === 'dup' ? '转化碎片 +' + r.shards : ''));
  }).join('')}</div>` : '';
  return modalShell('招募名将 · 斡耳朵大帐', `
    <div class="recruit-top">
      <div class="rc-stat"><span>白银</span><b>${fmt(s.currencies.silver)}</b></div>
      <div class="rc-stat"><span>距${esc(rarityName('SSR'))}保底</span><b>${rc.hardPitySSR - (s.gacha.pitySSR || 0)} 抽</b></div>
      <div class="rc-stat"><span>距${esc(rarityName('SR'))}保底</span><b>${Math.max(0, rc.hardPitySR - (s.gacha.pitySR || 0))} 抽</b></div>
    </div>
    <div class="recruit-btns">
      <button class="btn" data-action="recruit-one">单抽 · ${rc.singleCostSilver} 银</button>
      <button class="btn gold" data-action="recruit-ten">十连 · ${rc.tenPullCostSilver} 银</button>
      ${s.items.tenPullTickets > 0 ? `<button class="btn gold" data-action="recruit-ticket">十连券 ×${s.items.tenPullTickets}</button>` : ''}
      <button class="btn ${freeUsed ? 'disabled' : 'teal'}" data-action="recruit-free" ${freeUsed ? 'disabled' : ''}>免费十连 ${freeUsed ? '(今日已领)' : '(自愿观看激励)'}</button>
    </div>
    <div class="odds-link" data-action="open-odds">查看概率公示 ›</div>
    <div class="panel-note">每日免费奖励：可自愿观看激励视频领取 1 次免费十连；不看也能正常游玩，中途取消或加载失败不发放奖励。</div>
    ${resHtml || ('<div class="recruit-empty">十连必出至少 1 名' + esc(rarityName('SR')) + '或以上名将。首次分封汗国必得苍狼可汗·铁木。</div>')}
  `, { wide: true });
}

function modalHeroes() {
  const s = state();
  const slots = maxHeroSlots(s);
  const owned = ALL_HERO_IDS.filter(id => s.heroes[id].owned).sort((a, b) => {
    const ra = { SSR: 0, SR: 1, R: 2 }[heroById[a].rarity], rb = { SSR: 0, SR: 1, R: 2 }[heroById[b].rarity];
    return ra - rb || (s.heroes[b].level - s.heroes[a].level);
  });
  const locked = ALL_HERO_IDS.filter(id => !s.heroes[id].owned);
  const cards = owned.map(id => {
    const h = s.heroes[id], cfg = heroById[id];
    const lvCost = heroLevelCost(id, s);
    const starCost = heroStarCost(id, s);
    const inForm = s.formation.includes(id);
    const canLevel = s.currencies.cattle >= lvCost.cattle && s.currencies.silver >= lvCost.silver && h.level < 60;
    const canStar = starCost != null && h.shards >= starCost;
    return `<div class="hero-card ${inForm ? 'deployed' : ''}">
      <div class="hc-head">
        <img src="${heroIconUrl(id)}" alt="${esc(heroName(id))}" loading="lazy"/>
        <div class="hc-title"><b>${esc(heroName(id))}</b><span class="rar ${cfg.rarity}">${esc(rarityName(cfg.rarity))} · ${esc(heroRole(cfg))}</span></div>
        <div class="hc-lv">Lv.${h.level}<small>${'★'.repeat(h.stars)}</small></div>
      </div>
      <div class="hc-desc">${esc(HERO_AURA_DESC[id] || '')}</div>
      <div class="hc-desc ult">${esc(HERO_ULT_NAME[id])}：${esc(HERO_ULT_DESC[id] || '')}</div>
      <div class="hc-meta"><span>碎片 ${h.shards}</span><span>大招倍率 ×${(1 + 0.045 * (h.level - 1)).toFixed(2)}</span><span>驻守Lv${h.stars}★</span></div>
      <div class="hc-actions">
        <button class="btn sm ${canLevel ? '' : 'disabled'}" data-action="hero-level" data-hero="${id}" ${canLevel ? '' : 'disabled'}>升级 (牛${fmt(lvCost.cattle)}/银${fmt(lvCost.silver)})</button>
        ${starCost != null ? `<button class="btn sm gold ${canStar ? '' : 'disabled'}" data-action="hero-star" data-hero="${id}" ${canStar ? '' : 'disabled'}>升星 (碎片${starCost})</button>` : '<span class="chip">已满星</span>'}
        <button class="btn sm ${inForm ? 'teal' : ''}" data-action="hero-deploy" data-hero="${id}">${inForm ? '已上阵 · 下阵' : '上阵驻守'}</button>
      </div>
    </div>`;
  }).join('');
  const lockedHtml = locked.length ? `<div class="locked-heroes"><h4>尚未结缘</h4><div class="locked-grid">${locked.map(id => {
    const n = HERO_UNLOCK_NODE[id];
    let hint = '招募获得';
    if (id === 'hero_genghis') hint = '首次分封保底 / 招募';
    else if (id === 'hero_jebe') hint = '招募 / 苍狼原三星';
    else if (n && n < 999) hint = `通关「${DisplayName('node_' + String(n).padStart(2, '0'))}」/ 招募`;
    return `<div class="locked-chip"><img src="${heroIconUrl(id)}" alt="" loading="lazy"/><span>${esc(heroName(id))}</span><small>${hint}</small></div>`;
  }).join('')}</div></div>` : '';
  return modalShell(`名将养成 · 上阵 ${s.formation.length}/${slots}`, `
    <div class="panel-note">上阵名将进入战斗后自动驻守防御塔；驻守光环自 Lv1/1★ 生效，大招可手动释放或由「自动大招」代劳。</div>
    <div class="hero-list">${cards}</div>
    ${lockedHtml}
  `, { wide: true });
}

function modalTech() {
  const s = state();
  const facs = [
    { id: 'yuan', name: DisplayName('yuan') }, { id: 'chagatai', name: DisplayName('chagatai') },
    { id: 'ilkhan', name: DisplayName('ilkhan') }, { id: 'goldenhorde', name: DisplayName('goldenhorde') },
  ];
  const cat = s.cattleTrainingLv || 0;
  const catMax = cat >= 30;
  const catCost = cattleTrainingCost(cat, s);
  const techItems = CFG.metaProgression.silkTechTree.map(t => {
    const lv = s.tech[t.id] || 0;
    const max = lv >= t.maxLv;
    const cost = techCost(t.id, lv);
    const factionLocked = !factionUnlocked(s, t.faction);
    return `<div class="tech-item ${max ? 'maxed' : ''}">
      <div class="ti-head"><b>${esc(DisplayName('tech.' + t.id, t.name))}</b><span>${lv}/${t.maxLv}</span></div>
      <div class="ti-desc">${esc(t.effect)}</div>
      <button class="btn sm ${max || factionLocked || s.currencies.silk < cost ? 'disabled' : ''}" data-action="tech-up" data-tech="${t.id}" ${max || factionLocked ? 'disabled' : ''}>${factionLocked ? '势力未解锁' : (max ? '已满级' : `研发 ${fmt(cost)} 丝`)}</button>
    </div>`;
  }).join('');
  const relicSlots = [
    { id: 'atk', name: '兵符（攻击）', eff: '全塔攻击 +3%/级', cur: s.relics.atk || 0 },
    { id: 'crit', name: '马镫（暴击）', eff: '全塔暴击 +0.8%/级', cur: s.relics.crit || 0 },
    { id: 'cd', name: '宝玺（大招冷却）', eff: '全英雄大招 CD -0.6%/级', cur: s.relics.cd || 0 },
  ];
  const relics = relicSlots.map(r => {
    const lv = r.cur, max = lv >= 20, cost = relicCost(lv);
    return `<div class="tech-item ${max ? 'maxed' : ''}"><div class="ti-head"><b>${r.name}</b><span>${lv}/20</span></div><div class="ti-desc">${r.eff}</div>
      <button class="btn sm ${max || s.currencies.enhStone < cost ? 'disabled' : ''}" data-action="relic-up" data-slot="${r.id}" ${max ? 'disabled' : ''}>${max ? '已满级' : `精炼 ${fmt(cost)} 石`}</button></div>`;
  }).join('');
  return modalShell('汗国养成 · 兵种 / 科技 / 信物', `
    <div class="res-line">${resChip('cattle', '牛')}${resChip('silk', '丝')}${resChip('enhStone', '石')}</div>
    <h4 class="sec-title">兵种强化（牛羊）</h4>
    <div class="tech-item ${catMax ? 'maxed' : ''}"><div class="ti-head"><b>兵种基础强化</b><span>Lv ${cat}/30</span></div>
      <div class="ti-desc">全塔基础攻击 +${cat * 5}%（每级 +5%）；满级后开启无尽军械</div>
      <button class="btn sm ${catMax || s.currencies.cattle < catCost ? 'disabled' : ''}" data-action="cattle-up" ${catMax ? 'disabled' : ''}>${catMax ? '已满级' : `强化 ${fmt(catCost)} 牛`}</button></div>
    <h4 class="sec-title">四国科技树（丝绸）</h4>
    <div class="tech-grid">${techItems}</div>
    <h4 class="sec-title">名将信物精炼（强化石 · 全队共享）</h4>
    <div class="tech-grid">${relics}</div>
  `, { wide: true });
}

function modalPrestige() {
  const s = state();
  const cleared = clearedNodeIds(s).length;
  const preview = sealsPreview(s);
  const can = canPrestige(s);
  const branches = {};
  CFG.prestige.talents.forEach(t => { (branches[t.branch] = branches[t.branch] || []).push(t); });
  const talHtml = Object.keys(branches).map(br => `<h4 class="sec-title">${esc(br)}</h4><div class="tal-grid">${branches[br].map(t => {
    const lv = s.talents[t.id] || 0, max = lv >= t.maxLv, cost = talentCostOf(t, lv, s);
    return `<div class="tech-item ${max ? 'maxed' : ''}">
      <div class="ti-head"><b>${esc(DisplayName('talent.' + t.id, t.name))}</b><span>${lv}/${t.maxLv}</span></div>
      <div class="ti-desc">${esc(t.effectPerLv)}</div>
      <button class="btn sm gold ${max || s.prestige.seals < cost ? 'disabled' : ''}" data-action="talent-up" data-talent="${t.id}" ${max ? 'disabled' : ''}>${max ? '已满' : `点亮 ${cost} 印`}</button>
    </div>`;
  }).join('')}</div>`).join('');
  return modalShell('分封汗国 · 长生天之印', `
    <div class="prestige-top">
      <div class="pt-box"><span>已占领节点</span><b>${cleared}/20</b></div>
      <div class="pt-box"><span>本轮可获印记</span><b>${preview}</b></div>
      <div class="pt-box"><span>当前印记</span><b>${fmt(s.prestige.seals)}</b></div>
      <div class="pt-box"><span>分封次数</span><b>${s.prestige.count}</b></div>
    </div>
    <div class="panel-note">分封重置已占领版图，保留名将/星级/强化石/天赋/图鉴/最高波次；首次分封必得 SSR 苍狼可汗·铁木，并获得长生天之印用于永久天赋。需通关「${DisplayName('node_04')}」后开放。</div>
    <button class="btn big ${can && preview > 0 ? 'red' : 'disabled'}" data-action="prestige-ask" ${can && preview > 0 ? '' : 'disabled'}>${can ? '发动分封汗国' : '尚未通关 ' + esc(DisplayName('node_04'))}</button>
    ${talHtml}
  `, { wide: true });
}
function talentCostOf(t, lv, s) {
  let c = Math.round(t.baseCost * Math.pow(t.costMult, lv));
  const firstRing = ['tal_start_gold', 'tal_command_cap', 'tal_offline_eff', 'tal_hero_cd'];
  if (lv === 0 && (s.prestige.count || 0) <= 1 && firstRing.includes(t.id)) c = Math.round(c * 0.5);
  return c;
}

function modalIdle() {
  const s = state();
  const now = Date.now();
  const off = computeOfflineAmounts(s, now);
  const im = idleMultipliers(s);
  const quickUsed = adCount(s, 'quick_tribute'), quickMax = adLimit('quick_tribute');
  const rates = s.idleEconomyRate || null;
  return modalShell('斡耳朵纳贡 · 离线贡品', `
    <div class="idle-hero">
      <div class="idle-rate"><span>贡品速率</span><b>${fmt(off.rate)}/分</b></div>
      <div class="idle-rate"><span>离线时长</span><b>${(off.cappedMs / 3600000).toFixed(1)}h / ${off.cappedHours}h</b></div>
      <div class="idle-rate"><span>领取效率</span><b>${pct(off.eff)}</b></div>
    </div>
    <div class="idle-amounts">
      <div class="ia"><i class="res-badge cattle">牛</i><b>${fmt(off.cattle)}</b><small>×${im.cattle.toFixed(2)}</small></div>
      <div class="ia"><i class="res-badge silk">丝</i><b>${fmt(off.silk)}</b><small>×${im.silk.toFixed(2)}</small></div>
      <div class="ia"><i class="res-badge silver">银</i><b>${fmt(off.silver)}</b><small>×${im.silver.toFixed(2)}</small></div>
      <div class="ia"><i class="res-badge enhStone">石</i><b>${fmt(off.enhStone)}</b><small>×${im.stone.toFixed(2)}</small></div>
    </div>
    <div class="idle-actions">
      <button class="btn primary ${off.total > 0 ? '' : 'disabled'}" data-action="idle-claim" ${off.total > 0 ? '' : 'disabled'}>一键领取</button>
      <button class="btn gold ${off.total > 0 && adCount(s, 'double_offline') < adLimit('double_offline') ? '' : 'disabled'}" data-action="idle-double" ${off.total > 0 ? '' : 'disabled'}>双倍领取(自愿观看激励 ${adCount(s, 'double_offline')}/${adLimit('double_offline')})</button>
    </div>
    <div class="idle-quick">
      <div class="iq-title">快速纳贡 · 120 分钟等值贡品</div>
      <button class="btn sm teal ${quickUsed < quickMax ? '' : 'disabled'}" data-action="quick-tribute" ${quickUsed < quickMax ? '' : 'disabled'}>立即纳贡 (${quickUsed}/${quickMax})</button>
    </div>
    <div class="panel-note">离线贡品 = 已占领版图贡品速率之和 × 离线时长(上限${off.cappedHours}小时) × 效率${pct(off.eff)}，按牛45% / 丝30% / 银20% / 石5%拆分；名将挂机锚点与版图 Buff 可提高各资源倍率。离开游戏也会继续纳贡。</div>
    <div class="panel-note">每日免费奖励：双倍领取与快速纳贡可自愿观看激励视频；不看也能正常游玩，中途取消或加载失败不发放奖励。</div>
  `);
}

function modalDaily() {
  const s = state();
  const ci = checkInStatus(s);
  const rewards = CHECKIN_REWARDS.map(r => {
    const dayIdx = ((ci.nextStreak - 1) % 7) + 1;
    const isToday = ci.canClaim && dayIdx === r.day;
    const claimed = !ci.canClaim ? ci.streak >= dayIdx && ((ci.streak - dayIdx) % 7 === 0 ? false : ci.streak >= dayIdx) : false;
    return `<div class="ci-day ${isToday ? 'today' : ''} ${r.day === ci.day && !ci.canClaim ? 'done' : ''}"><div class="ci-num">第${r.day}天</div><div class="ci-ic">${r.day === 7 ? '券' : (r.day === 4 ? '碎' : '赏')}</div><div class="ci-reward">${esc(r.label)}</div></div>`;
  }).join('');
  const tasks = DAILY_TASKS.map(t => {
    const pr = s.daily.progress[t.id] || 0, done = pr >= t.target, claimed = s.daily.claimed[t.id];
    const rw = Object.keys(t.reward).map(k => `${k === 'cattle' ? '牛' : k === 'silk' ? '丝' : k === 'silver' ? '银' : '石'}×${t.reward[k]}`).join(' ');
    return `<div class="task-row ${claimed ? 'done' : ''}"><div class="tr-info"><b>${esc(t.name)}</b><small>奖励 ${rw}</small></div>
      <div class="tr-bar"><i style="width:${clamp(pr / t.target * 100, 0, 100)}%"></i><span>${Math.min(pr, t.target)}/${t.target}</span></div>
      <button class="btn sm ${claimed || !done ? 'disabled' : 'gold'}" data-action="daily-claim" data-task="${t.id}" ${claimed || !done ? 'disabled' : ''}>${claimed ? '已领' : '领取'}</button></div>`;
  }).join('');
  return modalShell('签到 · 日常试炼', `
    <h4 class="sec-title">七日签到 ${ci.canClaim ? '<span class="red-dot inline"></span>' : ''}</h4>
    <div class="checkin-grid">${rewards}</div>
    <button class="btn primary ${ci.canClaim ? '' : 'disabled'}" data-action="checkin-claim" ${ci.canClaim ? '' : 'disabled'}>${ci.canClaim ? '领取今日签到' : '今日已签到'}</button>
    <h4 class="sec-title">日常试炼</h4>
    <div class="task-list">${tasks}</div>
    <div class="panel-note">三星扫荡今日剩余免费次数：${Math.max(0, 3 - (s.daily.sweepsUsed || 0))}/3（在舆图选择三星节点扫荡）。</div>
  `, { wide: true });
}

function modalSettings() {
  const s = state();
  const st = s.settings;
  const tg = (key, label, desc) => `<div class="set-row"><div><b>${label}</b><small>${desc || ''}</small></div>
    <button class="toggle ${st[key] ? 'on' : ''}" data-action="toggle-setting" data-key="${key}"><i></i></button></div>`;
  return modalShell('设置', `
    ${tg('bgm', '背景音乐', '马头琴与呼麦氛围合奏（本地合成）')}
    ${tg('sfx', '音效', '箭矢、爆炸、号角与界面音效')}
    ${tg('haptics', '触感反馈', '支持设备上提供轻微震动')}
    ${tg('lowFx', '低特效模式', '减少粒子与飘字，不降低逻辑帧率')}
    ${tg('autoUlt', '自动大招', '新战斗默认自动释放名将大招')}
    ${tg('autoNext', '自动下一波', '通关「' + DisplayName('node_01') + '」后解锁，倒计时结束自动开战')}
    ${tg('tutorialOn', '新手提示', '显示建塔/升级/转职等引导提示')}
    <div class="set-row"><div><b>默认倍速</b><small>战斗内可随时切换 1×/2×/3×</small></div>
      <button class="btn sm" data-action="cycle-default-speed">${st.speed}×</button></div>
    <div class="set-row"><div><b>概率公示</b><small>招募概率与保底规则</small></div><button class="btn sm" data-action="open-odds">查看</button></div>
    ${Platform.name === 'xiaohongshu' && Platform.rewardReady ? `<div class="set-row"><div><b>赞赏支持</b><small>喜欢这款小工具？可自愿赞赏，不影响任何玩法与奖励</small></div><button class="btn sm gold" data-action="reward-author">赞赏</button></div>` : ''}
    <div class="set-row"><div><b>激励视频说明</b><small>仅用于每日免费奖励，玩家自愿观看；不看也能正常游玩，中途取消或加载失败不影响游戏与存档</small></div></div>
    <div class="set-row"><div><b>重置本地存档</b><small>清空全部进度，谨慎操作</small></div><button class="btn sm red" data-action="reset-save-ask">重置</button></div>
    <div class="about-box">《长生天之弓：汗国纪元》v1.0.0 · 单核心包三平台兼容 · 所有资源本地化，可离线游玩。<br/>平台：${Platform.name} · 分辨率 ${window.innerWidth}×${window.innerHeight}</div>
  `, { wide: true });
}

function modalEndless() {
  const s = state();
  const unlocked = endlessUnlocked(s);
  const candidates = CFG.nodes.filter(n => (s.territory['N' + n.id] && s.territory['N' + n.id].stars >= 3));
  const best = s.prestige.maxWaveRecord || 0;
  const lastNode = App.endlessNode || (candidates.length ? candidates[candidates.length - 1].id : null);
  const list = candidates.map(n => `<button class="node-pick ${lastNode === n.id ? 'on' : ''}" data-action="endless-pick" data-node="${n.id}">
      <b>第${n.id}关 · ${esc(DisplayName('node_' + String(n.id).padStart(2, '0')))}</b><small>${esc(DisplayName(MAPS[n.map].id))} · ${ENV_INFO[MAPS[n.map].env].name}</small></button>`).join('');
  return modalShell('无尽试炼 · 长生天试炼', `
    <div class="endless-head"><div><span>历史最高</span><b>${best} 波</b></div><div><span>本轮结算预期待遇</span><b>每5波 +18印记 · 每波 +15银</b></div></div>
    ${unlocked ? `
      <div class="panel-note">每 5 波轮换一位主线首领；每 25 波永久叠加一层环境（沙暴/泥沼/风暴）；第 10 波后全塔攻击每波 -2%（上限 -30%）。可随时在暂停菜单撤军结算。</div>
      <h4 class="sec-title">选择试炼战场（需三星通关）</h4>
      <div class="node-picks">${list}</div>
      <button class="btn big primary" data-action="endless-start" ${lastNode ? '' : 'disabled'}>进入无尽试炼</button>
    ` : `<div class="panel-note">尚未解锁。任意通关一个节点并达成三星（零漏怪）即可开启无尽试炼。</div>
      <button class="btn big disabled" disabled>未解锁</button>`}
  `);
}

function modalCodex(data) {
  const s = state();
  const tab = App.codexTab;
  const tabs = [['towers', '兵种'], ['heroes', '名将'], ['enemies', '敌军'], ['bosses', '首领']];
  let list = '';
  if (tab === 'towers') {
    const items = [];
    CFG.towers.forEach(t => {
      items.push({ id: t.id, name: DisplayName(t.id, t.name), img: towerArtUrl(t.id, 3, null), sub: DisplayName(t.faction) + ' · Lv1-3基础形态', kind: 'tower', extra: t });
      ['A', 'B'].forEach(br => {
        const b = t.branches[br];
        items.push({ id: b.id, name: DisplayName(b.id, b.name), img: towerArtUrl(t.id, 6, br), sub: `转职分支${br} · Lv4-6`, kind: 'tower', extra: t, br });
      });
    });
    CFG.specialStructures.forEach(sp => items.push({ id: sp.id, name: DisplayName(sp.id, sp.name), img: towerArtUrl(sp.id, sp.id === 'beacon_tower' ? 2 : 3, null), sub: '特殊设施', kind: 'special', extra: sp }));
    list = items.map(it => codexCard(it)).join('');
  } else if (tab === 'heroes') {
    list = CFG.heroes.map(h => codexCard({ id: h.id, name: heroName(h.id), img: heroPortraitUrl(h.id), sub: `${rarityName(h.rarity)} · ${heroRole(h)}${s.heroes[h.id].owned ? ' · 已结缘' : ' · 未结缘'}`, kind: 'hero', extra: h })).join('');
  } else if (tab === 'enemies') {
    list = CFG.enemies.map(e => codexCard({ id: e.id, name: DisplayName(e.id, e.name), img: enemyArtUrl(e.id), sub: e.tags.map(t => TAG_NAMES[t] || t).join(' / '), kind: 'enemy', extra: e })).join('');
  } else {
    list = CFG.bosses.map(b => codexCard({ id: b.id, name: DisplayName(b.id, b.name), img: bossPortraitUrl(b.id), sub: `第${b.node}关首领 · 血量 ${b.hpMult}× · 护甲 ${b.armor}`, kind: 'boss', extra: b })).join('');
  }
  return modalShell(`图鉴 · ${tabs.find(t => t[0] === tab)[1]}`, `
    <div class="codex-tabs">${tabs.map(t => `<button class="${tab === t[0] ? 'on' : ''}" data-action="codex-tab" data-tab="${t[0]}">${t[1]}</button>`).join('')}</div>
    <div class="codex-grid ${tab === 'towers' ? 'towers' : ''}">${list}</div>
  `, { wide: true });
}
const ATTACK_LABEL = { direct_single: '单体直射', displacement_shot: '击退连射', pierce_line: '直线贯穿', parabolic_aoe: '抛射范围', chain_arc: '连锁雷光', ground_dot: '地面持续', summon_block: '召唤阻挡', percent_execute: '百分比真伤', aura_econ: '光环辅助', none: '无', rum_camp: '同盟召唤', beacon: '烽火台' };
const DAMAGE_LABEL = { physical: '物理', alchemy: '炼金', true: '真实', hybrid: '混合', none: '无' };
const TAG_LABEL = { ranged: '远程', cavalry_archer: '骑射', anti_air: '对空', mobile: '可移动', control: '控制', siege: '攻城', aoe: '范围', shield_breaker: '碎盾', gunpowder: '火器', anti_giant: '反巨兽', alchemy: '炼金', dot: '持续伤害', true_dmg: '真实伤害', support: '辅助', econ: '经济', chain: '连锁', summon: '召唤', blocker: '阻挡', swarm_block: '人海', anti_fast: '反高速', melee: '近战' };
const TAG_NAMES = {
  light_swarm: '轻甲集群', fast_raider: '高速突袭', heavy_armor: '重甲具装', shield_wall: '城墙/护盾',
  giant_beast: '巨型霸体', ranged_slinger: '远程反击', stealth_ambush: '潜行伏击', flying_naval: '飞行/水军', purify_support: '净化辅助',
};
function codexCard(it) {
  return `<button class="codex-card" data-action="codex-detail" data-kind="${it.kind}" data-id="${it.id}" data-br="${it.br || ''}">
    <div class="cc-img"><img src="${it.img}" alt="${esc(it.name)}" loading="lazy"/></div>
    <div class="cc-name">${esc(it.name)}</div><div class="cc-sub">${esc(it.sub)}</div>
  </button>`;
}
function modalCodexDetail(d) {
  const id = d.id, kind = d.kind;
  let name = '', img = '', rows = [], desc = '';
  if (kind === 'tower') {
    const base = CFG.towers.find(t => t.id === (d.br ? id : id));
    const t = d.br ? CFG.towers.find(x => x.branches && Object.values(x.branches).some(b => b.id === id)) : base;
    const br = d.br ? Object.keys(t.branches).find(k => t.branches[k].id === id) : null;
    name = DisplayName(id, '');
    img = towerArtUrl(t.id, d.br ? 6 : 3, br);
    if (!d.br) {
      rows = [{ l: '定位', v: `${DisplayName(t.faction)} · ${ATTACK_LABEL[t.attackType] || t.attackType} · ${DAMAGE_LABEL[t.damageType] || t.damageType}` }, { l: 'Lv1 单发/间隔/射程', v: `${t.baseLevels[0].dmg} / ${t.baseLevels[0].interval}s / ${t.baseLevels[0].range}格` },
        { l: 'Lv3 单发/间隔/射程', v: `${t.baseLevels[2].dmg} / ${t.baseLevels[2].interval}s / ${t.baseLevels[2].range}格` },
        { l: '转职A', v: DisplayName(t.branches.A.id, t.branches.A.name) }, { l: '转职B', v: DisplayName(t.branches.B.id, t.branches.B.name) }];
    } else {
      const b = t.branches[br];
      const sp = b.levels[0];
      rows = [{ l: '分支', v: br + ' · ' + (ATTACK_LABEL[b.attackType] || b.attackType) + ' · ' + (DAMAGE_LABEL[b.damageType] || b.damageType) }, { l: 'Lv4 单发', v: `${sp.dmg || 0} · 间隔 ${sp.interval || '-'}s · 射程 ${sp.range || '-'}格` },
        { l: '标签', v: (b.tags || []).map(x => TAG_LABEL[x] || x).join(' / ') }, { l: '可移动', v: b.mobile ? '是（长按拖动迁徙）' : '否' }];
      if (t.id === 'ordu_pavilion') rows.push({ l: '辅助光环', v: `攻速 +${Math.round((sp.atkSpeedAura || 0) * 100)}% · 射程 +${Math.round((sp.rangeAura || 0) * 100)}%` });
      if (sp.pierceMax) rows.push({ l: '贯穿', v: `最多 ${sp.pierceMax} 人，后续衰减15%` });
      if (sp.chainTargets) rows.push({ l: '弹跳', v: `${sp.chainTargets} 目标，每跳衰减12%` });
      if (sp.summonHp) rows.push({ l: '召唤', v: `${sp.summonCount || 1}名 · HP${sp.summonHp} · 护甲${sp.summonArmor || 0} · 复活${sp.respawnSec}s` });
    }
  } else if (kind === 'special') {
    const sp = CFG.specialStructures.find(x => x.id === id);
    name = DisplayName(id, sp.name); img = towerArtUrl(id, 2, null);
    rows = id === 'beacon_tower' ? [{ l: '照明半径', v: 'Lv1 3.2格 / Lv2 4.2格' }, { l: '暴击光环', v: '+6% / +10%' }, { l: '作用', v: '范围内友塔免疫沙暴、显形潜行敌人；不占军令' }]
      : [{ l: '解锁', v: '通关「' + DisplayName('node_11') + '」' }, { l: '西亚战区', v: '成本-25%，召唤/火箭伤害+20%' }, { l: '等级', v: 'Lv1-Lv3 召唤2/3/3名双鹰骑步兵+火箭齐射' }];
  } else if (kind === 'hero') {
    const h = CFG.heroes.find(x => x.id === id);
    name = heroName(id); img = heroPortraitUrl(id);
    let idleTxt = '战局机制向';
    if (h.idleMult) idleTxt = `离线贡品效率 +${Math.round(h.idleMult * 100)}%`;
    else if (h.idleGold) idleTxt = `离线金币 +${Math.round(h.idleGold * 100)}%`;
    else if (h.idleCattle) idleTxt = `离线牛羊 +${Math.round(h.idleCattle * 100)}%`;
    else if (h.idleEnhStone) idleTxt = `离线强化石 +${Math.round(h.idleEnhStone * 100)}%`;
    else if (h.idleSilverSilk) idleTxt = `离线白银丝绸 +${Math.round(h.idleSilverSilk * 100)}%`;
    else if (h.idleAutoPush) idleTxt = `离线推关 +${Math.round(h.idleAutoPush * 100)}%`;
    rows = [{ l: '稀有度', v: `${rarityName(h.rarity)} · ${heroRole(h)}` }, { l: '大招', v: `${HERO_ULT_NAME[id]}（CD ${h.cd}s）` }, { l: '大招效果', v: HERO_ULT_DESC[id] || '' },
      { l: '驻守光环', v: HERO_AURA_DESC[id] || '' }, { l: '挂机锚点', v: idleTxt }];
  } else if (kind === 'enemy') {
    const e = CFG.enemies.find(x => x.id === id);
    name = DisplayName(id, e.name); img = enemyArtUrl(id);
    rows = [{ l: '标签', v: e.tags.map(t => TAG_NAMES[t] || t).join(' / ') }, { l: '血量', v: `${e.hpMult}× 基准` }, { l: '护甲 / 炼抗', v: `${e.armor} / ${e.res}` },
      { l: '移速', v: `${e.speed} 格/秒` }, { l: '赏金 / 漏怪', v: `${e.gold} 金 / 扣 ${e.leak} 血` }];
  } else if (kind === 'boss') {
    const b = CFG.bosses.find(x => x.id === id);
    name = DisplayName(id, b.name); img = bossPortraitUrl(id);
    const mech = {
      boss_jalal: 'P1 每10秒突进并召唤3名轻骑；半血进入P2：闪避+25%、移速+20%。',
      boss_bahadur: '免疫击退/恐惧；每9秒践踏晕眩召唤物并回血3%；40%血量狂暴。',
      boss_baghdad: '城墙护盾层（46×）；破盾前每11秒反击晕塔2秒；破盾后召4名盾卫+1祭司并提速。',
      boss_bela: '每16秒从冰河增援2名黑岩骑士+4名枪骑；半血展开晶壁护盾+20%最大生命并净化减速。',
      boss_hojo: '走海路无视地面召唤；每18秒触发沧溟风暴冻结2塔；半血放6艘快船分流。',
      boss_viet_java: '双首领：雾主周期潜行并立暗桩封锁近水塔；雨林象王践踏减速塔攻速；毒抗70。',
      boss_baibars: '65%血量伪装后撤2.8格并净化回血，3秒后绝命冲锋：移速1.85、护甲+40持续6秒。',
    }[id] || '';
    rows = [{ l: '血量倍率', v: `${b.hpMult}×${b.shieldMult ? ' + 护盾' + b.shieldMult + '×' : ''}` }, { l: '护甲 / 炼抗', v: `${b.armor} / ${b.res}` }, { l: '移速 / 扣血', v: `${b.speed} 格/秒 / 扣 ${b.leak} 血` }, { l: '核心机制', v: mech }];
  }
  return modalShell(`图鉴 · ${esc(name)}`, `
    <div class="codex-detail">
      <div class="cd-img"><img src="${img}" alt="${esc(name)}" loading="lazy"/></div>
      <div class="cd-info">${rows.map(r => `<div class="cd-row"><span>${esc(r.l)}</span><b>${esc(r.v)}</b></div>`).join('')}</div>
    </div>
    <button class="btn" data-action="codex-back">‹ 返回图鉴</button>
  `, { wide: true });
}

function modalAd(d) {
  return `<div class="modal-backdrop ad-backdrop"><div class="modal-card ad-card">
    <div class="ad-tag">激励视频 · 自愿观看</div>
    <h3>${esc(d.title || '观看激励视频')}</h3>
    <div class="ad-count" id="ad-count">${d.remain != null ? d.remain : 3}</div>
    <div class="ad-desc">${esc(d.desc || '免费自愿观看，完整观看后发放奖励；中途取消或加载失败不发放，不影响正常游玩。')}</div>
    <div class="ad-bar"><i id="ad-bar-fill" style="width:0%"></i></div>
    <button class="btn sm" data-action="ad-cancel">放弃奖励</button>
  </div></div>`;
}
function startSimAd(slot, title, desc, onDone) {
  let realAdRequested = false;
  const onCancel = (info) => {
    const isErr = info && info.reason === 'error';
    const code = info && info.code;
    if (!realAdRequested) closeModal();
    if (isErr) {
      if (code === 1004) toast('暂无广告，请稍后再试，不影响正常游玩');
      else toast('激励视频暂不可用，可继续正常游玩');
    } else toast('已取消观看，未发放奖励');
  };
  realAdRequested = Platform.requestRewardAd(slot, () => { bumpAd(state(), slot); onDone && onDone(); }, onCancel);
  if (realAdRequested) return;
  let remain = 3.0;
  App.modal = { type: 'ad', data: { slot, title, desc: desc || '免费自愿观看，完整观看后发放奖励；中途取消或加载失败不发放，不影响正常游玩。' } };
  renderModal();
  clearInterval(App._adTimer);
  App._adTimer = setInterval(() => {
    remain -= 0.1;
    const el = $('#ad-count'), fill = $('#ad-bar-fill');
    if (el) el.textContent = Math.max(0, Math.ceil(remain)).toString();
    if (fill) fill.style.width = Math.round(clamp(1 - remain / 3, 0, 1) * 100) + '%';
    if (remain <= 0) {
      clearInterval(App._adTimer); App._adTimer = null;
      App.modal = { type: 'ad', data: { slot, title, desc: '发放奖励中…' }, done: true };
      bumpAd(state(), slot);
      closeModal();
      onDone && onDone();
    }
  }, 100);
}

function modalConfirm(d) {
  return modalShell(d.title || '确认', `
    <div class="confirm-body">${d.body || ''}</div>
    <div class="confirm-btns">
      <button class="btn" data-action="confirm-no">取消</button>
      <button class="btn ${d.danger ? 'red' : 'primary'}" data-action="confirm-yes">${esc(d.yes || '确认')}</button>
    </div>
  `);
}

// ---------- 游戏主循环 & 战斗 ----------
function buildBattleMeta(s) {
  const b = computeBuffs(s);
  const hs = {};
  ALL_HERO_IDS.forEach(id => { hs[id] = { owned: s.heroes[id].owned, level: s.heroes[id].level, stars: s.heroes[id].stars }; });
  return {
    buffs: b, tech: s.tech, talents: s.talents, relics: s.relics, formation: s.formation.slice(), heroState: hs,
    factionUnlocked: { yuan: true, chagatai: factionUnlocked(s, 'chagatai'), ilkhan: factionUnlocked(s, 'ilkhan'), goldenhorde: factionUnlocked(s, 'goldenhorde'), special: true },
    chagataiUnlocked: factionUnlocked(s, 'chagatai'), ilkhanUnlocked: factionUnlocked(s, 'ilkhan'), goldenhordeUnlocked: factionUnlocked(s, 'goldenhorde'),
    rumUnlocked: rumUnlocked(s), prestigeCount: s.prestige.count,
  };
}

function startBattle(nodeId, opts = {}) {
  const s = state();
  syncUnlocks(s);
  // 清理上一场
  if (App.renderer) { try { App.renderer.dispose(); } catch (e) {} App.renderer = null; }
  App.engine = null; App.selectedTowerUid = null; App.buildMode = null; App.moveMode = false; App.heroSelect = null; App.result = null; App._endHandled = false; App._lastCheckpointWave = -1; App._lastBossPhase = {};
  const meta = buildBattleMeta(s);
  const mode = opts.mode || 'main';
  const speed = opts.speed || s.settings.speed || 2;
  const engine = new BattleEngine({
    nodeId, mode, meta, speed,
    autoUlt: s.settings.autoUlt,
    autoNext: s.settings.autoNext && meta.buffs.hasAutoNext,
    seed: opts.seed || ((Date.now() ^ (nodeId * 7919)) & 0x7fffffff),
    wave: opts.wave, gold: opts.gold,
    towers: opts.checkpoint && opts.checkpoint.towers ? opts.checkpoint.towers : undefined,
  });
  if (opts.checkpoint) restoreCheckpoint(engine, opts.checkpoint);
  App.engine = engine;
  _coachKey = '';
  App.battleOpts = { nodeId, mode };
  showScreen('battle');
  buildBattleDom();
  if (!App.glb) App.glb = new GlbManager();
  App.renderer = new BattleRenderer(engine, $('#gl-canvas'), $('#fx-canvas'), { lowFx: s.settings.lowFx, glb: App.glb });
  setupBattleResize();
  renderHeroBar();
  renderBottomPanel();
  updateSynergyChips();
  updateLiveHud();
  // URL/测试参数
  if (opts.gold != null) engine.gold = opts.gold;
  if (opts.wave && opts.autoStart) engine.startWave(false);
  App._testAutoStart = !!opts.autoStart;
}

function startBattleWithCheckpoint(nodeId, mode, checkpoint) {
  if (checkpoint) startBattle(nodeId, { mode, checkpoint });
  else startBattle(nodeId, { mode });
}
function restoreCheckpoint(engine, cp) {
  engine.wave = Math.max(0, (cp.nextWave || 1) - 1);
  engine.gold = cp.gold != null ? cp.gold : engine.gold;
  engine.tentHp = cp.tentHp != null ? cp.tentHp : engine.tentHp;
  engine.leaked = cp.leaked || 0;
  engine.time = cp.time || 0;
  engine.wavesCleared = cp.nextWave ? cp.nextWave - 1 : 0;
  engine.stats = Object.assign(engine.stats, cp.stats || {});
  engine.phase = 'prep';
  engine.prepRemain = 8;
  // towers are rebuilt by constructor via opts.towers for exact layout
  if (cp.towers) {
    // constructor already built opts.towers; reconcile targetSelector/hero/target
    cp.towers.forEach(td => {
      const t = engine.towers.find(x => x.x === td.x && x.y === td.y && !x.dead);
      if (!t) return;
      t.invested = td.invested != null ? td.invested : t.invested;
      t.targetSelector = td.targetSelector || t.targetSelector;
      t.relinkHero = td.heroId;
    });
    // restore hero station mapping
    const heroes = engine.heroes;
    const assign = cp.towers.filter(td => td.heroId);
    for (const h of heroes) { h.towerUid = null; }
    for (const t of engine.towers) { t.heroId = null; }
    for (const td of assign) {
      const t = engine.towers.find(x => x.x === td.x && x.y === td.y && !x.dead);
      const h = heroes.find(x => x.heroId === td.heroId);
      if (t && h) { h.towerUid = t.uid; t.heroId = h.heroId; }
    }
    engine.commandUsed = engine.towers.filter(t => !t.dead && t.baseId !== 'beacon_tower').length;
    engine.computeSynergies();
  }
}

function makeCheckpoint(engine) {
  return {
    nextWave: engine.wave + 1, gold: Math.floor(engine.gold), tentHp: engine.tentHp, leaked: engine.leaked,
    time: engine.time, stats: Object.assign({}, engine.stats),
    towers: engine.towers.filter(t => !t.dead).map(t => ({
      defId: t.baseId, x: t.x, y: t.y, level: t.level, branch: t.branch, invested: t.invested,
      targetSelector: t.targetSelector, heroId: t.heroId,
    })),
  };
}
function saveCheckpoint() {
  const e = App.engine;
  if (!e || e.finished || e.phase !== 'prep' || e.wave < 1) return;
  if (App._lastCheckpointWave === e.wave) return;
  App._lastCheckpointWave = e.wave;
  const s = state();
  s.pendingBattle = { mode: e.mode, nodeId: e.nodeId, mapId: e.mapId, snapshot: makeCheckpoint(e), savedAt: Date.now() };
  saveState();
}

function buildBattleDom() {
  const e = App.engine;
  const mapDef = MAPS[e.mapId];
  const env = ENV_INFO[mapDef.env] || ENV_INFO.clear;
  const root = $('#screen-battle');
  root.innerHTML = `
    <div class="b-top safe-top">
      <button class="icon-btn" data-action="battle-pause" aria-label="暂停">⏸</button>
      <div class="b-stat hp"><span>帐</span><b id="hud-hp">20</b></div>
      <div class="b-stat gold"><span>金</span><b id="hud-gold">${Math.floor(e.gold)}</b></div>
      <div class="b-wave"><b id="hud-wave">0/${e.waveNode.totalWaves}</b><small id="hud-cmd">军令 ${e.commandUsed}/${e.commandCap}</small></div>
      <div class="b-env" id="hud-env" title="${esc(env.desc)}">${env.icon}</div>
      <button class="b-speed" data-action="b-speed" id="hud-speed">${e.speed}×</button>
    </div>
    <div id="boss-strip" class="boss-strip hidden">
      <div class="bs-name" id="boss-name">首领</div>
      <div class="bs-bar"><i id="boss-hp-fill" class="hp"></i><i id="boss-sh-fill" class="sh"></i><span id="boss-hp-text"></span></div>
    </div>
    <div id="battle-stage">
      <canvas id="gl-canvas"></canvas>
      <canvas id="fx-canvas"></canvas>
      <div class="stage-corner left">
        <button class="stage-chip" data-action="b-auto-ult" id="btn-auto-ult">自动大招: 开</button>
        <button class="stage-chip" data-action="b-auto-next" id="btn-auto-next">自动开波: 关</button>
      </div>
      <div class="stage-corner right" id="synergy-corner"></div>
      <div id="prep-cta"><button class="wave-btn" data-action="b-start-wave" id="btn-start-wave">开战</button></div>
      <div id="stage-toast"></div>
      <div id="coach-bar" class="hidden"></div>
    </div>
    <div class="b-herobar" id="hero-bar"></div>
    <div class="b-panel" id="bottom-panel"></div>
  `;
}

function setupBattleResize() {
  if (App._ro) { try { App._ro.disconnect(); } catch (e) {} }
  if (App._battleResize) { window.removeEventListener('resize', App._battleResize); App._battleResize = null; }
  const stage = $('#battle-stage');
  const resize = () => {
    if (!App.renderer || !stage) return;
    const w = stage.clientWidth, h = stage.clientHeight;
    if (w > 0 && h > 0) App.renderer.resize(w, h);
  };
  if (typeof ResizeObserver !== 'undefined') {
    App._ro = new ResizeObserver(resize); App._ro.observe(stage);
  }
  window.addEventListener('resize', resize);
  App._battleResize = resize;
  requestAnimationFrame(resize);
}

function renderHeroBar() {
  const e = App.engine; if (!e) return;
  const bar = $('#hero-bar'); if (!bar) return;
  const slots = [];
  const maxSlots = e.heroes.length;
  for (let i = 0; i < Math.max(2, maxSlots); i++) {
    const h = e.heroes[i];
    if (!h) { slots.push(`<div class="hero-slot empty"><span>空位</span></div>`); continue; }
    const rarity = heroById[h.heroId].rarity;
    const selCls = App.heroSelect === h.heroId ? ' selecting' : '';
    const dep = h.towerUid ? 'deployed' : '';
    slots.push(`<button class="hero-slot ${rarity} ${dep} ${selCls}" data-action="hero-card" data-hero="${h.heroId}">
      <span class="hs-portrait"><img src="${heroIconUrl(h.heroId)}" alt="${esc(heroName(h.heroId))}" loading="lazy"/></span>
      <span class="hs-cd" id="hero-cd-${h.heroId}"></span>
      <span class="hs-name">${esc(shortHeroName(h.heroId))}</span>
      <span class="hs-ready" id="hero-ready-${h.heroId}"></span>
    </button>`);
  }
  bar.innerHTML = slots.join('');
}
function shortHeroName(id) {
  const n = DisplayName(id, id);
  if (n.includes('·')) return n.split('·').pop();
  return n.slice(0, 4);
}

function towerArtForUi(t) { return towerArtUrl(t.baseId, t.level, t.branch); }

function renderBottomPanel() {
  const e = App.engine; if (!e) return;
  const panel = $('#bottom-panel'); if (!panel) return;
  if (App.selectedTowerUid) {
    const t = e.towerMap[App.selectedTowerUid];
    if (t && !t.dead) { panel.innerHTML = towerPanelHtml(t); return; }
    App.selectedTowerUid = null;
  }
  // build panel
  const s = state();
  const defs = e.unlockedBaseTowers().filter(id => id !== 'rum_vassal_camp');
  if (e.meta.rumUnlocked && e.slots.some(sl => sl.type === 'B' || sl.type === 'T')) defs.push('rum_vassal_camp');
  const hasB = e.slots.some(sl => sl.type === 'B');
  let cards = '';
  // 若当前有 B 基座或选中空军？烽火台始终显示（没有B位则禁用）
  defs.forEach(id => {
    const cost = e.buildCost(id);
    const name = DisplayName(id, id);
    const base = towerById[id];
    const role = base ? base.attackType : 'special';
    const tags = base ? base.tags : ['special'];
    const art = towerArtUrl(id, 1, null);
    const sel = App.buildMode === id ? ' on' : '';
    cards += `<button class="build-card${sel}" data-action="select-build" data-def="${id}">
      <img src="${art}" alt="${esc(name)}" loading="lazy"/>
      <span class="bc-name">${esc(name)}</span>
      <span class="bc-cost">${cost} 金</span>
      <span class="bc-role">${roleLabel(id, role)}</span>
    </button>`;
  });
  if (hasB) {
    const sel = App.buildMode === 'beacon_tower' ? ' on' : '';
    cards += `<button class="build-card${sel} beacon" data-action="select-build" data-def="beacon_tower">
      <img src="${towerArtUrl('beacon_tower', 1, null)}" alt="烽火台" loading="lazy"/>
      <span class="bc-name">${DisplayName('beacon_tower', '烽火台')}</span>
      <span class="bc-cost">${e.buildCost('beacon_tower')} 金</span>
      <span class="bc-role">反沙暴·显形</span>
    </button>`;
  }
  const bpHint = (() => {
    if (App.buildMode) {
      const bm = App.buildMode;
      const cost = e.buildCost(bm);
      const rg = bm === 'beacon_tower' ? 3.2 : (bm === 'rum_vassal_camp' ? 3.4 : (towerById[bm] ? towerById[bm].baseLevels[0].range : 3.5));
      return `${DisplayName(bm, bm)} · 费${cost}金 · 射程${rg.toFixed(1)} · 点发光基座（再点卡片取消）`;
    }
    if (App.moveMode) return '迁徙：点选发光的 T/M 空位（长按塔可拖动）';
    return e.phase === 'prep' ? '选择兵种卡片，再点地图基座建造' : '点击塔查看升级/转职/迁徙';
  })();
  panel.innerHTML = `
    <div class="bp-head">
      <div class="bp-tabs"><span class="bp-tab on">布防建塔</span><span class="bp-hint" id="bp-hint">${bpHint}</span></div>
      <span class="bp-gold">金 ${Math.floor(e.gold)}</span>
    </div>
    <div class="build-strip">${cards}</div>
    <div class="synergy-strip" id="synergy-strip"></div>
  `;
  updateSynergyChips();
}
function roleLabel(id, atk) {
  if (id === 'beacon_tower') return '反沙暴·显形';
  if (id === 'rum_vassal_camp') return '同盟召唤';
  if (atk === 'aura_econ') return '光环经济';
  if (atk === 'summon_block') return '召唤阻挡';
  if (atk === 'ground_dot') return '地面持续';
  if (atk === 'chain_arc') return '连锁雷光';
  if (atk === 'parabolic_aoe') return '抛射范围';
  if (atk === 'percent_execute') return '百分比斩杀';
  if (atk === 'pierce_line') return '直线贯穿';
  if (atk === 'displacement_shot') return '击退游射';
  if (atk === 'direct_single') return towerById[id].tags.includes('mobile') ? '机动游射' : '单体直射';
  return atk || '';
}

function towerPanelHtml(t) {
  const e = App.engine;
  const stats = e.getTowerStats(t, true);
  const spec = e.getTowerSpec(t);
  const maxLv = t.baseId === 'beacon_tower' ? 2 : (t.baseId === 'rum_vassal_camp' ? 3 : 6);
  const name = t.level >= 4 && t.branch ? towerName(t.baseId, t.level, t.branch) : DisplayName(t.baseId, t.baseId);
  const baseName = DisplayName(t.baseId, t.baseId);
  const nextCost = t.level < maxLv && !(t.level === 3 && baseName !== DisplayName('beacon_tower') && t.baseId !== 'beacon_tower' && t.baseId !== 'rum_vassal_camp') ? e.upgradeCost(t, t.level + 1) : null;
  const isBaseSix = t.baseId !== 'beacon_tower' && t.baseId !== 'rum_vassal_camp';
  const sels = [['First', '最前'], ['Last', '最后'], ['Strongest', '最强'], ['Fastest', '最快'], ['Shielded', '护盾'], ['Cluster', '密集']];
  const selLabel = (sels.find(x => x[0] === t.targetSelector) || ['First', '最前'])[1];
  const heroOn = e.heroOnTower(t);
  const dps = stats.interval ? (stats.dmg / stats.interval) : 0;
  let actionHtml = '';
  const commonActions = `
      ${stats.mobile ? `<button class="btn sm teal ${t.relocateCd <= 0 ? '' : 'disabled'}" data-action="b-move" data-uid="${t.uid}" id="tp-move">${t.relocateCd > 0 ? `迁徙 ${Math.ceil(t.relocateCd)}s` : '迁徙'}</button>` : ''}
      <button class="btn sm" data-action="b-target" data-uid="${t.uid}" id="tp-target">目标：${selLabel}</button>
      <button class="btn sm red" data-action="b-sell" data-uid="${t.uid}" id="tp-sell">撤除 +${e.sellValue(t)} 金</button>`;
  if (t.level >= 3 && t.level < 4 && isBaseSix) {
    const cfg = towerById[t.baseId];
    const costA = e.upgradeCost(t, 4);
    const brA = cfg.branches.A, brB = cfg.branches.B;
    actionHtml = `<div class="branch-choice">
      <button class="branch-card" data-action="b-branch" data-uid="${t.uid}" data-branch="A">
        <img src="${towerArtUrl(t.baseId, 4, 'A')}" alt=""/>
        <div><b>${esc(DisplayName(brA.id, brA.name))}</b><small>${esc(branchDescA(brA.id))}</small></div>
        <span class="bcost">${costA} 金</span>
      </button>
      <button class="branch-card" data-action="b-branch" data-uid="${t.uid}" data-branch="B">
        <img src="${towerArtUrl(t.baseId, 4, 'B')}" alt=""/>
        <div><b>${esc(DisplayName(brB.id, brB.name))}</b><small>${esc(branchDescB(brB.id))}</small></div>
        <span class="bcost">${costA} 金</span>
      </button>
    </div>
    <div class="tp-actions">${commonActions}</div>`;
  } else {
    actionHtml = `<div class="tp-actions">
      ${t.level < maxLv ? `<button class="btn sm primary ${e.gold >= (nextCost || 0) ? '' : 'disabled'}" data-action="b-upgrade" data-uid="${t.uid}" id="tp-upgrade">${t.level === 3 && isBaseSix ? '转职' : '升级 Lv' + (t.level + 1)} · ${nextCost} 金</button>` : `<span class="chip">已满阶</span>`}
      ${t.level >= 4 && isBaseSix ? `<button class="btn sm" data-action="b-respec" data-uid="${t.uid}">重修 Lv3 (返80%)</button>` : ''}
      ${commonActions}
    </div>`;
  }
  return `<div class="tower-panel">
    <div class="tp-head">
      <div class="tp-art"><img src="${towerArtForUi(t)}" alt=""/></div>
      <div class="tp-title">
        <b>${esc(name)} <span class="tp-lv">Lv.${t.level}${t.branch ? '·' + t.branch : ''}</span></b>
        <small>${esc(ATTACK_LABEL[spec.attackType] || spec.attackType || '')}${spec.damageType && spec.damageType !== 'none' ? ' · ' + esc(DAMAGE_LABEL[spec.damageType] || spec.damageType) : ''}</small>
        <div class="tp-stats">
          <span>伤害 ${Math.round(stats.dmg * stats.dmgMult)}</span><span>射速 ${stats.interval ? (1 / stats.interval).toFixed(2) : '-'}/s</span><span>射程 ${stats.range.toFixed(1)}</span><span>DPS ${Math.round(dps * stats.dmgMult)}</span>${spec.mobile ? '<span class="tag teal">可移动</span>' : ''}
        </div>
        ${spec.attackType === 'aura_econ' ? `<div class="tp-aura">光环：${stats.atkSpeed > 1 ? '攻速 +' + Math.round((stats.atkSpeed - 1) * 100) + '% ' : ''}${spec.rangeAura ? '射程 +' + Math.round(spec.rangeAura * 100) + '% ' : ''}${spec.goldPer12s ? '每12秒产金 ' + spec.goldPer12s : (spec.goldPer15s ? '每15秒产金 ' + spec.goldPer15s : '')}</div>` : ''}
        <div class="tp-hero">${heroOn ? `驻守：<b>${esc(heroName(heroOn.heroId))}</b>` : '<span class="muted">无人驻守（空余名将自动驻守新塔）</span>'}</div>
      </div>
      <button class="tp-close" data-action="b-close-panel">✕</button>
    </div>
    ${actionHtml}
  </div>`;
}
function branchDescA(id) {
  return {
    kesig_sharpshooter: '直线贯穿3人 · 对空+35%', kesig_mangudai: '击退连射 · 可移动转场',
    trebuchet_counterweight: '超远抛射 · 破甲+碎盾2.4×', trebuchet_thunderbomb: '延迟爆雷 · 眩晕+灼烧',
    ordu_yam_station: '攻速+26% · 射程+12% · 大招CD-12%', ordu_pasture: '每12秒产金 · 击杀金币+/白银掉落',
    chagatai_composite_cav: '高暴击 · 追猎高速目标', chagatai_javelin: '减速·流血·破甲',
    chagatai_fireox: '百分比真伤 · 克制巨型', chagatai_mahout: '召唤战象拦截 · 混乱咆哮',
    ilkhan_naphtha: '100%真实伤害火海', ilkhan_poison_mist: '毒雾减速·致盲·炼金易伤',
    ilkhan_observatory: '雷链弹跳 · 星图暴击共鸣', ilkhan_battering_ram: '召唤攻城槌 · 专业碎盾',
    gh_heavy_lancer: '具装反伤 · 召唤重骑', gh_rus_infantry: '人海盾墙 · 快速复活',
    gh_darughachi: '击杀金币+28% · 督税产金', gh_shaman_altar: '恐惧雷链 · 压制非Boss',
  }[id] || '';
}
function branchDescB(id) {
  return branchDescA(id);
}

function updateSynergyChips() {
  const e = App.engine; if (!e) return;
  const html = SYNERGY_LIST.map(sy => {
    const on = e.hasSynergy(sy.id);
    return `<span class="syn-chip ${on ? 'on' : ''}" title="${esc(sy.desc)}">${esc(sy.name)}</span>`;
  }).join('');
  const sc = $('#synergy-corner'); if (sc) sc.innerHTML = html;
  const strip = $('#synergy-strip');
  if (strip) strip.innerHTML = SYNERGY_LIST.filter(sy => e.hasSynergy(sy.id)).map(sy => `<span class="syn-chip on">${esc(sy.name)}</span>`).join('') || '<span class="syn-chip dim">未激活羁绊 · 凑齐骑射3 / 投石2+炼金1 等组合</span>';
  const au = $('#btn-auto-ult'); if (au) { au.textContent = '自动大招: ' + (e.autoUlt ? '开' : '关'); au.classList.toggle('on', e.autoUlt); }
  const an = $('#btn-auto-next'); if (an) { an.textContent = '自动开波: ' + (e.autoNext ? '开' : '关'); an.classList.toggle('on', e.autoNext); }
}

let _lastHud = {};
function updateLiveHud() {
  const e = App.engine; if (!e) return;
  const hpEl = $('#hud-hp'); if (hpEl) { hpEl.textContent = e.tentHp; hpEl.classList.toggle('low', e.tentHp <= 5); }
  const gEl = $('#hud-gold'); if (gEl) gEl.textContent = Math.floor(e.gold);
  const wEl = $('#hud-wave'); if (wEl) wEl.textContent = e.isEndless ? `第 ${e.wave || 1} 波` : `${Math.max(1, e.wave)}/${e.waveNode.totalWaves}`;
  const cmd = $('#hud-cmd'); if (cmd) cmd.textContent = `军令 ${e.commandUsed}/${e.commandCap}`;
  const sp = $('#hud-speed'); if (sp) sp.textContent = e.speed + '×';
  // boss strip
  const bosses = e.enemies.filter(en => en.alive && en.isBoss);
  const strip = $('#boss-strip');
  if (strip) {
    if (bosses.length) {
      strip.classList.remove('hidden');
      const b = bosses[0];
      const nm = $('#boss-name'); if (nm) nm.textContent = DisplayName(b.nameId || b.defId) + (b.phase > 1 ? ' · 阶段' + b.phase : '') + (bosses.length > 1 ? ` (+${bosses.length - 1})` : '');
      const total = b.maxHp + b.maxShield;
      const fill = $('#boss-hp-fill'), shf = $('#boss-sh-fill');
      if (fill) fill.style.width = clamp(b.hp / b.maxHp, 0, 1) * 100 + '%';
      if (shf) shf.style.width = (b.maxShield > 0 ? clamp(b.shield / b.maxShield, 0, 1) * 100 : 0) + '%';
      const txt = $('#boss-hp-text'); if (txt) txt.textContent = `${fmt(Math.max(0, b.hp))} / ${fmt(b.maxHp)}${b.shield > 0 ? ' · 盾 ' + fmt(b.shield) : ''}`;
    } else strip.classList.add('hidden');
  }
  // prep CTA
  const cta = $('#prep-cta'), btn = $('#btn-start-wave');
  if (cta && btn) {
    if (e.phase === 'prep') {
      cta.classList.add('show');
      const bonus = Math.floor(Math.max(0, e.prepRemain) * BASE.earlyWaveBonusPerSec);
      const nextW = e.wave + 1;
      btn.innerHTML = `<b>${e.wave === 0 ? '开战' : '下一波 ' + nextW}</b>${e.prepRemain > 0 && e.prepRemain < 500 ? `<small>提前开波 +${bonus} 金 · ${Math.ceil(e.prepRemain)}s</small>` : '<small>点击开始下一波</small>'}`;
      cta.classList.add('show');
    } else cta.classList.remove('show');
  }
  // hero cooldowns
  for (const h of e.heroes) {
    const cdEl = $('#hero-cd-' + h.heroId);
    const btn = document.querySelector(`.hero-slot[data-hero="${h.heroId}"]`);
    if (cdEl) {
      if (h.cd > 0.05) {
        cdEl.style.display = 'flex';
        cdEl.textContent = Math.ceil(h.cd) + 's';
        const frac = h.cd / h.cdMax;
        cdEl.style.background = `conic-gradient(rgba(20,15,10,0.78) ${frac * 360}deg, rgba(20,15,10,0.18) 0deg)`;
      } else { cdEl.style.display = 'none'; }
    }
    if (btn) {
      btn.classList.toggle('ready', h.cd <= 0 && !!h.towerUid);
      btn.classList.toggle('deployed', !!h.towerUid);
    }
  }
  // selected tower panel live labels
  if (App.selectedTowerUid) {
    const t = e.towerMap[App.selectedTowerUid];
    if (t) {
      const up = $('#tp-upgrade');
      if (up) {
        const cost = e.upgradeCost(t, t.level + 1);
        up.classList.toggle('disabled', e.gold < cost);
      }
      const mv = $('#tp-move');
      if (mv && t.relocateCd > 0) { mv.textContent = `迁徙 ${Math.ceil(t.relocateCd)}s`; mv.classList.add('disabled'); }
      else if (mv) { mv.textContent = '迁徙'; mv.classList.remove('disabled'); }
    }
  }
  // coach hints
  updateCoach();
  // stage toast (errors)
}

let _coachKey = '';
function updateCoach() {
  const e = App.engine; const bar = $('#coach-bar'); if (!bar) return;
  const s = state();
  if (!s.settings.tutorialOn) { bar.classList.add('hidden'); return; }
  if (Date.now() < (App._coachMuteUntil || 0)) { bar.classList.add('hidden'); return; }
  const seen = s.tutorial.seen || (s.tutorial.seen = {});
  const wave = e.wave;
  const bossOn = e.enemies.some(en => en.alive && en.isBoss);
  const towerCount = e.towers.filter(t => !t.dead).length;
  const cands = [];
  if (wave === 0 && e.phase === 'prep' && towerCount === 0) cands.push(['build1', '点选下方兵种卡片，再点地图上发光的基座建塔；弓营守在弯道边覆盖最长路段。']);
  if (e.map.starts.length > 1 && towerCount > 0 && wave === 0) cands.push(['double1', '本图有双出怪口：两路敌军同时涌来，注意在两路交汇前分别布防，别只守单侧。']);
  if (towerCount > 0 && wave === 0) cands.push(['slots1', '基座语义：H 高地射程+0.5；M 营地让可移动塔攻速+12%且迁徙更快；B 仅可建烽火台（不占军令、反沙暴显形）。']);
  if (e.heroes.some(h => h.towerUid) && towerCount > 0) cands.push(['hero1', '名将已自动驻守：驻守光环自 Lv1 生效，点英雄头像释放大招；大招亮了再放收益更高。']);
  if (e.phase === 'prep' && towerCount > 0 && e.towers.every(t => t.level < 2) && e.gold >= 85) cands.push(['upgrade1', '金币够了：点击塔，再点「升级」可让射程与伤害显著提升。']);
  if (e.nodeId === 2 && towerCount >= 3) cands.push(['syn1', '羁绊：3 座骑射触发草原风暴（概率双箭）；投石 2＋炼金 1 触发帝国炮火（范围与灼烧强化）。']);
  if (e.towers.some(t => t.level === 3) && e.gold >= 220) cands.push(['branch1', 'Lv3 满级塔可二选一转职：点击塔查看两条分支，转职是策略分水岭。']);
  if (e.phase === 'combat' && wave === 1 && towerCount > 0) cands.push(['pause1', '顶栏可切换 1×/2×/3× 倍速或暂停；Boss 战进行中不可撤除塔，暂停菜单可重新开始/撤军。']);
  if (e.towers.some(t => t.level >= 4)) cands.push(['respec1', '出售返还 70–75%；备战或暂停时点「重修」回 Lv3 返还转职差价 80%，可改走另一分支。']);
  if (e.towers.some(t => t.level >= 4) && e.towers.some(t => e.getTowerSpec(t).mobile)) cands.push(['move1', '可移动塔支持「迁徙」按钮后点空位，或直接长按拖动到发光基座；搬迁会短暂停射。']);
  if (e.phase === 'combat' && e.map.env === 'sandstorm' && e.time > 17 && e.time < 21) cands.push(['sand1', '沙暴将至：在 B 基座建烽火台照明，否则无庇护塔射程-30%、命中-15%。']);
  // 保留当前已显示提示；其余挑选优先级最高且未见过的未提示项（Boss 战不新弹）
  let pick = cands.find(c => c[0] === _coachKey && !seen[c[0]]) || null;
  if (!pick && !bossOn) pick = cands.find(c => !seen[c[0]]);
  if (!pick) { if (_coachKey && seen[_coachKey]) _coachKey = ''; bar.classList.add('hidden'); return; }
  const [key, text] = pick;
  if (_coachKey !== key) {
    _coachKey = key;
    bar.classList.remove('hidden');
    bar.innerHTML = `<span>${esc(text)}</span><button data-action="coach-ok" data-key="${key}">知道了</button>`;
  }
}

// ---------- 战斗操作 ----------
function tileAtClient(clientX, clientY) {
  const c = $('#fx-canvas');
  if (!c || !App.renderer) return null;
  const r = c.getBoundingClientRect();
  return App.renderer.screenToTile(clientX - r.left, clientY - r.top);
}
function battleToast(msg) {
  const el = $('#stage-toast');
  if (!el) { toast(msg); return; }
  el.textContent = msg; el.classList.add('show');
  clearTimeout(App._btTimer);
  App._btTimer = setTimeout(() => el.classList.remove('show'), 1500);
}

function onBattlePointerDown(ev) {
  const e = App.engine; if (!e) return;
  if (App.drag) return;
  const tile = tileAtClient(ev.clientX, ev.clientY);
  if (!tile) return;
  if (App.renderer && (App.buildMode || App.moveMode)) App.renderer.previewTile = tile;
  App.drag = { tile, startX: ev.clientX, startY: ev.clientY, moved: false, towerUid: null };
  const t = e.towers.find(o => !o.dead && o.x === tile.x && o.y === tile.y);
  if (t && !App.buildMode && !App.moveMode) {
    const spec = e.getTowerSpec(t);
    if (spec.mobile && t.relocateCd <= 0 && !App.selectedTowerUid) App.drag.towerUid = t.uid;
    if (spec.mobile && t.relocateCd <= 0) App.drag.towerUid = t.uid;
  }
  try { ev.target.setPointerCapture && ev.target.setPointerCapture(ev.pointerId); } catch (e2) {}
}
function onBattlePointerMove(ev) {
  const d = App.drag; const e = App.engine; if (!e) return;
  if (App.renderer && (App.buildMode || App.moveMode)) App.renderer.previewTile = tileAtClient(ev.clientX, ev.clientY);
  if (!d) return;
  const dx = ev.clientX - d.startX, dy = ev.clientY - d.startY;
  if (!d.moved && Math.hypot(dx, dy) > 12 && d.towerUid) {
    d.moved = true;
    App.buildMode = null;
    App.selectedTowerUid = d.towerUid;
    App.moveMode = true;
    if (App.renderer) App.renderer.moveMode = true;
    renderBottomPanel();
  }
}
function onBattlePointerUp(ev) {
  const d = App.drag; const e = App.engine; if (!d) return;
  App.drag = null;
  if (!e || App.engine !== e) return;
  const upTile = tileAtClient(ev.clientX, ev.clientY) || d.tile;
  if (d.moved && d.towerUid) {
    App.moveMode = false;
    if (App.renderer) App.renderer.moveMode = false;
    if (upTile && (upTile.x !== d.tile.x || upTile.y !== d.tile.y)) {
      const r = e.moveTower(d.towerUid, upTile.x, upTile.y);
      if (r.ok) { sfx('build'); battleToast('撤帐迁徙完成 · 短暂停射'); }
      else battleToast(moveErrMsg(r.error));
    }
    App.selectedTowerUid = d.towerUid;
    renderBottomPanel();
    return;
  }
  handleTileTap(upTile);
  if (App.renderer && !App.buildMode && !App.moveMode) App.renderer.previewTile = null;
  if (App.dragBuild) { /* handled by document pointerup */ }
}
function moveErrMsg(err) {
  return { cd: '迁徙冷却中', slot: '只能迁往空置的常规T位或骑射营地M位', immobile: '该塔不可移动', occupied: '目标基座已被占用', same: '已在该位置', blocked: '塔位被暗桩封锁' }[err] || '无法迁徙';
}
function handleTileTap(tile) {
  const e = App.engine; if (!e || !tile) return;
  if (App.renderer) App.renderer.previewTile = tile;
  const t = e.towers.find(o => !o.dead && o.x === tile.x && o.y === tile.y);
  if (App.heroSelect) {
    if (t) {
      const h = e.heroByIdInBattle(App.heroSelect);
      if (h) {
        const prev = e.towers.find(o => o.uid === h.towerUid);
        if (prev) prev.heroId = null;
        h.towerUid = t.uid; t.heroId = h.heroId;
        battleToast('已驻守：' + heroName(h.heroId));
        App.heroSelect = null;
        renderHeroBar(); renderBottomPanel(); updateSynergyChips();
      }
    } else battleToast('请点击一座已建防御塔来驻守');
    return;
  }
  if (App.buildMode) {
    if (t) {
      // 点击已有塔：切换为选中塔，而不是尝试建造
      App.buildMode = null; if (App.renderer) App.renderer.buildMode = null;
      App.selectedTowerUid = t.uid;
      if (App.renderer) App.renderer.selectedUid = t.uid;
      renderBottomPanel();
      return;
    }
    const slot = e.slotMap[tile.x + ',' + tile.y];
    const r = e.buildTower(App.buildMode, tile.x, tile.y);
    if (r.tower) {
      sfx('build');
      addDaily(state(), 'build_towers', 1);
      App.buildMode = null;
      if (App.renderer) { App.renderer.buildMode = null; App.renderer.selectedUid = null; }
      App.selectedTowerUid = null;
      renderBottomPanel();
    } else {
      let msg = '该位置已被占用';
      if (r.error === 'cap') msg = '军令上限已满（升级或撤除旧塔可腾出军令）';
      else if (r.error === 'gold') msg = '金币不足（还差 ' + Math.max(0, e.buildCost(App.buildMode) - Math.floor(e.gold)) + ' 金，可提前开波/击杀获金）';
      else if (r.error === 'slot') {
        if (!slot) msg = '此处不是可建塔位';
        else if (slot.type === 'B' && App.buildMode !== 'beacon_tower') msg = 'B 基座仅可建造烽火台';
        else if (slot.type !== 'B' && App.buildMode === 'beacon_tower') msg = '烽火台只能建在 B 基座';
        else if (slot.type === 'M' && App.buildMode && !(towerById[App.buildMode] && towerById[App.buildMode].mobile)) msg = 'M 营地建议驻扎可移动塔（也可建普通塔但无加成）';
        else msg = '此基座不可建造该塔';
      }
      battleToast(msg);
    }
    return;
  }
  if (App.moveMode && App.selectedTowerUid) {
    const r = e.moveTower(App.selectedTowerUid, tile.x, tile.y);
    if (r.ok) { sfx('build'); battleToast('迁徙完成'); } else battleToast(moveErrMsg(r.error));
    App.moveMode = false; if (App.renderer) App.renderer.moveMode = false;
    renderBottomPanel();
    return;
  }
  if (t) {
    App.selectedTowerUid = t.uid; App.buildMode = null;
    if (App.renderer) { App.renderer.selectedUid = t.uid; App.renderer.buildMode = null; }
    renderBottomPanel();
  } else {
    const slot = e.slotMap[tile.x + ',' + tile.y];
    if (slot) battleToast(slot.type === 'B' ? 'B 基座：选择烽火台卡片后点击建造' : '先点选下方兵种卡片，再点基座建造');
  }
}

function selectBuild(defId) {
  const e = App.engine; if (!e) return;
  App.buildMode = App.buildMode === defId ? null : defId;
  App.selectedTowerUid = null; App.moveMode = false; App.heroSelect = null;
  if (App.renderer) { App.renderer.selectedUid = null; App.renderer.buildMode = App.buildMode; App.renderer.moveMode = false; App.renderer.previewTile = null; }
  renderBottomPanel();
  if (App.buildMode) renderHeroBar();
}

function refreshTowerPanel() {
  if (App.selectedTowerUid) { if (App.renderer) App.renderer.selectedUid = App.selectedTowerUid; }
  renderBottomPanel();
  updateLiveHud();
}

// ---------- 战斗结束 / 结算 ----------
function onBattleFinished(result) {
  if (App._endHandled) return;
  App._endHandled = true;
  const e = App.engine;
  const s = state();
  const nodeId = e.nodeId;
  const mode = e.mode;
  let reward = null, isFirst = false, newHeroes = [];
  const ownedBefore = ALL_HERO_IDS.filter(id => s.heroes[id].owned);
  if (mode === 'endless') {
    const rw = grantEndlessRewards(s, result.wavesCleared, result.bossKills);
    s.currencies.silver += result.bonusSilver || 0;
    recordBattleResult(s, nodeId, 0, null, false, result.duration, result.stats, { waves: result.wavesCleared });
    reward = { silver: rw.silver + (result.bonusSilver || 0), seals: rw.seals };
    s.pendingBattle = null;
  } else if (result.reason === 'victory' || result.stars > 0) {
    const prev = s.territory['N' + nodeId];
    isFirst = !prev || !prev.stars;
    reward = isFirst ? firstClearReward(nodeId, result.stars) : replayReward(nodeId);
    if (result.bonusSilver) reward.silver = (reward.silver || 0) + result.bonusSilver;
    recordBattleResult(s, nodeId, result.stars, reward, isFirst, result.duration, result.stats, null);
    s.pendingBattle = null;
  } else {
    if (result.bonusSilver) s.currencies.silver += result.bonusSilver;
    recordBattleResult(s, nodeId, 0, null, false, result.duration, result.stats, null);
    if (mode === 'main') s.pendingBattle = null;
  }
  syncUnlocks(s);
  saveState();
  newHeroes = ALL_HERO_IDS.filter(id => s.heroes[id].owned && !ownedBefore.includes(id));
  sfx(result.stars > 0 ? 'victory' : 'defeat');
  App.result = { result, reward, isFirst, newHeroes, nodeId, mode };
  App.modal = { type: 'result', data: App.result };
  renderModal();
  if (App.renderer) App.renderer.selectedUid = null;
}

function modalResult(data) {
  const { result, reward, isFirst, newHeroes, nodeId, mode } = data;
  const s = state();
  const isEndless = mode === 'endless';
  const win = isEndless ? (result.wavesCleared > 0 || result.reason === 'retreat') : result.stars > 0;
  const node = nodeById[nodeId];
  const stars = result.stars || 0;
  const title = isEndless ? '试炼结算' : (result.reason === 'retreat' ? '撤军' : (win ? (stars === 3 ? '三星大捷' : stars === 2 ? '二星完胜' : '一星险胜') : '败退'));
  const rwHtml = reward ? Object.keys(reward).filter(k => reward[k] > 0).map(k => {
    const label = { cattle: '牛羊', silk: '丝绸', silver: '白银', enhStone: '强化石', seals: '长生天之印', shards: '外观碎片' }[k] || k;
    return `<div class="rw-chip"><span>${label}</span><b>+${fmt(reward[k])}</b></div>`;
  }).join('') : '';
  const buff = NODE_BUFFS[nodeId];
  const cleared = s.territory['N' + nodeId];
  const nextNode = Math.min(20, nodeId + 1);
  return `<div class="modal-backdrop result-backdrop">
    <div class="modal-card result-card ${win ? 'win' : 'lose'}">
      <div class="res-banner">${win ? DisplayName('ui.result_victory', '大捷') : DisplayName('ui.result_defeat', '败退')}</div>
      <div class="res-sub">${isEndless ? '无尽试炼 · 第 ' + result.wavesCleared + ' 波' : '第 ' + nodeId + ' 关 · ' + esc(DisplayName('node_' + String(nodeId).padStart(2, '0')))}</div>
      <div class="res-stars">${isEndless ? '∞' : `<span class="${stars >= 1 ? 'lit' : ''}">★</span><span class="${stars >= 2 ? 'lit' : ''}">★</span><span class="${stars >= 3 ? 'lit' : ''}">★</span>`}</div>
      <div class="res-title">${esc(title)}</div>
      <div class="res-stats">
        <div><span>大帐生命</span><b>${result.tentHp}/20</b></div>
        <div><span>漏怪</span><b>${result.leaked}</b></div>
        <div><span>用时</span><b>${Math.floor(result.duration / 60)}:${String(Math.floor(result.duration % 60)).padStart(2, '0')}</b></div>
        <div><span>击杀</span><b>${result.kills}</b></div>
        <div><span>塔伤害</span><b>${fmt(result.stats.towerDamage)}</b></div>
        <div><span>名将伤害</span><b>${fmt(result.stats.heroDamage)}</b></div>
      </div>
      ${rwHtml ? `<div class="res-rewards">${rwHtml}</div>` : ''}
      ${isFirst && win && buff ? `<div class="res-unlock"><b>永久版图加成</b><span>${esc(buff.text)}${buff.unlock ? ' · ' + esc(buff.unlock) : ''}</span></div>` : ''}
      ${newHeroes.length ? `<div class="res-unlock"><b>新名将加入</b><span>${newHeroes.map(id => esc(DisplayName(id))).join('、')}</span></div>` : ''}
      ${isEndless ? `<div class="res-note">无尽奖励已按可达波数结算：每波 +15 白银，每 5 波 Boss +18 长生天之印。</div>` : (!win ? `<div class="res-note">提示：可在备战期升级/转职/迁徙机动塔，或先领取离线贡品提升养成后再来挑战。</div>` : '')}
      <div class="res-actions">
        ${win && !isEndless && nextNode <= 20 ? `<button class="btn primary" data-action="result-next" data-node="${nextNode}">下一关</button>` : ''}
        <button class="btn" data-action="result-retry">再战</button>
        <button class="btn gold" data-action="result-map">返回舆图</button>
        <button class="btn" data-action="result-home">大帐</button>
      </div>
    </div>
  </div>`;
}

function cleanupBattle() {
  if (App.renderer) { try { App.renderer.dispose(); } catch (e) {} App.renderer = null; }
  if (App._ro) { try { App._ro.disconnect(); App._ro = null; } catch (e) {} }
  App.engine = null; App.selectedTowerUid = null; App.buildMode = null; App.moveMode = false; App.heroSelect = null; App.result = null;
}
function exitBattleToMap() {
  cleanupBattle(); closeModal();
  showScreen('map'); renderMap();
}
function exitBattleToHome() {
  cleanupBattle(); closeModal();
  showScreen('home'); renderHome();
}

// ---------- 全局主循环 ----------
let _lastFrame = performance.now();
function mainLoop(now) {
  requestAnimationFrame(mainLoop);
  const dt = Math.min(0.05, Math.max(0, (now - _lastFrame) / 1000));
  _lastFrame = now;
  const e = App.engine, r = App.renderer;
  if (App.screen === 'battle' && e && r) {
    if (!e.paused && !e.finished) {
      e.update(dt * (e.speed || 1));
    }
    // checkpoint at prep after a cleared wave
    if (e.phase === 'prep' && e.wave >= 1 && !e.finished) saveCheckpoint();
    // completed?
    if (e.finished && !App._endHandled) onBattleFinished(e.result);
    r.render(now, dt);
    App._hudAcc += dt;
    if (App._hudAcc > 0.08) { App._hudAcc = 0; if (!App._endHandled) updateLiveHud(); }
  }
}

// ---------- 动作分发 ----------
document.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;
  if (!action) return;
  if (App._suppressClickUntil && Date.now() < App._suppressClickUntil) return;
  if (action !== 'close-modal-bg') { sfx('click'); }
  try { handleAction(action, el, ev); } catch (err) { console.error(err); toast('操作失败，请重试'); }
});

function handleAction(action, el, ev) {
  const d = el.dataset || {};
  const s = state();
  switch (action) {
    case 'nav-home': navHome(); return;
    case 'nav-map': unlockAudio(); navMap(); return;
    case 'open-settings': openModal('settings'); return;
    case 'reward-author': {
      if (App.rewardBusy) return; App.rewardBusy = true;
      Platform.requestXhsReward().then((r) => { App.rewardBusy = false; if (r && r.ok) toast('感谢你的支持'); else toast((r && r.errMsg) || '当前暂不支持赞赏'); });
      return;
    }
    case 'open-odds': App.modal = { type: 'odds' }; renderModal(); return;
    case 'open-recruit': openModal('recruit'); return;
    case 'open-heroes': openModal('heroes'); return;
    case 'open-tech': openModal('tech'); return;
    case 'open-prestige': openModal('prestige'); return;
    case 'open-idle': openModal('idle'); return;
    case 'open-daily': openModal('daily'); return;
    case 'open-codex': openModal('codex'); return;
    case 'open-endless': openModal('endless'); return;
    case 'close-modal': closeModal(); if (App.screen === 'home') renderHome(); return;
    case 'close-modal-bg':
      if (ev.target === el && !['result', 'ad', 'confirm'].includes(App.modal && App.modal.type)) { closeModal(); if (App.screen === 'home') renderHome(); }
      return;
    case 'select-node': App.mapNode = Number(d.node); App.selectedNode = Number(d.node); renderMap(); return;

    case 'enter-battle': {
      const nodeId = Number(d.node);
      if (!isNodeUnlocked(state(), nodeId)) { toast('请先通关上一节点'); return; }
      unlockAudio();
      const pending = s.pendingBattle;
      if (pending && pending.nodeId === nodeId && pending.mode === 'main') {
        // ask resume or restart
        App.modal = { type: 'confirm', data: { title: '检测到断点续战', body: '检测到上一波结束时的断点存档，是否以相同阵容与金币继续战斗？取消后留在舆图，可重新开始本关。', yes: '继续战斗', danger: false, onYes: () => { startBattleWithCheckpoint(nodeId, 'main', pending.snapshot); } } };
        renderModal();
        return;
      }
      startBattleWithCheckpoint(nodeId, 'main', null);
      return;
    }
    case 'resume-battle': {
      const nodeId = Number(d.node);
      const pending = s.pendingBattle;
      if (pending) startBattleWithCheckpoint(nodeId, 'main', pending.snapshot);
      return;
    }
    case 'sweep-node': {
      const nodeId = Number(d.node);
      if (!s.territory['N' + nodeId] || s.territory['N' + nodeId].stars < 3) { toast('三星通关后才可扫荡'); return; }
      if (!canSweepToday(s)) { toast('今日免费扫荡次数已用完'); return; }
      const rw = sweepReward(nodeId);
      s.daily.sweepsUsed = (s.daily.sweepsUsed || 0) + 1;
      for (const k of Object.keys(rw)) addCurrency(s, k, rw[k]);
      saveState(); sfx('sweep');
      toast('扫荡完成：牛' + fmt(rw.cattle) + ' 丝' + fmt(rw.silk) + ' 银' + fmt(rw.silver) + ' 石' + fmt(rw.enhStone));
      renderMap();
      return;
    }

    // ---- modals: recruit ----
    case 'recruit-one': {
      const r = recruit(s, 1); if (r.error) { toast('白银不足'); return; } App.recruitResults = r.results; sfx('gong'); refreshModal(); return;
    }
    case 'recruit-ten': {
      const r = recruit(s, 10);
      if (r.error) { toast('白银不足'); return; }
      App.recruitResults = r.results; sfx('gong'); refreshModal(); return;
    }
    case 'recruit-ticket': {
      if (s.items.tenPullTickets <= 0) return;
      s.items.tenPullTickets--; saveState();
      const r = recruit(s, 10, { free: true }); App.recruitResults = r.results; sfx('gong'); refreshModal(); return;
    }
    case 'recruit-free': {
      if (adCount(s, 'free_ten_pull') >= adLimit('free_ten_pull')) return;
      startSimAd('free_ten_pull', '免费十连招募', '完整观看激励视频后进行一次免费十连（保底规则不变）。', () => {
        const r = recruit(s, 10, { free: true }); if (r.error) { toast('招募失败'); return; }
        App.recruitResults = r.results; sfx('gong');
        App.modal = { type: 'recruit' }; renderModal();
        if (App.screen === 'home') renderHome();
      });
      return;
    }
    case 'ad-cancel': clearInterval(App._adTimer); App._adTimer = null; closeModal(); toast('已放弃奖励'); return;

    // ---- heroes ----
    case 'hero-level': {
      if (heroLevelUp(d.hero, s)) { sfx('upgrade'); refreshModal(); } else toast('资源不足或已满级');
      return;
    }
    case 'hero-star': {
      if (heroStarUp(d.hero, s)) { sfx('upgrade'); refreshModal(); } else toast('碎片不足');
      return;
    }
    case 'hero-deploy': {
      if (toggleFormation(d.hero, s)) { sfx('click'); refreshModal(); } else toast('上阵槽位已满');
      return;
    }

    // ---- tech / relics / cattle ----
    case 'tech-up': { if (upgradeTech(d.techId || d.tech, s)) { sfx('upgrade'); refreshModal(); } else toast('丝绸不足或已满级'); return; }
    case 'relic-up': { if (upgradeRelic(d.slot, s)) { sfx('upgrade'); refreshModal(); } else toast('强化石不足或已满级'); return; }
    case 'cattle-up': { if (upgradeCattle(s)) { sfx('upgrade'); refreshModal(); } else toast('牛羊不足或已满级'); return; }

    // ---- prestige ----
    case 'talent-up': {
      if (buyTalent(d.talent, s)) { sfx('upgrade'); refreshModal(); } else toast('长生天之印不足或已满级'); return;
    }
    case 'prestige-ask': {
      const preview = sealsPreview(s);
      App.modal = { type: 'confirm', data: { title: '发动分封汗国', body: `将重置已占领的版图（${clearedNodeIds(s).length}个节点），保留名将/星级/强化石/天赋/图鉴。本轮获得 <b>${preview}</b> 枚长生天之印。确认发动？`, yes: '分封', danger: true, onYes: () => { const g = doPrestige(s); sfx('gong'); toast('分封完成：获得 ' + g + ' 长生天之印'); App.modal = { type: 'prestige' }; renderModal(); if (App.screen === 'home') renderHome(); } } };
      renderModal(); return;
    }

    // ---- idle ----
    case 'idle-claim': {
      const g = claimOffline(s, false); if (!g) { toast('暂无待领取贡品'); return; } sfx('coin'); toast(`领取完成：牛羊+${fmt(g.cattle)} 丝绸+${fmt(g.silk)} 白银+${fmt(g.silver)} 强化石+${fmt(g.enhStone)}`); refreshModal(); if (App.screen === 'home') renderHome(); return;
    }
    case 'idle-double': {
      if (adCount(s, 'double_offline') >= adLimit('double_offline')) { toast('今日双倍次数已用完'); return; }
      startSimAd('double_offline', '双倍离线纳贡', '完整观看后本次离线贡品翻倍领取。', () => {
        const g = claimOffline(s, true); if (!g) return; sfx('coin');
        toast(`双倍领取：牛羊+${fmt(g.cattle)} 丝绸+${fmt(g.silk)} 白银+${fmt(g.silver)} 强化石+${fmt(g.enhStone)}`);
        App.modal = { type: 'idle' }; renderModal(); if (App.screen === 'home') renderHome();
      });
      return;
    }
    case 'quick-tribute': {
      if (adCount(s, 'quick_tribute') >= adLimit('quick_tribute')) { toast('今日快速纳贡次数已用完'); return; }
      startSimAd('quick_tribute', '快速纳贡', '立即领取 120 分钟等值离线贡品。', () => {
        const off = computeOfflineAmounts(s, Date.now());
        const eff = off.eff; const rate = tributePerMin(s); const base = rate * 120 * eff;
        const im = idleMultipliers(s); const split = CFG.idleEconomy.resourceSplit;
        const g = { cattle: Math.floor(base * split.cattle * im.cattle), silk: Math.floor(base * split.silk * im.silk), silver: Math.floor(base * split.silver * im.silver), enhStone: Math.floor(base * split.enhStone * im.stone) };
        for (const k of Object.keys(g)) addCurrency(s, k, g[k]);
        s.offline.lastTs = Math.max(s.offline.lastTs, Date.now() - 1);
        saveState(); sfx('coin'); toast(`快速纳贡：牛羊+${fmt(g.cattle)} 丝绸+${fmt(g.silk)} 白银+${fmt(g.silver)} 强化石+${fmt(g.enhStone)}`);
        App.modal = { type: 'idle' }; renderModal();
      });
      return;
    }

    // ---- daily ----
    case 'checkin-claim': {
      const rw = claimCheckIn(s); if (!rw) { toast('今日已签到'); return; } sfx('coin'); toast('签到奖励：' + rw.label); refreshModal(); if (App.screen === 'home') renderHome(); return;
    }
    case 'daily-claim': {
      const t = claimDaily(s, d.task); if (!t) return; sfx('coin'); toast('任务奖励已领取'); refreshModal(); if (App.screen === 'home') renderHome(); return;
    }

    // ---- codex ----
    case 'codex-tab': App.codexTab = d.tab; refreshModal(); return;
    case 'codex-detail': App.modal = { type: 'codex-detail', data: { id: d.id, kind: d.kind, br: d.br } }; renderModal(); return;
    case 'codex-back': App.modal = { type: 'codex' }; renderModal(); return;

    // ---- settings ----
    case 'toggle-setting': {
      const k = d.key; s.settings[k] = !s.settings[k]; saveState();
      setAudioEnabled(s.settings.bgm, s.settings.sfx);
      refreshModal(); return;
    }
    case 'cycle-default-speed': s.settings.speed = s.settings.speed === 1 ? 2 : (s.settings.speed === 2 ? 3 : 1); saveState(); refreshModal(); return;
    case 'reset-save-ask': {
      App.modal = { type: 'confirm', data: { title: '重置本地存档', body: '将清空全部进度、货币、名将与版图，无法恢复。确认重置？', yes: '确认重置', danger: true, onYes: () => { resetSave(); syncUnlocks(getState()); saveState(); closeModal(); if (App.screen === 'battle') exitBattleToHome(); else if (App.screen === 'map') { renderMap(); } else renderHome(); toast('存档已重置'); } } };
      renderModal(); return;
    }
    case 'confirm-yes': { const cb = App.modal && App.modal.data && App.modal.data.onYes; if (cb) { closeModal(); cb(); } else closeModal(); return; }
    case 'confirm-no': closeModal(); return;

    // ---- endless ----
    case 'endless-pick': App.endlessNode = Number(d.node); refreshModal(); return;
    case 'endless-start': {
      const nodeId = App.endlessNode || (CFG.nodes.filter(n => s.territory['N' + n.id] && s.territory['N' + n.id].stars >= 3).pop() || {}).id;
      if (!nodeId) { toast('需要三星通关的战场'); return; }
      closeModal(); unlockAudio();
      startBattleWithCheckpoint(nodeId, 'endless', null);
      return;
    }

    // ---- battle actions ----
    case 'battle-pause': togglePause(); return;
    case 'b-speed': {
      const e = App.engine; if (!e) return; e.speed = e.speed === 1 ? 2 : (e.speed === 2 ? 3 : 1); updateLiveHud(); return;
    }
    case 'b-start-wave': {
      const e = App.engine; if (!e) return; if (e.startWave(true)) sfx('gong'); updateLiveHud(); return;
    }
    case 'b-auto-ult': { const e = App.engine; if (!e) return; e.autoUlt = !e.autoUlt; for (const h of e.heroes) h.auto = e.autoUlt; s.settings.autoUlt = e.autoUlt; saveState(); updateSynergyChips(); return; }
    case 'b-auto-next': { const e = App.engine; if (!e) return; e.autoNext = !e.autoNext; if (e.phase === 'prep' && e.prepRemain >= 500 && e.autoNext) e.prepRemain = 8; updateSynergyChips(); return; }
    case 'select-build': selectBuild(d.def); return;
    case 'b-close-panel': App.selectedTowerUid = null; if (App.renderer) App.renderer.selectedUid = null; renderBottomPanel(); return;
    case 'b-upgrade': {
      const e = App.engine; const r = e.upgradeTower(d.uid);
      if (r.ok) { sfx('upgrade'); addDaily(s, 'build_towers', 1); refreshTowerPanel(); }
      else { battleToast(r.error === 'gold' ? '金币不足' : r.error === 'branch' ? 'Lv3 需选择转职分支' : '已满阶'); }
      return;
    }
    case 'b-branch': {
      const e = App.engine; const r = e.chooseBranch(d.uid, d.branch);
      if (r.ok) { sfx('upgrade'); addDaily(s, 'build_towers', 1); battleToast('转职完成！'); refreshTowerPanel(); updateSynergyChips(); }
      else battleToast(r.error === 'gold' ? '金币不足' : '无法转职');
      return;
    }
    case 'b-respec': {
      const e = App.engine; const r = e.respecBranch(d.uid);
      if (r.ok) { sfx('upgrade'); battleToast('已重修至 Lv3，返还 ' + r.refund + ' 金'); refreshTowerPanel(); }
      else battleToast(r.error === 'boss' ? 'Boss 战中无法重选' : '当前无法重修');
      return;
    }
    case 'b-target': {
      const e = App.engine; const t = e.towerMap[d.uid]; if (!t) return;
      const order = ['First', 'Last', 'Strongest', 'Fastest', 'Shielded', 'Cluster'];
      const idx = order.indexOf(t.targetSelector);
      t.targetSelector = order[(idx + 1) % order.length];
      renderBottomPanel(); return;
    }
    case 'b-sell': {
      const e = App.engine; const r = e.sellTower(d.uid);
      if (r.ok) { sfx('coin'); battleToast('已撤除，返还 ' + r.refund + ' 金'); App.selectedTowerUid = null; if (App.renderer) App.renderer.selectedUid = null; renderHeroBar(); renderBottomPanel(); updateSynergyChips(); }
      else battleToast(r.error === 'boss' ? 'Boss 战进行中禁止撤除' : '无法撤除');
      return;
    }
    case 'b-move': {
      const e = App.engine; const t = e.towerMap[d.uid]; if (!t) return;
      if (t.relocateCd > 0) { battleToast('迁徙冷却中'); return; }
      App.moveMode = true; App.selectedTowerUid = t.uid; App.buildMode = null; App.heroSelect = null;
      if (App.renderer) { App.renderer.moveMode = true; App.renderer.buildMode = null; App.renderer.selectedUid = t.uid; App.renderer.previewTile = null; }
      renderBottomPanel(); battleToast('点选发光的空置 T/M 基座完成迁徙（也可长按拖动塔）'); return;
    }
    case 'hero-card': {
      const e = App.engine; const h = e.heroByIdInBattle(d.hero); if (!h) return;
      if (!h.towerUid) { App.heroSelect = h.heroId; battleToast('点击一座已建防御塔驻守 ' + heroName(h.heroId)); renderHeroBar(); return; }
      if (h.cd <= 0) {
        const ok = e.castUlt(h.heroId);
        if (ok) { sfx('ult'); addDaily(s, 'cast_ults', 1); }
      } else {
        App.heroSelect = App.heroSelect === h.heroId ? null : h.heroId;
        battleToast(App.heroSelect ? '点击另一座塔可改派驻守' : '取消选将');
        renderHeroBar();
      }
      return;
    }
    case 'coach-ok': { s.tutorial.seen[d.key] = true; saveState(); const bar = $('#coach-bar'); if (bar) bar.classList.add('hidden'); _coachKey = ''; App._coachMuteUntil = Date.now() + 1200; return; }

    // pause modal actions
    case 'pause-resume': { const e = App.engine; if (e) e.paused = false; closeModal(); return; }
    case 'pause-retreat': {
      const e = App.engine; if (!e) return;
      App.modal = { type: 'confirm', data: { title: '撤军确认', body: e.isEndless ? `将按已达 ${e.wavesCleared} 波结算无尽奖励。确认撤军？` : '将放弃本场战斗并返回舆图，本场未保存进度。', yes: '确认撤军', danger: true, onYes: () => { closeModal(); e.endBattle('retreat'); } } };
      renderModal(); return;
    }
    case 'pause-restart': { closeModal(); const nodeId = App.engine.nodeId, mode = App.engine.mode; startBattleWithCheckpoint(nodeId, mode, null); return; }

    // result actions
    case 'result-map': exitBattleToMap(); return;
    case 'result-home': exitBattleToHome(); return;
    case 'result-retry': { const nodeId = App.result ? App.result.nodeId : (App.engine ? App.engine.nodeId : 1); const mode = App.result ? App.result.mode : (App.engine ? App.engine.mode : 'main'); closeModal(); startBattleWithCheckpoint(nodeId, mode, null); return; }
    case 'result-next': {
      const nodeId = Number(d.node);
      closeModal();
      if (nodeId <= 20 && isNodeUnlocked(state(), nodeId)) startBattleWithCheckpoint(nodeId, 'main', null);
      else { exitBattleToMap(); }
      return;
    }
    default: break;
  }
}

function modalPause() {
  const e = App.engine; if (!e) return '';
  const s = state();
  return `<div class="modal-backdrop pause-backdrop"><div class="modal-card pause-card">
    <div class="modal-head"><h3>战斗暂停</h3><button class="modal-close" data-action="pause-resume">✕</button></div>
    <div class="modal-body">
      <div class="pause-info">${esc(DisplayName('node_' + String(e.nodeId).padStart(2, '0')))} · 第 ${Math.max(1, e.wave)} 波 · 大帐 ${e.tentHp}/20 · 倍速 ${e.speed}×</div>
      <div class="set-row"><div><b>战斗倍速</b><small>1× / 2× / 3× 仅改变逻辑步进速度</small></div><button class="btn sm" data-action="b-speed">切换倍速</button></div>
      ${s.settings.autoNext ? '' : `<div class="panel-note">「自动下一波」可在通关「${esc(DisplayName('node_01'))}」后解锁，并在战场左上角开关。</div>`}
      <button class="btn primary big" data-action="pause-resume">继续战斗</button>
      <button class="btn big teal" data-action="pause-restart">重新开始本关</button>
      <button class="btn big red" data-action="pause-retreat">撤军结算</button>
      <div class="panel-note">每波结束自动保存断点续战。Boss 战进行中不可撤除防御塔。</div>
    </div>
  </div></div>`;
}
function togglePause() {
  const e = App.engine; if (!e) return;
  if (App.modal && App.modal.type === 'pause') { e.paused = false; closeModal(); return; }
  e.paused = true;
  App.modal = { type: 'pause' }; renderModal();
}

// ---------- 测试接口 / 调试 URL ----------
function parseQuery() {
  try { return new URLSearchParams(location.search || ''); } catch (e) { return new URLSearchParams(''); }
}
function setupTestApi() {
  const api = {
    version: '1.0.0',
    get app() { return App; },
    get state() { return state(); },
    get battle() { return App.engine ? App.engine.getState() : null; },
    getState() { return App.engine ? App.engine.getState() : null; },
    getBattleState() { return App.engine ? App.engine.getState() : null; },
    forceEnd(win, stars) { return this.finishBattle(win !== false, stars || 3); },
    startBattle(nodeId, opts) { startBattle(Number(nodeId), opts || {}); return true; },
    setSpeed(n) { if (App.engine) { App.engine.speed = Number(n) || 1; updateLiveHud(); } return App.engine ? App.engine.speed : 0; },
    setPaused(v) { if (App.engine) App.engine.paused = !!v; return true; },
    addGold(n) { if (App.engine) { App.engine.gold += Number(n) || 0; updateLiveHud(); } return App.engine ? Math.floor(App.engine.gold) : 0; },
    startWave(early) { if (!App.engine) return false; const r = App.engine.startWave(early !== false); updateLiveHud(); return r; },
    jumpToWave(n) {
      const e = App.engine; if (!e) return false;
      e.enemies.forEach(en => { en.alive = false; }); e.enemies = []; e.summons = []; e.decoys = []; e.zones = []; e.pendingImpacts = [];
      e.wave = Math.max(0, Number(n) - 1); e.phase = 'prep'; e.prepRemain = 0; e.spawnIdx = 0; e.finished = false; e._endHandled = false;
      App._endHandled = false; App._lastCheckpointWave = -1;
      updateLiveHud(); return true;
    },
    placeTower(defId, x, y, level, branch, opts) {
      const e = App.engine; if (!e) return null;
      const r = e._forceBuild(defId, Number(x), Number(y), level || 1, branch || null, true, null, true);
      if (r.tower && opts) { if (opts.targetSelector) r.tower.targetSelector = opts.targetSelector; }
      App._lastCheckpointWave = -1; renderBottomPanel(); return r.tower ? { uid: r.tower.uid, defId: e.towerDefId(r.tower) } : r;
    },
    upgradeTower(uid) { return App.engine ? App.engine.upgradeTower(uid) : null; },
    chooseBranch(uid, branch) { return App.engine ? App.engine.chooseBranch(uid, branch) : null; },
    sellTower(uid) { return App.engine ? App.engine.sellTower(uid) : null; },
    moveTower(uid, x, y) { return App.engine ? App.engine.moveTower(uid, Number(x), Number(y)) : null; },
    castUlt(heroId) { const e = App.engine; if (!e) return false; const r = e.castUlt(heroId); if (r) { addDaily(state(), 'cast_ults', 1); updateLiveHud(); } return r; },
    setTentHp(n) { if (App.engine) { App.engine.tentHp = Number(n); updateLiveHud(); } return App.engine ? App.engine.tentHp : 0; },
    killAllEnemies() { const e = App.engine; if (!e) return false; e.enemies.forEach(en => { if (en.alive) e.killEnemy(en, { sourceKind: 'test' }); }); e.enemies = []; return true; },
    finishBattle(win, stars) {
      const e = App.engine; if (!e) return false;
      if (win) { e.enemies = []; e.tentHp = stars === 3 ? 20 : (stars === 2 ? 12 : 6); e.endBattle('victory'); }
      else e.endBattle('defeat');
      return true;
    },
    skipWaves(n) {
      const e = App.engine; if (!e) return false;
      const target = e.wave + (Number(n) || 1);
      this.jumpToWave(target);
      return true;
    },
    getRenderInfo() { return { camW: App.renderer && App.renderer.camW, camH: App.renderer && App.renderer.camH, W: App.renderer && App.renderer.W, H: App.renderer && App.renderer.H, towerViews: App.renderer && App.renderer.towerViews.size, enemyViews: App.renderer && App.renderer.enemyViews.size }; },
    advance(seconds) { if (App.engine) { App.engine.advance(seconds); updateLiveHud(); } return App.engine ? App.engine.getState() : null; },
    resetSave() { resetSave(); return true; },
    getOffline() { return computeOfflineAmounts(state(), Date.now()); },
  };
  window.__gameTest = api;
  // URL params
  const q = parseQuery();
  if (q.get('reset') === '1') { resetSave(); saveState(); }
  if (q.get('screen') === 'map') { navMap(q.get('node') ? Number(q.get('node')) : null); }
  if (q.get('node')) {
    const nodeId = Number(q.get('node'));
    const mode = q.get('mode') === 'endless' ? 'endless' : 'main';
    const opts = { speed: Number(q.get('speed')) || 2, autoStart: q.get('autostart') === '1' || q.get('autostart') === 'true' };
    if (q.get('wave')) opts.wave = Number(q.get('wave'));
    if (q.get('gold')) opts.gold = Number(q.get('gold'));
    if (q.get('autoGold')) setTimeout(() => { if (App.engine) App.engine.gold = Number(q.get('gold')) || 9999; }, 100);
    startBattle(nodeId, opts);
  }
}

// ---------- 初始化 ----------
let _resumeFetchTries = 0;
async function loadExternalNames() {
  if (__NO_MODELS__) return;
  if (_resumeFetchTries++ > 0) return;
  try {
    const res = await fetch('data/display_names.zhCN.json', { cache: 'no-store' });
    if (res.ok) { /* bundled data is authoritative; runtime copy kept in sync at build time */ }
  } catch (e) {}
}

function init() {
  Platform.init();
  App.glb = new GlbManager();
  syncUnlocks(state());
  setAudioEnabled(state().settings.bgm, state().settings.sfx);
  // unlock audio on first gesture
  const unlock = () => { unlockAudio(); document.removeEventListener('pointerdown', unlock); };
  document.addEventListener('pointerdown', unlock);
  // pointer events for battle canvas
  document.addEventListener('pointerdown', (ev) => {
    if (App.screen !== 'battle') return;
    if (ev.target && (ev.target.id === 'gl-canvas' || ev.target.id === 'fx-canvas')) onBattlePointerDown(ev);
  });
  document.addEventListener('pointermove', (ev) => {
    if (App.screen !== 'battle') return;
    if (App.drag || App.buildMode || App.moveMode) onBattlePointerMove(ev);
  });
  document.addEventListener('pointerup', (ev) => {
    if (App.screen === 'battle' && App.drag) onBattlePointerUp(ev);
    if (App.dragBuild) {
      const defId = App.dragBuild; App.dragBuild = null;
      if (App.screen === 'battle' && App.engine) {
        const tile = tileAtClient(ev.clientX, ev.clientY);
        if (tile) {
          App.buildMode = defId;
          const r = App.engine.buildTower(defId, tile.x, tile.y);
          if (r.tower) { sfx('build'); addDaily(state(), 'build_towers', 1); App.selectedTowerUid = null; }
          else battleToast(r.error === 'gold' ? '金币不足' : r.error === 'cap' ? '军令上限已满' : '无法在此基座建造');
          App.buildMode = null; if (App.renderer) App.renderer.buildMode = null;
          renderBottomPanel();
        }
      }
    }
  });
  // build card drag start + 横向滑动误触抑制
  let stripPress = null;
  document.addEventListener('pointerdown', (ev) => {
    const strip = ev.target.closest && ev.target.closest('.build-strip');
    if (strip) stripPress = { x: ev.clientX, y: ev.clientY, strip };
    const card = ev.target.closest && ev.target.closest('.build-card');
    if (card && App.screen === 'battle' && App.engine) {
      App.dragBuild = card.dataset.def;
      const t = setTimeout(() => { if (App.dragBuild === card.dataset.def) App.dragBuild = null; }, 650);
      App._dragBuildTimer = t;
    }
  }, true);
  document.addEventListener('pointerup', (ev) => {
    if (stripPress) {
      const moved = Math.hypot(ev.clientX - stripPress.x, ev.clientY - stripPress.y);
      if (moved > 10) { App._suppressClickUntil = Date.now() + 260; App.dragBuild = null; }
      stripPress = null;
    }
  }, true);
  window.addEventListener('app-pause', () => { if (App.engine && !App.engine.finished) { saveCheckpoint(); saveState(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden && App.engine && !App.engine.finished) { saveCheckpoint(); saveState(); } });
  // escape key
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') { if (App.screen === 'battle') togglePause(); } });
  setupTestApi();
  if (App.screen === 'home') { showScreen('home'); renderHome(); }
  requestAnimationFrame(mainLoop);
  loadExternalNames();
}

try { window.addEventListener('xhs-reward-ready', () => { if (App.modal && App.modal.type === 'settings') renderModal(); }); } catch (e) {}
window.__game = App;
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
