/* ============================================================ border plants
   Astilbes, ferns, ornamental onions, irises, columbines and the other border
   perennials that each have a shape of their own. */
import { V, UP, GOLD, TAU, clamp, lerp, perp, polar } from "./plantMath.js";
import { surface } from "./shrubs.js";
import { blade, straps, plume } from "./perennials.js";

const count = (v, lo, hi)=>clamp(Math.round(v), lo, hi);
const shade = (P, h)=>{ P.nrm = q=>V(q.x, h*.4 + q.y*.3, q.z).normalize(); P.ao = q=>clamp(.14 + .9*Math.pow(Math.hypot(q.x/P.R, q.y/h), 1.8), .14, 1); };
const DOME = u=>Math.sqrt(Math.max(0, 1 - Math.pow(u, 2.3)));

/* A mound of divided leaves: each rises on its own stalk and ends in three
   groups of three leaflets. */
export function ternate(P, {tex, h, n, leaf, L, W, groups = 3}){
  const r = P.rnd, R = P.R;
  surface(DOME, R*.94, h, n, r).forEach(({u, az}, i)=>{
    const k = i%4 === 3 ? .7 : 1, tip = polar(az, R*.94*DOME(u)*k, Math.max(.04, h*u*k)), out = polar(az + (r() - .5)*.6, 1);
    const at = tip.clone().addScaledVector(out, -leaf*.5).setY(Math.max(.04, tip.y - leaf*.12)), side = V(-out.z, 0, out.x), root = polar(az, R*.07*r());
    P.tube("stem", P.bez(root, root.clone().lerp(at, .4).setY(at.y*.8), at, 2), .008, .005, 3);
    const e = lerp(-.75, .7, Math.pow(u, .8)) + (r() - .5)*.3, fwd = V(out.x*Math.cos(e), Math.sin(e), out.z*Math.cos(e));
    for(let g = 0; g < groups; g++){
      const a = g ? (g%2 ? 1 : -1)*1.05 : 0, d = fwd.clone().multiplyScalar(Math.cos(a)).addScaledVector(side, Math.sin(a)).normalize(), c = at.clone().addScaledVector(d, leaf*(g ? .26 : .42));
      P.tube("stem", [at, c], .005, .004, 3);
      for(const b of [-1.05, 0, 1.05]){
        const dd = d.clone().applyAxisAngle(UP, b + (r() - .5)*.3).normalize();
        P.foliole(tex, c, V(dd.x, 0, dd.z).normalize(), L*(b ? .82 : 1)*(.85 + .3*r()), W, {lift:dd.y*.8 + .15, arch:.7, roll:.5, segs:2});
      }
    }
  });
}

/* ---------- astilbes and ferns ---------- */
export function astilbe(P, p, o){
  const H = P.H, R = P.R, r = P.rnd;
  if(o.plumes === false){
    /* a shuttlecock: fronds in a ring from one crown, arching out only near their tips */
    if(o.low){
      /* painted fern: low layers of fronds that lie outward, the young ones standing in the middle */
      const m = count(40 + R*22, 46, 80), FL = Math.hypot(R, H*.7)*.98;
      P.nrm = q=>V(q.x*.6, H*.6, q.z*.6).normalize(); P.ao = q=>clamp(.25 + .5*q.y/H + .4*Math.hypot(q.x, q.z)/R, .25, 1);
      for(let i = 0; i < m; i++){ const az = i*GOLD + r()*.3, f = Math.sqrt((i + .5)/m), e = lerp(1.35, .55, f) - .15*r(), k = (.62 + .38*f)*(.85 + .2*r()); blade(P, "leaf:fern+painted", polar(az, R*.08*f, .02), V(Math.cos(az)*Math.cos(e), Math.sin(e), Math.sin(az)*Math.cos(e)), FL*k, FL*k*.34, {bend:.75 + .45*f, fold:.18, segs:6, roll:(r() - .5)*.5}); }
      return;
    }
    const L = Math.hypot(R*.75, H)*1.03, n = count(15 + R*3, 15, 22);
    P.nrm = q=>V(q.x, H*.5, q.z).normalize();
    P.ao = q=>clamp(.2 + .5*q.y/H + .45*Math.hypot(q.x, q.z)/R, .2, 1);
    for(let i = 0; i < n + 7; i++){
      const inner = i >= n, az = inner ? i*GOLD : (i + (r() - .5)*.5)/n*TAU, e = (inner ? 1.5 : 1.4) - .1*r(), k = (inner ? .82 : 1)*(.88 + .14*r());
      blade(P, "leaf:fern", polar(az, .09 + .05*r(), .02), V(Math.cos(az)*Math.cos(e), Math.sin(e), Math.sin(az)*Math.cos(e)), L*k, L*k*.36, {bend:inner ? .5 : .85 + .25*r(), fold:.3, segs:7, roll:(r() - .5)*.3});
    }
    return;
  }
  const fh = H*.56;
  shade(P, fh);
  ternate(P, {tex:"leaf:one-mint", h:fh, n:count(22 + R*R*34, 26, 60), leaf:clamp(R*.55, .28, .6), L:clamp(H*.17, .17, .32), W:clamp(H*.095, .1, .18)});
  if(p.flower == null) return;
  const m = count(9 + R*R*13, 10, 26);
  for(let i = 0; i < m; i++){
    const az = i*GOLD + r()*.6, f = Math.sqrt((i + .5)/m), len = H*.4*(.8 + .35*r()), pts = P.shoot(az, R*.15*f, R*.66*f, (H - len)*(1.02 - .16*f) , .008, .35);
    plume(P, pts, len, {n:36, reach:.3, spread:.85, tex:"flower:spray", wide:.3, taper:.88, nod:o.arching ? .3 : .08, layers:2});
  }
}

/* ---------- onions, gas plant, masterwort ---------- */
function globe(P, c, size){
  P.ball("flower", "flower:core", c, size*.3, .95);
  P.florets(c, UP, 24, ()=>size*.4, size*.42, .5, .95, 0, "flower:lilacs");
}
function noddingUmbel(P, tip, out, size){
  const r = P.rnd, c = tip.clone();
  for(let i = 0; i < 17; i++){
    const a = i*GOLD, k = Math.sqrt((i + .5)/17), d = out.clone().multiplyScalar(.3).add(polar(a, k)).normalize(), e = c.clone().addScaledVector(d, size*.42*(.6 + .5*k)).addScaledVector(UP, -size*(.12 + .3*r())), m = c.clone().lerp(e, .6).addScaledVector(UP, size*.16);
    P.tube("scape", [c, m, e], .004, .003, 3);
    const s = size*.36, b = e.clone().addScaledVector(UP, -s), sd = polar(a + 1.5, 1);
    for(const q of [sd, polar(a, 1)]) P.strip("flower", "flower:bell", [e, b], q, UP, s*.8, {cup:0, own:.2, ao:1});
  }
}
export function allium(P, p, o){
  const H = P.H, R = P.R, r = P.rnd, form = o.form || "globe";
  if(form === "spire"){
    /* gas plant: leafy stems under long, open spires of five-petalled flowers */
    shade(P, H*.6);
    const n = count(8 + R*R*9, 9, 22), len = H*.36;
    for(let i = 0; i < n; i++){
      const az = i*GOLD + r()*.5, f = Math.sqrt((i + .4)/n), L = len*(.8 + .3*r()), pts = P.shoot(az, R*.3*f, R*.8*f, (H - L)*(1 - .14*f), .016);
      P.clothe(pts, "leaf:pinnate-one", {n:7, from:.06, to:.97, L:H*.25, W:H*.15, opp:false, az:r()*6, lift:.5, arch:.9, taper:.2});
      const d = P.on(pts, 1)[1].lerp(UP, .5).normalize(); P.tube("scape", [pts[4], pts[4].clone().addScaledVector(d, L)], .01, .004, 3);
      for(let j = 0; j < 17; j++){ const t = (j + .3)/17, sd = perp(d).applyAxisAngle(d, j*GOLD + i), q = pts[4].clone().addScaledVector(d, L*t).addScaledVector(sd, .075*(1 - .55*t)), ax = sd.clone().addScaledVector(d, .35).normalize();
        P.fan("flower", "flower:star", q, ax, .115*(1 - .5*t)*(.85 + .3*r()), -.3, {seg:5, ao:1}); }
    }
    return;
  }
  if(form === "pincushion"){
    /* masterwort: lobed leaves, and pins packed in a ruff of pointed bracts */
    const h = H*.5; shade(P, h);
    surface(DOME, R*.9, h, count(40 + R*R*50, 44, 90), r).forEach(({u, az})=>{ const at = polar(az, R*.9*DOME(u), Math.max(.05, h*u)), nr = V(Math.cos(az)*(1 - u), .35 + u, Math.sin(az)*(1 - u)).normalize(); P.leafWhorl("leaf:whorl-lobed", at, nr, .2*(.8 + .4*r()), .2); P.tube("stem", [polar(az, .05), at], .007, .005, 3); });
    const n = count(9 + R*R*11, 9, 20), fs = o.headSize ?? .15;
    for(let i = 0; i < n; i++){
      const az = i*GOLD + r(), f = Math.sqrt((i + .5)/n), pts = P.shoot(az, R*.2*f, R*.75*f, H*(.97 - .2*f - .1*r()), .009, .35, "scape");
      const star = (q, out, k)=>P.daisy(q, V(out.x*.4, 1, out.z*.4).normalize(), fs*k, {tex:"petal:lily", n:12, droop:-.15, eye:.52, tall:.75, pw:1.5});
      star(pts[4], polar(az, 1), 1);
      for(let k = 0; k < 2; k++){ const [q] = P.on(pts, .74 + .1*k), la = az + 1.6 + k*2.6, e = q.clone().add(polar(la, .16 + .08*r(), H*.1)); P.tube("scape", [q, e], .006, .004, 3); star(e, polar(la, 1), .8); }
    }
    return;
  }
  const nod = form === "nod", fh = H*(nod ? .62 : .58);
  P.nrm = q=>V(q.x, H*.35, q.z).normalize(); P.ao = q=>clamp(.16 + .45*Math.hypot(q.x, q.z)/R + .6*q.y/fh, .16, 1);
  straps(P, {n:count(110 + R*80, 120, 220), h:fh, reach:R*.98, arch:.6, width:nod ? .022 : .034, ring:R*.38, segs:5});
  const n = count((nod ? 12 : 16) + R*R*(nod ? 12 : 22), 14, 36), hs = o.headSize ?? clamp(H*.125, .16, .22);
  for(let i = 0; i < n; i++){
    const az = i*GOLD + r()*.5, f = Math.sqrt((i + .5)/n), out = polar(az, 1), pts = P.shoot(az, R*.3*f, R*.74*f, H*(.97 - .16*f - .12*r()) - hs*.4, .009, .35, "scape");
    if(nod){ const a = pts[4], b = a.clone().addScaledVector(out, .05).addScaledVector(UP, .05), c = b.clone().addScaledVector(out, .06).addScaledVector(UP, -.05); P.tube("scape", P.bez(a, b.clone().addScaledVector(UP, .05), c, 3), .006, .005, 3); noddingUmbel(P, c, out, hs*1.25); }
    else globe(P, pts[4].clone().addScaledVector(UP, hs*.3), hs*(.85 + .3*r()));
  }
}

/* ---------- irises ---------- */
/* three falls hang, three standards close above them */
function irisFlower(P, c, size, {ruffled}){
  const r = P.rnd, rnd = r(), turn = r()*TAU, L = size*.56, ax = UP.clone().add(V(r() - .5, 0, r() - .5).multiplyScalar(.25)).normalize();
  P.petals("petal:fall", c, ax, {n:3, r0:size*.03, len:L*1.12, w:L*(ruffled ? .95 : .78), lift:.75, droop:2.5, cup:-.25, rnd, turn, ao:1, jitter:.06, segs:5});
  P.petals("petal:plain", c, ax, {n:3, r0:size*.035, len:L*(ruffled ? 1.05 : .95), w:L*(ruffled ? .95 : .5), lift:ruffled ? .95 : 1.2, droop:ruffled ? -1.3 : -.35, cup:.55, rnd:r(), turn:turn + Math.PI/3, ao:1, jitter:.06, segs:5});
  P.petals("petal:plain", c.clone().addScaledVector(ax, size*.02), ax, {n:3, r0:size*.02, len:L*.55, w:L*.24, lift:.6, droop:.5, cup:.4, rnd, turn, ao:.9, segs:2});
}
export function iris(P, p, o){
  const H = P.H, R = P.R, r = P.rnd, bearded = o.bearded, fh = H*(o.foliage ?? .8), fs = o.flowerSize ?? .32;
  P.nrm = q=>V(q.x, H*.3, q.z).normalize(); P.ao = q=>clamp(.16 + .4*Math.hypot(q.x, q.z)/R + .65*q.y/fh, .16, 1);
  if(bearded){
    /* flat fans of broad swords, each leaf folded into the next */
    for(let f = 0; f < 9; f++){ const at = polar(f*GOLD, R*.62*Math.sqrt(f/9)), fa = r()*Math.PI, pl = polar(fa, 1);
      for(let k = -3; k <= 3; k++){ const L = fh*(1.02 - .1*Math.abs(k))*(.9 + .15*r()), a = at.clone().addScaledVector(pl, k*.025), e = k*.15; blade(P, "leaf:sword-full", a, V(pl.x*Math.sin(e), Math.cos(e), pl.z*Math.sin(e)).normalize(), L, .15, {bend:.12 + .25*Math.abs(k)/3*r(), fold:.1, segs:4, roll:Math.PI/2}); } }
  } else straps(P, {n:count(110 + R*50, 120, 200), h:fh*1.05, reach:R*1.02, arch:.3, bow:.62, width:.055, ring:R*.42, segs:5});
  const n = count(6 + R*R*9, 7, 16);
  for(let i = 0; i < n; i++){
    const az = i*GOLD + r()*.5, f = Math.sqrt((i + .5)/n), pts = P.shoot(az, R*.3*f, R*.6*f, H*(.96 - .1*f - .16*r()) - fs*.45, .013, .35, "scape");
    irisFlower(P, pts[4], fs*(.9 + .2*r()), {ruffled:bearded});
    for(let k = 0; k < (bearded ? 2 : 1); k++){ const [q] = P.on(pts, .76 - .18*k), la = az + 2 + k*3, e = q.clone().add(polar(la, fs*.5, fs*.45)); P.tube("scape", [q, e], .009, .007, 3);
      if((i + k)%2) P.spindle("flower", "flower:core", e, V(Math.cos(la)*.2, 1, Math.sin(la)*.2).normalize(), fs*.09, fs*.5, {profile:[[0, .5], [.35, 1], [.75, .7], [1, .1]]}); else irisFlower(P, e, fs*.88, {ruffled:bearded}); }
  }
}

/* ---------- columbine and bleeding heart ---------- */
function columbineFlower(P, c, ax, size){
  const r = P.rnd, rnd = r(), turn = r()*TAU, a = perp(ax);
  P.petals("petal:plain", c, ax, {n:5, r0:size*.05, len:size*.5, w:size*.32, lift:.3, droop:.2, cup:.2, rnd, turn, ao:1, jitter:.08, segs:2});
  P.petals("petal:second", c, ax, {n:5, r0:size*.07, len:size*.3, w:size*.27, lift:1, droop:.3, cup:.5, rnd, turn:turn + Math.PI/5, ao:1, jitter:.05, segs:2});
  P.ball("flower", "flower:cone", c.clone().addScaledVector(ax, size*.16), size*.055, 1.3, {ao:1, tile:1});
  for(let i = 0; i < 5; i++){ const d = a.clone().applyAxisAngle(ax, turn + (i + .5)*TAU/5), b = c.clone().addScaledVector(d, size*.08), e = c.clone().addScaledVector(d, size*.16).addScaledVector(ax, -size*.42); P.strip("flower", "petal:plain", [b, e], V().crossVectors(d, ax), d, size*.1, {cup:.3, rnd, ao:1}); }
}
export function columbine(P, p, o){
  const H = P.H, R = P.R, r = P.rnd, hearts = o.wand === "hearts", h = H*(o.mound ?? .55);
  shade(P, h);
  ternate(P, {tex:hearts ? "leaf:one-cut" : "leaf:one-fan", h, n:count(30 + R*R*50, 34, 70), leaf:clamp(R*.55, .25, .4), L:hearts ? .17 : .13, W:hearts ? .1 : .13});
  if(p.flower == null) return;
  const n = hearts ? count(6 + R*R*9, 7, 14) : count(10 + R*R*26, 12, 26);
  for(let i = 0; i < n; i++){
    const az = i*GOLD + r()*.5, f = Math.sqrt((i + .5)/n), out = polar(az, 1);
    if(hearts){
      /* hearts hang in a row from the outer half of each arching stem */
      const a = polar(az, R*.1), b = polar(az, R*(.45 + .5*f), H*(.82 - .2*f*r())), m = polar(az, R*.25, H*(1.15 - .1*r())), pts = P.bez(a, m, b, 7); P.tube("scape", pts, .008, .004, 3);
      for(let j = 0; j < 7; j++){ const [q] = P.on(pts, .55 + .45*j/6), s = .082*(1 - .45*j/6), c = q.clone().addScaledVector(UP, -s*.15); for(const sd of [polar(az, 1), polar(az + Math.PI/2, 1)]) P.strip("flower", "flower:heart", [c.clone().addScaledVector(UP, -s*1.1), c], sd, out, s, {cup:0, own:.3, ao:1}); }
      continue;
    }
    const fs = o.flowerSize ?? .19, pts = P.shoot(az, R*.2*f, R*.8*f, H*(.97 - .14*f - .14*r()) - fs*.2, .007, .35, "scape");
    const face = q=>V(q.x*.9, .75 + .4*r(), q.z*.9).normalize();
    columbineFlower(P, pts[4], face(out), fs*(.9 + .2*r()));
    if(i%2){ const [q] = P.on(pts, .72), la = az + 2*(r() > .5 ? 1 : -1), e = q.clone().add(polar(la, .13, H*.12)); P.tube("scape", [q, e], .005, .004, 3); columbineFlower(P, e, face(polar(la, 1)), fs*.85); }
  }
}
