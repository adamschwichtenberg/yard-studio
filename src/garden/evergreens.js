/* ============================================================ evergreen shrubs
   Mugo pines, yews and globe arborvitae. (Dwarf spruces and firs grow limb by
   limb in Plant.whorled, models.js.) The outline is covered in
   single needled shoots: each is a pair of crossed cards seen from the side and
   a star of needles seen end-on, so the surface bristles from every angle. */
import { V, UP, GOLD, TAU, clamp, lerp, polar } from "./plantMath.js";
import { surface } from "./shrubs.js";

const rise = (foot, at)=>u=>foot + (1 - foot)*Math.sin(Math.PI/2*Math.min(1, u/at));
const OUTLINES = {
  mound:u=>rise(.84, .3)(u)*Math.pow(Math.max(0, 1 - Math.pow(u, 2.4)), .55),
  globe:u=>Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u*1.9 - .9), 2.3)), .5),
  cone: u=>rise(.86, .1)(u)*Math.pow(Math.max(0, 1 - u), .82)
};
/* L, w   a shoot's length and the width of its needles, in feet, on a plant 4 ft across
   up     how far shoots turn from facing out to standing straight up
   lump   how far the surface swells and dips, as a share of the radius */
const SHOOTS = {
  pine:  {side:"leaf:shoot-pine",   end:"leaf:star-pine",   L:.46, w:.4,  up:.62, lump:.15, cover:2.1},
  yew:   {side:"leaf:shoot-yew",    end:"leaf:star-spruce", L:.46, w:.26, up:.5,  lump:.14, cover:1.35},
  arb:   {side:"leaf:arborvitae",   fan:true,               L:.5,  w:.42, up:.7,  lump:.06, cover:3.4}
};
export function evergreen(P, {form, kind, trunk = 0}){
  const r = P.rnd, H = P.H, R = P.R, ch = H - trunk, K = SHOOTS[kind], shape = OUTLINES[form], tall = H > 9, k = tall ? clamp(Math.pow(R/2, .75), 1, 2) : clamp(Math.pow(R/2, .5), .62, 1.2), L = K.L*k, w = K.w*k;
  const a = r()*TAU, b = r()*TAU, swell = (u, az)=>1 - K.lump*(.5 - .3*Math.sin(az*4 + a + u*5) - .2*Math.sin(az*7 + b - u*8)), Re = R - L*.45, he = ch - L*.5;
  P.nrm = q=>V(q.x, (q.y - trunk - ch*.35)*R/ch + R*.3, q.z).normalize();
  P.ao = q=>{ const u = clamp((q.y - trunk)/ch, 0, 1), f = Math.hypot(q.x, q.z)/Math.max(.1, R*shape(u)); return clamp(.1 + .95*Math.pow(Math.max(f, u), 3), .1, 1); };
  if(trunk) P.tube("wood", [V(0, 0, 0), V(.03, trunk*.5, .02), V(0, trunk + ch*.2, 0)], Math.max(.07, H*.016), Math.max(.06, H*.012), 7);
  P.lathe("mass", Array.from({length:10}, (_, i)=>{ const u = i/9; return [trunk + u*he*.9, Math.max(.01, Re*shape(u)*.84)]; }), 12);
  const area = Math.PI*R*(R*.9 + 1.7*ch), n = clamp(Math.round(area*K.cover/(w*w)), 160, K.fan ? (tall ? 3600 : 1500) : 1000);
  surface(shape, Re, he, n, r).forEach(({u, az, k:kt}, i)=>{
    const e = .03, slope = Re*(shape(Math.max(0, u - e)) - shape(Math.min(1, u + e)))/(2*e*he), nr = V(Math.cos(az), clamp(slope, -.5, 5), Math.sin(az)).normalize();
    const deep = i%5 === 4 ? .86 : 1, q = polar(az, Re*shape(u)*kt*swell(u, az)*deep, trunk + he*u*lerp(1, deep, .5)*(.5 + .5*swell(u, az)) + .02);
    const d = nr.clone().lerp(UP, K.up*(.7 + .6*r())).add(V(r() - .5, r() - .5, r() - .5).multiplyScalar(.55)).normalize(), l = L*(.75 + .5*r());
    const foot = q.clone().addScaledVector(d, -l*.45); if(foot.y < .01) foot.y = .01;
    if(K.fan){
      /* flat sprays standing on edge, like pages round a spine */
      const out = polar(az, 1), face = V(-out.z, 0, out.x).applyAxisAngle(UP, (r() - .5)*2.2);
      P.card("leaf", K.side, foot, d, face, w*(.8 + .4*r()), l*1.1, {});
      return;
    }
    P.cross("leaf", K.side, foot, d, w*(kind === "pine" ? 1.25 : 2.1), l, 2);
    P.leafWhorl(K.end, foot.clone().addScaledVector(d, l*.84), d, w*.56, -.45);
  });
}
