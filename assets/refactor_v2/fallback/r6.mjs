// No network or timing side effects. Only the map frame identifies the release socket.
import {mergeSheets} from './r2.mjs'
export {sampleR2,direction,draw,release} from './r2.mjs'
export function keyR6(assetId,level=1,phase){
  const n=assetId.startsWith('boss_') ? (phase || level || 1) : Math.min(3, level || 1)
  return assetId+':'+n
}
export function sheetsR6(baseLists,heavy,additionalLists){
  const index=mergeSheets(...baseLists,...additionalLists)
  if(heavy){
    const {key,supersedes:s,replacement:r}=heavy,old=index.get(key)
    if(!old||s.sha256!==old.sha256||s.mapSha256!==old.mapSha256||key!==r.assetId+':'+r.level)throw Error('HEAVY07 source mismatch')
    index.set(key,r)
  }
  return index
}
