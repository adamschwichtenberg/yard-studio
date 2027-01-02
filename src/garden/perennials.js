/* ============================================================ perennials
   Hostas, daylilies, grasses, mats, cushions and the smaller border plants,
   built from single leaves and single flowers. Each function takes the plant
   under construction (Plant in models.js), its catalogue entry and its `opt`. */
import { V, UP, GOLD, TAU, clamp, lerp, perp, polar } from "./plantMath.js";
import { surface } from "./shrubs.js";

const count = (v, lo, hi)=>clamp(Math.round(v), lo, hi);

/* A broad leaf with a fold along its midrib and a curve along its length:
   three vertices across, `segs` along. `dir` is where the blade leaves its
   stalk (any angle), `bend` how far it has tipped over by its point (rad). */
export function blade(P, tex, at, dir, L, W, {bend = .8, fold = .22, segs = 4, roll = 0, own = .55, ao, role = "leaf"} = {}){
  const B = P.buf(role, tex), rnd = P.rnd(), i0 = B.count;
  const flat = V(dir.x, 0, dir.z); if(flat.lengthSq() < 1e-5) flat.set(1, 0, 0); flat.normalize();
  const side = V(-flat.z, 0, flat.x).applyAxisAngle(dir, roll);
  let q = at.clone(), e = Math.asin(clamp(dir.y, -.99, .99));
  for(let j = 0; j <= segs; j++){
    const T = flat.clone().multiplyScalar(Math.cos(e)).addScaledVector(UP, Math.sin(e)), N = V().crossVectors(side, T).normalize();
    if(N.dot(UP) < 0 && e < 1.2 && e > -1.4) N.negate();
    for(const sg of [-1, 0, 1]){
      const c = q.clone().addScaledVector(side, sg*W/2).addScaledVector(N, sg ? W*fold*.5 : 0);
      if(c.y < .012) c.y = .012;
      const n = P.nrm(c).multiplyScalar(1 - own).addScaledVector(N, own).addScaledVector(side, -sg*fold*own).normalize();
      B.vert(c, n, .5 + sg*.5, j/segs, rnd, ao ?? P.ao(c));
    }
    q = q.clone().addScaledVector(T, L/segs); e -= bend/segs;
  }
  for(let j = 0; j < segs; j++) for(let i = 0; i < 2; i++){ const a = i0 + j*3 + i; B.idx.push(a, a + 1, a + 4, a, a + 4, a + 3); }
}
/* A long leaf that narrows to its point in the mesh itself, so it keeps its
   colour and edge when seen from across the yard. */
export function ribbon(P, pts, side, width, {tex = "leaf:ribbon", own = .45, role = "leaf", ao} = {}){
  const B = P.buf(role, tex), rnd = P.rnd(), i0 = B.count, n = pts.length - 1;
  for(let i = 0; i <= n; i++){
    const t = i/n, T = V().subVectors(pts[Math.min(n, i + 1)], pts[Math.max(0, i - 1)]).normalize(), N = V().crossVectors(T, side).normalize();
    if(N.y < 0) N.negate();
    const w = width*(t < .35 ? lerp(.72, 1, t/.35) : Math.max(.1, Math.pow((1 - t)/.65, .7)))*.5;
    for(const sg of [-1, 1]){
      const q = pts[i].clone().addScaledVector(side, sg*w);
      B.vert(q, P.nrm(q).multiplyScalar(1 - own).addScaledVector(N, own).addScaledVector(side, -sg*.15).normalize(), sg < 0 ? 0 : 1, t, rnd, ao ?? P.ao(q));
    }
  }
  for(let i = 0; i < n; i++){ const k = i0 + i*2; B.idx.push(k, k + 1, k + 3, k, k + 3, k + 2); }
}
/* long narrow leaves from the crown, each its own ribbon.
     h, reach   how high the clump stands and how far it spreads
     arch       0 upright … 1 tips back down to the ground */
export function straps(P, {tex, n, h, reach, arch, width, ring = .2, segs = 5, bow = .48, y0 = 0, at = null, role, vary = .35}){
  const r = P.rnd;
  for(let i = 0; i < n; i++){
    const az = i*GOLD + (r() - .5)*.7, f = Math.sqrt((i + .5)/n), out = polar(az, 1), k = 1 - vary*r();
    const top = h*k*(1 - .25*f*arch), far = reach*(.2 + .8*f)*(.75 + .35*r()), down = clamp(arch*(.25 + .75*f)*(.55 + .6*r()), 0, 1);
    const a = polar(az + r(), ring*Math.sqrt(r()), y0), b = polar(az, far, Math.max(.02, y0 + top*(1 - down)));
    const m = polar(az, lerp(ring*.6, far, bow), y0 + top*(1 + .75*down));
    if(at) for(const q of [a, b, m]){ q.x += at.x; q.z += at.z; }
    ribbon(P, P.bez(a, m, b, segs), V(-out.z, 0, out.x).applyAxisAngle(UP, (r() - .5)*1.3).applyAxisAngle(out, (r() - .5)*.8), width*(.75 + .5*r()), {tex, role});
  }
}

/* ---------- hosta ---------- */
/* leaf: length of a blade in feet; wide: width / length; stand: how upright the leaves are held */
export function hosta(P, p, o){
  const H = P.H, R = P.R, r = P.rnd, mh = H*(o.mound ?? .62), L = o.leaf ?? clamp(R*.42, .28, .9), W = L*(o.wide ?? .68);
  P.nrm = q=>V(q.x, mh*.25 + q.y*.35, q.z).normalize();
  P.ao = q=>{ const k = Math.hypot(q.x/R, q.y/mh); return clamp(.1 + .95*Math.pow(k, 2.2), .1, 1); };
  const tex = o.leafTex || "leaf:hosta-blade" + (o.variegation ? "+"+o.variegation : ""), bend = o.bend ?? .9;
  /* blades lie over one another like shingles: each tip rests on the outline of
     the mound and the blade runs back up the slope to its stalk */
  const dome = u=>Math.sqrt(Math.max(0, 1 - Math.pow(u, 2.4))), n = count(2.9*Math.PI*R*(R*.8 + mh)/(L*W), 34, 200);
  surface(dome, R, mh, n, r).forEach(({u, az}, i)=>{
    const s = (.78 + .36*r())*(i%6 === 5 ? .8 : 1), B = (bend*(.75 + .5*r())), out = polar(az + (r() - .5)*.5, 1);
    const slope = (dome(Math.min(1, u + .04)) - dome(Math.max(0, u - .04)))*R, down = Math.atan2(mh*.08, Math.max(.001, -slope)), mid = -clamp(down*.5, .1, .74) + (o.stand ?? 0) + (r() - .5)*.3;
    const tip = polar(az, R*dome(u)*(.94 + .1*r()), mh*u), at = tip.clone().addScaledVector(out, -Math.cos(mid)*L*s*.95); at.y = Math.max(mh*.16, tip.y - Math.sin(mid)*L*s*.95);
    const e = mid + B*.45, dir = V(out.x*Math.cos(e), Math.sin(e), out.z*Math.cos(e));
    const root = polar(az, R*.08*r()); P.tube("stem", P.bez(root, root.clone().lerp(at, .45).setY(at.y*.75), at, 2), L*.024, L*.018, 3);
    blade(P, tex, at, dir, L*s, W*s, {bend:B, fold:o.fold ?? .26, roll:(r() - .5)*.5});
  });
  if(p.flower == null) return;
  if(o.wand === "forget"){
    /* brunnera: thin branching stems with a haze of forget-me-nots over the leaves */
    const nw = count(6 + R*R*7, 7, 18);
    for(let i = 0; i < nw; i++){
      const az = i*GOLD + r(), f = Math.sqrt((i + .5)/nw), pts = P.shoot(az, R*.08, R*.8*f, H*(.96 - .2*f*r()), .006, .35, "scape");
      for(let k = 0; k < 5; k++){ const [q] = P.on(pts, .72 + .07*k), d = polar(az + k*GOLD, .7).setY(.8).normalize(), s = .24*(.8 + .4*r()); P.card("flower", "flower:forget", q, d, V(-d.z, .5, d.x), s, s, {normal:UP, ao:1}); }
    }
    return;
  }
  const m = count(3 + R*2.6, 3, 9);
  for(let i = 0; i < m; i++){
    /* leaning scapes, bells hanging to all sides of the top third */
    const az = i*GOLD + r(), f = Math.sqrt((i + .5)/m), pts = P.shoot(az, R*.08, R*.55*f, H*(1 - .16*r()), clamp(H*.0045, .006, .014), .3, "scape");
    const k = count(9 + H*2, 9, 18), fs = clamp(H*.065, .085, .17);
    for(let j = 0; j < k; j++){
      const t = lerp(.66, .99, (j + .5)/k), [q] = P.on(pts, t), d = polar(j*GOLD + az, 1), low = 1 - j/k;
      const ax = d.clone().setY(low > .25 ? -.55 : .5).normalize(), s = fs*(low > .25 ? 1 : .6);
      P.strip("flower", "flower:bell", [q, q.clone().addScaledVector(ax, s)], V(-d.z, 0, d.x), UP, s*.62, {cup:0, own:.2, ao:1});
      P.strip("flower", "flower:bell", [q, q.clone().addScaledVector(ax, s)], V().crossVectors(ax, V(-d.z, 0, d.x)), d, s*.62, {cup:0, own:.2, ao:1});
    }
  }
}

/* ---------- daylilies and lilies ---------- */
/* six tepals, three wide over three narrow, flaring from a throat; a few stamens */
export function lilyFlower(P, c, axis, size, {recurve = .9, lift = 1.02, tex = "petal:lily", wide = .62, back = .16} = {}){
  const rnd = P.rnd(), turn = P.rnd()*TAU, ao = 1, L = size*.56, b = c.clone().addScaledVector(axis, -size*back);
  P.petals(tex, b, axis, {n:3, r0:size*.03, len:L*1.06, w:L*wide*.82, lift, droop:recurve, cup:.3, rnd, turn:turn + Math.PI/3, ao, jitter:.06, segs:4, own:.25, up:.75});
  P.petals(tex, b.clone().addScaledVector(axis, size*.012), axis, {n:3, r0:size*.03, len:L, w:L*wide*1.25, lift:lift + .05, droop:recurve, cup:.35, rnd, turn, ao, jitter:.06, segs:4, own:.25, up:.75});
  const a = perp(axis);
  for(let i = 0; i < 5; i++){
    const d = a.clone().applyAxisAngle(axis, i*TAU/5 + turn), e = b.clone().addScaledVector(axis, size*.38).addScaledVector(d, size*.09);
    P.strip("flower", "petal:stamen", [b, e], V().crossVectors(axis, d), axis, size*.035, {rnd, ao, own:.2, cup:0});
  }
}
const bud = (P, at, dir, L)=>P.spindle("flower", "flower:core", at, dir, L*.16, L, {profile:[[0, .5], [.35, 1], [.75, .7], [1, .1]], ao:.9});
export function daylily(P, p, o){
  const H = P.H, R = P.R, r = P.rnd, fh = o.foliage ?? (H > 1.6 ? .68 : .8), fs = o.flowerSize ?? clamp(.13 + H*.11, .24, .46);
  P.nrm = q=>V(q.x, H*.3, q.z).normalize();
  P.ao = q=>clamp(.15 + .5*Math.hypot(q.x, q.z)/R + .6*q.y/(H*fh), .15, 1);
  straps(P, {n:count(90 + R*70, 110, 220), h:H*fh, reach:R*1.02, arch:.85, width:clamp(H*.036, .05, .085), ring:R*.3, segs:6});
  const n = count(8 + R*R*9, 12, 22);
  for(let i = 0; i < n; i++){
    const az = i*GOLD + r()*.8, f = Math.sqrt((i + .5)/n), pts = P.shoot(az, R*.22*f, R*.72*f, H*(.97 - .2*f*r() - .1*r()) - fs*.25, clamp(H*.006, .007, .014), .35, "scape");
    /* the scape forks at the top: an open flower or two, and buds for the days to come */
    const top = pts[4], k = 3 + (r() > .5 ? 1 : 0), open = i%2 ? 1 : 2;
    for(let j = 0; j < k; j++){
      const la = az + (j - (k - 1)/2)*1.5 + r()*.6, d = polar(la, .75).setY(j < open ? .6 : .95).normalize(), e = top.clone().addScaledVector(d, fs*(j < open ? .3 : .18 + .2*r()));
      P.tube("scape", [top, e], .006, .005, 3);
      if(j < open) lilyFlower(P, e.clone().addScaledVector(d, fs*.2), d, fs*(.9 + .2*r()), {});
      else bud(P, e, d, fs*(.28 + .22*r()));
    }
  }
}
/* lilies in a border clump: leafy stems, each topped by a loose, outward-facing truss */
export function lilyTruss(P, top, dir, az, size, {n, recurve, lift, wide}){
  const r = P.rnd;
  for(let j = 0; j < n; j++){
    const la = az + j*TAU/n + r()*.5, low = j/Math.max(1, n), at = top.clone().addScaledVector(dir, -size*.55*low);
    const d = polar(la, 1).setY(lift > 1 ? .9 - .3*low : .35 - .35*low).normalize(), e = at.clone().addScaledVector(d, size*(.5 + .2*r()));
    P.tube("stem", [at, e], .009, .007, 3);
    if(j === n - 1 && n > 3) bud(P, e, d, size*.5); else lilyFlower(P, e.clone().addScaledVector(d, size*.15), d, size*(.9 + .2*r()), {recurve, wide, tex:"petal:lily-edge"});
  }
}

/* ---------- grasses ---------- */
/* A plume: side sprays all round a stalk, longest low down. `spread` is how far
   they stand off it (rad), `nod` bows the whole plume outward. */
export function plume(P, pts, len, {n = 16, reach = .2, spread = .5, tex = "flower:spray", wide = .34, nod = 0, taper = .75, layers = 1, sag = 0}){
  const r = P.rnd, tip = pts[pts.length - 1], [, d0] = P.on(pts, 1), flat = V(d0.x, 0, d0.z); if(flat.lengthSq() < 1e-4) flat.copy(polar(r()*TAU, 1)); flat.normalize();
  const axis = P.bez(tip, tip.clone().addScaledVector(d0, len*.5), tip.clone().addScaledVector(d0, len*(1 - nod*.35)).addScaledVector(flat, len*nod*.55).addScaledVector(UP, -len*nod*.25), 4), rnd = r();
  P.tube("scape", axis, .005, .003, 3);
  for(let i = 0; i < n; i++){
    const t = (i + .3)/n, [q, d] = P.on(axis, t), sd = perp(d).applyAxisAngle(d, i*GOLD + rnd*6), L = len*reach*(1 - taper*t)*(.8 + .4*r());
    const s = spread*(1 - .35*t), dir = d.clone().multiplyScalar(Math.cos(s)).addScaledVector(sd, Math.sin(s)).normalize(), e = q.clone().addScaledVector(dir, L), m = q.clone().lerp(e, .5);
    e.y -= L*sag; m.y += L*sag*.15;
    for(let k = 0; k < layers; k++) P.strip("flower", tex, sag ? [q, m, e] : [q, e], V().crossVectors(d, sd).applyAxisAngle(dir, k*1.57).normalize(), sd, L*wide, {cup:0, own:.25, rnd, ao:1});
  }
  P.strip("flower", tex, [P.on(axis, .9)[0], axis[4].clone().addScaledVector(d0, len*.06)], perp(d0), UP, len*reach*wide*.8, {cup:0, own:.2, rnd, ao:1});
}
/* form: "reed" (feather reed grass)  "panic" (switchgrass)  "stem" (little bluestem)
         "fan" (maiden grass)  "sweep" (hakone)  "tuft" (fescue)
         "fox" (fountain grass: soft foxtails nodding out of an arching mound) */
export function grass(P, p, o){
  const H = P.H, R = P.R, r = P.rnd, form = o.form || "reed", fh = H*(o.foliage ?? .62), tex = "leaf:ribbon" + (o.stripe ? "+stripe" : "");
  P.nrm = q=>V(q.x, R*.55, q.z).normalize();
  P.ao = q=>clamp(.16 + .42*Math.hypot(q.x, q.z)/R + .6*q.y/fh, .16, 1);
  const K = {reed:{n:280, reach:1.1, arch:.62, w:.036, ring:.34}, panic:{n:300, reach:1, arch:.34, w:.036, ring:.36}, stem:{n:320, reach:.95, arch:.22, w:.024, ring:.36},
    fan:{n:360, reach:1.12, arch:.85, w:.04, ring:.26}, sweep:{n:340, reach:1.08, arch:1.05, w:.045, ring:.34}, tuft:{n:460, reach:1.08, arch:.66, w:.012, ring:.18}, fox:{n:460, reach:1.12, arch:.72, w:.046, ring:.17, bow:.6}}[form];
  straps(P, {tex, n:count(K.n*(.7 + R*.22), 200, 520), h:fh*1.06, reach:R*K.reach, arch:K.arch, bow:K.bow, width:K.w*clamp(.75 + H*.06, .8, 1.15), ring:R*K.ring, segs:form === "tuft" ? 3 : 5, vary:form === "tuft" ? .25 : .45});
  if(p.flower == null) return;
  const S = {reed:[26, 9], panic:[22, 8], stem:[34, 10], fan:[14, 4], tuft:[24, 0], fox:[32, 8]}[form] || [14, 4], n = count(S[0] + R*R*S[1], 10, 44), pl = H*(o.plume ?? .3);
  for(let i = 0; i < n; i++){
    const az = i*GOLD + r()*.5, f = Math.sqrt((i + .5)/n), lean = {reed:.5, panic:.85, stem:.75, fan:.72, tuft:.95, fox:.8}[form] ?? .6;
    const pts = P.shoot(az, R*.28*f, R*lean*f, (H - pl*.95)*(1 - .13*r() - (form === "reed" ? .03 : .12)*f), clamp(H*.0016, .003, .008), .35, "scape");
    const len = pl*(.85 + .25*r());
    if(form === "fox") plume(P, pts, len, {n:46, reach:.115, spread:.66, tex:"flower:spray", wide:.3, taper:.35, nod:.25 + .6*f, layers:2});
    else if(form === "panic") plume(P, pts, len, {n:10, reach:.62, spread:.8, tex:"flower:haze", wide:.8, taper:.6});
    else if(form === "fan") plume(P, pts, len, {n:13, reach:.85, spread:.42, tex:"flower:finger", wide:.13, nod:.35, taper:.15, sag:.18});
    else if(form === "stem"){ for(let k = 0; k < 7; k++){ const [q, d] = P.on(pts, .5 + .5*k/7), sd = polar(az + k*GOLD, 1), dir = d.clone().addScaledVector(sd, .35).normalize(); P.strip("flower", "flower:finger", [q, q.clone().addScaledVector(dir, H*.085)], V(-sd.z, 0, sd.x), sd, .03, {cup:0, own:.2, ao:1}); } plume(P, pts, len*.6, {n:6, reach:.5, spread:.3, tex:"flower:finger", wide:.16}); }
    else plume(P, pts, len, {n:form === "tuft" ? 12 : 15, reach:.26, spread:form === "tuft" ? .25 : .36, wide:.42, taper:.6, nod:form === "tuft" ? .12 : .1});
  }
}
