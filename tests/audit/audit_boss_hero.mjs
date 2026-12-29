import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';
import {launchBrowser,newMobilePage,MOBILE_VIEWPORTS,waitForAppReady,screenshot} from '../e2e/lib/harness.mjs';
import {startStaticServer,findArtifactRoot} from '../scripts/lib/static-server.mjs';
const root=findArtifactRoot(process.env.QA_ARTIFACT_ROOT),label=process.env.QA_LABEL||'latest';
const b=await launchBrowser(),s=await startStaticServer(root),{context,page,diag}=await newMobilePage(b,MOBILE_VIEWPORTS[1],{origin:s.url,blockExternal:true});
const report={root,hash:crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'assets/game.js'))).digest('hex'),bosses:[],hero:null};
try{
  await page.goto(s.url+'/?reset=1');await waitForAppReady(page);
  await page.evaluate(()=>{const t=window.__gameTest;t.startBattle(4,{});t.setPaused(true);t.addGold(99999);const e=t.app.engine,sl=e.slots.find(s=>s.type!=='B');e.buildTower('kesig_archer',sl.x,sl.y)});
  await page.waitForTimeout(500);
  report.hero=await page.evaluate(()=>{const t=window.__gameTest,e=t.app.engine,r=t.app.renderer;return {engineHeroes:e.heroes.map(h=>({id:h.heroId,towerUid:h.towerUid})),heroViews:r.heroViews.size,viewIds:[...r.heroViews.keys()],heroRequests:performance.getEntriesByType('resource').filter(x=>/models\/heroes\//.test(x.name)).map(x=>x.name)}});
  report.hero.screenshot=await screenshot(page,'tests/screenshots/round3_boss_hero',label+'_hero_garrison');
  const ids=['boss_jalal','boss_bahadur','boss_baghdad','boss_bela','boss_hojo','boss_viet_java_tran','boss_viet_java_raden','boss_baibars'];
  for(const id of ids)for(let phase=1;phase<=(id==='boss_baibars'?3:2);phase++){
    await page.evaluate(({id,phase})=>{const t=window.__gameTest,e=t.app.engine;e.enemies=[];const en=e.spawnEnemy(id,{boss:true,progress:6});en.phase=phase;e.paused=false;t.app.renderer.render(performance.now(),0)}, {id,phase});
    await page.waitForTimeout(450);
    const record=await page.evaluate(()=>{
      const e=window.__gameTest.app.engine,r=window.__gameTest.app.renderer,en=e.enemies[0],v=r.enemyViews.get(en.uid),model=v?.userData.glbModel;
      e.paused=true;
      r.scene.updateMatrixWorld(true);
      if(!model)return {id:en.defId,phase:en.phase,model:false};
      const V=r._tmpV.constructor;let min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity],xs=[],ys=[];
      model.traverse(o=>{if(!o.isMesh)return;o.geometry.computeBoundingBox();const b=o.geometry.boundingBox;
        for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){
          const p=new V(x,y,z).applyMatrix4(o.matrixWorld);const a=[p.x,p.y,p.z];for(let i=0;i<3;i++){min[i]=Math.min(min[i],a[i]);max[i]=Math.max(max[i],a[i]);}p.project(r.camera);xs.push((p.x*.5+.5)*r.W);ys.push((-p.y*.5+.5)*r.H);
        }});
      return {id:en.defId,phase:en.phase,model:true,loadedPhase:v.userData.glbPhase,bottomY:min[1],worldHeight:max[1]-min[1],pixels:{w:Math.max(...xs)-Math.min(...xs),h:Math.max(...ys)-Math.min(...ys)},alignmentError:Math.hypot(v.position.x-en.x,v.position.z-en.y),drawCalls:r.renderer.info.render.calls,triangles:r.renderer.info.render.triangles};
    });
    if(id==='boss_baibars'&&phase===3)record.screenshot=await screenshot(page,'tests/screenshots/round3_boss_hero',label+'_boss_final_p3');
    report.bosses.push(record);
  }
  report.diag={consoleErrors:diag.consoleErrors,pageErrors:diag.pageErrors,httpErrors:diag.responses.filter(x=>x.status>=400)};
}finally{await context.close();await b.close();await s.close()}
fs.writeFileSync('tests/reports/audit_boss_hero_'+label+'.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
process.exitCode=report.hero.heroViews!==report.hero.engineHeroes.length||report.bosses.some(b=>!b.model||b.loadedPhase!==b.phase)?1:0;
