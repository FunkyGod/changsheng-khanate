#!/usr/bin/env python3
"""R14+ 包体优化：只改构建产物（不修改源资产/权威表）。
- fallback PNG 调色板化（96 色、保原尺寸/透明/文件名，帧表与 manifest 不变）
- 去掉被 fidelity override 精确覆盖的基座 GLB（运行期 override 会替换该键）
- 区域底图 webp 重压 q80、props.png 调色板化（保尺寸/文件名）
- v2.js 由 build.mjs 的 esbuild minify 处理
目标：把 Web 包体压到 30MB 预算内，lowfx 仍能正常解码。
"""
import os, sys, json, io, glob
from PIL import Image

def save_palette_png(path, colors):
    im = Image.open(path).convert('RGBA')
    q = im.quantize(colors=colors, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)
    tmp = path + '.tmp.png'
    q.save(tmp, 'PNG', optimize=True)
    # 校验尺寸不变
    with Image.open(tmp) as ck:
        assert ck.size == im.size, (path, ck.size, im.size)
    os.replace(tmp, path)

def main(out_dir, repo_root):
    art = os.path.join(repo_root, 'assets', 'refactor_v2')
    removed = 0
    # 1) 去掉被 fidelity override 覆盖的基座 GLB
    ov_path = os.path.join(art, 'fidelity-overrides.json')
    if os.path.exists(ov_path):
        fo = json.load(open(ov_path, encoding='utf-8'))
        sources = set()
        for o in fo.get('overrides', []):
            s = o.get('source')
            if s:
                sources.add(s.replace('\\', '/'))
        model_root = os.path.join(out_dir, 'models')
        for s in sources:
            p = os.path.join(model_root, s)
            if os.path.isfile(p):
                os.remove(p)
                removed += 1
    # 2) fallback PNG 调色板化（保文件名/尺寸）
    fb = os.path.join(out_dir, 'assets', 'fallback')
    fb_before = fb_after = 0
    if os.path.isdir(fb):
        for f in sorted(glob.glob(os.path.join(fb, '*.png'))):
            fb_before += os.path.getsize(f)
            save_palette_png(f, 96)
            fb_after += os.path.getsize(f)
    # 3) regions 底图/道具压缩（保文件名/尺寸）
    rg_before = rg_after = 0
    reg = os.path.join(out_dir, 'assets', 'regions')
    if os.path.isdir(reg):
        for f in sorted(glob.glob(os.path.join(reg, '*.webp'))):
            rg_before += os.path.getsize(f)
            im = Image.open(f).convert('RGB')
            tmp = f + '.tmp.webp'
            im.save(tmp, 'WEBP', quality=80, method=6)
            os.replace(tmp, f)
            rg_after += os.path.getsize(f)
        pp = os.path.join(reg, 'props.png')
        if os.path.isfile(pp):
            before = os.path.getsize(pp)
            rg_before += before
            save_palette_png(pp, 128)
            rg_after += os.path.getsize(pp)
    def mb(n): return round(n / 1048576, 2)
    print('[optimize-pack] removed base overridden GLB:', removed)
    print('[optimize-pack] fallback PNG: %s -> %s MB' % (mb(fb_before), mb(fb_after)))
    print('[optimize-pack] regions: %s -> %s MB' % (mb(rg_before), mb(rg_after)))

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
