// Draws the species library's real pictures, one small one per tree, from the
// app's own models into src/botany/treePictures.json. Run it after
// adding a tree or changing how trees look:
//   npm run tree-pictures            (all of them, a few minutes)
//   npm run tree-pictures -- Spruce  (only names containing "Spruce")
//   npm run tree-pictures -- "Mops,Bakeri"  (names containing any of these)
// Needs Playwright with Chromium (npx playwright install chromium).
import { createServer } from 'vite';
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const file = join(root, 'src', 'botany', 'treePictures.json');
const WIDTH = 240, HEIGHT = 180, QUALITY = 0.5, WORKERS = 3;
const only = process.argv[2]?.split(',');


const server = await createServer({ root, logLevel: 'error', server: { port: 0, hmr: false, watch: null } });
await server.listen();
const url = `http://localhost:${server.httpServer.address().port}/?nowelcome`;
const pictures = only && existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
let names;

/* The browser tags each picture with a colour profile a fifth its size; keep only the picture. */
function slim(b64) {
  const b = Buffer.from(b64, 'base64');
  for (let at = 12; at < b.length;) {
    const size = b.readUInt32LE(at + 4), end = at + 8 + size + (size & 1);
    if (b.toString('latin1', at, at + 4) === 'VP8 ') {
      const head = Buffer.from('RIFF0000WEBP', 'latin1');
      head.writeUInt32LE(4 + end - at, 4);
      return Buffer.concat([head, b.subarray(at, end)]).toString('base64');
    }
    at = end;
  }
  return b64;
}

async function worker(w) {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 400, height: 300 } });
  await page.goto(url);
  await page.waitForFunction(() => window.__yardDebug, null, { timeout: 120000 });
  names ??= await page.evaluate(() => window.__yardDebug.PRESETS.map((p) => p.n));
  const mine = names.filter((n, i) => i % WORKERS === w && (!only || only.some((o) => n.includes(o))));
  for (const name of mine) {
    pictures[name] = slim(await page.evaluate(async ([n, W, H, q]) => {
      const { PRESETS, presetPicture } = window.__yardDebug;
      const { barkReady } = await import('/src/botany/barkMaps.js');
      const img = new Image();
      const p = PRESETS.find((p) => p.n === n);
      // The first tree of a kind asks for its bark; until that is in, its trunk draws black.
      presetPicture(p);
      await barkReady();
      img.src = presetPicture(p);
      await img.decode();
      const c = document.createElement('canvas');
      c.width = W; c.height = H;
      const g = c.getContext('2d');
      g.imageSmoothingQuality = 'high';
      // The card's own backdrop: a see-through picture would be twice the size.
      const sky = g.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#222b30');
      sky.addColorStop(1, '#161c19');
      g.fillStyle = sky;
      g.fillRect(0, 0, W, H);
      g.drawImage(img, 0, 0, W, H);
      return c.toDataURL('image/webp', q).split(',')[1];
    }, [name, WIDTH, HEIGHT, QUALITY]));
  }
  await browser.close();
}
await Promise.all(Array.from({ length: WORKERS }, (_, w) => worker(w)));
await server.close();
const sorted = Object.fromEntries(names.filter((n) => pictures[n]).map((n) => [n, pictures[n]]));
const json = JSON.stringify(sorted, null, 0).replaceAll('","', '",\n"');
writeFileSync(file, json + '\n');
console.log(`${Object.keys(sorted).length} of ${names.length} trees, ${(json.length / 1048576).toFixed(2)} MB`);
process.exit(0);
