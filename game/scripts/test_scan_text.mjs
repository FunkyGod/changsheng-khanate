import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
const logs = []; page.on('pageerror', e => logs.push('ERR ' + e.message));
await page.goto('http://localhost:5177/?reset=1', { waitUntil: 'load' });
await page.waitForTimeout(500);
let allText = '';
const grab = async () => { allText += '\n' + await page.evaluate(() => document.body.innerText); };
await grab();
const modalBtns = ['open-recruit','open-heroes','open-tech','open-prestige','open-idle','open-daily','open-codex','open-settings','open-endless'];
for (const b of modalBtns) {
  const loc = page.locator(`[data-action="${b}"]`).first();
  if (await loc.count()) { await loc.click(); await page.waitForTimeout(200); await grab(); await page.locator('.modal-close').first().click(); await page.waitForTimeout(100); }
}
await page.locator('[data-action="nav-map"]').first().click(); await page.waitForTimeout(200); await grab();
for (const n of [1,4,10,18,20]) { await page.locator(`.map-node[data-node="${n}"]`).click(); await page.waitForTimeout(100); await grab(); }
// codex tabs details
await page.locator('[data-action="nav-home"]').first().click(); await page.waitForTimeout(150);
await page.locator('[data-action="open-codex"]').first().click(); await page.waitForTimeout(150);
for (const tab of ['towers','heroes','enemies','bosses']) { await page.locator(`[data-action="codex-tab"][data-tab="${tab}"]`).click(); await page.waitForTimeout(120); await grab(); }
await page.locator('.modal-close').click();
const badPatterns = [/enemy_/g,/boss_/g,/hero_/g,/kesig_/g,/chagatai_/g,/ilkhan_/g,/goldenhorde_/g,/map_/g,/syn_/g,/node_\d+/g,/N[0-9]{1,2}\b/g,/\bN[0-9]\b/g,/屠城/g,/灭族/g,/斩首/g,/焚城/g,/神风/g,/元寇/g,/倭寇/g,/十字军/g,/哈里发/g,/圣殿/g,/马穆鲁克/g,/掠夺/g,/洗劫/g,/附庸/g,/臣服/g,/岁贡/g,/成吉思汗/g,/速不台/g,/旭烈兀/g,/忽必烈/g,/拔都/g,/察合台/g,/拖雷/g,/郭侃/g,/哲别/g,/者勒蔑/g,/木华黎/g,/兀良合台/g,/扎兰丁/g,/巴格达/g,/撒马尔罕/g,/印度河/g,/蒂萨河/g,/艾因贾鲁/g,/拜巴尔斯/g,/北条/g,/陈兴道/g,/凯霍斯鲁/g];
const hits = {};
for (const p of badPatterns) { const m = allText.match(p); if (m) hits[p.toString()] = [...new Set(m)].slice(0,6); }
console.log('total chars', allText.length);
console.log('hits:', JSON.stringify(hits, null, 1));
// list unique internal-ish tokens
const tokens = allText.match(/[a-z]{3,}_[a-z_]+/g) || [];
console.log('latin snake tokens:', [...new Set(tokens)].slice(0,30));
console.log('page errors', logs);
await browser.close();
