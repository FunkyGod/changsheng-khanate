import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
const errs=[]; page.on('pageerror',e=>errs.push(e.message+'\n'+(e.stack||'').split('\n').slice(0,4).join('\n'))); page.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await page.goto('http://localhost:5177/?reset=1', { waitUntil: 'load' }); await page.waitForTimeout(400);
const out = {};
// Coach tips sequence on N2-like? Use N2 (double spawn? N2 map_steppe single); use N8 (west asia double) and N2 synergy separately
const coach = await page.evaluate(async () => {
  const T=window.__gameTest; const s=T.state; s.territory.N1={stars:3}; s.territory.N2={stars:3}; s.territory.N3={stars:3}; s.territory.N4={stars:3}; s.territory.N5={stars:3}; s.territory.N6={stars:3}; s.territory.N7={stars:3};
  T.startBattle(8, { speed: 1, gold: 9999 });
  const e=T.app.engine; e.meta.factionUnlocked={yuan:true,chagatai:true,ilkhan:true,goldenhorde:true,special:true}; e.meta.chagataiUnlocked=true; e.meta.ilkhanUnlocked=true; e.gold=9999; e.prepRemain=999;
  const bar=document.querySelector('#coach-bar');
  const seenKeys=[]; const snap=()=> (bar && !bar.classList.contains('hidden')) ? bar.innerText.replace(/\n/g,' ') : null;
  await new Promise(r=>setTimeout(r,200)); seenKeys.push(snap());
  const sl=e.slots.find(x=>x.type==='T'||x.type==='H'); T.placeTower('kesig_archer', sl.x, sl.y, 1, null); await new Promise(r=>setTimeout(r,250)); seenKeys.push(snap());
  for(let i=0;i<5;i++){ document.querySelector('[data-action="coach-ok"]')?.click(); await new Promise(r=>setTimeout(r,220)); seenKeys.push(snap()); }
  return { seenKeys, coachSeen: Object.keys(s.tutorial.seen||{}) };
});
out.coach = coach;
// Wave preview & S pulse
const preview = await page.evaluate(async () => {
  const T=window.__gameTest; T.startBattle(4, { speed: 1, gold: 999 }); const e=T.app.engine; e.prepRemain=1.5; e.prepRemain=999; // stop auto? set high? preview only when <=2; set 1.5 and keep paused true so timer frozen
  e.phase='prep'; e.prepRemain=1.5; e.paused=true;
  const r=T.app.renderer; r.render(1000, 1/60);
  const hasPreview = r._previewCache && Object.keys(r._previewCache).length>0;
  return { previewUrls: Object.keys(r._previewCache||{}) };
});
out.preview = preview;
// Boss hints <=2
const boss = await page.evaluate(async () => {
  const T=window.__gameTest; T.startBattle(20, { speed: 1 }); const e=T.app.engine; e.phase='combat';
  // spawn baibars via final wave? direct spawn
  const b=e.spawnEnemy('boss_baibars',{boss:true,silent:true}); e.startBaibarsRetreat(b); b.phase=2; e.pushEvent({type:'bossPhase',boss:'boss_baibars',phase:2,x:b.x,y:b.y});
  b.chargeStarted=true; b.charging=true; b.phase=3; e.pushEvent({type:'bossPhase',boss:'boss_baibars',phase:3,charge:true,x:b.x,y:b.y});
  const r=T.app.renderer; r.consumeEvents();
  const hints = [];
  if (r.bossHint) hints.push(r.bossHint.text + '|' + r.bossHint.sub);
  r.bossHint = null;
  e.pushEvent({type:'bossSkill',boss:'boss_baibars',name:'禁卫鼓舞',x:b.x,y:b.y}); r.consumeEvents();
  return { count: r.bossHintCount, hints, skillBanner: r.banner && r.banner.text };
});
out.boss = boss;
// elite banner
const elite = await page.evaluate(() => {
  const T=window.__gameTest; T.startBattle(7,{speed:1}); const e=T.app.engine; const r=T.app.renderer;
  e.phase='combat'; e.spawnEnemy('enemy_delhi_elephant',{progress:2}); r.consumeEvents();
  return { banner: r.banner && r.banner.text, sub: r.banner && r.banner.sub };
});
out.elite = elite;
out.errs = errs.slice(0,8);
console.log(JSON.stringify(out, null, 1));
await browser.close();
