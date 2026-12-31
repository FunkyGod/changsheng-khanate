#!/usr/bin/env python3
"""v2 逐关 kHp 自动校准：二分搜索使参考构筑以 1★-2★ 通过（HP 1-12），写回生成器表。"""
import json, re, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from squad_simulator_v2 import sim_level

OUT = Path(__file__).parent
BUILDER = OUT / "build_levels_v2.py"

def run_level(nid, khp):
    # 临时改 builder 里该关 kHp 再生成该关
    s = BUILDER.read_text(encoding="utf-8")
    pat = re.compile(r'(\d+: )0?\.' + r'\d+')
    # 简化：直接改字典行中 nid 对应的值
    m = re.search(r'k_hp = \{([^}]*)\}\[nid\]', s)
    entries = dict((int(k.strip()), float(v)) for k, v in
                   (e.split(':') for e in m.group(1).split(',')))
    entries[nid] = khp
    new = 'k_hp = {' + ', '.join(f'{k}: {v}' for k, v in sorted(entries.items())) + '}[nid]'
    BUILDER.write_text(s.replace(m.group(0), new), encoding="utf-8")
    import subprocess
    subprocess.run([sys.executable, str(BUILDER)], capture_output=True)
    f = next(OUT.glob(f"level_{nid:02d}_*.json"))
    return sim_level(f)

calibrated = {}
for nid in range(2, 21):
    lo, hi = 0.12, 2.2   # kHp 搜索域
    best = None
    for _ in range(10):
        mid = round((lo + hi) / 2, 3)
        r = run_level(nid, mid)
        if r["cleared"] and r["hp"] >= 1:
            best = (mid, r)
            lo = mid  # 尝试更难
        else:
            hi = mid
    if best is None:
        r0 = run_level(nid, 0.12)
        print(f"N{nid:02d} 即使 kHp=0.12 也{'通关但HP<1' if r0['cleared'] else '败退'} -> 需设计层处理（水路线/地图）")
        calibrated[nid] = 0.12
    else:
        k, r = best
        calibrated[nid] = k
        print(f"N{nid:02d} kHp={k} -> {r['stars']}* HP={r['hp']} 结余={r['gold_left']}G")

# 终写回
s = BUILDER.read_text(encoding="utf-8")
m = re.search(r'k_hp = \{([^}]*)\}\[nid\]', s)
new = 'k_hp = {' + ', '.join(f'{k}: {v}' for k, v in sorted(calibrated.items())) + '}[nid]'
BUILDER.write_text(s.replace(m.group(0), new), encoding="utf-8")
import subprocess
subprocess.run([sys.executable, str(BUILDER)], capture_output=True)
print("\ncalibrated kHp written:", calibrated)
