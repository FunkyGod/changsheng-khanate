# -*- coding: utf-8 -*-
"""生成发布素材：图标、封面、宣传图（基于本项目原画与真实实机截图，不做虚构画面）。
运行：python publish/tools/make_materials.py
"""
import os, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SCENE = os.path.join(ROOT, 'assets', 'concept_art', 'scene', 'ordu_main_camp_background.webp')
SHOTS = os.path.join(ROOT, 'publish', 'materials', 'shots')
OUT = os.path.join(ROOT, 'publish', 'materials')
os.makedirs(OUT, exist_ok=True)

F_SERIF = 'C:/Windows/Fonts/NotoSerifSC-VF.ttf'
F_BOLD = 'C:/Windows/Fonts/msyhbd.ttc'

def fit(im, w, h):
    iw, ih = im.size
    s = max(w / iw, h / ih)
    nw, nh = int(iw * s + 0.5), int(ih * s + 0.5)
    im2 = im.resize((nw, nh), Image.LANCZOS)
    l, t = (nw - w) // 2, (nh - h) // 2
    return im2.crop((l, t, l + w, t + h))

def gold_text(canvas, xy, text, size, stroke=10, anchor='la', sub=False):
    """金色渐变标题字（深棕描边 + 投影 + 高光）"""
    layer = Image.new('RGBA', canvas.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    f = ImageFont.truetype(F_BOLD if sub else F_SERIF, size)
    x, y = xy
    # 阴影
    sh = Image.new('RGBA', canvas.size, (0, 0, 0, 0))
    sd = ImageDraw.Draw(sh)
    sd.text((x, y + stroke // 2 + 4), text, font=f, fill=(20, 10, 4, 170), stroke_width=stroke, stroke_fill=(20, 10, 4, 170), anchor=anchor)
    sh = sh.filter(ImageFilter.GaussianBlur(max(2, stroke // 2)))
    canvas.alpha_composite(sh)
    # 外描边
    d.text((x, y), text, font=f, fill=(0, 0, 0, 0), stroke_width=stroke, stroke_fill=(48, 26, 10, 255), anchor=anchor)
    # 渐变填充
    mask = Image.new('L', canvas.size, 0)
    md = ImageDraw.Draw(mask)
    md.text((x, y), text, font=f, fill=255, anchor=anchor)
    bbox = mask.getbbox()
    if bbox:
        grad = Image.new('RGBA', canvas.size, (0, 0, 0, 0))
        gd = ImageDraw.Draw(grad)
        y0, y1 = bbox[1], bbox[3]
        top = (255, 241, 190); mid = (245, 200, 96); bot = (198, 132, 44)
        for yy in range(y0, y1 + 1):
            t = (yy - y0) / max(1, y1 - y0)
            if t < 0.5:
                a, b, tt = top, mid, t * 2
            else:
                a, b, tt = mid, bot, (t - 0.5) * 2
            col = tuple(int(a[i] + (b[i] - a[i]) * tt) for i in range(3)) + (255,)
            gd.line((bbox[0], yy, bbox[2], yy), fill=col)
        canvas.paste(grad, (0, 0), mask)
    # 高光细描边
    d.text((x, y), text, font=f, fill=(255, 250, 230, 180), stroke_width=max(1, stroke // 5), stroke_fill=(255, 246, 214, 120), anchor=anchor)

def shadow_card(canvas, shot, box, radius=34, border=6, angle=0, shadow=True):
    """把真实截图放入圆角卡片（可选轻微旋转），带投影与金边。"""
    x, y, w, h = box
    im = shot.resize((w, h), Image.LANCZOS).convert('RGBA')
    mask = Image.new('L', (w, h), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, w - 1, h - 1), radius=radius, fill=255)
    im.putalpha(mask)
    if angle:
        im = im.rotate(angle, resample=Image.BICUBIC, expand=True)
    cw, ch = im.size
    px, py = x + (w - cw) // 2, y + (h - ch) // 2
    if shadow:
        sh = Image.new('RGBA', canvas.size, (0, 0, 0, 0))
        ImageDraw.Draw(sh).rounded_rectangle((px + 10, py + 16, px + cw + 10, py + ch + 16), radius=radius, fill=(8, 5, 2, 150))
        sh = sh.filter(ImageFilter.GaussianBlur(18))
        canvas.alpha_composite(sh)
    canvas.alpha_composite(im, (px, py))
    out = ImageDraw.Draw(canvas)
    out.rounded_rectangle((px, py, px + cw - 1, py + ch - 1), radius=radius, outline=(236, 200, 128, 255), width=border)

def load_shot(name):
    return Image.open(os.path.join(SHOTS, name)).convert('RGB')

home = load_shot('shot-01-home.png')
battle = load_shot('shot-03-battle.png')
boss = load_shot('shot-04-boss.png')
themap = load_shot('shot-02-map.png')

# ---------- 1) 图标 512×512：营地主视觉 + 标题小字 ----------
bg = Image.open(SCENE).convert('RGB')
sz = 512
ic = fit(bg, sz, sz)
ic = ImageEnhance.Color(ic).enhance(1.08)
# 轻微暗角
vg = Image.new('RGBA', (sz, sz), (0, 0, 0, 0))
vd = ImageDraw.Draw(vg)
for r in range(sz, 0, -8):
    a = int(120 * (1 - r / sz) ** 2)
    vd.rectangle((0, 0, sz, sz), outline=(20, 12, 6, 0))
vd.ellipse((-120, -120, sz + 120, sz + 120), outline=(0, 0, 0, 0))
ic = ic.convert('RGBA')
gold_text(ic, (sz // 2, 396), '汗国纪元', 76, stroke=7, anchor='mm')
ic.convert('RGB').save(os.path.join(OUT, 'icon-512.png'), optimize=True)
ic.convert('RGB').save(os.path.join(OUT, 'icon-512.jpg'), quality=92)

# ---------- 2) 封面 600×800 / 900×1200（3:4） ----------
def make_cover(W, H, out_name, extra_boss=True):
    base = ImageEnhance.Color(fit(bg, W, H)).enhance(1.05).convert('RGBA')
    # 顶部压暗，让标题清晰
    shade = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shade)
    for yy in range(0, int(H * 0.42)):
        a = int(150 * (1 - yy / (H * 0.42)) ** 1.4)
        sd.line((0, yy, W, yy), fill=(18, 10, 5, a))
    base.alpha_composite(shade)
    # 标题
    gold_text(base, (W // 2, int(H * 0.055)), '长生天之弓', int(W * 0.105), stroke=7, anchor='ma')
    gold_text(base, (W // 2, int(H * 0.145)), '汗国纪元', int(W * 0.165), stroke=10, anchor='ma')
    # 真实战斗截图卡片（偏右下）
    cw = int(W * 0.60); chh = int(cw * 1688 / 780)
    shadow_card(base, battle, (int(W * 0.20), int(H * 0.34), cw, chh), radius=int(W * 0.05), border=max(4, int(W * 0.012)), angle=-3)
    base.convert('RGB').save(os.path.join(OUT, out_name), quality=92, optimize=True)

make_cover(600, 800, 'cover-600x800.jpg')
make_cover(600, 800, 'cover-600x800.webp')
make_cover(900, 1200, 'cover-900x1200.jpg')

# ---------- 3) 横版宣传图 1920×1080：统一原画主视觉 + 标题（无拼接） ----------
def ornament(canvas, cx, y, half, color=(240, 204, 132, 235)):
    d = ImageDraw.Draw(canvas)
    d.line((cx - half, y, cx + half, y), fill=color, width=3)
    d.polygon([(cx, y - 9), (cx + 9, y), (cx, y + 9), (cx - 9, y)], fill=color)
    d.line((cx - half, y, cx - half + 70, y), fill=color, width=5)
    d.line((cx + half - 70, y, cx + half, y), fill=color, width=5)

W, H = 1920, 1080
bn = ImageEnhance.Color(fit(bg, W, H)).enhance(1.06).convert('RGBA')
shade = Image.new('RGBA', (W, H), (0, 0, 0, 0))
sd = ImageDraw.Draw(shade)
for xx in range(0, 1250):
    a = int(205 * (1 - xx / 1250) ** 1.35)
    sd.line((xx, 0, xx, H), fill=(16, 9, 4, a))
bn.alpha_composite(shade)
gold_text(bn, (100, 300), '长生天之弓', 112, stroke=11, anchor='la')
gold_text(bn, (94, 448), '汗国纪元', 214, stroke=18, anchor='la')
ornament(bn, 420, 722, 330)
bn.convert('RGB').save(os.path.join(OUT, 'banner-1920x1080.png'), optimize=True)
bn.convert('RGB').save(os.path.join(OUT, 'banner-1920x1080.jpg'), quality=92, optimize=True)

# ---------- 4) 方图宣传图 1440×1440：同一原画裁切 + 居中标题 ----------
W, H = 1440, 1440
sq = ImageEnhance.Color(fit(bg, W, H)).enhance(1.06).convert('RGBA')
shade = Image.new('RGBA', (W, H), (0, 0, 0, 0))
sd = ImageDraw.Draw(shade)
for yy in range(0, H):
    t = yy / H
    a = int(120 * max(0, 1 - t / 0.5)) + int(150 * max(0, (t - 0.55) / 0.45))
    sd.line((0, yy, W, yy), fill=(14, 8, 3, min(200, a)))
sq.alpha_composite(shade)
gold_text(sq, (W // 2, 120), '长生天之弓', 116, stroke=11, anchor='ma')
gold_text(sq, (W // 2, 268), '汗国纪元', 214, stroke=18, anchor='ma')
ornament(sq, W // 2, 566, 360)
sq.convert('RGB').save(os.path.join(OUT, 'square-1440x1440.png'), optimize=True)
sq.convert('RGB').save(os.path.join(OUT, 'square-1440x1440.jpg'), quality=92, optimize=True)

print('materials done ->', OUT)
for n in sorted(os.listdir(OUT)):
    p = os.path.join(OUT, n)
    if os.path.isfile(p):
        try:
            im = Image.open(p); print(n, im.size, os.path.getsize(p))
        except Exception:
            print(n, os.path.getsize(p))
