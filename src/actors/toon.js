// Shared cel look: 3-step toon ramp + inverted-hull ink outline. Everything on the fight plane uses this.
import * as THREE from 'three';
let ramp;
function gradient() {
  if (ramp) return ramp;
  ramp = new THREE.DataTexture(new Uint8Array([95, 170, 255]), 3, 1, THREE.RedFormat);
  ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;
  return ramp;
}
export const INK = 0x0b0d1a;
export function toon(color, opts = {}) {
  return new THREE.MeshToonMaterial({ color, gradientMap: gradient(), ...opts });
}
export function glow(color, opts = {}) { return new THREE.MeshBasicMaterial({ color, toneMapped: false, ...opts }); }
const inkMats = new Map();
export function inkMaterial(width = 0.018) {
  if (inkMats.has(width)) return inkMats.get(width);
  const m = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <begin_vertex>',
      `vec3 transformed = position + normalize(normal) * ${width.toFixed(4)};`);
  };
  m.customProgramCacheKey = () => 'ink' + width;
  inkMats.set(width, m); return m;
}
// Adds an outline child sharing the mesh's geometry. Hard-edged geometry should have smooth normals to avoid gaps.
export function ink(mesh, width = 0.018) {
  const o = new THREE.Mesh(mesh.geometry, inkMaterial(width));
  o.userData.isInk = true; o.castShadow = o.receiveShadow = false; mesh.add(o); return mesh;
}
