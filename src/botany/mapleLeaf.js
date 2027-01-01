import * as THREE from 'three';

/*
 * The adjustable maple leaf, and the spray of life-size leaves it is drawn on.
 *
 * A card holds a short shoot: a stem, opposite pairs of leaves and one at the
 * end. The texture carries masks rather than colours, so one spray serves any
 * season: red = shading, green = the leaf's edge, blue = stem and stalks.
 */

/** Half-width of a lobe at u (0 base → 1 tip), and how far a side cut pulls the margin forward. */
function lobeSide(s, u) {
  const p = s.peak;
  let h = u < p ? Math.sin((Math.PI / 2) * (u / p)) ** 1.1 : Math.max(0, Math.cos(((Math.PI / 2) * (u - p)) / (1 - p))) ** 1.35;
  h = h * s.w + 0.012 * (1 - u);
  let y = u;
  if (s.cut) {
    const x = (u * s.cut) % 1;
    const tri = x < 0.75 ? x / 0.75 : (1 - x) / 0.25;
    h *= 1 - s.cutDepth + s.cutDepth * tri ** 1.3;
    if (u < 0.95) y += tri * h * 0.55;
  }
  if (s.teeth) h += 0.055 * s.w * ((u * s.teeth) % 1) * Math.min(1, u * 4) * Math.min(1, (1 - u) * 5);
  return [h, y];
}

function lobesOf(s) {
  const out = [];
  for (let k = 0; k < s.lobes; k++) {
    const t = s.lobes === 1 ? 0 : (k / (s.lobes - 1)) * 2 - 1;
    let r = s.even ? 1 - 0.28 * Math.abs(t) ** 1.8 : 1 - 0.5 * Math.abs(t) ** 1.5;
    if (k === 0 || k === s.lobes - 1) r *= 0.85;
    if (t === 0 && s.mid) r *= s.mid;
    out.push([t * s.reach, r]);
  }
  return out;
}

/** Fill one blade, stalk joint at the origin, middle lobe up (−y), `L` pixels long. */
function fillBlade(g, s, L, narrow = 1, short = 1) {
  const lobes = lobesOf(s);
  g.beginPath();
  g.moveTo(0, 0);
  for (const [a, r] of lobes) {
    const q = (1 - s.sinus) * r * L * short;
    g.lineTo(Math.sin(a) * q, -Math.cos(a) * q);
  }
  g.closePath();
  g.fill();
  const N = s.cut ? 120 : 48;
  for (const [a, r] of lobes) {
    g.save();
    g.rotate(a);
    g.beginPath();
    g.moveTo(0, 0);
    for (const d of [1, -1])
      for (let j = 0; j <= N; j++) {
        const [h, y] = lobeSide(s, (d > 0 ? j : N - j) / N);
        g.lineTo(d * h * r * L * narrow, -y * r * L * short);
      }
    g.closePath();
    g.fill();
    g.restore();
  }
}

/** A crease down each lobe: the far half of the fold falls into shade. */
function foldLobes(g, s, L, tone) {
  g.fillStyle = `rgb(${Math.round(tone * (1 - 0.6 * s.fold))}, 0, 0)`;
  for (const [a, r] of lobesOf(s)) {
    g.save();
    g.rotate(a);
    g.beginPath();
    g.moveTo(0, 0);
    for (let j = 0; j <= 24; j++) {
      const [h, y] = lobeSide(s, j / 24);
      g.lineTo((a < 0 ? -1 : 1) * h * r * L * 0.95, -y * r * L * 0.95);
    }
    g.closePath();
    g.fill();
    g.restore();
  }
}

/** One finished leaf: edge, blade, veins. `tone` 0–255 shades it against its neighbours. */
function drawLeaf(g, s, L, tone) {
  g.fillStyle = `rgb(${tone}, 255, 0)`;
  fillBlade(g, s, L);
  const grd = g.createLinearGradient(-L * 0.6, 0, L * 0.6, -L * 0.5);
  grd.addColorStop(0, `rgb(${Math.round(tone * 0.84)}, 0, 0)`);
  grd.addColorStop(1, `rgb(${Math.min(255, Math.round(tone * 1.1))}, 0, 0)`);
  g.fillStyle = grd;
  fillBlade(g, s, L, 0.74, 0.95);
  if (s.fold) foldLobes(g, s, L, tone);
  g.strokeStyle = `rgb(${Math.min(255, Math.round(tone * 1.32))}, 0, 0)`;
  g.lineWidth = L * 0.014;
  for (const [a, r] of lobesOf(s)) {
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(Math.sin(a) * r * L * 0.88, -Math.cos(a) * r * L * 0.88);
    g.stroke();
  }
}

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/*
 * Mipmaps that keep the leaf's cover. Averaged alpha falls below the cut-off as
 * fine lobes shrink, so lace would thin to nothing across a yard; each level's
 * alpha is scaled until it covers as much as the full-size drawing.
 */
const CUT = 0.45;
function coverageMips(data, W, H) {
  const cover = (d, k) => {
    let n = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] * k > CUT * 255) n++;
    return n / (d.length / 4);
  };
  const goal = cover(data, 1);
  const mips = [{ data, width: W, height: H }];
  let src = data;
  let w = W;
  let h = H;
  while (w > 1 || h > 1) {
    const w2 = Math.max(1, w >> 1);
    const h2 = Math.max(1, h >> 1);
    const raw = new Uint8Array(w2 * h2 * 4);
    for (let y = 0; y < h2; y++)
      for (let x = 0; x < w2; x++) {
        const c = [0, 0, 0];
        let a = 0;
        for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
          const i = (Math.min(h - 1, y * 2 + dy) * w + Math.min(w - 1, x * 2 + dx)) * 4;
          const k = src[i + 3] + 0.01; // clear texels barely count, so edges don't darken
          for (let j = 0; j < 3; j++) c[j] += src[i + j] * k;
          a += k;
        }
        const o = (y * w2 + x) * 4;
        for (let j = 0; j < 3; j++) raw[o + j] = c[j] / a;
        raw[o + 3] = Math.min(255, a / 4);
      }
    let lo = 0.5;
    let hi = 6;
    for (let k = 0; k < 9; k++) {
      const m = (lo + hi) / 2;
      if (cover(raw, m) < goal * 0.92) lo = m;
      else hi = m;
    }
    const out = raw.slice();
    for (let i = 3; i < out.length; i += 4) out[i] = Math.min(255, raw[i] * hi);
    mips.push({ data: out, width: w2, height: h2 });
    src = raw;
    w = w2;
    h = h2;
  }
  return mips;
}

/** A mask canvas as a texture that keeps its cover at every distance. Sides must be powers of two. */
export function maskTexture(c) {
  const { width: W, height: H } = c;
  const px = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, H).data;
  let solid = 0;
  let sum = 0;
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] > 127) {
      solid++;
      sum += px[i];
    }
  }
  const mean = sum / Math.max(1, solid);
  // Rows run bottom-up in a data texture; clear texels take the mean shade.
  const data = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      const o = ((H - 1 - y) * W + x) * 4;
      if (px[i + 3] === 0) data[o] = mean;
      else for (let j = 0; j < 4; j++) data[o + j] = px[i + j];
    }
  const map = new THREE.DataTexture(data, W, H, THREE.RGBAFormat);
  map.mipmaps = coverageMips(data, W, H);
  map.generateMipmaps = false;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.magFilter = THREE.LinearFilter;
  map.anisotropy = 8;
  map.userData.canvas = c;
  map.needsUpdate = true;
  return { map, solid, mean };
}

const cache = new Map();
/**
 * A spray for a variety: { map, aspect, area, luma, length } with length in
 * feet (life size) and area the opaque share per length², as leafCard gives.
 */
export function sprayCard(key, leaf, foliage, high = false) {
  const ck = key + (high ? '@hi' : '');
  if (cache.has(ck)) return cache.get(ck);
  const s = { cutDepth: 0.7, teeth: 0, ...leaf };
  const r = rng(key.length * 7919 + key.charCodeAt(0) * 31);
  const { pairs } = foliage;
  // Lay the shoot out in inches: stem up the middle, pairs angled off it.
  const step = leaf.length * 0.8;
  const stem = step * (pairs + 0.3);
  const parts = [];
  for (let i = 0; i < pairs; i++)
    for (const d of [-1, 1]) parts.push({ y: step * (i + 0.7 + 0.12 * r()), a: d * (1.3 - 0.14 * i + 0.2 * (r() - 0.5)), k: (0.86 + 0.22 * r()) * (1 - 0.06 * i) });
  parts.push({ y: stem, a: 0.12 * (r() - 0.5), k: 0.95 });
  let half = 0;
  let top = 0;
  for (const p of parts) {
    p.x = Math.sin(p.a) * leaf.petiole * p.k;
    p.up = p.y + Math.cos(p.a) * leaf.petiole * p.k;
    for (const [a, len] of lobesOf(s)) {
      half = Math.max(half, Math.abs(p.x + Math.sin(p.a + a) * len * leaf.length * p.k));
      top = Math.max(top, p.up + Math.cos(p.a + a) * len * leaf.length * p.k);
    }
  }
  half *= 1.03;
  top *= 1.02;
  // Power-of-two sides so every mip level halves cleanly.
  const H = high ? 1024 : 512;
  const W = H;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.setTransform(W / (2 * half), 0, 0, H / top, W / 2, H);
  g.lineCap = 'round';
  g.strokeStyle = 'rgb(170, 0, 255)';
  g.lineWidth = 0.16;
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(0, -stem);
  g.stroke();
  g.lineWidth = 0.09;
  for (const p of parts) {
    g.beginPath();
    g.moveTo(0, -p.y);
    g.lineTo(p.x, -p.up);
    g.stroke();
  }
  for (const p of parts) {
    g.save();
    g.translate(p.x, -p.up);
    g.rotate(p.a);
    drawLeaf(g, s, leaf.length * p.k, Math.round(118 + 90 * r()));
    g.restore();
  }
  const { map, solid, mean } = maskTexture(c);
  const aspect = (2 * half) / top;
  const out = { map, aspect, luma: mean / 255, area: (solid / (W * H)) * aspect, length: top / 12 };
  cache.set(ck, out);
  return out;
}

/** A spray's surface: a small grid that arches along the shoot and falls away to the sides. */
export function sprayGeometry(aspect) {
  const P = [];
  const U = [];
  const I = [];
  const nx = 2;
  const ny = 3;
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      const x = i / nx - 0.5;
      const y = j / ny;
      P.push(x * aspect, y, -0.16 * y * y - 0.5 * x * x * aspect);
      U.push(i / nx, y);
    }
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i;
      const b = a + nx + 1;
      I.push(a, a + 1, b + 1, a, b + 1, b);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}
