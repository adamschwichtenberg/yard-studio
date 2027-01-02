import * as THREE from 'three';
import { Tree as EzTree } from '@dgreenheck/ez-tree';
import { SPECIES, LEAF, BARK, speciesFor } from './species.js';
import { growBroadleaf } from './grow.js';
import { leafCard, flowerCard, bractCard } from './leafArt.js';
import { barkMaps } from './barkMaps.js';
import { TINT_SHIFT, mixHex, tintCalendar } from './tint.js';
import { MAPLES, MAX_STAGES, mapleKey, seasonStages, seasonTime } from './maples.js';
import { sprayCard, sprayGeometry } from './mapleLeaf.js';
import { coniferModel, coneOrnaments, photoLift, yearTime } from './conifers.js';
import { growVariety } from './coniferFrames.js';
import { fitShoot, shootArt } from './needles.js';
import { samaraCard } from './samara.js';
import { leafLitter } from '../scene/ground.js';

/*
 * Botanical trees for the planner. Each tree is grown from its species
 * profile (grow.js), then dressed with:
 *   - bark: tapered tubes along every branch chain, scanned bark textures
 *   - leaves: one instance per leaf, true to the species' shape and size,
 *     lit from both sides (pale undersides, light glowing through)
 *   - conifer shoots: needle or scale sprays along the branchlets
 *   - ornaments: blossoms, panicles, bracts, catkins, fruit, acorns, pods, cones
 *
 * Seasons change instance scales, not geometry: leaves expand after leaf-out,
 * turn from the outside in, and fall a few at a time; flowers open and drop;
 * fruit hangs on into winter. Shadows follow because the shadow pass renders
 * the same instances.
 */

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/* One sun for every leaf material: world direction toward the sun and its colour. */
export const SUN = { uSunDir: { value: new THREE.Vector3(0.3, 0.8, 0.2).normalize() }, uSunColor: { value: new THREE.Color(1, 0.96, 0.9) } };

/* ------------------------------------------------------------ geometry helpers */

class Buf {
  constructor() {
    this.pos = [];
    this.nor = [];
    this.uv = [];
    this.idx = [];
    this.young = null; // share of young wood per vertex, for trees with coloured twigs
  }
  get count() {
    return this.pos.length / 3;
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    if (this.young) g.setAttribute('aYoung', new THREE.Float32BufferAttribute(this.young, 1));
    g.setIndex(this.count > 65535 ? new THREE.Uint32BufferAttribute(this.idx, 1) : new THREE.Uint16BufferAttribute(this.idx, 1));
    g.computeBoundingSphere();
    return g;
  }
}

/** Tapered tube through pts with per-point radii; UVs in world units so bark texel density is even. */
function tube(B, pts, rs, texSize, flare = 0, young = null) {
  if (pts.length < 2) return;
  const rMax = Math.max(...rs);
  const segs = rMax > 0.6 ? 14 : rMax > 0.25 ? 10 : rMax > 0.08 ? 6 : rMax > 0.035 ? 4 : 3;
  const base = B.count;
  let normal = null;
  let v = 0;
  const wraps = Math.max(1, Math.round((Math.PI * 2 * rMax) / texSize));
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(pts.length - 1, i + 1)];
    const T = V().subVectors(b, a).normalize();
    if (!normal) {
      const ref = Math.abs(T.y) < 0.95 ? V(0, 1, 0) : V(1, 0, 0);
      normal = V().crossVectors(T, ref).normalize();
    } else normal.sub(T.clone().multiplyScalar(normal.dot(T))).normalize();
    const bin = V().crossVectors(T, normal);
    if (i > 0) v += p.distanceTo(pts[i - 1]) / texSize;
    let r = rs[i];
    // Root flare: the base swells into the ground.
    if (flare && p.y < flare) r *= 1 + 0.55 * (1 - p.y / flare) ** 2;
    for (let s = 0; s <= segs; s++) {
      const th = (s / segs) * Math.PI * 2;
      const ox = normal.x * Math.cos(th) + bin.x * Math.sin(th);
      const oy = normal.y * Math.cos(th) + bin.y * Math.sin(th);
      const oz = normal.z * Math.cos(th) + bin.z * Math.sin(th);
      B.pos.push(p.x + ox * r, p.y + oy * r, p.z + oz * r);
      B.nor.push(ox, oy, oz);
      B.uv.push((s / segs) * wraps, v);
      if (young) B.young.push(young(rs[i]));
    }
  }
  const row = segs + 1;
  for (let i = 0; i < pts.length - 1; i++)
    for (let s = 0; s < segs; s++) {
      const a = base + i * row + s;
      const b = a + row;
      B.idx.push(a, a + 1, b, a + 1, b + 1, b); // wound outward, to agree with the normals
    }
}

/** A leaf blade: petiole at the origin, tip at +Y, folded along the midrib and drooping at the tip. */
function leafGeometry(aspect, fold = 0.22, droop = 0.12) {
  const w = aspect / 2;
  const P = [
    [-w, 0, fold * w], [0, 0, 0], [w, 0, fold * w],
    [-w, 1, fold * w - droop], [0, 1, -droop], [w, 1, fold * w - droop],
  ];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 0.5, 0, 1, 0, 0, 1, 0.5, 1, 1, 1], 2));
  g.setIndex([0, 1, 4, 0, 4, 3, 1, 2, 5, 1, 5, 4]);
  g.computeVertexNormals();
  return g;
}
/** Two crossed quads, base at origin, running up +Y: shoots and flowers read from every side. */
function crossGeometry(aspect = 1) {
  const w = aspect / 2;
  const g = new THREE.BufferGeometry();
  const pos = [-w, 0, 0, w, 0, 0, w, 1, 0, -w, 1, 0, 0, 0, -w, 0, 0, w, 0, 1, w, 0, 1, -w];
  const nor = [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0];
  const uv = [0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1];
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
  return g;
}
/* A spray of crabapple flowers: single flowers on a little dome, each facing out its own way. */
function sprayOfFlowers() {
  const pos = [], nor = [], uv = [], idx = [];
  const faces = [[0, 1.3], [0.4, 0.5], [1.7, 0.75], [2.9, 0.35], [4.1, 0.7], [5.3, 0.3]];
  const q = new THREE.Quaternion();
  const Z = V(0, 0, 1);
  faces.forEach(([az, el], f) => {
    const d = V(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el));
    q.setFromUnitVectors(Z, d);
    const h = 0.2 + 0.025 * (f % 3);
    const at = pos.length / 3;
    // Centre pushed in, corners forward: the flower is cupped.
    for (const [x, y, z] of [[0, 0, -0.09], [-1, -1, 0], [1, -1, 0], [1, 1, 0], [-1, 1, 0]]) {
      const p = V(x, y, 0).applyAxisAngle(Z, f * 1.1).multiplyScalar(h).add(V(0, 0, z)).applyQuaternion(q).addScaledVector(d, 0.4);
      pos.push(p.x, p.y + 0.3, p.z);
      nor.push(d.x, d.y, d.z);
      uv.push((x + 1) / 2, (y + 1) / 2);
    }
    for (let k = 1; k <= 4; k++) idx.push(at, at + k, at + (k % 4) + 1);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}
function podGeometry() {
  // Honeylocust pod: a long, flat, twisting strap.
  const B = [];
  const U = [];
  const I = [];
  const n = 12;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const tw = t * Math.PI * 1.3;
    const w = 0.09 * Math.sin(Math.PI * Math.min(1, t * 1.1 + 0.05));
    B.push(Math.cos(tw) * w, -t, Math.sin(tw) * w, -Math.cos(tw) * w, -t, -Math.sin(tw) * w);
    U.push(0, t, 1, t);
    if (i) I.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(B, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}
function coneGeometry() {
  // Spindle: hangs down from its stalk (origin at the top).
  const pts = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    pts.push(new THREE.Vector2(0.22 * Math.sin(Math.PI * Math.min(1, t * 1.05)) ** 0.8 + 0.01, -t));
  }
  return new THREE.LatheGeometry(pts, 8);
}
function acornGeometry() {
  const nut = new THREE.SphereGeometry(0.5, 8, 6);
  nut.scale(0.85, 1.1, 0.85);
  nut.translate(0, -0.6, 0);
  return nut;
}
const GEOS = {};
function sharedGeo(name, make) {
  if (!GEOS[name]) {
    GEOS[name] = make();
    GEOS[name].userData.shared = true;
  }
  return GEOS[name];
}

/* ------------------------------------------------------------ materials */

function foliageMaterial({ map, luma, leaf, fall, under, edge, cut = 0.5, translucency = 0.45, side = THREE.DoubleSide }) {
  const uniforms = {
    uLeafColor: { value: new THREE.Color(leaf) },
    uFallColor: { value: new THREE.Color(fall) },
    uUnder: { value: new THREE.Color(under) },
    uEdge: { value: new THREE.Color(edge ?? 0) },
    uEdgeOn: { value: edge == null ? 0 : 1 },
    uFall: { value: 0 },
    uLumaNorm: { value: 1 / luma },
    uTrans: { value: translucency },
    ...SUN,
  };
  const mat = new THREE.MeshStandardMaterial({ map, alphaTest: cut, side, roughness: 0.62, metalness: 0 });
  mat.userData.uniforms = uniforms;
  mat.customProgramCacheKey = () => 'yard-leaf3';
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float aRand;
        attribute float aAO;
        attribute float aOrder;
        varying float vRand;
        varying float vAO;
        varying float vOrder;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vRand = aRand; vAO = aAO; vOrder = aOrder;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform vec3 uLeafColor;
        uniform vec3 uFallColor;
        uniform vec3 uUnder;
        uniform vec3 uEdge;
        uniform float uEdgeOn;
        uniform float uFall;
        uniform float uLumaNorm;
        uniform float uTrans;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        varying float vRand;
        varying float vAO;
        varying float vOrder;`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        float l = min(dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)) * uLumaNorm, 1.6);
        // Fall colour starts on the outer, sunlit leaves and works inward.
        float turned = smoothstep(vOrder * 0.75, vOrder * 0.75 + 0.35, uFall);
        // A variegated leaf's margin is painted lilac in the texture (more blue than green), and takes its own colour.
        float rim = uEdgeOn * smoothstep(0.0, 0.12, diffuseColor.b - diffuseColor.g);
        vec3 hue = mix(mix(uLeafColor, uEdge, rim), uFallColor * (0.85 + 0.3 * vRand), turned);
        // Leaf-to-leaf variation: a touch warmer or cooler, lighter or darker.
        hue *= mix(vec3(0.9, 0.96, 1.04), vec3(1.06, 1.03, 0.9), vRand) * (0.84 + 0.3 * fract(vRand * 7.31));
        // Undersides are paler (silver maple, aspen, willow).
        if (!gl_FrontFacing) hue = mix(hue, uUnder * (0.55 + 0.45 * l), 0.55 * (1.0 - turned));
        diffuseColor.rgb = hue * l;`)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
        float canopyAO = mix(0.28, 1.0, vAO);
        reflectedLight.indirectDiffuse *= canopyAO;
        reflectedLight.directDiffuse *= mix(0.55, 1.0, vAO);
        // Light through the leaf: back-lit blades glow warm green.
        vec3 sunV = normalize((viewMatrix * vec4(uSunDir, 0.0)).xyz);
        float back = max(0.0, dot(-normal, sunV)) * max(0.0, dot(sunV, normalize(vViewPosition) * -1.0) * 0.5 + 0.5);
        reflectedLight.directDiffuse += diffuseColor.rgb * uSunColor * back * uTrans * mix(0.4, 1.0, vAO);`);
  };
  return mat;
}

/*
 * Maple sprays: the texture is masks (shade, edge, stem), and the leaf colour
 * walks the variety's calendar. Each leaf runs a little ahead of or behind its
 * neighbours; in fall the outer, sunlit ones lead.
 */
function mapleMaterial({ map, luma, color, shoot = false }) {
  const stages = seasonStages(color);
  const pad = (fn) => Array.from({ length: MAX_STAGES }, (_, i) => fn(stages[Math.min(i, stages.length - 1)]));
  const uniforms = {
    uStage: { value: pad((s) => new THREE.Color(s.color)) },
    uSpan: { value: pad((s) => new THREE.Vector2(s.from, s.to)) },
    uStages: { value: stages.length },
    uTime: { value: 0.6 },
    uUneven: { value: color.uneven ?? 0.5 },
    uUnder: { value: new THREE.Color(color.under) },
    uStem: { value: new THREE.Color(color.stem) },
    uEdge: { value: new THREE.Color(color.edge ?? 0) },
    uEdgeOn: { value: color.edge == null ? 0 : color.edgeAmount ?? 1 },
    uTip: { value: new THREE.Color(color.tip?.color ?? 0) },
    uTipSet: { value: new THREE.Vector3(color.tip?.amount ?? 0, ...(color.tip ? color.tip.day.map((v) => v / 100) : [0, 1])) },
    uTipFrom: { value: (color.tip?.from ?? -100) / 100 }, // new growth can appear partway through an evergreen's year
    uLumaNorm: { value: 1 / luma },
    ...SUN,
  };
  const mat = new THREE.MeshStandardMaterial({ map, alphaTest: 0.45, side: THREE.DoubleSide, roughness: shoot ? 0.7 : 0.78, metalness: 0 });
  mat.userData.uniforms = uniforms;
  mat.userData.maple = true;
  mat.customProgramCacheKey = () => (shoot ? 'yard-needles1' : 'yard-maple4');
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float aRand;
        attribute float aAO;
        attribute float aOrder;
        varying float vRand;
        varying float vAO;
        varying float vOrder;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vRand = aRand; vAO = aAO; vOrder = aOrder;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform vec3 uStage[${MAX_STAGES}];
        uniform vec2 uSpan[${MAX_STAGES}];
        uniform int uStages;
        uniform float uTime, uUneven, uEdgeOn, uLumaNorm, uTipFrom;
        uniform vec3 uTip, uTipSet, uUnder, uStem, uEdge, uSunDir, uSunColor;
        varying float vRand;
        varying float vAO;
        varying float vOrder;`)
      .replace('#include <map_fragment>', `
        vec4 mask = texture2D(map, vMapUv);
        diffuseColor.a *= mask.a;
        float l = min(mask.r * uLumaNorm, 1.6);
        vec3 hue = uStage[0];
        for (int i = 1; i < ${MAX_STAGES}; i++) {
          if (i >= uStages) break;
          bool autumn = uSpan[i].x >= 10.0;
          float span = uSpan[i].y - uSpan[i].x;
          float lag = autumn ? vOrder * (0.15 + 0.5 * uUneven) : (vRand - 0.5) * span * uUneven;
          hue = mix(hue, uStage[i], smoothstep(uSpan[i].x + lag, uSpan[i].y + lag, uTime));
        }
        float young = (1.0 - smoothstep(uTipSet.y, uTipSet.z, uTime)) * smoothstep(uTipFrom, uTipFrom + 0.12, uTime);
        float shoot = smoothstep(1.0 - uTipSet.x, 1.3 - uTipSet.x, fract(vRand * 13.7) * 0.5 + 0.5 * vAO + 0.15 * vMapUv.y);
        hue = mix(hue, uTip, young * shoot * step(0.001, uTipSet.x));
        hue *= mix(vec3(0.92, 0.97, 1.04), vec3(1.06, 1.03, 0.92), vRand) * (0.86 + 0.28 * fract(vRand * 7.31));
        ${shoot ? '' : 'if (!gl_FrontFacing) hue = mix(hue, uUnder, 0.4 * (1.0 - smoothstep(10.0, 10.3, uTime)));'}
        hue = mix(hue, uEdge, mask.g * uEdgeOn * 0.85);
        hue = mix(hue, uStem, mask.b);
        diffuseColor.rgb = hue * l;`)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
        reflectedLight.indirectDiffuse *= mix(0.28, 1.0, vAO);
        reflectedLight.directDiffuse *= mix(0.55, 1.0, vAO);
        vec3 sunV = normalize((viewMatrix * vec4(uSunDir, 0.0)).xyz);
        float back = max(0.0, dot(-normal, sunV)) * max(0.0, dot(sunV, normalize(vViewPosition) * -1.0) * 0.5 + 0.5);
        reflectedLight.directDiffuse += diffuseColor.rgb * uSunColor * back * ${shoot ? 0.25 : 0.5} * mix(0.4, 1.0, vAO);`);
    // A shoot's crossed planes stand for a round brush: light it by the brush's shape, not each plane's facing,
    // leaning skyward because needles on a hanging shoot still turn to the light.
    if (shoot) shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0;\nvec3 normal = normalize(normalize(vNormal) + 0.6 * (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);\nvec3 nonPerturbedNormal = normal;');
  };
  return mat;
}
/** The calendar's colour at a moment, for renderers that can't run the shader (photo mode). */
export function mapleColorAt(uniforms) {
  const T = uniforms.uTime.value;
  const c = uniforms.uStage.value[0].clone();
  for (let i = 1; i < uniforms.uStages.value; i++) {
    const { x, y } = uniforms.uSpan.value[i];
    const lag = x >= 10 ? 0.43 * (0.15 + 0.5 * uniforms.uUneven.value) : 0;
    c.lerp(uniforms.uStage.value[i], THREE.MathUtils.smoothstep(T, x + lag, y + lag));
  }
  const tip = uniforms.uTipSet.value;
  const from = uniforms.uTipFrom.value;
  if (tip.x) c.lerp(uniforms.uTip.value, tip.x * 0.6 * (1 - THREE.MathUtils.smoothstep(T, tip.y, tip.z)) * THREE.MathUtils.smoothstep(T, from, from + 0.12));
  return c;
}

function flowerMaterial(map, luma, colors) {
  const uniforms = {
    uC0: { value: new THREE.Color(colors[0]) },
    uC1: { value: new THREE.Color(colors[1]) },
    uC2: { value: new THREE.Color(colors[2] ?? colors[1]) },
    uPhase: { value: 0 },
    uLumaNorm: { value: 1 / luma },
  };
  const mat = new THREE.MeshStandardMaterial({ map, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.8 });
  mat.userData.uniforms = uniforms;
  mat.customProgramCacheKey = () => 'yard-bloom2';
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float aRand;
        varying float vRand;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vRand = aRand;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform vec3 uC0; uniform vec3 uC1; uniform vec3 uC2; uniform float uPhase; uniform float uLumaNorm;
        varying float vRand;`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        float l = min(dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)) * uLumaNorm, 1.5);
        float ph = clamp(uPhase + (vRand - 0.5) * 0.25, 0.0, 1.0);
        vec3 hue = ph < 0.5 ? mix(uC0, uC1, ph * 2.0) : mix(uC1, uC2, ph * 2.0 - 1.0);
        diffuseColor.rgb = hue * l;`)
      // Thin petals pass light: a little glow keeps blossoms reading as
      // white or pink inside a shaded crown instead of going grey.
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += diffuseColor.rgb * 0.22;`);
  };
  return mat;
}

/* ------------------------------------------------------------ seasons */

/** Is day d (days after leaf-out, any sign) inside [from, to], wrapping round the year? */
function windowPhase(d, from, to) {
  const len = to - from;
  let x = (((d - from) % 365) + 365) % 365;
  if (x > len) return -1;
  return x / Math.max(1, len);
}

/** Day of the year for "MM-DD". */
function mdDayOf(md) {
  const [m, d] = md.split('-').map(Number);
  return Date.UTC(2001, m - 1, d) / 86400000 - Date.UTC(2001, 0, 1) / 86400000;
}

/* ------------------------------------------------------------ library */

const DEFAULT_LEAF = 0x46702c;
const DEFAULT_FALL = 0xb5782a;
/** Ornaments that are a tree's fruit, whose color can be its own. */
export const FRUIT = new Set(['pome', 'drupe', 'pod']);
export const DEFAULT_BLOOM = { blossom: [0xb0305a, 0xe89ab4, 0xf2d6de], panicle: [0xc8dc8a, 0xf1f1e2, 0xd8a4a4], smoke: [0x9a7a86, 0xc8a8b4, 0xa89088] };

export class TreeLibrary {
  constructor() {
    this.cache = new Map();
    this.high = false;
    this.bark = {};
  }

  setHighDetail(on) {
    if (this.high === !!on) return false;
    this.high = !!on;
    this.cache.clear();
    return true;
  }
  /** Forget every grown tree, for a library that draws pictures and never needs one twice. */
  forget() {
    this.cache.clear();
  }

  #barkMaterial(kind) {
    if (this.bark[kind]) return this.bark[kind];
    const spec = BARK[kind] || BARK.maple;
    const got = barkMaps(kind);
    const maps = got ? { map: got.map, normalMap: got.normalMap } : this.#scanned(spec.scan || 'oak');
    const color = got?.color || new THREE.Color(got?.tinted ? 0xffffff : spec.tint);
    const mat = new THREE.MeshStandardMaterial({ ...maps, color, roughness: 0.92 });
    if (maps.normalMap) mat.normalScale.set(1.2, 1.2);
    maps.texSize = got?.texSize;
    mat.userData.texSize = maps.texSize || 2.2;
    mat.userData.mean = got?.mean;
    this.bark[kind] = mat;
    return mat;
  }
  #scanned(type) {
    const ez = new EzTree();
    ez.options.bark.type = type;
    ez.options.branch.levels = 0;
    ez.options.leaves.count = 0;
    ez.generate();
    const src = ez.branchesMesh.material;
    const maps = {};
    for (const k of ['map', 'normalMap']) {
      if (!src[k]) continue;
      const t = src[k].clone();
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.needsUpdate = true;
      maps[k] = t;
    }
    return maps;
  }

  #target(sp, shell, dens) {
    // Base leaves on the shoots; the coverage pass adds what it takes to close the crown.
    return Math.round(THREE.MathUtils.clamp(shell * (this.high ? 18 : 9) * (0.5 + 0.6 * dens), 1500, this.high ? 70000 : 32000));
  }

  #grow(t, key, profile, crownBase, draft) {
    const [model, con] = SPECIES[key].conifer ? coniferModel(t, key) : [];
    if (con) return this.#growVariety(t, model, con, profile, crownBase, draft);
    const cv = mapleKey(t);
    const maple = cv && MAPLES[cv];
    const sp = maple ? { ...SPECIES[key], twiggy: maple.foliage.twiggy, ornaments: maple.seeds ? [seedOrnament(maple.seeds)] : [] }
      : t.shape === 'weeping' ? { ...SPECIES[key], weeping: true } : SPECIES[key];
    const H = Math.max(2, t.height);
    const R = Math.max(0.5, t.spread / 2);
    const dens = Math.round(THREE.MathUtils.clamp(t.density ?? 0.85, 0.1, 1) * 20) / 20;
    const variant = (t.id ?? 0) % 4;
    const ck = [key, cv, t.shape, H.toFixed(1), R.toFixed(1), dens, crownBase.toFixed(3), this.high, variant, !!draft, !!t.clump].join('|');
    let g = this.cache.get(ck);
    if (g) return g;
    const cb = H * crownBase;
    const crownH = Math.max(0.5, H - cb);
    let shell = 0;
    for (let i = 0; i < 16; i++) shell += 2 * Math.PI * Math.max(0.3, R * profile(THREE.MathUtils.clamp((i + 0.5) / 16, 0, 1)));
    shell = (shell * crownH) / 16;
    // Drafts (while a slider is moving) grow a fifth of the leaves and skip the coverage pass.
    const target = Math.round(this.#target(sp, shell, dens) * (draft ? 0.2 : 1));
    const p = { key, H, R, cb, fn: profile, dens, sp, shape: t.shape, variant, target, noFill: !!draft, clump: !!t.clump };
    if (maple) {
      const card = sprayCard(cv, maple.leaf, maple.foliage, this.high);
      p.frame = maple.frame;
      p.foliage = maple.foliage;
      p.leaf = { length: card.length, petiole: 0 };
      p.leafArea = card.area;
      p.target = Math.round(target * maple.foliage.fill);
    } else {
      if (sp.frame) p.frame = sp.frame;
      p.target = Math.round(target * (sp.frame?.dress ?? 1));
      p.leaf = LEAF[sp.leaf];
      p.leafArea = leafCard(sp.leaf, this.high).area;
    }
    g = growBroadleaf(p);
    // Coloured young wood fades into bark as a branch thickens past the twig's own size.
    const tw = maple?.twig;
    const young = tw ? (r) => 1 - THREE.MathUtils.smoothstep(r / g.twigR, tw.reach * 0.6, tw.reach) : null;
    this.#dress(g, this.#barkMaterial(barkKey(t, key)).userData.texSize, Math.min(2.5, H * 0.08), young);
    this.#keep(ck, g);
    return g;
  }

  #growVariety(t, cv, con, profile, crownBase, draft) {
    const H = Math.max(0.5, t.height);
    const R = Math.max(0.25, t.spread / 2);
    const dens = Math.round(THREE.MathUtils.clamp(t.density ?? 0.9, 0.1, 1) * 20) / 20;
    const variant = (t.id ?? 0) % 4;
    const ck = [cv, t.shape, H.toFixed(1), R.toFixed(2), dens, crownBase.toFixed(3), this.high, variant, !!draft, con.train && t.train ? JSON.stringify(t.train) : ''].join('|');
    let g = this.cache.get(ck);
    if (g) return g;
    const art = shootArt(cv, fitShoot(con.shoot, H, R), this.high);
    g = growVariety({ key: cv, H, R, cb: H * crownBase, fn: profile, dens, variant, train: con.train ? t.train : null, frame: con.trained && t.train?.mode ? { kind: 'weep', uneven: 0.45, lump: 0.25, ...con.trained } : con.frame, foliage: con.foliage, cones: con.cones?.amount, grownUp: con.growth === 'species', art, high: this.high, draft: !!draft });
    g.art = art;
    g.ornaments = coneOrnaments(con.cones, g.cones);
    this.#dress(g, this.#barkMaterial(barkKey(t, con.species)).userData.texSize, Math.min(1.2, H * 0.06));
    this.#keep(ck, g);
    return g;
  }
  /** Bark and core meshes, built once per growth. */
  #dress(g, texSize, flare, young = null) {
    const B = new Buf();
    if (young) B.young = [];
    g.chains.forEach((c, i) => tube(B, c.pts, c.rs, texSize, i === 0 ? flare : 0, young));
    g.barkGeo = B.geometry();
    g.barkGeo.userData.shared = true;
    if (g.core) {
      g.coreGeo = new THREE.LatheGeometry(g.core, 10);
      g.coreGeo.userData.shared = true;
    }
  }
  #keep(ck, g) {
    this.cache.set(ck, g);
    if (this.cache.size > 60) this.cache.delete(this.cache.keys().next().value);
  }

  /**
   * A tree group for plan tree `t`. profile(u) is the crown radius fraction at
   * height fraction u; crownBase the fraction of height where the crown starts.
   * season: { grow, fall, drop, day } — see app.js seasonNow().
   */
  build(t, { bare = false, draft = false, season = {}, crownBase = 0.25, profile = (u) => Math.sin(Math.PI * u) } = {}) {
    const key = speciesFor(t);
    const sp = SPECIES[key];
    const g = this.#grow(t, key, profile, crownBase, draft);
    const grp = new THREE.Group();
    const inner = new THREE.Group();
    inner.rotation.y = ((t.id ?? 0) * 2.399963) % (Math.PI * 2);
    grp.add(inner);

    const variety = MAPLES[mapleKey(t)];
    const plain = this.#barkMaterial(barkKey(t, key));
    const bark = new THREE.Mesh(g.barkGeo, variety?.twig ? twigMaterial(plain, variety.twig) : plain);
    if (variety?.twig) bark.userData.twigs = true;
    bark.castShadow = bark.receiveShadow = true;
    bark.raycast = () => {};
    inner.add(bark);

    const leafColor = t.tint?.spring ?? t.leaf ?? DEFAULT_LEAF;
    const fallColor = t.fall ?? DEFAULT_FALL;

    const [model, con] = sp.conifer ? coniferModel(t, key) : [];
    if (con) {
      if (!(con.deciduous && bare)) this.#needles(inner, model, con, g, season);
    } else if (!bare && g.leaves.count) {
      const cv = mapleKey(t);
      const maple = cv && MAPLES[cv];
      const tex = maple ? sprayCard(cv, maple.leaf, maple.foliage, this.high) : leafCard(sp.leaf, this.high);
      const mat = maple ? mapleMaterial({ map: tex.map, luma: tex.luma, color: t.tint ? tintCalendar(maple.color, t.tint) : maple.color })
        : foliageMaterial({ map: tex.map, luma: tex.luma, leaf: leafColor, fall: fallColor, edge: sp.edge, cut: LEAF[sp.leaf].cut, under: new THREE.Color(sp.under === 'leaf' ? mixHex(new THREE.Color(leafColor).getHex(), 0xb8b4a8, 0.3) : t.tint ? mixHex(new THREE.Color(LEAF[sp.leaf].underside).getHex(), t.tint.summer, 0.5) : LEAF[sp.leaf].underside) });
      const lv = g.leaves;
      const mesh = new THREE.InstancedMesh(maple ? sprayGeometry(tex.aspect) : leafGeometry(tex.aspect), mat, lv.count);
      fillAttrs(mesh.geometry, lv.rand, lv.ao, lv.order);
      // Ginkgo turns together and drops within a day or two: squeeze the drop order.
      mesh.userData.leafData = sp.syncDrop ? { ...lv, order: lv.order.map((o) => 0.86 + 0.06 * o) } : lv;
      mesh.userData.foliage = { kind: 'leaves', evergreen: !!t.evergreen };
      // Canada Red chokecherry: leaves open green and turn purple by midsummer.
      if (sp.shift && t.leaf2 != null) mesh.userData.foliage.shift = { ...sp.shift, c0: new THREE.Color(leafColor), c1: new THREE.Color(t.leaf2) };
      if (sp.flush) mesh.userData.foliage.shift = { ...sp.flush, c0: new THREE.Color(sp.flush.color), c1: new THREE.Color(leafColor) };
      if (t.tint && !maple) mesh.userData.foliage.shift = { ...TINT_SHIFT, c0: new THREE.Color(t.tint.spring), c1: new THREE.Color(t.tint.summer) };
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.raycast = () => {};
      inner.add(mesh);
      writeLeaves(mesh, season);
    }

    // Ornaments: flowers, fruit, catkins, cones.
    for (const orn of g.ornaments || []) {
      if (!orn.list.length) continue;
      const mesh = this.#ornamentMesh(t, orn);
      if (!mesh) continue;
      mesh.userData.orn = orn;
      inner.add(mesh);
      writeOrnament(mesh, season);
    }

    for (const m of inner.children) {
      if (m.userData.foliage) m.userData.foliage.uniforms = m.material.userData.uniforms;
    }
    this.setSeason(grp, season);

    // Ground under the tree: leaf litter in fall only (lawn runs right up to the trunk otherwise).
    if (!t.evergreen) {
      const litter = leafLitter(Math.max(2.5, t.spread * 0.58), fallColor);
      grp.add(litter);
      writeLitter(litter, season);
    }

    // Cheap invisible pick target covering trunk and crown.
    const proxy = new THREE.Mesh(
      new THREE.CylinderGeometry(t.spread * 0.42, t.spread * 0.3, t.height * 0.96, 10),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    proxy.position.y = t.height * 0.48;
    grp.add(proxy);
    return grp;
  }

  /** A named conifer's foliage: life-size shoots on its calendar, over a dark heart where the crown is dense. */
  #needles(inner, model, con, g, season) {
    const art = g.art;
    const n = g.shoots.length;
    const mat = mapleMaterial({ map: art.map, luma: art.luma, color: con.color, shoot: true });
    mat.userData.photoLift = photoLift(con);
    const lv = { count: n, pos: new Float32Array(n * 3), quat: new Float32Array(n * 4), scale: new Float32Array(n), rand: new Float32Array(n), ao: new Float32Array(n), order: new Float32Array(n) };
    const q = new THREE.Quaternion();
    const m = new THREE.Matrix4();
    g.shoots.forEach((s, i) => {
      const x = V().crossVectors(s.axis, s.face).normalize();
      q.setFromRotationMatrix(m.makeBasis(x, s.axis, V().crossVectors(x, s.axis)));
      s.pos.toArray(lv.pos, i * 3);
      q.toArray(lv.quat, i * 4);
      lv.scale[i] = s.s;
      lv.rand[i] = s.rand;
      lv.ao[i] = s.ao;
      lv.order[i] = THREE.MathUtils.clamp(0.6 * (1 - s.ao) + 0.4 * s.rand, 0, 1);
    });
    const mesh = new THREE.InstancedMesh(art.geometry(), mat, n);
    fillAttrs(mesh.geometry, lv.rand, lv.ao, lv.order);
    mesh.userData.leafData = lv;
    mesh.userData.foliage = { kind: con.deciduous ? 'leaves' : 'needles', evergreen: !con.deciduous };
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.raycast = () => {};
    writeLeaves(mesh, con.deciduous ? season : {});
    inner.add(mesh);
    if (!g.coreGeo) return;
    const core = new THREE.Mesh(g.coreGeo, new THREE.MeshStandardMaterial({ roughness: 1 }));
    core.userData.heart = mat.userData.uniforms;
    core.userData.photoLift = mat.userData.photoLift;
    core.castShadow = core.receiveShadow = true;
    core.raycast = () => {};
    inner.add(core);
  }

  #ornamentMesh(t, orn) {
    const n = orn.list.length;
    let mesh;
    if (orn.type === 'blossom' || orn.type === 'panicle' || orn.type === 'smoke') {
      const tex = flowerCard(orn.type, this.high, orn.art);
      const colors = orn.colors || t.bloom || DEFAULT_BLOOM[orn.type];
      mesh = new THREE.InstancedMesh(orn.art === 'crab' ? sprayOfFlowers() : crossGeometry(orn.type === 'panicle' ? 0.75 : 1), flowerMaterial(tex.map, tex.luma, colors), n);
      fillAttrs(mesh.geometry, orn.list.map((o) => o.rand), null, null);
    } else if (orn.type === 'samara') {
      const geo = crossGeometry(1);
      if (!orn.up) geo.rotateX(Math.PI);
      else geo.rotateX(Math.PI).translate(0, 1, 0);
      const mat = new THREE.MeshStandardMaterial({ map: samaraCard(...orn.color), alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.7 });
      // Tinted per tree as the seeds ripen (writeOrnament), so it is this tree's own.
      mat.userData.uniforms = {};
      mesh = new THREE.InstancedMesh(geo, mat, n);
    } else if (orn.type === 'bract') {
      const tex = bractCard();
      const mat = new THREE.MeshStandardMaterial({ map: tex.map, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.8 });
      mesh = new THREE.InstancedMesh(crossGeometry(tex.aspect), mat, n);
    } else {
      const geo = orn.type === 'pod' ? sharedGeo('pod', podGeometry)
        : orn.type === 'cone' || orn.type === 'strobile' || orn.type === 'catkin' ? sharedGeo('cone', coneGeometry)
        : orn.type === 'acorn' ? sharedGeo('acorn', acornGeometry)
        : orn.type === 'pussy' ? sharedGeo('pussy', () => new THREE.IcosahedronGeometry(0.5, 2).scale(0.55, 1, 0.55))
        : sharedGeo('berry', () => new THREE.IcosahedronGeometry(0.5, 1));
      const mat = new THREE.MeshStandardMaterial({ roughness: orn.type === 'berry' || orn.type === 'pome' ? 0.45 : 0.85 });
      mesh = new THREE.InstancedMesh(geo, mat, n);
      // A variety's own fruit colour (Snowdrift's orange-red crabs) wins over the species'.
      const fc = FRUIT.has(orn.type) && t.fruit ? t.fruit : orn.color || [0x888888, 0x888888];
      const c0 = new THREE.Color(fc[0]);
      const c1 = new THREE.Color(fc[1] ?? fc[0]);
      const c = new THREE.Color();
      for (let i = 0; i < n; i++) mesh.setColorAt(i, c.copy(c0).lerp(c1, orn.list[i].rand));
    }
    mesh.castShadow = orn.type === 'panicle' || orn.type === 'pod';
    mesh.receiveShadow = true;
    mesh.raycast = () => {};
    return mesh;
  }

  /** Apply a season to every tree under root: leaf growth, fall colour and drop, ornaments. */
  setSeason(root, season = {}) {
    root.traverse((o) => {
      const f = o.userData.foliage;
      if (f?.kind === 'needles') f.uniforms.uTime.value = yearTime(season);
      if (o.userData.heart) o.material.color.copy(mapleColorAt(o.userData.heart)).multiplyScalar(0.25);
      if (f && f.kind === 'leaves') {
        if (f.uniforms.uTime) f.uniforms.uTime.value = seasonTime(season);
        else f.uniforms.uFall.value = f.evergreen ? 0 : season.fall || 0;
        if (f.shift) {
          const k = THREE.MathUtils.smoothstep(season.day ?? 60, f.shift.from, f.shift.to);
          f.uniforms.uLeafColor.value.copy(f.shift.c0).lerp(f.shift.c1, k);
        }
        writeLeaves(o, season);
      }
      if (o.userData.twigs) writeTwigs(o.material.userData, season);
      if (o.userData.orn) writeOrnament(o, season);
      if (o.userData.litter) writeLitter(o, season);
    });
  }
  /** v1 compatibility. */
  setFall(root, fall) {
    this.setSeason(root, { fall, grow: 1 });
  }
}

/* A variety's seeds, as an ornament with its own window and colours (wing, seed). */
function seedOrnament({ color, seed = color, day, amount = 0.3, size = 1, up = false, ripens = true }) {
  return { type: 'samara', from: day[0], to: day[1], color: [color, seed], amount, size, up, ripens };
}

/*
 * Bark whose youngest wood has its own colour. The tint multiplies the bark,
 * so the bark's mean colour is divided out and a twig lands on the colour the
 * variety asks for.
 */
function twigMaterial(plain, twig) {
  const { mean } = plain.userData;
  const mul = (hex) => {
    const c = new THREE.Color(hex).multiplyScalar(0.8); // thin wood catches light all round and reads brighter than it is
    return new THREE.Vector3(c.r / mean.r, c.g / mean.g, c.b / mean.b);
  };
  const mat = plain.clone();
  const uniforms = { uTwig: { value: mul(twig.color) }, uBark: { value: mean } };
  mat.userData = { uniforms, twig: { summer: mul(twig.color), winter: mul(twig.winter ?? twig.color) } };
  mat.customProgramCacheKey = () => 'yard-twig2';
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aYoung;\nvarying float vYoung;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvYoung = aYoung;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uTwig, uBark;\nvarying float vYoung;')
      .replace('#include <map_fragment>', '#include <map_fragment>\nvec3 shade = vec3(dot(diffuseColor.rgb / uBark, vec3(0.3333)));\ndiffuseColor.rgb = mix(diffuseColor.rgb, uTwig * uBark * min(shade, 1.4), vYoung);');
  };
  return mat;
}
/* Twigs hold their growing colour while in leaf and turn to the winter one as the leaves do. */
function writeTwigs({ uniforms, twig }, season) {
  const out = (season.day ?? 60) < 0 || (season.sinceDrop ?? -99) >= 0;
  const k = out ? 1 : Math.max(1 - (season.grow ?? 1), season.fall ?? 0);
  uniforms.uTwig.value.lerpVectors(twig.summer, twig.winter, k);
}

/* Litter builds as leaves drop, lies for about three weeks, then is raked or blown away. */
function writeLitter(mesh, season) {
  const since = season.sinceDrop ?? -99;
  let a = 0;
  if (since < 0) a = season.drop ? Math.min(1, season.drop * 1.1) : 0;
  else a = since < 22 ? 1 : Math.max(0, 1 - (since - 22) / 20);
  mesh.material.opacity = 0.92 * a;
  mesh.visible = a > 0.01;
}

function barkKey(t, key) {
  const sp = SPECIES[key];
  return sp.bark || 'maple';
}

function fillAttrs(geo, rand, ao, order) {
  const n = rand.length;
  geo.setAttribute('aRand', new THREE.InstancedBufferAttribute(rand instanceof Float32Array ? rand : new Float32Array(rand), 1));
  geo.setAttribute('aAO', new THREE.InstancedBufferAttribute(ao ? (ao instanceof Float32Array ? ao : new Float32Array(ao)) : new Float32Array(n).fill(1), 1));
  geo.setAttribute('aOrder', new THREE.InstancedBufferAttribute(order ? (order instanceof Float32Array ? order : new Float32Array(order)) : new Float32Array(n), 1));
}

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const _c = new THREE.Color();
const DRY_SEED = 0xc8a878; // a ripe samara dries papery tan

/* Leaves expand over the fortnight after leaf-out and fall a few at a time before leaf drop. */
function writeLeaves(mesh, season) {
  const lv = mesh.userData.leafData;
  const grow = season.grow ?? 1;
  const drop = season.drop ?? 0;
  const key = `${grow.toFixed(3)}|${drop.toFixed(3)}`;
  if (mesh.userData.seasonKey === key) return;
  mesh.userData.seasonKey = key;
  let live = 0;
  for (let i = 0; i < lv.count; i++) {
    // Early leaves open first; the latest-opening lag about a week.
    const g = THREE.MathUtils.clamp((grow - lv.rand[i] * 0.35) / 0.65, 0, 1);
    const k = drop > lv.order[i] ? 0 : 0.2 + 0.8 * g;
    _p.fromArray(lv.pos, i * 3);
    _q.fromArray(lv.quat, i * 4);
    _s.setScalar(lv.scale[i] * k);
    _m.compose(_p, _q, _s);
    mesh.setMatrixAt(i, _m);
    if (k > 0) live++;
  }
  mesh.instanceMatrix.needsUpdate = true;
  mesh.visible = live > 0;
  mesh.computeBoundingSphere();
}

/* Ornaments appear and go inside their window; flowers open and drop a few at a time. */
const ORN_SIZE = { blossom: 0.42, panicle: 0.95, smoke: 1.8, bract: 0.45, samara: 0.42, catkin: 0.28, strobile: 0.12, acorn: 0.14, drupe: 0.06, pome: 0.1, berry: 0.06, pussy: 0.11, pod: 1.2, cone: 0.35 };
function writeOrnament(mesh, season) {
  const orn = mesh.userData.orn;
  const day = season.day ?? 60;
  let amount = 1;
  let phase = 0.5;
  if (orn.md) {
    // calendar dates rather than days after leaf-out
    const ph = season.md ? windowPhase(mdDayOf(season.md), mdDayOf(orn.md[0]), mdDayOf(orn.md[1])) : -1;
    if (ph < 0) amount = 0;
    else {
      phase = ph;
      amount = THREE.MathUtils.clamp(Math.min(ph / (orn.open ?? 0.15), (1 - ph) / (orn.fade ?? 0.12)), 0, 1);
    }
  } else if (orn.from != null) {
    const ph = windowPhase(day, orn.from, orn.to);
    if (ph < 0) amount = 0;
    else {
      phase = ph;
      amount = THREE.MathUtils.clamp(Math.min(ph / 0.15, (1 - ph) / 0.12), 0, 1);
      if (orn.winter) amount = Math.min(1, ph / 0.1);
    }
  }
  if (orn.type === 'samara') mesh.material.color.set(0xffffff).lerp(_c.set(DRY_SEED), orn.ripens ? THREE.MathUtils.smoothstep(phase, 0.7, 1) : 0);
  if ((orn.bloom || orn.colors) && mesh.material.userData.uniforms) mesh.material.userData.uniforms.uPhase.value = phase;
  const key = amount.toFixed(3);
  if (mesh.userData.seasonKey === key) return;
  mesh.userData.seasonKey = key;
  mesh.visible = amount > 0.001;
  if (!mesh.visible) return;
  const base = (ORN_SIZE[orn.type] || 0.2) * (orn.size ? orn.size / (orn.type === 'cone' ? 4 : 1) : 1);
  for (let i = 0; i < orn.list.length; i++) {
    const o = orn.list[i];
    const k = o.rand < amount ? 1 : 0;
    const up = orn.type === 'blossom' || orn.type === 'panicle' || orn.type === 'smoke' || orn.type === 'bract' || orn.type === 'samara' ? 1 : -1;
    const dir = o.dir.clone();
    if (orn.type === 'panicle' && orn.hang) dir.set(dir.x * 0.3, -1, dir.z * 0.3).normalize();
    if (up < 0 && !orn.up) dir.set(dir.x * 0.3, -1, dir.z * 0.3).normalize();
    const x = Math.abs(dir.y) < 0.95 ? V().crossVectors(dir, V(0, 1, 0)).normalize() : V(1, 0, 0);
    _m.makeBasis(x, up > 0 ? dir : dir.clone().negate(), V().crossVectors(x, up > 0 ? dir : dir.clone().negate()));
    _q.setFromRotationMatrix(_m);
    _s.setScalar(base * (0.8 + 0.4 * o.rand) * k);
    _m.compose(o.pos, _q, _s);
    mesh.setMatrixAt(i, _m);
  }
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
}
