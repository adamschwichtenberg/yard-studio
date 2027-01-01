/* ============================================================ library filters
   What the library can filter a plant by, worked out from the catalogs rather
   than typed in per plant, so a new plant is filed by its own colours, shape
   and bloom. Data only; app.js draws the panel. */
const hsl = hex=>{
  const r = (hex >> 16)/255, g = (hex >> 8 & 255)/255, b = (hex & 255)/255, hi = Math.max(r, g, b), lo = Math.min(r, g, b), d = hi - lo, l = (hi + lo)/2;
  const h = !d ? 0 : hi === r ? ((g - b)/d + 6)%6 : hi === g ? (b - r)/d + 2 : (r - g)/d + 4;
  return [h*60, d ? d/(1 - Math.abs(2*l - 1)) : 0, l];
};
export const LEAF_COLORS = [["green", "Green", 0x4a7a36], ["blue", "Blue & silver", 0x8cb0ac], ["gold", "Gold", 0xd0c03c], ["red", "Red & purple", 0x7a2a3c]];
export function leafColor(hex){
  if(hex == null) return "green";
  const [h, s, l] = hsl(hex);
  if(s < .16 && l > .5) return "blue";
  if(h < 22 || h >= 290) return "red";
  if(h < 62) return l > .3 && s > .3 ? "gold" : "green";
  if(h < 78 && l > .45 && s > .35) return "gold";
  return h >= 135 ? "blue" : "green";
}
export const TREE_FORMS = [["cone", "Cone"], ["column", "Narrow"], ["round", "Rounded"], ["vase", "Vase & wide"], ["mound", "Globe & mound"], ["weep", "Weeping"]];
const FORM = {pyramidal:"cone", teardrop:"cone", columnar:"column", spire:"column", fastigiate:"column", vase:"vase", spreading:"vase", globe:"mound", mound:"mound", weeping:"weep"};
/* `trained`: a variety whose weeping shape the app can train */
export const treeForm = (p, trained)=>trained || /weep|pendul/i.test(p.n+" "+p.sci) ? "weep" : FORM[p.s] || "round";
export const BED_FORMS = [["upright", "Upright"], ["mound", "Mounding"], ["spread", "Spreading"]];
export const bedForm = p=>p.h >= p.w*1.35 ? "upright" : p.h <= p.w*.55 ? "spread" : "mound";
/* the months, 1 to 12, that a stretch of days touches */
export function monthsOf(from, to){
  const m = d=>new Date(d*86400000).getUTCMonth(), out = [];
  for(let i = m(from), n = 0; n < 12; i = (i+1)%12, n++){ out.push(String(i+1)); if(i === m(to)) break; }
  return out;
}
