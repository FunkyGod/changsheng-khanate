#!/usr/bin/env python3
"""R21 小红书重提素材：纯净营地图标 512、3:4 封面 900x1200、手机截图归档。

图标：ordu_main_camp 原画居中裁切（只保留大帐/营地，不含武器与人物），
     加暖金细边与内侧暗角，无任何文字。
封面：上方营地原画，下方深色标题区，名称与副标题如实标注单关精简版。
"""
import os
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageEnhance

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, 'assets/concept_art/source/ordu_main_camp.png')
OUT = os.path.join(ROOT, 'publish/materials/xhs-r21')
os.makedirs(OUT, exist_ok=True)

WIN = os.environ.get('WINDIR', 'C:/Windows')
FONT_SERIF = os.path.join(WIN, 'Fonts/NotoSerifSC-VF.ttf')
FONT_SANS = os.path.join(WIN, 'Fonts/msyhbd.ttc')
GOLD = (232, 196, 118)
GOLD_DARK = (150, 112, 52)

src = Image.open(SRC).convert('RGB')
w, h = src.size

# ---------- 图标 512：方形取景，聚焦大帐，无人物/武器 ----------
# 原画中心大帐约在 x 0.36~0.70, y 0.12~0.92 区间，取偏上方形保证穹顶完整
side = int(h * 0.98)
cx = int(w * 0.49)  # 略左移，避开右侧兵器架
cy = int(h * 0.50)
left = max(0, cx - side // 2)
top = max(0, cy - side // 2)
crop = src.crop((left, top, left + side, top + side)).resize((512, 512), Image.LANCZOS)
crop = ImageEnhance.Color(crop).enhance(1.06)
crop = ImageEnhance.Contrast(crop).enhance(1.03)

icon = Image.new('RGB', (512, 512), (26, 20, 14))
# 圆角方形遮罩（留出 10px 外缘）
pad = 10
r = 76
mask = Image.new('L', (512, 512), 0)
ImageDraw.Draw(mask).rounded_rectangle((pad, pad, 511 - pad, 511 - pad), radius=r, fill=255)
icon.paste(crop, (0, 0), mask)

# 内侧暗角，突出中心并压住四角杂物
vign = Image.new('L', (512, 512), 0)
vd = ImageDraw.Draw(vign)
for i in range(60):
    a = int(70 * (1 - i / 60) ** 2)
    vd.rounded_rectangle((pad + i, pad + i, 511 - pad - i, 511 - pad - i), radius=max(8, r - i), outline=a, width=1)
dark = Image.new('RGB', (512, 512), (20, 12, 8))
icon = Image.composite(dark, icon, vign.point(lambda v: v // 2))

# 金色双描边：外粗内细
dr = ImageDraw.Draw(icon)
dr.rounded_rectangle((pad, pad, 511 - pad, 511 - pad), radius=r, outline=GOLD, width=7)
dr.rounded_rectangle((pad + 11, pad + 11, 511 - pad - 11, 511 - pad - 11), radius=max(8, r - 10), outline=GOLD_DARK, width=2)
icon.save(os.path.join(OUT, 'icon-512.png'), optimize=True)

# ---------- 封面 900x1200 ----------
CW, CH = 900, 1200
cover = Image.new('RGB', (CW, CH), (17, 22, 26))

# 原画铺满上部：取原画左侧偏中区域，避开右侧兵器架
art_h = 820
crop_w = int(h * CW / art_h)
crop_x = int(w * 0.09)
if crop_x + crop_w > w:
    crop_x = w - crop_w
art = src.crop((crop_x, 0, crop_x + crop_w, h)).resize((CW, art_h), Image.LANCZOS)
art = ImageEnhance.Color(art).enhance(1.08)
cover.paste(art, (0, 0))

# 上部到标题区的渐变过渡
fade_h = 300
fade = Image.new('L', (1, fade_h))
for y in range(fade_h):
    fade.putpixel((0, y), int(255 * (y / fade_h) ** 1.5))
fade = fade.resize((CW, fade_h))
cover.paste(Image.new('RGB', (CW, fade_h), (17, 22, 26)), (0, art_h - fade_h), fade)

# 标题区
draw = ImageDraw.Draw(cover)
title = '苍狼原守营'
f_title = ImageFont.truetype(FONT_SERIF, 116)
f_sub = ImageFont.truetype(FONT_SANS, 46)
f_tag = ImageFont.truetype(FONT_SANS, 34)
f_small = ImageFont.truetype(FONT_SANS, 30)

def center_text(y, text, font, fill, spacing=0):
    bbox = draw.textbbox((0, 0), text, font=font, stroke_width=0)
    tw = bbox[2] - bbox[0]
    draw.text(((CW - tw) / 2, y), text, font=font, fill=fill)

# 金色装饰线
line_y = 918
draw.line((260, line_y, 640, line_y), fill=(176, 136, 72), width=2)
draw.ellipse((444, line_y - 4, 456, line_y + 8), fill=GOLD)

center_text(760, title, f_title, (246, 224, 176))
center_text(966, '序章 · 苍狼原', f_sub, (226, 205, 160))
center_text(1035, '单关精简版 · 免费畅玩', f_tag, (176, 190, 198))
center_text(1112, '布阵 · 守城 · 名将图鉴', f_small, (140, 154, 164))

cover.save(os.path.join(OUT, 'cover-900x1200.jpg'), quality=92, optimize=True)

# ---------- 截图归档 ----------
import shutil
shots = [
    (os.path.join(os.environ.get('TEMP', '/tmp'), 'xhs_r20_home.png'), 'shot-home-390x844.png'),
    (os.path.join(os.environ.get('TEMP', '/tmp'), 'xhs_r20_battle.png'), 'shot-battle-390x844.png'),
]
for s, d in shots:
    if os.path.exists(s):
        shutil.copyfile(s, os.path.join(OUT, d))

for f in sorted(os.listdir(OUT)):
    p = os.path.join(OUT, f)
    im = Image.open(p)
    print(f, im.size, os.path.getsize(p))
