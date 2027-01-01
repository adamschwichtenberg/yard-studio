/* ============================================================ bed fill
   How full a planting bed is of soil and mulch. `fill` on the bed runs from
   0 (flat, level with the lawn) through 1 (brim full: level with the top of
   the edging, with just enough slope to shed water) to 2. Past 1 the bed is
   mounded: the middle climbs and the sides slope down to the bed's edge.
   Without an edging the slope starts at the lawn.

   bedFill() answers one question, how far above the lawn the surface stands
   at a point in the bed's own feet. The surface, the plants and trees on it
   and the sun-hours overlay all use the same answer. */
import * as THREE from "three";
import { edgingTop } from "./edging.js";

const smooth = (a, b, x)=>{ x = Math.max(0, Math.min(1, (x - a)/((b - a) || 1))); return x*x*(3 - 2*x); };
export const FILL_MAX = 2;
/* height of the middle over the edge, in feet, for a slope `run` feet long */
export function crownHeight(fill, run){
  const full = Math.min(.35, run*.06), heaped = Math.min(2.4, run*.36);
  return fill <= 1 ? full*fill : full + (heaped - full)*(fill - 1);
}
/* 0 at the edge to 1 at the crown: a gentle rise, rounding to a dome as it heaps */
export function crownShape(fill, t){
  t = Math.max(0, Math.min(1, t));
  const s = t*t*(3 - 2*t), dome = Math.sin(t*Math.PI/2);
  return s + (dome - s)*.6*Math.max(0, Math.min(1, (fill - 1)*2));
}

function edgeDistance(pts, x, y){
  let best = Infinity;
  for(let i = 0, j = pts.length - 1; i < pts.length; j = i++){
    const ax = pts[j].x, ay = pts[j].y, dx = pts[i].x - ax, dy = pts[i].y - ay, L = dx*dx + dy*dy;
    const t = L ? Math.max(0, Math.min(1, ((x - ax)*dx + (y - ay)*dy)/L)) : 0, ex = x - ax - dx*t, ey = y - ay - dy*t;
    const d = ex*ex + ey*ey;
    if(d < best) best = d;
  }
  return Math.sqrt(best);
}
function inside(pts, x, y){
  let hit = false;
  for(let i = 0, j = pts.length - 1; i < pts.length; j = i++)
    if((pts[i].y > y) !== (pts[j].y > y) && x < (pts[j].x - pts[i].x)*(y - pts[i].y)/(pts[j].y - pts[i].y) + pts[i].x) hit = !hit;
  return hit;
}
/* `clear(x, y)`: feet to the nearest walk, drive or deck in the bed, 0 on it;
   the fill runs down to meet them. Returns null for a flat bed. */
export function bedFill(outline, fill, edging, clear){
  if(!(fill > 0) || outline.length < 3) return null;
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for(const p of outline){ x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
  let deep = 0;
  for(let i = 1; i < 20; i++) for(let j = 1; j < 20; j++){
    const x = x0 + (x1 - x0)*i/20, y = y0 + (y1 - y0)*j/20;
    if(inside(outline, x, y)) deep = Math.max(deep, edgeDistance(outline, x, y));
  }
  const E = edgingTop(edging), run = Math.max(.5, Math.min(7 + 3*Math.max(0, fill - 1), deep)), rise = crownHeight(fill, run), level = E.top*.86*Math.min(1, fill);
  const at = (x, y)=>{
    const d = edgeDistance(outline, x, y);
    return (level*(E.bank ? smooth(0, E.bank, d) : 1) + rise*crownShape(fill, d/run))*(clear ? smooth(.1, 2, clear(x, y)) : 1);
  };
  return {at:(x, y)=>x < x0 || x > x1 || y < y0 || y > y1 || !inside(outline, x, y) ? 0 : at(x, y), surface:at, max:level + rise, box:{x0, x1, y0, y1}};
}

/* stands in for a fill where there is none: a sheet lying right on the land */
export function flatSheet(outline){
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for(const p of outline){ x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
  return {surface:()=>0, box:{x0, x1, y0, y1}};
}
/* the outline cut into squares small enough to bend, each at its own height */
export function fillGeometry(outline, F, ground, y, size){
  const {x0, x1, y0, y1} = F.box, span = Math.max(x1 - x0, y1 - y0), g = size || Math.max(.35, Math.min(1.2, span/60));
  const nx = Math.ceil((x1 - x0)/g), ny = Math.ceil((y1 - y0)/g), pos = [], uv = [], idx = [], ids = new Map();
  const vert = (px, py)=>{
    const key = Math.round(px*2000)+"|"+Math.round(py*2000);
    let i = ids.get(key);
    if(i == null){ i = pos.length/3; ids.set(key, i); pos.push(px, y + ground(px, py) + F.surface(px, py), py); uv.push(px, -py); }
    return i;
  };
  const tri = (a, b, c)=>{ if(a !== b && b !== c && a !== c) idx.push(a, b, c); };
  /* squares the edge passes through are cut to it; the rest are in or out whole */
  const cut = new Set();
  outline.forEach((p, i)=>{
    const q = outline[(i + 1)%outline.length], n = Math.ceil(Math.hypot(q.x - p.x, q.y - p.y)/g*8) + 1;
    for(let k = 0; k <= n; k++){
      const u = (p.x + (q.x - p.x)*k/n - x0)/g, v = (p.y + (q.y - p.y)*k/n - y0)/g;
      for(const du of [-.02, .02]) for(const dv of [-.02, .02]) cut.add(Math.floor(u + du)+","+Math.floor(v + dv));
    }
  });
  const clip = (poly, axis, at, side)=>{
    const out = [];
    for(let i = 0; i < poly.length; i++){
      const a = poly[i], b = poly[(i + 1)%poly.length], da = (a[axis] - at)*side, db = (b[axis] - at)*side;
      if(da >= 0) out.push(a);
      if((da > 0 && db < 0) || (da < 0 && db > 0)){ const t = da/(da - db), m = {x:a.x + (b.x - a.x)*t, y:a.y + (b.y - a.y)*t}; m[axis] = at; out.push(m); }
    }
    return out;
  };
  for(let i = 0; i < nx; i++){
    const l = x0 + i*g, r = l + g;
    let column = null;
    for(let j = 0; j < ny; j++){
      const t = y0 + j*g, b = t + g;
      if(!cut.has(i+","+j)){
        if(!inside(outline, l + g/2, t + g/2)) continue;
        const A = vert(l, t), B = vert(r, t), C = vert(r, b), D = vert(l, b);
        if((i + j)%2){ tri(A, D, C); tri(A, C, B); } else { tri(A, D, B); tri(B, D, C); }
        continue;
      }
      column ??= clip(clip(outline, "x", l, 1), "x", r, -1);
      const poly = clip(clip(column, "y", t, 1), "y", b, -1).filter((p, k, P)=>{ const q = P[(k + 1)%P.length]; return Math.hypot(p.x - q.x, p.y - q.y) > 1e-4; });
      if(poly.length < 3) continue;
      for(const f of THREE.ShapeUtils.triangulateShape(poly.map(p=>new THREE.Vector2(p.x, p.y)), [])){
        const [p, q, s] = f.map(k=>poly[k]), up = (q.x - p.x)*(s.y - p.y) - (q.y - p.y)*(s.x - p.x) < 0;
        const a = vert(p.x, p.y), c = vert(q.x, q.y), d = vert(s.x, s.y);
        if(up) tri(a, c, d); else tri(a, d, c);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}
