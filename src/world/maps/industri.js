// Map 06 — KAWASAN INDUSTRI UTARA
// Gudang logistik, bengkel mesin, kontainer bertumpuk, tangki bahan bakar, cerobong,
// forklift, dan pos jaga di ujung utara pelabuhan. Langit jingga smog dan lantai beton retak.
import {
  palm, banana, tree, bambooClump, grassTufts, crate, crateStack, barrel, sandbags, barrier,
  angkot, pickup, truck, motorbike, powerPole, streetLamp, tarpCanopy, container, storageTank,
  billboard, anchor, groundStrip, puddle,
} from '../props.js';

const PI = Math.PI;

export const meta = {
  id: 'industri',
  name: 'KAWASAN INDUSTRI UTARA',
  sector: 'SEKTOR PELABUHAN // BLOK C',
  type: 'ZONA INDUSTRI',
  grid: '09-F',
  time: '17:05 WIB',
  weather: 'BERASAP',
  threat: 'TINGGI',
  accent: '#e58a4a',
  envLabel: 'JINGGA SMOG',
  desc: 'Gudang logistik dan tangki bahan bakar di ujung utara pelabuhan. Jalan dinas membelok di antara kontainer yang tidak lagi berjajar, gantry crane kuning membingkai yard, dan asap cerobong menelan langit jingga.',
  intel: [
    'Kontainer tidak lagi sejajar: lorong di antaranya berbelok dan beberapa membentuk halaman buntu.',
    'Tangki bahan bakar besar memblokir pandangan; jangan berhenti berlama-lama di dekatnya.',
    'Gantry crane kuning di yard tengah dan cerobong asap adalah penanda arah; gudang rendah menyediakan jalur dalam yang gelap.',
  ],
};

/* ------------------------- gudang / bengkel ------------------------- */
function industrialHall(b, x, z, opts = {}) {
  const w = opts.w ?? 19, d = opts.d ?? 11, h = opts.h ?? 6.3, y = 0, ry = opts.rotY ?? 0;
  const wall = opts.wall || 'corrugatedDark';
  const roof = opts.roof || 'corrugatedRust';
  const A = anchor(x, z, ry);
  const at = (lx, lz) => A.at(lx, lz);
  const rise = opts.rise ?? 1.65;
  const half = d / 2 + 0.7;
  const ry2 = 0;

  // badan
  b.box(w, h, d, wall, x, z, y, { rotY: ry, tag: 'building' });
  // alas beton & pita
  b.deco(w + 0.14, 1.15, d + 0.14, 'concreteDark', x, z, y, { rotY: ry });
  b.deco(w + 0.1, 0.22, d + 0.1, 'metalOlive', x, z, y + h - 1.05, { rotY: ry });
  for (let lx = -w / 2 + 1.1; lx <= w / 2 - 1; lx += 4.2) {
    for (const s of [-1, 1]) {
      const [px, pz] = at(lx, s * (d / 2 + 0.07));
      b.deco(0.26, h - 0.25, 0.12, 'metalDark', px, pz, y + 0.03, { rotY: ry });
    }
  }
  // atap pelana
  const ang = Math.atan2(rise, half);
  const slopeLen = Math.hypot(half, rise) + 0.3;
  for (const s of [-1, 1]) {
    const [rx, rz] = at(0, s * half / 2);
    b.deco(w + 1.2, 0.15, slopeLen, roof, rx, rz, y + h + rise - rise / 2 + 0.05, { rotY: ry, rx: s * ang });
  }
  const [rrx, rrz] = at(0, 0);
  b.deco(w + 1.5, 0.2, 0.32, 'metalDark', rrx, rrz, y + h + rise + 0.08, { rotY: ry });
  // ventilator atap & skylight
  for (const lx of opts.vents ?? [-w * 0.28, 0, w * 0.28]) {
    const [vx, vz] = at(lx, 0);
    b.deco(1.2, 0.6, 1.2, 'metalGray', vx, vz, y + h + rise + 0.18, { rotY: ry });
    b.deco(1.5, 0.1, 1.5, 'metalDark', vx, vz, y + h + rise + 0.78, { rotY: ry });
  }
  // fasad depan (lokal +Z)
  const fz = d / 2 + 0.075;
  const bays = opts.bays || (w > 15 ? [-w * 0.32, 0, w * 0.32] : [-w * 0.24, w * 0.24]);
  const doorW = opts.doorW ?? (w > 15 ? 3.1 : 2.6), doorH = opts.doorH ?? (w > 15 ? 4.0 : 3.0);
  for (const bx of bays) {
    const [px, pz] = at(bx, fz + 0.03);
    b.deco(doorW + 0.38, doorH + 0.3, 0.1, 'paintYellow', px, pz, y + 0.03, { rotY: ry });
    const [dx, dz] = at(bx, fz + 0.09);
    b.deco(doorW, doorH, 0.08, opts.door || 'paintBlack', dx, dz, y + 0.03, { rotY: ry });
    for (let i = 1; i < 9; i++) {
      const [sx, sz] = at(bx, fz + 0.14);
      b.deco(doorW - 0.1, 0.045, 0.02, 'metalGray', sx, sz, y + i * (doorH / 9), { rotY: ry });
    }
    // pita hazard di lantai depan pintu
    const [hx, hz] = at(bx, d / 2 + 1.0);
    b.plane(doorW + 0.5, 0.28, 'lineYellow', hx, hz, y + 0.032, { rotY: ry });
    for (const s of [-1, 1]) {
      const [lx, lz] = at(bx + s * (doorW / 2 + 0.58), d / 2 + 0.35);
      b.deco(0.18, 1.35, 0.18, 'paintYellow', lx, lz, y + 0.03, { rotY: ry });
    }
  }
  // jendela clerestory & lampu dinding
  for (let i = 0; i < Math.floor(w / 3.6); i++) {
    const lx = -w / 2 + 2.2 + i * 3.5;
    const [gx, gz] = at(lx, fz);
    if (Math.abs(lx - bays[0]) < doorW / 2 + 0.7 || Math.abs(lx - bays[bays.length - 1]) < doorW / 2 + 0.7) continue;
    b.deco(1.9, 0.72, 0.07, 'glass', gx, gz, y + h - 1.95, { rotY: ry });
    b.deco(2.1, 0.09, 0.1, 'metalDark', gx, gz, y + h - 2.16, { rotY: ry });
    const [wx, wz] = at(lx, fz + 0.12);
    b.deco(0.32, 0.17, 0.2, 'lampWarm', wx, wz, y + doorH + 0.45, { rotY: ry });
  }
  // sisi samping: jendela
  for (const s of [-1, 1]) {
    for (const lz of [-d * 0.22, d * 0.22]) {
      const [gx, gz] = at(s * (w / 2 + 0.065), lz);
      b.deco(0.07, 0.75, 1.8, 'glass', gx, gz, y + h - 2.1, { rotY: ry });
      b.deco(0.07, 1.0, 0.95, 'glass', gx, gz, y + 1.9, { rotY: ry });
    }
  }
  // papan nama
  const [sx, sz] = at(0, fz + 0.18);
  const signH = opts.signH ?? 0.95;
  b.sign(opts.sign || 'GUDANG LOGISTIK', { x: sx, y: y + h - 0.48, z: sz, w: Math.min(w * 0.62, 11.2), h: signH, rotY: ry, bg: opts.signBg ?? '#172f3d', fg: opts.signFg ?? '#f0e8d4', fg2: opts.signFg2 ?? '#e6b45c', accent: '#b7412f', seed: 141, distress: 0.5 });
  // pipa & lampu luar
  const [px, pz] = at(w * 0.3, fz + 0.34);
  b.cyl(0.1, 0.1, 1.2, 'metalGray', px, pz, y, { seg: 8 });
  b.deco(0.5, 0.72, 0.34, 'metalGray', px, pz, y + 1.15, { rotY: ry });
  return { w, d, h, y };
}

/* ------------------------- pos jaga ------------------------- */
function guardPost(b, x, z) {
  b.box(2.2, 2.55, 2.2, 'plaster', x, z, 0.02, { tag: 'building' });
  b.deco(2.34, 0.16, 2.34, 'concreteDark', x, z, 0.02, {});
  b.deco(3.0, 0.16, 3.0, 'corrugatedRust', x, z, 2.72, { rx: 0.04 });
  b.deco(3.2, 0.12, 0.24, 'metalDark', x, z, 2.95, {});
  // jendela depan (menghadap -Z? kita pasang di semua sisi yang terlihat)
  for (const [dx, dz, ry] of [[0, 1.12, 0], [0, -1.12, PI], [1.12, 0, PI / 2], [-1.12, 0, -PI / 2]]) {
    b.deco(1.35, 0.95, 0.06, 'metalDark', x + dx, z + dz, 1.32, { rotY: ry });
    b.deco(1.1, 0.72, 0.07, 'windowLitCool', x + dx * 1.005, z + dz * 1.005, 1.42, { rotY: ry });
  }
  b.deco(0.92, 2.05, 0.07, 'paintTeal', x, z + 1.13, 0.04, {});
  b.deco(0.72, 0.6, 0.075, 'glass', x, z + 1.17, 1.4, {});
  b.sign('POS JAGA', { x: x, y: 2.3, z: z - 1.15, w: 1.5, h: 0.36, rotY: PI, bg: '#e2d8bf', fg: '#283127', seed: 142 });
  // palang portal
  b.box(0.26, 1.05, 0.26, 'paintYellow', x + 1.7, z - 0.6, 0.02, { tag: 'pole' });
  b.deco(5.6, 0.16, 0.16, 'paintRed', x + 3.4, z - 0.6, 0.86, {});
  for (let i = 0; i < 6; i++) b.deco(0.36, 0.17, 0.17, 'paintWhite', x + 1.2 + i * 0.88, z - 0.6, 0.86, {});
}

/* ------------------------- tiang lampu tinggi ------------------------- */
function highMast(b, x, z, rotY = 0) {
  const A = anchor(x, z, rotY);
  b.cyl(0.1, 0.2, 9.2, 'metalGray', x, z, 0.03, { seg: 10, collider: true, tag: 'pole' });
  b.deco(0.55, 0.3, 0.55, 'concreteDark', x, z, 0.03, {});
  const [ax, az] = A.at(0, 0);
  b.deco(3.6, 0.13, 0.18, 'metalDark', ax, az, 9.1, { rotY });
  for (const dx of [-1.5, -0.5, 0.5, 1.5]) {
    const [px, pz] = A.at(dx, 0.22);
    b.deco(0.62, 0.24, 0.5, 'metalDark', px, pz, 9.25, { rotY });
    const [lx, lz] = A.at(dx, 0.26);
    b.deco(0.46, 0.06, 0.38, 'lampWhite', lx, lz, 9.2, { rotY });
  }
}

/* ------------------------- forklift ------------------------- */
function forklift(b, x, z, rotY = 0, color = 'paintYellow') {
  const A = anchor(x, z, rotY);
  const at = (lx, lz) => A.at(lx, lz);
  // roda
  for (const lx of [-0.62, 0.62]) for (const lz of [-0.58, 0.58]) {
    const [px, pz] = at(lx, lz);
    b.cyl(0.3, 0.3, 0.22, 'rubber', px, pz, 0.12, { seg: 12, rz: PI / 2, rotY });
  }
  const [bx, bz] = at(0, 0);
  b.deco(1.5, 0.62, 1.12, color, bx, bz, 0.42, { rotY });
  const [cx, cz] = at(-0.18, 0);
  b.deco(0.74, 0.7, 0.92, 'paintBlack', cx, cz, 1.02, { rotY });
  for (const s of [-1, 1]) {
    for (const lx of [-0.5, 0.18]) {
      const [px, pz] = at(lx, s * 0.4);
      b.deco(0.09, 1.35, 0.09, 'metalDark', px, pz, 1.0, { rotY });
    }
  }
  const [rx, rz] = at(-0.18, 0);
  b.deco(1.0, 0.09, 1.05, 'metalDark', rx, rz, 2.32, { rotY });
  // tiang angkat & garpu
  for (const s of [-1, 1]) {
    const [px, pz] = at(0.82, s * 0.33);
    b.deco(0.14, 2.25, 0.14, 'metalDark', px, pz, 0.25, { rotY });
    const [fx, fz] = at(1.48, s * 0.3);
    b.deco(1.25, 0.055, 0.12, 'steel', fx, fz, 0.2, { rotY });
  }
  const [tx, tz] = at(0.84, 0);
  b.deco(0.16, 0.12, 0.95, 'metalGray', tx, tz, 1.2, { rotY });
  const [lx2, lz2] = A.at(0.3, 0);
  b.deco(0.16, 0.14, 0.32, 'lampWhite', lx2, lz2, 1.82, { rotY });
  b.collider(2.25, 1.35, 1.9, x, z, 0.05, { tag: 'vehicle' });
}

function tankPipe(b, x1, z1, x2, z2, y, mat = 'metalGray') {
  const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz);
  const ry = Math.atan2(dx, dz);
  // pipa sepanjang sumbu lokal Z yang diputar
  b.cyl(0.13, 0.13, len, mat, (x1 + x2) / 2, (z1 + z2) / 2, y, { seg: 8, rx: PI / 2, rotY: ry });
}

export function build(b) {
  b.setBounds(-45.5, 45.5, -45.5, 45.5);
  b.setEnv({
    skyTop: 0x353b52,
    skyHorizon: 0xe18b54,
    skyGround: 0x524843,
    sunDir: [0.6, 0.22, 0.68],
    sunColor: 0xff9f5c,
    sunIntensity: 3.1,
    hemiSky: 0x9a9099,
    hemiGround: 0x5c4c43,
    hemiIntensity: 0.52,
    fogColor: 0xb78466,
    fogDensity: 0.0155,
    exposure: 1.03,
    cloudiness: 0.7,
    cloudColor: 0xd88d5f,
  });

  /* ---------------- lantai pabrik ---------------- */
  b.ground(220, 220, 'dirt', 0, 0, 0);
  b.plane(100, 100, 'concreteGround', 0, 0, 0.018);
  // jalan dinas membelok dari gerbang selatan ke yard tengah lalu ke depo utara
  const YARD_ROAD = [[0.4, 46], [0.8, 40], [1.4, 34], [2.8, 28], [1.4, 22], [-0.6, 16], [-1.8, 10], [-0.2, 4], [1.8, -2], [2.2, -9], [0.8, -16], [-0.4, -23], [0.4, -31], [0.8, -38], [0.4, -46]];
  for (let i = 0; i < YARD_ROAD.length - 1; i++) {
    const [x1, z1] = YARD_ROAD[i], [x2, z2] = YARD_ROAD[i + 1];
    groundStrip(b, x1, z1, x2, z2, 7.6, 'gravel', { y: 0.025 });
    groundStrip(b, x1, z1, x2, z2, 5.6, 'asphalt', { y: 0.030 });
  }
  const dash = (x1, z1, x2, z2) => {
    const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz), ry = Math.atan2(-dz, dx);
    for (let t = 1.6; t < len - 1.0; t += 3.7) b.plane(1.45, 0.13, 'lineWhite', x1 + dx * t / len, z1 + dz * t / len, 0.035, { rotY: ry });
  };
  for (let i = 0; i < YARD_ROAD.length - 1; i++) dash(YARD_ROAD[i][0], YARD_ROAD[i][1], YARD_ROAD[i + 1][0], YARD_ROAD[i + 1][1]);
  b.plane(9.2, 8.4, 'concreteGround', -12.8, -5.2, 0.03); // apron gudang
  // marka kuning putus-putus (tidak lagi garis lurus 91 m)
  for (const [x1, z1, x2, z2] of [
    [-31, 12.7, -12, 12.4], [-2.5, 12.6, 10, 12.8], [17, 12.9, 31, 12.5],
    [-33, 27.9, -18, 27.4], [13, 27.8, 30, 27.2], [-29, -27.7, -9, -28.2], [9, -28.0, 26, -27.5],
    [-30, 42.0, -14, 42.3], [14, -42.2, 30, -41.9],
  ]) {
    const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz), ry = Math.atan2(-dz, dx);
    b.plane(len, 0.16, 'lineYellow', (x1 + x2) / 2, (z1 + z2) / 2, 0.034, { rotY: ry });
  }
  // tambalan beton/kerikil & area aus
  for (const [x, z, w, d, ry, mat] of [
    [-28.4, -34.4, 17.0, 11.0, 0.07, 'gravel'], [27.8, 34.8, 18.0, 10.5, -0.06, 'gravel'],
    [-30.8, 35.4, 14.0, 9.0, 0.05, 'concreteGround'], [31.4, -35.2, 15.0, 9.6, -0.05, 'concreteGround'],
    [12.4, 26.2, 10.0, 6.0, 0.12, 'gravel'], [-12.6, -28.4, 9.0, 5.4, -0.1, 'gravel'],
  ]) b.plane(w, d, mat, x, z, 0.027, { rotY: ry });
  for (const [x, z, w, d] of [[-5.0, 18.4, 1.9, 0.65], [12.5, 7.6, 2.2, 0.6], [-17.5, 6.0, 2.0, 0.6]]) {
    b.plane(w, d, 'metalDark', x, z, 0.036);
    for (let i = 0; i < Math.floor(w / 0.14); i++) b.plane(0.055, d - 0.12, 'black', x - w / 2 + 0.08 + i * 0.14, z, 0.04);
  }
  puddle(b, -7.8, 13.4, 2.2, 1.2, { rotY: 0.2 });
  puddle(b, 5.4, 21.4, 2.6, 1.3, { rotY: -0.15 });
  puddle(b, 3.2, -7.4, 2.0, 1.0, { rotY: 0.1 });
  puddle(b, -6.8, -18.4, 2.4, 1.1, { rotY: -0.2 });
  puddle(b, 18.4, 25.4, 2.2, 1.0, { rotY: 0.25 });
  puddle(b, -25.6, 28.8, 2.2, 1.1, { rotY: -0.1 });
  puddle(b, 26.8, -12.6, 2.0, 1.0, { rotY: 0.18 });
  // bercak oli & retak
  for (const [x, z, r] of [[-6.4, -6.8, 0.7], [6.1, 9.2, 0.55], [16.4, 4.2, 0.65], [-17.2, 8.9, 0.5], [2.2, 19.0, 0.6]]) {
    b.plane(r * 2.4, r * 1.5, 'water', x, z, 0.039, { rotY: (x * 0.37) % 1.2 });
  }

  /* ---------------- batas kawasan: pagar seng ---------------- */
  for (const s of [-1, 1]) {
    b.box(0.5, 2.8, 91.6, 'corrugatedDark', s * 45.75, 0, 0, { tag: 'boundary' });
    b.box(91.6, 2.8, 0.5, 'corrugatedDark', 0, s * 45.75, 0, { tag: 'boundary' });
  }
  for (let i = -42; i <= 42; i += 4.0) {
    for (const s of [-1, 1]) {
      b.deco(0.16, 3.3, 0.16, 'metalDark', s * 45.3, i, 0, {});
      b.deco(0.16, 3.3, 0.16, 'metalDark', i, s * 45.3, 0, {});
    }
  }
  for (const s of [-1, 1]) {
    b.deco(0.08, 0.08, 90, 'metalGray', s * 45.25, 0, 3.05, {});
    b.deco(90, 0.08, 0.08, 'metalGray', 0, s * 45.25, 3.05, {});
  }
  // kawat berduri (visual)
  for (let i = -42; i <= 42; i += 2.0) {
    for (const s of [-1, 1]) {
      b.deco(0.04, 0.04, 0.07, 'metalGray', s * 45.25, i, 3.2, { rx: 0.6 });
      b.deco(0.07, 0.04, 0.04, 'metalGray', i, s * 45.25, 3.2, { rz: 0.6 });
    }
  }

  /* ---------------- bangunan utama ---------------- */
  industrialHall(b, -12.5, -15.5, {
    w: 19, d: 11, h: 6.3, rotY: 0, wall: 'corrugatedDark', roof: 'corrugatedRust',
    sign: 'GUDANG LOGISTIK 03\nPT. SAMUDRA KARSA — BLOK C', signBg: '#17303e', signFg: '#f0e7d2', signH: 1.05,
  });
  industrialHall(b, 18.5, -9.5, {
    w: 12, d: 7.5, h: 4.8, rotY: -PI / 2, wall: 'corrugated', roof: 'corrugatedRust', rise: 1.2,
    sign: 'BENGKEL MESIN & SUKU CADANG', signBg: '#203125', signFg: '#eee3c9', signH: 0.75, doorH: 3.0,
  });

  /* ---------------- kontainer bertumpuk ---------------- */
  // Klaster kontainer: sudut, panjang, dan tumpukan berbeda; lorong di antaranya berbelok.
  container(b, -14.8, 1.8, { rotY: 0.08, mat: 'corrBlue', len: 6.0 });
  container(b, -14.8, 1.8, { rotY: 0.16, mat: 'corrRed', len: 5.6, y: 2.6 });
  container(b, -20.8, 9.6, { rotY: PI / 2 + 0.07, mat: 'corrOrange', len: 5.6 });
  container(b, -20.8, 9.6, { rotY: PI / 2 - 0.04, mat: 'corrGreen', len: 5.4, y: 2.6 });
  container(b, -10.4, 17.0, { rotY: -0.1, mat: 'corrGrey', len: 6.0 });
  container(b, 8.6, 0.4, { rotY: 0.18, mat: 'corrGreen', len: 6.2 });
  container(b, 8.6, 0.4, { rotY: 0.09, mat: 'corrWhite', len: 5.8, y: 2.6 });
  container(b, 8.8, 16.4, { rotY: PI / 2 + 0.08, mat: 'corrOrange', len: 5.6 });
  container(b, 8.8, 16.4, { rotY: PI / 2 - 0.05, mat: 'corrBlue', len: 5.4, y: 2.6 });
  container(b, 16.6, 9.8, { rotY: PI / 2 - 0.15, mat: 'corrRed', len: 5.8 });
  container(b, 16.6, 9.8, { rotY: PI / 2 + 0.04, mat: 'corrBlue', len: 5.4, y: 2.6 });
  container(b, 9.8, 20.8, { rotY: 0.1, mat: 'corrBlue', len: 5.6 });
  container(b, 24.2, 1.0, { rotY: PI / 2 + 0.1, mat: 'corrWhite', len: 5.8 });
  container(b, 24.2, 1.0, { rotY: PI / 2 - 0.06, mat: 'corrOrange', len: 5.6, y: 2.6 });
  // nomor kontainer
  b.sign('SKU 481 902 7', { x: -14.8, y: 1.75, z: 3.14, w: 2.0, h: 0.32, rotY: 0.08, bg: '#d9d2c0', fg: '#22251f', border: 'rgba(30,30,25,0.5)', distress: 0.7, seed: 151 });
  b.sign('SKU 772 114 3', { x: 8.6, y: 1.72, z: 1.62, w: 2.0, h: 0.32, rotY: 0.18, bg: '#d9d2c0', fg: '#22251f', border: 'rgba(30,30,25,0.5)', distress: 0.7, seed: 152 });

  /* ---------------- tangki, pipa, cerobong ---------------- */
  storageTank(b, -21.6, 21.6, { r: 2.0, h: 5.3, mat: 'paintWhite' });
  storageTank(b, -16.0, 22.0, { r: 1.45, h: 4.2, mat: 'metalCream' });
  storageTank(b, 21.0, 22.4, { r: 1.7, h: 4.8, mat: 'paintWhite' });
  storageTank(b, 24.2, -18.2, { r: 1.5, h: 4.6, mat: 'metalCream' });
  tankPipe(b, -21.0, 21.6, -16.0, 22.0, 3.0, 'paintYellow');
  tankPipe(b, 21.0, 22.4, 23.8, 22.4, 2.9, 'metalGray');
  b.cyl(0.16, 0.16, 4.6, 'metalGray', -18.8, 21.9, 0, { seg: 8 });
  // pagar pengaman tangki
  for (const [x, z, ry] of [[-24.2, 21.6, 0], [-18.8, 21.6, 0], [-16.0, 24.0, PI / 2], [18.7, 22.4, 0], [23.4, 22.4, 0]]) {
    barrier(b, x, z, { rotY: ry, mat: 'concrete', len: 2.2 });
  }
  // cerobong asap
  for (const [x, z, h] of [[-25.4, -25.2, 14.5], [25.2, -25.4, 12.5], [25.0, 9.3, 9.8]]) {
    b.cyl(0.45, 0.86, h, 'brick', x, z, 0, { seg: 12, collider: true, tag: 'stack' });
    for (const yy of [h * 0.38, h * 0.7, h - 0.35]) b.cyl(0.5 + (h - yy) * 0.026, 0.52 + (h - yy) * 0.026, 0.42, yy > h * 0.65 ? 'paintRed' : 'paintWhite', x, z, yy, { seg: 12 });
    b.cyl(0.6, 0.52, 0.38, 'metalDark', x, z, h, { seg: 12 });
    b.deco(0.22, 0.22, 0.22, 'lampRed', x, z, h + 0.4, {});
  }
  // pipa dinding bengkel
  for (const zz of [-13.2, -12.6, -6.0, -5.4]) {
    b.cyl(0.11, 0.11, 8.2, 'metalGray', 14.35, zz, 3.5, { seg: 8, rx: PI / 2 });
  }

  /* ---------------- gantry crane kuning (landmark yard) ---------------- */
  for (const gx of [-18.9, -10.7]) {
    for (const gz of [0.0, 3.6]) {
      b.box(0.34, 7.4, 0.34, 'paintYellow', gx, gz, 0, { tag: 'pole' });
      b.deco(0.72, 0.25, 0.72, 'metalDark', gx, gz, 0, {});
      b.deco(0.5, 0.22, 0.5, 'paintBlack', gx, gz, 1.25, {});
    }
    b.deco(0.28, 0.34, 4.0, 'paintYellow', gx, 1.8, 7.05, {});
    b.deco(0.24, 0.24, 4.4, 'metalDark', gx, 1.8, 6.55, { rz: 0.3 });
  }
  b.deco(9.7, 0.42, 0.42, 'paintYellow', -14.8, 1.8, 7.2, {});
  b.deco(9.9, 0.12, 0.52, 'paintBlack', -14.8, 1.8, 7.62, {});
  b.deco(0.95, 0.44, 0.86, 'paintOrange', -14.0, 1.8, 6.78, {});
  b.deco(0.05, 2.5, 0.05, 'metalDark', -14.0, 1.8, 4.25, {});
  b.deco(0.52, 0.36, 0.36, 'metalDark', -14.0, 1.8, 3.9, {});
  b.sign('GANTRY 03\nSAMUDRA KARSA', { x: -14.8, y: 6.5, z: 2.07, w: 2.9, h: 0.7, rotY: 0, bg: '#e2b33c', fg: '#1d1c17', accent: '#20211d', seed: 157 });
  // kabel drum & palet di sekitar yard
  for (const [x, z, r, h] of [[-8.6, 4.8, 0.62, 0.76], [22.2, 5.2, 0.56, 0.72], [4.8, 22.6, 0.6, 0.74]]) {
    b.cyl(r, r, h, 'wood', x, z, 0.04, { seg: 14, collider: true, tag: 'cover' });
    b.cyl(r * 0.34, r * 0.34, h + 0.12, 'metalDark', x, z, 0.03, { seg: 10 });
  }
  b.box(2.0, 0.16, 1.4, 'wood', -6.8, -16.4, 0.04, { rotY: 0.18, tag: 'cover' });
  b.box(0.9, 0.62, 0.9, 'sandbag', -6.9, -16.4, 0.22, { rotY: 0.14 });
  b.box(0.9, 0.6, 0.9, 'woodDark', -5.8, -16.2, 0.22, { rotY: -0.12 });
  barrel(b, -7.8, -17.4, { mat: 'paintYellow' });

  /* ---------------- objektif mode ---------------- */
  b.objective('bomb', -5.2, 15.0, 'A');
  b.objective('bomb', -17.2, -3.2, 'B');
  b.objective('zones', -5.2, 15.0, 'A');
  b.objective('zones', -17.2, -3.2, 'B');
  b.objective('zones', 21.4, -21.4, 'C');

  /* ---------------- gerbang & pos jaga ---------------- */
  guardPost(b, -3.9, 21.6);
  b.flag(-6.4, 19.8, 0, { h: 4.8, s: 0.85, rotY: 0.06 });
  // papan gerbang masuk
  b.box(0.26, 4.3, 0.26, 'metalDark', 1.3, 21.1, 0, { tag: 'pole' });
  b.box(0.26, 4.3, 0.26, 'metalDark', 6.5, 21.1, 0, { tag: 'pole' });
  b.deco(5.6, 2.3, 0.2, 'paintGreen', 3.9, 21.1, 3.0, {});
  b.sign('KAWASAN INDUSTRI UTARA\nBLOK C — PELABUHAN', { x: 3.9, y: 4.08, z: 21.25, w: 5.3, h: 1.55, rotY: 0, bg: '#173628', fg: '#f0e8d3', fg2: '#e2b25d', accent: '#bd3c2d', seed: 153 });
  b.sign('AWAS KENDARAAN BERAT\nKECEPATAN MAKS. 15 KM/JAM', { x: 3.9, y: 4.08, z: 20.95, w: 5.3, h: 1.55, rotY: PI, bg: '#e4d8bc', fg: '#2f2c23', accent: '#a33a2d', seed: 154 });

  /* ---------------- kendaraan & perlindungan yard ---------------- */
  forklift(b, 6.4, 11.2, 0.2, 'paintYellow');
  forklift(b, -17.8, 15.8, -1.2, 'paintOrange');
  truck(b, 21.8, 14.2 + 0.4, { rotY: PI / 2, color: 'paintBlue', cargoMat: 'corrWhite' });
  pickup(b, -22.6, 3.6, { rotY: 0, color: 'paintWhite' });
  pickup(b, 13.8, 22.8, { rotY: PI / 2, color: 'paintRed' });
  barrier(b, 0.2, 18.8, { rotY: 0, mat: 'concrete' });
  sandbags(b, -3.4, 11.6, { w: 2.4, rotY: PI / 2 });
  crateStack(b, 5.6, 5.8, { rotY: 0.2, s: 0.92, three: true });
  barrel(b, 4.4, 5.2, { mat: 'paintBlue' });
  barrel(b, 4.0, 6.2, { mat: 'paintRed' });
  crateStack(b, -5.6, 9.0, { rotY: -0.15, s: 0.9, three: true });
  barrel(b, -6.8, 9.8, { mat: 'paintOrange' });
  sandbags(b, 11.2, 7.8, { w: 2.6, rotY: 0 });
  crateStack(b, 14.2, 4.8, { rotY: 0.1, s: 0.88 });
  barrel(b, 15.0, 3.8, { mat: 'paintYellow' });
  crateStack(b, -24.0, 5.0, { rotY: 0.2, s: 0.86 });
  barrel(b, -23.0, 5.9, { mat: 'paintGreen' });
  sandbags(b, 21.0, 7.6, { w: 2.2, rotY: PI / 2 });
  crateStack(b, 21.4, -1.2, { rotY: -0.1, s: 0.84 });
  // apron gudang: palet, drum, peti
  for (const bx of [-18.0, -12.7, -7.4]) {
    b.deco(1.8, 0.16, 1.4, 'wood', bx, -9.2, 0.04, {});
    crate(b, bx - 0.45, -9.2, { s: 0.85, y: 0.2, rotY: 0.04 });
    barrel(b, bx + 0.55, -9.2, { mat: bx < -10 ? 'paintBlue' : 'paintGreen', y: 0.2 });
  }
  crateStack(b, -6.4, -7.4, { rotY: 0.12, s: 0.9 });
  barrel(b, -5.2, -7.8, { mat: 'paintRed' });
  // dekat bengkel
  crateStack(b, 12.6, -4.6, { rotY: 0.22, s: 0.84 });
  barrel(b, 12.2, -6.0, { mat: 'paintOrange' });
  for (const [x, z, mat] of [[12.9, -10.8, 'paintBlue'], [13.6, -11.4, 'metalOlive'], [13.0, -11.9, 'paintRed']]) b.cyl(0.31, 0.31, 1.0, mat, x, z, 0.03, { seg: 12, collider: true, tag: 'cover' });
  // sudut tenggara
  crateStack(b, 15.9, 18.4, { rotY: 0.15, s: 0.9, three: true });
  barrel(b, 14.6, 19.2, { mat: 'paintBlue' });
  sandbags(b, 12.3, 16.8, { w: 2.6, rotY: PI / 2 });
  // utara gudang & bengkel
  crateStack(b, 1.8, -18.8, { rotY: 0.12, s: 0.88, three: true });
  barrel(b, 3.0, -17.8, { mat: 'paintGreen' });
  barrel(b, 0.9, -17.8, { mat: 'paintRed' });
  sandbags(b, 9.0, -18.4, { w: 2.6, rotY: 0 });
  crateStack(b, 10.4, -20.8, { rotY: -0.15, s: 0.9 });
  barrel(b, 11.5, -19.8, { mat: 'paintYellow' });
  crateStack(b, -24.6, -20.0, { rotY: 0.12, s: 0.86 });
  barrel(b, -23.6, -18.9, { mat: 'paintOrange' });
  // muatan truk luar
  crate(b, 24.8, 12.2, { rotY: 0.2, s: 0.9 });
  crate(b, 25.0, 13.2, { rotY: -0.1, s: 0.8, y: 0 });

  /* ---------------- perluasan kawasan: sayap, zona selatan, dan utara ---------------- */
  // gudang & bengkel tambahan di sayap barat dan timur
  industrialHall(b, -35.0, 5.0, {
    w: 15, d: 8.5, h: 5.4, rotY: PI / 2, wall: 'corrugated', roof: 'corrugatedRust', rise: 1.4,
    sign: 'GUDANG SUKU CADANG 02\nBLOK C — LOGISTIK', signBg: '#1b3037', signFg: '#efe6d2', signH: 0.8, doorH: 3.3, bays: [-3.6, 3.6], doorW: 2.8,
  });
  industrialHall(b, 35.0, 5.0, {
    w: 15, d: 8.5, h: 5.0, rotY: -PI / 2, wall: 'corrugatedDark', roof: 'corrugatedRust', rise: 1.3,
    sign: 'BENGKEL & LOGISTIK 04\nPELABUHAN UTARA', signBg: '#233126', signFg: '#eee5ce', signH: 0.8, doorH: 3.2, bays: [-3.6, 3.6], doorW: 2.8,
  });
  // yard kontainer selatan
  container(b, -30.5, 31.0, { rotY: 0, mat: 'corrGreen', len: 6.0 });
  container(b, -30.5, 31.0, { rotY: 0, mat: 'corrBlue', len: 6.0, y: 2.6 });
  container(b, -30.5, 37.4, { rotY: 0, mat: 'corrOrange', len: 6.0 });
  container(b, -21.5, 31.0, { rotY: PI / 2, mat: 'corrGrey', len: 6.0 });
  container(b, -21.5, 31.0, { rotY: PI / 2, mat: 'corrRed', len: 6.0, y: 2.6 });
  container(b, -40.0, 34.0, { rotY: PI / 2, mat: 'corrRed', len: 6.0 });
  container(b, 20.5, 31.5, { rotY: PI / 2, mat: 'corrRed', len: 6.0 });
  container(b, 20.5, 31.5, { rotY: PI / 2, mat: 'corrBlue', len: 6.0, y: 2.6 });
  container(b, 29.0, 32.0, { rotY: 0, mat: 'corrBlue', len: 6.0 });
  container(b, 29.0, 32.0, { rotY: 0, mat: 'corrOrange', len: 6.0, y: 2.6 });
  container(b, 29.0, 38.6, { rotY: 0, mat: 'corrWhite', len: 6.0 });
  container(b, 20.0, 40.0, { rotY: 0, mat: 'corrOrange', len: 6.0 });
  container(b, 39.0, 36.6, { rotY: PI / 2, mat: 'corrGreen', len: 6.0 });
  container(b, -41.8, 21.5, { rotY: PI / 2, mat: 'corrBlue', len: 6.0 });
  container(b, -41.8, 21.5, { rotY: PI / 2, mat: 'corrRed', len: 6.0, y: 2.6 });
  container(b, 41.8, 20.5, { rotY: PI / 2, mat: 'corrOrange', len: 6.0 });
  forklift(b, 15.6, 36.0, 0.35, 'paintYellow');
  pickup(b, 14.4, 40.4, { rotY: 0, color: 'paintBlue' });
  highMast(b, 7.0, 31.3, -PI / 2);
  highMast(b, -5.2, 31.4, PI / 2);
  highMast(b, 25.4, 27.0, 0);
  // perlindungan zona spawn selatan
  barrier(b, -0.4, 29.4, { rotY: 0, mat: 'concrete' });
  sandbags(b, -2.6, 32.4, { w: 2.4, rotY: PI / 2 });
  crateStack(b, 2.6, 33.2, { rotY: 0.15, s: 0.86, three: true });
  barrel(b, 3.5, 34.2, { mat: 'paintBlue' });
  sandbags(b, 2.5, 35.9, { w: 2.2, rotY: 0 });
  pickup(b, -2.3, 34.9, { rotY: PI / 2, color: 'paintWhite' });
  barrel(b, -3.5, 37.5, { mat: 'paintGreen' });
  crate(b, -3.7, 39.3, { rotY: 0.1, s: 0.8 });
  crateStack(b, 5.4, 36.8, { rotY: -0.12, s: 0.8 });
  barrel(b, 6.4, 37.7, { mat: 'paintRed' });
  // yard kontainer utara
  container(b, -30.5, -31.5, { rotY: 0, mat: 'corrBlue', len: 6.0 });
  container(b, -30.5, -31.5, { rotY: 0, mat: 'corrWhite', len: 6.0, y: 2.6 });
  container(b, -30.5, -38.0, { rotY: 0, mat: 'corrOrange', len: 6.0 });
  container(b, -21.0, -35.0, { rotY: PI / 2, mat: 'corrGreen', len: 6.0 });
  container(b, -21.0, -35.0, { rotY: PI / 2, mat: 'corrRed', len: 6.0, y: 2.6 });
  container(b, -41.8, -21.5, { rotY: PI / 2, mat: 'corrGreen', len: 6.0 });
  container(b, -41.8, -30.8, { rotY: 0, mat: 'corrGrey', len: 6.0 });
  container(b, 18.0, -33.0, { rotY: PI / 2, mat: 'corrBlue', len: 6.0 });
  container(b, 18.0, -33.0, { rotY: PI / 2, mat: 'corrOrange', len: 6.0, y: 2.6 });
  container(b, 20.5, -40.0, { rotY: 0, mat: 'corrRed', len: 6.0 });
  container(b, 29.0, -33.0, { rotY: 0, mat: 'corrGrey', len: 6.0 });
  container(b, 29.0, -33.0, { rotY: 0, mat: 'corrGreen', len: 6.0, y: 2.6 });
  container(b, 28.5, -40.0, { rotY: PI / 2, mat: 'corrWhite', len: 6.0 });
  container(b, 40.0, -36.0, { rotY: PI / 2, mat: 'corrBlue', len: 6.0 });
  forklift(b, 13.8, -39.0, -0.35, 'paintOrange');
  highMast(b, 7.2, -31.4, -PI / 2);
  highMast(b, -5.2, -31.4, PI / 2);
  highMast(b, -25.8, -27.0, 0);
  // perlindungan zona spawn utara
  barrier(b, 0.4, -29.6, { rotY: 0, mat: 'concrete' });
  crateStack(b, -2.7, -33.0, { rotY: -0.12, s: 0.86, three: true });
  barrel(b, -3.5, -34.2, { mat: 'paintYellow' });
  sandbags(b, -2.5, -35.8, { w: 2.2, rotY: 0 });
  pickup(b, 2.3, -34.6, { rotY: PI / 2, color: 'paintRed' });
  barrel(b, 3.5, -37.5, { mat: 'paintBlue' });
  crate(b, 3.7, -39.3, { rotY: -0.1, s: 0.8 });
  crateStack(b, -5.4, -36.8, { rotY: 0.12, s: 0.8 });
  barrel(b, -6.4, -37.7, { mat: 'paintGreen' });
  // cerobong tambahan di sudut luar
  for (const [cx, cz, ch] of [[-42.0, 39.0, 11.2], [42.0, -39.0, 10.6]]) {
    b.cyl(0.42, 0.84, ch, 'brick', cx, cz, 0, { seg: 12, collider: true, tag: 'stack' });
    for (const yy of [ch * 0.4, ch * 0.7, ch - 0.4]) b.cyl(0.5 + (ch - yy) * 0.027, 0.52 + (ch - yy) * 0.027, 0.45, yy > ch * 0.6 ? 'paintRed' : 'paintWhite', cx, cz, yy, { seg: 12 });
    b.cyl(0.58, 0.5, 0.4, 'metalDark', cx, cz, ch, { seg: 12 });
    b.deco(0.22, 0.22, 0.22, 'lampRed', cx, cz, ch + 0.42, {});
  }

  /* ---------------- utilitas & lampu ---------------- */
  highMast(b, 5.8, 3.4, 0);
  highMast(b, -18.0, 8.8, PI / 2);
  highMast(b, 12.6, 15.6, -PI / 2);
  for (const [x, z, ry] of [[-23.9, 15.8, 0], [20.2, 17.4, PI], [-4.8, 18.8, 0], [6.9, -7.4, PI], [24.6, 4.8, -PI / 2]]) {
    streetLamp(b, x, z, { rotY: ry, h: 6.0, lit: 'lampWarm' });
  }
  for (const [x, z, ry] of [[-4.9, 33.8, 0], [4.9, -33.8, PI], [-28.8, 25.6, 0], [28.8, -25.6, PI], [28.8, 24.8, PI], [-28.8, -24.8, 0]]) {
    streetLamp(b, x, z, { rotY: ry, h: 6.2, lit: 'lampWarm' });
  }
  for (const [x, z, ry] of [[-25.0, -13.4, PI / 2], [-25.0, 8.0, PI / 2], [25.4, -8.2, -PI / 2], [25.4, 17.0, -PI / 2]]) {
    powerPole(b, x, z, { rotY: ry, span: 11, h: 7.4 });
  }
  // tandon kecil & pompa
  b.cyl(0.75, 0.75, 1.6, 'paintBlue', 24.0, 6.6, 0, { seg: 12, collider: true, tag: 'cover' });
  b.deco(0.65, 0.8, 0.65, 'metalGray', 24.0, 6.6, 0, {});
  // SKYTTE: papan bahaya di kontainer
  b.sign('DILARANG MEROKOK\nZONA MUDAH TERBAKAR', { x: -22.6, y: 2.4, z: 14.8, w: 2.6, h: 0.92, rotY: 0, bg: '#e6d6b4', fg: '#a52f25', border: 'rgba(110,35,25,0.6)', seed: 155 });
  for (const px of [-23.9, -21.3]) b.cyl(0.045, 0.06, 2.2, 'metalGray', px, 14.8, 0, { seg: 8 });

  /* ---------------- vegetasi liar di sudut pabrik ---------------- */
  for (const [x, z, s, seed] of [
    [-42.6, 42.2, 0.95, 161], [42.5, 42.3, 0.9, 163], [-25.8, -16.4, 0.85, 165], [25.9, -11.6, 0.82, 167],
    [-43.6, -43.2, 0.95, 1611], [43.5, -43.4, 0.9, 1613], [-43.7, 14.6, 0.85, 1615], [43.7, -14.6, 0.85, 1617],
    [-43.8, -14.0, 0.85, 1619], [43.8, 14.0, 0.85, 1621], [-14.8, -43.3, 0.85, 1623], [14.8, 43.3, 0.85, 1625],
  ]) bambooClump(b, x, z, { s, seed, col: true });
  for (const [x, z, s, h] of [
    [-26.0, -6.8, 0.82, 5.8], [26.2, 17.2, 0.8, 5.8], [-8.2, 43.2, 0.86, 5.8], [-43.8, 8.6, 0.88, 6.0], [43.8, -8.6, 0.88, 6.0],
    [-43.7, -28.0, 0.86, 5.8], [43.7, 28.0, 0.86, 5.8], [-35.2, 43.3, 0.84, 5.6], [35.2, -43.3, 0.84, 5.6],
  ]) palm(b, x, z, { s, h, lean: (x > 0 ? -1 : 1) * 0.04 });
  for (const [x, z, s] of [[-26.2, -8.8, 0.85], [-37.2, 42.6, 0.9], [16.2, 42.9, 0.85], [26.2, -4.0, 0.8], [-13.8, -43.6, 0.85], [38.0, 42.0, 0.82], [-38.0, -42.0, 0.82]]) tree(b, x, z, { s, col: true });
  for (const [x, z, s, seed] of [[-25.8, -22.2, 0.82, 171], [25.6, 20.2, 0.82, 173]]) banana(b, x, z, { s, seed });
  for (const [gx, gz, gw, gd, gc] of [
    [-26.0, -19, 1.6, 10, 14], [26.1, 22, 1.6, 8, 12], [-26.0, 16, 1.4, 10, 12], [26.2, 9.4, 1.2, 8, 10],
    [26.0, -8.8, 1.2, 8, 10], [-41.0, -40.4, 8, 2.4, 20], [41.0, 40.4, 8, 2.4, 20], [-41.2, 40.4, 6, 2.2, 16],
    [41.2, -40.4, 6, 2.2, 16], [-43.5, 24.0, 2.2, 16, 22], [43.5, -24.0, 2.2, 16, 22], [-6.8, 39.0, 2.0, 8, 16], [6.8, -39.0, 2.0, 8, 16],
  ]) grassTufts(b, gx, gz, gw, gd, gc, { seed: Math.round(gx * 5 + gz * 4 + 120) });

  /* ---------------- papan reklame ---------------- */
  billboard(b, -13.2, 43.9, 'PELABUHAN UTARA\nGERBANG NUSANTARA', { rotY: PI, w: 5.8, h: 1.8, top: 6.7, bg: '#1d3040', fg: '#f0e6d1', fg2: '#e9b35c', accent: '#bd3d2c', seed: 156 });

  /* ---------------- spawn & hotspot ---------------- */
  for (const [sx, sz] of [[-2.4, 40.6], [-0.8, 41.0], [0.8, 41.0], [2.4, 40.6], [-2.0, 38.7], [0, 39.0], [2.0, 38.7]]) b.addSpawn('garuda', sx, sz);
  for (const [sx, sz] of [[-2.4, -40.6], [-0.8, -41.0], [0.8, -41.0], [2.4, -40.6], [-2.0, -38.7], [0, -39.0], [2.0, -38.7]]) b.addSpawn('naga', sx, sz);

  for (const [hx, hz, hr] of [
    [-7.8, -6.6, 5], [2.4, -8.4, 5], [8.6, -3.0, 5], [3.6, 6.0, 4], [9.6, 6.4, 4], [-17.5, 6.2, 4], [-18.2, -6.4, 4],
    [-7.0, 10.4, 5], [6.2, 15.0, 4], [12.8, 10.2, 4], [10.3, 16.0, 4], [-14.4, 12.6, 5], [-23.8, 15.6, 4],
    [20.2, 16.4, 4], [24.2, 8.4, 4], [0, 19.4, 4], [2.4, -16.8, 4], [11.2, -16.8, 4], [-24.6, -14.4, 4],
    [19.8, -19.6, 4], [12.2, 2.8, 4], [-22.2, 2.6, 4],
    [0, 35, 5], [0, -35, 5], [5.8, 31.5, 4], [-5.8, -31.5, 4], [27.5, 27.5, 4], [-27.5, -27.5, 4],
    [27.5, -27.5, 4], [-27.5, 27.5, 4], [28.0, 17.0, 4], [-28.0, 17.0, 4], [28.0, -16.0, 4], [-28.0, -16.0, 4],
    [28.0, 5.2, 4], [-28.0, 5.2, 4], [0, 42.0, 4], [0, -42.0, 4], [-12.6, 29.5, 4], [12.6, -29.2, 4],
    [-40.5, 25.0, 4], [40.5, -25.0, 4], [-40.5, -25.0, 4], [40.5, 25.0, 4], [-10.0, -29.0, 4], [10.0, 29.0, 4],
    // titik objektif & gantry crane
    [-5.2, 15.0, 5], [-17.2, -3.2, 5], [21.4, -21.4, 5], [-14.8, -1.6, 4],
  ]) b.hotspot(hx, hz, hr);
}

export default { meta, build };
