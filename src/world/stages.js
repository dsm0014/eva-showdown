// Stage registry. createStage(scene, id) -> { update(dt, time, camera), dispose(), root, id }
import harbor from './stages/harbor.js';
import lighthouse from './stages/lighthouse.js';
import dredge from './stages/dredge.js';
import iceroad from './stages/iceroad.js';
import rooftop from './stages/rooftop.js';
import studio from './stages/studio.js';
import standingsea from './stages/standingsea.js';
import { Stage } from './kit.js';

const BUILD = { harbor, lighthouse, dredge, iceroad, rooftop, studio, standingsea };
export const stageIds = Object.keys(BUILD);
export function createStage(scene, id) {
  const s = new Stage(scene); s.id = BUILD[id] ? id : 'harbor'; BUILD[s.id](s); return s;
}
