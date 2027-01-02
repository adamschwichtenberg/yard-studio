/*
 * Pines, spruces and junipers that most garden centers stock and the nursery
 * lists here lacked. Settings are explained in conifers.js; the kits and habits
 * come from iseliConifers.js.
 */
import { green, spruceCones } from './coniferSpecies.js';
import { v, PLUMES, PRICKLY, COLORADO, SHORT_COLORADO, ORIENTAL, MUGO, TINY_MUGO, AUSTRIAN, STONE, pyramid, globe, nest, sprawl, carpet, plume } from './iseliConifers.js';

export const COMMON_CONIFERS = {
  // ---- Junipers
  // A fountain of arching plumes with downturned tips, mint green all winter.
  mintjulep: v('Mint Julep Juniper', PLUMES, sprawl(5, 7, { rise: 0.5, lump: 0.7 }), green(0x5c8c40, { tip: 0xa4c864, amount: 0.5, under: 0x7a9e5c })),
  // A stiff golden column whose older needles fade to green.
  goldconejuniper: v('Gold Cone Juniper', PRICKLY, plume(5, 2, { tip: 0.13, lump: 0.06, inset: 0.6, core: 0.6, rise: 0.94, most: 9000 }), green(0x9cac3c, { tip: 0xe8dc58, amount: 0.65, winter: 0x9a9a44, under: 0x86a04c, stem: 0x94803e, uneven: 0.55 }), { shoot: { length: 1.9, needle: 0.34, width: 0.07, count: 76 }, foliage: { gap: 0.4, up: 0.85, splay: 0.28, loose: 0.1 } }),
  // Broad at the foot and narrow at the top, loose tips breaking the outline.
  hetzcolumnar: v('Hetz Columnar Juniper', PLUMES, plume(15, 6, { lump: 0.3 }), green(0x527e3c, { tip: 0x8cb054, amount: 0.3, under: 0x749660 })),
  // Flat sprays stacked in layers, building up in the middle.
  broadmoor: v('Broadmoor Juniper', PLUMES, carpet(2, 8, { tip: 0.38, lump: 0.5, rise: 0.18, arch: 0.12 }), green(0x5e8c54, { tip: 0x90b478, amount: 0.3, under: 0x7e9e74 })),
  // Feathery and bright, and it keeps that green through winter.
  buffalo: v('Buffalo Juniper', PLUMES, carpet(1, 7, { tip: 0.36, lump: 0.45, rise: 0.2 }), green(0x5a923c, { tip: 0x98c454, amount: 0.45, winter: 0x588a3c, under: 0x78a058 })),
  // Crowded, upturned, needle-leaved shoots on long trailing stems.
  bluepacific: v('Blue Pacific Shore Juniper', PRICKLY, carpet(1, 8), green(0x5a8e6c, { tip: 0x94bc90, amount: 0.35, edge: 0xb4ccc0, edgeAmount: 0.6, under: 0x8cb09c }), { foliage: { up: 0.55 } }),
  // Long, fine, smoky plumes, thrown out low and wide.
  greyowl: v('Grey Owl Juniper', PLUMES, sprawl(3, 6, { rise: 0.04, arch: 0.5, droop: 0.24, lump: 0.75, inset: 0.45 }), green(0x829f88, { tip: 0xa8c2ae, amount: 0.3, under: 0x94b0a0 })),
  // Arching gold sprays that hold their color all year.
  goldlace: v('Gold Lace Juniper', PLUMES, sprawl(2, 5, { rise: 0.22 }), green(0xa8b038, { tip: 0xece050, amount: 0.7, winter: 0xb0a43c, under: 0x88a044, uneven: 0.5 })),
  // Ropes of steel blue that lie flat and spill over stones.
  iceeblue: v('Icee Blue Juniper', PLUMES, carpet(0.33, 7, { lump: 0.5 }), green(0x88aca2, { tip: 0xa8c6bc, amount: 0.25, winter: 0x82988f, under: 0x9cbab2 }), { shoot: { length: 5 } }),
  // Short upright sprigs in a dense, even mat, green where plain Sargent is blue.
  greensargent: v('Green Sargent Juniper', PLUMES, carpet(1.5, 8, { lump: 0.25, rise: 0.25 }), green(0x54884a, { tip: 0x88b468, amount: 0.3, under: 0x78a06a }), { foliage: { up: 0.5, flat: 0.35 } }),

  // ---- Pines
  // A dense mound of slightly twisted needles in white sheaths; the tips turn gold in winter (Iseli).
  sherwoodmugo: v('Sherwood Compact Mugo Pine', MUGO, globe(3, 4, { tip: 0.21, lump: 0.06, rise: 0.5, inset: 0.18 }), green(0x426e30, { tip: 0x80a24a, amount: 0.3, winter: 0x5c7434, edge: 0xa8b080, edgeAmount: 0.4, under: 0x608a4c }), { shoot: { length: 2.9, needle: 1.35, width: 0.075, candle: 0.2 } }),
  // Nearly a ball, green with a hint of gray-blue, warming to gold in winter (Iseli).
  mops: v('Mops Mugo Pine', MUGO, globe(4, 4, { tip: 0.23, lump: 0.08, rise: 0.45, inset: 0.18 }), green(0x54863c, { tip: 0x9cc45c, amount: 0.4, winter: 0x738738, under: 0x749858 }), { shoot: { length: 2.7, needle: 1.5, width: 0.075 } }),
  // Low and flat, much wider than tall, with very short needles (Iseli).
  valleycushion: v('Valley Cushion Mugo Pine', TINY_MUGO, nest(1, 4, { tip: 0.17, lump: 0.14, rise: 0.4, inset: 0.14 }), green(0x4a7836, { tip: 0x88ac50, amount: 0.35, under: 0x688e50 }), { shoot: { length: 2 } }),
  // Austrian pine's long, stiff needles on a broad, lumpy bush.
  hornibrookiana: v('Hornbrookiana Austrian Pine', AUSTRIAN, nest(5, 6, { tip: 0.27, lump: 0.28, rise: 0.45, inset: 0.2 }), green(0x4c7832, { tip: 0x98b454, amount: 0.35, under: 0x6a904c }), { shoot: { length: 4.6, needle: 2.9, candle: 0.5 } }),
  // Dense and narrow for decades, clothed in soft needles to the ground.
  swissstone: v('Swiss Stone Pine', STONE, pyramid(40, 18, { whorl: 1.1, per: 8, low: 0.15, top: 0.9, lift: 0.3, lump: 0.14, uneven: 0.1, point: 0.8, core: 0.42 }), green(0x56805a, { tip: 0x94b478, amount: 0.25, under: 0x8caa98 }), { growth: 'species', cones: { amount: 0.03, size: 3, young: { color: [0x54446a, 0x64507a], day: [50, 160] }, ripe: [0x8a6a48, 0x7a5a38] } }),

  // ---- Spruces
  // A flat-topped steel-blue bun that spreads much wider than it rises.
  stmarysbroom: v("St. Mary's Broom Blue Spruce", SHORT_COLORADO, nest(2, 4, { lump: 0.18, rise: 0.25 }), green(0x7a9e90, { tip: 0xa4c4b8, under: 0x84a49c })),
  // Longer, deeper blue needles than most, on stout level limbs.
  bakeri: v('Bakeri Blue Spruce', COLORADO, pyramid(30, 18, { whorl: 1.1, uneven: 0.14, lump: 0.06, core: 0.44 }), green(0x769a8c, { tip: 0xa8c8ba, under: 0x86a4a0 }), { shoot: { needle: 1.15 }, growth: 'species', cones: spruceCones(3) }),
  // Tiny, glossy, near-black needles on drooping branchlets; purple cones in early summer.
  orientalis: v('Oriental Spruce', ORIENTAL, pyramid(60, 25, { whorl: 1.3, low: -0.15, top: 0.5, sag: 0.06, lift: 0.18, uneven: 0.12, lump: 0.08, core: 0.42 }), green(0x406c2e, { tip: 0x84a648, amount: 0.3, under: 0x5c8248 }), { growth: 'species', foliage: { hang: 0.35 }, cones: { ...spruceCones(3, 0.07), young: { color: [0x6a3a58, 0x7c4868], day: [20, 110] } } }),
};

/* These are Iseli's as well, from its mugo collection, outside its six big groups. */
export const COMMON_AT_ISELI = ['mops', 'sherwoodmugo', 'valleycushion'];
