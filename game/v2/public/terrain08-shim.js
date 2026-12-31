// terrain08 加载 shim：内联纯函数（资产侧 terrain08.js 为权威实现，逐字节同源）
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export function terrain08(table, id, preview = false) {
  const p = table.levels.find(e => e.id === id);
  if (!p || (p.previewOnly && !preview)) return null;
  const knots = [0, ...table.sourceKnots[p.tile], 255];
  const colors = ['#0B1017', p.low, p.mid, p.high, '#F5EDCF'].map(rgb);
  const lut = new Float32Array(256 * 3);
  const mix = table.sourceMix;
  for (let i = 0; i <= 255; i++) {
    let j = 1;
    while (i > knots[j]) ++j;
    const t = (i - knots[j - 1]) / (knots[j] - knots[j - 1]);
    for (let c = 0; c < 3; c++) lut[3 * i + c] = (1 - mix) * (colors[j - 1][c] * (1 - t) + colors[j][c] * t);
  }
  function tint(pixels, stride = 4) {
    if (![3, 4].includes(stride) || pixels.length % stride) throw new Error('Expected RGB or RGBA');
    for (let i = 0; i < pixels.length; i += stride) {
      const j = 3 * ((54 * pixels[i] + 183 * pixels[i + 1] + 19 * pixels[i + 2] + 128) >> 8);
      for (let c = 0; c < 3; c++) pixels[i + c] = Math.round(lut[j + c] + mix * pixels[i + c]);
    }
    return pixels;
  }
  return { palette: p, source: p.tile + '.webp', tint };
}
