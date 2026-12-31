// ui.js — seluruh antarmuka DIPLOMASI GAGAL: menu, briefing, HUD, jeda, hasil, pengaturan.
import { MAP_META, MAP_ORDER } from './world/maps/index.js';
import { WEAPONS, WEAPON_ORDER, DIFFICULTY, KEYBINDS, DEFAULT_SETTINGS, loadProfile, MODES, MODE_ORDER, TEAM } from './game/config.js';

const $id = (id) => document.getElementById(id);
const pad2 = (n) => String(n).padStart(2, '0');
const fmtTime = (sec) => { const s = Math.max(0, Math.ceil(sec)); return `${pad2(Math.floor(s / 60))}:${pad2(s % 60)}`; };
const fmtDur = (sec) => { const s = Math.max(0, Math.round(sec)); return `${Math.floor(s / 60)}:${pad2(s % 60)}`; };

const SVG = {
  gear: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8.2a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6Zm9.1 4.8v-2l-2.3-.6a7 7 0 0 0-.7-1.6l1.2-2-1.4-1.4-2 1.2a7 7 0 0 0-1.6-.7L13.7 3h-2l-.6 2.3a7 7 0 0 0-1.6.7l-2-1.2-1.4 1.4 1.2 2a7 7 0 0 0-.7 1.6L4.9 11v2l2.3.6c.2.6.4 1.1.7 1.6l-1.2 2 1.4 1.4 2-1.2c.5.3 1 .5 1.6.7l.6 2.3h2l.6-2.3c.6-.2 1.1-.4 1.6-.7l2 1.2 1.4-1.4-1.2-2c.3-.5.5-1 .7-1.6l2.3-.6Z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  enter: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 5v8a3 3 0 0 1-3 3H6m4-4-4 4 4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  shield: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 5 6v6c0 4.2 2.8 7.3 7 9 4.2-1.7 7-4.8 7-9V6l-7-3Z" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="m9 12 2.2 2.2L15.2 10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  target: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7.2" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="12" cy="12" r="2.2" fill="currentColor"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  map: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 6 6-2 6 2 6-2v14l-6 2-6-2-6 2V6Zm6-2v14m6-12v14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>',
  skull: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c-4.4 0-7.5 3-7.5 7.2 0 2.4 1 4.2 2.7 5.4v2.6c0 .7.5 1.2 1.2 1.2h1.1v-2h1.4v2h2.2v-2h1.4v2h1.1c.7 0 1.2-.5 1.2-1.2v-2.6c1.7-1.2 2.7-3 2.7-5.4C19.5 6 16.4 3 12 3Z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><circle cx="9" cy="11" r="1.4" fill="currentColor"/><circle cx="15" cy="11" r="1.4" fill="currentColor"/></svg>',
  cross: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18M3 12h18" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><circle cx="12" cy="12" r="5.5" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>',
};

function mapGlyph(id) {
  const a = MAP_META[id]?.accent || '#e9a04a';
  const base = (inner) => `<svg viewBox="0 0 140 74" aria-hidden="true" style="color:${a}">${inner}</svg>`;
  const fill = 'currentColor';
  const soft = 'rgba(255,255,255,.16)';
  switch (id) {
    case 'kampung':
      return base(`<rect x="63" y="2" width="14" height="70" fill="${soft}"/><rect x="2" y="33" width="136" height="8" fill="${soft}"/>
        <g fill="${fill}" opacity=".7"><rect x="14" y="10" width="20" height="16"/><rect x="18" y="46" width="17" height="15"/><rect x="106" y="10" width="20" height="17"/><rect x="104" y="46" width="19" height="14"/><rect x="40" y="12" width="15" height="12"/><rect x="88" y="48" width="13" height="14"/></g>
        <g fill="${soft}"><rect x="38" y="48" width="16" height="14"/><rect x="88" y="10" width="15" height="14"/></g>
        <path d="M63 2v70M77 2v70" stroke="${fill}" stroke-width="1" opacity=".55"/>`);
    case 'sawah':
      return base(`<rect x="63" y="2" width="14" height="70" fill="${soft}"/><rect x="2" y="33" width="136" height="8" fill="${soft}"/>
        <g fill="none" stroke="${fill}" stroke-width="1.2" opacity=".75"><rect x="12" y="8" width="38" height="20"/><rect x="12" y="46" width="38" height="20"/><rect x="90" y="8" width="38" height="20"/><rect x="90" y="46" width="38" height="20"/></g>
        <g stroke="${fill}" stroke-width="1.2" opacity=".4">${Array.from({ length: 8 }, (_, i) => `<path d="M${18 + (i % 4) * 8} ${i < 4 ? 13 : 51}l4 10"/>`).join('')}${Array.from({ length: 8 }, (_, i) => `<path d="M${96 + (i % 4) * 8} ${i < 4 ? 13 : 51}l4 10"/>`).join('')}</g>`);
    case 'stasiun':
      return base(`<g stroke="${fill}" stroke-width="1.2" opacity=".75"><path d="M2 30h136M2 36h136"/><path d="M2 48h136M2 54h136"/></g>
        <g fill="${fill}" opacity=".8"><rect x="22" y="24" width="32" height="9" rx="2"/><rect x="58" y="24" width="34" height="9" rx="2"/><rect x="96" y="24" width="26" height="9" rx="2"/></g>
        <rect x="28" y="42" width="30" height="10" rx="1" fill="${soft}"/><rect x="62" y="42" width="24" height="10" rx="1" fill="${soft}"/>
        <rect x="16" y="6" width="108" height="11" fill="${soft}"/><g fill="${fill}" opacity=".65"><rect x="24" y="8" width="10" height="7"/><rect x="42" y="8" width="10" height="7"/><rect x="60" y="8" width="10" height="7"/><rect x="78" y="8" width="10" height="7"/><rect x="96" y="8" width="10" height="7"/></g>
        <rect x="62" y="29" width="14" height="8" fill="${soft}"/>`);
    case 'pasar':
      return base(`<rect x="2" y="3" width="136" height="68" fill="none" stroke="${fill}" stroke-width="1" opacity=".35"/>
        <path d="M26 28 70 10l44 18v3H26z" fill="${fill}" opacity=".55"/><rect x="31" y="31" width="78" height="5" fill="${soft}"/>
        <g fill="${fill}" opacity=".65">${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${35 + i * 11}" y="42" width="8" height="5"/><rect x="${35 + i * 11}" y="53" width="8" height="5"/>`).join('')}</g>
        <g fill="${soft}"><rect x="4" y="8" width="13" height="58"/><rect x="123" y="8" width="13" height="58"/></g>
        <path d="M29 37h82M70 37v31" stroke="${fill}" stroke-width="1.2" opacity=".6"/>`);
    case 'perkotaan':
      return base(`<rect x="63" y="2" width="14" height="70" fill="${soft}"/><rect x="2" y="33" width="136" height="8" fill="${soft}"/>
        <g fill="${fill}" opacity=".7"><rect x="8" y="7" width="45" height="22"/><rect x="87" y="7" width="45" height="22"/><rect x="8" y="45" width="45" height="22"/><rect x="87" y="45" width="45" height="22"/></g>
        <g fill="none" stroke="${soft}" stroke-width="1">${Array.from({ length: 4 }, (_, i) => `<path d="M${8 + i * 8} 8v20M${8 + i * 8} 46v20M${88 + i * 8} 8v20M${88 + i * 8} 46v20"/>`).join('')}</g>
        <path d="M8 31h45M87 31h45M8 43h45M87 43h45" stroke="rgba(255,255,255,.4)" stroke-dasharray="3 3"/>`);
    default:
      return base(`<rect x="8" y="7" width="72" height="22" fill="${fill}" opacity=".65"/><path d="M8 29 44 7h36v22z" fill="none" stroke="${fill}" stroke-width="1.1"/>
        <g fill="${soft}"><rect x="12" y="40" width="32" height="11"/><rect x="50" y="40" width="32" height="11"/><rect x="12" y="56" width="32" height="11"/><rect x="94" y="42" width="36" height="11"/></g>
        <g fill="none" stroke="${fill}" stroke-width="1.2" opacity=".8"><circle cx="117" cy="17" r="7"/><circle cx="94" cy="18" r="5"/><path d="M100 2v12M126 4v6"/></g>
        <path d="M64 34v34M64 42h86" stroke="rgba(255,255,255,.32)" stroke-width="2"/>`);
  }
}

function gunSvg(id) {
  const shapes = {
    ss2: `<rect x="6" y="22" width="34" height="9" rx="1"/><rect x="36" y="17" width="58" height="13" rx="1"/><rect x="90" y="21" width="76" height="5" rx="1"/><rect x="158" y="19" width="15" height="9" rx="1"/><rect x="112" y="24" width="40" height="6" rx="1"/><rect x="64" y="29" width="18" height="8" rx="1" transform="rotate(12 64 29)"/><rect x="62" y="31" width="11" height="21" rx="1" transform="rotate(-13 62 31)"/><rect x="40" y="29" width="10" height="18" rx="1" transform="rotate(14 40 29)"/><rect x="58" y="10" width="34" height="7" rx="1"/><rect x="66" y="8" width="4" height="5"/><rect x="82" y="8" width="4" height="5"/>`,
    pm2: `<rect x="28" y="22" width="24" height="9" rx="1"/><rect x="44" y="17" width="50" height="13" rx="1"/><rect x="94" y="21" width="42" height="6" rx="1"/><rect x="134" y="19" width="16" height="9" rx="1"/><rect x="62" y="29" width="16" height="8" rx="1" transform="rotate(10 62 29)"/><rect x="60" y="31" width="10" height="22" rx="1" transform="rotate(-8 60 31)"/><rect x="46" y="30" width="10" height="17" rx="1" transform="rotate(16 46 30)"/><rect x="60" y="10" width="24" height="7" rx="1"/><rect x="66" y="8" width="4" height="5"/><rect x="76" y="8" width="4" height="5"/>`,
    spr2: `<rect x="4" y="22" width="42" height="10" rx="2"/><rect x="44" y="17" width="58" height="13" rx="1"/><rect x="100" y="21" width="66" height="4" rx="1"/><rect x="164" y="19" width="12" height="8" rx="1"/><rect x="102" y="25" width="46" height="6" rx="1"/><rect x="68" y="29" width="17" height="8" rx="1" transform="rotate(10 68 29)"/><rect x="66" y="31" width="10" height="19" rx="1" transform="rotate(-13 66 31)"/><rect x="44" y="29" width="10" height="18" rx="1" transform="rotate(15 44 29)"/><rect x="58" y="9" width="52" height="7" rx="3"/><rect x="60" y="7" width="9" height="4"/><rect x="101" y="7" width="9" height="4"/><rect x="55" y="12" width="6" height="6"/>`,
    mag4: `<rect x="8" y="23" width="46" height="11" rx="2"/><rect x="50" y="18" width="40" height="12" rx="1"/><rect x="86" y="21" width="82" height="5" rx="1"/><rect x="88" y="25" width="48" height="6" rx="1"/><rect x="88" y="30" width="38" height="6" rx="1"/><rect x="56" y="29" width="10" height="18" rx="1" transform="rotate(15 56 29)"/><rect x="132" y="27" width="38" height="7" rx="1"/><rect x="52" y="12" width="10" height="6" rx="1"/>`,
    g2: `<rect x="56" y="14" width="72" height="15" rx="1"/><rect x="66" y="28" width="52" height="7" rx="1"/><rect x="57" y="28" width="24" height="27" rx="2" transform="rotate(-16 57 28)"/><rect x="84" y="30" width="6" height="10" rx="1" transform="rotate(8 84 30)"/><rect x="126" y="17" width="6" height="9" rx="1"/><rect x="76" y="10" width="4" height="4"/><rect x="112" y="10" width="4" height="4"/><rect x="134" y="24" width="4" height="4" rx="1"/>`,
    knife: `<rect x="44" y="25" width="44" height="8" rx="3"/><rect x="85" y="18" width="7" height="22" rx="2"/><path d="M92 24 L146 26 L166 29 L146 32 L92 34 Z"/><path d="M92 31 L142 33 L146 34 L92 34 Z" opacity="0.55"/>`,
  };
  return `<svg class="gun-svg" viewBox="0 0 180 58" aria-hidden="true"><g fill="currentColor">${shapes[id] || shapes.ss2}</g></svg>`;
}

function weaponStats(w) {
  return [['DMG', w.stats.damage], ['ROF', w.stats.rate], ['JANGKAUAN', w.stats.range], ['KENDALI', w.stats.control]];
}

function keyRows() {
  return KEYBINDS.map(([k, v]) => `<div class="keyrow"><span class="keys">${k.split(' / ').map((x) => x.split(' ').map((t) => `<kbd>${t}</kbd>`).join('')).join('<i>/</i>')}</span><span>${v}</span></div>`).join('');
}

export class UIManager {
  constructor(app, engine) {
    this.app = app;
    this.engine = engine;
    this.root = $id('ui');
    this.currentMap = engine.mapId || MAP_ORDER[0];
    this.primary = 'ss2';
    this.modeId = engine.modeId || 'operasi';
    this.flags = { briefing: false, settings: false, paused: false, result: false, loading: false, menu: true, scoreboard: false, lockHint: false };
    this._hudCache = {};
    this._chCache = {};
    this._lockHintBlocked = false;
    this._scopeOn = false;
    this._mini = null;
    this._miniStatic = null;
    this._compassHeading = -999;
    this._killTimes = [];
    this._loadoutBuilt = false;
    this._lastScope = -1;
    this._renderShell();
    this._cache();
    this._bind();
    this.refreshMenu();
    this._syncSettingsUI();
  }

  /* ================================================================ */
  /*  SHELL                                                            */
  /* ================================================================ */

  _renderShell() {
    const cards = MAP_ORDER.map((id, i) => {
      const m = MAP_META[id];
      return `<button class="map-card" data-action="select-map" data-map="${id}" style="--card-accent:${m.accent}" aria-label="Pilih ${m.name}">
        <span class="map-glyph">${mapGlyph(id)}</span>
        <span class="map-info"><em>${pad2(i + 1)}</em><b>${m.name}</b><small>${m.type}</small></span>
        <span class="map-state">SIAP</span>
      </button>`;
    }).join('');
    const loadout = WEAPON_ORDER.map((id) => {
      const w = WEAPONS[id];
      return `<button class="loadout-card" data-action="pick-weapon" data-weapon="${id}" style="--gun-accent:${w.accent === 0x6e735a ? '#a8ae86' : '#' + w.tint.toString(16).padStart(6, '0')}">
        <span class="loadout-top"><em>${w.role}</em><span class="loadout-radio"></span></span>
        <span class="loadout-gun">${gunSvg(id)}</span>
        <span class="loadout-name"><b>${w.name}</b><small>${w.caliber}</small></span>
        <span class="loadout-stats">${weaponStats(w).map(([k, v]) => `<span class="wstat"><i>${k}</i><u><b style="width:${v * 10}%"></b></u></span>`).join('')}</span>
      </button>`;
    }).join('');
    const diffBtns = Object.values(DIFFICULTY).map((d) => `<button class="diff-btn" data-action="set-difficulty" data-diff="${d.id}"><span>${d.code}</span><b>${d.label}</b></button>`).join('');
    const diffSeg = Object.values(DIFFICULTY).map((d) => `<button data-action="set-setting" data-setting="difficulty" data-value="${d.id}">${d.label}</button>`).join('');
    const qualitySeg = [['rendah', 'RENDAH'], ['sedang', 'SEDANG'], ['tinggi', 'TINGGI']].map(([v, l]) => `<button data-action="set-setting" data-setting="quality" data-value="${v}">${l}</button>`).join('');
    const crossSeg = [['amber', 'AMBAR'], ['putih', 'PUTIH'], ['hijau', 'HIJAU'], ['sian', 'SIAN']].map(([v, l]) => `<button data-action="set-setting" data-setting="crosshairColor" data-value="${v}">${l}</button>`).join('');
    const toggles = [
      ['showFps', 'TAMPILKAN FPS & DRAW CALL'], ['blood', 'EFEK DARAH'], ['shake', 'GUNCANGAN KAMERA'], ['invertY', 'BALIK SUMBU Y'],
    ].map(([k, l]) => `<button class="toggle-row" data-action="toggle-setting" data-setting="${k}"><span>${l}</span><i class="switch"><b></b></i></button>`).join('');
    const modeBtns = MODE_ORDER.map((id) => {
      const m = MODES[id];
      return `<button class="mode-btn" data-action="set-mode" data-mode="${id}"><em>${m.code}</em><b>${m.name}</b><small>${m.short}</small></button>`;
    }).join('');

    this.root.innerHTML = `
      <div id="menu" class="screen menu is-active" aria-hidden="false">
        <div class="menu-shade"></div>
        <div class="menu-frame" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
        <header class="topbar">
          <div class="brand">
            <span class="brand-crest"><svg viewBox="0 0 40 44" aria-hidden="true"><path d="M20 2 36 8v14c0 9-6.2 16-16 20C10 38 4 31 4 22V8l16-6Z" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M20 10v20M12 19h16" stroke="currentColor" stroke-width="2"/><circle cx="20" cy="19" r="6.5" fill="none" stroke="currentColor" stroke-width="1.5"/></svg></span>
            <div class="brand-text"><b>DIPLOMASI GAGAL</b><small>SATUAN GARUDA // SISTEM OPERASI TAKTIS</small></div>
          </div>
          <div class="topbar-right">
            <div class="mode-quick" id="mode-quick" aria-label="Mode operasi">${modeBtns}</div>
            <span class="sys-status"><i></i> SISTEM AKTIF</span>
            <span class="build-tag">WEB BUILD <b>V0.3.0</b></span>
            <button class="icon-btn" data-action="open-settings" aria-label="Pengaturan" title="Pengaturan">${SVG.gear}</button>
          </div>
        </header>

        <section class="hero">
          <div class="hero-kicker"><i></i> OPERASI GARUDA <span>/</span> BOT SKIRMISH TAKTIS</div>
          <h1 class="logo" aria-label="DIPLOMASI GAGAL"><span>DIPLOMASI</span><span class="logo-fail">GAGAL<i></i></span></h1>
          <div class="tagline"><span>WHEN PEACE FAILS,</span> <b>WAR BEGINS.</b></div>
          <p class="hero-desc">Ketika meja perundingan tak lagi berarti, hanya disiplin, sudut pandang, dan satu peluru yang menentukan siapa yang pulang. Pimpin Regu Elang dalam operasi taktis melawan bot di medan Indonesia.</p>
          <div class="hero-cta">
            <button class="btn btn-primary btn-deploy" data-action="open-briefing">
              <span class="btn-glyph">${SVG.arrow}</span>
              <span class="btn-copy"><b>MULAI OPERASI</b><small>ATUR MODE, SENJATA &amp; KESULITAN BOT</small></span>
            </button>
            <button class="btn btn-ghost" data-action="quick-start"><span>DEPLOY CEPAT</span><kbd>ENTER</kbd></button>
          </div>
          <div class="hero-profile">
            <div class="profile-id"><span>OPERATOR</span><b>KAPTEN ELANG</b><small>SATUAN GARUDA // BLOK 1</small></div>
            <div class="profile-stat"><span>OPERASI</span><b id="prof-matches">0</b></div>
            <div class="profile-stat"><span>KEMENANGAN</span><b id="prof-wins">0</b></div>
            <div class="profile-stat"><span>ELIMINASI</span><b id="prof-kills">0</b></div>
            <div class="profile-stat"><span>STREAK TERBAIK</span><b id="prof-streak">0</b></div>
          </div>
        </section>

        <aside class="dossier" id="dossier" aria-live="polite"></aside>

        <section class="map-dock">
          <div class="dock-head"><span><i></i> PILIH MEDAN TEMPUR</span><span class="dock-count">06 SEKTOR // OPERASI BOT</span></div>
          <div class="map-list" id="map-list">${cards}</div>
        </section>

        <footer class="menu-foot">
          <span class="foot-hints"><span><kbd>ENTER</kbd> DEPLOY CEPAT</span><span><kbd>←</kbd><kbd>→</kbd> GANTI MEDAN</span><span><kbd>ESC</kbd> TUTUP PANEL</span></span>
          <span class="foot-note">SEMUA VISUAL &amp; AUDIO DIBUAT PROSEDURAL — TANPA ASET EKSTERNAL</span>
        </footer>

        <div class="menu-loading" id="menu-loading" aria-hidden="true"><div class="ml-inner"><span class="spinner"></span><b id="menu-loading-title">MENYIAPKAN SEKTOR</b><small id="menu-loading-sub">MEMBANGUN GEOMETRI &amp; TEKSTUR PROSEDURAL</small></div></div>
      </div>

      <div id="hud" class="hud" aria-hidden="true">
        <div class="hud-damage" id="hud-damage"></div>
        <div class="scope-overlay" id="scope-overlay">
          <div class="scope-circle"></div>
          <div class="scope-line h"></div><div class="scope-line v"></div>
          <div class="scope-ticks">${Array.from({ length: 9 }, (_, i) => `<i style="top:${50 + (i - 4) * 5.3}%"></i>`).join('')}</div>
          <div class="scope-label">SPR-2 // 7,62 × 51</div>
        </div>

        <div class="hud-top">
          <div class="scorebar">
            <div class="team-block garuda"><span class="team-mark">G</span><div><small>SATUAN GARUDA</small><span class="team-line"><b>GARUDA</b><i id="hud-alive-g">4/4</i></span></div><strong id="hud-score-g">0</strong></div>
            <div class="match-clock">
              <span class="clock-kicker"><b id="hud-mode-name">OPERASI GARUDA</b> <i>//</i> <b id="hud-difficulty">REGULER</b></span>
              <strong id="hud-time">06:00</strong>
              <span class="clock-rule"><i id="hud-clock-fill"></i></span>
            </div>
            <div class="team-block naga"><strong id="hud-score-n">0</strong><div><small>KOALISI NAGA</small><span class="team-line"><b>NAGA</b><i id="hud-alive-n">4/4</i></span></div><span class="team-mark">N</span></div>
          </div>
          <div class="compass-wrap">
            <div class="compass-box"><canvas id="compass-canvas" width="560" height="42"></canvas><i class="compass-caret"></i></div>
            <div class="compass-deg" id="compass-deg">000°</div>
          </div>
        </div>

        <div class="hud-left">
          <div class="minimap-shell">
            <div class="minimap-head"><span>TACTICAL MAP</span><b id="hud-minimap-name">SEKTOR</b></div>
            <div class="minimap-body">
              <canvas id="minimap" width="220" height="220"></canvas>
              <span class="mini-n">U</span><span class="mini-corner tl"></span><span class="mini-corner br"></span>
            </div>
            <div class="minimap-foot"><span><i class="dot ally"></i>GARUDA</span><span><i class="dot enemy"></i>NAGA</span><span class="mini-grid">GRID 1:100</span></div>
          </div>
          <div class="mission-tag"><span>SEKTOR</span><b id="hud-sector">-</b><small id="hud-map-type">-</small></div>
        </div>

        <div class="hud-right">
          <div class="killfeed" id="killfeed" aria-live="polite"></div>
          <div class="notice-stack" id="notice-stack" aria-live="polite"></div>
        </div>

        <div class="announce" id="announce"><span class="ann-rule"></span><b id="announce-main"></b><small id="announce-sub"></small><span class="ann-rule"></span></div>

        <div class="crosshair" id="crosshair">
          <i class="ch t"></i><i class="ch b"></i><i class="ch l"></i><i class="ch r"></i>
        </div>
        <div class="hitmarker" id="hitmarker"><i></i><i></i><i></i><i></i></div>
        <div class="damage-arcs" id="damage-arcs"></div>

        <div class="respawn-overlay" id="respawn-overlay">
          <div class="respawn-card">
            <span class="respawn-skull">${SVG.skull}</span>
            <span class="respawn-kicker">SINYAL OPERATOR HILANG</span>
            <b id="respawn-title">ANDA TUMBANG</b>
            <p id="respawn-desc">Dukungan medis sedang menuju posisi Anda. Tetap tenang dan amati situasi.</p>
            <div class="respawn-timer" id="respawn-timer-box"><span>PULIH DALAM</span><strong id="respawn-time">4.5</strong><small>DETIK</small></div>
            <div class="respawn-bar"><i id="respawn-bar-fill"></i></div>
            <span class="respawn-hint" id="respawn-hint">Ganti senjata dan cari perlindungan segera setelah pulih.</span>
          </div>
        </div>

        <div class="interact-prompt" id="interact-prompt">
          <kbd id="interact-kbd">F</kbd>
          <span id="interact-text">TAHAN</span>
          <div class="interact-bar"><i id="interact-bar-fill"></i></div>
        </div>

        <div class="lock-hint" id="lock-hint">
          <div class="lock-card"><span class="lock-mouse"><i></i></span><div><b>KLIK UNTUK MENGUNCI KURSOR</b><small>Klik di mana saja untuk membidik dengan mouse. Tekan <kbd>ESC</kbd> untuk menjeda operasi.</small></div></div>
        </div>

        <div class="hud-bottom">
          <div class="vitals panel">
            <div class="vital-head"><span>KESEHATAN</span><b><i id="hud-hp">100</i><small>%</small></b></div>
            <div class="hp-bar"><i id="hud-hp-bar"></i></div>
            <div class="vital-meta"><span class="stance" id="hud-stance">BERDIRI</span><span class="platoon"><i class="dot ally"></i> REGU ELANG</span><span>STREAK <b id="hud-streak">0</b></span></div>
          </div>

          <div class="weapon-panel panel">
            <div class="weapon-kicker"><span id="hud-weapon-role">SENAPAN SERBU</span><span class="fire-mode" id="hud-firemode">AUTO</span></div>
            <div class="weapon-row">
              <div class="weapon-icon" id="hud-weapon-icon">${gunSvg('ss2')}</div>
              <div class="weapon-title"><b id="hud-weapon-name">SS2-V5</b><small id="hud-caliber">5,56 × 45 MM</small></div>
              <div class="ammo"><strong id="hud-mag">30</strong><span>/ <i id="hud-reserve">150</i></span></div>
            </div>
            <div class="reload-track"><i id="hud-reload-bar"></i></div>
            <div class="weapon-meta"><span class="grenade"><i class="gren-ico"></i> GRANAT <b id="hud-grenades">2</b></span><span id="hud-weapon-hint">R — ISI ULANG</span><span class="slots"><kbd>1</kbd> UTAMA <kbd>2</kbd> SEKUNDER</span></div>
          </div>

          <div class="objective-panel panel">
            <div class="obj-head"><span>OBJEKTIF OPERASI</span><b id="hud-score-line">GARUDA 0 — 0 NAGA</b></div>
            <div class="obj-title" id="hud-obj-title">ELIMINASI <b>${20}</b> LAWAN UNTUK MENGUASAI SEKTOR</div>
            <div class="obj-bars">
              <div class="obj-row garuda"><span>GARUDA</span><div><i id="hud-obj-g"></i></div><b id="hud-obj-gnum">0</b></div>
              <div class="obj-row naga"><span>NAGA</span><div><i id="hud-obj-n"></i></div><b id="hud-obj-nnum">0</b></div>
            </div>
            <div class="obj-extras" id="hud-obj-extras"></div>
            <div class="obj-meta"><span>ELIMINASI <b id="hud-kills">0</b></span><span>TUMBANG <b id="hud-deaths">0</b></span><span>SKOR <b id="hud-score">0</b></span></div>
          </div>
        </div>

        <div class="fps-readout" id="fps-readout">FPS 60</div>
        <div class="hud-watermark" id="hud-watermark">DIPLOMASI GAGAL <i>//</i> OPERASI GARUDA <i>//</i> BOT SKIRMISH</div>

        <div class="scoreboard" id="scoreboard">
          <div class="scoreboard-panel">
            <div class="sb-head"><div><span>LAPORAN OPERASI</span><b id="sb-map">SEKTOR</b></div><span class="sb-hint"><kbd>TAB</kbd> TAHAN UNTUK MENUTUP</span></div>
            <div class="sb-cols"><span>OPERATOR</span><span>ELIMINASI</span><span>TUMBANG</span><span>SKOR</span><span>STATUS</span></div>
            <div id="sb-rows"></div>
            <div class="sb-foot"><span id="sb-score">GARUDA 0 — 0 NAGA</span><span id="sb-foot-objective">OBJEKTIF ${20} ELIMINASI</span></div>
          </div>
        </div>
      </div>

      <div id="pause" class="pause-screen" aria-hidden="true">
        <div class="pause-panel">
          <span class="modal-kicker">OPERASI DIJEDA // KOMANDO TAKTIS</span>
          <h2>OPERASI <span>DIHENTIKAN</span></h2>
          <p>Waktu berhenti. Ambil napas, periksa perlengkapan, lalu kembali ke medan.</p>
          <div class="pause-stats" id="pause-stats"></div>
          <div class="pause-actions">
            <button class="btn btn-primary btn-block" data-action="pause-resume"><span>LANJUTKAN OPERASI</span><kbd>ESC</kbd></button>
            <button class="btn btn-ghost btn-block" data-action="pause-settings"><span>PENGATURAN</span>${SVG.gear}</button>
            <div class="pause-split">
              <button class="btn btn-ghost" data-action="pause-restart"><span>ULANGI OPERASI</span></button>
              <button class="btn btn-ghost btn-danger" data-action="pause-quit"><span>KELUAR KE MENU</span></button>
            </div>
          </div>
          <div class="pause-keys">${KEYBINDS.slice(0, 8).map(([k, v]) => `<span><kbd>${k}</kbd> ${v}</span>`).join('')}</div>
        </div>
      </div>

      <div id="result" class="result-screen" aria-hidden="true"></div>

      <div class="modal" id="briefing" aria-hidden="true">
        <div class="modal-backdrop" data-action="close-briefing"></div>
        <div class="modal-panel briefing-panel" role="dialog" aria-modal="true" aria-labelledby="brief-title">
          <header class="modal-head">
            <div><span class="modal-kicker">BERKAS OPERASI // <b id="brief-grid">04-B</b></span><h2 id="brief-title">KAMPUNG SUKAMAJU</h2><p id="brief-sub">SEKTOR BARAT // RW 04</p></div>
            <button class="close-btn" data-action="close-briefing" aria-label="Tutup">${SVG.close}</button>
          </header>
          <div class="brief-body">
            <section class="brief-left">
              <div class="sec-head"><span class="sec-no">00</span><div><b>MODE OPERASI</b><small id="mode-desc">Pilih cara memenangkan sektor.</small></div></div>
              <div class="mode-grid" id="mode-grid">${modeBtns}</div>
              <div class="sec-head"><span class="sec-no">01</span><div><b>PILIH SENJATA UTAMA</b><small>Semua pemain membawa pistol G2 Elang sebagai cadangan.</small></div></div>
              <div class="loadout-grid" id="loadout-grid">${loadout}</div>
              <div class="weapon-detail" id="weapon-detail"></div>
              <div class="sec-head"><span class="sec-no">02</span><div><b>TINGKAT KESULITAN BOT</b><small id="diff-desc">-</small></div></div>
              <div class="diff-grid" id="diff-grid">${diffBtns}</div>
            </section>
            <aside class="brief-right">
              <div class="brief-mission">
                <span class="panel-kicker">RINGKASAN MISI</span>
                <h3 id="brief-mode-title">OPERASI GARUDA</h3>
                <p id="brief-mode-desc">Satuan Garuda merebut kembali sektor dari Koalisi Naga. Tim pertama yang mencapai <b>${20} eliminasi</b> menguasai medan. Anggota tim yang gugur akan pulih kembali setelah beberapa detik.</p>
                <div class="brief-facts">
                  <div><span>FORMAT</span><b id="brief-format">4 VS 4 — BOT SKIRMISH</b></div>
                  <div><span>DURASI</span><b id="brief-duration">6 MENIT / 20 ELIMINASI</b></div>
                  <div><span>RESPAWN</span><b id="brief-respawn">4,5 DETIK</b></div>
                  <div><span>MEDAN</span><b id="brief-mapname">-</b></div>
                  <div><span>CUACA</span><b id="brief-weather">-</b></div>
                </div>
              </div>
              <div class="brief-intel">
                <span class="panel-kicker">INTEL SEKTOR</span>
                <ul id="brief-intel"></ul>
              </div>
              <div class="brief-squad">
                <span class="panel-kicker">REGULASI TEMBAK</span>
                <div class="rule-chips" id="brief-rules"><span><i class="ok"></i>FRIENDLY FIRE OFF</span><span><i class="ok"></i>HEADSHOT ×1,85</span><span><i class="ok"></i>GRANAT ×2</span><span><i class="ok"></i>RESPAWN 4,5 S</span></div>
              </div>
              <button class="btn btn-primary btn-block btn-launch" data-action="start-match"><span>TERJUN KE MEDAN</span>${SVG.arrow}</button>
              <p class="brief-hint">Kursor akan dikunci setelah operasi dimulai. Tekan <kbd>ESC</kbd> kapan saja untuk menjeda.</p>
            </aside>
          </div>
        </div>
      </div>

      <div class="modal" id="settings" aria-hidden="true">
        <div class="modal-backdrop" data-action="close-settings"></div>
        <div class="modal-panel settings-panel" role="dialog" aria-modal="true" aria-labelledby="settings-title">
          <header class="modal-head">
            <div><span class="modal-kicker">KONFIGURASI SISTEM // OPERATOR</span><h2 id="settings-title">PENGATURAN</h2><p>Perubahan langsung diterapkan dan disimpan di perangkat ini.</p></div>
            <button class="close-btn" data-action="close-settings" aria-label="Tutup">${SVG.close}</button>
          </header>
          <div class="settings-body">
            <section class="settings-controls">
              <label class="slider-row"><span>SENSITIVITAS MOUSE</span><output data-out="sensitivity">1.00</output><input type="range" data-setting="sensitivity" min="0.3" max="3" step="0.05" /></label>
              <label class="slider-row"><span>FIELD OF VIEW</span><output data-out="fov">78°</output><input type="range" data-setting="fov" min="65" max="105" step="1" /></label>
              <label class="slider-row"><span>VOLUME MASTER</span><output data-out="volume">70%</output><input type="range" data-setting="volume" min="0" max="1" step="0.01" /></label>
              <div class="seg-row"><span>KUALITAS GRAFIS</span><div class="segmented" data-seg="quality">${qualitySeg}</div><small>Turunkan bila FPS di bawah 45. Resolusi juga menyesuaikan otomatis saat bermain.</small></div>
              <div class="seg-row"><span>KESULITAN BOT <small>berlaku pada operasi berikutnya</small></span><div class="segmented" data-seg="difficulty">${diffSeg}</div></div>
              <div class="seg-row"><span>WARNA CROSSHAIR</span><div class="segmented" data-seg="crosshairColor">${crossSeg}</div></div>
              <div class="toggle-list">${toggles}</div>
            </section>
            <section class="settings-keys">
              <span class="panel-kicker">KONTROL OPERATOR</span>
              <div class="keylist">${keyRows()}</div>
              <button class="btn btn-ghost btn-block" data-action="reset-settings"><span>KEMBALIKAN KE BAWAAN</span></button>
            </section>
          </div>
        </div>
      </div>

      <div id="loading" class="loading-overlay" aria-hidden="true">
        <div class="loading-inner"><div class="load-crest"><svg viewBox="0 0 40 44" aria-hidden="true"><path d="M20 2 36 8v14c0 9-6.2 16-16 20C10 38 4 31 4 22V8l16-6Z" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M20 10v20M12 19h16" stroke="currentColor" stroke-width="2"/><circle cx="20" cy="19" r="6.5" fill="none" stroke="currentColor" stroke-width="1.5"/></svg></div><span class="load-kicker">SATUAN GARUDA // PENYIAPAN MEDAN</span><b id="loading-title">MEMUAT SEKTOR</b><small id="loading-sub">MEMBANGUN GEOMETRI &amp; TEKSTUR PROSEDURAL</small><div class="load-bar"><i></i></div></div>
      </div>
      <div id="fatal" class="fatal" aria-hidden="true"></div>
    `;
  }

  _cache() {
    const ids = ['menu', 'menu-loading', 'menu-loading-title', 'menu-loading-sub', 'dossier', 'map-list', 'prof-matches', 'prof-wins', 'prof-kills', 'prof-streak', 'hud', 'hud-damage', 'scope-overlay', 'hud-score-g', 'hud-score-n', 'hud-time', 'hud-clock-fill', 'hud-difficulty', 'hud-mode-name', 'hud-alive-g', 'hud-alive-n', 'compass-canvas', 'compass-deg', 'minimap', 'hud-minimap-name', 'hud-sector', 'hud-map-type', 'killfeed', 'notice-stack', 'announce', 'announce-main', 'announce-sub', 'crosshair', 'hitmarker', 'damage-arcs', 'respawn-overlay', 'respawn-title', 'respawn-desc', 'respawn-timer-box', 'respawn-time', 'respawn-bar-fill', 'respawn-hint', 'interact-prompt', 'interact-kbd', 'interact-text', 'interact-bar-fill', 'lock-hint', 'hud-hp', 'hud-hp-bar', 'hud-stance', 'hud-streak', 'hud-weapon-role', 'hud-firemode', 'hud-weapon-icon', 'hud-weapon-name', 'hud-caliber', 'hud-mag', 'hud-reserve', 'hud-reload-bar', 'hud-grenades', 'hud-weapon-hint', 'hud-score-line', 'hud-obj-title', 'hud-obj-extras', 'hud-obj-g', 'hud-obj-n', 'hud-obj-gnum', 'hud-obj-nnum', 'hud-kills', 'hud-deaths', 'hud-score', 'fps-readout', 'scoreboard', 'sb-map', 'sb-rows', 'sb-score', 'sb-foot-objective', 'pause', 'pause-stats', 'result', 'briefing', 'brief-grid', 'brief-title', 'brief-sub', 'brief-mode-title', 'brief-mode-desc', 'brief-format', 'brief-duration', 'brief-respawn', 'brief-rules', 'brief-mapname', 'brief-weather', 'brief-intel', 'loadout-grid', 'weapon-detail', 'diff-desc', 'diff-grid', 'mode-grid', 'mode-desc', 'mode-quick', 'hero-mode-note', 'hud-watermark', 'settings', 'loading', 'loading-title', 'loading-sub', 'fatal'];
    this.el = {};
    for (const id of ids) this.el[id] = $id(id);
    this._compassCtx = this.el['compass-canvas'].getContext('2d');
    this._miniCtx = this.el.minimap.getContext('2d');
  }

  _bind() {
    this.root.addEventListener('click', (e) => {
      const el = e.target.closest('[data-action]');
      if (!el) return;
      const action = el.dataset.action;
      if (action === 'start-match' || action === 'pause-resume' || action === 'quick-start') this.app.audio.uiClick('confirm'); else this.app.audio.uiClick('tap');
      this._onAction(action, el, e);
    });
    this.root.addEventListener('input', (e) => {
      const t = e.target;
      if (!t.matches || !t.matches('input[type="range"][data-setting]')) return;
      const key = t.dataset.setting;
      const val = parseFloat(t.value);
      if (!Number.isFinite(val)) return;
      this.app.updateSettings({ [key]: val });
      this._syncOutputs();
    });
    this.root.addEventListener('pointerdown', (e) => {
      if (e.target.closest('#lock-hint')) { this.app.lockPointer(); }
    });
    window.addEventListener('keydown', (e) => this._onKey(e));
  }

  _onKey(e) {
    const tag = (e.target && e.target.tagName) || '';
    const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(tag);
    if (this.flags.briefing) {
      if (e.code === 'Escape') { e.preventDefault(); this.app.closeBriefing(); }
      else if (e.code === 'Enter' && !typing && tag !== 'BUTTON') { e.preventDefault(); this.app.startMatch(this.primary); }
      return;
    }
    if (this.flags.settings) {
      if (e.code === 'Escape') { e.preventDefault(); this.app.closeSettings(); }
      return;
    }
    if (this.engine.mode === 'playing' && this.engine.paused) {
      if (e.code === 'Escape') { e.preventDefault(); this.app.resumeGame(); }
      return;
    }
    if (this.flags.result) {
      if (e.code === 'Enter' && tag !== 'BUTTON') { e.preventDefault(); this.app.restartMatch(); }
      return;
    }
    if (this.flags.loading) return;
    if (this.flags.menu) {
      if (e.code === 'ArrowRight' || e.code === 'ArrowLeft') {
        e.preventDefault();
        const i = MAP_ORDER.indexOf(this.currentMap);
        const ni = (i + (e.code === 'ArrowRight' ? 1 : -1) + MAP_ORDER.length) % MAP_ORDER.length;
        this.app.selectMap(MAP_ORDER[ni]);
      } else if (e.code === 'Enter' && !typing && tag !== 'BUTTON') { e.preventDefault(); this.app.startMatch(this.primary); }
      else if (e.code === 'Escape') { if (this.flags.briefing) this.app.closeBriefing(); }
    }
  }

  _onAction(action, el, e) {
    switch (action) {
      case 'select-map': this.app.selectMap(el.dataset.map); break;
      case 'set-mode': this.app.setMode(el.dataset.mode); break;
      case 'open-briefing': this.app.openBriefing(); break;
      case 'quick-start': this.app.startMatch(this.primary); break;
      case 'close-briefing': this.app.closeBriefing(); break;
      case 'pick-weapon': this.primary = el.dataset.weapon; this._refreshLoadout(); break;
      case 'set-difficulty': this.app.updateSettings({ difficulty: el.dataset.diff }); this._updateBriefing(); this._syncSettingsUI(); break;
      case 'start-match': this.app.startMatch(this.primary); break;
      case 'open-settings': this.app.openSettings(); break;
      case 'close-settings': this.app.closeSettings(); break;
      case 'set-setting': this.app.updateSettings({ [el.dataset.setting]: el.dataset.value }); this._syncSettingsUI(); break;
      case 'toggle-setting': { const k = el.dataset.setting; this.app.updateSettings({ [k]: !this.engine.settings[k] }); this._syncSettingsUI(); break; }
      case 'reset-settings': this.app.resetSettings(); this._syncSettingsUI(); break;
      case 'pause-resume': this.app.resumeGame(); break;
      case 'pause-settings': this.app.openSettings(); break;
      case 'pause-restart': this.app.restartMatch(); break;
      case 'pause-quit': this.app.quitToMenu(); break;
      case 'result-restart': this.app.restartMatch(); break;
      case 'result-menu': this.app.quitToMenu(); break;
      case 'result-retry': this.app.restartMatch(); break;
      default: break;
    }
  }

  /* ================================================================ */
  /*  MENU                                                             */
  /* ================================================================ */

  refreshMenu() {
    const id = this.currentMap;
    const m = MAP_META[id];
    const md = MODES[this.modeId] || MODES.operasi;
    const prof = loadProfile();
    const idx = MAP_ORDER.indexOf(id);
    this.root.style.setProperty('--accent', m.accent);
    this.el['prof-matches'].textContent = prof.matches || 0;
    this.el['prof-wins'].textContent = prof.wins || 0;
    this.el['prof-kills'].textContent = prof.kills || 0;
    this.el['prof-streak'].textContent = prof.bestStreak || 0;
    const threatClass = m.threat === 'TINGGI' ? 'high' : m.threat === 'SEDANG' ? 'mid' : 'low';
    this.el.dossier.innerHTML = `
      <div class="dossier-top"><span>BERKAS MEDAN // <b>${pad2(idx + 1)} / 06</b></span><i class="dossier-bar" style="background:${m.accent}"></i></div>
      <div class="dossier-title"><small>${m.sector}</small><h2>${m.name}</h2><span class="dossier-type">${m.type} <i>•</i> GRID ${m.grid}</span></div>
      <p class="dossier-desc">${m.desc}</p>
      <div class="dossier-facts">
        <div><span>WAKTU</span><b>${m.time}</b></div>
        <div><span>CUACA</span><b>${m.weather}</b></div>
        <div><span>ANCAMAN</span><b class="threat ${threatClass}">${m.threat}</b></div>
        <div><span>SUASANA</span><b>${m.envLabel}</b></div>
      </div>
      <div class="dossier-intel"><span>INTEL TAKTIS</span><ul>${m.intel.map((x, i) => `<li><i>${pad2(i + 1)}</i><span>${x}</span></li>`).join('')}</ul></div>
      <div class="dossier-foot"><span>${mapGlyph(id).replace('<svg ', '<svg class="dossier-glyph" ')}</span><div><b>${md.name}</b><small>${md.short} // 4 VS 4 // ${m.envLabel}</small></div></div>`;
    this._refreshMapCards();
    this._refreshModes();
  }

  _refreshModes() {
    const md = MODES[this.modeId] || MODES.operasi;
    for (const b of this.root.querySelectorAll('.mode-btn')) {
      const active = b.dataset.mode === this.modeId;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', active ? 'true' : 'false');
    }
    if (this.el['mode-desc']) this.el['mode-desc'].textContent = md.desc;
    if (this.el['hero-mode-note']) this.el['hero-mode-note'].textContent = md.desc;
  }

  _refreshMapCards() {
    if (!this.el['map-list']) return;
    for (const card of this.el['map-list'].querySelectorAll('.map-card')) {
      const active = card.dataset.map === this.currentMap;
      card.classList.toggle('is-selected', active);
      card.setAttribute('aria-pressed', active ? 'true' : 'false');
      const st = card.querySelector('.map-state');
      if (st) st.textContent = active ? 'AKTIF' : 'SIAP';
    }
  }

  setLoading(on, mapName = '') {
    this.flags.loading = on;
    this.el['menu-loading'].classList.toggle('is-open', on);
    this.el['menu-loading'].setAttribute('aria-hidden', on ? 'false' : 'true');
    if (mapName) this.el['menu-loading-title'].textContent = `MENYIAPKAN ${mapName}`;
  }

  onMapChanged(id, meta) {
    this.currentMap = id;
    this.refreshMenu();
    this._buildMinimapStatic();
    this._updateWeather(id);
    this.app.audio.setAmbient?.(id);
    if (this.el['hud-minimap-name']) this.el['hud-minimap-name'].textContent = meta.name.split(' ').slice(0, 2).join(' ');
    if (this.el['hud-sector']) this.el['hud-sector'].textContent = meta.grid;
    if (this.el['hud-map-type']) this.el['hud-map-type'].textContent = meta.type;
  }

  _updateWeather(id) {
    const w = document.getElementById('weather');
    if (!w) return;
    w.className = '';
    if (id === 'stasiun') w.classList.add('is-rain');
    else if (id === 'perkotaan') w.classList.add('is-drizzle');
  }

  /* ================================================================ */
  /*  BRIEFING                                                         */
  /* ================================================================ */

  openBriefing() {
    this.flags.briefing = true;
    this.el.briefing.classList.add('is-open');
    this.el.briefing.setAttribute('aria-hidden', 'false');
    this._updateBriefing();
    this._refreshLoadout();
    setTimeout(() => { const b = this.el.briefing.querySelector('.btn-launch'); b?.focus({ preventScroll: true }); }, 60);
  }
  closeBriefing() {
    this.flags.briefing = false;
    this.el.briefing.classList.remove('is-open');
    this.el.briefing.setAttribute('aria-hidden', 'true');
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  }
  _updateBriefing() {
    const id = this.currentMap, m = MAP_META[id], idx = MAP_ORDER.indexOf(id);
    const md = MODES[this.modeId] || MODES.operasi;
    this.el['brief-grid'].textContent = m.grid;
    this.el['brief-title'].textContent = m.name;
    this.el['brief-sub'].textContent = `${m.sector} // ${m.type}`;
    this.el['brief-mapname'].textContent = m.name;
    this.el['brief-weather'].textContent = `${m.weather} • ${m.time}`;
    this.el['brief-intel'].innerHTML = m.intel.map((x) => `<li>${x}</li>`).join('');
    this.el['brief-mode-title'].textContent = md.name;
    this.el['brief-mode-desc'].textContent = md.desc;
    this.el['brief-format'].textContent = md.format;
    this.el['brief-duration'].textContent = md.duration;
    this.el['brief-respawn'].textContent = md.respawnLabel;
    const modeChips = md.id === 'bom'
      ? ['SATU NYAWA / RONDE', 'BOM 35 DETIK', 'SISI BERGANTI TIAP RONDE']
      : md.id === 'wilayah'
        ? ['3 ZONA REBUTAN', 'WILAYAH 200', 'RESPAWN 4,5 S']
        : ['RESPAWN 4,5 S'];
    this.el['brief-rules'].innerHTML = ['FRIENDLY FIRE OFF', 'HEADSHOT ×1,85', 'GRANAT ×2', ...modeChips].map((t) => `<span><i class="ok"></i>${t}</span>`).join('');
    this.el['mode-desc'].textContent = md.desc;
    this._refreshModes();
    this.el['loadout-grid'].style.setProperty('--gun-ui', m.accent);
    const d = DIFFICULTY[this.engine.settings.difficulty] || DIFFICULTY.reguler;
    this.el['diff-desc'].textContent = d.desc;
    for (const b of this.el['diff-grid'].querySelectorAll('.diff-btn')) b.classList.toggle('is-active', b.dataset.diff === d.id);
  }
  _refreshLoadout() {
    const id = this.primary, w = WEAPONS[id];
    for (const c of this.el['loadout-grid'].querySelectorAll('.loadout-card')) {
      c.classList.toggle('is-selected', c.dataset.weapon === id);
      c.setAttribute('aria-pressed', c.dataset.weapon === id ? 'true' : 'false');
    }
    this.el['weapon-detail'].innerHTML = `<div class="wd-icon">${gunSvg(id)}</div><div class="wd-copy"><b>${w.fullName} <span>// ${w.role}</span></b><p>${w.desc}</p></div><div class="wd-meta"><span>KALIBER <b>${w.caliber}</b></span><span>MAGAZIN <b>${w.mag} + ${w.reserve}</b></span><span>CADENCE <b>${w.rpm} RPM</b></span></div>`;
  }

  /* ================================================================ */
  /*  SETTINGS                                                         */
  /* ================================================================ */

  openSettings() {
    this.flags.settings = true;
    this.el.settings.classList.add('is-open');
    this.el.settings.setAttribute('aria-hidden', 'false');
    this._syncSettingsUI();
  }
  closeSettings() {
    this.flags.settings = false;
    this.el.settings.classList.remove('is-open');
    this.el.settings.setAttribute('aria-hidden', 'true');
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  }
  _syncOutputs() {
    const s = this.engine.settings;
    const set = (k, v) => { const o = this.el.settings.querySelector(`output[data-out="${k}"]`); if (o) o.textContent = v; };
    set('sensitivity', Number(s.sensitivity).toFixed(2));
    set('fov', `${Math.round(s.fov)}°`);
    set('volume', `${Math.round(s.volume * 100)}%`);
  }
  _syncSettingsUI() {
    const s = this.engine.settings;
    for (const inp of this.el.settings.querySelectorAll('input[type="range"][data-setting]')) inp.value = s[inp.dataset.setting];
    this._syncOutputs();
    for (const seg of this.el.settings.querySelectorAll('.segmented')) {
      const k = seg.dataset.seg;
      for (const b of seg.querySelectorAll('button')) b.classList.toggle('is-active', String(s[k]) === b.dataset.value);
    }
    for (const t of this.el.settings.querySelectorAll('.toggle-row')) t.classList.toggle('is-on', !!s[t.dataset.setting]);
    this._updateCrosshairColor();
    if (this.flags.briefing) this._updateBriefing();
    this.el['fps-readout'].classList.toggle('is-visible', !!s.showFps);
  }
  _updateCrosshairColor() {
    const map = { amber: '#ffcd8a', putih: '#f1eee5', hijau: '#9ce4ad', sian: '#8cd8e5' };
    this.root.style.setProperty('--ch-color', map[this.engine.settings.crosshairColor] || map.amber);
  }

  showFatal(message) {
    if (!this.el?.fatal) return;
    this.el.fatal.innerHTML = `<div class="fatal-inner"><b>MEDAN GAGAL DIMUAT</b><p>${String(message || 'Terjadi kesalahan tak terduga.')}</p><p style="margin-top:10px;color:#8f9185;font-family:var(--mono);font-size:9px">Muat ulang halaman atau pilih medan lain.</p></div>`;
    this.el.fatal.classList.add('is-open');
    this.el.fatal.setAttribute('aria-hidden', 'false');
    this.flags.loading = false;
  }

  /* ================================================================ */
  /*  MATCH / HUD                                                      */
  /* ================================================================ */

  onMatchStart() {
    this.flags.menu = false; this.flags.briefing = false; this.flags.settings = false; this.flags.paused = false; this.flags.result = false; this.flags.scoreboard = false;
    this.el.menu.classList.remove('is-active'); this.el.menu.setAttribute('aria-hidden', 'true');
    this.el.briefing.classList.remove('is-open'); this.el.briefing.setAttribute('aria-hidden', 'true');
    this.el.settings.classList.remove('is-open'); this.el.settings.setAttribute('aria-hidden', 'true');
    this.el.pause.classList.remove('is-open'); this.el.pause.setAttribute('aria-hidden', 'true');
    this.el.result.classList.remove('is-open'); this.el.result.setAttribute('aria-hidden', 'true');
    this.el.hud.classList.add('is-active'); this.el.hud.setAttribute('aria-hidden', 'false');
    this.el['killfeed'].innerHTML = ''; this.el['notice-stack'].innerHTML = ''; this.el['damage-arcs'].innerHTML = '';
    this.el['hud-damage'].style.opacity = '0';
    this.el['hud'].classList.remove('low-health');
    this._hudCache = {}; this._chCache = {}; this._scopeOn = false; this._lastScope = -1; this._compassHeading = -999;
    this.el['scope-overlay'].classList.remove('is-on');
    const R = this.engine.rules || MODES.operasi;
    this.modeId = R.id;
    this.el.hud.classList.remove('is-bom-planted');
    this.el['interact-prompt'].classList.remove('is-visible', 'no-key');
    this.el['respawn-overlay'].classList.remove('is-eliminated');
    this._objExtraKey = ''; this._interactKey = ''; this._respawnModeKey = '';
    this._refreshModes();
    this._updateCrosshairColor();
    this._buildMinimapStatic();
    this._refreshLockHint();
    const meta = this.engine.meta;
    if (meta) {
      this.el['hud-minimap-name'].textContent = meta.name.split(' ').slice(0, 2).join(' ');
      this.el['hud-sector'].textContent = meta.grid;
      this.el['hud-map-type'].textContent = meta.type;
    }
    this.el['hud-weapon-icon'].innerHTML = '';
    this._hudCache = {};
    if (R.id === 'bom') this.announce('OPERASI DIMULAI', 'SABOTASE BOM — SATU NYAWA PER RONDE', 'good', 1500);
    else if (R.id === 'wilayah') this.announce('REBUTAN WILAYAH DIMULAI', 'KUASAI ZONA A / B / C — KURANGI WILAYAH NAGA', 'good', 2100);
    else this.announce('OPERASI DIMULAI', 'GARUDA // KUASAI SEKTOR — 20 ELIMINASI', 'good', 2100);
    this.updateHud(this.engine._hudState(), true);
  }

  showMenu() {
    this.flags.menu = true; this.flags.briefing = false; this.flags.settings = false; this.flags.paused = false; this.flags.result = false;
    this.el.menu.classList.add('is-active'); this.el.menu.setAttribute('aria-hidden', 'false');
    this.el.hud.classList.remove('is-active'); this.el.hud.setAttribute('aria-hidden', 'true');
    this.el.briefing.classList.remove('is-open'); this.el.briefing.setAttribute('aria-hidden', 'true');
    this.el.settings.classList.remove('is-open'); this.el.settings.setAttribute('aria-hidden', 'true');
    this.el.pause.classList.remove('is-open'); this.el.pause.setAttribute('aria-hidden', 'true');
    this.el.result.classList.remove('is-open'); this.el.result.setAttribute('aria-hidden', 'true');
    this.root.style.removeProperty('--hud-accent');
    this.refreshMenu();
    this._refreshMapCards();
  }

  showPause() {
    this.flags.paused = true;
    const p = this.engine.player;
    const meta = this.engine.meta || {};
    const modeId = this.engine.modeId || 'operasi';
    const R = this.engine.rules || MODES.operasi;
    const g = modeId === 'wilayah' ? Math.ceil(this.engine.scores.garuda) : this.engine.scores.garuda;
    const n = modeId === 'wilayah' ? Math.ceil(this.engine.scores.naga) : this.engine.scores.naga;
    const timeTxt = modeId === 'bom' ? `RONDE ${this.engine.bom?.round || 1} • ${fmtTime(this.engine.timeLeft)}` : fmtTime(this.engine.timeLeft);
    const rows = p ? `<div><span>MEDAN</span><b>${meta.name || '-'}</b></div><div><span>MODE</span><b>${R.name}</b></div><div><span>${R.scoreLabel}</span><b>GARUDA ${g} — ${n} NAGA</b></div><div><span>ELIMINASI</span><b>${p.stats.kills}</b></div><div><span>TUMBANG</span><b>${p.stats.deaths}</b></div><div><span>WAKTU TERSISA</span><b>${timeTxt}</b></div>` : '';
    this.el['pause-stats'].innerHTML = rows;
    this.el.pause.classList.add('is-open'); this.el.pause.setAttribute('aria-hidden', 'false');
    this._refreshLockHint();
    setTimeout(() => this.el.pause.querySelector('.btn-primary')?.focus({ preventScroll: true }), 50);
  }
  hidePause() {
    this.flags.paused = false;
    this.el.pause.classList.remove('is-open'); this.el.pause.setAttribute('aria-hidden', 'true');
    this._refreshLockHint();
  }

  showResult(result) {
    this.flags.result = true; this.flags.paused = false;
    this.el.hud.classList.remove('is-active'); this.el.hud.setAttribute('aria-hidden', 'true');
    this.el.pause.classList.remove('is-open'); this.el.pause.setAttribute('aria-hidden', 'true');
    const win = result.winner, s = result.stats || {};
    const modeId = result.modeId || 'operasi';
    const modeName = result.modeName || MODES.operasi.name;
    const roundWhy = { detonate: 'BOM MELEDAK', defuse: 'BOM DIJINAKKAN', elimination: 'TIM LAWAN HABIS', time: 'WAKTU RONDE HABIS' }[result.bomb?.roundReason] || 'RONDE SELESAI';
    const title = win === 'garuda' ? 'KEMENANGAN' : win === 'naga' ? 'KEKALAHAN' : 'SERI';
    const sub = modeId === 'bom'
      ? (win === 'garuda' ? `RONDE TERAKHIR: ${roundWhy}. SEKTOR BERHASIL DIAMANKAN.` : win === 'naga' ? `RONDE TERAKHIR: ${roundWhy}. SEKTOR JATUH KE TANGAN KOALISI NAGA.` : `RONDE TERAKHIR: ${roundWhy}. TIDAK ADA PEMENANG.`)
      : modeId === 'wilayah'
        ? (win === 'garuda'
          ? (result.reason === 'territory' ? 'WILAYAH NAGA HABIS — SELURUH ZONA BERADA DI BAWAH KENDALI GARUDA.' : 'WAKTU HABIS — WILAYAH GARUDA LEBIH BANYAK DARIPADA NAGA.')
          : win === 'naga'
            ? (result.reason === 'territory' ? 'WILAYAH GARUDA HABIS — KOALISI NAGA MENGUASAI ZONA.' : 'WAKTU HABIS — WILAYAH NAGA LEBIH BANYAK DARIPADA GARUDA.')
            : 'WILAYAH SEIMBANG — TIDAK ADA YANG MAMPU MENGUASAI SEKTOR.')
        : (win === 'garuda' ? 'SEKTOR BERHASIL DIKUASAI. DIPLOMASI TETAP GAGAL.' : win === 'naga' ? 'SEKTOR JATUH KE TANGAN KOALISI NAGA.' : 'TIDAK ADA YANG MENANG DI MEJA PERUNDINGAN MAUPUN DI MEDAN.');
    const tone = win === 'garuda' ? 'win' : win === 'naga' ? 'lose' : 'draw';
    const acc = result.accuracy;
    const scorePrefix = modeId === 'bom' ? 'RONDE ' : modeId === 'wilayah' ? 'SISA WILAYAH ' : 'ELIMINASI ';
    const gScore = modeId === 'wilayah' ? Math.ceil(result.scores.garuda) : result.scores.garuda;
    const nScore = modeId === 'wilayah' ? Math.ceil(result.scores.naga) : result.scores.naga;
    const reasonLabel = result.reason === 'rounds' ? 'BATAS RONDE' : result.reason === 'territory' ? 'WILAYAH HABIS' : result.reason === 'time' ? 'WAKTU HABIS' : 'BATAS ELIMINASI';
    this.el.result.innerHTML = `
      <div class="result-inner">
        <span class="modal-kicker">LAPORAN AKHIR // ${modeName} // ${result.meta?.grid || '-'} // ${result.difficulty}</span>
        <div class="result-title ${tone}"><small>${win === 'garuda' ? `${modeName} BERHASIL` : win === 'naga' ? `${modeName} GAGAL` : 'OPERASI TANPA PEMENANG'}</small><h2>${title}</h2></div>
        <p class="result-sub">${sub}</p>
        <div class="result-scoreline"><div class="rs-team garuda"><span>${scorePrefix}GARUDA</span><b>${gScore}</b></div><span class="rs-dash">—</span><div class="rs-team naga"><b>${nScore}</b><span>NAGA</span></div></div>
        <div class="result-meta"><span>${modeName}</span><i>•</i><span>${result.meta?.name || ''}</span><i>•</i><span>DURASI ${fmtDur(result.duration)}</span><i>•</i><span>${reasonLabel}</span><i>•</i><span>OPERATOR KAPTEN ELANG</span></div>
        <div class="result-stats">
          <div class="rstat"><span>ELIMINASI</span><b>${s.kills || 0}</b><small>${s.headshots || 0} HEADSHOT</small></div>
          <div class="rstat"><span>TUMBANG</span><b>${s.deaths || 0}</b><small>RASIO K/D ${s.deaths ? (s.kills / s.deaths).toFixed(2) : (s.kills || 0).toFixed(2)}</small></div>
          <div class="rstat"><span>AKURASI</span><b>${acc}<i>%</i></b><small>${s.hits || 0} DARI ${s.shots || 0} TEMBAKAN</small></div>
          <div class="rstat"><span>SKOR TAKTIS</span><b>${s.score || 0}</b><small>STREAK TERBAIK ${s.bestStreak || 0}</small></div>
          <div class="rstat"><span>GRANAT</span><b>${s.grenades || 0}</b><small>${s.grenadeKills || 0} ELIMINASI</small></div>
        </div>
        <div class="result-bars">
          <div><span>KONTRIBUSI ELIMINASI TIM</span><div><i style="width:${Math.min(100, ((s.kills || 0) / 20) * 100)}%"></i></div><b>${Math.round(Math.min(100, ((s.kills || 0) / 20) * 100))}%</b></div>
          <div><span>AKURASI TEMBAKAN</span><div><i style="width:${Math.min(100, acc)}%"></i></div><b>${acc}%</b></div>
        </div>
        <div class="result-actions">
          <button class="btn btn-primary" data-action="result-restart"><span>OPERASI LAGI</span><kbd>ENTER</kbd></button>
          <button class="btn btn-ghost" data-action="result-menu"><span>GANTI MEDAN</span></button>
        </div>
        <div class="result-profile">REKOR OPERATOR — ${result.profile?.matches || 0} OPERASI <i>•</i> ${result.profile?.wins || 0} KEMENANGAN <i>•</i> ${result.profile?.kills || 0} ELIMINASI</div>
      </div>`;
    this.el.result.classList.add('is-open'); this.el.result.setAttribute('aria-hidden', 'false');
    this._refreshLockHint();
    setTimeout(() => this.el.result.querySelector('.btn-primary')?.focus({ preventScroll: true }), 80);
  }

  /* ================================================================ */
  /*  HUD UPDATE                                                       */
  /* ================================================================ */

  _txt(key, val) {
    if (this._hudCache[key] === val) return;
    this._hudCache[key] = val;
    const el = this._hudEl[key];
    if (el) el.textContent = val;
  }

  _html(key, html) {
    const k = `html:${key}`;
    if (this._hudCache[k] === html) return;
    this._hudCache[k] = html;
    const el = this._hudEl?.[key];
    if (el) el.innerHTML = html;
  }

  updateHud(s, force = false) {
    if (!s || !this.el) return;
    if (!this._hudEl) {
      this._hudEl = {
        hp: this.el['hud-hp'], stance: this.el['hud-stance'], streak: this.el['hud-streak'], mag: this.el['hud-mag'], reserve: this.el['hud-reserve'],
        grenades: this.el['hud-grenades'], kills: this.el['hud-kills'], deaths: this.el['hud-deaths'], score: this.el['hud-score'], scoreG: this.el['hud-score-g'], scoreN: this.el['hud-score-n'], scoreLine: this.el['hud-score-line'],
        objG: this.el['hud-obj-gnum'], objN: this.el['hud-obj-nnum'], objGbar: this.el['hud-obj-g'], objNbar: this.el['hud-obj-n'], time: this.el['hud-time'], diff: this.el['hud-difficulty'], modeName: this.el['hud-mode-name'], objTitle: this.el['hud-obj-title'], objExtras: this.el['hud-obj-extras'], interactFill: this.el['interact-bar-fill'], aliveG: this.el['hud-alive-g'], aliveN: this.el['hud-alive-n'], respawn: this.el['respawn-time'], weaponName: this.el['hud-weapon-name'], caliber: this.el['hud-caliber'], role: this.el['hud-weapon-role'], firemode: this.el['hud-firemode'], weaponHint: this.el['hud-weapon-hint'], reload: this.el['hud-reload-bar'], hpBar: this.el['hud-hp-bar'], clock: this.el['hud-clock-fill'],
      };
    }
    const c = this._hudCache;
    if (force) { this._hudCache = {}; this._hudEl = null; this.updateHud(s, false); return; }
    const modeId = s.modeId || 'operasi';
    const scoreG = modeId === 'wilayah' ? Math.ceil(s.scoreG) : s.scoreG;
    const scoreN = modeId === 'wilayah' ? Math.ceil(s.scoreN) : s.scoreN;
    this._txt('scoreG', String(scoreG)); this._txt('scoreN', String(scoreN));
    this._txt('time', s.timeStr); this._txt('diff', s.difficulty || 'REGULER');
    this._txt('modeName', s.modeName || 'OPERASI GARUDA');
    this._txt('aliveG', `${s.aliveG}/${s.totalG}`); this._txt('aliveN', `${s.aliveN}/${s.totalN}`);
    this._txt('hp', String(s.hp));
    this._txt('streak', String(s.streak)); this._txt('kills', String(s.kills)); this._txt('deaths', String(s.deaths)); this._txt('score', String(s.score));
    const prefix = modeId === 'bom' ? 'RONDE ' : modeId === 'wilayah' ? 'WILAYAH ' : '';
    this._txt('scoreLine', `${prefix}GARUDA ${scoreG} — ${scoreN} NAGA`);
    this._txt('objG', String(scoreG)); this._txt('objN', String(scoreN));
    this._setStyle('objGbar', 'width', `${Math.max(0, Math.min(100, (s.scoreG / Math.max(1, s.limit)) * 100))}%`);
    this._setStyle('objNbar', 'width', `${Math.max(0, Math.min(100, (s.scoreN / Math.max(1, s.limit)) * 100))}%`);
    this._setStyle('hpBar', 'width', `${Math.max(0, (s.hp / s.maxHp) * 100)}%`);
    this._setStyle('clock', 'width', `${Math.max(0, Math.min(100, (s.timeLeft / Math.max(1, s.timeTotal || 360)) * 100))}%`);

    // ---- panel objektif adaptif per mode ----
    let objTitle = `ELIMINASI <b>${s.limit}</b> LAWAN UNTUK MENGUASAI SEKTOR`;
    let extras = '';
    if (modeId === 'bom') {
      if (s.bomPhase === 'planted') {
        objTitle = s.defendTeam === 'garuda'
          ? `JINAKKAN BOM — <b class="danger">${Math.ceil(s.bombTimer)} DETIK</b>`
          : `LINDUNGI BOM — <b>${Math.ceil(s.bombTimer)} DETIK</b>`;
      } else if (s.bomPhase === 'roundEnd') {
        objTitle = 'RONDE SELESAI — MENYIAPKAN RONDE BERIKUTNYA';
      } else {
        objTitle = s.attackTeam === 'garuda'
          ? `RONDE ${s.round} — PASANG BOM DI SITUS <b>A / B</b>`
          : `RONDE ${s.round} — PERTAHANKAN SITUS <b>A / B</b>`;
      }
      const sites = (s.siteList || []).map((x) => `<span class="site-chip${x.planted ? ' is-planted' : ''}">SITUS ${x.label}</span>`).join('');
      const role = s.attackTeam === 'garuda' ? 'GARUDA MENYERANG' : 'GARUDA BERTAHAN';
      const bombLabel = s.bomPhase === 'planted' ? `BOM AKTIF ${s.timeStr}` : s.bomPhase === 'roundEnd' ? 'RONDE SELESAI' : 'BOM BELUM TERPASANG';
      extras = `<span class="obj-chip${s.attackTeam === 'garuda' ? ' is-good' : ' is-bad'}">${role}</span><span class="obj-chip${s.bomPhase === 'planted' ? ' is-danger' : ''}">${bombLabel}</span>${sites}`;
    } else if (modeId === 'wilayah') {
      objTitle = 'KUASAI ZONA UNTUK MENGURAS WILAYAH MUSUH';
      const zones = (s.zones || []).map((z) => `<span class="zone-chip${z.owner ? ` is-${z.owner}` : ''}${z.g > 0 && z.n > 0 ? ' is-contested' : ''}"><b>${z.label}</b><i><u style="width:${z.owner ? 100 : Math.round((z.progress || 0) * 100)}%"></u></i></span>`).join('');
      extras = `${zones}<span class="obj-chip">ZONA GARUDA ${s.ownedG} · NAGA ${s.ownedN}</span>`;
    }
    this._html('objTitle', objTitle);
    this._html('objExtras', extras);
    const modeClass = modeId === 'bom' ? 'mode-bom' : modeId === 'wilayah' ? 'mode-wilayah' : '';
    if (this._hudCache.__modeClass !== modeClass) {
      this._hudCache.__modeClass = modeClass;
      this.el.hud.classList.remove('mode-bom', 'mode-wilayah');
      if (modeClass) this.el.hud.classList.add(modeClass);
    }
    const plantedClass = modeId === 'bom' && !!s.bomPlanted;
    if (this._hudCache.__bomPlanted !== plantedClass) {
      this._hudCache.__bomPlanted = plantedClass;
      this.el.hud.classList.toggle('is-bom-planted', plantedClass);
    }
    if (c.lowHealth !== (s.hp < 35)) { c.lowHealth = s.hp < 35; this.el.hud.classList.toggle('low-health', s.hp < 35); }
    const stance = !s.alive ? 'TUMBANG' : s.crouch ? 'JONGKOK' : s.sprint ? 'LARI' : 'BERDIRI';
    this._txt('stance', stance);
    // respawn overlay
    if (c.alive !== s.alive) {
      c.alive = s.alive;
      this.el['respawn-overlay'].classList.toggle('is-visible', !s.alive);
      if (!s.alive) this.el.crosshair.classList.add('is-dead'); else this.el.crosshair.classList.remove('is-dead');
    }
    if (!s.alive) {
      const elim = s.respawnEnabled === false;
      const spec = s.spectate;
      const modeKey = `${elim ? 'elim' : 'resp'}:${modeId}:${spec ? `${spec.name}:${spec.team}` : ''}`;
      if (this._respawnModeKey !== modeKey) {
        this._respawnModeKey = modeKey;
        this.el['respawn-overlay'].classList.toggle('is-eliminated', elim);
        this.el['respawn-title'].textContent = spec ? 'MENONTON' : 'ANDA TUMBANG';
        if (elim) {
          this.el['respawn-desc'].textContent = spec
            ? `${spec.name} — ${TEAM[spec.team]?.long || spec.team}. Amati sisa pasukan sampai ronde selesai.`
            : 'Tidak ada respawn di mode ini. Amati rekan satu tim dan tunggu ronde berikutnya.';
          this.el['respawn-timer-box'].style.display = 'none';
          this.el['respawn-hint'].textContent = spec ? 'Q / E ATAU KLIK KIRI — GANTI TARGET' : 'RONDE BERIKUTNYA — SEMUA OPERATOR PULIH.';
        } else {
          this.el['respawn-desc'].textContent = 'Dukungan medis sedang menuju posisi Anda. Tetap tenang dan amati situasi.';
          this.el['respawn-timer-box'].style.display = '';
          this.el['respawn-hint'].textContent = 'Ganti senjata dan cari perlindungan segera setelah pulih.';
        }
      }
      if (s.respawnEnabled) {
        this.el['respawn-time'].textContent = s.respawnIn.toFixed(1);
        this.el['respawn-bar-fill'].style.width = `${Math.max(0, Math.min(100, (1 - s.respawnIn / 4.5) * 100))}%`;
      }
    }

    // prompt interaksi objektif (F untuk bom)
    if (s.prompt) {
      const ik = `${s.promptKind || ''}|${s.prompt}`;
      if (this._interactKey !== ik) {
        this._interactKey = ik;
        this.el['interact-prompt'].classList.add('is-visible');
        this.el['interact-prompt'].classList.toggle('no-key', s.promptKind === 'zone');
        this.el['interact-text'].textContent = s.prompt;
      }
      this._setStyle('interactFill', 'width', `${Math.round(Math.max(0, Math.min(1, s.promptProgress || 0)) * 100)}%`);
    } else if (this._interactKey !== '') {
      this._interactKey = '';
      this.el['interact-prompt'].classList.remove('is-visible');
    }
    // weapon
    const w = s.weapon;
    if (c.weaponId !== w.id) {
      c.weaponId = w.id;
      this.el['hud-weapon-icon'].innerHTML = gunSvg(w.id);
      this._hudCache.weaponName = undefined; this._hudCache.caliber = undefined; this._hudCache.role = undefined; this._hudCache.firemode = undefined;
      this._txt('weaponName', w.name); this._txt('caliber', w.caliber); this._txt('role', w.role); this._txt('firemode', w.melee ? 'TEBAS' : w.auto ? 'AUTO' : 'SEMI');
      this.el['hud-weapon-icon'].style.color = w.melee ? '#c9c9c9' : w.id === 'g2' ? '#b9bdaf' : '#aeb59a';
    }
    this._txt('mag', w.melee ? '∞' : String(s.mag)); this._txt('reserve', w.melee ? '' : String(s.reserve)); this._txt('grenades', String(s.grenades));
    if (this._hudEl?.mag) this._hudEl.mag.classList.toggle('is-low', !w.melee && s.mag <= Math.max(2, Math.floor(w.mag * 0.2)));
    this._setStyle('reload', 'width', s.reloading ? `${Math.round(s.reloadProgress * 100)}%` : '0%');
    const hint = w.melee ? 'KIRI — TEBAS' : s.reloading ? 'MENGISI ULANG…' : s.mag === 0 ? (s.reserve > 0 ? 'R — ISI ULANG' : 'AMUNISI HABIS') : s.canReload ? 'R — ISI ULANG' : 'SIAP TEMBAK';
    this._txt('weaponHint', hint);
    if (c.reloading !== s.reloading) { c.reloading = s.reloading; this.el['hud'].classList.toggle('is-reloading', s.reloading); }
    if (c.hp !== s.hp) { c.hp = s.hp; }
    const heading = this._headingFromYaw(s.yaw);
    if (this._compassHeading < 0 || Math.abs(this._compassHeading - heading) > 0.35) this._drawCompass(heading);
    if (s.locked !== c.locked) { c.locked = s.locked; }
    // scoreboard
    if (this.flags.scoreboard) {
      this._sbTimer = (this._sbTimer || 0) - 1;
      if (this._sbTimer <= 0) { this._sbTimer = 5; this._renderScoreboard(); }
    }
    this._refreshLockHint();
  }

  _setStyle(key, prop, val) {
    const c = this._hudCache;
    const k = `style:${key}:${prop}`;
    if (c[k] === val) return;
    c[k] = val;
    const el = this._hudEl?.[key];
    if (el) el.style[prop] = val;
  }

  _refreshLockHint() {
    const eng = this.engine;
    const p = eng.player;
    const show = eng.mode === 'playing' && !eng.paused && !this.flags.paused && !this.flags.result && !this.flags.briefing && !this.flags.settings && p && p.alive && !eng._locked && !eng.forceInput && !this.flags.loading;
    if (this.flags.lockHint === show) return;
    this.flags.lockHint = show;
    this.el['lock-hint'].classList.toggle('is-visible', show);
  }

  setLocked(locked) {
    this._locked = locked;
    this._refreshLockHint();
  }

  setScoreboard(on) {
    this.flags.scoreboard = !!on;
    this.el.scoreboard.classList.toggle('is-open', !!on);
    if (on) { this._sbTimer = 0; this._renderScoreboard(); }
  }

  _renderScoreboard() {
    const rows = this.engine.getScoreboardData();
    const meta = this.engine.meta || {};
    const modeId = this.engine.modeId || 'operasi';
    const R = this.engine.rules || MODES.operasi;
    const sbPrefix = modeId === 'bom' ? 'RONDE ' : modeId === 'wilayah' ? 'WILAYAH ' : '';
    const gScore = modeId === 'wilayah' ? Math.ceil(this.engine.scores.garuda) : this.engine.scores.garuda;
    const nScore = modeId === 'wilayah' ? Math.ceil(this.engine.scores.naga) : this.engine.scores.naga;
    this.el['sb-map'].textContent = meta.name || '';
    this.el['sb-score'].textContent = `${sbPrefix}GARUDA ${gScore} — ${nScore} NAGA`;
    if (this.el['sb-foot-objective']) {
      this.el['sb-foot-objective'].textContent = modeId === 'bom'
        ? `SATU NYAWA — RONDE ${this.engine.bom?.round || 1} • ${this.engine.bom?.attackTeam === 'garuda' ? 'GARUDA MENYERANG' : 'NAGA MENYERANG'}`
        : modeId === 'wilayah'
          ? 'KUASAI ZONA — WILAYAH HABIS = MENANG'
          : `OBJEKTIF ${R.limit} ELIMINASI`;
    }
    const order = { garuda: 0, naga: 1 };
    rows.sort((a, b) => (order[a.team] - order[b.team]) || (b.kills - a.kills) || (a.deaths - b.deaths));
    const rowHtml = (r) => `<div class="sb-row ${r.team}${r.isPlayer ? ' is-player' : ''}${r.alive ? '' : ' is-dead'}">
      <span class="sb-op"><i class="dot ${r.team === 'garuda' ? 'ally' : 'enemy'}"></i><b>${r.name}</b>${r.isPlayer ? '<em>ANDA</em>' : ''}<small>${r.weapon}</small></span>
      <span>${r.kills}</span><span>${r.deaths}</span><span>${r.score}</span><span class="sb-status">${r.alive ? 'AKTIF' : (R.respawn ? 'PULIH' : 'GUGUR')}</span></div>`;
    const g = rows.filter((r) => r.team === 'garuda'), n = rows.filter((r) => r.team === 'naga');
    this.el['sb-rows'].innerHTML = `<div class="sb-team-head garuda"><span><i></i> SATUAN GARUDA</span><b>${gScore}</b></div>${g.map(rowHtml).join('')}<div class="sb-team-head naga"><span><i></i> KOALISI NAGA</span><b>${nScore}</b></div>${n.map(rowHtml).join('')}`;
  }

  setCrosshair(gap, st) {
    const c = this._chCache;
    const g = Math.round(gap * 2) / 2;
    if (c.gap !== g) { c.gap = g; this.el.crosshair.style.setProperty('--gap', `${g}px`); }
    const mask = (st.ads ? 1 : 0) | (st.reload ? 2 : 0) | (st.dead ? 4 : 0) | (st.scoped ? 8 : 0) | (st.sprint ? 16 : 0);
    if (c.mask !== mask) {
      c.mask = mask;
      this.el.crosshair.classList.toggle('is-ads', !!(mask & 1));
      this.el.crosshair.classList.toggle('is-reload', !!(mask & 2));
      this.el.crosshair.classList.toggle('is-dead', !!(mask & 4));
      this.el.crosshair.classList.toggle('is-scoped', !!(mask & 8));
      this.el.crosshair.classList.toggle('is-sprint', !!(mask & 16));
    }
  }

  setScope(on, level = 0) {
    const v = on ? Math.round(level * 20) / 20 : 0;
    if (this._lastScope === v) { return; }
    this._lastScope = v;
    this.el['scope-overlay'].style.opacity = v > 0.01 ? String(Math.min(1, v * 1.2)) : '0';
    const onNow = v > 0.1;
    if (this._scopeOn !== onNow) { this._scopeOn = onNow; this.el['scope-overlay'].classList.toggle('is-on', onNow); }
  }

  /* ================================================================ */
  /*  FEEDBACK                                                         */
  /* ================================================================ */

  hitmarker(kind = 'hit') {
    const el = this.el.hitmarker;
    el.classList.remove('show', 'hit', 'head', 'kill', 'kill-head');
    // reflow agar animasi dapat diputar ulang
    void el.offsetWidth;
    el.classList.add('show', kind);
    clearTimeout(this._hmTimer);
    this._hmTimer = setTimeout(() => el.classList.remove('show', 'hit', 'head', 'kill', 'kill-head'), 190);
  }

  notice(text, kind = 'info') {
    const el = document.createElement('div');
    el.className = `notice ${kind}`;
    el.textContent = text;
    const stack = this.el['notice-stack'];
    stack.appendChild(el);
    while (stack.children.length > 4) stack.removeChild(stack.firstChild);
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 260); }, 1900);
  }

  announce(main, sub = '', tone = 'info', duration = 1600) {
    const box = this.el.announce;
    this.el['announce-main'].textContent = main;
    this.el['announce-sub'].textContent = sub;
    box.className = `announce is-visible tone-${tone}`;
    clearTimeout(this._annTimer);
    this._annTimer = setTimeout(() => { box.classList.remove('is-visible'); }, duration);
  }

  pushKill(entry) {
    const el = document.createElement('div');
    el.className = `kf-row${entry.playerKill ? ' by-player' : ''}${entry.playerVictim ? ' victim-player' : ''}`;
    el.innerHTML = `<b class="kf-killer ${entry.killerTeam || ''}">${entry.killer}</b><span class="kf-weapon">${entry.headshot ? '<i class="hs">HS</i>' : ''}${entry.weapon}</span><b class="kf-victim ${entry.victimTeam || ''}">${entry.victim}</b>`;
    const feed = this.el.killfeed;
    feed.appendChild(el);
    while (feed.children.length > 5) feed.removeChild(feed.firstChild);
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 300); }, 5600);
  }

  damageArc(angle, amount) {
    const wrap = this.el['damage-arcs'];
    if (!wrap) return;
    const el = document.createElement('div');
    el.className = 'dmg-arc';
    el.style.setProperty('--rot', `${angle.toFixed(3)}rad`);
    el.style.opacity = String(Math.min(1, 0.55 + amount / 45));
    wrap.appendChild(el);
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 500); }, 650);
  }

  flashDamage(amount) {
    const el = this.el['hud-damage'];
    if (!el) return;
    el.style.transition = 'none';
    el.style.opacity = String(Math.min(0.9, 0.35 + amount / 55));
    void el.offsetWidth;
    el.style.transition = 'opacity 0.65s ease-out';
    el.style.opacity = '0';
  }

  updateFps(fps, stats) {
    if (!this.engine.settings.showFps) return;
    this.el['fps-readout'].textContent = `FPS ${Math.round(fps)}  ·  DRAW ${stats.calls}  ·  TRI ${(stats.triangles / 1000).toFixed(0)}K`;
  }

  setRespawnText(t) {
    if (this.el['respawn-time']) this.el['respawn-time'].textContent = t.toFixed(1);
  }

  /* ================================================================ */
  /*  KOMPAS & MINIMAP                                                 */
  /* ================================================================ */

  _headingFromYaw(yaw) {
    let h = (-yaw * 180 / Math.PI) % 360;
    if (h < 0) h += 360;
    return h;
  }

  _drawCompass(heading) {
    this._compassHeading = heading;
    const ctx = this._compassCtx, cv = this.el['compass-canvas'];
    const w = cv.width, h = cv.height, cx = w / 2;
    const span = 72, ppd = w / (span * 2);
    ctx.clearRect(0, 0, w, h);
    const names = { 0: 'U', 45: 'TL', 90: 'T', 135: 'TG', 180: 'S', 225: 'BD', 270: 'B', 315: 'BL' };
    ctx.textAlign = 'center';
    const start = Math.floor((heading - span) / 5) * 5;
    for (let deg = start; deg <= heading + span + 0.01; deg += 5) {
      const x = cx + (deg - heading) * ppd;
      if (x < -20 || x > w + 20) continue;
      const dn = ((deg % 360) + 360) % 360;
      const major = dn % 45 === 0, mid = dn % 15 === 0;
      const fade = Math.max(0, 1 - Math.abs(x - cx) / (w * 0.5)) ** 0.7;
      if (major) {
        ctx.strokeStyle = `rgba(255,205,138,${0.9 * fade})`; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(x, 30); ctx.lineTo(x, 38); ctx.stroke();
        ctx.fillStyle = `rgba(255,232,203,${0.95 * fade})`;
        ctx.font = '700 13px "Barlow Condensed", sans-serif';
        ctx.fillText(names[dn] || '', x, 15);
      } else if (mid) {
        ctx.strokeStyle = `rgba(232,226,210,${0.8 * fade})`; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(x, 32); ctx.lineTo(x, 38); ctx.stroke();
        ctx.fillStyle = `rgba(218,213,198,${0.82 * fade})`;
        ctx.font = '500 9px "IBM Plex Mono", monospace';
        ctx.fillText(String(dn), x, 15);
      } else {
        ctx.strokeStyle = `rgba(232,226,210,${0.36 * fade})`; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x, 34); ctx.lineTo(x, 38); ctx.stroke();
      }
    }
    this.el['compass-deg'].textContent = `${String(Math.round(heading) % 360).padStart(3, '0')}°`;
  }

  _miniProject(x, z) {
    const m = this._mini; if (!m) return [0, 0];
    return [m.pad + (x - m.b.minX) * m.scale, m.pad + (z - m.b.minZ) * m.scale];
  }

  _buildMinimapStatic() {
    const eng = this.engine;
    if (!eng.map) return;
    const size = 220, pad = 8;
    const b = eng.map.bounds;
    const scale = (size - pad * 2) / Math.max(b.maxX - b.minX, b.maxZ - b.minZ);
    this._mini = { b, pad, scale, size };
    const cv = document.createElement('canvas'); cv.width = size; cv.height = size;
    const ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, size, size);
    const grd = ctx.createLinearGradient(0, 0, size, size);
    grd.addColorStop(0, '#101815'); grd.addColorStop(1, '#0a0f0e');
    ctx.fillStyle = grd; ctx.fillRect(0, 0, size, size);
    // grid
    ctx.strokeStyle = 'rgba(232,226,210,0.055)'; ctx.lineWidth = 1;
    for (let x = 0; x <= size; x += (size - pad * 2) / 6) { ctx.beginPath(); ctx.moveTo(x + pad, pad); ctx.lineTo(x + pad, size - pad); ctx.stroke(); ctx.beginPath(); ctx.moveTo(pad, x + pad); ctx.lineTo(size - pad, x + pad); ctx.stroke(); }
    // collider map
    const [ox, oy] = this._miniProject(b.minX, b.minZ);
    const s = scale;
    for (const c of eng.blocks) {
      const x = pad + (c.minX - b.minX) * s, y = pad + (c.minZ - b.minZ) * s;
      const w = (c.maxX - c.minX) * s, h = (c.maxZ - c.minZ) * s;
      if (w < 0.4 && h < 0.4) continue;
      if (c.tag === 'boundary') continue;
      if (c.tag === 'building') ctx.fillStyle = 'rgba(110,122,111,0.62)';
      else if (c.tag === 'train' || c.tag === 'vehicle' || c.tag === 'container') ctx.fillStyle = 'rgba(82,102,103,0.72)';
      else if (c.tag === 'cover' || c.maxY < 1.6) ctx.fillStyle = 'rgba(132,126,109,0.54)';
      else ctx.fillStyle = 'rgba(92,100,91,0.45)';
      ctx.fillRect(x, y, Math.max(1, w), Math.max(1, h));
    }
    ctx.strokeStyle = 'rgba(255,205,138,0.38)'; ctx.lineWidth = 1.2;
    ctx.strokeRect(pad, pad, size - pad * 2, size - pad * 2);
    // sudut aksen
    ctx.strokeStyle = 'rgba(255,205,138,0.85)'; ctx.lineWidth = 1.6;
    for (const [cx, cy, dx, dy] of [[pad, pad, 1, 1], [size - pad, pad, -1, 1], [pad, size - pad, 1, -1], [size - pad, size - pad, -1, -1]]) {
      ctx.beginPath(); ctx.moveTo(cx + dx * 12, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + dy * 12); ctx.stroke();
    }
    this._miniStatic = cv;
  }

  updateMinimap() {
    const eng = this.engine, p = eng.player, m = this._mini;
    if (!m || !this._miniStatic) return;
    const ctx = this._miniCtx, size = m.size;
    ctx.clearRect(0, 0, size, size);
    ctx.drawImage(this._miniStatic, 0, 0);
    const now = performance.now();
    const [px, py] = this._miniProject(p.pos.x, p.pos.z);
    // kerucut pandang pemain
    const head = -p.yaw - Math.PI / 2; // arah hadap di koordinat kanvas
    const coneR = 46;
    const g = ctx.createRadialGradient(px, py, 2, px, py, coneR);
    g.addColorStop(0, 'rgba(255,205,138,0.28)'); g.addColorStop(1, 'rgba(255,205,138,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(px, py); ctx.arc(px, py, coneR, head - 0.72, head + 0.72); ctx.closePath(); ctx.fill();
    // sekutu
    for (const b of eng.bots) {
      if (!b.alive) continue;
      const [bx, by] = this._miniProject(b.pos.x, b.pos.z);
      if (b.team === 'garuda') {
        ctx.fillStyle = '#79d3b4'; ctx.beginPath(); ctx.arc(bx, by, 3, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(8,14,12,0.8)'; ctx.lineWidth = 1; ctx.stroke();
      } else if (b.revealedUntil > now) {
        const fresh = (b.lastShotAt && now - b.lastShotAt < 1300);
        ctx.fillStyle = '#ef6b56'; ctx.beginPath();
        ctx.moveTo(bx, by - 4.2); ctx.lineTo(bx + 4.2, by); ctx.lineTo(bx, by + 4.2); ctx.lineTo(bx - 4.2, by); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(8,14,12,0.85)'; ctx.lineWidth = 1; ctx.stroke();
        if (fresh) { ctx.strokeStyle = 'rgba(255,205,138,0.7)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(bx, by, 7 + Math.sin(now * 0.01) * 1.4, 0, Math.PI * 2); ctx.stroke(); }
      }
    }
    // penanda objektif mode
    const modeId = eng.modeId || 'operasi';
    const drawObjMarker = (x, z, radius, color, label, filled = false, progress = 1) => {
      const [mx, my] = this._miniProject(x, z);
      const rr = Math.max(5, radius * m.scale);
      ctx.save();
      ctx.beginPath(); ctx.arc(mx, my, rr, 0, Math.PI * 2);
      ctx.fillStyle = filled ? `${color}44` : 'rgba(8,13,12,0.42)';
      ctx.fill();
      ctx.strokeStyle = color; ctx.lineWidth = 1.6; ctx.stroke();
      if (progress < 1) {
        ctx.beginPath(); ctx.arc(mx, my, rr - 2.2, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, Math.min(1, progress)));
        ctx.strokeStyle = '#ffe2b0'; ctx.lineWidth = 1.6; ctx.stroke();
      }
      ctx.fillStyle = color; ctx.font = '700 9px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(label), mx, my + 0.5);
      ctx.restore();
    };
    if (modeId === 'bom' && eng.bom) {
      for (const s of eng.bom.sites) {
        const planted = eng.bom.site === s && !!eng.bom.planted;
        const col = planted ? '#ff5a3c' : '#ffcd8a';
        drawObjMarker(s.x, s.z, s.r, col, s.label, planted, planted ? 1 : (eng.bom.plantSite === s ? eng.bom.plantProgress : 0));
      }
    } else if (modeId === 'wilayah' && eng.wilayah) {
      for (const z of eng.wilayah.zones) {
        const col = z.owner === 'garuda' ? '#7fe0b6' : z.owner === 'naga' ? '#ff6a55' : '#ffcd8a';
        drawObjMarker(z.x, z.z, z.r, col, z.label, !!z.owner, z.owner ? 1 : z.progress);
      }
    }
    // pemain
    ctx.save(); ctx.translate(px, py); ctx.rotate(head + Math.PI / 2);
    ctx.fillStyle = '#ffe2b0'; ctx.strokeStyle = '#101713'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(0, -7); ctx.lineTo(5.2, 5.2); ctx.lineTo(0, 2.8); ctx.lineTo(-5.2, 5.2); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
    // sweep scanline halus
    const sy = (now * 0.018) % size;
    ctx.fillStyle = 'rgba(255,205,138,0.035)'; ctx.fillRect(0, sy, size, 1.5);
  }
}
