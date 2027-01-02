/* The geometry behind new-property setup. Plain functions, no page or map.
   Points are feet, x to the east and y to the south, unless noted. */
const DEG = Math.PI/180;
export const clamp = (v, a, b)=>Math.max(a, Math.min(b, v));
export const turn = (p, deg, c = {x:0, y:0})=>{
  const k = Math.cos(deg*DEG), s = Math.sin(deg*DEG), x = p.x - c.x, y = p.y - c.y;
  return {x:c.x + x*k - y*s, y:c.y + x*s + y*k};
};
export function bounds(pts){
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for(const p of pts){ x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
  return {x0, y0, x1, y1, w:x1 - x0, h:y1 - y0, cx:(x0 + x1)/2, cy:(y0 + y1)/2};
}
export function area(pts){
  let a = 0;
  for(let i = 0, j = pts.length - 1; i < pts.length; j = i++) a += pts[j].x*pts[i].y - pts[i].x*pts[j].y;
  return Math.abs(a)/2;
}
export function centroid(pts){
  let a = 0, x = 0, y = 0;
  const o = pts[0];
  for(let i = 0, j = pts.length - 1; i < pts.length; j = i++){
    const ax = pts[j].x - o.x, ay = pts[j].y - o.y, bx = pts[i].x - o.x, by = pts[i].y - o.y, c = ax*by - bx*ay;
    a += c; x += (ax + bx)*c; y += (ay + by)*c;
  }
  return Math.abs(a) < 1e-9 ? {x:bounds(pts).cx, y:bounds(pts).cy} : {x:o.x + x/(3*a), y:o.y + y/(3*a)};
}
export function inside(pts, x, y){
  let r = false;
  for(let i = 0, j = pts.length - 1; i < pts.length; j = i++){
    const a = pts[i], b = pts[j];
    if((a.y > y) !== (b.y > y) && x < (b.x - a.x)*(y - a.y)/(b.y - a.y) + a.x) r = !r;
  }
  return r;
}
export function nearestOn(a, b, p){
  const dx = b.x - a.x, dy = b.y - a.y, L = dx*dx + dy*dy, t = L ? clamp(((p.x - a.x)*dx + (p.y - a.y)*dy)/L, 0, 1) : 0;
  const q = {x:a.x + dx*t, y:a.y + dy*t};
  return {...q, t, d:Math.hypot(p.x - q.x, p.y - q.y)};
}
export function distTo(pts, p, closed = true){
  let best = Infinity;
  for(let i = closed ? 0 : 1; i < pts.length; i++) best = Math.min(best, nearestOn(pts[(i || pts.length) - 1], pts[i], p).d);
  return best;
}
/* drop repeated corners and ones on a straight line */
export function tidy(pts, near = .6, flat = .35){
  let out = pts.filter((p, i)=>{ const q = pts[(i + 1)%pts.length]; return Math.hypot(p.x - q.x, p.y - q.y) > near; });
  for(let i = 0; out.length > 3 && i < out.length;){
    const a = out[(i + out.length - 1)%out.length], b = out[(i + 1)%out.length];
    if(nearestOn(a, b, out[i]).d < flat){ out = out.filter((_, k)=>k !== i); i = 0; } else i++;
  }
  return out;
}
/* The way a building is turned, -45 to 45 degrees: long walls count most. */
export function wallAngle(pts){
  let x = 0, y = 0;
  for(let i = 0; i < pts.length; i++){
    const a = pts[i], b = pts[(i + 1)%pts.length], L = Math.hypot(b.x - a.x, b.y - a.y), t = 4*Math.atan2(b.y - a.y, b.x - a.x);
    x += L*Math.cos(t); y += L*Math.sin(t);
  }
  return Math.atan2(y, x)/4/DEG;
}
/* the tightest box around an outline, turned like its longest walls */
export function orientedBox(pts, deg = wallAngle(pts)){
  const b = bounds(pts.map(p=>turn(p, -deg))), c = turn({x:b.cx, y:b.cy}, deg);
  return {x:c.x, y:c.y, w:b.w, h:b.h, rot:deg};
}
export const boxCorners = s=>[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b])=>{ const q = turn({x:a*s.w/2, y:b*s.h/2}, s.rot); return {x:s.x + q.x, y:s.y + q.y}; });
export const toBox = (s, p)=>turn({x:p.x - s.x, y:p.y - s.y}, -s.rot);

/* Split an outline into rectangles, biggest first. The first is the body of the
   house; each later one is the part that sticks out of those before it. */
export function splitOutline(pts, {most = 5, least = 45, thin = 4} = {}){
  const rot = wallAngle(pts), P = tidy(pts).map(p=>turn(p, -rot));
  const lines = key=>{
    const v = P.map(p=>p[key]).sort((a, b)=>a - b), out = [];
    for(const q of v){ const g = out.at(-1); if(g && q - g.at(-1) < 1.6) g.push(q); else out.push([q]); }
    return out.map(g=>g.reduce((a, b)=>a + b, 0)/g.length);
  };
  const X = lines("x"), Y = lines("y"), nx = X.length - 1, ny = Y.length - 1;
  if(nx < 1 || ny < 1) return [orientedBox(pts, rot)];
  const full = [], done = [];
  for(let j = 0; j < ny; j++) for(let i = 0; i < nx; i++){
    let hit = 0;
    for(const u of [.2, .5, .8]) for(const v of [.2, .5, .8]) hit += inside(P, X[i] + (X[i+1] - X[i])*u, Y[j] + (Y[j+1] - Y[j])*v);
    full.push(hit >= 5); done.push(false);
  }
  const size = (i, j)=>(X[i+1] - X[i])*(Y[j+1] - Y[j]), boxes = [];
  while(boxes.length < most){
    let best = null;
    for(let i0 = 0; i0 < nx; i0++) for(let j0 = 0; j0 < ny; j0++) for(let i1 = i0; i1 < nx; i1++) for(let j1 = j0; j1 < ny; j1++){
      let ok = true, fresh = 0;
      for(let j = j0; ok && j <= j1; j++) for(let i = i0; i <= i1; i++){
        const k = j*nx + i;
        if(!full[k] || done[k]){ ok = false; break; }
        fresh += size(i, j);
      }
      if(ok && (!best || fresh > best.fresh)) best = {i0, j0, i1, j1, fresh};
    }
    if(!best) break;
    for(let j = best.j0; j <= best.j1; j++) for(let i = best.i0; i <= best.i1; i++) done[j*nx + i] = true;
    const w = X[best.i1+1] - X[best.i0], h = Y[best.j1+1] - Y[best.j0];
    if(boxes.length && (best.fresh < least || Math.min(w, h) < thin)) continue;
    const c = turn({x:(X[best.i1+1] + X[best.i0])/2, y:(Y[best.j1+1] + Y[best.j0])/2}, rot);
    boxes.push({x:c.x, y:c.y, w, h, rot});
  }
  return boxes.length ? boxes : [orientedBox(pts, rot)];
}

/* ---------- roofs ---------- */
export const LEVELS = {one:{label:"One story", eave:9}, split:{label:"Split level", eave:13}, two:{label:"Two story", eave:18}, three:{label:"Three story", eave:27}};
export const PITCHES = {low:{label:"Low", rise:4}, medium:{label:"Medium", rise:6}, steep:{label:"Steep", rise:9}};
/* A section's roof in its own frame. `along` is the ridge's direction. */
export function roofOf(s){
  const gable = s.roof === "gable" || s.roof === "turn", flat = s.roof === "flat";
  const longX = s.w >= s.h, alongX = s.roof === "turn" ? !longX : longX, half = Math.max(1, (alongX ? s.h : s.w)/2);
  const ridge = gable ? clamp(s.ridge || 0, -half*.8, half*.8) : 0;
  const eave = s.eave ?? LEVELS[s.level]?.eave ?? 9, peak = flat ? .6 : half*(PITCHES[s.pitch]?.rise ?? 6)/12;
  const reach = (alongX ? s.w : s.h)/2;
  return {gable, flat, alongX, half, ridge, eave, peak, top:eave + peak, reach,
    /* where the ridge line starts and ends, in the section's frame */
    line:[-1, 1].map(k=>{ const a = k*(gable ? reach : flat ? 0 : Math.max(0, reach - half)); return alongX ? {x:a, y:ridge} : {x:ridge, y:a}; }),
    /* how high the roof stands over a point; null off the building */
    at(p){
      const q = toBox(s, p), a = alongX ? q.x : q.y, d = alongX ? q.y : q.x;
      if(Math.abs(a) > reach + .01 || Math.abs(d) > half + .01) return null;
      if(flat) return eave + peak;
      const side = gable ? 1 - Math.abs(d - ridge)/(d > ridge ? half - ridge : half + ridge) : Math.min((half - Math.abs(d))/half, (reach - Math.abs(a))/half, 1);
      return eave + peak*clamp(side, 0, 1);
    }};
}
/* A wing's roof has to run back into the main roof, or its far gable would
   stand in the open. Lengthen or shorten each end that touches the main
   section until it is covered. */
export function seat(s, main){
  if(s === main || s.roof === "flat") return s;
  const R = roofOf(s), M = roofOf(main);
  let out = {...s};
  for(const k of [-1, 1]){
    const ax = R.alongX ? {x:1, y:0} : {x:0, y:1}, off = R.alongX ? {x:0, y:R.ridge} : {x:R.ridge, y:0};
    const world = a=>{ const q = turn({x:ax.x*a*k + off.x, y:ax.y*a*k + off.y}, s.rot); return {x:s.x + q.x, y:s.y + q.y}; };
    if(M.at(world(R.reach)) == null && M.at(world(R.reach + 1.2)) == null) continue;     // this end is out in the open
    /* walk in from the other end */
    let stop = null, top = -1, started = false;
    for(let a = -R.reach; a < R.reach + M.half*2 + 4; a += .5){
      const h = M.at(world(a));
      if(h == null){ if(started) break; continue; }
      started = true;
      if(h > top + 1e-6){ top = h; stop = a; }
      if(h >= R.top - .05) break;
    }
    if(stop == null) continue;
    const extra = R.gable ? .4 : Math.min(R.half, 3), len = Math.max(4, R.reach + stop + extra), mid = (stop + extra - R.reach)/2;
    const c = turn({x:ax.x*mid*k, y:ax.y*mid*k}, s.rot);
    const keepAlong = R.alongX ? "w" : "h";
    /* keep the ridge running the same way once the proportions change */
    out = {...out, x:s.x + c.x, y:s.y + c.y, [keepAlong]:len};
    if(R.gable) out.roof = (out.w >= out.h) === R.alongX ? "gable" : "turn";
    return out;
  }
  return out;
}

/* ---------- lining an outline up with the roof in the photo ---------- */
/* `img` is {w, h, lum, at(p) -> [px, py], ftPx}. How well walls follow edges in
   the picture, 0 to 1. */
export function edgeMap(rgba, w, h){
  const lum = new Float32Array(w*h), g = {w, h, gx:new Float32Array(w*h), gy:new Float32Array(w*h), cap:1};
  /* open up the shadows first, so a roof edge in shade counts like one in sun */
  for(let i = 0; i < w*h; i++) lum[i] = Math.sqrt((rgba[i*4]*.3 + rgba[i*4+1]*.59 + rgba[i*4+2]*.11)/255);
  const blur = new Float32Array(w*h);
  for(let y = 1; y < h - 1; y++) for(let x = 1; x < w - 1; x++){
    let s = 0;
    for(let b = -1; b < 2; b++) for(let a = -1; a < 2; a++) s += lum[(y + b)*w + x + a]*(a && b ? 1 : a || b ? 2 : 4);
    blur[y*w + x] = s/16;
  }
  const mags = [];
  for(let y = 2; y < h - 2; y++) for(let x = 2; x < w - 2; x++){
    const i = y*w + x;
    g.gx[i] = blur[i+1] - blur[i-1]; g.gy[i] = blur[i+w] - blur[i-w];
    if((x + y*3)%7 === 0) mags.push(Math.hypot(g.gx[i], g.gy[i]));
  }
  mags.sort((a, b)=>a - b);
  g.cap = Math.max(.01, mags[Math.floor(mags.length*.9)] || .01);
  return g;
}
export function edgeScore(E, px, ftPx){
  let sum = 0, len = 0;
  for(let i = 0; i < px.length; i++){
    const a = px[i], b = px[(i + 1)%px.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if(L*ftPx < 3) continue;
    const nx = (b[1] - a[1])/L, ny = -(b[0] - a[0])/L, n = Math.max(4, Math.round(L*ftPx/.8));
    let s = 0;
    for(let k = 0; k < n; k++){
      const t = (k + .5)/n, x = Math.round(a[0] + (b[0] - a[0])*t), y = Math.round(a[1] + (b[1] - a[1])*t);
      if(x < 2 || y < 2 || x >= E.w - 2 || y >= E.h - 2) continue;
      const i2 = y*E.w + x;
      s += Math.min(1, Math.abs(E.gx[i2]*nx + E.gy[i2]*ny)/E.cap);
    }
    sum += s/n*L; len += L;
  }
  return len ? sum/len : 0;
}
/* Best nudge {dx, dy, rot, score, was, sure} for an outline within `reach` feet. */
export function snapOutline(E, pts, toPx, ftPx, reach = 10){
  const c = centroid(pts);
  const score = (dx, dy, rot)=>edgeScore(E, pts.map(p=>{ const q = rot ? turn(p, rot, c) : p; return toPx({x:q.x + dx, y:q.y + dy}); }), ftPx);
  const was = score(0, 0, 0), all = [];
  for(const rot of [-2, 0, 2]) for(let dy = -reach; dy <= reach; dy++) for(let dx = -reach; dx <= reach; dx++){
    if(Math.hypot(dx, dy) > reach) continue;
    const s = score(dx, dy, rot);
    all.push({dx, dy, rot, s:s - Math.hypot(dx, dy)*.004 - Math.abs(rot)*.004});
  }
  all.sort((a, b)=>b.s - a.s);
  let best = {s:-1};
  for(const t of all.slice(0, 6)) for(let r = -1.5; r <= 1.5; r += .5) for(let y = -.9; y <= .9; y += .3) for(let x = -.9; x <= .9; x += .3){
    const q = {dx:t.dx + x, dy:t.dy + y, rot:t.rot + r};
    q.s = score(q.dx, q.dy, q.rot) - Math.hypot(q.dx, q.dy)*.004 - Math.abs(q.rot)*.004;
    if(q.s > best.s) best = q;
  }
  /* is there another, quite different spot that fits nearly as well? */
  const rival = all.find(t=>Math.hypot(t.dx - best.dx, t.dy - best.dy) > 3.5), gap = best.s - (rival?.s ?? 0);
  return {dx:best.dx, dy:best.dy, rot:best.rot, score:best.s, was, gap, sure:best.s > .4 && gap > .035};
}

/* ---------- tracing ---------- */
/* a walk drawn along its middle -> its outline */
export function widen(path, width){
  const L = [], R = [], n = path.length, h = width/2;
  for(let i = 0; i < n; i++){
    const a = path[Math.max(0, i - 1)], b = path[i], c = path[Math.min(n - 1, i + 1)];
    const u = norm(b, a), v = norm(c, b), d1 = u || v, d2 = v || u;
    if(!d1) continue;
    let mx = -(d1.y + d2.y), my = d1.x + d2.x, m = Math.hypot(mx, my);
    if(m < 1e-6){ mx = -d1.y; my = d1.x; m = 1; }
    mx /= m; my /= m;
    const k = Math.min(2.2, 1/Math.max(.2, mx*-d1.y + my*d1.x));
    L.push({x:b.x + mx*h*k, y:b.y + my*h*k}); R.push({x:b.x - mx*h*k, y:b.y - my*h*k});
  }
  return [...L, ...R.reverse()];
}
const norm = (p, q)=>{ const x = p.x - q.x, y = p.y - q.y, l = Math.hypot(x, y); return l > 1e-6 ? {x:x/l, y:y/l} : null; };
/* pull the next corner onto a square line with the house or the last side */
export function squareUp(last, p, angles, tol = 9){
  const L = Math.hypot(p.x - last.x, p.y - last.y), t = Math.atan2(p.y - last.y, p.x - last.x)/DEG;
  let best = null;
  for(const a of angles){ const d = ((t - a)%90 + 135)%90 - 45; if(Math.abs(d) < tol && (!best || Math.abs(d) < Math.abs(best))) best = d; }
  return best == null ? p : {x:last.x + L*Math.cos((t - best)*DEG)*Math.cos(best*DEG), y:last.y + L*Math.sin((t - best)*DEG)*Math.cos(best*DEG)};
}
