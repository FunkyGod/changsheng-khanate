/// <reference path="./.dy/dy.d.ts" />
// 抖音小站单画布启动层：先装好 dy 云存档承载的存储适配层，再加载互动内容。
// 约定：容器内只显示一块屏幕画布，DOM 文字/按钮不可见也不可点，所有界面都在画布上绘制并用命中区响应。
const ready = dy.deferFeedReady();
const ARCHIVE_KEY = 'cskz_dy_archive_v1';

function parseArchive(raw) {
  if (!raw) return [];
  try {
    const obj = JSON.parse(raw);
    if (obj && Array.isArray(obj.kv)) return obj.kv.filter((e) => Array.isArray(e) && typeof e[0] === 'string');
    if (obj && typeof obj === 'object') return Object.keys(obj).map((k) => [k, String(obj[k])]);
  } catch (e) { /* 旧档/损坏档直接忽略，不阻塞开局 */ }
  return [];
}

async function boot() {
  let entries = [];
  try {
    if (typeof dy.loadArchive === 'function') {
      const res = await dy.loadArchive();
      if (res && res.ok && res.exist && res.archive) entries = parseArchive(res.archive);
    }
  } catch (e) { console.warn('[dy] loadArchive failed', e && e.message ? e.message : e); }

  const kv = new Map(entries);
  let timer = 0;
  let pending = false;
  const flush = () => {
    timer = 0;
    if (!pending) return;
    pending = false;
    try {
      if (typeof dy.saveArchive === 'function') {
        dy.saveArchive(JSON.stringify({ v: 1, key: ARCHIVE_KEY, kv: Array.from(kv.entries()) })).catch(() => {});
      }
    } catch (e) { /* 云存档不可用时本次会话仍在内存里跑 */ }
  };
  const schedule = () => {
    pending = true;
    if (timer) return;
    timer = setTimeout(flush, 700);
  };
  // 只给本互动内容用的最小 localStorage 兼容层；save.js 经 globalThis.__DY_STORE__ 取用。
  globalThis.__DY_STORE__ = {
    getItem: (k) => (kv.has(k) ? kv.get(k) : null),
    setItem: (k, v) => { kv.set(String(k), String(v)); schedule(); },
    removeItem: (k) => { kv.delete(String(k)); schedule(); },
  };

  const app = await import('./app.js');
  app.start({ ready });
}

boot().catch((err) => {
  console.error('[boot] failed', err && err.stack ? err.stack : err);
  try { ready(); } catch (e) { /* ignore */ }
});
