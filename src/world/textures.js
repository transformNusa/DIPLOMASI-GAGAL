// textures.js — pembuat tekstur prosedural (tanpa aset eksternal).
// Semua tekstur dibuat dari fungsi matematika / canvas 2D saat runtime.
import * as THREE from 'three';

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };

function hash(ix, iy, seed) {
  let h = (Math.imul(ix | 0, 374761393) + Math.imul(iy | 0, 668265263) + Math.imul(seed | 0, 144665)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}

// Value noise periodik (tileable). x,y dalam satuan sel; px,py = periode sel.
function noiseT(x, y, px, py, seed) {
  const x0 = Math.floor(x), y0 = Math.floor(y);
  let fx = x - x0, fy = y - y0;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const wx0 = ((x0 % px) + px) % px, wx1 = (((x0 + 1) % px) + px) % px;
  const wy0 = ((y0 % py) + py) % py, wy1 = (((y0 + 1) % py) + py) % py;
  const a = hash(wx0, wy0, seed), b = hash(wx1, wy0, seed);
  const c = hash(wx0, wy1, seed), d = hash(wx1, wy1, seed);
  return lerp(lerp(a, b, fx), lerp(c, d, fx), fy);
}

// fbm tileable; px,py = periode sel oktaf pertama.
function fbm(u, v, px, py, oct, seed, gain = 0.5) {
  let amp = 0.5, sum = 0, norm = 0, fx = px, fy = py;
  for (let o = 0; o < oct; o++) {
    sum += amp * noiseT(u * fx, v * fy, fx, fy, seed + o * 131);
    norm += amp; amp *= gain; fx *= 2; fy *= 2;
  }
  return sum / norm;
}

function makeCanvas(size) {
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  return c;
}

function pixelTexture(size, fn) {
  const c = makeCanvas(size);
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  const d = img.data;
  let i = 0;
  for (let y = 0; y < size; y++) {
    const v = (y + 0.5) / size;
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size;
      const rgb = fn(u, v, x, y);
      d[i++] = rgb[0] < 0 ? 0 : rgb[0] > 255 ? 255 : rgb[0];
      d[i++] = rgb[1] < 0 ? 0 : rgb[1] > 255 ? 255 : rgb[1];
      d[i++] = rgb[2] < 0 ? 0 : rgb[2] > 255 ? 255 : rgb[2];
      if (rgb.length > 3) d[i++] = rgb[3]; else d[i++] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

function toTexture(canvas, { alpha = false, repeat = true, aniso = 4 } = {}) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  t.anisotropy = aniso;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  if (alpha) t.premultiplyAlpha = false;
  t.needsUpdate = true;
  return t;
}

/* ------------------------------------------------------------------ */
/*  Tekstur permukaan (pixel-based, tileable)                          */
/* ------------------------------------------------------------------ */

const rec = {};

rec.concrete = (size = 256) => pixelTexture(size, (u, v, x, y) => {
  const big = fbm(u, v, 2, 2, 3, 11, 0.55);
  const mid = fbm(u, v, 5, 5, 3, 23, 0.55);
  const fine = fbm(u, v, 22, 22, 2, 37, 0.5);
  const blot = Math.pow(fbm(u, v, 3, 3, 3, 51, 0.6), 2.2);
  const streak = sstep(0.55, 0.8, fbm(u, v, 14, 2, 2, 77, 0.5)) * (0.4 + 0.6 * v);
  let c = 132 + (big - 0.5) * 34 + (mid - 0.5) * 20 + (fine - 0.5) * 16 - blot * 30 - streak * 26;
  if (hash(x, y, 7) > 0.988) c -= 26;
  if (hash(x, y, 9) > 0.994) c += 20;
  c = Math.max(0, Math.min(255, c));
  return [c * 0.99, c * 1.0, c * 0.97];
});

rec.plaster = (size = 256) => pixelTexture(size, (u, v, x, y) => {
  const big = fbm(u, v, 2, 2, 3, 13, 0.55);
  const fine = fbm(u, v, 18, 18, 2, 29, 0.5);
  const streak = sstep(0.5, 0.78, fbm(u, v, 9, 2, 3, 41, 0.55)) * (0.25 + 0.75 * v);
  const blot = Math.pow(fbm(u, v, 4, 4, 3, 63, 0.6), 2);
  let c = 214 + (big - 0.5) * 18 + (fine - 0.5) * 12 - streak * 42 - blot * 22;
  if (hash(x, y, 5) > 0.992) c -= 30;
  c = Math.max(0, Math.min(255, c));
  return [c, c * 0.985, c * 0.94];
});

rec.asphalt = (size = 256) => pixelTexture(size, (u, v, x, y) => {
  const big = fbm(u, v, 3, 3, 3, 19, 0.55);
  const fine = fbm(u, v, 40, 40, 2, 31, 0.6);
  const patch = fbm(u, v, 2, 2, 2, 47, 0.5);
  let c = 46 + (big - 0.5) * 18 + (fine - 0.5) * 26 + (patch - 0.5) * 14;
  const hsh = hash(x, y, 12);
  if (hsh > 0.9) c += (hsh - 0.9) * 210;
  if (hsh < 0.08) c -= 12;
  c = Math.max(0, Math.min(255, c));
  return [c * 1.0, c * 1.01, c * 1.04];
});

rec.brick = (size = 512) => pixelTexture(size, (u, v, x, y) => {
  const cols = 6, rows = 20;
  const row = Math.floor(v * rows);
  const fy = v * rows - row;
  const fxc = u * cols + (row % 2) * 0.5;
  const col = ((Math.floor(fxc) % cols) + cols) % cols;
  const fx = fxc - Math.floor(fxc);
  const mortar = fx < 0.035 || fx > 0.965 || fy < 0.075 || fy > 0.955;
  const n = (fbm(u, v, 24, 24, 2, 3, 0.5) - 0.5) * 34;
  const grain = (hash(x, y, 4) - 0.5) * 14;
  const varB = hash(col, row, 17);
  if (mortar) {
    const m = 96 + n * 0.5 + grain * 0.6;
    return [m, m * 0.96, m * 0.9];
  }
  const shade = 0.78 + 0.34 * varB;
  const grime = sstep(0.55, 0.85, fbm(u, v, 3, 3, 2, 71, 0.5));
  let r = 168 * shade + n + grain, g = 88 * shade + n * 0.8 + grain, b = 64 * shade + n * 0.7 + grain;
  r = lerp(r, 74, grime * 0.45); g = lerp(g, 64, grime * 0.45); b = lerp(b, 56, grime * 0.45);
  if (varB > 0.86) { r *= 0.72; g *= 0.72; b *= 0.74; }
  return [r, g, b];
});

rec.corrugated = (size = 256, rusty = false) => pixelTexture(size, (u, v, x, y) => {
  const ridges = 22;
  const ridge = 0.5 + 0.5 * Math.sin(u * Math.PI * 2 * ridges + 0.4);
  const shade = 0.66 + 0.34 * Math.pow(ridge, 0.7);
  const n = (fbm(u, v, 20, 20, 2, 5, 0.5) - 0.5) * 16;
  const streak = sstep(0.5, 0.8, fbm(u, v, 8, 2, 3, 29, 0.55));
  let r, g, b;
  if (!rusty) {
    const base = 176 * shade + n;
    r = base * 0.98; g = base * 1.0; b = base * 1.0;
    const stain = streak * 0.35;
    r = lerp(r, r * 0.72, stain); g = lerp(g, g * 0.68, stain); b = lerp(b, b * 0.62, stain);
  } else {
    const rustMask = sstep(0.42, 0.68, fbm(u, v, 3, 3, 4, 61, 0.55) + 0.16 * fbm(u, v, 16, 16, 2, 17, 0.5));
    const bright = 0.7 + 0.5 * hash(x >> 1, y >> 1, 3);
    const rr = 142 * shade * bright + n, rg = 78 * shade * bright + n * 0.8, rb = 40 * shade * bright + n * 0.6;
    const sr = 170 * shade + n, sg = 172 * shade + n, sb = 170 * shade + n;
    r = lerp(sr, rr, rustMask); g = lerp(sg, rg, rustMask); b = lerp(sb, rb, rustMask);
  }
  return [r, g, b];
});

rec.metalPaint = (size = 256) => pixelTexture(size, (u, v, x, y) => {
  // netral-terang, bisa di-tint lewat warna material
  const n = (fbm(u, v, 16, 16, 3, 7, 0.5) - 0.5) * 26;
  const streak = sstep(0.55, 0.82, fbm(u, v, 12, 2, 2, 21, 0.5));
  const chip = sstep(0.66, 0.72, fbm(u, v, 6, 6, 3, 37, 0.6));
  let c = 206 + n - streak * 28 - sstep(0.5, 0.85, fbm(u, v, 3, 3, 2, 45, 0.5)) * 22;
  if (chip > 0.01) {
    const rust = hash(x, y, 2) > 0.5;
    c = lerp(c, rust ? 94 : 58, chip);
  }
  return [c, c, c];
});

rec.steel = (size = 256) => pixelTexture(size, (u, v, x, y) => {
  const brush = Math.sin(u * Math.PI * 2 * 90 + fbm(u, v, 4, 12, 2, 3, 0.5) * 4) * 6;
  const n = (fbm(u, v, 6, 18, 3, 9, 0.5) - 0.5) * 34;
  const streak = sstep(0.55, 0.85, fbm(u, v, 3, 8, 2, 13, 0.5)) * 20;
  const c = 138 + n + brush - streak;
  return [c, c * 1.01, c * 1.03];
});

rec.wood = (size = 256) => pixelTexture(size, (u, v, x, y) => {
  const rows = 5;
  const row = Math.floor(v * rows);
  const fy = v * rows - row;
  const plankVar = 0.82 + 0.3 * hash(row, 3, 23);
  if (fy < 0.045 || fy > 0.955) return [52, 39, 27];
  const warp = fbm(u, v, 2, 6, 3, 31 + row * 7, 0.55);
  const grain = 0.5 + 0.5 * Math.sin((fy * 9 + warp * 7 + row * 1.3) * Math.PI * 2);
  const fine = fbm(u, v, 30, 30, 2, 7, 0.5) - 0.5;
  const knot = sstep(0.7, 0.82, fbm(u, v, 4, 10, 2, 51, 0.5)) * 0.25;
  const k = plankVar * (0.86 + 0.14 * grain - knot) * (1 + fine * 0.25);
  return [176 * k, 136 * k, 92 * k];
});

rec.roofTile = (size = 512) => pixelTexture(size, (u, v, x, y) => {
  const cols = 10, rows = 12;
  const row = Math.floor(v * rows);
  const fy = v * rows - row;
  const fxc = u * cols + (row % 2) * 0.5;
  const col = ((Math.floor(fxc) % cols) + cols) % cols;
  const fx = fxc - Math.floor(fxc);
  const bulge = Math.pow(Math.sin(Math.PI * clamp01(fx)), 0.65);
  let shade = 0.6 + 0.4 * bulge;
  if (fy > 0.84) shade *= 0.52 + 0.25 * (1 - fy) / 0.16;
  if (fy < 0.07) shade *= 0.86;
  if (fx < 0.04 || fx > 0.96) shade *= 0.5;
  const varT = 0.82 + 0.34 * hash(col, row, 29);
  const n = (fbm(u, v, 26, 26, 2, 11, 0.5) - 0.5) * 22;
  let r = 174 * shade * varT + n, g = 86 * shade * varT + n * 0.8, b = 58 * shade * varT + n * 0.7;
  const lichen = sstep(0.64, 0.8, fbm(u, v, 5, 5, 3, 53, 0.55)) * 0.5;
  r = lerp(r, 112 * shade, lichen); g = lerp(g, 106 * shade, lichen); b = lerp(b, 78 * shade, lichen);
  return [r, g, b];
});

rec.dirt = (size = 256) => pixelTexture(size, (u, v, x, y) => {
  const big = fbm(u, v, 3, 3, 4, 15, 0.55);
  const fine = fbm(u, v, 26, 26, 2, 27, 0.55);
  const patch = fbm(u, v, 6, 6, 2, 43, 0.5);
  let k = 0.86 + (big - 0.5) * 0.42 + (fine - 0.5) * 0.24 + (patch - 0.5) * 0.2;
  const h = hash(x, y, 21);
  let r = 102 * k, g = 83 * k, b = 60 * k;
  if (h > 0.986) { r += 34; g += 30; b += 24; }
  if (h < 0.045) { r -= 22; g -= 20; b -= 16; }
  return [r, g, b];
});

rec.mud = (size = 256) => pixelTexture(size, (u, v, x, y) => {
  const big = fbm(u, v, 3, 3, 4, 33, 0.55);
  const fine = fbm(u, v, 24, 24, 2, 9, 0.5);
  const wet = sstep(0.48, 0.68, fbm(u, v, 4, 4, 3, 57, 0.55));
  let k = 0.8 + (big - 0.5) * 0.36 + (fine - 0.5) * 0.16;
  let r = 72 * k, g = 61 * k, b = 46 * k;
  r = lerp(r, 46, wet * 0.6); g = lerp(g, 42, wet * 0.6); b = lerp(b, 34, wet * 0.6);
  return [r, g, b];
});

rec.grass = (size = 256) => pixelTexture(size, (u, v, x, y) => {
  const big = fbm(u, v, 3, 3, 3, 19, 0.55);
  const fine = fbm(u, v, 30, 30, 2, 31, 0.55);
  const blade = 0.5 + 0.5 * Math.sin((u * 80 + fbm(u, v, 6, 6, 2, 43, 0.5) * 9) * Math.PI);
  const dry = sstep(0.55, 0.75, fbm(u, v, 4, 4, 3, 61, 0.55));
  const k = 0.74 + (big - 0.5) * 0.4 + (fine - 0.5) * 0.26 + blade * 0.12;
  let r = 62 * k, g = 92 * k, b = 44 * k;
  r = lerp(r, 122 * k, dry * 0.6); g = lerp(g, 112 * k, dry * 0.6); b = lerp(b, 68 * k, dry * 0.6);
  return [r, g, b];
});

rec.gravel = (size = 256) => pixelTexture(size, (u, v, x, y) => {
  const cells = 20;
  const cx = Math.floor(u * cells), cy = Math.floor(v * cells);
  const fx = u * cells - cx, fy = v * cells - cy;
  const edge = Math.min(fx, 1 - fx, fy, 1 - fy) < 0.09 ? 0.62 : 1;
  const varS = 0.76 + 0.42 * hash(cx, cy, 7);
  const n = (fbm(u, v, 30, 30, 2, 5, 0.5) - 0.5) * 22;
  const c = 122 * varS * edge + n;
  return [c * 1.02, c * 0.98, c * 0.9];
});

rec.sandbag = (size = 256) => pixelTexture(size, (u, v, x, y) => {
  const weave = 0.5 + 0.25 * Math.sin(u * Math.PI * 2 * 36) + 0.25 * Math.sin(v * Math.PI * 2 * 36);
  const n = (fbm(u, v, 16, 16, 2, 13, 0.5) - 0.5) * 22;
  const stain = sstep(0.55, 0.82, fbm(u, v, 3, 3, 2, 29, 0.5)) * 26;
  const k = 0.84 + 0.2 * weave;
  return [152 * k + n - stain, 134 * k + n - stain * 0.9, 98 * k + n - stain * 0.8];
});

rec.tarp = (size = 256) => pixelTexture(size, (u, v, x, y) => {
  // netral terang (untuk di-tint): lipatan & kerutan terpal
  const fold = fbm(u, v, 5, 4, 3, 7, 0.55);
  const crease = Math.abs(Math.sin((u * 2.2 + v * 1.6 + fold * 1.8) * Math.PI * 2));
  const fine = fbm(u, v, 28, 28, 2, 19, 0.5);
  const c = 208 + (fold - 0.5) * 34 + (crease - 0.5) * 26 + (fine - 0.5) * 12;
  return [c, c, c];
});

rec.camo = (size = 256) => pixelTexture(size, (u, v, x, y) => {
  const a = fbm(u, v, 3, 3, 3, 5, 0.55);
  const b = fbm(u, v, 5, 5, 3, 17, 0.55);
  const c = fbm(u, v, 9, 9, 2, 31, 0.5);
  const cols = [[44, 52, 34], [74, 82, 50], [104, 98, 66], [30, 34, 26]];
  let idx = 0;
  if (a > 0.56) idx = 2;
  if (b > 0.55) idx = 1;
  if (a < 0.4 && c > 0.5) idx = 3;
  const n = (hash(x, y, 3) - 0.5) * 16;
  const col = cols[idx];
  return [col[0] + n, col[1] + n, col[2] + n];
});

rec.bark = (size = 256) => pixelTexture(size, (u, v, x, y) => {
  const ring = 0.5 + 0.5 * Math.sin(v * Math.PI * 2 * 9 + fbm(u, v, 2, 8, 2, 5, 0.5) * 4);
  const n = (fbm(u, v, 18, 18, 2, 9, 0.5) - 0.5) * 26;
  const k = 0.78 + 0.28 * ring;
  return [112 * k + n, 98 * k + n, 78 * k + n];
});

rec.denim = (size = 128) => pixelTexture(size, (u, v, x, y) => {
  const weave = 0.5 + 0.25 * Math.sin(u * Math.PI * 2 * 40) + 0.25 * Math.sin(v * Math.PI * 2 * 40);
  const c = 74 + weave * 22 + (hash(x, y, 3) - 0.5) * 14;
  return [c * 0.94, c * 0.98, c * 1.06];
});

/* ------------------------------------------------------------------ */
/*  Tekstur foliage (canvas RGBA, gambar tangan via 2D canvas)         */
/* ------------------------------------------------------------------ */

function leafBlob(ctx, x, y, rx, ry, rot, col, alpha = 1) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(rot);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = col;
  ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawPalmCrown() {
  const S = 512, c = makeCanvas(S), ctx = c.getContext('2d');
  ctx.clearRect(0, 0, S, S);
  const cx = S / 2, cy = S / 2;
  const rng = (() => { let s = 1337; return () => { s = (Math.imul(s, 1664525) + 1013904223) | 0; return (s >>> 0) / 4294967295; }; })();
  const greens = ['#2c4423', '#365129', '#243a1f', '#41602e', '#1e3220'];
  const fronds = 17;
  for (let f = 0; f < fronds; f++) {
    const ang = (f / fronds) * Math.PI * 2 + (rng() - 0.5) * 0.25;
    const len = S * (0.36 + rng() * 0.13);
    const droop = 0.16 + rng() * 0.16;
    const dx = Math.cos(ang), dy = Math.sin(ang);
    // tulang daun melengkung
    let px = cx, py = cy;
    const steps = 26;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const curve = Math.sin(t * Math.PI) * 0.18 * len;
      const nx = cx + dx * len * t - dy * curve;
      const ny = cy + dy * len * t + dx * curve + droop * len * t * t;
      // anak daun menyirip
      const leaflet = len * 0.22 * Math.sin(Math.PI * Math.min(1, t * 1.08));
      const shade = greens[(f + (i % 3)) % greens.length];
      ctx.strokeStyle = shade;
      ctx.lineWidth = 5.5 * (1 - t * 0.55);
      ctx.lineCap = 'round';
      for (const sgn of [-1, 1]) {
        const a2 = ang + sgn * (0.95 - t * 0.25);
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + Math.cos(a2) * leaflet, py + Math.sin(a2) * leaflet + 6);
        ctx.stroke();
      }
      ctx.strokeStyle = '#1c2d18';
      ctx.lineWidth = 3.2 * (1 - t * 0.6);
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(nx, ny); ctx.stroke();
      px = nx; py = ny;
    }
    // ujung daun
    leafBlob(ctx, px, py, 11, 5, ang + Math.PI / 2, greens[f % greens.length]);
  }
  ctx.fillStyle = '#25341c';
  ctx.beginPath(); ctx.arc(cx, cy, S * 0.055, 0, Math.PI * 2); ctx.fill();
  return c;
}

function drawBananaLeaf() {
  const S = 512, c = makeCanvas(S), ctx = c.getContext('2d');
  const rng = (() => { let s = 4242; return () => { s = (Math.imul(s, 1664525) + 1013904223) | 0; return (s >>> 0) / 4294967295; }; })();
  const shades = ['#35592b', '#426b32', '#2b4a25', '#4c7638'];
  for (let i = 0; i < 7; i++) {
    const ang = -Math.PI * 0.95 + i * 0.33 + (rng() - 0.5) * 0.2;
    const len = S * (0.34 + rng() * 0.1);
    const ox = S / 2, oy = S * 0.66;
    ctx.save();
    ctx.translate(ox, oy); ctx.rotate(ang + Math.PI / 2);
    const wMax = len * 0.3;
    const grad = ctx.createLinearGradient(0, 0, 0, -len);
    grad.addColorStop(0, '#2b4724'); grad.addColorStop(0.5, shades[i % shades.length]); grad.addColorStop(1, '#4a7034');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(wMax, -len * 0.25, wMax * 0.9, -len * 0.78, 0, -len);
    ctx.bezierCurveTo(-wMax * 0.9, -len * 0.78, -wMax, -len * 0.25, 0, 0);
    ctx.fill();
    ctx.strokeStyle = 'rgba(20,36,16,0.75)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -len); ctx.stroke();
    ctx.strokeStyle = 'rgba(20,36,16,0.32)'; ctx.lineWidth = 2;
    for (let k = 1; k < 11; k++) {
      const y = -len * (k / 12);
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(wMax * 0.75 * Math.sin(Math.PI * k / 12), y - len * 0.08); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(-wMax * 0.75 * Math.sin(Math.PI * k / 12), y - len * 0.08); ctx.stroke();
    }
    ctx.restore();
  }
  return c;
}

function drawTreeCrown() {
  const S = 512, c = makeCanvas(S), ctx = c.getContext('2d');
  const rng = (() => { let s = 777; return () => { s = (Math.imul(s, 1664525) + 1013904223) | 0; return (s >>> 0) / 4294967295; }; })();
  const greens = ['#243a20', '#2e4926', '#38562b', '#436331', '#1d301d', '#4c6b35'];
  const cx = S / 2, cy = S * 0.5;
  // gumpalan daun dari belakang ke depan
  for (let i = 0; i < 190; i++) {
    const a = rng() * Math.PI * 2;
    const r = Math.sqrt(rng());
    const px = cx + Math.cos(a) * r * S * 0.4;
    const py = cy + Math.sin(a) * r * S * 0.36;
    const sz = 10 + rng() * 24;
    const depth = r;
    let col = greens[Math.floor(rng() * greens.length)];
    if (depth > 0.72) col = greens[4 + (i % 2)];
    leafBlob(ctx, px, py, sz, sz * (0.55 + rng() * 0.3), rng() * Math.PI, col, 0.92);
  }
  for (let i = 0; i < 80; i++) {
    const a = rng() * Math.PI * 2, r = Math.sqrt(rng()) * S * 0.34;
    leafBlob(ctx, cx + Math.cos(a) * r - 20, cy + Math.sin(a) * r - 28, 8 + rng() * 14, 5 + rng() * 8, rng() * Math.PI, i % 3 === 0 ? '#5b7a3c' : '#3e5c2f', 0.8);
  }
  return c;
}

function drawGrassTuft() {
  const S = 256, c = makeCanvas(S), ctx = c.getContext('2d');
  const rng = (() => { let s = 99; return () => { s = (Math.imul(s, 1664525) + 1013904223) | 0; return (s >>> 0) / 4294967295; }; })();
  const cols = ['#4f6b34', '#5f7c3c', '#748c48', '#3f5a2d', '#8a9550'];
  ctx.lineCap = 'round';
  for (let i = 0; i < 46; i++) {
    const bx = S * (0.3 + rng() * 0.4);
    const h = S * (0.35 + rng() * 0.55);
    const bend = (rng() - 0.5) * S * 0.5;
    ctx.strokeStyle = cols[Math.floor(rng() * cols.length)];
    ctx.lineWidth = 2.5 + rng() * 3.5;
    ctx.beginPath();
    ctx.moveTo(bx, S);
    ctx.quadraticCurveTo(bx + bend * 0.3, S - h * 0.55, bx + bend, S - h);
    ctx.stroke();
  }
  return c;
}

function drawRiceTuft() {
  const S = 256, c = makeCanvas(S), ctx = c.getContext('2d');
  const rng = (() => { let s = 555; return () => { s = (Math.imul(s, 1664525) + 1013904223) | 0; return (s >>> 0) / 4294967295; }; })();
  const cols = ['#7f8c3f', '#93a04b', '#6d7d36', '#a7a957', '#5f7433'];
  ctx.lineCap = 'round';
  for (let i = 0; i < 56; i++) {
    const bx = S * (0.28 + rng() * 0.44);
    const h = S * (0.4 + rng() * 0.55);
    const bend = (rng() - 0.5) * S * 0.42;
    ctx.strokeStyle = cols[Math.floor(rng() * cols.length)];
    ctx.lineWidth = 2.2 + rng() * 2.4;
    ctx.beginPath();
    ctx.moveTo(bx, S);
    ctx.quadraticCurveTo(bx + bend * 0.2, S - h * 0.6, bx + bend, S - h);
    ctx.stroke();
    // bulir padi
    if (rng() > 0.55) {
      ctx.fillStyle = '#c2b263';
      ctx.beginPath(); ctx.ellipse(bx + bend, S - h, 3.2, 8, bend * 0.01, 0, Math.PI * 2); ctx.fill();
    }
  }
  return c;
}

/* ------------------------------------------------------------------ */
/*  Registry                                                           */
/* ------------------------------------------------------------------ */

export function generateTextures() {
  const T = {};
  T.concrete = toTexture(rec.concrete(256));
  T.plaster = toTexture(rec.plaster(256));
  T.asphalt = toTexture(rec.asphalt(256));
  T.brick = toTexture(rec.brick(512));
  T.corrugated = toTexture(rec.corrugated(256, false));
  T.corrugatedRust = toTexture(rec.corrugated(256, true));
  T.metalPaint = toTexture(rec.metalPaint(256));
  T.steel = toTexture(rec.steel(256));
  T.wood = toTexture(rec.wood(256));
  T.roofTile = toTexture(rec.roofTile(512));
  T.dirt = toTexture(rec.dirt(256));
  T.mud = toTexture(rec.mud(256));
  T.grass = toTexture(rec.grass(256));
  T.gravel = toTexture(rec.gravel(256));
  T.sandbag = toTexture(rec.sandbag(256));
  T.tarp = toTexture(rec.tarp(256));
  T.camo = toTexture(rec.camo(256));
  T.bark = toTexture(rec.bark(256));
  T.denim = toTexture(rec.denim(128));
  T.leafPalm = toTexture(drawPalmCrown(), { alpha: true, repeat: false, aniso: 2 });
  T.leafBanana = toTexture(drawBananaLeaf(), { alpha: true, repeat: false, aniso: 2 });
  T.leafTree = toTexture(drawTreeCrown(), { alpha: true, repeat: false, aniso: 2 });
  T.grassTuft = toTexture(drawGrassTuft(), { alpha: true, repeat: false, aniso: 2 });
  T.riceTuft = toTexture(drawRiceTuft(), { alpha: true, repeat: false, aniso: 2 });
  // peta variasi kekasaran / grain (tileable fbm) + normal air bergelombang
  const roughCv = pixelTexture(256, (u, v) => {
    const a = fbm(u, v, 4, 4, 4, 71);
    const b = fbm(u, v, 13, 13, 2, 173);
    const val = Math.round((0.6 + 0.4 * a) * (0.82 + 0.18 * b) * 255);
    return [val, val, val];
  });
  T.rough = toTexture(roughCv, { aniso: 2 });
  T.rough.colorSpace = THREE.NoColorSpace;
  T.detail = T.rough;
  const wnCv = pixelTexture(128, (u, v) => {
    const e = 1 / 128;
    const h = (x, y) => fbm(x, y, 5, 5, 3, 211);
    const nx = -(h(u + e, v) - h(u - e, v)) * 4.2;
    const ny = -(h(u, v + e) - h(u, v - e)) * 4.2;
    const nz = 1, l = Math.hypot(nx, ny, nz);
    return [Math.round((nx / l * 0.5 + 0.5) * 255), Math.round((ny / l * 0.5 + 0.5) * 255), Math.round((nz / l * 0.5 + 0.5) * 255)];
  });
  T.waterNormal = toTexture(wnCv, { aniso: 2 });
  T.waterNormal.colorSpace = THREE.NoColorSpace;
  return T;
}

export function makeSoftParticleTexture(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)') {
  const c = makeCanvas(64);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, inner); g.addColorStop(0.4, inner.replace(/[\d.]+\)$/, '0.55)')); g.addColorStop(1, outer);
  ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
