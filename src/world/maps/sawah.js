// Map 02 — SAWAH RANDU
// Hamparan sawah terasering pagi hari: jalan lumpur Utara–Selatan, pematang lintas,
// dua saung, tumpukan jerami, dan rumpun bambu di tepi desa.
// Diperluas ke ±45,5 m: sabuk petak padi luar, lumbung, gerbang desa, pos ronda,
// dan jaringan pematang yang menyambung seluruh medan.
import {
  palm, banana, tree, bambooClump, ricePatch, grassTufts, crate, crateStack, barrel, sandbags, barrier,
  pickup, motorbike, powerPole, streetLamp, tarpCanopy, anchor, house, warung,
  groundStrip, puddle, clothesline, wallSeg,
} from '../props.js';

const PI = Math.PI;

export const meta = {
  id: 'sawah',
  name: 'SAWAH RANDU',
  sector: 'SEKTOR TIMUR // DESA RANDU',
  type: 'LAHAN PERTANIAN',
  grid: '07-C',
  time: '06:20 WIB',
  weather: 'BERKABUT TIPIS',
  threat: 'RENDAH',
  accent: '#c9c36a',
  envLabel: 'FAJAR',
  desc: 'Hamparan sawah di pinggir Desa Randu. Petak lumpur tidak lagi persegi, pematang membelok di antara saung, lumbung, dan rumpun bambu; saluran irigasi serta jembatan kayu memecah hamparan terbuka.',
  intel: [
    'Pematang lumpur membelok dan sempit — hindari berlari sambil menembak.',
    'Saung, tumpukan jerami, dan lumbung adalah perlindungan kokoh di tengah hamparan terbuka.',
    'Saluran irigasi melintang di utara-tengah; jembatan kayu menjadi jalur cepat sekaligus titik penyergapan.',
  ],
};

function saung(b, x, z, { rotY = 0, roof = 'corrugatedRust', w = 4.2, d = 3.4, yard = true } = {}) {
  const A = anchor(x, z, rotY);
  if (yard) b.plane(6.2, 4.8, 'dirt', x, z, 0.045, { rotY });
  // tiang bambu
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const [px, pz] = A.at(sx * (w / 2 - 0.25), sz * (d / 2 - 0.25));
    b.cyl(0.065, 0.085, 2.5, 'bamboo', px, pz, 0.04, { seg: 7, collider: true, tag: 'post' });
  }
  // atap pelana seng
  const [rx1, rz1] = A.at(0, -d * 0.25);
  b.deco(w + 0.8, 0.1, d * 0.58 + 0.4, roof, rx1, rz1, 2.62, { rotY, rx: 0.26 });
  const [rx2, rz2] = A.at(0, d * 0.25);
  b.deco(w + 0.8, 0.1, d * 0.58 + 0.4, roof, rx2, rz2, 2.62, { rotY, rx: -0.26 });
  b.deco(w + 0.9, 0.11, 0.18, 'woodDark', x, z, 3.04, { rotY });
  // dinding bambu rendah (cover) di sisi belakang & kiri
  const [bx, bz] = A.at(0, -d / 2 + 0.16);
  b.box(w - 0.45, 1.05, 0.24, 'woodDark', bx, bz, 0.04, { rotY, tag: 'cover' });
  const [lx, lz] = A.at(-w / 2 + 0.16, 0.2);
  b.box(0.24, 1.05, d - 0.9, 'woodDark', lx, lz, 0.04, { rotY, tag: 'cover' });
  // balok atas
  const [tx, tz] = A.at(0, d / 2 - 0.15);
  b.deco(w - 0.3, 0.13, 0.15, 'wood', tx, tz, 2.38, { rotY });
  // meja & bangku
  const [mx, mz] = A.at(0.5, 0.3);
  b.box(1.5, 0.09, 0.75, 'woodPale', mx, mz, 0.78, { rotY, tag: 'cover' });
  for (const sx of [-1, 1]) {
    const [px, pz] = A.at(0.5 + sx * 0.6, 0.3);
    b.box(0.09, 0.78, 0.6, 'woodDark', px, pz, 0.04, { rotY });
  }
  // gerabah & karung
  const [jx, jz] = A.at(-1.0, 0.6);
  b.cyl(0.2, 0.28, 0.55, 'terracotta', jx, jz, 0.04, { seg: 10 });
  const [kx, kz] = A.at(-0.7, -0.6);
  b.box(0.75, 0.55, 0.55, 'sandbag', kx, kz, 0.04, { rotY: rotY + 0.15, tag: 'cover' });
}

function scarecrow(b, x, z, rotY = 0, shirt = 'tarpRed') {
  const A = anchor(x, z, rotY);
  b.cyl(0.035, 0.05, 2.0, 'bamboo', x, z, 0, { seg: 6 });
  const [cx, cz] = A.at(0, 0);
  b.deco(1.35, 0.06, 0.06, 'bamboo', cx, cz, 1.42, { rotY });
  const [sx, sz] = A.at(0, 0.02);
  b.deco(0.55, 0.58, 0.14, shirt, sx, sz, 1.26, { rotY, rz: 0.04 });
  const [ax, az] = A.at(0.62, 0);
  b.deco(0.42, 0.2, 0.18, shirt, ax, az, 1.35, { rotY, rz: -0.25 });
  const [bx, bz] = A.at(-0.62, 0);
  b.deco(0.42, 0.2, 0.18, shirt, bx, bz, 1.35, { rotY, rz: 0.25 });
  // kepala karung & caping
  const [hx, hz] = A.at(0, 0);
  b.deco(0.28, 0.28, 0.24, 'sandbag', hx, hz, 1.88, { rotY });
  b.cyl(0.04, 0.38, 0.2, 'hay', hx, hz, 2.13, { seg: 12 });
  // celana
  const [px, pz] = A.at(0, 0);
  b.deco(0.42, 0.5, 0.14, 'paintBlack', px, pz, 0.88, { rotY });
  b.deco(0.15, 0.66, 0.14, 'paintBlack', px + 0.13 * Math.cos(rotY), pz - 0.13 * Math.sin(rotY), 0.3, { rotY, rz: 0.08 });
  b.deco(0.15, 0.66, 0.14, 'paintBlack', px - 0.13 * Math.cos(rotY), pz + 0.13 * Math.sin(rotY), 0.3, { rotY, rz: -0.08 });
}

function haystack(b, x, z, s = 1) {
  b.cyl(0.16 * s, 1.15 * s, 1.45 * s, 'hay', x, z, 0, { seg: 14, collider: true, tag: 'cover' });
  b.cyl(0.03, 1.25 * s, 0.62 * s, 'hay', x, z, 1.45 * s, { seg: 14 });
  b.cyl(0.18 * s, 0.2 * s, 0.12 * s, 'rope', x, z + 0.02, 1.18 * s, { seg: 10 });
}

export function build(b) {
  b.setBounds(-45.5, 45.5, -45.5, 45.5);
  b.setEnv({
    skyTop: 0x3c5470,
    skyHorizon: 0xf2cb98,
    skyGround: 0x746952,
    sunDir: [-0.62, 0.3, 0.72],
    sunColor: 0xffc78a,
    sunIntensity: 2.65,
    hemiSky: 0xaebfd7,
    hemiGround: 0x756a50,
    hemiIntensity: 0.95,
    fogColor: 0xd9c1a0,
    fogDensity: 0.0082,
    exposure: 1.0,
    cloudiness: 0.58,
    cloudColor: 0xffe4c2,
  });

  /* ---------------- tanah, jalan lumpur membelok, pematang & petak ---------------- */
  b.ground(150, 150, 'grass', 0, 0, 0);
  // Jalan lumpur utama: tidak lurus, membelok di antara petak dan saung.
  const ROAD = [[0.0, 46], [0.0, 42], [0.8, 36], [3.0, 28], [1.5, 20], [-1.5, 12], [0.5, 4], [1.5, -4], [-1.0, -12], [1.0, -20], [2.5, -28], [0.8, -36], [0.0, -42], [0.0, -46]];
  for (let i = 0; i < ROAD.length - 1; i++) {
    const [x1, z1] = ROAD[i], [x2, z2] = ROAD[i + 1];
    groundStrip(b, x1, z1, x2, z2, 5.0, 'mud', { y: 0.018 });
    groundStrip(b, x1, z1, x2, z2, 3.4, 'dirt', { y: 0.027 });
  }
  // Pematang lumpur: melintang, membelok, dan jalur traktor di sisi luar.
  const pathLine = (pts, width = 1.45, mat = 'dirt') => {
    for (let i = 0; i < pts.length - 1; i++) groundStrip(b, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], width, mat, { y: 0.035 });
  };
  // pematang lintas selatan & utara (tidak sejajar sempurna)
  pathLine([[-45.0, 10.6], [-30.0, 8.8], [-14.0, 10.2], [0.7, 8.9], [14.0, 7.8], [29.0, 9.3], [45.0, 8.4]], 1.55);
  pathLine([[-45.0, -8.8], [-30.0, -10.2], [-14.0, -8.6], [-1.0, -9.4], [12.0, -10.6], [28.0, -8.8], [45.0, -10.2]], 1.55);
  // pematang tengah yang pendek & membelok
  pathLine([[-28.0, 0.6], [-14.0, -0.6], [-3.0, 1.1], [10.0, -0.5], [26.0, 0.8]], 1.35);
  // jalur traktor barat & timur, berkelok melewati saung luar
  pathLine([[-26.6, 45], [-27.2, 30], [-26.2, 18], [-26.9, 5], [-26.1, -8], [-27.2, -22], [-26.5, -36], [-26.7, -45]], 1.7);
  pathLine([[26.5, 45], [27.0, 29], [26.2, 17], [26.9, 4], [26.1, -9], [27.1, -23], [26.4, -36], [26.6, -45]], 1.7);
  // saluran irigasi melintang di selatan-tengah
  const CH = [[-44.0, 11.6], [-28.0, 10.2], [-14.0, 11.3], [0.8, 10.1], [15.0, 9.0], [29.0, 10.5], [44.0, 9.6]];
  for (let i = 0; i < CH.length - 1; i++) {
    groundStrip(b, CH[i][0], CH[i][1], CH[i + 1][0], CH[i + 1][1], 1.7, 'mud', { y: 0.039 });
    groundStrip(b, CH[i][0], CH[i][1], CH[i + 1][0], CH[i + 1][1], 0.95, 'water', { y: 0.044 });
  }

  // Petak sawah organik: 24 petak dengan ukuran, sudut, dan jarak tanam berbeda.
  // Dua petak bera (mud) dan satu petak baru dipanen membuat hamparan tidak seragam.
  const PLOTS = [
    [-36.0, -28.5, 15.0, 10.0, 0.07, 0.98, 'rice', 'riceSoil'],
    [-36.0, -17.4, 15.0, 8.8, -0.05, 0.99, 'rice', 'riceSoil'],
    [-36.0, -4.8, 15.0, 6.8, 0.04, 0.97, 'rice', 'riceSoil'],
    [-36.0, 5.0, 15.0, 6.6, -0.05, 0, 'fallow', 'mud'],
    [-36.0, 17.2, 15.0, 11.4, 0.06, 0.98, 'rice', 'riceSoil'],
    [-36.0, 29.4, 15.0, 8.4, -0.07, 0.99, 'rice', 'riceSoil'],
    [-15.15, -28.6, 18.0, 9.8, -0.07, 0.97, 'rice', 'riceSoil'],
    [-15.15, -17.5, 18.0, 8.6, 0.05, 0.98, 'rice', 'riceSoil'],
    [-15.15, -4.9, 18.0, 6.6, -0.04, 1.38, 'sparse', 'mud'],
    [-15.15, 4.9, 18.0, 6.2, 0.06, 0.98, 'rice', 'riceSoil'],
    [-15.15, 17.1, 18.0, 11.2, -0.05, 0.97, 'rice', 'riceSoil'],
    [-15.15, 29.3, 18.0, 8.2, 0.08, 0.99, 'rice', 'riceSoil'],
    [36.0, -28.2, 15.0, 10.4, -0.07, 0.98, 'rice', 'riceSoil'],
    [36.0, -17.3, 15.0, 8.6, 0.06, 0.99, 'rice', 'riceSoil'],
    [36.0, -4.6, 15.0, 6.8, -0.03, 0.97, 'rice', 'riceSoil'],
    [36.0, 5.1, 15.0, 6.4, 0.07, 0.98, 'rice', 'riceSoil'],
    [36.0, 17.4, 15.0, 11.0, -0.06, 0.98, 'rice', 'riceSoil'],
    [36.0, 29.5, 15.0, 8.2, 0.05, 0.99, 'rice', 'riceSoil'],
    [15.15, -28.4, 18.0, 10.0, 0.06, 0.97, 'rice', 'riceSoil'],
    [15.15, -17.2, 18.0, 8.8, -0.05, 0, 'fallow', 'mud'],
    [15.15, -4.7, 18.0, 6.6, 0.04, 0.98, 'rice', 'riceSoil'],
    [15.15, 5.0, 18.0, 6.4, -0.06, 0.99, 'rice', 'riceSoil'],
    [15.15, 17.3, 18.0, 11.0, 0.05, 0.97, 'rice', 'riceSoil'],
    [15.15, 29.4, 18.0, 8.4, -0.07, 0.98, 'rice', 'riceSoil'],
  ];
  for (const [x, z, w, d, rot, spacing, kind, soil] of PLOTS) {
    if (kind === 'fallow') {
      b.plane(w - 1.0, d - 0.8, soil, x, z, 0.017, { rotY: rot });
      puddle(b, x + 1.2, z - 0.4, w * 0.38, d * 0.42, { y: 0.026, rotY: rot + 0.3 });
      puddle(b, x - 2.4, z + 0.6, w * 0.22, d * 0.28, { y: 0.026, rotY: rot - 0.2 });
      continue;
    }
    const sparse = kind === 'sparse';
    ricePatch(b, x, z, w, d, {
      spacing, cardW: sparse ? 0.82 : 0.94, cardH: sparse ? 0.7 : 0.82,
      gap: sparse ? 0.15 : 0.04, soil, plotRot: rot, y: 0.004,
      seed: Math.round(x * 17 + z * 39 + rot * 100 + 13),
    });
  }

  // Jembatan papan di persimpangan jalan & saluran irigasi.
  for (let i = 0; i < 6; i++) {
    b.deco(3.9, 0.09, 0.38, 'wood', -0.35, 9.25 + i * 0.37, 0.05, { rotY: 0.04 });
  }
  for (const sx of [-1, 1]) {
    b.deco(0.1, 0.72, 0.1, 'woodDark', -0.35 + sx * 1.86, 8.9, 0.05, { rotY: 0.04 });
    b.deco(0.1, 0.72, 0.1, 'woodDark', -0.35 + sx * 1.86, 10.9, 0.05, { rotY: 0.04 });
    b.deco(0.09, 0.09, 2.2, 'wood', -0.35 + sx * 1.86, 9.9, 0.72, { rotY: 0.04 });
  }

  // Halaman tanah untuk titik objektif (bom/zona) dan saung.
  for (const [x, z, w, d] of [[-17.0, 9.0, 6.4, 5.0], [17.0, -10.2, 6.4, 5.0], [0.6, 0.8, 5.2, 5.0]]) {
    b.plane(w, d, 'dirt', x, z, 0.048, {});
  }

  /* ---------------- batas desa ---------------- */
  b.box(0.6, 1.55, 91.5, 'concreteDark', -45.75, 0, 0, { tag: 'boundary' });
  b.box(0.6, 1.55, 91.5, 'concreteDark', 45.75, 0, 0, { tag: 'boundary' });
  b.box(91.5, 1.55, 0.6, 'concreteDark', 0, -45.75, 0, { tag: 'boundary' });
  b.box(91.5, 1.55, 0.6, 'concreteDark', 0, 45.75, 0, { tag: 'boundary' });
  // pagar bambu di atas tanggul (dekoratif)
  for (let z = -44.6; z <= 44.6; z += 3.2) {
    b.deco(0.12, 1.3, 0.12, 'bamboo', -45.2, z, 0.1, {});
    b.deco(0.12, 1.3, 0.12, 'bamboo', 45.2, z, 0.1, {});
  }
  for (let x = -44.6; x <= 44.6; x += 3.2) {
    b.deco(0.12, 1.3, 0.12, 'bamboo', x, -45.2, 0.1, {});
    b.deco(0.12, 1.3, 0.12, 'bamboo', x, 45.2, 0.1, {});
  }

  /* ---------------- saung & tumpukan jerami ---------------- */
  saung(b, -15.6, 0, { rotY: PI / 2, roof: 'corrugatedRust' });
  saung(b, 15.6, 0, { rotY: -PI / 2, roof: 'corrugated' });
  // saung kecil di pematang tengah utara
  saung(b, 12.0, 13.4, { rotY: PI, roof: 'corrugatedRust', w: 3.6, d: 3.0, yard: true });
  // saung sabuk luar di simpul pematang
  saung(b, -27.0, 28.0, { rotY: 0, roof: 'corrugatedRust' });
  saung(b, 27.0, -28.0, { rotY: PI, roof: 'corrugated' });
  saung(b, 27.0, 28.0, { rotY: PI, roof: 'corrugatedRust', w: 3.6, d: 3.0 });
  saung(b, -27.0, -28.0, { rotY: 0, roof: 'corrugated', w: 3.6, d: 3.0 });
  haystack(b, -8.9, 13.5, 1.05);
  haystack(b, 8.8, -13.4, 0.95);
  haystack(b, -22.6, 0.2, 1.1);
  haystack(b, 22.4, 0.1, 0.9);
  haystack(b, -7.2, -21.8, 0.85);
  haystack(b, -33.2, 26.4, 0.95);
  haystack(b, 33.2, -26.4, 0.95);
  haystack(b, -43.3, 0.0, 1.05);
  haystack(b, 43.3, 0.0, 1.05);
  haystack(b, -17.0, 43.9, 0.9);
  haystack(b, 17.0, -43.9, 0.9);

  /* ---------------- perlindungan di jalan ---------------- */
  pickup(b, 2.2, -9.6, { rotY: PI / 2, color: 'paintTeal' });
  pickup(b, -2.2, 9.3, { rotY: PI / 2, color: 'paintRed' });
  sandbags(b, 0.0, -4.2, { w: 2.8, rotY: 0 });
  sandbags(b, -1.4, 5.0, { w: 2.4, rotY: PI / 2 });
  barrier(b, 2.9, 3.0, { rotY: PI / 2, mat: 'concrete' });
  barrier(b, -2.7, -3.0, { rotY: PI / 2, mat: 'concrete' });
  crateStack(b, -3.0, 17.2, { rotY: 0.14, s: 0.85 });
  crate(b, 3.1, 16.4, { rotY: 0.22, s: 0.9 });
  barrel(b, 3.3, 15.7, { mat: 'paintGreen' });
  crateStack(b, 3.0, -17.2, { rotY: -0.14, s: 0.85 });
  barrel(b, -3.25, 15.2, { mat: 'paintBlue' });
  // pematang timur-tengah
  crate(b, 6.6, 5.5, { rotY: 0.1, s: 0.82 });
  barrel(b, 7.2, 6.4, { mat: 'paintOrange' });
  sandbags(b, -6.7, -6.2, { w: 2.2, rotY: 0 });
  crateStack(b, 6.7, -7.2, { rotY: 0.15, s: 0.78 });
  sandbags(b, -15.8, 13.25, { w: 2.1, rotY: 0 });
  barrel(b, -17.2, 14.2, { mat: 'paintYellow' });
  sandbags(b, 16.0, -13.25, { w: 2.1, rotY: 0 });
  crate(b, 17.4, -14.0, { rotY: 0.2, s: 0.85 });
  barrel(b, -25.4, 6.2, { mat: 'paintTeal' });
  motorbike(b, 5.4, 13.8, { rotY: 0.15, color: 'paintRed', col: false });
  motorbike(b, -5.2, -17.9, { rotY: -0.2, color: 'paintBlue', col: false });
  // gerobak kayu di tepi sawah barat
  {
    const gx = -9.1, gz = -18.6;
    b.box(1.6, 0.5, 0.95, 'woodDark', gx, gz, 0.48, { rotY: 0.3, tag: 'cover' });
    b.deco(1.7, 0.08, 1.06, 'wood', gx, gz, 1.0, { rotY: 0.3 });
    b.cyl(0.46, 0.46, 0.1, 'wood', gx + 0.78, gz - 0.42, 0.15, { seg: 12, rotZ: PI / 2, rotY: 0.3 });
    b.deco(1.9, 0.08, 0.08, 'wood', gx - 0.2, gz + 0.12, 0.7, { rotY: 0.3, rz: 0.1 });
  }

  // sabuk luar: jalan utama & gerbang spawn
  pickup(b, 2.2, 31.2, { rotY: PI / 2, color: 'paintTeal' });
  pickup(b, -2.2, -31.2, { rotY: PI / 2, color: 'paintRed' });
  sandbags(b, 0.0, 34.0, { w: 2.8, rotY: 0 });
  sandbags(b, 0.0, -34.0, { w: 2.8, rotY: 0 });
  barrier(b, 2.9, 25.2, { rotY: PI / 2, mat: 'concrete' });
  barrier(b, -2.9, -25.2, { rotY: PI / 2, mat: 'concrete' });
  crateStack(b, -3.0, 35.3, { rotY: 0.14, s: 0.85 });
  crate(b, 3.1, 35.5, { rotY: 0.22, s: 0.9 });
  barrel(b, 3.3, 34.8, { mat: 'paintGreen' });
  crateStack(b, 3.0, -35.3, { rotY: -0.14, s: 0.85 });
  crate(b, -3.1, -35.5, { rotY: -0.2, s: 0.9 });
  barrel(b, -3.3, -34.8, { mat: 'paintBlue' });
  // cover samping zona spawn (lorong spawn x -3,3..3,3 tetap terbuka)
  sandbags(b, -4.9, 39.0, { w: 2.2, rotY: PI / 2 });
  barrier(b, 4.9, 39.2, { rotY: PI / 2, mat: 'concrete' });
  barrel(b, -4.8, 36.4, { mat: 'paintYellow' });
  crate(b, 4.9, 36.4, { rotY: 0.1, s: 0.8 });
  sandbags(b, 4.9, -39.0, { w: 2.2, rotY: PI / 2 });
  barrier(b, -4.9, -39.2, { rotY: PI / 2, mat: 'concrete' });
  barrel(b, 4.8, -36.4, { mat: 'paintOrange' });
  crate(b, -4.9, -36.4, { rotY: 0.15, s: 0.8 });
  // cover pematang luar
  sandbags(b, -27.0, 21.8, { w: 2.2, rotY: 0 });
  sandbags(b, 27.0, -21.8, { w: 2.2, rotY: 0 });
  sandbags(b, 27.0, 9.0, { w: 2.2, rotY: 0 });
  sandbags(b, -27.0, -9.0, { w: 2.2, rotY: 0 });
  crateStack(b, 24.4, 28.3, { rotY: 0.12, s: 0.85 });
  crateStack(b, -24.4, -28.3, { rotY: -0.12, s: 0.85 });
  barrel(b, -29.4, 28.7, { mat: 'paintTeal' });
  barrel(b, 29.4, -28.7, { mat: 'paintYellow' });
  crate(b, 24.6, 28.6, { rotY: 0.2, s: 0.85 });
  crate(b, -24.6, -28.6, { rotY: -0.2, s: 0.85 });
  sandbags(b, 24.8, 27.5, { w: 2.0, rotY: 0 });
  sandbags(b, -24.8, -27.5, { w: 2.0, rotY: 0 });
  crateStack(b, -29.0, 29.4, { rotY: 0.15, s: 0.8 });
  crateStack(b, 29.0, -29.4, { rotY: -0.15, s: 0.8 });
  // kendaraan & pos di sabuk luar
  motorbike(b, 5.3, -33.6, { rotY: 0.2, color: 'paintBlue', col: false });
  motorbike(b, -5.3, 33.6, { rotY: -0.15, color: 'paintRed', col: false });
  tarpCanopy(b, -6.7, 36.8, 3.0, 2.2, { mat: 'tarpBlue', h: 2.45, rotY: PI / 2 });
  b.box(1.8, 0.85, 0.5, 'woodDark', -6.7, 36.8, 0.04, { rotY: PI / 2, tag: 'cover' });
  warung(b, 6.4, -36.8, { rotY: -PI / 2, sign: 'KOPI JERAMI', tarp: 'tarpGreen', seed: 33, signBg: '#e6dcc4', signFg: '#2e261c' });

  /* ---------------- lumbung padi di sabuk luar ---------------- */
  house(b, -39.5, 27.2, { w: 4.6, d: 3.4, h: 2.5, rotY: 0, wall: 'wood', roof: 'corrugatedRust', door: 'woodDark', windows: [1.2], porch: false, rise: 1.0 });
  house(b, 39.5, -27.2, { w: 4.6, d: 3.4, h: 2.5, rotY: 0, wall: 'wood', roof: 'corrugatedRust', door: 'woodDark', windows: [1.2], porch: false, rise: 1.0 });

  /* ---------------- orang-orangan sawah ---------------- */
  scarecrow(b, -16.6, -6.9, 0.35, 'tarpRed');
  scarecrow(b, 16.5, 6.9, -0.4, 'tarpBlue');
  scarecrow(b, -17.0, 19.6, -0.2, 'paintGreen');
  scarecrow(b, 17.2, -19.7, 0.2, 'tarpOrange');
  // orang-orangan di petak sabuk luar
  scarecrow(b, -36.2, -19.5, 0.3, 'tarpYellow');
  scarecrow(b, 36.2, 19.5, -0.25, 'tarpRed');
  scarecrow(b, -36.2, 35.6, -0.2, 'tarpBlue');
  scarecrow(b, 36.2, -35.6, 0.2, 'paintGreen');
  scarecrow(b, -36.2, -35.6, 0.15, 'tarpOrange');
  scarecrow(b, 36.2, 35.6, -0.15, 'tarpYellow');
  scarecrow(b, -17.0, 35.6, 0.25, 'tarpBlue');
  scarecrow(b, 17.0, -35.6, -0.25, 'tarpRed');

  /* ---------------- vegetasi ---------------- */
  // rumpun bambu: inti (tetap) + sudut/tepi sabuk luar
  for (const [x, z, s, seed] of [
    [-24.6, -23.6, 1.15, 3], [24.6, -23.6, 1.05, 5], [-24.6, 23.6, 1.1, 7], [24.6, 23.6, 1.15, 9],
    [-25.6, -3.0, 0.95, 11], [25.7, 3.2, 0.95, 13], [-10.5, 26.2, 0.9, 15], [10.6, -26.2, 0.9, 17],
    [-20.5, -26.0, 1.0, 19], [21.0, 26.0, 0.95, 21],
    [-43.6, -43.5, 1.05, 23], [43.6, -43.5, 1.0, 25], [-43.6, 43.5, 1.1, 27], [43.6, 43.5, 1.05, 29],
    [-44.2, 26.2, 0.9, 31], [44.2, -26.2, 0.9, 33], [-44.2, -26.2, 0.95, 35], [44.2, 26.2, 0.95, 37],
    [-34.0, -44.0, 0.9, 39], [34.0, 44.0, 0.9, 41], [-10.8, 44.0, 0.85, 43], [10.8, -44.0, 0.85, 45],
  ]) bambooClump(b, x, z, { s, seed, col: true });
  // pohon kelapa & peneduh
  for (const [x, z, s, h] of [
    [-12.8, -10.8, 0.85, 5.8], [12.7, 10.9, 0.9, 6.1], [-22.8, 9.6, 0.88, 5.9], [22.9, -9.7, 0.9, 6.0],
    [-9.2, 22.0, 0.85, 5.6], [9.4, -22.1, 0.85, 5.7], [-26.2, 18.8, 0.9, 6.2], [26.2, -18.9, 0.9, 6.2],
    [-43.0, -13.2, 0.88, 5.9], [43.0, -13.2, 0.88, 5.9], [-43.0, 13.2, 0.88, 5.9], [43.0, 13.2, 0.88, 5.9],
    [20.0, 43.7, 0.88, 5.9], [-20.0, -43.7, 0.88, 5.9], [30.5, 43.7, 0.86, 5.8], [-30.5, -43.7, 0.86, 5.8],
  ]) palm(b, x, z, { s, h, lean: (x > 0 ? -1 : 1) * 0.06 });
  for (const [x, z, s] of [
    [-13.4, 25.4, 0.85], [13.8, -25.4, 0.82], [-26.2, -11.0, 0.92], [26.2, 11.3, 0.88],
    [-19.2, -2.6, 0.8], [19.4, 2.6, 0.82], [-23.8, 21.8, 0.86], [23.8, -21.8, 0.84],
    [-36.0, 26.8, 0.86], [36.0, -26.8, 0.86], [-13.0, 26.8, 0.84], [13.0, -26.8, 0.84],
    [-22.0, -26.8, 0.86], [22.0, 26.8, 0.86], [-8.2, 43.8, 0.82], [8.2, -43.8, 0.82],
  ]) tree(b, x, z, { s, col: true });
  for (const [x, z, s, seed] of [
    [-11.5, 22.5, 0.9, 31], [11.6, -22.4, 0.9, 33], [-26.3, -17.0, 0.85, 35], [26.3, 17.2, 0.85, 37],
    [-12.4, -23.4, 0.9, 39], [12.4, 23.4, 0.9, 41],
    [-30.0, 26.9, 0.9, 51], [30.0, -26.9, 0.9, 53], [24.0, 43.7, 0.9, 55], [-24.0, -43.7, 0.9, 57],
    [11.0, 43.5, 0.86, 59], [-11.0, -43.5, 0.86, 61],
  ]) banana(b, x, z, { s, seed });
  // rumput liar di pematang, tepi jalan & zona spawn
  for (const [gx, gz, gw, gd, gc] of [
    [-4.1, 0, 1.2, 88, 150], [4.1, 0, 1.2, 88, 150],
    [-6.7, 0, 1.3, 88, 100], [6.7, 0, 1.3, 88, 100],
    [0, 0, 86, 1.4, 70], [0, -13.2, 86, 1.1, 60], [0, 13.2, 86, 1.1, 60],
    [0, 28.3, 86, 1.3, 70], [0, -28.3, 86, 1.3, 70], [0, 43.4, 86, 1.3, 70], [0, -43.4, 86, 1.3, 70],
    [-27.0, 0, 1.2, 86, 70], [27.0, 0, 1.2, 86, 70],
    [-15.6, 0, 5, 4, 18], [15.6, 0, 5, 4, 18],
    [-6.7, 37.8, 1.8, 8, 30], [6.7, -37.8, 1.8, 8, 30],
    [-20, 43.9, 22, 2.0, 40], [20, -43.9, 22, 2.0, 40],
    [-17, 27.2, 16, 1.4, 24], [17, -27.2, 16, 1.4, 24],
  ]) grassTufts(b, gx, gz, gw, gd, gc, { seed: Math.round(gx * 13 + gz * 7 + 100) });

  /* ---------------- utilitas ---------------- */
  // tiang listrik mengikuti belokan jalan; kabel tipis disambung antar-tiang
  const POLES = [
    [5.8, 42.5], [-4.8, 35.0], [5.4, 27.0], [-3.4, 19.0], [5.6, 11.2], [-5.0, 3.0],
    [5.2, -5.0], [-3.8, -13.0], [5.8, -21.0], [-2.8, -29.0], [5.4, -37.0], [4.7, -40.8],
  ];
  const wire = (x1, z1, x2, z2, y) => {
    const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz);
    const ry = Math.atan2(-dz, dx);
    b.deco(len, 0.022, 0.022, 'black', (x1 + x2) / 2, (z1 + z2) / 2, y, { rotY: ry });
    b.deco(len * 0.96, 0.018, 0.018, 'black', (x1 + x2) / 2, (z1 + z2) / 2 + 0.15, y - 0.5, { rotY: ry });
  };
  for (let i = 0; i < POLES.length; i++) {
    const prev = POLES[Math.max(0, i - 1)], next = POLES[Math.min(POLES.length - 1, i + 1)];
    const ry = Math.atan2(-(next[1] - prev[1]), next[0] - prev[0]);
    powerPole(b, POLES[i][0], POLES[i][1], { rotY: ry, h: 7.2 });
  }
  for (let i = 0; i < POLES.length - 1; i++) wire(POLES[i][0], POLES[i][1], POLES[i + 1][0], POLES[i + 1][1], 6.48);
  for (const [x, z, ry] of [
    [-4.7, 38.4, 0], [4.8, 33.8, PI], [-4.5, 25.0, 0], [5.4, 16.8, PI], [-4.7, 9.8, 0],
    [5.2, 1.0, PI], [-4.4, -7.0, 0], [5.0, -15.0, PI], [-4.5, -23.5, 0], [5.4, -31.0, PI],
  ]) streetLamp(b, x, z, { rotY: ry, h: 5.2, lit: 'lampWarm' });
  // pos ronda di pematang selatan (dipindah dari tengah petak)
  tarpCanopy(b, -11.4, 10.4, 3.1, 2.2, { mat: 'tarpBlue', h: 2.45, rotY: 0.18 });
  b.box(1.8, 0.85, 0.5, 'woodDark', -10.2, 10.4, 0.04, { rotY: 0.16, tag: 'cover' });

  // pohon beringin tua di pematang tengah — penanda arah
  tree(b, -10.6, 0.6, { s: 1.32, seed: 111 });
  for (let i = 0; i < 4; i++) {
    const a = i / 4 * Math.PI * 2 + 0.5;
    b.deco(0.52, 0.09, 0.42, 'woodPale', -10.6 + Math.cos(a) * 1.25, 0.6 + Math.sin(a) * 1.25, 0.42, { rotY: -a });
    b.cyl(0.05, 0.07, 2.0, 'woodDark', -10.6 + Math.cos(a) * 0.9, 0.6 + Math.sin(a) * 0.9, 0, { seg: 5 });
  }

  // barang warga & perlindungan tambahan di sekitar titik objektif
  crateStack(b, -19.8, 10.5, { rotY: 0.22, s: 0.84 });
  barrel(b, -15.2, 7.8, { mat: 'paintGreen' });
  sandbags(b, -14.9, 11.0, { w: 2.1, rotY: 0.4 });
  crateStack(b, 19.8, -11.4, { rotY: 0.18, s: 0.84 });
  barrel(b, 15.1, -8.2, { mat: 'paintOrange' });
  sandbags(b, 18.6, -8.2, { w: 2.1, rotY: -0.3 });
  barrel(b, 2.6, 0.8, { mat: 'paintBlue' });
  crate(b, -1.4, 1.4, { rotY: 0.22, s: 0.82 });
  // jemuran & karung di pekarangan lumbung / saung
  clothesline(b, -35.6, 29.0, { rotY: 0.15, len: 2.4, seed: 611 });
  clothesline(b, 35.8, -29.6, { rotY: 0.2, len: 2.3, seed: 613 });
  clothesline(b, 9.2, 14.8, { rotY: 0.45, len: 2.2, seed: 615 });
  b.box(1.4, 0.55, 0.9, 'sandbag', -36.8, 26.2, 0.05, { rotY: 0.2, tag: 'cover' });
  b.box(1.1, 0.5, 0.8, 'sandbag', 37.4, -26.0, 0.05, { rotY: -0.15, tag: 'cover' });
  // genangan di pematang & jalan
  puddle(b, -6.2, 11.5, 1.6, 0.8, { rotY: 0.22 });
  puddle(b, 7.8, 8.4, 1.5, 0.85, { rotY: -0.18 });
  puddle(b, -9.6, -9.3, 1.6, 0.8, { rotY: 0.2 });
  puddle(b, 10.4, -11.0, 1.5, 0.9, { rotY: -0.2 });
  puddle(b, 1.6, 20.8, 1.3, 0.75, { rotY: 0.3 });
  puddle(b, -1.6, 12.5, 1.2, 0.7, { rotY: 0.1 });
  puddle(b, 3.5, -5.2, 1.2, 0.65, { rotY: -0.15 });
  puddle(b, -0.6, -22.0, 1.4, 0.75, { rotY: 0.2 });
  puddle(b, 0.8, 33.0, 1.2, 0.65, { rotY: 0.1 });

  /* ---------------- papan nama desa ---------------- */
  b.box(0.35, 4.0, 0.35, 'woodDark', -4.45, 18.6, 0, { tag: 'pole' });
  b.box(0.35, 4.0, 0.35, 'woodDark', 4.45, 18.6, 0, { tag: 'pole' });
  b.deco(9.4, 0.2, 0.3, 'woodDark', 0, 18.6, 3.9, {});
  b.sign('SAWAH RANDU\nDESA RANDU — KAWASAN PERTANIAN', { x: 0, y: 3.3, z: 18.78, w: 6.8, h: 1.1, rotY: 0, bg: '#27412a', fg: '#efe4c6', fg2: '#d9b36a', accent: '#c5a23e', seed: 61 });
  b.flag(-4.0, 19.6, 0, { h: 4.8, s: 0.85, rotY: 0.08 });
  // gerbang sabuk luar (selatan & utara)
  for (const gz of [42.6, -42.6]) {
    b.box(0.35, 4.0, 0.35, 'woodDark', -4.45, gz, 0, { tag: 'pole' });
    b.box(0.35, 4.0, 0.35, 'woodDark', 4.45, gz, 0, { tag: 'pole' });
    b.deco(9.4, 0.2, 0.3, 'woodDark', 0, gz, 3.9, {});
  }
  b.sign('SAWAH RANDU\nBATAS DESA — SEKTOR TIMUR', { x: 0, y: 3.32, z: 42.82, w: 6.8, h: 1.05, rotY: 0, bg: '#27412a', fg: '#efe4c6', fg2: '#d9b36a', accent: '#c5a23e', seed: 62 });
  b.sign('DESA RANDU\nJALUR UTARA — POS RONDA', { x: 0, y: 3.32, z: -42.42, w: 6.8, h: 1.05, rotY: 0, bg: '#2b3f2a', fg: '#efe4c6', fg2: '#d9b36a', accent: '#c5a23e', seed: 63 });
  b.flag(-4.1, 43.5, 0, { h: 4.8, s: 0.85, rotY: 0.08 });
  b.flag(4.1, -43.5, 0, { h: 4.8, s: 0.85, rotY: -0.08 });

  /* ---------------- objektif mode ---------------- */
  // situs bom: pematang barat (A) dan pematang timur (B)
  b.objective('bomb', -17.0, 9.0, 'A');
  b.objective('bomb', 17.0, -10.2, 'B');
  // zona rebutan: barat, tengah (beringin), timur
  b.objective('zones', -17.0, 9.0, 'A');
  b.objective('zones', 0.6, 0.8, 'B');
  b.objective('zones', 17.0, -10.2, 'C');

  /* ---------------- spawn & hotspot ---------------- */
  // garuda di jalan terbuka selatan (z 38,4..40,8), menghadap pusat
  for (const [sx, sz] of [
    [-3.0, 39.2], [-1.5, 40.2], [0, 39.2], [1.5, 40.2], [3.0, 39.2],
    [-2.4, 38.4], [0, 38.4], [2.4, 38.4], [0, 40.8],
  ]) b.addSpawn('garuda', sx, sz);
  // naga di jalan terbuka utara (z -38,4..-40,8), menghadap pusat
  for (const [sx, sz] of [
    [-3.0, -39.2], [-1.5, -40.2], [0, -39.2], [1.5, -40.2], [3.0, -39.2],
    [-2.4, -38.4], [0, -38.4], [2.4, -38.4], [0, -40.8],
  ]) b.addSpawn('naga', sx, sz);

  for (const [hx, hz, hr] of [
    // inti lama
    [0, 0, 6], [0, 8, 4], [0, -8, 4], [0, 17, 4], [0, -17, 4], [-6.7, 0, 4], [6.7, 0, 4],
    [-6.7, -13.2, 4], [6.7, -13.2, 4], [-6.7, 13.2, 4], [6.7, 13.2, 4], [-15.6, 0, 5], [15.6, 0, 5],
    [-17, -13.2, 4], [17, -13.2, 4], [-17, 13.2, 4], [17, 13.2, 4], [12, 13.3, 3],
    // gerbang & jalan sabuk luar
    [0, 36, 5], [0, -36, 5], [-5.0, 37.0, 4], [5.0, -37.0, 4],
    // petak padi luar barat/timur
    [-36, -35.6, 5], [-36, -19.5, 5], [-36, -6.9, 5], [-36, 6.9, 5], [-36, 19.5, 5], [-36, 35.6, 5],
    [36, -35.6, 5], [36, -19.5, 5], [36, -6.9, 5], [36, 6.9, 5], [36, 19.5, 5], [36, 35.6, 5],
    // petak padi luar utara/selatan
    [-17, 35.6, 5], [17, 35.6, 5], [-17, -35.6, 5], [17, -35.6, 5],
    // simpul pematang luar
    [-27, 28, 4], [27, 28, 4], [-27, -28, 4], [27, -28, 4],
    [-41.0, 0, 4], [41.0, 0, 4],
    [-20, 43.8, 4], [20, -43.8, 4],
    [0, 44.4, 3], [0, -44.4, 3],
    // titik objektif & tengah
    [-17.0, 9.0, 5], [17.0, -10.2, 5], [0.6, 0.8, 5],
  ]) b.hotspot(hx, hz, hr);
}

export default { meta, build };
