import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..', '..');
const rawNames = JSON.parse(fs.readFileSync(path.join(root, 'data', 'i18n', 'display_names.zhCN.json'), 'utf8'));
const map = {};
(function walk(o, pref) {
  if (!o || typeof o !== 'object') return;
  for (const k of Object.keys(o)) {
    if (k === '$schema') continue;
    const v = o[k]; const key = pref ? (pref + '.' + k) : k;
    if (typeof v === 'string') { map[key] = v; if (!map[k]) map[k] = v; }
    else walk(v, key);
  }
})(rawNames, '');
const dn = (id, fallback) => map[id] || fallback || id;
function sanitize(file) {
  const o = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (o.meta && o.towers) {
    o.meta.gameTitle = '长生天之弓：汗国纪元';
    (o.factions || []).forEach(f => { f.name = dn(f.id, f.name); });
    (o.towers || []).forEach(t => { t.name = dn(t.id, t.name); Object.values(t.branches || {}).forEach(b => { b.name = dn(b.id, b.name); }); });
    (o.specialStructures || []).forEach(s => { s.name = dn(s.id, s.name); });
    (o.heroes || []).forEach(h => { h.name = dn(h.id, h.name); });
    (o.enemies || []).forEach(e => { e.name = dn(e.id, e.name); });
    (o.bosses || []).forEach(b => { b.name = dn(b.id, b.name); });
    (o.maps || []).forEach(m => { m.name = dn(m.id, m.name); });
    (o.nodes || []).forEach(n => { n.name = dn('node_' + String(n.id).padStart(2, '0'), n.name); });
    (o.synergies || []).forEach(sy => { sy.name = dn('syn.' + sy.id, sy.name); });
    (o.prestige?.talents || []).forEach(t => { t.name = dn('talent.' + t.id, t.name); });
    (o.metaProgression?.silkTechTree || []).forEach(t => { t.name = dn('tech.' + t.id, t.name); });
    if (o.metaProgression?.endlessSinks?.silverShardShop) o.metaProgression.endlessSinks.silverShardShop.unlock = '通关「' + dn('node_04') + '」后开放';
  }
  if (o.nodes && o.totalWaveCount !== undefined) o.nodes.forEach(n => { if (n.nodeId != null) n.name = dn('node_' + String(n.nodeId).padStart(2, '0'), n.name); });
  return o;
}
const stubSavePlugin = {
  name: 'douyin-save-stub',
  setup(b) { b.onResolve({ filter: /\.\/save\.js$/ }, () => ({ path: path.join(root, 'game', 'src', 'douyin-save-stub.js') })); },
};
const sanitizePlugin = {
  name: 'sanitize-json',
  setup(b) {
    for (const re of [/game_balance_config\.json$/, /waves_20_nodes\.json$/]) b.onLoad({ filter: re }, args => ({ contents: JSON.stringify(sanitize(args.path)), loader: 'json' }));
  },
};
await build({
  entryPoints: [path.join(root, 'game', 'src', 'douyin-entry.js')],
  bundle: true, format: 'esm', platform: 'neutral', target: ['es2017'], minify: false,
  outfile: path.join(root, 'platforms', 'douyin', 'engine.js'), legalComments: 'none', plugins: [stubSavePlugin, sanitizePlugin],
});
console.log('douyin engine bundled');
