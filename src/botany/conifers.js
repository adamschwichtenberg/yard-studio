import { SPECIES_CONIFERS, STAND_IN } from './coniferSpecies.js';
import { catalogConifers, SESTER_ALSO } from './coniferCatalog.js';
import { ISELI_CONIFERS, ISELI_ALSO } from './iseliConifers.js';
import { tintCalendar } from './tint.js';
import { COMMON_CONIFERS, COMMON_AT_ISELI } from './commonConifers.js';
import { NDSU_CONIFERS } from './ndsuConifers.js';
import { KINGDOM_CONIFERS, KINGDOM_ALSO, KINGDOM_AT_ISELI } from './kingdomConifers.js';

/*
 * Named conifers, one entry per variety.
 *
 * Every variety is the same three shared parts with its own settings:
 *
 *   frame   – how the branches are built (coniferFrames.js lists each frame's settings)
 *     kind    'mound': dwarf globes and cushions;  'tier': a leader with whorls of limbs;
 *             'arms': clustered upright columns;  'drape': a trained leader with hanging limbs
 *     core    share of the outline filled by a dark heart, for crowns too dense to see into
 *   shoot   – one life-size shoot, sizes in inches (needles.js)
 *     kind    'brush', 'curl', 'tuft', 'spur', 'feather', 'cord' or 'plume', or a 'bough' of them
 *     length, needle, width, angle (how far needles stand off the twig, radians)
 *   foliage – how shoots clothe a limb (clothe() in coniferFrames.js)
 *   color   – the maples' calendar (maples.js): open, stages, tip, edge, stem, uneven.
 *     Evergreens run it round the whole year from leaf-out: `open` is the color at
 *     leaf-out, and a winter color is a late stage that `open` carries into spring.
 *     tip.from: the day new growth appears.  edge is the shoot's accent: silver needle
 *     backs, white variegation, candles.
 *   cones   – { amount 0–1, size (in), young: { color, day }, ripe }: young cones stand
 *     up in their own color, then ripen and hang on
 *   train   – for weeping varieties, the ways one can be trained (trained() in coniferFrames.js),
 *             and `trained`, the 'weep' frame it takes on once it is, if its own frame is another
 *   species – the profile it takes its bark and leaf season from (species.js)
 *
 * Placed trees store the variety's key (`cv`) and read the rest from here, as the
 * maples do. Sizes, growth rates, names and notes stay with the presets in app.js.
 */
export const CONIFERS = {
  ...SPECIES_CONIFERS,
  // Curled needles show their silver backs all over a small squat globe (Iseli).
  icebreaker: {
    name: "Kohout's Icebreaker Korean Fir", species: 'fir',
    frame: { kind: 'mound', tip: 0.2, lump: 0.16, shell: 1.8, rise: 0.25, core: 0.7 },
    shoot: { kind: 'curl', length: 2.3, needle: 1, width: 0.12, per: 26 },
    foliage: { gap: 0.55, splay: 0.75, tuft: 4, loose: 0.2 },
    color: { open: 0x587a3c, stages: [{ day: [20, 60], color: 0x4f7038 }], edge: 0xa6b8b4, edgeAmount: 1, under: 0xb9cbd0, stem: 0x8a6a48, uneven: 0.3 },
  },
  // A dense cushion of pine needles, green through summer and bright gold all winter (ACS).
  carstens: {
    name: "Carsten's Wintergold Mugo Pine", species: 'pine',
    frame: { kind: 'mound', tip: 0.25, lump: 0.2, shell: 1.5, rise: 0.45, core: 0.6 },
    shoot: { kind: 'tuft', length: 1.8, needle: 1.9, width: 0.075, angle: 1.15, count: 46, crowd: 0.7 },
    foliage: { gap: 0.7, splay: 0.6, tuft: 3 },
    color: { open: 0xb89a20, stages: [{ day: [14, 50], color: 0x5c8238 }, { day: [180, 230], color: 0xe0be18 }, { day: [318, 365], color: 0xc4aa20 }], under: 0xa0a040, stem: 0x8a6a48, uneven: 0.5 },
  },
  // Stiff arms of tight, dark foliage climb beside the trunk like a cactus (Iseli).
  saguaro: {
    name: "Wissel's Saguaro Lawson Cypress", species: 'falsecypress',
    frame: { kind: 'arms', arms: 9, girth: 0.27, from: [0.02, 0.5], to: [0.35, 0.9], bend: 1, lean: 0.4, jag: 0.4, twigs: 1.2 },
    shoot: { kind: 'cord', length: 2.6, width: 0.1, scale: 0.12, every: 3, fork: 0.5, crinkle: 0.3, stems: 2 },
    foliage: { loose: 0.25, tumble: 1 },
    color: { open: 0x4c7454, stages: [{ day: [30, 80], color: 0x4c7650 }], tip: { color: 0x6a9468, amount: 0.25, from: 15, day: [60, 110] }, under: 0x6a8a80, stem: 0x5a4a34, uneven: 0.3 },
  },
  // A living waterfall: limbs trained out from a crooked leader, hung with silver-blue curtains (Iseli).
  weepingatlas: {
    name: 'Weeping Blue Atlas Cedar', species: 'cedar', train: ['staked', 'serpentine', 'arch', 'sprawl'],
    trained: { step: 0.13, reach: 0.9, over: 0.6, rise: 0.15, drop: 2.6, skirt: 0.3, full: 10 },
    frame: { kind: 'drape', sway: 0.16, beams: 3, beamAt: [0.78, 0.98], beamOut: 0.88, step: 0.11, per: 1, reach: 0.55, shoulder: 0.1, hang: 12, skirt: 0.1, wind: 0.5, from: 0.35 },
    shoot: { kind: 'spur', length: 6, needle: 1.05, width: 0.1, spurs: 9, per: 26 },
    foliage: { bare: 0.04, gap: 0.42, fan: 0.16, reach: 0.9, splay: 0.5, hang: 0.9, tuft: 3, pitch: 0.45 },
    color: { open: 0x8a9e92, stages: [{ day: [20, 60], color: 0xa4bcac }], tip: { color: 0x9ab4b0, amount: 0.2, from: 8, day: [50, 90] }, under: 0x9ab0b4, stem: 0x70746a, uneven: 0.4 },
  },
  // A huddle of crinkled, bottle-brush spires (Iseli).
  chirimen: {
    name: 'Chirimen Hinoki Cypress', species: 'falsecypress',
    frame: { kind: 'arms', arms: 24, girth: 0.15, from: [0, 0.45], to: [0.3, 0.88], bend: 0.85, lean: 0.25, jag: 0.45, twigs: 1.1 },
    shoot: { kind: 'cord', length: 1.5, width: 0.09, scale: 0.1, every: 2, fork: 0.85, crinkle: 0.7, stems: 2 },
    foliage: { loose: 0.4, tumble: 1 },
    color: { open: 0x48783a, stages: [{ day: [30, 80], color: 0x467838 }], tip: { color: 0x6a9470, amount: 0.22, from: 12, day: [55, 110] }, under: 0x6a8a70, stem: 0x5a4a30, uneven: 0.5 },
  },
  // Low and spreading, its short shoots tipped with raspberry-red cones in spring (Iseli).
  pusch: {
    name: 'Pusch Norway Spruce', species: 'norway',
    frame: { kind: 'mound', tip: 0.2, lump: 0.2, shell: 2.2, rise: 0.3, core: 0.45 },
    shoot: { kind: 'brush', length: 2.4, needle: 0.55, width: 0.05, angle: 1.05, count: 120, bud: true },
    foliage: { gap: 0.7, splay: 0.7, tuft: 3, flat: 0.3 },
    color: { open: 0x507832, stages: [{ day: [40, 90], color: 0x4e7630 }], tip: { color: 0x94b048, amount: 0.5, from: 18, day: [45, 85] }, under: 0x6a8a50, stem: 0x9a6a3c, uneven: 0.4 },
    cones: { amount: 0.55, size: 1.9, young: { color: [0xa81c48, 0xc03458], day: [5, 52] }, ripe: [0x9a6a3c, 0x7a5030] },
  },
  // Dark, billowing and irregular, with brilliant white candles through winter (Iseli).
  thunderhead: {
    name: 'Thunderhead Japanese Black Pine', species: 'pine',
    frame: { kind: 'mound', tip: 0.85, lump: 0.6, shell: 2, rise: 0.75, trunk: 0.06, arch: -0.05 },
    shoot: { kind: 'tuft', length: 5, needle: 4.2, width: 0.15, angle: 1.05, count: 62, candle: 2, from: 0.15 },
    foliage: { gap: 0.5, splay: 0.6, up: 0.4, tuft: 4, pitch: 0.5 },
    color: { open: 0x446c2e, stages: [{ day: [40, 90], color: 0x3e682e }], tip: { color: 0x6c8c3a, amount: 0.35, from: 30, day: [70, 110] }, edge: 0xe8e4d6, edgeAmount: 1, under: 0x506f38, stem: 0x7a5a3c, uneven: 0.4 },
  },
  // Stacked, drooping plates of silver-blue, low and broad (MrMaple, Buchholz).
  bluehaze: {
    name: 'Blue Haze Dwarf Atlas Cedar', species: 'cedar',
    frame: { kind: 'tier', whorl: 0.26, per: 11, low: 0.05, top: 0.5, sag: -0.12, lift: -0.06, uneven: 0.2, between: 0.6, stepped: 4, lump: 0.25 },
    shoot: { kind: 'spur', length: 3.6, needle: 0.7, width: 0.05, spurs: 8, per: 24 },
    foliage: { bare: 0.25, gap: 0.55, fan: 0.38, reach: 1, splay: 0.7, flat: 0.75, hang: 0.45, tuft: 3 },
    color: { open: 0x8a9c98, stages: [{ day: [20, 60], color: 0x889e9a }], tip: { color: 0xb4c4b8, amount: 0.25, from: 8, day: [50, 90] }, under: 0x9ab0b4, stem: 0x70746a, uneven: 0.4 },
  },
  // A bushy globe whose new leaves open white, turn bronze-green, then red-brown before they drop (Iseli).
  nordlicht: {
    name: "Schirrmann's Nordlicht Dawn Redwood", species: 'redwood', deciduous: true,
    frame: { kind: 'mound', tip: 0.36, lump: 0.14, shell: 2.4, rise: 0.25, trunk: 0.18 },
    shoot: { kind: 'feather', length: 5.5, needle: 0.5, width: 0.1, per: 5, pairs: 4, side: 0.42, arch: 0.2 },
    foliage: { gap: 0.55, splay: 0.7, tuft: 3, tumble: 0.6, hang: 0.1 },
    color: { open: 0xf4eab4, stages: [{ day: [25, 70], color: 0xa4b458 }, { day: [75, 120], color: 0x84904a }, { fall: [0, 0.6], color: 0x8a4a26 }], tip: { color: 0xd4d68c, amount: 0.3, from: 20, day: [80, 150] }, under: 0xa8b080, stem: 0x9a6a5a, uneven: 0.4 },
  },
  // A tight little Christmas tree of mixed tufts that stays deep green all winter (Iseli).
  greenpenguin: {
    name: 'Green Penguin Scots Pine', species: 'scotchpine',
    frame: { kind: 'mound', tip: 0.26, lump: 0.3, shell: 1.6, rise: 0.6, core: 0.6 },
    shoot: { kind: 'tuft', length: 2.4, needle: 1.7, width: 0.075, angle: 1.05, count: 60, crowd: 0.9 },
    foliage: { gap: 0.7, splay: 0.55, tuft: 3, up: 0.4 },
    color: { open: 0x48763a, stages: [{ day: [40, 90], color: 0x467438 }], tip: { color: 0x7c9c48, amount: 0.3, from: 25, day: [60, 100] }, under: 0x5a7a4a, stem: 0x9a7048, uneven: 0.4 },
  },
  // A staked leader that bows over, blue limbs pouring down it and out across the ground (Iseli).
  theblues: {
    name: 'The Blues Weeping Spruce', species: 'bluespruce', train: ['staked', 'serpentine', 'arch', 'sprawl'],
    trained: { step: 0.13, reach: 0.95, over: 0.6, rise: 0.25, drop: 1.9, skirt: 0.9, full: 9 },
    frame: { kind: 'drape', sway: 0.12, nod: 0.66, step: 0.1, per: 2, reach: 0.5, shoulder: 0.12, hang: 5, skirt: 0.9, wind: 0.5, from: 0.12 },
    shoot: { kind: 'brush', length: 4.5, needle: 1.05, width: 0.075, angle: 0.95, count: 130 },
    foliage: { bare: 0.05, gap: 0.6, fan: 0.3, reach: 0.9, splay: 0.55, hang: 0.6, tuft: 3 },
    color: { open: 0x84a0a4, stages: [{ day: [60, 110], color: 0x86a4a8 }], tip: { color: 0xa8c4cc, amount: 0.4, from: 18, day: [60, 120] }, under: 0x8aa4b0, stem: 0x9a7a50, uneven: 0.3 },
  },
  // Tiny dark needles and fat brown buds on a dense, slow bun (Iseli).
  piccolo: {
    name: 'Piccolo Balsam Fir', species: 'fir',
    frame: { kind: 'mound', tip: 0.17, lump: 0.2, shell: 2, rise: 0.4, core: 0.7 },
    shoot: { kind: 'brush', length: 1.9, needle: 0.42, width: 0.07, angle: 1.15, count: 110, bud: true, bend: 0.1 },
    foliage: { gap: 0.6, splay: 0.7, tuft: 4 },
    color: { open: 0x40683c, stages: [{ day: [40, 90], color: 0x3c663a }], tip: { color: 0x86ac54, amount: 0.45, from: 20, day: [45, 85] }, under: 0x6a8a70, stem: 0x8a5a38, uneven: 0.4 },
  },
  // A broad dwarf; long, soft leaves open orange-bronze and hold honey tips into fall (MrMaple, ACS).
  tawnyfleece: {
    name: 'Daweswood Tawny Fleece Dawn Redwood', species: 'redwood', deciduous: true,
    frame: { kind: 'mound', tip: 0.46, lump: 0.28, shell: 2.4, rise: 0.15, trunk: 0.08, droop: 0.1, wander: 0.4 },
    shoot: { kind: 'feather', length: 8, needle: 0.72, width: 0.13, per: 3.6, pairs: 4, side: 0.42, arch: 0.3 },
    foliage: { gap: 0.55, splay: 0.75, tuft: 3, tumble: 0.45, hang: 0.3, flat: 0.5 },
    color: { open: 0xcc7c34, stages: [{ day: [18, 60], color: 0x708438 }, { day: [90, 140], color: 0x848034 }, { fall: [0, 0.5], color: 0xc86a1c }], tip: { color: 0xb88a48, amount: 0.35, from: 0, day: [110, 175] }, under: 0x9aa060, stem: 0x9a5a3a, uneven: 0.8 },
  },
  // Layer on layer of hanging green boughs over a domed shell, to the ground (Iseli).
  weepinghemlock: {
    name: 'Weeping Canadian Hemlock', species: 'hemlock', train: ['staked', 'serpentine', 'arch', 'sprawl'],
    trained: { step: 0.11, reach: 0.95, over: 0.75, rise: 0.2, drop: 1.5, skirt: 0.6, full: 8 },
    frame: { kind: 'drape', sway: 0.14, beams: 2, beamAt: [0.84, 0.96], beamOut: 0.34, step: 0.1, per: 2, reach: 0.95, shoulder: 0.14, hang: 99, skirt: 0.25, wind: 0.34, from: 0.3, lump: 0.16, over: 0.95 },
    shoot: { kind: 'feather', length: 5.5, needle: 0.45, width: 0.1, per: 5.5, pairs: 0, arch: 0.5, angle: 1.1 },
    foliage: { bare: 0.05, gap: 0.3, fan: 0.22, reach: 0.8, splay: 0.5, hang: 0.9, tuft: 3, tumble: 0.9, flat: 0.4 },
    color: { open: 0x527a30, stages: [{ day: [60, 110], color: 0x578030 }], tip: { color: 0x9abc44, amount: 0.3, from: 14, day: [50, 100] }, under: 0x8aa880, stem: 0x7a5a3a, uneven: 0.25 },
    cones: { amount: 0.1, size: 0.8, ripe: [0x8a6440, 0x6a4a30] },
  },
  // A low sprawl of fine, bright blue rosettes, new growth cream (ACS).
  sapphirenymph: {
    name: 'Sapphire Nymph Dwarf Atlas Cedar', species: 'cedar',
    frame: { kind: 'mound', tip: 0.3, lump: 0.45, shell: 3, rise: 0.05, droop: 0.15, arch: 0.35, trunk: 0.15, core: 0.4 },
    shoot: { kind: 'spur', length: 2.7, needle: 0.45, width: 0.045, spurs: 8, per: 22 },
    foliage: { gap: 0.5, fan: 0.4, reach: 0.6, splay: 0.65, hang: 0.25, tuft: 3 },
    color: { open: 0x92aaa6, stages: [{ day: [60, 110], color: 0x8cb0a8 }], tip: { color: 0xdce4c4, amount: 0.38, from: 8, day: [50, 100] }, under: 0x9ab4b8, stem: 0x70746a, uneven: 0.4 },
  },
  // The big one: an open, stately pyramid of stiff, rising limbs in frosty blue (Iseli).
  blueatlas: {
    name: 'Blue Atlas Cedar', species: 'cedar',
    frame: { kind: 'tier', whorl: 0.95, per: 7, low: 0.14, top: 0.55, sag: 0.02, lift: -0.04, uneven: 0.16, between: 0.6, sway: 0.02, lump: 0.1 },
    shoot: { kind: 'spur', length: 9, needle: 1.4, width: 0.12, spurs: 13, per: 26 },
    foliage: { bare: 0.12, gap: 0.42, pitch: 0.34, fan: 0.5, reach: 3.2, splay: 0.8, flat: 0.85, up: 0.06, tuft: 3 },
    color: { open: 0x8a9c92, stages: [{ day: [20, 60], color: 0x8ca096 }], tip: { color: 0x9ab2ae, amount: 0.2, from: 8, day: [50, 90] }, under: 0x98aeb4, stem: 0x70746a, uneven: 0.4 },
    cones: { amount: 0.05, size: 2.6, ripe: [0x8a7a5a, 0x7a6248], up: true },
  },
  // A hedgehog of long, soft blue-green needles (Iseli).
  seaurchin: {
    name: 'Sea Urchin White Pine', species: 'whitepine',
    frame: { kind: 'mound', tip: 0.14, lump: 0.04, shell: 1.1, rise: 0.15, core: 0.6 },
    shoot: { kind: 'tuft', length: 1.8, needle: 2.8, width: 0.05, angle: 1, count: 34, bundle: 3, bend: 0.45 },
    foliage: { gap: 0.9, splay: 0.5, tuft: 2, size: 1 },
    color: { open: 0x5f8248, stages: [{ day: [60, 110], color: 0x58803e }], tip: { color: 0x8cac68, amount: 0.3, from: 22, day: [60, 110] }, under: 0x86a090, stem: 0x8a7048, uneven: 0.3 },
  },
  // Crooked, corkscrewed limbs under soft green rosettes, clear yellow in fall (MrMaple).
  twistedsister: {
    name: 'Twisted Sister Japanese Larch', species: 'tamarack', deciduous: true,
    frame: { kind: 'mound', tip: 0.56, lump: 0.35, shell: 2.8, rise: 0.2, wander: 3, trunk: 0.1, droop: 0.05 },
    shoot: { kind: 'spur', length: 5, needle: 1.8, width: 0.09, spurs: 6, per: 20, open: 1.2 },
    foliage: { gap: 0.7, splay: 0.6, tuft: 1, loose: 0.3 },
    color: { open: 0x9cc050, stages: [{ day: [20, 60], color: 0x6a983e }, { fall: [0, 0.4], color: 0xe2b41c }], tip: { color: 0xa4c45c, amount: 0.25, from: 10, day: [60, 110] }, under: 0x8aa87a, stem: 0xa8745c, uneven: 0.6 },
  },
  // A needle-thin spire with limbs hung flat against it, splashed creamy yellow (ACS).
  sparklingarrow: {
    name: 'Sparkling Arrow Alaska Cedar', species: 'falsecypress', train: ['staked', 'serpentine', 'arch'],
    frame: { kind: 'weep', step: 0.42, reach: 0.9, uneven: 0.75, over: 0.6, rise: 0.06, fall: 1.4, lift: 0.06, curtain: [0.9, 2.4], gap: 0.22, skirt: 0.8, nod: 1, sway: 0.16, full: 15, lump: 0.16 },
    shoot: { kind: 'cord', length: 12, width: 0.12, scale: 0.26, every: 3, fork: 0.5, side: 0.3, crinkle: 0.05, splash: 7, arch: 0.1 },
    foliage: { bare: 0.02, gap: 0.42, pitch: 0.6, fan: 0.1, reach: 0.4, splay: 0.24, hang: 0.9, tuft: 1, tumble: 0.9, flat: 0.5, loose: 0.1 },
    color: { open: 0x4a6a44, stages: [{ day: [60, 110], color: 0x587c46 }], edge: 0xe8dc84, edgeAmount: 1, under: 0x6a8a64, stem: 0x7a5a3a, uneven: 0.4 },
  },
  // Plump, upright plumes of soft green packed up a narrow spire; rust-brown in fall (Iseli).
  peveminaret: {
    name: 'Peve Minaret Bald Cypress', species: 'baldcypress', deciduous: true,
    frame: { kind: 'tier', whorl: 0.42, per: 10, low: 0.5, top: 1.5, sag: 0.12, lift: 0.3, uneven: 0.35, between: 0.7, lump: 0.35 },
    shoot: { kind: 'brush', length: 6.5, needle: 1.1, width: 0.17, angle: 0.8, count: 150, bend: 0.3 },
    foliage: { bare: 0.2, gap: 0.5, fan: 0.45, splay: 0.5, up: 0.7, tuft: 4, pitch: 0.45 },
    color: { open: 0x94bc48, stages: [{ day: [18, 50], color: 0x568a38 }, { fall: [0, 0.5], color: 0x9a4e1e }], tip: { color: 0x7cb04a, amount: 0.3, from: 10, day: [70, 130] }, under: 0x7a9c60, stem: 0x9a6a44, uneven: 0.5 },
  },
  // An open pyramid that lights up pure yellow in spring and fades to grey-green (Iseli).
  macsgold: {
    name: "Mac's Gold White Spruce", species: 'spruce',
    frame: { kind: 'tier', whorl: 0.75, per: 7, low: -0.05, top: 0.45, sag: 0.06, lift: 0.16, uneven: 0.25, between: 0.6, lump: 0.14 },
    shoot: { kind: 'brush', length: 8.5, needle: 1.15, width: 0.15, angle: 0.95, count: 170 },
    foliage: { bare: 0.12, gap: 0.45, pitch: 0.38, fan: 0.48, reach: 2.6, splay: 0.75, flat: 0.75, hang: 0.12, tuft: 3 },
    color: { open: 0x668260, stages: [{ day: [60, 110], color: 0x668260 }], tip: { color: 0xeee650, amount: 0.95, from: 12, day: [30, 105] }, under: 0x7a9480, stem: 0x9a7a54, uneven: 0.3 },
    cones: { amount: 0.1, size: 1.8, young: { color: [0xa02040, 0xb83850], day: [8, 50] }, ripe: [0x9a7048, 0x80583a] },
  },
  // Thin limbs arch out and drape in feathery tiers; yellow, orange and red in fall (Iseli).
  missgrace: {
    name: 'Miss Grace Weeping Dawn Redwood', species: 'redwood', train: ['staked', 'serpentine', 'arch', 'sprawl'],
    trained: { step: 0.13, reach: 0.95, over: 0.65, rise: 0.25, drop: 1.4, skirt: 0.5, full: 8 }, deciduous: true,
    frame: { kind: 'drape', sway: 0.12, step: 0.1, per: 3, reach: 0.95, shoulder: 0.3, hang: 2, skirt: 0.35, wind: 0.35, from: 0.12, lump: 0.25 },
    shoot: { kind: 'feather', length: 6, needle: 0.6, width: 0.12, per: 4.5, pairs: 0, arch: 0.45 },
    foliage: { bare: 0.15, gap: 0.26, fan: 0.34, reach: 0.9, splay: 0.6, hang: 0.55, tuft: 3, tumble: 0.8, flat: 0.5 },
    color: { open: 0xa4c458, stages: [{ day: [20, 60], color: 0x5c8434 }, { fall: [0, 0.3], color: 0xd8a02c }, { fall: [0.3, 0.8], color: 0xb44a20 }], tip: { color: 0xa4b850, amount: 0.22, from: 10, day: [90, 160] }, under: 0x94ac70, stem: 0x9a5a3a, uneven: 0.5 },
  },
  // A shaggy mop of soft green sprays (ACS).
  geewhiz: {
    name: 'Gee Whiz Dwarf Bald Cypress', species: 'baldcypress', deciduous: true,
    frame: { kind: 'mound', tip: 0.32, lump: 0.3, shell: 2.6, rise: 0, droop: 0.35, trunk: 0.12, arch: 0.25, wander: 0.4 },
    shoot: { kind: 'feather', length: 5.5, needle: 0.42, width: 0.09, per: 5.5, pairs: 4, side: 0.42, arch: 0.35 },
    foliage: { gap: 0.55, splay: 0.6, tuft: 3, tumble: 0.45, hang: 0.5, flat: 0.5 },
    color: { open: 0xa0c850, stages: [{ day: [18, 50], color: 0x5c8a30 }, { fall: [0, 0.5], color: 0xa4561e }], tip: { color: 0x94b848, amount: 0.3, from: 10, day: [70, 130] }, under: 0x8aa860, stem: 0x9a5e3c, uneven: 0.45 },
  },
  // Green Penguin's outline in longer needles; soft green, then yellow-gold in winter (MrMaple, Havlis).
  moseri: {
    name: 'Moseri Scots Pine', species: 'scotchpine',
    frame: { kind: 'mound', tip: 0.34, lump: 0.42, shell: 1.4, rise: 0.4, core: 0.55 },
    shoot: { kind: 'tuft', length: 2.4, needle: 2.8, width: 0.085, angle: 1.15, count: 52, crowd: 0.7 },
    foliage: { gap: 0.75, splay: 0.6, tuft: 3, up: 0.2 },
    color: { open: 0xa49a30, stages: [{ day: [14, 50], color: 0x608a3c }, { day: [185, 235], color: 0xd2a818 }, { day: [318, 365], color: 0xb8a024 }], under: 0x8a9a4a, stem: 0x9a7048, uneven: 0.5 },
  },
  // An ordinary green pine until the days shorten, then a beacon of golden yellow (Iseli).
  chiefjoseph: {
    name: 'Chief Joseph Lodgepole Pine', species: 'pine',
    frame: { kind: 'mound', tip: 0.34, lump: 0.25, shell: 1.7, rise: 0.55, core: 0.5 },
    shoot: { kind: 'tuft', length: 3, needle: 2.1, width: 0.085, angle: 1.05, count: 56, crowd: 0.85 },
    foliage: { gap: 0.75, splay: 0.6, tuft: 3, up: 0.35 },
    color: { open: 0xc4a81c, stages: [{ day: [14, 50], color: 0x608a3a }, { day: [188, 235], color: 0xecc414 }, { day: [318, 365], color: 0xd8b418 }], under: 0xa09a40, stem: 0x8a6a48, uneven: 0.4 },
  },
};

const CATALOG = catalogConifers(CONIFERS);
Object.assign(CONIFERS, CATALOG);
/** Conifers Sester Farms grows. */
export const SESTER = new Set([...Object.keys(CATALOG), ...SESTER_ALSO]);
Object.assign(CONIFERS, ISELI_CONIFERS);
/** Conifers Iseli Nursery grows. */
export const ISELI = new Set([...Object.keys(ISELI_CONIFERS), ...ISELI_ALSO, ...KINGDOM_AT_ISELI, ...COMMON_AT_ISELI]);
Object.assign(CONIFERS, KINGDOM_CONIFERS);
/** Conifer Kingdom's 25 most popular conifers. */
export const KINGDOM = new Set([...Object.keys(KINGDOM_CONIFERS), ...KINGDOM_ALSO]);
Object.assign(CONIFERS, COMMON_CONIFERS);
Object.assign(CONIFERS, NDSU_CONIFERS);
/** Garden-center staples the lists above lacked. */
export const COMMON = new Set(Object.keys(COMMON_CONIFERS));

const BY_NAME = Object.fromEntries(Object.entries(CONIFERS).map(([k, c]) => [c.name.toLowerCase(), k]));

/** The variety key a plan tree grows from, or null. */
export function coniferKey(t) {
  if (!t) return null;
  if (Object.hasOwn(CONIFERS, t.cv ?? '')) return t.cv;
  return BY_NAME[(t.look || t.name || '').toLowerCase()] || null;
}

/** The settings any conifer grows from: its own, or its species' stand-in recolored to its leaf. */
export function coniferModel(t, species) {
  const [key, con] = modelOf(t, species);
  return con && t.tint ? [key, { ...con, color: tintCalendar(con.color, t.tint, !con.deciduous) }] : [key, con];
}
function modelOf(t, species) {
  const own = coniferKey(t);
  if (own) return [own, CONIFERS[own]];
  const key = STAND_IN[species];
  if (!key) return [null, null];
  if (t.leaf == null) return [key, CONIFERS[key]];
  const base = CONIFERS[key];
  return [key, { ...base, color: { open: t.leaf, stages: base.deciduous && t.fall != null ? [{ fall: [0, 0.5], color: t.fall }] : [], under: t.leaf, stem: base.color.stem, uneven: base.color.uneven } }];
}
/** Listed in inches a year up to a garden size, rather than slowing toward a full-grown one. */
export const gardenSized = (t) => !!coniferKey(t) && CONIFERS[coniferKey(t)].growth !== 'species';
/** The ways a weeping variety can be trained, or null. */
export const trainings = (t) => CONIFERS[coniferKey(t)]?.train || null;

/**
 * How much photo mode lifts a conifer's needle color. Path-traced light fades inside packed shoots far
 * faster than the live view's shading lets on, so dense tufts and plumes come out near black while open
 * sprays look right. Measured against the live view, by shoot and by whether the shoots cover a
 * mound or hang on limbs; kept a little under a full match so that crowns still have depth.
 */
const PHOTO_LIFT = {
  plume: { limbs: 3, mound: 3.2 },
  tuft: { limbs: 3, mound: 3.6 },
  curl: { limbs: 3.2, mound: 3.6 },
  brush: { limbs: 1.5, mound: 3.6 },
  spur: { limbs: 1.8, mound: 1.8 },
  cord: { limbs: 1.6, mound: 1.7, arms: 2.8 },
  feather: { limbs: 1.6, mound: 2.2 },
};
/** Painted boughs are flat, open fans, which pass more light; a mound packs them tight again. Modelled ones (brush, frond) are as dense as tufts. */
const BOUGH_LIFT = { brush: { limbs: 3, mound: 3.6 }, frond: { limbs: 3, mound: 3 }, tuft: { limbs: 2.5, mound: 3.6 }, spur: { limbs: 1.5, mound: 1.8 } };
export function photoLift(con) {
  if (con.deciduous && con.frame.kind === 'weep') return 1; // thin, soft curtains: they already match
  const { kind, of } = con.shoot;
  const by = (kind === 'bough' && BOUGH_LIFT[of.kind]) || PHOTO_LIFT[kind === 'bough' ? of.kind : kind];
  return by?.[con.frame.kind] ?? by?.limbs ?? 1;
}

/** Evergreens walk their calendar round the year, in hundreds of days since leaf-out. */
export function yearTime(season = {}) {
  return ((((season.day ?? 60) % 365) + 365) % 365) / 100;
}
/** A variety's cones as ornaments: colored and upright in spring, then ripe until the next crop. */
export function coneOrnaments(c, list) {
  if (!c) return [];
  const out = [];
  const last = c.young?.day[1];
  if (c.young) out.push({ type: 'cone', from: c.young.day[0], to: last, color: c.young.color, size: c.size, up: true, list });
  out.push({ type: 'cone', ...(c.young ? { from: last - 6, to: 364 + c.young.day[0], winter: true } : {}), color: c.ripe, size: c.size, up: !!c.up, list });
  return out;
}
