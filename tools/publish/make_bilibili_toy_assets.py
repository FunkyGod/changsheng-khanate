# -*- coding: utf-8 -*-
"""生成 B站 Toy 发布素材：4:3 封面（1280x960）与 1:1 图标（512x512）。
B站二次审核修订：轻量、非暴力、非历史向「星铃花园：四季物语」，纯柔和花园插画，无人物/武器。
"""
import os, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'publish', 'materials')
os.makedirs(OUT, exist_ok=True)
F_SERIF = 'C:/Windows/Fonts/NotoSerifSC-VF.ttf'

def flower(d, cx, cy, r, col):
    for k in range(6):
        a = k * math.pi / 3
        px, py = cx + math.cos(a) * r * .62, cy + math.sin(a) * r * .62
        d.ellipse((px - r * .45, py - r * .45, px + r * .45, py + r * .45), fill=col + (255,))
    d.ellipse((cx - r * .32, cy - r * .32, cx + r * .32, cy + r * .32), fill=(255, 248, 205, 255))

def garden(W, H):
    im = Image.new('RGB', (W, H), (225, 240, 255))
    d = ImageDraw.Draw(im)
    for y in range(H):
        t = y / H
        r = int(205 + (255 - 205) * t * .4)
        g = int(225 + (246 - 225) * t * .4)
        b = int(250 + (215 - 250) * t)
        d.line((0, y, W, y), fill=(r, g, b))
    # 太阳
    sx, sy = W * .78, H * .20
    d.ellipse((sx - H * .10, sy - H * .10, sx + H * .10, sy + H * .10), fill=(255, 236, 176))
    for k in range(12):
        a = k * math.pi / 6
        d.line((sx + math.cos(a) * H * .13, sy + math.sin(a) * H * .13, sx + math.cos(a) * H * .17, sy + math.sin(a) * H * .17), fill=(255, 228, 158), width=max(2, W // 160))
    # 云
    for cx, cy, s in [(W * .52, H * .18, .10), (W * .62, H * .22, .075)]:
        d.ellipse((cx - s * W, cy - s * H * .55, cx + s * W, cy + s * H * .55), fill=(255, 255, 255, 210))
    # 山丘/草地
    d.ellipse((-W * .2, H * .48, W * .62, H * 1.0), fill=(168, 214, 180))
    d.ellipse((W * .38, H * .52, W * 1.15, H * 1.02), fill=(146, 202, 168))
    d.rectangle((0, H * .76, W, H), fill=(142, 200, 152))
    # 小屋
    hx, hy = W * .68, H * .62
    d.rounded_rectangle((hx - W * .085, hy, hx + W * .085, hy + H * .17), radius=14, fill=(245, 226, 190))
    d.polygon([(hx - W * .11, hy + H * .01), (hx, hy - H * .13), (hx + W * .11, hy + H * .01)], fill=(238, 160, 130))
    d.rounded_rectangle((hx - W * .025, hy + H * .07, hx + W * .025, hy + H * .17), radius=5, fill=(160, 118, 92))
    # 花朵
    cols = [(244, 176, 196), (250, 214, 156), (214, 190, 246), (255, 236, 170), (180, 226, 240)]
    for i in range(14):
        cx = W * (0.06 + i * 0.071)
        cy = H * (0.80 + (i % 3) * 0.055)
        flower(d, cx, cy, H * .030, cols[i % len(cols)])
    # 左侧柔和遮罩用于标题
    shade = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shade)
    for xx in range(0, int(W * .60)):
        a = int(150 * (1 - xx / (W * .60)) ** 1.3)
        sd.line((xx, 0, xx, H), fill=(250, 248, 240, a))
    im = Image.alpha_composite(im.convert('RGBA'), shade)
    return im

def text_with_shadow(canvas, xy, text, size, anchor='la'):
    d = ImageDraw.Draw(canvas)
    f = ImageFont.truetype(F_SERIF, size)
    x, y = xy
    d.text((x, y + 4), text, font=f, fill=(70, 60, 40, 120), stroke_width=5, stroke_fill=(70, 60, 40, 120), anchor=anchor)
    d.text((x, y), text, font=f, fill=(235, 150, 95, 255), stroke_width=6, stroke_fill=(255, 252, 240, 255), anchor=anchor)

im = garden(1280, 960)
text_with_shadow(im, (76, 280), '星铃花园', 96)
text_with_shadow(im, (72, 412), '四季物语', 168)
im.convert('RGB').save(os.path.join(OUT, 'poster-bilibili-toy-1280x960.jpg'), quality=92, optimize=True)

# 图标：纯柔和花园图形，无文字
ic = garden(512, 512).resize((512, 512), Image.LANCZOS).convert('RGB')
ic.save(os.path.join(OUT, 'icon-bilibili-toy-512.png'), optimize=True)
for n in ['poster-bilibili-toy-1280x960.jpg', 'icon-bilibili-toy-512.png']:
    p = os.path.join(OUT, n); i = Image.open(p)
    print(n, i.size, os.path.getsize(p))
