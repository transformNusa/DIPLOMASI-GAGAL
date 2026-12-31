// Map 05 — DISTRIK SENJA
// Simpang empat di jantung kota saat mendung senja: delapan ruko tiga lantai di empat blok,
// jalan utama Utara–Selatan, jalan lintas Barat–Timur, gang belakang, dan billboard atap.
import {
  palm, banana, tree, bambooClump, grassTufts, crate, crateStack, barrel, sandbags, barrier,
  shophouse, angkot, pickup, truck, motorbike, powerPole, streetLamp, tarpCanopy, warung, billboard, container, anchor, clothesline,
} from '../props.js';

const PI = Math.PI;

export const meta = {
  id: 'perkotaan',
  name: 'DISTRIK SENJA',
  sector: 'SEKTOR PUSAT // JL. MERDEKA',
  type: 'KAWASAN PERKOTAAN',
  grid: '01-A',
  time: '19:20 WIB',
  weather: 'MENDUNG',
  threat: 'TINGGI',
  accent: '#6fb9d8',
  envLabel: 'BIRU SENJA',
  desc: 'Simpang di jantung Distrik Senja. Ruko tua tidak lagi berdiri sejajar: lebar, tinggi, dan garis bangunannya berbeda-beda, dengan gang sempit, menara jam, angkot terparkir, dan papan reklame raksasa yang membentuk arena tempur urban.',
  intel: [
    'Simpang utama terbuka — jangan menyeberang tanpa asap atau perlindungan kendaraan.',
    'Ruko di keempat sudut punya gang sempit dan halaman belakang yang tidak simetris untuk memutar musuh.',
    'Menara Jam Senja di sisi timur dan papan reklame atap di barat daya adalah penanda arah; jarak tembak jauh di sepanjang jalan.',
  ],
};

function trafficLight(b, x, z, armDir) {
  // armDir: arah lengan horizontal {x,z} menuju tengah jalan
  b.cyl(0.075, 0.11, 4.5, 'metalGray', x, z, 0, { seg: 8, collider: true, tag: 'pole' });
  b.deco(0.4, 0.22, 0.4, 'concreteDark', x, z, 0, {});
  const ax = x + armDir.x * 1.75, az = z + armDir.z * 1.75;
  b.deco(Math.abs(armDir.x) > 0 ? 3.5 : 0.09, 0.09, Math.abs(armDir.z) > 0 ? 3.5 : 0.09, 'metalGray', ax, az, 4.2, {});
  const hx = x + armDir.x * 3.2, hz = z + armDir.z * 3.2;
  b.deco(0.36, 1.0, 0.36, 'black', hx, hz, 3.55, {});
  const face = armDir.x ? 0.21 : 0.21;
  b.deco(0.22, 0.22, 0.06, 'lampRed', hx, hz + (armDir.z ? 0 : face), 4.3, {});
  b.deco(0.22, 0.22, 0.06, 'lampAmber', hx, hz + (armDir.z ? 0 : face), 4.0, {});
  b.deco(0.22, 0.22, 0.06, 'lampGreen', hx, hz + (armDir.z ? 0 : face), 3.7, {});
  if (armDir.z) {
    // hadapkan lampu ke sumbu Z
    // (lampu di atas menghadap +Z; untuk lengan Z kita tidak menambah detail)
  }
}

function planterTree(b, treeFn, x, z, opts = {}) {
  b.box(1.35, 0.5, 1.35, 'concrete', x, z, 0.04, { tag: 'cover' });
  b.deco(1.15, 0.07, 1.15, 'dirt', x, z, 0.53, {});
  treeFn(b, x, z, { ...opts, y: 0.52, col: false });
}

/* ---------------- sabuk luar (perluasan ±45,5 m) ---------------- */

function panelFence(b, x, z, len, rotY = 0, opts = {}) {
  const A = anchor(x, z, rotY);
  const h = opts.h ?? 2.1, mat = opts.mat || 'corrGrey';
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

// Ruko sabuk luar: massa tidak lagi berbaris rapi. Lebar, kedalaman, tinggi,
// kemunduran, dan sudut tiap ruko berbeda; beberapa menyisakan celah gang sempit.
function outerRuko(b) {
  const rows = [
    // [x, z, rotY, w, d, floors, wall, sign, signBg, signFg, awning, shutter, seed, accent]
    // utara — deret barat: maju-mundur, satu ruko tiga lantai
    [-12.6, -28.8, PI / 2 + 0.06, 6.8, 6.8, 2, 'plasterYellow', 'TOKO BANGUNAN SENJA', '#d8cbb0', '#3a2f22', 'corrugatedRust', 'paintBlack', 151, '#b44432'],
    [-10.8, -36.2, PI / 2 - 0.05, 6.2, 7.4, 3, 'plasterBlue', 'LAUNDRY KILAT SENJA', '#20384d', '#efe7d2', 'corrBlue', 'paintWhite', 152, '#d18a3a'],
    [-13.2, -41.8, PI / 2 + 0.03, 6.0, 6.4, 2, 'plasterGreen', 'GUDANG SEMBAKO', '#e6dfcb', '#26322a', 'corrugated', 'paintBlack', 153, '#b44432'],
    // utara — deret timur: celah sempit & sudut berbeda
    [11.0, -29.0, -PI / 2 - 0.05, 6.4, 7.6, 2, 'plasterWhite', 'APOTEK SEHAT SENJA', '#eef0e6', '#1f5e48', 'corrGreen', 'paintTeal', 154, '#3c9973'],
    [13.0, -36.8, -PI / 2 + 0.07, 7.6, 6.6, 3, 'plaster', 'WARUNG NASI PADANG', '#f0e7cf', '#3f2617', 'corrRed', 'paintMaroon', 155, '#a43a2d'],
    [11.4, -42.0, -PI / 2 - 0.03, 6.2, 6.4, 2, 'plasterPink', 'TOKO LISTRIK JAYA', '#1e3652', '#f1e8d2', 'corrBlue', 'paintBlue', 156, '#d18a3a'],
    // selatan — deret barat
    [-12.2, 27.8, PI / 2 - 0.05, 6.0, 7.6, 2, 'plaster', 'FOTOKOPI & ATK SENJA', '#e3d8be', '#2a2e24', 'corrugatedRust', 'paintBlack', 157, '#b43b2e'],
    [-13.0, 34.3, PI / 2 + 0.06, 6.4, 6.6, 3, 'plasterPink', 'TOKO KAIN MURAH', '#e7ddc6', '#31322b', 'corrRed', 'paintTeal', 158, '#b44432'],
    [-11.0, 40.8, PI / 2 - 0.03, 6.0, 6.6, 2, 'plasterGreen', 'BENGKEL MOTOR SENJA', '#173429', '#f1e7cf', 'corrGreen', 'paintBlack', 159, '#e2b25c'],
    // selatan — deret timur
    [12.4, 28.6, -PI / 2 + 0.05, 6.0, 7.2, 2, 'plasterWhite', 'KLINIK GIGI SENJA', '#eef0e6', '#1f5e48', 'corrugated', 'paintWhite', 160, '#3c9973'],
    [10.8, 35.2, -PI / 2 - 0.06, 6.4, 8.0, 2, 'plasterYellow', 'RUMAH MAKAN SEDERHANA', '#f0e7cf', '#3f2617', 'corrRed', 'paintMaroon', 161, '#a43a2d'],
    [13.0, 41.7, -PI / 2 + 0.04, 6.0, 6.4, 2, 'plasterBlue', 'TOKO HP & AKSESORIS', '#20384d', '#efe7d2', 'corrBlue', 'paintBlack', 162, '#d18a3a'],
    // ujung barat jalan lintas
    [-29.6, -11.2, 0.06, 7.8, 7.0, 2, 'plasterBlue', 'TOKO BUKU SENJA', '#e7ddc6', '#31322b', 'corrugated', 'paintTeal', 163, '#b44432'],
    [-38.4, -10.2, -0.05, 7.0, 7.6, 2, 'plasterYellow', 'WARUNG SEMBAKO', '#f0e7cf', '#3f2617', 'corrRed', 'paintGreen', 164, '#a43a2d'],
    [-31.4, 11.4, PI - 0.07, 7.4, 7.2, 3, 'plasterPink', 'CETAK SPANDUK', '#1e3652', '#f1e8d2', 'corrGreen', 'paintBlack', 165, '#d18a3a'],
    [-40.0, 10.2, PI + 0.04, 6.6, 7.0, 2, 'plasterGreen', 'BENGKEL LAS SENJA', '#173429', '#f1e7cf', 'corrugatedRust', 'paintBlack', 166, '#e2b25c'],
    // ujung timur jalan lintas
    [30.2, -11.4, 0.07, 7.6, 7.0, 2, 'plaster', 'SALON & PANGKAS', '#e9e2d2', '#1e5b45', 'corrGreen', 'paintTeal', 167, '#2f8a67'],
    [39.4, -10.0, -0.04, 6.8, 7.4, 2, 'plasterPink', 'TOKO OLAHRAGA', '#20384d', '#efe7d2', 'corrBlue', 'paintBlue', 168, '#d18a3a'],
    [29.4, 11.0, PI + 0.05, 7.0, 7.6, 2, 'plasterYellow', 'TOKO MAINAN SENJA', '#e6dfcb', '#26322a', 'corrOrange', 'paintMaroon', 169, '#b44432'],
    [38.2, 10.6, PI - 0.06, 7.8, 7.0, 2, 'plasterWhite', 'LAUNDRY & DRY CLEAN', '#17324a', '#efe6d0', 'corrRed', 'paintBlack', 170, '#c38c3d'],
  ];
  for (const [x, z, rotY, w, d, floors, wall, sign, signBg, signFg, awning, shutter, seed, accent] of rows) {
    shophouse(b, x, z, { w, d, floors, rotY, wall, sign, signBg, signFg, accent, awning, shutter, signW: Math.min(w * 0.82, 5.4), seed });
  }
}

function outerRoad(b) {
  // zebra di jalan utama luar (z ±36,6) dan di ujung barat/timur jalan lintas (x ±30)
  for (let i = 0; i < 7; i++) {
    const o = -4.2 + i * 1.4;
    b.plane(0.62, 2.6, 'lineWhite', o, -36.6, 0.041);
    b.plane(0.62, 2.6, 'lineWhite', o, 36.6, 0.041);
    b.plane(2.6, 0.62, 'lineWhite', -30.0, o, 0.041);
    b.plane(2.6, 0.62, 'lineWhite', 30.0, o, 0.041);
  }
}

function outerBelt(b) {
  // --- perkerasan: halaman gravel & kantong parkir ---
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.plane(30, 21, 'gravel', sx * 30.25, sz * 34.9, 0.012);
  b.plane(14, 18, 'concreteGround', 23.5, -34.6, 0.03);
  b.plane(14, 18, 'concreteGround', 23.5, 34.6, 0.03);

  // --- cover zona spawn dalam: selatan ---
  pickup(b, 4.4, 33.4, { rotY: PI / 2, color: 'paintTeal' });
  barrier(b, -1.4, 34.6, { rotY: 0, mat: 'concrete' });
  sandbags(b, -3.8, 32.0, { w: 2.3, rotY: 0 });
  crateStack(b, -4.0, 28.6, { rotY: 0.14, s: 0.86, three: true });
  barrel(b, -4.7, 29.8, { mat: 'paintGreen' });
  barrel(b, 3.0, 28.4, { mat: 'paintBlue' });
  crate(b, 1.0, 30.2, { rotY: 0.2, s: 0.84 });
  // --- cover zona spawn dalam: utara ---
  pickup(b, -4.4, -33.4, { rotY: PI / 2, color: 'paintWhite' });
  barrier(b, 1.4, -34.6, { rotY: 0, mat: 'concrete' });
  sandbags(b, 3.8, -32.0, { w: 2.3, rotY: 0 });
  crateStack(b, 4.0, -28.6, { rotY: -0.14, s: 0.86, three: true });
  barrel(b, 4.7, -29.8, { mat: 'paintRed' });
  barrel(b, -3.0, -28.4, { mat: 'paintYellow' });
  crate(b, -1.0, -30.2, { rotY: -0.2, s: 0.84 });

  // --- NW: halaman kontainer & posko ---
  container(b, -24.0, -37.4, { rotY: PI / 2, mat: 'corrGreen', len: 5.6 });
  container(b, -30.0, -37.4, { rotY: PI / 2, mat: 'corrRed', len: 5.6 });
  container(b, -36.0, -37.4, { rotY: PI / 2, mat: 'corrBlue', len: 5.6 });
  truck(b, -28.0, -29.0, { rotY: 0, color: 'paintTeal', cargoMat: 'corrGrey' });
  crateStack(b, -39.4, -29.4, { rotY: 0.15, s: 0.88, three: true });
  barrel(b, -40.6, -28.2, { mat: 'paintYellow' });
  sandbags(b, -20.6, -28.8, { w: 2.4, rotY: PI / 2 });
  barrier(b, -19.2, -32.0, { rotY: 0, mat: 'concrete' });
  crate(b, -17.8, -34.4, { rotY: 0.2, s: 0.86 });
  tarpCanopy(b, -39.8, -42.4, 4.4, 4.0, { rotY: 0, h: 2.7, mat: 'tarpGreen' });
  crateStack(b, -40.6, -42.0, { rotY: 0.12, s: 0.8 });
  barrel(b, -38.4, -41.8, { mat: 'paintBlue' });

  // --- NE: kantong parkir & kontainer ---
  for (const bx of [17.4, 19.9, 22.4, 24.9, 27.4, 29.9]) b.plane(0.12, 5.0, 'lineWhite', bx, -41.0, 0.04);
  pickup(b, 18.65, -41.0, { rotY: PI / 2, color: 'paintWhite' });
  angkot(b, 23.65, -41.0, { rotY: PI / 2, color: 'paintBlue' });
  pickup(b, 28.65, -41.0, { rotY: PI / 2, color: 'paintOrange' });
  motorbike(b, 21.15, -40.6, { rotY: PI / 2, color: 'paintRed', col: true });
  motorbike(b, 21.9, -40.6, { rotY: PI / 2, color: 'paintGreen', col: false });
  motorbike(b, 26.15, -40.6, { rotY: PI / 2, color: 'paintBlue', col: true });
  motorbike(b, 26.9, -40.6, { rotY: PI / 2, color: 'paintYellow', col: false });
  container(b, 34.8, -38.4, { rotY: PI / 2, mat: 'corrBlue', len: 5.8 });
  crateStack(b, 36.6, -32.2, { rotY: 0.2, s: 0.86 });
  barrel(b, 35.4, -31.2, { mat: 'paintRed' });
  sandbags(b, 32.0, -28.4, { w: 2.4, rotY: 0 });
  tarpCanopy(b, 40.6, -36.8, 4.4, 5.0, { rotY: 0, h: 2.65, mat: 'tarpCream' });
  crateStack(b, 41.0, -34.6, { rotY: -0.15, s: 0.82 });

  // --- SW: halaman kontainer & posko ---
  container(b, -25.0, 30.6, { rotY: PI / 2, mat: 'corrBlue', len: 5.4 });
  container(b, -33.0, 34.0, { rotY: 0, mat: 'corrOrange', len: 5.4 });
  truck(b, -39.2, 40.2, { rotY: PI / 2, color: 'paintWhite', cargoMat: 'corrBlue' });
  crateStack(b, -29.8, 39.8, { rotY: 0.2, s: 0.88, three: true });
  barrel(b, -28.6, 40.8, { mat: 'paintRed' });
  sandbags(b, -20.0, 29.4, { w: 2.4, rotY: PI / 2 });
  barrier(b, -18.4, 33.2, { rotY: PI / 2, mat: 'concrete' });
  tarpCanopy(b, -40.4, 28.8, 4.6, 4.4, { rotY: 0, h: 2.65, mat: 'tarpOrange' });
  crateStack(b, -41.2, 30.4, { rotY: 0.1, s: 0.82 });

  // --- SE: kantong parkir & kontainer ---
  for (const bz of [29.8, 39.0]) for (const bx of [17.4, 19.9, 22.4, 24.9, 27.4, 29.9]) b.plane(0.12, 5.0, 'lineWhite', bx, bz, 0.04);
  pickup(b, 18.65, 29.8, { rotY: PI / 2, color: 'paintTeal' });
  angkot(b, 23.65, 29.8, { rotY: PI / 2, color: 'paintRed' });
  motorbike(b, 21.15, 29.4, { rotY: PI / 2, color: 'paintBlue', col: true });
  motorbike(b, 21.9, 29.4, { rotY: PI / 2, color: 'paintOrange', col: false });
  pickup(b, 18.65, 39.0, { rotY: PI / 2, color: 'paintBlue' });
  pickup(b, 23.65, 39.0, { rotY: PI / 2, color: 'paintWhite' });
  motorbike(b, 28.65, 38.6, { rotY: PI / 2, color: 'paintRed', col: true });
  motorbike(b, 28.65, 39.4, { rotY: PI / 2, color: 'paintGreen', col: false });
  container(b, 36.4, 39.8, { rotY: PI / 2, mat: 'corrGreen', len: 5.6 });
  crateStack(b, 34.6, 31.0, { rotY: 0.2, s: 0.86, three: true });
  barrel(b, 33.4, 30.0, { mat: 'paintRed' });
  sandbags(b, 31.4, 27.8, { w: 2.4, rotY: 0 });
  tarpCanopy(b, 40.4, 31.4, 4.4, 5.0, { rotY: 0, h: 2.65, mat: 'tarpBlue' });
  crateStack(b, 40.8, 33.2, { rotY: -0.12, s: 0.82 });

  // --- pagar panel di belakang halaman utara/selatan ---
  panelFence(b, -30.4, -44.6, 26, 0, { mat: 'corrGrey', h: 2.0 });
  panelFence(b, 30.4, -44.6, 26, 0, { mat: 'corrGrey', h: 2.0 });
  panelFence(b, -30.4, 44.6, 26, 0, { mat: 'corrugatedRust', h: 2.0 });
  panelFence(b, 30.4, 44.6, 26, 0, { mat: 'corrugatedRust', h: 2.0 });

  // --- vegetasi sabuk luar ---
  for (const [x, z, s, h] of [
    [-43.2, 29.0, 0.88, 5.9], [43.2, 29.0, 0.9, 6.0], [-43.2, -29.0, 0.88, 5.9], [43.2, -29.0, 0.9, 6.0],
    [-43.8, 18.4, 0.84, 5.6], [43.8, -18.4, 0.84, 5.6], [-43.8, -18.4, 0.84, 5.6], [43.8, 18.4, 0.84, 5.6],
  ]) palm(b, x, z, { s, h, lean: (x > 0 ? -1 : 1) * 0.05 });
  for (const [x, z, s] of [
    [-43.4, 43.2, 0.86], [43.4, 43.2, 0.86], [-43.4, -43.2, 0.86], [43.4, -43.2, 0.86],
    [-29.6, 43.9, 0.76], [29.6, 43.9, 0.76], [-29.6, -43.9, 0.76], [29.6, -43.9, 0.76],
    [-18.4, 26.8, 0.78], [18.4, -26.8, 0.78], [-20.4, -41.8, 0.8], [20.4, 41.8, 0.8],
  ]) tree(b, x, z, { s, col: true });
  for (const [x, z, s, seed] of [[-44.0, 44.0, 0.88, 211], [44.0, 44.0, 0.88, 213], [-44.0, -44.0, 0.88, 215], [44.0, -44.0, 0.88, 217]]) bambooClump(b, x, z, { s, seed, col: true });
  for (const [x, z, s, seed] of [[-42.8, 26.0, 0.84, 221], [42.8, -26.2, 0.84, 223], [-42.6, -26.0, 0.82, 225], [42.6, 26.0, 0.82, 227], [-16.6, 41.4, 0.76, 229], [16.8, -41.4, 0.76, 231]]) banana(b, x, z, { s, seed });
  for (const [gx, gz, gw, gd, gc] of [
    [-30, 44.6, 26, 1.2, 26], [30, 44.6, 26, 1.2, 26], [-30, -44.6, 26, 1.2, 26], [30, -44.6, 26, 1.2, 26],
    [-44.4, 18, 1.4, 10, 10], [44.4, -18, 1.4, 10, 10], [-44.4, -18, 1.4, 10, 10], [44.4, 18, 1.4, 10, 10],
  ]) grassTufts(b, gx, gz, gw, gd, gc, { seed: Math.round(gx * 3 + gz + 200) });
}

export function build(b) {
  b.setBounds(-45.5, 45.5, -45.5, 45.5);
  b.setEnv({
    skyTop: 0x172740,
    skyHorizon: 0xd98a61,
    skyGround: 0x3f404b,
    sunDir: [-0.66, 0.16, 0.74],
    sunColor: 0xff9d6a,
    sunIntensity: 2.75,
    hemiSky: 0x8399c4,
    hemiGround: 0x58525a,
    hemiIntensity: 1.9,
    fogColor: 0x797383,
    fogDensity: 0.0078,
    exposure: 1.3,
    cloudiness: 0.56,
    cloudColor: 0xdca18d,
  });

  /* ---------------- jalan & trotoar ---------------- */
  b.ground(150, 150, 'asphalt', 0, 0, 0);
  // trotoar di sekitar blok ruko
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      b.plane(2.45, 16.8, 'concreteGround', sx * 6.72, sz * 16.6, 0.032);
      b.plane(14.0, 2.6, 'concreteGround', sx * 15.0, sz * 6.6, 0.031);
      b.plane(2.45, 2.6, 'concreteGround', sx * 6.72, sz * 6.6, 0.0335);
      // trotoar lanjutan ke utara/selatan & ke ujung barat/timur jalan lintas
      b.plane(2.45, 19.4, 'concreteGround', sx * 6.72, sz * 34.7, 0.032);
      b.plane(22.6, 2.6, 'concreteGround', sx * 33.3, sz * 6.6, 0.031);
    }
  }
  // tepi jalan
  for (const x of [-5.48, 5.48]) {
    for (const sz of [-1, 1]) b.plane(0.16, 38.6, 'concreteDark', x, sz * 24.8, 0.039);
  }
  for (const z of [-5.3, 5.3]) {
    for (const sx of [-1, 1]) b.plane(36.2, 0.16, 'concreteDark', sx * 26.1, z, 0.038);
  }
  // marka jalan utama (putus-putus) & jalan lintas
  for (let z = -42.5; z <= 42.5; z += 5.2) { if (Math.abs(z) > 7) b.plane(0.14, 2.4, 'lineWhite', 0, z, 0.036); }
  for (let x = -42.5; x <= 42.5; x += 5.2) { if (Math.abs(x) > 8) b.plane(2.4, 0.14, 'lineWhite', x, 0, 0.036); }
  // zebra crossing empat sisi
  for (let i = 0; i < 7; i++) {
    const o = -4.2 + i * 1.4;
    b.plane(0.62, 2.6, 'lineWhite', o, -5.8, 0.041, { rotY: 0 });
    b.plane(0.62, 2.6, 'lineWhite', o, 5.8, 0.041, { rotY: 0 });
    b.plane(2.6, 0.62, 'lineWhite', -5.9, o, 0.041, { rotY: 0 });
    b.plane(2.6, 0.62, 'lineWhite', 5.9, o, 0.041, { rotY: 0 });
  }
  // garis berhenti
  for (const z of [-8.3, 8.1]) b.plane(4.7, 0.26, 'lineWhite', -2.75, z, 0.037);
  for (const x of [-8.4, 8.2]) b.plane(0.26, 4.4, 'lineWhite', x, 2.6, 0.037);
  // genangan air hujan
  for (const [x, z, w, d, ry] of [
    [-1.9, -6.9, 2.6, 1.3, 0.2], [2.8, 8.6, 2.2, 1.1, -0.3], [-12.6, -3.1, 2.8, 1.2, 0.1], [15.8, 3.4, 2.4, 1.2, 0.4],
    [-1.2, 18.8, 2.8, 1.4, -0.15], [2.2, -19.2, 2.4, 1.2, 0.3], [-24.4, 8.6, 2.0, 1.1, 0.1], [24.2, -9.4, 2.3, 1.2, -0.2],
    [-2.2, 27.4, 2.4, 1.2, 0.2], [2.4, -27.2, 2.2, 1.1, -0.2], [-33.8, -2.8, 2.6, 1.2, 0.1], [33.4, 3.0, 2.4, 1.2, -0.2],
    [26.0, -34.4, 2.6, 1.3, 0.15], [-25.0, 35.6, 2.4, 1.2, 0.2], [40.4, 12.8, 2.0, 1.0, 0.1], [-40.6, -12.4, 2.0, 1.0, -0.1],
  ]) {
    b.plane(w, d, 'water', x, z, 0.045, { rotY: ry });
  }

  /* ---------------- batas kawasan ---------------- */
  b.box(0.5, 2.9, 92.5, 'concrete', -45.75, 0, 0, { tag: 'boundary' });
  b.box(0.5, 2.9, 92.5, 'concrete', 45.75, 0, 0, { tag: 'boundary' });
  b.box(92.5, 2.9, 0.5, 'concrete', 0, -45.75, 0, { tag: 'boundary' });
  b.box(92.5, 2.9, 0.5, 'concrete', 0, 45.75, 0, { tag: 'boundary' });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(0.95, 3.25, 0.95, 'concreteDark', sx * 45.5, sz * 45.5, 0, { tag: 'boundary' });

  /* ---------------- delapan ruko di empat blok ---------------- */
  // Barat Laut
  shophouse(b, -16.4, -11.2, { w: 13.2, d: 7.4, floors: 3, rotY: 0.05, wall: 'concrete', sign: 'BANK PEMBANGUNAN DAERAH', signBg: '#1c3c5a', signFg: '#f0e8d4', accent: '#c9a650', awning: 'corrugatedDark', shutter: 'paintBlue', signW: 8.6, seed: 101 });
  shophouse(b, -11.4, -20.2, { w: 6.6, d: 7.6, floors: 2, rotY: PI / 2 + 0.08, wall: 'plasterYellow', sign: 'WARUNG KOPI SENJA', signBg: '#e5d8ba', signFg: '#3a2618', awning: 'corrRed', shutter: 'paintGreen', seed: 102 });
  // Timur Laut
  shophouse(b, 16.8, -11.0, { w: 13.6, d: 7.2, floors: 2, rotY: -0.05, wall: 'plasterYellow', sign: 'TOKO ELEKTRONIK SENTOSA', signBg: '#e6dfcb', signFg: '#1f2b36', accent: '#2e79a4', awning: 'corrBlue', shutter: 'paintBlack', signW: 8.4, seed: 103 });
  shophouse(b, 11.8, -21.0, { w: 6.4, d: 7.4, floors: 2, rotY: -PI / 2 - 0.07, wall: 'plasterBlue', sign: 'FOTOKOPI & PERCETAKAN', signBg: '#20384d', signFg: '#efe7d2', awning: 'corrugatedRust', shutter: 'paintBlack', seed: 104 });
  // Barat Daya
  shophouse(b, -16.6, 12.4, { w: 13.0, d: 7.4, floors: 3, rotY: PI - 0.05, wall: 'concrete', sign: 'GEDUNG KESENIAN SENJA', signBg: '#342b25', signFg: '#eddab1', accent: '#b54a33', awning: 'corrRed', shutter: 'paintMaroon', signW: 8.8, seed: 105 });
  shophouse(b, -11.6, 21.0, { w: 6.4, d: 7.2, floors: 2, rotY: PI / 2 - 0.06, wall: 'plasterPink', sign: 'TOKO BUKU CAHAYA', signBg: '#e7ddc6', signFg: '#31322b', accent: '#b44432', awning: 'corrugated', shutter: 'paintTeal', seed: 106 });
  // Tenggara
  shophouse(b, 16.4, 12.2, { w: 14.0, d: 7.6, floors: 3, rotY: PI + 0.06, wall: 'plasterWhite', sign: 'MENARA NIAGA SENJA', signBg: '#17324a', signFg: '#efe6d0', accent: '#c38c3d', awning: 'corrGreen', shutter: 'paintGreen', signW: 8.6, seed: 107 });
  shophouse(b, 12.2, 21.6, { w: 6.8, d: 7.0, floors: 2, rotY: -PI / 2 + 0.08, wall: 'plasterGreen', sign: 'KLINIK & APOTEK', signBg: '#eef0e6', signFg: '#1f5e48', accent: '#3c9973', awning: 'corrugated', shutter: 'paintWhite', seed: 108 });

  /* ---------------- billboard atap & papan nama ---------------- */
  // papan atap di blok barat daya, menghadap simpang
  for (const px of [-20.7, -12.5]) b.deco(0.2, 1.5, 0.2, 'metalDark', px, 9.8, 9.75, {});
  b.deco(9.8, 2.45, 0.22, 'metalDark', -16.6, 9.45, 10.6, {});
  b.sign('DISTRIK SENJA\nKOTA TUMBUH, NYALI BERUBAH', { x: -16.6, y: 11.82, z: 9.31, w: 9.0, h: 2.05, rotY: PI, bg: '#112b43', fg: '#f3ead4', fg2: '#f0bc6a', accent: '#bd3f2f', seed: 111 });
  b.sign('SENJA\nKAWASAN NIAGA TERPADU', { x: -16.6, y: 11.82, z: 9.6, w: 9.0, h: 2.05, rotY: 0, bg: '#172f4a', fg: '#efe5ce', fg2: '#eab66a', accent: '#b23a2d', seed: 112 });
  for (let i = 0; i < 5; i++) b.deco(0.34, 0.09, 0.3, 'lampWhite', -19.6 + i * 1.5, 11.75, 9.18, {});
  // papan reklame di sudut tenggara (menghadap barat)
  billboard(b, 24.5, -9.2, 'SENJA FM\n98.7 — SUARA KOTA', { rotY: -PI / 2, w: 5.0, h: 1.7, top: 6.5, bg: '#e3d3b1', fg: '#263037', fg2: '#b33e2d', accent: '#b33e2d', seed: 113 });

  /* ---------------- sabuk luar: ruko baru, jalan, parkir, halaman ---------------- */
  outerRuko(b);
  outerBelt(b);
  outerRoad(b);
  // papan reklame tambahan di sudut luar, menghadap simpang
  billboard(b, 31.0, -22.8, 'SENJA\nKOTA YANG TAK PERNAH TIDUR', { rotY: 0, w: 6.2, h: 1.9, top: 6.8, bg: '#112b43', fg: '#f3ead4', fg2: '#f0bc6a', accent: '#bd3f2f', seed: 119, back: true });
  billboard(b, -31.0, 22.8, 'SENJA MALL\nSEGERA HADIR — 2027', { rotY: PI, w: 6.2, h: 1.9, top: 6.8, bg: '#e3d3b1', fg: '#263037', fg2: '#b33e2d', accent: '#b33e2d', seed: 120, back: true });

  /* ---------------- kendaraan & perlindungan jalan ---------------- */
  angkot(b, 2.7, -11.2, { rotY: PI / 2, color: 'paintBlue' });
  pickup(b, -2.8, 10.8, { rotY: PI / 2, color: 'paintTeal' });
  truck(b, 15.6, -2.2, { rotY: 0, color: 'paintWhite', cargoMat: 'corrBlue' });
  angkot(b, -15.2, 2.4, { rotY: 0, color: 'paintRed' });
  pickup(b, 2.4, 17.0, { rotY: PI, color: 'paintOrange' });
  // simpang: barikade & karung pasir
  barrier(b, -0.4, -1.4, { rotY: 0, mat: 'concrete' });
  barrier(b, -2.2, 1.3, { rotY: PI / 2, mat: 'concrete' });
  barrier(b, 2.3, 1.7, { rotY: 0, mat: 'concrete' });
  sandbags(b, 1.2, -2.9, { w: 2.4, rotY: 0 });
  sandbags(b, 3.9, -0.9, { w: 2.1, rotY: PI / 2 });
  crateStack(b, -3.8, -2.6, { rotY: 0.2, s: 0.86 });
  barrel(b, 4.0, 2.8, { mat: 'paintBlue' });
  barrel(b, 3.3, 3.3, { mat: 'paintRed' });
  barrel(b, -4.1, 2.6, { mat: 'paintYellow' });
  // jalan utara
  sandbags(b, -3.6, -8.4, { w: 2.3, rotY: 0 });
  crateStack(b, 3.7, -8.0, { rotY: -0.15, s: 0.88, three: true });
  barrel(b, 4.4, -9.0, { mat: 'paintGreen' });
  barrier(b, 0.4, -15.4, { rotY: 0, mat: 'concrete' });
  crateStack(b, -4.3, -19.0, { rotY: 0.12, s: 0.9 });
  barrel(b, -3.4, -20.2, { mat: 'paintOrange' });
  sandbags(b, 3.6, -20.6, { w: 2.2, rotY: PI / 2 });
  // jalan selatan
  sandbags(b, 3.6, 8.6, { w: 2.3, rotY: 0 });
  crateStack(b, -4.0, 8.1, { rotY: 0.14, s: 0.86 });
  barrel(b, -4.6, 9.2, { mat: 'paintGreen' });
  barrier(b, -0.3, 14.4, { rotY: 0, mat: 'concrete' });
  crateStack(b, 4.2, 21.4, { rotY: -0.15, s: 0.88 });
  barrel(b, 3.5, 22.4, { mat: 'paintBlue' });
  sandbags(b, -3.9, 20.6, { w: 2.3, rotY: PI / 2 });
  // jalan lintas barat
  sandbags(b, -8.6, 3.7, { w: 2.2, rotY: 0 });
  crateStack(b, -8.4, -3.7, { rotY: 0.2, s: 0.86 });
  barrier(b, -20.2, -2.9, { rotY: PI / 2, mat: 'concrete' });
  crateStack(b, -21.6, 3.5, { rotY: 0.1, s: 0.86 });
  barrel(b, -23.0, 2.6, { mat: 'paintRed' });
  // jalan lintas timur
  barrier(b, 8.5, 2.9, { rotY: PI / 2, mat: 'concrete' });
  sandbags(b, 20.8, 2.9, { w: 2.2, rotY: 0 });
  crateStack(b, 21.6, -3.8, { rotY: -0.15, s: 0.86, three: true });
  barrel(b, 22.7, -2.7, { mat: 'paintYellow' });
  crate(b, 9.2, 3.4, { rotY: 0.25, s: 0.9 });

  /* ---------------- trotoar: lampu, pohon, halte ---------------- */
  for (const [x, z, ry] of [[-6.35, -9.2, 0], [6.35, -9.2, PI], [-6.35, 9.2, 0], [6.35, 9.2, PI], [-6.35, -22.0, 0], [6.35, 22.0, PI], [-22.6, -6.2, -PI / 2], [22.6, 6.2, PI / 2]]) {
    streetLamp(b, x, z, { rotY: ry, h: 5.9, lit: 'lampWarm' });
  }
  planterTree(b, tree, -6.55, -17.4, { s: 0.82 });
  planterTree(b, tree, 6.55, -17.4, { s: 0.85 });
  planterTree(b, tree, -6.55, 17.4, { s: 0.85 });
  planterTree(b, tree, 6.55, 17.4, { s: 0.82 });
  planterTree(b, tree, -17.6, -6.55, { s: 0.8 });
  planterTree(b, tree, 17.6, 6.55, { s: 0.82 });
  // trotoar luar: pohon pelindung tambahan
  for (const [x, z, s] of [
    [-6.55, -26.6, 0.82], [6.55, -26.6, 0.82], [-6.55, 26.6, 0.82], [6.55, 26.6, 0.82],
    [-6.55, -38.8, 0.8], [6.55, -38.8, 0.8], [-6.55, 38.8, 0.8], [6.55, 38.8, 0.8],
    [-24.3, -6.55, 0.8], [24.3, -6.55, 0.8], [-24.3, 6.55, 0.8], [24.3, 6.55, 0.8],
  ]) planterTree(b, tree, x, z, { s });
  // halte bus di trotoar barat laut
  tarpCanopy(b, -6.6, -13.6, 1.9, 4.6, { rotY: 0, h: 2.55, mat: 'corrugatedDark', pole: 'metalGray' });
  b.box(0.16, 2.4, 0.16, 'metalGray', -5.75, -11.5, 0, { tag: 'pole' });
  b.box(0.16, 2.4, 0.16, 'metalGray', -5.75, -15.7, 0, { tag: 'pole' });
  b.box(0.14, 1.3, 3.6, 'glass', -7.35, -13.6, 0.6, { tag: 'cover' });
  b.sign('HALTE SENJA\nLIN 04 / 12 / 17', { x: -5.65, y: 2.0, z: -13.6, w: 1.5, h: 0.8, rotY: PI / 2, bg: '#e4dcc6', fg: '#22332e', seed: 114 });
  b.box(1.9, 0.09, 0.45, 'woodPale', -6.6, -13.6, 0.5, { tag: 'cover' });
  for (const s of [-1, 1]) b.deco(0.1, 0.46, 0.4, 'metalDark', -6.6 + s * 0.7, -13.6, 0.05, {});
  // warung pojok di trotoar timur laut
  warung(b, 6.75, -12.6, { rotY: -PI / 2, sign: 'WARTEG & KOPI', tarp: 'tarpGreen', seed: 115, signBg: '#e4d9c0', signFg: '#3f2d1b' });
  // tempat sampah
  for (const [x, z] of [[5.95, -7.0], [-5.95, 7.0], [5.95, 7.0], [-5.95, -7.0], [-6.0, 20.6], [6.05, -20.5], [-6.05, 36.4], [6.05, 36.4], [-6.05, -36.4], [6.05, -36.4], [-37.0, -6.2], [37.0, -6.2], [-37.0, 6.2], [37.0, 6.2]]) b.cyl(0.3, 0.27, 0.95, 'paintGreen', x, z, 0.04, { seg: 10, collider: true, tag: 'cover' });

  /* ---------------- gang belakang & kantong parkir ---------------- */
  // gang barat
  container(b, -24.6, -2.0, { rotY: PI / 2, mat: 'corrGreen', len: 5.2 });
  crateStack(b, -24.2, 11.4, { rotY: 0.15, s: 0.88 });
  barrel(b, -25.2, 12.8, { mat: 'paintBlue' });
  sandbags(b, -24.6, 17.2, { w: 2.2, rotY: PI / 2 });
  motorbike(b, -24.1, -10.4, { rotY: 0.1, color: 'paintRed', col: true });
  crateStack(b, -24.0, -18.8, { rotY: -0.2, s: 0.82 });
  // gang timur
  container(b, 24.5, 11.2, { rotY: PI / 2, mat: 'corrBlue', len: 5.2 });
  crateStack(b, 24.3, -14.4, { rotY: 0.2, s: 0.86 });
  barrel(b, 25.0, -15.8, { mat: 'paintOrange' });
  sandbags(b, 24.5, 2.4, { w: 2.0, rotY: PI / 2 });
  motorbike(b, 24.2, 19.2, { rotY: -0.2, color: 'paintOrange', col: true });
  // kantong parkir belakang (pocket plaza) barat laut & tenggara
  crateStack(b, -18.8, -18.6, { rotY: 0.12, s: 0.86, three: true });
  barrel(b, -17.6, -19.6, { mat: 'paintYellow' });
  barrier(b, -19.6, -14.2, { rotY: 0, mat: 'concrete' });
  pickup(b, 18.7, 18.8, { rotY: 0, color: 'paintTeal' });
  crateStack(b, 22.4, 17.2, { rotY: 0.2, s: 0.8 });
  barrel(b, 21.6, 17.8, { mat: 'paintRed' });
  // gang utara & selatan
  crateStack(b, 2.8, -26.0, { rotY: 0.14, s: 0.8 });
  barrel(b, 3.7, 26.4 - 1.2, { mat: 'paintGreen' });
  // dipindah ke sisi trotoar karena deretan ruko luar kini menempati bekas gang z ±25
  crateStack(b, -6.9, 24.9, { rotY: 0.15, s: 0.8 });
  crateStack(b, 6.9, 25.2, { rotY: -0.12, s: 0.82 });
  crateStack(b, -6.9, -25.0, { rotY: 0.15, s: 0.8 });
  crateStack(b, 6.9, -25.2, { rotY: -0.12, s: 0.82 });

  /* ---------------- lampu lalu lintas & rambu ---------------- */
  trafficLight(b, -6.1, -5.9, { x: 1, z: 0 });
  trafficLight(b, 6.1, -5.9, { x: -1, z: 0 });
  trafficLight(b, -6.1, 5.9, { x: 1, z: 0 });
  trafficLight(b, 6.1, 5.9, { x: -1, z: 0 });
  // rambu nama jalan
  b.sign('JL. MERDEKA', { x: 5.95, y: 2.45, z: -7.45, w: 1.9, h: 0.42, rotY: 0, bg: '#1e4a3b', fg: '#f3ecdb', border: 'rgba(240,235,220,0.7)', seed: 116 });
  b.sign('JL. SENJA', { x: -5.95, y: 2.45, z: 7.45, w: 1.9, h: 0.42, rotY: PI, bg: '#1e4a3b', fg: '#f3ecdb', border: 'rgba(240,235,220,0.7)', seed: 117 });
  b.sign('JL. SENJA', { x: 7.9, y: 2.45, z: 6.0, w: 1.9, h: 0.42, rotY: -PI / 2, bg: '#1e4a3b', fg: '#f3ecdb', border: 'rgba(240,235,220,0.7)', seed: 118 });
  for (const [x, z] of [[6.15, -7.45], [-6.15, 7.45], [7.95, 6.15]]) b.cyl(0.045, 0.06, 2.4, 'metalGray', x, z, 0.04, { seg: 8, collider: true, tag: 'pole' });

  /* ---------------- utilitas ---------------- */
  for (const [x, z, ry] of [[-7.2, -21.4, 0], [7.2, 21.4, PI], [-24.9, 6.2, 0], [24.9, -6.2, PI]]) powerPole(b, x, z, { rotY: ry, span: 12, h: 7.2 });
  for (const [x, z, ry] of [
    [-7.2, -34.2, 0], [7.2, -34.2, PI], [-7.2, 34.2, 0], [7.2, 34.2, PI],
    [-34.6, -6.2, 0], [34.6, 6.2, PI], [-34.6, 6.2, 0], [34.6, -6.2, PI],
  ]) powerPole(b, x, z, { rotY: ry, span: 12, h: 7.2 });
  for (const [x, z, ry] of [
    [-6.35, -30.2, 0], [6.35, -30.2, PI], [-6.35, 30.2, 0], [6.35, 30.2, PI],
    [-6.35, -42.2, 0], [6.35, 42.2, PI],
    [-30.0, -6.35, -PI / 2], [30.0, 6.35, PI / 2], [-30.0, 6.35, -PI / 2], [30.0, -6.35, PI / 2],
    [-42.4, -6.35, -PI / 2], [42.4, 6.35, PI / 2],
  ]) streetLamp(b, x, z, { rotY: ry, h: 5.9, lit: 'lampWarm' });
  b.flag(-7.05, 7.9, 0, { h: 4.8, s: 0.8, rotY: 0.1 });
  b.flag(7.05, -7.9, 0, { h: 4.8, s: 0.8, rotY: 0.1 });
  b.flag(-7.05, 36.4, 0, { h: 4.8, s: 0.8, rotY: 0.1 });
  b.flag(7.05, -36.4, 0, { h: 4.8, s: 0.8, rotY: 0.1 });
  // tandon atap tambahan
  b.cyl(0.5, 0.5, 1.0, 'paintOrange', -21.2, -11.4, 8.95 + 1.3, { seg: 10 });
  b.cyl(0.5, 0.5, 1.0, 'paintOrange', 21.6, -11.8, 6.5 + 1.3, { seg: 10 });

  /* ---------------- vegetasi gang ---------------- */
  for (const [x, z, s, seed] of [
    [-26.0, 24.8, 0.9, 121], [26.2, 23.4, 0.85, 123], [-26.0, -23.6, 0.95, 125], [26.0, -23.2, 0.9, 127],
    [-19.4, 23.2, 0.8, 129],
  ]) bambooClump(b, x, z, { s, seed, col: true });
  for (const [x, z, s, h] of [[-26.2, 5.2, 0.85, 5.9], [26.2, -5.4, 0.86, 6.0], [-26.2, -16.0, 0.82, 5.6], [26.2, 17.6, 0.82, 5.7]]) palm(b, x, z, { s, h, lean: (x > 0 ? -1 : 1) * 0.04 });
  for (const [x, z, s] of [[-25.9, 20.6, 0.82], [25.9, -20.8, 0.82], [-25.8, -8.4, 0.8], [25.8, 7.4, 0.8]]) tree(b, x, z, { s, col: true });
  for (const [x, z, s, seed] of [[-22.0, 25.6, 0.8, 131], [22.4, -25.4, 0.82, 133], [-20.4, -12.8, 0.75, 135]]) banana(b, x, z, { s, seed });
  for (const [gx, gz, gw, gd, gc] of [
    [-25.6, 20, 2.2, 10, 16], [25.6, -19, 2.2, 10, 16], [-26.0, -13, 1.8, 12, 16], [26.0, 13, 1.8, 12, 16],
    [-18.8, -6.9, 5.0, 1.4, 16], [18.8, 6.9, 5.0, 1.4, 16], [-6.9, -17.0, 1.2, 4.0, 12], [6.9, 17.0, 1.2, 4.0, 12],
  ]) grassTufts(b, gx, gz, gw, gd, gc, { seed: Math.round(gx * 7 + gz * 3 + 90) });

  /* ---------------- Menara Jam Senja (landmark) ---------------- */
  const MJ = { x: 25.4, z: 21.4 };
  b.box(2.6, 9.8, 2.6, 'concrete', MJ.x, MJ.z, 0, { rotY: 0.05, tag: 'building' });
  b.deco(3.0, 0.95, 3.0, 'brickDark', MJ.x, MJ.z, 0.02, { rotY: 0.05 });
  b.deco(3.05, 0.3, 3.05, 'concreteDark', MJ.x, MJ.z, 9.8, { rotY: 0.05 });
  b.deco(2.3, 0.42, 2.3, 'plasterWhite', MJ.x, MJ.z, 10.1, { rotY: 0.05 });
  b.cyl(0.18, 1.9, 1.05, 'corrugatedRust', MJ.x, MJ.z, 10.5, { seg: 8 });
  b.cyl(0.05, 0.1, 1.25, 'metalDark', MJ.x, MJ.z, 11.5, { seg: 6 });
  b.deco(0.16, 0.16, 0.16, 'lampRed', MJ.x, MJ.z, 12.7, {});
  for (const s of [-1, 1]) {
    const zf = MJ.z + s * 1.34;
    b.cyl(0.98, 0.98, 0.07, 'concreteDark', MJ.x, zf + s * 0.045, 7.55, { seg: 22, rx: PI / 2 });
    b.cyl(0.86, 0.86, 0.11, 'plasterWhite', MJ.x, zf, 7.55, { seg: 22, rx: PI / 2 });
    // jarum jam
    b.deco(0.06, 0.64, 0.04, 'black', MJ.x, zf + s * 0.08, 7.55, {});
    b.deco(0.5, 0.06, 0.04, 'black', MJ.x + 0.22, zf + s * 0.08, 7.53, {});
    b.deco(0.055, 0.075, 0.05, 'black', MJ.x, zf + s * 0.09, 7.52, {});
    for (let k = 0; k < 12; k++) {
      const a = k / 12 * Math.PI * 2;
      b.deco(k % 3 === 0 ? 0.055 : 0.032, k % 3 === 0 ? 0.16 : 0.1, 0.03, 'metalDark',
        MJ.x + Math.sin(a) * 0.72, zf + s * 0.075, 7.55 + Math.cos(a) * 0.72 - 0.05, {});
    }
  }
  b.sign('MENARA JAM\nSENJA — 19.20 WIB', { x: MJ.x, y: 4.0, z: 22.8, w: 2.0, h: 0.95, rotY: 0, bg: '#112b43', fg: '#f3ead4', fg2: '#f0bc6a', accent: '#bd3f2f', seed: 131 });
  b.sign('MENARA JAM SENJA', { x: MJ.x, y: 3.6, z: 20.02, w: 1.8, h: 0.55, rotY: PI, bg: '#17324a', fg: '#efe6d0', seed: 132 });
  barrel(b, 27.5, 21.7, { mat: 'paintGreen' });
  crateStack(b, 27.4, 20.1, { rotY: 0.16, s: 0.78 });

  // jemuran & sudut hidup di gang/sela ruko
  clothesline(b, -26.6, 19.0, { rotY: 0.35, len: 2.6, seed: 701 });
  clothesline(b, 27.6, -17.4, { rotY: -0.3, len: 2.5, seed: 703 });
  clothesline(b, -34.8, 20.0, { rotY: 0.2, len: 2.3, seed: 705 });
  clothesline(b, 34.6, 22.8, { rotY: 0.3, len: 2.4, seed: 707 });
  b.box(1.6, 0.5, 0.7, 'sandbag', -18.2, 23.2, 0.04, { rotY: 0.25, tag: 'cover' });
  b.box(1.3, 0.48, 0.7, 'woodPale', 22.0, 20.0, 0.04, { rotY: -0.2, tag: 'cover' });

  /* ---------------- objektif mode ---------------- */
  b.objective('bomb', -18.6, 0.8, 'A');
  b.objective('bomb', 3.0, -17.6, 'B');
  b.objective('zones', -18.6, 0.8, 'A');
  b.objective('zones', 0.6, 0.4, 'B');
  b.objective('zones', 19.0, 0.6, 'C');

  /* ---------------- spawn & hotspot ---------------- */
  // garuda di selatan (z 38,4..40,6), naga di utara (z -38,4..-40,6); di badan jalan utama, menghadap pusat.
  for (const [sx, sz] of [[-4.4, 38.4], [-2.6, 38.6], [-0.8, 38.4], [1.0, 38.6], [2.8, 38.4], [4.4, 38.6], [-3.0, 40.4], [0, 40.6], [3.0, 40.4]]) b.addSpawn('garuda', sx, sz);
  for (const [sx, sz] of [[-4.4, -38.4], [-2.6, -38.6], [-0.8, -38.4], [1.0, -38.6], [2.8, -38.4], [4.4, -38.6], [-3.0, -40.4], [0, -40.6], [3.0, -40.4]]) b.addSpawn('naga', sx, sz);

  for (const [hx, hz, hr] of [
    [0, 0, 6], [0, 10.5, 5], [0, -10.5, 5], [-12.5, 0, 5], [12.5, 0, 5], [0, 19.5, 4], [0, -19.5, 4],
    [-19.5, 0, 4], [20.0, 0, 4], [-24.6, 22.6, 5], [24.6, -22.6, 4], [-24.6, -12.0, 4], [24.6, 12.0, 4],
    [-19.0, -18.4, 4], [18.4, 18.4, 4], [-12.0, -19.4, 4], [12.0, -19.4, 4], [-12.0, 19.4, 4], [12.0, 19.4, 4],
    [-6.5, 15.5, 4], [6.5, -15.5, 4], [0, 25.0, 5], [0, -25.0, 5], [-24.6, 0, 4],
    // hotspot sabuk luar: gerbang, blok ruko baru, parkir, halaman kontainer, ujung lintas
    [0, 32.8, 5], [0, -32.8, 5], [0, 39.6, 5], [0, -39.6, 5],
    [-4.0, 27.2, 4], [4.0, -27.2, 4], [-24.4, 0, 4], [24.4, 0, 4],
    [-34.0, 0, 5], [34.0, 0, 5], [-41.5, 0, 4], [41.5, 0, 4],
    [-25.0, -10.6, 4], [25.0, 10.6, 4], [-36.0, -29.0, 4], [24.0, -32.0, 4],
    [-24.0, 40.0, 4], [24.0, 36.0, 4], [-41.0, 20.0, 4], [41.0, -20.0, 4],
    [-41.0, -20.0, 4], [41.0, 20.0, 4], [-18.4, 28.0, 4], [18.4, -28.0, 4],
    // titik objektif & menara jam
    [-18.6, 0.8, 5], [3.0, -17.6, 5], [0.6, 0.4, 5], [19.0, 0.6, 5], [23.8, 20.0, 4],
  ]) b.hotspot(hx, hz, hr);
}

export default { meta, build };
