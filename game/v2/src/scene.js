// v2 战场渲染：烘焙底图(2D) + GLB 单位(Three.js 48° 正交 + AnimationMixer) + 事件特效(2D 覆盖)
// 时钟统一：scene.simTime 仅由 main 以模拟 dt 推进（暂停冻结、倍速同步、后台一致）
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as skClone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { computeLaneOffsets } from './units2d.js';

const MODEL_BASE = './models/';
const V2_MODEL_BASE = './assets/v2models/';

export class Scene {
  constructor(canvas3d) {
    this.canvas3d = canvas3d;
    this.renderer = new T.WebGLRenderer({ canvas: canvas3d, alpha: true, antialias: true, preserveDrawingBuffer: true });
    this.renderer.outputColorSpace = T.SRGBColorSpace;
    // R19 对比度/防洗白：ACES Filmic + 合理曝光 + 平衡光照（亮部不过曝、暗部不死黑、保持阵营原色）
    this.renderer.toneMapping = T.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.scene = new T.Scene();
    this.scene.add(new T.HemisphereLight(0xfff9e6, 0xa89579, 1.08));
    for (const [col, energy, x, y, z] of [[0xffedc4, 1.78, -4, 8, 5], [0xbbf3ff, 0.92, 4, 5, -6]]) {
      const dl = new T.DirectionalLight(col, energy); dl.position.set(x, y, z); this.scene.add(dl);
    }
    this.cam = null;
    this.theta = 48 * Math.PI / 180;
    this.models = new Map();      // key -> {scene, dim, animations, releaseTime, parts}
    this.unitObjs = new Map();    // uid -> {obj, mixer, actions, kind, ...}
    this.fx = [];
    this.numbers = [];
    this.lowFx = false;
    this.frameIdx = 0;
    this.skip3d = false;
    this.simTime = 0;             // 模拟时钟（由 main 推进）
    this.W = 0; this.H = 0;
    this._pv = new T.Vector3();
    // WebGL 上下文恢复
    canvas3d.addEventListener('webglcontextlost', e => { e.preventDefault(); this.contextLost = true; });
    canvas3d.addEventListener('webglcontextrestored', () => { this.contextLost = false; });
  }

  // 模型键归一化（与 modelFor 查找一致）：
  //   boss phase 模型 → assetId:1p{phase}；塔 legacy lv4-6 → 关卡 lv1-3；其余 → assetId:1
  static modelKey(m) {
    if (m.phase != null) return m.assetId + ':1p' + m.phase;
    const lv = m.level || 1;
    if (m.kind === 'tower' || m.kind === 'tower_branch') return m.assetId + ':' + (lv > 3 ? lv - 3 : lv);
    if (m.kind === 'hero' || m.kind === 'enemy') return m.assetId + ':1';
    return m.assetId + ':' + (lv > 3 ? lv - 3 : lv);
  }

  // 按需加载：只加载本关需要的 assetId（敌军/首领/解锁塔/英雄）；fidelity 已覆盖的键跳过基座加载
  async loadModels(manifest, v2manifest, needIds, overrideKeys) {
    const loader = new GLTFLoader();
    const jobs = [];
    const need = needIds instanceof Set ? needIds : new Set(needIds || []);
    const hasOverride = key => overrideKeys && overrideKeys.has && overrideKeys.has(key);
    const shown = new Set();
    const loadOne = (base, m, key, releaseTime) => {
      if (hasOverride(key) || shown.has(key)) return;
      shown.add(key);
      jobs.push(loader.loadAsync(base + m.file).then(g => {
        const box = new T.Box3().setFromObject(g.scene, true);
        const size = box.getSize(new T.Vector3());
        this.models.set(key, {
          scene: g.scene, dim: Math.max(size.x, size.y, size.z),
          animations: g.animations || [], releaseTime: releaseTime != null ? releaseTime : (m.releaseTime != null ? m.releaseTime : null),
        });
      }).catch(() => {}));
    };
    // 动态 GLB（8 件：带 clips/releaseTime）
    for (const m of (v2manifest || [])) {
      if (!need.has(m.assetId)) continue;
      const key = Scene.modelKey(m);
      loadOne(V2_MODEL_BASE, m, key, m.releaseTime);
    }
    // 基座 GLB（v1 manifest）：塔按 lv1-3、boss 按 phase、敌/英雄按单模型
    for (const m of (manifest.models || [])) {
      if (!need.has(m.assetId)) continue;
      const key = Scene.modelKey(m);
      if (this.models.has(key)) continue; // 动态 GLB 优先
      loadOne(MODEL_BASE, m, key);
    }
    await Promise.all(jobs);
  }

  // fidelity override：按 source+assetId+level+phase 精确匹配，键归一化与 modelFor 一致
  async loadOverrides(list) {
    const loader = new GLTFLoader();
    const jobs = [];
    for (const o of (list || [])) {
      jobs.push(loader.loadAsync('./assets/fidelity/' + o.file.replace(/^.*\//, '')).then(g => {
        const box = new T.Box3().setFromObject(g.scene, true);
        const size = box.getSize(new T.Vector3());
        const key = Scene.modelKey({ assetId: o.assetId, level: o.level || 1, phase: o.phase != null ? o.phase : null, kind: (o.phase != null ? 'boss' : 'unit') });
        this.models.set(key, {
          scene: g.scene, dim: Math.max(size.x, size.y, size.z),
          animations: g.animations || [], releaseTime: null,
          releasePointLocal: o.releasePointLocal || null, aimLocal: o.aimLocal || null,
        });
        this.overrideKeys = this.overrideKeys || new Set();
        this.overrideKeys.add(key);
        // batch05/06：FX 独立透明网格（狮影/刀光/齐射筒口等）——clone 材质防串实例，默认隐藏
        g.scene.traverse(obj => {
          if (obj.isMesh && /FX|Echo|Blade|Muzzle|Halo|Rocket|Tube/i.test(obj.name || '')) {
            obj.material = Array.isArray(obj.material) ? obj.material.map(m => m.clone()) : obj.material.clone();
            obj.visible = false;
            this.fxMeshes = this.fxMeshes || [];
            this.fxMeshes.push({ obj, key, until: 0 });
          }
        });
      }).catch(() => {}));
    }
    await Promise.all(jobs);
    return this.overrideKeys ? [...this.overrideKeys] : [];
  }

  // F03 回回炮：trebuchet09 pose(±.16rad, released)，只在真实 charge/release 事件驱动
  async initTrebuchet(towerUid, root) {
    if (this.trebFns && this.trebFns.has(towerUid)) return;
    try {
      const mod = await import('../trebuchet09-shim.js');
      const fn = mod.trebuchet09(root);
      this.trebFns = this.trebFns || new Map();
      this.trebFns.set(towerUid, fn);
      fn(0, false);
      this.trebReady = (this.trebReady || 0) + 1;
    } catch (e) {
      this.trebMiss = (this.trebMiss || []).concat(towerUid + ':' + e.message.slice(0, 40));
    }
  }
  trebPose(towerUid, angle, released) {
    const fn = this.trebFns && this.trebFns.get(towerUid);
    if (fn) { try { fn(angle, !!released); } catch (e) {} }
  }
  // H10/H09 英雄拉弓-松弦（jelme-draw.mjs 纯函数 pose），只在真实 attackCharge/attackRelease 事件驱动
  async initHeroDraw(heroKey, root) {
    if (this.heroDrawFns && this.heroDrawFns.has(heroKey)) return;
    try {
      const mod = await import('../jelme-draw-shim.js');
      const fn = mod.jelmeDraw(root);
      this.heroDrawFns = this.heroDrawFns || new Map();
      this.heroDrawFns.set(heroKey, fn);
      fn(0, false);
    } catch (e) {
      this.heroDrawMiss = (this.heroDrawMiss || []).concat(heroKey + ':' + e.message.slice(0, 60));
    }
  }
  heroDraw(heroKey, draw, released) {
    const fn = this.heroDrawFns && this.heroDrawFns.get(heroKey);
    if (fn) { try { fn(draw, !!released); } catch (e) {} }
  }
  // 事件窗口显示某 key 的 FX 独立网格（ultCast/bossSkill 等），到期隐藏；不漂移不透明
  showFxFor(key, durMs) {
    if (!this.fxMeshes) return;
    const until = performance.now() + (durMs || 800);
    for (const f of this.fxMeshes) if (f.key === key) { f.obj.visible = true; f.until = until; }
  }
  updateFxWindows() {
    if (!this.fxMeshes) return;
    const now = performance.now();
    for (const f of this.fxMeshes) if (f.obj.visible && f.until < now) f.obj.visible = false;
  }

  modelFor(unitId, level, phase) {
    if (phase) {
      // 精确 phase 优先（未命中回 phase1 同 assetId，再回基础）
      const lv = Math.min(3, level || 1);
      return this.models.get(unitId + ':' + lv + 'p' + phase) || this.models.get(unitId + ':' + lv + 'p1') || this.models.get(unitId + ':' + lv);
    }
    return this.models.get(unitId + ':' + Math.min(3, level || 1)) || this.models.get(unitId + ':1');
  }

  resize(W, H, dpr) {
    this.W = W; this.H = H;
    this.dpr = dpr;
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(W, H, false);
    this.cam = new T.OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, 0.1, 4000);
    this.cam.position.set(0, Math.sin(this.theta) * 1500, Math.cos(this.theta) * 1500);
    this.cam.lookAt(0, 0, 0);
  }
  setDpr(dpr) {
    if (Math.abs(dpr - (this.dpr || 0)) < 0.01) return;
    this.resize(this.W, this.H, dpr);
  }

  place(obj, u, v) {
    obj.position.set(u - this.W / 2, 0, (v - this.H / 2) / Math.sin(this.theta));
  }
  worldToScreen(v3, out) {
    this._pv.copy(v3).project(this.cam);
    out[0] = (this._pv.x * 0.5 + 0.5) * this.W;
    out[1] = (-this._pv.y * 0.5 + 0.5) * this.H;
    return out;
  }

  spawnUnit(uidKey, modelId, level, u, v, size, yaw, kind, phase) {
    const m = this.modelFor(modelId, level, phase);
    if (!m) return null;
    const obj = skClone(m.scene);
    const baseScale = size / m.dim;
    obj.scale.setScalar(baseScale);
    this.place(obj, u, v);
    // R19 朝向：塔固定 3/4 面向相机（-0.38rad 而非纯侧向）；英雄略偏正面；敌/兵按路线朝向
    const baseYaw = kind === 'tower' ? -0.38 : (kind === 'hero' ? -0.24 : -yaw);
    obj.rotation.y = baseYaw;
    this.scene.add(obj);
    let ph = 0; for (let i = 0; i < uidKey.length; i++) ph = (ph * 31 + uidKey.charCodeAt(i)) % 628;
    const rec = {
      obj, kind, size, yaw, modelId, level, baseScale, baseYaw,
      lastU: u, lastV: v, flash: 0, dead: false,
      mixer: null, actions: {}, current: null, releaseObj: null, deadAnimT: -1,
      procPhase: ph / 100, attackAt: -1e9, hitAt: -1e9, pulseAt: -1e9, isBossRec: false,
    };
    if (m.animations.length) {
      rec.mixer = new T.AnimationMixer(obj);
      for (const clip of m.animations) rec.actions[clip.name] = rec.mixer.clipAction(clip);
      // 行军/待机默认循环
      const idle = rec.actions['March'] || rec.actions['Idle'];
      if (idle && kind === 'enemy') { idle.play(); rec.current = 'March'; }
    }
    // ReleasePoint 与 clips 无关：无动画模型也能取真实释放出口（先更新世界矩阵）
    rec.releaseObj = obj.getObjectByName('ReleasePoint') || null;
    this.unitObjs.set(uidKey, rec);
    return rec;
  }
  playClip(uidKey, name, once) {
    const x = this.unitObjs.get(uidKey);
    if (!x || !x.actions[name]) return 0;
    const act = x.actions[name];
    if (x.current === name && !once) return act.getClip().duration;
    const prev = x.current ? x.actions[x.current] : null;
    act.reset();
    if (once) { act.setLoop(T.LoopOnce, 1); act.clampWhenFinished = true; }
    else act.setLoop(T.LoopRepeat, Infinity);
    if (prev && prev !== act) act.crossFadeFrom(prev, 0.08, false);
    act.play();
    x.current = name;
    return act.getClip().duration;
  }
  removeUnit(uidKey) {
    const u = this.unitObjs.get(uidKey);
    if (u) { this.scene.remove(u.obj); this.unitObjs.delete(uidKey); }
  }
  markDead(uidKey) {
    const x = this.unitObjs.get(uidKey);
    if (!x) return;
    x.dead = true;
    const dur = this.playClip(uidKey, 'Fall', true);
    x.deadAnimT = dur || 0.54;
  }
  setUnitPos(uidKey, u, v, yaw) {
    const x = this.unitObjs.get(uidKey);
    if (!x || x.dead) return;
    if (yaw != null) {
      // 敌兵按路线朝向（塔/英雄 baseYaw 固定面向相机，不随 yaw 旋转）
      let d = (-yaw) - x.obj.rotation.y;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      x.obj.rotation.y += d * 0.25;
      x.baseYaw = x.obj.rotation.y;
    }
    this.place(x.obj, u, v);
    x.lastU = u; x.lastV = v;
  }
  // R19 程序化表现动作（仅表现层，simTime 驱动：暂停冻结/倍速一致；不作用于带 clips/ReleasePoint 的动态模型）
  applyProc(x) {
    if (!x || x.dead || !x.obj) return;
    if (x.mixer || x.releaseObj) return; // 已有 clips/treb/jelme 驱动：不替代不冲突
    const t = this.simTime, size = x.size || 40, ph = x.procPhase || 0, k = x.kind;
    let dx = 0, dy = 0, sf = 1, sway = 0;
    if (k === 'tower') {
      sway = Math.sin(t * 1.3 + ph) * 0.045; dx = Math.sin(t * 1.3 + ph) * 0.8; // 待机轻摆
      const at = t - x.attackAt;
      if (at >= 0 && at < 0.32) { const p = 1 - at / 0.32; dy = size * 0.055 * p * p; sf = 1 - 0.06 * p * p; } // 攻击后坐
    } else if (k === 'hero') {
      dy = -Math.abs(Math.sin(t * 2.3 + ph)) * size * 0.055; // 驻守上下浮动
      sf = 1 + 0.02 * Math.sin(t * 2.3 + ph); sway = Math.sin(t * 1.8 + ph) * 0.06;
    } else if (k === 'enemy') {
      if (x.isBossRec) {
        sf = 1 + 0.03 * Math.sin(t * 2.8 + ph); // Boss 阶段脉冲
        const pt = t - x.pulseAt;
        if (pt >= 0 && pt < 0.6) sf += 0.12 * (1 - pt / 0.6);
      } else {
        dy = -Math.abs(Math.sin(t * 6.4 + ph)) * size * 0.045; // 行军轻弹
        sf = 1 + 0.015 * Math.sin(t * 6.4 + ph);
        const atk = t - x.attackAt;
        if (atk >= 0 && atk < 0.3) dy += size * 0.05 * (atk < 0.15 ? 1 : (0.3 - atk) / 0.15); // 攻击前倾（压缩为前移）
      }
      const ht = t - x.hitAt;
      if (ht >= 0 && ht < 0.16) sf *= 1 + 0.08 * (1 - ht / 0.16); // 受击弹一下（闪白由 flash 保留）
    }
    this.place(x.obj, x.lastU + dx, x.lastV + dy);
    x.obj.rotation.y = (x.baseYaw || 0) + sway;
    x.obj.scale.setScalar((x.baseScale || 1) * sf);
  }
  flashUnit(uidKey) {
    const x = this.unitObjs.get(uidKey);
    if (x) { x.flash = 0.12; x.hitAt = this.simTime; }
    this.playClip(uidKey, 'Hit', true);
  }
  // ReleasePoint 世界坐标 → 屏幕（释放瞬间调用，弹体起点与模型一致）
  releasePointScreen(uidKey, out) {
    const x = this.unitObjs.get(uidKey);
    if (!x || !x.releaseObj) return null;
    x.obj.updateWorldMatrix(true, true);
    x.releaseObj.getWorldPosition(this._pv);
    return this.worldToScreen(this._pv, out || [0, 0]);
  }

  addFx(row, u, v, size, dur, rot) {
    if (this.lowFx && ![0, 3, 4, 6].includes(row)) return;
    this.fx.push({ row, u, v, size, t0: this.simTime, t1: this.simTime + dur, rot: rot || 0 });
    if (this.fx.length > 90) this.fx.splice(0, this.fx.length - 90);
  }
  addNumber(u, v, text, color) {
    const now = this.simTime, col = color || '#ffed8d';
    const isNeg = /^-\d+$/.test(text);
    // 密集交火合并/错位：同色、短时间窗、近邻的伤害飘字累加合并，避免成团
    for (let i = this.numbers.length - 1; i >= 0; i--) {
      const n = this.numbers[i];
      if (now - n.t0 > 0.22 || n.color !== col) continue;
      if (Math.abs(n.u - u) > 22 || Math.abs(n.v - v) > 34) continue;
      if (isNeg && n.neg) {
        n.sum = (n.sum || parseInt(n.text.slice(1), 10) || 0) + (parseInt(text.slice(1), 10) || 0);
        n.text = '-' + n.sum; n.t0 = now; n.t1 = now + 0.62; n.hits = (n.hits || 1) + 1;
        if (n.hits > 4) { n.u = u + ((n.hits % 2) ? 6 : -6); n.hits = 1; } // 多次合并后轻微错位
        return;
      }
    }
    // 同位置并行飘字错位：按当前活跃数横向交替偏移
    let k = 0;
    for (const n of this.numbers) if (now - n.t0 < 0.22 && Math.abs(n.v - v) < 26 && Math.abs(n.u - u) < 26) k++;
    const jitter = k ? ((k % 3) - 1) * 9 : 0;
    this.numbers.push({ u: u + jitter, v: v - (k % 2) * 7, text, color: col, t0: now, t1: now + 0.68, vy: -30, neg: isNeg });
    if (this.numbers.length > 16) this.numbers.splice(0, this.numbers.length - 16); // 上限 16 条
  }

  // 事件 → 特效/动画（弹体由 syncProjectiles 按引擎同源状态绘制）
  handleEvent(ev, view, proj, battle) {
    const P = (x, y) => proj(x, y);
    switch (ev.type) {
      case 'attackCharge': {
        const [x, y] = P(ev.x, ev.y);
        this.addFx(6, x, y - 20, 40, Math.min(0.6, ev.chargeDur || 0.5));
        this.playClip(ev.owner, 'Attack', true);
        if (this.unitObjs.get(ev.owner)) this.unitObjs.get(ev.owner).attackAt = this.simTime; // R19 后坐/前倾
        if (ev.ownerDef === 'v2_sapper') this.trebPose(ev.owner, 0.16, false); // F03：拉角
        // H10/H09：驻守英雄拉弓（只在真实 charge 事件）
        if (battle && battle.heroStates) {
          const hero = battle.heroStates.find(h => h.stationedTowerUid === ev.owner);
          if (hero && (hero.id === 'hero_jelme' || hero.id === 'hero_jebe')) this.heroDraw('hero:' + hero.id, Math.min(1, (ev.chargeDur || 0.5) * 1.2), false);
        }
        break;
      }
      case 'attackRelease': {
        if (ev.ownerDef === 'v2_sapper') { this.trebPose(ev.owner, -0.16, true); this._trebResetAt = (this._trebResetAt || {}); this._trebResetAt[ev.owner] = this.simTime + 0.5; }
        // H10/H09：松弦只在真实 attackRelease（短暂演出后复位）
        if (battle && battle.heroStates) {
          const hero = battle.heroStates.find(h => h.stationedTowerUid === ev.owner);
          if (hero && (hero.id === 'hero_jelme' || hero.id === 'hero_jebe')) {
            this.heroDraw('hero:' + hero.id, 1, true);
            this._drawResetAt = (this._drawResetAt || {});
            this._drawResetAt[hero.id] = this.simTime + 0.3;
          }
        }
        break;
      }
      case 'shot': this.playClip(ev.tower, ev.unit === 'v2_sapper' ? 'Attack' : 'Attack', true); if (this.unitObjs.get(ev.tower)) this.unitObjs.get(ev.tower).attackAt = this.simTime; break;
      case 'hit': {
        const [x, y] = P(ev.x, ev.y);
        this.addFx(4, x, y - 14, 34, 0.3);
        this.addNumber(x, y - 30, (ev.crit ? '暴击 ' : '') + '-' + ev.dmg, ev.crit ? '#ffb02e' : '#ffed8d');
        this.flashUnit(ev.enemy);
        break;
      }
      case 'dot': {
        const [x, y] = P(ev.x, ev.y);
        this.addNumber(x + 8, y - 22, '-' + ev.dmg, '#ff9d5b');
        break;
      }
      case 'impact': {
        const [x, y] = P(ev.x, ev.y);
        this.addFx(7, x, y, (ev.radius * 2 + 14) * view.scale * 0.6 + 30, 0.4);
        break;
      }
      case 'kill': {
        const [x, y] = P(ev.x, ev.y);
        this.addFx(8, x, y - 10, 46, 0.5);
        this.addNumber(x, y - 44, '+' + ev.gold, '#ffda84');
        this.markDead(ev.enemy);
        break;
      }
      case 'stormStart': {
        this.stormTint = ev.dur || 10;
        break;
      }
      case 'stormEnd': {
        this.stormTint = 0;
        break;
      }
      case 'leak': {
        const [x, y] = P(50, 168);
        this.addFx(9, x, y, 90, 0.5);
        this.addNumber(x, y - 40, '-' + ev.leak + ' 城防', '#ff6a4d');
        break;
      }
      case 'ultCast': {
        const [sx, sy] = P(ev.sx, ev.sy);
        this.addFx(6, sx, sy, 70, 0.6);
        break;
      }
      case 'towerDamaged': {
        const [x, y] = P(ev.x, ev.y);
        this.addNumber(x, y - 44, '-' + ev.dmg, '#ff8a6a');
        break;
      }
      case 'towerDown': {
        const [x, y] = P(ev.x, ev.y);
        this.addFx(7, x, y - 10, 60, 0.5);
        this.addNumber(x, y - 40, '守军阵亡', '#ff6a4d');
        this.removeUnit(ev.tower);
        break;
      }
      case 'bossPhase': {
        const [x, y] = P(ev.x, ev.y);
        this.addFx(9, x, y, 120, 0.6);
        const br = ev.boss && this.unitObjs.get(ev.boss); if (br) br.pulseAt = this.simTime;
        break;
      }
      case 'bossSkill': {
        const [x, y] = P(ev.x || 50, ev.y || 100);
        this.addFx(7, x, y, 80, 0.5);
        break;
      }
      case 'siege': {
        const [x, y] = P(ev.x, ev.y);
        this.addFx(9, x, y, 110, 0.55);
        this.addFx(5, x, y, 70, 0.5);
        break;
      }
    }
  }

  // 弹体：与 engine.projectiles 同源（追踪弹实时目标现位 / 落点弹固定点）
  drawProjectiles(ctx, engine, proj) {
    for (const pr of engine.projectiles) {
      const t = Math.max(0, Math.min(1, (engine.time - pr.tRelease) / pr.flight));
      let tx = pr.tx, ty = pr.ty;
      if (pr.kind === 'direct' && pr.targetUid) {
        const e = engine.enemies.find(x => x.uid === pr.targetUid);
        if (e) { tx = e.x; ty = e.y; }
      }
      const [sx, sy] = proj(pr.sx, pr.sy);
      const [dx, dy] = proj(tx, ty);
      const x = sx + (dx - sx) * t;
      let y = sy + (dy - sy) * t;
      const rot = Math.atan2(dy - sy, dx - sx);
      const rock = pr.kind === 'splash';
      if (rock) y -= 4 * 42 * t * (1 - t);
      const frame = Math.min(7, Math.floor(8 * t));
      const s = rock ? 30 : 34;
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
      ctx.drawImage(this.fxImg, frame * 160, (rock ? 1 : 0) * 160, 160, 160, -s / 2, -s / 2, s, s);
      ctx.restore();
      if (rock && pr.aoeRadius) {
        ctx.save(); ctx.globalAlpha = 0.35 * (1 - t) + 0.15;
        ctx.strokeStyle = '#ff5533'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(dx, dy, pr.aoeRadius * this.viewScale, 0, 7); ctx.stroke();
        ctx.restore();
      }
    }
  }

  advance(simDt) {
    this.simTime += simDt;
    if (this._drawResetAt) {
      for (const [hid, at] of Object.entries(this._drawResetAt)) {
        if (this.simTime >= at) { this.heroDraw('hero:' + hid, 0, false); delete this._drawResetAt[hid]; }
      }
    }
    if (this._trebResetAt) {
      for (const [tid, at] of Object.entries(this._trebResetAt)) {
        if (this.simTime >= at) { this.trebPose(tid, 0, false); delete this._trebResetAt[tid]; }
      }
    }
    // 动画推进（同一模拟时钟；死亡动画播完移除）
    for (const [uidKey, x] of this.unitObjs) {
      if (x.mixer) x.mixer.update(simDt);
      if (x.dead) {
        x.deadAnimT -= simDt;
        if (x.deadAnimT <= 0) this.removeUnit(uidKey);
        continue;
      }
      // 攻击/受击一次性动作结束后回行军
      if (x.current === 'Attack' || x.current === 'Hit') {
        const act = x.actions[x.current];
        if (act && !act.isRunning()) {
          const idle = x.actions['March'] || x.actions['Idle'];
          if (idle) { idle.reset().play(); x.current = idle === x.actions['March'] ? 'March' : 'Idle'; }
        }
      }
      if (x.flash > 0) {
        x.flash -= simDt;
        const on = x.flash > 0;
        x.obj.traverse(o => { if (o.isMesh && o.material) { o.material.emissive = o.material.emissive || new T.Color(0); o.material.emissive.setHex(on ? 0x662222 : 0x000000); } });
      }
    }
  }

  render3d() {
    if (this.contextLost || !this.cam) return;
    this.frameIdx++;
    // R19 程序化表现动作（按 simTime；暂停冻结/倍速一致；仅表现不改逻辑）
    for (const x of this.unitObjs.values()) this.applyProc(x);
    if (!this.skip3d || this.frameIdx % 2 === 0) this.renderer.render(this.scene, this.cam);
  }

  drawOverlay(ctx) {
    const now = this.simTime;
    for (let i = this.fx.length - 1; i >= 0; i--) {
      const f = this.fx[i];
      const t = (now - f.t0) / (f.t1 - f.t0);
      if (t >= 1) { this.fx.splice(i, 1); continue; }
      const frame = Math.min(7, Math.floor(8 * t));
      ctx.save(); ctx.translate(f.u, f.v); ctx.rotate(f.rot);
      ctx.globalAlpha = Math.min(1, (1 - t) * 2.2);
      ctx.drawImage(this.fxImg, frame * 160, f.row * 160, 160, 160, -f.size / 2, -f.size / 2, f.size, f.size);
      ctx.restore();
    }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let i = this.numbers.length - 1; i >= 0; i--) {
      const n = this.numbers[i];
      const t = (now - n.t0) / (n.t1 - n.t0);
      if (t >= 1) { this.numbers.splice(i, 1); continue; }
      const y = Math.max(18, n.v + n.vy * t * (n.t1 - n.t0)); // 顶部安全边内，不裁切
      ctx.globalAlpha = Math.min(1, (1 - t) * 2.5);
      ctx.font = '800 ' + (n.hits > 1 ? 16 : 14) + 'px "Microsoft YaHei", sans-serif';
      ctx.lineWidth = 3; ctx.strokeStyle = '#26150d';
      ctx.strokeText(n.text, n.u, y);
      ctx.fillStyle = n.color;
      ctx.fillText(n.text, n.u, y);
      ctx.globalAlpha = 1;
    }
  }

  // 单位同步（模型/动画）
  syncUnits(engine, proj, unitSizeFn) {
    const seen = new Set();
    const lanes = computeLaneOffsets(engine.enemies, unitSizeFn('enemy'));
    for (const e of engine.enemies) {
      if (e.dead) continue;
      seen.add(e.uid);
      const [lx, ly] = proj(e.x, e.y);
      const lo = lanes.get(e.uid);
      const u = lx + (lo ? lo.dx : 0), v = ly + (lo ? lo.dy : 0); // 视觉错位：不改逻辑坐标/路径/命中
      if (!this.unitObjs.has(e.uid)) {
        const isElephant = e.enemyId === 'enemy_delhi_elephant';
        const size = unitSizeFn('enemy') * (isElephant ? 1.96 : e.isBoss ? 1.55 : 1);
        this.spawnUnit(e.uid, e.enemyId, 1, u, v, size, e.r, 'enemy', e.phase);
        const r0 = this.unitObjs.get(e.uid); if (r0) { r0.isBossRec = !!e.isBoss; }
      } else {
        const cur = this.unitObjs.get(e.uid);
        if (e.isBoss && cur && cur._phase !== e.phase) {
          this.removeUnit(e.uid);
          const size = unitSizeFn('enemy') * 1.55;
          this.spawnUnit(e.uid, e.enemyId, 1, u, v, size, e.r, 'enemy', e.phase);
          const x = this.unitObjs.get(e.uid); if (x) { x._phase = e.phase; x.isBossRec = true; }
        } else {
          this.setUnitPos(e.uid, u, v, e.r);
        }
      }
    }
    for (const t of engine.towers) {
      seen.add(t.uid);
      const [u, v] = proj(t.x, t.y);
      const modelId = engine.units[t.unitId].towerModel(t.level);
      const key = t.uid;
      const cur = this.unitObjs.get(key);
      if (!cur || cur._modelId !== modelId + ':' + t.level) {
        this.removeUnit(key);
        this.spawnUnit(key, modelId, t.level, u, v, unitSizeFn('tower'), 0, 'tower');
        const x = this.unitObjs.get(key);
        if (x) { x._modelId = modelId + ':' + t.level; if (x.actions['Idle']) { x.actions['Idle'].play(); x.current = 'Idle'; } }
      } else {
        this.setUnitPos(key, u, v, null);
      }
    }
    // 英雄驻守（heroStates 逐个；模型按 hs.id 精确 assetId）
    for (const hs of engine.heroStates || []) {
      if (!hs.stationedTowerUid || !(engine._unlockedSet && engine._unlockedSet[hs.id])) continue;
      const t = engine.towers.find(x => x.uid === hs.stationedTowerUid);
      if (!t) continue;
      const key = 'hero:' + hs.id;
      seen.add(key);
      const [tx, ty] = proj(t.x, t.y);
      const hsize = unitSizeFn('hero');
      const u = tx - hsize * 0.28, v = ty - hsize * 0.30; // 英雄视觉错位至塔侧上方，避免与塔模重叠
      if (!this.unitObjs.has(key)) {
        this.spawnUnit(key, hs.id, 1, u, v, hsize, 0, 'hero');
      } else {
        this.setUnitPos(key, u, v, null);
      }
    }
    for (const [uidKey, x] of this.unitObjs) {
      if (!seen.has(uidKey) && !x.dead) this.removeUnit(uidKey);
    }
  }
}
