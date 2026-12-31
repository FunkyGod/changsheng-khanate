const sharp=require('sharp'),fs=require('fs')
process.chdir(__dirname)
;(async()=>{
 const {frame}=await import('./sample.mjs')
 const W=630,H=502,entries=['boss_baghdad_p2','boss_bela_p2','boss_hojo_p2','boss_viet_java_tran_p1','boss_viet_java_raden_p1','boss_baibars_p3']
 const captions=['N10   破门','N16   冰壁','N18   战船','N19   水路','N19   陆路','N20   刀光']
 const maps=entries.map(x=>JSON.parse(fs.readFileSync('r6_'+x+'.json')))
 const png=await Promise.all(maps.map(m=>sharp(m.file).raw().toBuffer()))
 const frames=[]
 const phases=['行进','蓄力','释放','受击','倒地']
 const seq=[...[0,1,2,3,4,5,6,7,0,1,2,3,4,5,6,7].map(i=>['March',i,0]),...[0,1,2,3,4,5,6,7,8].map(i=>['Attack',i,i<5?1:2]),...['Hit','Fall'].flatMap((k,j)=>maps[0].times[k].map((_,i)=>[k,i,3+j]))]
 for(const [k,i,c] of seq){
  const labels=captions.map((label,j)=>'<text x="'+(105+j%3*210)+'" y="'+(247+Math.floor(j/3)*235)+'">'+label+'</text>').join('')
  const svg='<svg width="630" height="502"><g text-anchor="middle" font-family="Microsoft YaHei" font-size="23" fill="#FFEAC3"><text x="315" y="35">低画质档   /   '+phases[c]+'   ·   离线采样</text>'+labels+'</g></svg>'
  const layers=[{input:Buffer.from(svg),top:0,left:0}]
  for(let j=0;j<6;j++){
   const m=maps[j],f=frame(m,'SE',k,m.times[k][i]),img=Buffer.alloc(96*96*4)
   for(let y=0;y<96;y++){const a=4*((y+f.y)*m.width+f.x);png[j].copy(img,y*384,a,a+384)}
   const input=await sharp(img,{raw:{width:96,height:96,channels:4}}).resize(192,192).png().toBuffer()
   layers.push({input,left:105+(j%3)*210-2*f.px,top:174+235*Math.floor(j/3)-2*f.py})
  }
  frames.push(await sharp({create:{width:W,height:H,channels:3,background:'#1b3544'}}).composite(layers).removeAlpha().raw().toBuffer())
 }
 const file='../review/lowfx/boss-r6.gif'
 await sharp(Buffer.concat(frames),{raw:{width:W,height:H*frames.length,channels:3,pageHeight:H}}).gif({loop:0,delay:seq.map(([k,i])=>k==='March'?80:k==='Attack'?(i===4?50:120):i===6?450:115),effort:3,dither:0.4}).toFile(file)
 const m=await sharp(file,{animated:true}).metadata();console.log(m.pages,m.pageHeight,fs.statSync(file).size)
})().catch(e=>{console.error(e);process.exitCode=1})
