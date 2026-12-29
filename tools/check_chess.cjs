/** From repository root: node tools/check_chess.cjs [--boards] */
const fs = require('node:fs');
const {createHash}=require('node:crypto');
const sha=data=>createHash('sha256').update(data).digest('hex');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');
const validator = require('gltf-validator');
const dir = 'assets/models/';
const preview = 'assets/models_preview/';
const staging = 'assets/.model-staging/';
const cards = new Map(fs.readFileSync('assets/concept_art/MANIFEST.md','utf8').split(/\r?\n/)
  .filter(row => /^\| [A-Z]-\d\d /.test(row))
  .map(row => {const fields=row.split('|').map(t=>t.trim());return [fields[1],fields[3]]}));
const {models} = JSON.parse(fs.readFileSync(dir+'manifest.json'));

async function validate(){
  const three = p => import(pathToFileURL(path.resolve('game/node_modules/three/'+p)).href);
  const {GLTFLoader}=await three('examples/jsm/loaders/GLTFLoader.js');
  const {Box3,Vector3}=await three('build/three.module.js');
  const loader=new GLTFLoader();
  const reports=[];
  const expected=new Set();
  for(const key of cards.keys()){
    const count=key==='B-06'?4:key==='B-07'||key==='S-02'||'TF'.includes(key[0])?3:key==='S-01'||key.startsWith('B')?2:1;
    assert.equal(models.filter(m=>m.cardId===key).length,count,key);
  }
  for(const model of models){
    const {file,tris,bbox,kind,cardId}=model;
    const cap=kind==='scene'?6000:kind==='boss'||cardId.startsWith('F')||['E-08','E-20','E-24','E-26'].includes(cardId)?1500:800;
    assert(tris>0&&tris<=cap&&!expected.has(file),file);
    expected.add(file);
    const bytes=fs.readFileSync(dir+file);
    const glb=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)));
    assert(![...glb.buffers,...(glb.images||[])].some(entry=>entry.uri),file);
    const {issues}=await validator.validateBytes(new Uint8Array(bytes),{uri:file});
    assert.equal(issues.numErrors,0,file);
    const {scene}=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
    let bones=0,triangles=0;
    const swatches=model.palette.map(hex=>hex.slice(1).match(/../g).map(s=>parseInt(s,16)));
    const delta=swatches.map(()=>Infinity);
    const srgb=v=>Math.round(255*(v<=.0031308?12.92*v:1.055*v**(1/2.4)-.055));
    scene.updateMatrixWorld(true);
    scene.traverse(o=>{
      if(!o.isMesh)return;
      assert(o.material.vertexColors&&o.geometry.attributes.color,file);
      const c=o.geometry.attributes.color;
      for(let i=0;i<c.count;i++){
        const r=srgb(c.getX(i)),g=srgb(c.getY(i)),b=srgb(c.getZ(i));
        swatches.forEach(([x,y,z],k)=>delta[k]=Math.min(delta[k],Math.max(Math.abs(x-r),Math.abs(y-g),Math.abs(z-b))));
      }
      triangles+=o.geometry.index.count/3;
      if(o.isSkinnedMesh){bones=o.skeleton.bones.length;o.skeleton.update()}
    });
    assert.equal(triangles,tris,file);
    if(kind==='hero')assert.equal(bones,13,file);
    const box=new Box3().setFromObject(scene,true);
    const size=box.getSize(new Vector3()).toArray();
    assert(size.every((x,i)=>Number.isFinite(x)&&Math.abs(x-bbox[i])<.0001),file);
    assert(Math.abs(box.min.y)<.0001&&Math.abs(box.min.x+box.max.x)<.0001&&Math.abs(box.min.z+box.max.z)<.0001,file);
    assert(Math.max(...delta)<=12,file+' max sRGB channel difference '+delta);
    reports.push({file,bytes:bytes.length,tris,bbox,sha256:sha(bytes),swatchNearestMaxChannelDelta:delta,
      errors:issues.numErrors,warnings:issues.numWarnings,
      issues:issues.messages.filter(x=>x.severity<=1),threeLoaded:true,bones,threeBBox:size.map(x=>+x.toFixed(5))});
  }
  const files=fs.readdirSync(dir,{recursive:true}).filter(f=>f.endsWith('.glb'));
  assert.equal(files.length,expected.size);
  assert.equal(files.length,143);
  assert.equal(cards.size,76);
  assert(reports.every(row=>row.warnings===0));
  const totalBytes=fs.readdirSync(dir,{recursive:true,withFileTypes:true}).filter(e=>e.isFile()).reduce((n,e)=>n+fs.statSync(path.join(e.parentPath,e.name)).size,0);
  assert(totalBytes<=12000000,totalBytes);
  fs.writeFileSync(preview+'validation.json',JSON.stringify(reports,null,2));
  const ref=process.argv.find(arg=>arg.startsWith('--baseline='));
  if(ref){
    const before=JSON.parse(fs.readFileSync(ref.slice(11),'utf8'));
    const baseline=new Map(before.map(row=>[row.file,row]));
    const entries=models.map(({cardId,file},i)=>{
      const {sha256,bytes,tris}=reports[i],previous=baseline.get(file);
      assert(previous?.cardId===cardId&&reports[i].file===file,file);
      return {file,cardId,previous:{bytes:previous.bytes,tris:previous.tris,sha256:previous.sha256},bytes,tris,sha256};
    });
    const summarize=rows=>({count:rows.length,bytes:rows.reduce((n,m)=>n+m.bytes,0),tris:rows.reduce((n,m)=>n+m.tris,0),
      peakTris:Math.max(...rows.map(r=>r.tris))});
    const totals=rows=>({before:summarize(rows.map(r=>r.previous)),after:summarize(rows)});
    const sorted=entries.map(r=>r.sha256+'  '+r.file+'\n').sort((a,b)=>a.slice(66)<b.slice(66)?-1:1);
    const summary={...totals(entries),changed:entries.filter(r=>r.previous.sha256!==r.sha256).length,totalBytes,
      manifestSha256:sha(fs.readFileSync(dir+'manifest.json')),glbListSha256:sha(sorted.join('')),
      maxSwatchDelta:Math.max(...reports.flatMap(row=>row.swatchNearestMaxChannelDelta)),
      categories:Object.fromEntries([...'TFSHEBC'].map(c=>[c,totals(entries.filter(r=>r.cardId[0]===c))]))};
    console.log(summary);
    fs.writeFileSync(preview+'GLB.sha256',sorted.join(''));
    fs.writeFileSync(preview+'optimization.json',JSON.stringify({...summary,entries},null,2));
  }
  console.log(reports.length,'GLBs /',cards.size,'cards /',reports.reduce((s,m)=>s+m.warnings,0),'warnings');
}

async function boards(){
  const sharp=require('sharp');
  const views=['hero','boss','tower','enemy'].flatMap(kind=>{
    const selected=models.filter(m=>m.kind===kind&&(kind!=='tower'||m.level===Math.max(...models.filter(q=>q.assetId===m.assetId).map(q=>q.level))));
    return Array.from({length:Math.ceil(selected.length/5)},(_,i)=>'views_'+kind+(i+1));
  });
  for(const name of ['mvp','hero1','enemy1','boss1','tower1','tower2','tower3','camp',...views]){
    const {cols,items,size=370}=JSON.parse(fs.readFileSync(staging+name+'.json'));
    const rows=Math.ceil(items.length/cols);
    const width=cols*size,height=rows*size;
    let svg='<svg width="'+width+'" height="'+height+'" viewBox="0 0 '+cols*370+' '+rows*370+'" xmlns="http://www.w3.org/2000/svg">';
    items.forEach(({kind,cardId,level,assetId,tris},index)=>{
      let title=cards.get(cardId).replace('&','和').split('·').pop();
      if(cardId==='B-06')title=assetId.endsWith('tran')?'陈兴道':'拉登·维查亚';
      const x=index%cols*370,y=Math.floor(index/cols)*370;
      const view=name.startsWith('views_')?['正面  +X','侧面  +Z','等距'][index%3]:'';
      const suffix=kind==='tower'?'  Lv.'+level:kind==='boss'?'  P'+level:'';
      svg+='<g transform="translate('+x+','+y+')"><rect x="4" y="4" width="362" height="362" rx="8" fill="#fff9ea"/>';
      svg+='<text x="16" y="342" font-family="Microsoft YaHei" font-size="17" fill="#2b2118">'+cardId+'  '+title+suffix+'</text>';
      svg+='<text x="350" y="342" font-family="Microsoft YaHei" font-size="14" text-anchor="end" fill="#876343">'+(view||tris+' tris')+'</text></g>';
    });
    await sharp({create:{width,height,channels:3,background:'#dccba7'}})
      .composite([{input:Buffer.from(svg+'</svg>')},{input:staging+name+'.png'}])
      .webp({quality:93}).toFile(preview+name+'.webp');
  }
}
validate().then(()=>process.argv.includes('--boards')?boards():null)
  .catch(error=>{console.error(error);process.exitCode=1});

