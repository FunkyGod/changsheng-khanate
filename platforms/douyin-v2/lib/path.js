// v2 路线：折线采样 / 道路距离 / 塔位合法性（逻辑坐标 x:0-100, y:0-178，y 向下）
export class Route {
  constructor(waypoints) {
    this.pts = waypoints.map(p => ({ x: p[0], y: p[1] }));
    this.segs = [];
    let acc = 0;
    for (let i = 0; i < this.pts.length - 1; i++) {
      const a = this.pts[i], b = this.pts[i + 1];
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      this.segs.push({ a, b, len, start: acc, r: Math.atan2(b.y - a.y, b.x - a.x) });
      acc += len;
    }
    this.length = acc;
  }
  // 距路线起点的弧长 s → 坐标与切线角
  at(s) {
    const t = Math.max(0, Math.min(this.length, s));
    for (const seg of this.segs) {
      if (t <= seg.start + seg.len || seg === this.segs[this.segs.length - 1]) {
        const d = t - seg.start;
        return {
          x: seg.a.x + Math.cos(seg.r) * d,
          y: seg.a.y + Math.sin(seg.r) * d,
          r: seg.r,
        };
      }
    }
    const last = this.pts[this.pts.length - 1];
    return { x: last.x, y: last.y, r: 0 };
  }
  // 点 (x,y) 到道路中心线的最近距离
  distTo(x, y) {
    let best = Infinity;
    for (const seg of this.segs) {
      const dx = seg.b.x - seg.a.x, dy = seg.b.y - seg.a.y;
      const t = Math.max(0, Math.min(1, ((x - seg.a.x) * dx + (y - seg.a.y) * dy) / (seg.len * seg.len || 1)));
      best = Math.min(best, Math.hypot(x - (seg.a.x + dx * t), y - (seg.a.y + dy * t)));
    }
    return best;
  }
  // 点 (x,y) 覆盖的路段区间（弧长范围列表，半径 range）
  coverage(x, y, range) {
    const spans = [];
    let cur = null;
    const step = 0.5;
    for (let s = 0; s <= this.length; s += step) {
      const p = this.at(s);
      const inside = Math.hypot(p.x - x, p.y - y) <= range;
      if (inside && !cur) cur = [s, s];
      else if (inside && cur) cur[1] = s;
      else if (!inside && cur) { spans.push(cur); cur = null; }
    }
    if (cur) spans.push(cur);
    // 合并相邻区间
    const merged = [];
    for (const sp of spans) {
      const last = merged[merged.length - 1];
      if (last && sp[0] - last[1] <= step * 1.5) last[1] = sp[1];
      else merged.push([sp[0], sp[1]]);
    }
    return merged;
  }
  coveredLen(x, y, range) {
    return this.coverage(x, y, range).reduce((a, sp) => a + sp[1] - sp[0], 0);
  }
}

// 禁建区
export function inNoBuild(x, y, zones) {
  for (const z of zones || []) {
    if (z.shape === 'circle') {
      if (Math.hypot(x - z.x, y - z.y) <= z.r) return z.id;
    } else if (z.shape === 'rect') {
      if (Math.abs(x - z.x) <= z.w / 2 && Math.abs(y - z.y) <= z.h / 2) return z.id;
    }
  }
  return null;
}

// 44px 圆形触控区（移植 studio/hit.cjs 的径向分离算法，仅移触控区不动模型）
export function hitDisks(pads, view, waypoints, roadWidth, zones) {
  const disks = pads.map(p => ({ id: p.id, x: view.left + p.x * view.scale, y: view.top + p.y * view.scale, r: 22 }));
  for (let k = 0; k < 80; k++) {
    for (let i = 0; i < disks.length; i++) {
      for (let j = 0; j < i; j++) {
        const a = disks[i], b = disks[j];
        const dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy);
        if (d >= 44.1 || !d) continue;
        const f = (44.1 - d) / 2 / d;
        a.x += dx * f; a.y += dy * f; b.x -= dx * f; b.y -= dy * f;
      }
    }
    for (const a of disks) {
      for (const z of zones || []) {
        let dx = (a.x - view.left) / view.scale - z.x, dy = (a.y - view.top) / view.scale - z.y;
        if (z.shape === 'rect') {
          dx -= Math.min(z.w, Math.max(0, dx));
          dy -= Math.min(z.h, Math.max(0, dy));
        }
        const len = Math.hypot(dx, dy), move = 22.2 + ((z.r || 0) - len) * view.scale;
        if (move > 0 && len) { a.x += dx * move / len; a.y += dy * move / len; }
      }
      for (let j = 1; j < waypoints.length; j++) {
        const [x, y] = waypoints[j - 1];
        const dx = waypoints[j][0] - x, dy = waypoints[j][1] - y;
        const u = (a.x - view.left) / view.scale - x, v = (a.y - view.top) / view.scale - y;
        const t = Math.min(1, Math.max(0, (u * dx + v * dy) / (dx * dx + dy * dy)));
        const rx = u - t * dx, ry = v - t * dy, d = Math.hypot(rx, ry);
        const move = 22.3 + roadWidth * view.scale / 2 - d * view.scale;
        if (move > 0 && d) { a.x += rx * move / d; a.y += ry * move / d; }
      }
    }
  }
  return disks;
}
