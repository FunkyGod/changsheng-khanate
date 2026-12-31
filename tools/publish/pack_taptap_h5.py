#!/usr/bin/env python3
"""打包 TapTap 开发者平台 H5 包：
- dist/taptap/changsheng_khanate_taptap.zip：根目录 index.html（本地审计/归档）
- publish/taptap-platform/changsheng-khanate-h5.zip：根目录 changsheng-khanate/（平台上传）
"""
from __future__ import annotations
import hashlib
import os
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "dist" / "web"
OUT_ROOT = ROOT / "dist" / "taptap" / "changsheng_khanate_taptap.zip"
OUT_UPLOAD = ROOT / "publish" / "taptap-platform" / "changsheng-khanate-h5.zip"
PREFIX = "changsheng-khanate"


def collect():
    files = []
    for dirpath, _dirnames, filenames in os.walk(SRC):
        for name in sorted(filenames):
            full = Path(dirpath) / name
            rel = full.relative_to(SRC).as_posix()
            files.append((full, rel))
    files.sort(key=lambda x: x[1])
    return files


def write_zip(out_path: Path, files, prefix: str = ""):
    out_path.parent.mkdir(parents=True, exist_ok=True)
    tmp = out_path.with_suffix(".zip.tmp")
    with zipfile.ZipFile(tmp, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
        for full, rel in files:
            arcname = f"{prefix}/{rel}" if prefix else rel
            zf.write(full, arcname)
    tmp.replace(out_path)
    size = out_path.stat().st_size
    sha = hashlib.sha256(out_path.read_bytes()).hexdigest()
    print(f"{out_path.relative_to(ROOT)}: {len(files)} files, {size} B, sha256={sha}")
    return size, sha


def main():
    files = collect()
    assert any(rel == "index.html" for _, rel in files), "dist/web/index.html missing"
    write_zip(OUT_ROOT, files)
    write_zip(OUT_UPLOAD, files, PREFIX)


if __name__ == "__main__":
    main()
