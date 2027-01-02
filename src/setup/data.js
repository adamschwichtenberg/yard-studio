/* Where new-property setup gets its facts. All free, no key, called straight
   from the browser with nothing but the spot being looked at:
   - Address: OpenStreetMap's Nominatim (one search at a time, when asked).
   - Building outlines: Overture Maps' buildings, and FEMA's USA Structures,
     which also carry street addresses. Both hosted by Esri.
   - Property lines: North Dakota's statewide parcels. Other states go in
     PARCELS once a free statewide layer has been checked.
   - Aerial photo: Esri World Imagery, looked at and never stored in a plan. */
import { area, centroid, inside, tidy, distTo } from "./shapes.js";

const FT = 3.28084;
const OVERTURE = "https://services1.arcgis.com/SvBZpJ7eKEZhhKPa/arcgis/rest/services/OMF_Buildings_CONUS/FeatureServer/0";
const FEMA = "https://services2.arcgis.com/FiaPA4ga0iQKduv3/ArcGIS/rest/services/USA_Structures_View/FeatureServer/0";
const PARCELS = [
  {key:"nd", label:"North Dakota parcel map", box:[-104.06, 45.93, -96.55, 49.01],
   url:"https://services1.arcgis.com/GOcSXpzwBHyk2nog/arcgis/rest/services/NDGISHUB_Parcels/FeatureServer/0"}
];
export const IMAGERY = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile";
export const IMAGERY_CREDIT = "Imagery © Esri, Maxar, Earthstar Geographics";

/* metres per degree at a latitude (WGS84) */
function perDeg(lat){
  const p = lat*Math.PI/180;
  return {lat:111132.92 - 559.82*Math.cos(2*p) + 1.175*Math.cos(4*p), lon:111412.84*Math.cos(p) - 93.5*Math.cos(3*p)};
}
/* feet east and south of an origin <-> latitude and longitude */
export function frame(o){
  const k = perDeg(o.lat);
  return {o,
    geo:p=>({lat:o.lat - p.y/FT/k.lat, lng:o.lon + p.x/FT/k.lon}),
    ft:g=>({x:((g.lng ?? g.lon) - o.lon)*k.lon*FT, y:-(g.lat - o.lat)*k.lat*FT})};
}

async function getJSON(url, ms = 15000){
  const stop = new AbortController(), t = setTimeout(()=>stop.abort(), ms);
  try{
    const r = await fetch(url, {signal:stop.signal});
    if(!r.ok) throw new Error("HTTP " + r.status);
    const d = await r.json();
    if(d.error) throw new Error(d.error.message || "service error");
    return d;
  } finally { clearTimeout(t); }
}
const ask = (layer, params)=>getJSON(layer + "/query?" + new URLSearchParams({f:"json", outSR:"4326", geometryPrecision:"8", inSR:"4326", spatialRel:"esriSpatialRelIntersects", ...params}));
/* the biggest outer ring of a feature, in feet */
function ring(f, F){
  const rings = (f.geometry?.rings || []).map(r=>r.slice(0, -1).map(([lng, lat])=>F.ft({lng, lat}))).filter(r=>r.length > 2);
  return rings.sort((a, b)=>area(b) - area(a))[0] || null;
}
const around = (F, c, ft)=>{ const a = F.geo({x:c.x - ft, y:c.y + ft}), b = F.geo({x:c.x + ft, y:c.y - ft}); return [a.lng, a.lat, b.lng, b.lat].join(","); };

/* Buildings near a point: [{pts, area, height, floors, addr, from}] */
export async function buildingsNear(F, c, ft = 260){
  const box = {geometry:around(F, c, ft), geometryType:"esriGeometryEnvelope"};
  const [ov, fe] = await Promise.allSettled([
    ask(OVERTURE, {...box, outFields:"height,numFloors,class"}),
    ask(FEMA, {...box, outFields:"PROP_ADDR,HEIGHT,OCC_CLS"})]);
  if(ov.status === "rejected" && fe.status === "rejected") throw ov.reason;
  const read = (r, from, more)=>r.status === "fulfilled" ? (r.value.features || []).map(f=>{
    const pts = ring(f, F);
    return pts && {pts:tidy(pts), area:area(pts), from, ...more(f.attributes)};
  }).filter(Boolean) : [];
  const A = read(ov, "Overture", a=>({height:a.height > 2 ? a.height*FT : null, floors:a.numFloors || null, addr:""}));
  const B = read(fe, "FEMA", a=>({height:a.HEIGHT > 2 ? a.HEIGHT*FT : null, floors:null, addr:a.PROP_ADDR || ""}));
  const out = [...A];
  for(const b of B){
    const c2 = centroid(b.pts), twin = A.find(a=>inside(a.pts, c2.x, c2.y) || inside(b.pts, centroid(a.pts).x, centroid(a.pts).y));
    if(twin){ twin.addr ||= b.addr; twin.height ??= b.height; } else out.push(b);
  }
  return out;
}
/* Which of them is the address? Its own number if one carries it, else the nearest one big enough to live in. */
export function pickHouse(list, pin, number){
  const homes = list.filter(b=>b.area > 450);
  const n = String(number || "").trim().toLowerCase();
  const named = n ? homes.filter(b=>b.addr.trim().toLowerCase().split(/\s+/)[0] === n) : [];
  const near = a=>a.map(b=>({b, d:inside(b.pts, pin.x, pin.y) ? 0 : distTo(b.pts, pin)})).sort((p, q)=>p.d - q.d)[0];
  const hit = near(named);
  if(hit && hit.d < 200) return {house:hit.b, how:"address"};
  const any = near(homes);
  return any && any.d < 120 ? {house:any.b, how:"nearest"} : {house:null, how:""};
}
/* The property a point stands on: {pts, label}, or null where no free map covers it. */
export async function parcelAt(F, p){
  const g = F.geo(p), src = PARCELS.find(s=>g.lng > s.box[0] && g.lat > s.box[1] && g.lng < s.box[2] && g.lat < s.box[3]);
  if(!src) return null;
  const d = await ask(src.url, {geometry:`${g.lng},${g.lat}`, geometryType:"esriGeometryPoint", outFields:"OBJECTID"});
  const best = (d.features || []).map(f=>ring(f, F)).filter(Boolean).sort((a, b)=>area(a) - area(b))[0];
  return best ? {pts:tidy(best, .5, .2), label:src.label} : null;
}

/* ---------- aerial photo ---------- */
const tileAt = (g, z)=>{ const n = 2**z, r = g.lat*Math.PI/180; return {x:(g.lng + 180)/360*n, y:(1 - Math.asinh(Math.tan(r))/Math.PI)/2*n}; };
const zooms = new Map();
/* the sharpest photo there is at a spot; past it the service sends blank tiles */
export async function sharpest(g, top = 21){
  const key = g.lat.toFixed(3) + "," + g.lng.toFixed(3);
  if(zooms.has(key)) return zooms.get(key);
  /* its "no photo here" answer is not readable across sites, so try an image */
  for(let z = top; z > 16; z--){
    const t = tileAt(g, z);
    if(await loadTile(z, Math.floor(t.x), Math.floor(t.y))){ zooms.set(key, z); return z; }
  }
  return 19;
}
function loadTile(z, x, y){
  return new Promise(done=>{
    const im = new Image();
    im.crossOrigin = "anonymous";
    im.onload = ()=>done(im); im.onerror = ()=>done(null);
    im.src = `${IMAGERY}/${z}/${y}/${x}?blankTile=false`;
  });
}
/* Draw the photo onto a canvas. `toCanvas` turns {lat, lng} into canvas pixels,
   so the canvas can be turned to match a plan. Returns how many tiles arrived. */
export async function paintAerial(ctx, corners, toCanvas, z){
  const t = corners.map(g=>tileAt(g, z)), b = {x0:Math.min(...t.map(q=>q.x)), x1:Math.max(...t.map(q=>q.x)), y0:Math.min(...t.map(q=>q.y)), y1:Math.max(...t.map(q=>q.y))};
  const n = 2**z, back = (x, y)=>({lng:x/n*360 - 180, lat:Math.atan(Math.sinh(Math.PI*(1 - 2*y/n)))*180/Math.PI}), jobs = [];
  if((b.x1 - b.x0 + 1)*(b.y1 - b.y0 + 1) > 400) return z > 17 ? paintAerial(ctx, corners, toCanvas, z - 1) : 0;
  for(let y = Math.floor(b.y0); y <= b.y1; y++) for(let x = Math.floor(b.x0); x <= b.x1; x++)
    jobs.push(loadTile(z, x, y).then(im=>{
      if(!im) return 0;
      const o = toCanvas(back(x, y)), u = toCanvas(back(x + 1, y)), v = toCanvas(back(x, y + 1)), w = im.naturalWidth || 256, s = 1 + .6/w;
      ctx.save();
      ctx.setTransform((u[0] - o[0])/w*s, (u[1] - o[1])/w*s, (v[0] - o[0])/w*s, (v[1] - o[1])/w*s, o[0], o[1]);
      ctx.drawImage(im, 0, 0);
      ctx.restore();
      return 1;
    }));
  return (await Promise.all(jobs)).reduce((a, k)=>a + k, 0);
}
/* 0 to 1 of shadow brightening, as the power to raise a 0..1 colour to */
export const liftPower = k=>1 - .62*Math.max(0, Math.min(1, k || 0));
