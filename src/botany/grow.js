import * as THREE from 'three';

/*
 * Grows a tree skeleton in feet.
 *
 * Broadleaves use space colonization (Runions, Lane & Prusinkiewicz 2007):
 * the crown envelope is seeded with attraction points, and branches grow
 * step by step toward the points nearest them until the crown is filled.
 * Each species' profile steers it: a leader or a fork, the angle scaffold
 * limbs leave the trunk, how strongly shoots reach up or hang down.
 * Branch thickness follows the pipe model (da Vinci's rule): a limb's cross
 * section carries all the twigs beyond it.
 *
 * Conifers have frames of their own (coniferFrames.js).
 *
 * Output is plain data: branch chains for the bark mesh, and placements for
 * leaves, shoots and ornaments (flowers, fruit, cones), each with a position,
 * a frame and a few per-instance numbers the shaders and seasons use.
 */

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const GOLDEN = 2.399963;

export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}
const randUnit = (r) => {
  const z = r() * 2 - 1;
  const a = r() * Math.PI * 2;
  const s = Math.sqrt(1 - z * z);
  return V(Math.cos(a) * s, z, Math.sin(a) * s);
};
/** Any unit vector perpendicular to d. */
function perp(d) {
  const ref = Math.abs(d.y) < 0.9 ? UP : V(1, 0, 0);
  return V().crossVectors(d, ref).normalize();
}

/* ------------------------------------------------------------ node store */

export class Nodes {
  constructor() {
    this.pos = [];
    this.parent = [];
    this.kids = [];
    this.grow = []; // may sprout new shoots
    this.axis = []; // trunk / leader / scaffold
  }
  add(p, parent, { grow = true, axis = false } = {}) {
    const i = this.pos.length;
    this.pos.push(p);
    this.parent.push(parent);
    this.kids.push([]);
    this.grow.push(grow);
    this.axis.push(axis);
    if (parent >= 0) this.kids[parent].push(i);
    return i;
  }
  get length() {
    return this.pos.length;
  }
}

/** Uniform grid over node positions for nearest-node lookups. */
class Grid {
  constructor(cell) {
    this.cell = cell;
    this.map = new Map();
  }
  // Numeric keys: cells are small integers well inside ±512.
  static k(cx, cy, cz) {
    return ((cx + 512) * 1024 + (cy + 512)) * 1024 + (cz + 512);
  }
  add(i, p) {
    const k = Grid.k(Math.floor(p.x / this.cell), Math.floor(p.y / this.cell), Math.floor(p.z / this.cell));
    let b = this.map.get(k);
    if (!b) this.map.set(k, (b = []));
    b.push(i);
  }
  near(p, fn) {
    const cx = Math.floor(p.x / this.cell);
    const cy = Math.floor(p.y / this.cell);
    const cz = Math.floor(p.z / this.cell);
    for (let dx = -1; dx <= 1; dx++)
      for (let dy = -1; dy <= 1; dy++)
        for (let dz = -1; dz <= 1; dz++) {
          const b = this.map.get(Grid.k(cx + dx, cy + dy, cz + dz));
          if (b) for (let j = 0; j < b.length; j++) fn(b[j]);
        }
  }
}

/** Crown radius at height y, from a 512-entry table of the profile (it's called a lot). */
export function envelopeLUT(fn, R, cb, crownH) {
  const n = 512;
  const t = new Float32Array(n + 1);
  for (let i = 0; i <= n; i++) t[i] = R * fn(i / n);
  return (y) => {
    const u = (y - cb) / crownH;
    if (u <= 0) return t[0];
    if (u >= 1) return t[n];
    const f = u * n;
    const i = f | 0;
    return t[i] + (t[i + 1] - t[i]) * (f - i);
  };
}

/* ------------------------------------------------------------ broadleaves */

/**
 * p: { H, R, cb, fn(u)→radius fraction, dens, sp (species profile), shape, variant, detail }
 */
export function growBroadleaf(p) {
  const { H, R, cb, fn, sp, shape, variant } = p;
  const frame = p.frame; // a maple variety's branch settings (maples.js), or a grafted weeper's (species.js)
  // Ground height at (x, z) relative to the trunk's foot. Flat today; a sloped yard passes its own.
  const ground = p.ground || (() => 0);
  const r = rng(hash(`${shape}|${p.key}|${H.toFixed(1)}|${R.toFixed(1)}|${cb.toFixed(2)}|${variant}`));
  const crownH = Math.max(0.5, H - cb);
  const envelope = envelopeLUT(fn, R, cb, crownH);
  const D = THREE.MathUtils.clamp(Math.max(H, R * 1.4) / 42, 0.3, 1.15);
  const nodes = new Nodes();

  // 1. Attraction points in the crown, biased toward its surface where the
  //    light is, the way real crowns carry most twigs in their outer shell.
  const volume = (() => {
    let v = 0;
    for (let i = 0; i < 24; i++) v += Math.PI * envelope(cb + ((i + 0.5) / 24) * crownH) ** 2;
    return (v * crownH) / 24;
  })();
  const na = Math.round(THREE.MathUtils.clamp((volume / (D * D * D * 14)) * (0.7 + 0.6 * sp.twiggy), 220, 1700));
  const attr = [];
  const hollow = sp.vase ? 0.5 : sp.weeping ? 0.25 : 0.12;
  let guard = 0;
  if (frame?.kind === 'upright') attr.push(...padPoints(frame, { na, R, cb, crownH, envelope, r }));
  while (!frame && attr.length < na && guard++ < na * 40) {
    const u = r();
    const y = cb + u * crownH;
    const env = envelope(y);
    if (r() > (env / R) ** 2 + 0.02) continue; // more points where the crown is wide
    // Pagoda dogwood: twigs only in flat layers, open air between them.
    if (sp.tiers && Math.abs(((u * sp.tiers + 0.35) % 1) - 0.5) > 0.12) continue;
    // Vase and weeping crowns are open inside, but their top still closes
    // over in a dome of twigs, so the hollow fades out through the upper crown.
    const h = hollow * (1 - THREE.MathUtils.smoothstep(u, 0.55, 0.85));
    const k = h + (1 - h) * Math.pow(r(), 0.38);
    const a = r() * Math.PI * 2;
    attr.push({ p: V(Math.cos(a) * env * k, y, Math.sin(a) * env * k), alive: true });
  }
  // The crown's top is narrow, so area-weighted sampling leaves it thin; a
  // cap of extra points gives it the twig dome real crowns carry up there.
  const cap = sp.tiers || frame ? 0 : Math.round(na * (sp.vase ? 0.16 : 0.1));
  for (let i = 0; i < cap; i++) {
    const u = 0.72 + 0.27 * Math.sqrt(r());
    const y = cb + u * crownH;
    const k = Math.sqrt(r()) * (0.5 + 0.5 * r());
    const a = r() * Math.PI * 2;
    const env = envelope(y);
    attr.push({ p: V(Math.cos(a) * env * k, y, Math.sin(a) * env * k), alive: true });
  }

  // 2. The starting frame: trunk, leader or scaffold limbs.
  const lean = V((r() - 0.5) * 0.06, 1, (r() - 0.5) * 0.06).normalize();
  // A clump: three stems from one base, leaning apart and sharing a crown.
  const clump = p.clump ? 3 : 0;
  const stems = clump || (sp.stems && H > 12 ? sp.stems : 1);
  const trunkTop = frame?.graft ? H * frame.fork : frame?.leader ? cb + crownH * 0.86 : frame ? Math.min(cb, H * frame.fork) : sp.leader ? cb + crownH * 0.9 : sp.vase ? cb * 0.78 : cb;
  const axisStep = D * 1.2;
  let lastAxis = [];
  for (let s = 0; s < stems; s++) {
    const a = (s / stems) * Math.PI * 2 + r();
    const lay = clump ? 0.26 + 0.1 * r() : 0.22;
    const tilt = stems > 1 ? V(Math.cos(a) * lay, 1, Math.sin(a) * lay).normalize() : lean;
    let prev = s === 0 ? -1 : 0;
    let pt = s === 0 ? V(0, 0, 0) : nodes.pos[0].clone();
    if (s === 0) prev = nodes.add(pt.clone(), -1, { grow: false, axis: true });
    const n = Math.max(2, Math.ceil(trunkTop / axisStep));
    for (let i = 1; i <= n; i++) {
      const y = (i / n) * trunkTop;
      const wob = V((r() - 0.5) * D * 0.12, 0, (r() - 0.5) * D * 0.12);
      // Clump stems part at the ground and straighten as they climb.
      const run = clump ? Math.min(R * 0.4, lay * 5.5) * (1 - Math.exp(-y / Math.max(3, H * 0.16))) / lay : y;
      pt = V(tilt.x * run, y, tilt.z * run).add(wob);
      // Laterals only from the crown; the clear trunk below stays clean.
      prev = nodes.add(pt, prev, { grow: y >= cb * 0.92, axis: true });
    }
    lastAxis.push(prev);
  }
  if (HABITS[frame?.kind]) HABITS[frame.kind](nodes, lastAxis, frame, { H, R, cb, crownH, envelope, ground, D, variant, r });
  else if (frame?.kind === 'cascade') growArches(nodes, lastAxis, frame, { H, R, envelope, ground, D, variant, r });
  else if (frame) growLimbs(nodes, lastAxis, frame, { H, R, cb, crownH, envelope, axisStep, variant, r });
  // Forking crowns: scaffold limbs leave the trunk top at the species' angle.
  else if (!sp.leader) {
    const K = (sp.scaffolds || 4) + (variant % 2) - (variant === 2 ? 1 : 0);
    const ang = THREE.MathUtils.degToRad(sp.angle);
    const limbLen = sp.vase ? crownH * 0.62 : Math.min(R * 0.55, crownH * 0.55);
    // In a clump every stem forks; together they carry about as many limbs as one trunk would, plus a few.
    const tops = clump ? lastAxis : [lastAxis[0]];
    const Kc = clump ? tops.length * Math.max(2, Math.round(K / tops.length) + 1) : K;
    for (let k = 0; k < Kc; k++) {
      const top = tops[k % tops.length];
      const az = (k / Kc) * Math.PI * 2 + (r() - 0.5) * 0.6 + variant;
      const a = ang * (0.85 + 0.3 * r());
      const dir = V(Math.cos(az) * Math.sin(a), Math.cos(a), Math.sin(az) * Math.sin(a));
      let prev = top;
      const steps = Math.max(2, Math.round((limbLen * (0.8 + 0.35 * r())) / axisStep));
      const pt = nodes.pos[top].clone();
      for (let i = 0; i < steps; i++) {
        // Elms climb steeply and arch out near the top; oaks sweep outward.
        const t = i / steps;
        const d = dir.clone();
        if (sp.vase) d.lerp(V(dir.x * 1.6, 0.2, dir.z * 1.6).normalize(), t * t * (sp.arch || 0.4));
        else d.y -= t * 0.25 * (sp.gnarl ? 1 : 0.4);
        pt.addScaledVector(d.normalize(), axisStep);
        prev = nodes.add(pt.clone(), prev, { grow: true, axis: true });
      }
    }
  }

  // 3. Space colonization.
  const di = D * 8.5;
  const dk = D * 2.1;
  const grid = new Grid(di);
  for (let i = 0; i < nodes.length; i++) grid.add(i, nodes.pos[i]);
  const attrGrid = new Grid(dk);
  attr.forEach((a, i) => attrGrid.add(i, a.p));
  const tropism = V(0, sp.tropism * 0.45, 0);
  let idle = 0;
  for (let it = 0; it < 140 && idle < 3; it++) {
    const pull = new Map();
    for (const a of attr) {
      if (!a.alive) continue;
      let best = -1;
      let bd = di * di;
      grid.near(a.p, (i) => {
        if (!nodes.grow[i]) return;
        const d2 = nodes.pos[i].distanceToSquared(a.p);
        if (d2 < bd) {
          bd = d2;
          best = i;
        }
      });
      if (best < 0) continue;
      let v = pull.get(best);
      if (!v) pull.set(best, (v = V()));
      v.add(V().subVectors(a.p, nodes.pos[best]).normalize());
    }
    if (!pull.size) {
      idle++;
      continue;
    }
    idle = 0;
    const fresh = [];
    for (const [i, v] of pull) {
      const dir = v.normalize().add(tropism).addScaledVector(randUnit(r), 0.12).normalize();
      // Don't sprout a twin of an existing shoot.
      if (nodes.kids[i].some((k) => V().subVectors(nodes.pos[k], nodes.pos[i]).normalize().dot(dir) > 0.97)) continue;
      const q = nodes.pos[i].clone().addScaledVector(dir, D);
      const j = nodes.add(q, i);
      grid.add(j, q);
      fresh.push(j);
    }
    // Attractors reached by a new shoot are used up.
    for (const j of fresh) {
      const q = nodes.pos[j];
      attrGrid.near(q, (i) => {
        const a = attr[i];
        if (a.alive && q.distanceToSquared(a.p) < dk * dk) a.alive = false;
      });
    }
  }

  // 4. Gnarl: bur oak limbs kink and wander.
  if (sp.gnarl) {
    for (let i = 0; i < nodes.length; i++) {
      if (nodes.pos[i].y < cb) continue;
      nodes.pos[i].addScaledVector(randUnit(r), D * sp.gnarl * 0.35);
    }
  }

  // 5. Weeping: long streamers hang from the outer branch tips.
  const streamers = [];
  if (sp.weeping && !frame) {
    const tips = [];
    for (let i = 0; i < nodes.length; i++) if (!nodes.kids[i].length) tips.push(i);
    for (const i of tips) {
      const p0 = nodes.pos[i];
      if (p0.y < cb + crownH * 0.25) continue;
      const out = V(p0.x, 0, p0.z).normalize();
      const drop = (p0.y - cb * (0.35 + 0.4 * r())) * (0.55 + 0.45 * r());
      const n = Math.max(3, Math.round(drop / D));
      let prev = i;
      const q = p0.clone();
      for (let k = 1; k <= n; k++) {
        q.addScaledVector(V(out.x * 0.12, -1, out.z * 0.12).normalize(), drop / n);
        q.addScaledVector(randUnit(r), D * 0.05);
        prev = nodes.add(q.clone(), prev, { grow: false });
      }
      streamers.push(prev);
    }
  }

  // 6. Fine twigs: each branch end fans into this year's and last year's
  //    shoots, alternating left and right and reaching toward the light.
  //    This is the texture you see in a winter crown, and what leaves hang on.
  {
    const ends = [];
    for (let i = 0; i < nodes.length; i++) if (!nodes.kids[i].length && nodes.pos[i].y - ground(nodes.pos[i].x, nodes.pos[i].z) > cb * 0.9 && !streamers.includes(i)) ends.push(i);
    const perEnd = Math.max(2, Math.round(2 + 4 * sp.twiggy));
    const twig = (from, dir, len, order) => {
      if (frame) dir = V(dir.x, dir.y * (1 - frame.flat) - (frame.weep || 0), dir.z);
      if (frame) {
        // Shoots at the crest turn outward rather than standing up.
        if (frame.weep) dir.addScaledVector(V(nodes.pos[from].x, 0, nodes.pos[from].z).normalize(), 0.4);
        // A grafted weeper's shoots hang like cords, barely spreading.
        if (frame.graft) { dir.multiplyScalar(0.3); dir.y -= 1; }
        dir.normalize();
      }
      const q = nodes.pos[from].clone().addScaledVector(dir, len);
      if (frame?.kind === 'cascade' || frame?.graft) q.y = Math.max(q.y, ground(q.x, q.z) + 0.05);
      const j = nodes.add(q, from, { grow: false });
      if (order > 0) {
        const n2 = 1 + Math.round(r() * 1.4);
        for (let k = 0; k < n2; k++) {
          const side = perp(dir).applyAxisAngle(dir, r() * Math.PI * 2);
          const d2 = dir.clone().multiplyScalar(0.7).addScaledVector(side, 0.55 + 0.3 * r()).add(V(0, sp.tropism * 0.3 + (sp.weeping ? -0.4 : 0), 0)).normalize();
          twig(j, d2, len * (0.6 + 0.2 * r()), order - 1);
        }
      }
      return j;
    };
    for (const i of ends) {
      // Wands and hanging cords are already whole shoots: they run to a point, with no fan.
      if (frame?.strung) continue;
      const par = nodes.parent[i];
      const dir = par >= 0 ? V().subVectors(nodes.pos[i], nodes.pos[par]).normalize() : UP.clone();
      const phase = r() * Math.PI * 2;
      for (let k = 0; k < perEnd; k++) {
        const side = perp(dir).applyAxisAngle(dir, phase + k * GOLDEN);
        const d = dir.clone().multiplyScalar(0.65).addScaledVector(side, 0.6 + 0.25 * r()).add(V(0, sp.tropism * 0.35, 0)).normalize();
        twig(i, d, D * (0.55 + 0.35 * r()), 1);
      }
      // The leader shoot continues straight on.
      twig(i, dir.clone().add(V(0, sp.tropism * 0.2, 0)).normalize(), D * 0.7, 1);
    }
  }

  // 7. Pipe-model radii, scaled so the trunk lands on a believable diameter.
  const N = nodes.length;
  const tipsCount = nodes.kids.filter((k) => !k.length).length || 1;
  const trunkR = Math.max(0.12, 0.019 * H + 0.011 * R) * (stems > 1 ? 0.7 : 1);
  const e = frame?.pipe ?? (frame?.kind === 'cascade' ? 3 : 2.3); // a mound's many hanging shoots are hair-fine
  const r0 = THREE.MathUtils.clamp(trunkR / Math.pow(tipsCount / stems, 1 / e), 0.012, 0.06);
  const rad = new Float32Array(N);
  const depth = new Int32Array(N); // steps to the farthest tip
  for (let i = N - 1; i >= 0; i--) {
    const ks = nodes.kids[i];
    if (!ks.length) {
      rad[i] = r0;
      depth[i] = 0;
      continue;
    }
    let s = 0;
    let dmax = 0;
    for (const k of ks) {
      s += Math.pow(rad[k], e);
      dmax = Math.max(dmax, depth[k] + 1);
    }
    rad[i] = Math.pow(s, 1 / e);
    depth[i] = dmax;
  }
  // Children are always added after parents, so reverse order is a valid post-order.
  // The pipe model runs thin at the base of big trees; swell the scaffold and
  // trunk toward the target while leaving the twigs as they are.
  const kTrunk = trunkR / Math.max(1e-3, rad[0]);
  if (kTrunk > 1) for (let i = 0; i < N; i++) rad[i] *= 1 + (kTrunk - 1) * Math.sqrt(rad[i] / rad[0]);

  const chains = buildChains(nodes, rad);
  const leaves = placeLeaves(nodes, rad, depth, { ...p, envelope, crownH, D, r, streamers, chains });
  const ornaments = placeOrnaments(nodes, depth, { ...p, envelope, crownH, D, r, leafLen: leaves.length || D });
  return { chains, leaves, ornaments, trunkR, D, twigR: r0 };
}

/*
 * Upright maple framework. Foliage gathers in pads, broad shallow domes set in
 * loose tiers up the crown with air between them; the limbs grow to reach them.
 */
function padPoints(f, { na, R, cb, crownH, envelope, r }) {
  const tier = crownH / f.layers;
  const thick = tier * (1 - f.gap);
  const pads = [];
  for (let l = 0; l < f.layers; l++) {
    const y = cb + (l + 0.62) * tier;
    const env = envelope(y);
    const w = Math.min(env, R * f.pad);
    const ring = Math.max(0, env - w * 0.85);
    const n = ring < w * 0.35 ? 1 : Math.max(3, Math.round((Math.PI * 2 * ring) / (w * 1.45)));
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + l * GOLDEN + (r() - 0.5) * 0.5;
      const rr = n === 1 ? 0 : ring * (0.9 + 0.16 * r());
      pads.push({ x: Math.cos(a) * rr, z: Math.sin(a) * rr, y: y + (r() - 0.5) * tier * 0.55, w: w * (0.85 + 0.3 * r()) });
    }
  }
  const area = pads.reduce((s, p) => s + p.w * p.w, 0);
  const out = [];
  for (const p of pads) {
    const n = Math.max(6, Math.round((na * p.w * p.w) / area));
    for (let i = 0; i < n; i++) {
      const k = Math.sqrt(r());
      const a = r() * Math.PI * 2;
      const q = V(p.x + Math.cos(a) * k * p.w, p.y + (r() - 0.5) * thick - k * k * thick * 0.55, p.z + Math.sin(a) * k * p.w);
      q.y = THREE.MathUtils.clamp(q.y, cb, cb + crownH * 0.99);
      const env = envelope(q.y);
      const d = Math.hypot(q.x, q.z);
      if (d > env) q.multiply(V(env / d, 1, env / d));
      out.push({ p: q, alive: true });
    }
  }
  return out;
}

/** Sinuous limbs rising from a low fork, bare below the crown. */
function growLimbs(nodes, tops, f, { R, cb, crownH, axisStep, variant, r }) {
  const n = f.limbs + (variant % 2);
  for (let k = 0; k < n; k++) {
    const from = tops[k % tops.length];
    const p0 = nodes.pos[from].clone();
    const a = (k / n) * Math.PI * 2 + variant * 0.7 + (r() - 0.5) * 0.5;
    // Every third limb climbs toward the top; the rest reach outward.
    const climb = k % 3 === 0;
    const out = R * f.spread * (climb ? 0.35 : 0.8 + 0.4 * r());
    const end = V(Math.cos(a) * out, cb + crownH * (climb ? 0.72 : 0.22 + 0.4 * r()), Math.sin(a) * out);
    const mid = p0.clone().lerp(end, 0.45).add(V(Math.cos(a) * out * 0.12, crownH * 0.02, Math.sin(a) * out * 0.12));
    const len = p0.distanceTo(end);
    const steps = Math.max(3, Math.ceil(len / axisStep));
    const side = V(-Math.sin(a), 0, Math.cos(a));
    const ph = r() * Math.PI * 2;
    let prev = from;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const q = p0.clone().multiplyScalar((1 - t) ** 2).addScaledVector(mid, 2 * t * (1 - t)).addScaledVector(end, t * t);
      const sway = f.wander * len * 0.12 * Math.sin(Math.PI * t);
      q.addScaledVector(side, Math.sin(t * 7 + ph) * sway).add(V(0, Math.cos(t * 6 + ph) * sway * 0.4, 0));
      prev = nodes.add(q, prev, { grow: q.y >= cb * 0.92, axis: true });
    }
  }
}

/*
 * Cascading maple framework. A few sinuous limbs climb from a low fork; from
 * them, tiers of branches rise over a shoulder, arch out and hang, each tier
 * wider than the one above, down to a skirt at the ground.
 */
function growArches(nodes, tops, f, { H, R, envelope, ground, D, variant, r }) {
  const step = D * 0.8;
  const irr = (k) => 1 + (f.irregular || 0) * (r() - 0.5) * k;
  /** Lay nodes along a cubic from an existing node; returns their indices. */
  const lay = (from, c1, c2, end, sway, opts) => {
    const p0 = nodes.pos[from].clone();
    const len = p0.distanceTo(c1) + c1.distanceTo(c2) + c2.distanceTo(end);
    const n = Math.max(3, Math.ceil((len * 0.85) / step));
    const side = V().crossVectors(V().subVectors(end, p0), UP).normalize();
    const ph = r() * Math.PI * 2;
    const ids = [];
    let prev = from;
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      const m = 1 - t;
      const q = p0.clone().multiplyScalar(m * m * m).addScaledVector(c1, 3 * m * m * t).addScaledVector(c2, 3 * m * t * t).addScaledVector(end, t * t * t);
      q.addScaledVector(side, Math.sin(t * 8 + ph) * sway * Math.sin(Math.PI * t));
      q.y = Math.max(q.y, ground(q.x, q.z) + 0.15);
      prev = nodes.add(q, prev, { grow: false, ...opts });
      ids.push(prev);
    }
    return ids;
  };

  // Limbs, each climbing to its own height so the crown has several levels.
  const limbs = [];
  let crest = tops[0];
  const n = f.limbs + (variant % 2);
  for (let k = 0; k < n; k++) {
    const from = tops[k % tops.length];
    const p0 = nodes.pos[from];
    const a = (k / n) * Math.PI * 2 + variant * 0.8 + (r() - 0.5) * 0.7;
    const y = Math.max(H * (k === 0 ? 0.9 : 0.86 - 0.3 * r() * irr(1)) * 0.98, p0.y + H * 0.03);
    const out = k === 0 ? R * 0.08 : R * f.spread * (0.75 + 0.5 * r());
    const end = V(Math.cos(a) * out, y, Math.sin(a) * out);
    const c1 = p0.clone().add(V(Math.cos(a) * out * 0.9, (y - p0.y) * 0.2, Math.sin(a) * out * 0.9));
    const c2 = V(Math.cos(a + 0.6) * out * 0.8, p0.y + (y - p0.y) * 0.75, Math.sin(a + 0.6) * out * 0.8);
    limbs.push(...lay(from, c1, c2, end, f.wander * R * 0.12, { axis: true }));
    if (k === 0) crest = limbs[limbs.length - 1];
  }

  // A weeper with a leader (Purple Fountain beech) sends branches off its trunk all the way up.
  if (f.leader) for (let i = tops[0]; i > 0; i = nodes.parent[i]) if (nodes.pos[i].y > H * f.leader) limbs.push(i);

  for (let l = 0; l < f.layers; l++) {
    const u = f.layers === 1 ? 0 : l / (f.layers - 1);
    const ys = H * (0.97 - 0.6 * u);
    const count = Math.round(f.arches * (0.7 + 0.6 * u));
    for (let k = 0; k < count; k++) {
      const a = (k / count) * Math.PI * 2 + l * GOLDEN + (r() - 0.5) * (0.35 + (f.irregular || 0));
      const dir = V(Math.cos(a), 0, Math.sin(a));
      const top = Math.min(H * 0.985, ys * irr(0.35));
      // Hang from the shoulder toward the tier's hem.
      const hem = Math.max(0.03 * H, top - H * f.hang * (0.75 + 0.5 * r()) * irr(0.5));
      const reach = envelope(hem) * (0.86 + 0.16 * r()) * irr(0.35);
      const end = V(dir.x * reach, 0, dir.z * reach);
      end.y = hem + ground(end.x, end.z);
      // Leave from the limb node that sits under the shoulder on this side.
      const want = V(dir.x * reach * 0.3, top - H * f.rise, dir.z * reach * 0.3);
      let from = crest;
      let bd = Infinity;
      // The top tier springs from the crest, so the dome closes over it.
      if (l > 0) for (const i of limbs) {
        const d = nodes.pos[i].distanceToSquared(want);
        if (d < bd) { bd = d; from = i; }
      }
      const p0 = nodes.pos[from];
      const c1 = V(p0.x + (dir.x * reach - p0.x) * 0.4, top + H * f.rise * 0.5, p0.z + (dir.z * reach - p0.z) * 0.4);
      const c2 = V(dir.x * reach * 0.94, top - (top - hem) * f.slope, dir.z * reach * 0.94);
      // A cubic stays below its handles, so cap them near the crown's top.
      c1.y = Math.min(c1.y, H * 1.08);
      const arch = lay(from, c1, c2, end, f.wander * R * 0.05);
      // Side branchlets fan off the arch and hang with it.
      const side = V(-dir.z, 0, dir.x);
      for (let i = Math.floor(arch.length * 0.18); i < arch.length; i++) {
        const t = i / arch.length;
        for (const s of f.dense || i % 2 ? [-1, 1] : [i % 4 ? 1 : -1]) {
          if (r() < 0.15) continue;
          const len = R * f.fan * (0.45 + 0.85 * r()) * (1 - 0.35 * t);
          const lead = 0.15 + 0.55 * r(); // how far it sweeps forward along the arch
          let prev = arch[i];
          const q = nodes.pos[prev].clone();
          const m = Math.max(2, Math.round(len / step));
          for (let j = 1; j <= m; j++) {
            q.addScaledVector(side, (s * len * 0.75) / m).addScaledVector(dir, (len * lead) / m);
            q.y = Math.max(q.y - (len * f.weep * 1.3 * (j / m)) / m, ground(q.x, q.z) + 0.12);
            prev = nodes.add(q.clone(), prev, { grow: false });
          }
        }
      }
    }
  }
}

/** Nodes along a cubic from an existing node; returns their indices. */
function layCurve(nodes, from, c1, c2, end, { step, sway = 0, r, floor = null, ...opts }) {
  const p0 = nodes.pos[from].clone();
  const len = p0.distanceTo(c1) + c1.distanceTo(c2) + c2.distanceTo(end);
  const n = Math.max(3, Math.ceil((len * 0.85) / step));
  const along = V().subVectors(end, p0).normalize();
  const side = perp(along);
  const other = V().crossVectors(along, side);
  const ph = r() * Math.PI * 2;
  const ids = [];
  let prev = from;
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    const m = 1 - t;
    const q = p0.clone().multiplyScalar(m * m * m).addScaledVector(c1, 3 * m * m * t).addScaledVector(c2, 3 * m * t * t).addScaledVector(end, t * t * t);
    const s = sway * Math.sin(Math.PI * t);
    q.addScaledVector(side, Math.sin(t * 8 + ph) * s).addScaledVector(other, Math.cos(t * 6 + ph) * s * 0.7);
    if (floor) q.y = Math.max(q.y, floor(q.x, q.z) + 0.15);
    prev = nodes.add(q, prev, { grow: false, ...opts });
    ids.push(prev);
  }
  return ids;
}

/*
 * Honeylocust. Long limbs climb off the trunk, then level out and nod at the
 * tips. Side branches leave them in one flat plane, so each limb carries its
 * own feathery plate of foliage, with sky above and below it.
 *   limbs; rise: how steeply they climb; ragged: how unevenly they end;
 *   taper: how much the crown narrows upward; side: side branches' length; sag: how far their tips droop; stems: leaders past the fork
 */
function growPlumes(nodes, tops, f, { H, R, cb, crownH, envelope, D, variant, r }) {
  const step = D * 1.1;
  // The trunk, and the leaders it parts into, which the limbs spring from.
  const wood = [];
  for (let i = tops[0]; i > 0; i = nodes.parent[i]) if (nodes.pos[i].y > cb * 0.9 || !wood.length) wood.push(i);
  const ends = [];
  const stems = f.leader ? 0 : f.stems;
  for (let k = 0; k < stems; k++) {
    const a = (k / stems) * Math.PI * 2 + variant * 0.9 + (r() - 0.5) * 0.7;
    const p0 = nodes.pos[tops[0]];
    const y = cb + crownH * (k === 0 ? 0.93 : 0.68 + 0.2 * r());
    const out = (k === 0 ? 0.1 : 0.34 + 0.12 * r()) * R;
    const end = V(Math.cos(a) * out, y, Math.sin(a) * out);
    const c1 = V(p0.x + Math.cos(a) * out * 0.5, p0.y + (y - p0.y) * 0.25, p0.z + Math.sin(a) * out * 0.5);
    const c2 = V(Math.cos(a) * out * 0.9, p0.y + (y - p0.y) * 0.65, Math.sin(a) * out * 0.9);
    wood.push(...layCurve(nodes, tops[0], c1, c2, end, { step, sway: R * 0.03, r, axis: true }));
    ends.push(wood[wood.length - 1]);
  }
  const limbs = Math.round(f.limbs * THREE.MathUtils.clamp(0.5 + H / 50, 0.6, 1));
  // Every leader also ends in a pair of limbs of its own, so none stands up bare.
  for (let k = 0; k < limbs + ends.length * 2; k++) {
    const tip = k < limbs ? null : ends[(k - limbs) >> 1];
    const u = tip ? 1 : (k + 0.35 + 0.3 * r()) / limbs;
    const a = tip ? Math.atan2(nodes.pos[tip].z, nodes.pos[tip].x) + (k % 2 ? 0.9 : -0.9) + (r() - 0.5) * 0.6 : k * GOLDEN + variant + (r() - 0.5) * 0.5;
    const dir = V(Math.cos(a), 0, Math.sin(a));
    const y = tip ? Math.min(H, nodes.pos[tip].y + crownH * 0.05) : cb + crownH * (0.1 + 0.9 * u);
    const reach = tip ? Math.hypot(nodes.pos[tip].x, nodes.pos[tip].z) + R * (0.22 + 0.15 * r()) : Math.max(R * 0.22, envelope(Math.min(y, cb + crownH * 0.93))) * (1 - f.ragged + 1.4 * f.ragged * r()) * (1 - (f.taper || 0) * Math.max(0, u - 0.3));
    // Leave from wood a climb's height below where the limb ends, on its own side.
    const want = V(dir.x * reach * 0.2, y - reach * f.rise, dir.z * reach * 0.2);
    let from = tip ?? wood[0];
    let bd = Infinity;
    if (!tip) for (const i of wood) {
      const d = nodes.pos[i].distanceToSquared(want);
      if (d < bd) { bd = d; from = i; }
    }
    const p0 = nodes.pos[from];
    const end = V(dir.x * reach, y, dir.z * reach);
    const up = Math.max(0, y - p0.y);
    const c1 = p0.clone().lerp(end, 0.33).setY(p0.y + up * 0.55);
    const c2 = p0.clone().lerp(end, 0.72).setY(y + up * 0.12);
    const limb = layCurve(nodes, from, c1, c2, end, { step, sway: reach * 0.035, r, axis: true });
    const L = p0.distanceTo(end);
    const side = V(-dir.z, 0, dir.x);
    const first = Math.floor(limb.length * 0.3);
    for (let i = first; i < limb.length; i++) {
      const t = i / limb.length;
      const s = i % 2 ? 1 : -1;
      if (r() < 0.12) continue;
      const len = L * f.side * (1.15 - 0.6 * t) * (0.65 + 0.6 * r());
      const b0 = nodes.pos[limb[i]];
      const go = dir.clone().multiplyScalar(0.55 + 0.35 * r()).addScaledVector(side, s * (0.75 + 0.3 * r())).normalize();
      const e2 = b0.clone().addScaledVector(go, len).add(V(0, len * (0.1 - f.sag * (0.5 + r())), 0));
      const b = layCurve(nodes, limb[i], b0.clone().addScaledVector(go, len * 0.35).add(V(0, len * 0.14, 0)), b0.clone().addScaledVector(go, len * 0.75).add(V(0, len * 0.1, 0)), e2, { step: step * 0.8, sway: len * 0.03, r });
      // Short shoots along it, still in the plate's plane.
      const s2 = V(-go.z, 0, go.x);
      for (let j = 1; j < b.length; j++) {
        const w = len * 0.3 * (0.6 + 0.7 * r());
        const q = nodes.pos[b[j]].clone().addScaledVector(go, w * 0.6).addScaledVector(s2, (j % 2 ? 1 : -1) * w * 0.8);
        q.y -= w * f.sag * (0.3 + r());
        nodes.add(q, b[j], { grow: false });
      }
    }
  }
}

/*
 * A weeping crabapple: crooked arms climb from a short trunk, arch over and
 * run out wide, and long straight cords hang from them like a curtain, ending
 * unevenly well above the ground. The newest shoots still stick out past it.
 *   arms; high: lowest arm's crest, of height; forks: side arms each; gap: between cords, ft;
 *   hem: [lowest, highest] cord ends, of height; wild: shoots that stick out of the top
 */
function growCurtain(nodes, tops, f, { H, R, envelope, ground, D, variant, r }) {
  const step = D * 0.9;
  const runs = [];
  const arms = f.arms + (variant % 2);
  const p0 = nodes.pos[tops[0]].clone();
  for (let k = 0; k < arms; k++) {
    const a = (k / arms) * Math.PI * 2 + variant * 0.8 + (r() - 0.5) * 0.5;
    const dir = V(Math.cos(a), 0, Math.sin(a));
    const crest = H * (k % 3 === 0 ? 0.94 : f.high + (0.94 - f.high) * r());
    const reach = R * (0.8 + 0.2 * r());
    const end = dir.clone().multiplyScalar(reach).setY(Math.max(H * 0.5, crest - H * (0.16 + 0.2 * r())));
    const c1 = V(p0.x + dir.x * reach * 0.1, crest + H * 0.08, p0.z + dir.z * reach * 0.1);
    const c2 = dir.clone().multiplyScalar(reach * 0.6).setY(crest + H * 0.08);
    const arm = layCurve(nodes, tops[0], c1, c2, end, { step, sway: R * 0.05, r, axis: true });
    runs.push({ ids: arm, dir, from: 0.25 });
    for (let j = 0; j < f.forks; j++) {
      const i = arm[Math.floor(arm.length * (0.22 + (0.5 * (j + 0.5 * r())) / f.forks))];
      const b = nodes.pos[i].clone();
      const a2 = a + (j % 2 ? 1 : -1) * (0.35 + 0.4 * r());
      const d2 = V(Math.cos(a2), 0, Math.sin(a2));
      const e2 = d2.clone().multiplyScalar(R * (0.6 + 0.38 * r()));
      e2.y = Math.max(H * 0.45, b.y - H * (0.02 + 0.22 * r()));
      const m1 = b.clone().lerp(e2, 0.35).setY(b.y + H * 0.06);
      const m2 = b.clone().lerp(e2, 0.75).setY(b.y + H * 0.03);
      runs.push({ ids: layCurve(nodes, i, m1, m2, e2, { step, sway: R * 0.04, r }), dir: d2, from: 0.1 });
    }
  }
  // Cords. Spaced by distance along the arm, so big trees carry more of them.
  const gap = Math.max(f.gap, R * 0.06);
  for (const run of runs) {
    let since = 0;
    for (let n = Math.floor(run.ids.length * run.from); n < run.ids.length; n++) {
      const i = run.ids[n];
      since += nodes.pos[i].distanceTo(nodes.pos[nodes.parent[i]]);
      const last = n === run.ids.length - 1;
      if (since < gap * (0.7 + 0.6 * r()) && !last) continue;
      since = 0;
      const b = nodes.pos[i].clone();
      const out = Math.hypot(b.x, b.z) / R;
      const s = r() < 0.5 ? -1 : 1;
      const bow = (0.25 + 0.5 * r()) * Math.min(1, R / 5);
      const go = run.dir.clone().multiplyScalar(0.3 + 0.5 * r()).add(V(-run.dir.z * s, 0, run.dir.x * s).multiplyScalar(0.5 + 0.4 * r())).multiplyScalar(bow);
      const x = b.x + go.x;
      const z = b.z + go.z;
      // Near the trunk the cords stay short, which leaves it in view.
      const hem = H * (f.hem[0] + (f.hem[1] - f.hem[0]) * Math.pow(r(), 1.3) + 0.3 * Math.max(0, 0.45 - out));
      const y = Math.min(b.y - H * 0.06, Math.max(hem, b.y - H * 0.72)) + ground(x, z);
      layCurve(nodes, i, V(b.x + go.x * 0.7, b.y + bow * 0.25, b.z + go.z * 0.7), V(x, b.y - (b.y - y) * 0.3, z), V(x + run.dir.x * bow * 0.15, y, z + run.dir.z * bow * 0.15), { step, sway: 0.05 * Math.min(1, R / 5), r, floor: ground });
    }
  }
  // Young shoots, not yet bent down.
  for (let k = 0; k < f.wild; k++) {
    const run = runs[Math.floor(r() * runs.length)];
    const i = run.ids[Math.floor(run.ids.length * (0.3 + 0.55 * r()))];
    const b = nodes.pos[i].clone();
    const L = H * (0.12 + 0.12 * r());
    const e2 = b.clone().addScaledVector(run.dir, L * (0.8 + 0.4 * r())).add(V(0, L * (0.25 + 0.6 * r()), 0));
    e2.y = Math.min(e2.y, H * 1.04);
    layCurve(nodes, i, b.clone().lerp(e2, 0.3).add(V(0, L * 0.2, 0)), b.clone().lerp(e2, 0.7).add(V(0, L * 0.15, 0)), e2, { step, sway: L * 0.04, r });
  }
}

/*
 * A spire of upswept stems (Pink Spires crabapple): limbs leave low on the
 * trunk, bend upward and run on as straight, separate rods, so the crown is a
 * bundle of wands that end at different heights.
 * With age the outer limbs lean out and stop lower, and more of them fill in,
 * so the narrow bundle becomes a full egg, widest below the middle.
 *   stems; lean: how far out they start, of the crown's radius; rods: side wands each;
 *   old: [height where it starts to fill out, height where it has], ft
 */
function growSpires(nodes, tops, f, { H, R, cb, crownH, envelope, D, variant, r }) {
  const step = D * 1.1;
  const wood = [];
  for (let i = tops[0]; i > 0; i = nodes.parent[i]) if (nodes.pos[i].y > cb * 0.75 || !wood.length) wood.push(i);
  const age = f.old ? THREE.MathUtils.smoothstep(H, f.old[0], f.old[1]) : 0;
  const mix = THREE.MathUtils.lerp;
  // The grown tree's outline: an egg, widest a third of the way up the crown.
  const egg = (y) => {
    const v = THREE.MathUtils.clamp((y - cb) / crownH, 0, 1);
    return R * (v < 0.33 ? 0.7 + 0.3 * Math.sin((Math.PI / 2) * (v / 0.33)) : Math.pow(1 - Math.pow((v - 0.33) / 0.67, 1.5), 0.75));
  };
  let core = [];
  const wand = (from, a, rad, y, sway, open = 0) => {
    const p0 = nodes.pos[from].clone();
    const end = V(Math.cos(a) * rad, y, Math.sin(a) * rad);
    const rise = y - p0.y;
    // Out first, then straight up.
    const o1 = mix(0.55, 0.42, open);
    const o2 = mix(0.92, 0.84, open);
    const c1 = V(p0.x + (end.x - p0.x) * o1, p0.y + rise * mix(0.16, 0.3, open), p0.z + (end.z - p0.z) * o1);
    const c2 = V(p0.x + (end.x - p0.x) * o2, p0.y + rise * mix(0.55, 0.66, open), p0.z + (end.z - p0.z) * o2);
    return layCurve(nodes, from, c1, c2, end, { step, sway, r, axis: true });
  };
  const n = Math.round(f.stems * (1 + 1.4 * age)) + (variant % 2);
  for (let k = 0; k < n; k++) {
    const mid = k === 0;
    const a = k * GOLDEN + variant + (r() - 0.5) * 0.4;
    // Inner stems run to the top; outer ones stop lower, round the shoulder.
    const u = mid ? 1 : Math.sqrt(k / n);
    const y = mid ? H : cb + crownH * (0.96 - mix(0.6, 0.86, age) * u * u + mix(0.3, 0.12, age) * (r() - 0.5));
    const rad = mid ? R * 0.05 : mix(R * f.lean * u, egg(y) * 0.92, age) * (0.85 + 0.25 * r());
    let from = wood[Math.floor(r() * Math.min(wood.length, 3))];
    // On an older tree the trunk runs on up the middle, and limbs leave it all the way up.
    if (!mid && age > 0.3) {
      const at = y - rad * 1.15;
      for (const i of core) if (nodes.pos[i].y <= at) from = i;
    }
    const stem = wand(from, a, rad, y, R * 0.03, age * u);
    if (mid) core = stem;
    for (let j = 0; j < f.rods; j++) {
      const t = 0.12 + (0.72 * (j + r() * 0.7)) / f.rods;
      const i = stem[Math.floor(stem.length * t)];
      const b = nodes.pos[i];
      const a2 = mid ? j * GOLDEN : Math.atan2(b.z, b.x) + (j % 2 ? 1 : -1) * (0.3 + 0.9 * r());
      const len = crownH * (0.22 + 0.18 * r()) * (1.1 - 0.45 * t) * (1 - 0.35 * age * u);
      const y2 = Math.min(H * 0.97, b.y + len);
      const out = Math.min(mix(envelope(Math.min(y2, H * 0.9)), egg(Math.min(y2, H * 0.93)), age) * 1.04, Math.hypot(b.x, b.z) + len * (0.16 + 0.24 * r() + 0.2 * age * u));
      const rod = wand(i, a2, out, y2, len * 0.03);
      // Spurs and short upswept shoots up each wand.
      for (let m = 1; m < rod.length; m += 2) {
        const c = nodes.pos[rod[m]];
        const a3 = m * GOLDEN + j;
        const w = len * 0.24 * (0.6 + 0.6 * r());
        nodes.add(c.clone().add(V(Math.cos(a3) * w * 0.55, w * 0.85, Math.sin(a3) * w * 0.55)), rod[m], { grow: false });
      }
    }
  }
}

const HABITS = { plumes: growPlumes, curtain: growCurtain, spires: growSpires };

/** Branch chains for tube meshes: follow the thickest child, start a new chain at each fork. */
export function buildChains(nodes, rad) {
  const chains = [];
  const N = nodes.length;
  const start = [0];
  // Extra roots (multi-stem trunks share node 0).
  while (start.length) {
    const s = start.pop();
    const pts = [];
    const rs = [];
    const par = nodes.parent[s];
    if (par >= 0) {
      pts.push(nodes.pos[par]);
      rs.push(rad[s] * 1.05);
    }
    let i = s;
    for (;;) {
      pts.push(nodes.pos[i]);
      rs.push(rad[i]);
      const ks = nodes.kids[i];
      if (!ks.length) break;
      let main = ks[0];
      for (const k of ks) if (rad[k] > rad[main]) main = k;
      for (const k of ks) if (k !== main) start.push(k);
      i = main;
    }
    if (pts.length >= 2) chains.push({ pts, rs });
  }
  return chains.length ? chains : [{ pts: [nodes.pos[0], nodes.pos[Math.min(1, N - 1)]], rs: [0.1, 0.05] }];
}

/*
 * Leaves on every current-year shoot: the last couple of steps before each
 * twig tip. Each shoot carries the species' leaf count in its arrangement
 * (opposite pairs turned 90° each node, or alternate on a 2/5 spiral), on
 * petioles angled out from the twig, blades turned toward the light.
 *
 * Then a coverage pass: the crown is projected straight down, from three
 * 40° and three 15° sun angles, and wherever the leaves leave a gap, a short twig carries a
 * small leaf cluster into it, until the crown blocks about as much light as
 * the tree's density says (a mature maple or linden casts near-solid shade;
 * a honeylocust stays dappled).
 */
function placeLeaves(nodes, rad, depth, p) {
  const { sp, leaf, cb, envelope, crownH, r, D, target, streamers, chains } = p;
  const ground = p.ground || (() => 0);
  const leafArea = p.leafArea || 0.3; // opaque area of one leaf card, per length²
  const shoots = [];
  for (let i = 0; i < nodes.length; i++) {
    if (depth[i] > (p.frame?.clothe ?? (p.frame?.kind === 'cascade' ? 5 : 1)) || nodes.pos[i].y - ground(nodes.pos[i].x, nodes.pos[i].z) < cb * 0.85) continue;
    if (nodes.parent[i] < 0) continue;
    shoots.push(i);
  }
  const streamerSet = new Set();
  if (streamers.length) {
    for (const t of streamers) {
      let i = t;
      for (let k = 0; k < 60 && i >= 0 && nodes.kids[i].length <= 1; k++) {
        streamerSet.add(i);
        i = nodes.parent[i];
      }
    }
    const inShoots = new Set(shoots);
    for (const i of streamerSet) if (!inShoots.has(i)) shoots.push(i);
  }
  if (!shoots.length) return emptyLeaves();
  // A mound has far more shoots than it needs sprays: clothe an even share of them.
  if (p.frame?.kind === 'cascade' || p.frame?.clothe) {
    const keep = Math.min(1, (target * 2) / shoots.length);
    for (let i = shoots.length - 1; i >= 0; i--) if (r() > keep) shoots.splice(i, 1);
  }
  // An airy crown leaves some twigs bare and lets the gaps between them stand.
  const airy = p.foliage?.airy || sp.airy || 0;
  if (airy) for (let i = shoots.length - 1; i > 0; i--) if (r() < airy * 0.5) shoots.splice(i, 1);

  // Leaf scale: real size, enlarged only as far as the leaf budget needs to
  // clothe the crown, using the leaf's measured opaque area.
  const shell = (() => {
    let a = 0;
    for (let i = 0; i < 24; i++) a += 2 * Math.PI * Math.max(0.3, envelope(cb + ((i + 0.5) / 24) * crownH));
    return (a * crownH) / 24;
  })();
  const len = leaf.length + leaf.petiole;
  const count = Math.round(THREE.MathUtils.clamp(target, 800, 120000));
  const want = 2.4 * (0.5 + 0.6 * p.dens);
  // Very small leaves (Siberian elm, 2 in) may grow until each blocks about
  // 0.12 sq ft: at yard scale that reads the same, and keeps the count affordable.
  // Maple sprays hold life-size leaves, so they stay near that; only a sapling's are smaller.
  const spray = p.foliage;
  const scale = spray ? THREE.MathUtils.clamp(Math.sqrt((shell * want) / (count * len * len * leafArea)), 0.9, 1.25) * THREE.MathUtils.clamp(p.R / 2.5, 0.5, 1)
    : THREE.MathUtils.clamp(Math.sqrt((shell * want) / (count * len * len * leafArea)), 1, p.frame?.big ?? Math.max(2.2, Math.sqrt(0.12 / (len * len * leafArea))));
  const perShoot = Math.max(1, Math.round((count * 0.75) / shoots.length));

  const P = [];
  const Q = [];
  const S = [];
  const RND = [];
  const AO = [];
  const ORD = [];
  const q = new THREE.Quaternion();
  const m = new THREE.Matrix4();
  const aoAt = (b) => {
    const env = Math.max(0.3, envelope(b.y));
    const outer = THREE.MathUtils.clamp(Math.hypot(b.x, b.z) / env, 0, 1);
    const height = THREE.MathUtils.clamp((b.y - cb) / crownH, 0, 1);
    return { outer, height, ao: THREE.MathUtils.clamp(0.2 + 0.6 * outer * outer + 0.2 * height, 0, 1) };
  };
  const push = (base, tip, face, sz, info) => {
    const x = V().crossVectors(tip, face).normalize();
    m.makeBasis(x, tip, face);
    q.setFromRotationMatrix(m);
    P.push(base.x, base.y, base.z);
    Q.push(q.x, q.y, q.z, q.w);
    S.push(sz);
    RND.push(r());
    AO.push(info.ao);
    // Fall: outer, sunlit and upper leaves turn and drop first.
    ORD.push(THREE.MathUtils.clamp(0.55 * (1 - info.outer) + 0.25 * (1 - info.height) + 0.3 * r(), 0, 1));
  };
  const orientFace = (tip, outward, outer) => {
    // Sun leaves hold their blades flat to the light; shade leaves less so.
    const face = UP.clone().multiplyScalar(0.9).addScaledVector(outward, 0.45 + 0.4 * outer).addScaledVector(randUnit(r), spray ? spray.loose : 0.55);
    face.addScaledVector(tip, -face.dot(tip)).normalize();
    if (face.lengthSq() < 1e-4) face.copy(perp(tip));
    return face;
  };

  for (const i of shoots) {
    const a = nodes.pos[nodes.parent[i]];
    const b = nodes.pos[i];
    const dir = V().subVectors(b, a).normalize();
    const hanging = streamerSet.has(i);
    const shootLen = D * (hanging ? 1 : 0.9);
    const outward = V(b.x, 0, b.z).normalize();
    const info = aoAt(b);
    const side = perp(dir);
    const phase = r() * Math.PI * 2;
    for (let k = 0; k < perShoot; k++) {
      const t = (k + 0.5) / perShoot;
      const base = a.clone().lerp(b, 0.25).addScaledVector(dir, t * shootLen);
      const az = sp.arrange === 'opposite' ? phase + Math.floor(k / 2) * (Math.PI / 2) + (k % 2) * Math.PI : phase + k * GOLDEN;
      const around = side.clone().applyAxisAngle(dir, az);
      const pet = THREE.MathUtils.degToRad(hanging ? 25 : 45 + 25 * r());
      const tip = dir.clone().multiplyScalar(Math.cos(pet)).addScaledVector(around, Math.sin(pet));
      if (hanging) tip.lerp(V(0, -1, 0), 0.5);
      if (spray) tip.y = tip.y * 0.5 - spray.hang * (0.6 + 0.8 * r());
      else tip.y -= sp.droop ? sp.droop * (0.5 + 0.9 * r()) : 0.25 * r();
      tip.normalize();
      base.addScaledVector(around, 0.02);
      push(base, tip, orientFace(tip, outward, info.outer), len * scale * (0.75 + 0.45 * r()) * (hanging ? 0.9 : 1), info);
    }
  }

  // ---- coverage pass
  const goal = p.frame?.cover ?? THREE.MathUtils.clamp(0.3 + 0.68 * p.dens, 0.5, 0.97) * (1 - 0.6 * airy);
  const foot = Math.sqrt(leafArea / Math.PI); // footprint radius per unit leaf length
  const meanLen = len * scale;
  const cell = THREE.MathUtils.clamp(meanLen * foot * 0.5, 0.05, 0.4);
  // Enough fill to cover the crown's surface about twice over, which small
  // leaves on a narrow crown (birches) need far more of than their shoots carry.
  const budget = Math.round(THREE.MathUtils.clamp((2.2 * shell) / (meanLen * meanLen * leafArea), S.length * 1.1, S.length * 3));
  let added = 0;
  const twigGrid = new Grid(D * 4);
  shoots.forEach((i, k) => twigGrid.add(k, nodes.pos[i]));
  const twigNodes = shoots.map((i) => nodes.pos[i]);
  const dirs = [V(0, -1, 0)];
  const el = THREE.MathUtils.degToRad(40);
  for (let k = 0; k < 3; k++) {
    const az = (k / 3) * Math.PI * 2 + 0.4;
    dirs.push(V(Math.cos(az) * Math.cos(el), -Math.sin(el), Math.sin(az) * Math.cos(el)).normalize());
  }
  // Low sun (and the side view that matters most for a narrow column).
  const lo = THREE.MathUtils.degToRad(15);
  for (let k = 0; k < 3; k++) {
    const az = (k / 3) * Math.PI * 2 + 1.45;
    dirs.push(V(Math.cos(az) * Math.cos(lo), -Math.sin(lo), Math.sin(az) * Math.cos(lo)).normalize());
  }
  // Fill only near real twigs, so the crown keeps its clumps and scalloped
  // edge instead of rounding out to the smooth envelope. A voxel grid marks
  // everything within reach of a shoot.
  const reach = D * 1.3 + meanLen * 0.9;
  const vs = reach / 1.5;
  let vx0 = Infinity, vy0 = Infinity, vz0 = Infinity, vx1 = -Infinity, vy1 = -Infinity, vz1 = -Infinity;
  for (const t of twigNodes) {
    vx0 = Math.min(vx0, t.x); vy0 = Math.min(vy0, t.y); vz0 = Math.min(vz0, t.z);
    vx1 = Math.max(vx1, t.x); vy1 = Math.max(vy1, t.y); vz1 = Math.max(vz1, t.z);
  }
  vx0 -= reach; vy0 -= reach; vz0 -= reach;
  const VX = Math.ceil((vx1 + reach - vx0) / vs) + 1;
  const VY = Math.ceil((vy1 + reach - vy0) / vs) + 1;
  const VZ = Math.ceil((vz1 + reach - vz0) / vs) + 1;
  const vox = new Uint8Array(VX * VY * VZ);
  const vr = Math.ceil(reach / vs);
  for (const t of twigNodes) {
    const ix = Math.floor((t.x - vx0) / vs), iy = Math.floor((t.y - vy0) / vs), iz = Math.floor((t.z - vz0) / vs);
    for (let z = Math.max(0, iz - vr); z <= Math.min(VZ - 1, iz + vr); z++)
      for (let y = Math.max(0, iy - vr); y <= Math.min(VY - 1, iy + vr); y++)
        for (let x = Math.max(0, ix - vr); x <= Math.min(VX - 1, ix + vr); x++) {
          const dx = vx0 + (x + 0.5) * vs - t.x, dy = vy0 + (y + 0.5) * vs - t.y, dz = vz0 + (z + 0.5) * vs - t.z;
          if (dx * dx + dy * dy + dz * dz <= reach * reach) vox[(z * VY + y) * VX + x] = 1;
        }
  }
  const inside = (pt) => {
    const x = Math.floor((pt.x - vx0) / vs), y = Math.floor((pt.y - vy0) / vs), z = Math.floor((pt.z - vz0) / vs);
    if (x < 0 || y < 0 || z < 0 || x >= VX || y >= VY || z >= VZ) return false;
    return vox[(z * VY + y) * VX + x] === 1;
  };
  const tipV = V();
  const nV = V();
  const cV = V();
  // Drafts (slider drags) skip the pass; the full build follows shortly.
  for (const d of p.noFill ? [] : dirs) {
    const u = perp(d);
    const v = V().crossVectors(d, u).normalize();
    // Grid bounds from the crown volume's projection.
    const R = Math.max(...Array.from({ length: 16 }, (_, i) => envelope(cb + ((i + 0.5) / 16) * crownH)));
    const mid = V(0, cb + crownH / 2, 0);
    const ou = mid.dot(u);
    const ov = mid.dot(v);
    const ext = R + crownH * 0.6 + 2;
    const N = Math.min(1600, Math.ceil((2 * ext) / cell));
    const cs = (2 * ext) / N;
    const cov = new Uint8Array(N * N);
    const sil = new Uint8Array(N * N);
    const toCell = (pt) => [Math.floor((pt.dot(u) - ou + ext) / cs), Math.floor((pt.dot(v) - ov + ext) / cs)];
    // Silhouette: the twig-reach voxels projected on a 4× coarser grid (the
    // crown's outline doesn't need leaf resolution).
    const C = 4;
    const NC = Math.ceil(N / C);
    const silC = new Uint8Array(NC * NC);
    const csC = cs * C;
    const sr = (vs * 0.62) / csC;
    const vc = V();
    for (let z = 0; z < VZ; z++)
      for (let y = 0; y < VY; y++)
        for (let x = 0; x < VX; x++) {
          if (!vox[(z * VY + y) * VX + x]) continue;
          vc.set(vx0 + (x + 0.5) * vs, vy0 + (y + 0.5) * vs, vz0 + (z + 0.5) * vs);
          const fu = (vc.dot(u) - ou + ext) / csC;
          const fv = (vc.dot(v) - ov + ext) / csC;
          for (let j = Math.max(0, Math.floor(fv - sr)); j <= Math.min(NC - 1, Math.ceil(fv + sr)); j++)
            for (let i = Math.max(0, Math.floor(fu - sr)); i <= Math.min(NC - 1, Math.ceil(fu + sr)); i++)
              if ((i + 0.5 - fu) ** 2 + (j + 0.5 - fv) ** 2 <= sr * sr) silC[j * NC + i] = 1;
        }
    for (let y = 0; y < N; y++) {
      const row = Math.floor(y / C) * NC;
      for (let x = 0; x < N; x++) if (silC[row + Math.floor(x / C)]) sil[y * N + x] = 1;
    }
    const stamp = (i) => {
      q.fromArray(Q, i * 4);
      tipV.set(0, 1, 0).applyQuaternion(q);
      nV.set(0, 0, 1).applyQuaternion(q);
      cV.fromArray(P, i * 3).addScaledVector(tipV, S[i] * 0.6);
      const w = S[i] * foot * Math.max(0.3, Math.abs(nV.dot(d)));
      // Mark only cells whose centres the leaf's footprint actually covers.
      const fu = (cV.dot(u) - ou + ext) / cs;
      const fv = (cV.dot(v) - ov + ext) / cs;
      const wr = w / cs;
      let fresh = 0;
      for (let y = Math.floor(fv - wr); y <= Math.ceil(fv + wr); y++)
        for (let x = Math.floor(fu - wr); x <= Math.ceil(fu + wr); x++) {
          if ((x + 0.5 - fu) ** 2 + (y + 0.5 - fv) ** 2 > wr * wr) continue;
          if (x < 0 || y < 0 || x >= N || y >= N) continue;
          const k = y * N + x;
          if (!cov[k]) {
            cov[k] = 1;
            if (sil[k]) fresh++;
          }
        }
      return fresh;
    };
    for (let i = 0; i < S.length; i++) stamp(i);
    const gaps = [];
    let silN = 0;
    let covN = 0;
    for (let k = 0; k < N * N; k++) {
      if (!sil[k]) continue;
      silN++;
      if (cov[k]) covN++;
      else gaps.push(k);
    }
    // Shuffle so fills spread over the crown rather than sweeping it.
    for (let k = gaps.length - 1; k > 0; k--) {
      const j = Math.floor(r() * (k + 1));
      [gaps[k], gaps[j]] = [gaps[j], gaps[k]];
    }
    for (const gk of gaps) {
      if (covN / Math.max(1, silN) >= goal || added >= budget) break;
      if (cov[gk]) continue;
      // March along the light from outside the crown to where it enters.
      const ci = gk % N;
      const cj = Math.floor(gk / N);
      const origin = V().addScaledVector(u, (ci + 0.5) * cs - ext + ou).addScaledVector(v, (cj + 0.5) * cs - ext + ov);
      // origin lies on the plane through the crown centre; step back along -d.
      origin.add(d.clone().multiplyScalar(mid.dot(d)));
      const start = origin.clone().addScaledVector(d, -(R + crownH));
      let hit = null;
      const step = Math.max(0.35, meanLen * 0.4);
      const pt = V();
      for (let s2 = 0; s2 < ((R + crownH) * 2) / step; s2++) {
        pt.copy(start).addScaledVector(d, s2 * step);
        if (inside(pt)) {
          hit = pt.clone().addScaledVector(d, meanLen * 0.2);
          break;
        }
      }
      if (!hit) {
        cov[gk] = 1;
        continue;
      }
      if (spray) hit.y = Math.max(hit.y, ground(hit.x, hit.z) + 0.05);
      // A short twig from the nearest shoot carries a small cluster into the gap.
      let best = twigNodes[0];
      let bd = Infinity;
      twigGrid.near(hit, (k) => {
        const dd = twigNodes[k].distanceToSquared(hit);
        if (dd < bd) {
          bd = dd;
          best = twigNodes[k];
        }
      });
      const graft = p.frame?.graft || p.frame?.strung; // no stray twigs: they would bristle out of a bare weeper
      if ((spray || graft || sp.airy) && bd > (D * 1.2 + meanLen * (graft ? 0.8 : 0.4)) ** 2) {
        // Too far from any twig: a spray here would float.
        cov[gk] = 1;
        continue;
      }
      if (bd < (D * 4) ** 2 && chains && !graft) chains.push({ pts: [best, hit.clone()], rs: [0.03, 0.012] });
      const outward = V(hit.x, 0, hit.z).normalize();
      const info = aoAt(hit);
      const n = 3;
      for (let k = 0; k < n; k++) {
        const tip = randUnit(r).addScaledVector(d, -0.3);
        tip.addScaledVector(d, -tip.dot(d) * 0.6).normalize();
        // Sprays filling a gap still point outward and hang like their neighbours.
        if (spray) tip.multiplyScalar(0.6).addScaledVector(outward, 0.6).setY(tip.y * 0.35 - spray.hang).normalize();
        else if (sp.droop) tip.addScaledVector(outward, 0.5).setY(tip.y * 0.4 - sp.droop * 0.8).normalize();
        const base = hit.clone().addScaledVector(randUnit(r), meanLen * 0.25);
        push(base, tip, orientFace(tip, outward, info.outer), len * scale * (0.8 + 0.4 * r()), info);
        covN += stamp(S.length - 1);
        added++;
      }
      if (!cov[gk]) {
        // The cluster landed beside this cell; count it covered so we move on.
        cov[gk] = 1;
        covN++;
      }
    }
  }

  const out = {
    count: S.length,
    pos: new Float32Array(P),
    quat: new Float32Array(Q),
    scale: new Float32Array(S),
    rand: new Float32Array(RND),
    ao: new Float32Array(AO),
    order: new Float32Array(ORD),
    length: len * scale,
    filled: added,
  };
  return out;
}
function emptyLeaves() {
  return { count: 0, pos: new Float32Array(0), quat: new Float32Array(0), scale: new Float32Array(0), rand: new Float32Array(0), ao: new Float32Array(0), order: new Float32Array(0), length: 0 };
}

/* Maple seeds: clusters at the shoot tips, hanging among the leaves or held up above them. */
function placeSamaras(nodes, depth, orn, p) {
  const { cb, envelope, r, H } = p;
  const list = [];
  // A sapling carries none; a tree comes into full seed as it gains height.
  const bearing = orn.amount * THREE.MathUtils.clamp((H - 3) / 4, 0, 1);
  for (let i = 0; i < nodes.length; i++) {
    if (depth[i] > 0 || nodes.parent[i] < 0 || nodes.pos[i].y < cb) continue;
    const b = nodes.pos[i];
    const outer = THREE.MathUtils.clamp(Math.hypot(b.x, b.z) / Math.max(0.3, envelope(b.y)), 0, 1);
    if (r() > bearing * (0.3 + 0.7 * outer)) continue;
    const dir = V().subVectors(b, nodes.pos[nodes.parent[i]]).normalize();
    const n = 1 + Math.round(r() * 1.4);
    for (let k = 0; k < n; k++) {
      const pos = b.clone().addScaledVector(dir, 0.1 + 0.3 * r()).addScaledVector(randUnit(r), k * 0.2);
      pos.y += orn.up ? 0.12 + 0.2 * orn.size : -0.05; // clear of the leaves, or down among them
      list.push({ pos, dir: V(dir.x * 0.4, 1, dir.z * 0.4).addScaledVector(randUnit(r), 0.3).normalize(), rand: r(), outer });
    }
  }
  return list;
}

/* Flowers, fruit, catkins, acorns, pods: hung from shoot tips. */
function placeOrnaments(nodes, depth, p) {
  const { sp, cb, crownH, envelope, r, H } = p;
  const out = [];
  for (const orn of sp.ornaments || []) {
    const list = [];
    if (orn.type === 'samara') {
      out.push({ ...orn, list: placeSamaras(nodes, depth, orn, p) });
      continue;
    }
    // Trees that flower on bare wood (redbud, magnolia, plums) carry flowers
    // all along last year's twigs, not only at the tips: a cloud of colour.
    const bareWood = orn.type === 'blossom' && orn.to != null && orn.to <= 8;
    for (let i = 0; i < nodes.length; i++) {
      // Weeping branches flower down their length, below the crown's foot too.
      const along = (sp.weeping || p.frame?.strung) && ((p.frame?.strung && orn.type === 'pome') || orn.type === 'blossom' || orn.type === 'pussy');
      if (depth[i] > (along ? p.frame?.strung ?? (crownH * 0.7) / p.D : bareWood ? 1 : 0) || nodes.pos[i].y < (along ? cb * 0.4 : p.frame ? 0 : cb)) continue;
      const b = nodes.pos[i];
      const a = nodes.pos[nodes.parent[i]] || b;
      const dir = V().subVectors(b, a).normalize();
      const outer = THREE.MathUtils.clamp(Math.hypot(b.x, b.z) / Math.max(0.3, envelope(b.y)), 0, 1);
      const height = (b.y - cb) / crownH;
      let chance = { blossom: 0.9, panicle: 0.65, smoke: 0.5, bract: 0.35, catkin: 0.3, strobile: 0.25, acorn: 0.3, drupe: 0.4, pome: 0.55, pod: 0.25, pussy: 0.9 }[orn.type] ?? 0.3;
      if (along) chance *= orn.type === 'pome' ? 0.2 : orn.fill ?? 0.55;
      if (orn.type === 'panicle' && !orn.hang) chance *= height > 0.35 ? 1 : 0.3;
      if (r() > chance * (0.5 + 0.5 * outer)) continue;
      const hang = !!orn.hang || !(orn.type === 'blossom' || orn.type === 'panicle' || orn.type === 'smoke');
      // Star and goblet magnolias, kousa bracts: one big flower at a time, facing up.
      const d = orn.stand ? V(dir.x * 0.5, 1, dir.z * 0.5).addScaledVector(randUnit(r), 0.3).normalize()
        : hang ? V(dir.x * 0.25, -1, dir.z * 0.25).addScaledVector(randUnit(r), 0.25).normalize()
        : dir.clone().lerp(UP, orn.type === 'panicle' ? 0.6 : orn.type === 'smoke' ? 0.45 : 0.3).addScaledVector(randUnit(r), 0.4).normalize();
      // A young tree carries fewer of its big flower spikes.
      const reps = orn.type === 'panicle' && orn.loose ? Math.max(1, Math.round(orn.many * Math.min(1, H / 30))) : orn.many ?? (orn.type === 'blossom' ? (bareWood ? 4 : 3) : orn.type === 'pussy' ? 3 : orn.type === 'pome' ? 2 : 1);
      // The coverage pass clothes the crown out past the twig tips, so flowers
      // sit out at that leaf surface (fruit a little inside it) to be seen.
      // (Flowers that open on bare wood stay on the twigs.)
      const leafy = orn.to == null || orn.to > 8;
      // Smoke sits down among the leaves, not out past them.
      const reach = along && p.frame?.strung ? p.frame.proud * Math.min(1, p.D / 0.45) : leafy ? (p.D * 1.3 + (p.leafLen || p.D) * 0.9) * (orn.type === 'smoke' ? 0.35 : hang ? 0.6 : 1.15) : 0;
      const out = V(b.x, 0, b.z).normalize().multiplyScalar(0.7).add(dir.clone().multiplyScalar(0.5)).add(V(0, hang ? 0 : 0.3, 0)).normalize();
      const at = b.clone().addScaledVector(out, reach);
      for (let k = 0; k < reps; k++) {
        const pos = (bareWood || orn.type === 'pussy' ? b.clone().lerp(a, r() * 0.8) : at.clone()).addScaledVector(randUnit(r), reps > 1 ? orn.type === 'pussy' ? 0.04 : p.frame && !orn.loose ? 0.09 : orn.loose ? orn.loose * Math.min(1, p.D / 0.6) : 0.18 : 0.02);
        list.push({ pos, dir: k ? d.clone().addScaledVector(randUnit(r), 0.35).normalize() : d, rand: r(), outer });
      }
    }
    out.push({ ...orn, list });
  }
  return out;
}
