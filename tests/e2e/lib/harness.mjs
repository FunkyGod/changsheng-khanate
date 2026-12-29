import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(__dirname, '../../..');

export const DEFAULT_CHROME =
  process.env.CHROME_PATH ||
  process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';

export const MOBILE_VIEWPORTS = [
  { name: '360x640', width: 360, height: 640, dpr: 2 },
  { name: '390x844', width: 390, height: 844, dpr: 2 },
  { name: '430x932', width: 430, height: 932, dpr: 2 },
  { name: '412x915', width: 412, height: 915, dpr: 2 },
];

export async function launchBrowser() {
  if (!fs.existsSync(DEFAULT_CHROME)) {
    throw new Error(`Chromium not found at ${DEFAULT_CHROME}. Set CHROME_PATH env.`);
  }
  return chromium.launch({
    executablePath: DEFAULT_CHROME,
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-dev-shm-usage',
      '--ignore-gpu-blocklist',
      '--enable-webgl',
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--autoplay-policy=no-user-gesture-required',
      '--mute-audio',
      '--hide-scrollbars',
    ],
  });
}

/**
 * Create a mobile-like browser context/page and start collecting diagnostics.
 */
export async function newMobilePage(browser, viewport = MOBILE_VIEWPORTS[1], opts = {}) {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    screen: { width: viewport.width, height: viewport.height },
    deviceScaleFactor: opts.dpr ?? viewport.dpr ?? 2,
    isMobile: true,
    hasTouch: true,
    locale: 'zh-CN',
    timezoneId: 'Asia/Shanghai',
    colorScheme: 'dark',
    reducedMotion: 'no-preference',
    userAgent:
      'Mozilla/5.0 (Linux; Android 12; Pixel 6) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Mobile Safari/537.36',
  });
  const page = await context.newPage();
  const diag = {
    consoleErrors: [],
    consoleWarnings: [],
    consoleAll: [],
    pageErrors: [],
    requestFailures: [],
    responses: [],
    requests: [],
  };
  const origin = opts.origin || null;
  const blockExternal = opts.blockExternal !== false;

  page.on('console', (msg) => {
    const type = msg.type();
    const text = msg.text();
    diag.consoleAll.push({ type, text });
    if (type === 'error') diag.consoleErrors.push(text);
    else if (type === 'warning') diag.consoleWarnings.push(text);
  });
  page.on('pageerror', (err) => diag.pageErrors.push(String(err?.stack || err)));
  page.on('requestfailed', (req) => {
    diag.requestFailures.push({ url: req.url(), method: req.method(), failure: req.failure()?.errorText });
  });
  page.on('response', (res) => {
    diag.responses.push({ url: res.url(), status: res.status(), contentType: res.headers()['content-type'] || '' });
  });
  page.on('request', (req) => {
    diag.requests.push({ url: req.url(), method: req.method(), resourceType: req.resourceType() });
  });

  if (opts.blockExternal && origin) {
    await context.route('**/*', (route) => {
      const url = route.request().url();
      if (url.startsWith(origin) || url.startsWith('data:') || url.startsWith('blob:') || url.startsWith('about:')) {
        return route.continue();
      }
      return route.abort('blockedbyclient');
    });
  }

  return { context, page, diag };
}

export async function waitForAppReady(page, timeoutMs = 15000) {
  const start = Date.now();
  let signal = 'unknown';
  try {
    await page.waitForFunction(() => {
      const t = window.__gameTest;
      if (t) {
        if (typeof t.isReady === 'function') return !!t.isReady();
        if (typeof t.ready === 'boolean') return t.ready;
        if (typeof t.getState === 'function') {
          try { const s = t.getState(); if (s && (s.ready || s.scene || s.screen)) return true; } catch {}
        }
      }
      const canvas = document.querySelector('canvas');
      if (canvas && canvas.width > 0 && canvas.height > 0) return true;
      const bodyText = (document.body?.innerText || '').trim();
      return bodyText.length > 8 || !!document.querySelector('button, [role="button"], .btn');
    }, { timeout: timeoutMs, polling: 100 });
    signal = await page.evaluate(() => {
      const t = window.__gameTest;
      if (t && typeof t.isReady === 'function') return 'testApi.isReady';
      if (t && typeof t.ready === 'boolean') return 'testApi.ready';
      const canvas = document.querySelector('canvas');
      if (canvas && canvas.width > 0) return 'canvas';
      return 'dom';
    });
  } catch (e) {
    signal = `timeout(${timeoutMs}ms)`;
  }
  const elapsed = Date.now() - start;
  const perf = await page.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0];
    return {
      domContentLoaded: nav ? Math.round(nav.domContentLoadedEventEnd) : null,
      loadEvent: nav ? Math.round(nav.loadEventEnd) : null,
      now: Math.round(performance.now()),
      domNodes: document.getElementsByTagName('*').length,
    };
  }).catch(() => ({}));
  return { ready: !signal.startsWith('timeout'), signal, elapsedMs: elapsed, perf };
}

export async function screenshot(page, dir, name) {
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${name}.png`);
  await page.screenshot({ path: file, fullPage: false }).catch(async () => {
    await page.screenshot({ path: file }).catch(() => {});
  });
  return file;
}

export async function getTestApiInfo(page) {
  return page.evaluate(() => {
    const t = window.__gameTest;
    if (!t) return { present: false, keys: [] };
    const keys = Object.keys(t);
    const funcs = keys.filter((k) => typeof t[k] === 'function');
    let state = null;
    try {
      if (typeof t.getState === 'function') state = t.getState();
      else if (typeof t.getSnapshot === 'function') state = t.getSnapshot();
    } catch (e) { state = { error: String(e) }; }
    let stateKeys = [];
    let statePreview = null;
    try {
      stateKeys = state && typeof state === 'object' ? Object.keys(state) : [];
      statePreview = state ? JSON.parse(JSON.stringify(state)) : null;
      if (statePreview && JSON.stringify(statePreview).length > 4000) {
        statePreview = JSON.stringify(statePreview).slice(0, 4000) + '…';
      }
    } catch {}
    return { present: true, keys, funcs, stateKeys, statePreview };
  });
}

export async function checkLayout(page) {
  return page.evaluate(() => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const doc = document.documentElement;
    const body = document.body;
    const overflow = Math.max(doc.scrollWidth, body?.scrollWidth || 0) - vw;
    const smallTouch = [];
    const visibleButtons = [];
    const els = Array.from(document.querySelectorAll(
      'button, [role="button"], a, input, select, [data-touch], [tabindex], .btn, [class*="btn"], [class*="button"]'
    ));
    for (const el of els) {
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) continue;
      // visible within viewport (partially OK)
      if (r.bottom < 0 || r.top > vh || r.right < 0 || r.left > vw) continue;
      const label = (el.getAttribute('aria-label') || el.innerText || el.title || el.id || el.className || '').trim().slice(0, 32);
      const item = { label, w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.left), y: Math.round(r.top), tag: el.tagName };
      visibleButtons.push(item);
      if ((r.width < 44 || r.height < 44) && !(el.tagName === 'A' && r.height < 30)) {
        smallTouch.push(item);
      }
    }
    const canvases = Array.from(document.querySelectorAll('canvas')).map((c) => {
      const r = c.getBoundingClientRect();
      return { w: c.width, h: c.height, cssW: Math.round(r.width), cssH: Math.round(r.height) };
    });
    return {
      vw, vh,
      dpr: window.devicePixelRatio,
      overflowPx: overflow,
      scrollWidth: Math.max(doc.scrollWidth, body?.scrollWidth || 0),
      bodyScrollHeight: body?.scrollHeight || 0,
      hasViewportMeta: !!document.querySelector('meta[name="viewport"]'),
      viewportMeta: document.querySelector('meta[name="viewport"]')?.getAttribute('content') || '',
      hasHorizontalScroll: overflow > 1,
      canvases,
      visibleButtonCount: visibleButtons.length,
      smallTouch: smallTouch.slice(0, 30),
      smallTouchCount: smallTouch.length,
      visibleButtons: visibleButtons.slice(0, 40),
      webgl: (() => {
        try {
          const c = document.createElement('canvas');
          const gl = c.getContext('webgl2') || c.getContext('webgl');
          if (!gl) return { available: false };
          const dbg = gl.getExtension('WEBGL_debug_renderer_info');
          return {
            available: true,
            version: gl.getParameter(gl.VERSION),
            renderer: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
          };
        } catch (e) { return { available: false, error: String(e) }; }
      })(),
      title: document.title,
      lang: document.documentElement.lang,
      textSample: (document.body?.innerText || '').trim().slice(0, 300),
    };
  });
}

/**
 * Find visible element by text (exact/contains), tap with touch semantics.
 */
export async function findVisibleByText(page, text, opts = {}) {
  const selectors = opts.selectors || ['button', '[role="button"]', 'a', 'div', 'span', 'label', '[class*="btn"]', '[class*="button"]'];
  // Prefer semantic interactive elements, shortest matching text.
  const handles = await page.locator(selectors.join(',')).all();
  let best = null;
  let bestScore = Infinity;
  for (const h of handles) {
    try {
      if (!(await h.isVisible())) continue;
      const t = ((await h.innerText()) || '').trim();
      if (!t) continue;
      const ok = opts.exact ? t === text : t.includes(text);
      if (!ok) continue;
      if (t.length > (opts.maxLen || text.length + 20)) continue;
      const box = await h.boundingBox();
      if (!box || box.width < 2 || box.height < 2) continue;
      const score = t.length * 10 + box.width * box.height * 0.001;
      if (score < bestScore) { best = h; bestScore = score; }
    } catch {}
  }
  return best;
}

export async function tapText(page, text, opts = {}) {
  const el = await findVisibleByText(page, text, opts);
  if (!el) return false;
  try {
    await el.scrollIntoViewIfNeeded({ timeout: 1000 }).catch(() => {});
    const box = await el.boundingBox();
    if (box) {
      // Touch-first tap in the element center; falls back to DOM click for canvas overlays.
      await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    } else {
      await el.click();
    }
    await page.waitForTimeout(opts.settle ?? 350);
    return true;
  } catch {
    try { await el.click({ timeout: 2000 }); await page.waitForTimeout(opts.settle ?? 350); return true; } catch { return false; }
  }
}

/**
 * Drag with touch events via CDP (for building/moving towers on canvas).
 */
export async function touchDrag(page, fromX, fromY, toX, toY, steps = 12, holdMs = 60) {
  const client = await page.context().newCDPSession(page);
  await client.send('Input.dispatchTouchEvent', {
    type: 'touchStart', touchPoints: [{ x: fromX, y: fromY, id: 1 }],
  });
  await page.waitForTimeout(holdMs);
  for (let i = 1; i <= steps; i++) {
    const x = fromX + ((toX - fromX) * i) / steps;
    const y = fromY + ((toY - fromY) * i) / steps;
    await client.send('Input.dispatchTouchEvent', {
      type: 'touchMove', touchPoints: [{ x, y, id: 1 }],
    });
    await page.waitForTimeout(20);
  }
  await page.waitForTimeout(holdMs);
  await client.send('Input.dispatchTouchEvent', {
    type: 'touchEnd', touchPoints: [],
  });
  await client.detach().catch(() => {});
}

export async function tapPoint(page, x, y) {
  await page.touchscreen.tap(x, y);
  await page.waitForTimeout(250);
}
