// Storm forms entry point. See docs/ARCHITECTURE.md (ACTORS) for the contract; one builder per fighter in ./forms/.
import * as THREE from 'three';
import { byId } from '../data/cast.js';
import { Thunderhead } from './forms/thunderhead.js'; import { Kestrel } from './forms/kestrel.js'; import { Orrery } from './forms/orrery.js'; import { Mudslide } from './forms/mudslide.js'; import { Whiteout } from './forms/whiteout.js';
import { Aerial } from './forms/aerial.js'; import { OldFog } from './forms/oldfog.js'; import { Noon } from './forms/noon.js'; import { Doldrum } from './forms/doldrum.js'; import { Eclipse } from './forms/eclipse.js';
const BUILD = { wick: Thunderhead, marisol: Kestrel, imke: Orrery, bastian: Mudslide, sunniva: Whiteout, static: Aerial, osei: OldFog, voss: Noon, lenka: Doldrum, ansel: Eclipse };
export function createForm(id, skinIndex = 0, front = 'surge') {
  const c = byId[id] || byId.wick, skin = c.skins[skinIndex] || c.skins[0], F = new BUILD[c.id](skin.form, front === 'eye' ? 'eye' : 'surge');
  F.root.name = `form:${c.id}:${front}`;
  return {
    root: F.root, id: c.id, front,
    update(f, dt, time) { F.update(f, Math.min(.05, Math.max(0, dt)), time); },
    anchor(name) { const o = F.anchors[name] || F.anchors.chest; return o.getWorldPosition(new THREE.Vector3()); },
    setFlash(a) { F.k.u.uFlash.value = Math.min(1, Math.max(0, a)); },
    dispose() { F.dispose(); },
  };
}
