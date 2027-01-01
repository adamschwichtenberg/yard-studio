/* ============================================================ carpets and cushions
   Plants that are all surface: groundcover mats, and the low domes that
   disappear under their flowers. Leaves are small whorls laid over an uneven
   skin, flowers are single blooms facing out of it. */
import { V, UP, GOLD, TAU, clamp, lerp, perp, polar } from "./plantMath.js";
import { surface } from "./shrubs.js";
import { ribbon, straps, plume } from "./perennials.js";

const count = (v, lo, hi)=>clamp(Math.round(v), lo, hi);
const LOW = u=>Math.pow(Math.max(0, 1 - Math.pow(u, 2.2)), .5), BUN = u=>(.86 + .14*Math.sin(Math.PI/2*Math.min(1, u/.3)))*Math.pow(Math.max(0, 1 - Math.pow(u, 2.5)), .5);

/* An uneven dome R wide and h high. Calling it with (n) gives n points spread
   evenly over it, each {q, nr}; `k` scales it in or out. */
function skin(P, h, outline, {lobe = .1, bump = .16} = {}){
  const R = P.R, r = P.rnd, a = r()*TAU, b = r()*TAU, c = r()*TAU;
  const edge = az=>1 - lobe + lobe*(.6*Math.sin(3*az + a) + .4*Math.sin(5*az + b));
  const area = Math.PI*R*(R + 1.4*h);
  return {area, points:(n, k = 1)=>surface(outline, R, h, n, r).map(({u, az, k:kt})=>{
    const rad = R*outline(u)*edge(az)*k*(kt ?? 1), swell = 1 + bump*Math.sin(rad/R*5 + az*2 + c)*Math.sin(az*3 + b);
    const q = polar(az, rad, Math.max(.01, h*u*k*swell));
    return {q, az, u, nr:V(Math.cos(az)*(1 - u*.92)*h/R*1.2, .25 + u, Math.sin(az)*(1 - u*.92)*h/R*1.2).normalize()};
  })};
}
/* a flower laid on the skin: one square card facing along nr */
function stud(P, tex, q, nr, s, tilt = .35){
  const r = P.rnd, ax = nr.clone().add(V(r() - .5, 0, r() - .5).multiplyScalar(tilt*2)).normalize(), up = perp(ax).applyAxisAngle(ax, r()*TAU);
  P.card("flower", tex, q.clone().addScaledVector(up, -s/2), up, ax, s, s, {normal:ax.clone().lerp(UP, .5).normalize(), ao:clamp(.72 + .28*r(), 0, 1)});
}
const light = (P, h)=>{ P.nrm = q=>V(q.x*.55, P.R*.5 + q.y*.5, q.z*.55).normalize(); P.ao = q=>clamp(.3 + .7*(.45*Math.hypot(q.x, q.z)/P.R + .75*q.y/h), .25, 1); };

/* opt: whorl   the leaf whorl's texture (after "leaf:whorl"), leaf its radius in feet
        needle  upright needled shoots instead (stonecrops)
        cover   share of the mat hidden by flowers; flowerSize, flowerTex
        spikes  short flower spikes stand out of the mat (bugleweed) */
export function mat(P, p, o){
  const H = Math.max(.14, P.H), r = P.rnd, h = H*(o.mound ?? .7), s = o.leaf ?? .1, S = skin(P, h, LOW), tex = "leaf:whorl" + (o.whorl ?? "");
  light(P, h);
  const n = count(S.area*(o.needle ? 1.15 : 1.5)/(s*s*2.2), 90, o.needle ? 420 : 760);
  for(const {q, nr} of S.points(Math.round(n*.3), .8)) P.leafWhorl(tex, q, nr, s*1.35, .1);
  for(const {q, nr} of S.points(n)){
    const k = s*(.75 + .5*r()), ax = nr.clone().add(V(r() - .5, 0, r() - .5)).normalize();
    if(o.needle){ const L = k*1.9; P.cross("leaf", "leaf:sedum-shoot", q.clone().addScaledVector(ax, -L*.55), ax, L*.72, L, 2); P.leafWhorl(tex, q.clone().addScaledVector(ax, L*.3), ax, k*.62, -.5); }
    else P.leafWhorl(tex, q, ax, k, .25);
  }
  if(p.flower == null) return;
  if(o.spikes){
    for(const {q, nr} of S.points(count(S.area*7, 10, 44), .96)) P.floretSpike(q, nr.clone().lerp(UP, .7).normalize(), H*(.7 + .35*r()), H*.11, {n:20, tex:"flower:lips", card:2.4});
    return;
  }
  const fs = o.flowerSize ?? .085, cover = o.cover ?? .2;
  for(const {q, nr} of S.points(count(cover*S.area/(fs*fs*.5), 14, 1000), 1.02)) if(r() < .96) stud(P, o.flowerTex || "flower:single", q.addScaledVector(nr, s*.25 + fs*.2*r()), nr, fs*(.8 + .35*r()));
}

/* opt: whorl, leaf   as for mats; tuft: grassy blades instead (pinks)
        flower   "single" | "daisy"; flowerTex, flowerSize, cover
        stand    how far flowers are held above the leaves, in feet, on stalks
        cloud    a haze of tiny flowers on branching stems (baby's breath)
        buds     a balloon bud beside every other flower */
export function cushion(P, p, o){
  const H = P.H, R = P.R, r = P.rnd, h = H*(o.mound ?? .92), s = o.leaf ?? .14, S = skin(P, h, BUN, {lobe:.06, bump:.1}), tex = "leaf:whorl" + (o.whorl ?? "");
  light(P, h);
  if(o.tuft) straps(P, {n:count(260*R + 120, 240, 420), h, reach:R*1.02, arch:.75, width:.02, ring:R*.6, segs:3});
  else {
    const n = count(S.area*1.25/(s*s*2), 90, 700);
    for(const {q, nr} of S.points(Math.round(n*.4), .78)) P.leafWhorl(tex, q, nr, s*1.4, .2);
    for(const {q, nr} of S.points(n)) P.leafWhorl(tex, q.addScaledVector(nr, (r() - .6)*s*.7), nr.clone().add(V(r() - .5, .1, r() - .5).multiplyScalar(.9)).normalize(), s*(.75 + .5*r()), .35);
  }
  if(p.flower == null) return;
  if(o.cloud){
    const top = skin(P, H, BUN, {lobe:.06, bump:.12});
    top.points(count(110 + R*R*50, 110, 240), .9).forEach(({q, nr, az}, i)=>{
      const from = polar(az, R*.18*r(), h*.4), k = R*(.3 + .1*r()), d = nr.clone().lerp(UP, .35).normalize();
      if(i%2 === 0) P.tube("scape", P.bez(from, from.clone().lerp(q, .5).add(V(0, H*.08, 0)), q, 3), .006, .003, 3);
      P.cross("flower", "flower:mist", q.clone().addScaledVector(d, -k*.7), d, k, k, 2, {normal:d.clone().lerp(UP, .5).normalize(), ao:1});
    });
    return;
  }
  const fs = o.flowerSize ?? .15, lift = o.stand ?? 0, ftex = o.flowerTex || (o.flower === "daisy" ? "flower:daisy" : "flower:single");
  S.points(count((o.cover ?? .35)*S.area/(fs*fs*.55), 14, 760), 1.01).forEach(({q, nr, az}, i)=>{
    const d = nr.clone().add(V(r() - .5, .15, r() - .5).multiplyScalar(.7)).normalize(), c = q.clone().addScaledVector(d, fs*.15);
    if(lift){ c.copy(q).addScaledVector(nr.clone().lerp(UP, .6), lift*(.5 + .7*r())); P.tube("scape", [q.clone().addScaledVector(nr, -s), c], .005, .004, 3); }
    const k = fs*(.8 + .35*r());
    P.fan("flower", ftex, c, d, k/2, o.cup ?? (o.flower === "daisy" ? .12 : -.25), {seg:fs > .17 ? 9 : 7});
    if(o.buds && i%2){ const b = c.clone().add(polar(az + r()*6, fs*.6, -fs*.1*r())); P.tube("scape", [q, b], .005, .004, 3); P.ball("flower", "flower:core", b, fs*.2, .9); }
  });
}
