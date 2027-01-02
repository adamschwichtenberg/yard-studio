/* ============================================================ library folders
   How the two libraries are filed: folders of folders, like a file explorer.
   Data only; app.js draws them. A folder is {id, label, items, kids}. A new
   plant files itself by its genus and botanical name, so nothing here needs
   touching unless a genus is new. */
import { CATEGORIES } from "./garden/plants.js";
import { MODELS } from "./garden/models.js";
import { mapleKey } from "./botany/maples.js";

/* A folder this small is easy to scan, so it isn't split further. */
const SPLIT = 15;
/* A kind with fewer plants than this goes in "Other …". */
const ALONE = 3;

const FLOWERING = new Set(["Crabapples", "Apples", "Hydrangeas", "Ninebarks", "Lilacs", "Serviceberries", "Cherries & plums", "Hawthorns",
  "Mountain ash", "Dogwoods", "Magnolias", "Redbuds", "Pears", "Smoke trees", "Maackias", "Catalpas", "Goldenrain trees", "Yellowwoods", "Seven-son flowers"]);
const CONIFEROUS = new Set(["Larches", "Dawn redwoods & bald cypresses", "Giant sequoias"]);

/* Botanical names → the folder a tree goes in, within its genus. */
const SPECIES_FOLDER = {
  "picea pungens":"Blue spruces (Colorado)", "picea abies":"Norway spruces", "picea glauca":"White spruces", "picea omorika":"Serbian spruces",
  "picea orientalis":"Oriental spruces", "picea engelmannii":"Engelmann spruces", "picea mariana":"Black spruces", "picea sitchensis":"Sitka spruces",
  "pinus mugo":"Mugo pines", "pinus strobus":"Eastern white pines", "pinus sylvestris":"Scots pines", "pinus heldreichii":"Bosnian pines",
  "pinus parviflora":"Japanese white pines", "pinus nigra":"Austrian pines", "pinus densiflora":"Japanese red pines", "pinus cembra":"Swiss stone pines",
  "pinus flexilis":"Limber pines", "pinus contorta":"Lodgepole & shore pines", "pinus longaeva":"Bristlecone pines", "pinus aristata":"Bristlecone pines",
  "abies koreana":"Korean firs", "abies concolor":"White firs", "abies balsamea":"Balsam firs", "abies nordmanniana":"Nordmann firs", "abies procera":"Noble firs",
  "cedrus atlantica":"Atlas cedars", "cedrus deodara":"Deodar cedars", "cedrus libani":"Cedars of Lebanon",
  "chamaecyparis obtusa":"Hinoki cypresses", "chamaecyparis pisifera":"Sawara & threadleaf cypresses", "chamaecyparis lawsoniana":"Lawson cypresses",
  "cupressus nootkatensis":"Alaska cedars", "chamaecyparis nootkatensis":"Alaska cedars",
  "thuja occidentalis":"American arborvitae", "thuja plicata":"Western & Green Giant arborvitae",
  "juniperus chinensis":"Chinese junipers", "juniperus horizontalis":"Creeping junipers", "juniperus scopulorum":"Rocky Mountain junipers",
  "juniperus communis":"Common junipers", "juniperus squamata":"Flaky junipers", "juniperus × pfitzeriana":"Pfitzer junipers",
  "acer saccharum":"Sugar maples", "acer × freemanii":"Freeman maples", "acer platanoides":"Norway maples", "acer rubrum":"Red maples",
  "acer ginnala":"Amur & Tatarian maples", "acer tataricum":"Amur & Tatarian maples"
};
/* Genus → folder, for bed plants. */
const GENUS_FOLDER = {
  Echinacea:"Coneflowers", Rudbeckia:"Black-eyed Susans", Leucanthemum:"Shasta daisies", Gaillardia:"Blanket flowers", Hosta:"Hostas", Salvia:"Salvias",
  Hemerocallis:"Daylilies", Monarda:"Bee balms", Phlox:"Phlox", Lilium:"Lilies", Allium:"Alliums", Paeonia:"Peonies", Baptisia:"False indigos",
  Astilbe:"Astilbes", Heuchera:"Coral bells", Aquilegia:"Columbines", Iris:"Irises",
  Hydrangea:"Hydrangeas", Viburnum:"Viburnums", Weigela:"Weigelas", Spiraea:"Spireas", Cornus:"Dogwoods", Physocarpus:"Ninebarks",
  Syringa:"Lilacs", Berberis:"Barberries", Rhododendron:"Azaleas & rhododendrons", Rosa:"Roses", Buddleia:"Butterfly bushes", Diervilla:"Diervillas",
  Cotinus:"Smokebushes", Dasiphora:"Potentillas", Deutzia:"Deutzias", Forsythia:"Forsythias", Sambucus:"Elderberries",
  Lonicera:"Flowering vines", Clematis:"Flowering vines", Anemone:"Anemones", Coreopsis:"Coreopsis", Dianthus:"Pinks", Hylotelephium:"Tall sedums", Nepeta:"Catmints",
  Dicentra:"Bleeding hearts", Lamprocapnos:"Bleeding hearts", "×":"Coral bells"
};
/* One genus, two very different plants. */
const bedFolder = sci=>{
  const g = (sci || "").split(" ")[0];
  return g === "Hibiscus" ? (binomial(sci) === "hibiscus syriacus" ? "Roses of Sharon" : "Hardy hibiscus") : GENUS_FOLDER[g];
};
const binomial = sci=>{
  const w = (sci || "").toLowerCase().replace(/['‘(].*/, "").trim().split(/\s+/);
  return w.slice(0, w[1] === "×" ? 3 : 2).join(" ");
};

const slug = s=>s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
/* Folders of `items` by the label `of` gives each, in the order first met
   (or A to Z); small ones and the unlabelled share one called `other`. */
function file(parent, items, of, {other, sort = false, alone = ALONE} = {}){
  const by = new Map();
  for(const p of items){ const k = of(p) || other; if(!by.has(k)) by.set(k, []); by.get(k).push(p); }
  if(other) for(const [k, list] of [...by]) if(k !== other && list.length < alone){ by.delete(k); by.set(other, [...(by.get(other) || []), ...list]); }
  let keys = [...by.keys()].filter(k=>k !== other);
  if(sort) keys.sort((a, b)=>a.localeCompare(b));
  if(by.has(other)) keys.push(other);
  if(keys.length < 2) return [];
  const pos = new Map(items.map((p, i)=>[p, i]));
  return keys.map(k=>({id:parent+"/"+slug(k), label:k, items:by.get(k).sort((a, b)=>pos.get(a) - pos.get(b)), kids:[]}));
}

export function treeFolders(presets){
  const top = p=>mapleKey({...p, name:p.n, evergreen:p.ev}) ? "Japanese maples" : p.ev || CONIFEROUS.has(p.gn) ? "Conifers" : FLOWERING.has(p.gn) ? "Flowering trees" : "Shade trees";
  const root = {id:"trees", label:"All trees", items:presets, kids:[]};
  const order = ["Shade trees", "Flowering trees", "Japanese maples", "Conifers"];
  root.kids = file("trees", presets, top).sort((a, b)=>order.indexOf(a.label) - order.indexOf(b.label));
  for(const g of root.kids){
    if(g.label === "Japanese maples") continue;
    g.kids = file(g.id, g.items, p=>p.gn).sort((a, b)=>b.items.length - a.items.length);
    for(const s of g.kids) if(s.items.length > SPLIT) s.kids = file(s.id, s.items, p=>SPECIES_FOLDER[binomial(p.sci)], {other:"Other "+s.label.toLowerCase(), sort:true});
  }
  return root;
}
export function bedFolders(plants){
  const root = {id:"plants", label:"All plants", items:plants, kids:[]};
  root.kids = CATEGORIES.map(c=>({id:"plants/"+c.k, label:c.label, items:plants.filter(p=>p.cat === c.k), kids:[]})).filter(c=>c.items.length);
  for(const c of root.kids){
    if(c.items.length <= SPLIT) continue;
    c.kids = file(c.id, c.items, p=>bedFolder(p.sci), {other:"More "+c.label.toLowerCase(), sort:true});
    for(const g of c.kids) if(g.items.length > SPLIT && !g.label.startsWith("More ")) g.kids = file(g.id, g.items, p=>MODELS[p.model]?.label);
  }
  return root;
}
/* The folders from the root down to `id`, or just the root where `id` is gone. */
export function trail(root, id){
  const walk = (f, path)=>{
    const here = [...path, f];
    if(f.id === id) return here;
    for(const k of f.kids){ const hit = walk(k, here); if(hit) return hit; }
    return null;
  };
  return walk(root, []) || [root];
}
