# -*- coding: utf-8 -*-
"""将 game/dist/xhs-build 打包为小红书小工具 zip（<=200 文件上限）：
- 内联 game.css 与 favicon 到 index.html，删除独立文件
- 移除运行时不需要的 data/*.json（已内嵌进 game.js）与未引用的 phase_transition 占位图
- zip 根目录必须是 index.html
"""
import os, base64, zipfile, shutil
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, 'game', 'dist', 'xhs-build')
OUT = os.path.join(ROOT, 'dist', 'xiaohongshu', 'changsheng_khanate_xiaohongshu.zip')

html_path = os.path.join(SRC, 'index.html')
html = open(html_path, encoding='utf-8').read()
css_path = os.path.join(SRC, 'assets', 'game.css')
css = open(css_path, encoding='utf-8').read()
html = html.replace('<link rel="stylesheet" href="./assets/game.css" />', '<style>\n' + css + '\n</style>')
fav_path = os.path.join(SRC, 'assets', 'favicon.webp')
if os.path.exists(fav_path):
    b64 = base64.b64encode(open(fav_path, 'rb').read()).decode('ascii')
    html = html.replace('href="./assets/favicon.webp"', 'href="data:image/webp;base64,' + b64 + '"')
open(html_path, 'w', encoding='utf-8').write(html)
for p in [css_path, fav_path,
          os.path.join(SRC, 'data', 'display_names.zhCN.json'),
          os.path.join(SRC, 'data', 'waves_20_nodes.json'),
          os.path.join(SRC, 'assets', 'bosses', 'boss_jalal_piece_phase_transition.webp')]:
    if os.path.exists(p): os.remove(p)
for d in [os.path.join(SRC, 'data')]:
    if os.path.isdir(d) and not os.listdir(d): os.rmdir(d)
files = []
for root, dirs, fs in os.walk(SRC):
    for f in fs:
        p = os.path.join(root, f)
        files.append((p, os.path.relpath(p, SRC).replace('\\', '/')))
print('files', len(files))
assert len(files) <= 200, len(files)
os.makedirs(os.path.dirname(OUT), exist_ok=True)
with zipfile.ZipFile(OUT, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for p, rel in sorted(files, key=lambda x: x[1]):
        z.write(p, rel)
print('zip', os.path.getsize(OUT))
