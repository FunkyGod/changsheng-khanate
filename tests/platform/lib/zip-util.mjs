import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export function listZip(zipPath) {
  const py = `
import json, sys, zipfile
with zipfile.ZipFile(sys.argv[1]) as z:
    out = [{"name": i.filename, "size": i.file_size, "compressed": i.compress_size, "isDir": i.is_dir()} for i in z.infolist()]
print(json.dumps(out, ensure_ascii=False))
`;
  const r = spawnSync('python', ['-c', py, zipPath], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`listZip failed: ${r.stderr || r.status}`);
  return JSON.parse(r.stdout);
}

export function extractZip(zipPath, destDir) {
  const py = `
import json, sys, zipfile
dest = sys.argv[2]
with zipfile.ZipFile(sys.argv[1]) as z:
    z.extractall(dest)
print("ok")
`;
  fs.mkdirSync(destDir, { recursive: true });
  const r = spawnSync('python', ['-c', py, zipPath, destDir], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`extractZip failed: ${r.stderr || r.status}`);
}

export function makeTempDir(prefix = 'qa-') {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

export function walkFiles(dir) {
  const out = [];
  const walk = (d) => {
    for (const ent of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, ent.name);
      if (ent.isDirectory()) walk(p);
      else out.push(p);
    }
  };
  walk(dir);
  return out;
}
