/*
 * Japanese and Korean-hybrid maples, one entry per variety.
 *
 * Every variety is the same four shared parts with its own settings:
 *
 *   frame   – how the branches are built (growBroadleaf in grow.js)
 *     kind    'upright': a low fork into rising limbs that carry layered pads
 *     fork    where the trunk divides, share of the tree's height
 *     limbs   main limbs;  spread: how far out they reach (share of crown radius)
 *     layers  tiers of foliage up the crown;  gap: open air between tiers, 0–1
 *     pad     width of one foliage pad, share of crown radius
 *     flat    how level the twigs lie, 0–1;  wander: how sinuous the limbs are
 *     kind    'cascade': limbs whose branches arch over and hang in tiers
 *     limbs, spread, layers, wander as above;  arches: branches per tier
 *     rise    how far a branch lifts before it turns over;  hang: how far it falls (both shares of height);  slope: 0 square shoulder → 1 tent
 *     fan     length of side branchlets, share of crown radius;  weep: how strongly shoots droop
 *     irregular  0 even mound → 1 lopsided and windswept
 *   leaf    – one adjustable blade (mapleLeaf.js), sizes in inches
 *     lobes, sinus (depth of the cuts), w (lobe width), peak (where a lobe is
 *     widest), cut/cutDepth (side cuts: fern leaf, laceleaf), teeth, reach (how
 *     far round the outer lobes sit), even (lobes of similar length), mid
 *     (middle-lobe length), length, petiole
 *   foliage – how leaves sit: pairs per spray, hang (droop), loose (scatter),
 *     twiggy (fineness of branching), fill (leafiness)
 *   color   – the calendar (seasonStages below) plus edge (with edgeAmount, 0–1), under, stem, and
 *     how unevenly the crown turns
 *
 * Placed trees store the variety's key (`cv`) and read the rest from here, so
 * improvements reach saved yards. Sizes, names and notes stay with the presets
 * in app.js.
 */
export const MAPLES = {
  // Deep-cut, dark red leaves all summer on a broad, rounded crown. Crimson in fall.
  bloodgood: {
    name: 'Bloodgood Japanese Maple',
    frame: { kind: 'upright', fork: 0.1, limbs: 6, spread: 0.62, layers: 4, gap: 0.4, pad: 0.5, flat: 0.5, wander: 0.35 },
    leaf: { lobes: 7, sinus: 0.88, w: 0.115, peak: 0.42, teeth: 12, reach: 2.15, length: 3.4, petiole: 1.3 },
    foliage: { pairs: 2, hang: 0.25, loose: 0.42, twiggy: 0.85, fill: 1 },
    color: {
      open: 0x8c1c26,
      stages: [{ day: [14, 45], color: 0x5a121c }, { day: [75, 110], color: 0x4c161a }, { fall: [0, 0.35], color: 0xb01c18 }],
      under: 0x7a3a3c, stem: 0x7a2028, uneven: 0.4,
    },
  },
  // Red new leaves, green by midsummer, orange and scarlet in fall (Iseli).
  northwind: {
    name: 'North Wind Maple',
    frame: { kind: 'upright', fork: 0.08, limbs: 7, spread: 0.55, layers: 5, gap: 0.2, pad: 0.46, flat: 0.15, wander: 0.25 },
    leaf: { lobes: 9, sinus: 0.7, w: 0.12, peak: 0.45, teeth: 11, reach: 2.2, length: 3.6, petiole: 1.4 },
    foliage: { pairs: 2, hang: 0.18, loose: 0.42, twiggy: 0.85, fill: 1 },
    color: {
      open: 0xa03024,
      stages: [{ day: [18, 48], color: 0x7a5a2c }, { day: [48, 80], color: 0x44702c }, { fall: [0, 0.3], color: 0xd8701c }, { fall: [0.45, 0.8], color: 0xc42c18 }],
      under: 0x8fa070, stem: 0x9a3a30, uneven: 0.6,
    },
  },
  // Burgundy lace from spring to fall on a low weeping mound, bright scarlet before it drops (Iseli).
  winterqueen: {
    name: 'Winter Queen Maple',
    frame: { kind: 'cascade', fork: 0.12, limbs: 5, spread: 0.38, layers: 4, arches: 9, rise: 0.12, hang: 0.42, slope: 0.3, fan: 0.24, weep: 0.7, flat: 0.3, wander: 0.6, irregular: 0.25 },
    leaf: { lobes: 9, sinus: 0.97, w: 0.2, peak: 0.5, cut: 7, cutDepth: 0.8, reach: 2.3, length: 3, petiole: 1 },
    foliage: { pairs: 2, hang: 0.9, loose: 0.5, twiggy: 0.3, fill: 0.8 },
    color: {
      open: 0x8a1a2a,
      stages: [{ day: [15, 45], color: 0x641626 }, { fall: [0.1, 0.5], color: 0xc4201c }],
      under: 0x7a3a42, stem: 0x7a2028, uneven: 0.4,
    },
  },
  // Orange-red new growth, glossy green with a red edge, then red, orange and yellow, on vigorous cascading branches (Iseli).
  icedragon: {
    name: 'Ice Dragon Maple',
    frame: { kind: 'cascade', fork: 0.14, limbs: 6, spread: 0.42, layers: 4, arches: 9, rise: 0.14, hang: 0.4, slope: 0.35, fan: 0.24, weep: 0.6, flat: 0.3, wander: 0.5, irregular: 0.35 },
    leaf: { lobes: 9, sinus: 0.88, w: 0.17, peak: 0.5, cut: 4, cutDepth: 0.5, reach: 2.25, length: 3.4, petiole: 1.1 },
    foliage: { pairs: 2, hang: 0.75, loose: 0.5, twiggy: 0.3, fill: 0.8 },
    color: {
      open: 0xc04a22,
      stages: [{ day: [16, 48], color: 0x3e6a2a }, { fall: [0, 0.3], color: 0xd8a028 }, { fall: [0.25, 0.5], color: 0xd8641c }, { fall: [0.5, 0.85], color: 0xb82418 }],
      edge: 0xa83022, edgeAmount: 0.4, under: 0x8fa070, stem: 0x8a3a2a, uneven: 0.6,
    },
  },
  // Bright green lace through summer, yellow-orange in fall, on a sculptural mound (Iseli).
  cascadia: {
    name: 'Cascadia Maple',
    frame: { kind: 'cascade', fork: 0.16, limbs: 5, spread: 0.45, layers: 3, arches: 8, rise: 0.12, hang: 0.36, slope: 0.35, fan: 0.24, weep: 0.6, flat: 0.4, wander: 0.8, irregular: 0.35 },
    leaf: { lobes: 9, sinus: 0.97, w: 0.2, peak: 0.5, cut: 7, cutDepth: 0.8, reach: 2.3, length: 3.2, petiole: 1 },
    foliage: { pairs: 2, hang: 0.8, loose: 0.5, twiggy: 0.3, fill: 0.7 },
    color: {
      open: 0x7ea83a,
      stages: [{ day: [20, 60], color: 0x568a30 }, { fall: [0, 0.4], color: 0xe0a828 }, { fall: [0.4, 0.8], color: 0xdc7a1e }],
      under: 0x9ab47a, stem: 0x7a5a30, uneven: 0.5,
    },
  },
  // Small, irregular and gently cascading; deep green, then red, orange and yellow together (Iseli).
  wabisabi: {
    name: 'Wabi Sabi Maple',
    frame: { kind: 'cascade', fork: 0.18, limbs: 4, spread: 0.55, layers: 3, arches: 7, rise: 0.16, hang: 0.3, slope: 0.45, fan: 0.24, weep: 0.45, flat: 0.5, wander: 1, irregular: 0.8 },
    leaf: { lobes: 9, sinus: 0.95, w: 0.19, peak: 0.5, cut: 6, cutDepth: 0.75, reach: 2.3, length: 2.8, petiole: 1 },
    foliage: { pairs: 2, hang: 0.6, loose: 0.55, twiggy: 0.3, fill: 0.7 },
    color: {
      open: 0x5a8030,
      stages: [{ day: [20, 55], color: 0x2f5a28 }, { fall: [0, 0.35], color: 0xdca02a }, { fall: [0.3, 0.6], color: 0xd4581c }, { fall: [0.6, 0.9], color: 0xb0261a }],
      under: 0x8aa070, stem: 0xa03028, uneven: 0.6,
    },
  },
};

const BY_NAME = Object.fromEntries(Object.entries(MAPLES).map(([k, m]) => [m.name.toLowerCase(), k]));

/** The variety key a plan tree grows from, or null. Trees saved before varieties existed are known by name. */
export function mapleKey(t) {
  if (!t || t.evergreen) return null;
  if (Object.hasOwn(MAPLES, t.cv ?? '')) return t.cv;
  return BY_NAME[(t.name || '').toLowerCase()] || null;
}

/*
 * The calendar on one axis the shader can walk: hundreds of days since
 * leaf-out through summer, then 10 + (0 → 1) over the weeks of fall colour.
 */
export const MAX_STAGES = 8;
export function seasonStages(color) {
  const out = [{ color: color.open, from: 0, to: 0 }];
  for (const s of color.stages) {
    const [a, b] = s.fall ? s.fall.map((v) => 10 + v) : s.day.map((v) => v / 100);
    out.push({ color: s.color, from: a, to: b });
  }
  if (out.length > MAX_STAGES) throw new Error(`A maple can have at most ${MAX_STAGES} colours`);
  return out;
}
export function seasonTime(season = {}) {
  return season.fall > 0 ? 10 + season.fall : Math.max(0, season.day ?? 60) / 100;
}
