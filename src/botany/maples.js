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
 *     (middle-lobe length), fold (each lobe creased along its middle, 0–1),
 *     length, petiole
 *   foliage – how leaves sit: pairs per spray, hang (droop), loose (scatter),
 *     twiggy (fineness of branching), fill (leafiness), airy (open gaps, 0–1)
 *   color   – the calendar (seasonStages below) plus edge (with edgeAmount, 0–1), under, stem, and uneven: how
 *     unevenly the crown turns: in fall, how far the shaded leaves lag the sunlit top
 *     tip     young shoots in another colour: { color, amount 0–1, day: when they fade }
 *
 *   seeds   – winged seeds: color (wings), seed (the colour they fade to at the seed),
 *     day (first and last, after leaf-out), amount 0–1, size, up (held above the leaves,
 *     not hanging), ripens (false: gone before they dry)
 *   twig    – young wood: color in leaf, winter colour, reach (how far toward
 *     older wood it runs, in twig thicknesses)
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
    seeds: { color: 0xa82a2c, day: [40, 172], amount: 0.3 },
    twig: { color: 0x6a2830, reach: 2.6 },
  },
  // Red new leaves, bronze then green by midsummer, scarlet over orange in fall; branched almost to the ground (Iseli).
  northwind: {
    name: 'North Wind Maple',
    frame: { kind: 'upright', fork: 0.05, limbs: 8, spread: 0.62, layers: 6, gap: 0.2, pad: 0.44, flat: 0.35, wander: 0.3 },
    leaf: { lobes: 9, sinus: 0.8, w: 0.105, peak: 0.4, teeth: 12, reach: 2.1, length: 3.6, petiole: 1.4 },
    foliage: { pairs: 2, hang: 0.28, loose: 0.42, twiggy: 0.85, fill: 1 },
    color: {
      open: 0xb02a34,
      stages: [{ day: [16, 42], color: 0x8a6a2a }, { day: [40, 80], color: 0x55762a }, { fall: [0, 0.18], color: 0xd0681c }, { fall: [0.1, 0.38], color: 0xc0201c }],
      under: 0x8fa070, stem: 0x9a3a30, uneven: 0.8,
    },
    seeds: { color: 0xf0707e, seed: 0xe0d880, day: [30, 165], amount: 0.6, size: 0.9, up: true },
    twig: { color: 0x6a4450, reach: 2.6 },
  },
  // Fan-shaped green leaves, red as they open, on a broad crown in layers; blazes orange, then scarlet (NDSU).
  northernspotlight: {
    name: 'Northern Spotlight Korean Maple',
    frame: { kind: 'upright', fork: 0.07, limbs: 7, spread: 0.7, layers: 5, gap: 0.34, pad: 0.5, flat: 0.5, wander: 0.35 },
    leaf: { lobes: 9, sinus: 0.56, w: 0.15, peak: 0.42, teeth: 13, reach: 2.05, length: 4, petiole: 1.5 },
    foliage: { pairs: 2, hang: 0.3, loose: 0.42, twiggy: 0.8, fill: 1 },
    color: {
      open: 0xa04434,
      stages: [{ day: [8, 30], color: 0x5c8432 }, { day: [45, 80], color: 0x44702e }, { fall: [0, 0.2], color: 0xe08a1c }, { fall: [0.16, 0.45], color: 0xd8401a }, { fall: [0.6, 1], color: 0xb8201c }],
      under: 0x92a478, stem: 0x9a4a38, uneven: 0.9,
    },
    seeds: { color: 0xc8706a, seed: 0xc8b878, day: [30, 165], amount: 0.35, size: 0.9 },
    twig: { color: 0x8a4038, reach: 2.2 },
  },
  // Merlot leaves under bright red tips burnish to bronze, then turn golden orange and red; a neat oval in level tiers (Iseli).
  alpenglow: {
    name: 'Alpenglow Maple',
    frame: { kind: 'upright', fork: 0.09, limbs: 6, spread: 0.6, layers: 6, gap: 0.52, pad: 0.48, flat: 0.65, wander: 0.25 },
    leaf: { lobes: 7, sinus: 0.78, w: 0.13, peak: 0.45, teeth: 10, reach: 2.05, length: 3.5, petiole: 1.4 },
    foliage: { pairs: 2, hang: 0.15, loose: 0.35, twiggy: 0.85, fill: 1 },
    color: {
      open: 0xb0202a,
      stages: [{ day: [6, 26], color: 0x5a1a2c }, { day: [65, 115], color: 0x5e3226 }, { fall: [0, 0.22], color: 0xe07a0c }, { fall: [0.32, 0.9], color: 0xc4281c }],
      tip: { color: 0xd8202a, amount: 0.3, day: [40, 90] }, under: 0x86504a, stem: 0x8a2430, uneven: 0.8,
    },
    twig: { color: 0xb85a3c, winter: 0x6a5a30, reach: 2.6 },
  },
  // Chartreuse new leaves turn full gold for summer, blushed orange at the tips, then coral red; broad, with drooping sprays (Iseli).
  arcticgold: {
    name: 'Arctic Gold Maple',
    frame: { kind: 'upright', fork: 0.07, limbs: 7, spread: 0.7, layers: 5, gap: 0.4, pad: 0.5, flat: 0.45, wander: 0.35 },
    leaf: { lobes: 9, sinus: 0.7, w: 0.12, peak: 0.4, teeth: 14, reach: 2.1, length: 3.7, petiole: 1.4 },
    foliage: { pairs: 2, hang: 0.5, loose: 0.42, twiggy: 0.75, fill: 1 },
    color: {
      open: 0xc0cc2c,
      stages: [{ day: [14, 40], color: 0xe4ac08 }, { fall: [0, 0.18], color: 0xe4681c }, { fall: [0.12, 0.4], color: 0xd03424 }, { fall: [0.5, 1.1], color: 0xb81c40 }],
      tip: { color: 0xe88420, amount: 0.25, day: [80, 150] }, under: 0xc8a820, stem: 0x9a5a30, uneven: 0.8,
    },
    twig: { color: 0xa85050, winter: 0x844642, reach: 2.6 },
  },
  // The broadest, with big leaves cut like a fern: green, then dusky plum over green, gold and red together in fall (Iseli).
  arcticjade: {
    name: 'Arctic Jade Maple',
    frame: { kind: 'upright', fork: 0.05, limbs: 8, spread: 0.72, layers: 5, gap: 0.28, pad: 0.52, flat: 0.4, wander: 0.4 },
    leaf: { lobes: 9, sinus: 0.9, w: 0.16, peak: 0.62, cut: 4, cutDepth: 0.5, reach: 2.1, length: 4.6, petiole: 1.5 },
    foliage: { pairs: 2, hang: 0.5, loose: 0.45, twiggy: 0.75, fill: 1.1 },
    color: {
      open: 0x8cb43a,
      stages: [{ day: [16, 50], color: 0x4a7a2e }, { fall: [0, 0.08], color: 0x7a2c3a }, { fall: [0.18, 0.28], color: 0xe89a08 }, { fall: [0.3, 0.55], color: 0xc42414 }],
      tip: { color: 0x84983a, amount: 0.35, day: [110, 170] }, under: 0x8fa878, stem: 0x7a6a3a, uneven: 1,
    },
    twig: { color: 0x7a8038, reach: 2.6 },
  },
  // Amber and pink new leaves turn yellow-green, then green; fall runs orange, wine, then fire-engine red, the brightest last (Iseli).
  finalfire: {
    name: 'Final Fire Maple',
    frame: { kind: 'upright', fork: 0.05, limbs: 8, spread: 0.68, layers: 6, gap: 0.24, pad: 0.46, flat: 0.35, wander: 0.3 },
    leaf: { lobes: 9, sinus: 0.72, w: 0.125, peak: 0.42, teeth: 11, reach: 2.1, length: 3.5, petiole: 1.4 },
    foliage: { pairs: 2, hang: 0.45, loose: 0.45, twiggy: 0.85, fill: 1.05 },
    color: {
      open: 0xc8803c,
      stages: [{ day: [6, 22], color: 0x9cb038 }, { day: [28, 60], color: 0x558430 }, { fall: [0, 0.14], color: 0xdc5a1c }, { fall: [0.12, 0.3], color: 0x8c1830 }, { fall: [0.34, 0.55], color: 0xe02014 }],
      tip: { color: 0xd46850, amount: 0.28, day: [35, 65] }, under: 0x8fa070, stem: 0x9a3a30, uneven: 0.6,
    },
    twig: { color: 0x8a4a44, reach: 1.9 },
  },
  // Hot coral new leaves cool through orange-gold to green with red shoots, rust and dark red in fall; the airiest, with small slim stars (Iseli).
  firstflame: {
    name: 'First Flame Maple',
    frame: { kind: 'upright', fork: 0.12, limbs: 6, spread: 0.46, layers: 6, gap: 0.55, pad: 0.34, flat: 0.25, wander: 0.4 },
    leaf: { lobes: 7, sinus: 0.8, w: 0.1, peak: 0.36, teeth: 12, reach: 2, length: 2.8, petiole: 1.2 },
    foliage: { pairs: 2, hang: 0.25, loose: 0.5, twiggy: 0.6, fill: 0.55, airy: 0.5 },
    color: {
      open: 0xd8442c,
      stages: [{ day: [10, 24], color: 0xe4a01c }, { day: [28, 58], color: 0x6c9a34 }, { fall: [0.05, 0.4], color: 0xb8541e }, { fall: [0.3, 0.8], color: 0x8e2428 }],
      tip: { color: 0xc83a44, amount: 0.26, day: [70, 120] }, under: 0x8fa070, stem: 0xa03a30, uneven: 1,
    },
    twig: { color: 0x9a5a50, reach: 2.6 },
  },
  // A dense dwarf globe of small leaves folded like paper cranes; lime tips on dark green, then orange and yellow (Iseli).
  origami: {
    name: 'Origami Maple',
    frame: { kind: 'upright', fork: 0.06, limbs: 10, spread: 0.6, layers: 5, gap: 0.05, pad: 0.42, flat: 0.25, wander: 0.35 },
    leaf: { lobes: 7, sinus: 0.95, w: 0.1, peak: 0.42, teeth: 8, reach: 1.7, fold: 0.6, length: 2.2, petiole: 0.7 },
    foliage: { pairs: 2, hang: 0.35, loose: 0.6, twiggy: 1, fill: 1.2 },
    color: {
      open: 0xb4cc38,
      stages: [{ day: [12, 45], color: 0x2f5a2c }, { fall: [0, 0.2], color: 0xe8a80c }, { fall: [0.06, 0.45], color: 0xe0601a }, { fall: [0.55, 1.2], color: 0xc83418 }],
      tip: { color: 0xb4cc38, amount: 0.28, day: [90, 150] }, under: 0x7a9a5a, stem: 0x8a5a34, uneven: 0.9,
    },
    twig: { color: 0x8a5a48, reach: 2.4 },
  },
  // Burgundy lace from spring to fall on a low weeping mound that flares at the skirt; scarlet from the top down (Iseli).
  winterqueen: {
    name: 'Winter Queen Maple',
    frame: { kind: 'cascade', fork: 0.12, limbs: 5, spread: 0.4, layers: 5, arches: 8, rise: 0.1, hang: 0.34, slope: 0.6, fan: 0.26, weep: 0.5, flat: 0.35, wander: 0.7, irregular: 0.5 },
    leaf: { lobes: 7, sinus: 0.98, w: 0.125, peak: 0.5, cut: 6, cutDepth: 0.72, reach: 1.9, length: 3.4, petiole: 1 },
    foliage: { pairs: 2, hang: 0.7, loose: 0.5, twiggy: 0.3, fill: 0.9 },
    color: {
      open: 0x9a1c30,
      stages: [{ day: [15, 45], color: 0x5c1628 }, { fall: [0.05, 0.4], color: 0xcc1420 }],
      under: 0x7a3a42, stem: 0x7a2028, uneven: 1,
    },
    twig: { color: 0xa8707a, winter: 0x76505a, reach: 1.6 },
  },
  // Coral-red new growth, green with a red edge, a dusky red blush in early fall, then orange and red, on a full dome (Iseli).
  icedragon: {
    name: 'Ice Dragon Maple',
    frame: { kind: 'cascade', fork: 0.14, limbs: 6, spread: 0.42, layers: 5, arches: 11, rise: 0.12, hang: 0.4, slope: 0.4, fan: 0.24, weep: 0.65, flat: 0.3, wander: 0.5, irregular: 0.2 },
    leaf: { lobes: 9, sinus: 0.95, w: 0.12, peak: 0.52, cut: 5, cutDepth: 0.6, reach: 2.1, length: 3.5, petiole: 1.1 },
    foliage: { pairs: 2, hang: 0.8, loose: 0.5, twiggy: 0.3, fill: 0.9 },
    color: {
      open: 0xc23c2a,
      stages: [{ day: [16, 48], color: 0x44702c }, { fall: [0, 0.2], color: 0x84383a }, { fall: [0.2, 0.4], color: 0xe86a08 }, { fall: [0.45, 0.8], color: 0xc82010 }],
      edge: 0xa83022, edgeAmount: 0.45, under: 0x8fa070, stem: 0x9a4a36, uneven: 0.8,
    },
    twig: { color: 0xc06a60, winter: 0x8a4c46, reach: 1.6 },
  },
  // Bright yellow-green lace, orange in fall, on level tiers over a visible trunk; the most open and tree-like of the four (Iseli).
  cascadia: {
    name: 'Cascadia Maple',
    frame: { kind: 'cascade', fork: 0.2, limbs: 6, spread: 0.6, layers: 5, arches: 9, rise: 0.1, hang: 0.14, slope: 0.4, fan: 0.28, weep: 0.15, flat: 0.55, wander: 0.9, irregular: 0.7 },
    leaf: { lobes: 9, sinus: 0.98, w: 0.115, peak: 0.45, cut: 7, cutDepth: 0.7, reach: 2.1, length: 3.2, petiole: 1 },
    foliage: { pairs: 2, hang: 0.3, loose: 0.6, twiggy: 0.4, fill: 0.8 },
    color: {
      open: 0x9aa83c,
      stages: [{ day: [20, 60], color: 0x64902e }, { fall: [0, 0.2], color: 0xe49410 }, { fall: [0.08, 0.42], color: 0xdc4c0c }],
      under: 0x9ab47a, stem: 0x7a5a30, uneven: 0.8,
    },
    twig: { color: 0x5e4650, reach: 1.6 },
  },
  // Small and gently cascading, a full low tent; deep green, then gold inside with red and orange over the crest (Iseli).
  wabisabi: {
    name: 'Wabi Sabi Maple',
    frame: { kind: 'cascade', fork: 0.16, limbs: 5, spread: 0.45, layers: 5, arches: 8, rise: 0.1, hang: 0.34, slope: 0.6, fan: 0.24, weep: 0.5, flat: 0.4, wander: 0.9, irregular: 0.45 },
    leaf: { lobes: 7, sinus: 0.97, w: 0.095, peak: 0.45, cut: 4, cutDepth: 0.4, reach: 1.9, length: 3, petiole: 1 },
    foliage: { pairs: 2, hang: 0.65, loose: 0.55, twiggy: 0.3, fill: 0.85 },
    color: {
      open: 0x6a8c34,
      stages: [{ day: [20, 55], color: 0x36602a }, { fall: [0, 0.2], color: 0xe89c08 }, { fall: [0.1, 0.4], color: 0xe45c0c }, { fall: [0.4, 0.75], color: 0xbc2010 }],
      under: 0x8aa070, stem: 0xa03028, uneven: 1,
    },
    seeds: { color: 0xd02c40, seed: 0xf0b888, day: [8, 48], amount: 0.3, size: 0.65, up: true, ripens: false },
    twig: { color: 0xc0a8a0, winter: 0x9c8882, reach: 1.6 },
  },
};

const BY_NAME = Object.fromEntries(Object.entries(MAPLES).map(([k, m]) => [m.name.toLowerCase(), k]));

/** The variety key a plan tree grows from, or null. Trees saved before varieties existed are known by their look: the preset they were planted as. */
export function mapleKey(t) {
  if (!t || t.evergreen) return null;
  if (Object.hasOwn(MAPLES, t.cv ?? '')) return t.cv;
  return BY_NAME[(t.look || t.name || '').toLowerCase()] || null;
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
