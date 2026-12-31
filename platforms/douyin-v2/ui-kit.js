// 画布绘制小工具（抖音 Canvas 2D 兼容）：
// - 容器策略过滤 clip/isPointInPath，裁图一律用 drawImage 源矩形；
// - 原生 Canvas 的渐变会继承上一次填充的透明度，这里不用 CanvasGradient，
//   统一用带状纯色填充（globalAlpha 显式复位）模拟纵向渐变，视觉一致且不受平台差异影响。
export function roundRect(ctx, x, y, w, h, r) {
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

function parseColor(c) {
  if (Array.isArray(c)) return c;
  const s = String(c).trim();
  if (s[0] === '#') {
    const hex = s.slice(1);
    if (hex.length === 3) return [parseInt(hex[0] + hex[0], 16), parseInt(hex[1] + hex[1], 16), parseInt(hex[2] + hex[2], 16), 1];
    return [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16), hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1];
  }
  const m = s.match(/rgba?\(([^)]+)\)/);
  if (m) {
    const p = m[1].split(',').map((v) => parseFloat(v));
    return [p[0] | 0, p[1] | 0, p[2] | 0, p.length > 3 ? p[3] : 1];
  }
  return [0, 0, 0, 1];
}

export function mixColor(a, b, t) {
  const A = parseColor(a), B = parseColor(b);
  return `rgba(${Math.round(A[0] + (B[0] - A[0]) * t)},${Math.round(A[1] + (B[1] - A[1]) * t)},${Math.round(A[2] + (B[2] - A[2]) * t)},${(A[3] + (B[3] - A[3]) * t).toFixed(3)})`;
}

// 纵向渐变（带状纯色；stops = [[位置0-1, 颜色], ...]，位置递增）
export function vBands(ctx, x, y, w, h, stops, bandPx) {
  if (h <= 0 || w <= 0) return;
  const band = Math.max(2, bandPx || Math.min(10, h / 12));
  const n = Math.max(2, Math.min(64, Math.ceil(h / band)));
  const prevAlpha = ctx.globalAlpha;
  for (let i = 0; i < n; i++) {
    const p = (i + 0.5) / n;
    let k = 0;
    while (k < stops.length - 2 && p > stops[k + 1][0]) k++;
    const s0 = stops[k], s1 = stops[Math.min(k + 1, stops.length - 1)];
    const span = Math.max(1e-6, s1[0] - s0[0]);
    const t = Math.max(0, Math.min(1, (p - s0[0]) / span));
    ctx.globalAlpha = 1;
    ctx.fillStyle = mixColor(s0[1], s1[1], t);
    ctx.fillRect(x, y + (h * i) / n, w, h / n + 1);
  }
  ctx.globalAlpha = prevAlpha;
}

// 圆/椭圆柔和内圈（用纯色分层替代径向渐变）
export function radialFill(ctx, cx, cy, r, inner, outer, steps) {
  const n = Math.max(3, Math.min(24, steps || 6));
  for (let i = n; i >= 1; i--) {
    const t = i / n;
    ctx.beginPath();
    ctx.arc(cx, cy, r * t, 0, 7);
    ctx.fillStyle = mixColor(inner, outer, t);
    ctx.fill();
  }
}
