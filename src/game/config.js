// config.js — konstanta gameplay DIPLOMASI GAGAL.
// Semua nama senjata, satuan, dan skuad adalah fiksi operasi dalam universe game.

export const BUILD = '0.3.0';
export const SCORE_LIMIT = 20;
export const MATCH_TIME = 360;
export const RESPAWN_TIME = 4.5;
export const ALLY_COUNT = 3;
export const ENEMY_COUNT = 4;

export const TEAM = {
  garuda: { id: 'garuda', label: 'GARUDA', long: 'SATUAN GARUDA', color: '#8ed0a0', css: 'garuda' },
  naga: { id: 'naga', label: 'NAGA', long: 'KOALISI NAGA', color: '#e26955', css: 'naga' },
};

export const WEAPON_ORDER = ['ss2', 'pm2', 'spr2', 'mag4'];

export const WEAPONS = {
  ss2: {
    id: 'ss2', type: 'primary', model: 'rifle',
    name: 'SS2-V5', fullName: 'SENAPAN SERBU SS2-V5', role: 'SENAPAN SERBU', caliber: '5,56 × 45 MM',
    desc: 'Seimbang di segala jarak. Pilihan standar tim penyerang untuk operasi perkampungan dan kawasan industri.',
    damage: 25, headMult: 1.85, rpm: 680, auto: true, pellets: 1,
    spread: 0.014, adsSpread: 0.0032, bloom: 0.0042, maxBloom: 0.028, moveSpread: 0.012,
    recoilPitch: 0.0092, recoilYaw: 0.0036, adsFov: 52, adsSpeed: 13,
    mag: 30, reserve: 150, reload: 2.25, range: 95, falloffStart: 30, falloffEnd: 70, falloffMin: 0.62,
    loudness: 1.0, stats: { damage: 7, rate: 8, range: 8, control: 6 },
    tint: 0x30352f, accent: 0x6e735a,
  },
  pm2: {
    id: 'pm2', type: 'primary', model: 'smg',
    name: 'PM2-V2', fullName: 'SENAPAN MESIN PM2-V2', role: 'SENAPAN MESIN RINGAN', caliber: '9 × 19 MM',
    desc: 'Kadence tinggi dan sangat lincah di gang sempit. Efektif hingga jarak menengah, lemah di lintasan terbuka.',
    damage: 18, headMult: 1.6, rpm: 840, auto: true, pellets: 1,
    spread: 0.017, adsSpread: 0.005, bloom: 0.0048, maxBloom: 0.034, moveSpread: 0.008,
    recoilPitch: 0.0066, recoilYaw: 0.0042, adsFov: 60, adsSpeed: 15,
    mag: 32, reserve: 160, reload: 2.05, range: 55, falloffStart: 16, falloffEnd: 38, falloffMin: 0.48,
    loudness: 0.85, stats: { damage: 5, rate: 10, range: 5, control: 7 },
    tint: 0x222622, accent: 0x565d4b,
  },
  spr2: {
    id: 'spr2', type: 'primary', model: 'dmr',
    name: 'SPR-2', fullName: 'SENAPAN PENEMBAK JITU SPR-2', role: 'SENAPAN TEMBAK JITU', caliber: '7,62 × 51 MM',
    desc: 'Satu peluru, satu masalah. Tempatkan bidikan dengan tenang; recoil besar menghukum tembakan cepat.',
    damage: 58, headMult: 2.0, rpm: 220, auto: false, pellets: 1,
    spread: 0.019, adsSpread: 0.0012, bloom: 0.012, maxBloom: 0.04, moveSpread: 0.028,
    recoilPitch: 0.028, recoilYaw: 0.0075, adsFov: 34, adsSpeed: 10,
    mag: 10, reserve: 60, reload: 2.55, range: 140, falloffStart: 70, falloffEnd: 130, falloffMin: 0.8,
    loudness: 1.2, stats: { damage: 10, rate: 3, range: 10, control: 4 }, scope: true,
    tint: 0x2d2c27, accent: 0x62543d,
  },
  mag4: {
    id: 'mag4', type: 'primary', model: 'shotgun',
    name: 'MAG-4', fullName: 'SENAPAN GAJAH MAG-4', role: 'SENAPAN PIMPA', caliber: '12 GAUGE',
    desc: 'Menyapu ruangan dalam satu tarikan picu. Mematikan di jarak dekat, hampir tidak berguna di ujung jalan.',
    damage: 13, headMult: 1.4, rpm: 72, auto: false, pellets: 9,
    spread: 0.058, adsSpread: 0.044, bloom: 0.016, maxBloom: 0.03, moveSpread: 0.01,
    recoilPitch: 0.04, recoilYaw: 0.008, adsFov: 62, adsSpeed: 12,
    mag: 6, reserve: 42, reload: 2.8, range: 30, falloffStart: 7, falloffEnd: 24, falloffMin: 0.18,
    loudness: 1.25, stats: { damage: 9, rate: 2, range: 2, control: 3 },
    tint: 0x292622, accent: 0x6a5941,
  },
  g2: {
    id: 'g2', type: 'sidearm', model: 'pistol',
    name: 'G2 ELANG', fullName: 'PISTOL G2 ELANG', role: 'SENJATA SEKUNDER', caliber: '9 × 19 MM',
    desc: 'Cadangan yang selalu ada. Akurat, ringan, dan bisa diandalkan saat senjata utama kehabisan peluru.',
    damage: 24, headMult: 2.0, rpm: 380, auto: false, pellets: 1,
    spread: 0.016, adsSpread: 0.0045, bloom: 0.008, maxBloom: 0.035, moveSpread: 0.01,
    recoilPitch: 0.015, recoilYaw: 0.0048, adsFov: 62, adsSpeed: 17,
    mag: 15, reserve: 75, reload: 1.65, range: 50, falloffStart: 18, falloffEnd: 40, falloffMin: 0.55,
    loudness: 0.75, stats: { damage: 6, rate: 5, range: 5, control: 7 },
    tint: 0x242624, accent: 0x4a4d46,
  },
  knife: {
    id: 'knife', type: 'melee', model: 'knife',
    name: 'PISAU K-1', fullName: 'PISAU TEMPUR K-1', role: 'SENJATA MELEE', caliber: 'BAJA 18 CM',
    desc: 'Pisau tempur untuk pertempuran jarak sangat dekat. Senyap, cepat, dan selalu tersedia sebagai cadangan terakhir.',
    damage: 85, headMult: 1.5, rpm: 130, auto: true, pellets: 0, melee: true,
    spread: 0, adsSpread: 0, bloom: 0, maxBloom: 0, moveSpread: 0,
    recoilPitch: 0, recoilYaw: 0, adsFov: 75, adsSpeed: 14,
    mag: 0, reserve: 0, reload: 0, range: 2.35, falloffStart: 2.4, falloffEnd: 2.4, falloffMin: 1,
    loudness: 0.12, stats: { damage: 9, rate: 4, range: 1, control: 10 },
    tint: 0x4a4d46, accent: 0x9aa0a0,
  },
};

export const DIFFICULTY = {
  rekrut: {
    id: 'rekrut', label: 'REKRUT', code: '01', desc: 'Bot ragu, jarang membidik kepala, dan lambat bereaksi.',
    reaction: 0.85, aimError: 0.055, damageMul: 0.6, burstMin: 2, burstMax: 3, gapMin: 0.9, gapMax: 1.7,
    speedMul: 0.78, sight: 25, hpMul: 0.9, aggression: 0.55, grenadeChance: 0.04,
  },
  reguler: {
    id: 'reguler', label: 'REGULER', code: '02', desc: 'Tantangan seimbang. Bot bekerja dalam kelompok dan memanfaatkan perlindungan.',
    reaction: 0.52, aimError: 0.034, damageMul: 0.82, burstMin: 3, burstMax: 5, gapMin: 0.55, gapMax: 1.15,
    speedMul: 0.92, sight: 32, hpMul: 1.0, aggression: 0.7, grenadeChance: 0.1,
  },
  veteran: {
    id: 'veteran', label: 'VETERAN', code: '03', desc: 'Reaksi cepat, tembakan presisi, dan sering memotong jalur flank Anda.',
    reaction: 0.32, aimError: 0.021, damageMul: 1.0, burstMin: 4, burstMax: 6, gapMin: 0.38, gapMax: 0.8,
    speedMul: 1.0, sight: 40, hpMul: 1.1, aggression: 0.86, grenadeChance: 0.18,
  },
  elit: {
    id: 'elit', label: 'ELIT', code: '04', desc: 'Hanya untuk yang sudah hafal peta. Bot hampir tidak memberi ampun.',
    reaction: 0.2, aimError: 0.012, damageMul: 1.18, burstMin: 5, burstMax: 8, gapMin: 0.25, gapMax: 0.52,
    speedMul: 1.08, sight: 48, hpMul: 1.2, aggression: 1.0, grenadeChance: 0.26,
  },
};

export const SQUAD = {
  garuda: ['KAPTEN ELANG', 'PRATU BAYU', 'PRATU SENA', 'SERKA DARMA'],
  naga: ['SERSAN WIRA', 'PRATU JAYA', 'PRATU RAKA', 'KOPRAL TEGAR', 'PRATU BARA'],
};

/**
 * Mode permainan. `scores` di engine memiliki arti berbeda per mode:
 *  - operasi : eliminasi (0..limit)
 *  - bom     : ronde yang dimenangkan (0..limit)
 *  - wilayah : sisa wilayah/poin (limit..0)
 */
export const MODE_ORDER = ['operasi', 'bom', 'wilayah'];
export const MODES = {
  operasi: {
    id: 'operasi', code: '01', name: 'OPERASI GARUDA', short: 'ELIMINASI', tag: 'BOT SKIRMISH',
    briefTitle: 'OPERASI GARUDA',
    desc: 'Tim pertama yang mencapai 20 eliminasi dalam 6 menit menguasai sektor. Operator yang gugur pulih kembali.',
    format: '4 VS 4 — BOT SKIRMISH', duration: '6 MENIT / 20 ELIMINASI', respawn: true, respawnLabel: '4,5 DETIK',
    type: 'eliminasi', limit: 20, time: 360, scoreLabel: 'ELIMINASI', scoreWord: 'eliminasi',
    objective: 'ELIMINASI 20 LAWAN UNTUK MENGUASAI SEKTOR',
  },
  bom: {
    id: 'bom', code: '02', name: 'SABOTASE BOM', short: 'BOM', tag: 'SATU NYAWA',
    briefTitle: 'SABOTASE BOM',
    desc: 'Satu nyawa per ronde — yang gugur tidak kembali sampai ronde berikutnya dan hanya bisa menonton sisa pasukan. Satu penyerang membawa bom; jika gugur, bom jatuh dan bisa diambil rekannya. Pasang di situs A/B, tim bertahan menjinakkannya. Sisi berganti tiap ronde; pertama meraih 3 ronde menang.',
    format: '4 VS 4 — SATU NYAWA / RONDE', duration: 'RONDE 100 DETIK + BOM 35 DETIK', respawn: false, respawnLabel: 'TIDAK ADA (PER RONDE)',
    type: 'bom', limit: 3, time: 100, scoreLabel: 'RONDE', scoreWord: 'ronde',
    objective: 'BAWA BOM, PASANG DI SITUS A/B',
    roundsToWin: 3, roundTime: 100, bombTime: 35, plantTime: 3.0, defuseTime: 5.0, bombRadius: 3.2,
  },
  wilayah: {
    id: 'wilayah', code: '03', name: 'REBUTAN WILAYAH', short: 'WILAYAH', tag: 'KUASAI ZONA',
    briefTitle: 'REBUTAN WILAYAH',
    desc: 'Tiga titik bendera (A/B/C). Zona hanya dikuasai selama ada anggota tim yang bertahan di dalamnya; jika tim meninggalkan lokasi, bendera langsung lepas. Kuasai zona untuk menguras wilayah musuh sampai waktu habis.',
    format: '4 VS 4 — 3 ZONA REBUTAN', duration: '5 MENIT / WILAYAH 200', respawn: true, respawnLabel: '4,5 DETIK',
    type: 'wilayah', limit: 200, time: 300, scoreLabel: 'WILAYAH', scoreWord: 'wilayah',
    objective: 'TAHAN BENDERA — JANGAN TINGGALKAN ZONA',
    zones: 3, zoneRadius: 3.6, captureTime: 4.0, drainPerZone: 1.15,
  },
};

export const DEFAULT_SETTINGS = {
  sensitivity: 1.0,
  fov: 78,
  volume: 0.7,
  quality: 'sedang',
  difficulty: 'reguler',
  invertY: false,
  showFps: false,
  blood: true,
  shake: true,
  crosshairColor: 'amber',
};

export const SETTINGS_KEY = 'dg_settings_v1';
export const PROFILE_KEY = 'dg_profile_v1';

export function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch { return { ...DEFAULT_SETTINGS }; }
}

export function saveSettings(settings) {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch { /* penyimpanan diblokir */ }
}

export function loadProfile() {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (raw) return { wins: 0, matches: 0, kills: 0, bestStreak: 0, ...JSON.parse(raw) };
  } catch { /* abaikan */ }
  return { wins: 0, matches: 0, kills: 0, bestStreak: 0 };
}

export function saveProfile(profile) {
  try { localStorage.setItem(PROFILE_KEY, JSON.stringify(profile)); } catch { /* abaikan */ }
}

export const KEYBINDS = [
  ['W A S D', 'Bergerak'],
  ['MOUSE', 'Membidik'],
  ['KIRI', 'Tembak'],
  ['KANAN', 'Bidik (ADS)'],
  ['R', 'Isi ulang'],
  ['1 / 2 / 3', 'Senjata utama / sekunder / pisau'],
  ['G', 'Lempar granat'],
  ['F', 'Tahan: pasang / jinakkan bom'],
  ['SHIFT', 'Lari'],
  ['C', 'Jongkok'],
  ['SPASI', 'Lompat / lompat ganda'],
  ['Q / E', 'Miring kiri / kanan'],
  ['TAB', 'Papan skor'],
  ['ESC', 'Jeda'],
];
