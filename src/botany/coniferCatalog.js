/*
 * The conifers Sester Farms grows, beyond the ones already in conifers.js and
 * coniferSpecies.js. Settings are explained in conifers.js. Most are a near
 * relative with a few settings changed: `like('bluespruce', { ... })` copies
 * that entry and merges frame, foliage and shoot one level deep.
 */
import {
  green, bough, SPRUCE, spruceCones, SPRUCE_DRESS, COLUMN_TIERS, foxtail, plume,
  fans, ARB, ARB_DRESS, plumes, sheaf, SHEAF_DRESS, JUN, JUN_DRESS, CEDAR, UPRIGHT, ANY,
} from './coniferSpecies.js';

const BLUE = { ...SPRUCE, needle: 1.05, width: 0.12, angle: 1.05 };
const blue = (leaf, tip, more) => green(leaf, { tip, under: 0x8aa8a8, ...more });
/* Green or yellow-tipped true cedars share the Atlas cedar's rosettes, in whole branch ends. */
const ROSETTES = { kind: 'spur', length: 7, needle: 1.5, width: 0.07, spurs: 7, per: 18 };

/* Spreading junipers: fountains of plumes from a low crown. */
const SPREADER = (more) => ({ kind: 'mound', tip: 0.42, lump: 0.62, shell: 3.2, rise: 0.12, arch: 0.4, droop: 0.14, trunk: 0.04, core: 0.35, inset: 0.3, wander: 0.4, most: 7000, ...more });
const SPREAD_DRESS = { gap: 0.5, splay: 0.45, tuft: 3, up: 0.2, loose: 0.3, tumble: 0.9 };
/* Carpet junipers: runners close to the soil, every shoot tipped up. */
const CARPET = (more) => ({ kind: 'mound', tip: 0.3, lump: 0.35, shell: 3, rise: 0.1, arch: 0.02, trunk: 0.02, inset: 0.15, wander: 0.6, core: 0.62, coreTop: 0.35, most: 9000, ...more });
const CARPET_DRESS = { wood: false, gap: 0.5, splay: 0.6, tuft: 3, up: 0.25, flat: 0.6, loose: 0.25, tumble: 0.5 };
const juniper = (name, frame, shoot, color, foliage = SPREAD_DRESS) => ({ name, species: 'juniper', frame, shoot: plumes(shoot), foliage, color });
const upright = (name, tip, lump, length, color, more = {}) => ({ name, species: 'juniper', frame: JUN({ tip, lump, most: 3800 }), shoot: sheaf(Math.round(length * 1.6) / 2), foliage: SHEAF_DRESS, color, ...more });
const thuja = (name, tip, lump, shoot, color, more = {}) => ({ name, species: 'arborvitae', frame: ARB({ tip, lump }), shoot: fans(shoot), foliage: ARB_DRESS, color, ...more });

/* Hinoki: cupped shells of short, blunt sprays. */
const shells = (more) => ({ kind: 'cord', length: 4.5, width: 0.12, scale: 0.16, every: 2, fork: 0.72, side: 0.42, crinkle: 0.14, arch: 0.3, ...more });
const HINOKI_DRESS = { gap: 0.55, splay: 0.6, tuft: 4, up: 0.15, flat: 0.4, loose: 0.35, tumble: 0.7 };

const PINE_CONES = { amount: 0.03, size: 2.2, ripe: [0x8a6a4a, 0x7a5a3a] };
/* Austrian and ponderosa: stiff bottlebrushes on stout, rising limbs. */
const BLACK_PINE = { kind: 'tuft', length: 5, needle: 4, width: 0.13, angle: 0.95, count: 60, crowd: 0.75, from: 0.15 };
const PINE_TIERS = { kind: 'tier', whorl: 1.4, per: 6, low: 0.1, top: 0.7, sag: 0.06, lift: 0.22, uneven: 0.26, between: 0.5, sway: 0.02, lump: 0.24, core: 0.3 };
const PINE_DRESS = { bare: 0.2, gap: 0.4, pitch: 0.42, fan: 0.45, reach: 3, splay: 0.7, flat: 0.5, up: 0.4, tuft: 3, loose: 0.25 };
/* Upswept limbs carrying candelabras of thick plumes. */
const PLUMED_DRESS = { bare: 0.3, gap: 0.3, pitch: 0.42, fan: 0.5, reach: 2.6, splay: 0.75, up: 0.9, tuft: 6, loose: 0.14 };
const PINE_COLUMN = { kind: 'tier', whorl: 0.6, per: 6, low: 0.8, top: 1.6, sag: 0.1, lift: 0.3, uneven: 0.22, between: 0.7, sway: 0.01, lump: 0.2, core: 0.45, point: 0.35 };
const COLUMN_PINE_DRESS = { bare: 0.1, gap: 0.5, pitch: 0.5, fan: 0.35, reach: 1, splay: 0.5, up: 0.8, tuft: 3, loose: 0.2 };
/* Five-needle pines: soft, fine needles. */
const SOFT = { kind: 'tuft', length: 4, needle: 3, width: 0.085, angle: 0.95, count: 44, bundle: 3, crowd: 0.65, from: 0.2, bend: 0.4 };

/* Yew: dark, flat-needled sprays. */
const YEW = { kind: 'brush', length: 4.5, needle: 0.9, width: 0.12, angle: 1.1, count: 66 };
const yewGreen = green(0x35592c, { tip: 0x8cae4c, amount: 0.5, under: 0x6a8a54, stem: 0x6a5a34 });

export function catalogConifers(base) {
  const like = (from, more) => {
    const b = typeof from === 'string' ? base[from] : from;
    const out = { ...b, ...more };
    for (const k of ['frame', 'foliage', 'shoot']) if (more[k] && !more[k].kind) out[k] = { ...b[k], ...more[k] };
    return out;
  };
  const bluespruce = (name, color, frame = {}, more = {}) => like('bluespruce', { name, color, frame, ...more });

  // Each of these has relatives further down.
  const deodar = {
    name: 'Deodar Cedar', species: 'cedar', growth: 'species',
    frame: { kind: 'tier', whorl: 1.5, per: 7, low: 0.12, top: 0.5, sag: -0.14, lift: -0.16, uneven: 0.3, between: 0.6, sway: 0.03, lump: 0.22, core: 0.22 },
    shoot: bough(17, ROSETTES, { side: 0.5, round: 0.4 }), foliage: { ...SPRUCE_DRESS, flat: 0.7, hang: 0.6, wood: true },
    cones: { amount: 0.03, size: 3.5, ripe: [0x8a7a5a, 0x7a6248], up: true }, color: green(0x6e8e72, { tip: 0xa0b890, under: 0x8aa494, stem: 0x8a8068 }),
  };
  const serbian = {
    name: 'Serbian Spruce', species: 'norway', growth: 'species',
    frame: { ...COLUMN_TIERS, whorl: 0.9, per: 7, low: -0.45, top: 0.45, sag: 0.24, lift: 0.3, uneven: 0.2, core: 0.36 },
    shoot: bough(13, { ...SPRUCE, needle: 0.85, width: 0.14, backs: 0.25 }), foliage: { ...SPRUCE_DRESS, hang: 0.35, reach: 1.6 },
    cones: spruceCones(2, 0.14), color: green(0x5a8656, { tip: 0x90b468, edge: 0xb0c4bc, edgeAmount: 0.9, under: 0x98b0a8 }),
  };
  const vanderwolf = {
    name: "Vanderwolf's Pyramid Limber Pine", species: 'whitepine', frame: { ...PINE_TIERS, whorl: 1.05, low: 0.3, top: 0.9, lump: 0.28 },
    shoot: bough(12, SOFT, { pairs: 3, lead: 4.5, side: 0.42, base: 0.3, round: 0.7 }), foliage: PINE_DRESS, cones: { ...PINE_CONES, size: 4 }, color: green(0x749886, { tip: 0xa0bc98, amount: 0.25, under: 0x90aea8 }),
  };
  const ponderosa = {
    name: 'Ponderosa Pine', species: 'scotchpine', frame: { ...PINE_TIERS, whorl: 1.2, per: 6, uneven: 0.34, between: 0.35, core: 0 },
    shoot: bough(17, { ...BLACK_PINE, length: 6, needle: 6.5, width: 0.12, angle: 1.05, bundle: 3, count: 44, crowd: 0.55 }, { pairs: 2, lead: 6, side: 0.45, base: 0.4, round: 0.9 }), foliage: PINE_DRESS,
    cones: { ...PINE_CONES, size: 4 }, color: green(0x70984a, { tip: 0xa0b85c, amount: 0.25, under: 0x7e9c5c }),
  };

  return {
    // ---- Firs
    // Balsam's looks with silver showing under the needles (Sester).
    canaan: like('balsam', { name: 'Canaan Fir', frame: { whorl: 0.95, core: 0.46 }, color: green(0x54845a, { tip: 0x8cb45c, under: 0x9cb4ac }) }),
    ndconcolor: like('concolor', { name: 'North Dakota Concolor Fir', frame: { whorl: 0.95, uneven: 0.14, core: 0.48, lump: 0.07 }, color: green(0x86a890, { tip: 0xaac8b4, under: 0x98b4b0 }) }),
    // Soft needles all round the twig on level, upswept limbs; hanging cones.
    douglasfir: {
      name: 'Douglas Fir', species: 'fir', growth: 'species',
      frame: { kind: 'tier', whorl: 1.3, per: 7, low: -0.04, top: 0.5, sag: 0.08, lift: 0.18, uneven: 0.26, between: 0.7, sway: 0.01, lump: 0.16, core: 0.36 },
      shoot: bough(17, { kind: 'brush', length: 6, needle: 1.15, width: 0.11, angle: 1.15, count: 84 }), foliage: { ...SPRUCE_DRESS, hang: 0.3 },
      cones: spruceCones(3.2, 0.08), color: green(0x5e8c54, { tip: 0x94b85c, under: 0x7e9c84 }),
    },

    // ---- True cedars
    // Blue foliage frosted with gold on its upper side (ACS).
    goldenatlas: like('blueatlas', { name: 'Golden Atlas Cedar', color: { open: 0xa0ae6c, stages: [{ day: [20, 60], color: 0xa4b46a }], tip: { color: 0xd8cc58, amount: 0.45, from: 8, day: [60, 130] }, under: 0x8aa084, stem: 0x70746a, uneven: 0.5 } }),
    // Level limbs that nod at their tips, under a leader that bows.
    deodar,
    goldendeodar: like(deodar, { name: 'Golden Deodar Cedar', frame: { whorl: 1.1 }, growth: undefined, color: green(0xb0ba58, { tip: 0xe0e07c, amount: 0.6, winter: 0xa8a04c, under: 0x98a45c, stem: 0x8a8068 }) }),
    electricblue: like(deodar, { name: 'Electric Blue Deodar Cedar', frame: { whorl: 0.8 }, shoot: { length: 12 }, growth: undefined, color: green(0x84a69c, { tip: 0xb0ccc0, under: 0x90aeac, stem: 0x8a8068 }) }),
    karlfuchs: like(deodar, { name: 'Karl Fuchs Himalayan Cedar', frame: { whorl: 0.95 }, shoot: { length: 14 }, growth: undefined, color: green(0x7e9e92, { tip: 0xa8c4b4, under: 0x90aca8, stem: 0x8a8068 }) }),

    // ---- Alaska cedars
    bluealaska: like('pendula', { name: 'Blue Alaska Cedar', train: undefined, frame: CEDAR({ step: 0.3, reach: 1.02, fall: 0.2, lift: 0.26, uneven: 0.34, curtain: [0.5, 1.7], nod: 0.5 }), color: green(0x58805e, { tip: 0x84a684, amount: 0.25, under: 0x80a08c, stem: 0x8a5a40, uneven: 0.4 }) }),
    blueweepingalaska: like('pendula', { name: 'Blue Weeping Alaska Cedar', frame: { step: 0.6 }, color: green(0x527a5c, { tip: 0x80a486, amount: 0.25, under: 0x80a090, stem: 0x8a5a40, uneven: 0.4 }) }),

    // ---- Hinoki and sawara cypresses
    compacthinoki: { name: 'Compact Hinoki Cypress', species: 'falsecypress', frame: JUN({ tip: 0.38, lump: 0.5, rise: 0.4, trunk: 0.8, core: 0.5 }), shoot: shells({ length: 3.8 }), foliage: HINOKI_DRESS, color: green(0x3c6a30, { tip: 0x6c9648, amount: 0.25, under: 0x6a8e5c }) },
    wellsspecial: { name: 'Wells Special Hinoki Cypress', species: 'falsecypress', frame: JUN({ tip: 0.45, lump: 0.42, rise: 0.5, trunk: 0.8, core: 0.5 }), shoot: shells({ length: 4.8 }), foliage: { ...HINOKI_DRESS, up: 0.3 }, color: green(0x3e7034, { tip: 0x6c9648, amount: 0.25, under: 0x6a8e5c }) },
    nanagracilis: { name: 'Dwarf Hinoki Cypress', species: 'falsecypress', frame: JUN({ tip: 0.46, lump: 0.65, rise: 0.3, trunk: 0.6, core: 0.5, wander: 0.5 }), shoot: shells({ fork: 0.85 }), foliage: HINOKI_DRESS, color: green(0x3a682c, { tip: 0x6c9444, amount: 0.3, under: 0x668a54 }) },
    // Bright yellow fans, orange and bronze in winter (Sester).
    verdoni: { name: 'Verdoni Hinoki Cypress', species: 'falsecypress', frame: JUN({ tip: 0.46, lump: 0.55, rise: 0.4, trunk: 0.7, core: 0.45 }), shoot: shells({ fork: 0.85 }), foliage: HINOKI_DRESS, color: green(0xb8b038, { tip: 0xe6d848, amount: 0.55, winter: 0xb4842c, under: 0x8a9a3c, uneven: 0.6 }) },
    // Fluffy steel-blue plumes of soft young needles, purple-bronze in cold (Sester, Iseli).
    boulevard: {
      name: 'Boulevard False Cypress', species: 'falsecypress', frame: JUN({ tip: 0.46, lump: 0.45, rise: 0.55, core: 0.5 }),
      shoot: bough(7, { kind: 'brush', length: 3.5, needle: 0.34, width: 0.055, angle: 0.95, count: 90 }, { pairs: 4, side: 0.5 }), foliage: { ...JUN_DRESS, up: 0.4, splay: 0.5 },
      color: green(0x86a698, { tip: 0xb0c8bc, amount: 0.4, winter: 0x7c9488, under: 0xa4bab4 }),
    },
    cedarrapids: { name: 'Cedar Rapids False Cypress', species: 'falsecypress', growth: 'species', frame: JUN({ tip: 0.8, lump: 0.3, rise: 0.45, core: 0.5 }), shoot: plumes({ length: 9, width: 0.12, scale: 0.28, fork: 0.5, side: 0.42, arch: 0.3 }), foliage: { ...ARB_DRESS, up: 0.1, hang: 0.25 }, color: green(0x6e9a3a, { tip: 0xa4c24c, amount: 0.35, under: 0x88a860 }) },
    leyland: { name: 'Leyland Cypress', species: 'falsecypress', growth: 'species', frame: ARB({ tip: 1.15, lump: 0.2, rise: 0.75 }), shoot: plumes({ length: 15, width: 0.17, scale: 0.36, fork: 0.5, side: 0.42, arch: 0.2 }), foliage: ARB_DRESS, color: green(0x46703c, { tip: 0x7a9c58, amount: 0.2, under: 0x6a8e64 }) },
    goldrider: { name: 'Gold Rider Leyland Cypress', species: 'falsecypress', frame: ARB({ tip: 0.4, lump: 0.24, rise: 0.7 }), shoot: plumes({ length: 6.5, fork: 0.5, side: 0.42, arch: 0.2 }), foliage: ARB_DRESS, color: green(0xbab83c, { tip: 0xe8de50, amount: 0.5, under: 0x92a444, uneven: 0.55 }) },
    // Icy clouds (Sester).
    blueice: { name: 'Blue Ice Arizona Cypress', species: 'falsecypress', frame: JUN({ tip: 0.52, lump: 0.42, rise: 0.6, core: 0.45 }), shoot: plumes({ length: 7, fork: 0.7, side: 0.4, crinkle: 0.16 }), foliage: { ...JUN_DRESS, up: 0.45, splay: 0.5 }, color: green(0xa6bcb0, { tip: 0xd0dcd2, amount: 0.4, under: 0xb0c4be, stem: 0x8a4a3a }) },

    // ---- Upright junipers
    bluearrow: upright('Blue Arrow Juniper', 0.3, 0.12, 5.5, green(0x86aa90, { under: 0x8ca8a0 })),
    wichitablue: upright('Wichita Blue Juniper', 0.48, 0.34, 8, green(0x8eac9e, { tip: 0xb0c8bc, amount: 0.25, under: 0x9cb6b0 })),
    bluepoint: upright('Blue Point Juniper', 0.38, 0.22, 6, green(0x6e987a, { under: 0x80a08c })),
    fairview: upright('Fairview Juniper', 0.5, 0.26, 8, green(0x5c8a46, { tip: 0x8cb05c, amount: 0.25, under: 0x749a60 })),
    taylor: upright('Taylor Juniper', 0.34, 0.12, 6, green(0x568450, { winter: 0x667044, under: 0x648a5c })),

    // ---- Spreading junipers
    angelicablue: juniper('Angelica Blue Juniper', SPREADER({ rise: 0.16 }), { length: 8 }, green(0x92b0a8, { tip: 0xb0c8c0, amount: 0.25, under: 0xa0bab6 })),
    oldgold: juniper('Old Gold Juniper', SPREADER({ rise: 0.3 }), { length: 7 }, green(0x98a038, { tip: 0xdcc840, amount: 0.65, winter: 0x98883a, under: 0x7c9444, uneven: 0.5 })),
    goldpfitzer: juniper('Gold Pfitzer Juniper', SPREADER({ tip: 0.55, rise: 0.2 }), { length: 11, width: 0.13, scale: 0.34 }, green(0x8a9e38, { tip: 0xd8cc44, amount: 0.65, under: 0x78944a, uneven: 0.5 })),
    bluepfitzer: juniper('Blue Pfitzer Juniper', SPREADER({ tip: 0.65, rise: 0.08, lump: 0.7 }), { length: 13, width: 0.14, scale: 0.36 }, green(0x78988a, { under: 0x8ca8a0 })),
    seaspray: juniper('Sea Spray Juniper', SPREADER({ tip: 0.34, rise: 0.4, lump: 0.35, inset: 0.2 }), { length: 7 }, green(0x5e8a6a, { under: 0x7ea08a })),
    goldcoast: juniper('Gold Coast Juniper', SPREADER({ tip: 0.38, rise: 0.2 }), { length: 5.5, side: 0.38, fork: 0.5 }, green(0xa4aa3c, { tip: 0xe6da48, amount: 0.7, winter: 0xb4a83a, under: 0x8a9e44, uneven: 0.5 })),
    // Short, crowded, prickly shoots in starry clumps.
    bluestar: {
      name: 'Blue Star Juniper', species: 'juniper',
      frame: { kind: 'mound', tip: 0.26, lump: 0.32, shell: 2, rise: 0.1, arch: 0.15, trunk: 0.06, core: 0.45 },
      shoot: bough(4, { kind: 'brush', length: 2.4, needle: 0.34, width: 0.07, angle: 0.9, count: 56 }, { pairs: 3, side: 0.55, splay: 0.7 }), foliage: { gap: 0.6, splay: 0.6, tuft: 3, loose: 0.3 },
      color: green(0x88aca6, { tip: 0xb4cccc, amount: 0.35, winter: 0x889e9c, under: 0xa4bcbc }),
    },

    // ---- Carpet junipers; several turn plum in the cold (Sester)
    barharbor: juniper('Bar Harbor Juniper', CARPET(), { length: 7 }, green(0x5a8466, { winter: 0x75686e, under: 0x7a9c88 }), CARPET_DRESS),
    bluechip: juniper('Blue Chip Juniper', CARPET(), { length: 6.5 }, green(0x7c9e94, { tip: 0x9cb8b0, amount: 0.25, winter: 0x7e8a90, under: 0x92aeaa }), CARPET_DRESS),
    hughes: juniper('Hughes Juniper', CARPET(), { length: 6.5 }, green(0x84a296, { winter: 0x84909a, under: 0x98b2ac }), CARPET_DRESS),
    andorra: juniper('Andorra Compact Juniper', CARPET({ tip: 0.34, rise: 0.4, arch: 0.15, lump: 0.25 }), { length: 7 }, green(0x62906c, { winter: 0x786068, under: 0x80a48c }), { ...CARPET_DRESS, up: 0.5 }),
    princeofwales: juniper('Prince of Wales Juniper', CARPET(), { length: 5 }, green(0x58904a, { winter: 0x74606c, under: 0x78a468 }), CARPET_DRESS),
    bluerug: juniper('Blue Rug Juniper', CARPET({ lump: 0.2 }), { length: 5.5 }, green(0x8aa8a0, { winter: 0x84869a, under: 0x9cb6b4 }), CARPET_DRESS),
    japanesegarden: {
      name: 'Dwarf Japanese Garden Juniper', species: 'juniper', frame: CARPET({ tip: 0.26, lump: 0.5 }),
      shoot: bough(4, { kind: 'brush', length: 2.2, needle: 0.28, width: 0.06, angle: 0.8, count: 56 }, { pairs: 3, side: 0.5, splay: 0.6 }), foliage: { ...CARPET_DRESS, up: 0.35 },
      color: green(0x6c9a66, { tip: 0x9cbc78, amount: 0.35, under: 0x88aa8c }),
    },
    calgarycarpet: juniper('Calgary Carpet Juniper', CARPET({ tip: 0.33 }), { length: 7.5 }, green(0x58883e, { tip: 0x88ac54, amount: 0.3, under: 0x74985c }), CARPET_DRESS),

    // ---- Larch and redwood
    // Tied up a stake, then long unbranched strands straight to the ground.
    weepinglarch: {
      name: 'Weeping European Larch', species: 'tamarack', deciduous: true, train: ANY,
      frame: { kind: 'weep', step: 0.2, reach: 0.95, uneven: 0.5, over: 0.5, rise: 0.25, fall: 0.5, drop: 3.4, lift: 0.04, nod: 1, sway: 0.1, skirt: 0.5, full: 12, lump: 0.25 },
      shoot: { kind: 'spur', length: 7, needle: 1.1, width: 0.085, spurs: 9, per: 26 }, foliage: { bare: 0, gap: 0.5, pitch: 0.6, fan: 0.2, reach: 0.8, splay: 0.35, hang: 0.9, tuft: 1, loose: 0.12 },
      cones: { amount: 0.05, size: 1.2, ripe: [0x8a6a48, 0x7a5a3a] }, color: { ...base.tamarack.color, open: 0xb8dc70, stages: [{ day: [20, 60], color: 0x94c060 }, ...base.tamarack.color.stages.slice(1)], under: 0xa4c87c, stem: 0x8a7a4c },
    },
    dawnredwood: {
      name: 'Dawn Redwood', species: 'redwood', deciduous: true, growth: 'species',
      frame: { kind: 'tier', whorl: 1.7, per: 8, low: 0.25, top: 0.75, sag: 0.08, lift: 0.1, uneven: 0.2, between: 0.8, sway: 0.01, limb: 0.6, lump: 0.18, core: 0.3 },
      shoot: bough(22, { kind: 'brush', length: 8, needle: 1.05, width: 0.2, angle: 1.25, count: 54 }, { pairs: 8, side: 0.42, splay: 0.35, twig: 0.07 }), foliage: { ...SPRUCE_DRESS, hang: 0.2, reach: 4.5, wood: false },
      color: { open: 0xa4c458, stages: [{ day: [20, 60], color: 0x6c9c44 }, { fall: [0, 0.4], color: 0xb8803a }, { fall: [0.4, 0.9], color: 0x9a4e26 }], tip: { color: 0xa4b850, amount: 0.25, from: 10, day: [70, 120] }, under: 0x8aa868, stem: 0x7e7a42, uneven: 0.35 },
    },

    // ---- Norway spruces
    birdsnest: {
      name: "Bird's Nest Spruce", species: 'norway', frame: { kind: 'mound', tip: 0.3, lump: 0.2, shell: 2, rise: 0.02, arch: 0.25, trunk: 0.05, core: 0.55 },
      shoot: bough(5.5, { kind: 'brush', length: 3, needle: 0.45, width: 0.07, angle: 1, count: 54 }, { pairs: 3, side: 0.5, round: 0.2 }), foliage: { gap: 0.55, splay: 0.6, tuft: 3, flat: 0.8, up: 0.05 },
      color: green(0x54843a, { tip: 0xa8cc54, amount: 0.7, under: 0x6a8e50 }),
    },
    // Upswept and glossy, without the species' hanging branchlets (NDSU).
    royalsplendor: like('norway', { name: 'Royal Splendor Norway Spruce', growth: undefined, frame: { whorl: 0.95, low: -0.02, top: 0.7, lift: 0.22, uneven: 0.14, core: 0.48 }, shoot: { length: 14 }, foliage: { hang: 0, up: 0.15 }, color: green(0x4c7c34, { tip: 0x94bc4c }) }),
    weepingnorway: like('golddrift', { name: 'Weeping Norway Spruce', frame: { step: 0.16, drop: 2.2, full: 12, reach: 0.95, sway: 0.06 }, cones: spruceCones(5, 0.02), color: green(0x44702e, { tip: 0x8cb44c, under: 0x648a48 }) }),
    paulsselect: like('cupressina', { name: "Paul's Select Norway Spruce", growth: undefined, frame: { whorl: 0.6, top: 1 }, shoot: { length: 11 }, color: green(0x567c5c, { tip: 0x94b888, under: 0x789a84 }) }),

    // ---- Engelmann, white and black spruces
    engelmann: like('bluespruce', { name: 'Engelmann Spruce', frame: { ...COLUMN_TIERS, whorl: 1, per: 7, low: -0.1, top: 0.5, core: 0.5, uneven: 0.24 }, shoot: bough(15, { ...SPRUCE, width: 0.12, needle: 1, angle: 0.8 }), foliage: { hang: 0.25 }, color: green(0x7a9e80, { tip: 0x9cbc98, under: 0x84a090 }) }),
    // A strong leader with limbs that step out, then fall to a skirt (Iseli).
    bushslace: {
      name: "Bush's Lace Engelmann Spruce", species: 'bluespruce', train: UPRIGHT,
      frame: { kind: 'weep', step: 0.22, reach: 1.1, uneven: 0.45, over: 0.55, rise: 0.12, fall: 0.8, drop: 1.9, lift: 0.1, spike: 1.3, sway: 0.01, skirt: 0.7, lump: 0.35, full: 18 },
      shoot: { kind: 'brush', length: 6.5, needle: 0.95, width: 0.11, angle: 0.85, count: 130 }, foliage: { bare: 0.02, gap: 0.4, pitch: 0.55, fan: 0.34, reach: 1.3, splay: 0.5, flat: 0.45, hang: 0.85, tuft: 2, loose: 0.14 },
      color: blue(0x8cac9e, 0xb0ccc0),
    },
    whitespruce: like('blackhills', { name: 'White Spruce', frame: { whorl: 1.1, uneven: 0.22, core: 0.4, lump: 0.14 }, shoot: bough(14, { ...SPRUCE, needle: 0.85, width: 0.14 }), color: green(0x7a9e74, { tip: 0x9cbc88, under: 0x7e9c84, stem: 0x7a7656 }) }),
    // Close, even cone of tiny soft needles (Iseli, Sester).
    alberta: {
      name: 'Dwarf Alberta Spruce', species: 'spruce', frame: { kind: 'mound', tip: 0.2, lump: 0.05, shell: 1.6, rise: 0.55, arch: 0, trunk: 0.85, core: 0.75, inset: 0.5 },
      shoot: { kind: 'brush', length: 2.4, needle: 0.42, width: 0.05, angle: 0.85, count: 90 }, foliage: { gap: 0.6, splay: 0.6, tuft: 3, up: 0.3 },
      color: green(0x5c8c3e, { tip: 0xa0cc58, amount: 0.6, under: 0x7aa05c }),
    },
    montrosecharm: like('bluetotem', { name: 'Montrose Charm White Spruce', frame: { whorl: 0.65, low: 0.1, top: 0.8, core: 0.48 }, shoot: bough(11, { ...SPRUCE, needle: 0.7 }), color: green(0x6c966e, { tip: 0x98b888, under: 0x7e9e88 }), cones: spruceCones(1.8, 0.04) }),
    montrosespire: like('bluetotem', { name: 'Montrose Spire White Spruce', frame: { whorl: 0.65, low: 0.15, top: 0.9, core: 0.48 }, shoot: bough(11, { ...SPRUCE, needle: 0.7 }), color: green(0x6c9478, { tip: 0xa0c09c, under: 0x86a494 }), cones: spruceCones(1.8, 0.04) }),
    whiskeyblue: like('blackhills', { name: 'Whiskey Blue Hills Spruce', growth: undefined, frame: { whorl: 0.85 }, shoot: { length: 12 }, color: blue(0x86a696, 0xacc8b4) }),
    skinnybluegenes: like('bluetotem', { name: 'Skinny Blue Genes Spruce', frame: { whorl: 0.55, top: 1.1 }, shoot: bough(9, { ...SPRUCE, length: 4.5, needle: 0.6 }), color: blue(0x7a9c8a, 0xa4c2ac) }),
    wellspire: like('bluetotem', { name: 'Wellspire Black Spruce', frame: { whorl: 0.5, low: 0.1, top: 0.9, lump: 0.22 }, shoot: bough(8, { ...SPRUCE, length: 4, needle: 0.5, width: 0.1 }), cones: spruceCones(1.1, 0.12), color: green(0x6a907a, { tip: 0x84a888, under: 0x789884 }) }),
    bluenest: {
      name: 'Blue Nest Spruce', species: 'spruce', frame: { kind: 'mound', tip: 0.24, lump: 0.22, shell: 2, rise: 0.25, arch: 0.15, trunk: 0.05, core: 0.6 },
      shoot: bough(4, { kind: 'brush', length: 2.2, needle: 0.36, width: 0.06, angle: 1, count: 56 }, { pairs: 3, side: 0.5 }), foliage: { gap: 0.6, splay: 0.65, tuft: 3 }, color: green(0x6a8e80, { tip: 0xa0c0ac, under: 0x86a49c }),
    },

    // ---- Serbian and Oriental spruces
    // Short limbs sweep down, then up, showing silver beneath.
    serbian,
    bruns: {
      name: 'Bruns Serbian Spruce', species: 'norway', train: UPRIGHT,
      frame: { kind: 'weep', step: 0.15, reach: 0.86, uneven: 0.45, over: 0.5, rise: 0.05, fall: 1.1, drop: 0.9, lift: 0.3, spike: 1, sway: 0.03, skirt: 0.5, lump: 0.35, full: 13 },
      shoot: { kind: 'brush', length: 5.5, needle: 0.9, width: 0.12, angle: 1, count: 130, backs: 0.3 }, foliage: { bare: 0, gap: 0.38, pitch: 0.5, fan: 0.34, reach: 0.9, splay: 0.5, flat: 0.4, hang: 0.7, tuft: 2, loose: 0.14 },
      cones: spruceCones(2, 0.04), color: green(0x6a9480, { tip: 0x90b488, edge: 0xbccec8, edgeAmount: 0.9, under: 0xa0b8b0 }),
    },
    riverside: like(serbian, { name: 'Riverside Serbian Spruce', frame: { whorl: 1.05 }, color: green(0x608c68, { tip: 0x94b878, edge: 0xb4c8c0, edgeAmount: 0.9, under: 0x9ab4ac }) }),
    dwarfserbian: {
      name: 'Dwarf Serbian Spruce', species: 'norway', frame: { kind: 'tier', whorl: 0.42, per: 8, low: 0.02, top: 0.8, sag: 0.06, lift: 0.16, uneven: 0.24, between: 0.8, sway: 0.02, lump: 0.28, core: 0.55 },
      shoot: bough(7, { kind: 'brush', length: 3.5, needle: 0.55, width: 0.1, angle: 1, count: 56, backs: 0.25 }), foliage: { ...SPRUCE_DRESS, hang: 0, reach: 1.1 },
      cones: spruceCones(2, 0.03), color: green(0x50784c, { tip: 0x94b868, edge: 0xb4c8c0, edgeAmount: 0.9, under: 0x9ab4ac }),
    },
    // Very short, glossy, near-black needles hugging the twig.
    deerrun: like('blackhills', { name: 'Deer Run Oriental Spruce', growth: undefined, frame: { whorl: 0.45, per: 9, uneven: 0.18, top: 0.8, core: 0.42 }, shoot: bough(8, { ...SPRUCE, length: 4.5, needle: 0.4, width: 0.12, angle: 0.7, count: 96 }), cones: spruceCones(2.8, 0.05), color: green(0x4a783c, { tip: 0xa0b84c, amount: 0.4, under: 0x547c48 }) }),

    // ---- Colorado spruces
    greenspruce: bluespruce('Colorado Green Spruce', green(0x66905c, { tip: 0x94b47c, under: 0x769874 }), { uneven: 0.24, core: 0.38 }),
    babyblue: bluespruce('Baby Blue Spruce', blue(0x92b2a6, 0xbcd6cc), { whorl: 0.95, core: 0.48 }, { shoot: { length: 13 } }),
    bacheri: bluespruce('Bacheri Spruce', blue(0x7c9e92, 0xa8c6ba), { whorl: 1, uneven: 0.12, lump: 0.06, core: 0.46 }, { shoot: { length: 14 } }),
    bluediamond: bluespruce('Blue Diamond Spruce', blue(0x94b2aa, 0xc2dad2), { whorl: 0.9 }, { shoot: { length: 13 } }),
    blueselect: bluespruce('Blue Select Spruce', blue(0x88aa9c, 0xb4d0c4), { whorl: 1.05, uneven: 0.14, core: 0.46 }, { shoot: { length: 14 } }),
    babyblueeyes: like('fatalbert', { name: 'Baby Blue Eyes Spruce', frame: { whorl: 0.8 }, color: blue(0x8eaea2, 0xb8d4c8) }),
    hoopsii: bluespruce('Hoopsii Spruce', blue(0xa0bcb0, 0xcce0d6), { whorl: 0.95, uneven: 0.24, lump: 0.14 }, { growth: undefined, shoot: { length: 13 } }),
    thomsen: bluespruce('Thomsen Colorado Spruce', blue(0x9ab6aa, 0xc8dcd2), { whorl: 1.15, uneven: 0.24, core: 0.38 }, { shoot: { length: 15 } }),
    // Needles shorten toward the tip of every shoot, so each one tapers like a tail (ACS).
    foxtailspruce: bluespruce('Iseli Foxtail Colorado Spruce', blue(0x86a89a, 0xb0ccc0), { per: 8, whorl: 1.15, uneven: 0.36, between: 0.6, lump: 0.24, core: 0.34 }, { shoot: bough(16, { ...BLUE, length: 8, needle: 1.35, taper: 1.1, count: 96 }, { pairs: 4, side: 0.55 }), foliage: { gap: 0.55, tuft: 2 } }),
    fastigiata: like('bluetotem', { name: 'Fastigiata Blue Spruce', frame: { whorl: 0.65, low: 0.5, top: 1.5 }, foliage: { up: 0.45 }, shoot: bough(11, BLUE), color: blue(0x84a698, 0xb0ccc0) }),
    sesterslender: like('bluetotem', { name: 'Sester Slender Spruce', frame: { whorl: 0.6, low: 0.1, top: 0.9 }, shoot: bough(10, BLUE), color: blue(0x86a89a, 0xb0ccc0) }),
    sesterdwarf: {
      name: 'Sester Dwarf Blue Spruce', species: 'bluespruce', frame: { kind: 'tier', whorl: 0.34, per: 9, low: 0.1, top: 0.7, sag: 0.02, lift: 0.1, uneven: 0.14, between: 0.8, sway: 0.01, lump: 0.1, core: 0.62 },
      shoot: bough(6, { kind: 'brush', length: 3, needle: 0.6, width: 0.1, angle: 1.05, count: 56 }), foliage: { ...SPRUCE_DRESS, hang: 0, reach: 0.9 }, color: blue(0x80a292, 0xb0ccc0),
    },
    montgomery: {
      name: 'Montgomery Blue Spruce', species: 'bluespruce', frame: { kind: 'tier', whorl: 0.42, per: 9, low: 0.14, top: 0.8, sag: 0.02, lift: 0.12, uneven: 0.24, between: 0.8, sway: 0.02, lump: 0.28, core: 0.55 },
      shoot: bough(7, { kind: 'brush', length: 3.5, needle: 0.8, width: 0.11, angle: 1.05, count: 58 }), foliage: { ...SPRUCE_DRESS, hang: 0, reach: 1 }, color: blue(0x90b0a6, 0xbcd6ce),
    },
    globosa: {
      name: 'Globosa Blue Spruce', species: 'bluespruce', frame: { kind: 'mound', tip: 0.42, lump: 0.35, shell: 1.9, rise: 0.25, arch: 0.05, trunk: 0.3, core: 0.55 },
      shoot: bough(7, { kind: 'brush', length: 3.5, needle: 0.8, width: 0.11, angle: 1.05, count: 58 }), foliage: { gap: 0.6, splay: 0.7, tuft: 3, flat: 0.3 }, color: blue(0x90b0a6, 0xbcd6ce),
    },
    // Two-tone needles, silver-blue above green (Sester, Iseli).
    papoose: {
      name: 'Papoose Sitka Spruce', species: 'bluespruce', frame: { kind: 'mound', tip: 0.36, lump: 0.24, shell: 1.9, rise: 0.3, arch: 0.05, trunk: 0.35, core: 0.6 },
      shoot: bough(5, { kind: 'brush', length: 2.8, needle: 0.55, width: 0.09, angle: 1.05, count: 56, backs: 0.5 }), foliage: { gap: 0.6, splay: 0.7, tuft: 3 },
      color: green(0x54805a, { tip: 0xa0c470, amount: 0.5, edge: 0xb0c8cc, edgeAmount: 1, under: 0x9ab6b4 }),
    },

    // ---- Pines
    // Curved bottlebrushes flecked with white resin, on a crooked frame.
    bristlecone: {
      name: 'Bristlecone Pine', species: 'whitepine', frame: { kind: 'tier', whorl: 0.95, per: 5, low: 0.15, top: 0.9, sag: 0.1, lift: 0.34, uneven: 0.5, between: 0.9, sway: 0.16, lump: 0.5 },
      shoot: foxtail({ length: 9, needle: 1.3, width: 0.1, count: 170, bend: 0.5 }), foliage: { bare: 0.25, gap: 0.5, pitch: 0.45, fan: 0.42, reach: 1.6, splay: 0.6, up: 0.45, tuft: 3, loose: 0.25, wood: true }, color: green(0x56865c, { tip: 0x88a868, amount: 0.25, under: 0x7e9c8c }),
    },
    prairiestatesman: {
      name: 'Prairie Statesman Swiss Stone Pine', species: 'whitepine', growth: 'species', frame: { ...PINE_COLUMN, whorl: 0.6, low: 0.5, top: 1.2 },
      shoot: { ...SOFT, length: 5.5, needle: 2.9, angle: 0.75, count: 60 }, foliage: COLUMN_PINE_DRESS, color: green(0x4e7a4c, { tip: 0x8cb070, amount: 0.25, under: 0x86a89c }),
    },
    cesarini: {
      name: 'Cesarini Blue Limber Pine', species: 'whitepine', frame: { ...PINE_COLUMN, whorl: 0.62, low: 0.35, top: 1, core: 0.35 },
      shoot: { ...SOFT, length: 5.5, needle: 2.8, count: 56 }, foliage: { ...COLUMN_PINE_DRESS, up: 0.6 }, color: green(0x86a69c, { tip: 0xa4c0b0, amount: 0.25, under: 0x98b4b0 }),
    },
    vanderwolf,
    // Dark, even and dense, cobalt cones in summer (Sester).
    bosnian: like('compactgem', { name: 'Bosnian Pine', frame: { tip: 0.95, lump: 0.2 }, shoot: { length: 9.5, needle: 3.2 }, cones: { amount: 0.05, size: 2.6, young: { color: [0x34407a, 0x4a4a80], day: [40, 150] }, ripe: [0x9a7850, 0x8a6840] } }),
    pumilio: {
      name: 'Pumilio Mugo Pine', species: 'pine', frame: { kind: 'mound', tip: 0.4, lump: 0.4, shell: 1.7, rise: 0.55, trunk: 0.06, arch: 0, core: 0.5 },
      shoot: plume({ length: 5, needle: 1.9 }), foliage: { gap: 0.7, splay: 0.55, tuft: 3, up: 0.55 }, cones: { amount: 0.03, size: 1.5, ripe: [0x7a5a40, 0x8a6a4c] }, color: green(0x4e7834, { tip: 0x98b05c, amount: 0.4, winter: 0x5e7834 }),
    },
    selectmugo: {
      name: 'Select Dwarf Mugo Pine', species: 'pine', frame: { kind: 'mound', tip: 0.34, lump: 0.16, shell: 1.6, rise: 0.5, trunk: 0.06, arch: 0, core: 0.55 },
      shoot: plume({ length: 4.2, needle: 1.6 }), foliage: { gap: 0.7, splay: 0.55, tuft: 3, up: 0.5 }, color: green(0x487232, { tip: 0x94a85c, amount: 0.35 }),
    },
    slowmound: {
      name: 'Slowmound Mugo Pine', species: 'pine', frame: { kind: 'mound', tip: 0.27, lump: 0.1, shell: 1.5, rise: 0.55, trunk: 0.05, arch: 0, core: 0.5, most: 7000 },
      shoot: plume({ length: 3.2, needle: 1.3, width: 0.075, candle: 0.35 }), foliage: { gap: 0.55, splay: 0.55, tuft: 3, up: 0.5 }, color: green(0x406a2e, { tip: 0x88a44c, amount: 0.3, edge: 0xb09068, edgeAmount: 0.8 }),
    },
    austrian: {
      name: 'Austrian Pine', species: 'pine', growth: 'species', frame: { ...PINE_TIERS, low: 0.25, top: 0.9, lift: 0.26, between: 0.7, point: 0.8, core: 0.35 }, shoot: plume({ length: 15, needle: 5, width: 0.14, angle: 0.85, count: 220 }), foliage: PLUMED_DRESS,
      cones: PINE_CONES, color: green(0x456e34, { tip: 0x8aa858, amount: 0.3, under: 0x648a50 }),
    },
    arnoldsentinel: { name: "Arnold's Sentinel Austrian Pine", species: 'pine', growth: 'species', frame: { ...PINE_COLUMN, whorl: 0.75 }, shoot: plume({ length: 11, needle: 4.4, width: 0.12 }), foliage: { ...COLUMN_PINE_DRESS, reach: 1.5 }, color: green(0x426a32, { tip: 0x88a656, amount: 0.3, under: 0x628850 }) },
    franksaustrian: { name: "Frank's Columnar Austrian Pine", species: 'pine', frame: { ...PINE_COLUMN, whorl: 0.45, low: 1.2, top: 2, uneven: 0.14, core: 0.5 }, shoot: plume({ length: 6, needle: 2.5, width: 0.09 }), foliage: COLUMN_PINE_DRESS, color: green(0x426c34, { tip: 0x88a656, amount: 0.3, under: 0x628850 }) },
    greentower: { name: 'Green Tower Austrian Pine', species: 'pine', frame: { ...PINE_COLUMN, whorl: 0.4, low: 1, top: 1.8, uneven: 0.2, core: 0.45 }, shoot: plume({ length: 5.5, needle: 3, width: 0.1, candle: 0.5 }), foliage: COLUMN_PINE_DRESS, color: green(0x3f6830, { tip: 0x88a656, amount: 0.3, edge: 0xe0dac4, edgeAmount: 0.8, under: 0x628850 }) },
    // Sparse, lopsided limbs, each a fat green pipe cleaner (Sester).
    oregongreen: { name: 'Oregon Green Austrian Pine', species: 'pine', frame: { kind: 'tier', whorl: 1.15, per: 6, low: 0.25, top: 1, sag: 0.2, lift: 0.24, uneven: 0.34, between: 0.7, sway: 0.05, lump: 0.4, point: 1.2, limb: 1.3 }, shoot: plume({ length: 12, needle: 4.2, width: 0.1, angle: 0.8, candle: 0.9 }), foliage: PLUMED_DRESS, color: green(0x406c2c, { tip: 0x88a650, amount: 0.25, edge: 0xe4dec8, edgeAmount: 0.9, under: 0x5c8444 }) },
    ponderosa,
    sesterselect: like(ponderosa, { name: 'Sester Select Ponderosa Pine', frame: { whorl: 1.3, per: 8, uneven: 0.2, core: 0.35 }, growth: 'species' }),
    southwestern: like(vanderwolf, { name: 'Southwestern White Pine', frame: { whorl: 1.9, per: 6, low: 0.15, top: 0.7, uneven: 0.34, core: 0 }, growth: 'species', color: green(0x5e8868, { tip: 0x98b884, amount: 0.25, under: 0x84a498 }) }),
    columnarwhite: like('whitepine', { name: 'Columnar White Pine', growth: undefined, frame: { ...PINE_COLUMN, whorl: 0.9, low: 0.7, top: 1.4, lump: 0.3, core: 0.3 }, shoot: { length: 12 }, foliage: { ...PINE_DRESS, flat: 0.3, up: 0.55, reach: 1.8 } }),
    stowepillar: like('whitepine', { name: 'Stowe Pillar White Pine', growth: undefined, frame: { ...PINE_COLUMN, whorl: 0.7, low: 1, top: 1.8 }, shoot: { kind: 'tuft', length: 6, needle: 3.4, width: 0.09, angle: 0.8, count: 60, bundle: 3, crowd: 0.7, from: 0.15, bend: 0.4 }, foliage: { ...COLUMN_PINE_DRESS, reach: 1.3 } }),
    dwarfwhite: { name: 'Dwarf White Pine', species: 'whitepine', frame: { kind: 'mound', tip: 0.6, lump: 0.35, shell: 1.8, rise: 0.45, trunk: 0.12, core: 0.5 }, shoot: { ...SOFT, length: 4.5, needle: 3.2, count: 56 }, foliage: { gap: 0.6, splay: 0.6, tuft: 4, up: 0.3 }, color: green(0x6e9676, { tip: 0xa0bc8c, amount: 0.3, under: 0x8caa9c }) },
    // A waterfall of soft needles off crooked, outflung arms (Sester).
    weepingwhitepine: {
      name: 'Weeping White Pine', species: 'whitepine', train: ANY, trained: { step: 0.22, reach: 0.95, over: 0.65, rise: 0.2, drop: 2.6, skirt: 0.5, full: 11 },
      frame: { kind: 'drape', sway: 0.14, beams: 4, beamAt: [0.6, 0.97], beamOut: 0.72, step: 0.24, per: 1, reach: 0.6, shoulder: 0.12, hang: 7, skirt: 0.3, wind: 0.45, from: 0.3 },
      shoot: { kind: 'tuft', length: 8, needle: 3.6, width: 0.085, angle: 0.9, count: 84, bundle: 3, crowd: 0.8, from: 0.05, bend: 0.5 }, foliage: { bare: 0.02, gap: 0.5, pitch: 0.6, fan: 0.3, reach: 1.4, splay: 0.5, hang: 0.8, tuft: 2, loose: 0.2 },
      cones: { amount: 0.05, size: 5, ripe: [0x8a6a48, 0x7a5a38] }, color: green(0x74a070, { tip: 0x9ab878, amount: 0.3, under: 0x7c9c8c }),
    },
    columnarscotch: { name: 'Columnar Scotch Pine', species: 'scotchpine', growth: 'species', frame: { ...PINE_COLUMN, whorl: 0.6, low: 1.1, top: 1.9 }, shoot: { kind: 'tuft', length: 6, needle: 2.3, width: 0.1, angle: 0.8, count: 84, crowd: 0.9, from: 0.06 }, foliage: { ...COLUMN_PINE_DRESS, reach: 1.1 }, color: green(0x78987a, { tip: 0xa0b88c, amount: 0.25, under: 0x8aa698 }) },
    dwarfscotch: { name: 'Dwarf Scotch Pine', species: 'scotchpine', frame: { kind: 'mound', tip: 0.46, lump: 0.28, shell: 1.7, rise: 0.45, trunk: 0.1, core: 0.5 }, shoot: { kind: 'tuft', length: 4, needle: 1.9, width: 0.09, angle: 1, count: 70, crowd: 0.85 }, foliage: { gap: 0.65, splay: 0.6, tuft: 3, up: 0.4 }, color: green(0x6c9474, { tip: 0x9cb880, amount: 0.3, under: 0x84a494 }) },

    // ---- Hemlock and yews
    canadianhemlock: {
      name: 'Canadian Hemlock', species: 'hemlock', growth: 'species',
      frame: { kind: 'tier', whorl: 1.2, per: 7, low: 0.02, top: 0.5, sag: -0.1, lift: -0.14, uneven: 0.28, between: 0.8, sway: 0.03, lump: 0.2, core: 0.36, limb: 0.7 },
      shoot: bough(14, { kind: 'brush', length: 5.5, needle: 0.6, width: 0.14, angle: 1.2, count: 64 }, { pairs: 6, side: 0.5, round: 0.2 }), foliage: { ...SPRUCE_DRESS, flat: 0.9, hang: 0.5 },
      cones: { amount: 0.1, size: 0.8, ripe: [0x8a6440, 0x6a4a30] }, color: green(0x5c8a44, { tip: 0x9abc44, amount: 0.35, under: 0x8aa880, stem: 0x667040 }),
    },
    hicksyew: { name: 'Hicks Yew', species: 'yew', frame: JUN({ tip: 0.3, lump: 0.16, rise: 0.92, core: 0.55 }), shoot: bough(5.5, YEW, { pairs: 3, side: 0.5, splay: 0.6 }), foliage: { ...JUN_DRESS, splay: 0.4 }, color: yewGreen },
    densiformis: { name: 'Densiformis Yew', species: 'yew', frame: { kind: 'mound', tip: 0.42, lump: 0.25, shell: 2, rise: 0.35, arch: 0.15, trunk: 0.05, core: 0.55 }, shoot: bough(6.5, YEW, { pairs: 3, side: 0.5, splay: 0.7 }), foliage: { gap: 0.55, splay: 0.6, tuft: 3, up: 0.25 }, color: green(0x42682e, { tip: 0x98b850, amount: 0.5, under: 0x6a8a54, stem: 0x6a5a34 }) },

    // ---- Arborvitae
    brandon: thuja('Brandon Arborvitae', 0.48, 0.16, { length: 7.5 }, green(0x467830, { winter: 0x5a7434, under: 0x6a9050 })),
    nigra: thuja('Dark Green American Arborvitae', 0.46, 0.18, { length: 7.5 }, green(0x386628, { under: 0x5e864a })),
    skybound: thuja('Skybound Arborvitae', 0.34, 0.1, { length: 6 }, green(0x3e722c, { under: 0x648c4c })),
    privatejet: thuja('Private Jet Arborvitae', 0.34, 0.14, { length: 6.5, fork: 0.7 }, green(0x4a8232, { tip: 0x80b04a, amount: 0.25, under: 0x6e9a54 })),
    littlegiant: thuja('Little Giant Dwarf Arborvitae', 0.34, 0.08, { length: 3.8 }, green(0x427a2e, { tip: 0x80b04c, amount: 0.3, under: 0x669050 }), { frame: ARB({ tip: 0.34, lump: 0.08, trunk: 0.2, rise: 0.5, core: 0.65 }) }),
    sienasunset: thuja('Siena Sunset Arborvitae', 0.28, 0.14, { length: 2.4, scale: 0.18, width: 0.09 }, green(0xc8b030, { tip: 0xe8d048, amount: 0.4, winter: 0xb86a2c, under: 0x9aa038, uneven: 0.6 }), { frame: ARB({ tip: 0.28, lump: 0.14, trunk: 0.15, rise: 0.4, core: 0.5 }) }),
    fairylights: thuja('Fairy Lights Arborvitae', 0.34, 0.24, { length: 5.5, splash: 9 }, green(0x5c8c38, { tip: 0xe4e4a8, amount: 0.5, edge: 0xeeeac0, edgeAmount: 0.9, under: 0x7a9c54, uneven: 0.5 })),
    greengiant: thuja('Green Giant Arborvitae', 0.95, 0.16, { length: 13, width: 0.16, scale: 0.34 }, green(0x427030, { under: 0x648c50 })),
    virginian: thuja('Virginian Arborvitae', 0.46, 0.24, { length: 7.5, fork: 0.7 }, green(0x3e6e2e, { tip: 0x74a044, amount: 0.2, under: 0x628a4e })),
    westernred: thuja('Western Red Cedar', 1.15, 0.3, { length: 15, width: 0.17, scale: 0.36, arch: 0.4 }, green(0x467636, { under: 0x6c9658, stem: 0x8a5a3c }), { growth: 'species', foliage: { ...ARB_DRESS, up: 0, hang: 0.3 } }),
    excelsa: thuja('Excelsa Western Red Cedar', 0.9, 0.18, { length: 13, width: 0.16, scale: 0.34, arch: 0.3 }, green(0x427432, { under: 0x709a60, stem: 0x8a5a3c }), { growth: 'species', foliage: { ...ARB_DRESS, up: 0.1 } }),
    virescens: thuja('Virescens Western Red Cedar', 0.66, 0.14, { length: 11, width: 0.15, scale: 0.32 }, green(0x447c2e, { tip: 0x7cac48, amount: 0.25, under: 0x6a9854, stem: 0x8a5a3c })),
  };
}

/* Everything on Sester's lists, including what the library already had: typing "Sester" in the tree library finds them. */
export const SESTER_ALSO = ['concolor', 'blueatlas', 'weepingatlas', 'greenarrow', 'pendula', 'spartan', 'medora', 'moonglow', 'skyrocket', 'norway', 'cupressina', 'blackhills', 'weepingwhite',
  'bluespruce', 'fatalbert', 'theblues', 'tannenbaum', 'whitepine', 'seaurchin', 'scotchpine', 'holmstrup', 'emerald', 'techny', 'technito', 'northpole', 'weepinghemlock'];
