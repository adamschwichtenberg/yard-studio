/*
 * The rest of Iseli Nursery's firs, cedars, false cypresses, junipers, spruces
 * and pines. Settings are explained in conifers.js. With this many, a variety
 * is a foliage kit (how the species' shoots look, at any shoot length) on a
 * habit (how the plant is built, at its garden size), plus its colors:
 *
 *   key: v('Name', KIT, habit(height, width, { frame tweaks }), color, { anything else })
 */
import { green, bough, spruceCones, SPRUCE_DRESS, COLUMN_TIERS, CEDAR_DRESS, CEDAR, plume as foxplume, plumes, sheaf, SHEAF_DRESS, fans, UPRIGHT, ANY } from './coniferSpecies.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const round = (v) => Math.round(v * 100) / 100;

/* ---- Foliage kits: species profile, and the shoot at a length of L inches */
export const brushy = (species, needle, width, angle, more = {}) => ({
  species,
  shoot: (L) => {
    const length = round(clamp(L * 0.5, 2, 6));
    const of = { kind: 'brush', length, needle, width: round(width * 0.78), angle, count: Math.round(30 + 7 * length * (0.7 / (needle + 0.1)) ** 0.5), ...more };
    return L < 4 ? { ...of, length: round(L * 0.85), width: round(width * 0.62), count: Math.round(40 + 12 * L), bud: true } : bough(L, of, { pairs: L < 6 ? 3 : Math.round(clamp(4 / needle, 5, 9)) });
  },
});
const tufty = (species, needle, width, angle, more = {}) => ({
  species, pine: true,
  shoot: (L) => (L > 9
    ? bough(L, { kind: 'tuft', length: round(L * 0.34), needle, width, angle, count: 56, crowd: 0.7, from: 0.15, ...more }, { pairs: 2, lead: round(L * 0.4), side: 0.45, base: 0.35, round: 0.8 })
    : { kind: 'tuft', length: round(clamp(L * 0.75, 1.8, 7)), needle, width, angle, count: Math.round(44 + 7 * L), crowd: 0.85, from: 0.08, ...more }),
});
// Stiff two-needle pines: fat, blunt, upswept foxtails.
const bushy = (species, needle, width, angle, more = {}) => ({
  species, pine: true, bushy: true,
  shoot: (L) => foxplume({ length: round(clamp(L, 2.2, 11)), needle: round(Math.min(needle, 0.7 + L * 0.5)), width, angle, ...more }),
});
const SILVER_FIR = brushy('fir', 0.95, 0.12, 1.1, { backs: 0.2 });
const KOREAN_FIR = brushy('fir', 0.68, 0.13, 1.15, { backs: 0.2 });
// Needles curled up round the twig to bare their white backs.
const CURLED_FIR = { species: 'fir', shoot: (L) => bough(L, { kind: 'curl', length: round(L * 0.5), needle: 1.05, width: 0.13, per: 24 }, { pairs: 3, side: 0.5 }) };
const NOBLE_FIR = brushy('fir', 0.95, 0.13, 0.95, { bend: 0.4, backs: 0.15 });
// Short, stiff needles straight out all round, like a bottlebrush.
const SPANISH_FIR = brushy('fir', 0.55, 0.13, 1.4);
const ROSETTES = (species, needle, width) => ({
  species,
  shoot: (L) => (L > 11
    ? bough(L, { kind: 'spur', length: 7, needle, width, spurs: 7, per: 18 }, { side: 0.5, round: 0.4 })
    : { kind: 'spur', length: round(clamp(L * 0.8, 3, 9)), needle, width, spurs: Math.round(clamp(L, 5, 12)), per: 24 }),
});
const ATLAS = ROSETTES('cedar', 1.1, 0.085);
const DEODAR = ROSETTES('cedar', 1.6, 0.075);
// Hinoki cypress: cupped shells of blunt sprays; FERN_HINOKI's taper like fern fronds.
export const cords = (species, k, more) => ({ species, shoot: (L) => ({ kind: 'cord', length: round(L * k), width: 0.085, scale: 0.15, every: 2, fork: 0.75, side: 0.5, crinkle: 0.14, arch: 0.3, ...more }) });
const HINOKI = cords('falsecypress', 0.62);
const LACY_HINOKI = cords('falsecypress', 0.75, { width: 0.075, scale: 0.2, fork: 0.62, side: 0.55, crinkle: 0.1 });
const FERN_HINOKI = cords('falsecypress', 0.95, { scale: 0.24, every: 3, fork: 0.3, side: 0.5, crinkle: 0.02, arch: 0.45 });
// Kinked, congested cords with fused tips.
const TWISTED_HINOKI = cords('falsecypress', 0.62, { width: 0.13, fork: 0.5, crinkle: 0.6, stems: 2 });
// Sawara cypress: whipcord threads, or fluffy young needles.
export const THREAD = cords('falsecypress', 1.25, { width: 0.075, scale: 0.34, every: 7, fork: 0.1, side: 0.5, crinkle: 0.03, arch: 0.7 });
const fluffy = (species, needle, width) => ({ species, shoot: (L) => bough(L, { kind: 'brush', length: round(clamp(L * 0.5, 1.2, 4)), needle, width, angle: 0.95, count: Math.round(40 + 12 * L) }, { pairs: 4, round: 0.8 }) });
const FLUFFY = fluffy('falsecypress', 0.32, 0.055);
// Mossy cushions.
const CUSHION = fluffy('falsecypress', 0.2, 0.05);
const LAWSON = { species: 'falsecypress', shoot: (L) => fans({ length: round(L * 0.9), fork: 0.7 }) };
export const PLUMES = { species: 'juniper', shoot: (L) => plumes({ length: L }), upright: (L) => sheaf(round(L * 0.8)) };
export const PRICKLY = brushy('juniper', 0.42, 0.065, 0.85, { backs: 0.2 });
const NORWAY = brushy('norway', 0.6, 0.085, 1);
const TINY_NORWAY = brushy('norway', 0.36, 0.06, 0.95);
const ALBERTA = { species: 'spruce', shoot: (L) => ({ kind: 'brush', length: round(clamp(L * 0.5, 1.8, 3.4)), needle: 0.42, width: 0.05, angle: 0.85, count: 90 }) };
const WHITE = brushy('spruce', 0.58, 0.09, 0.95);
export const COLORADO = brushy('bluespruce', 0.92, 0.11, 1.05);
export const SHORT_COLORADO = brushy('bluespruce', 0.6, 0.1, 1);
const SERBIAN = brushy('norway', 0.65, 0.11, 1, { backs: 0.3 });
export const ORIENTAL = brushy('spruce', 0.42, 0.12, 0.85);
const SITKA = brushy('bluespruce', 0.6, 0.1, 1.05, { backs: 0.45 });
export const MUGO = bushy('pine', 2.4, 0.085, 0.85);
export const TINY_MUGO = bushy('pine', 1.2, 0.07, 0.9);
const BOSNIAN = bushy('pine', 3, 0.095, 0.75);
const TINY_BOSNIAN = bushy('pine', 1.5, 0.08, 0.85);
export const AUSTRIAN = bushy('pine', 4, 0.11, 0.8);
const SCOTS = tufty('scotchpine', 2, 0.095, 0.95);
const RED_PINE = tufty('scotchpine', 3.4, 0.085, 0.9);
const TINY_RED = tufty('scotchpine', 1.6, 0.07, 1);
const BLACK_PINE = bushy('pine', 3.6, 0.12, 0.85, { candle: 1 });
const SHORE = tufty('pine', 1.5, 0.09, 1);
const PONDEROSA = tufty('scotchpine', 5.5, 0.11, 1, { bundle: 3 });
const CURVED = tufty('whitepine', 1.9, 0.09, 1, { bundle: 3, bend: 0.65 });
const TINY_CURVED = tufty('whitepine', 1.2, 0.08, 1.05, { bundle: 3, bend: 0.6 });
const SOFT = tufty('whitepine', 3.1, 0.08, 0.9, { bundle: 3, bend: 0.4 });
const LIMBER = tufty('whitepine', 2.6, 0.09, 0.8, { bundle: 3, bend: 0.35 });
export const STONE = tufty('whitepine', 3, 0.095, 0.75, { bundle: 3, bend: 0.3 });
const HIMALAYAN = tufty('whitepine', 5.5, 0.08, 1.05, { bundle: 3, bend: 0.8 });
const FOXTAIL = tufty('whitepine', 1.25, 0.09, 0.85, { bundle: 3, bend: 0.5, crowd: 0.97, from: 0.03 });

/* ---- Habits at garden size, in feet */
const treeShoot = (H) => round(clamp(3.2 + 0.46 * H, 4, 15));
const bushShoot = (H, W) => round(clamp(1.4 + 0.66 * Math.min(H, W), 1.8, 7));
const PINE_DRESS = { bare: 0.15, gap: 0.42, pitch: 0.42, fan: 0.44, reach: 2.6, splay: 0.65, flat: 0.4, up: 0.45, tuft: 3, loose: 0.25 };
// A leader with whorls of limbs.
export const pyramid = (H, W, frame) => ({
  L: treeShoot(H),
  frame: { kind: 'tier', whorl: round(clamp(0.16 + 0.033 * H, 0.3, 1)), per: H > 15 ? 7 : 9, low: -0.02, top: 0.6, sag: 0.05, lift: 0.14, uneven: 0.2, between: 0.75, sway: 0.01, lump: 0.14, point: 0.42, taper: true, core: H > 15 ? 0.42 : 0.54, ...frame },
  foliage: { ...SPRUCE_DRESS, gap: 0.36, pitch: 0.36, hang: 0.05, reach: round(clamp(H * 0.13, 0.8, 3.4)) },
  pineFoliage: { ...PINE_DRESS, reach: round(clamp(H * 0.13, 0.8, 2.8)) },
});
const column = (H, W, frame) => ({
  L: round(clamp(3 + 1.1 * W, 4, 11)),
  frame: { ...COLUMN_TIERS, whorl: round(clamp(0.16 + 0.02 * H, 0.26, 0.66)), low: 0.45, top: 1.2, core: 0.5, ...frame },
  foliage: { ...SPRUCE_DRESS, hang: 0, up: 0.35, reach: round(clamp(W * 0.16, 0.5, 1.2)) },
  pineFoliage: { bare: 0.08, gap: 0.48, pitch: 0.5, fan: 0.35, reach: round(clamp(W * 0.18, 0.5, 1.4)), splay: 0.5, up: 0.75, tuft: 3, loose: 0.2 },
});
// Narrow plants made of a few foliage-wrapped arms.
const arms = (H, W, frame) => ({
  L: round(clamp(2.2 + 0.3 * H, 3, 9)), frame: { kind: 'arms', girth: 0.2, from: [0.02, 0.5], to: [0.35, 0.9], bend: 0.85, lean: 0.2, jag: 0.45, twigs: 1.1, ...frame },
  foliage: { loose: 0.35, tumble: 1 },
});
// Sculptural pines: few, lopsided, wandering limbs.
const gnarled = (H, W, frame) => ({
  L: round(treeShoot(H) * 0.85),
  frame: { kind: 'tier', whorl: round(clamp(0.24 + 0.05 * H, 0.34, 1.2)), per: 6, low: 0.15, top: 0.8, sag: 0.1, lift: 0.26, uneven: 0.42, between: 0.6, sway: 0.09, lump: 0.42, ...frame },
  foliage: { ...PINE_DRESS, reach: round(clamp(H * 0.13, 0.7, 2.4)), wood: true },
});
// Little formal trees too dense to see a limb in.
const cone = (H, W, frame) => ({
  L: bushShoot(H, W * 1.3),
  frame: { kind: 'mound', tip: round(0.11 + 0.023 * H), lump: 0.1, shell: 1.7, rise: 0.5, arch: 0, trunk: 0.8, core: 0.6, inset: 0.45, ...frame },
  foliage: { gap: 0.6, splay: 0.6, tuft: 3, up: 0.3, wood: H >= 4 },
});
export const globe = (H, W, frame) => ({
  L: bushShoot(H, W),
  frame: { kind: 'mound', tip: round(0.1 + 0.042 * H), lump: 0.16, shell: 1.9, rise: 0.3, arch: 0.02, trunk: 0.15, core: 0.62, inset: 0.3, ...frame },
  foliage: { gap: 0.62, splay: 0.65, tuft: 3, up: 0.15, wood: H >= 4 },
  pineFoliage: { gap: 0.68, splay: 0.58, tuft: 3, up: 0.4 },
});
// Wider than tall, shoots lying out from the middle.
export const nest = (H, W, frame) => ({
  L: bushShoot(H, W),
  frame: { kind: 'mound', tip: round(0.09 + 0.033 * W), lump: 0.22, shell: 2.1, rise: 0.12, arch: 0.15, trunk: 0.05, core: 0.58, inset: 0.3, ...frame },
  foliage: { gap: 0.58, splay: 0.62, tuft: 3, flat: 0.5, up: 0.05, wood: H >= 4 },
  pineFoliage: { gap: 0.65, splay: 0.6, tuft: 3, up: 0.35 },
});
// Arching arms thrown out from the crown, tips nodding.
export const sprawl = (H, W, frame) => ({
  L: round(clamp(4 + 0.5 * W, 4.5, 9)),
  frame: { kind: 'mound', tip: 0.42, lump: 0.6, shell: 3, rise: 0.12, arch: 0.38, droop: 0.12, trunk: 0.06, core: 0.35, inset: 0.3, wander: 0.4, most: 8000, ...frame },
  foliage: { gap: 0.5, splay: 0.5, tuft: 3, up: 0.1, loose: 0.3, tumble: 0.8 },
  pineFoliage: { gap: 0.55, splay: 0.55, tuft: 3, up: 0.4, loose: 0.25 },
});
// True cedars lying down: layers that spill over at their ends.
const cascade = (H, W, frame) => ({
  L: round(clamp(4 + 0.45 * W, 5, 9)),
  frame: { kind: 'mound', tip: 0.5, lump: 0.7, shell: 4, rise: 0, arch: 0.34, droop: 0.5, trunk: 0.25, core: 0.35, inset: 0.3, wander: 0.5, most: 8000, ...frame },
  foliage: { gap: 0.42, splay: 0.5, tuft: 3, up: 0, hang: 0.7, flat: 0.7, loose: 0.2 },
});
// Runners close to the soil, every shoot tipped up.
export const carpet = (H, W, frame) => ({
  L: round(clamp(4.5 + 0.2 * W + 0.6 * H, 5, 7)),
  frame: { kind: 'mound', tip: 0.32, lump: 0.35, shell: 3, rise: 0.1, arch: 0.03, trunk: 0.02, inset: 0.15, wander: 0.6, core: 0.62, coreTop: 0.35, most: 9000, ...frame },
  foliage: { wood: false, gap: 0.5, splay: 0.6, tuft: 3, up: 0.25, flat: 0.6, loose: 0.25, tumble: 0.5 },
});
// Cypresses: billows of sprays round an upright heart.
const billow = (H, W, frame) => ({
  L: round(clamp(2.6 + 0.48 * H, 3, 8.5)),
  frame: { kind: 'mound', tip: round(clamp(0.13 + 0.032 * H, 0.17, 0.75)), lump: 0.48, shell: 2.3, rise: 0.4, trunk: 0.75, arch: 0, core: 0.5, inset: 0.6, wander: H < 4 ? 0.08 : 0.3, most: 7000, ...frame },
  foliage: { gap: 0.55, splay: 0.6, tuft: 4, up: 0.18, flat: 0.4, loose: 0.35, tumble: 0.7 },
});
// Mops: everything falls from the top.
export const mop = (H, W, frame) => ({
  L: round(clamp(5 + 0.6 * H, 5, 10)),
  frame: { kind: 'mound', tip: round(0.17 + 0.028 * H), lump: 0.25, shell: 2.4, rise: 0, inset: 0.6, droop: 0.55, arch: 0.08, trunk: 0.15, core: 0.5, most: 8000, ...frame },
  foliage: { gap: 0.5, splay: 0.45, tuft: 4, hang: 0.5, loose: 0.3, tumble: 0.6 },
});
// Upright junipers.
export const plume = (H, W, frame) => ({
  upright: true,
  L: round(clamp(3.2 + 0.6 * W, 3.8, 9)),
  frame: { kind: 'mound', tip: round(clamp(0.24 + 0.035 * W, 0.26, 0.6)), lump: 0.25, shell: 2.3, rise: 0.88, trunk: 0.86, arch: 0, core: 0.45, inset: 0.6, most: 7000, ...frame },
  foliage: { gap: 0.5, splay: 0.36, tuft: 4, up: 0.75, loose: 0.24, tumble: 1.1 },
});
// A trained leader with limbs hanging down it.
export const weeper = (H, W, frame) => ({
  L: 6, weeps: true,
  frame: { kind: 'weep', step: round(clamp(0.07 + 0.0065 * H, 0.1, 0.24)), reach: 1, uneven: 0.52, over: 0.55, rise: 0.2, fall: 0.55, drop: round(clamp(H * 0.16, 1, 2.6)), lift: 0.14, spike: 0.3, nod: round(clamp(H * 0.07, 0.3, 1.4)), sway: 0.05, skirt: 0.3, lump: 0.3, full: Math.round(clamp(H * 0.8, 8, 15)), ...frame },
  foliage: { bare: 0, gap: 0.33, pitch: 0.48, fan: 0.32, reach: 1, splay: 0.5, flat: 0.35, hang: 0.8, tuft: 2, loose: 0.16 },
});

// Long limbs hung with curtains, like a weeping Alaska cedar's.
const curtains = (H, W, frame) => ({ L: 13, frame: CEDAR({ step: 0.5, reach: 1.02, curtain: [0.8, 2.6], fall: 0.45, skirt: 0.2, ...frame }), foliage: CEDAR_DRESS });

/* ---- One variety */
export function v(name, kit, habit, color, { foliage, shoot, ...more } = {}) {
  let twig = habit.weeps && !kit.pine ? { ...(kit.shoot(12).of ?? kit.shoot(8)) } : kit.shoot(habit.L);
  if (habit.weeps && twig.kind === 'brush') twig = { ...twig, length: 6, count: 150, twig: 0.05 };
  const frame = { ...habit.frame, coneAt: 0.62 };
  if (habit.upright && kit.upright) {
    twig = kit.upright(habit.L);
    frame.most = 3800;
    foliage = { ...SHEAF_DRESS, ...foliage };
  }
  // Plumes leave shadowed gaps between them: keep the dark heart well behind, and turn the tips up.
  if (kit.bushy) {
    frame.core = Math.min(frame.core ?? 0, 0.42);
    frame.most ??= 7000;
    foliage = { up: 0.65, ...foliage };
  }
  return {
    name, species: kit.species, frame, shoot: twig.of ? { ...twig, of: { ...twig.of, ...shoot } } : { ...twig, ...shoot },
    foliage: { ...((kit.pine && habit.pineFoliage) || habit.foliage), ...foliage }, color, ...more,
  };
}

/* ---- Colors, by eye under the app's sky, which turns greys blue and blues violet */
const DARK = green(0x42702f, { tip: 0x8cb04c, under: 0x648a50 });
const GREEN = green(0x527e38, { tip: 0x9cc254, under: 0x6e9452 });
const FRESH = green(0x6a963e, { tip: 0xacd05c, under: 0x86aa5c });
const TWO_TONE = green(0x507c44, { tip: 0x94b868, edge: 0xb8ccc4, edgeAmount: 0.9, under: 0x9cb8b0 });
const BLUEGREEN = green(0x62906e, { tip: 0x9cc0a0, under: 0x8cac9c });
const BLUE = green(0x88aa9c, { tip: 0xb4d2c6, under: 0x8eacaa });
const SILVER = green(0x9ebab0, { tip: 0xc8ded6, under: 0xa4bcb8 });
const GOLD = green(0xa8b03c, { tip: 0xe6dc54, amount: 0.55, under: 0x7e9a3c, stem: 0x94883e, uneven: 0.65 });
const DARK_PINE = green(0x446e34, { tip: 0x8cac58, amount: 0.3, under: 0x648a50 });
const GREEN_PINE = green(0x56823a, { tip: 0x9cba5c, amount: 0.35, under: 0x749650 });
const BLUE_PINE = green(0x74988a, { tip: 0xa4c0a8, amount: 0.25, under: 0x94b2ac });
const TEAL_PINE = green(0x668f5e, { tip: 0xa0bc7c, amount: 0.25, under: 0x8caa8c });
// Green through summer, gold all winter.
export const winterGold = (leaf, gold) => ({ open: gold, stages: [{ day: [14, 50], color: leaf }, { day: [185, 235], color: gold }], under: 0x9a9a44, stem: 0x8a6a48, uneven: 0.45 });
// A flush of another color in spring that fades into the old needles.
const flush = (leaf, tip, until, more) => ({ ...green(leaf, more), tip: { color: tip, amount: 0.95, from: 12, day: [until - 45, until] } });
export const PURPLE_CONES = { amount: 0.3, size: 2.6, young: { color: [0x5a4a78, 0x6a5484], day: [20, 120] }, ripe: [0x8a6a4c, 0x7a5a40], up: true };
const RED_CONES = { amount: 0.9, size: 3, young: { color: [0xa81c48, 0xc03458], day: [5, 52] }, ripe: [0x9a6a3c, 0x7a5030] };
const PINE_CONES = { amount: 0.06, size: 2.2, ripe: [0x8a6a4a, 0x7a5a3a] };

export const ISELI_CONIFERS = {
  // ---- Firs
  greenspiral: v('Green Spiral Silver Fir', SILVER_FIR, weeper(25, 15, { sway: 0.1, uneven: 0.45, drop: 3.5, full: 12, nod: 2.5 }), DARK, { train: ANY }),
  pyramidalsilver: v('Pyramidal Silver Fir', SILVER_FIR, column(10, 5, { low: 0.3 }), TWO_TONE),
  spreadingstar: v('Spreading Star Pacific Fir', SILVER_FIR, sprawl(3, 6), DARK),
  tylerblue: v('Tyler Blue Balsam Fir', SILVER_FIR, pyramid(25, 15), BLUEGREEN, { cones: PURPLE_CONES }),
  goldenkorean: v('Golden Korean Fir', KOREAN_FIR, pyramid(25, 15), green(0xa4ac44, { tip: 0xe8e060, amount: 0.7, under: 0xb4c4b0 }), { cones: PURPLE_CONES }),
  blueeskimo: v('Blue Eskimo Korean Fir', KOREAN_FIR, globe(1, 1), green(0x84a490, { tip: 0xa8c4ac, under: 0xa4bcb4 })),
  cis: v('Cis Korean Fir', KOREAN_FIR, globe(1.5, 2), DARK),
  goldenglow: v('Golden Glow Korean Fir', KOREAN_FIR, sprawl(6, 12, { rise: 0.25 }), green(0xb0b040, { tip: 0xe0dc60, amount: 0.5, winter: 0xd8c43c, under: 0xc0c89c, uneven: 0.5 })),
  silberlocke: v("Horstmann's Silberlocke Korean Fir", CURLED_FIR, pyramid(12, 8, { core: 0.4 }), green(0x5a7e44, { edge: 0xaac4b8, edgeAmount: 0.65, under: 0xb9cbd0 }), { cones: PURPLE_CONES }),
  silberperle: v('Silver Pearl Korean Fir', KOREAN_FIR, globe(1.5, 1.5), TWO_TONE),
  silvershow: v('Silver Show Korean Fir', CURLED_FIR, pyramid(12, 8, { uneven: 0.14, core: 0.4 }), green(0x4e7440, { edge: 0xc4d2cc, edgeAmount: 0.85, under: 0xc4d2d0 }), { cones: PURPLE_CONES }),
  starkersdwarf: v("Starker's Dwarf Korean Fir", KOREAN_FIR, nest(2, 3), TWO_TONE),
  wellenseind: v('Wellenseind Korean Fir', KOREAN_FIR, globe(1.5, 1.5), DARK),
  arnesdwarf: v("Arne's Dwarf Nordmann Fir", SILVER_FIR, column(8, 2), TWO_TONE),
  goldenspreader: v('Golden Spreader Nordmann Fir', SILVER_FIR, nest(3, 6, { rise: 0.2 }), green(0xb4b444, { tip: 0xe4dc5c, amount: 0.5, winter: 0xd4c040, under: 0xb8c49c })),
  weepingnordmann: v('Weeping Nordmann Fir', SILVER_FIR, weeper(25, 15, { sway: 0.08, uneven: 0.65 }), DARK, { train: ANY }),
  columnarspanish: v('Columnar Spanish Fir', SPANISH_FIR, column(25, 12, { low: 0.2 }), BLUEGREEN),
  weepingspanish: v('Weeping Spanish Fir', SPANISH_FIR, weeper(12, 8, { uneven: 0.6 }), BLUEGREEN, { train: ANY }),
  delbarcascade: v('DelBar Cascade Noble Fir', NOBLE_FIR, weeper(10, 2, { sway: 0.12, fall: 1.2, skirt: 0.3 }), BLUEGREEN, { train: UPRIGHT }),
  prostratenoble: v('Prostrate Blue Noble Fir', NOBLE_FIR, sprawl(3, 6, { rise: 0.18 }), BLUE),
  pesek: v('Pesek Noble Fir', NOBLE_FIR, nest(0.5, 1.5), BLUE),

  // ---- Cedars
  fastigiateatlas: v('Fastigiate Atlas Cedar', ATLAS, column(25, 12, { low: 0.7, top: 1.3, core: 0.3, uneven: 0.26 }), green(0x86a494, { tip: 0xaac4b4, under: 0x98aeb0, stem: 0x70746a })),
  greenwave: v('Green Wave Atlas Cedar', ATLAS, cascade(4, 8), green(0x6e9478, { tip: 0xa0bc98, under: 0x8caa9c, stem: 0x70746a })),
  horstmannatlas: v('Horstmann Atlas Cedar', ATLAS, pyramid(12, 8, { low: 0.2, uneven: 0.26, core: 0.2 }), green(0x8cac9e, { tip: 0xb0ccc0, under: 0x9cb4b4, stem: 0x70746a })),
  silberspitz: v('Silberspitz Atlas Cedar', ATLAS, pyramid(25, 15, { low: 0.2, uneven: 0.3, core: 0.15 }), green(0x6a9078, { tip: 0xe0e0a4, amount: 0.5, under: 0x8caa9c, stem: 0x70746a })),
  goldcascade: v('Gold Cascade Deodar Cedar', DEODAR, cascade(8, 15), green(0xa8b448, { tip: 0xe0dc5c, amount: 0.65, under: 0x98b064, stem: 0x8a8068 })),
  goldcone: v('Gold Cone Deodar Cedar', DEODAR, pyramid(25, 15, { sag: -0.12, lift: -0.12, uneven: 0.34, core: 0.15 }), green(0xaab450, { tip: 0xe2da5c, amount: 0.7, under: 0x8ca878, stem: 0x8a8068 }), { foliage: { hang: 0.4 } }),
  kashmir: v('Kashmir Deodar Cedar', DEODAR, pyramid(25, 15, { sag: -0.1, lift: -0.14, uneven: 0.3, core: 0.2 }), green(0x749a82, { tip: 0xa4c0a0, under: 0x8eaa9c, stem: 0x8a8068 }), { foliage: { hang: 0.4 } }),
  prostratebeauty: v('Prostrate Beauty Deodar Cedar', DEODAR, cascade(5, 10, { droop: 0.25 }), green(0x7ca294, { tip: 0xa8c8b8, under: 0x92b0a8, stem: 0x8a8068 })),
  snowsprite: v('Snow Sprite Deodar Cedar', DEODAR, pyramid(10, 7, { sag: -0.05, lift: -0.05, uneven: 0.34, lump: 0.3 }), green(0x9cb278, { tip: 0xf0eab8, amount: 0.9, under: 0xa4b88c, stem: 0x8a8068 }), { foliage: { hang: 0.4 } }),
  blueangel: v('Blue Angel Lebanon Cedar', ATLAS, weeper(25, 15, { uneven: 0.6, step: 0.34, drop: 1.6, skirt: 0.1, lift: 0.3 }), green(0x88a898, { tip: 0xaec8bc, under: 0x98b0ac, stem: 0x70746a }), { train: UPRIGHT }),
  weepinglebanon: v('Weeping Lebanon Cedar', ATLAS, weeper(25, 15, { uneven: 0.6, step: 0.3, rise: 0.35, skirt: 0.3 }), green(0x668c72, { tip: 0x94b48c, under: 0x86a498, stem: 0x70746a }), { train: ANY }),
  stenocoma: v('Stenocoma Lebanon Cedar', ATLAS, pyramid(25, 15, { low: 0.02, top: 0.3, whorl: 1.3, uneven: 0.3, core: 0 }), green(0x52804c, { tip: 0x94b468, under: 0x78986c, stem: 0x70746a })),

  // ---- False cypresses
  azurea: v('Azurea Lawson Cypress', LAWSON, plume(12, 6), green(0x84a89c, { tip: 0xa8c8bc, under: 0x98b4ae })),
  minimaaurea: v('Minima Aurea Lawson Cypress', LAWSON, billow(3, 2, { lump: 0.25, rise: 0.95, wander: 0.1 }), GOLD, { foliage: { up: 0.65 } }),
  pearlyswirls: v('Pearly Swirls Lawson Cypress', LAWSON, billow(6, 4, { lump: 0.35, rise: 0.6 }), green(0x7a9e58, { tip: 0xe8e8b8, amount: 0.4, edge: 0xe4e6c4, edgeAmount: 1, under: 0x98b088 }), { shoot: { splash: 6 } }),
  snowqueen: v('Snow Queen Lawson Cypress', LAWSON, billow(25, 15, { lump: 0.3, rise: 0.1 }), green(0x84a894, { tip: 0xc8d8cc, edge: 0xe8ece0, edgeAmount: 1, under: 0xb8c8c0 }), { shoot: { splash: 4, arch: 0.6 } }),
  goldenhinoki: v('Golden Hinoki Cypress', LACY_HINOKI, billow(15, 12, { rise: 0.15 }), GOLD),
  butterball: v('Butter Ball Hinoki Cypress', HINOKI, globe(2, 2), GOLD),
  confucius: v('Confucius Hinoki Cypress', LACY_HINOKI, billow(12, 8), GOLD),
  daintydoll: v('Dainty Doll Hinoki Cypress', LACY_HINOKI, globe(3, 4, { lump: 0.5 }), GREEN),
  ellieb: v('Ellie B. Hinoki Cypress', HINOKI, billow(1.5, 1, { lump: 0.4 }), green(0x3e6a2c, { tip: 0x709c48, amount: 0.3, winter: 0x5c682c, under: 0x648a54 })),
  fernspraygold: v('Fernspray Gold Hinoki Cypress', FERN_HINOKI, billow(12, 8, { rise: 0.1, lump: 0.55 }), GOLD),
  filicoidescompacta: v('Fernleaf Hinoki Cypress', FERN_HINOKI, billow(10, 7, { rise: 0.45, lump: 0.5 }), GREEN),
  gemstone: v('Gemstone Hinoki Cypress', HINOKI, billow(2, 1.5, { lump: 0.35 }), DARK),
  gimbornbeauty: v('Gimborn Beauty Hinoki Cypress', LACY_HINOKI, billow(15, 12, { lump: 0.4 }), green(0x6c9478, { tip: 0xa0c0a0, under: 0x8cac98 })),
  goldennymph: v('Golden Nymph Hinoki Cypress', HINOKI, billow(3, 2, { lump: 0.55 }), green(0xb4b43e, { tip: 0xe4dc54, amount: 0.55, winter: 0xb08c34, under: 0x8c9c40, uneven: 0.5 })),
  goldilockshinoki: v('Goldilocks Hinoki Cypress', LACY_HINOKI, billow(20, 15, { lump: 0.3 }), GOLD),
  graciosa: v('Graciosa Hinoki Cypress', LACY_HINOKI, billow(10, 7), FRESH),
  iseligreen: v('Iseli Green Hinoki Cypress', LACY_HINOKI, billow(20, 15, { rise: 0.15 }), DARK),
  justdandy: v('Just Dandy Hinoki Cypress', HINOKI, globe(1.5, 2, { lump: 0.25 }), GREEN),
  kerdalo: v('Kerdalo Hinoki Cypress', FERN_HINOKI, sprawl(4, 8), GOLD),
  kosteri: v('Koster Hinoki Cypress', HINOKI, billow(6, 4), green(0x5a863e, { tip: 0x94b85c, winter: 0x74803c, under: 0x7c9c5c })),
  littlejohn: v('Little John Hinoki Cypress', TWISTED_HINOKI, billow(6, 4, { lump: 0.55 }), green(0x527c34, { tip: 0x90b04c, winter: 0x6c7434, under: 0x6e9050, stem: 0x9a4a30 })),
  mariesii: v('Mariesii Hinoki Cypress', LACY_HINOKI, globe(4, 3, { lump: 0.35 }), green(0x84a464, { tip: 0xeceac8, amount: 0.4, edge: 0xf4f0dc, edgeAmount: 1, under: 0xa4b88c }), { shoot: { splash: 4 } }),
  melody: v('Melody Hinoki Cypress', LACY_HINOKI, billow(6, 4), green(0xbcb840, { tip: 0xe8e05c, amount: 0.55, winter: 0xb4983c, under: 0x94a044 })),
  nanalutea: v('Golden Dwarf Hinoki Cypress', HINOKI, billow(4, 3), GOLD),
  nanahinoki: v('True Dwarf Hinoki Cypress', HINOKI, globe(2, 2, { lump: 0.5 }), DARK),
  reisdwarf: v('Reis Dwarf Hinoki Cypress', TWISTED_HINOKI, sprawl(4, 3, { rise: 0.5, lump: 0.75 }), GREEN),
  spiralis: v('Spiral Hinoki Cypress', HINOKI, arms(4, 3, { arms: 12, girth: 0.2 }), DARK),
  sunlightlace: v('Sunlight Lace Hinoki Cypress', LACY_HINOKI, billow(15, 12, { lump: 0.35, rise: 0.15 }), green(0xbcc04c, { tip: 0xecea74, amount: 0.6, under: 0xa4ac54 })),
  sunnyswirl: v('Sunny Swirl Hinoki Cypress', TWISTED_HINOKI, billow(8, 6, { lump: 0.6 }), green(0xb0b03c, { tip: 0xe0d850, amount: 0.55, under: 0x8c9c40, stem: 0x8a3c28 })),
  thoweil: v('Thoweil Hinoki Cypress', HINOKI, arms(6, 2, { arms: 14, girth: 0.22 }), DARK),
  angelhair: v('Angel Hair False Cypress', THREAD, mop(6, 6), FRESH),
  bluemoon: v('Blue Moon False Cypress', FLUFFY, globe(4, 4, { lump: 0.08 }), BLUE),
  creamball: v('Cream Ball False Cypress', FLUFFY, globe(6, 6, { lump: 0.12 }), green(0xb4bc70, { tip: 0xeee6a4, amount: 0.55, under: 0xa0b070, stem: 0x9a8e58 })),
  cumulus: v('Cumulus False Cypress', FLUFFY, globe(1.5, 1.5, { lump: 0.3 }), BLUEGREEN),
  curlytops: v('Curly Tops False Cypress', FLUFFY, billow(10, 8, { lump: 0.3, rise: 0.5 }), green(0x8cae9e, { tip: 0xc0d6cc, amount: 0.5, under: 0xaac2ba }), { shoot: { splay: 0.5 } }),
  filifera: v('Threadleaf False Cypress', THREAD, mop(12, 12), GREEN),
  goldspangles: v('Gold Spangles False Cypress', THREAD, billow(12, 8, { rise: 0.2 }), GOLD),
  goldenmop: v('Golden Mop False Cypress', THREAD, mop(8, 8), GOLD),
  goldenpincushion: v('Golden Pin Cushion False Cypress', CUSHION, globe(1.5, 1.5, { lump: 0.3 }), GOLD),
  tsukumo: v('Tsukumo False Cypress', CUSHION, globe(1.5, 1.5, { lump: 0.1 }), GREEN),
  heatherbun: v('Heather Bun White Cedar', FLUFFY, globe(8, 8, { lump: 0.1 }), green(0x62906a, { tip: 0x98b88c, winter: 0x7c6270, under: 0x84a48c })),
  toppoint: v('Top Point White Cedar', FLUFFY, plume(6, 2, { lump: 0.3 }), green(0x5e8a66, { tip: 0x94b48c, winter: 0x786470, under: 0x80a08a }), { foliage: { up: 0.65 } }),

  // ---- Junipers
  berkshiresparkler: v('Berkshire Sparkler Juniper', PRICKLY, carpet(2, 6, { tip: 0.36 }), green(0x4e7c4c, { winter: 0x746068, edge: 0xc4d4d0, edgeAmount: 0.9, under: 0xa4b8b4 })),
  daubsfrosted: v("Daub's Frosted Juniper", PLUMES, sprawl(2, 8), green(0x76987c, { tip: 0xe0d85c, amount: 0.75, under: 0x8caa8c, uneven: 0.5 })),
  shimpaku: v('Shimpaku Juniper', PLUMES, sprawl(3, 6, { rise: 0.5 }), GREEN),
  hollywood: v('Hollywood Juniper', PLUMES, arms(20, 15, { arms: 11, girth: 1.5, bend: 0.6, to: [.25, .9], lean: 0.15, jag: 0.6 }), green(0x447432, { tip: 0x84a84c, amount: 0.3, under: 0x648a50 })),
  trautman: v('Trautman Juniper', PLUMES, plume(15, 4, { lump: 0.18 }), green(0x7a9a84, { under: 0x90aa9c })),
  greencarpet: v('Green Carpet Juniper', PRICKLY, carpet(0.5, 6), FRESH),
  miniature: v('Miniature Juniper', PRICKLY, plume(3, 1.5, { lump: 0.1 }), BLUEGREEN, { foliage: { up: 0.65 } }),
  allgold: v('All Gold Shore Juniper', PRICKLY, carpet(1, 8), green(0xc4bc3c, { tip: 0xece050, amount: 0.5, winter: 0xb89c44, under: 0xa4a844 })),
  silvermist: v('Silver Mist Shore Juniper', PRICKLY, carpet(2, 10), green(0x80a494, { tip: 0xb0c8bc, edge: 0xd0dcd8, edgeAmount: 1, under: 0xa8c0ba })),
  glomerata: v('Glomerata Juniper', PLUMES, carpet(1, 3, { rise: 0.3 }), green(0x628f4c, { winter: 0x7a646e, under: 0x7e9c64 }), { shoot: { length: 4.5 } }),
  limeglow: v('Limeglow Juniper', PLUMES, sprawl(2, 4, { rise: 0.4 }), green(0xa8b83c, { tip: 0xdce04c, amount: 0.5, winter: 0xa88450, under: 0x94a848 })),
  motherlode: v('Mother Lode Juniper', PLUMES, carpet(0.5, 4), green(0xc0b83c, { tip: 0xe8dc48, amount: 0.5, winter: 0xa47848, under: 0xa4a844 })),
  pancake: v('Pancake Juniper', PLUMES, carpet(0.5, 4), green(0x86a890, { winter: 0x84828e, under: 0x98b2a8 }), { shoot: { length: 4.5 } }),
  bluetears: v('Blue Tears Juniper', PLUMES, curtains(25, 15), green(0x9cb69c, { tip: 0xbcd0bc, amount: 0.3, under: 0xa8beac }), { train: UPRIGHT }),
  woodward: v('Woodward Juniper', PLUMES, plume(20, 3, { lump: 0.12 }), green(0x5e8a64, { winter: 0x789080, under: 0x7c9c84 })),
  bluecarpet: v('Blue Carpet Juniper', PRICKLY, carpet(3, 12, { coreTop: 0.5 }), green(0x84a8a0, { tip: 0xacc8c0, under: 0x9cb8b2 })),
  holger: v('Holger Juniper', PRICKLY, sprawl(4, 8), green(0x7ca48c, { tip: 0xe4e488, amount: 0.55, stem: 0x8c9468, under: 0x9ab4a8 })),
  goldenjoy: v('Golden Joy Juniper', PLUMES, sprawl(3, 6), GOLD),
  seagreen: v('Sea Green Juniper', PLUMES, sprawl(6, 12, { rise: 0.35 }), green(0x4e7e3c, { tip: 0x98bc54, amount: 0.45, under: 0x6e9454 })),
  starpower: v('Star Power Juniper', PRICKLY, plume(20, 10), BLUEGREEN),

  // ---- Spruces
  acrocona: v('Acrocona Norway Spruce', NORWAY, pyramid(12, 8, { uneven: 0.34, lump: 0.3, sag: 0, lift: 0.02 }), GREEN, { cones: RED_CONES }),
  blaze: v('Blaze Norway Spruce', TINY_NORWAY, pyramid(8, 6, { low: 0.15, top: 0.8 }), flush(0x4c7834, 0xc43c38, 100, { under: 0x6a8e50 })),
  tolleymore: v('Tolleymore Norway Spruce', TINY_NORWAY, pyramid(12, 8, { uneven: 0.12, core: 0.6 }), GREEN),
  cobra: v('Cobra Norway Spruce', NORWAY, weeper(8, 8, { uneven: 0.85, step: 0.2, drop: 3, skirt: 1.1, sway: 0.07, nod: 2 }), DARK, { train: ANY }),
  elegans: v('Elegans Nest Spruce', TINY_NORWAY, nest(2, 4), GREEN),
  fatcat: v('Fat Cat Norway Spruce', TINY_NORWAY, globe(4, 4, { lump: 0.06, core: 0.66 }), DARK),
  formanek: v('Formanek Norway Spruce', NORWAY, sprawl(4, 8, { rise: 0, droop: 0.4, arch: 0.25, lump: 0.45 }), FRESH),
  frohburg: v('Frohburg Norway Spruce', NORWAY, weeper(12, 6, { drop: 2.6, skirt: 0.9, uneven: 0.35, nod: 0.7 }), GREEN, { train: ANY }),
  parsonsii: v('Parsonsii Norway Spruce', NORWAY, globe(10, 8, { lump: 0.35 }), GREEN),
  hildburghausen: v('Hildburghausen Norway Spruce', TINY_NORWAY, globe(3, 2, { lump: 0.12 }), DARK),
  hillsideupright: v('Hillside Upright Norway Spruce', NORWAY, column(12, 6, { uneven: 0.45, lump: 0.45, low: 0.2, core: 0.3 }), DARK),
  lanhamsbeehive: v("Lanham's Beehive Norway Spruce", NORWAY, globe(3, 4, { lump: 0.18 }), DARK),
  littlegem: v('Little Gem Norway Spruce', TINY_NORWAY, nest(1, 2, { lump: 0.08 }), GREEN),
  mucronata: v('Mucronata Norway Spruce', NORWAY, globe(6, 4, { lump: 0.3, rise: 0.5 }), DARK),
  pumilanorway: v('Pumila Norway Spruce', TINY_NORWAY, globe(4, 4, { lump: 0.1 }), DARK),
  rel: v('R.E.L. Norway Spruce', NORWAY, gnarled(1.5, 1.5, { whorl: 0.3, lump: 0.5 }), DARK),
  ripplebrook: v('Ripplebrook Norway Spruce', TINY_NORWAY, sprawl(1.5, 3, { droop: 0.3, rise: 0 }), FRESH),
  rubraspicata: v('Rubra Spicata Norway Spruce', NORWAY, pyramid(25, 15, { uneven: 0.3, core: 0.25 }), flush(0x4e7838, 0xb02c38, 80, { under: 0x6a8e50 })),
  sherwoodcompact: v('Sherwood Compact Norway Spruce', NORWAY, pyramid(15, 8, { low: 0.35, top: 1 }), GREEN),
  skyhigh: v('Skyhigh Norway Spruce', TINY_NORWAY, globe(2, 2, { lump: 0.1 }), green(0x527c36, { tip: 0x9a7448, amount: 0.35, under: 0x6a8e50 })),
  limey: v('The Limey Norway Spruce', NORWAY, pyramid(15, 12, { uneven: 0.26, core: 0.3 }), green(0x98b040, { tip: 0xe4e858, amount: 0.9, under: 0x6e9448, uneven: 0.5 })),
  tompa: v('Tompa Norway Spruce', TINY_NORWAY, cone(3, 2), FRESH),
  willszwerg: v("Will's Zwerg Norway Spruce", NORWAY, column(12, 6, { uneven: 0.3, lump: 0.3 }), FRESH),
  howellsdwarf: v("Howell's Dwarf Alcock Spruce", SERBIAN, sprawl(6, 12, { rise: 0.2 }), green(0x6c9450, { tip: 0xb4c45c, edge: 0xb4ccd0, edgeAmount: 0.6, under: 0xa4bec0 }), { cones: { ...RED_CONES, amount: 0.12 } }),
  jasper: v('Jasper Engelmann Spruce', WHITE, globe(3, 2, { lump: 0.14 }), green(0x7ea090, { tip: 0xa8c4b4, under: 0x94b0a8 })),
  bigberta: v('Big Berta White Spruce', WHITE, pyramid(12, 6, { low: 0.15, core: 0.6, uneven: 0.12 }), FRESH),
  blueplanet: v('Blue Planet White Spruce', ALBERTA, globe(1, 1, { lump: 0.06 }), BLUEGREEN, { shoot: { length: 1.7, needle: 0.28 } }),
  blueteardrop: v('Blue Teardrop White Spruce', ALBERTA, cone(10, 8, { lump: 0.2 }), green(0x86a698, { tip: 0xaec8bc, under: 0x94aeaa }), { cones: spruceCones(1.4, 0.03) }),
  albertaspiral: v('Spiral Dwarf Alberta Spruce', ALBERTA, cone(5, 2, { spiral: 3, core: 0.12, tip: 0.17 }), green(0x5c8c3e, { tip: 0xa0cc58, amount: 0.6, under: 0x7aa05c })),
  humptydumpty: v('Humpty Dumpty White Spruce', ALBERTA, cone(3, 2, { lump: 0.05 }), FRESH),
  jeansdilly: v("Jean's Dilly White Spruce", ALBERTA, cone(3, 1, { lump: 0.04 }), GREEN),
  littledipper: v('Little Dipper White Spruce', WHITE, cone(6, 4, { lump: 0.14 }), green(0x78987a, { tip: 0xa4c49c, under: 0x90aa98 })),
  northstar: v('North Star White Spruce', WHITE, pyramid(12, 6, { core: 0.56, uneven: 0.14 }), GREEN),
  rainbowsend: v("Rainbow's End White Spruce", ALBERTA, cone(6, 2, { lump: 0.05 }), { ...green(0x6a9844, { under: 0x86a860 }), tip: { color: 0xf0ea60, amount: 0.75, from: 50, day: [95, 150] } }),
  sandersblue: v('Sanders Blue White Spruce', ALBERTA, cone(6, 3, { lump: 0.05 }), green(0x82a494, { tip: 0xa4c070, amount: 0.3, under: 0x94aea8, uneven: 0.6 })),
  springsunshine: v('Spring Sunshine White Spruce', WHITE, pyramid(12, 8, { low: 0.1 }), flush(0x6c9474, 0xf0e650, 110, { under: 0x84a494 })),
  yukonblue: v('Yukon Blue White Spruce', WHITE, pyramid(12, 8, { core: 0.52 }), green(0x86a898, { tip: 0xaac6b8, under: 0x94aea8, stem: 0xa07a50 })),
  monttremblant: v('Mont Tremblant Black Spruce', WHITE, weeper(15, 8, { uneven: 0.6, sway: 0.06, drop: 2.4, skirt: 0.5 }), green(0x64886e, { tip: 0x94b48c, under: 0x809c8c }), { train: ANY }),
  arctos: v('Arctos Siberian Spruce', WHITE, pyramid(20, 10, { uneven: 0.24 }), green(0x789c88, { tip: 0xa4c4b0, under: 0x8eaaa0 })),
  deruyter: v('De Ruyter Serbian Spruce', SERBIAN, pyramid(10, 8, { uneven: 0.34, lump: 0.3 }), green(0x648c74, { tip: 0x98b894, edge: 0xa8c4c8, edgeAmount: 1, under: 0x9cb6b4, uneven: 0.6 })),
  gotelliweeping: v('Gotelli Weeping Serbian Spruce', SERBIAN, pyramid(25, 15, { sag: -0.3, lift: -0.05, low: -0.35, top: 0.3, uneven: 0.24 }), TWO_TONE, { foliage: { hang: 0.4 } }),
  kamenz: v('Kamenz Serbian Spruce', SERBIAN, sprawl(2, 4, { rise: 0.18, lump: 0.35 }), TWO_TONE),
  pevetijn: v('Peve Tijn Serbian Spruce', SERBIAN, globe(6, 4, { lump: 0.16 }), green(0xa4b04c, { tip: 0xdce070, amount: 0.6, edge: 0xc4d4c4, edgeAmount: 0.9, under: 0xb0c0a8 })),
  pimoko: v('Pimoko Serbian Spruce', SERBIAN, globe(3, 3, { lump: 0.22 }), green(0x507c58, { tip: 0x8cb07c, edge: 0xb4ccc8, edgeAmount: 1, under: 0x9cb8b4 })),
  silberblue: v('Silberblue Serbian Spruce', SERBIAN, pyramid(25, 15, { low: 0.1, lift: 0.24 }), green(0x648e7c, { tip: 0x94b49c, edge: 0xb8d0d0, edgeAmount: 1, under: 0xa4c0c0 }), { cones: spruceCones(2, 0.06) }),
  aureospicata: v('Aureospicata Oriental Spruce', ORIENTAL, pyramid(25, 15, { sag: -0.02 }), flush(0x447434, 0xf0e858, 100, { under: 0x5c8450 }), { cones: spruceCones(2.8, 0.05) }),
  firefly: v('Firefly Oriental Spruce', ORIENTAL, pyramid(6, 4), green(0xb0b040, { tip: 0xeae454, amount: 0.75, under: 0x6c8c44, uneven: 0.5 })),
  gowdy: v('Gowdy Oriental Spruce', ORIENTAL, pyramid(25, 15, { sag: -0.04, lift: 0.2, uneven: 0.24 }), DARK),
  mountvernon: v('Mount Vernon Oriental Spruce', ORIENTAL, globe(2, 2, { lump: 0.14 }), DARK),
  mrshadow: v('Mr. Shadow Oriental Spruce', ORIENTAL, globe(3, 3, { lump: 0.28, rise: 0.5 }), DARK),
  shadowsbroom: v("Shadow's Broom Oriental Spruce", ORIENTAL, globe(6, 4, { lump: 0.3, rise: 0.5 }), DARK),
  skylands: v('Skylands Oriental Spruce', ORIENTAL, pyramid(25, 15, { core: 0.3 }), green(0xb4b03c, { tip: 0xf0e650, amount: 0.75, under: 0x5e8040, uneven: 0.6 }), { cones: spruceCones(2.8, 0.04) }),
  tidytimm: v('Tidy Timm Oriental Spruce', ORIENTAL, globe(4, 4, { lump: 0.14 }), DARK),
  tomthumb: v('Tom Thumb Oriental Spruce', ORIENTAL, nest(1, 1.5), green(0xb8b43c, { tip: 0xece458, amount: 0.6, under: 0x94a040 })),
  tigertail: v('Tigertail Spruce', COLORADO, pyramid(25, 15, { sag: -0.04, uneven: 0.28, core: 0.25 }), green(0x5c8840, { tip: 0xa0c058, under: 0x7a9c58, stem: 0xc08a50 }), { cones: spruceCones(4, 0.06) }),
  avatar: v('Avatar Blue Spruce', COLORADO, pyramid(20, 15, { uneven: 0.16, core: 0.38 }), BLUE),
  bonnyblue: v('Bonny Blue Spruce', SHORT_COLORADO, pyramid(20, 15, { low: 0.06 }), BLUE),
  christina: v('Christina Blue Spruce', COLORADO, globe(6, 6, { lump: 0.14, rise: 0.2 }), BLUEGREEN),
  dejablue: v('Déjà Blue Spruce', COLORADO, pyramid(15, 8, { core: 0.52 }), SILVER),
  hermannnaue: v('Hermann Naue Blue Spruce', SHORT_COLORADO, globe(4, 4, { lump: 0.2 }), green(0x7ea090, { tip: 0xa4c4b0, under: 0x90aca4 }), { cones: { amount: 0.8, size: 1.6, young: { color: [0xc85878, 0xd87890], day: [5, 60] }, ripe: [0xa07a50, 0x8a6644] } }),
  iselifastigiate: v('Iseli Fastigiate Blue Spruce', COLORADO, column(15, 4, { core: 0.56, low: 0.7 }), BLUE),
  lundebysdwarf: v("Lundeby's Dwarf Blue Spruce", COLORADO, nest(2, 3), BLUE),
  millbrook: v('Millbrook Blue Spruce', SHORT_COLORADO, sprawl(3, 6, { droop: 0.35, rise: 0 }), BLUE),
  monty: v('Monty Blue Spruce', COLORADO, pyramid(8, 6, { core: 0.6, uneven: 0.14 }), SILVER),
  morgensonspire: v('Morgenson Spire Blue Spruce', SHORT_COLORADO, pyramid(25, 12, { low: 0.15, top: 0.9 }), BLUE),
  mrscesarini: v('Mrs. Cesarini Blue Spruce', SHORT_COLORADO, nest(3, 4), FRESH),
  niemetz: v('Niemetz Blue Spruce', COLORADO, pyramid(10, 8, { uneven: 0.3, lump: 0.25 }), flush(0x84a698, 0xf4f0b8, 100, { under: 0x90aeaa })),
  weepingblue: v('Weeping Blue Spruce', COLORADO, weeper(12, 8, { skirt: 0.9, uneven: 0.6 }), BLUE, { train: ANY }),
  procumbensblue: v('Procumbens Blue Spruce', COLORADO, carpet(2, 10, { tip: 0.42, lump: 0.45, coreTop: 0.45 }), BLUE),
  roundabout: v('Roundabout Blue Spruce', SHORT_COLORADO, globe(3, 2, { lump: 0.05 }), FRESH),
  rubyteardrops: v('Ruby Teardrops Blue Spruce', SHORT_COLORADO, nest(2, 3, { lump: 0.3 }), BLUE, { cones: { amount: 0.55, size: 1.4, young: { color: [0xb01c40, 0xc83050], day: [5, 75] }, ripe: [0x9a6a3c, 0x7a5030] } }),
  waldbrunn: v('Waldbrunn Blue Spruce', SHORT_COLORADO, nest(1.5, 3, { lump: 0.18 }), green(0x7c9e8c, { tip: 0xa4c0ac, under: 0x90aca0 })),
  ali: v('Ali Hybrid Spruce', WHITE, pyramid(20, 15, { core: 0.5 }), DARK),
  lakestreetsteeple: v('Lake Street Steeple Red Spruce', WHITE, weeper(20, 4, { reach: 0.9, uneven: 0.3, drop: 1, skirt: 0.25, fall: 1.1, spike: 0.9 }), DARK, { train: UPRIGHT }),
  pevewiesje: v('Peve Wiesje Sitka Spruce', SITKA, globe(2, 2, { lump: 0.1 }), green(0x64907c, { tip: 0xa0c088, edge: 0xb0ccd0, edgeAmount: 1, under: 0xa0bcbc })),
  silberzwerg: v('Silberzwerg Sitka Spruce', SITKA, globe(8, 6, { lump: 0.24 }), green(0x6c9488, { tip: 0xa4c4a4, edge: 0xc0d8d8, edgeAmount: 1, under: 0xacc6c8 })),
  troemner: v('Troemner Hybrid Spruce', COLORADO, pyramid(25, 15, { uneven: 0.26, sag: -0.02 }), BLUEGREEN),

  // ---- Pines
  aoi: v('Aoi Japanese White Pine', CURVED, gnarled(15, 8, { per: 7, whorl: 0.55, lump: 0.3 }), BLUE_PINE, { cones: PINE_CONES }),
  horstmannbristlecone: v('Horstmann Bristlecone Pine', FOXTAIL, column(4, 3, { core: 0.3, low: 0.12 }), TEAL_PINE),
  aljohnson: v('Al Johnson Jack Pine', SHORE, gnarled(10, 8, { uneven: 0.45, whorl: 0.5 }), GREEN_PINE),
  unclefogy: v('Uncle Fogy Jack Pine', SHORE, weeper(12, 8, { uneven: 0.85, sway: 0.15, drop: 3, step: 0.26, skirt: 0.5, rise: 0.4 }), GREEN_PINE, { train: ANY }),
  rowearboretum: v('Rowe Arboretum Lacebark Pine', BOSNIAN, pyramid(20, 15, { core: 0.45, uneven: 0.2 }), GREEN_PINE),
  algonquinpillar: v('Algonquin Pillar Swiss Stone Pine', STONE, column(20, 10, { low: 0.2, top: 1.1 }), TEAL_PINE),
  silversheen: v('Silver Sheen Swiss Stone Pine', STONE, pyramid(20, 15, { low: 0.2, core: 0.35 }), green(0x6a9280, { tip: 0xa0bca0, amount: 0.25, under: 0xa0bcb4 })),
  westerstede: v('Westerstede Swiss Stone Pine', STONE, pyramid(12, 8, { low: 0.25, core: 0.5 }), TEAL_PINE),
  spaansdwarf: v("Spaan's Dwarf Lodgepole Pine", SHORE, globe(4, 3, { lump: 0.55, rise: 0.5 }), DARK_PINE),
  taylorssunburst: v("Taylor's Sunburst Lodgepole Pine", SHORE, pyramid(12, 8, { low: 0.2, uneven: 0.26, core: 0.35 }), flush(0x648c3c, 0xf0dc48, 105, { under: 0x7c9a50 })),
  burkesred: v("Burke's Red Japanese Red Pine", RED_PINE, pyramid(20, 15, { low: 0.2, uneven: 0.32, core: 0.2 }), green(0x749440, { edge: 0xe8dc70, edgeAmount: 1, under: 0x94a85c }), { shoot: { bands: 0.5 } }),
  edsalwood: v('Edsal Wood Japanese Red Pine', TINY_RED, nest(1.5, 3, { lump: 0.08 }), FRESH),
  globosared: v('Globe Japanese Red Pine', RED_PINE, globe(6, 6, { lump: 0.08, rise: 0.8, trunk: 0.3 }), GREEN_PINE),
  goldenghost: v('Golden Ghost Japanese Red Pine', RED_PINE, pyramid(20, 15, { low: 0.15, uneven: 0.3, core: 0.25 }), green(0x84a044, { edge: 0xe4dc78, edgeAmount: 0.95, under: 0x9cac60 }), { shoot: { bands: 0.4 } }),
  lowglow: v('Low Glow Japanese Red Pine', RED_PINE, nest(4, 6, { lump: 0.1 }), FRESH, { shoot: { needle: 2.6 } }),
  cheyenne: v('Cheyenne Limber Pine', LIMBER, pyramid(15, 10, { low: 0.2, core: 0.45 }), TEAL_PINE),
  extrablue: v('Extra Blue Limber Pine', LIMBER, pyramid(25, 15, { low: 0.2, uneven: 0.3, core: 0.2 }), BLUE_PINE, { cones: { ...PINE_CONES, size: 4.5 } }),
  banderica: v('Banderica Bosnian Pine', BOSNIAN, cone(4, 3, { lump: 0.2 }), DARK_PINE),
  emeraldarrow: v('Emerald Arrow Bosnian Pine', BOSNIAN, pyramid(15, 8, { low: 0.6, top: 1.2, core: 0.45 }), DARK_PINE),
  indigoeyes: v('Indigo Eyes Bosnian Pine', BOSNIAN, pyramid(10, 8, { low: 0.3, uneven: 0.32, core: 0.35 }), DARK_PINE, { cones: { amount: 0.5, size: 3, young: { color: [0x3c4890, 0x50549a], day: [30, 150] }, ripe: [0x9a7850, 0x8a6840] } }),
  irishbell: v('Irish Bell Bosnian Pine', BOSNIAN, cone(8, 6, { lump: 0.24, shell: 1.5 }), GREEN_PINE),
  malink: v('Malink Bosnian Pine', BOSNIAN, pyramid(12, 8, { core: 0.58, uneven: 0.12 }), DARK_PINE),
  minttruffle: v('Mint Truffle Bosnian Pine', BOSNIAN, pyramid(12, 8, { low: 0.25, core: 0.6, uneven: 0.14 }), GREEN_PINE, { shoot: { needle: 2.3 } }),
  smidtii: v('Smidtii Bosnian Pine', TINY_BOSNIAN, globe(1.5, 1.5, { lump: 0.1 }), GREEN_PINE),
  joppi: v('Joppi Jeffrey Pine', PONDEROSA, globe(12, 12, { lump: 0.16, rise: 0.45 }), TEAL_PINE),
  blueball: v('Blue Ball Korean Pine', SOFT, globe(3, 3, { lump: 0.28 }), BLUE_PINE),
  silveray: v('Silveray Korean Pine', STONE, pyramid(20, 10, { low: 0.4, top: 1, core: 0.35 }), green(0x7c9c8c, { tip: 0xa8c0a8, amount: 0.25, under: 0xb0c8c0 })),
  formalform: v('Formal Form Bristlecone Pine', FOXTAIL, column(10, 6, { low: 0.2, uneven: 0.16 }), TEAL_PINE),
  joesbess: v("Joe's Bess Bristlecone Pine", FOXTAIL, cone(6, 4, { lump: 0.14, rise: 0.75 }), TEAL_PINE),
  sherwoodcompacta: v('Sherwood Compacta Bristlecone Pine', FOXTAIL, cone(3, 2, { lump: 0.06 }), GREEN_PINE),
  bigtuna: v('Big Tuna Mugo Pine', MUGO, globe(10, 6, { lump: 0.16, rise: 0.8, trunk: 0.3 }), DARK_PINE),
  fin: v('Fin Mugo Pine', MUGO, column(3, 2, { uneven: 0.3, lump: 0.3, low: 0.1, core: 0.3 }), GREEN_PINE),
  jakobsen: v('Jakobsen Mugo Pine', MUGO, sprawl(4, 6, { rise: 0.3, lump: 0.7, droop: 0, tip: 0.45 }), DARK_PINE),
  kalous: v('Kalous Mugo Pine', MUGO, globe(2, 2, { lump: 0.4, rise: 0.6 }), FRESH),
  lacabana: v('La Cabana Mugo Pine', MUGO, pyramid(15, 12, { low: 0.3, top: 1, core: 0.55, uneven: 0.18 }), DARK_PINE),
  laarheide: v('Laarheide Mugo Pine', MUGO, nest(3, 4), winterGold(0x608838, 0xe0bc24)),
  minimakalous: v('Minima Kalous Mugo Pine', TINY_MUGO, globe(3, 3, { lump: 0.1 }), DARK_PINE),
  jezek: v('Jezek Mugo Pine', TINY_MUGO, globe(2, 2, { lump: 0.05 }), DARK_PINE),
  paradekissen: v('Paradekissen Mugo Pine', TINY_MUGO, nest(2, 6, { lump: 0.08, tip: 0.24 }), DARK_PINE),
  wintersonne: v('Wintersonne Mugo Pine', MUGO, globe(6, 4, { lump: 0.2 }), winterGold(0x5e8638, 0xecc820)),
  woodspillar: v("Wood's Pillar Mugo Pine", TINY_MUGO, cone(3, 2, { lump: 0.1, rise: 0.7 }), DARK_PINE),
  helga: v('Helga Austrian Pine', AUSTRIAN, globe(8, 8, { lump: 0.24 }), GREEN_PINE, { shoot: { length: 8, count: 110 } }),
  komet: v('Komet Austrian Pine', AUSTRIAN, column(15, 4, { low: 1.1, top: 1.9, uneven: 0.16 }), DARK_PINE),
  bergman: v('Bergman Japanese White Pine', CURVED, globe(10, 8, { lump: 0.34, rise: 0.4 }), TEAL_PINE, { cones: { amount: 0.2, size: 1.1, young: { color: [0xb83850, 0xc85060], day: [15, 55] }, ripe: [0x8a6a4a, 0x7a5a3a] } }),
  blauerengel: v('Blue Angel Japanese White Pine', CURVED, pyramid(12, 8, { low: 0.2, uneven: 0.32, core: 0.35 }), green(0x8cb0a8, { tip: 0xb4d0c8, amount: 0.3, under: 0xa4c0bc })),
  catherineelizabeth: v('Catherine Elizabeth Japanese White Pine', TINY_CURVED, globe(2, 2, { lump: 0.28 }), green(0x80a48c, { tip: 0xaac8a4, amount: 0.3, under: 0x98b4a8 })),
  chibikko: v('Chibikko Japanese White Pine', TINY_CURVED, nest(1.5, 2, { lump: 0.35 }), TEAL_PINE),
  fukuzumi: v('Fukuzumi Japanese White Pine', CURVED, sprawl(6, 12, { rise: 0.3, lump: 0.8, droop: 0, tip: 0.5 }), TEAL_PINE),
  glaucabrevifolia: v('Glauca Brevifolia Japanese White Pine', TINY_CURVED, gnarled(20, 15, { per: 7 }), BLUE_PINE, { cones: { ...PINE_CONES, amount: 0.25 } }),
  goldilockspine: v('Goldilocks Japanese White Pine', CURVED, pyramid(8, 6, { uneven: 0.34, lump: 0.3, core: 0.35 }), green(0xa4ac44, { tip: 0xe0d458, amount: 0.5, under: 0xa4b88c, uneven: 0.5 })),
  kinpo: v('Kinpo Japanese White Pine', TINY_CURVED, globe(3, 2, { lump: 0.45, rise: 0.45 }), TEAL_PINE, { cones: PINE_CONES }),
  koru: v('Koru Japanese White Pine', CURVED, pyramid(10, 8, { uneven: 0.36, lump: 0.3, core: 0.25 }), BLUE_PINE, { cones: { ...PINE_CONES, amount: 0.15 } }),
  ogonjanome: v('Ogon Janome Japanese White Pine', CURVED, pyramid(10, 8, { uneven: 0.34, lump: 0.3, core: 0.25 }), green(0x86a050, { edge: 0xf0e48c, edgeAmount: 1, under: 0xa4b478 }), { shoot: { bands: 0.5 } }),
  tanimanoyuki: v('Tanima no Yuki Japanese White Pine', TINY_CURVED, globe(3, 2, { lump: 0.3 }), green(0x88a860, { tip: 0xf0dcbc, amount: 0.3, edge: 0xf4f0dc, edgeAmount: 1, under: 0xb0c0a0 }), { shoot: { bands: 0.45 } }),
  zigzag: v('Zigzag Japanese White Pine', CURVED, gnarled(15, 8, { per: 7, whorl: 0.6, sway: 0.16, low: 0.5, top: 1.2 }), GREEN_PINE),
  pacificblue: v('Pacific Blue Macedonian Pine', LIMBER, pyramid(20, 15, { low: 0.15, core: 0.52, uneven: 0.16 }), BLUE_PINE),
  bluedwarf: v('Blue Dwarf Siberian Pine', CURVED, nest(3, 6, { lump: 0.4 }), BLUE_PINE, { cones: { amount: 0.5, size: 1.6, young: { color: [0xb02840, 0xc44058], day: [15, 55] }, ripe: [0x8a6a4a, 0x7a5a3a] } }),
  morel: v('Morel Red Pine', RED_PINE, globe(10, 10, { lump: 0.2, rise: 0.6 }), FRESH, { shoot: { needle: 4.2 } }),
  lomalinda: v('Loma Linda Southwestern White Pine', LIMBER, cone(6, 4, { lump: 0.24 }), TEAL_PINE, { shoot: { needle: 1.6 } }),
  angelfalls: v('Angel Falls White Pine', SOFT, weeper(12, 8, { drop: 2.8, skirt: 0.9, uneven: 0.5, step: 0.2 }), GREEN_PINE, { train: ANY }),
  blueshag: v('Blue Shag White Pine', SOFT, globe(6, 6, { lump: 0.16 }), BLUE_PINE),
  cortlandrose: v('Cortland Rose White Pine', CURVED, globe(2, 1.5, { lump: 0.35, rise: 0.5 }), TEAL_PINE),
  groundhugger: v('Ground Hugger White Pine', SOFT, sprawl(3, 6), TEAL_PINE, { cones: { ...PINE_CONES, size: 4.5, amount: 0.08 } }),
  louie: v('Louie White Pine', SOFT, pyramid(20, 15, { low: 0.2, core: 0.4 }), green(0xb8b03c, { tip: 0xe4d84c, amount: 0.35, under: 0x98a448, uneven: 0.5 })),
  macopin: v('Macopin White Pine', SOFT, gnarled(10, 8, { uneven: 0.34, per: 7 }), TEAL_PINE, { cones: { ...PINE_CONES, size: 4.5, amount: 0.3 } }),
  minitwists: v('Mini Twists White Pine', SOFT, globe(6, 4, { lump: 0.25, rise: 0.55 }), TEAL_PINE, { shoot: { needle: 2.2, bend: 0.95 } }),
  niagarafalls: v('Niagara Falls White Pine', SOFT, mop(6, 10, { lump: 0.4, droop: 0.55 }), TEAL_PINE),
  sarahrachel: v('Sarah Rachel White Pine', SOFT, cone(10, 8, { lump: 0.16 }), FRESH),
  albynprostrata: v('Albyn Prostrata Scotch Pine', SCOTS, carpet(2, 10, { tip: 0.45, coreTop: 0.6 }), TEAL_PINE, { shoot: { needle: 1.7 } }),
  beuvronensis: v('Beuvronensis Scotch Pine', SCOTS, globe(10, 10, { lump: 0.16, rise: 0.45 }), GREEN_PINE),
  bonna: v('Bonna Scotch Pine', SCOTS, gnarled(25, 15, { per: 6, whorl: 1.2, low: 0.1, uneven: 0.4 }), BLUE_PINE),
  glaucananascots: v('Glauca Nana Scotch Pine', SCOTS, globe(10, 10, { lump: 0.16 }), BLUE_PINE),
  hillsidecreeper: v('Hillside Creeper Scotch Pine', SCOTS, carpet(2, 10, { tip: 0.45, lump: 0.4, coreTop: 0.6 }), green(0x5c8a54, { winter: 0x86a04c, under: 0x7c9c70 }), { shoot: { needle: 1.7 } }),
  pumilascots: v('Pumila Scotch Pine', SCOTS, globe(12, 8, { lump: 0.2, rise: 0.55 }), BLUE_PINE),
  trollguld: v('Trollguld Scotch Pine', SCOTS, nest(6, 9, { lump: 0.3 }), green(0xb8b038, { tip: 0xe8d848, amount: 0.5, winter: 0xd4b82c, under: 0x98a040, uneven: 0.5 })),
  hakuho: v('Hakuho Japanese Black Pine', BLACK_PINE, gnarled(12, 8, { uneven: 0.5 }), GREEN_PINE),
  zebrina: v('Zebrina Himalayan Pine', HIMALAYAN, pyramid(25, 15, { low: 0.15, uneven: 0.34, core: 0.1 }), green(0x8ca460, { edge: 0xece090, edgeAmount: 1, under: 0xa8b87c }), { shoot: { bands: 0.4 }, foliage: {gap: 0.55} }),
  orbit: v('Orbit White Pine', SOFT, globe(4, 3, { lump: 0.14 }), BLUE_PINE, { shoot: { needle: 2.4 } }),
  wiethorst: v('Wiethorst White Pine', SOFT, pyramid(20, 15, { low: 0.15, uneven: 0.32, core: 0.15 }), TEAL_PINE, { shoot: { needle: 4 }, cones: { ...PINE_CONES, size: 4.5, amount: 0.12 } }),
};

/** Conifers Iseli grows that were already here. */
export const ISELI_ALSO = [
  'piccolo', 'icebreaker', 'weepingatlas', 'blueatlas', 'saguaro', 'bluealaska', 'jubilee', 'pendula', 'chirimen',
  'nanagracilis', 'verdoni', 'boulevard', 'japanesegarden', 'bluestar', 'taylor', 'cupressina', 'golddrift', 'motala',
  'birdsnest', 'weepingnorway', 'pusch', 'royalsplendor', 'bushslace', 'alberta', 'macsgold', 'weepingwhite', 'dwarfserbian',
  'bruns', 'fatalbert', 'globosa', 'hoopsii', 'montgomery', 'sesterdwarf', 'theblues', 'papoose', 'prairiestatesman',
  'chiefjoseph', 'vanderwolf', 'compactgem', 'columnarmugo', 'tannenbaum', 'greentower', 'ponderosa', 'columnarwhite', 'seaurchin',
  'stowepillar', 'thunderhead',
];
