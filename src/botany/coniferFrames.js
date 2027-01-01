import * as THREE from 'three';
import { Nodes, buildChains, envelopeLUT, rng, hash } from './grow.js';

/*
 * Branch frameworks for the named conifers (settings in conifers.js).
 *
 * Each frame lays down limbs inside the crown outline, in feet:
 *   mound   limbs fan from a low crown to an even shell of branch tips
 *   tier    a leader with whorls of limbs
 *   arms    a cluster of upright, foliage-wrapped columns
 *   drape   a trained leader whose limbs arch over and hang
 *   weep    an upright leader with separate swooping limbs, each hung with a curtain
 * One dresser then clothes every limb with side branchlets and life-size
 * shoots. Shoots never stretch to fill a crown: a bigger plant grows more.
 */

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const GOLDEN = 2.399963;
const { clamp, lerp, smoothstep } = THREE.MathUtils;
const randUnit = (r) => {
  const z = r() * 2 - 1;
  const a = r() * Math.PI * 2;
  const s = Math.sqrt(1 - z * z);
  return V(Math.cos(a) * s, z, Math.sin(a) * s);
};
const perp = (d) => V().crossVectors(d, Math.abs(d.y) < 0.9 ? UP : V(1, 0, 0)).normalize();
const around = (a) => V(Math.cos(a), 0, Math.sin(a));
const cubic = (a, b, c, d, t) => {
  const m = 1 - t;
  return V().addScaledVector(a, m * m * m).addScaledVector(b, 3 * m * m * t).addScaledVector(c, 3 * m * t * t).addScaledVector(d, t * t * t);
};
const curve = (a, b, c, d, n) => Array.from({ length: n + 1 }, (_, i) => cubic(a, b, c, d, i / n));
/** Slow lumps over the crown, so no mound is a perfect ball. */
function lumps(r) {
  const w = Array.from({ length: 5 }, () => [1 + Math.floor(r() * 4), r() * 6.28, 2 + r() * 5, r() * 6.28]);
  return (a, u) => w.reduce((s, [k, p, m, q]) => s + Math.sin(a * k + p) * Math.sin(u * m + q), 0) / 2.6;
}

/** Everything a frame needs, and the dresser that clothes its limbs. Any frame may set coneAt: how far past a limb's tip its cone sits, in shoot lengths. */
function workshop(p) {
  const { H, R, cb, fn, frame, foliage, art, variant, dens } = p;
  const r = rng(hash(`${p.key}|${H.toFixed(1)}|${R.toFixed(1)}|${variant}`));
  const ground = p.ground || (() => 0);
  const crownH = Math.max(0.3, H - cb);
  const env = envelopeLUT(fn, R, cb, crownH);
  // Shoots keep their life size, except on a plant too small to carry them.
  const size = clamp(Math.min(R, H * 0.6) / (art.length * 2.6), 0.45, 1) * (foliage.size ?? 1);
  const L = art.length * size;
  const shoots = [];
  const chains = [];
  const cones = [];
  const shade = (q) => {
    const outer = clamp(Math.hypot(q.x, q.z) / Math.max(0.15, env(q.y)), 0, 1);
    const high = clamp((q.y - cb) / crownH, 0, 1);
    return { outer, high };
  };
  const outward = (q, a) => V(q.x, 0, q.z).setLength(Math.abs(a.y) + 1e-3).addScaledVector(UP, 1.05 - Math.abs(a.y));
  const fine = (y) => (art.branch ? clamp(env(y) / (L * 1.3), 0.28, 1) : frame.taper ? clamp(env(y) / (L * 1.1), 0.5, 1) : 1);
  const put = (pos, axis, k = 1, lie = null) => {
    const a = axis.clone().addScaledVector(randUnit(r), foliage.loose ?? 0.15).normalize();
    // Flat sprays face the light: up when level, out from the plant when hanging. Round shoots roll freely.
    // A plume curves toward its face, so it faces the sky.
    const f = (lie || (art.rises ? UP.clone().addScaledVector(randUnit(r), 0.35) : art.flat ? outward(pos, a).addScaledVector(randUnit(r), foliage.tumble ?? 0.35) : randUnit(r))).clone();
    f.addScaledVector(a, -f.dot(a));
    if (f.lengthSq() < 1e-3) f.copy(perp(a));
    f.normalize();
    const s = size * k * (0.82 + 0.34 * r()) * fine(pos.y);
    const y0 = ground(pos.x, pos.z) + 0.02;
    const q = pos.clone();
    q.y = Math.max(q.y, y0);
    if (q.y + a.y * L * s < y0) a.setY((y0 - q.y) / (L * s)).normalize();
    shoots.push({ pos: q, axis: a, face: f, s, rand: r() });
  };
  /*
   * Clothe a limb. `f` is the variety's foliage block:
   *   bare    inner share of the limb left without foliage
   *   gap     spacing of side branchlets, in shoot lengths
   *   pitch   spacing of shoots along a branchlet, in shoot lengths
   *   fan     branchlet length, as a share of the limb beyond it;  reach: the most it can be, ft
   *   splay   how far branchlets and shoots stand off the limb, 0–1
   *   flat    0 all round the limb → 1 level sprays
   *   hang    how strongly branchlets droop;  up: how much shoots turn skyward
   *   tuft    extra shoots crowding each tip
 *   twig    least thickness of a branchlet, ft;  wood: false leaves branchlets undrawn, where foliage hides them
   */
  // Full-sized spruces and firs don't cone until they are well grown.
  const bears = art.branch && p.grownUp ? smoothstep(H, 12, 25) : 1;
  const clothe = (pts, f = {}, thick = 0.02) => {
    const o = { bare: 0.25, gap: 0.8, pitch: 0.45, fan: 0.5, reach: 99, splay: 0.6, flat: 0, hang: 0, up: 0, tuft: 3, ...foliage, ...f };
    const at = [0];
    for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + pts[i].distanceTo(pts[i - 1]));
    const len = at[at.length - 1];
    if (len < 1e-3) return;
    const sample = (s) => {
      let i = 1;
      while (i < pts.length - 1 && at[i] < s) i++;
      const t = clamp((s - at[i - 1]) / Math.max(1e-5, at[i] - at[i - 1]), 0, 1);
      return [V().lerpVectors(pts[i - 1], pts[i], t), V().subVectors(pts[i], pts[i - 1]).normalize()];
    };
    const turn = (d) => d.addScaledVector(UP, o.up - o.hang * 0.5).normalize();
    const gap = Math.max(0.02, (L * o.gap) / (0.55 + 0.5 * dens));
    const phase = r() * 6.28;
    let k = 0;
    for (let s = len * o.bare + gap * r(); s < len - gap * 0.3; s += gap * (0.85 + 0.3 * r()), k++) {
      const [q, along] = sample(s);
      const level = V().crossVectors(along, UP);
      const side = level.lengthSq() > 0.02 && r() < o.flat ? level.normalize().multiplyScalar(k % 2 ? 1 : -1)
        : perp(along).applyAxisAngle(along, phase + k * GOLDEN);
      const dir = along.clone().multiplyScalar(1 - o.splay * 0.6).addScaledVector(side, o.splay).normalize();
      // Weeping limbs are roofed by shoots lying along them, so the wood stays hidden.
      if (o.hang > 0.4) put(q.clone().addScaledVector(UP, thick), along.clone().addScaledVector(side, 0.3), 1, side);
      const bl = Math.min(o.reach, (len - s) * o.fan + L * 0.4) * (0.7 + 0.6 * r());
      if (bl < L * 0.9) {
        put(q, turn(dir.clone()));
        continue;
      }
      const end = q.clone().addScaledVector(dir, bl).addScaledVector(UP, -o.hang * bl * 0.8);
      const mid = q.clone().addScaledVector(dir, bl * 0.55).addScaledVector(UP, -o.hang * bl * 0.15);
      for (const e of [end, mid]) e.y = Math.max(e.y, ground(e.x, e.z) + 0.04);
      const B = [q, mid, end];
      if (o.wood !== false) chains.push({ pts: B, rs: [thick * 0.6, thick * 0.42, thick * 0.2].map((v) => Math.max(o.twig ?? 0.006, v)) });
      const m = Math.max(1, Math.round(bl / (L * o.pitch)));
      for (let j = 0; j < m; j++) {
        const t = (j + 0.6) / m;
        const a = V().lerpVectors(B[t < 0.5 ? 0 : 1], B[t < 0.5 ? 1 : 2], (t % 0.5) * 2);
        const d = V().subVectors(B[t < 0.5 ? 1 : 2], B[t < 0.5 ? 0 : 1]).normalize();
        const s2 = V().crossVectors(d, o.flat > 0.5 ? UP : side);
        if (s2.lengthSq() < 0.02) s2.copy(perp(d)); else s2.normalize();
        if (r() > o.flat) s2.applyAxisAngle(d, r() * 6.28);
        put(a, turn(d.clone().multiplyScalar(0.8).addScaledVector(s2, (j % 2 ? 1 : -1) * o.splay)));
      }
      put(end, turn(V().subVectors(end, mid).normalize()));
    }
    const [tip, along] = sample(len);
    put(tip, turn(along.clone()), 1.05);
    for (let j = 0; j < o.tuft; j++) {
      const side = perp(along).applyAxisAngle(along, phase + (j / o.tuft) * 6.28);
      put(tip.clone().addScaledVector(along, -L * (0.15 + 0.3 * r())), turn(along.clone().multiplyScalar(0.75).addScaledVector(side, o.splay * 1.1)), 0.92);
    }
    if (p.cones && r() < p.cones * bears) cones.push({ pos: tip.clone().addScaledVector(along, L * (frame.coneAt ?? 0.35) * fine(tip.y)), dir: turn(along.clone()).lerp(UP, 0.35).normalize(), rand: r(), outer: 1 });
  };
  /* The leader: one upright shoot ending exactly at the top, over a few rising ones. */
  const spire = (top, R) => {
    const s = Math.min(size, (R * 0.9 + 0.2) / art.length) * 0.85;
    const add = (y, tilt, a, k) => {
      const axis = V(Math.cos(a) * tilt, 1, Math.sin(a) * tilt).normalize();
      shoots.push({ pos: top.clone().addScaledVector(UP, -y), axis, face: perp(axis), s: s * k, rand: r() });
    };
    const l = art.length * s;
    add(l, 0, 0, 1);
    for (let i = 0; i < 16; i++) add(l * (0.72 + 0.1 * i), 0.5 + 0.08 * i, i * GOLDEN, 0.3 + 0.04 * i);
  };
  return { r, ground, crownH, env, L, size, shoots, chains, cones, clothe, put, shade, spire };
}

/*
 * Join tips to a growing skeleton the way a plant would: each takes the
 * shortest way home, counting the distance already travelled from the root.
 */
function connect(nodes, far, target, step, bow, r) {
  let best = 0;
  let cost = Infinity;
  for (let i = 0; i < nodes.length; i++) {
    const c = nodes.pos[i].distanceTo(target) + far[i] * 0.55;
    if (c < cost) { cost = c; best = i; }
  }
  const a = nodes.pos[best].clone();
  const d = a.distanceTo(target);
  const n = Math.max(1, Math.round(d / step));
  const side = randUnit(r).multiplyScalar(d * 0.1 * (bow.wander ?? 0));
  const out = [best];
  let prev = best;
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    const q = V().lerpVectors(a, target, t).addScaledVector(UP, Math.sin(Math.PI * t) * d * (bow.arch ?? 0)).addScaledVector(side, Math.sin(Math.PI * 2 * t) * (i < n ? 1 : 0));
    const j = nodes.add(q, prev);
    far[j] = far[prev] + q.distanceTo(nodes.pos[prev]);
    prev = j;
    out.push(j);
  }
  return prev;
}

/*
 * mound – tip: spacing of branch tips, ft;  lump: how uneven the surface is;
 *   shell: foliage depth, in shoot lengths;  rise: 0 tips point straight out → 1 up;
 *   coreTop: how far up the plant its dark heart reaches, as a share of its height;
 *   spiral: clipped into a screw of this many turns;  inset: most of the radius the shoots may take up;  droop: tips nod;  wander: crooked limbs;  arch: limbs bow upward;  trunk: bare stem share
 */
function mound(w, p) {
  const f = { tip: 0.35, lump: 0.1, shell: 2, rise: 0.3, droop: 0, wander: 0.2, arch: 0.1, trunk: 0.1, ...p.frame };
  const { r, env, crownH, L, ground } = w;
  const { H, R, cb } = p;
  const nodes = new Nodes();
  const far = [0];
  nodes.add(V(0, 0, 0), -1);
  const stem = Math.max(4, Math.round((H * f.trunk) / 0.8)); // a column's trunk runs up inside it
  for (let i = 1; i <= stem; i++) {
    nodes.add(V((r() - 0.5) * 0.06 * R, H * f.trunk * (i / stem), (r() - 0.5) * 0.06 * R), i - 1);
    far[i] = nodes.pos[i].y;
  }
  const bump = lumps(r);
  const inset = Math.min(L * 1.15, R * (f.inset ?? 0.45));
  const shellAt = (u, a, k) => {
    let b = 1 - f.lump * (0.5 + 0.5 * bump(a, u));
    if (f.spiral) b *= 1 - 0.8 * smoothstep(Math.cos(u * f.spiral * Math.PI * 2 - a), -0.2, 0.5);
    const y = cb + u * crownH;
    const out = Math.max(0, env(y) - inset) * b * k;
    const top = cb + Math.max(0.1, crownH - inset * 0.8) * u * (0.6 + 0.4 * b) * lerp(0.75, 1, k);
    return V(Math.cos(a) * out, Math.max(top, L * 0.25) + ground(Math.cos(a) * out, Math.sin(a) * out), Math.sin(a) * out);
  };
  // Even spread over the outline: bands weighted by their area.
  const bands = 64;
  const cum = [0];
  for (let i = 0; i < bands; i++) {
    const u0 = i / bands;
    const u1 = (i + 1) / bands;
    const a = env(cb + u0 * crownH);
    const b = env(cb + u1 * crownH);
    cum.push(cum[i] + Math.PI * (a + b) * Math.hypot(crownH / bands, a - b));
  }
  const area = cum[bands];
  const tip = Math.min(f.tip, 0.1 + 0.09 * Math.sqrt(2 * R * H)); // young plants branch finer
  const n = Math.round(clamp(area / (tip * tip), 24, p.high ? 1500 : 900) * (p.draft ? 0.35 : 1));
  const tips = [];
  for (let i = 0; i < n; i++) {
    const want = ((i + 0.5) / n) * area;
    let b = 0;
    while (b < bands - 1 && cum[b + 1] < want) b++;
    const u = (b + (want - cum[b]) / Math.max(1e-6, cum[b + 1] - cum[b])) / bands;
    const a = i * GOLDEN + (r() - 0.5) * 0.5;
    tips.push({ u, a });
  }
  // Inner forks first, so limbs divide on the way out.
  const step = Math.max(L * 0.7, R * 0.1);
  for (const [k, share] of [[0.36, 0.03], [0.64, 0.14]]) {
    const m = Math.max(4, Math.round(n * share));
    for (let i = 0; i < m; i++) {
      const t = tips[Math.floor(((i + 0.5) / m) * n)];
      connect(nodes, far, shellAt(t.u, t.a, k), step, f, r);
    }
  }
  const before = nodes.length;
  const ends = tips.map((t) => connect(nodes, far, shellAt(t.u, t.a, 1), step, f, r));
  const rad = radii(nodes, Math.max(0.05, 0.02 * H + 0.014 * R), 0.007);
  w.chains.push(...buildChains(nodes, rad));
  for (const e of ends) {
    // The leafy end of each limb: back from the tip as far as light reaches.
    const pts = [nodes.pos[e].clone()];
    let i = e;
    let d = 0;
    while (nodes.parent[i] >= 0 && d < L * f.shell) {
      const q = nodes.pos[nodes.parent[i]];
      d += q.distanceTo(pts[0]);
      pts.unshift(q.clone());
      i = nodes.parent[i];
      if (i < before && d > L) break;
    }
    const tip = pts[pts.length - 1];
    const out = V(tip.x, (tip.y - cb - crownH * 0.25) * (R / crownH), tip.z).normalize();
    out.lerp(UP, f.rise).addScaledVector(UP, -f.droop).normalize();
    pts.push(tip.clone().addScaledVector(out, L * 0.25));
    w.clothe(pts, { bare: 0 }, 0.02);
  }
  return Math.max(0.05, 0.02 * H + 0.014 * R);
}

function radii(nodes, trunkR, tip, e = 2.3) {
  const rad = new Float32Array(nodes.length);
  for (let i = nodes.length - 1; i >= 0; i--) {
    const ks = nodes.kids[i];
    rad[i] = ks.length ? ks.reduce((s, k) => s + rad[k] ** e, 0) ** (1 / e) : tip;
  }
  const k = trunkR / Math.max(1e-4, rad[0]);
  for (let i = 0; i < rad.length; i++) rad[i] *= 1 + (k - 1) * Math.sqrt(rad[i] / (rad[0] || 1));
  return rad;
}

/*
 * tier – whorl: spacing up the leader, ft;  per: limbs in a whorl;  low, top: how
 *   steeply limbs rise at the bottom and top (rise over run);  sag: belly of a
 *   limb;  lift: upturned tip;  uneven: spread of limb lengths;  between: odd
 *   limbs between whorls;  sway: how far the leader wanders;
 *   taper: true draws shoots smaller where the crown narrows, for a fine point;  limb: thickness of the limbs;  point: how wide the last of the crown is for its height;  stepped: pulls
 *   whorls into this many separate tiers
 */
function tier(w, p) {
  const f = { whorl: 0.6, per: 6, low: 0, top: 0.8, sag: 0.08, lift: 0.1, uneven: 0.2, between: 0.3, sway: 0.02, lump: 0.1, ...p.frame };
  const { r, env, crownH, L, ground } = w;
  const { H, R, cb } = p;
  const trunkR = Math.max(0.05, 0.014 * H + 0.01 * R);
  const ph = r() * 6.28;
  const axis = (y) => {
    const t = clamp(y / H, 0, 1);
    return V(Math.sin(t * 5 + ph) * R * f.sway * t, y, Math.cos(t * 4 + ph) * R * f.sway * t);
  };
  const lead = Array.from({ length: 15 }, (_, i) => axis((i / 14) * (H - L * 0.9)));
  w.chains.push({ pts: lead, rs: lead.map((_, i) => trunkR * (1 - 0.92 * (i / 14))) });
  const bump = lumps(r);
  // A young tree has its whorls close together, and any tree has them closer toward the top.
  const whorl = Math.min(f.whorl, 0.1 + 0.035 * H);
  const close = p.art.branch ? 0.45 : 0;
  const n = Math.max(5, Math.round((crownH / whorl) * (1 + close * 0.5) * (p.draft ? 0.6 : 1)));
  for (let j = 0; j < n; j++) {
    let u = (j + 0.35) / n;
    u += close * u * (1 - u);
    if (f.stepped) {
      const s = u * f.stepped;
      const i = Math.floor(s);
      u = (i + 0.2 + 0.45 * (s - i)) / f.stepped;
    }
    const full = Math.max(3, Math.round(f.per * lerp(1, 0.6, u)));
    const extra = Math.round(full * f.between);
    for (let k = 0; k < full + extra; k++) {
      const a = (k / full) * Math.PI * 2 + j * GOLDEN + (r() - 0.5) * 0.5;
      const y = cb + (u + (r() - 0.5) * (k < full ? 0.25 : 1) / n) * crownH;
      const dir = around(a);
      let reach = Math.max(L * 0.3, (env(y) - Math.min(L * 0.7, env(y) * 0.35)) * (1 - f.lump * (0.5 + 0.5 * bump(a, u * 2))) * (1 - f.uneven * r()) * (k < full ? 1 : 0.55));
      reach = Math.min(reach, (H - y) * (f.point ?? 0.55) + L * (p.art.branch ? 0.05 : 0.2)); // drawn in to a point
      const rise = reach * lerp(f.low, f.top, u ** 0.8);
      const tipLen = p.art.branch ? Math.min(L, 0.05 * H) : L; // room left above the limbs for the leader
      const from = axis(clamp(y - rise, Math.min(0.08 * H, L), H - tipLen));
      const end = V(from.x + dir.x * reach, Math.min(H - tipLen * 1.15 - reach * 0.7, from.y + rise), from.z + dir.z * reach);
      end.y = Math.max(end.y, ground(end.x, end.z) + L * 0.25);
      const c1 = from.clone().lerp(end, 0.35).addScaledVector(UP, -f.sag * reach * 0.6);
      const c2 = from.clone().lerp(end, 0.75).addScaledVector(UP, -(f.sag + f.lift) * reach);
      const pts = curve(from, c1, c2, end, 8);
      const thick = trunkR * 0.34 * (f.limb ?? 1) * clamp(reach / R + 0.25, 0.3, 1);
      w.chains.push({ pts, rs: pts.map((_, i) => Math.max(0.008, thick * (1 - 0.82 * (i / 8)))) });
      w.clothe(pts, {}, thick * 0.55);
    }
  }
  if (p.art.branch) {
    w.spire(axis(H), R);
    return trunkR;
  }
  w.clothe(Array.from({ length: 5 }, (_, i) => axis(H - L * (2.6 - 0.42 * i))), { bare: 0, up: 0.5, hang: 0, reach: L * 0.8, flat: 0 }, 0.02);
  return trunkR;
}

/*
 * arms – arms: how many besides the leader;  girth: radius of a wrapped arm, ft;
 *   from, to: where arms leave the trunk and how high they end, shares of height;
 *   bend: how square the elbow is;  lean: how far arms splay;  jag: uneven surface
 */
function arms(w, p) {
  const f = { arms: 8, girth: 0.28, from: [0.05, 0.6], to: [0.35, 0.9], bend: 0.8, lean: 0.1, jag: 0.2, twigs: 1, ...p.frame };
  const { r, env, L } = w;
  const { H, R } = p;
  const trunkR = Math.max(0.04, 0.012 * H + 0.012 * R);
  const wrap = (pts, girth, rad) => {
    w.chains.push({ pts, rs: pts.map((_, i) => Math.max(0.01, rad * (1 - 0.8 * (i / (pts.length - 1))))) });
    let len = 0;
    for (let i = 1; i < pts.length; i++) len += pts[i].distanceTo(pts[i - 1]);
    const rings = Math.max(4, Math.round((len / (L * 0.3)) * (p.draft ? 0.5 : 1)));
    for (let j = 0; j <= rings; j++) {
      const t = 0.02 + 0.98 * (j / rings);
      const s = Math.min(pts.length - 1.001, t * (pts.length - 1));
      const i = Math.floor(s);
      const q = V().lerpVectors(pts[i], pts[i + 1], s - i);
      const along = V().subVectors(pts[i + 1], pts[i]).normalize();
      const g = girth * (1 - 0.55 * smoothstep(t, 0.72, 1)) * (1 - f.jag * r());
      const n = Math.max(4, Math.round((6.28 * g) / (w.size * p.art.width * 0.36) * f.twigs));
      for (let k = 0; k < n; k++) {
        const side = perp(along).applyAxisAngle(along, j * GOLDEN + (k / n) * 6.28 + r() * 0.5);
        const open = lerp(0.95, 0.25, smoothstep(t, 0.75, 1));
        const axis = along.clone().multiplyScalar(0.55 + 0.35 * r()).addScaledVector(side, open).addScaledVector(UP, 0.35).normalize();
        w.put(q.clone().addScaledVector(side, Math.max(0, g - L * 0.55)), axis, 0.9, side.clone().addScaledVector(randUnit(r), 0.7));
      }
    }
  };
  const lead = Array.from({ length: 9 }, (_, i) => V(Math.sin(i * 0.9 + p.variant) * R * 0.05, (i / 8) * (H - L * 0.6), Math.cos(i * 1.1) * R * 0.05));
  wrap(lead, f.girth * 1.1, trunkR);
  for (let k = 0; k < f.arms; k++) {
    const t = (k + 0.5) / f.arms;
    const a = k * GOLDEN + p.variant + (r() - 0.5) * 0.4;
    const top = H * clamp(lerp(f.to[0], f.to[1], t) + (r() - 0.5) * 0.14, 0.12, 0.94);
    const y0 = Math.min(top * 0.8, H * lerp(f.from[0], f.from[1], t));
    const out = Math.max(f.girth * 0.8, (env(Math.min(top, H * 0.8)) * (1 + f.lean) - f.girth) * (0.72 + 0.34 * r()));
    const dir = around(a);
    const start = V(0, y0, 0);
    const end = V(dir.x * out, top - L * 0.5, dir.z * out);
    const elbow = V(dir.x * out * f.bend, y0 + (top - y0) * 0.12, dir.z * out * f.bend);
    const high = V(dir.x * out * 0.96, y0 + (top - y0) * 0.6, dir.z * out * 0.96);
    wrap(curve(start, elbow, high, end, 9), f.girth * (0.72 + 0.4 * r()), trunkR * 0.5);
  }
  return trunkR;
}

/*
 * How a weeping plant has been trained (trees carry this as `train`, set in
 * the inspector). Without a mode the variety grows as its own frame says.
 *   mode    'staked': tied straight up;  'serpentine': wound side to side up its stake;
 *           'arch': tied up, then led over to one side;  'sprawl': never staked, it runs over the ground
 *   bend    how hard the leader curves      spread  how far limbs stand out from it
 *   weep    how far limbs hang              turn    which way it leans, degrees
 * Sliders run 0–1, and 0.5 is how the variety grows.
 */
const twice = (v, most = 2) => most ** ((clamp(v ?? 0.5, 0, 1) - 0.5) * 2);
function trained(p, r) {
  const t = p.train || {};
  const bend = clamp(t.bend ?? 0.5, 0, 1);
  const { H, R } = p;
  const a = (t.turn ?? 0) * Math.PI / 180;
  const lean = around(a);
  const side = V(-lean.z, 0, lean.x);
  const ht = H - Math.min(0.35, H * 0.05);
  const N = 32;
  const run = (fn) => Array.from({ length: N + 1 }, (_, i) => fn(i / N));
  const out = { spread: twice(t.spread, 1.9), weep: twice(t.weep, 2.4), mode: t.mode || null, bend, lean, runs: null };
  if (t.mode === 'staked') {
    // A tip left untied nods over; the more bend, the more of it.
    const nod = 0.05 + 0.22 * bend;
    out.lead = run((s) => {
      const k = smoothstep(s, 1 - nod, 1);
      return V(0, ht * (s - 0.35 * nod * k * k), 0).addScaledVector(lean, k * k * R * (0.1 + 0.8 * bend));
    });
  } else if (t.mode === 'serpentine') {
    const A = Math.min(R * 0.75, H * 0.2) * (0.3 + 0.9 * bend);
    const waves = H > 9 ? 2.5 : 2;
    out.lead = run((s) => V(0, ht * s, 0).addScaledVector(lean, A * Math.sin(s * waves * Math.PI * 2) * smoothstep(s, 0, 0.15) * (1 - 0.45 * s)).addScaledVector(side, A * 0.25 * Math.sin(s * 9)));
  } else if (t.mode === 'arch') {
    const c = [V(), V(0, H * 0.95, 0).addScaledVector(lean, -R * 0.3), V(0, H * 1.35, 0).addScaledVector(lean, R * 0.45), V(0, H * lerp(0.85, 0.22, bend), 0).addScaledVector(lean, R * 0.9)];
    out.lead = run((s) => cubic(...c, s).addScaledVector(side, Math.sin(s * 6) * R * 0.05));
    const top = Math.max(...out.lead.map((q) => q.y));
    for (const q of out.lead) q.y *= ht / top;
  } else if (t.mode === 'sprawl') {
    // The leader flops, and side limbs run out with it in every direction.
    const n = 7;
    out.runs = Array.from({ length: n }, (_, k) => {
      const d = lean.clone().applyAxisAngle(UP, (k / n) * 6.28 + (k ? (r() - 0.5) * 0.5 : 0));
      const q = V(-d.z, 0, d.x);
      const far = R * (k ? 0.5 + 0.25 * r() : 0.75);
      const hump = ht * (k ? 0.5 + 0.4 * r() : 1);
      const ph = r() * 6;
      return run((s) => V(0, Math.max(0.12, hump * Math.sin(Math.PI * Math.min(1, 0.06 + s * 1.5)) ** 0.8 * (1 - 0.55 * s) + (s > 0.6 ? 0.1 : 0)) * smoothstep(s, -0.02, 0.08), 0)
        .addScaledVector(d, far * s).addScaledVector(q, Math.sin(s * 5 + ph) * R * 0.28 * bend * s));
    });
    out.lead = out.runs[0];
  }
  return out;
}
const along = (pts, t) => {
  const s = clamp(t, 0, 1) * (pts.length - 1);
  const i = Math.min(pts.length - 2, Math.floor(s));
  return [V().lerpVectors(pts[i], pts[i + 1], s - i), V().subVectors(pts[i + 1], pts[i]).normalize()];
};
const lengthOf = (pts) => pts.reduce((s, q, i) => s + (i ? q.distanceTo(pts[i - 1]) : 0), 0);

/*
 * drape – sway: how the leader wanders (share of radius);  nod: how far its
 *   top bows over;  beams: long arms trained out from the leader, at shares of
 *   the height in `beamAt`, reaching `beamOut`;  step: spacing of hanging limbs, ft;
 *   reach: share of the outline a limb swings out to;  shoulder: rise before it falls;
 *   hang: how far it falls, ft or to the ground;  skirt: how far its end trails out;
 *   over: how far a limb carries outward before it turns down;  wind: how unequal the limbs are
 */
function drape(w, p) {
  const f = { sway: 0.1, nod: 0, beams: 0, beamAt: [0.7, 0.95], beamOut: 0.8, step: 0.3, per: 2, reach: 0.8, shoulder: 0.15, hang: 99, skirt: 0.2, wind: 0.3, lump: 0.1, from: 0.12, over: 0.5, ...p.frame };
  const { r, env, L, ground } = w;
  const { H, R, variant } = p;
  const trunkR = Math.max(0.05, 0.02 * H + 0.012 * R);
  const ph = variant * 1.7 + 0.6;
  const lean = around(ph);
  const ht = H - L * 0.7;
  const tr = trained(p, r);
  const lead = Array.from({ length: 25 }, (_, i) => {
    const t = i / 24;
    const s = R * f.sway;
    const over = smoothstep(t, 0.72, 1);
    const q = V(Math.sin(t * 7 + ph) * s * t, ht * (f.nod ? Math.sin(Math.min(1, t / (1 - 0.18 * f.nod)) * Math.PI / 2) ** 0.85 : t), Math.cos(t * 5.3 + ph) * s * t);
    if (f.nod) q.addScaledVector(lean, R * f.nod * over ** 1.3).addScaledVector(UP, -H * 0.16 * f.nod * over ** 2.2);
    return q;
  });
  w.chains.push({ pts: lead, rs: lead.map((_, i) => trunkR * (1 - 0.86 * (i / 24))) });
  const sources = [{ pts: lead, from: f.from, out: 1, main: true }];
  for (let k = 0; k < f.beams; k++) {
    const t = f.beams === 1 ? 1 : k / (f.beams - 1);
    const at = lead[Math.round(24 * lerp(f.beamAt[0], f.beamAt[1], t))];
    const a = ph + k * (f.beams > 2 ? GOLDEN : Math.PI) + (r() - 0.5) * 0.4;
    const d = around(a);
    const side = V(-d.z, 0, d.x);
    const out = R * f.beamOut * (0.8 + 0.25 * r());
    const pts = Array.from({ length: 15 }, (_, i) => {
      const s = i / 14;
      return at.clone().addScaledVector(d, out * s).addScaledVector(side, Math.sin(s * 5 + ph) * R * 0.09)
        .addScaledVector(UP, Math.sin(s * 6.5 + k * 2) * H * 0.035 + Math.min(0, ht - at.y) - s * s * H * 0.06);
    });
    for (const q of pts) q.y = Math.min(q.y, ht);
    w.chains.push({ pts, rs: pts.map((_, i) => trunkR * 0.62 * (1 - 0.8 * (i / 14))) });
    sources.push({ pts, from: 0.08, out: 0.4 });
  }
  const bump = lumps(r);
  for (const src of sources) {
    // The trained wood itself wears short sprays all along its top.
    const cut = Math.round(src.pts.length * Math.max(src.from, src.main ? 0.3 : 0));
    w.clothe(src.pts.slice(cut), { bare: 0, gap: 0.22, reach: L * 0.95, hang: 0.2, up: 0.25, flat: 0, splay: 0.85, loose: 0.4 }, 0.02);
    let len = 0;
    for (let i = 1; i < src.pts.length; i++) len += src.pts[i].distanceTo(src.pts[i - 1]);
    const n = Math.max(6, Math.round(((len * (1 - src.from)) / f.step) * (p.draft ? 0.5 : 1)));
    for (let j = 0; j <= n; j++) {
      const t = src.from + (1 - src.from) * (j / n);
      const s = Math.min(src.pts.length - 1.001, t * (src.pts.length - 1));
      const i = Math.floor(s);
      const q = V().lerpVectors(src.pts[i], src.pts[i + 1], s - i);
      for (let k = 0; k < f.per; k++) {
        const a = j * GOLDEN + (k / f.per) * 6.28 + (r() - 0.5) * 0.6;
        const dir = around(a);
        const g0 = ground(q.x, q.z);
        const fall = Math.min(q.y - g0 - 0.05, (f.hang > 50 ? H * 1.6 : f.hang) * tr.weep * (1 - f.wind * r()) * (0.75 + 0.35 * bump(a, t * 3)));
        const low = q.y - fall;
        // Limbs swing out to the outline at the height where they end.
        const room = Math.max(L * 0.5, env(Math.max(low, H * 0.06)) * (1 - f.lump * (0.5 + 0.5 * bump(a, t))) - Math.hypot(q.x, q.z) * (src.main ? 0.4 : 1) - L * 0.4);
        const out = Math.max(L * 0.5, Math.min(room, room * f.reach * tr.spread * src.out * (1 - f.wind * 0.6 * r())));
        const trail = smoothstep(1 - low / H, 0.8, 1) * f.skirt * R;
        const swing = Math.min(out, Math.max(L * 0.4, out - trail * 0.5));
        const c1 = q.clone().addScaledVector(dir, swing * f.over).addScaledVector(UP, Math.min(swing * f.shoulder * 2, Math.max(0, ht - q.y)));
        const c2 = q.clone().addScaledVector(dir, swing).addScaledVector(UP, -fall * 0.25);
        const end = q.clone().addScaledVector(dir, Math.min(room, out + trail * 0.5)).addScaledVector(UP, -fall);
        const pts = curve(q, c1, c2, end, Math.max(6, Math.min(14, Math.round((out + fall) / (L * 1.2)))));
        for (const e of pts) e.y = Math.max(e.y, ground(e.x, e.z) + 0.06);
        const thick = clamp(trunkR * 0.2, 0.012, 0.09);
        w.chains.push({ pts, rs: pts.map((_, m) => Math.max(0.007, thick * (1 - 0.85 * (m / (pts.length - 1))))) });
        w.clothe(pts, {}, thick * 0.5);
      }
    }
  }
  const top = lead[24];
  w.clothe([lead[20], lead[22], top], { bare: 0 }, 0.02);
  return trunkR;
}

/*
 * weep – step: spacing of limbs up the leader, ft;  reach: share of the outline a limb
 *   swings out to;  uneven: spread of limb lengths (long arms between short ones);
 *   over: how far out a limb carries before it turns down;  rise: shoulder above its start;
 *   fall: drop over the limb, as a share of its reach;  drop: further drop, ft;  lift: upturned tip;
 *   curtain: [least, most] length of the streamers hung from a limb, ft;  gap: their spacing, ft;
 *   spike: bare young leader at the top, ft;  nod: how far the tip bows, ft;  sway: wander of the leader;
 *   skirt: how much longer the lowest limbs are;  arms: limbs that turn up as second leaders
 */
function weep(w, p) {
  const f = { step: 0.4, reach: 0.9, uneven: 0.5, over: 0.6, rise: 0.1, fall: 0.5, drop: 0, lift: 0.1, curtain: null, gap: 0.3, spike: 0, nod: 0, sway: 0.02, from: 0.03, skirt: 0, arms: 0, lump: 0.1, ...p.frame };
  const { r, env, L, ground } = w;
  const { H, R, variant } = p;
  const tr = trained(p, r);
  const trunkR = Math.max(0.045, 0.011 * H + 0.014 * R);
  const ph = variant * 1.7 + 0.6;
  const scale = clamp(H / (f.full ?? 20), 0.35, 1); // young plants hang in proportion
  const nodding = around(ph);
  const ht = H - (f.spike ? L * 0.5 : L * 0.3);
  const lead = tr.lead || Array.from({ length: 33 }, (_, i) => {
    const t = i / 32;
    const k = smoothstep(t, 0.88, 1);
    const wander = R * f.sway;
    return V(Math.sin(t * 9 + ph) * wander, t * ht - k * k * f.nod * 0.35 * scale, Math.cos(t * 7 + ph) * wander).addScaledVector(nodding, k * k * f.nod * scale);
  });
  const sources = [{ pts: lead, r: trunkR, main: true }];
  for (const run of (tr.runs || []).slice(1)) sources.push({ pts: run, r: trunkR * 0.6 });
  for (let k = 0; k < (tr.mode ? 0 : f.arms); k++) {
    // A limb that turned up and became a leader of its own.
    const a = ph + 1 + k * GOLDEN;
    const y = H * (0.1 + 0.22 * r());
    const top = H * (0.45 + 0.3 * r()) * (1 - 0.1 * k);
    const d = around(a).multiplyScalar(R * (0.45 + 0.25 * r()));
    sources.push({ r: trunkR * 0.55, pts: curve(V(0, y, 0), V(d.x * 0.9, y - 0.02 * H, d.z * 0.9), V(d.x, y + (top - y) * 0.4, d.z), V(d.x * 1.02, top, d.z * 1.02), 20), arm: true });
  }
  const bump = lumps(r);
  const hangs = { hang: 0.85 };
  for (const src of sources) {
    w.chains.push({ pts: src.pts, rs: src.pts.map((_, i) => src.r * (1 - 0.9 * (i / (src.pts.length - 1)))) });
    const len = lengthOf(src.pts);
    const step = f.step * clamp(0.5 + 0.5 * scale, 0.5, 1) / (0.6 + 0.45 * p.dens);
    const n = Math.max(6, Math.round((len / step) * (p.draft ? 0.5 : 1)));
    const from = src.arm ? 0.3 : tr.mode === 'sprawl' ? 0.04 : f.from;
    let prev = 0;
    for (let j = 0; j < n; j++) {
      const t = from + (1 - from) * ((j + 0.3 + 0.4 * r()) / n);
      if (src.main && !tr.runs && (1 - t) * len < f.spike * scale) break;
      const [q, tan] = along(src.pts, t);
      // Along level wood the limbs hang off both sides; round upright wood they spiral.
      const level = smoothstep(1 - Math.abs(tan.y), 0.25, 0.75);
      prev += GOLDEN + (r() - 0.5) * 0.9;
      let dir = around(prev);
      if (level > 0.01) {
        const s = V(-tan.z, 0, tan.x).normalize().multiplyScalar(j % 2 ? 1 : -1).addScaledVector(V(tan.x, 0, tan.z), 0.35 * r());
        dir = dir.lerp(s, level).setY(0).normalize();
      }
      const g0 = ground(q.x, q.z);
      const high = clamp(q.y / H, 0, 1);
      const arm = r() ** 1.4; // few long arms, many short ones
      const young = smoothstep((1 - t) * len, 0, 2.2 * scale); // limbs near the tip are new
      const room = env(Math.max(q.y, H * 0.04)) * (1 - f.lump * (0.5 + 0.5 * bump(prev, high * 2)));
      const wide = src.arm ? R * 0.28 * (1.1 - t) : lerp(room * (1 + f.skirt * (1 - high) ** 3), R * (tr.runs ? 0.34 : 0.3), tr.mode ? Math.max(level, tr.mode === 'arch' ? 0.55 : 0) : 0);
      const reach = clamp(wide * f.reach * (1 - f.uneven * (1 - arm)) * tr.spread * (0.3 + 0.7 * young), L * 0.35, Math.max(L * 0.4, Math.min(R * 1.05, wide * 1.15 + 0.2)));
      const fall = Math.min(Math.max(0.05, q.y - g0 - 0.1), (reach * f.fall + f.drop * scale * (0.65 + 0.7 * r()) * (1 - 0.35 * high)) * tr.weep * (0.35 + 0.65 * young));
      const lift = reach * f.lift;
      const end = q.clone().addScaledVector(dir, reach).addScaledVector(UP, -fall + lift);
      const c1 = q.clone().addScaledVector(dir, reach * f.over).addScaledVector(UP, reach * f.rise);
      const c2 = q.clone().addScaledVector(dir, reach * lerp(f.over, 1, 0.55)).addScaledVector(UP, -fall - lift * 0.4);
      const pts = curve(q, c1, c2, end, f.curtain ? 11 : Math.max(5, Math.min(12, Math.round((reach + fall) / (L * 0.9)))));
      for (const e of pts) e.y = Math.max(e.y, ground(e.x, e.z) + 0.07);
      const thick = clamp(src.r * 0.34 * (0.4 + 0.6 * reach / R), 0.011, 0.11);
      w.chains.push({ pts, rs: pts.map((_, m) => Math.max(0.007, thick * (1 - 0.85 * (m / (pts.length - 1))))) });
      if (!f.curtain || (tr.runs && fall < L)) {
        w.clothe(pts, hangs, thick * 0.5);
        continue;
      }
      // The limb itself wears little; the foliage hangs from it in separate streamers.
      const run = lengthOf(pts);
      const m = Math.max(2, Math.round(run / f.gap));
      for (let k = 0; k <= m; k++) {
        const u = 0.06 + 0.94 * ((k + 0.5 * r()) / (m + 0.5));
        const [a, d] = along(pts, u);
        const long = Math.min(a.y - ground(a.x, a.z) - 0.08, lerp(f.curtain[0], f.curtain[1], r() ** 1.3) * scale * tr.weep * (1 - 0.45 * u) * (0.45 + 0.55 * young));
        const flare = V(-d.z, 0, d.x).setLength(1).multiplyScalar((k % 2 ? 1 : -1) * (0.08 + 0.3 * r())).addScaledVector(V(d.x, 0, d.z), 0.18);
        if (long < L * 0.8) {
          w.put(a, flare.clone().multiplyScalar(2).addScaledVector(UP, -0.7).normalize());
          continue;
        }
        const S = [a, a.clone().addScaledVector(flare, long * 0.7).addScaledVector(UP, -long * 0.38), a.clone().addScaledVector(flare, long * 0.95).addScaledVector(UP, -long)];
        w.chains.push({ pts: S, rs: [0.014, 0.01, 0.006] });
        w.clothe(S, hangs, 0.01);
      }
      w.put(pts[pts.length - 1].clone(), dir.clone().addScaledVector(UP, -1.6).normalize(), 0.8);
    }
    // The wood itself: short sprays keep a young leader from standing naked.
    const cut = Math.round(src.pts.length * (src.main && !tr.runs ? 0.8 : 0.3));
    w.clothe(src.pts.slice(cut), { bare: 0, gap: 0.5, reach: L * 0.9, hang: f.spike ? 0 : 0.5, up: f.spike ? 0.4 : 0, tuft: 2 }, 0.015);
  }
  return trunkR;
}

const FRAMES = { mound, tier, arms, drape, weep };

/**
 * p: { key, H, R, cb, fn, dens, variant, train, frame, foliage, cones, art (shootArt), high, draft, ground }
 * Shoots sit at `pos`, run along `axis`, and are scaled by `s` from life size.
 */
export function growVariety(p) {
  const w = workshop(p);
  const trunkR = FRAMES[p.frame.kind](w, p);
  // Hold the count to what a yard full of these can carry, and let the rest grow to cover for the missing.
  const most = (p.art.branch ? Math.min(p.frame.most ?? 4000, 4500) : p.frame.most ?? 15000) * (p.high ? 2 : 1) * (p.draft ? 0.25 : 1);
  let list = w.shoots;
  if (list.length > most) {
    const keep = most / list.length;
    const grow = Math.min(1.9, 1 / Math.sqrt(keep));
    list = list.filter(() => w.r() < keep);
    for (const s of list) s.s *= grow;
  }
  const flat = p.R > 2 * p.H; // a carpet lies open to the sky all over
  for (const s of list) {
    const { outer, high } = w.shade(s.pos);
    s.ao = clamp((p.frame.kind === 'mound' ? 0.1 + 0.7 * outer ** 2 : p.frame.kind === 'tier' ? 0.3 + 0.5 * outer ** 2 : 0.55 + 0.35 * outer) + 0.25 * high, flat ? 0.6 : 0, 1);
  }
  const share = p.art.branch ? 0 : p.frame.core ?? 0; // modelled branches fill the crown themselves, round a trunk you can see
  const coreTop = p.frame.coreTop ?? 0.5 + share * 0.5;
  let core = null;
  if (share) {
    core = [new THREE.Vector2(0.01, p.cb + w.crownH * 0.03)];
    for (let i = 1; i <= 12; i++) {
      const t = i / 12;
      core.push(new THREE.Vector2(Math.max(0.02, w.env(p.cb + t * w.crownH) * share * smoothstep(t, -0.05, 0.25)), p.cb + t * w.crownH * coreTop));
    }
    core.push(new THREE.Vector2(0.005, p.cb + w.crownH * coreTop));
  }
  return { chains: w.chains, shoots: list, core, cones: w.cones, trunkR };
}
