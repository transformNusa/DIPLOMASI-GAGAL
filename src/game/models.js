// models.js — tentara dan viewmodel senjata DIPLOMASI GAGAL.
// Seluruh model dirakit dari primitif (rounded box, kapsul, silinder, bola) lalu digabung
// per material. Tidak ada file model/tekstur eksternal.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { getKit } from '../world/kit.js';

const _m4 = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _v = new THREE.Vector3();
const _s = new THREE.Vector3(1, 1, 1);
const _A = new THREE.Vector3(), _B = new THREE.Vector3(), _dir = new THREE.Vector3(), _mid = new THREE.Vector3();
const _Y = new THREE.Vector3(0, 1, 0);
const TAU = Math.PI * 2;

/* ================================================================== */
/*  UTILITAS GEOMETRI                                                  */
/* ================================================================== */

function partGeo(geo) { return geo.index ? geo.toNonIndexed() : geo; }

function rounded(w, h, d, r = 0.02, seg = 1) {
  return new RoundedBoxGeometry(w, h, d, seg, Math.max(0.002, Math.min(r, Math.min(w, h, d) * 0.48)));
}

function colorize(g, color) {
  const c = new THREE.Color(color);
  const n = g.attributes.position.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
}

function bucketAdd(buckets, key, g) {
  let arr = buckets.get(key);
  if (!arr) { arr = []; buckets.set(key, arr); }
  arr.push(g);
}

/** Dorong geometri dengan posisi/rotasi Euler/skala ke ember material. */
function pushGeo(buckets, key, geo, color = null, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  const g = partGeo(geo);
  if (color !== null && color !== undefined) colorize(g, color);
  _e.set(rx, ry, rz, 'YXZ'); _q.setFromEuler(_e);
  _v.set(x, y, z); _s.set(sx, sy, sz);
  _m4.compose(_v, _q, _s);
  g.applyMatrix4(_m4);
  g.clearGroups();
  bucketAdd(buckets, key, g);
}

/** Kapsul di antara dua titik (untuk lengan, betis, jari, pipa). */
function pushLimb(buckets, key, color, a, b, r, radial = 8, cap = 3) {
  _A.set(a[0], a[1], a[2]); _B.set(b[0], b[1], b[2]);
  _dir.copy(_B).sub(_A);
  const len = _dir.length();
  if (len < 0.002) return;
  const g = partGeo(new THREE.CapsuleGeometry(r, Math.max(0.012, len - 2 * r), cap, radial));
  if (color !== null && color !== undefined) colorize(g, color);
  _q.setFromUnitVectors(_Y, _dir.clone().normalize());
  _mid.copy(_A).add(_B).multiplyScalar(0.5);
  _s.set(1, 1, 1);
  _m4.compose(_mid, _q, _s);
  g.applyMatrix4(_m4);
  g.clearGroups();
  bucketAdd(buckets, key, g);
}

/** Petakan UV kotak/rounded box ke koordinat dunia lokal agar tekstur tidak melar. */
function remapUVForTile(geo, tile) {
  const pos = geo.attributes.position, nor = geo.attributes.normal, uv = geo.attributes.uv;
  if (!uv) return;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const nx = Math.abs(nor.getX(i)), ny = Math.abs(nor.getY(i)), nz = Math.abs(nor.getZ(i));
    let u, v;
    if (ny >= nx && ny >= nz) { u = x / tile; v = z / tile; }
    else if (nx >= nz) { u = z / tile; v = y / tile; }
    else { u = x / tile; v = y / tile; }
    uv.setXY(i, u, v);
  }
  uv.needsUpdate = true;
}

/**
 * Gabungkan bucket per material. keepColor = set nama bucket yang memakai vertex color.
 * Bucket tanpa material yang cocok dilewati dengan aman.
 */
function mergeBuckets(buckets, materials, group, opts = {}) {
  const keepColor = new Set(opts.keepColor || []);
  const cast = opts.castShadow !== false;
  const receive = opts.receiveShadow !== false;
  for (const [key, list] of buckets) {
    if (!list.length) continue;
    const material = materials[key];
    if (!material) { for (const g of list) g.dispose(); continue; }
    const wantColor = keepColor.has(key);
    for (const g of list) {
      for (const name of Object.keys(g.attributes)) {
        if (name === 'position' || name === 'normal' || name === 'uv') continue;
        if (wantColor && name === 'color') continue;
        g.deleteAttribute(name);
      }
      if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      if (wantColor && !g.attributes.color) colorize(g, 0xffffff);
    }
    const merged = mergeGeometries(list, false);
    if (merged) {
      const mesh = new THREE.Mesh(merged, material);
      mesh.name = key; mesh.castShadow = cast; mesh.receiveShadow = receive;
      group.add(mesh);
      for (const g of list) g.dispose();
    } else {
      // Fallback aman bila atribut tidak seragam: satu mesh per bagian.
      for (const g of list) {
        const mesh = new THREE.Mesh(g, material);
        mesh.name = key; mesh.castShadow = cast; mesh.receiveShadow = receive;
        group.add(mesh);
      }
    }
  }
  buckets.clear();
}

/* ================================================================== */
/*  TENTARA                                                            */
/* ================================================================== */

const SOLDIER_PALETTES = {
  garuda: {
    clothTint: 0xfffaf0,
    vest: 0x4d4f3d, vestDark: 0x363a2e, pouch: 0x5a5c46, pouchDark: 0x3d4033, pack: 0x44493a, packDark: 0x2f332a,
    webbing: 0x77765d, belt: 0x34352c, strapDark: 0x2a2c25, pad: 0x3b3e31, padHard: 0x50533f,
    dark: 0x1b1d1a, glove: 0x24261f, gloveDark: 0x181a17, boot: 0x3a2b20, sole: 0x171715, rubber: 0x1a1c1a,
    skin: 0xb98764, skinDark: 0x996e50, scarf: 0x454b3d, gaiter: 0x565c48,
    accent: 0x94a35d, red: 0xb43a2e, white: 0xdad4c2, orange: 0xd16f2e,
    metal: 0x8a8d84, buckle: 0x8d8d76, steel: 0x6e7575, radio: 0x2c302a, helmBand: 0x33382b, foam: 0x20221e,
    gun: 0x252a29, gun2: 0x333936, gunPoly: 0x535842, gunSteel: 0x687071, gunWood: 0x6d513c,
    lens: 0x193038, lensEmissive: 0x2e6a62,
  },
  naga: {
    clothTint: 0x8b93a4,
    vest: 0x30343a, vestDark: 0x20242a, pouch: 0x3d4149, pouchDark: 0x282c33, pack: 0x30343b, packDark: 0x1e2228,
    webbing: 0x555a66, belt: 0x24272d, strapDark: 0x1d2025, pad: 0x2a2e35, padHard: 0x3b4049,
    dark: 0x15171b, glove: 0x22252b, gloveDark: 0x15171b, boot: 0x222224, sole: 0x111214, rubber: 0x151618,
    skin: 0xac7e61, skinDark: 0x8e654d, scarf: 0x2e3238, gaiter: 0x393e46,
    accent: 0xa44339, red: 0xaa3d33, white: 0xc9c6bf, orange: 0xc7632e,
    metal: 0x777c84, buckle: 0x72767f, steel: 0x666d76, radio: 0x24272d, helmBand: 0x1d2127, foam: 0x17191c,
    gun: 0x1f2327, gun2: 0x2b3036, gunPoly: 0x363b41, gunSteel: 0x60686f, gunWood: 0x3a3f46,
    lens: 0x14262e, lensEmissive: 0x5b3030,
  },
};

export function createSoldier(team) {
  const kit = getKit();
  const pal = SOLDIER_PALETTES[team] || SOLDIER_PALETTES.naga;
  const group = new THREE.Group();
  group.name = `soldier:${team}`;
  const materials = {};
  const makeMat = (key, def) => {
    const m = new THREE.MeshStandardMaterial({ color: def.color ?? 0xffffff, roughness: def.roughness ?? 0.85, metalness: def.metalness ?? 0 });
    if (def.map) m.map = def.map;
    if (def.roughMap) m.roughnessMap = def.roughMap;
    if (def.bump) { m.bumpMap = def.bumpMap || kit.textures.rough; m.bumpScale = def.bump; }
    if (def.vertexColors) m.vertexColors = true;
    if (def.emissive) { m.emissive = new THREE.Color(def.emissive).multiplyScalar(def.emissiveIntensity ?? 1); }
    m.envMapIntensity = def.envMapIntensity ?? 0.9;
    m.name = key; materials[key] = m;
  };
  makeMat('cloth', { color: pal.clothTint, map: kit.textures.camo, roughness: 0.93, metalness: 0.0, envMapIntensity: 0.55, roughMap: kit.textures.rough, bump: 0.02, bumpMap: kit.textures.camo });
  makeMat('gear', { color: 0xffffff, vertexColors: true, roughness: 0.74, metalness: 0.14, envMapIntensity: 0.85, roughMap: kit.textures.rough, bump: 0.012 });
  makeMat('lens', { color: pal.lens, roughness: 0.1, metalness: 0.55, emissive: pal.lensEmissive, emissiveIntensity: 0.55, envMapIntensity: 1.25 });

  const buckets = new Map();
  let active = buckets;
  // Hanya bentuk utama (seg=2) yang memakai rounded box 1-segmen (108 tri);
  // detail kecil memakai box 12 tri agar model tetap ringan.
  const R = (w, h, d, r = 0.02, seg = 1) => (seg >= 2 ? rounded(w, h, d, r, 1) : new THREE.BoxGeometry(w, h, d));
  const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const C = (rt, rb, h, seg = 10) => new THREE.CylinderGeometry(rt, rb, h, seg);
  const S = (r, w = 12, h = 8) => new THREE.SphereGeometry(r, w, h);
  const T = (r, tube, rs = 6, ts = 18, arc = TAU) => new THREE.TorusGeometry(r, tube, rs, ts, arc);
  const PI = Math.PI;
  // kain berkamuflase: kotak memakai UV lokal agar corak konsisten
  const clothB = (geo, x, y, z, rx = 0, ry = 0, rz = 0, tile = 0.55) => { remapUVForTile(geo, tile); pushGeo(active, 'cloth', geo, null, x, y, z, rx, ry, rz); };
  const clothS = (geo, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => pushGeo(active, 'cloth', geo, null, x, y, z, rx, ry, rz, sx, sy, sz);
  const gear = (color, geo, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => pushGeo(active, 'gear', geo, color, x, y, z, rx, ry, rz, sx, sy, sz);
  const lensG = (geo, x, y, z, rx = 0, ry = 0, rz = 0) => pushGeo(active, 'lens', geo, null, x, y, z, rx, ry, rz);
  const limbCloth = (a, b, r) => pushLimb(active, 'cloth', null, a, b, r, 7, 3);
  const limbGear = (color, a, b, r) => pushLimb(active, 'gear', color, a, b, r, 7, 3);

  /* ---------------- sepatu, kaki, dan pelindung lutut ---------------- */
  const HIP_Y = 0.93;
  const legBuckets = { '-1': new Map(), '1': new Map() };
  for (const s of [-1, 1]) {
    active = legBuckets[s];
    const x = s * 0.145;
    gear(pal.sole, R(0.175, 0.052, 0.34, 0.03, 1), x, 0.045, -0.045);
    gear(pal.boot, R(0.16, 0.13, 0.285, 0.055, 2), x, 0.115, -0.05);
    gear(pal.boot, R(0.15, 0.112, 0.16, 0.05, 2), x, 0.148, -0.165, 0.17);
    gear(pal.dark, R(0.06, 0.018, 0.1, 0.008, 1), x, 0.184, -0.135);
    gear(pal.boot, R(0.166, 0.06, 0.17, 0.026, 1), x, 0.272, 0.018);
    gear(pal.strapDark, R(0.17, 0.022, 0.172, 0.01, 1), x, 0.292, 0.018);
    limbCloth([x, 0.29, 0.025], [x, 0.57, 0.015], 0.074);
    clothB(R(0.16, 0.24, 0.175, 0.076, 2), x, 0.43, 0.015, 0, 0, 0, 0.47);
    gear(pal.pad, R(0.17, 0.16, 0.10, 0.05, 2), x, 0.60, -0.075);
    gear(pal.padHard, R(0.125, 0.092, 0.035, 0.018, 1), x, 0.60, -0.134);
    gear(pal.strapDark, R(0.175, 0.03, 0.18, 0.012, 1), x, 0.60, -0.006);
    limbCloth([x, 0.66, 0.01], [x, 0.91, 0.0], 0.094);
    clothB(R(0.19, 0.28, 0.21, 0.095, 2), x, 0.78, 0.005, 0, 0, 0, 0.52);
    if (s > 0) {
      gear(pal.pouch, R(0.085, 0.16, 0.105, 0.03, 1), x + 0.078, 0.75, -0.012, 0, 0, 0.05);
      gear(pal.strapDark, R(0.09, 0.032, 0.115, 0.012, 1), x + 0.07, 0.825, -0.012);
      gear(pal.gun, R(0.034, 0.13, 0.058, 0.014, 1), x + 0.112, 0.72, -0.008, 0, 0, 0.22);
      gear(pal.dark, R(0.04, 0.04, 0.085, 0.012, 1), x + 0.13, 0.79, -0.008, 0, 0, 0.22);
    } else {
      gear(pal.pouch, R(0.075, 0.14, 0.105, 0.028, 1), x - 0.078, 0.77, 0.0, 0, 0, -0.04);
      gear(pal.strapDark, R(0.08, 0.03, 0.112, 0.01, 1), x - 0.07, 0.835, 0.0);
    }
  }
  active = buckets;
  const legs = [];
  for (const s of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(0, HIP_Y, 0);
    const holder = new THREE.Group();
    holder.position.y = -HIP_Y;
    mergeBuckets(legBuckets[s], materials, holder, { keepColor: ['gear'], castShadow: true, receiveShadow: true });
    pivot.add(holder);
    group.add(pivot);
    legs.push(pivot);
  }

  /* ---------------- pinggul, sabuk, dan tas ---------------- */
  clothB(R(0.39, 0.25, 0.28, 0.11, 2), 0, 0.965, 0, 0, 0, 0, 0.55);
  gear(pal.belt, R(0.41, 0.074, 0.3, 0.028, 1), 0, 1.025, 0);
  gear(pal.metal, R(0.065, 0.055, 0.028, 0.012, 1), 0, 1.025, -0.152);
  gear(pal.pouch, R(0.09, 0.115, 0.085, 0.03, 1), 0.2, 0.996, 0);
  gear(pal.pouch, R(0.09, 0.115, 0.085, 0.03, 1), -0.2, 0.996, 0);
  gear(pal.orange, R(0.028, 0.09, 0.098, 0.01, 1), 0.248, 1.03, 0.03);
  gear(pal.pouchDark, R(0.15, 0.12, 0.075, 0.035, 1), 0, 0.99, 0.185);
  gear(pal.strapDark, R(0.155, 0.03, 0.08, 0.012, 1), 0, 1.048, 0.185);

  /* ---------------- batang tubuh, rompi taktis, dan perlengkapan ---------------- */
  clothB(R(0.455, 0.55, 0.285, 0.13, 2), 0, 1.295, 0, 0, 0, 0, 0.58);
  gear(pal.vest, R(0.495, 0.41, 0.35, 0.08, 2), 0, 1.315, -0.005);
  gear(pal.vestDark, R(0.36, 0.28, 0.036, 0.016, 1), 0, 1.315, -0.188);
  gear(pal.vest, R(0.34, 0.27, 0.03, 0.014, 1), 0, 1.32, 0.175);
  for (const y of [1.185, 1.255, 1.325, 1.395]) gear(pal.webbing, B(0.32, 0.016, 0.01), 0, y, -0.21);
  for (const s of [-1, 1]) {
    gear(pal.vest, R(0.092, 0.155, 0.1, 0.034, 1), s * 0.157, 1.485, -0.072, 0.13, 0, s * 0.1);
    gear(pal.vest, R(0.08, 0.2, 0.13, 0.03, 1), s * 0.155, 1.43, 0.165, -0.06, 0, s * 0.08);
    gear(pal.vest, R(0.032, 0.235, 0.27, 0.014, 1), s * 0.253, 1.26, -0.005);
    gear(pal.pouchDark, R(0.03, 0.07, 0.085, 0.014, 1), s * 0.269, 1.225, 0.085);
    gear(pal.pouchDark, R(0.03, 0.07, 0.085, 0.014, 1), s * 0.269, 1.225, -0.02);
  }
  for (let i = -1; i <= 1; i++) {
    gear(pal.pouch, R(0.095, 0.135, 0.07, 0.03, 1), i * 0.113, 1.16, -0.228);
    gear(pal.pouchDark, R(0.1, 0.036, 0.08, 0.014, 1), i * 0.113, 1.232, -0.232);
    gear(pal.webbing, B(0.026, 0.012, 0.012), i * 0.113, 1.2, -0.27);
  }
  // radio, antena, dan kantong administrasi
  gear(pal.radio, R(0.078, 0.14, 0.055, 0.022, 1), -0.175, 1.37, -0.215);
  gear(pal.metal, R(0.028, 0.04, 0.03, 0.01, 1), -0.175, 1.45, -0.228);
  gear(pal.metal, R(0.022, 0.022, 0.04, 0.008, 1), -0.146, 1.42, -0.242, 0, 0, PI / 2);
  limbGear(pal.dark, [-0.197, 1.455, -0.2], [-0.222, 1.75, -0.16], 0.0085);
  gear(pal.pouch, R(0.14, 0.07, 0.045, 0.016, 1), 0.12, 1.43, -0.225);
  gear(pal.webbing, B(0.11, 0.012, 0.012), 0.12, 1.44, -0.25);
  gear(pal.orange, R(0.03, 0.125, 0.024, 0.01, 1), -0.078, 1.31, -0.226);
  gear(pal.webbing, B(0.06, 0.018, 0.012), -0.078, 1.345, -0.24);
  gear(pal.red, R(0.016, 0.075, 0.02, 0.006, 1), 0.215, 1.24, -0.21);
  gear(pal.webbing, B(0.024, 0.05, 0.018), 0.215, 1.29, -0.21);
  if (team === 'garuda') {
    gear(pal.white, B(0.064, 0.038, 0.008), 0.16, 1.365, -0.213);
    gear(pal.red, B(0.064, 0.02, 0.008), 0.16, 1.384, -0.213);
  } else {
    gear(pal.accent, B(0.06, 0.045, 0.008), 0.16, 1.365, -0.213);
  }
  // bahu, tas punggung, dan perlengkapan tambahan
  for (const s of [-1, 1]) clothS(S(0.108, 10, 8), s * 0.295, 1.452, 0, 0, 0, 0, 1.04, 0.9, 1.05);
  gear(pal.pack, R(0.35, 0.42, 0.165, 0.065, 2), 0, 1.3, 0.21);
  gear(pal.packDark, R(0.25, 0.16, 0.06, 0.03, 1), 0, 1.205, 0.305);
  gear(pal.strapDark, R(0.32, 0.035, 0.17, 0.014, 1), 0, 1.475, 0.205);
  for (const s of [-1, 1]) {
    gear(pal.strapDark, B(0.026, 0.016, 0.16), s * 0.115, 1.25, 0.22);
    gear(pal.strapDark, B(0.026, 0.016, 0.16), s * 0.115, 1.38, 0.22);
    gear(pal.pouch, R(0.06, 0.15, 0.075, 0.022, 1), s * 0.18, 1.27, 0.22);
    gear(pal.buckle, B(0.03, 0.022, 0.022), s * 0.115, 1.25, 0.295);
  }
  gear(pal.packDark, R(0.18, 0.12, 0.07, 0.03, 1), 0, 1.47, 0.19);
  gear(pal.strapDark, T(0.04, 0.011, 6, 12, PI), 0, 1.535, 0.2, 0, 0, 0, 1.6, 1, 1);
  // tabung hidrasi melingkar ke bahu kanan
  limbGear(pal.steel, [0.135, 1.49, 0.245], [0.2, 1.51, 0.1], 0.011);
  limbGear(pal.steel, [0.2, 1.51, 0.1], [0.195, 1.43, -0.11], 0.011);
  limbGear(pal.steel, [0.195, 1.43, -0.11], [0.14, 1.37, -0.235], 0.011);
  gear(pal.steel, S(0.018, 8, 6), 0.136, 1.36, -0.245);
  limbGear(pal.dark, [0.165, 1.47, 0.24], [0.175, 1.8, 0.27], 0.008);

  /* ---------------- leher, kepala, helm, dan pelindung wajah ---------------- */
  gear(pal.scarf, C(0.072, 0.088, 0.11, 12), 0, 1.57, 0);
  gear(pal.gaiter, T(0.076, 0.028, 7, 16), 0, 1.585, 0, PI / 2, 0, 0);
  gear(pal.skin, S(0.107, 14, 10), 0, 1.70, 0, 0, 0, 0, 0.93, 1.06, 0.96);
  gear(pal.skin, R(0.05, 0.064, 0.045, 0.018, 1), 0, 1.677, -0.106);
  gear(pal.scarf, R(0.2, 0.112, 0.15, 0.056, 2), 0, 1.635, -0.03);
  gear(pal.skin, R(0.03, 0.072, 0.05, 0.014, 1), 0.105, 1.69, -0.005, 0, 0, 0.1);
  gear(pal.skin, R(0.03, 0.072, 0.05, 0.014, 1), -0.105, 1.69, -0.005, 0, 0, -0.1);
  for (const s of [-1, 1]) {
    gear(pal.dark, C(0.036, 0.046, 0.05, 10), s * 0.125, 1.70, 0, 0, 0, PI / 2);
    gear(pal.padHard, C(0.046, 0.046, 0.02, 14), s * 0.152, 1.70, 0, 0, 0, PI / 2);
    gear(pal.dark, C(0.026, 0.034, 0.012, 10), s * 0.165, 1.70, 0, 0, 0, PI / 2);
  }
  gear(pal.strapDark, T(0.146, 0.013, 6, 20), 0, 1.723, 0.005, PI / 2, 0, 0, 1, 1.08, 1);
  gear(pal.dark, R(0.252, 0.09, 0.06, 0.03, 2), 0, 1.727, -0.102);
  lensG(R(0.106, 0.058, 0.03, 0.016, 1), -0.059, 1.727, -0.132);
  lensG(R(0.106, 0.058, 0.03, 0.016, 1), 0.059, 1.727, -0.132);
  gear(pal.dark, B(0.024, 0.04, 0.03), 0, 1.727, -0.136);
  gear(pal.padHard, B(0.016, 0.02, 0.016), -0.152, 1.727, -0.105);
  gear(pal.padHard, B(0.016, 0.02, 0.016), 0.152, 1.727, -0.105);
  // helm tempur
  const helmet = new THREE.SphereGeometry(0.176, 18, 10, 0, TAU, 0, 1.72);
  clothS(helmet, 0, 1.765, 0, 0, 0, 0, 1.02, 0.97, 1.09);
  gear(pal.helmBand, T(0.166, 0.017, 6, 24), 0, 1.748, 0, PI / 2, 0, 0, 1, 1.08, 1);
  gear(pal.padHard, R(0.072, 0.05, 0.036, 0.015, 1), 0, 1.838, -0.162);
  gear(pal.metal, R(0.038, 0.022, 0.02, 0.008, 1), 0, 1.86, -0.17);
  gear(pal.helmBand, R(0.03, 0.055, 0.035, 0.012, 1), -0.138, 1.8, -0.04);
  gear(pal.helmBand, R(0.03, 0.055, 0.035, 0.012, 1), 0.138, 1.8, -0.04);
  gear(pal.accent, R(0.09, 0.024, 0.016, 0.007, 1), 0, 1.795, -0.118);
  if (team === 'garuda') {
    gear(pal.red, R(0.085, 0.03, 0.015, 0.006, 1), -0.065, 1.805, -0.085, 0, 0, 0.25);
    gear(pal.white, R(0.085, 0.03, 0.015, 0.006, 1), -0.065, 1.775, -0.075, 0, 0, 0.25);
  }
  limbGear(pal.dark, [0.132, 1.682, -0.01], [0.078, 1.642, -0.12], 0.008);
  gear(pal.foam, S(0.016, 8, 6), 0.074, 1.64, -0.126);
  limbGear(pal.strapDark, [-0.118, 1.735, -0.005], [0.0, 1.602, -0.09], 0.0075);
  limbGear(pal.strapDark, [0.118, 1.735, -0.005], [0.0, 1.602, -0.09], 0.0075);

  /* ---------------- lengan dan tangan ---------------- */
  // lengan kanan (sisi senjata)
  limbCloth([0.30, 1.44, 0.0], [0.335, 1.22, -0.13], 0.064);
  gear(pal.pad, R(0.116, 0.116, 0.105, 0.04, 1), 0.338, 1.22, -0.135, 0.25, 0, -0.1);
  gear(pal.padHard, R(0.09, 0.075, 0.032, 0.015, 1), 0.345, 1.214, -0.19, 0.3, 0, -0.1);
  limbCloth([0.335, 1.22, -0.13], [0.20, 1.205, -0.31], 0.053);
  gear(pal.glove, R(0.076, 0.10, 0.086, 0.03, 2), 0.156, 1.165, -0.272, -0.22);
  for (let i = 0; i < 4; i++) gear(i === 1 ? pal.gloveDark : pal.glove, R(0.023, 0.072, 0.031, 0.012, 1), 0.088 + i * 0.026, 1.154, -0.292, 0.1);
  gear(pal.gloveDark, R(0.062, 0.038, 0.03, 0.012, 1), 0.178, 1.19, -0.238, 0.1);
  limbGear(pal.glove, [0.185, 1.19, -0.255], [0.168, 1.213, -0.298], 0.015);
  gear(pal.strapDark, T(0.056, 0.016, 6, 12), 0.255, 1.25, -0.247, 0.25, 0, -0.9);
  // lengan kiri (menyangga handguard)
  limbCloth([-0.30, 1.44, 0.0], [-0.32, 1.21, -0.16], 0.064);
  gear(pal.pad, R(0.116, 0.116, 0.105, 0.04, 1), -0.322, 1.21, -0.165, 0.25, 0, 0.1);
  gear(pal.padHard, R(0.09, 0.075, 0.032, 0.015, 1), -0.328, 1.204, -0.22, 0.3, 0, 0.1);
  limbCloth([-0.32, 1.21, -0.16], [-0.035, 1.205, -0.465], 0.053);
  gear(pal.glove, R(0.088, 0.076, 0.112, 0.03, 2), -0.028, 1.186, -0.585, 0.12);
  for (let i = 0; i < 4; i++) gear(i === 1 ? pal.gloveDark : pal.glove, R(0.03, 0.06, 0.028, 0.011, 1), -0.036, 1.205, -0.552 - i * 0.029, 0, 0, -0.25);
  limbGear(pal.gloveDark, [0.012, 1.18, -0.585], [0.028, 1.225, -0.615], 0.014);
  gear(pal.strapDark, T(0.055, 0.016, 6, 12), -0.12, 1.21, -0.39, 0.25, 0, 0.85);
  // pita dan bendera di lengan atas
  gear(pal.accent, R(0.014, 0.07, 0.075, 0.006, 1), 0.365, 1.392, -0.035, 0.15, 0, -0.16);
  if (team === 'garuda') {
    gear(pal.white, R(0.014, 0.048, 0.07, 0.006, 1), -0.366, 1.375, -0.05, 0.12, 0, 0.16);
    gear(pal.red, R(0.014, 0.024, 0.07, 0.006, 1), -0.369, 1.402, -0.043, 0.12, 0, 0.16);
  } else {
    gear(pal.accent, R(0.014, 0.08, 0.075, 0.006, 1), -0.365, 1.39, -0.045, 0.12, 0, 0.16);
    gear(pal.white, R(0.014, 0.018, 0.058, 0.005, 1), -0.371, 1.417, -0.04, 0.12, 0, 0.16);
  }

  /* ---------------- senapan yang dipegang ---------------- */
  const gx = 0.115;
  const addGun = (color, geo, y, z, rx = 0, ry = 0, rz = 0) => gear(color, geo, gx, y, z, rx, ry, rz);
  addGun(pal.gun, R(0.067, 0.092, 0.32, 0.018, 2), 1.24, -0.31);
  addGun(pal.gun2, R(0.055, 0.028, 0.24, 0.012, 1), 1.297, -0.3);
  addGun(pal.gunPoly, R(0.067, 0.072, 0.27, 0.022, 2), 1.245, -0.62);
  addGun(pal.gun, R(0.034, 0.014, 0.44, 0.006, 1), 1.3, -0.35);
  for (let i = 0; i < 8; i++) addGun(pal.gun2, B(0.044, 0.008, 0.018), 1.31, -0.16 - i * 0.052);
  addGun(pal.gunSteel, C(0.014, 0.014, 0.3, 10), 1.255, -0.9, PI / 2);
  addGun(pal.gun, C(0.026, 0.022, 0.09, 10), 1.255, -1.08, PI / 2);
  addGun(pal.gun, R(0.036, 0.04, 0.045, 0.012, 1), 1.27, -0.74);
  addGun(pal.gun, R(0.02, 0.052, 0.03, 0.008, 1), 1.322, -0.735);
  addGun(pal.gun, R(0.03, 0.042, 0.2, 0.02, 1), 1.23, -0.05);
  addGun(pal.gun2, R(0.05, 0.044, 0.14, 0.018, 1), 1.295, -0.06);
  addGun(pal.rubber, R(0.06, 0.125, 0.035, 0.014, 1), 1.23, 0.062);
  addGun(pal.gunPoly, R(0.05, 0.132, 0.07, 0.02, 2), 1.145, -0.235, -0.24);
  addGun(pal.gunPoly, R(0.045, 0.16, 0.082, 0.018, 2), 1.095, -0.385, 0.16);
  addGun(pal.gun, R(0.047, 0.045, 0.09, 0.012, 1), 1.03, -0.41, 0.16);
  addGun(pal.gun, T(0.032, 0.005, 6, 12), 1.168, -0.3, 0, PI / 2, -0.4);
  addGun(pal.gun2, R(0.052, 0.058, 0.086, 0.016, 2), 1.333, -0.275);
  addGun(pal.gun, R(0.062, 0.068, 0.022, 0.014, 1), 1.335, -0.318);
  lensG(R(0.043, 0.04, 0.006, 0.006, 1), gx, 1.333, -0.331);
  addGun(pal.gun, R(0.034, 0.11, 0.046, 0.014, 1), 1.16, -0.64, 0.14);
  addGun(pal.gun, C(0.017, 0.017, 0.07, 8), 1.25, -0.48, PI / 2);
  gear(pal.gun, B(0.018, 0.03, 0.05), gx + 0.05, 1.25, -0.47);

  mergeBuckets(buckets, materials, group, { keepColor: ['gear'], castShadow: true, receiveShadow: true });

  const muzzle = new THREE.Object3D();
  muzzle.position.set(gx, 1.257, -1.135);
  group.add(muzzle);

  function setFlash(amount = 0, color = 0xc43a2c) {
    const c = new THREE.Color(color).multiplyScalar(amount);
    for (const m of Object.values(materials)) {
      if (!m.emissive) continue;
      if (m.name === 'lens') m.emissive.set(pal.lensEmissive).multiplyScalar(0.55 + amount * 0.5);
      else m.emissive.copy(c);
    }
  }
  function dispose() {
    group.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
    for (const m of Object.values(materials)) m.dispose();
  }
  return { group, muzzle, legs, materials, setFlash, dispose };
}

/* ================================================================== */
/*  PENANDA & FLASH                                                    */
/* ================================================================== */

const spriteCache = {};
export function getMarkerMaterial(kind = 'ally') {
  const key = `marker:${kind}`;
  if (spriteCache[key]) return spriteCache[key];
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const ctx = c.getContext('2d');
  const color = kind === 'ally' ? '#78d6b7' : kind === 'target' ? '#ffb24a' : '#ef6a57';
  ctx.shadowColor = color; ctx.shadowBlur = 12; ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(32, 12); ctx.lineTo(53, 48); ctx.lineTo(32, 39); ctx.lineTo(11, 48); ctx.closePath(); ctx.fill();
  ctx.shadowBlur = 0; ctx.fillStyle = 'rgba(8,12,11,0.82)';
  ctx.beginPath(); ctx.moveTo(32, 19); ctx.lineTo(45, 42); ctx.lineTo(32, 36); ctx.lineTo(19, 42); ctx.closePath(); ctx.fill();
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false });
  mat.userData.owned = true; spriteCache[key] = mat;
  return mat;
}

function makeFlashTexture() {
  const S = 128, c = document.createElement('canvas'); c.width = S; c.height = S;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  g.addColorStop(0, 'rgba(255,250,225,1)'); g.addColorStop(0.17, 'rgba(255,205,110,0.95)');
  g.addColorStop(0.4, 'rgba(255,130,35,0.45)'); g.addColorStop(1, 'rgba(255,90,10,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
  ctx.save(); ctx.translate(S / 2, S / 2); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3 + (i % 2) * 0.2);
    const lg = ctx.createLinearGradient(0, 0, S * 0.5, 0);
    lg.addColorStop(0, 'rgba(255,230,170,0.9)'); lg.addColorStop(1, 'rgba(255,120,20,0)');
    ctx.fillStyle = lg;
    ctx.beginPath(); ctx.moveTo(0, -5); ctx.lineTo(S * (0.3 + (i % 2) * 0.16), 0); ctx.lineTo(0, 5); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
let _flashTex = null;
export function getFlashTexture() { if (!_flashTex) _flashTex = makeFlashTexture(); return _flashTex; }

/* ================================================================== */
/*  VIEWMODEL SENJATA FIRST-PERSON                                     */
/* ================================================================== */

let VIEW_MATS = null;
function viewMaterials() {
  if (VIEW_MATS) return VIEW_MATS;
  const kit = getKit();
  const defs = {};
  defs.metal = new THREE.MeshPhysicalMaterial({ vertexColors: true, color: 0xffffff, roughness: 0.27, metalness: 0.9, envMapIntensity: 1.7, clearcoat: 0.4, clearcoatRoughness: 0.2, roughnessMap: kit.textures.rough, bumpMap: kit.textures.rough, bumpScale: 0.004 });
  defs.matte = new THREE.MeshPhysicalMaterial({ vertexColors: true, color: 0xffffff, roughness: 0.62, metalness: 0.14, envMapIntensity: 0.85, clearcoat: 0.16, clearcoatRoughness: 0.45, roughnessMap: kit.textures.rough, bumpMap: kit.textures.rough, bumpScale: 0.008 });
  const wood = new THREE.MeshPhysicalMaterial({ vertexColors: true, color: 0xffffff, roughness: 0.48, metalness: 0.03, envMapIntensity: 0.55, map: kit.textures.wood, clearcoat: 0.32, clearcoatRoughness: 0.35, roughnessMap: kit.textures.rough, bumpMap: kit.textures.wood, bumpScale: 0.012 });
  defs.wood = wood;
  defs.sleeve = new THREE.MeshStandardMaterial({ color: 0xb2b89d, roughness: 0.9, metalness: 0.02, map: kit.textures.camo, envMapIntensity: 0.45, roughnessMap: kit.textures.rough, bumpMap: kit.textures.camo, bumpScale: 0.02 });
  // Kaca optik transparan; bingkai red-dot dibuat berongga di addRedDot().
  defs.lens = new THREE.MeshStandardMaterial({
    color: 0xb8e0dd, roughness: 0.02, metalness: 0.08, emissive: 0x123a33,
    emissiveIntensity: 0.12, envMapIntensity: 1.35, transparent: true, opacity: 0.12,
    depthWrite: false, side: THREE.DoubleSide,
  });
  defs.dot = new THREE.MeshBasicMaterial({ color: 0xff6a45, toneMapped: false });
  for (const [k, m] of Object.entries(defs)) m.name = `view:${k}`;
  VIEW_MATS = defs;
  return VIEW_MATS;
}

const GC = {
  gun: 0x252b2c, gun2: 0x333a3b, steel: 0x6f7778, dark: 0x1a1d1c, poly: 0x252823, poly2: 0x343832,
  olive: 0x5a604b, olive2: 0x6a7057, fde: 0x8a8169, rubber: 0x17191a, glove: 0x272922, glove2: 0x1b1d1a,
  sleeveCuff: 0x2c3027, red: 0xb44a39, brass: 0xb18a4a, wood: 0xf1dfc6, wood2: 0xe2c6a0,
};

function makeHelpers(buckets) {
  const R = (w, h, d, r = 0.02, seg = 1) => (seg >= 2 ? rounded(w, h, d, r, 1) : new THREE.BoxGeometry(w, h, d));
  const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const C = (rt, rb, h, seg = 12) => new THREE.CylinderGeometry(rt, rb, h, seg);
  const S = (r, w = 12, h = 8) => new THREE.SphereGeometry(r, w, h);
  const T = (r, tube, rs = 6, ts = 16, arc = TAU) => new THREE.TorusGeometry(r, tube, rs, ts, arc);
  const metal = (color, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => pushGeo(buckets, 'metal', geo, color, x, y, z, rx, ry, rz, sx, sy, sz);
  const matte = (color, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => pushGeo(buckets, 'matte', geo, color, x, y, z, rx, ry, rz, sx, sy, sz);
  const wood = (color, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { remapUVForTile(geo, 0.32); pushGeo(buckets, 'wood', geo, color, x, y, z, rx, ry, rz); };
  const sleeve = (geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => pushGeo(buckets, 'sleeve', geo, null, x, y, z, rx, ry, rz, sx, sy, sz);
  const lens = (geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => pushGeo(buckets, 'lens', geo, null, x, y, z, rx, ry, rz);
  const dot = (geo, x = 0, y = 0, z = 0) => pushGeo(buckets, 'dot', geo, null, x, y, z);
  const limb = (key, color, a, b, r, rad = 10, caps = 4) => pushLimb(buckets, key, color, a, b, r, rad, caps);
  return { R, B, C, S, T, metal, matte, wood, sleeve, lens, dot, limb };
}

/** Tangan dan lengan first-person; koordinat relatif terhadap receiver senjata. */
function addFPSHands(H, o = {}) {
  const rx = o.rx ?? 0.024, ry = o.ry ?? -0.11, rz = o.rz ?? 0.115;
  const g = GC.glove, gd = GC.glove2, cuff = GC.sleeveCuff;
  H.matte(g, H.R(0.08, 0.12, 0.086, 0.032, 2), rx, ry, rz, -0.24, 0, 0.06);
  for (let i = 0; i < 4; i++) H.matte(i % 2 ? gd : g, H.R(0.021, 0.06, 0.028, 0.01, 1), rx - 0.046 + i * 0.022, ry - 0.012, rz - 0.052, 0.12, 0, 0.06);
  H.limb('matte', g, [rx + 0.03, ry + 0.028, rz - 0.015], [rx + 0.012, ry + 0.048, rz - 0.06], 0.0135, 8, 4);
  H.limb('matte', gd, [rx + 0.032, ry - 0.035, rz - 0.03], [rx + 0.045, ry - 0.015, rz - 0.064], 0.01, 7, 3);
  H.limb('matte', cuff, [rx + 0.01, ry - 0.058, rz + 0.018], [rx + 0.038, ry - 0.088, rz + 0.062], 0.071, 10, 3);
  H.limb('sleeve', null, [rx + 0.03, ry - 0.086, rz + 0.064], o.rsEnd ?? [0.27, -0.44, 0.6], 0.064, 11, 4);
  const lx = o.lx ?? -0.012, ly = o.ly ?? -0.08, lz = o.lz ?? -0.33;
  H.matte(g, H.R(0.085, 0.075, 0.11, 0.03, 2), lx, ly, lz, o.lrx ?? 0.14, 0, o.lrz ?? -0.15);
  for (let i = 0; i < 4; i++) H.limb('matte', i % 2 ? gd : g, [lx - 0.035, ly - 0.005, lz - 0.048 + i * 0.028], [lx - 0.012, ly + 0.04, lz - 0.036 + i * 0.028], 0.0125, 7, 3);
  H.limb('matte', g, [lx + 0.035, ly, lz + 0.012], [lx + 0.02, ly + 0.04, lz - 0.025], 0.013, 7, 3);
  H.limb('matte', gd, [lx + 0.03, ly - 0.03, lz - 0.03], [lx + 0.04, ly - 0.012, lz - 0.055], 0.01, 7, 3);
  H.limb('matte', cuff, [lx - 0.01, ly - 0.05, lz + 0.03], [lx - 0.036, ly - 0.078, lz + 0.066], 0.066, 10, 3);
  H.limb('sleeve', null, [lx - 0.036, ly - 0.078, lz + 0.066], o.lsEnd ?? [-0.4, -0.43, 0.2], 0.06, 11, 4);
}

function addRedDot(H, y, z = 0, scale = 1) {
  const s = scale;
  const frame = (w, h, d, t, mat, zz) => {
    H.matte(mat, H.B(w, t, d), 0, y + h / 2 - t / 2, zz);
    H.matte(mat, H.B(w, t, d), 0, y - h / 2 + t / 2, zz);
    H.matte(mat, H.B(t, h - 2 * t, d), w / 2 - t / 2, y, zz);
    H.matte(mat, H.B(t, h - 2 * t, d), -w / 2 + t / 2, y, zz);
  };
  H.metal(GC.gun, H.R(0.052 * s, 0.024, 0.105 * s, 0.01, 1), 0, y - 0.047 * s, z);
  frame(0.06 * s, 0.062 * s, 0.092 * s, 0.010 * s, GC.poly, z);
  frame(0.068 * s, 0.068 * s, 0.025 * s, 0.008 * s, GC.gun, z - 0.053 * s);
  frame(0.058 * s, 0.054 * s, 0.018 * s, 0.007 * s, GC.gun, z + 0.05 * s);
  H.lens(H.R(0.045 * s, 0.04 * s, 0.006, 0.007, 1), 0, y, z - 0.066 * s);
  H.lens(H.R(0.045 * s, 0.037 * s, 0.005, 0.007, 1), 0, y, z + 0.06 * s);
  H.dot(H.B(0.0028 * s, 0.0028 * s, 0.003), 0, y, z + 0.064 * s);
  H.metal(GC.gun2, H.B(0.012 * s, 0.032 * s, 0.022 * s), 0.043 * s, y, z + 0.012 * s);
  H.metal(GC.gun2, H.B(0.012 * s, 0.032 * s, 0.022 * s), -0.043 * s, y, z + 0.012 * s);
}

function buildGun(kind) {
  const buckets = new Map();
  const H = makeHelpers(buckets);
  const PI = Math.PI;
  let sightY = 0.135, muzzleZ = -0.9, flashY = 0.02;

  if (kind === 'knife') {
    // gagang berbalut dan bilah baja
    H.matte(GC.rubber, H.R(0.034, 0.045, 0.17, 0.013, 2), 0, -0.01, 0.09, -0.18);
    for (let i = 0; i < 5; i++) H.matte(GC.poly2, H.B(0.036, 0.008, 0.012), 0, -0.01, 0.03 + i * 0.03, -0.18);
    H.metal(GC.gun, H.R(0.028, 0.04, 0.022, 0.01, 1), 0, 0.0, 0.185, -0.18);
    H.metal(GC.steel, H.R(0.012, 0.085, 0.02, 0.006, 1), 0, 0.005, -0.012);
    H.metal(GC.steel, H.R(0.009, 0.048, 0.44, 0.01, 2), 0, 0.006, -0.25);
    H.metal(GC.gun, H.R(0.006, 0.014, 0.38, 0.004, 1), 0, 0.032, -0.24);
    H.metal(GC.steel, H.C(0.001, 0.024, 0.07, 8), 0, 0.006, -0.5, -PI / 2);
    for (let i = 0; i < 5; i++) H.metal(GC.gun, H.B(0.011, 0.008, 0.014), 0, 0.034, -0.12 - i * 0.026);
    addFPSHands(H, { rx: 0.02, ry: -0.105, rz: 0.14, lx: 0.0, ly: -0.09, lz: -0.02, lrx: 0.05, lrz: 0.2, rsEnd: [0.28, -0.44, 0.62], lsEnd: [-0.36, -0.42, 0.28] });
    sightY = 0.09; muzzleZ = -0.55; flashY = 0.01;
  } else if (kind === 'rifle') {
    H.metal(GC.gun, H.R(0.07, 0.09, 0.34, 0.02, 2), 0, 0.005, -0.03);
    H.metal(GC.gun2, H.R(0.062, 0.034, 0.26, 0.014, 1), 0, 0.062, -0.03);
    H.matte(GC.olive, H.R(0.071, 0.076, 0.30, 0.026, 2), 0, 0.006, -0.335);
    H.metal(GC.gun2, H.R(0.034, 0.014, 0.5, 0.006, 1), 0, 0.06, -0.12);
    for (let i = 0; i < 10; i++) H.metal(GC.gun, H.B(0.046, 0.008, 0.02), 0, 0.072, 0.07 - i * 0.057);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) H.matte(GC.poly, H.B(0.004, 0.022, 0.055), s * 0.0365, 0.006, -0.235 - i * 0.064);
    H.metal(GC.gun, H.R(0.075, 0.024, 0.035, 0.01, 1), 0, 0.02, -0.472);
    H.metal(GC.steel, H.C(0.014, 0.016, 0.32, 12), 0, 0.02, -0.62, PI / 2);
    H.metal(GC.gun, H.R(0.04, 0.042, 0.045, 0.012, 1), 0, 0.032, -0.56);
    H.metal(GC.gun, H.R(0.018, 0.06, 0.03, 0.008, 1), 0, 0.09, -0.545);
    H.metal(GC.steel, H.B(0.008, 0.025, 0.008), 0, 0.118, -0.545);
    H.metal(GC.gun, H.C(0.026, 0.022, 0.095, 12), 0, 0.02, -0.84, PI / 2);
    for (let i = 0; i < 3; i++) H.matte(GC.poly, H.B(0.055, 0.009, 0.012), 0, 0.02, -0.815 - i * 0.025);
    H.metal(GC.gun2, H.C(0.021, 0.022, 0.2, 10), 0, 0.02, 0.2, PI / 2);
    H.matte(GC.olive, H.R(0.064, 0.12, 0.19, 0.03, 2), 0, -0.005, 0.29);
    H.matte(GC.olive2, H.R(0.052, 0.045, 0.14, 0.018, 1), 0, 0.065, 0.255);
    H.matte(GC.rubber, H.R(0.066, 0.14, 0.035, 0.014, 1), 0, -0.005, 0.395);
    H.metal(GC.gun, H.B(0.02, 0.07, 0.03), 0, -0.0, 0.418);
    H.matte(GC.poly, H.R(0.05, 0.14, 0.068, 0.022, 2), 0, -0.1, 0.108, -0.25);
    for (let i = 0; i < 4; i++) H.matte(GC.poly2, H.B(0.05, 0.006, 0.058), 0, -0.066 - i * 0.026, 0.108 - i * 0.006, -0.25);
    H.metal(GC.gun, H.T(0.036, 0.005, 6, 14, PI * 1.35), 0, -0.07, 0.035, 0, PI / 2, -0.4);
    H.metal(GC.steel, H.B(0.008, 0.04, 0.01), 0, -0.045, 0.04, -0.25);
    H.matte(GC.poly, H.R(0.046, 0.15, 0.084, 0.018, 2), 0, -0.14, -0.07, 0.12);
    H.matte(GC.poly, H.R(0.046, 0.115, 0.09, 0.018, 2), 0, -0.25, -0.105, 0.3);
    H.matte(GC.poly2, H.R(0.052, 0.022, 0.096, 0.009, 1), 0, -0.312, -0.138, 0.3);
    addRedDot(H, 0.138, 0.0, 1);
    H.matte(GC.poly, H.R(0.038, 0.118, 0.052, 0.016, 2), 0, -0.085, -0.33, 0.16);
    H.metal(GC.steel, H.R(0.016, 0.038, 0.03, 0.006, 1), 0, -0.146, -0.34, 0.16);
    H.metal(GC.gun2, H.C(0.018, 0.018, 0.07, 10), 0.055, 0.012, -0.37, PI / 2);
    H.lens(H.C(0.014, 0.014, 0.006, 10), 0.055, 0.012, -0.407, PI / 2);
    H.metal(GC.gun, H.B(0.018, 0.03, 0.05), 0.047, 0.02, -0.34);
    H.metal(GC.steel, H.C(0.01, 0.01, 0.05, 8), -0.042, 0.045, -0.04, 0, 0, PI / 2);
    // detail hero: ejection port, bolt handle, pin, dan sling loop
    H.metal(GC.steel, H.B(0.004, 0.028, 0.09), -0.037, 0.03, -0.045);
    H.metal(GC.dark, H.B(0.003, 0.016, 0.07), -0.0395, 0.03, -0.045);
    H.metal(GC.steel, H.R(0.018, 0.015, 0.055, 0.005, 1), -0.046, 0.043, -0.005);
    H.metal(GC.gun, H.R(0.024, 0.022, 0.026, 0.007, 1), -0.066, 0.043, 0.012);
    for (const z of [0.085, -0.165]) H.metal(GC.steel, H.C(0.007, 0.007, 0.007, 8), -0.036, 0.0, z, 0, 0, PI / 2);
    H.metal(GC.steel, H.T(0.018, 0.004, 6, 14), -0.04, -0.02, 0.33, 0, PI / 2, 0);
    addFPSHands(H, { rx: 0.022, ry: -0.11, rz: 0.12, lx: -0.012, ly: -0.078, lz: -0.325 });
    sightY = 0.138; muzzleZ = -0.889; flashY = 0.02;
  } else if (kind === 'smg') {
    H.metal(GC.gun, H.R(0.064, 0.082, 0.26, 0.02, 2), 0, 0.004, -0.02);
    H.metal(GC.gun2, H.R(0.055, 0.028, 0.2, 0.012, 1), 0, 0.057, -0.01);
    H.metal(GC.gun2, H.R(0.03, 0.012, 0.34, 0.005, 1), 0, 0.077, -0.03);
    for (let i = 0; i < 8; i++) H.metal(GC.gun, H.B(0.043, 0.007, 0.02), 0, 0.087, 0.09 - i * 0.045);
    H.matte(GC.poly, H.R(0.066, 0.072, 0.2, 0.024, 2), 0, 0.006, -0.24);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) H.matte(GC.poly2, H.B(0.004, 0.02, 0.042), s * 0.0338, 0.006, -0.17 - i * 0.055);
    H.metal(GC.steel, H.C(0.014, 0.014, 0.2, 10), 0, 0.018, -0.43, PI / 2);
    H.metal(GC.gun, H.C(0.028, 0.025, 0.085, 12), 0, 0.018, -0.565, PI / 2);
    for (let i = 0; i < 3; i++) H.matte(GC.poly, H.B(0.058, 0.009, 0.012), 0, 0.018, -0.54 - i * 0.022);
    for (const s of [-1, 1]) H.metal(GC.gun2, H.C(0.011, 0.011, 0.3, 8), s * 0.028, 0.02, 0.28, PI / 2);
    H.matte(GC.poly, H.R(0.072, 0.13, 0.036, 0.015, 1), 0, 0.0, 0.44);
    H.metal(GC.gun, H.R(0.04, 0.06, 0.04, 0.012, 1), 0, 0.03, 0.13);
    H.matte(GC.poly2, H.R(0.05, 0.04, 0.13, 0.014, 1), 0, 0.066, 0.3);
    H.matte(GC.poly, H.R(0.048, 0.13, 0.064, 0.02, 2), 0, -0.1, 0.09, -0.24);
    for (let i = 0; i < 3; i++) H.matte(GC.poly2, H.B(0.049, 0.006, 0.056), 0, -0.07 - i * 0.026, 0.09 - i * 0.006, -0.24);
    H.metal(GC.gun, H.T(0.033, 0.0048, 6, 14, PI * 1.3), 0, -0.066, 0.03, 0, PI / 2, -0.4);
    H.metal(GC.steel, H.B(0.008, 0.035, 0.01), 0, -0.043, 0.035, -0.2);
    H.matte(GC.poly, H.R(0.04, 0.2, 0.063, 0.016, 2), 0, -0.145, -0.05, 0.08);
    H.matte(GC.poly2, H.R(0.046, 0.024, 0.07, 0.01, 1), 0, -0.25, -0.07, 0.08);
    addRedDot(H, 0.133, 0.0, 0.92);
    H.metal(GC.steel, H.C(0.011, 0.011, 0.055, 8), 0.05, 0.04, -0.04, 0, 0, PI / 2);
    H.metal(GC.gun, H.R(0.03, 0.022, 0.04, 0.01, 1), 0.075, 0.04, -0.04);
    H.metal(GC.gun, H.B(0.004, 0.032, 0.07), 0.0338, 0.035, -0.03);
    H.matte(GC.poly, H.R(0.036, 0.112, 0.046, 0.014, 2), 0, -0.083, -0.235, 0.12);
    H.metal(GC.gun2, H.C(0.017, 0.017, 0.065, 10), -0.052, 0.004, -0.27, PI / 2);
    H.lens(H.C(0.013, 0.013, 0.006, 10), -0.052, 0.004, -0.305, PI / 2);
    H.metal(GC.gun, H.B(0.018, 0.03, 0.05), -0.043, 0.01, -0.25);
    // detail hero: ejection port, bolt handle, pin, dan sling loop
    H.metal(GC.steel, H.B(0.004, 0.024, 0.075), -0.034, 0.03, -0.005);
    H.metal(GC.dark, H.B(0.003, 0.014, 0.058), -0.0365, 0.03, -0.005);
    H.metal(GC.steel, H.R(0.016, 0.014, 0.05, 0.005, 1), -0.042, 0.042, 0.03);
    H.metal(GC.gun, H.R(0.021, 0.02, 0.024, 0.006, 1), -0.06, 0.042, 0.045);
    H.metal(GC.steel, H.C(0.006, 0.006, 0.006, 8), -0.033, -0.012, 0.07, 0, 0, PI / 2);
    H.metal(GC.steel, H.T(0.016, 0.004, 6, 12), -0.038, 0.0, 0.4, 0, PI / 2, 0);
    addFPSHands(H, { rx: 0.022, ry: -0.105, rz: 0.1, lx: -0.012, ly: -0.077, lz: -0.25 });
    sightY = 0.133; muzzleZ = -0.612; flashY = 0.018;
  } else if (kind === 'dmr') {
    H.metal(GC.gun, H.R(0.072, 0.088, 0.34, 0.018, 2), 0, 0.004, -0.05);
    H.metal(GC.gun2, H.R(0.06, 0.03, 0.24, 0.012, 1), 0, 0.06, -0.04);
    H.wood(GC.wood, H.R(0.065, 0.105, 0.26, 0.028, 2), 0, -0.02, 0.28);
    H.wood(GC.wood2, H.R(0.055, 0.055, 0.18, 0.022, 2), 0, 0.062, 0.255, -0.08);
    H.matte(GC.rubber, H.R(0.072, 0.145, 0.036, 0.016, 1), 0, -0.02, 0.425);
    H.metal(GC.gun2, H.B(0.06, 0.085, 0.016), 0, -0.018, 0.45);
    H.wood(GC.wood, H.R(0.075, 0.076, 0.3, 0.028, 2), 0, -0.012, -0.36);
    H.metal(GC.gun2, H.R(0.035, 0.014, 0.5, 0.006, 1), 0, 0.06, -0.12);
    for (let i = 0; i < 9; i++) H.metal(GC.gun, H.B(0.045, 0.007, 0.02), 0, 0.07, 0.06 - i * 0.06);
    H.metal(GC.steel, H.C(0.017, 0.021, 0.56, 14), 0, 0.02, -0.64, PI / 2);
    H.metal(GC.gun, H.C(0.032, 0.028, 0.11, 14), 0, 0.02, -0.95, PI / 2);
    for (let i = 0; i < 3; i++) H.matte(GC.poly, H.B(0.066, 0.009, 0.014), 0, 0.02, -0.925 - i * 0.024);
    H.metal(GC.gun, H.R(0.04, 0.042, 0.05, 0.012, 1), 0, 0.03, -0.54);
    for (const s of [-1, 1]) {
      H.metal(GC.gun2, H.C(0.009, 0.009, 0.44, 8), s * 0.042, -0.036, -0.58, PI / 2);
      H.metal(GC.gun, H.R(0.025, 0.03, 0.045, 0.008, 1), s * 0.042, -0.036, -0.81);
      H.metal(GC.steel, H.R(0.018, 0.04, 0.03, 0.006, 1), s * 0.042, -0.02, -0.53, 0.22);
    }
    H.metal(GC.gun, H.R(0.035, 0.06, 0.04, 0.012, 1), 0, 0.005, -0.5);
    H.wood(GC.wood, H.R(0.05, 0.13, 0.068, 0.022, 2), 0, -0.092, 0.105, -0.24);
    H.metal(GC.gun, H.T(0.035, 0.005, 6, 14, PI * 1.3), 0, -0.067, 0.035, 0, PI / 2, -0.4);
    H.metal(GC.steel, H.B(0.008, 0.036, 0.01), 0, -0.043, 0.04, -0.2);
    H.matte(GC.poly, H.R(0.048, 0.155, 0.09, 0.018, 2), 0, -0.125, -0.065, 0.1);
    H.matte(GC.poly2, H.R(0.054, 0.024, 0.098, 0.01, 1), 0, -0.2, -0.083, 0.1);
    // scope
    H.metal(GC.gun, H.R(0.04, 0.022, 0.27, 0.008, 1), 0, 0.078, -0.06);
    for (const z of [-0.135, 0.035]) {
      H.metal(GC.gun, H.R(0.05, 0.06, 0.028, 0.012, 1), 0, 0.12, z);
      H.metal(GC.gun2, H.C(0.043, 0.043, 0.03, 14), 0, 0.16, z, PI / 2);
      H.metal(GC.gun2, H.B(0.014, 0.03, 0.022), 0, 0.202, z);
    }
    H.metal(GC.gun, H.C(0.034, 0.034, 0.28, 18), 0, 0.16, -0.035, PI / 2);
    H.metal(GC.gun, H.C(0.046, 0.038, 0.085, 18), 0, 0.16, -0.195, PI / 2);
    H.metal(GC.gun, H.C(0.038, 0.034, 0.075, 18), 0, 0.16, 0.135, PI / 2);
    H.lens(H.C(0.041, 0.041, 0.006, 18), 0, 0.16, -0.24, PI / 2);
    H.lens(H.C(0.03, 0.03, 0.006, 16), 0, 0.16, 0.174, PI / 2);
    H.metal(GC.gun2, H.C(0.02, 0.02, 0.026, 10), 0, 0.2, -0.035);
    H.metal(GC.gun2, H.C(0.02, 0.02, 0.026, 10), 0.046, 0.16, -0.035, 0, 0, PI / 2);
    H.metal(GC.gun2, H.C(0.013, 0.013, 0.022, 8), -0.046, 0.16, -0.035, 0, 0, PI / 2);
    H.metal(GC.steel, H.C(0.011, 0.011, 0.085, 8), 0.06, 0.042, 0.045, 0, 0, PI / 2);
    H.metal(GC.steel, H.S(0.022, 10, 8), 0.108, 0.042, 0.045);
    H.metal(GC.gun, H.R(0.016, 0.055, 0.028, 0.008, 1), 0, 0.09, -0.48);
    H.metal(GC.steel, H.B(0.007, 0.025, 0.008), 0, 0.118, -0.48);
    H.metal(GC.gun, H.T(0.018, 0.004, 6, 14), -0.046, -0.008, -0.72);
    H.metal(GC.gun, H.T(0.018, 0.004, 6, 14), -0.046, -0.008, 0.3);
    // detail hero: ejection port, bolt handle, sunshade scope, dan sling loop
    H.metal(GC.steel, H.B(0.004, 0.026, 0.085), -0.038, 0.03, -0.04);
    H.metal(GC.dark, H.B(0.003, 0.015, 0.065), -0.0405, 0.03, -0.04);
    H.metal(GC.steel, H.C(0.007, 0.009, 0.055, 8), -0.062, 0.04, 0.0, 0, 0, PI / 2);
    H.metal(GC.steel, H.S(0.019, 10, 8), -0.093, 0.04, 0.0);
    H.metal(GC.gun, new THREE.CylinderGeometry(0.048, 0.05, 0.06, 18, 1, true), 0, 0.16, -0.263, PI / 2);
    H.matte(GC.rubber, H.T(0.041, 0.011, 8, 16), 0, 0.16, 0.19);
    H.metal(GC.steel, H.T(0.018, 0.004, 6, 14), -0.04, -0.02, 0.33, 0, PI / 2, 0);
    addFPSHands(H, { rx: 0.022, ry: -0.105, rz: 0.11, lx: -0.012, ly: -0.08, lz: -0.36, lsEnd: [-0.42, -0.43, 0.24] });
    sightY = 0.16; muzzleZ = -1.012; flashY = 0.02;
  } else if (kind === 'shotgun') {
    H.metal(GC.gun, H.R(0.072, 0.088, 0.3, 0.02, 2), 0, 0.004, -0.02);
    H.metal(GC.gun2, H.R(0.06, 0.03, 0.2, 0.012, 1), 0, 0.058, -0.02);
    H.metal(GC.gun, H.C(0.024, 0.024, 0.62, 14), 0, 0.028, -0.5, PI / 2);
    H.metal(GC.gun2, H.C(0.019, 0.019, 0.5, 12), 0, -0.018, -0.41, PI / 2);
    H.metal(GC.gun2, H.R(0.062, 0.012, 0.3, 0.006, 1), 0, 0.058, -0.42);
    H.metal(GC.gun2, H.C(0.026, 0.026, 0.04, 12), 0, -0.018, -0.69, PI / 2);
    H.metal(GC.gun, H.R(0.03, 0.07, 0.065, 0.013, 1), 0, 0.028, -0.76);
    for (let i = 0; i < 5; i++) H.matte(GC.poly, H.B(0.046, 0.008, 0.026), 0, 0.066, -0.33 - i * 0.055);
    H.metal(GC.gun2, H.B(0.018, 0.008, 0.58), 0, 0.066, -0.5);
    H.metal(GC.steel, H.S(0.009, 10, 8), 0, 0.081, -0.78);
    H.matte(GC.poly, H.R(0.082, 0.078, 0.24, 0.026, 2), 0, -0.03, -0.36);
    for (let i = 0; i < 8; i++) H.matte(i % 2 ? GC.poly2 : GC.poly, H.B(0.088, 0.012, 0.016), 0, -0.03, -0.25 - i * 0.03);
    for (const s of [-1, 1]) H.metal(GC.gun2, H.B(0.009, 0.014, 0.21), s * 0.035, 0.006, -0.235);
    H.matte(GC.poly, H.R(0.062, 0.11, 0.26, 0.028, 2), 0, -0.012, 0.28);
    H.matte(GC.poly2, H.R(0.05, 0.048, 0.15, 0.02, 2), 0, 0.056, 0.25);
    H.matte(GC.rubber, H.R(0.072, 0.15, 0.04, 0.016, 1), 0, -0.012, 0.43);
    H.matte(GC.poly, H.R(0.05, 0.14, 0.07, 0.022, 2), 0, -0.1, 0.11, -0.26);
    for (let i = 0; i < 3; i++) H.matte(GC.poly2, H.B(0.05, 0.006, 0.058), 0, -0.065 - i * 0.027, 0.11 - i * 0.006, -0.26);
    H.metal(GC.gun, H.T(0.035, 0.005, 6, 14, PI * 1.3), 0, -0.065, 0.035, 0, PI / 2, -0.4);
    H.metal(GC.steel, H.B(0.008, 0.036, 0.01), 0, -0.04, 0.04, -0.2);
    // detail hero: ejection port, pin, dan sling loop
    H.metal(GC.steel, H.B(0.004, 0.03, 0.095), -0.037, 0.02, -0.05);
    H.metal(GC.dark, H.B(0.003, 0.018, 0.075), -0.0395, 0.02, -0.05);
    H.metal(GC.steel, H.S(0.012, 10, 8), -0.036, 0.0, 0.06);
    H.metal(GC.steel, H.T(0.018, 0.004, 6, 14), -0.038, -0.02, 0.32, 0, PI / 2, 0);
    // shell saddle di sisi kanan receiver
    H.matte(GC.poly2, H.R(0.016, 0.115, 0.14, 0.008, 1), 0.046, -0.002, 0.0);
    for (let i = 0; i < 4; i++) {
      H.metal(GC.brass, H.C(0.014, 0.014, 0.065, 10), 0.062, 0.03, 0.045 - i * 0.033, PI / 2);
      H.matte(GC.red, H.C(0.0145, 0.0145, 0.012, 10), 0.062, 0.03, 0.012 - i * 0.033, PI / 2);
    }
    H.metal(GC.gun, H.T(0.019, 0.005, 6, 14), 0, 0.077, 0.07);
    H.metal(GC.gun, H.R(0.022, 0.055, 0.03, 0.008, 1), 0, 0.045, 0.07);
    addFPSHands(H, { rx: 0.022, ry: -0.105, rz: 0.11, lx: -0.012, ly: -0.085, lz: -0.36, lsEnd: [-0.42, -0.43, 0.24] });
    sightY = 0.077; muzzleZ = -0.813; flashY = 0.028;
  } else {
    // pistol G2 Elang
    H.metal(GC.gun, H.R(0.05, 0.06, 0.28, 0.014, 2), 0, 0.032, -0.055);
    H.metal(GC.gun2, H.R(0.048, 0.052, 0.055, 0.014, 2), 0, 0.032, -0.185);
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) H.matte(GC.poly, H.B(0.004, 0.044, 0.012), s * 0.026, 0.032, 0.025 + i * 0.016);
    H.matte(GC.poly2, H.B(0.024, 0.004, 0.055), 0.013, 0.062, -0.08);
    H.metal(GC.steel, H.C(0.013, 0.013, 0.09, 12), 0, 0.036, -0.21, PI / 2);
    H.metal(GC.gun, H.C(0.018, 0.018, 0.03, 12), 0, 0.035, -0.255, PI / 2);
    H.metal(GC.gun2, H.C(0.007, 0.007, 0.07, 8), 0, 0.005, -0.2, PI / 2);
    H.matte(GC.poly, H.R(0.047, 0.034, 0.25, 0.01, 1), 0, -0.016, 0.012);
    H.matte(GC.poly, H.R(0.034, 0.016, 0.115, 0.006, 1), 0, -0.036, -0.085);
    for (let i = 0; i < 3; i++) H.matte(GC.poly2, H.B(0.036, 0.006, 0.016), 0, -0.045, -0.045 - i * 0.032);
    H.metal(GC.gun, H.R(0.042, 0.04, 0.085, 0.014, 2), 0, -0.052, -0.105);
    H.metal(GC.gun2, H.R(0.03, 0.03, 0.03, 0.01, 1), 0, -0.052, -0.062);
    H.lens(H.C(0.014, 0.014, 0.006, 10), 0, -0.052, -0.15, PI / 2);
    H.matte(GC.poly, H.R(0.052, 0.17, 0.084, 0.026, 2), 0, -0.13, 0.13, -0.2, 0, 0.01);
    for (const s of [-1, 1]) H.matte(GC.poly2, H.R(0.011, 0.125, 0.068, 0.007, 1), s * 0.028, -0.13, 0.13, -0.2, 0, 0.01);
    for (let i = 0; i < 5; i++) H.matte(GC.poly2, H.B(0.055, 0.006, 0.072), 0, -0.07 - i * 0.025, 0.115 - i * 0.006, -0.2);
    H.matte(GC.poly2, H.R(0.058, 0.022, 0.092, 0.01, 1), 0, -0.225, 0.165, -0.2);
    H.metal(GC.gun, H.T(0.032, 0.005, 6, 14, PI * 1.35), 0, -0.066, 0.018, 0, PI / 2, -0.3);
    H.metal(GC.steel, H.B(0.008, 0.037, 0.01), 0, -0.04, 0.03, -0.2);
    H.metal(GC.steel, H.R(0.022, 0.018, 0.022, 0.006, 1), -0.026, -0.038, 0.045);
    H.metal(GC.gun2, H.R(0.035, 0.018, 0.035, 0.008, 1), 0, 0.052, 0.075);
    H.metal(GC.gun, H.R(0.036, 0.02, 0.028, 0.008, 1), 0, 0.069, 0.075);
    H.metal(GC.steel, H.B(0.007, 0.008, 0.01), -0.011, 0.072, 0.062);
    H.metal(GC.steel, H.B(0.007, 0.008, 0.01), 0.011, 0.072, 0.062);
    H.metal(GC.gun, H.R(0.012, 0.021, 0.022, 0.006, 1), 0, 0.069, -0.19);
    H.metal(GC.steel, H.B(0.006, 0.006, 0.006), 0, 0.078, -0.198);
    // detail hero: ejection port, slide stop, mag release, dan garis slide
    H.metal(GC.steel, H.B(0.003, 0.017, 0.07), -0.0265, 0.045, -0.075);
    H.metal(GC.dark, H.B(0.002, 0.01, 0.055), -0.0285, 0.045, -0.075);
    H.metal(GC.steel, H.B(0.004, 0.008, 0.11), -0.0265, 0.018, -0.035);
    H.metal(GC.steel, H.C(0.007, 0.007, 0.008, 10), -0.026, -0.045, -0.11, 0, 0, PI / 2);
    addFPSHands(H, { rx: 0.02, ry: -0.112, rz: 0.132, lx: -0.042, ly: -0.128, lz: 0.068, lrx: -0.38, lrz: 0.48, lsEnd: [-0.36, -0.42, 0.32] });
    sightY = 0.079; muzzleZ = -0.272; flashY = 0.036;
  }

  const root = new THREE.Group();
  const inner = new THREE.Group();
  for (const g of buckets.values()) for (const geo of g) { if (!geo.attributes.normal) geo.computeVertexNormals(); }
  mergeBuckets(buckets, viewMaterials(), inner, { keepColor: ['metal', 'matte', 'wood'], castShadow: false, receiveShadow: false });
  root.add(inner);
  const flashMat = new THREE.SpriteMaterial({ map: getFlashTexture(), color: 0xffd9a0, transparent: true, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, toneMapped: false, opacity: 0 });
  const flash = new THREE.Sprite(flashMat);
  flash.position.set(0, flashY, muzzleZ);
  flash.scale.set(0.44, 0.44, 1); flash.visible = false; flash.renderOrder = 20;
  root.add(flash);
  return { group: root, inner, flash, sightY, muzzleZ };
}

export function createWeaponView(weaponId) {
  const map = { ss2: 'rifle', pm2: 'smg', spr2: 'dmr', mag4: 'shotgun', g2: 'pistol', knife: 'knife' };
  viewMaterials();
  const built = buildGun(map[weaponId] || 'rifle');
  const root = new THREE.Group();
  root.name = `weaponView:${weaponId}`;
  root.add(built.group);
  const inner = built.inner;
  return { root, inner, flash: built.flash, sightY: built.sightY, muzzleZ: built.muzzleZ };
}
