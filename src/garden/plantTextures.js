/* ============================================================ plant textures
   Procedural leaf and flower textures for the planting-bed models, painted
   once on a canvas and shared by every plant that uses them.

   They are data, not pictures. The plant shader reads
     R  brightness (veins, shading, petal detail)
     G  which of the plant's two colours a texel takes: 0 = first, 1 = second
        (a variegated leaf edge, a daisy's cone, the older base of a panicle)
     A  shape, alpha-tested
   so one texture serves every colour of every variety.

   Sprigs, blades and spikes grow up from the middle of the bottom edge, where
   the card meets its stem. Top-view flowers are centred. "fill" textures are
   opaque and wrap around a ball or cone. */
import * as THREE from "three";

function rng(seed){
  let s = seed >>> 0;
  return ()=>{
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const c01 = v=>Math.max(0, Math.min(1, v));
const ink = (l, m = 0)=>`rgb(${Math.round(255*c01(l))},${Math.round(255*c01(m))},0)`;
const TAU = Math.PI*2;

/* ---------- shared strokes ---------- */
/* one leaf, base at (x, y), pointing `ang` from straight up */
function leaf(g, x, y, len, wid, ang, l, o = {}){
  const {m = 0, edge = false, centre = false, tip = .75, vein = true, lobes = 0} = o;
  if(lobes){
    for(const s of [1, -1]) leaf(g, x, y, len*.72, wid*.62, ang + s*.85, l*.94, {...o, lobes:0});
    for(const s of [1, -1]) leaf(g, x, y, len*.5, wid*.5, ang + s*1.55, l*.9, {...o, lobes:0});
  }
  g.save(); g.translate(x, y); g.rotate(ang);
  const shape = k=>{
    g.beginPath(); g.moveTo(0, 0);
    g.bezierCurveTo(wid*k, -len*.22, wid*k*.92, -len*tip, 0, -len*(.5 + .5*k));
    g.bezierCurveTo(-wid*k*.92, -len*tip, -wid*k, -len*.22, 0, len*(1-k)*-.5);
    g.closePath();
  };
  shape(1); g.fillStyle = ink(l, edge ? 1 : m); g.fill();
  if(edge){ shape(.78); g.fillStyle = ink(l*.96, 0); g.fill(); }
  if(centre){ shape(.52); g.fillStyle = ink(l*1.06, 1); g.fill(); }
  /* one half a little darker, so the leaf reads as folded along its midrib */
  g.save(); shape(1); g.clip(); g.fillStyle = "rgba(0,0,0,.13)"; g.fillRect(0, -len, wid*1.2, len); g.restore();
  if(vein){
    g.strokeStyle = `rgba(255,255,255,.2)`; g.lineWidth = Math.max(1, wid*.07);
    g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -len*.94); g.stroke();
    g.lineWidth = Math.max(.6, wid*.035);
    for(let i = 1; i < 5; i++) for(const s of [1, -1]){
      g.beginPath(); g.moveTo(0, -len*i/5.4); g.lineTo(s*wid*.7*Math.sin(Math.PI*i/5.6), -len*(i/5.4 + .13)); g.stroke();
    }
  }
  g.restore();
}
function stemLine(g, x0, y0, x1, y1, w, l = .55){
  g.strokeStyle = ink(l); g.lineWidth = w; g.lineCap = "round";
  g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
}
/* a small flower seen from the front: n petals round a centre */
function floret(g, x, y, r, n, l, o = {}){
  const {m = 0, eye = .22, eyeM = 1, eyeL = .7, rot = 0, pw = .55, notch = false} = o;
  g.save(); g.translate(x, y); g.rotate(rot);
  for(let i = 0; i < n; i++){
    g.rotate(TAU/n);
    g.fillStyle = ink(l*(.9 + .1*((i*7)%3)/2), m);
    g.beginPath();
    g.ellipse(0, -r*.56, r*pw*Math.min(1, 3.2/n + .25), r*.46, 0, 0, TAU);
    g.fill();
    if(notch){ g.fillStyle = "rgba(0,0,0,.1)"; g.beginPath(); g.ellipse(0, -r*.3, r*.06, r*.28, 0, 0, TAU); g.fill(); }
  }
  if(eye > 0){ g.fillStyle = ink(eyeL, eyeM); g.beginPath(); g.arc(0, 0, r*eye, 0, TAU); g.fill(); }
  g.restore();
}

/* ---------- foliage ---------- */
/* A woody shoot the way a shrub carries one: a leader with side shoots leaving
   it at intervals, leaves set along each in pairs (`opp`) or alternately, some
   turned edge-on, the ones behind in shade. Drawn in two passes, far leaves
   first, so the card has depth of its own.
     len    leaf length as a share of the card     asp   leaf width / length
     gap    spacing of leaves along a shoot, in leaf lengths
     sides  side shoots      sub    side shoots carry their own
     lobes  three-lobed leaves (ninebark, currant, viburnum) */
function twig(o){
  return (g, N, r)=>{
    const {len = .15, asp = .55, gap = .5, sides = 5, sub = false, opp = false, lobes = 0, edge = false, angle = .95, tip = .75, lean = .75} = o;
    const shoots = [];
    const grow = (x0, y0, ang, L, depth)=>{
      /* a gentle curve: three points */
      const bendA = ang + (r() - .5)*.35, xm = x0 + Math.sin(ang)*L*.5, ym = y0 - Math.cos(ang)*L*.5;
      const x1 = xm + Math.sin(bendA)*L*.5, y1 = ym - Math.cos(bendA)*L*.5;
      shoots.push({x0, y0, xm, ym, x1, y1, ang, bendA, L, depth});
      if(depth === 0 || (sub && depth === 1)){
        const k = depth ? 2 : sides;
        for(let i = 0; i < k; i++){
          const t = depth ? .35 + .3*i : .1 + .68*(i + .5)/k, sd = (i%2 ? 1 : -1)*(depth && ang < 0 ? -1 : 1);
          const px = t < .5 ? x0 + (xm - x0)*t*2 : xm + (x1 - xm)*(t - .5)*2, py = t < .5 ? y0 + (ym - y0)*t*2 : ym + (y1 - ym)*(t - .5)*2;
          grow(px, py, ang + sd*lean*(1 - t*.3) + (r() - .5)*.2, L*(depth ? .5 : .62*(1 - t*.55))*(.85 + r()*.3), depth + 1);
        }
      }
    };
    grow(N/2, N*.995, (r() - .5)*.06, N*(.93 - len*.8), 0);
    const leaves = [];
    for(const s of shoots){
      const at = t=>t < .5 ? [s.x0 + (s.xm - s.x0)*t*2, s.y0 + (s.ym - s.y0)*t*2, s.ang] : [s.xm + (s.x1 - s.xm)*(t - .5)*2, s.ym + (s.y1 - s.ym)*(t - .5)*2, s.bendA];
      const ll0 = N*len*(s.depth ? .88 : 1), step = ll0*gap/Math.max(1, s.L);
      let k = 0;
      for(let t = (s.depth ? .12 : .06) + step*r()*.5; t < .97; t += step*(.8 + r()*.4), k++){
        const [x, y, a] = at(t);
        for(const sd of opp ? [1, -1] : [k%2 ? 1 : -1]){
          /* leaves near the tip are younger: smaller and held closer to the shoot */
          const ll = ll0*(.72 + .28*Math.sin(Math.PI*Math.min(1, .15 + t)))*(.85 + r()*.3);
          leaves.push({x, y, a:a + sd*(angle - t*.35) + (r() - .5)*.4, ll, w:asp*(r() < .3 ? .45 + r()*.3 : .85 + r()*.3), l:.5 + r()*.42, z:r()});
        }
      }
      const [x, y, a] = at(1);
      leaves.push({x, y, a:a + (r() - .5)*.3, ll:ll0*.9, w:asp, l:.82 + r()*.14, z:1});
    }
    /* far leaves, darker; then the wood; then the near leaves */
    leaves.sort((p, q)=>p.z - q.z);
    const cut = Math.floor(leaves.length*.4);
    leaves.slice(0, cut).forEach(f=>leaf(g, f.x, f.y, f.ll, f.ll*f.w, f.a, f.l*.74, {edge, lobes, tip, vein:false}));
    for(const s of shoots){
      g.strokeStyle = ink(.4); g.lineCap = "round"; g.lineWidth = N*(s.depth === 0 ? .013 : s.depth === 1 ? .009 : .006);
      g.beginPath(); g.moveTo(s.x0, s.y0); g.quadraticCurveTo(s.xm, s.ym, s.x1, s.y1); g.stroke();
    }
    leaves.slice(cut).forEach(f=>leaf(g, f.x, f.y, f.ll, f.ll*f.w, f.a, f.l, {edge, lobes, tip}));
  };
}
/* The end of a leafy shoot looked at from its tip: rings of leaves round the
   bud, the oldest lowest and widest. `young` paints the innermost ring in the
   second colour (a spirea's coppery new growth).
     n      leaves in the outer ring       rings   how many rings
     asp    leaf width / length            tip     where a leaf is widest
     three  leaves in threes (Gro-Low)     lobes   three-lobed leaves */
function whorl(o){
  return (g, N, r)=>{
    const {n = 6, rings = 3, asp = .5, tip = .75, lobes = 0, three = false, edge = false, young = false, teeth = 0} = o;
    for(let k = 0; k < rings; k++){
      const m = Math.max(3, Math.round(n*(1 - .16*k))), R = N*.485*(1 - .8*k/rings);
      for(let i = 0; i < m; i++){
        const a = (i + (k%2)*.5 + (r() - .5)*.35)/m*TAU, L = R*(.84 + .16*r()), l = .5 + .36*(k + 1)/rings + (r() - .5)*.18;
        const x = N/2 + Math.sin(a)*R*.06, y = N/2 - Math.cos(a)*R*.06, w = asp*(r() < .25 ? .6 : 1);
        /* each leaf throws shade on the ring below */
        if(k) { g.save(); g.globalCompositeOperation = "source-atop"; leafShade(g, x, y, L*1.05, L*w*1.25, a + .1); g.restore(); }
        const opt = {edge, tip, lobes, m:young && k === rings - 1 ? 1 : young && k === rings - 2 ? .45 : 0, vein:N > 128};
        if(three){ for(const s of [-.95, .95, 0]) leaf(g, x + Math.sin(a)*L*.34, y - Math.cos(a)*L*.34, L*(s ? .5 : .64), L*.4, a + s, l*(s ? .9 : 1), opt); }
        else leaf(g, x, y, L, L*w, a, l, opt);
      }
    }
  };
}
function leafShade(g, x, y, len, wid, ang){
  g.save(); g.translate(x, y); g.rotate(ang); g.fillStyle = "rgba(0,0,0,.28)";
  g.beginPath(); g.ellipse(0, -len*.5, wid*.5, len*.52, 0, 0, TAU); g.fill(); g.restore();
}
/* a pinnate leaf: leaflets in pairs along a midrib; `sub` makes each one a small frond */
function compound(o){
  return (g, N, r)=>{
    const {pairs = 9, asp = .26, len = .26, sub = 0, taper = .5, three = false, lance = false} = o;
    const frond = (x0, y0, ang, L, P, scale, depth)=>{
      const x1 = x0 + Math.sin(ang)*L, y1 = y0 - Math.cos(ang)*L;
      stemLine(g, x0, y0, x1, y1, Math.max(1, N*.009*scale), .5);
      for(let i = 0; i < P; i++){
        const t = .16 + .8*i/P, k = lance ? Math.pow(Math.sin(Math.PI*Math.min(1, t*.95 + .1)), .7) : 1 - taper*t, px = x0 + (x1-x0)*t, py = y0 + (y1-y0)*t;
        for(const s of [1, -1]){
          const a = ang + s*(1.15 - t*.35) + (r() - .5)*.12, ll = N*len*scale*k;
          if(depth < sub) frond(px, py, a, ll*1.25, Math.max(4, Math.round(P*.6)), scale*.42, depth + 1);
          else leaf(g, px, py, ll, ll*asp, a, .6 + r()*.32, {vein:depth === 0});
        }
      }
      const ll = N*len*scale*(1 - taper)*1.2;
      leaf(g, x1, y1, ll, ll*asp, ang, .85, {vein:depth === 0});
    };
    if(three) for(const a of [-.75, 0, .75]) frond(N/2, N*.99, a, N*(a ? .62 : .8), pairs, a ? .8 : 1, 0);
    else frond(N/2, N*.99, 0, N*.86, pairs, 1, 0);
  };
}
/* A hosta's blade on its own, filling the card: heart-shaped at the stalk,
   deeply ribbed, the variegation ragged where the two colours meet. */
function hostaBlade(o){
  return (g, N, r)=>{
    const {variegation = "none"} = o, cx = N/2, W = N*.49, rag = Array.from({length:40}, ()=>r());
    const half = t=>Math.pow(Math.sin(Math.PI*Math.pow(c01(t*.97 + .03), .6)), .72);
    const shape = (k, ragged)=>{
      g.beginPath(); g.moveTo(cx, N*(ragged ? .97 : .93));
      for(const s of [1, -1]){
        const pts = []; for(let i = 0; i <= 39; i++){ const t = i/39, j = ragged ? 1 - .16*rag[(i*7 + (s > 0 ? 0 : 11))%40] : 1; pts.push([cx + s*W*half(t)*k*j, N*(.985 - t*.975*(ragged ? .93 : 1))]); }
        if(s < 0) pts.reverse(); for(const q of pts) g.lineTo(...q);
      }
      g.closePath();
    };
    shape(1); g.fillStyle = ink(.78, variegation === "edge" ? 1 : 0); g.fill();
    if(variegation === "edge"){ shape(.8, true); g.fillStyle = ink(.76, 0); g.fill(); }
    if(variegation === "centre"){ shape(.6, true); g.fillStyle = ink(.86, 1); g.fill(); }
    if(variegation === "flame"){ shape(.42, true); g.fillStyle = ink(.78, .45); g.fill(); shape(.24, true); g.fillStyle = ink(.9, 1); g.fill(); }
    g.save(); shape(1); g.clip();
    /* ribs: each bay between two sunken veins is lit along its crest */
    for(let i = -7; i <= 7; i++){
      const path = k=>{ g.beginPath(); g.moveTo(cx, N*.97); g.bezierCurveTo(cx + W*k*1.45, N*.72, cx + W*k*1.15, N*.3, cx, N*.01); g.stroke(); };
      g.strokeStyle = "rgba(255,255,255,.13)"; g.lineWidth = N*.024; path((i + .5)/7.4);
      g.strokeStyle = i ? "rgba(0,0,0,.26)" : "rgba(255,255,255,.28)"; g.lineWidth = N*(i ? .01 : .016); path(i/7.4);
    }
    const gr = g.createLinearGradient(0, N, 0, 0); gr.addColorStop(0, "rgba(0,0,0,.22)"); gr.addColorStop(.35, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, N, N);
    g.restore();
  };
}
/* one flower hanging from a hosta's scape: a slim funnel with a flared, split lip */
function bell(){
  return (g, N)=>{
    g.fillStyle = ink(.8); g.beginPath(); g.moveTo(N*.44, N); g.bezierCurveTo(N*.4, N*.7, N*.2, N*.55, N*.1, N*.06);
    g.lineTo(N*.27, N*.16); g.lineTo(N*.5, N*.01); g.lineTo(N*.73, N*.16); g.lineTo(N*.9, N*.06); g.bezierCurveTo(N*.8, N*.55, N*.6, N*.7, N*.56, N); g.fill();
    g.strokeStyle = "rgba(0,0,0,.16)"; g.lineWidth = N*.03; for(const k of [-1, 1]){ g.beginPath(); g.moveTo(N*.5, N*.9); g.quadraticCurveTo(N*(.5 + k*.1), N*.5, N*(.5 + k*.22), N*.16); g.stroke(); }
  };
}
/* grass flowers. finger: one slim silky raceme; spray: a soft tuft of spikelets;
   haze: hair-fine branches beaded with seed (switchgrass) */
function spikelets(o){
  return (g, N, r)=>{
    const {kind = "spray"} = o;
    if(kind === "haze"){
      for(let i = 0; i < 9; i++){
        const a = (i/8 - .5)*1.5 + (r() - .5)*.15, L = N*(.6 + .36*r()), x = N/2 + Math.sin(a)*L*.75, y = N - Math.cos(a)*L;
        g.strokeStyle = ink(.55); g.lineWidth = N*.01; g.beginPath(); g.moveTo(N/2, N); g.quadraticCurveTo(N/2, N - L*.5, x, y); g.stroke();
        for(let j = 0; j < 11; j++){ const t = .35 + .65*j/10, px = (1-t)*(1-t)*N/2 + 2*(1-t)*t*N/2 + t*t*x, py = (1-t)*(1-t)*N + 2*(1-t)*t*(N - L*.5) + t*t*y; g.fillStyle = ink(.65 + .35*r()); g.beginPath(); g.ellipse(px + (r() - .5)*N*.1, py + (r() - .5)*N*.06, N*.013, N*.024, a, 0, TAU); g.fill(); }
      }
      return;
    }
    const n = kind === "finger" ? 70 : 90;
    stemLine(g, N/2, N, N/2, N*.05, N*.03, .6);
    for(let i = 0; i < n; i++){
      const t = i/n, w = N*(kind === "finger" ? .3 : .42)*Math.pow(Math.sin(Math.PI*Math.min(1, t*.9 + .08)), .6), y = N*(1 - t*.95), s = i%2 ? 1 : -1, a = s*(.3 + .35*r());
      g.strokeStyle = ink(.58 + .42*r()); g.lineWidth = N*.035; g.lineCap = "round"; g.beginPath(); g.moveTo(N/2, y); g.lineTo(N/2 + s*w*(.5 + .5*r()), y - Math.abs(w)*(.7 + .5*r())); g.stroke();
    }
  };
}
/* a lily's tepal: pointed, widest past the middle, the throat in the second
   colour. edge: the second colour runs up the margin instead (Stargazer) */
function tepal(o = {}){
  return (g, N, r)=>{
    const {edge = false, throat = .3, freckles = false} = o, cx = N/2, W = N*.48;
    const shape = k=>{ g.beginPath(); g.moveTo(cx - W*.2*k, N); g.bezierCurveTo(cx - W*.75*k, N*.8, cx - W*1.12*k, N*.34, cx, N*(.01 + (1 - k)*.2)); g.bezierCurveTo(cx + W*1.12*k, N*.34, cx + W*.75*k, N*.8, cx + W*.2*k, N); g.closePath(); };
    shape(1); g.fillStyle = ink(.9, edge ? 1 : 0); g.fill();
    if(edge){ g.save(); g.filter = `blur(${N*.03}px)`; shape(.74); g.fillStyle = ink(.82, 0); g.fill(); g.restore(); }
    g.save(); g.globalCompositeOperation = "source-atop";
    if(!edge){ const gr = g.createLinearGradient(0, N, 0, 0); gr.addColorStop(0, ink(.82, 1)); gr.addColorStop(Math.min(1, throat*.7), ink(.86, 1)); if(throat < .7) gr.addColorStop(throat*1.4, "rgba(220,0,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, N, N); }
    if(freckles) for(let i = 0; i < 26; i++){ g.fillStyle = "rgba(90,0,0,.6)"; g.beginPath(); g.arc(cx + (r() - .5)*W*.9, N*(.45 + .5*r()), N*.014, 0, TAU); g.fill(); }
    g.strokeStyle = "rgba(255,255,255,.28)"; g.lineWidth = N*.05; g.beginPath(); g.moveTo(cx, N); g.lineTo(cx, N*.12); g.stroke();
    g.strokeStyle = "rgba(0,0,0,.12)"; g.lineWidth = N*.018;
    for(const k of [-.62, -.3, .3, .62]){ g.beginPath(); g.moveTo(cx + W*k*.2, N); g.quadraticCurveTo(cx + W*k*1.1, N*.5, cx + W*k*.35, N*.1); g.stroke(); }
    g.restore();
  };
}
/* an open five-pointed flower seen face on (balloon flower, stonecrop, gas plant);
   point: how sharply the lobes end, join: how far they are fused into a cup */
function star5({n = 5, point = .8, join = .45, eye = .1, veins = true} = {}){
  return (g, N)=>{
    const c = N/2, R = N*.48;
    g.fillStyle = ink(.86); g.beginPath();
    for(let i = 0; i < n; i++){
      const a = i/n*TAU - Math.PI/2, h = Math.PI/n, at = (t, k)=>[c + Math.cos(a + t*h)*R*k, c + Math.sin(a + t*h)*R*k];
      if(!i) g.moveTo(...at(-1, join));
      g.bezierCurveTo(...at(-.95, join + .3*(1 - point) + .12), ...at(-.5*(1 - point) - .2, .9), ...at(0, 1)); g.bezierCurveTo(...at(.5*(1 - point) + .2, .9), ...at(.95, join + .3*(1 - point) + .12), ...at(1, join));
    }
    g.fill(); g.save(); g.globalCompositeOperation = "source-atop";
    const gr = g.createRadialGradient(c, c, 0, c, c, R); gr.addColorStop(0, "rgba(0,0,0,.3)"); gr.addColorStop(.5, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, N, N);
    if(veins){ g.strokeStyle = "rgba(0,0,0,.2)"; g.lineWidth = N*.012; for(let i = 0; i < n*3; i++){ const a = i/(n*3)*TAU - Math.PI/2; g.beginPath(); g.moveTo(c, c); g.lineTo(c + Math.cos(a)*R*.85, c + Math.sin(a)*R*.85); g.stroke(); } }
    g.restore(); g.fillStyle = ink(.9, 1); g.beginPath(); g.arc(c, c, R*eye, 0, TAU); g.fill();
  };
}
/* hair-fine branching stems ending in scattered specks of flower */
function mist(){
  return (g, N, r)=>{
    const tw = (x, y, a, L, d)=>{ const ex = x + Math.sin(a)*L, ey = y - Math.cos(a)*L; g.strokeStyle = ink(.5); g.lineWidth = N*.005*(d + 1); g.beginPath(); g.moveTo(x, y); g.lineTo(ex, ey); g.stroke();
      if(!d){ g.fillStyle = ink(.8 + .2*r()); g.beginPath(); g.arc(ex, ey, N*(.014 + .009*r()), 0, TAU); g.fill(); return; } for(const k of [-1, .1, 1]) tw(ex, ey, a + k*(.45 + .35*r()), L*(.62 + .25*r()), d - 1); };
    tw(N/2, N, 0, N*.25, 4);
  };
}
/* a stonecrop's shoot: plump needles packed round a short stem */
function sedumShoot(){
  return (g, N, r)=>{
    for(let i = 0; i < 46; i++){ const t = i/45, s = i%2 ? 1 : -1, y = N*(1 - t*.78), a = s*(1.15 - .95*t*r() - .2*t), L = N*(.36 - .14*t);
      g.save(); g.translate(N/2, y); g.rotate(a*(.5 + .5*r())); g.fillStyle = ink(.5 + .42*t + .12*r()); g.beginPath(); g.ellipse(0, -L/2, N*.042, L/2, 0, 0, TAU); g.fill(); g.restore(); }
  };
}
/* a single hanging heart with its two-coloured drop */
function heart(){
  return (g, N)=>{
    g.fillStyle = ink(.86); g.beginPath(); g.moveTo(N*.5, N*.84); g.bezierCurveTo(N*.3, N*.62, N*.02, N*.52, N*.06, N*.24); g.bezierCurveTo(N*.1, N*.02, N*.42, N*.02, N*.5, N*.14); g.bezierCurveTo(N*.58, N*.02, N*.9, N*.02, N*.94, N*.24); g.bezierCurveTo(N*.98, N*.52, N*.7, N*.62, N*.5, N*.84); g.fill();
    g.fillStyle = ink(.95, 1); g.beginPath(); g.ellipse(N*.5, N*.84, N*.07, N*.15, 0, 0, TAU); g.fill(); g.strokeStyle = "rgba(0,0,0,.18)"; g.lineWidth = N*.03; g.beginPath(); g.moveTo(N*.5, N*.14); g.lineTo(N*.5, N*.74); g.stroke();
  };
}
/* one leaflet, wedge-shaped with rounded lobes (columbine) or cut into fingers (bleeding heart) */
function lobeLeaf({cut = false}){
  return (g, N)=>{
    const lobes = cut ? [[-.85, .62], [-.42, .8], [0, .96], [.42, .8], [.85, .62]] : [[-.62, .78], [0, .92], [.62, .78]];
    for(const [a, L] of lobes){ g.save(); g.translate(N/2, N*(cut ? .8 : .97)); g.rotate(a); g.fillStyle = ink(.78); g.beginPath(); g.ellipse(0, -N*L*.5, N*(cut ? .085 : .2), N*L*.5, 0, 0, TAU); g.fill(); g.restore(); }
    g.save(); g.globalCompositeOperation = "source-atop"; for(const [a, L] of lobes){ g.strokeStyle = "rgba(0,0,0,.2)"; g.lineWidth = N*.018; g.beginPath(); g.moveTo(N/2, N*.95); g.lineTo(N/2 + Math.sin(a)*N*L*.8, N*.95 - Math.cos(a)*N*L*.85); g.stroke(); } g.restore();
  };
}
function stamen(){ return (g, N)=>{ stemLine(g, N/2, N, N/2, N*.1, N*.3, .9); g.fillStyle = ink(.3, 1); g.beginPath(); g.ellipse(N/2, N*.1, N*.46, N*.09, 0, 0, TAU); g.fill(); }; }
/* a ribbon leaf's surface: keeled, finely veined, filling the card */
function bladeFill({stripe = false}){
  return (g, N)=>{
    g.fillStyle = ink(.8); g.fillRect(0, 0, N, N);
    g.fillStyle = "rgba(0,0,0,.16)"; g.fillRect(N/2, 0, N/2, N);
    if(stripe){ g.fillStyle = ink(.9, 1); g.fillRect(0, 0, N*.3, N); g.fillRect(N*.62, 0, N*.16, N); }
    g.fillStyle = "rgba(255,255,255,.2)"; g.fillRect(N*.46, 0, N*.08, N);
    g.fillStyle = "rgba(0,0,0,.1)"; for(const x of [.2, .34, .7, .84]) g.fillRect(N*x, 0, N*.03, N);
  };
}
/* one long blade, base at the bottom */
function strap(o){
  return (g, N)=>{
    const {variegation = "none", wide = .1} = o;
    const w = N*wide, top = N*.02;
    const shape = k=>{
      g.beginPath(); g.moveTo(N/2 - w*.55*k, N);
      g.bezierCurveTo(N/2 - w*k, N*.6, N/2 - w*.7*k, N*.25, N/2, top + (1-k)*N*.1);
      g.bezierCurveTo(N/2 + w*.7*k, N*.25, N/2 + w*k, N*.6, N/2 + w*.55*k, N);
      g.closePath();
    };
    shape(1); g.fillStyle = ink(.82, variegation === "edge" ? 1 : 0); g.fill();
    if(variegation === "edge"){ shape(.62); g.fillStyle = ink(.78, 0); g.fill(); }
    if(variegation === "stripe"){ shape(.34); g.fillStyle = ink(.9, 1); g.fill(); }
    g.save(); shape(1); g.clip();
    g.fillStyle = "rgba(0,0,0,.14)"; g.fillRect(N/2, 0, w*1.2, N);
    g.strokeStyle = "rgba(255,255,255,.2)"; g.lineWidth = Math.max(1, w*.12);
    g.beginPath(); g.moveTo(N/2, N); g.lineTo(N/2, top); g.stroke();
    g.strokeStyle = "rgba(0,0,0,.12)"; g.lineWidth = 1;
    for(const k of [-.5, .5]){ g.beginPath(); g.moveTo(N/2 + w*k*.6, N); g.lineTo(N/2 + w*k*.3, N*.2); g.stroke(); }
    g.restore();
  };
}
/* a rounded, scalloped leaf on a stalk; `overlay` paints silver between the veins */
function ruffled(o){
  return (g, N, r)=>{
    const {overlay = false, lobes = 7} = o;
    const cx = N/2, cy = N*.47, R = N*.44;
    stemLine(g, cx, N, cx, cy + R*.5, N*.022, .5);
    const shape = k=>{
      g.beginPath();
      for(let i = 0; i <= 160; i++){
        const a = i/160*TAU - Math.PI/2, sinus = Math.pow(Math.max(0, Math.cos(a - Math.PI/2)), 10);
        const rr = R*k*(1 - .11*(1 - Math.abs(Math.cos(a*lobes/2 + .4))) - .05*Math.sin(a*lobes*2.5) - .5*sinus);
        g[i ? "lineTo" : "moveTo"](cx + Math.cos(a)*rr, cy + Math.sin(a)*rr);
      }
      g.closePath();
    };
    shape(1); g.fillStyle = ink(.74, 0); g.fill();
    if(overlay){ shape(.8); g.fillStyle = ink(.92, 1); g.fill(); }
    g.save(); shape(1); g.clip();
    for(let i = 0; i < lobes; i++){
      const a = -Math.PI/2 + (i - (lobes-1)/2)*TAU/(lobes + 1.5);
      g.strokeStyle = overlay ? ink(.5, 0) : "rgba(0,0,0,.22)"; g.lineWidth = N*(overlay ? .022 : .012);
      g.beginPath(); g.moveTo(cx, cy + R*.48); g.quadraticCurveTo(cx + Math.cos(a)*R*.5, cy + Math.sin(a)*R*.4 + R*.2, cx + Math.cos(a)*R*.95, cy + Math.sin(a)*R*.95); g.stroke();
    }
    for(let i = 0; i < 260; i++){ g.fillStyle = `rgba(${r() > .5 ? "255,255,255" : "0,0,0"},.05)`; g.fillRect(r()*N, r()*N, N*.03, N*.03); }
    g.restore();
  };
}
/* a tuft of fine grass blades fanning up from the base */
function blades(o){
  return (g, N, r)=>{
    const {n = 46, fan = .5, arch = .25, stripe = false} = o;
    for(let i = 0; i < n; i++){
      const a = (r() - .5)*2*fan, L = N*(.62 + r()*.36), bend = (a > 0 ? 1 : -1)*arch*(.4 + r())*N*.5;
      const x0 = N/2 + (r() - .5)*N*.1, x1 = x0 + Math.sin(a)*L + bend, y1 = N - Math.cos(a)*L*(1 - arch*.45);
      const cxp = x0 + Math.sin(a)*L*.55, cyp = N - Math.cos(a)*L*.75;
      g.strokeStyle = ink(.55 + r()*.4, stripe && r() > .45 ? 1 : 0); g.lineCap = "round";
      for(const [w, t1] of [[N*.016, .7], [N*.009, 1]]){
        g.lineWidth = w; g.beginPath(); g.moveTo(x0, N);
        g.quadraticCurveTo(cxp, cyp, x0 + (x1 - x0)*t1 + (1 - t1)*(cxp - x0)*.4, N + (y1 - N)*t1 + (1 - t1)*(cyp - N)*.3); g.stroke();
      }
    }
  };
}
/* a conifer branchlet: needles along a twig and its side shoots.
   needle: length; spread: how far needles stand off the twig (rad); flat keeps
   them in two ranks (yew, fir); tufts gathers long needles at the tips (pine);
   scales draws overlapping scale leaves instead (arborvitae, juniper). */
function conifer(o){
  return (g, N, r)=>{
    const {shoots = 7, needle = .05, spread = 1, step = .012, flat = false, tufts = false, scales = false, fan = .9, width = .006, reach = .6} = o;
    const twig = (x0, y0, ang, L, depth)=>{
      const x1 = x0 + Math.sin(ang)*L, y1 = y0 - Math.cos(ang)*L;
      stemLine(g, x0, y0, x1, y1, N*(scales ? .02 : .01)*(depth ? .7 : 1), scales ? .7 : .42);
      if(scales){
        /* braided scale leaves: overlapping diamonds along the shoot */
        for(let t = 0; t <= 1; t += .07){
          g.save(); g.translate(x0 + (x1 - x0)*t, y0 + (y1 - y0)*t); g.rotate(ang);
          g.fillStyle = ink(.6 + r()*.36); g.beginPath();
          g.moveTo(0, -N*.03); g.lineTo(N*.016, 0); g.lineTo(0, N*.018); g.lineTo(-N*.016, 0); g.fill(); g.restore();
        }
      } else if(!tufts){
        for(let t = .04; t <= 1; t += step/Math.max(.2, L/N)){
          const px = x0 + (x1 - x0)*t, py = y0 + (y1 - y0)*t;
          for(const s of flat ? [1, -1] : [1, -1, r() > .5 ? .35 : -.35]){
            const a = ang + s*spread*(.8 + r()*.4), l = N*needle*(.75 + r()*.5)*(1 - t*.25);
            g.strokeStyle = ink(.5 + r()*.48); g.lineWidth = N*width; g.lineCap = "round";
            g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.sin(a)*l, py - Math.cos(a)*l); g.stroke();
          }
        }
      }
      if(tufts || depth === 0){
        /* the tip: a brush of needles (pine) or the leading bud */
        const n = tufts ? 26 : 5, l0 = N*needle*(tufts ? 1 : .9);
        for(let i = 0; i < n; i++){
          const a = ang + (r() - .5)*(tufts ? 2.5 : 1.2), l = l0*(.7 + r()*.5);
          g.strokeStyle = ink(.55 + r()*.45); g.lineWidth = N*width; g.lineCap = "round";
          g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 + Math.sin(a)*l, y1 - Math.cos(a)*l); g.stroke();
        }
        if(tufts){ g.fillStyle = ink(.95, 0); g.beginPath(); g.ellipse(x1 + Math.sin(ang)*N*.025, y1 - Math.cos(ang)*N*.025, N*.008, N*.03, ang, 0, TAU); g.fill(); }
      }
      return [x1, y1];
    };
    const main = N*.9;
    twig(N/2, N*.99, 0, main, 0);
    for(let i = 0; i < shoots; i++){
      const t = .12 + .76*(i + .5)/shoots, side = i%2 ? 1 : -1, a = side*fan*(1 - t*.35) + (r() - .5)*.15;
      const L = N*reach*(1 - t*.6)*(.85 + r()*.3), y = N*.99 - main*t;
      const [x1, y1] = twig(N/2, y, a, L, 1);
      if(scales || o.fork) for(const s2 of [1, -1]) twig(N/2 + (x1 - N/2)*.5, y + (y1 - y)*.5, a + s2*.6, L*.45, 2);
    }
  };
}
/* One conifer shoot: a twig clothed in needles all round, a bud at its tip.
   Needles that point at the viewer are drawn short, so the shoot has roundness.
     needle  needle length as a share of the card     fwd  how far they sweep toward the tip (rad)
     tuft    long needles crowding the tip, a candle standing out of it (pine) */
/* a needled shoot seen end-on: needles ray out from the bud, the near ones shorter and paler */
function needleStar({n, width}){
  return (g, N, r)=>{
    const c = N/2; g.lineCap = "round";
    for(const [m, len, lum] of [[n, .48, .46], [n*.7, .36, .64], [n*.35, .2, .84]]) for(let i = 0; i < m; i++){
      const a = (i + r()*.7)/m*TAU, L = N*len*(.72 + .28*r()); g.strokeStyle = ink(lum + .16*r()); g.lineWidth = N*width;
      g.beginPath(); g.moveTo(c + Math.cos(a)*N*.03, c + Math.sin(a)*N*.03); g.lineTo(c + Math.cos(a)*L, c + Math.sin(a)*L); g.stroke();
    }
    g.fillStyle = ink(.8); g.beginPath(); g.arc(c, c, N*.035, 0, TAU); g.fill();
  };
}
function shoot(o){
  return (g, N, r)=>{
    const {needle = .13, fwd = .95, per = 46, width = .011, tuft = false} = o;
    const x0 = N/2, y0 = N*.995, y1 = N*(tuft ? .2 : .08);
    const rows = [];
    for(let i = 0; i < per; i++){
      const t = (i + r()*.8)/per, y = y0 + (y1 - y0)*t;
      for(let k = 0; k < (tuft ? 3 : 4); k++){
        /* where round the twig the needle stands: sideways (long) to toward-the-eye (short) */
        const turn = r()*TAU, sideK = Math.cos(turn), depth = Math.sin(turn);
        const len = N*needle*(.75 + .4*r())*(tuft ? .7 + .5*t : 1 - .2*t)*Math.sqrt(sideK*sideK + .12);
        const a = (sideK >= 0 ? 1 : -1)*fwd*(.75 + .4*r())*(tuft ? 1 - .35*t : 1);
        rows.push({y, a, len, l:.42 + .3*(depth*.5 + .5) + r()*.22, z:depth});
      }
    }
    rows.sort((p, q)=>p.z - q.z);
    const draw = f=>{
      g.strokeStyle = ink(f.l); g.lineWidth = N*width*(1 + .3*f.z); g.lineCap = "round";
      g.beginPath(); g.moveTo(x0, f.y); g.lineTo(x0 + Math.sin(f.a)*f.len, f.y - Math.cos(f.a)*f.len); g.stroke();
    };
    const half = Math.floor(rows.length/2);
    rows.slice(0, half).forEach(draw);
    stemLine(g, x0, y0, x0, y1, N*.02, .36);
    rows.slice(half).forEach(draw);
    if(tuft){
      /* the candle: this year's growth, pale, with short needles pressed to it */
      stemLine(g, x0, y1, x0, N*.04, N*.022, .8);
      for(let i = 0; i < 16; i++){ const y = y1 - (y1 - N*.05)*r(), s = r() > .5 ? 1 : -1; draw({y, a:s*.35, len:N*.05, l:.85, z:0}); }
    } else { g.fillStyle = ink(.78); g.beginPath(); g.ellipse(x0, y1 - N*.012, N*.016, N*.026, 0, 0, TAU); g.fill(); }
  };
}

/* ---------- flowers ---------- */
function daisy(o){
  return (g, N, r)=>{
    const {n = 16, double = false, eye = .2, pw = .32, tips = false} = o;
    const rows = double ? [[1, n], [.78, n], [.55, Math.round(n*.7)]] : tips ? [[1, n, 1], [.66, n, 0]] : [[1, n]];
    /* tipped daisies spend the second colour on the petal ends, so their eye is a dark shade of the first */
    rows.forEach(([k, cnt, m = 0], j)=>floret(g, N/2, N/2, N*.48*k, cnt, .78 + (tips ? 0 : j*.09), {eye:0, rot:tips ? .4 : j*.3 + r(), pw, notch:!tips || j === 1, m}));
    const R = N*.48*(double ? eye*.6 : eye), em = tips ? 0 : 1, dim = tips ? .4 : 1;
    g.fillStyle = ink(.6*dim, em); g.beginPath(); g.arc(N/2, N/2, R, 0, TAU); g.fill();
    for(let i = 0; i < 90; i++){
      const a = i*2.39996, d = R*Math.sqrt(i/90);
      g.fillStyle = ink((.5 + .5*(i%3)/2)*dim, em); g.beginPath(); g.arc(N/2 + Math.cos(a)*d, N/2 + Math.sin(a)*d, R*.07, 0, TAU); g.fill();
    }
  };
}
/* a flower spike, seen from the side */
function spike(o){
  return (g, N, r)=>{
    const {loose = false} = o;
    stemLine(g, N/2, N, N/2, N*.05, N*.014, .45);
    if(loose){
      for(let i = 0; i < 9; i++){
        const y = N*(.9 - i*.085), L = N*.26*(1 - i/11);
        for(const s of [1, -1]){
          const x1 = N/2 + s*L, y1 = y - L*.9;
          stemLine(g, N/2, y, x1, y1, N*.008, .45);
          for(let k = 0; k < 6; k++){
            const t = .3 + .7*k/6;
            floret(g, N/2 + (x1 - N/2)*t + (r() - .5)*N*.03, y + (y1 - y)*t, N*.03, 4, .7 + r()*.3, {eye:0, rot:r()*6});
          }
        }
      }
    }
    const rows = loose ? 16 : 34;
    for(let i = 0; i < rows; i++){
      const t = i/rows, y = N*(.86 - t*.8), w = N*(loose ? .05 : .115)*Math.pow(1 - t, .55) + N*.012;
      const cnt = loose ? 2 : 5;
      for(let k = 0; k < cnt; k++){
        const x = N/2 + ((k + .5)/cnt - .5)*2*w + (r() - .5)*N*.02;
        floret(g, x, y + (r() - .5)*N*.02, N*(loose ? .028 : .034)*(1 - t*.4), 4, .62 + r()*.38, {eye:0, rot:r()*6, pw:.7});
      }
    }
  };
}
/* a six-tepal trumpet seen down its throat (daylily, lily) */
function trumpet(o){
  return (g, N)=>{
    const {eye = .32, recurved = false} = o;
    for(const [k, rot, l] of [[1, 0, .78], [.92, TAU/6, .9]]) for(let i = 0; i < 3; i++){
      const a = rot + i*TAU/3;
      g.save(); g.translate(N/2, N/2); g.rotate(a);
      g.fillStyle = ink(l, 0); g.beginPath(); g.moveTo(0, 0);
      g.bezierCurveTo(N*.2*k, -N*.12, N*(recurved ? .12 : .17)*k, -N*.4*k, 0, -N*.48*k);
      g.bezierCurveTo(-N*(recurved ? .12 : .17)*k, -N*.4*k, -N*.2*k, -N*.12, 0, 0); g.fill();
      g.strokeStyle = "rgba(255,255,255,.25)"; g.lineWidth = N*.012; g.beginPath(); g.moveTo(0, -N*.05); g.lineTo(0, -N*.42*k); g.stroke();
      g.restore();
    }
    const grad = g.createRadialGradient(N/2, N/2, 0, N/2, N/2, N*eye);
    grad.addColorStop(0, ink(.7, 1)); grad.addColorStop(.7, ink(.75, 1)); grad.addColorStop(1, "rgba(190,255,0,0)");
    g.fillStyle = grad; g.beginPath(); g.arc(N/2, N/2, N*eye, 0, TAU); g.fill();
    for(let i = 0; i < 6; i++){
      const a = i*TAU/6 + .3;
      stemLine(g, N/2, N/2, N/2 + Math.cos(a)*N*.13, N/2 + Math.sin(a)*N*.13, N*.008, .95);
      g.fillStyle = ink(.4, 1); g.beginPath(); g.arc(N/2 + Math.cos(a)*N*.13, N/2 + Math.sin(a)*N*.13, N*.016, 0, TAU); g.fill();
    }
  };
}
/* half-width of a panicle at distance d (0 tip … 1 base) down its length */
const coneHalf = d=>(.03 + .37*Math.pow(d, .75))*(1 - .55*Math.pow(Math.max(0, (d - .8)/.2), 2));
/* many small florets packed into a head. shape: "dome" (side view, flat base),
   "round" (ball), "flat" (top view, ragged disc), "cone" (panicle, side view) */
function cluster(o){
  return (g, N, r)=>{
    const {shape = "round", size = .07, petals = 5, n = 150, eye = .2, gradient = false, gaps = 0, wide = 1} = o;
    const pts = [];
    let guard = 0;
    while(pts.length < n && guard++ < n*40){
      const x = r(), y = r();
      let ok;
      if(shape === "dome"){ const dx = (x - .5)/.47, dy = (y - .92)/.82; ok = y < .94 && dx*dx + dy*dy < 1; }
      else if(shape === "cone"){ const d = (y - .04)/.92; ok = d > 0 && d < 1 && Math.abs(x - .5) < coneHalf(d)*wide; }
      else { const dx = (x - .5)/.46, dy = (y - .5)/.46, d = dx*dx + dy*dy; ok = d < 1 - (shape === "flat" ? .22*r() : 0); }
      if(ok && (!gaps || r() > gaps)) pts.push([x, y]);
    }
    /* paint back to front so the lit florets sit on top */
    pts.sort((a, b)=>(shape === "flat" || shape === "round" ? Math.hypot(b[0] - .5, b[1] - .5) - Math.hypot(a[0] - .5, a[1] - .5) : a[1] - b[1]));
    if(shape !== "flat"){ g.fillStyle = ink(.42, gradient ? .6 : 0); g.beginPath();
      if(shape === "dome") g.ellipse(N/2, N*.92, N*.4, N*.72, 0, Math.PI, TAU);
      else if(shape === "cone"){ g.moveTo(N/2, N*.06);
        for(let i = 1; i <= 20; i++) g.lineTo(N*(.5 + coneHalf(i/20)*wide*.9), N*(.04 + .92*i/20));
        for(let i = 20; i >= 1; i--) g.lineTo(N*(.5 - coneHalf(i/20)*wide*.9), N*(.04 + .92*i/20)); }
      else g.arc(N/2, N/2, N*.4, 0, TAU);
      g.fill(); }
    for(const [x, y] of pts){
      const m = gradient ? c01((y - .1)/.8 + (r() - .5)*.25) : 0;
      floret(g, x*N, y*N, N*size*(.8 + r()*.4), petals, .66 + r()*.34, {m, eye, eyeM:gradient ? m : 1, eyeL:.55, rot:r()*6, pw:.62});
    }
  };
}
/* One cluster on a hydrangea head: sterile florets of four broad sepals,
   overlapping at every angle, some turned edge-on, the ones behind in shade,
   with the tiny fertile buds showing in the gaps. `age` sets how far the
   cluster has gone toward the plant's second colour. */
function florets4(o){
  return (g, N, r)=>{
    const {age = 0, n = 11} = o, pts = [];
    let guard = 0;
    while(pts.length < n && guard++ < 600){
      const a = r()*TAU, d = Math.sqrt(r())*.33, x = .5 + Math.cos(a)*d, y = .5 + Math.sin(a)*d;
      if(pts.every(q=>Math.hypot(q[0] - x, q[1] - y) > .13)) pts.push([x, y, r()]);
    }
    /* fertile buds: a stipple behind the florets */
    for(let i = 0; i < 70; i++){
      const a = r()*TAU, d = Math.sqrt(r())*.36;
      g.fillStyle = ink(.42 + r()*.2, c01(age + .2)); g.beginPath(); g.arc(N*(.5 + Math.cos(a)*d), N*(.5 + Math.sin(a)*d), N*.014, 0, TAU); g.fill();
    }
    pts.sort((p, q)=>p[2] - q[2]);
    pts.forEach(([x, y, z], i)=>{
      const m = c01(age + (r() - .5)*.3), R = N*(.115 + r()*.045), rot = r()*TAU, lit = .6 + .4*(i/(pts.length - 1 || 1));
      /* florets face every way: squash some toward edge-on */
      const tilt = r() < .35 ? .45 + r()*.3 : .85 + r()*.15, ta = r()*TAU;
      g.save(); g.translate(x*N, y*N); g.rotate(ta); g.scale(1, tilt); g.rotate(rot);
      for(let k = 0; k < 4; k++){
        g.rotate(TAU/4 + (r() - .5)*.12);
        const l = lit*(.78 + .22*r());
        g.fillStyle = ink(l, m); g.beginPath();
        g.moveTo(0, 0); g.bezierCurveTo(R*.82, -R*.2, R*.78, -R*1.08, 0, -R*(.95 + .1*r())); g.bezierCurveTo(-R*.78, -R*1.08, -R*.82, -R*.2, 0, 0); g.fill();
        /* a sepal overlaps its neighbour: shade down one edge, a faint midrib */
        g.strokeStyle = "rgba(0,0,0,.13)"; g.lineWidth = N*.01; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-R*.82, -R*.2, -R*.78, -R*1.08, 0, -R); g.stroke();
        g.strokeStyle = "rgba(255,255,255,.14)"; g.lineWidth = N*.006; g.beginPath(); g.moveTo(0, -R*.15); g.lineTo(0, -R*.78); g.stroke();
      }
      g.fillStyle = ink(.45*lit + .2, c01(m + .25)); g.beginPath(); g.arc(0, 0, R*.14, 0, TAU); g.fill();
      g.restore();
    });
  };
}
/* One leaf, seen flat: a pale midrib and curving side veins with the blade
   quilted between them. The defaults are a hydrangea's broad, saw-toothed oval.
     wide   half-width as a share of the card      peak   where it is widest (lower = nearer the stalk)
     full   how bluntly the sides swell            teeth  depth of the saw edge
     veins  side veins a side                      quilt  how puffed the blade is between them
     edge   the margin takes the second colour */
function oneLeaf(o = {}){
  return (g, N)=>{
    const {wide = .44, peak = .78, full = .82, teeth = .035, veins = 8, quilt = .1, vein = .26, edge = false} = o;
    const cx = N/2, y0 = N*.9, y1 = N*.03, L = y0 - y1, W = N*wide;
    stemLine(g, cx, N, cx, y0 - 2, N*.03, .62);
    const half = t=>Math.pow(Math.sin(Math.PI*Math.pow(t, peak)), full)*(1 - .1*t);
    const side = (s, k)=>{
      const pts = [];
      for(let i = 0; i <= 60; i++){
        const t = i/60, tooth = t > .12 && t < .97 ? (i%2 ? teeth : 0) : 0;
        pts.push([cx + s*W*k*(half(t) + tooth*half(t)), y0 - L*t - (i%2 && teeth ? L*.006 : 0)]);
      }
      return pts;
    };
    const shape = (k = 1)=>{ g.beginPath(); g.moveTo(cx, y0); for(const [x, y] of side(1, k)) g.lineTo(x, y); for(const [x, y] of side(-1, k).reverse()) g.lineTo(x, y); g.closePath(); };
    shape(); g.fillStyle = ink(.78, edge ? 1 : 0); g.fill();
    if(edge){ shape(.68); g.fillStyle = ink(.74); g.fill(); }
    g.save(); shape(); g.clip();
    g.fillStyle = "rgba(0,0,0,.12)"; g.fillRect(cx, 0, N, N);
    /* quilting: each bay between two veins is a little lighter along its crest */
    for(let i = 1; i <= veins; i++){
      const t = .08 + .8*i/veins, y = y0 - L*t;
      for(const s of [1, -1]){
        g.strokeStyle = `rgba(255,255,255,${quilt})`; g.lineWidth = L*.36/veins;
        g.beginPath(); g.moveTo(cx, y + L*.03); g.quadraticCurveTo(cx + s*W*half(t)*.55, y - L*.05, cx + s*W*half(t + .1)*.98, y - L*.19); g.stroke();
        g.strokeStyle = `rgba(0,0,0,${vein})`; g.lineWidth = N*.008;
        g.beginPath(); g.moveTo(cx, y); g.quadraticCurveTo(cx + s*W*half(t)*.55, y - L*.085, cx + s*W*half(t + .1)*1.02, y - L*.215); g.stroke();
      }
    }
    g.strokeStyle = "rgba(255,255,255,.3)"; g.lineWidth = N*.016; g.beginPath(); g.moveTo(cx, y0); g.lineTo(cx, y1 + L*.03); g.stroke();
    g.restore();
  };
}
/* One petal, base at the bottom edge, filling the card's height.
     tip     "notch" (coneflower, daisy), "round", "lip" (a bee balm tube), "frill" (peony)
     from    width at the base as a share of the widest
     second  the length [from, to] painted in the second colour, blending in */
function petal(o = {}){
  return (g, N, r)=>{
    const {tip = "notch", from = .45, ridges = 4, second = null} = o;
    const pts = [], n = 48;
    for(let i = 0; i <= n; i++){
      const x = i/n*2 - 1;                                        // across the tip, left to right
      let y = Math.pow(Math.abs(x), tip === "round" ? 2.2 : 3)*.24;
      if(tip === "notch") y += .045*Math.max(0, Math.cos(x*Math.PI*3))*(1 - x*x) + .01;
      if(tip === "frill") y += .05*Math.abs(Math.sin(x*7 + 1)) + .035*r();
      if(tip === "lip") y += .2*(1 - Math.min(1, Math.abs(x)*2.4));
      pts.push([x, y]);
    }
    const W = N*.48, cx = N/2;
    const shape = ()=>{
      g.beginPath(); g.moveTo(cx - W*from, N);
      g.bezierCurveTo(cx - W*(from*.4 + .6), N*.72, cx - W, N*.5, cx - W, N*pts[0][1]);
      for(const [x, y] of pts) g.lineTo(cx + W*x, N*y);
      g.bezierCurveTo(cx + W, N*.5, cx + W*(from*.4 + .6), N*.72, cx + W*from, N); g.closePath();
    };
    shape(); g.fillStyle = ink(.84); g.fill();
    g.save(); shape(); g.clip();
    if(second){
      const gr = g.createLinearGradient(0, N, 0, 0), [s0, s1] = second;
      gr.addColorStop(0, ink(.8, s0 > 0 ? 0 : 1)); gr.addColorStop(c01(s0), ink(.82, s0 > 0 ? 0 : 1));
      gr.addColorStop(c01(s0 + .1), ink(.88, 1)); gr.addColorStop(c01(s1), ink(.92, 1)); gr.addColorStop(1, ink(.92, 1));
      g.fillStyle = gr; g.fillRect(0, 0, N, N);
    }
    /* shade in the throat, and fine ribs running the length */
    const sh = g.createLinearGradient(0, N, 0, 0);
    sh.addColorStop(0, "rgba(0,0,0,.38)"); sh.addColorStop(.35, "rgba(0,0,0,.06)"); sh.addColorStop(1, "rgba(255,255,255,.1)");
    g.fillStyle = sh; g.fillRect(0, 0, N, N);
    for(let i = 1; i < ridges*2; i++){
      const k = i/ridges - 1;
      g.strokeStyle = i%2 ? "rgba(0,0,0,.15)" : "rgba(255,255,255,.16)"; g.lineWidth = N*.035;
      g.beginPath(); g.moveTo(cx + W*from*k*.9, N); g.quadraticCurveTo(cx + W*k, N*.55, cx + W*k*.94, 0); g.stroke();
    }
    g.restore();
  };
}
/* the bristling cone of a daisy or coneflower, wrapped round a ball */
function coneFill(){
  return (g, N, r)=>{
    g.fillStyle = ink(.34, 1); g.fillRect(0, 0, N, N);
    const rows = 14;
    for(let j = 0; j <= rows; j++) for(let i = 0; i < rows; i++){
      const x = (i + (j%2)*.5)/rows*N, y = j/rows*N, l = .5 + .5*r();
      for(const ox of [0, -N, N]){ g.fillStyle = ink(l, 1); g.beginPath(); g.ellipse(x + ox, y, N*.02, N*.032, 0, 0, TAU); g.fill(); }
    }
  };
}
/* a loose handful of small flowers seen face-on: phlox, salvia, coral bells.
     petals  0 draws bells      spread  how far they scatter from the middle */
function handful(o){
  return (g, N, r)=>{
    const {n = 7, size = .17, petals = 5, spread = .3, eye = .16, gap = .17, dark = 0, stalks = false, pw = .8, low = .68, crease = .16} = o, pts = [];
    let guard = 0;
    while(pts.length < n && guard++ < 900){
      const a = r()*TAU, d = Math.sqrt(r())*spread, x = .5 + Math.cos(a)*d, y = .5 + Math.sin(a)*d;
      if(pts.every(q=>Math.hypot(q[0] - x, q[1] - y) > gap)) pts.push([x, y]);
    }
    if(stalks) for(const [x, y] of pts) stemLine(g, N/2, N*.97, x*N, y*N, N*.014, .55);
    for(let i = 0; i < dark; i++){              // calyces and buds behind the flowers
      const a = r()*TAU, d = Math.sqrt(r())*spread*1.1;
      g.fillStyle = ink(.36 + r()*.2); g.beginPath(); g.ellipse(N*(.5 + Math.cos(a)*d), N*(.5 + Math.sin(a)*d), N*.03, N*.05, a, 0, TAU); g.fill();
    }
    pts.forEach(([x, y], i)=>{
      const l = low + (1 - low)*(i/(n - 1 || 1)), R = N*size*(.85 + .3*r());
      if(!petals){
        g.fillStyle = ink(l); g.beginPath(); g.ellipse(x*N, y*N, R*.72, R, 0, 0, TAU); g.fill();
        g.fillStyle = "rgba(255,255,255,.2)"; g.beginPath(); g.ellipse(x*N - R*.2, y*N - R*.2, R*.2, R*.5, 0, 0, TAU); g.fill();
        return;
      }
      g.save(); g.translate(x*N, y*N); g.rotate(r()*TAU); g.scale(1, r() < .3 ? .6 + .2*r() : 1); g.translate(-x*N, -y*N);
      floret(g, x*N, y*N, R, petals, l, {eye:0, pw});
      /* petals shaded apart, then the eye */
      g.strokeStyle = `rgba(0,0,0,${crease})`; g.lineWidth = N*.01;
      for(let k = 0; k < petals; k++){ const a = (k + .5)/petals*TAU - Math.PI/2; g.beginPath(); g.moveTo(x*N, y*N); g.lineTo(x*N + Math.cos(a)*R*.7, y*N + Math.sin(a)*R*.7); g.stroke(); }
      if(eye){ g.fillStyle = ink(.92, 1); g.beginPath(); g.arc(x*N, y*N, R*eye*1.5, 0, TAU); g.fill(); g.fillStyle = ink(.5, 1); g.beginPath(); g.arc(x*N, y*N, R*eye*.5, 0, TAU); g.fill(); }
      g.restore();
    });
  };
}
/* two pea flowers side by side: an upright banner over a folded keel */
function pea(){
  return (g, N)=>{
    for(const [x, y, a] of [[.34, .5, -.35], [.66, .54, .35]]){
      g.save(); g.translate(x*N, y*N); g.rotate(a);
      g.fillStyle = ink(.7); g.beginPath(); g.ellipse(0, -N*.15, N*.19, N*.19, 0, 0, TAU); g.fill();
      g.strokeStyle = "rgba(0,0,0,.2)"; g.lineWidth = N*.02; g.beginPath(); g.moveTo(0, -N*.32); g.lineTo(0, -N*.04); g.stroke();
      g.fillStyle = ink(.95, .6); g.beginPath(); g.ellipse(0, N*.1, N*.12, N*.2, 0, 0, TAU); g.fill();
      g.fillStyle = ink(.45); g.beginPath(); g.ellipse(0, -N*.01, N*.06, N*.05, 0, 0, TAU); g.fill();
      g.restore();
    }
  };
}
/* a garden pink: five fan-shaped petals with pinked edges round a darker ring */
function pink(){
  return (g, N, r)=>{
    for(let i = 0; i < 5; i++){
      g.save(); g.translate(N/2, N/2); g.rotate(i*TAU/5);
      const fan = (k, l, m)=>{
        g.fillStyle = ink(l, m); g.beginPath(); g.moveTo(0, 0);
        for(let j = 0; j <= 14; j++){ const a = (j/14 - .5)*1.32, R = N*.47*k*(j%2 ? .88 : 1)*(1 - .1*Math.abs(j/7 - 1)); g.lineTo(Math.sin(a)*R, -Math.cos(a)*R); }
        g.closePath(); g.fill();
      };
      fan(1, .8 + .1*(i%2), 0); fan(.42, .62, 1);
      g.strokeStyle = "rgba(0,0,0,.14)"; g.lineWidth = N*.012;
      for(const a of [-.3, 0, .3]){ g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.sin(a)*N*.4, -Math.cos(a)*N*.4); g.stroke(); }
      g.restore();
    }
  };
}
/* opaque florets for wrapping a ball or cone; colour runs from first (top) to second (bottom) */
function fill(o){
  return (g, N, r)=>{
    const {size = .1, petals = 4, ruffle = false, plain = false} = o;
    g.fillStyle = ink(.45, plain ? 0 : .5); g.fillRect(0, 0, N, N);
    const n = Math.round(1.5/(size*size));
    for(let i = 0; i < n; i++){
      const x = r(), y = r(), m = plain ? 0 : c01(y*1.15 - .05 + (r() - .5)*.2), s = N*size*(.8 + r()*.4);
      /* drawn at the wrapped positions too, so the tile has no seam */
      for(const ox of [0, -1, 1]) for(const oy of [0, -1, 1]){
        if(Math.abs(x + ox - .5) > .5 + size || Math.abs(y + oy - .5) > .5 + size) continue;
        if(ruffle){
          g.save(); g.translate((x + ox)*N, (y + oy)*N); g.rotate(i*2.1);
          g.fillStyle = ink(.6 + ((i*13)%10)/25, m); g.beginPath(); g.ellipse(0, 0, s*1.5, s*.8, 0, 0, TAU); g.fill();
          g.strokeStyle = "rgba(0,0,0,.16)"; g.lineWidth = N*.008; g.beginPath(); g.ellipse(0, s*.2, s*1.3, s*.6, 0, Math.PI, TAU); g.stroke();
          g.restore();
        } else floret(g, (x + ox)*N, (y + oy)*N, s, petals, .66 + ((i*7)%10)/29, {m, eye:.16, eyeM:m, eyeL:.5, rot:i*1.7, pw:.72});
      }
    }
  };
}
/* a feathery plume on a stalk */
function plume(o){
  return (g, N, r)=>{
    const {width = .2, arch = 0, dense = 1} = o;
    const axis = t=>[N/2 + arch*N*.3*t*t, N*(1 - t*.97)];
    g.strokeStyle = ink(.5); g.lineWidth = N*.012; g.beginPath(); g.moveTo(...axis(0));
    for(let i = 1; i <= 20; i++) g.lineTo(...axis(i/20)); g.stroke();
    const n = Math.round(46*dense);
    for(let i = 0; i < n; i++){
      const t = .2 + .8*i/n, [x, y] = axis(t), k = Math.sin(Math.PI*Math.pow((t - .2)/.8, .7));
      for(const s of [1, -1]){
        const L = N*width*k*(.6 + r()*.7), a = s*(.5 + r()*.5), x1 = x + Math.sin(a)*L, y1 = y - Math.cos(a)*L*.9;
        stemLine(g, x, y, x1, y1, N*.006, .5);
        for(let j = 0; j < 7; j++){
          const u = .25 + .75*j/7;
          g.fillStyle = ink(.6 + r()*.4, 0); g.beginPath();
          g.arc(x + (x1 - x)*u + (r() - .5)*N*.02, y + (y1 - y)*u + (r() - .5)*N*.02, N*.011*(1.4 - u*.5), 0, TAU); g.fill();
        }
      }
    }
  };
}
/* smokebush "smoke": a billow of hair-fine flower stalks, drawn as a stippled
   cloud so it survives alpha testing at a distance */
function smoke(){
  return (g, N, r)=>{
    for(let i = 0; i < 46; i++){
      const a = -Math.PI/2 + (r() - .5)*2.7, L = N*(.2 + r()*.3);
      g.strokeStyle = ink(.5 + r()*.3); g.lineWidth = N*.007; g.lineCap = "round";
      g.beginPath(); g.moveTo(N/2, N*.97);
      g.quadraticCurveTo(N/2 + Math.cos(a)*L*.4 + (r() - .5)*N*.1, N*.97 + Math.sin(a)*L*.7, N/2 + Math.cos(a)*L, N*.97 + Math.sin(a)*L); g.stroke();
    }
    for(let i = 0; i < 2600; i++){
      /* denser toward the middle, wispy at the edge */
      const a = r()*TAU, d = Math.pow(r(), .75), x = N*(.5 + Math.cos(a)*d*.45), y = N*(.52 + Math.sin(a)*d*.44);
      g.fillStyle = ink(.55 + r()*.45); g.beginPath(); g.arc(x, y, N*(.006 + r()*.006)*(1.2 - d*.5), 0, TAU); g.fill();
    }
  };
}
/* a globe of tiny stars on fine stalks (allium), seen from any side */
function globe(){
  return (g, N, r)=>{
    for(let i = 0; i < 150; i++){
      const a = i*2.39996, d = N*.42*Math.sqrt((i + .5)/150), x = N/2 + Math.cos(a)*d, y = N/2 + Math.sin(a)*d;
      stemLine(g, N/2, N/2, x, y, N*.004, .5);
      floret(g, x, y, N*.045, 6, .64 + r()*.36, {eye:.2, eyeM:1, eyeL:.6, rot:r()*6, pw:.34});
    }
  };
}
/* a wiry wand with small flowers. kind: "bells" | "columbine" | "hearts" */
function wand(o){
  return (g, N, r)=>{
    const {kind = "bells"} = o;
    if(kind === "hearts"){
      const P = t=>[N*(.12 + .8*t), N*(.95 - .8*Math.sin(Math.PI*Math.pow(t, .8)*.62))];
      g.strokeStyle = ink(.5); g.lineWidth = N*.012; g.beginPath(); g.moveTo(...P(0));
      for(let i = 1; i <= 24; i++) g.lineTo(...P(i/24)); g.stroke();
      for(let i = 0; i < 8; i++){
        const [x, y] = P(.28 + .7*i/8), s = N*.055*(1 - i/14);
        stemLine(g, x, y, x, y + s*.8, N*.005, .5);
        g.fillStyle = ink(.85, 0); g.beginPath(); g.moveTo(x, y + s*2.9);
        g.bezierCurveTo(x + s*2, y + s*1.6, x + s*1.2, y + s*.4, x, y + s*1.1);
        g.bezierCurveTo(x - s*1.2, y + s*.4, x - s*2, y + s*1.6, x, y + s*2.9); g.fill();
        g.fillStyle = ink(.95, 1); g.beginPath(); g.ellipse(x, y + s*3, s*.3, s*.6, 0, 0, TAU); g.fill();
      }
      return;
    }
    stemLine(g, N/2, N, N/2, N*.12, N*.01, .5);
    if(kind === "columbine"){
      for(const [x, y, s] of [[.5, .16, 1], [.24, .36, .85], [.76, .4, .85], [.42, .6, .6]]){
        stemLine(g, N/2, N*(y + .22), N*x, N*y, N*.007, .5);
        const R = N*.15*s;
        for(let i = 0; i < 5; i++){            // spurred sepals behind
          const a = i*TAU/5 + .3;
          g.fillStyle = ink(.72, 0); g.beginPath();
          g.ellipse(N*x + Math.cos(a)*R*.62, N*y + Math.sin(a)*R*.62, R*.52, R*.2, a, 0, TAU); g.fill();
        }
        floret(g, N*x, N*y, R*.5, 5, .95, {m:1, eye:.25, eyeM:1, eyeL:.7, pw:.8});
      }
      return;
    }
    for(let i = 0; i < 26; i++){
      const t = i/26, y = N*(.82 - t*.7), s = i%2 ? 1 : -1, L = N*.13*(1 - t*.5), x = N/2 + s*L;
      stemLine(g, N/2, y + N*.03, x, y, N*.007, .5);
      g.fillStyle = ink(.7 + r()*.3, 0); g.beginPath(); g.ellipse(x, y + N*.02, N*.034, N*.044, 0, 0, TAU); g.fill();
    }
  };
}
/* an iris: three standards up, three falls down */
function flag(){
  return (g, N)=>{
    for(const a of [-.5, 0, .5]) leaf(g, N/2, N*.52, N*.46, N*.15, a, a ? .78 : .92, {vein:true, tip:.6});
    for(const a of [2.05, Math.PI, -2.05]){
      leaf(g, N/2, N*.5, N*.46, N*.19, a, a === Math.PI ? .9 : .75, {vein:true, tip:.55});
      g.save(); g.translate(N/2, N*.5); g.rotate(a);
      g.fillStyle = ink(.95, 1); g.beginPath(); g.ellipse(0, -N*.13, N*.035, N*.1, 0, 0, TAU); g.fill(); g.restore();
    }
  };
}
/* a single open flower seen from the front */
function single(o){
  return (g, N)=>{
    const {n = 5, eye = .2, pw = .62, throat = false} = o;
    floret(g, N/2, N/2, N*.48, n, .86, {eye, eyeM:1, eyeL:.7, pw, notch:true});
    if(throat){                                 // looking down a funnel: shade gathers toward the tube
      g.save(); g.globalCompositeOperation = "source-atop";
      const gr = g.createRadialGradient(N/2, N/2, N*.04, N/2, N/2, N*.34);
      gr.addColorStop(0, "rgba(0,0,0,.6)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, N, N);
      g.strokeStyle = "rgba(0,0,0,.2)"; g.lineWidth = N*.016;
      for(let i = 0; i < n; i++){ const a = (i + .5)/n*TAU - Math.PI/2; g.beginPath(); g.moveTo(N/2, N/2); g.lineTo(N/2 + Math.cos(a)*N*.4, N/2 + Math.sin(a)*N*.4); g.stroke(); }
      g.restore();
    }
  };
}
/* a small double flower: three rings of blunt petals (mock orange) */
function double5(){
  return (g, N)=>{ for(const [k, n, l, rot] of [[1, 6, .8, 0], [.74, 6, .9, .5], [.46, 5, 1, .2]]) floret(g, N/2, N/2, N*.48*k, n, l, {eye:k < .5 ? .3 : 0, eyeL:.85, rot, pw:.66, notch:true}); };
}
/* berries in a loose bunch, seen from above */
function berries(){
  return (g, N, r)=>{
    for(let i = 0; i < 46; i++){
      const a = i*2.39996, d = N*.4*Math.sqrt((i + .5)/46), x = N/2 + Math.cos(a)*d, y = N/2 + Math.sin(a)*d, R = N*.052*(.8 + r()*.4);
      stemLine(g, N/2, N/2, x, y, N*.006, .5);
      g.fillStyle = ink(.7, 0); g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill();
      g.fillStyle = ink(1, 0); g.beginPath(); g.arc(x - R*.3, y - R*.3, R*.3, 0, TAU); g.fill();
    }
  };
}

/* ---------- azaleas, roses, hibiscus, thistles ---------- */
/* a funnel flower of five wavy petals; the upper one carries the blotch, and
   long stamens curve out of the throat (azaleas) */
function azalea({blotch = .55, ruffle = .03} = {}){
  return (g, N, r)=>{
    const c = N/2, R = N*.48;
    for(const i of [2, 3, 1, 4, 0]){
      g.save(); g.translate(c, c); g.rotate(i*TAU/5); const top = i === 0;
      const shape = ()=>{ g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(R*.2, -R*.25, R*.52, -R*.5, R*.34, -R*.84);
        for(let k = 0; k <= 8; k++){ const x = .34 - .68*k/8; g.lineTo(R*x, -R*(1 - 1.35*x*x + (k%2 ? ruffle : 0))); }
        g.bezierCurveTo(-R*.52, -R*.5, -R*.2, -R*.25, 0, 0); g.closePath(); };
      shape(); g.fillStyle = ink(top ? .92 : .84 + .06*(i%2)); g.fill();
      g.save(); shape(); g.clip();
      g.strokeStyle = "rgba(0,0,0,.16)"; g.lineWidth = N*.012; for(const k of [-.28, 0, .28]){ g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(R*k*.9, -R*.5, R*k*.8, -R*.95); g.stroke(); }
      g.strokeStyle = "rgba(0,0,0,.25)"; g.lineWidth = N*.02; shape(); g.stroke();
      if(top && blotch) for(let k = 0; k < 44; k++){ const t = .2 + .5*r(), x = (r() - .5)*.42*(1 - t*.5); g.fillStyle = `rgba(190,255,0,${blotch})`; g.beginPath(); g.arc(R*x, -R*t, N*.02, 0, TAU); g.fill(); }
      g.restore(); g.restore();
    }
    g.save(); g.globalCompositeOperation = "source-atop"; const gr = g.createRadialGradient(c, c, 0, c, c, R*.45); gr.addColorStop(0, "rgba(0,0,0,.5)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, N, N); g.restore();
    for(let i = 0; i < 5; i++){ const x = c + (i - 2)*N*.05, y = c + N*(.16 + .03*(i%2)); stemLine(g, c, c, x, y, N*.014, 1); g.fillStyle = ink(.5, 1); g.beginPath(); g.arc(x, y, N*.02, 0, TAU); g.fill(); }
  };
}
/* a broad hibiscus petal: overlapping, crinkled, the eye bleeding out along the veins */
function hibiscusPetal({eye = .26} = {}){
  return (g, N, r)=>{
    petal({tip:"frill", from:.26, ridges:5})(g, N, r);
    g.save(); g.globalCompositeOperation = "source-atop";
    const gr = g.createLinearGradient(0, N, 0, N*(1 - eye*1.5)); gr.addColorStop(0, ink(.72, 1)); gr.addColorStop(.6, ink(.8, 1)); gr.addColorStop(1, "rgba(205,255,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, N, N);
    for(let i = -4; i <= 4; i++){ const a = i/4; g.strokeStyle = "rgba(190,255,0,.45)"; g.lineWidth = N*.014; g.beginPath(); g.moveTo(N*(.5 + a*.1), N); g.quadraticCurveTo(N*(.5 + a*.34), N*.72, N*(.5 + a*.4), N*(.42 + .12*Math.abs(a))); g.stroke(); }
    g.restore();
  };
}
/* the hibiscus column: pale, crowded with anthers toward its end */
function column(){ return (g, N, r)=>{ stemLine(g, N/2, N, N/2, N*.06, N*.16, 1); for(let i = 0; i < 46; i++){ g.fillStyle = ink(.8 + .2*r()); g.beginPath(); g.arc(N*(.5 + (r() - .5)*.8), N*(.06 + .62*r()), N*.05, 0, TAU); g.fill(); } }; }
/* spiny points, solid: the ball of a globe thistle, the cone of a sea holly */
function spines(){
  return (g, N, r)=>{ g.fillStyle = ink(.42); g.fillRect(0, 0, N, N); for(let j = 0; j <= 9; j++) for(let i = 0; i < 9; i++) for(const ox of [0, -N, N]) floret(g, (i + (j%2)*.5)/9*N + ox, j/9*N, N*.07, 6, .7 + .3*r(), {eye:.2, eyeL:1, eyeM:0, pw:.3, rot:j}); };
}
/* a lobed leaf. lobes: [angle, reach]…; sharp: pointed lobes (maple, hibiscus) or blunt (oak)
   heart: the second colour spreads out of the centre along the veins (foamy bells) */
function lobedLeaf({lobes, sharp = true, heart = false, y = .78, spine = false}){
  return (g, N, r)=>{
    const c = N/2, y0 = N*y; stemLine(g, c, N, c, y0, N*.03, .6);
    const draw = (k, l, m)=>{ for(const [a, L, w = .3, at = 0] of lobes){ g.save(); g.translate(c, y0 - at*N); g.rotate(a); g.fillStyle = ink(l, m); g.beginPath(); g.moveTo(0, N*.05);
      const W = N*w*k*L, T = -N*L*(.25 + .75*k);
      if(sharp){ g.bezierCurveTo(W*.9, T*.25, W*.72, T*.68, 0, T); g.bezierCurveTo(-W*.72, T*.68, -W*.9, T*.25, 0, N*.05); }
      else { g.bezierCurveTo(W*.35, T*.3, W*1.15, T*.95, 0, T); g.bezierCurveTo(-W*1.15, T*.95, -W*.35, T*.3, 0, N*.05); }
      g.fill(); g.restore(); } };
    draw(1, .78, 0);
    if(heart){ g.save(); g.filter = `blur(${N*.018}px)`; draw(.55, .72, 1); g.restore(); }
    g.save(); g.globalCompositeOperation = "source-atop";
    for(const [a, L,, at = 0] of lobes){ const sx = c, sy = y0 - at*N, d = (k, b = 0)=>[sx + Math.sin(a + b)*N*L*k, sy - Math.cos(a + b)*N*L*k];
      g.strokeStyle = "rgba(0,0,0,.2)"; g.lineWidth = N*.022; g.beginPath(); g.moveTo(sx, sy); g.lineTo(...d(.95)); g.stroke();
      g.strokeStyle = "rgba(255,255,255,.22)"; g.lineWidth = N*.012; g.beginPath(); g.moveTo(sx, sy); g.lineTo(...d(.95)); g.stroke();
      g.strokeStyle = "rgba(0,0,0,.12)"; g.lineWidth = N*.01; for(const t of [.35, .55, .72]) for(const b of [-.28, .28]){ g.beginPath(); g.moveTo(...d(t)); g.lineTo(...d(t + .16, b)); g.stroke(); } }
    g.fillStyle = "rgba(0,0,0,.08)"; g.fillRect(c, 0, N, N); g.restore();
  };
}
/* Brunnera: a heart of frosted silver netted with green (the second colour) */
function frosted(){
  return (g, N, r)=>{
    const c = N/2, W = N*.48, half = t=>Math.pow(Math.sin(Math.PI*Math.pow(c01(t*.96 + .04), .5)), .8);
    const shape = k=>{ g.beginPath(); for(let i = 0; i <= 60; i++){ const t = i/60; g[i ? "lineTo" : "moveTo"](c + W*half(t)*k, N*(.97 - .95*(t*k + (1 - k)*.5))); } for(let i = 60; i >= 0; i--){ const t = i/60; g.lineTo(c - W*half(t)*k, N*(.97 - .95*(t*k + (1 - k)*.5))); } g.closePath(); };
    shape(1); g.fillStyle = ink(.66, 1); g.fill(); shape(.94); g.fillStyle = ink(.9, 0); g.fill();
    g.save(); shape(1); g.clip(); g.strokeStyle = ink(.52, 1); g.lineWidth = N*.022; g.beginPath(); g.moveTo(c, N); g.lineTo(c, N*.04); g.stroke();
    for(let i = 0; i < 6; i++) for(const s of [1, -1]){ const y = N*(.93 - i*.13); g.lineWidth = N*.015; g.beginPath(); g.moveTo(c, y); g.quadraticCurveTo(c + s*W*.5, y - N*.06, c + s*W*.95, y - N*(.26 - .02*i)); g.stroke();
      g.lineWidth = N*.007; for(let k = 1; k < 4; k++){ const x = c + s*W*k*.24, yy = y - N*.04*k; g.beginPath(); g.moveTo(x, yy); g.lineTo(x + s*N*.05, yy - N*.1); g.stroke(); } }
    g.fillStyle = "rgba(0,0,0,.07)"; g.fillRect(c, 0, N, N); g.restore();
  };
}
/* a fern frond whose midrib and heart take the second colour (painted fern) */
function paintedFern(){ return (g, N, r)=>{ compound({pairs:15, asp:.105, len:.36, lance:true})(g, N, r); g.save(); g.globalCompositeOperation = "source-atop"; const gr = g.createLinearGradient(N*.3, 0, N*.7, 0); gr.addColorStop(0, "rgba(140,255,0,0)"); gr.addColorStop(.4, "rgba(140,255,0,.35)"); gr.addColorStop(.5, "rgba(130,255,0,1)"); gr.addColorStop(.6, "rgba(140,255,0,.35)"); gr.addColorStop(1, "rgba(140,255,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, N, N); g.restore(); }; }
/* a lavender or rosemary shoot: narrow leaves in pairs up a stem */
function sprig(){ return (g, N, r)=>{ stemLine(g, N/2, N, N/2, N*.1, N*.02, .6); for(let i = 0; i < 9; i++) for(const s of [1, -1]) leaf(g, N/2, N*(.95 - i*.095), N*.42*(1 - .45*i/9), N*.05, s*(.62 - .25*i/9 + .2*(r() - .5)), .62 + .36*r(), {vein:false}); leaf(g, N/2, N*.16, N*.15, N*.05, 0, 1, {vein:false}); }; }
/* the mouth of a foxglove: a pale throat with dark freckles */
function throat(){ return (g, N, r)=>{ const c = N/2; g.fillStyle = ink(.95); g.beginPath(); g.ellipse(c, c, N*.48, N*.46, 0, 0, TAU); g.fill(); g.fillStyle = ink(.9, 1); g.beginPath(); g.ellipse(c, c, N*.35, N*.33, 0, 0, TAU); g.fill(); for(let i = 0; i < 16; i++){ const a = r()*TAU, d = Math.sqrt(r())*N*.28; g.fillStyle = ink(.3, 0); g.beginPath(); g.arc(c + Math.cos(a)*d, c + Math.sin(a)*d, N*.035, 0, TAU); g.fill(); } }; }
/* one shiny berry */
function bead(){ return (g, N)=>{ const gr = g.createRadialGradient(N*.38, N*.36, N*.03, N/2, N/2, N*.48); gr.addColorStop(0, ink(1)); gr.addColorStop(.25, ink(.86)); gr.addColorStop(1, ink(.5)); g.fillStyle = gr; g.beginPath(); g.arc(N/2, N/2, N*.48, 0, TAU); g.fill(); }; }
/* eight notched petals with a ring of the second colour round the eye (tickseed) */
function tickseed(){ return (g, N, r)=>{ daisy({n:8, pw:.5, eye:.2})(g, N, r); g.save(); g.globalCompositeOperation = "source-atop"; for(let i = 0; i < 24; i++){ const a = i/24*TAU, L = N*(.24 + .05*(i%3)); stemLine(g, N/2 + Math.cos(a)*N*.1, N/2 + Math.sin(a)*N*.1, N/2 + Math.cos(a)*L, N/2 + Math.sin(a)*L, N*.05, .8); g.strokeStyle = ink(.8, 1); g.stroke(); } g.restore(); g.fillStyle = ink(.62, 1); g.beginPath(); g.arc(N/2, N/2, N*.1, 0, TAU); g.fill(); }; }
/* the silvery bract of Kintzley's Ghost: a shallow dish with a pale bloom */
function bractDisc(){ return (g, N, r)=>{ const c = N/2, gr = g.createRadialGradient(c, c, 0, c, c, N*.48); gr.addColorStop(0, ink(.6, 1)); gr.addColorStop(.14, ink(.7, .6)); gr.addColorStop(.3, ink(.82)); gr.addColorStop(1, ink(.98)); g.fillStyle = gr; g.beginPath(); g.ellipse(c, c, N*.48, N*.44, 0, 0, TAU); g.fill(); g.strokeStyle = "rgba(0,0,0,.1)"; g.lineWidth = N*.012; for(let i = 0; i < 12; i++){ const a = i/12*TAU; g.beginPath(); g.moveTo(c, c); g.lineTo(c + Math.cos(a)*N*.44, c + Math.sin(a)*N*.4); g.stroke(); } }; }

/* ---------- the catalogue of textures ---------- */
const KINDS = {
  /* foliage sprigs */
  "leaf:ovate":      [512, twig({len:.17, asp:.56, gap:.62, sides:4, opp:true})],
  "leaf:ovate+edge": [512, twig({len:.17, asp:.56, gap:.62, sides:4, opp:true, edge:true})],
  "leaf:small":      [512, twig({len:.085, asp:.6, gap:.5, sides:6, sub:true})],
  /* shoot tips seen end-on */
  "leaf:whorl":        [256, whorl({n:5, rings:3, asp:.5})],
  "leaf:whorl+edge":   [256, whorl({n:5, rings:3, asp:.5, edge:true})],
  "leaf:whorl-round":  [256, whorl({n:5, rings:3, asp:.74, tip:.85})],
  "leaf:whorl-lobed":  [256, whorl({n:5, rings:2, asp:.5, lobes:1})],
  "leaf:whorl-spirea": [256, whorl({n:8, rings:4, asp:.42, young:true})],
  "leaf:whorl-birch":  [256, whorl({n:7, rings:4, asp:.58, tip:.85, young:true})],
  "leaf:whorl-spoon":  [256, whorl({n:8, rings:4, asp:.42, tip:1, young:true})],
  "leaf:whorl-spoon+edge": [256, whorl({n:8, rings:3, asp:.54, tip:1, edge:true})],
  "leaf:whorl-box":    [256, whorl({n:8, rings:4, asp:.46, tip:.85, young:true})],
  "leaf:whorl-fine":   [256, whorl({n:17, rings:4, asp:.22})],
  "leaf:whorl-three":  [256, whorl({n:5, rings:3, three:true})],
  /* conifers */
  "leaf:spruce":     [512, conifer({shoots:10, needle:.042, spread:.95, step:.009, fan:.8, reach:.46, fork:true, width:.007})],
  "leaf:pine":       [512, conifer({shoots:5, needle:.17, tufts:true, fan:.7, reach:.42, width:.005})],
  "leaf:arborvitae": [512, conifer({shoots:9, scales:true, fan:.75, reach:.5})],
  "leaf:juniper":    [512, conifer({shoots:11, needle:.03, spread:.55, step:.014, fan:.5, reach:.5, fork:true, width:.007})],
  "leaf:shoot-spruce":[256, shoot({needle:.2, fwd:1.0, per:60, width:.02})],
  "leaf:shoot-yew":   [256, shoot({needle:.3, fwd:1.15, per:26, width:.03})],
  "leaf:star-pine":   [128, needleStar({n:46, width:.016})],
  "leaf:star-spruce": [128, needleStar({n:30, width:.034})],
  "leaf:shoot-pine":  [256, shoot({needle:.4, fwd:.5, per:40, width:.014, tuft:true})],
  "leaf:yew":        [512, conifer({shoots:7, needle:.06, spread:1.2, step:.012, flat:true, fan:.8, reach:.5, width:.008})],
  /* compound and cut leaves */
  "leaf:fern":       [512, compound({pairs:17, asp:.13, len:.3, lance:true})],
  "leaf:cutleaf":    [512, compound({pairs:8, asp:.2, len:.34, sub:1, taper:.5})],
  "leaf:pinnate-one":[256, compound({pairs:9, asp:.24, len:.42, lance:true})],
  "leaf:frond-fine": [256, compound({pairs:8, asp:.13, len:.5, lance:true})],
  /* single leaves */
  "leaf:hydrangea":    [256, oneLeaf()],
  "leaf:one-cone":     [256, oneLeaf({wide:.4, peak:.66, full:1.05, teeth:.05, veins:6, quilt:.07})],
  "leaf:one-daisy":    [256, oneLeaf({wide:.4, peak:1.5, full:.9, teeth:.16, veins:7, quilt:.04, vein:.14})],
  "leaf:one-lance":    [256, oneLeaf({wide:.4, peak:.74, full:1.15, teeth:0, veins:9, quilt:.05, vein:.16})],
  "leaf:one-lance+edge":[256, oneLeaf({wide:.42, peak:.74, full:1.1, teeth:0, veins:9, quilt:.05, vein:.16, edge:true})],
  "leaf:one-mint":     [256, oneLeaf({wide:.42, peak:.62, full:.95, teeth:.09, veins:9, quilt:.13, vein:.3})],
  "leaf:one-heart":    [256, oneLeaf({wide:.44, peak:.52, full:.78, teeth:0, veins:6, quilt:.06, vein:.15})],
  "leaf:one-oval":     [256, oneLeaf({wide:.42, peak:.86, full:.95, teeth:.05, veins:7, quilt:.07, vein:.18})],
  "leaf:one-oval+edge":[256, oneLeaf({wide:.44, peak:.86, full:.9, teeth:.04, veins:7, quilt:.05, vein:.14, edge:true})],
  "leaf:one-round":    [128, oneLeaf({wide:.42, peak:1.45, full:.8, teeth:0, veins:5, quilt:.03, vein:.1})],
  "leaf:one-fleshy":   [256, oneLeaf({wide:.44, peak:1.05, full:.75, teeth:.05, veins:4, quilt:.03, vein:.07})],
  "leaf:ribbon":             [64, bladeFill({})],
  "leaf:ribbon+stripe":      [64, bladeFill({stripe:true})],
  "leaf:hosta-blade":        [256, hostaBlade({})],
  "leaf:hosta-blade+edge":   [256, hostaBlade({variegation:"edge"})],
  "leaf:hosta-blade+centre": [256, hostaBlade({variegation:"centre"})],
  "leaf:hosta-blade+flame": [256, hostaBlade({variegation:"flame"})],
  "leaf:round":        [512, ruffled({})],
  "leaf:round+silver": [512, ruffled({overlay:true})],
  "leaf:blades":        [512, blades({})],
  /* single petals, and the parts of a flower head */
  "petal:ray":        [128, petal()],
  "petal:quill":      [128, petal({tip:"round", from:.3, ridges:2})],
  "petal:ray-tip":    [128, petal({second:[.5, .75]})],
  "petal:ray-ring":   [128, petal({second:[.22, .4]})],
  "petal:tube":       [128, petal({tip:"lip", from:.5, ridges:2})],
  "petal:frill":      [128, petal({tip:"frill", from:.5, ridges:6})],
  "flower:cone":      [128, coneFill()],
  "flower:cone-dark": [128, coneFill()],
  "flower:phlox":     [256, handful({n:6, size:.17, gap:.23, eye:.13, pw:.62, low:.5, crease:.3})],
  "flower:lips":      [128, handful({n:8, size:.13, petals:3, gap:.13, eye:0, dark:12})],
  "flower:lips-loose":[128, handful({n:5, size:.13, petals:3, gap:.15, eye:0, dark:7})],
  "flower:bellspray": [128, handful({n:6, size:.075, petals:0, gap:.17, spread:.38, stalks:true})],
  "flower:lilacs":    [256, handful({n:13, size:.1, petals:4, gap:.125, spread:.36, eye:0, dark:16, low:.55, crease:.24, pw:.66})],
  "flower:pea":       [128, pea()],
  "flower:funnel":    [128, single({n:5, pw:.52, eye:.2, throat:true})],
  "flower:four":      [128, single({n:4, pw:.5, eye:.12})],
  "flower:pink":      [128, pink()],
  /* flowers */
  "flower:daisy":        [256, daisy({n:15})],
  "flower:daisy8":       [128, daisy({n:8, pw:.5, eye:.2})],
  "flower:daisy-fine":   [256, daisy({n:24, pw:.26, eye:.24})],
  "flower:spike":        [256, spike({})],
  "flower:trumpet":      [256, trumpet({})],
  "flower:dome":         [256, cluster({shape:"dome", size:.085, n:130})],
  "flower:umbel":        [256, cluster({shape:"flat", size:.04, n:330, eye:.3})],
  "flower:umbel-lace":   [256, cluster({shape:"flat", size:.05, n:200, eye:.3, gaps:.35})],
  "flower:panicle":      [256, cluster({shape:"cone", size:.08, petals:4, n:170, gradient:true, eye:.15})],
  "flower:florets":      [256, fill({size:.11})],
  "flower:florets-fine": [256, fill({size:.07})],
  "flower:cluster-a":    [256, florets4({age:.08})],
  "flower:cluster-m":    [256, florets4({age:.45})],
  "flower:cluster-b":    [256, florets4({age:.82})],
  "flower:core":         [128, fill({size:.09, plain:true})],     // under a head of florets: first colour only
  "flower:plume":        [256, plume({})],
  "flower:globe":        [256, globe()],
  "flower:smoke":        [512, smoke()],
  "flower:bells":        [256, wand({kind:"bells"})],
  "flower:flag":         [256, flag()],
  "flower:single":       [128, single({})],
  "flower:bell":         [64, bell()],
  "flower:spray":        [64, spikelets({})],
  "flower:finger":       [64, spikelets({kind:"finger"})],
  "flower:haze":         [128, spikelets({kind:"haze"})],
  "petal:lily":          [128, tepal()],
  "petal:lily-edge":     [128, tepal({edge:true, freckles:true})],
  "petal:plain":         [128, tepal({throat:.02})],
  "petal:second":        [64, tepal({throat:1.6})],
  "petal:fall":          [128, tepal({throat:.34})],
  "flower:star":         [128, star5({join:.3, eye:.12})],
  "flower:cranesbill":   [128, star5({point:.15, join:.34, eye:.3})],
  "flower:balloon":      [128, star5({point:.55, join:.62, eye:.09})],
  "flower:cup":          [128, star5({point:.2, join:.72, eye:.1})],
  "flower:mist":         [256, mist()],
  "flower:heart":        [64, heart()],
  "leaf:sedum-shoot":    [128, sedumShoot()],
  "leaf:one-fan":        [64, lobeLeaf({})],
  "leaf:one-cut":        [64, lobeLeaf({cut:true})],
  "leaf:sword-full":     [64, strap({wide:.48})],
  "petal:stamen":        [32, stamen()],
  "flower:rosette":      [128, double5()],
  "flower:buttercup":    [128, single({n:5, pw:.98, eye:.2})],
  "flower:berries":      [256, berries()],
  "leaf:whorl-lance":    [256, whorl({n:7, rings:3, asp:.26})],
  "leaf:whorl-palm":     [128, whorl({n:10, rings:1, asp:.25, tip:.85})],
  "leaf:one-oak":        [256, lobedLeaf({sharp:false, lobes:[[0, .74, .4], [.72, .5, .46, .2], [-.72, .5, .46, .2], [1.15, .47, .5], [-1.15, .47, .5], [0, .34, .7]]})],
  "leaf:one-maple":      [256, lobedLeaf({lobes:[[0, .76, .5], [.8, .52, .52], [-.8, .52, .52], [1.5, .3, .6], [-1.5, .3, .6]]})],
  "leaf:one-thistle":    [256, lobedLeaf({y:.97, lobes:[[0, .95, .16], ...[.1, .24, .38, .52, .66].flatMap(t=>[[1.1 - t*.5, .44 - t*.28, .4, t], [-1.1 + t*.5, .44 - t*.28, .4, t]])]})],
  "leaf:maple+heart":    [256, lobedLeaf({y:.62, sharp:false, heart:true, lobes:[[0, .6, .7], [.85, .5, .72], [-.85, .5, .72], [1.75, .42, .72], [-1.75, .42, .72]]})],
  "leaf:heart+frost":    [256, frosted()],
  "leaf:fern+painted":   [512, paintedFern()],
  "leaf:sprig":          [128, sprig()],
  "flower:azalea":       [128, azalea()],
  "flower:azalea-plain": [128, azalea({blotch:0})],
  "petal:rose":          [128, petal({tip:"round", from:.4, ridges:2})],
  "petal:round":         [64, petal({tip:"round", from:.3, ridges:3})],
  "petal:hibiscus":      [128, hibiscusPetal()],
  "petal:column":        [64, column()],
  "petal:spine":         [64, tepal({throat:.02})],
  "petal:tube-two":      [64, petal({tip:"lip", from:.35, ridges:2, second:[.45, .7]})],
  "flower:buddleia":     [128, handful({n:13, size:.09, petals:4, gap:.12, spread:.38, eye:.13, dark:12, pw:.8, low:.6})],
  "flower:bead":         [32, bead()],
  "flower:lacebuds":     [128, cluster({shape:"flat", size:.05, n:230, eye:0})],
  "flower:sepals":       [64, single({n:4, pw:.85, eye:.1})],
  "flower:bract":        [64, bractDisc()],
  "flower:spines":       [128, spines()],
  "flower:spark":        [64, daisy({n:9, pw:.14, eye:.08})],
  "flower:eye":          [64, daisy({n:18, pw:.18, eye:.42})],
  "flower:stars":        [256, (g, N, r)=>{ for(let i = 0; i < 11; i++){ const a = i*2.4, d = N*.33*Math.sqrt((i + .4)/11); floret(g, N/2 + Math.cos(a)*d, N/2 + Math.sin(a)*d, N*.13, 5, .7 + .3*i/11, {pw:.26, eye:.14, eyeL:1, rot:r()*6}); } }],
  "flower:cups":         [128, handful({n:6, size:.16, petals:5, gap:.22, spread:.33, eye:.2, pw:.95})],
  "flower:daisy8-tip":   [128, (g, N, r)=>{ daisy({n:8, pw:.5, eye:.2})(g, N, r); g.save(); g.globalCompositeOperation = "source-atop"; const gr = g.createRadialGradient(N/2, N/2, N*.28, N/2, N/2, N*.48); gr.addColorStop(0, "rgba(220,255,0,0)"); gr.addColorStop(.5, "rgba(225,255,0,.9)"); gr.addColorStop(1, ink(.92, 1)); g.fillStyle = gr; g.fillRect(0, 0, N, N); g.restore(); }],
  "leaf:whorl-silk":     [256, whorl({n:24, rings:4, asp:.12})],
  "flower:throat":       [64, throat()],
  "flower:tickseed":     [128, tickseed()],
  "flower:clematis":     [64, star5({n:4, point:.6, join:.22, eye:.14})],
  "flower:forget":       [128, handful({n:9, size:.085, petals:5, gap:.16, spread:.36, stalks:true, eye:.16})]
};
export const TEXTURE_KINDS = Object.keys(KINDS);

const cache = new Map();
/* {map, luma, opaque} for a texture kind. `luma` is the mean brightness of the
   drawn texels, so the shader can land each plant on its catalogue colour. */
export function plantTexture(kind){
  let out = cache.get(kind);
  if(out) return out;
  const [N, paint] = KINDS[kind] || KINDS["leaf:ovate"];
  const c = document.createElement("canvas");
  c.width = c.height = N;
  const g = c.getContext("2d");
  let seed = 9173;
  for(let i = 0; i < kind.length; i++) seed = Math.imul(seed ^ kind.charCodeAt(i), 16777619);
  paint(g, N, rng(seed));
  const px = g.getImageData(0, 0, N, N).data;
  let sum = 0, n = 0, clear = 0;
  for(let i = 0; i < px.length; i += 16){
    if(px[i + 3] < 128){ clear++; continue; }
    sum += px[i]/255; n++;
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.NoColorSpace;
  map.anisotropy = 8;
  const opaque = clear === 0;
  if(opaque) map.wrapS = map.wrapT = THREE.RepeatWrapping;
  out = {map, luma:n ? sum/n : .7, opaque};
  cache.set(kind, out);
  return out;
}
