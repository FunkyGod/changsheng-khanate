import { CFG } from './data.js';
import { DisplayName } from './names.js';
export const HERO_ULT_NAME = {};
CFG.heroes.forEach(h => { HERO_ULT_NAME[h.id] = DisplayName('skill.ult.' + h.id, h.id); });
export function heroUltMult(hid, s) {
  const h = s && s.heroes && s.heroes[hid] ? s.heroes[hid] : { level: 1, stars: 1 };
  return (1 + 0.045 * ((h.level || 1) - 1)) * (1 + 0.08 * ((h.stars || 1) - 1));
}
