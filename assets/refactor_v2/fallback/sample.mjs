// All positions in CSS px. The controller owns time, state and one-shot logic.
export function direction(map,dx,dy,last='E'){
  if(dx===0&&dy===0)return last
  return map.dirs[(Math.round(Math.atan2(dy,dx)*4/Math.PI)+8)%8]
}
export function frame(map,dir,clip,t){
  const keys=map.times[clip]
  if(!keys||!map.dirs.includes(dir))throw Error('No atlas sequence for '+dir+' / '+clip)
  const at=Math.max(0,t)%(clip==='March'?map.clips.March:Infinity)
  let idx=map.dirs.indexOf(dir)*(map.frames.length/map.dirs.length)
  for(const [name,seq] of Object.entries(map.times)){
    if(name===clip)break
    idx+=seq.length
  }
  for(let j=1;j<keys.length&&keys[j]<=at+1e-9;j++)idx++
  return map.frames[idx]
}
export function draw(ctx,img,map,f,x,y,size){
  const k=size/map.nominal,d=k*map.tile
  ctx.drawImage(img,f.x,f.y,map.tile,map.tile,x-f.px*k,y-f.py*k,d,d)
}
export function release(map,dir,x,y,size){
  const p=map.releases[dir],k=size/map.nominal
  return {x:x+p.dx*k,y:y+p.dy*k}
}
