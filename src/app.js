import * as THREE from "three";
import "./importer.js";
import { SkyEnvironment } from "./scene/environment.js";
import { lawnTextures, sidingTextures, shingleTextures, concreteTile, paverTextures } from "./scene/textures.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { DEFAULT_BLOOM, FRUIT, TreeLibrary, SUN } from "./botany/library.js";
import { SPECIES, speciesFor, phenology, growthRate } from "./botany/species.js";
import { COMMON, coniferModel, gardenSized, ISELI, KINGDOM, SESTER, trainings } from "./botany/conifers.js";
import { MAPLES, mapleKey } from "./botany/maples.js";
import { barkLoading, barkReady } from "./botany/barkMaps.js";
import { createPost } from "./post.js";
import { Diorama, studioBackdrop } from "./scene/diorama.js";
import { SunPath } from "./scene/sunpath.js";
import { lawnDetail } from "./scene/ground.js";
import { PhotoMode } from "./photo.js";
import { Observer } from "./observe.js";
import { Tour } from "./tour.js";
import DEFAULT_PLAN from "./defaultPlan.json";
import { LotMap, geoToPlan, planToGeo } from "./lotmap.js";
import { PropertySetup } from "./setup/setup.js";
import { liftPower, paintAerial, sharpest } from "./setup/data.js";
import { colourAt, pinsOK, readPhoto, squareOn, startPins, through } from "./setup/wallphoto.js";
import { store, newPlanId, canUseFiles, pickSaveFile, pickOpenFile, filePermission, writeFile, readFile, fileName } from "./planstore.js";
import { PLANTS, CATEGORIES, plantByKey, symbolColor, sunClass, SUN_LABEL, sunNeeds, bloomText, bedLegend, winterHabit, setCustomPlants, customPlants } from "./garden/plants.js";
import { symbolPath, MODELS } from "./garden/models.js";
import { plantThumb, thumbReady } from "./garden/thumbs.js";
import { treeThumb } from "./botany/treeThumbs.js";
import TREE_PICTURES from "./botany/treePictures.json";
import { treeFolders, bedFolders, trail } from "./plantFolders.js";
import { NAME_LENGTH, SPECIES_LENGTH, TREE_LIMITS, cleanTint, cleanTrees, forgetTree, isMyTreesKey, keepTree, newTreeKey, readMyTrees, treeEntry } from "./myTrees.js";
import { seasonTint } from "./botany/tint.js";
import { cleanShelf, flip, usedNow, addFolder, shelfFolders } from "./plantShelf.js";
import { LEAF_COLORS, leafColor, TREE_FORMS, treeForm, BED_FORMS, bedForm, monthsOf } from "./plantFacets.js";
import { houseFrame, wallGeometry, gableRoofGeometry, gableTrim, openingParts, autoOpenings, cleanOpenings, newOpening, OPENING_KINDS,
         elevationSVG as wallElevationSVG, planSVG, opLeft, tFromLeft, headroom } from "./house.js";
import { MULCHES, bedOutline, starterOutline, plantRadius, plantAt, bedSeasonKey, buildPlantingBed, fillOf } from "./garden/beds.js";
import { FILL_MAX, crownHeight, crownShape, fillGeometry, flatSheet } from "./garden/fill.js";
import { makeTerrain, cleanSlope, slopeFull, lineShare, contours, SLOPE_MAX, REACH } from "./terrain.js";
import { EDGINGS, EDGING_SIZES, edgingSpec, buildEdging, forgetEdging, scaleEdging } from "./garden/edging.js";

const DEG = Math.PI/180;
const clamp = (v,a,b)=>Math.max(a,Math.min(b,v));
const escapeHTML = value => String(value).replace(/[&<>"']/g, c=>({
  "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
}[c]));

/* ============================================================ crown profiles */
const SHAPES = {
  round:     {label:"Round crown (maple, ash)",      base:.32, r:u=>Math.sqrt(Math.max(0,1-Math.pow(2*u-1,2)))},
  oval:      {label:"Upright oval (maple, alder)",   base:.22, r:u=>Math.pow(Math.max(0,1-Math.pow(2*u-1,2)),.36)},
  /* Linden: between an upright oval and a pyramid. Full and rounded near the
     bottom of the crown, widest about a third of the way up, then tapering to
     a softly pointed top. Canopy typically starts about 6 ft up. */
  linden:    {label:"Linden (dense ovate pyramid)",  base:.11, baseFt:6,
              r:u=>u<.3 ? .8+.2*Math.sin(Math.PI/2*u/.3) : Math.pow(Math.max(0,1-Math.pow((u-.3)/.7,1.7)),.62)},
  pyramidal: {label:"Pyramidal (spruce, fir)",       base:.05, r:u=>Math.pow(1-u,.8)},
  columnar:  {label:"Columnar (narrow pyramid)",     base:.05, r:u=>Math.max(.04, Math.pow(1-u,.62))},
  spreading: {label:"Wide spreading (oak, locust)",  base:.40, r:u=>Math.pow(Math.sin(Math.PI*(.22+.72*u)),.45)},
  vase:      {label:"Vase (elm, serviceberry)",      base:.36,
              r:u=>u<.72 ? .16+.84*Math.pow(Math.sin(Math.PI/2*u/.72),1.25) : Math.sqrt(Math.max(0,1-Math.pow((u-.72)/.28,2)))},
  weeping:   {label:"Weeping (willow)",             base:.16, r:u=>Math.pow(Math.sin(Math.PI*(.18+.78*u)),.42)},
  /* Arborvitae and upright junipers: foliage to the ground, fullest low down,
     drawn in to a soft point. Spire is the narrow hedge form, teardrop the
     broad one. */
  spire:     {label:"Evergreen spire (arborvitae, juniper)", base:.02,
              r:u=>u<.22 ? .86+.14*Math.sin(Math.PI/2*u/.22) : Math.pow(Math.max(0,1-Math.pow((u-.22)/.78,1.7)),.7)},
  teardrop:  {label:"Evergreen teardrop (broad arborvitae)", base:.02,
              r:u=>u<.18 ? .84+.16*Math.sin(Math.PI/2*u/.18) : Math.pow(Math.max(0,1-Math.pow((u-.18)/.82,1.45)),.8)},
  /* Mugo pine: a fuller teardrop, rounded in at the ground, widest a third of
     the way up, then closing to a soft point. */
  drop:      {label:"Full teardrop (mugo pine)", base:.02,
              r:u=>u<.3 ? .62+.38*Math.sin(Math.PI/2*u/.3) : Math.pow(Math.max(0,1-Math.pow((u-.3)/.7,1.75)),.85)},
  /* Fastigiate: an upright column with a rounded top, for columnar
     broadleaves (birch, oak, aspen, poplar). Widest a little below the middle. */
  fastigiate:{label:"Columnar broadleaf (birch, oak)", base:.08,
              r:u=>Math.pow(Math.max(0,1-Math.pow((u-.42)/.58,2)),.32)},
  /* Cascading mound: laceleaf maples. A low dome, widest near the ground. */
  mound:     {label:"Cascading mound (laceleaf maple)", base:.03,
              r:u=>u<.2 ? .9+.1*Math.sin(Math.PI/2*u/.2) : Math.pow(Math.max(0,1-Math.pow((u-.2)/.8,2.2)),.55)},
  /* A ball sitting on the ground: dwarf conifers. Widest a third of the way up. */
  globe:     {label:"Ground-hugging globe (dwarf conifers)", base:0,
              r:u=>u<.35 ? .8+.2*Math.sin(Math.PI/2*u/.35) : Math.pow(Math.max(0,1-Math.pow((u-.35)/.65,2.1)),.5)}
};
/* Trees you can place, grouped Deciduous / Evergreen and then by genus (`gn`).
   `bloom` colours (opening, full, fading) are for species that flower. */
const PRESETS = [
 // ---- Deciduous
 {gn:"Maples", n:"Autumn Blaze Maple", gr:3, z:[3,8], s:"oval", h:50, w:40, ev:false, d:.85, leaf:0x46702c, fall:0xb8321c,
  sci:"Acer × freemanii 'Jeffersred'", note:"Freeman maple (Jeffersred). Upright oval, fast, brilliant orange-red in fall. Hardy to zone 3."},
 {gn:"Maples", n:"Sienna Glen Maple", gr:2.5, z:[3,8], s:"oval", h:55, w:38, ev:false, d:.82, leaf:0x46702c, fall:0xb5512a,
  sci:"Acer × freemanii 'Sienna'", note:"Freeman maple. Upright oval that broadens with age, fast growth, hardy to zone 3."},
 {gn:"Maples", n:"Matador Maple", gr:2, z:[3,8], s:"oval", h:45, w:35, ev:false, d:.90, leaf:0x42692a, fall:0xb3261e,
  sci:"Acer × freemanii 'Bailston'", note:"Freeman maple, tighter and more uniform than Sienna Glen. Heavy shade underneath."},
 {gn:"Maples", n:"Crimson King maple", z:[4,7], warn:"Invasive risk", s:"round", h:40, w:35, ev:false, d:.95, leaf:0x3e0a14, fall:0x8e2a1c,
  sci:"Acer platanoides 'Crimson King'", note:"Norway maple with deep red-maroon leaves all season. Dense, round crown and heavy shade."},
 {gn:"Maples", n:"Crimson Sunset maple", z:[4,7], s:"oval", h:35, w:22, ev:false, d:.90, leaf:0x4a0e1a, fall:0xa0301e,
  sci:"Acer truncatum × platanoides 'JFS-KW202'", note:"Upright oval, purple foliage, denser and narrower than a Freeman maple."},
 {gn:"Maples", n:"Royal Red maple", z:[4,7], warn:"Invasive risk", s:"round", h:35, w:25, ev:false, d:.95, leaf:0x440c16, fall:0x9a2a1c,
  sci:"Acer platanoides 'Royal Red'", note:"Norway maple. Round, very dense crown — the deepest shade of the maples here."},
 {gn:"Maples", n:"Fall Fiesta Sugar Maple", z:[4,8], s:"oval", h:50, w:40, ev:false, d:.90, leaf:0x3e6a2a, fall:0xd0601c,
  sci:"Acer saccharum 'Bailsta'", note:"Sugar maple with thick, glossy leaves that turn orange, red and yellow. Dense shade; the classic big yard maple."},
 {gn:"Maples", n:"Unity Sugar Maple", z:[3,7], s:"oval", h:50, w:35, ev:false, d:.88, leaf:0x3e6a2a, fall:0xd8741e,
  sci:"Acer saccharum 'Unity'", note:"Minnesota-bred sugar maple, hardy to zone 3 and slow to scorch in wind. Yellow-orange fall colour."},
 {gn:"Maples", n:"Northwood Red Maple", z:[3,8], s:"oval", h:45, w:35, ev:false, d:.80, leaf:0x46702c, fall:0xc0301e,
  bloom:[0x7a1414, 0xb8281e, 0x9a3a2a], bt:"Red flowers on bare twigs",
  sci:"Acer rubrum 'Northwood'", note:"Minnesota red maple. Tiny red flowers on bare twigs in early spring, orange-red in fall. Wants slightly acid soil; can yellow on alkaline clay."},
 {gn:"Maples", n:"Fall Grandeur Red Maple", gr:1.5, z:[3,6], s:"oval", h:40, w:18, ev:false, d:.82, leaf:0x426a2c, fall:0xd0481e,
  bloom:[0x7a1414, 0xb8281e, 0x9a3a2a], bt:"Red flowers on bare twigs",
  sci:"Acer rubrum 'Minnkota'", note:"NDSU's narrow, upright red maple for cold plains winters. Orange to orange-red in fall. Hard to find in nurseries."},
 {gn:"Maples", n:"Northern Flare Sugar Maple", gr:1, z:[3,6], s:"oval", h:45, w:35, ev:false, d:.86, leaf:0x42682a, fall:0xd8641e,
  sci:"Acer saccharum 'Sisseton'", note:"NDSU sugar maple from the far northwestern edge of the species' range. Orange to reddish-orange in late September; stands up to sunscald and frost cracks."},
 {gn:"Maples", n:"September Flare Sugar Maple", gr:1, z:[3,6], s:"oval", h:45, w:35, ev:false, d:.86, leaf:0x42682a, fall:0xc83a1c,
  sci:"Acer saccharum 'SeptDak'", note:"NDSU sugar maple that turns orange-red to red in September, ahead of the others, and hardens off early enough to take zone 3 winters."},
 {gn:"Maples", n:"Firedance Red Maple", z:[3,8], s:"oval", h:35, w:30, ev:false, d:.80, leaf:0x46702c, fall:0xb8201c,
  bloom:[0x7a1414, 0xb8281e, 0x9a3a2a], bt:"Red flowers on bare twigs",
  sci:"Acer rubrum 'Firedance'", note:"Compact red maple with early, reliable scarlet fall colour."},
 {gn:"Maples", n:"Silver maple", z:[3,9], s:"spreading", h:50, w:40, ev:false, d:.72, leaf:0x5a7a3a, fall:0xc8a040, warn:"Brittle limbs",
  sci:"Acer saccharinum", note:"Common in older yards: huge and fast, with deeply cut leaves silver underneath. Brittle limbs and shallow roots. Shade to plan around more than to plant."},
 {gn:"Maples", n:"Boxelder", z:[2,9], s:"spreading", h:45, w:40, ev:false, d:.70, leaf:0x5a8038, fall:0xc0a840,
  sci:"Acer negundo", note:"Native maple with three-leaflet leaves. Fast, weak-wooded, often several trunks. Common along fencelines and in older lots."},
 {gn:"Maples", n:"Bloodgood Japanese Maple", cv:"bloodgood", z:[5,8], s:"round", h:18, w:18, cb:3.5, ev:false, d:.82, leaf:0x6a1a24, fall:0xb0201a,
  sci:"Acer palmatum 'Bloodgood'", note:"Deep red-purple, finely cut leaves on a low, layered crown. Zone 5–8: not hardy on the northern plains."},
 {gn:"Maples", n:"North Wind Maple", cv:"northwind", gr:1.1, z:[4,8], s:"oval", h:20, w:15, cb:1.2, ev:false, d:.8, leaf:0x55762a, fall:0xc0201c,
  sci:"Acer × pseudosieboldianum 'IslNW'", note:"Jack Frost hybrid of Korean and Japanese maple, bred for zone 4. Red new leaves turn green by midsummer, then orange and scarlet in fall."},
 {gn:"Maples", n:"Alpenglow Maple", cv:"alpenglow", gr:1.1, z:[4,8], s:"oval", h:20, w:15, cb:2.5, ev:false, d:0.8, leaf:0x5a1a2c, fall:0xe07a0c,
  sci:"Acer × pseudosieboldianum 'INAG-E61'", note:"Jack Frost hybrid, hardy to zone 4. Merlot leaves deepen to burnished bronze by late summer, then blaze orange and red."},
 {gn:"Maples", n:"Arctic Gold Maple", cv:"arcticgold", gr:1.1, z:[4,8], s:"round", h:20, w:15, cb:1.8, ev:false, d:0.78, leaf:0xe4ac08, fall:0xd03424,
  sci:"Acer × pseudosieboldianum 'INAG-E77'", note:"Jack Frost hybrid, hardy to zone 4. Chartreuse and yellow new leaves turn gold for summer, then orange-red in fall."},
 {gn:"Maples", n:"Arctic Jade Maple", cv:"arcticjade", gr:1.1, z:[4,8], s:"round", h:20, w:15, cb:1.2, ev:false, d:0.78, leaf:0x4a7a2e, fall:0xc42414,
  sci:"Acer × pseudosieboldianum 'IsIAJ'", note:"Jack Frost hybrid, hardy to zone 4. Large, deeply cut, fern-like green leaves; orange and red in fall."},
 {gn:"Maples", n:"Winter Queen Maple", cv:"winterqueen", gr:.75, z:[4,8], s:"mound", h:7, w:10, ev:false, d:.82, leaf:0x5c1628, fall:0xcc1420,
  sci:"Acer × pseudosieboldianum 'INWQ-E92'", note:"Jack Frost weeping hybrid, hardy to zone 4. Burgundy laceleaf foliage from spring to fall, bright scarlet before it drops."},
 {gn:"Maples", n:"Ice Dragon Maple", cv:"icedragon", gr:1.1, z:[4,8], s:"mound", h:10, w:15, ev:false, d:.8, leaf:0x44702c, fall:0xe86a08,
  sci:"Acer × pseudosieboldianum 'IslID'", note:"The first weeping Jack Frost hybrid, hardy to zone 4. Orange-red new growth turns glossy green with a red edge; red, orange and yellow in fall."},
 {gn:"Maples", n:"Final Fire Maple", cv:"finalfire", gr:1.1, z:[5,8], s:"round", h:20, w:15, cb:1.2, ev:false, d:0.8, leaf:0x558430, fall:0xe02014,
  sci:"Acer × pseudosieboldianum 'IsFinFi'", note:"Pacific Rim hybrid. Pastel yellow, pink and green in spring; fall runs from orange to wine to fire-engine red. Zone 5–8: not hardy on the northern plains."},
 {gn:"Maples", n:"Northern Spotlight Korean Maple", cv:"northernspotlight", gr:1, z:[3,7], s:"round", h:20, w:20, cb:1.2, ev:false, d:.8, leaf:0x44702e, fall:0xd8401a,
  sci:"Acer pseudosieboldianum 'KorDak'", note:"NDSU's Korean maple, a zone 3 stand-in for a Japanese one. Layered and round, red as it leafs out, orange to scarlet in fall."},
 {gn:"Maples", n:"First Flame Maple", cv:"firstflame", gr:1.1, z:[5,8], s:"oval", h:20, w:15, cb:2.8, ev:false, d:0.62, leaf:0x6c9a34, fall:0x8e2428,
  sci:"Acer × pseudosieboldianum 'IsFirFl'", note:"Pacific Rim hybrid with small, star-shaped leaves. Hot red-orange new growth cools through yellow to green. Zone 5–8: not hardy on the northern plains."},
 {gn:"Maples", n:"Origami Maple", cv:"origami", gr:0.42, z:[5,8], s:"round", h:8, w:8, cb:0.5, ev:false, d:0.84, leaf:0x2f5a2c, fall:0xe0661a,
  sci:"Acer × pseudosieboldianum 'Origami'", note:"Pacific Rim dwarf: a slow, dense globe of small leaves folded like paper cranes. Lime, then deep green; orange and yellow in fall. Zone 5–8: not hardy on the northern plains."},
 {gn:"Maples", n:"Cascadia Maple", cv:"cascadia", gr:1, z:[5,8], s:"mound", h:7, w:10, ev:false, d:.76, leaf:0x64902e, fall:0xdc4c0c,
  sci:"Acer × pseudosieboldianum 'Cascadia'", note:"Pacific Rim hybrid with finely divided, bright green leaves on a sculptural cascading mound. Yellow-orange in fall."},
 {gn:"Maples", n:"Wabi Sabi Maple", cv:"wabisabi", gr:.45, z:[5,8], s:"mound", h:7, w:10, ev:false, d:.72, leaf:0x36602a, fall:0xe45c0c,
  sci:"Acer × pseudosieboldianum 'Wabi Sabi'", note:"Pacific Rim hybrid: small, irregular and gently cascading, with finely divided deep green leaves. Mixed red, orange and yellow in fall."},
 {gn:"Maples", n:"Celebration Maple", s:"oval", h:50, w:25, ev:false, d:.85, leaf:0x4a7a30, fall:0xc8401e,
  sci:"Acer × freemanii 'Celzam'", note:"Seedless Freeman maple with a strong central leader and a narrower crown. Red and orange in fall."},
 {gn:"Maples", n:"Emerald Lustre Norway Maple", s:"round", h:55, w:50, ev:false, d:.95, leaf:0x2f5a26, fall:0xd8b030,
  sci:"Acer platanoides 'Emerald Lustre'", note:"Big, glossy deep-green leaves on a broad oval crown. Heavy shade; golden yellow in fall."},
 {gn:"Maples", n:"Sugar Maple", s:"oval", h:45, w:32, ev:false, d:.88, leaf:0x3f6a2a, fall:0xe07a1e,
  sci:"Acer saccharum", note:"Dense oval crown and the classic fall show of red, orange and yellow."},
 {gn:"Maples", n:"Inferno Sugar Maple", s:"oval", h:40, w:30, ev:false, d:.88, leaf:0x3f6a2a, fall:0xd8401e,
  sci:"Acer saccharum 'Jeferno'", note:"Canadian selection picked for hardiness. Bright orange and red in fall."},
 {gn:"Maples", n:"Apollo Sugar Maple", s:"fastigiate", h:30, w:12, ev:false, d:.9, leaf:0x3a642a, fall:0xe08a1e,
  sci:"Acer saccharum 'Barrett Cole'", note:"A dense, narrow column of sugar maple for tight spaces."},
 {gn:"Maples", n:"Flame Amur Maple", s:"round", h:20, w:20, ev:false, d:.8, leaf:0x46702c, fall:0xc8201a,
  sci:"Acer ginnala 'Flame'", note:"Small, rounded, fine-textured. Brilliant red in fall. Very hardy."},
 {gn:"Maples", n:"Ruby Slippers Amur Maple", s:"oval", h:18, w:15, ev:false, d:.8, leaf:0x3f6a2a, fall:0xe0701e,
  bloom:[0xc8283a, 0xd8304a, 0xb04030], bk:"crabapple", bw:[30, 62], sci:"Acer ginnala 'Ruby Slippers'",
  note:"Small oval tree covered in ruby-red winged seeds in early summer. Orange in fall."},
 {gn:"Maples", n:"Hot Wings Tatarian Maple", s:"round", h:25, w:19, ev:false, d:.78, leaf:0x3f6a2a, fall:0xd8601e,
  bloom:[0xd8283a, 0xe8304a, 0xb84030], bk:"crabapple", bw:[45, 95], sci:"Acer tataricum 'GarAnn'",
  note:"Bright red winged seeds through summer read like a second bloom. Yellow to red in fall."},
 {gn:"Maples", n:"State Street Maple", z:[3,7], s:"oval", h:50, w:35, ev:false, d:0.86, leaf:0x3c6428, fall:0xd8b434,
  sci:"Acer miyabei 'Morton'", note:"Miyabe maple from the Morton Arboretum. An upright oval with dark, clean leaves, corky bark and yellow fall color. Stands up to drought and cold."},
 {gn:"Maples", n:"Red Sunset Maple", z:[4,8], s:"oval", h:45, w:35, ev:false, d:0.82, leaf:0x446e2c, fall:0xc82a1c,
  bloom:[0x7a1a1a, 0xa83028, 0xb05040], bt:"Tiny red flowers in early spring",
  sci:"Acer rubrum 'Franksred'", note:"One of the best known red maples: glossy leaves, a full upright oval, and early, reliable orange-red to red fall color."},
 {gn:"Maples", n:"Armstrong Gold Maple", z:[4,8], s:"fastigiate", h:40, w:12, ev:false, d:0.86, leaf:0x4a7630, fall:0xe89020,
  bloom:[0x7a1a1a, 0xa83028, 0xb05040], bt:"Tiny red flowers in early spring",
  sci:"Acer rubrum 'JFS-KW78'", note:"A tight column of a red maple for narrow spots, golden orange in fall."},
 {gn:"Maples", n:"Paperbark Maple", z:[5,8], s:"oval", h:25, w:20, ev:false, d:0.78, leaf:0x426a3a, fall:0xb83c26,
  sci:"Acer griseum", note:"Grown for its bark: cinnamon-brown curls that peel all year and glow in winter. Small three-part leaves turn red-orange late. Zone 5; slow."},
 {gn:"Lindens", n:"Redmond Linden", gr:1.8, z:[3,8], s:"linden", h:45, w:30, ev:false, d:.90, leaf:0x3f6a2a, fall:0xb89a3a,
  sci:"Tilia americana 'Redmond'", note:"American linden. Broad pyramidal, very dense. Handles wind and alkaline soil."},
 {gn:"Lindens", n:"Greenspire Linden", gr:1.3, z:[3,7], s:"linden", h:45, w:30, ev:false, d:.88, leaf:0x3f6a2a, fall:0xb8a040,
  sci:"Tilia cordata 'Greenspire'", note:"Littleleaf linden. Tight pyramidal form, dense shade, narrower than Redmond."},
 {gn:"Lindens", n:"Boulevard Linden", s:"linden", h:60, w:30, ev:false, d:.9, leaf:0x3f6a2a, fall:0xc0a038,
  sci:"Tilia americana 'Boulevard'", note:"A narrow, pyramidal American linden with ascending branches: height without the width."},
 {gn:"Lindens", n:"Front Yard Linden", s:"linden", h:65, w:40, ev:false, d:.9, leaf:0x3f6a2a, fall:0xc0a038,
  sci:"Tilia americana 'Bailyard'", note:"Symmetrical from youth; broadly pyramidal, rounding out with age. Dense shade."},
 {gn:"Lindens", n:"Harvest Gold Linden", s:"linden", h:32, w:25, ev:false, d:.85, leaf:0x4a7a30, fall:0xe0b428,
  sci:"Tilia mongolica 'Harvest Gold'", note:"A smaller, upright linden with peeling bark and superb golden fall colour."},
 {gn:"Lindens", n:"Limeburst Littleleaf Linden", gr:1, z:[4,7], s:"linden", h:22, w:14, cb:4, ev:false, d:.86, leaf:0xb8b42c, leaf2:0x7a9c34, fall:0xd8b030,
  sci:"Tilia cordata 'LimeDak'", note:"NDSU's small gold linden: bright golden leaves in spring that fade to lime green by midsummer, then yellow in fall."},
 {gn:"Birches", n:"Parkland Pillar Birch", gr:1.5, z:[3,7], s:"fastigiate", h:35, w:6, ev:false, d:.86, leaf:0x4e7a2e, fall:0xd0a630,
  sci:"Betula platyphylla 'Jefpark'", note:"Columnar white-barked birch. A dense, narrow column of small leaves: solid shade in a tiny footprint. Bronze birch borer resistant."},
 {gn:"Birches", n:"River Birch", z:[4,9], s:"oval", h:40, w:30, ev:false, d:.80, leaf:0x46702c, fall:0xc8a040,
  sci:"Betula nigra", note:"Often multi-stemmed, with peeling cinnamon bark. Full oval crown of small leaves and moderate shade. Likes moist soil."},
 {gn:"Birches", n:"Dakota Pinnacle Birch", z:[3,7], s:"fastigiate", h:35, w:9, ev:false, d:.7, leaf:0x4a7a2e, fall:0xd8b030, bark:"paperbirch",
  sci:"Betula platyphylla 'Fargo'", note:"Narrow, white-barked column from NDSU, selected in Fargo. Golden yellow in fall."},
 {gn:"Birches", n:"Prairie Vision Asian White Birch", gr:2, z:[3,7], s:"oval", h:50, w:40, ev:false, d:.68, leaf:0x4a7a2e, fall:0xdcb030, bark:"paperbirch",
  sci:"Betula platyphylla 'Verdale'", note:"NDSU's broad white birch: an upright oval on white, peeling bark, yellow in fall, with good resistance to bronze birch borer."},
 {gn:"Birches", n:"Emerald Flare Tianshan Birch", gr:2, z:[3,7], s:"linden", h:35, w:12, cb:4, ev:false, d:.72, leaf:0x3f6f2c, fall:0xdcae2c, bark:"paperbirch",
  sci:"Betula tianschanica 'EmerDak'", note:"NDSU's narrow pyramid of glossy, dark green leaves on white bark and dark twigs. Golden in fall, and it takes heat and drought better than most birches."},
 {gn:"Birches", n:"Cinnamon Curls Dwarf Korean Birch", gr:.5, z:[3,6], s:"round", h:9, w:9, ev:false, d:.82, leaf:0x46742c, fall:0xe8b424, bark:"riverbirch",
  sci:"Betula costata 'CinnDak'", note:"NDSU's small birch: a dense, round head on one trunk, creamy bark peeling in cinnamon curls, and bright golden-yellow fall color."},
 {gn:"Birches", n:"Northern Tribute River Birch", z:[3,9], s:"oval", h:35, w:32, ev:false, d:.62, leaf:0x46702c, fall:0xc8a040, bark:"riverbirch",
  sci:"Betula nigra 'Dickinson'", note:"NDSU's river birch: ivory bark peeling to copper-bronze. Takes alkaline, compacted and dry soil better than other river birches."},
 {gn:"Birches", n:"Prairie Dream Paper Birch", z:[2,7], s:"oval", h:40, w:25, ev:false, d:.65, leaf:0x4a7a2e, fall:0xdcb428, bark:"paperbirch",
  sci:"Betula papyrifera 'Varen'", note:"NDSU's paper birch: snow-white peeling bark, from the Killdeer Mountains of North Dakota. Resists bronze birch borer."},
 {gn:"Birches", n:"Prairie Dream Paper Birch clump", z:[2,7], s:"oval", h:40, w:28, ev:false, d:.65, leaf:0x4a7a2e, fall:0xdcb428, bark:"paperbirch", clump:true,
  sci:"Betula papyrifera 'Varen'", note:"NDSU's Prairie Dream grown as a three-stem clump."},
 {gn:"Birches", n:"Paper Birch", z:[2,6], s:"oval", h:60, w:35, ev:false, d:0.68, leaf:0x4a7a2e, fall:0xdcb428,
  sci:"Betula papyrifera", note:"The white-barked birch of the North Woods, peeling in sheets. Golden in fall. Wants cool, moist soil; borers find it when it is stressed."},
 {gn:"Birches", n:"Heritage River Birch", z:[4,9], s:"oval", h:55, w:40, ev:false, d:0.74, leaf:0x46702c, fall:0xd0a83a,
  sci:"Betula nigra 'Cully'", note:"The best known river birch: bark peels to creamy white and salmon from a young age. Fast, and resists bronze birch borer."},
 {gn:"Oaks", n:"Bur Oak", z:[3,8], s:"spreading", h:60, w:55, ev:false, d:.78, leaf:0x3e5c28, fall:0x8a6a30,
  sci:"Quercus macrocarpa", note:"The prairie oak. Massive, wide crown on stout limbs; deep shade once mature. Slow, very long-lived, zone 3."},
 {gn:"Oaks", n:"Crimson Spire Oak", z:[4,8], s:"fastigiate", h:45, w:15, ev:false, d:.85, leaf:0x3f6030, fall:0x9a3a24,
  sci:"Quercus robur × alba 'Crimschmidt'", note:"Columnar oak. Dense upright column with rusty-red fall colour; holds some leaves into winter."},
 {gn:"Oaks", n:"Swamp white oak", z:[4,8], s:"spreading", h:55, w:50, ev:false, d:.70, leaf:0x3f5f2a, fall:0x8a5a2a,
  sci:"Quercus bicolor", note:"Wide spreading crown with a fairly open interior. Leafs out late."},
 {gn:"Oaks", n:"Northern Pin Oak", z:[3,7], s:"oval", h:55, w:40, ev:false, d:.78, leaf:0x3e6028, fall:0xa02a1e,
  sci:"Quercus ellipsoidalis", note:"Upper-Midwest native with deeply cut, bristle-tipped leaves; scarlet to russet in fall. Handles alkaline soil far better than pin oak."},
 {gn:"Oaks", n:"Northern Red Oak", z:[3,8], s:"round", h:60, w:50, ev:false, d:.82, leaf:0x3e6028, fall:0x8a2a1c,
  sci:"Quercus rubra", note:"Fast for an oak, with a broad rounded crown and deep shade. Russet-red in fall. Best in slightly acid soil."},
 {gn:"Oaks", n:"Prairie Stature Oak", s:"oval", h:45, w:30, ev:false, d:.8, leaf:0x3a6a30, fall:0x8a2a3a, lk:"whiteoak",
  sci:"Quercus × bimundorum 'Prairie Stature'", note:"NDSU hybrid of bur and English oak. Stately pyramidal crown; reddish-purple in fall."},
 {gn:"Oaks", n:"Regal Prince Oak", s:"fastigiate", h:45, w:16, ev:false, d:.85, leaf:0x3a6430, fall:0xc8a438, lk:"whiteoak",
  sci:"Quercus × warei 'Long'", note:"Columnar hybrid oak with glossy, mildew-resistant leaves. Yellow in fall."},
 {gn:"Oaks", n:"Chinkapin Oak", z:[4,7], s:"round", h:50, w:50, ev:false, d:0.78, leaf:0x486e2a, fall:0xb08838,
  sci:"Quercus muehlenbergii", note:"Chestnut-like, coarse-toothed leaves on a rounded native oak that takes alkaline soil better than most. Yellow-brown in fall."},
 {gn:"Oaks", n:"English Oak", z:[5,8], s:"round", h:60, w:55, ev:false, d:0.82, leaf:0x3a5a28, fall:0x8a6a34,
  sci:"Quercus robur", note:"The broad, heavy-limbed oak of English parks. Small round-lobed leaves stay green late, then go brown. Zone 5, hardier in some seedlings."},
 {gn:"Oaks", n:"White Oak", z:[3,9], s:"round", h:70, w:70, ev:false, d:0.8, leaf:0x456a30, fall:0x7c3a34,
  sci:"Quercus alba", note:"The great native oak: wide-armed, long-lived and slow. New leaves open rosy pink; fall runs purple-red to russet."},
 {gn:"Oaks", n:"American Dream Oak", z:[4,8], s:"linden", h:50, w:40, cb:4, ev:false, d:0.84, leaf:0x3c6a28, fall:0xc89a38,
  sci:"Quercus bicolor 'JFS-KW12'", note:"A swamp white oak picked for its straight leader, glossy, mildew-free leaves and broad pyramid. Yellow-orange in fall."},
 {gn:"Elms", n:"Prairie Expedition elm", gr:2.5, z:[3,9], s:"vase", h:50, w:30, ev:false, d:.70, leaf:0x3f6a2a, fall:0xb09a3a,
  sci:"Ulmus americana 'Lewis & Clark'", note:"NDSU elm that resists Dutch elm disease. Vase shape with a high crown, so shade lands well out from the trunk."},
 {gn:"Elms", n:"Northern Empress Japanese Elm", gr:1.5, z:[3,6], s:"round", h:32, w:27, ev:false, d:.74, leaf:0x3f6e2c, fall:0xb84a2a,
  sci:"Ulmus davidiana var. japonica 'Burgundy Glow'", note:"NDSU's smaller elm, with a rounded, open crown. Apricot-orange to burgundy-red in fall, which is rare in an elm. Resists Dutch elm disease."},
 {gn:"Elms", n:"Siberian elm", z:[3,9], s:"round", h:50, w:40, ev:false, d:.70, leaf:0x46702c, fall:0xb0a040, warn:"Invasive",
  sci:"Ulmus pumila", note:"Common volunteer in older plains yards: small leaves on a rangy, brittle crown. Invasive; here to model trees you already have."},
 {gn:"Elms", n:"Accolade Elm", s:"vase", h:70, w:40, ev:false, d:.72, leaf:0x356428, fall:0xd0a830,
  sci:"Ulmus 'Morton'", note:"Glossy dark leaves on a classic arching vase. Excellent Dutch elm disease resistance."},
 {gn:"Elms", n:"Cathedral Elm", s:"vase", h:45, w:50, ev:false, d:.75, leaf:0x4a7a34, fall:0xd0b038,
  sci:"Ulmus 'Cathedral'", note:"Broadly vase-shaped, wider than tall, with large leaves like an American elm."},
 {gn:"Elms", n:"Princeton Elm", s:"vase", h:65, w:45, ev:false, d:.72, leaf:0x3f6a2a, fall:0xc8a838,
  sci:"Ulmus americana 'Princeton'", note:"American elm selected in the 1920s. Vigorous, upright vase."},
 {gn:"Elms", n:"Triumph Elm", s:"oval", h:60, w:40, ev:false, d:.78, leaf:0x346228, fall:0xc8a838,
  sci:"Ulmus 'Triumph'", note:"Shiny dark foliage on a somewhat upright crown. An NDSU-recommended elm."},
 {gn:"Elms", n:"Valley Forge Elm", s:"vase", h:65, w:60, ev:false, d:.7, leaf:0x3f6a2a, fall:0xd0b038,
  sci:"Ulmus americana 'Valley Forge'", note:"The most disease-resistant American elm, with the full classic spreading vase."},
 {gn:"Elms", n:"New Horizon Elm", z:[3,7], s:"oval", h:40, w:25, ev:false, d:0.85, leaf:0x35602a, fall:0xc8b040,
  sci:"Ulmus 'New Horizon'", note:"A tough, dense, upright elm with dark green leaves and strong resistance to Dutch elm disease."},
 {gn:"Hackberries", n:"Common Hackberry", z:[2,9], s:"spreading", h:50, w:45, ev:false, d:.75, leaf:0x4a6a30, fall:0xb0a040,
  sci:"Celtis occidentalis", note:"Tough native with an elm-like, arching crown and warty grey bark. Medium-dense shade."},
 {gn:"Hackberries", n:"Prairie Sentinel Hackberry", z:[3,9], s:"fastigiate", h:45, w:12, ev:false, d:.78, leaf:0x4a6a30, fall:0xb0a040,
  sci:"Celtis occidentalis 'JFS-KSU1'", note:"Columnar hackberry from Kansas State. All of hackberry's toughness in a 12 ft wide column."},
 {gn:"Honeylocusts", n:"Thornless Honeylocust", z:[4,9], s:"spreading", h:45, w:40, ev:false, d:.55, leaf:0x6f9a3c, fall:0xd0b030,
  sci:"Gleditsia triacanthos var. inermis", note:"Fine, feathery leaflets. A mature crown casts moderate shade that is still soft enough for lawn to grow underneath."},
 {gn:"Honeylocusts", n:"Northern Acclaim Honeylocust", z:[3,6], s:"oval", h:40, w:32, ev:false, d:.45, leaf:0x6f9a3c, fall:0xdcb428,
  sci:"Gleditsia triacanthos var. inermis 'Harve'", note:"NDSU's hardy, thornless, seedless honeylocust. Symmetrical and upright; dappled shade."},
 {gn:"Honeylocusts", n:"Skyline Honeylocust", z:[4,9], s:"oval", h:45, w:35, ev:false, d:.5, leaf:0x70a040, fall:0xdcb02c,
  sci:"Gleditsia triacanthos 'Skycole'", note:"The most upright of the common honeylocusts: a straight leader, a loose pyramid and dappled shade. Golden in fall, and next to no pods."},
 {gn:"Honeylocusts", n:"Shademaster Honeylocust", z:[4,9], s:"round", h:45, w:40, ev:false, d:.5, leaf:0x6c9a3c, fall:0xd8b430,
  sci:"Gleditsia triacanthos 'Shademaster'", note:"The classic street honeylocust: upright, spreading limbs, light shade that grass grows under, and almost no pods."},
 {gn:"Honeylocusts", n:"Sunburst Honeylocust", z:[4,9], s:"round", h:40, w:35, ev:false, d:.5, leaf:0x8aa832, fall:0xdcc040,
  sci:"Gleditsia triacanthos 'Suncole'", note:"New leaves come out bright gold and ease to lime green by midsummer. Light, dappled shade and almost no pods."},
 {gn:"Poplars & aspens", n:"Quaking Aspen", z:[1,7], s:"oval", h:40, w:20, ev:false, d:.58, leaf:0x5a7a30, fall:0xd8b030,
  sci:"Populus tremuloides", note:"Narrow oval, white bark, leaves that flutter in the slightest breeze. Light shade; suckers freely."},
 {gn:"Poplars & aspens", n:"Swedish Columnar Aspen", gr:2, z:[2,8], s:"fastigiate", h:30, w:4, ev:false, d:.72, leaf:0x4e7030, fall:0xc8a030,
  sci:"Populus tremula 'Erecta'", note:"Tight column for screening. Very narrow shadow; yellow fall colour."},
 {gn:"Poplars & aspens", n:"Hybrid Poplar", gr:5, z:[3,9], s:"oval", h:55, w:30, ev:false, d:.78, leaf:0x46702c, fall:0xc8b040,
  sci:"Populus × canadensis", note:"Very fast screen tree with triangular, cottonwood-like leaves. Short-lived; big shade quickly."},
 {gn:"Poplars & aspens", n:"Tower Poplar", gr:3, z:[2,8], s:"fastigiate", h:45, w:10, ev:false, d:.75, leaf:0x46702c, fall:0xc8b040,
  sci:"Populus × canescens 'Tower'", note:"Hardy columnar poplar used for windbreaks and privacy. Fast, narrow shadow."},
 {gn:"Poplars & aspens", n:"Siouxland Cottonwood", gr:4, z:[2,9], s:"spreading", h:70, w:40, ev:false, d:.72, leaf:0x46702c, fall:0xd0b030,
  sci:"Populus deltoides 'Siouxland'", note:"Cottonless eastern cottonwood from South Dakota. Enormous and fast, with fluttering triangular leaves. Needs room."},
 {gn:"Poplars & aspens", n:"Prairie Gold Aspen", s:"oval", h:40, w:17, ev:false, d:.6, leaf:0x5a7a30, fall:0xe0b828, bark:"aspen",
  sci:"Populus tremuloides 'Prairie Gold'", note:"A quaking aspen from Nebraska that takes prairie heat, drought and humidity."},
 {gn:"Poplars & aspens", n:"Summer Shimmer Aspen", s:"oval", h:35, w:17, ev:false, d:.6, leaf:0x6a8a3a, fall:0xdcb428, bark:"aspen",
  sci:"Populus tremuloides 'Summer Shimmer'", note:"Narrow when young, rounding with age. Light green leaves, silver beneath."},
 {gn:"Poplars & aspens", n:"Robusta Poplar", s:"oval", h:75, w:45, ev:false, d:.78, leaf:0x46702c, fall:0xc8b040,
  sci:"Populus × canadensis 'Robusta'", note:"Seedless cottonwood that can put on four feet a year. Big shade, fast."},
 {gn:"Poplars & aspens", n:"Cottonwood", z:[2,9], s:"round", h:80, w:60, ev:false, d:0.66, leaf:0x527c30, fall:0xdcb82c,
  sci:"Populus deltoides", note:"The big tree of prairie rivers: huge, fast and wide, leaves rustling in any breeze, gold in fall. Needs room; female trees shed cotton."},
 {gn:"Willows", n:"Weeping Willow", z:[3,8], s:"weeping", h:40, w:40, cb:10, ev:false, d:.72, leaf:0x6a8a36, fall:0xc0b040,
  sci:"Salix alba 'Tristis'", note:"Golden weeping willow. Broad dome of hanging streamers; wants room and moist ground."},
 {gn:"Willows", n:"Prairie Reflection Laurel Willow", s:"round", h:37, w:25, ev:false, d:.85, leaf:0x2f6228, fall:0xa8a040, lk:"broadleaf", bark:"willow",
  sci:"Salix pentandra 'Silver Lake'", note:"NDSU laurel-leaf willow. Dense, rounded and very glossy; not a weeper."},
 {gn:"Willows", n:"Weeping Pussy Willow", z:[4,8], s:"weeping", h:7, w:7, cb:0.5, ev:false, d:0.7, leaf:0x56803a, fall:0xc8b848,
  bloom:[0xc8c8bc, 0xe0e0d4, 0xdcd48c], bt:"Silver catkins in early spring",
  sci:"Salix caprea 'Pendula'", note:"A small grafted umbrella, strung with silver catkins in early spring that turn gold with pollen. Its height is where it is grafted."},
 {gn:"Crabapples", n:"Prairifire Crabapple", bt:"Blooms in spring", z:[4,8], s:"round", h:20, w:20, ev:false, d:.72, leaf:0x6a2a34, leaf2:0x33402a, fall:0x8a4a2a,
  bloom:[0x9c1848, 0xd8306e, 0xe0628e], sci:"Malus 'Prairifire'",
  note:"Deep pink-red blossoms for about two weeks in spring, then reddish-purple leaves maturing to dark green. Disease resistant."},
 {gn:"Crabapples", n:"Snowdrift Crabapple", z:[4,8], s:"round", h:20, w:20, ev:false, d:.72, leaf:0x5a8a3a, fall:0xa8802a,
  bloom:[0xc8505a, 0xffffff, 0xf4f2ee], bt:"White blossoms in spring", fruit:[0xe0561e, 0xc83a1a], sci:"Malus 'Snowdrift'",
  note:"Red buds open to pure white blossoms for about two weeks in spring, over fresh, light green leaves. Orange-red fruit hangs into winter."},
 {gn:"Crabapples", n:"Adams Crabapple", s:"round", h:20, w:20, ev:false, d:.72, leaf:0x46702c, fall:0xd0581e,
  bloom:[0xc02a5a, 0xe86a9a, 0xf0a8c0], sci:"Malus 'Adams'", note:"Clear pink single flowers; red-tinted spring leaves; orange-red in fall. Fruit hangs on into winter."},
 {gn:"Crabapples", n:"Courageous Crabapple", s:"oval", h:22, w:17, ev:false, d:.72, leaf:0x4a6030, fall:0xd0701e,
  bloom:[0xb02a5a, 0xd85a90, 0xe89ab8], sci:"Malus 'DurLawrence'", note:"Broad and upright, with rosy-pink bloom over bronze-red new leaves. Almost fruitless. Zone 2."},
 {gn:"Crabapples", n:"Green Wall Crabapple", s:"fastigiate", h:20, w:6, ev:false, d:.78, leaf:0x34602a, fall:0x8a6a30,
  bloom:[0xe6e2cc, 0xf6f4ea, 0xf2efe4], sci:"Malus 'Jefwall'", note:"A strongly upright column of glossy green with white flowers and tiny red fruit."},
 {gn:"Crabapples", n:"Ivory Spear Crabapple", s:"fastigiate", h:18, w:7, ev:false, d:.8, leaf:0x34602a, fall:0xc0a038,
  bloom:[0xe89ab8, 0xf6f2ea, 0xf4f0e6], sci:"Malus 'JFS KW214MX'", note:"Pink buds open white on a dense, narrow column. Bright red fruit into late fall."},
 {gn:"Crabapples", n:"Red Splendor Crabapple", s:"round", h:22, w:20, ev:false, d:.7, leaf:0x4a5a30, fall:0xa0502a,
  bloom:[0xc8386a, 0xe878a4, 0xf0b0c8], sci:"Malus 'Red Splendor'", note:"Single pink flowers, glossy reddish-green leaves and red fruit that feeds birds into winter."},
 {gn:"Crabapples", n:"Rejoice Crabapple", s:"oval", h:20, w:14, ev:false, d:.74, leaf:0x4a4a32, fall:0x8a4a2a,
  bloom:[0xb02a5a, 0xd8508a, 0xe888b0], sci:"Malus 'Rejzam'", note:"Rose-pink semi-double flowers on an upright crown with a burgundy cast to the leaves."},
 {gn:"Crabapples", n:"Royal Raindrops Crabapple", s:"oval", h:20, w:15, ev:false, d:.74, leaf:0x5a2a3a, fall:0xc02a20,
  bloom:[0x9c1850, 0xd02a78, 0xe0609a], sci:"Malus 'Royal Raindrops'", note:"Magenta flowers and deep purple cut leaves all season; scarlet in fall."},
 {gn:"Crabapples", n:"Royal Raindrops Crabapple clump", s:"round", h:20, w:17, ev:false, d:.74, leaf:0x5a2a3a, fall:0xc02a20, clump:true,
  bloom:[0x9c1850, 0xd02a78, 0xe0609a], sci:"Malus 'Royal Raindrops'", note:"Royal Raindrops grown as a multi-stem clump."},
 {gn:"Crabapples", n:"Sparkling Sprite Crabapple", s:"round", h:12, w:12, ev:false, d:.85, leaf:0x4a7a30, fall:0xc0a038,
  bloom:[0xe89ab8, 0xf6f2ea, 0xf4f0e6], sci:"Malus 'JFS-KW207'", note:"A top-grafted dwarf with a dense round head smothered in white from pink buds."},
 {gn:"Crabapples", n:"Starlite Crabapple", s:"oval", h:20, w:15, ev:false, d:.74, leaf:0x2f5a26, fall:0xc0a038,
  bloom:[0xe6e2cc, 0xf6f4ea, 0xf2efe4], sci:"Malus 'Jeflite'", note:"White flowers in mid-May, glossy disease-resistant leaves and tiny red fruit that stays on."},
 {gn:"Crabapples", n:"Pink Spires Crabapple", z:[2,7], s:"oval", h:20, w:11, ev:false, d:0.78, leaf:0x6e2c26, leaf2:0x3c4a2a, fall:0xc89a3a,
  bloom:[0xa02058, 0xd878ac, 0xe0a0c4], bt:"Lavender-pink blossoms in spring", fruit:[0x8a1c30, 0x6a1828],
  sci:"Malus 'Pink Spires'", note:"Upright crab, narrow while young and filling out to a full oval, with lavender-pink flowers from ruby buds. Coppery red new leaves turn bronze-green; small purplish-red fruit. Hardy to zone 2."},
 {gn:"Crabapples", n:"Ruby Tears Crabapple", z:[4,8], s:"weeping", h:10, w:15, cb:1, ev:false, d:0.8, leaf:0x6a1a28, leaf2:0x4c1e2a, fall:0xa02a24,
  bloom:[0x9c1c40, 0xe06a98, 0xe89ab8], bt:"Pink blossoms in spring", fruit:[0xb01c24, 0x8a1820],
  sci:"Malus 'Bailears'", note:"A weeping mound of glossy ruby leaves that hold burgundy all summer. Pink flowers from red buds, and small red fruit birds like."},
 {gn:"Crabapples", n:"Louisa Crabapple", z:[4,8], s:"weeping", h:15, w:15, cb:1, ev:false, d:0.78, leaf:0x4a7a30, fall:0xc8a838,
  bloom:[0xc02860, 0xee94b4, 0xf6c4d4], bt:"Soft pink blossoms in spring", fruit:[0xd8a83a, 0xc88a34],
  sci:"Malus 'Louisa'", note:"A broad weeping umbrella, true pink in bloom over glossy green leaves. Small yellow-gold fruit in fall."},
 {gn:"Crabapples", n:"Spring Snow Crabapple", z:[3,7], s:"oval", h:25, w:15, ev:false, d:0.8, leaf:0x4a7a30, fall:0xc8a838,
  bloom:[0xe8c8cc, 0xffffff, 0xf6f4ee], bt:"Fragrant white blossoms in spring",
  sci:"Malus 'Spring Snow'", note:"The crabapple that sets almost no fruit: a neat upright oval, pure white in spring, with nothing to clean up after."},
 {gn:"Crabapples", n:"Sugar Tyme Crabapple", z:[4,8], s:"oval", h:18, w:15, cb:4, ev:false, d:0.78, leaf:0x3e6c2a, fall:0xc0a038,
  bloom:[0xf0b0c4, 0xffffff, 0xf8f2f0], bt:"White blossoms from pink buds", fruit:[0xc81c1c, 0xa01818],
  sci:"Malus 'Sutyzam'", note:"Pale pink buds open to fragrant white flowers. Glossy red fruit by the handful lasts well into winter."},
 {gn:"Crabapples", n:"Lollipop Crabapple", z:[4,7], s:"round", h:10, w:10, cb:4, ev:false, d:0.9, leaf:0x4a7a30, fall:0xc0a038,
  bloom:[0xd05068, 0xffffff, 0xf6f2ee], bt:"White blossoms in spring", fruit:[0xd04a24, 0xa83018],
  sci:"Malus 'Lollizam'", note:"A tight round ball grafted on a straight stem. White flowers from red buds, small orange-red fruit. Made for small spaces."},
 {gn:"Crabapples", n:"Tina Crabapple", z:[4,8], s:"spreading", h:6, w:10, cb:2, ev:false, d:0.86, leaf:0x3e6c2a, fall:0xc0a038,
  bloom:[0xc83050, 0xffffff, 0xf6f4ee], bt:"White blossoms from red buds", fruit:[0xc01c1c, 0x9a1818],
  sci:"Malus sargentii 'Tina'", note:"A dwarf sargent crab, usually grafted on a low stem: wider than tall, buried in white flowers, then tiny bright red fruit."},
 {gn:"Apples", n:"Honeycrisp Apple", z:[3,7], s:"round", h:18, w:18, ev:false, d:.74, leaf:0x4e7a32, fall:0x9a8a30,
  bloom:[0xd88aa0, 0xf6e4ea, 0xfaf4f2], bt:"Blossoms in spring, apples in fall",
  sci:"Malus domestica 'Honeycrisp'", note:"University of Minnesota apple. Pink-budded white blossoms in spring, then large red-and-yellow apples ripening in September."},
 {gn:"Hydrangeas", n:"Limelight Hydrangea tree", z:[3,8], s:"round", h:8, w:6, ev:false, d:.78, leaf:0x46702c, fall:0x8a6a30,
  bloom:[0xc2d888, 0xf0f0e0, 0xd89aa0], sci:"Hydrangea paniculata 'Limelight'",
  note:"Tree-form panicle hydrangea. Lime-green cones from midsummer turn white, then blush pink in fall."},
 {gn:"Hydrangeas", n:"Berry White Hydrangea tree", z:[3,8], s:"round", h:7, w:5, ev:false, d:.76, leaf:0x486f35, fall:0x9a8a3a,
  bloom:[0xf2f0e2, 0xe890a8, 0xb02a5a], sci:"Hydrangea paniculata 'Renba'",
  note:"Tree-form panicle hydrangea. Big upright cones open white and turn deep berry-pink from the base up on strong stems."},
 {gn:"Hydrangeas", n:"Little Lime Hydrangea tree", z:[3,8], s:"round", h:6.5, w:4, ev:false, d:.76, leaf:0x486f35, fall:0x9a8a3a,
  bloom:[0xcfe0a0, 0xeef0dc, 0xe6a8b6], sci:"Hydrangea paniculata 'Jane'",
  note:"Tree-form panicle hydrangea. A smaller Limelight on a single trunk: lime cones that go white, then pink."},
 {gn:"Hydrangeas", n:"Vanilla Strawberry Hydrangea tree", z:[3,8], s:"round", h:7.5, w:5, ev:false, d:.76, leaf:0x486f35, fall:0x9a8a3a,
  bloom:[0xf6f0dc, 0xf0a0b4, 0xc82a48], sci:"Hydrangea paniculata 'Renhy'",
  note:"Tree-form panicle hydrangea. Cones open vanilla white and turn strawberry red from the base, on red stems."},
 {gn:"Ninebarks", n:"Summer Wine Ninebark tree", z:[3,7], s:"round", h:7, w:5, cb:3.2, ev:false, d:.74, leaf:0x5a2530, fall:0x6a2a30, bark:"smooth",
  bloom:[0xe8c8d0, 0xf0dce0, 0xd8b8b8], bt:"Pinkish-white flowers in June", sci:"Physocarpus opulifolius 'Seward'",
  note:"Summer Wine grown on a standard: a rounded head of wine-red, cut leaves on a single trunk, covered in pinkish-white flower buttons in June."},
 {gn:"Ninebarks", n:"Amber Jubilee Ninebark tree", z:[3,7], s:"round", h:7, w:4.5, cb:3.2, ev:false, d:.74, leaf:0xd08a3a, fall:0x8a2a3a, bark:"smooth",
  bloom:[0xeeeada, 0xf4f4ea, 0xe0d8c0], bt:"White flowers in June", sci:"Physocarpus opulifolius 'Jefam'",
  note:"Amber Jubilee grown on a standard: new growth in orange, yellow and gold over a single trunk, with white flowers in June and purple fall colour."},
 {gn:"Hydrangeas", n:"Pinky Winky hydrangea", z:[3,8], s:"round", h:8, w:6, ev:false, d:.75, leaf:0x4a7a30, fall:0x8a6a30,
  bloom:[0xeeeedc, 0xf2e6e2, 0xd0607e], sci:"Hydrangea paniculata 'DVPpinky'",
  note:"Tree-form panicle hydrangea. White cones that turn pink from the base up. Its shadow only matters to a bed right beside it."},
 {gn:"Alders", n:"Prairie Horizon Alder", z:[3,7], s:"oval", h:30, w:25, ev:false, d:.55, leaf:0x2f5424, fall:0x6e6a2c,
  sci:"Alnus hirsuta 'Harbin'", note:"NDSU's Manchurian alder. Open canopy, so the shade underneath stays dappled. Very hardy and fast."},
 {gn:"Ashes", n:"Green ash", z:[3,9], s:"oval", h:50, w:35, ev:false, d:.70, leaf:0x46702c, fall:0xc8b030, warn:"Emerald ash borer",
  sci:"Fraxinus pennsylvanica", note:"Once the most-planted boulevard tree on the plains. Emerald ash borer kills untreated trees: model the ones you have, don't plant new."},
 {gn:"Kentucky coffeetrees", n:"Espresso Kentucky Coffeetree", z:[3,8], s:"oval", h:50, w:35, ev:false, d:.55, leaf:0x3e6a38, fall:0xc8b040,
  sci:"Gymnocladus dioicus 'Espresso'", note:"Tough native with huge, twice-divided leaves. Leafs out about two weeks late and drops early, so its shade season is short and light. Seedless: no pods."},
 {gn:"Kentucky coffeetrees", n:"Kentucky Coffeetree", z:[3,8], s:"oval", h:60, w:45, ev:false, d:0.58, leaf:0x3e6a38, fall:0xd0b840,
  sci:"Gymnocladus dioicus", note:"Bold native with enormous, twice-cut leaves, light shade and a striking bare winter frame. Female trees carry thick brown pods."},
 {gn:"Buckeyes", n:"Autumn Splendor Buckeye", z:[3,7], s:"round", h:30, w:30, ev:false, d:.88, leaf:0x3e6a2a, fall:0xb04a1e,
  bloom:[0xb8a050, 0xe8d888, 0xd8c890], bt:"Flower spikes in late spring",
  sci:"Aesculus × arnoldiana 'Autumn Splendor'", note:"Minnesota-bred buckeye. Hand-shaped leaves, yellow flower spikes in late spring, maroon-orange fall colour. Nuts are toxic."},
 {gn:"Buckeyes", n:"Ohio Buckeye", z:[3,7], s:"round", h:40, w:35, ev:false, d:.85, leaf:0x46702c, fall:0xd07a28,
  bloom:[0xa8b060, 0xd8d890, 0xc8c080], bt:"Flower spikes in late spring",
  sci:"Aesculus glabra", note:"Native buckeye: first to leaf out and first to colour and drop, often bare by mid-September. Nuts are toxic."},
 {gn:"Buckeyes", n:"Lavaburst Ohio Buckeye", gr:1, z:[3,6], s:"oval", h:26, w:16, ev:false, d:.87, leaf:0x3e6a2a, fall:0xc8401e,
  bloom:[0xb0a860, 0xe6e0a8, 0xd0c890], bt:"Flower spikes in late spring",
  sci:"Aesculus glabra 'LavaDak'", note:"NDSU buckeye with a neat upright oval crown and orange-red fall color. Its leaves resist the scorch that browns others by late summer. Nuts are toxic."},
 {gn:"Buckeyes", n:"Prairie Torch Hybrid Buckeye", gr:1.3, z:[3,7], s:"round", h:30, w:30, ev:false, d:.88, leaf:0x3e6a2a, fall:0xd8581e,
  bloom:[0xb8a86a, 0xf0e8c4, 0xd8cc98], bt:"Flower spikes in late spring",
  sci:"Aesculus × 'Bergeson'", note:"NDSU hybrid buckeye: a dense round head, creamy flower spikes 4 to 7 inches long, and orange-red in fall. Nuts are toxic."},
 {gn:"Buckeyes", n:"Early Glow Buckeye", s:"round", h:30, w:20, ev:false, d:.85, leaf:0x34602a, fall:0xc0281e, lk:"broadleaf",
  bloom:[0xc8d070, 0xdce08a, 0xc8c070], bk:"hydrangea", bw:[12, 26], sci:"Aesculus 'Early Glow'", note:"Upright greenish-yellow flower clusters in May and bright red fall colour that comes early."},
 {gn:"Buckeyes", n:"Fort McNair Red Horse Chestnut", z:[5,8], s:"round", h:38, w:32, ev:false, d:0.86, leaf:0x3e6a2c, fall:0xc8a038,
  bloom:[0xd8607a, 0xe8708a, 0xe09a94], bt:"Pink flower spikes in May",
  sci:"Aesculus × carnea 'Fort McNair'", note:"Upright pink flower spikes with yellow throats in May, over bold, dark leaves that resist scorch. Gertens rates it 4b, others zone 5."},
 {gn:"Lilacs", n:"Ivory Silk Japanese Tree Lilac", z:[3,7], s:"round", h:25, w:15, ev:false, d:.80, leaf:0x3e6028, fall:0x8a7a3a,
  bloom:[0xd8d0a8, 0xf6f0d8, 0xd8d0b0], bt:"Cream flowers in June",
  sci:"Syringa reticulata 'Ivory Silk'", note:"The boulevard lilac. Big cream flower plumes in June, after the shrub lilacs, and glossy cherry-like bark."},
 {gn:"Lilacs", n:"Japanese Tree Lilac clump", s:"round", h:25, w:25, ev:false, d:.8, leaf:0x3a6a2a, fall:0x8a8a3a, lk:"broadleaf", bark:"cherry", clump:true,
  bloom:[0xe8e4c0, 0xf6f2dc, 0xe0d8b0], bk:"hydrangea", bw:[40, 56], sci:"Syringa reticulata", note:"Multi-stemmed small tree with foot-long plumes of creamy white, fragrant flowers in June."},
 {gn:"Lilacs", n:"Snowdance Tree Lilac", s:"round", h:18, w:20, ev:false, d:.82, leaf:0x346228, fall:0x8a8a3a, lk:"broadleaf", bark:"cherry",
  bloom:[0xe8e4c0, 0xf6f2dc, 0xe0d8b0], bk:"hydrangea", bw:[38, 54], sci:"Syringa reticulata 'Snowdance'", note:"Shorter and wider than other tree lilacs, with very heavy bloom and almost no seed."},
 {gn:"Lilacs", n:"Summer Flare Japanese Tree Lilac", gr:1.3, z:[3,6], s:"oval", h:32, w:15, ev:false, d:.8, leaf:0x3e6028, fall:0x8a7a3a,
  bloom:[0xd8d0a8, 0xf6f0d8, 0xd8d0b0], bt:"Cream flowers in late June",
  sci:"Syringa reticulata 'SumDak'", note:"NDSU's tall, narrow tree lilac for boulevards, with fragrant cream plumes in late June."},
 {gn:"Lilacs", n:"Copper Curls Pekin Lilac", gr:1.3, z:[3,7], s:"round", h:25, w:25, ev:false, d:.72, leaf:0x42682c, fall:0x8a8a3a,
  bloom:[0xd8d0a8, 0xf4eeda, 0xd8d0b0], bt:"Cream flowers in June",
  sci:"Syringa reticulata ssp. pekinensis 'SunDak'", note:"NDSU selection grown for its glowing copper-orange bark, which peels in curls and shows best in winter. Creamy flowers in early summer."},
 {gn:"Serviceberries", n:"Autumn Brilliance Serviceberry", z:[3,8], s:"oval", h:20, w:15, ev:false, d:.62, leaf:0x46702c, fall:0xd05a20,
  bloom:[0xe0d8d8, 0xfafaf6, 0xf0e8e8], bt:"White flowers in early spring",
  sci:"Amelanchier × grandiflora 'Autumn Brilliance'", note:"Multi-stem small tree. White flowers just before the leaves, purple berries in June the birds love, orange-red fall colour."},
 {gn:"Cherries & plums", n:"Canada Red Chokecherry", z:[2,7], s:"round", h:25, w:20, ev:false, d:.75, leaf:0x4a7a30, leaf2:0x36060f, fall:0x8a2a2a,
  bloom:[0xe0e0d4, 0xfafaf2, 0xe8e0d8], bt:"White flowers in May",
  sci:"Prunus virginiana 'Schubert'", note:"Leaves open green and turn deep purple by early summer. White flower spikes in May, dark fruit in August. Suckers; watch for black knot."},
 {gn:"Cherries & plums", n:"Newport Plum", z:[4,8], s:"round", h:20, w:20, ev:false, d:.75, leaf:0x5a1c2a, fall:0x6a2020,
  bloom:[0xd890a8, 0xf6dce4, 0xf0e4e8], bt:"Pale pink flowers in spring",
  sci:"Prunus cerasifera 'Newport'", note:"Purple-leaf plum with pale pink flowers before the leaves. Small, rounded and dark all season."},
 {gn:"Cherries & plums", n:"Princess Kay Plum", z:[3,6], s:"oval", h:18, w:12, ev:false, d:.60, leaf:0x46702c, fall:0xc05a2a,
  bloom:[0xeeeee4, 0xffffff, 0xf2ecea], bt:"White flowers in spring",
  sci:"Prunus nigra 'Princess Kay'", note:"Canada plum found in Minnesota. Fragrant white double flowers on bare dark branches, then red fruit and orange fall colour."},
 {gn:"Cherries & plums", n:"Amur Chokecherry", s:"round", h:25, w:27, ev:false, d:.68, leaf:0x46702c, fall:0xd8b030, lk:"crabapple", bark:"cherry",
  bloom:[0xe6e2cc, 0xf6f4ea, 0xf2efe4], bk:"crabapple", bw:[10, 22], sci:"Prunus maackii", note:"Small tree with glistening golden-bronze, peeling bark. White flower clusters in spring. Zone 2."},
 {gn:"Cherries & plums", n:"Klondike Amur Chokecherry", s:"oval", h:22, w:17, ev:false, d:.7, leaf:0x46702c, fall:0xd8b030, lk:"crabapple", bark:"cherry",
  bloom:[0xe6e2cc, 0xf6f4ea, 0xf2efe4], bk:"crabapple", bw:[10, 22], sci:"Prunus maackii 'Klondike'", note:"An improved Amur cherry with stronger branching, less frost cracking and immunity to black knot."},
 {gn:"Cherries & plums", n:"Ming Amur Chokecherry", s:"oval", h:22, w:15, ev:false, d:.7, leaf:0x46702c, fall:0xe0b828, lk:"crabapple", bark:"cherry",
  bloom:[0xe6e2cc, 0xf6f4ea, 0xf2efe4], bk:"crabapple", bw:[10, 22], sci:"Prunus maackii × kerrasis 'Ming'", note:"Strong central leader, peeling red-bronze bark and bright yellow fall colour."},
 {gn:"Cherries & plums", n:"Kwanzan Cherry", z:[5,8], s:"vase", h:28, w:28, cb:4, ev:false, d:0.78, leaf:0x4a7630, fall:0xd88a34,
  bloom:[0xc84a80, 0xf098bc, 0xf6c0d4], bt:"Double pink blossoms in spring",
  sci:"Prunus serrulata 'Kanzan'", note:"The double pink cherry: ruffled pompoms hang from stiff, upswept branches in mid spring as the bronze leaves open. Orange-bronze in fall. Zone 5."},
 {gn:"Cherries & plums", n:"Snow Fountains Cherry", z:[5,8], s:"weeping", h:12, w:12, cb:0.5, ev:false, d:0.78, leaf:0x426c2c, fall:0xd89038,
  bloom:[0xf0d0dc, 0xffffff, 0xf6f2f0], bt:"White blossoms before the leaves",
  sci:"Prunus 'Snofozam'", note:"Cords of white blossom pour to the ground in early spring, before the leaves. Gold and orange in fall. Zone 5; its height is where it is grafted."},
 {gn:"Hawthorns", n:"Toba Hawthorn", z:[3,7], s:"round", h:20, w:15, ev:false, d:.75, leaf:0x3e6a2a, fall:0x9a6a2a,
  bloom:[0xf0f0e8, 0xf6dce4, 0xe8a8bc], bt:"Flowers in late May",
  sci:"Crataegus × mordenensis 'Toba'", note:"Manitoba-bred hawthorn. White flowers that age to pink in late May, a few red haws, few thorns."},
 {gn:"Hawthorns", n:"Thornless Cockspur Hawthorn", z:[4,7], s:"spreading", h:20, w:25, ev:false, d:.80, leaf:0x3a6428, fall:0xa03a1e,
  bloom:[0xe8e8e0, 0xfafaf4, 0xf0ece8], bt:"White flowers in late spring",
  sci:"Crataegus crus-galli var. inermis", note:"Wide, flat-topped crown of glossy leaves. White flowers, red fruit into winter, orange-red fall colour."},
 {gn:"Hawthorns", n:"Winter King Hawthorn", s:"spreading", h:20, w:25, ev:false, d:.68, leaf:0x34602a, fall:0x9a5a2a, lk:"crabapple", bark:"hawthorn",
  bloom:[0xe6e2cc, 0xf6f4ea, 0xf2efe4], bk:"crabapple", bw:[18, 30], sci:"Crataegus viridis 'Winter King'", note:"Silvery bark and bold, angular branching. White clusters in spring; fruit holds into winter."},
 {gn:"Mountain ash", n:"Showy Mountain Ash", z:[2,6], s:"oval", h:25, w:20, ev:false, d:.60, leaf:0x46702c, fall:0xc05020,
  bloom:[0xe0d8b8, 0xf8f4e8, 0xe8e0c8], bt:"White flowers, orange berries",
  sci:"Sorbus decora", note:"North-woods native. Feathery leaves, flat white flower clusters in late spring and heavy orange-red berry clusters into winter."},
 {gn:"Mountain ash", n:"European Mountain Ash", s:"oval", h:25, w:22, ev:false, d:.6, leaf:0x4a7a30, fall:0xd0581e, lk:"locust",
  bloom:[0xe6e2cc, 0xf6f4ea, 0xf2efe4], bk:"crabapple", bw:[16, 28], sci:"Sorbus aucuparia", note:"Fine, ferny leaves; flat white flower clusters in spring and orange-red berries in fall."},
 {gn:"Dogwoods", n:"Pagoda Dogwood", z:[3,7], s:"spreading", h:20, w:25, ev:false, d:.66, leaf:0x46702c, fall:0x8a2a3a,
  bloom:[0xe0dcc0, 0xf8f6e8, 0xe8e4d0], bt:"Cream flowers in June",
  sci:"Cornus alternifolia", note:"Native understory tree with branches in flat, horizontal tiers. Creamy flower clusters in June, blue-black fruit. Likes part shade."},
 {gn:"Dogwoods", n:"Flowering Dogwood", z:[5,9], s:"spreading", h:25, w:25, ev:false, d:.75, leaf:0x46702c, fall:0x9a1e2a,
  bloom:[0xe8e8d8, 0xfafaf4, 0xf0e8e4], bt:"White bracts in spring",
  sci:"Cornus florida", note:"Four white bracts on bare branches in spring, red fruit and burgundy fall colour. Zone 5–9."},
 {gn:"Dogwoods", n:"Kousa Dogwood", z:[5,8], s:"spreading", h:25, w:25, ev:false, d:0.8, leaf:0x3e6a2c, fall:0xa82a30,
  bloom:[0xc8d89a, 0xfcfcf0, 0xf4dcd8], bt:"White bracts in June", fruit:[0xd05a62, 0xb83a48],
  sci:"Cornus kousa", note:"Pointed white bracts sit above the leaves in June, weeks after flowering dogwood. Raspberry-like fruit, red fall color, flaking bark. Zone 5."},
 {gn:"Hornbeams", n:"Ironwood", z:[3,9], s:"oval", h:35, w:25, ev:false, d:.80, leaf:0x3e6a2a, fall:0xb8a040,
  sci:"Ostrya virginiana", note:"Shade-tolerant native with birch-like leaves, shreddy bark and hop-like seed clusters. Slow, very hard wood, very tough."},
 {gn:"Hornbeams", n:"Blue Beech (Musclewood)", z:[3,9], s:"round", h:25, w:25, ev:false, d:.80, leaf:0x46702c, fall:0xc0501e,
  sci:"Carpinus caroliniana", note:"Small native tree with smooth, fluted grey trunks like flexed muscle. Takes shade; orange-red in fall."},
 {gn:"Hornbeams", n:"Rising Fire Hornbeam", s:"fastigiate", h:30, w:15, ev:false, d:.82, leaf:0x3f6a2a, fall:0xd8501e, lk:"elm", bark:"smooth",
  sci:"Carpinus caroliniana 'Uxbridge'", note:"A columnar American hornbeam that turns red and orange. Tolerates shade."},
 {gn:"Beeches", n:"Tricolor Beech", z:[5,7], s:"oval", h:30, w:20, ev:false, d:0.86, leaf:0x5a2c38, fall:0xa8683a,
  sci:"Fagus sylvatica 'Roseomarginata'", note:"Burgundy leaves edged in rose and cream, brightest in late spring. Smooth gray bark. Slow; afternoon shade keeps the edges from scorching. Zone 5."},
 {gn:"Beeches", n:"Purple Fountain Beech", z:[5,7], s:"linden", h:30, w:14, cb:0.5, ev:false, d:0.9, leaf:0x4a2a30, fall:0x8a5030,
  sci:"Fagus sylvatica 'Purple Fountain'", note:"A tall, narrow fountain: an upright leader with dark purple branches falling straight down around it. Zone 5."},
 {gn:"Ginkgos", n:"Autumn Gold Ginkgo", z:[4,8], s:"oval", h:45, w:30, ev:false, d:.72, leaf:0x5a8a3a, fall:0xe8c020,
  sci:"Ginkgo biloba 'Autumn Gold'", note:"Fan-shaped leaves turn butter-gold, then drop almost all at once, often in a single day. Male clone: no smelly fruit."},
 {gn:"Ginkgos", n:"Princeton Sentry Ginkgo", z:[4,8], s:"fastigiate", h:40, w:15, ev:false, d:.72, leaf:0x5a8a3a, fall:0xe8c020,
  sci:"Ginkgo biloba 'Princeton Sentry'", note:"Narrow, upright ginkgo for tight spaces. Same gold fall and one-day leaf drop."},
 {gn:"Larches", n:"Tamarack", cv:"tamarack", z:[1,6], s:"pyramidal", h:50, w:20, ev:false, d:.55, leaf:0x6a9a4a, fall:0xd8b030,
  sci:"Larix laricina", note:"A conifer that loses its needles. Soft, bright green tufts in spring, glowing gold in October, then bare all winter."},
 {gn:"Larches", n:"Twisted Sister Japanese Larch", cv:"twistedsister", gr:0.38, z:[4,7], s:"globe", h:4, w:4, cb:0, ev:false, d:0.72, leaf:0x6a983e, fall:0xe2b41c,
  sci:"Larix kaempferi 'Twisted Sister'", note:"Crooked, twisting twigs set with soft green rosettes. Yellow in fall, then bare to show the twists."},
 {gn:"Larches", n:"Weeping European Larch", cv:"weepinglarch", gr:1.1, z:[2,7], s:"columnar", h:20, w:4, cb:0, ev:false, d:.68, leaf:0x74a050, fall:0xdcb030,
  sci:"Larix decidua 'Pendula'", note:"Long strands fall straight from a staked leader: bright green, then gold, then bare. Its height is the height it is staked to."},
 {gn:"Dawn redwoods & bald cypresses", n:"Schirrmann's Nordlicht Dawn Redwood", cv:"nordlicht", gr:0.29, z:[5,8], s:"globe", h:6, w:4, cb:0, ev:false, d:0.9, leaf:0xa4b458, fall:0x8a4a26,
  sci:"Metasequoia glyptostroboides 'Schirrmann's Nordlicht'", note:"Also sold as North Light. A bushy globe that opens creamy white, turns bronze-green, then red-brown before it drops."},
 {gn:"Dawn redwoods & bald cypresses", n:"Daweswood Tawny Fleece Dawn Redwood", cv:"tawnyfleece", gr:0.58, z:[4,8], s:"globe", h:8, w:8, cb:0, ev:false, d:0.88, leaf:0x708438, fall:0xc86a1c,
  sci:"Metasequoia glyptostroboides 'Daweswood Tawny Fleece'", note:"A dense, rounded dwarf with orange-bronze spring growth and honey-colored tips into fall."},
 {gn:"Dawn redwoods & bald cypresses", n:"Miss Grace Weeping Dawn Redwood", cv:"missgrace", gr:0.58, z:[5,8], s:"teardrop", h:6, w:5, cb:0, ev:false, d:0.8, leaf:0x5c8434, fall:0xc86a24,
  sci:"Metasequoia glyptostroboides 'Miss Grace'", note:"Feathery green limbs that arch and weep in tiers, orange-red in fall. Its height is the height it is staked to."},
 {gn:"Dawn redwoods & bald cypresses", n:"Peve Minaret Bald Cypress", cv:"peveminaret", gr:0.58, z:[5,9], s:"teardrop", h:10, w:6, cb:0, ev:false, d:0.9, leaf:0x48843a, fall:0x9a4e1e,
  sci:"Taxodium distichum 'Peve Minaret'", note:"Plump upright plumes of soft green on a narrow spire, rust-brown in fall. Happy in wet ground."},
 {gn:"Dawn redwoods & bald cypresses", n:"Gee Whiz Dwarf Bald Cypress", cv:"geewhiz", gr:0.25, z:[4,9], s:"globe", h:4, w:4, cb:0, ev:false, d:0.88, leaf:0x5c8a30, fall:0xa4561e,
  sci:"Taxodium distichum 'Gee Whiz'", note:"A shaggy mop of arching, feathery green sprays. 2 to 3 inches a year, rust-brown in fall."},
 {gn:"Dawn redwoods & bald cypresses", n:"Dawn Redwood", cv:"dawnredwood", gr:2.5, z:[4,8], s:"pyramidal", h:100, w:40, cb:0, ev:false, d:.78, leaf:0x5e8a38, fall:0xb0683a,
  sci:"Metasequoia glyptostroboides", note:"A fast, straight, feathery cone, once known only from fossils. Turns copper and drops its needles in fall."},
 {gn:"Giant sequoias", n:"Weeping Giant Sequoia", cv:"weepingsequoia", gr:1.25, z:[7,9], s:"columnar", h:25, w:6, cb:0, ev:true, d:0.88, leaf:0x55803e,
  sci:"Sequoiadendron giganteum 'Pendulum'", note:"The Dr. Seuss tree: a leader that climbs, dips and climbs again, draped in thick ropes of green. No two are alike."},
 {gn:"Magnolias", n:"Merrill Magnolia", z:[5,9], s:"round", h:25, w:25, ev:false, d:.78, leaf:0x46702c, fall:0xa08a3a,
  bloom:[0xe8dcd8, 0xfcfaf6, 0xf2e6e0], bt:"White flowers before the leaves",
  sci:"Magnolia × loebneri 'Merrill'", note:"Fragrant white star-shaped flowers on bare branches in early spring. Zone 5; a late frost can brown the flowers."},
 {gn:"Magnolias", n:"Spring Welcome Magnolia", gr:.8, z:[3,7], s:"round", h:20, w:20, ev:false, d:.82, leaf:0x46702c, fall:0xa08a3a,
  bloom:[0xe8c4c8, 0xfcfaf6, 0xf2e6e0], bt:"White flowers before the leaves",
  sci:"Magnolia × loebneri 'Ruth'", note:"NDSU's zone 3 magnolia. Pale pink buds open to white, starry flowers on bare branches in early spring; a dense, rounded crown after."},
 {gn:"Magnolias", n:"Royal Star Magnolia", z:[4,8], s:"round", h:12, w:12, cb:1.5, ev:false, d:0.84, leaf:0x4a7630, fall:0xb89a40,
  bloom:[0xf0dce0, 0xffffff, 0xf4ece4], bt:"White stars before the leaves",
  sci:"Magnolia stellata 'Royal Star'", note:"Double white stars with two dozen or so petals, on bare twigs in very early spring. A dense, shrubby little tree."},
 {gn:"Magnolias", n:"Leonard Messel Magnolia", z:[4,8], s:"round", h:20, w:16, cb:3, ev:false, d:0.8, leaf:0x4a7630, fall:0xb89a40,
  bloom:[0xb83a78, 0xec9cc0, 0xf4c8dc], bt:"Pink stars before the leaves",
  sci:"Magnolia × loebneri 'Leonard Messel'", note:"Pink, strap-petaled stars, darker on the back, cover bare branches in early spring."},
 {gn:"Magnolias", n:"Ann Magnolia", z:[4,8], s:"round", h:10, w:10, cb:1.5, ev:false, d:0.82, leaf:0x4a7630, fall:0xb08c3c,
  bloom:[0x982a68, 0xcc609c, 0xdc94bc], bt:"Reddish-purple flowers in spring",
  sci:"Magnolia 'Ann'", note:"Upright, reddish-purple goblets in mid spring, late enough to miss many frosts. A compact, many-stemmed small tree."},
 {gn:"Magnolias", n:"Jane Magnolia", z:[4,8], s:"round", h:14, w:11, cb:2, ev:false, d:0.8, leaf:0x4a7630, fall:0xa8743a,
  bloom:[0x8c2464, 0xcc6ca4, 0xeac0d8], bt:"Purple and white flowers in spring",
  sci:"Magnolia 'Jane'", note:"Slim tulip flowers, reddish purple outside and white within. Among the last of the early magnolias, so frost rarely spoils it."},
 {gn:"Magnolias", n:"Galaxy Magnolia", z:[5,9], s:"linden", h:30, w:20, cb:4, ev:false, d:0.78, leaf:0x4a7630, fall:0xb89a40,
  bloom:[0x98205c, 0xd05c94, 0xe49cbc], bt:"Purple-pink flowers in spring",
  sci:"Magnolia 'Galaxy'", note:"A true tree-form magnolia with a single trunk and a neat pyramid, hung with large purplish-pink cups in spring. Zone 5."},
 {gn:"Magnolias", n:"Butterflies Magnolia", z:[5,9], s:"linden", h:20, w:15, cb:2.5, ev:false, d:0.8, leaf:0x4a7630, fall:0xb89a40,
  bloom:[0xc8d060, 0xf4e46a, 0xf4ecaa], bt:"Yellow flowers before the leaves",
  sci:"Magnolia 'Butterflies'", note:"Deep yellow flowers on bare branches, before the leaves. A narrow pyramid. Zone 5."},
 {gn:"Redbuds", n:"Eastern Redbud", z:[5,9], s:"spreading", h:25, w:30, ev:false, d:.72, leaf:0x46702c, fall:0xc8a030,
  bloom:[0x8a2060, 0xd060a0, 0xe090c0], bt:"Magenta flowers on bare wood",
  sci:"Cercis canadensis", note:"Magenta-pink flowers straight on bare branches in spring, then heart-shaped leaves. Zone 5–9; a northern seed source helps in zone 4."},
 {gn:"Redbuds", n:"Northern Herald Eastern Redbud", gr:1.5, z:[4,8], s:"round", h:20, w:20, ev:false, d:.78, leaf:0x3e6a30, fall:0xd0b038,
  bloom:[0xb04a8a, 0xdc78ac, 0xe4a8c4], bt:"Pink flowers on bare branches",
  sci:"Cercis canadensis 'Pink Trim'", note:"NDSU's hardy redbud from a North Dakota seed line. Pink flowers along bare branches, bronze new leaves, then a dense, dark green crown, yellow in fall."},
 {gn:"Redbuds", n:"Northern Redbud", s:"spreading", h:25, w:20, ev:false, d:.65, leaf:0x4a7a34, fall:0xd0b038, lk:"linden", cb:5,
  bloom:[0xb04a9a, 0xd870b4, 0xe0a0c8], bk:"crabapple", bw:[0, 12], sci:"Cercis canadensis (Minnesota strain)", note:"Rosy-pink flowers along bare branches before the heart-shaped leaves. Wants shelter and part sun."},
 {gn:"Redbuds", n:"Northern Redbud clump", s:"spreading", h:25, w:22, ev:false, d:.65, leaf:0x4a7a34, fall:0xd0b038, lk:"linden", cb:4, clump:true,
  bloom:[0xb04a9a, 0xd870b4, 0xe0a0c8], bk:"crabapple", bw:[0, 12], sci:"Cercis canadensis (Minnesota strain)", note:"The northern redbud grown multi-stemmed."},
 {gn:"Redbuds", n:"Forest Pansy Redbud", z:[5,9], s:"spreading", h:25, w:28, ev:false, d:0.76, leaf:0x54202f, fall:0xc07a34,
  bloom:[0x8a2060, 0xcc58a0, 0xe090c0], bt:"Rosy-purple flowers on bare wood",
  sci:"Cercis canadensis 'Forest Pansy'", note:"Rosy-purple flowers on bare wood, then shimmering burgundy hearts that green a little in summer heat. Zone 5."},
 {gn:"Redbuds", n:"Lavender Twist Redbud", z:[5,9], s:"weeping", h:6, w:8, cb:0.5, ev:false, d:0.84, leaf:0x4a7630, fall:0xd0b038,
  bloom:[0x9a3a8a, 0xd074b8, 0xe0a4d0], bt:"Lavender-pink flowers on bare wood",
  sci:"Cercis canadensis 'Covey'", note:"A weeping umbrella of zigzag branches, strung with lavender-pink flowers and then big heart leaves. Zone 5; its height is where it is staked."},
 {gn:"Redbuds", n:"Ruby Falls Redbud", z:[5,9], s:"weeping", h:8, w:6, cb:0.5, ev:false, d:0.84, leaf:0x4c2030, fall:0xc89a38,
  bloom:[0x8a2060, 0xcc58a0, 0xe090c0], bt:"Purple-pink flowers on bare wood",
  sci:"Cercis canadensis 'Ruby Falls'", note:"A narrow little waterfall: purple-pink flowers, then burgundy hearts that green up as summer goes on. Zone 5."},
 {gn:"Sweetgums", n:"American Sweetgum", z:[5,9], s:"oval", h:60, w:40, ev:false, d:.82, leaf:0x3e6a2a, fall:0x9a1e3a,
  sci:"Liquidambar styraciflua", note:"Star-shaped leaves that turn purple, red and orange late into fall. Spiky gumballs underfoot. Zone 5–9."},
 {gn:"Tulip trees", n:"Tulip Tree", z:[5,9], s:"oval", h:80, w:40, ev:false, d:.80, leaf:0x46702c, fall:0xd8b030,
  bloom:[0xc89040, 0xe8d890, 0xe89040], bt:"Tulip flowers in June",
  sci:"Liriodendron tulipifera", note:"Tall, straight native with square-tipped leaves and green-and-orange tulip flowers in June. Clear yellow fall. Zone 5–9."},
 {gn:"Tupelos", n:"Black Gum", z:[5,9], s:"oval", h:45, w:25, ev:false, d:.82, leaf:0x3a6028, fall:0xb01a1a,
  sci:"Nyssa sylvatica", note:"Glossy leaves and some of the best scarlet fall colour of any tree, on horizontal branches. Zone 5–9."},
 {gn:"Pears", n:"Prairie Gem Pear", z:[3,6], s:"round", h:22, w:18, ev:false, d:.85, leaf:0x3a6a2a, fall:0xdcb428, lk:"crabapple",
  bloom:[0xe6e2cc, 0xf6f4ea, 0xf2efe4], bk:"crabapple", bw:[0, 10], sci:"Pyrus ussuriensis 'MorDak'", note:"NDSU's ornamental pear: a dense round crown of leathery leaves, white in spring, gold in fall."},
 {gn:"Maackias", n:"Summerfrost Amur Maackia", s:"round", h:18, w:14, ev:false, d:.7, leaf:0x5a6a3a, fall:0x8a8a3a, lk:"locust",
  bloom:[0xe6e2cc, 0xf6f4ea, 0xf2efe4], bk:"hydrangea", bw:[50, 64], sci:"Maackia amurensis 'Summerfrost'", note:"Silvery new leaves mature olive green. Upright white flower spikes in early summer; coppery peeling bark."},
 {gn:"Smoke trees", n:"Royal Purple Smoke Tree", s:"round", h:15, w:12, cb:4.5, ev:false, d:.82, leaf:0x5c2238, fall:0xc8281e, lk:"aspen", bark:"smooth",
  bloom:[0x6a3a52, 0x8c5c72, 0x7c6268], bk:"smoke", bw:[40, 105], sci:"Cotinus coggygria 'Royal Purple'",
  note:"A small tree on a short trunk with a broad, rounded head of reddish-purple leaves that hold their colour all season. Airy pinkish-purple smoke in summer; scarlet in fall. Zone 4."},
 {gn:"Smoke trees", n:"Golden Spirit Smoke Tree", s:"round", h:10, w:8, cb:3.5, ev:false, d:.8, leaf:0xb4c43a, fall:0xe0642a, lk:"aspen", bark:"smooth",
  bloom:[0xb09a80, 0xcdb69e, 0xa8927a], bk:"smoke", bw:[40, 105], sci:"Cotinus coggygria 'Ancot'",
  note:"Round chartreuse-gold leaves on a small, rounded tree, with a pale haze of smoke in summer. Coral, orange and red in fall."},
 {gn:"Catalpas", n:"Northern Catalpa", s:"oval", h:55, w:38, ev:false, d:.8, leaf:0x4a7a34, fall:0xb8b040, lk:"linden",
  bloom:[0xe6e2cc, 0xf6f4ea, 0xf2efe4], bk:"hydrangea", bw:[46, 60], sci:"Catalpa speciosa", note:"Huge heart-shaped leaves on an irregular oval crown, with big white flower clusters in late June. Takes heat, drought and alkaline soil."},
 {gn:"Katsuras", n:"KoolKat Katsura", z:[3,8], s:"oval", h:37, w:22, ev:false, d:.78, leaf:0x5a7f5a, fall:0xe0a040, lk:"aspen",
  sci:"Cercidiphyllum japonicum 'Kooldak'", note:"NDSU's hardy katsura. Heart-shaped leaves emerge bronze, turn blue-green, then yellow and apricot. Goes dormant early, which is what makes it hardy."},
 {gn:"Katsuras", n:"Katsura", z:[4,8], s:"linden", h:45, w:32, cb:4, ev:false, d:0.82, leaf:0x5a7f5a, fall:0xe89a44,
  sci:"Cercidiphyllum japonicum", note:"Neat blue-green hearts open burgundy and turn apricot and gold, smelling of burnt sugar as they fall. Wants steady moisture."},
 {gn:"Sycamores", n:"Northern Advance Sycamore", gr:2.2, z:[4,9], s:"spreading", h:65, w:65, ev:false, d:.78, leaf:0x52803a, fall:0x9a7434,
  sci:"Platanus occidentalis 'Bismarck'", note:"NDSU's hardy sycamore, found in Bismarck. A giant, with huge leaves and bark that flakes off in plates to show white and cream. Needs room, and a lot of raking."},
 {gn:"Sycamores", n:"Exclamation London Planetree", z:[4,8], s:"linden", h:60, w:45, cb:4, ev:false, d:0.84, leaf:0x4e7c36, fall:0xb09034,
  sci:"Platanus × acerifolia 'Morton Circle'", note:"A hardier London planetree from the Morton Arboretum: an upright pyramid, patchwork cream and gray bark, and good disease resistance."},
 {gn:"Walnuts", n:"Black Walnut", z:[4,9], s:"round", h:65, w:60, ev:false, d:0.62, leaf:0x52802e, fall:0xd0b438,
  sci:"Juglans nigra", note:"Tall native with long feathery leaves, light shade and green-husked nuts. Roots give off juglone, which harms tomatoes, peonies, birches and some others nearby."},
 {gn:"Goldenrain trees", n:"Goldenrain Tree", z:[5,9], s:"round", h:33, w:33, ev:false, d:0.78, leaf:0x4a7830, fall:0xdca830,
  bloom:[0xd0c030, 0xf2c81e, 0xe0a828], bt:"Yellow flowers in early summer",
  sci:"Koelreuteria paniculata", note:"Big sprays of yellow flowers in early summer, when little else blooms, then papery lantern pods. New leaves open purplish. Zone 5."},
 {gn:"Yellowwoods", n:"Yellowwood", z:[4,8], s:"round", h:40, w:40, ev:false, d:0.8, leaf:0x5a8a34, fall:0xe0b030,
  bloom:[0xe0e4c0, 0xffffff, 0xf0ecd8], bt:"White hanging flowers in late spring",
  sci:"Cladrastis kentukea", note:"Hanging chains of fragrant white flowers in late spring, best every second or third year. Smooth gray bark, clear yellow in fall."},
 {gn:"Seven-son flowers", n:"Seven-Son Flower", z:[5,9], s:"vase", h:17, w:13, cb:2, ev:false, d:0.76, leaf:0x4c7a30, fall:0x9a8a48,
  bloom:[0xd8dca8, 0xfaf8e8, 0xece0c8], bt:"Cream flowers in late summer",
  sci:"Heptacodium miconioides", note:"Two shows at the end of the season: fragrant cream flowers in late summer, then rosy red sepals into fall. Pale bark peels in strips. Zone 5."},
 {gn:"Pawpaws", n:"Pawpaw", z:[5,9], s:"linden", h:18, w:15, cb:2, ev:false, d:0.84, leaf:0x5a8a34, fall:0xe0c038,
  sci:"Asimina triloba", note:"Native fruit tree with big, drooping, tropical-looking leaves, clear yellow in fall. Plant two different ones for the custardy September fruit. Zone 5."},
 // ---- Evergreen
 {gn:"Spruces", n:"Norway Spruce", cv:"norway", z:[2,7], s:"pyramidal", h:60, w:28, ev:true, d:.92, leaf:0x284a26,
  sci:"Picea abies", note:"Big, dark pyramid with branchlets that hang in curtains. Fast for a spruce; a year-round windbreak."},
 {gn:"Spruces", n:"Columnar Norway Spruce", cv:"cupressina", gr:1, z:[3,7], s:"spire", h:30, w:6, ev:true, d:.92, leaf:0x264221,
  sci:"Picea abies 'Cupressina'", note:"Very narrow column that keeps its lower branches. Hardy to zone 3."},
 {gn:"Spruces", n:"Colorado Blue Spruce", cv:"bluespruce", z:[2,7], s:"pyramidal", h:50, w:20, ev:true, d:.93, leaf:0x7092a8,
  sci:"Picea pungens 'Glauca'", note:"Silver-blue needles on a stiff, broad pyramid. Very hardy (zone 2); shades year round."},
 {gn:"Spruces", n:"Black Hills spruce", cv:"blackhills", z:[2,6], s:"pyramidal", h:35, w:18, ev:true, d:.95, leaf:0x3a5a4a,
  sci:"Picea glauca var. densata", note:"Dense conifer that shades year round, including the low winter sun."},
 {gn:"Spruces", n:"Weeping White Spruce", cv:"weepingwhite", z:[2,6], s:"columnar", h:15, w:4, cb:0, gr:0.75, ev:true, d:.90, leaf:0x4a6a5a,
  sci:"Picea glauca 'Pendula'", note:"Narrow white spruce whose branches hang straight down against the trunk: a dark, slim column with a leader that wanders at the top."},
 {gn:"Spruces", n:"Fat Albert Blue Spruce", cv:"fatalbert", gr:1.25, s:"pyramidal", h:25, w:15, ev:true, d:.95, leaf:0x6f94ae,
  sci:"Picea pungens 'Fat Albert'", note:"A dense, broad, perfectly formed blue pyramid. Slow; a living Christmas tree."},
 {gn:"Spruces", n:"Meyer Spruce", cv:"meyer", s:"pyramidal", h:50, w:28, ev:true, d:.92, leaf:0x5a7f86,
  sci:"Picea meyeri", note:"Blue-green, softer-needled alternative to Colorado spruce that stands up to winter wind and holds its shape."},
 {gn:"Spruces", n:"Blue Totem Spruce", cv:"bluetotem", gr:0.6, z:[2,8], s:"spire", h:15, w:4, ev:true, d:.94, leaf:0x6a90ac,
  sci:"Picea pungens 'Blue Totem'", note:"A tight, narrow column of powder-blue needles: blue spruce colour in a footprint a few feet wide."},
 {gn:"Spruces", n:"Motala Norway Spruce", cv:"motala", gr:.33, z:[3,7], s:"globe", h:4, w:4, cb:0, ev:true, d:.93, leaf:0x4c7838,
  sci:"Picea abies 'Motala'", note:"A tight green globe of thin needles on fans of stiff twigs. Slow, tidy and very hardy."},
 {gn:"Spruces", n:"Gold Drift Weeping Norway Spruce", cv:"golddrift", gr:1.1, z:[3,7], s:"columnar", h:9, w:5, cb:0, ev:true, d:.9, leaf:0xb0b048,
  sci:"Picea abies 'Gold Drift'", note:"A weeping Norway spruce with golden-yellow needles, brightest in full sun. Its height is the height it is staked to; from there it cascades to the ground."},
 {gn:"Spruces", n:"Pusch Norway Spruce", cv:"pusch", gr:0.25, z:[3,8], s:"globe", h:2, w:3, cb:0, ev:true, d:0.92, leaf:0x4e7630,
  sci:"Picea abies 'Pusch'", note:"A low, spreading dwarf that covers itself in raspberry-red cones in spring. They ripen brown and hang on."},
 {gn:"Spruces", n:"The Blues Weeping Spruce", cv:"theblues", gr:0.75, z:[2,7], s:"mound", h:6, w:6, cb:0, ev:true, d:0.9, leaf:0x86a4a8,
  sci:"Picea pungens 'The Blues'", note:"Powder-blue limbs pour down a bowed leader and out across the ground. Its height is the height it is staked to."},
 {gn:"Spruces", n:"Mac's Gold White Spruce", cv:"macsgold", gr:1.1, z:[3,8], s:"pyramidal", h:20, w:15, cb:0, ev:true, d:0.85, leaf:0x668260,
  sci:"Picea glauca 'Mac's Gold'", note:"An open grey-green pyramid whose new growth is bright yellow in spring and fades to green by late summer, with small red cones."},
 {gn:"Spruces", n:"Bird's Nest Spruce", cv:"birdsnest", gr:.38, z:[3,8], s:"mound", h:4, w:8, cb:0, ev:true, d:.94, leaf:0x4c7a34,
  sci:"Picea abies 'Nidiformis'", note:"Low, layered and flat-topped with a dip in the middle. Lime green in spring."},
 {gn:"Spruces", n:"Royal Splendor Norway Spruce", cv:"royalsplendor", gr:1, z:[3,7], s:"pyramidal", h:25, w:15, cb:0, ev:true, d:.93, leaf:0x4c7c34,
  sci:"Picea abies 'Noel'", note:"NDSU's bright, glossy Norway spruce with upswept branches and no droop."},
 {gn:"Spruces", n:"Weeping Norway Spruce", cv:"weepingnorway", gr:1.1, z:[3,7], s:"columnar", h:20, w:10, cb:0, ev:true, d:.9, leaf:0x44702e,
  sci:"Picea abies 'Pendula'", note:"Heavy green ropes pour down a staked leader, or run over the ground without one."},
 {gn:"Spruces", n:"Paul's Select Norway Spruce", cv:"paulsselect", gr:.9, z:[3,7], s:"columnar", h:20, w:6, cb:0, ev:true, d:.93, leaf:0x567c5c,
  sci:"Picea abies 'Paul's Select'", note:"A tidy, narrow Norway spruce with bluish needles."},
 {gn:"Spruces", n:"Engelmann Spruce", cv:"engelmann", gr:1, z:[3,5], s:"pyramidal", h:50, w:20, cb:0, ev:true, d:.9, leaf:0x66886c,
  sci:"Picea engelmannii", note:"The Rocky Mountains' high-country spruce: narrow, blue-green and very hardy."},
 {gn:"Spruces", n:"Bush's Lace Engelmann Spruce", cv:"bushslace", gr:1.25, z:[3,7], s:"columnar", h:25, w:6, cb:0, ev:true, d:.88, leaf:0x8cac9e,
  sci:"Picea engelmannii 'Bush's Lace'", note:"A strong straight leader with powder-blue branches falling into a wide skirt."},
 {gn:"Spruces", n:"White Spruce", cv:"whitespruce", gr:1.2, z:[2,6], s:"pyramidal", h:60, w:20, cb:0, ev:true, d:.9, leaf:0x668a62,
  sci:"Picea glauca", note:"A narrow northern pyramid, dense when young and looser with age. A standard windbreak."},
 {gn:"Spruces", n:"Dwarf Alberta Spruce", cv:"alberta", gr:.38, z:[4,8], s:"pyramidal", h:6, w:3, cb:0, ev:true, d:.96, leaf:0x5c8c3e,
  sci:"Picea glauca 'Conica'", note:"A perfect, dense little cone of soft light green. Good in pots."},
 {gn:"Spruces", n:"Montrose Charm White Spruce", cv:"montrosecharm", gr:1.2, z:[3,7], s:"columnar", h:25, w:7, cb:0, ev:true, d:.93, leaf:0x5e8660,
  sci:"Picea glauca 'Montrose Charm'", note:"A narrow blue-green white spruce that fits where a full one won't."},
 {gn:"Spruces", n:"Montrose Spire White Spruce", cv:"montrosespire", gr:1.1, z:[3,6], s:"columnar", h:28, w:7, cb:0, ev:true, d:.93, leaf:0x6c9478,
  sci:"Picea glauca 'Montrose Spire'", note:"A slim, even, bluish spire for screens in tight spaces."},
 {gn:"Spruces", n:"Whiskey Blue Hills Spruce", cv:"whiskeyblue", gr:1, z:[3,7], s:"pyramidal", h:25, w:15, cb:0, ev:true, d:.93, leaf:0x86a696,
  sci:"Picea glauca 'Whiskey Blue Hills'", note:"A full pyramid in powdery blue: an alternative to Colorado blue spruce."},
 {gn:"Spruces", n:"Skinny Blue Genes Spruce", cv:"skinnybluegenes", gr:.9, z:[2,6], s:"columnar", h:25, w:8, cb:0, ev:true, d:.94, leaf:0x7a9c8a,
  sci:"Picea glauca var. densata 'Westervelt'", note:"A narrow Black Hills spruce with rich blue needles."},
 {gn:"Spruces", n:"Wellspire Black Spruce", cv:"wellspire", gr:.9, z:[2,6], s:"columnar", h:18, w:5, cb:0, ev:true, d:.92, leaf:0x50745c,
  sci:"Picea mariana 'Wellspire'", note:"A slender native spire with tiny blue-green needles and many small cones."},
 {gn:"Spruces", n:"Blue Nest Spruce", cv:"bluenest", gr:.2, z:[3,6], s:"mound", h:3, w:6, cb:0, ev:true, d:.95, leaf:0x6a8e80,
  sci:"Picea mariana 'Nana'", note:"A tight, blue-green cushion of very short needles."},
 {gn:"Spruces", n:"Serbian Spruce", cv:"serbian", gr:1.2, z:[4,7], s:"columnar", h:30, w:10, cb:0, ev:true, d:.9, leaf:0x4c7448,
  sci:"Picea omorika", note:"Short branches sweep down and lift at the tips, flashing silver underneath. Fits small yards."},
 {gn:"Spruces", n:"Bruns Serbian Spruce", cv:"bruns", gr:.75, z:[4,7], s:"columnar", h:15, w:3, cb:0, ev:true, d:.9, leaf:0x52786a,
  sci:"Picea omorika 'Pendula Bruns'", note:"The narrowest Serbian spruce: limbs hang against the trunk, green above and silver below."},
 {gn:"Spruces", n:"Riverside Serbian Spruce", cv:"riverside", gr:1.3, z:[4,7], s:"pyramidal", h:45, w:17, cb:0, ev:true, d:.9, leaf:0x527c58,
  sci:"Picea omorika 'Riverside'", note:"A vigorous, blue-green Serbian spruce with upturned tips."},
 {gn:"Spruces", n:"Dwarf Serbian Spruce", cv:"dwarfserbian", gr:.58, z:[4,7], s:"teardrop", h:10, w:8, cb:0, ev:true, d:.94, leaf:0x50784c,
  sci:"Picea omorika 'Nana'", note:"A dense two-tone globe that grows into a broad small pyramid."},
 {gn:"Spruces", n:"Deer Run Oriental Spruce", cv:"deerrun", gr:.8, z:[3,7], s:"pyramidal", h:18, w:9, cb:0, ev:true, d:.94, leaf:0x386030,
  sci:"Picea orientalis 'Deer Run'", note:"Very short, glossy, dark green needles on a compact pyramid."},
 {gn:"Spruces", n:"Colorado Green Spruce", cv:"greenspruce", gr:1, z:[3,7], s:"pyramidal", h:60, w:20, cb:0, ev:true, d:.92, leaf:0x5a7e50,
  sci:"Picea pungens", note:"The green form of Colorado spruce: stiff, level branches and a tolerance for dry soil."},
 {gn:"Spruces", n:"Baby Blue Spruce", cv:"babyblue", gr:.8, z:[3,7], s:"pyramidal", h:30, w:15, cb:0, ev:true, d:.94, leaf:0x92b2a6,
  sci:"Picea pungens 'Baby Blue'", note:"A slower, smaller Colorado spruce in bright silver-blue."},
 {gn:"Spruces", n:"Bacheri Spruce", cv:"bacheri", gr:1, z:[2,7], s:"pyramidal", h:40, w:20, cb:0, ev:true, d:.94, leaf:0x7c9e92,
  sci:"Picea pungens 'Bacheri'", note:"Very symmetrical, in a deep gray-blue."},
 {gn:"Spruces", n:"Blue Diamond Spruce", cv:"bluediamond", gr:1, z:[3,7], s:"pyramidal", h:25, w:20, cb:0, ev:true, d:.94, leaf:0x94b2aa,
  sci:"Picea pungens 'Blue Diamond'", note:"Hoopsii's silvery color on the classic broad Colorado shape."},
 {gn:"Spruces", n:"Blue Select Spruce", cv:"blueselect", gr:1, z:[3,7], s:"pyramidal", h:45, w:25, cb:0, ev:true, d:.94, leaf:0x88aa9c,
  sci:"Picea pungens 'Blue Select'", note:"A compact, uniform blue spruce that keeps its color through winter."},
 {gn:"Spruces", n:"Baby Blue Eyes Spruce", cv:"babyblueeyes", gr:.8, z:[2,7], s:"pyramidal", h:30, w:15, cb:0, ev:true, d:.95, leaf:0x8eaea2,
  sci:"Picea pungens 'Baby Blue Eyes'", note:"Dense and silver-blue, much like Fat Albert but slower."},
 {gn:"Spruces", n:"Hoopsii Spruce", cv:"hoopsii", gr:1.25, z:[2,7], s:"pyramidal", h:25, w:15, cb:0, ev:true, d:.93, leaf:0xa0bcb0,
  sci:"Picea pungens 'Hoopsii'", note:"One of the bluest of all: thick, silvery, almost white new growth."},
 {gn:"Spruces", n:"Thomsen Colorado Spruce", cv:"thomsen", gr:1, z:[2,7], s:"pyramidal", h:40, w:20, cb:0, ev:true, d:.92, leaf:0x9ab6aa,
  sci:"Picea pungens 'Thomsen'", note:"Pale icy blue on a dense pyramid that opens up with age."},
 {gn:"Spruces", n:"Iseli Foxtail Colorado Spruce", cv:"foxtailspruce", gr:1.2, z:[2,8], s:"pyramidal", h:40, w:15, cb:0, ev:true, d:.84, leaf:0x86a89a,
  sci:"Picea pungens 'Iseli Foxtail'", note:"Open and irregular, every shoot tapering like a fox's tail. Takes humid heat better than other blue spruces."},
 {gn:"Spruces", n:"Fastigiata Blue Spruce", cv:"fastigiata", gr:.9, z:[2,7], s:"columnar", h:25, w:6, cb:0, ev:true, d:.94, leaf:0x84a698,
  sci:"Picea pungens 'Fastigiata'", note:"A narrow blue column of upright branches."},
 {gn:"Spruces", n:"Sester Slender Spruce", cv:"sesterslender", gr:.9, z:[2,7], s:"columnar", h:25, w:6, cb:0, ev:true, d:.94, leaf:0x86a89a,
  sci:"Picea pungens 'Slim Tim'", note:"Sester's own slim blue spruce for narrow spaces."},
 {gn:"Spruces", n:"Sester Dwarf Blue Spruce", cv:"sesterdwarf", gr:.38, z:[2,8], s:"pyramidal", h:6, w:4, cb:0, ev:true, d:.96, leaf:0x80a292,
  sci:"Picea pungens 'Sester Dwarf'", note:"A dense, pint-sized blue spruce cone found by Gordon Sester. Reaches about 11 x 5 ft in the end."},
 {gn:"Spruces", n:"Montgomery Blue Spruce", cv:"montgomery", gr:.38, z:[2,8], s:"teardrop", h:8, w:6, cb:0, ev:true, d:.95, leaf:0x90b0a6,
  sci:"Picea pungens 'Montgomery'", note:"A silver-blue mound that slowly becomes a broad little Christmas tree."},
 {gn:"Spruces", n:"Globosa Blue Spruce", cv:"globosa", gr:.38, z:[2,8], s:"globe", h:8, w:6, cb:0, ev:true, d:.95, leaf:0x90b0a6,
  sci:"Picea pungens 'Globosa'", note:"A bright blue, flat-topped globe for years before it makes a leader."},
 {gn:"Spruces", n:"Papoose Sitka Spruce", cv:"papoose", gr:.38, z:[5,8], s:"globe", h:8, w:6, cb:0, ev:true, d:.94, leaf:0x7ea098,
  sci:"Picea sitchensis 'Papoose'", note:"A tight round dwarf with two-tone needles, green on one side and silver-blue on the other."},
 {gn:"Spruces", n:"Acrocona Norway Spruce", cv:"acrocona", gr:0.67, z:[3,7], s:"pyramidal", h:12, w:8, cb:0, ev:true, d:0.92, leaf:0x527e38,
  sci:"Picea abies 'Acrocona'", note:"Raspberry-red cones sit on the branch tips every spring, even on young trees. Spreads wider with age."},
 {gn:"Spruces", n:"Blaze Norway Spruce", cv:"blaze", gr:0.29, z:[3,7], s:"pyramidal", h:8, w:6, cb:0, ev:true, d:0.92, leaf:0x4c7834,
  sci:"Picea abies 'Blaze'", note:"Bright red new growth in spring, fading through bronze to green by early summer."},
 {gn:"Spruces", n:"Tolleymore Norway Spruce", cv:"tolleymore", gr:0.67, z:[4,7], s:"teardrop", h:12, w:8, cb:0, ev:true, d:0.92, leaf:0x527e38,
  sci:"Picea abies 'Clanbrassiliana Stricta'", note:"A natural dwarf Christmas tree, dense and broad, grown since the 1700s."},
 {gn:"Spruces", n:"Cobra Norway Spruce", cv:"cobra", gr:1.1, z:[3,7], s:"teardrop", h:8, w:8, cb:0, ev:true, d:0.92, leaf:0x42702f,
  sci:"Picea abies 'Cobra'", note:"A sparse, snaking trunk over a thick skirt of dancing, cobra-headed branches. Its size depends on how it is staked."},
 {gn:"Spruces", n:"Elegans Nest Spruce", cv:"elegans", gr:0.33, z:[3,7], s:"mound", h:2, w:4, cb:0, ev:true, d:0.92, leaf:0x527e38,
  sci:"Picea abies 'Elegans'", note:"A flat-topped nest spruce that greens up earlier in spring than the others."},
 {gn:"Spruces", n:"Fat Cat Norway Spruce", cv:"fatcat", gr:0.33, z:[3,7], s:"globe", h:4, w:4, cb:0, ev:true, d:0.92, leaf:0x42702f,
  sci:"Picea abies 'Fat Cat'", note:"Short, stiff needles on a round, tight mound, like a cat curled up asleep."},
 {gn:"Spruces", n:"Formanek Norway Spruce", cv:"formanek", gr:0.38, z:[3,7], s:"mound", h:4, w:8, cb:0, ev:true, d:0.92, leaf:0x6a963e,
  sci:"Picea abies 'Formanek'", note:"A mat-forming spruce that creeps over rocks, or cascades if it is staked."},
 {gn:"Spruces", n:"Frohburg Norway Spruce", cv:"frohburg", gr:0.75, z:[3,7], s:"teardrop", h:12, w:6, cb:0, ev:true, d:0.92, leaf:0x527e38,
  sci:"Picea abies 'Frohburg'", note:"Strictly weeping and narrower than the common weeping Norway, with a full skirt. Its size depends on the stake."},
 {gn:"Spruces", n:"Parsonsii Norway Spruce", cv:"parsonsii", gr:0.58, z:[3,7], s:"globe", h:10, w:8, cb:0, ev:true, d:0.92, leaf:0x527e38,
  sci:"Picea abies 'Gregoriana Parsonsii'", note:"An irregular, open mound with thick needles, tan stems and bright brown buds."},
 {gn:"Spruces", n:"Hildburghausen Norway Spruce", cv:"hildburghausen", gr:0.25, z:[3,7], s:"teardrop", h:3, w:2, cb:0, ev:true, d:0.92, leaf:0x42702f,
  sci:"Picea abies 'Hildburghausen'", note:"Very dark, short needles on a tight, even ball."},
 {gn:"Spruces", n:"Hillside Upright Norway Spruce", cv:"hillsideupright", gr:0.67, z:[3,7], s:"spire", h:12, w:6, cb:0, ev:true, d:0.92, leaf:0x42702f,
  sci:"Picea abies 'Hillside Upright'", note:"A rugged natural sculpture: irregular dark tufts on rust-colored stems."},
 {gn:"Spruces", n:"Lanham's Beehive Norway Spruce", cv:"lanhamsbeehive", gr:0.33, z:[3,7], s:"globe", h:3, w:4, cb:0, ev:true, d:0.92, leaf:0x42702f,
  sci:"Picea abies 'Lanham's Beehive'", note:"A bold, bristly beehive with longer, thicker needles than other dwarfs."},
 {gn:"Spruces", n:"Little Gem Norway Spruce", cv:"littlegem", gr:0.17, z:[3,7], s:"mound", h:1, w:2, cb:0, ev:true, d:0.92, leaf:0x527e38,
  sci:"Picea abies 'Little Gem'", note:"Tiny needles on a tight bun, like a green pincushion. A foot tall."},
 {gn:"Spruces", n:"Mucronata Norway Spruce", cv:"mucronata", gr:0.38, z:[4,7], s:"teardrop", h:6, w:4, cb:0, ev:true, d:0.92, leaf:0x42702f,
  sci:"Picea abies 'Mucronata'", note:"Thick, stiff shoots with big brown buds. Slow at first, then it makes several leaders."},
 {gn:"Spruces", n:"Pumila Norway Spruce", cv:"pumilanorway", gr:0.33, z:[3,7], s:"globe", h:4, w:4, cb:0, ev:true, d:0.92, leaf:0x42702f,
  sci:"Picea abies 'Pumila'", note:"A rounder nest spruce whose branches all point up and out."},
 {gn:"Spruces", n:"R.E.L. Norway Spruce", cv:"rel", gr:0.17, z:[3,7], s:"pyramidal", h:1.5, w:1.5, cb:0, ev:true, d:0.92, leaf:0x42702f,
  sci:"Picea abies 'R.E.L.'", note:"A miniature with a wild outline; needles shorten toward each tip like a fox's tail."},
 {gn:"Spruces", n:"Ripplebrook Norway Spruce", cv:"ripplebrook", gr:0.42, z:[3,7], s:"mound", h:1.5, w:3, cb:0, ev:true, d:0.92, leaf:0x6a963e,
  sci:"Picea Abies 'Ripplebrook'", note:"Dainty green sprays that ripple over the ground like frozen water. Can be staked to weep."},
 {gn:"Spruces", n:"Rubra Spicata Norway Spruce", cv:"rubraspicata", gr:1.1, z:[3,7], s:"pyramidal", h:25, w:15, cb:0, ev:true, d:0.92, leaf:0x4e7838,
  sci:"Picea abies 'Rubra Spicata'", note:"For two weeks in spring the new growth is deep red. A big, open tree in time."},
 {gn:"Spruces", n:"Sherwood Compact Norway Spruce", cv:"sherwoodcompact", gr:0.75, z:[4,7], s:"teardrop", h:15, w:8, cb:0, ev:true, d:0.92, leaf:0x527e38,
  sci:"Picea abies 'Sherwood Compact'", note:"Strongly rising branches on a dense, upright cone for screens and small spaces."},
 {gn:"Spruces", n:"Skyhigh Norway Spruce", cv:"skyhigh", gr:0.25, z:[3,7], s:"globe", h:2, w:2, cb:0, ev:true, d:0.92, leaf:0x527c36,
  sci:"Picea abies 'Skyhigh WB'", note:"A very tight little ball with clusters of brown buds."},
 {gn:"Spruces", n:"The Limey Norway Spruce", cv:"limey", gr:0.75, z:[3,7], s:"pyramidal", h:15, w:12, cb:0, ev:true, d:0.92, leaf:0x98b040,
  sci:"Picea abies 'The Limey'", note:"Lemon-lime new growth that stays yellow on top and green beneath."},
 {gn:"Spruces", n:"Tompa Norway Spruce", cv:"tompa", gr:0.25, z:[3,7], s:"teardrop", h:3, w:2, cb:0, ev:true, d:0.92, leaf:0x6a963e,
  sci:"Picea abies 'Tompa'", note:"A broad little cone like a dwarf Alberta spruce, and tougher."},
 {gn:"Spruces", n:"Will's Zwerg Norway Spruce", cv:"willszwerg", gr:0.75, z:[3,7], s:"spire", h:12, w:6, cb:0, ev:true, d:0.92, leaf:0x6a963e,
  sci:"Picea abies 'Will's Zwerg'", note:"Tufted, glossy green branches on a narrow, irregular little tree."},
 {gn:"Spruces", n:"Howell's Dwarf Alcock Spruce", cv:"howellsdwarf", gr:0.67, z:[5,7], s:"mound", h:6, w:12, cb:0, ev:true, d:0.92, leaf:0x6c9450,
  sci:"Picea bicolor 'Howell's Dwarf'", note:"Green above and silver-blue below, with a flat top. Remove upright shoots to keep it low."},
 {gn:"Spruces", n:"Jasper Engelmann Spruce", cv:"jasper", gr:0.25, z:[3,7], s:"teardrop", h:3, w:2, cb:0, ev:true, d:0.92, leaf:0x7ea090,
  sci:"Picea engelmannii 'Jasper'", note:"A soft, muted blue-green ball from the Rocky Mountains."},
 {gn:"Spruces", n:"Big Berta White Spruce", cv:"bigberta", gr:0.67, z:[2,7], s:"teardrop", h:12, w:6, cb:0, ev:true, d:0.92, leaf:0x6a963e,
  sci:"Picea glauca 'Big Berta'", note:"A dwarf Alberta spruce grown large and coarse, and much hardier."},
 {gn:"Spruces", n:"Blue Planet White Spruce", cv:"blueplanet", gr:0.12, z:[4,7], s:"globe", h:1, w:1, cb:0, ev:true, d:0.92, leaf:0x62906e,
  sci:"Picea glauca 'Blue Planet'", note:"Some of the smallest needles of any spruce, on a bluish bun a foot wide."},
 {gn:"Spruces", n:"Blue Teardrop White Spruce", cv:"blueteardrop", gr:0.75, z:[3,7], s:"teardrop", h:10, w:8, cb:0, ev:true, d:0.92, leaf:0x86a698,
  sci:"Picea glauca 'Blue Teardrop'", note:"Short blue-green needles on a full, rounded teardrop."},
 {gn:"Spruces", n:"Spiral Dwarf Alberta Spruce", cv:"albertaspiral", gr:0.38, z:[4,7], s:"teardrop", h:5, w:2, cb:0, ev:true, d:0.92, leaf:0x5c8c3e,
  sci:"Picea glauca 'Conica' – Spiral", note:"The dwarf Alberta spruce clipped into a spiral. Its size depends on the clipping."},
 {gn:"Spruces", n:"Humpty Dumpty White Spruce", cv:"humptydumpty", gr:0.25, z:[4,7], s:"teardrop", h:3, w:2, cb:0, ev:true, d:0.92, leaf:0x6a963e,
  sci:"Picea glauca 'Humpty Dumpty'", note:"Short, plump and egg-shaped: about two-thirds the size of a dwarf Alberta spruce."},
 {gn:"Spruces", n:"Jean's Dilly White Spruce", cv:"jeansdilly", gr:0.25, z:[4,7], s:"spire", h:3, w:1, cb:0, ev:true, d:0.92, leaf:0x527e38,
  sci:"Picea glauca 'Jean's Dilly'", note:"Smaller, denser and narrower than other Alberta spruces, with twisted needles."},
 {gn:"Spruces", n:"Little Dipper White Spruce", cv:"littledipper", gr:0.25, z:[4,7], s:"teardrop", h:6, w:4, cb:0, ev:true, d:0.92, leaf:0x78987a,
  sci:"Picea glauca 'Little Dipper'", note:"Coarse gray-green needles on a sturdy cone."},
 {gn:"Spruces", n:"North Star White Spruce", cv:"northstar", gr:0.67, z:[3,7], s:"pyramidal", h:12, w:6, cb:0, ev:true, d:0.92, leaf:0x527e38,
  sci:"Picea glauca 'North Star'", note:"Tough, dense and classic in outline, for cold, exposed sites."},
 {gn:"Spruces", n:"Rainbow's End White Spruce", cv:"rainbowsend", gr:0.38, z:[4,7], s:"spire", h:6, w:2, cb:0, ev:true, d:0.92, leaf:0x6a9844,
  sci:"Picea glauca 'Rainbow's End'®", note:"A green cone that lights up lemon yellow in midsummer, when it grows a second time."},
 {gn:"Spruces", n:"Sanders Blue White Spruce", cv:"sandersblue", gr:0.38, z:[4,7], s:"teardrop", h:6, w:3, cb:0, ev:true, d:0.92, leaf:0x82a494,
  sci:"Picea glauca 'Sanders Blue'", note:"An Alberta spruce in slate blue that shifts to green in patches."},
 {gn:"Spruces", n:"Spring Sunshine White Spruce", cv:"springsunshine", gr:0.75, z:[2,7], s:"pyramidal", h:12, w:8, cb:0, ev:true, d:0.92, leaf:0x6c9474,
  sci:"Picea glauca 'Spring Sunshine'", note:"Brilliant yellow new growth that lasts for weeks, then turns blue-green."},
 {gn:"Spruces", n:"Yukon Blue White Spruce", cv:"yukonblue", gr:0.67, z:[3,7], s:"pyramidal", h:12, w:8, cb:0, ev:true, d:0.92, leaf:0x86a898,
  sci:"Picea glauca 'Yukon Blue'", note:"Short blue-gray needles against tawny stems. Slow, broad and very hardy."},
 {gn:"Spruces", n:"Mont Tremblant Black Spruce", cv:"monttremblant", gr:1.25, z:[3,7], s:"teardrop", h:15, w:8, cb:0, ev:true, d:0.92, leaf:0x64886e,
  sci:"Picea mariana 'Mont Tremblant'", note:"Long branches curve out, twist and fall. Likes wet, peaty ground. Its size depends on how it is trained."},
 {gn:"Spruces", n:"Arctos Siberian Spruce", cv:"arctos", gr:1.1, z:[2,7], s:"pyramidal", h:20, w:10, cb:0, ev:true, d:0.92, leaf:0x789c88,
  sci:"Picea obovata 'Arctos'", note:"A tough Siberian spruce in bluish green, for very cold sites."},
 {gn:"Spruces", n:"De Ruyter Serbian Spruce", cv:"deruyter", gr:0.58, z:[4,7], s:"pyramidal", h:10, w:8, cb:0, ev:true, d:0.92, leaf:0x648c74,
  sci:"Picea omorika 'de Ruyter'", note:"Blue needles and green ones on the same plant, with a rough, irregular outline."},
 {gn:"Spruces", n:"Gotelli Weeping Serbian Spruce", cv:"gotelliweeping", gr:1.25, z:[4,7], s:"pyramidal", h:25, w:15, cb:0, ev:true, d:0.92, leaf:0x507c44,
  sci:"Picea omorika 'Gotelli Weeping'", note:"A narrow spire with hanging branches and strictly weeping branchlets, silver beneath."},
 {gn:"Spruces", n:"Kamenz Serbian Spruce", cv:"kamenz", gr:0.33, z:[4,7], s:"mound", h:2, w:4, cb:0, ev:true, d:0.92, leaf:0x507c44,
  sci:"Picea omorika 'Kamenz'", note:"A low spreader that shows green and silver at once. Good on a slope."},
 {gn:"Spruces", n:"Peve Tijn Serbian Spruce", cv:"pevetijn", gr:0.38, z:[4,7], s:"teardrop", h:6, w:4, cb:0, ev:true, d:0.92, leaf:0xa4b04c,
  sci:"Picea omorika 'Peve Tijn'", note:"Yellow on top and silver beneath, for a frosted gold look."},
 {gn:"Spruces", n:"Pimoko Serbian Spruce", cv:"pimoko", gr:0.29, z:[4,7], s:"globe", h:3, w:3, cb:0, ev:true, d:0.92, leaf:0x507c58,
  sci:"Picea omorika 'Pimoko'", note:"A dark dwarf with sparkling silver undersides and red-brown buds. Iseli lists no size, so this one is an estimate."},
 {gn:"Spruces", n:"Silberblue Serbian Spruce", cv:"silberblue", gr:1.25, z:[4,7], s:"pyramidal", h:25, w:15, cb:0, ev:true, d:0.92, leaf:0x648e7c,
  sci:"Picea omorika 'Silberblue'", note:"Upswept branches show off silver-blue undersides."},
 {gn:"Spruces", n:"Aureospicata Oriental Spruce", cv:"aureospicata", gr:1.25, z:[4,7], s:"pyramidal", h:25, w:15, cb:0, ev:true, d:0.92, leaf:0x447434,
  sci:"Picea orientalis 'Aureospicata'", note:"Brilliant yellow spring growth over very dark needles, until midsummer."},
 {gn:"Spruces", n:"Firefly Oriental Spruce", cv:"firefly", gr:0.38, z:[4,7], s:"teardrop", h:6, w:4, cb:0, ev:true, d:0.92, leaf:0xb0b040,
  sci:"Picea orientalis 'Firefly'", note:"A compact Skylands: bright yellow in spring, gold the rest of the year."},
 {gn:"Spruces", n:"Gowdy Oriental Spruce", cv:"gowdy", gr:1.25, z:[4,7], s:"pyramidal", h:25, w:15, cb:0, ev:true, d:0.92, leaf:0x42702f,
  sci:"Picea orientalis 'Gowdy'", note:"Very short, glossy needles held tight to sweeping, upcurved branches."},
 {gn:"Spruces", n:"Mount Vernon Oriental Spruce", cv:"mountvernon", gr:0.17, z:[5,7], s:"globe", h:2, w:2, cb:0, ev:true, d:0.92, leaf:0x42702f,
  sci:"Picea orientalis 'Mount Vernon'", note:"A soft little bun of dark needles with tiny copper buds."},
 {gn:"Spruces", n:"Mr. Shadow Oriental Spruce", cv:"mrshadow", gr:0.25, z:[4,7], s:"globe", h:3, w:3, cb:0, ev:true, d:0.92, leaf:0x42702f,
  sci:"Picea orientalis 'Mr. Shadow'", note:"A tidy dwarf shrub with shiny, deep green needles."},
 {gn:"Spruces", n:"Shadow's Broom Oriental Spruce", cv:"shadowsbroom", gr:0.38, z:[4,7], s:"teardrop", h:6, w:4, cb:0, ev:true, d:0.92, leaf:0x42702f,
  sci:"Picea orientalis 'Shadow's Broom'", note:"Bright spring growth that turns one of the darkest greens of all."},
 {gn:"Spruces", n:"Skylands Oriental Spruce", cv:"skylands", gr:1.25, z:[4,7], s:"pyramidal", h:25, w:15, cb:0, ev:true, d:0.92, leaf:0xb4b03c,
  sci:"Picea orientalis 'Skylands'", note:"Gold all year over dark green. Give young trees afternoon shade."},
 {gn:"Spruces", n:"Tidy Timm Oriental Spruce", cv:"tidytimm", gr:0.33, z:[4,7], s:"globe", h:4, w:4, cb:0, ev:true, d:0.92, leaf:0x42702f,
  sci:"Picea orientalis 'Tidy Timm'", note:"Lustrous, tiny needles on a tidy globe with tan buds."},
 {gn:"Spruces", n:"Tom Thumb Oriental Spruce", cv:"tomthumb", gr:0.17, z:[4,7], s:"mound", h:1, w:1.5, cb:0, ev:true, d:0.92, leaf:0xb8b43c,
  sci:"Picea orientalis 'Tom Thumb'", note:"Golden fingers of foliage point out of a foot-high nest."},
 {gn:"Spruces", n:"Tigertail Spruce", cv:"tigertail", gr:1.1, z:[5,7], s:"pyramidal", h:25, w:15, cb:0, ev:true, d:0.92, leaf:0x5c8840,
  sci:"Picea polita", note:"Sharp green needles on pumpkin-colored young branches. A Japanese mountain tree, rare in gardens."},
 {gn:"Spruces", n:"Avatar Blue Spruce", cv:"avatar", gr:1.1, z:[2,7], s:"teardrop", h:20, w:15, cb:0, ev:true, d:0.92, leaf:0x88aa9c,
  sci:"Picea pungens 'Avatar'", note:"Lush and distinctly tiered, with powder-puff blue new growth."},
 {gn:"Spruces", n:"Bonny Blue Spruce", cv:"bonnyblue", gr:1.25, z:[2,7], s:"pyramidal", h:20, w:15, cb:0, ev:true, d:0.92, leaf:0x88aa9c,
  sci:"Picea pungens 'Bonny Blue'", note:"Very short, bright blue needles held close to the stem. Large and formal in time."},
 {gn:"Spruces", n:"Christina Blue Spruce", cv:"christina", gr:0.29, z:[2,7], s:"globe", h:6, w:6, cb:0, ev:true, d:0.92, leaf:0x62906e,
  sci:"Picea pungens 'Christina'", note:"A flat-topped biscuit with unusually long needles."},
 {gn:"Spruces", n:"Déjà Blue Spruce", cv:"dejablue", gr:1.1, z:[2,7], s:"pyramidal", h:15, w:8, cb:0, ev:true, d:0.92, leaf:0x9ebab0,
  sci:"Picea pungens 'INHoopMo'", note:"Arching branches in powdery silver blue: a cross between Montgomery and Hoopsii."},
 {gn:"Spruces", n:"Hermann Naue Blue Spruce", cv:"hermannnaue", gr:0.33, z:[2,7], s:"globe", h:4, w:4, cb:0, ev:true, d:0.92, leaf:0x7ea090,
  sci:"Picea pungens 'Hermann Naue'", note:"Covered in pinkish cones each spring, even when small."},
 {gn:"Spruces", n:"Iseli Fastigiate Blue Spruce", cv:"iselifastigiate", gr:0.75, z:[2,7], s:"spire", h:15, w:4, cb:0, ev:true, d:0.92, leaf:0x88aa9c,
  sci:"Picea Pungens 'Iseli Fastigiate'", note:"A steel-blue cigar: dense, strongly upright and narrow."},
 {gn:"Spruces", n:"Lundeby's Dwarf Blue Spruce", cv:"lundebysdwarf", gr:0.38, z:[2,7], s:"mound", h:2, w:3, cb:0, ev:true, d:0.92, leaf:0x88aa9c,
  sci:"Picea pungens 'Lundeby's Dwarf'", note:"Layered, steel-blue and wider than tall. Found in North Dakota."},
 {gn:"Spruces", n:"Millbrook Blue Spruce", cv:"millbrook", gr:0.38, z:[2,7], s:"mound", h:3, w:6, cb:0, ev:true, d:0.92, leaf:0x88aa9c,
  sci:"Picea Pungens 'Millbrook'", note:"Tiers of gently weeping blue-green branches, like a low fountain."},
 {gn:"Spruces", n:"Monty Blue Spruce", cv:"monty", gr:0.6, z:[2,7], s:"teardrop", h:8, w:6, cb:0, ev:true, d:0.92, leaf:0x9ebab0,
  sci:"Picea pungens 'INMoHoop'", note:"A full, compact Christmas-tree shape with long needles, bluer than blue."},
 {gn:"Spruces", n:"Morgenson Spire Blue Spruce", cv:"morgensonspire", gr:1.1, z:[2,7], s:"pyramidal", h:25, w:12, cb:0, ev:true, d:0.92, leaf:0x88aa9c,
  sci:"Picea pungens 'Morgenson Spire'", note:"A North Dakota selection that grows into a narrow spire with age."},
 {gn:"Spruces", n:"Mrs. Cesarini Blue Spruce", cv:"mrscesarini", gr:0.33, z:[2,7], s:"mound", h:3, w:4, cb:0, ev:true, d:0.92, leaf:0x6a963e,
  sci:"Picea pungens 'Mrs. Cesarini'", note:"A bright green, flattened mound, thick with buds."},
 {gn:"Spruces", n:"Niemetz Blue Spruce", cv:"niemetz", gr:0.58, z:[2,7], s:"pyramidal", h:10, w:8, cb:0, ev:true, d:0.92, leaf:0x84a698,
  sci:"Picea pungens 'Niemetz'", note:"Creamy white spring growth over blue needles, darkening to blue through summer."},
 {gn:"Spruces", n:"Weeping Blue Spruce", cv:"weepingblue", gr:1.1, z:[2,7], s:"teardrop", h:12, w:8, cb:0, ev:true, d:0.92, leaf:0x88aa9c,
  sci:"Picea pungens 'Pendula'", note:"A blue waterfall. Stake it up to drape, or let it ramble. Its size depends on how it is trained."},
 {gn:"Spruces", n:"Procumbens Blue Spruce", cv:"procumbensblue", gr:0.58, z:[2,7], s:"mound", h:2, w:10, cb:0, ev:true, d:0.92, leaf:0x88aa9c,
  sci:"Picea pungens 'Procumbens'", note:"An undulating blue ground cover that wanders over rocks and walls."},
 {gn:"Spruces", n:"Roundabout Blue Spruce", cv:"roundabout", gr:0.25, z:[2,7], s:"teardrop", h:3, w:2, cb:0, ev:true, d:0.92, leaf:0x6a963e,
  sci:"Picea pungens 'Roundabout'", note:"A green ball, as even as clipped topiary, that never needs shears."},
 {gn:"Spruces", n:"Ruby Teardrops Blue Spruce", cv:"rubyteardrops", gr:0.38, z:[2,7], s:"mound", h:2, w:3, cb:0, ev:true, d:0.92, leaf:0x88aa9c,
  sci:"Picea pungens 'Ruby Teardrops'", note:"Ruby-red cones on icy blue needles for months in spring and summer."},
 {gn:"Spruces", n:"Waldbrunn Blue Spruce", cv:"waldbrunn", gr:0.25, z:[2,7], s:"mound", h:1.5, w:3, cb:0, ev:true, d:0.92, leaf:0x7c9e8c,
  sci:"Picea pungens 'Waldbrunn'", note:"A low nest in a color between blue, gray and green."},
 {gn:"Spruces", n:"Ali Hybrid Spruce", cv:"ali", gr:1.1, z:[2,7], s:"pyramidal", h:20, w:15, cb:0, ev:true, d:0.92, leaf:0x42702f,
  sci:"Picea pungens × glauca 'Ali'", note:"A hardy Canadian hybrid with a uniform Christmas-tree shape."},
 {gn:"Spruces", n:"Lake Street Steeple Red Spruce", cv:"lakestreetsteeple", gr:1.1, z:[4,7], s:"spire", h:20, w:4, cb:0, ev:true, d:0.92, leaf:0x42702f,
  sci:"Picea rubens 'Lake Street Steeple'", note:"A tall, extremely narrow red spruce with short, strictly weeping branches."},
 {gn:"Spruces", n:"Peve Wiesje Sitka Spruce", cv:"pevewiesje", gr:0.17, z:[5,7], s:"globe", h:2, w:2, cb:0, ev:true, d:0.92, leaf:0x64907c,
  sci:"Picea Sitchensis 'Peve Wiesje'", note:"A tight, tidy ball in silvery blue and green."},
 {gn:"Spruces", n:"Silberzwerg Sitka Spruce", cv:"silberzwerg", gr:0.38, z:[5,7], s:"teardrop", h:8, w:6, cb:0, ev:true, d:0.92, leaf:0x6c9488,
  sci:"Picea sitchensis 'Silberzwerg'", note:"Silver Dwarf: like Papoose, and bluer."},
 {gn:"Spruces", n:"Troemner Hybrid Spruce", cv:"troemner", gr:1.1, z:[4,7], s:"pyramidal", h:25, w:15, cb:0, ev:true, d:0.92, leaf:0x62906e,
  sci:"Picea pungens × omorika 'Troemner'", note:"A fast hybrid of Colorado and Serbian spruce with prickly needles and sweeping branches."},
 {gn:"Spruces", n:"St. Mary's Broom Blue Spruce", cv:"stmarysbroom", gr:0.25, z:[3,8], s:"mound", h:2, w:4, cb:0, ev:true, d:0.95, leaf:0x84a898,
  sci:"Picea pungens 'St. Mary's Broom'", note:"A flat-topped bun of steel-blue needles that creeps outward, for the front of a bed."},
 {gn:"Spruces", n:"Bakeri Blue Spruce", cv:"bakeri", gr:0.75, z:[2,7], s:"pyramidal", h:30, w:18, cb:0, ev:true, d:0.93, leaf:0x769a8c,
  sci:"Picea pungens 'Bakeri'", note:"Longer, darker blue needles than most blue spruces. Slow for its kind, so it fits smaller yards longer."},
 {gn:"Spruces", n:"Oriental Spruce", cv:"orientalis", gr:0.9, z:[4,7], s:"pyramidal", h:60, w:25, cb:0, ev:true, d:0.94, leaf:0x406c2e,
  sci:"Picea orientalis", note:"A narrow, graceful tree with tiny, glossy, near-black needles and purple young cones. Shelter it from dry winter wind."},
 {gn:"Firs", n:"Concolor Fir", cv:"concolor", z:[3,7], s:"pyramidal", h:45, w:22, ev:true, d:.90, leaf:0x7a98a0,
  sci:"Abies concolor", note:"Soft, silvery blue-green needles on a full, even pyramid. Softer to the touch and more heat tolerant than blue spruce."},
 {gn:"Firs", n:"Balsam Fir", cv:"balsam", z:[2,6], s:"pyramidal", h:45, w:18, ev:true, d:.90, leaf:0x2a4a2e,
  sci:"Abies balsamea", note:"The north-woods Christmas tree: a slender, fragrant spire of flat dark needles. Prefers cool, moist ground."},
 {gn:"Firs", n:"Kohout's Icebreaker Korean Fir", cv:"icebreaker", gr:0.25, z:[4,8], s:"globe", h:2, w:3, cb:0, ev:true, d:0.95, leaf:0x8ca4a8,
  sci:"Abies koreana 'Kohout's Icebreaker'", note:"A rounded dwarf whose needles curl up to show icy silver backs. About 3 inches a year."},
 {gn:"Firs", n:"Piccolo Balsam Fir", cv:"piccolo", gr:0.17, z:[3,8], s:"globe", h:2, w:2, cb:0, ev:true, d:0.94, leaf:0x3c663a,
  sci:"Abies balsamea 'Piccolo'", note:"A tiny, dense bun of short dark green needles and brown buds. Takes part shade. 1 to 3 inches a year."},
 {gn:"Firs", n:"Canaan Fir", cv:"canaan", gr:1.2, z:[4,7], s:"pyramidal", h:55, w:25, cb:0, ev:true, d:.92, leaf:0x44704a,
  sci:"Abies balsamea var. phanerolepis", note:"A dense, medium-sized pyramid like a balsam fir, dark on top with silvery undersides. Takes a wide range of soils."},
 {gn:"Firs", n:"North Dakota Concolor Fir", cv:"ndconcolor", gr:1, z:[3,7], s:"pyramidal", h:50, w:30, cb:0, ev:true, d:.92, leaf:0x86a890,
  sci:"Abies concolor 'North Dakota'", note:"Silvery blue-green, straight and full. Takes drought, heat and poor soil better than most firs."},
 {gn:"Firs", n:"Blue Cloak White Fir", cv:"bluecloak", gr:0.88, z:[4,8], s:"pyramidal", h:15, w:8, cb:0, ev:true, d:0.9, leaf:0x8eaca0,
  sci:"Abies concolor 'Blue Cloak'", note:"Long, soft, powder-blue needles on limbs that droop in layers from a straight leader."},
 {gn:"Firs", n:"Wintergold White Fir", cv:"wintergoldfir", gr:0.5, z:[4,8], s:"pyramidal", h:8, w:6, cb:0, ev:true, d:0.9, leaf:0x7c9c44,
  sci:"Abies concolor 'Wintergold'", note:"Opens chartreuse, greens up for summer, then turns butter yellow all winter."},
 {gn:"Firs", n:"Blue Compact Subalpine Fir", cv:"glaucacompacta", gr:0.5, z:[4,8], s:"pyramidal", h:8, w:5, cb:0, ev:true, d:0.94, leaf:0x86a89c,
  sci:"Abies lasiocarpa 'Glauca Compacta'", note:"A slow, tight cone of short silver-blue needles, every shoot ending in a neat star."},
 {gn:"Firs", n:"Douglas Fir", cv:"douglasfir", gr:1.5, z:[5,7], s:"pyramidal", h:60, w:25, cb:0, ev:true, d:.9, leaf:0x4a7444,
  sci:"Pseudotsuga menziesii", note:"Soft green needles on upswept limbs, with hanging cones. The classic Christmas tree of the Northwest."},
 {gn:"Firs", n:"Green Spiral Silver Fir", cv:"greenspiral", gr:1.25, z:[4,7], s:"teardrop", h:25, w:15, cb:0, ev:true, d:0.92, leaf:0x42702f,
  sci:"Abies alba 'Green Spiral'", note:"Twisting stems spiral outward and then pour down in glossy, dark green curtains."},
 {gn:"Firs", n:"Pyramidal Silver Fir", cv:"pyramidalsilver", gr:0.58, z:[4,7], s:"spire", h:10, w:5, cb:0, ev:true, d:0.92, leaf:0x507c44,
  sci:"Abies alba 'Pyramidalis'", note:"A slim, even silver fir. Needles curve up to show two white bands beneath."},
 {gn:"Firs", n:"Spreading Star Pacific Fir", cv:"spreadingstar", gr:0.38, z:[5,7], s:"mound", h:3, w:6, cb:0, ev:true, d:0.92, leaf:0x42702f,
  sci:"Abies amabilis 'Spreading Star'", note:"A low Pacific fir with thick stems and long, upturned needles. Prune any upright shoots to keep it flat."},
 {gn:"Firs", n:"Tyler Blue Balsam Fir", cv:"tylerblue", gr:1.25, z:[3,7], s:"pyramidal", h:25, w:15, cb:0, ev:true, d:0.92, leaf:0x62906e,
  sci:"Abies balsamea 'Tyler Blue'", note:"A balsam fir in soft blue. Holds its color in part shade."},
 {gn:"Firs", n:"Golden Korean Fir", cv:"goldenkorean", gr:1.1, z:[4,7], s:"pyramidal", h:25, w:15, cb:0, ev:true, d:0.92, leaf:0xa4ac44,
  sci:"Abies koreana 'Aurea'", note:"Lemon-yellow needles with silver-white undersides, and purple-blue cones. Shelter it from scorching sun."},
 {gn:"Firs", n:"Blue Eskimo Korean Fir", cv:"blueeskimo", gr:0.12, z:[4,7], s:"globe", h:1, w:1, cb:0, ev:true, d:0.92, leaf:0x84a490,
  sci:"Abies koreana 'Blauer Eskimo'", note:"A tight gray-green button, studded with resin-covered buds. About a foot across."},
 {gn:"Firs", n:"Cis Korean Fir", cv:"cis", gr:0.17, z:[4,7], s:"globe", h:1.5, w:2, cb:0, ev:true, d:0.92, leaf:0x42702f,
  sci:"Abies koreana 'Cis'", note:"A tidy, flattened ball of glossy dark green with little brown buds."},
 {gn:"Firs", n:"Golden Glow Korean Fir", cv:"goldenglow", gr:0.67, z:[4,7], s:"mound", h:6, w:12, cb:0, ev:true, d:0.92, leaf:0xb0b040,
  sci:"Abies koreana 'Golden Glow'", note:"A wide golden fir with white-backed needles, brightest in winter."},
 {gn:"Firs", n:"Horstmann's Silberlocke Korean Fir", cv:"silberlocke", gr:0.67, z:[4,7], s:"pyramidal", h:12, w:8, cb:0, ev:true, d:0.92, leaf:0x5a7e44,
  sci:"Abies koreana 'Horstmann's Silberlocke'", note:"Needles curl up to bare their silver undersides, so the whole tree looks frosted. Parent of Ice Breaker."},
 {gn:"Firs", n:"Silver Pearl Korean Fir", cv:"silberperle", gr:0.17, z:[4,7], s:"globe", h:1.5, w:1.5, cb:0, ev:true, d:0.92, leaf:0x507c44,
  sci:"Abies koreana 'Silberperle'", note:"A tiny dark bun hung with white, pearl-like buds in winter."},
 {gn:"Firs", n:"Silver Show Korean Fir", cv:"silvershow", gr:0.67, z:[4,7], s:"pyramidal", h:12, w:8, cb:0, ev:true, d:0.92, leaf:0x4e7440,
  sci:"Abies koreana 'Silver Show'", note:"Needles so tightly curled that the shoots look like silver cylinders. Dark purple cones."},
 {gn:"Firs", n:"Starker's Dwarf Korean Fir", cv:"starkersdwarf", gr:0.25, z:[4,7], s:"mound", h:2, w:3, cb:0, ev:true, d:0.92, leaf:0x507c44,
  sci:"Abies koreana 'Starker's Dwarf'", note:"A nest when young that slowly mounds up. Give it afternoon shade."},
 {gn:"Firs", n:"Wellenseind Korean Fir", cv:"wellenseind", gr:0.17, z:[4,7], s:"globe", h:1.5, w:1.5, cb:0, ev:true, d:0.92, leaf:0x42702f,
  sci:"Abies koreana 'Wellenseind'", note:"Very slow and compact, with short, wide needles and white winter buds."},
 {gn:"Firs", n:"Arne's Dwarf Nordmann Fir", cv:"arnesdwarf", gr:0.6, z:[5,7], s:"spire", h:8, w:2, cb:0, ev:true, d:0.92, leaf:0x507c44,
  sci:"Abies nordmanniana 'Arne's Dwarf'", note:"A narrow, very dense Nordmann fir with frosted undersides."},
 {gn:"Firs", n:"Golden Spreader Nordmann Fir", cv:"goldenspreader", gr:0.38, z:[5,7], s:"mound", h:3, w:6, cb:0, ev:true, d:0.92, leaf:0xb4b444,
  sci:"Abies nordmanniana 'Golden Spreader'", note:"A mounding golden Nordmann fir, most vivid in winter. Best in part shade."},
 {gn:"Firs", n:"Weeping Nordmann Fir", cv:"weepingnordmann", gr:0.6, z:[5,7], s:"teardrop", h:25, w:15, cb:0, ev:true, d:0.92, leaf:0x42702f,
  sci:"Abies nordmanniana 'Pendula'", note:"Long, dark, glossy branches reach out and fall from a swerving trunk. Young trees are staked."},
 {gn:"Firs", n:"Columnar Spanish Fir", cv:"columnarspanish", gr:1.1, z:[7,9], s:"spire", h:25, w:12, cb:0, ev:true, d:0.92, leaf:0x62906e,
  sci:"Abies pinsapo 'Fastigiata'", note:"Short, stout needles all round upright branches. Takes heat and drought better than other firs."},
 {gn:"Firs", n:"Weeping Spanish Fir", cv:"weepingspanish", gr:0.58, z:[7,9], s:"teardrop", h:12, w:8, cb:0, ev:true, d:0.92, leaf:0x62906e,
  sci:"Abies pinsapo 'Pendula'", note:"Cascading bottlebrush branches. Stake it, or let it ramble over a wall. Its size depends on how it is trained."},
 {gn:"Firs", n:"DelBar Cascade Noble Fir", cv:"delbarcascade", gr:0.83, z:[5,7], s:"spire", h:10, w:2, cb:0, ev:true, d:0.92, leaf:0x62906e,
  sci:"Abies procera 'DelBar Cascade'", note:"A very narrow noble fir, its branches hanging tight against a twisting trunk."},
 {gn:"Firs", n:"Prostrate Blue Noble Fir", cv:"prostratenoble", gr:0.38, z:[5,7], s:"mound", h:3, w:6, cb:0, ev:true, d:0.92, leaf:0x88aa9c,
  sci:"Abies procera 'Glauca'", note:"A steel-blue noble fir that stays low if upright leaders are removed."},
 {gn:"Firs", n:"Pesek Noble Fir", cv:"pesek", gr:0.12, z:[5,7], s:"mound", h:0.5, w:1.5, cb:0, ev:true, d:0.92, leaf:0x88aa9c,
  sci:"Abies procera 'Pesek'", note:"A miniature steel-blue cushion for a trough or rock garden."},
 {gn:"Pines", n:"Tannenbaum Mugo Pine", cv:"tannenbaum", gr:0.75, z:[2,7], s:"drop", h:15, w:12, cb:0, ev:true, d:.90, leaf:0x2e4d22,
  sci:"Pinus mugo 'Tannenbaum'", note:"Compact pyramidal mugo. Slow, stays small, casts dense shade low to the ground."},
 {gn:"Pines", n:"Columnar Mugo Pine", cv:"columnarmugo", gr:0.38, z:[2,7], s:"drop", h:8, w:4, cb:0, ev:true, d:.90, leaf:0x2e4d22,
  sci:"Pinus mugo", note:"Narrow upright mugo. Slow-growing evergreen screen without a wide shadow."},
 {gn:"Pines", n:"Columnar Norway Pine", cv:"columnarnorwaypine", z:[2,5], s:"columnar", h:25, w:8, ev:true, d:.85, leaf:0x2a4a26,
  sci:"Pinus resinosa", note:"Narrow upright conifer. Mature size varies a lot between growers — confirm the tag."},
 {gn:"Pines", n:"Eastern White Pine", cv:"whitepine", z:[3,8], s:"pyramidal", h:60, w:35, ev:true, d:.66, leaf:0x3a6048,
  sci:"Pinus strobus", note:"Soft, long blue-green needles in fives. Grows into a tall tree with layered, horizontal branches. Salt-sensitive: keep it back from the street."},
 {gn:"Pines", n:"Scotch Pine", cv:"scotchpine", z:[2,7], s:"round", h:50, w:30, cb:20, ev:true, d:.62, leaf:0x4a6a5a,
  sci:"Pinus sylvestris", note:"Twisted blue-green needles and bright orange bark on the upper trunk. Matures into an open, flat-topped crown."},
 {gn:"Pines", n:"Hyland Splendor Mugo Pine", cv:"hyland", z:[3,7], s:"drop", h:16, w:9, cb:0, ev:true, d:.9, leaf:0x2f5230,
  sci:"Pinus mugo 'Hydak'", note:"NDSU's upright mugo: faster than Tannenbaum and darker green through winter."},
 {gn:"Pines", n:"Compact Gem Bosnian Pine", cv:"compactgem", gr:0.67, z:[4,8], s:"teardrop", h:12, w:8, cb:0, ev:true, d:.92, leaf:0x24451f,
  sci:"Pinus heldreichii 'Compact Gem'", note:"A dense, dark green pyramid of stiff, glossy needles. Slow, tidy, and tolerant of road salt and poor soil."},
 {gn:"Pines", n:"Carsten's Wintergold Mugo Pine", cv:"carstens", gr:0.17, z:[5,8], s:"globe", h:2, w:3, cb:0, ev:true, d:0.94, leaf:0x5c8238,
  sci:"Pinus mugo 'Carstens'", note:"A low cushion that is green all summer and turns bright gold when the cold arrives. About 2 inches a year."},
 {gn:"Pines", n:"Thunderhead Japanese Black Pine", cv:"thunderhead", gr:0.75, z:[5,10], s:"teardrop", h:15, w:12, cb:0, ev:true, d:0.92, leaf:0x3e682e,
  sci:"Pinus thunbergii 'Thunderhead'", note:"Dense, billowing and irregular, with long dark needles and white candles that stand out through winter."},
 {gn:"Pines", n:"Green Penguin Scots Pine", cv:"greenpenguin", gr:0.29, z:[4,8], s:"teardrop", h:6, w:3, cb:0, ev:true, d:0.95, leaf:0x467438,
  sci:"Pinus sylvestris 'Green Penguin'", note:"A narrow, tightly packed little Christmas tree that stays deep green all winter."},
 {gn:"Pines", n:"Sea Urchin White Pine", cv:"seaurchin", gr:0.17, z:[3,8], s:"globe", h:2, w:2, cb:0, ev:true, d:0.9, leaf:0x58803e,
  sci:"Pinus strobus 'Sea Urchin'", note:"A soft, spiky dome of long, fine blue-green needles. 1 to 3 inches a year."},
 {gn:"Pines", n:"Moseri Scots Pine", cv:"moseri", gr:0.33, z:[3,8], s:"teardrop", h:5, w:4, cb:0, ev:true, d:0.93, leaf:0x608a3c,
  sci:"Pinus sylvestris 'Moseri'", note:"Like Green Penguin with longer needles: a dense, lumpy cone, green in summer and golden orange in winter."},
 {gn:"Pines", n:"Chief Joseph Lodgepole Pine", cv:"chiefjoseph", gr:0.38, z:[5,8], s:"spire", h:6, w:4, cb:0, ev:true, d:0.93, leaf:0x608a3a,
  sci:"Pinus contorta 'Chief Joseph'", note:"An ordinary green pine in summer. In winter it turns an intense golden yellow you can see across the yard."},
 {gn:"Pines", n:"Bristlecone Pine", cv:"bristlecone", gr:.35, z:[4,7], s:"teardrop", h:15, w:10, cb:0, ev:true, d:.8, leaf:0x44704a,
  sci:"Pinus aristata", note:"The longest-lived tree there is. Crooked and very slow, with needles in bushy foxtails."},
 {gn:"Pines", n:"Prairie Statesman Swiss Stone Pine", cv:"prairiestatesman", gr:.67, z:[2,7], s:"teardrop", h:25, w:9, cb:0, ev:true, d:.9, leaf:0x4e7a4c,
  sci:"Pinus cembra 'Herman'", note:"NDSU's narrow, dense stone pine with soft green and silver-blue needles. Extremely hardy."},
 {gn:"Pines", n:"Hyland Guard Mountain Pine", cv:"hylandguard", gr:.9, z:[3,7], s:"teardrop", h:27, w:7, cb:0, ev:true, d:.92, leaf:0x426e3a,
  sci:"Pinus uncinata 'GuarDak'", note:"NDSU's narrow, upright mountain pine: taller and slimmer than a mugo, and forest green all winter. For screens, windbreaks and tight spots."},
 {gn:"Pines", n:"Cesarini Blue Limber Pine", cv:"cesarini", gr:.58, z:[4,7], s:"teardrop", h:12, w:6, cb:0, ev:true, d:.86, leaf:0x86a69c,
  sci:"Pinus flexilis 'Cesarini Blue'", note:"A narrow, slate-blue limber pine for smaller yards."},
 {gn:"Pines", n:"Vanderwolf's Pyramid Limber Pine", cv:"vanderwolf", gr:1.25, z:[4,7], s:"pyramidal", h:25, w:12, cb:0, ev:true, d:.84, leaf:0x749886,
  sci:"Pinus flexilis 'Vanderwolf's Pyramid'", note:"Long, twisted, silvery blue-green needles on an upright pyramid."},
 {gn:"Pines", n:"Bosnian Pine", cv:"bosnian", gr:.9, z:[5,8], s:"teardrop", h:20, w:10, cb:0, ev:true, d:.9, leaf:0x3c6430,
  sci:"Pinus heldreichii (leucodermis)", note:"Dense, dark and glossy, with cobalt-purple cones in summer."},
 {gn:"Pines", n:"Pumilio Mugo Pine", cv:"pumilio", gr:.3, z:[2,7], s:"globe", h:4, w:4, cb:0, ev:true, d:.92, leaf:0x4e7834,
  sci:"Pinus mugo 'Pumilio'", note:"The familiar shrubby mugo: dense, uneven and dark green."},
 {gn:"Pines", n:"Select Dwarf Mugo Pine", cv:"selectmugo", gr:.25, z:[2,7], s:"globe", h:4, w:4, cb:0, ev:true, d:.94, leaf:0x487232,
  sci:"Pinus mugo 'Select'", note:"A grafted mugo chosen for its even, rounded shape."},
 {gn:"Pines", n:"Slowmound Mugo Pine", cv:"slowmound", gr:.25, z:[2,7], s:"mound", h:4, w:6, cb:0, ev:true, d:.95, leaf:0x406a2e,
  sci:"Pinus mugo 'Slowmound'", note:"A very tight, wide, dark green cushion with showy buds. Only 1 to 2 ft in its first 10 years."},
 {gn:"Pines", n:"Austrian Pine", cv:"austrian", gr:1.3, z:[4,7], s:"pyramidal", h:40, w:25, cb:0, ev:true, d:.88, leaf:0x456e34,
  sci:"Pinus nigra", note:"Stout and dense with long, stiff, dark needles. Stands up to wind and city conditions."},
 {gn:"Pines", n:"Arnold's Sentinel Austrian Pine", cv:"arnoldsentinel", gr:1, z:[3,7], s:"spire", h:25, w:7, cb:0, ev:true, d:.9, leaf:0x426a32,
  sci:"Pinus nigra 'Arnold Sentinel'", note:"A full, upright column of dark needles and bold candles."},
 {gn:"Pines", n:"Frank's Columnar Austrian Pine", cv:"franksaustrian", gr:.6, z:[4,7], s:"spire", h:12, w:3, cb:0, ev:true, d:.94, leaf:0x426c34,
  sci:"Pinus nigra 'Frank'", note:"Slow, tight and narrow, with shorter needles than the species."},
 {gn:"Pines", n:"Green Tower Austrian Pine", cv:"greentower", gr:.5, z:[4,7], s:"spire", h:8, w:2, cb:0, ev:true, d:.92, leaf:0x3f6830,
  sci:"Pinus nigra 'Green Tower'", note:"A sturdy, very slim dark green tower."},
 {gn:"Pines", n:"Oregon Green Austrian Pine", cv:"oregongreen", gr:1, z:[4,7], s:"teardrop", h:18, w:15, cb:0, ev:true, d:.72, leaf:0x406c2c,
  sci:"Pinus nigra 'Oregon Green'", note:"Open and sculptural, its branches like giant green pipe cleaners with white candles."},
 {gn:"Pines", n:"Ponderosa Pine", cv:"ponderosa", gr:1, z:[4,7], s:"pyramidal", h:35, w:15, cb:0, ev:true, d:.76, leaf:0x658c42,
  sci:"Pinus ponderosa", note:"The open, long-needled pine of the West, with cinnamon bark when old."},
 {gn:"Pines", n:"Sester Select Ponderosa Pine", cv:"sesterselect", gr:1.3, z:[2,7], s:"pyramidal", h:50, w:25, cb:0, ev:true, d:.84, leaf:0x658c42,
  sci:"Pinus ponderosa 'Sester Select'", note:"Sester's own ponderosa, chosen for a fuller, more even crown."},
 {gn:"Pines", n:"Southwestern White Pine", cv:"southwestern", gr:1.4, z:[4,8], s:"pyramidal", h:50, w:30, cb:0, ev:true, d:.74, leaf:0x5e8868,
  sci:"Pinus strobiformis", note:"Soft, dark blue-green needles on a pyramid that broadens with age."},
 {gn:"Pines", n:"Columnar White Pine", cv:"columnarwhite", gr:1.25, z:[3,8], s:"columnar", h:25, w:12, cb:0, ev:true, d:.82, leaf:0x628c58,
  sci:"Pinus strobus 'Fastigiata'", note:"White pine with steeply rising branches, widening slowly into an oval."},
 {gn:"Pines", n:"Stowe Pillar White Pine", cv:"stowepillar", gr:1.25, z:[3,8], s:"columnar", h:25, w:6, cb:0, ev:true, d:.88, leaf:0x628c58,
  sci:"Pinus strobus 'Stowe Pillar'", note:"A much narrower white pine, sturdier under snow than other upright ones."},
 {gn:"Pines", n:"Dwarf White Pine", cv:"dwarfwhite", gr:.33, z:[3,8], s:"globe", h:7, w:12, cb:0, ev:true, d:.9, leaf:0x6e9676,
  sci:"Pinus strobus 'Nana'", note:"A wide, shrubby mound of soft silvery blue-green needles."},
 {gn:"Pines", n:"Weeping White Pine", cv:"weepingwhitepine", gr:1.1, z:[3,8], s:"mound", h:15, w:20, cb:0, ev:true, d:.8, leaf:0x648e62,
  sci:"Pinus strobus 'Pendula'", note:"A waterfall of long, soft needles from crooked, far-reaching arms."},
 {gn:"Pines", n:"Columnar Scotch Pine", cv:"columnarscotch", gr:.9, z:[3,7], s:"spire", h:25, w:5, cb:0, ev:true, d:.92, leaf:0x78987a,
  sci:"Pinus sylvestris 'Fastigiata'", note:"A silvery blue-green column with upright branches."},
 {gn:"Pines", n:"Dwarf Scotch Pine", cv:"dwarfscotch", gr:.35, z:[2,7], s:"globe", h:6, w:6, cb:0, ev:true, d:.92, leaf:0x6c9474,
  sci:"Pinus sylvestris 'Nana'", note:"A dense, rounded, blue-green shrub with reddish bark."},
 {gn:"Pines", n:"Aoi Japanese White Pine", cv:"aoi", gr:0.75, z:[5,7], s:"teardrop", h:15, w:8, cb:0, ev:true, d:0.9, leaf:0x74988a,
  sci:"Pinus parviflora 'Aoi'", note:"Slender and sculpted, with long-lasting straight needles in silver-blue and green."},
 {gn:"Pines", n:"Horstmann Bristlecone Pine", cv:"horstmannbristlecone", gr:0.33, z:[4,7], s:"spire", h:4, w:3, cb:0, ev:true, d:0.9, leaf:0x668f5e,
  sci:"Pinus aristata 'Horstmann'", note:"An even, upright bristlecone, its short needles flecked with white resin."},
 {gn:"Pines", n:"Al Johnson Jack Pine", cv:"aljohnson", gr:0.58, z:[2,7], s:"teardrop", h:10, w:8, cb:0, ev:true, d:0.9, leaf:0x56823a,
  sci:"Pinus banksiana 'Al Johnson'", note:"An open, rustic jack pine with silver bark and candles that look dipped in wax."},
 {gn:"Pines", n:"Uncle Fogy Jack Pine", cv:"unclefogy", gr:0.67, z:[2,7], s:"teardrop", h:12, w:8, cb:0, ev:true, d:0.9, leaf:0x56823a,
  sci:"Pinus banksiana 'Uncle Fogy'", note:"Branches bend, swoop and wander, and no two plants are alike. Found in Richfield, Minnesota."},
 {gn:"Pines", n:"Rowe Arboretum Lacebark Pine", cv:"rowearboretum", gr:1.1, z:[5,8], s:"pyramidal", h:20, w:15, cb:0, ev:true, d:0.9, leaf:0x56823a,
  sci:"Pinus bungeana 'Rowe Arboretum'", note:"A neat, compact lacebark pine. Its bark peels into patches of white, green and brown."},
 {gn:"Pines", n:"Algonquin Pillar Swiss Stone Pine", cv:"algonquinpillar", gr:1.1, z:[3,7], s:"spire", h:20, w:10, cb:0, ev:true, d:0.9, leaf:0x668f5e,
  sci:"Pinus cembra 'Algonquin Pillar'", note:"A narrow, lustrous stone pine with two-toned needles. Extremely hardy."},
 {gn:"Pines", n:"Silver Sheen Swiss Stone Pine", cv:"silversheen", gr:1.1, z:[3,7], s:"pyramidal", h:20, w:15, cb:0, ev:true, d:0.9, leaf:0x6a9280,
  sci:"Pinus cembra 'Silver Sheen'", note:"A full, open stone pine with a silvery sheen over blue-green."},
 {gn:"Pines", n:"Westerstede Swiss Stone Pine", cv:"westerstede", gr:0.67, z:[3,7], s:"teardrop", h:12, w:8, cb:0, ev:true, d:0.9, leaf:0x668f5e,
  sci:"Pinus cembra 'Westerstede'", note:"Long, luxurious needles make a small tree that looks fluffy all over."},
 {gn:"Pines", n:"Spaan's Dwarf Lodgepole Pine", cv:"spaansdwarf", gr:0.33, z:[5,8], s:"teardrop", h:4, w:3, cb:0, ev:true, d:0.9, leaf:0x446e34,
  sci:"Pinus contorta 'Spaan's Dwarf'", note:"Short needles packed on sweeping, coral-like branches."},
 {gn:"Pines", n:"Taylor's Sunburst Lodgepole Pine", cv:"taylorssunburst", gr:0.67, z:[4,8], s:"teardrop", h:12, w:8, cb:0, ev:true, d:0.9, leaf:0x648c3c,
  sci:"Pinus contorta 'Taylor's Sunburst'", note:"Golden candles erupt in spring and glow for weeks. Found high in the Colorado Rockies."},
 {gn:"Pines", n:"Burke's Red Japanese Red Pine", cv:"burkesred", gr:1.1, z:[5,7], s:"pyramidal", h:20, w:15, cb:0, ev:true, d:0.9, leaf:0x749440,
  sci:"Pinus densiflora 'Burke's Red Variegated'", note:"A dragon's-eye pine: wide creamy-yellow bands on every needle, ringing each red bud."},
 {gn:"Pines", n:"Edsal Wood Japanese Red Pine", cv:"edsalwood", gr:0.1, z:[5,7], s:"mound", h:1.5, w:3, cb:0, ev:true, d:0.9, leaf:0x6a963e,
  sci:"Pinus densiflora 'Edsal Wood'", note:"A flat, very slow cushion of bright green needles dotted with red-brown buds."},
 {gn:"Pines", n:"Globe Japanese Red Pine", cv:"globosared", gr:0.38, z:[4,7], s:"globe", h:6, w:6, cb:0, ev:true, d:0.9, leaf:0x56823a,
  sci:"Pinus densiflora 'Globosa'", note:"Many upright stems under a dense, egg-shaped dome."},
 {gn:"Pines", n:"Golden Ghost Japanese Red Pine", cv:"goldenghost", gr:1.1, z:[5,7], s:"pyramidal", h:20, w:15, cb:0, ev:true, d:0.9, leaf:0x84a044,
  sci:"Pinus densiflora 'Golden Ghost'", note:"Long, slender needles with yellow bands that shimmer in the sun, on orange-red stems."},
 {gn:"Pines", n:"Low Glow Japanese Red Pine", cv:"lowglow", gr:0.38, z:[5,7], s:"mound", h:4, w:6, cb:0, ev:true, d:0.9, leaf:0x6a963e,
  sci:"Pinus densiflora 'Low Glow'", note:"Flat-topped and low, in a bright green that holds all year."},
 {gn:"Pines", n:"Cheyenne Limber Pine", cv:"cheyenne", gr:0.67, z:[4,7], s:"teardrop", h:15, w:10, cb:0, ev:true, d:0.9, leaf:0x668f5e,
  sci:"Pinus flexilis 'Cheyenne'", note:"Light green needles with a hint of silver, on an even, drought-hardy tree."},
 {gn:"Pines", n:"Extra Blue Limber Pine", cv:"extrablue", gr:1.25, z:[4,7], s:"pyramidal", h:25, w:15, cb:0, ev:true, d:0.9, leaf:0x74988a,
  sci:"Pinus flexilis 'Extra Blue'", note:"The bluest of the full-sized limber pines, with long, slightly twisted needles."},
 {gn:"Pines", n:"Banderica Bosnian Pine", cv:"banderica", gr:0.33, z:[5,7], s:"teardrop", h:4, w:3, cb:0, ev:true, d:0.9, leaf:0x446e34,
  sci:"Pinus heldreichii (leucodermis) 'Banderica'", note:"Chubby, squat and glossy, its buds and candles touched with white resin."},
 {gn:"Pines", n:"Emerald Arrow Bosnian Pine", cv:"emeraldarrow", gr:0.75, z:[5,7], s:"teardrop", h:15, w:8, cb:0, ev:true, d:0.9, leaf:0x446e34,
  sci:"Pinus heldreichii (leucodermis) 'Emerald Arrow'", note:"Tall and trim, with rising branches and silvery bark."},
 {gn:"Pines", n:"Indigo Eyes Bosnian Pine", cv:"indigoeyes", gr:0.58, z:[5,7], s:"teardrop", h:10, w:8, cb:0, ev:true, d:0.9, leaf:0x446e34,
  sci:"Pinus heldreichii (leucodermis) 'Indigo Eyes'", note:"Bright blue cones up and down every branch, softening to brown in summer."},
 {gn:"Pines", n:"Irish Bell Bosnian Pine", cv:"irishbell", gr:0.38, z:[5,7], s:"teardrop", h:8, w:6, cb:0, ev:true, d:0.9, leaf:0x56823a,
  sci:"Pinus heldreichii (leucodermis) 'Irish Bell'", note:"A bell-shaped colony of upright, tufted branches, nearly as wide as tall."},
 {gn:"Pines", n:"Malink Bosnian Pine", cv:"malink", gr:0.67, z:[5,7], s:"teardrop", h:12, w:8, cb:0, ev:true, d:0.9, leaf:0x446e34,
  sci:"Pinus heldreichii (leucodermis) 'Malink'", note:"Very dense, uniform and lush, because it keeps its needles for years."},
 {gn:"Pines", n:"Mint Truffle Bosnian Pine", cv:"minttruffle", gr:0.67, z:[5,7], s:"teardrop", h:12, w:8, cb:0, ev:true, d:0.9, leaf:0x56823a,
  sci:"Pinus heldreichii (leucodermis) 'Mint Truffle'", note:"A dense teardrop with no bare stems showing."},
 {gn:"Pines", n:"Smidtii Bosnian Pine", cv:"smidtii", gr:0.17, z:[5,7], s:"globe", h:1.5, w:1.5, cb:0, ev:true, d:0.9, leaf:0x56823a,
  sci:"Pinus heldreichii (leucodermis) 'Smidtii'", note:"A rare, tightly congested bun that never needs pruning."},
 {gn:"Pines", n:"Joppi Jeffrey Pine", cv:"joppi", gr:0.67, z:[5,8], s:"globe", h:12, w:12, cb:0, ev:true, d:0.9, leaf:0x668f5e,
  sci:"Pinus jeffreyi 'Joppi'", note:"A rounded dwarf Jeffrey pine with full-length, six- to eight-inch needles."},
 {gn:"Pines", n:"Blue Ball Korean Pine", cv:"blueball", gr:0.12, z:[3,7], s:"globe", h:3, w:3, cb:0, ev:true, d:0.9, leaf:0x74988a,
  sci:"Pinus koraiensis 'Blue Ball'", note:"A slightly shaggy blue-green ball of Korean pine."},
 {gn:"Pines", n:"Silveray Korean Pine", cv:"silveray", gr:1.1, z:[3,8], s:"pyramidal", h:20, w:10, cb:0, ev:true, d:0.9, leaf:0x7c9c8c,
  sci:"Pinus Koraiensis 'Silveray'", note:"Green and silver needles that twist and turn on a slender tree."},
 {gn:"Pines", n:"Formal Form Bristlecone Pine", cv:"formalform", gr:0.58, z:[4,8], s:"spire", h:10, w:6, cb:0, ev:true, d:0.9, leaf:0x668f5e,
  sci:"Pinus longaeva 'Formal Form'", note:"A narrow, even bristlecone, every branch a bottlebrush."},
 {gn:"Pines", n:"Joe's Bess Bristlecone Pine", cv:"joesbess", gr:0.38, z:[4,8], s:"teardrop", h:6, w:4, cb:0, ev:true, d:0.9, leaf:0x668f5e,
  sci:"Pinus longaeva 'Joe's Bess'", note:"The most refined of bristlecones: dense tufts that hide every stem."},
 {gn:"Pines", n:"Sherwood Compacta Bristlecone Pine", cv:"sherwoodcompacta", gr:0.25, z:[4,8], s:"teardrop", h:3, w:2, cb:0, ev:true, d:0.9, leaf:0x56823a,
  sci:"Pinus longaeva 'Sherwood Compacta'", note:"A perfect, formal little cone of close green tufts."},
 {gn:"Pines", n:"Big Tuna Mugo Pine", cv:"bigtuna", gr:0.58, z:[2,7], s:"drop", h:10, w:6, cb:0, ev:true, d:0.9, leaf:0x446e34,
  sci:"Pinus mugo 'Big Tuna'", note:"A big, bushy, upright mugo, taller than wide, with showy winter buds."},
 {gn:"Pines", n:"Fin Mugo Pine", cv:"fin", gr:0.25, z:[2,7], s:"drop", h:3, w:2, cb:0, ev:true, d:0.9, leaf:0x56823a,
  sci:"Pinus mugo 'Fin'", note:"A small, sculptural column. A little fish beside Big Tuna, as Iseli puts it."},
 {gn:"Pines", n:"Jakobsen Mugo Pine", cv:"jakobsen", gr:0.38, z:[2,7], s:"mound", h:4, w:6, cb:0, ev:true, d:0.9, leaf:0x446e34,
  sci:"Pinus mugo 'Jakobsen'", note:"Dark tufts on strong, bare branches, like an old bonsai nobody had to prune."},
 {gn:"Pines", n:"Kalous Mugo Pine", cv:"kalous", gr:0.21, z:[2,8], s:"globe", h:2, w:2, cb:0, ev:true, d:0.9, leaf:0x6a963e,
  sci:"Pinus Mugo 'Kalous'", note:"Curved, bristling bright green needles on a slow, irregular bush."},
 {gn:"Pines", n:"La Cabana Mugo Pine", cv:"lacabana", gr:0.75, z:[2,7], s:"drop", h:15, w:12, cb:0, ev:true, d:0.9, leaf:0x446e34,
  sci:"Pinus mugo 'La Cabana'", note:"A sturdy, broad pyramid. Makes a low windbreak in very cold places."},
 {gn:"Pines", n:"Laarheide Mugo Pine", cv:"laarheide", gr:0.38, z:[2,7], s:"mound", h:3, w:4, cb:0, ev:true, d:0.9, leaf:0x608838,
  sci:"Pinus mugo 'Laarheide'", note:"A quiet green all summer, then luminous yellow all winter."},
 {gn:"Pines", n:"Minima Kalous Mugo Pine", cv:"minimakalous", gr:0.29, z:[2,7], s:"globe", h:3, w:3, cb:0, ev:true, d:0.9, leaf:0x446e34,
  sci:"Pinus mugo 'Minima Kalous'", note:"A stubby, dark little bun tipped with white, resinous buds."},
 {gn:"Pines", n:"Jezek Mugo Pine", cv:"jezek", gr:0.17, z:[4,7], s:"globe", h:2, w:2, cb:0, ev:true, d:0.9, leaf:0x446e34,
  sci:"Pinus mugo subsp, uncinata 'Jezek'", note:"Hedgehog: a glossy, perfectly rounded miniature that grows an inch a year."},
 {gn:"Pines", n:"Paradekissen Mugo Pine", cv:"paradekissen", gr:0.17, z:[4,7], s:"mound", h:2, w:6, cb:0, ev:true, d:0.9, leaf:0x446e34,
  sci:"Pinus mugo subsp. uncinata 'Paradekissen'", note:"A low green pillow, much wider than tall. Found in the Swiss Alps."},
 {gn:"Pines", n:"Wintersonne Mugo Pine", cv:"wintersonne", gr:0.38, z:[2,7], s:"drop", h:6, w:4, cb:0, ev:true, d:0.9, leaf:0x5e8638,
  sci:"Pinus mugo 'Wintersonne'", note:"Electric yellow through the cold months, green again in summer."},
 {gn:"Pines", n:"Wood's Pillar Mugo Pine", cv:"woodspillar", gr:0.25, z:[2,7], s:"drop", h:3, w:2, cb:0, ev:true, d:0.9, leaf:0x446e34,
  sci:"Pinus mugo 'Wood's Pillar'", note:"The slowest upright mugo: a fat, bushy little tower."},
 {gn:"Pines", n:"Helga Austrian Pine", cv:"helga", gr:0.38, z:[4,8], s:"globe", h:8, w:8, cb:0, ev:true, d:0.9, leaf:0x56823a,
  sci:"Pinus nigra 'Helga'", note:"A fluffy, rounded Austrian pine with white buds."},
 {gn:"Pines", n:"Komet Austrian Pine", cv:"komet", gr:0.75, z:[4,8], s:"spire", h:15, w:4, cb:0, ev:true, d:0.9, leaf:0x446e34,
  sci:"Pinus nigra 'Komet'", note:"Strictly rising branches, like a rocket, with tan spring candles."},
 {gn:"Pines", n:"Bergman Japanese White Pine", cv:"bergman", gr:0.58, z:[5,7], s:"globe", h:10, w:8, cb:0, ev:true, d:0.9, leaf:0x668f5e,
  sci:"Pinus parviflora 'Bergman'", note:"Long, twisted blue-green needles on a wide, irregular bush, with bright pollen cones in spring."},
 {gn:"Pines", n:"Blue Angel Japanese White Pine", cv:"blauerengel", gr:0.67, z:[5,7], s:"teardrop", h:12, w:8, cb:0, ev:true, d:0.9, leaf:0x8cb0a8,
  sci:"Pinus parviflora 'Blauer Engel'", note:"Blue Angel: one of the lightest, brightest blues of any pine."},
 {gn:"Pines", n:"Catherine Elizabeth Japanese White Pine", cv:"catherineelizabeth", gr:0.21, z:[5,7], s:"globe", h:2, w:2, cb:0, ev:true, d:0.9, leaf:0x80a48c,
  sci:"Pinus parviflora 'Catherine Elizabeth'", note:"Clumps and mounds of short, light blue-green needles."},
 {gn:"Pines", n:"Chibikko Japanese White Pine", cv:"chibikko", gr:0.21, z:[5,7], s:"mound", h:1.5, w:2, cb:0, ev:true, d:0.9, leaf:0x668f5e,
  sci:"Pinus parviflora 'Chibikko'", note:"The name means “small child” in Japanese. A bristly miniature that takes some shade."},
 {gn:"Pines", n:"Fukuzumi Japanese White Pine", cv:"fukuzumi", gr:0.67, z:[5,7], s:"mound", h:6, w:12, cb:0, ev:true, d:0.9, leaf:0x668f5e,
  sci:"Pinus parviflora 'Fukuzumi'", note:"Windswept, wide and low, with several leaning leaders."},
 {gn:"Pines", n:"Glauca Brevifolia Japanese White Pine", cv:"glaucabrevifolia", gr:1.1, z:[5,7], s:"teardrop", h:20, w:15, cb:0, ev:true, d:0.9, leaf:0x74988a,
  sci:"Pinus parviflora 'Glauca Brevifolia'", note:"An open tree with short, upcurved needles and many lasting cones."},
 {gn:"Pines", n:"Goldilocks Japanese White Pine", cv:"goldilockspine", gr:0.67, z:[5,7], s:"teardrop", h:8, w:6, cb:0, ev:true, d:0.9, leaf:0xa4ac44,
  sci:"Pinus parviflora 'Goldilocks'", note:"Soft gold laid over silver-backed green on a sweeping, artistic frame."},
 {gn:"Pines", n:"Kinpo Japanese White Pine", cv:"kinpo", gr:0.25, z:[5,7], s:"teardrop", h:3, w:2, cb:0, ev:true, d:0.9, leaf:0x668f5e,
  sci:"Pinus parviflora 'Kinpo'", note:"Small, picturesque and irregular, with brushlike needles and gray bark showing through."},
 {gn:"Pines", n:"Koru Japanese White Pine", cv:"koru", gr:0.58, z:[5,7], s:"teardrop", h:10, w:8, cb:0, ev:true, d:0.9, leaf:0x74988a,
  sci:"Pinus parviflora 'Koru'", note:"Curved needles with a silvery glow on a loose, architectural cone."},
 {gn:"Pines", n:"Ogon Janome Japanese White Pine", cv:"ogonjanome", gr:0.67, z:[5,7], s:"teardrop", h:10, w:8, cb:0, ev:true, d:0.9, leaf:0x86a050,
  sci:"Pinus parviflora 'Ogon Janome'", note:"The dragon's-eye Japanese white pine, its needles banded in yellow."},
 {gn:"Pines", n:"Tanima no Yuki Japanese White Pine", cv:"tanimanoyuki", gr:0.25, z:[5,7], s:"teardrop", h:3, w:2, cb:0, ev:true, d:0.9, leaf:0x88a860,
  sci:"Pinus parviflora 'Tanima no yuki'", note:"Snow in the Valley: curly needles splashed creamy white, with pink-tinted new growth."},
 {gn:"Pines", n:"Zigzag Japanese White Pine", cv:"zigzag", gr:0.75, z:[5,7], s:"teardrop", h:15, w:8, cb:0, ev:true, d:0.9, leaf:0x56823a,
  sci:"Pinus parviflora 'Zigzag'", note:"A narrow, meandering pine with soft, clustered green needles."},
 {gn:"Pines", n:"Pacific Blue Macedonian Pine", cv:"pacificblue", gr:1.1, z:[4,7], s:"pyramidal", h:20, w:15, cb:0, ev:true, d:0.9, leaf:0x74988a,
  sci:"Pinus peuce 'Pacific Blue'", note:"Thick, full and blue, on a cold- and wind-proof Macedonian pine."},
 {gn:"Pines", n:"Blue Dwarf Siberian Pine", cv:"bluedwarf", gr:0.38, z:[4,7], s:"mound", h:3, w:6, cb:0, ev:true, d:0.9, leaf:0x74988a,
  sci:"Pinus pumila 'Blue Dwarf'", note:"A low, twisting blue spreader from cold northeast Asia, with bright red spring cones."},
 {gn:"Pines", n:"Morel Red Pine", cv:"morel", gr:0.58, z:[3,7], s:"globe", h:10, w:10, cb:0, ev:true, d:0.9, leaf:0x6a963e,
  sci:"Pinus resinosa 'Morel'", note:"A billowy red pine bush shaped like a morel, with soft, long needles."},
 {gn:"Pines", n:"Loma Linda Southwestern White Pine", cv:"lomalinda", gr:0.21, z:[5,8], s:"teardrop", h:6, w:4, cb:0, ev:true, d:0.9, leaf:0x668f5e,
  sci:"Pinus strobiformis 'Loma Linda'", note:"Dense and fluffy, from a witch's broom found in New Mexico."},
 {gn:"Pines", n:"Angel Falls White Pine", cv:"angelfalls", gr:1.1, z:[3,8], s:"teardrop", h:12, w:8, cb:0, ev:true, d:0.9, leaf:0x56823a,
  sci:"Pinus strobus 'Angel Falls'", note:"A tall, narrow cascade of very long needles over a flowing skirt. Its size depends on the stake."},
 {gn:"Pines", n:"Blue Shag White Pine", cv:"blueshag", gr:0.38, z:[3,8], s:"globe", h:6, w:6, cb:0, ev:true, d:0.9, leaf:0x74988a,
  sci:"Pinus strobus 'Blue Shag'", note:"A reliably round, soft, blue-green mop."},
 {gn:"Pines", n:"Cortland Rose White Pine", cv:"cortlandrose", gr:0.17, z:[3,8], s:"teardrop", h:2, w:1.5, cb:0, ev:true, d:0.9, leaf:0x668f5e,
  sci:"Pinus strobus 'Cortland Rose'", note:"A slow little white pine with slightly twisted blue-green needles and clustered buds."},
 {gn:"Pines", n:"Ground Hugger White Pine", cv:"groundhugger", gr:0.5, z:[3,8], s:"mound", h:3, w:6, cb:0, ev:true, d:0.9, leaf:0x668f5e,
  sci:"Pinus strobus 'Ground Hugger'", note:"A spreading white pine that fills in as it ages and cones while young."},
 {gn:"Pines", n:"Louie White Pine", cv:"louie", gr:1.1, z:[3,8], s:"pyramidal", h:20, w:15, cb:0, ev:true, d:0.9, leaf:0xb8b03c,
  sci:"Pinus strobus 'Louie'", note:"A large, even white pine that glows yellow all year."},
 {gn:"Pines", n:"Macopin White Pine", cv:"macopin", gr:0.58, z:[3,8], s:"teardrop", h:10, w:8, cb:0, ev:true, d:0.9, leaf:0x668f5e,
  sci:"Pinus strobus 'Macopin'", note:"Loaded with cones from a young age, on a broad, irregular small tree."},
 {gn:"Pines", n:"Mini Twists White Pine", cv:"minitwists", gr:0.38, z:[3,8], s:"teardrop", h:6, w:4, cb:0, ev:true, d:0.9, leaf:0x668f5e,
  sci:"Pinus strobus 'Mini Twists'", note:"Twisted, curly needles on a small, rounded pine."},
 {gn:"Pines", n:"Niagara Falls White Pine", cv:"niagarafalls", gr:0.58, z:[3,8], s:"mound", h:6, w:10, cb:0, ev:true, d:0.9, leaf:0x668f5e,
  sci:"Pinus strobus 'Niagara Falls'", note:"A dense, wide cascade that improves on the common weeping white pine."},
 {gn:"Pines", n:"Sarah Rachel White Pine", cv:"sarahrachel", gr:0.67, z:[3,8], s:"teardrop", h:10, w:8, cb:0, ev:true, d:0.9, leaf:0x6a963e,
  sci:"Pinus strobus 'Sarah Rachel'", note:"Soft, feathery bright green needles on a dense cone."},
 {gn:"Pines", n:"Albyn Prostrata Scotch Pine", cv:"albynprostrata", gr:0.58, z:[3,7], s:"mound", h:2, w:10, cb:0, ev:true, d:0.9, leaf:0x668f5e,
  sci:"Pinus sylvestris 'Albyn Prostrata'", note:"A vigorous ground cover that mounds in the center and spills at the edges."},
 {gn:"Pines", n:"Beuvronensis Scotch Pine", cv:"beuvronensis", gr:0.58, z:[3,7], s:"globe", h:10, w:10, cb:0, ev:true, d:0.9, leaf:0x56823a,
  sci:"Pinus sylvestris 'Beuvronensis'", note:"A dense, elegant dome, wider than tall with age. Grown for more than a century."},
 {gn:"Pines", n:"Bonna Scotch Pine", cv:"bonna", gr:1.1, z:[3,7], s:"teardrop", h:25, w:15, cb:0, ev:true, d:0.9, leaf:0x74988a,
  sci:"Pinus sylvestris 'Bonna'", note:"Peeling cinnamon-red bark shows through open, silvery blue branches."},
 {gn:"Pines", n:"Glauca Nana Scotch Pine", cv:"glaucananascots", gr:0.58, z:[3,7], s:"globe", h:10, w:10, cb:0, ev:true, d:0.9, leaf:0x74988a,
  sci:"Pinus sylvestris 'Glauca Nana'", note:"A round blue bush that slowly spreads wider than tall."},
 {gn:"Pines", n:"Hillside Creeper Scotch Pine", cv:"hillsidecreeper", gr:0.58, z:[3,7], s:"mound", h:2, w:10, cb:0, ev:true, d:0.9, leaf:0x5c8a54,
  sci:"Pinus sylvestris 'Hillside Creeper'", note:"A flat mesa of layered branches, lighter green in winter."},
 {gn:"Pines", n:"Pumila Scotch Pine", cv:"pumilascots", gr:0.75, z:[3,7], s:"teardrop", h:12, w:8, cb:0, ev:true, d:0.9, leaf:0x74988a,
  sci:"Pinus sylvestris 'Pumila'", note:"A broadly rounded, upright bush with a blue cast. Good as a compact screen."},
 {gn:"Pines", n:"Trollguld Scotch Pine", cv:"trollguld", gr:0.29, z:[3,7], s:"mound", h:6, w:9, cb:0, ev:true, d:0.9, leaf:0xb8b038,
  sci:"Pinus sylvestris 'Trollguld'", note:"Intense yellow all year, on a wide, full plant."},
 {gn:"Pines", n:"Hakuho Japanese Black Pine", cv:"hakuho", gr:0.75, z:[5,8], s:"teardrop", h:12, w:8, cb:0, ev:true, d:0.9, leaf:0x56823a,
  sci:"Pinus thunbergii 'Hakuho'", note:"Rough, fissured bark from a young age and vibrant needles. Made for a windswept, trained look."},
 {gn:"Pines", n:"Zebrina Himalayan Pine", cv:"zebrina", gr:1.1, z:[5,8], s:"pyramidal", h:25, w:15, cb:0, ev:true, d:0.9, leaf:0x8ca460,
  sci:"Pinus wallichiana 'Zebrina'", note:"Very long, drooping needles with yellow bands that look bright from afar."},
 {gn:"Pines", n:"Orbit White Pine", cv:"orbit", gr:0.25, z:[4,8], s:"teardrop", h:4, w:3, cb:0, ev:true, d:0.9, leaf:0x74988a,
  sci:"Pinus × schwerinii 'Orbit'", note:"A soft, tufted blue-green ball with tan spring candles."},
 {gn:"Pines", n:"Wiethorst White Pine", cv:"wiethorst", gr:1.1, z:[4,8], s:"pyramidal", h:20, w:15, cb:0, ev:true, d:0.9, leaf:0x668f5e,
  sci:"Pinus × schwerinii 'Wiethorst'", note:"Airy, long, superfine needles in two colors, and plenty of resinous cones."},
 {gn:"Pines", n:"Sherwood Compact Mugo Pine", cv:"sherwoodmugo", gr:0.33, z:[2,8], s:"mound", h:3, w:4, cb:0, ev:true, d:0.95, leaf:0x426e30,
  sci:"Pinus mugo 'Sherwood Compact'", note:"A tidy, dark green mound that stays compact without pruning. Its tips turn gold in winter."},
 {gn:"Pines", n:"Mops Mugo Pine", cv:"mops", gr:0.33, z:[2,8], s:"globe", h:4, w:4, cb:0, ev:true, d:0.95, leaf:0x568a34,
  sci:"Pinus mugo 'Mops'", note:"A dense green ball that takes on a warm gold in winter. Very tough."},
 {gn:"Pines", n:"Valley Cushion Mugo Pine", cv:"valleycushion", gr:0.33, z:[2,8], s:"mound", h:1, w:4, cb:0, ev:true, d:0.95, leaf:0x4a7836,
  sci:"Pinus mugo 'Valley Cushion'", note:"The lowest mugo: a tight, flat cushion of very short needles, much wider than tall."},
 {gn:"Pines", n:"Hornbrookiana Austrian Pine", cv:"hornibrookiana", gr:0.4, z:[4,8], s:"mound", h:5, w:6, cb:0, ev:true, d:0.92, leaf:0x4c7832,
  sci:"Pinus nigra 'Hornibrookiana'", note:"Long, stiff Austrian pine needles on a broad, rugged bush."},
 {gn:"Pines", n:"Swiss Stone Pine", cv:"swissstone", gr:0.75, z:[3,7], s:"teardrop", h:40, w:18, cb:0, ev:true, d:0.9, leaf:0x56805a,
  sci:"Pinus cembra", note:"Narrow, dense and soft to the touch, with branches to the ground for decades. Slow and very hardy."},
 {gn:"Cedars", n:"Blue Atlas Cedar", cv:"blueatlas", gr:1.25, z:[6,9], s:"pyramidal", h:25, w:15, cb:0, ev:true, d:0.82, leaf:0x8ca096,
  sci:"Cedrus atlantica 'Glauca'", note:"A large, open pyramid of stiff, layered limbs set with tufts of silver-blue needles. Give it room."},
 {gn:"Cedars", n:"Weeping Blue Atlas Cedar", cv:"weepingatlas", gr:1.1, z:[6,9], s:"mound", h:10, w:12, cb:0, ev:true, d:0.85, leaf:0x8aa294,
  sci:"Cedrus atlantica 'Glauca Pendula'", note:"Trained arms hung with curtains of silvery blue-green needles. It goes wherever it is staked, so its size is up to you."},
 {gn:"Cedars", n:"Blue Haze Dwarf Atlas Cedar", cv:"bluehaze", gr:0.25, z:[5,9], s:"teardrop", h:5, w:6, cb:0, ev:true, d:0.9, leaf:0x889e9a,
  sci:"Cedrus atlantica 'Blue Haze'", note:"Broad, drooping layers of silver blue, stacked low to the ground."},
 {gn:"Cedars", n:"Sapphire Nymph Dwarf Atlas Cedar", cv:"sapphirenymph", gr:0.2, z:[5,9], s:"mound", h:3, w:4, cb:0, ev:true, d:0.9, leaf:0x90aca8,
  sci:"Cedrus atlantica 'Sapphire Nymph'", note:"A low, arching mound of fine blue needles with creamy white new growth. 1 to 3 inches a year."},
 {gn:"Cedars", n:"Golden Atlas Cedar", cv:"goldenatlas", gr:1.1, z:[6,9], s:"pyramidal", h:25, w:15, cb:0, ev:true, d:.82, leaf:0xb4b85c,
  sci:"Cedrus atlantica 'Aurea'", note:"A broad, heavy-limbed Atlas cedar, its blue-green needles frosted with gold on the sunny side."},
 {gn:"Cedars", n:"Deodar Cedar", cv:"deodar", gr:1.5, z:[7,9], s:"pyramidal", h:50, w:30, cb:0, ev:true, d:.82, leaf:0x6e8e72,
  sci:"Cedrus deodara", note:"Graceful tiers of nodding, blue-green branches. For warm climates and big lawns."},
 {gn:"Cedars", n:"Golden Deodar Cedar", cv:"goldendeodar", gr:1.1, z:[7,9], s:"pyramidal", h:25, w:13, cb:0, ev:true, d:.82, leaf:0xb4b44c,
  sci:"Cedrus deodara 'Aurea'", note:"Nodding tiers of soft golden needles, creamy yellow when new."},
 {gn:"Cedars", n:"Electric Blue Deodar Cedar", cv:"electricblue", gr:.75, z:[6,9], s:"pyramidal", h:15, w:10, cb:0, ev:true, d:.85, leaf:0x84a69c,
  sci:"Cedrus deodara 'Electric Blue'", note:"A smaller deodar cedar in bright powder blue."},
 {gn:"Cedars", n:"Karl Fuchs Himalayan Cedar", cv:"karlfuchs", gr:.58, z:[6,9], s:"pyramidal", h:20, w:12, cb:0, ev:true, d:.85, leaf:0x7e9e92,
  sci:"Cedrus deodara 'Karl Fuchs'", note:"Silvery-blue layers with nodding tips, from some of the hardiest deodar cedars known."},
 {gn:"Cedars", n:"Fastigiate Atlas Cedar", cv:"fastigiateatlas", gr:1.25, z:[6,9], s:"spire", h:25, w:12, cb:0, ev:true, d:0.84, leaf:0x86a494,
  sci:"Cedrus atlantica 'Fastigiata'", note:"A narrow Atlas cedar with steeply rising, blue-green branches."},
 {gn:"Cedars", n:"Green Wave Atlas Cedar", cv:"greenwave", gr:0.38, z:[6,9], s:"mound", h:4, w:8, cb:0, ev:true, d:0.84, leaf:0x6e9478,
  sci:"Cedrus atlantica 'Green Wave'", note:"Tiered, wide-spreading Atlas cedar with flat planes of foliage."},
 {gn:"Cedars", n:"Horstmann Atlas Cedar", cv:"horstmannatlas", gr:0.67, z:[6,9], s:"pyramidal", h:12, w:8, cb:0, ev:true, d:0.84, leaf:0x8cac9e,
  sci:"Cedrus atlantica 'Horstmann'", note:"A slower, smaller blue Atlas cedar for gardens without room for the big one."},
 {gn:"Cedars", n:"Silberspitz Atlas Cedar", cv:"silberspitz", gr:1.25, z:[6,9], s:"pyramidal", h:25, w:15, cb:0, ev:true, d:0.84, leaf:0x6a9078,
  sci:"Cedrus atlantica 'Silberspitz'", note:"Creamy white new tips over blue-green, turning a burnished yellow for winter."},
 {gn:"Cedars", n:"Gold Cascade Deodar Cedar", cv:"goldcascade", gr:0.58, z:[7,9], s:"mound", h:8, w:15, cb:0, ev:true, d:0.84, leaf:0xa8b448,
  sci:"Cedrus deodara 'Gold Cascade'", note:"Cascading branches, yellow on top and light green beneath."},
 {gn:"Cedars", n:"Gold Cone Deodar Cedar", cv:"goldcone", gr:1.25, z:[7,9], s:"pyramidal", h:25, w:15, cb:0, ev:true, d:0.84, leaf:0xaab450,
  sci:"Cedrus deodara 'Gold Cone'", note:"A narrower golden deodar with nodding branches, bluish green inside."},
 {gn:"Cedars", n:"Kashmir Deodar Cedar", cv:"kashmir", gr:1.25, z:[7,9], s:"pyramidal", h:25, w:15, cb:0, ev:true, d:0.84, leaf:0x749a82,
  sci:"Cedrus deodara 'Kashmir'", note:"One of the hardier deodar cedars, long-needled and gracefully arching."},
 {gn:"Cedars", n:"Prostrate Beauty Deodar Cedar", cv:"prostratebeauty", gr:0.58, z:[7,9], s:"mound", h:5, w:10, cb:0, ev:true, d:0.84, leaf:0x7ca294,
  sci:"Cedrus deodara 'Prostrate Beauty'", note:"Nearly flat when young, in soft, feathery blue. Remove the leader to keep it low."},
 {gn:"Cedars", n:"Snow Sprite Deodar Cedar", cv:"snowsprite", gr:0.58, z:[7,9], s:"pyramidal", h:10, w:7, cb:0, ev:true, d:0.84, leaf:0x9cb278,
  sci:"Cedrus deodara 'Snow Sprite'", note:"Ivory-white new growth turns creamy yellow. Glows in part shade."},
 {gn:"Cedars", n:"Blue Angel Lebanon Cedar", cv:"blueangel", gr:1.1, z:[6,9], s:"teardrop", h:25, w:15, cb:0, ev:true, d:0.84, leaf:0x88a898,
  sci:"Cedrus libani 'Blue Angel'", note:"A Lebanon cedar with open, arching limbs that weep at the tips, in powder blue."},
 {gn:"Cedars", n:"Weeping Lebanon Cedar", cv:"weepinglebanon", gr:1.25, z:[7,9], s:"teardrop", h:25, w:15, cb:0, ev:true, d:0.84, leaf:0x668c72,
  sci:"Cedrus libani 'Glauca Pendula'", note:"Long hanging branches from wide, flat limbs on a massive trunk."},
 {gn:"Cedars", n:"Stenocoma Lebanon Cedar", cv:"stenocoma", gr:1.25, z:[5,9], s:"pyramidal", h:25, w:15, cb:0, ev:true, d:0.84, leaf:0x52804c,
  sci:"Cedrus libani var. stenocoma", note:"The hardiest Lebanon cedar. Stiff, level tiers that flatten on top with age."},
 {gn:"Hemlocks", n:"Weeping Canadian Hemlock", cv:"weepinghemlock", gr:1.1, z:[4,8], s:"mound", h:6, w:8, cb:0, ev:true, d:0.92, leaf:0x4a7028,
  sci:"Tsuga canadensis 'Pendula'", note:"Boughs spill over each other from the crown to the ground. Takes more shade than most conifers."},
 {gn:"Hemlocks", n:"Canadian Hemlock", cv:"canadianhemlock", gr:1.5, z:[4,7], s:"pyramidal", h:50, w:25, cb:0, ev:true, d:.92, leaf:0x4c7636,
  sci:"Tsuga canadensis", note:"Soft, lacy and nodding. One of the few conifers for shade, and a fine hedge."},
 {gn:"Yews", n:"Hicks Yew", cv:"hicksyew", gr:.6, z:[4,7], s:"fastigiate", h:12, w:4, cb:0, ev:true, d:.95, leaf:0x35592c,
  sci:"Taxus × media 'Hicksii'", note:"A dark, upright yew for hedges in sun or shade. Foliage and seeds are poisonous to people and pets."},
 {gn:"Yews", n:"Densiformis Yew", cv:"densiformis", gr:.33, z:[4,7], s:"mound", h:4, w:6, cb:0, ev:true, d:.95, leaf:0x42682e,
  sci:"Taxus × media 'Densiformis'", note:"A dense, spreading yew for shade and foundations. Foliage is poisonous to people and pets."},
 {gn:"False cypresses", n:"Wissel's Saguaro Lawson Cypress", cv:"saguaro", gr:0.29, z:[5,8], s:"spire", h:8, w:2, cb:0, ev:true, d:0.92, leaf:0x4c7650,
  sci:"Chamaecyparis lawsoniana 'Wissel's Saguaro'", note:"Stiff, upright arms like a saguaro cactus, wrapped in tight blue-green foliage."},
 {gn:"False cypresses", n:"Chirimen Hinoki Cypress", cv:"chirimen", gr:0.33, z:[5,8], s:"teardrop", h:4, w:2, cb:0, ev:true, d:0.94, leaf:0x467838,
  sci:"Chamaecyparis obtusa 'Chirimen'", note:"A cluster of narrow, crinkled bottle-brush spires."},
 {gn:"False cypresses", n:"Weeping Alaska Cedar", cv:"pendula", gr:1.25, z:[5,8], s:"pyramidal", h:25, w:12, cb:0, ev:true, d:0.85, leaf:0x557a46,
  sci:"Cupressus nootkatensis 'Pendula'", note:"Level, swooping limbs hung with long soft curtains, and daylight between them. Grows its own leader; broadens at the base."},
 {gn:"False cypresses", n:"Jubilee Weeping Alaska Cedar", cv:"jubilee", gr:1.25, z:[5,8], s:"pyramidal", h:25, w:12, cb:0, ev:true, d:0.85, leaf:0x4a7440,
  sci:"Cupressus nootkatensis 'Jubilee'", note:"A spire with draping limbs like arms. With age, second leaders rise beside the first."},
 {gn:"False cypresses", n:"Strict Weeping Alaska Cedar", cv:"strictweeping", gr:1.25, z:[5,8], s:"pyramidal", h:25, w:6, cb:0, ev:true, d:0.85, leaf:0x527a48,
  sci:"Cupressus nootkatensis 'Strict Weeping'", note:"Narrower than Jubilee: foliage hangs close against the trunk, with the odd arching side branch."},
 {gn:"False cypresses", n:"Green Arrow Alaska Cedar", cv:"greenarrow", gr:1.25, z:[4,8], s:"columnar", h:20, w:5, cb:0, ev:true, d:0.85, leaf:0x4e7652,
  sci:"Cupressus nootkatensis 'Green Arrow'", note:"A slim, bowing spire whose limbs fall straight down the trunk, then spread in a skirt at its foot."},
 {gn:"False cypresses", n:"Van den Akker Alaska Cedar", cv:"vandenakker", gr:1.1, z:[4,8], s:"columnar", h:20, w:3, cb:0, ev:true, d:0.85, leaf:0x527c48,
  sci:"Cupressus nootkatensis 'Van den Akker'", note:"Among the narrowest conifers there are: a green curtain hung on a pole, with the odd stray arm."},
 {gn:"False cypresses", n:"Sparkling Arrow Alaska Cedar", cv:"sparklingarrow", gr:1, z:[4,8], s:"pyramidal", h:15, w:3, cb:0, ev:true, d:0.88, leaf:0x6c8254,
  sci:"Chamaecyparis nootkatensis 'Sparkling Arrow'", note:"A very narrow weeping spire, its hanging sprays splashed with creamy yellow."},
 {gn:"False cypresses", n:"Blue Alaska Cedar", cv:"bluealaska", gr:1, z:[5,8], s:"pyramidal", h:25, w:15, cb:0, ev:true, d:.85, leaf:0x58805e,
  sci:"Chamaecyparis nootkatensis 'Glauca'", note:"Wide, sweeping branches draped in fine blue-green sprays. Upright rather than weeping."},
 {gn:"False cypresses", n:"Blue Weeping Alaska Cedar", cv:"blueweepingalaska", gr:1.25, z:[5,8], s:"pyramidal", h:35, w:15, cb:0, ev:true, d:.85, leaf:0x527a5c,
  sci:"Chamaecyparis nootkatensis 'Glauca Pendula'", note:"Long swooping limbs hung with blue-green curtains. Larger and bluer than the common weeping form."},
 {gn:"False cypresses", n:"Compact Hinoki Cypress", cv:"compacthinoki", gr:.5, z:[4,8], s:"teardrop", h:10, w:4, cb:0, ev:true, d:.93, leaf:0x3c6a30,
  sci:"Chamaecyparis obtusa 'Compacta'", note:"Irregular, undulating and dark green all year. Shelter it from drying winter wind."},
 {gn:"False cypresses", n:"Wells Special Hinoki Cypress", cv:"wellsspecial", gr:1, z:[5,8], s:"teardrop", h:15, w:7, cb:0, ev:true, d:.92, leaf:0x3e7034,
  sci:"Chamaecyparis obtusa 'Wells Special'", note:"A strong, narrow, many-stemmed Hinoki with slightly arching, emerald-green branches."},
 {gn:"False cypresses", n:"Dwarf Hinoki Cypress", cv:"nanagracilis", gr:.38, z:[5,8], s:"teardrop", h:8, w:6, cb:0, ev:true, d:.94, leaf:0x3a682c,
  sci:"Chamaecyparis obtusa 'Nana Gracilis'", note:"Dark, cupped fans swirl over an irregular small tree. A staple of Japanese gardens."},
 {gn:"False cypresses", n:"Verdoni Hinoki Cypress", cv:"verdoni", gr:.38, z:[5,8], s:"teardrop", h:8, w:6, cb:0, ev:true, d:.92, leaf:0xb8b038,
  sci:"Chamaecyparis obtusa 'Verdoni'", note:"Bright yellow fans on a compact, irregular pyramid, orange and bronze in winter."},
 {gn:"False cypresses", n:"Boulevard False Cypress", cv:"boulevard", gr:.67, z:[5,8], s:"teardrop", h:12, w:8, cb:0, ev:true, d:.92, leaf:0x86a698,
  sci:"Chamaecyparis pisifera 'Boulevard'", note:"Soft, fluffy steel-blue foliage on a full cone. Bronzes in winter wind."},
 {gn:"False cypresses", n:"Cedar Rapids False Cypress", cv:"cedarrapids", gr:2, z:[4,8], s:"teardrop", h:28, w:13, cb:0, ev:true, d:.9, leaf:0x6e9a3a,
  sci:"Chamaecyparis pisifera 'Cedar Rapids'", note:"A fast, feathery, lime-green pyramid for tall screens."},
 {gn:"False cypresses", n:"Leyland Cypress", cv:"leyland", gr:3, z:[6,10], s:"teardrop", h:60, w:15, cb:0, ev:true, d:.93, leaf:0x46703c,
  sci:"Cupressocyparis × leylandii", note:"The fastest screen there is, up to 3 ft a year, and a big tree in the end."},
 {gn:"False cypresses", n:"Gold Rider Leyland Cypress", cv:"goldrider", gr:.75, z:[6,10], s:"teardrop", h:12, w:6, cb:0, ev:true, d:.93, leaf:0xbab83c,
  sci:"Cupressocyparis × leylandii 'Gold Rider'", note:"Golden all year and slow to burn, with lime green inside."},
 {gn:"False cypresses", n:"Blue Ice Arizona Cypress", cv:"blueice", gr:1.5, z:[6,9], s:"teardrop", h:15, w:6, cb:0, ev:true, d:.9, leaf:0xa6bcb0,
  sci:"Cupressus arizonica var. glabra 'Blue Ice'", note:"Clouds of icy silver-blue on a neat cone. Loves heat and dry soil."},
 {gn:"False cypresses", n:"Azurea Lawson Cypress", cv:"azurea", gr:0.75, z:[5,8], s:"spire", h:12, w:6, cb:0, ev:true, d:0.92, leaf:0x84a89c,
  sci:"Chamaecyparis lawsoniana 'Azurea'", note:"Feathery, dusty-blue sprays that all point up. Needs very good drainage."},
 {gn:"False cypresses", n:"Minima Aurea Lawson Cypress", cv:"minimaaurea", gr:0.17, z:[5,8], s:"teardrop", h:3, w:2, cb:0, ev:true, d:0.92, leaf:0xa8b03c,
  sci:"Chamaecyparis lawsoniana 'Minima Aurea'", note:"A dense little cone of upright golden sprays. Needs very good drainage."},
 {gn:"False cypresses", n:"Pearly Swirls Lawson Cypress", cv:"pearlyswirls", gr:0.29, z:[5,8], s:"teardrop", h:6, w:4, cb:0, ev:true, d:0.92, leaf:0x7a9e58,
  sci:"Chamaecyparis lawsoniana 'Pearly Swirls'", note:"Marbled in creamy white and green."},
 {gn:"False cypresses", n:"Snow Queen Lawson Cypress", cv:"snowqueen", gr:1.1, z:[5,8], s:"teardrop", h:25, w:15, cb:0, ev:true, d:0.92, leaf:0x84a894,
  sci:"Chamaecyparis lawsoniana 'Snow Queen'", note:"Large, drooping, light blue-green sprays dusted with white."},
 {gn:"False cypresses", n:"Golden Hinoki Cypress", cv:"goldenhinoki", gr:0.75, z:[5,8], s:"teardrop", h:15, w:12, cb:0, ev:true, d:0.92, leaf:0xa8b03c,
  sci:"Chamaecyparis obtusa 'Aurea'", note:"A full-sized golden Hinoki with spreading, graceful branches and red-brown bark."},
 {gn:"False cypresses", n:"Butter Ball Hinoki Cypress", cv:"butterball", gr:0.17, z:[5,8], s:"globe", h:2, w:2, cb:0, ev:true, d:0.92, leaf:0xa8b03c,
  sci:"Chamaecyparis obtusa 'Butter Ball'", note:"A neat, slow little ball with lemon-yellow tips."},
 {gn:"False cypresses", n:"Confucius Hinoki Cypress", cv:"confucius", gr:0.67, z:[5,8], s:"teardrop", h:12, w:8, cb:0, ev:true, d:0.92, leaf:0xa8b03c,
  sci:"Chamaecyparis obtusa 'Confucius'", note:"Feathery fans from lemon yellow to deep green inside. Smaller than the golden Hinoki."},
 {gn:"False cypresses", n:"Dainty Doll Hinoki Cypress", cv:"daintydoll", gr:0.33, z:[5,8], s:"globe", h:3, w:4, cb:0, ev:true, d:0.92, leaf:0x527e38,
  sci:"Chamaecyparis obtusa 'Dainty Doll'", note:"Lacy and rounded, becoming irregular and wider than tall."},
 {gn:"False cypresses", n:"Ellie B. Hinoki Cypress", cv:"ellieb", gr:0.17, z:[5,8], s:"teardrop", h:1.5, w:1, cb:0, ev:true, d:0.92, leaf:0x3e6a2c,
  sci:"Chamaecyparis obtusa 'Ellie B.'", note:"A miniature of tightly cupped, dark green fans that bronze in winter."},
 {gn:"False cypresses", n:"Fernspray Gold Hinoki Cypress", cv:"fernspraygold", gr:0.67, z:[5,8], s:"teardrop", h:12, w:8, cb:0, ev:true, d:0.92, leaf:0xa8b03c,
  sci:"Chamaecyparis obtusa 'Fernspray Gold'", note:"Arching golden branches shaped like fern fronds."},
 {gn:"False cypresses", n:"Fernleaf Hinoki Cypress", cv:"filicoidescompacta", gr:0.58, z:[5,8], s:"teardrop", h:10, w:7, cb:0, ev:true, d:0.92, leaf:0x527e38,
  sci:"Chamaecyparis obtusa 'Filicoides Compacta'", note:"Rich green branches that taper like fern fronds, on an open, upright small tree."},
 {gn:"False cypresses", n:"Gemstone Hinoki Cypress", cv:"gemstone", gr:0.17, z:[5,8], s:"teardrop", h:2, w:1.5, cb:0, ev:true, d:0.92, leaf:0x42702f,
  sci:"Chamaecyparis obtusa 'Gemstone'", note:"Tightly layered fans in light and dark green on a very slow little pyramid."},
 {gn:"False cypresses", n:"Gimborn Beauty Hinoki Cypress", cv:"gimbornbeauty", gr:0.75, z:[5,8], s:"teardrop", h:15, w:12, cb:0, ev:true, d:0.92, leaf:0x6c9478,
  sci:"Chamaecyparis obtusa 'Gimborn Beauty'", note:"Feathery blue young foliage mixed with ordinary Hinoki sprays."},
 {gn:"False cypresses", n:"Golden Nymph Hinoki Cypress", cv:"goldennymph", gr:0.25, z:[5,8], s:"teardrop", h:3, w:2, cb:0, ev:true, d:0.92, leaf:0xb4b43e,
  sci:"Chamaecyparis obtusa 'Golden Nymph'", note:"Narrow and compact, like a sculpture of sunlit clouds. Bronze tips in winter."},
 {gn:"False cypresses", n:"Goldilocks Hinoki Cypress", cv:"goldilockshinoki", gr:1.1, z:[5,8], s:"teardrop", h:20, w:15, cb:0, ev:true, d:0.92, leaf:0xa8b03c,
  sci:"Chamaecyparis obtusa 'Goldilocks'", note:"Denser and brighter than other golden Hinokis, with a strong, straight leader."},
 {gn:"False cypresses", n:"Graciosa Hinoki Cypress", cv:"graciosa", gr:0.58, z:[5,8], s:"teardrop", h:10, w:7, cb:0, ev:true, d:0.92, leaf:0x6a963e,
  sci:"Chamaecyparis obtusa 'Graciosa'", note:"Even, lacy sprays on rising branches. A looser version of the dwarf Hinoki."},
 {gn:"False cypresses", n:"Iseli Green Hinoki Cypress", cv:"iseligreen", gr:1.1, z:[5,8], s:"teardrop", h:20, w:15, cb:0, ev:true, d:0.92, leaf:0x42702f,
  sci:"Chamaecyparis obtusa 'Iseli Green'", note:"The Hinoki as a tree: spreading branches, cupped sprays and red-brown bark."},
 {gn:"False cypresses", n:"Just Dandy Hinoki Cypress", cv:"justdandy", gr:0.17, z:[5,8], s:"globe", h:1.5, w:2, cb:0, ev:true, d:0.92, leaf:0x527e38,
  sci:"Chamaecyparis obtusa 'Just Dandy'", note:"Low, rounded and finely textured, and quicker than most miniatures."},
 {gn:"False cypresses", n:"Kerdalo Hinoki Cypress", cv:"kerdalo", gr:0.38, z:[5,8], s:"mound", h:4, w:8, cb:0, ev:true, d:0.92, leaf:0xa8b03c,
  sci:"Chamaecyparis obtusa 'Kerdalo'", note:"Golden sprays on branches that spread like a bird's nest. A bright cover for a bank."},
 {gn:"False cypresses", n:"Koster Hinoki Cypress", cv:"kosteri", gr:0.38, z:[5,8], s:"teardrop", h:6, w:4, cb:0, ev:true, d:0.92, leaf:0x5a863e,
  sci:"Chamaecyparis obtusa 'Kosteri'", note:"Twisting, tiered sprays of soft green, bronzed in winter."},
 {gn:"False cypresses", n:"Little John Hinoki Cypress", cv:"littlejohn", gr:0.38, z:[5,8], s:"teardrop", h:6, w:4, cb:0, ev:true, d:0.92, leaf:0x527c34,
  sci:"Chamaecyparis obtusa 'Little John'", note:"Congested, twisting fans with longer red-stemmed shoots reaching out."},
 {gn:"False cypresses", n:"Mariesii Hinoki Cypress", cv:"mariesii", gr:0.33, z:[5,8], s:"teardrop", h:4, w:3, cb:0, ev:true, d:0.92, leaf:0x84a464,
  sci:"Chamaecyparis obtusa 'Mariesii'", note:"Lacy foliage speckled cream: white in shade, golden in sun."},
 {gn:"False cypresses", n:"Melody Hinoki Cypress", cv:"melody", gr:0.38, z:[5,8], s:"teardrop", h:6, w:4, cb:0, ev:true, d:0.92, leaf:0xbcb840,
  sci:"Chamaecyparis obtusa 'Melody'", note:"A slower, lemon-yellow sport of Graciosa. Tips bronze in winter."},
 {gn:"False cypresses", n:"Golden Dwarf Hinoki Cypress", cv:"nanalutea", gr:0.33, z:[5,8], s:"teardrop", h:4, w:3, cb:0, ev:true, d:0.92, leaf:0xa8b03c,
  sci:"Chamaecyparis obtusa 'Nana Lutea'", note:"The golden counterpart of the dwarf Hinoki."},
 {gn:"False cypresses", n:"True Dwarf Hinoki Cypress", cv:"nanahinoki", gr:0.17, z:[5,8], s:"globe", h:2, w:2, cb:0, ev:true, d:0.92, leaf:0x42702f,
  sci:"Chamaecyparis obtusa 'Nana'", note:"The true dwarf Hinoki, grown since 1867: cupped, congested fans in a dark little mound."},
 {gn:"False cypresses", n:"Reis Dwarf Hinoki Cypress", cv:"reisdwarf", gr:0.33, z:[5,8], s:"mound", h:4, w:3, cb:0, ev:true, d:0.92, leaf:0x527e38,
  sci:"Chamaecyparis obtusa 'Reis Dwarf'", note:"Long, kinky shoots fill in to form crooked, upstretched arms. Made for artistic pruning."},
 {gn:"False cypresses", n:"Spiral Hinoki Cypress", cv:"spiralis", gr:0.25, z:[5,8], s:"teardrop", h:4, w:3, cb:0, ev:true, d:0.92, leaf:0x42702f,
  sci:"Chamaecyparis obtusa 'Spiralis'", note:"Dense foliage on spiraling branches: a narrow living sculpture."},
 {gn:"False cypresses", n:"Sunlight Lace Hinoki Cypress", cv:"sunlightlace", gr:0.75, z:[5,8], s:"teardrop", h:15, w:12, cb:0, ev:true, d:0.92, leaf:0xbcc04c,
  sci:"Chamaecyparis obtusa 'Sunlight Lace'", note:"Airy, lemon-yellow lace. Brightest in full sun with late shade."},
 {gn:"False cypresses", n:"Sunny Swirl Hinoki Cypress", cv:"sunnyswirl", gr:0.38, z:[5,8], s:"teardrop", h:8, w:6, cb:0, ev:true, d:0.92, leaf:0xb0b03c,
  sci:"Chamaecyparis obtusa 'Sunny Swirl'", note:"Coarse, twisting golden threads on mahogany-red stems, with odd cockscomb tips."},
 {gn:"False cypresses", n:"Thoweil Hinoki Cypress", cv:"thoweil", gr:0.38, z:[5,8], s:"spire", h:6, w:2, cb:0, ev:true, d:0.92, leaf:0x42702f,
  sci:"Chamaecyparis obtusa 'Thoweil'", note:"Slow, narrow and naturally sculpted in deep green."},
 {gn:"False cypresses", n:"Angel Hair False Cypress", cv:"angelhair", gr:0.38, z:[4,8], s:"globe", h:6, w:6, cb:0, ev:true, d:0.92, leaf:0x6a963e,
  sci:"Chamaecyparis pisifera 'Angel Hair'", note:"The finest threadleaf of all, light and airy."},
 {gn:"False cypresses", n:"Blue Moon False Cypress", cv:"bluemoon", gr:0.33, z:[4,8], s:"globe", h:4, w:4, cb:0, ev:true, d:0.92, leaf:0x88aa9c,
  sci:"Chamaecyparis pisifera 'Blue Moon'", note:"A tight steel-blue ball of soft young needles that hardly needs shearing."},
 {gn:"False cypresses", n:"Cream Ball False Cypress", cv:"creamball", gr:0.38, z:[4,8], s:"globe", h:6, w:6, cb:0, ev:true, d:0.92, leaf:0xb4bc70,
  sci:"Chamaecyparis pisifera 'Cream Ball'", note:"Rich cream all over, with blond tips on bluish needles."},
 {gn:"False cypresses", n:"Cumulus False Cypress", cv:"cumulus", gr:0.17, z:[4,8], s:"globe", h:1.5, w:1.5, cb:0, ev:true, d:0.92, leaf:0x62906e,
  sci:"Chamaecyparis pisifera 'Cumulus'", note:"Airy, bluish puffs that stay under two feet without pruning."},
 {gn:"False cypresses", n:"Curly Tops False Cypress", cv:"curlytops", gr:0.58, z:[5,8], s:"teardrop", h:10, w:8, cb:0, ev:true, d:0.92, leaf:0x8cae9e,
  sci:"Chamaecyparis pisifera 'Curly Tops'", note:"Silvery-blue foliage with curled, twisted tips. A rounder Boulevard."},
 {gn:"False cypresses", n:"Threadleaf False Cypress", cv:"filifera", gr:0.67, z:[4,8], s:"globe", h:12, w:12, cb:0, ev:true, d:0.92, leaf:0x527e38,
  sci:"Chamaecyparis pisifera 'Filifera'", note:"Long green threads on hanging stems: an irregular mound that builds into a broad pyramid."},
 {gn:"False cypresses", n:"Gold Spangles False Cypress", cv:"goldspangles", gr:0.75, z:[4,8], s:"teardrop", h:12, w:8, cb:0, ev:true, d:0.92, leaf:0xa8b03c,
  sci:"Chamaecyparis pisifera 'Gold Spangles'", note:"Yellow threads and open sprays mixed together on a vigorous, informal cone."},
 {gn:"False cypresses", n:"Golden Mop False Cypress", cv:"goldenmop", gr:0.38, z:[4,8], s:"globe", h:8, w:8, cb:0, ev:true, d:0.92, leaf:0xa8b03c,
  sci:"Chamaecyparis pisifera 'Golden Mop'", note:"The classic golden threadleaf mound, bright all year."},
 {gn:"False cypresses", n:"Golden Pin Cushion False Cypress", cv:"goldenpincushion", gr:0.17, z:[4,8], s:"globe", h:1.5, w:1.5, cb:0, ev:true, d:0.92, leaf:0xa8b03c,
  sci:"Chamaecyparis pisifera 'Golden Pin Cushion'", note:"A dense, mossy golden cushion for troughs and rock gardens."},
 {gn:"False cypresses", n:"Tsukumo False Cypress", cv:"tsukumo", gr:0.17, z:[4,8], s:"globe", h:1.5, w:1.5, cb:0, ev:true, d:0.92, leaf:0x527e38,
  sci:"Chamaecyparis pisifera 'Tsukumo'", note:"A mossy green bun, like a rounded stone."},
 {gn:"False cypresses", n:"Heather Bun White Cedar", cv:"heatherbun", gr:0.38, z:[4,8], s:"globe", h:8, w:8, cb:0, ev:true, d:0.92, leaf:0x62906a,
  sci:"Chamaecyparis thyoides 'Heather Bun'", note:"Feathery green in summer and plum purple all winter. Takes wet soil."},
 {gn:"False cypresses", n:"Top Point White Cedar", cv:"toppoint", gr:0.33, z:[5,8], s:"spire", h:6, w:2, cb:0, ev:true, d:0.92, leaf:0x5e8a66,
  sci:"Chamaecyparis thyoides 'Top Point'", note:"A narrow little spire in muted green, purple in winter."},
 {gn:"Arborvitae", n:"Techny Arborvitae", cv:"techny", gr:1, z:[2,7], s:"teardrop", h:18, w:10, cb:0, ev:true, d:.95, leaf:0x3a6428,
  sci:"Thuja occidentalis 'Techny'", note:"Broad, dense pyramid of flat, bright-green sprays that stay green in winter. Hardy to zone 3."},
 {gn:"Arborvitae", n:"Emerald Green Arborvitae", cv:"emerald", gr:0.7, z:[3,7], s:"spire", h:14, w:4, cb:0, ev:true, d:.95, leaf:0x3f6e2c,
  sci:"Thuja occidentalis 'Smaragd'", note:"Narrow, formal column for hedges and screens. Slim year-round shadow."},
 {gn:"Junipers", n:"Spartan Juniper", cv:"spartan", gr:1.2, z:[4,9], s:"spire", h:18, w:5, cb:0, ev:true, d:.95, leaf:0x3a5c36,
  sci:"Juniperus chinensis 'Spartan'", note:"Narrow columnar evergreen. Thin but solid shadow, year round. Rated zone 4, marginal in 4a."},
 {gn:"Junipers", n:"Moonglow Juniper", cv:"moonglow", z:[3,7], s:"teardrop", h:20, w:10, cb:0, ev:true, d:.92, leaf:0x7a929a,
  sci:"Juniperus scopulorum 'Moonglow'", note:"Broad pyramidal blue-green evergreen. Dense year-round shade in a compact footprint."},
 {gn:"Arborvitae", n:"Holmstrup Arborvitae", cv:"holmstrup", s:"spire", h:8, w:3, cb:0, ev:true, d:.95, leaf:0x447a2e,
  sci:"Thuja occidentalis 'Holmstrup'", note:"A compact, bright green column with tightly layered foliage. Slow and tidy."},
 {gn:"Arborvitae", n:"North Pole Arborvitae", cv:"northpole", s:"spire", h:12, w:4, cb:0, ev:true, d:.95, leaf:0x2f5a28,
  sci:"Thuja occidentalis 'Art Boe'", note:"Narrow, dark green column from Faribault, Minnesota. Resists winter burn."},
 {gn:"Arborvitae", n:"Pyramidal Arborvitae", cv:"pyramidalis", s:"spire", h:18, w:4, cb:0, ev:true, d:.93, leaf:0x447a2e,
  sci:"Thuja occidentalis 'Pyramidalis'", note:"Fast, narrow cone of soft bright green. Needs little trimming."},
 {gn:"Arborvitae", n:"Rushmore Arborvitae", cv:"rushmore", s:"spire", h:25, w:6, cb:0, ev:true, d:.95, leaf:0x2a5226,
  sci:"Thuja occidentalis 'Rushmore'", note:"Dense, deep green and upright: a tall hedge or screen that shrugs off wind and winter burn."},
 {gn:"Arborvitae", n:"Technito Arborvitae", cv:"technito", s:"teardrop", h:6, w:6, cb:0, ev:true, d:.96, leaf:0x2f5a28,
  sci:"Thuja occidentalis 'Bailjohn'", note:"A smaller, denser Techny that keeps its dark green through winter and needs less pruning."},
 {gn:"Junipers", n:"Medora Juniper", cv:"medora", s:"spire", h:11, w:3, cb:0, ev:true, d:.95, leaf:0x5a7a78,
  sci:"Juniperus scopulorum 'Medora'", note:"North Dakota selection. A slender blue-green column, slow growing, good as a specimen."},
 {gn:"Junipers", n:"Skyrocket Juniper", cv:"skyrocket", s:"spire", h:15, w:3, cb:0, ev:true, d:.95, leaf:0x66808a,
  sci:"Juniperus scopulorum 'Skyrocket'", note:"About the narrowest juniper there is: a silvery-blue rocket for screens and accents."},
 {gn:"Junipers", n:"Blue Arrow Juniper", cv:"bluearrow", gr:1, z:[3,9], s:"spire", h:15, w:2, cb:0, ev:true, d:.95, leaf:0x7c9c86,
  sci:"Juniperus scopulorum 'Blue Arrow'", note:"A slim blue-green exclamation point, tighter than Skyrocket."},
 {gn:"Junipers", n:"Wichita Blue Juniper", cv:"wichitablue", gr:.9, z:[3,7], s:"teardrop", h:18, w:6, cb:0, ev:true, d:.92, leaf:0x8eac9e,
  sci:"Juniperus scopulorum 'Wichita Blue'", note:"A bright silver-blue pyramid that holds its color all year."},
 {gn:"Junipers", n:"Blue Point Juniper", cv:"bluepoint", gr:.75, z:[4,9], s:"teardrop", h:10, w:4, cb:0, ev:true, d:.95, leaf:0x648a6c,
  sci:"Juniperus chinensis 'Blue Point'", note:"A dense blue-green teardrop that needs little shearing."},
 {gn:"Junipers", n:"Fairview Juniper", cv:"fairview", gr:.75, z:[3,9], s:"teardrop", h:15, w:6, cb:0, ev:true, d:.93, leaf:0x5c8a46,
  sci:"Juniperus chinensis 'Fairview'", note:"A narrow, bright green cone with soft, mostly juvenile foliage."},
 {gn:"Junipers", n:"Taylor Juniper", cv:"taylor", gr:1.5, z:[3,9], s:"spire", h:20, w:3, cb:0, ev:true, d:.95, leaf:0x4a7444,
  sci:"Juniperus virginiana 'Taylor'", note:"A green column from Taylor, Nebraska: the prairie's answer to Italian cypress. Bronzes in winter."},
 {gn:"Junipers", n:"Angelica Blue Juniper", cv:"angelicablue", gr:.5, z:[3,9], s:"mound", h:3, w:6, cb:0, ev:true, d:.92, leaf:0x92b0a8,
  sci:"Juniperus chinensis 'Angelica Blue'", note:"A wide-spreading juniper in powder blue, winter included."},
 {gn:"Junipers", n:"Old Gold Juniper", cv:"oldgold", gr:.4, z:[4,9], s:"mound", h:3, w:5, cb:0, ev:true, d:.92, leaf:0xb0ac3c,
  sci:"Juniperus chinensis 'Old Gold'", note:"Arching branches tipped in bronze-gold, brightest in summer."},
 {gn:"Junipers", n:"Gold Pfitzer Juniper", cv:"goldpfitzer", gr:.6, z:[4,9], s:"mound", h:6, w:9, cb:0, ev:true, d:.9, leaf:0xa0aa3c,
  sci:"Juniperus chinensis 'Pfitzeriana Aurea'", note:"A big, tough spreader with yellow tips over bright green."},
 {gn:"Junipers", n:"Blue Pfitzer Juniper", cv:"bluepfitzer", gr:.75, z:[4,9], s:"mound", h:6, w:12, cb:0, ev:true, d:.9, leaf:0x78988a,
  sci:"Juniperus chinensis 'Pfitzeriana Glauca'", note:"A wide fountain of silvery blue for banks, barriers and large foundations."},
 {gn:"Junipers", n:"Sea Spray Juniper", cv:"seaspray", gr:.5, z:[3,9], s:"mound", h:1.5, w:5, cb:0, ev:true, d:.93, leaf:0x5e8a6a,
  sci:"Juniperus chinensis 'Sea Spray'", note:"A low, soft-looking spreader in blue-green. Takes salt, heat, cold and city air."},
 {gn:"Junipers", n:"Gold Coast Juniper", cv:"goldcoast", gr:.35, z:[4,9], s:"mound", h:3, w:4, cb:0, ev:true, d:.93, leaf:0xbab840,
  sci:"Juniperus × pfitzeriana 'Aurea Improved'", note:"Lacy, arching and chrome yellow at the tips, deeper in the cold."},
 {gn:"Junipers", n:"Blue Star Juniper", cv:"bluestar", gr:.25, z:[4,8], s:"mound", h:2, w:3, cb:0, ev:true, d:.94, leaf:0x8eacac,
  sci:"Juniperus squamata 'Blue Star'", note:"A low cushion of starry, silver-blue needles."},
 {gn:"Junipers", n:"Bar Harbor Juniper", cv:"barharbor", gr:.5, z:[3,9], s:"mound", h:1, w:6, cb:0, ev:true, d:.92, leaf:0x5a8466,
  sci:"Juniperus horizontalis 'Bar Harbor'", note:"A flat carpet from the Maine coast for slopes, salt and poor soil. Plum purple in winter."},
 {gn:"Junipers", n:"Blue Chip Juniper", cv:"bluechip", gr:.5, z:[3,9], s:"mound", h:1, w:5, cb:0, ev:true, d:.92, leaf:0x7c9e94,
  sci:"Juniperus horizontalis 'Blue Chip'", note:"A wide silver-blue ground cover with a hint of purple in winter."},
 {gn:"Junipers", n:"Hughes Juniper", cv:"hughes", gr:.6, z:[3,9], s:"mound", h:1, w:8, cb:0, ev:true, d:.92, leaf:0x84a296,
  sci:"Juniperus horizontalis 'Hughes'", note:"A fine-textured, silvery-blue ground cover that spills well over walls."},
 {gn:"Junipers", n:"Andorra Compact Juniper", cv:"andorra", gr:.4, z:[3,9], s:"mound", h:2, w:5, cb:0, ev:true, d:.93, leaf:0x62906c,
  sci:"Juniperus horizontalis 'Plumosa Compacta'", note:"A low, feathery mound, bluish green in summer and bronze-plum in winter."},
 {gn:"Junipers", n:"Prince of Wales Juniper", cv:"princeofwales", gr:.5, z:[3,9], s:"mound", h:.7, w:7, cb:0, ev:true, d:.92, leaf:0x58904a,
  sci:"Juniperus horizontalis 'Prince of Wales'", note:"A dense, ground-hugging mat of bright green, tinged purple in winter."},
 {gn:"Junipers", n:"Blue Rug Juniper", cv:"bluerug", gr:.6, z:[3,9], s:"mound", h:.5, w:7, cb:0, ev:true, d:.92, leaf:0x8aa8a0,
  sci:"Juniperus horizontalis 'Wiltonii'", note:"Six inches tall and silver-blue, trailing over whatever is in its way."},
 {gn:"Junipers", n:"Dwarf Japanese Garden Juniper", cv:"japanesegarden", gr:.33, z:[5,9], s:"mound", h:.5, w:4, cb:0, ev:true, d:.93, leaf:0x6c9a66,
  sci:"Juniperus procumbens 'Nana'", note:"A slow, mossy carpet that pours over rocks and walls."},
 {gn:"Junipers", n:"Calgary Carpet Juniper", cv:"calgarycarpet", gr:.5, z:[3,7], s:"mound", h:.8, w:10, cb:0, ev:true, d:.92, leaf:0x58883e,
  sci:"Juniperus sabina 'Monna'", note:"A very wide, soft green ground cover. Tough in cold, heat and drought."},
 {gn:"Junipers", n:"Berkshire Sparkler Juniper", cv:"berkshiresparkler", gr:0.29, z:[3,9], s:"mound", h:2, w:6, cb:0, ev:true, d:0.92, leaf:0x4e7c4c,
  sci:"Juniperus communis 'Berkshire Sparkler'", note:"Dark green needles flash white undersides, and turn plum purple in winter."},
 {gn:"Junipers", n:"Daub's Frosted Juniper", cv:"daubsfrosted", gr:0.38, z:[4,9], s:"mound", h:2, w:8, cb:0, ev:true, d:0.92, leaf:0x76987c,
  sci:"Juniperus chinensis 'Daub's Frosted'", note:"New growth in bright gold over bluish green, on a low, wide juniper."},
 {gn:"Junipers", n:"Shimpaku Juniper", cv:"shimpaku", gr:0.38, z:[4,9], s:"mound", h:3, w:6, cb:0, ev:true, d:0.92, leaf:0x527e38,
  sci:"Juniperus chinensis 'Shimpaku'", note:"A vase of fountain-like branches, loved for bonsai."},
 {gn:"Junipers", n:"Hollywood Juniper", cv:"hollywood", gr:1.1, z:[4,9], s:"teardrop", h:20, w:15, cb:0, ev:true, d:0.92, leaf:0x447432,
  sci:"Juniperus chinensis 'Torulosa'", note:"A living sculpture: branches twist outward and spiral up like flames."},
 {gn:"Junipers", n:"Trautman Juniper", cv:"trautman", gr:0.75, z:[4,9], s:"spire", h:15, w:4, cb:0, ev:true, d:0.92, leaf:0x7a9a84,
  sci:"Juniperus chinensis 'Trautman'", note:"A bluish gray-green spire, offered as a hardy stand-in for Italian cypress."},
 {gn:"Junipers", n:"Green Carpet Juniper", cv:"greencarpet", gr:0.38, z:[3,9], s:"mound", h:0.5, w:6, cb:0, ev:true, d:0.92, leaf:0x6a963e,
  sci:"Juniperus communis 'Green Carpet'", note:"A slow, dense mat in bright green. Six inches tall and very hardy."},
 {gn:"Junipers", n:"Miniature Juniper", cv:"miniature", gr:0.29, z:[4,9], s:"spire", h:3, w:1.5, cb:0, ev:true, d:0.92, leaf:0x62906e,
  sci:"Juniperus communis 'Miniature'", note:"A little bluish-green pencil, tougher than the popular Compressa."},
 {gn:"Junipers", n:"Compressa Juniper", cv:"compressa", gr:0.25, z:[4,8], s:"spire", h:3, w:1, cb:0, ev:true, d:0.96, leaf:0x5c8a5c,
  sci:"Juniperus communis 'Compressa'", note:"The pencil point juniper: a tight little candle of blue-green needles that never outgrows a rock garden."},
 {gn:"Junipers", n:"All Gold Shore Juniper", cv:"allgold", gr:0.38, z:[6,9], s:"mound", h:1, w:8, cb:0, ev:true, d:0.92, leaf:0xc4bc3c,
  sci:"Juniperus conferta 'All Gold'", note:"A blazing yellow shore juniper that covers ground quickly. Light bronze in winter."},
 {gn:"Junipers", n:"Silver Mist Shore Juniper", cv:"silvermist", gr:0.58, z:[6,9], s:"mound", h:2, w:10, cb:0, ev:true, d:0.92, leaf:0x80a494,
  sci:"Juniperus conferta 'Silver Mist'", note:"Thick and low, its blue-green needles striped with silver. Takes salt and sandy soil."},
 {gn:"Junipers", n:"Glomerata Juniper", cv:"glomerata", gr:0.17, z:[3,9], s:"mound", h:1, w:3, cb:0, ev:true, d:0.92, leaf:0x628f4c,
  sci:"Juniperus horizontalis 'Glomerata'", note:"A small, dense, tufted ground cover, purple in winter."},
 {gn:"Junipers", n:"Limeglow Juniper", cv:"limeglow", gr:0.33, z:[3,9], s:"mound", h:2, w:4, cb:0, ev:true, d:0.92, leaf:0xa8b83c,
  sci:"Juniperus horizontalis 'Limeglow'", note:"Electric chartreuse plumes in a low vase, warmed with bronze in winter."},
 {gn:"Junipers", n:"Mother Lode Juniper", cv:"motherlode", gr:0.33, z:[3,9], s:"mound", h:0.5, w:4, cb:0, ev:true, d:0.92, leaf:0xc0b83c,
  sci:"Juniperus horizontalis 'Mother Lode'", note:"Flat as a rug and bright gold, with plum undertones in winter. Found at Iseli in 1982."},
 {gn:"Junipers", n:"Pancake Juniper", cv:"pancake", gr:0.33, z:[3,9], s:"mound", h:0.5, w:4, cb:0, ev:true, d:0.92, leaf:0x86a890,
  sci:"Juniperus horizontalis 'Pancake'", note:"About four inches high, feathery and gray-blue, rooting as it goes."},
 {gn:"Junipers", n:"Blue Tears Juniper", cv:"bluetears", gr:1, z:[3,9], s:"pyramidal", h:25, w:15, cb:0, ev:true, d:0.92, leaf:0x9cb69c,
  sci:"Juniperus scopulorum 'Blue Tears'", note:"Icy-blue foliage hangs from an upright Rocky Mountain juniper collected in Colorado."},
 {gn:"Junipers", n:"Woodward Juniper", cv:"woodward", gr:1.1, z:[3,9], s:"spire", h:20, w:3, cb:0, ev:true, d:0.92, leaf:0x5e8a64,
  sci:"Juniperus scopulorum 'Woodward'", note:"Very narrow, with a single leader that needs no pruning or tying."},
 {gn:"Junipers", n:"Blue Carpet Juniper", cv:"bluecarpet", gr:0.67, z:[3,8], s:"mound", h:3, w:12, cb:0, ev:true, d:0.92, leaf:0x84a8a0,
  sci:"Juniperus squamata 'Blue Carpet'", note:"Sharp silver-blue needles on a wide, low spread. Takes dry banks."},
 {gn:"Junipers", n:"Holger Juniper", cv:"holger", gr:0.38, z:[4,8], s:"mound", h:4, w:8, cb:0, ev:true, d:0.92, leaf:0x7ca48c,
  sci:"Juniperus squamata 'Holger'", note:"Creamy-yellow new growth over bluish needles, on wide arching branches."},
 {gn:"Junipers", n:"Golden Joy Juniper", cv:"goldenjoy", gr:0.38, z:[4,9], s:"mound", h:3, w:6, cb:0, ev:true, d:0.92, leaf:0xa8b03c,
  sci:"Juniperus × pfitzeriana 'Golden Joy'", note:"A compact spreader that stays bright yellow all year."},
 {gn:"Junipers", n:"Sea Green Juniper", cv:"seagreen", gr:0.67, z:[4,9], s:"mound", h:6, w:12, cb:0, ev:true, d:0.92, leaf:0x4e7e3c,
  sci:"Juniperus × pfitzeriana 'Sea Green'", note:"A rich green fountain of arching branches."},
 {gn:"Junipers", n:"Star Power Juniper", cv:"starpower", gr:1.1, z:[3,9], s:"spire", h:20, w:10, cb:0, ev:true, d:0.92, leaf:0x62906e,
  sci:"Juniperus 'J.N. Select Blue'", note:"Starry, blue-green needles on a fast, dense, broad column. A good screen."},
 {gn:"Junipers", n:"Mint Julep Juniper", cv:"mintjulep", gr:0.5, z:[4,9], s:"mound", h:5, w:7, cb:0, ev:true, d:0.92, leaf:0x5c8c40,
  sci:"Juniperus chinensis 'Monlep'", note:"A mint-green fountain of arching branches, and one of the most widely sold junipers."},
 {gn:"Junipers", n:"Gold Cone Juniper", cv:"goldconejuniper", gr:0.5, z:[4,8], s:"spire", h:5, w:2, cb:0, ev:true, d:0.95, leaf:0x9cac3c,
  sci:"Juniperus communis 'Gold Cone'", note:"A narrow golden column, brightest in spring and yellow-green by late summer."},
 {gn:"Junipers", n:"Hetz Columnar Juniper", cv:"hetzcolumnar", gr:0.75, z:[4,9], s:"teardrop", h:15, w:6, cb:0, ev:true, d:0.94, leaf:0x527e3c,
  sci:"Juniperus chinensis 'Hetzii Columnaris'", note:"Bright green and narrow, heavy with blue-green berries. A common tall hedge."},
 {gn:"Junipers", n:"Broadmoor Juniper", cv:"broadmoor", gr:0.5, z:[3,7], s:"mound", h:2, w:8, cb:0, ev:true, d:0.92, leaf:0x5e8c54,
  sci:"Juniperus sabina 'Broadmoor'", note:"Soft green sprays in low layers that slowly build up in the middle."},
 {gn:"Junipers", n:"Buffalo Juniper", cv:"buffalo", gr:0.6, z:[3,7], s:"mound", h:1, w:7, cb:0, ev:true, d:0.92, leaf:0x5a923c,
  sci:"Juniperus sabina 'Buffalo'", note:"A feathery ground cover that stays bright green all winter."},
 {gn:"Junipers", n:"Blue Pacific Shore Juniper", cv:"bluepacific", gr:0.6, z:[5,9], s:"mound", h:1, w:8, cb:0, ev:true, d:0.92, leaf:0x5a8e6c,
  sci:"Juniperus conferta 'Blue Pacific'", note:"Trailing blue-green mats for hot, sandy or salty spots. The least cold-hardy of the common ground covers."},
 {gn:"Junipers", n:"Grey Owl Juniper", cv:"greyowl", gr:0.6, z:[3,9], s:"mound", h:3, w:6, cb:0, ev:true, d:0.9, leaf:0x8ca89a,
  sci:"Juniperus virginiana 'Grey Owl'", note:"Smoky, silver-gray plumes on low, wide, arching branches."},
 {gn:"Junipers", n:"Gold Lace Juniper", cv:"goldlace", gr:0.4, z:[4,9], s:"mound", h:2, w:5, cb:0, ev:true, d:0.92, leaf:0xa8b038,
  sci:"Juniperus × pfitzeriana 'Gold Lace'", note:"Arching sprays in a strong gold that lasts all year."},
 {gn:"Junipers", n:"Icee Blue Juniper", cv:"iceeblue", gr:0.6, z:[3,9], s:"mound", h:0.33, w:7, cb:0, ev:true, d:0.92, leaf:0x88aca2,
  sci:"Juniperus horizontalis 'Monber'", note:"A flat, steel-blue mat only four inches high that drapes over stones and walls."},
 {gn:"Junipers", n:"Green Sargent Juniper", cv:"greensargent", gr:0.5, z:[4,9], s:"mound", h:1.5, w:8, cb:0, ev:true, d:0.93, leaf:0x54884a,
  sci:"Juniperus chinensis var. sargentii 'Viridis'", note:"An even, dense, grass-green mat. Resists juniper blight better than most."},
 {gn:"Junipers", n:"Blueberry Delight Juniper", cv:"blueberrydelight", gr:.4, z:[2,6], s:"mound", h:2, w:10, cb:0, ev:true, d:.92, leaf:0x56805c,
  sci:"Juniperus communis var. depressa 'AmiDak'", note:"NDSU's wide, low common juniper: dark green needles banded in silver-blue, and heavy crops of blue berries where a male plant is near."},
 {gn:"Junipers", n:"Copper Delight Juniper", cv:"copperdelight", gr:.35, z:[2,6], s:"mound", h:1.25, w:5, cb:0, ev:true, d:.92, leaf:0x6a9448,
  sci:"Juniperus communis var. depressa 'ReeDak'", note:"NDSU's low juniper: light green in summer, then coppery bronze from late fall through winter."},
 {gn:"Arborvitae", n:"Jantar Amber Gold Arborvitae", cv:"jantar", gr:0.7, z:[3,8], s:"spire", h:15, w:3.5, cb:0, ev:true, d:.95, leaf:0xb9b03c,
  sci:"Thuja occidentalis 'Jantar'", note:"A narrow column the shape of Emerald Green in bright golden yellow, turning amber in winter."},
 {gn:"Arborvitae", n:"Brandon Arborvitae", cv:"brandon", gr:.75, z:[3,7], s:"teardrop", h:15, w:8, cb:0, ev:true, d:.95, leaf:0x467830,
  sci:"Thuja occidentalis 'Brandon'", note:"A narrow, hardy prairie arborvitae for hedges and screens."},
 {gn:"Arborvitae", n:"Dark Green American Arborvitae", cv:"nigra", gr:.6, z:[3,7], s:"teardrop", h:20, w:6, cb:0, ev:true, d:.95, leaf:0x386628,
  sci:"Thuja occidentalis 'Nigra'", note:"A dense cone that stays dark green through cold winters."},
 {gn:"Arborvitae", n:"Skybound Arborvitae", cv:"skybound", gr:.75, z:[3,7], s:"spire", h:16, w:4, cb:0, ev:true, d:.95, leaf:0x3e722c,
  sci:"Thuja occidentalis 'Skybound'", note:"A tight, dark green column that resists winter burn."},
 {gn:"Arborvitae", n:"Private Jet Arborvitae", cv:"privatejet", gr:1.5, z:[3,7], s:"spire", h:18, w:4.5, cb:0, ev:true, d:.95, leaf:0x4a8232,
  sci:"Thuja occidentalis 'King of Brabant'", note:"A fast, narrow screen with frilly bright green foliage."},
 {gn:"Arborvitae", n:"Little Giant Dwarf Arborvitae", cv:"littlegiant", gr:.3, z:[3,7], s:"globe", h:4, w:4, cb:0, ev:true, d:.96, leaf:0x427a2e,
  sci:"Thuja occidentalis 'Little Giant'", note:"A soft, rich green ball that keeps its shape without shearing."},
 {gn:"Arborvitae", n:"Siena Sunset Arborvitae", cv:"sienasunset", gr:.25, z:[3,7], s:"globe", h:2, w:2, cb:0, ev:true, d:.95, leaf:0xc8b030,
  sci:"Thuja occidentalis 'Anniek'", note:"A little golden ball that flushes red-orange in the cold."},
 {gn:"Arborvitae", n:"Amber Glow Arborvitae", cv:"amberglow", gr:0.2, z:[4,8], s:"globe", h:2, w:2, cb:0, ev:true, d:0.95, leaf:0xd0a830,
  sci:"Thuja occidentalis 'Amber Glow'", note:"A small golden ball with lacy sprays that deepen to amber-orange in the cold. Holds up in full sun."},
 {gn:"Arborvitae", n:"Fairy Lights Arborvitae", cv:"fairylights", gr:.7, z:[3,7], s:"spire", h:12, w:3, cb:0, ev:true, d:.94, leaf:0x5c8c38,
  sci:"Thuja occidentalis 'Fairy Lights'", note:"Slender and green, with creamy white tips on the new growth."},
 {gn:"Arborvitae", n:"Green Giant Arborvitae", cv:"greengiant", gr:3, z:[5,8], s:"teardrop", h:50, w:16, cb:0, ev:true, d:.95, leaf:0x427030,
  sci:"Thuja plicata × standishii 'Green Giant'", note:"The fast screening giant, 3 ft or more a year, green to the ground."},
 {gn:"Arborvitae", n:"Virginian Arborvitae", cv:"virginian", gr:2, z:[5,8], s:"teardrop", h:15, w:7, cb:0, ev:true, d:.95, leaf:0x3e6e2e,
  sci:"Thuja plicata × standishii 'Virginian'", note:"A shorter, narrower sport of Green Giant that needs no pruning."},
 {gn:"Arborvitae", n:"Western Red Cedar", cv:"westernred", gr:2.5, z:[5,8], s:"teardrop", h:60, w:20, cb:0, ev:true, d:.92, leaf:0x467636,
  sci:"Thuja plicata", note:"The Northwest's towering arborvitae, with glossy, drooping sprays and cinnamon bark."},
 {gn:"Arborvitae", n:"Excelsa Western Red Cedar", cv:"excelsa", gr:2, z:[5,8], s:"teardrop", h:40, w:15, cb:0, ev:true, d:.95, leaf:0x427432,
  sci:"Thuja plicata 'Excelsa'", note:"A fast, dense, glossy western red cedar for tall screens."},
 {gn:"Arborvitae", n:"Virescens Western Red Cedar", cv:"virescens", gr:1.25, z:[5,8], s:"teardrop", h:25, w:12, cb:0, ev:true, d:.95, leaf:0x447c2e,
  sci:"Thuja plicata 'Virescens'", note:"A narrow, bright green western red cedar for hedges."},
 {gn:"Arborvitae", n:"Whipcord Western Red Cedar", cv:"whipcord", gr:0.33, z:[5,8], s:"globe", h:4, w:4, cb:0, ev:true, d:0.85, leaf:0x5e8a3a,
  sci:"Thuja plicata 'Whipcord'", note:"A firework of long, glossy green cords, often taken for an ornamental grass. Bronze in winter."}
];
/* Deciduous first, then evergreen; genera in the order they appear above. */
function presetGroups(){
  const out = [];
  for(const [label, ev] of [["Deciduous", false], ["Evergreen", true]]){
    const genera = [];
    for(const p of PRESETS){
      if(p.ev !== ev) continue;
      let g = genera.find(x=>x.name===p.gn);
      if(!g){ g = {name:p.gn, items:[]}; genera.push(g); }
      g.items.push(p);
    }
    out.push({label, genera});
  }
  return out;
}

/* ============================================================ polygon helpers */
function rectPoly(w,h){ return [{x:-w/2,y:-h/2},{x:w/2,y:-h/2},{x:w/2,y:h/2},{x:-w/2,y:h/2}]; }
function bbox(p){
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  for(const q of p){ if(q.x<x0)x0=q.x; if(q.x>x1)x1=q.x; if(q.y<y0)y0=q.y; if(q.y>y1)y1=q.y; }
  return {x0,y0,x1,y1,w:x1-x0,h:y1-y0,cx:(x0+x1)/2,cy:(y0+y1)/2};
}
function polyArea(p){
  let a = 0;
  for(let i=0,j=p.length-1;i<p.length;j=i++) a += (p[j].x+p[i].x)*(p[j].y-p[i].y);
  return Math.abs(a/2);
}
function polyPerimeter(p){
  let s = 0;
  for(let i=0,j=p.length-1;i<p.length;j=i++) s += Math.hypot(p[i].x-p[j].x, p[i].y-p[j].y);
  return s;
}
function polyCentroid(p){
  let a=0, cx=0, cy=0;
  for(let i=0,j=p.length-1;i<p.length;j=i++){
    const f = p[j].x*p[i].y - p[i].x*p[j].y;
    a += f; cx += (p[j].x+p[i].x)*f; cy += (p[j].y+p[i].y)*f;
  }
  if(Math.abs(a) < 1e-9){ const b = bbox(p); return {x:b.cx, y:b.cy}; }
  return {x:cx/(3*a), y:cy/(3*a)};
}
function pointInPoly(p, x, y){
  let inside = false;
  for(let i=0,j=p.length-1;i<p.length;j=i++){
    const xi=p[i].x, yi=p[i].y, xj=p[j].x, yj=p[j].y;
    if((yi>y) !== (yj>y) && x < (xj-xi)*(y-yi)/(yj-yi) + xi) inside = !inside;
  }
  return inside;
}
function distToSeg(px,py,ax,ay,bx,by){
  const dx=bx-ax, dy=by-ay, L=dx*dx+dy*dy;
  const t = L ? clamp(((px-ax)*dx + (py-ay)*dy)/L, 0, 1) : 0;
  return {d:Math.hypot(px-(ax+dx*t), py-(ay+dy*t)), t};
}
function scalePolyTo(poly, w, h){
  const b = bbox(poly);
  const sx = b.w > .001 ? w/b.w : 1, sy = b.h > .001 ? h/b.h : 1;
  for(const q of poly){ q.x = (q.x-b.cx)*sx; q.y = (q.y-b.cy)*sy; }
}
function rot2(px, py, a){
  const c = Math.cos(a), s = Math.sin(a);
  return {x: px*c - py*s, y: px*s + py*c};
}
/* an object's outline in yard coordinates */
function worldPoly(o){
  const a = (o.rot||0)*DEG;
  return (o.poly||[]).map(q=>{ const r = rot2(q.x, q.y, a); return {x:o.x+r.x, y:o.y+r.y}; });
}

/* ============================================================ fence styles */
const FENCE_STYLES = {
  picket:  {label:"Aluminum picket", dens:.50, color:0x14161a, metal:.65, rough:.42, kind:"picket"},
  privacy: {label:"Wood privacy",    dens:.95, color:0x8a6b47, metal:0,   rough:.9,  kind:"panel"},
  board:   {label:"Board on board",  dens:.88, color:0x9a7b55, metal:0,   rough:.88, kind:"picket"},
  rail:    {label:"Split rail",      dens:.18, color:0x7a6248, metal:0,   rough:.95, kind:"rail"},
  chain:   {label:"Chain link",      dens:.14, color:0x9aa2ab, metal:.8,  rough:.5,  kind:"mesh"},
  hedge:   {label:"Clipped hedge",   dens:.90, color:0x3c6b2f, metal:0,   rough:1,   kind:"hedge"}
};
const PAVING = {
  driveway:{name:"Driveway",w:14,h:32,color:0x41464c,wire:0x9caec2},
  sidewalk:{name:"Sidewalk",w:4,h:24,color:0xb7b9b2,wire:0xd9ddd2}
};

/* ============================================================ state */
let uid = 1;
const nid = () => uid++;
let sceneVer = 0;

const PRESET_BY_NAME = new Map(PRESETS.map(p=>[p.n, p]));
const GENERA = new Set(PRESETS.map(p=>p.gn));
/* A library tree goes by its name, and one of the person's own by its `k`. */
const treeKey = p=>p.k ?? p.n;
const keyOfTree = o=>o.mine || o.look || o.name;
function fromPreset(key, x, y){
  return presetTree(treeEntryFor(key) || PRESETS[0], nid(), x, y);
}
function presetTree(d, id, x = 0, y = 0){
  /* `look` is the library tree it is drawn as, whatever it is called later */
  const o = {id, type:"tree", name:d.n, look:d.look ?? d.n, x, y, shape:d.s, height:d.h, spread:d.w,
          evergreen:d.ev, density:d.d, note:d.note, leaf:d.leaf, fall:d.fall};
  if(d.k) o.mine = d.k;
  if(d.tint) o.tint = {...d.tint};
  if(d.train) o.train = JSON.parse(JSON.stringify(d.train));
  if(d.bloom) o.bloom = d.bloom;
  if(d.leaf2 != null) o.leaf2 = d.leaf2;
  if(d.fruit) o.fruit = d.fruit;
  if(d.cb != null) o.crownBase = d.cb;
  if(d.clump) o.clump = true;
  if(d.cv) o.cv = d.cv;
  return o;
}
/* When a preset flowers, as days of the year in this yard: {from, to}, or null. */
function bloomDays(p){
  const t = presetTree(p, 1), orn = SPECIES[speciesFor(t)]?.ornaments?.find(o=>o.bloom);
  if(!orn) return null;
  if(orn.md) return {from:mdDay(orn.md[0]), to:mdDay(orn.md[1]), orn};
  const out = mdDay(leafDates(t).out);
  return {from:out + orn.from, to:out + orn.to, orn};
}
/* a library tree's pictures go by its name; one of the person's own changes with its record */
function pictureKey(p){
  if(!p.rec) return p.n;
  const {t, n, sp, z, gr, ...drawn} = p.rec;
  return JSON.stringify(drawn);
}
/* Draws a preset from its model, grown up, and in flower if it has a show to put on.
   scripts/tree-pictures.mjs stores these small; a quick look draws one large. */
function presetPicture(p, size){
  const t = presetTree(p, 1), orn = p.bloom && p.gn !== "Maples" && bloomDays(p)?.orn;   // a maple is known by its leaves, not its flowers
  const at = orn && !orn.md ? orn.from + (orn.to - orn.from)*.4 : 60;
  const md = orn?.md ? new Date((mdDay(orn.md[0]) + (mdDay(orn.md[1]) - mdDay(orn.md[0]))*.4)*86400000).toISOString().slice(5, 10) : undefined;
  return treeThumb(pictureKey(p), t, {bare:at < 0, season:{grow:clamp(at/16, 0, 1), fall:0, drop:0, day:at, md, sinceDrop:-99},
    crownBase:crownBaseFt(t)/Math.max(1, t.height), profile:(SHAPES[t.shape] || SHAPES.round).r}, size);
}
/* The same tree in the middle of a month, or in fall color for month "fall", as it would stand in this yard. */
function presetInMonth(p, m, size){
  const t = presetTree(p, 1);
  return onMonth(m, t, ()=>treeThumb(pictureKey(p)+"|"+m+"|"+S.leafOut+"|"+S.leafDrop, t, {bare:!t.evergreen && !leafOn(t), season:seasonNow(t),
    crownBase:crownBaseFt(t)/Math.max(1, t.height), profile:(SHAPES[t.shape] || SHAPES.round).r}, size));
}
/* Runs `make` with the plan's date set to the middle of month `m`, counted as
   the seasons fall in the north; "fall" is ten days before tree `t` (or the
   yard, without one) drops its leaves, when its color is at its best. */
function onMonth(m, t, make){
  const date = S.date, leaf = S.leafSeason, md = m === "fall" ? mdShift(leafDates(t).drop, -10) : String(m).padStart(2, "0")+"-15";
  S.date = date.slice(0, 5)+(S.lat < 0 ? String((+md.slice(0, 2) + 5)%12 + 1).padStart(2, "0")+"-"+String(Math.min(28, +md.slice(3))).padStart(2, "0") : md); S.leafSeason = true;
  try{ return make(); } finally { S.date = date; S.leafSeason = leaf; }
}
/* The planting bed in the starting yard: tall at the back, low along the front. */
function starterPlanting(x, y){
  const rows = [
    ["karl-foerster", [-6,1.6],[-4.3,2],[5.5,1.8]], ["hydrangea-little-lime", [.5,1.2]],
    ["russian-sage-denim-n-lace", [-2.5,1.4],[3.3,1.6]], ["coneflower-magnus", [-5.2,-.3],[-3.8,-.5],[-4.5,.6]],
    ["rudbeckia-goldsturm", [2.2,-.4],[3.6,-.2],[5,.1]], ["catmint-walkers-low", [-7,-1.2],[-1.5,-1.6],[6.6,-1.4]],
    ["salvia-may-night", [0,-1.4],[1.2,-1.8],[-.2,-2.6]], ["sedum-autumn-joy", [7.6,.6],[-8,.4]],
    ["creeping-thyme", [-3.5,-2.8],[2.8,-3],[4.6,-2.4]], ["daylily-stella", [-6,-2.2],[8.2,-.6]]
  ];
  const plants = [];
  for(const [k, ...at] of rows) for(const [px, py] of at) plants.push({id:nid(), k, x:px, y:py});
  return {id:nid(), type:"planting", name:"Perennial border", x, y, rot:0, poly:starterOutline(20, 8), smooth:true, mulch:"bark", fill:.35, plants};
}
/* What a species carries beyond its crown: borrowed foliage (`lk`), a flower
   form and season (`bk`, `bw` in days after leaf-out), bark (`bark`) and a
   multi-stem habit (`clump`). */
function isoToday(){
  const d = new Date();
  return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
}
/* The settings every plan starts from; a loaded file fills in the rest. */
function baseState(){
  return {
    lat:46.8772, lon:-96.7898, tz:-6, autoDST:true,
    place:"Fargo, ND", tzMode:"zone", tzZone:"America/Chicago",
    date: isoToday(), minutes: 13*60,
    north:0, grid:5, snap:true, showGrid:true, simple:false, gridFrame:null,
    plantView:"plants", plantLabels:true, customPlants:[], customTrees:[],
    yard:{w:120, h:90},
    boundary: rectPoly(120, 90),
    boundaryLabels:[], boundaryImage:null, boundaryImageDraft:null,
    fence:{on:true, style:"picket", height:5, density:.5, sides:[true,true,true,true]},
    slope:{on:false, lines:[], pins:[]},
    aerial:{on:false, bright:.35, over:0},
    heat:false, leafSeason:true, fullSun:6,
    leafOut:"04-21", leafDrop:"10-12", mugoShape:1,
    objects:[],
    sel:null
  };
}
/* Upright mugo pines were pyramids and spires; they now grow as teardrops. Done once per plan. */
function mugoTeardrops(plan){
  for(const o of plan.objects || []){
    if(o.type !== "tree" || !["pyramidal","columnar","teardrop","spire"].includes(o.shape)) continue;
    if(PRESETS.some(p=>p.s === "drop" && (p.cv === o.cv || p.n === (o.look ?? o.name)))) o.shape = "drop";
  }
  plan.mugoShape = 1;
}
/* Trees drawn before looks were kept go by the name they have now. Done as a plan is read, so a later rename changes only the name. */
function keepLooks(objects){
  for(const o of objects || []) if(o.type === "tree" && typeof o.look !== "string") o.look = String(o.name ?? "");
}
/* The yard that opens first: a real Fargo lot, planted this year. */
function freshState(){
  const d = JSON.parse(JSON.stringify(DEFAULT_PLAN));
  /* bed plants keep their saved ids, so number everything else after them */
  uid = Math.max(uid, ...d.objects.flatMap(o=>(o.plants || []).map(p=>p.id + 1)).filter(Number.isFinite));
  for(const o of d.objects){
    o.id = nid();
    if(o.type === "tree" && o.planted != null) o.planted = +String(o.planted).slice(0,4);
  }
  if(!d.mugoShape) mugoTeardrops(d);
  keepLooks(d.objects);
  return Object.assign(baseState(), d, {date:isoToday(), sel:null});
}
let S = freshState();
setCustomPlants(S.customPlants);

/* Rendering preferences belong to this browser, not to the plan file. */
const PREFS_KEY = "yard-shade-studio:render";
const QUALITY = {
  /* pixel ratio cap, ambient occlusion, shadow map, AO at half resolution */
  performance:{dpr:1,   ao:false, shadow:2048, half:true},
  balanced:   {dpr:1.5, ao:true,  shadow:4096, half:true},
  quality:    {dpr:2,   ao:true,  shadow:4096, half:false}
};
const prefs = Object.assign({sky:"hdri", quality:"balanced", treeDetail:"standard", exposure:1, stage:"diorama"}, (()=>{
  try{ return JSON.parse(localStorage.getItem(PREFS_KEY) || "{}"); }catch{ return {}; }
})());
function savePrefs(){ try{ localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); }catch{ /* private mode */ } }
/* ---------- display units: the plan is always stored in feet ---------- */
const metric = ()=>prefs.units === "metric";
const LK = ()=>metric() ? .3048 : 1;           // feet → display length
const lu = ()=>metric() ? "m" : "ft";
const rnd = (v, dp)=>{ const k = 10**dp; return Math.round(v*k)/k; };
/* a length as a bare number in display units */
function dl(ft, dp){ return rnd(ft*LK(), dp ?? (metric() || Math.abs(ft) < 2 ? 1 : 0)); }
/* a length with its unit: "12 ft" / "3.7 m" */
function uL(ft, dp){ return dl(ft, dp) + " " + lu(); }
/* short form for tight spots: 12′ / 3.7 m */
function uS(ft, dp){ return metric() ? dl(ft, dp ?? 1) + " m" : dl(ft, dp ?? 1) + "′"; }
function uArea(sqft){ return metric() ? Math.round(sqft*.092903).toLocaleString() + " m²" : Math.round(sqft).toLocaleString() + " sq ft"; }
/* display-unit input value → feet */
const fromDl = v=>v/LK();
const dstep = s=>metric() ? .1 : s;
/* a length for an input box: tenths of a metre, or feet as stored */
const dli = ft=>metric() ? rnd(ft*.3048, 1) : rnd(ft, 2);
let tool = "select";
let nodeEdit = false;

const isPoly = o => !!(o && o.poly);
const isPaved = o => !!(o && Object.hasOwn(PAVING,o.type));
const isOutlineType = o => o.type === "structure" || o.type === "deck" || o.type === "planting" || isPaved(o);
/* fences are open runs of posts, not closed outlines */
const isOpenPath = o => o?.type === "fence";
const isPlanting = o => !!(o && o.type === "planting");
/* raised beds and planting beds both get sun-hour readings */
const isBed = o => !!(o && (o.type === "bed" || o.type === "planting"));
/* the rectangle, in a bed's own axes, that its sun readings are sampled over */
function bedFrame(o){
  if(o.type !== "planting") return {cx:0, cy:0, w:o.w, h:o.h, outline:null};
  const outline = bedOutline(o), b = bbox(outline);
  return {cx:b.cx, cy:b.cy, w:Math.max(.5, b.w), h:Math.max(.5, b.h), outline};
}
/* a planting bed's drawn edge (curved if smoothed) in yard coordinates */
function outlineWorld(o){ return isPlanting(o) ? worldPoly({...o, poly:bedOutline(o)}) : worldPoly(o); }
function ensureFenceSides(){
  const n = S.boundary.length;
  if(!Array.isArray(S.fence.sides)) S.fence.sides = [];
  while(S.fence.sides.length < n) S.fence.sides.push(true);
  if(S.fence.sides.length > n) S.fence.sides.length = n;
  /* Optional span per side, in feet from the side's first corner: {a, b}, or
     null for the whole side. */
  if(!Array.isArray(S.fence.spans)) S.fence.spans = [];
  while(S.fence.spans.length < n) S.fence.spans.push(null);
  S.fence.spans.length = n;
  if(!Array.isArray(S.boundaryLabels)) S.boundaryLabels = [];
  while(S.boundaryLabels.length < n) S.boundaryLabels.push("");
  S.boundaryLabels.length = n;
  return S.fence.sides;
}
function insertBoundaryCorner(k, point){
  ensureFenceSides();
  if(S.gridFrame?.edgeIndex != null && S.gridFrame.edgeIndex > k) S.gridFrame.edgeIndex++;
  S.boundary.splice(k+1, 0, point);
  S.boundaryLabels.splice(k+1, 0, S.boundaryLabels[k]);
  S.fence.sides.splice(k+1, 0, S.fence.sides[k]);
  /* the split side's partial run no longer means the same thing */
  S.fence.spans[k] = null;
  S.fence.spans.splice(k+1, 0, null);
}
/* take one corner (or fence post) out of the selected outline */
function removeNode(k){
  const o = selected();
  if(!isPoly(o) || !o.poly[k]) return;
  if(S.locked || o.locked){ lockedHint(!S.locked); return; }
  const open = isOpenPath(o);
  if(o.poly.length <= (open ? 2 : 3)){ toast(open ? "A fence needs at least 2 posts." : "An outline needs at least 3 corners."); return; }
  if(o.type === "boundary") removeBoundaryCorner(k);
  else o.poly.splice(k, 1);
  activeNode = null; panelFor = null;
  if(o.type === "boundary") afterBoundaryChange(true);
  else { queueRebuild(o); scheduleCompute(); }
  drawPanel(); updateSelection(); drawList(); markDirty();
}
function removeBoundaryCorner(k){
  ensureFenceSides();
  if(S.gridFrame?.edgeIndex != null){
    const i = S.gridFrame.edgeIndex;
    S.gridFrame.edgeIndex = k === i || k === (i+1)%S.boundary.length ? null : i > k ? i-1 : i;
  }
  S.boundary.splice(k, 1);
  S.boundaryLabels.splice(k, 1);
  S.fence.sides.splice(k, 1);
  S.fence.spans.splice(k, 1);
  if(k > 0) S.fence.spans[k-1] = null;
}
/* edge i runs from boundary[i] to boundary[i+1] */
function boundaryEdges(){
  const p = S.boundary, c = polyCentroid(p), out = [];
  for(let i=0;i<p.length;i++){
    const A = p[i], B = p[(i+1)%p.length];
    const len = Math.hypot(B.x-A.x, B.y-A.y);
    let nx = (B.y-A.y), ny = -(B.x-A.x);
    const L = Math.hypot(nx,ny) || 1;
    nx /= L; ny /= L;
    const mx = (A.x+B.x)/2, my = (A.y+B.y)/2;
    if(nx*(mx-c.x) + ny*(my-c.y) < 0){ nx = -nx; ny = -ny; }
    const bear = vecBearing(nx, ny);
    const direction = compassName(bear);
    out.push({i, A, B, len, mx, my, nx, ny, bear, direction,
              name:S.boundaryLabels?.[i] || direction});
  }
  return out;
}
/* The fenced stretch of each side: the whole side, or the part between its
   span's two distances (measured from the side's first corner). */
function fenceSpanOf(e){
  const sp = ensureFenceSides() && S.fence.spans[e.i];
  const a = sp ? clamp(sp.a, 0, e.len) : 0, b = sp ? clamp(sp.b, a, e.len) : e.len;
  return {a, b};
}
function fenceSegments(){
  const sides = ensureFenceSides(), out = [];
  for(const e of boundaryEdges()){
    if(!sides[e.i] || e.len < .3) continue;
    const {a, b} = fenceSpanOf(e);
    if(b - a < .3) continue;
    const ux = (e.B.x-e.A.x)/e.len, uy = (e.B.y-e.A.y)/e.len;
    const A = {x:e.A.x+ux*a, y:e.A.y+uy*a}, B = {x:e.A.x+ux*b, y:e.A.y+uy*b};
    out.push({...e, A, B, len:b-a, mx:(A.x+B.x)/2, my:(A.y+B.y)/2, partial: a > .05 || b < e.len-.05});
  }
  return out;
}
function yardBounds(){ return bbox(S.boundary); }
function yardSpan(){ const b = yardBounds(); return Math.max(b.w, b.h); }
function gridFrame(){
  return S.gridFrame || {angle:0, origin:{x:0,y:0}};
}
function gridToWorld(p){
  const f = gridFrame(), q = rot2(p.x,p.y,f.angle*DEG);
  return {x:q.x+f.origin.x,y:q.y+f.origin.y};
}
function worldToGrid(p){
  const f = gridFrame();
  return rot2(p.x-f.origin.x,p.y-f.origin.y,-f.angle*DEG);
}
function gridBounds(){ return bbox(S.boundary.map(worldToGrid)); }
function alignGridToSide(k, axis){
  const e = boundaryEdges()[k];
  if(!e || e.len < .01 || !["x","y"].includes(axis)){
    toast("Choose a nonzero property side and its grid axis."); return;
  }
  pushHist();
  const angle = Math.atan2(e.B.y-e.A.y,e.B.x-e.A.x)/DEG - (axis === "y" ? 90 : 0);
  S.gridFrame = {edgeIndex:k, axis, angle:((angle+90)%180+180)%180-90,
                 origin:{x:e.mx,y:e.my}, modified:false};
  S.showGrid = true;
  $("showgrid").checked = true;
  buildGrid(); panelFor = "init"; drawPanel(); markDirty(); pushHist();
  setView("vplan",true);
  toast("Grid squared to "+e.name+". Geometry, distances and true north are unchanged.");
}
function resetGridReference(){
  pushHist(); S.gridFrame = null; buildGrid(); panelFor = "init"; drawPanel();
  markDirty(); pushHist(); setView("vplan",true);
}

/* ============================================================ solar position */
function nthSunday(y, month, from){
  for(let d=from; d<from+7; d++) if(new Date(Date.UTC(y, month, d)).getUTCDay()===0) return d;
  return from;
}
/* Offset (hours) in an IANA zone at local noon on a date, via Intl. Handles
   each zone's own daylight-saving rules, north or south of the equator. */
const zoneOffsetCache = new Map();
function zoneOffsetHours(zone, date){
  const key = zone+"|"+date;
  if(zoneOffsetCache.has(key)) return zoneOffsetCache.get(key);
  const fmt = new Intl.DateTimeFormat("en-US", {timeZone:zone, hourCycle:"h23", year:"numeric",
    month:"2-digit", day:"2-digit", hour:"2-digit", minute:"2-digit"});
  const at = ms=>{
    const p = fmt.formatToParts(new Date(ms)), g = t=>+p.find(x=>x.type===t).value;
    return (Date.UTC(g("year"), g("month")-1, g("day"), g("hour"), g("minute")) - ms)/3600000;
  };
  const [Y,M,D] = date.split("-").map(Number);
  const noon = Date.UTC(Y, M-1, D, 12);
  const off = at(noon - at(noon)*3600000);
  zoneOffsetCache.set(key, off);
  return off;
}
function zoneIsValid(zone){
  try{ new Intl.DateTimeFormat("en-US", {timeZone:zone}); return true; }catch{ return false; }
}
function tzOffset(){
  if(S.tzMode === "zone" && S.tzZone && zoneIsValid(S.tzZone)) return zoneOffsetHours(S.tzZone, S.date);
  if(!S.autoDST) return S.tz;
  const [Y,M,D] = S.date.split("-").map(Number);
  const start = Date.UTC(Y,2,nthSunday(Y,2,8)), end = Date.UTC(Y,10,nthSunday(Y,10,1));
  const t = Date.UTC(Y,M-1,D);
  return (t>=start && t<end) ? S.tz+1 : S.tz;
}
function solarPos(minutes){
  const [Y,M,D] = S.date.split("-").map(Number);
  const off = tzOffset();
  const ms = Date.UTC(Y, M-1, D) + (minutes - off*60)*60000;
  const jd = ms/86400000 + 2440587.5, T = (jd - 2451545)/36525;
  const L0 = (280.46646 + T*(36000.76983 + 0.0003032*T)) % 360;
  const Mx = 357.52911 + T*(35999.05029 - 0.0001537*T);
  const e  = 0.016708634 - T*(0.000042037 + 0.0000001267*T);
  const C  = Math.sin(Mx*DEG)*(1.914602 - T*(0.004817 + 0.000014*T))
           + Math.sin(2*Mx*DEG)*(0.019993 - 0.000101*T) + Math.sin(3*Mx*DEG)*0.000289;
  const om = 125.04 - 1934.136*T;
  const lam = L0 + C - 0.00569 - 0.00478*Math.sin(om*DEG);
  const eps0 = 23 + (26 + (21.448 - T*(46.815 + T*(0.00059 - T*0.001813)))/60)/60;
  const eps = eps0 + 0.00256*Math.cos(om*DEG);
  const decl = Math.asin(Math.sin(eps*DEG)*Math.sin(lam*DEG));
  const y = Math.pow(Math.tan(eps*DEG/2),2);
  const eot = 4/DEG*( y*Math.sin(2*L0*DEG) - 2*e*Math.sin(Mx*DEG)
            + 4*e*y*Math.sin(Mx*DEG)*Math.cos(2*L0*DEG)
            - 0.5*y*y*Math.sin(4*L0*DEG) - 1.25*e*e*Math.sin(2*Mx*DEG) );
  const tst = (minutes + eot + 4*S.lon - 60*off + 1440) % 1440;
  const ha = (tst/4 - 180)*DEG, lat = S.lat*DEG;
  const cosZ = Math.sin(lat)*Math.sin(decl) + Math.cos(lat)*Math.cos(decl)*Math.cos(ha);
  const el = 90 - Math.acos(clamp(cosZ,-1,1))/DEG;
  let az = Math.atan2(Math.sin(ha), Math.cos(ha)*Math.sin(lat) - Math.tan(decl)*Math.cos(lat))/DEG + 180;
  return {el, az:(az+360)%360};
}
let edgeCache = {key:null, val:null};
function dayEdges(){
  const key = [S.date,S.lat,S.lon,S.tz,S.autoDST,S.tzMode,S.tzZone].join("|");
  if(edgeCache.key === key) return edgeCache.val;
  const HZ = -0.833;
  let rise=null, set=null, peak=-90, prev=solarPos(0).el;
  for(let m=1; m<=1440; m++){
    const el = solarPos(m).el;
    if(el > peak) peak = el;
    if(prev<HZ && el>=HZ && rise===null) rise = m-1 + (HZ-prev)/(el-prev);
    if(prev>=HZ && el<HZ && rise!==null && set===null) set = m-1 + (prev-HZ)/(prev-el);
    prev = el;
  }
  /* Polar day and polar night have no sunrise; treat them honestly rather than
     inventing a 6 AM – 8 PM day. */
  let polar = null;
  if(rise === null){
    if(peak >= HZ){ rise = 0; set = 1440; polar = "day"; }
    else{ rise = set = 720; polar = "night"; }
  } else if(set === null) set = 1440;
  let noon = rise, best = -99;
  for(let m=Math.floor(rise); m<=Math.ceil(set); m+=2){ const el = solarPos(m).el; if(el > best){ best = el; noon = m; } }
  const val = {rise, set, peak, polar, noon};
  edgeCache = {key, val};
  return val;
}
function fmtTime(m){
  m = ((Math.round(m)%1440)+1440)%1440;
  let h = Math.floor(m/60); const mm = String(m%60).padStart(2,"0");
  const ap = h<12 ? "AM" : "PM";
  h = h%12; if(h===0) h = 12;
  return h+":"+mm+" "+ap;
}
function compassName(az){
  const n = ["N","NNE","NE","ENE","E","ESE","SE","SSE","S","SSW","SW","WSW","W","WNW","NW","NNW"];
  return n[Math.round((((az%360)+360)%360)/22.5)%16];
}
function vecBearing(vx, vy){ return ((Math.atan2(vx, -vy)/DEG + S.north)%360+360)%360; }
/* Leaf-out and leaf-drop dates are northern-hemisphere; south of the equator
   the same season falls six months later. */
function seasonMD(){
  if(S.lat >= 0) return S.date.slice(5);
  const [Y,M,D] = S.date.split("-").map(Number);
  const d = new Date(Date.UTC(Y, M-1+6, Math.min(D, 28)));
  return String(d.getUTCMonth()+1).padStart(2,"0")+"-"+String(d.getUTCDate()).padStart(2,"0");
}
/* Each species keeps its own leaf season around the plan's leaf-out and
   leaf-drop dates: buckeyes leaf out a week early and are bare by
   mid-September, Kentucky coffeetree is two weeks late and drops early. */
function mdShift(md, days){
  if(!days) return md;
  const d = new Date(Date.UTC(2001, +md.slice(0,2)-1, +md.slice(3)+days));
  return String(d.getUTCMonth()+1).padStart(2,"0")+"-"+String(d.getUTCDate()).padStart(2,"0");
}
const leafDateCache = new Map();
function leafDates(t){
  if(!t) return {out:S.leafOut, drop:S.leafDrop};
  const k = (t.look || t.name)+"|"+(t.cv || "")+"|"+!!t.evergreen+"|"+t.shape+"|"+S.leafOut+"|"+S.leafDrop;
  let d = leafDateCache.get(k);
  if(!d){
    const ph = phenology(speciesFor(t));
    d = {out:mdShift(S.leafOut, ph.out), drop:mdShift(S.leafDrop, ph.drop)};
    if(leafDateCache.size > 400) leafDateCache.clear();
    leafDateCache.set(k, d);
  }
  return d;
}
function leafOn(t){
  if(!S.leafSeason) return true;
  const md = seasonMD(), {out, drop} = leafDates(t);
  return md >= out && md <= drop;
}
/* Which deciduous trees are in leaf; a change means rebuilding them. */
function leafKey(){
  if(!S.leafSeason) return "on";
  return S.objects.filter(o=>o.type === "tree" && !o.evergreen).map(o=>leafOn(o) ? 1 : 0).join("");
}
const mdDay = md=>{ const [m,d] = md.split("-").map(Number); return Date.UTC(2001, m-1, d)/86400000; };
/* 0 → 1 over the three weeks before leaf drop. Visual only: the shade maths
   keeps full density until the leaves are off. */
function fallAmount(t){
  if(!S.leafSeason || !leafOn(t)) return 0;
  const left = mdDay(leafDates(t).drop) - mdDay(seasonMD());
  return clamp((24 - left)/21, 0, 1);
}
/* Flowering windows, in days after leaf-out (so they follow the leaf season
   and the hemisphere). Panicle hydrangeas flower from midsummer into fall.
   Crabapples keep calendar dates instead (27 April to late May, see species.js). */
const BLOOM_WINDOWS = {crabapple:{from:0, to:16}, hydrangea:{from:62, to:150}};
function bloomState(kind, win){
  const w = win ? {from:win[0], to:win[1]} : BLOOM_WINDOWS[kind];
  if(!w || !leafOn()) return null;
  const day = mdDay(seasonMD()) - mdDay(S.leafOut);
  const end = Math.min(w.to, mdDay(S.leafDrop) - mdDay(S.leafOut) - 2);
  if(day < w.from || day > end) return null;
  const phase = (day - w.from)/Math.max(1, end - w.from);
  /* opens over the first fifth, drops over the last tenth */
  const amount = clamp(Math.min(phase/.2, (1-phase)/.1), 0, 1);
  return {amount: .15 + .85*amount, phase};
}
/* The season as the trees see it: leaves expand over the fortnight after
   leaf-out, colour over the three weeks before leaf drop, and fall over its
   last ten days; `day` counts days since leaf-out (negative before it) so
   flowers, fruit, catkins and cones can keep their own calendars. */
function seasonNow(t){
  const {out, drop} = leafDates(t);
  const day = mdDay(seasonMD()) - mdDay(out);
  if(!S.leafSeason) return {grow:1, fall:0, drop:0, day:60, sinceDrop:-99};
  const toDrop = mdDay(drop) - mdDay(seasonMD());
  const on = leafOn(t);
  return {
    grow: on ? clamp(day/16, 0, 1) : 1,
    fall: fallAmount(t),
    drop: on ? clamp((10 - toDrop)/10, 0, 1)*.92 : 0,
    day,
    md: seasonMD(),
    sinceDrop: -toDrop
  };
}
function bearingVec(az){
  const a = (az - S.north)*DEG;
  return {x:Math.sin(a), y:-Math.cos(a)};
}

/* ============================================================ tree growth
   A tree's height, width, density and canopy fields are its MATURE size. A
   tree with a planting year and size grows toward that over the years:
   - Establishment ("sleep, creep, leap"): about a growing season per inch of
     trunk caliper (Midwest rule of thumb), climbing from 30% to full speed.
   - Height then grows at the species' rate (ft/yr, Arbor Day classes) and
     slows as it nears its mature height.
   - Young broadleaves grow up before they grow out, and their crowns fill in
     last; conifers keep their shape and fill early.
   Growth happens in the spring flush (leaf-out to about ten weeks after),
   so a tree holds its size through summer, fall and winter.
   Trees without a planting year are established and shown at full size. */
const todayISO = ()=>isoToday();
function isoMD(iso){
  if(S.lat >= 0) return iso.slice(5);
  const [Y,M,D] = iso.split("-").map(Number);
  const d = new Date(Date.UTC(Y, M-1+6, Math.min(D, 28)));
  return String(d.getUTCMonth()+1).padStart(2,"0")+"-"+String(d.getUTCDate()).padStart(2,"0");
}
function flushDone(iso){
  return clamp((mdDay(isoMD(iso)) - mdDay(S.leafOut))/70, 0, 1);
}
/* The year a tree went in. Older plans stored a full date. */
function plantYear(o){
  if(o.planted == null) return null;
  return typeof o.planted === "number" ? o.planted : +String(o.planted).slice(0,4);
}
/* Growing seasons between the planting year and `iso` (fractional during the
   flush). A tree spends its planting year settling in; its first growing
   season is the next spring. */
function seasonsBetween(y0, iso){
  return Math.max(0, (+iso.slice(0,4) - y0 - 1) + flushDone(iso));
}
/* ft/yr for young trees: the species default, or the user's own figure */
function defaultGrowthRate(o){
  const p = presetFor(o);
  return p?.gr ?? growthRate(speciesFor(o));
}
function treeGrowthRate(o){
  return o.gr > 0 ? o.gr : defaultGrowthRate(o);
}
function defaultPlantH(o){
  const H = Math.max(.3, o.height);
  if(H < 2) return H*.6;                         // carpets are low from the start and spread from there
  if(gardenSized(o)) return clamp(Math.round(H*.5)/2, 1, 5);   // dwarfs are sold at a foot or so
  if(o.evergreen) return clamp(Math.round(H*.15), 3, 6);
  if(H <= 12) return clamp(Math.round(H*.4), 2, 4);
  return H < 35 ? 6 : 10;
}
/* Crown width at planting: young broadleaves are narrow for their height;
   columns and narrow evergreens start close to their final proportions. */
function defaultPlantW(o){
  const H = Math.max(.3, o.height), W = Math.max(1, o.spread), a = W/H;
  const h0 = clamp(o.plantH ?? defaultPlantH(o), Math.min(1, H*.6), H);
  if(spreader(o)) return Math.round(clamp(W*.25, 1, 2)*2)/2;
  const r = o.evergreen ? a*.95 : Math.max(a*.5, Math.min(a, .25));
  return Math.round(clamp(Math.max(h0*r, Math.min(1.5, W*.35, h0*.3)), .6, W)*2)/2;
}
/* Much wider than tall: a ground cover or a spreading juniper. */
const spreader = o => gardenSized(o) && !o.train?.was && o.spread > o.height*1.6;
function growthAt(o, age){
  /* An arch or a ground cover grows at its leader's pace, wherever the leader points. */
  const was = o.train?.was;
  if(was && (o.train.mode === "arch" || o.train.mode === "sprawl")){
    const g = growthAt({...o, train:null, height:was.h, spread:was.w}, age), f = g.height/Math.max(.3, was.h);
    const at = (v, least)=>Math.round(Math.max(Math.min(v, least), v*f)*10)/10;
    return {...g, height:at(o.height, 1), spread:at(o.spread, 1), crownBase:0};
  }
  const H = Math.max(.3, o.height), W = Math.max(1, o.spread), D = o.density ?? .85;
  const h0 = clamp(o.plantH ?? defaultPlantH(o), Math.min(1, H*.6), H);
  const w0 = clamp(o.plantW ?? defaultPlantW(o), .5, W);
  const g = treeGrowthRate(o);
  const est = clamp(h0/5.5, .5, 4);               // seasons to establish ≈ caliper inches
  const teff = age < est ? age*(.3 + .35*age/est) : est*.65 + (age - est);
  /* A spreading conifer's listed inches a year are its branches', out from each side. */
  const wide = spreader(o), rem = wide ? Math.max(0, W - w0) : H - h0, pace = wide ? 2*g : g;
  /* Named conifers hold their listed inches a year nearly to garden size:
     growers quote that size for a plant still growing, not a finished one. */
  const named = gardenSized(o), x = rem > .01 ? pace*teff/rem : 0;
  const f = rem <= .01 ? 1 : clamp(named ? x/Math.pow(1 + x**4, .25) : 1 - Math.exp(-x), 0, 1);
  const h = h0 + (H - h0)*f;
  /* Width: spreading trees widen as they gain height. Narrow ones (a column
     of birch, a Spartan juniper) fill out on their own clock once they
     settle in: a Parkland Pillar birch is about 3 ft wide at 7 years and
     5 ft by 10. Shapes in between blend the two. */
  const fo = Math.pow(f, o.evergreen ? 1 : 1.35);
  const fn = 1 - Math.exp(-Math.pow(teff/(10.5/Math.sqrt(g)), 3));
  const k = named ? 1 : clamp((W/H - .2)/.25, 0, 1);
  const w = w0 + (W - w0)*(fn*(1 - k) + fo*k);
  const d = D*(o.evergreen ? .78 + .22*f : .5 + .5*Math.pow(f, 1.6));
  const cbM = crownBaseFt(o);
  const cb = Math.min(cbM, Math.max(cbM*h/H, o.evergreen ? 0 : Math.min(4.5, h*.35)));
  const n = named && H < 10 ? 10 : 2;              // a two-foot dwarf needs finer steps than half feet
  return {height:Math.round(h*n)/n, spread:Math.max(.5, Math.round(w*n)/n),
          density:Math.round(d*20)/20, crownBase:Math.round(cb*2)/2, progress:f};
}
/* ---------- training a weeping variety (library: coniferFrames.js) ----------
   `train` on a tree: mode, and sliders bend, spread, weep (0–1, .5 as it grows)
   and turn (degrees). `was` keeps the size and crown shape from before, since an arch or a
   ground cover stands lower and runs wider than the same plant on a stake. */
const TRAIN_MODES = {staked:["Staked straight", "M20 33V5"], serpentine:["Serpentine", "M20 33C6 26 34 20 20 14S16 7 21 3"],
  arch:["Arched over", "M10 33C10 2 30 0 32 22"], sprawl:["Ground cover", "M3 31C10 22 15 25 20 27S32 22 37 31"]};
function trainSpec(o){
  const t = o.train, modes = trainings(o);
  if(!t || typeof t !== "object" || !modes) return null;
  const num = (v, a, b, d)=>Number.isFinite(v) ? clamp(v, a, b) : d;
  const out = {mode:modes.includes(t.mode) ? t.mode : null, bend:num(t.bend, 0, 1, .5), spread:num(t.spread, 0, 1, .5),
    weep:num(t.weep, 0, 1, .5), turn:num(t.turn, 0, 360, 0)};
  if(out.mode && t.was && t.was.h > 0 && t.was.w > 0) out.was = {h:clamp(t.was.h, 2, 90), w:clamp(t.was.w, 1, 80), s:SHAPES[t.was.s] ? t.was.s : o.shape};
  return out;
}
function setTraining(o, mode){
  const t = trainSpec(o);
  if(!t) return;
  const was = t.was || {h:o.height, w:o.spread, s:o.shape};
  t.mode = mode; t.was = was;
  o.height = was.h; o.spread = was.w; o.shape = was.s;
  if(mode === "arch"){ o.height = Math.max(2, Math.round(was.h*.75)); o.spread = Math.max(Math.round(was.h*.8), was.w); o.shape = "mound"; }
  if(mode === "sprawl"){ o.height = Math.round(clamp(was.h*.2, 2, 3)); o.spread = Math.max(Math.round(was.h*.9), was.w); o.shape = "mound"; }
  if(!mode) delete t.was;
  o.train = t;
}
const growCache = new WeakMap();
/* The tree as it stands on the plan's date. */
function grown(o){
  if(!o || o.type !== "tree" || !o.planted) return o;
  const key = [o.planted, o.plantH, o.plantW, o.gr, o.height, o.spread, o.density, o.crownBase, o.shape, o.look, defaultGrowthRate(o), o.evergreen, o.train ? JSON.stringify(o.train) : "", S.date, S.leafOut, S.lat >= 0].join("|");
  const c = growCache.get(o);
  if(c && c.key === key) return c.t;
  const t = {...o, ...growthAt(o, seasonsBetween(plantYear(o), S.date))};
  growCache.set(o, {key, t});
  return t;
}
/* First year a planted tree reaches 90% of its mature height. */
function nearMatureYear(o){
  if(!o.planted) return null;
  const H = Math.max(.3, o.height), h0 = clamp(o.plantH ?? defaultPlantH(o), Math.min(1, H*.6), H);
  if(H - h0 < .5 && !spreader(o)) return plantYear(o);
  for(let a=0;a<=150;a++) if(growthAt(o, a).progress >= .9) return plantYear(o) + a;
  return null;
}
/* Rebuild planted trees whose size changed with the date: a quick draft now,
   the full tree once the date stops changing. */
let regrowTimer = 0;
function regrowTrees(){
  const changed = [];
  for(const o of S.objects){
    if(o.type !== "tree") continue;
    const g = grown(o), key = [g.height, g.spread, g.density, g.crownBase].join("|");
    const m = meshes.get(o.id);
    if(m && m.userData.growKey !== key){ changed.push(o); }
  }
  if(!changed.length) return false;
  for(const o of changed) rebuildObject(o, true);
  clearTimeout(regrowTimer);
  regrowTimer = setTimeout(()=>{ for(const o of changed) if(S.objects.includes(o)) rebuildObject(o); updateSelection(); markDirty(); }, 450);
  updateSelection(); drawList();
  return true;
}

/* ============================================================ shade geometry */
/* Height (ft) where the lowest leaves start: the tree's own setting, or the
   crown shape's default. The shade engine and the 3D tree both use this. */
function crownBaseFt(t){
  const sh = SHAPES[t.shape] || SHAPES.round;
  const top = Math.max(1, t.height - 1);
  const def = Number.isFinite(sh.baseFt) ? sh.baseFt : Math.round(t.height*sh.base*2)/2;
  return clamp(Number.isFinite(t.crownBase) ? t.crownBase : def, 0, top);
}
function treeCrown(t){
  const sh = SHAPES[t.shape] || SHAPES.round;
  return {cb: crownBaseFt(t), top: t.height, R: t.spread/2, fn: sh.r};
}
function treeDiscs(t, u, cot){
  const {cb, top, R, fn} = treeCrown(t);
  const N = 13, out = [];
  for(let i=0;i<=N;i++){
    const f = i/N, z = cb + (top-cb)*f;
    const r = Math.max(0.4, R*fn(f));
    out.push({x: t.x + u.x*z*cot, y: t.y + u.y*z*cot, r2: r*r, z});
  }
  for(let i=0;i<3;i++){
    const z = cb*i/3;
    out.push({x:t.x + u.x*z*cot, y:t.y + u.y*z*cot, r2: Math.pow(Math.max(.4, t.height*.012),2), z});
  }
  return out;
}
/* Shrubs and tall perennials cast shade too. Anything under this height is
   left out: it only shades its own feet. */
const PLANT_SHADE_MIN = 2.5;
function plantShadeDensity(p, leaves){
  const full = p.cat === "evergreen" ? .88 : p.cat === "shrub" ? .8 : p.cat === "grass" ? .5 : .6;
  if(leaves) return full;
  const w = winterHabit(p);
  return w === "evergreen" ? full : w === "dormant" ? 0 : w === "standing" ? .3 : .15;
}
function plantDiscs(bed, pl, p, u, cot){
  const s = pl.s || 1, h = p.h*s, R = p.w/2*s, y0 = (p.opt?.trunk || 0)*s, ch = h - y0;
  const q = rot2(pl.x, pl.y, (bed.rot||0)*DEG), cx = bed.x + q.x, cy = bed.y + q.y, out = [];
  for(const [f, k] of [[.2, .8], [.5, 1], [.8, .7]]){
    const z = y0 + ch*f, r = R*k;
    out.push({x:cx + u.x*z*cot, y:cy + u.y*z*cot, r2:r*r, z});
  }
  return out;
}
function sweptRect(cx, cy, w, h, rotDeg, height, u, cot){
  const L = Math.min(800, height*cot), a = -rotDeg*DEG;
  const d = rot2(u.x*L, u.y*L, a);
  return {ox:cx, oy:cy, a, dx:d.x, dy:d.y, hw:w/2, hh:h/2};
}
/* In the three tests below, `from` is the share of the caster's height that
   stands below the spot asking, which cannot shade it. */
function inSwept(sh, px, py, from = 0){
  const q = rot2(px-sh.ox, py-sh.oy, sh.a);
  let lo = Math.max(0, from), hi = 1;
  if(lo > hi) return false;
  const axes = [[q.x, sh.dx, sh.hw],[q.y, sh.dy, sh.hh]];
  for(const [v,dv,half] of axes){
    if(Math.abs(dv) < 1e-9){ if(Math.abs(v) > half) return false; }
    else{
      let t1 = (v-half)/dv, t2 = (v+half)/dv;
      if(t1>t2){ const s=t1; t1=t2; t2=s; }
      lo = Math.max(lo,t1); hi = Math.min(hi,t2);
      if(lo > hi) return false;
    }
  }
  return true;
}
/* An extruded outline drags its shadow along the sun vector: test the swept solid
   by walking back down that vector and asking whether we land inside the footprint. */
function polyShadow(o, u, cot, hgt){
  const world = worldPoly(o);
  const L = Math.min(800, (hgt ?? o.height) * cot);
  const b = bbox(world);
  const step = Math.max(1.2, Math.min(b.w, b.h)*0.42);
  return {poly:world, dx:u.x*L, dy:u.y*L, n:clamp(Math.ceil(L/step), 6, 90), z0:0, z1:hgt ?? o.height};
}
/* The roof's shadow: the footprint drawn in toward the ridge (gable) or the
   flat top (hip) as it rises from the eave to the peak. */
function roofShadow(o, F, u, cot){
  const L0 = Math.min(800, F.eave*cot), L1 = Math.min(800, F.H*cot), a = (o.rot||0)*DEG;
  return {roof:true, poly:F.poly, ox:o.x, oy:o.y, cos:Math.cos(a), sin:Math.sin(a), c:F.c, ax:F.ax, gable:F.gable,
          x0:u.x*L0, y0:u.y*L0, x1:u.x*L1, y1:u.y*L1, n:clamp(Math.ceil((L1 - L0)/1.5), 4, 40), z0:F.eave, z1:F.H};
}
function inRoofShadow(ps, px, py, from = 0){
  for(let i=Math.max(0, Math.ceil(from*ps.n));i<=ps.n;i++){
    const t = i/ps.n, wx = px - (ps.x0 + (ps.x1 - ps.x0)*t) - ps.ox, wy = py - (ps.y0 + (ps.y1 - ps.y0)*t) - ps.oy;
    /* into the building's own frame, then undo the roof's taper at this height */
    let lx = wx*ps.cos + wy*ps.sin - ps.c.x, ly = -wx*ps.sin + wy*ps.cos - ps.c.y;
    if(ps.gable){
      const d = lx*ps.ax.x + ly*ps.ax.y, k = 1/Math.max(.03, 1 - t) - 1;
      lx += ps.ax.x*d*k; ly += ps.ax.y*d*k;
    } else { const s = 1 - .58*t; lx /= s; ly /= s; }
    if(pointInPoly(ps.poly, lx + ps.c.x, ly + ps.c.y)) return true;
  }
  return false;
}
function inPolyShadow(ps, px, py, from = 0){
  if(ps.roof) return inRoofShadow(ps, px, py, from);
  for(let i=Math.max(0, Math.ceil(from*ps.n));i<=ps.n;i++){
    const t = i/ps.n;
    if(pointInPoly(ps.poly, px - ps.dx*t, py - ps.dy*t)) return true;
  }
  return false;
}
function fenceCasters(u, cot){
  if(!S.fence.on || S.fence.height <= 0) return [];
  const H = S.fence.height, out = [];
  for(const e of fenceRuns(fenceSegments())){
    out.push({sh: sweptRect(e.mx, e.my, e.len, .35,
                            Math.atan2(e.B.y-e.A.y, e.B.x-e.A.x)/DEG, H, u, cot),
              dens:S.fence.density, base:groundHeight(e.mx, e.my), H});
  }
  return out;
}
/* On a slope a fence climbs with the land, so its shadow is worked out in short lengths. */
function fenceRuns(segs){
  if(!TERR) return segs;
  const out = [];
  for(const e of segs){
    const n = Math.ceil(e.len/10), at = f=>({x:e.A.x + (e.B.x - e.A.x)*f, y:e.A.y + (e.B.y - e.A.y)*f});
    for(let i = 0; i < n; i++){
      const A = at(i/n), B = at((i + 1)/n);
      out.push({A, B, len:e.len/n, mx:(A.x + B.x)/2, my:(A.y + B.y)/2});
    }
  }
  return out;
}
function casters(minutes){
  const sp = solarPos(minutes);
  if(sp.el <= 0) return null;
  const dir = bearingVec(sp.az);
  const u = {x:-dir.x, y:-dir.y};
  const cot = 1/Math.tan(Math.max(1.2, sp.el)*DEG);
  const trees = [], rects = [], polys = [];
  for(const o of S.objects){
    if(o.type === "tree"){
      const g = grown(o);
      const dens = o.evergreen ? (g.density ?? .9) : (leafOn(o) ? (g.density ?? .85) : .12);
      if(dens <= .02) continue;
      trees.push({discs: treeDiscs(g, u, cot), dens, base:groundHeight(o.x, o.y)});
    } else if(o.type === "planting"){
      for(const pl of o.plants || []){
        const p = plantByKey(pl.k);
        if(p.h*(pl.s || 1) < PLANT_SHADE_MIN) continue;
        const dens = plantShadeDensity(p, leafOn());
        if(dens > .02){ const w = TERR ? plantWorld(o, pl) : o; trees.push({discs: plantDiscs(o, pl, p, u, cot), dens, bed:o.id, base:groundHeight(w.x, w.y)}); }
      }
    } else if((o.type === "structure" || o.type === "deck") && o.poly && o.poly.length > 2){
      /* a raised deck throws real shade; a ground-level patio does not */
      if(o.type === "deck"){
        const H = deckHeight(o);
        if(H > 1) polys.push({ps: polyShadow(o, u, cot, H), dens:1, base:standHeight(o)});
      } else {
        /* a house shades as its walls to the eave, then its roof narrowing to the ridge */
        const F = houseFrame(o);
        polys.push({ps: polyShadow(o, u, cot, F.eave), dens:1, base:standHeight(o)});
        polys.push({ps: roofShadow(o, F, u, cot), dens:1, base:standHeight(o)});
      }
    }
  }
  rects.push(...fenceCasters(u, cot));
  for(const o of S.objects){
    if(o.type !== "fence") continue;
    const H = Math.max(.5, o.height ?? 5), dens = clamp(o.density ?? (FENCE_STYLES[o.style]||FENCE_STYLES.picket).dens, 0, 1);
    if(dens <= .02) continue;
    for(const e of fenceRuns(fenceObjSegs(o, true)))
      rects.push({sh: sweptRect(e.mx, e.my, e.len, .35, Math.atan2(e.B.y-e.A.y, e.B.x-e.A.x)/DEG, H, u, cot), dens, base:groundHeight(e.mx, e.my), H});
  }
  return {sp, u, cot, trees, rects, polys};
}
/* Is the sun behind the land itself, seen from a spot `gr` feet up? Only a low
   sun and a real hill can do that. */
function behindHill(c, px, py, gr){
  const climb = 1/c.cot;
  if(climb >= TERR.steep) return false;
  for(let d = TERR.g*2; d < 600; d += Math.max(TERR.g, d*.08)){
    const ray = gr + d*climb;
    if(ray > TERR.max) return false;
    if(groundHeight(px - c.u.x*d, py - c.u.y*d) > ray + .1) return true;
  }
  return false;
}
/* `ownBed`: a bed's sun reading ignores its own plants, so a spot is not
   called shady because of the plant that is meant to grow there.
   Every shadow is laid out on level ground at its caster's foot. A spot that
   lies lower meets the same shadow further out, and a higher one nearer in,
   so on a slope the spot is moved along the sun's line instead. */
function sunFraction(c, px, py, ownBed){
  let f = 1, x = px, y = py, up = 0;
  const gr = TERR ? groundHeight(px, py) : 0;
  if(TERR && behindHill(c, px, py, gr)) return 0;
  const from = base=>{ up = base - gr; x = px - c.u.x*up*c.cot; y = py - c.u.y*up*c.cot; };
  for(let i=0;i<c.polys.length;i++){
    const P = c.polys[i], ps = P.ps;
    if(TERR) from(P.base);
    if(inPolyShadow(ps, x, y, up < 0 ? (-up - ps.z0)/(ps.z1 - ps.z0) : 0)){ f *= (1 - P.dens); if(f < .01) return 0; }
  }
  for(let i=0;i<c.rects.length;i++){
    const R = c.rects[i];
    if(TERR) from(R.base);
    if(inSwept(R.sh, x, y, up < 0 ? -up/R.H : 0)){ f *= (1 - R.dens); if(f < .01) return 0; }
  }
  for(let i=0;i<c.trees.length;i++){
    const T = c.trees[i], ds = T.discs;
    if(ownBed != null && T.bed === ownBed) continue;
    if(TERR) from(T.base);
    for(let j=0;j<ds.length;j++){
      const d = ds[j], dx = x-d.x, dy = y-d.y;
      if(dx*dx + dy*dy <= d.r2 && d.z + up >= 0){ f *= (1 - T.dens); break; }
    }
    if(f < .01) return 0;
  }
  return f;
}

/* ============================================================ sun-hour engine */
let heat = null, bedStats = new Map(), computeJob = null;
let onComputeDone = ()=>{};

let edgingTimer = 0;
function scheduleCompute(){
  sceneVer++;
  scheduleHist();
  clearTimeout(edgingTimer);
  edgingTimer = setTimeout(syncEdging, 120);
  edgeCache.key = null;
  if(computeJob) cancelAnimationFrame(computeJob.raf);
  const {rise, set} = dayEdges();
  const stepMin = 15, times = [];
  for(let m=rise; m<=set; m+=stepMin) times.push(m);

  const b = yardBounds();
  const cols = clamp(Math.round(b.w/1.6), 24, 110);
  const cell = b.w/cols;
  const rows = clamp(Math.round(b.h/cell), 16, 110);
  const x0 = b.x0 + cell/2, y0 = b.y0 + cell/2;
  const mask = new Uint8Array(cols*rows);
  for(let r=0;r<rows;r++) for(let q=0;q<cols;q++)
    mask[r*cols+q] = pointInPoly(S.boundary, x0+q*cell, y0+r*cell) ? 1 : 0;

  const NB = 11;
  const bedAcc = S.objects.filter(isBed).map(bd=>{
    const fr = bedFrame(bd), mask = new Uint8Array(NB*NB);
    let inside = 0;
    for(let iy=0; iy<NB; iy++) for(let ix=0; ix<NB; ix++){
      const on = !fr.outline || pointInPoly(fr.outline, fr.cx + (ix/(NB-1) - .5)*fr.w, fr.cy + (iy/(NB-1) - .5)*fr.h);
      if(on){ mask[iy*NB+ix] = 1; inside++; }
    }
    if(!inside){ mask.fill(1); inside = NB*NB; }
    return {b:bd, fr, mask, inside, grid:new Float32Array(NB*NB), series:new Float32Array(times.length)};
  });
  computeJob = {
    i:0, times, stepH:stepMin/60, raf:0, NB, bedAcc, wantHeat:S.heat,
    heat:{cols, rows, cell, x0, y0, mask, data:new Float32Array(cols*rows), max:0}
  };
  computeJob.raf = requestAnimationFrame(computeTick);
}
function computeTick(){
  const J = computeJob;
  if(!J) return;
  const deadline = performance.now() + 20;
  while(J.i < J.times.length && performance.now() < deadline){
    const c = casters(J.times[J.i]);
    const ti = J.i;
    J.i++;
    if(!c) continue;
    if(J.wantHeat){
      const A = J.heat;
      for(let r=0;r<A.rows;r++){
        const py = A.y0 + r*A.cell;
        for(let q=0;q<A.cols;q++){
          if(!A.mask[r*A.cols+q]) continue;
          const f = sunFraction(c, A.x0 + q*A.cell, py);
          if(f > 0) A.data[r*A.cols+q] += J.stepH*f;
        }
      }
    }
    for(const acc of J.bedAcc){
      const b = acc.b, a = (b.rot||0)*DEG, N = J.NB, fr = acc.fr;
      for(let iy=0; iy<N; iy++){
        const ly = fr.cy + (iy/(N-1) - .5)*fr.h;
        for(let ix=0; ix<N; ix++){
          const p = rot2(fr.cx + (ix/(N-1) - .5)*fr.w, ly, a);
          const f = sunFraction(c, b.x+p.x, b.y+p.y, b.id);
          if(f > 0){ acc.grid[iy*N+ix] += J.stepH*f; if(acc.mask[iy*N+ix]) acc.series[ti] += f/acc.inside; }
        }
      }
    }
  }
  if(J.i < J.times.length){ J.raf = requestAnimationFrame(computeTick); return; }
  let mx = 0;
  for(let i=0;i<J.heat.data.length;i++) if(J.heat.data[i] > mx) mx = J.heat.data[i];
  J.heat.max = mx;
  heat = J.wantHeat ? J.heat : null;
  bedStats = new Map();
  for(const acc of J.bedAcc){
    let sum=0, mn=99, mxb=0, good=0;
    for(let i=0;i<acc.grid.length;i++){
      if(!acc.mask[i]) continue;
      const v = acc.grid[i];
      sum+=v; if(v<mn) mn=v; if(v>mxb) mxb=v; if(v>=S.fullSun) good++;
    }
    /* hour-by-hour share of the bed in sun, for the insights strip */
    const hours = [];
    for(let i=0;i<J.times.length;i++){
      const m = Math.floor(J.times[i]/60)*60;
      let h = hours[hours.length-1];
      if(!h || h.m !== m){ h = {m, f:0, n:0}; hours.push(h); }
      h.f += acc.series[i]; h.n++;
    }
    for(const h of hours) h.f /= h.n;
    bedStats.set(acc.b.id, {avg:sum/acc.inside, min:mn, max:mxb,
                            pct:Math.round(100*good/acc.inside), grid:acc.grid, N:J.NB, hours,
                            fr:acc.fr, mask:acc.mask, inside:acc.inside});
  }
  computeJob = null;
  onComputeDone();
}

/* ============================================================ property lines */
function objReach(o){
  if(o.type === "tree") return o.spread/2;
  if(o.poly) { const b = bbox(worldPoly(o)); return Math.max(b.w,b.h)/2; }
  return Math.hypot(o.w||0, o.h||0)/2;
}
/* distance from an item to every edge of the lot, named by where that edge faces */
function lineDistances(o){
  const reach = objReach(o), out = [];
  for(const e of boundaryEdges()){
    if(e.len < .2) continue;
    const d = distToSeg(o.x,o.y,e.A.x,e.A.y,e.B.x,e.B.y).d;
    out.push({bear:e.bear, name:e.name, d, over:reach-d, len:e.len});
  }
  out.sort((a,b)=>a.d-b.d);
  return out;
}
function nearestLine(o){
  const L = lineDistances(o);
  return L.length ? L[0] : {name:"—", d:0, over:-1};
}
function insideLot(o){ return pointInPoly(S.boundary, o.x, o.y); }

/* ============================================================ three.js scene */
const canvas = document.getElementById("gl");
let renderer, scene, camera, perspectiveCamera, planCamera, sunLight, hemi, fillLight, groundMesh, gridLines, majorLines,
    post, sky, trees, lawnMat, apronMat, diorama, sunPath, backdrop,
    fenceGroup, heatMesh, measureLine, edgeLine;
const objGroup = new THREE.Group();
const helperGroup = new THREE.Group();
const meshes = new Map();
let dirty = true, playing = false, playTimer = null;
const orbit = {az:0, el:46, dist:190, tx:0, ty:0, tz:0};
let camAnim = null;
let activeView = "v3d", bootFlyTimer = null;

function mulberry(a){
  return function(){
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function markDirty(){ dirty = true; }
/* Overlays (grid, outlines, heat map) sit just above the ground. */
const OVER = .06;
/* Anything that changes shadows (sun, objects, fence, lot) bumps this; camera moves do not. */
let shadowStamp = 0;
function markShadows(){ shadowStamp++; dirty = true; }

const SKYSTOPS = [
  {el:-12, top:0x060912, bot:0x121a2e, sun:0x223055, i:0.0,  amb:0x1b2440, ai:0.30, cl:0.25},
  {el: -2, top:0x121c38, bot:0x4a3c54, sun:0xff9a5c, i:0.12, amb:0x3a3f60, ai:0.55, cl:0.55},
  {el:  3, top:0x1e3768, bot:0xf2a768, sun:0xffb163, i:1.25, amb:0x516385, ai:0.72, cl:0.85},
  {el: 12, top:0x2a5595, bot:0xf7c79a, sun:0xffd2a1, i:2.30, amb:0x6d85ab, ai:0.80, cl:1.0},
  {el: 30, top:0x2f68b8, bot:0xbdd8f2, sun:0xfff0d2, i:3.05, amb:0x93b4d8, ai:0.88, cl:1.0},
  {el: 60, top:0x2a63c4, bot:0xcae1f7, sun:0xfff8ea, i:3.35, amb:0xa8c6e6, ai:0.95, cl:1.0}
];
function lerpStops(el){
  const a = SKYSTOPS;
  let i = 0;
  while(i < a.length-2 && el > a[i+1].el) i++;
  const s0 = a[i], s1 = a[i+1];
  const t = clamp((el - s0.el)/(s1.el - s0.el), 0, 1);
  const mix = (x,y)=> new THREE.Color(x).lerp(new THREE.Color(y), t);
  return {top:mix(s0.top,s1.top), bot:mix(s0.bot,s1.bot), sun:mix(s0.sun,s1.sun), amb:mix(s0.amb,s1.amb),
          i:s0.i+(s1.i-s0.i)*t, ai:s0.ai+(s1.ai-s0.ai)*t, cl:s0.cl+(s1.cl-s0.cl)*t};
}

/* ---------- textures ---------- */
function cv(n){ const c = document.createElement("canvas"); c.width = c.height = n; return c; }
function tex(c, rep){
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if(rep) t.repeat.set(rep, rep);
  return t;
}
function soilTexture(){
  const N = 256, c = cv(N), g = c.getContext("2d"), rnd = mulberry(29);
  g.fillStyle = "#3d2b1e"; g.fillRect(0,0,N,N);
  for(let i=0;i<18000;i++){
    const v = rnd();
    g.fillStyle = v>.66 ? "rgba(96,70,47,.75)" : v>.33 ? "rgba(38,26,18,.75)" : "rgba(70,50,34,.6)";
    g.fillRect(rnd()*N, rnd()*N, 2, 2);
  }
  return tex(c, 1);
}
function deckTexture(){
  const N = 512, c = cv(N), g = c.getContext("2d"), rnd = mulberry(53), boards = 8, bw = N/boards;
  for(let i=0;i<boards;i++){
    const l = .34 + rnd()*.09;
    g.fillStyle = `hsl(${26+rnd()*9}, ${27+rnd()*11}%, ${l*100}%)`;
    g.fillRect(i*bw, 0, bw, N);
    for(let k=0;k<220;k++){
      g.fillStyle = `rgba(0,0,0,${.03+rnd()*.06})`;
      g.fillRect(i*bw + rnd()*bw, rnd()*N, 1 + rnd()*bw*.55, 1);
    }
    g.fillStyle = "rgba(0,0,0,.36)"; g.fillRect(i*bw, 0, 1.7, N);
  }
  return tex(c, 1/6);
}
let TEX = {};

/* ---------- materials ---------- */
let MAT_WALL, MAT_ROOF, MAT_TIMBER, MAT_SIMPLE_HOUSE;
/* schematic mode: flat untextured solids plus a crisp wire outline */
const MAT_SIMPLE = {
  structure: new THREE.MeshStandardMaterial({color:0x2c3742, roughness:1, metalness:0, flatShading:true}),
  deck:      new THREE.MeshStandardMaterial({color:0x3d3527, roughness:1, metalness:0, flatShading:true}),
  bed:       new THREE.MeshStandardMaterial({color:0x3a2e22, roughness:1, metalness:0, flatShading:true}),
  soil:      new THREE.MeshStandardMaterial({color:0x241c14, roughness:1, metalness:0}),
  trunk:     new THREE.MeshStandardMaterial({color:0x7d6045, roughness:1, metalness:0, flatShading:true}),
  driveway:  new THREE.MeshStandardMaterial({color:0x303b49, roughness:1, metalness:0}),
  sidewalk:  new THREE.MeshStandardMaterial({color:0x656c75, roughness:1, metalness:0})
};
const MAT_PAVING = Object.fromEntries(Object.entries(PAVING).map(([type,p])=>
  [type,new THREE.MeshStandardMaterial({color:p.color,roughness:.95,metalness:0})]));
const WIRE = {
  structure: 0x9fd0ff, deck: 0xf0c98a, bed: 0xd9b48a,
  leafy: 0x8fe0b0, evergreen: 0x74cfe0
};
function wireOf(geo, color, opacity){
  return new THREE.LineSegments(new THREE.EdgesGeometry(geo, 20),
    new THREE.LineBasicMaterial({color, transparent:true, opacity:opacity ?? .85, depthWrite:false}));
}
function addWire(grp, mesh, color){
  const w = wireOf(mesh.geometry, color);
  w.position.copy(mesh.position);
  w.renderOrder = 4;
  grp.add(w);
}
function initMaterials(){
  /* Extrusion and roof UVs are in feet: siding boards ~0.6 ft, shingle courses ~5 in. */
  const siding = sidingTextures(1/8, 1/4.8);
  MAT_WALL = new THREE.MeshStandardMaterial({...siding, roughness:.75, metalness:0});
  const shingles = shingleTextures(1/3.4, 1/3.4);
  MAT_ROOF = new THREE.MeshStandardMaterial({...shingles, roughness:.92, metalness:0,
    side:THREE.DoubleSide, flatShading:true});
  MAT_TIMBER = new THREE.MeshStandardMaterial({color:0x7a5a3c, roughness:.9, metalness:0});
  MAT_WALL.side = THREE.DoubleSide;
  MAT_SIMPLE_HOUSE = MAT_SIMPLE.structure.clone(); MAT_SIMPLE_HOUSE.side = THREE.DoubleSide;
}
/* ---------- a house's own colours ----------
   Siding and shingles are textures painted in one colour; a house's colour is
   that texture tinted, so the boards and courses still show. */
const houseMats = new Map();
function houseMat(key, make){
  let m = houseMats.get(key);
  if(!m){ m = make(); houseMats.set(key, m); }
  return m;
}
const texMeans = new Map();
function texMean(tex){
  let m = texMeans.get(tex.uuid);
  if(m) return m;
  m = [.5, .5, .5];
  try{
    const img = tex.image, c = document.createElement("canvas");
    c.width = c.height = 32;
    const g = c.getContext("2d", {willReadFrequently:true});
    g.drawImage(img, 0, 0, 32, 32);
    const d = g.getImageData(0, 0, 32, 32).data, sum = [0, 0, 0];
    for(let i = 0; i < d.length; i += 4) for(let k = 0; k < 3; k++) sum[k] += Math.pow(d[i + k]/255, 2.2);
    m = sum.map(v=>Math.max(.02, v/(d.length/4)));
  }catch{ /* keep the middle grey */ }
  texMeans.set(tex.uuid, m);
  return m;
}
function tint(mat, base, hex){
  const c = new THREE.Color(hex), m = texMean(base.map);
  mat.color.setRGB(Math.min(6, c.r/m[0]), Math.min(6, c.g/m[1]), Math.min(6, c.b/m[2]));
}
function wallMaterial(o){
  const batten = o.siding === "batten";
  if(!o.wallColor && !batten) return MAT_WALL;
  return houseMat("w|"+(o.wallColor || "")+"|"+batten, ()=>{
    const m = MAT_WALL.clone();
    if(batten){
      /* board and batten: the same boards stood on end, a foot apart */
      for(const k of ["map", "normalMap"]){
        m[k] = MAT_WALL[k].clone(); m[k].rotation = Math.PI/2; m[k].repeat.set(1/8, 1/8); m[k].needsUpdate = true;
      }
    }
    if(o.wallColor) tint(m, MAT_WALL, o.wallColor);
    return m;
  });
}
function roofMaterial(o){
  if(!o.roofColor) return MAT_ROOF;
  return houseMat("r|"+o.roofColor, ()=>{ const m = MAT_ROOF.clone(); tint(m, MAT_ROOF, o.roofColor); return m; });
}
const flatMat = (hex, rough)=>houseMat("f|"+hex+"|"+rough, ()=>new THREE.MeshStandardMaterial({color:new THREE.Color(hex), roughness:rough, metalness:0}));
/* what a house is drawn in when nothing is chosen */
const HOUSE_DEFAULTS = {wallColor:"#ded8c8", trimColor:"#f1eee7", frameColor:"#f1eee7", roofColor:"#4a4744", doorColor:"#34414d", garageColor:"#e8e4da"};
const houseColor = (o, k)=>/^#[0-9a-f]{6}$/i.test(o[k] || "") ? o[k] : HOUSE_DEFAULTS[k];
/* the door of an undesigned house goes on the wall facing the nearest deck or patio */
function houseDoorWall(o, F){
  let doorWall = -1, best = Infinity;
  for(const e of F.edges){
    if(e.len < 6) continue;
    for(const d of S.objects){
      if(d.type !== "deck") continue;
      const q = localOf(o, d.x, d.y), dist = Math.hypot(q.x - e.mx, q.y - e.my);
      if((q.x - e.mx)*e.nx + (q.y - e.my)*e.ny > 0 && dist < best){ best = dist; doorWall = e.i; }
    }
  }
  return doorWall >= 0 ? doorWall : F.edges.reduce((bi, e, i, a)=>e.len > a[bi].len ? i : bi, 0);
}
/* the windows and doors a house shows: its own, else the automatic layout */
function houseOpenings(o, F){
  if(Array.isArray(o.openings)) return o.openings.filter(op=>op.wall < F.edges.length);
  return autoOpenings(F, houseDoorWall(o, F));
}

function canopyRadius({R, fn}){
  // Refine the profile maximum, including crowns widest between sample heights.
  const N = 128;
  let best = 0;
  for(let i=1;i<=N;i++) if(fn(i/N) > fn(best/N)) best = i;
  let lo = Math.max(0, (best-1)/N), hi = Math.min(1, (best+1)/N);
  for(let i=0;i<32;i++){
    const a = lo+(hi-lo)/3, b = hi-(hi-lo)/3;
    if(fn(a) < fn(b)) lo = a; else hi = b;
  }
  return R*Math.max(fn(best/N), fn((lo+hi)/2));
}

/* Schematic trees have only a ground-level canopy perimeter; picking is planar. */
function buildTreeSimple(grp, t, crown, land){
  const col = t.evergreen ? WIRE.evergreen : WIRE.leafy;
  const Rw = canopyRadius(crown), pts = [], N = 64;
  grp.userData.canopyRadius = Rw;
  for(let i=0;i<N;i++){
    const a = i/N*Math.PI*2;
    pts.push(Math.cos(a)*Rw, .07 + land(Math.cos(a)*Rw, Math.sin(a)*Rw), Math.sin(a)*Rw);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pts,3));
  const wire = new THREE.LineLoop(geo,
    new THREE.LineBasicMaterial({color:col, transparent:true, opacity:.72, depthWrite:false}));
  wire.renderOrder = 4;
  wire.raycast = ()=>{}; // The whole canopy disk is tested in pickObject, not a thick line.
  grp.add(wire);
  /* A dot marks the trunk, so you can see exactly where each tree stands. */
  const dotR = clamp(Rw*.07, .95, 1.4);
  const dot = new THREE.Mesh(new THREE.CircleGeometry(dotR, 20),
    new THREE.MeshBasicMaterial({color:col, transparent:true, opacity:.95, depthWrite:false}));
  dot.rotation.x = -Math.PI/2; dot.position.y = .08;
  dot.renderOrder = 5;
  dot.raycast = ()=>{};
  grp.add(dot);
  const ring = new THREE.Mesh(new THREE.RingGeometry(dotR, dotR + .3, 20),
    new THREE.MeshBasicMaterial({color:0x0e1311, transparent:true, opacity:.8, depthWrite:false}));
  ring.rotation.x = -Math.PI/2; ring.position.y = .081;
  ring.renderOrder = 5;
  ring.raycast = ()=>{};
  grp.add(ring);
}

const mulchRingDia = o=>clamp(+o.mulchDia || 2, 1, 30);
let mulchRingMat = null;
function mulchRingMaterial(){
  if(mulchRingMat) return mulchRingMat;
  mulchRingMat = new THREE.MeshStandardMaterial({color:0x6b4a34, roughness:1, metalness:0});
  if(TEX.soil){
    mulchRingMat.map = TEX.soil.clone(); mulchRingMat.map.needsUpdate = true;
    mulchRingMat.map.repeat.set(2, 2);
    mulchRingMat.color.multiplyScalar(3.4);     // the soil texture is dark; let the mulch colour through
  }
  return mulchRingMat;
}
function mulchHeapMaterial(){
  const m = mulchRingMaterial();
  if(!m.userData.heap){
    const h = m.userData.heap = m.clone();
    h.userData = {}; h.vertexColors = true; h.side = THREE.DoubleSide;
    if(h.map){ h.map = h.map.clone(); h.map.repeat.set(1/5, 1/5); h.map.needsUpdate = true; }    // its UVs are in feet
  }
  return m.userData.heap;
}
function ringOutline(o){
  const r = mulchRingDia(o)/2, n = 64;
  return Array.from({length:n}, (_, i)=>({x:Math.cos(i/n*Math.PI*2)*r, y:Math.sin(i/n*Math.PI*2)*r}));
}
/* ---------- bed edging ---------- */
/* Height of the lawn, in feet, at a point in the yard: 0 everywhere until the
   yard is given a slope (see terrain.js). */
let TERR = null, terrKey = "";
const groundHeight = (x, y)=>TERR ? TERR.at(x, y) : 0;
/* Buildings stay level, and so do patios. A deck or patio against a building
   shares its level; a raised deck standing free is left to straddle the slope. */
function levelClusters(){
  const list = S.objects.filter(o=>(o.type === "structure" || o.type === "deck") && o.poly?.length > 2).map(o=>({o, poly:worldPoly(o)}));
  const low = o=>o.type === "structure" || deckHeight(o) <= 1, group = list.map((_, i)=>i);
  const near = (a, b)=>a.some(p=>pointInPoly(b, p.x, p.y) || b.some((q, i)=>{ const n = b[(i + 1)%b.length]; return distToSeg(p.x, p.y, q.x, q.y, n.x, n.y).d < 1.5; }));
  for(let i = 0; i < list.length; i++) for(let j = 0; j < i; j++)
    if(near(list[i].poly, list[j].poly) || near(list[j].poly, list[i].poly)){ const from = group[i], to = group[j]; group.forEach((g, k)=>{ if(g === from) group[k] = to; }); }
  return [...new Set(group)].map(g=>{
    const all = list.filter((_, i)=>group[i] === g), houses = all.filter(m=>m.o.type === "structure");
    return {ids:all.map(m=>m.o.id), pads:all.filter(m=>low(m.o)).map(m=>m.poly), feet:(houses.length ? houses : all).map(m=>m.poly)};
  });
}
/* work the land out again if the slope, the lot or a level pad changed */
function refreshTerrain(){
  const clusters = S.slope?.on ? levelClusters() : null;
  const key = clusters ? JSON.stringify([S.slope, S.boundary, clusters]) : "";
  if(key === terrKey) return false;
  terrKey = key;
  TERR = clusters ? makeTerrain(S.slope, S.boundary, clusters) : null;
  return true;
}
/* the land under an item, in the item's own axes and measured from where it stands */
const landOf = o=>{
  const a = (o.rot||0)*DEG, c = Math.cos(a), s = Math.sin(a), y0 = groundHeight(o.x, o.y);
  return (x, y)=>groundHeight(o.x + x*c - y*s, o.y + x*s + y*c) - y0;
};
/* "" where the land under an item is level, else something that changes with
   the land's shape there, so only what sits on changed ground is rebuilt */
function landKey(o){
  if(!TERR || o.type === "structure" || (o.type === "tree" && !S.simple && !o.mulchRing)) return "";
  const pts = o.type === "tree" ? ringOutline(S.simple ? {mulchDia:grown(o).spread} : o) : o.type === "bed" ? rectPoly(o.w, o.h) : o.type === "planting" ? bedOutline(o) : o.poly || [];
  if(!pts.length) return "";
  const land = o.type === "deck" ? (f=>{ const d = groundHeight(o.x, o.y) - standHeight(o); return (x, y)=>f(x, y) + d; })(landOf(o)) : landOf(o), b = bbox(pts), out = [];
  const mark = (x, y)=>out.push(Math.round(land(x, y)*100));
  pts.forEach((p, i)=>{ const q = pts[(i + 1)%pts.length], n = Math.min(24, Math.ceil(Math.hypot(q.x - p.x, q.y - p.y)/4)); for(let k = 0; k < n; k++) mark(p.x + (q.x - p.x)*k/n, p.y + (q.y - p.y)*k/n); });
  for(let i = 1; i < 8; i++) for(let j = 1; j < 8; j++) mark(b.x0 + b.w*i/8, b.y0 + b.h*j/8);
  return out.some(v=>v) ? out.join() : "";
}
/* Bends finished pieces to the land: everything keeps its height above the
   lawn, so posts stay upright and rails climb with the slope. */
function drape(grp, land){
  for(const n of [...grp.children]){
    if(n.isInstancedMesh){
      for(let i = 0; i < n.count; i++){ n.getMatrixAt(i, _m4); _m4.elements[13] += land(_m4.elements[12], _m4.elements[14]); n.setMatrixAt(i, _m4); }
      n.instanceMatrix.needsUpdate = true;
      continue;
    }
    n.updateMatrix();
    n.geometry.applyMatrix4(n.matrix);
    n.position.set(0, 0, 0); n.rotation.set(0, 0, 0);
    const q = n.geometry.attributes.position;
    for(let i = 0; i < q.count; i++) q.setY(i, q.getY(i) + land(q.getX(i), q.getZ(i)));
    if(n.isMesh) n.geometry.computeVertexNormals();
  }
}
/* line segments [x,y,z, x,y,z, …] in yard feet, laid along the land */
function laid(pts, step = 2){
  if(!TERR) return pts;
  const out = [];
  for(let i = 0; i < pts.length; i += 6){
    const [x0, y0, z0, x1, y1, z1] = pts.slice(i, i + 6), n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0)/step));
    const put = t=>{ const x = x0 + (x1 - x0)*t, z = z0 + (z1 - z0)*t; out.push(x, y0 + (y1 - y0)*t + groundHeight(x, z), z); };
    for(let k = 0; k < n; k++){ put(k/n); put((k + 1)/n); }
  }
  return out;
}
/* the same for a flat mesh placed at (x, y) */
function laidMesh(m){
  if(!TERR) return m;
  const q = m.geometry.attributes.position, y0 = groundHeight(m.position.x, m.position.z);
  for(let i = 0; i < q.count; i++) q.setY(i, q.getY(i) + groundHeight(m.position.x + q.getX(i), m.position.z + q.getZ(i)) - y0);
  m.position.y += y0;
  return m;
}
/* A bed that runs under a building, deck or paving has no edging there. */
function edgingBlocks(o){
  const reach = isPlanting(o) ? objReach(o) + 2 : mulchRingDia(o)/2 + 1;
  return S.objects.filter(b=>b.type === "structure" || b.type === "deck" || isPaved(b))
    .map(b=>({poly:worldPoly(b), pad:b.type === "structure" ? .35 : 0, low:b.type !== "structure"}))
    .filter(b=>{ const q = bbox(b.poly); return Math.abs((q.x0 + q.x1)/2 - o.x) < q.w/2 + reach && Math.abs((q.y0 + q.y1)/2 - o.y) < q.h/2 + reach; });
}
function edgingCtx(o){
  const blocks = edgingBlocks(o), a = (o.rot||0)*DEG;
  const world = (x, y)=>{ const q = rot2(x, y, a); return [o.x + q.x, o.y + q.y]; };
  return {
    id:o.id, simple:!!S.simple, groundKey:landKey(o), ground:landOf(o),
    blockKey:edgingBlockKey(o, blocks),
    blocked:blocks.length ? (x, y)=>{
      const w = world(x, y);
      return blocks.some(b=>pointInPoly(b.poly, w[0], w[1]) || (b.pad && b.poly.some((p, i)=>{ const q = b.poly[(i + 1)%b.poly.length]; return distToSeg(w[0], w[1], p.x, p.y, q.x, q.y).d < b.pad; })));
    } : null
  };
}
/* ---------- bed fill ---------- */
/* A planting bed starts flat; a raised bed starts full. */
const fillAmount = o=>clamp(Number.isFinite(o.fill) ? o.fill : o.type === "bed" ? 1 : 0, 0, FILL_MAX);
/* where a walk, drive or deck crosses the bed, its fill runs down to meet it */
function bedFillOf(o){
  if(!(o.fill > 0)) return null;
  const paving = edgingBlocks(o).filter(b=>b.low), a = (o.rot||0)*DEG;
  return fillOf(o, paving.length ? (x, y)=>{ const q = rot2(x, y, a); const px = o.x + q.x, py = o.y + q.y;
    let d = Infinity;
    for(const {poly} of paving){
      if(pointInPoly(poly, px, py)) return 0;
      poly.forEach((p, i)=>{ const n = poly[(i + 1)%poly.length]; d = Math.min(d, distToSeg(px, py, p.x, p.y, n.x, n.y).d); });
    }
    return d; } : null,
    paving.length ? edgingBlockKey(o, paving) : "");
}
/* What anything standing in the yard stands on: the lawn, or a bed's fill. */
function surfaceHeight(x, y){
  let up = 0;
  for(const o of S.objects){
    if(!isPlanting(o) || !(o.fill > 0)) continue;
    const l = localOf(o, x, y), F = bedFillOf(o);
    if(F) up = Math.max(up, F.at(l.x, l.y));
  }
  return groundHeight(x, y) + up;
}
const standHeight = o=>o.type === "tree" ? surfaceHeight(o.x, o.y) : TERR?.level.get(o.id) ?? groundHeight(o.x, o.y);
const edgingBlockKey = (o, blocks = edgingBlocks(o))=>blocks.length
  ? JSON.stringify([o.x, o.y, o.rot||0, blocks.map(b=>b.poly.map(p=>[rnd(p.x, 2), rnd(p.y, 2)]))]) : "";
const hasEdging = o=>!!o.edging && edgingSpec(o.edging).style !== "none" && (isPlanting(o) || (o.type === "tree" && o.mulchRing));
/* after things have moved: re-lay any edging whose buildings or paving changed */
function syncEdging(){
  /* a building that moved took its level pad with it */
  if(refreshTerrain()){ buildGround(); buildFence(); updateSelection(); scheduleCompute(); }
  for(const o of S.objects){
    if(!meshes.has(o.id)) continue;
    const m = meshes.get(o.id), y = standHeight(o);
    if(Math.abs(m.position.y - y) > .001){ m.position.y = y; markShadows(); }
    if((m.userData.landKey || "") !== landKey(o)){ rebuildObject(o); continue; }
    if(!hasEdging(o) && !(isPlanting(o) && o.fill > 0)) continue;
    if(meshes.get(o.id).userData.edgingBlocks !== edgingBlockKey(o)) rebuildObject(o);
  }
  forgetEdging(new Set(S.objects.filter(hasEdging).map(o=>o.id)));
}
function buildTree(o, draft = false){
  const grp = new THREE.Group();
  /* the tree at its size on the plan's date */
  const t = grown(o);
  grp.userData.growKey = [t.height, t.spread, t.density, t.crownBase].join("|");
  const {cb, top, R, fn} = treeCrown(t);
  const bare = !t.evergreen && !leafOn(t);
  const trunkR = Math.max(.16, t.height*.0135);

  if(S.simple){ buildTreeSimple(grp, t, {cb, top, R, fn}, landOf(o)); return grp; }
  if(o.mulchRing){
    /* a circle of mulch round the trunk, as wide as its panel says */
    const r = mulchRingDia(o)/2, ring = new THREE.Mesh(landKey(o) ? new THREE.RingGeometry(0, r, 48, Math.ceil(r)) : new THREE.CircleGeometry(r, 48), mulchRingMaterial());
    ring.rotation.x = -Math.PI/2; ring.position.y = .045;
    if(landKey(o)) drape({children:[ring]}, landOf(o));
    ring.receiveShadow = true;
    ring.raycast = ()=>{};
    grp.add(ring);
    const edging = buildEdging(ringOutline(o), o.edging, {...edgingCtx(o), y:.05, surface:mulchHeapMaterial()});
    if(edging) grp.add(edging);
  }

  const sh = SHAPES[t.shape] || SHAPES.round;
  grp.add(trees.build(t, {bare, draft, season:seasonNow(t), crownBase:crownBaseFt(t)/Math.max(1, t.height), profile:sh.r}));

  return grp;
}

/* ---------- outlines to geometry ---------- */
function polyShape(poly){
  const s = new THREE.Shape();
  poly.forEach((p,i)=> i ? s.lineTo(p.x, -p.y) : s.moveTo(p.x, -p.y));
  s.closePath();
  return s;
}
function extrudePoly(poly, depth){
  const g = new THREE.ExtrudeGeometry(polyShape(poly), {depth, bevelEnabled:false, curveSegments:1});
  g.rotateX(-Math.PI/2);
  return g;
}
function flatPoly(poly){
  const g = new THREE.ShapeGeometry(polyShape(poly));
  g.rotateX(-Math.PI/2);
  return g;
}
/* A hip over a rectangle: every side slopes the same and the long way keeps a
   ridge, so a 46 x 28 house gets 18 ft of it and a square comes to a point. */
function rectHipRoof(poly, peak){
  const [a, b, , d] = poly, W = Math.hypot(b.x-a.x, b.y-a.y), D = Math.hypot(d.x-a.x, d.y-a.y);
  if(W < D) return rectHipRoof([poly[1], poly[2], poly[3], poly[0]], peak);
  const u = {x:(b.x-a.x)/W, y:(b.y-a.y)/W}, n = {x:(d.x-a.x)/D, y:(d.y-a.y)/D};
  const half = D/2, slope = Math.hypot(half, peak)/half;
  const at = (s, t, y)=>[a.x + u.x*s + n.x*t, y, a.y + u.y*s + n.y*t];
  const A = [0, 0], B = [W, 0], C = [W, D], E = [0, D], R0 = [half, half], R1 = [W - half, half];
  const faces = [
    {pts:[A, B, R1, R0], uv:p=>[p[0], p[1]*slope]},
    {pts:[B, C, R1],     uv:p=>[p[1], (W - p[0])*slope]},
    {pts:[C, E, R0, R1], uv:p=>[-p[0], (D - p[1])*slope]},
    {pts:[E, A, R0],     uv:p=>[-p[1], p[0]*slope]}];
  const v = [], uv = [], turned = u.x*n.y - u.y*n.x < 0;
  for(const f of faces) for(let i = 1; i < f.pts.length - 1; i++){
    const t = [f.pts[0], f.pts[i], f.pts[i+1]];
    for(const p of turned ? t : [t[0], t[2], t[1]]){ v.push(...at(p[0], p[1], p === R0 || p === R1 ? peak : 0)); uv.push(...f.uv(p)); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(v,3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv,2));
  g.computeVertexNormals();
  return g;
}
const isRect = poly=>{
  if(poly.length !== 4) return false;
  const [a, b, c, d] = poly, W = Math.hypot(b.x-a.x, b.y-a.y), D = Math.hypot(d.x-a.x, d.y-a.y);
  return W > .5 && D > .5 && Math.hypot(a.x+c.x-b.x-d.x, a.y+c.y-b.y-d.y) < .05
    && Math.abs((b.x-a.x)*(d.x-a.x) + (b.y-a.y)*(d.y-a.y)) < .01*W*D;
};
function hipRoof(poly, peak, overhang){
  if(isRect(poly)) return rectHipRoof(scaledPoly(poly, overhang), peak);
  const c = polyCentroid(poly);
  let avg = 0;
  for(const p of poly) avg += Math.hypot(p.x-c.x, p.y-c.y);
  avg = Math.max(.5, avg/poly.length);
  const s = 1 + overhang/avg;
  const outer = poly.map(p=>({x:c.x+(p.x-c.x)*s, y:c.y+(p.y-c.y)*s}));
  const topR  = poly.map(p=>({x:c.x+(p.x-c.x)*.42, y:c.y+(p.y-c.y)*.42}));
  const v = [], uv = [];
  const P = (q,yy)=>[q.x, yy, q.y];
  const tri = (a,b,cc, ua,ub,uc)=>{
    v.push(a[0],a[1],a[2], b[0],b[1],b[2], cc[0],cc[1],cc[2]);
    uv.push(ua[0],ua[1], ub[0],ub[1], uc[0],uc[1]);
  };
  for(let i=0;i<poly.length;i++){
    const j = (i+1)%poly.length;
    const w = Math.hypot(outer[j].x-outer[i].x, outer[j].y-outer[i].y);
    const sl = Math.hypot(topR[i].x-outer[i].x, topR[i].y-outer[i].y, peak);
    tri(P(outer[i],0), P(outer[j],0), P(topR[j],peak), [0,0],[w,0],[w,sl]);
    tri(P(outer[i],0), P(topR[j],peak), P(topR[i],peak), [0,0],[w,sl],[0,sl]);
  }
  for(let i=1;i<poly.length-1;i++)
    tri(P(topR[0],peak), P(topR[i],peak), P(topR[i+1],peak),
        [topR[0].x,topR[0].y],[topR[i].x,topR[i].y],[topR[i+1].x,topR[i+1].y]);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(v,3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv,2));
  g.computeVertexNormals();
  return g;
}
/* ---------- building details ----------
   Foundation, corner boards, fascia and soffit, windows and a door, generated
   for any outline and merged per material so a house costs a handful of draw
   calls. Coordinates are the building's local plan (x, y) → scene (x, z). */
const MAT_TRIM = new THREE.MeshStandardMaterial({color:0xf1eee7, roughness:.55, metalness:0});
const MAT_GLASS = new THREE.MeshStandardMaterial({color:0x1b2733, roughness:.06, metalness:.85, envMapIntensity:1.4});
const MAT_FOUND = new THREE.MeshStandardMaterial({color:0x8d887e, roughness:.95, metalness:0});
const MAT_DOOR = new THREE.MeshStandardMaterial({color:0x34414d, roughness:.45, metalness:0});
const _m4 = new THREE.Matrix4(), _q4 = new THREE.Quaternion(), _up4 = new THREE.Vector3(0,1,0);
function placedBox(w, h, d, x, y, z, rotY){
  const g = new THREE.BoxGeometry(w, h, d);
  _q4.setFromAxisAngle(_up4, rotY);
  g.applyMatrix4(_m4.compose(new THREE.Vector3(x, y, z), _q4, new THREE.Vector3(1,1,1)));
  return g;
}
function scaledPoly(poly, grow){
  const c = polyCentroid(poly);
  let avg = 0;
  for(const p of poly) avg += Math.hypot(p.x-c.x, p.y-c.y);
  avg = Math.max(.5, avg/poly.length);
  const s = 1 + grow/avg;
  return poly.map(p=>({x:c.x+(p.x-c.x)*s, y:c.y+(p.y-c.y)*s}));
}
function buildingDetails(o, F, overhang){
  const parts = {trim:[], frame:[], glass:[], found:[], door:[], garage:[]};
  const poly = F.poly, eave = F.eave;

  /* foundation band, a hand's width proud of the siding */
  parts.found.push(extrudePoly(scaledPoly(poly, .12), .9));

  if(F.gable) parts.trim.push(...gableTrim(F, overhang));
  else {
    /* fascia board and soffit around the roof edge */
    const outer = scaledPoly(poly, overhang);
    for(let i=0;i<outer.length;i++){
      const A = outer[i], B = outer[(i+1)%outer.length], len = Math.hypot(B.x-A.x, B.y-A.y);
      parts.trim.push(placedBox(len+.1, .75, .14, (A.x+B.x)/2, eave-.28, (A.y+B.y)/2, -Math.atan2(B.y-A.y, B.x-A.x)));
    }
    /* soffit: the roof-edge outline, facing down */
    const soffit = flatPoly(outer).toNonIndexed();
    const sp = soffit.attributes.position, sn = soffit.attributes.normal;
    for(let i=0;i<sp.count;i+=3){
      const x = sp.getX(i+1), y = sp.getY(i+1), z = sp.getZ(i+1);
      sp.setXYZ(i+1, sp.getX(i+2), sp.getY(i+2), sp.getZ(i+2));
      sp.setXYZ(i+2, x, y, z);
    }
    for(let i=0;i<sn.count;i++) sn.setXYZ(i, 0, -1, 0);
    soffit.translate(0, eave-.02, 0);
    parts.trim.push(soffit);
  }
  /* corner board at the start of every wall, up to the roof */
  for(const e of F.edges){
    const top = F.top(e, 0);
    parts.trim.push(placedBox(.5, top-.9, .5, e.A.x, .9 + (top-.9)/2, e.A.y, -Math.atan2(e.dy, e.dx)));
  }
  for(const op of houseOpenings(o, F)) openingParts(F, op, parts);

  const grp = new THREE.Group();
  const mats = {trim:flatMat(houseColor(o, "trimColor"), .55), frame:flatMat(houseColor(o, "frameColor"), .5), glass:MAT_GLASS, found:MAT_FOUND,
                door:flatMat(houseColor(o, "doorColor"), .45), garage:flatMat(houseColor(o, "garageColor"), .6)};
  for(const key in parts){
    if(!parts[key].length) continue;
    const geos = parts[key].map(g=>{ const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute("uv"); return n; });
    const m = new THREE.Mesh(mergeGeometries(geos, false), mats[key]);
    m.castShadow = key !== "glass"; m.receiveShadow = true;
    grp.add(m);
  }
  return grp;
}
function buildStructure(o){
  const grp = new THREE.Group(), F = houseFrame(o);
  const overhang = Math.min(1.6, F.eave*.12);
  const walls = new THREE.Mesh(wallGeometry(F), S.simple ? MAT_SIMPLE_HOUSE : wallMaterial(o));
  walls.castShadow = walls.receiveShadow = true;
  grp.add(walls);
  const roofMat = S.simple ? MAT_SIMPLE_HOUSE : roofMaterial(o);
  let roof;
  if(F.gable) roof = new THREE.Mesh(gableRoofGeometry(F, overhang), roofMat);
  else { roof = new THREE.Mesh(hipRoof(F.poly, F.peak, overhang), roofMat); roof.position.y = F.eave; }
  roof.castShadow = roof.receiveShadow = true;
  grp.add(roof);
  if(S.simple){ addWire(grp, walls, WIRE.structure); addWire(grp, roof, WIRE.structure); }
  else grp.add(buildingDetails(o, F, overhang));
  return grp;
}
function deckHeight(o){ return Math.max(.1, o.height ?? .5); }
const SURFACES = {concrete:"Broom-finished concrete", pavers:"Concrete pavers", wood:"Wood decking"};
function deckSurface(o){ return SURFACES[o.surface] ? o.surface : /patio/i.test(o.name||"") ? "concrete" : "wood"; }
/* One shared material per surface; top-face UVs are in feet. */
const deckMats = {};
function deckMaterial(kind){
  if(deckMats[kind]) return deckMats[kind];
  let mat;
  if(kind === "concrete"){
    const t = concreteTile();
    for(const x of [t.map, t.roughnessMap, t.normalMap]) x.repeat.set(1/5, 1/5);   // 5 ft control joints
    mat = new THREE.MeshStandardMaterial({...t, roughness:1, metalness:0});
  } else if(kind === "pavers"){
    const t = paverTextures();
    for(const x of [t.map, t.normalMap]) x.repeat.set(1/5.3, 1/5.3);                 // 8 in × 16 in pavers
    mat = new THREE.MeshStandardMaterial({...t, roughness:.9, metalness:0});
  } else mat = new THREE.MeshStandardMaterial({map:TEX.deck, roughness:.85, metalness:0});
  return deckMats[kind] = mat;
}
function buildDeck(o){
  const poly = o.poly && o.poly.length > 2 ? o.poly : rectPoly(16,12);
  const H = deckHeight(o);
  const mat = S.simple ? MAT_SIMPLE.deck : deckMaterial(deckSurface(o));
  /* level on top; on a slope its sides reach down to the lowest ground */
  const land = landOf(o), d0 = groundHeight(o.x, o.y) - standHeight(o);
  const drop = landKey(o) ? Math.max(0, -Math.min(...poly.map(p=>land(p.x, p.y) + d0))) + .2 : 0;
  const m = new THREE.Mesh(extrudePoly(poly, H + drop), mat);
  if(drop) m.geometry.translate(0, -drop, 0);
  m.castShadow = m.receiveShadow = true;
  const grp = new THREE.Group();
  grp.add(m);
  if(S.simple) addWire(grp, m, WIRE.deck);
  /* anything you could fall off gets a rail, which also throws a real shadow */
  else if(H >= 2){
    const rail = new THREE.Group();
    const postMat = new THREE.MeshStandardMaterial({color:0x6d543a, roughness:.9, metalness:0});
    const n = poly.length;
    for(let i=0;i<n;i++){
      const A = poly[i], B = poly[(i+1)%n];
      const len = Math.hypot(B.x-A.x, B.y-A.y);
      const steps = Math.max(1, Math.round(len/6));
      for(let k=0;k<steps;k++){
        const f = k/steps, px = A.x+(B.x-A.x)*f, py = A.y+(B.y-A.y)*f;
        const post = new THREE.Mesh(new THREE.BoxGeometry(.3, 3.2, .3), postMat);
        post.position.set(px, H+1.6, py);
        post.castShadow = true;
        rail.add(post);
      }
      const top = new THREE.Mesh(new THREE.BoxGeometry(len, .22, .3), postMat);
      top.position.set((A.x+B.x)/2, H+3.15, (A.y+B.y)/2);
      top.rotation.y = -Math.atan2(B.y-A.y, B.x-A.x);
      top.castShadow = true;
      rail.add(top);
    }
    grp.add(rail);
  }
  return grp;
}
/* paving that follows the land: a thin sheet with its edges turned down */
function laidSlab(poly, thick, land){
  const top = fillGeometry(poly, flatSheet(poly), land, thick).toNonIndexed();
  const pos = [], uv = [], out = poly.reduce((a, p, i)=>{ const q = poly[(i + 1)%poly.length]; return a + p.x*q.y - q.x*p.y; }, 0) > 0;
  poly.forEach((p, i)=>{
    const q = poly[(i + 1)%poly.length], L = Math.hypot(q.x - p.x, q.y - p.y), n = Math.max(1, Math.ceil(L/1.5));
    for(let k = 0; k < n; k++){
      const at = t=>{ const x = p.x + (q.x - p.x)*t, y = p.y + (q.y - p.y)*t, h = land(x, y); return [[x, h + thick, y, L*t, thick], [x, h - .1, y, L*t, 0]]; };
      const [A, a] = at(k/n), [B, b] = at((k + 1)/n);
      for(const v of out ? [A, B, a, B, b, a] : [A, a, B, B, a, b]){ pos.push(v[0], v[1], v[2]); uv.push(v[3], v[4]); }
    }
  });
  const side = new THREE.BufferGeometry();
  side.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  side.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  side.computeVertexNormals();
  return mergeGeometries([top, side], false);
}
function buildPaved(o){
  const preset = PAVING[o.type], grp = new THREE.Group();
  const poly = o.poly?.length > 2 ? o.poly : rectPoly(preset.w,preset.h);
  const slab = new THREE.Mesh(landKey(o) ? laidSlab(poly, .12, landOf(o)) : extrudePoly(poly,.12),S.simple ? MAT_SIMPLE[o.type] : MAT_PAVING[o.type]);
  slab.receiveShadow = true;
  grp.add(slab);
  if(S.simple) addWire(grp,slab,preset.wire);
  return grp;
}
function buildBed(b){
  const grp = new THREE.Group();
  const wall = .55;
  /* four boards round an open middle */
  const t = Math.min(.25, b.w/4, b.h/4), full = fillAmount(b);
  /* on a slope the box stays level: clear of the high side, its boards reaching down on the low one */
  const land = landOf(b), corners = landKey(b) ? rectPoly(b.w, b.h).map(p=>land(p.x, p.y)) : [0];
  const up = Math.max(...corners), drop = up - Math.min(...corners) + (landKey(b) ? .1 : 0);
  for(const [w, d, x, z] of [[b.w, t, 0, -b.h/2 + t/2], [b.w, t, 0, b.h/2 - t/2], [t, b.h - 2*t, -b.w/2 + t/2, 0], [t, b.h - 2*t, b.w/2 - t/2, 0]]){
    const board = new THREE.Mesh(new THREE.BoxGeometry(w, wall + drop, d), S.simple ? MAT_SIMPLE.bed : MAT_TIMBER);
    board.position.set(x, up + (wall - drop)/2, z);
    board.castShadow = board.receiveShadow = true;
    grp.add(board);
    if(S.simple) addWire(grp, board, WIRE.bed);
  }
  const soilMat = S.simple ? MAT_SIMPLE.soil
    : new THREE.MeshStandardMaterial({roughness:1, metalness:0});
  if(!S.simple && TEX.soil){
    soilMat.map = TEX.soil.clone(); soilMat.map.needsUpdate = true;
    soilMat.map.repeat.set(Math.max(1,b.w/6), Math.max(1,b.h/6));
  }
  /* soil from nearly empty to brim full, sloping up to the middle */
  const iw = b.w - 2*t + .02, ih = b.h - 2*t + .02, slope = Math.min(4, iw/2, ih/2), crown = crownHeight(full, slope);
  const sg = new THREE.PlaneGeometry(iw, ih, Math.min(80, Math.max(8, Math.round(iw*3))), Math.min(80, Math.max(8, Math.round(ih*3))));
  sg.rotateX(-Math.PI/2);
  for(let q = sg.attributes.position, i = 0; i < q.count; i++){
    const d = Math.min(iw/2 - Math.abs(q.getX(i)), ih/2 - Math.abs(q.getZ(i)));
    q.setY(i, crown*crownShape(full, d/slope));
  }
  sg.computeVertexNormals();
  const soil = new THREE.Mesh(sg, soilMat);
  soil.position.y = up + .06 + (wall - .09)*Math.min(1, full);
  soil.receiveShadow = true;
  grp.add(soil);
  return grp;
}

/* ---------- fence, by style, per side ---------- */
function buildFence(){
  if(fenceGroup){ scene.remove(fenceGroup); disposeTree(fenceGroup); fenceGroup = null; }
  const sides = ensureFenceSides();
  markShadows();
  if(!S.fence.on || S.fence.height <= 0 || !sides.some(Boolean)) return;
  const segs = fenceSegments();
  if(!segs.length) return;
  fenceGroup = fenceMeshGroup(segs, S.fence.style, S.fence.height, TERR ? groundHeight : null);
  scene.add(fenceGroup);
  markShadows();
}
/* Fence runs as meshes, by style. segs: [{A, B, len, mx, my, i}] in the
   group's own coordinates. Shared by the property-line fence and by fences
   drawn anywhere in the yard. */
function fenceMeshGroup(segs, style, H, land){
  const g = fenceParts(segs, style, H, !!land);
  if(land) drape(g, land);
  return g;
}
function fenceParts(segs, style, H, bend){
  const cuts = s=>bend ? Math.ceil(s.len/2) : 1;       // joints for long pieces to bend at
  const st = FENCE_STYLES[style] || FENCE_STYLES.picket;
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({color:st.color, roughness:st.rough, metalness:st.metal});

  if(S.simple){
    /* one flat panel per side plus its outline — enough to read height and position */
    const smat = new THREE.MeshStandardMaterial({color:0x2b3a33, roughness:1, metalness:0,
      transparent:true, opacity:.5});
    for(const s of segs){
      const box = new THREE.BoxGeometry(s.len, H, .18, cuts(s));
      const m = new THREE.Mesh(box, smat);
      m.position.set(s.mx, H/2, s.my);
      m.rotation.y = -Math.atan2(s.B.y-s.A.y, s.B.x-s.A.x);
      m.castShadow = st.dens > .6; m.receiveShadow = true;
      g.add(m);
      const w = wireOf(box, 0x86e0c0, .55);
      w.position.copy(m.position); w.rotation.copy(m.rotation); w.renderOrder = 4;
      g.add(w);
    }
    return g;
  }

  if(st.kind === "picket" || st.kind === "mesh"){
    const gap = st.kind === "mesh" ? .22 : .42;
    const wdt = st.kind === "mesh" ? .035 : .055;
    let total = 0;
    for(const s of segs) total += Math.floor(s.len/gap);
    if(total > 0){
      const pick = new THREE.InstancedMesh(new THREE.BoxGeometry(wdt, H*.94, wdt), mat, total);
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(1,1,1);
      const up = new THREE.Vector3(0,1,0);
      let k = 0;
      for(const s of segs){
        const n = Math.floor(s.len/gap);
        q.setFromAxisAngle(up, -Math.atan2(s.B.y-s.A.y, s.B.x-s.A.x));
        for(let i=0;i<n;i++){
          const f = (i+.5)/n;
          m.compose(new THREE.Vector3(s.A.x+(s.B.x-s.A.x)*f, H*.47+.06, s.A.y+(s.B.y-s.A.y)*f), q, sc);
          pick.setMatrixAt(k++, m);
        }
      }
      pick.instanceMatrix.needsUpdate = true;
      g.add(pick);
    }
  }
  for(const s of segs){
    const ang = -Math.atan2(s.B.y-s.A.y, s.B.x-s.A.x);
    const mx = s.mx, mz = s.my;
    if(st.kind === "panel"){
      const panel = new THREE.Mesh(new THREE.BoxGeometry(s.len, H, .16, cuts(s)), mat);
      panel.position.set(mx, H/2, mz); panel.rotation.y = ang;
      panel.castShadow = panel.receiveShadow = true; g.add(panel);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(s.len, .12, .3, cuts(s)), mat);
      cap.position.set(mx, H+.06, mz); cap.rotation.y = ang;
      cap.castShadow = true; g.add(cap);
    } else if(st.kind === "hedge"){
      const hedgeMat = new THREE.MeshStandardMaterial({color:st.color, roughness:1, metalness:0, flatShading:true});
      const hd = new THREE.Mesh(new THREE.BoxGeometry(s.len, H, 2.2, Math.max(2,Math.round(s.len/3)), 3, 2), hedgeMat);
      const pa = hd.geometry.attributes.position, rr = mulberry(s.i*31+7);
      for(let i=0;i<pa.count;i++)
        pa.setXYZ(i, pa.getX(i)+(rr()-.5)*.5, pa.getY(i)+(rr()-.5)*.4, pa.getZ(i)+(rr()-.5)*.55);
      hd.geometry.computeVertexNormals();
      hd.position.set(mx, H/2, mz); hd.rotation.y = ang;
      hd.castShadow = hd.receiveShadow = true; g.add(hd);
      continue;
    } else {
      const rails = st.kind === "rail" ? [H*.35, H*.75] : [H*.14, H*.93];
      for(const ry of rails){
        const rail = new THREE.Mesh(new THREE.BoxGeometry(s.len, st.kind === "rail" ? .22 : .14,
                                                          st.kind === "rail" ? .16 : .085, cuts(s)), mat);
        rail.position.set(mx, ry, mz); rail.rotation.y = ang;
        rail.castShadow = true; g.add(rail);
      }
    }
    const posts = Math.max(1, Math.round(s.len/(st.kind === "rail" ? 9 : 7)));
    for(let i=0;i<=posts;i++){
      const f = i/posts;
      const pw = st.kind === "rail" ? .28 : .16;
      const post = new THREE.Mesh(new THREE.BoxGeometry(pw, H+.3, pw), mat);
      post.position.set(s.A.x+(s.B.x-s.A.x)*f, (H+.3)/2, s.A.y+(s.B.y-s.A.y)*f);
      post.rotation.y = ang;
      post.castShadow = post.receiveShadow = true; g.add(post);
    }
  }
  return g;
}

/* A fence drawn anywhere: an open run of posts through its points. */
function fenceObjSegs(o, world = false){
  const P = world ? worldPoly(o) : o.poly, out = [];
  for(let i=0;i<P.length-1;i++){
    const A = P[i], B = P[i+1], len = Math.hypot(B.x-A.x, B.y-A.y);
    if(len < .3) continue;
    out.push({i, A, B, len, mx:(A.x+B.x)/2, my:(A.y+B.y)/2});
  }
  return out;
}
function fenceLength(o){ return fenceObjSegs(o).reduce((t,s)=>t+s.len, 0); }
function buildFenceObj(o){
  const segs = fenceObjSegs(o), H = Math.max(.5, o.height ?? 5);
  const land = landKey(o) ? landOf(o) : null, g = segs.length ? fenceMeshGroup(segs, o.style, H, land) : new THREE.Group(), picks = new THREE.Group();
  /* thin pickets are hard to click: an invisible slab per run picks the fence */
  for(const s of segs){
    const pick = new THREE.Mesh(new THREE.BoxGeometry(s.len, H, 1.6, land ? Math.ceil(s.len/2) : 1), new THREE.MeshBasicMaterial({visible:false}));
    pick.position.set(s.mx, H/2, s.my);
    pick.rotation.y = -Math.atan2(s.B.y-s.A.y, s.B.x-s.A.x);
    picks.add(pick);
  }
  if(land) drape(picks, land);
  g.add(...picks.children);
  return g;
}

/* ---------- ground, boundary, grid ---------- */
let lawnTex = null;
const stripeUniform = {value:new THREE.Vector2(1, 0)};
function lawnMaterial(repeat, stripes){
  lawnTex ??= lawnTextures(1);
  const map = lawnTex.map.clone(), normalMap = lawnTex.normalMap.clone();
  for(const t of [map, normalMap]){ t.repeat.set(repeat, repeat); t.needsUpdate = true; }
  const mat = new THREE.MeshStandardMaterial({map, normalMap,
    normalScale:new THREE.Vector2(.8,.8), roughness:.95, metalness:0});
  /* world-space colour drift hides the texture repeat; mowing stripes run
     along the grid's axis, 6 ft wide (coords in feet) */
  const detail = lawnDetail();
  mat.onBeforeCompile = shader=>{
    shader.uniforms.uStripe = stripeUniform;
    shader.uniforms.uDetail = {value: detail.map};
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vGroundXZ;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvGroundXZ = (modelMatrix * vec4(position, 1.0)).xz;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vGroundXZ;\nuniform vec2 uStripe;\nuniform sampler2D uDetail;")
      .replace("#include <map_fragment>", `#include <map_fragment>
        vec2 gp = vGroundXZ * .3048;
        float macro = sin(gp.x*.071 + sin(gp.y*.053)*2.) * sin(gp.y*.067 + sin(gp.x*.041)*2.);
        float micro = sin(gp.x*.37 + gp.y*.21) * sin(gp.y*.31 - gp.x*.17);
        diffuseColor.rgb *= .92 + .1*macro + .04*micro;
        // Scanned turf (clover, thin spots, blade clumps) as detail over the base lawn.
        vec3 det = texture2D(uDetail, vGroundXZ / 9.0).rgb;
        vec3 det2 = texture2D(uDetail, vGroundXZ / 31.0 + .37).rgb;
        float dl = dot(det, vec3(.2126, .7152, .0722)) / .2;
        diffuseColor.rgb *= mix(1., clamp(.55 + .45*dl, .6, 1.35), .55);
        float patchy = smoothstep(.15, .55, .5 + .5*sin(gp.x*.11 + det2.r*6.) * sin(gp.y*.09 - det2.g*5.));
        diffuseColor.rgb = mix(diffuseColor.rgb, det2 * vec3(.95, 1.05, .8) * 1.1, .18 * patchy);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*vec3(1.06,1.,.84), .5 + .5*macro);
        float along = dot(vGroundXZ, vec2(-uStripe.y, uStripe.x));
        float stripe = smoothstep(-.15, .15, sin(along * 3.14159 / 6.));
        diffuseColor.rgb *= mix(1., mix(.965, 1.035, stripe), ${stripes ? "1." : "0."});`);
  };
  return mat;
}
/* the lawn on a slope: the same triangles the heights are read from */
function laidLawn(){ return fillGeometry(S.boundary, flatSheet(S.boundary), groundHeight, 0, TERR.g); }
/* open country round a sloping lot: it meets the property line and eases back to level */
function laidApron(){
  const c = polyCentroid(S.boundary), ring = [], out = [0, 3, 8, 16, 30, 50, 80, 120, 170, 1300], pos = [], uv = [], nor = [], idx = [];
  S.boundary.forEach((p, i)=>{ const q = S.boundary[(i + 1)%S.boundary.length], n = Math.max(1, Math.ceil(Math.hypot(q.x - p.x, q.y - p.y)/3)); for(let k = 0; k < n; k++) ring.push({x:p.x + (q.x - p.x)*k/n, y:p.y + (q.y - p.y)*k/n}); });
  for(const p of ring){
    const dx = p.x - c.x, dy = p.y - c.y, L = Math.hypot(dx, dy) || 1;
    for(const d of out){ const x = p.x + dx/L*d, y = p.y + dy/L*d; pos.push(x, groundHeight(x, y) - .09, y); uv.push(x/2600 + .5, .5 - y/2600); nor.push(0, 1, 0); }
  }
  const n = ring.length, m = out.length, flip = ring.reduce((a, p, i)=>{ const q = ring[(i + 1)%n]; return a + p.x*q.y - q.x*p.y; }, 0) > 0;
  for(let i = 0; i < n; i++) for(let k = 0; k < m - 1; k++){
    const a = i*m + k, b = ((i + 1)%n)*m + k;
    idx.push(...flip ? [a, b, a + 1, b, b + 1, a + 1] : [a, a + 1, b, b, a + 1, b + 1]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}
function buildGround(){
  refreshTerrain();
  if(groundMesh){ scene.remove(groundMesh); groundMesh.geometry.dispose(); }
  if(!lawnMat){ lawnMat = lawnMaterial(1/6.5, true); apronMat = lawnMaterial(2600/6.5, false); apronMat.color.setRGB(.9,.92,.86); }
  const mat = S.simple
    ? new THREE.MeshStandardMaterial({color:0x1d2731, roughness:1, metalness:0})
    : lawnMat;
  groundMesh = new THREE.Mesh(TERR ? laidLawn() : flatPoly(S.boundary), mat);
  groundMesh.receiveShadow = true;
  groundMesh.name = "ground";
  scene.add(groundMesh);
  let apron = scene.getObjectByName("apron");
  if(!apron){
    apron = new THREE.Mesh(new THREE.BufferGeometry(), apronMat);
    apron.name = "apron";
    apron.receiveShadow = true;
    scene.add(apron);
  }
  if(TERR || apron.userData.laid !== false){
    apron.geometry.dispose();
    apron.geometry = TERR ? laidApron() : new THREE.PlaneGeometry(2600,2600).rotateX(-Math.PI/2).translate(0, -.09, 0);
    apron.userData.laid = !!TERR;
  }
  apron.material = S.simple ? new THREE.MeshStandardMaterial({color:0x11171d, roughness:1}) : apronMat;
  buildEdgeLine();
  buildGrid();
  buildContours();
  applyStage();
  markShadows();
}
/* Diorama: the lot as a model cut from the earth, on a studio plinth.
   Landscape: open country under the sky photo. */
function stageOn(){ return prefs.stage === "diorama" && !S.simple && !flying(); }
function applyStage(){
  if(!diorama) return;
  const on = stageOn();
  diorama.setVisible(on);
  if(on) diorama.build(S.boundary, TERR && {at:groundHeight, min:TERR.min});
  sky.setStage(on ? backdrop : null);
  const apron = scene.getObjectByName("apron");
  if(apron) apron.visible = !on;
  sunPath.setVisible(!S.simple && prefs.sunPath !== false);
  post?.setStage(on, activeView === "vplan");
  skyKey = null;
  markShadows(); markDirty();
}
/* Direction to the sun in world space (x east-ish, z south-ish, y up), with house angle applied. */
function sunDirOf(sp){
  const azRel = (sp.az - S.north)*DEG;
  const ce = Math.cos(sp.el*DEG), se = Math.sin(sp.el*DEG);
  return new THREE.Vector3(Math.sin(azRel)*ce, se, -Math.cos(azRel)*ce).normalize();
}
function buildSunPath(){
  if(!sunPath) return;
  const {rise, set, polar} = dayEdges();
  const samples = [];
  if(polar !== "night"){
    for(let m = Math.floor(rise); m <= Math.ceil(set); m += 5){
      samples.push({dir: sunDirOf(solarPos(m)), hour: Math.floor(m/60) !== Math.floor((m-5)/60)});
    }
  }
  const b = yardBounds();
  sunPath.build(new THREE.Vector3(b.cx, 0, b.cy), Math.max(b.w, b.h)*.62, samples);
  sunPath.setSun(sunDirOf(solarPos(S.minutes)));
}
function buildEdgeLine(){
  if(edgeLine){ helperGroup.remove(edgeLine); edgeLine.geometry.dispose(); edgeLine = null; }
  const pts = [], p = S.boundary;
  for(let i=0,j=p.length-1;i<p.length;j=i++) pts.push(p[j].x,0,p[j].y, p[i].x,0,p[i].y);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(laid(pts),3));
  edgeLine = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({
    color:0xffd79a, transparent:true, opacity:S.simple ? .9 : .55, depthWrite:false}));
  edgeLine.position.y = OVER + .01;
  helperGroup.add(edgeLine);
}
function buildGrid(){
  if(gridLines){ helperGroup.remove(gridLines); gridLines.geometry.dispose(); gridLines = null; }
  if(majorLines){ helperGroup.remove(majorLines); majorLines.geometry.dispose(); majorLines = null; }
  const ga = gridFrame().angle*DEG;
  stripeUniform.value.set(Math.cos(ga), Math.sin(ga));
  if(!S.showGrid || obsMode) return;   // the planning grid is a building aid
  const polygon = S.boundary.map(worldToGrid);
  const b = bbox(polygon), g = S.grid, pts = [], major = [], step = Math.max(.6, g/4);
  const add = (into,x0,y0,x1,y1)=>{
    const L = Math.hypot(x1-x0, y1-y0), n = Math.max(1, Math.ceil(L/step));
    for(let i=0;i<n;i++){
      const t0 = i/n, t1 = (i+1)/n;
      if(!pointInPoly(polygon, x0+(x1-x0)*(t0+t1)/2, y0+(y1-y0)*(t0+t1)/2)) continue;
      const A = gridToWorld({x:x0+(x1-x0)*t0,y:y0+(y1-y0)*t0});
      const B = gridToWorld({x:x0+(x1-x0)*t1,y:y0+(y1-y0)*t1});
      into.push(A.x,0,A.y, B.x,0,B.y);
    }
  };
  /* in the simple view every fifth line is called out, so the grid reads as a ruler */
  const isMajor = v => S.simple && Math.abs(v/(g*5) - Math.round(v/(g*5))) < 1e-6;
  for(let x = Math.ceil(b.x0/g)*g; x <= b.x1; x += g) add(isMajor(x)?major:pts, x, b.y0, x, b.y1);
  for(let y = Math.ceil(b.y0/g)*g; y <= b.y1; y += g) add(isMajor(y)?major:pts, b.x0, y, b.x1, y);
  const mk = (arr, opacity, color)=>{
    if(!arr.length) return null;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(laid(arr),3));
    const m = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({
      color, transparent:true, opacity, depthWrite:false}));
    m.position.y = OVER;
    helperGroup.add(m);
    return m;
  };
  gridLines = mk(pts, S.simple ? .34 : .05, 0xffffff);
  majorLines = mk(major, .8, 0x8fc4ff);
}

/* ---------- sun-hours overlay ---------- */
/* The overlay is drawn before ACES tone mapping, which would wash its ramp out.
   Pre-invert the tone curve so the colours land on screen as designed.
   (Mirrors three's ACESFilmicToneMapping.) */
const HEAT_GAIN = 4;
/* three.js / postprocessing AgX (Filament's, from Blender), for the heat-map LUT */
const mulCols = (m, v)=>[m[0][0]*v[0]+m[1][0]*v[1]+m[2][0]*v[2], m[0][1]*v[0]+m[1][1]*v[1]+m[2][1]*v[2], m[0][2]*v[0]+m[1][2]*v[1]+m[2][2]*v[2]];
const SRGB_TO_2020 = [[.6274,.0691,.0164],[.3293,.9195,.0880],[.0433,.0113,.8956]];
const R2020_TO_SRGB = [[1.6605,-.1246,-.0182],[-.5876,1.1329,-.1006],[-.0728,-.0083,1.1187]];
const AGX_IN = [[.856627153315983,.137318972929847,.11189821299995],[.0951212405381588,.761241990602591,.0767994186031903],[.0482516061458583,.101439036467562,.811302368396859]];
const AGX_OUT = [[1.1271005818144368,-.1413297634984383,-.14132976349843826],[-.11060664309660323,1.157823702216272,-.11060664309660294],[-.016493938717834573,-.016493938717834257,1.2519364065950405]];
function agxJS(c, exposure){
  let v = mulCols(AGX_IN, mulCols(SRGB_TO_2020, c.map(x=>x*exposure)));
  v = v.map(x=>{
    const l = clamp((Math.log2(Math.max(x, 1e-10)) + 12.47393)/(4.026069 + 12.47393), 0, 1);
    const x2 = l*l, x4 = x2*x2;
    return 15.5*x4*x2 - 40.14*x4*l + 31.96*x4 - 6.868*x2*l + .4298*x2 + .1191*l - .00232;
  });
  v = mulCols(AGX_OUT, v).map(x=>Math.pow(Math.max(0, x), 2.2));
  return mulCols(R2020_TO_SRGB, v).map(x=>clamp(x, 0, 1));
}
const toLin = u=>{ u /= 255; return u <= .04045 ? u/12.92 : Math.pow((u+.055)/1.055, 2.4); };
const toSRGB = l=>255*(l <= .0031308 ? l*12.92 : 1.055*Math.pow(l, 1/2.4) - .055);
/* sRGB display colour → sRGB texel that, times HEAT_GAIN and tone mapped, shows that colour */
function preToneMap(rgb, exposure){
  const want = rgb.map(toLin).map(x=>Math.min(x, .97));
  let L = want.slice();
  for(let i=0;i<24;i++){
    const got = agxJS(L, exposure);
    L = L.map((x,j)=>clamp(x*(want[j]+1e-4)/(got[j]+1e-4), 0, HEAT_GAIN));
  }
  return L.map(x=>clamp(toSRGB(x/HEAT_GAIN), 0, 255));
}
function heatTexture(){
  const {cols, rows, data, max, mask} = heat;
  const UP = 4, W = cols*UP, H = rows*UP;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d"), img = g.createImageData(W,H);
  const stops = [[29,36,69],[44,95,116],[201,154,54],[255,238,194]];
  const sample = (fx,fy)=>{
    const x = clamp(fx,0,cols-1.001), y = clamp(fy,0,rows-1.001);
    const x0 = Math.floor(x), y0 = Math.floor(y), tx = x-x0, ty = y-y0;
    const v00=data[y0*cols+x0], v10=data[y0*cols+x0+1], v01=data[(y0+1)*cols+x0], v11=data[(y0+1)*cols+x0+1];
    return (v00*(1-tx)+v10*tx)*(1-ty) + (v01*(1-tx)+v11*tx)*ty;
  };
  const inside = (fx,fy)=>mask[clamp(Math.round(fy),0,rows-1)*cols + clamp(Math.round(fx),0,cols-1)];
  const thr = S.fullSun;
  const exposure = renderer.toneMappingExposure || 1, lut = [];
  for(let i=0;i<=255;i++){
    const f = i/255*(stops.length-1), j = Math.min(stops.length-2, Math.floor(f)), k = f-j;
    lut.push(preToneMap([0,1,2].map(c=>stops[j][c]+(stops[j+1][c]-stops[j][c])*k), exposure));
  }
  const white = preToneMap([255,255,255], exposure);
  for(let py=0;py<H;py++) for(let px=0;px<W;px++){
    const fx = px/UP - .5, fy = py/UP - .5, o = (py*W+px)*4;
    if(!inside(fx,fy)){ img.data[o+3] = 0; continue; }
    const v = sample(fx,fy), t = clamp(v/Math.max(.001,max),0,1);
    let [R, G, Bb] = lut[Math.round(t*255)];
    const vr = sample(fx+1/UP, fy), vd = sample(fx, fy+1/UP);
    if((v-thr)*(vr-thr) < 0 || (v-thr)*(vd-thr) < 0) [R, G, Bb] = white;
    img.data[o]=R; img.data[o+1]=G; img.data[o+2]=Bb; img.data[o+3]=205;
  }
  g.putImageData(img,0,0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearFilter;
  return t;
}
function refreshHeat(){
  if(heatMesh){
    helperGroup.remove(heatMesh);
    if(heatMesh.material.map) heatMesh.material.map.dispose();
    heatMesh.material.dispose(); heatMesh.geometry.dispose(); heatMesh = null;
  }
  document.getElementById("legend").style.display = (S.heat && heat) ? "block" : "none";
  if(!S.heat || !heat) return;
  const mx = heat.x0 + (heat.cols-1)*heat.cell/2, my = heat.y0 + (heat.rows-1)*heat.cell/2;
  const heaped = S.objects.some(o=>isPlanting(o) && o.fill > 0), fine = heaped || TERR ? 2 : 0;
  const geo = new THREE.PlaneGeometry(heat.cols*heat.cell, heat.rows*heat.cell, heat.cols*fine || 1, heat.rows*fine || 1);
  geo.rotateX(-Math.PI/2);
  if(heaped || TERR){
    /* drape it over the beds, a little proud so no stone or slope hides it */
    const q = geo.attributes.position;
    for(let i = 0; i < q.count; i++){ const x = q.getX(i) + mx, y = q.getZ(i) + my, h = surfaceHeight(x, y); q.setY(i, TERR || h > .01 ? h + .1 : 0); }
  }
  heatMesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
    map:heatTexture(), color:new THREE.Color(HEAT_GAIN, HEAT_GAIN, HEAT_GAIN), transparent:true, opacity:.82, depthWrite:false}));
  heatMesh.position.set(mx, OVER + .03, my);
  heatMesh.renderOrder = 2;
  helperGroup.add(heatMesh);
  document.getElementById("legmax").textContent = heat.max.toFixed(1)+" h";
  document.getElementById("legline").textContent = S.fullSun+" h line";
}

/* ---------- the aerial photo under the plan ----------
   Drawn from map tiles each time; only the switch and sliders are saved.
   `over` lays it over the yard in plan view, to trace against. */
let aerial = null, aerialMesh = null, aerialJob = 0;
function aerialKey(){ const r = S.mapRef; return r && JSON.stringify([r.lat, r.lon, r.x, r.y, r.north ?? S.north, S.boundary]); }
async function refreshAerial(){
  const on = S.aerial.on && S.mapRef;
  document.body.classList.toggle("aerial", !!on);
  if(!on){ dropAerial(); return; }
  const key = aerialKey();
  if(aerial?.key !== key){
    const job = ++aerialJob, r = S.mapRef, b = yardBounds(), anchor = {lat:r.lat, lon:r.lon, x:r.x, y:r.y, north:r.north ?? S.north};
    const k = Math.min(12, 2048/Math.max(b.w, b.h)), c = document.createElement("canvas");
    c.width = Math.ceil(b.w*k); c.height = Math.ceil(b.h*k);
    const g = c.getContext("2d", {willReadFrequently:true});
    const at = ll=>{ const p = geoToPlan([ll], anchor)[0]; return [(p.x - b.x0)*k, (p.y - b.y0)*k]; };
    const corners = planToGeo([{x:b.x0, y:b.y0}, {x:b.x1, y:b.y0}, {x:b.x1, y:b.y1}, {x:b.x0, y:b.y1}], anchor);
    const got = await paintAerial(g, corners, at, Math.min(20, await sharpest(planToGeo([{x:b.cx, y:b.cy}], anchor)[0])));
    if(job !== aerialJob || !S.aerial.on) return;
    if(!got){ S.aerial.on = false; syncAerial(); toast("The aerial photo can't be reached right now"); return; }
    aerial = {key, b, photo:g.getImageData(0, 0, c.width, c.height), shown:null};
  }
  const exposure = renderer.toneMappingExposure || 1, look = S.aerial.bright + "|" + exposure;
  if(aerial.shown !== look){
    /* the same colours on screen as in the photo, after the camera's tone curve */
    const {width, height, data} = aerial.photo, c = document.createElement("canvas"), pw = liftPower(S.aerial.bright), lift = Array.from({length:256}, (_, i)=>255*(i/255)**pw), seen = new Map();
    c.width = width; c.height = height;
    const g = c.getContext("2d"), out = g.createImageData(width, height), d = out.data;
    for(let i = 0; i < data.length; i += 4){
      if(!data[i + 3]) continue;
      const q = (data[i] >> 2) << 12 | (data[i + 1] >> 2) << 6 | data[i + 2] >> 2;
      let v = seen.get(q);
      if(!v) seen.set(q, v = preToneMap([lift[data[i]], lift[data[i + 1]], lift[data[i + 2]]], exposure));
      d[i] = v[0]; d[i + 1] = v[1]; d[i + 2] = v[2]; d[i + 3] = 255;
    }
    g.putImageData(out, 0, 0);
    aerial.tex?.dispose();
    aerial.tex = new THREE.CanvasTexture(c);
    aerial.tex.colorSpace = THREE.SRGBColorSpace; aerial.tex.anisotropy = 8;
    aerial.shown = look;
  }
  dropAerial();
  const geo = TERR ? laidLawn() : flatPoly(S.boundary), q = geo.attributes.position, uv = geo.attributes.uv, {b} = aerial;
  for(let i = 0; i < q.count; i++) uv.setXY(i, (q.getX(i) - b.x0)/b.w, 1 - (q.getZ(i) - b.y0)/b.h);
  aerialMesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({map:aerial.tex, color:new THREE.Color(HEAT_GAIN, HEAT_GAIN, HEAT_GAIN), transparent:true, depthWrite:false}));
  helperGroup.add(aerialMesh);
  layAerial();
}
function dropAerial(){ if(aerialMesh){ helperGroup.remove(aerialMesh); aerialMesh.geometry.dispose(); aerialMesh.material.dispose(); aerialMesh = null; } markDirty(); }
function layAerial(){
  if(!aerialMesh) return;
  const over = activeView === "vplan" && S.aerial.over > 0;
  aerialMesh.material.depthTest = !over; aerialMesh.material.opacity = over ? S.aerial.over : 1;
  aerialMesh.position.y = over ? 0 : .03; aerialMesh.renderOrder = over ? 3 : 1;
  markDirty();
}
function syncAerial(){
  $("aerialbox").hidden = !S.mapRef;
  $("aerialon").checked = S.aerial.on; $("aerialbright").value = S.aerial.bright; $("aerialover").value = S.aerial.over;
  $("aerialmore").hidden = !S.aerial.on;
  syncLayers(); refreshAerial();
}

/* ---------- assembly ---------- */
function disposeTree(root){
  root.traverse(n=>{
    if(n.geometry && !n.geometry.userData.shared) n.geometry.dispose();
    if(n.isInstancedMesh) n.dispose();
    if(n.material?.userData?.uniforms) n.material.dispose();
  });
}
/* What beds.js needs to know to draw a planting bed right now. */
const toneCache = new Map();
function toneColor(hex){
  const exposure = renderer.toneMappingExposure || 1, key = hex+"|"+exposure;
  let c = toneCache.get(key);
  if(!c){
    c = preToneMap([hex>>16 & 255, hex>>8 & 255, hex & 255], exposure).map(v=>toLin(v)*HEAT_GAIN);
    toneCache.set(key, c);
  }
  return c;
}
/* The designer has its own symbols/plants switch, so opening it never edits the plan. */
const plantMode = ()=>(design ? design.view : S.plantView) === "symbols" ? "symbols" : "plants";
const plantSeason = ()=>({md:seasonMD(), growing:leafOn(), fall:fallAmount()});
function gardenCtx(){
  return {simple:!!S.simple, mode:plantMode(), season:plantSeason(),
          tone:toneColor, toneKey:renderer.toneMappingExposure || 1, soilMap:TEX.soil};
}
function rebuildPlantings(onlyIfSeasonChanged){
  const season = onlyIfSeasonChanged ? plantSeason() : null;
  for(const o of S.objects){
    if(!isPlanting(o)) continue;
    if(season && meshes.get(o.id)?.userData.seasonKey === bedSeasonKey(o, season)) continue;
    rebuildObject(o);
  }
  markDirty();
}
function buildFor(o, draft){
  return o.type === "tree" ? buildTree(o, draft)
       : o.type === "bed" ? buildBed(o)
       : o.type === "planting" ? buildPlantingBed(o, {...gardenCtx(), fill:bedFillOf(o), edging:edgingCtx(o)})
       : o.type === "deck" ? buildDeck(o)
       : isPaved(o) ? buildPaved(o)
       : o.type === "fence" ? buildFenceObj(o)
       : buildStructure(o);
}
function rebuildObject(o, draft = false){
  const old = meshes.get(o.id);
  if(old){ objGroup.remove(old); disposeTree(old); meshes.delete(o.id); }
  const m = buildFor(o, draft);
  m.position.set(o.x, standHeight(o), o.y);
  m.rotation.y = -(o.rot||0)*DEG;
  m.traverse(n=>{ n.userData.id = o.id; });
  if(hasEdging(o) || (isPlanting(o) && o.fill > 0)) m.userData.edgingBlocks = edgingBlockKey(o);
  m.userData.landKey = landKey(o);
  objGroup.add(m);
  meshes.set(o.id, m);
  shadowStamp++;
  if(design) applyDesignVisibility();
  if(activeView === "vplan") applyCamera();
}
function rebuildAll(){
  for(const [id,m] of meshes){ objGroup.remove(m); disposeTree(m); }
  meshes.clear();
  for(const o of S.objects) rebuildObject(o);
  buildFence();
  applyDesignVisibility();
  markDirty();
}
/* A house in several parts is one thing to move, turn and colour. */
const HOUSE_LOOKS = new Set(["siding", "wallColor", "trimColor", "frameColor", "roofColor", "doorColor", "garageColor"]);
const partsOf = o=>o.group ? S.objects.filter(x=>x !== o && x.group === o.group && x.type === "structure") : [];
function carryParts(o, dx, dy){
  if(!dx && !dy) return;
  for(const x of partsOf(o)){ x.x = rnd(x.x + dx, 3); x.y = rnd(x.y + dy, 3); placeObject(x); }
}
function turnParts(o, deg){
  for(const x of partsOf(o)){ const q = rot2(x.x - o.x, x.y - o.y, deg*DEG); x.x = rnd(o.x + q.x, 3); x.y = rnd(o.y + q.y, 3); x.rot = (x.rot || 0) + deg; placeObject(x); }
}
function placeObject(o){
  const m = meshes.get(o.id);
  if(!m) return rebuildObject(o);
  m.position.set(o.x, standHeight(o), o.y);
  m.rotation.y = -(o.rot||0)*DEG;
  markShadows();
}
let pendingRebuild = null, rebuildQueued = false;
/* While something is being dragged or slid, trees regrow as quick drafts
   (a fifth of the leaves, no coverage pass); the full tree follows once
   the changes stop. */
let fullRebuildTimer = 0;
function queueRebuild(o){
  pendingRebuild = o;
  clearTimeout(fullRebuildTimer);
  if(o.type === "tree"){
    fullRebuildTimer = setTimeout(()=>{
      if(!S.objects.includes(o)) return;
      rebuildObject(o); updateSelection(); markDirty();
    }, 400);
  }
  if(rebuildQueued) return;
  rebuildQueued = true;
  requestAnimationFrame(()=>{
    rebuildQueued = false;
    if(pendingRebuild){ rebuildObject(pendingRebuild, pendingRebuild.type === "tree"); updateSelection(); pendingRebuild = null; }
  });
}

/* ============================================================ selection ---- */
const BOUNDARY = "boundary", SLOPE = "slope";
function selected(){
  if(S.sel === BOUNDARY) return {id:BOUNDARY, type:"boundary", name:"Property line",
                                 x:0, y:0, rot:0, poly:S.boundary};
  if(S.sel === SLOPE && S.slope.on) return {id:SLOPE, type:"slope", name:"Yard slope", x:0, y:0, rot:0};
  return S.objects.find(o=>o.id === S.sel) || null;
}
let selRing = null, activeNode = null;
function updateSelection(){
  if(selRing){ helperGroup.remove(selRing); selRing.geometry.dispose(); selRing = null; }
  const o = selected();
  if(o && o.type !== "boundary" && o.type !== "slope"){
    if(o.type === "tree"){
      const sp = grown(o).spread;
      const geo = new THREE.RingGeometry(sp/2, sp/2 + .55, 64);
      geo.rotateX(-Math.PI/2);
      selRing = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({color:0xffb43f,
        transparent:true, opacity:.85, side:THREE.DoubleSide, depthWrite:false}));
      selRing.position.set(o.x, OVER + .1, o.y);
      laidMesh(selRing);
    } else {
      const pts = [];
      if(o.poly){
        const w = outlineWorld(o);
        for(let i=0,j=w.length-1;i<w.length;j=i++){
          if(isOpenPath(o) && i === 0) continue;
          pts.push(w[j].x,0,w[j].y, w[i].x,0,w[i].y);
        }
      } else {
        const hw = o.w/2+.4, hd = o.h/2+.4;
        const c = [[-hw,-hd],[hw,-hd],[hw,hd],[-hw,hd]].map(q=>{
          const r = rot2(q[0], q[1], o.rot*DEG);
          return [o.x+r.x, o.y+r.y];
        });
        for(let i=0;i<4;i++){ const j=(i+1)%4; pts.push(c[i][0],0,c[i][1], c[j][0],0,c[j][1]); }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(laid(pts),3));
      selRing = new THREE.LineSegments(g, new THREE.LineBasicMaterial({color:0xffb43f}));
      selRing.position.y = OVER + .11;
    }
    selRing.renderOrder = 4;
    /* while designing, the bed's own edge is enough; keep the ring off the plants */
    selRing.visible = !(design && design.bedId === o.id);
    helperGroup.add(selRing);
  }
  updatePlantRing();
  markDirty();
}
function localOf(o, gx, gy){
  const r = rot2(gx - o.x, gy - o.y, -(o.rot||0)*DEG);
  return {x:r.x, y:r.y};
}
function afterBoundaryChange(full){
  ensureFenceSides();
  const b = yardBounds();
  S.yard = {w:b.w, h:b.h};
  if(S.boundaryImage) S.boundaryImage.geometryEdited = true;
  if(S.gridFrame) S.gridFrame.modified = true;
  buildEdgeLine();
  if(full){ buildGround(); buildFence(); scheduleCompute(); drawList(); if(aerialMesh) refreshAerial(); }
  markDirty();
}
function applyImportedBoundary({points, labels, reference, source}){
  if(!Array.isArray(points) || points.length < 3 || points.length > 128
      || points.some(p=>!Number.isFinite(p.x) || !Number.isFinite(p.y))
      || !Number.isInteger(reference?.edgeIndex) || !points[reference.edgeIndex]
      || !Number.isFinite(reference.lengthFeet) || reference.lengthFeet <= 0){
    throw new Error("The imported boundary needs a valid outline and a known side length.");
  }
  const invalid = window.PropertyImageImport.algorithms.validate(points);
  if(invalid) throw new Error(invalid);
  const b = bbox(points), current = yardBounds();
  if(b.w < .1 || b.h < .1 || b.w > 900 || b.h > 900 || polyArea(points) < .01){
    throw new Error("The scaled property must be between 0.1 and 900 feet across each axis. Check the reference length.");
  }
  pushHist();
  S.boundary = points.map(p=>({x:p.x-b.cx+current.cx, y:p.y-b.cy+current.cy}));
  S.boundaryLabels = points.map((p,i)=>typeof labels?.[i] === "string" ? labels[i].trim().slice(0,80) : "");
  S.gridFrame = null;
  S.fence.sides = points.map(()=>true);
  S.fence.spans = points.map(()=>null);
  S.boundaryImage = {source, reference:{...reference}, geometryEdited:false};
  S.boundaryImageDraft = null;
  nodeEdit = true; activeNode = null; panelFor = "init";
  afterBoundaryChange(true);
  S.boundaryImage.geometryEdited = false;
  select(BOUNDARY);
  setView("vplan", true);
  pushHist();
  if(window.innerWidth <= 1020) openSheet(true);
  toast("Property imported and scaled. Existing objects were kept; review their placement.");
}
/* ---------- find my lot on a map ---------- */
let lotMap = null, propertySetup = null;
/* ---------- set up a new property from its address ---------- */
let setupGuide = false;          // came from the welcome card: carry on into the yard guide
function openSetup(guide = false){
  setupGuide = guide;
  if(obsMode) exitObserve();
  if(playing) $("playbtn").click();
  propertySetup ??= new PropertySetup({len:ft=>uL(ft), sq:uArea, metric, fences:FENCE_STYLES,
    onBuild:(yard, {photos})=>guardSample(()=>openPlanDialog("new", {yard, photos, tour:setupGuide}), "Build your yard?")});
  propertySetup.open({lat:S.lat, lon:S.lon});
}
const TRACED_TREES = {shade:"Redmond Linden", small:"Snowdrift Crabapple", evergreen:"White Spruce", narrow:"Spartan Juniper", shrub:"Snowdance Tree Lilac"};
/* Fill an empty plan with what setup traced. Returns the main house. */
function fillYard(y){
  const house = {n:null, size:0};
  S.boundary = y.boundary; S.boundaryLabels = y.boundary.map(()=>"");
  S.north = Math.round(y.north*10)/10; S.gridFrame = null;
  S.fence = {...S.fence, on:false, sides:y.boundary.map(()=>false), spans:y.boundary.map(()=>null)};
  S.mapRef = {lat:y.anchor.lat, lon:y.anchor.lon, x:0, y:0, north:y.north, address:y.label || ""};
  const note = setPlace(y.anchor, y.label);
  const family = nid();
  for(const t of y.objects){
    let o;
    if(t.type === "tree"){
      const key = TRACED_TREES[t.kind];
      o = fromPreset(PRESET_BY_NAME.has(key) ? key : PRESETS[0].n, t.x, t.y);
      o.height = Math.max(2, t.height); o.spread = Math.max(1, t.spread);
      if(Number.isFinite(o.crownBase)) o.crownBase = Math.min(o.crownBase, o.height*.3);
    } else {
      o = {id:nid(), ...t};
      if(o.group) o.group = family;
      if(o.type === "fence") o.density = (FENCE_STYLES[o.style] || FENCE_STYLES.privacy).dens;
    }
    S.objects.push(o);
    if(o.type === "structure" && o.name !== "Shed" && !house.n) house.n = o;
  }
  afterBoundaryChange(true);
  syncLocationUI(); locationChanged(); syncInputs();
  rebuildAll(); fitYard(); setView("v3d", true);
  if(note) toast(note);
  return house.n;
}
/* the wall that looks to the bottom of the plan, where setup puts the street */
function yardFrontWall(o){
  const F = houseFrame(o);
  return F.edges.reduce((a, b)=>rot2(b.nx, b.ny, (o.rot||0)*DEG).y > rot2(a.nx, a.ny, (o.rot||0)*DEG).y ? b : a).i;
}
function openLotMap(){
  if(S.locked){ lockedHint(); return; }
  lotMap ??= new LotMap({onApply:applyMapBoundary, fmtArea:uArea, layer:prefs.mapLayer,
                         onLayer:k=>{ prefs.mapLayer = k; savePrefs(); }});
  const b = yardBounds(), r = S.mapRef;
  /* a lot traced before reopens where it was; otherwise the plan's location */
  const anchor = r ? {lat:r.lat, lon:r.lon, x:r.x, y:r.y, north:S.north}
                   : {lat:S.lat, lon:S.lon, x:b.cx, y:b.cy, north:S.north};
  lotMap.open({anchor, boundary:S.boundary, label:r?.address || S.place});
}
/* Put the plan on the map. Returns a note if the clock had to be guessed. */
function setPlace(anchor, label){
  /* the lot's own coordinates and a time zone that fits them */
  S.lat = +anchor.lat.toFixed(5); S.lon = +anchor.lon.toFixed(5);
  if(label) S.place = label;
  let tzNote = "";
  const fits = ()=>Math.abs(((tzOffset() - S.lon/15 + 12)%24 + 24)%24 - 12) <= 2;
  if(S.tzMode === "manual" || !fits()){
    const keep = {tzMode:S.tzMode, tzZone:S.tzZone};
    S.tzMode = "zone"; S.tzZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    zoneOffsetCache.clear();
    if(!fits()){
      Object.assign(S, keep, {tzMode:"manual", tz:Math.round(S.lon/15), autoDST:false});
      tzNote = " Time zone set from longitude: check it under Sun.";
    }
  }
  return tzNote.trim();
}
function applyMapBoundary({points, anchor, label}){
  const b = bbox(points);
  if(points.length < 3 || polyArea(points) < 1 || b.w > 900 || b.h > 900){
    toast("The outline must be between 1 and 900 feet across. Zoom in and adjust the corners."); return;
  }
  pushHist();
  /* keep the lot where it was in the plan so trees and buildings stay put */
  const cur = yardBounds(), dx = cur.cx - b.cx, dy = cur.cy - b.cy;
  S.boundary = points.map(p=>({x:+(p.x + dx).toFixed(2), y:+(p.y + dy).toFixed(2)}));
  S.mapRef = {lat:anchor.lat, lon:anchor.lon, x:anchor.x + dx, y:anchor.y + dy, north:anchor.north, address:label || ""};
  S.boundaryLabels = points.map(()=>"");
  S.gridFrame = null;
  S.fence.sides = points.map(()=>true);
  S.fence.spans = points.map(()=>null);
  S.boundaryImage = null; S.boundaryImageDraft = null;
  const tzNote = setPlace(anchor, label);
  nodeEdit = true; activeNode = null; panelFor = "init";
  afterBoundaryChange(true);
  syncLocationUI(); locationChanged(); syncProject(); syncAerial();
  select(BOUNDARY);
  setView("vplan", true);
  pushHist();
  if(window.innerWidth <= 1020) openSheet(true);
  toast(`Lot traced${label ? " at " + label : ""}: ${uArea(polyArea(S.boundary))}. Trees and buildings were kept; check where they sit.${tzNote ? " " + tzNote : ""}`);
}
function scaleBoundaryFromEdge(k, lengthFeet){
  const edge = boundaryEdges()[k];
  if(!edge || edge.len < .000001 || !Number.isFinite(lengthFeet) || lengthFeet <= 0){
    toast("Enter a positive length in feet for the selected side."); return;
  }
  const factor = lengthFeet/edge.len, b = yardBounds();
  if(b.w*factor > 900 || b.h*factor > 900 || Math.min(b.w,b.h)*factor < .1){
    toast("The scaled outline must stay within 0.1 to 900 feet across each axis."); return;
  }
  pushHist();
  for(const p of S.boundary){
    p.x = b.cx + (p.x-b.cx)*factor; p.y = b.cy + (p.y-b.cy)*factor;
  }
  if(S.gridFrame){
    const p = S.gridFrame.origin;
    p.x = b.cx + (p.x-b.cx)*factor; p.y = b.cy + (p.y-b.cy)*factor;
  }
  afterBoundaryChange(true);
  if(S.boundaryImage) S.boundaryImage.reference = {edgeIndex:k, lengthFeet};
  panelFor = "init"; drawPanel(); updateSelection();
  pushHist(); setView("vplan", true);
  toast("All boundary lengths scaled proportionally.");
}

/* ============================================================ sun ---------- */
const WARM = new THREE.Color(1, .55, .3), NOON = new THREE.Color(1, .97, .92);
let skyKey = null;
function updateSun(){
  const sp = solarPos(S.minutes);
  const k = lerpStops(sp.el);
  const azRel = (sp.az - S.north)*DEG;
  const ce = Math.cos(Math.max(sp.el,-8)*DEG), se = Math.sin(Math.max(sp.el,-8)*DEG);
  const dir = new THREE.Vector3(Math.sin(azRel)*ce, se, -Math.cos(azRel)*ce).normalize();
  const b = yardBounds(), span = Math.max(b.w, b.h), cx = b.cx, cz = b.cy;
  sunLight.position.set(cx + dir.x*span*1.6, dir.y*span*1.6, cz + dir.z*span*1.6);
  sunLight.target.position.set(cx, 0, cz);
  sunLight.target.updateMatrixWorld();
  sunLight.visible = sp.el > 0;
  SUN.uSunDir.value.copy(dir);
  sunPath?.setSun(sunDirOf(sp));
  const R = span*.8, sc = sunLight.shadow.camera;
  sc.left = -R; sc.right = R; sc.top = R; sc.bottom = -R;
  sc.near = span*.4; sc.far = span*3.4;
  sc.updateProjectionMatrix();

  if(S.simple){
    /* quiet, even backdrop so the plan lines carry the picture, while shadows
       still land where they really land (intensities ×π: physical light units) */
    sky.hide();
    scene.background = new THREE.Color(0x0d141c);
    scene.fog.color.setHex(0x0d141c);
    sunLight.intensity = Math.min(k.i, 1.05)*Math.PI;
    sunLight.color.setHex(0xffffff);
    hemi.visible = true;
    hemi.color.setHex(0x6c8299); hemi.groundColor.setHex(0x232b35); hemi.intensity = .5*Math.PI;
    fillLight.intensity = .1*Math.PI;
    fillLight.position.set(cx - dir.x*span, span*.5, cz - dir.z*span);
    renderer.toneMappingExposure = .9;
    skyKey = null;
    return sp;
  }

  /* Realistic: direct sun from the solar maths, fill from the sky (HDRI or
     physical sky), both following the same sun direction. */
  const up = THREE.MathUtils.smoothstep(sp.el, -2, 6);
  const warmth = 1 - THREE.MathUtils.smoothstep(sp.el, 2, 25);
  sunLight.color.copy(NOON).lerp(WARM, warmth);
  sunLight.intensity = 3.2*up*(.55 + .45*THREE.MathUtils.smoothstep(sp.el, 0, 30));
  hemi.visible = false;
  fillLight.intensity = 0;
  const daylight = THREE.MathUtils.smoothstep(sp.el, -8, 8);
  const key = [prefs.sky, dir.x.toFixed(4), dir.y.toFixed(4), dir.z.toFixed(4)].join("|");
  if(key !== skyKey){ skyKey = key; sky.update(dir, daylight); }
  renderer.toneMappingExposure = prefs.exposure;
  return sp;
}

/* ============================================================ camera ------- */
const _up = new THREE.Vector3(), _fwd = new THREE.Vector3();
function planFitDistance(b){
  const aspect = window.innerWidth/window.innerHeight;
  return Math.max(b.h, b.w/aspect)*1.2/(2*Math.tan(perspectiveCamera.fov*DEG/2));
}
function updateCameraProjection(){
  const aspect = window.innerWidth/window.innerHeight;
  perspectiveCamera.aspect = aspect;
  perspectiveCamera.updateProjectionMatrix();
  const half = Math.tan(perspectiveCamera.fov*DEG/2)*orbit.dist;
  planCamera.left = -half*aspect; planCamera.right = half*aspect;
  planCamera.top = half; planCamera.bottom = -half;
  planCamera.updateProjectionMatrix();
}
function applyCamera(){
  if(flying()){
    /* walking or flying: the observer drives the camera */
    camera = perspectiveCamera;
    post?.setCamera(camera); post?.setStage(false, false); post?.setTilt(0);
    markDirty();
    return;
  }
  camera = activeView === "vplan" ? planCamera : perspectiveCamera;
  post?.setCamera(camera);
  post?.setStage(stageOn(), activeView === "vplan");
  /* Miniature blur grows as you pull back from the model and fades up close. */
  { const b = yardBounds(), span = Math.max(b.w, b.h);
    post?.setTilt(THREE.MathUtils.smoothstep(orbit.dist, span*.9, span*2.4)); }
  if(activeView === "vplan"){
    orbit.el = 90; orbit.ty = 0;
    updateCameraProjection();
    // Distance controls scale, not clearance above tall objects when zooming in.
    const height = S.objects.reduce((h,o)=>Math.max(h, (o.height||0)+10), (S.fence.height||0)+10) + Math.max(0, TERR?.max || 0);
    const a = orbit.az*DEG;
    camera.position.set(orbit.tx, Math.max(Math.min(orbit.dist, 1200), height), orbit.tz);
    camera.up.set(-Math.sin(a), 0, -Math.cos(a));
    camera.lookAt(orbit.tx, 0, orbit.tz);
    camera.updateMatrixWorld(true);
    markDirty();
    return;
  }
  const el = clamp(orbit.el, 1, 90), a = orbit.az*DEG, e = el*DEG, d = orbit.dist;
  camera.position.set(
    orbit.tx + Math.sin(a)*Math.cos(e)*d,
    orbit.ty + Math.sin(e)*d,
    orbit.tz + Math.cos(a)*Math.cos(e)*d
  );
  if(TERR) camera.position.y = Math.max(camera.position.y, groundHeight(camera.position.x, camera.position.z) + 1.5);   // never inside the hill
  // straight down puts the view direction parallel to world up, which is undefined:
  // roll "up" onto the ground plane as we approach nadir
  const blend = clamp((el - 76)/12, 0, 1);
  _fwd.set(-Math.sin(a), 0, -Math.cos(a));
  _up.set(0,1,0).lerp(_fwd, blend);
  if(_up.lengthSq() < 1e-6) _up.copy(_fwd);
  camera.up.copy(_up.normalize());
  camera.lookAt(orbit.tx, orbit.ty, orbit.tz);
  camera.updateMatrixWorld(true);
  markDirty();
}
function flyTo(target, ms){
  clearTimeout(bootFlyTimer); bootFlyTimer = null;
  if(activeView === "vplan"){
    camAnim = null;
    Object.assign(orbit, target);
    applyCamera();
    return;
  }
  const from = {az:orbit.az, el:orbit.el, dist:orbit.dist, tx:orbit.tx, ty:orbit.ty, tz:orbit.tz};
  const t0 = performance.now();
  if(window.matchMedia("(prefers-reduced-motion: reduce)").matches) ms = 1;
  camAnim = ()=>{
    const p = clamp((performance.now()-t0)/ms, 0, 1);
    const e = p<.5 ? 2*p*p : 1-Math.pow(-2*p+2,2)/2;
    for(const k in target) orbit[k] = from[k] + (target[k]-from[k])*e;
    applyCamera();
    if(p >= 1) camAnim = null;
  };
}
function setView(v, recenter){
  activeView = v;
  camAnim = null;
  ["vplan","v3d","veye"].forEach(id=>document.getElementById(id).setAttribute("aria-pressed", id === v));
  applyCamera();
  applyDesignVisibility();
  layAerial();
  const b = gridBounds(), span = Math.max(b.w, b.h), center = gridToWorld({x:b.cx,y:b.cy});
  // keep wherever the person has panned to unless they explicitly ask to reframe
  const base = recenter ? {tx:center.x, tz:center.y, az:-gridFrame().angle} : {tx:orbit.tx, tz:orbit.tz};
  if(v === "vplan") flyTo(Object.assign({el:90, az:orbit.az, dist:recenter?planFitDistance(b):orbit.dist, ty:0}, base), 600);
  if(v === "v3d")   flyTo(Object.assign({el:46, az:orbit.az, dist:recenter?span*1.55:orbit.dist, ty:0}, base), 600);
  if(v === "veye")  flyTo(Object.assign({el:1.6, az:orbit.az, dist:recenter?span*.62:orbit.dist, ty:5 + groundHeight(base.tx, base.tz)}, base), 850);
}
function fitYard(){
  if(activeView === "vplan"){ setView("vplan", true); return; }
  activeView = "v3d";
  const b = gridBounds(), span = Math.max(b.w, b.h), center = gridToWorld({x:b.cx,y:b.cy});
  flyTo({el:46, az:-gridFrame().angle, dist:span*1.55, tx:center.x, ty:0, tz:center.y}, 700);
  ["vplan","v3d","veye"].forEach(id=>document.getElementById(id).setAttribute("aria-pressed", id === "v3d"));
}
function focusSelection(){
  const o = selected();
  if(!o || o.type === "boundary" || o.type === "slope"){ fitYard(); return; }
  const reach = o.type === "boundary" ? Math.max(yardBounds().w, yardBounds().h) : objReach(o)*2.6 + 16;
  flyTo({tx:o.x, tz:o.y, dist:clamp(reach*1.5, 22, 900), ty:groundHeight(o.x, o.y)}, 550);
}
/* slide the pivot to a point on the ground */
function recenterOn(x, z, ms){
  flyTo({tx:x, ty:groundHeight(x, z), tz:z}, ms || 420);
}
function nudge(dx, dz){
  camAnim = null;
  /* same screen-relative axes as panBy: up arrow pushes the view away from you */
  const a = orbit.az*DEG, c = Math.cos(a), s = Math.sin(a), k = orbit.dist*.06;
  orbit.tx += (c*dx + s*dz)*k;
  orbit.tz += (-s*dx + c*dz)*k;
  applyCamera();
}

/* ============================================================ observe mode
   Build: arrange the yard. Observe: the layout is locked and you look
   around it, walk it at eye level, or fly a drone over it. */
let obsMode = null;            // null while building | "orbit" | "walk" | "drone"
let observer = null;
function flying(){ return obsMode === "walk" || obsMode === "drone"; }
/* What a walker bumps into: buildings, decks, fences, trunks (and low
   evergreen skirts); the property line keeps walkers in the yard. */
function obsWorld(){
  const obstacles = [], foot = (...pts)=>TERR ? Math.max(...pts.map(p=>groundHeight(p.x, p.y))) : 0;
  for(const o of S.objects){
    if(o.type === "structure" && o.poly) obstacles.push({kind:"poly", pts:worldPoly(o), h:standHeight(o) + (o.height || 10)});
    else if(o.type === "deck" && o.poly) obstacles.push({kind:"poly", pts:worldPoly(o), h:standHeight(o) + deckHeight(o)});
    else if(o.type === "fence") for(const e of fenceObjSegs(o, true)) obstacles.push({kind:"seg", a:e.A, b:e.B, h:foot(e.A, e.B) + (o.height ?? 5)});
    else if(o.type === "tree"){
      const g = grown(o);
      const skirt = g.evergreen && crownBaseFt(g) < 3;
      obstacles.push({kind:"circle", x:o.x, y:o.y, h:groundHeight(o.x, o.y) + g.height,
        r: skirt ? Math.max(.6, g.spread/2*.7) : Math.max(.45, g.height*.016)});
    }
  }
  if(S.fence.on && S.fence.height > 0) for(const e of fenceSegments()) obstacles.push({kind:"seg", a:e.A, b:e.B, h:foot(e.A, e.B) + S.fence.height});
  const b = yardBounds(), m = 120;
  return {lot:S.boundary, obstacles, bounds:{x0:b.x0-m, y0:b.y0-m, x1:b.x1+m, y1:b.y1+m}};
}
let obsHudT = 0;
function obsMoved(){
  markDirty();
  lastInput = performance.now();
  const now = performance.now();
  if(now - obsHudT < 120) return;
  obsHudT = now;
  syncObsHud();
}
function syncObsHud(){
  const hud = $("obshud");
  if(!hud) return;
  hud.hidden = !obsMode;
  $("obspad").hidden = !flying();
  document.querySelectorAll("#obsmodes [data-obs]").forEach(b=>b.setAttribute("aria-pressed", b.dataset.obs === obsMode));
  document.querySelectorAll("#modeseg [data-mode]").forEach(b=>b.setAttribute("aria-pressed", (b.dataset.mode === "observe") === !!obsMode));
  if(!obsMode) return;
  const t = $("obstitle"), r = $("obsread"), k = $("obskeys");
  if(obsMode === "orbit"){
    t.textContent = "Observe";
    r.textContent = "Layout locked. Look around, or go in on foot or by drone.";
    k.innerHTML = `<span><kbd>drag</kbd> orbit</span><span><kbd>scroll</kbd> zoom</span><span><kbd>Esc</kbd> back to building</span>`;
  } else if(obsMode === "walk"){
    const sp = observer.speed();
    t.textContent = "Walking";
    r.textContent = sp > .3 ? `${dl(sp, 1)} ${lu()}/s${observer.blocked ? " · something's in the way" : ""}` : metric() ? "Eye height 1.7 m" : "Eye height 5½ ft";
    k.innerHTML = `<span><kbd>W A S D</kbd> walk</span><span><kbd>Shift</kbd> run</span><span><kbd>drag</kbd> look</span><span><kbd>Esc</kbd> stop</span>`;
  } else {
    t.textContent = "Drone";
    r.textContent = `${uL(observer.altitude())} up · speed ×${observer.speedK.toFixed(1)}${observer.altitude() >= 199 ? ` · ${uL(200)} ceiling` : ""}`;
    k.innerHTML = `<span><kbd>W A S D</kbd> fly</span><span><kbd>Space</kbd>/<kbd>E</kbd> up</span><span><kbd>Q</kbd>/<kbd>C</kbd> down</span><span><kbd>scroll</kbd> speed</span><span><kbd>Esc</kbd> stop</span>`;
  }
}
function enterObserve(){
  if(obsMode) return;
  if(photo?.active) return;
  nodeEdit = false; activeNode = null;
  showAddMenu(false); setTool("select"); select(null); openSheet(false);
  measure = {a:null, b:null, live:null}; drawMeasureLine();
  obsMode = "orbit";
  document.body.classList.add("observe");
  buildGrid();
  if(activeView === "vplan") setView("v3d");
  syncObsHud(); markDirty();
}
function exitObserve(){
  if(!obsMode) return;
  if(flying()) setObsMode("orbit");
  obsMode = null;
  document.body.classList.remove("observe", "flying", "drone");
  buildGrid();
  syncObsHud(); markDirty();
}
function setObsMode(m){
  if(!obsMode) enterObserve();
  const prev = obsMode;
  if(m === prev) return;
  if(m === "walk" || m === "drone"){
    let pose;
    if(prev === "walk" || prev === "drone"){
      pose = observer.pose();
      if(m === "drone") pose.alt = Math.max(pose.alt, 24);
    } else {
      /* step in where the camera was looking, facing the same way */
      const a = orbit.az*DEG;
      pose = {x:orbit.tx, y:orbit.tz, yaw:a, pitch:m === "walk" ? -.05 : -clamp(orbit.el, 5, 60)*DEG*.6,
              alt:m === "drone" ? clamp(camera.position.y, 18, 200) : 5.5};
      if(m === "drone"){
        /* fly from where the camera is, if that's in range */
        const cp = camera.position;
        if(cp.y <= 200){ pose.x = cp.x; pose.y = cp.z; }
      }
    }
    obsMode = m;
    observer.start(m, pose);
    activeView = "v3d";
    ["vplan","v3d","veye"].forEach(id=>$(id).setAttribute("aria-pressed", id === "veye"));
  } else {
    const p = prev === "walk" || prev === "drone" ? observer.pose() : null;
    observer.stop();
    obsMode = "orbit";
    if(p){
      /* hand back to the orbit camera, looking where you were */
      const fx = -Math.sin(p.yaw), fy = -Math.cos(p.yaw), d = 30;
      Object.assign(orbit, {tx:p.x + fx*d, tz:p.y + fy*d, ty:groundHeight(p.x + fx*d, p.y + fy*d), az:p.yaw/DEG, el:clamp(20 + p.alt*.3, 8, 70), dist:Math.max(d, p.alt*1.4)});
      activeView = "v3d";
      ["vplan","v3d","veye"].forEach(id=>$(id).setAttribute("aria-pressed", id === "v3d"));
    }
  }
  document.body.classList.toggle("flying", flying());
  document.body.classList.toggle("drone", obsMode === "drone");
  applyStage(); applyCamera(); applyQuality(lowQ);
  syncObsHud(); markDirty();
}
/* ---------- locking the layout while building ---------- */
let lockToastT = 0;
function lockedHint(own){
  const now = performance.now();
  if(now - lockToastT < 2500) return;
  lockToastT = now;
  toast(own === "fence" ? "Choose Reshape fence in its panel to move this fence." : own ? "This bed is locked in place. Unlock it in its panel to move it." : "Items are locked in place. Press L or the lock button to move them.");
}
function setLocked(v){
  S.locked = !!v;
  if(S.locked && nodeEdit){ nodeEdit = false; activeNode = null; panelFor = null; drawPanel(); }
  $("lockbtn").setAttribute("aria-pressed", S.locked);
  $("lockbtn").title = S.locked ? "Items are locked: click to unlock (L)" : "Lock items in place (L)";
  toast(S.locked ? "Items locked: you can select and edit, but not drag or reshape." : "Items unlocked");
  scheduleHist(); markDirty();
}
document.getElementById("lockbtn").addEventListener("click", ()=>setLocked(!S.locked));
document.getElementById("modeseg").addEventListener("click", e=>{
  const b = e.target.closest("[data-mode]");
  if(!b) return;
  if(b.dataset.mode === "observe") enterObserve(); else exitObserve();
});
document.getElementById("obsmodes").addEventListener("click", e=>{
  const b = e.target.closest("[data-obs]");
  if(b) setObsMode(b.dataset.obs);
});
/* on-screen pad for touch screens */
for(const b of document.querySelectorAll("#obspad [data-k]")){
  const k = b.dataset.k;
  const on = e=>{ e.preventDefault(); b.setPointerCapture?.(e.pointerId); observer?.press(k, true); };
  const off = ()=>observer?.press(k, false);
  b.addEventListener("pointerdown", on);
  b.addEventListener("pointerup", off); b.addEventListener("pointercancel", off); b.addEventListener("lostpointercapture", off);
}

/* ============================================================ render ------- */
let lastLeaf = null;
function resize(){
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  post?.setSize(w, h);
  updateCameraProjection();
  markDirty();
}
/* Rendering is on demand: nothing draws unless something changed. While the
   view is being dragged or animated, frames render at 1× pixel ratio without
   ambient occlusion, then one full-quality frame lands when it settles. */
let lastSunKey = "", lastShadowStamp = -1, lastInput = 0, lowQ = false;
function qualityPreset(){ return QUALITY[prefs.quality] || QUALITY.balanced; }
function applyQuality(low){
  const q = qualityPreset(), dpr = Math.min(window.devicePixelRatio || 1, q.dpr);
  const want = low ? Math.min(dpr, 1) : dpr;
  if(renderer.getPixelRatio() !== want){
    renderer.setPixelRatio(want);
    post.setSize(window.innerWidth, window.innerHeight);
  }
  if(post.ao.configuration.halfRes !== q.half) post.ao.configuration.halfRes = q.half;
  post.setAO(q.ao && !low);
  if(sunLight.shadow.mapSize.x !== q.shadow){
    sunLight.shadow.mapSize.set(q.shadow, q.shadow);
    sunLight.shadow.map?.dispose(); sunLight.shadow.map = null;
    shadowStamp++;
  }
}
document.addEventListener("pointermove", e=>{ if(e.buttons) lastInput = performance.now(); }, {passive:true});
canvas.addEventListener("wheel", ()=>{ lastInput = performance.now(); }, {passive:true});
function loop(){
  requestAnimationFrame(loop);
  if(photo?.active){ photoFrame(); return; }
  if(camAnim) camAnim();
  const now = performance.now();
  const dt = (now - (loop.t || now))/1000; loop.t = now;
  if(flying() && observer.tick(dt)) dirty = true;
  const moving = !!camAnim || playing || now - lastInput < 160;
  if(moving !== lowQ && (dirty || !moving)){ lowQ = moving; applyQuality(lowQ); dirty = true; }
  if(!dirty && !playing) return;
  dirty = false;
  const sp = updateSun();
  /* shadows depend on the sun and the yard, never on the camera */
  const sunKey = sunLight.position.x.toFixed(2)+","+sunLight.position.y.toFixed(2)+","+sunLight.position.z.toFixed(2);
  if(sunKey !== lastSunKey || shadowStamp !== lastShadowStamp){
    renderer.shadowMap.needsUpdate = true;
    lastSunKey = sunKey; lastShadowStamp = shadowStamp;
  }
  /* Plan symbols are flat colour, some of it white: with the bloom pass on, a
     white-flowered plant would glow. Bloom is only for the sun, so it sits out
     while symbols are showing. */
  post.setBloom(!(plantMode() === "symbols" && S.objects.some(isPlanting)));
  post.render();
  updateLabels();
  updateShapeEditor();
  updateSlopeEditor();
  updateReadout(sp);
  updateCompass();
}

/* ============================================================ labels ------- */
const labelHost = document.getElementById("labels");
const treeCenter = document.getElementById("treeCenter");
const labelPool = [];
const _v = new THREE.Vector3();
function project(x, y, z){
  _v.set(x, y, z).project(camera);
  return {x:(_v.x*.5+.5)*window.innerWidth, y:(-_v.y*.5+.5)*window.innerHeight, z:_v.z};
}
const camRight = new THREE.Vector3();
function updateLabels(){
  let n = 0;
  camRight.setFromMatrixColumn(camera.matrixWorld, 0);
  const take = cls=>{
    let el = labelPool[n];
    if(!el){ el = document.createElement("div"); labelHost.appendChild(el); labelPool.push(el); }
    el.className = "lbl "+cls; el.style.display = "block"; n++;
    return el;
  };
  for(const o of S.objects){
    if(!isBed(o) || (design && design.bedId === o.id)) continue;
    if(o.type === "planting" && !S.heat) continue;
    const st = bedStats.get(o.id);
    if(!st) continue;
    const p = project(o.x, 1.2 + groundHeight(o.x, o.y), o.y);
    if(p.z > 1) continue;
    const el = take(st.avg >= S.fullSun ? "sun" : "low");
    el.textContent = st.avg.toFixed(1)+" h";
    el.style.left = p.x+"px"; el.style.top = p.y+"px";
  }
  if(measure.a && (measure.b || measure.live)){
    const b = measure.b || measure.live;
    const d = Math.hypot(b.x-measure.a.x, b.y-measure.a.y);
    const mid = {x:(measure.a.x+b.x)/2, y:(measure.a.y+b.y)/2}, p = project(mid.x, .8 + groundHeight(mid.x, mid.y), mid.y);
    if(p.z <= 1){
      const el = take("meas");
      const ft = Math.floor(d), inch = Math.round((d-ft)*12);
      el.textContent = metric() ? (d*.3048).toFixed(2)+" m" : d.toFixed(1)+" ft · "+ft+"' "+inch+'"';
      const up = groundHeight(b.x, b.y) - groundHeight(measure.a.x, measure.a.y);
      if(Math.abs(up) >= .05) el.textContent += " · "+uL(Math.abs(up), metric() ? 2 : 1)+(up > 0 ? " higher" : " lower");
      el.style.left = p.x+"px"; el.style.top = (p.y-14)+"px";
    }
  }
  /* plant numbers: the same number on every plant of a kind, as on a planting plan */
  if(S.plantLabels) for(const bed of S.objects){
    if(!isPlanting(bed) || !bed.plants?.length) continue;
    const designing = design && design.bedId === bed.id;
    const flat = S.simple || plantMode() === "symbols";
    if(!designing && !flat) continue;
    const F = bedFillOf(bed);
    const nos = new Map(bedLegend(bed).map(r=>[r.k, r.no])), a = (bed.rot||0)*DEG;
    for(const pl of bed.plants){
      const q = rot2(pl.x, pl.y, a), r = plantRadius(pl), wx = bed.x+q.x, wz = bed.y+q.y;
      const y = flat ? .1 + (F?.max || 0) : plantByKey(pl.k).h*(pl.s||1) + (F ? F.at(pl.x, pl.y) : 0);
      const up = groundHeight(wx, wz), p = project(wx, y + up, wz);
      if(p.z > 1 || p.z < -1 || p.x < -20 || p.y < -20 || p.x > innerWidth+20 || p.y > innerHeight+20) continue;
      const e = project(wx + camRight.x*r, y + up, wz + camRight.z*r);
      if(Math.hypot(e.x-p.x, e.y-p.y) < 9) continue;
      const el = take("pno" + (designing && design.sel === pl.id ? " on" : ""));
      el.textContent = nos.get(pl.k);
      el.style.left = p.x+"px"; el.style.top = p.y+"px";
    }
  }
  for(let i=n;i<labelPool.length;i++) labelPool[i].style.display = "none";
  const o = selected();
  const center = S.simple && o?.type === "tree" ? project(o.x, groundHeight(o.x, o.y), o.y) : null;
  treeCenter.hidden = !center || center.z < -1 || center.z > 1;
  if(!treeCenter.hidden){
    treeCenter.style.left = center.x+"px";
    treeCenter.style.top = center.y+"px";
  }
}
function updateReadout(sp){
  const {rise, set} = dayEdges();
  document.getElementById("clockbig").textContent = fmtTime(S.minutes);
  document.getElementById("datelbl").textContent =
    new Date(S.date+"T12:00:00").toLocaleDateString(undefined,{weekday:"short",month:"short",day:"numeric"});
  document.getElementById("rEl").textContent = sp.el > 0 ? sp.el.toFixed(1)+"°" : "below horizon";
  document.getElementById("rAz").textContent = sp.el > 0 ? Math.round(sp.az)+"° "+compassName(sp.az) : "—";
  if(sp.el <= 0) document.getElementById("rEl").textContent = "Below";
  document.getElementById("rShad").textContent = sp.el > .5
    ? (metric() ? (3/Math.tan(Math.max(1.2,sp.el)*DEG)).toFixed(1)+" m" : (10/Math.tan(Math.max(1.2,sp.el)*DEG)).toFixed(1)+" ft") : "—";
  const ed = dayEdges();
  document.getElementById("rDay").textContent = ed.polar === "day" ? "Sun up all day"
    : ed.polar === "night" ? "Sun below horizon all day"
    : fmtTime(rise).replace(/ /,"")+" – "+fmtTime(set).replace(/ /,"");
  document.getElementById("rNoon").textContent = ed.polar === "night" ? "—"
    : fmtTime(ed.noon).replace(/ /,"")+" · "+ed.peak.toFixed(0)+"°";
  document.getElementById("loclbl").textContent = S.place ? S.place.replace(/,\s*(USA|United States)$/,"") : placeLabel();
  moveBead(sp);
}
let compassKey = null;
function updateCompass(){
  const rot = orbit.az - S.north, key = rot.toFixed(1);
  if(key === compassKey) return;
  compassKey = key;
  document.getElementById("compsvg").innerHTML = `
    <g transform="rotate(${rot} 50 50)">
      <path d="M50 14 L60 46 L40 46 Z" fill="#D4A85A"/>
      <path d="M50 86 L40 54 L60 54 Z" fill="rgba(236,231,218,.3)"/>
      <text x="50" y="11" text-anchor="middle" font-size="10" font-weight="600"
            fill="#D4A85A" font-family="Geist,sans-serif">N</text>
    </g>`;
}

/* ============================================================ outline editor
   A flat overlay rather than 3D handles: big screen-space targets, live edge
   lengths you can type into, and no raycasting to fight with. */
const shapeEdit = document.getElementById("shapeEdit");
const shapeSvg = document.getElementById("shapeSvg");
const shTip = document.getElementById("shTip");
let shPool = {nodes:[], adds:[], lens:[]}, shDrag = null, shEditingLen = null;

function shapePoolSize(n){
  const mk = (cls, host)=>{ const d = document.createElement("div"); d.className = cls; shapeEdit.appendChild(d); return d; };
  while(shPool.nodes.length < n){
    const i = shPool.nodes.length;
    const nd = mk("sh-node");
    nd.dataset.i = i;
    nd.addEventListener("pointerdown", e=>{
      e.stopPropagation(); e.preventDefault();
      nd.setPointerCapture(e.pointerId);
      document.activeElement?.blur();       // so the keyboard acts on the dot, not on a box left open
      activeNode = +nd.dataset.i;
      shDrag = {i:activeNode, id:e.pointerId};
      panelFor = null; drawPanel(); markDirty();
    });
    nd.addEventListener("pointermove", e=>{
      if(!shDrag || shDrag.id !== e.pointerId) return;
      const o = selected();
      if(!isPoly(o)) return;
      const g = groundAt(e.clientX, e.clientY);
      if(!g) return;
      /* Alt lets a corner go anywhere, not only to grid points */
      const s = e.altKey ? g : snapPt(g);
      o.poly[shDrag.i] = localOf(o, s.x, s.y);
      if(o.type === "boundary") afterBoundaryChange(false);
      else { queueRebuild(o); updateSelection(); }
      markDirty();
    });
    const release = e=>{
      if(!shDrag || shDrag.id !== e.pointerId) return;
      shDrag = null;
      const o = selected();
      if(o && o.type === "boundary") afterBoundaryChange(true); else scheduleCompute();
      drawList(); panelFor = null; drawPanel();
    };
    nd.addEventListener("pointerup", release);
    nd.addEventListener("pointercancel", release);
    nd.addEventListener("dblclick", e=>{ e.stopPropagation(); removeNode(+nd.dataset.i); });
    shPool.nodes.push(nd);

    const ad = mk("sh-add");
    ad.textContent = "+";
    ad.dataset.i = i;
    ad.addEventListener("pointerdown", e=>{
      e.stopPropagation(); e.preventDefault();
      const o = selected();
      if(!isPoly(o)) return;
      const k = +ad.dataset.i, w = worldPoly(o), j = (k+1)%w.length;
      const mid = {x:(w[k].x+w[j].x)/2, y:(w[k].y+w[j].y)/2};
      if(isOpenPath(o) && k === w.length-1){
        /* past the last post: extend the run 10 ft in the same direction */
        const a = w[k-1] || {x:w[k].x-1, y:w[k].y}, L = Math.hypot(w[k].x-a.x, w[k].y-a.y) || 1;
        const end = snapPt({x:w[k].x + (w[k].x-a.x)/L*10, y:w[k].y + (w[k].y-a.y)/L*10});
        o.poly.push(localOf(o, end.x, end.y));
      }
      else if(o.type === "boundary") insertBoundaryCorner(k, mid);
      else o.poly.splice(k+1, 0, localOf(o, mid.x, mid.y));
      activeNode = k+1;
      if(o.type === "boundary") afterBoundaryChange(true);
      else { queueRebuild(o); scheduleCompute(); }
      panelFor = null; drawPanel(); drawList();
    });
    shPool.adds.push(ad);

    const ln = mk("sh-len");
    ln.dataset.i = i;
    ln.addEventListener("click", e=>{
      e.stopPropagation();
      const o = selected();
      if(!isPoly(o)) return;
      const k = +ln.dataset.i, w = worldPoly(o), j = (k+1)%w.length;
      const cur = Math.hypot(w[j].x-w[k].x, w[j].y-w[k].y);
      shEditingLen = k;
      ln.innerHTML = `<input type="text" value="${dli(cur)}"> ${lu()}`;
      const inp = ln.querySelector("input");
      inp.focus(); inp.select();
      const commit = ()=>{
        const v = fromDl(parseFloat(inp.value));
        shEditingLen = null;
        if(isFinite(v) && v > .5) setEdgeLength(o, k, v);
        markDirty();
      };
      inp.addEventListener("keydown", ev=>{
        if(ev.key === "Enter"){ ev.preventDefault(); commit(); inp.blur(); }
        if(ev.key === "Escape"){ shEditingLen = null; inp.blur(); }
      });
      inp.addEventListener("blur", ()=>{ if(shEditingLen === k) commit(); });
    });
    shPool.lens.push(ln);
  }
  for(let i=0;i<shPool.nodes.length;i++){
    const on = i < n;
    shPool.nodes[i].style.display = on ? "block" : "none";
    shPool.adds[i].style.display  = on ? "block" : "none";
    shPool.lens[i].style.display  = on ? "block" : "none";
  }
}
function setEdgeLength(o, k, len){
  const w = worldPoly(o), n = w.length, j = (k+1)%n;
  const dx = w[j].x-w[k].x, dy = w[j].y-w[k].y;
  const L = Math.hypot(dx,dy) || 1;
  const nx = w[k].x + dx/L*len, ny = w[k].y + dy/L*len;
  o.poly[j] = localOf(o, nx, ny);
  if(o.type === "boundary") afterBoundaryChange(true);
  else { queueRebuild(o); scheduleCompute(); }
  panelFor = null; drawPanel(); drawList();
}
function updateShapeEditor(){
  const o = selected();
  if(!nodeEdit || !isPoly(o)){
    if(shapeEdit.classList.contains("on")){ shapeEdit.classList.remove("on"); shapePoolSize(0); }
    return;
  }
  shapeEdit.classList.add("on");
  const w = worldPoly(o), n = w.length;
  shapePoolSize(n);
  const panels = [...document.querySelectorAll("#sunpanel,#top,#compass,#dock,#inspector")]
    .filter(e=>getComputedStyle(e).display!=="none")
    .map(e=>e.getBoundingClientRect())
    .filter(r=>r.width>0 && r.height>0 && r.right>0 && r.bottom>0 && r.left<innerWidth && r.top<innerHeight);
  const hideCovered = (element, clipped)=>{
    const r = element.getBoundingClientRect();
    element.style.visibility = clipped || panels.some(p=>r.right>p.left && r.left<p.right && r.bottom>p.top && r.top<p.bottom)
      ? "hidden" : "visible";
  };
  const P = w.map(p=>project(p.x, .35 + groundHeight(p.x, p.y), p.y));
  shapeSvg.innerHTML = `<defs><mask id="shape-panel-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="${innerWidth}" height="${innerHeight}">
    <rect width="${innerWidth}" height="${innerHeight}" fill="white"/>
    ${panels.map(p=>`<rect x="${p.left}" y="${p.top}" width="${p.width}" height="${p.height}" fill="black"/>`).join("")}
    </mask></defs><path mask="url(#shape-panel-mask)" d="${P.map((p,i)=>(i?"L":"M")+p.x.toFixed(1)+" "+p.y.toFixed(1)).join(" ")}${isOpenPath(o) ? "" : " Z"}"
    fill="${isOpenPath(o) ? "none" : "rgba(255,180,63,.07)"}" stroke="#ffb43f" stroke-width="${isOpenPath(o) ? 3 : 2}" stroke-linejoin="round" stroke-linecap="round"/>`;
  for(let i=0;i<n;i++){
    const nd = shPool.nodes[i];
    nd.dataset.i = i;
    nd.classList.toggle("on", i === activeNode);
    nd.style.left = P[i].x+"px"; nd.style.top = P[i].y+"px";
    const j = (i+1)%n;
    const mx = (P[i].x+P[j].x)/2, my = (P[i].y+P[j].y)/2;
    const len = Math.hypot(w[j].x-w[i].x, w[j].y-w[i].y);
    const dx = P[j].x-P[i].x, dy = P[j].y-P[i].y;
    const sl = Math.hypot(dx,dy) || 1;
    const ox = -dy/sl*22, oy = dx/sl*22;
    const ad = shPool.adds[i];
    ad.dataset.i = i;
    ad.style.left = (mx - ox*.55)+"px"; ad.style.top = (my - oy*.55)+"px";
    const ln = shPool.lens[i];
    ln.dataset.i = i;
    ln.style.left = (mx + ox)+"px"; ln.style.top = (my + oy)+"px";
    const tail = isOpenPath(o) && i === n-1;
    ln.style.display = tail ? "none" : "block";
    ad.classList.toggle("ext", tail);
    if(tail){
      /* the extend handle sits just past the last post */
      const a = P[i-1] || {x:P[i].x-1, y:P[i].y}, ex = P[i].x - a.x, ey = P[i].y - a.y, el = Math.hypot(ex, ey) || 1;
      ad.style.left = (P[i].x + ex/el*30)+"px"; ad.style.top = (P[i].y + ey/el*30)+"px";
    }
    if(shEditingLen !== i) ln.textContent =
      (o.type === "boundary" && S.boundaryLabels[i] ? S.boundaryLabels[i]+" · " : "") + uL(len, 1);
    hideCovered(nd,P[i].z>1 || P[i].z<-1);
    const clipped = P[i].z>1 || P[i].z<-1 || P[j].z>1 || P[j].z<-1;
    hideCovered(ad,clipped); hideCovered(ln,clipped);
  }
  shTip.textContent = o.type === "boundary"
    ? "Drag a corner · + adds one · tap a length to type it · double-tap a corner to remove"
    : isOpenPath(o) ? "Drag a post · + between posts adds a bend · + past the end extends · double-tap a post to remove"
    : "Reshaping " + o.name + " · tap a length to type an exact dimension";
  hideCovered(shTip,false);
}

/* ============================================================ sun arc ------ */
const arcSvg = document.getElementById("arc");
let arcGeom = null;
function buildArc(){
  const {rise, set, peak, polar} = dayEdges();
  /* draw at the arc's real aspect so labels don't stretch */
  const H = 92;
  const W = Math.max(220, Math.round(arcSvg.clientWidth*H/Math.max(1, arcSvg.clientHeight))) || 328;
  arcSvg.setAttribute("viewBox", "0 0 "+W+" "+H);
  const x0 = 14, x1 = W-14, base = 72, top = 16, pts = [], N = 70;
  for(let i=0;i<=N;i++){
    const m = rise + (set-rise)*i/N;
    pts.push([x0 + (x1-x0)*i/N, base - (Math.max(0,solarPos(m).el)/Math.max(1,peak))*(base-top)]);
  }
  arcGeom = {rise, set, peak, x0, x1, base, top, W};
  const d = pts.map((p,i)=>(i?"L":"M")+p[0].toFixed(1)+" "+p[1].toFixed(1)).join(" ");
  let ni = 0;
  for(let i=1;i<pts.length;i++) if(pts[i][1] < pts[ni][1]) ni = i;
  const noon = pts[ni], noonMin = rise + (set-rise)*ni/N;
  const capX = clamp(noon[0] + 9, x0 + 20, x1 - 100);
  const mono = `font-family="Geist Mono,monospace"`;
  const ends = polar === "night" ? "" : `
    <text x="${x0}" y="${H-4}" font-size="10.5" fill="#8A8C80" ${mono}>${polar === "day" ? "midnight" : fmtTime(rise)}</text>
    <text x="${x1}" y="${H-4}" font-size="10.5" fill="#8A8C80" text-anchor="end" ${mono}>${polar === "day" ? "midnight" : fmtTime(set)}</text>`;
  buildSunPath();
  arcSvg.innerHTML = `
    <defs><linearGradient id="ag" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#D4A85A" stop-opacity=".26"/>
      <stop offset="1" stop-color="#D4A85A" stop-opacity="0"/></linearGradient></defs>
    <path d="${d} L ${x1} ${base} L ${x0} ${base} Z" fill="url(#ag)"/>
    <line x1="4" y1="${base}" x2="${W-4}" y2="${base}" stroke="#3A443F"/>
    <path d="${d}" fill="none" stroke="#D4A85A" stroke-width="1.6"/>
    <line x1="${noon[0]}" y1="${noon[1]}" x2="${noon[0]}" y2="${base}" stroke="rgba(236,231,218,.2)" stroke-dasharray="2 3"/>
    ${ends}
    ${polar === "night" ? `<text x="${W/2}" y="${base-10}" font-size="11" fill="#A6A89A" text-anchor="middle" ${mono}>sun below the horizon all day</text>`
      : `<text x="${capX}" y="${base-7}" font-size="10" fill="#A6A89A" ${mono}>noon ${fmtTime(noonMin).replace(/ [AP]M/,"")} · ${peak.toFixed(0)}&#176;</text>`}
    <circle id="aglow" cx="${x0}" cy="${base}" r="13" fill="#D4A85A" opacity=".2"/>
    <circle id="abead" cx="${x0}" cy="${base}" r="7" fill="#F2D594" stroke="#141A17" stroke-width="1.5"/>`;
  buildRibbon();
}
/* Day length through the year at this latitude (NOAA declination), with
   today marked. Click or drag it to move the date. */
const ribbonSvg = document.getElementById("ribbon");
let ribbonKey = null;
function dayLengthH(doy){
  const g = 2*Math.PI/365*(doy - 1);
  const decl = .006918 - .399912*Math.cos(g) + .070257*Math.sin(g) - .006758*Math.cos(2*g)
             + .000907*Math.sin(2*g) - .002697*Math.cos(3*g) + .00148*Math.sin(3*g);
  const lat = S.lat*DEG, c = (Math.sin(-.833*DEG) - Math.sin(lat)*Math.sin(decl))/(Math.cos(lat)*Math.cos(decl));
  return c <= -1 ? 24 : c >= 1 ? 0 : 2*Math.acos(c)/DEG/15;
}
function dayOfYear(iso){
  const [Y,M,D] = iso.split("-").map(Number);
  return Math.round((Date.UTC(Y,M-1,D) - Date.UTC(Y,0,1))/86400000) + 1;
}
function buildRibbon(){
  if(!ribbonSvg) return;
  const W = 328, H = 34, doy = dayOfYear(S.date);
  const key = S.lat.toFixed(3)+"|"+doy;
  if(key === ribbonKey) return;
  ribbonKey = key;
  let lo = 24, hi = 0;
  for(let d=1; d<=366; d+=5){ const h = dayLengthH(d); lo = Math.min(lo, h); hi = Math.max(hi, h); }
  const mid = (lo+hi)/2, span = Math.max(4, hi-lo);
  const y = h=>30 - (((h - mid)/span) + .5)*24 - 2;
  const pts = [];
  for(let d=1; d<=366; d+=5) pts.push([(d-1)/365*W, y(dayLengthH(d))]);
  const wave = "M0 30 L"+pts.map(p=>p[0].toFixed(1)+" "+p[1].toFixed(1)).join(" L")+` L${W} 30 Z`;
  const tx = ((doy-1)/365*W).toFixed(1), ty = y(dayLengthH(doy)).toFixed(1);
  ribbonSvg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  ribbonSvg.innerHTML = `<path d="${wave}" fill="rgba(143,184,202,.16)" stroke="#8FB8CA" stroke-width="1.2" vector-effect="non-scaling-stroke"/>
    <line x1="0" y1="30" x2="${W}" y2="30" stroke="#2C3631" vector-effect="non-scaling-stroke"/>
    <line x1="${tx}" y1="2" x2="${tx}" y2="30" stroke="#D4A85A" stroke-width="1.5" vector-effect="non-scaling-stroke"/>
    <circle cx="${tx}" cy="${ty}" r="3.5" fill="#D4A85A"/>`;
  ribbonSvg.setAttribute("aria-label", `Day length through the year: ${dayLengthH(doy).toFixed(1)} hours today. Click to change the date.`);
}
if(ribbonSvg){
  let rd = false;
  const setFrom = e=>{
    const r = ribbonSvg.getBoundingClientRect();
    const doy = clamp(Math.round((e.clientX - r.left)/r.width*365) + 1, 1, 365);
    const Y = +S.date.slice(0,4), d = new Date(Date.UTC(Y, 0, doy));
    const iso = Y+"-"+String(d.getUTCMonth()+1).padStart(2,"0")+"-"+String(d.getUTCDate()).padStart(2,"0");
    if(iso === S.date) return;
    S.date = iso; $("date").value = iso;
    afterDateChange();
  };
  ribbonSvg.addEventListener("pointerdown", e=>{ rd = true; ribbonSvg.setPointerCapture(e.pointerId); setFrom(e); });
  ribbonSvg.addEventListener("pointermove", e=>{ if(rd) setFrom(e); });
  ribbonSvg.addEventListener("pointerup", ()=>{ rd = false; });
  ribbonSvg.addEventListener("pointercancel", ()=>{ rd = false; });
}
function moveBead(sp){
  if(!arcGeom) return;
  const {rise, set, peak, x0, x1, base, top} = arcGeom;
  const t = clamp((S.minutes - rise)/Math.max(1, set - rise), 0, 1);
  const x = x0 + (x1-x0)*t;
  const y = base - (Math.max(0, sp.el)/Math.max(1,peak))*(base-top);
  const bead = document.getElementById("abead"), glow = document.getElementById("aglow");
  if(bead){ bead.setAttribute("cx",x); bead.setAttribute("cy",y); }
  if(glow){ glow.setAttribute("cx",x); glow.setAttribute("cy",y);
            glow.setAttribute("opacity", sp.el > 0 ? .18 : 0); }
}
function arcSet(clientX){
  if(!arcGeom) return;
  const r = arcSvg.getBoundingClientRect();
  const {rise, set, x0, x1, W} = arcGeom;
  const t = clamp(((clientX - r.left)/r.width*W - x0)/(x1-x0), 0, 1);
  S.minutes = Math.round(rise + (set-rise)*t);
  markDirty();
}
let arcDrag = false;
arcSvg.addEventListener("pointerdown", e=>{ arcDrag = true; arcSvg.setPointerCapture(e.pointerId); arcSet(e.clientX); });
arcSvg.addEventListener("pointermove", e=>{ if(arcDrag) arcSet(e.clientX); });
arcSvg.addEventListener("pointerup", ()=>{ arcDrag = false; });
arcSvg.addEventListener("pointercancel", ()=>{ arcDrag = false; });

/* ============================================================ pointer ------ */
const raycaster = new THREE.Raycaster();
const GROUND = new THREE.Plane(new THREE.Vector3(0,1,0), 0);
const CANOPY_PLANE = new THREE.Plane(new THREE.Vector3(0,1,0), -.07);
const pointers = new Map();
let mode = null, pinch = null, dragObj = null, dragOff = null, panGrab = null;
let dragPlant = null, plantMoved = false, stampDown = null;
let measure = {a:null, b:null, live:null};

function ndc(x,y){
  const r = canvas.getBoundingClientRect();
  return {x:(x-r.left)/r.width*2-1, y:-(y-r.top)/r.height*2+1};
}
/* where a ray first meets sloping land, with `over` feet of fill on it */
function landHit(ray, over){
  const {origin:o, direction:d} = ray;
  if(d.y >= -1e-6) return null;
  const top = Math.max(0, TERR.max) + (over ? 4 : 0), t0 = Math.max(0, (top - o.y)/d.y), t1 = (Math.min(0, TERR.min) - o.y)/d.y;
  if(t1 <= 0) return null;
  const gap = t=>{ const x = o.x + d.x*t, z = o.z + d.z*t; return o.y + d.y*t - groundHeight(x, z) - (over ? over(x, z) : 0); };
  const n = clamp(Math.ceil(Math.hypot(d.x, d.z)*(t1 - t0)/TERR.g), 4, 300);
  let a = t0, b = t1;
  for(let i = 1; i <= n; i++){ const t = t0 + (t1 - t0)*i/n; if(gap(t) <= 0){ b = t; break; } a = t; }
  for(let i = 0; i < 24; i++){ const m = (a + b)/2; if(gap(m) > 0) a = m; else b = m; }
  return {x:o.x + d.x*b, y:o.z + d.z*b};
}
function groundAt(sx, sy){
  raycaster.setFromCamera(ndc(sx,sy), camera);
  if(TERR){
    const bed = design && designBed(), F = bed && bedFillOf(bed);
    return landHit(raycaster.ray, F ? (x, y)=>{ const l = localOf(bed, x, y); return F.at(l.x, l.y); } : null);
  }
  const hit = new THREE.Vector3();
  if(!raycaster.ray.intersectPlane(GROUND, hit)) return null;
  const F = design && designBed() && bedFillOf(designBed());
  if(F && raycaster.ray.direction.y < -.05){
    /* on a heaped bed, the point under the pointer is up on the fill */
    const bed = designBed(), plane = new THREE.Plane(new THREE.Vector3(0,1,0), 0), p = hit.clone();
    for(let i = 0; i < 6; i++){
      const l = localOf(bed, p.x, p.z);
      plane.constant = -F.at(l.x, l.y);
      if(!raycaster.ray.intersectPlane(plane, p)) return {x:hit.x, y:hit.z};
    }
    return {x:p.x, y:p.z};
  }
  return {x:hit.x, y:hit.z};
}
function pickObject(sx, sy){
  raycaster.setFromCamera(ndc(sx,sy), camera);
  objGroup.updateMatrixWorld(true);
  const hits = raycaster.intersectObjects(objGroup.children, true);
  if(S.simple){
    let p = raycaster.ray.intersectPlane(CANOPY_PLANE, new THREE.Vector3());
    if(TERR){ const g = landHit(raycaster.ray); p = g && new THREE.Vector3(g.x, groundHeight(g.x, g.y) + .07, g.y); }
    if(p){
      for(const o of S.objects){
        if(o.type !== "tree") continue;
        const m = meshes.get(o.id), r = m?.userData.canopyRadius;
        if(r != null && (p.x-o.x)**2+(p.z-o.y)**2 <= r*r){
          hits.push({distance:raycaster.ray.origin.distanceTo(p), object:m});
        }
      }
      // Visible objects above the footprint remain selectable through its empty interior.
      hits.sort((a,b)=>a.distance-b.distance);
    }
  }
  for(const h of hits){
    const id = h.object.userData.id;
    if(id != null) return S.objects.find(o=>o.id === id) || null;
  }
  return null;
}
function snapPt(p){
  if(!S.snap) return p;
  const q = worldToGrid(p);
  return gridToWorld({x:Math.round(q.x/S.grid)*S.grid, y:Math.round(q.y/S.grid)*S.grid});
}
function grabPan(sx, sy){
  camAnim = null;
  camera.updateMatrixWorld(true);
  raycaster.setFromCamera(ndc(sx,sy), camera);
  const anchor = new THREE.Vector3();
  if(raycaster.ray.direction.y >= -1e-6 || !raycaster.ray.intersectPlane(GROUND, anchor)){
    toast("Start panning on the grid below the horizon.");
    return null;
  }
  return {anchor, plane:GROUND.clone(), horizonWarning:false};
}
function panTo(grab, sx, sy){
  if(!grab) return;
  camera.updateMatrixWorld(true);
  raycaster.setFromCamera(ndc(sx,sy), camera);
  const hit = raycaster.ray.direction.y < -1e-6
    ? raycaster.ray.intersectPlane(grab.plane, new THREE.Vector3()) : null;
  // A ground point cannot project above the horizon without moving below ground.
  // Pause at that singularity; resume the same anchor when the pointer returns.
  if(!hit){
    if(!grab.horizonWarning) toast("Drag back below the horizon to continue panning.");
    grab.horizonWarning = true;
    return;
  }
  grab.horizonWarning = false;
  const delta = grab.anchor.clone().sub(hit);
  orbit.tx += delta.x; orbit.ty += delta.y; orbit.tz += delta.z;
  applyCamera();
}
function zoomDistance(distance, grab){
  const max = activeView === "vplan" ? Math.max(1200, planFitDistance(gridBounds())*2) : 1200;
  const next = clamp(distance, 8, max), ratio = next/orbit.dist;
  if(grab){
    const a = grab.anchor;
    orbit.tx = a.x + (orbit.tx-a.x)*ratio;
    orbit.ty = a.y + (orbit.ty-a.y)*ratio;
    orbit.tz = a.z + (orbit.tz-a.z)*ratio;
  }
  orbit.dist = next;
  applyCamera();
}
canvas.addEventListener("pointerdown", e=>{
  camAnim = null;
  canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, {x:e.clientX, y:e.clientY});
  if(pointers.size === 2){
    mode = "pinch"; dragObj = null; slopeUI.down = null; if(slopeUI.draw && !slopeUI.draw.waiting) slopeUI.draw = null;
    const p = [...pointers.values()];
    pinch = {d0:Math.max(1, Math.hypot(p[0].x-p[1].x, p[0].y-p[1].y)), s0:orbit.dist,
             mx:(p[0].x+p[1].x)/2, my:(p[0].y+p[1].y)/2};
    panGrab = grabPan(pinch.mx, pinch.my);
    return;
  }
  if(pointers.size > 2) return;
  /* middle button, right button, shift, or the pan tool all mean "slide the view" */
  const wantPan = (e.button === 1 || e.button === 2 || e.shiftKey || tool === "pan");
  if(wantPan){
    e.preventDefault();
    panGrab = grabPan(e.clientX, e.clientY);
    mode = "pan";
    canvas.style.cursor = "grabbing";
    return;
  }
  if(tool === "measure"){
    const g = groundAt(e.clientX, e.clientY);
    if(g){
      const s = snapPt(g);
      if(!measure.a || measure.b) measure = {a:s, b:null, live:s};
      else measure.b = s;
      drawMeasureLine();
    }
    mode = "measure";
    return;
  }
  if(S.sel === SLOPE && !obsMode){ slopePointerDown(e); return; }
  if(design){
    /* Designing a bed: the pointer works on its plants, never on the yard. */
    const bed = designBed(), g = groundAt(e.clientX, e.clientY);
    stampDown = null;
    if(bed && g && e.button === 0){
      const l = localOf(bed, g.x, g.y);
      if(design.stamp) stampDown = {x:e.clientX, y:e.clientY};     // placed on release, if this was a click and not a pan
      else {
        let pl = plantAt(bed, l.x, l.y);
        if(pl){
          if(e.altKey){ pl = {...pl, id:nid()}; bed.plants.push(pl); rebuildObject(bed); }
          design.sel = pl.id;
          dragPlant = pl; dragOff = {x:pl.x-l.x, y:pl.y-l.y}; plantMoved = !!e.altKey; mode = "plant";
          updatePlantRing(); drawPanel();
          return;
        }
        if(design.sel != null){ design.sel = null; updatePlantRing(); drawPanel(); }
      }
    }
    mode = activeView === "vplan" ? "pan" : "orbit";
    if(mode === "pan"){ panGrab = grabPan(e.clientX, e.clientY); canvas.style.cursor = "grabbing"; }
    return;
  }
  /* Observing: look only, nothing in the yard can be picked up */
  const hitObj = obsMode ? null : pickObject(e.clientX, e.clientY);
  if(tool !== "select" && !hitObj){
    const g = groundAt(e.clientX, e.clientY);
    if(g){ addObject(tool, snapPt(g)); mode = null; return; }
  }
  if(hitObj){
    if(hitObj.id !== S.sel){ nodeEdit = false; activeNode = null; }
    select(hitObj.id);
    tapSel = {x:e.clientX, y:e.clientY, t:performance.now()};
    const g = groundAt(e.clientX, e.clientY);
    /* a fence is easy to catch by accident: it only moves while being reshaped */
    const still = hitObj.type === "fence" && !nodeEdit;
    if(g && !S.locked && !hitObj.locked && !still){ dragObj = hitObj; dragOff = {x:hitObj.x-g.x, y:hitObj.y-g.y}; mode = "drag"; return; }
    if(S.locked || hitObj.locked || still) lockGrab = {x:e.clientX, y:e.clientY, own:!S.locked && (hitObj.locked || "fence")};
  }
  mode = activeView === "vplan" ? "pan" : "orbit";
  if(mode === "pan"){
    panGrab = grabPan(e.clientX, e.clientY);
    canvas.style.cursor = "grabbing";
  }
  if(!hitObj && tool === "select" && !nodeEdit) select(null);
});
canvas.addEventListener("mousedown", e=>{ if(e.button === 1) e.preventDefault(); });
canvas.addEventListener("auxclick", e=>{ if(e.button === 1) e.preventDefault(); });
canvas.addEventListener("pointermove", e=>{
  const held = pointers.has(e.pointerId);
  if(!held && design?.stamp && tool === "select") moveStampGhost(e.clientX, e.clientY);
  if(!held && !(tool === "measure" && measure.a && !measure.b)) return;
  const prev = held ? pointers.get(e.pointerId) : null;
  if(held) pointers.set(e.pointerId, {x:e.clientX, y:e.clientY});
  if(mode === "pinch" && pointers.size >= 2){
    const p = [...pointers.values()];
    const d = Math.max(1, Math.hypot(p[0].x-p[1].x, p[0].y-p[1].y));
    zoomDistance(pinch.s0 * pinch.d0/d, panGrab);
    const mx = (p[0].x+p[1].x)/2, my = (p[0].y+p[1].y)/2;
    panTo(panGrab, mx, my);
    return;
  }
  if(!held && tool === "measure"){
    const g = groundAt(e.clientX, e.clientY);
    if(g){ measure.live = snapPt(g); drawMeasureLine(); }
    return;
  }
  if(mode === "slopeline" && slopeUI.draw){
    const g = groundAt(e.clientX, e.clientY);
    if(g){ slopeUI.draw.b = g; markDirty(); }
    return;
  }
  if(mode === "plant" && dragPlant){
    const bed = designBed(), g = groundAt(e.clientX, e.clientY);
    if(bed && g){
      /* free placement: plants ignore the yard grid */
      const l = localOf(bed, g.x, g.y);
      dragPlant.x = +(l.x+dragOff.x).toFixed(2); dragPlant.y = +(l.y+dragOff.y).toFixed(2);
      plantMoved = true;
      queueRebuild(bed); updatePlantRing();
    }
    return;
  }
  if(mode === "drag" && dragObj){
    const g = groundAt(e.clientX, e.clientY);
    if(g){
      const np = snapPt({x:g.x+dragOff.x, y:g.y+dragOff.y});
      carryParts(dragObj, np.x - dragObj.x, np.y - dragObj.y);
      dragObj.x = np.x; dragObj.y = np.y;
      placeObject(dragObj); updateSelection(); drawPanel(); drawList();
    }
    return;
  }
  if(!prev) return;
  if(lockGrab && Math.hypot(e.clientX - lockGrab.x, e.clientY - lockGrab.y) > 6){ lockedHint(lockGrab.own); lockGrab = null; }
  const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
  if(mode === "orbit" && activeView !== "vplan"){
    orbit.az -= dx*.3;
    orbit.el = clamp(orbit.el + dy*.3, 1, 90);
    applyCamera();
  } else if(mode === "pan"){ panTo(panGrab, e.clientX, e.clientY); }
});
let lockGrab = null;
/* on phones, a tap (not a drag) on an item opens its menu as a bottom sheet */
let tapSel = null;
function endPointer(e){
  lockGrab = null;
  if(tapSel && e.type === "pointerup" && S.sel != null && isPhone()
     && Math.hypot(e.clientX - tapSel.x, e.clientY - tapSel.y) < 10 && performance.now() - tapSel.t < 600) openSheet(true);
  tapSel = null;
  if(mode === "pan" && e.type === "pointerup") panTo(panGrab, e.clientX, e.clientY);
  pointers.delete(e.pointerId);
  if(mode === "pinch" && pointers.size === 1){
    const p = [...pointers.values()][0];
    panGrab = grabPan(p.x, p.y);
    mode = "pan";
  }
  if(mode === "drag") scheduleCompute();
  slopePointerUp(e);
  if(mode === "plant"){
    if(plantMoved){ scheduleCompute(); syncProject(); }
    dragPlant = null; panelFor = null; drawPanel();
  }
  if(stampDown && design?.stamp && e.type === "pointerup" && pointers.size === 0
     && Math.hypot(e.clientX-stampDown.x, e.clientY-stampDown.y) < 6){
    const g = groundAt(e.clientX, e.clientY);
    if(g) stampPlant(g);
  }
  stampDown = null;
  dragObj = null;
  if(pointers.size === 0){
    if(mode !== "measure") mode = null;
    panGrab = null; pinch = null;
    canvas.style.cursor = tool === "pan" ? "grab" : tool === "select" ? "default" : "crosshair";
  }
}
canvas.addEventListener("pointerup", endPointer);
canvas.addEventListener("pointercancel", endPointer);
canvas.addEventListener("contextmenu", e=>{ e.preventDefault(); if(design && design.stamp) setStamp(null); });
canvas.addEventListener("dblclick", e=>{
  if(design) return;
  const hit = tool === "select" ? pickObject(e.clientX, e.clientY) : null;
  if(isPlanting(hit)){ enterDesign(hit); return; }
  const g = groundAt(e.clientX, e.clientY);
  if(g) recenterOn(g.x, g.y);
});
let lastTap = 0, lastTapPt = null;
canvas.addEventListener("pointerup", e=>{        // double-tap to re-centre on touch
  if(e.pointerType === "mouse") return;
  const now = performance.now();
  if(design){ lastTap = 0; return; }
  if(now - lastTap < 320 && lastTapPt && Math.hypot(e.clientX-lastTapPt.x, e.clientY-lastTapPt.y) < 26){
    const g = groundAt(e.clientX, e.clientY);
    if(g) recenterOn(g.x, g.y);
    lastTap = 0;
  } else { lastTap = now; lastTapPt = {x:e.clientX, y:e.clientY}; }
});
canvas.addEventListener("wheel", e=>{
  e.preventDefault();
  camAnim = null;
  const grab = mode === "pan" ? panGrab : activeView === "vplan" ? grabPan(e.clientX, e.clientY) : null;
  zoomDistance(orbit.dist*(e.deltaY > 0 ? 1.12 : 1/1.12), grab);
  if(mode === "pan") panTo(panGrab, e.clientX, e.clientY);
}, {passive:false});

function drawMeasureLine(){
  if(measureLine){ helperGroup.remove(measureLine); measureLine.geometry.dispose(); measureLine = null; }
  const b = measure.b || measure.live;
  if(!measure.a || !b) return;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(laid([measure.a.x,OVER+.2,measure.a.y, b.x,OVER+.2,b.y]),3));
  measureLine = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({color:0x7fd4e8}));
  measureLine.renderOrder = 5;
  helperGroup.add(measureLine);
  markDirty();
}

/* ============================================================ objects ------ */
function addObject(kind, p){
  let o;
  const rot = gridFrame().angle;
  if(kind === "tree"){
    /* A new tree goes in today at nursery size and grows from there. */
    o = fromPreset(pendingPreset || PRESETS[0].n, p.x, p.y);
    if(o.mine) plantMyTree(treeEntryFor(o.mine).rec);
    o.planted = +todayISO().slice(0,4); o.plantH = defaultPlantH(o);
  }
  else if(kind === "bed") o = {id:nid(), type:"bed", name:"Garden bed", x:p.x, y:p.y, w:12, h:4, rot};
  else if(kind === "planting") o = {id:nid(), type:"planting", name:"Planting bed", x:p.x, y:p.y, rot,
                                    poly:starterOutline(16, 7), smooth:true, mulch:"bark", fill:.35, plants:[]};
  else if(kind === "deck") o = {id:nid(), type:"deck", name:"Deck", x:p.x, y:p.y, rot, height:.5, poly:rectPoly(16,12)};
  else if(kind === "fence"){
    /* a straight 40 ft run to start; drag its posts and add bends */
    const st = S.fence.style in FENCE_STYLES ? S.fence.style : "privacy";
    o = {id:nid(), type:"fence", name:"Fence", x:p.x, y:p.y, rot, style:st, height:S.fence.height || 6,
         density:FENCE_STYLES[st].dens, poly:[{x:-20, y:0}, {x:20, y:0}]};
  }
  else if(Object.hasOwn(PAVING,kind)){
    const preset = PAVING[kind];
    o = {id:nid(),type:kind,name:preset.name,x:p.x,y:p.y,rot,poly:rectPoly(preset.w,preset.h)};
  } else o = {id:nid(), type:"structure", name:"Shed", x:p.x, y:p.y, rot, height:10, poly:rectPoly(12,10)};
  S.objects.push(o);
  rebuildObject(o);
  if(o.type === "tree"){
    plantUsed("trees", keyOfTree(o));
    const ahead = yearsAhead();
    toast(`Planted this year at ${uL(o.plantH, 1)}; grows toward ${uL(o.height)}.`
      + (ahead > 0 ? ` Showing it ${ahead} yr${ahead === 1 ? "" : "s"} on.` : ` “Trees in” on the sun card looks ahead.`));
    syncYears();
  }
  nodeEdit = isPaved(o) || o.type === "fence"; activeNode = null;
  select(o.id);
  setTool("select");
  scheduleCompute();
  if(isPaved(o) || o.type === "fence"){
    setView("vplan");
    if(window.innerWidth <= 1020) openSheet(true);
    toast(o.type === "fence" ? "Drag the posts to place the fence. + between posts adds a bend; the + past the end extends it."
      : "Drag corners or add points to shape the "+kind+". Choose Done reshaping when finished.");
  }
  if(isPlanting(o)){
    if(window.innerWidth <= 1020) openSheet(true);
    toast("Planting bed added. Choose Edit this bed to fill it with plants.");
  }
}
function removeSelected(){
  if(S.sel === BOUNDARY) return;
  if(S.sel === SLOPE){ removeSlopePick(); return; }
  const m = meshes.get(S.sel);
  if(m){ objGroup.remove(m); disposeTree(m); meshes.delete(S.sel); markShadows(); }
  S.objects = S.objects.filter(o=>o.id !== S.sel);
  nodeEdit = false; activeNode = null;
  select(null);
  scheduleCompute();
}
const isPhone = ()=>matchMedia("(max-width:1020px)").matches;
function select(id){
  if(design && id !== design.bedId) exitDesign(true);
  S.sel = id;
  document.body.classList.toggle("hassel", id != null);
  if(id == null && document.getElementById("inspector")?.classList.contains("open")) openSheet(false);
  const lbl = document.getElementById("sheetlbl");
  if(lbl) lbl.textContent = id === BOUNDARY ? "Edit property line" : id === SLOPE ? "Edit yard slope" : id != null ? "Edit " + (S.objects.find(o=>o.id === id)?.name || "item") : "Edit";
  if(id !== BOUNDARY && !S.objects.find(o=>o.id===id)){ nodeEdit = false; activeNode = null; }
  if(id !== SLOPE){ slopeUI.pick = slopeUI.adding = slopeUI.draw = null; syncSlopeBar(); }
  document.body.classList.toggle("sloping", id === SLOPE);
  buildContours();
  updateSelection();
  drawPanel();
  drawList();
}

/* ============================================================ bed designer --
   Designing is a mode on one planting bed. The plan camera frames the bed,
   the inspector becomes a plant palette and key, and the pointer places,
   moves and removes plants instead of yard objects. Plants sit wherever they
   are dropped (no grid) and may overlap. */
let design = null;       // {bedId, sel, stamp, cat, q, view}
let plantRing = null, stampGhost = null;
function designBed(){ return design ? S.objects.find(o=>o.id === design.bedId && isPlanting(o)) || null : null; }
function designPlant(){ const bed = designBed(); return bed && design.sel != null ? bed.plants.find(p=>p.id === design.sel) || null : null; }
function plantWorld(bed, pl){ const q = rot2(pl.x, pl.y, (bed.rot||0)*DEG); return {x:bed.x+q.x, y:bed.y+q.y}; }
function ringMesh(r, width, color, opacity){
  const geo = new THREE.RingGeometry(Math.max(.02, r), r + width, 56);
  geo.rotateX(-Math.PI/2);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({color, transparent:true, opacity, side:THREE.DoubleSide, depthWrite:false, depthTest:false}));
  m.renderOrder = 6;
  return m;
}
function dropHelper(m){ if(m){ helperGroup.remove(m); m.geometry.dispose(); m.material.dispose(); } return null; }
function updatePlantRing(){
  plantRing = dropHelper(plantRing);
  const bed = designBed(), pl = designPlant();
  if(pl){
    const w = plantWorld(bed, pl), r = plantRadius(pl);
    plantRing = ringMesh(r, Math.max(.07, r*.07), 0xffb43f, .95);
    plantRing.position.set(w.x, OVER + .14 + (bedFillOf(bed)?.max || 0) + groundHeight(w.x, w.y), w.y);
    helperGroup.add(plantRing);
  }
  markDirty();
}
function setStamp(k){
  if(!design) return;
  design.stamp = k || null; design.sel = null;
  if(design.edit && design.edit !== design.stamp) design.edit = null;
  stampGhost = dropHelper(stampGhost);
  if(design.stamp){
    const r = plantByKey(design.stamp).w/2;
    stampGhost = ringMesh(r*.96, r*.04 + .03, 0xffffff, .8);
    stampGhost.visible = false;
    helperGroup.add(stampGhost);
    setTool("select");
    if(window.innerWidth <= 1020) openSheet(false);     // on a phone the sheet covers the bed
  }
  canvas.style.cursor = design.stamp ? "copy" : "default";
  syncStampBar();
  updatePlantRing(); panelFor = null; drawPanel();
}
function moveStampGhost(sx, sy){
  if(!stampGhost) return;
  const g = groundAt(sx, sy);
  stampGhost.visible = !!g;
  if(g) stampGhost.position.set(g.x, OVER + .14 + surfaceHeight(g.x, g.y), g.y);
  markDirty();
}
function stampPlant(g){
  const bed = designBed();
  if(!bed || !design.stamp) return;
  const l = localOf(bed, g.x, g.y), outline = bedOutline(bed), reach = plantByKey(design.stamp).w/2 + 1;
  let near = pointInPoly(outline, l.x, l.y);
  for(let i=0,j=outline.length-1; !near && i<outline.length; j=i++)
    near = distToSeg(l.x, l.y, outline[j].x, outline[j].y, outline[i].x, outline[i].y).d <= reach;
  if(!near){ toast("Click inside the bed to plant. Esc stops placing."); return; }
  bed.plants.push({id:nid(), k:design.stamp, x:+l.x.toFixed(2), y:+l.y.toFixed(2)});
  rebuildObject(bed);
  plantUsed("plants", design.stamp);
  scheduleCompute(); panelFor = null; drawPanel(); drawList();
}
function removePlant(id){
  const bed = designBed();
  if(!bed) return;
  bed.plants = bed.plants.filter(p=>p.id !== id);
  if(design.sel === id) design.sel = null;
  rebuildObject(bed); updatePlantRing();
  scheduleCompute(); panelFor = null; drawPanel(); drawList();
}
function setPlantView(v){
  v = v === "symbols" ? "symbols" : "plants";
  if(plantMode() !== v){
    if(design) design.view = v; else { S.plantView = v; scheduleHist(); }
    rebuildPlantings();
  }
  syncLayers(); panelFor = null; drawPanel(); markDirty();
}
/* While a bed is being edited, the trees that reach over it can be switched
   off to see what is underneath, and back on to plant around them. */
let designTrees = true;
function applyDesignVisibility(){
  const bed = designBed(), reach = bed ? objReach(bed) : 0;
  let changed = false;
  for(const o of S.objects){
    if(o.type !== "tree") continue;
    const m = meshes.get(o.id);
    if(!m) continue;
    const hide = !!bed && !designTrees && !S.simple && Math.hypot(o.x-bed.x, o.y-bed.y) < o.spread/2 + reach;
    if(m.visible === hide){ m.visible = !hide; changed = true; }
  }
  if(changed){ markShadows(); markDirty(); }
}
/* ---------- placing plants: a bar over the yard says so, and ends it ---------- */
function syncStampBar(){
  let bar = $("stampbar");
  if(!bar){
    document.body.insertAdjacentHTML("beforeend", `<div id="stampbar" hidden><span></span><button class="btn solid">Done placing</button></div>`);
    bar = $("stampbar");
    bar.querySelector("button").addEventListener("click", ()=>setStamp(null));
  }
  const on = !!(design && design.stamp);
  bar.hidden = !on;
  if(on) bar.querySelector("span").innerHTML = `Placing <b>${escapeHTML(plantByKey(design.stamp).n)}</b>: click in the bed for each one`;
}
function enterDesign(o){
  if(!isPlanting(o)) return;
  nodeEdit = false; activeNode = null;
  if(S.sel !== o.id) select(o.id);
  setTool("select");
  /* The view stays exactly as it is: the bed is edited from wherever you are looking. */
  design = {bedId:o.id, sel:null, stamp:null, edit:null, filters:false, view:"symbols",
            sunWasOpen:!$("sunpanel").classList.contains("min")};
  document.body.classList.add("designing");
  /* the sun card would sit on top of the bed; tuck it away while designing */
  if(design.sunWasOpen){ $("sunpanel").classList.add("min"); syncSunH(); }
  rebuildPlantings(); syncLayers(); applyDesignVisibility();
  updateSelection(); panelFor = null; drawPanel();
  if(window.innerWidth <= 1020) openSheet(true);
  toast("Pick a plant, then click in the bed. Drag a plant to move it.");
  syncStampBar();
}
function exitDesign(quiet){
  if(!design) return;
  const changed = plantMode() !== (S.plantView === "symbols" ? "symbols" : "plants");
  if(design.sunWasOpen){ $("sunpanel").classList.remove("min"); syncSunH(); }
  design = null;
  syncStampBar();
  document.body.classList.remove("designing");
  plantRing = dropHelper(plantRing); stampGhost = dropHelper(stampGhost);
  canvas.style.cursor = "default";
  if(changed) rebuildPlantings();
  syncLayers(); applyDesignVisibility();
  if(!quiet){ updateSelection(); panelFor = null; drawPanel(); }
  markDirty();
}
let restoreView = false;      // set while a plan loads: the camera is about to be reframed anyway

/* ============================================================ house editor --
   A house's roof, siding and colours are set in its panel. Its windows and
   doors are placed wall by wall in a dialog that shows each wall square-on,
   to scale, as seen from outside. */
function pitchText(o){
  const F = houseFrame(o);
  return F.gable ? `${(+F.pitch.toFixed(1))} in 12` : "Hip roof";
}
function houseSettingsHTML(o){
  const F = houseFrame(o);
  const sel = (label, key, cur, opts)=>`<div class="field"><span class="lab">${label}</span><span style="flex:1.4"><select data-key="${key}">${
    opts.map(([k, v])=>`<option value="${k}" ${k === cur ? "selected" : ""}>${v}</option>`).join("")}</select></span></div>`;
  const col = (label, key)=>`<div class="field"><span class="lab">${label}</span><span class="inp colr"><input type="color" data-key="${key}" value="${houseColor(o, key)}" aria-label="${label}"></span></div>`;
  return sl("Eave height", "eave", 2, Math.max(3, o.height - 1), .5, +F.eave.toFixed(1))
    + `<h4>Roof</h4>`
    + sel("Roof", "roof", F.gable ? "gable" : "hip", [["hip", "Hip, four slopes"], ["gable", "Gable, two slopes"]])
    + (F.gable ? sel("Ridge runs", "ridge", o.ridge === "turn" ? "turn" : "long", [["long", "The long way"], ["turn", "The short way"]])
        + `<div class="field"><span class="lab">Pitch</span><span class="val num pitchv">${pitchText(o)}</span></div>` : "")
    + (F.gable ? sl("Ridge off centre", "ridgeAt", -Math.round(F.span*.8), Math.round(F.span*.8), .5, +(o.ridgeAt || 0).toFixed(1)) : "")
    + col("Roof colour", "roofColor")
    + `<h4>Siding and trim</h4>`
    + sel("Siding", "siding", o.siding === "batten" ? "batten" : "lap", [["lap", "Lap siding"], ["batten", "Board and batten"]])
    + col("Siding colour", "wallColor") + col("Trim", "trimColor") + col("Window frames", "frameColor")
    + col("Entry door", "doorColor") + col("Garage door", "garageColor");
}
let houseEd = null;       // {id, wall, sel, guides, drag}
const houseOf = ()=>houseEd ? S.objects.find(o=>o.id === houseEd.id && o.type === "structure") || null : null;
function ensureHouseDialog(){
  if($("housedlg")) return;
  document.body.insertAdjacentHTML("beforeend", `<div id="housedlg" hidden><section id="housesheet" role="dialog" aria-modal="true" aria-labelledby="housetitle">
    <header><div class="t"><h1 id="housetitle">Edit this house</h1><p>Pick a wall, then add windows and doors and drag them into place. Each wall is drawn to scale, seen from outside.</p></div>
      <button class="btn solid" data-h="done">Done</button></header>
    <div class="hbody"><aside class="hleft"></aside><main class="hmain"><div class="hwallhead"></div><div class="phbar"></div><div id="helev"></div><p class="hint hhint"></p></main><aside class="hright"></aside></div>
  </section></div>`);
  const dlg = $("housedlg"), elev = $("helev");
  dlg.addEventListener("click", e=>{
    if(e.target === dlg){ closeHouseEditor(); return; }
    const o = houseOf();
    if(!o) return;
    if(wallPhotoClick(e, o)) return;
    const b = e.target.closest("[data-h],[data-wall],[data-add],[data-part]");
    if(!b) return;
    if(b.dataset.part){ openHouseEditor(S.objects.find(x=>x.id === +b.dataset.part)); return; }
    if(b.dataset.wall != null){ houseEd.mode = null; houseEd.wall = +b.dataset.wall; houseEd.sel = null; drawHouseEditor(); return; }
    if(b.dataset.add){ addOpening(o, b.dataset.add); return; }
    const act = b.dataset.h, op = houseSel(o);
    if(act === "done") closeHouseEditor();
    else if(act === "del" && op){ o.openings = o.openings.filter(x=>x !== op); houseEd.sel = null; houseChanged(o); drawHouseEditor(); }
    else if(act === "dup" && op){
      const F = houseFrame(o), e2 = F.edges[op.wall], left = Math.min(opLeft(e2, op) + op.w + 1, e2.len - op.w - .3);
      const copy = {...op, id:nextOpId(o), t:tFromLeft(e2, Math.max(.3, left), op.w)};
      o.openings.push(copy); houseEd.sel = copy.id; houseChanged(o); drawHouseEditor();
    }
    else if(act === "clearwall"){ ownOpenings(o); o.openings = o.openings.filter(x=>x.wall !== houseEd.wall); houseEd.sel = null; houseChanged(o); drawHouseEditor(); }
    else if(act === "auto"){ delete o.openings; houseEd.sel = null; houseChanged(o); drawHouseEditor(); }
  });
  dlg.addEventListener("input", e=>{
    const o = houseOf(), key = e.target.dataset.hop;
    if(!o || !key) return;
    const op = houseSel(o);
    if(!op) return;
    const F = houseFrame(o), ed = F.edges[op.wall];
    if(key === "grid") op.grid = e.target.checked;
    else if(key === "cols" || key === "rows") op[key] = +e.target.value;
    else if(key === "glass") op.glass = e.target.value;
    else {
      const v = fromDl(parseFloat(e.target.value));
      if(!Number.isFinite(v)) return;
      let left = opLeft(ed, op);
      if(key === "w") op.w = clamp(v, .5, Math.max(.5, ed.len - .6));
      else if(key === "h") op.h = clamp(v, .5, 30);
      else if(key === "y") op.y = Math.max(0, v);
      else if(key === "x") left = v;
      left = clamp(left, .3, Math.max(.3, ed.len - op.w - .3));
      op.t = tFromLeft(ed, left, op.w);
      op.y = clamp(op.y, 0, Math.max(0, headroom(F, ed, left, op.w) - op.h));
    }
    for(const k of ["w", "h", "y", "t"]) op[k] = rnd(op[k], 4);
    houseChanged(o); drawElevation(o);
  });
  /* tidy the boxes once typing is done */
  dlg.addEventListener("change", e=>{ if(e.target.dataset.hop) drawHouseEditor(); });
  const wallPt = e=>{
    const svg = elev.querySelector("svg");
    if(!svg) return null;
    const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
    const q = pt.matrixTransform(svg.getScreenCTM().inverse());
    return {x:q.x, y:-q.y};
  };
  dlg.addEventListener("change", e=>{ if(e.target.id === "phfile") addWallPhoto(e.target); });
  dlg.addEventListener("input", e=>{ if(e.target.id === "phfade"){ const p = wallPhoto(); if(p){ p.fade = +e.target.value; drawElevation(houseOf()); } } });
  elev.addEventListener("pointerdown", e=>{
    const o = houseOf(), g = e.target.closest("[data-op]");
    if(!o) return;
    if(houseEd.mode){ wallPhotoDown(e, o, wallPt(e)); return; }
    if(!g){ if(houseEd.sel != null){ houseEd.sel = null; drawHouseEditor(); } return; }
    ownOpenings(o);
    const op = o.openings.find(x=>x.id === +g.dataset.op), q = wallPt(e);
    if(!op || !q) return;
    const F = houseFrame(o), ed = F.edges[op.wall];
    houseEd.sel = op.id;
    houseEd.drag = {id:e.pointerId, dx:q.x - opLeft(ed, op), dy:q.y - op.y, moved:false};
    elev.setPointerCapture(e.pointerId);
    drawHouseEditor();
    e.preventDefault();
  });
  elev.addEventListener("pointermove", e=>{
    const d = houseEd?.drag, o = houseOf();
    if(!d || !o || e.pointerId !== d.id) return;
    const op = houseSel(o), q = wallPt(e);
    if(!op || !q) return;
    const F = houseFrame(o), ed = F.edges[op.wall], guides = [];
    let left = Math.round((q.x - d.dx)*4)/4, y = Math.round((q.y - d.dy)*4)/4;
    /* line up with the other pieces on this wall: centres, sills and heads */
    for(const other of o.openings){
      if(other === op || other.wall !== op.wall) continue;
      const oc = opLeft(ed, other) + other.w/2;
      if(Math.abs(left + op.w/2 - oc) < .35){ left = oc - op.w/2; guides.push({x:oc}); }
      if(Math.abs(y - other.y) < .35){ y = other.y; guides.push({y}); }
      else if(Math.abs(y + op.h - other.y - other.h) < .35){ y = other.y + other.h - op.h; guides.push({y:y + op.h}); }
    }
    left = clamp(left, .3, Math.max(.3, ed.len - op.w - .3));
    y = clamp(y, 0, Math.max(0, headroom(F, ed, left, op.w) - op.h));
    op.t = rnd(tFromLeft(ed, left, op.w), 4); op.y = rnd(y, 3);
    d.moved = true; houseEd.guides = guides;
    houseChanged(o); drawElevation(o); syncOpFields(o);
  });
  const end = e=>{ if(houseEd?.drag && e.pointerId === houseEd.drag.id){ houseEd.drag = null; houseEd.guides = []; const o = houseOf(); if(o) drawElevation(o); } };
  elev.addEventListener("pointerup", end);
  elev.addEventListener("pointercancel", end);
}
const houseSel = o=>Array.isArray(o.openings) && houseEd?.sel != null ? o.openings.find(x=>x.id === houseEd.sel) || null : null;
const nextOpId = o=>Math.max(0, ...(o.openings || []).map(x=>x.id || 0)) + 1;
/* the first change to an undesigned house keeps the automatic layout as its starting point */
function ownOpenings(o){
  if(Array.isArray(o.openings)) return;
  const F = houseFrame(o);
  o.openings = autoOpenings(F, houseDoorWall(o, F));
}
function houseChanged(o){ queueRebuild(o); scheduleHist(); markDirty(); }
function addOpening(o, k){
  ownOpenings(o);
  const F = houseFrame(o), ed = F.edges[houseEd.wall];
  if(!ed) return;
  const op = newOpening(k, houseEd.wall);
  op.id = nextOpId(o);
  op.w = Math.min(op.w, Math.max(1, ed.len - .6));
  /* the first free spot along the wall at this height, starting from the middle */
  const others = o.openings.filter(x=>x.wall === op.wall), fits = left=>others.every(x=>{
    const xl = opLeft(ed, x);
    return left + op.w + .5 <= xl || left >= xl + x.w + .5 || op.y + op.h <= x.y || op.y >= x.y + x.h;
  });
  let left = (ed.len - op.w)/2;
  for(let i = 0; i < 80 && !fits(left); i++){ const off = Math.ceil((i + 1)/2)*.5*(i%2 ? -1 : 1); left = clamp((ed.len - op.w)/2 + off, .3, Math.max(.3, ed.len - op.w - .3)); }
  op.t = rnd(tFromLeft(ed, left, op.w), 4);
  op.y = clamp(op.y, 0, Math.max(0, headroom(F, ed, left, op.w) - op.h));
  o.openings.push(op);
  houseEd.sel = op.id;
  houseChanged(o); drawHouseEditor();
}
function wallFacing(o, e){
  const v = rot2(e.nx, e.ny, (o.rot||0)*DEG);
  return compassName(vecBearing(v.x, v.y));
}
function houseColours(o){
  return {wall:houseColor(o, "wallColor"), trim:houseColor(o, "trimColor"), frame:houseColor(o, "frameColor"), door:houseColor(o, "doorColor"),
          garage:houseColor(o, "garageColor"), batten:o.siding === "batten"};
}
function drawElevation(o){
  const F = houseFrame(o), ed = F.edges[houseEd.wall];
  if(!ed) return;
  if(houseEd.mode === "pins") return;
  $("helev").innerHTML = wallElevationSVG(F, ed, houseOpenings(o, F).filter(x=>x.wall === ed.i), houseEd.sel, houseColours(o), houseEd.guides || [], wallPhotoShown(F, ed));
}
function syncOpFields(o){
  const op = houseSel(o);
  if(!op) return;
  const F = houseFrame(o), ed = F.edges[op.wall], vals = {x:opLeft(ed, op), y:op.y, w:op.w, h:op.h};
  for(const k in vals){ const i = $("housedlg").querySelector(`[data-hop="${k}"]`); if(i && document.activeElement !== i) i.value = dl(vals[k], 2); }
}
function drawHouseEditor(){
  const o = houseOf();
  if(!o){ closeHouseEditor(); return; }
  const F = houseFrame(o), dlg = $("housedlg");
  if(!F.edges[houseEd.wall]) houseEd.wall = 0;
  const ed = F.edges[houseEd.wall], all = houseOpenings(o, F), own = Array.isArray(o.openings);
  dlg.querySelector(".hleft").innerHTML = (partsOf(o).length ? `<h4>Part of the house</h4><div class="hwalls">${S.objects.filter(x=>x === o || partsOf(o).includes(x)).map(x=>`<button data-part="${x.id}" aria-pressed="${x === o}"><b>${escapeHTML(x.name)}</b></button>`).join("")}</div>` : "") + `<h4>Walls</h4>` + planSVG(F, ed.i)
    + `<div class="hwalls">` + F.edges.map(e=>{
        const n = all.filter(x=>x.wall === e.i).length;
        return `<button data-wall="${e.i}" aria-pressed="${e.i === ed.i}"><b>Faces ${wallFacing(o, e)}</b><i>${uL(e.len)} wide · ${n} piece${n === 1 ? "" : "s"}</i></button>`;
      }).join("") + `</div>`;
  dlg.querySelector(".hwallhead").innerHTML = `<b>Wall facing ${wallFacing(o, ed)}</b><span>${uL(ed.len)} wide · ${uL(F.eave)} to the eave${ed.cross != null ? " · gable end" : ""}</span>`;
  dlg.querySelector(".hhint").textContent = own
    ? "Drag a piece to move it; it lines up with the others as you go. Arrow keys nudge the selected piece, Delete removes it."
    : "This house still has its automatic windows and door. Add or move a piece and the layout becomes yours to edit.";
  drawPhotoBar(o);
  drawElevation(o);
  const op = houseSel(o), num = (label, key, v, step = .25)=>`<div class="field"><span class="lab">${label}</span><span class="inp"><input type="number" inputmode="decimal" data-hop="${key}" step="${dstep(step)}" min="0" value="${dl(v, 2)}" aria-label="${label}"><span class="u">${lu()}</span></span></div>`;
  let right = "";
  if(op){
    const pick = (label, key, cur, opts)=>`<div class="field"><span class="lab">${label}</span><span style="flex:1.2"><select data-hop="${key}">${opts.map(([k, v])=>`<option value="${k}" ${String(k) === String(cur) ? "selected" : ""}>${v}</option>`).join("")}</select></span></div>`;
    right += `<h4>${{window:"Window", door:"Entry door", patio:"Patio door", garage:"Garage door"}[op.kind]}</h4>`
      + num("Width", "w", op.w) + num("Height", "h", op.h) + num("From the left", "x", opLeft(ed, op)) + num(op.kind === "window" ? "Sill above ground" : "Bottom above ground", "y", op.y)
      + (op.kind === "window" || op.kind === "patio" ? pick(op.kind === "patio" ? "Panels" : "Panes across", "cols", op.cols || 1, [[1, "1"], [2, "2"], [3, "3"], [4, "4"]]) : "")
      + (op.kind === "window" ? pick("Sash", "rows", op.rows || 1, [[1, "One pane high"], [2, "Double-hung"]]) : "")
      + (op.kind === "window" || op.kind === "patio" ? `<div class="swrow"><span>Grids in the glass</span><input type="checkbox" class="sw" data-hop="grid" ${op.grid ? "checked" : ""} aria-label="Grids in the glass"></div>` : "")
      + (op.kind === "door" ? pick("Glass", "glass", op.glass || "none", [["none", "Solid door"], ["half", "Half glass"], ["full", "Full glass"]]) : "")
      + `<div class="btnrow"><button class="btn" data-h="dup">Duplicate</button><button class="btn danger" data-h="del">Delete</button></div>`;
  }
  right += `<h4>Add to this wall</h4>`;
  let group = null;
  for(const k of OPENING_KINDS){
    if(k.group !== group){ if(group) right += `</div>`; group = k.group; right += `<div class="hgroup">${group}</div><div class="hadd">`; }
    right += `<button class="btn" data-add="${k.k}">${k.label}</button>`;
  }
  right += `</div><div class="hfoot">${all.some(x=>x.wall === ed.i) ? `<button class="btn danger" data-h="clearwall">Clear this wall</button>` : ""}${own ? `<button class="btn" data-h="auto" title="Throw away your layout and go back to automatic windows and doors">Back to automatic</button>` : ""}</div>`;
  dlg.querySelector(".hright").innerHTML = right;
}
function openHouseEditor(o, wall){
  if(o.type !== "structure") return;
  if(design) exitDesign(true);
  ensureHouseDialog();
  const F = houseFrame(o);
  /* start on the wall the camera is looking at most squarely, else the longest */
  houseEd = {id:o.id, wall:wall ?? F.edges.reduce((bi, e, i, a)=>e.len > a[bi].len ? i : bi, 0), sel:null, guides:[], drag:null};
  $("housedlg").hidden = false;
  drawHouseEditor();
}
function closeHouseEditor(){
  if(!houseEd) return;
  houseEd = null;
  $("housedlg").hidden = true;
  panelFor = null; drawPanel(); markDirty();
}
/* ---------- a photo held up to a wall ----------
   Mark the wall's four corners on a photo and it is pulled square behind the
   drawing, so windows and doors can be dragged onto the real ones. */
const wallPhotos = new Map();
const photoKey = ()=>houseEd && houseEd.id + ":" + houseEd.wall;
const wallPhoto = ()=>wallPhotos.get(photoKey()) || null;
async function addWallPhoto(input){
  const f = input.files[0], key = photoKey();
  input.value = "";
  if(!f || !key) return;
  try{
    const photo = await readPhoto(f);
    wallPhotos.set(key, {...photo, pins:startPins(), fade:.75, set:false});
    if(photoKey() === key){ houseEd.mode = "pins"; houseEd.sel = null; drawHouseEditor(); }
  }catch(err){ console.warn("wall photo", err); toast("That picture couldn't be opened here. Try a JPEG or PNG."); }
}
function wallPhotoShown(F, ed){
  const p = wallPhoto();
  if(!p?.set) return null;
  const top = Math.max(...[0, ed.cross ?? 0, 1].map(t=>F.top(ed, t))), pad = Math.max(2.5, ed.len*.06), box = {x:-pad, y:-pad*.5, w:ed.len + pad*2, h:top + pad*1.5};
  const sig = [ed.len, F.eave, top, ...p.pins.flat()].join();
  if(p.sig !== sig){ p.flat = squareOn(p, p.pins, ed.len, F.eave, box); p.sig = sig; p.box = box; }
  return p.flat && {url:p.flat.url, box:p.box, fade:p.fade};
}
const PICKS = [["wallColor", "Siding"], ["trimColor", "Trim"], ["roofColor", "Roof"], ["doorColor", "Front door"], ["garageColor", "Garage door"]];
function drawPhotoBar(o){
  const bar = $("housedlg").querySelector(".phbar"), p = wallPhoto(), m = houseEd.mode, btn = (act, label, more = "")=>`<button class="btn ${more}" data-ph="${act}">${label}</button>`;
  $("helev").classList.toggle("pick", m === "door" || !!m?.startsWith("pick:"));
  const file = `<input type="file" id="phfile" accept="image/*" hidden>`;
  if(m === "pins") bar.innerHTML = `<p class="say">Drag the four dots onto this wall's corners: two at the ground, two where the wall meets the roof edge. Get as square-on as you can, but an angle is fine.</p>` + btn("drop", "Cancel") + btn("set", "Use this photo", "solid");
  else if(m === "door") bar.innerHTML = `<p class="say">${houseEd.door ? "Now tap the top of the same door." : "Tap the bottom of any normal door, such as the front door. It sets the house's height."}</p>` + btn("stop", "Cancel");
  else if(m) bar.innerHTML = `<p class="say">Tap the ${PICKS.find(q=>"pick:" + q[0] === m)[1].toLowerCase()} in the photo, somewhere in even light.</p>` + btn("stop", "Cancel");
  else if(!p?.set) bar.innerHTML = btn("add", "Match a photo of this wall", "accent") + file;
  else bar.innerHTML = `<label class="sl2">Photo <input type="range" id="phfade" min="0" max="1" step=".05" value="${p.fade}" aria-label="How strongly the photo shows"></label>`
    + btn("door", "Set height from a door") + `<select id="phpick" aria-label="Pick a colour from the photo"><option value="">Pick a colour…</option>${PICKS.map(([k, v])=>`<option value="${k}">${v}</option>`).join("")}</select>`
    + btn("pins", "Move corners") + btn("drop", "Remove photo") + file;
  const pick = bar.querySelector("#phpick");
  pick?.addEventListener("change", ()=>{ if(pick.value){ houseEd.mode = "pick:" + pick.value; houseEd.sel = null; drawHouseEditor(); } });
  if(m === "pins") drawPins(p);
}
function drawPins(p){
  const host = $("helev"), names = ["Ground, left", "Ground, right", "Roof edge, right", "Roof edge, left"];
  host.innerHTML = `<div class="phpin"><div class="fr"><img src="${p.url}" alt="Your photo of this wall" draggable="false"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><polygon/></svg>${names.map((n, i)=>`<button type="button" class="${i < 2 ? "dn" : "up"}" data-pin="${i}" aria-label="${n}"><span>${n}</span></button>`).join("")}</div></div>`;
  const fr = host.querySelector(".fr"), box = host.querySelector(".phpin"), img = fr.querySelector("img");
  /* fit the picture to the space it has */
  const k = Math.min((box.clientWidth - 30)/p.w, (box.clientHeight - 30)/p.h);
  img.style.width = p.w*k + "px"; img.style.height = p.h*k + "px";
  const lay = ()=>{ fr.querySelector("polygon").setAttribute("points", p.pins.map(q=>q[0]*100 + "," + q[1]*100).join(" ")); fr.querySelectorAll("[data-pin]").forEach((b, i)=>{ b.style.left = p.pins[i][0]*100 + "%"; b.style.top = p.pins[i][1]*100 + "%"; }); };
  lay();
  fr.querySelectorAll("[data-pin]").forEach((b, i)=>{
    const move = (x, y)=>{ p.pins[i] = [clamp(x, 0, 1), clamp(y, 0, 1)]; p.sig = null; lay(); };
    b.addEventListener("pointerdown", e=>{ e.stopPropagation(); e.preventDefault(); b.focus(); b.setPointerCapture(e.pointerId); });
    b.addEventListener("pointermove", e=>{ if(!b.hasPointerCapture(e.pointerId)) return; const r = img.getBoundingClientRect(); move((e.clientX - r.left)/r.width, (e.clientY - r.top)/r.height); });
    b.addEventListener("keydown", e=>{ const d = {ArrowLeft:[-1, 0], ArrowRight:[1, 0], ArrowUp:[0, -1], ArrowDown:[0, 1]}[e.key]; if(d){ e.preventDefault(); e.stopPropagation(); move(p.pins[i][0] + d[0]*.002, p.pins[i][1] + d[1]*.002); } });
  });
}
function wallPhotoClick(e, o){
  const act = e.target.closest("[data-ph]")?.dataset.ph;
  if(!act) return false;
  const p = wallPhoto();
  if(act === "add"){ $("phfile").click(); return true; }
  if(act === "set"){
    if(!pinsOK(p.pins, p.w, p.h)){ toast("Those corners cross over. Put each dot on its own corner of the wall."); return true; }
    p.set = true; houseEd.mode = null; toast("Now drag windows and doors onto the ones in the photo. Add more from the list on the right.");
  }
  else if(act === "drop"){ if(act === "drop" && houseEd.mode === "pins" && p?.set) houseEd.mode = null; else { wallPhotos.delete(photoKey()); houseEd.mode = null; } }
  else if(act === "stop") houseEd.mode = null;
  else { houseEd.mode = act; houseEd.sel = null; houseEd.door = null; }
  drawHouseEditor();
  return true;
}
function wallPhotoDown(e, o, q){
  const p = wallPhoto(), m = houseEd.mode;
  if(!p?.flat || !q || m === "pins") return;
  const F = houseFrame(o), ed = F.edges[houseEd.wall];
  if(m === "door"){
    if(!houseEd.door){ houseEd.door = q; drawPhotoBar(o); return; }
    const tall = q.y - houseEd.door.y;
    houseEd.mode = null; houseEd.door = null;
    if(tall < 1){ toast("That didn't look like a door. Tap its bottom, then its top."); drawHouseEditor(); return; }
    /* an entry door is 6 ft 8 in */
    const k = 6.67/tall, eave = clamp(F.eave*k, 6, 40), dy = eave - F.eave;
    for(const x of [o, ...partsOf(o).filter(x=>Math.abs(houseFrame(x).eave - F.eave) < .6)]){
      ownOpenings(x);
      for(const w of x.openings) if(w.y > 8) w.y = rnd(Math.max(0, w.y + dy), 2);
      x.height = rnd(x.height + dy, 2); x.eave = rnd(eave, 2); queueRebuild(x); rebuildObject(x);
    }
    houseChanged(o); drawHouseEditor();
    toast(`Walls set to ${uL(eave, 1)} tall`);
    return;
  }
  const key = m.slice(5), [x, y] = through(p.flat.m, q.x, q.y), col = colourAt(p, x, y);
  houseEd.mode = null;
  if(col){ for(const s of [o, ...partsOf(o)]){ s[key] = col; if(key === "trimColor") s.frameColor ??= col; rebuildObject(s); } houseChanged(o); }
  drawHouseEditor();
}
function houseKey(e){
  if(e.key === "Escape"){ e.preventDefault(); if(houseEd.mode){ houseEd.mode = null; if(!wallPhoto()?.set) wallPhotos.delete(photoKey()); drawHouseEditor(); } else if(houseEd.sel != null && !e.target.closest?.("input,select")){ houseEd.sel = null; drawHouseEditor(); } else closeHouseEditor(); return; }
  if(e.target.closest?.("input,select,textarea")) return;
  const o = houseOf(), op = o ? houseSel(o) : null;
  if(!op) return;
  if(e.key === "Delete" || e.key === "Backspace"){ e.preventDefault(); o.openings = o.openings.filter(x=>x !== op); houseEd.sel = null; houseChanged(o); drawHouseEditor(); return; }
  const step = e.shiftKey ? 1 : .25, mv = {ArrowLeft:[-step, 0], ArrowRight:[step, 0], ArrowUp:[0, step], ArrowDown:[0, -step]}[e.key];
  if(!mv) return;
  e.preventDefault();
  const F = houseFrame(o), ed = F.edges[op.wall], left = clamp(opLeft(ed, op) + mv[0], .3, Math.max(.3, ed.len - op.w - .3));
  op.t = rnd(tFromLeft(ed, left, op.w), 4);
  op.y = rnd(clamp(op.y + mv[1], 0, Math.max(0, headroom(F, ed, left, op.w) - op.h)), 3);
  houseChanged(o); drawElevation(o); syncOpFields(o);
}

/* ---------- a plan's own varieties ---------- */
const customRec = k=>(S.customPlants || []).find(c=>c.k === k) || null;
function customChanged(){
  setCustomPlants(S.customPlants);
  rebuildPlantings(); updatePlantRing(); scheduleCompute(); scheduleHist(); drawList();
}
/* make an editable copy of a catalogue plant and open its editor */
function customizePlant(k){
  if(!design) return;
  let rec = customRec(k);
  if(!rec){
    const p = plantByKey(k);
    if(p.k === "?") return;
    S.customPlants ??= [];
    rec = {k:"my-"+nid()+"-"+p.k, base:p.k, n:p.n.replace(/\s*\(my own\)$/, "")+" (my own)", h:p.h, w:p.w};
    S.customPlants.push(rec);
    setCustomPlants(S.customPlants);
    /* the plant in hand becomes the new variety */
    const pl = designPlant();
    if(pl && pl.k === k) pl.k = rec.k;
    if(design.stamp === k) design.stamp = rec.k;
    rebuildPlantings(); scheduleHist(); drawList();
  }
  design.edit = rec.k;
  panelFor = null; drawPanel();
  props.querySelector(".custed")?.scrollIntoView({block:"start"});
}
function removeCustom(k){
  const rec = customRec(k);
  if(!rec) return;
  /* plants of this variety go back to the catalogue plant it came from */
  for(const o of S.objects) for(const pl of o.plants || []) if(pl.k === k) pl.k = rec.base;
  S.customPlants = S.customPlants.filter(c=>c.k !== k);
  if(design){ if(design.stamp === k) setStamp(null); design.edit = null; }
  customChanged(); panelFor = null; drawPanel();
}
const MONTH_NAMES = ["January","February","March","April","May","June","July","August","September","October","November","December"];
function customEditorHTML(k){
  const rec = customRec(k), p = plantByKey(k);
  if(!rec || !p.custom) return "";
  const base = plantByKey(rec.base), used = S.objects.reduce((n, o)=>n + (o.plants || []).filter(pl=>pl.k === k).length, 0);
  const col = (lab, key, v)=>`<div class="field"><span class="lab">${lab}</span><span class="inp colr"><input type="color" data-cust="${key}" value="${hexCss(v)}" aria-label="${lab}"></span></div>`;
  const month = (key, md)=>`<select data-cust="${key}" aria-label="${key === "from" ? "Bloom starts" : "Bloom ends"}">${MONTH_NAMES.map((m, i)=>`<option value="${i+1}" ${+md.slice(0,2) === i+1 ? "selected" : ""}>${m.slice(0,3)}</option>`).join("")}</select>`;
  return `<div class="isec custed"><div class="fh"><h4>Your own variety</h4><span>${used} planted</span></div>
    <p class="hint" style="margin:0 0 8px">Drawn on the form of ${escapeHTML(base.n)}. Set the size and colours of the plant you actually have.</p>
    <div class="field"><span class="lab">Name</span><span class="inp" style="flex:1.8"><input type="text" data-cust="n" maxlength="80" value="${escapeHTML(p.n)}" aria-label="Name"></span></div>
    <div class="field"><span class="lab">Height</span><span class="inp"><input type="number" inputmode="decimal" data-cust="h" min="${dl(.2, 1)}" max="${dl(30, 1)}" step="${dstep(.25)}" value="${dl(p.h, 2)}" aria-label="Height"><span class="u">${lu()}</span></span></div>
    <div class="field"><span class="lab">Spread</span><span class="inp"><input type="number" inputmode="decimal" data-cust="w" min="${dl(.3, 1)}" max="${dl(30, 1)}" step="${dstep(.25)}" value="${dl(p.w, 2)}" aria-label="Spread"><span class="u">${lu()}</span></span></div>
    ${col("Leaf colour", "foliage", p.foliage)}
    ${base.flower != null ? col(base.bloomLabel ? "Bloom colour" : "Flower colour", "flower", symbolColor({...p, symbol:null})) : ""}
    ${base.bloom ? `<div class="field"><span class="lab">${escapeHTML(base.bloomLabel || "Blooms")}</span><span class="months">${month("from", p.bloom.from)}<i>to</i>${month("to", p.bloom.to)}</span></div>` : ""}
    <div class="btnrow"><button class="btn" data-act="custdone">Done</button><button class="btn danger" data-act="custdel" title="Plants of this variety go back to ${escapeHTML(base.n)}">Delete variety</button></div></div>`;
}
function customInput(el){
  const rec = design ? customRec(design.edit) : null, key = el.dataset.cust;
  if(!rec) return;
  if(key === "n"){ const v = el.value.trim(); if(!v) return; rec.n = v.slice(0, 80); }
  else if(key === "h" || key === "w"){
    const v = fromDl(parseFloat(el.value));
    if(!(v > 0)) return;
    rec[key] = rnd(clamp(v, key === "h" ? .2 : .3, 30), 2);
  }
  else if(key === "foliage" || key === "flower") rec[key] = parseInt(el.value.slice(1), 16);
  else if(key === "from" || key === "to"){
    const cur = plantByKey(rec.k).bloom, m = String(clamp(+el.value, 1, 12)).padStart(2, "0");
    const b = {from:cur.from, to:cur.to};
    if(key === "from") b.from = m+"-01"; else b.to = m+"-28";
    if(b.from >= b.to){ toast("The bloom has to end after it starts."); el.value = +cur[key].slice(0, 2); return; }
    rec.bloom = b;
  }
  customChanged();
  /* refresh what shows the variety, leaving the editor's boxes alone */
  const o = designBed();
  if(o){
    const host = props.querySelector(".palette"); if(host) host.innerHTML = paletteRowsHTML(o);
    const key2 = props.querySelector(".plegend"); if(key2) key2.outerHTML = legendHTML(o, true);
  }
}

/* ---------- planting bed panels ---------- */
const hexCss = h=>"#"+h.toString(16).padStart(6,"0");
function swatchSVG(p, no){
  return `<svg class="psw" viewBox="0 0 40 40" aria-hidden="true"><path d="${symbolPath(p, 20, 20, 17)}" fill="${hexCss(symbolColor(p))}" fill-opacity=".88" stroke="#1c1a17" stroke-width="1.6" stroke-linejoin="round"/>`
    + (no != null ? `<circle cx="20" cy="20" r="8.5" fill="#F6F2E7"/><text x="20" y="24.2" text-anchor="middle" font-family="Instrument Serif,Georgia,serif" font-size="13" fill="#1c1a17">${no}</text>` : `<circle cx="20" cy="20" r="1.6" fill="#1c1a17"/>`)
    + `</svg>`;
}
const fmtFt = v=>v < 1 ? Math.round(v*12)+" in" : (+v.toFixed(1))+" ft";
const plantSize = p=>fmtFt(p.h)+" tall · "+fmtFt(p.w)+" wide";
/* Hours of direct sun a day where one plant stands, May to September (or
   November to March south of the equator). Null until it has been measured. */
function sunAtPlant(bed, pl){
  const g = bedSeason(bed)?.growing;
  if(!g) return null;
  /* the nearest measured spots count most; all of them lie inside the bed, so a wall beside it doesn't */
  let sum = 0, all = 0;
  for(const s of g){ const w = 1/((s.x - pl.x)**2 + (s.y - pl.y)**2 + .25)**2; sum += w*s.v; all += w; }
  return sum/all;
}
/* plants in this bed standing where the sun does not suit them while they grow */
function sunMisfits(bed){
  const out = [];
  for(const pl of bed.plants || []){
    const h = sunAtPlant(bed, pl);
    if(h != null && !plantByKey(pl.k).sun.includes(sunClass(h, S.fullSun))) out.push({pl, h});
  }
  return out;
}
function legendHTML(bed, pick){
  const rows = bedLegend(bed);
  if(!rows.length) return `<p class="hint" style="margin:0">No plants yet.</p>`;
  const bad = new Set(sunMisfits(bed).map(m=>m.pl.k));
  return `<div class="plegend">` + rows.map(r=>`<${pick ? `button data-stamp="${escapeHTML(r.k)}" aria-pressed="${design?.stamp === r.k}" title="Place more of these"` : "div"} class="prow">
      ${swatchSVG(r.plant, r.no)}<span class="tx"><b>${escapeHTML(r.plant.n)}</b><i>${escapeHTML(r.plant.sci || "")}</i></span>
      ${bad.has(r.k) ? `<span class="pwarn" title="Some of these get the wrong amount of sun here">sun</span>` : ""}<span class="ct num">× ${r.count}</span></${pick ? "button" : "div"}>`).join("") + `</div>`;
}
function plantCardHTML(bed, pl){
  const p = plantByKey(pl.k), no = bedLegend(bed).find(r=>r.k === pl.k)?.no;
  const h = sunAtPlant(bed, pl), cls = h == null ? null : sunClass(h, S.fullSun), ok = cls && p.sun.includes(cls);
  return `<div class="isec plantcard"><div class="prow">${swatchSVG(p, no)}<span class="tx"><b>${escapeHTML(p.n)}</b><i>${escapeHTML(p.sci || "")}</i></span></div>
    <div class="chips sm"><span>${plantSize(p)}</span><span>${bloomText(p)}</span><span>${sunNeeds(p)}</span><span>Zones ${p.zone[0]}–${p.zone[1]}</span></div>
    ${h == null ? `<p class="hint">Measuring the sun on this spot…</p>`
      : `<div class="fit ${ok ? "ok" : "bad"}"><svg class="ic"><use href="#i-${ok ? "check" : "close"}"/></svg><span>This spot gets <b class="num">${h.toFixed(1)} h</b> of direct sun a day from ${S.lat < 0 ? "November to March" : "May to September"}: ${SUN_LABEL[cls].toLowerCase()}. ${ok ? "That suits it." : "It wants "+sunNeeds(p).toLowerCase()+"."}</span></div>`}
    ${p.note ? `<p class="profile">${escapeHTML(p.note)}</p>` : ""}
    <div class="btnrow"><button class="btn" data-stamp="${escapeHTML(pl.k)}">Place more</button><button class="btn" data-custom="${escapeHTML(pl.k)}" title="Set your own size, colours and bloom time for this plant">${p.custom ? "Edit size & colour" : "Customize size & colour"}</button></div>
    <div class="btnrow"><button class="btn danger" data-act="delplant">Remove plant</button></div></div>`;
}
function designPanelHTML(o){
  const pl = designPlant(), stamp = design.stamp ? plantByKey(design.stamp) : null;
  return `<div class="isec dview"><div class="seg" role="group" aria-label="How plants are drawn">
        <button data-plantview="symbols" aria-pressed="${plantMode() === "symbols"}">Symbols</button>
        <button data-plantview="plants" aria-pressed="${plantMode() !== "symbols"}">Plants</button></div>
      <label class="chk"><input type="checkbox" class="sw" data-plantlabels ${S.plantLabels ? "checked" : ""}>Numbers</label>
      <label class="chk" title="Show or hide the trees that reach over this bed"><input type="checkbox" class="sw" data-designtrees ${designTrees ? "checked" : ""}>Trees</label></div>`
    + (pl ? plantCardHTML(o, pl) : "")
    + (stamp ? `<div class="isec stamping"><b>Placing ${escapeHTML(stamp.n)}</b><span>${plantSize(stamp)}. Click in the bed for each one. Press Esc, right-click, or use Done placing to go back to moving plants.</span><button class="btn solid" data-stamp="">Done placing</button>
        <button class="btn sizeit" data-custom="${escapeHTML(stamp.k)}">${stamp.custom ? "Edit size & colour" : "Customize size & colour"}</button></div>` : "")
    + (design.edit ? customEditorHTML(design.edit) : "")
    + `<div class="isec"><div class="fh"><h4>Plant palette</h4><span>Pick one, then click in the bed</span></div>
      <label class="search psearch"><svg class="ic"><use href="#i-search"/></svg><input type="search" data-plantsearch placeholder="Search plants" value="${escapeHTML(plib.q)}" aria-label="Search plants"></label>
      <div class="palbar"></div>
      <div class="palfilters" ${design.filters ? "" : "hidden"}>${filtersHTML("plants")}</div>
      <div class="palette"></div>
      <div class="btnrow"><button class="btn" data-act="plantlib">Open the full plant library</button></div></div>`
    + `<div class="isec"><div class="fh"><h4>Planting key</h4><span>${o.plants.length} plant${o.plants.length === 1 ? "" : "s"}</span></div>${legendHTML(o, true)}</div>`
    + `<p class="hint">Drag a plant to move it. Alt-drag copies it. Delete removes the selected plant. Plants can overlap and reach past the bed edge.</p>`
    + `<div class="swrow"><span>Lock the bed in place</span><input type="checkbox" class="sw" data-key="locked" ${o.locked ? "checked" : ""} aria-label="Lock the bed in place"></div>`
    + `<div class="ifoot">${o.plants.length ? `<button class="btn danger" data-act="clearplants">Clear bed</button>` : ""}<span class="grow"></span><button class="btn solid" data-act="enddesign">Done designing</button></div>`;
}
function plantKeyHTML(o){
  const miss = sunMisfits(o);
  return `<div class="fh"><h4>Planting key</h4><span>${o.plants.length} plant${o.plants.length === 1 ? "" : "s"}</span></div>${legendHTML(o, false)}`
    + (miss.length ? `<div class="warn">${miss.length} plant${miss.length === 1 ? " stands" : "s stand"} where the sun does not suit ${miss.length === 1 ? "it" : "them"}. Open the designer and select one to see why.</div>` : "");
}
/* ---------- edging ---------- */
/* piece sizes read in inches, or centimetres */
/* the boxed number that says "type here": used by every slider and field */
const numBox = (attrs, unit)=>`<span class="inp"><input type="number" ${attrs}><span class="u">${unit}</span></span>`;
const smallU = ()=>metric() ? {k:30.48, u:"cm"} : {k:12, u:"in"};
function edgingHTML(o){
  const sp = edgingSpec(o.edging), E = EDGINGS[sp.style], groups = new Map(), U = smallU();
  for(const [k, v] of Object.entries(EDGINGS)){ if(!groups.has(v.group)) groups.set(v.group, []); groups.get(v.group).push([k, v.label]); }
  const pick = (label, key, opts)=>`<div class="field"><span class="lab">${label}</span><span style="flex:1.4"><select data-edging="${key}" aria-label="${label}">${opts}</select></span></div>`;
  const list = (rows, cur)=>rows.map(([k, l])=>`<option value="${k}" ${k === cur ? "selected" : ""}>${l}</option>`).join("");
  const slide = (label, key, k, unit, lo, hi, val)=>`<div class="sl"><div class="slh"><label>${label}</label>`
    + numBox(`data-edging="${key}" data-k="${k}" min="${lo}" max="${hi}" step="1" value="${val}" aria-label="${label}"`, unit) + `</div>`
    + `<input type="range" data-edging="${key}" data-k="${k}" min="${lo}" max="${hi}" step="1" value="${val}" aria-label="${label}"></div>`;
  let h = pick("Edging", "style", [...groups].map(([g, rows])=>`<optgroup label="${g}">${list(rows, sp.style)}</optgroup>`).join(""));
  if(E.forms) h += pick(sp.style === "boulder" ? "Spacing" : "Shape", "form", list(Object.entries(E.forms), sp.form));
  if(E.colors && Object.keys(E.colors).length > 1) h += pick(E.colorLabel || "Edging color", "color", list(Object.entries(E.colors).map(([k, v])=>[k, v.label]), sp.color));
  for(const k of EDGING_SIZES){
    const R = E[k];
    if(!R || (R.form && R.form !== sp.form)) continue;
    h += R.count ? slide(R.label, k, 1, "", R.min, R.max, sp[k]) : slide(R.label, k, U.k, U.u, Math.round(R.min*U.k), Math.round(R.max*U.k), rnd(sp[k]*U.k, 1));
  }
  if(E.sizeVary != null) h += slide("Size variation", "sizeVary", 100, "%", 0, 100, Math.round(sp.sizeVary*100));
  if(E.vary != null) h += slide("Shape and color variation", "vary", 100, "%", 0, 100, Math.round(sp.vary*100));
  return `<div class="edging">${h}</div>`;
}
function edgingInput(o, el){
  const k = el.dataset.edging;
  if(k === "style"){
    if(el.value === "none") delete o.edging; else o.edging = edgingSpec({style:el.value});
    panelFor = null;
  } else if(el.tagName === "SELECT"){
    o.edging = {...edgingSpec(o.edging), [k]:el.value};
    if(k === "form") panelFor = null;
  } else {
    const v = parseFloat(el.value);
    if(!isFinite(v)) return;
    const val = v/+el.dataset.k, both = EDGINGS[edgingSpec(o.edging).style][k]?.scales;
    o.edging = both ? scaleEdging(o.edging, val) : edgingSpec({...o.edging, [k]:val});
  }
  /* edging throws no shade, so the sun hours stand */
  queueRebuild(o); drawPanel(); scheduleHist();
}
function syncEdgingBoxes(o, typing){
  const sp = edgingSpec(o.edging);
  props.querySelectorAll("input[data-edging]").forEach(i=>{ if(i !== typing) i.value = rnd(sp[i.dataset.edging]*+i.dataset.k, 1); });
}
function plantingPanelHTML(o, nameRow){
  const b = bbox(bedOutline(o));
  return `<div class="btnrow" style="margin:14px 0 4px"><button class="btn solid" data-act="design">Edit this bed</button>${outlineButtonHTML(o)}</div>`
    + (nodeEdit ? outlineEditHTML(o) : `<p class="hint" style="margin-top:6px">Edit this bed places, moves and swaps plants, from whatever view you are in. Reshape outline moves the bed's edge. Double-clicking the bed also opens it for editing.</p>`)
    + `<div class="plkey">${plantKeyHTML(o)}</div>`
    + `<div class="bedins" style="margin-top:14px;border-top:1px solid var(--line-2)">${bedInsightsHTML(o)}</div>`
    + `<h4 style="margin-top:18px">Bed shape</h4>` + outlineHTML(o, true)
    + `<div class="swrow"><span>Lock in place</span><input type="checkbox" class="sw" data-key="locked" ${o.locked ? "checked" : ""} aria-label="Lock in place"></div>`
    + `<p class="hint" style="margin-top:2px">A locked bed cannot be dragged or reshaped by accident. You can still select it and design it.</p>`
    + `<div class="swrow"><span>Curved edge</span><input type="checkbox" class="sw" data-key="smooth" ${o.smooth ? "checked" : ""} aria-label="Curved edge"></div>`
    + `<div class="field"><span class="lab">Surface</span><span style="flex:1.4"><select data-key="mulch">${
        Object.entries(MULCHES).map(([k,v])=>`<option value="${k}" ${k === (o.mulch || "bark") ? "selected" : ""}>${v.label}</option>`).join("")}</select></span></div>`
    + (o.mulch === "none" ? "" : sl("Fullness","fill",0,FILL_MAX,.05,fillAmount(o),"%",true))
    + edgingHTML(o)
    + readRow("Overall", b.w.toFixed(1)+" × "+b.h.toFixed(1)+" ft")
    + field("Rotation","rot",`min="-180" max="180" step="1" value="${rnd(o.rot||0, 2)}"`,"°")
    + `<h4>Position</h4>` + field("Left–right","x",`step="1" value="${o.x}"`)
    + field("Up–down","y",`step="1" value="${o.y}"`)
    + nameRow
    + `<div class="clearbox">${clearanceHTML(o)}</div>`;
}

/* ============================================================ inspector ---- */
const props = document.getElementById("props");
let panelFor = "init";
/* inputs without a unit hold lengths: show them in display units */
function lenAttrs(attrs){
  return attrs.replace(/\b(value|min|max|step)="(-?[\d.]+)"/g, (m, a, v)=>`${a}="${a === "step" ? dstep(+v) : dli(+v)}"`) + ' data-len="1"';
}
function slider(label, key, min, max, step, val, unit){
  if(!unit){ min = dli(min); max = dli(max); step = dstep(step); val = dli(val); }
  return `<div class="field"><span class="lab">${label}</span>`
    + `<span class="inp"><input type="number" data-key="${key}"${unit ? "" : ' data-len="1"'} min="${min}" max="${max}" step="${step}" value="${val}">`
    + `<span class="u">${unit||lu()}</span></span></div>`
    + `<div class="sliderow"><input type="range" data-key="${key}"${unit ? "" : ' data-len="1"'} min="${min}" max="${max}" step="${step}" value="${val}"></div>`;
}
function field(label, key, attrs, unit){
  return `<div class="field"><span class="lab">${label}</span>`
    + `<span class="inp"><input type="number" data-key="${key}" ${unit ? attrs : lenAttrs(attrs)}><span class="u">${unit||lu()}</span></span></div>`;
}
function numRow(label, attr, val, unit, step){
  const len = !unit || unit === "ft";
  if(len){ val = dli(+val); step = dstep(step||1); attr += ' data-len="1"'; }
  return `<div class="field"><span class="lab">${label}</span>`
    + `<span class="inp"><input type="number" ${attr} step="${step||1}" value="${val}"><span class="u">${len ? lu() : unit}</span></span></div>`;
}
function readRow(label, val){
  return `<div class="field"><span class="lab">${label}</span><span class="val num">${val}</span></div>`;
}
/* fill the played part of every slider track */
function syncRanges(root){
  (root||document).querySelectorAll('input[type=range]').forEach(r=>{
    const mn = parseFloat(r.min)||0, mx = parseFloat(r.max);
    const p = mx > mn ? ((parseFloat(r.value)-mn)/(mx-mn))*100 : 0;
    r.style.setProperty("--p", p.toFixed(1)+"%");
  });
}
document.addEventListener("input", e=>{ if(e.target.type === "range") syncRanges(e.target.parentNode); }, true);
/* Typing in a number box passes through values nobody meant: an emptied box,
   or the 1 of 15. Those wait. Leaving the box settles it: empty goes back to
   the last good number, and too small becomes the smallest allowed. Planting
   fields and coordinates settle themselves; the image importer has its own. */
const settles = el=>el.type === "number" && !el.dataset.grow && el.id !== "lat" && el.id !== "lon" && !el.closest("#pii-dialog");
const tooSmall = el=>el.min !== "" && +el.min >= 0 && +el.value < +el.min;
document.addEventListener("focusin", e=>{ if(settles(e.target)) e.target.dataset.good = e.target.value; });
document.addEventListener("input", e=>{
  if(!settles(e.target)) return;
  if(e.target.value === "" || tooSmall(e.target)) e.stopImmediatePropagation();
  else e.target.dataset.good = e.target.value;
}, true);
document.addEventListener("change", e=>{
  const el = e.target;
  if(!settles(el)) return;
  if(el.value === "") el.value = el.dataset.good ?? "";
  else if(tooSmall(el)){ el.value = el.min; el.dispatchEvent(new Event("input", {bubbles:true})); }
}, true);
function presetSelect(o){
  const idx = o.mine ? -1 : PRESETS.findIndex(p=>p.n===o.look);
  const opt = p=>`<option value="${PRESETS.indexOf(p)}" ${PRESETS.indexOf(p)===idx?"selected":""}>${p.n}</option>`;
  return `<select data-preset><option value="-1">${o.mine ? "Your own tree" : idx<0?"Custom tree":"Load a different tree…"}</option>`
    + presetGroups().map(G=>G.genera.map(g=>`<optgroup label="${G.label} · ${g.name}">${g.items.map(opt).join("")}</optgroup>`).join("")).join("")
    + `</select>`;
}
function statHTML(st){
  const v = st.avg >= S.fullSun ? `<span class="verdict v-full">Full sun</span>`
          : st.avg >= 4 ? `<span class="verdict v-part">Part sun</span>`
          : `<span class="verdict v-shade">Shade</span>`;
  return v + `<div class="big num">${st.avg.toFixed(1)} h</div>`
    + `<div class="sub">average direct sun across this bed<br>`
    + `spans ${st.min.toFixed(1)}–${st.max.toFixed(1)} h · ${st.pct}% clears ${S.fullSun} h<br>`
    + (st.avg >= S.fullSun ? "Tomatoes and peppers are happy here."
       : st.avg >= 4 ? "Good for greens, roots and most herbs."
       : "Leafy greens only, or move the bed.") + `</div>`;
}
function lineHTML(o){
  const L = lineDistances(o).slice(0,6);
  if(!L.length) return "";
  const rows = L.map(e=>`<div>${escapeHTML(e.name)} line <b class="num">${uL(e.d, 1)}</b></div>`).join("");
  const spill = L.filter(e=>e.over > .1);
  const note = !insideLot(o)
    ? `<div class="warn">This sits outside the property line.</div>`
    : spill.length
      ? `<div class="warn">Canopy reaches over the ${spill.map(e=>escapeHTML(e.name)).join(" and ")} line by `
        + spill.map(e=>uL(e.over, 1)).join(" and ")+`.</div>`
      : `<div class="sub">Stays inside every property line.</div>`;
  return `<div class="sub" style="margin-bottom:5px">Centre to the nearest lines</div>
          <div class="lines">${rows}</div>${note}`;
}
function outlineButtonHTML(o){
  return `<button class="btn accent" data-act="nodes" aria-pressed="${nodeEdit}">${nodeEdit ? "Done reshaping" : isOpenPath(o) ? "Reshape fence" : "Reshape outline"}</button>`;
}
/* what shows while the outline is being reshaped: how it works, and the picked corner */
function outlineEditHTML(o){
  if(!nodeEdit) return "";
  const w = worldPoly(o), open = isOpenPath(o), pt = open ? "post" : "corner", dot = open ? "post" : "dot";
  let html = `<ul class="howto">
      <li><b>Drag</b> a ${dot} to move it. Hold <b>Alt</b> while dragging to move it freely, off the grid.</li>
      <li><b>Double-click</b> a ${dot} to delete it, or click it and press <b>Delete</b>.</li>
      <li>The <b>+</b> between two ${dot}s adds one${open ? "; the + past the last post extends the fence" : ""}.</li>
      <li>Click a ${dot}, then use the <b>arrow keys</b> to nudge it a tenth of a foot (Shift for a foot).</li>
      <li>Tap any length to type an exact dimension.</li>${open ? `
      <li>Drag the fence itself to move all of it. It stays put once you finish reshaping.</li>` : ""}</ul>`;
  if(activeNode != null && w[activeNode]){
    const p = w[activeNode];
    html += `<h4>${open ? "Post" : "Corner"} ${activeNode+1} of ${w.length}</h4>`
      + numRow("Across", 'data-node="x"', p.x.toFixed(2), "ft", .1)
      + numRow("Up–down", 'data-node="y"', p.y.toFixed(2), "ft", .1)
      + `<div class="btnrow"><button class="btn" data-act="delnode" ${o.poly.length<(open?3:4)?"disabled":""}>Remove this ${pt}</button></div>`;
  } else html += `<p class="hint">Click a ${pt} to type its exact position.</p>`;
  return html;
}
function outlineHTML(o, statsOnly){
  const w = worldPoly(o), open = isOpenPath(o);
  let html = statsOnly ? "" : `<div class="btnrow" style="margin-top:2px">${outlineButtonHTML(o)}</div>` + outlineEditHTML(o);
  if(open) return html + readRow("Posts at bends", o.poly.length) + readRow("Length", uL(fenceLength(o)));
  html += readRow("Corners", o.poly.length)
       +  readRow("Area", uArea(polyArea(w)))
       +  readRow("Perimeter", uL(polyPerimeter(w)));
  return html;
}
function boundaryMeasurementsHTML(){
  const edges = boundaryEdges();
  return `<h4>Boundary names &amp; calculated lengths</h4>`
    + edges.map(e=>`<div class="field"><label for="boundary-label-${e.i}">Side ${e.i+1} (${e.direction})<br>
        <span class="num">${uL(e.len, 2)}</span></label>
        <span class="inp wide"><input id="boundary-label-${e.i}" data-boundary-label="${e.i}"
          type="text" maxlength="80" placeholder="e.g. Back" value="${escapeHTML(S.boundaryLabels[e.i] || "")}"></span></div>`).join("")
    + `<h4>Scale all sides from one measurement</h4>
       <label class="hint" for="boundary-scale-edge">Known side</label>
       <select id="boundary-scale-edge">${edges.map(e=>`<option value="${e.i}">
         Side ${e.i+1}: ${escapeHTML(e.name)} (${uL(e.len, 2)})</option>`).join("")}</select>
       <div class="field"><label for="boundary-scale-feet">Actual length</label>
         <span class="inp"><input id="boundary-scale-feet" type="number" min="0.1" step="any" placeholder="${dl(140)}"><span class="u">${lu()}</span></span></div>
       <div class="btnrow"><button class="btn" data-act="scaleboundary">Scale whole boundary</button></div>
       <p class="hint">Keeps the shape and scales every boundary length proportionally. Existing objects stay at their current positions and sizes.</p>`;
}
function gridReferenceHTML(){
  const f = S.gridFrame, edges = boundaryEdges();
  const name = f?.edgeIndex != null && edges[f.edgeIndex] ? edges[f.edgeIndex].name : "saved side";
  return `<section id="boundary-grid-controls"><h4>Square the grid to a property side</h4>
    <label class="hint" for="boundary-grid-edge">Reference side</label>
    <select id="boundary-grid-edge">${edges.map(e=>`<option value="${e.i}" ${f?.edgeIndex===e.i?"selected":""}>
      Side ${e.i+1}: ${escapeHTML(e.name)}</option>`).join("")}</select>
    <label class="hint" for="boundary-grid-axis">Make this side</label>
    <select id="boundary-grid-axis"><option value="x" ${f?.axis!=="y"?"selected":""}>Horizontal (back / front)</option>
      <option value="y" ${f?.axis==="y"?"selected":""}>Vertical (left / right)</option></select>
    <div class="btnrow"><button class="btn accent" data-act="aligngrid">Use side as grid reference</button>
      <button class="btn" data-act="resetgrid" ${f?"":"disabled"}>Reset</button></div>
    <p class="hint">${f ? "Grid aligned to "+escapeHTML(name)+". " : ""}
      Grid, snapping, new shapes and the framed view share these axes. Property dimensions, existing objects and true north do not change.
      ${f?.modified ? "The outline was edited; reapply to follow the revised side." : ""}</p></section>`;
}
/* ---------- inspector building blocks ---------- */
function crownPath(fn, cx, top, base, half, n = 28){
  const pts = [];
  for(let i=0;i<=n;i++){ const u = i/n; pts.push([cx + half*fn(u), base - (base-top)*u]); }
  for(let i=n;i>=0;i--){ const u = i/n; pts.push([cx - half*fn(u), base - (base-top)*u]); }
  return "M"+pts.map(p=>p[0].toFixed(1)+" "+p[1].toFixed(1)).join(" L")+" Z";
}
const SHAPE_TILES = [["round","Round"],["oval","Upright oval"],["linden","Linden"],
  ["pyramidal","Pyramid"],["columnar","Narrow pyramid"],["teardrop","Teardrop"],["drop","Full teardrop"],["spire","Spire"],["fastigiate","Column"],
  ["spreading","Spreading"],["vase","Vase"],["weeping","Weeping"],["mound","Mound"],["globe","Globe"]];
function shapeTiles(o){
  return `<div class="tiles">`+SHAPE_TILES.map(([k,label])=>{
    const sh = SHAPES[k], tb = 32 - 28*clamp(sh.base, .03, .5);
    return `<button type="button" class="tile" data-shape="${k}" aria-pressed="${k===o.shape}" title="${escapeHTML(sh.label)}">`
      + `<svg viewBox="0 0 40 34" aria-hidden="true"><path d="${crownPath(sh.r, 20, 3, tb, 13, 20)}"/><line x1="20" y1="${tb.toFixed(1)}" x2="20" y2="32"/></svg>`
      + `<span>${label}</span></button>`;
  }).join("")+`</div>`;
}
/* refined slider: label, an editable value, and a thin brass track */
function sl(label, key, min, max, step, val, unit, pct){
  const len = !unit && !pct;
  const shown = pct ? Math.round(val*100) : len ? dli(+val) : val;
  const lo = pct ? min*100 : len ? dli(min) : min, hi = pct ? max*100 : len ? dli(max) : max, st = pct ? step*100 : len ? dstep(step) : step;
  const d = pct ? ` data-pct="1"` : len ? ` data-len="1"` : "";
  return `<div class="sl"><div class="slh"><label>${label}</label>`
    + numBox(`data-key="${key}"${d} min="${lo}" max="${hi}" step="${st}" value="${shown}" aria-label="${label}"`, unit||lu()) + `</div>`
    + `<input type="range" data-key="${key}"${d} min="${lo}" max="${hi}" step="${st}" value="${shown}" aria-label="${label}"></div>`;
}
const PERSON = `<circle cx="3" cy="2" r="2"/><rect x="1.2" y="4.6" width="3.6" height="8" rx="1.4"/><rect x="1.4" y="12" width="1.4" height="7"/><rect x="3.2" y="12" width="1.4" height="7"/>`;
/* To-scale elevation of a tree with its canopy line, height and spread. */
function elevationSVG(o){
  const sh = SHAPES[o.shape] || SHAPES.round, H = Math.max(.3, o.height), W = Math.max(1, o.spread), cb = crownBaseFt(o);
  const k = Math.min(168/H, 216/W), g = 186, cx = 180;
  const top = g - H*k, cbY = g - cb*k, half = W/2*k;
  const pres = presetFor(o), col = new THREE.Color(o.leaf ?? (o.evergreen ? 0x2c4a2e : 0x46702c));
  const tint = "#"+col.clone().lerp(new THREE.Color(0x93B87A), .55).getHexString();
  const px = clamp(cx + half + 16, 150, 286), ps = 6*k/19;
  const lblY = cbY + 16 < g - 4 ? cbY + 16 : cbY - 7;
  return `<svg viewBox="0 0 360 214" data-k="${k}" role="img" aria-label="Elevation drawn to scale: ${uL(H)} tall, ${uL(W)} crown, canopy starts at ${uL(cb, 1)}">
    <line x1="0" y1="${g}" x2="360" y2="${g}" stroke="#3A443F"/>
    <path d="${crownPath(sh.r, cx, top, cbY, half)}" fill="${tint}" fill-opacity=".2" stroke="${tint}" stroke-width="1.3"/>
    <rect x="${cx-3}" y="${(cbY-4).toFixed(1)}" width="6" height="${(g-cbY+4).toFixed(1)}" rx="2" fill="#8A7560"/>
    <g transform="translate(${px.toFixed(1)} ${(g-19*ps).toFixed(1)}) scale(${ps.toFixed(3)})" fill="rgba(236,231,218,.55)">${PERSON}</g>
    <text x="${(px+14).toFixed(1)}" y="${g-3}" fill="#7C8074" font-family="Geist,sans-serif" font-size="9.5">${metric() ? "1.8 m" : "6 ft"}</text>
    ${H < 2 ? "" : `<line x1="${(cx+half+26 > 330 ? 344 : 318)}" y1="${top.toFixed(1)}" x2="${(cx+half+26 > 330 ? 344 : 318)}" y2="${g}" stroke="rgba(236,231,218,.45)"/>
    <text x="${(cx+half+26 > 330 ? 340 : 324)}" y="${((top+g)/2+4).toFixed(1)}" fill="#ECE7DA" font-family="Geist Mono,monospace" font-size="12" text-anchor="${cx+half+26 > 330 ? "end" : "start"}">${uL(H)}</text>`}
    <line x1="${(cx-half).toFixed(1)}" y1="202" x2="${(cx+half).toFixed(1)}" y2="202" stroke="rgba(236,231,218,.45)"/>
    <line x1="${(cx-half).toFixed(1)}" y1="196" x2="${(cx-half).toFixed(1)}" y2="208" stroke="rgba(236,231,218,.45)"/>
    <line x1="${(cx+half).toFixed(1)}" y1="196" x2="${(cx+half).toFixed(1)}" y2="208" stroke="rgba(236,231,218,.45)"/>
    <rect x="${cx-20}" y="195" width="40" height="14" fill="#141A17"/>
    <text x="${cx}" y="206" text-anchor="middle" fill="#ECE7DA" font-family="Geist Mono,monospace" font-size="12">${uL(W)}</text>
    <g class="cbh">
      <line x1="16" y1="${cbY.toFixed(1)}" x2="${cx+half+8 > 300 ? 344 : 300}" y2="${cbY.toFixed(1)}" stroke="transparent" stroke-width="16"/>
      <line x1="42" y1="${cbY.toFixed(1)}" x2="${cx+half+8 > 300 ? 344 : 300}" y2="${cbY.toFixed(1)}" stroke="#D4A85A" stroke-width="1.2" stroke-dasharray="5 4"/>
      <circle cx="42" cy="${cbY.toFixed(1)}" r="7" fill="#141A17" stroke="#D4A85A" stroke-width="1.6"/>
      <path d="M39 ${(cbY-1.5).toFixed(1)}l3-3 3 3M39 ${(cbY+1.5).toFixed(1)}l3 3 3-3" fill="none" stroke="#D4A85A" stroke-width="1.1"/>
    </g>
    <text x="56" y="${H < 2 ? (top-9).toFixed(1) : lblY.toFixed(1)}" fill="#D4A85A" font-family="Geist,sans-serif" font-size="11">${H < 2 ? uL(H) + " tall" : "Canopy starts " + uL(cb, 1)}</text>
  </svg>`;
}
/* Mini plan: the lot, this item's footprint and its distance to the nearest lines. */
function clearanceHTML(o){
  const L = lineDistances(o);
  if(!L.length) return "";
  const bb = bbox(S.boundary), pad = 4, Wb = 128, Hb = 104;
  const k = Math.min((Wb-pad*2)/Math.max(1,bb.w), (Hb-pad*2)/Math.max(1,bb.h));
  const ox = 2 + (Wb - bb.w*k)/2, oy = 2 + (Hb - bb.h*k)/2;
  const X = x=>ox + (x-bb.x0)*k, Y = y=>oy + (y-bb.y0)*k;
  const poly = S.boundary.map(q=>X(q.x).toFixed(1)+","+Y(q.y).toFixed(1)).join(" ");
  const r = objReach(o)*k;
  const marks = [];
  for(const e of L.slice(0,2)){
    const edge = boundaryEdges().find(E=>E.name === e.name && Math.abs(distToSeg(o.x,o.y,E.A.x,E.A.y,E.B.x,E.B.y).d - e.d) < .01);
    if(!edge) continue;
    const t = distToSeg(o.x,o.y,edge.A.x,edge.A.y,edge.B.x,edge.B.y).t;
    const qx = edge.A.x + (edge.B.x-edge.A.x)*t, qy = edge.A.y + (edge.B.y-edge.A.y)*t;
    const mx = (X(o.x)+X(qx))/2, my = (Y(o.y)+Y(qy))/2;
    marks.push(`<line x1="${X(o.x).toFixed(1)}" y1="${Y(o.y).toFixed(1)}" x2="${X(qx).toFixed(1)}" y2="${Y(qy).toFixed(1)}" stroke="#D4A85A"/>`
      + `<text x="${(mx+3).toFixed(1)}" y="${(my-3).toFixed(1)}" fill="#D4A85A" font-family="Geist Mono,monospace" font-size="9">${e.d.toFixed(0)}</text>`);
  }
  const spill = L.filter(e=>e.over > .1), inside = insideLot(o);
  const verdict = !inside
    ? `<div class="bad"><svg class="ic"><use href="#i-close"/></svg>Sits outside the property line</div>`
    : spill.length
      ? `<div class="bad"><svg class="ic"><use href="#i-close"/></svg>${o.type === "tree" ? "Canopy" : "It"} reaches over the ${spill.map(e=>escapeHTML(e.name)).join(" and ")} line by ${spill.map(e=>uL(e.over, 1)).join(" and ")}</div>`
      : `<div class="ok"><svg class="ic"><use href="#i-check"/></svg>Stays inside every line</div>`;
  return `<div class="clear"><svg viewBox="0 0 132 108" role="img" aria-label="Plan: distance to the nearest property lines">
      <polygon points="${poly}" fill="rgba(147,184,122,.05)" stroke="rgba(236,231,218,.35)" stroke-dasharray="4 3"/>
      ${o.type === "tree" ? `<circle cx="${X(o.x).toFixed(1)}" cy="${Y(o.y).toFixed(1)}" r="${Math.max(2,r).toFixed(1)}" fill="rgba(147,184,122,.2)" stroke="#93B87A"/>`
        : `<polygon points="${(o.poly ? worldPoly(o) : worldPoly({...o, poly:rectPoly(o.w,o.h)})).map(q=>X(q.x).toFixed(1)+","+Y(q.y).toFixed(1)).join(" ")}" fill="rgba(212,168,90,.18)" stroke="#D4A85A"/>`}
      ${marks.join("")}
      <circle cx="${X(o.x).toFixed(1)}" cy="${Y(o.y).toFixed(1)}" r="2" fill="#ECE7DA"/>
    </svg><div class="cl">${verdict}
      <div class="dl">${L.slice(0,4).map(e=>`<span>${escapeHTML(shortSide(e.name))} ${uL(e.d, 1)}</span>`).join("")}</div></div></div>`;
}
function shortSide(n){ n = String(n); return n.length > 7 ? n.slice(0,6)+"…" : n; }
function presetFor(o){ return o && o.type === "tree" ? (o.mine && treeEntryFor(o.mine)) || PRESET_BY_NAME.get(o.look ?? o.name) : null; }
function shadeClass(d){ return d < .65 ? "Dappled" : d < .88 ? "Moderate" : "Dense"; }
function bloomLabel(o){
  const k = o.type === "tree" && !o.evergreen ? speciesFor(o) : null;
  const p = presetFor(o);
  if(p?.bt) return p.bt;
  return k === "crabapple" ? "Blooms in spring" : k === "hydrangea" ? "Blooms midsummer to fall" : k === "smoketree" ? "Smoke in summer" : "";
}
/* ---------- growth: planting year, size, and what to expect ---------- */
function growthClass(g){ return g <= 1 ? "slow" : g < 2.05 ? "medium" : "fast"; }
/* growth rate in display units: in/yr or cm/yr */
const rateU = ()=>metric() ? "cm" : "in";
const rateDl = ftyr=>Math.round(ftyr*(metric() ? 30.48 : 12));
function growthHTML(o){
  const g = treeGrowthRate(o), g0 = defaultGrowthRate(o);
  if(!o.planted){
    return `<p class="hint">Shown at its full ${uL(o.height)} × ${uL(o.spread)}. Give it a planting year and size to watch it grow year by year.</p>`
      + `<p class="grow-rate">Grows about <b>${rateDl(g)} ${rateU()}</b> a year when young (<em>${growthClass(g)}</em>).</p>`
      + `<div class="btnrow"><button class="btn plant" data-act="plant"><svg class="ic"><use href="#i-plus"/></svg>Set planting year &amp; size</button></div>`;
  }
  return `<details class="growedit"${growOpen ? " open" : ""}>
    <summary>${growSumHTML(o)}</summary>
    <div class="growfields">
      <div class="field"><span class="lab">Year planted</span><span class="inp"><input type="number" inputmode="numeric" data-grow="planted" min="1900" max="2100" step="1" value="${plantYear(o)}"></span></div>
      <div class="field"><span class="lab">Height at planting</span><span class="inp"><input type="number" inputmode="decimal" data-grow="plantH" min="${dl(Math.min(1, o.height/2), 1)}" max="${dl(o.height, 1)}" step="${o.height < 2 ? .1 : dstep(.5)}" value="${dl(o.plantH ?? defaultPlantH(o), 1)}"><span class="u">${lu()}</span></span></div>
      <div class="field"><span class="lab">Width at planting</span><span class="inp"><input type="number" inputmode="decimal" data-grow="plantW" min="${dl(.5, 1)}" max="${dl(Math.max(1, o.spread), 1)}" step="${dstep(.5)}" value="${dl(o.plantW ?? defaultPlantW(o), 1)}"><span class="u">${lu()}</span></span></div>
      <div class="field"><span class="lab">Growth when young</span><span class="inp"><input type="number" inputmode="numeric" data-grow="gr" min="1" max="${metric() ? 150 : 60}" step="1" value="${rateDl(g)}"><span class="u">${rateU()}/yr</span></span></div>
      <p class="grow-def">${growDefHTML(o)}</p>
    </div></details>
    <div class="growlive">${growthLiveHTML(o)}</div>
    <div class="btnrow"><button class="btn ghost" data-act="established">Treat as full grown</button></div>`;
}
/* the planting fields stay folded away until asked for */
let growOpen = false;
function growSumHTML(o){
  return `<span class="gs-t">Edit planting</span><span class="gs-v">${plantYear(o)} · ${uS(o.plantH ?? defaultPlantH(o))} × ${uS(o.plantW ?? defaultPlantW(o))} · ${rateDl(treeGrowthRate(o))} ${rateU()}/yr</span><svg class="ic"><use href="#i-chev"/></svg>`;
}
function growDefHTML(o){
  const g0 = defaultGrowthRate(o);
  return o.gr > 0 && Math.abs(o.gr - g0) > .01
    ? `Your rate. Typical for ${escapeHTML(presetFor(o)?.n || o.name)}: ${rateDl(g0)} ${rateU()}/yr. <button type="button" class="linkbtn" data-act="grdefault">Use typical</button>`
    : `Typical for this species (<em>${growthClass(g0)}</em>). Change it if your tree grows faster or slower.`;
}
/* the chart and table: redrawn while typing without touching the inputs */
function growthLiveHTML(o){
  const wide = spreader(o), y0 = plantYear(o), H = wide ? o.spread : Math.max(.3, o.height);
  const done = nearMatureYear(o) ?? y0 + 40;
  const y1 = Math.max(done + 3, y0 + 15), span = y1 - y0;
  const W = 300, Hh = 104, padL = 30, padB = 16, padT = 8, X = y=>padL + (y - y0)/span*(W - padL - 6), Y = h=>Hh - padB - h/H*(Hh - padB - padT);
  let line = "", wline = "";
  for(let a=0;a<=span;a+=.5){
    const s = growthAt(o, a);
    line += (a ? "L" : "M") + X(y0 + a).toFixed(1) + " " + Y(s.height).toFixed(1);
    wline += (a ? "L" : "M") + X(y0 + a).toFixed(1) + " " + Y(Math.min(H, s.spread)).toFixed(1);
  }
  const age = seasonsBetween(y0, S.date), now = grown(o), yNow = +S.date.slice(0,4);
  const ticks = [];
  for(let y = Math.ceil(y0/5)*5; y <= y1; y += span > 40 ? 10 : 5) ticks.push(y);
  const xNow = clamp(yNow + flushDone(S.date) - 1, y0, y1);
  const svg = `<svg class="growchart" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Height over the years">
    <line x1="${padL}" y1="${Y(H)}" x2="${W-6}" y2="${Y(H)}" stroke="var(--line-3)" stroke-dasharray="3 3"/>
    <text x="${padL-4}" y="${Y(H)+3}" text-anchor="end">${uS(H, 0)}</text>
    <text x="${padL-4}" y="${Y(0)+3}" text-anchor="end">0</text>
    <line x1="${padL}" y1="${Y(0)}" x2="${W-6}" y2="${Y(0)}" stroke="var(--line-2)"/>
    ${ticks.map(y=>`<text x="${X(y)}" y="${Hh-3}" text-anchor="middle">${y}</text>`).join("")}
    <path d="${wline}" fill="none" stroke="var(--sky)" stroke-width="1.4" stroke-dasharray="4 3" opacity=".8"/>
    <path d="${line}" fill="none" stroke="var(--leaf-2)" stroke-width="2"/>
    ${yNow >= y0 && yNow <= y1 ? `<line x1="${X(xNow)}" y1="${padT}" x2="${X(xNow)}" y2="${Y(0)}" stroke="var(--brass)" stroke-width="1.2"/>
      <circle cx="${X(xNow)}" cy="${Y(now.height)}" r="3.5" fill="var(--brass)"/>` : ""}
  </svg>`;
  const at = n=>{ const s = growthAt(o, age + n); return `${uS(s.height)} × ${uS(s.spread)}`; };
  const before = yNow < y0;
  return `<p class="grow-rate">${wide ? "Spreads" : "Grows"} about <b>${rateDl(treeGrowthRate(o))} ${rateU()}</b> a year ${wide ? "on every side " : ""}when young, slowing as it nears ${wide ? uL(o.spread) + " across" : uL(o.height)}.</p>
    <figure class="growfig">${svg}<figcaption><span class="lg h">Height</span><span class="lg w">Crown width</span><span class="lg n">${yNow}</span></figcaption></figure>
    <div class="growtable">
      <div><span>${before ? "Not planted yet in" : "In"} ${yNow}</span><b>${uS(now.height)} × ${uS(now.spread)}</b></div>
      <div><span>5 years on</span><b>${at(5)}</b></div>
      <div><span>10 years on</span><b>${at(10)}</b></div>
      <div><span>20 years on</span><b>${at(20)}</b></div>
      <div><span>Near full ${wide ? "width" : "height"}</span><b>${done ? "about " + done : "—"}</b></div>
    </div>
    <p class="hint">Use <b>Trees in</b> on the sun card to look ahead. Leaves fill in as the branches mature, so young trees cast lighter shade.</p>`;
}
function zoneLabel(p){ return p?.z ? `Zone ${p.z[0]}–${p.z[1]}` : ""; }
function footHTML(o){
  return `<div class="ifoot">`
    + (o.type !== "boundary" ? `<button class="btn" data-act="dup">Duplicate</button><button class="btn danger" data-act="del">Remove</button>` : "")
    + `<span class="grow"></span><button class="btn solid" data-act="done">Done</button></div>`;
}
function inspectorHeader(o){
  const tag = $("seltag"), sub = $("selsub"), tags = $("seltags");
  if(!o){ tag.textContent = ""; sub.textContent = ""; tags.innerHTML = ""; return; }
  const p = presetFor(o);
  const kind = {tree:"Tree", bed:"Garden bed", planting:design ? "Planting bed · Designing" : "Planting bed", structure:"Building", deck:"Deck", driveway:"Driveway", sidewalk:"Sidewalk", boundary:"Property", slope:"Advanced"}[o.type] || o.type;
  tag.textContent = o.type === "tree" ? [kind, o.evergreen ? "Evergreen" : "Deciduous", p ? p.gn : "Custom"].join(" · ") : kind;
  sub.textContent = p?.sci || "";
  let t = "";
  if(o.type === "tree"){
    const d = o.density ?? .85;
    t += `<span class="tagp leaf">${o.evergreen ? "Evergreen" : "Deciduous"}</span>`
      + `<span class="tagp sky">${shadeClass(d)} shade</span>`;
    const bl = bloomLabel(o);
    if(bl) t += `<span class="tagp pink">${bl}</span>`;
    if(p?.z){
      const zh = placeZone(), ok = !zh || (zh >= p.z[0] && zh <= p.z[1]);
      t += `<span class="tagp${ok ? "" : " warn"}" title="USDA hardiness zones">${zoneLabel(p)}${ok ? "" : " · not hardy here"}</span>`;
    }
    if(p?.warn) t += `<span class="tagp warn">${escapeHTML(p.warn)}</span>`;
    t += `<span class="tagp">${dl(o.height)} × ${uL(o.spread)}</span>`;
  } else if(o.type === "bed"){
    const st = bedStats.get(o.id);
    if(st) t += st.avg >= S.fullSun ? `<span class="tagp brass">Full sun</span>` : st.avg >= 4 ? `<span class="tagp sky">Part sun</span>` : `<span class="tagp">Shade</span>`;
    t += `<span class="tagp">${dl(o.w)} × ${uL(o.h)} · ${uArea(o.w*o.h)}</span>`;
  } else if(o.type === "planting"){
    const sun = growingSun(o), cls = sun == null ? null : sunClass(sun, S.fullSun);
    if(cls) t += cls === "full" ? `<span class="tagp brass">Full sun</span>` : cls === "part" ? `<span class="tagp sky">Part sun</span>` : `<span class="tagp">Shade</span>`;
    t += `<span class="tagp">${uArea(polyArea(bedOutline(o)))}</span><span class="tagp leaf">${o.plants.length} plant${o.plants.length === 1 ? "" : "s"}</span>`;
  } else if(o.type === "boundary"){
    t += `<span class="tagp">${uArea(polyArea(S.boundary))}</span><span class="tagp">${S.boundary.length} corners</span>`;
  }
  tags.innerHTML = t;
}
/* ---------- bed insights ---------- */
const FITS = [
  [8, ["Tomatoes","Peppers","Squash","Melons","Basil"], "Tomatoes and peppers are happy here."],
  [6, ["Tomatoes","Beans","Cucumbers","Zucchini","Herbs"], "Enough for most fruiting vegetables."],
  [4, ["Lettuce","Kale","Chard","Peas","Beets","Carrots"], "Good for greens, roots and most herbs."],
  [0, ["Lettuce","Spinach","Mint","Hostas","Ferns"], "Leafy greens only, or move the bed."]
];
/* for planting beds the suggestions come from the plant catalog */
function plantingFit(h){
  const cls = sunClass(h, S.fullSun);
  const names = [...new Set(PLANTS.filter(p=>p.sun.includes(cls)).map(p=>p.n.replace(/ '.*$/, "")))].slice(0, 10);
  return [0, names, cls === "full" ? "Full sun: most flowering perennials and grasses do well."
    : cls === "part" ? "Part sun: choose plants that take some shade."
    : "Shade: foliage plants such as hostas and ferns."];
}
function fitsFor(h){ return FITS.find(f=>h >= f[0]) || FITS[FITS.length-1]; }
function fmtHM(mins){ const h = Math.floor(mins/60), m = Math.round(mins%60); return h+" h "+String(m).padStart(2,"0")+" m"; }
function bedInsightsHTML(o){
  const st = bedStats.get(o.id);
  if(!st) return `<div class="isec"><p class="hint" style="margin:0">Measuring the sun on this bed…</p></div>`;
  const ed = dayEdges(), dayMin = Math.max(0, ed.set - ed.rise), dayH = dayMin/60;
  const C = 2*Math.PI*54, frac = dayH > 0 ? clamp(st.avg/dayH, 0, 1) : 0;
  const fit = isPlanting(o) ? plantingFit(growingSun(o) ?? st.avg) : fitsFor(st.avg);
  let html = `<div class="isec ring"><svg viewBox="0 0 132 132" role="img" aria-label="${st.avg.toFixed(1)} of ${dayH.toFixed(1)} hours of daylight reach this bed">
      <circle cx="66" cy="66" r="54" fill="none" stroke="#243029" stroke-width="10"/>
      <circle cx="66" cy="66" r="54" fill="none" stroke="#D4A85A" stroke-width="10" stroke-linecap="round" stroke-dasharray="${(C*frac).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 66 66)"/>
      <text x="66" y="68" text-anchor="middle" fill="#ECE7DA" font-family="Instrument Serif,Georgia,serif" font-size="36">${st.avg.toFixed(1)}</text>
      <text x="66" y="88" text-anchor="middle" fill="#A6A89A" font-family="Geist,sans-serif" font-size="11">hours of sun</text></svg>
    <div class="kv"><div><span>Daylight on ${new Date(S.date+"T12:00:00").toLocaleDateString(undefined,{month:"short",day:"numeric"})}</span><b>${fmtHM(dayMin)}</b></div>
      <div><span>Full-sun threshold</span><b>${S.fullSun} h${st.max - st.min >= .2 ? ` · ${st.pct}% of bed` : ""}</b></div>
      <p>${fit[2]}</p></div></div>`;
  if(st.hours && st.hours.length){
    const cells = st.hours.map(h=>{
      const c = h.f > .66 ? "#D4A85A" : h.f > .33 ? "#8C8A6A" : "#8FB8CA";
      return `<i style="background:${c}" title="${fmtTime(h.m)} · ${Math.round(h.f*100)}% sun"></i>`;
    }).join("");
    const first = st.hours[0].m, last = st.hours[st.hours.length-1].m;
    html += `<div class="isec"><div class="fh"><h4>Through the day</h4><span>${new Date(S.date+"T12:00:00").toLocaleDateString(undefined,{month:"long",day:"numeric"})}</span></div>
      <div class="strip">${cells}</div>
      <div class="stripx"><span>${fmtTime(first)}</span><span>${fmtTime((first+last)/2)}</span><span>${fmtTime(last+60)}</span></div>
      <div class="keyrow"><span><i style="background:#D4A85A"></i>Direct sun</span><span><i style="background:#8C8A6A"></i>Partly shaded</span><span><i style="background:#8FB8CA"></i>Shaded</span></div></div>`;
  }
  const season = bedSeason(o), idle = ["Apr","May","Jun","Jul","Aug","Sep","Oct"];
  html += `<div class="isec"><div class="fh"><h4>Across the season</h4><span>${season ? "Average hours of direct sun" : "Measuring…"}</span></div>`;
  if(season){
    const mx = Math.max(1, ...season.map(m=>m.v));
    html += `<div class="bars">${season.map(m=>`<div><b>${m.v.toFixed(1)}</b><i class="${m.cur?"on":""}" style="height:${Math.max(3, Math.round(m.v/mx*70))}px"></i><span>${m.label}</span></div>`).join("")}</div>`;
  } else html += `<div class="bars" style="visibility:hidden" aria-hidden="true">${idle.map(m=>`<div><b>0.0</b><i style="height:70px"></i><span>${m}</span></div>`).join("")}</div>`;
  html += `</div><div class="isec"><h4>Good fits</h4><div class="chips">${fit[1].map(x=>`<span>${x}</span>`).join("")}</div></div>`;
  return html;
}
/* Average sun hours on a bed on the 15th of each growing
   month, and across the whole bed while plants grow. Measured a month at a
   time after the panel draws, then cached until something that shades it changes. */
const seasonCache = new Map();
let seasonTimer = 0, seasonJob = null;
/* everything that could change a bed's sun: the plan less the time of day, the selection and the bed's own plants, which don't shade it here */
const seasonSig = o=>JSON.stringify({...S, objects:S.objects.map(x=>x === o ? {...x, plants:0} : x), date:S.date.slice(0, 7), sel:0, minutes:0, title:0});
function bedSeason(o){
  const key = [o.id, o.x, o.y, o.w, o.h, o.rot, sceneVer, S.lat, S.lon, S.fullSun].join("|");   // sceneVer covers outline edits
  const hit = seasonCache.get(o.id);
  if(hit && hit.key === key) return hit.val;
  if(seasonJob?.key === key) return hit ? hit.val : null;
  const sig = seasonSig(o);
  if(hit && hit.sig === sig){ hit.key = key; return hit.val; }
  clearTimeout(seasonTimer);
  const job = seasonJob = {key, steps:seasonSteps(o)};
  const step = ()=>{
    const {done, value:val} = job.steps.next();
    if(!done){ seasonTimer = setTimeout(step, 8); return; }
    seasonJob = null;
    seasonCache.set(o.id, {key, sig, val});
    if(!$("library").hidden && libKind === "plants") drawLibrary();
    const now = selected();
    if(now?.id === o.id){
      inspectorHeader(now);
      const box = props.querySelector(".bedins"), pk = props.querySelector(".plkey");
      if(box) holdPanelStill(()=>{ box.innerHTML = bedInsightsHTML(now); if(pk) pk.innerHTML = plantKeyHTML(now); });
      if(design){ drawPanel(); holdPanelStill(()=>drawPalette()); }      // their sun notes
    }
  };
  seasonTimer = setTimeout(step, 60);
  return hit ? hit.val : null;         // the last measure stands until the new one is in
}
/* one month a step; the plan's date is put back between them */
function* seasonSteps(o){
  const year = S.date.slice(0, 4), cur = +S.date.slice(5, 7) - 1, south = S.lat < 0;
  const months = south ? [9,10,11,0,1,2,3] : [3,4,5,6,7,8,9];
  const names = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const a = (o.rot||0)*DEG, fr = bedFrame(o), grid = isPlanting(o), pts = [];
  const add = (u, v, always)=>{
    const lx = fr.cx + u*fr.w, ly = fr.cy + v*fr.h;
    if(!always && fr.outline && !pointInPoly(fr.outline, lx, ly)) return;
    const q = rot2(lx, ly, a); pts.push({x:o.x+q.x, y:o.y+q.y, lx, ly, sum:0});
  };
  /* a planting bed can wrap round a house, so it is measured all over, inside its outline only */
  if(grid) for(let i=0;i<121;i++) add((i%11 + .5)/11 - .5, (Math.floor(i/11) + .5)/11 - .5);
  else for(const [u,v] of [[-.3,-.3],[.3,-.3],[-.3,.3],[.3,.3]]) add(u, v);
  if(!grid || !pts.length) add(0, 0, true);
  const out = [];
  for(const m of months){
    const saveDate = S.date, grows = m !== months[0] && m !== months[6];
    let sum = 0;
    try{
      S.date = year+"-"+String(m+1).padStart(2,"0")+"-15";
      edgeCache.key = null;
      const {rise, set} = dayEdges();
      for(let t=rise; t<=set; t+=20){
        const c = casters(t);
        if(!c) continue;
        let f = 0;
        for(const p of pts){ const s = sunFraction(c, p.x, p.y, o.id); f += s; if(grows) p.sum += s; }
        sum += f/pts.length*(20/60);
      }
    } finally {
      S.date = saveDate; edgeCache.key = null;
    }
    out.push({label:names[m], v:sum, cur:m === cur});
    yield;
  }
  if(grid) out.growing = pts.map(p=>({x:p.lx, y:p.ly, v:p.sum*(20/60)/5}));
  return out;
}

/* Shape controls for weeping varieties: a switch, the ways it can be trained, and sliders. */
function trainHTML(o){
  const modes = trainings(o), t = trainSpec(o);
  if(!modes) return "";
  const tile = (k, label, d)=>`<button type="button" class="tile" data-train="${k}" aria-pressed="${(t.mode || "") === k}">`
    + `<svg viewBox="0 0 40 34" aria-hidden="true"><path d="${d}" style="fill:none;stroke:currentColor;stroke-width:2.5;stroke-linecap:round"/></svg><span>${label}</span></button>`;
  const slide = (label, k, max = 1)=>{
    const pct = max === 1, at = step=>`data-trainkey="${k}" min="0" max="${pct ? 100 : max}" step="${step}" value="${pct ? Math.round(t[k]*100) : t[k]}" aria-label="${label}"`;
    return `<div class="sl"><div class="slh"><label>${label}</label>${numBox(at(1), pct ? "%" : "°")}</div><input type="range" ${at(pct ? 5 : 15)}></div>`;
  };
  return `<div class="fh"><h4>Training</h4><span>Weeping variety</span></div>`
    + `<div class="swrow"><span>Shape it myself</span><input type="checkbox" class="sw" data-trainon ${t ? "checked" : ""} aria-label="Shape it myself"></div>`
    + (!t ? "" : `<div class="tiles">` + tile("", "As it grows", "M20 33V4M20 9C10 9 9 16 8 21M20 9C30 9 31 16 32 21M20 17C10 17 7 24 6 30M20 17C30 17 33 24 34 30")
        + modes.map(k=>tile(k, ...TRAIN_MODES[k])).join("") + `</div><div style="margin-top:6px">`
      + (t.mode ? slide("Bend of the leader", "bend") : "") + slide("Spread of the limbs", "spread") + slide("How far it weeps", "weep")
      + (t.mode ? slide("Direction", "turn", 345) : "") + `</div>`
      + `<p class="hint">${t.mode === "sprawl" ? "Never staked, so it spills over the ground. Crown width is how far it runs."
        : t.mode ? "Height is the height it is staked to." : "At 50% each slider is how the variety grows on its own."}</p>`);
}

/* Refreshing the panel must not slide it under the pointer: whatever is being
   used, or else the first thing in view, stays where it is on screen. */
let heldControl = null;
props.addEventListener("pointerdown", e=>{ heldControl = e.target; }, true);
function holdPanelStill(refresh){
  const body = $("inspbody"), view = body.getBoundingClientRect();
  const shown = n=>{ if(!n || n === props || !props.contains(n)) return false; const r = n.getBoundingClientRect(); return r.height > 0 && r.bottom > view.top && r.top < view.bottom; };
  const n = [document.activeElement, heldControl, ...props.children].find(shown), top = n?.getBoundingClientRect().top;
  refresh();
  if(n && props.contains(n)){ const d = n.getBoundingClientRect().top - top; if(Math.abs(d) >= 1) body.scrollTop += d; }
}
let lastPanelId = null, lastDesignHTML = "";
const drawPanel = ()=>holdPanelStill(renderPanel);
function renderPanel(){
  const o = selected();
  const title = document.getElementById("seltitle");
  document.getElementById("inspector").classList.toggle("empty", !o);
  document.body.classList.toggle("inspoff", !o);
  if(!o){
    title.textContent = "Nothing selected";
    inspectorHeader(null);
    if(panelFor !== null){
      props.innerHTML = `<p class="hint">Tap anything in the yard to edit it here. Site-wide settings are in the sidebar.</p>`;
      panelFor = null;
    }
    return;
  }
  title.textContent = o.type === "boundary" ? "Property line" : o.name;
  inspectorHeader(o);
  if(o.type === "slope"){ drawSlopePanel(); return; }
  if(design && (design.bedId !== o.id || !isPlanting(o))) exitDesign(true);
  if(design && design.sel != null && !designPlant()) design.sel = null;
  const key = [o.id, nodeEdit, activeNode, o.poly?o.poly.length:0, o.type === "tree" && o.planted ? "p" : "",
    isPlanting(o) ? [o.plants.length, !!design].join(",") : ""].join("|");
  /* the designer's panel is all live state: redraw it unless the search box is in use */
  const refresh = design && panelFor === key && !props.querySelector("[data-plantsearch]:focus,[data-cust]:focus");
  if(refresh) panelFor = null;
  if(panelFor === key){
    if(o.type === "boundary" && !props.contains(document.activeElement)){
      panelFor = "init";
      renderPanel();
      return;
    }
    if(design) return;
    const pk = props.querySelector(".plkey");
    if(pk) pk.innerHTML = plantKeyHTML(o);
    props.querySelectorAll("input[data-key]").forEach(i=>{
      if(document.activeElement === i) return;
      if(i.type === "checkbox") i.checked = !!o[i.dataset.key];
      else{
        const v = i.dataset.key === "crownBase" ? crownBaseFt(o) : i.dataset.key === "fill" ? fillAmount(o) : o[i.dataset.key];
        if(i.dataset.key === "crownBase") i.max = dli(Math.max(1, o.height-1));
        i.value = i.dataset.key === "rot" ? rnd(v||0, 2) : i.dataset.pct ? Math.round(v*100) : i.dataset.len ? dli(v) : v;
      }
    });
    syncEdgingBoxes(o, document.activeElement);
    props.querySelectorAll("[data-shape]").forEach(b=>b.setAttribute("aria-pressed", b.dataset.shape === o.shape));
    const el = props.querySelector(".elev");
    if(el && !elevDrag) el.querySelector("svg").outerHTML = elevationSVG(o);
    const cl = props.querySelector(".clearbox");
    if(cl) cl.innerHTML = clearanceHTML(o);
    const bi = props.querySelector(".bedins");
    if(bi) bi.innerHTML = bedInsightsHTML(o);
    const gb = props.querySelector(".growbox");
    if(gb && !gb.contains(document.activeElement)) gb.innerHTML = growthHTML(o);
    const box = props.querySelector(".stat");
    if(box) box.innerHTML = lineHTML(o);
    syncRanges(props);
    return;
  }
  const samePanel = lastPanelId === o.id, keepScroll = $("inspbody").scrollTop;
  lastPanelId = o.id;
  if(!samePanel) $("inspbody").scrollTop = 0;
  panelFor = key;
  let html = "";
  const nameRow = `<div class="field"><span class="lab">Name</span><span class="inp wide">`
      + `<input type="text" data-key="name" value="${escapeHTML(o.name)}"></span></div>`;

  if(o.type === "tree"){
    html += `<figure class="elev">${elevationSVG(o)}<figcaption>Drawn to scale. Drag the brass line to raise or lower the canopy.</figcaption></figure>`
      + (o.note ? `<p class="profile">${escapeHTML(o.note)}</p>` : "")
      + `<div class="btnrow"><button class="btn accent" data-act="species">Change species</button></div>`
      + `<div class="fh"><h4>Growth</h4><span>${o.planted ? "Planted tree" : "Established tree"}</span></div>`
      + `<div class="growbox">${growthHTML(o)}</div>`
      + trainHTML(o)
      + `<div class="fh"><h4>Crown shape</h4><span>Also used by the shade maths</span></div>`
      + shapeTiles(o)
      + `<div style="margin-top:6px">`
      + sl(o.planted ? "Mature height" : "Height","height",o.height < 2 ? .5 : 2,Math.max(90, o.height),o.height < 2 ? .1 : 1,o.height)
      + sl(o.planted ? "Mature crown width" : "Crown width","spread",1,80,1,o.spread)
      + sl("Canopy starts at","crownBase",0,Math.max(1, o.height-1),.5,crownBaseFt(o))
      + sl("Leaf density","density",.1,1,.05,o.density ?? .85,"%",true)
      + `</div>`
      + `<div class="swrow"><span>Evergreen</span><input type="checkbox" class="sw" data-key="evergreen" ${o.evergreen?"checked":""} aria-label="Evergreen"></div>`
      + `<div class="swrow"><span>Mulch ring</span><input type="checkbox" class="sw" data-key="mulchRing" ${o.mulchRing ? "checked" : ""} aria-label="Mulch ring"></div>`
      + (o.mulchRing ? field("Ring diameter", "mulchDia", `min="1" max="30" step="1" value="${mulchRingDia(o)}"`) + edgingHTML(o) : "")
      + `<div class="clearbox">${clearanceHTML(o)}</div>`
      + `<h4>Details</h4>` + nameRow
      + `<div class="field"><span class="lab">Species list</span><span style="flex:1.6">${presetSelect(o)}</span></div>`
      + field("Left–right","x",`step="1" value="${o.x}"`)
      + field("Up–down","y",`step="1" value="${o.y}"`)
      + ownTreeHTML(o);
  } else if(o.type === "bed"){
    html += `<div class="bedins">${bedInsightsHTML(o)}</div>`
      + `<h4 style="margin-top:16px">Size &amp; position</h4>`
      + sl("Width","w",1,120,1,o.w)
      + sl("Depth","h",1,120,1,o.h)
      + field("Rotation","rot",`min="-180" max="180" step="1" value="${rnd(o.rot||0, 2)}"`,"°")
      + sl("Fullness","fill",0,FILL_MAX,.05,fillAmount(o),"%",true)
      + field("Left–right","x",`step="1" value="${o.x}"`)
      + field("Up–down","y",`step="1" value="${o.y}"`)
      + nameRow
      + `<div class="clearbox">${clearanceHTML(o)}</div>`;
  } else if(o.type === "fence"){
    const st = FENCE_STYLES[o.style] || FENCE_STYLES.picket;
    html += `<div style="height:10px"></div>` + outlineHTML(o)
      + `<h4>Style</h4>`
      + `<div class="field"><span class="lab">Fence</span><span style="flex:1.4"><select data-key="style">${
          Object.entries(FENCE_STYLES).map(([k,v])=>`<option value="${k}" ${k===o.style?"selected":""}>${v.label}</option>`).join("")}</select></span></div>`
      + sl("Height","height",2,12,.5,o.height ?? 5)
      + sl("Sun it blocks","density",0,1,.05,o.density ?? st.dens,"%",true)
      + `<p class="hint">Fences anywhere in the yard: along a patio, between beds, or a run that stops short of the property line. They cast shade like the property fence.</p>`
      + `<h4>Position</h4>` + field("Left–right","x",`step="1" value="${o.x}"`)
      + field("Up–down","y",`step="1" value="${o.y}"`)
      + nameRow;
  } else if(o.type === "planting"){
    html += design ? designPanelHTML(o) : plantingPanelHTML(o, nameRow);
  } else if(o.type === "boundary"){
    const b = yardBounds();
    html += `<div style="height:10px"></div>` + outlineHTML(o)
      + gridReferenceHTML()
      + boundaryMeasurementsHTML()
      + `<h4>Stretch the whole lot</h4>`
      + numRow("Width across", `data-fitlot="w" min="${dl(10, 1)}"`, b.w.toFixed(0))
      + numRow("Depth", `data-fitlot="h" min="${dl(10, 1)}"`, b.h.toFixed(0))
      + `<p class="hint">Fence sides, style and height are under Lot in the sidebar.</p>`;
  } else {
    const b = bbox(o.poly);
    html += (o.type === "structure" ? `<div class="btnrow" style="margin:14px 0 4px"><button class="btn solid" data-act="edithouse">Edit this house</button></div>`
          + `<p class="hint" style="margin-top:6px">Opens each wall square-on to place windows, doors and garage doors, and lets you hold a photo up to it.</p>`
          + (partsOf(o).length ? `<p class="hint">One of ${partsOf(o).length + 1} parts of this house. They move, turn and change colour together.</p><div class="btnrow"><button class="btn" data-act="splitpart">Separate this part</button></div>` : "") : "")
      + `<div style="height:10px"></div>` + outlineHTML(o)
      + (isPaved(o) ? `<p class="hint">Ground-level ${o.type === "driveway" ? "asphalt driveway" : "concrete sidewalk"}.
          Drag corners and use + to make bends, tapers or irregular shapes. It receives shade but does not act like a building.</p>` : "")
      + `<h4>Overall size</h4>`
      + numRow("Width", `data-fit="w" min="${dl(1, 1)}"`, b.w.toFixed(0))
      + numRow("Depth", `data-fit="h" min="${dl(1, 1)}"`, b.h.toFixed(0))
      + (o.type === "structure" ? sl("Height to peak","height",4,80,1,o.height) + houseSettingsHTML(o) : "")
      + (o.type === "deck" ? sl("Deck height","height",0,20,.5,(o.height ?? .5).toFixed(1))
          + `<div class="field"><span class="lab">Surface</span><span style="flex:1.4"><select data-key="surface">${
            Object.entries(SURFACES).map(([k,v])=>`<option value="${k}" ${k===deckSurface(o)?"selected":""}>${v}</option>`).join("")}</select></span></div>` : "")
      + field("Rotation","rot",`min="-180" max="180" step="1" value="${rnd(o.rot||0, 2)}"`,"°")
      + `<h4>Position</h4>` + field("Left–right","x",`step="1" value="${o.x}"`)
      + field("Up–down","y",`step="1" value="${o.y}"`)
      + nameRow
      + `<div class="clearbox">${clearanceHTML(o)}</div>`;
  }
  if(!design) html += footHTML(o);
  /* Redrawing the designer must not move the plant list under the pointer:
     keep the list's own scroll, and keep it where it sat on screen. */
  if(refresh && html === lastDesignHTML) return;      // nothing new to show
  lastDesignHTML = design ? html : "";
  const pal0 = design ? props.querySelector(".palette") : null, body = $("inspbody");
  const keep = pal0 ? {scroll:pal0.scrollTop, top:pal0.getBoundingClientRect().top, body:body.scrollTop} : null;
  /* a menu stepped through with the arrow keys keeps the keyboard */
  const menu = document.activeElement?.tagName === "SELECT" && props.contains(document.activeElement) ? document.activeElement : null;
  const at = menu && Object.entries(menu.dataset)[0];
  props.innerHTML = html;
  if(design) drawPalette();
  if(at && samePanel) [...props.querySelectorAll("select")].find(m=>m.dataset[at[0]] === at[1])?.focus({preventScroll:true});
  /* redrawing the same panel leaves it where it was scrolled to */
  if(samePanel) body.scrollTop = keepScroll;
  if(keep){
    const pal = props.querySelector(".palette");
    if(pal){
      pal.scrollTop = keep.scroll;
      body.scrollTop = keep.body;
      body.scrollTop += pal.getBoundingClientRect().top - keep.top;
    }
  }
  syncRanges(props);
}
/* drag the brass canopy line on the elevation */
let elevDrag = null;
props.addEventListener("pointerdown", e=>{
  const svg = e.target.closest(".elev svg");
  const o = selected();
  if(!svg || !o || o.type !== "tree") return;
  const r = svg.getBoundingClientRect(), k = +svg.dataset.k;
  const y = (e.clientY - r.top)/r.height*214;
  const cbY = 186 - crownBaseFt(o)*k;
  if(!e.target.closest(".cbh") && Math.abs(y - cbY) > 14) return;
  elevDrag = {id:e.pointerId, k, fig:svg.parentNode};
  svg.setPointerCapture(e.pointerId);
  e.preventDefault();
});
props.addEventListener("pointermove", e=>{
  if(!elevDrag || e.pointerId !== elevDrag.id) return;
  const o = selected(), svg = elevDrag.fig.querySelector("svg");
  if(!o || !svg) return;
  const r = svg.getBoundingClientRect();
  const y = (e.clientY - r.top)/r.height*214;
  const ft = clamp(Math.round((186 - y)/elevDrag.k*2)/2, 0, Math.max(1, o.height-1));
  if(ft === crownBaseFt(o)) return;
  o.crownBase = ft;
  svg.outerHTML = elevationSVG(o);
  elevDrag.fig.querySelector("svg").setPointerCapture(e.pointerId);
  props.querySelectorAll('input[data-key="crownBase"]').forEach(i=>{ i.value = ft; });
  syncRanges(props);
  queueRebuild(o); scheduleCompute();
});
const endElev = ()=>{ if(elevDrag){ elevDrag = null; drawPanel(); } };
props.addEventListener("pointerup", endElev);
props.addEventListener("pointercancel", endElev);
/* Turns a planted tree into library entry `p`. Its place, planting year and mulch stay. */
const ENTRY_KEYS = ["name", "look", "mine", "shape", "height", "spread", "crownBase", "evergreen", "density", "note", "leaf", "leaf2", "fall", "tint", "bloom", "fruit", "clump", "cv", "train"];
function becomeTree(o, p){
  const t = presetTree(p, o.id);
  for(const k of ENTRY_KEYS) if(t[k] === undefined) delete o[k]; else o[k] = t[k];
  if(p.rec) plantMyTree(p.rec);
}
function applyPreset(o, p, fromSelect = false){
  becomeTree(o, p);
  if(o.plantH) o.plantH = Math.min(o.plantH, p.h);
  /* Keep the inspector where it was, so you can step through species one
     after another without scrolling back down each time. */
  const scroll = $("inspbody").scrollTop;
  panelFor = null;
  rebuildObject(o); drawPanel(); drawList(); updateSelection(); scheduleCompute();
  $("inspbody").scrollTop = scroll;
  if(fromSelect) props.querySelector("select[data-preset]")?.focus({preventScroll:true});
}
const GEOKEYS = new Set(["height","spread","density","shape","evergreen","w","h","surface","crownBase","style","smooth","mulch","fill",
  "mulchRing","mulchDia","eave","roof","ridge","ridgeAt","siding","wallColor","trimColor","frameColor","roofColor","doorColor","garageColor"]);
props.addEventListener("input", e=>{
  const o = selected();
  if(!o) return;
  if(design && paletteInput(e.target)) return;
  if(e.target.hasAttribute("data-cust")){ customInput(e.target); return; }
  if(e.target.hasAttribute("data-edging")){ edgingInput(o, e.target); return; }
  if(e.target.hasAttribute("data-trainon")){
    if(e.target.checked) o.train = {mode:null, bend:.5, spread:.5, weep:.5, turn:0};
    else { if(o.train?.mode) setTraining(o, null); delete o.train; }
    panelFor = null; queueRebuild(o); updateSelection(); drawPanel(); drawList(); scheduleCompute();
    return;
  }
  const tk = e.target.dataset.trainkey;
  if(tk){
    const t = trainSpec(o), v = Math.min(parseFloat(e.target.value), +e.target.max);
    if(!t || !Number.isFinite(v)) return;
    t[tk] = tk === "turn" ? v : v/100;
    o.train = t;
    props.querySelectorAll(`input[data-trainkey="${tk}"]`).forEach(i=>{ if(i !== e.target) i.value = v; });
    syncRanges(props);
    queueRebuild(o); scheduleCompute();
    return;
  }
  if(e.target.hasAttribute("data-designtrees")){ designTrees = e.target.checked; applyDesignVisibility(); return; }
  if(e.target.hasAttribute("data-plantlabels")){
    S.plantLabels = e.target.checked; scheduleHist(); markDirty();
    return;
  }
  if(e.target.hasAttribute("data-preset")){
    const p = PRESETS[+e.target.value];
    if(p) applyPreset(o, p, true);
    return;
  }
  const gk = e.target.dataset.grow;
  if(gk && o.type === "tree"){
    /* Apply what's typed so far, but leave the box alone so typing isn't
       interrupted; the change event tidies the value afterwards. */
    const v = parseFloat(e.target.value);
    if(!isFinite(v)) return;
    if(gk === "planted"){
      if(!/^\d{4}$/.test(e.target.value.trim()) || v < 1900 || v > 2100) return;
      o.planted = v;
    } else if(gk === "plantH"){
      if(v <= 0) return;
      o.plantH = rnd(clamp(fromDl(v), .2, o.height), 2);
    } else if(gk === "plantW"){
      if(v <= 0) return;
      o.plantW = rnd(clamp(fromDl(v), .5, Math.max(1, o.spread)), 2);
    } else if(gk === "gr"){
      if(v <= 0) return;
      o.gr = rnd(clamp(v/(metric() ? 30.48 : 12), .05, 6), 3);
    }
    queueRebuild(o); updateSelection(); drawList(); scheduleCompute(); syncYears();
    const gl = props.querySelector(".growlive");
    if(gl) gl.innerHTML = growthLiveHTML(o);
    const gs = props.querySelector(".growedit > summary");
    if(gs) gs.innerHTML = growSumHTML(o);
    return;
  }
  const nd = e.target.dataset.node;
  if(nd && activeNode != null){
    const v = fromDl(parseFloat(e.target.value));
    if(!isFinite(v)) return;
    const w = worldPoly(o);
    w[activeNode][nd] = v;
    o.poly[activeNode] = localOf(o, w[activeNode].x, w[activeNode].y);
    if(o.type === "boundary") afterBoundaryChange(true);
    else { queueRebuild(o); scheduleCompute(); }
    drawList(); markDirty();
    return;
  }
  const fitLot = e.target.dataset.fitlot;
  if(fitLot){
    const v = Math.max(10, fromDl(parseFloat(e.target.value))||10), b = yardBounds();
    scalePolyTo(S.boundary, fitLot === "w" ? v : b.w, fitLot === "h" ? v : b.h);
    afterBoundaryChange(true); drawList(); syncLotFields();
    return;
  }
  const fit = e.target.dataset.fit;
  if(fit){
    const v = Math.max(1, fromDl(parseFloat(e.target.value))||1), b = bbox(o.poly);
    scalePolyTo(o.poly, fit === "w" ? v : b.w, fit === "h" ? v : b.h);
    queueRebuild(o); updateSelection(); drawList(); scheduleCompute();
    return;
  }
  const k = e.target.dataset.key;
  if(!k) return;
  const was = o[k];
  if(e.target.type === "checkbox") o[k] = e.target.checked;
  else if(e.target.type === "number" || e.target.type === "range"){
    const v = parseFloat(e.target.value);
    if(!Number.isFinite(v)) return;
    o[k] = e.target.dataset.pct ? Math.min(v, +e.target.max)/100 : e.target.dataset.len ? rnd(fromDl(v), 2) : v;
  }
  else o[k] = e.target.value;
  if(o.group){
    if(k === "x") carryParts(o, o.x - was, 0);
    else if(k === "y") carryParts(o, 0, o.y - was);
    else if(k === "rot") turnParts(o, o.rot - (was || 0));
    else if(HOUSE_LOOKS.has(k)) for(const x of partsOf(o)){ x[k] = o[k]; rebuildObject(x); }
  }
  if(k === "roof" || k === "ridge" || k === "mulchRing" || k === "mulch") panelFor = null;
  if(k === "mulchRing" && o.mulchRing && !o.mulchDia) o.mulchDia = 2;
  if(o.type === "structure"){ const pv = props.querySelector(".pitchv"); if(pv) pv.textContent = pitchText(o); }
  if(k === "style" && o.type === "fence"){ o.density = (FENCE_STYLES[o.style]||FENCE_STYLES.picket).dens; panelFor = null; }
  if(GEOKEYS.has(k)) queueRebuild(o); else placeObject(o);
  if(k === "height" && o.type === "tree" && Number.isFinite(o.crownBase)) o.crownBase = Math.min(o.crownBase, Math.max(1, o.height-1));
  updateSelection(); drawPanel(); drawList(); scheduleCompute();
});
props.addEventListener("click", e=>{
  const way = e.target.closest("button[data-train]");
  if(way){
    const o = selected();
    if(o && trainSpec(o) && (o.train.mode || "") !== way.dataset.train){
      setTraining(o, way.dataset.train || null);
      panelFor = null; queueRebuild(o); updateSelection(); drawPanel(); drawList(); scheduleCompute();
      props.querySelector(`button[data-train="${way.dataset.train}"]`)?.focus({preventScroll:true});
    }
    return;
  }
  const tile = e.target.closest("button[data-shape]");
  if(tile){
    const o = selected();
    if(o && o.type === "tree" && o.shape !== tile.dataset.shape){
      o.shape = tile.dataset.shape;
      queueRebuild(o); updateSelection(); drawPanel(); drawList(); scheduleCompute();
    }
    return;
  }
  if(design){
    const cu = e.target.closest("[data-custom]");
    if(cu){ customizePlant(cu.dataset.custom); return; }
    const st = e.target.closest("[data-stamp]");
    if(st){ setStamp(st.dataset.stamp === design.stamp ? null : st.dataset.stamp); return; }
    const pv = e.target.closest("[data-plantview]");
    if(pv){ setPlantView(pv.dataset.plantview); return; }
    if(paletteClick(e)) return;
  }
  const btn = e.target.closest("button[data-act]");
  if(!btn) return;
  const act = btn.dataset.act, o = selected();
  if(!o) return;
  if(act === "design"){ enterDesign(o); return; }
  if(act === "edithouse" && o.type === "structure"){ openHouseEditor(o); return; }
  if(act === "splitpart"){ delete o.group; panelFor = null; drawPanel(); scheduleHist(); return; }
  if(act === "plantlib"){ openLibrary("place", "plants"); return; }
  if(act === "enddesign"){ exitDesign(); return; }
  if(act === "custdone" && design){ design.edit = null; panelFor = null; drawPanel(); return; }
  if(act === "custdel" && design?.edit){ removeCustom(design.edit); return; }
  if(act === "delplant" && design?.sel != null){ removePlant(design.sel); return; }
  if(act === "clearplants" && isPlanting(o)){
    askUser("Clear this bed?", "This removes all "+o.plants.length+" plants from "+o.name+". The bed itself stays. Undo brings them back.",
      [{label:"Cancel"}, {label:"Clear bed", kind:"danger", run:()=>{
        o.plants = []; if(design) design.sel = null;
        rebuildObject(o); updatePlantRing(); scheduleCompute(); panelFor = null; drawPanel(); drawList();
      }}]);
    return;
  }
  if(act === "scaleboundary" && o.type === "boundary"){
    const edge = +$("boundary-scale-edge").value, lengthFeet = fromDl(+$("boundary-scale-feet").value);
    scaleBoundaryFromEdge(edge, lengthFeet);
    return;
  }
  if(act === "aligngrid" && o.type === "boundary"){
    alignGridToSide(+$("boundary-grid-edge").value,$("boundary-grid-axis").value); return;
  }
  if(act === "resetgrid" && o.type === "boundary"){ resetGridReference(); return; }
  if(act === "nodes"){
    if((S.locked || o.locked) && !nodeEdit){ lockedHint(!S.locked); return; }
    nodeEdit = !nodeEdit;
    if(!nodeEdit) activeNode = null;
    else { exitDesign(true); setView("vplan"); toast("Drag a dot to move it. Double-click a dot, or press Delete, to remove it. + adds one."); }
    panelFor = null; drawPanel(); markDirty();
  }
  if(act === "delnode" && activeNode != null) removeNode(activeNode);
  if(act === "del") removeSelected();
  if(act === "done"){ nodeEdit = false; activeNode = null; exitDesign(true); select(null); openSheet(false); markDirty(); }
  if(act === "byosave"){ openBuilder({tree:o}); return; }
  if(act === "byoedit"){ openBuilder({edit:o.mine, tree:o}); return; }
  if(act === "species") openLibrary("replace");
  if(act === "plant" && o.type === "tree"){
    o.planted = +todayISO().slice(0,4); o.plantH = defaultPlantH(o);
    panelFor = null; queueRebuild(o); drawPanel(); updateSelection(); drawList(); scheduleCompute(); syncYears();
    toast(`Planted in ${o.planted} at ${uL(o.plantH, 1)}. Change the year and size below.`);
    growOpen = true;
    panelFor = null; drawPanel();
    setTimeout(()=>props.querySelector('[data-grow="planted"]')?.focus({preventScroll:true}), 50);
  }
  if(act === "grdefault" && o.type === "tree"){
    delete o.gr;
    queueRebuild(o); updateSelection(); drawList(); scheduleCompute(); scheduleHist();
    const gb = props.querySelector(".growbox"); if(gb) gb.innerHTML = growthHTML(o);
  }
  if(act === "established" && o.type === "tree"){
    delete o.planted; delete o.plantH; delete o.plantW; delete o.gr;
    panelFor = null; queueRebuild(o); drawPanel(); updateSelection(); drawList(); scheduleCompute(); syncYears();
  }
  if(act === "dup"){
    const copy = JSON.parse(JSON.stringify(o));
    const offset = rot2(S.grid*2,S.grid*2,gridFrame().angle*DEG);
    copy.id = nid(); copy.x += offset.x; copy.y += offset.y;
    if(copy.plants) for(const pl of copy.plants) pl.id = nid();
    S.objects.push(copy); rebuildObject(copy); select(copy.id); scheduleCompute();
  }
});
props.addEventListener("toggle", e=>{
  if(e.target.classList?.contains("growedit")) growOpen = e.target.open;
}, true);
props.addEventListener("change", e=>{
  if(e.target.matches("input[data-edging]")){ const o = selected(); if(o) syncEdgingBoxes(o); syncRanges(props); return; }
  if(e.target.matches("input[type=number][data-pct],input[type=number][data-trainkey]") && +e.target.value > +e.target.max) e.target.value = e.target.max;
  const gk = e.target.dataset.grow;
  if(gk){
    /* tidy the finished value in place, so focus can move on to the next box */
    const o = selected();
    if(!o) return;
    e.target.value = gk === "planted" ? plantYear(o) : gk === "plantH" ? dl(o.plantH ?? defaultPlantH(o), 1)
      : gk === "plantW" ? dl(o.plantW ?? defaultPlantW(o), 1) : rateDl(treeGrowthRate(o));
    const gd = props.querySelector(".grow-def");
    if(gd) gd.innerHTML = growDefHTML(o);
    /* an unset width follows the height */
    const wi = props.querySelector('[data-grow="plantW"]');
    if(gk === "plantH" && wi && o.plantW == null) wi.value = dl(defaultPlantW(o), 1);
    const gs = props.querySelector(".growedit > summary");
    if(gs) gs.innerHTML = growSumHTML(o);
    scheduleHist();
    return;
  }
  if(!e.target.hasAttribute("data-boundary-label")) return;
  const k = +e.target.dataset.boundaryLabel;
  if(!S.boundary[k]) return;
  S.boundaryLabels[k] = e.target.value.trim().slice(0,80);
  scheduleHist();
  panelFor = "init"; drawPanel(); drawList(); markDirty();
});

/* ============================================================ yard slope ---
   An advanced option, off until its switch in the Lot panel is on. Shaping
   the slope is a mode, like a selection of its own (S.sel === SLOPE): the
   inspector holds the settings, level lines are drawn over the lawn, and
   each slope line and height pin has handles on the yard. Every handle has
   a dot, which moves it, and a label, which is pulled up or down to change
   the height. */
const slopeUI = {pick:null, adding:null, draw:null, down:null, drag:null};
const PULL = .04;                          // feet of height per pixel of drag
const slopeItem = (pick = slopeUI.pick)=>pick && S.slope[pick.kind === "line" ? "lines" : "pins"].find(i=>i.id === pick.id) || null;
const slopeId = ()=>1 + Math.max(0, ...S.slope.lines.map(l=>l.id), ...S.slope.pins.map(p=>p.id));
const hUnit = v=>uL(v, metric() ? 2 : 1);
const signed = v=>Math.abs(v) < .05 ? "level" : (v > 0 ? "+" : "−") + hUnit(Math.abs(v));
const lineLength = l=>Math.hypot(l.x1 - l.x0, l.y1 - l.y0);

/* Redraw the yard after the slope changed. While something is being dragged
   only the lawn and what shows its shape keep up; the rest follows. */
let landTimer = 0, landFrame = 0;
function landChanged(live){
  clearTimeout(landTimer);
  if(live){
    landTimer = setTimeout(()=>landChanged(false), 250);
    landFrame ||= requestAnimationFrame(()=>{
      landFrame = 0;
      if(!refreshTerrain() || !groundMesh) return;
      groundMesh.geometry.dispose(); groundMesh.geometry = TERR ? laidLawn() : flatPoly(S.boundary);
      buildEdgeLine(); buildContours();
      for(const o of S.objects){ const m = meshes.get(o.id); if(m) m.position.y = standHeight(o); }
      markShadows();
    });
    return;
  }
  cancelAnimationFrame(landFrame); landFrame = 0;
  buildGround(); buildFence(); syncEdging(); updateSelection();
  scheduleCompute(); syncSlopeUI(); markDirty();
}
/* level lines, so a gentle slope can be read at all */
let contourLines = null;
function buildContours(){
  contourLines = dropHelper(contourLines);
  if(!TERR || S.sel !== SLOPE) return;
  const range = TERR.max - TERR.min, step = range <= 1.5 ? .25 : range <= 4 ? .5 : range <= 9 ? 1 : 2;
  const c = contours(TERR, step, (x, y)=>pointInPoly(S.boundary, x, y)), pts = [];
  for(let i = 0; i < c.length; i += 3) pts.push(c[i], c[i + 2], c[i + 1]);
  if(!pts.length) return;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  contourLines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({color:0xfff3cf, transparent:true, opacity:.6, depthWrite:false}));
  contourLines.position.y = OVER + .05; contourLines.renderOrder = 3;
  contourLines.userData.step = step;
  helperGroup.add(contourLines);
}

function enterSlope(){
  if(obsMode) exitObserve();
  select(SLOPE); setTool("select");
  setNavCollapsed(true);
  if(activeView !== "v3d") setView("v3d");
  if(!isPhone()) return;
  openSheet(true);
  /* aim below the yard, so all of it shows above the sheet */
  const b = gridBounds(), c = gridToWorld({x:b.cx, y:b.cy}), span = Math.max(b.w, b.h);
  flyTo({tx:c.x, tz:c.y, ty:-span*.75, dist:span*3.1, el:46}, 600);
}
function slopePick(kind, id){
  slopeUI.pick = kind ? {kind, id} : null;
  drawPanel(); markDirty();
}
function slopeAdd(kind){
  if(kind && slopeFull(S.slope, kind)){ toast(kind === "line" ? "That's as many slope lines as a yard can have" : "That's as many pins as a yard can have"); return; }
  slopeUI.adding = kind; slopeUI.draw = null;
  if(kind){ slopeUI.pick = null; setTool("select"); if(isPhone()) openSheet(false); }
  canvas.style.cursor = kind ? "crosshair" : "default";
  drawPanel(); syncSlopeBar(); markDirty();
}
function removeSlopePick(){
  const it = slopeItem();
  if(!it) return;
  const list = slopeUI.pick.kind === "line" ? "lines" : "pins";
  S.slope[list] = S.slope[list].filter(i=>i !== it);
  slopeUI.pick = null;
  landChanged(); drawPanel();
}
/* a bar over the yard says what to do next while something is being added */
function syncSlopeBar(){
  let bar = $("slopebar");
  if(!bar){
    document.body.insertAdjacentHTML("beforeend", `<div id="slopebar" class="tipbar" hidden><span role="status"></span><button class="btn solid">Cancel</button></div>`);
    bar = $("slopebar");
    bar.querySelector("button").addEventListener("click", ()=>slopeAdd(null));
  }
  bar.hidden = !slopeUI.adding;
  bar.querySelector("span").textContent = slopeUI.adding === "pin" ? "Tap the yard where you know the height"
    : slopeUI.draw?.waiting ? "Now tap where the slope ends" : "Drag from where the slope starts to where it ends";
}
/* ---------- on the yard ---------- */
function slopePointerDown(e){
  const g = slopeUI.adding && e.button === 0 ? groundAt(e.clientX, e.clientY) : null;
  slopeUI.down = {x:e.clientX, y:e.clientY};
  if(g && slopeUI.adding === "line"){
    slopeUI.draw = {a:slopeUI.draw?.waiting ? slopeUI.draw.a : g, b:g};
    mode = "slopeline"; markDirty();
    return;
  }
  mode = activeView === "vplan" ? "pan" : "orbit";
  if(mode === "pan") panGrab = grabPan(e.clientX, e.clientY);
}
function slopePointerUp(e){
  const down = slopeUI.down;
  slopeUI.down = null;
  if(S.sel !== SLOPE || !down || e.type !== "pointerup") return;
  const tap = Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6, one = v=>+v.toFixed(1);
  if(mode === "slopeline" && slopeUI.draw){
    const {a, b} = slopeUI.draw;
    if(Math.hypot(b.x - a.x, b.y - a.y) < 4){ slopeUI.draw = {a, b:a, waiting:true}; syncSlopeBar(); markDirty(); return; }     // a tap: the next one is the far end
    const l = {id:slopeId(), x0:one(a.x), y0:one(a.y), x1:one(b.x), y1:one(b.y), rise:-2, curve:.5};
    S.slope.lines.push(l); slopeUI.adding = slopeUI.draw = null; slopeUI.pick = {kind:"line", id:l.id};
  } else if(slopeUI.adding === "pin" && tap){
    const g = groundAt(e.clientX, e.clientY);
    if(!g) return;
    /* a new pin holds the ground where it already is, until it is pulled */
    const p = {id:slopeId(), x:one(g.x), y:one(g.y), h:one(groundHeight(g.x, g.y)), reach:REACH.def};
    S.slope.pins.push(p); slopeUI.adding = null; slopeUI.pick = {kind:"pin", id:p.id};
  } else if(tap && !slopeUI.adding && slopeUI.pick){ slopePick(null); return; }
  else return;
  canvas.style.cursor = "default";
  syncSlopeBar(); landChanged(); drawPanel();
}
/* the handles: DOM over the canvas, so they stay big enough for a finger */
const slopeEdit = document.createElement("div");
slopeEdit.id = "slopeEdit";
slopeEdit.innerHTML = `<svg aria-hidden="true"></svg>`;
shapeEdit.after(slopeEdit);
let slopeHandles = [], slopeHandleKey = "";
function slopeHandleList(){
  const out = [];
  for(const l of S.slope.lines) out.push({kind:"line", id:l.id, end:0, label:false}, {kind:"line", id:l.id, end:1, label:true});
  for(const p of S.slope.pins) out.push({kind:"pin", id:p.id, label:true});
  return out;
}
const handleSpot = (h, it)=>h.kind === "pin" ? {x:it.x, y:it.y} : h.end ? {x:it.x1, y:it.y1} : {x:it.x0, y:it.y0};
function buildSlopeHandles(){
  slopeHandles.forEach(h=>{ h.dot.remove(); h.chip?.remove(); });
  slopeHandles = slopeHandleList();
  for(const h of slopeHandles){
    const name = h.kind === "pin" ? "Height pin" : h.end ? "End of slope line" : "Start of slope line";
    h.dot = document.createElement("button");
    h.dot.className = "sl-dot "+h.kind; h.dot.title = name+": drag to move"; h.dot.setAttribute("aria-label", h.dot.title);
    slopeEdit.append(h.dot);
    dragHandle(h, h.dot, (it, e, d)=>{
      const g = groundAt(e.clientX + d.ox, e.clientY + d.oy);
      if(!g) return;
      const x = +g.x.toFixed(1), y = +g.y.toFixed(1);
      if(h.kind === "pin"){ it.x = x; it.y = y; return; }
      const other = h.end ? {x:it.x0, y:it.y0} : {x:it.x1, y:it.y1};
      if(Math.hypot(x - other.x, y - other.y) < 4) return;
      if(h.end){ it.x1 = x; it.y1 = y; } else { it.x0 = x; it.y0 = y; }
    });
    if(!h.label) continue;
    const key = h.kind === "pin" ? "h" : "rise";
    h.chip = document.createElement("button");
    h.chip.className = "sl-chip";
    h.chip.innerHTML = `<i aria-hidden="true">↕</i><span></span>`;
    h.chip.title = "Pull up or down to change the height (or use the arrow keys)";
    slopeEdit.append(h.chip);
    dragHandle(h, h.chip, (it, e, d)=>{ it[key] = tidyHeight(d.from[key] + (d.y - e.clientY)*PULL); });
    h.chip.addEventListener("keydown", e=>{
      const it = slopeItem(h), by = {ArrowUp:1, ArrowDown:-1}[e.key];
      if(!it || !by) return;
      e.preventDefault(); e.stopPropagation();
      it[key] = tidyHeight(it[key] + by*(e.shiftKey ? 1 : .1));
      slopeUI.pick = {kind:h.kind, id:h.id};
      landChanged(true); drawPanel(); markDirty();
    });
  }
}
const tidyHeight = v=>rnd(clamp(v, -SLOPE_MAX, SLOPE_MAX), 1);
function dragHandle(h, el, move){
  let d = null;
  el.addEventListener("pointerdown", e=>{
    e.stopPropagation(); e.preventDefault();
    el.focus({preventScroll:true, focusVisible:false});
    const it = slopeItem(h);
    if(!it || (e.pointerType === "mouse" && e.button !== 0)) return;
    camAnim = null;
    el.setPointerCapture(e.pointerId);
    const r = el.getBoundingClientRect();
    d = {id:e.pointerId, y:e.clientY, x:e.clientX, from:{...it}, moved:false, ox:r.left + r.width/2 - e.clientX, oy:r.top + r.height/2 - e.clientY};
    slopeUI.pick = {kind:h.kind, id:h.id};
    drawPanel(); markDirty();
  });
  el.addEventListener("pointermove", e=>{
    const it = d && d.id === e.pointerId ? slopeItem(h) : null;
    if(!it) return;
    if(!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 3) return;
    d.moved = true;
    move(it, e, d);
    landChanged(true); syncSlopePanel(); markDirty();
  });
  const end = e=>{
    if(!d || d.id !== e.pointerId) return;
    const moved = d.moved; d = null;
    if(moved){ landChanged(); drawPanel(); }
    else if(isPhone() && e.type === "pointerup") openSheet(true);
  };
  el.addEventListener("pointerup", end);
  el.addEventListener("pointercancel", end);
}
function updateSlopeEditor(){
  const on = S.sel === SLOPE && S.slope.on && !obsMode;
  slopeEdit.classList.toggle("on", on);
  if(!on) return;
  const key = slopeHandleList().map(h=>h.kind + h.id + (h.end ?? "")).join();
  if(key !== slopeHandleKey){ slopeHandleKey = key; buildSlopeHandles(); }
  const at = (x, y, up = .2)=>project(x, groundHeight(x, y) + up, y), seen = p=>p.z < 1 && p.z > -1;
  let svg = "";
  const path = (a, b, cls)=>{
    const n = 24, pts = [];
    for(let i = 0; i <= n; i++){ const p = at(a.x + (b.x - a.x)*i/n, a.y + (b.y - a.y)*i/n); if(seen(p)) pts.push(p.x.toFixed(1)+","+p.y.toFixed(1)); }
    svg += `<polyline class="${cls}" points="${pts.join(" ")}"/>`;
  };
  const picked = h=>slopeUI.pick?.kind === h.kind && slopeUI.pick.id === h.id;
  for(const l of S.slope.lines) path({x:l.x0, y:l.y0}, {x:l.x1, y:l.y1}, picked({kind:"line", id:l.id}) ? "on" : "");
  if(slopeUI.draw){
    path(slopeUI.draw.a, slopeUI.draw.b, "new");
    const p = at(slopeUI.draw.a.x, slopeUI.draw.a.y);
    svg += `<circle cx="${p.x}" cy="${p.y}" r="7"/>`;
  }
  for(const h of slopeHandles){
    const it = slopeItem(h);
    if(!it) continue;
    const spot = handleSpot(h, it), p = at(spot.x, spot.y), vis = seen(p) ? "visible" : "hidden";
    h.dot.style.left = p.x+"px"; h.dot.style.top = p.y+"px"; h.dot.style.visibility = vis;
    h.dot.classList.toggle("on", !!picked(h));
    if(!h.chip) continue;
    h.chip.style.left = p.x+"px"; h.chip.style.top = (p.y - 40)+"px"; h.chip.style.visibility = vis;
    h.chip.classList.toggle("on", !!picked(h));
    const v = h.kind === "pin" ? it.h : it.rise, text = signed(v);
    h.chip.lastElementChild.textContent = text;
    h.chip.setAttribute("aria-label", (h.kind === "pin" ? "Height of pin: " : "Height at the end of the line: ") + text);
    if(vis === "visible") svg += `<line x1="${p.x}" y1="${p.y}" x2="${p.x}" y2="${p.y - 28}"/>`;
  }
  slopeEdit.firstElementChild.innerHTML = svg;
}
/* ---------- the panel ---------- */
const slopeSlider = (label, key, lo, hi, step, value, unit, ends)=>`<div class="sl"><div class="slh"><label>${label}</label>`
  + numBox(`data-slope="${key}" min="${lo}" max="${hi}" step="${step}" value="${value}" aria-label="${label}"`, unit) + `</div>`
  + `<input type="range" data-slope="${key}" min="${lo}" max="${hi}" step="${step}" value="${value}" aria-label="${label}">`
  + (ends ? `<div class="slends"><span>${ends[0]}</span><span>${ends[1]}</span></div>` : "") + `</div>`;
/* what each setting shows, and how a typed value goes back into the plan */
const SLOPE_KEYS = {
  rise:{get:l=>dl(Math.abs(l.rise), metric() ? 2 : 1), set:(l, v)=>{ l.rise = tidyHeight(Math.abs(fromDl(v)))*(slopeDown(l) ? -1 : 1); }},
  curve:{get:l=>Math.round(l.curve*100), set:(l, v)=>{ l.curve = clamp(v/100, 0, 1); }},
  h:{get:p=>dl(p.h, metric() ? 2 : 1), set:(p, v)=>{ p.h = rnd(clamp(fromDl(v), -SLOPE_MAX, SLOPE_MAX), 2); }},
  reach:{get:p=>dl(p.reach, metric() ? 1 : 0), set:(p, v)=>{ p.reach = clamp(fromDl(v), REACH.min, REACH.max); }}
};
/* a line set to zero remembers which way it was going */
const slopeDown = l=>l.rise < 0 || (l.rise === 0 && slopeUI.down0 !== false);
function slopeFacts(l){
  const L = lineLength(l), last = (lineShare(l, 1) - lineShare(l, .9))/.1, pct = v=>Math.abs(l.rise/L*v*100).toFixed(1)+"%";
  return l.curve < .03 ? `${uL(L)} long, an even ${pct(1)} grade.` : `${uL(L)} long. ${pct(1)} on average, ${pct(last)} by the end.`;
}
/* the land cut through along a line, or through a pin from front to back */
function slopeProfile(){
  const it = slopeItem();
  if(!it) return "";
  const pin = slopeUI.pick.kind === "pin", b = yardBounds();
  const a = pin ? {x:it.x, y:it.y} : {x:it.x0, y:it.y0}, L = pin ? 1 : lineLength(it), d = pin ? {x:0, y:-1} : {x:(it.x1 - it.x0)/L, y:(it.y1 - it.y0)/L};
  let t0 = Infinity, t1 = -Infinity;
  const far = Math.hypot(b.w, b.h);
  for(let t = -far; t <= far; t += 1) if(pointInPoly(S.boundary, a.x + d.x*t, a.y + d.y*t)){ t0 = Math.min(t0, t); t1 = Math.max(t1, t); }
  if(!(t1 - t0 > 2)) return "";
  const W = 300, H = 96, n = 90, hs = Array.from({length:n + 1}, (_, i)=>{ const t = t0 + (t1 - t0)*i/n; return groundHeight(a.x + d.x*t, a.y + d.y*t); });
  const hi = Math.max(0, ...hs), lo = Math.min(0, ...hs), flat = (W - 20)/(t1 - t0), k = Math.min(58/Math.max(.5, hi - lo), flat*8), X = t=>10 + (t - t0)*flat, Y = h=>22 + (58 - (hi - lo)*k)/2 + (hi - h)*k;
  const line = hs.map((h, i)=>(i ? "L" : "M") + X(t0 + (t1 - t0)*i/n).toFixed(1) + " " + Y(h).toFixed(1)).join("");
  const mark = (t, cls)=>t < t0 || t > t1 ? "" : `<circle class="${cls}" cx="${X(t).toFixed(1)}" cy="${Y(groundHeight(a.x + d.x*t, a.y + d.y*t)).toFixed(1)}" r="4"/>`;
  const times = k/flat;
  return `<figure class="slprof"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Side view of the ground">`
    + `<path class="soil" d="${line}L${W - 10} ${H}L10 ${H}Z"/><path class="level" d="M10 ${Y(0).toFixed(1)}H${W - 10}"/><path class="turf" d="${line}"/>${mark(0, "a")}${pin ? "" : mark(L, "b")}</svg>`
    + `<figcaption>Side view${times > 1.2 ? `, heights drawn ${Math.round(times)}× taller` : ""}. The dashed line is level.</figcaption></figure>`;
}
function drawSlopePanel(){
  const scroll = lastPanelId === SLOPE ? $("inspbody").scrollTop : 0;
  panelFor = SLOPE; lastPanelId = SLOPE;
  const {lines, pins} = S.slope, it = slopeItem(), kind = it && slopeUI.pick.kind, u = lu(), fine = metric() ? .05 : .1;
  if(!it) slopeUI.pick = null;
  const row = (k, i, n, text)=>`<button data-slopepick="${k}:${i.id}" aria-pressed="${kind === k && it === i}"><svg class="ic"><use href="#${k === "line" ? "i-slope" : "i-pin"}"/></svg>`
    + `<span class="tx"><span class="nm">${k === "line" ? "Slope line" : "Height pin"}${n > 1 || (k === "line" ? lines : pins).length > 1 ? " "+n : ""}</span><span class="mt">${text}</span></span></button>`;
  let html = `<div class="btnrow"><button class="btn${lines.length || pins.length ? "" : " accent"}" data-slopeact="line" aria-pressed="${slopeUI.adding === "line"}">Add slope line</button>`
    + `<button class="btn" data-slopeact="pin" aria-pressed="${slopeUI.adding === "pin"}">Add height pin</button></div>`;
  if(!lines.length && !pins.length) html += `<p class="hint">Start with a slope line: draw it the way the ground runs, from where the slope starts to where it ends, then set how far it falls or rises.</p>`
    + `<p class="hint">Use height pins for spots you've measured, or for a dip or a mound.</p>`;
  else html += `<div class="objlist sllist">` + lines.map((l, i)=>row("line", l, i + 1, `<span data-slopeout="line:${l.id}">${lineText(l)}</span>`)).join("")
    + pins.map((p, i)=>row("pin", p, i + 1, `<span data-slopeout="pin:${p.id}">${pinText(p)}</span>`)).join("") + `</div>`;
  if(kind === "line"){
    html += `<div class="slbox"><div class="seg tiny" role="group" aria-label="Which way the ground goes"><button data-slopeway="-1" aria-pressed="${slopeDown(it)}">Falls</button><button data-slopeway="1" aria-pressed="${!slopeDown(it)}">Rises</button></div>`
      + slopeSlider("How far, in all", "rise", 0, dl(10, 1), fine, SLOPE_KEYS.rise.get(it), u)
      + slopeSlider("Gets steeper", "curve", 0, 100, 5, SLOPE_KEYS.curve.get(it), "%", ["Even grade", "Starts gently"])
      + `<p class="hint" data-slopefacts>${slopeFacts(it)}</p></div>`;
  } else if(kind === "pin"){
    html += `<div class="slbox">` + slopeSlider("Height", "h", dl(-10, 1), dl(10, 1), fine, SLOPE_KEYS.h.get(it), u, ["Lower", "Higher"])
      + slopeSlider("Blends out over", "reach", dl(REACH.min, 1), dl(REACH.max, 1), metric() ? .5 : 1, SLOPE_KEYS.reach.get(it), u)
      + `<p class="hint">Heights are measured from where the yard is level. Pins whose blends meet are joined smoothly.</p></div>`;
  }
  if(it) html += `<div data-slopeprofile>${slopeProfile()}</div>`;
  if(TERR) html += `<p class="hint" data-slopelines>${contourText()}</p>`;
  html += `<div class="btnrow">${it ? `<button class="btn danger" data-slopeact="remove">Remove this ${kind === "line" ? "line" : "pin"}</button>` : ""}<button class="btn solid" data-slopeact="done">Done</button></div>`;
  props.innerHTML = html;
  $("inspbody").scrollTop = scroll;
  syncRanges(props);
}
const lineText = l=>Math.abs(l.rise) < .05 ? "Level" : `${l.rise < 0 ? "Falls" : "Rises"} ${hUnit(Math.abs(l.rise))} over ${uL(lineLength(l))}`;
const pinText = p=>Math.abs(p.h) < .05 ? "Level" : `${hUnit(Math.abs(p.h))} ${p.h < 0 ? "below" : "above"} level`;
const contourText = ()=>contourLines ? `Pale lines on the lawn are ${metric() ? dl(contourLines.userData.step, 2)+" m" : contourLines.userData.step+" ft"} of height apart. Buildings and patios stay level.` : "Buildings and patios stay level.";
/* keep the open panel true while a handle or a slider moves, without redrawing it */
function syncSlopePanel(){
  const it = slopeItem();
  if(!it || S.sel !== SLOPE) return;
  props.querySelectorAll("input[data-slope]").forEach(i=>{ if(document.activeElement !== i) i.value = SLOPE_KEYS[i.dataset.slope].get(it); });
  props.querySelectorAll("[data-slopeway]").forEach(b=>b.setAttribute("aria-pressed", (b.dataset.slopeway === "-1") === slopeDown(it)));
  const out = props.querySelector(`[data-slopeout="${slopeUI.pick.kind}:${it.id}"]`);
  if(out) out.textContent = slopeUI.pick.kind === "line" ? lineText(it) : pinText(it);
  const facts = props.querySelector("[data-slopefacts]");
  if(facts) facts.textContent = slopeFacts(it);
  /* once the land itself has caught up */
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    const pr = props.querySelector("[data-slopeprofile]"), ln = props.querySelector("[data-slopelines]");
    if(pr && slopeItem()) pr.innerHTML = slopeProfile();
    if(ln) ln.textContent = contourText();
  }));
  syncRanges(props);
}
props.addEventListener("input", e=>{
  const key = e.target.dataset.slope, it = key && slopeItem(), v = parseFloat(e.target.value);
  if(!it || !Number.isFinite(v)) return;
  SLOPE_KEYS[key].set(it, v);
  landChanged(true); syncSlopePanel(); markDirty();
});
props.addEventListener("click", e=>{
  const pick = e.target.closest("[data-slopepick]"), way = e.target.closest("[data-slopeway]"), act = e.target.closest("[data-slopeact]")?.dataset.slopeact;
  if(pick){ const [kind, id] = pick.dataset.slopepick.split(":"); slopeUI.adding = slopeUI.draw = null; syncSlopeBar(); slopePick(kind, +id); }
  else if(way){
    const l = slopeItem(), sign = +way.dataset.slopeway;
    if(!l) return;
    slopeUI.down0 = sign < 0;
    l.rise = Math.abs(l.rise)*sign || 0;
    landChanged(); drawPanel();
  }
  else if(act === "line" || act === "pin") slopeAdd(slopeUI.adding === act ? null : act);
  else if(act === "remove") removeSlopePick();
  else if(act === "done"){ select(null); openSheet(false); markDirty(); }
});
/* ---------- the switch, in the Lot panel ---------- */
function syncSlopeUI(){
  const {on, lines, pins} = S.slope, n = [lines.length && `${lines.length} slope line${lines.length > 1 ? "s" : ""}`, pins.length && `${pins.length} height pin${pins.length > 1 ? "s" : ""}`].filter(Boolean).join(" and ");
  $("slopeon").checked = on;
  $("slopeshape").parentElement.hidden = !on;
  $("slopehint").textContent = on ? (n ? `This yard has ${n}. Turn it off to see the yard level; your slope is kept.` : "Draw how the ground runs and the yard bends to match.")
    : n ? `Off, so the yard is drawn level. Your ${n} ${lines.length + pins.length > 1 ? "are" : "is"} kept.` : "For yards that aren't level. Shade and sun hours follow the slope.";
}

/* ============================================================ dock lists --- */
function drawList(){
  const el = document.getElementById("objlist");
  if(el){
    const rows = [`<button data-id="${BOUNDARY}" aria-pressed="${S.sel===BOUNDARY}">
        <svg class="ic"><use href="#i-line"/></svg>
        <span class="tx"><span class="nm">Property line</span>
        <span class="mt">${S.boundary.length} corners · ${uArea(polyArea(S.boundary))}</span></span></button>`];
    for(const o of S.objects){
      const nl = nearestLine(o);
      const near = `${nl.d.toFixed(0)}' to ${escapeHTML(nl.name)} line`;
      const st = o.type === "bed" ? bedStats.get(o.id) : null;
      const b = o.poly ? bbox(o.poly) : null;
      const gt = o.type === "tree" ? grown(o) : null;
      const mt = o.type === "tree" ? (o.planted && gt.progress < .98 ? `${uS(gt.height)} × ${uS(gt.spread)} now · ${uS(o.height)} mature` : `${uS(o.height)} × ${uS(o.spread)} · ${near}`)
        : o.type === "bed" ? `${o.w}' × ${o.h}' · ${st ? st.avg.toFixed(1)+" h sun" : near}`
        : o.type === "planting" ? `${uArea(polyArea(bedOutline(o)))} · ${o.plants.length} plant${o.plants.length === 1 ? "" : "s"}${bedStats.get(o.id) ? " · "+bedStats.get(o.id).avg.toFixed(1)+" h sun" : ""}`
        : o.type === "deck" ? `${uArea(polyArea(o.poly))} · ${uS(o.height ?? .5)} high · ${near}`
        : isPaved(o) ? `${uArea(polyArea(o.poly))} · ${o.poly.length} corners · ${near}`
        : o.type === "fence" ? `${uL(fenceLength(o))} · ${(FENCE_STYLES[o.style]||FENCE_STYLES.picket).label} · ${uS(o.height ?? 5)} high`
        : `${b.w.toFixed(0)}' × ${b.h.toFixed(0)}' · ${o.height}' to peak`;
      const ic = o.type === "tree" ? "i-tree" : o.type === "bed" ? "i-bed" : o.type === "planting" ? "i-planting"
               : o.type === "deck" ? "i-deck" : isPaved(o) ? "i-"+o.type : o.type === "fence" ? "i-fence" : "i-house";
      rows.push(`<button data-id="${o.id}" aria-pressed="${o.id===S.sel}">
        <svg class="ic"><use href="#${ic}"/></svg>
        <span class="tx"><span class="nm">${escapeHTML(o.name)}</span><span class="mt">${mt}</span></span></button>`);
    }
    el.innerHTML = rows.join("");
    $("objcount").textContent = S.objects.length || "";
  }
  syncLotFields();
  drawFenceEdges();
  syncProject();
}
function syncLotFields(){
  const set = (id,v)=>{ const n = document.getElementById(id); if(n) n.textContent = v; };
  set("bcount", S.boundary.length);
  set("barea", uArea(polyArea(S.boundary)));
  set("bperim", uL(polyPerimeter(S.boundary))+" perimeter");
  set("boundary-image-state", S.mapRef && !S.boundaryImage && !S.boundaryImageDraft
    ? `Traced on the map${S.mapRef.address ? " at " + S.mapRef.address : ""}. Use Find on a map again to adjust it.`
    : S.boundaryImageDraft
    ? "Unscaled image draft: saved with your plan. Import the same picture to resume and set a known length."
    : S.boundaryImage ? "Image-based outline. Names and measurements are saved with the plan; the image itself is not included." : "");
  const b = yardBounds();
  for(const [id,v] of [["yardw", b.w],["yardh", b.h]]){
    const n = document.getElementById(id);
    if(n && document.activeElement !== n) n.value = dl(v);
  }
}
function drawFenceEdges(){
  const host = document.getElementById("fenceedges");
  if(!host) return;
  const sides = ensureFenceSides();
  host.innerHTML = boundaryEdges().map(e=>{
    const {a, b} = fenceSpanOf(e), L = Math.round(e.len*10)/10;
    const partial = a > .05 || b < e.len-.05;
    return `<div class="edgeitem ${sides[e.i]?"on":""}">
    <label class="edgerow ${sides[e.i]?"on":""}" data-edge="${e.i}">
      <span class="w"><b>${escapeHTML(e.name)}</b> side · ${uL(e.len, 1)}${partial && sides[e.i] ? ` · <em>${uL(b-a, 1)} fenced</em>` : ""}</span>
      <input type="checkbox" class="sw" data-edge="${e.i}" ${sides[e.i]?"checked":""}>
    </label>
    ${sides[e.i] ? `<div class="edgespan" data-span="${e.i}">
      <span>Runs from</span>
      <span class="inp"><input type="number" data-spanend="a" min="0" max="${dl(L, 1)}" step="${dstep(1)}" value="${dl(a, 1)}" aria-label="${escapeHTML(e.name)} fence starts at, distance from its first corner"><i>${lu()}</i></span>
      <span>to</span>
      <span class="inp"><input type="number" data-spanend="b" min="0" max="${dl(L, 1)}" step="${dstep(1)}" value="${dl(b, 1)}" aria-label="${escapeHTML(e.name)} fence ends at, distance from its first corner"><i>${lu()}</i></span>
      <span>from the ${compassName(vecBearing(e.A.x-e.B.x, e.A.y-e.B.y))} end</span>
      ${partial ? `<button class="linkbtn" data-spanreset="${e.i}">Whole side</button>` : ""}
    </div>` : ""}
    </div>`;
  }).join("");
  drawLotPlan();
}
document.getElementById("objlist").addEventListener("click", e=>{
  const b = e.target.closest("button");
  if(!b) return;
  nodeEdit = false; activeNode = null;
  select(b.dataset.id === BOUNDARY ? BOUNDARY : +b.dataset.id);
});
document.getElementById("fenceedges").addEventListener("change", e=>{
  const span = e.target.closest("[data-span]");
  if(span){
    /* Part of a side: keep the two ends in order and on the side. */
    const i = +span.dataset.span, edge = boundaryEdges()[i];
    const cur = fenceSpanOf(edge);
    const v = fromDl(parseFloat(e.target.value));
    let a = cur.a, b = cur.b;
    if(Number.isFinite(v)){ if(e.target.dataset.spanend === "a") a = v; else b = v; }
    a = clamp(a, 0, edge.len); b = clamp(b, 0, edge.len);
    if(a > b) [a, b] = [b, a];
    ensureFenceSides();
    S.fence.spans[i] = a < .05 && b > edge.len-.05 ? null : {a, b};
  } else {
    const i = e.target.dataset.edge;
    if(i == null) return;
    ensureFenceSides()[+i] = e.target.checked;
  }
  buildFence(); scheduleCompute(); drawFenceEdges(); markDirty(); scheduleHist();
});
document.getElementById("fenceedges").addEventListener("click", e=>{
  const r = e.target.closest("[data-spanreset]");
  if(!r) return;
  ensureFenceSides(); S.fence.spans[+r.dataset.spanreset] = null;
  buildFence(); scheduleCompute(); drawFenceEdges(); markDirty(); scheduleHist();
});

/* ============================================================ controls ----- */
const $ = id => document.getElementById(id);
function toast(msg){
  const t = $("toast");
  t.textContent = msg; t.classList.add("show");
  clearTimeout(toast._t);
  toast._t = setTimeout(()=>t.classList.remove("show"), 2000);
}
function setTool(t){
  if(design && !["select","pan","measure"].includes(t)) exitDesign();
  tool = t;
  document.querySelectorAll("button[data-tool]").forEach(b=>
    b.setAttribute("aria-pressed", b.dataset.tool === t));
  $("addbtn").setAttribute("aria-pressed", !["select","pan","measure"].includes(t));
  if(t !== "measure"){ measure = {a:null,b:null,live:null}; drawMeasureLine(); }
  canvas.style.cursor = t === "pan" ? "grab" : t === "select" ? (design?.stamp ? "copy" : "default") : "crosshair";
}
document.querySelectorAll("button[data-tool]").forEach(b=>
  b.addEventListener("click", ()=>setTool(b.dataset.tool)));
$("vplan").addEventListener("click", ()=>setView("vplan"));
$("v3d").addEventListener("click", ()=>setView("v3d"));
$("veye").addEventListener("click", ()=>setView("veye"));
$("vfit").addEventListener("click", fitYard);
$("vfocus").addEventListener("click", focusSelection);

/* ---------- simple / schematic view ---------- */
function applySimpleChrome(){
  document.body.classList.toggle("simple", !!S.simple);
  $("vsimple").setAttribute("aria-pressed", !!S.simple);
  $("vsimple").title = S.simple ? "Back to the realistic view (G)" : "Simple schematic view (G)";
  if($("lySimple")) syncLayers();
  const cb = $("simpleview");
  if(cb) cb.checked = !!S.simple;
}
function setSimple(v){
  if(S.simple === !!v) return;
  S.simple = !!v;
  applySimpleChrome();
  buildGround();
  rebuildAll();
  updateSun(); refreshHeat();
  markDirty();
  scheduleHist();
  if(design){ panelFor = null; drawPanel(); }
  toast(S.simple ? "Simple view — tree canopy outlines and grid; no tree trunks or branches" : "Realistic view");
}
$("vsimple").addEventListener("click", ()=>setSimple(!S.simple));

/* ---------- photo mode: a path-traced still of the current view ---------- */
let photo = null, photoBusy = false;
async function enterPhoto(){
  if(photoBusy || photo?.active) return;
  if(activeView === "vplan"){ toast("Photo mode works from the 3D and eye-level views"); return; }
  if(S.simple){ toast("Switch off the schematic view for a photo"); return; }
  if(playing) $("playbtn").click();
  camAnim = null;
  photoBusy = true;
  document.body.classList.add("photo");
  $("photohud").hidden = false;
  $("photosave").disabled = true;
  $("photostatus").textContent = "Preparing the scene…";
  $("photobar").style.width = "0%";
  photo ??= new PhotoMode(renderer);
  updateSun();
  await new Promise(r=>setTimeout(r, 30));
  try{
    await photo.start(scene, camera, [helperGroup, sunPath.group], renderer.toneMappingExposure,
      p=>{ $("photobar").style.width = Math.round(p*60)+"%"; });
    $("photosave").disabled = false;
  }catch(err){
    console.error(err);
    toast("This browser couldn't start the path tracer");
    exitPhoto();
  }
  photoBusy = false;
}
function photoFrame(){
  const n = photo.render();
  const target = 256;
  $("photobar").style.width = (60 + 40*Math.min(1, n/target)).toFixed(1)+"%";
  $("photostatus").textContent = n < 4 ? "Tracing light…" : n < target ? `Refining · ${n} samples` : `Ready · ${n} samples`;
}
function exitPhoto(){
  photo?.stop();
  document.body.classList.remove("photo");
  $("photohud").hidden = true;
  markDirty();
}
$("vphoto").addEventListener("click", enterPhoto);
$("photodone").addEventListener("click", exitPhoto);
$("photosave").addEventListener("click", ()=>{
  if(!photo?.active) return;
  photo.render();
  /* read the frame back in the same task it was drawn, then offer it */
  const url = canvas.toDataURL("image/png");
  const bin = atob(url.split(",")[1]), bytes = new Uint8Array(bin.length);
  for(let i=0;i<bin.length;i++) bytes[i] = bin.charCodeAt(i);
  const name = (S.title || "yard").replace(/[^\w-]+/g, "-").toLowerCase() + "-" + S.date + ".png";
  offerFile(name, new Blob([bytes], {type:"image/png"})).then(r=>{ if(r === "saved") toast("Image saved"); });
});
$("simpleview").addEventListener("change", e=>setSimple(e.target.checked));

/* ---------- layout: sidebar and sun timeline ---------- */
const root = document.documentElement;
let arcW = 0;
function syncSunH(){
  if(arcSvg.clientWidth && Math.abs(arcSvg.clientWidth - arcW) > 2){ arcW = arcSvg.clientWidth; buildArc(); }
  const ph = $("projhead");
  root.style.setProperty("--projW", (ph && ph.offsetWidth ? ph.offsetWidth : -10) + "px");
  placeAddMenu();
  markDirty();
}
/* The rail's flyout: open on a tab, close with the same tab or the × */
function setNavCollapsed(min){
  $("dock").classList.toggle("min", min);
  document.body.classList.toggle("navmin", min);
  document.querySelectorAll("#tabs button[data-tab]").forEach(x=>{
    if(min) x.setAttribute("aria-pressed", "false");
    else x.setAttribute("aria-pressed", x.dataset.tab === currentTab);
  });
  syncSunH();
}
let currentTab = "prop";
const TAB_EYEBROW = {prop:"Property", site:"Site", objs:"Inventory", view:"Settings", file:"Plan"};
$("dockToggle").addEventListener("click", ()=>setNavCollapsed(true));
if(window.ResizeObserver){
  const ro = new ResizeObserver(syncSunH);
  for(const id of ["sunpanel","dockbar","dock","inspector","top","projhead"]) ro.observe($(id));
}
document.querySelectorAll("#sunpanel,#dock,#inspector,#top,#projhead").forEach(panel=>
  panel.addEventListener("transitionend", syncSunH));
window.addEventListener("resize", syncSunH);
$("sunToggle").addEventListener("click", e=>{ e.stopPropagation(); toggleSun(); });
$("sunhead").addEventListener("click", toggleSun);
function toggleSun(){
  const min = $("sunpanel").classList.toggle("min");
  $("sunToggle").title = min ? "Show the sun details" : "Hide the sun details";
  syncSunH();
}
/* the compass is a steering wheel */
(function(){
  const c = $("compass");
  let spin = null;
  const ang = e=>{
    const r = c.getBoundingClientRect();
    return Math.atan2(e.clientY - (r.top+r.height/2), e.clientX - (r.left+r.width/2))/DEG;
  };
  c.addEventListener("pointerdown", e=>{
    camAnim = null;
    c.setPointerCapture(e.pointerId);
    spin = {a0:ang(e), az:orbit.az};
    e.preventDefault();
  });
  c.addEventListener("pointermove", e=>{
    if(!spin) return;
    orbit.az = spin.az + (ang(e) - spin.a0);
    applyCamera();
  });
  const stop = ()=>{ spin = null; };
  c.addEventListener("pointerup", stop);
  c.addEventListener("pointercancel", stop);
  c.addEventListener("dblclick", ()=>{ flyTo({az:0}, 420); });
})();
function showTab(tab){
  const open = !$("dock").classList.contains("min");
  if(open && tab === currentTab){ setNavCollapsed(true); return; }
  currentTab = tab;
  document.querySelectorAll(".pane").forEach(p=>p.classList.toggle("on", p.dataset.pane === tab));
  $("dockeyebrow").textContent = TAB_EYEBROW[tab] || "";
  setNavCollapsed(false);
}
document.querySelectorAll("#tabs button[data-tab]").forEach(b=>b.addEventListener("click", ()=>showTab(b.dataset.tab)));
$("railPlants").addEventListener("click", ()=>openLibrary("place"));

/* ---------- Add to yard menu ---------- */
const addBtn = $("addbtn"), addMenu = $("addmenu");
function placeAddMenu(){
  if(addMenu.hidden) return;
  const r = addBtn.getBoundingClientRect();
  const w = addMenu.offsetWidth || 300;
  addMenu.style.left = clamp(r.left, 8, window.innerWidth - w - 8) + "px";
  if(window.innerWidth <= 1020){ addMenu.style.top = (r.bottom + 8) + "px"; }
  else addMenu.style.top = (r.bottom + 10) + "px";
}
function showAddMenu(on){
  addMenu.hidden = !on;
  addBtn.setAttribute("aria-expanded", on);
  if(on) placeAddMenu();
}
addBtn.addEventListener("click", e=>{ e.stopPropagation(); showAddMenu(addMenu.hidden); });
addMenu.addEventListener("click", e=>{
  const b = e.target.closest("button");
  if(!b) return;
  showAddMenu(false);
  if(b.hasAttribute("data-lib")) openLibrary("place", "trees");
  else if(b.hasAttribute("data-plantlib")) openLibrary("place", "plants");
  else toast("Click the yard to place the " + b.querySelector("b").textContent.toLowerCase());
});
document.addEventListener("pointerdown", e=>{
  if(!addMenu.hidden && !addMenu.contains(e.target) && e.target !== addBtn && !addBtn.contains(e.target)) showAddMenu(false);
});

/* ---------- map layers ---------- */
function syncLayers(){
  $("lyShadow").setAttribute("aria-pressed", !S.heat);
  $("lySun").setAttribute("aria-pressed", !!S.heat);
  $("lyGrid").setAttribute("aria-pressed", !!S.showGrid);
  $("lySimple").setAttribute("aria-pressed", !!S.simple);
  $("lyPlants").setAttribute("aria-pressed", plantMode() === "symbols");
  $("lyAerial").hidden = !S.mapRef;
  $("lyAerial").setAttribute("aria-pressed", !!S.aerial.on && !!S.mapRef);
}
function flipCheck(id, v){
  const c = $(id);
  if(c.checked === v) return;
  c.checked = v;
  c.dispatchEvent(new Event("change", {bubbles:true}));
}
$("lyShadow").addEventListener("click", ()=>{ flipCheck("heat", false); syncLayers(); });
$("lySun").addEventListener("click", ()=>{ flipCheck("heat", !S.heat); syncLayers(); });
$("lyGrid").addEventListener("click", ()=>{ flipCheck("showgrid", !S.showGrid); syncLayers(); });
$("lySimple").addEventListener("click", ()=>{ setSimple(!S.simple); syncLayers(); });
$("lyAerial").addEventListener("click", ()=>flipCheck("aerialon", !S.aerial.on));
$("aerialon").addEventListener("change", e=>{ S.aerial.on = e.target.checked; syncAerial(); scheduleHist(); });
$("aerialbright").addEventListener("input", e=>{ S.aerial.bright = +e.target.value; clearTimeout(aerialWait); aerialWait = setTimeout(refreshAerial, 90); scheduleHist(); });
$("aerialover").addEventListener("input", e=>{ S.aerial.over = +e.target.value; if(activeView !== "vplan") setView("vplan", true); layAerial(); scheduleHist(); });
let aerialWait = 0;
$("lyPlants").addEventListener("click", ()=>{
  setPlantView(plantMode() === "symbols" ? "plants" : "symbols");
  toast(plantMode() === "symbols" ? "Planting beds drawn as plan symbols" : "Planting beds drawn as plants");
});
for(const id of ["heat","showgrid","simpleview"]) $(id).addEventListener("change", ()=>syncLayers());

/* ---------- project card ---------- */
const saveKey = v=>{ const {sel, minutes, ...plan} = v; return JSON.stringify(plan); };
let savedKey = null, everSaved = false;
function markSaved(fromFile){ savedKey = saveKey(S); if(fromFile) everSaved = true; syncProject(); }
function syncProject(){
  const b = yardBounds();
  const where = S.place ? S.place.replace(/,\s*USA$/,"") : fmtCoord(S.lat,"N","S")+" "+fmtCoord(S.lon,"E","W");
  $("projsub").textContent = `${where} · ${dl(b.w)} × ${uL(b.h)} lot`;
  const nm = $("projname");
  if(document.activeElement !== nm) nm.value = S.title || "Backyard";
  nm.style.setProperty("--nameW", Math.max(5, nm.value.length + 1) + "ch");
  const clean = savedKey === saveKey(S), st = $("projstatus");
  const saveTo = plan?.handle ? plan.handle.name : "this browser";
  let text, title;
  if(!plan){
    text = clean ? (everSaved ? "Copy downloaded" : "Sample yard · Save") : "Not saved · Save";
    title = "Name this plan and choose saveTo it's kept";
  } else if(fileState === "needs-permission"){
    text = "Reconnect file"; title = `Click to let the page write to ${saveTo} again`;
  } else if(fileState === "error"){
    text = "File save failed"; title = `Couldn't write ${saveTo}. Click to try again, or use Download a copy.`;
  } else if(clean){
    text = lastSaved ? `Saved ${clock(lastSaved)}` : "Saved"; title = `Saved to ${saveTo}. Autosaves every 10 minutes.`;
  } else {
    text = `Autosave ${clock(nextAutosave)}`; title = `Unsaved changes. Saves to ${saveTo} at ${clock(nextAutosave)}; click to save now.`;
  }
  st.classList.toggle("saved", !!plan && clean && fileState === "ok");
  st.classList.toggle("warn", !!plan && fileState !== "ok");
  st.querySelector("span").textContent = text;
  st.title = title;
  const pw = $("planwhere");
  if(pw) pw.innerHTML = plan
    ? `<b>${escapeHTML(S.title || "Backyard")}</b><span>${plan.handle ? `Saving to <em>${escapeHTML(plan.handle.name)}</em> on this computer` : "Saving in this browser"} · ${lastSaved ? "last saved " + clock(lastSaved) : "not saved yet"}. Autosaves every 10 minutes.</span>`
    : `<b>Not saved</b><span>The sample yard isn't kept anywhere. Use <em>Save as…</em> to name it, or <em>New plan</em> to start your own.</span>`;
}
$("projname").addEventListener("input", e=>{
  S.title = e.target.value.trim().slice(0,40) || "Backyard";
  e.target.style.setProperty("--nameW", Math.max(5, e.target.value.length + 1) + "ch");
  scheduleHist(); syncSunH();
});
$("projname").addEventListener("keydown", e=>{ if(e.key === "Enter") e.target.blur(); e.stopPropagation(); });
$("projstatus").addEventListener("click", ()=>$("savenowbtn").click());

/* ---------- species library ---------- */
let libMode = "place", pendingPreset = null;
const lib = {q:"", zone:"auto"};
function libZone(){ return lib.zone === "auto" ? placeZone() : +lib.zone; }
const LIB_TALLEST = Math.max(62, ...PRESETS.map(p=>p.h + 2));
let libKind = "trees";
function openLibrary(mode, kind){
  libMode = mode;
  if(kind) libKind = kind;
  if(mode === "replace") libKind = "trees";
  showAddMenu(false);
  const o = selected(), plants = libKind === "plants";
  $("libkind").hidden = mode === "replace";
  $("libkind").querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed", b.dataset.kind === libKind));
  $("libmain").classList.remove("filtering");
  $("libsearch").value = plants ? plib.q : lib.q;
  $("libsearch").placeholder = plants ? "Search plants" : "Search species or cultivar";
  $("libtitle").textContent = plants ? "Choose a plant" : mode === "replace" ? "Change species" : "Choose a tree";
  $("libsubtitle").textContent = plants
    ? "Perennials, grasses, groundcovers and shrubs for planting beds, each shown in bloom."
    : "Hardy trees for cold-winter yards, drawn to the same scale so you can compare their size at maturity.";
  $("libnote").innerHTML = mode === "replace" && o
    ? `<span>Replacing <b>${escapeHTML(o.name)}</b>. It keeps its place in the yard; size and shape change to the new species.</span>`
    : `<span>Pick a tree, then click the yard where it goes. Esc cancels.</span>`;
  $("library").hidden = false;
  $("libfilterlist").innerHTML = filtersHTML(libKind);
  drawLibrary();
  /* Reopen where you left off, so changing species can step along the list. */
  $("libgrid").scrollTop = libScroll[libKind];
  setTimeout(()=>{ if(!look) $("libsearch").focus({preventScroll:true}); }, 30);
}
const libScroll = {trees:0, plants:0};
function closeLibrary(){
  libScroll[libKind] = $("libgrid").scrollTop; $("library").hidden = true; stopPictures(); libNaming = null;
  if(design) drawPalette();     // it shares the library's folder, filters and favorites
}
/* A tree's outline filling a small square, for icons and folders, where size is given in words. */
function libIcon(p){
  const sh = SHAPES[p.s] || SHAPES.round, k = Math.min(54/p.h, 56/p.w), top = 60 - p.h*k;
  const cb = 60 - (p.cb ?? (Number.isFinite(sh.baseFt) ? sh.baseFt : p.h*sh.base))*k;
  const col = new THREE.Color(p.leaf ?? 0x46702c), line = "#"+col.clone().lerp(new THREE.Color(0xC9D8B8), .5).getHexString();
  return `<svg viewBox="0 0 64 64" aria-hidden="true"><line x1="32" y1="${cb.toFixed(1)}" x2="32" y2="60" stroke="#8A7560" stroke-width="2"/>
    <path d="${crownPath(sh.r, 32, top, cb, p.w/2*k, 20)}" fill="#${col.getHexString()}" fill-opacity=".55" stroke="${line}"/></svg>`;
}
function libSilhouette(p, {W = 280, H = 96, k = 84/LIB_TALLEST, person = .62} = {}){
  const sh = SHAPES[p.s] || SHAPES.round, g = H - 2, cx = W/2;
  k = Math.min(k, (H - 6)/p.h, W/p.w);      // one of the person's own can outgrow the shared scale
  const top = g - p.h*k, cbFt = p.cb ?? (Number.isFinite(sh.baseFt) ? sh.baseFt : p.h*sh.base), cb = g - cbFt*k, half = p.w/2*k;
  const col = new THREE.Color(p.leaf ?? 0x46702c);
  const hex = "#"+col.getHexString(), line = "#"+col.clone().lerp(new THREE.Color(0xC9D8B8), .5).getHexString();
  const bloom = p.bloom ? "#"+new THREE.Color(p.bloom[1]).getHexString() : null;
  let dots = "";
  if(bloom){
    for(let i=0;i<14;i++){
      const u = .15 + .7*((i*.618)%1), yy = cb - (cb-top)*u, w = half*sh.r(u)*.8;
      const xx = cx + (((i*.37)%1)*2-1)*w;
      dots += `<circle cx="${xx.toFixed(1)}" cy="${yy.toFixed(1)}" r="1.6" fill="${bloom}"/>`;
    }
  }
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
    <line x1="0" y1="${g}" x2="${W}" y2="${g}" stroke="#2C3631"/>
    <path d="${crownPath(sh.r, cx, top, cb, half, 24)}" fill="${hex}" fill-opacity=".45" stroke="${line}" stroke-width="1.1"/>
    ${dots}
    <line x1="${cx}" y1="${cb.toFixed(1)}" x2="${cx}" y2="${g}" stroke="#8A7560" stroke-width="2.4"/>
    <g transform="translate(${W - 4 - 6*person - (W === 280 ? 36 : 0)} ${g - 19*person}) scale(${person})" fill="rgba(236,231,218,.4)">${PERSON}</g>
  </svg>`;
}
function treeFound(p){
  if(!lib.q) return true;
  const hay = (p.n+" "+(p.sci||"")+" "+p.gn+" "+(p.note||"")+(SESTER.has(p.cv) ? " sester farms" : "")+(ISELI.has(p.cv) ? " iseli nursery" : "")+(KINGDOM.has(p.cv) ? " conifer kingdom" : "")+(COMMON.has(p.cv) ? " garden center" : "")).toLowerCase();
  return lib.q.split(/\s+/).every(w=>hay.includes(w));
}
/* the yard's trees by name, and whether a preset is the one being replaced */
function treeContext(){
  const here = new Map(), cur = selected();
  for(const o of S.objects) if(o.type === "tree") here.set(keyOfTree(o), (here.get(keyOfTree(o))||0) + 1);
  return {here, zone:libZone(), cur:libMode === "replace" && cur ? keyOfTree(cur) : null};
}
const tooCold = (p, c)=>!!(c.zone && p.z && (c.zone < p.z[0] || c.zone > p.z[1]));
function pickButton(p, c){
  const k = treeKey(p), i = escapeHTML(k);
  if(libMode === "replace") return c.cur === k ? `<button class="btn" disabled>Current</button>` : `<button class="btn" data-pick="${i}">Use this</button>`;
  return `<button class="btn" data-pick="${i}">${c.here.get(k) ? "Add another" : "Place"}</button>`;
}
const editButton = p=>p.k ? `<button class="btn ghost" data-byoedit="${p.k}">Edit</button>` : "";
function treeCard(p, c){
  const k = treeKey(p), isCur = c.cur === k, count = c.here.get(k) || 0, cold = tooCold(p, c);
  return `<article class="lcard${isCur ? " cur" : ""}${cold ? " cold" : ""}">${lookable(k, picBox(p, libSilhouette(p)))}${marksHTML("trees", k)}
    <div class="nm"><h4>${escapeHTML(p.n)}</h4><span class="tg${count ? " here" : ""}">${count ? (count > 1 ? count+" in your yard" : "In your yard") : ""}</span></div>
    <div class="la">${escapeHTML(p.sci || "")}</div>
    <div class="ft"><div class="mt"><span>${dl(p.h)} × ${uL(p.w)}</span><span class="sh">${shadeClass(p.d)}</span>${p.bloom ? `<span class="bl">Blooms</span>` : ""}${p.z ? `<span class="zn" title="${cold ? "Not hardy in zone "+c.zone : "USDA hardiness zones"}">Zones ${p.z[0]}–${p.z[1]}</span>` : ""}</div>
      ${editButton(p)}${pickButton(p, c)}</div>
  </article>`;
}
/* a tree's stored picture where real pictures are on, else its outline */
const picBox = (p, art)=>{
  if(p.k && prefs.treePics) return `<div class="pic real"><img src="${NO_PICTURE}" data-mytree="${p.k}" alt=""></div>`;
  const real = prefs.treePics && TREE_PICTURES[p.n];
  return `<div class="pic${real ? " real" : ""}">${real ? `<img src="data:image/webp;base64,${real}" alt="" loading="lazy" decoding="async">` : art}</div>`;
};
const libTile = (kind, key, attrs, pic, name, size, count, cls = "", extra = "")=>`<div class="ltilew"><button class="ltile${cls}" ${attrs} title="${escapeHTML(name)}, ${size}">${pic}<span class="tx"><b>${escapeHTML(name)}</b><i>${size}</i></span>${extra}${count ? `<span class="tg here" title="In your yard">${count}</span>` : ""}</button>${marksHTML(kind, key, true)}</div>`;
/* the small buttons on every plant: favorite, compare and, where its picture isn't a button, quick look */
function marksHTML(kind, key, look){
  const k = escapeHTML(key), fav = shelf[kind].fav.includes(key), cmp = comparing[kind].includes(key);
  return `<span class="marks"><button data-fav="${k}" aria-pressed="${fav}" title="Favorite"><svg class="ic"><use href="#i-star"/></svg></button><button data-cmp="${k}" aria-pressed="${cmp}" title="Compare"><svg class="ic"><use href="#i-compare"/></svg></button>${look ? `<button data-look="${k}" title="Quick look"><svg class="ic"><use href="#i-eye"/></svg></button>` : ""}</span>`;
}
const lookable = (key, pic)=>`<button class="lookpic" data-look="${escapeHTML(key)}" title="Quick look">${pic}</button>`;
const TREE_COLUMNS = [
  {k:"name", label:"Name", by:p=>p.n},
  {k:"h", label:"Height", by:p=>p.h, html:p=>uL(p.h), num:true},
  {k:"w", label:"Spread", by:p=>p.w, html:p=>uL(p.w), num:true},
  {k:"gr", label:"Growth a year", by:p=>p.gr ?? growthRate(speciesFor(presetTree(p, 1))), html:(p, c, v)=>metric() ? Math.round(v*30.48)+" cm" : Math.round(v*12)+" in", num:true},
  {k:"shade", label:"Shade", by:p=>p.d, html:p=>shadeClass(p.d)},
  {k:"zone", label:"Zones", by:p=>p.z ? p.z[0]*100 + p.z[1] : null, html:(p, c)=>p.z ? `<span class="${tooCold(p, c) ? "wr" : ""}"${tooCold(p, c) ? ` title="Not hardy in zone ${c.zone}"` : ""}>${p.z[0]}–${p.z[1]}</span>` : "–"},
  {k:"bloom", label:"Flowers", by:p=>p.bloom ? bloomDays(p)?.from ?? null : null, html:(p, c, v)=>v == null ? "–" : monthOf(v)}
];
const monthOf = day=>new Date(day*86400000).toLocaleDateString("en-US", {month:"long", timeZone:"UTC"});

/* ---------- browsing: folders, view sizes, details ----------
   Both libraries share one browser. Each kind says what it holds and how to
   draw one plant as a card, a tile or a row; the folders are filed in
   plantFolders.js. */
/* an empty picture, until the real one is drawn */
const NO_PICTURE = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";
const SIZE_NAMES = ["List", "Small icons", "Compact cards", "Large cards", "Extra large cards"];
const libPlace = {trees:{at:"trees", sort:null}, plants:{at:"plants", sort:null}};
const LIB_KINDS = {
  trees:{
    one:"tree", many:"trees", sorts:[["name:1","Name, A to Z"],["h:1","Shortest first"],["h:-1","Tallest first"],["w:1","Narrowest first"],["w:-1","Widest first"],["bloom:1","First to flower"],["gr:-1","Fastest growing"],["gr:1","Slowest growing"]], get root(){ return treeRoot(); }, key:treeKey, find:k=>findTree(k), found:treeFound, query:()=>lib.q,
    sync:()=>{}, context:treeContext, columns:TREE_COLUMNS, card:treeCard, button:(p, c)=>editButton(p) + pickButton(p, c),
    icon:p=>picBox(p, libIcon(p)),
    tile:(p, c)=>libTile("trees", treeKey(p), c.cur === treeKey(p) ? "disabled" : `data-pick="${escapeHTML(treeKey(p))}"`, picBox(p, libIcon(p)), p.n, `${dl(p.h)} × ${uL(p.w)}`, c.here.get(treeKey(p)), (tooCold(p, c) ? " cold" : "") + (c.cur === treeKey(p) ? " cur" : "")),
    cls:(p, c)=>c.cur === treeKey(p) ? "cur" : "", name:p=>p.n, sub:p=>p.sci
  },
  plants:{
    one:"plant", many:"plants", sorts:[["name:1","Name, A to Z"],["h:1","Shortest first"],["h:-1","Tallest first"],["w:1","Narrowest first"],["w:-1","Widest first"],["bloom:1","First to flower"]], get root(){ return plantRoot(); }, key:p=>p.k, find:k=>{ const p = plantByKey(k); return p.k === k ? p : null; }, found:p=>plantFound(p), query:()=>plib.q,
    sync:()=>syncPlantNote(), context:()=>plantContext(), get columns(){ return PLANT_COLUMNS; }, card:(p, c)=>plantLibCard(p, c), button:(p, c)=>plantButton(p, c),
    icon:p=>`<div class="pic"><img src="${NO_PICTURE}" data-thumb="${escapeHTML(p.k)}" alt=""></div>`,
    tile:(p, c)=>libTile("plants", p.k, `data-plant="${escapeHTML(p.k)}"`, LIB_KINDS.plants.icon(p), p.n, `${fmtFt(p.h)} × ${fmtFt(p.w)}`, c.here.get(p.k)),
    cls:()=>"", name:p=>p.n, sub:p=>p.sci
  }
};
/* the trees' folders, with the person's own first when there are any */
const TREE_ROOT = treeFolders(PRESETS);
function treeRoot(){
  const own = myTrees();
  return own.length ? {...TREE_ROOT, items:[...own, ...PRESETS], kids:[{id:"trees/own", label:"My trees", items:own, kids:[]}, ...TREE_ROOT.kids]} : TREE_ROOT;
}
/* the bed plants' folders, with the person's own varieties first when there are any */
const PLANT_ROOT = bedFolders(PLANTS);
function plantRoot(){
  const own = customPlants();
  return own.length ? {...PLANT_ROOT, items:[...own, ...PLANTS], kids:[{id:"plants/own", label:"My varieties", items:own, kids:[]}, ...PLANT_ROOT.kids]} : PLANT_ROOT;
}
/* ---------- favorites, recently used and the person's own folders ---------- */
const shelf = cleanShelf(prefs.shelf), comparing = {trees:[], plants:[]};
function saveShelf(){ prefs.shelf = shelf; savePrefs(); }
function plantUsed(kind, key){ usedNow(shelf[kind], key); saveShelf(); }
const shelfOf = (kind, c)=>shelfFolders(shelf[kind], LIB_KINDS[kind].find, [...c.here.keys()]);
/* the folders from the top down to where this library stands */
function pathOf(kind, root, mine){
  const at = libPlace[kind].at;
  return at.startsWith("mine/") ? [root, mine.find(f=>f.id === at)].filter(Boolean) : trail(root, at);
}
/* the shelf as it stands above the other folders; `live` leaves only what the filters let through */
const BUILD_TILE = `<button class="lfolder add" data-byonew><svg class="ic"><use href="#i-tree"/></svg><span class="tx"><b>Build your own tree</b><i>For one that isn't listed</i></span></button>`;
let libNaming = null;       // "new", or the id of the folder being renamed
function shelfHTML(K, mine, live){
  return mine.map(f=>{ const n = live(f).length; return `<button class="lfolder mine${n ? "" : " none"}" data-folder="${f.id}"><svg class="ic"><use href="#i-${f.icon}"/></svg><span class="tx"><b>${escapeHTML(f.label)}</b><i>${n} ${n === 1 ? K.one : K.many}</i></span></button>`; }).join("")
    + (libNaming === "new" ? nameForm("", "Add") : `<button class="lfolder add" data-newfolder><svg class="ic"><use href="#i-plus"/></svg><span class="tx"><b>New folder</b></span></button>`) + (K === LIB_KINDS.trees ? BUILD_TILE : "");
}
const nameForm = (label, go)=>`<form class="nameform" data-nameform><input type="text" maxlength="32" value="${escapeHTML(label)}" placeholder="Folder name" aria-label="Folder name"><button class="btn">${go}</button></form>`;
const SHELF_EMPTY = {"mine/fav":"No favorites yet. Use the star on any plant to keep it here.", "mine/recent":"Nothing yet. What you plant shows up here, latest first.", "mine/yard":"None in your yard yet."};
/* a folder with nothing in it, told apart from one the filters have emptied */
const emptyText = (K, folder)=>folder.items.length || !folder.id.startsWith("mine/") ? `No ${K.many} here match.` : SHELF_EMPTY[folder.id] || "This folder is empty. Open a plant's quick look and choose the folder there.";
/* view size, 0 (list) to 4; older saves hold "large" or "compact" */
function libSizeNow(){ const v = prefs.libSize; return v === "compact" ? 2 : Number.isInteger(v) ? clamp(v, 0, 4) : 3; }
const COLOURS = [["red","Red",0xC8202A],["orange","Orange",0xE87A1C],["yellow","Yellow",0xF2C230],["pink","Pink",0xE88AB0],
                 ["purple","Purple",0x7A4AB0],["blue","Blue",0x5A63C8],["white","White",0xF4F2EC],["green","Green",0xB8D86A]];
/* ---------- filters: one panel for both libraries ----------
   Within a group any choice will do; between groups all must hold. Every
   choice shows how many plants of the open folder it would leave. */
const RANGE_STOPS = {trees:[0, 1, 2, 3, 4, 6, 8, 10, 15, 20, 25, 30, 40, 50, 60], plants:[0, .5, 1, 1.5, 2, 3, 4, 5, 6, 8, 10, 15]};
const FILTER_MONTHS = [3, 4, 5, 6, 7, 8, 9, 10];
const FILTER_GROUPS = {
  trees:[{k:"shade", label:"Shade it casts", opts:[["Dappled", "Dappled"], ["Moderate", "Moderate"], ["Dense", "Dense"]], of:p=>[shadeClass(p.d)]}],
  plants:[{k:"sun", label:"Grows in", opts:[["full", "Full sun"], ["part", "Part sun"], ["shade", "Shade"]], of:p=>p.sun}]
};
for(const kind of ["trees", "plants"]){
  const tree = kind === "trees";
  FILTER_GROUPS[kind].push(
    {k:"leaf", label:"Leaf color", opts:LEAF_COLORS, of:p=>[leafColor(tree ? p.leaf : p.foliage)]},
    {k:"flower", label:"Flower color", opts:COLOURS, of:p=>tree ? (p.bloom ? [colourFamily(p.bloom[1])] : []) : plantColours(p)},
    {k:"month", label:"In flower", opts:FILTER_MONTHS.map(m=>[String(m), MONTH_NAMES[m-1].slice(0, 3)]),
      of:p=>{ const d = !p.bloom ? null : tree ? bloomDays(p) : {from:mdDay(p.bloom.from), to:mdDay(p.bloom.to)}; return d ? monthsOf(d.from, d.to) : []; }},
    {k:"form", label:"Shape", opts:tree ? TREE_FORMS : BED_FORMS, of:p=>[tree ? treeForm(p, trainings(presetTree(p, 1))) : bedForm(p)]},
    {k:"winter", label:"In winter", opts:[["ever", "Evergreen"], ["bare", tree ? "Drops its leaves" : "Bare or cut back"]], of:p=>[(tree ? p.ev : p.winter === "evergreen") ? "ever" : "bare"]});
}
const noFilters = kind=>({fits:false, range:{h:[0, RANGE_STOPS[kind].length - 1], w:[0, RANGE_STOPS[kind].length - 1]}, sets:Object.fromEntries(FILTER_GROUPS[kind].map(g=>[g.k, new Set()]))});
const libFilters = {trees:noFilters("trees"), plants:noFilters("plants")};
/* Does a plant suit the yard's zone and, for a bed plant, the sun its bed gets? A tree has no spot yet, so only the zone counts. */
function fitsSpot(p, c){
  const z = p.z || p.zone;
  return !(c.zone && z && (c.zone < z[0] || c.zone > z[1])) && !(c.cls && p.sun && !p.sun.includes(c.cls));
}
function runFilters(kind, K, folder, c){
  const F = libFilters[kind], groups = FILTER_GROUPS[kind], stops = RANGE_STOPS[kind], last = stops.length - 1;
  const shown = new Set(), counts = Object.fromEntries(groups.map(g=>[g.k, {}])), here = new Set(folder.items);
  const inRange = (v, [lo, hi])=>v >= stops[lo] && (hi === last || v <= stops[hi]);
  for(const p of K.root.items){
    if(!K.found(p) || !inRange(p.h, F.range.h) || !inRange(p.w, F.range.w) || (F.fits && !fitsSpot(p, c))) continue;
    const has = groups.map(g=>g.of(p)), missed = groups.filter((g, i)=>F.sets[g.k].size && !has[i].some(v=>F.sets[g.k].has(v)));
    if(!missed.length) shown.add(p);
    /* a group's own choices don't shrink its counts */
    if(here.has(p)) groups.forEach((g, i)=>{ if(!missed.length || (missed.length === 1 && missed[0] === g)) for(const v of has[i]) counts[g.k][v] = (counts[g.k][v] || 0) + 1; });
  }
  const ranged = Object.values(F.range).filter(([lo, hi])=>lo > 0 || hi < last).length;
  return {shown, counts, active:(F.fits ? 1 : 0) + ranged + groups.reduce((t, g)=>t + F.sets[g.k].size, 0)};
}
function rangeText(kind, [lo, hi]){
  const stops = RANGE_STOPS[kind], top = hi === stops.length - 1;
  return top ? (lo ? `${uL(stops[lo])} and up` : "Any") : lo ? `${dl(stops[lo])}–${uL(stops[hi])}` : `Up to ${uL(stops[hi])}`;
}
/* The panel is built when the library opens and only updated after that, so a slider can be dragged while the list changes. */
function filtersHTML(kind){
  const max = RANGE_STOPS[kind].length - 1;
  const range = (k, label)=>`<div class="fgroup"><div class="fh"><h2>${label}</h2><span class="num" data-says="${k}"></span></div><div class="dual">
      <input type="range" data-range="${k}" data-end="0" min="0" max="${max}" aria-label="Smallest ${label.toLowerCase()}">
      <input type="range" data-range="${k}" data-end="1" min="0" max="${max}" aria-label="Largest ${label.toLowerCase()}"></div></div>`;
  return `<div class="fgroup fits"><label><b></b><input type="checkbox" class="sw" data-fits></label><p></p>
      <select data-zone aria-label="Your hardiness zone"><option value="auto"></option>${[2,3,4,5,6,7,8,9].map(z=>`<option value="${z}">Zone ${z}</option>`).join("")}</select></div>`
    + range("h", "Mature height") + range("w", "Mature spread")
    + FILTER_GROUPS[kind].map(g=>`<div class="fgroup"><h2>${g.label}</h2><div class="fchips ${g.k}">${g.opts.map(([v, label, hex])=>
        `<button data-f="${g.k}" data-v="${v}">${hex == null ? "" : `<i style="background:#${hex.toString(16).padStart(6, "0")}"></i>`}${label}<span></span></button>`).join("")}</div></div>`).join("");
}
function syncFilters(panel, kind, counts, c){
  const F = libFilters[kind], max = RANGE_STOPS[kind].length - 1, auto = placeZone();
  panel.querySelectorAll("button[data-f]").forEach(b=>{
    const on = F.sets[b.dataset.f].has(b.dataset.v), n = counts[b.dataset.f][b.dataset.v] || 0;
    b.setAttribute("aria-pressed", on); b.disabled = !n && !on;
    b.lastElementChild.textContent = n;
    b.setAttribute("aria-label", `${b.childNodes[b.childNodes.length - 2].textContent}, ${n}`);
  });
  for(const k of ["h", "w"]){
    const [lo, hi] = F.range[k], dual = panel.querySelector(`[data-range="${k}"]`).parentElement, [a, b] = dual.children;
    a.value = lo; b.value = hi;
    a.style.zIndex = lo === max ? 3 : "";   /* both thumbs at the top: keep the lower one reachable */
    a.setAttribute("aria-valuetext", uL(RANGE_STOPS[kind][lo])); b.setAttribute("aria-valuetext", hi === max ? "No limit" : uL(RANGE_STOPS[kind][hi]));
    dual.style.setProperty("--a", lo/max*100+"%"); dual.style.setProperty("--b", hi/max*100+"%");
    panel.querySelector(`[data-says="${k}"]`).textContent = rangeText(kind, F.range[k]);
  }
  const bed = kind === "plants" ? c.bed : null, fits = panel.querySelector(".fits");
  fits.querySelector("b").textContent = fitsName(kind, c);
  fits.querySelector("p").textContent = [c.zone ? "Hardy in zone "+c.zone : "Choose your zone to use this",
    bed ? (c.cls ? SUN_LABEL[c.cls].toLowerCase()+" in the growing season, about "+c.sun.toFixed(1)+" h a day in "+bed.name : "measuring the sun in "+bed.name+"…") : ""].filter(Boolean).join(". ").replace(/\. (.)/, (m, x)=>". "+x.toUpperCase())
    + (kind === "plants" && !bed ? ". Select a bed to match its sun too." : "");
  const sw = fits.querySelector("[data-fits]"), zone = fits.querySelector("[data-zone]");
  sw.checked = F.fits; sw.disabled = !c.zone && !c.cls && !F.fits;
  zone.options[0].textContent = auto ? `Zone ${auto}, from your location` : "Zone not set";
  zone.value = lib.zone;
}
const fitsName = (kind, c)=>kind === "plants" && c.bed ? "Fits this spot" : "Fits my yard";
/* the filters in use, each a button that takes it off */
function tagsHTML(kind, c){
  const F = libFilters[kind];
  const tag = (k, text, v = "")=>`<button data-tag="${k}" data-v="${v}" title="Remove this filter">${escapeHTML(text)}<svg class="ic"><use href="#i-close"/></svg></button>`;
  return [F.fits ? tag("fits", fitsName(kind, c)) : "", ...[["h", "Height"], ["w", "Spread"]].map(([k, label])=>rangeText(kind, F.range[k]) === "Any" ? "" : tag(k, label+": "+rangeText(kind, F.range[k]).toLowerCase())),
    ...FILTER_GROUPS[kind].flatMap(g=>g.opts.filter(([v])=>F.sets[g.k].has(v)).map(([v, label])=>tag(g.k, {leaf:label+" leaves", flower:label+" flowers", month:"In flower in "+label, shade:label+" shade"}[g.k] || label, v)))].join("")
    + `<button data-tag="all" class="all">Clear all</button>`;
}
/* What a click or a change in a filter panel does, for either place it stands in. True when it changed a filter. */
function filterClick(kind, e){
  const F = libFilters[kind], b = e.target.closest("button[data-f]"), t = e.target.closest("button[data-tag]");
  if(b) flipSet(F.sets[b.dataset.f], b.dataset.v);
  else if(t){
    const {tag, v} = t.dataset;
    if(tag === "all") libFilters[kind] = noFilters(kind);
    else if(tag === "fits") F.fits = false;
    else if(F.range[tag]) F.range[tag] = [0, RANGE_STOPS[kind].length - 1];
    else F.sets[tag].delete(v);
  }
  else if(e.target.closest("[data-clearfilters]")) libFilters[kind] = noFilters(kind);
  else return false;
  return true;
}
const flipSet = (set, v)=>{ if(!set.delete(v)) set.add(v); };
function filterInput(kind, el){
  const F = libFilters[kind], key = el.dataset.range;
  if("fits" in el.dataset) F.fits = el.checked;
  else if("zone" in el.dataset) lib.zone = el.value;
  else if(key){
    const r = F.range[key], end = +el.dataset.end;
    r[end] = Math.max(end, +el.value);   // the top end stops short of zero feet
    if(r[0] > r[1]) r[1 - end] = r[end];
  }
  else return false;
  return true;
}
function drawLibrary(top = false){
  const K = LIB_KINDS[libKind], at = libPlace[libKind], size = libSizeNow(), details = prefs.libView === "details", grid = $("libgrid");
  K.sync();
  const c = K.context(), root = K.root, mine = shelfOf(libKind, c), path = pathOf(libKind, root, mine), folder = path[path.length - 1];
  const {shown, counts, active} = runFilters(libKind, K, folder, c), live = f=>f.items.filter(p=>shown.has(p));
  const items = live(folder), says = n=>`${n} ${n === 1 ? K.one : K.many}`;

  $("libcrumbs").innerHTML = path.map((f, i)=>i < path.length - 1 ? `<button data-folder="${f.id}">${escapeHTML(f.label)}</button><svg class="ic" aria-hidden="true"><use href="#i-chev"/></svg>`
    : `<b aria-current="page">${escapeHTML(f.label)}</b>`).join("") + `<span>${says(items.length)}</span>`
    + (!folder.own ? "" : libNaming === folder.own ? nameForm(folder.label, "Rename") : `<button data-rename="${folder.own}">Rename</button><button data-dropfolder="${folder.own}">Delete folder</button>`);
  syncFilters($("libfilters"), libKind, counts, c);
  $("libtags").hidden = !active;
  $("libtags").innerHTML = tagsHTML(libKind, c);
  $("libfilterbtn").innerHTML = `Filters${active ? `<b>${active}</b>` : ""}`;
  $("libshow").textContent = "Show "+says(items.length);
  $("libfilters").querySelector("[data-clearfilters]").hidden = !active;
  syncCompareBar();
  $("libsort").innerHTML = `<option value="">Sort: folder order</option>` + K.sorts.map(([v, label])=>`<option value="${v}">${label}</option>`).join("");
  $("libsort").value = at.sort ? at.sort.k+":"+at.sort.dir : "";
  if(at.sort && !$("libsort").value){   /* sorted by a column of the details view that the menu leaves out */
    $("libsort").insertAdjacentHTML("beforeend", `<option value="${at.sort.k}:${at.sort.dir}">${K.columns.find(col=>col.k === at.sort.k).label}</option>`);
    $("libsort").value = at.sort.k+":"+at.sort.dir;
  }
  $("libview").querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed", (b.dataset.view === "details") === details));
  $("libsizer").value = size; $("libsizer").disabled = details;
  $("libsizer").title = SIZE_NAMES[size]; $("libsizer").setAttribute("aria-valuetext", SIZE_NAMES[size]);
  $("libpicswitch").hidden = libKind !== "trees";
  $("libpics").checked = !!prefs.treePics;
  grid.className = (details ? "details" : "sz"+size) + (libKind === "trees" && prefs.treePics ? " pics" : "");

  const kids = folder.kids.map(f=>({f, list:live(f)})).filter(k=>k.list.length);
  let html = folder === root ? `<div class="libfolders shelf">${shelfHTML(K, mine, live)}</div>` : "";
  if(kids.length) html += `<div class="libfolders">` + kids.map(({f, list})=>`<button class="lfolder" data-folder="${f.id}">${K.icon(list[0])}<span class="tx"><b>${escapeHTML(f.label)}</b><i>${says(list.length)}</i></span></button>`).join("") + `</div>`;
  /* searching inside a folder, or filtering it empty: say when there is more outside it */
  if((K.query() || (active && !items.length)) && shown.size > items.length) html += `<button class="libmore" data-folder="${root.id}">${says(shown.size - items.length)} outside ${escapeHTML(folder.label)} also match. Show ${root.label.toLowerCase()}</button>`;
  if(!items.length) html += `<p class="libempty">${emptyText(K, folder)}${active ? ` <button class="btn" data-clearfilters>Clear filters</button>` : ""}${libKind === "trees" && K.query() ? ` <button class="btn" data-byonew>Build your own tree</button>` : ""}</p>`;
  else if(folder.id === "trees/own") html += `<div class="libfolders">${BUILD_TILE}</div>`;
  if(!items.length){ /* said above */ }
  else if(details) html += detailsHTML(K, items, c, at.sort);
  else {
    const group = list=>`<div class="libcards">${list.map(p=>size < 2 ? K.tile(p, c) : K.card(p, c)).join("")}</div>`;
    if(at.sort) html += group(sorted(K, items, at.sort));
    else if(!kids.length) html += group(items);
    else for(const {f, list} of kids){
      html += `<section class="libgroup"><h2>${escapeHTML(f.label)}<span>${says(list.length)}</span></h2>`;
      const subs = f.kids.map(s=>({s, sub:live(s)})).filter(x=>x.sub.length);
      html += subs.length ? subs.map(({s, sub})=>`<div class="libgenus"><h3>${escapeHTML(s.label)}</h3></div>${group(sub)}`).join("") : group(list);
      html += `</section>`;
    }
  }
  grid.innerHTML = html;
  if(top) grid.scrollTop = 0;
  watchPictures();
}
/* in the order of a column; plants with nothing in it stay last whichever way it runs */
function sorted(K, items, sort){
  const col = sort && K.columns.find(x=>x.k === sort.k);
  if(!col) return items;
  return items.map(p=>({p, v:col.by(p)})).sort(({v:x}, {v:y})=>
    x == null || y == null ? (x == null) - (y == null) : (typeof x === "string" ? x.localeCompare(y, undefined, {numeric:true}) : x - y)*sort.dir).map(r=>r.p);
}
function detailsHTML(K, items, c, sort){
  const rows = sorted(K, items, sort).map(p=>({p, v:K.columns.map(col=>col.by(p))}));
  const n = sort ? K.columns.findIndex(col=>col.k === sort.k) : -1;
  const kind = K === LIB_KINDS.trees ? "trees" : "plants";
  return `<table class="libtable"><thead><tr>${K.columns.map((col, i)=>`<th${i === n ? ` aria-sort="${sort.dir > 0 ? "ascending" : "descending"}"` : ""}><button data-sort="${col.k}" title="Sort by ${col.label.toLowerCase()}">${col.label}<svg class="ic" aria-hidden="true"><use href="#i-chev"/></svg></button></th>`).join("")}<th><span class="vh">Place</span></th></tr></thead><tbody>${
    rows.map(({p, v})=>`<tr class="${K.cls(p, c)}"><td class="nm"><div>${lookable(K.key(p), K.icon(p))}<span class="tx"><b>${escapeHTML(K.name(p))}</b><i>${escapeHTML(K.sub(p) || "")}</i></span></div></td>${
      K.columns.slice(1).map((col, i)=>`<td${col.num ? ` class="num"` : ""}>${col.html(p, c, v[i+1])}</td>`).join("")}<td class="go"><div>${marksHTML(kind, K.key(p))}${K.button(p, c)}</div></td></tr>`).join("")}</tbody></table>`;
}
/* Bed plants are drawn from their models as they scroll into view, a few at a
   time between frames, so the list never waits for them. */
let picWatch = null, picTimer = 0;
const picQueue = new Set();
function stopPictures(){ picWatch?.disconnect(); picWatch = null; picQueue.clear(); clearTimeout(picTimer); picTimer = 0; }
function watchPictures(root = $("libgrid")){
  stopPictures();
  /* ones drawn before go straight in, so a redraw doesn't blink */
  const todo = [...root.querySelectorAll("img[data-thumb],img[data-mytree]")].filter(el=>{ const had = el.dataset.mytree ? null : thumbReady(plantByKey(el.dataset.thumb), thumbSize()); if(had) el.src = had; return !had; });
  picWatch = new IntersectionObserver(entries=>{
    for(const en of entries) if(en.isIntersecting) picQueue.add(en.target); else picQueue.delete(en.target);
    nextPicture();
  }, {root, rootMargin:"160px"});
  todo.forEach(el=>picWatch.observe(el));
}
let libScrolled = 0;
for(const el of [$("libgrid"), props]) el.addEventListener("scroll", ()=>{ libScrolled = performance.now(); }, {passive:true, capture:true});
const thumbSize = ()=>!$("library").hidden && libSizeNow() === 4 ? {width:640, height:480} : undefined;
function nextPicture(){
  if(picTimer || !picQueue.size) return;
  picTimer = setTimeout(()=>{
    picTimer = 0;
    /* hold off while the list is moving */
    if(performance.now() - libScrolled > 120){
      const t = performance.now();
      while(picQueue.size && performance.now() - t < 24){
        const el = picQueue.values().next().value;
        picQueue.delete(el); picWatch?.unobserve(el);
        drawPicture(el);
      }
    }
    nextPicture();
  }, 16);
}
function drawPicture(el){
  try{
    const p = el.dataset.mytree && treeEntryFor(el.dataset.mytree);
    if(p && barkLoading()) barkReady().then(()=>{ if(el.isConnected) el.src = presetPicture(p); });
    el.src = p ? presetPicture(p) : plantThumb(plantByKey(el.dataset.thumb), thumbSize());
  } catch(err){ console.warn("No picture for this plant", err); }
}
/* ---------- the plant library: perennials, grasses, groundcovers, shrubs ---------- */
const plib = {q:""};
function colourFamily(hexv){
  const c = new THREE.Color(hexv), h = {}; c.getHSL(h);
  const deg = h.h*360;
  if(h.s < .22 || h.l > .9) return h.l > .55 ? "white" : "purple";
  return deg < 14 || deg >= 345 ? "red" : deg < 40 ? "orange" : deg < 68 ? "yellow" : deg < 170 ? "green"
       : deg < 250 ? "blue" : deg < 295 ? "purple" : h.l > .6 || deg >= 320 ? "pink" : "purple";
}
function plantColours(p){
  if(p.flower == null) return [];
  return [...new Set([].concat(p.flower, p.mix || []).map(colourFamily))];
}
function plantFound(p){
  if(!plib.q) return true;
  const hay = (p.n+" "+(p.sci||"")+" "+p.cat+" "+(MODELS[p.model]?.label || "")+" "+(p.note||"")).toLowerCase();
  return plib.q.split(/\s+/).every(w=>hay.includes(w));
}
/* the bed a picked plant would go into: the one being designed, else the
   selected one, else the only one there is */
function plantingTarget(){
  const o = designBed() || (isPlanting(selected()) ? selected() : null);
  if(o) return o;
  const beds = S.objects.filter(isPlanting);
  return beds.length === 1 ? beds[0] : null;
}
/* The sun a bed gets while plants grow, in hours a day: May to September, or
   November to March south of the equator. The plan's own date won't do, since
   a sunny bed is in shade all winter. Null until it has been measured. */
function growingSun(bed){
  const months = bedSeason(bed)?.slice(1, -1);
  return months ? months.reduce((t, m)=>t + m.v, 0)/months.length : null;
}
function plantContext(){
  const bed = plantingTarget(), sun = bed ? growingSun(bed) : null, here = new Map();
  for(const o of S.objects) for(const pl of o.plants || []) here.set(pl.k, (here.get(pl.k)||0) + 1);
  return {bed, sun, here, zone:libZone(), cls:sun == null ? null : sunClass(sun, S.fullSun)};
}
function syncPlantNote(){
  const bed = plantingTarget();
  $("libnote").innerHTML = bed
    ? `<span>Planting into <b>${escapeHTML(bed.name)}</b>. Pick a plant, then click in the bed for each one.</span>`
    : `<span><b>${S.objects.some(isPlanting) ? "Select the bed to plant in first." : "Add a planting bed first."}</b> Add to yard, then Planting bed.</span>`;
}
const plantButton = (p, c)=>`<button class="btn" data-plant="${escapeHTML(p.k)}">${c.here.get(p.k) ? "Add more" : "Place"}</button>`;
function plantLibCard(p, c){
  const count = c.here.get(p.k) || 0, misfit = c.cls && !p.sun.includes(c.cls);
  return `<article class="lcard">${lookable(p.k, `<img class="pthumb" src="${NO_PICTURE}" data-thumb="${escapeHTML(p.k)}" alt="">`)}${marksHTML("plants", p.k)}
    <div class="nm"><h4>${escapeHTML(p.n)}</h4><span class="tg${count ? " here" : ""}">${count ? count+" planted" : ""}</span></div>
    <div class="la">${escapeHTML(p.sci || "")}</div>
    ${p.note ? `<p class="nt">${escapeHTML(p.note)}</p>` : ""}
    <div class="ft"><div class="mt"><span>${fmtFt(p.h)} × ${fmtFt(p.w)}</span><span class="${misfit ? "wr" : "sh"}">${sunNeeds(p)}</span><span class="bl">${bloomText(p).replace(/^Blooms /, "").replace(/^in /, "")}</span></div>
      ${plantButton(p, c)}</div>
  </article>`;
}
const PLANT_COLUMNS = [
  {k:"name", label:"Name", by:p=>p.n},
  {k:"h", label:"Height", by:p=>p.h, html:p=>fmtFt(p.h), num:true},
  {k:"w", label:"Spread", by:p=>p.w, html:p=>fmtFt(p.w), num:true},
  {k:"sun", label:"Sun", by:p=>["full","part","shade"].reduce((t, s, i)=>t + (p.sun.includes(s) ? 0 : 4 >> i), 0), html:(p, c)=>`<span class="${c.cls && !p.sun.includes(c.cls) ? "wr" : ""}">${sunNeeds(p)}</span>`},
  {k:"zone", label:"Zones", by:p=>p.zone[0]*100 + p.zone[1], html:p=>`${p.zone[0]}–${p.zone[1]}`},
  {k:"bloom", label:"Flowers", by:p=>p.bloom ? mdDay(p.bloom.from) : null, html:p=>p.bloom ? bloomText(p).replace(/^Blooms /, "").replace(/^in /, "") : "–"}
];
function pickPlant(k){
  closeLibrary();
  const bed = plantingTarget();
  if(!bed){
    toast(S.objects.some(isPlanting) ? "Select the bed to plant in, then pick the plant again." : "Add a planting bed first: Add to yard, then Planting bed.");
    return;
  }
  if(!design || design.bedId !== bed.id) enterDesign(bed);
  setStamp(k);
  toast("Click in the bed to place " + plantByKey(k).n + ". Esc when done.");
}
$("libkind").addEventListener("click", e=>{
  const b = e.target.closest("button[data-kind]");
  if(!b || b.dataset.kind === libKind) return;
  libScroll[libKind] = $("libgrid").scrollTop;
  openLibrary("place", b.dataset.kind);
});
$("libgrid").addEventListener("click", e=>{
  if(filterClick(libKind, e)){ drawLibrary(true); return; }
  if(markClick(libKind, e) || builderClick(e)) return;
  if(e.target.closest("[data-newfolder]")){ nameFolder("new"); return; }
  const fb = e.target.closest("[data-folder]");
  if(fb){ openFolder(fb.dataset.folder); return; }
  const sb = e.target.closest("[data-sort]");
  if(sb){
    /* a first click sorts, a second reverses, a third goes back to folder order */
    const was = libPlace[libKind].sort, k = sb.dataset.sort;
    libPlace[libKind].sort = was?.k !== k ? {k, dir:1} : was.dir > 0 ? {k, dir:-1} : null;
    drawLibrary();
    $("libgrid").querySelector(`[data-sort="${k}"]`)?.focus({preventScroll:true});
    return;
  }
  pickFrom(e);
});
/* a click on a Place button or a tile, in the library or in a quick look */
function pickFrom(e){
  const pb = e.target.closest("[data-plant]"), b = e.target.closest("[data-pick]");
  if(!pb && !b) return;
  closeLook();
  if(pb){ pickPlant(pb.dataset.plant); return; }
  const p = findTree(b.dataset.pick), o = selected();
  if(!p) return;
  closeLibrary();
  if(libMode === "replace" && o && o.type === "tree"){ applyPreset(o, p); plantUsed("trees", treeKey(p)); toast("Now a " + p.n); return; }
  pendingPreset = treeKey(p);
  setTool("tree");
  toast("Click the yard to place the " + p.n);
}
$("libclose").addEventListener("click", closeLibrary);
$("library").addEventListener("pointerdown", e=>{ if(e.target === $("library")) closeLibrary(); });
$("libsearch").addEventListener("input", e=>{
  const q = e.target.value.trim().toLowerCase();
  if(libKind === "plants") plib.q = q; else lib.q = q;
  drawLibrary(true);
});
$("libsearch").addEventListener("keydown", e=>{ if(e.key === "Escape") closeLibrary(); e.stopPropagation(); });
$("libfilters").addEventListener("click", e=>{
  if(filterClick(libKind, e)) drawLibrary(true);
  if(e.target.closest("[data-closefilters]")){ $("libmain").classList.remove("filtering"); $("libfilterbtn").focus(); }
});
$("libfilters").addEventListener("input", e=>{ if(filterInput(libKind, e.target)) drawLibrary(true); });
$("libtags").addEventListener("click", e=>{
  if(!filterClick(libKind, e)) return;
  drawLibrary(true);
  ($("libtags").querySelector("button") || $("libsort")).focus({preventScroll:true});
});
$("libfilterbtn").addEventListener("click", ()=>{ $("libmain").classList.add("filtering"); $("libfilters").querySelector("[data-closefilters]").focus(); });
$("libsort").addEventListener("change", e=>{
  const [k, dir] = e.target.value.split(":");
  libPlace[libKind].sort = k ? {k, dir:+dir} : null;
  drawLibrary(true);
});
$("libview").addEventListener("click", e=>{
  const b = e.target.closest("button[data-view]");
  if(!b) return;
  prefs.libView = b.dataset.view; savePrefs(); drawLibrary(true);
});
$("libsizer").addEventListener("input", e=>{ prefs.libSize = +e.target.value; savePrefs(); drawLibrary(); });
$("libpics").addEventListener("change", e=>{ prefs.treePics = e.target.checked; savePrefs(); drawLibrary(); });
function openFolder(id){
  libPlace[libKind].at = id; libNaming = null;
  drawLibrary(true);
  const to = $("libgrid").querySelector(".lfolder,.ltile,.lcard button,td button") || $("libcrumbs").querySelector("button");
  to?.focus({preventScroll:true});
}
$("libcrumbs").addEventListener("click", e=>{
  const b = e.target.closest("button");
  if(!b) return;
  const {folder, rename, dropfolder} = b.dataset, own = shelf[libKind].folders;
  if(folder) openFolder(folder);
  else if(rename) nameFolder(rename);
  else if(dropfolder && !b.dataset.sure){ b.dataset.sure = 1; b.textContent = "Delete it? The plants stay in the library"; }
  else if(dropfolder){ shelf[libKind].folders = own.filter(f=>f.id !== dropfolder); saveShelf(); openFolder(LIB_KINDS[libKind].root.id); }
});
function nameFolder(which){
  libNaming = which; drawLibrary();
  const box = $("libbody").querySelector("[data-nameform] input");
  box?.focus(); box?.select();
}
$("libbody").addEventListener("keydown", e=>{
  if(!e.target.closest("[data-nameform]")) return;
  if(e.key === "Escape"){ libNaming = null; drawLibrary(); }
  e.stopPropagation();
});
$("libbody").addEventListener("submit", e=>{
  e.preventDefault();
  const label = e.target.querySelector("input").value.trim(), own = shelf[libKind].folders.find(f=>f.id === libNaming);
  if(label && own) own.label = label;
  else if(label) addFolder(shelf[libKind], label);
  libNaming = null; saveShelf(); drawLibrary();
});

/* ---------- the star, compare and quick look buttons on every plant ---------- */
function markClick(kind, e){
  const b = e.target.closest("[data-fav],[data-cmp],[data-look]");
  if(!b) return false;
  const {fav, cmp, look:key} = b.dataset;
  if(key != null) openLook(kind, key);
  else if(fav != null){ flip(shelf[kind].fav, fav); saveShelf(); marksChanged(kind); }
  else { compareWith(kind, cmp); marksChanged(kind); }
  return true;
}
const COMPARE_MAX = 4;
function compareWith(kind, key){
  const list = comparing[kind];
  if(!list.includes(key) && list.length >= COMPARE_MAX) toast(`Compare takes up to ${COMPARE_MAX} at a time. Take one out first.`);
  else flip(list, key);
}
/* updates the buttons where they stand, so the list under the pointer isn't redrawn */
function marksChanged(kind){
  for(const host of [$("libgrid"), props, $("looksheet")]) host.querySelectorAll("[data-fav],[data-cmp]").forEach(b=>{
    b.setAttribute("aria-pressed", "fav" in b.dataset ? shelf[kind].fav.includes(b.dataset.fav) : comparing[kind].includes(b.dataset.cmp));
  });
  if(!$("library").hidden){
    const K = LIB_KINDS[libKind], box = $("libgrid").querySelector(".shelf");
    syncCompareBar();
    if(libPlace[libKind].at.startsWith("mine/")) drawLibrary();
    else if(box && !libNaming){      // the folders at the top count these
      const c = K.context(), {shown} = runFilters(libKind, K, K.root, c);
      box.innerHTML = shelfHTML(K, shelfOf(libKind, c), f=>f.items.filter(p=>shown.has(p)));
    }
  }
  else if(design) drawPalette();
}
/* what is picked to compare, along the foot of the library or the side panel's list */
function compareBarHTML(kind){
  const K = LIB_KINDS[kind], list = comparing[kind];
  return list.length ? `<span class="picked">${list.map(k=>`<button data-uncompare="${escapeHTML(k)}" title="Take out of the comparison">${escapeHTML(K.find(k)?.n || k)}<svg class="ic"><use href="#i-close"/></svg></button>`).join("")}</span>
    <button class="btn solid" data-compare ${list.length < 2 ? "disabled" : ""}>${list.length < 2 ? "Pick another to compare" : `Compare ${list.length}`}</button>` : "";
}
function syncCompareBar(){ $("libcompare").innerHTML = compareBarHTML(libKind); $("libcompare").hidden = !comparing[libKind].length; }
function compareClick(kind, e){
  const un = e.target.closest("[data-uncompare]");
  if(un){ flip(comparing[kind], un.dataset.uncompare); marksChanged(kind); return true; }
  if(e.target.closest("[data-compare]")){ openCompare(kind); return true; }
  return false;
}
$("libcompare").addEventListener("click", e=>compareClick(libKind, e));

/* ---------- quick look and compare ----------
   One sheet over the library or the yard. Its pictures are drawn from the
   plants' models as they are asked for, one at a time, and kept. */
let look = null, lookTimer = 0, lookFrom = null;
const LOOK_SIZE = {width:960, height:720}, COMPARE_SIZE = {width:480, height:480};
function openLook(kind, key){ showLook({view:"look", kind, key, month:0}); }
function openCompare(kind){ showLook({view:"compare", kind}); }
function showLook(next){
  if(!look) lookFrom = document.activeElement;
  look = next;
  $("lookover").hidden = false;
  drawLook(); $("looksheet").scrollTop = 0;
  $("looksheet").focus({preventScroll:true});
}
function closeLook(){
  if(!look) return;
  look = null; clearTimeout(lookTimer);
  $("lookover").hidden = true; $("looksheet").innerHTML = "";
  if(lookFrom?.isConnected) lookFrom.focus({preventScroll:true});
}
/* what there is to say about a plant, as [label, html]: the details columns, then the filters' own words */
function factsOf(kind, p, c){
  const K = LIB_KINDS[kind], word = k=>{ const g = FILTER_GROUPS[kind].find(x=>x.k === k); return g.of(p).map(v=>g.opts.find(o=>o[0] === v)?.[1]).filter(Boolean).join(", ") || "–"; };
  return [...K.columns.slice(1).map(col=>[col.label, String(col.html(p, c, col.by(p)))]), ["Flower color", word("flower")], ["Leaf color", word("leaf")], ["Shape", word("form")], ["In winter", word("winter")]];
}
/* the nearest plants to one: kind first, then shape, color and size */
function similarTo(kind, p, c, n = 6){
  const K = LIB_KINDS[kind], of = Object.fromEntries(FILTER_GROUPS[kind].map(g=>[g.k, g.of])), share = (k, a, b)=>of[k](a).some(v=>of[k](b).includes(v)) ? 1 : 0;
  const near = (a, b)=>Math.abs(Math.log(a/b)), kin = q=>kind === "trees" ? q.gn === p.gn : q.model === p.model;
  return K.root.items.filter(q=>q !== p && !tooCold({z:q.z || q.zone}, c)).map(q=>({q, s:(kin(q) ? 2.5 : 0) + 2*share("form", p, q) + 1.5*share("leaf", p, q) + 1.5*share("flower", p, q) + share("winter", p, q) + (kind === "plants" ? share("sun", p, q) : 0) - 1.6*near(p.h, q.h) - near(p.w, q.w)}))
    .sort((a, b)=>b.s - a.s).slice(0, n).map(x=>x.q);
}
function drawLook(){
  clearTimeout(lookTimer);
  $("looksheet").innerHTML = `<button class="ibtn big" data-closelook title="Close (Esc)"><svg class="ic"><use href="#i-close"/></svg></button>` + (look.view === "compare" ? compareHTML() : lookHTML());
  fillThumbs();
  drawLookPictures();
}
/* the small pictures of similar bed plants */
function fillThumbs(){ $("looksheet").querySelectorAll("img[data-mytree]").forEach(drawPicture); $("looksheet").querySelectorAll("img[data-thumb]").forEach(el=>{ el.src = plantThumb(plantByKey(el.dataset.thumb)); }); }
function lookHTML(){
  const {kind, key} = look, K = LIB_KINDS[kind], p = K.find(key), c = K.context(), k = escapeHTML(key), mark = (attr, on, icon, text)=>`<button class="btn" data-${attr}="${k}" aria-pressed="${on}"><svg class="ic"><use href="#i-${icon}"/></svg>${text}</button>`;
  const flowers = FILTER_GROUPS[kind].find(g=>g.k === "month").of(p), z = p.z || p.zone;
  const no = [c.zone && z && (c.zone < z[0] || c.zone > z[1]) ? `Not hardy in zone ${c.zone}` : "", c.cls && p.sun && !p.sun.includes(c.cls) ? `${c.bed.name} gets ${SUN_LABEL[c.cls].toLowerCase()} while plants grow, and this wants ${sunNeeds(p).toLowerCase()}` : ""].filter(Boolean);
  const own = shelf[kind].folders;
  return `<div class="lookmain"><figure><div class="bigpic"></div>
      <div class="months" role="group" aria-label="Month"><button data-month="0" aria-pressed="${!look.month}">Best</button>${FILTER_GROUPS[kind].find(g=>g.k === "winter").of(p)[0] === "ever" ? "" : `<button data-month="fall" aria-pressed="${look.month === "fall"}" title="Fall color">Fall</button>`}${MONTH_NAMES.map((m, i)=>`<button data-month="${i+1}" aria-pressed="${look.month === i+1}" class="${flowers.includes(String(i+1)) ? "fl" : ""}" title="${m}${flowers.includes(String(i+1)) ? ", in flower" : ""}" aria-label="${m}">${m.slice(0, 3)}</button>`).join("")}</div></figure>
    <div class="lookside"><h1 id="looktitle">${escapeHTML(p.n)}</h1><div class="la">${escapeHTML(p.sci || "")}</div>
      ${p.note ? `<p>${escapeHTML(p.note)}</p>` : ""}${no.length ? `<p class="wr">${escapeHTML(no.join(". "))}.</p>` : ""}
      <dl>${factsOf(kind, p, c).map(([a, b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join("")}</dl>
      <div class="lookacts">${K.button(p, c)}${mark("fav", shelf[kind].fav.includes(key), "star", "Favorite")}${mark("cmp", comparing[kind].includes(key), "compare", "Compare")}</div>
      <div class="lookfolders"><h2>My folders</h2><div class="fchips">${own.map(f=>`<button data-tofolder="${f.id}" aria-pressed="${f.items.includes(key)}">${escapeHTML(f.label)}</button>`).join("")}${look.naming ? nameForm("", "Add") : `<button data-newfolder><svg class="ic"><use href="#i-plus"/></svg>New folder</button>`}</div></div></div></div>
    <h2>Similar ${K.many}</h2><div class="libfolders similar">${similarTo(kind, p, c).map(q=>`<button class="lfolder" data-look="${escapeHTML(K.key(q))}">${K.icon(q)}<span class="tx"><b>${escapeHTML(q.n)}</b><i>${kind === "trees" ? `${dl(q.h)} × ${uL(q.w)}` : `${fmtFt(q.h)} × ${fmtFt(q.w)}`}</i></span></button>`).join("")}</div>
    <div class="lookbar">${compareBarHTML(kind)}</div>`;
}
/* the box every plant of a comparison is drawn in, so their sizes can be told apart */
const compareFrame = list=>({h:Math.max(...list.map(p=>p.h)), w:Math.max(...list.map(p=>p.w))});
function compareHTML(){
  const {kind} = look, K = LIB_KINDS[kind], c = K.context(), list = comparing[kind].map(K.find).filter(Boolean);
  const facts = list.map(p=>factsOf(kind, p, c)), frame = compareFrame(list), k = Math.min(186/frame.h, 212/frame.w);
  const art = p=>kind === "plants" ? "" : libSilhouette(p, {W:240, H:200, k, person:5.7*k/19});
  return `<h1 id="looktitle">Compare ${K.many}</h1><p class="sub">Full-grown and all at one scale. ${kind === "trees" ? "The figure is 5 ft 8 in tall." : "Each band on the stake is a foot."}</p>
    ${kind === "trees" ? `<label class="picswitch"><input type="checkbox" class="sw" data-lookpics ${prefs.treePics ? "checked" : ""}>Real pictures</label>` : ""}
    <div class="cmpwrap"><table class="cmp"><thead><tr><th></th>${list.map(p=>`<th scope="col"><div class="cmppic" data-draw="${escapeHTML(K.key(p))}">${art(p)}</div><b>${escapeHTML(p.n)}</b><i>${escapeHTML(p.sci || "")}</i></th>`).join("")}</tr></thead>
    <tbody>${facts[0].map(([label], i)=>`<tr class="${facts.every(f=>f[i][1] === facts[0][i][1]) ? "same" : ""}"><th scope="row">${label}</th>${facts.map(f=>`<td>${f[i][1]}</td>`).join("")}</tr>`).join("")}</tbody>
    <tfoot><tr><th></th>${list.map(p=>`<td>${K.button(p, c)}<button class="btn" data-uncompare="${escapeHTML(K.key(p))}">Take out</button></td>`).join("")}</tr></tfoot></table></div>`;
}
function drawLookPictures(){
  const {kind, view, key, month} = look, K = LIB_KINDS[kind], jobs = [], put = (el, url)=>{ el.innerHTML = `<img src="${url}" alt="">`; el.classList.remove("wait"); };
  if(view === "look"){
    const p = K.find(key), el = $("looksheet").querySelector(".bigpic");
    /* the stored picture stands in until the large one is drawn */
    if(kind === "trees" && !p.k && TREE_PICTURES[p.n] && !el.firstChild) put(el, "data:image/webp;base64,"+TREE_PICTURES[p.n]);
    el.classList.add("wait");
    jobs.push(()=>put(el, kind === "trees" ? (month ? presetInMonth(p, month, LOOK_SIZE) : presetPicture(p, LOOK_SIZE))
      : plantThumb(p, {...LOOK_SIZE, season:month ? onMonth(month, null, plantSeason) : undefined})));
  }
  else if(kind === "plants" || prefs.treePics){
    const frame = compareFrame(comparing[kind].map(K.find).filter(Boolean));
    $("looksheet").querySelectorAll("[data-draw]").forEach(el=>{
      const p = K.find(el.dataset.draw);
      el.classList.add("wait");
      jobs.push(()=>put(el, kind === "trees" ? presetPicture(p, {...COMPARE_SIZE, frame}) : plantThumb(p, {...COMPARE_SIZE, frame})));
    });
  }
  const next = ()=>{
    const job = jobs.shift();
    if(!job){ if(kind === "trees" && barkLoading()) barkReady().then(()=>{ if(look) drawLookPictures(); }); return; }
    try{ job(); } catch(err){ console.warn("No picture for this plant", err); }
    lookTimer = setTimeout(next, 16);
  };
  lookTimer = setTimeout(next, 40);      // after the sheet itself has been painted
}
$("lookover").addEventListener("pointerdown", e=>{ if(e.target === $("lookover")) closeLook(); });
$("lookover").addEventListener("keydown", e=>{
  if(e.key === "Escape"){ if(look.naming){ look.naming = false; drawLook(); } else closeLook(); }
  e.stopPropagation();
});
$("looksheet").addEventListener("click", e=>{
  if(e.target.closest("[data-closelook]")){ closeLook(); return; }
  if(builderClick(e)) return;
  const {kind} = look, mb = e.target.closest("[data-month]"), fb = e.target.closest("[data-tofolder]");
  if(mb){
    look.month = mb.dataset.month === "fall" ? "fall" : +mb.dataset.month;
    $("looksheet").querySelectorAll("[data-month]").forEach(b=>b.setAttribute("aria-pressed", b === mb));
    clearTimeout(lookTimer); drawLookPictures();
  }
  else if(fb){
    fb.setAttribute("aria-pressed", flip(shelf[kind].folders.find(f=>f.id === fb.dataset.tofolder).items, look.key));
    saveShelf(); marksChanged(kind);
  }
  else if(e.target.closest("[data-newfolder]")){ look.naming = true; drawLook(); $("looksheet").querySelector("[data-nameform] input").focus(); }
  else if(compareClick(kind, e)){ if(look.view === "compare" && !comparing[kind].length) closeLook(); else if(e.target.closest("[data-uncompare]")) drawLook(); }
  else if(markClick(kind, e)){ const bar = $("looksheet").querySelector(".lookbar"); if(bar) bar.innerHTML = compareBarHTML(kind); }
  else pickFrom(e);
});
$("looksheet").addEventListener("submit", e=>{
  e.preventDefault();
  const f = addFolder(shelf[look.kind], e.target.querySelector("input").value);
  if(f && !f.items.includes(look.key)) f.items.push(look.key);
  look.naming = false; saveShelf(); marksChanged(look.kind); drawLook();
});
$("looksheet").addEventListener("change", e=>{
  if(!("lookpics" in e.target.dataset)) return;
  prefs.treePics = e.target.checked; savePrefs(); drawLook();
  if(!$("library").hidden) drawLibrary();
});

/* ---------- trees of one's own ----------
   A record (myTrees.js) is kept in this browser and, once planted, in the
   plan. The plan's copy is what its trees are drawn from. */
const entryCache = new WeakMap();
function entryOf(r){
  let p = entryCache.get(r);
  if(!p){
    const base = PRESET_BY_NAME.get(r.base) || PRESETS.find(q=>q.gn === r.sp) || PRESETS[0];
    entryCache.set(r, p = treeEntry(r, base, GENERA));
  }
  return p;
}
const planTree = k=>(S.customTrees || []).find(r=>r.k === k);
/* the entry a key stands for; one deleted from the menu still answers for the trees it left standing */
function treeEntryFor(key){
  const own = planTree(key) || keptTrees.trees.find(r=>r.k === key);
  return own ? entryOf(own) : PRESET_BY_NAME.get(key) || null;
}
let keptTrees = readMyTrees(SHAPES);
const myTrees = ()=>keptTrees.trees.map(r=>{ const own = planTree(r.k); return entryOf(own && !own.gone ? own : r); });
function findTree(key){ return myTrees().find(p=>p.k === key) || PRESET_BY_NAME.get(key) || null; }
/* a plan carries the record of every tree of one's own that it plants */
function plantMyTree(r){
  S.customTrees ??= [];
  const i = S.customTrees.findIndex(x=>x.k === r.k);
  if(i < 0) S.customTrees.push(r); else S.customTrees[i] = r;
}
/* Makes an edit on every tree planted from a record. Only the settings the edit
   changed are touched, and never a name given to one tree, so what was set on a
   single tree lasts until the record's own setting changes. */
function spreadEdit(was, now){
  const a = presetTree(entryOf(was), 0), b = presetTree(entryOf(now), 0), same = (x, y)=>JSON.stringify(x) === JSON.stringify(y), hit = [];
  for(const o of S.objects){
    if(o.type !== "tree" || o.mine !== now.k) continue;
    for(const k of ENTRY_KEYS){
      if(same(a[k], b[k]) || (k === "name" && o.name !== a.name)) continue;
      if(b[k] === undefined) delete o[k]; else o[k] = JSON.parse(JSON.stringify(b[k]));
    }
    if(o.look !== a.look && !b.train) delete o.train;
    if(o.crownBase != null) o.crownBase = Math.min(o.crownBase, o.height*.9);
    if(o.plantH) o.plantH = Math.min(o.plantH, o.height);
    hit.push(o);
  }
  return hit;
}
/* Brings a plan and this browser's trees together as the plan is read. The
   newer copy of a tree wins, and a deleted one stays out of the menu. Undo and
   redo carry their own copy, which always wins. */
function syncMyTrees(stepping){
  S.customTrees = cleanTrees(S.customTrees, SHAPES);
  keptTrees = readMyTrees(SHAPES);
  for(const o of S.objects || []){
    if(o.type !== "tree") continue;
    if(o.tint !== undefined){ o.tint = cleanTint(o.tint); if(!o.tint) delete o.tint; }
    if(o.mine !== undefined && !planTree(o.mine)) delete o.mine;
  }
  for(const r of [...S.customTrees]){
    const own = keptTrees.trees.find(x=>x.k === r.k);
    if(stepping){
      if(r.gone){ if(own) forgetTree(r.k, SHAPES, Math.max(r.t, Date.now())); }
      else if(!own || JSON.stringify(own) !== JSON.stringify(r)) keepTree(r, SHAPES);
    }
    else if(!r.gone && keptTrees.gone[r.k] >= r.t) r.gone = true;
    else if(!r.gone && (!own || own.t < r.t)) keepTree(r, SHAPES);
    else if(!r.gone && own.t > r.t){ plantMyTree(own); spreadEdit(r, own); }
    keptTrees = readMyTrees(SHAPES);
  }
  if(!stepping) S.customTrees = S.customTrees.filter(r=>!r.gone || S.objects.some(o=>o.mine === r.k));
}
/* built, changed or deleted in another tab */
window.addEventListener("storage", e=>{ if(isMyTreesKey(e.key)){ keptTrees = readMyTrees(SHAPES); if(!$("library").hidden && !byo) drawLibrary(); } });
function deleteMyTree(k){
  const r = planTree(k), at = Date.now();
  forgetTree(k, SHAPES, at); keptTrees = readMyTrees(SHAPES);
  if(r) plantMyTree({...r, gone:true});
  for(const list of [shelf.trees.fav, shelf.trees.recent, comparing.trees, ...shelf.trees.folders.map(f=>f.items)]) if(list.includes(k)) flip(list, k);
  saveShelf(); scheduleHist();
}
/* the end of a tree's panel: keep it as one's own, or change the one it came from */
function ownTreeHTML(o){
  const r = o.mine && planTree(o.mine), live = r && !r.gone, n = live ? S.objects.filter(x=>x.mine === r.k).length : 0;
  return `<div class="fh"><h4>Your own trees</h4></div>
    <p class="hint" style="margin-top:0">${live ? `Settings here change this tree alone. Edit <b>${escapeHTML(r.n)}</b> to change ${n > 1 ? `all ${n} you have planted` : "it in the planting menu too"}.` : "Keep this tree, with your changes, in the planting menu. You can set its species, colors and zones too."}</p>
    <div class="btnrow">${live ? `<button class="btn" data-act="byoedit">Edit my tree</button>` : ""}<button class="btn" data-act="byosave">${live ? "Save as a new tree" : "Save as my own tree"}</button></div>`;
}

/* ---------- the tree builder ----------
   One sheet: a form on the left that fills itself in from the look-alike, and
   the tree on the right, drawn as it stands. `touched` holds what the person set by
   hand, which another look-alike leaves alone. */
let byo = null, byoTimer = 0;
const BROADLEAF_SHAPES = ["round", "oval", "linden", "pyramidal", "fastigiate", "spreading", "vase", "weeping", "mound"];
const MAPLE_SHAPES = {upright:["round", "oval", "vase", "spreading"], cascade:["mound", "round", "weeping"]};
const CONIFER_SHAPES = {tier:["pyramidal", "columnar", "teardrop", "drop", "spire"], mound:["globe", "mound", "drop", "teardrop", "spire", "pyramidal"],
  weep:[], drape:["teardrop", "mound"], arms:["teardrop", "spire", "columnar"]};
/* the crowns a model can fill: named maples and conifers are built on a set framework */
function shapesFor(p){
  const t = presetTree(p, 1), cv = mapleKey(t), con = SPECIES[speciesFor(t)].conifer && coniferModel(t, speciesFor(t))[1];
  const list = cv ? MAPLE_SHAPES[MAPLES[cv].frame.kind] : con ? CONIFER_SHAPES[con.frame.kind] : BROADLEAF_SHAPES;
  return [...new Set([p.s, ...(list || [])])];
}
/* a model's flowers or fruit, if it has any */
function showOf(p, fruit){
  const t = presetTree(p, 1);
  if(mapleKey(t)) return null;
  return SPECIES[speciesFor(t)].ornaments?.find(o=>fruit ? FRUIT.has(o.type) : o.bloom) || null;
}
/* the settings a library tree starts a new one off with */
function startFrom(p){
  return {s:p.s, h:p.h, w:p.w, cb:crownBaseFt(presetTree(p, 1)), d:p.d, gr:p.gr ?? growthRate(speciesFor(presetTree(p, 1))), z:p.z ? [...p.z] : null, tint:null, bloom:null, fruit:null};
}
function recordFromTree(o){
  const p = presetFor(o), key = speciesFor(o), own = p?.rec;
  const base = PRESET_BY_NAME.get(o.look) || PRESETS.find(q=>q.ev === !!o.evergreen && speciesFor(presetTree(q, 1)) === key) || PRESETS[0];
  const r = {...startFrom(base), base:base.n, sp:own?.sp || base.gn, n:p && o.name === p.n ? o.name.slice(0, NAME_LENGTH - 9)+" (my own)" : o.name.slice(0, NAME_LENGTH),
    s:o.shape, h:o.height, w:o.spread, cb:crownBaseFt(o), d:o.density ?? .85, gr:treeGrowthRate(o), z:p?.z ? [...p.z] : null, tint:o.tint ? {...o.tint} : null, bloom:own?.bloom ?? null, fruit:own?.fruit ?? null};
  if(!!o.evergreen !== base.ev) r.ev = !!o.evergreen;
  if(o.train) r.train = JSON.parse(JSON.stringify(o.train));
  return r;
}
const SETTINGS = ["s", "h", "w", "cb", "d", "gr", "z", "tint", "bloom", "fruit"];
function openBuilder({edit, tree, base} = {}){
  const was = edit && (planTree(edit) || keptTrees.trees.find(r=>r.k === edit));
  const rec = was ? JSON.parse(JSON.stringify(was)) : tree ? recordFromTree(tree) : {n:"", sp:"", base:"", ...(base ? {base:base.n, sp:base.gn, ...startFrom(base)} : {})};
  byo = {rec, was, treeId:tree?.id ?? null, place:!was && !tree, touched:new Set(was || tree ? SETTINGS : []), other:!!rec.sp && !GENERA.has(rec.sp), q:"", season:"summer", changed:false, from:document.activeElement};
  closeLook();
  $("byoover").hidden = false;
  $("byosheet").innerHTML = builderHTML();
  drawBuilderParts();
  $("byosheet").scrollTop = 0;
  if(tree || was) $("byosheet").focus({preventScroll:true}); else $("byosheet").querySelector("[data-byo=n]").focus({preventScroll:true});
}
function closeBuilder(){
  if(!byo) return;
  const {from} = byo;
  byo = null; clearTimeout(byoTimer);
  $("byoover").hidden = true; $("byosheet").innerHTML = "";
  if(from?.isConnected) from.focus({preventScroll:true});
}
/* leaves at once when nothing was changed; else the first press asks */
function leaveBuilder(){
  const b = $("byosheet").querySelector("[data-byocancel]");
  if(!byo.changed || b.dataset.sure){ closeBuilder(); return; }
  b.dataset.sure = 1; b.textContent = "Discard changes"; b.classList.add("danger"); b.focus({preventScroll:true});
}
const byoEntry = ()=>byo.rec.base ? treeEntry({...byo.rec, n:byo.rec.n || "New tree"}, PRESET_BY_NAME.get(byo.rec.base) || PRESETS[0], GENERA) : null;
const byoStep = (n, title, hint, body, id)=>`<section class="byostep"><h2><i>${n}</i>${title}</h2>${hint ? `<p class="hint">${hint}</p>` : ""}<div${id ? ` data-part="${id}"` : ""}>${body}</div></section>`;
function builderHTML(){
  const {rec, was, place, treeId} = byo;
  const groups = presetGroups().map(G=>`<optgroup label="${G.label}">${G.genera.map(g=>`<option${g.name === rec.sp ? " selected" : ""}>${escapeHTML(g.name)}</option>`).join("")}</optgroup>`);
  return `<div class="byohead"><div><h1 id="byotitle">${was ? "Edit my tree" : treeId != null ? "Save as my own tree" : "Build your own tree"}</h1>
      <p class="sub">${was ? "Every one you have planted changes with it. Their places, planting years and planting sizes stay." : "Start from the closest tree in the library, then change what's different."}</p></div>
      <button class="ibtn big" data-byoclose title="Close (Esc)"><svg class="ic"><use href="#i-close"/></svg></button></div>
    <div class="byomain"><div class="byoform">
      ${byoStep(1, "Name", "", `<span class="inp byotext"><input type="text" data-byo="n" maxlength="${NAME_LENGTH}" value="${escapeHTML(rec.n)}" placeholder="What do you call it?" aria-label="Name"></span><p class="byoerr" data-err="n" hidden>Give it a name first.</p>`)}
      ${byoStep(2, "Species", "", `<select data-byo="sp" aria-label="Species"><option value="" ${rec.sp ? "" : "selected"} disabled>Choose a species</option>${groups.join("")}<option value="*" ${byo.other ? "selected" : ""}>Not listed…</option></select>
        <span class="inp byotext" data-othersp ${byo.other ? "" : "hidden"}><input type="text" data-byo="sp2" maxlength="${SPECIES_LENGTH}" value="${byo.other ? escapeHTML(rec.sp) : ""}" placeholder="Which species? For example, walnut" aria-label="Species name"></span><p class="byoerr" data-err="sp" hidden>Choose its species first.</p>`)}
      ${byoStep(3, "Looks most like", "It borrows this tree's leaves, branches and bark, and flowers and turns with it.", "", "base")}
      <div data-part="rest"></div></div>
      <div class="byoside"><figure><div class="bigpic" data-part="pic"></div><div class="seg byoseasons" role="group" aria-label="Season" data-part="seasons"></div></figure>
        <dl data-part="facts"></dl></div></div>
    <div class="byofoot">${was ? `<button class="btn danger" data-byodelete>Delete</button>` : ""}<span class="grow"></span><button class="btn" data-byocancel>Cancel</button>${
      place ? `<button class="btn" data-byosave="">Save</button><button class="btn solid" data-byosave="place">${libMode === "replace" ? "Save and use it" : "Save and place"}</button>` : `<button class="btn solid" data-byosave="">${was ? "Save changes" : "Save"}</button>`}</div>`;
}
const byoPart = k=>$("byosheet").querySelector(`[data-part="${k}"]`);
function drawBuilderParts(){ byoPart("base").innerHTML = baseHTML(); drawBaseList(); drawRest(); }
function baseHTML(){ return `<label class="search"><svg class="ic"><use href="#i-search"/></svg><input type="search" data-byoq value="${escapeHTML(byo.q)}" placeholder="Search all ${PRESETS.length} trees" aria-label="Search every tree"></label><div class="byobases"></div><p class="byoerr" data-err="base" hidden>Pick the tree it looks most like.</p>`; }
const BASES_SHOWN = 90;
function drawBaseList(){
  const {rec, q} = byo, words = q.toLowerCase().split(/\s+/).filter(Boolean), host = $("byosheet").querySelector(".byobases");
  let list = words.length ? PRESETS.filter(p=>{ const hay = (p.n+" "+p.sci+" "+p.gn).toLowerCase(); return words.every(w=>hay.includes(w)); }) : PRESETS.filter(p=>!GENERA.has(rec.sp) || p.gn === rec.sp);
  const found = list.length, cur = PRESET_BY_NAME.get(rec.base);
  /* the one in use leads, so it is never out of sight */
  if(cur && (!words.length || list.includes(cur))) list = [cur, ...list.filter(p=>p !== cur)];
  host.innerHTML = !rec.sp && !words.length ? `<p class="hint">Choose a species to see its trees, or search them all.</p>`
    : !found ? `<p class="hint">No tree matches.</p>`
    : list.slice(0, BASES_SHOWN).map(p=>`<button type="button" class="byobase" data-base="${escapeHTML(p.n)}" aria-pressed="${p.n === rec.base}" title="${escapeHTML(p.n)}"><img src="data:image/webp;base64,${TREE_PICTURES[p.n] || ""}" alt="" loading="lazy" decoding="async"><span>${escapeHTML(p.n)}</span></button>`).join("")
      + (found > BASES_SHOWN ? `<p class="hint">${found - BASES_SHOWN} more. Search to find them.</p>` : "");
}
const byoUnits = {h:[dli, fromDl], w:[dli, fromDl], cb:[dli, fromDl], gr:[v=>rateDl(v), v=>v/(metric() ? 30.48 : 12)], d:[v=>Math.round(v*100), v=>v/100]};
function byoSlide(label, key, min, max, step, unit){
  const [out] = byoUnits[key], at = `data-byo="${key}" min="${out(min)}" max="${out(max)}" step="${step}" value="${out(byo.rec[key])}" aria-label="${label}"`;
  return `<div class="sl"><div class="slh"><label>${label}</label>${numBox(at, unit)}</div><input type="range" ${at}></div>`;
}
const byoColor = (label, key, v)=>`<div class="byocolor"><span class="inp colr"><input type="color" data-byocolor="${key}" value="${hexCss(v)}" aria-label="${label}"></span><span>${label}</span></div>`;
const isSteady = t=>t.spring === t.summer && t.summer === t.fall && t.fall === t.winter;
function drawRest(){
  const p = byoEntry(), host = byoPart("rest"), {rec} = byo;
  if(!p){ host.innerHTML = ""; byoPart("seasons").innerHTML = ""; drawPreview(); return; }
  const t = seasonTint(presetTree(p, 1)), steady = p.ev && (byo.steady ?? isSteady(t)), flower = showOf(p), fruit = showOf(p, true);
  const tiles = shapesFor(p).map(k=>{ const sh = SHAPES[k], tb = 32 - 28*clamp(sh.base, .03, .5); return `<button type="button" class="tile" data-byoshape="${k}" aria-pressed="${k === rec.s}" title="${escapeHTML(sh.label)}"><svg viewBox="0 0 40 34" aria-hidden="true"><path d="${crownPath(sh.r, 20, 3, tb, 13, 20)}"/><line x1="20" y1="${tb.toFixed(1)}" x2="20" y2="32"/></svg><span>${SHAPE_TILES.find(x=>x[0] === k)[1]}</span></button>`; });
  const colors = steady ? byoColor("All year", "all", t.summer) : ["spring", "summer", "fall", ...(p.ev ? ["winter"] : [])].map(k=>byoColor(k[0].toUpperCase()+k.slice(1), k, t[k])).join("");
  const own = rec.tint || rec.bloom != null || rec.fruit != null, zone = (i, label)=>`<select data-byozone="${i}" aria-label="${label}"><option value="">Not sure</option>${Array.from({length:13}, (x, n)=>`<option ${rec.z?.[i] === n + 1 ? "selected" : ""}>${n + 1}</option>`).join("")}</select>`;
  host.innerHTML = byoStep(4, "Crown shape", tiles.length === 1 ? "This one only grows in its own shape. Size it below." : tiles.length < BROADLEAF_SHAPES.length ? "The shapes this kind of tree can take." : "", `<div class="tiles">${tiles.join("")}</div>`)
    + byoStep(5, "Size and growth", "", byoSlide("Mature height", "h", Math.min(1, rec.h), Math.max(100, rec.h), dstep(rec.h < 10 ? .5 : 1), lu()) + byoSlide("Mature width", "w", Math.min(1, rec.w), Math.max(80, rec.w), dstep(rec.w < 10 ? .5 : 1), lu())
      + byoSlide("Canopy starts at", "cb", 0, Math.max(.5, rec.h*.9), dstep(.5), lu()) + byoSlide("Growth when young", "gr", Math.min(1/12, rec.gr), Math.max(5, rec.gr), 1, rateU()+"/yr") + byoSlide("Leaf density", "d", .1, 1, 5, "%"))
    + byoStep(6, "Colors", "", (p.ev ? `<div class="swrow"><span>Same color all year</span><input type="checkbox" class="sw" data-byosteady ${steady ? "checked" : ""} aria-label="Same color all year"></div>` : "")
      + `<div class="byocolors">${colors}</div>${flower || fruit ? `<div class="byocolors">${flower ? byoColor("Flowers", "bloom", rec.bloom ?? p.bloom?.[1] ?? DEFAULT_BLOOM[flower.type][1]) : ""}${fruit ? byoColor("Fruit", "fruit", rec.fruit ?? p.fruit?.[0] ?? fruit.color[0]) : ""}</div>` : ""}
      <div class="btnrow"${own ? "" : " hidden"}><button class="btn ghost" data-byoreset>Use the look-alike's colors</button></div>`)
    + byoStep(7, "Hardiness zones", "Optional. They warn you when a tree won't make it through your winters.", `<div class="byozones">${zone(0, "Coldest zone")}<i>to</i>${zone(1, "Warmest zone")}</div>`);
  const seasons = [...(flower ? [["bloom", "In flower"]] : []), ["spring", "Spring"], ["summer", "Summer"], ["fall", "Fall"], ["winter", "Winter"]];
  if(!seasons.some(s=>s[0] === byo.season)) byo.season = "summer";
  byoPart("seasons").innerHTML = seasons.map(([k, label])=>`<button type="button" data-byoseason="${k}" aria-pressed="${k === byo.season}">${label}</button>`).join("");
  syncRanges(host);
  drawPreview();
}
const BYO_MONTHS = {spring:5, summer:7, fall:"fall", winter:1}, BYO_PICTURE = {width:800, height:600};
/* The tree as built so far. Drawn once the sliders rest, since a large tree takes a moment. */
function drawPreview(wait = 0){
  clearTimeout(byoTimer);
  const p = byoEntry(), el = byoPart("pic"), facts = byoPart("facts");
  if(!p){ el.innerHTML = `<p class="hint">Your tree shows up here.</p>`; facts.innerHTML = ""; return; }
  facts.innerHTML = [["Size", `${dl(p.h)} × ${uL(p.w)}`], ["Shade", shadeClass(p.d)], ["Growth", growthClass(p.gr)], ["In winter", p.ev ? "Evergreen" : "Drops its leaves"]].map(([a, b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join("");
  el.classList.add("wait");
  byoTimer = setTimeout(()=>{
    /* an evergreen's fall is the turn of September, as a maple's is the week before it drops */
    const m = p.ev && byo.season === "fall" ? 10 : BYO_MONTHS[byo.season];
    try{ el.innerHTML = `<img src="${byo.season === "bloom" ? presetPicture({...p, gn:"", bloom:p.bloom || DEFAULT_BLOOM[showOf(p).type]}, BYO_PICTURE) : presetInMonth(p, m, BYO_PICTURE)}" alt="Your tree, ${byo.season === "bloom" ? "in flower" : "in "+byo.season}">`; }
    catch(err){ console.warn("No picture for this tree", err); }
    el.classList.remove("wait");
    if(barkLoading()) barkReady().then(()=>{ if(byo && el.isConnected) drawPreview(); });
  }, wait || 30);
}
/* another look-alike refills whatever hasn't been set by hand */
function pickBase(name){
  const {rec, touched} = byo, p = PRESET_BY_NAME.get(name), before = PRESET_BY_NAME.get(rec.base);
  if(!p || p === before) return;
  const fresh = startFrom(p);
  rec.base = name; delete rec.train; delete rec.ev; delete byo.steady;
  for(const k of SETTINGS) if(!touched.has(k)) rec[k] = fresh[k];
  rec.cb = Math.min(rec.cb, rec.h*.9);
  const q = byoEntry();
  if(!shapesFor({...p, s:fresh.s}).includes(rec.s)) rec.s = fresh.s;
  if(rec.tint && before && before.ev !== p.ev) rec.tint = null;      // three seasons of color don't make four
  if(!showOf(q)) rec.bloom = null;
  if(!showOf(q, true)) rec.fruit = null;
  byo.changed = true;
  $("byosheet").querySelectorAll("[data-base]").forEach(b=>b.setAttribute("aria-pressed", b.dataset.base === name));
  $("byosheet").querySelector('[data-err="base"]').hidden = true;
  drawRest();
}
function saveBuilder(then){
  const {rec, was, treeId} = byo, miss = !rec.n.trim() ? "n" : !rec.sp.trim() ? "sp" : !rec.base ? "base" : null;
  $("byosheet").querySelectorAll("[data-err]").forEach(el=>{ el.hidden = el.dataset.err !== miss; });
  if(miss){
    const el = $("byosheet").querySelector({n:"[data-byo=n]", sp:byo.other ? "[data-byo=sp2]" : "[data-byo=sp]", base:"[data-byoq]"}[miss]);
    el.scrollIntoView({block:"center"}); el.focus({preventScroll:true});
    return;
  }
  const r = cleanTrees([{...rec, k:was?.k ?? newTreeKey(), t:Math.max(Date.now(), (was?.t ?? 0) + 1)}], SHAPES)[0], p = entryOf(r);
  const stored = keepTree(r, SHAPES), o = was || treeId == null ? null : S.objects.find(x=>x.id === treeId);
  keptTrees = readMyTrees(SHAPES);
  plantMyTree(r);
  let hit = [];
  if(was) hit = spreadEdit(was, r);
  else if(o){ becomeTree(o, p); delete o.gr; hit = [o]; }
  closeBuilder();
  for(const x of hit) rebuildObject(x);
  panelFor = null; drawPanel(); drawList(); updateSelection();
  if(hit.length) scheduleCompute();
  scheduleHist();
  const cur = selected();
  if(then === "place" && libMode === "replace" && cur?.type === "tree"){ closeLibrary(); applyPreset(cur, p); plantUsed("trees", p.k); toast("Now a " + p.n); }
  else if(then === "place"){ closeLibrary(); pendingPreset = p.k; setTool("tree"); toast("Click the yard to place the " + p.n); }
  else {
    if(!$("library").hidden) openFolder("trees/own");
    toast(!stored ? `Saved ${p.n} in this plan. This browser won't keep it for other yards.` : was ? `Saved ${p.n}${hit.length ? ` and changed ${hit.length === 1 ? "the one" : "all "+hit.length} in this yard` : ""}` : `${p.n} is in My trees`);
  }
}
/* the builder's own buttons wherever they stand in the library */
function builderClick(e){
  const ed = e.target.closest("[data-byoedit]");
  if(ed){ openBuilder({edit:ed.dataset.byoedit}); return true; }
  if(e.target.closest("[data-byonew]")){ openBuilder(); return true; }
  return false;
}
$("byosheet").addEventListener("click", e=>{
  const at = sel=>e.target.closest(sel), base = at("[data-base]"), shape = at("[data-byoshape]"), season = at("[data-byoseason]"), save = at("[data-byosave]"), del = at("[data-byodelete]");
  if(at("[data-byoclose],[data-byocancel]")) leaveBuilder();
  else if(base) pickBase(base.dataset.base);
  else if(shape){
    byo.rec.s = shape.dataset.byoshape; byo.touched.add("s"); byo.changed = true;
    $("byosheet").querySelectorAll("[data-byoshape]").forEach(b=>b.setAttribute("aria-pressed", b === shape));
    drawPreview();
  }
  else if(season){
    byo.season = season.dataset.byoseason;
    $("byosheet").querySelectorAll("[data-byoseason]").forEach(b=>b.setAttribute("aria-pressed", b === season));
    drawPreview();
  }
  else if(at("[data-byoreset]")){
    byo.rec.tint = byo.rec.bloom = byo.rec.fruit = null; delete byo.steady;
    for(const k of ["tint", "bloom", "fruit"]) byo.touched.delete(k);
    byo.changed = true; drawRest();
  }
  else if(save) saveBuilder(save.dataset.byosave);
  else if(del && !del.dataset.sure){ del.dataset.sure = 1; del.textContent = "Delete it? Planted ones stay"; }
  else if(del){
    const {was} = byo;
    deleteMyTree(was.k); closeBuilder(); panelFor = null; drawPanel();
    if(!$("library").hidden) openFolder(keptTrees.trees.length ? "trees/own" : "trees");
    toast(`${was.n} is out of My trees`);
  }
});
$("byosheet").addEventListener("input", e=>{
  const el = e.target, {byo:key, byocolor:color} = el.dataset, {rec, touched} = byo;
  if("byoq" in el.dataset){ byo.q = el.value.trim(); drawBaseList(); return; }
  byo.changed = true;
  if(key === "n"){ rec.n = el.value; if(el.value.trim()) $("byosheet").querySelector('[data-err="n"]').hidden = true; }
  else if(key === "sp" || key === "sp2"){
    if(key === "sp"){ byo.other = el.value === "*"; rec.sp = byo.other ? "" : el.value; }
    else rec.sp = el.value;
    const box = $("byosheet").querySelector("[data-othersp]");
    box.hidden = !byo.other;
    if(key === "sp2") return;
    if(byo.other){ box.querySelector("input").value = ""; box.querySelector("input").focus(); }
    $("byosheet").querySelector('[data-err="sp"]').hidden = true;
    byo.q = ""; $("byosheet").querySelector("[data-byoq]").value = "";
    /* the species' first tree stands in until a closer one is picked */
    if(!byo.other && PRESET_BY_NAME.get(rec.base)?.gn !== rec.sp) pickBase(PRESETS.find(p=>p.gn === rec.sp).n);
    drawBaseList();
  }
  else if(byoUnits[key]){
    const v = parseFloat(el.value), top = key === "cb" ? [0, rec.h*.9] : TREE_LIMITS[key];
    if(!Number.isFinite(v)) return;
    const was = rec.h;
    rec[key] = rnd(clamp(byoUnits[key][1](v), ...top), 3);
    touched.add(key);
    if(key === "h"){       // the trunk keeps its share of the height, and its slider's end moves with it
      rec.cb = rnd(Math.min(rec.cb*rec.h/was, rec.h*.9), 1);
      $("byosheet").querySelectorAll('[data-byo="cb"]').forEach(i=>{ i.max = dli(Math.max(.5, rec.h*.9)); i.value = dli(rec.cb); });
    }
    $("byosheet").querySelectorAll(`[data-byo="${key}"]`).forEach(i=>{ if(i !== el) i.value = byoUnits[key][0](rec[key]); });
    syncRanges(byoPart("rest"));
    drawPreview(220);
  }
  else if(color){
    const v = parseInt(el.value.slice(1), 16);
    if(color === "bloom" || color === "fruit") rec[color] = v;
    else {
      const t = rec.tint || seasonTint(presetTree(byoEntry(), 1));
      rec.tint = color === "all" ? {spring:v, summer:v, fall:v, winter:v} : {...t, [color]:v};
      if(!byoEntry().ev) rec.tint.winter = rec.tint.fall;
    }
    touched.add(color === "bloom" || color === "fruit" ? color : "tint");
    byoPart("rest").querySelector("[data-byoreset]").parentNode.hidden = false;
    /* show the season whose color is being set */
    const show = color === "all" ? byo.season : color === "fruit" ? "fall" : color;
    if(show !== byo.season){ byo.season = show; $("byosheet").querySelectorAll("[data-byoseason]").forEach(b=>b.setAttribute("aria-pressed", b.dataset.byoseason === show)); }
    drawPreview(120);
  }
  else if("byosteady" in el.dataset){
    const t = rec.tint || seasonTint(presetTree(byoEntry(), 1));
    byo.steady = el.checked; touched.add("tint");
    rec.tint = el.checked ? {spring:t.summer, summer:t.summer, fall:t.summer, winter:t.summer} : t;
    drawRest();
  }
  else if("byozone" in el.dataset){
    const i = +el.dataset.byozone, v = +el.value, both = $("byosheet").querySelectorAll("[data-byozone]");
    rec.z = v ? (rec.z ? [...rec.z] : [v, v]) : null;
    if(v){ rec.z[i] = v; if(rec.z[0] > rec.z[1]) rec.z[1 - i] = v; }
    both.forEach((b, n)=>{ b.value = rec.z ? rec.z[n] : ""; });
    touched.add("z");
  }
});
/* a number box settles on what was kept, when what was typed was out of range */
$("byosheet").addEventListener("change", e=>{ const u = byoUnits[e.target.dataset.byo]; if(u) e.target.value = u[0](byo.rec[e.target.dataset.byo]); });
$("byoover").addEventListener("keydown", e=>{ if(e.key === "Escape") leaveBuilder(); e.stopPropagation(); });

/* ---------- the library beside the bed ----------
   A small version in the designer's panel. It stands in the same folder, with
   the same search, filters, sorting and favorites as the full one. */
function drawPalette(top = false){
  const host = props.querySelector(".palette"), bar = props.querySelector(".palbar"), panel = props.querySelector(".palfilters");
  if(!design || !host) return;
  const K = LIB_KINDS.plants, at = libPlace.plants, c = K.context(), root = K.root, mine = shelfOf("plants", c), path = pathOf("plants", root, mine), folder = path[path.length - 1];
  const {shown, counts, active} = runFilters("plants", K, folder, c), live = f=>f.items.filter(p=>shown.has(p)), items = live(folder);
  const icons = !!prefs.palIcons, fits = fitsName("plants", c), sorts = [["", "Folder order"], ...K.sorts], sort = at.sort ? at.sort.k+":"+at.sort.dir : "";
  if(!sorts.some(s=>s[0] === sort)) sorts.push([sort, K.columns.find(col=>col.k === at.sort.k).label]);
  const held = bar.contains(document.activeElement) ? document.activeElement : null, again = held && Object.keys(held.dataset).map(k=>`[data-${k}="${CSS.escape(held.dataset[k])}"]`).join("");
  bar.innerHTML = `<nav class="palcrumbs" aria-label="Folders">${path.map((f, i)=>i < path.length - 1 ? `<button data-folder="${f.id}">${escapeHTML(f.label)}</button><svg class="ic" aria-hidden="true"><use href="#i-chev"/></svg>` : `<b aria-current="page">${escapeHTML(f.label)}</b>`).join("")}<span>${items.length}</span></nav>
    <div class="paltools"><button class="btn" data-palfilters="" aria-expanded="${!!design.filters}">Filters${active ? `<b>${active}</b>` : ""}</button>
      <select data-palsort="" aria-label="Sort">${sorts.map(([v, label])=>`<option value="${v}"${v === sort ? " selected" : ""}>${label}</option>`).join("")}</select>
      <div class="seg tiny" role="group" aria-label="View"><button data-palview="list" aria-pressed="${!icons}" title="List" aria-label="List"><svg class="ic"><use href="#i-list"/></svg></button><button data-palview="icons" aria-pressed="${icons}" title="Icons" aria-label="Icons"><svg class="ic"><use href="#i-grid"/></svg></button></div></div>
    ${active ? `<div class="paltags">${tagsHTML("plants", c)}</div>` : ""}`;
  if(again) bar.querySelector(again)?.focus({preventScroll:true});
  syncFilters(panel, "plants", counts, c);
  const small = (f, n)=>`<button class="palfolder" data-folder="${f.id}">${f.icon ? `<svg class="ic"><use href="#i-${f.icon}"/></svg>` : ""}<b>${escapeHTML(f.label)}</b><i>${n}</i></button>`;
  const kids = folder.kids.map(f=>({f, list:live(f)})).filter(k=>k.list.length);
  const tile = p=>libTile("plants", p.k, `data-stamp="${escapeHTML(p.k)}" aria-pressed="${design.stamp === p.k}"`, K.icon(p), p.n, icons ? plantSize(p).replace(/ tall · (.*) wide/, " × $1") : `${plantSize(p)} · ${bloomText(p)}`, c.here.get(p.k), "",
    c.cls && !p.sun.includes(c.cls) ? `<span class="pwarn" title="${escapeHTML(c.bed.name)} gets ${SUN_LABEL[c.cls].toLowerCase()} while plants grow; this wants ${sunNeeds(p).toLowerCase()}">${sunNeeds(p)}</span>` : "");
  const group = list=>`<div class="libcards">${list.map(tile).join("")}</div>`;
  const folders = (folder === root ? mine.map(f=>[f, live(f).length]).filter(([f, n])=>n).map(([f, n])=>small(f, n)).join("") : "") + kids.map(k=>small(k.f, k.list.length)).join("");
  let html = folders ? `<div class="palfolders">${folders}</div>` : "";
  if((K.query() || (active && !items.length)) && shown.size > items.length) html += `<button class="libmore" data-folder="${root.id}">${shown.size - items.length} more outside ${escapeHTML(folder.label)}. Show all plants</button>`;
  if(!items.length) html += `<p class="hint">${emptyText(K, folder)}</p>`;
  else if(at.sort || !kids.length) html += group(sorted(K, items, at.sort));
  else html += kids.map(({f, list})=>`<div class="palhead">${escapeHTML(f.label)}</div>${group(list)}`).join("");
  const scroll = host.scrollTop;
  host.className = "palette "+(icons ? "sz1" : "sz0");
  host.innerHTML = html + `<div class="palcompare">${compareBarHTML("plants")}</div>`;
  host.scrollTop = top ? 0 : scroll;
  if($("library").hidden) watchPictures(host);
}
/* typing, sliding or choosing in the panel's own browser; true when that was it */
function paletteInput(el){
  if(el.hasAttribute("data-plantsearch")) plib.q = el.value.trim().toLowerCase();
  else if("palsort" in el.dataset){ const [k, dir] = el.value.split(":"); libPlace.plants.sort = k ? {k, dir:+dir} : null; }
  else if(!filterInput("plants", el)) return false;
  drawPalette(true);
  return true;
}
function paletteClick(e){
  if(markClick("plants", e) || compareClick("plants", e)) return true;
  const fb = e.target.closest("[data-folder]"), vb = e.target.closest("[data-palview]");
  if(e.target.closest("[data-palfilters]")){ design.filters = !design.filters; props.querySelector(".palfilters").hidden = !design.filters; drawPalette(); return true; }
  if(vb){ prefs.palIcons = vb.dataset.palview === "icons"; savePrefs(); }
  else if(fb) libPlace.plants.at = fb.dataset.folder;
  else if(!filterClick("plants", e)) return false;
  drawPalette(true);
  return true;
}


/* ---------- lot plan, fence tiles and the north dial in the Lot pane ---------- */
const FENCE_ICONS = {
  picket:"M4 26h64M4 8v18M12 8v18M20 8v18M28 8v18M36 8v18M44 8v18M52 8v18M60 8v18M68 8v18M4 11h64",
  privacy:"M4 26h64M4 6h64v20M4 6v20M22 6v20M40 6v20M58 6v20",
  board:"M4 26h64M6 6v20M11 8v18M16 6v20M21 8v18M26 6v20M31 8v18M36 6v20M41 8v18M46 6v20M51 8v18M56 6v20M61 8v18M66 6v20",
  rail:"M4 26h64M8 8v18M36 8v18M64 8v18M4 13l64-2M4 20l64-1",
  chain:"M4 26h64M4 8v18M68 8v18M4 8l8 8 8-8 8 8 8-8 8 8 8-8 8 8 8-8M4 16l8 8 8-8 8 8 8-8 8 8 8-8 8 8 8-8",
  hedge:"M4 26h64M6 26c-2-6 0-16 6-17 3-4 9-3 12 0 4-3 10-3 13 1 4-3 10-2 13 2 5-2 10 1 11 6 2 3 1 6-1 8"
};
function drawFenceTiles(){
  const host = $("fencetiles");
  if(!host) return;
  host.innerHTML = Object.entries(FENCE_STYLES).map(([k,v])=>
    `<button type="button" data-fence="${k}" aria-pressed="${(S.fence.style||"picket") === k}">
      <svg viewBox="0 0 72 30" aria-hidden="true"><path d="${FENCE_ICONS[k] || FENCE_ICONS.picket}"/></svg>
      <span>${v.label}</span><b>${Math.round(v.dens*100)}%</b></button>`).join("");
}
$("fencetiles").addEventListener("click", e=>{
  const b = e.target.closest("button[data-fence]");
  if(!b) return;
  const sel = $("fencestyle");
  sel.value = b.dataset.fence;
  sel.dispatchEvent(new Event("change", {bubbles:true}));
  drawFenceTiles(); drawLotPlan();
});
function drawLotPlan(){
  const svg = $("lotsvg");
  if(!svg) return;
  const bb = bbox(S.boundary), W = 320, H = 210, pad = 44;
  const k = Math.min((W - pad*2)/Math.max(1,bb.w), (H - 50)/Math.max(1,bb.h));
  const ox = (W - bb.w*k)/2, oy = 22 + (H - 44 - bb.h*k)/2;
  const X = x=>ox + (x-bb.x0)*k, Y = y=>oy + (y-bb.y0)*k;
  const sides = ensureFenceSides();
  let h = `<polygon points="${S.boundary.map(q=>X(q.x).toFixed(1)+","+Y(q.y).toFixed(1)).join(" ")}" fill="rgba(147,184,122,.08)"/>`;
  for(const o of S.objects){
    if(o.type === "structure" && o.poly) h += `<polygon points="${worldPoly(o).map(q=>X(q.x).toFixed(1)+","+Y(q.y).toFixed(1)).join(" ")}" fill="rgba(236,231,218,.1)" stroke="rgba(236,231,218,.35)"/>`;
    if(o.type === "tree") h += `<circle cx="${X(o.x).toFixed(1)}" cy="${Y(o.y).toFixed(1)}" r="${Math.max(1.5, grown(o).spread/2*k).toFixed(1)}" fill="rgba(147,184,122,.18)" stroke="rgba(147,184,122,.5)"/>`;
    if(o.type === "bed") h += `<polygon points="${worldPoly({...o, poly:rectPoly(o.w,o.h)}).map(q=>X(q.x).toFixed(1)+","+Y(q.y).toFixed(1)).join(" ")}" fill="rgba(212,168,90,.18)"/>`;
  }
  const cx = X(bb.cx), cy = Y(bb.cy);
  const fenced = new Map(S.fence.on !== false ? fenceSegments().map(f=>[f.i, f]) : []);
  for(const e of boundaryEdges()){
    const f = fenced.get(e.i);
    h += `<line x1="${X(e.A.x).toFixed(1)}" y1="${Y(e.A.y).toFixed(1)}" x2="${X(e.B.x).toFixed(1)}" y2="${Y(e.B.y).toFixed(1)}" stroke="rgba(236,231,218,.45)" stroke-width="1.2" stroke-dasharray="4 3"/>`;
    if(f) h += `<line x1="${X(f.A.x).toFixed(1)}" y1="${Y(f.A.y).toFixed(1)}" x2="${X(f.B.x).toFixed(1)}" y2="${Y(f.B.y).toFixed(1)}" stroke="#D4A85A" stroke-width="3" stroke-linecap="round"/>`;
    if(e.len < 1) continue;
    let mx = X((e.A.x+e.B.x)/2), my = Y((e.A.y+e.B.y)/2);
    const dx = mx - cx, dy = my - cy, dl = Math.hypot(dx,dy) || 1;
    mx += dx/dl*16; my += dy/dl*13;
    const t = uL(e.len), tw = t.length*6.6 + 12;
    h += `<rect x="${(mx-tw/2).toFixed(1)}" y="${(my-8).toFixed(1)}" width="${tw.toFixed(1)}" height="16" rx="8" fill="#1B2320" stroke="#2C3631"/>`
      + `<text x="${mx.toFixed(1)}" y="${(my+4).toFixed(1)}" text-anchor="middle" fill="#ECE7DA" font-family="Geist Mono,monospace" font-size="11">${t}</text>`;
  }
  for(const q of S.boundary) h += `<circle cx="${X(q.x).toFixed(1)}" cy="${Y(q.y).toFixed(1)}" r="4.5" fill="#141A17" stroke="#ECE7DA" stroke-width="1.4"/>`;
  const na = -S.north;
  h += `<g transform="translate(${W-16} ${H-18}) rotate(${na})"><path d="M0 -12l4 10h-8z" fill="#D4A85A"/></g><text x="${W-16}" y="${H-2}" text-anchor="middle" fill="#A6A89A" font-family="Geist,sans-serif" font-size="9.5">N</text>`;
  svg.innerHTML = h;
  const n = boundaryEdges().length, on = fenced.size, part = [...fenced.values()].filter(f=>f.partial).length;
  const run = Math.round([...fenced.values()].reduce((t,f)=>t+f.len, 0));
  $("lotfenced").textContent = on === 0 ? "No fence"
    : (on === n && !part ? `Fenced: all ${n} sides` : `Fenced: ${on} of ${n} sides${part ? `, ${part} in part` : ""}`) + ` · ${uL(run)}`;
}
function drawNorthDial(){
  const d = $("northdial");
  if(d) d.innerHTML = `<circle cx="22" cy="22" r="19" fill="none" stroke="#2C3631" stroke-width="1.5"/>
    <g transform="rotate(${-S.north} 22 22)"><path d="M22 6l4 12h-8z" fill="#D4A85A"/><text x="22" y="37" text-anchor="middle" fill="#7C8074" font-family="Geist,sans-serif" font-size="8">N</text></g>`;
}
$("date").addEventListener("input", e=>{ S.date = e.target.value || S.date; afterDateChange(); });
document.querySelectorAll("[data-jump]").forEach(b=>b.addEventListener("click", ()=>{
  S.date = S.date.slice(0,4)+"-"+b.dataset.jump;
  $("date").value = S.date;
  afterDateChange();
}));
function afterDateChange(){
  edgeCache.key = null;
  const {rise, set} = dayEdges();
  S.minutes = clamp(S.minutes, Math.round(rise), Math.round(set));
  buildArc();
  const leaf = leafKey();
  if(leaf !== lastLeaf){ lastLeaf = leaf; rebuildAll(); }
  else {
    for(const o of S.objects){
      const m = o.type === "tree" && meshes.get(o.id);
      if(m) trees.setSeason(m, seasonNow(o));
    }
    regrowTrees();
    rebuildPlantings(true);
  }
  syncYears();
  if(S.sel != null && selected()?.type === "tree"){ const gr = props.querySelector(".growbox"); if(gr) gr.innerHTML = growthHTML(selected()); }
  scheduleCompute();
  syncLocationUI();
  markDirty();
}
/* ---------- looking ahead: the plan's year against today's ---------- */
function yearsAhead(){ return +S.date.slice(0,4) - +todayISO().slice(0,4); }
function setYearsAhead(n){
  n = clamp(Math.round(n), -30, 60);
  const y = +todayISO().slice(0,4) + n;
  let md = S.date.slice(5);
  if(md === "02-29") md = "02-28";
  S.date = y + "-" + md;
  $("date").value = S.date;
  afterDateChange();
  scheduleHist();
}
function syncYears(){
  const n = yearsAhead(), el = $("yrlbl");
  if(!el) return;
  el.innerHTML = `<b>${S.date.slice(0,4)}</b>`;
  el.title = n === 0 ? "This year" : n > 0 ? `${n} year${n === 1 ? "" : "s"} from now` : `${-n} year${n === -1 ? "" : "s"} ago`;
  document.querySelectorAll("#yearset button[data-yset]").forEach(b=>b.setAttribute("aria-pressed", +b.dataset.yset === n));
  const planted = S.objects.some(o=>o.type === "tree" && o.planted);
  $("yearsahead").classList.toggle("muted", !planted);
  $("yearsahead").title = planted ? "Trees with a planting year grow to their size in this year"
    : "Give a tree a planting year (in its panel) to watch it grow";
}
$("yearsahead").addEventListener("click", e=>{
  const step = e.target.closest("[data-ystep]"), set = e.target.closest("[data-yset]");
  if(step) setYearsAhead(yearsAhead() + +step.dataset.ystep);
  if(set) setYearsAhead(+set.dataset.yset);
});
$("playbtn").addEventListener("click", e=>{
  e.stopPropagation();
  playing = !playing;
  $("playbtn").innerHTML = `<svg class="ic fill"><use href="#i-${playing?"pause":"play"}"/></svg>`;
  if(playing){
    const {rise, set} = dayEdges();
    if(S.minutes < rise || S.minutes >= set) S.minutes = rise;
    playTimer = setInterval(()=>{
      const e = dayEdges();
      S.minutes += 4;
      if(S.minutes > e.set) S.minutes = e.rise;
      markDirty();
    }, 55);
  } else clearInterval(playTimer);
});
function bindNum(id, apply){
  const el = $(id);
  if(el) el.addEventListener("input", e=>{
    const v = parseFloat(e.target.value);
    if(!isNaN(v)){ typingIn = el.type === "number" ? el : null; apply(v); typingIn = null; }
  });
}
/* a number box and its slider show the same value; the box being typed in is left alone until it is done */
let typingIn = null;
function setPair(box, slider, v){
  for(const el of [$(box), $(slider)]) if(el !== typingIn) el.value = v;
  syncRanges($(slider).parentNode);
}
const settlePair = (box, slider, get)=>$(box).addEventListener("change", ()=>setPair(box, slider, get()));
function setNorth(v){
  S.north = ((Math.round(v)%360)+360)%360;
  setPair("northnum", "north", S.north);
  compassKey = null;
  drawNorthDial();
  scheduleCompute(); panelFor = null; drawPanel(); drawList(); markDirty();
}
bindNum("north", setNorth);
bindNum("northnum", setNorth);
settlePair("northnum", "north", ()=>S.north);
bindNum("tz",  v=>{ S.tz = clamp(v, -12, 14); locationChanged(); });
bindNum("grid", v=>{ S.grid = Math.max(1, rnd(fromDl(v), 2)); buildGrid(); markDirty(); scheduleHist(); });
bindNum("yardw", v=>{ const b = yardBounds(); scalePolyTo(S.boundary, clamp(fromDl(v),10,900), b.h);
                      afterBoundaryChange(true); panelFor = null; drawPanel(); });
bindNum("yardh", v=>{ const b = yardBounds(); scalePolyTo(S.boundary, b.w, clamp(fromDl(v),10,900));
                      afterBoundaryChange(true); panelFor = null; drawPanel(); });
bindNum("fenceh", v=>{ S.fence.height = clamp(rnd(fromDl(v), 2),0,12); buildFence(); scheduleCompute(); markDirty(); });
function setFenceD(v){
  S.fence.density = clamp(v,0,1);
  setPair("fenced", "fenced2", S.fence.density);
  scheduleCompute();
}
bindNum("fenced", setFenceD);
bindNum("fenced2", setFenceD);
settlePair("fenced", "fenced2", ()=>S.fence.density);
function setMins(v){
  S.fullSun = clamp(v,1,14);
  setPair("mins", "mins2", S.fullSun);
  for(const st of bedStats.values()){
    let good = 0;
    st.grid.forEach((x, i)=>{ if(st.mask[i] && x >= S.fullSun) good++; });
    st.pct = Math.round(100*good/st.inside);
  }
  refreshHeat(); panelFor = null; drawPanel(); drawList(); markDirty();
}
bindNum("mins", setMins);
bindNum("mins2", setMins);
settlePair("mins", "mins2", ()=>S.fullSun);
$("fencestyle").innerHTML = Object.entries(FENCE_STYLES)
  .map(([k,v])=>`<option value="${k}">${v.label}</option>`).join("");
$("fencestyle").addEventListener("change", e=>{
  S.fence.style = e.target.value;
  const st = FENCE_STYLES[S.fence.style];
  S.fence.density = st.dens;
  $("fenced").value = st.dens; $("fenced2").value = st.dens;
  buildFence(); scheduleCompute(); markDirty();
  drawFenceTiles(); syncRanges(document);
  toast(st.label + " — blocks about " + Math.round(st.dens*100) + "% of direct sun");
});
/* Draw a fence anywhere: the same as Add to yard → Fence, dropped mid-lot. */
$("fencedraw").addEventListener("click", ()=>{
  const c = polyCentroid(S.boundary);
  addObject("fence", snapPt(c));
});
/* Turn the property-line fence into fence objects that can be reshaped like
   a driveway: each continuous run of fenced sides becomes one fence. */
$("fenceconvert").addEventListener("click", ()=>{
  if(!S.fence.on){ toast("The property fence is off. Turn on some sides first, or draw a fence."); return; }
  const segs = fenceSegments();
  if(!segs.length){ toast("No fenced sides to convert."); return; }
  const runs = [];
  for(const sg of segs){
    const last = runs[runs.length-1], end = last && last[last.length-1];
    if(end && Math.hypot(end.x - sg.A.x, end.y - sg.A.y) < .05) last.push({x:sg.B.x, y:sg.B.y});
    else runs.push([{x:sg.A.x, y:sg.A.y}, {x:sg.B.x, y:sg.B.y}]);
  }
  /* a run that ends where the first began closes the loop: join them */
  if(runs.length > 1){
    const a = runs[0], z = runs[runs.length-1];
    if(Math.hypot(z[z.length-1].x - a[0].x, z[z.length-1].y - a[0].y) < .05){ runs[0] = z.concat(a.slice(1)); runs.pop(); }
  }
  pushHist();
  for(const pts of runs){
    const c = bbox(pts);
    const o = {id:nid(), type:"fence", name:"Fence", x:c.cx, y:c.cy, rot:0, style:S.fence.style,
               height:S.fence.height, density:S.fence.density, poly:pts.map(p=>({x:p.x-c.cx, y:p.y-c.cy}))};
    S.objects.push(o); rebuildObject(o);
  }
  ensureFenceSides().fill(false);
  S.fence.spans.fill(null);
  buildFence(); scheduleCompute(); drawFenceEdges(); drawList(); markDirty(); scheduleHist();
  toast(`${runs.length} fence${runs.length === 1 ? "" : "s"} you can reshape: select one, then Reshape fence.`);
});
$("fenceall").addEventListener("click", ()=>{
  S.fence.on = true;
  ensureFenceSides().fill(true);
  S.fence.spans.fill(null);
  buildFence(); scheduleCompute(); drawFenceEdges(); markDirty();
});
$("fencenone").addEventListener("click", ()=>{
  ensureFenceSides().fill(false);
  buildFence(); scheduleCompute(); drawFenceEdges(); markDirty();
});
$("dst").addEventListener("change", e=>{ S.autoDST = e.target.checked; locationChanged(); });
$("snap").addEventListener("change", e=>{ S.snap = e.target.checked; scheduleHist(); });
$("showgrid").addEventListener("change", e=>{ S.showGrid = e.target.checked; buildGrid(); markDirty(); scheduleHist(); });
$("heat").addEventListener("change", e=>{
  S.heat = e.target.checked;
  if(!S.heat){ heat = null; refreshHeat(); markDirty(); }
  scheduleCompute();
});
$("leaf").addEventListener("change", e=>{ S.leafSeason = e.target.checked; lastLeaf = null; afterDateChange(); });
document.querySelectorAll("[data-lotmap]").forEach(b=>b.addEventListener("click", openLotMap));
document.querySelectorAll("[data-setup]").forEach(b=>b.addEventListener("click", ()=>openSetup()));
$("editBoundary").addEventListener("click", ()=>{
  select(BOUNDARY);
  nodeEdit = true;
  setView("vplan");
  panelFor = null; drawPanel(); markDirty();
  if(window.innerWidth <= 1020) openSheet(true);
  toast("Drag the corners, or tap a length to type it");
});
$("slopeon").addEventListener("change", e=>{
  S.slope.on = e.target.checked;
  if(!S.slope.on && S.sel === SLOPE) select(null);
  landChanged();
  if(S.slope.on && !S.slope.lines.length && !S.slope.pins.length) enterSlope();
});
$("slopeshape").addEventListener("click", enterSlope);
$("gridReferenceButton").addEventListener("click", ()=>{
  select(BOUNDARY);
  if(window.innerWidth <= 1020) openSheet(true);
  $("boundary-grid-controls").scrollIntoView({block:"nearest"});
});
$("rectBoundary").addEventListener("click", ()=>{
  const b = yardBounds();
  S.boundary = rectPoly(Math.max(10, Math.round(b.w)), Math.max(10, Math.round(b.h)));
  S.boundaryLabels = []; S.boundaryImage = null; S.gridFrame = null;
  activeNode = null; panelFor = null;
  afterBoundaryChange(true); drawPanel(); drawList();
  toast("Outline squared off");
});
/* boxes with text of their own to undo; sliders, switches and menus have none */
const writing = el=>el.tagName === "TEXTAREA" || (el.tagName === "INPUT" && !/^(range|checkbox)$/.test(el.type));
document.addEventListener("keydown", e=>{
  if(e.defaultPrevented || window.PropertyImageImport?.isOpen()) return;
  const mod = e.ctrlKey || e.metaKey;
  if(mod && (e.key === "z" || e.key === "Z")){
    if(writing(e.target)) return;
    e.preventDefault();
    e.shiftKey ? redo() : undo();
    return;
  }
  if(mod && (e.key === "y" || e.key === "Y")){
    if(writing(e.target)) return;
    e.preventDefault(); redo(); return;
  }
  if(mod && (e.key === "s" || e.key === "S")){ e.preventDefault(); savePlan(); return; }
  if(mod) return;
  if(/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
  if($("modal").classList.contains("on")) return;
  if(document.body.classList.contains("photo")){ if(e.key === "Escape") exitPhoto(); return; }
  if(houseEd){ houseKey(e); return; }
  if(nodeEdit && activeNode != null && e.key.startsWith("Arrow") && $("library").hidden){
    /* nudge the picked corner: a tenth of a foot, or a foot with Shift */
    const o = selected(), step = e.shiftKey ? 1 : .1, mv = {ArrowLeft:[-step, 0], ArrowRight:[step, 0], ArrowUp:[0, -step], ArrowDown:[0, step]}[e.key];
    if(mv && isPoly(o) && o.poly[activeNode] && !S.locked && !o.locked){
      e.preventDefault();
      const w = worldPoly(o)[activeNode] || (o.type === "boundary" ? S.boundary[activeNode] : null);
      if(w){
        /* along the screen's axes in plan view */
        const a = -orbit.az*DEG, dx = mv[0]*Math.cos(a) - mv[1]*Math.sin(a), dy = mv[0]*Math.sin(a) + mv[1]*Math.cos(a);
        o.poly[activeNode] = localOf(o, w.x + dx, w.y + dy);
        if(o.type === "boundary") afterBoundaryChange(true); else { queueRebuild(o); updateSelection(); scheduleCompute(); }
        panelFor = null; drawPanel(); markDirty();
      }
      return;
    }
  }
  if(byo) return;
  if(look){ if(e.key === "Escape") closeLook(); return; }
  if(!$("library").hidden){ if(e.key === "Escape") closeLibrary(); return; }
  if(obsMode){
    if(e.key === "Escape"){ e.preventDefault(); if(flying()) setObsMode("orbit"); else exitObserve(); return; }
    if(e.key === "o" || e.key === "O"){ exitObserve(); return; }
    if(flying()) return;
    if(e.key === "Delete" || e.key === "Backspace" || e.key === "f" || e.key === "F") return;
  } else {
    if(e.key === "o" || e.key === "O"){ enterObserve(); return; }
    if(e.key === "l" || e.key === "L"){ setLocked(!S.locked); return; }
  }
  if(e.key === "p" || e.key === "P"){ enterPhoto(); return; }
  if(e.key === "Escape"){
    if(!addMenu.hidden){ showAddMenu(false); return; }
    if(design){
      if(tool !== "select"){ setTool("select"); return; }
      if(design.stamp){ setStamp(null); return; }
      if(design.sel != null){ design.sel = null; updatePlantRing(); panelFor = null; drawPanel(); return; }
      exitDesign(); return;
    }
    if(nodeEdit){ nodeEdit = false; activeNode = null; panelFor = null; drawPanel(); markDirty(); return; }
    if(slopeUI.adding){ slopeAdd(null); return; }
    if(slopeUI.pick){ slopePick(null); return; }
    if(tool !== "select"){ setTool("select"); return; }
    if(S.sel != null){ select(null); openSheet(false); markDirty(); return; }
  }
  if(design){
    /* while designing, Delete only ever removes a plant, never the bed */
    if(e.key === "Delete" || e.key === "Backspace"){ if(design.sel != null) removePlant(design.sel); e.preventDefault(); return; }
  }
  else if((e.key === "Delete" || e.key === "Backspace") && nodeEdit){
    /* while reshaping, Delete only ever removes a corner, never the whole item */
    e.preventDefault();
    if(activeNode != null) removeNode(activeNode);
    else if(!e.repeat) toast(`Click a ${isOpenPath(selected()) ? "post" : "corner"} to delete it. To delete the whole thing, finish reshaping first.`);
  }
  else if((e.key === "Delete" || e.key === "Backspace") && S.sel != null && S.sel !== BOUNDARY){
    e.preventDefault();
    if(S.locked){ lockedHint(); return; }
    removeSelected();
  }
  if(e.key === "1") setView("vplan");
  if(e.key === "2") setView("v3d");
  if(e.key === "3") setView("veye");
  if(e.key === "0") fitYard();
  if(e.key === "f" || e.key === "F") focusSelection();
  if(e.key === "g" || e.key === "G"){ setSimple(!S.simple); return; }
  const nud = {ArrowLeft:[-1,0], ArrowRight:[1,0], ArrowUp:[0,-1], ArrowDown:[0,1],
               a:[-1,0], d:[1,0], w:[0,-1], s:[0,1]}[e.key];
  if(nud){ nudge(nud[0], nud[1]); e.preventDefault(); }
});
function openSheet(on){
  $("inspector").classList.toggle("open", on);
  document.body.classList.toggle("sheetopen", on);
  $("closesheet").style.display = on ? "block" : "none";
}
$("sheetbtn").addEventListener("click", ()=>openSheet(!$("inspector").classList.contains("open")));
$("closesheet").addEventListener("click", ()=>openSheet(false));
$("inspclose").addEventListener("click", ()=>{ nodeEdit = false; activeNode = null; exitDesign(true); select(null); openSheet(false); markDirty(); });

/* ============================================================ modal -------- */
function askUser(title, msg, buttons){
  const box = $("modal");
  $("modaltitle").textContent = title;
  $("modalmsg").textContent = msg;
  const host = $("modalbtns");
  host.innerHTML = "";
  const close = ()=>{ box.classList.remove("on"); document.removeEventListener("keydown", onKey, true); };
  buttons.forEach(b=>{
    const el = document.createElement("button");
    el.className = "btn" + (b.kind ? " " + b.kind : "");
    el.textContent = b.label;
    el.addEventListener("click", ()=>{ close(); if(b.run) b.run(); });
    host.appendChild(el);
  });
  const onKey = e=>{
    if(e.key === "Escape"){ e.stopPropagation(); close(); }
  };
  document.addEventListener("keydown", onKey, true);
  box.classList.add("on");
  const last = host.lastElementChild;
  if(last) last.focus();
}
$("modal").addEventListener("pointerdown", e=>{ if(e.target.id === "modal") $("modal").classList.remove("on"); });

/* ============================================================ plan file ---- */
/* Hand the viewer a file. Inside the claude.ai viewer, pages can't start
   downloads themselves: the `downloads` capability asks the viewer to
   confirm instead. Anywhere else (a local copy, the dev server) a plain
   download link does the job. Resolves "saved", "declined" or "failed". */
let downloadsNs = null;
function downloadsCapability(){
  downloadsNs ??= (window.claude?.use ? window.claude.use("downloads").catch(()=>null) : Promise.resolve(null));
  return downloadsNs;
}
async function offerFile(filename, data){
  const dl = await downloadsCapability();
  if(dl){
    try{ await dl.save({filename, data}); return "saved"; }
    catch(err){
      if(err?.code === "declined") return "declined";
      if(err?.code === "rate_limited"){ toast("A save is already waiting for your answer"); return "failed"; }
      if(!["unavailable","not_granted","capability_disabled","capability_removed"].includes(err?.code)){
        toast("The file couldn't be saved here"); return "failed";
      }
    }
  }
  const blob = data instanceof Blob ? data : new Blob([data]);
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href), 1500);
  return "saved";
}
downloadsCapability();
/* Download a copy of the plan as a .json file. */
async function savePlan(){
  const res = await offerFile(fileName(S.title), JSON.stringify(S,null,2));
  if(res !== "saved") return false;
  savedMark = JSON.stringify(S);
  if(!plan) markSaved(true);
  toast("Copy downloaded");
  return true;
}

/* ---------- named plans and autosave ----------
   A plan you create or open is "the current plan": it keeps a copy in this
   browser and, where the browser allows, writes to a .json file you chose.
   Changes save every 10 minutes (and on Save now). Between autosaves a
   recovery copy is kept each minute in this browser, so closing the tab or
   a crash loses at most a minute. The sample yard has no plan until you
   name it. */
const AUTOSAVE_MS = 10*60*1000;
let plan = null;                 // {id, handle} or null for the unnamed sample yard
let fileState = "ok";            // "ok" | "needs-permission" | "error"
let lastSaved = 0, nextAutosave = Date.now() + AUTOSAVE_MS, recoveryKey = null;
const planDirty = ()=>savedKey !== saveKey(S);
const clock = t=>new Date(t).toLocaleTimeString([], {hour:"numeric", minute:"2-digit"});

/* Save the current plan: its file (when it has one) and its browser copy.
   `fromClick` lets the browser ask for file permission again after a reload. */
async function persistPlan(fromClick, opts = {}){
  if(!plan) return false;
  const json = JSON.stringify(S, null, 2), key = saveKey(S);
  let ok = true;
  if(plan.handle && opts.file !== false){
    try{
      if(await filePermission(plan.handle, fromClick) === "granted"){ await writeFile(plan.handle, json); fileState = "ok"; }
      else { fileState = "needs-permission"; ok = false; }
    }catch(err){ console.warn("plan file", err); fileState = "error"; ok = false; }
  }
  try{
    const rec = {id:plan.id, name:S.title || "Backyard", updated:Date.now(), data:json,
                 handle:plan.handle || null, file:plan.handle?.name || null};
    /* a browser that can't store the file handle still keeps the plan */
    try{ await store.putPlan(rec); }
    catch(err){ if(err?.name !== "DataCloneError") throw err; await store.putPlan({...rec, handle:null}); }
    await store.setMeta("last", plan.id);
    await store.delMeta("recovery");
    recoveryKey = key;
  }catch(err){
    console.warn("browser copy", err);
    if(!plan.handle){ toast("This browser won't let the page keep plans. Use Download a copy."); ok = false; }
  }
  if(ok || plan.handle && fileState === "ok"){ savedKey = key; everSaved = true; lastSaved = Date.now(); savedMark = JSON.stringify(S); }
  syncProject(); drawRecent();
  return ok;
}
/* A minute-by-minute safety copy in this browser, separate from autosave. */
async function keepRecovery(){
  if(practice) return;           // the practice yard isn't anyone's work
  const key = saveKey(S);
  if(!planDirty() || key === recoveryKey) return;
  recoveryKey = key;
  try{ await store.setMeta("recovery", {planId:plan?.id ?? null, updated:Date.now(), data:JSON.stringify(S)}); }catch{ /* storage off */ }
}
function autosaveTick(){
  const now = Date.now();
  if(now >= nextAutosave){
    nextAutosave = now + AUTOSAVE_MS;
    if(plan && planDirty()) persistPlan(false);
  }
  keepRecovery();
  syncProject();
}
setInterval(autosaveTick, 60*1000);
document.addEventListener("visibilitychange", ()=>{ if(document.visibilityState === "hidden") keepRecovery(); });

/* Make `data` the current plan. */
async function switchTo(data, p, message){
  if(plan && planDirty()) await persistPlan(false);
  loadState(data, true);
  plan = p; fileState = "ok";
  hist.stack = []; hist.i = -1;
  await persistPlan(false, {file:false});
  pushHist();
  nextAutosave = Date.now() + AUTOSAVE_MS;
  if(message) toast(message);
}

/* ---------- the name-your-plan dialog ---------- */
let dlg = null;   // {mode:"new"|"saveas", tour}
function openPlanDialog(mode, opts = {}){
  dlg = {mode, ...opts};
  const files = canUseFiles();
  $("pdopt-file").hidden = !files;
  document.querySelector(`#plandlg input[value="${files ? "file" : "browser"}"]`).checked = true;
  $("plandlgtitle").textContent = mode === "new" ? "Name your new plan" : "Save this plan";
  $("plandlgmsg").textContent = (opts.yard ? "This opens as a new plan. " : mode === "new" ? "Start from an empty lot. " : "")
    + (files ? "Choose a file to keep it in, or keep it in this browser." : "It's kept in this browser, and you can download a copy any time.")
    + " It saves itself every 10 minutes.";
  $("plandlgok").textContent = mode === "new" ? "Create plan" : "Save plan";
  $("plandlgname").value = opts.yard ? opts.yard.label.split(",")[0].slice(0, 40) : mode === "new" ? "" : (S.title && S.title !== "Backyard" ? S.title : "");
  $("plandlg").hidden = false;
  setTimeout(()=>$("plandlgname").focus(), 30);
}
function closePlanDialog(){ $("plandlg").hidden = true; dlg = null; }
$("plandlgcancel").addEventListener("click", closePlanDialog);
$("plandlg").addEventListener("pointerdown", e=>{ if(e.target.id === "plandlg") closePlanDialog(); });
$("plandlg").addEventListener("keydown", e=>{ e.stopPropagation(); if(e.key === "Escape") closePlanDialog(); });
$("plandlgbox").addEventListener("submit", async e=>{
  e.preventDefault();
  if(!dlg) return;
  const name = $("plandlgname").value.trim().slice(0, 40);
  if(!name){ $("plandlgname").focus(); return; }
  const where = document.querySelector('#plandlg input[name="pdwhere"]:checked')?.value;
  let handle = null;
  if(where === "file" && canUseFiles()){
    /* the picker has to open straight from the click */
    try{ handle = await pickSaveFile(name); if(!handle) return; }
    catch(err){ console.warn(err); toast("Files can't be written from here, so it's kept in this browser"); }
  }
  const {mode, tour:withTour, yard, photos} = dlg;
  closePlanDialog();
  if(plan && planDirty()) await persistPlan(false);
  if(mode === "new") startBlankYard();
  const house = yard && fillYard(yard);
  S.title = name;
  plan = {id:newPlanId(), handle}; fileState = "ok";
  hist.stack = []; hist.i = -1; pushHist();
  nextAutosave = Date.now() + AUTOSAVE_MS;
  const ok = await persistPlan(true);
  syncProject();
  if(ok) toast(handle ? `Saved to ${handle.name}. Autosaves every 10 minutes.` : `“${name}” saved in this browser. Autosaves every 10 minutes.`);
  if(yard){
    propertySetup.reset(); propertySetup.close();
    toast("Your yard is built. Drag anything that looks off, or turn on Aerial photo below to check it.");
    if(photos && house) openHouseEditor(house, yardFrontWall(house));
  }
  if(mode === "new" && withTour) startYardGuide(!!yard);
});

/* ---------- recent plans ---------- */
async function drawRecent(){
  const host = $("recentplans");
  if(!host) return;
  let list = [];
  try{ list = await store.listPlans(); }catch{ host.innerHTML = `<p class="hint">This browser isn't keeping plans for this page.</p>`; return; }
  if(!list.length){ host.innerHTML = `<p class="hint">Plans you name and save show up here.</p>`; return; }
  host.innerHTML = list.slice(0, 12).map(r=>`<div class="rp${plan?.id === r.id ? " on" : ""}">
      <button class="rpopen" data-open="${r.id}"><b>${escapeHTML(r.name)}</b>
        <span>${r.file ? escapeHTML(r.file) + " · on this computer" : "In this browser"} · ${new Date(r.updated).toLocaleDateString([], {month:"short", day:"numeric"})} ${clock(r.updated)}</span></button>
      <button class="ibtn rpdel" data-forget="${r.id}" title="Remove from this list" aria-label="Remove ${escapeHTML(r.name)} from this list"><svg class="ic"><use href="#i-close"/></svg></button>
    </div>`).join("");
}
$("recentplans").addEventListener("click", async e=>{
  const op = e.target.closest("[data-open]"), fg = e.target.closest("[data-forget]");
  if(op){
    const rec = await store.getPlan(op.dataset.open).catch(()=>null);
    if(!rec) return;
    if(plan?.id === rec.id){ toast(`“${rec.name}” is already open`); return; }
    let data = JSON.parse(rec.data), from = "this browser";
    if(rec.handle){
      try{ if(await filePermission(rec.handle, true) === "granted"){ data = JSON.parse(await readFile(rec.handle)); from = rec.handle.name; } }
      catch{ /* file moved or unreadable: the browser copy will do */ }
    }
    await switchTo(data, {id:rec.id, handle:rec.handle || null}, `Opened “${rec.name}” from ${from}`);
  }
  if(fg){
    const id = fg.dataset.forget;
    const rec = await store.getPlan(id).catch(()=>null);
    if(!rec) return;
    askUser("Remove from Recent plans?", rec.file
        ? `“${rec.name}” leaves this list. The file ${rec.file} on your computer is not deleted.`
        : `“${rec.name}” is only kept in this browser, so this deletes it. Download a copy first if you want to keep it.`,
      [{label:"Cancel"}, {label:"Remove", kind:"danger", run:async ()=>{
        await store.delPlan(id).catch(()=>{});
        if(plan?.id === id){ plan = null; everSaved = false; await store.delMeta("last").catch(()=>{}); syncProject(); }
        drawRecent();
      }}]);
  }
});

/* ---------- opening ---------- */
async function openPlan(){
  if(!canUseFiles() || !window.showOpenFilePicker){ $("fileinput").click(); return; }
  let h;
  try{ h = await pickOpenFile(); }catch{ $("fileinput").click(); return; }
  if(!h) return;
  let data;
  try{ data = JSON.parse(await readFile(h)); if(!data.objects) throw new Error("not a plan"); }
  catch{ toast("That file isn't a yard plan"); return; }
  /* the same file opened before keeps its place in Recent plans */
  let id = newPlanId();
  try{ for(const r of await store.listPlans()) if(r.handle && await r.handle.isSameEntry?.(h)){ id = r.id; break; } }catch{ /* first time */ }
  if(!data.title) data.title = h.name.replace(/\.json$/i, "");
  await switchTo(data, {id, handle:h}, `Opened ${h.name}. Autosave writes back to it.`);
}
/* Pick up the last plan after a reload. */
async function resumeLastPlan(){
  let rec = null, rcv = null;
  try{
    const id = await store.getMeta("last");
    rec = id ? await store.getPlan(id) : null;
    rcv = await store.getMeta("recovery");
  }catch{ return false; }
  if(rec){
    loadState(JSON.parse(rec.data), true);
    plan = {id:rec.id, handle:rec.handle || null};
    savedKey = saveKey(S); everSaved = true; lastSaved = rec.updated; savedMark = JSON.stringify(S);
    let msg = `Welcome back to “${rec.name}”`;
    if(rcv && rcv.planId === rec.id && rcv.updated > rec.updated){
      loadState(JSON.parse(rcv.data), true);
      msg = `Picked up “${rec.name}” with your changes from ${clock(rcv.updated)}`;
    }
    if(plan.handle){
      try{ fileState = await filePermission(plan.handle, false) === "granted" ? "ok" : "needs-permission"; }catch{ fileState = "needs-permission"; }
    }
    hist.stack = []; hist.i = -1; pushHist();
    toast(msg);
    syncProject(); drawRecent();
    return true;
  }
  if(rcv && !rcv.planId){
    askUser("Pick up where you left off?", `You had unsaved changes to the sample yard from ${clock(rcv.updated)}.`, [
      {label:"Discard", run:()=>store.delMeta("recovery").catch(()=>{})},
      {label:"Restore", kind:"solid", run:()=>{
        loadState(JSON.parse(rcv.data), true);
        hist.stack = []; hist.i = -1; pushHist();
        toast("Restored. Name the plan to keep it.");
      }}]);
  }
  drawRecent();
  return false;
}
/* Rebuild everything from a plain object. Shared by Open, Start over and Undo. */
function loadState(data, frame){
  const priorGridAngle = gridFrame().angle;
  const f = data.gridFrame;
  if(f && (!Number.isFinite(f.angle) || !Number.isFinite(f.origin?.x) || !Number.isFinite(f.origin?.y))){
    throw new Error("The saved grid alignment is invalid.");
  }
  clearTimeout(hist.t); hist.t = null;
  pendingRebuild = null;
  camAnim = null;
  pointers.clear(); panGrab = null; pinch = null; mode = null; dragObj = null;
  hist.lock = true;
  restoreView = true;
  try{
    S = Object.assign(baseState(), data);
    /* Presets that were renamed or replaced. */
    for(const o of S.objects || []) if(o.type === "tree" && (o.name === "Flowering crabapple" || o.name === "Snowbound Crabapple") && typeof o.look !== "string") o.name = "Snowdrift Crabapple";
    keepLooks(S.objects);
    syncMyTrees(!frame);
    /* deciduous trees now leaf out two weeks earlier than the old default */
    if(S.leafOut === "05-05") S.leafOut = "04-21";
    if(!data.mugoShape) mugoTeardrops(S);
    /* plans saved before time zones existed used a fixed offset */
    if(!("tzMode" in data)){ S.tzMode = "manual"; S.place = ""; }
    S.fence = Object.assign({on:true, style:"picket", height:5, density:.5, sides:[]}, data.fence||{});
    if(!Array.isArray(S.boundary) || S.boundary.length < 3)
      S.boundary = rectPoly(S.yard?.w || 110, S.yard?.h || 90);
    for(const o of S.objects){
      if(o.type === "tree" && o.train !== undefined){ o.train = trainSpec(o); if(!o.train) delete o.train; }
      if(o.type === "tree" && o.planted != null) o.planted = plantYear(o);
      /* trees placed before clumps were drawn as clumps */
      if(o.type === "tree" && o.clump == null && PRESET_BY_NAME.get(o.look)?.clump) o.clump = true;
      if(isOutlineType(o) && !o.poly) o.poly = rectPoly(o.w || PAVING[o.type]?.w || 12, o.h || PAVING[o.type]?.h || 10);
      if(o.type === "deck" && !(o.height >= 0)) o.height = .5;
      if(o.type === "structure" && o.openings !== undefined){ o.openings = cleanOpenings(o.openings); if(!o.openings) delete o.openings; }
      if(o.type === "planting"){
        o.plants = Array.isArray(o.plants) ? o.plants.filter(p=>p && typeof p.k === "string" && Number.isFinite(p.x) && Number.isFinite(p.y)) : [];
        if(!MULCHES[o.mulch]) o.mulch = "bark";
      }
      if(o.fill !== undefined){ if(Number.isFinite(o.fill)) o.fill = clamp(o.fill, 0, FILL_MAX); else delete o.fill; }
      if(o.edging !== undefined){ o.edging = edgingSpec(o.edging); if(o.edging.style === "none") delete o.edging; }
    }
    S.slope = cleanSlope(S.slope);
    S.aerial = {on:!!S.aerial?.on, bright:clamp(+S.aerial?.bright || 0, 0, 1), over:clamp(+S.aerial?.over || 0, 0, 1)};
    if(S.plantView !== "symbols") S.plantView = "plants";
    if(!Array.isArray(S.customPlants)) S.customPlants = [];
    setCustomPlants(S.customPlants);
    if(design && !designBed()) exitDesign(true);
    ensureFenceSides();
    if(gridFrame().angle !== priorGridAngle){
      orbit.az = -gridFrame().angle;
      applyCamera();
    }
    uid = Math.max(0, ...S.objects.flatMap(o=>[o.id, ...(o.plants || []).map(p=>p.id)]).filter(Number.isFinite)) + 1;
    for(const o of S.objects) for(const p of o.plants || []) if(!Number.isFinite(p.id)) p.id = nid();
    measure = {a:null, b:null, live:null};
    nodeEdit = false; activeNode = null; panelFor = "init"; lastLeaf = leafKey();
    applySimpleChrome();
    syncInputs(); buildGround(); rebuildAll(); buildArc(); drawMeasureLine();
    const keep = S.sel;
    select(keep != null && (keep === BOUNDARY || (keep === SLOPE && S.slope.on) || S.objects.some(o=>o.id === keep)) ? keep : null);
    scheduleCompute();
    if(frame) fitYard();
  } finally {
    hist.lock = false; restoreView = false;
  }
}

/* ============================================================ undo / redo -- */
let savedMark = null;
const hist = {stack:[], i:-1, t:null, lock:false};
function planKey(value){
  const {sel, ...plan} = value;
  return JSON.stringify(plan);
}
function histBtns(){
  const set = (id, on)=>{ const b = $(id); if(b) b.disabled = !on; };
  set("undoBtn", hist.i > 0); set("undoBtn2", hist.i > 0);
  set("redoBtn", hist.i < hist.stack.length-1); set("redoBtn2", hist.i < hist.stack.length-1);
}
function pushHist(){
  clearTimeout(hist.t);
  hist.t = null;
  const s = JSON.stringify(S);
  if(hist.i >= 0 && planKey(JSON.parse(hist.stack[hist.i])) === planKey(S)) return;
  hist.stack.length = hist.i + 1;
  hist.stack.push(s);
  if(hist.stack.length > 60) hist.stack.shift();
  hist.i = hist.stack.length - 1;
  histBtns();
  syncProject();
}
function scheduleHist(){
  if(hist.lock) return;
  clearTimeout(hist.t);
  hist.t = setTimeout(pushHist, 450);
}
function stepHist(d){
  pushHist();
  const n = hist.i + d;
  if(n < 0 || n >= hist.stack.length){ toast(d < 0 ? "Nothing left to undo" : "Nothing to redo"); return; }
  hist.i = n;
  loadState(JSON.parse(hist.stack[n]), false);
  hist.stack[n] = JSON.stringify(S);      // as loaded, or the next step would take the tidying-up for a new edit
  histBtns();
  toast(d < 0 ? "Undone" : "Redone");
}
const undo = ()=>stepHist(-1), redo = ()=>stepHist(1);
$("undoBtn").addEventListener("click", undo);
$("redoBtn").addEventListener("click", redo);
$("undoBtn2").addEventListener("click", undo);
$("redoBtn2").addEventListener("click", redo);

$("savebtn").addEventListener("click", savePlan);
document.querySelectorAll("[data-import-property]").forEach(button=>button.addEventListener("click", ()=>{
  if(playing) $("playbtn").click();
  pushHist();
  const b = yardBounds();
  window.PropertyImageImport.clearDraft();
  window.PropertyImageImport.open({center:{x:b.cx,y:b.cy}, draft:S.boundaryImageDraft});
}));
$("pii-dialog").addEventListener("close", ()=>{
  const draft = window.PropertyImageImport.getDraft();
  if(draft){
    S.boundaryImageDraft = draft;
    pushHist();
    syncLotFields();
    toast("Unscaled draft kept. Save the plan to keep it after closing this tab.");
  }
});
$("loadbtn").addEventListener("click", ()=>guardSample(openPlan, "Open another plan?"));
$("fileinput").addEventListener("change", e=>{
  const f = e.target.files[0];
  if(!f) return;
  const rd = new FileReader();
  rd.onload = async ()=>{
    let data;
    try{ data = JSON.parse(rd.result); if(!data.objects) throw new Error("not a plan"); }
    catch(err){ toast("That file isn't a yard plan"); return; }
    if(!data.title) data.title = f.name.replace(/\.json$/i, "");
    await switchTo(data, {id:newPlanId(), handle:null}, "Opened. It's kept in this browser and autosaves; Download a copy to update the file.");
  };
  rd.readAsText(f);
  e.target.value = "";
});
async function doReset(){
  if(plan && planDirty()) await persistPlan(false);
  const was = plan;
  plan = null;
  loadState(freshState(), true);
  savedMark = JSON.stringify(S);
  everSaved = false; markSaved(false);
  hist.stack = []; hist.i = -1; pushHist();
  store.delMeta("last").catch(()=>{});
  drawRecent();
  toast(was ? "Your plan is saved. This is the sample yard." : "Back to the sample yard");
}
/* Leaving unsaved sample-yard edits: offer to name them first. */
function guardSample(then, verb){
  if(plan || !planDirty() || !S.objects.length){ then(); return; }
  askUser(verb, "Your changes to this yard haven't been saved.", [
    {label:"Keep editing"},
    {label:"Save them first", run:()=>openPlanDialog("saveas")},
    {label:"Continue", kind:"danger", run:then} ]);
}
$("resetbtn").addEventListener("click", ()=>guardSample(doReset, "Open the sample yard?"));
$("newplanbtn").addEventListener("click", ()=>guardSample(()=>openPlanDialog("new"), "Start a new plan?"));
$("saveasbtn").addEventListener("click", ()=>openPlanDialog("saveas"));
$("savenowbtn").addEventListener("click", async ()=>{
  if(!plan){ openPlanDialog("saveas"); return; }
  nextAutosave = Date.now() + AUTOSAVE_MS;
  if(await persistPlan(true)) toast(plan.handle ? `Saved to ${plan.handle.name}` : "Saved in this browser");
  else if(fileState === "needs-permission") toast("The browser needs your OK to write the file. Try Save now again.");
});
function syncInputs(){
  syncYears();
  $("lockbtn").setAttribute("aria-pressed", !!S.locked);
  syncRanges(document);
  $("date").value = S.date;
  syncLocationUI();
  $("north").value = S.north; $("northnum").value = S.north;
  $("grid").value = dl(S.grid, 1); $("snap").checked = S.snap; $("showgrid").checked = S.showGrid;
  $("simpleview").checked = !!S.simple;
  $("fencestyle").value = S.fence.style || "picket";
  $("fenceh").value = dl(S.fence.height, 1);
  syncUnitLabels();
  $("fenced").value = S.fence.density; $("fenced2").value = S.fence.density;
  $("heat").checked = S.heat; $("leaf").checked = S.leafSeason;
  $("mins").value = S.fullSun; $("mins2").value = S.fullSun;
  syncLotFields();
  syncSlopeUI();
  drawFenceTiles(); drawNorthDial(); drawLotPlan(); syncLayers(); syncAerial(); syncProject();
  syncRanges(document);
}

/* ============================================================ location ----- */
const PLACES = [
  {n:"Fargo, ND", hz:4, lat:46.8772, lon:-96.7898, z:"America/Chicago"},
  {n:"Moorhead, MN", hz:4, lat:46.8738, lon:-96.7678, z:"America/Chicago"},
  {n:"Bismarck, ND", hz:4, lat:46.8083, lon:-100.7837, z:"America/Chicago"},
  {n:"Grand Forks, ND", hz:3, lat:47.9253, lon:-97.0329, z:"America/Chicago"},
  {n:"Minneapolis, MN", hz:5, lat:44.9778, lon:-93.2650, z:"America/Chicago"},
  {n:"Sioux Falls, SD", hz:5, lat:43.5446, lon:-96.7311, z:"America/Chicago"},
  {n:"Chicago, IL", hz:6, lat:41.8781, lon:-87.6298, z:"America/Chicago"},
  {n:"Denver, CO", hz:6, lat:39.7392, lon:-104.9903, z:"America/Denver"},
  {n:"Phoenix, AZ", hz:10, lat:33.4484, lon:-112.0740, z:"America/Phoenix"},
  {n:"Seattle, WA", hz:9, lat:47.6062, lon:-122.3321, z:"America/Los_Angeles"},
  {n:"Toronto, ON", hz:6, lat:43.6532, lon:-79.3832, z:"America/Toronto"},
  {n:"London, UK", hz:9, lat:51.5074, lon:-0.1278, z:"Europe/London"},
  {n:"Sydney, AU", hz:11, lat:-33.8688, lon:151.2093, z:"Australia/Sydney"}
];
/* USDA hardiness zone (whole zones, rounded to the colder half) for a preset
   place; null for custom coordinates, where the library asks instead. */
function placeZone(){
  if(S.zone) return S.zone;
  const p = PLACES.find(p=>p.n === S.place && Math.abs(p.lat-S.lat) < 1e-3 && Math.abs(p.lon-S.lon) < 1e-3);
  return p ? p.hz : null;
}
function fmtCoord(v, pos, neg){ return Math.abs(v).toFixed(3)+"°"+(v >= 0 ? pos : neg); }
function placeLabel(){
  return (S.place ? S.place+" · " : "")+fmtCoord(S.lat,"N","S")+" "+fmtCoord(S.lon,"E","W");
}
function fmtOffset(h){
  const sign = h < 0 ? "−" : "+", a = Math.abs(h), hh = Math.floor(a), mm = Math.round((a-hh)*60);
  return "UTC"+sign+hh+(mm ? ":"+String(mm).padStart(2,"0") : "");
}
function syncLocationUI(){
  const i = PLACES.findIndex(p=>p.n === S.place && Math.abs(p.lat-S.lat) < 1e-3 && Math.abs(p.lon-S.lon) < 1e-3);
  $("locpreset").value = i < 0 ? "custom" : String(i);
  $("lat").value = S.lat; $("lon").value = S.lon;
  $("tzmode").value = S.tzMode === "manual" ? "manual" : "zone";
  if(S.tzZone && ![...$("tzzone").options].some(o=>o.value === S.tzZone)) $("tzzone").add(new Option(S.tzZone, S.tzZone));
  $("tzzone").value = S.tzZone || "";
  $("tzzonerow").hidden = S.tzMode === "manual";
  $("tzmanual").hidden = S.tzMode !== "manual";
  $("tz").value = S.tz; $("dst").checked = S.autoDST;
  /* The clock only makes sense if it roughly matches the longitude. A zone
     picked for somewhere else shifts every sun time by hours. */
  const off = tzOffset(), solar = S.lon/15, gap = ((off - solar + 12)%24 + 24)%24 - 12;
  let hint = fmtOffset(off)+" on "+new Date(S.date+"T12:00:00").toLocaleDateString(undefined,{month:"short",day:"numeric"})+".";
  if(Math.abs(gap) > 2.5) hint += " That is "+Math.abs(gap).toFixed(1)+" h off the "+fmtOffset(Math.round(solar))
    +" this longitude suggests, so clock times may look wrong. Check the time zone.";
  else hint += " Solar noon is around "+fmtTime(dayEdges().noon)+".";
  $("tzhint").textContent = hint;
  const lh = $("lochint");
  lh.textContent = Math.abs(S.lat) > 66.56
    ? "Inside the polar circle: expect days with no sunrise or no sunset."
    : S.lat < 0 ? "Southern hemisphere: the sun arcs through the north, and leaf seasons shift six months."
    : "North and east are positive. South and west are negative.";
  markDirty();
}
function locationChanged(){
  zoneOffsetCache.clear();
  edgeCache.key = null;
  compassKey = null;
  afterDateChange();
  scheduleHist();
}
function initLocationUI(){
  const pre = $("locpreset");
  PLACES.forEach((p,i)=>pre.add(new Option(p.n, String(i))));
  pre.add(new Option("Custom coordinates", "custom"));
  const zones = (Intl.supportedValuesOf?.("timeZone") || PLACES.map(p=>p.z)).slice();
  for(const z of new Set(zones)) $("tzzone").add(new Option(z.replace(/_/g," "), z));
  pre.addEventListener("change", ()=>{
    const p = PLACES[+pre.value];
    if(!p){ S.place = ""; syncLocationUI(); return; }
    Object.assign(S, {place:p.n, lat:p.lat, lon:p.lon, tzMode:"zone", tzZone:p.z});
    locationChanged();
    toast(p.n+" · "+fmtOffset(tzOffset()));
  });
  const coord = (id, lo, hi)=>$(id).addEventListener("change", e=>{
    const v = parseFloat(e.target.value);
    if(!Number.isFinite(v) || v < lo || v > hi){
      toast((id === "lat" ? "Latitude" : "Longitude")+" must be between "+lo+" and "+hi+".");
      e.target.value = S[id]; return;
    }
    S[id] = v; S.place = "";
    locationChanged();
  });
  coord("lat", -90, 90);
  coord("lon", -180, 180);
  $("tzmode").addEventListener("change", e=>{ S.tzMode = e.target.value; locationChanged(); });
  $("tzzone").addEventListener("change", e=>{ S.tzZone = e.target.value; locationChanged(); });
  $("tzguess").addEventListener("click", ()=>{
    S.tz = Math.round(S.lon/15); S.autoDST = false; locationChanged();
    toast("Offset set to "+fmtOffset(S.tz)+" from longitude. Add daylight saving yourself if it applies.");
  });
  $("geolocate").addEventListener("click", ()=>{
    if(!navigator.geolocation){ toast("Location isn't available here. Type the coordinates instead."); return; }
    toast("Finding your location…");
    navigator.geolocation.getCurrentPosition(pos=>{
      S.lat = +pos.coords.latitude.toFixed(4); S.lon = +pos.coords.longitude.toFixed(4);
      S.place = ""; S.tzMode = "zone"; S.tzZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      locationChanged();
      toast("Using your location and this device's time zone.");
    }, ()=>toast("Location isn't available here. Type the coordinates instead."),
    {enableHighAccuracy:false, timeout:10000});
  });
}

/* ============================================================ rendering ---- */
const QUALITY_HINT = {
  performance:"1× resolution, no ambient occlusion, 2048 shadows. Best for laptops and phones.",
  balanced:"Up to 1.5× resolution, half-resolution ambient occlusion, 4096 shadows.",
  quality:"Full display resolution, full ambient occlusion. Needs a strong GPU."
};
function syncPrefs(label){
  document.querySelectorAll("#rquality button").forEach(b=>b.setAttribute("aria-pressed", b.dataset.quality === prefs.quality));
  document.querySelectorAll("#rtrees button").forEach(b=>b.setAttribute("aria-pressed", b.dataset.trees === prefs.treeDetail));
  document.querySelectorAll("#rstage button").forEach(b=>b.setAttribute("aria-pressed", b.dataset.stage === prefs.stage));
  if($("rsunpath")) $("rsunpath").checked = prefs.sunPath !== false;
  if($("lyPath")) $("lyPath").setAttribute("aria-pressed", prefs.sunPath !== false);
  $("rqualityhint").textContent = QUALITY_HINT[prefs.quality] || "";
  $("rexp").value = prefs.exposure; $("rexp2").value = prefs.exposure;
  syncRanges(document);
}
/* static labels in the sidebar that carry a length unit */
function syncUnitLabels(){
  document.querySelectorAll(".u.lu").forEach(n=>{ n.textContent = lu(); });
  for(const id of ["fenceh", "grid"]){ const n = $(id); if(n){ n.step = dstep(id === "grid" ? 1 : .5); n.max = dl(id === "grid" ? 50 : 12, 1); n.min = id === "grid" ? dl(1, 1) : 0; } }
  for(const id of ["yardw", "yardh"]){ const n = $(id); if(n){ n.min = dl(10); n.max = dl(900); n.step = metric() ? .5 : 1; } }
  const k = $("rShadK"); if(k) k.textContent = metric() ? "Shadow of 3 m" : "Shadow of 10 ft";
  document.querySelectorAll("#runits button").forEach(b=>b.setAttribute("aria-pressed", b.dataset.units === (metric() ? "metric" : "imperial")));
}
function setUnits(u){
  if((u === "metric") === metric()) return;
  prefs.units = u; savePrefs();
  panelFor = null;
  syncInputs(); drawPanel(); drawList(); drawFenceEdges(); drawLibrary(true); updateSun();
  if(obsMode) syncObsHud();
  markDirty();
  toast(metric() ? "Showing metres" : "Showing feet");
}
function initPrefsUI(){
  const changed = ()=>{ savePrefs(); skyKey = null; markDirty(); };
  document.querySelectorAll("#runits button").forEach(b=>b.addEventListener("click", ()=>setUnits(b.dataset.units)));
  document.querySelectorAll("#rquality button").forEach(b=>b.addEventListener("click", ()=>{
    prefs.quality = b.dataset.quality;
    applyQuality(false); syncPrefs(); changed();
  }));
  document.querySelectorAll("#rtrees button").forEach(b=>b.addEventListener("click", ()=>{
    if(prefs.treeDetail === b.dataset.trees) return;
    prefs.treeDetail = b.dataset.trees;
    toast(prefs.treeDetail === "high" ? "Growing high-detail trees…" : "Standard trees");
    setTimeout(()=>{ trees.setHighDetail(prefs.treeDetail === "high"); rebuildAll(); syncPrefs(); changed(); }, 30);
  }));
  document.querySelectorAll("#rstage button").forEach(b=>b.addEventListener("click", ()=>{
    prefs.stage = b.dataset.stage; applyStage(); updateSun(); syncPrefs(); changed();
  }));
  const setPath = on=>{ prefs.sunPath = !!on; applyStage(); syncPrefs(); changed(); };
  $("rsunpath")?.addEventListener("change", e=>setPath(e.target.checked));
  $("lyPath")?.addEventListener("click", ()=>setPath(prefs.sunPath === false));
  const exp = v=>{ prefs.exposure = clamp(v, .3, 2.5); setPair("rexp", "rexp2", prefs.exposure);
    changed(); clearTimeout(exp.t); exp.t = setTimeout(()=>{ updateSun(); refreshHeat(); rebuildPlantings(); markDirty(); }, 200); };
  bindNum("rexp", exp); bindNum("rexp2", exp); settlePair("rexp", "rexp2", ()=>prefs.exposure);
}

/* ============================================================ init --------- */
function init(){
  renderer = new THREE.WebGLRenderer({canvas, antialias:false, stencil:false, powerPreference:"high-performance"});
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;      // ACES happens once, at the end of the post chain
  scene = new THREE.Scene();
  perspectiveCamera = new THREE.PerspectiveCamera(38, 1, .4, 5000);
  observer = new Observer({camera:perspectiveCamera, canvas, world:obsWorld, ground:groundHeight, onMove:obsMoved});
  planCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, .4, 5000);
  camera = perspectiveCamera;
  TEX.soil = soilTexture(); TEX.deck = deckTexture();
  initMaterials();
  sky = new SkyEnvironment(renderer, scene, {fogDensity:.0008});   // feet
  sky.setMode(prefs.sky);
  sunLight = new THREE.DirectionalLight(0xfff0d0, 3);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(qualityPreset().shadow, qualityPreset().shadow);
  sunLight.shadow.bias = -0.0003;
  sunLight.shadow.normalBias = 0.06;
  sunLight.shadow.radius = 3;
  scene.add(sunLight, sunLight.target);
  hemi = new THREE.HemisphereLight(0xa8c6e6, 0x4a5340, .9);
  fillLight = new THREE.DirectionalLight(0xbcd2ea, .2);
  scene.add(hemi, fillLight);
  scene.add(objGroup, helperGroup);
  trees = new TreeLibrary();
  trees.setHighDetail(prefs.treeDetail === "high");
  diorama = new Diorama(scene);
  sunPath = new SunPath(scene);
  backdrop = studioBackdrop();
  post = createPost(renderer, scene, camera);
  applyQuality(false);
  ensureFenceSides();
  buildGround();
  rebuildAll();
  window.addEventListener("resize", resize);
  resize();
  applyCamera();
}
onComputeDone = ()=>{ refreshHeat(); if(S.sel === SLOPE) syncSlopePanel(); else drawPanel(); drawList(); markDirty(); };

async function boot(){
  try{
    init();
    const label = await sky.loadHDRI(()=>{});
    /* always the sky photo; the physical sky only if no photo could load */
    prefs.sky = label ? "hdri" : "sky";
    sky.setMode(prefs.sky);
    skyKey = null;
    syncPrefs(label);
  }
  catch(err){
    $("bootmsg").textContent = "This browser could not start WebGL. " + err.message;
    document.querySelector("#boot .ring").style.animation = "none";
    return;
  }
  lastLeaf = leafKey();
  applySimpleChrome();
  syncInputs(); buildArc(); drawList(); drawPanel(); setTool("select"); scheduleCompute();
  setNavCollapsed(true);
  syncSunH(); histBtns();
  savedMark = JSON.stringify(S);
  markSaved(false);
  pushHist();
  await resumeLastPlan();
  if(window.innerWidth <= 1020) $("sunpanel").classList.add("min");
  loop();
  const b = yardBounds(), span = Math.max(b.w, b.h);
  orbit.tx = b.cx; orbit.tz = b.cy; orbit.dist = span*3.1; orbit.el = 74;
  applyCamera();
  bootFlyTimer = setTimeout(()=>{
    if(activeView === "v3d") flyTo({dist:span*1.55, el:46, az:0, tx:b.cx, tz:b.cy, ty:0}, 1400);
  }, 120);
  const bd = $("boot");
  bd.style.opacity = "0";
  setTimeout(()=>bd.remove(), 650);
  setTimeout(maybeWelcome, 700);
}
/* ============================================================ tutorial
   Two short guides. The basics is hands-on, in a practice copy of the sample
   yard, so a beginner sees what the app is for before drawing anything; their
   own plan is set aside and comes back at the end. The yard guide then walks
   through filling in a yard of their own. */
const WELCOME_KEY = "yard-shade-studio:welcomed";
const treeCount = ()=>S.objects.filter(o=>o.type === "tree").length;
const touchy = ()=>matchMedia("(pointer:coarse)").matches;
const shows = q=>!!document.querySelector(q)?.checkVisibility();
/* windows the guide waits behind */
const tour = new Tour({
  blocked:step=>["#welcome", "#plandlg", "#modal", "#setup", "#housedlg", "#lotmap", "#byoover", "#lookover", "#pii-dialog", "#library"].some(q=>q !== step.over && shows(q))
    || !!photo?.active,
  /* naming, opening or setting up a plan during practice makes that the real one */
  watch:()=>{ if(practice && plan){ practice = null; tour.end(false); } }
});

/* ---------- the practice yard ---------- */
let practice = null;             // the person's own yard while they practise, put back by endPractice
async function startPractice(){
  clearYard();
  if(playing) $("playbtn").click();
  const own = !!plan || planDirty();
  if(plan && planDirty()) await persistPlan(false); else if(own) await keepRecovery();
  practice = {own, data:JSON.stringify(S), plan, savedKey, everSaved, savedMark, stack:hist.stack, i:hist.i};
  plan = null;
  const st = freshState();
  /* leaves on, and the sun low enough to throw shade */
  st.date = todayISO().slice(0,4) + "-06-21"; st.minutes = 17*60;
  loadState(st, true);
  setView("v3d", true);
  hist.stack = []; hist.i = -1; pushHist();
}
function endPractice(keep){
  const p = practice;
  if(!p) return;
  practice = null;
  clearYard();
  if(keep && !p.own) return;
  loadState(JSON.parse(p.data), true);
  plan = p.plan; savedKey = p.savedKey; everSaved = p.everSaved; savedMark = p.savedMark;
  hist.stack = p.stack; hist.i = p.i; histBtns();
  if(plan) store.setMeta("last", plan.id).catch(()=>{});
  syncProject();
}
/* put away whatever is open, so each step starts from the plain yard */
function clearYard(){
  if(obsMode) exitObserve();
  exitDesign(true);
  if(!$("library").hidden) closeLibrary();
  nodeEdit = false; activeNode = null;
  showAddMenu(false); setTool("select"); select(null); openSheet(false); setNavCollapsed(true);
}
function showSunCard(on){ if($("sunpanel").classList.contains("min") === on) toggleSun(); }
const smallScreen = ()=>window.innerWidth <= 1020;

/* ---------- guide one: the basics ---------- */
let tourMark = {};
/* an open patch of lawn that can be tapped right now, for the ring */
function lawnSpot(){
  const clear = (x, y)=>{
    const q = project(x, groundHeight(x, y), y);
    return q.z < 1 && document.elementFromPoint(q.x, q.y) === canvas && !pickObject(q.x, q.y) ? q : null;
  };
  let at = tourMark.spot, q = at && clear(at.x, at.y);
  if(!q && !camAnim){
    const b = yardBounds(), cx = window.innerWidth/2, cy = window.innerHeight/2;
    const open = [];
    for(let i=1;i<12;i++) for(let j=1;j<12;j++){
      const x = b.cx + (i/12 - .5)*b.w, y = b.cy + (j/12 - .5)*b.h;
      if(!pointInPoly(S.boundary, x, y) || S.objects.some(o=>o.type === "tree" && Math.hypot(o.x - x, o.y - y) < 11)) continue;
      const p = project(x, 0, y);
      open.push({x, y, far:Math.hypot(p.x - cx, p.y - cy)});
    }
    open.sort((m, n)=>m.far - n.far);
    at = open.find(o=>q = clear(o.x, o.y));
    tourMark.spot = at || null;
  }
  return q ? {left:q.x - 26, top:q.y - 26, width:52, height:52} : null;
}
const TOUR_TREE = "Autumn Blaze Maple";
const BASICS = [
  {title:"Take a look around",
   body:()=>`<p>${practice?.own ? "This is a practice yard. Your own yard is put away safely and comes back at the end." : "This is a sample yard to practise on. You can't break anything."}</p>
     <p>${touchy() ? "<b>Drag</b> with one finger to turn it. <b>Pinch</b> to zoom." : "<b>Drag</b> the lawn to turn it. <b>Scroll</b> to zoom."}</p>`,
   enter:()=>{ clearYard(); showSunCard(false); tourMark = {}; },
   auto:()=>flyTo({az:orbit.az + 55, el:38}, 1400),
   done:()=>{
     if(camAnim) return false;
     const v = tourMark.view ??= {az:orbit.az, el:orbit.el, dist:orbit.dist};
     return Math.abs(orbit.az - v.az) + Math.abs(orbit.el - v.el) > 14 || Math.abs(orbit.dist/v.dist - 1) > .15;
   },
   after:{title:"That's how you get around", body:()=>`<p>${touchy() ? "Slide two fingers to move across the yard." : "Hold <b>Shift</b> and drag to slide across the yard."} If you ever get lost, the <svg class="ic"><use href="#i-fit"/></svg> button up top brings the whole lot back.</p>`}},
  {title:"Move the sun", target:"#arc", avoid:["#sunpanel"],
   body:`<p>Drag the <b>sun</b> along its path and watch the shadows swing round.</p>`,
   enter:()=>{ clearYard(); showSunCard(true); tourMark.min = S.minutes; },
   auto:()=>{ const t0 = performance.now(), from = S.minutes, step = ()=>{ const k = Math.min(1, (performance.now() - t0)/1800); S.minutes = Math.round(from + (11*60 - from)*k); markDirty(); if(k < 1 && tour.active) requestAnimationFrame(step); }; step(); },
   done:()=>Math.abs(S.minutes - tourMark.min) > 75,
   after:{title:"Real sun, real shadows", body:`<p>The sun follows its true path for the yard's location. The four date buttons jump between seasons: try <b>Dec 21</b> to see how long winter shadows get.</p>`}},
  {title:"Find the sunny spots", target:"#lySun", avoid:["#sunpanel", "#layers"],
   body:`<p>Shadows show one moment. Choose <b>Sun hours</b> to add up the whole day.</p>`,
   enter:()=>{ clearYard(); showSunCard(false); flipCheck("heat", false); syncLayers(); $("lySun").scrollIntoView({block:"nearest", inline:"center"}); },
   auto:()=>$("lySun").click(),
   done:()=>!!S.heat,
   after:{title:"Your yard's sun map", body:`<div class="sunkey"><i></i><span>Shade all day</span><span>Sun all day</span></div>
     <p>It fills in over a few seconds. Most vegetables and “full sun” plants want <b>6 hours or more</b>; hostas and ferns are happy with less than 4.</p>`}},
  {title:"Now plant a tree", target:"#railPlants",
   body:`<p>Open <b>Plants</b>, where every tree and plant lives.</p>`,
   enter:()=>{ clearYard(); showSunCard(false); flipCheck("heat", false); syncLayers(); libKind = "trees"; tourMark.q = lib.q; lib.q = TOUR_TREE.toLowerCase(); },
   auto:()=>openLibrary("place", "trees"),
   done:()=>!$("library").hidden},
  {title:"Pick this one", over:"#library",
   target:()=>document.querySelector("#libgrid [data-pick]"),
   body:`<p>We've searched for a popular shade tree. Choose <b>Place</b>.</p><p>Later, clear the search to browse all ${PRESETS.length} by folder.</p>`,
   enter:()=>{ lib.q = TOUR_TREE.toLowerCase(); if($("library").hidden) openLibrary("place", "trees");
     document.querySelector("#libgrid [data-pick]")?.scrollIntoView({block:"center"}); },
   auto:()=>{ closeLibrary(); pendingPreset = treeKey(PRESET_BY_NAME.get(TOUR_TREE) || PRESETS[0]); setTool("tree"); },
   done:()=>tool === "tree"},
  {title:"Put it in the ground", target:lawnSpot,
   body:()=>`<p>${touchy() ? "Tap" : "Click"} the lawn where the ring is, or any open spot you like.</p>`,
   enter:()=>{
     lib.q = tourMark.q || "";
     if(tool !== "tree"){ clearYard(); pendingPreset = treeKey(PRESET_BY_NAME.get(TOUR_TREE) || PRESETS[0]); setTool("tree"); }
     tourMark.trees = treeCount(); tourMark.spot = null;
   },
   auto:()=>{ lawnSpot(); const b = yardBounds(), p = tourMark.spot || {x:b.cx, y:b.cy}; addObject("tree", {x:p.x, y:p.y}); },
   done:()=>treeCount() > tourMark.trees,
   after:{title:"Planted!", body:()=>`<p><b>Drag</b> a tree to move it. Its own menu, ${smallScreen() ? "behind the yellow <b>Edit</b> button" : "on the right"}, sets its size and the year it was planted.</p>
     <p>Changed your mind? <b>Undo</b> is in the bar up top.</p>`}},
  {title:"Jump ahead 10 years", target:'#yearset [data-yset="10"]', avoid:["#sunpanel"],
   body:`<p>It's small today, like the real thing from a nursery. Press <b>+10</b> to see the yard in 10 years.</p>`,
   enter:()=>{ clearYard(); showSunCard(true); if(yearsAhead()) setYearsAhead(0); },
   auto:()=>setYearsAhead(10),
   done:()=>yearsAhead() >= 5,
   after:{title:"Ten years of growth", enter:()=>{ if(smallScreen()) showSunCard(false); }, body:`<p>Every tree grows at its own real-life pace, and its shade grows with it. Checking this first is how you avoid a tree that ends up too big or shades out the garden.</p>`}},
  {title:"Step into the yard", avoid:["#obspad", "#obshud"],
   target:()=>obsMode ? document.querySelector('#obsmodes [data-obs="walk"]') : document.querySelector('#modeseg [data-mode="observe"]'),
   body:()=>obsMode ? `<p>Now choose <b>Walk</b> up top.</p>` : `<p>Choose <b>Observe</b>, then <b>Walk</b>, to see it all at eye height.</p>`,
   /* Walk starts from the middle of the view: stand on the back lawn, looking down its length */
   enter:()=>{ clearYard(); showSunCard(false); setView("v3d"); flyTo({tx:38, tz:-49, az:90, el:34}, 900); },
   auto:()=>setObsMode("walk"),
   done:()=>obsMode === "walk",
   after:{title:"You're standing in it", body:()=>touchy() ? `<p><b>Drag</b> to look around and hold the <b>arrows</b> to walk. <b>Drone</b> flies you over the top.</p>`
     : `<p><b>Drag</b> to look around and walk with <b>W A S D</b>. <b>Drone</b> flies you over the top, and <b>Esc</b> brings you back.</p>`}},
  {title:"That's the basics", enter:()=>{ clearYard(); showSunCard(false); setView("v3d", true); },
   body:()=>practice?.own ? `<p>You can find this again under <b>Tutorial</b>. Your own yard is ready where you left it.</p>`
     : `<p>Ready for your own yard? Type your address and the app looks for your house on an aerial photo, then helps you trace the rest.</p>`,
   get actions(){
     return practice?.own ? [{label:"Back to my yard", solid:true, run:()=>tour.end(true)}]
       : [{label:"Set up my yard", solid:true, run:()=>{ endPractice(false); tour.end(true); openSetup(true); }},
          {label:"Keep playing here", run:()=>tour.end(true)}];
   }}
];
async function startBasics(){
  const sunOpen = !$("sunpanel").classList.contains("min");
  await startPractice();
  tour.start(BASICS, {label:"Tutorial", onEnd:()=>{
    lib.q = lib.q === TOUR_TREE.toLowerCase() ? "" : lib.q;
    const back = practice?.own;
    showSunCard(sunOpen);
    endPractice(true);
    if(back) toast("Back to your own yard");
  }});
}

/* ---------- guide two: a yard of your own ---------- */
const openPane = tab=>{ clearYard(); showSunCard(false); showTab(tab); };
const adding = (title, kind, count, text, after)=>({title, skip:"Skip",
  target:()=>!addMenu.hidden ? addMenu.querySelector(`[data-tool="${kind}"]`) : tool === kind ? null : $("addbtn"),
  avoid:["#addmenu"], body:()=>text, after,
  enter:()=>{ clearYard(); showSunCard(false); tourMark[kind] = count(); },
  done:()=>count() > tourMark[kind]});
const countOf = type=>()=>S.objects.filter(o=>o.type === type).length;
const YARD_LOT = [
  {title:"Set the size of your lot", target:".lotplan", avoid:["#dockfly"],
   body:`<p>For a plain rectangle, type the <b>width</b> and <b>depth</b> in this panel. For any other shape, choose <b>Reshape the lot</b> and drag the corners.</p><p>A rough size is fine. You can change it any time.</p>`,
   enter:()=>openPane("prop")},
  {title:"Say where it is", target:"#locpreset", avoid:["#dockfly"],
   body:`<p>Pick the nearest city. It sets how high the sun climbs and when it rises.</p>`,
   enter:()=>{ openPane("site"); $("locpreset").scrollIntoView({block:"center"}); }},
  {title:"Point it north", target:".northcard", avoid:["#dockfly"],
   body:`<p>Turn this until the compass matches your yard. The map on your phone shows which way is north.</p><p>This one matters: it decides which side gets the shade.</p>`,
   enter:()=>{ openPane("prop"); document.querySelector(".northcard").scrollIntoView({block:"center"}); }},
  adding("Add your house", "structure", countOf("structure"),
    `<p>Choose <b>+</b>, then <b>Building</b>, and ${touchy() ? "tap" : "click"} the lot where the house sits.</p>`,
    {title:"There's your house", body:`<p>It starts small. In its menu, choose <b>Reshape outline</b> to match its real shape, and set its height: taller houses cast longer shade.</p>`})
];
const YARD_GARDEN = [
  {title:"Plant what's there, or what you want", target:"#railPlants", skip:"Skip",
   body:`<p>Open <b>Plants</b>, pick a tree and place it. For trees you already have, set the year planted and size in the tree's menu.</p>`,
   enter:()=>{ clearYard(); showSunCard(false); tourMark.trees = treeCount(); },
   done:()=>treeCount() > tourMark.trees,
   after:{title:"One tree in", body:`<p>Add as many as you like, now or later. If yours isn't in the list, the library can build your own.</p>`}},
  adding("Add a planting bed", "planting", countOf("planting"),
    `<p>Choose <b>+</b>, then <b>Planting bed</b>, and ${touchy() ? "tap" : "click"} where it goes.</p>`,
    {title:"Your first bed", body:`<p>In its menu, <b>Edit this bed</b> fills it with flowers and shrubs, and suggests ones that suit its sun.</p>`}),
  {title:"You're all set", target:()=>shows("#projstatus") ? $("projstatus") : document.querySelector('#tabs [data-tab="file"]'),
   body:`<p>Your plan saves itself every 10 minutes. <b>Save now</b>, other yards and downloads are under <b>File</b>.</p><p><b>Tutorial</b> brings this guide back.</p>`,
   enter:()=>clearYard()}
];
function startYardGuide(hasLot){
  const sunOpen = !$("sunpanel").classList.contains("min");
  clearYard();
  tour.start(hasLot ? YARD_GARDEN : [...YARD_LOT, ...YARD_GARDEN], {label:"Your yard", onEnd:()=>showSunCard(sunOpen)});
}

/* ---------- the welcome card ---------- */
function showWelcome(on){
  if(on) document.querySelector('#welcome [data-w="guide"]').hidden = !plan;
  $("welcome").hidden = !on;
  if(on) document.querySelector('#welcome [data-w="basics"]').focus();
  else try{ localStorage.setItem(WELCOME_KEY, "1"); }catch{ /* storage off */ }
}
function startBlankYard(){
  const st = baseState();
  st.fence.on = false; st.fence.sides = [false,false,false,false];
  st.title = "My yard";
  loadState(st, true);
  plan = null;
  savedKey = saveKey(S); everSaved = false; markSaved(false);
  pushHist();
  setView("vplan", true);
}
$("welcome").addEventListener("click", e=>{
  const b = e.target.closest("[data-w]");
  if(!b) return;
  const w = b.dataset.w;
  showWelcome(false);
  if(w === "basics") startBasics();
  if(w === "setup") openSetup(true);
  if(w === "blank") guardSample(()=>openPlanDialog("new", {tour:true}), "Start a new yard?");
  if(w === "guide") startYardGuide(S.objects.some(o=>o.type === "structure"));
});
$("railGuide").addEventListener("click", ()=>{ tour.end(false); showWelcome(true); });
document.addEventListener("keydown", e=>{ if(e.key === "Escape" && !$("welcome").hidden){ showWelcome(false); e.stopPropagation(); } }, true);
function maybeWelcome(){
  let seen = false;
  try{ seen = !!localStorage.getItem(WELCOME_KEY); }catch{ seen = true; }
  if(!seen && !new URLSearchParams(location.search).has("nowelcome")) showWelcome(true);
}

window.applyImportedBoundary = applyImportedBoundary;   // hook for the property-image importer
/* development-only hook for automated screenshots */
if(import.meta.env.DEV) window.__yardDebug = { PRESETS, presetPicture, presetInMonth, treeEntry, GENERA, startFrom, shapesFor,  get S(){ return S; }, get photo(){ return photo; }, get scene(){ return scene; }, rebuildAll, fromPreset, grown, select, worldPoly, project, get observer(){ return observer; }, setView, flyTo, orbit, applyCamera, markDirty, scheduleCompute, openSetup, get setup(){ return propertySetup; }, autosaveNow(){ nextAutosave = 0; autosaveTick(); }, get plan(){ return plan; },
  get terrain(){ return TERR; }, groundHeight, groundAt, casters, sunFraction, loadState, landChanged, get bedStats(){ return bedStats; }, get computing(){ return !!computeJob; },
  enterDesign, exitDesign, setStamp, setPlantView, get design(){ return design; }, afterDateChange };
initLocationUI();
initPrefsUI();
if(document.readyState === "complete") boot();
else window.addEventListener("load", boot);

