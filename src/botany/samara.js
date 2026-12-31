import * as THREE from 'three';

/*
 * A cluster of maple samaras: forked stalks, each ending in a pair of winged
 * seeds spread wide, shading from the wing's colour to the seed's. Stalk at
 * the top, seeds below. The material's tint browns them as they ripen.
 */
const cards = new Map();
export function samaraCard(wingColor, seedColor) {
  const ck = `${wingColor}|${seedColor}`;
  if (cards.has(ck)) return cards.get(ck);
  const css = (hex, k) => `#${new THREE.Color(hex).multiplyScalar(k ** 2.2).getHexString()}`;
  const N = 256;
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d');
  g.lineCap = 'round';
  const wing = (side, L, tone) => {
    g.save();
    g.scale(side, 1);
    g.rotate(0.32); // the pair opens to an obtuse, drooping V
    const shade = g.createLinearGradient(0, 0, L, 0);
    shade.addColorStop(0.15, css(seedColor, tone));
    shade.addColorStop(0.6, css(wingColor, tone));
    g.fillStyle = shade;
    g.beginPath();
    g.moveTo(0, -L * 0.05);
    g.bezierCurveTo(L * 0.4, -L * 0.14, L * 0.85, -L * 0.2, L, L * 0.02);
    g.bezierCurveTo(L * 0.95, L * 0.24, L * 0.5, L * 0.2, 0, L * 0.1);
    g.fill();
    g.strokeStyle = css(wingColor, tone * 0.72);
    g.lineWidth = 1.5;
    for (const k of [0, 0.09]) {
      g.beginPath();
      g.moveTo(L * 0.3, k * L * 0.5);
      g.lineTo(L * 0.86, k * L);
      g.stroke();
    }
    g.fillStyle = css(seedColor, tone * 0.8);
    g.beginPath();
    g.ellipse(L * 0.16, L * 0.02, L * 0.16, L * 0.11, 0, 0, 7);
    g.fill();
    g.restore();
  };
  // [x, y, tilt, tone] of each pair, back to front.
  const pairs = [[128, 92, 0, 0.75], [66, 118, 0.35, 0.92], [190, 122, -0.35, 0.86], [98, 172, 0.12, 1], [164, 184, -0.15, 1.05]];
  g.strokeStyle = css(wingColor, 0.7);
  g.lineWidth = 6;
  for (const [x, y] of pairs) {
    g.beginPath();
    g.moveTo(128, 0);
    g.quadraticCurveTo(128, y * 0.45, x, y);
    g.stroke();
  }
  for (const [x, y, a, tone] of pairs) {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    wing(-1, 58, tone);
    wing(1, 58, tone * 0.92);
    g.restore();
  }
  const card = new THREE.CanvasTexture(c);
  card.colorSpace = THREE.SRGBColorSpace;
  card.anisotropy = 8;
  cards.set(ck, card);
  return card;
}
