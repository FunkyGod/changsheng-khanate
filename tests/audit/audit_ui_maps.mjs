#!/usr/bin/env node
/**
 * Round 3 Audit — UI / World Map / Battle Panel / Modals / Touch targets / Overlap / Clipping.
 * Read-only audit against game/dist/web; writes tests/reports/audit_ui_maps.json + screenshots.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  MOBILE_VIEWPORTS, REPO_ROOT, launchBrowser, newMobilePage, waitForAppReady, screenshot,
} from '../e2e/lib/harness.mjs';
import { startStaticServer, findArtifactRoot } from '../scripts/lib/static-server.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');
const SHOTS = path.join(ROOT, 'tests/screenshots/round3_ui');
fs.mkdirSync(SHOTS, { recursive: true });
fs.mkdirSync(path.join(ROOT, 'tests/reports'), { recursive: true });

const I18N = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'data/i18n/display_names.zhCN.json'), 'utf8'));
const NODE_NAMES = I18N.entities.nodes;

const root = findArtifactRoot(process.env.QA_ARTIFACT_ROOT);
const report = {
  timestamp: new Date().toISOString(),
  artifactRoot: root,
  viewports: MOBILE_VIEWPORTS,
  home: {}, map: {}, mapTaps: {}, battle: {}, modals: {},
};
const browser = await launchBrowser();
const server = await startStaticServer(root);
const origin = server.url;

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function measureInteractive(page) {
  return page.evaluate(() => {
    const vw = window.innerWidth, vh = window.innerHeight;
    const sel = 'button, [role="button"], a, input, select, [data-action], [tabindex]';
    const scope = document.querySelector('#modal-root .modal-card') || document.querySelector('.screen.active') || document;
    const els = [...new Set([...scope.querySelectorAll(sel)])];
    const items = [];
    for (const el of els) {
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) continue;
      if (r.bottom < 0 || r.top > vh || r.right < 0 || r.left > vw) continue;
      const label = (el.getAttribute('aria-label') || el.innerText || el.title || el.id || el.className || '').trim().replace(/\s+/g, ' ').slice(0, 40);
      const center = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      let coveredBy = null;
      if (center.x >= 0 && center.y >= 0 && center.x < vw && center.y < vh) {
        const top = document.elementFromPoint(center.x, center.y);
        if (top && !(el === top || el.contains(top) || top.contains(el))) {
          coveredBy = `${top.tagName}.${String(top.className || '').slice(0, 24)}[${top.dataset?.action || ''}]`;
        }
      }
      items.push({ label, tag: el.tagName, action: el.dataset?.action || '', w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.left), y: Math.round(r.top), coveredBy });
    }
    // pairwise overlap of visible buttons
    const overlaps = [];
    for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
      const a = items[i], b = items[j];
      const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
      const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      if (ox > 4 && oy > 4) overlaps.push([`${a.label}(${a.action})`, `${b.label}(${b.action})`, Math.round(ox * oy)]);
    }
    // text clipping: elements with text overflow hidden clipped
    const clipped = [];
    for (const el of document.querySelectorAll('button, .mn-name, .nd-title, .nd-sub, .tp-title b, .bc-name, .bc-role, .cc-name, .modal-head h3, .panel-note, .res-sub, .pt-box span, .ti-head b, .bs-name, .hs-name, .bp-hint')) {
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      if ((cs.overflowX === 'hidden' || cs.overflowX === 'clip') && el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 0) {
        clipped.push({ el: el.className || el.tagName, text: (el.innerText || '').trim().slice(0, 40), sw: el.scrollWidth, cw: el.clientWidth, overflow: cs.overflow });
      }
    }
    return {
      vw, vh, count: items.length,
      small: items.filter((x) => x.w < 44 || x.h < 44),
      covered: items.filter((x) => x.coveredBy),
      overlaps: overlaps.slice(0, 20),
      clipped: clipped.slice(0, 30),
      overflowPx: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - vw,
    };
  });
}

async function auditHome() {
  for (const vp of MOBILE_VIEWPORTS) {
    const { context, page } = await newMobilePage(browser, vp, { origin, blockExternal: true });
    try {
      await page.goto(origin + '/?reset=1', { waitUntil: 'domcontentloaded' });
      await waitForAppReady(page, 12000);
      await wait(500);
      report.home[vp.name] = await measureInteractive(page);
      await screenshot(page, SHOTS, `home_${vp.name}`);
    } finally { await context.close(); }
  }
}

async function auditMap() {
  for (const vp of MOBILE_VIEWPORTS) {
    const { context, page } = await newMobilePage(browser, vp, { origin, blockExternal: true });
    try {
      await page.goto(origin + '/?screen=map', { waitUntil: 'domcontentloaded' });
      await waitForAppReady(page, 12000);
      await wait(600);
      const info = await page.evaluate((expected) => {
        const vw = window.innerWidth, vh = window.innerHeight;
        const nodes = [...document.querySelectorAll('.map-node')].map((el) => {
          const r = el.getBoundingClientRect();
          const nameEl = el.querySelector('.mn-name');
          const starsEl = el.querySelector('.mn-stars');
          const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
          const top = (cx >= 0 && cy >= 0 && cx < vw && cy < vh) ? document.elementFromPoint(cx, cy) : null;
          return {
            id: Number(el.dataset.node), name: nameEl?.textContent?.trim(), expected: expected[`node_${String(el.dataset.node).padStart(2, '0')}`],
            stars: starsEl?.textContent?.trim(),
            x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height),
            cx: Math.round(cx), cy: Math.round(cy),
            labelClip: nameEl ? nameEl.scrollWidth > nameEl.clientWidth + 1 : false,
            coveredBy: top && !(el === top || el.contains(top)) ? `${top.tagName}.${String(top.className || '').slice(0, 26)}` : null,
          };
        });
        const overlaps = [];
        for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i], b = nodes[j];
          const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
          const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
          if (ox > 3 && oy > 3) overlaps.push([a.id, b.id, Math.round(ox * oy)]);
        }
        const acts = [...document.querySelectorAll('.act-label')].map((el) => {
          const r = el.getBoundingClientRect();
          return { text: el.textContent.trim(), x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) };
        });
        const actOverlaps = [];
        for (const a of acts) for (const n of nodes) {
          const ox = Math.min(a.x + a.w, n.x + n.w) - Math.max(a.x, n.x);
          const oy = Math.min(a.y + a.h, n.y + n.h) - Math.max(a.y, n.y);
          if (ox > 3 && oy > 3) actOverlaps.push([a.text, n.id, Math.round(ox * oy)]);
        }
        const mapScroll = document.querySelector('.map-scroll');
        const detail = document.querySelector('#node-detail')?.getBoundingClientRect();
        return {
          vw, vh, nodeCount: nodes.length, nodes, overlaps: overlaps.slice(0, 20), acts, actOverlaps,
          clippedLabels: nodes.filter((n) => n.labelClip).map((n) => ({ id: n.id, name: n.name })),
          coveredNodes: nodes.filter((n) => n.coveredBy).map((n) => ({ id: n.id, by: n.coveredBy })),
          wrongNames: nodes.filter((n) => n.name !== n.expected).map((n) => ({ id: n.id, got: n.name, exp: n.expected })),
          offscreenNodes: nodes.filter((n) => n.cx < 0 || n.cx > vw).map((n) => n.id),
          scroll: mapScroll ? { scrollH: mapScroll.scrollHeight, clientH: mapScroll.clientHeight, scrollW: mapScroll.scrollWidth, clientW: mapScroll.clientWidth, overflowY: getComputedStyle(mapScroll).overflowY } : null,
          detailRect: detail ? { x: Math.round(detail.x), y: Math.round(detail.y), w: Math.round(detail.width), h: Math.round(detail.height) } : null,
          overflowPx: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - vw,
          buttons: document.querySelectorAll('#screen-map button').length,
        };
      }, NODE_NAMES);
      report.map[vp.name] = { ...info, ui: await measureInteractive(page) };
      await screenshot(page, SHOTS, `map_${vp.name}`);
      if (vp.name === '390x844') {
        // Tap every node and verify selection detail updates to expected name
        const fails = [];
        for (let i = 1; i <= 20; i++) {
          try {
            await page.locator(`.map-node[data-node="${i}"]`).tap({ timeout: 4000 });
            await wait(160);
            const dt = await page.locator('#node-detail').innerText();
            if (!dt.includes(NODE_NAMES[`node_${String(i).padStart(2, '0')}`])) fails.push({ i, text: dt.replace(/\n/g, ' | ').slice(0, 80) });
          } catch (e) { fails.push({ i, error: String(e.message || e).slice(0, 100) }); }
        }
        report.mapTaps = { tested: 20, failures: fails };
        await screenshot(page, SHOTS, 'map_node20_selected');
      }
    } finally { await context.close(); }
  }
}

async function auditBattle() {
  for (const vp of MOBILE_VIEWPORTS) {
    const { context, page, diag } = await newMobilePage(browser, vp, { origin, blockExternal: true });
    try {
      await page.goto(origin + '/?reset=1', { waitUntil: 'domcontentloaded' });
      await waitForAppReady(page, 12000);
      await wait(300);
      await page.evaluate(() => {
        const t = window.__gameTest; t.startBattle(4, { seed: 42 }); t.setPaused(true);
        t.placeTower('kesig_archer', 2, 1, 3, null);
      });
      await wait(800);
      const base = await measureInteractive(page);
      const extra = await page.evaluate(() => {
        const strip = document.querySelector('.build-strip');
        const stripInfo = strip ? { scrollW: strip.scrollWidth, clientW: strip.clientWidth, scrollable: strip.scrollWidth > strip.clientWidth + 1, overflowX: getComputedStyle(strip).overflowX } : null;
        // tower panel after selecting Lv3 archer at (2,1)
        const r = window.__gameTest.app.renderer; const fx = document.querySelector('#fx-canvas').getBoundingClientRect();
        const p = r.project(2 + 0.5, 0.02, 1 + 0.5);
        return { stripInfo, slotPt: { x: fx.left + p.x * fx.width / r.W, y: fx.top + p.y * fx.height / r.H } };
      });
      await page.touchscreen.tap(extra.slotPt.x, extra.slotPt.y);
      await wait(350);
      const panel = await page.evaluate(() => {
        const p = document.querySelector('.tower-panel');
        const panelBox = document.querySelector('#bottom-panel')?.getBoundingClientRect();
        const items = {};
        for (const sel of ['.branch-card[data-branch="A"]', '.branch-card[data-branch="B"]', '[data-action="b-upgrade"]', '[data-action="b-respec"]', '[data-action="b-target"]', '[data-action="b-sell"]', '#tp-move']) {
          const el = document.querySelector(sel);
          if (!el) { items[sel] = null; continue; }
          const rc = el.getBoundingClientRect();
          const cx = rc.left + rc.width / 2, cy = rc.top + rc.height / 2;
          const top = (cx >= 0 && cy >= 0 && cx < innerWidth && cy < innerHeight) ? document.elementFromPoint(cx, cy) : null;
          items[sel] = { x: Math.round(rc.x), y: Math.round(rc.y), w: Math.round(rc.width), h: Math.round(rc.height), visibleInPanel: p ? (rc.top >= p.getBoundingClientRect().top - 2 && rc.bottom <= p.getBoundingClientRect().bottom + 2) : null, coveredBy: top && !(el === top || el.contains(top)) ? `${top.tagName}.${String(top.className || '').slice(0, 20)}` : null };
        }
        return {
          panelBox: panelBox ? { x: Math.round(panelBox.x), y: Math.round(panelBox.y), w: Math.round(panelBox.width), h: Math.round(panelBox.height) } : null,
          panelScroll: p ? { scrollH: p.scrollHeight, clientH: p.clientHeight, scrollable: p.scrollHeight > p.clientHeight + 1, overflowY: getComputedStyle(p).overflowY } : null,
          items,
        };
      });
      report.battle[vp.name] = { ui: base, ...extra, panel, diag: { consoleErrors: diag.consoleErrors.slice(0, 5), pageErrors: diag.pageErrors.slice(0, 3) } };
      await screenshot(page, SHOTS, `battle_lv3_panel_${vp.name}`);
    } finally { await context.close(); }
  }
}

async function auditModals() {
  const vp = MOBILE_VIEWPORTS[0]; // smallest 360x640 stress
  const { context, page } = await newMobilePage(browser, vp, { origin, blockExternal: true });
  try {
    await page.goto(origin + '/?reset=1', { waitUntil: 'domcontentloaded' });
    await waitForAppReady(page, 12000); await wait(400);
    const actions = ['open-recruit', 'open-heroes', 'open-tech', 'open-prestige', 'open-idle', 'open-daily', 'open-codex', 'open-settings', 'open-endless'];
    for (const act of actions) {
      await page.evaluate((act) => { const el = document.querySelector(`[data-action="${act}"]`); if (el) el.click(); }, act);
      await wait(280);
      const m = await page.evaluate(() => {
        const card = document.querySelector('#modal-root .modal-card');
        const body = document.querySelector('#modal-root .modal-body');
        const root = document.querySelector('#modal-root');
        if (!card) return { open: false };
        const r = card.getBoundingClientRect();
        const close = card.querySelector('.modal-close')?.getBoundingClientRect();
        return {
          open: true, title: card.querySelector('.modal-head h3')?.textContent?.trim(),
          card: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) },
          outOfViewport: r.top < -1 || r.left < -1 || r.bottom > innerHeight + 1 || r.right > innerWidth + 1,
          bodyScroll: body ? { scrollH: body.scrollHeight, clientH: body.clientHeight, scrollable: body.scrollHeight > body.clientHeight + 1, overflowY: getComputedStyle(body).overflowY } : null,
          closeSize: close ? { w: Math.round(close.width), h: Math.round(close.height) } : null,
          rootOverflow: root ? Math.max(root.scrollWidth, document.documentElement.scrollWidth) - innerWidth : 0,
        };
      });
      const ui = m.open ? await measureInteractive(page) : null;
      report.modals[act] = { modal: m, ui };
      // close modal cleanly
      await page.evaluate(() => { const el = document.querySelector('#modal-root .modal-close'); if (el) el.click(); });
      await wait(160);
    }
  } finally { await context.close(); }
}

try {
  await auditHome();
  await auditMap();
  await auditBattle();
  await auditModals();
} finally {
  await browser.close();
  await server.close();
}
fs.writeFileSync(path.join(ROOT, 'tests/reports/audit_ui_maps.json'), JSON.stringify(report, null, 2), 'utf8');

// concise console summary
for (const vp of MOBILE_VIEWPORTS) {
  const h = report.home[vp.name], m = report.map[vp.name];
  console.log(`\n== ${vp.name} ==`);
  console.log('home small', h.small.map((x) => `${x.label}(${x.w}x${x.h})`).join(', ') || 'none');
  console.log('home covered', h.covered.map((x) => `${x.label}←${x.coveredBy}`).join(', ') || 'none');
  console.log('home clipped', h.clipped.map((x) => `${x.text}[${x.sw}>${x.cw}]`).join(', ') || 'none');
  console.log('map overlaps', JSON.stringify(m.overlaps), 'actOverlaps', JSON.stringify(m.actOverlaps));
  console.log('map covered', JSON.stringify(m.coveredNodes), 'clippedLabels', JSON.stringify(m.clippedLabels), 'wrongNames', m.wrongNames.length, 'offscreen', JSON.stringify(m.offscreenNodes));
  console.log('map small targets', m.ui.small.map((x) => `${x.label}(${x.w}x${x.h})`).join(', ') || 'none', 'overflowPx', m.overflowPx);
  const b = report.battle[vp.name];
  console.log('battle small', b.ui.small.map((x) => `${x.label}(${x.w}x${x.h})`).join(', ') || 'none');
  console.log('battle strip', JSON.stringify(b.stripInfo), 'panelScroll', JSON.stringify(b.panel.panelScroll));
  console.log('battle panel items', Object.entries(b.panel.items).map(([k, v]) => `${k}:${v ? `${v.w}x${v.h}${v.visibleInPanel ? '' : ' OUT'}${v.coveredBy ? ' covered:' + v.coveredBy : ''}` : 'MISSING'}`).join(' | '));
}
console.log('\nmodal summary:');
for (const [act, m] of Object.entries(report.modals)) {
  if (!m.modal.open) { console.log(act, 'NOT OPEN'); continue; }
  console.log(act, m.modal.title, 'card', JSON.stringify(m.modal.card), 'out', m.modal.outOfViewport, 'scroll', m.modal.bodyScroll ? `${m.modal.bodyScroll.scrollH}/${m.modal.bodyScroll.clientH}` : '-', 'close', JSON.stringify(m.modal.closeSize), 'small', m.ui.small.length, 'covered', m.ui.covered.length, 'clipped', m.ui.clipped.length);
}
console.log('\nmap tap failures:', JSON.stringify(report.mapTaps));
console.log('saved: tests/reports/audit_ui_maps.json');
