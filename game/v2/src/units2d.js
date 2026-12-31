// v2 降级渲染（Canvas 2D 精灵图集）：R2 增量格式全量接入。
// 数据源：assets/fallback/ 下 manifest.json(旧5组) + manifest-r2.json(角色10组) + manifest-r2-towers.json(塔12组)。
// 纯采样函数遵循艺术家 sample.mjs/r2.mjs 语义（f.x/f.y/f.px/f.py 脚点、动作内序号→全表映射、released 门闩仅真实 charge）。
// 授时：全部使用模拟时钟 advance(simDt)；释放/伤害的裁定权在引擎事件，本层只演出。
const DIR_FALLBACK = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];

// ---- 纯函数（与 fallback/sample.mjs 同源语义，内联以避免运行时模块路径依赖） ----
function sampleFrame(map, dir, clip, t, released) {
  if (clip === 'Idle' || !map.times[clip]) {
    clip = map.times.March ? 'March' : 'Attack';
    if (clip !== 'March') t = 0;
  }
  if (clip === 'Attack' && released != null) {
    if (!released && map.releaseTime === 0) return rawFrame(map, dir, 'March', 0);
    t = released ? Math.max(map.releaseTime, t) : Math.min(map.releaseTime - 1e-5, t);
  }
  return rawFrame(map, dir, clip, t);
}
function rawFrame(map, dir, clip, t) {
  const keys = map.times[clip];
  if (!keys || !map.dirs.includes(dir)) return null;
  const at = Math.max(0, t) % (clip === 'March' ? map.clips.March : Infinity);
  let idx = map.dirs.indexOf(dir) * (map.frames.length / map.dirs.length);
  for (const [name, seq] of Object.entries(map.times)) {
    if (name === clip) break;
    idx += seq.length;
  }
  for (let j = 1; j < keys.length && keys[j] <= at + 1e-9; j++) idx++;
  return map.frames[idx];
}
function sampleDir(map, dx, dy, last) {
  if (dx === 0 && dy === 0) return last || 'E';
  return map.dirs[((Math.round(Math.atan2(dy, dx) * 4 / Math.PI)) + 8) % 8] || last || 'E';
}

// 轻量视觉错位（仅渲染位置）：同路近邻敌兵按纵向间距分车道横向错开，避免同点堆叠互遮；不改逻辑坐标/路径/命中
// 返回 uid -> {dx, dy}（屏幕 px 偏移）；车道序列 0, +1, -1, +2, -2 ...
export function computeLaneOffsets(enemies, sizePx) {
  const out = new Map();
  const alive = (enemies || []).filter(e => !e.dead);
  const laneStep = Math.max(7, Math.min(18, (sizePx || 40) * 0.38));
  const spacing = 4.6; // 逻辑单位（约一个棋子身位）内视为近邻
  const groups = new Map();
  for (const e of alive) {
    const key = e.routeIdx || 0;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(e);
  }
  for (const list of groups.values()) {
    list.sort((a, b) => (a.s || 0) - (b.s || 0));
    let cluster = [];
    const flush = () => {
      if (!cluster.length) return;
      cluster.forEach((e, i) => {
        const lane = i === 0 ? 0 : (i % 2 ? (i + 1) / 2 : -(i / 2));
        const r = e.r || 0;
        const nx = -Math.sin(r), ny = Math.cos(r);
        out.set(e.uid, { dx: nx * lane * laneStep, dy: ny * lane * laneStep * 0.82, lane });
      });
      cluster = [];
    };
    for (const e of list) {
      if (cluster.length && Math.abs((e.s || 0) - (cluster[cluster.length - 1].s || 0)) > spacing) flush();
      cluster.push(e);
    }
    flush();
  }
  return out;
}

export class SpriteUnits {
  constructor() {
    this.sheets = null;          // Map key -> manifest entry（合并三清单）
    this.cache = new Map();      // key -> {img, map, lastUse}（LRU，受控回收）
    this.cacheCap = 8;          // LRU 上限（约 63MiB 解码），在场键不淘汰、可临时超出
    this.units = new Map();      // uid -> rec
    this.simTime = 0;
    this.base = './assets/fallback/';
    this._loadSeq = 0;
  }
  async loadManifest(base) {
    this.base = base || this.base;
    const lists = [];
    for (const f of ['manifest.json', 'manifest-r2.json', 'manifest-r2-towers.json']) {
      try {
        const r = await fetch(this.base + f);
        if (r.ok) lists.push(await r.json());
      } catch (e) { /* 清单缺失则仅用可用组 */ }
    }
    // r6 增量索引（美术交付 index-r6.json：append-unique + 按关 batches + byLevel 映射）
    try {
      const r = await fetch(this.base + 'index-r6.json');
      if (r.ok) {
        this.r6index = await r.json();
        this.r6Loaded = new Set(); // 已并入的 batch 文件
      }
    } catch (e) { /* 无增量索引则仅基线 */ }
    const index = new Map();
    for (const m of lists.flat()) {
      const key = m.assetId + ':' + m.level;
      if (!index.has(key)) index.set(key, m);
    }
    // HEAVY07 替换层：校验被替项 sha256/mapSha256 与 operation 后按原键覆盖（不拼表；失败沿用旧图）
    try {
      const r = await fetch(this.base + 'override-heavy-v2.json');
      if (r.ok) {
        const d = await r.json();
        const oldE = index.get(d.key);
        const next = d.replacement;
        if (oldE && d.operation === 'replace' &&
            oldE.sha256 === d.supersedes.sha256 && oldE.mapSha256 === d.supersedes.mapSha256 &&
            next.assetId + ':' + next.level === d.key) {
          const okPng = await this._verifySha(this.base + next.file, next.sha256);
          const okMap = await this._verifySha(this.base + next.map, next.mapSha256);
          if (okPng && okMap) { index.set(d.key, next); this.overrideApplied = d.key; }
        }
      }
    } catch (e) { /* 替换层缺失/校验失败：沿用旧表 */ }
    this.sheets = index;
  }
  async _verifySha(url, expect) {
    // XHS 离线包：资源在构建期内嵌并经构建校验，无二进制 fetch；直接信任内嵌条目
    if (typeof window !== 'undefined' && window.__V2_XHS_SKIP_SHA__) return true;
    try {
      const buf = await fetch(url).then(r => r.ok ? r.arrayBuffer() : null);
      if (!buf) return false;
      if (globalThis.crypto && crypto.subtle && crypto.subtle.digest) {
        const digest = await crypto.subtle.digest('SHA-256', buf);
        return [...new Uint8Array(digest)].map(x => x.toString(16).padStart(2, '0')).join('') === expect;
      }
      return this._sha256Bytes(new Uint8Array(buf)) === expect;
    } catch (e) { return false; }
  }
  _sha256Bytes(bytes) {
    const K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
    const h = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19].map(x => x | 0);
    const l = bytes.length, ml = l * 8;
    const padded = new Uint8Array((((l + 8) >> 6) << 6) + 64);
    padded.set(bytes); padded[l] = 0x80;
    const dv = new DataView(padded.buffer);
    dv.setUint32(padded.length - 8, Math.floor(ml / 0x100000000), false);
    dv.setUint32(padded.length - 4, ml >>> 0, false);
    const w = new Int32Array(64);
    const rr = (x, n) => (x >>> n) | (x << (32 - n));
    for (let b = 0; b < padded.length; b += 64) {
      for (let i = 0; i < 16; i++) w[i] = dv.getInt32(b + i * 4, false);
      for (let i = 16; i < 64; i++) {
        const s0 = rr(w[i-15],7) ^ rr(w[i-15],18) ^ (w[i-15]>>>3);
        const s1 = rr(w[i-2],17) ^ rr(w[i-2],19) ^ (w[i-2]>>>10);
        w[i] = (w[i-16] + s0 + w[i-7] + s1) | 0;
      }
      let a=h[0],b2=h[1],c=h[2],d=h[3],e=h[4],f=h[5],g=h[6],hh=h[7];
      for (let i = 0; i < 64; i++) {
        const S1 = rr(e,6) ^ rr(e,11) ^ rr(e,25);
        const ch = (e & f) ^ (~e & g);
        const t1 = (hh + S1 + ch + K[i] + w[i]) | 0;
        const S0 = rr(a,2) ^ rr(a,13) ^ rr(a,22);
        const maj = (a & b2) ^ (a & c) ^ (b2 & c);
        const t2 = (S0 + maj) | 0;
        hh=g; g=f; f=e; e=(d+t1)|0; d=c; c=b2; b2=a; a=(t1+t2)|0;
      }
      h[0]=(h[0]+a)|0; h[1]=(h[1]+b2)|0; h[2]=(h[2]+c)|0; h[3]=(h[3]+d)|0;
      h[4]=(h[4]+e)|0; h[5]=(h[5]+f)|0; h[6]=(h[6]+g)|0; h[7]=(h[7]+hh)|0;
    }
    return h.map(x => (x >>> 0).toString(16).padStart(8, '0')).join('');
  }
  // r6 增量：按当前关 id 加载对应 batches（首次进入该关时合并；LRU 与换关释放见 atlasFor/clearBattle）
  async ensureLevelBatches(levelId) {
    if (!this.r6index || !levelId || this._r6Level === levelId) return;
    this._r6Level = levelId;
    const entry = this.r6index.byLevel && this.r6index.byLevel[levelId];
    if (!entry) return;
    const files = entry.batches || [];
    for (const f of files) {
      if (this.r6Loaded.has(f)) continue;
      try {
        const r = await fetch(this.base + f);
        if (!r.ok) continue;
        const list = await r.json();
        for (const m of (Array.isArray(list) ? list : [])) {
          const key = m.assetId + ':' + m.level;
          if (!this.sheets.has(key)) this.sheets.set(key, m); // append-unique：不覆盖既有 27 组
        }
        this.r6Loaded.add(f);
      } catch (e) { /* 单 batch 失败跳过 */ }
    }
  }
  lookupKey(assetId, level, phase) {
    // boss_jalal：level1/2 = 真实 phase1/2（R2.md：两张不能都当 level1）
    if (assetId === 'boss_jalal') return 'boss_jalal:' + (phase || 1);
    return assetId + ':' + (level || 1);
  }
  async atlasFor(assetId, level, phase) {
    const key = this.lookupKey(assetId, level, phase);
    const hit = this.cache.get(key);
    if (hit) { hit.lastUse = ++this._loadSeq; return hit; }
    if (!this.sheets) return null;
    const entry = this.sheets.get(key);
    if (!entry) return null;
    const [img, map] = await Promise.all([
      new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = this.base + entry.file; }),
      fetch(this.base + entry.map).then(r => r.ok ? r.json() : null).catch(() => null),
    ]);
    if (!img || !map) return null;
    // 受控回收：超出上限时淘汰最久未用，但【不淘汰当前在场/死亡过渡中的键】
    this._trimCache();
    const rec = { img, map, lastUse: ++this._loadSeq };
    this.cache.set(key, rec);
    return rec;
  }
  clearBattle() { this.cache.clear(); this.units.clear(); this._loadSeq = 0; this._r6Level = null; }
  activeKeys() { const a = new Set(); for (const u of this.units.values()) if (u._key) a.add(u._key); return a; }
  _trimCache() {
    const active = this.activeKeys();
    while (this.cache.size > this.cacheCap) {
      let oldest = null;
      for (const [k, v] of this.cache) if (!active.has(k) && (!oldest || v.lastUse < oldest[1].lastUse)) oldest = [k, v];
      if (!oldest) break; // 全部在场：暂不淘汰，等离场后由 trim 回收
      this.cache.delete(oldest[0]);
    }
  }
  // 解码内存估算（单张 = w*h*4 RGBA8）
  decodedBytes() { let b = 0; for (const v of this.cache.values()) if (v.img) b += v.img.naturalWidth * v.img.naturalHeight * 4; return b; }

  // ---- 与 Scene 兼容的接口 ----
  spawnUnit(uidKey, modelId, level, u, v, size, yaw, kind, phase) {
    const assetId = modelId;
    let ph = 0; for (let i = 0; i < uidKey.length; i++) ph = (ph * 31 + uidKey.charCodeAt(i)) % 628;
    const rec = { uid: uidKey, assetId, level: Math.min(3, level || 1), phase: phase || 1, u, v, size, dir: 'S', clip: kind === 'enemy' ? 'March' : 'Idle', clipT: 0, released: undefined, dead: false, deadT: 0, kind, ready: false, procPhase: ph / 100, isBossRec: false, _key: this.lookupKey(assetId, Math.min(3, level || 1), phase || 1) };
    this.units.set(uidKey, rec);
    this.atlasFor(assetId, rec.level, rec.phase).then(a => { const r = this.units.get(uidKey); if (r && a) { r.ready = true; if (r._key !== this.lookupKey(r.assetId, r.level, r.phase)) r._key = this.lookupKey(r.assetId, r.level, r.phase); } });
    return rec;
  }
  setUnitPos(uidKey, u, v, yaw) {
    const r = this.units.get(uidKey);
    if (!r || r.dead) return;
    // 方向取累计位移（不用逐帧阈值，低速走位不丢向）——R2.md 要求
    const dx = u - r.u, dy = v - r.v;
    const a = this.cache.get(r._key);
    if (a) r.dir = sampleDir(a.map, dx, dy, r.dir);
    else r.dir = DIR_FALLBACK[((Math.round(Math.atan2(dy, dx) * 4 / Math.PI)) + 8) % 8] || r.dir;
    r.u = u; r.v = v;
  }
  // 真实 charge 事件：进入 Attack；released 门闩在 attackRelease/shot 时置真（仅视觉，逻辑归引擎）
  playClip(uidKey, name) {
    const r = this.units.get(uidKey);
    if (!r || r.dead) return 0;
    if (name === 'Attack') { r.clip = 'Attack'; r.clipT = 0; r.released = false; return 0.9; }
    if (name === 'Hit') { r.clip = 'Hit'; r.clipT = 0; return 0.32; }
    if (name === 'March' || name === 'Idle') { r.clip = 'Idle'; r.released = undefined; }
    return 0;
  }
  markReleased(uidKey) { const r = this.units.get(uidKey); if (r && r.clip === 'Attack') r.released = true; }
  markDead(uidKey) {
    const r = this.units.get(uidKey);
    if (!r) return;
    r.dead = true; r.deadT = 0; r.clip = 'Fall'; r.clipT = 0; r.released = undefined;
  }
  removeUnit(uidKey) { this.units.delete(uidKey); }
  flashUnit(uidKey) { this.playClip(uidKey, 'Hit'); }
  releasePointScreen(uidKey) {
    const r = this.units.get(uidKey);
    if (!r) return null;
    const a = this.cache.get(r._key);
    if (!a || !a.map.releases || !a.map.releases[r.dir]) return [r.u, r.v - r.size * 0.5];
    const p = a.map.releases[r.dir], k = r.size / (a.map.nominal || 77);
    return [r.u + p.dx * k, r.v + p.dy * k];
  }
  // 同模拟钟授时（与 GLB 档一致：仅由 loop 的 dtSim 驱动）
  advance(simDt) {
    this.simTime += simDt;
    for (const [uid, r] of this.units) {
      const a = this.cache.get(r._key);
      const clips = (a && a.map.clips) || { March: 0.64, Attack: 0.9, Hit: 0.32, Fall: 0.54 };
      if (r.dead) {
        r.deadT += simDt;
        if (r.clip === 'Fall') r.clipT += simDt;
        if (r.deadT > (clips.Fall || 0.54) + 0.4) this.units.delete(uid);
        continue;
      }
      if (r.clip === 'Attack' || r.clip === 'Hit') {
        r.clipT += simDt;
        const dur = clips[r.clip] || 0.9;
        if (r.clipT >= dur) { r.clip = 'Idle'; r.clipT = 0; r.released = undefined; }
      }
    }
  }
  draw(ctx) {
    // 两层绘制：先统一画脚影（互不抢层），再按 y（远→近）排序画棋子本体，同点堆叠时近者在上
    const list = [...this.units.values()];
    ctx.save();
    for (const r of list) {
      if (r.kind === 'tower' || r.kind === 'hero') continue; // 塔/英雄阴影随本体层
      ctx.globalAlpha = r.dead ? Math.max(0.1, 1 - Math.max(0, r.deadT - 0.54) / 0.4) * 0.8 : 0.8;
      ctx.fillStyle = 'rgba(35,24,8,0.32)';
      ctx.beginPath(); ctx.ellipse(r.u, r.v, r.size * 0.26, r.size * 0.11, 0, 0, 7); ctx.fill();
    }
    ctx.restore();
    const order = list.slice().sort((a, b) => ((a.dead ? 0 : 1) - (b.dead ? 0 : 1)) || (a.v - b.v));
    const t = this.simTime;
    for (const r of order) {
      const a = this.cache.get(r._key);
      if (!a) { this.drawPlaceholder(ctx, r, true); continue; }
      const clip = r.clip === 'Idle' ? 'March' : r.clip;
      const f = sampleFrame(a.map, r.dir, clip, r.clipT, r.released);
      if (!f) { this.drawPlaceholder(ctx, r, true); continue; }
      // R19 程序化表现动作（仅视觉；simTime 驱动：暂停冻结/倍速一致；不改逻辑/释放点）
      let dx = 0, dy = 0, sf = 1;
      if (!r.dead) {
        const ph = r.procPhase || 0, sz = r.size || 36;
        if (r.kind === 'tower') { dx = Math.sin(t * 1.3 + ph) * 0.8; if (clip === 'Attack') { const p = Math.min(1, (r.clipT || 0) / 0.36); dy = sz * 0.05 * p; sf = 1 - 0.05 * p; } }
        else if (r.kind === 'hero') { dy = -Math.abs(Math.sin(t * 2.3 + ph)) * sz * 0.055; sf = 1 + 0.02 * Math.sin(t * 2.3 + ph); }
        else if (r.kind === 'enemy') {
          if (r.isBossRec) sf = 1 + 0.03 * Math.sin(t * 2.8 + ph);
          else { dy = -Math.abs(Math.sin(t * 6.4 + ph)) * sz * 0.045; sf = 1 + 0.015 * Math.sin(t * 6.4 + ph); if (clip === 'Attack') dy += sz * 0.04 * Math.min(1, (r.clipT || 0) / 0.2); }
          if (clip === 'Hit' && (r.clipT || 0) < 0.16) sf *= 1 + 0.08 * (1 - (r.clipT || 0) / 0.16);
        }
      }
      const k = (r.size / (a.map.nominal || 77)) * sf;
      ctx.save();
      if (r.dead) ctx.globalAlpha = Math.max(0, 1 - Math.max(0, r.deadT - 0.54) / 0.4);
      if (r.kind === 'tower' || r.kind === 'hero') {
        ctx.fillStyle = 'rgba(35,24,8,0.30)';
        ctx.beginPath(); ctx.ellipse(r.u + dx, r.v + dy, r.size * sf * 0.28, r.size * sf * 0.12, 0, 0, 7); ctx.fill();
      }
      // 严格 f.x/f.y/f.px/f.py：脚点是模型底面中心投影，可为可见像素外
      ctx.drawImage(a.img, f.x, f.y, a.map.tile, a.map.tile, r.u + dx - f.px * k, r.v + dy - f.py * k, a.map.tile * k, a.map.tile * k);
      ctx.restore();
    }
  }
  drawPlaceholder(ctx, r, skipShadow) {
    ctx.save();
    ctx.globalAlpha = r.dead ? 0.4 : 0.9;
    if (!skipShadow) {
      ctx.fillStyle = 'rgba(35,24,8,0.35)';
      ctx.beginPath(); ctx.ellipse(r.u, r.v, r.size * 0.26, r.size * 0.11, 0, 0, 7); ctx.fill();
    }
    ctx.fillStyle = r.dead ? '#777' : '#8a6a3a';
    ctx.beginPath(); ctx.arc(r.u, r.v - r.size * 0.4, r.size * 0.22, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff5d5';
    ctx.font = '700 ' + Math.max(8, r.size * 0.14) + 'px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(r.assetId.replace(/^enemy_|^boss_/, '').slice(0, 4), r.u, r.v - r.size * 0.4);
    ctx.restore();
  }
  // Boss 阶段换图：保持 uid/脚点/方向/时钟连续（R2.md）
  syncBossPhase(uidKey, phase) {
    const r = this.units.get(uidKey);
    if (!r || r.phase === phase) return;
    r.phase = phase;
    const nk = this.lookupKey(r.assetId, r.level, phase);
    if (nk !== r._key) {
      r._key = nk; r.ready = false;
      this.atlasFor(r.assetId, r.level, phase).then(a => { const x = this.units.get(uidKey); if (x && a) x.ready = true; });
    }
  }
  async syncUnits(engine, proj, unitSizeFn) {
    if (engine && engine.level && engine.level.level) await this.ensureLevelBatches(engine.level.level.id);
    const seen = new Set();
    const lanes = computeLaneOffsets(engine.enemies, unitSizeFn('enemy'));
    for (const e of engine.enemies) {
      if (e.dead) continue;
      seen.add(e.uid);
      const [lx, ly] = proj(e.x, e.y);
      const lo = lanes.get(e.uid);
      const u = lx + (lo ? lo.dx : 0), v = ly + (lo ? lo.dy : 0); // 视觉错位：不改 e.x/e.y
      const isElephant = e.enemyId === 'enemy_delhi_elephant';
      const size = unitSizeFn('enemy') * (isElephant ? 1.96 : e.isBoss ? 1.55 : 1);
      if (e.isBoss) this.syncBossPhase(e.uid, e.phase || 1);
      if (!this.units.has(e.uid)) { const nr = this.spawnUnit(e.uid, e.enemyId, 1, u, v, size, e.r, 'enemy', e.phase || 1); if (nr) nr.isBossRec = !!e.isBoss; }
      else this.setUnitPos(e.uid, u, v, e.r);
    }
    for (const t of engine.towers) {
      seen.add(t.uid);
      const [u, v] = proj(t.x, t.y);
      const udef = engine.units[t.unitId];
      const modelId = udef.towerModel ? udef.towerModel(t.level) : 'kesig_archer';
      const cur = this.units.get(t.uid);
      const key = this.lookupKey(modelId, Math.min(3, t.level), 1);
      if (!cur || cur._key !== key) {
        this.removeUnit(t.uid);
        this.spawnUnit(t.uid, modelId, t.level, u, v, unitSizeFn('tower'), 0, 'tower', 1);
      } else this.setUnitPos(t.uid, u, v, null);
    }
    // 英雄驻守：以 heroStates.id + stationedTowerUid 同步，未驻守不生成实体
    for (const hs of engine.heroStates || []) {
      if (!hs.stationedTowerUid || !(engine._unlockedSet && engine._unlockedSet[hs.id])) continue;
      const t = engine.towers.find(x => x.uid === hs.stationedTowerUid);
      if (!t) continue;
      const uidKey = 'hero:' + hs.id;
      seen.add(uidKey);
      const [tx, ty] = proj(t.x, t.y);
      const size = unitSizeFn('hero');
      const u = tx - size * 0.34, v = ty - size * 0.22; // 英雄错位驻守塔侧，不与塔精灵重叠
      const cur = this.units.get(uidKey);
      const key = this.lookupKey(hs.id, 1, 1);
      if (!cur || cur._key !== key) {
        this.removeUnit(uidKey);
        this.spawnUnit(uidKey, hs.id, 1, u, v, size, 0, 'hero', 1);
      } else this.setUnitPos(uidKey, u, v, null);
    }
    for (const [uid, x] of this.units) if (!seen.has(uid) && !x.dead) this.units.delete(uid);
    this._trimCache();
  }
}
