import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {chromium} from 'playwright-core';
import {startStaticServer} from '../../scripts/lib/static-server.mjs';
export const ROOT=path.resolve('tests/refactor_v2');
export const VIEWPORTS=[{width:360,height:640},{width:390,height:844},{width:412,height:915}];
export const sha=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
export function treeManifest(root){
  const files=[];
  function walk(dir){for(const d of fs.readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))){const p=path.join(dir,d.name);if(d.isDirectory())walk(p);else if(d.isFile())files.push({path:path.relative(root,p).replaceAll('\\','/'),bytes:fs.statSync(p).size,sha256:sha(p)})}}
  walk(root);return {root,files,sha256:crypto.createHash('sha256').update(JSON.stringify(files)).digest('hex')};
}
export async function openBrowser(){
  const candidates=[process.env.CHROME_PATH,(process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'),'C:/Program Files/Google/Chrome/Application/chrome.exe'].filter(Boolean);
  const executablePath=candidates.find(f=>fs.existsSync(f));if(!executablePath)throw Error('No test browser found');
  return chromium.launch({executablePath,headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--mute-audio','--hide-scrollbars']});
}
export async function isolatedContext(browser,origin,viewport,videoDir){
  const diagnostics={consoleErrors:[],pageErrors:[],failedRequests:[],httpErrors:[],externalRequests:[]};
  const context=await browser.newContext({viewport,deviceScaleFactor:2,isMobile:true,hasTouch:true,locale:'zh-CN',timezoneId:'Asia/Shanghai',...(videoDir?{recordVideo:{dir:videoDir,size:viewport}}:{})});
  await context.route('**/*',route=>{
    const u=route.request().url();if(u.startsWith(origin)||/^(data:|blob:|about:)/.test(u))return route.continue();
    diagnostics.externalRequests.push(u);return route.abort('blockedbyclient');
  });
  const page=await context.newPage();
  page.on('console',m=>{if(m.type()==='error')diagnostics.consoleErrors.push(m.text())});
  page.on('pageerror',e=>diagnostics.pageErrors.push(String(e.stack||e)));
  page.on('requestfailed',r=>diagnostics.failedRequests.push({url:r.url(),failure:r.failure()?.errorText}));
  page.on('response',r=>{if(r.status()>=400)diagnostics.httpErrors.push({url:r.url(),status:r.status()})});
  return {context,page,diagnostics};
}
export async function legacyRead(page){
  return page.evaluate(()=>{
    const t=window.__gameTest,a=t?.app,e=a?.engine;
    return {screen:a?.screen,modal:a?.modal?.type,buildMode:a?.buildMode,gold:e?.gold,hp:e?.tentHp,phase:e?.phase,wave:e?.wave,totalWaves:e?.waveNode?.totalWaves,speed:e?.speed,paused:e?.paused,finished:e?.finished,result:e?.result,towers:e?.towers.filter(x=>!x.dead).map(x=>({uid:x.uid,baseId:x.baseId,x:x.x,y:x.y,level:x.level,branch:x.branch})),enemies:e?.enemies.filter(x=>x.alive).length,stats:e?.stats,storageKeys:Object.keys(localStorage)};
  });
}
export async function touch(page,selector){
  const loc=page.locator(selector).first();await loc.tap({timeout:4000});await page.waitForTimeout(200);
}
export async function dismissCoach(page){
  const loc=page.locator('#coach-bar [data-action="coach-ok"]');
  if(await loc.isVisible().catch(()=>false))await touch(page,'#coach-bar [data-action="coach-ok"]');
}
export async function legacyCell(page,x,y){
  const p=await page.evaluate(([x,y])=>{
    const r=window.__gameTest.app.renderer,c=document.querySelector('#fx-canvas').getBoundingClientRect(),p=r.project(x+.5,.02,y+.5);
    return {x:c.left+p.x*c.width/r.W,y:c.top+p.y*c.height/r.H};
  },[x,y]);
  await page.touchscreen.tap(p.x,p.y);await page.waitForTimeout(220);
}
export {startStaticServer};
