// Feed 场景：竖屏首屏 + 详情入口（整屏可点，按钮为自绘控件）。
// 容器内 DOM 不可见，因此标题、进度与入口都用画布绘制，点击整屏进入详情。

import { roundRect, vBands } from '../ui-kit.js';

let art = null;
let artState = 0; // 0 未加载 1 加载中 2 就绪 3 失败

function loadArt() {
  if (artState) return;
  artState = 1;
  art = new Image();
  art.onload = () => { artState = 2; };
  art.onerror = () => { artState = 3; };
  art.src = 'assets/art/home.jpg';
}

function drawCover(ctx, img, W, H) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih) return false;
  const f = Math.max(W / iw, H / ih);
  const dw = iw * f, dh = ih * f;
  ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
  return true;
}

export function createFeed(env) {
  loadArt();
  let pulse = 0;
  let entryRect = null;

  function progressText() {
    const save = env.save();
    const cleared = Object.keys(save.progress || {}).length;
    if (!cleared) return '初来苍狼原，等你写下第一笔战功';
    return `已通关 ${cleared}/20 · 继续征伐`;
  }

  function draw(ctx, W, H, regions, time) {
    pulse = time;
    const font = env.font();
    ctx.save();
    ctx.fillStyle = '#140d08';
    ctx.fillRect(0, 0, W, H);
    if (artState === 2 && art) drawCover(ctx, art, W, H);
    else {
      ctx.fillStyle = '#2a1a10'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(74,44,22,0.6)'; ctx.fillRect(0, 0, W, H * 0.62);
    }
    // 上下压暗，保证标题与入口在任何画面上都清晰（带状纯色，不依赖 CanvasGradient）
    vBands(ctx, 0, 0, W, H * 0.46, [[0, 'rgba(12,7,4,0.92)'], [0.6, 'rgba(16,9,5,0.5)'], [1, 'rgba(16,9,5,0)']], 12);
    vBands(ctx, 0, H * 0.52, W, H * 0.48, [[0, 'rgba(10,6,3,0)'], [0.45, 'rgba(12,7,4,0.66)'], [1, 'rgba(8,5,3,0.96)']], 12);

    const safe = (regions && regions.safe) || { left: W * 0.1, right: W * 0.9, top: H * 0.12, bottom: H * 0.86 };
    const cx = (safe.left + safe.right) / 2;
    const s = Math.max(0.86, Math.min(1.16, W / 390));

    // 标题
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const titleY = Math.max(safe.top + H * 0.07, H * 0.15);
    ctx.font = `700 ${Math.round(15 * s)}px ${font}`;
    ctx.fillStyle = 'rgba(242,193,78,0.92)';
    ctx.fillText('序  章  ·  苍  狼  原', cx, titleY - 44 * s);
    ctx.save();
    // 不用 shadowBlur（每帧高斯模糊在移动端太贵），用同字双绘做描边阴影
    ctx.font = `700 ${Math.round(34 * s)}px ${font}`;
    ctx.fillStyle = 'rgba(10,5,2,0.65)';
    ctx.fillText('长生天之弓', cx + 1.6 * s, titleY + 10 * s);
    ctx.fillStyle = '#f6e3b6';
    ctx.fillText('长生天之弓', cx, titleY + 8 * s);
    ctx.font = `600 ${Math.round(17 * s)}px ${font}`;
    ctx.fillStyle = '#e5c98f';
    ctx.fillText('汗  国  纪  元', cx, titleY + 52 * s);
    ctx.restore();
    ctx.font = `${Math.round(11 * s)}px ${font}`;
    ctx.fillStyle = 'rgba(226,200,150,0.82)';
    ctx.fillText('布阵 · 转职 · 名将驻守 · 20 关征伐', cx, titleY + 78 * s);

    // 进度（加一层薄底板，压在人物画上也可读）
    const prog = progressText();
    ctx.font = `${Math.round(12 * s)}px ${font}`;
    const pw = ctx.measureText(prog).width + 26 * s;
    const py2 = H * 0.575;
    roundRect(ctx, cx - pw / 2, py2 - 13 * s, pw, 26 * s, 13 * s);
    ctx.fillStyle = 'rgba(10,6,3,0.42)'; ctx.fill();
    ctx.fillStyle = 'rgba(244,228,196,0.95)';
    ctx.fillText(prog, cx, py2 + 0.5);

    // 入口按钮
    const bw = Math.min(W * 0.68, 300 * s);
    const bh = Math.max(52, 56 * s);
    const bx = cx - bw / 2;
    const by = Math.min(H - bh - 46 * s, H * 0.665);
    entryRect = { x: bx, y: by, w: bw, h: bh };
    const glow = 0.5 + 0.5 * Math.sin(pulse * 2.2);
    ctx.save();
    roundRect(ctx, bx, by, bw, bh, bh * 0.32);
    ctx.fillStyle = '#e6ab3e';
    ctx.globalAlpha = 0.35 + glow * 0.3;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.lineWidth = 1.6; ctx.strokeStyle = 'rgba(255,240,200,0.7)'; ctx.stroke();
    roundRect(ctx, bx + 1.5, by + 1.5, bw - 3, bh * 0.44, bh * 0.2);
    ctx.fillStyle = 'rgba(255,255,255,0.20)'; ctx.fill();
    ctx.restore();
    ctx.font = `700 ${Math.round(19 * s)}px ${font}`;
    ctx.fillStyle = '#231304';
    ctx.fillText('出  征  守  城', cx, by + bh / 2 + 1);
    ctx.font = `${Math.round(11 * s)}px ${font}`;
    ctx.fillStyle = 'rgba(38,22,6,0.72)';
    ctx.fillText('点一下进入战场', cx, by + bh + 16 * s);

    // 底部说明
    ctx.font = `${Math.round(10.5 * s)}px ${font}`;
    ctx.fillStyle = 'rgba(210,186,150,0.6)';
    const footY = H - Math.max(18 * s, H - safe.bottom + 14 * s);
    ctx.fillText('单指操作 · 免费畅玩 · 云端续战', cx, footY);
    ctx.restore();
  }

  function inputTap(x, y, regions, W, H) {
    if (entryRect && x >= entryRect.x - 8 && x <= entryRect.x + entryRect.w + 8 && y >= entryRect.y - 12 && y <= entryRect.y + entryRect.h + 30) return 'enter-detail';
    // 整屏可点：Feed 里刷到就能进，避免手指落在按钮外没反应
    return 'enter-detail';
  }

  return { draw, inputTap };
}
