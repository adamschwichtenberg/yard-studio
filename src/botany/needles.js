import * as THREE from 'three';
import { maskTexture } from './mapleLeaf.js';

/*
 * Conifer shoots, drawn needle by needle.
 *
 * A shoot is laid out in space, in inches, and painted twice: from the side
 * and end-on. The mesh crosses side views along the twig and sets the end view
 * across its tip, so a shoot reads right from any angle, above all straight on,
 * where pines and firs show a star of needles. Flat sprays (redwood, cypress)
 * are painted once, on a curved leaf of their own.
 *
 * As with the maples, the textures are masks: red = shade, green = the accent
 * colour (silver needle backs, white variegation, pine candles), blue = twig.
 *
 * Kinds, and what they're for:
 *   brush    needles all round the twig: spruce, fir, hemlock, dense bald cypress
 *   curl     blunt needles curled over the twig, silver backs outward: Ice Breaker
 *   tuft     long needles in bundles crowding to a bud: pines (bands: where along each needle a dragon's-eye's accent band sits)
 *   plume    pine foxtails: years of long needles packed down the twig, swept forward and blunt at the top.
 *            Fatter than they are fine, they curve skyward and give a pine its bushiness
 *   spur     rosettes on short spurs: cedar, larch
 *   feather  flat, soft, two-ranked leaves: dawn redwood, bald cypress, hemlock (pairs: 0 for a single strand)
 *   cord     scale leaves on forking cords: false cypresses, arborvitae, junipers
 *   frond    a juniper's plume: short, fat cords of scale leaves pressed forward all round a twig
 *   bough    a forked branch end made of any of the round kinds (`of`), so a 50-foot
 *            spruce can wear life-size needles without a hundred thousand shoots. Brushes and
 *            fronds are modelled: one shoot is painted, and the branch is built of round copies
 *            of it, so it has depth from every side. The rest are painted whole
 */

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const TAU = Math.PI * 2;
const mix = (a, b, t) => a + (b - a) * t;

/*
 * A needle is { p: three points of a curve, w: width, tone, accent }; twigs
 * are { p, w, twig: true }. y runs along the shoot, z toward the viewer.
 */
function needle(out, at, roll, ang, len, w, { bend = 0, tone = 1, accent = 0, blunt = 0, band = 0 } = {}) {
  const c = Math.cos(roll);
  const s = Math.sin(roll);
  const dir = (a) => [Math.sin(a) * s, Math.cos(a), Math.sin(a) * c];
  const a0 = dir(ang);
  const a1 = dir(ang - bend);
  const mid = at.map((v, i) => v + a0[i] * len * 0.5);
  const tip = mid.map((v, i) => v + a1[i] * len * 0.5);
  out.push({ p: [at, mid, tip], w, tone, accent, blunt, band });
}

const LAYOUT = {
  brush(s, r, out) {
    const n = s.count ?? Math.round(s.length * 26);
    for (let i = 0; i < n; i++) {
      const t = (i + r()) / n;
      const y = t * s.length;
      const near = Math.min(1, 0.55 + t * 3) * (1 - (s.taper ?? 0.45) * Math.max(0, t - 0.55) / 0.45);
      // Needles press forward as they near the bud.
      const ang = mix(s.angle, s.angle * 0.35, Math.max(0, t - 0.75) * 4) * (0.85 + 0.3 * r());
      needle(out, [0, y, 0], i * 2.399963, ang, s.needle * near * (0.85 + 0.3 * r()), s.width, { bend: s.bend ?? 0.15, tone: 0.72 + 0.28 * r(), accent: s.backs ? (r() < s.backs ? 1 : 0) : 0 });
    }
    if (s.bud) needle(out, [0, s.length * 0.98, 0], 0, 0, s.width * 3.5, s.width * 2.6, { tone: 1, twig: true });
  },
  curl(s, r, out) {
    // Each needle leaves the twig and curls back over it, so the twig is armoured in silver.
    const n = Math.round(s.length * (s.per ?? 26));
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      const roll = i * 2.399963;
      const fat = s.needle * 0.42 * Math.sin(Math.PI * Math.min(1, 0.22 + t * 0.72)) ** 0.7;
      const at = [Math.sin(roll) * fat * 0.55, t * s.length * 0.92, Math.cos(roll) * fat * 0.55];
      const c = Math.cos(roll);
      const q = Math.sin(roll);
      const L = s.needle * 0.62 * (0.85 + 0.3 * r());
      out.push({ p: [at, [q * fat * 1.35, at[1] + L * 0.35, c * fat * 1.35], [q * fat * 1.0, at[1] + L, c * fat * 1.0]], w: s.width, tone: 0.8 + 0.2 * r(), accent: 1, blunt: 1, rim: true });
    }
    needle(out, [0, s.length * 0.96, 0], 0, 0, s.width * 2, s.width * 1.6, { tone: 0.8 });
  },
  tuft(s, r, out) {
    const n = s.count ?? 110;
    const from = s.from ?? 0.1;
    for (let i = 0; i < n; i++) {
      const t = Math.pow((i + r()) / n, s.crowd ?? 0.8);
      const y = mix(from, 0.98, t) * s.length;
      const roll = i * 2.399963;
      const ang = mix(s.angle * 1.25, s.angle * 0.45, t) * (0.8 + 0.4 * r());
      const len = s.needle * (0.78 + 0.3 * r()) * (1 - 0.12 * t);
      // Two or more needles share a sheath and part a little.
      for (let k = 0; k < (s.bundle ?? 2); k++) needle(out, [0, y, 0], roll + (k - 0.5) * 0.22, ang + (r() - 0.5) * 0.14, len, s.width, { bend: (s.bend ?? 0.25) * (0.6 + 0.8 * r()), tone: 0.7 + 0.3 * r(), band: s.bands ?? 0 });
    }
    if (s.candle) {
      for (let k = 0; k < 4; k++) out.push({ p: [[0, s.length * 0.96, 0], [Math.sin(k * 1.9) * (k ? 0.12 : 0), s.length + s.candle * 0.5, Math.cos(k * 1.9) * (k ? 0.12 : 0)], [Math.sin(k * 1.9) * (k ? 0.2 : 0), s.length + s.candle * (k ? 0.6 : 1), Math.cos(k * 1.9) * (k ? 0.2 : 0)]], w: 0.17, tone: 1, accent: 1, blunt: 1, front: 3 });
    }
  },
  plume(s, r, out) {
    const n = s.count ?? Math.round(s.length * 19);
    for (let i = 0; i < n; i++) {
      const t = (i + r()) / n;
      const y = mix(0.02, 1, t) * s.length;
      // Older needles spread and sit in the shade of their neighbours; the newest stand nearly straight up, so the top is a blunt dome.
      const near = THREE.MathUtils.smoothstep(t, 0.72, 1);
      const ang = mix(s.angle, 0.1 + 0.95 * r(), near) * (0.88 + 0.24 * r());
      const len = s.needle * (0.72 + 0.34 * r()) * mix(0.8, 1, Math.min(1, t * 3)) * mix(1, 0.74, near);
      const tone = mix(s.shade ?? 0.58, 1.06, t ** 0.8) * (0.6 + 0.5 * r());
      for (let k = 0; k < (s.bundle ?? 2); k++) needle(out, [0, y, 0], i * 2.399963 + (k - 0.5) * 0.2, ang + (r() - 0.5) * 0.12, len, s.width, { bend: (s.bend ?? 0.16) * (0.6 + 0.8 * r()), tone, band: s.bands ?? 0 });
    }
    if (s.candle) {
      const top = s.length + s.needle * 0.35;
      for (let k = 0; k < 4; k++) {
        const x = Math.sin(k * 1.9) * (k ? 0.16 : 0);
        const z = Math.cos(k * 1.9) * (k ? 0.16 : 0);
        out.push({ p: [[0, s.length * 0.97, 0], [x, top, z], [x * 1.7, top + s.candle * (k ? 0.6 : 1), z * 1.7]], w: 0.24, tone: 1.05, accent: 1, blunt: 1, front: 3 });
      }
    }
  },
  spur(s, r, out) {
    const n = s.spurs;
    for (let k = 0; k <= n; k++) {
      const t = (k + 0.4) / (n + 0.4);
      const roll = k * 2.399963 + r();
      const end = k === n;
      const reach = end ? 0 : 0.1;
      const at = [Math.sin(roll) * reach, t * s.length, Math.cos(roll) * reach];
      // The rosette faces out from the twig and a little forward.
      const ax = end ? [0, 1, 0] : [Math.sin(roll) * 0.8, 0.6, Math.cos(roll) * 0.8];
      const len = s.needle * (1 - 0.3 * t) * (0.85 + 0.3 * r());
      for (let i = 0; i < s.per; i++) {
        const z = 1 - ((i + 0.5) / s.per) * (s.open ?? 1.05);
        const a = i * 2.399963;
        const q = Math.sqrt(Math.max(0, 1 - z * z));
        // Any two vectors square to the axis will do to spread the rosette.
        const u = [ax[1], -ax[0], 0];
        const ul = Math.hypot(...u) || 1;
        const ux = u.map((v) => v / ul);
        const v = [ax[1] * 0 - ax[2] * ux[1], ax[2] * ux[0], ax[0] * ux[1] - ax[1] * ux[0]];
        const d = [0, 1, 2].map((j) => ax[j] * z + ux[j] * q * Math.cos(a) + v[j] * q * Math.sin(a));
        const L = len * (0.8 + 0.35 * r());
        out.push({ p: [at, at.map((c, j) => c + d[j] * L * 0.5), at.map((c, j) => c + d[j] * L)], w: s.width, tone: 0.7 + 0.3 * r(), accent: 0 });
      }
    }
  },
  feather(s, r, out) {
    const rank = (base, a, L, count, k) => {
      const dx = Math.sin(a);
      const dy = Math.cos(a);
      out.push({ p: [base, [base[0] + dx * L * 0.5, base[1] + dy * L * 0.5, 0.01], [base[0] + dx * L, base[1] + dy * L, 0]], w: s.width * 0.7, tone: 0.7, twig: k > 0.9 });
      for (let i = 0; i < count; i++) {
        const t = (i + 0.6) / count;
        const at = [base[0] + dx * L * t, base[1] + dy * L * t, 0.02];
        const len = s.needle * k * Math.sin(Math.PI * Math.min(1, 0.25 + t * 0.66)) ** 0.8 * (0.9 + 0.2 * r());
        for (const d of [-1, 1]) {
          const b = a + d * (s.angle ?? 1.05) * (0.94 + 0.12 * r());
          const tip = [at[0] + Math.sin(b) * len, at[1] + Math.cos(b) * len, (r() - 0.5) * 0.3];
          const mid = [at[0] + Math.sin(b + d * 0.12) * len * 0.5, at[1] + Math.cos(b + d * 0.12) * len * 0.5, 0.05];
          out.push({ p: [at, mid, tip], w: s.width, tone: 0.74 + 0.26 * r(), blunt: 0.5, accent: s.backs && r() < s.backs ? 1 : 0 });
        }
      }
    };
    const pairs = s.pairs ?? 4;
    for (let i = 0; i < pairs; i++) {
      const t = 0.1 + (0.72 * i) / pairs;
      for (const d of [-1, 1]) {
        const L = s.length * (s.side ?? 0.46) * (1 - t * 0.6) * (0.8 + 0.4 * r());
        rank([0, s.length * (t + 0.04 * r()), 0], d * (0.95 - 0.25 * t) * (0.9 + 0.2 * r()), L, Math.round(L * s.per), 0.82);
      }
    }
    rank([0, 0, 0], 0, s.length, Math.round(s.length * s.per * 0.8), 1);
  },
  cord(s, r, out) {
    const grow = (x, y, a, L, depth) => {
      const n = Math.max(2, Math.round(L / (s.scale * 0.55)));
      for (let i = 0; i < n; i++) {
        a += (r() - 0.5) * (s.crinkle ?? 0.15);
        const nx = x + Math.sin(a) * (L / n);
        const ny = y + Math.cos(a) * (L / n);
        const z = (2 - depth) * 0.12 + (s.crinkle ?? 0) * (r() - 0.5) * 0.5;
        const k = 1 - 0.35 * (i / n);
        const w = s.width * (0.7 + 0.18 * depth) * k;
        // A scale pressed to each side of the cord, and one over the middle.
        for (const d of [-1, 1]) out.push({ p: [[x, y, z], [x + Math.cos(a) * d * w * 0.7, y - Math.sin(a) * d * w * 0.7 + s.scale * 0.35, z], [nx + Math.cos(a) * d * w * 0.55 + Math.sin(a) * s.scale * 0.3, ny - Math.sin(a) * d * w * 0.55 + Math.cos(a) * s.scale * 0.3, z]], w: w * 0.9, tone: mix(0.62, 0.95, 1 - depth / 2) * (0.8 + 0.3 * r()), accent: 0, tipness: (1 - depth / 2) * (i / n) });
        x = nx;
        y = ny;
        if (depth > 0 && i > 0 && i < n - 1 && i % (s.every ?? 3) === 1) {
          const d = (i / (s.every ?? 3)) % 2 < 1 ? 1 : -1;
          grow(x, y, a + d * (s.fork ?? 0.6) * (0.8 + 0.4 * r()), L * (depth === 2 ? s.side ?? 0.5 : 0.42) * (1 - 0.5 * (i / n)) * (0.8 + 0.4 * r()), depth - 1);
        }
      }
    };
    for (let k = 0; k < (s.stems ?? 1); k++) grow((k - ((s.stems ?? 1) - 1) / 2) * s.width, 0, (k - ((s.stems ?? 1) - 1) / 2) * 0.5, s.length * (0.85 + 0.15 * r()), 2);
    // Variegation comes as whole sprigs, not speckles: accent the scales near a few centres.
    if (s.splash) {
      const spots = Array.from({ length: s.splash }, () => out[Math.floor(r() * out.length)].p[2]);
      for (const q of out) for (const c of spots) if (Math.hypot(q.p[2][0] - c[0], q.p[2][1] - c[1]) < s.length * 0.1) q.accent = 1;
    }
  },
  frond(s, r, out) {
    const n = s.count ?? Math.round(s.length * 15);
    for (let i = 0; i < n; i++) {
      const t = (i + r()) / n;
      const roll = i * 2.399963;
      const ang = mix(s.angle, 0.2, t ** 2) * (0.8 + 0.4 * r());
      const len = s.needle * Math.min(1, 0.6 + t * 2) * (1 - 0.45 * t) * (0.75 + 0.4 * r());
      const at = [0, t * s.length * 0.94, 0];
      const tone = (0.62 + 0.36 * t) * (0.8 + 0.35 * r());
      needle(out, at, roll, ang, len, s.width, { bend: 0.3, tone, blunt: 0.7 });
      // Each cord forks a little way out.
      for (const d of [-1, 1]) {
        const k = 0.35 + 0.25 * r();
        const a = ang - 0.1;
        needle(out, [Math.sin(a) * Math.sin(roll) * len * k, at[1] + Math.cos(a) * len * k, Math.sin(a) * Math.cos(roll) * len * k], roll + d * 0.9, a + 0.12, len * 0.5, s.width * 0.85, { bend: 0.3, tone: tone * 1.1, blunt: 0.7 });
      }
    }
  },
  bough(s, r, out) {
    // One shoot, stood along `d` from `at`; `u` is its level side.
    const set = (at, d, len) => {
      const sub = [];
      const of = s.of;
      LAYOUT[of.kind]({ ...of, length: len, count: Math.round((of.count ?? 90) * Math.max(0.45, len / of.length)) }, r, sub);
      const ul = Math.hypot(d[1], d[0]) || 1;
      const u = [d[1] / ul, -d[0] / ul, 0];
      const v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
      const at3 = (p) => [0, 1, 2].map((i) => at[i] + u[i] * p[0] + d[i] * p[1] + v[i] * p[2]);
      for (const q of sub) out.push({ ...q, p: q.p.map(at3) });
      const end = at.map((c, i) => c + d[i] * len);
      out.push({ p: [at, at.map((c, i) => (c + end[i]) / 2), end], w: (s.twig ?? 0.1) * 0.7, tone: 0.8, twig: true });
    };
    const lead = s.lead ?? s.length * 0.45;
    set([0, s.length - lead, 0], [0, 1, 0], lead);
    const n = s.pairs ?? 5;
    for (let i = 0; i < n * 2; i++) {
      const t = (s.base ?? 0.08) + (0.8 - (s.base ?? 0.08)) * ((i + 0.3 * r()) / (n * 2));
      const a = (s.splay ?? 0.85) * (1.1 - 0.35 * t) * (0.85 + 0.3 * r()) * (i % 2 ? 1 : -1);
      const roll = (r() - 0.5) * 2 * (s.round ?? 0.5) * 1.5;
      const d = [Math.sin(a) * Math.cos(roll), Math.cos(a), Math.sin(a) * Math.sin(roll)];
      set([0, t * s.length, 0], d, s.length * (s.side ?? 0.45) * (1 - 0.5 * t) * (0.75 + 0.4 * r()));
    }
  },
};

const at2 = (p, t) => {
  const m = 1 - t;
  return [0, 1].map((i) => p[0][i] * m * m + 2 * p[1][i] * m * t + p[2][i] * t * t);
};
/** Paint the needles into one cell: `view` maps a point to [x, y, depth] in inches. */
function paint(g, list, view, k, ox, oy, span, minW) {
  const items = list.map((q) => {
    const p = q.p.map(view);
    return { q, p, z: p[0][2] * 0.3 + p[1][2] * 0.4 + p[2][2] * 0.3 + (q.front ?? 0) };
  }).sort((a, b) => a.z - b.z);
  for (const { q, p, z } of items) {
    const depth = THREE.MathUtils.clamp(0.5 + z / span, 0, 1);
    const tone = (0.42 + 0.58 * depth) * q.tone * 205;
    const w = Math.max(minW, q.w * k);
    const P = [];
    const n = 5;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const [x, y] = at2(p, t);
      const [x2, y2] = at2(p, Math.min(1, t + 0.05));
      const [x1, y1] = at2(p, Math.max(0, t - 0.05));
      const L = Math.hypot(x2 - x1, y2 - y1) || 1;
      const wide = q.blunt ? Math.min(1, 0.6 + t * 2) * (t > 0.8 ? Math.sqrt(1 - ((t - 0.8) / 0.2) ** 2 * (0.5 + 0.4 * q.blunt)) : 1) : Math.min(1, 0.7 + t * 2) * (t < 0.6 ? 1 : 1 - (t - 0.6) * 1.9);
      P.push([ox + x * k, oy - y * k, (-(y2 - y1) / L) * w * 0.5 * wide, (-(x2 - x1) / L) * w * 0.5 * wide]);
    }
    const strip = (a, b, style) => {
      g.fillStyle = style;
      g.beginPath();
      P.forEach(([x, y, nx, ny], i) => g[i ? 'lineTo' : 'moveTo'](x + nx * a, y + ny * a));
      for (let i = n; i >= 0; i--) g.lineTo(P[i][0] + P[i][2] * b, P[i][1] + P[i][3] * b);
      g.closePath();
      g.fill();
    };
    const G = Math.round(255 * (q.accent || 0));
    const B = q.twig ? 255 : 0;
    const T = (m) => Math.round(Math.min(255, tone * m));
    // Needles sit in shade where they join the twig and catch light at their tips.
    const lit = (m, v) => {
      const grad = g.createLinearGradient(P[0][0], P[0][1], P[n][0], P[n][1]);
      grad.addColorStop(0, `rgb(${T(m * 0.55)}, ${v}, ${B})`);
      grad.addColorStop(0.75, `rgb(${T(m * 1.1)}, ${v}, ${B})`);
      // A dragon's-eye needle: green, with a pale band across it.
      if (q.band) for (const [d, a] of [[-0.2, v], [-0.13, 255], [0.13, 255], [0.2, v]]) grad.addColorStop(q.band + d, `rgb(${T(m * (0.6 + 0.6 * (q.band + d)))}, ${a}, ${B})`);
      return grad;
    };
    if (q.rim) {
      // A silver back inside a green rim.
      strip(-1, 1, `rgb(${T(0.75)}, 0, 0)`);
      strip(-0.68, 0.72, `rgb(${T(1.05)}, 255, 0)`);
      strip(-0.08, 0.1, `rgb(${T(0.86)}, 190, 0)`);
    } else {
      // Shadow beneath, the needle, and light along one flank.
      if (w > 2) strip(-1.35, 1.35, `rgba(${T(0.45)}, 0, 0, 0.55)`);
      strip(-1, 1, q.twig ? `rgb(${T(0.86)}, ${G}, ${B})` : lit(0.86, G));
      if (w > 2) strip(-0.1, 0.75, q.twig ? `rgb(${T(1.22)}, ${G}, ${B})` : lit(1.25, G));
    }
  }
}

/** Longitudinal planes crossed on the twig, and a shallow dish of needles facing its tip. */
function brushGeometry(hw, len, disc, at) {
  const P = [];
  const N = [];
  const U = [];
  const I = [];
  const planes = 3;
  for (let k = 0; k < planes; k++) {
    const a = (k / planes) * Math.PI;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const b = P.length / 3;
    for (const [x, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) {
      P.push(c * hw * x, y * len, s * hw * x);
      const n = new THREE.Vector3(c * x, 0.35 + 0.8 * y, s * x).normalize();
      N.push(n.x, n.y, n.z);
      U.push(((x + 1) / 2) * 0.5, y);
    }
    I.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const b = P.length / 3;
  P.push(0, at - disc * 0.28, 0);
  N.push(0, 1, 0);
  U.push(0.75, 0.5);
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    P.push(x * disc, at + disc * 0.12, z * disc);
    const n = new THREE.Vector3(x, 1.5, z).normalize();
    N.push(n.x, n.y, n.z);
    U.push(0.75 + x * 0.25, 0.5 - z * 0.5);
  }
  for (let i = 0; i < 4; i++) I.push(b, b + 1 + ((i + 1) % 4), b + 1 + i);
  const g = geo(P, N, U, I);
  g.userData.brush = true; // its normals run along the cards (photo.js)
  return g;
}
/**
 * A plume: crossed planes that curve skyward (toward z, which the dresser turns up),
 * with dishes of needles set along them, so it is as full end-on as from the side.
 */
function plumeGeometry(hw, len, stem, curve) {
  const P = [];
  const N = [];
  const U = [];
  const I = [];
  const rows = 2;
  // The axis bends by `curve` radians along its length.
  const spine = [[0, 0]];
  const steps = 24;
  for (let i = 1; i <= steps; i++) {
    const a = (curve * (i - 0.5)) / steps;
    const [y, z] = spine[i - 1];
    spine.push([y + (Math.cos(a) * len) / steps, z + (Math.sin(a) * len) / steps]);
  }
  // x across, d out from the axis, at share t of the length.
  const place = (x, d, t, lift = 0) => {
    const i = Math.min(steps, Math.round(t * steps));
    const a = curve * t;
    return [x, spine[i][0] - Math.sin(a) * d + Math.cos(a) * lift, spine[i][1] + Math.cos(a) * d + Math.sin(a) * lift];
  };
  const point = (x, d, t, lift, along, u, v) => {
    P.push(...place(x, d, t, lift));
    const a = curve * t;
    const n = new THREE.Vector3(x, -Math.sin(a) * d, Math.cos(a) * d).normalize();
    n.add(new THREE.Vector3(0, Math.cos(a) * along, Math.sin(a) * along)).normalize();
    N.push(n.x, n.y, n.z);
    U.push(u, v);
  };
  for (let k = 0; k < 3; k++) {
    const c = Math.cos((k / 3) * Math.PI);
    const s = Math.sin((k / 3) * Math.PI);
    const b = P.length / 3;
    for (let j = 0; j <= rows; j++) for (const x of [-1, 1]) point(c * hw * x, s * hw * x, j / rows, 0, 0.3 + 0.8 * (j / rows), ((x + 1) / 2) * 0.5, j / rows);
    for (let j = 0; j < rows; j++) I.push(b + j * 2, b + j * 2 + 1, b + j * 2 + 3, b + j * 2, b + j * 2 + 3, b + j * 2 + 2);
  }
  const share = stem / len;
  for (const [t, size] of [[0.3, 0.82], [0.62, 0.88], [0.95, 0.86]]) {
    const b = P.length / 3;
    point(0, 1e-4, t * share, -hw * 0.35, 1, 0.75, 0.5);
    for (const [x, d] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) point(x * hw * size, d * hw * size, t * share, hw * 0.42, 1, 0.75 + x * 0.25, 0.5 - d * 0.5);
    for (let i = 0; i < 4; i++) I.push(b, b + 1 + ((i + 1) % 4), b + 1 + i);
  }
  const g = geo(P, N, U, I);
  g.userData.brush = true;
  return g;
}
/*
 * A branch end built of round shoots that all share one painted texture: a leader and
 * side shoots forking off it, level for the most part, each lifting toward the sky (z).
 * `hw`, `len`: the painted shoot's half width and length;  the rest are the bough's own settings.
 */
function branchGeometry(s, hw, len, r) {
  const P = [];
  const N = [];
  const U = [];
  const I = [];
  const shoot = (at, dir, L, wide, planes, star = true) => {
    const d = new THREE.Vector3(...dir).normalize();
    const u = new THREE.Vector3(d.y, -d.x, 0).normalize();
    const v = new THREE.Vector3().crossVectors(d, u);
    const put = (x, y, z, n, tu, tv) => {
      P.push(at[0] + u.x * x + d.x * y + v.x * z, at[1] + u.y * x + d.y * y + v.y * z, at[2] + u.z * x + d.z * y + v.z * z);
      const q = new THREE.Vector3().addScaledVector(u, n[0]).addScaledVector(d, n[1]).addScaledVector(v, n[2]).normalize();
      N.push(q.x, q.y, q.z);
      U.push(tu, tv);
    };
    const turn = r() * Math.PI;
    for (let k = 0; k < planes; k++) {
      const a = turn + (k / planes) * Math.PI;
      const c = Math.cos(a);
      const e = Math.sin(a);
      const b = P.length / 3;
      for (const [x, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) put(c * wide * x, y * L, e * wide * x, [c * x, 0.25 + 0.7 * y, e * x], ((x + 1) / 2) * 0.5, y);
      I.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    if (!star) return;
    // The star of needles seen end-on.
    const b = P.length / 3;
    for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) put(x * wide * 0.85, L * 0.74, z * wide * 0.85, [x * 0.6, 1, z * 0.6], 0.75 + x * 0.25, 0.5 - z * 0.5);
    I.push(b, b + 2, b + 1, b, b + 3, b + 2);
  };
  const T = s.length / 12;
  const lead = (s.lead ?? s.length * 0.5) / 12;
  // Shoots fill the same share of any branch end: a few on a big tree stand in for the many short-needled ones it has.
  const fat = s.fat ?? THREE.MathUtils.clamp((0.095 * T) / hw, 1, 2.6);
  const lift = s.lift ?? 0.3;
  const n = Math.min(s.forks ?? 6, (s.pairs ?? 5) * 2);
  // The leader wears needles down its whole length.
  shoot([0, T - lead, 0], [0, 1, 0.12], lead, hw * fat, 3);
  if (T - lead > lead * 0.4) shoot([0, 0, 0], [0, 1, 0], (T - lead) * 1.1, hw * fat, 2, false);
  for (let i = 0; i < n; i++) {
    const t = 0.06 + 0.62 * ((i + 0.4 * r()) / n);
    const a = (s.splay ?? 0.85) * (1.1 - 0.3 * t) * (0.85 + 0.3 * r()) * (i % 2 ? 1 : -1);
    const roll = (r() - 0.5) * (s.round ?? 0.5) * 2.4 * (i % 2 ? 1 : -1);
    const d = [Math.sin(a) * Math.cos(roll), Math.cos(a), Math.abs(Math.sin(a)) * Math.sin(roll) + lift * (0.6 + 0.8 * r())];
    const L = Math.max(len * 0.45, T * (s.side ?? 0.5) * (1 - 0.45 * t) * (0.8 + 0.4 * r()));
    shoot([0, t * T, 0], d, L, hw * fat * (0.85 + 0.25 * r()), 2);
  }
  const g = geo(P, N, U, I);
  g.userData.brush = true;
  return g;
}
/** A flat spray: arched along its length, its sides falling a little. */
function sprayGeometry(hw, len, arch) {
  const P = [];
  const N = [];
  const U = [];
  const I = [];
  for (let j = 0; j <= 3; j++)
    for (let i = -1; i <= 1; i++) {
      const y = j / 3;
      P.push(i * hw, y * len * (1 - 0.1 * arch * y), -arch * len * y * y - Math.abs(i) * hw * 0.28);
      const n = new THREE.Vector3(i * 0.45, 0.25 + 0.5 * y, 1).normalize();
      N.push(n.x, n.y, n.z);
      U.push((i + 1) / 2, y);
    }
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 2; i++) {
      const a = j * 3 + i;
      I.push(a, a + 1, a + 4, a, a + 4, a + 3);
    }
  return geo(P, N, U, I);
}
function geo(P, N, U, I) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  return g;
}

const cache = new Map();
/** Boughs of these are modelled shoot by shoot rather than painted whole. */
const modelled = (s) => s.kind === 'bough' && (s.of.kind === 'brush' || s.of.kind === 'frond');
/** A bough as a plant this size would carry it: a young spruce forks as often as an old one, on shorter branch ends. */
export function fitShoot(s, H, R) {
  if (!modelled(s)) return s;
  const most = Math.max(3.5, Math.min(3 + 0.55 * H, s.of.kind === 'frond' ? 2.6 + 3 * R : 3 + 5 * R));
  if (s.length <= most) return s;
  const k = Math.round(most * 2) / 2 / s.length;
  return { ...s, length: s.length * k, ...(s.lead ? { lead: s.lead * k } : {}) };
}
/**
 * A variety's shoot: { map, luma, geometry(), length, width, flat }, sizes in
 * feet, life size. `length` is twig to needle tip, `width` across the needles.
 */
export function shootArt(key, s, high = false) {
  const ck = key + '|' + s.length + (high ? '@hi' : '');
  if (cache.has(ck)) return cache.get(ck);
  if (modelled(s)) {
    const count = Math.round(Math.max(s.of.count ?? 0, s.of.length * (s.of.kind === 'frond' ? 15 : 25)));
    const one = shootArt(key + '/shoot', { ...s.of, count, star: Math.max(1, Math.round(count / 34)) }, high);
    const T = s.length / 12;
    const seed = key.length * 31 + key.charCodeAt(0);
    const out = { ...one, length: T, width: one.width + T * 0.8, rises: true, branch: true, geometry: () => branchGeometry(s, one.width / 2, one.length, rng(seed)) };
    cache.set(ck, out);
    return out;
  }
  const r = rng(key.length * 7919 + key.charCodeAt(0) * 31 + key.charCodeAt(1));
  const flat = s.kind === 'feather' || s.kind === 'cord';
  const stalk = s.length * (s.kind === 'cord' ? 0.3 : 0.97);
  const list = [{ p: [[0, 0, 0], [0, stalk * 0.5, 0], [0, stalk, 0]], w: s.twig ?? 0.09, tone: 0.8, twig: true }];
  LAYOUT[s.kind](s, r, list);
  let hw = 0;
  let top = 0;
  let deep = 0;
  for (const q of list) for (const p of q.p) {
    hw = Math.max(hw, Math.abs(p[0]), flat ? 0 : Math.abs(p[2]));
    deep = Math.max(deep, Math.abs(p[2]));
    top = Math.max(top, p[1]);
  }
  hw *= 1.05;
  top *= 1.03;
  const S = (high ? 512 : 256) * (s.kind === 'bough' ? 2 : 1);
  const H = S;
  const W = flat ? S : S * 2;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true });
  // The card's two scales differ, so draw square and let the transform stretch it.
  const cell = (ox, sx, sy, fn) => {
    g.save();
    g.beginPath();
    g.rect(ox, 0, S, H);
    g.clip();
    g.setTransform(sx, 0, 0, sy, ox + S / 2, 0);
    fn();
    g.restore();
  };
  const k = H / top;
  cell(0, S / (2 * hw) / k, 1, () => paint(g, list, (p) => p, k, 0, H, 2.2 * Math.max(0.2, deep), S / 190));
  if (!flat) {
    const k2 = S / (2 * hw);
    // Thinned on a branch's shoots, so a tip reads as a star and not a button.
    const star = s.star ? list.filter((q, i) => !q.twig && i % s.star === 0) : list;
    cell(S, 1, 1, () => paint(g, star, (p) => [p[0], -p[2], p[1]], k2, 0, H / 2, top * 1.6, S / 190));
  }
  const { map, mean } = maskTexture(c);
  const out = {
    map, luma: mean / 255, length: top / 12, width: (2 * hw) / 12, flat, rises: s.kind === 'plume',
    geometry: () => (s.kind === 'plume' ? plumeGeometry(hw / 12, top / 12, s.length / 12, s.curve ?? 0.5) : flat ? sprayGeometry(hw / 12, top / 12, s.arch ?? 0.12) : brushGeometry(hw / 12, top / 12, hw / 12, (s.length * (s.kind === 'tuft' ? 0.72 : 0.62)) / 12)),
  };
  cache.set(ck, out);
  return out;
}

/** The shoots drawn so far, and a way to drop the ones drawn since: a library picture needs its shoot only once. */
export const shootKeys = () => new Set(cache.keys());
export function dropShoots(keep) {
  for (const [k, art] of cache) {
    if (keep.has(k)) continue;
    art.map.dispose();
    cache.delete(k);
  }
}
