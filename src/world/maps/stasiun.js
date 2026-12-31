// Map 03 — STASIUN KALIWUNGU
// Stasiun penghubung kecil saat senja: dua peron, rangkaian kereta penumpang di jalur utara,
// gerbong kontainer di jalur selatan, bangunan loket di utara, dan plaza parkir di selatan.
// Diperluas ke ±45,5 m: rel, balast, peron, kanopi, dan katenari menerus penuh; plaza parkir
// luar, depo logistik dengan gudang & tumpukan kontainer, serta sabuk vegetasi di tepi.
import {
  palm, banana, tree, bambooClump, grassTufts, crate, crateStack, barrel, sandbags, barrier, house,
  angkot, pickup, truck, motorbike, powerPole, streetLamp, tarpCanopy, warung, container, anchor,
  billboard, puddle,
} from '../props.js';

const PI = Math.PI;

export const meta = {
  id: 'stasiun',
  name: 'STASIUN KALIWUNGU',
  sector: 'SEKTOR TENGAH // JALUR UTARA',
  type: 'INFRASTRUKTUR REL',
  grid: '02-A',
  time: '18:55 WIB',
  weather: 'GERIMIS RINGAN',
  threat: 'TINGGI',
  accent: '#e7b25c',
  envLabel: 'SENJA KELABU',
  desc: 'Stasiun penghubung kecil yang menjadi titik evakuasi terakhir. Rel dan peron memang linear, tetapi plaza parkir, depo kontainer, dan menara air di sekitarnya tumbuh tidak simetris — kereta yang tertinggal membentuk labirin baja di bawah langit senja.',
  intel: [
    'Rangkaian kereta membelah stasiun — celah antar-gerbong adalah jalur tembus utama.',
    'Peron beratap memberi perlindungan dari tembakan jitu; pilar baja adalah cover yang rawan tembus.',
    'Depo utara tidak simetris: kontainer dan gudang menciptakan lorong buntu; menara air di timur menjadi penanda arah.',
  ],
};

/* ------------------------- bangunan stasiun ------------------------- */
function stasiunBuilding(b, cx, cz) {
  const w = 21, d = 8.4, h = 4.35;
  const A = anchor(cx, cz, 0);
  const at = (lx, lz) => A.at(lx, lz);
  b.box(w, h, d, 'plasterWhite', cx, cz, 0, { tag: 'building' });
  // lantai bawah batu & pita fasad
  b.deco(w + 0.1, 1.25, d + 0.1, 'concreteDark', cx, cz, 0, {});
  b.deco(w + 0.14, 0.26, d + 0.14, 'plasterBlue', cx, cz, 3.1, {});
  b.deco(w + 0.2, 0.22, d + 0.2, 'concreteDark', cx, cz, h - 0.12, {});
  // atap pelana seng
  const half = d / 2 + 0.7;
  for (const s of [-1, 1]) {
    const [rx, rz] = at(0, s * half / 2);
    b.deco(w + 1.5, 0.15, half + 0.5, 'corrugatedRust', rx, rz, h + 0.75 - 0.45, { rx: s * 0.24 });
  }
  b.deco(w + 1.8, 0.14, 0.28, 'woodDark', cx, cz, h + 1.34, {});
  // jendela atas (clerestory) di fasad depan
  const fz = d / 2 + 0.05;
  for (let i = 0; i < 7; i++) {
    const lx = -8.7 + i * 2.9;
    const [gx, gz] = at(lx, fz);
    b.deco(1.35, 0.65, 0.07, 'glass', gx, gz, 3.45, {});
    b.deco(1.5, 0.08, 0.12, 'concreteDark', gx, gz, 4.08, {});
    b.deco(0.07, 0.65, 0.12, 'concreteDark', gx, gz, 3.45, {});
  }
  // pintu utama & lobi
  {
    const [dx, dz] = at(2.2, fz + 0.04);
    b.deco(3.2, 2.8, 0.1, 'metalDark', dx, dz, 0.08, {});
    const [gx, gz] = at(2.2, fz + 0.1);
    b.deco(2.9, 2.55, 0.08, 'glass', gx, gz, 0.14, {});
    const [px, pz] = at(2.2, fz + 0.15);
    b.deco(0.09, 2.55, 0.07, 'metalGray', px, pz, 0.14, {});
    const [hx, hz] = at(3.35, fz + 0.16);
    b.deco(0.08, 0.5, 0.06, 'metalGray', hx, hz, 1.15, {});
    const [sx, sz] = at(2.2, fz + 0.35);
    b.box(3.8, 0.14, 0.9, 'concrete', sx, sz, 0, { tag: 'step' });
  }
  // loket tiket (tiga jendela hangat)
  for (const lx of [-8.0, -5.35, -2.7]) {
    const [fx, fz2] = at(lx, fz + 0.03);
    b.deco(1.85, 1.95, 0.09, 'woodDark', fx, fz2, 1.12, {});
    const [gx, gz] = at(lx, fz + 0.09);
    b.deco(1.55, 1.6, 0.07, 'windowLit', gx, gz, 1.3, {});
    const [bx, bz] = at(lx, fz + 0.45);
    b.box(1.7, 0.1, 0.55, 'concrete', bx, bz, 1.03, { tag: 'cover' });
    const [mx, mz] = at(lx, fz + 0.16);
    b.deco(0.07, 1.6, 0.07, 'woodDark', mx, mz, 1.3, {});
  }
  // jendela sayap kanan
  for (const lx of [6.6, 8.3]) {
    const [gx, gz] = at(lx, fz + 0.02);
    b.deco(1.25, 1.65, 0.07, 'woodDark', gx, gz, 1.3, {});
    const [wx, wz] = at(lx, fz + 0.07);
    b.deco(1.0, 1.4, 0.06, 'windowLitCool', wx, wz, 1.42, {});
  }
  // jam dinding besar
  {
    const [cx2, cz2] = at(8.7, fz + 0.12);
    b.cyl(0.52, 0.52, 0.08, 'paintWhite', cx2, cz2, 3.75, { seg: 24, rx: PI / 2 });
    b.deco(0.055, 0.34, 0.05, 'black', cx2, cz2 + 0.07, 3.95, { rz: 0.55 });
    b.deco(0.045, 0.24, 0.05, 'black', cx2 + 0.09, cz2 + 0.07, 3.94, { rz: -0.95 });
    b.cyl(0.055, 0.055, 0.04, 'paintBlack', cx2, cz2 + 0.12, 3.98, { seg: 10, rx: PI / 2 });
  }
  // papan nama utama
  b.sign('STASIUN KALIWUNGU', { x: cx - 1.8, y: 4.1, z: cz + d / 2 + 0.22, w: 10.6, h: 0.86, rotY: 0, bg: '#173427', fg: '#f0e8d2', accent: '#c39b45', seed: 71 });
  b.sign('DAERAH OPERASI 02\nJALUR UTARA', { x: cx + 6.3, y: 4.08, z: cz + d / 2 + 0.23, w: 4.2, h: 0.76, rotY: 0, bg: '#dbd2bb', fg: '#263024', seed: 72, border: 'rgba(30,40,30,0.6)' });
  // sisi timur: jendela & pintu servis
  for (const lz of [-2.2, 0.6, 2.6]) {
    b.deco(0.07, 1.35, 1.2, 'glass', cx + w / 2 + 0.045, cz + lz, 1.45, { rotY: 0 });
    b.deco(0.1, 0.08, 1.5, 'concreteDark', cx + w / 2 + 0.05, cz + lz, 2.9, {});
  }
  b.deco(0.07, 2.3, 1.0, 'paintBlue', cx + w / 2 + 0.045, cz - 0.8, 0.06, {});
  // bangku & pot di depan
  for (const lx of [-0.4, 5.6]) {
    const [bx, bz] = at(lx, fz + 1.2);
    b.box(1.9, 0.08, 0.48, 'woodPale', bx, bz, 0.44, { tag: 'cover' });
    for (const s of [-1, 1]) {
      const [px, pz] = at(lx + s * 0.72, fz + 1.2);
      b.deco(0.09, 0.44, 0.44, 'metalDark', px, pz, 0, {});
    }
  }
  // tanaman pot
  for (const lx of [-10.2, 0.45, 10.0]) {
    const [px, pz] = at(lx, fz + 0.55);
    b.cyl(0.26, 0.2, 0.55, 'terracotta', px, pz, 0.06, { seg: 10 });
    b.card(0.9, 0.9, 'leafTree', px, 1.1, pz, { rotY: lx });
  }
}

/* ------------------------- rangkaian kereta ------------------------- */
function trainWheels(b, x, z, len) {
  for (const bx of [-(len / 2 - 1.7), len / 2 - 1.7]) {
    for (const s of [-1, 1]) {
      b.cyl(0.43, 0.43, 0.26, 'rubber', x + bx, z + s * 0.82, 0.16, { seg: 14, rx: PI / 2 });
      b.cyl(0.2, 0.2, 0.29, 'metalGray', x + bx, z + s * 0.82, 0.39, { seg: 8, rx: PI / 2 });
    }
    b.deco(1.8, 0.26, 2.0, 'metalDark', x + bx, z, 0.38, {});
  }
}

function trainCar(b, x, z, len, opts = {}) {
  const mat = opts.mat || 'paintWhite';
  const stripe = opts.stripe || 'paintBlue';
  trainWheels(b, x, z, len);
  b.deco(len - 0.2, 0.36, 2.45, 'metalDark', x, z, 0.62, {});
  // badan utama (collider)
  b.box(len - 0.3, 2.62, 2.72, mat, x, z, 0.84, { tag: 'train' });
  b.deco(len - 0.1, 0.16, 2.58, 'corrugatedDark', x, z, 3.46, {});
  // atap melengkung & AC
  for (const ax of [-len * 0.24, len * 0.24]) {
    b.deco(1.3, 0.22, 1.3, 'metalGray', x + ax, z, 3.62, {});
    b.deco(1.5, 0.05, 1.5, 'metalDark', x + ax, z, 3.84, {});
  }
  // pita warna & jendela di kedua sisi
  for (const s of [-1, 1]) {
    const wz = z + s * (2.72 / 2 + 0.035);
    b.deco(len - 0.45, 0.24, 0.05, stripe, x, wz, 1.62, {});
    b.deco(len - 0.45, 0.07, 0.055, 'paintYellow', x, wz, 1.92, {});
    const count = Math.floor((len - 2.0) / 1.25);
    for (let i = 0; i < count; i++) {
      const wx = x - len / 2 + 1.15 + i * ((len - 2.3) / Math.max(1, count - 1));
      b.deco(0.78, 0.66, 0.055, (i + (opts.seed || 0)) % 4 === 0 ? 'windowLit' : 'glass', wx, wz, 2.2, {});
      b.deco(0.04, 0.66, 0.06, 'metalGray', wx, wz, 2.2, {});
    }
    // pintu di kedua ujung
    for (const dx of [-(len / 2 - 0.78), len / 2 - 0.78]) {
      b.deco(0.62, 1.95, 0.06, opts.door || 'paintTeal', x + dx, wz, 0.92, {});
      b.deco(0.44, 0.6, 0.065, 'glass', x + dx, wz, 2.2, {});
    }
  }
  // ujung depan/belakang: kaca & lampu
  for (const e of [-1, 1]) {
    b.deco(0.07, 0.6, 1.9, 'glass', x + e * (len / 2 - 0.14), z, 2.35, {});
    b.deco(0.12, 0.14, 0.26, 'lampWhite', x + e * (len / 2 - 0.1), z - 0.86, 1.05, {});
    b.deco(0.12, 0.14, 0.26, 'lampWhite', x + e * (len / 2 - 0.1), z + 0.86, 1.05, {});
    b.deco(0.36, 0.2, 2.25, 'metalDark', x + e * (len / 2 - 0.02), z, 0.62, {});
  }
  if (opts.loco) {
    // kabin masinis di ujung timur (tidak menambah panjang collider)
    const nx = x + len / 2 - 0.32;
    b.deco(0.42, 1.65, 2.58, mat, nx, z, 1.2, {});
    b.deco(0.08, 0.9, 2.2, 'glass', x + len / 2 - 0.08, z, 2.18, {});
    b.deco(0.12, 0.22, 2.35, 'paintYellow', x + len / 2 - 0.07, z, 0.64, {});
    b.deco(0.12, 0.32, 0.3, 'lampWhite', x + len / 2 - 0.05, z - 0.82, 1.35, {});
    b.deco(0.12, 0.32, 0.3, 'lampWhite', x + len / 2 - 0.05, z + 0.82, 1.35, {});
    b.deco(0.1, 0.22, 2.3, 'metalDark', x + len / 2 - 0.06, z, 0.72, {});
    // nomor lokomotif
    b.sign('CC 203 14', { x: x + len / 2 - 1.1, y: 2.95, z: z + 1.39, w: 1.4, h: 0.32, rotY: 0, bg: '#153c38', fg: '#f0d584', border: false, distress: 0.5, seed: 79 });
    // pantograf
    b.deco(0.06, 0.06, 1.5, 'metalGray', x - len * 0.2, z, 4.55, { rx: 0.5 });
    b.deco(0.06, 0.06, 1.2, 'metalGray', x - len * 0.2, z - 0.65, 4.36, { rx: -0.5 });
    b.deco(1.3, 0.05, 0.06, 'metalGray', x - len * 0.2, z - 0.95, 4.82, {});
    b.deco(0.08, 0.55, 0.08, 'metalGray', x - len * 0.2, z, 3.95, {});
  }
  if (opts.label) {
    b.sign(opts.label, { x: x + 0.9, y: 3.14, z: z + 1.42, w: 3.9, h: 0.32, rotY: 0, bg: '#1c2730', fg: '#e8e1ce', border: false, distress: 0.45, seed: 80 });
  }
}

function flatcar(b, x, z) {
  for (const bx of [-1.7, 1.7]) {
    for (const s of [-1, 1]) b.cyl(0.42, 0.42, 0.25, 'rubber', x + bx, z + s * 0.82, 0.16, { seg: 14, rx: PI / 2 });
  }
  b.deco(6.0, 0.3, 2.45, 'metalDark', x, z, 0.55, {});
  b.deco(6.1, 0.1, 0.16, 'paintRed', x, z + 1.2, 0.76, {});
  b.deco(6.1, 0.1, 0.16, 'paintRed', x, z - 1.2, 0.76, {});
}

function tankCar(b, x, z) {
  for (const bx of [-2.6, 2.6]) for (const s of [-1, 1]) b.cyl(0.44, 0.44, 0.26, 'rubber', x + bx, z + s * 0.82, 0.16, { seg: 14, rx: PI / 2 });
  b.deco(7.8, 0.3, 2.45, 'metalDark', x, z, 0.54, {});
  const cy = 1.95, cyBase = cy - 4.0;
  b.cyl(1.08, 1.08, 8.0, 'paintWhite', x, z, cyBase, { seg: 20, rz: PI / 2 });
  for (const bx of [-2.7, 0, 2.7]) b.cyl(1.11, 1.11, 0.18, 'metalDark', x + bx, z, cyBase, { seg: 20, rz: PI / 2 });
  b.cyl(0.4, 0.4, 0.35, 'metalGray', x - 1.2, z, cy + 1.0, { seg: 12 });
  b.collider(8.0, 2.25, 2.7, x, z, 0.65, { tag: 'train' });
  b.sign('BAHAN BAKAR // MUDAH TERBAKAR', { x: x - 0.5, y: cy + 0.1, z: z + 1.1, w: 2.7, h: 0.34, rotY: 0, bg: '#d0c6ad', fg: '#8e2f25', border: 'rgba(120,40,30,0.5)', seed: 81 });
}

/* ------------------------- peron & kanopi ------------------------- */
function peron(b) {
  // peron utara & selatan menerus 91 m (tinggi visual rendah agar tidak mengganggu gerak)
  b.plane(90.8, 4.1, 'concreteGround', 0, -4.5, 0.072);
  b.plane(90.8, 4.1, 'concreteGround', 0, 4.5, 0.072);
  for (const z of [-2.48, 2.48]) {
    b.plane(90.4, 0.32, 'lineYellow', 0, z, 0.086);
    b.plane(90.4, 0.12, 'concreteDark', 0, z + Math.sign(z) * 0.26, 0.088);
  }
  // kanopi peron utara menyatu dengan bangunan (inti)
  b.deco(22.8, 0.12, 5.6, 'corrugatedRust', -5.7, -6.0, 3.28, { rx: 0.08 });
  b.deco(22.9, 0.2, 0.24, 'paintGreen', -5.7, -3.26, 3.08, {});
  const cols = [-16.4, -12.0, -7.6, -3.2, 1.2, 4.8];
  for (const px of cols) {
    b.box(0.3, 3.2, 0.3, 'paintGreen', px, -3.5, 0, { tag: 'pole' });
    b.deco(0.46, 0.3, 0.46, 'concreteDark', px, -3.5, 0, {});
    b.deco(0.75, 0.09, 0.36, 'metalDark', px, -3.9, 2.95, {});
    b.deco(0.38, 0.08, 0.2, 'lampWarm', px, -3.9, 2.89, {});
    // ikatan diagonal
    b.deco(0.13, 0.13, 1.8, 'paintGreen', px, -4.3, 2.72, { rx: 0.72 });
  }
  b.sign('STASIUN KALIWUNGU  //  PERON 1', { x: -5.2, y: 3.56, z: -2.98, w: 8.8, h: 0.62, rotY: 0, bg: '#143528', fg: '#f2e8ce', accent: '#d3a949', seed: 82 });
  // lampu gantung
  for (const px of [-13.8, -8.6, -3.4, 1.8]) {
    b.deco(0.025, 0.55, 0.025, 'black', px, -6.2, 2.75, {});
    b.deco(0.36, 0.1, 0.36, 'metalDark', px, -6.2, 2.64, {});
    b.deco(0.28, 0.06, 0.28, 'lampWarm', px, -6.2, 2.58, {});
  }
  // modul kanopi peron utara di sabuk luar
  for (const cx of [-30.0, 17.5, 34.0]) {
    b.deco(12.6, 0.12, 5.6, 'corrugatedRust', cx, -6.0, 3.28, { rx: 0.08 });
    b.deco(12.7, 0.2, 0.24, 'paintGreen', cx, -3.26, 3.08, {});
    for (const ox of [-4.8, -1.6, 1.6, 4.8]) {
      const px = cx + ox;
      b.box(0.3, 3.2, 0.3, 'paintGreen', px, -3.5, 0, { tag: 'pole' });
      b.deco(0.46, 0.3, 0.46, 'concreteDark', px, -3.5, 0, {});
      b.deco(0.75, 0.09, 0.36, 'metalDark', px, -3.9, 2.95, {});
      b.deco(0.38, 0.08, 0.2, 'lampWarm', px, -3.9, 2.89, {});
      b.deco(0.13, 0.13, 1.8, 'paintGreen', px, -4.3, 2.72, { rx: 0.72 });
    }
    for (const ox of [-3.6, 0, 3.6]) {
      const px = cx + ox;
      b.deco(0.025, 0.55, 0.025, 'black', px, -6.2, 2.75, {});
      b.deco(0.36, 0.1, 0.36, 'metalDark', px, -6.2, 2.64, {});
      b.deco(0.28, 0.06, 0.28, 'lampWarm', px, -6.2, 2.58, {});
    }
  }
  b.sign('PERON 1 — UJUNG BARAT', { x: -30.0, y: 3.56, z: -2.98, w: 6.2, h: 0.56, rotY: 0, bg: '#143528', fg: '#f2e8ce', accent: '#d3a949', seed: 86 });
  b.sign('PERON 1 — UJUNG TIMUR', { x: 20.5, y: 3.56, z: -2.98, w: 6.2, h: 0.56, rotY: 0, bg: '#143528', fg: '#f2e8ce', accent: '#d3a949', seed: 87 });
  // kanopi kecil peron selatan (inti)
  b.deco(6.0, 0.1, 2.6, 'corrugatedDark', -10.2, 4.6, 2.84, { rx: 0.06 });
  for (const px of [-12.9, -7.5]) {
    b.box(0.2, 2.82, 0.2, 'paintGreen', px, 4.6, 0, { tag: 'pole' });
    b.deco(1.2, 0.08, 0.3, 'metalDark', px, 4.6, 2.68, {});
  }
  b.sign('PERON 2', { x: -10.2, y: 3.1, z: 5.94, w: 2.6, h: 0.44, rotY: 0, bg: '#e0d8c2', fg: '#243227', seed: 83 });
  // kanopi peron selatan di sabuk luar
  for (const cx of [-36.0, 17.0, 34.0]) {
    b.deco(6.0, 0.1, 2.6, 'corrugatedDark', cx, 4.6, 2.84, { rx: 0.06 });
    for (const ox of [-2.7, 2.7]) {
      const px = cx + ox;
      b.box(0.2, 2.82, 0.2, 'paintGreen', px, 4.6, 0, { tag: 'pole' });
      b.deco(1.2, 0.08, 0.3, 'metalDark', px, 4.6, 2.68, {});
    }
    b.sign('PERON 2', { x: cx, y: 3.1, z: 5.94, w: 2.6, h: 0.44, rotY: 0, bg: '#e0d8c2', fg: '#243227', seed: 88 + Math.round(cx) });
  }
  // bangku peron selatan (inti + sabuk luar)
  for (const px of [-14.4, -5.8, 2.0, -25.5, 26.0, -36.0, 17.0, 34.0]) {
    b.box(1.9, 0.09, 0.5, 'woodPale', px, 5.35, 0.42, { tag: 'cover' });
    for (const s of [-1, 1]) b.deco(0.1, 0.42, 0.48, 'metalDark', px + s * 0.75, 5.35, 0, {});
  }
  // papan informasi
  b.sign('JADWAL KEBERANGKATAN\n05:40  KALIWUNGU EKSPRES   ≠\n06:15  LOKAL UTARA         ≠\n— DITANGGUHKAN —', { x: 6.6, y: 2.1, z: 6.18, w: 3.8, h: 1.5, rotY: 0, bg: '#e7e0ca', fg: '#223026', seed: 84 });
  for (const px of [4.9, 8.3]) b.cyl(0.045, 0.055, 2.6, 'metalGray', px, 6.22, 0, { seg: 8, collider: true, tag: 'pole' });
}

function catenary(b) {
  const xs = [-42.5, -34.0, -22, -10.5, 2.0, 14.0, 24.5, 34.0, 42.5];
  for (const x of xs) {
    for (const z of [-7.25, 7.25]) {
      b.box(0.24, 6.9, 0.24, 'metalDark', x, z, 0, { tag: 'pole' });
      b.deco(0.5, 0.18, 0.5, 'concreteDark', x, z, 0, {});
      b.deco(0.1, 0.5, 1.5, 'metalGray', x, z - Math.sign(z) * 0.55, 6.35, { rz: 0.35 });
    }
    b.deco(0.18, 0.2, 14.7, 'metalDark', x, 0, 6.7, {});
    for (const z of [-1.5, 1.5]) {
      b.deco(0.035, 0.035, 2.0, 'metalGray', x, z, 6.42, {});
      b.deco(0.035, 0.035, 2.0, 'metalGray', x, z, 5.9, { rx: 0.28 });
    }
  }
  // kawat kontak menerus sepanjang jalur
  for (const z of [-1.5, 1.5]) b.deco(90.4, 0.03, 0.03, 'black', 0, z, 6.43, {});
}

export function build(b) {
  b.setBounds(-45.5, 45.5, -45.5, 45.5);
  b.setEnv({
    skyTop: 0x2b3d58,
    skyHorizon: 0xdb8d62,
    skyGround: 0x4e4a46,
    sunDir: [0.58, 0.16, 0.8],
    sunColor: 0xffa466,
    sunIntensity: 2.65,
    hemiSky: 0x99a8c8,
    hemiGround: 0x66594f,
    hemiIntensity: 1.55,
    fogColor: 0xa48a80,
    fogDensity: 0.0096,
    exposure: 1.14,
    cloudiness: 0.62,
    cloudColor: 0xe0a88e,
  });

  /* ---------------- tanah, rel, jalan ---------------- */
  b.ground(150, 150, 'dirt', 0, 0, 0);
  b.plane(91, 38, 'asphalt', 0, 25.0, 0.021);            // plaza selatan + parkir luar (z 6..44)
  b.plane(91, 8.2, 'asphalt', 0, -39.3, 0.021);          // jalan depan utara (z -43.4..-35.2)
  b.plane(91, 9.4, 'asphalt', 0, -22.8, 0.021);          // jalan belakang stasiun
  b.plane(91, 4.9, 'gravel', 0, 0, 0.03);                // balast rel
  b.plane(91, 1.3, 'dirt', 0, -8.9, 0.024);
  // area depo logistik di antara jalan utara & jalan belakang
  b.plane(30, 8.0, 'concreteGround', 27.5, -31.2, 0.024);   // depo timur (x 12,5..42,5)
  b.plane(28, 8.0, 'concreteGround', -27.0, -31.2, 0.024);  // depo barat (x -41..-13)
  b.plane(24, 8.0, 'concreteGround', 0, -31.2, 0.022);      // lorong tengah depo
  // marka plaza & zebra (inti)
  for (let i = 0; i < 11; i++) b.plane(0.55, 2.8, 'lineWhite', -15 + i * 3.0, 8.6, 0.035);
  for (let i = 0; i < 8; i++) b.plane(2.6, 0.13, 'lineWhite', 5.5, 11.6 + i * 1.0, 0.036);
  b.plane(0.13, 11, 'lineYellow', -22.5, 16.5, 0.035, { rotY: 0 });
  // marka parkir sabuk luar — deret tidak seragam; sebagian bay aus atau menyempit
  const bayLine = (x, z) => b.plane(0.13, 4.8, 'lineWhite', x, z, 0.035);
  for (const x of [-35.6, -31.8, -27.9, -24.0, -20.2, -16.8]) bayLine(x, 35.1);
  for (const x of [16.8, 20.6, 24.3, 28.0, 31.9, 35.8]) bayLine(x, 35.0);
  for (const x of [-37.8, -33.6, -29.4, -25.2, -21.0]) bayLine(x, 41.7);
  for (const x of [19.0, 23.2, 27.4, 31.6, 36.0]) bayLine(x, 41.8);
  b.plane(18.6, 0.12, 'lineWhite', -26.2, 32.6, 0.035);
  b.plane(18.8, 0.12, 'lineWhite', -26.2, 37.6, 0.035);
  b.plane(18.6, 0.12, 'lineWhite', -27.4, 39.2, 0.035);
  b.plane(19.4, 0.12, 'lineWhite', -27.0, 44.1, 0.035);
  b.plane(20.4, 0.12, 'lineWhite', 25.6, 32.7, 0.035);
  b.plane(20.8, 0.12, 'lineWhite', 25.8, 37.6, 0.035);
  b.plane(17.4, 0.12, 'lineWhite', 27.6, 39.3, 0.035);
  b.plane(17.0, 0.12, 'lineWhite', 28.0, 44.2, 0.035);
  // lajur tengah parkir
  for (let z = 31.0; z <= 43.5; z += 2.4) b.plane(0.18, 1.3, 'lineYellow', 0, z, 0.035);
  // bantalan & rel menerus penuh
  for (let x = -45; x <= 45; x += 0.72) {
    b.deco(0.23, 0.09, 2.25, 'woodDark', x, -1.5, 0.055, {});
    b.deco(0.23, 0.09, 2.25, 'woodDark', x, 1.5, 0.055, {});
  }
  for (const z of [-2.03, -0.97, 1.03, 2.03]) {
    b.deco(90.8, 0.1, 0.075, 'steel', 0, z, 0.125, {});
    b.deco(90.8, 0.035, 0.14, 'metalDark', 0, z, 0.118, {});
  }
  // penyeberangan peron (celah antar kereta + ujung luar)
  for (const gx of [-36.0, -22.8, -11.3, -1.3, 10.6, 22.8, 36.0]) {
    b.plane(1.65, 5.3, 'concreteGround', gx, 0, 0.045);
    b.plane(0.22, 5.3, 'lineYellow', gx - 0.72, 0, 0.055);
    b.plane(0.22, 5.3, 'lineYellow', gx + 0.72, 0, 0.055);
  }

  /* ---------------- batas kawasan ---------------- */
  b.box(0.6, 2.5, 91.5, 'concrete', -45.75, 0, 0, { tag: 'boundary' });
  b.box(0.6, 2.5, 91.5, 'concrete', 45.75, 0, 0, { tag: 'boundary' });
  b.box(91.5, 2.5, 0.6, 'concrete', 0, -45.75, 0, { tag: 'boundary' });
  b.box(91.5, 2.5, 0.6, 'concrete', 0, 45.75, 0, { tag: 'boundary' });
  // pagar panel beton keliling
  for (let x = -44; x <= 44; x += 4) {
    b.deco(3.4, 1.7, 0.14, 'concrete', x, -45.15, 0.42, {});
    b.deco(3.4, 1.7, 0.14, 'concrete', x, 45.15, 0.42, {});
  }
  for (let z = -44; z <= 44; z += 4) {
    b.deco(0.14, 1.7, 3.4, 'concrete', -45.15, z, 0.42, {});
    b.deco(0.14, 1.7, 3.4, 'concrete', 45.15, z, 0.42, {});
  }

  /* ---------------- bangunan & peron ---------------- */
  stasiunBuilding(b, -6.0, -13.2);
  peron(b);

  /* ---------------- rangkaian kereta (inti, tidak dipindah) ---------------- */
  // kereta penumpang di jalur utara
  trainCar(b, -16.35, -1.55, 8.4, { mat: 'paintTeal', stripe: 'paintYellow', loco: true, door: 'paintTeal', seed: 1 });
  trainCar(b, -6.35, -1.55, 8.4, { mat: 'paintWhite', stripe: 'paintBlue', label: 'KALIWUNGU EKSPRES', seed: 2 });
  trainCar(b, 3.65, -1.55, 8.4, { mat: 'paintWhite', stripe: 'paintBlue', door: 'paintBlue', seed: 3 });
  // gerbong barang di jalur selatan
  flatcar(b, 4.75, 1.55);
  container(b, 4.75, 1.55, { y: 0.86, len: 5.5, mat: 'corrOrange', rotY: 0 });
  flatcar(b, 12.15, 1.55);
  container(b, 12.15, 1.55, { y: 0.86, len: 5.5, mat: 'corrBlue', rotY: 0 });
  tankCar(b, -12.2, 1.55);

  /* ---------------- plaza selatan (inti) ---------------- */
  warung(b, 12.6, 13.2, { rotY: PI, sign: 'KOPI & ROTI STASIUN', tarp: 'tarpGreen', seed: 31, signBg: '#e6dcc4', signFg: '#2e261c' });
  angkot(b, -11.0, 18.0, { rotY: 0, color: 'paintBlue' });
  pickup(b, 7.3, 18.2, { rotY: 0, color: 'paintWhite' });
  truck(b, 17.8, 20.0, { rotY: PI / 2, color: 'paintOrange', cargoMat: 'corrBlue' });
  // penghalang & cover plaza
  barrier(b, -3.3, 12.2, { rotY: 0, mat: 'concrete' });
  barrier(b, 3.4, 12.4, { rotY: 0, mat: 'concrete' });
  sandbags(b, -7.5, 12.9, { w: 2.8, rotY: 0 });
  sandbags(b, 8.4, 21.8, { w: 2.2, rotY: PI / 2 });
  crateStack(b, 1.6, 20.4, { rotY: 0.15, s: 0.86 });
  barrel(b, -2.5, 21.2, { mat: 'paintBlue' });
  barrel(b, -1.7, 21.8, { mat: 'paintRed' });
  crateStack(b, -16.0, 13.0, { rotY: -0.2, s: 0.9, three: true });
  crate(b, -20.8, 20.6, { rotY: 0.25, s: 0.95 });
  crate(b, -21.7, 19.8, { rotY: -0.1, s: 0.8 });
  barrel(b, -22.4, 20.9, { mat: 'paintGreen' });
  sandbags(b, 20.2, 11.0, { w: 2.6, rotY: PI / 2 });
  crateStack(b, 22.6, 13.6, { rotY: 0.3, s: 0.82 });
  motorbike(b, -5.2, 15.4, { rotY: 0.1, color: 'paintRed', col: false });
  motorbike(b, -6.0, 15.8, { rotY: 0.15, color: 'paintBlue', col: false });
  motorbike(b, 2.2, 16.0, { rotY: -0.1, color: 'paintOrange', col: false });
  // tempat sampah
  for (const [x, z] of [[-9.4, 11.2], [4.6, 13.0], [20.2, 16.0]]) b.cyl(0.32, 0.28, 0.95, 'paintGreen', x, z, 0, { seg: 10, collider: true, tag: 'cover' });

  /* ---------------- jalur belakang / area utara (inti) ---------------- */
  // kontainer kecil & barang gudang di sudut timur-laut
  container(b, 21.3, -18.0, { rotY: PI / 2, mat: 'corrRed', len: 5.3 });
  crateStack(b, 15.4, -17.8, { rotY: 0.1, s: 0.9, three: true });
  crateStack(b, 10.2, -22.6, { rotY: -0.2, s: 0.85 });
  barrel(b, 11.2, -21.0, { mat: 'paintOrange' });
  barrel(b, 9.4, -20.9, { mat: 'paintBlue' });
  sandbags(b, 1.0, -20.2, { w: 2.8, rotY: 0 });
  crateStack(b, -18.8, -22.4, { rotY: 0.12, s: 0.9, three: true });
  barrel(b, -19.8, -20.8, { mat: 'paintGreen' });
  barrier(b, -22.3, -15.8, { rotY: PI / 2, mat: 'concrete' });
  sandbags(b, -19.4, -11.4, { w: 2.4, rotY: 0 });
  crateStack(b, -21.4, -7.2, { rotY: -0.15, s: 0.85 });
  barrel(b, -20.3, -6.1, { mat: 'paintYellow' });
  // tiang lampu & utilitas (inti)
  for (const pz of [-22.0, -9.5]) powerPole(b, -18.9, pz, { rotY: 0, span: 11, h: 7.2 });
  for (const pz of [11.8, 22.8]) powerPole(b, 22.2, pz, { rotY: PI / 2, span: 10, h: 7.4 });
  streetLamp(b, -8.5, 11.2, { rotY: PI, h: 5.8, lit: 'lampWarm' });
  streetLamp(b, 8.8, 11.2, { rotY: PI, h: 5.8, lit: 'lampWarm' });
  streetLamp(b, -19.5, 12.0, { rotY: 0, h: 5.8, lit: 'lampWarm' });
  streetLamp(b, 20.0, 14.6, { rotY: PI, h: 5.8, lit: 'lampWarm' });
  streetLamp(b, 7.4, -18.6, { rotY: 0, h: 5.8, lit: 'lampWarm' });
  streetLamp(b, -21.0, -18.4, { rotY: PI, h: 5.8, lit: 'lampWarm' });
  // tandon air di samping bangunan
  b.cyl(0.8, 0.8, 1.6, 'paintOrange', 6.2, -16.0, 0, { seg: 12, collider: true, tag: 'cover' });
  b.deco(0.7, 0.9, 0.7, 'metalGray', 6.2, -16.0, 0, {});

  /* ---------------- sinyal & tiang katenari ---------------- */
  catenary(b);
  // sinyal masuk kereta
  for (const [x, z, arm] of [[-44.2, -5.6, 1], [44.2, 5.4, -1]]) {
    b.cyl(0.08, 0.11, 4.6, 'metalDark', x, z, 0, { seg: 8, collider: true, tag: 'pole' });
    b.deco(1.35, 0.13, 0.13, 'metalDark', x + arm * 0.62, z, 4.1, {});
    b.deco(0.34, 0.56, 0.26, 'black', x + arm * 1.18, z, 4.24, {});
    b.deco(0.2, 0.2, 0.06, 'lampRed', x + arm * 1.18, z + 0.16, 4.56, {});
    b.deco(0.2, 0.2, 0.06, 'lampGreen', x + arm * 1.18, z + 0.16, 4.3, {});
  }

  /* ---------------- plaza parkir sabuk luar (selatan) ---------------- */
  // baris A
  angkot(b, -20.0, 35.0, { rotY: PI / 2 + 0.07, color: 'paintBlue' });
  pickup(b, -26.6, 35.2, { rotY: PI / 2 - 0.06, color: 'paintYellow' });
  truck(b, -34.3, 35.1, { rotY: PI / 2 + 0.03, color: 'paintWhite', cargoMat: 'corrBlue' });
  angkot(b, 19.8, 34.9, { rotY: PI / 2 - 0.08, color: 'paintGreen' });
  pickup(b, 26.4, 35.2, { rotY: PI / 2 + 0.05, color: 'paintRed' });
  truck(b, 34.2, 35.0, { rotY: PI / 2 - 0.04, color: 'paintOrange', cargoMat: 'corrGreen' });
  // baris B
  pickup(b, -20.3, 41.7, { rotY: PI / 2 - 0.05, color: 'paintTeal' });
  angkot(b, -29.2, 41.8, { rotY: PI / 2 + 0.06, color: 'paintRed' });
  pickup(b, -37.6, 41.6, { rotY: PI / 2 + 0.02, color: 'paintWhite' });
  pickup(b, 20.5, 41.8, { rotY: PI / 2 + 0.04, color: 'paintBlue' });
  angkot(b, 28.6, 41.6, { rotY: PI / 2 - 0.06, color: 'paintOrange' });
  pickup(b, 36.8, 41.8, { rotY: PI / 2 + 0.05, color: 'paintGreen' });
  // motor parkir di celah baris
  motorbike(b, -17.4, 38.6, { rotY: 0.12, color: 'paintRed', col: false });
  motorbike(b, -16.5, 39.0, { rotY: 0.05, color: 'paintBlue', col: false });
  motorbike(b, 17.4, 38.6, { rotY: -0.1, color: 'paintOrange', col: false });
  motorbike(b, 16.5, 39.0, { rotY: -0.05, color: 'paintTeal', col: false });
  // cover & pos di sisi zona spawn selatan
  sandbags(b, 13.4, 37.6, { w: 2.6, rotY: PI / 2 });
  barrel(b, 13.6, 35.0, { mat: 'paintGreen' });
  barrier(b, -13.3, 37.0, { rotY: 0, mat: 'concrete' });
  barrel(b, -13.4, 38.2, { mat: 'paintYellow' });
  crateStack(b, -13.4, 33.4, { rotY: -0.15, s: 0.82 });
  pickup(b, -15.2, 40.2, { rotY: PI / 2, color: 'paintWhite' });
  sandbags(b, -13.2, 43.0, { w: 2.2, rotY: 0 });
  crateStack(b, 13.4, 41.0, { rotY: 0.15, s: 0.88 });
  tarpCanopy(b, 14.8, 42.4, 3.4, 2.4, { mat: 'tarpOrange', h: 2.5, rotY: 0 });
  b.box(1.8, 0.9, 0.6, 'woodDark', 14.8, 42.7, 0, { tag: 'cover' });
  // tempat sampah luar
  for (const [x, z] of [[12.4, 34.4], [-12.4, 34.4], [12.4, 44.2], [-12.4, 44.2]]) b.cyl(0.32, 0.28, 0.95, 'paintGreen', x, z, 0, { seg: 10, collider: true, tag: 'cover' });
  // billboard pengumuman parkir
  billboard(b, 24.0, 30.2, 'STASIUN KALIWUNGU\nPLAZA PARKIR & EVAKUASI', { w: 6.6, h: 1.9, top: 6.4, rotY: 0, bg: '#16324a', fg: '#f2ead8', accent: '#e7b25c', seed: 93, back: true });
  // penghalang tepi baris parkir
  barrier(b, -16.8, 31.6, { rotY: 0, mat: 'concrete' });
  barrier(b, 16.8, 31.6, { rotY: 0, mat: 'concrete' });

  /* ---------------- depo logistik (utara) ---------------- */
  // gudang timur
  house(b, 33.2, -30.0, { w: 7.6, d: 4.8, h: 3.15, rotY: 0.06, wall: 'concrete', roof: 'corrugatedRust', door: 'paintBlue', windows: [1.9], porch: false, rise: 1.25, litSeed: 2 });
  b.sign('GUDANG LOGISTIK 02', { x: 33.2, y: 2.66, z: -27.52, w: 4.9, h: 0.42, rotY: 0.06, bg: '#d9d2bf', fg: '#1f221d', accent: '#3f6f9c', border: 'rgba(30,40,30,0.6)', seed: 91 });
  // gudang barat
  house(b, -31.6, -30.6, { w: 6.8, d: 4.4, h: 3.0, rotY: -0.05, wall: 'plaster', roof: 'corrugated', door: 'paintGreen', windows: [1.9], porch: false, rise: 1.25, litSeed: 2 });
  b.sign('GUDANG LOGISTIK 01', { x: -31.6, y: 2.6, z: -28.26, w: 4.9, h: 0.42, rotY: -0.05, bg: '#d9d2bf', fg: '#1f221d', accent: '#4d7350', border: 'rgba(30,40,30,0.6)', seed: 90 });
  // tumpukan kontainer depo timur
  container(b, 17.6, -31.0, { rotY: 0.07, mat: 'corrBlue', len: 5.4 });
  container(b, 17.8, -31.2, { rotY: 0.11, mat: 'corrRed', len: 5.2, y: 2.58 });
  container(b, 24.1, -32.5, { rotY: -0.13, mat: 'corrOrange', len: 5.2 });
  crateStack(b, 39.4, -29.4, { rotY: 0.15, s: 0.9, three: true });
  crateStack(b, 39.8, -33.6, { rotY: -0.12, s: 0.82 });
  barrel(b, 39.0, -31.6, { mat: 'paintBlue' });
  barrel(b, 37.8, -34.2, { mat: 'paintOrange' });
  sandbags(b, 39.6, -27.4, { w: 2.2, rotY: 0 });
  // tumpukan kontainer depo barat
  container(b, -20.4, -30.8, { rotY: -0.06, mat: 'corrGreen', len: 5.4 });
  container(b, -20.2, -30.9, { rotY: -0.1, mat: 'corrGrey', len: 5.2, y: 2.58 });
  container(b, -26.6, -32.4, { rotY: 0.11, mat: 'corrRed', len: 5.2 });
  crateStack(b, -39.4, -29.6, { rotY: 0.12, s: 0.9, three: true });
  crateStack(b, -39.8, -33.6, { rotY: -0.15, s: 0.82 });
  barrel(b, -38.8, -31.6, { mat: 'paintYellow' });
  barrel(b, -37.9, -34.2, { mat: 'paintGreen' });
  sandbags(b, -39.2, -27.5, { w: 2.2, rotY: 0 });
  // cover lorong tengah depo
  barrier(b, 10.8, -33.2, { rotY: PI / 2, mat: 'concrete' });
  barrier(b, -10.8, -33.2, { rotY: PI / 2, mat: 'concrete' });
  sandbags(b, 10.9, -29.4, { w: 2.2, rotY: PI / 2 });
  sandbags(b, -10.9, -29.4, { w: 2.2, rotY: PI / 2 });
  barrel(b, 10.6, -30.6, { mat: 'paintRed' });
  crate(b, -10.7, -30.4, { rotY: 0.15, s: 0.85 });

  /* ---------------- jalan depan utara & cover zona spawn ---------------- */
  sandbags(b, -13.6, -37.8, { w: 2.6, rotY: PI / 2 });
  barrel(b, -14.8, -36.4, { mat: 'paintOrange' });
  barrier(b, 13.6, -38.8, { rotY: PI / 2, mat: 'concrete' });
  barrel(b, 13.6, -41.2, { mat: 'paintBlue' });
  pickup(b, 15.4, -39.8, { rotY: PI / 2, color: 'paintWhite' });
  crateStack(b, -13.4, -41.0, { rotY: 0.15, s: 0.88 });
  crateStack(b, 14.9, -33.6, { rotY: 0.1, s: 0.82 });
  tarpCanopy(b, -14.8, -42.2, 3.4, 2.4, { mat: 'tarpBlue', h: 2.5, rotY: 0 });
  b.box(1.8, 0.9, 0.6, 'woodDark', -14.8, -42.5, 0, { tag: 'cover' });
  // gerbang & papan depo utara
  for (const px of [-3.6, 3.6]) b.box(0.3, 3.8, 0.3, 'metalDark', px, -43.9, 0, { tag: 'pole' });
  b.deco(7.9, 0.18, 0.26, 'metalDark', 0, -43.9, 3.7, {});
  b.sign('DEPO LOGISTIK\nJALUR UTARA — STASIUN KALIWUNGU', { x: 0, y: 3.12, z: -43.74, w: 6.2, h: 0.95, rotY: 0, bg: '#1f3a31', fg: '#efe6cf', fg2: '#d8b16a', accent: '#c39b45', seed: 92 });
  b.flag(-4.8, -44.4, 0, { h: 5.2, s: 0.9, rotY: 0.08 });
  b.flag(4.8, 44.4, 0, { h: 5.2, s: 0.9, rotY: -0.08 });

  /* ---------------- sisi barat/timur luar ---------------- */
  // barat daya: parkir & gudang kecil
  angkot(b, -35.0, 14.0, { rotY: PI / 2, color: 'paintTeal' });
  pickup(b, -34.5, 24.5, { rotY: PI / 2, color: 'paintYellow' });
  crateStack(b, -39.5, 14.2, { rotY: 0.15, s: 0.9, three: true });
  barrel(b, -39.0, 17.6, { mat: 'paintRed' });
  barrel(b, -38.2, 18.2, { mat: 'paintBlue' });
  sandbags(b, -29.0, 17.2, { w: 2.4, rotY: 0 });
  barrier(b, -28.6, 25.6, { rotY: PI / 2, mat: 'concrete' });
  crateStack(b, -40.8, 26.0, { rotY: -0.15, s: 0.85 });
  // timur daya: parkir truk & kontainer
  truck(b, 36.0, 15.5, { rotY: PI / 2, color: 'paintBlue', cargoMat: 'corrRed' });
  angkot(b, 37.5, 26.0, { rotY: PI / 2, color: 'paintRed' });
  crateStack(b, 30.4, 13.4, { rotY: 0.12, s: 0.9, three: true });
  barrel(b, 29.6, 16.4, { mat: 'paintYellow' });
  sandbags(b, 31.8, 19.6, { w: 2.4, rotY: 0 });
  barrier(b, 29.0, 23.4, { rotY: PI / 2, mat: 'concrete' });
  crateStack(b, 41.0, 21.6, { rotY: 0.15, s: 0.85 });
  barrel(b, 40.2, 18.0, { mat: 'paintGreen' });
  // barat laut: kontainer & tumpukan
  container(b, -41.0, -11.0, { rotY: PI / 2, mat: 'corrBlue', len: 5.4 });
  container(b, -41.5, -16.8, { rotY: 0, mat: 'corrGreen', len: 5.2 });
  crateStack(b, -37.6, -13.2, { rotY: 0.15, s: 0.9, three: true });
  barrel(b, -37.4, -16.2, { mat: 'paintOrange' });
  sandbags(b, -35.0, -19.6, { w: 2.4, rotY: 0 });
  barrel(b, -36.6, -9.4, { mat: 'paintYellow' });
  // timur laut: kontainer & truk
  container(b, 41.2, -13.0, { rotY: PI / 2, mat: 'corrOrange', len: 5.2 });
  truck(b, 40.8, -21.0, { rotY: 0, color: 'paintBlue', cargoMat: 'corrWhite' });
  crateStack(b, 36.2, -13.6, { rotY: -0.15, s: 0.9, three: true });
  barrel(b, 36.0, -16.4, { mat: 'paintBlue' });
  sandbags(b, 36.4, -19.4, { w: 2.4, rotY: 0 });
  barrel(b, 38.4, -9.6, { mat: 'paintRed' });

  /* ---------------- utilitas sabuk luar ---------------- */
  for (const px of [-30.0, -14.0, 14.0, 30.0]) powerPole(b, px, -34.6, { rotY: 0, span: 16, h: 7.2 });
  for (const [x, z, ry] of [
    [-13.0, 31.6, PI / 2], [13.0, 31.6, PI / 2], [-22.0, 30.6, PI / 2], [22.0, 30.6, PI / 2],
    [-44.0, 39.0, 0], [44.0, 39.0, PI], [-15.5, -35.0, PI / 2], [15.5, -35.0, PI / 2],
    [-30.0, -35.0, PI / 2], [30.0, -35.0, PI / 2], [-44.0, -35.6, 0], [44.0, -35.6, PI],
    [-44.0, 8.0, 0], [44.0, 8.0, PI], [-44.0, 24.0, 0], [44.0, 24.0, PI],
  ]) streetLamp(b, x, z, { rotY: ry, h: 5.8, lit: 'lampWarm' });

  /* ---------------- vegetasi ---------------- */
  // planter tepi plaza selatan
  for (const sx of [-1, 1]) {
    for (const pz of [17.0, 27.0, 37.0]) b.plane(2.2, 8.0, 'grass', sx * 43.7, pz, 0.03);
  }
  for (const [x, z, s, seed] of [
    [-43.7, -43.9, 1.0, 71], [43.7, -43.9, 1.0, 73], [-43.7, 43.9, 0.95, 75], [43.7, 43.9, 0.95, 77],
    [-29.5, -44.3, 0.85, 79], [29.5, -44.3, 0.85, 81], [-11.5, -44.4, 0.8, 83], [11.5, -44.4, 0.8, 85],
    [-42.0, -6.9, 0.85, 87], [42.0, 6.9, 0.85, 89],
  ]) bambooClump(b, x, z, { s, seed, col: true });
  for (const [x, z, s, h] of [
    [-43.7, 17.0, 0.88, 6.0], [43.7, 17.0, 0.88, 6.0], [-43.7, 27.0, 0.9, 6.1], [43.7, 27.0, 0.9, 6.1],
    [-44.1, -32.5, 0.86, 5.9], [44.1, -32.5, 0.86, 5.9],
  ]) palm(b, x, z, { s, h, lean: (x > 0 ? -1 : 1) * 0.05 });
  for (const [x, z, s] of [
    [-23.0, 11.2, 0.9], [23.6, 14.0, 0.88], [-24.6, -11.4, 0.9], [25.4, -4.8, 0.85], [-25.0, 16.6, 0.82],
    [-43.7, 37.0, 0.84], [43.7, 37.0, 0.84], [-44.0, -8.6, 0.84], [44.0, -8.8, 0.84],
    [-22.0, -44.2, 0.84], [22.0, -44.2, 0.84], [-36.0, -44.1, 0.82], [36.0, -44.1, 0.82],
  ]) tree(b, x, z, { s, col: true });
  for (const [x, z, s, seed] of [
    [-20.6, 9.0, 0.9, 61], [20.0, 8.8, 0.88, 63], [15.0, 11.2, 0.85, 65], [-17.6, 24.6, 0.9, 67],
    [-43.8, 32.8, 0.85, 69], [43.8, 32.8, 0.85, 70], [-44.2, -11.5, 0.85, 72], [44.2, -11.5, 0.85, 74],
  ]) banana(b, x, z, { s, seed });
  for (const [gx, gz, gw, gd, gc] of [
    [-22, 24.9, 8, 2.6, 26], [22, 24.8, 8, 2.6, 24], [-25.8, 14, 2.2, 16, 24], [25.8, 15, 2.2, 14, 22],
    [-10, 9.5, 8, 1.2, 14], [12, 9.6, 8, 1.2, 14], [0, -24.8, 9, 2.4, 28], [-22, -24.8, 7, 2.4, 22], [21, -25.2, 8, 1.6, 16],
    // planter, tepi utara, tepi selatan & pinggir depo
    [-43.7, 17.0, 1.9, 7.4, 22], [43.7, 17.0, 1.9, 7.4, 22], [-43.7, 27.0, 1.9, 7.4, 22], [43.7, 27.0, 1.9, 7.4, 22],
    [-43.7, 37.0, 1.9, 7.4, 22], [43.7, 37.0, 1.9, 7.4, 22],
    [-24, -44.5, 34, 1.6, 44], [24, -44.5, 34, 1.6, 44], [0, 44.8, 84, 0.9, 36],
    [-30, -27.0, 14, 1.2, 14], [30, -27.0, 14, 1.2, 14],
    [-13.2, -34.4, 1.2, 1.2, 8], [13.2, -34.4, 1.2, 1.2, 8],
    [-36, -34.4, 6, 1.0, 10], [36, -34.4, 6, 1.0, 10],
  ]) grassTufts(b, gx, gz, gw, gd, gc, { seed: Math.round(gx * 3 + gz * 5 + 50) });

  /* ---------------- papan & bendera ---------------- */
  b.flag(-22.6, 9.6, 0, { h: 5.4, s: 0.9, rotY: 0.08 });
  b.sign('PLAZA STASIUN\nKAWASAN EVAKUASI 02', { x: 22.0, y: 2.4, z: 10.0, w: 3.6, h: 1.05, rotY: -PI / 2, bg: '#1f3a31', fg: '#efe6cf', fg2: '#d8b16a', seed: 85 });
  for (const pz of [9.2, 10.8]) b.cyl(0.05, 0.07, 2.1, 'metalGray', 22.15, pz, 0, { seg: 8 });

  /* ---------------- menara air depo timur (landmark) ---------------- */
  {
    const wx = 30.6, wz = -7.8;
    b.plane(4.8, 4.8, 'concreteGround', wx, wz, 0.03);
    for (const [ox, oz] of [[-1.15, -1.15], [1.15, -1.15], [-1.15, 1.15], [1.15, 1.15]]) {
      b.box(0.2, 5.8, 0.2, 'metalGray', wx + ox, wz + oz, 0, { tag: 'pole' });
      b.deco(0.42, 0.12, 0.42, 'concreteDark', wx + ox, wz + oz, 0, {});
    }
    b.deco(2.7, 0.16, 0.16, 'metalDark', wx, wz - 1.15, 2.9, {});
    b.deco(2.7, 0.16, 0.16, 'metalDark', wx, wz + 1.15, 2.9, {});
    b.deco(0.16, 0.16, 2.7, 'metalDark', wx - 1.15, wz, 2.9, {});
    b.deco(0.16, 0.16, 2.7, 'metalDark', wx + 1.15, wz, 2.9, {});
    b.deco(0.11, 5.2, 0.11, 'metalDark', wx - 1.15, wz - 1.15, 0.6, { rz: 0.36 });
    b.deco(0.11, 5.2, 0.11, 'metalDark', wx + 1.15, wz + 1.15, 0.6, { rz: -0.36 });
    b.cyl(1.95, 1.95, 2.5, 'paintWhite', wx, wz, 6.0, { seg: 18 });
    b.cyl(2.02, 2.02, 0.22, 'metalDark', wx, wz, 6.0, { seg: 18 });
    b.cyl(2.02, 2.02, 0.2, 'metalDark', wx, wz, 7.95, { seg: 18 });
    b.cyl(0.25, 2.25, 0.95, 'corrugatedRust', wx, wz, 8.5, { seg: 18 });
    b.cyl(0.06, 0.06, 0.9, 'metalDark', wx, wz, 9.4, { seg: 6 });
    b.deco(0.08, 5.0, 0.38, 'metalGray', wx + 1.86, wz, 1.1, {});
    b.deco(1.95, 0.08, 0.1, 'metalGray', wx + 1.86, wz, 9.4, {});
    b.sign('MENARA AIR\nDEPO TIMUR — STASIUN KALIWUNGU', { x: wx, y: 4.35, z: wz + 2.05, w: 3.2, h: 0.9, rotY: 0, bg: '#1f3a31', fg: '#efe6cf', fg2: '#d8b16a', seed: 96 });
    b.cyl(0.06, 0.075, 2.2, 'metalGray', wx - 2.4, wz + 1.9, 0, { seg: 8, collider: true, tag: 'pole' });
    b.cyl(0.06, 0.075, 2.2, 'metalGray', wx + 2.4, wz + 1.9, 0, { seg: 8, collider: true, tag: 'pole' });
  }

  // genangan hujan & barang tambahan di plaza/depo
  puddle(b, -15.6, 29.0, 2.6, 1.2, { rotY: 0.15 });
  puddle(b, 14.8, 27.4, 2.2, 1.1, { rotY: -0.2 });
  puddle(b, 28.6, 38.8, 2.4, 1.2, { rotY: 0.1 });
  puddle(b, -33.4, 38.2, 2.2, 1.0, { rotY: -0.1 });
  puddle(b, 7.6, -27.6, 2.2, 1.0, { rotY: 0.12 });
  puddle(b, -16.6, -18.2, 2.0, 0.9, { rotY: -0.15 });
  puddle(b, 34.2, -10.4, 1.8, 0.9, { rotY: 0.2 });
  crateStack(b, -24.6, 12.4, { rotY: 0.16, s: 0.82 });
  barrel(b, -22.9, 12.2, { mat: 'paintBlue' });
  crateStack(b, 4.2, -24.4, { rotY: -0.14, s: 0.82 });
  barrel(b, 5.2, -23.2, { mat: 'paintYellow' });

  /* ---------------- objektif mode ---------------- */
  b.objective('bomb', -25.0, 14.0, 'A');
  b.objective('bomb', -1.0, -22.5, 'B');
  b.objective('zones', -25.0, 14.0, 'A');
  b.objective('zones', 0.0, 17.5, 'B');
  b.objective('zones', 19.5, -22.5, 'C');

  /* ---------------- spawn & hotspot ---------------- */
  // garuda di plaza parkir terbuka selatan (z 38,4..40,6), menghadap pusat
  for (const [sx, sz] of [
    [-10.5, 39.2], [-7.0, 40.4], [-3.5, 39.4], [0, 40.6], [3.5, 39.4], [7.0, 40.4], [10.5, 39.2],
    [-5.2, 38.4], [5.2, 38.4],
  ]) b.addSpawn('garuda', sx, sz);
  // naga di jalan depan terbuka utara (z -38,4..-40,6), menghadap pusat
  for (const [sx, sz] of [
    [-10.5, -39.2], [-7.0, -40.4], [-3.5, -39.4], [0, -40.6], [3.5, -39.4], [7.0, -40.4], [10.5, -39.2],
    [-5.2, -38.4], [5.2, -38.4],
  ]) b.addSpawn('naga', sx, sz);

  for (const [hx, hz, hr] of [
    // inti lama
    [0, 4.6, 4], [-9, 4.8, 4], [8, 4.4, 4], [-8, -5.0, 4], [2, -5.0, 4], [-11.3, 0, 3], [-1.3, 0, 3], [10.6, 0, 3],
    [-8, 13.0, 5], [3, 13.6, 5], [13.5, 10.6, 4], [10, 20.6, 5], [-10, 20.8, 5], [-21, 12.0, 5], [21, 10.5, 4],
    [-8, -21.0, 5], [8, -21.0, 5], [17, -14.0, 4], [-22, -9.0, 4], [21, -6.0, 4], [-19.5, -15.5, 4],
    // plaza parkir luar (selatan)
    [0, 36.5, 5], [0, 41.5, 4], [-23.2, 36.0, 5], [23.2, 36.0, 5],
    [-33.5, 42.2, 5], [32.5, 42.2, 4], [24.2, 42.0, 4], [-40.0, 33.0, 5], [39.0, 33.0, 5],
    [-40.5, 41.0, 4], [40.5, 41.0, 4], [-28.0, 20.0, 5], [29.0, 19.0, 5], [-42.0, 20.0, 5], [42.0, 18.0, 5],
    // sisi luar barat laut / timur laut
    [-34.5, -12.5, 5], [-34.0, -22.0, 5], [34.0, -12.5, 5], [32.0, -22.5, 5],
    // depo logistik
    [18.5, -34.2, 4], [-24.0, -34.2, 4], [32.0, -34.0, 4],
    // jalan depan utara & gerbang
    [0, -37.5, 5], [-20, -39.5, 5], [20, -39.5, 5], [-36, -39.0, 5], [36, -39.0, 5],
    [-9.5, -43.0, 4], [9.5, -43.0, 4],
    // titik objektif & menara air
    [-25.0, 14.0, 5], [-1.0, -22.5, 5], [0.0, 17.5, 5], [19.5, -22.5, 5], [30.6, -7.8, 5],
  ]) b.hotspot(hx, hz, hr);
}

export default { meta, build };
