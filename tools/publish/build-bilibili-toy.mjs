// 构建 B站 Toy 适配包：node tools/publish/build-bilibili-toy.mjs
// B站内容审核修订：仅 B站 Toy 使用轻量、非暴力、非历史向「星铃花园：四季物语」主题；
// 不加载 3D 人物模型，所有角色/塔/敌人美术替换为柔和抽象图形，历史/武器/战斗 ID 与文案统一中立化。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const gameDir = path.join(root, 'game');
execFileSync('node', [path.join(gameDir, 'build.mjs'), '--target=bilibili-toy', '--skip-assets'], { cwd: gameDir, stdio: 'inherit' });
const src = path.join(root, 'game', 'dist', 'bilibili-toy-build');
const out = path.join(root, 'publish', 'bilibili-toy');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
fs.cpSync(src, out, { recursive: true });

// ---- 1) 资源 ID 全面中性化（文件名 + 代码/数据字符串同步）----
const assetRoot = path.join(out, 'assets');
const idMap = {};
const catPrefix = { towers: 'garden', enemies: 'mote', bosses: 'guardian', heroes: 'star' };
for (const [dir, prefix] of Object.entries(catPrefix)) {
  const full = path.join(assetRoot, dir);
  if (!fs.existsSync(full)) continue;
  const ids = new Set();
  for (const f of fs.readdirSync(full)) {
    let stem = f.replace(/\.webp$/i, '');
    if (dir === 'towers') stem = stem.replace(/_lv\d+$/, '');
    else if (dir === 'bosses') stem = stem.replace(/_(icon|portrait|piece.*)$/, '');
    else if (dir === 'heroes') stem = stem.replace(/_(icon|portrait|piece|skill)$/, '');
    if (stem) ids.add(stem);
  }
  [...ids].sort().forEach((id, i) => { idMap[id] = `${prefix}_${String(i + 1).padStart(2, '0')}`; });
}
const extraIds = {
  map_steppe: 'land_01', map_central_asia: 'land_02', map_west_asia: 'land_03', map_east_europe: 'land_04',
  map_kamikaze: 'land_05', map_jungle: 'land_06', map_ain_jalut: 'land_07',
  chagatai: 'faction_c', ilkhan: 'faction_i', goldenhorde: 'faction_g', yuan: 'faction_y',
};
Object.assign(idMap, extraIds);
const idKeys = Object.keys(idMap).sort((a, b) => b.length - a.length);

// 先重命名资源文件
function renameAssets(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { renameAssets(p); continue; }
    let name = e.name;
    for (const k of idKeys) name = name.split(k).join(idMap[k]);
    if (name !== e.name) fs.renameSync(p, path.join(dir, name));
  }
}
renameAssets(assetRoot);

// ---- 2) 文本全面中性化 ----
const escU = (t) => Array.from(t).map((ch) => ch.charCodeAt(0) > 127 ? '\\u' + ch.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0') : ch).join('');
const escX = (t) => Array.from(t).map((ch) => {
  const c = ch.charCodeAt(0);
  if (c > 127 && c <= 0xff) return '\\x' + c.toString(16).toUpperCase().padStart(2, '0');
  if (c > 0xff) return '\\u' + c.toString(16).toUpperCase().padStart(4, '0');
  return ch;
}).join('');

const pairs = [
  // 主题/历史/宗教
  ['长生天之弓', '星铃花园'], ['苍狼之弓', '星铃花园'], ['营地纪元', '四季物语'],
  ['长生天', '晨风'], ['苍狼', '晨风'], ['狼', '鹿'],
  ['汗国纪元', '四季物语'], ['花园纪元', '四季物语'], ['汗国', '花园'], ['领地纪元', '四季物语'], ['领地', '花园'], ['营地', '花园'],
  ['大帐', '小屋'], ['斡耳朵', '小屋'], ['大汗', '主理'], ['可汗', '主理'], ['汗庭', '花园'], ['汗', '主'],
  ['分封', '布置'], ['贡品', '星光'], ['纳贡', '收集'], ['招募', '邀请'], ['英雄', '伙伴'], ['名将', '伙伴'],
  ['试炼', '漫游'], ['扫荡', '整理'], ['征程', '旅程'], ['提前开波', '提前开始'], ['开波', '开始'], ['下一波', '下一轮'], ['波次', '轮次'], ['波', '轮'],
  ['蒙古', '草原'], ['铁木', '铁林'], ['忽必', '忽岚'], ['旭烈', '旭岚'], ['拔都', '霜岚'],
  ['拖雷', '拖云'], ['哲别', '哲林'], ['察哈', '察岚'], ['术赤', '术岚'], ['者勒', '者陵'],
  ['木华', '木岚'], ['兀良', '兀岚'], ['凯霍', '凯岚'], ['北条', '北岚'], ['拜巴', '拜岚'],
  ['郭侃', '郭岚'], ['速白', '速岚'], ['曼古歹', '曼古营'], ['怯薛', '近卫'], ['回回炮', '配重炮'],
  ['猛火油柜', '烈焰柜'], ['札撒', '军令'], ['苏丹', '月轮'], ['巫祝', '祈福'], ['祈福祭坛', '祈愿工坊'],
  ['祭坛', '工坊'], ['诅咒', '守护'], ['祝佑', '守护'], ['祭司', '术士'], ['征服世界者', '全域守望者'],
  ['欧亚征服者', '大陆守望者'], ['草原雄主', '草原守望者'], ['征服', '守望'], ['帝国', '联盟'],
  // 武器/战斗/暴力
  ['弓箭', '光点'], ['弓手', '花灵'], ['重弓', '重星'], ['弓营', '花圃'], ['弓', '星'],
  ['箭矢', '光点'], ['箭', '光'], ['矢', '光'], ['射程', '范围'], ['射击', '发光'], ['射手', '花灵'], ['射', '发'],
  ['炮台', '灯台'], ['炮火', '灯光'], ['炮', '灯'], ['枪骑', '轻舟'], ['长枪', '长笛'], ['枪', '笛'],
  ['斧', '剪'], ['刀', '笔'], ['剑', '笔'], ['锤', '木'], ['槌', '木'], ['投石车', '风车'], ['投石', '风铃'],
  ['骑兵', '旅人'], ['骑', '旅'], ['兵营', '花圃'], ['兵种', '花灵'], ['兵', '灵'], ['军队', '伙伴'],
  ['军令', '星令'], ['军', '旅'], ['决战', '终章'], ['挑战', '探索'], ['战斗', '漫游'], ['战区', '区域'],
  ['战场', '场地'], ['开战', '开始'], ['攻防', '守护'], ['攻城槌', '风车'], ['攻城', '布置'], ['破城', '点亮'],
  ['攻击', '光能'], ['攻速', '手速'], ['攻', '能'],
  ['伤害', '能量'], ['受击', '发光'], ['击中', '碰到'], ['命中', '触到'], ['击退', '送回'], ['击破', '点亮'],
  ['击杀', '送回'], ['斩', '闪'], ['绝杀', '绽放'], ['击', '碰'],
  ['死亡', '散场'], ['阵亡', '退场'], ['殉爆', '绽放'], ['焦土', '暖地'], ['流血', '暖光'], ['血量', '能量'],
  ['残血', '低能量'], ['血条', '能量条'], ['血', '能量'], ['毒雾', '薄雾'], ['毒抗', '适应'], ['毒', '雾'],
  ['火药', '星光'], ['火焰', '霞光'], ['火', '光'], ['爆', '绽'], ['轰', '响'], ['炸', '开'], ['燃', '亮'], ['焚', '亮'], ['灼', '暖'],
  ['护盾', '光罩'], ['盾', '伞'], ['破甲', '轻装'], ['重甲', '厚衣'], ['甲', '衣'],
  ['城墙', '花墙'], ['城壁', '花墙'], ['围城', '环绕'], ['围', '环'], ['城', '村'],
  ['征召', '邀请'], ['征', '采'], ['猎', '寻'], ['恐惧', '迟疑'], ['嘲讽', '吸引'], ['绝命', '全力'],
  ['敌群', '风灵群'], ['诱敌', '引路'], ['敌军', '风灵'], ['敌人', '风灵'], ['敌', '风灵'],
  ['怪', '灵'], ['兽', '灵'], ['首领', '星灵'], ['Boss', '星灵'], ['禁卫', '灯灵'], ['骑士', '旅人'],
  ['王庭', '花园'], ['王', '灵'], ['帝', '灵'], ['狮王之谷', '花语谷'],
  // 地图/地名进一步泛化
  ['金帐王庭', '晨风谷地'], ['千塔之城', '风铃小镇'], ['藤江', '雾林'], ['藤林', '雾林'],
  ['黄金谷', '暖阳谷'], ['赤沙荒漠', '暖沙原'], ['雪脊山口', '雪松山口'], ['五河边境', '五河渡口'],
  ['孔雀绿洲', '青羽绿洲'], ['双鹰原', '白羽原'], ['长河草原', '长河草甸'], ['黑土平原', '丰土田野'],
  ['黑鹰原野', '风铃原野'], ['东溟风暴湾', '东溟风湾'],
  ['铁木', '花木'],
  // 免费无广告文案
  ['观看激励视频', '免费奖励'], ['观看激励', '今日免费'], ['激励视频', '免费奖励'], ['完整观看后', '领取后'],
  ['自愿观看', '自愿领取'], ['观看', '领取'], ['暂无广告', '暂不可用'], ['激励', '免费'], ['广告', '内容'],
];

function sanitizeText(text, isJs) {
  for (const k of idKeys) text = text.split(k).join(idMap[k]);
  for (const [a, b] of pairs) {
    text = text.split(a).join(b);
    if (isJs) {
      text = text.split(escU(a)).join(escU(b));
      text = text.split(escX(a)).join(escX(b));
    }
  }
  text = text.split('CHANG SHENG').join('STAR BELL').split('KHANATE ERA').join('FOUR SEASONS');
  return text;
}

function walk(dir) {
  const files = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) files.push(...walk(p)); else files.push(p);
  }
  return files;
}
for (const file of walk(out)) {
  const rel = path.relative(out, file).split(path.sep).join('/');
  if (rel === 'models/NOTES.md') { fs.rmSync(file); continue; }
  const ext = path.extname(file).toLowerCase();
  if (!['.js', '.json', '.html', '.css', '.txt', '.svg', '.md'].includes(ext)) continue;
  const raw = fs.readFileSync(file, 'utf8');
  fs.writeFileSync(file, sanitizeText(raw, ext === '.js'));
}

// ---- 3) 生成柔和抽象美术，替换所有人物/武器/战争图片 ----
execFileSync('python', [path.join(root, 'tools', 'publish', 'make_bilibili_toy_safe_art.py'), out], { cwd: root, stdio: 'inherit' });

// ---- 4) 校验 ----
const jsPath = path.join(out, 'assets', 'game.js');
const js = fs.readFileSync(jsPath, 'utf8');
const risky = ['TapRewardAd', 'createRewardedVideoAd', 'adUnitId', '长生天', '汗国', '铁木', '忽必', '旭烈', '拔都', '拖雷', '哲别', '北条', '拜巴', '郭侃', '征服', '帝国', '巫祝', '诅咒', '击杀', '斩杀', '绝杀', '阵亡', '死亡', '焦土', '攻城', '敌军', '敌人', '火药', '毒雾', '血量', '名将', '苍狼', '弓箭', '弓手', '骑兵', '士兵', 'Boss', '首领', '骑士', '城墙', '战斗', '开战', '决战', '挑战', '攻击', '伤害'];
const left = risky.filter((k) => js.includes(k) || js.includes(escU(k)) || js.includes(escX(k)));
console.log('bilibili-toy risky strings left:', JSON.stringify(left));
const leftoverAd = ['激励', '观看', '视频', '广告', 'TapRewardAd', 'createRewardedVideoAd', 'adUnitId'].filter((k) => js.includes(k) || js.includes(escU(k)) || js.includes(escX(k)));
console.log('bilibili-toy ads wording/SDK left:', JSON.stringify(leftoverAd));
if (leftoverAd.some((k) => ['TapRewardAd', 'createRewardedVideoAd', 'adUnitId'].includes(k))) throw new Error('B站 Toy 包仍含广告 SDK 代码: ' + leftoverAd.join(','));
if (left.length) throw new Error('B站 Toy 包仍含敏感词: ' + left.join(','));
if (fs.existsSync(path.join(out, 'models'))) throw new Error('B站 Toy 包不应包含 models 目录');

let size = 0, count = 0;
const walkSize = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walkSize(p); else { size += fs.statSync(p).size; count++; } } };
walkSize(out);
console.log(`bilibili-toy built: ${count} files, ${size} B (${(size / 1048576).toFixed(2)} MiB) -> ${out}`);
