import {jelmeDraw} from '../models/fidelity/jelme-draw.mjs'
import * as T from 'three'
import {GLTFLoader} from '/game/node_modules/three/examples/jsm/loaders/GLTFLoader.js'
const scene=new T.Scene(),r=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
const v=Math.PI*48/180
const camera=new T.OrthographicCamera(-128,128,128,-128,.1,4000)
camera.position.set(0,1500*Math.sin(v),1500*Math.cos(v));camera.lookAt(0,0,0);camera.updateMatrixWorld()
r.setSize(256,256)
scene.add(new T.HemisphereLight(0xfff9e6,0xbba285,1.78))
for(let [c,p,x,y,z] of [[0xffedc4,2.26,-4,8,5],[0xbbf3ff,1.45,4,5,-6]]){
 const light=new T.DirectionalLight(c,p);light.position.set(x,y,z);scene.add(light)
}
const dirs=['E','SE','S','SW','W','NW','N','NE']
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const {sin,cos,PI,max,min}=Math
const clamp=x=>max(0,min(1,x)),ease=x=>clamp(x)**2*(3-2*clamp(x))
const lerp=(v,a,b)=>a+(b-a)*v
const stage=document.createElement('canvas');stage.width=stage.height=256
const c=stage.getContext('2d',{willReadFrequently:true})
const sample=(t,arr)=>{
 for(let i=1;i<arr.length;i++)if(t<=arr[i][0])return lerp(ease((t-arr[i-1][0])/(arr[i][0]-arr[i-1][0])),arr[i-1][1],arr[i][1])
 return arr.at(-1)[1]
}
function restPose(o){
 const nodes=[];o.traverse(n=>nodes.push([n,n.position.clone(),n.quaternion.clone(),n.scale.clone()]))
 return ()=>nodes.forEach(([n,p,q,s])=>{n.position.copy(p);n.quaternion.copy(q);n.scale.copy(s)})
}
function rod(parent,rad,col,r2=rad){
 const mesh=new T.Mesh(new T.CylinderGeometry(r2,rad,1,7),new T.MeshStandardMaterial({color:col,roughness:.68}))
 parent.add(mesh)
 return (a,b,on=true)=>{
  mesh.visible=on;mesh.position.copy(a).lerp(b,.5);mesh.scale.y=a.distanceTo(b)
  mesh.quaternion.setFromUnitVectors(V(0,1),b.clone().sub(a).normalize())
 }
}
function marker(o){const m=new T.Object3D;m.name='ReleasePoint';o.add(m);return m}
function rigid(o,meta,dim){
 const {base,unit,groups}=meta.mask,anchor=V(...base)
 const loc=(x,y,z)=>V(x,y,z).multiplyScalar(unit).add(anchor)
 const raw=Object.entries(groups).flatMap(([name,pts])=>pts.map(v=>[name,V(...v)])),jobs=[],found=new Set()
 o.updateMatrixWorld(true)
 o.traverse(mesh=>{
   if(!mesh.isMesh)return
   const p=mesh.geometry.attributes.position
   for(let i=0;i<p.count;i++){
     const u=V().fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld)
     const item=raw.find(([_,v])=>v.distanceToSquared(u)<1e-12)
     if(!item)continue
     found.add(item[0]);jobs.push({p,i,v:u,name:item[0],inv:mesh.matrixWorld.clone().invert()})
   }
 })
 for(let k in groups)if(!found.has(k))throw Error('Source mismatch '+meta.assetId+' '+k)
 const archer=!!groups.arrow,back=!!groups.bow,riding=!!groups['hoof1/1']
 const key=archer?'arrow':groups.seal?'seal':groups.log?'log':groups.sail?'sail':meta.assetId.includes('abbasid')?'shield':'sword'
 const pts=jobs.filter(a=>a.name===key).sort((a,b)=>b.v.x-a.v.x),hit=back?pts.at(-1):pts[0]
 const tip=o.getObjectByName('ReleasePoint')||marker(o)
 const home=tip.position.clone()
 return (k,t,{beat,w,wave,march,charge:q,snap:s,fall:f,hit:h,strike})=>{
   const swing=.18*beat+1.02*q-.63*s+.24*h-.84*f
   const pull=strike?(t<meta.releaseTime?1-q:1.4):1
   const push=.068*w-.18*q+.176*s-.05*h
   for(const job of jobs){
     const {p,i,v,name,inv}=job,u=v.clone(),a=(v.x-anchor.x)/unit,b=(v.y-anchor.y)/unit,z=(v.z-anchor.z)/unit
     if(name.startsWith('hoof')||name.startsWith('foot')){
       const leg=name.startsWith('hoof'),[side,j]=name.slice(4).split('/').map(Number)
       const m=leg?j*side:side
       const A=loc(leg?.38*side:0,leg?.71:.51,0)
       u.sub(A).applyAxisAngle(V(0,0,1),m*(beat*.34+.27*f+.1*q-.08*s)).add(A)
     }else if(name==='string'||name==='arrow'||name==='draw'){
       const d=back?-1:1
       let dyn=name==='string'?clamp(back?(a+.61)/.64:(.515-a)/.34):name==='draw'?clamp(back?(.25+z)/.51:(.38-z)/.41):1
       u.x+=d*(.24*pull+.028*beat)*dyn*unit
       if(name==='arrow'&&strike&&t>=meta.releaseTime)u.copy(loc(back?-.71:.5,back?1.5:.93,back?.28:.32))
     }else if(name==='log'||name==='rope'){
       const v=name==='log'?1:clamp((1.17-b)/.4)
       u.x+=push*unit*v;u.y+=push*push*.74*unit*v
     }else if(name==='flag'){u.z+=unit*(.14*beat+.19*q-.11*h)*clamp(b-.8)}
     else if(name==='seal'||name==='paper'){u.y+=unit*(name==='seal'?(.045*w+.37*q-.012*s+.08*h):(.056*beat+.15*s+.081*q+.053*h))}
     else if(name==='stakes'){u.y+=unit*(.04*w-.09*q+.25*s-.14*f)}
     else if(name==='sail'){u.z+=unit*Math.abs(a)*(.23*beat+.47*q-.45*s+.2*h-.8*f)}
     else if(name.startsWith('oar')){u.x+=unit*clamp((Math.abs(z)-.27)/.34)*(.26*w-.29*q+.34*s-.1*h+.28*f)}
     else if(name==='shield'){u.x+=unit*(.032*beat-.13*q+.19*s-.07*h);u.y+=unit*(.062*w+.096*q-.23*f)}
     else if(!archer&&(name==='sword'||name==='free')){
       const p=loc(riding?-.05:0,riding?1.29:.924,0)
       u.sub(p).applyAxisAngle(V(0,0,1),swing*(name==='sword'?1:-.37)).add(p)
     }
     if(job===hit){
       if(back)tip.position.copy(home)
       else if(archer)tip.position.copy(v)
       else if(name==='sail')tip.position.copy(loc(.97,.68,0))
       else tip.position.copy(u)
     }
     u.applyMatrix4(inv);p.setXYZ(i,u.x,u.y,u.z);p.needsUpdate=true
   }
 }
}
function setup(o,meta,source,dim){
 const id=meta.assetId,n=x=>o.getObjectByName(x)
 const rz=(s,v)=>n(s)?.rotateZ(v),rx=(s,v)=>n(s)?.rotateX(v),ry=(s,v)=>n(s)?.rotateY(v)
 const move=(s,x,y,z)=>{const a=n(s);if(a)a.position.add(V(x,y,z).multiplyScalar(dim))}
 let kind=n('ReleasePoint')?'socket':''
 function attach(name,offset,desc){
    if(kind)return
    const a=n(name)||o,tip=marker(a)
    const target=V(...offset).multiplyScalar(dim)
    // Project artist intent onto a vertex of the named moving part, in bind space.
    o.updateWorldMatrix(true,true)
    const inv=a.matrixWorld.clone().invert()
    let nearest=Infinity
    o.traverse(m=>{
      if(!m.isMesh)return
      const g=m.geometry
      for(let j=0;j<g.attributes.position.count;j++){
        if(m.isSkinnedMesh?m.skeleton.bones[g.attributes.skinIndex.getX(j)]!==a:m!==a)continue
        const local=V().fromBufferAttribute(g.attributes.position,j).applyMatrix4(m.matrixWorld).applyMatrix4(inv)
        const dist=local.distanceToSquared(target)
        if(dist<nearest){nearest=dist;tip.position.copy(local)}
      }
    })
    if(nearest===Infinity)throw Error(id+' bind point not found '+name)
    kind=name+' surface contact'
 }
 if(id==='boss_bela')attach('Weapon',[.10,.17,0],'weapon pivot offset')
 if(id==='boss_hojo')attach('BladeR',[.13,.1,0],'starboard blade offset')
 const run=(k,t,{wave,beat,fall:f,hit:h,charge:q,snap:s})=>{
   const march=k==='March',strike=k==='Attack',w=march?cos(wave):0,sw=q-s
   if(id==='boss_baghdad'){
     rz('CastingHand',.22*beat+.93*q-.49*s-.39*h-1.2*f)
     rz('DefenderGun',.04*w+.29*q-.12*s-.63*f)
     move('DefenderGun',-.063*s,.012*beat,0)
     const gate=meta.phase===1?'GateShield':'BrokenGate'
     rz(gate,.05*beat+.14*q-.21*s+.18*h-.89*f);move(gate,.036*s,-.1*f,0)
     rz('Guard',.04*beat-.06*q+.09*h)
   }else if(id==='boss_bela'){
     rz('Leg1',.3*beat+.38*f);rz('Leg-1',-.3*beat-.24*f)
     rz('Arm-1',.21*beat+1.06*q-.49*s-.39*h-.86*f)
     rz('Hand-1',.10*w+.23*q-.21*s-.24*f)
     rz('Body',.037*beat+.14*q-.13*s+.22*h+.23*f)
     rx('Cloak',.17*w+.25*q-.17*h+.38*f)
     if(n('IceWall'))n('IceWall').scale.y*=1+.07*w+.15*q-.1*s-.58*f
   }else if(id==='boss_hojo'){
     rz('BladeR',.25*beat+1.08*q-.61*s+.33*h-.98*f)
     rz('BladeL',-.23*beat+.67*q-.55*s-.34*h-1.21*f)
     for(const [i,name] of ['ForeSail','SternSail'].entries()){
       ry(name,(i?-1:1)*(.32*beat+.38*q-.27*s+.24*h))
       rx(name,.14*w-.32*f);rz(name,.09*h-.77*f)
     }
     ry('Gale',wave+.37*q-.76*s-.37*h-.4*f)
   }else more(k,t,{wave,beat,fall:f,hit:h,charge:q,snap:s,march,strike,w,sw})
 }
 const staticDrive=meta.mask?rigid(o,meta,dim):null
 if(staticDrive)kind=kind||'articulated mesh anchor'
 const draw=id==='hero_jebe'?jelmeDraw(o):null
 if(!kind){
   const pick=['TrunkCurl','Trunk','Scimitar','Blade','Lance','Shield','Rus0Weapon','Weapon'].find(x=>n(x))
   if(!pick)throw Error('anchor '+id)
   attach(pick,pick==='Trunk'||pick==='TrunkCurl'?[.05,-.09,0]:[.14,.06,0],pick+' action offset')
 }
 const rim=n('WheelForeR')?.geometry?.attributes?.position
 const rim0=rim?.array.slice()
 const more=(k,t,{wave,beat,fall:f,hit:h,charge:q,snap:s,march,strike,w,sw})=>{
  if(staticDrive)return staticDrive(k,t,{wave,beat,fall:f,hit:h,charge:q,snap:s,march,strike,w,sw})
  const swing=.18*beat+.87*q-.53*s+.24*h-.8*f
  const shot=strike&&t>=meta.releaseTime
  if(n('Trunk')){
    for(const [a,j] of [['L',1],['R',-1]]){
      rz('Front'+a,j*.27*beat+.12*q-.12*s-.44*f)
      rz('Back'+a,-j*.26*beat+.14*h+.42*f)
      ry('Ear'+a,j*(.17*w+.29*q-.19*s+.4*h))
    }
    rz('Head',.06*w+.14*q-.12*s+.06*h-.32*f)
    rz('Trunk',.19*beat+1.08*q-.27*s-.18*h+.38*f)
    rz('TrunkCurl',.17*w+.43*q-.34*s-.31*h-.27*f)
    rz('MalletArm',swing);rz('RestArm',-.49*swing)
    rz('Mahout',.1*w+.22*q-.1*h-.49*f);rz('Howdah',.03*w+.089*h-.3*f)
  }else if(n('Rus0Body')||n('GuardBody')){
    for(let [i,p] of (n('GuardBody')?['Guard']:['Rus0','Rus1','Rus2']).entries()){
      rz(p+'Arm',swing*(1-.1*i));rz(p+'GuardArm',.16*beat-.27*q+.32*s-.21*h)
      rz(p+'Body',.028*w+.06*q-.05*s+.127*h-.38*f)
    }
    ry('Banner',.34*beat+.35*q-.19*h)
    rz('Launcher',.14*q-.047*s)
    for(let i=0;i<4;i++)if(n('Rocket'+i))n('Rocket'+i).scale.multiplyScalar(shot?.00001:1)
  }else if(n('Ox')){
    rz('OxHead',.105*beat-.18*q+.098*s+.137*h-.48*f)
    rz('Launcher',.12*q-.06*s+.04*h)
    for(let i=0;i<9;i++)if(n('Rocket'+i))n('Rocket'+i).scale.multiplyScalar(shot?.00001:1)
  }else if(n('Barrel')){
    rz('Barrel',.27*q-.096*s-.21*h-.66*f);rz('Lookout',.23*beat-.4*q+.3*s-.51*f)
    rz('Shield',.03*w+.18*q-.26*h-.65*f)
    for(let a of ['ForeL','RearL','RearR'])rz('Wheel'+a,-wave)
    if(rim){for(let i=0;i<rim.count;i++){
       const x=rim0[3*i],y=rim0[3*i+1],z=rim0[3*i+2]
       if(Math.hypot(x,y)<.064&&Math.abs(z)<.033)rim.setXYZ(i,x*cos(wave)+y*sin(wave),y*cos(wave)-x*sin(wave),z)
    }rim.needsUpdate=true}
  }else if(n('BlessArm')){
    rz('BlessArm',swing);rz('GripArm',.15*beat+.22*q-.37*s+.24*h-.69*f)
    ry('Halo',wave+.63*q+.47*s);rz('Body',.06*w+.09*q-.13*s+.14*h-.31*f)
  }else if(n('Stock')){
    rz('Stock',.074*beat+.18*q-.056*s+.16*h-.67*f)
    move('Stock',-.047*s,0,0);n('Bolt').visible=!shot
    rz('Torso',.044*w+.082*q-.11*s+.14*h-.41*f)
  }else if(n('KnifeArm')){
    rz('KnifeArm',.06*beat+.087*q-.088*s-.056*h-.23*f)
    rz('Body',.04*w+.22*q-.145*s+.17*h-.17*f)
    rz('Head',.09*beat-.09*q+.16*h-.14*f)
  }else if(n('SwordArm')||n('PikeArm')||n('GuardArm')||n('WolfBody')){
    rz('SwordArm',swing);rz('PikeArm',.42*swing)
    rz('GuardArm',.053*beat-.063*q+.067*s-.061*h)
    rz('Rider',.04*w+.14*q-.16*s+.11*h-.41*f)
    rz('Lance',n('WolfBody')?.48*swing:0);rz('WolfHead',.16*w+.21*q-.31*s+.13*h-.21*f)
    ry('Brush',.39*beat+.47*q-.38*s-.21*h);ry('Mantle',.18*beat+.29*q-.17*h)
    for(let a of ['BladeArc','LionEcho'])if(n(a)){n(a).visible=!f&&(!strike||a==='LionEcho'||shot);n(a).scale.multiplyScalar(.84+.1*w+.16*s)}
  }else{
    if(draw)draw(strike&&!shot?q:shot?clamp(1-(t-meta.releaseTime)*3):0,shot)
    else{
      rz('Arm-1',swing*.77);rz('Hand-1',.24*sw-.22*f)
      if(id!=='hero_rum_sultan')rz('Arm1',-.46*swing)
    }
    rz('Body',.043*beat+.113*q-.125*s+.19*h-.33*f)
    rz('Head',.05*w-.06*q+.075*h-.17*f);ry('Cloak',.19*w+.2*q-.26*h)
    rz('Leg1',.22*beat+.3*f);rz('Leg-1',-.22*beat-.39*f)
  }
  for(const [a,j] of [['L',1],['R',-1]]){
    rz('Fore'+a,j*.32*beat+.15*q-.094*s-.29*f)
    rz('Hind'+a,-j*.28*beat+.18*h+.37*f)
    rz('Wing'+a,j*(.11*w+.13*q-.1*h))
  }
 }

 if(!kind)throw Error('missing release '+id)
 run.kind=kind;return run
}
export async function bake(meta){
 const {tile,nominal,assetId:id,releaseTime:R}=meta,clips={March:.64,Attack:.9,Hit:.32,Fall:.54}
 const source=await new GLTFLoader().loadAsync('/assets/'+meta.path)
 const o=source.scene,outer=new T.Group,body=new T.Group
 scene.add(outer);outer.add(body);body.add(o)
 const size=new T.Box3().setFromObject(o,true).getSize(V()),dim=Math.max(...size.toArray())
 outer.scale.setScalar(nominal/dim)
 const reset=restPose(body)
 const drive=setup(o,meta,source,dim)
 const dest=document.createElement('canvas')
 const cols=14;dest.width=cols*tile;dest.height=16*tile
 const paint=dest.getContext('2d')
 
 const ts={March:[0,.08,.16,.24,.32,.4,.48,.56],Attack:[0,R*.3,R*.6,R*.84,R-.018,R,R+.078,R+.207,.9].map(n=>+n.toFixed(4)),Hit:[0,.09,.19,.32],Fall:[0,.09,.18,.27,.36,.46,.54]}
 const frames=[],releases={}
 for(const [di,id] of dirs.entries()){
  const a=di*Math.PI/4+(meta.back?Math.PI:0)
  outer.rotation.y=-Math.atan2(Math.sin(a)/Math.sin(v),Math.cos(a))
  for(const [clip,times] of Object.entries(ts)){
   for(const time of times){
    reset()
    const k=clip,t=time,hit=k==='Hit'?sample(t,[[0,0],[.09,1],[.19,-.28],[.32,0]]):0
    const wave=k==='March'?t*2*PI/.64:0,fall=k==='Fall'?ease(t/.54):0
    const charge=k==='Attack'?sample(t,[[0,0],[R*.78,1],[R-.018,1],[R,0],[.9,0]]):0
    const snap=k==='Attack'?sample(t,[[0,0],[R-.018,0],[R,1],[R+.2,0]]):0
    drive(k,t,{beat:sin(wave),wave,fall,charge,snap,hit})
    if(!drive.clips){
      body.rotation.x=(meta.assetId.startsWith('hero')||meta.assetId.includes('skirmisher')||meta.assetId.includes('assassin')?.25:-1.43)*fall+.095*hit
      body.rotation.z=.094*hit-.043*snap+(meta.assetId!=='hero_muqali'&&meta.assetId.startsWith('hero')||meta.assetId.includes('skirmisher')||meta.assetId.includes('assassin')?1.43*fall:meta.assetId==='hero_muqali'?1.28*fall:0)
      outer.updateMatrixWorld(true)
      body.position.y-=new T.Box3().setFromObject(body,true).min.y/outer.scale.x
    }
    outer.updateMatrixWorld(true);r.render(scene,camera)
    c.clearRect(0,0,256,256);c.drawImage(r.domElement,0,0)
    let x0=256,y0=256,x1=0,y1=0
    const data=c.getImageData(0,0,256,256).data
    for(let k=3;k<data.length;k+=4)if(data[k]){
      let x=k>>2&255,y=k>>10
      x0=Math.min(x,x0);y0=Math.min(y,y0);x1=Math.max(x,x1);y1=Math.max(y,y1)
    }
    if(Math.max(x1-x0,y1-y0)>tile-11||x0<1||y0<1||x1>254||y1>254||x1<=x0)throw Error([id,clip,time,x0,y0,x1,y1].join(' '))
    const dx=Math.round((x1+x0-tile)/2),dy=Math.round((y1+y0-tile)/2)
    const i=frames.length,frame={dir:id,clip,t:time,x:i%cols*tile,y:Math.floor(i/cols)*tile,px:128-dx,py:128-dy}
    paint.drawImage(stage,dx,dy,tile,tile,frame.x,frame.y,tile,tile)
    if(clip==='Attack'&&time===meta.releaseTime){
      const p=o.getObjectByName('ReleasePoint').getWorldPosition(new T.Vector3()).project(camera)
      releases[id]={i,dx:+(128*p.x).toFixed(4),dy:+(-128*p.y).toFixed(4)}
    }
    frames.push(frame);
   }
  }
 }
 scene.remove(outer);o.traverse(x=>{if(x.isMesh){x.geometry.dispose();x.material.dispose()}})
 return {base64:dest.toDataURL().split(',')[1],sheet:{releaseKind:drive.kind,modelLevel:meta.modelLevel,file:meta.file,assetId:meta.assetId,level:meta.level,phase:meta.phase??null,source:meta.path,sha256GLB:meta.sha256,width:dest.width,height:dest.height,tile,nominal,dirs,clips,times:ts,releaseTime:meta.releaseTime,releases,frames}}
}