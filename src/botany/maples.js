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
 *   leaf    – one adjustable blade (mapleLeaf.js), sizes in inches
 *     lobes, sinus (depth of the cuts), w (lobe width), peak (where a lobe is
 *     widest), cut/cutDepth (side cuts: fern leaf, laceleaf), teeth, reach (how
 *     far round the outer lobes sit), even (lobes of similar length), mid
 *     (middle-lobe length), length, petiole
 *   foliage – how leaves sit: pairs per spray, hang (droop), loose (scatter),
 *     twiggy (fineness of branching), fill (leafiness)
 *   color   – the calendar (seasonStages below) plus edge, under, stem, and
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
