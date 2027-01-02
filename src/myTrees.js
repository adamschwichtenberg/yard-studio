/* ============================================================ my trees
   Trees a person has built themselves. No list holds every species, so a tree
   of one's own borrows a library tree's model (`base`, its name) and keeps its
   own name, size, crown, pace, colors and zones. Data only; app.js draws the
   builder and the menu.

   A record: {k:"my-…", t: when last changed, n, sp: species, base, s: crown
   shape, h, w, cb: where the canopy starts, d: density, gr: ft a year, z:
   [from, to] or null, tint, bloom, fruit: own colors or null, ev: only where
   it differs from the base's, train: how a weeper is trained, gone: deleted
   from the menu while some still stand in the plan}.

   They are kept in this browser, for every yard, and copied into each plan
   that plants them, so a plan file opens whole on another computer. */
import { mixHex } from "./botany/tint.js";

const KEY = "yard-shade-studio:my-trees";
const num = (v, a, b, d)=>Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d;
const hex = v=>Number.isInteger(v) && v >= 0 && v <= 0xffffff ? v : null;
const text = (v, max)=>typeof v === "string" ? v.trim().slice(0, max) : "";
export const TREE_LIMITS = {h:[.5, 150], w:[.5, 120], d:[.1, 1], gr:[.05, 8]};
export const NAME_LENGTH = 60, SPECIES_LENGTH = 40;
export const newTreeKey = ()=>"my-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export function cleanTint(v){
  if(!v || typeof v !== "object") return null;
  const out = {};
  for(const k of ["spring", "summer", "fall"]){ out[k] = hex(v[k]); if(out[k] == null) return null; }
  out.winter = hex(v.winter) ?? out.fall;
  return out;
}
/* A record as it can be trusted, or null. Plan files come from anywhere. */
export function cleanTree(r, shapes){
  if(!r || typeof r !== "object" || typeof r.k !== "string" || !/^my-[a-z0-9]{6,30}$/.test(r.k) || !text(r.n, NAME_LENGTH) || !text(r.base, 120)) return null;
  const h = num(r.h, ...TREE_LIMITS.h, 30);
  const out = {k:r.k, t:num(r.t, 0, 1e14, 0), n:text(r.n, NAME_LENGTH), sp:text(r.sp, SPECIES_LENGTH), base:text(r.base, 120), s:Object.hasOwn(shapes, r.s ?? "") ? r.s : "round",
    h, w:num(r.w, ...TREE_LIMITS.w, 20), cb:num(r.cb, 0, h*.9, 0), d:num(r.d, ...TREE_LIMITS.d, .85), gr:num(r.gr, ...TREE_LIMITS.gr, 1.5),
    z:Array.isArray(r.z) && r.z.length === 2 && r.z.every(v=>Number.isInteger(v) && v >= 1 && v <= 13) && r.z[0] <= r.z[1] ? [...r.z] : null,
    tint:cleanTint(r.tint), bloom:hex(r.bloom), fruit:hex(r.fruit)};
  if(typeof r.ev === "boolean") out.ev = r.ev;
  if(r.train && typeof r.train === "object") out.train = JSON.parse(JSON.stringify(r.train));
  if(r.gone) out.gone = true;
  return out;
}
export const cleanTrees = (list, shapes)=>[...new Map((Array.isArray(list) ? list : []).map(r=>cleanTree(r, shapes)).filter(Boolean).map(r=>[r.k, r])).values()];

/* A flower opens deeper than its color and fades paler; fruit varies a little. */
const bloomOf = c=>[mixHex(c, 0x6a1a30, .18), c, mixHex(c, 0xf2ece0, .4)];
const fruitOf = c=>[c, mixHex(c, 0x1a0a08, .25)];
/* The record as a library entry, like those in PRESETS, drawn from its base entry. */
export function treeEntry(r, base, genera){
  const p = {...base, k:r.k, rec:r, n:r.n, look:base.n, gn:genera.has(r.sp) ? r.sp : base.gn, sci:`${r.sp || base.gn} · looks like ${base.n}`, note:"Your own tree, drawn on the model of "+base.n+".",
    s:r.s, h:r.h, w:r.w, cb:r.cb, d:r.d, gr:r.gr};
  delete p.warn;
  if(r.z) p.z = r.z; else delete p.z;
  if(r.ev != null) p.ev = r.ev;
  if(r.train) p.train = r.train;
  if(r.tint){ p.tint = r.tint; p.leaf = r.tint.summer; p.fall = r.tint.fall; delete p.leaf2; }
  if(r.bloom != null){ p.bloom = bloomOf(r.bloom); delete p.bt; }
  if(r.fruit != null) p.fruit = fruitOf(r.fruit);
  return p;
}

/* ---------- this browser's copy ----------
   Read afresh before each change, so two open tabs don't undo each other.
   `gone` remembers what was deleted and when, or an older plan would bring it back. */
let kept = {trees:[], gone:{}};
export function readMyTrees(shapes){
  try{
    const raw = JSON.parse(localStorage.getItem(KEY) || "null");
    if(raw) kept = {trees:cleanTrees(raw.trees, shapes), gone:Object.fromEntries(Object.entries(raw.gone || {}).filter(([k, v])=>Number.isFinite(v)))};
  }catch{ /* storage off: kept in memory, and in the plan */ }
  return kept;
}
/* false when this browser won't keep it */
function write(){ try{ localStorage.setItem(KEY, JSON.stringify(kept)); return true; }catch{ return false; } }
export function keepTree(r, shapes){
  readMyTrees(shapes);
  const i = kept.trees.findIndex(x=>x.k === r.k);
  if(i < 0) kept.trees.push(r); else kept.trees[i] = r;
  delete kept.gone[r.k];
  return write();
}
export function forgetTree(k, shapes, at = Date.now()){
  readMyTrees(shapes);
  kept.trees = kept.trees.filter(r=>r.k !== k);
  kept.gone[k] = at;
  return write();
}
export const isMyTreesKey = k=>k === KEY;
