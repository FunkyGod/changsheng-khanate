import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.wasm': 'application/wasm',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.bin': 'application/octet-stream',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.m4a': 'audio/mp4',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.txt': 'text/plain; charset=utf-8',
};

/**
 * Start a local static server for a built web artifact directory.
 * @param {string} rootDir absolute or relative artifact dir (e.g. dist/web)
 * @param {{port?: number, host?: string, spaFallback?: boolean}} opts
 */
export async function startStaticServer(rootDir, opts = {}) {
  const root = path.resolve(rootDir);
  const host = opts.host || '127.0.0.1';
  const spaFallback = opts.spaFallback !== false;
  if (!fs.existsSync(path.join(root, 'index.html'))) {
    throw new Error(`Artifact root has no index.html: ${root}`);
  }

  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url || '/', `http://${host}`);
      let rel = decodeURIComponent(url.pathname);
      if (rel.endsWith('/')) rel += 'index.html';
      // Normalize and prevent traversal
      let filePath = path.resolve(root, `.${rel}`);
      if (!filePath.startsWith(root)) {
        res.writeHead(403).end('Forbidden');
        return;
      }
      let stat = null;
      try { stat = await fsp.stat(filePath); } catch {}
      if (stat && stat.isDirectory()) {
        filePath = path.join(filePath, 'index.html');
        try { stat = await fsp.stat(filePath); } catch { stat = null; }
      }
      if (!stat && spaFallback && !path.extname(rel)) {
        filePath = path.join(root, 'index.html');
        try { stat = await fsp.stat(filePath); } catch { stat = null; }
      }
      if (!stat || !stat.isFile()) {
        res.writeHead(404, { 'cache-control': 'no-store' }).end('Not found');
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      const type = MIME[ext] || 'application/octet-stream';
      const headers = {
        'content-type': type,
        'cache-control': 'no-store',
        'accept-ranges': 'bytes',
        'access-control-allow-origin': '*',
      };
      const range = req.headers.range;
      if (range) {
        const m = /^bytes=(\d*)-(\d*)$/.exec(range);
        if (m) {
          let start = m[1] === '' ? null : Number(m[1]);
          let end = m[2] === '' ? null : Number(m[2]);
          if (start === null && end === null) {
            res.writeHead(416, { 'content-range': `bytes */${stat.size}` }).end();
            return;
          }
          if (start === null) { start = Math.max(0, stat.size - end); end = stat.size - 1; }
          else if (end === null || end >= stat.size) end = stat.size - 1;
          if (start > end) { res.writeHead(416, { 'content-range': `bytes */${stat.size}` }).end(); return; }
          res.writeHead(206, {
            ...headers,
            'content-range': `bytes ${start}-${end}/${stat.size}`,
            'content-length': end - start + 1,
          });
          if (req.method === 'HEAD') { res.end(); return; }
          fs.createReadStream(filePath, { start, end }).pipe(res);
          return;
        }
      }
      res.writeHead(200, { ...headers, 'content-length': stat.size });
      if (req.method === 'HEAD') { res.end(); return; }
      fs.createReadStream(filePath).pipe(res);
    } catch (e) {
      res.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' }).end(String(e?.stack || e));
    }
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(opts.port ?? 0, host, resolve);
  });
  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : opts.port;
  return {
    root,
    host,
    port,
    url: `http://${host}:${port}`,
    close: () => new Promise((resolve) => server.close(() => resolve())),
  };
}

export function findArtifactRoot(preferred) {
  const candidates = preferred
    ? [preferred]
    : ['game/dist/web', 'dist/web', 'game/dist', 'dist'];
  for (const c of candidates) {
    const abs = path.resolve(process.cwd(), c);
    if (fs.existsSync(path.join(abs, 'index.html'))) return abs;
  }
  return null;
}
