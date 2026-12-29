import fs from 'node:fs';
import path from 'node:path';
import {
  MOBILE_VIEWPORTS,
  REPO_ROOT,
  newMobilePage,
  waitForAppReady,
  screenshot,
  checkLayout,
  tapText,
} from '../lib/harness.mjs';

/**
 * Functional E2E cases for 《长生天之弓：汗国纪元》 web build.
 * Uses real touch interactions for critical UI paths and window.__gameTest for deterministic setup/inspection.
 */
export const PLANNED_CASES = [
  'world_map_20_nodes', 'battle_enter_n04', 'build_tower', 'upgrade_lv1_6', 'branch_lv4',
  'sell_refund', 'move_tower', 'target_selector', 'hero_ult', 'start_wave_early', 'speed_pause',
  'env_sandstorm_beacon', 'boss_jalal_phases', 'settle_3_stars', 'all_20_nodes_waves',
  'save_resume', 'recruit_hero', 'offline_tribute', 'prestige_talent', 'endless_mode',
  'codex', 'settings_audio', 'display_names_runtime',
];

const I18N = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'data/i18n/display_names.zhCN.json'), 'utf8'));
const NODE_NAMES = I18N.entities.nodes; // node_01..node_20
const MAP_NAMES = I18N.entities.maps;

const RISK_PATTERN = /屠城|灭族|斩首|焚城|焚毁|掠夺|洗劫|附庸|臣服|岁贡|神风|元寇|倭寇|kamikaze|十字军|圣战|哈里发|圣殿骑士|异教徒|圣光|阿拔斯|马穆鲁克|巴格达|撒马尔罕|成吉思汗|扎兰丁|拜巴尔斯|速不台|旭烈兀|忽必烈|花剌子模|铁木真|八世巴|八思巴|波斯|萨满|钦察|卍/gi;
const RAW_ID_PATTERN = /\b(?:node_\d{2}|map_[a-z_]+|boss_[a-z_]+|hero_[a-z_]+|enemy_[a-z_]+|kesig_[a-z_]+|trebuchet_[a-z_]+|ordu_[a-z_]+|chagatai_[a-z_]+|ilkhan_[a-z_]+|goldenhorde_[a-z_]+|gh_[a-z_]+|beacon_tower|rum_vassal_camp)\b/g;

function pWait(ms) { return new Promise((r) => setTimeout(r, ms)); }

async function api(page, fn, ...args) {
  return page.evaluate(([f, a]) => {
    const t = window.__gameTest;
    if (!t || typeof t[f] !== 'function') throw new Error('test api missing: ' + f);
    return t[f](...a);
  }, [fn, args]);
}
async function battle(page) {
  return page.evaluate(() => window.__gameTest.battle);
}
async function appInfo(page) {
  return page.evaluate(() => {
    const a = window.__gameTest.app;
    return {
      screen: a.screen, modal: a.modal ? a.modal.type : null, buildMode: a.buildMode,
      moveMode: a.moveMode, selectedTowerUid: a.selectedTowerUid, heroSelect: a.heroSelect,
    };
  });
}
async function saveObj(page) {
  return page.evaluate(() => JSON.parse(localStorage.getItem('cm_empire_save_v1') || 'null'));
}
async function freshPage(page, origin) {
  await page.goto(origin + '/?reset=1', { waitUntil: 'domcontentloaded', timeout: 20000 });
  await page.waitForTimeout(500);
}
async function gotoRoot(page, origin) {
  await page.goto(origin + '/', { waitUntil: 'domcontentloaded', timeout: 20000 });
  await page.waitForTimeout(500);
}
async function closeModal(page) {
  await page.evaluate(() => { const el = document.querySelector('#modal-root .modal-close'); if (el) el.click(); });
  await page.waitForTimeout(220);
}
async function modalText(page) {
  return (await page.locator('#modal-root').innerText().catch(() => '')).replace(/\n+/g, ' | ');
}
async function screenIsolation(page) {
  return page.evaluate(() => {
    const screens = [...document.querySelectorAll('.screen')];
    const visibleInactive = screens.filter((el) => !el.classList.contains('active') && getComputedStyle(el).display !== 'none')
      .map((el) => ({ id: el.id, display: getComputedStyle(el).display, rect: (() => { const r = el.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; })() }));
    return { ok: visibleInactive.length === 0, visibleInactive };
  });
}
async function slotPoint(page, x, y) {
  return page.evaluate(([x, y]) => {
    const r = window.__gameTest.app.renderer;
    const fx = document.querySelector('#fx-canvas');
    if (!r || !fx) return null;
    const rect = fx.getBoundingClientRect();
    const p = r.project(x + 0.5, 0.02, y + 0.5);
    return { x: rect.left + (p.x * rect.width) / r.W, y: rect.top + (p.y * rect.height) / r.H };
  }, [x, y]);
}
async function tapSlot(page, x, y) {
  const p = await slotPoint(page, x, y);
  if (!p) throw new Error(`slot (${x},${y}) 不在屏幕内`);
  await page.touchscreen.tap(p.x, p.y);
  await page.waitForTimeout(380);
}
function checkDiag(rec, label, diag, origin) {
  const badRes = [...new Set(diag.responses.filter((r) => r.url.startsWith(origin) && r.status >= 400).map((r) => `${r.status} ${r.url}`))];
  const failReq = diag.requestFailures.filter((f) => f.url.startsWith(origin) && !/ERR_ABORTED/i.test(f.failure || ''));
  rec.check(diag.pageErrors.length === 0, `${label} 无未捕获 pageerror`, diag.pageErrors.slice(0, 3).join(' || ').slice(0, 700));
  rec.check(diag.consoleErrors.length === 0, `${label} 无 console.error`, [...new Set(diag.consoleErrors)].slice(0, 5).join(' || ').slice(0, 800));
  rec.check(badRes.length === 0, `${label} 无同源 4xx/5xx 资源`, badRes.slice(0, 8).join('; '));
  rec.check(failReq.length === 0, `${label} 无同源请求失败`, JSON.stringify(failReq.slice(0, 3)).slice(0, 500));
  const ext = [...new Set(diag.requests.filter((r) => /^https?:\/\//i.test(r.url) && !r.url.startsWith(origin)).map((r) => r.url))];
  rec.check(ext.length === 0, `${label} 无外网请求`, ext.slice(0, 5).join('; '));
}

export async function runFunctional({ browser, rec, origin, shotsDir }) {
  const vp = MOBILE_VIEWPORTS[1];
  const riskHits = new Map();
  const rawIdHits = new Map();
  const addRisk = (label, text) => {
    for (const m of text.matchAll(RISK_PATTERN)) if (!riskHits.has(m[0])) riskHits.set(m[0], label);
    for (const m of text.matchAll(RAW_ID_PATTERN)) if (!rawIdHits.has(m[0])) rawIdHits.set(m[0], label);
  };
  const bodyText = async (page) => page.evaluate(() => document.body.innerText || '');

  // =========================================================================
  rec.section('F1 · 主界面 / 世界地图 / 20 节点演义化显示名');
  {
    const { context, page, diag } = await newMobilePage(browser, vp, { origin, blockExternal: true });
    try {
      await freshPage(page, origin);
      const homeText = await bodyText(page);
      addRisk('home', homeText);
      rec.check(homeText.includes(NODE_NAMES.node_01), '主界面 CTA 显示演义化节点名（node_01）',
        `未找到「${NODE_NAMES.node_01}」; sample=${homeText.replace(/\n/g, ' | ').slice(0, 200)}`);
      rec.check(!/node_\d{2}|map_[a-z_]+/.test(homeText), '主界面无内部 key 泄漏', `text=${homeText.replace(/\n/g, ' | ').slice(0, 300)}`);

      await page.locator('[data-action="nav-map"]').tap();
      await page.waitForTimeout(550);
      const mapInfo = await page.evaluate(() => ({
        active: document.querySelector('.screen.active')?.id,
        nodes: [...document.querySelectorAll('.map-node')].map((el) => ({
          id: Number(el.dataset.node), name: el.querySelector('.mn-name')?.textContent?.trim(),
          stars: el.querySelector('.mn-stars')?.textContent?.trim(),
        })),
        acts: [...document.querySelectorAll('.act-label')].map((el) => el.textContent.trim()),
        detail: document.querySelector('#node-detail')?.innerText || '',
        scrollW: document.documentElement.scrollWidth, vw: window.innerWidth,
      }));
      rec.check(mapInfo.active === 'screen-map', '点击「继续征程」进入世界地图', `active=${mapInfo.active}`);
      rec.check(mapInfo.nodes.length === 20, '世界地图展示全部 20 节点', `实际 ${mapInfo.nodes.length}`);
      const wrongNames = mapInfo.nodes.filter((n) => n.name !== NODE_NAMES[`node_${String(n.id).padStart(2, '0')}`]);
      rec.check(wrongNames.length === 0, '20 节点显示名与 i18n 权威映射完全一致',
        `不一致: ${JSON.stringify(wrongNames.slice(0, 8))}`);
      rec.check(mapInfo.nodes[0]?.stars === '可挑战' && mapInfo.nodes.slice(1).every((n) => n.stars === '未解锁'),
        '初始解锁链：N1 可挑战 / N2–N20 未解锁', `N1=${mapInfo.nodes[0]?.stars} N2=${mapInfo.nodes[1]?.stars}`);
      rec.check(mapInfo.acts.length === 5, '5 个章节标签（序幕/黄金谷/千塔之城/冰河原野/未竟之业）', JSON.stringify(mapInfo.acts));
      rec.check(mapInfo.detail.includes(NODE_NAMES.node_01) && mapInfo.detail.includes('10 波') &&
        mapInfo.detail.includes(MAP_NAMES.map_steppe) && mapInfo.detail.includes('初始局内金币 +30'),
        'N1 节点详情：演义名/地图名/波数/版图 Buff', mapInfo.detail.replace(/\n/g, ' | ').slice(0, 300));
      rec.check(mapInfo.scrollW <= mapInfo.vw + 1, '地图屏无横向滚动', `scrollW=${mapInfo.scrollW} vw=${mapInfo.vw}`);
      await screenshot(page, shotsDir, 'functional_map_n01');

      // N4 locked detail + i18n boss/map/env
      await page.locator('.map-node[data-node="4"]').tap();
      await page.waitForTimeout(400);
      const d4 = await page.locator('#node-detail').innerText();
      rec.check(d4.includes(NODE_NAMES.node_04) && d4.includes(MAP_NAMES.map_central_asia) &&
        d4.includes('12 波') && d4.includes('银沙狼主·扎兰') && d4.includes('沙暴'),
        'N4 详情：黄金谷·撒兰 / 黄金谷沙海 / 12 波 / 银沙狼主·扎兰 / 沙暴',
        d4.replace(/\n/g, ' | ').slice(0, 360));
      const enterBtn = page.locator('#node-detail [data-action="enter-battle"]');
      rec.check(await enterBtn.evaluate((el) => el.classList.contains('disabled') || el.disabled),
        'N4 初始未解锁，进入战斗按钮禁用', await enterBtn.evaluate((el) => el.outerHTML).catch(() => 'n/a'));
      await screenshot(page, shotsDir, 'functional_map_n04');
      const mText = await bodyText(page);
      addRisk('map', mText);
      rec.check(!/node_\d{2}|map_[a-z_]+|boss_[a-z_]+|env\./.test(mText.replace(/N\d+/g, '')),
        '地图屏无内部 key 泄漏', (mText.match(/node_\d{2}|map_[a-z_]+|boss_[a-z_]+/g) || []).slice(0, 6).join(', '));
      checkDiag(rec, 'F1 地图流程', diag, origin);
    } catch (e) {
      rec.fail('F1 世界地图用例异常', String(e?.stack || e));
    } finally {
      await context.close();
    }
  }

  // =========================================================================
  rec.section('F2 · N04 战斗：触控建塔 / 升级 / Lv4 转职 / 洗点 / 出售 / 槽位规则');
  {
    const { context, page, diag } = await newMobilePage(browser, vp, { origin, blockExternal: true });
    try {
      await freshPage(page, origin);
      await api(page, 'startBattle', 4, { seed: 4242 });
      await page.waitForTimeout(900);
      let st = await battle(page);
      rec.check(st.phase === 'prep' && st.wave === 0 && st.totalWaves === 12 && st.tentHp === 20 &&
        st.gold === 500 && st.commandCap === 8 && st.env === 'sandstorm' && st.speed === 2,
        'N04 初始状态：备战/12 波/20 血/500 金/军令 8/沙暴/默认 2×',
        JSON.stringify({ phase: st.phase, wave: st.wave, total: st.totalWaves, hp: st.tentHp, gold: st.gold, cap: st.commandCap, env: st.env, speed: st.speed }));
      const dom = await page.evaluate(() => {
        const c = document.querySelector('#gl-canvas');
        const fx = document.querySelector('#fx-canvas');
        const r = c?.getBoundingClientRect();
        return { c: !!c, fx: !!fx, w: c?.width || 0, h: c?.height || 0, cssW: Math.round(r?.width || 0), cssH: Math.round(r?.height || 0),
          hud: document.querySelector('.b-top')?.innerText.replace(/\n+/g, ' | ') };
      });
      rec.check(dom.c && dom.fx && dom.cssW > 100 && dom.cssH > 100, '战斗 3D 画布与特效画布存在且尺寸有效', JSON.stringify(dom));
      rec.check(dom.hud?.includes('20') && dom.hud?.includes('500') && dom.hud?.includes('2×'), 'HUD 展示生命/金币/倍速', dom.hud);
      await screenshot(page, shotsDir, 'functional_battle_n04_initial');
      // Freeze prep countdown during the long UI sequence so no stray enemy/gold income interferes with cost assertions.
      await api(page, 'setPaused', true);
      const iso2 = await screenIsolation(page);
      if (!iso2.ok) {
        rec.fail('P0 屏幕隔离：进入战斗后非活动 .screen 仍显示并拦截触控', JSON.stringify(iso2.visibleInactive));
        throw new Error('__SKIP_P0__');
      }

      // Real touch: select build card -> tap slot (2,1) build kesig_archer
      await page.locator('.build-card[data-def="kesig_archer"]').tap();
      await page.waitForTimeout(350);
      let ai = await appInfo(page);
      rec.check(ai.buildMode === 'kesig_archer', '选择兵种卡片进入建塔模式', `buildMode=${ai.buildMode}`);
      await tapSlot(page, 2, 1);
      st = await battle(page);
      const archer = st.towers.find((t) => t.x === 2 && t.y === 1);
      rec.check(!!archer && archer.baseId === 'kesig_archer' && archer.level === 1 && st.gold === 400 && st.commandUsed === 1,
        '触摸点选基座建造怯薛弓营（-100 金/军令 1/自动驻守者勒）',
        JSON.stringify({ tower: archer, gold: st.gold, cmd: st.commandUsed }));
      rec.check(archer?.heroId === 'hero_jelme', '建塔自动驻守初始名将者勒（hero_jelme）', `heroId=${archer?.heroId}`);

      // Slot type restriction via engine rule check (B slot only beacon; occupied slot rejects)
      const slotRule = await page.evaluate(() => {
        const e = window.__gameTest.app.engine;
        const badA = e.buildTower('kesig_archer', 5, 1);
        const badB = e.buildTower('beacon_tower', 2, 1);
        return { slotB: e.slotMap['5,1']?.type, badA, badB };
      });
      rec.check(slotRule.slotB === 'B' && slotRule.badA?.error === 'slot', 'B 基座禁止建造普通塔', JSON.stringify(slotRule));
      rec.check(slotRule.badB?.error != null, '已占用/错误基座拒绝重复建造', JSON.stringify(slotRule.badB));

      // Build beacon via touch on B slot (5,1); does not occupy command cap
      await page.locator('.build-card.beacon').tap();
      await page.waitForTimeout(300);
      await tapSlot(page, 5, 1);
      st = await battle(page);
      const beacon = st.towers.find((t) => t.baseId === 'beacon_tower');
      rec.check(!!beacon && beacon.x === 5 && beacon.y === 1 && st.commandUsed === 1 && st.gold === 310,
        '触摸建造烽火台（B 基座，-90 金，不占军令/军令仍 1）',
        JSON.stringify({ beacon, gold: st.gold, cmd: st.commandUsed }));
      await screenshot(page, shotsDir, 'functional_battle_n04_built');

      // Select tower via touch -> upgrade Lv2/Lv3 -> branch A -> Lv5/Lv6
      await tapSlot(page, 2, 1);
      const panel0 = await page.locator('#bottom-panel').innerText();
      rec.check(panel0.includes('怯羽弓营') && panel0.includes('升级 Lv2 · 85 金'), '点击塔显示详情面板（显示名/升级费用 85 金）',
        panel0.replace(/\n+/g, ' | ').slice(0, 260));
      await api(page, 'addGold', 1000);
      await page.locator('#tp-upgrade').tap();
      await page.waitForTimeout(300);
      st = await battle(page);
      rec.check(st.towers.find((t) => t.baseId === 'kesig_archer')?.level === 2 && st.gold === 1225,
        '触控升级 Lv1→Lv2（-85 金）', JSON.stringify({ lvl: st.towers, gold: st.gold }));
      await page.locator('#tp-upgrade').tap();
      await page.waitForTimeout(350);
      st = await battle(page);
      const lv3 = st.towers.find((t) => t.baseId === 'kesig_archer');
      rec.check(lv3?.level === 3 && st.gold === 1100, '触控升级 Lv2→Lv3（-125 金）', JSON.stringify({ tower: lv3, gold: st.gold }));
      const branchCards = page.locator('.branch-card');
      rec.check(await branchCards.count() === 2, 'Lv3 显示 A/B 双转职分支卡片', `count=${await branchCards.count()}`);
      const branchText = await page.locator('.branch-choice').innerText().catch(() => '');
      rec.check(branchText.includes('神射手·重弓') && branchText.includes('曼古歹·游骑') && branchText.includes('220 金'),
        '转职分支显示演义化名称与 220 金费用', branchText.replace(/\n+/g, ' | ').slice(0, 240));
      await page.locator('.branch-card[data-branch="A"]').tap();
      await page.waitForTimeout(400);
      st = await battle(page);
      const lv4 = st.towers.find((t) => t.baseId === 'kesig_archer');
      rec.check(lv4?.level === 4 && lv4.branch === 'A' && lv4.defId === 'kesig_sharpshooter' && st.gold === 880,
        '触控选择分支 A 转职为神射手·重弓（-220 金）', JSON.stringify({ tower: lv4, gold: st.gold }));
      await page.locator('#tp-upgrade').tap(); await page.waitForTimeout(320);
      st = await battle(page);
      rec.check(st.towers.find((t) => t.baseId === 'kesig_archer')?.level === 5 && st.gold === 570,
        '触控升级 Lv4→Lv5（-310 金）', JSON.stringify({ lvl: st.towers.find((t) => t.baseId === 'kesig_archer')?.level, gold: st.gold }));
      await page.locator('#tp-upgrade').tap(); await page.waitForTimeout(320);
      st = await battle(page);
      const lv6 = st.towers.find((t) => t.baseId === 'kesig_archer');
      rec.check(lv6?.level === 6 && st.gold === 130, '触控升级 Lv5→Lv6（-440 金）', JSON.stringify({ tower: lv6, gold: st.gold }));

      // Respec refund 80% of branch+higher upgrades = floor(970*0.8)=776; tower back Lv3 invested 310
      await page.locator('[data-action="b-respec"]').tap();
      await page.waitForTimeout(350);
      st = await battle(page);
      const rs = st.towers.find((t) => t.baseId === 'kesig_archer');
      rec.check(rs?.level === 3 && rs.branch === null && st.gold === 906,
        '触控重修：回到 Lv3 并返还 80%（+776 金）', JSON.stringify({ tower: rs, gold: st.gold }));
      rec.check(rs?.invested === 310, '重修后已投入成本回到 Lv3 的 310 金', `invested=${rs?.invested}`);
      const lv3PanelText = await page.locator('#bottom-panel').innerText();
      rec.check(await page.locator('#tp-sell').count() === 1,
        'Lv3 塔面板仍提供撤除/目标选择入口（无需先被迫转职）',
        `面板仅有: ${lv3PanelText.replace(/\n+/g, ' | ').slice(0, 220)}`);
      await page.locator('[data-action="b-close-panel"]').tap();
      await page.waitForTimeout(300);

      // Sell Lv1 tower at slot (9,1): refund 75
      await page.locator('.build-card[data-def="kesig_archer"]').tap();
      await page.waitForTimeout(280);
      await tapSlot(page, 9, 1);
      st = await battle(page);
      rec.check(st.gold === 806 && st.commandUsed === 2, '建造第二座弓营（-100 金/军令 2）', JSON.stringify({ gold: st.gold, cmd: st.commandUsed }));
      await tapSlot(page, 9, 1);
      await page.locator('#tp-sell').tap();
      await page.waitForTimeout(350);
      st = await battle(page);
      rec.check(st.gold === 881 && st.commandUsed === 1, '触控撤除 Lv1 塔返还 75%（+75 金）并释放军令',
        JSON.stringify({ gold: st.gold, cmd: st.commandUsed }));

      // Lv4 sell 70%: build third archer, upgrade to Lv3, branch A, sell (refund floor(530*0.7)=371)
      await page.locator('.build-card[data-def="kesig_archer"]').tap();
      await page.waitForTimeout(280);
      await tapSlot(page, 9, 1);
      await tapSlot(page, 9, 1);
      await page.locator('#tp-upgrade').tap(); await page.waitForTimeout(280);
      await page.locator('#tp-upgrade').tap(); await page.waitForTimeout(280);
      await page.locator('.branch-card[data-branch="A"]').tap(); await page.waitForTimeout(350);
      st = await battle(page);
      const lv4b = st.towers.find((t) => t.x === 9 && t.y === 1);
      rec.check(lv4b?.level === 4 && st.gold === 351, '第二座塔升级至 Lv4（累计投入 530 金，余额 351）',
        JSON.stringify({ tower: lv4b, gold: st.gold }));
      await page.locator('#tp-sell').tap();
      await page.waitForTimeout(350);
      st = await battle(page);
      rec.check(!st.towers.some((t) => t.x === 9 && t.y === 1) && st.gold === 722,
        '触控撤除 Lv4 塔返还 70%（+371 金）', JSON.stringify({ gold: st.gold, cmd: st.commandUsed }));
      checkDiag(rec, 'F2 战斗塔操作', diag, origin);
    } catch (e) {
      if (!String(e?.message || e).includes('__SKIP_P0__')) rec.fail('F2 建塔升级流转用例异常', String(e?.stack || e));
      checkDiag(rec, 'F2 战斗塔操作(异常后)', diag, origin);
    } finally {
      await context.close();
    }
  }

  // =========================================================================
  rec.section('F3 · 迁徙 / 目标选择器 / 开波提前奖励 / 倍速 / 暂停 / 英雄大招');
  {
    const { context, page, diag } = await newMobilePage(browser, vp, { origin, blockExternal: true });
    try {
      await freshPage(page, origin);
      await api(page, 'startBattle', 4, { seed: 777, speed: 1 });
      await page.waitForTimeout(800);
      const iso3 = await screenIsolation(page);
      if (!iso3.ok) {
        rec.fail('P0 屏幕隔离：进入战斗后非活动 .screen 仍显示并拦截触控', JSON.stringify(iso3.visibleInactive));
        throw new Error('__SKIP_P0__');
      }
      await api(page, 'addGold', 400);
      await api(page, 'placeTower', 'chagatai_rider', 2, 1, 1, null);
      await page.waitForTimeout(400);
      let st = await battle(page);
      let rider = st.towers.find((t) => t.baseId === 'chagatai_rider');
      rec.check(!!rider, '草原轻骑（可移动基础塔）建塔成功', JSON.stringify(st.towers));
      // select & target selector
      await tapSlot(page, 2, 1);
      const selBefore = rider?.targetSelector;
      await page.locator('[data-action="b-target"]').tap();
      await page.waitForTimeout(260);
      st = await battle(page);
      rider = st.towers.find((t) => t.uid === rider.uid);
      rec.check(rider?.targetSelector !== selBefore, '触控切换目标选择器生效',
        `before=${selBefore} after=${rider?.targetSelector}`);
      // Move via button + tap new slot (3,4)
      const moveBtn = page.locator('#tp-move');
      rec.check(await moveBtn.count() === 1 && !(await moveBtn.evaluate((el) => el.classList.contains('disabled'))),
        '可移动塔详情显示「迁徙」按钮且可用');
      await moveBtn.tap();
      await page.waitForTimeout(300);
      let ai = await appInfo(page);
      rec.check(ai.moveMode === true, '点击迁徙进入选基座模式', `moveMode=${ai.moveMode}`);
      await tapSlot(page, 3, 4);
      st = await battle(page);
      rider = st.towers.find((t) => t.baseId === 'chagatai_rider');
      const moveState = await page.evaluate((uid) => {
        const e = window.__gameTest.app.engine; const t = e.towerMap[uid];
        return { x: t?.x, y: t?.y, cd: t?.relocateCd, stun: t?.relocateStun };
      }, rider?.uid || 'x');
      rec.check(rider?.x === 3 && rider?.y === 4 && moveState.cd > 10.5 && moveState.cd <= 12.05 && moveState.stun > 0.9 && moveState.stun <= 1.55,
        '触控迁徙：塔移至 (3,4)，迁徙冷却 ≈12s / 停射 ≈1.5s', JSON.stringify(moveState));

      // Start wave via touch; early-wave bonus floor(prepRemain*2.5)
      // Reset speed to 1 to keep prep countdown predictable, then read state just before tap.
      await api(page, 'setSpeed', 1);
      await api(page, 'setPaused', true); // freeze while reading prep state
      const beforeTap = await battle(page);
      await api(page, 'setPaused', false);
      await page.locator('#btn-start-wave').tap();
      await page.waitForTimeout(300);
      st = await battle(page);
      const earlyBonus = Math.floor(beforeTap.prepRemain * 2.5);
      rec.check(st.phase === 'combat' && st.wave === 1, '触控「开战」进入 W1 战斗', JSON.stringify({ phase: st.phase, wave: st.wave }));
      rec.check(st.gold >= beforeTap.gold + Math.max(0, earlyBonus - 3) && earlyBonus > 0,
        '提前开波奖励入账（2.5G/s，允许 3 金时序误差）',
        `prep=${beforeTap.prepRemain.toFixed(2)} expectBonus≈${earlyBonus} gold ${beforeTap.gold}→${st.gold}`);

      // Speed toggle via HUD
      const sp0 = st.speed;
      await page.locator('#hud-speed').tap();
      await page.waitForTimeout(180);
      const st1 = await battle(page);
      rec.check(st1.speed !== sp0 && [1, 2, 3].includes(st1.speed), 'HUD 倍速按钮循环切换', `${sp0}→${st1.speed}`);
      // Pause via HUD button -> modal -> resume
      await page.locator('[data-action="battle-pause"]').tap();
      await page.waitForTimeout(300);
      ai = await appInfo(page);
      const pauseText = await modalText(page);
      const pausedState = await battle(page);
      const tPause0 = pausedState.time;
      await page.waitForTimeout(500);
      const tPause1 = (await battle(page)).time;
      rec.check(ai.modal === 'pause' && pausedState.paused === true && pauseText.includes('战斗暂停'),
        '触控暂停打开暂停面板并冻结逻辑', `modal=${ai.modal} paused=${pausedState.paused}`);
      rec.check(Math.abs(tPause1 - tPause0) < 0.05, '暂停期间战斗时间冻结', `Δtime=${(tPause1 - tPause0).toFixed(3)}`);
      await page.locator('[data-action="pause-resume"]').last().tap();
      await page.waitForTimeout(420);
      const resumed = await battle(page);
      rec.check(resumed.paused === false && resumed.time > tPause1, '触控继续战斗恢复推进', `paused=${resumed.paused} time ${tPause1.toFixed(2)}→${resumed.time.toFixed(2)}`);

      // Manual hero ult via touch: disable auto, zero cooldown, ensure enemies present
      await page.evaluate(() => {
        const e = window.__gameTest.app.engine;
        e.paused = false;
        e.autoUlt = false; e.heroes.forEach((h) => { h.auto = false; h.cd = 0; });
        e.speed = 1;
      });
      await api(page, 'advance', 3.5);
      await page.waitForTimeout(200);
      st = await battle(page);
      const enemiesAlive = st.enemies;
      const hero0 = st.heroes.find((h) => h.heroId === 'hero_jelme');
      rec.check(!!hero0?.towerUid, '初始名将者勒已驻守塔位', JSON.stringify(st.heroes));
      if (enemiesAlive > 0) {
        const ultsBefore = st.stats.ults;
        await page.locator('.hero-slot[data-hero="hero_jelme"]').tap();
        await page.waitForTimeout(400);
        const after = await battle(page);
        const hAfter = after.heroes.find((h) => h.heroId === 'hero_jelme');
        rec.check(after.stats.ults === ultsBefore + 1 && hAfter?.cd > 0,
          '触控释放名将大招（者勒·狼矢齐发）：ults+1 且进入冷却',
          JSON.stringify({ before: ultsBefore, after: after.stats.ults, cd: hAfter?.cd, enemies: enemiesAlive }));
      } else {
        rec.warn('英雄大招用例未取到存活敌人', 'advance 3.5s 后无敌人存活，跳过手动大招判定');
      }
      await screenshot(page, shotsDir, 'functional_battle_combat');
      checkDiag(rec, 'F3 战斗机制', diag, origin);
    } catch (e) {
      if (!String(e?.message || e).includes('__SKIP_P0__')) rec.fail('F3 迁徙/倍速/暂停/大招用例异常', String(e?.stack || e));
      checkDiag(rec, 'F3 战斗机制(异常后)', diag, origin);
    } finally {
      await context.close();
    }
  }

  // =========================================================================
  rec.section('F4 · 沙暴环境 / 烽火台庇护 / 三星结算');
  {
    const { context, page, diag } = await newMobilePage(browser, vp, { origin, blockExternal: true });
    try {
      await freshPage(page, origin);
      await api(page, 'startBattle', 4, { seed: 999, speed: 1 });
      await page.waitForTimeout(700);
      const envCheck = await page.evaluate(() => {
        const t = window.__gameTest; const e = t.app.engine;
        t.addGold(1000);
        t.placeTower('kesig_archer', 2, 1, 1, null);
        const tw = e.towers.find((x) => x.baseId === 'kesig_archer');
        const baseRange = e.getTowerStats(tw, true).range;
        e.sandActiveUntil = e.time + 8; // force sandstorm active to test stat effect deterministically
        const sandRangeNoBeacon = e.getTowerStats(tw, true).range;
        t.placeTower('beacon_tower', 5, 1, 1, null);
        const sandRangeBeacon = e.getTowerStats(tw, true).range;
        t.placeTower('kesig_archer', 9, 1, 1, null);
        const farTower = e.towers.find((x) => x.baseId === 'kesig_archer' && x.x === 9);
        const farRange = e.getTowerStats(farTower, true).range;
        return { baseRange, sandRangeNoBeacon, sandRangeBeacon, farRange, sandActive: e.getState().sandActive,
          beaconCmdFree: e.towers.find((x) => x.baseId === 'beacon_tower') != null };
      });
      rec.check(envCheck.sandActive === true, '沙暴状态可触发并反映到战斗状态', JSON.stringify(envCheck));
      rec.check(envCheck.sandRangeNoBeacon < envCheck.baseRange, '沙暴中无烽火台庇护的塔射程受 -30% 惩罚',
        `base=${envCheck.baseRange.toFixed(2)} sand=${envCheck.sandRangeNoBeacon.toFixed(2)}`);
      rec.check(envCheck.sandRangeBeacon > envCheck.sandRangeNoBeacon, '烽火台视野内塔免疫沙暴射程惩罚',
        `noBeacon=${envCheck.sandRangeNoBeacon.toFixed(2)} beacon=${envCheck.sandRangeBeacon.toFixed(2)}`);
      rec.check(envCheck.farRange < envCheck.baseRange, '沙暴中烽火台范围外的塔仍受惩罚（覆盖判定）',
        `base=${envCheck.baseRange.toFixed(2)} far=${envCheck.farRange.toFixed(2)}`);

      // 3-star settlement via API finishBattle; check modal content & rewards persisted
      await api(page, 'finishBattle', true, 3);
      await page.waitForTimeout(650);
      const resultText = await modalText(page);
      const res = await page.evaluate(() => ({
        result: window.__gameTest.app.result?.result,
        modal: window.__gameTest.app.modal?.type,
        save: JSON.parse(localStorage.getItem('cm_empire_save_v1') || '{}'),
      }));
      rec.check(res.modal === 'result' && res.result?.stars === 3 && resultText.includes('三星大捷') &&
        resultText.includes('第 4 关 · 黄金谷·撒兰') && resultText.includes('大帐生命') && resultText.includes('20/20'),
        '三星结算界面：三星大捷 / N04 演义名 / 大帐 20/20',
        `${res.modal} | ${resultText.slice(0, 420)}`);
      rec.check(res.result?.stars === 3 && res.save.territory?.N4?.stars === 3,
        '三星写入存档 territory.N4.stars=3', JSON.stringify(res.save.territory));
      rec.check(resultText.includes('永久版图加成') && resultText.includes('暴击率 +4%'), '结算展示永久版图加成', resultText.slice(0, 400));
      const afterWinMaxWave = res.save.prestige?.maxWaveRecord;
      rec.check(afterWinMaxWave === 0, '主线通关不会污染「无尽最高波次」prestige.maxWaveRecord',
        `通关 N4 后 maxWaveRecord=${afterWinMaxWave}（home 会显示「无尽最高 ${afterWinMaxWave} 波」并影响分封印记公式）`);
      await screenshot(page, shotsDir, 'functional_result_n04_3star');
      addRisk('result', resultText);
      checkDiag(rec, 'F4 环境/结算', diag, origin);
    } catch (e) {
      rec.fail('F4 沙暴/结算用例异常', String(e?.stack || e));
      checkDiag(rec, 'F4 环境/结算(异常后)', diag, origin);
    } finally {
      await context.close();
    }
  }

  // =========================================================================
  rec.section('F5 · 全 20 节点战斗加载（7 张地图/262 波/Boss 节点）');
  {
    const cap = 120000; // marker timeout not used
    const { context, page, diag } = await newMobilePage(browser, vp, { origin, blockExternal: true });
    try {
      const cfg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'data/game_balance_config.json'), 'utf8'));
      const waves = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'data/waves_20_nodes.json'), 'utf8'));
      const slotSums = Object.fromEntries(cfg.maps.map((m) => [m.id, Object.values(m.slots).reduce((a, b) => a + b, 0)]));
      await freshPage(page, origin);
      let bad = [];
      for (let n = 1; n <= 20; n++) {
        const cfgNode = cfg.nodes[n - 1]; const waveNode = waves.nodes[n - 1];
        const r = await page.evaluate((n) => {
          try {
            const t = window.__gameTest; t.startBattle(n, { seed: 10000 + n, speed: 1 });
            const e = t.app.engine;
            return { nodeId: e.nodeId, mapId: e.mapId, totalWaves: e.waveNode.totalWaves, slots: e.slots.length,
              gold: Math.floor(e.gold), env: e.map.env, boss: e.waveNode.waves[e.waveNode.waves.length - 1].bossId,
              gridRows: e.map.ascii.length, gridCols: e.map.ascii[0].length };
          } catch (err) { return { error: String(err?.stack || err) }; }
        }, n);
        await page.waitForTimeout(70);
        const expEnv = cfg.maps.find((m) => m.id === cfgNode.map).env;
        const ok = !r.error && r.nodeId === n && r.totalWaves === waveNode.totalWaves &&
          r.gold === waveNode.startGold && r.env === expEnv &&
          r.slots === slotSums[cfgNode.map] && r.gridRows === 9 && r.gridCols === 16 && r.boss === cfgNode.boss;
        if (!ok) bad.push({ n, r, expect: { waves: waveNode.totalWaves, gold: waveNode.startGold, slots: slotSums[cfgNode.map], env: expEnv, boss: cfgNode.boss } });
      }
      rec.check(bad.length === 0, '20 节点均可加载：波数/开局金/地图塔位数/环境/尾波 Boss 与数据一致',
        `异常 ${bad.length} 项: ${JSON.stringify(bad.slice(0, 3)).slice(0, 700)}`);
      const mapsSeen = await page.evaluate(() => { const s = new Set(); for (let n=1;n<=20;n++){ try{const t=window.__gameTest; t.startBattle(n,{speed:1}); s.add(t.app.engine.mapId);}catch(e){} } return [...s]; });
      rec.check(mapsSeen.length === 7, '20 节点覆盖全部 7 张 16×9 地图', JSON.stringify(mapsSeen));
      await screenshot(page, shotsDir, 'functional_node_n20');
      checkDiag(rec, 'F5 全 20 节点', diag, origin);
    } catch (e) {
      rec.fail('F5 全 20 节点用例异常', String(e?.stack || e));
      checkDiag(rec, 'F5 全 20 节点(异常后)', diag, origin);
    } finally {
      await context.close();
    }
  }

  // =========================================================================
  rec.section('F6 · 存档与断点续战（N1 清波 → 重载 → 继续战斗）');
  {
    const { context, page, diag } = await newMobilePage(browser, vp, { origin, blockExternal: true });
    try {
      await freshPage(page, origin);
      await gotoRoot(page, origin); // 清掉 ?reset=1，避免重载时再次重置
      await api(page, 'startBattle', 1, { seed: 31415, speed: 1 });
      await page.waitForTimeout(600);
      await api(page, 'addGold', 300);
      await api(page, 'placeTower', 'kesig_archer', 3, 1, 1, null);
      await api(page, 'startWave', true);
      let phaseAtPrep = false;
      for (let i = 0; i < 12; i++) {
        await page.evaluate(() => window.__gameTest.advance(4));
        await page.waitForTimeout(60);
        const st = await battle(page);
        if (st.phase === 'prep' && st.wave >= 1) { phaseAtPrep = true; break; }
        if (st.phase === 'victory' || st.phase === 'defeat') break;
      }
      await page.waitForTimeout(500);
      const stBefore = await battle(page);
      const sv = await saveObj(page);
      rec.check(phaseAtPrep && stBefore.wave >= 1, 'N1 清完 W1 后进入备战期', JSON.stringify({ phase: stBefore.phase, wave: stBefore.wave }));
      rec.check(!!sv?.pendingBattle?.snapshot && sv.pendingBattle.nodeId === 1 && sv.pendingBattle.snapshot.nextWave === stBefore.wave + 1,
        '每波结束自动写入断点快照 pendingBattle（金币/阵容/扣血）',
        JSON.stringify(sv?.pendingBattle ? { nodeId: sv.pendingBattle.nodeId, snap: sv.pendingBattle.snapshot } : null).slice(0, 420));
      const snap = sv?.pendingBattle?.snapshot || {};
      // Reload without reset query
      await gotoRoot(page, origin);
      const homeText = await bodyText(page);
      await page.locator('[data-action="nav-map"]').tap();
      await page.waitForTimeout(450);
      const resumeBtn = page.locator('[data-action="resume-battle"]');
      rec.check(await resumeBtn.count() === 1, '重载后舆图 N1 显示「继续战斗」断点入口', homeText.slice(0, 120));
      await screenshot(page, shotsDir, 'functional_map_checkpoint');
      if (await resumeBtn.count()) {
        await resumeBtn.tap();
        await page.waitForTimeout(900);
        const stAfter = await battle(page);
        rec.check(stAfter && stAfter.phase === 'prep' && stAfter.wave === (snap.nextWave - 1) &&
          stAfter.gold === snap.gold && stAfter.tentHp === snap.tentHp &&
          stAfter.towers.some((t) => t.x === 3 && t.y === 1 && t.level === 1),
          '断点续战恢复：波次/金币/大帐生命/塔阵容一致',
          JSON.stringify({ expect: { wave: snap.nextWave - 1, gold: snap.gold, hp: snap.tentHp }, actual: stAfter && { wave: stAfter.wave, gold: stAfter.gold, hp: stAfter.tentHp, towers: stAfter.towers } }).slice(0, 500));
        await screenshot(page, shotsDir, 'functional_battle_resumed');
      }
      checkDiag(rec, 'F6 存档续战', diag, origin);
    } catch (e) {
      rec.fail('F6 存档续战用例异常', String(e?.stack || e));
      checkDiag(rec, 'F6 存档续战(异常后)', diag, origin);
    } finally {
      await context.close();
    }
  }

  // =========================================================================
  rec.section('F7 · 养成/招募/离线纳贡/日常/设置/图鉴/转生/无尽');
  {
    const { context, page, diag } = await newMobilePage(browser, vp, { origin, blockExternal: true });
    try {
      await freshPage(page, origin);
      // --- Recruit ---
      await page.locator('[data-action="open-recruit"]').tap(); await page.waitForTimeout(300);
      let mt = await modalText(page); addRisk('recruit-modal', mt);
      rec.check(mt.includes('招募名将') && mt.includes('单抽 · 120 银') && mt.includes('十连 · 1080 银') && mt.includes('75 抽'),
        '招募界面显示单抽 120/十连 1080/SSR 保底 75', mt.slice(0, 260));
      await page.locator('[data-action="recruit-one"]').tap(); await page.waitForTimeout(350);
      let sv = await saveObj(page);
      rec.check(sv.currencies.silver === 780 && sv.gacha.totalPulls === 1 && [0, 1].includes(sv.gacha.pitySSR) && [0, 1].includes(sv.gacha.pitySR),
        '单抽扣 120 白银、累计 1 抽、保底计数按结果更新（SSR/SR 重置为 0）', JSON.stringify({ silver: sv.currencies.silver, gacha: sv.gacha }));
      // odds modal
      await page.locator('[data-action="open-odds"]').tap(); await page.waitForTimeout(250);
      mt = await modalText(page); addRisk('odds-modal', mt);
      rec.check(/2\.5%|75|保底/.test(mt), '概率公示界面可见（SSR 2.5% / 75 保底规则）', mt.slice(0, 260));
      await closeModal(page);
      // Free ten pull via simulated ad (3s)
      await page.locator('[data-action="open-recruit"]').tap(); await page.waitForTimeout(250);
      const freeBtn = page.locator('[data-action="recruit-free"]');
      if (await freeBtn.count() && !(await freeBtn.evaluate((el) => el.classList.contains('disabled')))) {
        const totalBefore = (await saveObj(page)).gacha.totalPulls;
        await freeBtn.tap();
        await page.waitForTimeout(4000);
        sv = await saveObj(page);
        const adModalStillOpen = (await appInfo(page)).modal === 'ad';
        rec.check(sv.gacha.totalPulls === totalBefore + 10 && (sv.ad?.counts?.free_ten_pull || 0) === 1 && !adModalStillOpen,
          '激励模拟免费十连（观看 3s 后）：累计抽数 +10、日限计数 1、自动关闭广告弹窗',
          JSON.stringify({ total: sv.gacha.totalPulls, ad: sv.ad, modal: (await appInfo(page)).modal, pageErrors: diag.pageErrors.slice(0, 1) }));
        if (adModalStillOpen) {
          const cancel = page.locator('[data-action="ad-cancel"]');
          if (await cancel.count()) { await cancel.tap(); await page.waitForTimeout(250); }
          else await page.evaluate(() => { const el = document.querySelector('#modal-root .modal-close'); el && el.click(); });
          await page.waitForTimeout(250);
        }
      } else rec.warn('免费十连按钮不可用', '可能今日次数已用完或按钮状态异常');
      if ((await appInfo(page)).modal) await closeModal(page);

      // --- Hero upgrade ---
      await page.locator('[data-action="open-heroes"]').tap(); await page.waitForTimeout(300);
      mt = await modalText(page); addRisk('heroes-modal', mt);
      rec.check(mt.includes('名将养成') && mt.includes('狼牙先锋·者勒') && mt.includes('升级 ('), '名将养成弹窗显示已拥有名将与升级入口', mt.slice(0, 260));
      const lvBtn = page.locator('[data-action="hero-level"]').first();
      rec.check(await lvBtn.count() === 1, '名将养成显示升级按钮');
      const lvHeroId = await lvBtn.getAttribute('data-hero');
      const beforeCur = (await saveObj(page)).currencies;
      const lvBefore = (await saveObj(page)).heroes[lvHeroId]?.level;
      await lvBtn.tap(); await page.waitForTimeout(300);
      sv = await saveObj(page);
      rec.check(sv.heroes[lvHeroId]?.level === lvBefore + 1 && sv.currencies.cattle === beforeCur.cattle - 40 &&
        sv.currencies.silver === beforeCur.silver - 12, `名将升级（${lvHeroId}）Lv${lvBefore}→Lv${(sv.heroes[lvHeroId]?.level)} 消耗 牛40/银12`,
        JSON.stringify({ hero: lvHeroId, lv: sv.heroes[lvHeroId]?.level, cur: sv.currencies, before: beforeCur }));
      await closeModal(page);

      // --- Tech / cattle ---
      await page.locator('[data-action="open-tech"]').tap(); await page.waitForTimeout(300);
      mt = await modalText(page); addRisk('tech-modal', mt);
      const techBtn = page.locator('[data-action="tech-up"][data-tech="tech_y1"]');
      const curB = (await saveObj(page)).currencies;
      if (await techBtn.count() && !(await techBtn.evaluate((el) => el.classList.contains('disabled')))) {
        await techBtn.tap(); await page.waitForTimeout(300);
        sv = await saveObj(page);
        rec.check(sv.currencies.silk === curB.silk - 80 && (sv.tech.tech_y1 || 0) === 1,
          '汗国科技研发扣 80 丝绸并生效', JSON.stringify({ silk: sv.currencies.silk, tech: sv.tech }));
      } else rec.warn('科技研发按钮不可用', 'tech_y1 初始应可研发');
      const catBtn = page.locator('[data-action="cattle-up"]').first();
      const curC = (await saveObj(page)).currencies;
      if (await catBtn.count() && !(await catBtn.evaluate((el) => el.classList.contains('disabled')))) {
        await catBtn.tap(); await page.waitForTimeout(300);
        sv = await saveObj(page);
        rec.check(sv.currencies.cattle === curC.cattle - 60, '兵种强化扣 60 牛羊',
          JSON.stringify({ cattle: sv.currencies.cattle, before: curC.cattle }));
      }
      await closeModal(page);

      // --- Daily / check-in ---
      await page.locator('[data-action="open-daily"]').tap(); await page.waitForTimeout(300);
      mt = await modalText(page); addRisk('daily-modal', mt);
      rec.check(mt.includes('七日签到') && mt.includes('领取今日签到'), '日常/七日签到弹窗内容完整');
      const curD0 = (await saveObj(page)).currencies;
      await page.locator('[data-action="checkin-claim"]').tap(); await page.waitForTimeout(350);
      sv = await saveObj(page);
      rec.check(sv.checkIn.streak === 1 && sv.currencies.cattle === curD0.cattle + 150 && sv.currencies.silver === curD0.silver + 100,
        '签到领取奖励（牛羊+150/白银+100）并记录连签', JSON.stringify({ checkIn: sv.checkIn, cur: sv.currencies }));
      await closeModal(page);

      // --- Settings ---
      await page.locator('[data-action="open-settings"]').last().tap(); await page.waitForTimeout(300);
      mt = await modalText(page); addRisk('settings-modal', mt);
      const sfxBtn = page.locator('[data-action="toggle-setting"][data-key="sfx"]');
      const sfxBefore = (await saveObj(page)).settings.sfx;
      await sfxBtn.tap(); await page.waitForTimeout(280);
      sv = await saveObj(page);
      rec.check(sv.settings.sfx === !sfxBefore, '设置音效开关切换并持久化', `sfx ${sfxBefore}→${sv.settings.sfx}`);
      const spdB = (await saveObj(page)).settings.speed;
      await page.locator('[data-action="cycle-default-speed"]').tap(); await page.waitForTimeout(280);
      sv = await saveObj(page);
      rec.check(sv.settings.speed !== spdB && [1, 2, 3].includes(sv.settings.speed), '默认倍速设置循环切换', `${spdB}→${sv.settings.speed}`);
      await page.locator('[data-action="reset-save-ask"]').tap(); await page.waitForTimeout(250);
      mt = await modalText(page);
      rec.check(mt.includes('重置本地存档') && mt.includes('确认重置'), '重置存档先弹出二次确认');
      await page.locator('[data-action="confirm-no"]').tap(); await page.waitForTimeout(250);
      rec.check((await appInfo(page)).modal === null, '取消重置不会清空存档');
      // settings modal was replaced by confirm and closed; reopen for close? verify closed
      if ((await appInfo(page)).modal === 'settings') await closeModal(page);

      // --- Codex ---
      await page.locator('[data-action="open-codex"]').tap(); await page.waitForTimeout(350);
      const codexCounts = {};
      for (const [tab, expectCount] of [['towers', 29], ['heroes', 13], ['enemies', 26], ['bosses', 7]]) {
        const tabBtn = page.locator(`[data-action="codex-tab"][data-tab="${tab}"]`);
        if (await tabBtn.count()) { await tabBtn.tap(); await page.waitForTimeout(250); }
        codexCounts[tab] = await page.locator('.codex-card').count();
        rec.check(codexCounts[tab] === expectCount, `图鉴「${tab}」条目数=${expectCount}`, `实际 ${codexCounts[tab]}`);
        mt = await modalText(page); addRisk(`codex-${tab}`, mt);
      }
      // codex detail: pick first tower card
      await page.locator('[data-action="codex-tab"][data-tab="towers"]').tap().catch(() => {});
      await page.waitForTimeout(250);
      const firstCard = page.locator('.codex-card').first();
      if (await firstCard.count()) {
        await firstCard.tap(); await page.waitForTimeout(300);
        mt = await modalText(page); addRisk('codex-detail', mt);
        rec.check(mt.includes('图鉴') && mt.length > 20, '图鉴条目详情可打开', mt.slice(0, 200));
        await page.locator('[data-action="codex-back"]').tap().catch(() => {});
        await page.waitForTimeout(200);
      }
      await closeModal(page);

      // --- Offline tribute: inject territory N1 3-star + 2h old lastTs ---
      const raw = await saveObj(page);
      raw.territory = Object.assign(raw.territory || {}, { N1: { stars: 3, firstClearAt: Date.now() - 86400000, endlessBest: 0 } });
      raw.offline = { lastTs: Date.now() - 2 * 3600 * 1000, pending: null };
      await page.evaluate((raw) => localStorage.setItem('cm_empire_save_v1', JSON.stringify(raw)), raw);
      await gotoRoot(page, origin);
      const homeOff = await bodyText(page); addRisk('home-offline', homeOff);
      const banner = page.locator('.offline-banner');
      rec.check(await banner.count() === 1 && homeOff.includes('离线纳贡待领取'), '离线 2h 且已占领 N1 时主界面显示待领取横幅', homeOff.slice(0, 300));
      await banner.tap(); await page.waitForTimeout(350);
      mt = await modalText(page); addRisk('idle-modal', mt);
      const off = await page.evaluate(() => window.__gameTest.getOffline());
      rec.check(off.rate > 0 && off.eff === 0.75 && off.total > 0 && Math.abs(off.minutes - 120) < 2,
        '离线纳贡公式：2h 计时 / 75% 效率 / N1 速率为 30/分', JSON.stringify(off));
      const beforeIdle = await saveObj(page);
      await page.locator('[data-action="idle-claim"]').tap(); await page.waitForTimeout(400);
      const afterIdle = await saveObj(page);
      rec.check(afterIdle.currencies.cattle > beforeIdle.currencies.cattle && afterIdle.currencies.silk > beforeIdle.currencies.silk &&
        afterIdle.currencies.silver > beforeIdle.currencies.silver && afterIdle.currencies.enhStone >= beforeIdle.currencies.enhStone,
        '一键领取离线纳贡按四货币比例入账',
        JSON.stringify({ before: beforeIdle.currencies, after: afterIdle.currencies }));
      await closeModal(page);
      checkDiag(rec, 'F7 养成/设置/图鉴/离线', diag, origin);
    } catch (e) {
      rec.fail('F7 养成交互用例异常', String(e?.stack || e));
      checkDiag(rec, 'F7 养成交互(异常后)', diag, origin);
    } finally {
      await context.close();
    }
  }

  // =========================================================================
  rec.section('F8 · 通关解锁：分封转生 / 天赋 / 无尽试炼 / 版图与标题');
  {
    const { context, page, diag } = await newMobilePage(browser, vp, { origin, blockExternal: true });
    try {
      await freshPage(page, origin);
      await gotoRoot(page, origin);
      // 先确认未通关时转生禁用
      await page.locator('[data-action="open-prestige"]').tap(); await page.waitForTimeout(300);
      let mt = await modalText(page);
      const askDisabled = await page.locator('[data-action="prestige-ask"]').evaluate((el) => el.disabled || el.classList.contains('disabled'));
      rec.check(askDisabled, '未通关 N4 时分封汗国按钮禁用', `disabled=${askDisabled}`);
      await closeModal(page);
      // finish N4 with 3 stars via test API
      await api(page, 'startBattle', 4, { seed: 2025, speed: 1 });
      await page.waitForTimeout(500);
      await api(page, 'finishBattle', true, 3);
      await page.waitForTimeout(600);
      await page.locator('[data-action="result-home"]').tap();
      await page.waitForTimeout(450);
      let sv = await saveObj(page);
      const homeAfter = await bodyText(page); addRisk('home-after-win', homeAfter);
      rec.check(sv.territory?.N4?.stars === 3 && homeAfter.includes('已占领 1/20'), '通关 N4 后主界面占领进度 1/20', homeAfter.slice(0, 200));
      rec.check(!/无尽最高 [1-9]/.test(homeAfter), '主线通关后主界面「无尽最高」仍为 0 波（未被节点号污染）',
        (homeAfter.match(/无尽最高 \d+ 波/) || ['无'])[0]);
      // Endless unlocked
      await page.locator('[data-action="open-endless"]').tap(); await page.waitForTimeout(300);
      mt = await modalText(page); addRisk('endless-modal', mt);
      rec.check(!mt.includes('未解锁') && /进入无尽试炼|选择/.test(mt), '三星通关后解锁无尽试炼弹窗', mt.slice(0, 280));
      const picks = page.locator('[data-action="endless-pick"]');
      if (await picks.count()) { await picks.first().tap(); await page.waitForTimeout(220); }
      const startBtn = page.locator('[data-action="endless-start"]');
      if (await startBtn.count() && !(await startBtn.isDisabled().catch(() => false))) {
        await startBtn.tap(); await page.waitForTimeout(800);
        const st = await battle(page);
        rec.check(st && st.totalWaves === -1 && st.env, '进入无尽试炼：totalWaves=-1 且继承节点环境', JSON.stringify(st && { phase: st.phase, wave: st.wave, totalWaves: st.totalWaves, env: st.env }));
        await screenshot(page, shotsDir, 'functional_endless_start');
        await page.evaluate(() => { const e = window.__gameTest.app.engine; e.endBattle('retreat'); });
        await page.waitForTimeout(500);
        mt = await modalText(page);
        rec.check(mt.includes('试炼结算') || mt.includes('撤军'), '无尽撤军结算弹窗正常', mt.slice(0, 220));
        await page.locator('[data-action="result-home"]').tap().catch(() => {});
        await page.waitForTimeout(400);
      } else rec.fail('无尽试炼无法开始', '已解锁但按钮不可用');
      // Prestige
      await page.locator('[data-action="open-prestige"]').tap(); await page.waitForTimeout(350);
      mt = await modalText(page); addRisk('prestige-modal', mt);
      const ask = page.locator('[data-action="prestige-ask"]');
      rec.check(await ask.count() === 1 && !(await ask.evaluate((el) => el.disabled || el.classList.contains('disabled'))),
        '通关 N4 后可发动分封汗国', mt.slice(0, 250));
      await ask.tap(); await page.waitForTimeout(300);
      mt = await modalText(page);
      rec.check(mt.includes('本轮获得') && mt.includes('确认'), '分封二次确认展示本轮印记', mt.slice(0, 240));
      await page.locator('[data-action="confirm-yes"]').tap(); await page.waitForTimeout(500);
      sv = await saveObj(page);
      rec.check(sv.prestige.count === 1 && sv.prestige.seals >= 12 && Object.keys(sv.territory || {}).length === 0 &&
        sv.heroes.hero_genghis.owned === true,
        '分封生效：印记到账、版图重置、首次赠送苍狼可汗·铁木',
        JSON.stringify({ count: sv.prestige.count, seals: sv.prestige.seals, territory: sv.territory, genghis: sv.heroes.hero_genghis.owned }));
      mt = await modalText(page); addRisk('prestige-modal-after', mt);
      // Talent enabled? seals 13, after first prestige first talent cost 15 (no discount); check disabled reflects cost & disabled class
      const talentBtns = page.locator('[data-action="talent-up"]');
      rec.check(await talentBtns.count() === 8, '分封天赋 8 项全部展示', `count=${await talentBtns.count()}`);
      await closeModal(page);
      // Map N4 cleared persists across reload; N5 unlocked? After prestige territory resets, so N5 locked again; check title/occupation reset
      await gotoRoot(page, origin);
      await page.locator('[data-action="nav-map"]').tap(); await page.waitForTimeout(400);
      await page.locator('.map-node[data-node="5"]').tap(); await page.waitForTimeout(300);
      const d5 = await page.locator('#node-detail').innerText();
      rec.check(d5.includes('赤沙荒漠') && d5.includes('沙暴'), 'N5 详情显示演义化名称/环境', d5.replace(/\n/g, ' | ').slice(0, 200));
      checkDiag(rec, 'F8 通关解锁/转生/无尽', diag, origin);
    } catch (e) {
      rec.fail('F8 通关/转生/无尽用例异常', String(e?.stack || e));
      checkDiag(rec, 'F8 通关/转生/无尽(异常后)', diag, origin);
    } finally {
      await context.close();
    }
  }

  // =========================================================================
  rec.section('F9 · 三手机视口战斗布局 & 触控热区');
  for (const v of MOBILE_VIEWPORTS) {
    const { context, page, diag } = await newMobilePage(browser, v, { origin, blockExternal: true });
    try {
      await freshPage(page, origin);
      await api(page, 'startBattle', 4, { seed: 5, speed: 1 });
      await page.waitForTimeout(800);
      const lay = await page.evaluate(() => {
        const vw = window.innerWidth, vh = window.innerHeight;
        const doc = document.documentElement;
        const small = [];
        for (const el of document.querySelectorAll('#screen-battle button, #screen-battle [role="button"]')) {
          const r = el.getBoundingClientRect();
          const cs = getComputedStyle(el);
          if (cs.display === 'none' || cs.visibility === 'hidden' || r.width < 2 || r.height < 2) continue;
          if (r.bottom < 0 || r.top > vh || r.right < 0 || r.left > vw) continue;
          const label = (el.innerText || el.getAttribute('aria-label') || el.id || '').trim().replace(/\s+/g, ' ').slice(0, 24);
          if (r.width < 44 || r.height < 44) small.push({ label, w: Math.round(r.width), h: Math.round(r.height) });
        }
        const fx = document.querySelector('#fx-canvas')?.getBoundingClientRect();
        return { overflow: Math.max(doc.scrollWidth, document.body.scrollWidth) - vw, vw, vh,
          small: small.slice(0, 15), smallCount: small.length,
          canvas: fx ? { w: Math.round(fx.width), h: Math.round(fx.height) } : null };
      });
      rec.check(lay.overflow <= 1, `战斗视口 ${v.name} 无横向滚动`, `overflow=${lay.overflow}px`);
      rec.check(lay.canvas && lay.canvas.w <= v.width + 1 && lay.canvas.h > 100, `战斗视口 ${v.name} 画布适配`,
        JSON.stringify(lay.canvas));
      if (lay.smallCount > 0) {
        rec.fail(`战斗视口 ${v.name} 触控热区 ≥44px`, `小热区 ${lay.smallCount} 个: ${JSON.stringify(lay.small)}`);
      } else {
        rec.pass(`战斗视口 ${v.name} 触控热区 ≥44px`);
      }
      await screenshot(page, shotsDir, `functional_battle_${v.name}`);
      checkDiag(rec, `F9 战斗布局 ${v.name}`, diag, origin);
    } catch (e) {
      rec.fail(`F9 战斗布局 ${v.name} 异常`, String(e?.stack || e));
    } finally {
      await context.close();
    }
  }

  // =========================================================================
  rec.section('F10 · 运行期显示名/敏感词合规扫描');
  rec.check(rawIdHits.size === 0, '全界面可见文本无内部 ID 泄漏（node_01/map_*/boss_* 等）',
    `命中 ${rawIdHits.size}: ${[...rawIdHits.entries()].slice(0, 12).map(([k, v]) => `${k}@${v}`).join('; ')}`);
  rec.check(riskHits.size === 0, '全界面可见文本无敏感/真实历史词与高风险符号',
    `命中 ${riskHits.size}: ${[...riskHits.entries()].map(([k, v]) => `${k}@${v}`).join('; ')}`);
}
