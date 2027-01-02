/*
 * Botanical profiles for every tree in the planner, from arboretum and
 * extension fact sheets (Morton Arboretum, Missouri Botanical Garden, UMN,
 * NC State, Ohio DNR, Go Botany; see docs/botany.md for the list).
 *
 * Everything is in feet unless a name says otherwise. The growth code reads
 * these numbers directly, so a species looks the way its fact sheet says:
 * leaf size and outline, opposite or alternate leaves, how steeply branches
 * climb, whether a leader runs to the top, what flowers or fruit it carries
 * and when.
 */

import { mapleKey } from './maples.js';
import { CONIFERS, coniferKey } from './conifers.js';

const IN = 1 / 12;

/* Leaf outline families, drawn by leafArt.js. */
export const LEAF = {
  // Freeman maple: 5 lobes, deep sinuses, silvery underside, red petiole. 3–5 in.
  freeman: { outline: 'palmate', lobes: 5, depth: 0.62, length: 4 * IN, width: 1.0, petiole: 2.2 * IN, petioleColor: '#9a3a2c', underside: '#b9c4b0', margin: 'toothed' },
  // Norway maple (Crimson King, Royal Red): 5–7 broad lobes, shallow sinuses. 4–7 in.
  norway: { outline: 'palmate', lobes: 7, depth: 0.32, length: 5 * IN, width: 1.15, petiole: 3 * IN, petioleColor: '#6a2a24', underside: '#8a4a48', margin: 'entire' },
  // American linden: heart-shaped, finely serrate, 4–8 in. Littleleaf linden 1.5–3 in.
  linden: { outline: 'cordate', length: 5.5 * IN, width: 0.9, petiole: 2 * IN, petioleColor: '#6a6a34', underside: '#aebc98', margin: 'serrate' },
  littleleaf: { outline: 'cordate', length: 2.4 * IN, width: 0.95, petiole: 1.3 * IN, petioleColor: '#6a6a34', underside: '#aebc98', margin: 'serrate' },
  // Birches: triangular-ovate, long point, doubly serrate. 1.5–3 in.
  birch: { outline: 'deltoid', length: 2.3 * IN, width: 0.75, petiole: 0.8 * IN, petioleColor: '#5a3a2a', underside: '#b4c0a0', margin: 'double' },
  // Alder: oval, blunt tip, doubly serrate, deep parallel veins. 2–4 in.
  alder: { outline: 'oval', length: 3 * IN, width: 0.72, petiole: 0.8 * IN, petioleColor: '#4f4a2a', underside: '#9aa888', margin: 'double', veins: 'parallel' },
  // Quaking aspen: nearly round, short point, fine teeth, flattened petiole. 1.5–3 in.
  aspen: { outline: 'round', length: 2.2 * IN, width: 0.95, petiole: 2 * IN, petioleColor: '#8a8a4a', underside: '#c4ccb0', margin: 'crenate' },
  // Poplar/cottonwood: deltoid with a flat base and coarse teeth. 3–5 in.
  poplar: { outline: 'deltoid', length: 3.8 * IN, width: 0.95, petiole: 2.5 * IN, petioleColor: '#8a8a4a', underside: '#bcc6a8', margin: 'crenate' },
  // Hackberry: ovate, lopsided base, long tapering tip. 2–4 in.
  hackberry: { outline: 'ovate', length: 3 * IN, width: 0.6, skew: 0.25, petiole: 0.5 * IN, petioleColor: '#4f4a2a', underside: '#a8b494', margin: 'serrate' },
  // American elm: ovate-oblong, unequal base, doubly serrate. 3–6 in.
  elm: { outline: 'ovate', length: 4 * IN, width: 0.55, skew: 0.2, petiole: 0.3 * IN, petioleColor: '#4f4a2a', underside: '#a0ae8c', margin: 'double', veins: 'parallel' },
  // Bur oak: fiddle-shaped, deep central sinus, big crenate top. 4–10 in.
  buroak: { outline: 'fiddle', length: 7 * IN, width: 0.62, petiole: 0.7 * IN, petioleColor: '#5a4a2a', underside: '#b8bea4', margin: 'entire' },
  // Crimson Spire (robur × alba): 5–7 pairs of rounded lobes. 3–5 in.
  whiteoak: { outline: 'lobed', lobes: 6, depth: 0.45, length: 4 * IN, width: 0.6, petiole: 0.3 * IN, petioleColor: '#5a4a2a', underside: '#aab498', margin: 'entire' },
  // Swamp white oak: obovate, shallow wavy lobes. 4–7 in.
  swampoak: { outline: 'lobed', lobes: 5, depth: 0.16, length: 5.5 * IN, width: 0.62, petiole: 0.5 * IN, petioleColor: '#5a4a2a', underside: '#c8ccb8', margin: 'entire' },
  // Willow: narrow lance, finely toothed. 2–4 in.
  willow: { outline: 'lance', length: 3.2 * IN, width: 0.2, petiole: 0.3 * IN, petioleColor: '#9a9a4a', underside: '#c8d0b8', margin: 'serrate' },
  // Crabapple: small ovate, finely serrate. 2–3 in.
  crabapple: { outline: 'ovate', length: 2.4 * IN, width: 0.62, petiole: 1 * IN, petioleColor: '#7a3a2a', underside: '#a8ae98', margin: 'serrate' },
  // Panicle hydrangea: elliptic, pointed, toothed, opposite or whorled. 3–6 in.
  hydrangea: { outline: 'elliptic', length: 4.2 * IN, width: 0.55, petiole: 0.8 * IN, petioleColor: '#6a5a2a', underside: '#aeb89c', margin: 'serrate', veins: 'parallel' },
  // Honeylocust: long arching fronds, 20–28 slender leaflets with daylight between them. 6–8 in.
  // (`cut`: a lower alpha cutoff, so the thin leaflets don't vanish from a distance.)
  locust: { outline: 'pinnate', pairs: 11, lw: 0.135, aspect: 0.42, spread: 0.5, taper: true, cut: 0.3, length: 9 * IN, width: 0.45, petiole: 0.7 * IN, petioleColor: '#7a7a36', underside: '#b4c088', margin: 'entire' },

  // Sugar maple: 5 lobes with shallow, rounded sinuses and smooth margins. 3–6 in.
  sugar: { outline: 'palmate', lobes: 5, depth: 0.45, length: 4.5 * IN, width: 1.05, petiole: 2.5 * IN, petioleColor: '#7a5a2a', underside: '#aab89a', margin: 'entire' },
  // Red maple: 3 main lobes (the lower pair small), sharply toothed, red petiole. 2–4 in.
  redmaple: { outline: 'palmate', lobes: 5, depth: 0.34, length: 3.5 * IN, width: 1.0, petiole: 2.2 * IN, petioleColor: '#a02a24', underside: '#c4ccc0', margin: 'toothed' },
  // Silver maple: 5 lobes cut nearly to the midrib, silver-white beneath. 4–7 in.
  silvermaple: { outline: 'palmate', lobes: 5, depth: 0.7, length: 5 * IN, width: 1.0, petiole: 3 * IN, petioleColor: '#8a3a2a', underside: '#dfe4da', margin: 'toothed' },
  // Japanese maple: 7 slender lobes cut deep, fine teeth. 2–4 in.
  jmaple: { outline: 'palmate', lobes: 7, depth: 0.72, length: 2.6 * IN, width: 1.05, petiole: 1.4 * IN, petioleColor: '#7a2a2a', underside: '#8a4a48', margin: 'toothed' },
  // Sweetgum: a five-pointed star, lobes nearly equal, finely toothed. 4–7 in.
  sweetgum: { outline: 'palmate', lobes: 5, depth: 0.58, even: true, length: 5 * IN, width: 1.05, petiole: 3 * IN, petioleColor: '#6a5a2a', underside: '#aab89a', margin: 'toothed' },
  // Boxelder: compound, three (sometimes five) coarsely toothed leaflets. 2–4 in each.
  boxelder: { outline: 'pinnate', pairs: 1, terminal: true, terminalAt: 0.5, lw: 0.34, aspect: 0.95, spread: 0.9, length: 7 * IN, petiole: 2 * IN, petioleColor: '#6a7a3a', underside: '#c0c8a8', margin: 'crenate' },
  // Green ash: 5–9 lance-shaped leaflets on a stout rachis. Leaf 6–10 in.
  ash: { outline: 'pinnate', pairs: 3, terminal: true, lw: 0.2, aspect: 0.7, spread: 0.55, length: 9 * IN, petiole: 1.5 * IN, petioleColor: '#5a5a2a', underside: '#b8c0a0', margin: 'entire' },
  // Mountain ash: 11–17 narrow, sharply toothed leaflets. Leaf 6–9 in.
  mtnash: { outline: 'pinnate', pairs: 7, terminal: true, lw: 0.2, aspect: 0.6, spread: 0.45, length: 7.5 * IN, petiole: 1 * IN, petioleColor: '#7a4a2a', underside: '#b8c0a0', margin: 'serrate' },
  // Kentucky coffeetree: huge twice-compound leaf; one pinna of 6–7 pairs of 2 in ovate leaflets.
  coffeetree: { outline: 'pinnate', pairs: 5, terminal: true, lw: 0.3, aspect: 0.66, spread: 0.6, length: 11 * IN, petiole: 1.5 * IN, petioleColor: '#5a5a3a', underside: '#aab8a0', margin: 'entire' },
  // Buckeye: palmately compound, five leaflets from one point. Leaflets 3–6 in.
  buckeye: { outline: 'palmcompound', leaflets: 5, length: 6 * IN, petiole: 3 * IN, petioleColor: '#6a5a2a', underside: '#b0bc9c', margin: 'serrate' },
  // Northern pin oak: 5–7 deep, bristle-tipped lobes, C-shaped sinuses. 3–5 in.
  pinoak: { outline: 'lobed', lobes: 3.4, depth: 0.78, pointed: true, length: 4 * IN, width: 0.8, petiole: 1.4 * IN, petioleColor: '#6a4a2a', underside: '#b0b89c', margin: 'entire' },
  // Northern red oak: 7–11 bristle-tipped lobes cut halfway. 5–8 in.
  redoak: { outline: 'lobed', lobes: 4.6, depth: 0.5, pointed: true, length: 6.5 * IN, width: 0.62, petiole: 1.5 * IN, petioleColor: '#8a3a2a', underside: '#b8bea4', margin: 'entire' },
  // Siberian elm: small, elliptic, singly serrate. 1–2.5 in.
  siberianelm: { wx: 0.62, outline: 'ovate', length: 1.8 * IN, width: 0.5, skew: 0.08, petiole: 0.2 * IN, petioleColor: '#4f4a2a', underside: '#a8b494', margin: 'serrate', veins: 'parallel' },
  // Smoke tree: a rounded oval paddle with a smooth edge and a long stalk, 2–3 in.
  smoke: { wx: 0.95, outline: 'round', length: 2.9 * IN, width: 0.8, petiole: 1.5 * IN, petioleColor: '#7a4a5a', underside: '#b4aca6', margin: 'entire' },
  // Japanese tree lilac: broad ovate, smooth edges, dark and slightly glossy. 3–6 in.
  lilac: { wx: 0.95, outline: 'ovate', length: 4.2 * IN, width: 0.7, petiole: 1 * IN, petioleColor: '#5a5a2a', underside: '#a8b494', margin: 'entire' },
  // Serviceberry: small oval, finely toothed. 1.5–3 in.
  serviceberry: { wx: 0.9, outline: 'oval', length: 2.2 * IN, width: 0.66, petiole: 0.8 * IN, petioleColor: '#7a3a2a', underside: '#b8c0a8', margin: 'serrate' },
  // Chokecherry: oval to obovate, sharply fine-toothed. 2–4 in.
  chokecherry: { wx: 0.74, outline: 'elliptic', length: 3 * IN, width: 0.55, petiole: 0.8 * IN, petioleColor: '#8a3a3a', underside: '#9a8888', margin: 'serrate' },
  // Plums: elliptic, finely toothed. 2–3 in.
  plum: { wx: 0.76, outline: 'elliptic', length: 2.6 * IN, width: 0.55, petiole: 0.7 * IN, petioleColor: '#7a2a2a', underside: '#9a8a88', margin: 'serrate' },
  // Hawthorn: small, broad, toothed, sometimes shallowly lobed. 1.5–3 in.
  hawthorn: { wx: 0.9, outline: 'ovate', length: 2.2 * IN, width: 0.72, petiole: 0.7 * IN, petioleColor: '#5a4a2a', underside: '#a8b494', margin: 'double' },
  // Dogwoods: oval, smooth edges, veins curving to follow the margin. 3–5 in.
  dogwood: { wx: 0.8, outline: 'oval', length: 4 * IN, width: 0.6, petiole: 0.6 * IN, petioleColor: '#6a3a2a', underside: '#b8c0a8', margin: 'entire', veins: 'parallel' },
  pagoda: { wx: 0.84, outline: 'oval', length: 3.6 * IN, width: 0.58, petiole: 1 * IN, petioleColor: '#7a3a3a', underside: '#b8c0a8', margin: 'entire', veins: 'parallel' },
  // Ironwood: birch-like, doubly toothed, straight parallel veins. 3–5 in.
  ironwood: { wx: 0.72, outline: 'ovate', length: 3.6 * IN, width: 0.5, skew: 0.1, petiole: 0.3 * IN, petioleColor: '#4f4a2a', underside: '#a8b494', margin: 'double', veins: 'parallel' },
  // Blue beech: ovate, doubly toothed, straight veins. 2–4 in.
  bluebeech: { wx: 0.74, outline: 'ovate', length: 3.2 * IN, width: 0.52, skew: 0.12, petiole: 0.4 * IN, petioleColor: '#4f4a2a', underside: '#a8b494', margin: 'double', veins: 'parallel' },
  // Ginkgo: a fan with radiating, forking veins. 2–3 in on a long stalk.
  ginkgo: { outline: 'fan', length: 2.4 * IN, width: 1.2, petiole: 2 * IN, petioleColor: '#7a8a3a', underside: '#b8c898', margin: 'entire' },
  // Tulip tree: four lobes and a square, notched tip. 5–8 in.
  tulip: { outline: 'tulip', length: 5 * IN, width: 1.0, petiole: 3.5 * IN, petioleColor: '#6a7a3a', underside: '#b8c4a0', margin: 'entire' },
  // Redbud: broad heart, smooth edge. 3–5 in.
  redbud: { outline: 'cordate', length: 3.8 * IN, width: 1.05, petiole: 2 * IN, petioleColor: '#6a5a2a', underside: '#b0bc9c', margin: 'entire' },
  // Magnolia: obovate, smooth, leathery. 4–6 in.
  magnolia: { wx: 0.72, outline: 'elliptic', length: 5 * IN, width: 0.55, petiole: 0.6 * IN, petioleColor: '#5a5a2a', underside: '#b8c0a8', margin: 'entire' },
  // Sycamore: huge, 3–5 shallow, coarsely toothed lobes, wider than long. 5–9 in.
  planetree: { outline: 'palmate', lobes: 5, depth: 0.3, length: 6.5 * IN, width: 1.15, petiole: 3 * IN, petioleColor: '#7a7a44', underside: '#c0c8ac', margin: 'toothed' },
  // Katsura: small, neat hearts with scalloped edges, in pairs. 2–4 in.
  katsura: { outline: 'cordate', length: 2.7 * IN, width: 1.02, petiole: 1.3 * IN, petioleColor: '#9a5a4a', underside: '#b4c4b4', margin: 'crenate' },
  // Ussurian pear: broad, leathery, glossy, bristle-toothed. 2–4 in.
  pear: { outline: 'ovate', length: 3.2 * IN, width: 0.74, petiole: 1.4 * IN, petioleColor: '#7a7a3a', underside: '#a8b494', margin: 'serrate' },
  // Japanese elm: like an American elm's, smaller. 2–4 in.
  japaneseelm: { outline: 'ovate', length: 2.9 * IN, width: 0.58, skew: 0.18, petiole: 0.3 * IN, petioleColor: '#4f4a2a', underside: '#a0ae8c', margin: 'double', veins: 'parallel' },
  // Black gum: elliptic, glossy, smooth edged. 3–5 in.
  blackgum: { wx: 0.8, outline: 'elliptic', length: 4 * IN, width: 0.55, petiole: 0.8 * IN, petioleColor: '#6a2a2a', underside: '#aab89a', margin: 'entire' },
  // Chinkapin oak: a chestnut's leaf, long with a coarse tooth at every vein. 4–6 in.
  chinkapin: { outline: 'chestnut', length: 5 * IN, width: 0.5, petiole: 1 * IN, petioleColor: '#8a8a4a', underside: '#bcc6ae', margin: 'entire', veins: 'parallel' },
  // Black walnut: 15–23 slender, pointed leaflets. Leaf 12–24 in.
  walnut: { outline: 'pinnate', pairs: 8, terminal: true, terminalAt: 0.14, lw: 0.17, aspect: 0.5, spread: 0.3, length: 15 * IN, petiole: 2 * IN, petioleColor: '#6a7a3a', underside: '#aabb90', margin: 'serrate' },
  // Goldenrain tree: 7–15 leaflets, deeply toothed and cut. Leaf 9–15 in.
  goldenrain: { outline: 'pinnate', pairs: 5, terminal: true, terminalAt: 0.24, lw: 0.27, aspect: 0.62, spread: 0.5, length: 11 * IN, petiole: 1.5 * IN, petioleColor: '#8a5a3a', underside: '#a8b890', margin: 'serrate' },
  // Yellowwood: 7–9 broad, smooth leaflets, the last one largest. Leaf 8–12 in.
  yellowwood: { outline: 'pinnate', pairs: 3, terminal: true, terminalAt: 0.36, lw: 0.33, aspect: 0.8, spread: 0.55, length: 10 * IN, petiole: 1.5 * IN, petioleColor: '#7a8a3a', underside: '#b4c49c', margin: 'entire' },
  // European beech: oval, straight parallel veins, a wavy smooth edge. 2–4 in.
  beech: { wx: 0.9, outline: 'ovate', length: 3.2 * IN, width: 0.6, petiole: 0.4 * IN, petioleColor: '#5a4a2a', underside: '#a8b494', margin: 'crenate', veins: 'parallel' },
  copperbeech: { wx: 0.9, outline: 'ovate', length: 3.2 * IN, width: 0.6, petiole: 0.4 * IN, petioleColor: '#5a2a2a', underside: '#6a4a44', margin: 'crenate', veins: 'parallel' },
  tricolorbeech: { wx: 0.9, outline: 'ovate', rim: 0.17, length: 3.4 * IN, width: 0.6, petiole: 0.4 * IN, petioleColor: '#5a2a2a', underside: '#a87078', margin: 'crenate', veins: 'parallel' },
  // Flowering cherry: larger than a plum's, long-pointed, bristle-toothed. 3–5 in.
  cherry: { wx: 0.84, outline: 'ovate', length: 4 * IN, width: 0.5, petiole: 1 * IN, petioleColor: '#8a3a2a', underside: '#a8b494', margin: 'double' },
  // Paperbark maple: three small leaflets, coarsely toothed, silvery beneath. 3–5 in.
  paperbark: { outline: 'pinnate', pairs: 1, terminal: true, terminalAt: 0.6, lw: 0.27, aspect: 0.95, spread: 0.75, length: 4.2 * IN, petiole: 1.2 * IN, petioleColor: '#9a5a4a', underside: '#c4d0c8', margin: 'crenate' },
  // Miyabe maple: five blunt lobes, dull green, downy beneath. 3–5 in.
  miyabe: { outline: 'palmate', lobes: 5, depth: 0.42, length: 3.8 * IN, width: 1.05, petiole: 2.5 * IN, petioleColor: '#7a7a3a', underside: '#b4c0a0', margin: 'entire' },
  // Seven-son flower: narrow, folded, three long veins. 3–6 in.
  sevenson: { wx: 0.8, outline: 'ovate', length: 4.4 * IN, width: 0.5, petiole: 0.6 * IN, petioleColor: '#7a6a3a', underside: '#a4b48c', margin: 'entire' },
  // Pawpaw: huge, drooping, widest near the tip. 6–12 in.
  pawpaw: { outline: 'obovate', length: 9 * IN, width: 0.45, petiole: 0.5 * IN, petioleColor: '#6a6a34', underside: '#b4c49c', margin: 'entire', veins: 'parallel' },
  // Goat willow: oval and crinkled, gray-felted beneath. 2–4 in.
  pussywillow: { wx: 0.8, outline: 'elliptic', length: 2.8 * IN, width: 0.55, petiole: 0.5 * IN, petioleColor: '#7a7a4a', underside: '#c4ccb8', margin: 'crenate' },
  // Kousa dogwood: smaller and darker than flowering dogwood's, wavy edged. 2–4 in.
  kousa: { wx: 0.78, outline: 'ovate', length: 3.2 * IN, width: 0.55, petiole: 0.4 * IN, petioleColor: '#6a3a2a', underside: '#b0bc9c', margin: 'entire', veins: 'parallel' },
};

/*
 * Small weepers, grafted high on a straight stem (`UMBRELLA`) or staked up a
 * leader (`FOUNTAIN`): the cascading frame that laceleaf maples grow on.
 */
const UMBRELLA = { kind: 'cascade', graft: true, fork: 0.7, limbs: 6, spread: 0.5, layers: 3, arches: 10, rise: 0.08, hang: 0.5, slope: 0.35, fan: 0.24, weep: 0.8, flat: 0.3, wander: 0.5, irregular: 0.35 };
const FOUNTAIN = { kind: 'cascade', graft: true, leader: 0.3, fork: 0.93, limbs: 2, spread: 0.2, layers: 6, arches: 7, rise: 0.05, hang: 0.34, slope: 0.3, fan: 0.3, weep: 0.9, flat: 0.3, wander: 0.5, irregular: 0.45 };

/* Honeylocust: limbs that level out into flat, feathery plates with sky between them. */
const PLUMES = { kind: 'plumes', fork: 0.34, stems: 4, limbs: 30, rise: 0.5, ragged: 0.24, side: 0.27, sag: 0.4, dress: 1.4, big: 1.25, flat: 0.5, weep: 0.15 };
/* Weeping crabapple: arching arms hung with a curtain of long cords (growCurtain). */
const CURTAIN = { kind: 'curtain', graft: true, fork: 0.58, arms: 7, high: 0.72, forks: 2, gap: 0.42, hem: [0.16, 0.5], wild: 9, flat: 0.2, weep: 0.9, clothe: 30, strung: 70, pipe: 2, big: 1.15, dress: 3, cover: 0.42, proud: 0.12 };
/* Pink Spires: a bundle of upswept wands. */
const SPIRES = { kind: 'spires', fork: 0.16, stems: 9, lean: 0.8, rods: 8, old: [9, 18], flat: 0, clothe: 20, strung: 30, big: 1.2, dress: 3, cover: 0.3, proud: 0.2 };
const MALUS_POME = { type: 'pome', from: 120, to: 300, color: [0x8a2a2a, 0x5a1a2a], winter: true };
const ACORNS = { type: 'acorn', from: 110, to: 160, color: [0x7a7a3a, 0x7a5430], size: 0.9 };

/*
 * Architecture, in the terms arborists use:
 *   leader     – a single stem runs to the top (excurrent) instead of forking
 *   angle      – how far scaffold limbs lean out from vertical, degrees
 *   tropism    – bend of new growth: +up (reaching), −down (weeping)
 *   arrange    – leaf arrangement on the twig: opposite, alternate, whorled
 *   perShoot   – leaves on each current-year shoot
 *   twiggy     – density of fine branching (0–1)
 *   scaffolds  – main limbs for forking crowns (vase, spreading)
 */
export const SPECIES = {
  maple: { leaf: 'freeman', bark: 'maple', leader: false, angle: 38, tropism: 0.35, arrange: 'opposite', perShoot: 6, twiggy: 0.7 },
  norwaymaple: { leaf: 'norway', bark: 'maple', leader: false, angle: 48, tropism: 0.2, arrange: 'opposite', perShoot: 6, twiggy: 0.8 },
  linden: { leaf: 'linden', bark: 'linden', leader: true, angle: 62, tropism: 0.1, arrange: 'alternate', perShoot: 5, twiggy: 0.8,
    ornaments: [{ type: 'bract', from: 40, to: 62, color: [0xd8dc9a, 0xe4e0a0] }] },
  // Limeburst opens gold and settles to lime green (`shift`, with the preset's leaf2).
  littleleaf: { leaf: 'littleleaf', bark: 'linden', leader: true, angle: 60, tropism: 0.1, arrange: 'alternate', perShoot: 7, twiggy: 0.9,
    shift: { from: 25, to: 85 },
    ornaments: [{ type: 'bract', from: 40, to: 62, color: [0xd8dc9a, 0xe4e0a0] }] },
  birch: { leaf: 'birch', bark: 'birch', leader: true, angle: 16, tropism: 0.6, arrange: 'alternate', perShoot: 5, twiggy: 0.75,
    ornaments: [{ type: 'catkin', from: -30, to: 12, color: [0x8a6a44, 0xb89a5a], winter: true }] },
  riverbirch: { leaf: 'birch', bark: 'riverbirch', leader: false, angle: 34, tropism: 0.25, arrange: 'alternate', perShoot: 5, twiggy: 0.7, stems: 3,
    ornaments: [{ type: 'catkin', from: -30, to: 12, color: [0x8a6a44, 0xb89a5a], winter: true }] },
  // Northern Tribute: ivory bark peeling to copper. Cinnamon Curls: the same look on a low, round, single-stemmed tree.
  ivorybirch: { leaf: 'birch', bark: 'ivorybirch', leader: false, angle: 34, tropism: 0.25, arrange: 'alternate', perShoot: 5, twiggy: 0.7, stems: 3,
    ornaments: [{ type: 'catkin', from: -30, to: 12, color: [0x8a6a44, 0xb89a5a], winter: true }] },
  dwarfbirch: { leaf: 'birch', bark: 'ivorybirch', leader: false, angle: 50, tropism: 0.15, arrange: 'alternate', perShoot: 6, twiggy: 0.85, scaffolds: 5 },
  alder: { leaf: 'alder', bark: 'alder', leader: true, angle: 45, tropism: 0.25, arrange: 'alternate', perShoot: 5, twiggy: 0.55,
    ornaments: [{ type: 'catkin', from: -40, to: 10, color: [0x6a3a4a, 0x8a4a5a], winter: true },
                { type: 'strobile', from: 90, to: 400, color: [0x4a3a28, 0x3a2c20], winter: true }] },
  aspen: { leaf: 'aspen', bark: 'aspen', leader: true, angle: 35, tropism: 0.4, arrange: 'alternate', perShoot: 6, twiggy: 0.55 },
  poplar: { leaf: 'poplar', bark: 'poplar', leader: true, angle: 30, tropism: 0.5, arrange: 'alternate', perShoot: 5, twiggy: 0.6 },
  columnaraspen: { leaf: 'aspen', bark: 'aspen', leader: true, angle: 12, tropism: 0.8, arrange: 'alternate', perShoot: 6, twiggy: 0.7 },
  hackberry: { leaf: 'hackberry', bark: 'hackberry', leader: false, angle: 52, tropism: 0.1, arrange: 'alternate', perShoot: 6, twiggy: 0.75, scaffolds: 5,
    ornaments: [{ type: 'drupe', from: 110, to: 260, color: [0x8a5a3a, 0x3a2430] }] },
  elm: { leaf: 'elm', bark: 'elm', leader: false, angle: 24, tropism: 0.45, arrange: 'alternate', perShoot: 7, twiggy: 0.8, scaffolds: 5, vase: true, arch: 0.5 },
  // Japanese elm: a rounded, open crown rather than a vase.
  japaneseelm: { leaf: 'japaneseelm', bark: 'elm', leader: false, angle: 46, tropism: 0.15, arrange: 'alternate', perShoot: 7, twiggy: 0.8, scaffolds: 5 },
  buroak: { leaf: 'buroak', bark: 'oak', leader: false, angle: 64, tropism: -0.05, arrange: 'alternate', perShoot: 6, twiggy: 0.6, scaffolds: 5, gnarl: 0.35,
    ornaments: [{ type: 'acorn', from: 100, to: 160, color: [0x7a7a3a, 0x7a5430], size: 1.1 }] },
  whiteoak: { leaf: 'whiteoak', bark: 'oak', leader: true, angle: 14, tropism: 0.7, arrange: 'alternate', perShoot: 6, twiggy: 0.8,
    ornaments: [{ type: 'acorn', from: 110, to: 160, color: [0x7a7a3a, 0x7a5430], size: 0.8 }] },
  swampoak: { leaf: 'swampoak', bark: 'oak', leader: false, angle: 58, tropism: 0.05, arrange: 'alternate', perShoot: 6, twiggy: 0.6, scaffolds: 5, gnarl: 0.2,
    ornaments: [{ type: 'acorn', from: 100, to: 160, color: [0x7a7a3a, 0x7a5430], size: 0.9 }] },
  willow: { leaf: 'willow', bark: 'willow', leader: false, angle: 42, tropism: 0.25, arrange: 'alternate', perShoot: 10, twiggy: 0.4, scaffolds: 5, weeping: true },
  // Prairifire: leaves open maroon and settle to a dark red-bronzed green by June (`shift`, with the preset's leaf2).
  crabapple: { leaf: 'crabapple', bark: 'crabapple', leader: false, angle: 40, tropism: 0.25, arrange: 'alternate', perShoot: 5, twiggy: 0.8, spurs: true,
    shift: { from: 8, to: 38 },
    // Crabapples leaf out with everything else and flower on calendar dates:
    // 27 April, full by early May, fading from 22 May, gone a week later.
    ornaments: [{ type: 'blossom', md: ['04-27', '05-29'], fade: 0.22, bloom: true, art: 'crab', size: 1.3, many: 7, loose: 1 },
                { type: 'pome', from: 120, to: 300, color: [0x8a2a2a, 0x5a1a2a], winter: true }] },
  hydrangea: { leaf: 'hydrangea', bark: 'hydrangea', leader: false, angle: 45, tropism: 0.2, arrange: 'opposite', perShoot: 6, twiggy: 0.6, standard: true,
    ornaments: [{ type: 'panicle', from: 62, to: 150, bloom: true }] },
  locust: { leaf: 'locust', bark: 'locust', frame: PLUMES, airy: 0.75, droop: 0.7, leader: false, angle: 55, tropism: 0.05, arrange: 'alternate', perShoot: 6, twiggy: 0.5, scaffolds: 4,
    ornaments: [{ type: 'pod', from: 110, to: 330, color: [0x7a5a2a, 0x4a2a1a], winter: true }] },
  // Apple: the crabapple's habit and leaves, with big fruit ripening in September instead of small persistent crabs.
  apple: { leaf: 'crabapple', bark: 'crabapple', leader: false, angle: 45, tropism: 0.2, arrange: 'alternate', perShoot: 5, twiggy: 0.75, spurs: true,
    ornaments: [{ type: 'blossom', from: 2, to: 16, bloom: true, size: 1.8 },
                { type: 'pome', from: 70, to: 140, color: [0xa81c1c, 0xc8582a], size: 2.6 }] },
  broadleaf: { leaf: 'linden', bark: 'maple', leader: false, angle: 45, tropism: 0.2, arrange: 'alternate', perShoot: 5, twiggy: 0.7 },

  sugarmaple: { leaf: 'sugar', bark: 'maple', leader: false, angle: 34, tropism: 0.35, arrange: 'opposite', perShoot: 6, twiggy: 0.8, scaffolds: 5 },
  // September Flare: colors by mid-September, ahead of every other maple (NDSU).
  earlysugar: { leaf: 'sugar', bark: 'maple', leader: false, angle: 34, tropism: 0.35, arrange: 'opposite', perShoot: 6, twiggy: 0.8, scaffolds: 5,
    pheno: { out: 0, drop: -10 } },
  redmaple: { leaf: 'redmaple', bark: 'smooth', leader: false, angle: 30, tropism: 0.45, arrange: 'opposite', perShoot: 6, twiggy: 0.7,
    ornaments: [{ type: 'blossom', from: -16, to: -3, bloom: true }] },
  silvermaple: { leaf: 'silvermaple', bark: 'maple', leader: false, angle: 30, tropism: 0.3, arrange: 'opposite', perShoot: 5, twiggy: 0.6, scaffolds: 4, vase: true, arch: 0.7,
    pheno: { out: -4, drop: 0 } },
  boxelder: { leaf: 'boxelder', bark: 'brown', leader: false, angle: 52, tropism: 0.1, arrange: 'opposite', perShoot: 4, twiggy: 0.5, scaffolds: 4, stems: 2, gnarl: 0.15 },
  jmaple: { leaf: 'jmaple', bark: 'smooth', leader: false, angle: 58, tropism: 0.05, arrange: 'opposite', perShoot: 8, twiggy: 0.9, scaffolds: 5 },
  pinoak: { leaf: 'pinoak', bark: 'oak', leader: true, angle: 72, tropism: -0.05, arrange: 'alternate', perShoot: 6, twiggy: 0.8,
    ornaments: [{ type: 'acorn', from: 110, to: 170, color: [0x7a6a3a, 0x6a4a2a], size: 0.6 }] },
  redoak: { leaf: 'redoak', bark: 'oak', leader: false, angle: 50, tropism: 0.15, arrange: 'alternate', perShoot: 6, twiggy: 0.7, scaffolds: 5,
    ornaments: [{ type: 'acorn', from: 110, to: 170, color: [0x7a6a3a, 0x6a4a2a], size: 1 }] },
  siberianelm: { leaf: 'siberianelm', bark: 'elm', leader: false, angle: 40, tropism: 0.25, arrange: 'alternate', perShoot: 9, twiggy: 0.85, scaffolds: 5, gnarl: 0.15 },
  hackberrycol: { leaf: 'hackberry', bark: 'hackberry', leader: true, angle: 14, tropism: 0.7, arrange: 'alternate', perShoot: 6, twiggy: 0.8,
    ornaments: [{ type: 'drupe', from: 110, to: 260, color: [0x8a5a3a, 0x3a2430] }] },
  ash: { leaf: 'ash', bark: 'ash', leader: false, angle: 35, tropism: 0.3, arrange: 'opposite', perShoot: 3, twiggy: 0.45, scaffolds: 4 },
  // Coffeetree: coarse, stubby twigs; one of the last trees to leaf out and among the first to drop.
  coffeetree: { leaf: 'coffeetree', bark: 'oak', leader: false, angle: 35, tropism: 0.3, arrange: 'alternate', perShoot: 3, twiggy: 0.25, scaffolds: 4,
    pheno: { out: 14, drop: -10 } },
  // Buckeyes leaf out first and are often bare by mid-September.
  buckeye: { leaf: 'buckeye', bark: 'oak', leader: false, angle: 45, tropism: 0.2, arrange: 'opposite', perShoot: 3, twiggy: 0.55, scaffolds: 4,
    pheno: { out: -7, drop: -14 },
    ornaments: [{ type: 'panicle', from: 10, to: 28, bloom: true, size: 1.3 }, { type: 'drupe', from: 100, to: 140, color: [0x8a6a3a, 0x5a3a20], size: 2.2 }] },
  // NDSU's buckeyes resist leaf scorch, so they keep their leaves into October.
  scorchfree: { leaf: 'buckeye', bark: 'oak', leader: false, angle: 40, tropism: 0.3, arrange: 'opposite', perShoot: 4, twiggy: 0.65, scaffolds: 5,
    pheno: { out: -7, drop: -3 },
    ornaments: [{ type: 'panicle', from: 10, to: 28, bloom: true, size: 1.1 }, { type: 'drupe', from: 100, to: 140, color: [0x8a6a3a, 0x5a3a20], size: 2 }] },
  // Smoke tree: a low, rounded head on a short trunk. The "smoke" is the
  // spent flower panicles: hair-fine stalks that billow among the leaves in summer.
  smoketree: { leaf: 'smoke', bark: 'smooth', leader: false, angle: 48, tropism: 0.2, arrange: 'alternate', perShoot: 6, twiggy: 0.8, scaffolds: 5,
    ornaments: [{ type: 'smoke', from: 40, to: 105, bloom: true }] },
  // Ninebark on a standard: a shrub's twiggy head on a short trunk, small lobed leaves, flower buttons in June.
  ninebark: { leaf: 'hawthorn', bark: 'smooth', leader: false, angle: 50, tropism: 0.15, arrange: 'alternate', perShoot: 7, twiggy: 0.9, standard: true,
    ornaments: [{ type: 'blossom', from: 36, to: 56, bloom: true, size: 1.1 }] },
  treelilac: { leaf: 'lilac', bark: 'cherry', leader: false, angle: 40, tropism: 0.3, arrange: 'opposite', perShoot: 4, twiggy: 0.7,
    ornaments: [{ type: 'panicle', from: 36, to: 52, bloom: true, size: 1.7 }] },
  // Pekin lilac: finer and more open, on coppery, curling bark; flowers a little before the Japanese one.
  pekinlilac: { leaf: 'lilac', bark: 'copper', leader: false, angle: 46, tropism: 0.2, arrange: 'opposite', perShoot: 4, twiggy: 0.6, scaffolds: 5,
    ornaments: [{ type: 'panicle', from: 33, to: 48, bloom: true, size: 1.5 }] },
  serviceberry: { leaf: 'serviceberry', bark: 'smooth', leader: false, angle: 24, tropism: 0.45, arrange: 'alternate', perShoot: 5, twiggy: 0.75, stems: 4,
    ornaments: [{ type: 'blossom', from: -5, to: 8, bloom: true, size: 1.4 }, { type: 'drupe', from: 40, to: 62, color: [0x5a2a4a, 0x2a1a3a] }] },
  // Canada Red: leaves open green and turn purple over early summer (`shift`).
  chokecherry: { leaf: 'chokecherry', bark: 'cherry', leader: false, angle: 35, tropism: 0.3, arrange: 'alternate', perShoot: 5, twiggy: 0.7, stems: 2,
    shift: { from: 14, to: 40 },
    ornaments: [{ type: 'blossom', from: 4, to: 16, bloom: true, size: 1.3 }, { type: 'drupe', from: 85, to: 120, color: [0x3a0a1a, 0x1a0a14] }] },
  plum: { leaf: 'plum', bark: 'cherry', leader: false, angle: 40, tropism: 0.25, arrange: 'alternate', perShoot: 5, twiggy: 0.8,
    ornaments: [{ type: 'blossom', from: -6, to: 8, bloom: true, size: 1.4 }, { type: 'drupe', from: 90, to: 130, color: [0xa02a2a, 0x6a1a2a], size: 2 }] },
  hawthorn: { leaf: 'hawthorn', bark: 'brown', leader: false, angle: 56, tropism: 0.05, arrange: 'alternate', perShoot: 5, twiggy: 0.85, scaffolds: 5, spurs: true,
    ornaments: [{ type: 'blossom', from: 16, to: 28, bloom: true }, { type: 'pome', from: 100, to: 300, color: [0xa01a1a, 0x7a1a1a], winter: true, size: 0.7 }] },
  mtnash: { leaf: 'mtnash', bark: 'smooth', leader: false, angle: 35, tropism: 0.3, arrange: 'alternate', perShoot: 3, twiggy: 0.5,
    ornaments: [{ type: 'blossom', from: 20, to: 34, bloom: true, size: 1.5 }, { type: 'pome', from: 80, to: 240, color: [0xe0501a, 0xc0301a], winter: true, size: 0.6 }] },
  // Pagoda dogwood: branches in flat, horizontal tiers off a single stem.
  pagoda: { leaf: 'pagoda', bark: 'smooth', leader: true, angle: 84, tropism: -0.12, arrange: 'alternate', perShoot: 5, twiggy: 0.55, tiers: 3,
    ornaments: [{ type: 'blossom', from: 30, to: 44, bloom: true, size: 1.5 }, { type: 'drupe', from: 70, to: 100, color: [0x2a2a5a, 0x1a1a3a] }] },
  dogwood: { leaf: 'dogwood', bark: 'oak', leader: false, angle: 62, tropism: 0, arrange: 'opposite', perShoot: 4, twiggy: 0.8, scaffolds: 4,
    ornaments: [{ type: 'blossom', from: -4, to: 14, bloom: true, size: 1.8 }, { type: 'drupe', from: 110, to: 170, color: [0xc01a1a, 0x9a1a1a], size: 1.4 }] },
  ironwood: { leaf: 'ironwood', bark: 'hackberry', leader: true, angle: 60, tropism: 0.1, arrange: 'alternate', perShoot: 6, twiggy: 0.8,
    ornaments: [{ type: 'catkin', from: 40, to: 140, color: [0xc8c8a0, 0xb8a878] }] },
  bluebeech: { leaf: 'bluebeech', bark: 'smooth', leader: false, angle: 45, tropism: 0.2, arrange: 'alternate', perShoot: 6, twiggy: 0.85, stems: 2 },
  // Ginkgo: sparse spur-shoot branching; the whole crown drops within a day or two.
  ginkgo: { leaf: 'ginkgo', bark: 'ginkgo', leader: true, angle: 40, tropism: 0.35, arrange: 'alternate', perShoot: 7, twiggy: 0.3, spurs: true, syncDrop: true },
  magnolia: { leaf: 'magnolia', bark: 'smooth', leader: false, angle: 40, tropism: 0.3, arrange: 'alternate', perShoot: 4, twiggy: 0.6, stems: 3,
    ornaments: [{ type: 'blossom', from: -14, to: 2, bloom: true, size: 1.6 }] },
  // Spring Welcome: a denser head, smothered in flower (NDSU).
  densemagnolia: { leaf: 'magnolia', bark: 'smooth', leader: false, angle: 40, tropism: 0.3, arrange: 'alternate', perShoot: 4, twiggy: 0.6, scaffolds: 5,
    ornaments: [{ type: 'blossom', from: -14, to: 2, bloom: true, size: 2, many: 11 }] },
  redbud: { leaf: 'redbud', bark: 'brown', leader: false, angle: 56, tropism: 0.1, arrange: 'alternate', perShoot: 4, twiggy: 0.7, scaffolds: 4,
    ornaments: [{ type: 'blossom', from: -12, to: 6, bloom: true, size: 1.6 }, { type: 'pod', from: 90, to: 300, color: [0x7a4a3a, 0x4a2a1a], winter: true, size: 0.25 }] },
  // Northern Herald: the redbud, with bronze new leaves (NDSU).
  bronzeredbud: { leaf: 'redbud', bark: 'brown', flush: { color: 0x7e4434, from: 8, to: 40 }, leader: false, angle: 56, tropism: 0.1, arrange: 'alternate', perShoot: 4, twiggy: 0.7, scaffolds: 4,
    ornaments: [{ type: 'blossom', from: -12, to: 6, bloom: true, size: 1.6 }, { type: 'pod', from: 90, to: 300, color: [0x7a4a3a, 0x4a2a1a], winter: true, size: 0.25 }] },
  sweetgum: { leaf: 'sweetgum', bark: 'oak', leader: true, angle: 55, tropism: 0.2, arrange: 'alternate', perShoot: 5, twiggy: 0.7,
    pheno: { out: 0, drop: 7 },
    ornaments: [{ type: 'drupe', from: 100, to: 330, color: [0x6a4a2a, 0x3a2a1a], winter: true, size: 3.5 }] },
  tulip: { leaf: 'tulip', bark: 'oak', leader: true, angle: 50, tropism: 0.35, arrange: 'alternate', perShoot: 5, twiggy: 0.6,
    ornaments: [{ type: 'blossom', from: 30, to: 44, bloom: true, size: 1.3 }] },
  // Sycamore: massive, open crown; bark flakes off in plates to show cream and white.
  planetree: { leaf: 'planetree', bark: 'planetree', leader: false, angle: 48, tropism: 0.2, arrange: 'alternate', perShoot: 4, twiggy: 0.5, scaffolds: 5, gnarl: 0.15,
    pheno: { out: 7, drop: 0 },
    ornaments: [{ type: 'drupe', from: 90, to: 330, color: [0x8a8a4a, 0x7a5a34], winter: true, size: 2.6 }] },
  katsura: { leaf: 'katsura', bark: 'brown', flush: { color: 0x8a4a3c, from: 10, to: 52 }, leader: true, angle: 42, tropism: 0.35, arrange: 'opposite', perShoot: 7, twiggy: 0.8,
    pheno: { out: -3, drop: -7 } },
  pear: { leaf: 'pear', bark: 'brown', leader: false, angle: 36, tropism: 0.3, arrange: 'alternate', perShoot: 6, twiggy: 0.85, spurs: true,
    ornaments: [{ type: 'blossom', from: -6, to: 8, bloom: true, size: 2.1, many: 12 }] },
  // White and English oak: massive, round and wide-armed. White oak's new leaves open rosy pink.
  broadoak: { leaf: 'whiteoak', bark: 'oak', leader: false, angle: 56, tropism: 0.05, arrange: 'alternate', perShoot: 6, twiggy: 0.7, scaffolds: 5, gnarl: 0.25, ornaments: [ACORNS] },
  americanwhiteoak: { leaf: 'whiteoak', bark: 'oak', flush: { color: 0xbe8a84, from: 2, to: 22 }, leader: false, angle: 56, tropism: 0.05, arrange: 'alternate', perShoot: 6, twiggy: 0.7, scaffolds: 5, gnarl: 0.25, ornaments: [ACORNS] },
  chinkapin: { leaf: 'chinkapin', bark: 'ash', leader: false, angle: 48, tropism: 0.15, arrange: 'alternate', perShoot: 6, twiggy: 0.7, scaffolds: 5, gnarl: 0.1, ornaments: [{ ...ACORNS, size: 0.7 }] },
  // American Dream and its kind: a straight leader and a tidy pyramid.
  leaderoak: { leaf: 'swampoak', bark: 'oak', leader: true, angle: 52, tropism: 0.15, arrange: 'alternate', perShoot: 6, twiggy: 0.7, ornaments: [ACORNS] },
  // Sold as podless; Skyline keeps a leader, Sunburst's new leaves are gold until midsummer.
  podlesslocust: { leaf: 'locust', bark: 'locust', frame: PLUMES, airy: 0.75, droop: 0.7, leader: false, angle: 46, tropism: 0.2, arrange: 'alternate', perShoot: 6, twiggy: 0.55, scaffolds: 5 },
  // Northern Acclaim, after NDSU's photos: pyramidal while young, then steep limbs that open into a broad top. No pods.
  acclaimlocust: { leaf: 'locust', bark: 'locust', frame: { ...PLUMES, stems: 5, limbs: 32, rise: 0.72 }, airy: 0.75, droop: 0.7, leader: false, angle: 46, tropism: 0.2, arrange: 'alternate', perShoot: 6, twiggy: 0.55, scaffolds: 5 },
  skylinelocust: { leaf: 'locust', bark: 'locust', frame: { ...PLUMES, leader: true, limbs: 28, rise: 0.7, taper: 0.8 }, airy: 0.75, droop: 0.7, leader: true, angle: 55, tropism: 0.2, arrange: 'alternate', perShoot: 6, twiggy: 0.55 },
  goldlocust: { leaf: 'locust', bark: 'locust', frame: PLUMES, airy: 0.75, droop: 0.7, flush: { color: 0xd8c42c, from: 25, to: 90 }, leader: false, angle: 50, tropism: 0.15, arrange: 'alternate', perShoot: 6, twiggy: 0.55, scaffolds: 5 },
  // Cottonwood: a huge open crown on a few great limbs, furrowed bark.
  cottonwood: { leaf: 'poplar', bark: 'ash', leader: false, angle: 38, tropism: 0.25, arrange: 'alternate', perShoot: 5, twiggy: 0.5, scaffolds: 4, gnarl: 0.1 },
  miyabemaple: { leaf: 'miyabe', bark: 'maple', leader: false, angle: 40, tropism: 0.3, arrange: 'opposite', perShoot: 6, twiggy: 0.8, scaffolds: 5 },
  paperbarkmaple: { leaf: 'paperbark', bark: 'cinnamon', leader: false, angle: 34, tropism: 0.35, arrange: 'opposite', perShoot: 6, twiggy: 0.8, scaffolds: 5 },
  leaderplane: { leaf: 'planetree', bark: 'planetree', leader: true, angle: 56, tropism: 0.2, arrange: 'alternate', perShoot: 4, twiggy: 0.6,
    ornaments: [{ type: 'drupe', from: 90, to: 330, color: [0x8a8a4a, 0x7a5a34], winter: true, size: 2.6 }] },
  // Black walnut: a high, open crown of long feathery leaves, late to open and early to drop, and green tennis balls of fruit.
  walnut: { leaf: 'walnut', bark: 'locust', leader: false, angle: 48, tropism: 0.15, arrange: 'alternate', perShoot: 4, twiggy: 0.4, scaffolds: 5,
    ornaments: [{ type: 'drupe', from: 80, to: 155, color: [0x8a9a3a, 0x7a8434], size: 3.2 }] },
  // Goldenrain tree: sprays of yellow flowers over the leaves in early summer, then papery lanterns.
  goldenrain: { leaf: 'goldenrain', bark: 'ash', flush: { color: 0x8a4a3a, from: 8, to: 30 }, leader: false, angle: 50, tropism: 0.15, arrange: 'alternate', perShoot: 4, twiggy: 0.6, scaffolds: 5,
    ornaments: [{ type: 'panicle', from: 44, to: 70, bloom: true, size: 1.6, many: 3, loose: 0.8 }, { type: 'panicle', from: 72, to: 190, colors: [0xb8c060, 0xc8a070, 0x9a6a3a], size: 0.9 }] },
  // Yellowwood: hanging chains of white pea flowers in late spring, on smooth gray limbs.
  yellowwood: { leaf: 'yellowwood', bark: 'beech', leader: false, angle: 48, tropism: 0.15, arrange: 'alternate', perShoot: 4, twiggy: 0.6, scaffolds: 5,
    ornaments: [{ type: 'panicle', from: 26, to: 42, bloom: true, hang: true, size: 1.5, many: 4, loose: 1 }] },
  beech: { leaf: 'beech', bark: 'beech', leader: true, angle: 55, tropism: 0.1, arrange: 'alternate', perShoot: 6, twiggy: 0.9 },
  tricolorbeech: { leaf: 'tricolorbeech', bark: 'beech', edge: 0xe8a0a8, leader: true, angle: 48, tropism: 0.2, arrange: 'alternate', perShoot: 6, twiggy: 0.9 },
  weepingbeech: { leaf: 'copperbeech', bark: 'beech', leader: true, angle: 60, tropism: -0.1, arrange: 'alternate', perShoot: 7, twiggy: 0.8, weeping: true, frame: FOUNTAIN },
  // Kwanzan: a stiff vase smothered in double pink pompoms as its bronze leaves open.
  kwanzan: { leaf: 'cherry', bark: 'cherry', flush: { color: 0x9a5a3a, from: 4, to: 34 }, leader: false, angle: 34, tropism: 0.25, arrange: 'alternate', perShoot: 5, twiggy: 0.7, scaffolds: 6, spurs: true,
    ornaments: [{ type: 'blossom', from: -3, to: 14, bloom: true, art: 'pompom', size: 1.9, many: 4 }] },
  weepingcherry: { leaf: 'cherry', bark: 'cherry', leader: false, angle: 60, tropism: -0.1, arrange: 'alternate', perShoot: 6, twiggy: 0.5, weeping: true, frame: UMBRELLA,
    ornaments: [{ type: 'blossom', from: -12, to: 3, bloom: true, size: 0.9, many: 6, fill: 1 }] },
  // Redbuds grown as weepers: Ruby Falls up a stake, Lavender Twist over the top of one, its limbs zigzagging.
  rubyfalls: { leaf: 'redbud', under: 'leaf', bark: 'brown', leader: false, angle: 56, tropism: -0.1, arrange: 'alternate', perShoot: 5, twiggy: 0.5, weeping: true, frame: { ...FOUNTAIN, layers: 5, arches: 7, hang: 0.42 },
    ornaments: [{ type: 'blossom', from: -12, to: 6, bloom: true, size: 0.55, many: 3, fill: 0.9 }] },
  lavendertwist: { leaf: 'redbud', bark: 'brown', leader: false, angle: 56, tropism: -0.1, arrange: 'alternate', perShoot: 5, twiggy: 0.5, weeping: true, frame: { ...UMBRELLA, wander: 1.5, fork: 0.66 },
    ornaments: [{ type: 'blossom', from: -12, to: 6, bloom: true, size: 0.6, many: 3, fill: 0.9 }] },
  // Armstrong Gold: a red maple as a tight column.
  columnarredmaple: { leaf: 'redmaple', bark: 'smooth', leader: true, angle: 16, tropism: 0.7, arrange: 'opposite', perShoot: 6, twiggy: 0.8,
    ornaments: [{ type: 'blossom', from: -16, to: -3, bloom: true }] },
  // Forest Pansy: burgundy on both sides of the leaf, greening a little late in summer.
  pansyredbud: { leaf: 'redbud', under: 'leaf', bark: 'brown', leader: false, angle: 56, tropism: 0.1, arrange: 'alternate', perShoot: 4, twiggy: 0.7, scaffolds: 4,
    ornaments: [{ type: 'blossom', from: -12, to: 6, bloom: true, size: 1.5, many: 11, loose: 0.45 }, { type: 'pod', from: 90, to: 300, color: [0x7a4a3a, 0x4a2a1a], winter: true, size: 0.25 }] },
  // Crabapples that differ from the round ones: no fruit (Spring Snow), or grafted to weep.
  fruitlesscrab: { leaf: 'crabapple', bark: 'crabapple', leader: false, angle: 34, tropism: 0.3, arrange: 'alternate', perShoot: 5, twiggy: 0.85, spurs: true, scaffolds: 5,
    ornaments: [{ type: 'blossom', md: ['04-27', '05-29'], fade: 0.22, bloom: true, art: 'crab', size: 1.3, many: 10, loose: 1.1 }] },
  // Pink Spires, Sugar Tyme: flowers so thick at full size that they hide the leaves.
  showycrab: { leaf: 'crabapple', bark: 'crabapple', leader: false, angle: 28, tropism: 0.35, arrange: 'alternate', perShoot: 5, twiggy: 0.85, spurs: true, scaffolds: 5, shift: { from: 8, to: 38 },
    ornaments: [{ type: 'blossom', md: ['04-27', '05-29'], fade: 0.22, bloom: true, art: 'crab', size: 1.3, many: 10, loose: 1.1 }, MALUS_POME] },
  weepingcrab: { leaf: 'crabapple', under: 'leaf', bark: 'crabapple', shift: { from: 8, to: 45 }, leader: false, angle: 60, tropism: -0.1, arrange: 'alternate', perShoot: 6, twiggy: 0.6, weeping: true, frame: CURTAIN,
    ornaments: [{ type: 'blossom', md: ['04-27', '05-29'], fade: 0.22, bloom: true, art: 'crab', size: 1.15, many: 5, loose: 0.28, fill: 1 }, { ...MALUS_POME, size: 0.8 }] },
  spirecrab: { leaf: 'crabapple', bark: 'crabapple', leader: false, angle: 20, tropism: 0.5, arrange: 'alternate', perShoot: 5, twiggy: 0.5, spurs: true, shift: { from: 8, to: 38 }, frame: SPIRES,
    ornaments: [{ type: 'blossom', md: ['04-27', '05-29'], fade: 0.22, bloom: true, art: 'crab', size: 1.3, many: 8, loose: 0.5, fill: 1 }, MALUS_POME] },
  // Red horse chestnut: rosy spikes with yellow throats, and leaves that hold through summer.
  redhorsechestnut: { leaf: 'buckeye', bark: 'oak', leader: false, angle: 42, tropism: 0.25, arrange: 'opposite', perShoot: 4, twiggy: 0.65, scaffolds: 5, pheno: { out: -5, drop: -5 },
    ornaments: [{ type: 'panicle', from: 10, to: 30, bloom: true, size: 1.5, many: 3, loose: 1.2 }, { type: 'drupe', from: 100, to: 140, color: [0x8a6a3a, 0x5a3a20], size: 2 }] },
  // Magnolias: big goblets on bare twigs (Ann, Jane, Galaxy, Butterflies) and many-petaled stars (Royal Star, Leonard Messel).
  gobletmagnolia: { leaf: 'magnolia', bark: 'beech', leader: false, angle: 38, tropism: 0.35, arrange: 'alternate', perShoot: 4, twiggy: 0.65, scaffolds: 5,
    ornaments: [{ type: 'blossom', from: -12, to: 8, bloom: true, art: 'goblet', size: 1.15, many: 2, stand: true }] },
  treemagnolia: { leaf: 'magnolia', bark: 'beech', leader: true, angle: 42, tropism: 0.35, arrange: 'alternate', perShoot: 4, twiggy: 0.7,
    ornaments: [{ type: 'blossom', from: -14, to: 5, bloom: true, art: 'goblet', size: 1.5, many: 3, stand: true }] },
  starmagnolia: { leaf: 'magnolia', bark: 'beech', leader: false, angle: 44, tropism: 0.25, arrange: 'alternate', perShoot: 5, twiggy: 0.8, scaffolds: 6,
    ornaments: [{ type: 'blossom', from: -18, to: 0, bloom: true, art: 'star', size: 1, many: 4 }] },
  // Kousa dogwood: pointed white bracts above the leaves in June, raspberry-like fruit, mottled bark.
  kousa: { leaf: 'kousa', bark: 'planetree', leader: false, angle: 50, tropism: 0.1, arrange: 'opposite', perShoot: 5, twiggy: 0.8, scaffolds: 5,
    ornaments: [{ type: 'blossom', from: 34, to: 62, bloom: true, art: 'kousa', size: 1.8, many: 4, loose: 0.5 }, { type: 'drupe', from: 115, to: 165, color: [0xd05a62, 0xb83a48], size: 1.7 }] },
  // Seven-son flower: cream flowers in late summer, then the sepals turn rose red. Tan bark in long strips.
  sevenson: { leaf: 'sevenson', bark: 'tanpeel', leader: false, angle: 30, tropism: 0.3, arrange: 'opposite', perShoot: 5, twiggy: 0.75, scaffolds: 5, pheno: { out: -3, drop: 8 },
    ornaments: [{ type: 'panicle', from: 100, to: 130, bloom: true, size: 1, many: 2 }, { type: 'panicle', from: 128, to: 176, colors: [0xd88a7a, 0xc83a50, 0xa83a48], size: 0.95, many: 2 }] },
  pawpaw: { leaf: 'pawpaw', bark: 'smooth', leader: true, angle: 50, tropism: 0.15, arrange: 'alternate', perShoot: 5, twiggy: 0.5, pheno: { out: 8, drop: 0 },
    ornaments: [{ type: 'drupe', from: 90, to: 150, color: [0x8a9a4a, 0xa0a048], size: 3.6 }] },
  // Weeping pussy willow: silver catkins down every cord in early spring, gold with pollen as they age.
  pussywillow: { leaf: 'pussywillow', bark: 'willow', leader: false, angle: 60, tropism: -0.1, arrange: 'alternate', perShoot: 6, twiggy: 0.4, weeping: true, frame: { ...UMBRELLA, layers: 3, arches: 14, slope: 0.25, weep: 1 },
    pheno: { out: -4, drop: 4 },
    ornaments: [{ type: 'pussy', from: -42, to: -2, bloom: true, color: [0xd8d8cc, 0xd4cc90], fill: 1 }] },
  blackgum: { leaf: 'blackgum', bark: 'oak', leader: true, angle: 78, tropism: 0, arrange: 'alternate', perShoot: 6, twiggy: 0.75 },

  // Conifers keep their branches, needles and colors in conifers.js and coniferSpecies.js; here, only bark and leaf season.
  spruce: { conifer: true, bark: 'spruce' },
  bluespruce: { conifer: true, bark: 'spruce' },
  norway: { conifer: true, bark: 'spruce' },
  weepingspruce: { conifer: true, bark: 'spruce' },
  pine: { conifer: true, bark: 'pine' },
  redpine: { conifer: true, bark: 'pine' },
  whitepine: { conifer: true, bark: 'whitepine' },
  scotchpine: { conifer: true, bark: 'scotch' },
  arborvitae: { conifer: true, bark: 'cedar' },
  juniper: { conifer: true, bark: 'cedar' },
  yew: { conifer: true, bark: 'cedar' },
  fir: { conifer: true, bark: 'fir' },
  tamarack: { conifer: true, deciduous: true, bark: 'larch', pheno: { out: -5, drop: 6 } },
  cedar: { conifer: true, bark: 'fir' },
  hemlock: { conifer: true, bark: 'spruce' },
  falsecypress: { conifer: true, bark: 'cedar' },
  sequoia: { conifer: true, bark: 'redwood' },
  redwood: { conifer: true, deciduous: true, bark: 'redwood', pheno: { out: 3, drop: 14 } },
  baldcypress: { conifer: true, deciduous: true, bark: 'redwood', pheno: { out: 10, drop: 14 } },
};

/* Where each profile's leaf season sits against the plan's leaf-out and
   leaf-drop dates, in days (+ later). Also used by the shade engine. */
const PHENO = {
  buroak: { out: 7, drop: 0 }, swampoak: { out: 7, drop: 0 }, locust: { out: 7, drop: -7 },
  podlesslocust: { out: 7, drop: -7 }, acclaimlocust: { out: 7, drop: -7 }, skylinelocust: { out: 7, drop: -7 }, goldlocust: { out: 7, drop: -7 }, walnut: { out: 12, drop: -12 },
  cottonwood: { out: 0, drop: -5 }, broadoak: { out: 5, drop: 6 }, americanwhiteoak: { out: 7, drop: 3 }, chinkapin: { out: 7, drop: 0 }, leaderoak: { out: 7, drop: 0 }, leaderplane: { out: 7, drop: 0 },
  willow: { out: -10, drop: 12 }, aspen: { out: 0, drop: -5 }, poplar: { out: 0, drop: -5 }, columnaraspen: { out: 0, drop: -5 },
};
/*
 * Height growth of a young, established tree on a decent site, in feet per
 * year. Classes follow the Arbor Day Foundation's: slow ≤ 1 ft, medium
 * 1–2 ft, fast ≥ 2 ft; the figures within each class come from the extension
 * and arboretum fact sheets in docs/botany.md. Growth slows as a tree nears
 * its mature height (see growth in app.js).
 */
const GROWTH = {
  maple: 2.5, norwaymaple: 1.2, sugarmaple: 1.2, redmaple: 1.8, silvermaple: 3, boxelder: 2.5, jmaple: 0.9,
  linden: 1.7, littleleaf: 1.3, birch: 1.6, riverbirch: 2.2, alder: 2.5, aspen: 2.5, poplar: 4, columnaraspen: 2.5,
  hackberry: 1.7, hackberrycol: 1.6, elm: 2.2, siberianelm: 3, buroak: 1, whiteoak: 1.5, swampoak: 1.5,
  pinoak: 2, redoak: 2, willow: 3, crabapple: 1.2, apple: 1.2, hydrangea: 1.5, smoketree: 1.2, ninebark: 1.5, locust: 2.2, ash: 2,
  coffeetree: 1.4, buckeye: 1, treelilac: 1.2, serviceberry: 1.2, chokecherry: 2, plum: 1.4, hawthorn: 1,
  mtnash: 1.4, pagoda: 1, dogwood: 1, ironwood: 0.9, bluebeech: 0.9, ginkgo: 1.1, magnolia: 1.3, densemagnolia: 0.8, redbud: 1.6, bronzeredbud: 1.6,
  sweetgum: 1.7, tulip: 2.5, blackgum: 1, broadleaf: 1.5, planetree: 2.5, katsura: 1.8, pear: 1.7,
  ivorybirch: 2.2, dwarfbirch: 0.5, japaneseelm: 1.7, earlysugar: 1.2, scorchfree: 1.2, pekinlilac: 1.2,
  broadoak: 1.3, americanwhiteoak: 1, chinkapin: 1.3, leaderoak: 1.6, podlesslocust: 2.2, acclaimlocust: 2.2, skylinelocust: 2, goldlocust: 1.8, cottonwood: 4,
  miyabemaple: 1.6, paperbarkmaple: 0.8, leaderplane: 2.5, walnut: 1.8, goldenrain: 1.3, yellowwood: 1.2, beech: 1, tricolorbeech: 0.8, weepingbeech: 1,
  kwanzan: 1.6, weepingcherry: 1, rubyfalls: 0.8, columnarredmaple: 2, pansyredbud: 1.5, lavendertwist: 0.8, fruitlesscrab: 1.4, showycrab: 1.3, spirecrab: 1.3, weepingcrab: 0.9, redhorsechestnut: 1,
  gobletmagnolia: 1, treemagnolia: 1.5, starmagnolia: 0.7, kousa: 1.1, sevenson: 1.4, pawpaw: 1.2, pussywillow: 1,
  spruce: 1, bluespruce: 1, norway: 2, weepingspruce: 0.7, fir: 1, pine: 0.5, redpine: 1.5, whitepine: 2.2,
  scotchpine: 1.5, tamarack: 2, arborvitae: 0.9, juniper: 1, yew: 0.5,
  cedar: 1.1, hemlock: 1.1, falsecypress: 0.5, sequoia: 1.25, redwood: 0.6, baldcypress: 0.6,
};
export function growthRate(key) {
  return GROWTH[key] ?? 1.5;
}

export function phenology(key) {
  return SPECIES[key]?.pheno || PHENO[key] || { out: 0, drop: 0 };
}

/* Name → profile, checked in order; the first match wins. */
const BY_NAME = [
  [/ninebark|physocarpus/, 'ninebark'],
  [/smoke ?tree|smoke ?bush|cotinus/, 'smoketree'],
  [/tamarack|larch|larix/, 'tamarack'],
];
const CONIFER_BY_NAME = [
  [/arborvitae|thuja/, 'arborvitae'],
  [/\byew\b|taxus/, 'yew'],
  [/hemlock|tsuga/, 'hemlock'],
  [/juniper|cedar/, 'juniper'],
  [/weeping.*spruce|spruce.*(weeping|pendula)|glauca 'pendula'/, 'weepingspruce'],
  [/\bfir\b|abies/, 'fir'],
  [/white pine|strobus/, 'whitepine'],
  [/scotch|scots pine|sylvestris/, 'scotchpine'],
  [/norway pine|red pine|resinosa/, 'redpine'],
  [/pine|mugo/, 'pine'],
];
const BROADLEAF_BY_NAME = [
  // NDSU's introductions that differ from their species' model
  [/northern tribute/, 'ivorybirch'],
  [/cinnamon curls/, 'dwarfbirch'],
  [/northern empress|japanese elm/, 'japaneseelm'],
  [/september flare/, 'earlysugar'],
  [/lavaburst|prairie torch/, 'scorchfree'],
  [/pekin lilac|copper curls/, 'pekinlilac'],
  [/northern herald/, 'bronzeredbud'],
  [/spring welcome/, 'densemagnolia'],
  // Varieties and trees with a model of their own, before the genus they would fall into
  [/spring snow/, 'fruitlesscrab'],
  [/pink spires/, 'spirecrab'],
  [/sugar tyme/, 'showycrab'],
  [/ruby tears|louisa|weeping crab/, 'weepingcrab'],
  [/pussy ?willow|salix caprea|discolor/, 'pussywillow'],
  [/armstrong/, 'columnarredmaple'],
  [/northern acclaim/, 'acclaimlocust'],
  [/skyline/, 'skylinelocust'],
  [/shademaster/, 'podlesslocust'],
  [/sunburst|suncole/, 'goldlocust'],
  [/new horizon/, 'japaneseelm'],
  [/miyabe|state street/, 'miyabemaple'],
  [/paperbark|griseum/, 'paperbarkmaple'],
  [/heritage.*birch/, 'ivorybirch'],
  [/chinkapin|chinquapin|muehlenbergii/, 'chinkapin'],
  [/american dream|jfs-kw12qb/, 'leaderoak'],
  [/(?<!swamp )white oak/, 'americanwhiteoak'],
  [/exclamation/, 'leaderplane'],
  [/walnut|juglans/, 'walnut'],
  [/golden ?rain|koelreuteria/, 'goldenrain'],
  [/yellow ?wood|cladrastis/, 'yellowwood'],
  [/purple fountain|weeping.*beech/, 'weepingbeech'],
  [/tri-?color.*beech|roseomarginata/, 'tricolorbeech'],
  [/(?<!blue |water )beech|fagus/, 'beech'],
  [/kwanzan|kanzan/, 'kwanzan'],
  [/snow fountain|weeping.*cherry/, 'weepingcherry'],
  [/forest pansy/, 'pansyredbud'],
  [/ruby falls/, 'rubyfalls'],
  [/lavender twist|weeping.*redbud/, 'lavendertwist'],
  [/fort mcnair|red horse ?chestnut|carnea/, 'redhorsechestnut'],
  [/galaxy|butterflies/, 'treemagnolia'],
  [/\bann\b.*magnolia|\bjane\b.*magnolia|saucer magnolia/, 'gobletmagnolia'],
  [/star magnolia|royal star|leonard messel|stellata/, 'starmagnolia'],
  [/kousa/, 'kousa'],
  [/seven-? ?son|heptacodium/, 'sevenson'],
  [/paw ?paw|asimina/, 'pawpaw'],
  [/hydrangea/, 'hydrangea'],
  [/crab|prairifire/, 'crabapple'],
  [/apple|honeycrisp|domestica/, 'apple'],
  [/willow/, 'willow'],
  [/japanese maple|palmatum|bloodgood/, 'jmaple'],
  [/sugar maple|saccharum\b|fall fiesta|unity/, 'sugarmaple'],
  [/silver maple|saccharinum/, 'silvermaple'],
  [/red maple|rubrum|northwood|firedance|red sunset/, 'redmaple'],
  [/box ?elder|negundo/, 'boxelder'],
  [/crimson king|royal red|norway maple|platanoides|crimson sunset/, 'norwaymaple'],
  [/maple/, 'maple'],
  [/greenspire|littleleaf|cordata/, 'littleleaf'],
  [/linden|basswood/, 'linden'],
  [/river birch/, 'riverbirch'],
  [/birch/, 'birch'],
  [/hackberry|celtis/, 'hackberry'],
  [/locust|gleditsia/, 'locust'],
  [/alder/, 'alder'],
  [/siberian elm|pumila/, 'siberianelm'],
  [/elm/, 'elm'],
  [/bur oak|burr oak|macrocarpa/, 'buroak'],
  [/pin oak|ellipsoidalis|palustris/, 'pinoak'],
  [/red oak|rubra/, 'redoak'],
  [/spire|english oak|robur/, 'whiteoak'],
  [/oak/, 'swampoak'],
  [/mountain ash|sorbus/, 'mtnash'],
  [/\bash\b|fraxinus/, 'ash'],
  [/coffee ?tree|gymnocladus/, 'coffeetree'],
  [/buckeye|aesculus|horse ?chestnut/, 'buckeye'],
  [/lilac|syringa/, 'treelilac'],
  [/serviceberry|amelanchier|saskatoon|juneberry/, 'serviceberry'],
  [/chokecherry|virginiana|schubert/, 'chokecherry'],
  [/plum|cherry|prunus/, 'plum'],
  [/hawthorn|crataegus/, 'hawthorn'],
  [/pagoda|alternifolia/, 'pagoda'],
  [/dogwood|cornus/, 'dogwood'],
  [/ironwood|ostrya/, 'ironwood'],
  [/blue beech|musclewood|hornbeam|carpinus/, 'bluebeech'],
  [/ginkgo/, 'ginkgo'],
  [/magnolia/, 'magnolia'],
  [/redbud|cercis/, 'redbud'],
  [/sweet ?gum|liquidambar/, 'sweetgum'],
  [/tulip|liriodendron/, 'tulip'],
  [/black ?gum|tupelo|nyssa/, 'blackgum'],
  [/sycamore|plane ?tree|platanus/, 'planetree'],
  [/katsura|cercidiphyllum/, 'katsura'],
  [/\bpear\b|pyrus/, 'pear'],
  // No model of their own yet: a maple's, whatever crown shape they are given.
  [/catalpa|maackia/, 'maple'],
];

/** Which profile a plan tree grows from: its variety or look (the preset it was planted as) where we can tell, else by shape.
    The name a person gives a tree never counts once it has a look. */
export function speciesFor(t) {
  if (mapleKey(t)) return 'jmaple';
  if (coniferKey(t)) return CONIFERS[coniferKey(t)].species;
  const n = (t.look || t.name || '').toLowerCase();
  const narrow = t.shape === 'fastigiate' || t.shape === 'columnar';
  for (const [re, key] of BY_NAME) if (re.test(n)) return key;
  if (t.evergreen) {
    for (const [re, key] of CONIFER_BY_NAME) if (re.test(n)) return key;
    if (/norway spruce/.test(n) && t.shape !== 'columnar') return 'norway';
    if (/blue.*spruce|pungens/.test(n)) return 'bluespruce';
    return 'spruce';
  }
  if (/aspen/.test(n)) return narrow ? 'columnaraspen' : 'aspen';
  if (/^((eastern|plains) )?cottonwood/.test(n) && !narrow) return 'cottonwood';
  if (/^english oak/.test(n) && !narrow) return 'broadoak';
  if (/poplar|cottonwood/.test(n)) return narrow ? 'columnaraspen' : 'poplar';
  for (const [re, key] of BROADLEAF_BY_NAME) {
    if (!re.test(n)) continue;
    if (key === 'hackberry' && narrow) return 'hackberrycol';
    return key;
  }
  return { round: 'maple', oval: 'maple', spreading: 'swampoak', vase: 'elm', linden: 'linden', weeping: 'willow', mound: 'jmaple', fastigiate: 'whiteoak' }[t.shape] || 'broadleaf';
}

/* Bark: EZ-Tree scanned type, tint, and whether to paint it procedurally. */
export const BARK = {
  maple: { scan: 'oak', tint: 0xa8a092 },
  linden: { scan: 'oak', tint: 0x9a948a },
  birch: { paint: 'birch', tint: 0xf2efe8 },
  riverbirch: { paint: 'riverbirch', tint: 0xc89a7a },
  ivorybirch: { paint: 'ivorybirch', tint: 0xe4d2ba },
  copper: { paint: 'copper', tint: 0xb0683a },
  planetree: { paint: 'planetree', tint: 0xd0cab4 },
  alder: { scan: 'birch', tint: 0x8a8278 },
  aspen: { paint: 'aspen', tint: 0xdfe2cf },
  poplar: { scan: 'oak', tint: 0xaaa597 },
  hackberry: { paint: 'hackberry', tint: 0xa8a298 },
  elm: { scan: 'oak', tint: 0x9a9388 },
  oak: { scan: 'oak', tint: 0x8e867a },
  willow: { scan: 'willow', tint: 0x9a8a78 },
  crabapple: { scan: 'oak', tint: 0x8a7a6c },
  hydrangea: { scan: 'willow', tint: 0xa08a70 },
  locust: { scan: 'oak', tint: 0x7a6d60 },
  spruce: { scan: 'pine', tint: 0x8c7f70 },
  pine: { scan: 'pine', tint: 0xa07a5a },
  cedar: { scan: 'willow', tint: 0x8e6a52 },
  redwood: { scan: 'willow', tint: 0xa06a48 },
  brown: { scan: 'oak', tint: 0x9a8e80 },
  smooth: { scan: 'birch', tint: 0xb4b0a8 },
  cherry: { scan: 'birch', tint: 0x8a5a4a },
  ash: { scan: 'oak', tint: 0x9a9284 },
  ginkgo: { scan: 'oak', tint: 0x9a8c7a },
  fir: { scan: 'birch', tint: 0x9a968e },
  whitepine: { scan: 'pine', tint: 0x7a746c },
  scotch: { scan: 'pine', tint: 0xc07a4a },
  larch: { scan: 'pine', tint: 0x9a7058 },
};
