/* ============================================================ shrubs
   Leafy shrubs, grown from the ground up. Every shoot tip on the outline of
   the plant is joined back to the crown by a branch of its own: shoot, limb,
   stem. In leaf each tip ends in a whorl, the way a shrub's surface really
   looks, with loose leaves behind it; in winter the same branching stands bare.

     outline  radius (share of the half-spread) at height fraction u
     tip      {size, n}: width of a leaf whorl in feet and how many
     whorl, leaf   textures for the whorl and for the single leaves behind it
     wide     width / length of a single leaf
     loose    single leaves behind each whorl
     stems    main stems; `straight` 0 spreading crown … 1 canes straight up
     billow   how far each limb's foliage swells out of the outline
     weep     how far the shoots hang over
     core     size of the dark inner mass, 0 for an open shrub
     trunk    ft of bare trunk under the head
     heads    {type, n, size, from, …}: blooms on that many of the tips, those
              higher than `from` */
import { V, UP, GOLD, TAU, clamp, lerp, perp, polar } from "./plantMath.js";

/* n points spread evenly over the surface of the outline: [u, azimuth] */
export function surface(outline, R, ch, n, r){
  const K = 60, cum = [0];
  for(let i = 1; i <= K; i++){
    const a = outline((i - 1)/K)*R, b = outline(i/K)*R;
    cum.push(cum[i - 1] + (a + b)/2*Math.hypot(b - a, ch/K));
  }
  const at = [], top = outline(1)*R;                   // a flat top is surface too
  const all = cum[K] + top*top/2;
  for(let i = 0; i < n; i++){
    const w = (i + .5)/n*all;
    let k = 1; while(k < K && cum[k] < w) k++;
    const u = w > cum[K] ? 1 : (k - 1 + clamp((w - cum[k - 1])/Math.max(1e-6, cum[k] - cum[k - 1]), 0, 1))/K;
    at.push({u, az:i*GOLD + r()*.35, k:w > cum[K] ? Math.sqrt((all - w)*2)/Math.max(.01, top) : 1});
  }
  return at;
}

export function branched(P, {outline, tip, whorl, leaf, wide = .5, loose = 2, stems = {}, billow = .1, weep = 0, core = .52, trunk = 0, heads, inner = .5, droop = .5, thick}){
  const r = P.rnd, H = P.H, R = P.R, y0 = trunk, ch = Math.max(.3, H - y0), wood = trunk ? "wood" : "stem";
  const straight = stems.straight ?? .3, sr = thick ?? clamp(H*.0075, .012, .05);
  const cm = y0 + ch*.4, env = u=>R*outline(clamp(u, 0, 1));
  P.nrm = q=>V(q.x, (q.y - cm)*(R/ch)*.9 + R*.4, q.z).normalize();
  P.ao = q=>{ const u = (q.y - y0)/ch; return clamp(.06 + .8*Math.pow(Math.hypot(q.x, q.z)/Math.max(.15, env(u)), 1.7) + .28*Math.pow(clamp(u, 0, 1), 1.5), .08, 1); };
  const facing = (u, az)=>{
    const e = .04, du = (env(Math.min(1, u + e)) - env(Math.max(0, u - e)))/((Math.min(1, u + e) - Math.max(0, u - e))*ch);
    return V(Math.cos(az), clamp(-du, -.6, 6), Math.sin(az)).normalize();
  };

  /* main stems, limbs off them, and a shoot for every tip */
  const ns = stems.n ?? clamp(Math.round(5 + R*1.5), 5, 12), nl = stems.limbs ?? clamp(Math.round(tip.n/9), 14, 70);
  const mains = surface(outline, R, ch, ns, r).map(({u, az})=>{
    const top = polar(az, env(Math.max(.25, u))*lerp(.5, .78, straight), y0 + ch*lerp(.42, .86, straight)*lerp(.75, 1, u));
    const a = polar(az, trunk ? .02 : Math.min(R*.16, .35)*(.3 + r())*(1 + straight), trunk ? y0 - .05 : 0);
    const m = a.clone().lerp(top, .5); m.x *= lerp(.75, .8, straight); m.z *= lerp(.75, .8, straight); m.y += ch*.06;
    const pts = P.bez(a, m, top, 5);
    P.tube(wood, pts, sr*1.3, sr*.6, 4);
    return {pts, az};
  });
  if(trunk) P.tube("wood", [V(0, 0, 0), V(.03, trunk*.5, .02), V(0, trunk + ch*.1, 0)], Math.max(.07, H*.016), Math.max(.06, H*.012), 7);
  /* join q to the closest line, somewhere lower than q itself */
  const join = (lines, q, back)=>{
    let best = null, bd = 1e9;
    for(const L of lines) for(let k = 1; k <= 5; k++){
      const w = L.pts[Math.min(k, L.pts.length - 1)], rise = q.y - w.y;
      const d = w.distanceTo(q) + (rise < back ? (back - rise)*3 : 0);
      if(d < bd){ bd = d; best = w; }
    }
    return best;
  };
  const limbs = surface(outline, R, ch, nl, r).map(({u, az, k})=>{
    const q = polar(az, env(u)*k*.74, Math.max(.04, y0 + ch*u*lerp(.8, .9, u))), f = join(mains, q, ch*.08);
    const m = f.clone().lerp(q, .5).addScaledVector(UP, f.distanceTo(q)*.1);
    const pts = P.bez(f, m, q, 3);
    P.tube(wood, pts, sr*.6, sr*.32, 3);
    return {pts, q, u, az, skin:polar(az, env(u)*k, y0 + ch*u), grow:.9 + .15*r()};
  });
  const tips = surface(outline, R, ch, tip.n, r).map(({u, az, k}, i)=>{
    const out = facing(u, az);
    let q = polar(az, env(u)*k, y0 + ch*u), L = limbs[0], bd = 1e9;
    for(const l of limbs){ const d = l.skin.distanceTo(q); if(d < bd){ bd = d; L = l; } }
    /* foliage swells round the end of each limb and dips between them */
    const gap = Math.sqrt(2*R*(R + 1.7*ch)/nl)*.75, s = 1 + billow*(.6 - 1.7*Math.min(1, Math.pow(bd/Math.max(.1, gap*1.25), 2)));
    q.set(q.x*s*L.grow*(.95 + .08*r()), y0 + (q.y - y0)*lerp(1, s, .8)*(.965 + .05*r()), q.z*s*L.grow*(.95 + .08*r()));
    const far = Math.hypot(q.x, q.z); if(far > R*1.04){ q.x *= R*1.04/far; q.z *= R*1.04/far; }
    q.y = clamp(q.y, Math.max(y0 + .03, tip.size*.18), H);
    const f = join([L], q, tip.size*.2), len = f.distanceTo(q);
    const dir = out.clone().multiplyScalar(.6).addScaledVector(UP, .6 - weep).normalize();
    const m = f.clone().lerp(q, .55).addScaledVector(UP, len*(.12 + weep*.35));
    const pts = P.bez(f, m, q, 2);
    P.tube(wood, [pts[0], pts[2]], sr*.22, sr*.1, 3);
    return {pts, q, dir, out, u, i};
  });

  if(core) P.lathe("mass", Array.from({length:9}, (_, i)=>{ const u = .04 + .9*i/8; return [y0 + ch*(.03 + u*core*1.12), i === 8 ? .01 : env(u)*core]; }), 10);

  /* a whorl: a shallow cone of leaves seen end-on, its edge curling back */
  const disc = (c, axis, s)=>{ P.leafWhorl(whorl, c, axis, s/2, droop); };
  for(const t of tips){
    const s = tip.size*(.72 + .56*r());
    const face = t.dir.clone().add(V(r() - .5, (r() - .5)*.8, r() - .5).multiplyScalar(1.15)).normalize();
    disc(t.q, face, s);
    for(let j = 0; j < loose; j++){
      const [q, d] = P.on(t.pts, 1 - .5*(j + r())/loose), sd = perp(d).applyAxisAngle(d, j*2.4 + r()*TAU);
      const o = sd.addScaledVector(t.out, .5); o.y *= .3; o.y = 0;
      if(o.lengthSq() < .01) o.copy(polar(r()*TAU, 1));
      const L = s*.66*(.8 + .4*r());
      P.foliole(leaf, q, o.normalize(), L, L*wide, {lift:.5 - weep + .5*(r() - .5), arch:.8, segs:tip.size > .5 ? 2 : 1, roll:1});
    }
  }
  /* whorls inside, on the limbs, so a gap shows leaves and not daylight */
  const ni = Math.round(tip.n*inner);
  for(let i = 0; i < ni; i++){
    const t = tips[Math.floor((i + r())*tips.length/ni)%tips.length], q = t.q.clone();
    const k = .6 + .26*r(); q.x *= k; q.z *= k; q.y = y0 + (q.y - y0)*lerp(k, 1, .25);
    disc(q, t.dir.clone().add(V(r() - .5, r() - .5, r() - .5)).normalize(), tip.size*1.15);
  }

  if(heads){
    const able = tips.filter(t=>t.u > (heads.from ?? .35)).map(t=>[r(), t]).sort((a, b)=>a[0] - b[0]).map(e=>e[1]), n = Math.min(heads.n, able.length);
    for(let i = 0; i < n; i++){
      const t = able[i], dir = t.dir.clone().lerp(heads.hang ? V(t.out.x*.5, -1, t.out.z*.5).normalize() : UP, heads.hang ?? heads.up ?? .4).normalize();
      const q = t.q.clone().addScaledVector(t.out, tip.size*(heads.lift ?? .12)).addScaledVector(heads.hang ? UP : dir, heads.hang ? 0 : tip.size*.06);
      P.head(heads.type, q, dir, heads.size*(.8 + .4*r()), heads);
    }
  }
  return tips;
}

/* Shrubs of big cut leaves: sumac, elderberry, false spirea. Each shoot ends in
   a spray of fronds that rise, arch over and hang at the tips.
     n, per   shoots, and fronds on each     L   length of a frond (ft)
     floor    height fraction below which the stems are bare */
export function branchedFronds(P, {outline, n, L, per, tex, wide, weep, floor = 0, stems, thick, heads}){
  const r = P.rnd, H = P.H, R = P.R, y0 = H*floor, ch = H - y0, env = u=>R*outline(clamp(u, 0, 1)), reach = L*.55;
  P.nrm = q=>V(q.x, (q.y - y0 - ch*.35)*(R/ch) + R*.5, q.z).normalize();
  P.ao = q=>{ const u = clamp((q.y - y0)/ch, 0, 1); return clamp(.1 + .55*Math.pow(Math.hypot(q.x, q.z)/Math.max(.2, env(u)), 1.5) + .45*u*u, .1, 1); };
  const mains = surface(outline, R, ch, stems, r).map(({u, az})=>{
    const top = polar(az, env(Math.max(.3, u))*.5, y0 + ch*lerp(.35, .72, u)), a = polar(az, Math.min(R*.12, .4)*r());
    const m = a.clone().lerp(top, .5); m.x *= .7; m.z *= .7;
    const pts = P.bez(a, m, top, 5); P.tube("stem", pts, thick*1.3, thick*.7, 5); return pts;
  });
  surface(outline, R, ch, n, r).forEach(({u, az, k}, i)=>{
    /* three shoots in four reach the outline, the rest fill the inside */
    const deep = i%4 === 3 ? .62 : 1, e = Math.max(.05, env(u)*k*deep - reach*.75), q = polar(az, e*(.9 + .15*r()), y0 + ch*u*deep*(.9 + .08*r()) - L*.1 + (1 - deep)*ch*.2);
    q.y = clamp(q.y, L*.3, H - L*.25);
    let f = mains[0][2], bd = 1e9;
    for(const m of mains) for(let j = 1; j < 6; j++){ const d = m[j].distanceTo(q) + Math.max(0, m[j].y - q.y + .1*H)*3; if(d < bd){ bd = d; f = m[j]; } }
    const mid = f.clone().lerp(q, .55).addScaledVector(UP, -f.distanceTo(q)*.08), pts = P.bez(f, mid, q, 4);
    P.tube("stem", pts, thick*.55, thick*.3, 4);
    const t0 = r()*TAU;
    for(let j = 0; j < per; j++){
      const th = t0 + j*TAU/per + (r() - .5)*.5, back = j%2 ? 1 : .9, out = polar(th, 1).addScaledVector(polar(az, 1), .3); out.y = 0; out.normalize();
      const at = P.on(pts, back)[0], s = L*(.8 + .35*r());
      P.foliole(tex, at, out, s, s*wide, {lift:.75 + .35*(r() - .5), arch:1.15 + weep*(.5 + .5*r()), segs:4, roll:.5, cup:.12, own:.6});
    }
    if(heads && u > .3 && deep === 1 && r() < heads.share*1.4){
      const dir = V(Math.cos(az)*.4, 1, Math.sin(az)*.4).normalize(), top = q.clone().addScaledVector(dir, L*.5);
      P.tube("scape", [q, top], thick*.25, thick*.18, 3);
      P.head(heads.type, top, dir, heads.size*(.8 + .35*r()), heads);
    }
  });
}
