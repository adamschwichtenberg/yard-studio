/*
 * A person's own leaf colors on any tree: one color a season, laid over the
 * look-alike's calendar. `tint` on a plan tree is { spring, summer, fall } and,
 * for evergreens, `winter`.
 *
 * Days count from leaf-out (21 April by default): spring holds into the middle
 * of May and summer is in by the middle of June.
 */
import { mapleKey, MAPLES, seasonStages } from './maples.js';
import { coniferModel } from './conifers.js';
import { speciesFor, SPECIES } from './species.js';

export const TINT_SHIFT = { from: 20, to: 50 };
const part = (c, i) => (c >> (16 - 8 * i)) & 255;
/** A mix of two 0xrrggbb colors. */
export const mixHex = (a, b, k) => [0, 1, 2].reduce((v, i) => (v << 8) | Math.round(part(a, i) + (part(b, i) - part(a, i)) * k), 0);

/** A maple's or conifer's color calendar in the person's colors. Edge markings (variegation, silver needle backs) belong to the look and stay. */
export function tintCalendar(color, tint, evergreen) {
  const stages = [{ day: [TINT_SHIFT.from, TINT_SHIFT.to], color: tint.summer }];
  if (evergreen) {
    stages.push({ day: [140, 172], color: tint.fall }, { day: [212, 242], color: tint.winter ?? tint.fall }, { day: [330, 362], color: tint.spring });
  } else stages.push({ fall: [0, 0.4], color: tint.fall });
  return { ...color, open: tint.spring, stages, tip: undefined, under: mixHex(tint.summer, 0xb4bcb0, 0.35) };
}

/* A calendar's color at a time on its own axis (seasonStages in maples.js). */
function colorAt(color, time) {
  return seasonStages(color).reduce((c, s) => {
    const k = Math.min(1, Math.max(0, (time - s.from) / (s.to - s.from || 1)));
    return mixHex(c, s.color, k * k * (3 - 2 * k));
  }, color.open);
}
/** What color a plan tree is in each season, as a tint: its own, or read off its model. */
export function seasonTint(t) {
  if (t.tint) return { ...t.tint };
  const key = speciesFor(t), cv = mapleKey(t);
  const con = SPECIES[key].conifer ? coniferModel(t, key)[1] : null;
  const color = cv ? MAPLES[cv].color : con?.color;
  if (!color) return { spring: t.leaf, summer: SPECIES[key].shift && t.leaf2 != null ? t.leaf2 : t.leaf, fall: t.fall ?? t.leaf, winter: t.leaf };
  const ever = con && !con.deciduous;
  return { spring: colorAt(color, 0.12), summer: colorAt(color, 0.9), fall: colorAt(color, ever ? 1.76 : 11), winter: colorAt(color, 2.7) };
}
