// Create once per SkeletonUtils.clone(). No clock or game events.
export function trebuchet09(instance) {
  const get=n=>{const p=instance.getObjectByName(n);if(!p)throw Error(n);return p}
  const release=get('ReleasePoint'),stone=get('Stone'),scale=stone.scale.clone()
  const joints=['Boom','BallastL','BallastR','Sling'].map(get)
  const rest=joints.map(b=>b.quaternion.clone())
  return function pose(angle=0, released=false) {
    const a=Math.max(-0.16,Math.min(0.16,angle))
    joints.forEach((o,i)=>{o.quaternion.copy(rest[i]);o.rotateZ(i?-a:a)})
    stone.scale.copy(scale).multiplyScalar(released ? .00001:1)
    instance.updateWorldMatrix(true,true)
    return release
  }
}
