import sys, os, glob
from PIL import Image
root = sys.argv[1]
for f in sorted(glob.glob(os.path.join(root, 'assets', 'fallback', '*.png')) + glob.glob(os.path.join(root, 'assets', 'ui', '*.png')) + glob.glob(os.path.join(root, 'assets', 'fx', '*.png'))):
    im = Image.open(f).convert('RGBA')
    q = im.quantize(colors=96, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)
    tmp = f + '.tmp.png'
    q.save(tmp, 'PNG', optimize=True)
    with Image.open(tmp) as ck:
        assert ck.size == im.size, (f, ck.size, im.size)
    os.replace(tmp, f)
print('[xhs] quantized PNGs')
