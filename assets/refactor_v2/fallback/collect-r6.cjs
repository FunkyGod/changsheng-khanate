const fs=require('fs'),assert=require('assert'),crypto=require('crypto'),sharp=require('sharp')
process.chdir(__dirname)
const read=f=>JSON.parse(fs.readFileSync(f)),hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'),audit=read('audit-r6.json'),base=['manifest.json','manifest-r2.json','manifest-r2-towers.json']
const reportDir='../review/lowfx/'
const sum=(a,k)=>a.reduce((p,x)=>p+x[k],0)
;(async()=>{
 const {sheetsR6,keyR6}=await import('./r6.mjs')
 for(const [file,h] of Object.entries(audit.frozen))assert.equal(hash(file),h)
 for(const [file,h] of Object.entries(audit.sourceHashes))assert.equal(hash('../../../dist/refactor-v2-candidate-r6/web/data/'+file),h)
 const extra=[],batches=[],delivered=new Set(),releases=[],files=[]
 const format=i=>String(i).padStart(2,'0')
 for(const [i,keys] of audit.batches.entries()){
  const b=format(i+1),file='manifest-r6-'+b+'.json',list=read(file),v=read(reportDir+'r6-'+b+'.json')
  assert.equal(hash(file),v.sha256);assert.equal(hash(v.preview),v.previewHash)
  assert.equal(list.length,keys.length);extra.push(list)
  for(const x of v.entries){
    const k=x.assetId+':'+x.level
    assert(keys.includes(k)&&!delivered.has(k));delivered.add(k)
    const a=read(x.map)
    assert.equal(hash(x.map),x.mapSha256);assert.equal(hash(x.file),x.sha256)
    const d=await sharp(x.file).raw().toBuffer()
    for(const [dir,r] of Object.entries(a.releases)){
      const f=a.frames[r.i];let best=999
      for(let y=0;y<a.tile;y++)for(let x=0;x<a.tile;x++){
         if(d[4*((y+f.y)*a.width+x+f.x)+3]>10)best=Math.min(best,Math.hypot(x+.5-f.px-r.dx,y+.5-f.py-r.dy))
      }
      releases.push({key:k,dir,kind:a.releaseKind,distancePx:+best.toFixed(2)})
    }
    files.push(x)
  }
  const gaps=audit.items.filter(x=>!x.covered&&!delivered.has(x.assetId+':'+x.level)).map(x=>x.assetId+':'+x.level)
  batches.push({file,sha256:hash(file),groups:list.length,bytes:sum(list,'bytes'),frames:sum(list,'count'),minPad:Math.min(...v.entries.map(x=>x.minPad)),remaining:gaps.length})
  const content=['# R6 增量 '+b,'','['+file+'](../../fallback/'+file+') · [逐组帧检验与八向释放点](r6-'+b+'.json) · [预览](r6-'+b+'.webp)','', 'SHA-256 `'+v.sha256+'`。本批 '+list.length+' 组，'+sum(list,'count')+' 帧。离线验证，未验游戏事件和设备性能。','',
  '| 组 | 最小净边 px | 脚点 X / Y | 释放秒 | PNG SHA-256 |','|---|---:|---|---:|---|',
  ...v.entries.map(x=>'| '+x.assetId+' × '+x.level+' | '+x.minPad+' | '+x.footX.join('–')+' / '+x.footY.join('–')+' | '+x.releaseTime+' | `'+x.sha256+'` |'),
  '', '截至本批剩余 '+gaps.length+' 组。',gaps.join('、'),'']
  fs.writeFileSync(reportDir+'r6-'+b+'.md',content.join('\n'))
 }
 const idx=sheetsR6(base.map(read),read('override-heavy-v2.json'),extra)
 assert.equal(idx.size,87);assert.equal(files.length,60);assert.equal(releases.length,480)
 const byLevel={}
 for(const l of audit.levels){
   for(const k of l.needed){
      const [id,n]=k.split(':')
      const key=keyR6(id,id.startsWith('boss_')?1:+n,id.startsWith('boss_')?+n:1)
      assert(key===k&&idx.has(key),key)
   }
   byLevel['v2_lv'+format(l.n)]={keys:l.needed,batches:batches.filter((_,i)=>audit.batches[i].some(k=>l.missing.includes(k))).map(t=>t.file)}
 }
 const summary={groups:files.length,total:idx.size,pngBytes:sum(files,'bytes'),mapBytes:files.reduce((v,x)=>v+fs.statSync(x.map).size,0),frames:sum(files,'count'),minPad:Math.min(...batches.map(x=>x.minPad)),decodedRGBA:sum(files,'count')*96*96*4,minimumUniqueAttack:Math.min(...files.map(x=>x.minUnique.Attack)),nativeSockets:files.filter(x=>x.releaseKind==='socket').length,releaseDirections:releases.length}
 const bundle={version:1,policy:'append-unique',base,replace:'override-heavy-v2.json',key:'assetId:level (boss level = runtime phase)',batches,byLevel}
 fs.writeFileSync('index-r6.json',JSON.stringify(bundle,null,2))
 fs.writeFileSync(reportDir+'verification-r6.json',JSON.stringify({summary,indexSha256:hash('index-r6.json'),batches,releases},null,2))
 console.log(summary,hash('index-r6.json'),releases.filter(x=>x.distancePx>3).reduce((m,x)=>(m[x.key]=Math.max(m[x.key]||0,x.distancePx),m),{}))
 const rows=['# R6 低画质精灵覆盖审计','', '按候选包 content_manifest、runtime_mechanics 与 20 份关卡波次复核。原三表 27 键，HEAVY07 原位替换一键，不增加数量。下列缺项数含可选驻守和可建塔的全部升级档，不代表同屏数量。按出现或可选的关卡列出，Boss 召唤引用也计入。N05 没有新增缺项。','',
 '| 关卡 | 原缺项数 | 对应增量批次 | 合并后缺项 |','|---|---:|---|---:|',...audit.levels.map(l=>'| N'+format(l.n)+' '+l.name+' | '+l.missing.length+' | '+(byLevel['v2_lv'+format(l.n)].batches.map(n=>n.slice(-7,-5)).join('、')||'—')+' | 0 |'),'',
 '| 新增键 | GLB 等级 | 关卡 | 批次 |','|---|---:|---|---|',...audit.items.filter(x=>!x.covered).map(x=>{let k=x.assetId+':'+x.level,b=format(audit.batches.findIndex(a=>a.includes(k))+1);return '| '+k+' | '+x.modelLevel+' | '+x.levels.map(format).join(' ')+' | ['+b+'](r6-'+b+'.md) |'}),'']
 fs.writeFileSync(reportDir+'AUDIT.md',rows.join('\n'))
})().catch(e=>{console.error(e);process.exitCode=1})