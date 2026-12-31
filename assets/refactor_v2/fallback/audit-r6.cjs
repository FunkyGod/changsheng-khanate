const fs=require('fs'),crypto=require('crypto'),path=require('path'),assert=require('assert')
process.chdir(__dirname)
const data='../../../dist/refactor-v2-candidate-r6/web/data/',read=f=>JSON.parse(fs.readFileSync(f)),h=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')
const c=read(data+'content_manifest.json'),rt=read(data+'runtime_mechanics.json'),lib=read('../../models/manifest.json').models,old=['manifest.json','manifest-r2.json','manifest-r2-towers.json'],override=read('override-heavy-v2.json')
const sheets=new Map(),key=x=>x.assetId+':'+x.level
for(const x of old.flatMap(read)){assert(!sheets.has(key(x)));sheets.set(key(x),x)}
assert.equal(sheets.size,27);assert.equal(key(override.replacement),override.key);assert.equal(override.supersedes.sha256,sheets.get(override.key).sha256);sheets.set(override.key,override.replacement)
for(const x of sheets.values()){assert.equal(x.sha256,h(x.file));if(x.mapSha256)assert.equal(h(x.map),x.mapSha256);assert.equal(read(x.map).frames.length,x.count)}
const registry=new Map(),levels=[],sourceHashes={}
for(let p of ['content_manifest.json','runtime_mechanics.json',...c.levelUnlocks.map(x=>x.file)])sourceHashes[p]=h(data+p)
for(const u of c.levelUnlocks){
 const n=u.unlockLevel,a=read(data+u.file);assert.equal(a.level.id,u.id)
 const seen=new Set()
 function include(assetId,level,kind,via){
  const modelLevel=kind==='tower'&&lib.some(x=>x.assetId===assetId&&x.level===4)&&!lib.some(x=>x.assetId===assetId&&x.level===1)?level+3:level
  const source=lib.find(x=>x.assetId===assetId&&x.level===modelLevel)
  assert(source,assetId+' '+modelLevel)
  const k=assetId+':'+level
  seen.add(k)
  if(!registry.has(k))registry.set(k,{assetId,level,kind,modelLevel,phase:source.phase??null,source:source.file,levels:[],via:[],covered:sheets.has(k)})
  const r=registry.get(k)
  if(!r.levels.includes(n))r.levels.push(n)
  if(!r.via.includes(via))r.via.push(via)
 }
 for(const w of a.waves){
   for(const g of w.groups)include(g.enemy,1,'enemy','wave')
   if(w.bossId){
     const b=rt.bosses.find(x=>x.bossId===w.bossId)
     for(const s of b.coBosses||[b])for(const p of s.phases)include(s.bossId,p.phase,'boss','boss')
     for(const e of new Set(JSON.stringify(b).match(/enemy_[a-z_]+/g)||[]))include(e,1,'enemy','bossRef')
   }
 }
 for(const id of u.unitsAvailable)for(let l=1;l<=3;l++)include(c.unitsRegistry.find(x=>x.v2Id===id).modelFamily,l,'tower',id)
 for(const id of u.heroesUnlocked)include(id,1,'hero','station')
 levels.push({n,name:a.level.name,needed:[...seen],missing:[...seen].filter(k=>!sheets.has(k))})
}
const items=[...registry.values()],missing=items.filter(x=>!x.covered)
const groups=[['boss_baghdad','boss_bela','boss_hojo'],['boss_viet_java_tran','boss_viet_java_raden','boss_baibars']]
const batches=groups.map(ids=>missing.filter(x=>ids.includes(x.assetId)))
let other=missing.filter(x=>!groups.flat().includes(x.assetId))
for(const kind of ['boss','enemy','hero','tower']){
 const subset=other.filter(x=>x.kind===kind)
 if(kind==='boss')continue
 if(kind==='enemy')subset.unshift(...other.filter(x=>x.kind==='boss'))
 const count=Math.ceil(subset.length/6)
 for(let n=count;n>0;n--)batches.push(subset.splice(0,Math.ceil(subset.length/n)))
}
assert.equal(batches.flat().length,missing.length)
const summary=Object.fromEntries(['boss','tower','enemy','hero'].map(k=>[k,missing.filter(x=>x.kind===k).length]))
console.log(summary,batches.map(x=>x.length))
fs.writeFileSync('audit-r6.json',JSON.stringify({sourceHashes,frozen:Object.fromEntries([...old,'override-heavy-v2.json','sample.mjs','r2.mjs'].map(f=>[f,h(f)])),summary,levels,items,batches:batches.map(b=>b.map(key))},null,2))
