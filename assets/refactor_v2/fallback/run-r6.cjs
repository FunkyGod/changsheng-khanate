// Offline design review, no changes to the game or network requests.
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp');
const root=path.resolve(__dirname,'../../..'),dir=path.resolve(__dirname,'..');
const {chromium}=require(path.join(root,'game/node_modules/playwright-core'));
const files={'pads':'ui/pads.png','fx':'fx/battle.png','icons':'ui/icons.png','title':'ui/title.png','road':'art/road_01.png','baked':'art/field_01.webp','terrain':'art/valley.webp','props':'art/props.png','roster':'ui/roster.png'};
async function run(){
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const ctx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2})
  const page=await ctx.newPage(),errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)})
  page.on('console',m=>{if(m.type()==='error') errors.push(m.text())})
  await page.route('**/*',route=>{
    let url=decodeURIComponent(new URL(route.request().url()).pathname).slice(1)
    if(!url)return route.fulfill({contentType:'text/html',body:'<meta charset="utf-8"><style>body{margin:0;background:#102428}canvas{display:block}</style><script type="importmap">{"imports":{"three":"/game/node_modules/three/build/three.module.js"}}</script><canvas id="view"></canvas>'})
    if(url==='favicon.ico')return route.fulfill({status:204})
    if(!url.startsWith('game/node_modules/three/')&&!url.startsWith('assets/')&&!url.startsWith('data/refactor_v2/'))return route.fulfill({status:404})
    return route.fulfill({path:path.resolve(root,url),contentType:({'.mjs':'application/javascript','.js':'application/javascript','.json':'application/json','.glb':'model/gltf-binary','.webp':'image/webp','.png':'image/png'})[path.extname(url)]})
  })
  await page.goto('http://review.local/')
  await page.evaluate(async()=>window.atlas=await import('/assets/refactor_v2/fallback/bake-r6.js'))
  const files=[],hash=buf=>require('crypto').createHash('sha256').update(buf).digest('hex')
  const legacy=require('../../models/manifest.json').models,over=require('../fidelity-overrides.json').overrides
  const audit=require('./audit-r6.json'),idx=+process.argv[2],batch=String(idx).padStart(2,'0')
  const dest='manifest-r6-'+batch+'.json'
  for(const key of audit.batches[idx-1]){
    const {assetId,level,modelLevel,phase,source,kind}=audit.items.find(x=>x.assetId+':'+x.level===key)
    const m=over.find(x=>x.source===source)||legacy.find(x=>x.file===source)
    const p=m.source?'refactor_v2/'+m.file:'models/'+m.file
    const data=fs.readFileSync(path.join(dir,'..',p)),sha256=hash(data)
    if(m.source&&m.sha256!==sha256)throw Error(p)
    const file='r6_'+path.basename(p,'.glb')+'.png',map=file.replace('.png','.json')
    const releaseTime=kind==='tower'?.32:assetId.includes('archer')||assetId==='hero_jebe'?.52:kind==='hero'?.38:kind==='boss'?.46:.4
    const meta={mask:require('./masks-r6.json')[assetId+':'+modelLevel],assetId,level,modelLevel,phase,tower:kind==='tower',kind,path:p,sha256,tile:96,nominal:62,releaseTime,file,back:m.aimLocal?.[0]===-1}
    const output=path.join(dir,'fallback',map)
    let sheet,mapBuf
    if(fs.existsSync(output)&&!(process.env.UPDATE||'').split(',').includes(key)&&!(process.env.REPROJECT && JSON.parse(fs.readFileSync(output)).releaseKind.endsWith('offset'))){
      mapBuf=fs.readFileSync(output);sheet=JSON.parse(mapBuf)
      if(sha256!==sheet.sha256GLB||sheet.sha256!==hash(fs.readFileSync(path.join(dir,'fallback',file))))throw Error(file)
    }else{
     console.log(key)
     let result=await page.evaluate(m=>atlas.bake(m),meta)
     const png=await sharp(Buffer.from(result.base64,'base64')).png({compressionLevel:7}).toBuffer()
     sheet=result.sheet;sheet.sha256=hash(png);sheet.bytes=png.length
     mapBuf=Buffer.from(JSON.stringify(sheet))
     if(process.env.REPROJECT){if(sheet.sha256!==hash(fs.readFileSync(path.join(dir,'fallback',file))))throw Error('render changed '+key)}else fs.writeFileSync(path.join(dir,'fallback',file),png);fs.writeFileSync(output,mapBuf)
    }
    files.push({assetId,level,modelLevel,phase,file,map,sha256:sheet.sha256,bytes:sheet.bytes,count:sheet.frames.length,mapSha256:hash(mapBuf),releaseTime:sheet.releaseTime})
  }
  if(errors.length)throw Error(errors.join(','))
  fs.writeFileSync(path.join(dir,'fallback',dest),JSON.stringify(files,null,2))
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})