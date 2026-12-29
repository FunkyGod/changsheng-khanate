import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {launchBrowser,newMobilePage,MOBILE_VIEWPORTS,waitForAppReady,screenshot} from '../e2e/lib/harness.mjs';
import {startStaticServer,findArtifactRoot} from '../scripts/lib/static-server.mjs';
const root=findArtifactRoot(process.env.QA_ARTIFACT_ROOT),label=process.env.QA_LABEL||'snapshot';
const hash=()=>crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'assets/game.js'))).digest('hex');
const report={root,hashBefore:hash(),timestamp:new Date().toISOString(),cases:[]};
const b=await launchBrowser(),s=await startStaticServer(root);
try{
  for(const node of [13,18,19]){
    const {context,page,diag}=await newMobilePage(b,MOBILE_VIEWPORTS[1],{origin:s.url,blockExternal:true});
    try{
      await page.goto(s.url+'/?reset=1');await waitForAppReady(page);
      const probe=await page.evaluate(node=>{
        const t=window.__gameTest;let stage='entry';
        try{
          t.startBattle(node,{seed:711});t.setPaused(true);
          if(node===13){stage='ice-freeze';t.advance(14.1);t.app.renderer.render(performance.now(),0)}
          return {node,ok:true,time:t.app.engine.time,iceFrozen:t.app.engine.iceFrozen};
        }catch(err){return {node,ok:false,stage,error:String(err.stack||err)}}
      },node);
      await page.waitForTimeout(250);
      report.cases.push({...probe,screenshot:await screenshot(page,'tests/screenshots/round3_repros',label+'_N'+node),pageErrors:diag.pageErrors});
    }finally{await context.close()}
  }
  const {context,page}=await newMobilePage(b,MOBILE_VIEWPORTS[0],{origin:s.url,blockExternal:true});
  try{
    await page.goto(s.url+'/?reset=1&screen=map');await waitForAppReady(page);
    const taps=[];
    for(let n=16;n<=20;n++){
      try{await page.locator(`.map-node[data-node="${n}"]`).tap({timeout:2000});taps.push({node:n,ok:true,detail:(await page.locator('#node-detail').innerText()).slice(0,65)})}
      catch(e){taps.push({node:n,ok:false,error:e.message.slice(0,1600)})}
    }
    report.map360={taps,screenshot:await screenshot(page,'tests/screenshots/round3_repros',label+'_map360_scrolled')};
    const client=await context.newCDPSession(page);
    const before=await page.locator('.map-scroll').evaluate(el=>el.scrollTop);
    await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:335,y:425}]});
    for(let i=1;i<=10;i++)await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:335,y:425-27*i}]});
    await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await page.waitForTimeout(250);
    report.map360.swipe={before,after:await page.locator('.map-scroll').evaluate(el=>el.scrollTop)};
    report.map360.afterSwipe=[];
    for(let n=16;n<=20;n++)try{await page.locator(`.map-node[data-node="${n}"]`).tap({timeout:1000});report.map360.afterSwipe.push({node:n,ok:true})}catch(err){report.map360.afterSwipe.push({node:n,ok:false})}
    await page.goto(s.url+'/?reset=1');await waitForAppReady(page);
    report.heroAndSummon=await page.evaluate(()=>{
      const t=window.__gameTest;t.startBattle(4,{});t.setPaused(true);const e=t.app.engine,r=t.app.renderer;e.prepRemain=999;
      const sl=e.slots.find(s=>s.type!=='B');t.placeTower('goldenhorde_barracks',sl.x,sl.y,6,'A');
      e.advance(1);
      const sum=e.summons[0];if(!sum)return {error:'no summon'};
      for(let i=0;i<5;i++){const en=e.spawnEnemy('enemy_xiliao_foot',{progress:sum.progress+i*.1,speedMult:.001});en.hp=en.maxHp=1e6}
      const seq=e.events.at(-1)?.seq||0;
      e.advance(3);r.consumeEvents();
      const summonHits=e.events.filter(ev=>ev.seq>seq&&ev.type==='hit').length;
      const hero=e.heroes[0];if(hero)hero.cd=0;
      e.phase='combat';
      const cast=hero?t.castUlt(hero.heroId):false;r.consumeEvents();
      return {summons:e.summons.length,summonHits,hero:hero?.heroId,cast,kinds:[...new Set(r.effects.map(f=>f.kind))],numbers:r.numbers.length,banner:r.banner?.text};
    });
    await page.waitForTimeout(100);
    report.heroScreenshot=await screenshot(page,'tests/screenshots/round3_repros',label+'_hero_summon');
  }finally{await context.close()}
}finally{await b.close();await s.close()}
report.hashAfter=hash();report.stable=report.hashAfter===report.hashBefore;
fs.writeFileSync(`tests/reports/audit_repros_${label}.json`,JSON.stringify(report,null,2));
console.log(JSON.stringify(report,null,2));
process.exitCode=!report.stable||report.cases.some(c=>!c.ok)||report.map360.afterSwipe.some(t=>!t.ok)?1:0;
