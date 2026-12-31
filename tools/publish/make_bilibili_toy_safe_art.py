# -*- coding: utf-8 -*-
"""为 B站 Toy 轻量安全版生成柔和抽象美术：无人物/武器/战争元素。
覆盖 publish/bilibili-toy/assets 下所有角色/塔/敌人/首领/场景图。
"""
import os, sys, hashlib, math
from PIL import Image, ImageDraw, ImageFilter

def color_for(name, sat=0.55, light=0.72):
    h = int(hashlib.md5(name.encode('utf-8')).hexdigest()[:8], 16) % 360
    import colorsys
    r, g, b = colorsys.hls_to_rgb(h / 360.0, light, sat)
    return (int(r * 255), int(g * 255), int(b * 255))

def soft_bg(size, col, radius=42):
    im = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((8, 8, size - 8, size - 8), radius=radius, fill=col + (235,), outline=(255, 255, 255, 235), width=6)
    # 高光
    hl = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    hd = ImageDraw.Draw(hl)
    hd.ellipse((size * 0.18, size * 0.12, size * 0.75, size * 0.55), fill=(255, 255, 255, 70))
    hl = hl.filter(ImageFilter.GaussianBlur(12))
    im.alpha_composite(hl)
    return im

def flower(d, cx, cy, r, col):
    for k in range(6):
        a = k * math.pi / 3
        px, py = cx + math.cos(a) * r * 0.62, cy + math.sin(a) * r * 0.62
        d.ellipse((px - r * 0.45, py - r * 0.45, px + r * 0.45, py + r * 0.45), fill=col + (235,))
    d.ellipse((cx - r * 0.32, cy - r * 0.32, cx + r * 0.32, cy + r * 0.32), fill=(255, 245, 190, 255))

def draw_token(size, name, kind):
    col = color_for(name)
    col2 = color_for(name + 'x', sat=0.5, light=0.8)
    im = soft_bg(size, col2)
    d = ImageDraw.Draw(im)
    cx = cy = size / 2
    if kind == 'enemies':
        # 小云朵/水滴精灵
        d.ellipse((size * .28, size * .38, size * .62, size * .72), fill=col + (245,))
        d.ellipse((size * .42, size * .28, size * .74, size * .62), fill=col + (245,))
        d.ellipse((size * .52, size * .42, size * .78, size * .68), fill=col + (245,))
        d.ellipse((size * .39, size * .55, size * .49, size * .65), fill=(255, 255, 255, 230))
        d.ellipse((size * .55, size * .55, size * .65, size * .65), fill=(255, 255, 255, 230))
    elif kind == 'bosses':
        # 温和太阳星灵
        for k in range(12):
            a = k * math.pi / 6
            x1, y1 = cx + math.cos(a) * size * .22, cy + math.sin(a) * size * .22
            x2, y2 = cx + math.cos(a) * size * .40, cy + math.sin(a) * size * .40
            d.line((x1, y1, x2, y2), fill=col + (230,), width=7)
        d.ellipse((cx - size * .22, cy - size * .22, cx + size * .22, cy + size * .22), fill=col + (245,))
        d.ellipse((cx - size * .10, cy - size * .10, cx + size * .10, cy + size * .10), fill=(255, 250, 225, 255))
    elif kind == 'heroes':
        # 花朵伙伴
        flower(d, cx, cy, size * .30, col)
    else:
        # 塔：花台/风车/小屋抽象
        d.rounded_rectangle((size * .28, size * .38, size * .72, size * .78), radius=22, fill=col + (240,))
        d.polygon([(cx, size * .18), (size * .72, size * .40), (size * .28, size * .40)], fill=col2 + (245,))
        flower(d, cx, size * .56, size * .15, col)
    # 底部柔和阴影
    d.ellipse((size * .22, size * .80, size * .78, size * .90), fill=(40, 40, 60, 45))
    return im

def draw_garden(size=512):
    im = Image.new('RGB', (size, size), (225, 240, 255))
    d = ImageDraw.Draw(im)
    # 天空渐变
    for y in range(size):
        t = y / size
        r = int(205 + (255 - 205) * t * .4)
        g = int(225 + (246 - 225) * t * .4)
        b = int(250 + (215 - 250) * t)
        d.line((0, y, size, y), fill=(r, g, b))
    # 太阳
    d.ellipse((size * .68, size * .12, size * .86, size * .30), fill=(255, 235, 170))
    for k in range(12):
        a = k * math.pi / 6
        x1, y1 = size * .77 + math.cos(a) * size * .11, size * .21 + math.sin(a) * size * .11
        x2, y2 = size * .77 + math.cos(a) * size * .15, size * .21 + math.sin(a) * size * .15
        d.line((x1, y1, x2, y2), fill=(255, 225, 150), width=max(2, size // 120))
    # 远山 / 草地
    d.ellipse((-size * .2, size * .48, size * .65, size * .98), fill=(168, 214, 180))
    d.ellipse((size * .35, size * .52, size * 1.15, size * 1.02), fill=(146, 202, 168))
    d.rectangle((0, size * .76, size, size), fill=(142, 200, 152))
    # 小屋（非军事）
    d.rounded_rectangle((size * .38, size * .58, size * .58, size * .78), radius=10, fill=(245, 226, 190))
    d.polygon([(size * .35, size * .60), (size * .48, size * .44), (size * .61, size * .60)], fill=(238, 160, 130))
    d.rounded_rectangle((size * .45, size * .66, size * .51, size * .78), radius=4, fill=(160, 118, 92))
    # 花朵
    for i, x in enumerate([0.16, 0.26, 0.68, 0.80, 0.88]):
        cx, cy = size * x, size * (0.80 + (i % 2) * 0.06)
        r = size * .032
        flower(d, cx, cy, r, [(244, 176, 196), (250, 214, 156), (214, 190, 246), (255, 236, 170), (180, 226, 240)][i % 5])
    return im

def main():
    root = sys.argv[1]
    assets = os.path.join(root, 'assets')
    for kind in ['towers', 'enemies', 'bosses', 'heroes']:
        d = os.path.join(assets, kind)
        if not os.path.isdir(d): continue
        sz = 256 if kind == 'bosses' else 160
        for f in os.listdir(d):
            if not f.lower().endswith('.webp'): continue
            im = draw_token(sz, f, kind)
            im.save(os.path.join(d, f), 'WEBP', quality=82, method=6)
    scene = draw_garden(512)
    os.makedirs(os.path.join(assets, 'scene'), exist_ok=True)
    scene.save(os.path.join(assets, 'scene', 'camp.webp'), 'WEBP', quality=84, method=6)
    scene.resize((64, 64), Image.LANCZOS).save(os.path.join(assets, 'favicon.webp'), 'WEBP', quality=82)
    print('safe art generated for', root)

if __name__ == '__main__':
    main()
