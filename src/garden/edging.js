/* ============================================================ bed edging
   What runs round the edge of a planting bed or a tree's mulch ring. The
   plan stores only the choice, on the bed or the tree:

     edging:{style, color, form, vary, sizeVary, length, depth, height, courses}

   Lengths are feet; anything missing takes the style's default, and no
   `edging` at all is the plain natural edge. `EDGINGS` lists the styles and
   which of those settings each one has; the inspector is drawn from it.

   Two kinds of edge are built here:
     swept   one profile run along the outline (spade cut, concrete, metal)
     laid    separate pieces set end to end (stone, brick, block). Every
             piece is its own shape with its own colour, so none repeats.

   Slopes. The yard is flat today, but nothing here assumes it. Every height
   comes from `ground(x, y)`, the lawn's height in feet at a point in the
   bed's own axes. Swept edges, small pieces and stacked courses follow it;
   a single row of large blocks stays level and steps down. All of them
   reach below grade, so no gap opens on the downhill side. */
import * as THREE from "three";
import { seeded } from "./models.js";
import { edgingTexture } from "./edgingTextures.js";

const IN = 1/12;
const size = (label, min, max, def)=>({label, min:min*IN, max:max*IN, def:def*IN});
const COURSES = {label:"Courses", min:1, max:3, def:1, count:true};

/* stone colours: each piece takes one tone and drifts toward others */
const TONES = {
  buff:     {tones:["#d2bf9b", "#c7b28c", "#dfd0b0", "#bca782", "#cdbb9a", "#b3a894", "#d6bd91", "#c4b59b"], stain:"#a06a34", stains:.4, band:.55},
  cream:    {tones:["#ded3b9", "#d0c3a4", "#e8dfca", "#c4b697", "#d8cdb6", "#cbbfa8"], stain:"#b98d56", stains:.25, band:.4},
  greylime: {tones:["#a5a198", "#918e87", "#b8b4a8", "#7f7d78", "#aaa28f", "#99999a"], stain:"#8d7350", stains:.25, band:.5},
  chilton:  {tones:["#8d737a", "#7a666e", "#a08d87", "#93908b", "#aca69b", "#b08660", "#c1a076", "#74696f", "#bcaa8e", "#9d8583"], stain:"#a4602e", stains:.6, band:1, drift:.75},
  granite:  {tones:["#979592", "#838280", "#aba9a5", "#727070", "#9c958c", "#b5b2ac"], stains:0, band:0},
  pink:     {tones:["#ab8b80", "#9e7a70", "#b79c90", "#8f8682", "#a08478", "#97918d"], stains:0, band:0},
  mixgran:  {tones:["#8e9193", "#696b70", "#ab8b80", "#a4a5a5", "#55575c", "#b3a38d", "#97766a", "#7d8485"], stains:0, band:0},
  field:    {tones:["#968f84", "#75716d", "#ab9683", "#baa68d", "#92796d", "#605f61", "#a5a196", "#9c8778", "#777b74", "#c2b7a2", "#84776a"], stain:"#8e6a42", stains:.25, band:.15, drift:.3},
  fieldgrey:{tones:["#928f89", "#737170", "#a8a59d", "#605f61", "#9b958c", "#82827f", "#b5b1a7"], stain:"#8a7458", stains:.1, band:.1, drift:.3},
  fieldtan: {tones:["#b7a085", "#a48c79", "#c7b698", "#947a62", "#a99b86", "#c0aa86", "#8b7867"], stain:"#96683a", stains:.35, band:.25, drift:.35},
  bluestone:{tones:["#5e6972", "#6c747a", "#535e69", "#77776f", "#66707a", "#6e6a72"], stain:"#80694c", stains:.25, band:.2, drift:.3},
  brownflag:{tones:["#8f7258", "#a48566", "#7a6352", "#9c8d7a", "#86705f", "#b0936e"], stain:"#96582c", stains:.45, band:.35, drift:.4}
};
/* Kinds of rock for boulders and fieldstone: colours, grain, and how each
   breaks. `ball` 1 is water-worn round, 0 a block; `chips` flat faces broken
   off it, `chip` how deep; `ledges` level beds; `lichen` patches on top. */
const ROCKS = {
  granite:  {...TONES.granite, tex:"granite", drift:.3},
  pink:     {tones:["#b5938a", "#a98279", "#c0a196", "#a08b85", "#b49486", "#9b7f77"], tex:"granite", drift:.35},
  limestone:{...TONES.buff, tex:"limestone", ball:.42, chips:7, chip:.3, ledges:.02, beds:3.2},
  sandstone:{tones:["#c4a27a", "#b58d68", "#d0b48e", "#a97b5c", "#c79a70", "#bd9f80"], stain:"#94512f", stains:.6, band:.45, drift:.7, tex:"sand", ball:.5, chips:9, chip:.32, ledges:.012, beds:3.5},
  basalt:   {tones:["#55575b", "#47494e", "#646669", "#3f4145", "#5b5a5a"], stain:"#7a5a44", stains:.3, band:0, drift:.25, tex:"basalt", ball:.55, chips:13, chip:.42, split:.6},
  quartzite:{tones:["#b98a82", "#a8736d", "#c7a096", "#9d6a68", "#c9aea2", "#b07f70"], stain:"#8c4a3c", stains:.35, band:.5, drift:.5, tex:"quartz", ball:.42, chips:12, chip:.4, split:.5},
  river:    {tones:["#a8a196", "#87847e", "#c2b59f", "#6f6e6c", "#b39c86", "#cfc8bb", "#8d7a6c", "#8f9696"], stain:"#94775a", stains:.2, band:.35, drift:.35, tex:"smooth", ball:1, chips:1, chip:.12, split:.35, squat:.76},
  mossy:    {tones:["#8d8a80", "#77756e", "#a09b8e", "#6b6a66", "#948b7c"], stain:"#6f5f45", stains:.4, band:.1, drift:.35, tex:"granite", lichen:1},
  field:    {mix:["granite", "granite", "pink", "limestone", "sandstone", "basalt", "quartzite", "river", "earth"]},
  earth:    {...TONES.field, tex:"granite"},
  fieldgrey:{...TONES.fieldgrey, tex:"granite"},
  fieldtan: {...TONES.fieldtan, tex:"granite"}
};
const VARIETIES = {field:"Mixed, all kinds", granite:"Gray granite", pink:"Pink granite", limestone:"Limestone", sandstone:"Sandstone", basalt:"Basalt, dark and angular",
  quartzite:"Red quartzite", river:"River rock, rounded", mossy:"Weathered, with lichen", fieldgrey:"Gray blend", fieldtan:"Tan blend"};
const BRICKS = {
  red:       {tones:["#a3604a", "#b06c54", "#945341", "#b97a60", "#8a5042", "#a96f5b"]},
  weathered: {tones:["#ab7561", "#9b6452", "#ba9382", "#85584b", "#b58570", "#c5ac9f"], stain:"#cbbdaf", stains:.7, band:0},
  charcoal:  {tones:["#4a4746", "#565250", "#3f3d3d", "#5e5856", "#4d4848"]}
};
const PAVERS = {
  grey:     {tones:["#9d978c", "#8c877d", "#aca599", "#807a70"], drift:.35},
  tan:      {tones:["#b29a78", "#a0886a", "#c0ab8b", "#8f7b62"], drift:.4},
  charcoal: {tones:["#56555a", "#48474a", "#656367", "#75716d"], drift:.35}
};
const named = (set, labels)=>Object.fromEntries(Object.entries(labels).map(([k, label])=>[k, {label, ...set[k]}]));

export const EDGINGS = {
  none:      {label:"Natural edge", group:"Natural"},
  trench:    {label:"Spade-cut edge", group:"Natural"},

  butter:    {label:"Limestone butter sticks", group:"Stone",
    colors:named(TONES, {buff:"Buff", cream:"Cream", greylime:"Gray"}), vary:.5,
    length:size("Block length", 12, 72, 36), depth:size("Block depth", 6, 24, 12), height:size("Height", 4, 18, 8), courses:COURSES},
  limestone: {label:"Tumbled limestone", group:"Stone",
    colors:named(TONES, {buff:"Buff", cream:"Cream", greylime:"Gray"}), vary:.5,
    length:{...size("Stone size", 4, 24, 9), scales:true}, depth:size("Stone depth", 2, 18, 6), height:size("Height", 1.5, 12, 4), courses:COURSES},
  chilton:   {label:"Chilton", group:"Stone",
    colors:named(TONES, {chilton:"Purple, gray and rust"}), vary:.6,
    length:size("Stone length", 4, 24, 9), depth:size("Stone depth", 3, 12, 4), height:size("Height", 2, 10, 4), courses:COURSES},
  cobble:    {label:"Granite cobbles", group:"Stone",
    colors:named(TONES, {granite:"Gray", pink:"Pink", mixgran:"Mixed"}), vary:.4,
    length:size("Cobble length", 3, 12, 5), depth:size("Cobble depth", 3, 10, 5), height:size("Height", 1, 8, 3.5)},
  fieldstone:{label:"Fieldstone", group:"Stone",
    colors:named(ROCKS, VARIETIES), colorLabel:"Stone variety", vary:.7, sizeVary:.6,
    length:size("Stone size", 5, 18, 9)},
  flagstone: {label:"Stacked flagstone", group:"Stone",
    colors:named(TONES, {bluestone:"Bluestone", buff:"Buff", brownflag:"Brown", chilton:"Chilton"}), vary:.6,
    length:size("Slab length", 8, 36, 15), depth:size("Slab depth", 5, 18, 9), courses:{label:"Layers", min:1, max:5, def:3, count:true}},
  boulder:   {label:"Boulders", group:"Stone",
    colors:named(ROCKS, VARIETIES), colorLabel:"Stone variety", vary:.7, sizeVary:.6,
    length:size("Boulder size", 12, 42, 22), forms:{tight:"Shoulder to shoulder", spaced:"Spaced apart"}},

  concrete:  {label:"Concrete curb", group:"Masonry",
    colors:{grey:{label:"Natural gray", hex:"#b0aa9e"}, charcoal:{label:"Charcoal", hex:"#55555a"}, tan:{label:"Buff tan", hex:"#c0aa86"},
            terracotta:{label:"Terracotta", hex:"#a8624a"}, brown:{label:"Brown", hex:"#7a5f4b"}},
    forms:{round:"Rounded", slant:"Slanted, for mowers"}, depth:size("Width", 4, 10, 6), height:size("Height", 2, 8, 4)},
  brick:     {label:"Brick", group:"Masonry",
    colors:named(BRICKS, {red:"Red", weathered:"Weathered", charcoal:"Charcoal"}),
    forms:{flat:"Laid flat", upright:"Standing upright", saw:"Tilted sawtooth"}},
  paver:     {label:"Pavers and wall block", group:"Masonry",
    colors:named(PAVERS, {grey:"Gray blend", tan:"Tan blend", charcoal:"Charcoal blend"}),
    forms:{strip:"Flat mowing strip", wall:"Low wall block"}, courses:{...COURSES, form:"wall"}},

  metal:     {label:"Metal", group:"Metal",
    colors:{corten:{label:"Rusted Corten steel", hex:"#a8704a"}, black:{label:"Black", hex:"#1d1e20"}, aluminum:{label:"Raw aluminum", hex:"#b4b8bb"}},
    height:size("Height", 1, 8, 3)}
};
export const EDGING_SIZES = ["length", "depth", "height", "courses"];

/* the plan's choice with every gap filled and every value in range */
export function edgingSpec(e){
  const style = e && Object.hasOwn(EDGINGS, e.style) ? e.style : "none", E = EDGINGS[style];
  const spec = {style};
  if(e?.color === "buff" && style === "boulder") e = {...e, color:"limestone"};      // renamed
  if(E.colors) spec.color = Object.hasOwn(E.colors, e.color) ? e.color : Object.keys(E.colors)[0];
  if(E.forms) spec.form = Object.hasOwn(E.forms, e.form) ? e.form : Object.keys(E.forms)[0];
  for(const k of ["vary", "sizeVary"]) if(E[k] != null) spec[k] = Number.isFinite(e[k]) ? Math.max(0, Math.min(1, e[k])) : E[k];
  for(const k of EDGING_SIZES){
    const R = E[k];
    if(!R) continue;
    const v = Number.isFinite(e[k]) ? Math.max(R.min, Math.min(R.max, e[k])) : R.def;
    spec[k] = R.count ? Math.round(v) : v;
  }
  return spec;
}

/* A new stone size, with depth and height kept in proportion to it. */
export function scaleEdging(edging, length){
  const was = edgingSpec(edging), now = edgingSpec({...was, length}), k = now.length/was.length;
  return edgingSpec({...now, depth:was.depth*k, height:was.height*k});
}
/* How high the edging stands, for the soil behind it; `bank` is how far in
   the soil takes to rise, where it lies in the gaps between round stones. */
export function edgingTop(edging){
  const s = edgingSpec(edging), n = s.courses || 1;
  switch(s.style){
    case "none": case "trench": return {top:0, bank:0};
    case "fieldstone": return {top:s.length*.4, bank:s.length*.55};
    case "boulder": return s.form === "spaced" ? {top:s.length*.12, bank:s.length} : {top:s.length*.4, bank:s.length*.6};
    case "flagstone": return {top:.135*n, bank:0};
    case "brick": return {top:s.form === "flat" ? .1 : s.form === "saw" ? .28 : .4, bank:0};
    case "paver": return {top:s.form === "strip" ? .07 : .34*n, bank:0};
    default: return {top:s.height*n, bank:0};
  }
}

/* ============================================================ the path */
/* The outline cut into runs. Pieces are fitted run by run: a run ends at a
   sharp corner, and where `blocked` says something else already stands. */
function pathRuns(outline, depth, blocked){
  let pts = outline.filter((p, i)=>{ const q = outline[(i + 1)%outline.length]; return Math.hypot(p.x - q.x, p.y - q.y) > 1e-3; });
  if(pts.length < 3) return [];
  let area = 0;
  pts.forEach((p, i)=>{ const q = pts[(i + 1)%pts.length]; area += p.x*q.y - q.x*p.y; });
  if(area > 0) pts = pts.slice().reverse();              // so the normal (-ty, tx) points out of the bed
  const n = pts.length, dense = [];
  for(let i = 0; i < n; i++){
    const o = pts[(i + n - 1)%n], p = pts[i], q = pts[(i + 1)%n];
    let turn = Math.atan2(q.y - p.y, q.x - p.x) - Math.atan2(p.y - o.y, p.x - o.x);
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    const len = Math.hypot(q.x - p.x, q.y - p.y), k = Math.max(1, Math.ceil(len/.25));
    for(let j = 0; j < k; j++) dense.push({x:p.x + (q.x - p.x)*j/k, y:p.y + (q.y - p.y)*j/k, turn:j ? 0 : Math.abs(turn)});
  }
  const N = dense.length, off = dense.map(p=>!!blocked?.(p.x, p.y)), corner = dense.map(p=>p.turn > .61);
  if(off.every(Boolean)) return [];
  let start = dense.findIndex((_, i)=>!off[i] && (corner[i] || off[(i + N - 1)%N]));
  if(start < 0) return [makeRun([...dense, dense[0]], true)];
  const runs = [];
  let cur = null, a = 0;
  const butt = i=>dense[i].turn > 1.05 ? depth/2 : 0;     // square corner: one run passes, the next meets its side
  const close = b=>{ if(cur && cur.length > 1) runs.push(makeRun(cur, false, a, b)); cur = null; };
  for(let k = 0; k <= N; k++){
    const i = (start + k)%N, p = dense[i];
    if(off[i]){ close(0); continue; }
    if(cur && corner[i]){ cur.push(p); close(butt(i)); }
    else if(cur) cur.push(p);
    if(!cur && k < N){ cur = [p]; a = corner[i] ? butt(i) : 0; }
  }
  close(0);
  return runs.filter(r=>r.s1 - r.s0 > .1);
}
function makeRun(pts, closed, trim = 0, extend = 0){
  const cum = [0];
  for(let i = 1; i < pts.length; i++) cum.push(cum[i-1] + Math.hypot(pts[i].x - pts[i-1].x, pts[i].y - pts[i-1].y));
  const T = cum[cum.length - 1];
  return {pts, cum, closed, T, s0:trim, s1:T + extend,
    at(s){
      if(closed) s = ((s%T) + T)%T;
      let lo = 0, hi = cum.length - 2;
      while(lo < hi){ const m = (lo + hi + 1) >> 1; if(cum[m] <= s) lo = m; else hi = m - 1; }
      const p = pts[lo], q = pts[lo + 1], f = (s - cum[lo])/((cum[lo + 1] - cum[lo]) || 1);
      return {x:p.x + (q.x - p.x)*f, y:p.y + (q.y - p.y)*f};      // past an end, straight on
    }};
}
/* Cuts a run into pieces about `len` long. `pick` gives each wanted length;
   a piece is shortened until it hugs the curve to within `slack`. */
function fillRun(run, pick, slack){
  const cuts = [run.s0], total = run.s1 - run.s0;
  let s = run.s0;
  for(let guard = 0; s < run.s1 - 1e-4 && guard < 4000; guard++){
    let L = Math.max(.1, pick());
    for(let t = 0; t < 14; t++){
      const a = run.at(s), b = run.at(s + L), d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      let dev = 0;
      for(const f of [.25, .5, .75]){ const m = run.at(s + L*f); dev = Math.max(dev, Math.abs((m.x - a.x)*(b.y - a.y) - (m.y - a.y)*(b.x - a.x))/d); }
      if(dev <= slack) break;
      L *= .85;
    }
    if(run.s1 - s < L*.5 && cuts.length > 1) break;      // too short a stub: the others stretch to take it up
    s += L; cuts.push(s);
  }
  const k = total/(cuts[cuts.length - 1] - run.s0);
  const at = cuts.map(c=>run.s0 + (c - run.s0)*k), out = [];
  for(let i = 1; i < at.length; i++){
    const a = run.at(at[i-1]), b = run.at(at[i]);
    out.push({a, b, L:Math.hypot(b.x - a.x, b.y - a.y), th:Math.atan2(b.y - a.y, b.x - a.x), m0:0, m1:0});
  }
  /* neighbours meet on the line halfway between their directions */
  out.forEach((u, i)=>{
    const v = out[i + 1] || (run.closed ? out[0] : null);
    if(!v || v === u) return;
    const d = Math.atan2(Math.sin(v.th - u.th), Math.cos(v.th - u.th));
    u.m1 = v.m0 = Math.tan(Math.max(-1, Math.min(1, d))/2);
  });
  return out.filter(u=>u.L > .03);
}

/* ============================================================ noise */
const hash3 = (x, y, z)=>{ let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647 ^ 0x5bd1e995) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0)/4294967296; };
function noise(x, y, z){
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
  let u = x - X, v = y - Y, w = z - Z;
  u *= u*(3 - 2*u); v *= v*(3 - 2*v); w *= w*(3 - 2*w);
  const L = (a, b, t)=>a + (b - a)*t;
  return 2*L(L(L(hash3(X,Y,Z), hash3(X+1,Y,Z), u), L(hash3(X,Y+1,Z), hash3(X+1,Y+1,Z), u), v),
             L(L(hash3(X,Y,Z+1), hash3(X+1,Y,Z+1), u), L(hash3(X,Y+1,Z+1), hash3(X+1,Y+1,Z+1), u), v), w) - 1;
}
const fbm = (x, y, z)=>noise(x, y, z)*.6 + noise(x*2.1 + 7, y*2.1, z*2.1)*.28 + noise(x*4.3, y*4.3 + 3, z*4.3)*.14;
const smooth = (a, b, x)=>{ x = Math.max(0, Math.min(1, (x - a)/(b - a))); return x*x*(3 - 2*x); };

/* ============================================================ one piece */
class Builder{
  constructor(){ this.pos = []; this.nor = []; this.uv = []; this.col = []; this.idx = []; }
  geometry(){
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.idx);
    return g;
  }
}
/* where the grid lines fall along one side: close together at the worn edges */
function gridLines(len, r, cell){
  const inner = len - 2*r, n = Math.max(1, Math.min(48, Math.round(inner/cell))), out = [0];
  for(let i = 0; i <= n; i++) out.push(r + inner*i/n);
  out.push(len);
  return out;
}
/* Adds one stone, brick or block. Its box is L along the edge, H up and D
   across, and is then worn, broken and coloured by `o`:
     r       how far the edges are worn round
     ball    0 a block … 1 a boulder
     chips   how many corners are knocked off, `chip` how deep
     split   roughness of the broken sides; `top` the same for the top
     ledges  how much the sides break in level beds, as limestone does
     mitre   [start, end]: the ends angled to meet the neighbours on a curve
     at      {x, z, y, th, pitch, roll}: where its bottom centre stands  */
function addPiece(B, rnd, L, H, D, paint, o){
  const r = Math.min(o.r, L*.45, H*.45, D*.45), cell = o.cell;
  const gx = gridLines(L, r, cell), gy = gridLines(H, r, cell), gz = gridLines(D, r, cell);
  const nx = gx.length - 1, ny = gy.length - 1, nz = gz.length - 1;
  const sx = rnd()*900, sy = rnd()*900, sz = rnd()*900;
  const cuts = [];
  for(let c = 0; c < (o.chips || 0); c++){
    /* a plane across a corner, an edge, or for a boulder anywhere */
    let ax = rnd()*2 - 1, ay = o.ball ? rnd()*1.1 - .05 : rnd()*.9 + .1, az = rnd()*2 - 1;
    if(!o.ball){ if(rnd() < .35) ax *= .15; else ax = Math.sign(ax)*(.5 + .5*Math.abs(ax)); az = Math.sign(az)*(.5 + .5*Math.abs(az)); }
    const m = Math.hypot(ax, ay, az) || 1; ax /= m; ay /= m; az /= m;
    const far = o.ball ? Math.hypot(ax*L/2, ay*H/2, az*D/2) : Math.abs(ax)*L/2 + Math.abs(ay)*H/2 + Math.abs(az)*D/2;
    cuts.push([ax, ay, az, o.ball ? far*(1 - o.chip*rnd()) : far - o.chip*(.25 + .75*rnd())]);
  }
  const ids = new Map(), P = [], C = [], W = [];
  const vert = (i, j, k)=>{
    const key = i*4096 + j*64 + k, have = ids.get(key);
    if(have != null) return have;
    let x = gx[i] - L/2, y = gy[j] - H/2, z = gz[k] - D/2;
    const qx = Math.max(-L/2 + r, Math.min(L/2 - r, x)), qy = Math.max(-H/2 + r, Math.min(H/2 - r, y)), qz = Math.max(-D/2 + r, Math.min(D/2 - r, z));
    let ex = x - qx, ey = y - qy, ez = z - qz, m = Math.hypot(ex, ey, ez) || 1;
    ex /= m; ey /= m; ez /= m;
    const worn = 1 - Math.max(Math.abs(ex), Math.abs(ey), Math.abs(ez));     // 0 on a face, up to .42 at a corner
    x = qx + ex*r; y = qy + ey*r; z = qz + ez*r;
    if(o.ball){
      const u = 2*x/L, v = 2*y/H, w = 2*z/D;                                  // cube to ball, evenly spaced
      const bx = u*Math.sqrt(1 - v*v/2 - w*w/2 + v*v*w*w/3), by = v*Math.sqrt(1 - w*w/2 - u*u/2 + w*w*u*u/3), bz = w*Math.sqrt(1 - u*u/2 - v*v/2 + u*u*v*v/3);
      x += (bx*L/2 - x)*o.ball; y += (by*H/2 - y)*o.ball; z += (bz*D/2 - z)*o.ball;
      let kx = bx/L, ky = by/H, kz = bz/D; m = Math.hypot(kx, ky, kz) || 1;
      ex += (kx/m - ex)*o.ball; ey += (ky/m - ey)*o.ball; ez += (kz/m - ez)*o.ball;
    }
    for(const c of cuts){ const d = x*c[0] + y*c[1] + z*c[2] - c[3]; if(d > 0){ x -= c[0]*d; y -= c[1]*d; z -= c[2]*d; } }
    const px = x + sx, py = y + sy, pz = z + sz, f = o.freq || 3;
    const side = 1 - Math.abs(ey), sides = o.split || 0, tops = o.top ?? sides;
    let push = fbm(px*f, py*f*1.3, pz*f)*(tops + (sides - tops)*side);
    if(o.ledges && side > .4){
      /* beds of uneven thickness, each set in or out from the last */
      const bed = py*o.beds + noise(px*1.1, py*.6, pz*1.1)*.7, b0 = Math.floor(bed), t = smooth(.72, 1, bed - b0);
      const step = b=>noise(px*1.4 + b*17.3, b*5.1, pz*1.4 + b*3.7);
      push += (step(b0)*(1 - t) + step(b0 + 1)*t)*o.ledges*side;
    }
    x += ex*push; y += ey*push; z += ez*push;
    if(o.lean) z += (y + H/2)*o.lean;
    const cr = paint(px, py, pz, {worn, push, y:y + H/2, H, end:o.ball ? 0 : smooth(.6, .95, Math.abs(ex))});
    const e = (x + L/2)/L, ends = o.mitre ? o.mitre : null;
    if(ends) x += z*(ends[0]*(1 - e) - ends[1]*e);
    const id = P.length/3;
    P.push(x, y + H/2, z); C.push(cr[0], cr[1], cr[2]); W.push(0, 0, 0);
    ids.set(key, id);
    return id;
  };
  const tri = (a, b, c)=>{
    const ax = P[a*3], ay = P[a*3+1], az = P[a*3+2], ux = P[b*3] - ax, uy = P[b*3+1] - ay, uz = P[b*3+2] - az, vx = P[c*3] - ax, vy = P[c*3+1] - ay, vz = P[c*3+2] - az;
    const X = uy*vz - uz*vy, Y = uz*vx - ux*vz, Z = ux*vy - uy*vx;
    for(const i of [a, b, c]){ W[i*3] += X; W[i*3+1] += Y; W[i*3+2] += Z; }
  };
  const faces = [];
  const face = (nu, nv, at, uv)=>{
    const grid = [], ou = rnd()*8, ov = rnd()*8, fu = (rnd() < .5 ? -1 : 1);
    for(let v = 0; v <= nv; v++) for(let u = 0; u <= nu; u++) grid.push({id:at(u, v), uv:uv(u, v, ou, ov, fu)});
    const tris = [];
    for(let v = 0; v < nv; v++) for(let u = 0; u < nu; u++){
      const a = v*(nu + 1) + u, b = a + 1, c = a + nu + 1, d = c + 1;
      for(const t of (u + v)%2 ? [[a, b, d], [a, d, c]] : [[a, b, c], [b, d, c]]){ tris.push(t); tri(grid[t[0]].id, grid[t[1]].id, grid[t[2]].id); }
    }
    faces.push({grid, tris});
  };
  face(nx, nz, (u, v)=>vert(u, ny, nz - v), (u, v, a, b, f)=>[gx[u]*f + a, gz[nz - v] + b]);
  face(nx, ny, (u, v)=>vert(u, v, nz),      (u, v, a, b, f)=>[gx[u]*f + a, gy[v] + b]);
  face(nx, ny, (u, v)=>vert(nx - u, v, 0),  (u, v, a, b, f)=>[gx[nx - u]*f + a, gy[v] + b]);
  face(nz, ny, (u, v)=>vert(nx, v, nz - u), (u, v, a, b, f)=>[gz[nz - u]*f + a, gy[v] + b]);
  face(nz, ny, (u, v)=>vert(0, v, u),       (u, v, a, b, f)=>[gz[u]*f + a, gy[v] + b]);
  if(o.under) face(nx, nz, (u, v)=>vert(u, 0, v), (u, v, a, b, f)=>[gx[u]*f + a, gz[v] + b]);

  /* into place: x along the edge, z out of the bed */
  const A = o.at, ct = Math.cos(A.th), st = Math.sin(A.th), cp = Math.cos(A.pitch || 0), sp = Math.sin(A.pitch || 0), cr = Math.cos(A.roll || 0), sr = Math.sin(A.roll || 0);
  const turn = (x, y, z)=>{
    const y1 = y*cr - z*sr, z1 = y*sr + z*cr, x2 = x*cp - y1*sp, y2 = x*sp + y1*cp;
    return [x2*ct - z1*st, y2, x2*st + z1*ct];
  };
  const grain = .75 + .7*rnd();                            // some stones are finer than others
  for(const F of faces){
    const base = B.pos.length/3;
    for(const g of F.grid){
      const i = g.id*3, p = turn(P[i], P[i+1], P[i+2]), m = Math.hypot(W[i], W[i+1], W[i+2]) || 1, n = turn(W[i]/m, W[i+1]/m, W[i+2]/m);
      B.pos.push(p[0] + A.x, p[1] + A.y, p[2] + A.z); B.nor.push(n[0], n[1], n[2]);
      B.uv.push(g.uv[0]*grain, g.uv[1]*grain); B.col.push(C[i], C[i+1], C[i+2]);
    }
    for(const t of F.tris) B.idx.push(base + t[0], base + t[1], base + t[2]);
  }
}

/* ============================================================ colour */
const lin = new Map();
const rgb = h=>{ let c = lin.get(h); if(!c){ const k = new THREE.Color(h); c = [k.r, k.g, k.b]; lin.set(h, c); } return c; };
const LICHEN = ["#a3ab86", "#b39a55"];
/* A painter for one piece. Its main tone never matches the last piece's;
   patches of other tones, level bands, rust and soil are laid over it.
   `grade` is how far up the piece the soil line stands. */
function painter(set, rnd, last, vary, grade){
  const T = set.tones;
  let i = Math.floor(rnd()*T.length);
  if(T.length > 2) while(i === last.i || i === last.j) i = Math.floor(rnd()*T.length);
  last.j = last.i; last.i = i;
  const mid = rgb(T[0]), own = rgb(T[i]), k = .35 + .65*Math.min(1, vary*1.6);
  const base = own.map((v, c)=>mid[c] + (v - mid[c])*k);
  const two = rgb(T[Math.floor(rnd()*T.length)]), three = rgb(T[Math.floor(rnd()*T.length)]);
  const light = 1 + (rnd() - .5)*.34*(.3 + vary), warm = 1 + (rnd() - .5)*.05;
  const drift = set.drift ?? .45, band = set.band || 0, stained = rnd() < (set.stains || 0), stain = rgb(set.stain || T[0]), sOff = rnd()*50;
  return (x, y, z, v)=>{
    const a = smooth(-.15, .55, fbm(x*1.7, y*2.6, z*1.7))*drift, b = smooth(.05, .6, fbm(x*3.3 + 40, y*5, z*3.3))*drift*.8;
    const seam = band*smooth(.1, .7, noise(x*.5 + 9, y*13 + noise(x*1.5, y*2, z*1.5)*1.4, z*.5))*.6;
    const rust = stained ? smooth(.12, .6, fbm(x*2.2 + sOff, y*3.4, z*2.2))*.65 : 0;
    let l = light*(1 + .16*fbm(x*6, y*6, z*6));
    l *= 1 + v.worn*.3*(1 - v.end);                             // worn edges are paler
    l *= 1 - .72*v.end;                                         // joints are in shade
    l *= 1 + Math.max(-.22, Math.min(.12, v.push*4));             // hollows hold dirt
    const soil = 1 - smooth(grade - .02, grade + .13, v.y + noise(x*5, 0, z*5)*.035);
    l *= 1 - .42*soil;
    const moss = set.lichen ? smooth(.12, .3, fbm(x*3.1 + 70, y*3.1, z*3.1))*smooth(grade, grade + v.H*.3, v.y)*.75 : 0, crust = noise(x*2 + 30, y*2, z*2) > .1 ? LICHEN[0] : LICHEN[1];
    const out = [0, 0, 0];
    for(let c = 0; c < 3; c++){
      let q = base[c] + (two[c] - base[c])*a; q += (three[c] - q)*b;
      q *= 1 - seam*.32; q += (stain[c] - q)*rust; q += (rgb(crust)[c] - q)*moss;
      out[c] = Math.min(1, q*l*(c === 0 ? warm : c === 2 ? 2 - warm : 1)*(c === 2 ? 1 - .15*soil : 1));
    }
    return out;
  };
}

/* ============================================================ laid edges */
const BURY = .2;            // how far a piece reaches below grade
/* Where a piece stands: lying along the ground, or level. A level block sits
   on the lowest ground under it, but never so low that its uphill end is
   lost; `deep` is how much further down it must then reach. */
function seat(u, ground, level, H = 0){
  const x = (u.a.x + u.b.x)/2, y = (u.a.y + u.b.y)/2, ga = ground(u.a.x, u.a.y), gb = ground(u.b.x, u.b.y);
  if(!level) return {x, z:y, y:(ga + gb)/2, th:u.th, pitch:Math.atan2(gb - ga, u.L || 1), deep:0};
  const g = [ga, gb, ground(x, y)], lo = Math.min(...g), deep = Math.max(0, Math.max(...g) - lo - H*.5);
  return {x, z:y, y:lo + deep, th:u.th, pitch:0, deep};
}
/* How each laid style is worked. `spread` is how far lengths stray at full
   variety; `gap` the joint; `level` blocks step down a slope. */
const WORK = {
  butter:    {tex:"limestone", rough:.95, gap:.03, r:.022, chips:16, chip:.17, split:.13, top:.022, freq:3, ledges:.11, beds:4.6, cell:.07, spread:1, level:true},
  limestone: {tex:"limestone", rough:.95, gap:.03, r:.05, chips:8, chip:.1, split:.05, top:.03, freq:4, ledges:.035, beds:6, cell:.06, spread:1},
  chilton:   {tex:"bedded", rough:.92, gap:.025, r:.018, chips:7, chip:.09, split:.055, top:.03, freq:4.5, ledges:.045, beds:7, cell:.055, spread:1.1},
  cobble:    {tex:"granite", rough:.85, gap:.035, r:.075, chips:5, chip:.07, split:.024, top:.02, freq:4.5, cell:.055, spread:.7},
  flagstone: {tex:"bedded", rough:.9, gap:.03, r:.014, chips:5, chip:.13, split:.045, top:.008, freq:3.4, ledges:.02, beds:14, cell:.07, spread:1.1}
};
function layCourses(B, rnd, outline, spec, set, W, ctx){
  const flag = spec.style === "flagstone", n = spec.courses || 1, v = spec.vary, last = {};
  const heights = Array.from({length:n}, ()=>flag ? .135 + (rnd() - .5)*.09*v : spec.height);
  let up = 0;
  for(let c = 0; c < n; c++){
    const H = heights[c], lift = up, inset = -c*.035;
    up += H;
    for(const run of pathRuns(outline, spec.depth, ctx.blocked)){
      let prev = 1, first = c%2 === 1;                     // every other course starts with a half piece, so joints never line up
      const units = fillRun(run, ()=>{
        let k; do k = 1 + (rnd() - .5)*W.spread*(.12 + .88*v); while(v > .2 && Math.abs(k - prev) < .07*v);
        prev = k; if(first){ first = false; k *= .55; }
        return spec.length*k;
      }, Math.max(.05, spec.depth*.2));
      for(const u of units){
        const at = seat(u, ctx.ground, W.level && n === 1, H), bury = c ? 0 : BURY + at.deep;
        const D = spec.depth*(1 + (rnd() - .5)*.3*v), out = (rnd() - .5)*spec.depth*.13*v + inset;
        const h = H + (c === n - 1 ? (rnd() - .5)*H*.24*v : 0) + (flag ? (rnd() - .5)*.02*v : 0);
        at.x += -Math.sin(at.th)*out; at.z += Math.cos(at.th)*out; at.y += lift - bury;
        at.th += (rnd() - .5)*.05*v; at.pitch += (rnd() - .5)*(c || flag ? .012 : .03)*v; at.roll = (rnd() - .5)*(c || flag ? .015 : .05)*v;
        const wild = .45 + .75*v;
        addPiece(B, rnd, Math.max(.06, u.L - W.gap), h + bury, D, painter(set, rnd, last, v, bury), {...W,
          r:W.r*(.7 + .7*rnd()), chips:Math.round(W.chips*wild*(.5 + rnd())), chip:Math.min(W.chip*wild, h*.6, D*.35, u.L*.35),
          split:W.split*wild, top:W.top*wild*(.6 + .8*rnd()), ledges:(W.ledges || 0)*wild*(.4 + 1.1*rnd()),
          cell:W.cell*ctx.coarse, mitre:[u.m0, u.m1], under:flag, at});
      }
    }
  }
}
/* Rounded stones, sunk to their widest part. `sizeVary` sets how far sizes
   stray: at 0 every stone is alike, at 1 the largest is about four times the
   smallest. `into(tex)` gives the builder for a kind of grain. */
function layRounded(into, rnd, outline, spec, ctx){
  const big = spec.style === "boulder", v = spec.vary, sv = spec.sizeVary, size = spec.length, spaced = spec.form === "spaced", lasts = {};
  const mix = ROCKS[spec.color].mix;
  let before = null;
  const stone = (x, z, th, L, chink)=>{
    let kind = spec.color;
    if(mix){ do kind = mix[Math.floor(rnd()*mix.length)]; while(kind === before); before = kind; }
    const K = ROCKS[kind], last = lasts[kind] ??= {};
    const D = L*(1 - (.3 - .28*rnd())*(.35 + .65*v)), H = L*((big ? .92 : .8) + .28*rnd()*v + .1*(1 - v))*(K.squat || 1), sunk = H*(big ? .47 : .44);
    const worn = K.ball ?? (big ? .72 + .2*rnd() : .82 + .18*rnd());
    addPiece(into(K.tex), rnd, L, H, D, painter(K, rnd, last, v, sunk), {
      r:Math.min(L, H, D)*(worn < .5 ? .12 : .2), ball:Math.min(1, worn*(.92 + .16*rnd())),
      chips:K.chips != null ? Math.round(K.chips*(.6 + .8*rnd())) : big ? 9 : 3 + Math.floor(rnd()*5), chip:(K.chip ?? (big ? .42 : .3))*(.6 + .6*v),
      split:L*(big ? .055 : .035)*(.6 + .7*v)*(K.split ?? 1), freq:(big ? 1.7 : 1.5)/L*1.4, ledges:(K.ledges || 0)*L*(.5 + v), beds:(K.beds || 5)/L,
      cell:Math.max(.045, L/(chink ? 7 : big ? 17 : 11))*ctx.coarse,
      at:{x, z, y:ctx.ground(x, z) - sunk, th, pitch:(rnd() - .5)*.35*v, roll:(rnd() - .5)*.35*v}});
  };
  for(const run of pathRuns(outline, size*.8, ctx.blocked)){
    let prev = 1;
    const units = fillRun(run, ()=>{
      let k = 1;
      for(let t = 0; t < 8; t++){ k = Math.exp((rnd()*2 - 1.05)*.72*sv); if(Math.abs(k - prev) >= .2*sv) break; }
      prev = k; return size*k*(spaced ? 1.75 : 1);
    }, size*.3);
    for(const u of units){
      const nx = -Math.sin(u.th), nz = Math.cos(u.th), off = (rnd() - .5)*size*.3*v, L = (spaced ? u.L/1.75 : u.L*1.07);
      stone((u.a.x + u.b.x)/2 + nx*off, (u.a.y + u.b.y)/2 + nz*off, u.th + (rnd() - .5)*.7*v, L);
      /* small stones tucked into the joints */
      if(!spaced && rnd() < .9*sv){
        const s = L*(.22 + .2*rnd()), side = (rnd() < .5 ? -1 : 1)*L*(.26 + .12*rnd());
        stone(u.b.x + nx*side, u.b.y + nz*side, rnd()*6, s, true);
      }
    }
  }
}
/* brick, pavers and wall block: made pieces, all but alike */
function layMade(B, rnd, outline, spec, set, ctx){
  const f = spec.form, last = {};
  const M = f === "flat"    ? {L:.32, D:.66, H:.12, gap:.022, r:.012}
          : f === "upright" ? {L:.32, D:.2, H:.42, gap:.013, r:.012}
          : f === "saw"     ? {L:.27, D:.32, H:.66, gap:0, r:.012, saw:true}
          : f === "strip"   ? {L:.5, D:.75, H:.09, gap:.022, r:.016}
          :                   {L:1, D:.66, H:.34, gap:.02, r:.02, split:.035};
  const old = spec.color === "weathered", n = spec.style === "paver" && f === "wall" ? spec.courses : 1;
  for(let c = 0; c < n; c++) for(const run of pathRuns(outline, M.D, ctx.blocked)){
    let first = c%2 === 1;
    const units = fillRun(run, ()=>{ const k = first ? .5 : 1; first = false; return M.L*k; }, M.D*.2);
    for(const u of units){
      const at = seat(u, ctx.ground, f === "wall" && n === 1, M.H), bury = c ? 0 : (f === "upright" || f === "wall" ? BURY : .1) + at.deep;
      const paint = painter({drift:.22, ...set}, rnd, last, .55, bury), o = {
        r:M.r*(old ? 1.6 : 1), chips:old ? 5 : 1, chip:old ? .045 : .012, split:M.split || (old ? .007 : .0025), top:old ? .006 : .002, freq:M.split ? 7 : 5,
        cell:(M.split ? .06 : .11)*ctx.coarse, mitre:[u.m0, u.m1], at};
      at.y += (rnd() - .5)*(old ? .02 : .006);
      at.th += (rnd() - .5)*(old ? .04 : .01);
      if(M.saw){
        /* leaning back on the one before, half in the ground */
        at.pitch += Math.PI/4; at.y -= .16; at.x += Math.cos(at.th)*.18; at.z += Math.sin(at.th)*.18;
        addPiece(B, rnd, .19, .66, M.D, painter({drift:.22, ...set}, rnd, last, .55, .28), {...o, mitre:null});
        continue;
      }
      const back = c*.05;                                   // each course sits a little further in
      at.x -= -Math.sin(at.th)*back; at.z -= Math.cos(at.th)*back; at.y += c*M.H - bury;
      addPiece(B, rnd, u.L - M.gap, M.H + bury, M.D, paint, o);
    }
  }
}

/* ============================================================ swept edges */
/* Runs a profile [[out, up], …], listed from the lawn side over to the bed,
   along the outline. `shape(p, s, x, y)` may bend a profile point; `paint`
   colours it. */
function sweep(B, outline, ctx, profile, {step = .25, crisp = false, caps = true, joint = 0, shape, paint}){
  for(const run of pathRuns(outline, 0, ctx.blocked)){
    const T = run.s1 - run.s0, S = new Set(run.cum.map(v=>+v.toFixed(4)));
    for(let s = 0; s < T; s += step) S.add(+s.toFixed(4));
    if(joint) for(let j = 1, n = Math.round(T/joint); j < n; j++) for(const d of [-.03, -.012, .012, .03]) S.add(+(T*j/n + d).toFixed(4));
    const at = [...S].filter(s=>s >= 0 && s <= T).sort((a, b)=>a - b).filter((s, i, l)=>!i || s - l[i-1] > .004);
    if(at[at.length - 1] < T - .004) at.push(T);
    const nJ = joint ? Math.max(1, Math.round(T/joint)) : 1;
    const rings = at.map(s=>{
      const p = run.at(s), e = .06, a = run.closed || s > e ? run.at(s - e) : p, b = run.closed || s < T - e ? run.at(s + e) : p;
      const d1 = Math.atan2(p.y - a.y, p.x - a.x), d2 = Math.atan2(b.y - p.y, b.x - p.x), l = a === p ? d2 : b === p ? d1 : null;
      const half = l == null ? Math.atan2(Math.sin(d2 - d1), Math.cos(d2 - d1))/2 : 0, th = l == null ? d1 + half : l;
      const k = 1/Math.max(.5, Math.cos(half)), nj = joint ? Math.abs(s - Math.round(s/T*nJ)*T/nJ) : 9;
      const cut = joint && nj < .02 && (run.closed || (s > .1 && s < T - .1)) ? 1 : 0;
      return profile.map(q=>{
        const [o, h] = shape ? shape(q, s, p.x, p.y) : q, X = p.x - Math.sin(th)*o*k, Z = p.y + Math.cos(th)*o*k;
        const drop = cut && h > 0 ? .022 : 0;
        return {x:X, y:ctx.ground(X, Z) + h - drop, z:Z, c:paint(q, s, X, Z, cut)};
      });
    });
    const P = profile.length, along = [0];
    for(let i = 1; i < P; i++) along.push(along[i-1] + Math.hypot(profile[i][0] - profile[i-1][0], profile[i][1] - profile[i-1][1]));
    const put = (v, u, w)=>{ B.pos.push(v.x, v.y, v.z); B.nor.push(0, 0, 0); B.uv.push(u, w); B.col.push(v.c[0], v.c[1], v.c[2]); return B.pos.length/3 - 1; };
    const quad = (a, b, c, d)=>{ for(const t of [[a, b, c], [b, d, c]]){ B.idx.push(...t); addNormal(B, t); } };
    const strips = crisp ? Array.from({length:P - 1}, (_, i)=>[i, i + 1]) : [Array.from({length:P}, (_, i)=>i)];
    for(const strip of strips){
      const ids = rings.map((R, i)=>strip.map(j=>put(R[j], at[i], along[j])));
      for(let i = 1; i < ids.length; i++) for(let j = 1; j < strip.length; j++) quad(ids[i-1][j-1], ids[i][j-1], ids[i-1][j], ids[i][j]);
      if(run.closed) for(let j = 0; j < strip.length; j++){                // no seam where the ends meet
        const a = ids[0][j]*3, b = ids[ids.length - 1][j]*3;
        for(let c = 0; c < 3; c++) B.nor[a + c] = B.nor[b + c] = B.nor[a + c] + B.nor[b + c];
      }
    }
    if(caps && !run.closed) for(const end of [0, 1]){
      const ids = rings[end ? rings.length - 1 : 0].map((v, j)=>put(v, profile[j][0], profile[j][1]));
      for(let j = 1; j < P - 1; j++){ const t = end ? [ids[0], ids[j], ids[j+1]] : [ids[0], ids[j+1], ids[j]]; B.idx.push(...t); addNormal(B, t); }
    }
  }
  for(let i = 0; i < B.nor.length; i += 3){ const m = Math.hypot(B.nor[i], B.nor[i+1], B.nor[i+2]) || 1; B.nor[i] /= m; B.nor[i+1] /= m; B.nor[i+2] /= m; }
}
function addNormal(B, [a, b, c]){
  const p = B.pos, ux = p[b*3] - p[a*3], uy = p[b*3+1] - p[a*3+1], uz = p[b*3+2] - p[a*3+2], vx = p[c*3] - p[a*3], vy = p[c*3+1] - p[a*3+1], vz = p[c*3+2] - p[a*3+2];
  const X = uy*vz - uz*vy, Y = uz*vx - ux*vz, Z = ux*vy - uy*vx;
  for(const i of [a, b, c]){ B.nor[i*3] += X; B.nor[i*3+1] += Y; B.nor[i*3+2] += Z; }
}
function sweptEdge(B, outline, spec, ctx){
  const E = EDGINGS[spec.style], base = E.colors ? rgb(E.colors[spec.color].hex) : null;
  const tint = (k, warm = 0)=>base.map((v, c)=>Math.min(1, v*k*(1 + (c === 0 ? warm : c === 2 ? -warm : 0))));
  if(spec.style === "concrete"){
    const w = spec.depth/2, h = spec.height, pr = [[w, -BURY]];
    if(spec.form === "slant") pr.push([w, .06], [w - .03, .09], [-w*.35, h - .015], [-w*.5, h], [-w + .04, h], [-w, h - .04]);
    else { const r = Math.min(w, h*.8); pr.push([w, h - r]); for(let i = 1; i < 12; i++){ const a = i/12*Math.PI; pr.push([Math.cos(a)*w, h - r + Math.sin(a)*r]); } pr.push([-w, h - r]); }
    pr.push([-w, -BURY]);
    sweep(B, outline, ctx, pr, {crisp:spec.form === "slant", joint:3, paint:(q, s, x, z, cut)=>
      tint((1 + .13*fbm(x*1.3, q[1]*2, z*1.3) + .05*noise(x*9, q[1]*9, z*9))*(cut ? .45 : 1)*(.68 + .32*smooth(-.02, .16, q[1] + .03*noise(x*4, 0, z*4))))});
  } else if(spec.style === "metal"){
    const w = .016, h = spec.height;
    sweep(B, outline, ctx, [[w, -BURY], [w, h - .006], [w*.5, h], [-w*.5, h], [-w, h - .006], [-w, -BURY]], {crisp:true, paint:(q, s, x, z)=>
      spec.color === "corten" ? tint(.95 + .42*fbm(x*2.4, q[1]*7, z*2.4), .16*noise(x*3 + 5, q[1]*5, z*3)) : tint(1 + .06*noise(x*2, q[1]*3, z*2))});
  }
}
/* A spade cut: a dark, ragged slice at the lawn, then the bed's own surface
   heaped back from it. Drawn just above grade, since the lawn is one sheet
   with nothing cut out of it. Returns the slice and the heap separately:
   the heap takes the bed's mulch. */
function spadeCut(outline, ctx, y0){
  const cut = new Builder(), heap = new Builder(), dark = rgb("#17100b"), soil = rgb("#3b2a1d"), grass = rgb("#2f3a1c");
  sweep(cut, outline, ctx, [[.13, 0], [.07, .004], [-.02, .004], [-.12, .01], [-.24, .03]], {step:.09, caps:false,
    shape:(q, s, x, y)=>[q[0] + (q[0] > .1 ? .055*noise(x*9, 1, y*9) + .03*noise(x*23, 5, y*23) : 0), y0 + q[1]],
    paint:(q, s, x, z)=>{ const t = smooth(-.03, -.22, q[0]), g = smooth(.08, .13, q[0]); return dark.map((v, c)=>{ const k = v + (soil[c] - v)*t; return (k + (grass[c] - k)*g)*(1 + .3*noise(x*8, 2, z*8)); }); }});
  sweep(heap, outline, ctx, [[-.19, 0], [-.3, .07], [-.46, .125], [-.7, .13], [-1, .075], [-1.35, 0]], {step:.2, caps:false,
    shape:(q, s, x, y)=>[q[0] + (q[0] > -.5 ? .05*noise(x*3, 7, y*3) : 0), y0 - .012 + q[1]*(1 + .35*noise(x*1.6, 3, y*1.6))],
    paint:q=>{ const k = .5 + .5*smooth(-.17, -.4, q[0]); return [k, k, k]; }});
  /* mulch pictures are laid in bed feet, so the heap lines up with the bed */
  for(let i = 0; i < heap.uv.length/2; i++){ heap.uv[i*2] = heap.pos[i*3]; heap.uv[i*2+1] = -heap.pos[i*3+2]; }
  return [cut.geometry(), heap.geometry()];
}

/* ============================================================ meshes */
const mats = new Map();
function material(key, make){ let m = mats.get(key); if(!m){ m = make(); mats.set(key, m); } return m; }
function stoneMaterial(tex, rough, metal = 0){
  return material(tex + rough + metal, ()=>{
    const t = edgingTexture(tex);
    return new THREE.MeshStandardMaterial({vertexColors:true, map:t.map, bumpMap:t.bump, bumpScale:t.depth, roughness:rough, metalness:metal});
  });
}
const simpleMat = ()=>material("simple", ()=>new THREE.MeshStandardMaterial({color:0x8d8674, roughness:1, metalness:0}));
const FLAT = ()=>0;

/* A bed is rebuilt whenever one of its plants moves; its edging is kept
   until something about the edge itself changes. */
const kept = new Map();
function keep(id, key, make){
  const have = kept.get(id);
  if(have && have.key === key) return have.geos;
  have?.geos.forEach(g=>g.dispose());
  const geos = make();
  geos.forEach(g=>{ g.userData.shared = true; });
  kept.set(id, {key, geos});
  return geos;
}
/* drop what is held for beds and trees that are no longer in the plan */
export function forgetEdging(ids){
  for(const [id, k] of kept) if(!ids.has(id)){ k.geos.forEach(g=>g.dispose()); kept.delete(id); }
}

/* Builds the edging round `outline` ({x, y} in the item's own feet), or
   returns null for the natural edge. ctx: {
     id       the item's id: seeds its stones, so they stay put
     simple   schematic view: a plain band
     ground   (x, y) → feet, the lawn's height there (level if missing)
     groundKey changes whenever `ground` would answer differently
     blocked  (x, y) → true where a building or paving already is the edge
     surface  the bed's own mulch material, for the spade cut's heap
     y        height of the bed's surface } */
export function buildEdging(outline, edging, ctx){
  const spec = edgingSpec(edging);
  if(spec.style === "none" || outline.length < 3) return null;
  const c = {...ctx, ground:ctx.ground || FLAT, coarse:1};
  const probe = c.blocked ? outline.map(p=>c.blocked(p.x, p.y) ? 1 : 0).join("") : "";
  const key = JSON.stringify([spec, !!c.simple, ctx.groundKey ?? 0, ctx.blockKey ?? probe, outline.map(p=>[+p.x.toFixed(3), +p.y.toFixed(3)])]);
  let mat;
  const E = EDGINGS[spec.style], W = WORK[spec.style], set = E.colors?.[spec.color];
  const geos = keep(ctx.id, key, ()=>{
    if(spec.style === "trench" && !c.simple) return spadeCut(outline, c, ctx.y ?? .05);
    const B = new Builder(), rnd = seeded((ctx.id || 1)*7717 + 31);
    if(c.simple){
      const w = Math.max(.08, (spec.depth || (spec.style === "metal" || spec.style === "trench" ? .1 : spec.length || .5))/2), h = Math.max(.08, (spec.height || (spec.style === "flagstone" ? .135 : (spec.length || .4)*.5))*(spec.courses || 1));
      sweep(B, outline, c, [[w, -.05], [w, h], [-w, h], [-w, -.05]], {crisp:true, paint:()=>[1, 1, 1]});
      return [B.geometry()];
    }
    /* long or tall edges get a coarser grid, so any bed stays quick */
    let run = 0; outline.forEach((p, i)=>{ const q = outline[(i + 1)%outline.length]; run += Math.hypot(p.x - q.x, p.y - q.y); });
    c.coarse = Math.max(1, Math.min(2.4, Math.sqrt(run*(spec.courses || 1)/110)));
    if(W) layCourses(B, rnd, outline, spec, set, W, c);
    else if(spec.style === "fieldstone" || spec.style === "boulder"){
      const by = new Map();
      layRounded(tex=>{ if(!by.has(tex)) by.set(tex, new Builder()); return by.get(tex); }, rnd, outline, spec, c);
      return [...by].map(([tex, b])=>{ const g = b.geometry(); g.userData.tex = tex; return g; });
    }
    else if(spec.style === "brick" || spec.style === "paver") layMade(B, rnd, outline, spec, set, c);
    else sweptEdge(B, outline, spec, c);
    return [B.geometry()];
  });
  if(c.simple) mat = [simpleMat()];
  else if(spec.style === "trench") mat = [material("cut", ()=>new THREE.MeshStandardMaterial({vertexColors:true, roughness:1, metalness:0})), c.surface];
  else if(W) mat = [stoneMaterial(W.tex, W.rough)];
  else if(spec.style === "fieldstone" || spec.style === "boulder") mat = geos.map(g=>stoneMaterial(g.userData.tex, g.userData.tex === "smooth" ? .7 : .9));
  else if(spec.style === "metal") mat = [spec.color === "corten" ? stoneMaterial("rust", .9, .1) : spec.color === "black" ? stoneMaterial("plain", .5, .3) : stoneMaterial("plain", .42, .8)];
  else mat = [stoneMaterial(spec.style === "brick" ? "brick" : "concrete", .93)];
  const grp = new THREE.Group();
  geos.forEach((g, i)=>{
    if(!mat[i] || !g.index.count) return;
    const m = new THREE.Mesh(g, mat[i]);
    m.castShadow = !(spec.style === "trench"); m.receiveShadow = true;
    grp.add(m);
  });
  return grp;
}
