import fs from 'node:fs';
import path from 'node:path';
import {
  MOBILE_VIEWPORTS,
  newMobilePage,
  waitForAppReady,
  screenshot,
  getTestApiInfo,
  checkLayout,
} from '../lib/harness.mjs';

function isExternal(url, origin) {
  return /^https?:\/\//i.test(url) && !url.startsWith(origin);
}

function sameOriginFailures(diag, origin) {
  return diag.requestFailures.filter((f) => !isExternal(f.url, origin));
}

function badResponses(diag, origin) {
  return diag.responses.filter((r) => r.url.startsWith(origin) && r.status >= 400);
}

export async function runSmoke({ browser, rec, origin, shotsDir }) {
  rec.section('SMOKE · 首屏启动 / 控制台 / 首屏截图（390×844）');
  const vp = MOBILE_VIEWPORTS[1];
  const { context, page, diag } = await newMobilePage(browser, vp, { origin, blockExternal: true });
  let readyInfo;
  try {
    await page.goto(origin + '/', { waitUntil: 'domcontentloaded', timeout: 20000 });
    readyInfo = await waitForAppReady(page, 15000);
    await page.waitForTimeout(800);
    rec.check(readyInfo.ready, '游戏首屏在 15s 内可交互', `signal=${readyInfo.signal}`);
    rec.info('启动信号', `signal=${readyInfo.signal}, elapsed=${readyInfo.elapsedMs}ms, perf=${JSON.stringify(readyInfo.perf)}`);

    const layout = await checkLayout(page);
    rec.check(layout.title.length > 0, '页面 title 非空', 'title 为空', `title="${layout.title}"`);
    rec.check(layout.lang.toLowerCase().startsWith('zh'), '页面 lang 为中文', `lang=${layout.lang}`, `lang=${layout.lang}`);
    const active = await page.evaluate(() => {
      const el = document.querySelector('.screen.active');
      return { id: el?.id || '', textLen: (el?.innerText || '').trim().length, childCount: el ? el.children.length : 0 };
    });
    rec.check(active.childCount > 0 && active.textLen > 10, '主界面 DOM 内容已渲染（非空白）',
      `active=${active.id} children=${active.childCount} textLen=${active.textLen}`);
    if (layout.canvases.length) {
      const c = layout.canvases[0];
      rec.check(c.cssW > 100 && c.cssH > 100, '主 canvas 尺寸有效', `css=${c.cssW}x${c.cssH}, buffer=${c.w}x${c.h}`);
      rec.check(c.cssW <= layout.vw + 1, '主 canvas 不超出视口宽', `canvas cssW=${c.cssW} > vw=${layout.vw}`);
    } else {
      rec.info('首屏为 DOM 界面', '主界面无 canvas（战斗内 3D 画布由 BT 用例检查）');
    }
    const shot = await screenshot(page, shotsDir, 'smoke_390x844_main');
    rec.info('首屏截图', shot);

    const api = await getTestApiInfo(page);
    if (api.present) rec.info('window.__gameTest 可用', `keys=${api.keys.join(',')}; stateKeys=${api.stateKeys.join(',')}`);
    else rec.warn('window.__gameTest 不存在', '无法通过测试接口加速/跳波，后续流程测试将优先依赖 UI');

    const sameFail = sameOriginFailures(diag, origin);
    rec.check(sameFail.length === 0, '无同源资源加载失败', JSON.stringify(sameFail).slice(0, 500));
    const bad = badResponses(diag, origin);
    rec.check(bad.length === 0, '无同源 4xx/5xx 资源响应', bad.map((b) => `${b.status} ${b.url}`).join('; ').slice(0, 500));
    rec.check(diag.pageErrors.length === 0, '无未捕获页面异常 pageerror', diag.pageErrors.slice(0, 3).join(' || ').slice(0, 800));
    rec.check(diag.consoleErrors.length === 0, '无 console.error', diag.consoleErrors.slice(0, 5).join(' || ').slice(0, 800));
    if (diag.consoleWarnings.length) rec.warn('存在 console.warn', diag.consoleWarnings.slice(0, 5).join(' || ').slice(0, 500));
    const ext = diag.requests.filter((r) => isExternal(r.url, origin));
    rec.check(ext.length === 0, '首屏无外网请求', ext.map((r) => r.url).join('; ').slice(0, 500));
  } catch (e) {
    rec.fail('smoke 执行异常', String(e?.stack || e));
  } finally {
    await context.close();
  }
}

export async function runLayout({ browser, rec, origin, shotsDir }) {
  rec.section('LAYOUT · 三手机视口竖屏布局 / 横向滚动 / 触摸热区');
  for (const vp of MOBILE_VIEWPORTS) {
    const { context, page, diag } = await newMobilePage(browser, vp, { origin, blockExternal: true });
    try {
      await page.goto(origin + '/', { waitUntil: 'domcontentloaded', timeout: 20000 });
      const ready = await waitForAppReady(page, 15000);
      await page.waitForTimeout(600);
      if (!ready.ready) {
        rec.fail(`视口 ${vp.name} 启动`, `未就绪 signal=${ready.signal}`);
        continue;
      }
      const m = await checkLayout(page);
      await screenshot(page, shotsDir, `layout_${vp.name}`);
      rec.check(m.overflowPx <= 1, `视口 ${vp.name} 无横向滚动`, `overflow=${m.overflowPx}px scrollWidth=${m.scrollWidth} vw=${m.vw}`);
      rec.check(m.hasViewportMeta && /width=device-width/.test(m.viewportMeta), `视口 ${vp.name} viewport meta 正确`,
        `meta="${m.viewportMeta}"`);
      rec.check(m.viewportMeta.includes('viewport-fit=cover'), `视口 ${vp.name} viewport-fit=cover 覆盖安全区`,
        `meta="${m.viewportMeta}"`);
      if (m.canvases.length) {
        rec.check(m.canvases[0].cssW <= vp.width + 1, `视口 ${vp.name} canvas 适配宽度`, JSON.stringify(m.canvases));
      } else {
        const activeInfo = await page.evaluate(() => {
          const el = document.querySelector('.screen.active');
          return { id: el?.id || '', textLen: (el?.innerText || '').trim().length };
        });
        rec.check(activeInfo.textLen > 8, `视口 ${vp.name} 活动界面有内容`,
          `active=${activeInfo.id} textLen=${activeInfo.textLen}`);
      }
      rec.info(`视口 ${vp.name} 尺寸`, `dpr=${m.dpr} 热区元素=${m.visibleButtonCount} 小热区=${m.smallTouchCount} ` +
        (m.smallTouchCount ? JSON.stringify(m.smallTouch.slice(0, 5)) : ''));
      if (m.smallTouchCount > 0) {
        rec.fail(`视口 ${vp.name} 触摸热区 ≥44px`, `发现 ${m.smallTouchCount} 个: ${JSON.stringify(m.smallTouch.slice(0, 8))}`);
      } else {
        rec.pass(`视口 ${vp.name} 可交互元素热区 ≥44px`, `检测元素数=${m.visibleButtonCount}`);
      }
      rec.check(diag.consoleErrors.length === 0 && diag.pageErrors.length === 0,
        `视口 ${vp.name} 无 console.error / pageerror`,
        diag.consoleErrors.concat(diag.pageErrors).slice(0, 3).join(' || ').slice(0, 500));
    } catch (e) {
      rec.fail(`视口 ${vp.name} 布局检查异常`, String(e?.stack || e));
    } finally {
      await context.close();
    }
  }
}

export async function runOffline({ browser, rec, origin, root }) {
  rec.section('OFFLINE · 离线运行 / 无外网依赖');
  const { context, page, diag } = await newMobilePage(browser, MOBILE_VIEWPORTS[1], { origin, blockExternal: true });
  try {
    await page.goto(origin + '/', { waitUntil: 'domcontentloaded', timeout: 20000 });
    const ready = await waitForAppReady(page, 15000);
    await page.waitForTimeout(1200);
    rec.check(ready.ready, '断外网环境下应用可启动', `signal=${ready.signal}`);
    const extReq = diag.requests.filter((r) => isExternal(r.url, origin));
    rec.check(extReq.length === 0, '运行期零外网请求（图片/字体/脚本/音频/GLB）',
      extReq.map((r) => r.url).join('; ').slice(0, 600));
    rec.check(diag.consoleErrors.length === 0, '断外网环境无 console.error',
      diag.consoleErrors.slice(0, 5).join(' || ').slice(0, 600));
    rec.check(diag.pageErrors.length === 0, '断外网环境无 pageerror',
      diag.pageErrors.slice(0, 3).join(' || ').slice(0, 600));
  } catch (e) {
    rec.fail('offline 检查异常', String(e?.stack || e));
  } finally {
    await context.close();
  }

  // Static scan for obvious external URLs in package text files (excluding w3.org namespaces / source comments)
  try {
    const files = [];
    const walk = (d) => {
      for (const ent of fs.readdirSync(d, { withFileTypes: true })) {
        const p = path.join(d, ent.name);
        if (ent.isDirectory()) walk(p);
        else if (/\.(html|js|mjs|css|json)$/i.test(ent.name)) files.push(p);
      }
    };
    walk(root);
    const hits = [];
    const urlRe = /https?:\/\/[^\s"'`<>)\\]*/g;
    for (const f of files) {
      const text = fs.readFileSync(f, 'utf8');
      const matches = (text.match(urlRe) || []).filter((u) =>
        !/w3\.org|localhost|127\.0\.0\.1|example\.com|schema\.org|json-schema|github\.com|threejs\.org|mrdoob/i.test(u));
      if (matches.length) hits.push({ file: path.relative(root, f), urls: [...new Set(matches)].slice(0, 5) });
    }
    rec.check(hits.length === 0, '静态扫描：包内无外链 URL 引用', JSON.stringify(hits).slice(0, 800));
  } catch (e) {
    rec.warn('静态外链扫描未能完成', String(e?.message || e));
  }
}

export async function runModels({ browser, rec, origin, shotsDir }) {
  rec.section('MODELS · WebGL / GLB 模型加载（主界面 + N04 战斗实景）');
  const { context, page, diag } = await newMobilePage(browser, MOBILE_VIEWPORTS[1], { origin, blockExternal: true });
  try {
    await page.goto(origin + '/?reset=1', { waitUntil: 'domcontentloaded', timeout: 20000 });
    const ready = await waitForAppReady(page, 15000);
    await page.waitForTimeout(2200);
    rec.check(ready.ready, '模型检查页面就绪', `signal=${ready.signal}`);
    const layout = await checkLayout(page);
    rec.check(layout.webgl.available, '浏览器 WebGL 上下文可用（测试环境）', JSON.stringify(layout.webgl));
    rec.info('WebGL renderer', JSON.stringify(layout.webgl));

    const manifestResp = diag.responses.filter((r) => /model.*manifest\.json/i.test(r.url) || /models?\/manifest\.json/i.test(r.url));
    const manifest = manifestResp[0];
    rec.check(manifest && manifest.status === 200, 'models/manifest.json 加载 200', manifest ? `status=${manifest.status}` : '未请求 manifest.json');
    const glbStateHome = await page.evaluate(() => {
      const g = window.__gameTest?.app?.glb;
      return { ready: !!g?.ready, failed: !!g?.failed, models: g?.models?.length || 0, cached: Object.keys(g?.cache || {}).length };
    });
    rec.info('GLB 管理器（主界面）', JSON.stringify(glbStateHome));
    rec.check(glbStateHome.failed === false, 'GLB manifest 加载无失败标记');
    rec.check(glbStateHome.models >= 143, 'GLB manifest 条目数 ≥143', `models=${glbStateHome.models}`);

    // Enter N04 battle via test API and verify 3D canvas + runtime GLB loading.
    await page.evaluate(() => { window.__gameTest.startBattle(4, { seed: 424242, speed: 1 }); });
    await page.waitForTimeout(1200);
    const battleDom = await page.evaluate(() => {
      const c = document.querySelector('#gl-canvas');
      const fx = document.querySelector('#fx-canvas');
      const r = window.__gameTest.app.renderer;
      const stage = document.querySelector('#battle-stage')?.getBoundingClientRect();
      return {
        hasCanvas: !!c, gl: c ? { w: c.width, h: c.height, cssW: Math.round(c.getBoundingClientRect().width), cssH: Math.round(c.getBoundingClientRect().height) } : null,
        hasFx: !!fx,
        stage: stage ? { w: Math.round(stage.width), h: Math.round(stage.height) } : null,
        render: window.__gameTest.getRenderInfo(),
        battle: !!window.__gameTest.battle,
      };
    });
    rec.check(battleDom.hasCanvas && battleDom.gl && battleDom.gl.cssW > 100 && battleDom.gl.cssH > 100,
      'N04 战斗 3D canvas 创建且尺寸有效', JSON.stringify(battleDom.gl));
    rec.check(battleDom.gl && battleDom.gl.cssW <= MOBILE_VIEWPORTS[1].width + 1, '战斗 canvas 不超出视口宽',
      JSON.stringify(battleDom.gl));

    // Place a tower and start wave so tower/enemy GLB assets get requested.
    const placed = await page.evaluate(() => {
      const t = window.__gameTest;
      const e = t.app.engine;
      const slot = e.slots.find(s => s.type === 'T');
      const r = t.placeTower('kesig_archer', slot.x, slot.y, 1, null);
      t.setSpeed(3);
      t.startWave(false);
      return { r, slot };
    });
    await page.waitForTimeout(2600);
    const glbResp = diag.responses.filter((r) => /\.(glb|gltf)(\?|$)/i.test(r.url));
    const glbFail = glbResp.filter((r) => r.status >= 400 || r.status === 0);
    const glbByKind = {};
    for (const r of glbResp) {
      const f = r.url.split('/').pop().replace(/\?.*$/, '');
      const kind = r.url.includes('/towers/') ? 'towers' : r.url.includes('/enemies/') ? 'enemies' : r.url.includes('/heroes/') ? 'heroes' : r.url.includes('/bosses/') ? 'bosses' : 'other';
      glbByKind[kind] = (glbByKind[kind] || 0) + 1;
    }
    rec.info('GLB 请求统计（战斗内）', `glb=${glbResp.length} ok=${glbResp.filter((r) => r.status === 200).length} fail=${glbFail.length} kinds=${JSON.stringify(glbByKind)}`);
    if (glbResp.length) {
      rec.check(glbFail.length === 0, '战斗内 GLB 请求全部 200', JSON.stringify(glbFail).slice(0, 500));
      rec.check(glbResp.every((r) => /model\/gltf|application\/octet-stream/.test(r.contentType) || r.contentType === ''),
        'GLB content-type 合理', [...new Set(glbResp.map((r) => r.contentType))].join(','));
    } else {
      rec.warn('战斗内未观测到 GLB 请求', '可能仍在使用回退原画；需核对 GlbManager 接入');
    }
    const glbStateBattle = await page.evaluate(() => {
      const t = window.__gameTest;
      const g = t.app.glb;
      const r = t.app.renderer;
      return {
        ready: !!g?.ready, cached: Object.keys(g?.cache || {}).length, renderInfo: t.getRenderInfo(),
        towers: t.battle?.towers?.length || 0, enemies: t.battle?.enemies || 0,
        draws: r?.renderer?.info?.render?.calls ?? null, tris: r?.renderer?.info?.render?.triangles ?? null,
        towerViews: r?.towerViews?.size || 0,
      };
    });
    rec.info('战斗渲染统计', JSON.stringify(glbStateBattle));
    rec.check(glbStateBattle.towerViews >= 1, '建塔后 towerViews 已创建（3D 棋子渲染）', `towerViews=${glbStateBattle.towerViews}`);
    if (glbStateBattle.draws != null) {
      rec.check(glbStateBattle.draws <= 120, '战斗 draw call ≤120（移动端预算 60 目标，记录实测）', `draws=${glbStateBattle.draws} tris=${glbStateBattle.tris}`);
    }
    rec.check(placed.r && placed.r.uid, '测试 API placeTower 返回塔 uid', JSON.stringify(placed.r).slice(0, 200));

    const shot = await screenshot(page, shotsDir, 'models_battle_n04');
    const stat = fs.existsSync(shot) ? fs.statSync(shot).size : 0;
    rec.check(stat > 12000, '战斗画面渲染非空白（截图体积启发）', `截图仅 ${stat} 字节`, `截图 ${stat} 字节`);
    rec.check(diag.pageErrors.length === 0, '模型加载过程无 pageerror', diag.pageErrors.slice(0, 3).join(' || ').slice(0, 600));
    rec.check(diag.consoleErrors.length === 0, '模型加载过程无 console.error',
      diag.consoleErrors.slice(0, 5).join(' || ').slice(0, 600));
  } catch (e) {
    rec.fail('models 检查异常', String(e?.stack || e));
  } finally {
    await context.close();
  }
}

function dirStats(root) {
  let total = 0;
  const files = [];
  const walk = (d) => {
    for (const ent of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, ent.name);
      if (ent.isDirectory()) walk(p);
      else {
        const st = fs.statSync(p);
        total += st.size;
        files.push({ path: path.relative(root, p).replace(/\\/g, '/'), size: st.size });
      }
    }
  };
  walk(root);
  files.sort((a, b) => b.size - a.size);
  return { total, files };
}

export async function runPerf({ browser, rec, origin, root }) {
  rec.section('PERF · 包体预算 / 启动耗时 / FPS 采样');
  try {
    const st = dirStats(root);
    const totalMB = st.total / 1024 / 1024;
    const audioBytes = st.files.filter((f) => /\.(mp3|ogg|wav|m4a|aac)$/i.test(f.path)).reduce((s, f) => s + f.size, 0);
    const audioMB = audioBytes / 1024 / 1024;
    const glbBytes = st.files.filter((f) => /\.glb$/i.test(f.path)).reduce((s, f) => s + f.size, 0);
    rec.check(totalMB <= 30, '总包体 ≤30MB（docs/09 总量预算）', `实际 ${totalMB.toFixed(2)}MB`,
      `${totalMB.toFixed(2)}MB`);
    rec.check(audioMB <= 8, '音频 ≤8MB', `实际 ${audioMB.toFixed(2)}MB`, `${audioMB.toFixed(2)}MB`);
    rec.info('包体构成', `总文件=${st.files.length} GLB=${(glbBytes / 1024 / 1024).toFixed(2)}MB 音频=${audioMB.toFixed(2)}MB 最大文件=${st.files[0]?.path} ${(st.files[0]?.size / 1024).toFixed(1)}KB`);
    const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
    const refs = [...html.matchAll(/(?:src|href)="\.?\/?([^"]+)"/g)].map((m) => m[1])
      .filter((u) => !/^(https?:|data:|#)/.test(u));
    let firstBytes = Buffer.byteLength(html);
    for (const r of [...new Set(refs)]) {
      const p = path.join(root, r.replace(/^\//, ''));
      if (fs.existsSync(p) && fs.statSync(p).isFile()) firstBytes += fs.statSync(p).size;
    }
    const firstMB = firstBytes / 1024 / 1024;
    rec.check(firstMB <= 5, '首包（index.html + 直引资源）≤5MB', `实际 ${firstMB.toFixed(2)}MB`, `${firstMB.toFixed(2)}MB`);
  } catch (e) {
    rec.warn('包体静态统计失败', String(e?.message || e));
  }

  const { context, page, diag } = await newMobilePage(browser, MOBILE_VIEWPORTS[1], { origin, blockExternal: true });
  try {
    const navStart = Date.now();
    await page.goto(origin + '/', { waitUntil: 'domcontentloaded', timeout: 20000 });
    const ready = await waitForAppReady(page, 15000);
    const bootMs = Date.now() - navStart;
    rec.check(ready.ready, '性能采样页面就绪', `signal=${ready.signal}`);
    if (bootMs <= 3000) rec.pass('本地模拟启动到可交互 ≤3.0s', `${bootMs}ms`);
    else if (bootMs <= 5000) rec.warn('启动到可交互超过 3.0s', `${bootMs}ms（本地 headless 参考值，需真机复核）`);
    else rec.fail('启动到可交互超过 5s', `${bootMs}ms`);
    rec.info('导航性能', JSON.stringify(ready.perf));

    const fps = await page.evaluate(() => new Promise((resolve) => {
      let frames = 0;
      const start = performance.now();
      let last = start;
      const deltas = [];
      function tick(now) {
        frames++;
        deltas.push(now - last);
        last = now;
        if (now - start < 2000) requestAnimationFrame(tick);
        else {
          const elapsed = now - start;
          deltas.shift();
          deltas.sort((a, b) => a - b);
          resolve({
            fps: Math.round((frames / elapsed) * 1000 * 10) / 10,
            frames,
            p50: Math.round(deltas[Math.floor(deltas.length * 0.5)] * 10) / 10,
            p95: Math.round(deltas[Math.floor(deltas.length * 0.95)] * 10) / 10,
            max: Math.round(deltas[deltas.length - 1] * 10) / 10,
          });
        }
      }
      requestAnimationFrame(tick);
    }));
    rec.info('rAF 2s 采样（headless SwiftShader 参考，不等同真机）', JSON.stringify(fps));
    if (fps.fps >= 50) rec.pass('headless 菜单页 FPS ≥50（参考）', `${fps.fps} fps`);
    else rec.warn('headless 菜单页 FPS 偏低（参考）', `${fps.fps} fps (p95=${fps.p95}ms)`);
    rec.check(diag.consoleErrors.length === 0, '性能测试期间无 console.error', diag.consoleErrors.slice(0, 3).join(' || '));
  } catch (e) {
    rec.fail('perf 运行异常', String(e?.stack || e));
  } finally {
    await context.close();
  }
}
