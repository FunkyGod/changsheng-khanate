// 单画布外壳：屏幕画布、安全区、场景路由（Feed / 详情）、输入分发、首屏就绪。
// 场景都在同一块 2D 画布上绘制，控件用命中区响应（容器内 DOM 不可见、不可点）。
import { createFeed } from './scenes/feed.js';
import { resolveSafeRegions } from './safe-layout.js';
import { loadData, loadLevelIndex, nameOf } from './lib/data.js';
import { loadSave } from './lib/save.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d', { alpha: false });

const state = {
  W: 390, H: 844, ratio: 1,
  scene: 'feed',          // 'feed' | 'detail'
  wanted: 'feed',
  snapshot: null,
  regions: null,          // { feed, detail }
  fontFamily: '"KhanUI", sans-serif',
  paused: false,
  detail: null,
  detailLoading: false,
  detailFailed: false,
  levels: [],
  t: 0,
  readySent: false,
};

const env = {
  font() { return state.fontFamily; },
  save() { return loadSave(); },
  nameOf,
  levels() { return state.levels; },
  w() { return state.W; },
  h() { return state.H; },
  ratio() { return state.ratio; },
  regions(scene) { return state.regions ? state.regions[scene || state.scene] : null; },
};

function layout() {
  const w = Math.max(1, window.innerWidth || 390);
  const h = Math.max(1, window.innerHeight || 844);
  const r = Math.min(Math.max(window.devicePixelRatio || 1, 1), 2);
  state.W = w; state.H = h; state.ratio = r;
  const cw = Math.max(1, Math.round(w * r));
  const ch = Math.max(1, Math.round(h * r));
  if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
  const viewport = { left: 0, top: 0, right: w, bottom: h };
  state.regions = {
    feed: resolveSafeRegions(viewport, state.snapshot, 'feed'),
    detail: resolveSafeRegions(viewport, state.snapshot, 'detail'),
  };
  if (state.detail) state.detail.layout && state.detail.layout(w, h, state.regions.detail);
}

let last = 0;
let frameId = 0;

function draw() {
  const { W, H, ratio } = state;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.fillStyle = '#140d08';
  ctx.fillRect(0, 0, W, H);
  if (state.scene === 'feed') {
    feed.draw(ctx, W, H, state.regions.feed, state.t);
    if (!state.readySent) {
      state.readySent = true;
      try { state.readyCb && state.readyCb(); } catch (e) { /* ignore */ }
    }
  } else if (state.detail) {
    state.detail.draw(ctx, W, H, state.regions.detail, state.t);
  } else {
    drawLoading();
  }
}

function drawLoading() {
  const { W, H } = state;
  ctx.fillStyle = '#140d08';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#ffe9b8';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `bold ${Math.round(W * 0.055)}px ${state.fontFamily}`;
  ctx.fillText(state.detailFailed ? '战场展开失败 · 请返回重试' : '正在展开战场…', W / 2, H * 0.46);
  if (state.detailFailed) {
    ctx.font = `${Math.round(W * 0.038)}px ${state.fontFamily}`;
    ctx.fillStyle = '#c8a97a';
    ctx.fillText('下拉返回信息流后重新进入', W / 2, H * 0.53);
  }
}

function frame(now) {
  frameId = requestAnimationFrame(frame);
  if (state.paused) { last = now; return; }
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  state.t += dt;
  if (state.scene === 'detail' && state.detail && state.detail.update) state.detail.update(dt, state.t);
  draw();
}

// ---------- 输入（pointer 与 click 去重，兼容无头自检派发的触摸/鼠标） ----------
function toCanvas(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return null;
  return {
    x: ((clientX - rect.left) / rect.width) * state.W,
    y: ((clientY - rect.top) / rect.height) * state.H,
  };
}

function dispatchTap(clientX, clientY) {
  const p = toCanvas(clientX, clientY);
  if (!p) return;
  if (state.scene === 'feed') {
    const action = feed.inputTap(p.x, p.y, state.regions.feed, state.W, state.H);
    if (action === 'enter-detail') enterDetail();
    return;
  }
  if (state.detail) state.detail.tap(p.x, p.y, state.regions.detail, state.W, state.H);
}

let press = null;
let lastTapAt = 0;
canvas.addEventListener('pointerdown', (e) => {
  press = { id: e.pointerId, x: e.clientX, y: e.clientY, t: Date.now(), moved: false };
});
canvas.addEventListener('pointermove', (e) => {
  if (!press || e.pointerId !== press.id) return;
  if (Math.hypot(e.clientX - press.x, e.clientY - press.y) > 14) press.moved = true;
  if (state.scene === 'detail' && state.detail && state.detail.drag) {
    state.detail.drag(e.clientX - press.x, e.clientY - press.y, e.type);
    press.moved = press.moved || false;
  }
});
canvas.addEventListener('pointerup', (e) => {
  if (!press || e.pointerId !== press.id) return;
  const p = press;
  press = null;
  if (p.moved) return;
  if (Date.now() - p.t > 900) return;
  lastTapAt = Date.now();
  dispatchTap(e.clientX, e.clientY);
});
canvas.addEventListener('pointercancel', () => { press = null; });
canvas.addEventListener('click', (e) => {
  if (Date.now() - lastTapAt < 220) return;
  dispatchTap(e.clientX, e.clientY);
});

// ---------- 场景切换 ----------
function enterDetail() {
  // 详情入口：先让宿主切到详情场景（dy.enterDetail），同时本地位图先行，避免空白等待
  try { dy.enterDetail().catch(() => {}); } catch (e) { /* 宿主不支持时仍本地进入 */ }
  if (state.scene === 'detail' && state.detail) return;
  state.scene = 'detail';
  state.t = 0;
  if (state.detail) return;
  loadDetail();
}

function loadDetail() {
  if (state.detailLoading) return;
  state.detailLoading = true;
  state.detailFailed = false;
  import('./scenes/detail.js')
    .then((mod) => {
      state.detail = mod.createDetail(env);
      state.detail.layout && state.detail.layout(state.W, state.H, state.regions.detail);
      state.detailLoading = false;
      if (state.scene === 'detail') state.detail.enter && state.detail.enter();
    })
    .catch((err) => {
      console.warn('[detail] load failed', err && err.message ? err.message : err);
      state.detailLoading = false;
      state.detailFailed = true;
    });
}

function prefetchDetail() {
  if (state.detail || state.detailLoading) return;
  loadDetail();
}

// ---------- 启动 ----------
async function loadFont() {
  try {
    let family = typeof dy.loadFont === 'function' ? dy.loadFont('fonts/NotoSansSC-Subset.ttf') : null;
    if (!family && typeof FontFace === 'function' && document.fonts) {
      const face = await new FontFace('KhanUI', 'url(fonts/NotoSansSC-Subset.ttf)').load();
      document.fonts.add(face);
      family = 'KhanUI';
    }
    if (family) state.fontFamily = JSON.stringify(String(family).replace(/^"|"$/g, '')) + ', sans-serif';
  } catch (e) { /* 字体缺失时退回系统无衬线 */ }
}

let feed = null;

export async function start(opts) {
  state.readyCb = opts && opts.ready;
  await loadData().catch((err) => { console.warn('[data] load failed', err && err.message ? err.message : err); });
  state.levels = await loadLevelIndex().catch(() => []);
  feed = createFeed(env);
  if (typeof dy.setPreferredFramesPerSecond === 'function') dy.setPreferredFramesPerSecond(60);
  layout();
  loadFont().then(() => { /* 字体到位后下一帧自动重绘 */ });
  window.addEventListener('resize', layout);
  window.addEventListener('orientationchange', () => setTimeout(layout, 120));
  if (window.visualViewport) window.visualViewport.addEventListener('resize', layout);
  if (typeof dy.watchSafeArea === 'function') {
    dy.watchSafeArea((next) => {
      state.snapshot = next || null;
      layout();
    });
  }
  dy.onLifecycleChange((lc) => {
    state.paused = !lc.visible;
    const next = lc.scene === 'detail' ? 'detail' : 'feed';
    state.wanted = next;
    if (next === 'detail') {
      state.scene = 'detail';
      if (!state.detail) loadDetail();
      else if (state.detail.enter) state.detail.enter();
    } else {
      state.scene = 'feed';
      if (!state.readySent) { /* 首帧即就绪 */ }
    }
    layout();
    last = performance.now();
    draw();
  });
  // Feed 首帧就绪（容器内无需等交互），随后空闲预取详情分包
  last = performance.now();
  draw();
  if (!frameId) frameId = requestAnimationFrame(frame);
  setTimeout(() => { if (state.scene === 'feed') prefetchDetail(); }, 2200);
}
