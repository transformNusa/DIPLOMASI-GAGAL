// Map 04 — PASAR WAGE
// Pasar induk dua lantai yang tutup akibat konflik. Aula utama beratap seng dengan lorong lapak,
// deretan ruko di sisi barat-timur, halaman parkir di selatan, dan area bongkar-muat di utara.
import {
  palm, banana, tree, bambooClump, grassTufts, crate, crateStack, barrel, sandbags, barrier,
  shophouse, angkot, pickup, truck, motorbike, powerPole, streetLamp, tarpCanopy, warung, marketStall,
  container, billboard, anchor, puddle,
} from '../props.js';

const PI = Math.PI;

export const meta = {
  id: 'pasar',
  name: 'PASAR WAGE',
  sector: 'SEKTOR SELATAN // KOTA LAMA',
  type: 'PASAR TRADISIONAL',
  grid: '05-D',
  time: '11:15 WIB',
  weather: 'PANAS LEMBAP',
  threat: 'SEDANG',
  accent: '#e08a3c',
  envLabel: 'TENGAH HARI',
  desc: 'Pasar induk yang tutup akibat konflik. Lorong lapak beratap terpal warna-warni tidak lagi sejajar sempurna; ruko, lapak tumpah, dan gerobak pasar mengisi halaman dengan garis bangunan yang berbeda-beda.',
  intel: [
    'Lorong antar-lapak sempit dan tidak lurus; tembakan sudut dan granat sangat mematikan di sini.',
    'Aula utama beratap seng: bagian tengah gelap, tepi terkena cahaya matahari; cari celah antar-lapak untuk memutar.',
    'Gunakan meja lapak, gerobak, dan tumpukan keranjang sebagai perlindungan rendah di plaza dan area bongkar-muat.',
  ],
};

function signBoth(b, text, x, y, z, w, h, opts = {}) {
  b.sign(text, { x, y, z: z + 0.03, w, h, rotY: 0, ...opts });
  b.sign(text, { x, y, z: z - 0.03, w, h, rotY: PI, ...opts });
}

function marketHall(b) {
  const cx = -2.5, cz = 0, w = 23.2, d = 15.6;
  // lantai keramik kusam
  b.plane(w + 1.2, d + 1.2, 'concreteGround', cx, cz, 0.038);
  for (let i = 0; i < 7; i++) b.plane(w - 1.5, 0.05, 'concreteDark', cx, -6.3 + i * 2.1, 0.047, {});
  // pilar baja
  const cols = [-13.5, -8.0, -2.6, 2.8, 8.3];
  for (const px of cols) {
    for (const pz of [-7.2, 0, 7.2]) {
      if (px === -2.6 && pz === 0) continue;
      b.box(0.3, 4.75, 0.3, 'paintGreen', px, pz, 0.05, { tag: 'pole' });
      b.deco(0.48, 0.26, 0.48, 'concreteDark', px, pz, 0.04, {});
      b.deco(0.16, 0.85, 0.16, 'metalGray', px, pz, 0.08, {});
      // topangan diagonal
      if (pz !== 0) b.deco(0.12, 1.7, 0.12, 'paintGreen', px, pz - Math.sign(pz) * 0.55, 4.05, { rx: Math.sign(pz) * 0.7 });
    }
  }
  // balok induk
  for (const pz of [-7.2, 0, 7.2]) b.deco(w + 1.0, 0.24, 0.22, 'metalDark', cx, pz, 4.62, {});
  for (const px of cols) b.deco(0.2, 0.22, d + 0.6, 'metalDark', px, cz, 4.82, {});
  // atap pelana seng (dua sisi)
  for (const s of [-1, 1]) {
    b.deco(w + 2.4, 0.13, 9.2, s < 0 ? 'corrugatedRust' : 'corrugatedDark', cx, s * 4.15, 5.42, { rx: s * 0.25 });
    // tambalan terpal
    b.deco(4.2, 0.035, 2.6, s < 0 ? 'tarpBlue' : 'tarpRed', cx - 5.4, s * 5.2, 5.69, { rx: s * 0.25 });
    b.deco(3.0, 0.035, 2.2, s < 0 ? 'tarpOrange' : 'tarpYellow', cx + 4.3, s * 4.0, 5.86, { rx: s * 0.25 });
  }
  b.deco(w + 2.7, 0.19, 0.3, 'woodDark', cx, 0, 6.52, {});
  // lampu gantung
  for (const [lx, lz] of [[-10.5, -2.5], [-5.0, 2.4], [0.2, -2.3], [5.4, 2.5], [-10.5, 2.6], [5.2, -2.7]]) {
    b.deco(0.025, 0.85, 0.025, 'black', lx, lz, 4.5, {});
    b.deco(0.5, 0.12, 0.5, 'metalDark', lx, lz, 4.35, {});
    b.deco(0.38, 0.06, 0.38, 'lampWarm', lx, lz, 4.29, {});
  }
  // kipas langit-langit
  for (const [fx, fz] of [[-8.2, 0], [3.0, 0]]) {
    b.cyl(0.11, 0.11, 0.32, 'metalGray', fx, fz, 4.2, { seg: 8 });
    for (let k = 0; k < 3; k++) {
      const a = k * 2.094;
      b.deco(1.65, 0.045, 0.22, 'metalDark', fx + Math.cos(a) * 0.82, fz - Math.sin(a) * 0.82, 4.25, { rotY: a });
    }
  }
  // papan nama menggantung di gerbang selatan & utara
  signBoth(b, 'PASAR WAGE', cx, 5.65, 8.15, 8.6, 1.05, { bg: '#173429', fg: '#f1e7cf', fg2: '#e2b25c', accent: '#c23a2b', seed: 91 });
  signBoth(b, 'PASAR RAKYAT WAGE\nKOTA LAMA — SEJAK 1962', cx, 5.72, -8.15, 7.4, 1.15, { bg: '#e2d8c0', fg: '#2a2e25', accent: '#a43a2d', seed: 92 });
  // tiang gerbang
  for (const gz of [8.15, -8.15]) for (const gx of [cx - 5.1, cx + 5.1]) {
    b.box(0.36, 5.6, 0.36, 'paintGreen', gx, gz, 0.05, { tag: 'pole' });
    b.cyl(0.28, 0.36, 0.25, 'concreteDark', gx, gz, 5.65, { seg: 10 });
  }

  // Lapak utara & selatan: posisi, sudut, dan jarak tidak seragam.
  // Beberapa lapak sengaja maju/mundur sehingga lorong membentuk celah tak beraturan.
  let seed = 1;
  for (const [px, pz, ry, tarp] of [
    [-12.2, -4.9, 0.05, 'tarpRed'], [-9.0, -4.4, -0.06, 'tarpBlue'], [-6.1, -4.8, 0.08, 'tarpGreen'],
    [-0.8, -4.6, -0.04, 'tarpOrange'], [2.3, -5.0, 0.1, 'tarpYellow'], [6.7, -4.5, -0.07, 'tarpRed'],
  ]) {
    marketStall(b, px, pz, { rotY: ry, tarp, seed: seed++ });
  }
  for (const [px, pz, ry, tarp] of [
    [-11.6, 4.9, -0.06, 'tarpOrange'], [-8.3, 4.5, 0.07, 'tarpGreen'], [-5.2, 4.9, -0.08, 'tarpRed'],
    [0.6, 4.6, 0.05, 'tarpBlue'], [3.9, 4.9, -0.04, 'tarpCream'], [7.1, 4.5, 0.08, 'tarpYellow'],
  ]) {
    marketStall(b, px, pz, { rotY: PI + ry, tarp, seed: seed + 20 });
  }
  // lapak sisi barat & timur (menghadap ke tengah)
  marketStall(b, -11.8, -1.4, { rotY: PI / 2 + 0.08, tarp: 'tarpYellow', seed: 51 });
  marketStall(b, -11.5, 1.8, { rotY: PI / 2 - 0.05, tarp: 'tarpBlue', seed: 52 });
  marketStall(b, 7.2, -1.8, { rotY: -PI / 2 - 0.06, tarp: 'tarpGreen', seed: 53 });
  marketStall(b, 7.4, 1.3, { rotY: -PI / 2 + 0.07, tarp: 'tarpRed', seed: 54 });
  // meja & keranjang di lorong tengah sebagai cover rendah
  b.box(2.2, 0.1, 0.95, 'woodPale', -4.1, 0.0, 0.82, { tag: 'cover' });
  for (const s of [-1, 1]) for (const t of [-1, 1]) b.deco(0.09, 0.8, 0.09, 'woodDark', -4.1 + s * 0.88, t * 0.34, 0.05, {});
  for (let i = 0; i < 4; i++) b.deco(0.36, 0.24, 0.36, ['tarpRed', 'tarpGreen', 'tarpYellow', 'tarpBlue'][i], -4.9 + i * 0.5, 0.0, 0.93, {});
  crateStack(b, -0.9, -0.6, { rotY: 0.15, s: 0.82 });
  barrel(b, 0.2, 1.6, { mat: 'paintBlue' });
  barrel(b, 0.95, 1.2, { mat: 'paintRed' });
  crate(b, -5.8, 2.6, { rotY: -0.2, s: 0.85 });
  crate(b, 2.4, -2.6, { rotY: 0.3, s: 0.88 });
  barrel(b, 2.1, -1.6, { mat: 'paintGreen' });
  // meja timbang & karung beras
  b.box(2.6, 0.08, 0.8, 'woodDark', 1.4, 0.2, 0.8, { tag: 'cover' });
  for (const s of [-1, 1]) for (const t of [-1, 1]) b.deco(0.1, 0.78, 0.1, 'metalDark', 1.4 + s * 1.0, 0.2 + t * 0.28, 0.05, {});
  b.deco(0.36, 0.2, 0.28, 'metalGray', 1.1, 0.2, 0.9, {});
  for (let i = 0; i < 3; i++) b.box(0.66, 0.42, 0.42, 'sandbag', 2.75 + (i % 2) * 0.15, 2.2 + i * 0.0, 0.05 + i * 0.43, { rotY: 0.08 * i, tag: 'cover' });
  // tumpukan keranjang plastik warna
  for (const [bx, bz, col] of [[-7.8, 2.5, 'tarpRed'], [-8.5, 2.7, 'tarpBlue'], [-8.2, 2.65, 'tarpGreen']]) b.box(0.62, 0.36, 0.62, col, bx, bz, 0.05, { rotY: 0.2, tag: 'cover' });
  // gapura kain spanduk
  for (const [sx, y, tx, col] of [[-8.5, 3.8, 0.05, 'tarpRed'], [-4.3, 3.65, -0.06, 'tarpYellow'], [3.6, 3.72, 0.04, 'tarpBlue']]) {
    b.deco(2.6, 0.08, 0.03, col, sx, 0, y, { rz: tx });
  }
}

function southPlaza(b) {
  // gerbang & lapak luar
  warung(b, 12.6, 13.3, { rotY: PI, sign: 'ES KELAPA WAREG', tarp: 'tarpBlue', seed: 61, signBg: '#e8dfc8', signFg: '#1f3a2c' });
  warung(b, -12.6, 14.3, { rotY: 0, sign: 'GORENGAN & KOPI', tarp: 'tarpOrange', seed: 62, signBg: '#e5d8bc', signFg: '#4a2e1a' });
  angkot(b, -11.4, 19.2, { rotY: PI / 2, color: 'paintBlue' });
  pickup(b, 11.0, 19.4, { rotY: PI / 2, color: 'paintWhite' });
  barrier(b, -4.4, 11.2, { rotY: 0, mat: 'concrete' });
  barrier(b, 0.0, 11.2, { rotY: 0, mat: 'concrete' });
  sandbags(b, 3.9, 11.6, { w: 2.4, rotY: PI / 2 });
  crateStack(b, -7.4, 12.6, { rotY: 0.2, s: 0.86 });
  barrel(b, -6.4, 13.2, { mat: 'paintRed' });
  barrel(b, -7.9, 13.6, { mat: 'paintGreen' });
  crate(b, 15.8, 12.6, { rotY: 0.15, s: 0.9 });
  crate(b, 16.8, 12.2, { rotY: -0.2, s: 0.78 });
  sandbags(b, 4.4, 17.2, { w: 2.6, rotY: 0 });
  crateStack(b, 2.4, 17.8, { rotY: 0.12, s: 0.85, three: true });
  barrel(b, 0.7, 22.0, { mat: 'paintBlue' });
  barrel(b, 1.5, 22.4, { mat: 'paintYellow' });
  crateStack(b, -17.6, 20.6, { rotY: -0.2, s: 0.9 });
  barrel(b, -18.4, 21.8, { mat: 'paintGreen' });
  motorbike(b, -7.8, 17.4, { rotY: 0.12, color: 'paintRed', col: true });
  motorbike(b, -8.5, 17.9, { rotY: 0.2, color: 'paintBlue', col: false });
  motorbike(b, 7.3, 16.6, { rotY: -0.15, color: 'paintOrange', col: false });
  // gapura masuk pasar
  b.sign('SELAMAT DATANG\nPASAR WAGE — KOTA LAMA', { x: 15.0, y: 2.6, z: 15.1, w: 3.6, h: 1.0, rotY: -PI / 2, bg: '#d8cfb8', fg: '#2a2c24', fg2: '#8f3326', seed: 63 });
  for (const pz of [13.4, 16.6]) b.cyl(0.055, 0.075, 2.4, 'metalGray', 15.1, pz, 0, { seg: 8, collider: true, tag: 'pole' });
  // tandon & tempat sampah
  for (const [x, z] of [[-14.4, 11.0], [14.8, 22.8], [4.2, 14.4]]) b.cyl(0.34, 0.3, 1.0, 'paintGreen', x, z, 0, { seg: 10, collider: true, tag: 'cover' });
}

function northYard(b) {
  // bongkar-muat: kontainer, truk, drum
  container(b, 14.8, -18.2, { rotY: 0, mat: 'corrGreen', len: 5.8 });
  flatbedTruck(b, -15.8, -19.0, { rotY: 0, color: 'paintTeal' });
  pickup(b, 2.2, -18.0, { rotY: 0, color: 'paintRed' });
  crateStack(b, -8.4, -12.2, { rotY: 0.15, s: 0.9, three: true });
  crateStack(b, 5.6, -12.6, { rotY: -0.2, s: 0.86 });
  barrel(b, 6.8, -12.2, { mat: 'paintBlue' });
  barrel(b, -7.2, -11.0, { mat: 'paintOrange' });
  sandbags(b, -2.3, -11.6, { w: 3.0, rotY: 0 });
  barrier(b, 10.5, -13.0, { rotY: PI / 2, mat: 'concrete' });
  sandbags(b, 11.2, -21.7, { w: 2.4, rotY: PI / 2 });
  crateStack(b, 6.9, -22.0, { rotY: 0.2, s: 0.88 });
  barrel(b, 5.8, -22.8, { mat: 'paintGreen' });
  crate(b, -21.6, -21.4, { rotY: 0.2, s: 0.95 });
  crate(b, -22.4, -20.4, { rotY: -0.15, s: 0.8 });
  barrel(b, -20.8, -19.7, { mat: 'paintYellow' });
  sandbags(b, 19.8, -11.2, { w: 2.5, rotY: PI / 2 });
  crateStack(b, 22.4, -22.2, { rotY: 0.1, s: 0.84 });
  // gerobak sampah
  b.box(1.8, 0.8, 1.0, 'paintGreen', 18.6, -23.4, 0.3, { rotY: 0.15, tag: 'cover' });
  b.deco(1.96, 0.08, 1.14, 'metalDark', 18.6, -23.4, 1.1, { rotY: 0.15 });
  // papan area bongkar-muat
  b.sign('AREA BONGKAR-MUAT\nDILARANG MEMASUKI TANPA IZIN', { x: 9.8, y: 2.4, z: -15.3, w: 3.8, h: 1.1, rotY: 0, bg: '#d9d0ba', fg: '#2b2e24', accent: '#a43b2d', seed: 64 });
  for (const px of [8.2, 11.4]) b.cyl(0.05, 0.07, 2.2, 'metalGray', px, -15.2, 0, { seg: 8, collider: true, tag: 'pole' });
}

function flatbedTruck(b, x, z, opts = {}) {
  // truk bak terbuka (lebih rendah dari truk boks penuh)
  const col = opts.color || 'paintTeal';
  truck(b, x, z, { color: col, cargoMat: 'corrGrey' });
  // muatan peti di bak
  for (let i = 0; i < 5; i++) b.box(0.62, 0.5, 0.62, i % 2 ? 'woodDark' : 'sandbag', x - 2.2 + (i % 3) * 0.72, z + (i > 2 ? 0.45 : -0.3), 3.05, { rotY: 0.01, noCol: true });
}

/* ---------------- sabuk luar (perluasan ±45,5 m) ---------------- */

// Pagar panel seng di atas pondasi beton; satu collider per panel.
function panelFence(b, x, z, len, rotY = 0, opts = {}) {
  const A = anchor(x, z, rotY);
  const h = opts.h ?? 2.15, mat = opts.mat || 'corrGrey';
  const n = Math.max(1, Math.round(len / 2.4));
  const step = len / n;
  for (let i = 0; i <= n; i++) {
    const [px, pz] = A.at(-len / 2 + i * step, 0);
    b.deco(0.13, h + 0.3, 0.13, 'metalDark', px, pz, 0, { rotY });
    b.deco(0.28, 0.14, 0.28, 'concreteDark', px, pz, 0, { rotY });
  }
  for (let i = 0; i < n; i++) {
    const [px, pz] = A.at(-len / 2 + (i + 0.5) * step, 0);
    b.box(step - 0.18, h, 0.08, mat, px, pz, 0.08, { rotY, tag: 'cover' });
  }
}

// Gerobak dagangan dorong untuk pasar tumpah.
function handCart(b, x, z, opts = {}) {
  const ry = opts.rotY || 0;
  const A = anchor(x, z, ry);
  b.box(1.65, 0.2, 0.92, 'woodPale', x, z, 0.6, { rotY: ry, tag: 'cover' });
  for (const s of [-1, 1]) {
    const [sx, sz] = A.at(0, s * 0.43);
    b.deco(1.65, 0.34, 0.07, 'woodDark', sx, sz, 0.78, { rotY: ry });
    const [wx, wz] = A.at(-0.05, s * 0.56);
    b.cyl(0.33, 0.33, 0.09, 'rubber', wx, wz, 0.31, { seg: 14, rotZ: PI / 2, rotY: ry });
    const [hx, hz] = A.at(-0.05, s * 0.6);
    b.cyl(0.13, 0.13, 0.04, 'metalGray', hx, hz, 0.45, { seg: 8, rotZ: PI / 2, rotY: ry });
    const [px, pz] = A.at(0.9, s * 0.34);
    b.deco(0.07, 0.07, 0.07, 'woodDark', px, pz, 0.95, { rotY: ry });
    const [hx2, hz2] = A.at(1.12, s * 0.34);
    b.deco(0.52, 0.07, 0.07, 'woodDark', hx2, hz2, 1.0, { rotY: ry });
  }
  for (const [lx, col, hh] of [[-0.42, 'tarpRed', 0.34], [0.02, 'tarpGreen', 0.3], [0.42, 'tarpYellow', 0.26]]) {
    const [px, pz] = A.at(lx, (lx * 17) % 0.2 - 0.1);
    b.deco(0.36, hh, 0.4, col, px, pz, 0.8, { rotY: ry + lx });
  }
}

// Gapura pasar: dua pilar, balok kayu, atap seng, dan papan nama dua sisi.
function passGate(b, z, title, opts = {}) {
  const gx = 8.4;
  for (const s of [-1, 1]) {
    b.box(0.62, 5.3, 0.62, 'paintGreen', s * gx, z, 0, { tag: 'pole' });
    b.deco(0.94, 0.42, 0.94, 'concreteDark', s * gx, z, 0, {});
    b.deco(0.86, 0.24, 0.86, 'concreteDark', s * gx, z, 5.3, {});
    b.deco(0.34, 0.46, 0.34, 'paintYellow', s * gx, z, 5.54, {});
    for (const o of [-1, 1]) {
      b.cyl(0.035, 0.05, 3.5, 'bamboo', s * (gx - 0.9), z + o * 0.9, 0, { seg: 6 });
      b.deco(0.04, 0.46, 0.72, o < 0 ? 'tarpRed' : 'tarpWhite', s * (gx - 0.9) + 0.38, z + o * 0.9, 2.82, {});
    }
  }
  b.deco(2 * gx + 1.0, 0.46, 0.5, 'woodDark', 0, z, 4.72, {});
  b.deco(2 * gx + 2.2, 0.16, 1.5, 'corrRed', 0, z, 5.5, {});
  b.deco(2 * gx + 2.4, 0.12, 0.22, 'woodDark', 0, z, 5.66, {});
  for (const s of [-1, 1]) {
    b.sign(title, {
      x: 0, y: 4.16, z: z + s * 0.3, w: 8.4, h: 1.15, rotY: s > 0 ? 0 : PI,
      bg: '#173429', fg: '#f1e7cf', fg2: '#e2b25c', accent: '#c23a2b', seed: (opts.seed ?? 31) + (s > 0 ? 0 : 1),
    });
  }
}

function outerPaving(b) {
  for (const sx of [-1, 1]) {
    // trotoar lingkar luar barat/timur (di depan ruko luar)
    b.plane(2.5, 52, 'concreteGround', sx * 34.25, 0, 0.024);
    // kantong parkir barat/timur
    b.plane(8.8, 35.6, 'concreteGround', sx * 39.9, 0, 0.021);
    // trotoar ruko sudut selatan
    b.plane(14, 2.2, 'concreteGround', sx * 24.0, 34.5, 0.024);
    // sabuk tanah luar utara/selatan
    b.plane(12.2, 18.3, 'dirt', sx * 39.2, 36.15, 0.016);
    b.plane(12.2, 18.3, 'dirt', sx * 39.2, -36.15, 0.016);
  }
}

function outerRuko(b) {
  // Dua ruko sudut selatan menghadap gerbang + empat ruko baris luar barat/timur.
  shophouse(b, -23.2, 38.9, { w: 8.6, d: 7.2, floors: 2, rotY: PI - 0.06, wall: 'plasterGreen', sign: 'TOKO KELONTONG WAREG', signBg: '#e9e1cb', signFg: '#2c3a2a', accent: '#b44a30', awning: 'corrugatedRust', shutter: 'paintGreen', seed: 41 });
  shophouse(b, 25.4, 39.8, { w: 7.4, d: 7.8, floors: 3, rotY: PI + 0.05, wall: 'plasterYellow', sign: 'BENGKEL & TAMBAL BAN', signBg: '#20384d', signFg: '#f0e7d0', accent: '#d18a3a', awning: 'corrBlue', shutter: 'paintBlue', seed: 42 });
  shophouse(b, -39.4, -21.2, { w: 7.8, d: 7.0, floors: 2, rotY: PI / 2 + 0.06, wall: 'plasterBlue', sign: 'GUDANG KOPI WAGE', signBg: '#32261c', signFg: '#f0e2c6', accent: '#c48a45', awning: 'corrugatedRust', shutter: 'paintBlack', seed: 43 });
  shophouse(b, -39.6, 22.8, { w: 7.0, d: 7.6, floors: 2, rotY: PI / 2 - 0.05, wall: 'plaster', sign: 'PANGKAS RAMBUT WAREG', signBg: '#e8dfc8', signFg: '#243a32', accent: '#b44432', awning: 'corrRed', shutter: 'paintTeal', seed: 44 });
  shophouse(b, 39.0, -22.8, { w: 7.8, d: 7.0, floors: 3, rotY: -PI / 2 + 0.05, wall: 'plasterPink', sign: 'CETAK SPANDUK & FOTOKOPI', signBg: '#1e3652', signFg: '#f1e8d2', accent: '#d18a3a', awning: 'corrGreen', shutter: 'paintBlack', seed: 45 });
  shophouse(b, 39.5, 21.2, { w: 7.2, d: 7.4, floors: 2, rotY: -PI / 2 - 0.06, wall: 'plasterGreen', sign: 'WARUNG SEMBAKO BU SARI', signBg: '#f0e7cf', signFg: '#3f2617', accent: '#a43a2d', awning: 'corrugated', shutter: 'paintMaroon', seed: 46 });
}

function southOuter(b) {
  passGate(b, 33.8, 'PASAR WAGE\nPASAR RAKYAT — KOTA LAMA', { seed: 31 });
  // zebra di depan gapura
  for (let i = 0; i < 9; i++) b.plane(0.62, 2.5, 'lineWhite', -4.4 + i * 1.1, 36.7, 0.034);

  // cover zona spawn dalam (tanpa menutup koridor tengah)
  angkot(b, -12.6, 29.2, { rotY: PI / 2, color: 'paintBlue' });
  pickup(b, 12.4, 30.8, { rotY: PI / 2, color: 'paintWhite' });
  barrier(b, -5.4, 30.6, { rotY: 0, mat: 'concrete' });
  sandbags(b, 5.6, 29.8, { w: 2.4, rotY: 0 });
  sandbags(b, 3.0, 32.6, { w: 1.8, rotY: 0 });
  crateStack(b, 0.8, 31.4, { rotY: 0.15, s: 0.88 });
  crate(b, -2.6, 28.6, { rotY: 0.2, s: 0.82 });
  barrel(b, 7.4, 31.8, { mat: 'paintRed' });
  barrel(b, -7.2, 28.8, { mat: 'paintBlue' });

  // posko & tenda di sisi plaza
  tarpCanopy(b, -18.6, 30.4, 4.4, 5.4, { rotY: 0, h: 2.7, mat: 'tarpCream' });
  crateStack(b, -17.6, 29.0, { rotY: 0.2, s: 0.84 });
  barrel(b, -19.6, 30.8, { mat: 'paintGreen' });
  tarpCanopy(b, 18.6, 30.4, 4.4, 5.4, { rotY: 0, h: 2.7, mat: 'tarpBlue' });
  crateStack(b, 17.8, 29.2, { rotY: -0.15, s: 0.86 });
  barrel(b, 19.6, 31.2, { mat: 'paintYellow' });

  warung(b, -31.6, 28.4, { rotY: PI / 2, sign: 'ES CAMPUR & KOPI WAREG', tarp: 'tarpOrange', seed: 71, signBg: '#e5d8bc', signFg: '#4a2e1a' });
  warung(b, 31.4, 28.8, { rotY: -PI / 2, sign: 'BAKSO & MIE AYAM', tarp: 'tarpGreen', seed: 72, signBg: '#e7dec7', signFg: '#33261a' });

  // lapak pasar tumpah di jalur lingkar luar: jarak & sudut tidak seragam
  const stallsW = [[-15.0, 'tarpRed'], [-5.4, 'tarpGreen'], [-2.2, 'tarpOrange'], [4.4, 'tarpYellow'], [11.6, 'tarpCream']];
  const stallsE = [[-14.6, 'tarpYellow'], [-4.9, 'tarpRed'], [-1.8, 'tarpGreen'], [4.8, 'tarpBlue'], [12.0, 'tarpRed']];
  for (let i = 0; i < stallsW.length; i++) {
    marketStall(b, -31.9 + (i % 2 ? 0.34 : -0.22), stallsW[i][0], { rotY: PI / 2 + (i % 2 ? 0.09 : -0.06), tarp: stallsW[i][1], seed: 120 + i * 7 });
    marketStall(b, 31.9 + (i % 2 ? -0.28 : 0.24), stallsE[i][0], { rotY: -PI / 2 + (i % 2 ? -0.08 : 0.07), tarp: stallsE[i][1], seed: 123 + i * 7 });
  }
  tarpCanopy(b, -32.0, -10.6, 3.6, 4.4, { rotY: 0.04, h: 2.65, mat: 'tarpCream' });
  tarpCanopy(b, -30.4, 7.6, 3.8, 4.2, { rotY: -0.05, h: 2.65, mat: 'tarpRed' });
  tarpCanopy(b, 30.2, -8.6, 4.0, 4.2, { rotY: -0.06, h: 2.65, mat: 'tarpCream' });
  tarpCanopy(b, 32.0, 10.4, 3.6, 4.4, { rotY: 0.05, h: 2.65, mat: 'tarpRed' });
  handCart(b, -29.4, 2.6, { rotY: 0.35 });
  handCart(b, 28.6, -5.4, { rotY: -0.3 });
  for (const sx of [-1, 1]) {
    marketStall(b, sx * 15.7 + (sx > 0 ? 0.4 : -0.2), 36.8, { rotY: -sx * PI / 2 + 0.08, tarp: sx < 0 ? 'tarpGreen' : 'tarpOrange', seed: 140 + (sx > 0 ? 1 : 0) });
    crate(b, sx * 14.4, 38.6, { rotY: 0.18, s: 0.8 });
    barrel(b, sx * 14.2, 37.2, { mat: sx < 0 ? 'paintBlue' : 'paintRed' });
  }

  // marka jalur lingkar luar + zebra
  for (const sx of [-1, 1]) {
    for (let z = -30; z <= 30; z += 4.4) if (Math.abs(z) > 3) b.plane(0.14, 2.1, 'lineYellow', sx * 29.2, z, 0.033);
    b.plane(0.13, 62, 'lineWhite', sx * 26.3, 0, 0.033);
    b.plane(0.13, 62, 'lineWhite', sx * 32.8, 0, 0.033);
    for (let i = 0; i < 6; i++) b.plane(0.62, 2.4, 'lineWhite', sx * (27.0 + i * 1.0), 15.2, 0.034);
  }

  // kantong parkir barat/timur
  for (const sx of [-1, 1]) for (const pz of [-15.2, -11.2, -7.2, -3.2, 0.8, 4.8, 8.8, 12.8]) b.plane(5.2, 0.12, 'lineWhite', sx * 39.0, pz, 0.032);
  pickup(b, -39.3, 10.8, { rotY: PI, color: 'paintBlue' });
  pickup(b, -39.3, -5.2, { rotY: 0, color: 'paintWhite' });
  angkot(b, 39.2, -9.2, { rotY: 0, color: 'paintRed' });
  angkot(b, 39.2, 6.8, { rotY: PI, color: 'paintTeal' });
  for (const [mx, mz, ry, colr, c] of [
    [-39.0, 2.2, 0, 'paintRed', true], [-39.0, 3.0, 0.05, 'paintBlue', false],
    [-39.2, 12.2, 0, 'paintOrange', false], [39.0, -1.4, 0.05, 'paintGreen', true],
    [39.0, -2.2, -0.04, 'paintRed', false], [39.0, 3.0, 0.03, 'paintYellow', true],
  ]) motorbike(b, mx, mz, { rotY: ry, color: colr, col: c });
  for (const [tcx, tcz, mat] of [[-32.8, 24.6, 'paintOrange'], [32.8, -24.6, 'paintGreen']]) {
    b.cyl(1.0, 1.0, 2.0, mat, tcx, tcz, 0, { seg: 14, collider: true, tag: 'cover' });
    b.deco(0.86, 1.1, 0.86, 'metalGray', tcx, tcz, 0, {});
  }
  for (const sx of [-1, 1]) {
    b.sign('AREA PARKIR PASAR WAGE\nKENDARAAN UMUM — GRATIS', {
      x: sx * 44.55, y: 2.15, z: 0, w: 5.4, h: 1.0, rotY: -sx * PI / 2,
      bg: '#173429', fg: '#f1e7cf', fg2: '#e2b25c', accent: '#c23a2b', seed: 121 + (sx > 0 ? 1 : 0),
    });
    for (const pz of [-2.0, 2.0]) b.cyl(0.055, 0.07, 2.1, 'metalGray', sx * 44.62, pz, 0, { seg: 8 });
  }

  // pagar panel
  panelFence(b, 0, 44.95, 32, 0, { mat: 'corrGrey', h: 2.15 });
  for (const sx of [-1, 1]) {
    panelFence(b, sx * 45.05, 0, 34, PI / 2, { mat: 'corrugatedRust', h: 2.2 });
    panelFence(b, sx * 45.05, 36.2, 16, PI / 2, { mat: 'corrGrey', h: 2.1 });
  }

  // vegetasi sabuk selatan
  for (const [x, z, s, h] of [[-30.8, 31.8, 0.92, 6.0], [30.8, 31.8, 0.9, 5.9], [-43.0, 30.0, 0.88, 5.8], [43.0, 30.0, 0.9, 5.9]]) palm(b, x, z, { s, h, lean: (x > 0 ? -1 : 1) * 0.05 });
  for (const [x, z, s] of [[-43.4, 36.8, 0.86], [43.4, 36.8, 0.86], [-15.8, 33.4, 0.74], [15.8, 33.4, 0.74], [-29.8, 16.6, 0.78], [29.8, 16.6, 0.78]]) tree(b, x, z, { s, col: true });
  for (const [x, z, s, seed] of [[-43.9, 43.2, 0.9, 171], [43.9, 43.2, 0.9, 173], [-43.6, 27.6, 0.8, 175], [43.6, 27.6, 0.8, 177]]) bambooClump(b, x, z, { s, seed, col: true });
  for (const [x, z, s, seed] of [[-42.6, 33.4, 0.86, 181], [42.6, 33.4, 0.86, 183], [-17.4, 41.8, 0.78, 185], [17.6, 41.8, 0.78, 187]]) banana(b, x, z, { s, seed });
  for (const [gx, gz, gw, gd, gc] of [[-39.2, 44.3, 11, 1.4, 20], [39.2, 44.3, 11, 1.4, 20], [-39.6, 32.0, 9, 8, 14], [39.6, 32.0, 9, 8, 14], [-44.0, 20.0, 1.4, 12, 10], [44.0, 20.0, 1.4, 12, 10]]) grassTufts(b, gx, gz, gw, gd, gc, { seed: Math.round(gx * 3 + gz + 140) });
}

function northOuter(b) {
  passGate(b, -34.0, 'POS BONGKAR-MUAT\nPASAR WAGE — ZONA 2', { seed: 35 });
  // kontainer, truk, dan posko di sabuk utara
  container(b, -27.8, -35.6, { rotY: PI / 2, mat: 'corrGreen', len: 5.8 });
  container(b, -24.0, -42.4, { rotY: 0, mat: 'corrRed', len: 5.2 });
  container(b, 27.8, -35.6, { rotY: PI / 2, mat: 'corrBlue', len: 5.8 });
  container(b, 24.0, -42.4, { rotY: 0, mat: 'corrGrey', len: 5.2 });
  flatbedTruck(b, -15.6, -39.4, { color: 'paintTeal' });
  flatbedTruck(b, 15.8, -39.4, { color: 'paintWhite' });
  pickup(b, -6.2, -36.4, { rotY: 0.12, color: 'paintRed' });
  tarpCanopy(b, -31.0, -42.0, 4.8, 4.2, { rotY: 0, h: 2.7, mat: 'tarpGreen' });
  tarpCanopy(b, 31.0, -42.0, 4.8, 4.2, { rotY: 0, h: 2.7, mat: 'tarpCream' });
  crateStack(b, -31.8, -39.4, { rotY: 0.2, s: 0.86 });
  barrel(b, -30.2, -39.8, { mat: 'paintBlue' });
  crateStack(b, 31.6, -39.6, { rotY: -0.15, s: 0.84 });
  barrel(b, 30.0, -39.4, { mat: 'paintYellow' });
  // hamparan bongkar-muat
  crateStack(b, -21.2, -39.0, { rotY: 0.15, s: 0.86, three: true });
  crateStack(b, 21.0, -39.2, { rotY: -0.2, s: 0.84 });
  barrel(b, 20.0, -39.8, { mat: 'paintOrange' });
  barrel(b, -20.0, -39.9, { mat: 'paintGreen' });
  sandbags(b, -20.8, -30.2, { w: 2.4, rotY: PI / 2 });
  sandbags(b, 21.8, -30.4, { w: 2.4, rotY: PI / 2 });
  // cover zona spawn dalam
  barrier(b, 5.8, -31.8, { rotY: 0, mat: 'concrete' });
  sandbags(b, -5.4, -30.8, { w: 2.4, rotY: 0 });
  crateStack(b, 0.6, -32.4, { rotY: 0.15, s: 0.88 });
  crate(b, 2.6, -30.0, { rotY: -0.2, s: 0.84 });
  barrel(b, -7.4, -29.6, { mat: 'paintBlue' });
  barrel(b, 7.2, -33.6, { mat: 'paintGreen' });
  // pagar panel & marka
  panelFence(b, 0, -44.95, 32, 0, { mat: 'corrugatedRust', h: 2.15 });
  for (const sx of [-1, 1]) {
    panelFence(b, sx * 45.05, -36.2, 16, PI / 2, { mat: 'corrGrey', h: 2.1 });
    for (const z of [-33.2, -37.6, -42.0]) b.plane(0.14, 2.2, 'lineYellow', sx * 29.2, z, 0.033);
  }
  // vegetasi sabuk utara
  for (const [x, z, s, h] of [[-43.0, -30.0, 0.88, 5.8], [43.0, -30.0, 0.9, 5.9], [-34.0, -30.2, 0.84, 5.6], [34.0, -30.2, 0.84, 5.6]]) palm(b, x, z, { s, h, lean: (x > 0 ? -1 : 1) * 0.05 });
  for (const [x, z, s] of [[-43.4, -36.8, 0.86], [43.4, -36.8, 0.86], [-15.8, -33.2, 0.74], [15.8, -33.2, 0.74], [-30.2, -28.6, 0.78], [30.2, -28.6, 0.78]]) tree(b, x, z, { s, col: true });
  for (const [x, z, s, seed] of [[-43.9, -43.2, 0.9, 191], [43.9, -43.2, 0.9, 193], [-43.6, -27.8, 0.8, 195], [43.6, -27.8, 0.8, 197]]) bambooClump(b, x, z, { s, seed, col: true });
  for (const [x, z, s, seed] of [[-42.6, -33.4, 0.86, 201], [42.6, -33.4, 0.86, 203], [-17.4, -41.8, 0.78, 205], [17.6, -41.8, 0.78, 207]]) banana(b, x, z, { s, seed });
  for (const [gx, gz, gw, gd, gc] of [[-39.2, -44.3, 11, 1.4, 20], [39.2, -44.3, 11, 1.4, 20], [-39.6, -33.0, 10, 9, 14], [39.6, -33.0, 10, 9, 14]]) grassTufts(b, gx, gz, gw, gd, gc, { seed: Math.round(gx * 5 + gz + 160) });
}

export function build(b) {
  b.setBounds(-45.5, 45.5, -45.5, 45.5);
  b.setEnv({
    skyTop: 0x5c7b98,
    skyHorizon: 0xd7cdb6,
    skyGround: 0x7d7463,
    sunDir: [0.25, 0.9, 0.35],
    sunColor: 0xfff0d0,
    sunIntensity: 3.0,
    hemiSky: 0xbfd0dd,
    hemiGround: 0x80745e,
    hemiIntensity: 0.95,
    fogColor: 0xcfc5ae,
    fogDensity: 0.0056,
    exposure: 1.03,
    cloudiness: 0.36,
    cloudColor: 0xfff0d8,
  });

  /* ---------------- tanah & jalan ---------------- */
  b.ground(150, 150, 'asphalt', 0, 0, 0);
  b.plane(66, 36, 'concreteGround', 0, 25.0, 0.02);   // plaza/halaman pasar (diperluas ke z 43)
  b.plane(66, 29.2, 'concreteGround', 0, -28.6, 0.02);  // area bongkar-muat (diperluas ke z -43,2)
  b.plane(10, 9, 'dirt', 0, -8.9, 0.016);
  // pulau jalan & marka
  for (let i = 0; i < 9; i++) b.plane(1.8, 0.14, 'lineWhite', -18 + i * 4.5, 9.0, 0.033);
  for (let i = 0; i < 8; i++) b.plane(0.16, 2.7, 'lineWhite', -15.6, 21.8 + i * 0, 0.033);
  for (let i = 0; i < 6; i++) b.plane(0.65, 2.7, 'lineWhite', -19.4 + i * 1.5, 21.8, 0.032);
  b.plane(0.14, 15.5, 'lineYellow', 2.9, 17.0, 0.032);

  /* ---------------- batas kawasan ---------------- */
  b.box(0.5, 3.0, 92.5, 'concrete', -45.75, 0, 0, { tag: 'boundary' });
  b.box(0.5, 3.0, 92.5, 'concrete', 45.75, 0, 0, { tag: 'boundary' });
  b.box(92.5, 3.0, 0.5, 'concrete', 0, -45.75, 0, { tag: 'boundary' });
  b.box(92.5, 3.0, 0.5, 'concrete', 0, 45.75, 0, { tag: 'boundary' });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(0.95, 3.35, 0.95, 'concreteDark', sx * 45.5, sz * 45.5, 0, { tag: 'boundary' });

  /* ---------------- aula utama ---------------- */
  marketHall(b);

  /* ---------------- ruko sisi barat ---------------- */
  shophouse(b, -22.4, -10.2, { w: 6.6, d: 7.6, floors: 2, rotY: PI / 2 + 0.06, wall: 'plaster', sign: 'TOKO BANGUNAN JAYA', signBg: '#d8cbb0', signFg: '#3a2f22', awning: 'corrugatedRust', shutter: 'paintBlack', seed: 21 });
  shophouse(b, -21.4, 0.8, { w: 6.4, d: 8.2, floors: 2, rotY: PI / 2 - 0.04, wall: 'plasterYellow', sign: 'KOPI WAGE', signBg: '#1d3b2e', signFg: '#f0e4c8', awning: 'corrRed', shutter: 'paintGreen', seed: 22 });
  shophouse(b, -22.8, 11.4, { w: 7.4, d: 7.8, floors: 2, rotY: PI / 2 + 0.03, wall: 'plasterPink', sign: 'APOTEK SUMBER SEHAT', signBg: '#e9e2d2', signFg: '#1e5b45', accent: '#2f8a67', awning: 'corrugated', shutter: 'paintTeal', seed: 23 });
  // ruko sisi timur
  shophouse(b, 21.0, -10.0, { w: 6.8, d: 8.2, floors: 2, rotY: -PI / 2 - 0.05, wall: 'plasterBlue', sign: 'ELEKTRONIK MAJU', signBg: '#1e3652', signFg: '#f1e8d2', awning: 'corrugatedRust', shutter: 'paintBlue', seed: 24 });
  shophouse(b, 22.2, 0.6, { w: 6.2, d: 7.4, floors: 3, rotY: -PI / 2 + 0.06, wall: 'plaster', sign: 'FOTOKOPI & ATK', signBg: '#e3d8be', signFg: '#2a2e24', accent: '#b43b2e', awning: 'corrGreen', shutter: 'paintBlack', seed: 25 });
  shophouse(b, 21.2, 11.2, { w: 7.2, d: 8.2, floors: 2, rotY: -PI / 2 - 0.04, wall: 'plasterGreen', sign: 'RUMAH MAKAN SEDERHANA', signBg: '#f0e7cf', signFg: '#3f2617', awning: 'corrRed', shutter: 'paintMaroon', seed: 26 });

  /* ---------------- plaza selatan & utara ---------------- */
  southPlaza(b);
  northYard(b);

  /* ---------------- sabuk luar: perkerasan, ruko, gerbang, parkir ---------------- */
  outerPaving(b);
  outerRuko(b);
  southOuter(b);
  northOuter(b);

  /* ---------------- lorong barat & timur ---------------- */
  // lorong barat (antara aula dan ruko)
  barrier(b, -15.1, -4.6, { rotY: PI / 2, mat: 'concrete' });
  sandbags(b, -15.4, 5.6, { w: 2.2, rotY: PI / 2 });
  crateStack(b, -16.2, 11.8, { rotY: 0.15, s: 0.85 });
  barrel(b, -15.0, 12.4, { mat: 'paintBlue' });
  crate(b, -15.6, -11.8, { rotY: 0.2, s: 0.8 });
  barrel(b, -16.4, -9.0, { mat: 'paintYellow' });
  // lorong timur (lebih lebar)
  warung(b, 15.6, 2.0, { rotY: -PI / 2, sign: 'BAKSO & MIE AYAM', tarp: 'tarpGreen', seed: 65, signBg: '#e7dec7', signFg: '#33261a' });
  marketStall(b, 12.6, -2.6, { rotY: -PI / 2, tarp: 'tarpBlue', seed: 66 });
  marketStall(b, 12.6, -5.0, { rotY: -PI / 2, tarp: 'tarpYellow', seed: 67 });
  crateStack(b, 14.8, -6.2, { rotY: -0.1, s: 0.9, three: true });
  barrel(b, 12.4, 6.6, { mat: 'paintRed' });
  barrel(b, 13.2, 7.1, { mat: 'paintBlue' });
  sandbags(b, 12.0, 10.0, { w: 2.8, rotY: 0 });
  barrier(b, 15.2, 8.6, { rotY: PI / 2, mat: 'concrete' });
  crateStack(b, 16.6, -10.0, { rotY: 0.2, s: 0.85 });
  sandbags(b, 15.6, -13.0, { w: 2.4, rotY: PI / 2 });
  motorbike(b, 14.0, 12.2, { rotY: 0.2, color: 'paintRed', col: false });
  motorbike(b, 13.4, 12.6, { rotY: 0.15, color: 'paintBlue', col: false });
  // tiang bendera & umbul-umbul di plaza
  b.flag(-16.0, 14.2, 0, { h: 5.5, s: 0.9, rotY: 0.06 });
  b.flag(17.6, 15.8, 0, { h: 5.0, s: 0.82, rotY: -0.15 });
  for (const [px, pz, c] of [[-19.5, 12.0, 'tarpRed'], [-19.5, 14.5, 'tarpWhite'], [19.7, 13.0, 'tarpRed'], [19.7, 15.5, 'tarpWhite']]) {
    b.cyl(0.035, 0.05, 3.6, 'bamboo', px, pz, 0, { seg: 6 });
    b.deco(0.04, 0.5, 0.75, c, px + 0.39, pz, 2.85, {});
  }

  // Tambalan halaman, genangan, dan gerobak tambahan (pasar tetap terasa terpakai).
  for (const [x, z, w, d, ry, mat] of [
    [-28.6, -30.6, 11.0, 7.0, 0.08, 'gravel'], [29.0, 31.0, 10.0, 6.6, -0.06, 'gravel'],
    [-29.4, 31.8, 9.0, 6.0, 0.05, 'dirt'], [27.6, -31.4, 9.4, 6.2, -0.08, 'dirt'],
    [-10.8, 23.2, 6.0, 3.0, 0.1, 'gravel'], [11.6, -23.8, 6.4, 3.0, -0.08, 'gravel'],
  ]) b.plane(w, d, mat, x, z, 0.026, { rotY: ry });
  puddle(b, -9.4, 17.6, 2.4, 1.2, { rotY: 0.2 });
  puddle(b, 10.2, 18.2, 2.0, 1.1, { rotY: -0.25 });
  puddle(b, -8.0, -17.2, 2.2, 1.0, { rotY: 0.15 });
  puddle(b, 9.4, -17.8, 2.4, 1.1, { rotY: -0.2 });
  puddle(b, -25.4, 9.4, 2.0, 1.0, { rotY: 0.2 });
  puddle(b, 26.4, -8.6, 2.0, 1.0, { rotY: -0.15 });
  puddle(b, 34.2, 22.8, 1.8, 0.9, { rotY: 0.3 });
  puddle(b, -35.2, -16.4, 2.0, 1.0, { rotY: 0.1 });
  handCart(b, 17.8, 14.4, { rotY: 0.5 });
  handCart(b, -15.6, -14.8, { rotY: -0.4 });
  crateStack(b, 18.8, -16.0, { rotY: 0.16, s: 0.82 });
  barrel(b, 17.6, -17.2, { mat: 'paintBlue' });
  b.box(1.7, 0.5, 0.7, 'sandbag', -11.8, 16.6, 0.04, { rotY: 0.2, tag: 'cover' });
  b.box(1.2, 0.48, 0.7, 'woodPale', 6.8, -17.8, 0.04, { rotY: -0.2, tag: 'cover' });

  /* ---------------- objektif mode ---------------- */
  b.objective('bomb', -2.0, 18.4, 'A');
  b.objective('bomb', -1.8, -16.5, 'B');
  b.objective('zones', -2.0, 18.4, 'A');
  b.objective('zones', -1.8, -16.5, 'B');
  b.objective('zones', 17.4, -0.8, 'C');

  /* ---------------- papan reklame ---------------- */
  billboard(b, 1.8, 26.2, 'PASAR WAGE\nKOTA LAMA — SEJAK 1962', { rotY: PI, w: 7.2, h: 2.0, top: 6.6, bg: '#152d42', fg: '#f2e8d2', fg2: '#f0c069', accent: '#c53c2c', seed: 93 });
  billboard(b, -20.5, -25.8, 'WAGE\nPASAR RAKYAT', { rotY: PI, w: 4.4, h: 1.4, top: 6.2, bg: '#3b2d1e', fg: '#efd79a', accent: '#b53b2e', seed: 94 });

  /* ---------------- utilitas ---------------- */
  for (const pz of [-19.4, -6.0, 8.2, 22.6]) powerPole(b, -17.9, pz, { rotY: 0, span: 12, h: 7.5 });
  for (const pz of [-22.4, -9.0, 6.0, 21.2]) powerPole(b, 16.8, pz, { rotY: PI / 2, span: 11, h: 7.6 });
  for (const [x, z, ry] of [[-8.6, 9.6, PI], [8.6, 9.6, PI], [-8.6, -9.4, 0], [8.6, -9.4, 0], [-19.2, 16.0, 0], [19.4, 18.4, PI], [-20.2, -16.0, 0], [17.2, -24.2, 0]]) {
    streetLamp(b, x, z, { rotY: ry, h: 5.8, lit: 'lampWarm' });
  }
  // tandon air & tempat sampah
  b.cyl(1.05, 1.05, 2.0, 'paintOrange', -17.4, 22.4, 0, { seg: 14, collider: true, tag: 'cover' });
  b.cyl(1.05, 1.05, 2.0, 'paintOrange', 17.6, -20.6, 0, { seg: 14, collider: true, tag: 'cover' });
  b.deco(0.9, 1.1, 0.9, 'metalGray', -17.4, 22.4, 0, {});
  b.deco(0.9, 1.1, 0.9, 'metalGray', 17.6, -20.6, 0, {});

  /* ---------------- vegetasi ---------------- */
  for (const [x, z, s, seed] of [
    [-25.6, 23.0, 1.0, 71], [25.7, 23.2, 0.95, 73], [-25.8, -23.4, 1.05, 75], [25.7, -23.5, 1.0, 77],
    [-25.5, -2.8, 0.85, 79], [25.7, 4.8, 0.9, 81], [11.0, 25.4, 0.85, 83],
  ]) bambooClump(b, x, z, { s, seed, col: true });
  for (const [x, z, s, h] of [
    [-25.4, 16.0, 0.9, 6.2], [25.3, 17.4, 0.88, 6.0], [-25.3, -16.4, 0.9, 6.3], [25.3, -17.0, 0.92, 6.4],
  ]) palm(b, x, z, { s, h, lean: (x > 0 ? -1 : 1) * 0.05 });
  for (const [x, z, s] of [
    [-25.0, 21.8, 0.88], [24.9, 21.5, 0.9], [-24.8, -24.4, 0.84], [24.8, -24.8, 0.88], [-25.2, -12.8, 0.8], [25.0, 13.0, 0.82],
  ]) tree(b, x, z, { s, col: true });
  for (const [x, z, s, seed] of [
    [-19.4, -23.0, 0.9, 85], [20.4, 23.2, 0.88, 87], [-19.6, 23.6, 0.86, 89], [14.2, -25.2, 0.85, 91],
  ]) banana(b, x, z, { s, seed });
  for (const [gx, gz, gw, gd, gc] of [
    [-20, 25.6, 10, 1.4, 28], [20, 25.6, 12, 1.4, 30], [-25.9, 8, 1.6, 28, 24], [25.9, 0, 1.6, 32, 26],
    [0, 23.6, 22, 0.6, 16], [-20.5, -24.8, 10, 2.4, 26], [7, -25.8, 10, 1.2, 16],
  ]) grassTufts(b, gx, gz, gw, gd, gc, { seed: Math.round(gx * 5 + gz * 3 + 70) });

  /* ---------------- utilitas sabuk luar ---------------- */
  for (const pz of [-30.0, -18.0, -6.0, 6.0, 18.0, 30.0]) powerPole(b, -34.6, pz, { rotY: PI / 2, span: 12, h: 7.4 });
  for (const pz of [-30.0, -18.0, -6.0, 6.0, 18.0, 30.0]) powerPole(b, 34.6, pz, { rotY: PI / 2, span: 12, h: 7.4 });
  for (const [x, z, ry] of [[-32.4, -31.6, 0], [32.4, -31.6, PI], [-32.4, 31.6, 0], [32.4, 31.6, PI], [-17.6, 35.8, 0], [17.6, 35.8, PI], [-17.6, -35.8, 0], [17.6, -35.8, PI]]) {
    streetLamp(b, x, z, { rotY: ry, h: 5.8, lit: 'lampWarm' });
  }
  for (const [x, z] of [[-14.6, 28.2], [14.8, 28.2], [-14.6, -28.2], [14.8, -28.2], [-31.8, 16.8], [31.8, -16.8]]) {
    b.cyl(0.32, 0.29, 1.0, 'paintGreen', x, z, 0, { seg: 10, collider: true, tag: 'cover' });
  }

  /* ---------------- papan petunjuk ---------------- */
  b.sign('JL. PASAR WAGE\n◄ KOTA LAMA   TERMINAL ►', { x: 18.9, y: 2.2, z: 18.0, w: 3.2, h: 0.9, rotY: 0, bg: '#1e4a3a', fg: '#f2ead7', seed: 95 });
  for (const px of [17.3, 20.5]) b.cyl(0.05, 0.065, 2.0, 'metalGray', px, 18.2, 0, { seg: 8 });

  /* ---------------- spawn & hotspot ---------------- */
  // garuda di selatan (z 39,2..40,8), naga di utara (z -39,2..-40,8); koridor tengah bebas collider.
  for (const [sx, sz] of [[-11.2, 39.2], [-7.6, 39.4], [-3.8, 39.6], [0, 39.5], [3.8, 39.6], [7.6, 39.4], [11.2, 39.2], [-2.0, 40.8], [2.2, 40.8]]) b.addSpawn('garuda', sx, sz);
  for (const [sx, sz] of [[-11.2, -39.2], [-7.6, -39.4], [-3.8, -39.6], [0, -39.5], [3.8, -39.6], [7.6, -39.4], [11.2, -39.2], [-2.0, -40.8], [2.2, -40.8]]) b.addSpawn('naga', sx, sz);

  for (const [hx, hz, hr] of [
    [-2.5, 0, 5], [-6.4, 0, 4], [1.6, 0, 4], [-10.8, -2.0, 4], [5.3, -2.0, 4], [-10.8, 2.4, 4], [5.3, 2.4, 4],
    [-2.5, 9.6, 5], [-8.9, 9.6, 4], [4.4, 9.6, 4], [-2.5, -9.6, 5], [4.6, -9.6, 4],
    [-16.0, 0.0, 4], [-16.0, -9.4, 4], [-16.0, 8.6, 4], [12.7, 0.2, 5], [12.6, -7.2, 4], [13.3, 8.2, 4],
    [-5.8, 15.6, 5], [6.6, 15.8, 5], [13.2, 17.4, 4], [-13.8, 21.6, 4], [-2.4, 20.8, 4],
    [-4.2, -17.4, 5], [5.8, -16.6, 5], [15.0, -21.6, 4], [-13.0, -20.6, 4],
    // hotspot sabuk luar: gerbang, ruko baru, parkir, pasar tumpah, dan posko utara
    [0, 38.6, 5], [0, -38.6, 5], [-24.0, 33.2, 4], [24.0, 33.2, 4],
    [-31.6, 21.6, 4], [-32.0, -21.6, 4], [31.6, 21.6, 4], [32.0, -21.6, 4],
    [-29.0, 0.4, 4], [29.0, -0.4, 4], [-39.0, 5.0, 5], [39.0, 5.0, 5],
    [-39.0, -12.2, 5], [39.0, 12.4, 5], [-24.0, -33.0, 4], [24.0, -33.2, 4],
    [-17.4, 36.6, 4], [17.4, 36.6, 4], [-34.0, 33.2, 4], [34.0, 33.4, 4],
    // titik objektif mode
    [-2.0, 18.4, 5], [-1.8, -16.5, 5], [17.4, -0.8, 5],
  ]) b.hotspot(hx, hz, hr);
}

export default { meta, build };
