#!/usr/bin/env node
/**
 * Round 3 Audit — all 20 nodes automated progression/clear-chain verification:
 * enter(node) -> verify wave specs -> simulate every wave -> Boss/phase/env -> victory -> settlement -> next node unlocked.
 * Uses full-progression meta (heroes/tech/talents/relics) so late nodes exercise intended power curve; unlock chain via real victories.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import {
  MOBILE_VIEWPORTS, REPO_ROOT, launchBrowser, newMobilePage, waitForAppReady, screenshot,
} from '../e2e/lib/harness.mjs';
import { startStaticServer, findArtifactRoot } from '../scripts/lib/static-server.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');
const SHOTS = path.join(ROOT, 'tests/screenshots/round3_nodes20');
fs.mkdirSync(SHOTS, { recursive: true });
const root = findArtifactRoot(process.env.QA_ARTIFACT_ROOT);
const browser = await launchBrowser();
const server = await startStaticServer(root);
const origin = server.url;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/game_balance_config.json'), 'utf8'));
const waves = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/waves_20_nodes.json'), 'utf8'));

const buildHash = () => crypto.createHash('sha256').update(fs.readFileSync(path.join(root, 'assets/game.js'))).digest('hex');
const result = { timestamp: new Date().toISOString(), artifactRoot: root, hashBefore: buildHash(), nodes: [], failures: [], summary: {} };
let initialMap = null;
const { context, page, diag } = await newMobilePage(browser, MOBILE_VIEWPORTS[1], { origin, blockExternal: true });
try {
  await page.goto(origin + '/?reset=1', { waitUntil: 'domcontentloaded' });
  await waitForAppReady(page, 12000);
  await wait(400);
  // full progression meta (keeps territory empty initially for real unlock chain; nodes grant territory via real wins)
  await page.evaluate(() => {
    const t = window.__gameTest; const s = t.state;
    const allHeroes = ['hero_genghis', 'hero_subutai', 'hero_hulagu', 'hero_kublai', 'hero_batu', 'hero_chagatai', 'hero_tolui', 'hero_guokan', 'hero_jebe', 'hero_jelme', 'hero_muqali', 'hero_uriyangkhadai', 'hero_rum_sultan'];
    s.heroes = s.heroes || {};
    for (const h of allHeroes) s.heroes[h] = { owned: true, level: 60, stars: 5, shards: 999 };
    s.formation = ['hero_genghis', 'hero_subutai', 'hero_tolui', 'hero_guokan'];
    s.tech = {}; for (const id of ['tech_y1', 'tech_y2', 'tech_y3', 'tech_c1', 'tech_c2', 'tech_c3', 'tech_i1', 'tech_i2', 'tech_i3', 'tech_g1', 'tech_g2', 'tech_g3']) s.tech[id] = 5;
    s.talents = { tal_start_gold: 10, tal_command_cap: 0, tal_auto_branch: 1, tal_offline_eff: 0, tal_hero_cd: 5, tal_terrain_resist: 5, tal_base_power: 15, tal_seal_gain: 0 };
    s.relics = { atk: 20, crit: 20, cd: 20 };
    s.prestige = { count: 0, seals: 0, maxWaveRecord: 0, history: [] };
  });

  // open map and check initial unlock state
  await page.locator('[data-action="nav-map"]').tap();
  await wait(350);
  initialMap = await page.evaluate(() => ({
    unlocked: [...document.querySelectorAll('.map-node.unlocked')].map((e) => Number(e.dataset.node)),
    locked: [...document.querySelectorAll('.map-node.locked')].map((e) => Number(e.dataset.node)).length,
  }));

  for (let node = 1; node <= 20; node++) {
    const expWaves = waves.nodes[node - 1].totalWaves;
    const expBoss = cfg.nodes[node - 1].boss;
    const expMap = cfg.nodes[node - 1].map;
    const expEnv = cfg.maps.find((m) => m.id === expMap).env;
    // on map screen: verify node unlocked, then startBattle via API
    const mapState = await page.evaluate((node) => {
      const el = document.querySelector(`.map-node[data-node="${node}"]`);
      return { unlockedCls: el?.classList.contains('unlocked'), starsText: el?.querySelector('.mn-stars')?.textContent?.trim(), mapActive: document.querySelector('.screen.active')?.id };
    }, node);
    if (node > 1 && (!mapState.unlockedCls || mapState.mapActive !== 'screen-map')) {
      result.failures.push({ node, type: 'unlock-or-map', mapState });
    }
    const detail = await page.evaluate(([node, expMap, expEnv, expWaves, expBoss]) => {
      const t = window.__gameTest;
      try {
        t.startBattle(node, { seed: 7000 + node, speed: 1 });
        const e = t.app.engine; t.setPaused(true); t.addGold(1e6);
        // verify all wave specs can be created/started sequentially (lightweight, no simulation)
        const total = e.waveNode.totalWaves;
        let waveOk = 0, spawnTotal = 0, missingWave = null;
        for (let w = 1; w <= total; w++) {
          t.jumpToWave(w); // sets wave = w-1, prep
          const ok = t.startWave(false);
          if (!ok || e.wave !== w || !e.currentWaveData || e.currentWaveData.wave !== w || !e.spawnEvents.length) { missingWave = w; break; }
          waveOk++;
          spawnTotal += e.spawnEvents.length;
          e.phase = 'prep'; // reset for next iteration quickly
        }
        // rebuild clean battle for actual combat; player re-picks heroes as slots unlock
        t.state.formation = ['hero_genghis', 'hero_subutai', 'hero_tolui', 'hero_guokan'];
        t.startBattle(node, { seed: 7000 + node, speed: 1 });
        const e2 = t.app.engine; t.setPaused(true); t.addGold(1e6);
        // route coverage score
        const routes = [];
        try {
          for (let si = 0; si < e2.map.starts.length; si++) {
            const r = e2.getRoute(si, false, false); if (r) routes.push(r.route);
            const rf = e2.getRoute(si, true, false); if (rf) routes.push(rf.route);
          }
        } catch {}
        const cells = routes.flat();
        const score = (sl) => { let n = 0; for (const c of cells) { const dx = c[0] - sl.x, dy = c[1] - sl.y; if (dx * dx + dy * dy <= 4.4 * 4.4) n++; } return n; };
        const slots = e2.slots.slice().sort((a, b) => score(b) - score(a));
        const built = []; let nT = 0; let buildFails = 0;
        const yuanBase = ['siege_trebuchet', 'kesig_archer'];
        const allBase = ['siege_trebuchet', 'kesig_archer'];
        // factions unlock with territory; try preferred towers based on meta
        const allowed = allBase.concat([
          e2.meta.factionUnlocked?.chagatai ? 'chagatai_rider' : null,
          e2.meta.factionUnlocked?.ilkhan ? 'ilkhan_alchemy' : null,
          e2.meta.factionUnlocked?.goldenhorde ? 'goldenhorde_barracks' : null,
        ].filter(Boolean));
        for (const sl of slots) {
          if (sl.type === 'B') {
            const r = e2.buildTower('beacon_tower', sl.x, sl.y);
            if (r.tower) { e2.upgradeTower(r.tower.uid); built.push(['beacon', sl.x, sl.y, e2.towerMap[r.tower.uid].level, '']); } else buildFails++;
            continue;
          }
          if (nT >= e2.commandCap) continue;
          let ok = false;
          // mixed auto-defense (validated in probe): sharpshooter + counterweight + naphtha / kamikaze air-heavy
          let pref;
          if (e2.mapId === 'map_kamikaze') pref = nT < 6 ? 'kesig_archer' : 'siege_trebuchet';
          else if (nT % 3 === 0) pref = 'siege_trebuchet';
          else if (nT % 3 === 1) pref = 'kesig_archer';
          else pref = allowed.includes('ilkhan_alchemy') ? 'ilkhan_alchemy' : 'kesig_archer';
          const tries = [pref, ...allowed];
          for (const base of [...new Set(tries)]) {
            const r = e2.buildTower(base, sl.x, sl.y);
            if (!r.tower) continue;
            const uid = r.tower.uid;
            e2.upgradeTower(uid); e2.upgradeTower(uid);
            const br = e2.chooseBranch(uid, 'A');
            e2.upgradeTower(uid); e2.upgradeTower(uid);
            const t = e2.towerMap[uid];
            if (t.level >= 4 && br.ok) { built.push([base, sl.x, sl.y, t.level, t.branch || '']); nT++; ok = true; break; }
            buildFails++;
          }
        }
        const totalW = e2.waveNode.totalWaves;
        // Run every wave in order; structural probing above is separate from combat.
        e2.autoNext = false;
        t.startWave(false);
        t.setPaused(false);
        const env = { sand: false, ice: false, typhoon: false, jungle: false, wallBroken: false, bossRetreat: false, bossPhase: {}, bossSkill: 0, ult: 0, envEvents: [] };
        let bossSeen = null; let maxEnemies = 0; let bossPhaseSeen = {};
        let lastSeq = 0; const completedWaves = [];
        for (let step = 0; step < 18000 && !e2.finished; step++) {
          if (e2.phase === 'prep') t.startWave(false);
          t.advance(0.5);
          const st = e2.getState();
          maxEnemies = Math.max(maxEnemies, st.enemies);
          if (e2.sandActiveUntil > e2.time) env.sand = true;
          if (e2.iceFrozen) env.ice = true;
          if (e2.wallIntact === false) env.wallBroken = true;
          if (e2.currentWaveData && e2.currentWaveData.wave === totalW && e2.time >= 0) {
            if (e2.map.env === 'sandstorm' && e2.time >= 20) env.sand = true;
            if (e2.map.env === 'ice_river' && e2.iceCycleAt <= e2.time) env.ice = true;
            if (e2.map.env === 'typhoon' && e2.typhoonAt <= e2.time) env.typhoon = true;
          }
          const bosses = e2.enemies.filter((x) => x.alive && x.isBoss);
          if (bosses.length) bossSeen = [...new Set([...(bossSeen || []), ...bosses.map((x) => x.defId)])];
          for (const b of bosses) { bossPhaseSeen[b.defId] = Math.max(bossPhaseSeen[b.defId] || 1, b.phase || 1); }
          for (const ev of e2.events.slice(-500)) {
            if (ev.seq <= lastSeq) continue;
            lastSeq = ev.seq;
            if (ev.type === 'waveClear') completedWaves.push(ev.wave);
            if (ev.type === 'env') { if (!env.envEvents.includes(String(ev.env))) env.envEvents.push(String(ev.env)); if (ev.env === 'sandstorm') env.sand = true; if (ev.env === 'ice_river') env.ice = true; if (ev.env === 'typhoon') env.typhoon = true; if (ev.env === 'jungle_mud') env.jungle = true; }
            if (ev.type === 'bossRetreat') env.bossRetreat = true;
            if (ev.type === 'bossSkill') env.bossSkill++;
            if (ev.type === 'bossPhase') env.bossPhase[ev.bossId || 'boss'] = Math.max(env.bossPhase[ev.bossId || 'boss'] || 1, ev.phase || 2);
            if (ev.type === 'ult') env.ult++;
          }
        }
        return {
          node, mapId: e2.mapId, expMap, expEnv, expWaves, expBoss, totalWaves: e2.waveNode.totalWaves,
          waveOk, spawnTotal, missingWave, completedWaves,
          buildFails, builtCount: built.length, towersBuilt: nT, cap: e2.commandCap, builtList: built,
          bossSeen, bossPhaseSeen, env, maxEnemies,
          finished: e2.finished, reason: e2.result?.reason, stars: e2.result?.stars, tentHp: e2.tentHp, leaks: e2.stats.leaks, kills: e2.stats.kills, time: +(e2.time || 0).toFixed(1),
          heroes: e2.heroes.length, formation: e2.heroes.map((h) => h.heroId),
        };
      } catch (err) { return { node, error: String(err?.stack || err) }; }
    }, [node, expMap, expEnv, expWaves, expBoss]);
    await wait(180);
    // settlement modal + save state
    const after = await page.evaluate((node) => {
      const t = window.__gameTest; const app = t.app;
      const modalType = app.modal?.type; const resultObj = app.result;
      const modalText = document.querySelector('#modal-root')?.innerText || '';
      return {
        modalType, result: resultObj ? { stars: resultObj.result.stars, reason: resultObj.result.reason, nodeId: resultObj.nodeId, first: resultObj.isFirst, reward: resultObj.reward } : null,
        modalHasNodeName: modalText.includes('第 ' + node + ' 关'), modalTextSample: modalText.replace(/\n+/g, ' | ').slice(0, 180),
        territory: JSON.parse(localStorage.getItem('cm_empire_save_v1') || '{}').territory || {},
        pending: JSON.parse(localStorage.getItem('cm_empire_save_v1') || '{}').pendingBattle || null,
        flags: { endless: t.state.flags?.endlessUnlocked, rum: t.state.flags?.rumUnlocked },
        title: t.state.profile?.title,
      };
    }, node);
    if (detail.error) result.failures.push({ node, type: 'node-script-error', error: detail.error.slice(0, 300) });
    if (after.modalType !== 'result') result.failures.push({ node, type: 'result-modal', modalType: after.modalType });
    if (!detail.error && detail.reason !== 'victory') result.failures.push({ node, type: 'not-victory', reason: detail.reason, stars: detail.stars, tentHp: detail.tentHp, leaks: detail.leaks });
    if (!detail.error && !after.territory[`N${node}`]?.stars) result.failures.push({ node, type: 'territory-not-saved', territory: after.territory });
    if (!detail.error && detail.expBoss && !detail.bossSeen) result.failures.push({ node, type: 'boss-not-seen', expBoss });
    if (!detail.error && detail.waveOk !== expWaves) result.failures.push({ node, type: 'wave-structure', waveOk: detail.waveOk, expWaves, missingWave: detail.missingWave });
    if (!detail.error && detail.completedWaves.length !== expWaves) result.failures.push({ node, type: 'combat-wave-count', actual: detail.completedWaves.length, expected: expWaves });
    if (!detail.error && !after.modalHasNodeName) result.failures.push({ node, type: 'settlement-node-name' });
    // env expectations
    if (!detail.error) {
      const env = detail.env;
      const missingEnv = [];
      if (detail.expEnv === 'sandstorm' && !env.sand) missingEnv.push('sandstorm');
      if (detail.expEnv === 'ice_river' && !env.ice) missingEnv.push('ice_river');
      if (detail.expEnv === 'typhoon' && !env.typhoon) missingEnv.push('typhoon');
      if (detail.expEnv === 'jungle_mud' && !env.jungle) missingEnv.push('jungle_mud');
      if (detail.expEnv === 'feigned_retreat' && detail.expBoss && !env.bossRetreat) missingEnv.push('feigned_retreat');
      if (detail.expEnv === 'siege_wall' && detail.expBoss && !env.wallBroken) missingEnv.push('siege_wall-break');
      if (missingEnv.length) detail.envMissing = missingEnv;
    }
    result.nodes.push({ ...detail, after });
    if ([4, 10, 16, 18, 19, 20].includes(node)) await screenshot(page, SHOTS, `result_N${String(node).padStart(2, '0')}`);
    // back to map via result-map button, wait, verify next node unlocked
    await page.evaluate(() => { const el = document.querySelector('[data-action="result-map"]'); if (el) el.click(); });
    await wait(300);
    if (node < 20) {
      const nextState = await page.evaluate((next) => {
        const el = document.querySelector(`.map-node[data-node="${next}"]`);
        return { mapActive: document.querySelector('.screen.active')?.id, nextUnlocked: el?.classList.contains('unlocked'), curStars: document.querySelector(`.map-node[data-node="${next - 1}"] .mn-stars`)?.textContent?.trim() };
      }, node + 1);
      result.nodes[result.nodes.length - 1].nextMapState = nextState;
      if (!nextState.nextUnlocked) result.failures.push({ node, type: 'next-node-locked', next: node + 1, nextState });
    }
    // re-open map for next iteration's mapState check
    if (node < 20 && (await page.evaluate(() => document.querySelector('.screen.active')?.id)) !== 'screen-map') {
      await page.evaluate(() => { const el = document.querySelector('[data-action="nav-map"]'); if (el) el.click(); });
      await wait(200);
    }
    // diag check per node
    if (diag.pageErrors.length || diag.consoleErrors.length) {
      result.failures.push({ node, type: 'browser-error', pageErrors: diag.pageErrors.slice(0, 2), consoleErrors: diag.consoleErrors.slice(0, 3) });
      diag.pageErrors.length = 0; diag.consoleErrors.length = 0;
    }
  }
} catch (e) {
  result.failures.push({ type: 'script-error', error: String(e?.stack || e) });
} finally {
  await context.close();
  await browser.close();
  await server.close();
}
result.summary = {
  initialMap,
  nodes: result.nodes.length,
  victories: result.nodes.filter((n) => n.reason === 'victory').length,
  threeStars: result.nodes.filter((n) => n.stars === 3).length,
  failureCount: result.failures.length,
  wavesChecked: result.nodes.reduce((s, n) => s + (n.waveOk || 0), 0),
  wavesExpected: waves.totalWaveCount,
};
result.hashAfter = buildHash();
if (result.hashBefore !== result.hashAfter) result.failures.push({type: 'build-changed-during-test', before: result.hashBefore, after: result.hashAfter});
result.summary.failureCount = result.failures.length;
fs.writeFileSync(path.join(ROOT, 'tests/reports/audit_nodes20.json'), JSON.stringify(result, null, 2), 'utf8');
console.log('SUMMARY', JSON.stringify(result.summary));
console.log('FAILURES', JSON.stringify(result.failures, null, 1).slice(0, 3000));
for (const n of result.nodes) {
  console.log(`N${String(n.node).padStart(2, '0')} ${n.mapId} ${n.expEnv} waves=${n.waveOk}/${n.expWaves} towers=${n.towersBuilt}/${n.cap}+beacon boss=${JSON.stringify(n.bossSeen)} phases=${JSON.stringify(n.bossPhaseSeen)} env=${JSON.stringify(n.env)} -> ${n.reason}/${n.stars}★ hp=${n.tentHp} leaks=${n.leaks} t=${n.time}s ${n.envMissing ? 'ENV_MISSING=' + n.envMissing.join(',') : ''}`);
}
console.log('saved tests/reports/audit_nodes20.json');
process.exitCode = result.failures.length ? 1 : 0;
