#!/usr/bin/env node
// Read-only probes: isolated artifact, real GLB decoding, projected scene bounds,
// real attack events and separately labelled synthetic renderer stress tests.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {MOBILE_VIEWPORTS, launchBrowser, newMobilePage, waitForAppReady, screenshot} from '../e2e/lib/harness.mjs';
import {startStaticServer, findArtifactRoot} from '../scripts/lib/static-server.mjs';
const root=findArtifactRoot(process.env.QA_ARTIFACT_ROOT);
const out='tests/reports/audit_scene_fx.json', shots='tests/screenshots/round3_scene_fx';
const report={timestamp:new Date().toISOString(),root,hash:crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'assets/game.js'))).digest('hex'),maps:[],models:[],attacks:[],perf:[],stress:[],failures:[]};
const cfg=JSON.parse(fs.readFileSync('data/game_balance_config.json','utf8'));
const browser=await launchBrowser(), server=await startStaticServer(root);
const origin=server.url;
const session=await newMobilePage(browser,MOBILE_VIEWPORTS[1],{origin,blockExternal:true});
const {page,diag}=session;
const pause=ms=>page.waitForTimeout(ms);
try {
  await page.goto(origin+'/?reset=1'); await waitForAppReady(page);
  // Separate fresh loads reproduce exceptions without leaking failure into later maps.
  for(const map of cfg.maps){
    const node=cfg.nodes.find(n=>n.map===map.id).id;
    await page.goto(origin+'/?reset=1'); await waitForAppReady(page);
    const item=await page.evaluate(({node,map})=>{
      const t=window.__gameTest;
      try{
        t.startBattle(node,{seed:123}); t.setPaused(true); t.addGold(99999);
        const e=t.app.engine,r=t.app.renderer;
        let n=0;for(const sl of e.slots.filter(s=>s.type!=='B').slice(0,5))t.placeTower(n++%2?'siege_trebuchet':'kesig_archer',sl.x,sl.y,3);
        const route=e.getRoute(0,false,false);
        for(let i=0;i<4;i++)e.spawnEnemy('enemy_steppe_scout',{progress:3+i*2});
        return {map:map.id,node,entered:true,routeLength:route?.len,slots:e.slots.length,canvas:{w:r.W,h:r.H}};
      }catch(error){return {map:map.id,node,entered:false,error:String(error.stack||error)}}
    },{node,map});
    await pause(500);
    item.initialScreenshot=await screenshot(page,shots,map.id+'_initial');
    if(item.entered){
      item.environmentProbe=await page.evaluate(()=>{
        const t=window.__gameTest,e=t.app.engine,r=t.app.renderer;
        const seq=e.events.at(-1)?.seq||0;
        e.enemies=[];e.heroes=[]; e.prepRemain=999;
        // Keep battle in prep for 36 logic seconds so every timed mechanism has a chance.
        t.advance(36);r.consumeEvents();
        let drawError=null;try{r.render(performance.now(),0)}catch(err){drawError=String(err.stack||err)}
        return {time:e.time,events:e.events.filter(ev=>ev.seq>seq&&ev.type==='env'),iceFrozen:e.iceFrozen,sandActive:e.time<e.sandActiveUntil,drawError};
      });
      item.environmentScreenshot=await screenshot(page,shots,map.id+'_environment');
    }
    report.maps.push(item);
  }
  // Decode every manifest entry with the product's actual GLTFLoader.
  await page.goto(origin+'/?reset=1');await waitForAppReady(page);
  await page.evaluate(()=>{const t=window.__gameTest;t.startBattle(4,{});t.setPaused(true)});await pause(500);
  report.models=await page.evaluate(async()=>{
    const m=window.__gameTest.app.renderer.glb;
    for(let i=0;i<50&&!m.ready;i++)await new Promise(r=>setTimeout(r,50));
    const list=[];
    for(const entry of m.models){
      const scene=await m.get(entry.kind,entry.assetId,entry.level,entry.phase);
      let meshes=0,tris=0,invalid=0,hasSkin=false;
      scene?.traverse(o=>{if(o.isMesh){meshes++;hasSkin ||= !!o.isSkinnedMesh;const p=o.geometry?.attributes?.position;tris+=(o.geometry?.index?.count||p?.count||0)/3;if(p)for(let i=0;i<p.array.length;i++)if(!Number.isFinite(p.array[i]))invalid++}});
      const match=m.find(entry.kind,entry.assetId,entry.level,entry.phase);
      list.push({file:entry.file,loaded:!!scene,matchedFile:match?.file,exact:match?.file===entry.file,meshes,tris,invalid,hasSkin});
    }return list;
  });
  // Real attack events, deterministic seed and fixed 60Hz logic; extra HP keeps
  // targets alive long enough to observe damage-over-time / summon cycles.
  const attacks=[['direct_single','kesig_archer',1,null],['pierce_line','kesig_archer',6,'A'],['displacement_shot','kesig_archer',6,'B'],['parabolic_aoe','siege_trebuchet',6,'A'],['chain_arc','ilkhan_abbasid',6,'A'],['ground_dot','ilkhan_alchemy',6,'A'],['summon_block','goldenhorde_barracks',6,'A'],['percent_execute','chagatai_antibeast',6,'A']];
  for(const spec of attacks){
    report.attacks.push(await page.evaluate(spec=>{
      const [type,base,level,branch]=spec,t=window.__gameTest;
      t.startBattle(4,{seed:7654});t.setPaused(true);const e=t.app.engine,r=t.app.renderer;
      e.heroes=[];e.prepRemain=999;
      const route=e.getRoute(0,false,false).route;
      let best=null;
      for(const sl of e.slots.filter(s=>s.type!=='B'))for(let i=3;i<route.length-4;i++){
        const d=Math.hypot(route[i][0]-sl.x,route[i][1]-sl.y);
        if(d>1.01&&(!best||d<best.d))best={sl,i,d};
      }
      const tower=t.placeTower(base,best.sl.x,best.sl.y,level,branch);
      if(!tower?.uid)return {type,error:'test placement failed',tower};
      if(type==='summon_block')e.advance(1);
      const progress=type==='summon_block'&&e.summons[0]?e.summons[0].progress:best.i;
      for(let i=0;i<8;i++){const en=e.spawnEnemy('enemy_xiliao_foot',{progress:progress+i*0.12,speedMult:0.001});en.hp=en.maxHp=1e7;}
      let last=0;const events=[],peaks={effects:0,numbers:0,particles:0,summons:0,zones:0};const kinds=new Set();
      for(let i=0;i<600;i++){
        e.advance(1/60);
        for(const ev of e.events){if(ev.seq>last){last=ev.seq;events.push(ev)}}
        r.consumeEvents();r.updateEffects(1/60);
        for(const f of r.effects)kinds.add(f.kind);
        for(const k of ['effects','numbers','particles'])peaks[k]=Math.max(peaks[k],r[k].length);
        peaks.summons=Math.max(peaks.summons,e.summons.length);peaks.zones=Math.max(peaks.zones,e.zones.length);
      }
      const shots=events.filter(ev=>ev.type==='shot'),hit=events.filter(ev=>ev.type==='hit');
      const displacements=events.filter(ev=>ev.type==='knockback');
      return {type,tower:base,branch,actualShotTypes:[...new Set(shots.map(ev=>ev.attackType))],shotCount:shots.length,hitCount:hit.length,totalDamage:e.stats.damage,kinds:[...kinds],peaks,displacements:displacements.length,events:events.slice(-12)};
    },spec));
  }
  // Stress is injected renderer input, distinct from actual combat coverage above.
  for(const lowFx of [false,true]){
    report.stress.push(await page.evaluate(lowFx=>{
      const t=window.__gameTest;t.startBattle(4,{seed:17});t.setPaused(true);const r=t.app.renderer;r.lowFx=lowFx;
      for(let i=0;i<500;i++){
        r.handleEvent({type:'shot',attackType:'parabolic_aoe',from:{x:3.5,y:4.5},to:{x:8,y:4.5},delay:0.9});
        r.handleEvent({type:'hit',x:8,y:4.5,dmg:50,body:50,crit:i%8===0});
        r.handleEvent({type:'kill',x:8,y:4.5,gold:10,defId:'enemy_xiliao_foot'});
      }
      const peak={effects:r.effects.length,numbers:r.numbers.length,particles:r.particles.length,ghosts:r.ghosts.length};
      const before=JSON.stringify([r.animTime,r.effects,r.numbers,r.particles,r.ghosts]);
      r.render(1000,1/60);r.render(2000,1/60);
      const frozen=before===JSON.stringify([r.animTime,r.effects,r.numbers,r.particles,r.ghosts]);
      r.updateEffects(3);
      return {lowFx,injectedEvents:1500,peak,pausedFrozen:frozen,afterThreeSeconds:{effects:r.effects.length,numbers:r.numbers.length,particles:r.particles.length,ghosts:r.ghosts.length}};
    },lowFx));
  }
  // Four viewport samples: live populated battlefield, rAF timing + renderer.info.
  for(const vp of MOBILE_VIEWPORTS){
    const s=await newMobilePage(browser,vp,{origin,blockExternal:true});
    try{
      const start=Date.now();await s.page.goto(origin+'/?reset=1');await waitForAppReady(s.page);
      const bootMs=Date.now()-start;
      await s.page.evaluate(()=>{
        const t=window.__gameTest;t.startBattle(4,{seed:18});t.setPaused(true);
        const e=t.app.engine;e.heroes.forEach(h=>h.ultCd=99999);e.prepRemain=999;
        for(const sl of e.slots.filter(s=>s.type!=='B').slice(0,8))t.placeTower('kesig_archer',sl.x,sl.y,6,'A');
        for(let i=0;i<24;i++){const en=e.spawnEnemy('enemy_xiliao_foot',{progress:1+i*0.7,speedMult:0.001});en.hp=en.maxHp=1e9}
      });
      await s.page.waitForTimeout(800);
      const metrics=await s.page.evaluate(async()=>{
        const t=window.__gameTest,r=t.app.renderer,e=t.app.engine;
        // Keep live renderer moving, disable unit movement for stable comparison.
        e.paused=false;
        const deltas=[];let begin=null,last=null;
        await new Promise(resolve=>{function tick(now){if(begin==null)begin=now;if(last!=null)deltas.push(now-last);last=now;if(now-begin<2000)requestAnimationFrame(tick);else resolve()}requestAnimationFrame(tick)});
        e.paused=true;deltas.sort((a,b)=>a-b);
        r.scene.updateMatrixWorld(true);
        const V=r._tmpV.constructor;
        const objects=[];
        for(const [kind,map]of [['tower',r.towerViews],['enemy',r.enemyViews],['hero',r.heroViews]])for(const[uid,v]of map){
          const model=v.userData.model||v.userData.glbModel;if(!model){objects.push({kind,uid,glb:false});continue}
          let min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity],xs=[],ys=[],meshes=0;
          model.traverse(o=>{if(!o.isMesh)return;meshes++;o.geometry.computeBoundingBox();const b=o.geometry.boundingBox;
            for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){
              const p=new V(x,y,z).applyMatrix4(o.matrixWorld);const a=[p.x,p.y,p.z];for(let i=0;i<3;i++){min[i]=Math.min(min[i],a[i]);max[i]=Math.max(max[i],a[i]);}p.project(r.camera);xs.push((p.x*.5+.5)*r.W);ys.push((-p.y*.5+.5)*r.H);
            }});
          const px={left:Math.min(...xs),right:Math.max(...xs),top:Math.min(...ys),bottom:Math.max(...ys)};
          const pos=kind==='tower'?e.towers.find(x=>x.uid===uid):kind==='enemy'?e.enemies.find(x=>x.uid===uid):null;
          objects.push({kind,uid,glb:true,meshes,worldMin:min,worldMax:max,pixels:{w:px.right-px.left,h:px.bottom-px.top},clipped:px.left<0||px.right>r.W||px.top<0||px.bottom>r.H,alignmentError:pos?Math.hypot(v.position.x-(pos.x+(kind==='tower'?.5:0)),v.position.z-(pos.y+(kind==='tower'?.5:0))):null});
        }
        return {fps:1000*deltas.length/deltas.reduce((a,b)=>a+b,0),p50:deltas[Math.floor(deltas.length*.5)],p95:deltas[Math.floor(deltas.length*.95)],max:deltas.at(-1),drawCalls:r.renderer.info.render.calls,triangles:r.renderer.info.render.triangles,geometries:r.renderer.info.memory.geometries,textures:r.renderer.info.memory.textures,heapBytes:performance.memory?.usedJSHeapSize,canvas:{w:r.W,h:r.H,dpr:r.dpr},objects,resourceBytes:performance.getEntriesByType('resource').reduce((n,x)=>n+(x.transferSize||0),0)};
      });
      report.perf.push({viewport:vp.name,bootMs,...metrics,screenshot:await screenshot(s.page,shots,'battle_'+vp.name),consoleErrors:s.diag.consoleErrors,pageErrors:s.diag.pageErrors,httpErrors:s.diag.responses.filter(r=>r.status>=400),external:s.diag.requests.filter(r=>!r.url.startsWith(origin)&&!r.url.startsWith('data:'))});
    }finally{await s.context.close()}
  }
  report.diagnostics={pageErrors:diag.pageErrors,consoleErrors:diag.consoleErrors,httpErrors:diag.responses.filter(r=>r.status>=400),glbRequests:diag.responses.filter(r=>r.url.endsWith('.glb')),external:diag.requests.filter(r=>!r.url.startsWith(origin)&&!r.url.startsWith('data:'))};
}catch(error){report.failures.push(String(error.stack||error))}
finally{await session.context.close();await browser.close();await server.close()}
for(const m of report.maps)if(!m.entered||m.environmentProbe?.drawError)report.failures.push({map:m.map,error:m.error||m.environmentProbe.drawError});
for(const m of report.models)if(!m.loaded||!m.exact||m.invalid)report.failures.push({model:m.file,error:'GLB decode/match/finite position failure'});
report.hashAfter=crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'assets/game.js'))).digest('hex');
if(report.hashAfter!==report.hash)report.failures.push({error:'build changed during scene audit',before:report.hash,after:report.hashAfter});
fs.writeFileSync(out,JSON.stringify(report,null,2));
console.log(JSON.stringify({maps:report.maps.map(m=>[m.map,m.entered,m.environmentProbe?.drawError?.slice(0,90)]),models:{total:report.models.length,loaded:report.models.filter(m=>m.loaded).length,exact:report.models.filter(m=>m.exact).length},attacks:report.attacks.map(a=>[a.type,a.shotCount,a.hitCount,a.totalDamage,a.peaks]),stress:report.stress,perf:report.perf.map(p=>[p.viewport,p.bootMs,p.fps,p.drawCalls,p.triangles]),failures:report.failures},null,2));
process.exitCode=report.failures.length?1:0;
