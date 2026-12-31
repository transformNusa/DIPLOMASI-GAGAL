// main.js — titik masuk DIPLOMASI GAGAL.
import '@fontsource/barlow-condensed/500.css';
import '@fontsource/barlow-condensed/600.css';
import '@fontsource/barlow-condensed/700.css';
import '@fontsource/barlow-condensed/800.css';
import '@fontsource/barlow-condensed/900.css';
import '@fontsource/barlow/400.css';
import '@fontsource/barlow/500.css';
import '@fontsource/barlow/600.css';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import '@fontsource/ibm-plex-mono/600.css';
import './styles.css';
import { MAP_META, MAP_ORDER } from './world/maps/index.js';
import { SoundEngine } from './game/audio.js';
import { GameEngine } from './game/engine.js';
import { UIManager } from './ui.js';
import {
  DEFAULT_SETTINGS, DIFFICULTY, WEAPON_ORDER, MODES, loadSettings, saveSettings, loadProfile,
} from './game/config.js';

const boot = document.getElementById('boot');
const bootStatus = document.getElementById('boot-status');

function setBoot(text, pct) {
  if (bootStatus) bootStatus.textContent = text;
  const bar = boot?.querySelector('.boot-bar i');
  if (bar) bar.style.width = `${pct}%`;
}

class App {
  constructor(engine, ui, audio, settings) {
    this.engine = engine; this.ui = ui; this.audio = audio; this.settings = settings;
    this._busy = false;
    this._firstAudioUnlocked = false;
  }

  init() {
    const unlock = () => {
      if (this._firstAudioUnlocked) return;
      this._firstAudioUnlocked = true;
      this.audio.init();
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock);
    this.ui.onMapChanged(this.engine.mapId, this.engine.meta);
    this.ui.showMenu();
  }

  async selectMap(id, { initial = false } = {}) {
    if (this._busy || !MAP_META[id]) return;
    if (!initial && id === this.engine.mapId && this.engine.mode === 'menu') return;
    this._busy = true;
    const meta = MAP_META[id];
    if (!initial) this.ui.setLoading(true, meta.name);
    try {
      const ok = await this.engine.loadMap(id);
      if (ok) {
        this.engine.enterMenuMode();
        this.ui.onMapChanged(id, this.engine.meta);
        this.ui.setLoading(false);
      }
    } catch (err) {
      console.error('[DIPLOMASI GAGAL] gagal memuat medan', err);
      this.ui.setLoading(false);
      this.ui.showFatal?.(`Medan "${meta.name}" gagal dimuat: ${err?.message || err}`);
    } finally {
      this._busy = false;
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    }
  }

  openBriefing() { this.audio.init(); this.ui.openBriefing(); }
  closeBriefing() { this.ui.closeBriefing(); }
  openSettings() { this.audio.init(); this.ui.openSettings(); }
  closeSettings() { this.ui.closeSettings(); }

  startMatch(primary = 'ss2') {
    if (this._busy || !this.engine.mapLoaded) return;
    this.audio.init();
    this.ui.primary = primary;
    this.ui.closeBriefing();
    this.ui.closeSettings();
    this.engine.startMatch({ primary, mode: this.ui.modeId || 'operasi' });
    this.engine.requestPointerLock();
  }

  setMode(id) {
    if (!MODES[id]) return;
    this.ui.modeId = id;
    if (this.engine.mode === 'menu') this.engine.modeId = id;
    this.ui._refreshModes();
    this.ui.refreshMenu();
    if (this.ui.flags.briefing) this.ui._updateBriefing();
  }

  resumeGame() {
    this.ui.closeSettings();
    this.engine.resume();
  }

  restartMatch() {
    this.ui.closeSettings();
    this.ui.hidePause();
    this.engine.startMatch({ primary: this.engine.lastOptions?.primary || 'ss2', mode: this.engine.lastOptions?.mode || this.ui.modeId || 'operasi' });
    this.engine.requestPointerLock();
  }

  quitToMenu() {
    this.ui.closeSettings();
    this.engine.quitToMenu();
    this.ui.showMenu();
    this.ui.onMapChanged(this.engine.mapId, this.engine.meta);
  }

  lockPointer() {
    this.audio.init();
    this.engine.requestPointerLock();
  }

  updateSettings(patch) {
    const qualityChanged = Object.prototype.hasOwnProperty.call(patch, 'quality') && patch.quality !== this.settings.quality;
    Object.assign(this.settings, patch);
    this.engine.applySettings(this.settings, { qualityChanged });
    saveSettings(this.settings);
    this.ui._syncSettingsUI();
  }

  resetSettings() {
    this.updateSettings({ ...DEFAULT_SETTINGS });
  }
}

async function bootGame() {
  const params = new URLSearchParams(location.search);
  if (params.has('qa') || params.has('photo')) document.documentElement.classList.add('qa-instant');
  const settings = loadSettings();
  const qMap = params.get('map');
  const mapId = qMap && MAP_META[qMap] ? qMap : (MAP_ORDER.includes(localStorage.getItem('dg_last_map')) ? localStorage.getItem('dg_last_map') : 'kampung');
  if (params.get('difficulty') && DIFFICULTY[params.get('difficulty')]) settings.difficulty = params.get('difficulty');
  if (['rendah', 'sedang', 'tinggi'].includes(params.get('quality'))) settings.quality = params.get('quality');
  const audio = new SoundEngine();
  const canvas = document.getElementById('gl');

  setBoot('MEMERIKSA PERANGKAT GRAFIS…', 12);
  let engine;
  try {
    engine = new GameEngine(canvas, settings, audio);
  } catch (err) {
    console.error(err);
    if (bootStatus) bootStatus.textContent = 'WebGL 2 tidak tersedia. Gunakan browser Chrome/Edge/Firefox terbaru dan aktifkan akselerasi grafis.';
    window.__bootError = String(err?.stack || err);
    return;
  }
  if (MODES[params.get('mode')]) engine.modeId = params.get('mode');
  window.addEventListener('dg-fatal', (e) => {
    if (bootStatus) bootStatus.textContent = String(e.detail || 'Terjadi kesalahan.');
  });

  setBoot('MEMUAT HURUF & ANTARMUKA…', 24);
  try {
    await Promise.all([
      document.fonts.load('600 40px "Barlow Condensed"'), document.fonts.load('800 40px "Barlow Condensed"'),
      document.fonts.load('900 40px "Barlow Condensed"'), document.fonts.load('500 15px "Barlow"'),
      document.fonts.load('600 15px "Barlow"'), document.fonts.load('500 12px "IBM Plex Mono"'),
    ]);
  } catch { /* font fallback tetap dapat dipakai */ }

  const ui = new UIManager(null, engine);
  const app = new App(engine, ui, audio, settings);
  ui.app = app;
  engine.ui = ui;
  window.__dg = { app, ui, engine };

  setBoot('MEMBANGUN MEDAN PROSEDURAL…', 48);
  try {
    const ok = await engine.loadMap(mapId);
    if (!ok) throw new Error('Pemuatan medan dibatalkan.');
  } catch (err) {
    console.error(err);
    if (bootStatus) bootStatus.textContent = `Gagal membangun medan: ${err?.message || err}`;
    window.__bootError = String(err?.stack || err);
    return;
  }
  setBoot('MENYELARASKAN SISTEM OPERASI…', 86);
  try { localStorage.setItem('dg_last_map', mapId); } catch { /* abaikan */ }
  app.init();
  engine.enterMenuMode();
  ui._buildMinimapStatic();
  ui.refreshMenu();

  setBoot('SIAP. MENUNGGU PERINTAH.', 100);
  boot?.classList.add('is-done');
  setTimeout(() => { boot?.remove(); }, 750);

  window.__appReady = true;
  window.__dg.ui = ui;

  // Mode QA / auto-deploy: ?autostart=1&map=industri&weapon=ss2&difficulty=veteran&forceinput=1
  if (params.has('autostart')) {
    engine.forceInput = params.get('forceinput') !== '0';
    const primary = WEAPON_ORDER.includes(params.get('weapon')) ? params.get('weapon') : 'ss2';
    // tunggu satu frame agar font & layout siap
    await new Promise((r) => setTimeout(r, 80));
    app.startMatch(primary);
    if (params.has('photo')) {
      engine.hudTimer = 0;
      window.__photoMode = true;
    }
  }

  // API debug ringan untuk pengujian otomatis
  window.__dg.debug = {
    start: (opts = {}) => { if (MODES[opts.mode]) { app.ui.modeId = opts.mode; engine.modeId = opts.mode; } app.startMatch(opts.primary || 'ss2'); },
    look: (dx, dy) => engine._applyLook(dx, dy),
    teleport: (x, z, yaw = engine.player?.yaw || 0) => { if (engine.player) { engine.player.pos.set(x, 0, z); engine.player.yaw = yaw; } },
    win: () => { if (engine.scores) { engine.scores.garuda = 20; engine.matchOver = true; engine._pendingEnd = 'score'; } },
    lose: () => { if (engine.scores) { engine.scores.naga = 20; engine.matchOver = true; engine._pendingEnd = 'score'; } },
    setScore: (team, value) => { if (engine.scores && (team === 'garuda' || team === 'naga')) engine.scores[team] = value; },
    setTime: (sec) => { if (engine.timeLeft != null) { engine.timeLeft = sec; if (engine.rules?.time) engine.elapsed = Math.max(0, engine.rules.time - sec); } },
    killTeam: (team) => { for (const b of engine.bots) if (b.team === team && b.alive) { b.hp = 0; b.alive = false; b.ai.deadT = 0; b.model.group.visible = false; } if (team === 'garuda' && engine.player) { engine.player.hp = 0; engine.player.alive = false; engine.player.deathT = 0; } },
  };
}

bootGame().catch((err) => {
  console.error(err);
  if (bootStatus) bootStatus.textContent = `Kesalahan tak terduga: ${err?.message || err}`;
  window.__bootError = String(err?.stack || err);
});
