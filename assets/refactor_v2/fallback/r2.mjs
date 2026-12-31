// Optional pure adapter. No fetch on import and no battle timers.
import { frame, release, draw, direction } from './sample.mjs'
export { release, draw, direction }
export function mergeSheets(...lists) {
  const index = new Map()
  for (const m of lists.flat()) {
    const key = m.assetId + ':' + m.level
    if (index.has(key)) throw Error('Duplicate atlas ' + key)
    index.set(key, m)
  }
  return index
}
export function lookup(sheets, assetId, level = 1, phase) {
  const key = assetId + ':' + (assetId === 'boss_jalal' ? phase ?? level : level)
  return sheets.get(key) ?? null
}
// Elapsed is simulation time relative to clip entry. Only use the bool gate on
// a true engine charge, never start a battle event from a frame crossing.
export function sampleR2(map, dir, clip, elapsed, released) {
  if (clip === 'Idle' || !map.times[clip]) {
    clip = map.times.March ? 'March' : 'Attack'
    if (clip !== 'March') elapsed = 0
  }
  if (clip === 'Attack' && released != null) {
    if (!released && map.releaseTime === 0) return frame(map,dir,'March',0)
    elapsed = released ? Math.max(map.releaseTime,elapsed) : Math.min(map.releaseTime-1e-5,elapsed)
  }
  return frame(map, dir, clip, elapsed)
}

