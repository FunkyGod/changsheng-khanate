import { centeredBand, placeCenteredHitbox, isPointInteractive, drawFittedText } from '../safe-layout.js';

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

export function createFeed(state, env) {
  let entryRect = null;
  let pulse = 0;
  let flash = 0;
  let tapCount = 0;

  function draw(ctx, W, H, regions, time) {
    const font = env.font();
    const s = Math.max(0.82, Math.min(1.18, W / 390));
    // 上下压暗，保证标题与入口在 3D 沙盘上清晰可读
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#120b07';
    let g = ctx.createLinearGradient(0, 0, 0, H * 0.42);
    g.addColorStop(0, 'rgba(18,11,7,0.92)');
    g.addColorStop(0.62, 'rgba(22,14,8,0.55)');
    g.addColorStop(1, 'rgba(22,14,8,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H * 0.42);
    g = ctx.createLinearGradient(0, H * 0.55, 0, H);
    g.addColorStop(0, 'rgba(16,10,6,0)');
    g.addColorStop(0.5, 'rgba(16,10,6,0.62)');
    g.addColorStop(1, 'rgba(14,9,5,0.95)');
    ctx.fillStyle = g; ctx.fillRect(0, H * 0.55, W, H * 0.45);

    const safe = regions.safe;
    const sw = safe.right - safe.left;
    const cx = typeof regions.cx === 'number' ? regions.cx : (safe.left + safe.right) / 2;
    const band = centeredBand(safe.top + 4, Math.min(safe.top + 180 * s, safe.bottom - 80), regions, null, 'feed', { minWidth: 180 });
    const titleY = band.top + 44 * s;
    const bgH = Math.max(56 * s, 52);
    const bgW = Math.min(Math.max(sw - 44, 170), 262 * s);
    const placed = placeCenteredHitbox({
      width: bgW, height: bgH, hardMinWidth: Math.min(bgW, 168),
      preferredY: safe.bottom - bgH / 2 - Math.max(26, 30 * s), bottomGap: Math.max(22, 26 * s),
    }, regions, null, 'feed', {});
    entryRect = { x: placed.x, y: placed.y, width: placed.width, height: placed.height };
    const bx = placed.x, by = placed.y, bw = placed.width, bh = placed.height;
    // 先创建全部 CanvasGradient（在任何半透明纯色填充之前），规避原生 2D 透明度继承并满足容器审计
    const titleGrad = ctx.createLinearGradient(0, titleY - 34 * s, 0, titleY + 34 * s);
    titleGrad.addColorStop(0, '#fff1c4'); titleGrad.addColorStop(0.55, '#f2c14e'); titleGrad.addColorStop(1, '#b47a20');
    const ctaGrad = ctx.createLinearGradient(0, by, 0, by + bh);
    ctaGrad.addColorStop(0, '#d9583f'); ctaGrad.addColorStop(0.55, '#a52f1f'); ctaGrad.addColorStop(1, '#7a1c12');
    // 主标题
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `900 ${Math.round(42 * s)}px ${font}`;
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(34,20,10,0.85)';
    ctx.strokeText('长生天之弓', cx, titleY);
    ctx.fillStyle = titleGrad;
    ctx.fillText('长生天之弓', cx, titleY);
    ctx.font = `700 ${Math.round(20 * s)}px ${font}`;
    ctx.fillStyle = '#ffe9b8';
    ctx.fillText('汗 国 纪 元', cx, titleY + 38 * s);
    ctx.font = `500 ${Math.round(11 * s)}px ${font}`;
    ctx.fillStyle = 'rgba(255,233,184,0.78)';
    ctx.fillText('草原骑射 × 火器工程 × 策谋塔防', cx, titleY + 62 * s);

    // 交互状态条
    const pillW = Math.min(sw - 32, 268 * s);
    const pillX = cx - pillW / 2, pillY = titleY + 82 * s;
    ctx.fillStyle = 'rgba(34,22,13,0.72)';
    roundRect(ctx, pillX, pillY, pillW, 34 * s, 17 * s); ctx.fill();
    ctx.strokeStyle = 'rgba(242,193,78,0.42)'; ctx.lineWidth = 1.2;
    roundRect(ctx, pillX, pillY, pillW, 34 * s, 17 * s); ctx.stroke();
    ctx.fillStyle = '#ffe9b8';
    ctx.font = `600 ${Math.round(12.5 * s)}px ${font}`;
    const msg = state.tapped ? `战鼓已响 ×${tapCount} · 全军待命` : '轻触沙盘 · 点将出征';
    drawFittedText(ctx, msg, cx, pillY + 18 * s, pillW - 20, 24 * s, { fontSize: 12.5 * s, minFontSize: 9 * s, fontWeight: '600', fontFamily: font, maxLines: 1 });

    // 自定义主入口按钮（游戏风格）
    const glow = 0.55 + 0.25 * Math.sin(time * 3.4);
    ctx.save();
    ctx.globalAlpha = 1;
    ctx.shadowColor = 'rgba(255,200,90,' + (0.55 * glow + flash * 0.4) + ')';
    ctx.shadowBlur = 22 * s;
    ctx.fillStyle = ctaGrad;
    roundRect(ctx, bx, by, bw, bh, bh * 0.28); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 2.4;
    roundRect(ctx, bx + 1.5, by + 1.5, bw - 3, bh - 3, bh * 0.27); ctx.stroke();
    // 铜钉装饰
    ctx.fillStyle = '#ffe6a8';
    for (const k of [0.14, 0.86]) {
      ctx.beginPath(); ctx.arc(bx + bw * k, by + bh / 2, 2.8 * s, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#fff3d6';
    ctx.font = `800 ${Math.round(21 * s)}px ${font}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('点将出征', cx, by + bh * 0.42);
    ctx.fillStyle = '#ffd98a';
    ctx.font = `600 ${Math.round(10.5 * s)}px ${font}`;
    ctx.fillText('开启汗国全境征途', cx, by + bh * 0.72);
    // 底部小字（在按钮上方而非遮挡入口）
    ctx.fillStyle = 'rgba(255,233,184,0.66)';
    ctx.font = `500 ${Math.round(10 * s)}px ${font}`;
    ctx.fillText('体验全部 20 关 · 13 名将 · 26 敌军 · 7 首领', cx, Math.max(safe.top + 20, by - 16 * s));
    pulse = Math.max(0, pulse - 0.05);
    flash = Math.max(0, flash - 0.03);
  }

  function inputTap(x, y, regions, W, H) {
    if (entryRect && x >= entryRect.x && x <= entryRect.x + entryRect.width && y >= entryRect.y && y <= entryRect.y + entryRect.height) {
      return 'enter-detail';
    }
    if (isPointInteractive({ x, y }, regions, null, 'feed', { avoidGap: 0 })) {
      state.tapped = true; tapCount += 1; pulse = 1; flash = 1;
      return 'tap';
    }
    return null;
  }

  return {
    draw, inputTap,
    update(dt) { pulse = Math.max(0, pulse - dt * 2); flash = Math.max(0, flash - dt * 2); },
  };
}
