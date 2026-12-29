/// <reference path="./.dy/dy.d.ts" />
import {
  WebGLRenderer, Scene, Color, OrthographicCamera, AmbientLight, DirectionalLight, CanvasTexture,
  LinearFilter, PlaneGeometry, MeshBasicMaterial, Mesh, Group,
} from 'three';
import { createStage3D } from './stage3d.js';
import { createFeed } from './scenes/feed.js';
import { pointerToCanvasUV } from './pointer-coordinates.js';
import { resolveSafeRegions } from './safe-layout.js';

const ready = dy.deferFeedReady();
const canvas = document.getElementById('game');
if (typeof dy.setPreferredFramesPerSecond === 'function') dy.setPreferredFramesPerSecond(60);

const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: false });
renderer.autoClear = false;
const stageScene = new Scene();
stageScene.background = new Color('#18100a');
const stageCam = new OrthographicCamera(-3.4, 3.4, 4.4, -4.4, 0.1, 60);
stageCam.position.set(0, 0.1, 24);
stageCam.lookAt(0, 0.1, 0);
const ambient = new AmbientLight('#ffe3b8', 1.75);
const key = new DirectionalLight('#fff1d0', 2.6);
key.position.set(-4, 7, 9);
const rim = new DirectionalLight('#ff9f1c', 1.2);
rim.position.set(5, 2, 6);
stageScene.add(ambient, key, rim);
const stage = createStage3D();
stageScene.add(stage.group);

// 全屏 2D 叠层画布（CanvasTexture），负责标题、HUD 与详情页 2D 战场界面；不写 DOM 文字。
const hudCanvas = document.createElement('canvas');
hudCanvas.width = 720; hudCanvas.height = 1560;
const hctx = hudCanvas.getContext('2d');
let overlayTex = new CanvasTexture(hudCanvas);
overlayTex.colorSpace = 'srgb';
overlayTex.minFilter = LinearFilter;
overlayTex.generateMipmaps = false;
const overlayScene = new Scene();
const overlayCam = new OrthographicCamera(-1, 1, 1, -1, 0.1, 5);
overlayCam.position.z = 1;
const overlayMesh = new Mesh(
  new PlaneGeometry(2, 2),
  new MeshBasicMaterial({ map: overlayTex, transparent: true, depthTest: false, depthWrite: false }),
);
overlayScene.add(overlayMesh);

const state = {
  progress: { conquered: {}, stars: {}, curNode: 1, bestWave: 0 },
  tapped: false,
};
let snapshot = null;
let regionsCache = null;
let W = 1, H = 1, ratio = 1;
let wanted = null, activeName = '';
let paused = true;
let readySent = false;
let detail = null, detailLoading = false, detailFailed = false;
let feed = null;
let last = performance.now(), animTime = 0, frameId = null;
let lastOverlayAt = 0, overlaySceneName = '';
let fontFamily = 'sans-serif';
let entering = false;

const env = {
  font() { return fontFamily; },
  layoutInfo() { return { W, H, ratio, regions: regionsCache, snapshot }; },
  tapStage() { stage.tap(); },
  saveProgress() {
    try {
      if (typeof dy.saveArchive === 'function') {
        dy.saveArchive(JSON.stringify(state.progress)).catch(() => {});
      }
    } catch (e) {}
  },
};

feed = createFeed(state, env);

function layout() {
  const w = Math.max(1, window.innerWidth || 390);
  const h = Math.max(1, window.innerHeight || 844);
  const r = Math.min(Math.max(window.devicePixelRatio || 1, 1), 1.5);
  if (w === W && h === H && r === ratio && regionsCache) return;
  W = w; H = h; ratio = r;
  renderer.setPixelRatio(ratio);
  renderer.setSize(W, H, false);
  const hw = Math.max(1, Math.round(W * ratio));
  const hh = Math.max(1, Math.round(H * ratio));
  if (hudCanvas.width !== hw || hudCanvas.height !== hh) {
    hudCanvas.width = hw; hudCanvas.height = hh;
    overlayTex.dispose();
    overlayTex = new CanvasTexture(hudCanvas);
    overlayTex.colorSpace = 'srgb';
    overlayTex.minFilter = LinearFilter;
    overlayTex.generateMipmaps = false;
    overlayMesh.material.map = overlayTex;
    overlayMesh.material.needsUpdate = true;
  }
  const aspect = W / H;
  const halfH = Math.max(4.25, 3.45 / aspect);
  const halfW = halfH * aspect;
  stageCam.left = -halfW; stageCam.right = halfW; stageCam.top = halfH; stageCam.bottom = -halfH;
  stageCam.updateProjectionMatrix();
  const viewport = { left: 0, top: 0, right: W, bottom: H };
  regionsCache = { feed: resolveSafeRegions(viewport, snapshot, 'feed'), detail: resolveSafeRegions(viewport, snapshot, 'detail') };
  overlaySceneName = '';
}

function redrawOverlay(force) {
  const now = performance.now();
  const minGap = activeName === 'detail' ? 28 : 50;
  if (!force && now - lastOverlayAt < minGap) return;
  lastOverlayAt = now;
  const scene = wanted === 'detail' ? 'detail' : 'feed';
  const regions = regionsCache[scene];
  hctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  hctx.clearRect(0, 0, W, H);
  if (scene === 'detail') {
    if (detail) detail.draw(hctx, W, H, regions, animTime);
    else {
      hctx.fillStyle = '#140d08';
      hctx.fillRect(0, 0, W, H);
      hctx.fillStyle = '#ffe9b8';
      hctx.font = `bold ${Math.round(W * 0.06)}px ${fontFamily}`;
      hctx.textAlign = 'center'; hctx.textBaseline = 'middle';
      hctx.fillText(detailFailed ? '战场展开失败 · 请返回重试' : '正在展开战场…', W / 2, H * 0.46);
    }
  } else {
    feed.draw(hctx, W, H, regions, animTime);
  }
  overlayTex.needsUpdate = true;
}

function ensureDetail() {
  if (detail || detailLoading) return;
  detailLoading = true; detailFailed = false;
  import('./scenes/detail.js').then((mod) => {
    detail = mod.createDetail(state, env);
    detail.resize && detail.resize(W, H, regionsCache.detail);
    detailLoading = false;
    if (wanted === 'detail') { layout(); redrawOverlay(true); }
  }).catch((err) => {
    console.warn('[detail] load failed', err && err.message ? err.message : err);
    detailLoading = false; detailFailed = true;
    if (wanted === 'detail') redrawOverlay(true);
  });
}

function enterDetail() {
  if (entering) return;
  entering = true;
  dy.enterDetail().catch(() => {}).then(() => { entering = false; });
}

function schedule() {
  if (!paused && frameId === null) frameId = requestAnimationFrame(frame);
}

function frame(now) {
  frameId = null;
  if (paused) return;
  const elapsed = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now; animTime += elapsed;
  if (wanted === 'detail') ensureDetail();
  if (wanted === 'feed') {
    stage.update(animTime, elapsed, false);
    feed.update && feed.update(elapsed);
  } else {
    stage.update(animTime, elapsed, true);
    if (detail) detail.update && detail.update(elapsed);
  }
  redrawOverlay(false);
  renderer.clear();
  renderer.render(stageScene, stageCam);
  renderer.clearDepth();
  renderer.render(overlayScene, overlayCam);
  if (!readySent && activeName === 'feed') {
    readySent = true;
    ready();
    loadFont();
    setTimeout(() => { if (!detail && !detailLoading) ensureDetail(); }, 30);
  }
  schedule();
}

function onPointerDown(event) {
  if (paused) return;
  lastTapHandledAt = 0;
  press = { id: event.pointerId, x: event.clientX, y: event.clientY, t: Date.now(), moved: false, type: event.type };
}
function onPointerMove(event) {
  if (!press || event.pointerId !== press.id) return;
  if (Math.hypot(event.clientX - press.x, event.clientY - press.y) > 16) press.moved = true;
}
let lastTapHandledAt = 0;
function handleTapAt(clientX, clientY) {
  if (paused) return;
  try {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = (clientX - rect.left) / rect.width;
    const ny = (clientY - rect.top) / rect.height;
    const x = nx * W, y = ny * H;
    if (x < 0 || y < 0 || x > W || y > H) return;
    if (wanted === 'feed' && activeName === 'feed') {
      const action = feed.inputTap(x, y, regionsCache.feed, W, H);
      if (action === 'enter-detail') enterDetail();
      else { stage.tap(); redrawOverlay(true); }
    } else if (wanted === 'detail' && detail) {
      detail.inputTap(x, y, regionsCache.detail, W, H);
      stage.tap();
      redrawOverlay(true);
    }
    lastTapHandledAt = Date.now();
  } catch (e) {}
}
function onPointerUp(event) {
  if (!press || event.pointerId !== press.id) return;
  const p = press; press = null;
  if (p.moved) return;
  if (Date.now() - p.t > 950) return;
  handleTapAt(event.clientX, event.clientY);
}
canvas.addEventListener('click', (event) => {
  if (Date.now() - lastTapHandledAt < 180) return;
  handleTapAt(event.clientX, event.clientY);
});
let press = null;
canvas.addEventListener('pointerdown', onPointerDown);
canvas.addEventListener('pointermove', onPointerMove);
canvas.addEventListener('pointerup', onPointerUp);
canvas.addEventListener('pointercancel', () => { press = null; });

async function loadFont() {
  const path = 'fonts/NotoSansSC-Subset.ttf';
  try {
    let family = typeof dy.loadFont === 'function' ? dy.loadFont(path) : null;
    if (!family && typeof FontFace === 'function' && document.fonts) {
      const face = await new FontFace('KhanUI', 'url(' + path + ')').load();
      document.fonts.add(face);
      family = face.family;
    }
    if (family) { fontFamily = JSON.stringify(family) + ', sans-serif'; overlaySceneName = ''; redrawOverlay(true); }
  } catch (e) {}
}

let safeSub = null;
if (typeof dy.watchSafeArea === 'function') {
  safeSub = dy.watchSafeArea((next) => {
    snapshot = next || null;
    regionsCache = null;
    if (wanted) layout();
  });
}
dy.onLifecycleChange((lc) => {
  const wasPaused = paused;
  paused = !lc.visible;
  const nextScene = lc.scene || 'feed';
  if (nextScene !== wanted) {
    wanted = nextScene;
    activeName = '';
  }
  if (paused) {
    if (frameId !== null) cancelAnimationFrame(frameId);
    frameId = null;
    return;
  }
  if (wasPaused || !regionsCache) { last = performance.now(); layout(); }
  if (wanted === 'detail' && !detail) ensureDetail();
  if (!activeName) activeName = wanted;
  // 进度存档恢复（详情/Feed 冷启动时）
  if (!state._archiveLoaded) {
    state._archiveLoaded = true;
    try {
      if (typeof dy.loadArchive === 'function') {
        dy.loadArchive().then((res) => {
          if (res && res.ok && res.exist && res.archive) {
            try {
              const p = JSON.parse(res.archive);
              if (p && typeof p === 'object') {
                state.progress.conquered = p.conquered || {};
                state.progress.stars = p.stars || {};
                state.progress.curNode = p.curNode || 1;
              }
            } catch (e) {}
          }
        }).catch(() => {});
      }
    } catch (e) {}
  }
  last = performance.now();
  redrawOverlay(true);
  schedule();
});

window.addEventListener('resize', () => {
  layout();
  redrawOverlay(true);
});
window.addEventListener('pagehide', (event) => {
  if (event && event.persisted) return;
  if (frameId !== null) cancelAnimationFrame(frameId);
  try { safeSub && safeSub.unsubscribe && safeSub.unsubscribe(); } catch (e) {}
  try { if (typeof dy.disposePlatform === 'function') dy.disposePlatform({ sceneOnly: false }); } catch (e) {}
});
