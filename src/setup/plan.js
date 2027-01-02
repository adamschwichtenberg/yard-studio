/* Turns a finished setup draft into yard items. The plan is laid out with the
   front of the house toward the bottom, so walls and grid run square. */
import { area, bounds, boxCorners, centroid, clamp, distTo, inside, nearestOn, orientedBox, roofOf, seat, turn, widen } from "./shapes.js";
import { autoOpenings, houseFrame, newOpening } from "../house.js";

const DEG = Math.PI/180, r2 = v=>+v.toFixed(2);
export const KINDS = {
  deck:    {label:"Deck", ask:"Is there a deck?", how:"Tap each corner of the deck.", shape:"area", square:true, height:.5},
  patio:   {label:"Patio", ask:"Is there a patio?", how:"Tap around its edge.", shape:"area", surface:"concrete"},
  driveway:{label:"Driveway", ask:"Is there a driveway?", how:"Tap each corner of the driveway.", shape:"area"},
  walk:    {label:"Walkway", ask:"Any walkways?", how:"Tap along the middle of the walk, end to end.", shape:"path", width:4},
  shed:    {label:"Shed or other building", ask:"A shed or other building?", how:"Tap each corner of its roof.", shape:"area", square:true, height:10},
  fence:   {label:"Fence", ask:"Is there a fence?", how:"Tap along the fence, post by post where it turns. It sticks to the property line when you are close.", shape:"path", style:"privacy", height:6},
  planting:{label:"Planting bed", ask:"Any planting beds?", how:"Tap around the edge of the bed.", shape:"area", mulch:"bark"},
  bed:     {label:"Raised bed", ask:"Any raised garden beds?", how:"Tap its four corners.", shape:"area", square:true},
  tree:    {label:"Tree or large shrub", ask:"Any trees or large shrubs?", how:"Tap the middle of each one, then drag its edge to size.", shape:"spot", tree:"shade", d:18}
};
export const TREES = {
  shade:    {label:"Shade tree", ratio:1.15},
  small:    {label:"Small or flowering tree", ratio:1.05},
  evergreen:{label:"Spruce or pine", ratio:2},
  narrow:   {label:"Narrow evergreen", ratio:2.6},
  shrub:    {label:"Large shrub", ratio:.9}
};
/* the compass bearing the front of the house looks to */
export const frontBearing = d=>((Math.atan2(d.front.x, -d.front.y)/DEG)%360 + 360)%360;

/* A wing drawn a little short of the main front would hide its own garage door
   inside the house: bring its front just clear of it. */
function standProud(s, main, front){
  if(s === main) return s;
  const reach = q=>{ const u = turn({x:1, y:0}, q.rot), v = turn({x:0, y:1}, q.rot); return (q.x - main.x)*front.x + (q.y - main.y)*front.y + Math.abs(u.x*front.x + u.y*front.y)*q.w/2 + Math.abs(v.x*front.x + v.y*front.y)*q.h/2; };
  const gap = reach(main) + .6 - reach(s);
  if(gap <= 0 || gap > 4) return s;
  const wide = Math.abs(turn({x:1, y:0}, s.rot).x*front.x + turn({x:1, y:0}, s.rot).y*front.y) > .7;
  return {...s, x:s.x + front.x*gap/2, y:s.y + front.y*gap/2, [wide ? "w" : "h"]:(wide ? s.w : s.h) + gap};
}
/* one part of the house as a building in the plan */
function structure(s, name){
  const R = roofOf(s);
  return {type:"structure", name, x:s.x, y:s.y, rot:s.rot, poly:[{x:-s.w/2, y:-s.h/2}, {x:s.w/2, y:-s.h/2}, {x:s.w/2, y:s.h/2}, {x:-s.w/2, y:s.h/2}],
    height:r2(R.top), eave:r2(R.eave), roof:R.gable ? "gable" : "hip", ...(R.gable && s.roof === "turn" ? {ridge:"turn"} : {}), ...(R.ridge ? {ridgeAt:r2(R.ridge)} : {})};
}
function openings(o, s, draft, sections, walks, decks){
  const F = houseFrame(o), others = sections.filter(q=>q.id !== s.id);
  const world = (e, t, out = 1)=>{ const p = turn({x:e.A.x + (e.B.x - e.A.x)*t + e.nx*out, y:e.A.y + (e.B.y - e.A.y)*t + e.ny*out}, o.rot); return {x:o.x + p.x, y:o.y + p.y}; };
  const covered = (e, t, top)=>{ const p = world(e, t); return others.some(q=>{ const h = roofOf(q).at(p); return h != null && Math.max(h, 7) > top - 2; }); };
  const facing = (e, v)=>{ const n = turn({x:e.nx, y:e.ny}, o.rot); return n.x*v.x + n.y*v.y; };
  const front = F.edges.reduce((a, b)=>facing(b, draft.front) > facing(a, draft.front) ? b : a);
  let list = autoOpenings(F, -1).filter(op=>!covered(F.edges[op.wall], op.t, op.y + op.h));
  const place = (kind, e, t, y)=>{
    const op = newOpening(kind, e.i);
    if(op.w > e.len - 1) return;
    op.t = +clamp(t, (op.w/2 + .5)/e.len, 1 - (op.w/2 + .5)/e.len).toFixed(4); op.y = y ?? op.y;
    op.h = Math.min(op.h, F.eave - op.y - .4);
    /* make room for it */
    list = list.filter(x=>x.wall !== e.i || Math.abs(x.t - op.t)*e.len > (x.w + op.w)/2 + .6 || x.y > op.y + op.h + .2 || x.y + x.h < op.y - .2);
    list.push(op);
  };
  if(s.garage) place(front.len >= 19 ? "garage2" : "garage1", front, .5, .3);
  else if(!draft.sections.some(q=>q.garage)) for(const w of draft.items.filter(i=>i.kind === "driveway")){
    /* no garage picked out, but a driveway runs up to this wall */
    const a = world(front, 0, 0), b = world(front, 1, 0), hit = [];
    for(let k = 0; k <= 60; k++){ const p = {x:a.x + (b.x - a.x)*k/60, y:a.y + (b.y - a.y)*k/60}; if((inside(w.pts, p.x, p.y) || distTo(w.pts, p) < 2.5) && !covered(front, k/60, 7)) hit.push(k/60); }
    const wide = hit.length ? (hit.at(-1) - hit[0])*front.len : 0;
    if(wide > 8) place(wide > 15 && front.len > 18 ? "garage2" : "garage1", front, (hit[0] + hit.at(-1))/2, .3);
  }
  /* the front door: where a walk arrives, else the widest open stretch of the front */
  if(draft.doorOn === s.id){
    let t = null, near = 9;
    for(const w of walks) for(const p of [w[0], w.at(-1)]){
      const a = world(front, 0, 0), b = world(front, 1, 0), q = nearestOn(a, b, p);
      if(q.d < near && !covered(front, q.t, 7)){ near = q.d; t = q.t; }
    }
    if(t == null){
      let run = null, best = null;
      for(let k = 0; k <= 40; k++){
        const c = k === 40 || covered(front, (k + .5)/40, 7);
        if(!c) run ??= k; else if(run != null){ if(!best || k - run > best[1] - best[0]) best = [run, k]; run = null; }
      }
      t = best ? (best[0] + best[1])/80 : .5;
    }
    place("entry", front, t, .8);
  }
  /* a patio door where a deck or patio meets the back or a side */
  for(const d of decks){
    const c = centroid(d.pts);
    let best = null;
    for(const e of F.edges){
      if(e === front && s.garage || e.len < 8) continue;
      const q = nearestOn(world(e, 0, 0), world(e, 1, 0), c), gap = distTo(d.pts, q);
      if((gap < 3 || inside(d.pts, q.x, q.y)) && !covered(e, q.t, 7) && facing(e, {x:c.x - q.x, y:c.y - q.y}) > 0 && (!best || q.d < best.d)) best = {e, t:q.t, d:q.d};
    }
    if(best && !list.some(x=>x.kind === "patio" && x.wall === best.e.i)) place("patio", best.e, best.t, Math.min((d.height ?? .3) + .25, Math.max(.5, F.eave - 7.2)));
  }
  return list.map((op, i)=>({...op, id:i + 1}));
}

/* draft -> {boundary, objects, north, anchor}; trees come back as {type:"tree", kind, d, height} for the app to fill in */
export function buildPlan(draft, F){
  const north = (frontBearing(draft) + 180)%360, b = bounds(draft.lot), mid = {x:b.cx, y:b.cy};
  const P = p=>turn({x:p.x - mid.x, y:p.y - mid.y}, -north);
  const item = (type, name, pts, more = {})=>{
    const q = pts.map(P), c = bounds(q);
    return {type, name, x:r2(c.cx), y:r2(c.cy), rot:0, poly:q.map(p=>({x:r2(p.x - c.cx), y:r2(p.y - c.cy)})), ...more};
  };
  const settle = o=>{ const p = P(o); return {...o, x:r2(p.x), y:r2(p.y), rot:r2(((o.rot - north)%360 + 540)%360 - 180)}; };
  const of = k=>draft.items.filter(i=>i.kind === k), objects = [], secs = draft.sections;
  for(const i of of("driveway")) objects.push(item("driveway", "Driveway", i.pts));
  for(const i of of("walk")) objects.push(item("sidewalk", "Walkway", widen(i.pts, i.width)));
  for(const i of of("patio")) objects.push(item("deck", "Patio", i.pts, {height:.2, surface:i.surface}));
  for(const i of of("deck")) objects.push(item("deck", "Deck", i.pts, {height:i.height, surface:"wood"}));
  const walks = of("walk").map(i=>i.pts), decks = [...of("deck"), ...of("patio").map(i=>({...i, height:.2}))].sort((a, z)=>z.height - a.height);
  const doors = secs.filter(s=>!s.garage), main = secs[0], d2 = {...draft, doorOn:(doors[0] || main)?.id};
  const seated = secs.map(s=>seat(standProud(s, main, draft.front), main));
  seated.forEach((s, k)=>{
    const o = structure(s, secs[k].garage ? "Garage" : k ? `House part ${k + 1}` : "House");
    o.openings = openings(o, s, d2, seated, walks, decks);
    if(secs.length > 1) o.group = 1;
    objects.push(settle(o));
  });
  for(const i of of("shed")){
    const q = orientedBox(i.pts), s = {...q, roof:"gable", pitch:"medium", eave:Math.max(6, i.height - 3)}, o = structure(s, "Shed");
    if(area(i.pts) > 320) o.name = "Outbuilding";
    objects.push(settle(o));
  }
  for(const i of of("fence")) objects.push(item("fence", "Fence", i.pts, {style:i.style, height:i.height}));
  for(const i of of("planting")) objects.push(item("planting", "Planting bed", i.pts, {smooth:true, mulch:i.mulch, fill:.35, plants:[]}));
  for(const i of of("bed")){ const q = orientedBox(i.pts); objects.push(settle({type:"bed", name:"Raised bed", x:q.x, y:q.y, w:r2(q.w), h:r2(q.h), rot:q.rot})); }
  for(const i of of("tree")){ const p = P(i.pts[0]); objects.push({type:"tree", kind:i.tree, x:r2(p.x), y:r2(p.y), spread:r2(i.d), height:r2(i.height || i.d*TREES[i.tree].ratio)}); }
  const g = F.geo(mid);
  return {boundary:draft.lot.map(P).map(p=>({x:r2(p.x), y:r2(p.y)})), objects, north:r2(north), anchor:{lat:g.lat, lon:g.lng}, label:draft.label};
}
