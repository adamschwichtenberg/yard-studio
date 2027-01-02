/* ============================================================ showy flowers
   Flower heads with a build of their own: azalea trusses, roses, hibiscus,
   butterfly bush cones, berries strung along a twig, lacecap hydrangeas and
   the round bracts of a honeysuckle. Any growth form can carry them: `head()`
   in models.js hands the types it doesn't know to showyHead().
   Below them, the growth forms that exist for such flowers: hardy hibiscus,
   Japanese anemones, foxgloves and lupines, thistles, lavender and vines. */
import { V, UP, GOLD, TAU, clamp, lerp, perp, polar } from "./plantMath.js";
import { surface } from "./shrubs.js";
import { straps } from "./perennials.js";
import { ternate } from "./border.js";

const count = (v, lo, hi)=>clamp(Math.round(v), lo, hi);
const ring = (axis, t)=>{ const a = perp(axis), b = V().crossVectors(axis, a); return a.multiplyScalar(Math.cos(t)).addScaledVector(b, Math.sin(t)); };

/* an open bloom of a few broad petals round a column or a boss of stamens */
function bowl(P, pos, dir, size, {n = 5, tex = "petal:round", wide = .8, lift = .5, droop = .75, segs = 3, turn, ao, cup = .2, k = 1, rnd = P.rnd()}){
  P.petals(tex, pos, dir, {n, r0:size*.03, len:size*.52*k, w:size*.52*wide*k, lift, droop, cup, rnd, turn:turn ?? P.rnd()*TAU, ao, jitter:.08, segs, own:.5});
}
const HEADS = {
  /* a ball of funnel flowers at the end of a shoot. size: across the whole truss */
  truss(P, pos, dir, size, o){
    const r = P.rnd, n = o.n2 ?? 9, fs = size*(o.each ?? .56), ao = clamp(P.ao(pos) + .3, 0, 1), c = pos.clone();
    for(let i = 0; i < n; i++){
      const t = (i + .4)/n, ph = Math.acos(1 - t*1.05), d = dir.clone().multiplyScalar(Math.cos(ph)).addScaledVector(ring(dir, i*GOLD), Math.sin(ph)).add(V(r() - .5, r() - .5, r() - .5).multiplyScalar(.25)).normalize();
      P.fan("flower", o.tex || "flower:azalea", c.clone().addScaledVector(d, size*.3), d, fs*.5*(.85 + .3*r()), -.5, {seg:6, ao});
    }
  },
  /* the same for double azaleas: each flower a small rosette */
  rosette(P, pos, dir, size, o){
    const r = P.rnd, n = 3, ao = clamp(P.ao(pos) + .3, 0, 1);
    for(let i = 0; i < n; i++){
      const d = dir.clone().addScaledVector(ring(dir, i*GOLD), i ? .8 : .1).normalize(), c = pos.clone().addScaledVector(d, size*.3), t0 = r()*TAU;
      bowl(P, c, d, size*.56, {n:6, tex:"petal:frill", wide:.95, lift:.35, droop:.5, turn:t0, ao, segs:2});
      bowl(P, c.clone().addScaledVector(d, size*.03), d, size*.56, {n:5, tex:"petal:frill", wide:.8, lift:.9, droop:.3, turn:t0 + .5, ao:ao*.94, segs:1, k:.66});
    }
  },
  /* opt.petals: 1 a wild rose, 2 semi-double, 4 or more a full one */
  rose(P, pos, dir, size, o){
    const full = o.petals ?? 2, ao = clamp(P.ao(pos) + .3, 0, 1), t0 = P.rnd()*TAU, rnd = P.rnd();
    for(let i = 0; i < full; i++){
      const t = full > 1 ? i/(full - 1) : 0;
      bowl(P, pos.clone().addScaledVector(dir, size*.05*i), dir, size, {n:5, tex:"petal:rose", wide:1, lift:.5 + .85*t, droop:(full > 1 ? .5 : .75) - 1.3*t, turn:t0 + i*.63, ao:ao*(1 - .1*i), cup:.3, k:1 - .42*t, rnd, segs:full > 2 ? 3 : 2});
    }
    if(full < 4) P.ball("flower", "flower:cone", pos.clone().addScaledVector(dir, size*.07), size*.1, .7, {ao, tile:1});
  },
  /* five overlapping petals round a long column. opt.ruffle: a rosette of petaloids in the middle (the Chiffons) */
  hibiscus(P, pos, dir, size, o){
    const ao = clamp(P.ao(pos) + .3, 0, 1), t0 = P.rnd()*TAU;
    bowl(P, pos, dir, size, {n:5, tex:"petal:hibiscus", wide:o.slim ? .8 : 1.08, lift:.62, droop:.9, turn:t0, ao, cup:.12});
    if(o.ruffle) for(const [n, k, lift] of [[6, .6, .9], [5, .45, 1.25]]) bowl(P, pos.clone().addScaledVector(dir, size*.04), dir, size, {n, tex:"petal:frill", wide:.62, lift, droop:.3, turn:t0 + k, ao, k, segs:2});
    else {
      const e = pos.clone().addScaledVector(dir, size*.34), a = perp(dir);
      for(const s of [a, V().crossVectors(dir, a)]) P.strip("flower", "petal:column", [pos, e], s, V().crossVectors(dir, s), size*.1, {cup:0, own:.2, ao:1});
    }
  },
  /* a long tapering cone of tiny flowers, nodding at its tip (butterfly bush) */
  wand(P, pos, dir, size, o){
    const out = V(dir.x, 0, dir.z), nod = o.nod ?? .25, fat = size*(o.fat ?? .13);
    const e = pos.clone().addScaledVector(dir, size*.5), d2 = dir.clone().addScaledVector(out, nod).addScaledVector(UP, -nod).normalize();
    for(const [p, d, L, k] of [[pos, dir, size*.52, 1], [e, d2, size*.48, .78]]){
      P.spindle("flower", "flower:core", p, d, fat*.7*k, L, {profile:k === 1 ? [[0, .6], [.3, 1], [1, .9]] : [[0, 1], [.5, .75], [1, .08]]});
      P.florets(p, d, k === 1 ? 16 : 14, t=>fat*k*(k === 1 ? 1 : 1.05 - .8*t), fat*2.1*k, 0, 1, L, "flower:buddleia");
    }
  },
  /* round berries packed along the end of a twig */
  beads(P, pos, dir, size, o){
    const r = P.rnd, n = o.n2 ?? 11, d = size*(o.bead ?? .13), ao = clamp(P.ao(pos) + .2, 0, 1);
    P.tube("stem", [pos.clone().addScaledVector(dir, -size*.5), pos.clone().addScaledVector(dir, size*.45)], .008, .004, 3);
    for(let i = 0; i < n; i++){
      const q = pos.clone().addScaledVector(dir, size*(.45 - (i + .3)/n)).addScaledVector(ring(dir, i*GOLD + r()), d*.75);
      P.fan("flower", "flower:bead", q, V(q.x, .25, q.z).normalize().lerp(ring(dir, i*GOLD), .4).normalize(), d*.62*(.85 + .3*r()), .75, {seg:6, ao});
    }
  },
  /* a lacecap: a plate of tiny buds ringed by open flowers */
  lace(P, at, dir, size){
    const pos = at.clone().addScaledVector(dir, size*.34);
    P.tube("scape", [at, pos], .008, .006, 3);
    const r = P.rnd, ao = clamp(P.ao(pos) + .3, 0, 1);
    P.fan("flower", "flower:lacebuds", pos.clone().addScaledVector(dir, size*.06), dir, size*.33, .3, {seg:8, ao});
    for(let i = 0; i < 9; i++){ const s = ring(dir, (i + .3*r())*TAU/9); P.fan("flower", "flower:sepals", pos.clone().addScaledVector(s, size*(.37 + .06*r())), dir.clone().addScaledVector(s, .35).normalize(), size*.15*(.85 + .3*r()), .05, {seg:5, ao}); }
  },
  /* a round silvery bract with a knot of small flowers in it */
  bract(P, pos, dir, size){
    P.fan("flower", "flower:bract", pos, dir, size/2, -.18, {seg:9, ao:1});
    P.fan("flower", "flower:bract", pos.clone().addScaledVector(dir, size*.22), dir, size*.34, -.18, {seg:8, ao:1});
  },
  /* honeysuckle: a whorl of long tubes flung open at the lips */
  tubes(P, pos, dir, size){
    const r = P.rnd, ao = 1, rnd = r();
    P.petals("petal:tube-two", pos, dir, {n:11, r0:size*.05, len:size*.55, w:size*.13, lift:.75, droop:.7, cup:.7, rnd, turn:r()*TAU, ao, jitter:.3, segs:3});
    P.petals("petal:tube-two", pos, dir, {n:6, r0:size*.03, len:size*.42, w:size*.11, lift:1.3, droop:.4, cup:.7, rnd, turn:r()*TAU, ao, jitter:.3, segs:2});
  },
  /* globe thistle: a ball of spines, each a small blue star */
  burr(P, pos, dir, size){
    const c = pos.clone().addScaledVector(dir, size*.4), rad = size*.4;
    P.ball("flower", "flower:spines", c, rad*.92, 1, {tile:2, ao:1});
    P.florets(c, dir, 22, ()=>rad*1.02, size*.3, .2, 1, 0, "flower:spark");
  },
  /* sea holly: a small cone in a ruff of spiny bracts */
  ruff(P, pos, dir, size){
    P.petals("petal:spine", pos, dir, {n:9, r0:size*.04, len:size*.46, w:size*.13, lift:.35, droop:.1, cup:.5, rnd:P.rnd(), turn:P.rnd()*TAU, ao:1, jitter:.25, segs:2});
    P.ball("flower", "flower:spines", pos.clone().addScaledVector(dir, size*.13), size*.14, 1.35, {ao:1, tile:1});
  }
};
export function showyHead(P, type, pos, dir, size, o){
  const f = HEADS[type];
  if(f) f(P, pos, dir, size, o);
  return !!f;
}

/* ---------- hardy hibiscus ---------- */
/* Stout stems from the crown, as tall as a shrub by July, clothed in big
   lobed leaves, with dinner-plate flowers at the upper joints. */
export function hardyHibiscus(P, p, o){
  const H = P.H, R = P.R, r = P.rnd, L = o.leafSize ?? clamp(H*.16, .46, .68), fs = o.flowerSize ?? .6, tex = "leaf:one-maple";
  const n = count(13 + R*R*3.6, 13, 32);
  P.nrm = q=>V(q.x, (q.y - H*.3)*(R/H)*.8 + R*.45, q.z).normalize();
  P.ao = q=>clamp(.12 + .62*Math.hypot(q.x, q.z)/R + .36*q.y/H, .12, 1);
  const blooms = [];
  for(let i = 0; i < n; i++){
    const az = i*GOLD + r()*.4, f = Math.sqrt((i + .4)/n), top = H*(1 - .24*f*f - .07*r()) - fs*.2, pts = P.shoot(az, R*.34*f, R*.93*f, top, clamp(H*.0075, .016, .034), .4);
    P.clothe(pts, tex, {n:count(top/(L*.24), 10, 22), from:.03, to:.99, L, W:L*.84, opp:false, lift:.55, arch:1.1, taper:.25, az:r()*6});
    for(let j = 0; j < 5; j++) P.foliole(tex, pts[4], polar(az + j*1.25, 1), L*.62, L*.5, {lift:.75, arch:.9});
    blooms.push([pts, .99, az, f]); blooms.push([pts, .84 - .1*r(), az + (r() - .5)*2, f]);
    if(f > .55) blooms.push([pts, .62 - .1*r(), az + (r() - .5)*1.2, f]);
  }
  /* about half the joints are open at a time; the rest carry fat buds */
  blooms.sort((a, b)=>(b[1] > .9) - (a[1] > .9) || b[3] - a[3]).forEach(([pts, t, az, f], i)=>{
    const [q] = P.on(pts, t), top = t > .9, d = polar(az, 1).setY(top ? 1.15 - .6*f : .45).normalize(), e = q.clone().addScaledVector(d, L*(top ? .28 : .75));
    P.tube("scape", [q, e], .012, .01, 3);
    if(r() < (o.cover ?? .62)) P.head("hibiscus", e, d, fs*(.85 + .25*r()), {});
    else P.spindle("flower", "flower:core", e, d, fs*.1, fs*.34, {profile:[[0, .6], [.3, 1], [.7, .8], [1, .1]]});
  });
}

/* ---------- Japanese anemone ---------- */
export function anemone(P, p, o){
  const H = P.H, R = P.R, r = P.rnd, h = H*(o.mound ?? .52), fs = o.flowerSize ?? .2;
  P.nrm = q=>V(q.x, h*.4 + q.y*.3, q.z).normalize(); P.ao = q=>clamp(.16 + .9*Math.pow(Math.hypot(q.x/R, q.y/h), 1.8), .16, 1);
  ternate(P, {tex:"leaf:one-maple", h, n:count(26 + R*R*26, 30, 66), leaf:clamp(R*.5, .3, .55), L:clamp(H*.13, .2, .32), W:clamp(H*.11, .17, .27)});
  const n = count(7 + R*R*6, 7, 18);
  for(let i = 0; i < n; i++){
    const az = i*GOLD + r()*.5, f = Math.sqrt((i + .5)/n), pts = P.shoot(az, R*.18*f, R*.74*f, H*(.86 - .12*f - .1*r()), .012, .35, "scape");
    for(let k = 0; k < 5; k++){
      const [q] = P.on(pts, k < 3 ? 1 : .74), la = az + k*2.1 + r()*.6, e = q.clone().add(polar(la, H*(.06 + .06*r()), H*(k < 3 ? .1 : .13)*(.6 + .6*r())));
      P.tube("scape", [q, e], .007, .005, 3);
      if(k === 2 || k === 4 && i%2){ P.ball("flower", "flower:core", e, fs*.16, .9); continue; }
      const d = polar(la, .6).setY(.8).normalize(), ao = 1, t0 = r()*TAU, s = fs*(.85 + .3*r());
      bowl(P, e, d, s, {n:o.double ? 8 : 6, wide:o.double ? .6 : .78, lift:.3, droop:.35, turn:t0, ao, segs:2});
      if(o.double) bowl(P, e.clone().addScaledVector(d, s*.04), d, s, {n:8, wide:.55, lift:.6, droop:.4, turn:t0 + .4, ao, segs:2, k:.8});
      P.fan("flower", "flower:eye", e.clone().addScaledVector(d, s*.08), d, s*.19, -.2, {seg:6, ao});
    }
  }
}

/* ---------- foxgloves and lupines ---------- */
/* opt.form "bells": hanging thimbles up a spire over broad leaves
            "peas"   packed pea flowers over leaves like hands */
export function spires(P, p, o){
  const H = P.H, R = P.R, r = P.rnd, peas = o.form === "peas", h = H*(peas ? .5 : .34), len = H*(o.spire ?? (peas ? .42 : .52));
  P.nrm = q=>V(q.x, h*.5 + q.y*.2, q.z).normalize(); P.ao = q=>clamp(.16 + .6*Math.hypot(q.x, q.z)/R + .5*q.y/h, .16, 1);
  if(peas){
    const s = clamp(R*.42, .24, .42);
    surface(u=>Math.sqrt(Math.max(0, 1 - Math.pow(u, 2.2))), R*.92, h, count(44 + R*R*34, 48, 100), r).forEach(({u, az}, i)=>{
      const k = i%4 === 3 ? .7 : 1, at = polar(az, R*.92*Math.sqrt(Math.max(0, 1 - Math.pow(u, 2.2)))*k, Math.max(.06, h*u*k)), nr = V(Math.cos(az)*(1 - u), .5 + u, Math.sin(az)*(1 - u)).add(V(r() - .5, 0, r() - .5).multiplyScalar(.5)).normalize();
      P.tube("stem", [polar(az, R*.08*r()), polar(az, R*.3, at.y*.7), at], .008, .005, 3);
      P.leafWhorl("leaf:whorl-palm", at, nr, s*(.8 + .4*r()), -.15);
    });
  } else {
    const nb = count(26 + R*26, 26, 54), L = clamp(R*.95, .42, .85);
    for(let i = 0; i < nb; i++){ const az = i*GOLD + r()*.4, f = Math.sqrt((i + .5)/nb); P.foliole("leaf:one-cone", polar(az, R*.14*f, .03 + h*.2*(1 - f)), polar(az, 1), L*(.8 + .35*r()), L*.34, {lift:1.25 - .75*f, arch:1.25, segs:4}); }
  }
  const n = count((peas ? 5 : 4) + R*R*(peas ? 7 : 9), peas ? 5 : 5, 14);
  for(let i = 0; i < n; i++){
    const az = i*GOLD + r()*.5, f = Math.sqrt((i + .3)/n), SL = len*(1 - .25*f*r() - .1*r()), pts = P.shoot(az, R*.16*f, R*.58*f, H*(1 - .16*f) - SL, clamp(H*.006, .012, .022), .4, "stem");
    if(!peas) P.clothe(pts, "leaf:one-cone", {n:6, from:.1, to:.95, L:H*.13, W:H*.05, opp:false, az:r()*6, taper:.4});
    const d = P.on(pts, 1)[1].lerp(UP, .7).normalize(), base = pts[4];
    P.tube("scape", [base, base.clone().addScaledVector(d, SL)], .014, .004, 4);
    if(peas){ const fat = clamp(SL*.085, .06, .12); P.spindle("flower", "flower:core", base, d, fat*.5, SL*.96); P.florets(base, d, 64, t=>fat*(1.1 - .8*t*t), fat*1.5, 0, 1, SL, "flower:pea"); continue; }
    const face = polar(az, 1), m = count(SL/.05, 18, 34);
    for(let j = 0; j < m; j++){
      /* open bells low down hang to the lit side; the tip is still in bud */
      const t = (j + .3)/m, bs = clamp(H*.06, .12, .18)*(1.05 - .85*t), side = ring(d, j*GOLD).addScaledVector(face, .55); side.y = 0; side.normalize();
      const q = base.clone().addScaledVector(d, SL*t), ax = side.clone().multiplyScalar(.85).setY(t > .8 ? .2 : -.55).normalize();
      P.spindle("flower", "flower:core", q, ax, bs*.34, bs, {profile:[[0, .35], [.25, .75], [.75, .95], [1, 1.25]], ao:.95});
      if(t < .85) P.fan("flower", "flower:throat", q.clone().addScaledVector(ax, bs*.97), ax, bs*.5, -.1, {seg:6, ao:1});
    }
  }
}

/* ---------- sea holly and globe thistle ---------- */
export function thistle(P, p, o){
  const H = P.H, R = P.R, r = P.rnd, type = o.head || "burr", hs = o.headSize ?? (type === "burr" ? .17 : .15), h = H*.42;
  P.nrm = q=>V(q.x, H*.35, q.z).normalize(); P.ao = q=>clamp(.18 + .5*Math.hypot(q.x, q.z)/R + .5*q.y/H, .18, 1);
  const nb = count(34 + R*30, 36, 70), L = clamp(Math.min(R*1.05, h*1.4), .35, 1.1), tex = type === "burr" ? "leaf:one-thistle" : "leaf:one-cone";
  for(let i = 0; i < nb; i++){ const az = i*GOLD + r()*.4, f = Math.sqrt((i + .5)/nb); P.foliole(tex, polar(az, R*.16*f, .03), polar(az, 1), L*(.75 + .35*r()), L*(type === "burr" ? .42 : .4), {lift:1.35 - .6*f, arch:1.15, segs:4, role:"leaf"}); }
  const n = count(6 + R*R*9, 7, 22), m = type === "burr" ? 3 : 7;
  for(let i = 0; i < n; i++){
    const az = i*GOLD + r()*.5, f = Math.sqrt((i + .4)/n), pts = P.shoot(az, R*.18*f, R*.76*f, H*(type === "burr" ? .78 : .66)*(1 - .16*f - .08*r()), clamp(H*.005, .008, .015), .35);
    P.clothe(pts, tex, {n:8, from:.12, to:.9, L:L*.55, W:L*.26, opp:false, az:r()*6, taper:.5});
    for(let k = 0; k < m; k++){
      /* the stems fork near the top, one head to a fork */
      const [q] = P.on(pts, k ? .58 + .42*k/m : 1), la = az + k*GOLD, e = q.clone().add(polar(la, k ? H*(.05 + .07*r()) : H*.01, H*(k ? .1 + .08*r() : .17)));
      P.tube("stem", [q, e], .007, .005, 3);
      P.head(type, e, V(Math.cos(la)*.3, 1, Math.sin(la)*.3).normalize(), hs*(.8 + .35*r()), {});
    }
  }
}

/* ---------- lavender ---------- */
/* a tufted grey cushion and a fan of bare stalks, a short spike on each */
export function lavender(P, p, o){
  const H = P.H, R = P.R, r = P.rnd, h = H*(o.mound ?? .5), sl = o.spike ?? clamp(H*.13, .16, .32);
  P.nrm = q=>V(q.x, h*.5 + q.y*.4, q.z).normalize(); P.ao = q=>clamp(.25 + .5*Math.hypot(q.x, q.z)/R + .4*q.y/h, .2, 1);
  const shoots = surface(u=>Math.sqrt(Math.max(0, 1 - Math.pow(u, 2.3))), R*.72, h*.8, count(150 + R*R*120, 160, 380), r);
  for(const {u, az} of shoots){
    const q = polar(az, R*.72*Math.sqrt(Math.max(0, 1 - Math.pow(u, 2.3))), Math.max(.03, h*.8*u)), d = V(Math.cos(az)*(1 - u*.8), .7, Math.sin(az)*(1 - u*.8)).normalize(), L = h*(.36 + .14*r());
    P.cross("leaf", "leaf:sprig", q.clone().addScaledVector(d, -L*.45), d.add(V(r() - .5, 0, r() - .5).multiplyScalar(.5)).normalize(), L*.5, L, 2);
  }
  const n = count(46 + R*R*48, 50, 190);
  for(let i = 0; i < n; i++){
    const az = i*GOLD + r()*.4, f = Math.sqrt((i + .5)/n), pts = P.shoot(az, R*.3*f, R*.97*f, (H - sl)*(1 - .32*f*f - .12*r()), .0055, .45, "scape"), d = P.on(pts, 1)[1].lerp(UP, .25).normalize();
    P.floretSpike(pts[4], d, sl*(.75 + .4*r()), clamp(sl*.1, .018, .03), {n:12, tex:"flower:lips", card:2.6});
  }
}

/* ---------- vines ---------- */
/* A vine on its obelisk: four posts that lean together, rungs, and a pillar of
   leaves climbing it and spilling over the top. `w` is the vine's spread.
     opt: leaf   "oval" | "heart" | "round"     head, headSize, headTex, cover */
export function vine(P, p, o){
  const H = P.H, R = P.R, r = P.rnd, ph = H*.94, foot = Math.min(R*.62, .95), kind = o.leaf || "oval", L = o.leafSize ?? .3;
  const at = (s, y)=>polar(s*Math.PI/2 + .4, foot*(1 - .8*y/ph), y);
  for(let s = 0; s < 4; s++) P.tube("wood", [at(s, 0), at(s, ph*.5), at(s, ph)], .045, .035, 4);
  for(let y = H*.14; y < ph*.9; y += .95) for(let s = 0; s < 4; s++) P.tube("wood", [at(s, y), at(s + 1, y)], .02, .02, 4);
  P.ball("wood", "", V(0, ph + .06, 0), .11, 1);
  /* the pillar swells at head height and thins to the ground, lumpy where strands cross */
  const a = r()*TAU, env = (u, az)=>R*(.5 + .42*Math.pow(Math.sin(Math.PI*clamp(u*.72 + .2, 0, 1)), 1.4))*(.86 + .14*Math.sin(az*3 + u*7 + a))*(u > .86 ? Math.sqrt(Math.max(.02, 1 - Math.pow((u - .86)/.14, 2)*.96)) : 1);
  P.nrm = q=>V(q.x, .35 + (q.y/H > .8 ? 2*(q.y/H - .8) : 0), q.z).normalize(); P.ao = q=>clamp(.15 + .8*Math.pow(Math.hypot(q.x, q.z)/env(clamp(q.y/H, 0, 1), Math.atan2(q.z, q.x)), 2), .12, 1);
  const tex = {oval:"leaf:one-oval", heart:"leaf:one-heart", round:"leaf:one-round"}[kind], strands = 15;
  for(let s = 0; s < strands; s++){
    /* strands wind up the posts, leafy pairs all the way */
    const t0 = s/strands*TAU, wind = (s%2 ? 1 : -1)*(1.2 + r()), pts = [];
    for(let k = 0; k <= 9; k++){ const u = k/9*(.84 + .16*r()); pts.push(polar(t0 + wind*u, env(u, t0 + wind*u)*.72, u*H)); }
    P.tube("stem", pts, .012, .005, 3);
  }
  const area = TAU*R*.78*H, n = count(area*5.4/(L*L*.42), 700, 4200);
  for(let i = 0; i < n; i++){
    const u = (i + .5)/n, az = i*GOLD + r()*.4, k = i%3 ? 1 : .8, q = polar(az, env(u, az)*k*(.94 + .1*r()), Math.max(.1, u*H*.985)), out = polar(az + (r() - .5)*1.7, 1);
    P.foliole(tex, q, out, L*(.8 + .4*r()), L*(kind === "oval" ? .55 : .8), {lift:.35 + .5*(r() - .5), arch:1.2, segs:2, roll:1});
  }
  /* loose ends feel for something to climb */
  for(let i = 0; i < 9; i++){ const az = i*GOLD, u = .55 + .42*r(), q = polar(az, env(u, az)*.9, u*H), e = q.clone().add(polar(az + r() - .5, R*.2, H*.03 + .2*r())); if(e.y > H) e.y = H; P.tube("stem", [q, e], .009, .004, 3); for(const t of [.4, .7, 1]) P.foliole(tex, q.clone().lerp(e, t), polar(az + (t - .7)*5, 1), L*.7, L*.45, {segs:2}); }
  if(p.flower == null) return;
  const hs = o.headSize ?? .25, hn = count(area*(o.cover ?? .2)/(hs*hs*.8), 24, 900), from = o.from ?? .25;
  for(let i = 0; i < hn; i++){
    const u = from + (1 - from)*Math.pow((i + .5)/hn, .85), az = 1 + i*GOLD + r()*.3, d = polar(az, 1).setY(.45 + (u > .9 ? 1.2 : 0)).add(V(r() - .5, r() - .5, r() - .5).multiplyScalar(.6)).normalize();
    P.head(o.head || "single", polar(az, env(u, az)*1.04 + .03, u*H*.985).addScaledVector(d, .04), d, hs*(.8 + .4*r()), {tex:o.headTex, droop:o.headDroop});
  }
}
