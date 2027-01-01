/*
 * The yard's everyday conifers: spruces, firs, pines, arborvitae and junipers,
 * and the weeping Alaska cedars. Same settings as the named varieties in
 * conifers.js, which explains each block.
 *
 * Big trees wear whole branch ends ('bough' shoots) so their needles stay life
 * size. `growth: 'species'` keeps the slowing growth curve of a full-sized tree;
 * without it a plant holds its listed inches a year up to garden size.
 * `train` lists the ways a weeping variety can be trained (coniferFrames.js).
 */

/* Evergreen color through the year: pale new growth in spring, a little duller in winter. */
export const green = (leaf, { tip = null, amount = 0.45, winter = null, under = leaf, stem = 0x8a6a48, uneven = 0.35, ...more } = {}) => ({
  open: winter ?? leaf,
  stages: winter ? [{ day: [10, 45], color: leaf }, { day: [180, 230], color: winter }] : [{ day: [60, 110], color: leaf }],
  ...(tip ? { tip: { color: tip, amount, from: 12, day: [45, 105] } } : {}),
  under, stem, uneven, ...more,
});
export const bough = (length, of, more = {}) => ({ kind: 'bough', length, of, ...more });
export const SPRUCE = { kind: 'brush', length: 6, needle: 0.85, width: 0.085, angle: 0.95, count: 150 };
export const FIR = { kind: 'brush', length: 6, needle: 1, width: 0.12, angle: 1.15, count: 60 };
export const spruceCones = (size, amount = 0.1) => ({ amount, size, ripe: [0x8a6444, 0x75523a] });

export const SPRUCE_TIERS = { kind: 'tier', whorl: 1.15, per: 7, low: -0.16, top: 0.5, sag: 0.06, lift: 0.14, uneven: 0.2, between: 0.6, sway: 0.01, lump: 0.1, core: 0.42 };
export const SPRUCE_DRESS = { bare: 0.15, gap: 0.42, pitch: 0.42, fan: 0.42, reach: 3.5, splay: 0.75, flat: 0.75, hang: 0.16, tuft: 3, wood: false };
/* Tight columns: short limbs close to the trunk, over a dark heart. */
export const COLUMN_TIERS = { kind: 'tier', whorl: 0.6, per: 7, low: 0.25, top: 1, sag: 0.02, lift: 0.1, uneven: 0.18, between: 0.6, sway: 0.01, lump: 0.14, core: 0.5, point: 0.28 };
/* Foxtails of short needles hugging a long twig (bristlecone). */
export const foxtail = (more) => ({ kind: 'tuft', length: 6.5, needle: 1.7, width: 0.085, angle: 0.9, count: 120, crowd: 0.95, from: 0.04, ...more });
/* Bushy pines: fat, blunt foxtails, up-curved and packed shoulder to shoulder over the whole crown. */
export const plume = (more) => ({ kind: 'plume', length: 9, needle: 2.6, width: 0.085, angle: 0.85, ...more });
export const BUSHY = (more) => ({ kind: 'mound', tip: 0.95, lump: 0.3, shell: 1.5, rise: 0.6, trunk: 0.7, arch: -0.12, wander: 0.3, core: 0.45, inset: 0.3, most: 7000, ...more });
export const BUSHY_DRESS = { gap: 0.48, splay: 0.72, tuft: 5, up: 0.6, loose: 0.14 };

/* Arborvitae: flat fans of scale leaves, stood on edge and packed to an even face. */
export const fans = (more) => ({ kind: 'cord', length: 8, width: 0.12, scale: 0.27, every: 3, fork: 0.62, side: 0.42, crinkle: 0.06, arch: 0.18, ...more });
export const ARB = (more) => ({ kind: 'mound', tip: 0.42, lump: 0.14, shell: 2, rise: 0.85, trunk: 0.86, arch: 0, core: 0.55, inset: 0.6, most: 7000, ...more });
export const ARB_DRESS = { gap: 0.55, splay: 0.4, tuft: 4, up: 0.4, loose: 0.3, tumble: 0.9 };
/* Junipers: fine, whippy plumes that break the outline. */
/* Modelled plumes for the big upright junipers: sheaves of fat little cords, swept up and packed close. */
export const sheaf = (length, more = {}, of = {}) => bough(length, { kind: 'frond', length: 5, needle: 1.5, width: 0.13, angle: 0.62, ...of }, { pairs: 3, side: 0.55, splay: 0.42, round: 1.6, lift: 0.1, ...more });
/* Junipers with a tidy outline: short limbs swept up round a trunk. */
export const NEAT_JUN = (more) => ({ kind: 'tier', whorl: 0.42, per: 9, low: 0.3, top: 1.8, sag: 0.06, lift: 0.14, uneven: 0.1, between: 0.6, sway: 0.01, lump: 0.05, point: 0.5, ...more });
export const NEAT_DRESS = { bare: 0.08, gap: 0.46, pitch: 0.42, fan: 0.42, reach: 0.9, splay: 0.5, up: 0.8, tuft: 3, loose: 0.12 };
export const SHEAF_DRESS = { gap: 0.5, splay: 0.36, tuft: 3, up: 0.8, loose: 0.12 };
export const plumes = (more) => ({ kind: 'cord', length: 9, width: 0.11, scale: 0.29, every: 3, fork: 0.36, side: 0.3, crinkle: 0.07, stems: 1, arch: 0.05, ...more });
export const JUN = (more) => ({ kind: 'mound', tip: 0.42, lump: 0.3, shell: 2.3, rise: 0.88, trunk: 0.86, arch: 0, core: 0.42, inset: 0.6, most: 7000, ...more });
export const JUN_DRESS = { gap: 0.5, splay: 0.34, tuft: 4, up: 0.8, loose: 0.22, tumble: 1.1 };

/* Alaska cedar: a few swooping arms, each hung with its own curtain, daylight between. */
export const SPRAY = { kind: 'cord', length: 15, width: 0.13, scale: 0.3, every: 3, fork: 0.5, side: 0.3, crinkle: 0.05, arch: 0.1 };
export const CEDAR_DRESS = { bare: 0.02, gap: 0.42, pitch: 0.6, fan: 0.1, reach: 0.4, splay: 0.24, hang: 0.9, tuft: 1, tumble: 0.9, flat: 0.5, loose: 0.1 };
export const CEDAR = (more) => ({ kind: 'weep', step: 0.9, reach: 0.98, uneven: 0.45, over: 0.5, rise: 0.06, fall: 0.5, lift: 0.14, curtain: [0.7, 2.3], gap: 0.2, nod: 1.1, sway: 0.03, skirt: 0.1, full: 22, lump: 0.16, ...more });
export const cedarGreen = (leaf, under) => green(leaf, { tip: 0x86a462, amount: 0.25, under, stem: 0x8a5a40, uneven: 0.4 });
export const cedarCones = { amount: 0.02, size: 0.4, ripe: [0x8a8a5a, 0x7a5a3a] };
export const UPRIGHT = ['staked', 'serpentine', 'arch'];
export const ANY = ['staked', 'serpentine', 'arch', 'sprawl'];

export const SPECIES_CONIFERS = {
  // ---- Weeping Alaska cedars
  // Gently swooping, level limbs hung with curtains; broad at the base (Iseli, Oregon State).
  pendula: {
    name: 'Weeping Alaska Cedar', species: 'falsecypress', train: UPRIGHT,
    frame: CEDAR({ step: 0.52, reach: 1.06, fall: 0.36, lift: 0.18 }),
    shoot: SPRAY, foliage: CEDAR_DRESS, cones: cedarCones, color: cedarGreen(0x557a46, 0x7c9a72),
  },
  // A spire with long arms and second leaders standing beside it (Iseli).
  jubilee: {
    name: 'Jubilee Weeping Alaska Cedar', species: 'falsecypress', train: UPRIGHT,
    frame: CEDAR({ step: 0.6, reach: 0.9, uneven: 0.8, fall: 0.62, curtain: [0.8, 2.6], arms: 2, skirt: 0.3, nod: 0.8 }),
    shoot: SPRAY, foliage: CEDAR_DRESS, cones: cedarCones, color: cedarGreen(0x4a7440, 0x74946a),
  },
  // Foliage clasped to the trunk, with the odd arm reaching out (Iseli).
  strictweeping: {
    name: 'Strict Weeping Alaska Cedar', species: 'falsecypress', train: UPRIGHT,
    frame: CEDAR({ step: 0.5, reach: 0.95, uneven: 0.8, over: 0.55, fall: 1.1, curtain: [0.8, 2.4], gap: 0.24, arms: 1, skirt: 0.25, nod: 0.9, sway: 0.1 }),
    shoot: SPRAY, foliage: CEDAR_DRESS, cones: cedarCones, color: cedarGreen(0x527a48, 0x7c9a72),
  },
  // Narrowest of all: limbs fall straight down a bowing leader, then a skirt spreads at its foot (ACS).
  greenarrow: {
    name: 'Green Arrow Alaska Cedar', species: 'falsecypress', train: UPRIGHT,
    frame: CEDAR({ step: 0.45, reach: 0.8, uneven: 0.78, over: 0.6, fall: 1.5, lift: 0.05, curtain: [0.8, 2.4], gap: 0.24, skirt: 0.9, nod: 1.3, sway: 0.16 }),
    shoot: SPRAY, foliage: CEDAR_DRESS, cones: cedarCones, color: cedarGreen(0x4e7652, 0x7e9c84),
  },

  // ---- Weeping spruces
  // Stiff limbs bend over at the trunk and hang in shingled swags under a bare spike (Iseli, ACS).
  weepingwhite: {
    name: 'Weeping White Spruce', species: 'spruce', train: UPRIGHT,
    frame: { kind: 'weep', step: 0.14, reach: 1.08, uneven: 0.58, over: 0.72, rise: 0.3, fall: 0.5, drop: 1.8, lift: 0.14, spike: 1.1, sway: 0.015, skirt: 0.3, lump: 0.42, full: 14 },
    shoot: { kind: 'brush', length: 6, needle: 1.05, width: 0.11, angle: 1, count: 170 },
    foliage: { bare: 0.02, gap: 0.36, pitch: 0.5, fan: 0.34, reach: 1.1, splay: 0.5, flat: 0.45, hang: 0.85, tuft: 2, loose: 0.14 },
    cones: spruceCones(1.6, 0.03),
    color: green(0x86a878, { tip: 0xa0bc8c, under: 0x8aa698 }),
  },
  // Long ropes of yellow needles down the stake, pooling on the ground (Iseli).
  golddrift: {
    name: 'Gold Drift Weeping Norway Spruce', species: 'norway', train: ANY,
    frame: { kind: 'weep', step: 0.13, reach: 0.95, uneven: 0.55, over: 0.55, rise: 0.22, fall: 0.5, drop: 1.7, lift: 0.14, spike: 0.5, sway: 0.03, skirt: 0.9, lump: 0.3, full: 9 },
    shoot: { kind: 'brush', length: 6, needle: 0.95, width: 0.11, angle: 1.05, count: 150 },
    foliage: { bare: 0, gap: 0.36, pitch: 0.55, fan: 0.3, reach: 0.9, splay: 0.5, flat: 0.3, hang: 0.8, tuft: 2, loose: 0.16 },
    color: green(0xd2cc44, { tip: 0xd6e04a, amount: 0.8, winter: 0xa49c3c, under: 0xa8a840, stem: 0xa07840 }),
  },

  // ---- Spruces
  norway: {
    name: 'Norway Spruce', species: 'norway', growth: 'species',
    frame: { ...SPRUCE_TIERS, whorl: 1.5, low: -0.2, top: 0.45, sag: 0.1, lift: 0.2, uneven: 0.24, core: 0.36 },
    shoot: bough(19, SPRUCE, { side: 0.5 }), foliage: { ...SPRUCE_DRESS, hang: 0.5 },
    cones: spruceCones(5), color: green(0x44682e, { tip: 0x86a84a }),
  },
  cupressina: {
    name: 'Columnar Norway Spruce', species: 'norway', growth: 'species',
    frame: { ...COLUMN_TIERS, whorl: 0.75, top: 1.3 },
    shoot: bough(13, SPRUCE), foliage: { ...SPRUCE_DRESS, hang: 0, up: 0.35, reach: 1.2 },
    cones: spruceCones(5, 0.04), color: green(0x42662e, { tip: 0x86a84a }),
  },
  bluespruce: {
    name: 'Colorado Blue Spruce', species: 'bluespruce', growth: 'species',
    frame: { ...SPRUCE_TIERS, low: -0.06 },
    shoot: bough(16, { ...SPRUCE, needle: 1.05, width: 0.12, angle: 1.05 }), foliage: { ...SPRUCE_DRESS, hang: 0.04 },
    cones: spruceCones(3), color: green(0x86a68e, { tip: 0xb0ccb8, under: 0x8aa8a8 }),
  },
  blackhills: {
    name: 'Black Hills spruce', species: 'spruce', growth: 'species',
    frame: { ...SPRUCE_TIERS, whorl: 0.95, uneven: 0.16, core: 0.5 },
    shoot: bough(13, { ...SPRUCE, needle: 0.62 }), foliage: { ...SPRUCE_DRESS, hang: 0.08 },
    cones: spruceCones(1.8), color: green(0x56795a, { tip: 0x96b48c }),
  },
  fatalbert: {
    name: 'Fat Albert Blue Spruce', species: 'bluespruce', growth: 'species',
    frame: { ...SPRUCE_TIERS, whorl: 0.85, low: 0.05, uneven: 0.12, lump: 0.07, core: 0.52 },
    shoot: bough(12, { ...SPRUCE, needle: 1, width: 0.11, angle: 1.05 }), foliage: { ...SPRUCE_DRESS, hang: 0 },
    cones: spruceCones(3, 0.05), color: green(0x8aaa94, { tip: 0xb4d0bc, under: 0x8aa8a8 }),
  },
  meyer: {
    name: 'Meyer Spruce', species: 'bluespruce', growth: 'species',
    frame: { ...SPRUCE_TIERS, low: 0 },
    shoot: bough(16, { ...SPRUCE, needle: 0.9, width: 0.11 }), foliage: { ...SPRUCE_DRESS, hang: 0.06 },
    cones: spruceCones(3), color: green(0x709072, { tip: 0xa0bcac, under: 0x84a098 }),
  },
  bluetotem: {
    name: 'Blue Totem Spruce', species: 'bluespruce', growth: 'species',
    frame: COLUMN_TIERS,
    shoot: bough(9, { ...SPRUCE, length: 4.5, needle: 0.9, width: 0.1, angle: 1.05 }), foliage: { ...SPRUCE_DRESS, hang: 0, up: 0.3, reach: 0.9, wood: true },
    color: green(0x86a68c, { tip: 0xb0ccb8, under: 0x8aa8a8 }),
  },
  // A dense globe of thin needles on fans of stiff twigs (Iseli, ACS).
  motala: {
    name: 'Motala Norway Spruce', species: 'norway',
    frame: { kind: 'mound', tip: 0.28, lump: 0.18, shell: 1.9, rise: 0.35, arch: 0.05, trunk: 0.15, core: 0.58 },
    shoot: { kind: 'brush', length: 3.4, needle: 0.5, width: 0.075, angle: 1, count: 70, bud: true }, foliage: { gap: 0.6, splay: 0.65, tuft: 3, up: 0.2 },
    color: green(0x4c7838, { tip: 0x90b04c, under: 0x6a8e50 }),
  },

  // ---- Firs
  concolor: {
    name: 'Concolor Fir', species: 'fir', growth: 'species',
    frame: { ...SPRUCE_TIERS, low: 0.02, sag: 0.02, lift: 0.1, core: 0.36 },
    shoot: bough(16, { ...FIR, needle: 1.9, width: 0.13, angle: 0.95, bend: 0.5 }), foliage: { ...SPRUCE_DRESS, hang: 0, flat: 0.9 },
    cones: { amount: 0.04, size: 3.5, ripe: [0x8a8060, 0x7a6248], up: true }, color: green(0x8ca886, { tip: 0xaec6b0, under: 0x98b0a8 }),
  },
  balsam: {
    name: 'Balsam Fir', species: 'fir', growth: 'species',
    frame: { ...SPRUCE_TIERS, whorl: 1, low: 0.04, sag: 0.02, lift: 0.06, core: 0.4 },
    shoot: bough(14, { ...FIR, needle: 0.9 }), foliage: { ...SPRUCE_DRESS, hang: 0, flat: 0.95 },
    cones: { amount: 0.05, size: 3, ripe: [0x6a5a70, 0x7a6248], up: true }, color: green(0x42683e, { tip: 0x8cb45c, under: 0x7c9a86 }),
  },

  // ---- Pines
  // A dense pyramid of many climbing leaders (ACS).
  tannenbaum: {
    name: 'Tannenbaum Mugo Pine', species: 'pine', growth: 'species',
    frame: BUSHY(), shoot: plume(), foliage: BUSHY_DRESS,
    cones: { amount: 0.03, size: 1.6, ripe: [0x7a5a40, 0x8a6a4c] },
    color: green(0x4c7434, { tip: 0x94a860, amount: 0.35, winter: 0x5c7434 }),
  },
  // Larger, looser and blue-green, and it keeps that color in winter (NDSU).
  hyland: {
    name: 'Hyland Splendor Mugo Pine', species: 'pine', growth: 'species',
    frame: BUSHY({ tip: 0.9, lump: 0.36 }), shoot: plume({ length: 10, needle: 2.4 }), foliage: BUSHY_DRESS,
    cones: { amount: 0.03, size: 1.6, ripe: [0x7a5a40, 0x8a6a4c] },
    color: green(0x4e7646, { tip: 0x90a874, amount: 0.35, under: 0x6a8a6c }),
  },
  columnarmugo: {
    name: 'Columnar Mugo Pine', species: 'pine', growth: 'species',
    frame: BUSHY({ tip: 0.62, rise: 0.75, lump: 0.24, trunk: 0.8 }), shoot: plume({ length: 7, needle: 2.1 }), foliage: { ...BUSHY_DRESS, up: 0.8 },
    cones: { amount: 0.03, size: 1.6, ripe: [0x7a5a40, 0x8a6a4c] },
    color: green(0x4a7236, { tip: 0x94a860, amount: 0.35, winter: 0x587236 }),
  },
  // Dark, glossy and even, every shoot a stiff upright brush (ACS, Oregon State).
  compactgem: {
    name: 'Compact Gem Bosnian Pine', species: 'pine', growth: 'species',
    frame: BUSHY({ tip: 0.7, lump: 0.14, core: 0.55 }), shoot: plume({ length: 7.5, needle: 2.9, width: 0.095, angle: 0.75, candle: 0.5 }), foliage: BUSHY_DRESS,
    color: green(0x3c6430, { edge: 0xd8d2ba, edgeAmount: 0.8 }),
  },
  // Long, snapping needles in heavy tufts on short limbs.
  columnarnorwaypine: {
    name: 'Columnar Norway Pine', species: 'redpine', growth: 'species',
    frame: { kind: 'tier', whorl: 0.95, per: 6, low: 0.3, top: 0.9, sag: 0.12, lift: 0.24, uneven: 0.26, between: 0.4, sway: 0.02, lump: 0.24, core: 0.25 },
    shoot: { kind: 'tuft', length: 7, needle: 5, width: 0.13, angle: 1, count: 80, crowd: 0.7, from: 0.2 },
    foliage: { bare: 0.3, gap: 0.55, pitch: 0.55, fan: 0.4, reach: 2, splay: 0.65, up: 0.45, tuft: 3, loose: 0.25 },
    cones: { amount: 0.03, size: 2, ripe: [0x7a5a40, 0x8a6a4c] }, color: green(0x46702e, { tip: 0x8ca84e, amount: 0.3 }),
  },
  // Level plates of soft needles, each whorl clear of the next.
  whitepine: {
    name: 'Eastern White Pine', species: 'whitepine', growth: 'species',
    frame: { kind: 'tier', whorl: 2.5, per: 6, low: 0.06, top: 0.6, sag: 0.05, lift: 0.16, uneven: 0.34, between: 0.35, sway: 0.03, lump: 0.28 },
    shoot: bough(15, { kind: 'tuft', length: 4, needle: 3.6, width: 0.1, angle: 0.95, count: 34, bundle: 3, crowd: 0.6, from: 0.3, bend: 0.4 }, { pairs: 3, lead: 4.5, side: 0.42, base: 0.3, round: 0.5 }),
    foliage: { bare: 0.25, gap: 0.3, pitch: 0.32, fan: 0.42, reach: 4.5, splay: 0.8, flat: 0.9, up: 0.16, tuft: 3, loose: 0.2 },
    cones: { amount: 0.05, size: 5, ripe: [0x8a6a48, 0x7a5a38] }, color: green(0x628c58, { tip: 0x9ab878, amount: 0.3, under: 0x7c9c8c }),
  },
  // Cloud-like masses on bare, orange upper limbs (Oregon State).
  scotchpine: {
    name: 'Scotch Pine', species: 'scotchpine', growth: 'species',
    frame: { kind: 'tier', whorl: 1.7, per: 5, low: 0.2, top: 0.5, sag: -0.08, lift: 0.14, uneven: 0.4, between: 0.4, sway: 0.1, lump: 0.4 },
    shoot: bough(13, { kind: 'tuft', length: 3.6, needle: 2.3, width: 0.1, angle: 1, count: 40, crowd: 0.7, from: 0.15 }, { pairs: 4, lead: 4.5, side: 0.4, base: 0.25, round: 0.8 }),
    foliage: { bare: 0.5, gap: 0.34, pitch: 0.42, fan: 0.6, reach: 4, splay: 0.85, flat: 0.7, up: 0.32, tuft: 4, loose: 0.3 },
    cones: { amount: 0.05, size: 1.6, ripe: [0x7a6248, 0x6a5238] }, color: green(0x6c9062, { tip: 0x9ab480, amount: 0.3, under: 0x7e9c88 }),
  },
  // Soft rosettes on a thin, see-through crown; gold, then bare.
  tamarack: {
    name: 'Tamarack', species: 'tamarack', deciduous: true, growth: 'species',
    frame: { kind: 'tier', whorl: 0.85, per: 6, low: 0, top: 0.5, sag: 0.05, lift: 0.1, uneven: 0.34, between: 0.7, sway: 0.03, lump: 0.2, limb: 0.5 },
    shoot: bough(13, { kind: 'spur', length: 6, needle: 0.8, width: 0.045, spurs: 6, per: 13 }, { pairs: 4, side: 0.45, round: 0.6, twig: 0.08 }),
    foliage: { bare: 0.12, gap: 0.42, pitch: 0.4, fan: 0.5, reach: 3, splay: 0.75, flat: 0.6, hang: 0.25, tuft: 3, twig: 0.025 },
    cones: { amount: 0.05, size: 0.8, ripe: [0x8a6a48, 0x7a5a3a] },
    color: { open: 0xa2c862, stages: [{ day: [18, 55], color: 0x74a050 }, { fall: [0, 0.5], color: 0xdcb030 }, { fall: [0.6, 1], color: 0xb07a2a }], under: 0x86ac70, stem: 0x8a6a4a, uneven: 0.3 },
  },

  // ---- Arborvitae
  techny: {
    name: 'Techny Arborvitae', species: 'arborvitae', growth: 'species', frame: ARB({ tip: 0.75, lump: 0.2 }), shoot: fans({ length: 10.1, width: 0.14, scale: 0.3 }), foliage: ARB_DRESS,
    color: green(0x467630, { under: 0x6a9050 }),
  },
  emerald: {
    name: 'Emerald Green Arborvitae', species: 'arborvitae', growth: 'species', frame: ARB({ tip: 0.45, lump: 0.08 }), shoot: fans(), foliage: ARB_DRESS,
    color: green(0x4a8030, { tip: 0x88b84c, amount: 0.3, under: 0x6a9a50 }),
  },
  holmstrup: {
    name: 'Holmstrup Arborvitae', species: 'arborvitae', growth: 'species', frame: ARB({ tip: 0.38, lump: 0.14 }), shoot: fans({ length: 6.2 }), foliage: ARB_DRESS,
    color: green(0x4c8032, { tip: 0x88b84c, amount: 0.3, under: 0x6a9a50 }),
  },
  northpole: {
    name: 'North Pole Arborvitae', species: 'arborvitae', growth: 'species', frame: ARB({ tip: 0.50, lump: 0.16 }), shoot: fans({ length: 8.4 }), foliage: ARB_DRESS,
    color: green(0x3e6e30, { under: 0x648a50 }),
  },
  pyramidalis: {
    name: 'Pyramidal Arborvitae', species: 'arborvitae', growth: 'species', frame: ARB({ tip: 0.53, lump: 0.18 }), shoot: fans({ length: 9 }), foliage: ARB_DRESS,
    color: green(0x4c7e32, { winter: 0x6a7434, under: 0x6a9a50 }),
  },
  rushmore: {
    name: 'Rushmore Arborvitae', species: 'arborvitae', growth: 'species', frame: ARB({ tip: 0.69, lump: 0.15 }), shoot: fans({ length: 10.1, width: 0.14, scale: 0.3 }), foliage: ARB_DRESS,
    color: green(0x3c6a2e, { under: 0x62884e }),
  },
  technito: {
    name: 'Technito Arborvitae', species: 'arborvitae', growth: 'species', frame: ARB({ tip: 0.43, lump: 0.14 }), shoot: fans({ length: 7.3 }), foliage: ARB_DRESS,
    color: green(0x406e30, { under: 0x648a50 }),
  },
  // Burning gold at the tips, green in the folds, deep amber in winter (Iseli).
  jantar: {
    name: 'Jantar Amber Gold Arborvitae', species: 'arborvitae', growth: 'species', frame: ARB({ tip: 0.47, lump: 0.22 }), shoot: fans(), foliage: ARB_DRESS,
    color: green(0xc4b42c, { winter: 0xc08a20, under: 0x9aa038, uneven: 0.5 }),
  },

  // ---- Junipers
  // A tidy, feathery cone, clothed to the ground (ACS).
  spartan: {
    name: 'Spartan Juniper', species: 'juniper', growth: 'species', frame: NEAT_JUN(), shoot: sheaf(8), foliage: NEAT_DRESS,
    color: green(0x4c7440, { under: 0x648a5c }),
  },
  // Silver-blue flames, loose at the tips (Monrovia, ACS).
  moonglow: {
    name: 'Moonglow Juniper', species: 'juniper', growth: 'species', frame: JUN({ tip: 0.6, lump: 0.26, most: 3800 }), shoot: sheaf(10), foliage: SHEAF_DRESS,
    color: green(0x96ae98, { under: 0x9cb4ae }),
  },
  medora: {
    name: 'Medora Juniper', species: 'juniper', growth: 'species', frame: NEAT_JUN({ whorl: 0.32, lump: 0.1, uneven: 0.16 }), shoot: sheaf(5.5), foliage: NEAT_DRESS,
    color: green(0x789880, { under: 0x88a49c }),
  },
  skyrocket: {
    name: 'Skyrocket Juniper', species: 'juniper', growth: 'species', frame: NEAT_JUN({ whorl: 0.36, low: 1, top: 2.4, lump: 0.14, uneven: 0.22 }), shoot: sheaf(6.5), foliage: NEAT_DRESS,
    color: green(0x84a28c, { under: 0x90aca6 }),
  },
};

/* A conifer the list doesn't know by name grows as the nearest one here. */
export const STAND_IN = {
  spruce: 'blackhills', bluespruce: 'bluespruce', norway: 'norway', weepingspruce: 'weepingwhite', fir: 'balsam', pine: 'tannenbaum', redpine: 'columnarnorwaypine',
  whitepine: 'whitepine', scotchpine: 'scotchpine', tamarack: 'tamarack', arborvitae: 'emerald', juniper: 'spartan', yew: 'hicksyew', hemlock: 'canadianhemlock',
};
