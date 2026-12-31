// Independent review math in the producer's logical units, no game imports.
export function segmentDistance(p,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy,t=l?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/l)):0;return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy)}
export function pointRouteDistance(p,points){return Math.min(...points.slice(1).map((b,i)=>segmentDistance(p,points[i],b)))}
export function coverageIntervals(center,radius,points){
  const result=[];let along=0;
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);if(!length)continue;
    const ux=dx/length,uy=dy/length,px=center[0]-a[0],py=center[1]-a[1],parallel=px*ux+py*uy,perp2=Math.max(0,px*px+py*py-parallel*parallel);
    if(perp2<=radius*radius){const half=Math.sqrt(radius*radius-perp2),start=Math.max(0,parallel-half),end=Math.min(length,parallel+half);if(end>start)result.push({segment:i-1,start:along+start,end:along+end,length:end-start})}
    along+=length;
  }return result;
}
export function overlapLength(a,b){let total=0;for(const x of a)for(const y of b)total+=Math.max(0,Math.min(x.end,y.end)-Math.max(x.start,y.start));return total}
export function padReview(points,width,pads,range){
  return pads.map(p=>{const intervals=coverageIntervals([p.x,p.y],p.range??range,points),roadDistance=pointRouteDistance([p.x,p.y],points);return {id:p.id,roadDistance,clearance:roadDistance-width/2-(p.radius??0),coverage:intervals.reduce((n,s)=>n+s.length,0),intervals}});
}
