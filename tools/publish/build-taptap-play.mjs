// 构建 TapTap Play 适配包：node publish/tools/build-taptap-play.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
// 单独以 taptap-play 目标构建：广告适配器替换为存根，确保社区版包内不含任何广告 SDK 代码
const gameDir = path.join(root, 'game');
execFileSync('node', [path.join(gameDir, 'build.mjs'), '--target=taptap-play', '--skip-assets'], { cwd: gameDir, stdio: 'inherit' });
const src = path.join(root, 'game', 'dist', 'taptap-play-build');
const out = path.join(root, 'publish', 'taptap-play');
const mat = path.join(root, 'publish', 'materials');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'locales'), { recursive: true });

fs.cpSync(src, out, { recursive: true });
fs.copyFileSync(path.join(root, 'publish', 'tools', 'taptap-host-bridge.js'), path.join(out, 'tap-host-bridge.js'));
fs.copyFileSync(path.join(mat, 'cover-600x800.webp'), path.join(out, 'cover.webp'));

let html = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
const inject = `<style id="tap-play-safe">
:root{--tap-t:0px;--tap-b:0px;--tap-r:0px;--tap-l:0px}
#app{padding-top:var(--tap-t);padding-bottom:var(--tap-b);padding-left:var(--tap-l);padding-right:var(--tap-r);box-sizing:border-box}
.screen{padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}
</style>
<script src="./tap-host-bridge.js"></script>
`;
html = html.replace(/\s*<link rel="manifest"[^>]*>/g, '');
html = html.replace('</head>', inject + '</head>');
fs.writeFileSync(path.join(out, 'index.html'), html);

const game = {
  title: '长生天之弓：汗国纪元',
  slug: 'changsheng-khanate',
  desc: '竖屏9:16策略塔防：20个舆图节点、9类兵种塔与13位名将，转职羁绊与Boss。离线免费。',
  category: 'strategy',
  tags: ['塔防', '策略', '养成', '单机'],
  howto: [
    '选节点进入战斗，点底部兵种卡片再点地图基座建塔',
    '点已建塔可升级、Lv4选转职分支或花差价重修',
    '名将自动驻守，点英雄头像放大招；顶栏可暂停或调速',
    '提前开波得额外金币，用羁绊、天气与地形守住大帐',
  ],
  hint: '选卡建塔 · 转职进阶 · 名将驻守 · 守住大帐',
  inputs: ['tap', 'mouse'],
  platforms: ['mobile', 'desktop'],
  orientation: 'portrait',
  cover: 'cover.webp',
  poster: '#2E1E13',
  mark: '🏹',
  ai: false,
  devModel: 'undisclosed',
};
fs.writeFileSync(path.join(out, 'game.json'), JSON.stringify(game, null, 2) + '\n');

const descZh = game.desc;
const descEn = 'A portrait 9:16 strategy tower-defense game: deploy 9 tower types and 13 heroes across 20 campaign nodes, with branches, synergies, weather and multi-phase bosses. Offline single-player, free to play.';
const howtoEn = [
  'Pick a node on the map, tap a unit card at the bottom then tap a base to build',
  'Tap a built tower to upgrade, choose one of two branches at Lv4, or respec',
  'Heroes garrison towers automatically; tap a hero portrait to cast their ultimate',
  'Start waves early for bonus gold and defend the camp with 20 HP',
];
const meta = {
  'zh-CN': { title: game.title, desc: descZh, howto: game.howto, hint: game.hint, tags: game.tags },
  'zh-TW': { title: '長生天之弓：汗國紀元', desc: '直屏 9:16 策略塔防：在 20 個輿圖節點部署 9 類兵種塔與 13 位名將，轉職、羈絆、天氣與 Boss 機制層層展開。離線單機，免費遊玩。', howto: game.howto, hint: '選卡建塔 · 轉職進階 · 名將駐守 · 守住大帳', tags: ['塔防', '策略', '養成', '3D', '單機'] },
  en: { title: 'Changsheng: Khanate Era', desc: descEn, howto: howtoEn, hint: 'Build towers, unlock branches, garrison heroes', tags: ['Tower Defense', 'Strategy', '3D', 'Offline'] },
  ja: { title: '長生天の弓：ハン国紀元', desc: '縦画面9:16の戦略タワーディフェンス。20の拠点に9種の塔と13人の武将を配置し、転職・絆・天候・ボスの機制を攻略。オフライン単機、無料。', hint: 'カードを選んで塔を建て、転職と武将で守り抜け' },
  ko: { title: '창생천의 활: 칸국 기원', desc: '세로 9:16 전략 타워 디펜스. 20개 거점에 9종 타워와 13명 장수를 배치하고 전직·결속·날씨·보스 기믹을 공략하세요. 오프라인 싱글, 무료.', hint: '카드 선택 → 거점 건설 → 전직과 장수로 방어' },
  es: { title: 'Changsheng: Era Kanata', desc: 'Defensa de torres estratégica en vertical 9:16: despliega 9 tipos de torre y 13 héroes en 20 nodos, con ramas, sinergias, clima y jefes. Un jugador offline, gratis.', hint: 'Elige carta, construye y mejora torres' },
  fr: { title: 'Changsheng : Ère du Khanat', desc: 'Tower defense stratégique vertical 9:16 : déployez 9 types de tours et 13 héros sur 20 nœuds, avec branches, synergies, météo et boss. Hors ligne, solo, gratuit.', hint: 'Choisissez une carte, bâtissez et améliorez' },
  de: { title: 'Changsheng: Khanat-Ära', desc: 'Vertikales 9:16-Strategie-Tower-Defense: 9 Turmtypen und 13 Helden auf 20 Knoten, mit Zweigen, Synergien, Wetter und Bossen. Offline-Solo, kostenlos.', hint: 'Karte wählen, Türme bauen und aufwerten' },
  'pt-BR': { title: 'Changsheng: Era do Cã', desc: 'Tower defense estratégico vertical 9:16: implante 9 tipos de torre e 13 heróis em 20 nós, com ramificações, sinergias, clima e chefes. Offline, grátis.', hint: 'Escolha a carta, construa e melhore' },
  ru: { title: 'Чаншэн: Эра ханства', desc: 'Вертикальная стратегическая tower defense 9:16: 9 типов башен и 13 героев на 20 узлах, ветки развития, синергии, погода и боссы. Офлайн, бесплатно.', hint: 'Выберите карту, постройте и улучшите башни' },
  id: { title: 'Changsheng: Era Khanate', desc: 'Tower defense strategis vertikal 9:16: 9 jenis menara dan 13 pahlawan di 20 node, dengan cabang, sinergi, cuaca, dan bos. Offline, gratis.', hint: 'Pilih kartu, bangun, dan tingkatkan menara' },
  th: { title: 'Chang Sheng: ยุคคานาเตะ', desc: 'เกมป้องกันหอคอยแนวตั้ง 9:16 วางหอคอย 9 ประเภทและฮีโร่ 13 คนบน 20 ด่าน พร้อมสายอัปเกรด ซินเนอร์จี สภาพอากาศ และบอส ออฟไลน์ เล่นฟรี', hint: 'เลือกการ์ด สร้างและอัปเกรดหอคอย' },
  vi: { title: 'Changsheng: Kỷ nguyên Hãn quốc', desc: 'Tháp phòng thủ chiến thuật dọc 9:16: triển khai 9 loại tháp và 13 tướng trên 20 nút, có nhánh nâng cấp, cộng hưởng, thời tiết và boss. Ngoại tuyến, miễn phí.', hint: 'Chọn thẻ, xây và nâng cấp tháp' },
  ar: { title: 'تشانغ شنغ: عصر الخانات', desc: 'لعبة دفاع أبراج استراتيجية عمودية 9:16: انشر 9 أنواع من الأبراج و13 بطلاً على 20 عقدة، مع فروع وتعاون وطقس وزعماء. دون اتصال ومجانية.', hint: 'اختر البطاقة وابنِ الأبراج وطوّرها' },
};
for (const [lang, m] of Object.entries(meta)) {
  const pack = {
    _meta: { title: m.title, desc: m.desc, ...(m.howto ? { howto: m.howto } : {}), hint: m.hint, ...(m.tags ? { tags: m.tags } : {}) },
  };
  fs.writeFileSync(path.join(out, 'locales', `${lang}.json`), JSON.stringify(pack, null, 2) + '\n');
}


// TapTap Play 开放作品要求全程免费无广告：把包内“激励视频/本地模拟”文案适配为每日免费奖励（不改主 dist）
{
  const jsPath = path.join(out, 'assets', 'game.js');
  let js = fs.readFileSync(jsPath, 'utf8');
  const esc = (t) => Array.from(t).map((ch) => ch.charCodeAt(0) > 127 ? '\\u' + ch.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0') : ch).join('');
  const pairs = [
    ['观看激励视频', '免费奖励'],
    ['观看激励', '今日免费'],
    ['激励视频', '免费奖励'],
    ['完整观看后', '领取后'],
    ['自愿观看', '自愿领取'],
    ['观看', '领取'],
    ['暂无广告', '暂不可用'],
    ['激励', '免费'],
    ['广告', '内容'],
  ];
  for (const [a, b] of pairs) js = js.split(esc(a)).join(esc(b));
  fs.writeFileSync(jsPath, js);
  const left = ['激励', '观看', '视频', '广告'].filter((k) => js.includes(esc(k)));
  console.log('taptap-play js monetization wording left:', JSON.stringify(left));
}

let size = 0, count = 0;
const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else { size += fs.statSync(p).size; count++; } } };
walk(out);
console.log(`taptap-play built: ${count} files, ${size} B (${(size / 1048576).toFixed(2)} MiB) -> ${out}`);
