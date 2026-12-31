// Create once on a fresh SkeletonUtils.clone. Distances below are in Body space.
// This helper owns the draw arm and bow. It never dispatches a game event.
export function jelmeDraw(scene) {
  const bone = name => {
    const o = scene.getObjectByName(name)
    if (!o) throw Error('Missing Jelme node '+name)
    return o
  }
  const body = bone('Body'), upper = bone('Arm1'), fore = bone('Hand1')
  const bow = bone('Weapon'), arrow = bone('Arrow')
  const vec = () => body.position.clone().set(0,0,0)
  const pos = o => body.worldToLocal(o.getWorldPosition(vec()))
  const quat = o => o.getWorldQuaternion(body.quaternion.clone())
  const rel = o => quat(body).invert().multiply(quat(o))
  const unit = (a,b) => b.clone().sub(a).normalize()
  scene.updateWorldMatrix(true,true)
  const a = pos(upper), b = pos(fore), p = pos(bone('DrawGrip'))
  const ab = unit(a,b), bp = unit(b,p), ap = unit(a,p)
  const pole = ab.clone().addScaledVector(ap,-ab.dot(ap)).normalize()
  const l1 = a.distanceTo(b), l2 = b.distanceTo(p)
  const q1 = rel(upper), q2 = rel(fore)
  const arrowRest = arrow.position.clone(), arrowScale = arrow.scale.clone()
  const span = pos(bone('TipHigh')).distanceTo(pos(bone('TipLow')))
  const limbs = ['High','Low'].map(end => {
    const string = bone('String'+end), len = pos(string).distanceTo(p)
    return {string,len,base:rel(string),dir:unit(pos(string),p)}
  })
  const align = (obj,dir,next,base) => obj.quaternion.copy(rel(obj.parent).invert()
    .multiply(base.clone().setFromUnitVectors(dir,next)).multiply(base))
  return function pose(draw=0, released=false) {
    const t = Math.max(0,Math.min(1,draw))
    // Full draw moves the nock towards the cheek. Release brings it back to brace height.
    arrow.position.copy(arrowRest)
    arrow.position.x -= .203*t*span
    arrow.scale.copy(arrowScale).multiplyScalar(released ? .00001 : 1)
    const hand = pos(arrow)
    if (released) arrow.position.x = arrowRest.x + .142*span
    const n = pos(arrow), u = unit(a,hand), d = hand.distanceTo(a)
    if (d>l1+l2+.00001 || d<Math.abs(l1-l2)) throw Error('Jelme bow out of reach')
    const x = (l1*l1-l2*l2+d*d)/(2*d)
    const v = pole.clone().addScaledVector(u,-pole.dot(u)).normalize()
    const elbow = a.clone().addScaledVector(u,x).addScaledVector(v,Math.sqrt(Math.max(0,l1*l1-x*x)))
    align(upper,ab,unit(a,elbow),q1)
    align(fore,bp,unit(elbow,hand),q2)
    for (const {string,len,base,dir} of limbs) {
      align(string,dir,unit(pos(string),n),base)
      string.scale.y = pos(string).distanceTo(n)/len
    }
    body.updateWorldMatrix(true,true)
    return bone('ReleasePoint')
  }
}
