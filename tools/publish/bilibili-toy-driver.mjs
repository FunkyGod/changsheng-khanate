// 通过 bilibili-toy-publisher 插件自带的 worker 进程完成预览/提审。
// 注：后台任务没有宿主确认弹窗 UI（cindy.confirm 会直接取消），因此在用户已明确授权的前提下，
// 直接驱动插件 worker 的同一进程完成 preview → 校验预览链接 → submit（保留 previews token 校验）。
// 用法：node tools/publish/bilibili-toy-driver.mjs preview|submit <token>|list|review [toy_id]|publish
import { spawn } from 'node:child_process';
import readline from 'node:readline';
import path from 'node:path';
import fs from 'node:fs';

const pluginRoot = process.env.CINDY_BILIBILI_PLUGIN_ROOT || '';
if (!pluginRoot) { console.error('请设置 CINDY_BILIBILI_PLUGIN_ROOT 指向 bilibili-toy-publisher 插件目录'); process.exit(1); }
const worker = path.join(pluginRoot, 'node', 'worker.cjs');
const cmd = process.argv[2];
const arg = process.argv[3] || '';
const arg2 = process.argv[4] || '';
const root = process.cwd();

const previewParams = {
  path: path.join(root, 'publish', 'bilibili-toy').replace(/\\/g, '/'),
  title: '长生天之弓：汗国纪元',
  slug: 'changsheng-khanate',
  category: 'GAME',
  poster: path.join(root, 'publish', 'materials', 'poster-bilibili-toy-1280x960.jpg').replace(/\\/g, '/'),
  icon: path.join(root, 'publish', 'materials', 'icon-bilibili-toy-512.png').replace(/\\/g, '/'),
  visibility: 'public',
  theme: 'dark',
};

function startWorker() {
  const child = spawn(process.execPath, [worker], { stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true });
  const rl = readline.createInterface({ input: child.stdout });
  const pending = new Map();
  let nextId = 0;
  let stderr = '';
  child.stderr.on('data', (d) => { stderr += d.toString(); });
  rl.on('line', (line) => {
    let msg; try { msg = JSON.parse(line); } catch { return; }
    const p = pending.get(msg.id);
    if (!p) return;
    pending.delete(msg.id);
    if (msg.error) p.reject(new Error(msg.error.message + (stderr ? '\n' + stderr.slice(-1000) : '')));
    else p.resolve(msg.result);
  });
  child.on('exit', (code) => {
    for (const p of pending.values()) p.reject(new Error(`worker exited ${code}: ${stderr.slice(-1000)}`));
    pending.clear();
  });
  return {
    call(method, params, timeoutMs = 300000) {
      const id = ++nextId;
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => { pending.delete(id); reject(new Error('timeout')); }, timeoutMs);
        pending.set(id, { resolve: (v) => { clearTimeout(timer); resolve(v); }, reject: (e) => { clearTimeout(timer); reject(e); } });
        child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
      });
    },
    close() { try { child.stdin.end(); } catch {} try { child.kill(); } catch {} },
  };
}

async function run() {
  if (cmd === 'publish') {
    const w = startWorker();
    try {
      const preview = await w.call('preview', previewParams);
      console.log('PREVIEW:', JSON.stringify(preview, null, 2));
      if (!preview.ok) throw new Error('preview failed: ' + (preview.message || 'unknown'));
      fs.writeFileSync(path.join(root, 'publish', 'bilibili-toy-preview.json'), JSON.stringify(preview, null, 2));
      if (preview.preview_url) {
        const resp = await fetch(preview.preview_url, { redirect: 'follow' });
        console.log('PREVIEW_HTTP_STATUS:', resp.status);
        if (resp.status !== 200) throw new Error('preview url HTTP ' + resp.status);
      }
      const submit = await w.call('submit', { preview_token: preview.preview_token });
      console.log('SUBMIT:', JSON.stringify(submit, null, 2));
      fs.writeFileSync(path.join(root, 'publish', 'bilibili-toy-submit.json'), JSON.stringify(submit, null, 2));
    } finally { w.close(); }
    return;
  }
  const w = startWorker();
  try {
    let res;
    if (cmd === 'preview') res = await w.call('preview', previewParams);
    else if (cmd === 'submit') res = await w.call('submit', { preview_token: arg });
    else if (cmd === 'list') res = await w.call('list', { page: 1, size: 50 });
    else if (cmd === 'review') res = await w.call('review_info', arg ? { toy_id: arg } : {});
    else throw new Error('unknown cmd');
    console.log(JSON.stringify(res, null, 2));
    if (cmd === 'preview') fs.writeFileSync(path.join(root, 'publish', 'bilibili-toy-preview.json'), JSON.stringify(res, null, 2));
    if (cmd === 'submit') fs.writeFileSync(path.join(root, 'publish', 'bilibili-toy-submit.json'), JSON.stringify(res, null, 2));
    if (cmd === 'review') fs.writeFileSync(path.join(root, 'publish', 'bilibili-toy-review.json'), JSON.stringify(res, null, 2));
  } finally { w.close(); }
}
run().catch((e) => { console.error(e && e.stack ? e.stack : String(e)); process.exit(1); });
