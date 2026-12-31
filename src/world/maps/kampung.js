// Map 01 — KAMPUNG SUKAMAJU
// Permukiman tropis yang tumbuh organik: jalan utama membelok, rumah mengelompok
// di sekitar gang dan halaman berpagar, dengan musala, beringin, warung, dan jemuran.
import {
  house, warung, palm, banana, tree, bambooClump, grassTufts, crate, crateStack, barrel, sandbags,
  powerPole, angkot, pickup, motorbike, anchor, tarpCanopy, streetLamp, barrier,
  wallSeg, groundStrip, puddle, clothesline, mushola,
} from '../props.js';

const PI = Math.PI;
const TAU = PI * 2;

export const meta = {
  id: 'kampung',
  name: 'KAMPUNG SUKAMAJU',
  sector: 'SEKTOR BARAT // RW 04',
  type: 'PEMUKIMAN PADAT',
  grid: '04-B',
  time: '17:40 WIB',
  weather: 'CERAH BERDEBU',
  threat: 'SEDANG',
  accent: '#e9a04a',
  envLabel: 'SENJA',
  desc: 'Gang-gang sempit Kampung Sukamaju membelok di antara rumah warga, halaman berpagar, dan musala berkubah. Warga sudah mengungsi; warung, jemuran, dan kendaraan tua masih menyisakan banyak sudut mati.',
  intel: [
    'Jalan utama membelok dari gerbang selatan ke utara — jangan berhenti di garis lurus.',
    'Gang Cempaka, Melati, Mawar, dan Kenanga menghubungkan halaman belakang; musala dan beringin menjadi penanda tengah.',
    'Halaman musala di barat dan simpang Kenanga di timur adalah ruang terbuka utama; saat senja, bayangan atap menutupi gang sempit.',
  ],
};

export function build(b) {
  b.setBounds(-45.5, 45.5, -45.5, 45.5);
  b.setEnv({
    skyTop: 0x38557c,
    skyHorizon: 0xf0b276,
    skyGround: 0x6f5f4c,
    sunDir: [0.46, 0.36, 0.81],
    sunColor: 0xffb46a,
    sunIntensity: 3.8,
    hemiSky: 0x9fb7dc,
    hemiGround: 0x7c664d,
    hemiIntensity: 0.56,
    fogColor: 0xdfae82,
    fogDensity: 0.0125,
    exposure: 1.03,
    cloudiness: 0.34,
    cloudColor: 0xffd7ac,
  });

  /* ================================================================ */
  /*  TANAH, JALAN MEMBELOK, DAN GANG                                   */
  /* ================================================================ */
  b.ground(220, 220, 'dirt', 0, 0, 0);
  // bidang rumput/tanah besar sebagai kanvas; nanti ditimpa halaman & jalan
  b.plane(102, 102, 'grass', 0, 0, 0.004);

  // Jalan utama: S-curve dari gerbang selatan ke gerbang utara.
  const ROAD = [
    [0.4, 46], [0.4, 37], [0.8, 31], [2.2, 24], [2.4, 18], [-0.4, 9], [-1.4, 2],
    [0.2, -5], [1.8, -13], [2.6, -21], [1.2, -30], [0.5, -37], [0.4, -46],
  ];
  const segAngle = (x1, z1, x2, z2) => Math.atan2(-(z2 - z1), x2 - x1);
  for (let i = 0; i < ROAD.length - 1; i++) {
    const [x1, z1] = ROAD[i], [x2, z2] = ROAD[i + 1];
    groundStrip(b, x1, z1, x2, z2, 9.0, 'gravel', { y: 0.012 });        // bahu kerikil
    groundStrip(b, x1, z1, x2, z2, 6.2, 'asphalt', { y: 0.024 });       // aspal
  }
  // marka putus-putus aus (terutama di pendekatan luar)
  const dash = (x1, z1, x2, z2, mat = 'lineWhite') => {
    const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz);
    const ux = dx / len, uz = dz / len, ry = segAngle(x1, z1, x2, z2);
    for (let t = 2.0; t < len - 1.2; t += 3.6) {
      b.plane(1.45, 0.13, mat, x1 + ux * t, z1 + uz * t, 0.034, { rotY: ry });
    }
  };
  dash(0.4, 45, 0.4, 37); dash(0.4, 37, 0.8, 31);
  dash(0.8, 31, 2.2, 24); dash(2.2, 24, 2.4, 18);
  dash(-0.4, 9, -1.4, 2); dash(-1.4, 2, 0.2, -5);
  dash(0.2, -5, 1.8, -13); dash(1.8, -13, 2.6, -21);
  dash(1.2, -30, 0.5, -37); dash(0.5, -37, 0.4, -46);

  // Gang-gang: poliline membelok, lebar & material berbeda.
  const lane = (pts, width, mat, shoulder = 'dirt') => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, z1] = pts[i], [x2, z2] = pts[i + 1];
      groundStrip(b, x1, z1, x2, z2, width + 0.9, shoulder, { y: 0.026 });
      groundStrip(b, x1, z1, x2, z2, width, mat, { y: 0.033 });
    }
  };
  const GANG_A = [[-2.4, 13.6], [-7.0, 15.2], [-13.0, 16.8], [-18.0, 20.5], [-21.5, 25.0]];
  const GANG_B = [[3.2, 17.2], [8.0, 17.4], [14.0, 18.6], [19.0, 22.8], [22.8, 27.6]];
  const GANG_C = [[-2.6, -8.2], [-6.5, -9.8], [-12.8, -13.4], [-17.0, -18.0], [-19.2, -22.0]];
  const GANG_D = [[5.0, -17.8], [8.0, -16.8], [14.0, -19.2], [19.5, -24.0], [23.5, -28.5]];
  const GANG_E = [[-4.2, 4.2], [-5.0, 3.6], [-8.3, 3.2]];
  const GANG_F = [[14.0, 18.6], [15.2, 12.0], [13.8, 6.0], [14.8, 0.0], [15.4, -6.0], [15.2, -12.0], [14.0, -19.2]];
  const GANG_G = [[-14.2, 17.0], [-18.0, 12.5], [-19.0, 7.5], [-18.6, 2.0], [-17.5, -3.5], [-15.8, -8.5], [-13.2, -13.0]];
  lane(GANG_A, 2.8, 'concreteGround');
  lane(GANG_B, 2.8, 'dirt', 'gravel');
  lane(GANG_C, 2.6, 'dirt', 'gravel');
  lane(GANG_D, 2.7, 'concreteGround');
  lane(GANG_E, 2.9, 'concreteGround');
  lane(GANG_F, 2.4, 'concreteGround');
  lane(GANG_G, 2.3, 'dirt', 'gravel');

  // halaman tanah & tambalan beton di depan rumah-rumah
  for (const [x, z, w, d, mat] of [
    [-14.8, 30.6, 7.6, 5.8, 'dirt'], [-7.0, 29.2, 5.0, 6.0, 'concreteGround'],
    [-19.0, 34.2, 7.5, 5.0, 'dirt'], [9.0, 34.6, 5.4, 6.4, 'dirt'],
    [17.4, 33.6, 6.4, 7.2, 'dirt'], [23.4, 20.0, 6.6, 6.8, 'dirt'],
    [-28.0, 34.2, 8.0, 7.0, 'dirt'], [-24.0, 22.0, 6.0, 5.6, 'dirt'],
    [29.0, 19.0, 5.0, 6.0, 'dirt'], [10.4, -19.6, 6.0, 5.0, 'gravel'],
    [21.0, 19.8, 6.2, 5.6, 'gravel'], [-15.2, 7.0, 8.2, 6.6, 'dirt'],
    [13.2, -4.2, 2.4, 6.0, 'dirt'], [-32.4, 14.0, 6.0, 5.0, 'dirt'],
  ]) b.plane(w, d, mat, x, z, 0.021);

  /* ---------------- batas perimeter ---------------- */
  const wallH = 2.9;
  b.box(0.5, wallH, 91.6, 'concrete', -45.75, 0, 0, { tag: 'boundary' });
  b.box(0.5, wallH, 91.6, 'concrete', 45.75, 0, 0, { tag: 'boundary' });
  b.box(91.6, wallH, 0.5, 'concrete', 0, -45.75, 0, { tag: 'boundary' });
  b.box(91.6, wallH, 0.5, 'concrete', 0, 45.75, 0, { tag: 'boundary' });
  // pilar & batako atas pagar keliling, tidak seragam
  for (let i = -42; i <= 42; i += 6) {
    for (const s of [-1, 1]) {
      b.deco(0.62, 0.32, 0.62, 'concreteDark', s * 45.55, i, 0, {});
      b.deco(0.62, 0.32, 0.62, 'concreteDark', i, s * 45.55, 0, {});
      if ((i / 6) % 2 === 0) b.deco(0.34, 0.6, 0.26, 'brickDark', s * 45.42, i + 1.1, 0.2, {});
    }
  }

  /* ================================================================ */
  /*  GERBANG & LANDMARK                                                */
  /* ================================================================ */
  const gapura = (cx, cz, ry, text, seed, north = false) => {
    const A = anchor(cx, cz, ry);
    for (const s of [-1, 1]) {
      const [px, pz] = A.at(s * 4.35, 0);
      b.box(0.46, 5.15, 0.46, 'concrete', px, pz, 0, { rotY: ry, tag: 'pole' });
      b.deco(0.68, 0.4, 0.68, 'concreteDark', px, pz, 5.15, { rotY: ry });
      b.deco(0.5, 0.26, 0.5, 'brickDark', px, pz, 0.78, { rotY: ry });
    }
    const [bx, bz] = A.at(0, 0);
    b.deco(9.45, 0.25, 0.36, 'woodDark', bx, bz, 4.9, { rotY: ry });
    b.deco(9.2, 0.1, 0.52, 'corrugatedRust', bx, bz, 5.16, { rotY: ry, rx: 0.1 });
    const [sx, sz] = A.at(0, 0.26);
    b.sign(text, {
      x: sx, y: 4.12, z: sz, w: 6.8, h: 1.22, rotY: ry, bg: '#16311f', fg: '#f0e6c8',
      fg2: '#d9b36a', accent: '#c9392e', seed, distress: 0.45,
    });
  };
  // gerbang selatan: jalan lurus menjelang gerbang, sedikit miring
  gapura(0.64, 32.8, segAngle(0.4, 37, 0.8, 31) - PI / 2, 'KAMPUNG SUKAMAJU\nRW 04 — DESA SIAGA', 41);
  // gerbang utara: wajah menghadap utara
  gapura(0.9, -32.8, segAngle(1.2, -30, 0.5, -37) + PI / 2, 'RW 09\nDESA SIAGA — KAMPUNG SUKAMAJU', 43);

  // Mushala Al-Ikhlas: landmark kubah hijau + menara, menghadap gang/halaman timur.
  mushola(b, -11.6, 1.8, {
    rotY: PI / 2, w: 7.0, d: 6.2, h: 3.1, sign: 'MUSALA AL-IKHLAS', seed: 17, minaretH: 8.2,
  });

  // Beringin tua di halaman barat + balai warga sederhana (tenda terpal).
  tree(b, -22.6, 8.6, { s: 1.4, seed: 71 });
  // akar/ban kursi melingkar di bawah beringin
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * TAU + 0.4;
    b.cyl(0.055, 0.075, 2.2, 'woodDark', -22.6 + Math.cos(a) * 0.92, 8.6 + Math.sin(a) * 0.92, 0, { seg: 5 });
    b.deco(0.52, 0.09, 0.42, 'woodPale', -22.6 + Math.cos(a) * 1.28, 8.6 + Math.sin(a) * 1.28, 0.42, { rotY: -a });
  }
  tarpCanopy(b, -15.3, 11.8, 2.9, 2.2, { mat: 'tarpBlue', h: 2.55, rotY: 0.14 });
  b.box(2.0, 0.86, 0.52, 'woodDark', -15.4, 11.2, 0.04, { rotY: PI / 2, tag: 'cover' });
  crateStack(b, -16.9, 12.6, { rotY: 0.2, s: 0.78 });
  barrel(b, -14.0, 12.9, { mat: 'paintGreen' });
  b.flag(-20.4, 13.4, 0, { h: 5.2, s: 0.86, rotY: 0.2 });

  // halaman depan musala: bangku, pot, papan pengumuman
  b.box(1.7, 0.42, 0.46, 'woodPale', -8.0, 6.6, 0.04, { rotY: 0.02, tag: 'cover' });
  b.deco(0.75, 1.15, 0.1, 'woodDark', -7.9, 6.05, 1.2, { rotY: 0.04 });
  b.sign('PENGUMUMAN RW 04\nKERJA BAKTI — MINGGU 06.00', { x: -7.86, y: 1.82, z: 6.0, w: 0.82, h: 0.95, rotY: 0.04, bg: '#e7dfca', fg: '#2a2d24', seed: 52, border: 'rgba(40,44,34,0.55)' });

  // warung di tepi jalan & dekat halaman
  warung(b, -6.3, 7.6, { rotY: PI / 2, sign: 'WARUNG CEMPAKA', tarp: 'tarpOrange', seed: 11, signBg: '#e6ddc4', signFg: '#3a2416' });
  warung(b, 4.4, 9.4, { rotY: -PI / 2, sign: 'KOPI & ROKOK', tarp: 'tarpBlue', seed: 12, signBg: '#173a2a', signFg: '#efe6cf' });

  /* ================================================================ */
  /*  RUMAH WARGA — mengelompok, tidak seragam, mengikuti gang/halaman   */
  /* ================================================================ */
  const HOUSES = [
    // —— barat daya: dari halaman barat ke sisi selatan ——
    [-11.6, 33.8, PI / 2 - 0.06, 6.2, 5.0, 2.9, 'plasterWhite', 'roofTileDark'],
    [-19.2, 38.0, PI / 2 - 0.04, 6.2, 5.0, 3.0, 'plasterGreen', 'corrugated'],
    [-22.5, 30.5, PI / 2 + 0.06, 6.6, 5.2, 3.05, 'plasterPink', 'roofTile'],
    [-27.0, 39.0, PI / 2 + 0.05, 5.8, 4.8, 2.8, 'plaster', 'corrugatedRust'],
    [-14.0, 23.5, PI + 0.07, 6.2, 5.0, 3.0, 'plasterYellow', 'roofTile'],
    [-7.2, 25.8, PI / 2 + 0.04, 5.8, 4.8, 2.9, 'plasterBlue', 'roofTileDark'],
    // —— sabuk barat ——
    [-29.5, 20.0, PI / 2 - 0.07, 6.0, 5.0, 2.9, 'plasterGreen', 'roofTileDark'],
    [-32.3, 29.5, PI / 2 + 0.1, 6.2, 5.0, 3.0, 'plasterYellow', 'corrugated'],
    [-31.5, 8.5, PI / 2 - 0.04, 6.0, 4.8, 2.9, 'plasterPink', 'roofTile'],
    [-32.0, -3.0, PI / 2 + 0.07, 6.4, 5.0, 3.0, 'plasterWhite', 'corrugatedRust'],
    [-30.5, -15.0, PI / 2 - 0.06, 6.0, 4.8, 2.85, 'plasterYellow', 'roofTileDark'],
    [-30.0, -29.0, PI / 2 + 0.05, 6.2, 5.0, 2.95, 'plasterGreen', 'corrugated'],
    [-21.8, -38.0, PI / 2 - 0.05, 6.0, 5.0, 2.9, 'plasterBlue', 'roofTile'],
    [-24.0, -20.0, PI / 2 + 0.08, 6.0, 5.0, 3.0, 'plaster', 'roofTileDark'],
    // —— barat laut: menghadap Gang Mawar ——
    [-7.2, -15.0, PI + 0.06, 6.0, 5.0, 2.9, 'plasterYellow', 'corrugated'],
    [-13.4, -19.2, -0.06, 6.0, 5.0, 2.95, 'plasterWhite', 'roofTile'],
    [-16.7, -26.2, 0.04, 6.2, 5.2, 3.0, 'plasterBlue', 'roofTile'],
    [-24.0, -31.0, PI / 2 - 0.05, 6.0, 5.0, 2.9, 'plasterGreen', 'corrugatedRust'],
    // —— blok barat tengah ——
    [-24.8, 12.5, PI / 2 - 0.04, 6.2, 5.2, 3.0, 'plasterWhite', 'roofTile'],
    [-24.0, 2.5, PI / 2 + 0.08, 6.4, 5.0, 3.05, 'plasterYellow', 'corrugated'],
    [-23.5, -7.5, PI / 2 - 0.07, 6.0, 5.2, 2.95, 'plasterBlue', 'roofTileDark'],
    // —— timur laut: sekitar Gang Kenanga & Gang Mawar timur ——
    [8.2, -11.8, -PI / 2 + 0.06, 5.8, 5.0, 2.9, 'plasterYellow', 'roofTile'],
    [9.0, -25.5, 0.04, 6.2, 5.2, 3.0, 'plasterGreen', 'roofTile'],
    [15.2, -27.0, -0.06, 6.0, 5.0, 2.9, 'plasterBlue', 'corrugated'],
    [22.6, -33.0, 0.07, 6.0, 4.8, 2.85, 'plaster', 'roofTileDark'],
    // —— timur jalan utama: deret tersendat, bukan baris rapi ——
    [7.9, -3.8, -PI / 2 - 0.05, 6.0, 5.0, 2.95, 'plasterWhite', 'roofTile'],
    [8.8, 4.6, -PI / 2 + 0.06, 6.2, 5.0, 3.0, 'plasterBlue', 'corrugatedRust'],
    [9.6, 12.0, -PI / 2 - 0.07, 5.8, 5.0, 2.9, 'plasterPink', 'roofTileDark'],
    // —— blok dalam timur, menghadap Gang Kenanga ——
    [20.0, 9.0, -PI / 2 + 0.05, 6.2, 5.0, 3.0, 'plasterYellow', 'roofTile'],
    [21.0, 1.0, -PI / 2 - 0.06, 6.0, 5.0, 2.9, 'plasterGreen', 'corrugated'],
    [21.2, -8.0, -PI / 2 + 0.07, 6.2, 4.8, 2.95, 'plaster', 'roofTileDark'],
    [20.2, -16.4, -PI / 2 - 0.04, 6.0, 5.0, 3.0, 'plasterBlue', 'roofTile'],
    // —— sabuk timur ——
    [29.0, 12.5, -PI / 2 + 0.04, 6.4, 5.0, 3.0, 'plasterPink', 'corrugatedRust'],
    [30.5, 2.0, -PI / 2 - 0.05, 6.0, 5.0, 2.95, 'plasterWhite', 'roofTile'],
    [30.0, -9.0, -PI / 2 + 0.06, 6.2, 4.8, 2.9, 'plasterYellow', 'corrugated'],
    [29.5, -21.0, -PI / 2 - 0.05, 6.0, 5.0, 3.0, 'plasterGreen', 'roofTileDark'],
    [30.5, -33.5, -PI / 2 + 0.04, 6.2, 5.0, 2.95, 'plasterPink', 'corrugatedRust'],
    // —— sudut tenggara & pendekatan selatan ——
    [9.6, 30.8, -PI / 2 + 0.04, 6.0, 5.0, 2.9, 'plasterYellow', 'roofTileDark'],
    [17.8, 27.6, PI - 0.05, 6.0, 5.0, 2.95, 'plasterBlue', 'roofTile'],
    [12.8, 37.6, -PI / 2 - 0.04, 6.0, 5.0, 3.0, 'plasterGreen', 'roofTile'],
    [20.0, 39.0, -PI / 2 + 0.03, 6.0, 5.0, 2.9, 'plasterWhite', 'corrugated'],
    [28.5, 36.5, -PI / 2 - 0.04, 6.0, 5.0, 2.95, 'plaster', 'corrugatedRust'],
    // —— sudut timur laut & pendekatan utara ——
    [14.8, -38.6, -PI / 2 + 0.05, 6.0, 5.0, 2.9, 'plasterYellow', 'roofTile'],
    [26.0, -40.0, -PI / 2 - 0.04, 5.8, 4.8, 2.85, 'plasterBlue', 'corrugated'],
  ];
  const DOORS = ['woodRed', 'woodDark', 'woodDark', 'woodRed'];
  const AWN = ['corrugatedRust', 'corrugated', 'corrugatedRust'];
  HOUSES.forEach(([x, z, rot, w, d, h, wall, roof], i) => {
    house(b, x, z, {
      w, d, h, rotY: rot, wall, roof,
      doorOff: ((i % 3) - 1) * 0.78 + (i % 2 ? 0.1 : -0.08),
      windows: [1.0 + (i % 3) * 0.16],
      door: DOORS[i % DOORS.length],
      awning: AWN[i % AWN.length],
      rise: 1.18 + (i % 3) * 0.14,
      litSeed: i + 1,
    });
  });

  /* ================================================================ */
  /*  BATAS PEKARANGAN, PAGAR, DAN GERBANG HALAMAN                      */
  /* ================================================================ */
  // pagar bata rendah antar-pekarangan barat (dengan celah gerbang)
  wallSeg(b, -26.8, 7.4, -24.8, 7.4, { h: 1.25, mat: 'brickDark', postStep: 2.0, postH: 1.52 });
  wallSeg(b, -23.6, 7.4, -22.6, 7.4, { h: 1.25, mat: 'brickDark', postH: 1.52 });
  // pekarangan antara H7/H8
  wallSeg(b, -32.2, 24.6, -28.4, 24.6, { h: 1.35, mat: 'brick' });
  // pagar bambu di sela rumah selatan (bukan tembok tinggi)
  wallSeg(b, -15.4, 35.2, -15.4, 37.3, { h: 1.55, mat: 'bamboo', t: 0.08, base: 0.06, cap: false, postStep: 1.8, postH: 1.78, postMat: 'woodDark', postW: 0.12 });
  wallSeg(b, 16.4, 36.5, 16.4, 40.0, { h: 1.55, mat: 'bamboo', t: 0.08, base: 0.06, cap: false, postStep: 1.9, postH: 1.78, postMat: 'woodDark', postW: 0.12 });
  // pekarangan blok timur (celah sempit antar rumah)
  wallSeg(b, 18.9, 5.0, 20.7, 5.0, { h: 1.2, mat: 'brickDark' });
  wallSeg(b, 22.0, 5.0, 23.2, 5.0, { h: 1.2, mat: 'brickDark', postH: 1.48 });
  wallSeg(b, 18.9, -3.4, 20.5, -3.4, { h: 1.2, mat: 'brickDark' });
  wallSeg(b, 22.0, -3.4, 23.3, -3.4, { h: 1.2, mat: 'brickDark', postH: 1.48 });
  // pagar seng di halaman bengkel kecil sebelah H3
  wallSeg(b, -29.0, 35.2, -25.4, 35.2, { h: 1.7, mat: 'corrugatedRust', t: 0.09, base: 0.08, cap: false, postStep: 2.2, postMat: 'woodDark', postW: 0.14 });

  /* ================================================================ */
  /*  KENDARAAN, PERLINDUNGAN, DAN BARANG WARGA                         */
  /* ================================================================ */
  // gerbang selatan
  pickup(b, -4.8, 36.6, { rotY: PI / 2 + 0.12, color: 'paintTeal' });
  sandbags(b, 3.4, 35.4, { w: 2.2, rotY: PI / 2 });
  crateStack(b, 4.4, 38.4, { rotY: 0.2, s: 0.85 });
  barrel(b, 4.9, 39.7, { mat: 'paintOrange' });
  barrel(b, -5.8, 38.3, { mat: 'paintGreen' });
  crate(b, -4.4, 32.4, { rotY: 0.18, s: 0.88 });
  // gerbang utara
  pickup(b, 5.0, -36.2, { rotY: PI / 2 - 0.1, color: 'paintRed' });
  crateStack(b, -3.9, -36.2, { rotY: -0.15, s: 0.82, three: true });
  sandbags(b, -3.6, -38.8, { w: 2.2, rotY: PI / 2 });
  barrel(b, -4.6, -40.1, { mat: 'paintGreen' });
  barrel(b, 4.4, -40.2, { mat: 'paintBlue' });
  crate(b, -3.3, -33.4, { rotY: 0.1, s: 0.8 });

  // angkot terparkir di bahu jalan barat, dekat belokan
  angkot(b, -4.0, 18.2, { rotY: PI / 2 + 0.08, color: 'paintBlue' });
  sandbags(b, 6.0, 19.8, { w: 2.4, rotY: 0.2 });
  crateStack(b, 6.8, 21.2, { rotY: 0.2, s: 0.82 });
  barrel(b, 0.6, 14.6, { mat: 'paintRed' });
  barrier(b, 3.6, 23.8, { rotY: 0.25, mat: 'concrete' });
  crate(b, -2.8, 7.0, { rotY: 0.15, s: 0.82 });
  crate(b, -2.6, 6.0, { rotY: -0.2, s: 0.66, y: 0 });

  // halaman musala / situs A
  crateStack(b, -21.4, 11.6, { rotY: 0.22, s: 0.84 });
  sandbags(b, -16.4, 8.6, { w: 2.2, rotY: PI / 2 });
  barrel(b, -20.9, 6.2, { mat: 'metalOlive' });
  barrel(b, -15.7, 6.4, { mat: 'paintBlue' });
  crate(b, -17.0, 13.3, { rotY: -0.14, s: 0.8 });

  // simpang Kenanga / situs B
  crateStack(b, 10.4, -19.7, { rotY: 0.2, s: 0.86 });
  barrel(b, 13.8, -20.4, { mat: 'paintRed' });
  sandbags(b, 9.6, -18.9, { w: 2.2, rotY: PI / 2 });
  crate(b, 14.6, -16.7, { rotY: -0.18, s: 0.82 });
  barrel(b, 10.9, -15.1, { mat: 'paintYellow' });

  // lorong & halaman lain
  crateStack(b, -9.0, -11.4, { rotY: 0.16, s: 0.8 });
  barrel(b, -10.1, -12.0, { mat: 'paintGreen' });
  crate(b, -14.5, -15.6, { rotY: -0.12, s: 0.8 });
  sandbags(b, -6.0, -12.2, { w: 2.0, rotY: PI / 2 });
  crateStack(b, 21.8, 24.8, { rotY: -0.18, s: 0.82 });
  barrel(b, 23.0, 25.6, { mat: 'paintOrange' });
  crateStack(b, 5.6, 12.8, { rotY: 0.2, s: 0.78 });
  barrel(b, 4.6, 13.5, { mat: 'paintRed' });
  crateStack(b, 16.4, 4.8, { rotY: -0.16, s: 0.8 });
  barrel(b, 16.8, 9.2, { mat: 'paintBlue' });
  crateStack(b, 16.2, -8.6, { rotY: 0.18, s: 0.82 });
  barrel(b, 16.0, -10.2, { mat: 'paintGreen' });
  barrel(b, 26.0, 21.0, { mat: 'paintRed' });
  crateStack(b, 26.2, 19.6, { rotY: 0.15, s: 0.86, three: true });

  // motor parkir tidak sejajar
  motorbike(b, 5.2, 14.0, { rotY: 0.3, color: 'paintOrange' });
  motorbike(b, -4.2, 29.6, { rotY: 1.4, color: 'paintRed', col: false });
  motorbike(b, 16.4, 15.9, { rotY: 0.12, color: 'paintBlue', col: false });
  motorbike(b, 21.2, 17.6, { rotY: 0.25, color: 'paintGreen' });
  motorbike(b, -23.2, 23.3, { rotY: 1.2, color: 'paintOrange', col: false });
  motorbike(b, 12.6, -26.0, { rotY: 0.14, color: 'paintBlue', col: false });

  // jemuran di halaman
  clothesline(b, -15.0, 28.2, { rotY: 0.22, len: 2.7, seed: 301 });
  clothesline(b, -22.8, 23.7, { rotY: 0.6, len: 2.5, seed: 302 });
  clothesline(b, 23.2, 24.2, { rotY: -0.32, len: 2.5, seed: 303 });
  clothesline(b, -32.2, 13.4, { rotY: 0.15, len: 2.2, seed: 304 });
  clothesline(b, 13.2, -4.3, { rotY: 1.35, len: 2.3, seed: 305 });
  clothesline(b, 31.8, 17.8, { rotY: 0.2, len: 2.2, seed: 306 });

  // genangan air & bekas hujan di jalan dan gang
  puddle(b, 1.2, 34.5, 2.0, 1.25, { rotY: 0.2 });
  puddle(b, 1.9, 25.4, 1.7, 0.95, { rotY: -0.3 });
  puddle(b, 1.1, 12.2, 1.5, 0.8, { rotY: 0.15 });
  puddle(b, -1.4, 3.3, 1.9, 1.1, { rotY: 0.1 });
  puddle(b, 0.8, -9.8, 1.6, 0.9, { rotY: -0.2 });
  puddle(b, 2.2, -17.2, 2.0, 1.1, { rotY: 0.2 });
  puddle(b, 1.7, -28.2, 1.8, 1.0, { rotY: -0.12 });
  puddle(b, 0.8, -36.4, 1.6, 0.9, { rotY: 0.2 });
  puddle(b, -10.6, 15.6, 1.5, 0.85, { rotY: 0.28 });
  puddle(b, -9.2, -9.9, 1.3, 0.75, { rotY: 0.12 });
  puddle(b, 12.6, -17.4, 1.7, 1.1, { rotY: 0.16 });
  puddle(b, 14.0, 7.2, 1.1, 0.65, { rotY: 0.2 });

  /* ================================================================ */
  /*  VEGETASI                                                         */
  /* ================================================================ */
  // pohon & rumpun pisang di halaman dan sela rumah
  tree(b, -14.4, 28.9, { s: 0.92, seed: 73 });
  tree(b, 13.5, 33.0, { s: 0.86, seed: 75 });
  tree(b, 25.2, 33.6, { s: 0.9, seed: 77 });
  tree(b, 7.2, 22.2, { s: 0.88, seed: 79 });
  tree(b, 24.8, -12.0, { s: 0.9, seed: 81 });
  tree(b, -20.9, -27.0, { s: 0.9, seed: 83 });
  palm(b, -24.3, 18.8, { s: 0.95, h: 6.3, lean: -0.04 });
  palm(b, 25.6, 7.4, { s: 0.9, h: 5.9, lean: 0.05 });
  palm(b, 7.0, -22.2, { s: 0.95, h: 6.2, lean: -0.03 });
  palm(b, 34.5, 22.5, { s: 0.9, h: 5.8, lean: 0.05 });
  palm(b, -35.0, -5.0, { s: 0.92, h: 6.0, lean: -0.04 });
  banana(b, -25.8, 25.5, { s: 1.0, seed: 91 });
  banana(b, 25.0, 24.4, { s: 0.95, seed: 93 });
  banana(b, 12.8, -20.8, { s: 0.95, seed: 95 });
  banana(b, -16.4, -29.8, { s: 0.95, seed: 97 });
  banana(b, -31.0, 15.0, { s: 0.9, seed: 99 });
  banana(b, 31.8, -13.2, { s: 0.9, seed: 101 });
  banana(b, -7.8, -21.6, { s: 1.0, seed: 103 });
  banana(b, -29.7, 42.0, { s: 0.95, seed: 105 });
  banana(b, 6.4, 42.4, { s: 0.9, seed: 107 });
  // bambu di sudut & tepi
  bambooClump(b, -34.5, 35.5, { s: 0.9, seed: 201, col: true });
  bambooClump(b, 35.0, 29.5, { s: 0.88, seed: 203, col: true });
  bambooClump(b, -35.0, -24.0, { s: 0.86, seed: 205, col: true });
  bambooClump(b, 35.0, -38.0, { s: 0.9, seed: 207, col: true });
  bambooClump(b, -35.5, 2.5, { s: 0.85, seed: 209, col: true });
  bambooClump(b, 34.2, 20.0, { s: 0.82, seed: 211, col: true });
  bambooClump(b, -13.6, 43.4, { s: 0.9, seed: 213, col: true });
  bambooClump(b, 13.0, 43.4, { s: 0.86, seed: 215, col: true });
  bambooClump(b, -13.0, -43.4, { s: 0.86, seed: 217, col: true });
  bambooClump(b, 14.0, -43.4, { s: 0.9, seed: 219, col: true });
  // rumput liar di pinggir jalan, halaman, dan pematang pekarangan
  for (const [gx, gz, gw, gd, gc] of [
    [-19.6, 8.4, 5.0, 3.0, 22], [-15.8, 12.4, 3.6, 3.4, 18], [-5.2, 5.4, 2.2, 4.0, 14],
    [-4.2, 17.0, 2.2, 4.0, 14], [5.4, 20.6, 2.4, 4.0, 14], [-4.8, 29.8, 2.0, 3.2, 12],
    [-15.0, 27.4, 3.0, 2.2, 12], [13.6, 32.2, 2.2, 3.2, 14], [23.6, 20.2, 2.8, 3.2, 12],
    [-30.8, 13.8, 4.2, 2.2, 14], [19.2, 14.4, 4.0, 2.6, 14], [10.8, -19.6, 3.0, 2.4, 12],
    [-17.2, -6.4, 2.2, 4.6, 12], [8.6, -20.6, 4.0, 2.0, 12], [25.2, 28.4, 3.6, 3.6, 12],
    [5.4, -30.4, 1.6, 3.6, 10], [5.6, 40.0, 1.8, 2.0, 10], [-33.4, 19.0, 3.2, 4.0, 12],
  ]) grassTufts(b, gx, gz, gw, gd, gc, { seed: Math.round(gx * 7 + gz * 13 + 500) });

  /* ================================================================ */
  /*  UTILITAS: TIANG LISTRIK BERKABEL & LAMPU JALAN                    */
  /* ================================================================ */
  const POLES = [
    [4.6, 41.0], [-3.5, 34.4], [5.0, 29.5], [-2.2, 24.0], [6.0, 19.6], [-4.5, 11.0],
    [2.8, 2.0], [-4.8, -5.2], [4.6, -16.2], [-2.6, -26.5], [5.2, -32.8], [4.7, -41.2],
  ];
  const wire = (x1, z1, x2, z2, y) => {
    const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz);
    const ry = segAngle(x1, z1, x2, z2);
    b.deco(len, 0.022, 0.022, 'black', (x1 + x2) / 2, (z1 + z2) / 2, y, { rotY: ry });
    b.deco(len * 0.96, 0.018, 0.018, 'black', (x1 + x2) / 2, (z1 + z2) / 2 + 0.16, y - 0.55, { rotY: ry });
  };
  for (let i = 0; i < POLES.length; i++) {
    const [x, z] = POLES[i];
    const prev = POLES[Math.max(0, i - 1)], next = POLES[Math.min(POLES.length - 1, i + 1)];
    const ry = segAngle(prev[0], prev[1], next[0], next[1]);
    powerPole(b, x, z, { rotY: ry, h: 7.4 });
  }
  for (let i = 0; i < POLES.length - 1; i++) wire(POLES[i][0], POLES[i][1], POLES[i + 1][0], POLES[i + 1][1], 6.62);

  for (const [x, z, ry] of [
    [-4.3, 31.4, 0], [5.2, 34.2, PI], [-4.6, 21.8, 0], [8.2, 21.0, PI],
    [-4.4, 9.8, 0], [5.0, 7.2, PI], [-21.4, 19.6, PI / 2], [-15.1, 14.2, 0.2],
    [12.8, 20.6, -PI / 2], [23.4, 23.2, PI], [5.2, -29.0, PI], [-4.0, -34.6, 0],
  ]) streetLamp(b, x, z, { rotY: ry, h: 5.7, lit: 'lampWarm' });

  /* ================================================================ */
  /*  OBJEKTIF MODE & TITIK PANAS                                       */
  /* ================================================================ */
  // situs bom: halaman musala (barat) dan simpang Kenanga (timur)
  b.objective('bomb', -18.8, 9.6, 'A');
  b.objective('bomb', 12.2, -18.0, 'B');
  // zona rebutan: halaman musala, pusat Desa, dan simpang Kenanga timur
  b.objective('zones', -18.8, 9.6, 'A');
  b.objective('zones', -1.0, 1.2, 'B');
  b.objective('zones', 18.6, 18.6, 'C');

  /* ---------------- spawn & hotspot ---------------- */
  for (const [sx, sz] of [[-2.6, 41.0], [-1.0, 41.5], [0.8, 41.5], [2.6, 41.0], [-2.0, 39.2], [0, 39.4], [2.0, 39.2]]) b.addSpawn('garuda', sx, sz);
  for (const [sx, sz] of [[-2.6, -41.0], [-1.0, -41.5], [0.8, -41.5], [2.6, -41.0], [-2.0, -39.2], [0, -39.4], [2.0, -39.2]]) b.addSpawn('naga', sx, sz);

  for (const [hx, hz, hr] of [
    // sumbu jalan
    [0.0, 39.0, 4], [0.0, -39.0, 4], [0.8, 30.4, 4], [0.9, -30.4, 4],
    [1.8, 22.0, 4], [0.8, 17.2, 4], [-0.8, 8.6, 5], [-1.2, 1.2, 5], [0.8, -7.8, 4],
    [1.8, -15.4, 4], [2.4, -23.0, 4], [1.2, -30.0, 4],
    // Gang Cempaka (barat daya)
    [-8.0, 15.4, 4], [-14.0, 17.0, 4], [-18.4, 21.0, 4], [-21.0, 25.0, 4],
    // halaman musala & beringin (situs A)
    [-18.8, 9.6, 5], [-21.2, 16.6, 4], [-14.8, 9.6, 4], [-7.0, 2.8, 4],
    // warung & tengah
    [-7.4, 5.8, 4], [4.6, 7.6, 5], [-3.2, 12.2, 4],
    // Gang Melati (tenggara)
    [8.0, 17.4, 4], [14.2, 18.8, 4], [19.0, 22.8, 4], [22.6, 27.4, 4],
    // Gang Kenanga (timur, utara-selatan)
    [13.4, 13.6, 4], [15.0, 6.2, 4], [14.8, 0.0, 4], [15.2, -6.0, 4], [15.0, -12.0, 4],
    // simpang Kenanga (situs B) & Gang Mawar timur
    [12.2, -18.0, 5], [8.2, -16.8, 4], [5.8, -18.8, 4], [19.4, -24.0, 4], [23.2, -28.4, 4],
    // Gang Mawar (barat laut)
    [-7.2, -10.2, 4], [-12.6, -13.2, 4], [-17.0, -18.0, 4], [-19.2, -22.0, 4],
    // Gang Melati timur & halaman timur
    [20.6, 16.4, 4], [25.8, 20.4, 4], [25.6, 33.4, 4], [15.4, 31.2, 4],
    // Gang Mawar barat & halaman barat
    [-19.0, 7.4, 4], [-17.6, -2.0, 4], [-15.8, -8.4, 4], [-27.6, 29.0, 4],
  ]) b.hotspot(hx, hz, hr);
}

export default { meta, build };
