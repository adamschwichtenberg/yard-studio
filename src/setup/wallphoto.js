/* A photo of one wall, pulled square-on so it can sit behind the wall's
   drawing. Photos stay in memory for this visit and never go in the plan. */

/* the 3x3 that carries four points onto four others, as 8 numbers */
export function warp(from, to){
  const A = [], b = [];
  from.forEach(([x, y], i)=>{
    const [u, v] = to[i];
    A.push([x, y, 1, 0, 0, 0, -u*x, -u*y], [0, 0, 0, x, y, 1, -v*x, -v*y]); b.push(u, v);
  });
  for(let c = 0; c < 8; c++){
    let p = c;
    for(let r = c + 1; r < 8; r++) if(Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    if(Math.abs(A[p][c]) < 1e-9) return null;
    [A[c], A[p]] = [A[p], A[c]]; [b[c], b[p]] = [b[p], b[c]];
    for(let r = 0; r < 8; r++) if(r !== c){ const k = A[r][c]/A[c][c]; for(let j = c; j < 8; j++) A[r][j] -= k*A[c][j]; b[r] -= k*b[c]; }
  }
  return b.map((v, i)=>v/A[i][i]);
}
export const through = (m, x, y)=>{ const w = m[6]*x + m[7]*y + 1; return [(m[0]*x + m[1]*y + m[2])/w, (m[3]*x + m[4]*y + m[5])/w, w]; };

/* read a picked file, no bigger than it needs to be */
export async function readPhoto(file, most = 2000){
  const url = URL.createObjectURL(file);
  try{
    const im = new Image();
    im.src = url;
    await im.decode();
    const k = Math.min(1, most/Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement("canvas");
    c.width = Math.round(im.naturalWidth*k); c.height = Math.round(im.naturalHeight*k);
    c.getContext("2d", {willReadFrequently:true}).drawImage(im, 0, 0, c.width, c.height);
    return {w:c.width, h:c.height, url:c.toDataURL("image/jpeg", .85), px:c.getContext("2d").getImageData(0, 0, c.width, c.height)};
  } finally { URL.revokeObjectURL(url); }
}
/* pins are fractions of the photo: bottom left, bottom right, eave right, eave left */
export const startPins = ()=>[[.15, .82], [.85, .82], [.85, .35], [.15, .35]];
export function pinsOK(pins, w, h){
  let sign = 0;
  for(let i = 0; i < 4; i++){
    const a = pins[i], b = pins[(i + 1)%4], c = pins[(i + 2)%4], z = ((b[0] - a[0])*(c[1] - b[1]) - (b[1] - a[1])*(c[0] - b[0]))*w*h;
    if(Math.abs(z) < 60 || (sign && Math.sign(z) !== sign)) return false;
    sign = Math.sign(z);
  }
  return true;
}
/* The photo redrawn over a region of the wall. `box` is {x, y, w, h} in feet,
   y up from the ground at its lower edge. */
export function squareOn(photo, pins, len, eave, box, wide = 1000){
  const m = warp([[0, 0], [len, 0], [len, eave], [0, eave]], pins.map(([x, y])=>[x*photo.w, y*photo.h]));
  if(!m) return null;
  const c = document.createElement("canvas");
  c.width = wide; c.height = Math.max(1, Math.round(wide*box.h/box.w));
  const g = c.getContext("2d"), out = g.createImageData(c.width, c.height), {data, width, height} = photo.px, k = box.w/wide;
  const side = through(m, len/2, eave/2)[2];
  for(let j = 0, o = 0; j < c.height; j++) for(let i = 0; i < c.width; i++, o += 4){
    const [x, y, w] = through(m, box.x + (i + .5)*k, box.y + box.h - (j + .5)*k);
    if(w*side <= 0 || x < 0 || y < 0 || x >= width - 1 || y >= height - 1) continue;
    const x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0, a = (y0*width + x0)*4, b = a + width*4;
    for(let n = 0; n < 3; n++) out.data[o + n] = (data[a + n]*(1 - fx) + data[a + 4 + n]*fx)*(1 - fy) + (data[b + n]*(1 - fx) + data[b + 4 + n]*fx)*fy;
    out.data[o + 3] = 255;
  }
  g.putImageData(out, 0, 0);
  return {url:c.toDataURL("image/jpeg", .85), m};
}
/* the middle colour of a small patch, so a shadow line or nail head does not win */
export function colourAt(photo, x, y, r = 6){
  const v = [[], [], []], {data, width, height} = photo.px;
  for(let j = Math.max(0, Math.round(y) - r); j <= Math.min(height - 1, y + r); j++) for(let i = Math.max(0, Math.round(x) - r); i <= Math.min(width - 1, x + r); i++)
    for(let n = 0; n < 3; n++) v[n].push(data[(j*width + i)*4 + n]);
  if(!v[0].length) return null;
  return "#" + v.map(a=>a.sort((p, q)=>p - q)[a.length >> 1].toString(16).padStart(2, "0")).join("");
}
