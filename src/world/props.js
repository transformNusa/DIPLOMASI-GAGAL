// props.js — perakit properti siap pakai untuk map (semua dari primitif kit).
// Semua fungsi: (b, x, z, opts). Rotasi memakai radian; rotY=0 menghadap +Z (selatan).
import { D2R } from './kit.js';

const TAU = Math.PI * 2;

/** Anchor lokal: ubah koordinat lokal (lx,lz) ke dunia berdasarkan yaw. */
export function anchor(x, z, rotY = 0) {
  const c = Math.cos(rotY), s = Math.sin(rotY);
  return {
    x, z, rotY,
    at(lx, lz) { return [x + lx * c + lz * s, z - lx * s + lz * c]; },
  };
}

function rngOf(seed) {
  let s = seed | 0;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) | 0; return (s >>> 0) / 4294967295; };
}

/* ------------------------------------------------------------------ */
/*  Vegetasi                                                           */
/* ------------------------------------------------------------------ */

/** Pohon kelapa. collider default aktif (batang). */
export function palm(b, x, z, opts = {}) {
  const s = opts.s ?? 1, h = opts.h ?? 6.6 * s, y = opts.y ?? 0;
  const lean = opts.lean ?? 0;
  const lx = Math.sin(lean) * h * 0.5, lz = 0;
  b.cyl(0.12 * s, 0.22 * s, h, 'bark', x, z, y, { seg: 8, rz: lean, collider: opts.col !== false, tag: 'tree' });
  const tx = x + lx, tz = z + lz, ty = y + h * Math.cos(lean) + 0.1;
  const cs = 4.6 * s;
  b.card(cs, cs, 'leafPalm', tx, ty, tz, { rotY: 0.3 });
  b.card(cs, cs, 'leafPalm', tx, ty, tz, { rotY: 0.3 + Math.PI / 2 });
  b.card(cs * 0.82, cs * 0.82, 'leafPalm', tx, ty - 0.15, tz, { rotY: 0.3 + Math.PI / 4, rx: -0.22 });
  // pelepah kering menggantung
  b.deco(0.1, 0.9 * s, 0.1, 'woodDark', tx + 0.2 * s, tz + 0.15 * s, ty - 0.8 * s, { rx: 0.5, rz: 0.3 });
}

/** Rumpun pisang. */
export function banana(b, x, z, opts = {}) {
  const s = opts.s ?? 1, y = opts.y ?? 0;
  const rng = rngOf(opts.seed ?? Math.round(x * 37 + z * 91 + 11));
  const n = opts.n ?? 2;
  for (let i = 0; i < n; i++) {
    const ox = (rng() - 0.5) * 0.9 * s, oz = (rng() - 0.5) * 0.9 * s;
    const sh = (1.5 + rng() * 0.7) * s;
    b.cyl(0.07 * s, 0.11 * s, sh, 'bamboo', x + ox, z + oz, y, { seg: 7, rx: (rng() - 0.5) * 0.25, rz: (rng() - 0.5) * 0.25 });
    const cw = (2.6 + rng() * 0.5) * s;
    const ry = rng() * TAU;
    b.card(cw, cw, 'leafBanana', x + ox, y + sh + cw * 0.28, z + oz, { rotY: ry });
    b.card(cw, cw, 'leafBanana', x + ox, y + sh + cw * 0.28, z + oz, { rotY: ry + Math.PI / 2 });
  }
}

/** Pohon peneduh umum (tajuk bulat). collider default aktif. */
export function tree(b, x, z, opts = {}) {
  const s = opts.s ?? 1, h = opts.h ?? 3.4 * s, y = opts.y ?? 0;
  b.cyl(0.18 * s, 0.3 * s, h, 'bark', x, z, y, { seg: 8, collider: opts.col !== false, tag: 'tree' });
  const top = y + h + 1.5 * s;
  const cs = (opts.crown ?? 5.6) * s;
  for (let k = 0; k < 3; k++) b.card(cs, cs, 'leafTree', x, top, z, { rotY: k * Math.PI / 3 + 0.2 });
  b.card(cs, cs, 'leafTree', x, top + 0.25 * s, z, { rx: -Math.PI / 2, rotY: 0.4 });
  // cabang
  b.cyl(0.07 * s, 0.12 * s, 1.6 * s, 'bark', x + 0.55 * s, z + 0.2 * s, y + h - 0.4 * s, { rz: -0.7, seg: 6 });
  b.cyl(0.07 * s, 0.12 * s, 1.5 * s, 'bark', x - 0.5 * s, z - 0.25 * s, y + h - 0.5 * s, { rz: 0.75, rx: 0.3, seg: 6 });
}

/** Rumpun bambu. */
export function bambooClump(b, x, z, opts = {}) {
  const s = opts.s ?? 1, y = opts.y ?? 0;
  const rng = rngOf(opts.seed ?? Math.round(x * 53 + z * 17 + 5));
  const n = opts.n ?? 9;
  for (let i = 0; i < n; i++) {
    const ox = (rng() - 0.5) * 1.1 * s, oz = (rng() - 0.5) * 1.1 * s;
    const h = (4.2 + rng() * 2.8) * s;
    const tiltX = (rng() - 0.5) * 0.2, tiltZ = (rng() - 0.5) * 0.2;
    b.cyl(0.035 * s, 0.075 * s, h, 'bamboo', x + ox, z + oz, y, { seg: 6, rx: tiltX, rz: tiltZ });
    if (i % 2 === 0) {
      const cw = (2.0 + rng() * 0.7) * s;
      const topX = x + ox - Math.sin(tiltZ) * h * 0.5, topZ = z + oz + Math.sin(tiltX) * h * 0.5;
      b.card(cw, cw, 'leafTree', topX, y + h * 0.88, topZ, { rotY: rng() * TAU });
    }
  }
  if (opts.col) b.collider(0.9 * s, 0.9 * s, 2.2, x, z, y, { tag: 'bamboo' });
}

/** Petak padi: hamparan lumpur + rumpun padi (card). Tidak ada collider. */
export function ricePatch(b, x, z, w, d, opts = {}) {
  const y = opts.y ?? 0;
  const plotRot = opts.plotRot || 0;
  const rng = rngOf(opts.seed ?? Math.round(x * 13 + z * 29 + 3));
  // plotRot memutar seluruh petak (tanah + rumpun) agar sawah tidak berbentuk grid.
  b.plane(w, d, opts.soil || 'riceSoil', x, z, y + 0.015, plotRot ? { rotY: plotRot } : {});
  const sx = opts.spacing ?? 0.62, sz = opts.spacing ?? 0.68;
  const cw = opts.cardW ?? 0.82, ch = opts.cardH ?? 0.78;
  const nx = Math.floor(w / sx), nz = Math.floor(d / sz);
  const x0 = x - (nx * sx) / 2 + sx / 2, z0 = z - (nz * sz) / 2 + sz / 2;
  const cr = Math.cos(plotRot), sr = Math.sin(plotRot);
  for (let iz = 0; iz < nz; iz++) {
    for (let ix = 0; ix < nx; ix++) {
      if (rng() < (opts.gap ?? 0.035)) continue;
      const lx = x0 + ix * sx + (rng() - 0.5) * 0.2 - x;
      const lz = z0 + iz * sz + (rng() - 0.5) * 0.2 - z;
      const px = plotRot ? x + lx * cr + lz * sr : x0 + ix * sx + (rng() - 0.5) * 0.2;
      const pz = plotRot ? z - lx * sr + lz * cr : z0 + iz * sz + (rng() - 0.5) * 0.2;
      const ry = (rng() - 0.5) * 0.9 + (opts.rotY || 0);
      const hs = 0.88 + rng() * 0.24;
      const cy = y + (ch * hs) / 2 - 0.02;
      b.card(cw * hs, ch * hs, 'riceTuft', px, cy, pz, { rotY: ry });
      b.card(cw * hs, ch * hs, 'riceTuft', px, cy, pz, { rotY: ry + Math.PI / 2 });
    }
  }
}

/** Sebaran rumput liar (card). Tidak ada collider. */
export function grassTufts(b, x, z, w, d, count = 20, opts = {}) {
  const y = opts.y ?? 0;
  const rng = rngOf(opts.seed ?? Math.round(x * 7 + z * 11 + 1));
  const cw = opts.cardW ?? 0.72, ch = opts.cardH ?? 0.46;
  for (let i = 0; i < count; i++) {
    const px = x + (rng() - 0.5) * w, pz = z + (rng() - 0.5) * d;
    const s = 0.75 + rng() * 0.6;
    b.card(cw * s, ch * s, opts.mat || 'grassTuft', px, y + (ch * s) / 2, pz, { rotY: rng() * TAU });
  }
}

/* ------------------------------------------------------------------ */
/*  Krop / penghalang kecil                                            */
/* ------------------------------------------------------------------ */

/** Peti kayu. */
export function crate(b, x, z, opts = {}) {
  const s = opts.s ?? 0.9, y = opts.y ?? 0, ry = opts.rotY || 0;
  const A = anchor(x, z, ry);
  b.box(s, s, s, opts.mat || 'woodDark', x, z, y, { rotY: ry, tag: 'cover' });
  const t = 0.055 * s;
  // rangka vertikal & palang
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const [px, pz] = A.at(dx * (s / 2 - t / 2), dz * (s / 2 - t / 2));
    b.deco(t, s + 0.02, t, opts.trim || 'wood', px, pz, y, { rotY: ry });
  }
  for (const dz of [-1, 1]) {
    const [px, pz] = A.at(0, dz * (s / 2 + 0.012));
    b.deco(s, 0.07 * s, 0.03, opts.trim || 'wood', px, pz, y + s * 0.08, { rotY: ry });
    b.deco(s, 0.07 * s, 0.03, opts.trim || 'wood', px, pz, y + s * 0.85, { rotY: ry });
    b.deco(0.08 * s, s * 0.95, 0.03, opts.trim || 'wood', px, pz, y + s * 0.03, { rotY: ry, rz: 0.72 });
  }
}

/** Tumpukan peti (piramida sederhana). */
export function crateStack(b, x, z, opts = {}) {
  const ry = opts.rotY || 0, s = opts.s ?? 0.9, y = opts.y ?? 0;
  crate(b, x, z, { s, rotY: ry, y, mat: opts.mat });
  const A = anchor(x, z, ry);
  const [x2, z2] = A.at(s * 0.98, 0.05);
  crate(b, x2, z2, { s, rotY: ry + 0.08, y, mat: opts.mat });
  const [x3, z3] = A.at(s * 0.5, 0.02);
  crate(b, x3, z3, { s: s * 0.95, rotY: ry - 0.06, y: y + s, mat: opts.mat });
  if (opts.three) { const [x4, z4] = A.at(-s * 0.5, -s * 0.02); crate(b, x4, z4, { s, rotY: ry + 0.03, y, mat: opts.mat }); }
}

/** Drum / tong minyak. collider aktif. */
export function barrel(b, x, z, opts = {}) {
  const y = opts.y ?? 0, h = opts.h ?? 0.9, r = opts.r ?? 0.3;
  const mat = opts.mat || 'paintBlue';
  b.cyl(r, r, h, mat, x, z, y, { seg: 12, collider: true, tag: 'cover' });
  b.deco(r * 1.04, 0.035, r * 1.04, mat, x, z, y + h - 0.05, {});
  if (!opts.noTop) b.deco(r * 0.92, 0.02, r * 0.92, 'metalDark', x, z, y + h - 0.015, {});
}

/** Karung pasir: dinding rendah (rotY sebaiknya kelipatan 90°). */
export function sandbags(b, x, z, opts = {}) {
  const w = opts.w ?? 2.6, h = opts.h ?? 1.05, y = opts.y ?? 0, ry = opts.rotY || 0;
  const A = anchor(x, z, ry);
  const rows = Math.max(1, Math.round(h / 0.24));
  const bw = 0.52, bh = 0.23, bd = 0.4;
  const n = Math.max(1, Math.round(w / bw));
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * bw * 0.5;
    const cnt = (r % 2) ? n - 1 : n;
    const start = -((cnt - 1) * bw) / 2;
    for (let i = 0; i < cnt; i++) {
      const [px, pz] = A.at(start + i * bw + (r % 2 ? 0 : 0), 0);
      b.deco(bw - 0.025, bh - 0.015, bd, opts.mat || 'sandbag', px, pz, y + r * (bh + 0.005), { rotY: ry + ((i + r) % 2 ? 0.04 : -0.04) });
    }
  }
  // collider padat (AABB; asumsikan ry kelipatan 90°)
  const c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry));
  const hx = (w * c + 0.44 * s) / 2, hz = (w * s + 0.44 * c) / 2;
  b.colliders.push({ minX: x - hx, maxX: x + hx, minZ: z - hz, maxZ: z + hz, minY: y, maxY: y + rows * (bh + 0.005), tag: 'cover' });
}

/** Pembatas beton (jersey barrier). rotY kelipatan 90° disarankan. */
export function barrier(b, x, z, opts = {}) {
  const len = opts.len ?? 2.2, y = opts.y ?? 0, ry = opts.rotY || 0;
  b.box(len, 0.95, opts.d ?? 0.5, opts.mat || 'concrete', x, z, y, { rotY: ry, tag: 'cover' });
  b.deco(len, 0.2, 0.62, opts.mat || 'concrete', x, z, y, { rotY: ry });
  b.deco(len * 0.98, 0.12, 0.2, 'paintYellow', x, z, y + 0.94, { rotY: ry });
}

/* ------------------------------------------------------------------ */
/*  Bangunan                                                           */
/* ------------------------------------------------------------------ */

/** Rumah kampung beratap pelana + teras + jendela. Body solid. */
export function house(b, x, z, opts = {}) {
  const w = opts.w ?? 6, d = opts.d ?? 5, h = opts.h ?? 3.0, y = opts.y ?? 0;
  const ry = opts.rotY || 0;
  const wall = opts.wall || 'plaster';
  const roofMat = opts.roof || 'roofTile';
  const rise = opts.rise ?? d * 0.3;
  const A = anchor(x, z, ry);
  b.box(w, h, d, wall, x, z, y, { rotY: ry, tag: 'building' });
  // --- atap pelana ---
  const over = 0.45;
  const halfD = d / 2 + over;
  const rise2 = rise * halfD / (d / 2);
  const ang = Math.atan2(rise2, halfD);
  const slopeLen = Math.hypot(halfD, rise2);
  const yRidge = y + h + rise;
  for (const sgn of [1, -1]) {
    const [rx, rz] = A.at(0, sgn * halfD / 2);
    b.deco(w + 0.8, 0.11, slopeLen, roofMat, rx, rz, yRidge - rise2 / 2, { rotY: ry, rx: sgn * ang });
  }
  // bubungan
  const [bx, bz] = A.at(0, 0);
  b.deco(w + 0.9, 0.1, 0.22, opts.ridge || 'woodDark', bx, bz, yRidge - 0.02, { rotY: ry });
  // segitiga atap (penutup celah)
  for (const sx of [-1, 1]) {
    const [gx, gz] = A.at(sx * (w / 2 - 0.05), 0);
    b.deco(0.1, rise * 0.78, d * 0.5, wall, gx, gz, y + h, { rotY: ry });
  }
  // --- fasad depan (lokal +Z) ---
  const fz = d / 2 + 0.035;
  const doorOff = (opts.doorOff ?? -w * 0.18);
  {
    const [px, pz] = A.at(doorOff, fz);
    b.deco(1.14, 2.14, 0.07, 'woodDark', px, pz, y, { rotY: ry });
    const [dx, dz] = A.at(doorOff, fz + 0.03);
    b.deco(0.94, 1.98, 0.06, opts.door || 'woodRed', dx, dz, y + 0.06, { rotY: ry });
    const [sx, sz] = A.at(doorOff, d / 2 + 0.35);
    b.box(1.4, 0.14, 0.6, 'concrete', sx, sz, y, { rotY: ry, tag: 'step' });
  }
  const winOffs = opts.windows ?? [w * 0.22];
  for (const wx of winOffs) {
    for (const wz of [fz]) {
      const [px, pz] = A.at(wx, wz);
      b.deco(1.14, 1.14, 0.05, 'woodDark', px, pz, y + 1.22, { rotY: ry });
      const lit = (opts.litSeed ?? 1) % 2 === 0 && wx > 0;
      const [gx, gz] = A.at(wx, wz + 0.02);
      b.deco(0.94, 0.94, 0.05, lit ? 'windowLit' : (opts.glass || 'glass'), gx, gz, y + 1.32, { rotY: ry });
      // palang jendela
      const [vx, vz] = A.at(wx, wz + 0.05);
      b.deco(0.055, 0.94, 0.04, 'woodDark', vx, vz, y + 1.32, { rotY: ry });
    }
  }
  // jendela samping
  for (const sx of [-1, 1]) {
    const sideYaw = ry + sx * Math.PI / 2;
    const [px, pz] = A.at(sx * (w / 2 + 0.035), 0);
    b.deco(1.14, 1.14, 0.05, 'woodDark', px, pz, y + 1.22, { rotY: sideYaw });
    const [gx, gz] = A.at(sx * (w / 2 + 0.05), 0);
    b.deco(0.94, 0.94, 0.05, opts.glass || 'glass', gx, gz, y + 1.32, { rotY: sideYaw });
  }
  // --- teras ---
  if (opts.porch !== false) {
    const aw = opts.porchW ?? 2.6, ad = 1.35;
    const [ax2, az2] = A.at(doorOff, d / 2 + ad / 2 - 0.05);
    b.deco(aw, 0.09, ad + 0.2, opts.awning || 'corrugated', ax2, az2, y + 2.62, { rotY: ry, rx: 0.2 });
    for (const sx of [-1, 1]) {
      const [px, pz] = A.at(doorOff + sx * (aw / 2 - 0.12), d / 2 + ad - 0.12);
      b.deco(0.09, 2.42, 0.09, 'woodDark', px, pz, y, { rotY: ry });
    }
  }
  return { w, d, h, y };
}

/** Ruko / bangunan kota multi-lantai dengan rolling door, jendela, papan nama. */
export function shophouse(b, x, z, opts = {}) {
  const w = opts.w ?? 7.5, d = opts.d ?? 8, floors = opts.floors ?? 3, fh = 3.1;
  const h = floors * fh, y = opts.y ?? 0;
  const ry = opts.rotY || 0;
  const wall = opts.wall || 'concrete';
  const A = anchor(x, z, ry);
  b.box(w, h, d, wall, x, z, y, { rotY: ry, tag: 'building' });
  // atap datar + parapet
  const [rx, rz] = A.at(0, 0);
  b.deco(w + 0.15, 0.18, d + 0.15, 'concreteDark', rx, rz, y + h, { rotY: ry });
  for (const [lx, lz, pw, pd] of [[0, d / 2, w + 0.2, 0.22], [0, -d / 2, w + 0.2, 0.22], [w / 2, 0, 0.22, d + 0.2], [-w / 2, 0, 0.22, d + 0.2]]) {
    const [px, pz] = A.at(lx, lz);
    b.deco(pw, 0.55, pd, wall, px, pz, y + h + 0.15, { rotY: ry });
  }
  // fasad depan
  const fz = d / 2 + 0.045;
  const doorW = Math.min(3.2, w * 0.42);
  const col = opts.shutter || 'paintBlack';
  // rolling door
  {
    const [px, pz] = A.at(-w * 0.14, fz);
    b.deco(doorW, 2.55, 0.07, col, px, pz, y + 0.02, { rotY: ry });
    for (let i = 1; i < 7; i++) {
      const [lx, lz] = A.at(-w * 0.14, fz + 0.045);
      b.deco(doorW - 0.08, 0.035, 0.02, 'metalGray', lx, lz, y + i * 0.36, { rotY: ry });
    }
    const [fx2, fz2] = A.at(-w * 0.14, fz + 0.02);
    b.deco(doorW + 0.22, 2.75, 0.06, 'metalDark', fx2, fz2, y, { rotY: ry });
  }
  // pintu samping kaca
  {
    const px = w * 0.28;
    const [gx, gz] = A.at(px, fz);
    b.deco(1.1, 2.3, 0.06, 'metalDark', gx, gz, y + 0.02, { rotY: ry });
    const [dx, dz] = A.at(px, fz + 0.035);
    b.deco(0.92, 2.1, 0.05, 'glass', dx, dz, y + 0.12, { rotY: ry });
  }
  // papan nama
  if (opts.sign) {
    const [sx, sz] = A.at(0, d / 2 + 0.12);
    b.sign(opts.sign, {
      x: sx, z: sz, y: y + fh - 0.2, w: opts.signW ?? w * 0.78, h: 0.78, rotY: ry,
      bg: opts.signBg ?? '#d9d2bf', fg: opts.signFg ?? '#1f221d',
      accent: opts.signAccent, seed: (opts.seed ?? 3) + 1,
    });
  }
  // kanopi
  {
    const [cx, cz] = A.at(0, d / 2 + 0.55);
    b.deco(w + 0.3, 0.08, 1.15, opts.awning || 'corrugatedRust', cx, cz, y + fh - 0.62, { rotY: ry, rx: 0.2 });
  }
  // jendela lantai atas
  const cols = w > 6.5 ? 3 : 2;
  const rng = rngOf((opts.seed ?? 3) * 97 + 13);
  for (let f = 1; f < floors; f++) {
    for (let c = 0; c < cols; c++) {
      const lx = -w / 2 + (c + 0.5) * (w / cols);
      const wy = y + f * fh + 0.95;
      const [px, pz] = A.at(lx, fz + 0.02);
      b.deco(1.36, 1.5, 0.07, 'concreteDark', px, pz, wy - 0.1, { rotY: ry });
      const r = rng();
      const gmat = r > 0.78 ? 'windowLit' : r > 0.6 ? 'windowLitCool' : 'glass';
      const [gx, gz] = A.at(lx, fz + 0.05);
      b.deco(1.14, 1.28, 0.06, gmat, gx, gz, wy, { rotY: ry });
      // kusen
      const [mx, mz] = A.at(lx, fz + 0.075);
      b.deco(0.06, 1.28, 0.03, 'metalDark', mx, mz, wy, { rotY: ry });
      b.deco(1.14, 0.05, 0.03, 'metalDark', mx, mz, wy + 0.62, { rotY: ry });
    }
    // AC unit
    if (f === 1 || rng() > 0.5) {
      const [ax2, az2] = A.at(w * (rng() > 0.5 ? 0.36 : -0.36), fz + 0.2);
      b.deco(0.8, 0.5, 0.36, 'paintWhite', ax2, az2, y + f * fh + 0.35, { rotY: ry });
    }
  }
  // sisi samping: beberapa jendela
  for (const side of [-1, 1]) {
    for (let f = 1; f < floors; f++) {
      const sideYaw = ry + side * Math.PI / 2;
      for (const lz of [-d * 0.2, d * 0.2]) {
        const [px, pz] = A.at(side * (w / 2 + 0.04), lz);
        b.deco(1.2, 1.3, 0.05, 'concreteDark', px, pz, y + f * fh + 0.95, { rotY: sideYaw });
        const [gx, gz] = A.at(side * (w / 2 + 0.065), lz);
        b.deco(0.98, 1.08, 0.05, 'glass', gx, gz, y + f * fh + 1.06, { rotY: sideYaw });
      }
    }
  }
  // tandon atap
  const [tx, tz] = A.at(w * 0.2, -d * 0.15);
  b.cyl(0.55, 0.55, 1.1, 'paintOrange', tx, tz, y + h + 0.15, { seg: 10 });
  return { w, d, h, y };
}

/* ------------------------------------------------------------------ */
/*  Kendaraan                                                          */
/* ------------------------------------------------------------------ */

function wheel(b, A, lx, lz, r, y, width = 0.24) {
  const [px, pz] = A.at(lx, lz);
  b.cyl(r, r, width, 'rubber', px, pz, y + r - width / 2, { seg: 14, rotZ: Math.PI / 2, rotY: A.rotY });
  const [hx, hz] = A.at(lx, lz);
  const c = Math.cos(A.rotY), s = Math.sin(A.rotY);
  b.cyl(r * 0.52, r * 0.52, width + 0.03, 'metalGray', hx, hz, y + r - width / 2, { seg: 10, rotZ: Math.PI / 2, rotY: A.rotY });
}

/** Angkot / minibus kota. Hadap lokal +X; rotY sebaiknya 0/90/180/270°. */
export function angkot(b, x, z, opts = {}) {
  const y = opts.y ?? 0, ry = opts.rotY || 0;
  const col = opts.color || 'paintBlue';
  const A = anchor(x, z, ry);
  const L = 4.15, Wd = 1.76;
  // collider penuh
  const c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry));
  const hx = (L * c + Wd * s) / 2, hz = (L * s + Wd * c) / 2;
  b.colliders.push({ minX: x - hx, maxX: x + hx, minZ: z - hz, maxZ: z + hz, minY: y, maxY: y + 1.95, tag: 'vehicle' });
  // badan bawah
  b.deco(L, 0.92, Wd, col, x, z, y + 0.38, { rotY: ry });
  // kabin atas
  b.deco(L - 0.25, 0.72, Wd - 0.06, col, x, z, y + 1.3, { rotY: ry });
  // atap
  b.deco(L - 0.1, 0.08, Wd - 0.02, 'paintWhite', x, z, y + 2.02, { rotY: ry });
  b.deco(L * 0.5, 0.1, Wd * 0.55, opts.roofMat || 'metalDark', x, z, y + 2.1, { rotY: ry });
  // jendela samping (pita kaca)
  for (const side of [-1, 1]) {
    const [gx, gz] = A.at(-0.1, side * (Wd / 2 - 0.01));
    b.deco(L - 1.1, 0.5, 0.05, 'glass', gx, gz, y + 1.4, { rotY: ry });
    const [px, pz] = A.at(0.55, side * (Wd / 2 + 0.012));
    b.deco(0.07, 0.72, 0.05, col, px, pz, y + 1.3, { rotY: ry });
  }
  // kaca depan & belakang
  for (const sgn of [-1, 1]) {
    const [gx, gz] = A.at(sgn * (L / 2 - 0.06), 0);
    b.deco(0.06, 0.5, Wd - 0.28, 'glass', gx, gz, y + 1.4, { rotY: ry });
  }
  // lampu
  for (const side of [-1, 1]) {
    const [ax2, az2] = A.at(L / 2 + 0.01, side * 0.58);
    b.deco(0.06, 0.16, 0.26, 'lampWhite', ax2, az2, y + 0.72, { rotY: ry });
    const [bx, bz] = A.at(-L / 2 - 0.01, side * 0.58);
    b.deco(0.06, 0.14, 0.24, 'lampRed', bx, bz, y + 0.72, { rotY: ry });
  }
  b.deco(L + 0.08, 0.16, Wd + 0.04, 'metalDark', x, z, y + 0.3, { rotY: ry });
  wheel(b, A, L * 0.31, Wd / 2 - 0.05, 0.34, y);
  wheel(b, A, L * 0.31, -Wd / 2 + 0.05, 0.34, y);
  wheel(b, A, -L * 0.31, Wd / 2 - 0.05, 0.34, y);
  wheel(b, A, -L * 0.31, -Wd / 2 + 0.05, 0.34, y);
}

/** Pikap / mobil bak. Hadap lokal +X. */
export function pickup(b, x, z, opts = {}) {
  const y = opts.y ?? 0, ry = opts.rotY || 0;
  const col = opts.color || 'paintWhite';
  const A = anchor(x, z, ry);
  const L = 4.7, Wd = 1.82;
  const c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry));
  const hx = (L * c + Wd * s) / 2, hz = (L * s + Wd * c) / 2;
  b.colliders.push({ minX: x - hx, maxX: x + hx, minZ: z - hz, maxZ: z + hz, minY: y, maxY: y + 1.65, tag: 'vehicle' });
  b.deco(L, 0.5, Wd, col, x, z, y + 0.55, { rotY: ry });
  // kabin
  const [cabx, cabz] = A.at(0.45, 0);
  b.deco(2.0, 0.72, Wd - 0.08, col, cabx, cabz, y + 1.02, { rotY: ry });
  const [rfx, rfz] = A.at(0.45, 0);
  b.deco(1.85, 0.07, Wd - 0.16, col, rfx, rfz, y + 1.72, { rotY: ry });
  // kaca kabin
  const [wsx, wsz] = A.at(1.44, 0);
  b.deco(0.06, 0.5, Wd - 0.3, 'glass', wsx, wsz, y + 1.16, { rotY: ry, rz: 0.22 });
  for (const side of [-1, 1]) {
    const [gx, gz] = A.at(0.45, side * (Wd / 2 - 0.045));
    b.deco(1.5, 0.42, 0.05, 'glass', gx, gz, y + 1.22, { rotY: ry });
    const [dx, dz] = A.at(1.05, side * (Wd / 2 + 0.01));
    b.deco(0.08, 0.66, 0.05, col, dx, dz, y + 1.04, { rotY: ry });
  }
  // bak belakang
  const [bx, bz] = A.at(-1.25, 0);
  b.deco(2.1, 0.5, Wd - 0.02, col, bx, bz, y + 1.0, { rotY: ry });
  const [btx, btz] = A.at(-1.25, 0);
  b.deco(2.0, 0.44, Wd - 0.25, 'metalDark', btx, btz, y + 1.03, { rotY: ry });
  const [bt2x, bt2z] = A.at(-1.25, 0);
  b.deco(2.03, 0.04, Wd - 0.2, 'metalGray', bt2x, bt2z, y + 1.46, { rotY: ry });
  // bemper & lampu
  b.deco(L + 0.1, 0.16, Wd + 0.04, 'metalDark', x, z, y + 0.42, { rotY: ry });
  for (const side of [-1, 1]) {
    const [lx, lz] = A.at(L / 2 - 0.03, side * 0.62);
    b.deco(0.05, 0.18, 0.28, 'lampWhite', lx, lz, y + 0.82, { rotY: ry });
    const [bx2, bz2] = A.at(-L / 2 - 0.02, side * 0.62);
    b.deco(0.05, 0.18, 0.26, 'lampRed', bx2, bz2, y + 0.9, { rotY: ry });
  }
  wheel(b, A, 1.42, Wd / 2 - 0.05, 0.36, y);
  wheel(b, A, 1.42, -Wd / 2 + 0.05, 0.36, y);
  wheel(b, A, -1.42, Wd / 2 - 0.05, 0.36, y);
  wheel(b, A, -1.42, -Wd / 2 + 0.05, 0.36, y);
}

/** Truk boks. Hadap lokal +X. */
export function truck(b, x, z, opts = {}) {
  const y = opts.y ?? 0, ry = opts.rotY || 0;
  const col = opts.color || 'paintBlue';
  const A = anchor(x, z, ry);
  const L = 6.4, Wd = 2.25;
  const c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry));
  const hx = (L * c + Wd * s) / 2, hz = (L * s + Wd * c) / 2;
  b.colliders.push({ minX: x - hx, maxX: x + hx, minZ: z - hz, maxZ: z + hz, minY: y, maxY: y + 2.9, tag: 'vehicle' });
  // sasis
  b.deco(L, 0.34, Wd * 0.8, 'metalDark', x, z, y + 0.55, { rotY: ry });
  // kabin
  const [cx, cz] = A.at(2.1, 0);
  b.deco(1.8, 1.85, Wd - 0.08, col, cx, cz, y + 0.8, { rotY: ry });
  const [wsx, wsz] = A.at(3.02, 0);
  b.deco(0.06, 0.72, Wd - 0.36, 'glass', wsx, wsz, y + 1.62, { rotY: ry });
  for (const side of [-1, 1]) {
    const [gx, gz] = A.at(2.2, side * (Wd / 2 - 0.035));
    b.deco(1.0, 0.58, 0.05, 'glass', gx, gz, y + 1.7, { rotY: ry });
  }
  b.deco(2.2, 0.16, Wd + 0.06, 'metalDark', x + 0.15, z, y + 0.62, { rotY: ry });
  // boks kargo
  const [bx, bz] = A.at(-1.25, 0);
  b.deco(4.2, 2.35, Wd, opts.cargoMat || 'corrWhite', bx, bz, y + 0.95, { rotY: ry });
  const [bfx, bfz] = A.at(-1.25, 0);
  b.deco(4.26, 0.1, Wd + 0.04, 'metalDark', bfx, bfz, y + 0.9, { rotY: ry });
  const [btx, btz] = A.at(-1.25, 0);
  b.deco(4.26, 0.1, Wd + 0.04, 'metalDark', btx, btz, y + 3.24, { rotY: ry });
  // lampu
  for (const side of [-1, 1]) {
    b.deco(0.06, 0.2, 0.3, 'lampWhite', x + (L / 2 - 0.02) * Math.cos(ry), z - (L / 2 - 0.02) * Math.sin(ry) + side * 0.7, y + 0.82, { rotY: ry });
  }
  wheel(b, A, 2.05, Wd / 2 - 0.06, 0.46, y, 0.32);
  wheel(b, A, 2.05, -Wd / 2 + 0.06, 0.46, y, 0.32);
  wheel(b, A, -1.55, Wd / 2 - 0.06, 0.46, y, 0.32);
  wheel(b, A, -1.55, -Wd / 2 + 0.06, 0.46, y, 0.32);
}

/** Motor parkir (dekoratif; collider opsional). */
export function motorbike(b, x, z, opts = {}) {
  const y = opts.y ?? 0, ry = opts.rotY || 0;
  const A = anchor(x, z, ry);
  const col = opts.color || 'paintRed';
  if (opts.col) b.collider(1.7, 0.7, 1.05, x, z, y, { tag: 'cover' });
  for (const lx of [-0.62, 0.62]) {
    const [px, pz] = A.at(lx, 0);
    b.cyl(0.3, 0.3, 0.11, 'rubber', px, pz, y + 0.18, { seg: 14, rotZ: Math.PI / 2, rotY: ry });
    const [hx, hz] = A.at(lx, 0);
    b.cyl(0.16, 0.16, 0.13, 'metalGray', hx, hz, y + 0.32, { seg: 10, rotZ: Math.PI / 2, rotY: ry });
  }
  const [bx, bz] = A.at(0, 0);
  b.deco(1.0, 0.26, 0.26, col, bx, bz, y + 0.48, { rotY: ry });
  const [sx, sz] = A.at(-0.18, 0);
  b.deco(0.62, 0.1, 0.24, 'black', sx, sz, y + 0.76, { rotY: ry });
  const [tx, tz] = A.at(0.42, 0);
  b.deco(0.16, 0.46, 0.3, col, tx, tz, y + 0.62, { rotY: ry, rz: -0.25 });
  const [hx, hz] = A.at(0.56, 0);
  b.deco(0.06, 0.06, 0.62, 'metalDark', hx, hz, y + 1.0, { rotY: ry });
  const [hx2, hz2] = A.at(0.6, 0);
  b.deco(0.1, 0.16, 0.2, 'lampWhite', hx2, hz2, y + 0.86, { rotY: ry });
  const [ex, ez] = A.at(-0.62, 0);
  b.deco(0.36, 0.1, 0.12, 'metalGray', ex, ez, y + 0.42, { rotY: ry });
}

/* ------------------------------------------------------------------ */
/*  Perlengkapan jalan / industri                                      */
/* ------------------------------------------------------------------ */

/** Tiang listrik dengan kabel lurus sepanjang sumbu lokal X. */
export function powerPole(b, x, z, opts = {}) {
  const y = opts.y ?? 0, ry = opts.rotY || 0, h = opts.h ?? 7.6;
  const A = anchor(x, z, ry);
  b.cyl(0.1, 0.15, h, opts.mat || 'concretePlain', x, z, y, { seg: 8, collider: true, tag: 'pole' });
  for (const yy of [h - 0.6, h - 1.2]) {
    const [ax2, az2] = A.at(0, 0);
    b.deco(1.7, 0.09, 0.09, 'metalGray', ax2, az2, y + yy, { rotY: ry });
    for (const dx of [-0.7, 0, 0.7]) {
      const [ix, iz] = A.at(dx, 0);
      b.cyl(0.045, 0.065, 0.18, 'paintWhite', ix, iz, y + yy + 0.09, { seg: 6 });
    }
  }
  // kabel (tipis, panjang, sedikit melengkung ke bawah tidak diperlukan)
  const span = opts.span ?? 0;
  if (span > 0) {
    for (const dx of [-0.7, 0.7]) {
      const [cx, cz] = A.at(dx, 0);
      b.deco(span, 0.022, 0.022, 'black', cx, cz, y + h - 0.38, { rotY: ry });
      b.deco(span, 0.018, 0.018, 'black', cx, cz, y + h - 0.98, { rotY: ry });
    }
  }
}

/** Lampu jalan. collider tiang opsional (default aktif). */
export function streetLamp(b, x, z, opts = {}) {
  const y = opts.y ?? 0, ry = opts.rotY || 0, h = opts.h ?? 5.6;
  const A = anchor(x, z, ry);
  const mat = opts.pole || 'metalGray';
  b.cyl(0.07, 0.11, h, mat, x, z, y, { seg: 8, collider: opts.col !== false, tag: 'pole' });
  const [ax2, az2] = A.at(0.62, 0);
  b.deco(1.25, 0.07, 0.07, mat, ax2, az2, y + h - 0.26, { rotY: ry, rz: -0.12 });
  const [lx, lz] = A.at(1.22, 0);
  b.deco(0.5, 0.12, 0.24, 'metalDark', lx, lz, y + h - 0.42, { rotY: ry });
  const [ex, ez] = A.at(1.24, 0);
  b.deco(0.4, 0.05, 0.18, opts.lit || 'lampWarm', ex, ez, y + h - 0.45, { rotY: ry });
}

/** Tenda terpal sederhana (4 tiang + atap miring). */
export function tarpCanopy(b, x, z, w, d, opts = {}) {
  const y = opts.y ?? 0, ry = opts.rotY || 0, h = opts.h ?? 2.65;
  const A = anchor(x, z, ry);
  const mat = opts.mat || 'tarpOrange';
  const tilt = opts.tilt ?? 0.09;
  const [cx, cz] = A.at(0, 0);
  b.deco(w, 0.055, d, mat, cx, cz, y + h, { rotY: ry, rx: tilt });
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const [px, pz] = A.at(sx * (w / 2 - 0.15), sz * (d / 2 - 0.15));
      const hh = h + (sz * tilt * d) / 2 - 0.05;
      b.cyl(0.035, 0.045, hh, opts.pole || 'bamboo', px, pz, y, { seg: 6 });
    }
  }
}

/** Warung kampung: meja jualan, rak, terpal, papan nama. Hadap lokal +Z. */
export function warung(b, x, z, opts = {}) {
  const y = opts.y ?? 0, ry = opts.rotY || 0;
  const A = anchor(x, z, ry);
  const w = opts.w ?? 2.4, d = opts.d ?? 1.9;
  const col = opts.tarp || 'tarpOrange';
  // meja
  b.box(w - 0.3, 0.1, 0.7, 'woodPale', ...A.at(0, 0.35), y + 0.8, { rotY: ry, tag: 'cover' });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const [px, pz] = A.at(sx * (w / 2 - 0.35), 0.35 + sz * 0.25);
    b.deco(0.08, 0.82, 0.08, 'woodDark', px, pz, y, { rotY: ry });
  }
  // barang dagangan
  const goods = [['paintGreen', -0.6, 0.28], ['tarpRed', -0.05, 0.32], ['paintYellow', 0.5, 0.26], ['tarpBlue', 0.85, 0.3]];
  for (const [m, lx, lz] of goods) {
    const [px, pz] = A.at(lx, 0.35 + (lz - 0.3) * 0.3);
    b.deco(0.42, 0.28, 0.38, m, px, pz, y + 0.9, { rotY: ry });
  }
  // rak belakang
  const [rx, rz] = A.at(-w / 2 + 0.2, -0.5);
  b.deco(0.5, 1.9, 0.55, 'woodDark', rx, rz, y, { rotY: ry });
  const [ax2, az2] = A.at(-w / 2 + 0.2, -0.2);
  b.deco(0.5, 0.05, 0.3, 'wood', ax2, az2, y + 1.15, { rotY: ry });
  for (let i = 0; i < 4; i++) {
    const [px, pz] = A.at(-w / 2 + 0.2, -0.14);
    b.deco(0.1, 0.26, 0.12, ['paintRed', 'paintGreen', 'paintYellow', 'paintBlue'][i], px + (i - 1.5) * 0.11, pz, y + 1.2, { rotY: ry });
  }
  // terpal
  const [tx, tz] = A.at(0, 0.1);
  b.deco(w + 0.5, 0.055, d + 0.8, col, tx, tz, y + 2.55, { rotY: ry, rx: 0.1 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const [px, pz] = A.at(sx * (w / 2 + 0.05), sz * (d / 2 + 0.2));
    b.cyl(0.035, 0.05, 2.5, 'bamboo', px, pz, y, { seg: 6 });
  }
  // bangku kayu
  const [bx, bz] = A.at(0.4, d / 2 + 0.15);
  b.deco(1.5, 0.07, 0.28, 'wood', bx, bz, y + 0.45, { rotY: ry });
  for (const sx of [-1, 1]) {
    const [px, pz] = A.at(0.4 + sx * 0.6, d / 2 + 0.15);
    b.deco(0.08, 0.44, 0.26, 'woodDark', px, pz, y, { rotY: ry });
  }
  // papan nama
  if (opts.sign) {
    const [sx, sz] = A.at(0, d / 2 + 0.25);
    b.sign(opts.sign, { x: sx, z: sz, y: y + 2.95, w: opts.signW ?? 2.2, h: 0.55, rotY: ry, bg: opts.signBg ?? '#e3dcc8', fg: opts.signFg ?? '#2a1f16', seed: opts.seed ?? 2 });
  }
}

/** Lapak pasar: meja + barang + tenda. Hadap lokal +Z. */
export function marketStall(b, x, z, opts = {}) {
  const y = opts.y ?? 0, ry = opts.rotY || 0;
  const A = anchor(x, z, ry);
  const w = opts.w ?? 2.3, d = opts.d ?? 1.15;
  const col = opts.tarp || 'tarpOrange';
  b.box(w, 0.1, d, 'woodPale', ...A.at(0, 0), y + 0.82, { rotY: ry, tag: 'cover' });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const [px, pz] = A.at(sx * (w / 2 - 0.1), sz * (d / 2 - 0.1));
    b.deco(0.07, 0.82, 0.07, 'woodDark', px, pz, y, { rotY: ry });
  }
  // barang: keranjang & kardus warna
  const rng = rngOf(opts.seed ?? Math.round(x * 31 + z * 17 + 7));
  const mats = ['tarpRed', 'tarpGreen', 'tarpYellow', 'tarpBlue', 'paintOrange', 'tarpCream'];
  for (let i = 0; i < 6; i++) {
    const lx = -w / 2 + 0.28 + i * ((w - 0.5) / 5.5) + (rng() - 0.5) * 0.08;
    const lz = (rng() - 0.5) * 0.5;
    const [px, pz] = A.at(lx, lz);
    const s = 0.3 + rng() * 0.14;
    b.deco(s, 0.16 + rng() * 0.1, s * 0.8, mats[Math.floor(rng() * mats.length)], px, pz, y + 0.92, { rotY: ry + (rng() - 0.5) * 0.3 });
  }
  // tenda
  const [tx, tz] = A.at(0, 0.25);
  b.deco(w + 0.6, 0.05, d + 1.8, col, tx, tz, y + 2.5, { rotY: ry, rx: 0.1 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const [px, pz] = A.at(sx * (w / 2 + 0.2), 0.25 + sz * ((d + 1.5) / 2));
    b.cyl(0.03, 0.045, 2.44, 'bamboo', px, pz, y, { seg: 6 });
  }
}

/** Kontainer pengangkut 6 m. Hadap memanjang di sumbu lokal X. */
export function container(b, x, z, opts = {}) {
  const y = opts.y ?? 0, ry = opts.rotY || 0, mat = opts.mat || 'corrBlue';
  const L = opts.len ?? 6.0, Wd = 2.4, H = 2.58;
  const A = anchor(x, z, ry);
  b.box(L, H, Wd, mat, x, z, y, { rotY: ry, tag: 'container' });
  // rangka sudut
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const [px, pz] = A.at(sx * (L / 2 - 0.05), sz * (Wd / 2 - 0.05));
    b.deco(0.16, H + 0.02, 0.16, 'metalDark', px, pz, y, { rotY: ry });
  }
  for (const sy of [0.06, H - 0.14]) for (const sz of [-1, 1]) {
    const [px, pz] = A.at(0, sz * (Wd / 2 + 0.01));
    b.deco(L, 0.13, 0.06, 'metalDark', px, pz, y + sy, { rotY: ry });
  }
  // pintu di ujung +X
  for (const sz of [-0.6, 0.6]) {
    const [px, pz] = A.at(L / 2 + 0.035, sz);
    b.deco(0.07, H - 0.3, 1.06, mat, px, pz, y + 0.15, { rotY: ry });
    const [bx2, bz2] = A.at(L / 2 + 0.08, sz);
    b.deco(0.05, H - 0.5, 0.05, 'metalGray', bx2, bz2, y + 0.22, { rotY: ry });
  }
}

/** Tangki industri besar. collider aktif. */
export function storageTank(b, x, z, opts = {}) {
  const y = opts.y ?? 0, r = opts.r ?? 2.1, h = opts.h ?? 5.4, mat = opts.mat || 'paintWhite';
  b.cyl(r, r, h, mat, x, z, y, { seg: 24, collider: true, tag: 'tank' });
  // ring & tutup atas
  b.cyl(r + 0.06, r + 0.06, 0.18, 'metalDark', x, z, y + h * 0.35, { seg: 24 });
  b.cyl(r + 0.06, r + 0.06, 0.18, 'metalDark', x, z, y + h * 0.75, { seg: 24 });
  b.cyl(r * 0.35, r * 0.7, 0.55, mat, x, z, y + h, { seg: 16 });
  // pipa naik
  b.cyl(0.09, 0.09, h + 0.4, 'steel', x + r + 0.16, z, y, { seg: 8 });
}

/** Papan reklame besar. */
export function billboard(b, x, z, text, opts = {}) {
  const y = opts.y ?? 0, ry = opts.rotY || 0;
  const w = opts.w ?? 6.2, h = opts.h ?? 2.2, top = opts.top ?? 7.6;
  const A = anchor(x, z, ry);
  for (const sx of [-1, 1]) {
    const [px, pz] = A.at(sx * (w / 2 - 0.7), 0);
    b.cyl(0.12, 0.16, top, 'metalGray', px, pz, y, { seg: 8, collider: true, tag: 'pole' });
  }
  const [fx, fz] = A.at(0, 0);
  b.deco(w + 0.25, h + 0.25, 0.14, 'metalDark', fx, fz, y + top - 0.1, { rotY: ry });
  const [sx2, sz2] = A.at(0, 0.1);
  b.sign(text, { x: sx2, z: sz2, y: y + top + h / 2, w, h, rotY: ry, bg: opts.bg ?? '#16324a', fg: opts.fg ?? '#f2ead8', accent: opts.accent, border: opts.border ?? 'rgba(240,234,216,0.6)', seed: opts.seed ?? 5, distress: 0.35 });
  if (opts.back) {
    const [bx2, bz2] = A.at(0, -0.1);
    b.deco(w * 0.92, h * 0.8, 0.08, 'corrugatedRust', bx2, bz2, y + top + 0.1, { rotY: ry, rx: -0.15 });
  }
}

/* ------------------------------------------------------------------ */
/*  PERKAKAS REALISME — dipakai bersama oleh keenam map                 */
/* ------------------------------------------------------------------ */

/**
 * Tembok / pagar lurus antara dua titik dunia. Mendukung kemiringan bebas,
 * plinth beton, tutup atas, dan tiang berkala. Collider mengikuti kotak
 * (AABB) seperti box kit lain — untuk segmen panjang dengan sudut besar,
 * pecah menjadi beberapa potongan pendek agar jalur bot tidak tersumbat.
 * opts: { h, t, mat, base, cap, capMat, postStep, postH, postMat, col, tag, y }
 */
export function wallSeg(b, x1, z1, x2, z2, opts = {}) {
  const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz);
  if (!(len > 0.05)) return { len: 0, ry: 0 };
  const h = opts.h ?? 1.8, t = opts.t ?? 0.16, mat = opts.mat || 'brickDark';
  const base = opts.base ?? 0.12, y = opts.y ?? 0;
  const ry = Math.atan2(-dz, dx), mx = (x1 + x2) / 2, mz = (z1 + z2) / 2;
  const col = opts.col !== false;
  b.box(len, h, t, mat, mx, mz, y + base, col ? { rotY: ry, tag: opts.tag || 'wall' } : { rotY: ry, noCol: true });
  // plinth beton di kaki pagar
  b.deco(len + 0.08, base + 0.02, t + 0.16, opts.plinthMat || 'concreteDark', mx, mz, y, { rotY: ry });
  // tutup atas
  if (opts.cap !== false) b.deco(len + 0.1, 0.08, t + 0.14, opts.capMat || 'concrete', mx, mz, y + base + h, { rotY: ry });
  // tiang berkala
  const step = opts.postStep ?? 0;
  if (step > 0) {
    const n = Math.max(1, Math.round(len / step));
    const pw = opts.postW ?? 0.28;
    const ph = opts.postH ?? (h + base + 0.18);
    for (let i = 0; i <= n; i++) {
      const k = i / n, px = x1 + dx * k, pz = z1 + dz * k;
      b.box(pw, ph, pw, opts.postMat || 'concrete', px, pz, y, col ? { rotY: ry, tag: opts.tag || 'wall' } : { rotY: ry, noCol: true });
    }
  }
  return { len, ry };
}

/** Jalan setapak / parit / pita tanah lurus dengan lebar bebas. */
export function groundStrip(b, x1, z1, x2, z2, width, mat, opts = {}) {
  const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz);
  if (!(len > 0.05)) return;
  const ry = Math.atan2(-dz, dx);
  b.plane(len, width, mat, (x1 + x2) / 2, (z1 + z2) / 2, opts.y ?? 0.03, { rotY: ry });
}

/** Genangan air kotor di atas jalan/tanah. Dekoratif, tanpa collider. */
export function puddle(b, x, z, w = 1.8, d = 1.2, opts = {}) {
  b.plane(w, d, opts.mat || 'waterMuddy', x, z, opts.y ?? 0.036, { rotY: opts.rotY || 0 });
}

/** Jemuran kampung: dua tiang bambu, tali, dan kain berwarna bergantungan. */
export function clothesline(b, x, z, opts = {}) {
  const len = opts.len ?? 2.6, h = opts.h ?? 1.95, ry = opts.rotY || 0;
  const A = anchor(x, z, ry);
  for (const s of [-1, 1]) {
    const [px, pz] = A.at(s * len / 2, 0);
    b.cyl(0.034, 0.044, h, opts.pole || 'bamboo', px, pz, 0, { seg: 6 });
    b.deco(0.5, 0.05, 0.05, opts.pole || 'bamboo', px, pz, h - 0.03, { rotY: ry });
  }
  const [cx, cz] = A.at(0, 0);
  b.cyl(0.012, 0.012, len, 'rope', cx, cz, h - 0.09, { seg: 5, rotY: ry, rz: Math.PI / 2 });
  const mats = opts.mats || ['tarpWhite', 'paintBlue', 'paintRed', 'tarpCream', 'paintTeal', 'tarpYellow'];
  const count = opts.count ?? 4;
  const rng = rngOf(opts.seed ?? Math.round(x * 23 + z * 41 + 9));
  for (let i = 0; i < count; i++) {
    const lx = -len / 2 + 0.18 + ((i + 0.5) / count) * (len - 0.36);
    const cw = 0.3 + rng() * 0.18, ch = 0.42 + rng() * 0.36;
    const [px, pz] = A.at(lx, 0);
    b.deco(cw, ch, 0.03, mats[i % mats.length], px, pz, h - 0.12 - ch, { rotY: ry, rz: (rng() - 0.5) * 0.1 });
  }
}

/**
 * Musala / masjid kampung: bangunan beratap kubah hijau + menara azan.
 * Menjadi landmark vertikal agar orientasi pemain tidak bergantung pada grid.
 * Hadap lokal +Z. opts: { w, d, h, rotY, wall, roof, sign, minaret, minaretH, seed }
 */
export function mushola(b, x, z, opts = {}) {
  const w = opts.w ?? 7, d = opts.d ?? 6.2, h = opts.h ?? 3.1, ry = opts.rotY || 0;
  const wall = opts.wall || 'plasterWhite', roof = opts.roof || 'roofGreen';
  const A = anchor(x, z, ry);
  const top = 0.24 + h;
  // plinth & badan
  b.box(w + 1.0, 0.24, d + 1.0, 'concrete', x, z, 0, { rotY: ry, tag: 'step' });
  b.box(w, h, d, wall, x, z, 0.24, { rotY: ry, tag: 'building' });
  // plint dinding
  {
    const [bx, bz] = A.at(0, d / 2 + 0.055);
    b.deco(w + 0.04, 0.55, 0.09, 'concrete', bx, bz, 0.24, { rotY: ry });
  }
  // pintu & kusen
  {
    const [dx, dz] = A.at(-w * 0.04, d / 2 + 0.06);
    b.deco(1.72, 2.52, 0.09, 'woodDark', dx, dz, 0.26, { rotY: ry });
    const [dx2, dz2] = A.at(-w * 0.04, d / 2 + 0.11);
    b.deco(1.38, 2.3, 0.06, opts.door || 'woodRed', dx2, dz2, 0.36, { rotY: ry });
    const [mx2, mz2] = A.at(-w * 0.04, d / 2 + 0.15);
    b.deco(0.05, 2.3, 0.03, 'woodDark', mx2, mz2, 0.36, { rotY: ry });
  }
  // jendela depan
  for (const s of [-1, 1]) {
    const [fx, fz] = A.at(s * w * 0.27, d / 2 + 0.06);
    b.deco(1.28, 1.4, 0.07, 'woodDark', fx, fz, 1.35, { rotY: ry });
    const [gx, gz] = A.at(s * w * 0.27, d / 2 + 0.105);
    b.deco(1.02, 1.14, 0.05, opts.glass || 'glass', gx, gz, 1.47, { rotY: ry });
    const [vx, vz] = A.at(s * w * 0.27, d / 2 + 0.14);
    b.deco(0.05, 1.14, 0.03, 'woodDark', vx, vz, 1.47, { rotY: ry });
  }
  // jendela samping
  for (const s of [-1, 1]) {
    const yaw = ry + s * Math.PI / 2;
    for (const lz of [-d * 0.22, d * 0.22]) {
      const [fx, fz] = A.at(s * (w / 2 + 0.06), lz);
      b.deco(1.24, 0.86, 0.07, 'woodDark', fx, fz, 1.55, { rotY: yaw });
      const [gx, gz] = A.at(s * (w / 2 + 0.105), lz);
      b.deco(1.0, 0.64, 0.05, opts.glass || 'glass', gx, gz, 1.66, { rotY: yaw });
    }
  }
  // teras beratap seng + tiang
  {
    const [ax2, az2] = A.at(-w * 0.04, d / 2 + 0.92);
    b.deco(w * 0.64, 0.1, 1.75, opts.awning || 'corrugated', ax2, az2, 2.46, { rotY: ry, rx: 0.18 });
    for (const s of [-1, 1]) {
      const [px, pz] = A.at(-w * 0.04 + s * (w * 0.3), d / 2 + 1.62);
      b.deco(0.1, 2.28, 0.1, 'woodDark', px, pz, 0, { rotY: ry });
    }
    const [sx, sz] = A.at(-w * 0.04, d / 2 + 0.78);
    b.box(3.2, 0.16, 1.35, 'concrete', sx, sz, 0, { rotY: ry, tag: 'step' });
  }
  // atap pelat + kubah bertingkat
  const R = Math.min(w * 0.86, d * 0.86) * 0.5;
  b.deco(w * 0.92, 0.24, d * 0.92, 'concrete', x, z, top, { rotY: ry });
  b.cyl(R * 0.74, R * 0.9, 0.5, wall, x, z, top + 0.24, { seg: 18 });
  b.cyl(R * 0.52, R * 0.76, 0.58, roof, x, z, top + 0.74, { seg: 20 });
  b.cyl(R * 0.18, R * 0.52, 0.54, roof, x, z, top + 1.32, { seg: 16 });
  b.cyl(0.05, 0.09, 0.62, 'paintYellow', x, z, top + 1.86, { seg: 6 });
  b.cyl(0.16, 0.16, 0.18, 'paintYellow', x, z, top + 2.3, { seg: 8 });

  // menara azan di sudut depan-kiri
  if (opts.minaret !== false) {
    const mh = opts.minaretH ?? 8.0, mw = 1.16;
    const [mx, mz] = A.at(-w / 2 - 0.86, d / 2 - 0.95);
    b.box(mw, mh, mw, wall, mx, mz, 0, { rotY: ry, tag: 'building' });
    for (const yy of [2.7, mh * 0.7]) b.deco(mw + 0.22, 0.2, mw + 0.22, 'concrete', mx, mz, yy, { rotY: ry });
    b.deco(1.8, 0.15, 1.8, 'concrete', mx, mz, mh - 1.55, { rotY: ry });
    // pagar balkon sederhana
    for (const [ox, oz, pw, pd] of [[0, 0.86, 1.7, 0.06], [0, -0.86, 1.7, 0.06], [0.86, 0, 0.06, 1.7], [-0.86, 0, 0.06, 1.7]]) {
      const [rx2, rz2] = A.at(-w / 2 - 0.86 + ox, d / 2 - 0.95 + oz);
      b.deco(pw, 0.55, pd, 'metalDark', rx2, rz2, mh - 1.4, { rotY: ry });
    }
    // pengeras suara di bawah balkon
    for (const [ox, oz, ry2] of [[0, 0.78, 0], [0.78, 0, Math.PI / 2], [-0.78, 0, -Math.PI / 2]]) {
      const [hx, hz] = A.at(-w / 2 - 0.86 + ox, d / 2 - 0.95 + oz);
      b.deco(0.32, 0.26, 0.4, 'metalGray', hx, hz, mh - 2.0, { rotY: ry + ry2 });
    }
    b.cyl(0.09, 0.92, 0.92, roof, mx, mz, mh, { seg: 10 });
    b.cyl(0.04, 0.08, 0.62, 'paintYellow', mx, mz, mh + 0.92, { seg: 6 });
  }

  if (opts.sign !== false) {
    const [sx, sz] = A.at(0, d / 2 + 0.1);
    b.sign(opts.sign || 'MUSALA AL-IKHLAS', {
      x: sx, z: sz, y: 2.9, w: Math.min(3.5, w * 0.5), h: 0.5, rotY: ry,
      bg: opts.signBg || '#16311f', fg: opts.signFg || '#f0e6c8', accent: '#d9b36a', seed: opts.seed ?? 17,
    });
  }
  return { w, d, h, minaretH: opts.minaret === false ? 0 : (opts.minaretH ?? 8.0) };
}

export default {
  anchor, palm, banana, tree, bambooClump, ricePatch, grassTufts, crate, crateStack, barrel, sandbags, barrier,
  house, shophouse, angkot, pickup, truck, motorbike, powerPole, streetLamp, tarpCanopy, warung, marketStall, container, storageTank, billboard,
  wallSeg, groundStrip, puddle, clothesline, mushola,
};
