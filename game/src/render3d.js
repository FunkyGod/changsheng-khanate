// Three.js 3D 战场渲染 + 2D 叠层（血条/状态/范围/特效/弹道）
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as skeletonClone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { MAPS, ENV_INFO, towerArtUrl, enemyArtUrl, bossArtUrl, bossIconUrl, heroPieceUrl, heroIconUrl, CFG, nodeById } from './data.js';
import { DisplayName } from './names.js';

const TILE_W = 16, TILE_H = 9;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function roundRect(ctx, x, y, w, h, r) { const rr = Math.min(r, w / 2, h / 2); ctx.beginPath(); ctx.moveTo(x + rr, y); ctx.lineTo(x + w - rr, y); ctx.quadraticCurveTo(x + w, y, x + w, y + rr); ctx.lineTo(x + w, y + h - rr); ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h); ctx.lineTo(x + rr, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - rr); ctx.lineTo(x, y + rr); ctx.quadraticCurveTo(x, y, x + rr, y); ctx.closePath(); }

const FACTION_COLORS = {
  yuan: 0xC43E2B, chagatai: 0x2D8A6E, ilkhan: 0x1F7A8C, goldenhorde: 0x30527A, special: 0x7E5A3C, rum: 0x3C8C7E,
};

export class GlbManager {
  constructor() {
    this.loader = new GLTFLoader();
    this.models = [];
    this.ready = false;
    this.cache = {};
    this.failed = false;
    this.loadManifest();
  }
  async loadManifest() {
    if (__NO_MODELS__) { this.failed = true; this.ready = false; return; }
    try {
      const res = await fetch('models/manifest.json', { cache: 'no-store' });
      if (!res.ok) throw new Error('no manifest');
      const json = await res.json();
      this.models = json.models || [];
      this.matchers = json.matchers || {};
      this.ready = this.models.length > 0;
    } catch (e) { this.failed = true; this.ready = false; }
  }
  find(kind, assetId, level, phase, baseId) {
    if (!this.ready) return null;
    const cands = this.models.filter(m => m.kind === kind);
    const levelOk = m => level == null || m.level == null || m.level === level;
    const phaseOk = m => phase == null || m.phase == null || m.phase === phase;
    const pick = (id, needPhase) => cands.find(m => m.assetId === id && levelOk(m) && (!needPhase || phaseOk(m))) || null;
    let m = assetId ? pick(assetId, true) : null;
    if (!m && assetId && phase != null) m = pick(assetId, false);
    if (!m && baseId && baseId !== assetId) m = pick(baseId, true);
    if (!m && baseId && baseId !== assetId && phase != null) m = pick(baseId, false);
    return m;
  }
  async get(kind, assetId, level, phase, baseId) {
    const m = this.find(kind, assetId, level, phase, baseId);
    if (!m) return null;
    const key = m.file || m.id;
    if (this.cache[key] === undefined) {
      this.cache[key] = new Promise((resolve) => {
        this.loader.load('models/' + (m.file || m.id), (gltf) => {
          gltf.scene.traverse(o => {
            if (o.isMesh) {
              o.castShadow = false; o.receiveShadow = false;
              if (o.material && o.material.map) o.material.map.colorSpace = THREE.SRGBColorSpace;
            }
          });
          resolve(gltf.scene);
        }, undefined, () => resolve(null));
      });
    }
    const scene = await this.cache[key];
    if (!scene) return null;
    try { return kind === 'hero' ? skeletonClone(scene) : scene.clone(true); } catch (e) { return scene.clone(true); }
  }
}

export class BattleRenderer {
  constructor(engine, canvas, fxCanvas, opts = {}) {
    this.engine = engine;
    this.canvas = canvas;
    this.fxCanvas = fxCanvas;
    this.ctx = fxCanvas.getContext('2d');
    this.opts = opts;
    this.lowFx = !!opts.lowFx;
    this.glb = opts.glb || new GlbManager();
    this.texLoader = new THREE.TextureLoader();
    this.texCache = {};
    this.towerViews = new Map();
    this.enemyViews = new Map();
    this.summonViews = new Map();
    this.heroViews = new Map();
    this.decoyViews = new Map();
    this.effects = [];
    this.numbers = [];
    this.particles = [];
    this.ghosts = [];
    this.numberMerge = new Map();
    this.maxEffects = 140;
    this.maxGhosts = 18;
    this.maxNumbers = 28;
    this.userLowFx = this.lowFx;
    this.adaptive = { level: 0, dpr: 1, lowFx: false, skip3d: false };
    this._perf = { slow: 0 };
    this._frameIdx = 0;
    this.bossHint = null;
    this.bossHintCount = 0;
    this._lastEliteBannerAt = -99;
    this._previewCache = {};
    this._previewKey = '';
    this.zoneAcc = {};
    this.auraPulse = 0;
    this.lastSeq = 0;
    this.selectedUid = null;
    this.buildMode = null;
    this.moveMode = false;
    this.previewTile = null;
    this.animTime = 0;
    this.shake = 0;
    this.shakeT = 0;
    this.banner = null;
    this.envHint = null;
    this.W = 360; this.H = 200; this.dpr = 1;
    this.boardSig = '';
    this._lastEnvBanner = '';
    this._initThree();
    this.setupHeroViews();
    this.resize(canvas.clientWidth || 360, canvas.clientHeight || 200);
  }

  _initThree() {
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: !this.lowFx, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    if (!this.lowFx) {
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.12;
    }
    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(-10, 10, 6, -6, 0.1, 100);
    this.camBasePos = new THREE.Vector3(8, 12.5, 15.5);
    this.camTarget = new THREE.Vector3(8, 0, 4.3);
    this.camera.position.copy(this.camBasePos);
    this.camera.lookAt(this.camTarget);
    // board
    this.boardTexCanvas = document.createElement('canvas');
    this.boardTexCanvas.width = 1280; this.boardTexCanvas.height = 720;
    this.boardTex = new THREE.CanvasTexture(this.boardTexCanvas);
    this.boardTex.colorSpace = THREE.SRGBColorSpace;
    this.boardTex.anisotropy = 2;
    this.boardMat = new THREE.MeshBasicMaterial({ map: this.boardTex, toneMapped: false });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(TILE_W, TILE_H), this.boardMat);
    plane.rotation.x = -Math.PI / 2;
    plane.position.set(8, 0, 4.5);
    this.scene.add(plane);
    this.raycaster = new THREE.Raycaster();
    this.groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this._tmpV = new THREE.Vector3();
    // 分层光照：半球天光 + 主暖光 + 背侧冷轮廓光（仅作用于 GLB 的 MeshStandard 材质，原画 Sprite 不受影响）
    this.scene.add(new THREE.HemisphereLight(0xfff3d6, 0x6a4a2c, 1.15));
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.45));
    const dl = new THREE.DirectionalLight(0xfff1d0, 2.35); dl.position.set(4, 12, 8); this.scene.add(dl);
    const rim = new THREE.DirectionalLight(0x9fd8ff, 1.15); rim.position.set(-7, 5, -6); this.scene.add(rim);
    const warm = new THREE.PointLight(0xffb060, 0.9, 18, 2); warm.position.set(8, 4, 7); this.scene.add(warm);
    this.fallbackMat = new THREE.MeshBasicMaterial({ color: 0xC43E2B });
    // 共享接地软阴影贴图（Canvas 径向渐变）
    {
      const sc = document.createElement('canvas'); sc.width = 96; sc.height = 96;
      const sctx = sc.getContext('2d');
      const gr = sctx.createRadialGradient(48, 48, 4, 48, 48, 46);
      gr.addColorStop(0, 'rgba(18,10,5,0.62)'); gr.addColorStop(0.6, 'rgba(18,10,5,0.28)'); gr.addColorStop(1, 'rgba(18,10,5,0)');
      sctx.fillStyle = gr; sctx.fillRect(0, 0, 96, 96);
      this.shadowTex = new THREE.CanvasTexture(sc);
      this.shadowGeo = new THREE.PlaneGeometry(1, 1);
      this.shadowMat = new THREE.MeshBasicMaterial({ map: this.shadowTex, transparent: true, depthWrite: false, toneMapped: false });
    }
    this.geo = {
      baseCyl: new THREE.CylinderGeometry(0.38, 0.42, 0.16, 16),
      baseCone: new THREE.ConeGeometry(0.22, 0.5, 8),
      sphere: new THREE.SphereGeometry(0.2, 10, 8),
      ring: new THREE.TorusGeometry(0.4, 0.03, 6, 20),
    };
    this.ringGeo = this.geo.ring.clone(); this.ringGeo.rotateX(Math.PI / 2);
    // 2D 叠层接地阴影预渲染（避免增加 3D draw call）
    {
      const sc = document.createElement('canvas'); sc.width = 64; sc.height = 64;
      const sx = sc.getContext('2d');
      const gr = sx.createRadialGradient(32, 32, 2, 32, 32, 31);
      gr.addColorStop(0, 'rgba(16,9,4,0.55)'); gr.addColorStop(0.55, 'rgba(16,9,4,0.28)'); gr.addColorStop(1, 'rgba(16,9,4,0)');
      sx.fillStyle = gr; sx.beginPath(); sx.ellipse(32, 32, 30, 22, 0, 0, Math.PI * 2); sx.fill();
      this.shadowSprite = sc;
    }
    this.drawBoard();
  }

  resize(w, h) {
    this.W = Math.max(1, w); this.H = Math.max(1, h);
    this.dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(w, h, false);
    this.fxCanvas.width = Math.floor(w * this.dpr);
    this.fxCanvas.height = Math.floor(h * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    const aspect = w / h;
    this.camW = 17.6;
    let camH = this.camW / aspect;
    if (camH < 9.9) { camH = 9.9; this.camW = camH * aspect; }
    this.camH = camH;
    this.camera.left = -this.camW / 2; this.camera.right = this.camW / 2;
    this.camera.top = this.camH / 2; this.camera.bottom = -this.camH / 2;
    this.camera.updateProjectionMatrix();
    this.updateCamera();
  }
  updateCamera() {
    this.camera.position.copy(this.camBasePos);
    if (this.shakeT > 0) {
      this.camera.position.x += (Math.random() - 0.5) * this.shake * 2;
      this.camera.position.y += (Math.random() - 0.5) * this.shake * 2;
    }
    this.camera.lookAt(this.camTarget);
    this.camera.updateMatrixWorld();
  }
  project(x, y, z = 0) {
    const v = this._tmpV.set(x, y, z).project(this.camera);
    return { x: (v.x * 0.5 + 0.5) * this.W, y: (-v.y * 0.5 + 0.5) * this.H };
  }
  screenToTile(px, py) {
    const ndc = new THREE.Vector2((px / this.W) * 2 - 1, -(py / this.H) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.camera);
    const pt = new THREE.Vector3();
    if (!this.raycaster.ray.intersectPlane(this.groundPlane, pt)) return null;
    const tx = Math.floor(pt.x), ty = Math.floor(pt.z);
    if (tx < 0 || ty < 0 || tx >= TILE_W || ty >= TILE_H) return null;
    return { x: tx, y: ty };
  }

  getTex(url) {
    if (this.texCache[url] !== undefined) return this.texCache[url];
    const tex = this.texLoader.load(url, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; }, undefined, () => { this.texCache[url] = null; });
    tex.colorSpace = THREE.SRGBColorSpace;
    this.texCache[url] = tex;
    return tex;
  }
  makeShadow(size) {
    const m = new THREE.Mesh(this.shadowGeo, this.shadowMat);
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.018;
    m.scale.set(size, size, 1);
    m.renderOrder = 1;
    return m;
  }
  makeSprite(url, sw, sh) {
    const mat = new THREE.SpriteMaterial({ transparent: true, depthTest: true, depthWrite: false, toneMapped: false });
    const tex = this.getTex(url);
    if (tex) mat.map = tex;
    else mat.color = new THREE.Color(0xB79B6E);
    const sp = new THREE.Sprite(mat);
    sp.scale.set(sw, sh, 1);
    sp.userData.baseScale = [sw, sh];
    sp.userData.url = url;
    return sp;
  }

  drawBoard() {
    const e = this.engine;
    const env = e.map.env;
    const sig = [e.mapId, env, e.iceFrozen, e.wallIntact, e.time < e.sandActiveUntil ? 1 : 0, e.iceWarn ? 1 : 0, e.typhoonWarnUntil > e.time ? 1 : 0, e.endlessEnvs.join(',')].join('|');
    if (sig === this.boardSig) return;
    this.boardSig = sig;
    const c = this.boardTexCanvas;
    const ctx = c.getContext('2d');
    const CW = c.width, CH = c.height;
    const ts = CW / TILE_W, th = CH / TILE_H;
    let seed = 20261229;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const palettes = {
      clear: ['#EAD9B8', '#E4D2AD', '#D8C29A'],
      sandstorm: ['#F2E3C2', '#E9D3A6', '#D9BC89'],
      siege_wall: ['#EADBC0', '#DEC9A5', '#CEB68E'],
      ice_river: ['#E6EAE6', '#D9E1E1', '#C5D2D7'],
      typhoon: ['#E1D3AE', '#D6C39A', '#C7B086'],
      jungle_mud: ['#DAD2AE', '#C9C39D', '#B4AE87'],
      feigned_retreat: ['#E7D5B0', '#DBC398', '#CAAE80'],
    };
    const pal = palettes[env] || palettes.clear;
    const g = ctx.createLinearGradient(0, 0, CW, CH);
    g.addColorStop(0, pal[0]); g.addColorStop(0.5, pal[1]); g.addColorStop(1, pal[2]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, CW, CH);
    // 纸纹与做旧斑点（固定种子，避免每次重绘纹理闪烁）
    ctx.globalAlpha = 0.09;
    for (let i = 0; i < 240; i++) {
      ctx.fillStyle = i % 2 ? '#8C724A' : '#FFF7E0';
      ctx.fillRect(rnd() * CW, rnd() * CH, rnd() * 44 + 4, 1 + rnd() * 2);
    }
    ctx.globalAlpha = 1;
    // 主题大底纹
    if (env === 'sandstorm') {
      for (let i = 0; i < 16; i++) {
        const x = rnd() * CW, y = rnd() * CH, w = 80 + rnd() * 120;
        ctx.strokeStyle = 'rgba(201,151,76,0.18)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.quadraticCurveTo(x, y - 16 - rnd() * 14, x + w / 2, y); ctx.stroke();
      }
    } else if (env === 'ice_river') {
      ctx.fillStyle = 'rgba(180,215,232,0.16)'; ctx.fillRect(0, 0, CW, CH);
    } else if (env === 'typhoon') {
      ctx.fillStyle = 'rgba(50,92,112,0.10)'; ctx.fillRect(0, 0, CW, CH);
    } else if (env === 'jungle_mud') {
      ctx.fillStyle = 'rgba(68,96,58,0.14)'; ctx.fillRect(0, 0, CW, CH);
      for (let i = 0; i < 14; i++) {
        ctx.fillStyle = 'rgba(225,235,215,0.10)';
        ctx.beginPath(); ctx.ellipse(rnd() * CW, rnd() * CH, 70 + rnd() * 80, 18 + rnd() * 22, rnd() * 0.6, 0, Math.PI * 2); ctx.fill();
      }
    } else if (env === 'siege_wall') {
      ctx.fillStyle = 'rgba(140,110,70,0.08)'; ctx.fillRect(0, 0, CW, CH);
    }

    // ---- 图块地形 ----
    for (let y = 0; y < TILE_H; y++) {
      for (let x = 0; x < TILE_W; x++) {
        const ch = e.map.ascii[y][x];
        const px = x * ts, py = y * th, cx = px + ts / 2, cy = py + th / 2;
        const s0 = ((x * 37 + y * 91) & 7) / 8;
        if (ch === '#') {
          ctx.fillStyle = 'rgba(150,120,78,0.10)'; ctx.fillRect(px, py, ts, th);
          if (env === 'sandstorm') {
            ctx.strokeStyle = 'rgba(180,130,66,0.38)'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(px + 8, py + 54); ctx.quadraticCurveTo(px + ts / 2, py + 26 + s0 * 12, px + ts - 8, py + 52); ctx.stroke();
            if ((x * 7 + y * 13) % 11 === 0) {
              // 绿洲与棕榈
              ctx.fillStyle = 'rgba(70,140,150,0.55)'; ctx.beginPath(); ctx.ellipse(cx, cy + 8, 24, 13, -0.2, 0, Math.PI * 2); ctx.fill();
              ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(cx - 4, cy + 6, 10, 5, -0.2, 0.4, 2.6); ctx.stroke();
              ctx.strokeStyle = '#5f6f3a'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(cx + 14, cy + 6); ctx.lineTo(cx + 18, cy - 14); ctx.stroke();
              ctx.strokeStyle = '#6f7f44'; ctx.lineWidth = 2;
              for (const a of [-2.6, -2.1, -0.5, 0]) { ctx.beginPath(); ctx.moveTo(cx + 18, cy - 14); ctx.lineTo(cx + 18 + Math.cos(a) * 14, cy - 14 + Math.sin(a) * 8 - 4); ctx.stroke(); }
            }
          } else if (env === 'siege_wall') {
            // 千塔之城街区：屋顶与砖垛
            if (x < 13) {
              ctx.fillStyle = 'rgba(120,92,62,0.22)'; ctx.fillRect(px + 12, py + 26, 34, 30);
              ctx.fillStyle = 'rgba(60,44,30,0.38)'; ctx.beginPath(); ctx.moveTo(px + 8, py + 28); ctx.lineTo(px + 29, py + 12); ctx.lineTo(px + 50, py + 28); ctx.closePath(); ctx.fill();
              ctx.fillStyle = 'rgba(232,210,160,0.35)'; ctx.fillRect(px + 17, py + 34, 6, 8); ctx.fillRect(px + 34, py + 34, 6, 8);
              if (s0 > 0.5) { ctx.strokeStyle = 'rgba(90,68,44,0.4)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(px + 54, py + 58); ctx.lineTo(px + 70, py + 34); ctx.stroke(); }
            }
          } else if (env === 'ice_river') {
            ctx.fillStyle = 'rgba(255,255,255,0.42)'; ctx.beginPath(); ctx.moveTo(px + 10, py + 58); ctx.quadraticCurveTo(px + 40, py + 40, px + 68, py + 56); ctx.quadraticCurveTo(px + 40, py + 52, px + 10, py + 58); ctx.fill();
            if (s0 > 0.45) {
              ctx.fillStyle = 'rgba(58,82,66,0.65)'; ctx.beginPath(); ctx.moveTo(cx, py + 16); ctx.lineTo(cx + 15, py + 48); ctx.lineTo(cx - 15, py + 48); ctx.closePath(); ctx.fill();
              ctx.fillStyle = 'rgba(245,250,252,0.85)'; ctx.beginPath(); ctx.moveTo(cx, py + 16); ctx.lineTo(cx + 6, py + 30); ctx.lineTo(cx - 6, py + 30); ctx.closePath(); ctx.fill();
            }
          } else if (env === 'typhoon') {
            ctx.fillStyle = 'rgba(58,78,70,0.5)'; ctx.beginPath(); ctx.moveTo(cx, py + 18); ctx.lineTo(cx + 18, py + 52); ctx.lineTo(cx - 18, py + 52); ctx.closePath(); ctx.fill();
            ctx.strokeStyle = 'rgba(70,50,32,0.45)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx - 22, py + 56); ctx.lineTo(cx - 6, py + 40); ctx.lineTo(cx + 12, py + 58); ctx.stroke();
          } else if (env === 'jungle_mud') {
            if (s0 > 0.3) {
              ctx.fillStyle = 'rgba(56,88,54,0.58)'; ctx.beginPath(); ctx.arc(cx - 8, cy + 2, 23, 0, Math.PI * 2); ctx.arc(cx + 15, cy + 8, 19, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = 'rgba(30,58,36,0.35)'; ctx.beginPath(); ctx.arc(cx - 4, cy + 4, 16, 0, Math.PI * 2); ctx.fill();
              ctx.strokeStyle = 'rgba(70,96,52,0.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx - 18, cy - 18); ctx.lineTo(cx - 14, cy - 28); ctx.stroke();
            } else {
              ctx.strokeStyle = 'rgba(70,96,52,0.55)'; ctx.lineWidth = 2;
              ctx.beginPath(); ctx.moveTo(px + 16, py + 58); ctx.lineTo(px + 32, py + 34); ctx.moveTo(px + 46, py + 58); ctx.lineTo(px + 58, py + 36); ctx.stroke();
            }
          } else if (env === 'feigned_retreat') {
            ctx.fillStyle = 'rgba(120,96,64,0.38)'; ctx.beginPath(); ctx.moveTo(px + 8, py + 62); ctx.lineTo(px + 30 + s0 * 10, py + 18 + s0 * 12); ctx.lineTo(px + 54, py + 62); ctx.closePath(); ctx.fill();
            ctx.fillStyle = 'rgba(210,186,142,0.5)'; ctx.beginPath(); ctx.moveTo(px + 30 + s0 * 10, py + 18 + s0 * 12); ctx.lineTo(px + 42, py + 48); ctx.lineTo(px + 24, py + 50); ctx.closePath(); ctx.fill();
            ctx.strokeStyle = 'rgba(90,68,40,0.35)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(px + 58, py + 60); ctx.lineTo(px + 70, py + 42); ctx.stroke();
          } else {
            // 苍狼原：草簇与丘陵
            ctx.strokeStyle = 'rgba(118,132,82,0.50)'; ctx.lineWidth = 1.8;
            for (let k = 0; k < 3; k++) { const gx = px + 16 + k * 18 + s0 * 12, gy = py + 58; ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx - 4, gy - 12 - k * 2); ctx.moveTo(gx, gy); ctx.lineTo(gx + 4, gy - 10); ctx.stroke(); }
            if (s0 > 0.62) { ctx.strokeStyle = 'rgba(140,114,74,0.32)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px + 8, py + 22); ctx.quadraticCurveTo(px + 36, py + 6, px + 66, py + 22); ctx.stroke(); }
          }
        } else if (ch === 'W') {
          if (env === 'ice_river') {
            ctx.fillStyle = e.iceFrozen ? '#9CC9DD' : '#4A748A';
            ctx.fillRect(px, py, ts, th);
            if (e.iceFrozen) {
              ctx.fillStyle = 'rgba(235,248,255,0.65)';
              ctx.beginPath(); ctx.moveTo(px + 8 + s0 * 6, py + 20); ctx.lineTo(px + 42, py + 10); ctx.lineTo(px + 66, py + 30); ctx.lineTo(px + 30, py + 44); ctx.closePath(); ctx.fill();
              ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(px + 14, py + 32); ctx.lineTo(px + 48, py + 22); ctx.moveTo(px + 36, py + 38); ctx.lineTo(px + 58, py + 52); ctx.stroke();
            } else {
              ctx.strokeStyle = 'rgba(255,255,255,0.34)'; ctx.lineWidth = 1.6;
              ctx.beginPath(); ctx.moveTo(px + 8, py + 26); ctx.quadraticCurveTo(px + 40, py + 16, px + 68, py + 30); ctx.moveTo(px + 14, py + 52); ctx.quadraticCurveTo(px + 42, py + 44, px + 66, py + 56); ctx.stroke();
              ctx.fillStyle = 'rgba(210,238,248,0.55)'; ctx.beginPath(); ctx.moveTo(px + 14, py + 44); ctx.lineTo(px + 28, py + 36); ctx.lineTo(px + 36, py + 46); ctx.closePath(); ctx.fill();
            }
          } else if (env === 'typhoon') {
            const wg = ctx.createLinearGradient(px, py, px, py + th);
            wg.addColorStop(0, '#3b6f86'); wg.addColorStop(1, '#234b5e');
            ctx.fillStyle = wg; ctx.fillRect(px, py, ts, th);
            ctx.strokeStyle = 'rgba(255,255,255,0.34)'; ctx.lineWidth = 1.5;
            for (let k = 0; k < 2; k++) {
              const yy = py + 24 + k * 28 + ((x + y) % 2) * 5;
              ctx.beginPath(); ctx.moveTo(px + 8 + Math.abs((y + k) % 3) * 5, yy); ctx.quadraticCurveTo(px + ts / 2, yy - 7, px + ts - 8, yy + 2); ctx.stroke();
            }
            ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.ellipse(px + 20 + s0 * 30, py + 16, 6, 2, 0, 0, Math.PI * 2); ctx.fill();
            // 海面巨帆（装饰）
            if ((x === 5 || x === 6) && y <= 1) {
              const bx = 5 * ts + ts / 2, byy = th * 1.05;
              ctx.fillStyle = '#5a3a22'; ctx.beginPath(); ctx.moveTo(bx - 48, byy); ctx.lineTo(bx + 44, byy); ctx.lineTo(bx + 32, byy + 18); ctx.lineTo(bx - 36, byy + 18); ctx.closePath(); ctx.fill();
              ctx.strokeStyle = '#3a2414'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(bx, byy); ctx.lineTo(bx, byy - 78); ctx.stroke();
              ctx.fillStyle = 'rgba(246,236,212,0.92)'; ctx.beginPath(); ctx.moveTo(bx + 3, byy - 76); ctx.lineTo(bx + 42, byy - 20); ctx.lineTo(bx + 3, byy - 14); ctx.closePath(); ctx.fill();
              ctx.fillStyle = 'rgba(196,62,43,0.9)'; ctx.beginPath(); ctx.moveTo(bx - 3, byy - 66); ctx.lineTo(bx - 34, byy - 22); ctx.lineTo(bx - 3, byy - 16); ctx.closePath(); ctx.fill();
            }
          } else if (env === 'siege_wall') {
            ctx.fillStyle = env === 'siege_wall' ? '#4A748A' : '#5B8294'; ctx.fillRect(px, py, ts, th);
            ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.moveTo(px + 8, py + 34); ctx.quadraticCurveTo(px + 40, py + 22, px + 68, py + 36); ctx.stroke();
          } else {
            ctx.fillStyle = '#5b7f68'; ctx.fillRect(px, py, ts, th);
            ctx.fillStyle = 'rgba(123,201,110,0.38)'; ctx.beginPath(); ctx.ellipse(px + 24 + s0 * 20, py + 32 + s0 * 14, 13, 8, 0.4, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(px + 10, py + 54); ctx.lineTo(px + ts - 10, py + 54); ctx.stroke();
          }
        } else if (ch === '=') {
          if (env === 'ice_river') {
            if (e.iceFrozen) {
              const ig = ctx.createLinearGradient(px, py, px + ts, py + th);
              ig.addColorStop(0, '#D6F1FB'); ig.addColorStop(1, '#8EC4D8');
              ctx.fillStyle = ig; ctx.fillRect(px + 3, py + 3, ts - 6, th - 6);
              ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 2.4; ctx.strokeRect(px + 4, py + 4, ts - 8, th - 8);
              ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.8;
              ctx.beginPath(); ctx.moveTo(px + 14, py + 16); ctx.lineTo(px + 42, py + 38); ctx.lineTo(px + 64, py + 58); ctx.moveTo(px + 54, py + 14); ctx.lineTo(px + 28, py + 40); ctx.stroke();
              ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.beginPath(); ctx.moveTo(px + 12, py + 14); ctx.lineTo(px + 26, py + 8); ctx.lineTo(px + 34, py + 20); ctx.closePath(); ctx.fill();
            } else {
              ctx.fillStyle = '#436a80'; ctx.fillRect(px + 5, py + 5, ts - 10, th - 10);
              ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(px + 12, py + 24); ctx.lineTo(px + 38, py + 40); ctx.lineTo(px + 62, py + 56); ctx.moveTo(px + 58, py + 18); ctx.lineTo(px + 26, py + 40); ctx.stroke();
              ctx.fillStyle = 'rgba(200,235,248,0.6)'; ctx.beginPath(); ctx.moveTo(px + 12, py + 48); ctx.lineTo(px + 26, py + 38); ctx.lineTo(px + 32, py + 50); ctx.closePath(); ctx.fill();
            }
          } else {
            if (e.wallIntact) {
              ctx.fillStyle = '#8f806b'; ctx.fillRect(px + 1, py + 1, ts - 2, th - 2);
              ctx.strokeStyle = '#5a4f42'; ctx.lineWidth = 2;
              ctx.beginPath(); ctx.moveTo(px + 2, py + 16); ctx.lineTo(px + ts - 2, py + 16); ctx.stroke();
              for (let k = 0; k < 2; k++) {
                ctx.strokeRect(px + 4 + k * 36, py + 4, 34, 12);
                ctx.strokeRect(px + 20 + k * 20, py + 20, 34, 20);
                ctx.strokeRect(px + 4 + k * 36, py + 42, 34, 16);
                ctx.strokeRect(px + 20 + k * 20, py + 60, 34, 12);
              }
              ctx.fillStyle = 'rgba(242,193,78,0.45)'; ctx.fillRect(px + 1, py + 1, ts - 2, 4);
              ctx.fillStyle = 'rgba(43,33,24,0.35)'; ctx.fillRect(px + 1, py + th - 5, ts - 2, 5);
            } else {
              ctx.fillStyle = '#6f665b'; ctx.fillRect(px + 4, py + 8, ts - 8, th - 14);
              ctx.fillStyle = '#4f473e';
              for (let k = 0; k < 6; k++) { const sx = px + 10 + (k * 23) % 54, sy = py + (k * 17) % 52 + 10; ctx.fillRect(sx, sy, 10 + (k % 3) * 4, 7); }
              ctx.strokeStyle = '#3a332b'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px + 14, py + 14); ctx.lineTo(px + 38, py + 42); ctx.lineTo(px + 60, py + 30); ctx.stroke();
              ctx.fillStyle = 'rgba(190,160,110,0.35)'; ctx.beginPath(); ctx.ellipse(px + ts / 2, py + 66, 28, 8, 0, 0, Math.PI * 2); ctx.fill();
            }
          }
        } else if (ch === '.' || ch === 'S' || ch === 'E') {
          // 夯土驰道底
          const rg = ctx.createLinearGradient(px, py, px, py + th);
          rg.addColorStop(0, ch === 'E' ? '#d9bc86' : '#d2b88b'); rg.addColorStop(1, '#c2a273');
          ctx.fillStyle = rg;
          ctx.beginPath(); ctx.arc(cx, cy, ts * 0.44, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = 'rgba(120,92,58,0.55)'; ctx.lineWidth = 1.8;
          ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.arc(cx, cy, ts * 0.42, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
          if (ch === 'S') {
            ctx.fillStyle = '#B03A2E'; ctx.beginPath(); ctx.arc(cx, cy + 2, ts * 0.28, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#FFE9B8'; ctx.lineWidth = 2.5; ctx.stroke();
            ctx.strokeStyle = '#F8ECD6'; ctx.lineWidth = 4; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(cx - 9, cy + 2); ctx.lineTo(cx + 7, cy + 2); ctx.moveTo(cx + 1, cy - 7); ctx.lineTo(cx + 9, cy + 2); ctx.lineTo(cx + 1, cy + 11); ctx.stroke();
          } else if (ch === 'E') {
            ctx.fillStyle = 'rgba(242,193,78,0.30)'; ctx.beginPath(); ctx.arc(cx, cy, ts * 0.42, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#8C2D2D'; ctx.beginPath(); ctx.moveTo(px + 13, py + 62); ctx.lineTo(cx, py + 16); ctx.lineTo(px + ts - 13, py + 62); ctx.closePath(); ctx.fill();
            ctx.strokeStyle = '#F2C14E'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(px + 13, py + 62); ctx.lineTo(cx, py + 16); ctx.lineTo(px + ts - 13, py + 62); ctx.stroke();
            ctx.fillStyle = '#F2C14E'; ctx.beginPath(); ctx.moveTo(cx, py + 8); ctx.lineTo(cx + 12, py + 20); ctx.lineTo(cx - 12, py + 20); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#3a2414'; ctx.fillRect(cx - 5, py + 44, 10, 18);
            ctx.fillStyle = '#FFE9B8'; ctx.font = 'bold 15px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('帐', cx, py + 59);
          }
        } else if (ch === 'T' || ch === 'H' || ch === 'M' || ch === 'B') {
          this.drawSlotEmblem(ctx, cx, cy, ts, ch);
        }
      }
    }

    // ---- 路线箭头与高亮（可读性） ----
    const routes = [];
    if (e.mapId === 'map_kamikaze') {
      const g1 = e.getRoute(1, false, e.iceFrozen);
      const w1 = e.getRoute(0, true, false);
      if (g1) routes.push({ r: g1, color: '#9a2f22' });
      if (w1) routes.push({ r: w1, color: '#1f6f8c' });
    } else {
      for (let si = 0; si < e.map.starts.length; si++) {
        const r = e.getRoute(si, false, e.iceFrozen);
        if (r) routes.push({ r, color: '#9a2f22' });
      }
    }
    for (const rr of routes) {
      const route = rr.r.route;
      ctx.strokeStyle = rr.color; ctx.globalAlpha = 0.26; ctx.lineWidth = 3; ctx.setLineDash([8, 9]);
      ctx.beginPath();
      route.forEach((p, i) => { const x = p[0] * ts + ts / 2, y = p[1] * th + th / 2; if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
      ctx.stroke(); ctx.setLineDash([]);
      ctx.globalAlpha = 1;
      for (let i = 2; i < route.length - 1; i += 4) {
        const a = route[i], b = route[Math.min(route.length - 1, i + 1)];
        const x = a[0] * ts + ts / 2, y = a[1] * th + th / 2;
        const ang = Math.atan2((b[1] - a[1]) * th, (b[0] - a[0]) * ts);
        ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
        ctx.fillStyle = rr.color; ctx.globalAlpha = 0.82;
        ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(-6, -6.5); ctx.lineTo(-2.5, 0); ctx.lineTo(-6, 6.5); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
    }

    // 边框、标题与罗盘
    ctx.strokeStyle = '#8C724A'; ctx.lineWidth = 6; ctx.strokeRect(3, 3, CW - 6, CH - 6);
    ctx.strokeStyle = '#C43E2B'; ctx.lineWidth = 1.5; ctx.strokeRect(12, 12, CW - 24, CH - 24);
    ctx.fillStyle = 'rgba(43,33,24,0.72)'; ctx.font = 'bold 23px serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(e.isEndless ? '无尽试炼' : DisplayName('node_' + String(e.nodeId).padStart(2, '0')), 26, 36);
    const envInfo = ENV_INFO[env] || ENV_INFO.clear;
    ctx.font = '600 15px sans-serif'; ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(60,44,28,0.72)';
    ctx.fillText((envInfo.icon || '') + ' ' + envInfo.name, CW - 26, 34);
    ctx.globalAlpha = 0.5; ctx.lineWidth = 1.5; ctx.strokeStyle = '#8C724A';
    ctx.beginPath(); ctx.arc(CW - 46, CH - 44, 22, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(CW - 46, CH - 72); ctx.lineTo(CW - 46, CH - 16); ctx.moveTo(CW - 72, CH - 44); ctx.lineTo(CW - 20, CH - 44); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(CW - 46, CH - 72); ctx.lineTo(CW - 52, CH - 58); ctx.lineTo(CW - 40, CH - 58); ctx.closePath(); ctx.fillStyle = '#C43E2B'; ctx.fill();
    ctx.globalAlpha = 1;
    this.boardTex.needsUpdate = true;
  }

  drawSlotEmblem(ctx, cx, cy, ts, ch) {
    ctx.save();
    if (ch === 'T') {
      const g = ctx.createRadialGradient(cx - 8, cy - 8, 4, cx, cy, ts * 0.36);
      g.addColorStop(0, '#f7ecd4'); g.addColorStop(1, '#b99b6c');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, ts * 0.33, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#7a6038'; ctx.lineWidth = 2.2; ctx.stroke();
      ctx.strokeStyle = 'rgba(122,96,56,0.55)'; ctx.lineWidth = 1.4;
      for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * ts * 0.24, cy + Math.sin(a) * ts * 0.24); ctx.lineTo(cx + Math.cos(a) * ts * 0.33, cy + Math.sin(a) * ts * 0.33); ctx.stroke(); }
      // 弓与箭纹章
      ctx.strokeStyle = '#4a3620'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx - 2, cy, ts * 0.17, -1.15, 1.15); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - 8, cy - ts * 0.14); ctx.lineTo(cx + ts * 0.18, cy); ctx.moveTo(cx - 8, cy + ts * 0.14); ctx.lineTo(cx + ts * 0.18, cy); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - ts * 0.12, cy); ctx.lineTo(cx + ts * 0.2, cy); ctx.stroke();
    } else if (ch === 'H') {
      const g = ctx.createLinearGradient(cx - 20, cy - 20, cx + 20, cy + 20);
      g.addColorStop(0, '#ffe9a8'); g.addColorStop(1, '#c9972e');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(cx, cy - ts * 0.38); ctx.lineTo(cx + ts * 0.38, cy); ctx.lineTo(cx, cy + ts * 0.38); ctx.lineTo(cx - ts * 0.38, cy); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#7c5a18'; ctx.lineWidth = 2.2; ctx.stroke();
      ctx.strokeStyle = 'rgba(124,90,24,0.55)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(cx, cy - ts * 0.27); ctx.lineTo(cx + ts * 0.27, cy); ctx.lineTo(cx, cy + ts * 0.27); ctx.lineTo(cx - ts * 0.27, cy); ctx.closePath(); ctx.stroke();
      ctx.strokeStyle = '#5a3f12'; ctx.lineWidth = 2.2;
      for (let k = 0; k < 2; k++) { ctx.beginPath(); ctx.moveTo(cx - ts * 0.13, cy + 3 + k * 7); ctx.lineTo(cx, cy - 6 + k * 7); ctx.lineTo(cx + ts * 0.13, cy + 3 + k * 7); ctx.stroke(); }
    } else if (ch === 'M') {
      const g = ctx.createRadialGradient(cx - 6, cy - 6, 3, cx, cy, ts * 0.36);
      g.addColorStop(0, '#9fe0c8'); g.addColorStop(1, '#2d8a6e');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, cy, ts * 0.36, ts * 0.29, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#164d3c'; ctx.lineWidth = 2.2; ctx.stroke();
      ctx.strokeStyle = '#f4ffe9'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.arc(cx, cy - ts * 0.02, ts * 0.15, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
      ctx.fillStyle = '#f4ffe9'; for (const dx of [-0.16, 0, 0.16]) { ctx.beginPath(); ctx.arc(cx + dx * ts, cy + ts * 0.18, 2.6, 0, Math.PI * 2); ctx.fill(); }
    } else if (ch === 'B') {
      ctx.fillStyle = '#8a6645'; ctx.fillRect(cx - ts * 0.31, cy - ts * 0.31, ts * 0.62, ts * 0.62);
      ctx.strokeStyle = '#4c331e'; ctx.lineWidth = 2; ctx.strokeRect(cx - ts * 0.31, cy - ts * 0.31, ts * 0.62, ts * 0.62);
      ctx.strokeStyle = 'rgba(76,51,30,0.65)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(cx - ts * 0.31, cy); ctx.lineTo(cx + ts * 0.31, cy); ctx.moveTo(cx, cy - ts * 0.31); ctx.lineTo(cx, cy); ctx.stroke();
      // 烽火盆
      ctx.fillStyle = '#3a2414'; ctx.beginPath(); ctx.moveTo(cx - 11, cy + 2); ctx.lineTo(cx + 11, cy + 2); ctx.lineTo(cx + 7, cy + 14); ctx.lineTo(cx - 7, cy + 14); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#FF9F1C'; ctx.beginPath(); ctx.moveTo(cx, cy - 16); ctx.quadraticCurveTo(cx + 10, cy - 4, cx + 4, cy + 1); ctx.lineTo(cx - 4, cy + 1); ctx.quadraticCurveTo(cx - 10, cy - 4, cx, cy - 16); ctx.fill();
      ctx.fillStyle = '#FFD166'; ctx.beginPath(); ctx.moveTo(cx, cy - 8); ctx.quadraticCurveTo(cx + 4, cy - 2, cx + 2, cy + 1); ctx.lineTo(cx - 2, cy + 1); ctx.closePath(); ctx.fill();
    }
    // 角落保留极小类型标记，便于识别（不再是唯一标记）
    ctx.fillStyle = 'rgba(43,33,24,0.55)'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
    ctx.fillText(ch, cx + ts * 0.42, cy + ts * 0.42);
    ctx.restore();
  }

  // ---------- view management ----------
  towerKey(t) {
    if (t.baseId === 'beacon_tower' || t.baseId === 'rum_vassal_camp') return t.baseId + '_' + t.level;
    let id = t.baseId;
    if (t.level >= 4 && t.branch) {
      const cfg = CFG.towers.find(x => x.id === t.baseId);
      if (cfg && cfg.branches[t.branch]) id = cfg.branches[t.branch].id;
    }
    return id + '_' + t.level;
  }
  createTowerView(t) {
    const grp = new THREE.Group();
    grp.position.set(t.x + 0.5, 0, t.y + 0.5);
    const spec = this.engine.getTowerSpec(t);
    const faction = spec.faction || (CFG.towers.find(x => x.id === t.baseId) || {}).faction || (t.baseId === 'beacon_tower' ? 'special' : 'rum');
    const fcol = FACTION_COLORS[faction] || 0x7E5A3C;
    // 珐琅底座 + 铜环（接地阴影改由 2D 叠层绘制，节省 WebGL draw call）
    const base = new THREE.Mesh(this.geo.baseCyl, new THREE.MeshBasicMaterial({ color: fcol }));
    base.position.y = 0.09; grp.add(base);
    const ring = new THREE.Mesh(this.ringGeo, new THREE.MeshBasicMaterial({ color: t.level >= 4 ? 0xF2C14E : 0xD9C398, transparent: true, opacity: 0.82 }));
    ring.position.y = 0.21; grp.add(ring); grp.userData.bodyRing = ring;
    // 选中/悬停光环（默认隐藏）
    const selRing = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.035, 8, 36), new THREE.MeshBasicMaterial({ color: 0xFFE08A, transparent: true, opacity: 0.95 }));
    selRing.rotation.x = Math.PI / 2; selRing.position.y = 0.24; selRing.visible = false; grp.add(selRing);
    const url = towerArtUrl(t.baseId, t.level, t.branch);
    const sp = this.makeSprite(url, 1.18, 1.18);
    sp.position.y = 0.82;
    sp.userData.isArt = true;
    grp.add(sp);
    grp.userData.art = sp;
    grp.userData.artBaseY = 0.82;
    grp.userData.selRing = selRing;
    grp.userData.phase = (parseInt(t.uid.replace(/\D/g, '') || '1', 10) % 17) * 0.37;
    // 尝试 GLB（精确匹配分支塔 assetId + level；失败保留原画 Sprite）
    const cfgT = CFG.towers.find(x => x.id === t.baseId);
    const baseAsset = (cfgT && t.level >= 4 && t.branch) ? cfgT.branches[t.branch].id : t.baseId;
    this.glb.get('tower', baseAsset, t.level, null, t.baseId).then(model => {
      if (model && grp.parent) {
        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        const sc = 1.24 / maxDim;
        model.scale.setScalar(sc);
        const modelBaseY = 0.22 - box.min.y * sc;
        model.position.y = modelBaseY;
        model.rotation.y = -0.38;
        sp.visible = false;
        grp.userData.model = model; grp.userData.modelBaseY = modelBaseY;
        grp.add(model);
        grp.userData.glb = true;
      }
    }).catch(() => {});
    grp.userData.key = this.towerKey(t);
    grp.userData.age = 0;
    grp.userData.recoil = 0;
    grp.userData.flash = 0;
    this.scene.add(grp);
    return grp;
  }

  createEnemyView(e) {
    const grp = new THREE.Group();
    grp.position.set(e.x, 0, e.y);
    let url, sw, sh, y;
    const isGiant = e.tags.includes('giant_beast');
    if (e.isBoss) {
      const baseId = e.defId;
      url = bossArtUrl(e.defId === 'boss_viet_java_tran' || e.defId === 'boss_viet_java_raden' ? e.defId : e.baseDef.id === 'boss_viet_java' ? baseId : e.baseDef.id, e.phase);
      sw = 1.62; sh = 1.62; y = 0.86;
    } else {
      url = enemyArtUrl(e.defId);
      sw = isGiant ? 1.0 : 0.68; sh = isGiant ? 1.0 : 0.68; y = isGiant ? 0.52 : 0.38;
    }
    let bossRing = null;
    if (e.isBoss) {
      bossRing = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.045, 8, 32), new THREE.MeshBasicMaterial({ color: 0xD94E2A, transparent: true, opacity: 0.85 }));
      bossRing.rotation.x = Math.PI / 2; bossRing.position.y = 0.14; bossRing.scale.set(1.55, 1.55, 1.55); grp.add(bossRing);
    }
    const sp = this.makeSprite(url, sw, sh);
    sp.position.y = y;
    sp.userData.artUrl = url;
    grp.add(sp);
    grp.userData.sprite = sp;
    grp.userData.bossRing = bossRing;
    grp.userData.sw = sw; grp.userData.sh = sh; grp.userData.y = y;
    grp.userData.url = url;
    grp.userData.baseY = y;
    grp.userData.age = 0;
    grp.userData.phase = (parseInt(e.uid.replace(/\D/g, '') || '1', 10) % 13) * 0.41;
    grp.userData.lastPhase = e.phase || 1;
    grp.userData.phaseFlash = 0;
    // GLB 接入
    if (e.isBoss) {
      this.requestBossGlb(grp, e, sp);
    } else {
      this.glb.get('enemy', e.defId, null, null).then(model => {
        if (model && grp.parent) {
          const box = new THREE.Box3().setFromObject(model);
          const size = box.getSize(new THREE.Vector3());
          const sc = (isGiant ? 1.18 : 0.82) / (Math.max(size.x, size.y, size.z) || 1);
          const mBaseY = 0.08 - box.min.y * sc;
          model.scale.setScalar(sc); model.position.y = mBaseY;
          model.rotation.y = -0.55;
          sp.visible = false; grp.add(model); grp.userData.model = model; grp.userData.modelBaseY = mBaseY; grp.userData.glb = true;
        }
      }).catch(() => {});
    }
    this.scene.add(grp);
    return grp;
  }

  requestBossGlb(grp, e, sp) {
    const bossBase = (e.defId === 'boss_viet_java_tran' || e.defId === 'boss_viet_java_raden') ? e.defId : e.baseDef.id;
    const phase = e.phase || 1;
    if (grp.userData.loadingPhase === phase) return;
    grp.userData.loadingPhase = phase;
    this.glb.get('boss', bossBase, null, phase).then(model => {
      if (!model) return;
      if (grp.userData.glbModel) grp.remove(grp.userData.glbModel);
      const box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(new THREE.Vector3());
      const sc = 1.84 / (Math.max(size.x, size.y, size.z) || 1);
      const bBaseY = 0.18 - box.min.y * sc;
      model.scale.setScalar(sc); model.position.y = bBaseY;
      model.rotation.y = -0.55;
      grp.userData.modelBaseY = bBaseY;
      grp.userData.glbModel = model; grp.userData.glbPhase = phase; grp.userData.glb = true; grp.userData.loadingPhase = 0;
      sp.visible = false; grp.add(model);
    }).catch(() => { grp.userData.loadingPhase = 0; });
  }

  setupHeroViews() {
    for (const h of this.engine.heroes) {
      const grp = new THREE.Group();
      const sp = this.makeSprite(heroPieceUrl(h.heroId), 0.62, 0.62);
      sp.position.y = 1.72;
      grp.add(sp);
      const ring = new THREE.Mesh(this.ringGeo, new THREE.MeshBasicMaterial({ color: h.heroId === 'hero_genghis' ? 0xF2C14E : 0x8A99A8, transparent: true, opacity: 0.85 }));
      ring.scale.set(0.6, 0.6, 0.6); ring.position.y = 1.36; grp.add(ring);
      grp.userData.heroRing = ring;
      grp.userData.age = 0;
      grp.userData.phase = grp.userData.phase || 0;
      grp.visible = false;
      this.glb.get('hero', h.heroId, 1, null).then(model => {
        if (model && grp.parent) {
          const box = new THREE.Box3().setFromObject(model);
          const size = box.getSize(new THREE.Vector3());
          const sc = 0.78 / (size.y || 1);
          model.scale.setScalar(sc);
          const hBaseY = 1.05 - box.min.y * sc;
          model.position.y = hBaseY;
          model.rotation.y = -0.4;
          sp.visible = false;
          grp.add(model);
          grp.userData.model = model; grp.userData.modelScale = sc; grp.userData.modelBaseY = hBaseY;
          grp.userData.glb = true;
        }
      }).catch(() => {});
      this.scene.add(grp);
      this.heroViews.set(h.heroId, grp);
    }
  }

  syncObjects() {
    const e = this.engine;
    const adt = this._animDt || 0;
    const at = this.animTime;
    this.drawBoard();
    // ---- 防御塔 ----
    const seenT = new Set();
    for (const t of e.towers) {
      if (t.dead) continue;
      seenT.add(t.uid);
      let v = this.towerViews.get(t.uid);
      const key = this.towerKey(t);
      if (!v || v.userData.key !== key || v.userData.x !== t.x || v.userData.y !== t.y) {
        if (v) this.scene.remove(v);
        v = this.createTowerView(t);
        v.userData.x = t.x; v.userData.y = t.y;
        this.towerViews.set(t.uid, v);
      }
      v.position.set(t.x + 0.5, 0, t.y + 0.5);
      v.visible = true;
      v.userData.age += adt;
      const age = v.userData.age;
      v.userData.recoil = Math.max(0, (v.userData.recoil || 0) - adt * 6.5);
      v.userData.flash = Math.max(0, (v.userData.flash || 0) - adt * 2.6);
      const recoil = v.userData.recoil;
      const flash = v.userData.flash;
      const ph = v.userData.phase || 0;
      const isSel = t.uid === this.selectedUid;
      // 入场弹跳（0.45s）→ 轻微呼吸；选中 1.08；攻击后坐 0.9；受击/升级闪动
      const ent = age < 0.45 ? 0.55 + 0.55 * Math.sin(Math.min(1, age / 0.45) * Math.PI * 0.62) : 1;
      const idle = 1 + Math.sin(at * 2.0 + ph) * 0.018;
      const sc = ent * idle * (isSel ? 1.09 : 1) * (1 - recoil * 0.07) * (1 + flash * 0.07);
      v.scale.setScalar(sc);
      const sp = v.userData.art;
      if (sp) {
        sp.position.y = v.userData.artBaseY + Math.sin(at * 2.4 + ph) * 0.022 + recoil * 0.05;
        sp.material.opacity = t.frozen > 0 ? 0.42 : 1;
        if (t.frozen > 0) sp.material.color.setRGB(0.72, 0.9, 1.08);
        else if (flash > 0.05) sp.material.color.setRGB(1 + flash * 0.35, 1 + flash * 0.28, 1 + flash * 0.15);
        else sp.material.color.setRGB(1, 1, 1);
      }
      if (v.userData.model) {
        v.userData.model.position.y = (v.userData.modelBaseY || 0.22) + Math.sin(at * 2.4 + ph) * 0.022 + recoil * 0.05;
      }
      const sr = v.userData.selRing;
      if (sr) {
        sr.visible = isSel;
        if (isSel) { sr.rotation.z = at * 1.6; const p = 0.9 + 0.12 * Math.sin(at * 5); sr.scale.setScalar(p); sr.material.opacity = 0.65 + 0.3 * Math.sin(at * 5); }
      }
      const bodyRing = v.userData.bodyRing;
      if (bodyRing && bodyRing.material) bodyRing.material.opacity = t.frozen > 0 ? 0.35 : (0.72 + 0.18 * Math.sin(at * 2.4 + ph));
    }
    for (const [uid, v] of this.towerViews) if (!seenT.has(uid)) { this.scene.remove(v); this.towerViews.delete(uid); }
    // ---- 英雄驻守棋子 ----
    for (const [hid, v] of this.heroViews) {
      const h = e.heroes.find(x => x.heroId === hid);
      const t = h && h.towerUid ? e.towerMap[h.towerUid] : null;
      if (t && !t.dead) {
        v.visible = true;
        v.userData.age += adt;
        const hx = t.x + 0.5, hz = t.y + 0.5;
        if (v.userData.glb) v.position.set(hx, 0, hz);
        else v.position.set(hx + 0.28, 0, hz - 0.24);
        const sp = v.children[0];
        const ready = h.cd <= 0;
        const bob = Math.sin(at * 2.8 + hx * 3 + hz) * 0.028;
        const ent = v.userData.age < 0.35 ? 0.6 + 0.4 * Math.min(1, v.userData.age / 0.35) : 1;
        const pulse = ready ? 1 + 0.06 * Math.sin(at * 6) : 1;
        const s0 = (ent * pulse);
        if (sp && sp.material) {
          sp.position.y = 1.72 + bob;
          sp.material.opacity = ready ? 1 : 0.86;
          sp.scale.set(0.62 * s0, 0.62 * s0, 1);
        }
        if (v.userData.model) {
          v.userData.model.position.y = (v.userData.modelBaseY || 1.05) + bob;
          v.userData.model.scale.setScalar((v.userData.modelScale || 1) * s0);
        }
        const hr = v.userData.heroRing;
        if (hr) { hr.rotation.z = at * (ready ? 2.2 : 0.6); hr.material.opacity = ready ? 0.85 : 0.35; const rs = (0.58 + (ready ? 0.12 * Math.sin(at * 6) : 0)) * 1; hr.scale.set(rs, rs, rs); }
      } else v.visible = false;
    }
    // ---- 敌军 / 首领 ----
    const seenE = new Set();
    for (const en of e.enemies) {
      if (!en.alive) continue;
      seenE.add(en.uid);
      let v = this.enemyViews.get(en.uid);
      if (!v) { v = this.createEnemyView(en); this.enemyViews.set(en.uid, v); }
      v.userData.age += adt;
      // 受击后坐 + 闪白
      if (en.hitFlash > 0 && !(v.userData.prevHit > 0)) {
        const ang = (parseInt(en.uid.replace(/\D/g, '') || '1', 10) % 7) / 7 * Math.PI * 2;
        const force = en.isBoss ? 0.035 : (en.tags.includes('giant_beast') ? 0.05 : 0.075);
        v.userData.kickX = Math.cos(ang) * force; v.userData.kickZ = Math.sin(ang) * force;
      }
      v.userData.prevHit = en.hitFlash;
      v.userData.kickX = (v.userData.kickX || 0) * Math.max(0, 1 - adt * 11);
      v.userData.kickZ = (v.userData.kickZ || 0) * Math.max(0, 1 - adt * 11);
      v.position.set(en.x + (v.userData.kickX || 0), 0, en.y + (v.userData.kickZ || 0));
      const sp = v.userData.sprite;
      const isGiant = en.tags.includes('giant_beast');
      const ph = v.userData.phase || 0;
      // 阶段切换脉冲
      if (en.isBoss && v.userData.lastPhase !== en.phase) { v.userData.lastPhase = en.phase; v.userData.phaseFlash = 1; }
      v.userData.phaseFlash = Math.max(0, (v.userData.phaseFlash || 0) - adt * 2.2);
      const pf = v.userData.phaseFlash;
      const ent = v.userData.age < 0.32 ? 0.42 + 0.58 * Math.min(1, v.userData.age / 0.32) : 1;
      const bob = Math.sin(at * (en.isBoss ? 2.4 : 6.2) + ph) * (en.isBoss ? 0.035 : 0.028);
      const stunned = en.st && en.st.stun > 0;
      const hitPulse = en.hitFlash > 0 ? 1 + Math.min(0.16, en.hitFlash * 1.9) : 1;
      const scale = ent * hitPulse * (1 + pf * 0.18) * (en.isBoss ? 1 : 1);
      v.scale.set(scale, scale, scale);
      v.rotation.z = stunned ? Math.sin(at * 22) * 0.06 : (en.chargeT > 0 ? -0.12 : 0);
      if (en.isBoss) {
        const wantUrl = bossArtUrl(en.defId === 'boss_viet_java_tran' || en.defId === 'boss_viet_java_raden' ? en.defId : en.baseDef.id, en.phase);
        if (sp && sp.userData.artUrl !== wantUrl) {
          const tex = this.getTex(wantUrl);
          if (tex) { sp.material.map = tex; sp.userData.artUrl = wantUrl; sp.material.needsUpdate = true; }
          v.userData.artUrl = wantUrl;
        }
        if (v.userData.glb && v.userData.glbPhase !== en.phase) this.requestBossGlb(v, en, sp);
        if (v.userData.bossRing) {
          v.userData.bossRing.rotation.z = at * 0.8;
          const bs = 1.55 + 0.1 * Math.sin(at * 2.6) + pf * 0.5;
          v.userData.bossRing.scale.set(bs, bs, bs);
          v.userData.bossRing.material.opacity = 0.65 + 0.25 * Math.sin(at * 2.6) + pf * 0.3;
          v.userData.bossRing.material.color.setHex(pf > 0.2 ? 0xFFD166 : 0xD94E2A);
        }
      }
      if (sp) {
        const stealthed = e.isStealthed(en);
        sp.material.opacity = stealthed ? 0.42 : 1;
        if (en.hitFlash > 0) sp.material.color.setRGB(1.75, 1.62, 1.45);
        else if (v.userData.phaseFlash > 0.2) sp.material.color.setRGB(1.35, 1.25, 0.95);
        else sp.material.color.setRGB(1, 1, 1);
        sp.position.y = v.userData.baseY + bob;
        if (en.chargeT > 0) { sp.position.y += 0.04; }
      }
      if (v.userData.model) {
        v.userData.model.position.y = (v.userData.modelBaseY || (en.isBoss ? 0.18 : 0.08)) + bob;
      }
    }
    for (const [uid, v] of this.enemyViews) if (!seenE.has(uid)) { this.scene.remove(v); this.enemyViews.delete(uid); }
    // ---- 召唤物 ----
    const seenS = new Set();
    for (const s of e.summons) {
      if (!s.alive) continue;
      seenS.add(s.uid);
      let v = this.summonViews.get(s.uid);
      if (!v) {
        v = new THREE.Group();
        const col = s.defId === 'mahout_elephant' ? 0x8A6A3A : (s.defId === 'ram' ? 0x7E5A3C : (s.isRum ? 0x3C8C7E : 0x8A99A8));
        const body = new THREE.Mesh(this.geo.baseCone, new THREE.MeshBasicMaterial({ color: col }));
        body.position.y = 0.32; body.scale.set(1.15, 1.15, 1.15); v.add(body);
        const shieldRing = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.025, 6, 20), new THREE.MeshBasicMaterial({ color: 0x6EE7B7, transparent: true, opacity: 0.85 }));
        shieldRing.rotation.x = Math.PI / 2; shieldRing.position.y = 0.12; v.add(shieldRing);
        v.userData.ring = shieldRing; v.userData.age = 0;
        this.scene.add(v);
        this.summonViews.set(s.uid, v);
      }
      v.userData.age += adt;
      const ent = Math.min(1, v.userData.age / 0.22);
      v.scale.setScalar(0.5 + 0.5 * ent);
      v.position.set(s.x, 0, s.y + Math.sin(at * 5 + s.x) * 0.0);
      if (v.children[0]) v.children[0].position.y = 0.34 + Math.sin(at * 6 + s.x * 3) * 0.035;
      if (v.userData.ring) { v.userData.ring.visible = s.shield > 0; v.userData.ring.rotation.z = at * 2; }
    }
    for (const [uid, v] of this.summonViews) if (!seenS.has(uid)) { this.scene.remove(v); this.summonViews.delete(uid); }
    // ---- 诱饵虚影 ----
    const seenD = new Set();
    for (const d of e.decoys) {
      if (!d.alive) continue;
      seenD.add(d.uid);
      let v = this.decoyViews.get(d.uid);
      if (!v) {
        v = new THREE.Group();
        const tent = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.7, 8), new THREE.MeshBasicMaterial({ color: 0xF2C14E, transparent: true, opacity: 0.75 }));
        tent.position.y = 0.5; v.add(tent);
        const base = new THREE.Mesh(this.ringGeo, new THREE.MeshBasicMaterial({ color: 0xFFD166, transparent: true, opacity: 0.85 }));
        base.scale.set(1.6, 1.6, 1.6); base.position.y = 0.1; v.add(base);
        v.userData.age = 0;
        this.scene.add(v); this.decoyViews.set(d.uid, v);
      }
      v.userData.age += adt;
      v.position.set(d.x, 0, d.y);
      v.rotation.y = at * 0.7;
      v.children[0].position.y = 0.55 + Math.sin(at * 3) * 0.05;
      v.children[0].material.opacity = 0.62 + 0.22 * Math.sin(at * 5);
    }
    for (const [uid, v] of this.decoyViews) if (!seenD.has(uid)) { this.scene.remove(v); this.decoyViews.delete(uid); }
  }

  // ---------- effects ----------
  consumeEvents() {
    const e = this.engine;
    const evs = e.events;
    for (const ev of evs) {
      if (ev.seq == null || ev.seq <= (this.lastSeq || 0)) continue;
      this.lastSeq = ev.seq;
      this.handleEvent(ev);
    }
  }

  spawnParticles(x, y, z, count, color, opts = {}) {
    const lf = this.lowFx;
    const max = lf ? 70 : 230;
    const n = Math.max(1, Math.round(count * (lf ? 0.35 : 1)));
    for (let i = 0; i < n; i++) {
      while (this.particles.length >= max) this.particles.shift();
      const a = Math.random() * Math.PI * 2;
      const sp = (opts.speed || 1.4) * (0.35 + Math.random() * 0.85);
      this.particles.push({
        x: x + (Math.random() - 0.5) * (opts.spread || 0.15),
        y: y + (Math.random() - 0.5) * (opts.spread || 0.15),
        z: z + (Math.random() - 0.5) * 0.12,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        vz: (opts.up != null ? opts.up : 0.8) * (0.4 + Math.random() * 0.9),
        g: opts.gravity != null ? opts.gravity : 2.2,
        size: (opts.size || 3) * (0.6 + Math.random() * 0.8),
        color, t: 0, dur: (opts.life || 0.55) * (0.65 + Math.random() * 0.6),
        drag: opts.drag != null ? opts.drag : 2.0,
      });
    }
  }

  addGhost(url, x, y, size, isBoss, dur) {
    const tex = this.getTex(url);
    const ghost = { url, tex, x, y, size, boss: !!isBoss, t: 0, dur: dur || 0.48 };
    while (this.ghosts.length >= this.maxGhosts) this.ghosts.shift();
    this.ghosts.push(ghost);
  }

  addDamageNumber(ev, col) {
    const lf = this.lowFx;
    const isTiny = !!ev.tiny;
    const bucket = Math.floor(this.animTime / 0.25);
    const key = ev.uid ? ('u' + ev.uid) : ('p' + Math.round(ev.x * 2) + '_' + Math.round(ev.y * 2));
    const ex = this.numberMerge.get(key);
    if (ex && ex.bucket === bucket && this.numbers.includes(ex)) {
      ex.value += ev.dmg;
      ex.text = String(Math.round(ex.value));
      ex.t = Math.min(ex.t, 0.04);
      if (ev.crit) { ex.crit = true; ex.color = '#ffd166'; ex.size = Math.max(ex.size, isTiny ? 12 : 17); ex.priority = 3; }
      else if (ev.dmg >= 120) { ex.priority = Math.max(ex.priority, 3); ex.size = Math.max(ex.size, 14); }
      return;
    }
    // lowFx 减少普通/持续小字；暴击/高伤技能字始终保留
    if (lf && isTiny && Math.random() < 0.85) return;
    if (lf && !ev.crit && !isTiny && ev.dmg < 120 && Math.random() < 0.35) return;
    if (lf && isTiny && Math.random() < 0.5) return;
    while (this.numbers.length >= this.maxNumbers) {
      let idx = 0, lowest = 99;
      for (let i = 0; i < this.numbers.length; i++) if ((this.numbers[i].priority || 0) < lowest) { lowest = this.numbers[i].priority || 0; idx = i; }
      const rem = this.numbers.splice(idx, 1)[0];
      if (rem && rem.key) this.numberMerge.delete(rem.key);
    }
    let h = 2166136261;
    for (let i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    const dx = ((h % 5) - 2) * 0.11;
    const dz = (((h >>> 4) % 3) - 1) * 0.1;
    const crit = !!ev.crit;
    const high = ev.dmg >= 120;
    const n = {
      key, bucket, value: ev.dmg,
      x: ev.x + dx, y: ev.y + dz, z: isTiny ? 0.70 : 0.98,
      text: String(Math.round(ev.dmg)), t: 0, dur: isTiny ? 0.46 : 0.64,
      color: crit ? '#ffd166' : (high ? '#ffe6a8' : col),
      size: crit ? (isTiny ? 12 : 17) : (high ? 14 : (isTiny ? 9 : 12)),
      crit, priority: crit ? 3 : (high ? 3 : (isTiny ? 1 : 2)), tiny: isTiny,
    };
    this.numberMerge.set(key, n);
    this.numbers.push(n);
  }

  getPreviewImage(url) {
    let im = this._previewCache[url];
    if (!im) { im = new Image(); im.src = url; this._previewCache[url] = im; }
    return im;
  }

  pushBossHint(text, sub) {
    if (this.bossHintCount >= 2) return;
    this.bossHintCount++;
    this.bossHint = { text, sub: sub || '', t: 0, dur: 2.8 };
  }

  setBannerIfChanged(text, sub, kind, dur, key) {
    if (key && key === this._lastEnvBanner && (this.animTime - (this._lastEnvBannerAt || 0)) < 1.6) return;
    if (key) { this._lastEnvBanner = key; this._lastEnvBannerAt = this.animTime; }
    this.banner = { text, sub: sub || '', t: 0, dur: dur || 1.3, kind: kind || 'info' };
  }

  handleEvent(ev) {
    const e = this.engine;
    if (ev.type === 'shot') {
      const dur = ev.delay ? ev.delay + 0.16 : (ev.attackType === 'chain_arc' ? 0.26 : (ev.attackType === 'pierce_line' ? 0.24 : 0.16));
      const fx = { kind: 'shot', ev, t: 0, dur, vital: dur, x0: ev.from.x, y0: ev.from.y, x1: ev.to.x, y1: ev.to.y, seed: (this.lastSeq * 9301 + 49297) % 233280 };
      this.effects.push(fx);
      if (this.effects.length > 140) this.effects.splice(0, this.effects.length - 140);
      // 塔攻击后坐
      if (ev.towerUid) {
        const tv = this.towerViews.get(ev.towerUid);
        if (tv) tv.userData.recoil = 1;
      }
      // 炮口/起手微粒子
      if (!this.lowFx) {
        const col = ev.dmgType === 'alchemy' || ev.dmgType === 'hybrid' ? '#9be15d' : ev.dmgType === 'true' ? '#ffb347' : '#ffe9b0';
        if (ev.attackType === 'parabolic_aoe') this.spawnParticles(ev.from.x, ev.from.y, 0.8, 4, '#d8b483', { speed: 0.7, up: 0.7, size: 2.4, life: 0.4 });
        else if (ev.attackType === 'chain_arc') this.spawnParticles(ev.from.x, ev.from.y, 0.9, 4, '#bfe9ff', { speed: 1.2, up: 0.5, size: 2.2, life: 0.35 });
        else if (ev.attackType === 'ground_dot') this.spawnParticles(ev.from.x, ev.from.y, 0.8, 3, col, { speed: 0.6, up: 0.6, size: 2.4, life: 0.4 });
        else if (ev.attackType !== 'direct_single' && ev.attackType !== 'displacement_shot') this.spawnParticles(ev.from.x, ev.from.y, 0.8, 2, col, { speed: 0.5, up: 0.4, size: 2, life: 0.3 });
      }
    } else if (ev.type === 'hit') {
      const col = ev.dmgType === 'alchemy' ? '#9be15d' : (ev.dmgType === 'hybrid' ? '#ffb347' : (ev.dmgType === 'true' ? '#ffd166' : '#fff2d0'));
      if (ev.broken) {
        // 破盾：蓝白碎盾环 + 粒子 + 文字标签
        this.effects.push({ kind: 'break', x: ev.x, y: ev.y, t: 0, dur: 0.55 });
        if (!this.lowFx) this.spawnParticles(ev.x, ev.y, 0.55, 10, '#9fe2ff', { speed: 2.2, up: 1.2, size: 3, life: 0.5 });
        this.effects.push({ kind: 'label', x: ev.x, y: ev.y, text: '破盾', color: '#9fe2ff', t: 0, dur: 0.8, size: 12 });
        if (this.shakeT <= 0) { this.shake = 0.1; this.shakeT = 0.12; }
      } else if (ev.shield > 0 && !ev.body) {
        if (!this.lowFx && Math.random() < 0.5) this.spawnParticles(ev.x, ev.y, 0.5, 2, '#9fe2ff', { speed: 1.2, up: 0.8, size: 2.2, life: 0.32 });
      } else if (!ev.tiny && ev.body > 0) {
        if (!this.lowFx) this.spawnParticles(ev.x, ev.y, 0.5, ev.crit ? 5 : 2, ev.crit ? '#ffe08a' : col, { speed: ev.crit ? 1.8 : 1.1, up: 0.9, size: ev.crit ? 3 : 2.2, life: 0.38 });
      }
      this.addDamageNumber(ev, col);
    } else if (ev.type === 'kill') {
      this.effects.push({ kind: 'burst', x: ev.x, y: ev.y, t: 0, dur: 0.42, gold: ev.gold, boss: ev.boss });
      const def = ev.boss ? null : (CFG.enemies.find(x => x.id === ev.defId));
      const isGiant = !ev.boss && def && def.tags.includes('giant_beast');
      const url = ev.boss ? bossArtUrl(ev.defId, 1) : enemyArtUrl(ev.defId);
      this.addGhost(url, ev.x, ev.y, ev.boss ? 1.6 : (isGiant ? 1.0 : 0.68), ev.boss, ev.boss ? 0.65 : 0.46);
      this.spawnParticles(ev.x, ev.y, 0.5, ev.boss ? 46 : (isGiant ? 16 : 9), '#f2c14e', { speed: ev.boss ? 3.2 : 1.9, up: ev.boss ? 2.2 : 1.2, size: ev.boss ? 4 : 2.8, life: ev.boss ? 0.85 : 0.5 });
      if (ev.boss) { this.shake = 0.34; this.shakeT = 0.55; this.banner = { text: '首领击破', sub: DisplayName(ev.boss, ''), t: 0, dur: 1.7, kind: 'bosskill' }; }
    } else if (ev.type === 'impact' || ev.type === 'explosion') {
      this.effects.push({ kind: ev.kind || 'impact', x: ev.x, y: ev.y, radius: ev.radius || 1.5, t: 0, dur: ev.kind === 'explosion' ? 0.62 : 0.5, dmgType: ev.dmgType, hero: ev.hero });
      if (this.effects.length > 140) this.effects.splice(0, this.effects.length - 140);
      const isIce = ev.kind === 'ice';
      const isThunder = ev.kind === 'thunder';
      this.spawnParticles(ev.x, ev.y, 0.4, isIce ? 12 : 14, isIce ? '#bfe9ff' : (isThunder ? '#ffcf66' : (ev.dmgType === 'hybrid' ? '#ff9f1c' : '#ffb060')), { speed: (ev.radius || 1.5) * 1.1, up: 1.3, size: 3, life: 0.5, spread: 0.4 });
      if ((ev.radius || 0) >= 2.0 || ev.kind === 'explosion') { this.shake = Math.max(this.shake, ev.radius >= 2.4 ? 0.18 : 0.1); this.shakeT = Math.max(this.shakeT, 0.18); }
    } else if (ev.type === 'ult') {
      const heroId = ev.heroId;
      this.banner = { text: DisplayName('skill.ult.' + heroId, ev.name), heroId, t: 0, dur: 1.18, kind: 'ult' };
      this.effects.push({ kind: 'ultring', x: ev.x, y: ev.y, radius: ev.radius || 3, t: 0, dur: 0.95, heroId, ice: ev.ice, fire: ev.fire, smoke: ev.smoke });
      this.spawnParticles(ev.x, ev.y, 0.5, 26, ev.ice ? '#bfe9ff' : (ev.fire ? '#ff9f1c' : (ev.smoke ? '#b8d89a' : '#ffd166')), { speed: 3.2, up: 1.6, size: 3.4, life: 0.8, spread: 0.9 });
      this.shake = Math.max(this.shake, 0.14); this.shakeT = 0.18;
    } else if (ev.type === 'waveStart') {
      this.banner = { text: ev.endless ? '第 ' + ev.wave + ' 波' : '第 ' + ev.wave + ' / ' + this.engine.waveNode.totalWaves + ' 波', sub: ev.bossId ? ('首领 · ' + DisplayName(ev.bossId, '')) : '', t: 0, dur: 1.35, kind: ev.bossId ? 'boss' : 'wave' };
      this.effects.push({ kind: 'ring', x: 8, y: 4.5, radius: 1.2, t: 0, dur: 0.55 });
    } else if (ev.type === 'spawn') {
      if (ev.isBoss) {
        this.banner = { text: '首领登场', sub: DisplayName(ev.defId, ''), t: 0, dur: 1.5, kind: 'boss' };
        this.effects.push({ kind: 'shock', x: ev.x, y: ev.y, radius: 1.8, t: 0, dur: 0.6 });
        this.shake = 0.16; this.shakeT = 0.22;
      } else {
        const def = CFG.enemies.find(x => x.id === ev.defId);
        if (def && (def.tags.includes('giant_beast') || def.hpMult >= 4) && this.animTime - this._lastEliteBannerAt > 2.2) {
          this._lastEliteBannerAt = this.animTime;
          this.banner = { text: '精英来袭', sub: DisplayName(ev.defId, ''), t: 0, dur: 1.25, kind: 'warn' };
        }
      }
    } else if (ev.type === 'bossPhase') {
      const txt = ev.wallBreak ? '黄金城壁破碎' : (ev.charge ? '首领阶段 3 · 绝命冲锋' : ('首领阶段 ' + (ev.phase || 2)));
      this.banner = { text: txt, sub: DisplayName(ev.boss, ''), t: 0, dur: 1.4, kind: 'boss' };
      if (ev.wallBreak) this.pushBossHint('城壁破碎 · 禁卫现身', '优先清除盾卫与祭司，再集火本体');
      else if (ev.charge) this.pushBossHint('绝命冲锋 · 移速与护甲提升', '用冰墙/控制打断，集火破甲');
      else if (ev.phase >= 2 && !(ev.boss === 'boss_baibars' && ev.phase === 2)) this.pushBossHint('首领进入阶段 ' + ev.phase, DisplayName(ev.boss, '') + ' · 留意新机制');
      this.effects.push({ kind: 'shock', x: ev.x, y: ev.y, radius: 2.2, t: 0, dur: 0.62 });
      this.spawnParticles(ev.x, ev.y, 0.5, 18, '#ffb060', { speed: 2.1, up: 1.4, size: 3, life: 0.6, spread: 0.4 });
      this.shake = 0.2; this.shakeT = 0.26;
    } else if (ev.type === 'bossSkill') {
      this.banner = { text: '首领技 · ' + (ev.name || ''), sub: DisplayName(ev.boss, ''), t: 0, dur: 1.2, kind: 'boss' };
      if (ev.x != null) this.effects.push({ kind: 'shock', x: ev.x, y: ev.y, radius: ev.radius || 1.8, t: 0, dur: 0.55 });
      if (ev.freeze) this.effects.push({ kind: 'freeze', x: ev.x, y: ev.y, radius: 0.7, t: 0, dur: 0.6 });
      this.shake = Math.max(this.shake, 0.1); this.shakeT = 0.16;
    } else if (ev.type === 'bossRetreat') {
      if (ev.stage === 'warn') {
        this.banner = { text: '伪装后撤', sub: '首领正在诱敌 · 留一手控制', t: 0, dur: 1.2, kind: 'boss' };
        this.pushBossHint('佯退预警 · 保留控制与大招', '3秒后绝命冲锋：冰墙/虚影/破甲集火');
      } else this.banner = { text: '回撤中', sub: '随后将发动绝命冲锋', t: 0, dur: 1.0, kind: 'boss' };
      this.effects.push({ kind: 'ring', x: ev.x, y: ev.y, radius: 1.3, t: 0, dur: 0.5 });
    } else if (ev.type === 'bossKill') { /* kill 事件已处理 */ }
    else if (ev.type === 'env') {
      const envId = ev.env;
      if (envId === 'sandstorm') {
        if (ev.warn) this.setBannerIfChanged('沙暴将至', '3秒后席卷战场 · 准备烽火台', 'warn', 1.4, 'sand_warn');
        else if (ev.active) { this.setBannerIfChanged('沙暴肆虐', '无烽火庇护的塔射程-30%', 'warn', 1.5, 'sand_on'); this.effects.push({ kind: 'envflash', env: 'sandstorm', t: 0, dur: 0.8 }); }
      } else if (envId === 'ice_river') {
        if (ev.warn === 'freeze') this.setBannerIfChanged('冰河将封冻', '冰桥近道即将开启', 'warn', 1.3, 'ice_wf');
        else if (ev.active === 'frozen') { this.setBannerIfChanged('冰河封冻', '冰桥近道开启 · 敌军抄近路', 'ice', 1.5, 'ice_fr'); this.effects.push({ kind: 'envflash', env: 'ice_river', t: 0, dur: 0.7 }); }
        else if (ev.warn === 'melt') this.setBannerIfChanged('冰河将融化', '桥上敌军将受冰溺伤害', 'warn', 1.3, 'ice_wm');
        else if (ev.active === 'melt') { this.setBannerIfChanged('冰河融化', '滞留冰面敌人受25%最大生命冰溺', 'ice', 1.5, 'ice_ml'); this.effects.push({ kind: 'envflash', env: 'ice_river', t: 0, dur: 0.7 }); }
      } else if (envId === 'typhoon') {
        if (ev.warn) this.setBannerIfChanged('沧溟风暴将至', '2.5秒后冻结随机塔位', 'warn', 1.35, 'ty_warn');
        else if (ev.active) { this.setBannerIfChanged('沧溟风暴', '塔位冻结4.5秒 · 抛物线散射偏移25%', 'warn', 1.5, 'ty_on'); this.effects.push({ kind: 'envflash', env: 'typhoon', t: 0, dur: 0.7 }); }
        else if (ev.freeze) this.effects.push({ kind: 'freeze', x: ev.x, y: ev.y, radius: 0.55, t: 0, dur: 0.5 });
      } else if (envId === 'jungle_mud' && ev.stake) {
        this.setBannerIfChanged('暗桩破水', '近河塔位被封锁 5 秒', 'warn', 1.3, 'stake_' + Math.round(e.time));
        this.effects.push({ kind: 'stake', x: ev.x, y: ev.y, t: 0, dur: 0.6 });
        this.spawnParticles(ev.x + 0.5, ev.y + 0.5, 0.3, 8, '#b8d89a', { speed: 1.6, up: 1.2, size: 2.6, life: 0.5 });
      }
    } else if (ev.type === 'freeze' || ev.type === 'bossPhase') { /* noop */ }
    else if (ev.type === 'summon') {
      this.effects.push({ kind: 'rune', x: ev.x, y: ev.y, radius: 0.62, t: 0, dur: 0.65 });
      this.spawnParticles(ev.x, ev.y, 0.25, 6, '#9fe0c8', { speed: 1.1, up: 1.1, size: 2.4, life: 0.5 });
    } else if (ev.type === 'build') {
      this.effects.push({ kind: 'ring', x: ev.x, y: ev.y, radius: 0.85, t: 0, dur: 0.55 });
      if (!ev.free) this.spawnParticles(ev.x + 0.5, ev.y + 0.5, 0.25, 7, '#ffd166', { speed: 1.3, up: 1.0, size: 2.6, life: 0.5 });
    } else if (ev.type === 'upgrade') {
      this.effects.push({ kind: 'ring', x: ev.x, y: ev.y, radius: 0.72, t: 0, dur: 0.45 });
      const tv = ev.towerUid ? this.towerViews.get(ev.towerUid) : null; if (tv) tv.userData.flash = 1;
      this.spawnParticles(ev.x + 0.5, ev.y + 0.5, 0.4, 6, '#ffe08a', { speed: 1.0, up: 1.5, size: 2.4, life: 0.5 });
    } else if (ev.type === 'branch') {
      this.effects.push({ kind: 'branch', x: ev.x, y: ev.y, radius: 0.95, t: 0, dur: 0.8 });
      const tv = ev.towerUid ? this.towerViews.get(ev.towerUid) : null; if (tv) tv.userData.flash = 1;
      this.spawnParticles(ev.x + 0.5, ev.y + 0.5, 0.3, 16, '#ffd166', { speed: 1.9, up: 1.8, size: 3, life: 0.7 });
      this.banner = { text: '转职 · ' + DisplayName(ev.name, ''), t: 0, dur: 1.0, kind: 'upgrade' };
    } else if (ev.type === 'move') {
      this.effects.push({ kind: 'ring', x: ev.fromX, y: ev.fromY, radius: 0.6, t: 0, dur: 0.4 });
      this.effects.push({ kind: 'ring', x: ev.toX, y: ev.toY, radius: 0.75, t: 0, dur: 0.5 });
      this.spawnParticles(ev.fromX + 0.5, ev.fromY + 0.5, 0.2, 5, '#d8c49a', { speed: 1.0, up: 0.5, size: 2.4, life: 0.4 });
    } else if (ev.type === 'sell' || ev.type === 'respec') {
      this.effects.push({ kind: 'ring', x: ev.x, y: ev.y, radius: 0.6, t: 0, dur: 0.4 });
      this.effects.push({ kind: 'label', x: ev.x + 0.5, y: ev.y + 0.5, text: (ev.type === 'sell' ? '撤除 +' : '重修 +') + (ev.refund || 0) + '金', color: '#ffd166', t: 0, dur: 0.85, size: 11 });
    } else if (ev.type === 'earlyBonus') {
      this.effects.push({ kind: 'label', x: 8, y: 6.6, text: '提前开波 +' + ev.amount + ' 金', color: '#ffd166', t: 0, dur: 1.1, size: 14 });
    } else if (ev.type === 'goldPop') {
      this.effects.push({ kind: 'label', x: ev.x + 0.5, y: ev.y + 0.4, text: '+' + ev.amount + ' 金' + (ev.tax ? '（督税）' : ''), color: '#ffd166', t: 0, dur: 0.85, size: 11 });
      this.spawnParticles(ev.x + 0.5, ev.y + 0.5, 0.5, 3, '#ffd166', { speed: 0.8, up: 1.1, size: 2.2, life: 0.45 });
    } else if (ev.type === 'ramHit') {
      this.effects.push({ kind: 'shock', x: ev.x, y: ev.y, radius: 0.9, t: 0, dur: 0.4 });
      this.spawnParticles(ev.x, ev.y, 0.4, 7, '#c8d2dc', { speed: 1.6, up: 1.0, size: 2.6, life: 0.4 });
    } else if (ev.type === 'roar' || ev.type === 'stomp') {
      this.effects.push({ kind: 'shock', x: ev.x, y: ev.y, radius: ev.radius || 1.8, t: 0, dur: 0.55 });
      this.spawnParticles(ev.x, ev.y, 0.25, 10, '#d8c49a', { speed: 2.0, up: 0.6, size: 2.8, life: 0.5, spread: 0.35 });
      if (ev.type === 'stomp') { this.shake = Math.max(this.shake, 0.12); this.shakeT = Math.max(this.shakeT, 0.16); }
    } else if (ev.type === 'enemyShot' || ev.type === 'melee') {
      this.effects.push({ kind: 'shot', ev: { attackType: ev.type === 'melee' ? 'melee' : 'enemy', from: ev.from, to: ev.to, dmgType: 'enemy' }, t: 0, dur: 0.14, vital: 0.14, x0: ev.from.x, y0: ev.from.y, x1: ev.to.x, y1: ev.to.y, seed: 7 });
    } else if (ev.type === 'leak') {
      this.effects.push({ kind: 'leakflash', x: ev.x, y: ev.y, t: 0, dur: 0.55, boss: ev.isBoss });
      this.shake = Math.max(this.shake, ev.isBoss ? 0.25 : 0.12); this.shakeT = 0.22;
    } else if (ev.type === 'cleanse') {
      this.effects.push({ kind: 'ring', x: ev.x, y: ev.y, radius: 0.8, t: 0, dur: 0.45 });
    } else if (ev.type === 'retreat') {
      this.effects.push({ kind: 'ring', x: ev.x, y: ev.y, radius: 0.7, t: 0, dur: 0.45 });
      this.effects.push({ kind: 'label', x: ev.x, y: ev.y, text: '伪装撤退', color: '#b266ff', t: 0, dur: 0.75, size: 10 });
    } else if (ev.type === 'enrage') {
      this.spawnParticles(ev.x || 0, ev.y || 0, 0.5, 6, '#ff6b4a', { speed: 1.5, up: 1.2, size: 2.6, life: 0.45 });
    } else if (ev.type === 'immune') {
      this.effects.push({ kind: 'label', x: ev.x || 0, y: ev.y || 0, text: '免疫', color: '#e0e5eb', t: 0, dur: 0.6, size: 10, small: true });
    } else if (ev.type === 'miss') {
      this.effects.push({ kind: 'label', x: ev.x, y: ev.y, text: '闪避', color: '#d8d8d8', t: 0, dur: 0.55, size: 10, small: true });
    } else if (ev.type === 'summonDie') {
      this.effects.push({ kind: 'burst', x: ev.x, y: ev.y, t: 0, dur: 0.3, gold: 0 });
      this.spawnParticles(ev.x, ev.y, 0.3, 5, '#c8d2dc', { speed: 1.4, up: 0.9, size: 2.4, life: 0.38 });
    } else if (ev.type === 'waveClear') {
      if (ev.bonus > 0) this.effects.push({ kind: 'label', x: 8, y: 6.2, text: '波次奖励 +' + ev.bonus + ' 金', color: '#ffd166', t: 0, dur: 1.0, size: 13 });
    }
    // 统一精确上限入队裁剪（压力注入亦不溢出）
    if (this.effects.length > this.maxEffects) this.effects.splice(0, this.effects.length - this.maxEffects);
    if (this.ghosts.length > this.maxGhosts) this.ghosts.splice(0, this.ghosts.length - this.maxGhosts);
    if (this.numbers.length > this.maxNumbers) {
      const rem = this.numbers.splice(0, this.numbers.length - this.maxNumbers);
      for (const n of rem) if (n && n.key) this.numberMerge.delete(n.key);
    }
  }

  updateEffects(dt) {
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const fx = this.effects[i]; fx.t += dt;
      if (fx.t >= fx.dur) this.effects.splice(i, 1);
    }
    for (let i = this.numbers.length - 1; i >= 0; i--) {
      const n = this.numbers[i]; n.t += dt;
      if (n.t >= n.dur) { if (n.key) this.numberMerge.delete(n.key); this.numbers.splice(i, 1); }
    }
    while (this.numbers.length > this.maxNumbers) {
      const rem = this.numbers.shift(); if (rem && rem.key) this.numberMerge.delete(rem.key);
    }
    const pCap = this.lowFx ? 70 : 230;
    while (this.particles.length > pCap) this.particles.shift();
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i]; p.t += dt;
      if (p.t >= p.dur) { this.particles.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      p.vz -= p.g * dt;
      const d = Math.max(0, 1 - p.drag * dt);
      p.vx *= d; p.vy *= d;
      if (p.z < 0) { p.z = 0; p.vz *= -0.25; }
    }
    for (let i = this.ghosts.length - 1; i >= 0; i--) {
      const g = this.ghosts[i]; g.t += dt;
      if (g.t >= g.dur) this.ghosts.splice(i, 1);
    }
    if (this.banner) { this.banner.t += dt; if (this.banner.t >= this.banner.dur) this.banner = null; }
    if (this.bossHint) { this.bossHint.t += dt; if (this.bossHint.t >= this.bossHint.dur) this.bossHint = null; }
    if (this.shakeT > 0) { this.shakeT -= dt; if (this.shakeT <= 0) this.shake = 0; }
    if (this.effects.length > this.maxEffects) this.effects.splice(0, this.effects.length - this.maxEffects);
    if (this.ghosts.length > this.maxGhosts) this.ghosts.splice(0, this.ghosts.length - this.maxGhosts);
    for (const k of Object.keys(this.zoneAcc)) { /* keep zone timers bounded */ }
    this.auraPulse += dt;
  }

  // ---------- 2D overlay ----------
  drawGroundCircle(x, y, r, fill, stroke, lineWidth = 2, segs = 28) {
    const ctx = this.ctx;
    ctx.beginPath();
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const p = this.project(x + Math.cos(a) * r, 0.02, y + Math.sin(a) * r);
      if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
    }
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineWidth; ctx.stroke(); }
  }

  drawOverlay(dt) {
    const ctx = this.ctx;
    const e = this.engine;
    const at = this.animTime;
    ctx.clearRect(0, 0, this.W, this.H);
    // ---- 接地软阴影（2D 叠层，圆润贴地且不占 WebGL draw call）----
    {
      const img = this.shadowSprite;
      const drawSh = (wx, wy, ww) => {
        const p = this.project(wx, 0.02, wy);
        const w = ww * (this.W / 17.6) * 1.05, h = w * 0.62;
        ctx.globalAlpha = 0.85;
        ctx.drawImage(img, p.x - w / 2, p.y - h / 2, w, h);
      };
      for (const t of e.towers) if (!t.dead) drawSh(t.x + 0.5, t.y + 0.5, 1.05);
      for (const s of e.summons) if (s.alive) drawSh(s.x, s.y, 0.62);
      for (const d of e.decoys) if (d.alive) drawSh(d.x, d.y, 1.3);
      for (const en of e.enemies) {
        if (!en.alive) continue;
        if (en.isBoss) drawSh(en.x, en.y, 1.85);
        else drawSh(en.x, en.y, en.tags.includes('giant_beast') ? 1.15 : 0.62);
      }
      for (const h of e.heroes) {
        const ht = h.towerUid ? e.towerMap[h.towerUid] : null;
        if (ht && !ht.dead && !this.lowFx) drawSh(ht.x + 0.5 + 0.16, ht.y + 0.5 - 0.14, 0.42);
      }
      ctx.globalAlpha = 1;
    }
    // ---- 环境氛围层（沙暴流沙 / 台风气旋 / 雨林瘴雾 / 冰河寒霜）----
    if (e.map.env === 'sandstorm' || e.hasEndlessEnv('sandstorm')) {
      const warn = e.time >= e.sandNextAt - 3 && e.time < e.sandNextAt;
      const active = e.time < e.sandActiveUntil;
      if (warn || active) {
        ctx.save();
        ctx.strokeStyle = active ? 'rgba(201,151,76,0.30)' : 'rgba(201,151,76,0.20)';
        ctx.lineWidth = 2;
        const n = this.lowFx ? 14 : 34;
        for (let i = 0; i < n; i++) {
          const yy = (i / n) * this.H + Math.sin(at * 2 + i) * 6;
          const off = ((at * (active ? 260 : 150) + i * 97) % (this.W + 120)) - 60;
          ctx.beginPath(); ctx.moveTo(off, yy); ctx.lineTo(off + 42 + (i % 4) * 12, yy + 3); ctx.stroke();
        }
        ctx.restore();
        if (active) { ctx.fillStyle = 'rgba(201,151,76,0.16)'; ctx.fillRect(0, 0, this.W, this.H); }
      }
    }
    if (e.map.env === 'typhoon' || e.hasEndlessEnv('typhoon')) {
      const warn = e.typhoonWarnUntil > e.time;
      if (warn) {
        const k = Math.max(0, (e.typhoonWarnUntil - e.time) / 2.5);
        ctx.save(); ctx.strokeStyle = `rgba(217,78,42,${0.35 + 0.45 * k})`; ctx.lineWidth = 3;
        const cx = this.W - 42, cy = 48, rad = 16 + 9 * Math.sin(at * 9);
        for (let arm = 0; arm < 3; arm++) {
          ctx.beginPath();
          for (let j = 0; j <= 12; j++) {
            const a = at * 6 + arm * 2.094 + j * 0.55, rr = rad * (0.35 + j / 12);
            const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr;
            if (j === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.stroke();
        }
        ctx.fillStyle = `rgba(217,78,42,${0.10 + 0.10 * k})`; ctx.fillRect(0, 0, this.W, this.H);
        ctx.restore();
      } else if (e.time < e.typhoonScatterUntil) {
        ctx.save(); ctx.globalAlpha = 0.35; ctx.strokeStyle = '#D94E2A'; ctx.lineWidth = 2;
        const cx = this.W - 34, cy = 42;
        ctx.beginPath(); ctx.arc(cx, cy, 12 + 4 * Math.sin(at * 7), 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(cx, cy, 20 + 5 * Math.sin(at * 5), 0.4, 2.6); ctx.stroke(); ctx.restore();
      }
    }
    if (e.map.env === 'jungle_mud') {
      const n = this.lowFx ? 3 : 6;
      ctx.save();
      for (let i = 0; i < n; i++) {
        const px = ((at * 14 + i * 131) % (this.W + 160)) - 80;
        const py = this.H * (0.22 + (i % 4) * 0.16) + Math.sin(at * 1.2 + i) * 8;
        ctx.fillStyle = 'rgba(200,220,190,0.10)';
        ctx.beginPath(); ctx.ellipse(px, py, 54, 14, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
    // 持续区粒子（火海余烬 / 毒雾孢子 / 焦土火星）
    if (dt > 0) {
      for (const z of e.zones) {
        this.zoneAcc[z.uid] = (this.zoneAcc[z.uid] || 0) + dt;
        if (this.zoneAcc[z.uid] >= 0.12) {
          this.zoneAcc[z.uid] = 0;
          if (this.lowFx && Math.random() < 0.55) continue;
          const ang = Math.random() * Math.PI * 2, rr = Math.random() * z.radius * 0.9;
          const px = z.x + Math.cos(ang) * rr, py = z.y + Math.sin(ang) * rr;
          if (z.kind === 'poison') this.spawnParticles(px, py, 0.15, 1, Math.random() < 0.5 ? '#9be15d' : '#d7f0a8', { speed: 0.25, up: 0.55, gravity: -0.15, size: 3.2, life: 0.85, spread: 0.05, drag: 0.8 });
          else this.spawnParticles(px, py, 0.12, 1, Math.random() < 0.5 ? '#ff9f1c' : '#ffd166', { speed: 0.3, up: 1.1, gravity: -0.25, size: 2.6, life: 0.65, spread: 0.05, drag: 0.9 });
        }
      }
      for (const z of e.heroZones) {
        if (z.kind !== 'fire' && z.kind !== 'oilfire') continue;
        this.zoneAcc[z.uid] = (this.zoneAcc[z.uid] || 0) + dt;
        if (this.zoneAcc[z.uid] >= 0.14) {
          this.zoneAcc[z.uid] = 0;
          const ang = Math.random() * Math.PI * 2, rr = Math.random() * z.radius * 0.85;
          this.spawnParticles(z.x + Math.cos(ang) * rr, z.y + Math.sin(ang) * rr, 0.1, 1, z.kind === 'oilfire' ? '#ffd166' : '#ff8a2b', { speed: 0.35, up: 1.0, gravity: -0.2, size: 2.8, life: 0.65, spread: 0.04 });
        }
      }
    }
    // ---- 地面区域 ----
    for (const z of e.zones) {
      if (z.kind === 'poison') this.drawGroundCircle(z.x, z.y, z.radius, 'rgba(123,201,80,0.20)', 'rgba(123,201,80,0.75)');
      else if (z.kind === 'naphtha') this.drawGroundCircle(z.x, z.y, z.radius, 'rgba(255,107,26,0.22)', 'rgba(255,140,40,0.85)');
      else this.drawGroundCircle(z.x, z.y, z.radius, 'rgba(232,93,42,0.18)', 'rgba(232,93,42,0.7)');
    }
    for (const z of e.heroZones) {
      if (z.kind === 'fire') this.drawGroundCircle(z.x, z.y, z.radius, 'rgba(255,107,26,0.22)', 'rgba(255,180,60,0.9)');
      else if (z.kind === 'subutai') this.drawGroundCircle(z.x, z.y, z.radius, 'rgba(110,231,183,0.12)', 'rgba(110,231,183,0.8)');
      else if (z.kind === 'icewall') {
        this.drawGroundCircle(z.x, z.y, z.radius, 'rgba(169,210,226,0.30)', 'rgba(255,255,255,0.9)', 3);
        const p = this.project(z.x, 0.3, z.y);
        ctx.fillStyle = 'rgba(210,240,250,0.75)';
        const s = 26;
        ctx.beginPath(); ctx.moveTo(p.x - s, p.y); ctx.lineTo(p.x, p.y - s * 0.9); ctx.lineTo(p.x + s, p.y); ctx.lineTo(p.x, p.y + s * 0.25); ctx.closePath(); ctx.fill();
      }
      else if (z.kind === 'oilfire') this.drawGroundCircle(z.x, z.y, z.radius, 'rgba(255,160,40,0.16)', 'rgba(255,180,80,0.7)');
    }
    for (const d of e.decoys) {
      if (d.alive) this.drawGroundCircle(d.x, d.y, d.radius, 'rgba(242,193,78,0.14)', 'rgba(255,209,102,0.85)', 2, 24);
    }
    // ---- 预警/环境 ----
    const t = e.time;
    if (e.map.env === 'sandstorm' || e.hasEndlessEnv('sandstorm')) {
      if (t >= e.sandNextAt - 3 && t < e.sandNextAt) {
        const a = 0.25 * (1 - (e.sandNextAt - t) / 3);
        ctx.fillStyle = `rgba(201,151,76,${0.10 + a * 0.4})`; ctx.fillRect(0, 0, this.W, this.H);
      }
      if (t < e.sandActiveUntil) { ctx.fillStyle = 'rgba(201,151,76,0.16)'; ctx.fillRect(0, 0, this.W, this.H); }
    }
    if (e.map.env === 'ice_river') {
      if (e.iceWarn) { ctx.strokeStyle = 'rgba(169,210,226,0.85)'; ctx.lineWidth = 5; ctx.strokeRect(4, 4, this.W - 8, this.H - 8); }
    }
    if (e.map.env === 'typhoon' && e.typhoonWarnUntil > t) {
      ctx.fillStyle = 'rgba(217,78,42,0.14)'; ctx.fillRect(0, 0, this.W, this.H);
    }
    // ---- 选塔射程 / 建造与迁徙预览 ----
    const sel = this.selectedUid ? e.towerMap[this.selectedUid] : null;
    if (sel && !sel.dead) {
      const stats = e.getTowerStats(sel);
      if (stats.range > 0) {
        this.drawGroundCircle(sel.x + 0.5, sel.y + 0.5, stats.range, 'rgba(242,193,78,0.085)', 'rgba(242,193,78,0.90)', 2, 48);
        // 旋转虚线圈 + 角落距离标注
        const pts = [];
        for (let i = 0; i < 28; i++) {
          const a = (i / 28) * Math.PI * 2 + at * 0.45;
          const q = this.project(sel.x + 0.5 + Math.cos(a) * stats.range, 0.03, sel.y + 0.5 + Math.sin(a) * stats.range);
          pts.push(q);
        }
        ctx.save(); ctx.strokeStyle = 'rgba(255,225,120,0.55)'; ctx.lineWidth = 2.2; ctx.setLineDash([7, 9]);
        ctx.beginPath(); pts.forEach((p, i) => { if (i % 2 === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); }); ctx.stroke(); ctx.restore();
        const lp = this.project(sel.x + 0.5 - stats.range * 0.72, 0.9, sel.y + 0.5 - stats.range * 0.72);
        ctx.save(); ctx.fillStyle = 'rgba(30,20,12,0.78)'; ctx.strokeStyle = 'rgba(242,193,78,0.6)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(lp.x, lp.y, 10.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffe9b8'; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('射', lp.x, lp.y + 0.5); ctx.restore();
      }
    }
    if (this.buildMode || this.moveMode) {
      const preview = this.previewTile;
      let previewOk = false, previewRange = 0;
      let legalCount = 0;
      for (const s of e.slots) {
        const occ = e.towers.find(o => !o.dead && o.x === s.x && o.y === s.y);
        if (occ) continue;
        let ok = false;
        if (this.buildMode) ok = e.canBuildOnSlot(s, this.buildMode) || (this.buildMode === 'rum_vassal_camp' && s.type !== 'B' && e.meta.rumUnlocked);
        else if (this.moveMode && sel) ok = (s.type === 'T' || s.type === 'M') && e.canMoveTower(sel, s.x, s.y).ok;
        if (!ok) continue;
        legalCount++;
        const pulse = 0.55 + 0.35 * Math.sin(at * 5);
        this.drawGroundCircle(s.x + 0.5, s.y + 0.5, 0.46, `rgba(242,193,78,${0.13 * pulse})`, `rgba(255,225,120,${0.55 + 0.4 * pulse})`, 2.4, 18);
        this.drawGroundCircle(s.x + 0.5, s.y + 0.5, 0.30, null, `rgba(255,240,180,${0.35 + 0.3 * pulse})`, 1.2, 14);
        const p = this.project(s.x + 0.5, 0.05, s.y + 0.5);
        ctx.save(); ctx.fillStyle = 'rgba(43,33,24,0.85)'; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(this.moveMode ? '⇄' : '+', p.x, p.y + 0.5); ctx.restore();
        if (preview && preview.x === s.x && preview.y === s.y) {
          previewOk = true;
          previewRange = this.moveMode && sel ? e.getTowerStats(sel).range : (s.type === 'B' ? 3.2 : 3.5);
        }
      }
      ctx.save();
      if (previewOk && previewRange > 0) {
        this.drawGroundCircle(preview.x + 0.5, preview.y + 0.5, previewRange, 'rgba(255,232,150,0.10)', 'rgba(255,238,170,0.85)', 2, 44);
        const pp = this.project(preview.x + 0.5, 0.85, preview.y + 0.5);
        ctx.fillStyle = 'rgba(30,20,12,0.82)'; ctx.strokeStyle = 'rgba(242,193,78,0.7)'; ctx.lineWidth = 1;
        const txt = (this.moveMode ? '迁徙后射程 ' : '射程 ') + previewRange.toFixed(1) + ' 格';
        ctx.font = 'bold 10px sans-serif'; const tw = ctx.measureText(txt).width + 14;
        ctx.beginPath(); ctx.rect(pp.x - tw / 2, pp.y - 11, tw, 22); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffe9b8'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, pp.x, pp.y + 0.5);
      } else if (legalCount > 0 && this.previewTile === null) {
        // 选卡后给一枚提示（不改动棋盘，只提示可落位数量）
        const msg = this.moveMode ? '点选发光基座完成迁徙（' + legalCount + ' 处可用）' : '点选发光基座建造（' + legalCount + ' 处可用）';
        ctx.fillStyle = 'rgba(24,16,10,0.72)'; ctx.strokeStyle = 'rgba(242,193,78,0.45)'; ctx.lineWidth = 1;
        ctx.font = 'bold 10px sans-serif'; const tw = ctx.measureText(msg).width + 18;
        const mx = this.W / 2 - tw / 2, my = 30;
        ctx.beginPath(); ctx.rect(mx, my - 11, tw, 22); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffe9b8'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(msg, this.W / 2, my + 0.5);
      }
      ctx.restore();
    }
    // hero ult target hints
    // ---- 敌人血条与状态 ----
    const enemies = e.enemies;
    for (const en of enemies) {
      if (!en.alive) continue;
      const isGiantB = en.tags.includes('giant_beast');
      const topH = en.isBoss ? 1.96 : (isGiantB ? 1.34 : 1.04);
      const top = this.project(en.x, topH, en.y);
      const w = en.isBoss ? Math.min(160, this.W * 0.42) : (isGiantB ? 40 : 30);
      const h = en.isBoss ? 7 : 4;
      const x = top.x - w / 2;
      let y = top.y - (en.isBoss ? 18 : 8);
      // stealth ghost marker
      const stealthed = e.isStealthed(en);
      if (!en.isBoss) {
        ctx.globalAlpha = stealthed ? 0.45 : 1;
        ctx.fillStyle = 'rgba(30,22,16,0.75)'; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
        const hpRatio = clamp(en.hp / en.maxHp, 0, 1);
        ctx.fillStyle = en.tags.includes('giant_beast') ? '#C43E2B' : '#B03A2E'; ctx.fillRect(x, y, w * hpRatio, h);
        if (en.shield > 0 && en.maxShield > 0) {
          ctx.fillStyle = '#7FD6FF'; ctx.fillRect(x, y - 3, w * clamp(en.shield / en.maxShield, 0, 1), 2);
        }
        // status chips (P1 priority)
        const chips = [];
        if (en.st.stun > 0) chips.push(['晕', '#FFD93D']);
        if (en.st.root > 0) chips.push(['定', '#FFD93D']);
        if (en.st.fear > 0) chips.push(['恐', '#B266FF']);
        if (en.st.confuse > 0) chips.push(['乱', '#B266FF']);
        if (en.st.burn.length) chips.push(['灼', '#FF6B1A']);
        if (en.st.bleed.length) chips.push(['血', '#C9182B']);
        if (en.st.slow.length) chips.push(['缓', '#A9D2E2']);
        if (en.st.armorPctList.length || en.st.armorFlatList.length) chips.push(['破', '#E0E5EB']);
        if (en.st.reveal > 0 || en.revealedT > t) chips.push(['显', '#FFD166']);
        if (en.st.blind > 0) chips.push(['盲', '#7BC950']);
        if (en.st.shieldBreakVuln > 0) chips.push(['碎', '#E0E5EB']);
        if (chips.length) {
          let cx = x - 2;
          for (let i = 0; i < Math.min(chips.length, 5); i++) {
            ctx.fillStyle = chips[i][1];
            ctx.beginPath(); ctx.arc(cx, y - 7, 5.5, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#2B2118'; ctx.font = 'bold 7px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(chips[i][0], cx, y - 6.5);
            cx -= 12;
          }
        }
        ctx.globalAlpha = 1;
      }
    }
    // ---- 召唤物血条 ----
    for (const s of e.summons) {
      if (!s.alive) continue;
      const p = this.project(s.x, 0.8, s.y);
      const w = 22, hh = 3;
      ctx.fillStyle = 'rgba(20,16,12,0.7)'; ctx.fillRect(p.x - w / 2 - 1, p.y - 1, w + 2, hh + 2);
      ctx.fillStyle = '#4AD66D'; ctx.fillRect(p.x - w / 2, p.y, w * clamp(s.hp / s.maxHp, 0, 1), hh);
      if (s.shield > 0) { ctx.fillStyle = '#7FD6FF'; ctx.fillRect(p.x - w / 2, p.y - 2, w * clamp(s.shield / s.maxHp, 0, 1), 1.5); }
    }
    // ---- 弹道 / 技能 / 冲击特效 ----
    for (const fx of this.effects) {
      const k = clamp(fx.t / fx.dur, 0, 1);
      if (fx.kind === 'shot') {
        const ev = fx.ev;
        const atk = ev.attackType || 'direct_single';
        const dtp = ev.dmgType || 'physical';
        const a = this.project(fx.x0, 0.78, fx.y0);
        const b = this.project(fx.x1, 0.48, fx.y1);
        const ga = this.project(fx.x0, 0.04, fx.y0);
        const gb = this.project(fx.x1, 0.04, fx.y1);
        const col = dtp === 'enemy' ? '#e26a4a' : (dtp === 'alchemy' ? '#9be15d' : (dtp === 'true' ? '#ffb347' : (dtp === 'hybrid' ? '#ff9f1c' : '#ffe9b0')));
        ctx.save();
        ctx.lineCap = 'round';
        if (atk === 'parabolic_aoe') {
          // 落点预警圈（提前显示）+ 抛物线 + 飞行物 + 尾烟
          const rad = ev.aoeRadius || 1.2;
          const warn = k < 0.92 ? 1 : (1 - k) / 0.08;
          const pulse = 0.55 + 0.3 * Math.sin(at * 16);
          this.drawGroundCircle(fx.x1, fx.y1, rad, `rgba(255,170,70,${0.06 + 0.10 * pulse * warn})`, `rgba(255,190,90,${0.55 + 0.35 * pulse})`, 1.8, 24);
          this.drawGroundCircle(fx.x1, fx.y1, rad * 0.55, null, `rgba(255,220,150,${0.4 * warn})`, 1.2, 18);
          const mx = (ga.x + gb.x) / 2, my = Math.min(ga.y, gb.y) - Math.min(78, Math.abs(gb.x - ga.x) * 0.42 + 26);
          ctx.globalAlpha = 1 - k * 0.55;
          ctx.strokeStyle = dtp === 'hybrid' ? 'rgba(255,159,28,0.85)' : 'rgba(200,160,110,0.85)';
          ctx.lineWidth = 2.2; ctx.setLineDash([7, 5]);
          ctx.beginPath(); ctx.moveTo(ga.x, ga.y); ctx.quadraticCurveTo(mx, my, gb.x, gb.y); ctx.stroke(); ctx.setLineDash([]);
          const tprog = clamp(k / 0.94, 0, 1);
          const qx = (1 - tprog) ** 2 * ga.x + 2 * (1 - tprog) * tprog * mx + tprog ** 2 * gb.x;
          const qy = (1 - tprog) ** 2 * ga.y + 2 * (1 - tprog) * tprog * my + tprog ** 2 * gb.y;
          // 落点投影
          ctx.fillStyle = 'rgba(30,20,12,0.28)';
          ctx.beginPath(); ctx.ellipse(gb.x, gb.y, 9 * (0.6 + tprog * 0.5), 4.5 * (0.6 + tprog * 0.5), 0, 0, Math.PI * 2); ctx.fill();
          if (!this.lowFx) {
            ctx.strokeStyle = dtp === 'hybrid' ? 'rgba(255,130,40,0.4)' : 'rgba(230,210,170,0.4)'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(ga.x, ga.y); ctx.lineTo(qx, qy); ctx.stroke();
          }
          ctx.fillStyle = dtp === 'hybrid' ? '#ff8a2b' : '#5a4630';
          ctx.beginPath(); ctx.arc(qx, qy, 5.2, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#2b2118'; ctx.lineWidth = 1.2; ctx.stroke();
          if (dtp === 'hybrid') { ctx.fillStyle = '#ffe08a'; ctx.beginPath(); ctx.arc(qx - 1, qy - 1, 2, 0, Math.PI * 2); ctx.fill(); }
        } else if (atk === 'chain_arc') {
          // 折线闪电（锯齿 + 光晕 + 落点火花）
          const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
          const nx = -dy / len, ny = dx / len;
          const segs = this.lowFx ? 4 : 7;
          const pts = [a];
          let s0 = fx.seed || 1;
          const rr = () => { s0 = (s0 * 16807) % 2147483647; return s0 / 2147483647; };
          for (let i = 1; i < segs; i++) {
            const t1 = i / segs, amp = (this.lowFx ? 5 : 9) * (0.4 + rr() * 0.8) * Math.sin(t1 * Math.PI);
            pts.push({ x: a.x + dx * t1 + nx * (rr() - 0.5) * 2 * amp, y: a.y + dy * t1 + ny * (rr() - 0.5) * 2 * amp });
          }
          pts.push(b);
          ctx.globalAlpha = (1 - k * 0.75);
          ctx.strokeStyle = dtp === 'alchemy' ? 'rgba(150,235,255,0.35)' : 'rgba(255,225,150,0.35)';
          ctx.lineWidth = 6; ctx.beginPath(); pts.forEach((p, i) => { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); }); ctx.stroke();
          ctx.strokeStyle = dtp === 'alchemy' ? '#e8fbff' : '#fff6d4'; ctx.lineWidth = 2.2; ctx.stroke();
          ctx.fillStyle = dtp === 'alchemy' ? '#bfe9ff' : '#ffd166';
          ctx.beginPath(); ctx.arc(b.x, b.y, 4 + 2 * Math.sin(at * 20), 0, Math.PI * 2); ctx.fill();
        } else if (atk === 'pierce_line') {
          // 贯穿直线光束 + 箭头
          const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
          const ux = dx / len, uy = dy / len;
          const tail = Math.max(0, 1 - k * 2.4);
          const x0 = a.x + ux * len * tail * 0.35, y0 = a.y + uy * len * tail * 0.35;
          ctx.globalAlpha = 1 - k * 0.65;
          ctx.strokeStyle = 'rgba(255,229,150,0.38)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(b.x, b.y); ctx.stroke();
          ctx.strokeStyle = '#fff9e0'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(b.x, b.y); ctx.stroke();
          ctx.fillStyle = '#fff3c4';
          ctx.beginPath(); ctx.moveTo(b.x + ux * 10, b.y + uy * 10); ctx.lineTo(b.x - uy * 5, b.y + ux * 5); ctx.lineTo(b.x + uy * 5, b.y - ux * 5); ctx.closePath(); ctx.fill();
        } else if (atk === 'ground_dot') {
          // 抛物线投掷油罐/雾弹 + 落点标记
          const mx = (ga.x + gb.x) / 2, my = Math.min(ga.y, gb.y) - 40;
          ctx.globalAlpha = 1 - k * 0.5;
          ctx.strokeStyle = col; ctx.lineWidth = 1.8; ctx.setLineDash([4, 5]);
          ctx.beginPath(); ctx.moveTo(ga.x, ga.y); ctx.quadraticCurveTo(mx, my, gb.x, gb.y); ctx.stroke(); ctx.setLineDash([]);
          const qx = (1 - k) ** 2 * ga.x + 2 * (1 - k) * k * mx + k ** 2 * gb.x;
          const qy = (1 - k) ** 2 * ga.y + 2 * (1 - k) * k * my + k ** 2 * gb.y;
          ctx.fillStyle = col; ctx.beginPath(); ctx.arc(qx, qy, 4.2, 0, Math.PI * 2); ctx.fill();
          this.drawGroundCircle(fx.x1, fx.y1, ev.aoeRadius || 1.2, 'rgba(123,201,80,0.06)', 'rgba(123,201,80,0.55)', 1.5, 20);
        } else if (atk === 'melee') {
          ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#f6ecd4'; ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.arc(b.x, b.y, 7 + k * 5, -0.8, 0.8); ctx.stroke();
        } else if (atk === 'enemy' || atk === 'enemyShot') {
          ctx.globalAlpha = 1 - k * 0.7; ctx.strokeStyle = '#e26a4a'; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        } else if (atk === 'percent_execute') {
          // 百分比火箭齐射：火箭拖尾 + 灼热火尾 + 落点爆闪
          const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
          const ux = dx / len, uy = dy / len;
          const prog = clamp(k * 1.2, 0, 1);
          const hx = a.x + dx * Math.min(1, prog + 0.2), hy = a.y + dy * Math.min(1, prog + 0.2);
          const tx = a.x + dx * Math.max(0, prog - 0.5), ty = a.y + dy * Math.max(0, prog - 0.5);
          ctx.globalAlpha = 1;
          if (!this.lowFx) {
            ctx.strokeStyle = 'rgba(255,140,50,0.42)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(hx, hy); ctx.stroke();
          }
          ctx.strokeStyle = '#ff8a2b'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(hx, hy); ctx.stroke();
          ctx.fillStyle = '#ffe08a'; ctx.beginPath(); ctx.arc(hx, hy, 4, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#fff6d0'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(hx + ux * 7, hy + uy * 7); ctx.lineTo(hx - ux * 4, hy - uy * 4); ctx.stroke();
        } else {
          // 直射箭矢 / 击退连射：拖尾 + 箭头
          const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
          const ux = dx / len, uy = dy / len;
          const prog = clamp(k * 1.15, 0, 1);
          const hx = a.x + dx * Math.min(1, prog + 0.25), hy = a.y + dy * Math.min(1, prog + 0.25);
          const tx = a.x + dx * Math.max(0, prog - 0.42), ty = a.y + dy * Math.max(0, prog - 0.42);
          ctx.strokeStyle = col; ctx.globalAlpha = 1;
          if (!this.lowFx) {
            const tg = ctx.createLinearGradient(tx, ty, hx, hy);
            tg.addColorStop(0, 'rgba(255,255,255,0)'); tg.addColorStop(1, col);
            ctx.strokeStyle = tg; ctx.lineWidth = atk === 'displacement_shot' ? 2.2 : 2.4;
            ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(hx, hy); ctx.stroke();
          } else { ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(hx, hy); ctx.stroke(); }
          ctx.fillStyle = col;
          ctx.beginPath(); ctx.moveTo(hx + ux * 5, hy + uy * 5); ctx.lineTo(hx - uy * 3, hy + ux * 3); ctx.lineTo(hx + uy * 3, hy - ux * 3); ctx.closePath(); ctx.fill();
          if (atk === 'displacement_shot' && !this.lowFx) {
            ctx.strokeStyle = 'rgba(255,225,180,0.45)'; ctx.lineWidth = 1.3;
            ctx.beginPath(); ctx.moveTo(tx, ty - 4); ctx.lineTo((tx + hx) / 2, (ty + hy) / 2 - 4); ctx.moveTo(tx, ty + 4); ctx.lineTo((tx + hx) / 2, (ty + hy) / 2 + 4); ctx.stroke();
          }
        }
        ctx.restore();
      } else if (fx.kind === 'break') {
        const p = this.project(fx.x, 0.55, fx.y);
        ctx.save(); ctx.globalAlpha = (1 - k) * 0.95;
        ctx.strokeStyle = '#bfe9ff'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(p.x, p.y, 8 + k * 26, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6;
        for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + k * 1.2; ctx.beginPath(); ctx.moveTo(p.x + Math.cos(a) * (10 + k * 14), p.y + Math.sin(a) * (10 + k * 14)); ctx.lineTo(p.x + Math.cos(a) * (17 + k * 24), p.y + Math.sin(a) * (17 + k * 24)); ctx.stroke(); }
        ctx.restore();
      } else if (fx.kind === 'freeze') {
        const p = this.project(fx.x + 0.5, 0.4, fx.y + 0.5);
        ctx.save(); ctx.globalAlpha = 1 - k * 0.5;
        ctx.fillStyle = 'rgba(190,235,250,0.65)'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
        const s = (fx.radius || 0.6) * 22 * (0.85 + 0.15 * Math.sin(at * 8));
        ctx.beginPath();
        for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + 0.2; const px = p.x + Math.cos(a) * s, py = p.y + Math.sin(a) * s * 0.72; if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
        ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
      } else if (fx.kind === 'stake') {
        const p = this.project(fx.x + 0.5, 0.2, fx.y + 0.5);
        ctx.save(); ctx.globalAlpha = 1 - k * 0.6;
        ctx.fillStyle = '#7a5a38'; ctx.strokeStyle = '#3a2414'; ctx.lineWidth = 1.2;
        for (let i = -1; i <= 1; i++) {
          const px = p.x + i * 12, hgt = 24 * (0.4 + k * 0.9);
          ctx.beginPath(); ctx.moveTo(px - 4, p.y); ctx.lineTo(px, p.y - hgt); ctx.lineTo(px + 4, p.y); ctx.closePath(); ctx.fill(); ctx.stroke();
        }
        ctx.restore();
      } else if (fx.kind === 'rune') {
        this.drawGroundCircle(fx.x, fx.y, (fx.radius || 0.62) * (0.7 + k * 0.45), 'rgba(110,231,200,0.12)', `rgba(160,255,225,${0.85 * (1 - k * 0.7)})`, 2, 24);
        const p = this.project(fx.x, 0.1, fx.y);
        ctx.save(); ctx.globalAlpha = 1 - k * 0.75; ctx.strokeStyle = '#d6fff2'; ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let i = 0; i < 5; i++) { const a = i * 4 * Math.PI / 5 + at * 2; const px = p.x + Math.cos(a) * 12, py = p.y + Math.sin(a) * 8; if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
        ctx.closePath(); ctx.stroke(); ctx.restore();
      } else if (fx.kind === 'branch') {
        this.drawGroundCircle(fx.x + 0.5, fx.y + 0.5, (fx.radius || 0.95) * (0.6 + k * 0.6), 'rgba(242,193,78,0.10)', `rgba(255,230,150,${0.95 * (1 - k * 0.75)})`, 3, 28);
        const p = this.project(fx.x + 0.5, 0.1, fx.y + 0.5);
        const top = this.project(fx.x + 0.5, 1.6 + k * 0.6, fx.y + 0.5);
        ctx.save(); ctx.globalAlpha = (1 - k) * 0.8; ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(top.x, top.y); ctx.stroke(); ctx.restore();
      } else if (fx.kind === 'burst') {
        const p = this.project(fx.x, 0.5, fx.y);
        const rad = (fx.boss ? 42 : 15) * (0.35 + k);
        ctx.save(); ctx.globalAlpha = (1 - k) * 0.95;
        ctx.strokeStyle = fx.boss ? '#FFD166' : '#fff0c8'; ctx.lineWidth = fx.boss ? 3.2 : 1.6;
        ctx.beginPath(); ctx.arc(p.x, p.y, rad, 0, Math.PI * 2); ctx.stroke();
        if (fx.boss) { ctx.strokeStyle = 'rgba(255,120,60,0.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x, p.y, rad * 0.62, 0, Math.PI * 2); ctx.stroke(); }
        if (fx.gold >= 10) { ctx.fillStyle = '#FFD166'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('+' + fx.gold, p.x, p.y - 12 - k * 14); }
        ctx.restore();
      } else if (fx.kind === 'impact' || fx.kind === 'explosion' || fx.kind === 'shock' || fx.kind === 'ice' || fx.kind === 'thunder' || fx.kind === 'decoy' || fx.kind === 'synergy') {
        const isExpl = fx.kind === 'explosion';
        const isHero = fx.hero;
        const mainC = isExpl ? (fx.dmgType === 'hybrid' ? 'rgba(255,150,60,0.95)' : (fx.kind === 'ice' ? 'rgba(169,220,245,0.95)' : 'rgba(255,150,50,0.95)')) : (isHero ? 'rgba(255,220,150,0.9)' : 'rgba(255,225,160,0.75)');
        this.drawGroundCircle(fx.x, fx.y, (fx.radius || 1.4) * (0.5 + k * 0.62), `rgba(255,170,80,${0.10 * (1 - k)})`, mainC, isExpl ? 3.2 : 2.2, 28);
        this.drawGroundCircle(fx.x, fx.y, (fx.radius || 1.4) * k * 0.9, 'rgba(255,200,110,0.12)', null, 1, 24);
        if (k < 0.35) { this.drawGroundCircle(fx.x, fx.y, (fx.radius || 1.4) * 0.5, `rgba(255,245,210,${0.45 * (1 - k / 0.35)})`, null, 1, 20); }
      } else if (fx.kind === 'ultring') {
        const p = this.project(fx.x, 0.05, fx.y);
        const colMap = {
          hero_genghis: 'rgba(255,209,102,0.9)', hero_subutai: 'rgba(110,231,183,0.9)', hero_hulagu: 'rgba(255,140,50,0.9)',
          hero_kublai: 'rgba(255,220,150,0.9)', hero_batu: 'rgba(169,210,226,0.9)', hero_chagatai: 'rgba(242,193,78,0.9)',
          hero_tolui: 'rgba(255,209,102,0.9)', hero_guokan: 'rgba(255,170,80,0.9)', hero_jebe: 'rgba(255,230,160,0.9)',
          hero_jelme: 'rgba(255,225,140,0.9)', hero_muqali: 'rgba(255,215,130,0.9)', hero_uriyangkhadai: 'rgba(160,220,140,0.9)', hero_rum_sultan: 'rgba(110,220,200,0.9)',
        };
        const color = colMap[fx.heroId] || (fx.ice ? 'rgba(169,210,226,0.85)' : (fx.fire ? 'rgba(255,140,50,0.85)' : 'rgba(255,209,102,0.85)'));
        this.drawGroundCircle(fx.x, fx.y, (fx.radius || 3) * (0.45 + k * 0.68), 'rgba(255,255,255,0.065)', color, 3.2, 36);
        this.drawGroundCircle(fx.x, fx.y, (fx.radius || 3) * (0.25 + k * 0.45), null, color, 1.4, 28);
        ctx.save(); ctx.globalAlpha = (1 - k) * 0.7; ctx.strokeStyle = color; ctx.lineWidth = 2;
        const n = this.lowFx ? 8 : 14;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + k * 0.7 + at * 0.5;
          const q = this.project(fx.x + Math.cos(a) * (fx.radius || 3) * (0.55 + k * 0.55), 0.05, fx.y + Math.sin(a) * (fx.radius || 3) * (0.55 + k * 0.55));
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
        }
        ctx.restore();
      } else if (fx.kind === 'ring') {
        this.drawGroundCircle(fx.x + 0.5, fx.y + 0.5, 0.5 + k * 0.65, 'rgba(242,193,78,0.10)', `rgba(255,225,130,${0.88 * (1 - k * 0.75)})`, 2, 20);
      } else if (fx.kind === 'leakflash') {
        const p = this.project(fx.x, 0.5, fx.y);
        ctx.save(); ctx.globalAlpha = 1 - k;
        ctx.strokeStyle = '#ff5a46'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p.x, p.y, 12 + k * 26, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
        ctx.fillStyle = `rgba(200,30,30,${0.16 * (1 - k)})`; ctx.fillRect(0, 0, this.W, this.H);
      } else if (fx.kind === 'envflash') {
        const col = fx.env === 'typhoon' ? '217,78,42' : (fx.env === 'ice_river' ? '169,210,226' : (fx.env === 'sandstorm' ? '201,151,76' : '255,240,210'));
        ctx.fillStyle = `rgba(${col},${0.26 * (1 - k)})`; ctx.fillRect(0, 0, this.W, this.H);
      } else if (fx.kind === 'label') {
        const p = this.project(fx.x, 0.55 + k * 0.55, fx.y);
        ctx.save(); ctx.globalAlpha = clamp(1.2 - k * 1.1, 0, 1);
        ctx.font = `bold ${fx.size || 12}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(25,16,10,0.9)'; ctx.strokeText(fx.text, p.x, p.y - k * 8);
        ctx.fillStyle = fx.color || '#ffe9b8'; ctx.fillText(fx.text, p.x, p.y - k * 8);
        ctx.restore();
      }
    }
    // ---- 阵亡淡出虚影 ----
    for (const g of this.ghosts) {
      const k = clamp(g.t / g.dur, 0, 1);
      const img = g.tex && g.tex.image;
      const p = this.project(g.x, 0.5, g.y);
      ctx.save();
      ctx.globalAlpha = (1 - k) * 0.72;
      ctx.translate(p.x, p.y);
      ctx.rotate((1 - k) * 0.18);
      const sz = (g.boss ? 74 : g.size * 52) * (0.85 + k * 0.45);
      if (img && img.complete && img.naturalWidth) ctx.drawImage(img, -sz / 2, -sz * 0.72, sz, sz);
      else { ctx.fillStyle = g.boss ? '#8C2D2D' : '#6a4a30'; ctx.beginPath(); ctx.arc(0, -sz * 0.25, sz * 0.35, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    }
    // ---- 粒子 ----
    if (this.particles.length) {
      ctx.save();
      for (const p of this.particles) {
        const k = clamp(p.t / p.dur, 0, 1);
        const pr = this.project(p.x, p.z + 0.06, p.y);
        const sz = Math.max(0.8, p.size * (1 - k * 0.55));
        ctx.globalAlpha = (1 - k) * 0.9;
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(pr.x, pr.y, sz, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
    // ---- 飘字 ----
    for (const n of this.numbers) {
      const k = n.t / n.dur;
      const p = this.project(n.x, n.z + k * 0.55, n.y);
      ctx.save();
      ctx.globalAlpha = 1 - k * 0.85;
      ctx.font = `bold ${n.size}px sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(30,20,12,0.9)'; ctx.strokeText(n.text, p.x, p.y);
      ctx.fillStyle = n.color; ctx.fillText(n.text, p.x, p.y);
      ctx.restore();
    }
    // ---- 出怪预告（每波开始前 2s；S 口脉冲 + 舞台队列）----
    if (e.phase === 'prep' && !e.finished && e.prepRemain > 0 && e.prepRemain <= 2.05) {
      const wd = e.currentWaveSpec(e.wave + 1);
      const items = [];
      if (wd.bossId) items.push({ defId: wd.bossId, count: 1, boss: true });
      for (const g of (wd.groups || [])) {
        if (items.length >= 5) break;
        if (items.some(it => it.defId === g.enemyId && !it.boss)) {
          const ex = items.find(it => it.defId === g.enemyId && !it.boss); ex.count += g.count; continue;
        }
        items.push({ defId: g.enemyId, count: g.count, boss: false });
      }
      // 本场主角敌高亮：Boss 优先，其次巨型/高血量精英
      let featuredId = wd.bossId || null;
      if (!featuredId) {
        let bestHp = 0;
        for (const it of items) {
          const def = CFG.enemies.find(x => x.id === it.defId);
          if (!def) continue;
          const score = def.hpMult * (def.tags.includes('giant_beast') ? 2.6 : 1);
          if (score > bestHp) { bestHp = score; featuredId = it.defId; }
        }
      }
      // S 口脉冲
      const pulse = 0.45 + 0.35 * Math.sin(at * 9);
      for (const st of e.map.starts) {
        const isWater = e.mapId === 'map_kamikaze' && st[1] === 1;
        for (const rad of [0.3, 0.55]) {
          this.drawGroundCircle(st[0] + 0.5, st[1] + 0.5, rad * (0.7 + 0.3 * Math.sin(at * 6)), isWater ? 'rgba(127,214,255,0.10)' : 'rgba(230,70,50,0.10)', isWater ? `rgba(127,214,255,${pulse})` : `rgba(255,90,70,${pulse})`, 2, 22);
        }
      }
      if (items.length) {
        const iw = 36, gap = 6, pw = Math.min(this.W - 12, 18 + items.length * (iw + gap) + 8);
        const ph = 60, px = (this.W - pw) / 2, py = 30;
        ctx.save();
        ctx.fillStyle = 'rgba(26,17,10,0.86)'; ctx.strokeStyle = 'rgba(255,196,90,0.55)'; ctx.lineWidth = 1.2;
        roundRect(ctx, px, py, pw, ph, 9); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffe9b8'; ctx.font = 'bold 9.5px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('第 ' + (e.wave + 1) + ' 波 · 来袭预告', this.W / 2, py + 11);
        let ix = px + 9;
        for (const it of items) {
          const cx = ix + iw / 2, cy = py + 36;
          const isFeat = it.defId === featuredId;
          ctx.save();
          if (isFeat) { ctx.shadowColor = '#FFD166'; ctx.shadowBlur = 8; }
          ctx.beginPath(); ctx.arc(cx, cy, iw / 2 - 1, 0, Math.PI * 2); ctx.fillStyle = isFeat ? '#4a2c14' : '#2b2118'; ctx.fill(); ctx.clip();
          const url = it.boss ? bossIconUrl(it.defId) : enemyArtUrl(it.defId);
          const img = this.getPreviewImage(url);
          if (img && img.complete && img.naturalWidth) ctx.drawImage(img, cx - iw / 2, cy - iw / 2, iw, iw);
          else { ctx.fillStyle = isFeat ? '#E8B04A' : '#7a6446'; ctx.fillRect(cx - iw / 2, cy - iw / 2, iw, iw); ctx.fillStyle = '#fff3d6'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText((DisplayName(it.defId, '?') || '?').charAt(0), cx, cy + 0.5); }
          ctx.restore();
          ctx.strokeStyle = isFeat ? '#FFD166' : 'rgba(246,236,212,0.55)'; ctx.lineWidth = isFeat ? 2.4 : 1.3;
          ctx.beginPath(); ctx.arc(cx, cy, iw / 2 - 1, 0, Math.PI * 2); ctx.stroke();
          if (it.boss) { ctx.fillStyle = '#FFD166'; ctx.font = 'bold 11px serif'; ctx.textAlign = 'center'; ctx.fillText('♛', cx, cy - iw / 2 - 2); }
          ctx.fillStyle = 'rgba(20,13,8,0.88)'; const cw = 24;
          ctx.fillRect(cx - cw / 2, cy + iw / 2 - 8, cw, 13);
          ctx.fillStyle = isFeat ? '#FFE08A' : '#fff3d6'; ctx.font = 'bold 8.5px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('×' + it.count, cx, cy + iw / 2 - 1.5);
          if (isFeat) {
            const tag = it.boss ? '首领' : '精锐';
            ctx.fillStyle = 'rgba(255,209,102,0.95)'; roundRect(ctx, cx - 13, py + ph - 3, 26, 12, 5); ctx.fill();
            ctx.fillStyle = '#2b1d08'; ctx.font = 'bold 8px sans-serif'; ctx.fillText(tag, cx, py + ph + 2.5);
          }
          ix += iw + gap;
        }
        ctx.restore();
      }
    }
    // ---- Boss 阶段提示条（每场≤2条）----
    if (this.bossHint) {
      const bh = this.bossHint;
      const k = clamp(bh.t / bh.dur, 0, 1);
      const alpha = k < 0.1 ? k / 0.1 : (k > 0.82 ? (1 - k) / 0.18 : 1);
      const bw = Math.min(this.W - 16, 336);
      const bx = (this.W - bw) / 2, by = 30;
      ctx.save(); ctx.globalAlpha = clamp(alpha, 0, 1);
      const grd = ctx.createLinearGradient(0, by, 0, by + 46);
      grd.addColorStop(0, 'rgba(70,22,10,0.95)'); grd.addColorStop(1, 'rgba(38,12,8,0.95)');
      ctx.fillStyle = grd; roundRect(ctx, bx, by, bw, 46, 9); ctx.fill();
      ctx.strokeStyle = '#FF9F1C'; ctx.lineWidth = 1.6; roundRect(ctx, bx, by, bw, 46, 9); ctx.stroke();
      ctx.fillStyle = '#FFD166'; ctx.beginPath(); ctx.moveTo(bx + 16, by + 11); ctx.lineTo(bx + 23, by + 24); ctx.lineTo(bx + 9, by + 24); ctx.closePath(); ctx.fill();
      ctx.fillRect(bx + 15, by + 26, 2, 5);
      ctx.fillStyle = '#FFE9B0'; ctx.font = 'bold 12px serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(bh.text, bx + 30, by + 17, bw - 40);
      ctx.fillStyle = 'rgba(255,220,190,0.82)'; ctx.font = '500 9.5px sans-serif';
      ctx.fillText(bh.sub, bx + 30, by + 33, bw - 40);
      ctx.restore();
    }
    // ---- 环境状态常驻小标 ----
    const envChip = [];
    if ((e.map.env === 'sandstorm' || e.hasEndlessEnv('sandstorm')) && e.time < e.sandActiveUntil) envChip.push(['沙暴中 · 无烽火庇护受减益', '#C9974C']);
    if ((e.map.env === 'ice_river') && e.iceFrozen) envChip.push(['冰河封冻 · 冰桥开启', '#7FB8D0']);
    if ((e.map.env === 'typhoon' || e.hasEndlessEnv('typhoon')) && e.time > e.typhoonWarnUntil && e.time < e.typhoonScatterUntil) envChip.push(['沧溟风暴 · 抛物线偏移 / 部分塔冻结', '#D94E2A']);
    if ((e.map.env === 'jungle_mud') && e.towers.some(t => !t.dead && t.frozen > 0)) envChip.push(['泥沼暗桩 · 塔位封锁', '#6B8F5E']);
    if (envChip.length) {
      ctx.save();
      const txt = envChip.map(x => x[0]).join('  ');
      ctx.font = 'bold 10px sans-serif';
      const tw = Math.min(this.W - 16, ctx.measureText(txt).width + 18);
      ctx.fillStyle = 'rgba(24,16,10,0.78)'; ctx.strokeStyle = envChip[0][1]; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.rect(this.W / 2 - tw / 2, 6, tw, 20); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffe9b8'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(txt, this.W / 2, 16.5, tw - 10);
      ctx.restore();
    }
    // ---- 大招 / 波次 / 首领 / 环境 横幅 ----
    if (this.banner) {
      const b = this.banner;
      const k = b.t / b.dur;
      const alpha = k < 0.12 ? k / 0.12 : (k > 0.72 ? (1 - k) / 0.28 : 1);
      const y = this.H * 0.32;
      const sc = Math.max(0.86, Math.min(1.26, this.W / 390));
      ctx.save();
      ctx.globalAlpha = clamp(alpha, 0, 1);
      if (b.kind === 'ult') {
        ctx.fillStyle = 'rgba(20,13,8,0.28)'; ctx.fillRect(0, 0, this.W, this.H);
        const g = ctx.createLinearGradient(0, 0, this.W, 0);
        g.addColorStop(0, 'rgba(30,20,12,0)'); g.addColorStop(0.2, 'rgba(30,20,12,0.82)'); g.addColorStop(0.8, 'rgba(30,20,12,0.82)'); g.addColorStop(1, 'rgba(30,20,12,0)');
        ctx.fillStyle = g; ctx.fillRect(0, y - 29 * sc, this.W, 58 * sc);
        const grd = ctx.createLinearGradient(this.W * 0.1, 0, this.W * 0.9, 0);
        grd.addColorStop(0, 'rgba(242,193,78,0)'); grd.addColorStop(0.5, '#FFE08A'); grd.addColorStop(1, 'rgba(242,193,78,0)');
        ctx.strokeStyle = grd; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(this.W * 0.1, y - 29 * sc); ctx.lineTo(this.W * 0.9, y - 29 * sc); ctx.moveTo(this.W * 0.1, y + 29 * sc); ctx.lineTo(this.W * 0.9, y + 29 * sc); ctx.stroke();
        let textCx = this.W / 2;
        if (b.heroId && !this.lowFx) {
          const img = this.getIcon(b.heroId);
          if (img && img.complete && img.naturalWidth) {
            const r = 21 * sc, px = this.W / 2 - 92 * sc;
            ctx.save(); ctx.beginPath(); ctx.arc(px, y, r, 0, Math.PI * 2); ctx.clip(); ctx.drawImage(img, px - r, y - r, r * 2, r * 2); ctx.restore();
            ctx.strokeStyle = '#F2C14E'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(px, y, r, 0, Math.PI * 2); ctx.stroke();
            textCx += 14 * sc;
          }
        }
        ctx.fillStyle = '#FFE9B0'; ctx.font = `bold ${Math.round(20 * sc)}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.strokeStyle = '#2B2118'; ctx.lineWidth = 4; ctx.strokeText(b.text, textCx, y);
        ctx.fillText(b.text, textCx, y);
        ctx.fillStyle = 'rgba(255,233,184,0.8)'; ctx.font = `600 ${Math.round(10 * sc)}px sans-serif`;
        ctx.fillText('名 将 技', textCx, y + 20 * sc);
      } else if (b.kind === 'boss') {
        const g = ctx.createLinearGradient(0, 0, this.W, 0);
        g.addColorStop(0, 'rgba(40,10,8,0)'); g.addColorStop(0.18, 'rgba(52,12,9,0.86)'); g.addColorStop(0.82, 'rgba(52,12,9,0.86)'); g.addColorStop(1, 'rgba(40,10,8,0)');
        ctx.fillStyle = g; ctx.fillRect(0, y - 26 * sc, this.W, 52 * sc);
        ctx.strokeStyle = '#D94E2A'; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(this.W * 0.1, y - 26 * sc); ctx.lineTo(this.W * 0.9, y - 26 * sc); ctx.moveTo(this.W * 0.1, y + 26 * sc); ctx.lineTo(this.W * 0.9, y + 26 * sc); ctx.stroke();
        ctx.fillStyle = '#FFD166'; ctx.font = `bold ${Math.round(17 * sc)}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.strokeStyle = '#2B1810'; ctx.lineWidth = 3.5; ctx.strokeText(b.text, this.W / 2, y - (b.sub ? 6 * sc : 0));
        ctx.fillText(b.text, this.W / 2, y - (b.sub ? 6 * sc : 0));
        if (b.sub) { ctx.fillStyle = '#FFBFA8'; ctx.font = `600 ${Math.round(10.5 * sc)}px sans-serif`; ctx.fillText(b.sub, this.W / 2, y + 13 * sc); }
      } else if (b.kind === 'warn' || b.kind === 'ice' || b.kind === 'upgrade' || b.kind === 'info') {
        const barCol = b.kind === 'warn' ? 'rgba(60,26,10,0.84)' : b.kind === 'ice' ? 'rgba(16,38,52,0.84)' : b.kind === 'upgrade' ? 'rgba(16,42,34,0.84)' : 'rgba(30,20,12,0.78)';
        const edge = b.kind === 'warn' ? '#E0A050' : b.kind === 'ice' ? '#A9D2E2' : b.kind === 'upgrade' ? '#6EE7B7' : '#F2C14E';
        const txtCol = b.kind === 'warn' ? '#FFD9B0' : b.kind === 'ice' ? '#D6F1FF' : b.kind === 'upgrade' ? '#D8FFE9' : '#FFE9B0';
        ctx.fillStyle = barCol; ctx.fillRect(0, y - 22 * sc, this.W, 44 * sc);
        ctx.strokeStyle = edge; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(0, y - 22 * sc); ctx.lineTo(this.W, y - 22 * sc); ctx.moveTo(0, y + 22 * sc); ctx.lineTo(this.W, y + 22 * sc); ctx.stroke();
        ctx.fillStyle = txtCol; ctx.font = `bold ${Math.round(15 * sc)}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(b.text, this.W / 2, y - (b.sub ? 5 * sc : 0));
        if (b.sub) { ctx.fillStyle = 'rgba(255,240,220,0.78)'; ctx.font = `500 ${Math.round(9.5 * sc)}px sans-serif`; ctx.fillText(b.sub, this.W / 2, y + 12 * sc); }
      } else if (b.kind === 'wave') {
        ctx.fillStyle = 'rgba(30,20,12,0.62)'; ctx.fillRect(0, y - 21 * sc, this.W, 42 * sc);
        ctx.fillStyle = 'rgba(242,193,78,0.5)'; ctx.fillRect(0, y - 21 * sc, this.W, 1.5); ctx.fillRect(0, y + 21 * sc, this.W, 1.5);
        ctx.fillStyle = '#FFE9B0'; ctx.font = `bold ${Math.round(16 * sc)}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(b.text + (b.sub ? ' · ' + b.sub : ''), this.W / 2, y);
      } else {
        ctx.fillStyle = 'rgba(30,20,12,0.62)'; ctx.fillRect(0, y - 20 * sc, this.W, 40 * sc);
        ctx.fillStyle = '#FFD166'; ctx.font = `bold ${Math.round(17 * sc)}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(b.text + (b.sub ? ' · ' + b.sub : ''), this.W / 2, y);
      }
      ctx.restore();
    }
    // ---- sand/ice/boss damage vignette ----
    if (this.engine.tentHp <= 5) {
      const a = 0.10 + 0.06 * Math.sin(t * 4);
      ctx.fillStyle = `rgba(200,30,30,${a})`; ctx.fillRect(0, 0, this.W, this.H);
    }
  }

  getIcon(heroId) {
    this._iconCache = this._iconCache || {};
    if (!this._iconCache[heroId]) {
      const img = new Image();
      img.src = heroIconUrl(heroId);
      this._iconCache[heroId] = img;
    }
    return this._iconCache[heroId];
  }

  setAdaptiveDpr(newDpr) {
    const d = Math.max(0.85, Math.min(newDpr, 1.5));
    if (Math.abs(d - this.dpr) < 0.01) return;
    this.dpr = d;
    this.renderer.setPixelRatio(d);
    this.renderer.setSize(this.W, this.H, false);
    const fw = Math.max(1, Math.floor(this.W * d)), fh = Math.max(1, Math.floor(this.H * d));
    this.fxCanvas.width = fw; this.fxCanvas.height = fh;
    this.ctx.setTransform(d, 0, 0, d, 0, 0);
    this.adaptive.dpr = d;
  }

  applyPerfLevel(level) {
    if (level <= this.adaptive.level) return;
    this.adaptive.level = level;
    if (level === 1) {
      // 持续低帧：先降绘制分辨率到 DPR 1.0（只降表现，不降逻辑 tick）
      this.setAdaptiveDpr(Math.min(1.0, this.dpr));
    } else if (level === 2) {
      // 仍低帧：开启低特效档（粒子 70 上限、减少普通飘字/粒子/阴影细节）
      this.lowFx = true;
      this.adaptive.lowFx = true;
      const pCap = 70;
      while (this.particles.length > pCap) this.particles.shift();
      while (this.effects.length > 100) this.effects.shift();
    } else if (level === 3) {
      // 仍低帧：隔帧渲染 3D/叠层，逻辑更新与事件消费仍逐帧执行
      this.adaptive.skip3d = true;
    }
  }

  render(now, dt) {
    const e = this.engine;
    // 暂停/结算时冻结全部动画与粒子（保留最终画面）
    const adt = (e.paused || e.finished) ? 0 : dt;
    // 自适应性能保护：仅在真实运行且持续低帧时逐级降档；逻辑帧率不受影响
    if (!e.paused && !e.finished && dt > 0) {
      const perf = this._perf;
      if (dt > 1 / 30) perf.slow += dt;
      else perf.slow = Math.max(0, perf.slow - dt * 0.55);
      if (perf.slow > 0.34) {
        if (this.adaptive.level === 0) { this.applyPerfLevel(1); perf.slow = 0; }
        else if (this.adaptive.level === 1) { this.applyPerfLevel(2); perf.slow = 0; }
        else if (this.adaptive.level === 2) { this.applyPerfLevel(3); perf.slow = 0; }
      }
    }
    this._frameIdx++;
    this._animDt = adt;
    this.animTime += adt;
    this.consumeEvents();
    this.updateEffects(adt);
    this.updateCamera();
    this.syncObjects();
    const skip = this.adaptive.skip3d && (this._frameIdx % 2 === 1);
    if (!skip) {
      this.renderer.render(this.scene, this.camera);
      this.drawOverlay(adt);
    }
  }

  dispose() {
    for (const v of this.towerViews.values()) this.scene.remove(v);
    for (const v of this.enemyViews.values()) this.scene.remove(v);
    for (const v of this.summonViews.values()) this.scene.remove(v);
    for (const v of this.heroViews.values()) this.scene.remove(v);
    for (const v of this.decoyViews.values()) this.scene.remove(v);
    this.towerViews.clear(); this.enemyViews.clear(); this.summonViews.clear(); this.heroViews.clear(); this.decoyViews.clear();
    this.renderer.dispose();
  }
}
