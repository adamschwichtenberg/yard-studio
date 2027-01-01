/* vectors and small sums shared by the planting-bed models */
import * as THREE from "three";

export const V = (x = 0, y = 0, z = 0)=>new THREE.Vector3(x, y, z);
export const UP = V(0, 1, 0), GOLD = 2.399963, TAU = Math.PI*2;
export const clamp = (v, a, b)=>Math.max(a, Math.min(b, v));
export const lerp = (a, b, t)=>a + (b - a)*t;
export function perp(d){
  const s = V().crossVectors(d, Math.abs(d.y) < .95 ? UP : V(1, 0, 0));
  return s.normalize();
}
export const polar = (a, r, y = 0)=>V(Math.cos(a)*r, y, Math.sin(a)*r);

