/* Close-up grain for bed edging: tiling pictures painted once from noise.
   Each is a near-white map that multiplies the piece's own colours, with a
   matching height picture so the sun picks out the surface. */
import * as THREE from "three";
import { seeded } from "./models.js";

const N = 512;
/* tiling value noise: `cx` × `cy` cells across the picture */
function field(r, cx, cy){
  const g = new Float32Array(cx*cy).map(()=>r()), out = new Float32Array(N*N);
  const ease = t=>t*t*(3 - 2*t);
  for(let y = 0; y < N; y++){
    const v = y/N*cy, y0 = Math.floor(v), fy = ease(v - y0), a = (y0%cy)*cx, b = ((y0 + 1)%cy)*cx;
    for(let x = 0; x < N; x++){
      const u = x/N*cx, x0 = Math.floor(u), fx = ease(u - x0), i = x0%cx, j = (x0 + 1)%cx;
      const p = g[a + i] + (g[a + j] - g[a + i])*fx, q = g[b + i] + (g[b + j] - g[b + i])*fx;
      out[y*N + x] = p + (q - p)*fy;
    }
  }
  return out;
}
/* a scatter of soft-edged pits, thicker in some places than others */
function specks(r, n, lo, hi){
  const out = new Float32Array(N*N), where = field(r, 4, 5);
  for(let k = 0; k < n; k++){
    const x = Math.floor(r()*N), y = Math.floor(r()*N), R = lo + (hi - lo)*r()**3, q = .5 + .5*r(), a = r()*3, ca = Math.cos(a), sa = Math.sin(a), m = Math.ceil(R + 1), deep = .5 + .5*r();
    if(r() > where[y*N + x]*1.5) continue;
    for(let j = -m; j <= m; j++) for(let i = -m; i <= m; i++){
      const u = (i*ca + j*sa)/R, v = (j*ca - i*sa)/(R*q), d = clamp(1.4*(1 - Math.hypot(u, v)))*deep, at = ((y + j + N)%N)*N + (x + i + N)%N;
      if(d > out[at]) out[at] = d;
    }
  }
  return out;
}
const clamp = v=>Math.max(0, Math.min(1, v)), above = (v, a, b)=>clamp((v - a)/(b - a));

/* each: feet across, bump depth, and (noise fields) → [r, g, b, height] */
const KINDS = {
  /* faintly bedded, flecked with shell, with a scatter of small pits */
  limestone:{feet:1.6, depth:1.8, make(r){
    const big = field(r, 5, 7), bed = field(r, 3, 46), mid = field(r, 24, 28), fine = field(r, 110, 120), dot = field(r, 256, 256), pit = specks(r, 420, 1.2, 4.5);
    return i=>{ const p = pit[i], f = above(dot[i], .93, .99);
      const l = .82 + .12*(big[i] - .5) + .1*(bed[i] - .5) + .18*(mid[i] - .5) + .18*(fine[i] - .5) + .1*(dot[i] - .5) - .26*p + .1*f;
      return [l*1.01, l, l*.98, .5 + .4*(mid[i] - .5) + .35*(fine[i] - .5) + .15*(bed[i] - .5) - .4*p]; };
  }},
  /* fine sandy beds, streaked along the stone */
  bedded:{feet:1.5, depth:1.8, make(r){
    const big = field(r, 6, 9), bed = field(r, 4, 70), bed2 = field(r, 7, 150), mid = field(r, 30, 40), fine = field(r, 170, 170);
    return i=>{ const l = .8 + .12*(big[i] - .5) + .16*(bed[i] - .5) + .1*(bed2[i] - .5) + .14*(mid[i] - .5) + .18*(fine[i] - .5), w = .05*(big[i] - .5);
      return [l*(1 + w), l, l*(1 - w), .5 + .3*(bed[i] - .5) + .2*(mid[i] - .5) + .35*(fine[i] - .5)]; };
  }},
  /* the same stone without the streaks, for rounded pieces that lie any way up */
  sand:{feet:1.5, depth:1, make(r){
    const big = field(r, 6, 8), mid = field(r, 30, 34), fine = field(r, 190, 190), bed = field(r, 5, 18);
    return i=>{ const l = .83 + .12*(big[i] - .5) + .08*(bed[i] - .5) + .13*(mid[i] - .5) + .2*(fine[i] - .5), w = .06*(big[i] - .5); return [l*(1 + w), l, l*(1 - w), .5 + .25*(mid[i] - .5) + .35*(fine[i] - .5)]; };
  }},
  /* crystals: pale feldspar, grey quartz, black mica */
  granite:{feet:1.1, depth:1.1, make(r){
    const a = field(r, 128, 128), b = field(r, 150, 150), c = field(r, 100, 100), d = field(r, 230, 230), big = field(r, 6, 6);
    return i=>{ const mica = above(a[i], .7, .8), feld = above(b[i], .62, .72), warm = above(c[i], .66, .76);
      const l = .74 + .1*(big[i] - .5) + .2*feld - .36*mica + .14*(d[i] - .5);
      return [l*(1 + .06*warm), l, l*(1 - .05*warm), .5 + .3*(d[i] - .5) + .15*feld - .15*mica]; };
  }},
  /* dense and dark, with a few gas holes */
  basalt:{feet:1.3, depth:1.2, make(r){
    const big = field(r, 6, 6), mid = field(r, 34, 34), fine = field(r, 200, 200), pit = specks(r, 260, .8, 2.8);
    return i=>{ const l = .82 + .12*(big[i] - .5) + .16*(mid[i] - .5) + .2*(fine[i] - .5) - .3*pit[i]; return [l, l, l*1.01, .5 + .35*(mid[i] - .5) + .3*(fine[i] - .5) - .5*pit[i]]; };
  }},
  /* sugary and tight, crossed by pale veins */
  quartz:{feet:1.7, depth:.8, make(r){
    const big = field(r, 5, 6), warp = field(r, 9, 9), mid = field(r, 40, 40), fine = field(r, 240, 240);
    return i=>{ const vein = 1 - above(Math.abs(big[i]*.75 + warp[i]*.25 - .5), .004, .022), l = .82 + .1*(warp[i] - .5) + .12*(mid[i] - .5) + .16*(fine[i] - .5) + .16*vein;
      return [l, l*(1 + .03*vein), l*(1 + .04*vein), .5 + .25*(mid[i] - .5) + .25*(fine[i] - .5) + .1*vein]; };
  }},
  /* water-worn: soft mottling, hardly any relief */
  smooth:{feet:1.6, depth:.4, make(r){
    const big = field(r, 6, 7), mid = field(r, 22, 26), fine = field(r, 180, 180), dot = field(r, 140, 140);
    return i=>{ const l = .85 + .12*(big[i] - .5) + .14*(mid[i] - .5) + .1*(fine[i] - .5) - .14*above(dot[i], .82, .92); return [l*1.01, l, l*.99, .5 + .3*(mid[i] - .5) + .2*(fine[i] - .5)]; };
  }},
  concrete:{feet:2, depth:1, make(r){
    const big = field(r, 5, 5), mid = field(r, 26, 26), fine = field(r, 200, 200), pore = field(r, 120, 120);
    return i=>{ const p = above(pore[i], .86, .94), l = .84 + .1*(big[i] - .5) + .08*(mid[i] - .5) + .16*(fine[i] - .5) - .3*p; return [l, l, l, .5 + .3*(fine[i] - .5) - .5*p]; };
  }},
  brick:{feet:1.3, depth:1.3, make(r){
    const big = field(r, 7, 7), mid = field(r, 40, 60), fine = field(r, 190, 190), pit = field(r, 90, 90), burn = field(r, 9, 14);
    return i=>{ const p = above(pit[i], .82, .9), l = .82 + .12*(big[i] - .5) + .12*(mid[i] - .5) + .2*(fine[i] - .5) - .25*p - .22*above(burn[i], .7, .95); return [l, l*.99, l*.98, .5 + .35*(fine[i] - .5) - .5*p]; };
  }},
  rust:{feet:1.4, depth:.6, make(r){
    const big = field(r, 6, 5), mid = field(r, 28, 22), fine = field(r, 150, 150), run = field(r, 60, 6);
    return i=>{ const o = above(mid[i]*.6 + big[i]*.4, .5, .75), l = .76 + .2*(big[i] - .5) + .2*(mid[i] - .5) + .2*(fine[i] - .5) + .12*(run[i] - .5); return [l*(1 + .16*o), l*(1 + .04*o), l*(1 - .12*o), .5 + .4*(fine[i] - .5)]; };
  }},
  plain:{feet:2, depth:.2, make(r){ const f = field(r, 200, 200); return i=>{ const l = .95 + .05*(f[i] - .5); return [l, l, l, .5 + .2*(f[i] - .5)]; }; }}
};
const cache = new Map();
export function edgingTexture(kind){
  let t = cache.get(kind);
  if(t) return t;
  const K = KINDS[kind], at = K.make(seeded(kind.length*3571 + kind.charCodeAt(0)));
  const paint = pick=>{
    const c = document.createElement("canvas"); c.width = c.height = N;
    const g = c.getContext("2d"), im = g.createImageData(N, N);
    for(let i = 0; i < N*N; i++){ const p = pick(at(i)); im.data[i*4] = p[0]*255; im.data[i*4+1] = p[1]*255; im.data[i*4+2] = p[2]*255; im.data[i*4+3] = 255; }
    g.putImageData(im, 0, 0);
    const m = new THREE.CanvasTexture(c);
    m.wrapS = m.wrapT = THREE.RepeatWrapping; m.repeat.set(1/K.feet, 1/K.feet); m.anisotropy = 8;      // UVs are in feet
    return m;
  };
  const map = paint(p=>p);
  map.colorSpace = THREE.SRGBColorSpace;
  t = {map, bump:paint(p=>[p[3], p[3], p[3]]), depth:K.depth};
  cache.set(kind, t);
  return t;
}
