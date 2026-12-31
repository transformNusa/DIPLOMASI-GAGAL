// kit.js — material prosedural + MapBuilder untuk seluruh map DIPLOMASI GAGAL.
// Semua geometri statis digabung (merge) per material agar draw call tetap ringan.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { generateTextures } from './textures.js';

const D2R = Math.PI / 180;

/* ------------------------------------------------------------------ */
/*  Material definitions                                               */
/* ------------------------------------------------------------------ */
// tile = ukuran dunia (meter) untuk satu kali pengulangan tekstur.
// alpha = alphaTest untuk material foliage. cast=false untuk tanah/dasar.
export const MATERIAL_DEFS = {
  // --- permukaan tanah ---
  asphalt: { tex: 'asphalt', tile: 4.6, rough: 0.94, bump: 0.05, cast: false },
  asphaltWet: { tex: 'asphalt', tile: 5.2, rough: 0.42, metal: 0.05, bump: 0.03, color: 0xaab2b6, cast: false },
  dirt: { tex: 'dirt', tile: 4.8, rough: 0.97, bump: 0.045, cast: false },
  mud: { tex: 'mud', tile: 4.2, rough: 0.62, metal: 0.04, bump: 0.03, cast: false },
  riceSoil: { tex: 'mud', tile: 4.2, rough: 0.45, metal: 0.06, bump: 0.025, color: 0x93a08c, cast: false },
  grass: { tex: 'grass', tile: 3.6, rough: 0.96, bump: 0.03, cast: false },
  gravel: { tex: 'gravel', tile: 3.0, rough: 0.95, bump: 0.045, cast: false },
  sand: { tex: 'gravel', tile: 4, rough: 0.96, color: 0xe2c89a, bump: 0.03, cast: false },
  concreteGround: { tex: 'concrete', tile: 4.2, rough: 0.95, bump: 0.03, color: 0xd2cfc6, cast: false },
  concrete: { tex: 'concrete', tile: 2.6, rough: 0.95, bump: 0.04 },
  concreteDark: { tex: 'concrete', tile: 2.8, rough: 0.94, bump: 0.04, color: 0x8e8d88 },
  concreteRed: { tex: 'concrete', tile: 2.8, rough: 0.94, bump: 0.04, color: 0xb07a68 },
  // --- dinding ---
  plaster: { tex: 'plaster', tile: 2.8, rough: 0.94, bump: 0.025, color: 0xf1e4cc },
  plasterWhite: { tex: 'plaster', tile: 2.8, rough: 0.93, bump: 0.025, color: 0xf6f1e6 },
  plasterGreen: { tex: 'plaster', tile: 2.8, rough: 0.93, bump: 0.025, color: 0xa9c7b3 },
  plasterYellow: { tex: 'plaster', tile: 2.8, rough: 0.93, bump: 0.025, color: 0xe8c98b },
  plasterBlue: { tex: 'plaster', tile: 2.8, rough: 0.93, bump: 0.025, color: 0xa6c1d2 },
  plasterPink: { tex: 'plaster', tile: 2.8, rough: 0.93, bump: 0.025, color: 0xe2b3a3 },
  brick: { tex: 'brick', tile: 1.7, rough: 0.95, bump: 0.06 },
  brickDark: { tex: 'brick', tile: 1.7, rough: 0.95, bump: 0.06, color: 0x9c9088 },
  // --- kayu ---
  wood: { tex: 'wood', tile: 2.0, rough: 0.88, bump: 0.03 },
  woodDark: { tex: 'wood', tile: 2.0, rough: 0.88, bump: 0.03, color: 0x9a7a5e },
  woodRed: { tex: 'wood', tile: 2.0, rough: 0.85, bump: 0.03, color: 0xc0715a },
  woodPale: { tex: 'wood', tile: 2.0, rough: 0.88, bump: 0.03, color: 0xe2cfa8 },
  bamboo: { tex: 'wood', tile: 1.4, rough: 0.8, bump: 0.02, color: 0xd3cf86 },
  // --- atap & logam ---
  corrugated: { tex: 'corrugated', tile: 1.5, rough: 0.55, metal: 0.5, bump: 0.06 },
  corrugatedRust: { tex: 'corrugatedRust', tile: 1.7, rough: 0.82, metal: 0.22, bump: 0.06 },
  corrugatedDark: { tex: 'corrugated', tile: 1.5, rough: 0.6, metal: 0.45, bump: 0.06, color: 0x7d8385 },
  corrBlue: { tex: 'corrugated', tile: 1.5, rough: 0.62, metal: 0.42, bump: 0.06, color: 0x4a76a0 },
  corrRed: { tex: 'corrugated', tile: 1.5, rough: 0.62, metal: 0.42, bump: 0.06, color: 0x9c4236 },
  corrGreen: { tex: 'corrugated', tile: 1.5, rough: 0.62, metal: 0.42, bump: 0.06, color: 0x527650 },
  corrOrange: { tex: 'corrugated', tile: 1.5, rough: 0.62, metal: 0.42, bump: 0.06, color: 0xc06a2c },
  corrGrey: { tex: 'corrugated', tile: 1.5, rough: 0.58, metal: 0.5, bump: 0.06, color: 0x9aa0a3 },
  corrWhite: { tex: 'corrugated', tile: 1.5, rough: 0.64, metal: 0.35, bump: 0.06, color: 0xd2cfc4 },
  roofTile: { tex: 'roofTile', tile: 1.7, rough: 0.9, bump: 0.06 },
  roofTileDark: { tex: 'roofTile', tile: 1.7, rough: 0.9, bump: 0.06, color: 0x9b8a80 },
  roofGreen: { tex: 'roofTile', tile: 1.7, rough: 0.88, bump: 0.06, color: 0x8aa393 },
  steel: { tex: 'steel', tile: 1.6, rough: 0.52, metal: 0.68 },
  metalGray: { tex: 'steel', tile: 1.6, rough: 0.55, metal: 0.62, color: 0xa6acb0 },
  galvanized: { tex: 'metalPaint', tile: 1.6, rough: 0.46, metal: 0.68, color: 0xbcc4c7 },
  metalOlive: { tex: 'metalPaint', tile: 1.8, rough: 0.62, metal: 0.36, color: 0x646b4f },
  metalDark: { tex: 'metalPaint', tile: 1.6, rough: 0.52, metal: 0.58, color: 0x3a3f40 },
  metalCream: { tex: 'metalPaint', tile: 1.8, rough: 0.6, metal: 0.32, color: 0xd8cfb4 },
  paintBlue: { tex: 'metalPaint', tile: 2.4, rough: 0.62, metal: 0.32, color: 0x37618a },
  paintTeal: { tex: 'metalPaint', tile: 2.4, rough: 0.62, metal: 0.32, color: 0x3f7f83 },
  paintRed: { tex: 'metalPaint', tile: 2.4, rough: 0.62, metal: 0.32, color: 0x9a3a30 },
  paintGreen: { tex: 'metalPaint', tile: 2.4, rough: 0.62, metal: 0.32, color: 0x4d7350 },
  paintOrange: { tex: 'metalPaint', tile: 2.4, rough: 0.62, metal: 0.32, color: 0xc06c2e },
  paintYellow: { tex: 'metalPaint', tile: 2.4, rough: 0.62, metal: 0.32, color: 0xd2a53a },
  paintWhite: { tex: 'metalPaint', tile: 2.4, rough: 0.62, metal: 0.28, color: 0xdfdcd0 },
  paintBlack: { tex: 'metalPaint', tile: 2.0, rough: 0.55, metal: 0.42, color: 0x303334 },
  paintMaroon: { tex: 'metalPaint', tile: 2.4, rough: 0.62, metal: 0.32, color: 0x743b3d },
  // --- kain / terpal ---
  tarpBlue: { tex: 'tarp', tile: 2.6, rough: 0.8, color: 0x3f6f9c },
  tarpOrange: { tex: 'tarp', tile: 2.6, rough: 0.8, color: 0xd47030 },
  tarpGreen: { tex: 'tarp', tile: 2.6, rough: 0.8, color: 0x4a7b52 },
  tarpRed: { tex: 'tarp', tile: 2.6, rough: 0.8, color: 0xa83a31 },
  tarpYellow: { tex: 'tarp', tile: 2.6, rough: 0.8, color: 0xd9b452 },
  tarpCream: { tex: 'tarp', tile: 2.6, rough: 0.82, color: 0xcfc3a4 },
  tarpWhite: { tex: 'tarp', tile: 2.6, rough: 0.82, color: 0xe2e0d8 },
  camo: { tex: 'camo', tile: 1.0, rough: 0.93 },
  sandbag: { tex: 'sandbag', tile: 1.1, rough: 0.96, bump: 0.04 },
  hay: { tex: 'tarp', tile: 1.3, rough: 0.96, bump: 0.03, color: 0xd2b56f },
  bark: { tex: 'bark', tile: 1.1, rough: 0.96, bump: 0.03 },
  // --- polos ---
  water: { plain: true, water: true, color: 0x2f403b, rough: 0.08, metal: 0.5, cast: false },
  waterMuddy: { plain: true, water: true, color: 0x3c4638, rough: 0.12, metal: 0.38, cast: false },
  glass: { plain: true, color: 0x16242b, rough: 0.06, metal: 0.72 },
  glassLight: { plain: true, color: 0x51636a, rough: 0.08, metal: 0.65 },
  lineWhite: { plain: true, color: 0xd9d6ca, rough: 0.86, cast: false },
  lineYellow: { plain: true, color: 0xd3a324, rough: 0.86, cast: false },
  lineRed: { plain: true, color: 0x9c3c32, rough: 0.86, cast: false },
  black: { plain: true, color: 0x121313, rough: 0.92 },
  rubber: { plain: true, color: 0x17191a, rough: 0.96 },
  rope: { plain: true, color: 0x9a8964, rough: 0.96 },
  terracotta: { plain: true, color: 0xa35a3e, rough: 0.9 },
  flagRed: { plain: true, color: 0xc0142c, rough: 0.82 },
  flagWhite: { plain: true, color: 0xeeeae0, rough: 0.82 },
  concretePlain: { plain: true, color: 0x8f8d86, rough: 0.94 },
  // --- emissive (MeshBasicMaterial) ---
  lampWarm: { basic: true, color: 0xffc57a, cast: false, receive: false },
  lampWhite: { basic: true, color: 0xf2ecd8, cast: false, receive: false },
  lampRed: { basic: true, color: 0xff3a2c, cast: false, receive: false },
  lampGreen: { basic: true, color: 0x35cf74, cast: false, receive: false },
  lampAmber: { basic: true, color: 0xffa21f, cast: false, receive: false },
  lampCyan: { basic: true, color: 0x63d4e2, cast: false, receive: false },
  windowLit: { basic: true, color: 0xc99a5e, receive: false },
  windowLitCool: { basic: true, color: 0x8fa3ad, receive: false },
  // --- foliage (alphaTest, UV 0..1 card) ---
  leafPalm: { tex: 'leafPalm', alpha: 0.38, tile: 0, rough: 0.86, side: 'double' },
  leafBanana: { tex: 'leafBanana', alpha: 0.38, tile: 0, rough: 0.84, side: 'double' },
  leafTree: { tex: 'leafTree', alpha: 0.4, tile: 0, rough: 0.88, side: 'double' },
  grassTuft: { tex: 'grassTuft', alpha: 0.4, tile: 0, rough: 0.92, side: 'double', cast: false },
  riceTuft: { tex: 'riceTuft', alpha: 0.38, tile: 0, rough: 0.9, side: 'double', cast: false },
};

export const DEFAULT_ENV = {
  skyTop: 0x2a4568,
  skyHorizon: 0xd9b18a,
  skyGround: 0x6d6152,
  sunDir: [-0.55, 0.38, 0.74], // arah MENUJU matahari (dinormalisasi otomatis)
  sunColor: 0xffd0a0,
  sunIntensity: 3.2,
  hemiSky: 0x9db6d8,
  hemiGround: 0x6d5e4c,
  hemiIntensity: 0.62,
  fogColor: 0xc9aa8e,
  fogDensity: 0.011,
  exposure: 1.02,
  cloudiness: 0.45,
  cloudColor: 0xfff2e2,
  shadowOpacity: 1.0,
};

/* ------------------------------------------------------------------ */
/*  Kit singleton                                                      */
/* ------------------------------------------------------------------ */

let KIT = null;

export function getKit() {
  if (KIT) return KIT;
  const textures = generateTextures();
  const materials = {};
  for (const [name, def] of Object.entries(MATERIAL_DEFS)) {
    let m;
    if (def.basic) {
      m = new THREE.MeshBasicMaterial({ color: def.color ?? 0xffffff });
    } else if (def.water) {
      m = new THREE.MeshPhysicalMaterial({
        color: def.color ?? 0x2f403b, roughness: 0.16, metalness: 0.06,
        normalMap: textures.waterNormal, normalScale: new THREE.Vector2(0.7, 0.7),
        transparent: true, opacity: 0.84, depthWrite: true,
        clearcoat: 0.85, clearcoatRoughness: 0.08, envMapIntensity: 1.2,
      });
    } else {
      m = new THREE.MeshStandardMaterial({
        color: def.color ?? 0xffffff,
        roughness: def.rough ?? 0.9,
        metalness: def.metal ?? 0,
        side: def.side === 'double' ? THREE.DoubleSide : THREE.FrontSide,
      });
      if (def.plain) {
        // tanpa tekstur
      } else if (def.tex) {
        const t = textures[def.tex];
        m.map = t;
        if (def.bump) { m.bumpMap = t; m.bumpScale = def.bump; }
        if (def.alpha === undefined && textures.rough) m.roughnessMap = textures.rough;
        if (def.alpha !== undefined && def.alpha !== false) {
          m.alphaTest = def.alpha;
          m.transparent = false;
          m.side = THREE.DoubleSide;
        }
      }
    }
    m.name = name;
    m.userData = { tile: def.tile ?? 1, cast: def.cast !== false, receive: def.receive !== false, def, shared: true, water: !!def.water };
    materials[name] = m;
  }
  KIT = { textures, materials };
  return KIT;
}

/* ------------------------------------------------------------------ */
/*  Geometry helpers                                                   */
/* ------------------------------------------------------------------ */

function remapBoxUV(geo, tile) {
  if (!tile) return;
  const pos = geo.attributes.position, nor = geo.attributes.normal, uv = geo.attributes.uv;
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

function remapPlaneUV(geo, tile) {
  if (!tile) return;
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / tile, pos.getZ(i) / tile);
  uv.needsUpdate = true;
}

function remapCylUV(geo, tile, r, h) {
  if (!tile) return;
  const uv = geo.attributes.uv;
  const su = (Math.PI * 2 * r) / tile, sv = h / tile;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  uv.needsUpdate = true;
}

function makeRng(seed) {
  let s = seed | 0;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) | 0; return (s >>> 0) / 4294967295; };
}

/* ------------------------------------------------------------------ */
/*  MapBuilder                                                         */
/* ------------------------------------------------------------------ */

export class MapBuilder {
  constructor(id, meta = {}) {
    this.id = id;
    this.meta = meta;
    const kit = getKit();
    this.materials = kit.materials;
    this.textures = kit.textures;
    this.buckets = new Map();       // materialName -> BufferGeometry[]
    this.instances = new Map();     // materialName -> Matrix4[] (foliage scatter)
    this.extras = new THREE.Group();
    this.extras.name = 'extras';
    this.colliders = [];
    this.navBlocks = [];
    this.spawns = { garuda: [], naga: [] };
    this.hotspots = [];
    this.objectives = { bomb: [], zones: [] };
    this.bounds = null;
    this.env = { ...DEFAULT_ENV };
    this.owned = [];                 // material / texture milik map (di-dispose saat unload)
    this._signSeed = 1;
    this.setBounds(-28, 28, -28, 28);
  }

  _mat(name) {
    const m = this.materials[name];
    if (!m) throw new Error(`[kit] material tidak dikenal: "${name}" (map ${this.id})`);
    return m;
  }

  _bucket(matName) {
    this._mat(matName);
    let arr = this.buckets.get(matName);
    if (!arr) { arr = []; this.buckets.set(matName, arr); }
    return arr;
  }

  _assertNums(...vals) {
    for (const v of vals) if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error(`[kit] nilai bukan angka valid: ${vals.join(', ')} (map ${this.id})`);
  }

  _push(geo, matName, x, yCenter, z, opts = {}) {
    const arr = this._bucket(matName);
    const rotY = opts.rotY || 0, rx = opts.rx || 0, rz = opts.rz || 0;
    if (rx || rotY || rz) {
      const e = new THREE.Euler(rx, rotY, rz, 'YXZ');
      const q = new THREE.Quaternion().setFromEuler(e);
      const m4 = new THREE.Matrix4().compose(new THREE.Vector3(x, yCenter, z), q, new THREE.Vector3(1, 1, 1));
      geo.applyMatrix4(m4);
    } else {
      geo.translate(x, yCenter, z);
    }
    arr.push(geo);
  }

  _padCollider(x, z, y, w, h, d, rotY = 0, tag = 'solid') {
    const c = Math.abs(Math.cos(rotY)), s = Math.abs(Math.sin(rotY));
    const hx = (w * c + d * s) / 2, hz = (w * s + d * c) / 2;
    this.colliders.push({ minX: x - hx, maxX: x + hx, minZ: z - hz, maxZ: z + hz, minY: y, maxY: y + h, tag });
  }

  /* ---------- primitif ---------- */

  /** Balok padat (collider default AKTIF). y = alas (bawah) balok. */
  box(w, h, d, mat, x, z, y = 0, opts = {}) {
    this._assertNums(w, h, d, x, z, y);
    if (w <= 0 || h <= 0 || d <= 0) throw new Error(`[kit] box ${mat} ukuran tidak valid (${w},${h},${d}) di (${x},${z}) map ${this.id}`);
    const m = this._mat(mat);
    const tile = m.userData.tile;
    const geo = new THREE.BoxGeometry(w, h, d);
    geo.clearGroups();
    remapBoxUV(geo, tile);
    this._push(geo, mat, x, y + h / 2, z, opts);
    if (opts.noCol !== true) this._padCollider(x, z, y, w, h, d, opts.rotY || 0, opts.tag || 'solid');
  }

  /** Balok dekoratif (collider default NONAKTIF; set opts.col=true untuk collider). */
  deco(w, h, d, mat, x, z, y = 0, opts = {}) {
    this._assertNums(w, h, d, x, z, y);
    const m = this._mat(mat);
    const tile = m.userData.tile;
    const geo = new THREE.BoxGeometry(w, h, d);
    geo.clearGroups();
    remapBoxUV(geo, tile);
    this._push(geo, mat, x, y + h / 2, z, opts);
    if (opts.col === true) this._padCollider(x, z, y, w, h, d, opts.rotY || 0, opts.tag || 'solid');
  }

  /** Silinder/kerucut terpotong. y = alas. collider default NONAKTIF (set collider:true). */
  cyl(rt, rb, h, mat, x, z, y = 0, opts = {}) {
    this._assertNums(rt, rb, h, x, z, y);
    const m = this._mat(mat);
    const tile = m.userData.tile;
    const geo = new THREE.CylinderGeometry(rt, rb, h, opts.seg || 14, 1, false);
    geo.clearGroups();
    remapCylUV(geo, tile, Math.max(rt, rb), h);
    this._push(geo, mat, x, y + h / 2, z, opts);
    if (opts.collider === true || opts.col === true) {
      const r = Math.max(rt, rb);
      this.colliders.push({ minX: x - r, maxX: x + r, minZ: z - r, maxZ: z + r, minY: y, maxY: y + h, tag: opts.tag || 'solid' });
    }
  }

  /** Bidang horizontal (menghadap ke atas). y = ketinggian. */
  plane(w, d, mat, x, z, y = 0.01, opts = {}) {
    this._assertNums(w, d, x, z, y);
    const m = this._mat(mat);
    const tile = m.userData.tile;
    const geo = new THREE.PlaneGeometry(w, d);
    geo.rotateX(-Math.PI / 2);
    geo.clearGroups();
    remapPlaneUV(geo, tile);
    this._push(geo, mat, x, y, z, { rotY: opts.rotY || 0 });
  }

  /** Permukaan tanah (alias plane dengan y default 0). */
  ground(w, d, mat, x = 0, z = 0, y = 0) {
    this.plane(w, d, mat, x, z, y, {});
  }

  /** Kartu ber-UV 0..1 (untuk foliage alpha). (x,y,z) = pusat kartu. */
  card(w, h, mat, x, y, z, opts = {}) {
    this._assertNums(w, h, x, y, z);
    this._mat(mat);
    const rotY = opts.rotY || 0, rx = opts.rx || 0, rz = opts.rz || 0;
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, rotY, rz, 'YXZ'));
    const m4 = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(w, h, 1));
    let arr = this.instances.get(mat);
    if (!arr) { arr = []; this.instances.set(mat, arr); }
    arr.push(m4);
  }

  /** Collider tak terlihat. y = alas. */
  collider(w, d, h, x, z, y = 0, opts = {}) {
    this._assertNums(w, d, h, x, z, y);
    this.colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, minY: y, maxY: y + h, tag: opts.tag || 'invisible' });
  }

  /** Tandai area agar tidak dilalui bot (tanpa collider; pemain tetap bisa masuk). */
  navBlock(x, z, w, d) {
    this.navBlocks.push({ x, z, w, d });
  }

  /* ---------- lingkungan / gameplay ---------- */

  setEnv(partial) {
    for (const k of Object.keys(partial)) {
      if (!(k in DEFAULT_ENV)) throw new Error(`[kit] kunci env tidak dikenal: ${k} (map ${this.id})`);
    }
    Object.assign(this.env, partial);
  }

  setBounds(minX, maxX, minZ, maxZ) {
    this._assertNums(minX, maxX, minZ, maxZ);
    this.bounds = { minX, maxX, minZ, maxZ };
  }

  addSpawn(team, x, z) {
    if (!this.spawns[team]) throw new Error(`[kit] tim tidak dikenal: ${team}`);
    this._assertNums(x, z);
    this.spawns[team].push({ x, z });
  }
  spawn(team, x, z) { this.addSpawn(team, x, z); }

  /** Titik panas tempat bot berpatroli/berkumpul. */
  hotspot(x, z, r = 5) { this._assertNums(x, z, r); this.hotspots.push({ x, z, r }); }

  /**
   * Titik objektif mode (bom / wilayah). `kind`: 'bomb' | 'zones'.
   * Koordinat harus berada di area terbuka; engine akan snap ke sel nav bebas terdekat.
   */
  objective(kind, x, z, label = null, r = null) {
    if (!this.objectives[kind]) throw new Error(`[kit] jenis objektif tidak dikenal: "${kind}"`);
    this._assertNums(x, z);
    if (r != null) this._assertNums(r);
    this.objectives[kind].push({ x, z, label: label || null, r });
  }

  /* ---------- papan nama ---------- */

  sign(text, opts = {}) {
    const w = opts.w ?? 3, h = opts.h ?? 0.8;
    const x = opts.x ?? 0, y = opts.y ?? 1.6, z = opts.z ?? 0;
    this._assertNums(w, h, x, y, z);
    const lines = String(text).split('\n');
    const pxW = Math.min(1024, Math.max(192, Math.round(w * 150)));
    const pxH = Math.max(40, Math.round(pxW * (h / w)));
    const cv = document.createElement('canvas');
    cv.width = pxW; cv.height = pxH;
    const ctx = cv.getContext('2d');
    const bg = opts.bg ?? '#e6dfcd', fg = opts.fg ?? '#23261f';
    ctx.fillStyle = bg; ctx.fillRect(0, 0, pxW, pxH);
    // garis tepi
    const borderCol = opts.border ?? 'rgba(30,32,26,0.75)';
    if (opts.border !== false) {
      ctx.strokeStyle = borderCol; ctx.lineWidth = Math.max(2, pxH * 0.035);
      ctx.strokeRect(pxH * 0.055, pxH * 0.055, pxW - pxH * 0.11, pxH - pxH * 0.11);
    }
    // teks
    const family = opts.font || 'Barlow Condensed';
    const weight = opts.weight || 800;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const padX = pxW * 0.08, padY = pxH * 0.1;
    let size = Math.floor((pxH - padY * 2) / lines.length * 0.82);
    ctx.font = `${weight} ${size}px "${family}", "Arial Narrow", sans-serif`;
    try { ctx.letterSpacing = `${Math.round(size * 0.035)}px`; } catch { /* dukungan lama */ }
    let maxW = 0;
    for (const ln of lines) maxW = Math.max(maxW, ctx.measureText(ln).width);
    if (maxW > pxW - padX * 2) {
      size = Math.floor(size * (pxW - padX * 2) / maxW);
      ctx.font = `${weight} ${size}px "${family}", "Arial Narrow", sans-serif`;
    }
    ctx.fillStyle = opts.fg2 || fg;
    const lh = (pxH - padY * 2) / lines.length;
    lines.forEach((ln, i) => {
      ctx.fillStyle = (i === 1 && opts.fg2) ? opts.fg2 : fg;
      ctx.fillText(ln, pxW / 2, padY + lh * (i + 0.5) + size * 0.02);
    });
    // efek kotor/usang agar tidak terlihat seperti stiker digital
    const rng = makeRng((opts.seed ?? this._signSeed++) * 7919 + text.length * 131);
    const dirt = opts.distress ?? 0.55;
    if (dirt > 0) {
      for (let i = 0; i < Math.round(24 * dirt); i++) {
        ctx.fillStyle = `rgba(40,36,28,${0.035 + rng() * 0.08 * dirt})`;
        const sw = pxW * (0.015 + rng() * 0.09), sh = pxH * (0.02 + rng() * 0.4);
        ctx.fillRect(rng() * pxW, rng() * pxH, sw, sh);
      }
      for (let i = 0; i < 8; i++) {
        ctx.strokeStyle = `rgba(230,225,210,${0.06 + rng() * 0.1})`;
        ctx.lineWidth = 1 + rng() * 2;
        const sx = rng() * pxW, sy = rng() * pxH;
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + (rng() - 0.5) * pxW * 0.3, sy + (rng() - 0.5) * pxH * 0.3); ctx.stroke();
      }
    }
    if (opts.accent) {
      ctx.fillStyle = opts.accent;
      ctx.fillRect(pxH * 0.055, pxH * 0.055, pxW - pxH * 0.11, Math.max(4, pxH * 0.06));
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const material = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.82, metalness: 0.02, side: THREE.DoubleSide });
    material.userData.owned = true;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
    mesh.position.set(x, y, z);
    mesh.rotation.y = opts.rotY || 0;
    mesh.castShadow = false; mesh.receiveShadow = true;
    mesh.name = 'sign';
    this.extras.add(mesh);
    this.owned.push(material, tex, mesh.geometry);
    return mesh;
  }

  /** Bendera merah-putih di tiang. (x,z) = posisi tiang. */
  flag(x, z, y = 0, opts = {}) {
    const h = opts.h ?? 4.6, s = opts.s ?? 1, rotY = opts.rotY || 0;
    this.cyl(0.035 * s, 0.05 * s, h, opts.pole || 'metalGray', x, z, y, { seg: 8 });
    // arah kibaran lokal +X diputar rotY
    const c = Math.cos(rotY), sn = Math.sin(rotY);
    const off = 0.78 * s;
    const fx = x + c * off, fz = z - sn * off;
    const cw = 1.5 * s, ch = 0.5 * s, th = 0.025;
    this.deco(cw, ch, th, 'flagRed', fx, fz, y + h - 1.08 * s, { rotY });
    this.deco(cw, ch, th, 'flagWhite', fx, fz, y + h - 0.58 * s, { rotY });
  }

  /* ---------- finalisasi ---------- */

  finalize() {
    const kit = getKit();
    const root = new THREE.Group();
    root.name = `map:${this.id}`;
    const mergedGeos = [];
    for (const [matName, list] of this.buckets) {
      if (!list.length) continue;
      const material = kit.materials[matName];
      const merged = mergeGeometries(list, false);
      if (!merged) throw new Error(`[kit] gagal merge material "${matName}" (map ${this.id})`);
      merged.computeBoundingSphere();
      const mesh = new THREE.Mesh(merged, material);
      mesh.name = `m:${matName}`;
      mesh.castShadow = material.userData.cast;
      mesh.receiveShadow = material.userData.receive;
      mesh.matrixAutoUpdate = false;
      mesh.updateMatrix();
      root.add(mesh);
      mergedGeos.push(merged);
      for (const g of list) g.dispose();
    }
    root.add(this.extras);
    // sebaran dedaunan/rumput sebagai InstancedMesh (hemat draw call & memori)
    for (const [matName, matrices] of this.instances) {
      if (!matrices.length) continue;
      const material = kit.materials[matName];
      const geo = new THREE.PlaneGeometry(1, 1);
      geo.clearGroups();
      const inst = new THREE.InstancedMesh(geo, material, matrices.length);
      for (let i = 0; i < matrices.length; i++) inst.setMatrixAt(i, matrices[i]);
      inst.instanceMatrix.needsUpdate = true;
      inst.computeBoundingSphere?.();
      inst.name = `i:${matName}`;
      inst.castShadow = material.userData.cast;
      inst.receiveShadow = material.userData.receive;
      inst.matrixAutoUpdate = false; inst.updateMatrix();
      root.add(inst);
      mergedGeos.push(geo);
    }
    this.instances.clear();
    this.buckets.clear();

    // fallback spawn & hotspot agar map tidak pernah gagal total
    if (this.spawns.garuda.length < 3 || this.spawns.naga.length < 3) {
      const b = this.bounds;
      console.warn(`[kit] map ${this.id}: spawn kurang, memakai fallback.`);
      const zs = b.maxZ - 4, zn = b.minZ + 4, cx = (b.minX + b.maxX) / 2;
      for (let i = 0; i < 5; i++) {
        const ox = cx + (i - 2) * 2.4;
        this.spawns.garuda.push({ x: ox, z: zs });
        this.spawns.naga.push({ x: ox, z: zn });
      }
    }
    if (!this.hotspots.length) {
      this.hotspots.push({ x: 0, z: 0, r: 6 }, { x: -10, z: -8, r: 5 }, { x: 10, z: 8, r: 5 }, { x: 10, z: -8, r: 5 }, { x: -10, z: 8, r: 5 });
    }

    const colliders = this.colliders;
    const extras = this.extras;
    const map = {
      id: this.id,
      meta: this.meta,
      root,
      colliders,
      navBlocks: this.navBlocks,
      bounds: this.bounds,
      spawns: this.spawns,
      hotspots: this.hotspots,
      objectives: this.objectives,
      env: this.env,
      mergedGeos,
      dispose() {
        root.removeFromParent();
        for (const g of mergedGeos) g.dispose();
        for (const o of this._owned || []) o.dispose?.();
        // ekstra milik map (sign)
        for (const child of extras.children) { child.geometry?.dispose?.(); }
      },
      _owned: this.owned,
    };
    return map;
  }
}

export { D2R };
