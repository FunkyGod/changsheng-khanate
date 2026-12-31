// OLD BUILD BASELINE ONLY. No force-build, addGold, jump, advance, forced result,
// state edits, settings injection, or old-player save is used in this capture.
import fs from 'node:fs';import path from 'node:path';import {spawnSync} from 'node:child_process';
import {ROOT,VIEWPORTS,treeManifest,openBrowser,isolatedContext,startStaticServer,legacyRead,touch,dismissCoach,legacyCell} from './lib/session.mjs';
const source=path.resolve(process.argv[2]||'dist/web');
if(!fs.existsSync(path.join(source,'index.html')))throw Error('Legacy build missing; no fallback to another version');
const original=treeManifest(source),run=path.join(ROOT,'baseline',new Date().toISOString().replaceAll(':','-').slice(0,19)+'_'+original.sha256.slice(0,10));
fs.mkdirSync(run,{recursive:true});const snapshot=path.join(run,'artifact');fs.cpSync(source,snapshot,{recursive:true});
const protectedFiles=['dist/xiaohongshu/changsheng_khanate_xiaohongshu.zip','dist/taptap/changsheng_khanate_taptap.zip','dist/douyin/changsheng_khanate_douyin.zip'];
const before=protectedFiles.filter(f=>fs.existsSync(f)).map(f=>({path:f,...treeManifest(path.dirname(f)).files.find(x=>x.path===path.basename(f))}));
if(original.sha256!==treeManifest(snapshot).sha256||original.sha256!==treeManifest(source).sha256)throw Error('Build changed while snapshotting');
const report={kind:'legacy-baseline',isNewVersion:false,timestamp:new Date().toISOString(),source,snapshot,build:original,gitBefore:spawnSync('git',['status','--short'],{encoding:'utf8'}).stdout,profiles:'ephemeral browser contexts on unique localhost port; no user browser profile',browser:'',viewports:[],runs:[],limitations:['Browser mobile emulation + software GPU, not Android/iOS hardware','Silent browser recording; audio not assessed','N1 has no Boss; no fabricated Boss demonstration','No claim of new-version acceptance']};
const browser=await openBrowser(),server=await startStaticServer(snapshot,{port:0,spaFallback:false});report.browser=browser.version();report.origin=server.url;
async function shot(page,name){const file=path.join(run,name+'.png');await page.screenshot({path:file});return path.relative(ROOT,file).replaceAll('\\','/')}
async function action(page,log,name,fn){const before=await legacyRead(page);const item={name,at:new Date().toISOString(),before};try{await fn();item.after=await legacyRead(page);item.status='observed'}catch(error){item.status='interaction-failed';item.error=String(error.stack||error)}log.actions.push(item);return item;}
async function enter(page){await page.goto(server.url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!!window.__gameTest,null,{timeout:15000});await touch(page,'[data-action="nav-map"]');await touch(page,'.map-node[data-node="1"]');await touch(page,'[data-action="enter-battle"]');await dismissCoach(page);}
async function trace(page){
  await page.evaluate(()=>{
    window.__qaObserver={events:[],samples:[],last:0,engine:null,battle:0};
    window.__qaObserverTimer=setInterval(()=>{const q=window.__qaObserver,e=window.__gameTest?.app?.engine;if(!e)return;if(q.engine!==e){q.engine=e;q.last=0;q.battle++}
      for(const ev of e.events||[])if(ev.seq>q.last){q.last=ev.seq;q.events.push({...ev,observedWallMs:performance.now(),observedLogicTime:e.time,battle:q.battle})}
      if(q.samples.length<6000)q.samples.push({wallMs:performance.now(),logicTime:e.time,wave:e.wave,hp:e.tentHp,gold:e.gold,enemies:e.enemies.filter(x=>x.alive).slice(0,12).map(x=>({uid:x.uid,x:x.x,y:x.y,progress:x.progress,hp:x.hp})),paused:e.paused});
    },100);
  });
}
async function exportTrace(page){return page.evaluate(()=>{const q=window.__qaObserver;clearInterval(window.__qaObserverTimer);return {events:q.events,samples:q.samples}})}
try{
  for(const viewport of VIEWPORTS){
    const s=await isolatedContext(browser,server.url,viewport);const p=s.page,name=viewport.width+'x'+viewport.height;
    try{
      await p.goto(server.url);await p.waitForFunction(()=>!!window.__gameTest);await p.waitForTimeout(350);
      const images={home:await shot(p,'home_'+name)};await touch(p,'[data-action="nav-map"]');images.map=await shot(p,'map_'+name);await touch(p,'[data-action="enter-battle"]');images.empty=await shot(p,'empty_'+name);
      const geometry=await p.evaluate(()=>{const r=window.__gameTest.app.renderer,c=document.querySelector('#battle-stage').getBoundingClientRect();const pts=[[0,0],[16,0],[16,9],[0,9]].map(([x,z])=>r.project(x,0,z));const minY=Math.min(...pts.map(p=>p.y)),maxY=Math.max(...pts.map(p=>p.y));return {viewport:{w:innerWidth,h:innerHeight},stage:{x:c.x,y:c.y,w:c.width,h:c.height},boardGround:{height:maxY-minY,viewportHeightFraction:(maxY-minY)/innerHeight,stageHeightFraction:(maxY-minY)/c.height},slots:window.__gameTest.app.engine.slots,initialGold:window.__gameTest.app.engine.gold}});
      report.viewports.push({viewport,images,geometry,diagnostics:s.diagnostics});
    }finally{await s.context.close()}
  }
  for(const scenario of ['novice','no_build_failure']){
    const s=await isolatedContext(browser,server.url,VIEWPORTS[1],path.join(run,'videos'));
    const p=s.page,video=p.video();const log={scenario,actions:[],screenshots:{},diagnostics:s.diagnostics};
    try{
      await enter(p);await trace(p);log.start=await legacyRead(p);log.screenshots.empty=await shot(p,scenario+'_start');
      const layout=await p.evaluate(()=>{const e=window.__gameTest.app.engine;return {slots:e.slots.filter(s=>s.type!=='B'),road:e.getRoute(0,false,false).route}});
      const first=layout.slots[0],second=layout.slots[Math.min(3,layout.slots.length-1)];
      if(scenario==='novice'){
        await action(p,log,'select then cancel by tapping same build card',async()=>{await touch(p,'[data-action="select-build"][data-def="kesig_archer"]');await touch(p,'[data-action="select-build"][data-def="kesig_archer"]')});
        await action(p,log,'attempt road placement with normal funds',async()=>{await touch(p,'[data-action="select-build"][data-def="kesig_archer"]');await legacyCell(p,...layout.road[2]);});
        await action(p,log,'build first archer',async()=>{await legacyCell(p,first.x,first.y);await dismissCoach(p)});
        await action(p,log,'upgrade first archer with earned starting budget',async()=>{await legacyCell(p,first.x,first.y);await dismissCoach(p);await touch(p,'[data-action="b-upgrade"]');await dismissCoach(p)});
        await action(p,log,'sell first tower and observe refund',async()=>{await touch(p,'[data-action="b-sell"]');await dismissCoach(p)});
        await action(p,log,'rebuild archer',async()=>{await touch(p,'[data-action="select-build"][data-def="kesig_archer"]');await legacyCell(p,first.x,first.y);await dismissCoach(p)});
        await action(p,log,'choose second archer instead of unaffordable siege',async()=>{await touch(p,'[data-action="select-build"][data-def="kesig_archer"]');await legacyCell(p,second.x,second.y);await dismissCoach(p)});
        log.screenshots.built=await shot(p,'novice_built');
      }
      await action(p,log,'set 1x using speed button',async()=>{for(let i=0;i<3&&(await legacyRead(p)).speed!==1;i++)await touch(p,'[data-action="b-speed"]')});
      await action(p,log,'start first wave',()=>touch(p,'[data-action="b-start-wave"]'));
      await p.waitForTimeout(6500);await dismissCoach(p);log.screenshots.firstAttack=await shot(p,scenario+'_first_attack');
      await action(p,log,'pause through HUD',()=>touch(p,'[data-action="battle-pause"]'));const frozenBefore=await legacyRead(p);await p.waitForTimeout(700);log.pauseSample={before:frozenBefore,after:await legacyRead(p)};
      await action(p,log,'resume through pause panel',()=>touch(p,'[data-action="pause-resume"]'));
      await action(p,log,'switch to 3x through HUD',async()=>{while((await legacyRead(p)).speed!==3)await touch(p,'[data-action="b-speed"]')});
      const deadline=Date.now()+(scenario==='novice'?210000:75000);let upgradedWave=-1,shotWave=-1;
      while(Date.now()<deadline){
        const state=await legacyRead(p);if(state.finished)break;await dismissCoach(p);
        if(state.phase==='prep')await action(p,log,'start next wave '+(state.wave+1),()=>touch(p,'[data-action="b-start-wave"]'));
        if(scenario==='novice'&&state.gold>=85&&upgradedWave!==state.wave){
          const tower=state.towers.find(t=>t.level===1);
          if(tower){await action(p,log,'spend kill income on Lv2 '+tower.uid,async()=>{await legacyCell(p,tower.x,tower.y);await dismissCoach(p);await touch(p,'[data-action="b-upgrade"]');await touch(p,'[data-action="b-close-panel"]')});upgradedWave=state.wave;}
        }
        if(state.wave>1&&shotWave!==state.wave){log.screenshots['wave'+state.wave]=await shot(p,scenario+'_wave'+state.wave);shotWave=state.wave;}
        await p.waitForTimeout(900);
      }
      log.end=await legacyRead(p);log.screenshots.result=await shot(p,scenario+'_end');log.trace=await exportTrace(p);
      log.saveBeforeReload=await p.evaluate(()=>Object.fromEntries(Object.keys(localStorage).map(k=>[k,localStorage.getItem(k)])));
      if(log.end.finished&&log.end.result?.reason==='defeat')await action(p,log,'restart after real defeat',()=>touch(p,'[data-action="result-retry"]'));
      await action(p,log,'reload and inspect saved state',async()=>{await p.reload();await p.waitForFunction(()=>!!window.__gameTest);await p.waitForTimeout(300)});
      log.saveAfterReload=await p.evaluate(()=>Object.fromEntries(Object.keys(localStorage).map(k=>[k,localStorage.getItem(k)])));
      log.screenshots.reloaded=await shot(p,scenario+'_reloaded');
    }catch(error){log.error=String(error.stack||error)}
    finally{await s.context.close();if(video){const file=path.join(run,scenario+'.webm');await video.saveAs(file);log.video=path.relative(ROOT,file).replaceAll('\\','/')}report.runs.push(log);fs.writeFileSync(path.join(run,scenario+'.json'),JSON.stringify(log,null,2));}
  }
}finally{await browser.close();await server.close()}
report.protection={sourceBefore:original.sha256,sourceAfter:treeManifest(source).sha256,packagesBefore:before,packagesAfter:protectedFiles.filter(f=>fs.existsSync(f)).map(f=>({path:f,...treeManifest(path.dirname(f)).files.find(x=>x.path===path.basename(f))}))};
fs.writeFileSync(path.join(run,'baseline.json'),JSON.stringify(report,null,2));fs.writeFileSync(path.join(ROOT,'baseline_latest.json'),JSON.stringify({kind:'legacy-baseline',run:path.relative(ROOT,run).replaceAll('\\','/'),report:path.relative(ROOT,path.join(run,'baseline.json')).replaceAll('\\','/'),isNewVersion:false},null,2));
console.log(JSON.stringify({run,sha256:original.sha256,browser:report.browser,runs:report.runs.map(r=>({scenario:r.scenario,error:r.error,end:r.end,video:r.video})),sourceUnchanged:report.protection.sourceBefore===report.protection.sourceAfter},null,2));
