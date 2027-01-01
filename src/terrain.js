/* ============================================================ yard slope
   The height of the lawn at any point of the yard. The plan stores

     slope:{on,
       lines:[{id, x0, y0, x1, y1, rise, curve}],
       pins:[{id, x, y, h, reach}]}

   in feet. A line is drawn the way the ground runs: level up to its first
   end, then climbing (or, with a negative `rise`, falling) to its second end,
   and level again beyond. `curve` runs from 0, an even grade, to 1, one that
   starts gently and keeps getting steeper. Several lines add up.

   A pin holds the ground at a measured height `h`. Between pins whose
   reaches meet, the ground runs smoothly from one to the next; away from
   them it eases back, over `reach` feet, to what the lines say.

   Buildings and patios stand on level pads: `pads` lists them as
   {polys, level}, and the ground is graded to meet them.

   makeTerrain() works all of this out once, on a grid of triangles. The lawn
   is drawn from the same triangles and at() reads heights off them, so
   whatever stands on at() sits exactly on the lawn. */

const clamp = (v, a, b)=>Math.max(a, Math.min(b, v));
const ease = t=>{ t = clamp(t, 0, 1); return t*t*(3 - 2*t); };

export const SLOPE_MAX = 20;               // feet up or down
export const REACH = {min:8, max:120, def:40};
const MAX_LINES = 6, MAX_PINS = 60;

/* a plan's slope, with anything missing or odd put right */
export function cleanSlope(s){
  const num = (v, lo, hi, d)=>Number.isFinite(v) ? clamp(v, lo, hi) : d, out = {on:!!s?.on, lines:[], pins:[]};
  let id = 1;
  for(const l of Array.isArray(s?.lines) ? s.lines : []){
    if(out.lines.length >= MAX_LINES || !l || ![l.x0, l.y0, l.x1, l.y1].every(Number.isFinite) || Math.hypot(l.x1 - l.x0, l.y1 - l.y0) < 1) continue;
    out.lines.push({id:id++, x0:l.x0, y0:l.y0, x1:l.x1, y1:l.y1, rise:num(l.rise, -SLOPE_MAX, SLOPE_MAX, 0), curve:num(l.curve, 0, 1, .5)});
  }
  for(const p of Array.isArray(s?.pins) ? s.pins : []){
    if(out.pins.length >= MAX_PINS || !p || ![p.x, p.y].every(Number.isFinite)) continue;
    out.pins.push({id:id++, x:p.x, y:p.y, h:num(p.h, -SLOPE_MAX, SLOPE_MAX, 0), reach:num(p.reach, REACH.min, REACH.max, REACH.def)});
  }
  return out;
}
export const slopeFull = (s, kind)=>kind === "line" ? s.lines.length >= MAX_LINES : s.pins.length >= MAX_PINS;

/* how much of a line's rise is done a fraction t along it. The first few
   feet are rounded, so an even grade doesn't start with a crease. */
export function lineShare(l, t){
  if(t <= 0) return 0;
  if(t >= 1) return 1;
  const L = Math.hypot(l.x1 - l.x0, l.y1 - l.y0), w = Math.min(.25, 4/L), soft = v=>Math.sqrt(v*v + w*w) - w;
  return Math.pow(soft(t)/soft(1), 1 + 1.5*l.curve);
}
function lineHeight(l, x, y){
  const dx = l.x1 - l.x0, dy = l.y1 - l.y0;
  return l.rise*lineShare(l, ((x - l.x0)*dx + (y - l.y0)*dy)/(dx*dx + dy*dy));
}
const fromLines = (s, x, y)=>{ let h = 0; for(const l of s.lines) h += lineHeight(l, x, y); return h; };

/* A smooth sheet through the pins (a multiquadric), measured from the lines. */
function pinSheet(s){
  /* two pins on one spot can't both be right: the later one wins */
  const pins = s.pins.filter((p, i)=>!s.pins.some((q, j)=>j > i && Math.hypot(p.x - q.x, p.y - q.y) < .5));
  const n = pins.length;
  if(!n) return null;
  const off = pins.map(p=>p.h - fromLines(s, p.x, p.y)), phi = (dx, dy)=>-Math.sqrt(dx*dx + dy*dy + 64)/50, m = n + 1;
  const A = Array.from({length:m}, ()=>new Float64Array(m + 1));
  for(let i = 0; i < n; i++){
    for(let j = 0; j < n; j++) A[i][j] = phi(pins[i].x - pins[j].x, pins[i].y - pins[j].y);
    A[i][n] = A[n][i] = 1; A[i][m] = off[i];
  }
  for(let c = 0; c < m; c++){
    let q = c;
    for(let r = c + 1; r < m; r++) if(Math.abs(A[r][c]) > Math.abs(A[q][c])) q = r;
    [A[c], A[q]] = [A[q], A[c]];
    for(let r = 0; r < m; r++) if(r !== c && A[r][c]){ const f = A[r][c]/A[c][c]; for(let k = c; k <= m; k++) A[r][k] -= f*A[c][k]; }
  }
  const w = A.map((r, i)=>r[m]/r[i]), lo = Math.min(...off), hi = Math.max(...off), room = (hi - lo)*.15;
  return (x, y)=>{
    let apart = 1;
    for(const p of pins){ const d = Math.hypot(x - p.x, y - p.y); if(d < p.reach) apart *= ease(d/p.reach); }
    if(apart >= 1) return 0;
    let v = w[n];
    for(let i = 0; i < n; i++) v += w[i]*phi(x - pins[i].x, y - pins[i].y);
    return clamp(v, lo - room, hi + room)*(1 - apart);
  };
}

function inside(poly, x, y){
  let hit = false;
  for(let i = 0, j = poly.length - 1; i < poly.length; j = i++)
    if((poly[i].y > y) !== (poly[j].y > y) && x < (poly[j].x - poly[i].x)*(y - poly[i].y)/(poly[j].y - poly[i].y) + poly[i].x) hit = !hit;
  return hit;
}
function distance(poly, x, y){
  if(inside(poly, x, y)) return 0;
  let best = Infinity;
  for(let i = 0, j = poly.length - 1; i < poly.length; j = i++){
    const ax = poly[j].x, ay = poly[j].y, dx = poly[i].x - ax, dy = poly[i].y - ay, L = dx*dx + dy*dy;
    const t = L ? clamp(((x - ax)*dx + (y - ay)*dy)/L, 0, 1) : 0;
    best = Math.min(best, (x - ax - dx*t)**2 + (y - ay - dy*t)**2);
  }
  return Math.sqrt(best);
}

/* boundary: the lot. clusters: [{ids, pads:[poly…], feet:[poly…]}], things that
   share one level: `feet` are the footprints that set it, `pads` the ones the
   ground is graded flat under. Returns null for a level yard. */
export function makeTerrain(slope, boundary, clusters = []){
  if(!slope?.on || (!slope.lines.some(l=>l.rise) && !slope.pins.length)) return null;
  const sheet = pinSheet(slope), lay = sheet ? (x, y)=>fromLines(slope, x, y) + sheet(x, y) : (x, y)=>fromLines(slope, x, y);
  let bx0 = Infinity, by0 = Infinity, bx1 = -Infinity, by1 = -Infinity;
  for(const p of boundary){ bx0 = Math.min(bx0, p.x); by0 = Math.min(by0, p.y); bx1 = Math.max(bx1, p.x); by1 = Math.max(by1, p.y); }
  const span = Math.max(bx1 - bx0, by1 - by0), g = clamp(span/130, .8, 7);

  /* each pad sits at the average height of the land it covers */
  const level = new Map(), pads = [];
  for(const c of clusters){
    let sum = 0, n = 0, lo = Infinity, hi = -Infinity;
    for(const poly of c.feet){
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for(const p of poly){ x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
      for(let i = 0; i <= 8; i++) for(let j = 0; j <= 8; j++){
        const x = x0 + (x1 - x0)*i/8, y = y0 + (y1 - y0)*j/8;
        if(!inside(poly, x, y)) continue;
        const h = lay(x, y); sum += h; n++; lo = Math.min(lo, h); hi = Math.max(hi, h);
      }
      for(const p of poly){ const h = lay(p.x, p.y); sum += h; n++; lo = Math.min(lo, h); hi = Math.max(hi, h); }
    }
    const at = n ? sum/n : 0;
    for(const id of c.ids) level.set(id, at);
    /* room for the grade: no steeper than about one in four */
    const room = clamp(5 + 4*Math.max(hi - at, at - lo), 5, 40);
    for(const poly of c.pads){
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for(const p of poly){ x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
      const r = room + g*1.5;
      pads.push({poly, at, room, x0:x0 - r, y0:y0 - r, x1:x1 + r, y1:y1 + r});
    }
  }
  const height = (x, y)=>{
    let keep = 1, sum = 0, weight = 0;
    for(const p of pads){
      if(x < p.x0 || x > p.x1 || y < p.y0 || y > p.y1) continue;
      const d = Math.max(0, distance(p.poly, x, y) - g*1.5);           // flat a little past the walls
      if(d <= 0) return p.at;
      if(d >= p.room) continue;
      const k = ease(d/p.room), w = (1 - k)/d;
      keep *= k; sum += w*p.at; weight += w;
    }
    const h = lay(x, y);
    return weight ? h*keep + sum/weight*(1 - keep) : h;
  };

  /* the grid: squares of g feet from the lot's corner, each two triangles */
  const nx = Math.ceil((bx1 - bx0)/g) + 1, ny = Math.ceil((by1 - by0)/g) + 1, H = new Float32Array((nx + 1)*(ny + 1));
  let lo = Infinity, hi = -Infinity, steep = 0;
  for(let j = 0; j <= ny; j++) for(let i = 0; i <= nx; i++){
    const h = height(bx0 + i*g, by0 + j*g), k = j*(nx + 1) + i;
    H[k] = h; lo = Math.min(lo, h); hi = Math.max(hi, h);
    if(i) steep = Math.max(steep, Math.abs(h - H[k - 1])/g);
    if(j) steep = Math.max(steep, Math.abs(h - H[k - nx - 1])/g);
  }
  const away = 150;                         // past the property line the land eases back to level
  const at = (x, y)=>{
    const u = (x - bx0)/g, v = (y - by0)/g, i = Math.floor(u), j = Math.floor(v);
    if(i < 0 || j < 0 || i >= nx || j >= ny) return height(x, y)*(1 - ease(Math.hypot(Math.max(bx0 - x, 0, x - bx1), Math.max(by0 - y, 0, y - by1))/away));
    const s = u - i, t = v - j, k = j*(nx + 1) + i, a = H[k], b = H[k + 1], d = H[k + nx + 1], c = H[k + nx + 2];
    if((i + j)%2) return s > t ? a + (b - a)*s + (c - b)*t : a + (d - a)*t + (c - d)*s;
    return s + t < 1 ? a + (b - a)*s + (d - a)*t : c + (d - c)*(1 - s) + (b - c)*(1 - t);
  };
  return {at, level, g, min:lo, max:hi, steep:steep*Math.SQRT2, grid:{x0:bx0, y0:by0, nx, ny, H}};
}

/* level lines of the land, every `step` feet: [x, y, h, x, y, h, …] in pairs */
export function contours(T, step, keep){
  const {x0, y0, nx, ny, H} = T.grid, g = T.g, out = [];
  const tri = P=>{
    const lo = Math.min(P[0][2], P[1][2], P[2][2]), hi = Math.max(P[0][2], P[1][2], P[2][2]);
    for(let n = Math.ceil((lo + 1e-5)/step); n*step < hi; n++){
      const h = n*step, cut = [];
      for(let e = 0; e < 3 && cut.length < 2; e++){
        const a = P[e], b = P[(e + 1)%3];
        if((a[2] < h) === (b[2] < h)) continue;
        const t = (h - a[2])/(b[2] - a[2]); cut.push([a[0] + (b[0] - a[0])*t, a[1] + (b[1] - a[1])*t]);
      }
      if(cut.length === 2 && keep((cut[0][0] + cut[1][0])/2, (cut[0][1] + cut[1][1])/2)) out.push(cut[0][0], cut[0][1], h, cut[1][0], cut[1][1], h);
    }
  };
  for(let j = 0; j < ny; j++) for(let i = 0; i < nx; i++){
    const P = (a, b)=>[x0 + (i + a)*g, y0 + (j + b)*g, H[(j + b)*(nx + 1) + i + a]], A = P(0, 0), B = P(1, 0), C = P(1, 1), D = P(0, 1);
    if((i + j)%2){ tri([A, B, C]); tri([A, C, D]); } else { tri([A, B, D]); tri([B, C, D]); }
  }
  return out;
}
