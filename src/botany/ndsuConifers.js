/*
 * North Dakota State University's conifers that no other list here had.
 * Settings are explained in conifers.js; the kits and habits come from
 * iseliConifers.js.
 */
import { green } from './coniferSpecies.js';
import { v, MUGO, PRICKLY, carpet, plume } from './iseliConifers.js';

export const NDSU_CONIFERS = {
  // A narrow, climbing mountain pine: forest green all year, needles 1 to 2 in, taller than any mugo.
  hylandguard: v('Hyland Guard Mountain Pine', MUGO, plume(27, 7, { tip: 0.85, lump: 0.32, rise: 0.72, inset: 0.45, core: 0.4, most: 9000 }), green(0x426e3a, { tip: 0x86a45c, amount: 0.3, under: 0x648a5c }), { growth: 'species', shoot: { length: 8, needle: 2 }, cones: { amount: 0.03, size: 1.6, ripe: [0x6a5a4c, 0x5a4e44] } }),
  // Light green and prickly, turning copper from late fall to spring.
  copperdelight: v('Copper Delight Juniper', PRICKLY, carpet(1.25, 5, { rise: 0.2, tip: 0.3 }), green(0x6a9448, { tip: 0xa0c068, amount: 0.35, winter: 0xa06a3c, under: 0x88a86c })),
  // Dark green needles banded in silver-blue, and a heavy crop of blue berries.
  blueberrydelight: v('Blueberry Delight Juniper', PRICKLY, carpet(2, 10, { tip: 0.38, lump: 0.5, rise: 0.16, arch: 0.12 }), green(0x56805c, { tip: 0x94b48c, amount: 0.3, edge: 0xb0c8cc, edgeAmount: 0.9, under: 0x9ab6b4 })),
};
