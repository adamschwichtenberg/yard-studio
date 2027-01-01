/*
 * The rest of Conifer Kingdom's 25 most popular conifers, those no other list
 * here had. Settings are explained in conifers.js; the kits and habits come
 * from iseliConifers.js.
 */
import { green, CEDAR, CEDAR_DRESS, SPRAY, cedarCones, cedarGreen, UPRIGHT, ANY, fans, ARB, ARB_DRESS } from './coniferSpecies.js';
import { v, brushy, cords, PRICKLY, pyramid, plume, weeper, winterGold, PURPLE_CONES } from './iseliConifers.js';

// Long, soft, upcurved needles standing well off the twig.
const CONCOLOR = brushy('fir', 2.1, 0.11, 1, { bend: 0.6 });
// Short, blunt needles brushed upward and crowded into stars at the tips.
const SUBALPINE = brushy('fir', 0.95, 0.13, 1.1, { bend: 0.35, backs: 0.25 });
// Ropes of awl-shaped scales that fork like antlers.
const SEQUOIA = cords('sequoia', 1, { length: 15, width: 0.2, scale: 0.36, every: 3, fork: 0.42, side: 0.34, crinkle: 0.06, arch: 0.1 });

export const KINGDOM_CONIFERS = {
  // So tight you can't poke a finger into it; a spindle that tapers to a point (ACS, Iseli).
  compressa: v('Compressa Juniper', PRICKLY, plume(3, 1, { tip: 0.1, lump: 0.05, core: 0.55, inset: 0.75, rise: 0.94, most: 9000 }), green(0x568648, { tip: 0x8cb070, amount: 0.3, under: 0x82a884, winter: 0x66843c }), { shoot: { length: 1.5, needle: 0.28, width: 0.06, count: 70 }, foliage: { gap: 0.36, up: 0.85, splay: 0.26, loose: 0.08 } }),

  // Layers of soft, drooping boughs on a straight leader (ACS, Conifer Kingdom).
  bluecloak: v('Blue Cloak White Fir', CONCOLOR, pyramid(15, 8, { low: -0.35, top: 0.35, sag: 0.02, lift: -0.08, uneven: 0.34, whorl: 0.85, per: 6, between: 0.4, core: 0.34 }), green(0x8eae98, { tip: 0xb8d4bc, amount: 0.5, under: 0x9ab6a6 }), { foliage: { hang: 0.3 } }),
  // Chartreuse in spring, green in summer, butter yellow all winter (ACS).
  wintergoldfir: v('Wintergold White Fir', CONCOLOR, pyramid(8, 6, { low: 0, top: 0.45, uneven: 0.42, whorl: 0.5, per: 7, between: 0.6, lump: 0.24, core: 0.22 }), { ...winterGold(0x80a848, 0xe2c634), open: 0xc4b438, tip: { color: 0xb4d848, amount: 0.95, from: 8, day: [20, 75] } }),
  // A tight blue cone, each shoot tipped with a star (Conifer Kingdom, ACS).
  glaucacompacta: v('Blue Compact Subalpine Fir', SUBALPINE, pyramid(8, 5, { uneven: 0.18, core: 0.5, lump: 0.2 }), green(0x84a890, { tip: 0xb0d0b6, amount: 0.45, under: 0xa0bcac, stem: 0x8a7a64 }), { cones: { ...PURPLE_CONES, amount: 0.08 } }),

  // Nearly every limb falls straight down the trunk, bar the odd stray arm (ACS).
  vandenakker: {
    name: 'Van den Akker Alaska Cedar', species: 'falsecypress', train: UPRIGHT,
    frame: CEDAR({ step: 0.27, reach: 1.1, uneven: 0.84, over: 0.5, fall: 2, lift: 0.02, curtain: [1, 2.8], gap: 0.2, skirt: 0.25, nod: 0.5, sway: 0.1 }),
    shoot: SPRAY, foliage: CEDAR_DRESS, cones: cedarCones, color: cedarGreen(0x527c48, 0x7c9c72),
  },

  // A wandering leader that dips and climbs, thickly draped to the ground (Iseli).
  weepingsequoia: v('Weeping Giant Sequoia', SEQUOIA, weeper(25, 6, { step: 0.15, reach: 1.05, uneven: 0.7, over: 0.5, fall: 1, drop: 1.2, curtain: [1, 3.2], gap: 0.22, sway: 0.34, nod: 2.4, skirt: 0.35, arms: 1 }), green(0x55803e, { tip: 0x86a858, amount: 0.25, under: 0x6e9458, stem: 0x8a5a3c }), { train: ANY, foliage: CEDAR_DRESS }),

  // A lacy golden ball that turns amber in the cold (Conifer Kingdom).
  amberglow: {
    name: 'Amber Glow Arborvitae', species: 'arborvitae', frame: ARB({ tip: 0.22, lump: 0.1, trunk: 0.1, rise: 0, core: 0.5, inset: 0.35 }),
    shoot: fans({ length: 2.5, scale: 0.17, width: 0.1, fork: 0.75 }), foliage: { ...ARB_DRESS, up: 0.15 },
    color: green(0xb8b83a, { tip: 0xf0d83a, amount: 0.7, winter: 0xdc9c2c, under: 0x98a83c, uneven: 0.6 }),
  },
  // Cords thrown up and out of the crown, falling to the ground (Iseli).
  whipcord: {
    name: 'Whipcord Western Red Cedar', species: 'arborvitae',
    frame: { kind: 'mound', tip: 0.5, lump: 0.4, shell: 1.2, rise: 0.1, arch: 0.4, droop: 0.15, trunk: 0.08, core: 0.25, inset: 0.6, wander: 0.4 },
    shoot: { kind: 'cord', length: 13, width: 0.24, scale: 0.42, every: 11, fork: 0.22, side: 0.5, crinkle: 0.05, arch: 0.9 },
    foliage: { gap: 0.42, splay: 0.75, tuft: 4, hang: 0.5, loose: 0.5, tumble: 0.6 },
    color: green(0x5e8a3a, { tip: 0x9cb44c, amount: 0.3, winter: 0x80863a, under: 0x7c9a4c, stem: 0xa0683c, uneven: 0.5 }),
  },
};

/* On its list and already in the library: typing "Conifer Kingdom" in the tree library finds them too. */
export const KINGDOM_ALSO = ['bluearrow', 'thunderhead', 'blueweepingalaska', 'icebreaker', 'silberlocke', 'cupressina', 'weepingwhite', 'carstens', 'taylor', 'chirimen',
  'greenarrow', 'skylands', 'theblues', 'golddrift', 'goldenspreader', 'sparklingarrow', 'bruns'];
/* These three are Iseli's as well, from pages outside its six big groups. */
export const KINGDOM_AT_ISELI = ['compressa', 'whipcord', 'weepingsequoia'];
