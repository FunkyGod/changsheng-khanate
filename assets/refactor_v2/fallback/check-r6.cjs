const fs=require('fs'),crypto=require('crypto'),sharp=require('sharp'),assert=require('assert')
process.chdir(__dirname)
const read=f=>JSON.parse(fs.readFileSync(f)),sha=b=>crypto.createHash('sha256').update(b).digest('hex'),hash=f=>sha(fs.readFileSync(f))
const audit=read('audit-r6.json'),review='../review/lowfx/'
fs.mkdirSync(review,{recursive:true})
const id=String(+process.argv[2]).padStart(2,'0'),manifest='manifest-r6-'+id+'.json'
;(async()=>{
 const {frame,release,direction}=await import('./sample.mjs'),{sampleR2}=await import('./r2.mjs')
 const report={manifest,sha256:hash(manifest),entries:[]},list=read(manifest),stack=[]
 for(const [j,x] of list.entries()){
  const m=read(x.map)
  assert.equal(x.assetId+':'+x.level,audit.batches[+id-1][j])
  assert.equal(hash(x.file),x.sha256);assert.equal(hash(x.map),x.mapSha256);assert.equal(hash('../../'+m.source),m.sha256GLB)
  const {data,info}=await sharp(x.file).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  assert.equal(info.width,m.width);assert.equal(info.height,m.height);assert.equal(m.frames.length,224)
  const metrics={minPad:96,minPixels:1e6,minUnique:{},footX:[999,-999],footY:[999,-999]},refs={}
  for(const [i,d] of m.dirs.entries()){
   const p=m.releases[d],f=m.frames[p.i],r=release(m,d,0,0,m.nominal)
   assert.equal(direction(m,Math.cos(i*Math.PI/4),Math.sin(i*Math.PI/4)),d)
   assert.equal(f.dir,d);assert.equal(f.t,m.releaseTime);assert.equal(f.clip,'Attack');assert.equal(frame(m,d,'Attack',m.releaseTime),f)
   assert.equal(sampleR2(m,d,'Attack',0,true),f);assert(sampleR2(m,d,'Attack',1,false).t<m.releaseTime)
   assert(Number.isFinite(r.x+r.y)&&Math.hypot(r.x,r.y)<m.tile)
   const seen={}
   for(const a of m.frames.filter(q=>q.dir===d)){
    assert.equal(frame(m,d,a.clip,a.t),a);assert(a.x>=0&&a.y>=0&&a.x+96<=info.width&&a.y+96<=info.height)
    for(const [k,v] of [['footX',a.px],['footY',a.py]]){
      assert(Number.isInteger(v));metrics[k][0]=Math.min(metrics[k][0],v);metrics[k][1]=Math.max(metrics[k][1],v)
    }
    let pixels=0,buf=Buffer.alloc(96*96*4)
    for(let y=0;y<96;y++){
     const off=((a.y+y)*info.width+a.x)*4;data.copy(buf,y*384,off,off+384)
     for(let x=0;x<96;x++)if(data[off+x*4+3]){pixels++;metrics.minPad=Math.min(metrics.minPad,x,y,95-x,95-y)}
    }
    metrics.minPixels=Math.min(metrics.minPixels,pixels)
    ;(seen[a.clip]??=new Set()).add(sha(buf))
    if(d==='SE'||d==='W')refs[a.dir+a.clip+a.t]=buf
   }
   for(const [clip,v] of Object.entries(seen))metrics.minUnique[clip]=Math.min(metrics.minUnique[clip]??99,v.size)
  }
  assert(metrics.minPad>=5&&metrics.minPixels>40,JSON.stringify(metrics))
  assert(metrics.minUnique.Attack>=4&&metrics.minUnique.Hit>=2&&metrics.minUnique.March>=3,JSON.stringify([x.file,metrics]))
  report.entries.push({...x,...metrics,releaseKind:m.releaseKind,source:m.source,sha256GLB:m.sha256GLB,releases:m.releases})
  const y=52+j*126
  stack.push({input:Buffer.from('<svg width="1050" height="28"><text x="12" y="21" font-family="Arial" fill="#FFDB98" font-size="19">'+x.assetId+' · '+(x.phase?'P'+x.phase:'Lv'+x.level)+'</text></svg>'),left:0,top:y})
  for(const [i,[d,k,t]] of [['SE','March',.16],['SE','Attack',m.times.Attack[3]],['SE','Attack',m.releaseTime],['SE','Hit',.09],['SE','Fall',.46],['W','Attack',m.times.Attack[3]],['W','Attack',m.releaseTime]].entries()){
    const f=frame(m,d,k,t)
    const input=await sharp(refs[d+k+f.t],{raw:{width:96,height:96,channels:4}}).png().toBuffer()
    stack.push({input,left:Math.round(75+150*i-f.px),top:Math.round(y+94-f.py)})
  }
 }
 const svg='<svg width="1050" height="48">'+['行进','蓄力','释放','受击','倒地','反向蓄力','反向释放'].map((a,i)=>'<text x="'+(75+150*i)+'" y="33" text-anchor="middle" font-family="Microsoft YaHei" font-size="22" fill="#FFF6E2">'+a+'</text>').join('')+'</svg>'
 stack.push({input:Buffer.from(svg),left:0,top:0})
 const board=review+'r6-'+id+'.webp'
 await sharp({create:{width:1050,height:72+list.length*126,channels:3,background:'#244451'}}).composite(stack).webp({quality:96}).toFile(board)
 report.preview=board;report.previewHash=hash(board)
 fs.writeFileSync(review+'r6-'+id+'.json',JSON.stringify(report,null,2))
 console.log(id,report.sha256,report.entries.map(x=>x.minPad),report.entries.map(x=>x.minUnique.Attack))
})().catch(e=>{console.error(e);process.exitCode=1})