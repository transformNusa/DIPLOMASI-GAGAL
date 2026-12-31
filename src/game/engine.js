// engine.js — mesin permainan DIPLOMASI GAGAL (bot skirmish, first-person).
// Menangani dunia 3D, pemain, regu bot, balistik, granat, skor, dan render.
import * as THREE from 'three';
import { MapBuilder, getKit } from '../world/kit.js';
import { MAP_MODULES } from '../world/maps/index.js';
import { createSky } from '../core/sky.js';
import { NavGrid } from './navigation.js';
import { Effects } from './effects.js';
import { createSoldier, createWeaponView, getMarkerMaterial } from './models.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import {
  WEAPONS, WEAPON_ORDER, DIFFICULTY, TEAM, SCORE_LIMIT, MATCH_TIME, RESPAWN_TIME, MODES, MODE_ORDER,
  ALLY_COUNT, ENEMY_COUNT, SQUAD, loadProfile, saveProfile,
} from './config.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const damp = (a, b, lambda, dt) => a + (b - a) * (1 - Math.exp(-lambda * dt));
const lerp = (a, b, t) => a + (b - a) * t;
const TAU = Math.PI * 2;
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3();
const _losDir = new THREE.Vector3();
let _gaussSpare = null;
function gauss() {
  if (_gaussSpare !== null) { const g = _gaussSpare; _gaussSpare = null; return g; }
  let u = 0, v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  const m = Math.sqrt(-2 * Math.log(u));
  _gaussSpare = m * Math.sin(TAU * v);
  return m * Math.cos(TAU * v);
}

const GradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uContrast: { value: 1.07 }, uSaturation: { value: 1.1 }, uVignette: { value: 0.24 },
    uShadow: { value: new THREE.Vector3(0.93, 1.0, 1.09) },
    uHighlight: { value: new THREE.Vector3(1.05, 1.01, 0.95) },
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uContrast, uSaturation, uVignette;
    uniform vec3 uShadow, uHighlight;
    varying vec2 vUv;
    void main() {
      vec4 c = texture2D(tDiffuse, vUv);
      float l = dot(c.rgb, vec3(0.299, 0.587, 0.114));
      c.rgb *= mix(vec3(1.0), uShadow, 1.0 - smoothstep(0.0, 0.55, l));
      c.rgb *= mix(vec3(1.0), uHighlight, smoothstep(0.45, 1.0, l));
      c.rgb = (c.rgb - 0.5) * uContrast + 0.5;
      c.rgb = mix(vec3(l), c.rgb, uSaturation);
      float d = length(vUv - 0.5);
      c.rgb *= 1.0 - uVignette * smoothstep(0.25, 0.72, d);
      gl_FragColor = vec4(clamp(c.rgb, 0.0, 1.0), c.a);
    }`,
};
function angleDiff(target, current) {
  let d = (target - current + Math.PI) % TAU;
  if (d < 0) d += TAU;
  return d - Math.PI;
}
function dirFromYawPitch(yaw, pitch, out) {
  const cp = Math.cos(pitch);
  out.set(-Math.sin(yaw) * cp, Math.sin(pitch), -Math.cos(yaw) * cp);
  return out;
}
function raySphere(ox, oy, oz, dx, dy, dz, cx, cy, cz, r, maxT) {
  const fx = ox - cx, fy = oy - cy, fz = oz - cz;
  const b = fx * dx + fy * dy + fz * dz;
  const c = fx * fx + fy * fy + fz * fz - r * r;
  const disc = b * b - c;
  if (disc < 0) return Infinity;
  const s = Math.sqrt(disc);
  let t = -b - s;
  if (t < 0.04) t = -b + s;
  if (t < 0.04 || t > maxT) return Infinity;
  return t;
}
function rayCapsuleY(ox, oy, oz, dx, dy, dz, cx, cz, y0, y1, r, maxT) {
  let best = Infinity;
  const fx = ox - cx, fz = oz - cz;
  const a = dx * dx + dz * dz;
  const b = 2 * (fx * dx + fz * dz);
  const c = fx * fx + fz * fz - r * r;
  if (a > 1e-8) {
    const disc = b * b - 4 * a * c;
    if (disc >= 0) {
      const s = Math.sqrt(disc);
      for (const t of [(-b - s) / (2 * a), (-b + s) / (2 * a)]) {
        if (t > 0.04 && t < maxT) {
          const y = oy + dy * t;
          if (y >= y0 && y <= y1 && t < best) best = t;
        }
      }
    }
  }
  const th = raySphere(ox, oy, oz, dx, dy, dz, cx, y1, cz, r, maxT);
  if (th < best) best = th;
  const tb = raySphere(ox, oy, oz, dx, dy, dz, cx, y0, cz, r, maxT);
  if (tb < best) best = tb;
  return best;
}

export class GameEngine {
  constructor(canvas, settings, audio) {
    this.canvas = canvas;
    this.settings = settings;
    this.audio = audio;
    this.ui = null;
    this.mode = 'boot';
    this.paused = false;
    this.mapLoaded = false;
    this.map = null;
    this.mapId = null;
    this.meta = null;
    this.blocks = [];
    this.nav = null;
    this.bots = [];
    this.player = null;
    this.grenades = [];
    this.scores = { garuda: 0, naga: 0 };
    this.timeLeft = MATCH_TIME;
    this.elapsed = 0;
    this.matchOver = false;
    this.primaryId = 'ss2';
    this.difficulty = DIFFICULTY.reguler;
    this.lastOptions = { primary: 'ss2' };
    this.modeId = 'operasi';
    this.rules = MODES.operasi;
    this.scoreLimit = SCORE_LIMIT;
    this.timeTotal = MATCH_TIME;
    this.bom = null;
    this.wilayah = null;
    this._spectateEntity = null;
    this._spectateIndex = 0;
    this._spectateInit = false;
    this._spectatePos = new THREE.Vector3();
    this._objGroup = null;
    this._bomBeepAt = 0;
    this._loadToken = 0;
    this._lastTime = 0;
    this._renderW = 1280; this._renderH = 720;
    this._locked = false;
    this._suppressPause = false;
    this._scope = { on: false, level: 0 };
    this.forceInput = false;
    this.hudTimer = 0; this.minimapTimer = 0; this.compassTimer = 0; this.revealTimer = 0; this.scoreboardTimer = 0;
    this.fps = 60; this._fpsFrames = 0; this._fpsTime = 0; this._perfTimer = 0; this._perfGood = 0;
    this._resolutionScale = 1;
    this._perfThreshold = 1.0;
    this._fpsUiTimer = 0;
    this._hudLast = {};
    this.viewSway = { x: 0, y: 0 };
    this.input = {
      keys: new Set(), fireHeld: false, ads: false, triggerReady: false, jumpQueued: false, scoreboard: false, force: false,
    };
    this.sway = new THREE.Vector2();
    this._shadowTimer = 0;
    this._shadowDirty = true;
    this._sunFocus = new THREE.Vector3();
    this._sunFocusInit = false;
    this._shadowDt = 0.016;
    this._menuRenderAcc = 0;
    this._sunDir = new THREE.Vector3(0.45, 0.5, 0.74).normalize();
    this._envRT = null;
    this.practical = null;
    this.composer = null;
    this._postFallback = false;
    this._postBloom = null;
    this._postBokeh = null;
    this._postGrade = null;
    this.fill = null;
    this.flashTimer = 0;
    this.kick = 0;
    this.shakeTime = 0; this.shakeDuration = 0; this.shakeStrength = 0; this.shakePitch = 0;
    this.hitStats = { lastHitAt: 0 };
    this.camera = new THREE.PerspectiveCamera(78, 16 / 9, 0.055, 520);
    this.camera.rotation.order = 'YXZ';
    this.viewCamera = new THREE.PerspectiveCamera(54, 16 / 9, 0.025, 12);
    this.viewScene = new THREE.Scene();
    this.scene = null;
    this.viewWeapons = {};
    this._initRenderer();
    this._initViewScene();
    this._bindEvents();
    this._loop = this._loop.bind(this);
    this._lastTime = performance.now();
    requestAnimationFrame(this._loop);
  }

  /* ================================================================ */
  /*  SETUP                                                            */
  /* ================================================================ */

  _initRenderer() {
    const r = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: this.settings.quality !== 'rendah', powerPreference: 'high-performance', stencil: false, alpha: false, depth: true });
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.0;
    r.shadowMap.enabled = this.settings.quality !== 'rendah';
    r.shadowMap.type = this.settings.quality === 'tinggi' ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    r.shadowMap.autoUpdate = false;
    r.shadowMap.needsUpdate = true;
    r.autoClear = false;
    r.info.autoReset = false;
    this.renderer = r;
    this._resize();
  }

  _initViewScene() {
    RectAreaLightUniformsLib.init();
    this.viewScene.add(new THREE.AmbientLight(0xd8d6cc, 0.78));
    const key = new THREE.DirectionalLight(0xfff0d6, 2.6);
    key.position.set(-1.4, 2.6, 1.6); this.viewScene.add(key);
    // softbox utama: area light besar memberi highlight lebar dan lembut di senjata/tangan
    const softbox = new THREE.RectAreaLight(0xffe6c8, 3.8, 5.2, 3.2);
    softbox.position.set(-1.6, 2.8, 2.0); softbox.lookAt(0, 0, 0);
    this.viewScene.add(softbox);
    const rim = new THREE.DirectionalLight(0x9fb7d0, 2.1);
    rim.position.set(2.2, 0.4, -1.4); this.viewScene.add(rim);
    const low = new THREE.DirectionalLight(0xc89a66, 0.72);
    low.position.set(0.2, -1.2, 0.4); this.viewScene.add(low);
    const edge = new THREE.DirectionalLight(0x6fa8ff, 0.85);
    edge.position.set(-2.4, 0.6, -1.8); this.viewScene.add(edge);
    for (const id of [...WEAPON_ORDER, 'g2', 'knife']) {
      const v = createWeaponView(id);
      v.root.visible = false;
      this.viewWeapons[id] = { ...v, kickOffset: 0 };
      this.viewScene.add(v.root);
    }
  }

  _bindEvents() {
    this._onKeyDown = (e) => {
      if (e.code === 'F5' || e.code === 'F12' || (e.ctrlKey && e.code === 'KeyR')) return;
      if (this.mode !== 'playing') return;
      if (e.code === 'Escape') {
        if (!this._locked) { this.pause(); e.preventDefault(); }
        return;
      }
      if (e.code === 'Tab') {
        e.preventDefault();
        this.input.scoreboard = true;
        this.ui?.setScoreboard(true);
        return;
      }
      const tracked = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'KeyF', 'ShiftLeft', 'ShiftRight', 'Space', 'KeyC', 'KeyR', 'KeyG', 'Digit1', 'Digit2', 'Digit3', 'ControlLeft'];
      if (tracked.includes(e.code)) e.preventDefault();
      this.input.keys.add(e.code);
      if (e.repeat) return;
      if (this.paused) return;
      if (this.player && !this.player.alive && this.rules && this.rules.respawn === false) {
        if (e.code === 'KeyQ') { this._cycleSpectate(-1); e.preventDefault(); return; }
        if (e.code === 'KeyE') { this._cycleSpectate(1); e.preventDefault(); return; }
      }
      if (e.code === 'Space') this.input.jumpQueued = true;
      else if (e.code === 'KeyC' || e.code === 'ControlLeft') this._toggleCrouch();
      else if (e.code === 'KeyR') this._startReload();
      else if (e.code === 'KeyG') this._throwGrenade(performance.now());
      else if (e.code === 'Digit1') this._switchWeapon(this.player?.primaryId, 'primary');
      else if (e.code === 'Digit2') this._switchWeapon('g2', 'sidearm');
      else if (e.code === 'Digit3') this._switchWeapon('knife', 'melee');
    };
    this._onKeyUp = (e) => {
      this.input.keys.delete(e.code);
      if (e.code === 'Tab') { this.input.scoreboard = false; this.ui?.setScoreboard(false); }
    };
    this._onMouseDown = (e) => {
      if (this.mode !== 'playing' || this.paused) return;
      if (this.player && !this.player.alive && this.rules && this.rules.respawn === false && e.button === 0) {
        this._cycleSpectate(1); return;
      }
      const ok = this._locked || this.forceInput;
      if (!ok) return;
      if (document.activeElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;
      if (e.button === 0) { this.input.fireHeld = true; this.input.triggerReady = true; }
      else if (e.button === 2) { this.input.ads = true; }
    };
    this._onMouseUp = (e) => {
      if (e.button === 0) { this.input.fireHeld = false; this.input.triggerReady = false; }
      else if (e.button === 2) this.input.ads = false;
    };
    this._onMouseMove = (e) => {
      if (this.mode !== 'playing' || this.paused || !this.player || !this.player.alive) return;
      if (!(this._locked || this.forceInput)) return;
      const dx = e.movementX || 0, dy = e.movementY || 0;
      if (!dx && !dy) return;
      this._applyLook(dx, dy);
    };
    this._onPointerLock = () => {
      const locked = document.pointerLockElement === this.canvas;
      const was = this._locked;
      this._locked = locked;
      this.ui?.setLocked(locked);
      if (!locked && was && this.mode === 'playing' && !this.paused) {
        if (this._suppressPause) { this._suppressPause = false; return; }
        this.pause();
      } else if (locked) { this._suppressPause = false; }
    };
    this._onContext = (e) => e.preventDefault();
    this._onResize = () => this._resize();
    this._onBlur = () => { if (this.mode === 'playing' && !this.paused && this._locked) this.pause(); };
    this._onVisibility = () => { if (document.hidden && this.mode === 'playing' && !this.paused) this.pause(); };

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    document.addEventListener('mousedown', this._onMouseDown);
    document.addEventListener('mouseup', this._onMouseUp);
    document.addEventListener('mousemove', this._onMouseMove);
    document.addEventListener('pointerlockchange', this._onPointerLock);
    this.canvas.addEventListener('contextmenu', this._onContext);
    window.addEventListener('resize', this._onResize);
    window.addEventListener('blur', this._onBlur);
    document.addEventListener('visibilitychange', this._onVisibility);
  }

  _clearInput() {
    this.input.keys.clear();
    this.input.fireHeld = false; this.input.ads = false; this.input.triggerReady = false;
    this.input.jumpQueued = false; this.input.scoreboard = false;
    this.ui?.setScoreboard(false);
  }

  _resize() {
    const w = Math.max(320, window.innerWidth), h = Math.max(240, window.innerHeight);
    this._renderW = w; this._renderH = h;
    if (!this.renderer) return;
    this._applyRenderSize();
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    this.viewCamera.aspect = w / h; this.viewCamera.updateProjectionMatrix();
  }

  _qualityDpr() {
    const dev = window.devicePixelRatio || 1;
    if (this.settings.quality === 'rendah') return Math.min(dev, 1) * 0.68;
    if (this.settings.quality === 'tinggi') return Math.min(dev, 1.25);
    return Math.min(dev, 1.0);
  }

  _applyRenderSize() {
    const r = this.renderer; if (!r) return;
    const pr = Math.max(0.35, this._qualityDpr() * this._resolutionScale);
    r.setPixelRatio(pr);
    r.setSize(this._renderW, this._renderH, false);
    if (this.composer) {
      this.composer.setPixelRatio(pr);
      this.composer.setSize(this._renderW, this._renderH);
    }
  }

  _initPost() {
    if (this.composer) { try { this.composer.dispose?.(); } catch { /* sudah dibersihkan */ } this.composer = null; }
    if (!this.scene) return;
    const composer = new EffectComposer(this.renderer);
    composer.setPixelRatio(this.renderer.getPixelRatio());
    composer.setSize(this._renderW, this._renderH);
    const bokeh = new BokehPass(this.scene, this.camera, { focus: 24, aperture: 0.00007, maxblur: 0.0035 });
    const bloom = new UnrealBloomPass(new THREE.Vector2(this._renderW, this._renderH), 0.24, 0.5, 0.8);
    const grade = new ShaderPass(GradeShader);
    composer.addPass(new RenderPass(this.scene, this.camera));
    composer.addPass(bokeh);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
    composer.addPass(grade);
    this.composer = composer;
    this._postBokeh = bokeh; this._postBloom = bloom; this._postGrade = grade;
    this._applyPostQuality();
  }

  _applyPostQuality() {
    const on = this.settings.quality === 'tinggi';
    if (this._postBloom) this._postBloom.enabled = on;
    if (this._postGrade) this._postGrade.enabled = on;
    if (this._postBokeh) this._postBokeh.enabled = false;
  }

  _applyQuality(force = false) {
    const shadow = this.settings.quality !== 'rendah';
    const r = this.renderer;
    const wantType = this.settings.quality === 'tinggi' ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    if (r.shadowMap.type !== wantType) {
      r.shadowMap.type = wantType;
      if (this.scene) this.scene.traverse((o) => {
        if (!o.isMesh || !o.material) return;
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) m.needsUpdate = true;
      });
      this._shadowDirty = true;
    }
    if (this.sun) {
      const size = this.settings.quality === 'tinggi' ? 2048 : 1024;
      if (this.sun.shadow.mapSize.x !== size) {
        this.sun.shadow.mapSize.set(size, size);
        this.sun.shadow.map?.dispose(); this.sun.shadow.map = null;
        this._shadowDirty = true;
      }
    }
    if (r.shadowMap.enabled !== shadow) {
      r.shadowMap.enabled = shadow;
      if (this.sun) {
        this.sun.castShadow = shadow;
        if (shadow) { this.sun.shadow.map?.dispose(); this.sun.shadow.map = null; this.sun.shadow.needsUpdate = true; this._shadowTimer = 0; this._shadowDirty = true; }
      }
      if (this.scene) this.scene.traverse((o) => {
        if (!o.isMesh || !o.material) return;
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) m.needsUpdate = true;
      });
    }
    r.shadowMap.autoUpdate = false;
    if (shadow) r.shadowMap.needsUpdate = true;
    this._applyEnvironment();
    if (this.settings.quality === 'tinggi') {
      if (!this.composer) this._initPost();
    } else if (this.composer) {
      try { this.composer.dispose?.(); } catch { /* sudah dibersihkan */ }
      this.composer = null; this._postBloom = null; this._postBokeh = null; this._postGrade = null;
    }
    this._applyPostQuality();
    if (this.practical) this.practical.visible = this.settings.quality !== 'rendah';
    if (force) { this._resolutionScale = 1; this._perfTimer = 0; this._perfThreshold = 1.0; this._perfGood = 0; this._shadowDirty = true; this._postFallback = false; }
    this._applyRenderSize();
    if (this.audio) this.audio.setVolume(this.settings.volume);
  }

  /* ---------- lingkungan PBR & bayangan ---------- */

  _prepareKitTextures() {
    try {
      const kit = getKit();
      const iso = this.settings.quality === 'tinggi' ? 8 : this.settings.quality === 'sedang' ? 4 : 2;
      const max = Math.min(iso, this.renderer.capabilities.getMaxAnisotropy());
      for (const t of Object.values(kit.textures)) {
        if (t.anisotropy !== max) { t.anisotropy = max; t.needsUpdate = true; }
      }
    } catch { /* tekstur akan memakai aniso bawaan */ }
  }

  _setupEnvironment(env) {
    if (this._envRT) { this._envRT.dispose(); this._envRT = null; }
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256;
    const ctx = cv.getContext('2d');
    const css = (hex) => `#${new THREE.Color(hex).getHexString()}`;
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, css(env.skyTop)); g.addColorStop(0.4, css(env.skyHorizon)); g.addColorStop(0.5, css(env.skyHorizon));
    g.addColorStop(0.55, css(env.skyGround)); g.addColorStop(1, '#141715');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 256);
    const hg = ctx.createLinearGradient(0, 92, 0, 142);
    hg.addColorStop(0, 'rgba(255,255,255,0)'); hg.addColorStop(0.5, 'rgba(255,224,186,0.36)'); hg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = hg; ctx.fillRect(0, 92, 512, 50);
    const dir = new THREE.Vector3(...env.sunDir).normalize();
    const su = Math.atan2(dir.x, dir.z) / (Math.PI * 2) + 0.5;
    const sv = 0.5 - Math.asin(clamp(dir.y, -1, 1)) / Math.PI;
    const sx = su * 512, sy = clamp(sv, 0.08, 0.92) * 256;
    const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, 78);
    sg.addColorStop(0, 'rgba(255,247,226,1)'); sg.addColorStop(0.18, 'rgba(255,224,178,0.88)');
    sg.addColorStop(0.5, 'rgba(255,180,112,0.32)'); sg.addColorStop(1, 'rgba(255,160,90,0)');
    ctx.fillStyle = sg; ctx.fillRect(0, 0, 512, 256);
    const tex = new THREE.CanvasTexture(cv);
    tex.mapping = THREE.EquirectangularReflectionMapping; tex.colorSpace = THREE.SRGBColorSpace;
    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      const rt = pmrem.fromEquirectangular(tex);
      this._envRT = rt.texture;
      pmrem.dispose();
    } catch { this._envRT = null; }
    tex.dispose();
    this._applyEnvironment();
  }

  _applyEnvironment() {
    const on = this.settings.quality !== 'rendah' && !!this._envRT;
    if (this.scene) {
      this.scene.environment = on ? this._envRT : null;
      this.scene.environmentIntensity = this.settings.quality === 'tinggi' ? 0.55 : 0.42;
    }
    this.viewScene.environment = on ? this._envRT : null;
    this.viewScene.environmentIntensity = 0.92;
  }

  _setSunFocus(focus) {
    const b = this.map?.bounds;
    let x = focus.x, z = focus.z;
    if (b) { x = clamp(x, b.minX + 6, b.maxX - 6); z = clamp(z, b.minZ + 6, b.maxZ - 6); }
    const y = 0.35;
    if (this.sun) {
      this.sun.target.position.set(x, y, z);
      this.sun.position.set(x + this._sunDir.x * 86, y + this._sunDir.y * 86, z + this._sunDir.z * 86);
      this.sun.target.updateMatrixWorld();
      this.sun.updateMatrixWorld();
    }
    if (this.fill) {
      this.fill.target.position.set(x, y, z);
      this.fill.position.set(x - this._sunDir.x * 38, y + 16, z - this._sunDir.z * 38);
      this.fill.target.updateMatrixWorld();
      this.fill.updateMatrixWorld();
    }
  }

  /* ================================================================ */
  /*  DUNIA / MAP                                                      */
  /* ================================================================ */

  _teardownWorld() {
    if (this.composer) { try { this.composer.dispose?.(); } catch { /* sudah dibersihkan */ } this.composer = null; }
    this._postBloom = null; this._postBokeh = null; this._postGrade = null;
    this._disposeGrenades();
    this._clearObjectives();
    if (this._envRT) { this._envRT.dispose(); this._envRT = null; }
    this.viewScene.environment = null;
    this.fill = null;
    this.practical = null;
    if (this.effects) { this.effects.dispose(); this.effects = null; }
    if (this.scene) {
      this.scene.traverse((o) => { if (o.isLight && o.shadow?.map) o.shadow.map.dispose(); });
      this.scene.clear();
      this.scene = null;
    }
    if (this.sky) { this.sky.dispose(); this.sky = null; }
    if (this.map) { try { this.map.dispose(); } catch { /* sudah dibersihkan */ } this.map = null; }
    this.blocks = []; this.nav = null; this.mapLoaded = false;
    this.sun = null; this.hemi = null; this.sky = null; this.effects = null;
  }

  async loadMap(id) {
    const mod = MAP_MODULES[id];
    if (!mod) throw new Error(`Medan tidak dikenal: ${id}`);
    const token = ++this._loadToken;
    this._exitLock();
    this.mode = 'loading'; this.paused = false; this._clearInput();
    this._clearBots();
    this.player = null; this._hideAllViewWeapons();
    this._teardownWorld();
    await new Promise((res) => setTimeout(res, 24));
    if (token !== this._loadToken) return false;

    const t0 = performance.now();
    const b = new MapBuilder(id, mod.meta);
    mod.build(b);
    const map = b.finalize();
    this.map = map; this.mapId = id; this.meta = mod.meta; this.blocks = map.colliders;
    this.nav = new NavGrid(map.bounds, map.colliders);
    this._prepareKitTextures();

    const env = map.env;
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(env.fogColor, env.fogDensity);
    this.renderer.setClearColor(env.fogColor, 1);
    this.renderer.toneMappingExposure = env.exposure * 0.99;
    this.scene.add(map.root);

    this.sky = createSky(env);
    this.sky.mesh.position.set(0, 0, 0);
    this.scene.add(this.sky.mesh);
    this.hemi = new THREE.HemisphereLight(env.hemiSky, env.hemiGround, env.hemiIntensity);
    this.scene.add(this.hemi);
    const sunDir = new THREE.Vector3(...env.sunDir).normalize();
    const center = new THREE.Vector3((map.bounds.minX + map.bounds.maxX) / 2, 0, (map.bounds.minZ + map.bounds.maxZ) / 2);
    this.mapCenter = center;
    this._sunFocusInit = false;
    const sun = new THREE.DirectionalLight(env.sunColor, env.sunIntensity);
    this._sunDir.copy(sunDir);
    sun.position.copy(center).addScaledVector(sunDir, 86);
    sun.target.position.copy(center);
    this.scene.add(sun.target);
    sun.castShadow = this.settings.quality !== 'rendah';
    const ext = 33;
    sun.shadow.camera.left = -ext; sun.shadow.camera.right = ext;
    sun.shadow.camera.top = ext; sun.shadow.camera.bottom = -ext;
    sun.shadow.camera.near = 1; sun.shadow.camera.far = 190;
    sun.shadow.mapSize.set(this.settings.quality === 'tinggi' ? 2048 : 1024, this.settings.quality === 'tinggi' ? 2048 : 1024);
    sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.045;
    this.scene.add(sun);
    this.sun = sun;
    // cahaya isi lembut tanpa bayangan untuk mengangkat sisi gelap objek
    const fill = new THREE.DirectionalLight(env.hemiSky, 0.2);
    fill.position.copy(center).add(new THREE.Vector3(-sunDir.x * 38, 16, -sunDir.z * 38));
    fill.target.position.copy(center);
    this.scene.add(fill.target); this.scene.add(fill);
    this.fill = fill;
    this._setSunFocus(center);
    this.practical = new THREE.PointLight(0xffcfa0, 1.8, 11, 2);
    this.practical.position.copy(center).add(new THREE.Vector3(0, 2.2, 0));
    this.scene.add(this.practical);
    this._setupEnvironment(env);

    this.effects = new Effects(this.scene);
    if (id === 'industri') {
      this.effects.addSmokeEmitter(new THREE.Vector3(-25.3, 15.1, -25.1), { rate: 1.9, size: 2.1, life: 6.4, color: 0x4c4540 });
      this.effects.addSmokeEmitter(new THREE.Vector3(25.2, 13.1, -25.3), { rate: 1.6, size: 2.0, life: 6.0, color: 0x514943 });
      this.effects.addSmokeEmitter(new THREE.Vector3(25.0, 10.3, 9.3), { rate: 1.4, size: 1.7, life: 5.2, color: 0x554c45 });
      this.effects.addSmokeEmitter(new THREE.Vector3(-41.9, 11.8, 38.9), { rate: 1.5, size: 2.0, life: 5.8, color: 0x574b43 });
      this.effects.addSmokeEmitter(new THREE.Vector3(41.9, 11.2, -38.9), { rate: 1.4, size: 1.9, life: 5.6, color: 0x5a4c42 });
      // uap bervolume di sekitar cerobong
      this.effects.addSmokeEmitter(new THREE.Vector3(-25.3, 14.8, -25.1), { rate: 2.2, size: 1.45, life: 4.6, color: 0xd9d3c7, alpha: 0.2, windX: 0.32, windZ: 0.16, grow: 2.8 });
      this.effects.addSmokeEmitter(new THREE.Vector3(25.0, 10.0, 9.3), { rate: 1.8, size: 1.15, life: 3.8, color: 0xdedad0, alpha: 0.18, windX: 0.22, windZ: 0.08, grow: 2.6 });
    }
    this.mapLoaded = true;
    this.loadMs = performance.now() - t0;
    this.menuT = 0;
    this._shadowTimer = 0; this._shadowDirty = true;
    this.audio?.setAmbient(id);
    this._applyQuality(true);
    // Panaskan kompilasi shader (dunia + viewmodel) selagi layar memuat masih menutup,
    // supaya awal operasi tidak tersendat pada frame-frame pertama.
    try {
      this.camera.aspect = this._renderW / this._renderH; this.camera.updateProjectionMatrix();
      this.camera.position.set(0, 1.68, 4); this.camera.lookAt(0, 1.4, -6);
      this.camera.updateMatrixWorld(true);
      this.renderer.compile(this.scene, this.camera);
      this.renderer.compile(this.viewScene, this.viewCamera);
    } catch { /* prekompilasi opsional */ }
    return true;
  }

  enterMenuMode() {
    if (!this.mapLoaded) return;
    this._exitLock();
    this._clearInput();
    this._clearBots();
    this._clearObjectives();
    this.player = null;
    this._hideAllViewWeapons();
    this.mode = 'menu'; this.paused = false; this.matchOver = false;
    this.effects?.clear();
    this.audio?.setMuted(false);
    this.menuT = 0;
    this.camera.fov = 52; this.camera.updateProjectionMatrix();
    this._updateMenuCamera(0.016);
    this.ui?.setScope(false, 0);
  }

  _updateMenuCamera(dt) {
    if (!this.mapCenter || !this.map) return;
    this.menuT += dt;
    const b = this.map.bounds; const c = this.mapCenter;
    const span = Math.max(b.maxX - b.minX, b.maxZ - b.minZ);
    const radius = span * 0.37;
    const a = this.menuT * 0.045 + 0.6 + (this.menuAngle || 0);
    const h = (span > 70 ? 18.5 : 12.5) + Math.sin(this.menuT * 0.11) * 1.1;
    this.camera.rotation.order = 'YXZ';
    this.camera.position.set(c.x + Math.cos(a) * radius, h, c.z + Math.sin(a) * radius);
    this.camera.fov = 50 + Math.min(5, this.menuT * 0.2);
    this.camera.lookAt(c.x, 1.6, c.z);
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
    if (this.sky) this.sky.mesh.position.copy(this.camera.position);
  }

  /* ================================================================ */
  /*  MATCH LIFECYCLE                                                  */
  /* ================================================================ */

  startMatch(options = {}) {
    if (!this.mapLoaded) throw new Error('Peta belum dimuat.');
    const modeId = MODES[options.mode] ? options.mode : (MODES[this.modeId] ? this.modeId : 'operasi');
    this.modeId = modeId; this.rules = MODES[modeId];
    this.scoreLimit = this.rules.limit;
    this.lastOptions = { primary: WEAPON_ORDER.includes(options.primary) ? options.primary : 'ss2', mode: modeId };
    this.primaryId = this.lastOptions.primary;
    this.difficulty = DIFFICULTY[this.settings.difficulty] || DIFFICULTY.reguler;
    this._clearBots();
    this._clearObjectives();
    this._disposeGrenades();
    this.effects?.clear();
    this.scores = { garuda: 0, naga: 0 };
    this.timeLeft = this.rules.time; this.timeTotal = this.rules.time; this.elapsed = 0;
    this.matchOver = false; this._pendingEnd = false; this.endReason = null;
    const now = performance.now();
    this.startTime = now; this.introUntil = now + 1300;
    this.camera.rotation.order = 'YXZ';
    this._locked = false; this._suppressPause = false;
    this.mode = 'playing'; this.paused = false;
    this._resolutionScale = Math.min(1, this._resolutionScale || 1);
    this._clearInput();
    this.audio?.setMuted(false);

    // pemain
    const p = this._createPlayer();
    this.player = p;
    this._resetPlayerLoadout(p);
    const sp = this._pickSpawn('garuda', p);
    p.pos.set(sp.x, 0, sp.z);
    p.yaw = this._faceCenterYaw(p.pos);
    p.eyeCurrent = 1.68;

    // bot musuh dulu, lalu sekutu (agar pemilihan spawn sekutu mempertimbangkan musuh)
    for (let i = 0; i < ENEMY_COUNT; i++) {
      const bot = this._createBot('naga', i, SQUAD.naga[i % SQUAD.naga.length]);
      this._respawnBot(bot, true);
      this.bots.push(bot);
    }
    for (let i = 0; i < ALLY_COUNT; i++) {
      const bot = this._createBot('garuda', i, SQUAD.garuda[1 + (i % (SQUAD.garuda.length - 1))]);
      this._respawnBot(bot, true);
      this.bots.push(bot);
    }
    this.hudTimer = 0; this.minimapTimer = 0; this.revealTimer = 0;
    this._setupObjectives(now);
    this._updateHud(true);
    this.ui?.onMatchStart?.();
    if (this.modeId === 'bom') this._beginBomRound(now, 1, true);
  }

  _createPlayer() {
    return {
      id: 'player', isPlayer: true, team: 'garuda', name: SQUAD.garuda[0],
      pos: new THREE.Vector3(), vel: new THREE.Vector3(), yaw: 0, pitch: 0,
      hp: 100, maxHp: 100, alive: true, radius: 0.34,
      crouch: false, crouchBlend: 0, eyeCurrent: 1.68, y: 0, velY: 0, onGround: true, airJumpUsed: false, jumpKick: 0, landKick: 0,
      bobPhase: 0, bobAmp: 0, stepDist: 0, stepIndex: 0, meleeUntil: 0, lean: 0, leanOffset: 0,
      primaryId: this.primaryId, weaponId: this.primaryId, slot: 'primary',
      weapons: {}, reloading: false, reloadStart: 0, reloadEnd: 0, reloadStage: 0,
      switchUntil: 0, switchStart: 0, nextFire: 0, bloom: 0,
      adsHeld: false, adsBlend: 0, sprint: false, lastShotAt: -1e9, lastDamageAt: -1e9, lastHitByPlayer: 0,
      grenades: 2, grenadeCooldown: 0, deadAt: 0, deathT: 0, respawnAt: 0,
      stats: this._newStats(), _respawnCount: 0,
    };
  }

  _newStats() {
    return { kills: 0, deaths: 0, shots: 0, hits: 0, damage: 0, score: 0, streak: 0, bestStreak: 0, headshots: 0, grenades: 0, grenadeKills: 0 };
  }

  _resetPlayerLoadout(p) {
    const main = WEAPONS[p.primaryId], side = WEAPONS.g2;
    p.weapons = {
      [main.id]: { mag: main.mag, reserve: main.reserve },
      g2: { mag: side.mag, reserve: side.reserve },
      knife: { mag: 0, reserve: 0 },
    };
    p.weaponId = main.id; p.slot = 'primary';
    p.reloading = false; p.reloadStage = 0; p.switchUntil = 0; p.nextFire = 0; p.bloom = 0;
    p.adsBlend = 0; p.adsHeld = false; p.sprint = false; p.grenades = 2; p.grenadeCooldown = 0;
    p.crouch = false; p.crouchBlend = 0; p.y = 0; p.velY = 0; p.onGround = true; p.airJumpUsed = false; p.jumpKick = 0; p.landKick = 0; p.lean = 0; p.leanOffset = 0;
    p.bobPhase = 0; p.bobAmp = 0; p.stepDist = 0; p.stepIndex = 0; p.meleeUntil = 0; p.vel.set(0, 0, 0);
  }

  _respawnPlayer() {
    const p = this.player; if (!p) return;
    const sp = this._pickSpawn('garuda', p);
    p.pos.set(sp.x, 0, sp.z);
    p.y = 0; p.velY = 0; p.onGround = true; p.vel.set(0, 0, 0);
    p.yaw = this._faceCenterYaw(p.pos); p.pitch = 0;
    p.hp = p.maxHp; p.alive = true; p.deathT = 0; p.deadAt = 0; p.lastDamageAt = -1e9;
    this._resetPlayerLoadout(p);
    p.stats.streak = 0;
    this._clearInput();
    this.hitStats.lastHitAt = 0;
    this.ui?.notice?.('KEMBALI KE MEDAN', 'good');
    this.ui?.announce?.('PULIH KEMBALI', 'AMAN — LANJUTKAN OPERASI', 'good', 1400);
    this._updateHud(true);
  }

  _createBot(team, index, name) {
    const weaponId = team === 'naga' ? ['ss2', 'pm2', 'spr2', 'pm2', 'ss2'][index % 5] : ['ss2', 'pm2', 'ss2'][index % 3];
    const model = createSoldier(team);
    const marker = new THREE.Sprite(getMarkerMaterial(team === 'garuda' ? 'ally' : 'target'));
    marker.scale.set(0.28, 0.28, 1);
    marker.position.set(0, 2.18, 0);
    marker.visible = team === 'garuda';
    model.group.add(marker);
    this.scene.add(model.group);
    return {
      id: `${team}-${index}`, isPlayer: false, team, name, weaponId,
      pos: new THREE.Vector3(), vel: new THREE.Vector3(), yaw: 0, hp: 100, maxHp: 100, radius: 0.3,
      alive: true, respawnAt: 0, stats: this._newStats(), model, marker,
      ai: this._newAI(), walkPhase: Math.random() * 6, baseSpeed: 0.94 + Math.random() * 0.14,
      lastShotAt: -1e9, lastHitByPlayer: -1e9, revealedUntil: 0, flashUntil: 0, isBot: true,
    };
  }

  _newAI() {
    return {
      state: 'patrol', target: null, lastSeenTime: -1e9, lastKnown: null, lastKnownY: 0,
      path: null, pathIndex: 0, pathGoal: null, pathMode: 'patrol', repathAt: 0,
      nextThinkAt: 0, reactUntil: 0, nextShotAt: 0, nextBurstAt: 0, burstLeft: 0,
      reloadUntil: 0, aimPitch: 0, strafeDir: Math.random() < 0.5 ? -1 : 1, strafeUntil: 0,
      stuck: 0, investigateUntil: -1e9, waitUntil: 0, alertUntil: 0, lastAttacker: null,
      lastAttackedAt: -1e9, deadT: 0, shotsSinceReload: 0, activateAt: 0, heardAt: -1e9, noTargetSince: 0,
      searchCount: 0,
    };
  }

  _respawnBot(bot, initial = false) {
    const now = performance.now();
    const sp = this._pickSpawn(bot.team, bot);
    bot.pos.set(sp.x, 0, sp.z); bot.vel.set(0, 0, 0);
    bot.maxHp = Math.round(100 * this.difficulty.hpMul);
    bot.hp = bot.maxHp; bot.alive = true; bot.respawnAt = 0;
    bot.yaw = this._faceCenterYaw(bot.pos);
    bot.ai = this._newAI();
    bot.ai.nextThinkAt = now + 80 + Math.random() * 220;
    bot.ai.waitUntil = now + 300 + Math.random() * 800;
    bot.ai.reactUntil = 0;
    bot.revealedUntil = 0; bot.flashUntil = 0; bot.lastShotAt = -1e9;
    bot.model.group.visible = true;
    bot.model.group.rotation.set(0, bot.yaw, 0);
    bot.model.group.position.copy(bot.pos);
    bot.marker.visible = bot.team === 'garuda';
    bot.model.setFlash(0);
    bot.ai.alertUntil = now + (initial ? 200 : 0);
    if (!initial) bot.ai.activateAt = now + 350;
  }

  _clearBots() {
    for (const bot of this.bots) {
      this.scene?.remove(bot.model.group);
      bot.model.dispose();
    }
    this.bots.length = 0;
  }

  _faceCenterYaw(pos) {
    const c = this.mapCenter || { x: 0, z: 0 };
    return Math.atan2(-(c.x - pos.x), -(c.z - pos.z));
  }

  _pickSpawn(team, self) {
    const list = this.map?.spawns?.[team];
    const foeTeam = team === 'garuda' ? 'naga' : 'garuda';
    const foeList = this.map?.spawns?.[foeTeam] || [];
    if ((!list || !list.length) && (!this.nav)) return { x: 0, z: 0 };
    const enemies = [];
    if (self?.isPlayer) {
      for (const b of this.bots) if (b.team === 'naga' && b.alive) enemies.push(b.pos);
    } else if (self) {
      if (team === 'garuda') for (const b of this.bots) if (b.team === 'naga' && b.alive) enemies.push(b.pos);
      else {
        if (this.player?.alive) enemies.push(this.player.pos);
        for (const b of this.bots) if (b.team === 'garuda' && b.alive) enemies.push(b.pos);
      }
    }
    const occupied = [];
    if (this.player?.alive) occupied.push(this.player.pos);
    for (const b of this.bots) if (b.alive) occupied.push(b.pos);

    const cands = [];
    if (list?.length) for (const s of list) cands.push({ x: s.x, z: s.z });
    if (this.nav && list?.length) {
      // Kandidat acak di setengah medan milik tim sendiri agar tim tidak menumpuk
      // dan tidak berhadapan langsung dengan spawn lawan.
      const centroid = (arr) => {
        if (!arr?.length) return null;
        let x = 0, z = 0;
        for (const p of arr) { x += p.x; z += p.z; }
        return { x: x / arr.length, z: z / arr.length };
      };
      const own = centroid(list), foe = centroid(foeList) || this.mapCenter || { x: 0, z: 0 };
      const ax = own.x - foe.x, az = own.z - foe.z;
      const al = Math.hypot(ax, az) || 1;
      const mx = (own.x + foe.x) / 2, mz = (own.z + foe.z) / 2;
      for (let i = 0; i < 24; i++) {
        const c = this.nav.randomFreeCell();
        const proj = ((c.x - mx) * ax + (c.z - mz) * az) / al;
        if (proj < 4) continue;
        if (Math.hypot(c.x - foe.x, c.z - foe.z) < 18) continue;
        cands.push(c);
      }
    }
    if (!cands.length) return this.nav?.randomFreeCell() || { x: 0, z: 0 };
    // fallback arah pandang musuh bila belum ada musuh hidup (mis. spawn pemain pertama)
    const foePoints = enemies.length ? enemies : foeList;

    let best = [], bestScore = -Infinity;
    for (const s of cands) {
      let minE = 100;
      for (const e of foePoints) minE = Math.min(minE, Math.hypot(e.x - s.x, e.z - s.z));
      let minOcc = 100;
      for (const o of occupied) {
        if (o === self?.pos) continue;
        minOcc = Math.min(minOcc, Math.hypot(o.x - s.x, o.z - s.z));
      }
      let sc = minE;
      // jangan spawn dengan garis pandang langsung ke musuh
      if (enemies.length && minE < 46) {
        const eye = _v1.set(s.x, 1.64, s.z), torso = _v2;
        for (const e of enemies) {
          const d = Math.hypot(e.x - s.x, e.z - s.z);
          if (d > 46) continue;
          torso.set(e.x, (e.pos?.y || 0) + 1.15, e.z);
          if (this._hasLOS(eye, torso, 0.25)) { sc -= 40; break; }
        }
      }
      if (minOcc < 2.2) sc -= (2.2 - minOcc) * 8;
      if (self && minOcc < 100) sc -= Math.max(0, 6 - minOcc) * 0.15;
      sc += Math.random() * 1.2;
      if (sc > bestScore + 0.01) { bestScore = sc; best = [s]; }
      else if (sc > bestScore - 1.2) best.push(s);
    }
    let pick = best[Math.floor(Math.random() * best.length)] || cands[0];
    let { x, z } = pick;
    if (this.nav && !this.nav.isFreeAt(x, z)) {
      const cell = this.nav.nearestFree(this.nav.colOf(x), this.nav.rowOf(z), 6);
      if (cell) { x = this.nav.cellX(cell.c); z = this.nav.cellZ(cell.r); }
    }
    return { x, z };
  }

  /* ================================================================ */
  /*  PAUSE / FOKUS                                                    */
  /* ================================================================ */

  _exitLock() {
    if (document.pointerLockElement === this.canvas) {
      this._suppressPause = true;
      try { document.exitPointerLock(); } catch { /* tidak didukung */ }
    }
    this._locked = false;
    this.ui?.setLocked(false);
  }

  requestPointerLock() {
    if (this.mode !== 'playing') return;
    if (document.pointerLockElement === this.canvas) return;
    try {
      const res = this.canvas.requestPointerLock();
      if (res && res.catch) res.catch(() => { this._locked = false; this.ui?.setLocked(false); });
    } catch { /* browser menolak; UI menampilkan petunjuk klik */ }
  }

  pause() {
    if (this.mode !== 'playing' || this.paused) return;
    this.paused = true;
    this._clearInput();
    this.player && (this.player.adsHeld = false);
    this.audio?.setMuted(true);
    this._suppressPause = true;
    if (document.pointerLockElement === this.canvas) {
      try { document.exitPointerLock(); } catch { /* abaikan */ }
    } else this._suppressPause = false;
    this.ui?.setScope(false, 0);
    this.ui?.showPause?.();
  }

  resume() {
    if (this.mode !== 'playing') return;
    this.paused = false;
    this._clearInput();
    this.audio?.setMuted(false);
    this.ui?.hidePause?.();
    this.ui?.setLocked(this._locked);
    this.requestPointerLock();
  }

  quitToMenu() {
    this._exitLock();
    this._clearInput();
    this.enterMenuMode();
  }

  /* ================================================================ */
  /*  INPUT LOOK                                                       */
  /* ================================================================ */

  _applyLook(dx, dy) {
    const p = this.player; if (!p || !p.alive) return;
    const W = WEAPONS[p.weaponId];
    const zoom = clamp(this.camera.fov / Math.max(30, this.settings.fov), 0.35, 1);
    const sens = 0.00215 * this.settings.sensitivity * lerp(1, 0.72 + zoom * 0.28, p.adsBlend);
    p.yaw -= dx * sens;
    const inv = this.settings.invertY ? -1 : 1;
    p.pitch -= dy * sens * inv;
    p.pitch = clamp(p.pitch, -1.42, 1.42);
    if (p.yaw > Math.PI) p.yaw -= TAU; else if (p.yaw < -Math.PI) p.yaw += TAU;
    this.sway.x += dx * sens; this.sway.y += dy * sens;
    if (this.sway.x > 0.25) this.sway.x = 0.25; else if (this.sway.x < -0.25) this.sway.x = -0.25;
    if (this.sway.y > 0.25) this.sway.y = 0.25; else if (this.sway.y < -0.25) this.sway.y = -0.25;
  }

  /* ================================================================ */
  /*  PLAYER                                                           */
  /* ================================================================ */

  _toggleCrouch() {
    const p = this.player; if (!p || !p.alive) return;
    p.crouch = !p.crouch; p.sprint = false;
  }

  _switchWeapon(id, slot) {
    const p = this.player; if (!p || !p.alive || !id) return;
    if (p.weaponId === id) return;
    if (performance.now() < p.switchUntil) return;
    const now = performance.now();
    p.reloading = false; p.reloadStage = 0;
    p.weaponId = id; p.slot = slot;
    p.switchUntil = now + 190; p.switchStart = now;
    p.nextFire = now + 190; p.bloom = 0;
    p.adsBlend = 0; p.adsHeld = false;
    p.meleeUntil = 0;
    this.flashTimer = 0;
    this.audio?.switchWeapon();
  }

  _startReload() {
    const p = this.player; if (!p || !p.alive || p.reloading) return;
    const W = WEAPONS[p.weaponId], ws = p.weapons[p.weaponId];
    if (W.melee) return;
    if (performance.now() < p.switchUntil) return;
    if (ws.mag >= W.mag || ws.reserve <= 0) return;
    const now = performance.now();
    p.reloading = true; p.reloadStart = now; p.reloadEnd = now + W.reload * 1000; p.reloadStage = 0;
    p.adsHeld = false; p.sprint = false;
    this.audio?.reload(0);
  }

  _updatePlayer(dt, now) {
    const p = this.player; if (!p) return;
    if (!p.alive) {
      p.deathT += dt;
      if (this.rules.respawn && now >= p.respawnAt && !this.matchOver) this._respawnPlayer();
      return;
    }
    const keys = this.input.keys;
    const W = WEAPONS[p.weaponId], ws = p.weapons[p.weaponId];

    // ---- gerakan ----
    const forward = (keys.has('KeyW') ? 1 : 0) - (keys.has('KeyS') ? 1 : 0);
    const strafe = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0);
    const moving = forward !== 0 || strafe !== 0;
    const wantSprint = keys.has('ShiftLeft') || keys.has('ShiftRight');
    p.sprint = !!(wantSprint && forward > 0 && !p.crouch && !p.adsHeld && !p.reloading && now >= p.switchUntil);
    let speed = p.crouch ? 2.05 : p.sprint ? 6.05 : 4.05;
    if (p.adsHeld) speed *= 0.64;
    if (p.reloading) speed *= 0.92;
    const len = Math.hypot(forward, strafe) || 1;
    const cy = Math.cos(p.yaw), sy = Math.sin(p.yaw);
    const dx = (-sy * forward + cy * strafe) / len;
    const dz = (-cy * forward - sy * strafe) / len;
    const accel = p.onGround ? (moving ? 13 : 16) : 3.2;
    const k = 1 - Math.exp(-accel * dt);
    p.vel.x += (dx * speed - p.vel.x) * k;
    p.vel.z += (dz * speed - p.vel.z) * k;

    const beforeX = p.pos.x, beforeZ = p.pos.z;
    p.pos.x += p.vel.x * dt; p.pos.z += p.vel.z * dt;
    this._resolveCircle(p.pos, p.radius, p.y, p.onGround);
    // jika tertahan dinding, redam kecepatan pada sumbu itu
    if (Math.abs(p.pos.x - beforeX) < Math.abs(p.vel.x * dt) * 0.35) p.vel.x *= 0.3;
    if (Math.abs(p.pos.z - beforeZ) < Math.abs(p.vel.z * dt) * 0.35) p.vel.z *= 0.3;

    if (this.input.jumpQueued) {
      this.input.jumpQueued = false;
      if (p.onGround) { p.onGround = false; p.velY = 5.35; p.y += 0.002; p.jumpKick = 1; if (p.crouch) p.crouch = false; }
      else if (!p.airJumpUsed) { p.airJumpUsed = true; p.velY = 5.15; p.jumpKick = 1; }
    }
    const groundH = this._supportHeight(p.pos.x, p.pos.z, p.radius, p.y);
    if (!p.onGround) {
      p.y += p.velY * dt; p.velY -= 14.2 * dt;
      if (p.velY <= 0 && p.y <= groundH) { const impact = -p.velY; p.y = groundH; p.velY = 0; p.onGround = true; p.airJumpUsed = false; p.landKick = clamp(impact / 8, 0.25, 1); this.audio?.footstep({ distance: 0, pan: 0, landing: true }); }
    } else if (p.y > groundH + 0.06) {
      p.onGround = false; p.velY = 0;
    } else {
      p.y = groundH;
    }

    p.crouchBlend = damp(p.crouchBlend, p.crouch ? 1 : 0, 12, dt);
    p.eyeCurrent = lerp(1.68, 1.08, p.crouchBlend) + p.y;

    const hs = Math.hypot(p.vel.x, p.vel.z);
    if (p.onGround && hs > 0.65) {
      const stride = p.sprint ? 2.35 : p.crouch ? 1.8 : 2.05;
      p.stepDist += hs * dt;
      p.bobPhase += dt * Math.PI * (hs / stride);
      const stepIndex = Math.floor(p.bobPhase / Math.PI);
      if (stepIndex !== p.stepIndex) {
        p.stepIndex = stepIndex;
        this.audio?.footstep({ sprint: p.sprint, crouch: p.crouch, distance: 0, pan: 0 });
        this.emitNoise(p.pos, p.sprint ? 11 : p.crouch ? 2.2 : 5.6, p);
      }
      p.bobAmp = damp(p.bobAmp, 1, 8, dt);
    } else {
      p.bobAmp = damp(p.bobAmp, 0, 8, dt);
      p.stepIndex = Math.floor(p.bobPhase / Math.PI);
    }

    const leanTarget = (keys.has('KeyE') ? 1 : 0) - (keys.has('KeyQ') ? 1 : 0);
    p.lean = damp(p.lean, leanTarget, 9, dt);

    // ---- senjata ----
    if (p.reloading) {
      const prog = clamp((now - p.reloadStart) / Math.max(1, p.reloadEnd - p.reloadStart), 0, 1);
      if (prog >= 0.3 && p.reloadStage === 0) {
        p.reloadStage = 1; this.audio?.reload(1);
      }
      if (prog >= 0.52 && p.reloadStage === 1) {
        p.reloadStage = 2; this.audio?.reload(2);
        const need = W.mag - ws.mag, take = Math.min(need, ws.reserve);
        ws.mag += take; ws.reserve -= take;
      }
      if (prog >= 0.8 && p.reloadStage === 2) {
        p.reloadStage = 3; this.audio?.reload(3);
      }
      if (now >= p.reloadEnd) {
        p.reloading = false; p.reloadStage = 0;
        if (ws.mag < W.mag) { const need = W.mag - ws.mag, take = Math.min(need, ws.reserve); ws.mag += take; ws.reserve -= take; }
        this.audio?.reload(4);
      }
    }
    const canAds = this.input.ads && !W.melee && !p.reloading && !p.sprint && now >= p.switchUntil;
    p.adsHeld = canAds;
    p.adsBlend = damp(p.adsBlend, canAds ? 1 : 0, W.adsSpeed * 1.5, dt);
    p.bloom = Math.max(0, p.bloom - Math.max(0.012, W.bloom * 2.6) * dt);

    if (this.input.fireHeld && now >= p.nextFire && now >= p.switchUntil && !p.reloading) {
      if (W.auto || this.input.triggerReady) {
        this.input.triggerReady = false;
        this._firePlayerShot(now);
      }
    }

    // regen kesehatan setelah 5,5 detik tanpa terkena tembakan
    if (now - p.lastDamageAt > 5500 && p.hp < p.maxHp) p.hp = Math.min(p.maxHp, p.hp + 11 * dt);
    if (this.flashTimer > 0) this.flashTimer -= dt;
    if (this.kick > 0) this.kick = Math.max(0, this.kick - dt * 9.5);
  }

  _firePlayerShot(now) {
    const p = this.player; if (!p || !p.alive) return;
    const W = WEAPONS[p.weaponId], ws = p.weapons[p.weaponId];
    if (W.melee) {
      p.stats.shots++;
      p.nextFire = now + 60000 / W.rpm;
      p.lastShotAt = now;
      p.meleeUntil = now + 280;
      const cam = this.camera;
      const origin = _v1.copy(cam.position);
      const fwd = _v2.set(0, 0, -1).applyQuaternion(cam.quaternion);
      const wHit = this._raycastWorld(origin, fwd, W.range);
      const maxT = wHit ? wHit.t : W.range;
      const eHit = this._raycastEntities(this._enemiesOf(p), origin, fwd, maxT);
      let hit = false;
      if (eHit) {
        hit = true;
        const dmg = W.damage * (eHit.head ? W.headMult : 1);
        const res = this._damageEntity(eHit.entity, dmg, p, { headshot: eHit.head, weapon: W.id });
        if (res.damage > 0) { p.stats.hits++; p.stats.damage += res.damage; }
        const end = origin.clone().addScaledVector(fwd, eHit.t);
        this.effects.impact(end, fwd.clone().negate(), 'bot', this.settings.blood);
        const kind = res.killed ? 'kill' : eHit.head ? 'head' : 'hit';
        this.ui?.hitmarker?.(kind);
        this.audio?.hitmarker(kind);
      } else if (wHit) {
        this.effects.impact(wHit.point, wHit.normal, 'world', this.settings.blood);
      }
      this.kick = 1; this.flashTimer = 0;
      this.addShake(0.2, 0.14);
      this.audio?.melee(hit);
      if (hit) this.emitNoise(p.pos, 4.5, p);
      return;
    }
    if (ws.mag <= 0) {
      this.audio?.dryFire();
      this.input.triggerReady = false;
      p.nextFire = now + 260;
      this.ui?.notice?.('MAGAZIN KOSONG', 'warn');
      if (ws.reserve > 0) this._startReload();
      return;
    }
    ws.mag--; p.stats.shots++;
    const cam = this.camera;
    const origin = _v1.copy(cam.position);
    const fwd = _v2.set(0, 0, -1).applyQuaternion(cam.quaternion);
    const right = _v3.set(1, 0, 0).applyQuaternion(cam.quaternion);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
    const speedFrac = Math.min(1, Math.hypot(p.vel.x, p.vel.z) / 6);
    const moveSpread = W.moveSpread * speedFrac * lerp(1, 0.38, p.adsBlend);
    const spread = lerp(W.spread, W.adsSpread, p.adsBlend) + p.bloom + moveSpread + (p.onGround ? 0 : 0.012) - (p.crouch ? 0.003 : 0);
    const enemies = this._enemiesOf(p);
    const maxRange = W.range * 1.3;
    let anyHit = false, anyHead = false, killedAny = false, dmgTotal = 0;
    const muzzleWorld = origin.clone().addScaledVector(right, 0.2).addScaledVector(up, -0.14).addScaledVector(fwd, 0.62);

    for (let pi = 0; pi < W.pellets; pi++) {
      let dir;
      if (W.pellets > 1) {
        const th = Math.sqrt(Math.random()) * spread, ph = Math.random() * TAU;
        dir = fwd.clone().addScaledVector(right, Math.tan(th) * Math.cos(ph)).addScaledVector(up, Math.tan(th) * Math.sin(ph)).normalize();
      } else {
        const th = Math.sqrt(Math.random()) * spread, ph = Math.random() * TAU;
        dir = fwd.clone().addScaledVector(right, Math.tan(th) * Math.cos(ph)).addScaledVector(up, Math.tan(th) * Math.sin(ph)).normalize();
      }
      const wHit = this._raycastWorld(origin, dir, maxRange);
      const maxT = wHit ? wHit.t : maxRange;
      const eHit = this._raycastEntities(enemies, origin, dir, maxT);
      let end;
      if (eHit) {
        end = origin.clone().addScaledVector(dir, eHit.t);
        let dmg = W.damage * this._falloff(W, eHit.t);
        if (eHit.head) dmg *= W.headMult;
        const res = this._damageEntity(eHit.entity, dmg, p, { headshot: eHit.head, weapon: W.id });
        if (res.damage > 0) { anyHit = true; dmgTotal += res.damage; if (eHit.head) anyHead = true; if (res.killed) killedAny = true; }
        this.effects.impact(end, dir.clone().negate(), 'bot', this.settings.blood);
      } else if (wHit) {
        end = wHit.point;
        this.effects.impact(wHit.point, wHit.normal, 'world', this.settings.blood);
      } else {
        end = origin.clone().addScaledVector(dir, maxRange);
      }
      if (pi < 4 || wHit) this.effects.tracer(muzzleWorld, end, 0xffcf82, 0.055);
    }
    if (anyHit) {
      p.stats.hits++;
      p.stats.damage += dmgTotal;
      const kind = killedAny ? (anyHead ? 'kill-head' : 'kill') : (anyHead ? 'head' : 'hit');
      this.ui?.hitmarker?.(kind);
      this.audio?.hitmarker(killedAny ? 'kill' : anyHead ? 'head' : 'hit');
    }
    // recoil
    const adsComp = 1 - 0.28 * p.adsBlend;
    const crouchComp = p.crouch ? 0.82 : 1;
    p.pitch = clamp(p.pitch + W.recoilPitch * adsComp * crouchComp + gauss() * W.recoilPitch * 0.22, -1.42, 1.42);
    p.yaw += gauss() * W.recoilYaw;
    p.bloom = Math.min(W.maxBloom, p.bloom + W.bloom);
    p.nextFire = now + 60000 / W.rpm;
    p.lastShotAt = now;
    this.flashTimer = W.id === 'spr2' ? 0.06 : W.id === 'mag4' ? 0.055 : 0.038;
    this.kick = 1;
    this.addShake(W.id === 'spr2' || W.id === 'mag4' ? 0.75 : 0.28, 0.16);
    this.audio?.shot(W.id, { isBot: false });
    this.emitNoise(p.pos, 26 * (W.loudness || 1), p);
    this.effects.muzzleFlash(muzzleWorld, fwd);
  }

  _updateCamera(dt, now) {
    const p = this.player; if (!p) return;
    const cam = this.camera;
    cam.rotation.order = 'YXZ';
    if (!p.alive) {
      if (this.rules?.respawn === false) {
        const list = this._spectateTargets();
        if (list.length) {
          if (!this._spectateEntity || !this._spectateEntity.alive || !list.includes(this._spectateEntity)) {
            this._spectateIndex = clamp(this._spectateIndex, 0, list.length - 1);
            this._spectateEntity = list[this._spectateIndex];
            this._spectateInit = false;
          }
          const e = this._spectateEntity, yaw = e.yaw || 0;
          const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
          const tx = e.pos.x - fx * 3.4 + rx * 0.7, ty = e.pos.y + 2.15, tz = e.pos.z - fz * 3.4 + rz * 0.7;
          if (!this._spectateInit) { this._spectatePos.set(tx, ty, tz); this._spectateInit = true; }
          else {
            const k = 1 - Math.exp(-8 * dt);
            this._spectatePos.x += (tx - this._spectatePos.x) * k;
            this._spectatePos.y += (ty - this._spectatePos.y) * k;
            this._spectatePos.z += (tz - this._spectatePos.z) * k;
          }
          cam.position.copy(this._spectatePos);
          cam.lookAt(e.pos.x, e.pos.y + 1.28, e.pos.z);
          if (Math.abs(cam.fov - 68) > 0.01) { cam.fov = 68; cam.updateProjectionMatrix(); }
          return;
        }
      }
      const k = clamp(p.deathT / 0.65, 0, 1);
      const ease = k * k * (3 - 2 * k);
      const right = _v1.set(Math.cos(p.yaw), 0, -Math.sin(p.yaw));
      cam.position.set(p.pos.x + right.x * 0.1 * ease, lerp(1.62, 0.36, ease), p.pos.z + right.z * 0.1 * ease);
      cam.rotation.set(lerp(p.pitch, -0.08, ease), p.yaw, 0.42 * ease + Math.sin(now * 0.002) * 0.015);
      cam.fov = 70; cam.updateProjectionMatrix();
      return;
    }
    const W = WEAPONS[p.weaponId];
    const baseFov = clamp(this.settings.fov, 55, 110);
    const targetFov = lerp(baseFov, Math.min(W.adsFov, baseFov), p.adsBlend * p.adsBlend * (3 - 2 * p.adsBlend));
    if (Math.abs(cam.fov - targetFov) > 0.01) { cam.fov = targetFov; cam.updateProjectionMatrix(); }

    const rightX = Math.cos(p.yaw), rightZ = -Math.sin(p.yaw);
    let leanOff = p.lean * 0.34;
    if (Math.abs(leanOff) > 0.005) {
      const lx = p.pos.x + rightX * leanOff, lz = p.pos.z + rightZ * leanOff;
      if (this._blockedCircle(lx, lz, 0.14)) leanOff *= 0.25;
    }
    p.leanOffset = damp(p.leanOffset || 0, leanOff, 14, dt);
    const moveSpeed = Math.hypot(p.vel.x, p.vel.z);
    const bobAmp = p.bobAmp * (1 - 0.82 * p.adsBlend) * Math.min(1.2, Math.max(0.45, moveSpeed / 4.05));
    const bobY = p.onGround ? -Math.cos(p.bobPhase * 2) * 0.026 * bobAmp : 0;
    const bobX = p.onGround ? Math.cos(p.bobPhase) * 0.014 * bobAmp : 0;
    const bobPitch = p.onGround ? Math.sin(p.bobPhase * 2) * 0.0045 * bobAmp : 0;
    const bobRoll = p.onGround ? Math.sin(p.bobPhase) * 0.012 * bobAmp : 0;
    const landDip = (p.landKick || 0) * 0.085 + (p.jumpKick || 0) * 0.012;
    const eye = p.eyeCurrent + bobY - landDip;
    cam.position.set(p.pos.x + rightX * (p.leanOffset + bobX), eye, p.pos.z + rightZ * (p.leanOffset + bobX));

    let sx = 0, sy = 0, roll = 0;
    if (this.shakeTime > 0) {
      this.shakeTime -= dt;
      const f = Math.max(0, this.shakeTime / Math.max(0.001, this.shakeDuration));
      const amp = this.shakeStrength * f * f;
      sx = Math.sin(now * 0.071) * 0.011 * amp;
      sy = Math.cos(now * 0.093 + 1.2) * 0.011 * amp;
      roll = Math.sin(now * 0.057) * 0.02 * amp;
    }
    cam.rotation.set(p.pitch + sy + this.shakePitch + bobPitch, p.yaw + sx, -p.lean * 0.085 + roll + bobRoll + (p.landKick || 0) * 0.018 + (-p.vel.x * rightX - p.vel.z * rightZ) * 0.0025);
    this.shakePitch = 0;
    cam.updateMatrixWorld();
  }

  _spectateTargets() {
    const alive = this.bots.filter((b) => b.alive);
    return [...alive.filter((b) => b.team === 'garuda'), ...alive.filter((b) => b.team === 'naga')];
  }

  _cycleSpectate(dir = 1) {
    const p = this.player; if (!p || p.alive) return;
    const list = this._spectateTargets();
    if (!list.length) { this._spectateEntity = null; return; }
    let idx = this._spectateEntity ? list.indexOf(this._spectateEntity) : -1;
    idx = (idx + dir + list.length) % list.length;
    this._spectateIndex = idx;
    this._spectateEntity = list[idx];
    this._spectateInit = false;
    this.ui?.notice?.(`MENONTON ${list[idx].name}`, 'info');
  }

  addShake(strength = 0.3, duration = 0.2) {
    if (!this.settings.shake) return;
    this.shakeStrength = Math.max(this.shakeStrength * Math.max(0, this.shakeTime / Math.max(0.01, this.shakeDuration)), strength);
    this.shakeTime = Math.max(this.shakeTime, duration);
    this.shakeDuration = Math.max(duration, 0.01);
  }

  _updateViewmodel(dt, now) {
    const p = this.player; if (!p) return;
    const view = this.viewWeapons[p.weaponId];
    for (const id of Object.keys(this.viewWeapons)) this.viewWeapons[id].root.visible = false;
    this.ui?.setScope(false, 0);
    if (!p.alive || this.mode !== 'playing') return;
    const W = WEAPONS[p.weaponId];
    view.root.visible = true;
    const ads = p.adsBlend;
    // scope: sembunyikan senjata saat hampir ADS penuh
    const scoped = W.scope ? clamp((p.adsBlend - 0.28) / 0.24, 0, 1) : 0;
    if (W.scope) this.ui?.setScope(true, scoped);
    const inner = view.inner;
    const isPistol = W.id === 'g2';
    const hipX = isPistol ? 0.135 : 0.175, hipY = isPistol ? -0.15 : -0.2, hipZ = isPistol ? -0.35 : (W.scope ? -0.45 : -0.41);
    // Titik bidik harus tepat di tengah layar: peluru mengikuti pusat kamera.
    // Offset 0,92 sebelumnya membuat titik merah SS2/PM2 melayang di atas pusat.
    const adsX = 0, adsY = -view.sightY, adsZ = W.scope ? -0.24 : -0.31;
    const t = clamp(ads, 0, 1);
    const e = t * t * (3 - 2 * t);
    // sway karena gerakan mouse
    this.sway.x = damp(this.sway.x, 0, 10, dt); this.sway.y = damp(this.sway.y, 0, 10, dt);
    const swX = clamp(this.sway.x * 0.9, -0.045, 0.045), swY = clamp(this.sway.y * 0.9, -0.04, 0.04);
    const swayScale = 1 - e * 0.72;
    const bobAmp = p.bobAmp * (1 - 0.82 * e);
    const bobX = Math.sin(p.bobPhase) * 0.016 * bobAmp;
    const bobY = Math.abs(Math.cos(p.bobPhase)) * 0.013 * bobAmp;
    const speedFactor = Math.min(1, Math.hypot(p.vel.x, p.vel.z) / 4);
    let offX = 0, offY = 0, offZ = 0, rotX = 0, rotY = 0, rotZ = 0;
    // sprint
    if (p.sprint && speedFactor > 0.3) { const sp = 1 - e; offY -= 0.045 * sp; offX -= 0.02 * sp; rotX -= 0.11 * sp; rotY += 0.19 * sp; rotZ += 0.09 * sp; }
    // reload
    if (p.reloading) {
      const rp = clamp((now - p.reloadStart) / Math.max(1, p.reloadEnd - p.reloadStart), 0, 1);
      const down = Math.sin(clamp(rp / 0.66, 0, 1) * Math.PI);
      const slap = rp > 0.56 && rp < 0.78 ? Math.sin((rp - 0.56) / 0.22 * Math.PI) : 0;
      const rack = rp > 0.78 && rp < 0.97 ? Math.sin((rp - 0.78) / 0.19 * Math.PI) : 0;
      // turunkan & miringkan senjata, dorong magasin, lalu tarik bolt
      offY -= 0.16 * down + 0.035 * slap;
      offZ += 0.035 * down;
      rotX -= 0.28 * down + 0.07 * rack;
      rotZ += 0.5 * down + 0.2 * slap - 0.24 * rack;
      rotY -= 0.09 * down + 0.16 * rack;
      offX -= 0.05 * rack;
    }
    // tebasan pisau
    if (p.meleeUntil > now) {
      const mp = clamp(1 - (p.meleeUntil - now) / 280, 0, 1);
      const sw = Math.sin(mp * Math.PI);
      offX -= 0.1 * sw; offY -= 0.035 * sw; offZ -= 0.08 * sw;
      rotZ += 0.65 * sw; rotX -= 0.28 * sw; rotY -= 0.3 * sw;
    }
    // ganti senjata
    if (p.switchUntil > now) {
      const sp = clamp(1 - (p.switchUntil - now) / 190, 0, 1);
      const s = Math.sin(sp * Math.PI);
      offY -= 0.3 * s; rotZ += 0.42 * s; rotX -= 0.18 * s;
    }
    // tendangan tembakan
    offZ += this.kick * 0.038 * (1 - 0.35 * e);
    offX += this.kick * 0.004;
    rotX += this.kick * 0.032 * (1 - 0.4 * e);
    if (p.crouch) { offY -= 0.005; rotZ -= 0.02; }
    // napas & hentakan lompat/mendarat agar viewmodel terasa hidup
    p.jumpKick = damp(p.jumpKick || 0, 0, 12, dt); p.landKick = damp(p.landKick || 0, 0, 10, dt);
    const tm = now * 0.001, br = 1 - e * 0.72;
    offY += Math.sin(tm * 1.8) * 0.0042 * br - p.jumpKick * 0.018 - p.landKick * 0.06;
    offX += Math.sin(tm * 0.9 + 0.6) * 0.0028 * br;
    rotX += Math.sin(tm * 1.5) * 0.006 * br + p.jumpKick * 0.035 + p.landKick * 0.07;
    rotY += Math.sin(tm * 0.8 + 1.3) * 0.008 * br;
    rotZ += p.landKick * 0.02;

    inner.position.set(
      lerp(hipX, adsX, e) + swX * swayScale + bobX + offX,
      lerp(hipY, adsY, e) - swY * swayScale * 0.7 - bobY + offY,
      lerp(hipZ, adsZ, e) + offZ,
    );
    inner.rotation.set(rotX + swY * 0.55 * swayScale, rotY - swX * 0.85 * swayScale, rotZ + swX * 0.35 * swayScale);
    inner.visible = true;

    // flash moncong
    const flash = view.flash;
    if (this.flashTimer > 0) {
      flash.visible = true;
      const k = clamp(this.flashTimer / 0.045, 0.2, 1);
      flash.material.opacity = 0.92 * k;
      flash.scale.setScalar((W.id === 'mag4' || W.id === 'spr2' ? 0.62 : 0.42) * (0.8 + Math.random() * 0.35));
      flash.material.rotation = Math.random() * TAU;
    } else { flash.visible = false; flash.material.opacity = 0; }
    for (const id of Object.keys(this.viewWeapons)) if (id !== p.weaponId) { this.viewWeapons[id].flash.visible = false; this.viewWeapons[id].inner.visible = true; }
  }

  _hideAllViewWeapons() {
    for (const id of Object.keys(this.viewWeapons)) {
      this.viewWeapons[id].root.visible = false;
      this.viewWeapons[id].flash.visible = false;
      this.viewWeapons[id].inner.visible = true;
    }
  }

  /* ================================================================ */
  /*  GRANAT                                                           */
  /* ================================================================ */

  _throwGrenade(now) {
    const p = this.player; if (!p || !p.alive || this.paused) return;
    if (p.grenades <= 0) { this.ui?.notice?.('GRANAT HABIS', 'warn'); return; }
    if (now < p.grenadeCooldown) return;
    p.grenades--; p.grenadeCooldown = now + 900; p.stats.grenades++;
    const cam = this.camera;
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion);
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion);
    const pos = cam.position.clone().addScaledVector(fwd, 0.42).addScaledVector(right, 0.18);
    pos.y -= 0.08;
    const vel = fwd.clone().multiplyScalar(13.5 + Math.max(0, p.velY) * 0.4).add(new THREE.Vector3(0, 2.9, 0)).addScaledVector(p.vel, 0.4);
    const geo = new THREE.SphereGeometry(0.07, 9, 7);
    const mat = new THREE.MeshStandardMaterial({ color: 0x3c4536, roughness: 0.68, metalness: 0.32 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.078, 0.022, 10), new THREE.MeshStandardMaterial({ color: 0x8c8556, roughness: 0.5, metalness: 0.6 }));
    ring.position.y = 0.045; mesh.add(ring);
    mesh.position.copy(pos); this.scene.add(mesh);
    this.grenades.push({ mesh, pos, vel, fuse: now + 2600, owner: p, ring, mat, geo });
    this.audio?.throwGrenade();
    this.audio?.pinPull();
    this.ui?.notice?.('GRANAT DILEMPAR', 'warn');
  }

  _disposeGrenades() {
    for (const g of this.grenades) {
      this.scene?.remove(g.mesh);
      g.geo.dispose(); g.mat.dispose(); g.ring.geometry.dispose(); g.ring.material.dispose();
    }
    this.grenades.length = 0;
  }

  _updateGrenades(dt, now) {
    for (let i = this.grenades.length - 1; i >= 0; i--) {
      const g = this.grenades[i];
      g.vel.y -= 11.5 * dt;
      // sumbu X
      let nx = g.pos.x + g.vel.x * dt;
      if (this._pointBlocked(nx, g.pos.y, g.pos.z, 0.08)) g.vel.x *= -0.38; else g.pos.x = nx;
      let nz = g.pos.z + g.vel.z * dt;
      if (this._pointBlocked(g.pos.x, g.pos.y, nz, 0.08)) g.vel.z *= -0.38; else g.pos.z = nz;
      let ny = g.pos.y + g.vel.y * dt;
      if (ny < 0.08) { g.pos.y = 0.08; if (g.vel.y < -1.2) { const snd = this._soundPos(g.pos); this.audio?.footstep({ isBot: true, distance: snd.distance + 3, pan: snd.pan }); } g.vel.y *= -0.34; g.vel.x *= 0.72; g.vel.z *= 0.72; }
      else if (this._pointBlocked(g.pos.x, ny, g.pos.z, 0.08)) g.vel.y *= -0.32;
      else g.pos.y = ny;
      // batas map
      const b = this.map.bounds;
      if (g.pos.x < b.minX + 0.3) { g.pos.x = b.minX + 0.3; g.vel.x = Math.abs(g.vel.x) * 0.4; }
      if (g.pos.x > b.maxX - 0.3) { g.pos.x = b.maxX - 0.3; g.vel.x = -Math.abs(g.vel.x) * 0.4; }
      if (g.pos.z < b.minZ + 0.3) { g.pos.z = b.minZ + 0.3; g.vel.z = Math.abs(g.vel.z) * 0.4; }
      if (g.pos.z > b.maxZ - 0.3) { g.pos.z = b.maxZ - 0.3; g.vel.z = -Math.abs(g.vel.z) * 0.4; }
      g.mesh.position.copy(g.pos);
      g.mesh.rotation.x += g.vel.x * dt * 3.2; g.mesh.rotation.z += g.vel.z * dt * 3.2;
      if (now >= g.fuse) { this._explodeGrenade(g, now); this.grenades.splice(i, 1); }
    }
  }

  _explodeGrenade(g, now) {
    const pos = g.pos.clone(); pos.y = Math.max(0.15, pos.y);
    const radius = 6.6;
    this.effects.explosion(pos, { radius });
    const snd = this._soundPos(pos);
    this.audio?.explode(snd);
    this.addShake(Math.max(0.35, 1 - snd.distance / 38) * 1.2, 0.45);
    this.scene.remove(g.mesh); g.geo.dispose(); g.mat.dispose(); g.ring.geometry.dispose(); g.ring.material.dispose();
    const owner = g.owner || this.player;
    let killedAny = false, hitAny = false, headAny = false;
    const targets = owner.team === 'garuda' ? this.bots.filter((b) => b.team === 'naga') : [this.player, ...this.bots.filter((b) => b.team === 'garuda')];
    for (const t of targets) {
      if (!t.alive) continue;
      const chest = this._entityAimPoint(t, 'chest');
      const d = Math.hypot(chest.x - pos.x, chest.z - pos.z, (chest.y - pos.y) * 0.6);
      if (d > radius) continue;
      if (!this._hasLOS(pos.clone().add(new THREE.Vector3(0, 0.35, 0)), chest, 0.4)) continue;
      const dmg = 120 * Math.pow(1 - d / radius, 1.1) + 8;
      const res = this._damageEntity(t, dmg, owner, { headshot: false, weapon: 'grenade', grenade: true });
      if (res.damage > 0) { hitAny = true; if (res.killed) killedAny = true; }
    }
    if (hitAny && owner.isPlayer) {
      this.ui?.hitmarker?.(killedAny ? 'kill' : 'hit');
      this.audio?.hitmarker(killedAny ? 'kill' : 'hit');
    }
    // asap setelah ledakan
    this.emitNoise(pos, 30, { team: 'garuda', pos, isPlayer: owner.isPlayer });
  }

  /* ================================================================ */
  /*  MODE OBJEKTIF: SABOTASE BOM & REBUTAN WILAYAH                    */
  /* ================================================================ */

  _clearObjectives() {
    if (this._objGroup) {
      this.scene?.remove(this._objGroup);
      this._objGroup.traverse((o) => {
        if (!o.isMesh && !o.isSprite) return;
        o.geometry?.dispose?.();
        if (o.material) {
          o.material.map?.dispose?.();
          o.material.dispose?.();
        }
      });
      this._objGroup = null;
    }
    this.bom = null;
    this.wilayah = null;
    this._bomBeepAt = 0;
  }

  _objectiveClear(x, z, r) {
    const nav = this.nav;
    if (!nav) return true;
    if (!nav.isFreeAt(x, z)) return false;
    const rr = Math.max(0.5, r * 0.62);
    for (const [dx, dz] of [[rr, 0], [-rr, 0], [0, rr], [0, -rr], [rr * 0.7, rr * 0.7], [-rr * 0.7, rr * 0.7], [rr * 0.7, -rr * 0.7], [-rr * 0.7, -rr * 0.7]]) {
      if (!nav.isFreeAt(x + dx, z + dz)) return false;
    }
    return true;
  }

  _snapObjective(x, z, r) {
    if (this._objectiveClear(x, z, r)) return { x, z };
    let best = null, bestD = Infinity;
    for (let rad = 1; rad <= 6; rad++) {
      for (let a = 0; a < 16; a++) {
        const ang = (a / 16) * TAU;
        const nx = x + Math.cos(ang) * rad * 1.15, nz = z + Math.sin(ang) * rad * 1.15;
        if (this._objectiveClear(nx, nz, r)) {
          const d = Math.hypot(nx - x, nz - z);
          if (d < bestD) { bestD = d; best = { x: nx, z: nz }; }
        }
      }
      if (best) return best;
    }
    if (this.nav) {
      const cell = this.nav.nearestFree(this.nav.colOf(x), this.nav.rowOf(z), 10);
      if (cell) return { x: this.nav.cellX(cell.c), z: this.nav.cellZ(cell.r) };
    }
    return { x, z };
  }

  _resolveObjectivePoints(kind) {
    const rules = this.rules;
    const need = kind === 'bomb' ? 2 : 3;
    const r = kind === 'bomb' ? rules.bombRadius : rules.zoneRadius;
    const labels = kind === 'bomb' ? ['A', 'B'] : ['A', 'B', 'C'];
    let raw = (this.map?.objectives?.[kind] || []).map((p, i) => ({
      x: p.x, z: p.z, label: p.label || labels[i] || String.fromCharCode(65 + i),
    }));
    if (raw.length < need) {
      // fallback: jangkar dekat pusat; engine akan snap ke sel bebas terdekat
      const fallback = kind === 'bomb' ? [[-9, 2], [9, -2]] : [[-12, 0], [0, 0], [12, 0]];
      for (let i = 0; i < need; i++) {
        if (!raw[i]) raw[i] = { x: fallback[i][0], z: fallback[i][1], label: labels[i] };
      }
    }
    return raw.slice(0, need).map((p, i) => {
      const s = this._snapObjective(p.x, p.z, r);
      return { x: s.x, z: s.z, label: p.label || labels[i] || String.fromCharCode(65 + i) };
    });
  }

  _makeObjectiveLabel(text) {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 128, 128);
    ctx.fillStyle = 'rgba(8, 13, 12, 0.82)';
    ctx.beginPath(); ctx.arc(64, 64, 50, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.94)'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(64, 64, 49, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 68px "Barlow Condensed", "Arial Narrow", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(text), 64, 68);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    const mat = new THREE.SpriteMaterial({ map: tex, color: 0xffcd8a, transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(1.15, 1.15, 1);
    sp.renderOrder = 12;
    return sp;
  }

  _makeBombDevice() {
    const g = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x222724, roughness: 0.62, metalness: 0.32 });
    const strapMat = new THREE.MeshStandardMaterial({ color: 0x8c3a2f, roughness: 0.7, metalness: 0.2 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.28, 0.34), bodyMat);
    body.position.y = 0.14; g.add(body);
    for (const x of [-0.13, 0.13]) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.3, 0.36), strapMat);
      strap.position.set(x, 0.14, 0); g.add(strap);
    }
    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.013, 0.48, 5), bodyMat);
    antenna.position.set(-0.17, 0.48, -0.11); g.add(antenna);
    const light = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff3a2c, toneMapped: false }));
    light.position.set(0.12, 0.31, 0.1); g.add(light);
    g.userData.light = light;
    g.visible = false;
    return g;
  }

  _placeObjectiveVisual(p, kind, r) {
    const g = new THREE.Group();
    g.position.set(p.x, 0, p.z);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(Math.max(0.3, r - 0.24), r, 48, 1),
      new THREE.MeshBasicMaterial({ color: 0xffcd8a, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }),
    );
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.055; ring.renderOrder = 2;
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.09, 3.2, 6, 1, true),
      // FrontSide: saat pemain berdiri tepat di titik objektif, dinding dalam silinder
      // tidak menutupi layar; berkas tetap terlihat dari luar sebagai penanda arah.
      new THREE.MeshBasicMaterial({ color: 0xffcd8a, transparent: true, opacity: 0.24, depthWrite: false, side: THREE.FrontSide, toneMapped: false }),
    );
    beam.position.y = 1.6; beam.renderOrder = 2;
    const tag = this._makeObjectiveLabel(p.label);
    tag.position.set(0, kind === 'bomb' ? 2.55 : 4.55, 0);
    g.add(ring, beam, tag);
    let flag = null, flagMat = null;
    if (kind === 'zones') {
      const poleMat = new THREE.MeshStandardMaterial({ color: 0x7a7f82, roughness: 0.42, metalness: 0.72, envMapIntensity: 0.8 });
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 4.4, 8), poleMat);
      pole.position.y = 2.2; pole.castShadow = true; g.add(pole);
      flagMat = new THREE.MeshStandardMaterial({ color: 0xffcd8a, roughness: 0.82, metalness: 0.02, side: THREE.DoubleSide, emissive: 0x2a2112, emissiveIntensity: 0.35 });
      flag = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 0.82, 6, 3), flagMat);
      flag.position.set(0.76, 3.72, 0); flag.castShadow = true; flag.receiveShadow = false;
      g.add(flag);
    }
    this._objGroup.add(g);
    return {
      x: p.x, z: p.z, label: p.label, r, group: g, ring, beam, tag,
      owner: null, progress: 0, progressTeam: null, presentG: 0, presentN: 0, flag, flagMat,
    };
  }

  _setupObjectives(now) {
    this._clearObjectives();
    if (this.modeId === 'operasi') return;
    const rules = this.rules;
    const g = new THREE.Group();
    g.name = 'modeObjectives';
    this.scene.add(g);
    this._objGroup = g;
    if (this.modeId === 'bom') {
      const sites = this._resolveObjectivePoints('bomb').map((p) => {
        const s = this._placeObjectiveVisual(p, 'bomb', rules.bombRadius);
        s.device = this._makeBombDevice();
        s.group.add(s.device);
        return s;
      });
      this.bom = {
        sites, round: 1, roundWins: { garuda: 0, naga: 0 },
        attackTeam: 'garuda', defendTeam: 'naga',
        phase: 'live', site: null, planted: false, plantedAt: 0,
        plantProgress: 0, plantSite: null, plantSource: null, defuseProgress: 0,
        bombTimer: 0, roundEndAt: 0, roundWinner: null, roundReason: null,
        carrier: null, dropPos: null, dropVisual: null,
      };
      this.bom.dropVisual = this._makeBombDevice();
      this._objGroup.add(this.bom.dropVisual);
      this.scores = { garuda: 0, naga: 0 };
    } else if (this.modeId === 'wilayah') {
      const zones = this._resolveObjectivePoints('zones').map((p) => this._placeObjectiveVisual(p, 'zones', rules.zoneRadius));
      this.wilayah = { zones, tick: 0 };
      this.scores = { garuda: rules.limit, naga: rules.limit };
    }
    this._refreshObjectiveVisuals();
  }

  _refreshObjectiveVisuals() {
    if (this.modeId === 'bom' && this.bom) {
      const bom = this.bom;
      const defused = bom.phase === 'roundEnd' && bom.roundReason === 'defuse' || bom.phase === 'defused';
      const live = bom.phase === 'planted' || bom.phase === 'detonated' || defused;
      for (const s of bom.sites) {
        const active = live ? bom.site === s : bom.plantSite === s;
        const color = live ? (defused ? 0x7fe0b6 : 0xff5a3c) : (active ? 0xffe0a0 : 0xffcd8a);
        s.ring.material.color.setHex(color); s.beam.material.color.setHex(color); s.tag.material.color.setHex(color);
        s.ring.material.opacity = active || live ? 0.92 : 0.52;
        s.beam.material.opacity = live ? 0.34 : (active ? 0.3 : 0.14);
        if (s.device) s.device.visible = !!(bom.planted && bom.site === s);
      }
      if (bom.dropVisual) {
        bom.dropVisual.visible = !!(bom.phase === 'live' && !bom.planted && bom.dropPos);
        if (bom.dropPos) bom.dropVisual.position.set(bom.dropPos.x, 0.02, bom.dropPos.z);
      }
    } else if (this.modeId === 'wilayah' && this.wilayah) {
      const cols = { garuda: 0x7fe0b6, naga: 0xff6a55 };
      for (const z of this.wilayah.zones) {
        const c = cols[z.owner] || 0xffcd8a;
        z.ring.material.color.setHex(c); z.beam.material.color.setHex(c); z.tag.material.color.setHex(c);
        const k = z.owner ? 1 : Math.max(0, Math.min(1, z.progress));
        const sy = 0.25 + 0.75 * k;
        z.beam.scale.y = sy; z.beam.position.y = 1.6 * sy;
        z.beam.material.opacity = z.owner ? 0.32 : 0.16 + 0.2 * k;
        z.ring.material.opacity = z.owner ? 0.9 : 0.55 + 0.3 * k;
        if (z.flagMat) {
          z.flagMat.color.setHex(c);
          z.flagMat.emissive.setHex(z.owner ? c : 0x2a2112);
          z.flagMat.emissiveIntensity = z.owner ? 0.18 : 0.35;
        }
        if (z.flag) {
          z.flag.rotation.y = Math.sin(performance.now() * 0.002 + z.x * 0.7) * 0.12;
        }
      }
    }
  }

  _resetPlayerForRound() {
    const p = this.player; if (!p) return;
    const sp = this._pickSpawn('garuda', p);
    p.pos.set(sp.x, 0, sp.z); p.y = 0; p.velY = 0; p.onGround = true; p.vel.set(0, 0, 0);
    p.yaw = this._faceCenterYaw(p.pos); p.pitch = 0;
    p.hp = p.maxHp; p.alive = true; p.deathT = 0; p.deadAt = 0; p.respawnAt = 0; p.lastDamageAt = -1e9;
    p.eyeCurrent = 1.68;
    this._resetPlayerLoadout(p);
    p.stats.streak = 0;
    this._clearInput();
    this.hitStats.lastHitAt = 0; this.flashTimer = 0; this.kick = 0;
    this._spectateEntity = null; this._spectateIndex = 0; this._spectateInit = false;
    this.ui?.setScope?.(false, 0);
  }

  _beginBomRound(now, round, initial = false) {
    const bom = this.bom; if (!bom) return;
    bom.round = round;
    bom.phase = 'live'; bom.site = null; bom.planted = false; bom.plantedAt = 0;
    bom.plantProgress = 0; bom.plantSite = null; bom.plantSource = null; bom.defuseProgress = 0;
    bom.bombTimer = 0; bom.roundEndAt = 0; bom.roundWinner = null; bom.roundReason = null;
    bom.carrier = null; bom.dropPos = null;
    bom.attackTeam = round % 2 === 1 ? 'garuda' : 'naga';
    bom.defendTeam = bom.attackTeam === 'garuda' ? 'naga' : 'garuda';
    this.timeLeft = this.rules.roundTime; this.timeTotal = this.rules.roundTime;
    this.matchOver = false; this._pendingEnd = false; this.endReason = null;
    this._disposeGrenades();
    this.effects?.clear?.();
    this._resetPlayerForRound();
    let ai = 0, di = 0;
    for (const b of this.bots) {
      this._respawnBot(b, true);
      if (b.team === bom.attackTeam) b.ai.siteIdx = (ai++) % bom.sites.length;
      else b.ai.siteIdx = (di++) % bom.sites.length;
    }
    const attackers = bom.attackTeam === 'garuda'
      ? [this.player, ...this.bots.filter((b) => b.team === 'garuda' && b.alive)]
      : this.bots.filter((b) => b.team === 'naga' && b.alive);
    bom.carrier = attackers.find((e) => e && e.alive) || null;
    this.introUntil = now + (initial ? 1600 : 1400);
    this._bomBeepAt = 0;
    this._refreshObjectiveVisuals();
    this._updateHud(true);
    const attacking = bom.attackTeam === 'garuda';
    this.ui?.announce?.(
      initial ? 'RONDE 1' : `RONDE ${round}`,
      `${attacking ? 'GARUDA MENYERANG' : 'NAGA MENYERANG'} — ${attacking ? 'ANDA MEMBAWA BOM · PASANG DI SITUS A/B' : 'JINAKKAN BOM · JAGA SITUS'}`,
      attacking ? 'good' : 'danger', 2100,
    );
    if (attacking) this.ui?.notice?.('BOM DI TANGANMU — TAHAN F DI SITUS A/B', 'good');
    this.audio?.radio?.();
  }

  _siteNear(pos, margin = 0) {
    const bom = this.bom; if (!bom) return null;
    let best = null, bd = Infinity;
    const d = Math.hypot(pos.x - (bom.site || bom.sites[0]).x, pos.z - (bom.site || bom.sites[0]).z);
    for (const s of bom.sites) {
      const dd = Math.hypot(pos.x - s.x, pos.z - s.z);
      if (dd <= s.r + margin && dd < bd) { bd = dd; best = s; }
    }
    return best || (d <= 0 ? bom.sites[0] : null);
  }

  _plantBomb(site, now) {
    const bom = this.bom; if (!bom || bom.planted) return;
    bom.planted = true; bom.phase = 'planted'; bom.site = site; bom.plantedAt = now;
    bom.plantProgress = 1; bom.defuseProgress = 0; bom.plantSource = null;
    bom.carrier = null; bom.dropPos = null;
    bom.bombTimer = this.rules.bombTime;
    this.timeLeft = bom.bombTimer; this.timeTotal = this.rules.bombTime;
    this._bomBeepAt = 0;
    this._refreshObjectiveVisuals();
    this.ui?.announce?.('BOM TERPASANG', `SITUS ${site.label} — ${Math.ceil(bom.bombTimer)} DETIK · JINAKKAN!`, 'danger', 2500);
    this.audio?.bombPlanted?.();
    for (const b of this.bots) {
      b.ai.path = null; b.ai.pathMode = 'patrol'; b.ai.waitUntil = now;
      b.ai.nextThinkAt = Math.min(b.ai.nextThinkAt || now, now + 50);
    }
  }

  _endBomRound(winner, reason, now) {
    const bom = this.bom; if (!bom || bom.phase === 'roundEnd') return;
    bom.phase = 'roundEnd'; bom.roundWinner = winner; bom.roundReason = reason;
    bom.roundEndAt = now + 4600;
    if (winner === 'garuda' || winner === 'naga') bom.roundWins[winner]++;
    this.scores = { ...bom.roundWins };
    this._clearInput();
    this.ui?.setScope?.(false, 0);
    const labels = { detonate: 'BOM MELEDAK', defuse: 'BOM DIJINAKKAN', elimination: 'TIM LAWAN HABIS', time: 'WAKTU RONDE HABIS' };
    this.ui?.announce?.(
      winner === 'garuda' ? 'RONDE UNTUK GARUDA' : 'RONDE UNTUK NAGA',
      `${labels[reason] || 'RONDE SELESAI'} — SKOR ${this.scores.garuda} : ${this.scores.naga}`,
      winner === 'garuda' ? 'good' : 'danger', 3000,
    );
    this.audio?.radio?.();
    this._refreshObjectiveVisuals();
    this._updateHud(true);
  }

  _updateBomRoundEnd(dt, now) {
    const bom = this.bom; if (!bom) return;
    this.elapsed += dt;
    if (now < bom.roundEndAt) return;
    if (bom.roundWins.garuda >= this.rules.roundsToWin || bom.roundWins.naga >= this.rules.roundsToWin) {
      this.matchOver = true; this.endReason = 'rounds'; this._pendingEnd = 'rounds';
    } else {
      this._beginBomRound(now, bom.round + 1, false);
    }
  }

  _checkBomElimination(now) {
    const bom = this.bom; if (!bom || (bom.phase !== 'live' && bom.phase !== 'planted')) return;
    let aliveG = this.player?.alive ? 1 : 0, aliveN = 0;
    for (const b of this.bots) { if (b.alive) { if (b.team === 'garuda') aliveG++; else aliveN++; } }
    const attackAlive = bom.attackTeam === 'garuda' ? aliveG : aliveN;
    const defendAlive = bom.defendTeam === 'garuda' ? aliveG : aliveN;
    if (defendAlive <= 0) { this._endBomRound(bom.attackTeam, 'elimination', now); return; }
    if (attackAlive <= 0 && !bom.planted) { this._endBomRound(bom.defendTeam, 'elimination', now); }
  }

  _updateBom(dt, now) {
    const bom = this.bom, rules = this.rules, p = this.player;
    if (!bom || !p || now < this.introUntil) return;
    const site = bom.site;
    const pSpeed = Math.hypot(p.vel.x, p.vel.z);
    if (bom.phase === 'live') {
      this.timeLeft = Math.max(0, this.timeLeft - dt);
      // --- penanaman bom ---
      let planterSite = null, source = null;
      if (p.alive && p.team === bom.attackTeam && bom.carrier === p && this.input.keys.has('KeyF') && pSpeed < 1.7) {
        const near = bom.sites.find((s) => Math.hypot(p.pos.x - s.x, p.pos.z - s.z) <= s.r + 0.9);
        if (near) { planterSite = near; source = 'player'; }
      }
      if (!planterSite) {
        let bestD = Infinity;
        for (const b of this.bots) {
          if (!b.alive || b.team !== bom.attackTeam || b.ai.target || bom.carrier !== b) continue;
          for (const s of bom.sites) {
            const d = Math.hypot(b.pos.x - s.x, b.pos.z - s.z);
            if (d <= s.r + 0.35 && d < bestD) { bestD = d; planterSite = s; source = b; }
          }
        }
      }
      if (planterSite) {
        if (bom.plantSite !== planterSite) { bom.plantSite = planterSite; bom.plantProgress = 0; }
        bom.plantSource = source;
        bom.plantProgress = Math.min(1, bom.plantProgress + dt / rules.plantTime);
        if (bom.plantProgress >= 1) this._plantBomb(planterSite, now);
      } else {
        bom.plantSource = null;
        bom.plantProgress = Math.max(0, bom.plantProgress - dt * 1.8);
        if (bom.plantProgress <= 0) bom.plantSite = null;
      }
      // bom yang jatuh bisa diambil kembali oleh penyerang
      if (!bom.carrier && bom.dropPos) {
        for (const e of [p, ...this.bots]) {
          if (!e || !e.alive || e.team !== bom.attackTeam) continue;
          if (Math.hypot(e.pos.x - bom.dropPos.x, e.pos.z - bom.dropPos.z) <= 1.8) {
            bom.carrier = e; bom.dropPos = null;
            this.ui?.notice?.(e.isPlayer ? 'BOM DIAMBIL' : 'BOM DIAMBIL REKAN', e.isPlayer ? 'good' : 'info');
            this.audio?.switchWeapon?.();
            this._refreshObjectiveVisuals();
            break;
          }
        }
      }
      if (this.timeLeft <= 0 && bom.phase === 'live') {
        this._endBomRound(bom.defendTeam, 'time', now);
        return;
      }
      this._checkBomElimination(now);
    } else if (bom.phase === 'planted' && site) {
      bom.bombTimer = Math.max(0, bom.bombTimer - dt);
      this.timeLeft = bom.bombTimer; this.timeTotal = rules.bombTime;
      // beep makin cepat saat waktu menipis
      if (now >= this._bomBeepAt) {
        const interval = bom.bombTimer > 20 ? 1050 : bom.bombTimer > 10 ? 620 : bom.bombTimer > 5 ? 380 : 210;
        this._bomBeepAt = now + interval;
        this.audio?.bombBeep?.(bom.bombTimer <= 10);
      }
      // --- menjinakkan bom ---
      let defusing = false;
      if (p.alive && p.team === bom.defendTeam && this.input.keys.has('KeyF') && pSpeed < 1.7) {
        if (Math.hypot(p.pos.x - site.x, p.pos.z - site.z) <= site.r + 0.9) defusing = true;
      }
      if (!defusing) {
        for (const b of this.bots) {
          if (!b.alive || b.team !== bom.defendTeam || b.ai.target) continue;
          if (Math.hypot(b.pos.x - site.x, b.pos.z - site.z) <= site.r + 0.35) { defusing = true; break; }
        }
      }
      if (defusing) {
        bom.defuseProgress = Math.min(1, bom.defuseProgress + dt / rules.defuseTime);
        if (bom.defuseProgress >= 1) {
          bom.phase = 'defused';
          this._refreshObjectiveVisuals();
          this.audio?.bombDefused?.();
          this._endBomRound(bom.defendTeam, 'defuse', now);
          return;
        }
      } else {
        bom.defuseProgress = Math.max(0, bom.defuseProgress - dt * 1.2);
      }
      if (bom.bombTimer <= 0) {
        bom.phase = 'detonated';
        const pos = new THREE.Vector3(site.x, 0.5, site.z);
        this.effects?.explosion?.(pos, { radius: 7.5 });
        const snd = this._soundPos(pos);
        this.audio?.explode?.({ distance: snd.distance, pan: snd.pan });
        this.addShake(Math.max(0.5, 1 - snd.distance / 40) * 1.5, 0.55);
        this._refreshObjectiveVisuals();
        this._endBomRound(bom.attackTeam, 'detonate', now);
      }
    }
  }

  _updateWilayah(dt, now) {
    const w = this.wilayah, rules = this.rules, p = this.player;
    if (!w || !p || now < this.introUntil) return;
    const entities = [p, ...this.bots];
    for (const z of w.zones) {
      let g = 0, n = 0;
      for (const e of entities) {
        if (!e.alive) continue;
        if (Math.hypot(e.pos.x - z.x, e.pos.z - z.z) <= z.r) { if (e.team === 'garuda') g++; else n++; }
      }
      z.presentG = g; z.presentN = n;
      const holding = z.owner === 'garuda' ? g > 0 : z.owner === 'naga' ? n > 0 : true;
      if (z.owner && !holding) {
        const lost = z.owner;
        z.owner = null; z.progress = 0; z.progressTeam = null;
        this.ui?.notice?.(`ZONA ${z.label} DILEPAS ${TEAM[lost].label}`, 'warn');
        this.audio?.radio?.();
      }
      const sole = g > 0 && n === 0 ? 'garuda' : n > 0 && g === 0 ? 'naga' : null;
      if (sole && sole !== z.owner) {
        if (z.progressTeam !== sole) { z.progressTeam = sole; z.progress = 0; }
        const mult = 1 + Math.min(2, (sole === 'garuda' ? g : n) - 1) * 0.22;
        z.progress = Math.min(1, z.progress + (dt * mult) / rules.captureTime);
        if (z.progress >= 1) {
          z.owner = sole; z.progress = 1;
          this.ui?.notice?.(`ZONA ${z.label} DIKUASAI ${TEAM[sole].label}`, sole === 'garuda' ? 'good' : 'warn');
          this.audio?.radio?.();
        }
      } else if (g > 0 && n > 0) {
        if (z.progress > 0) {
          z.progress = Math.max(0, z.progress - dt * 0.5);
          if (z.progress <= 0) z.progressTeam = null;
        }
      } else if (g === 0 && n === 0 && z.progress > 0) {
        z.progress = Math.max(0, z.progress - dt * 0.14);
        if (z.progress <= 0) z.progressTeam = null;
      } else if (sole === z.owner) {
        z.progress = 0; z.progressTeam = null;
      }
    }
    let ownedG = 0, ownedN = 0;
    for (const z of w.zones) { if (z.owner === 'garuda') ownedG++; else if (z.owner === 'naga') ownedN++; }
    if (ownedG > 0) this.scores.naga = Math.max(0, this.scores.naga - dt * ownedG * rules.drainPerZone);
    if (ownedN > 0) this.scores.garuda = Math.max(0, this.scores.garuda - dt * ownedN * rules.drainPerZone);
    this._refreshObjectiveVisuals();
    if (this.scores.garuda <= 0 || this.scores.naga <= 0) {
      this.matchOver = true; this.endReason = 'territory'; this._pendingEnd = 'territory';
    }
  }

  /* ================================================================ */
  /*  BOT AI                                                           */
  /* ================================================================ */

  _enemiesOf(e) {
    if (e.team === 'garuda') return this.bots.filter((b) => b.team === 'naga');
    const list = [];
    if (this.player) list.push(this.player);
    for (const b of this.bots) if (b.team === 'garuda') list.push(b);
    return list;
  }

  _entityAimPoint(e, mode = 'chest', out = new THREE.Vector3()) {
    if (e.isPlayer) {
      const eye = lerp(1.68, 1.08, e.crouchBlend || 0);
      return out.set(e.pos.x, e.pos.y + (e.y || 0) + (mode === 'head' ? eye - 0.02 : eye - 0.42), e.pos.z);
    }
    return out.set(e.pos.x, e.pos.y + (mode === 'head' ? 1.66 : 1.12), e.pos.z);
  }

  _entityEye(e, out = new THREE.Vector3()) {
    if (e.isPlayer) return out.set(e.pos.x, e.eyeCurrent || 1.62, e.pos.z);
    return out.set(e.pos.x, e.pos.y + 1.64, e.pos.z);
  }

  _hasLOS(from, to, margin = 0.25) {
    const dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z;
    const dist = Math.hypot(dx, dy, dz);
    if (dist < 0.001) return true;
    const dir = _losDir.set(dx / dist, dy / dist, dz / dist);
    const hit = this._raycastWorld(from, dir, Math.max(0, dist - margin));
    return !hit;
  }

  _updateBots(dt, now) {
    for (const bot of this.bots) {
      if (!bot.alive) {
        const ai = bot.ai; ai.deadT += dt;
        const k = clamp(ai.deadT / 0.42, 0, 1);
        const e = k * k * (3 - 2 * k);
        bot.model.group.rotation.z = e * 1.42;
        bot.model.group.position.y = bot.pos.y + e * 0.14;
        if (ai.deadT > 1.05 && bot.model.group.visible) bot.model.group.visible = false;
        if (this.rules.respawn && now >= bot.respawnAt && !this.matchOver) this._respawnBot(bot);
        continue;
      }
      const ai = bot.ai;
      if (now < Math.max(this.introUntil, ai.activateAt)) {
        bot.model.group.position.copy(bot.pos);
        bot.model.group.rotation.set(0, bot.yaw, 0);
        continue;
      }
      if (bot.flashUntil && now >= bot.flashUntil) { bot.model.setFlash(0); bot.flashUntil = 0; }
      if (now >= ai.nextThinkAt) { this._botThink(bot, now); ai.nextThinkAt = now + 150 + Math.random() * 90; }

      let target = ai.target;
      if (target && !target.alive) { ai.target = null; target = null; ai.burstLeft = 0; ai.nextBurstAt = now; }
      if (!target && ai.investigateUntil > now && now - ai.lastSeenTime > 2600) {
        // tetap ke posisi terakhir yang diketahui
      }
      if (target) {
        this._botCombat(bot, target, dt, now);
      } else {
        this._botMove(bot, dt, now);
      }

      // terapkan transform model
      const hs = Math.hypot(bot.vel.x, bot.vel.z);
      let bob = 0;
      const pace = clamp(hs / 2.4, 0, 1.15);
      if (hs > 0.25) { bot.walkPhase += dt * (3.4 + hs * 3.0); bob = Math.abs(Math.sin(bot.walkPhase)) * 0.03 * pace; }
      const stepIdx = Math.floor((bot.walkPhase - Math.PI / 2) / Math.PI);
      if (bot.stepIdx === undefined) bot.stepIdx = stepIdx;
      if (hs > 0.9 && stepIdx !== bot.stepIdx) {
        const snd = this._soundPos(bot.pos);
        if (snd.distance < 36) this.audio?.footstep({ isBot: true, sprint: hs > 2.4, distance: snd.distance, pan: snd.pan });
      }
      bot.stepIdx = stepIdx;
      bot.legAmp = damp(bot.legAmp ?? 0, pace, 10, dt);
      const legs = bot.model.legs;
      if (legs) {
        const swing = Math.sin(bot.walkPhase) * 0.6 * bot.legAmp;
        legs[0].rotation.x = swing;
        legs[1].rotation.x = -swing;
      }
      const yawRate = angleDiff(bot.yaw, bot.prevYaw ?? bot.yaw) / Math.max(dt, 0.001);
      bot.prevYaw = bot.yaw;
      bot.leanRoll = damp(bot.leanRoll || 0, clamp(-yawRate * 0.03, -0.09, 0.09), 8, dt);
      bot.leanPitch = damp(bot.leanPitch || 0, -pace * 0.035, 8, dt);
      bot.model.group.position.set(bot.pos.x, bob, bot.pos.z);
      bot.model.group.rotation.set(bot.leanPitch, bot.yaw, bot.leanRoll, 'YXZ');
      bot.model.group.visible = true;
      // penanda sekutu disembunyikan saat pemain membidik dengan scope agar tidak mengganggu
      const scopedHide = this.player && this.player.alive && WEAPONS[this.player.weaponId]?.scope && this.player.adsBlend > 0.42;
      bot.marker.visible = bot.team === 'garuda' && !scopedHide;
      // pitch aim untuk lengan tidak dianimasikan; cukup tegakkan model
    }
  }

  _botThink(bot, now) {
    const ai = bot.ai;
    const diff = this.difficulty;
    if (ai.target && ai.target.alive) {
      // masih ada target; validasi jarak & apakah terlalu lama tak terlihat
      const t = ai.target;
      const dx = t.pos.x - bot.pos.x, dz = t.pos.z - bot.pos.z;
      const dist = Math.hypot(dx, dz);
      if (dist > diff.sight * 1.25 || now - ai.lastSeenTime > 3600) { ai.target = null; ai.burstLeft = 0; ai.lastKnown = t.pos.clone(); ai.investigateUntil = now + 4200; }
    }
    const eye = _v1.set(bot.pos.x, bot.pos.y + 1.64, bot.pos.z);
    const alerted = ai.alertUntil > now || (ai.lastAttacker && now - ai.lastAttackedAt < 6000);
    let best = null, bestDist = Infinity;
    const cands = this._enemiesOf(bot);
    const fovDot = alerted ? -0.35 : 0.25;
    const fx = -Math.sin(bot.yaw), fz = -Math.cos(bot.yaw);
    for (const e of cands) {
      if (!e.alive) continue;
      const dx = e.pos.x - bot.pos.x, dz = e.pos.z - bot.pos.z;
      const dist = Math.hypot(dx, dz);
      if (dist > diff.sight + 4) continue;
      if (dist > 5.5) {
        const dot = (dx * fx + dz * fz) / Math.max(0.001, dist);
        if (dot < fovDot) continue;
      }
      const chest = this._entityAimPoint(e, 'chest', _v2);
      let visible = this._hasLOS(eye, chest, 0.2);
      if (!visible) { const head = this._entityAimPoint(e, 'head', _v2); visible = this._hasLOS(eye, head, 0.15); }
      if (!visible) continue;
      if (dist < bestDist) { bestDist = dist; best = e; }
    }
    if (best) {
      if (ai.target !== best) {
        ai.target = best; ai.burstLeft = 0;
        ai.reactUntil = now + diff.reaction * 1000 * (0.82 + Math.random() * 0.36) * (bestDist > 22 ? 1.25 : 1);
        ai.nextBurstAt = ai.reactUntil;
        ai.nextShotAt = ai.reactUntil;
      }
      ai.lastSeenTime = now; ai.lastKnown = best.pos.clone(); ai.state = 'combat'; ai.searchCount = 0;
      ai.investigateUntil = now + 5000;
    } else {
      if (ai.target) {
        if (!ai.lastKnown) ai.lastKnown = ai.target.pos.clone();
        ai.investigateUntil = Math.max(ai.investigateUntil, now + 2400);
        ai.target = null; ai.burstLeft = 0;
      }
      if (alerted && ai.lastAttacker && ai.lastAttacker.pos) {
        ai.lastKnown = ai.lastAttacker.pos.clone(); ai.investigateUntil = Math.max(ai.investigateUntil, now + 5200);
      }
      if (ai.lastKnown && ai.investigateUntil > now) {
        ai.state = 'investigate';
        if (ai.pathMode !== 'investigate' || !ai.path || now >= ai.repathAt) {
          ai.pathMode = 'investigate'; ai.repathAt = now + 1100;
          ai.path = this.nav.findPath(bot.pos, ai.lastKnown); ai.pathIndex = 0;
        }
      } else {
        if (ai.state !== 'patrol') { ai.state = 'patrol'; ai.path = null; ai.pathMode = 'patrol'; ai.searchCount = 0; ai.waitUntil = now + 350 + Math.random() * 500; }
        if (!ai.path || ai.pathIndex >= ai.path.length) {
          if (now >= ai.waitUntil) { this._planPatrol(bot, now); ai.waitUntil = now + 750 + Math.random() * 1300; }
        }
      }
    }
  }

  _planPatrol(bot, now) {
    if (this.modeId === 'bom' && this.bom) { this._planBomBot(bot, now); return; }
    if (this.modeId === 'wilayah' && this.wilayah) { this._planWilayahBot(bot, now); return; }
    const ai = bot.ai;
    const spots = this.map.hotspots;
    if (!spots || !spots.length) {
      const c = this.nav.randomFreeCell(); ai.path = [c]; ai.pathIndex = 0; ai.pathMode = 'patrol'; return;
    }
    // Jelajahi seluruh medan: buang titik yang terlalu dekat bot / zona spawn sendiri,
    // lalu pilih acak (kadang condong ke posisi pemain agar bertemu tanpa selalu head-on).
    const own = this.map.spawns?.[bot.team];
    let home = null;
    if (own?.length) {
      let hx = 0, hz = 0;
      for (const s of own) { hx += s.x; hz += s.z; }
      home = { x: hx / own.length, z: hz / own.length };
    }
    let pool = spots.filter((s) => Math.hypot(s.x - bot.pos.x, s.z - bot.pos.z) > 6 && (!home || Math.hypot(s.x - home.x, s.z - home.z) > 9));
    if (!pool.length) pool = spots;
    let pick;
    const pp = this.player?.pos;
    if (pp && this.player.alive && Math.random() < 0.4) {
      pick = pool.reduce((a, b) => (Math.hypot(a.x - pp.x, a.z - pp.z) <= Math.hypot(b.x - pp.x, b.z - pp.z) ? a : b));
    } else pick = pool[Math.floor(Math.random() * pool.length)];
    const ox = (Math.random() - 0.5) * 2.4, oz = (Math.random() - 0.5) * 2.4;
    let tx = pick.x + ox, tz = pick.z + oz;
    if (Math.random() < 0.22) {
      // sesekali menuju sel bebas acak jauh untuk menyisir sudut medan
      for (let i = 0; i < 10; i++) {
        const c = this.nav.randomFreeCell();
        if (Math.hypot(c.x - bot.pos.x, c.z - bot.pos.z) > 14) { tx = c.x; tz = c.z; break; }
      }
    }
    const cell = this.nav.nearestFree(this.nav.colOf(tx), this.nav.rowOf(tz), 6);
    if (cell) { tx = this.nav.cellX(cell.c); tz = this.nav.cellZ(cell.r); }
    ai.path = this.nav.findPath(bot.pos, { x: tx, z: tz }); ai.pathIndex = 0; ai.pathMode = 'patrol'; ai.repathAt = now + 1400; ai.stuck = 0; ai.searchCount = 0;
    ai.waitUntil = now + 800 + Math.random() * 1400;
  }

  _botGoal(bot, tx, tz, now, holdMs = 6000) {
    const cell = this.nav?.nearestFree(this.nav.colOf(tx), this.nav.rowOf(tz), 8);
    if (cell) { tx = this.nav.cellX(cell.c); tz = this.nav.cellZ(cell.r); }
    const ai = bot.ai;
    const dist = Math.hypot(tx - bot.pos.x, tz - bot.pos.z);
    ai.path = this.nav.findPath(bot.pos, { x: tx, z: tz });
    ai.pathIndex = 0; ai.pathMode = 'patrol'; ai.repathAt = now + 1200; ai.stuck = 0;
    ai.waitUntil = now + (dist / 2.4) * 1000 + holdMs;
  }

  _planBomBot(bot, now) {
    const bom = this.bom, ai = bot.ai;
    if (!bom) return;
    const jit = (m) => (Math.random() - 0.5) * m;
    let site, tx, tz, holdMs;
    if (bom.planted) {
      site = bom.site || bom.sites[0];
      if (bot.team === bom.defendTeam) {
        // penjinak: berkumpul di sekitar bom, tanpa target mereka akan berhenti dan menjinakkan
        tx = site.x + jit(0.9); tz = site.z + jit(0.9); holdMs = 16000;
      } else {
        // penyerang: jaga radius bom dari posisi berjauhan
        const a = Math.random() * TAU, rr = site.r + 1.9 + Math.random() * 1.2;
        tx = site.x + Math.cos(a) * rr; tz = site.z + Math.sin(a) * rr; holdMs = 9000;
      }
    } else if (bot.team === bom.attackTeam) {
      if (!bom.carrier && bom.dropPos) {
        tx = bom.dropPos.x + jit(0.8); tz = bom.dropPos.z + jit(0.8); holdMs = 1400;
      } else if (bom.carrier === bot) {
        site = bom.sites[(ai.siteIdx ?? 0) % bom.sites.length];
        tx = site.x + jit(1.0); tz = site.z + jit(1.0); holdMs = 16000;
      } else if (bom.carrier) {
        tx = bom.carrier.pos.x + jit(3.0); tz = bom.carrier.pos.z + jit(3.0); holdMs = 3200;
      } else {
        site = bom.sites[(ai.siteIdx ?? 0) % bom.sites.length];
        tx = site.x + jit(2.2); tz = site.z + jit(2.2); holdMs = 10000;
      }
    } else {
      site = bom.sites[(ai.siteIdx ?? 0) % bom.sites.length];
      const a = Math.random() * TAU, rr = site.r + 1.4 + Math.random() * 1.8;
      tx = site.x + Math.cos(a) * rr; tz = site.z + Math.sin(a) * rr; holdMs = 7000 + Math.random() * 3000;
    }
    this._botGoal(bot, tx, tz, now, holdMs);
  }

  _planWilayahBot(bot, now) {
    const zs = this.wilayah?.zones; if (!zs || !zs.length) return;
    const mates = this.bots.filter((b) => b.alive && b.team === bot.team);
    const myIdx = Math.max(0, mates.indexOf(bot));
    let pool = zs.filter((z) => z.owner !== bot.team);
    if (!pool.length) pool = zs;
    // rotasi penugasan: tiap bot mengambil zona berbeda, tidak menumpuk di satu titik
    const pick = pool[myIdx % pool.length] || pool[0];
    const a = Math.random() * TAU, rr = pick.r * (0.35 + Math.random() * 0.35);
    const tx = pick.x + Math.cos(a) * rr, tz = pick.z + Math.sin(a) * rr;
    bot.ai.zoneIdx = zs.indexOf(pick);
    this._botGoal(bot, tx, tz, now, 6500 + Math.random() * 4500);
  }

  _followPath(bot, now, speed, dt) {
    const ai = bot.ai;
    if (!ai.path || ai.pathIndex >= ai.path.length) { bot.vel.x = damp(bot.vel.x, 0, 9, dt); bot.vel.z = damp(bot.vel.z, 0, 9, dt); return true; }
    const wp = ai.path[ai.pathIndex];
    const dx = wp.x - bot.pos.x, dz = wp.z - bot.pos.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.5) { ai.pathIndex++; return ai.pathIndex >= ai.path.length; }
    let tx = dx / d, tz = dz / d;
    const nxt = ai.path[ai.pathIndex + 1];
    if (nxt && d < 1.5) {
      // potong tikungan: arahkan bertahap ke titik berikutnya agar gerak tidak patah
      const ndx = nxt.x - bot.pos.x, ndz = nxt.z - bot.pos.z;
      const nd = Math.hypot(ndx, ndz) || 1;
      const blend = (1 - d / 1.5) * 0.65;
      tx = tx * (1 - blend) + (ndx / nd) * blend; tz = tz * (1 - blend) + (ndz / nd) * blend;
      const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
    }
    this._moveBot(bot, tx, tz, speed, dt);
    return false;
  }

  _moveBot(bot, dirX, dirZ, speed, dt) {
    const ai = bot.ai;
    const k = 1 - Math.exp(-8 * dt);
    bot.vel.x += (dirX * speed - bot.vel.x) * k;
    bot.vel.z += (dirZ * speed - bot.vel.z) * k;
    const bx = bot.pos.x, bz = bot.pos.z;
    bot.pos.x += bot.vel.x * dt; bot.pos.z += bot.vel.z * dt;
    this._resolveCircle(bot.pos, bot.radius, 0, true);
    const moved = Math.hypot(bot.pos.x - bx, bot.pos.z - bz);
    const expect = speed * dt;
    if (moved < expect * 0.35) ai.stuck += dt; else ai.stuck = Math.max(0, ai.stuck - dt * 0.6);
    return moved;
  }

  _botMove(bot, dt, now) {
    const ai = bot.ai; const diff = this.difficulty;
    const speed = (2.45 + (bot.baseSpeed - 0.94) * 2.2) * diff.speedMul;
    const hs = Math.hypot(bot.vel.x, bot.vel.z);
    if (ai.stuck > 1.2) {
      // macet: pilih jalur baru
      ai.path = null; ai.stuck = 0; ai.state = 'patrol'; ai.waitUntil = now + 250;
      if (ai.investigateUntil > now) { ai.path = this.nav.findPath(bot.pos, ai.lastKnown || this.nav.randomFreeCell()); ai.pathMode = 'investigate'; ai.pathIndex = 0; }
    }
    if ((ai.state === 'investigate' || ai.pathMode === 'investigate' || ai.pathMode === 'search') && ai.lastKnown && now < ai.investigateUntil) {
      if (ai.pathMode !== 'search' && (!ai.path || now >= ai.repathAt)) {
        ai.path = this.nav.findPath(bot.pos, ai.lastKnown); ai.pathIndex = 0; ai.repathAt = now + 1300; ai.pathMode = 'investigate';
      }
      const arrived = this._followPath(bot, now, speed * 1.05, dt);
      if (arrived) {
        const canSearch = now > ai.lastSeenTime + 900 && now < ai.investigateUntil - 500 && (ai.searchCount || 0) < 3;
        if (canSearch) {
          // titik terakhir diketahui kosong: sisir area sekitarnya
          ai.searchCount = (ai.searchCount || 0) + 1;
          const ang = Math.random() * TAU, rad = 3 + Math.random() * 5;
          let tx = ai.lastKnown.x + Math.cos(ang) * rad, tz = ai.lastKnown.z + Math.sin(ang) * rad;
          const cell = this.nav.nearestFree(this.nav.colOf(tx), this.nav.rowOf(tz), 5);
          if (cell) { tx = this.nav.cellX(cell.c); tz = this.nav.cellZ(cell.r); }
          ai.path = this.nav.findPath(bot.pos, { x: tx, z: tz });
          ai.pathIndex = 0; ai.pathMode = 'search'; ai.repathAt = now + 1600;
        } else {
          ai.state = 'patrol'; ai.investigateUntil = -1; ai.waitUntil = now + 500 + Math.random() * 500;
          ai.path = null; ai.pathMode = 'patrol'; ai.searchCount = 0;
        }
      }
    } else {
      if (ai.pathMode !== 'patrol') { ai.pathMode = 'patrol'; ai.path = null; ai.searchCount = 0; }
      const arrived = this._followPath(bot, now, speed, dt);
      if (arrived) { bot.vel.x *= 0.6; bot.vel.z *= 0.6; if (now >= ai.waitUntil && ai.state === 'patrol' && ai.pathIndex >= (ai.path?.length || 0)) { this._planPatrol(bot, now); } }
    }
    // hadapkan model ke arah gerak (atau arah pandang terakhir)
    const sp = Math.hypot(bot.vel.x, bot.vel.z);
    if (sp > 0.35) {
      const targetYaw = Math.atan2(-bot.vel.x, -bot.vel.z);
      bot.yaw += angleDiff(targetYaw, bot.yaw) * (1 - Math.exp(-9 * dt));
    }
    ai.aimPitch = damp(ai.aimPitch, 0, 4, dt);
  }

  _botCombat(bot, target, dt, now) {
    const ai = bot.ai; const diff = this.difficulty;
    const W = WEAPONS[bot.weaponId];
    const eye = _v1.set(bot.pos.x, bot.pos.y + 1.64, bot.pos.z);
    const aim = this._entityAimPoint(target, 'chest', _v2);
    const dx = aim.x - eye.x, dy = aim.y - eye.y, dz = aim.z - eye.z;
    const hDist = Math.hypot(dx, dz);
    const wantYaw = Math.atan2(-dx, -dz);
    const wantPitch = Math.atan2(dy, Math.max(0.01, hDist));
    const turn = (6.4 + diff.aggression * 1.8);
    bot.yaw += clamp(angleDiff(wantYaw, bot.yaw), -turn * dt, turn * dt);
    ai.aimPitch += clamp(wantPitch - ai.aimPitch, -turn * dt, turn * dt);

    // gerak tempur
    const toX = dx / Math.max(0.001, hDist), toZ = dz / Math.max(0.001, hDist);
    const speed = (2.35 + (bot.baseSpeed - 0.94) * 2.4) * diff.speedMul;
    const recentlySeen = now - ai.lastSeenTime < 450;
    if (!recentlySeen || hDist > 15) {
      // kejar posisi terakhir terlihat / target
      let goal = ai.lastKnown || target.pos;
      if (recentlySeen) {
        // target masih terlihat dari jauh: dekati dari sisi (flanking)
        if (!ai.strafeDir) ai.strafeDir = Math.random() < 0.5 ? -1 : 1;
        const off = 4 + Math.random() * 2;
        const gx = goal.x - toZ * ai.strafeDir * off, gz = goal.z + toX * ai.strafeDir * off;
        const cell = this.nav.nearestFree(this.nav.colOf(gx), this.nav.rowOf(gz), 5);
        if (cell) goal = { x: this.nav.cellX(cell.c), z: this.nav.cellZ(cell.r) };
      }
      if (!ai.path || now >= ai.repathAt || ai.pathMode !== 'chase') {
        ai.path = this.nav.findPath(bot.pos, goal); ai.pathIndex = 0; ai.pathMode = 'chase'; ai.repathAt = now + 650;
      }
      this._followPath(bot, now, speed * 1.08, dt);
      ai.stuck = 0;
    } else {
      if (now >= ai.strafeUntil) { ai.strafeDir = Math.random() < 0.5 ? -1 : 1; ai.strafeUntil = now + 700 + Math.random() * 1300; }
      // jaga jarak ideal 5–12 m
      let advance = 0;
      if (hDist > 11) advance = 0.75; else if (hDist < 3.8) advance = -0.7;
      const rx = -toZ, rz = toX;
      const mx = rx * ai.strafeDir + toX * advance, mz = rz * ai.strafeDir + toZ * advance;
      const ml = Math.hypot(mx, mz) || 1;
      const moved = this._moveBot(bot, mx / ml, mz / ml, speed * (advance ? 0.86 : 0.72), dt);
      if (moved < speed * dt * 0.38) { ai.strafeDir *= -1; ai.strafeUntil = now + 600 + Math.random() * 500; }
      ai.stuck = 0;
    }

    // tembakan / reload
    if (now < ai.reloadUntil) return;
    if (!ai.burstLeft || ai.burstLeft <= 0) {
      if (now >= ai.nextBurstAt && now >= ai.reactUntil) {
        ai.burstLeft = Math.floor(diff.burstMin + Math.random() * (diff.burstMax - diff.burstMin + 1));
        ai.nextShotAt = now + 30 + Math.random() * 90;
      }
      return;
    }
    if (now >= ai.nextShotAt) {
      this._botShoot(bot, target, now);
      ai.burstLeft--;
      ai.nextShotAt = now + Math.max(0.085, (60 / W.rpm) * (0.9 + Math.random() * 0.3));
      if (ai.burstLeft <= 0) {
        ai.nextBurstAt = now + (diff.gapMin + Math.random() * (diff.gapMax - diff.gapMin)) * 1000;
      }
    }
  }

  _botShoot(bot, target, now) {
    const ai = bot.ai; const diff = this.difficulty;
    const W = WEAPONS[bot.weaponId];
    const eye = _v1.set(bot.pos.x, bot.pos.y + 1.64, bot.pos.z);
    ai.shotsSinceReload++;
    if (ai.shotsSinceReload > 42) {
      ai.shotsSinceReload = 0; ai.reloadUntil = now + 2350; ai.burstLeft = 0;
      ai.nextBurstAt = ai.reloadUntil + 80 + Math.random() * 160;
      bot.vel.x *= 0.4; bot.vel.z *= 0.4;
      return;
    }
    const headChance = diff.id === 'elit' ? 0.24 : diff.id === 'veteran' ? 0.16 : diff.id === 'reguler' ? 0.09 : 0.04;
    const atHead = Math.random() < headChance;
    const aim = this._entityAimPoint(target, atHead ? 'head' : 'chest', _v2);
    // kepemimpinan tembakan untuk target yang bergerak
    if (!target.isPlayer && target.vel) {
      const tFlight = Math.hypot(aim.x - eye.x, aim.z - eye.z) / 180;
      aim.x += target.vel.x * tFlight * 0.6; aim.z += target.vel.z * tFlight * 0.6;
    }
    const dx = aim.x - eye.x, dy = aim.y - eye.y, dz = aim.z - eye.z;
    const hDist = Math.hypot(dx, dz);
    const baseYaw = Math.atan2(-dx, -dz), basePitch = Math.atan2(dy, Math.max(0.01, hDist));
    const movingTarget = target.isPlayer ? Math.min(1, Math.hypot(target.vel.x, target.vel.z) / 6) : 0.3;
    const err = diff.aimError * (1 + hDist * 0.014 + movingTarget * 0.55);
    const yaw = baseYaw + gauss() * err;
    const pitch = clamp(basePitch + gauss() * err * 0.62, -1.2, 1.2);
    const dir = dirFromYawPitch(yaw, pitch, _v3);
    const wHit = this._raycastWorld(eye, dir, W.range);
    const maxT = wHit ? wHit.t : W.range;
    const eHit = this._raycastEntities(this._enemiesOf(bot), eye, dir, maxT);
    const muzzle = bot.model.muzzle.getWorldPosition(new THREE.Vector3());
    let end;
    if (eHit) {
      end = eye.clone().addScaledVector(dir, eHit.t);
      let dmg = W.damage * this._falloff(W, eHit.t) * diff.damageMul;
      if (eHit.head) dmg *= 1.35;
      // variasi kecil agar tidak terasa deterministik
      dmg *= 0.86 + Math.random() * 0.28;
      const res = this._damageEntity(eHit.entity, dmg, bot, { headshot: eHit.head, weapon: W.id });
      if (res.damage > 0) { ai.hits = (ai.hits || 0) + 1; bot.stats.hits++; bot.stats.damage += res.damage; }
      if (eHit.entity.isPlayer && res.damage > 0) eHit.entity.lastHitBy = bot;
      this.effects.impact(end, dir.clone().negate(), 'bot', this.settings.blood);
    } else if (wHit) {
      end = wHit.point;
      this.effects.impact(wHit.point, wHit.normal, 'world', this.settings.blood);
    } else end = eye.clone().addScaledVector(dir, W.range);
    bot.stats.shots++;
    ai.shotsSinceReloadIncrement = undefined;
    this.effects.tracer(muzzle, end, bot.team === 'naga' ? 0xffb266 : 0x9de0c5, 0.085);
    this.effects.muzzleFlash(muzzle, dir);
    const snd = this._soundPos(bot.pos);
    this.audio?.shot(bot.weaponId, { isBot: true, distance: snd.distance, pan: snd.pan });
    bot.lastShotAt = now;
    bot.revealedUntil = now + 2600;
    // asap moncong tipis
    this.emitNoise(bot.pos, 15, bot);
  }

  _updateReveals(now) {
    const p = this.player; if (!p) return;
    const eye = _v1.copy(this.camera.position);
    for (const bot of this.bots) {
      if (bot.team !== 'naga' || !bot.alive) continue;
      if (now - bot.lastShotAt < 2600 || now - bot.lastHitByPlayer < 3200 || bot.hp < bot.maxHp) { bot.revealedUntil = Math.max(bot.revealedUntil, now + 700); continue; }
      if (now > bot.revealedUntil) {
        const chest = this._entityAimPoint(bot, 'chest', _v2);
        const d = eye.distanceTo(chest);
        if (d < 55 && this._hasLOS(eye, chest, 0.15)) bot.revealedUntil = now + 420;
      }
    }
  }

  emitNoise(pos, radius, source) {
    if (!source || !pos) return;
    const now = performance.now();
    for (const bot of this.bots) {
      if (!bot.alive || bot.team === source.team) continue;
      const d = Math.hypot(bot.pos.x - pos.x, bot.pos.z - pos.z);
      if (d > radius) continue;
      const ai = bot.ai;
      if (ai.target) continue;
      if (ai.lastKnown && now - ai.lastSeenTime < 1400) continue;
      ai.lastKnown = pos.clone ? pos.clone() : new THREE.Vector3(pos.x, 0, pos.z);
      ai.lastSeenTime = now - 1600;
      ai.investigateUntil = Math.max(ai.investigateUntil, now + 3600);
      ai.heardAt = now;
      ai.pathMode = 'investigate'; ai.path = null; ai.searchCount = 0;
    }
  }

  /* ================================================================ */
  /*  BALISTIK & DAMAGE                                                */
  /* ================================================================ */

  _falloff(W, dist) {
    if (dist <= W.falloffStart) return 1;
    if (dist >= W.falloffEnd) return W.falloffMin;
    const t = (dist - W.falloffStart) / (W.falloffEnd - W.falloffStart);
    return 1 + (W.falloffMin - 1) * t;
  }

  _raycastWorld(origin, dir, maxDist) {
    const blocks = this.blocks; let bestT = maxDist; let hit = null; let nx = 0, ny = 0, nz = 0;
    for (let i = 0; i < blocks.length; i++) {
      const b = blocks[i];
      let tmin = 0, tmax = bestT; let axis = -1, sign = 0;
      // X
      if (Math.abs(dir.x) < 1e-9) { if (origin.x < b.minX || origin.x > b.maxX) continue; }
      else {
        let t1 = (b.minX - origin.x) / dir.x, t2 = (b.maxX - origin.x) / dir.x, s = -1;
        if (t1 > t2) { const tt = t1; t1 = t2; t2 = tt; s = 1; }
        if (t1 > tmin) { tmin = t1; axis = 0; sign = s; }
        if (t2 < tmax) tmax = t2;
        if (tmin > tmax) continue;
      }
      // Y
      if (Math.abs(dir.y) < 1e-9) { if (origin.y < b.minY || origin.y > b.maxY) continue; }
      else {
        let t1 = (b.minY - origin.y) / dir.y, t2 = (b.maxY - origin.y) / dir.y, s = -1;
        if (t1 > t2) { const tt = t1; t1 = t2; t2 = tt; s = 1; }
        if (t1 > tmin) { tmin = t1; axis = 1; sign = s; }
        if (t2 < tmax) tmax = t2;
        if (tmin > tmax) continue;
      }
      // Z
      if (Math.abs(dir.z) < 1e-9) { if (origin.z < b.minZ || origin.z > b.maxZ) continue; }
      else {
        let t1 = (b.minZ - origin.z) / dir.z, t2 = (b.maxZ - origin.z) / dir.z, s = -1;
        if (t1 > t2) { const tt = t1; t1 = t2; t2 = tt; s = 1; }
        if (t1 > tmin) { tmin = t1; axis = 2; sign = s; }
        if (t2 < tmax) tmax = t2;
        if (tmin > tmax) continue;
      }
      if (tmin > 0.025 && tmin < bestT && axis >= 0) {
        bestT = tmin; hit = b;
        nx = axis === 0 ? sign : 0; ny = axis === 1 ? sign : 0; nz = axis === 2 ? sign : 0;
      }
    }
    if (!hit) return null;
    return { t: bestT, collider: hit, normal: new THREE.Vector3(nx, ny, nz), point: origin.clone().addScaledVector(dir, bestT) };
  }

  _raycastEntities(entities, origin, dir, maxDist) {
    let best = null;
    for (const e of entities) {
      if (!e.alive) continue;
      const ox = origin.x, oy = origin.y, oz = origin.z;
      const crouch = e.isPlayer ? (e.crouchBlend || 0) : 0;
      const eyeH = e.isPlayer ? lerp(1.68, 1.08, crouch) : 1.66;
      const feet = e.pos.y + (e.isPlayer ? (e.y || 0) : 0);
      const headY = feet + (e.isPlayer ? eyeH - 0.02 : 1.67);
      const headR = e.isPlayer ? 0.175 : 0.205;
      const tHead = raySphere(ox, oy, oz, dir.x, dir.y, dir.z, e.pos.x, headY, e.pos.z, headR, maxDist);
      const bodyBottom = feet + (e.isPlayer ? lerp(0.46, 0.36, crouch) : 0.52);
      const bodyTop = feet + eyeH - 0.27;
      const bodyR = e.isPlayer ? 0.27 : 0.295;
      const tBody = rayCapsuleY(ox, oy, oz, dir.x, dir.y, dir.z, e.pos.x, e.pos.z, bodyBottom, bodyTop, bodyR, maxDist);
      let t = Infinity, head = false;
      if (tHead < t) { t = tHead; head = true; }
      if (tBody < t) { t = tBody; head = false; }
      if (t < Infinity && t < maxDist) {
        if (!best || t < best.t) best = { t, entity: e, head };
      }
    }
    return best;
  }

  _damageEntity(target, amount, attacker, info = {}) {
    if (!target || !target.alive || !(amount > 0) || this.matchOver) return { damage: 0, killed: false };
    if (attacker && attacker.team === target.team) return { damage: 0, killed: false };
    const now = performance.now();
    const before = target.hp;
    target.hp = Math.max(0, target.hp - amount);
    const dealt = before - target.hp;
    if (target.isPlayer) {
      target.lastDamageAt = now; target.lastHitBy = attacker;
      const snd = attacker ? this._soundPos(attacker.pos) : { pan: 0 };
      this.ui?.damageArc?.(this._damageArcAngle(attacker), amount);
      this.addShake(0.55, 0.22);
      this.audio?.damage();
      this.ui?.flashDamage?.(amount);
    } else {
      target.flashUntil = now + 95; target.model.setFlash(0.9, 0xd6402f);
      target.ai.lastAttacker = attacker && (attacker.isPlayer || attacker.team !== target.team) ? attacker : null;
      target.ai.lastAttackedAt = now;
      if (attacker && attacker.pos) { target.ai.lastKnown = attacker.pos.clone(); target.ai.investigateUntil = now + 6000; target.ai.alertUntil = now + 6200; }
      if (attacker?.isPlayer) { target.lastHitByPlayer = now; target.revealedUntil = now + 3000; }
      // jika diserang dari belakang, bot berbalik mencari
      if (!target.ai.target) { target.ai.path = null; target.ai.nextThinkAt = Math.min(target.ai.nextThinkAt, now + 60); }
    }
    if (target.hp <= 0) {
      const killed = this._killEntity(target, attacker, info);
      return { damage: dealt, killed };
    }
    return { damage: dealt, killed: false };
  }

  _damageArcAngle(attacker) {
    const p = this.player;
    if (!p || !attacker) return 0;
    const dx = attacker.pos.x - p.pos.x, dz = attacker.pos.z - p.pos.z;
    const sourceYaw = Math.atan2(-dx, -dz);
    // sudut relatif: 0 berarti dari depan, +90° dari kanan
    return angleDiff(p.yaw, sourceYaw);
  }

  _killEntity(victim, attacker, info = {}) {
    const now = performance.now();
    if (!victim.alive) return false;
    victim.alive = false; victim.hp = 0;
    victim.stats.deaths++;
    victim.stats.streak = 0;
    if (this.modeId === 'bom' && this.bom && this.bom.phase === 'live' && this.bom.carrier === victim) {
      this.bom.carrier = null;
      this.bom.dropPos = { x: victim.pos.x, z: victim.pos.z };
      this._refreshObjectiveVisuals();
      this.ui?.notice?.('BOM JATUH — AMBIL KEMBALI', 'warn');
    }
    victim.respawnAt = this.rules.respawn ? now + RESPAWN_TIME * 1000 : 0;
    if (victim.isPlayer) {
      victim.deadAt = now; victim.deathT = 0; victim.reloading = false; victim.reloadStage = 0; victim.adsHeld = false; victim.adsBlend = 0; victim.sprint = false;
      this.input.fireHeld = false; this.input.ads = false; this.input.triggerReady = false;
      this.ui?.flashDamage?.(40);
      if (this.rules.respawn) this.ui?.announce?.('ANDA TUMBANG', `PULIH DALAM ${Math.ceil(RESPAWN_TIME)} DETIK`, 'danger', 1500);
      else this.ui?.announce?.('ANDA TUMBANG', 'TIDAK ADA RESPAWN — TUNGGU RONDE BERIKUTNYA', 'danger', 2200);
      this._updateHud(true);
    } else {
      victim.ai.target = null; victim.ai.path = null; victim.ai.burstLeft = 0; victim.ai.deadT = 0;
      victim.model.group.rotation.y = victim.yaw; victim.model.group.rotation.z = 0;
      victim.marker.visible = false;
    }
    const weaponId = info.weapon;
    const weaponName = info.grenade || weaponId === 'grenade' ? 'GRANAT' : (WEAPONS[weaponId]?.name || '—');
    if (attacker && attacker.team !== victim.team) {
      if (this.modeId === 'operasi') this.scores[attacker.team]++;
      attacker.stats.kills++;
      if (attacker.isPlayer) {
        attacker.stats.score += 100 + (info.headshot ? 25 : 0) + (info.grenade ? 15 : 0);
        attacker.stats.streak++; attacker.stats.bestStreak = Math.max(attacker.stats.bestStreak, attacker.stats.streak);
        if (info.headshot) attacker.stats.headshots++;
        if (info.grenade) attacker.stats.grenadeKills++;
      } else {
        attacker.stats.score = (attacker.stats.score || 0) + 100;
        attacker.stats.streak = (attacker.stats.streak || 0) + 1;
        attacker.stats.bestStreak = Math.max(attacker.stats.bestStreak || 0, attacker.stats.streak);
      }
    }
    this.ui?.pushKill?.({
      killer: attacker ? attacker.name : 'LINGKUNGAN', victim: victim.name, weapon: weaponName, headshot: !!info.headshot,
      playerKill: !!attacker?.isPlayer, playerVictim: !!victim.isPlayer,
      killerTeam: attacker?.team || null, victimTeam: victim.team, time: now,
    });
    if (attacker?.isPlayer) {
      if (info.headshot) this.ui?.notice?.(`ELIMINASI HEADSHOT  +${100 + 25}`, 'kill');
      else if (info.grenade) this.ui?.notice?.(`ELIMINASI GRANAT  +${100 + 15}`, 'kill');
      else this.ui?.notice?.('ELIMINASI  +100', 'kill');
    }
    if (this.modeId === 'operasi') {
      if (this.scores.garuda >= this.scoreLimit || this.scores.naga >= this.scoreLimit) { this.matchOver = true; this.endReason = 'score'; this._pendingEnd = 'score'; }
    } else if (this.modeId === 'bom') {
      this._checkBomElimination(now);
    }
    return true;
  }

  /* ================================================================ */
  /*  UPDATE UTAMA                                                     */
  /* ================================================================ */

  _updatePlaying(dt, now) {
    if (!this.player) return;
    if (this._pendingEnd) { this._finishMatch(this._pendingEnd); return; }
    const p = this.player;
    const isBom = this.modeId === 'bom' && this.bom;

    // Jeda antar-ronde Bom: semua aktor dibekukan, kamera & efek tetap hidup.
    if (isBom && this.bom.phase === 'roundEnd') {
      this._updateBomRoundEnd(dt, now);
      if (this._pendingEnd) { this._finishMatch(this._pendingEnd); return; }
      this.effects.update(dt);
      this._updateCamera(dt, now);
      this._updateViewmodel(dt, now);
      this._updateHudTick(dt, now);
      return;
    }

    this._updatePlayer(dt, now);
    this._updateBots(dt, now);
    this._updateGrenades(dt, now);
    if (isBom) this._updateBom(dt, now);
    if (this.modeId === 'wilayah' && this.wilayah) this._updateWilayah(dt, now);
    this.effects.update(dt);
    this._updateCamera(dt, now);
    this._updateViewmodel(dt, now);

    if (now > this.introUntil && !this.matchOver) {
      this.elapsed += dt;
      if (this.modeId === 'operasi' || this.modeId === 'wilayah') {
        this.timeLeft = Math.max(0, this.rules.time - this.elapsed);
        if (this.timeLeft <= 0) { this.matchOver = true; this.endReason = 'time'; this._pendingEnd = 'time'; }
      }
    }
    if (this._pendingEnd) { this._finishMatch(this._pendingEnd); return; }
    if (this.matchOver) { if (!this._pendingEnd) this._pendingEnd = this.endReason || 'score'; this._finishMatch(this._pendingEnd); return; }

    // audio ambience / detak jantung saat kritis
    if (p.alive && p.hp < 35 && !this.paused) {
      this._heartbeatTimer = (this._heartbeatTimer || 0) - dt;
      if (this._heartbeatTimer <= 0) { this._heartbeatTimer = 0.72; this.audio?.heartbeat(); }
    }
    this._updateReveals(now);
    this._updateHudTick(dt, now);
  }

  _updateHudTick(dt, now) {
    // HUD 20 Hz
    this.hudTimer -= dt;
    if (this.hudTimer <= 0) { this.hudTimer = 0.05; this._updateHud(false); }
    this.minimapTimer -= dt;
    if (this.minimapTimer <= 0) { this.minimapTimer = 0.11; this.ui?.updateMinimap?.(); }
    // crosshair tiap frame (dibulatkan & di-cache di UI)
    this._updateCrosshair();
    this._fpsUiTimer -= dt;
    if (this._fpsUiTimer <= 0) { this._fpsUiTimer = 0.4; this.ui?.updateFps?.(this.fps, this._hudStats()); }
  }

  _hudStats() {
    const r = this.renderer.info.render;
    return { calls: r.calls, triangles: r.triangles, fps: Math.round(this.fps) };
  }

  _updateCrosshair() {
    const p = this.player; if (!p) return;
    const W = WEAPONS[p.weaponId];
    const hs = Math.hypot(p.vel.x, p.vel.z);
    const spread = lerp(W.spread, W.adsSpread, p.adsBlend) + p.bloom + W.moveSpread * Math.min(1, hs / 6) * (p.onGround ? 1 : 1.8) + (p.crouch ? -W.spread * 0.18 : 0);
    const gap = 3.5 + spread * 1050;
    this.ui?.setCrosshair?.(gap, {
      ads: p.adsBlend > 0.55, reload: p.reloading, dead: !p.alive, scoped: !!(W.scope && p.adsBlend > 0.42), sprint: p.sprint,
      hit: this.hitStats.lastHitAt > 0,
    });
  }

  _hudState() {
    const p = this.player; if (!p) return null;
    const W = WEAPONS[p.weaponId], ws = p.weapons[p.weaponId] || { mag: 0, reserve: 0 };
    const now = performance.now();
    const R = this.rules, bom = this.bom, w = this.wilayah;
    let prompt = null, promptKind = null, promptSite = null, promptProgress = 0;
    if (p.alive) {
      if (this.modeId === 'bom' && bom) {
        if (bom.phase === 'live' && p.team === bom.attackTeam) {
          const near = bom.sites.find((s) => Math.hypot(p.pos.x - s.x, p.pos.z - s.z) <= s.r + 1.2);
          const dropNear = bom.dropPos && Math.hypot(p.pos.x - bom.dropPos.x, p.pos.z - bom.dropPos.z) <= 2.4;
          if (bom.carrier === p && near) {
            promptKind = 'plant'; promptSite = near.label;
            prompt = bom.plantSite === near && bom.plantProgress > 0 ? 'MENANAM BOM…' : `TAHAN — PASANG BOM DI SITUS ${near.label}`;
            promptProgress = bom.plantSite === near ? bom.plantProgress : 0;
          } else if (dropNear) {
            promptKind = 'plant'; promptSite = near?.label || 'BOM';
            prompt = 'DEKATI BOM UNTUK MENGAMBIL';
          } else if (near) {
            promptKind = 'plant'; promptSite = near.label;
            prompt = bom.carrier ? 'BOM DIBAWA REKAN — LINDUNGI DIA' : 'BOM JATUH — CARI DAN AMBIL';
          }
        } else if (bom.phase === 'planted' && bom.site && p.team === bom.defendTeam) {
          if (Math.hypot(p.pos.x - bom.site.x, p.pos.z - bom.site.z) <= bom.site.r + 1.2) {
            promptKind = 'defuse'; promptSite = bom.site.label;
            prompt = bom.defuseProgress > 0 ? 'MENJINAKKAN BOM…' : `TAHAN — JINAKKAN BOM DI SITUS ${bom.site.label}`;
            promptProgress = bom.defuseProgress;
          }
        }
      } else if (this.modeId === 'wilayah' && w) {
        const z = w.zones.find((zz) => Math.hypot(p.pos.x - zz.x, p.pos.z - zz.z) <= zz.r);
        if (z) {
          promptKind = 'zone'; promptSite = z.label;
          prompt = z.owner === p.team
            ? (z.presentN > 0 ? `ZONA ${z.label} DIPEREBUTKAN` : `ZONA ${z.label} DIKUASAI`)
            : (z.presentN > 0 ? `ZONA ${z.label} DIPEREBUTKAN` : `MENGUASAI ZONA ${z.label}`);
          promptProgress = z.owner === p.team ? 1 : z.progress;
        }
      }
    }
    const timeTotal = this.modeId === 'bom'
      ? (bom?.phase === 'planted' ? R.bombTime : R.roundTime)
      : R.time;
    return {
      hp: Math.ceil(p.hp), maxHp: p.maxHp, alive: p.alive,
      respawnIn: R.respawn ? Math.max(0, (p.respawnAt - now) / 1000) : 0, respawnEnabled: R.respawn,
      scoreG: this.scores.garuda, scoreN: this.scores.naga, limit: this.scoreLimit,
      modeId: this.modeId, modeName: R.name, modeShort: R.short, scoreLabel: R.scoreLabel,
      timeLeft: this.timeLeft, timeTotal, timeStr: this._fmtTime(this.timeLeft), elapsed: this.elapsed, intro: now < this.introUntil,
      round: bom?.round || 0, attackTeam: bom?.attackTeam || null, defendTeam: bom?.defendTeam || null,
      bomPhase: bom?.phase || null, bomPlanted: !!bom?.planted, bombTimer: bom?.bombTimer || 0, bombSite: bom?.site?.label || null,
      siteList: bom ? bom.sites.map((s) => ({ label: s.label, planted: bom.site === s && !!bom.planted })) : [],
      zones: w ? w.zones.map((z) => ({ label: z.label, owner: z.owner, progress: z.progress, g: z.presentG, n: z.presentN })) : [],
      ownedG: w ? w.zones.filter((z) => z.owner === 'garuda').length : 0,
      ownedN: w ? w.zones.filter((z) => z.owner === 'naga').length : 0,
      spectate: (!p.alive && this.rules.respawn === false && this._spectateEntity && this._spectateEntity.alive)
        ? { name: this._spectateEntity.name, team: this._spectateEntity.team } : null,
      prompt, promptKind, promptSite, promptProgress,
      weapon: W, mag: ws.mag, reserve: ws.reserve, reloading: p.reloading, reloadProgress: p.reloading ? clamp((now - p.reloadStart) / Math.max(1, p.reloadEnd - p.reloadStart), 0, 1) : 0,
      canReload: ws.mag < W.mag && ws.reserve > 0, slot: p.slot, primaryId: p.primaryId, hasSidearm: true,
      grenades: p.grenades, yaw: p.yaw, pitch: p.pitch, score: p.stats.score, kills: p.stats.kills, deaths: p.stats.deaths, streak: p.stats.streak,
      aliveG: 1 + this.bots.filter((b) => b.team === 'garuda' && b.alive).length, totalG: 1 + ALLY_COUNT,
      aliveN: this.bots.filter((b) => b.team === 'naga' && b.alive).length, totalN: ENEMY_COUNT,
      fps: Math.round(this.fps), mapName: this.meta?.name || '', paused: this.paused, locked: this._locked,
      playerPos: p.pos, difficulty: this.difficulty.label, crouch: p.crouch, sprint: p.sprint,
    };
  }

  _fmtTime(t) {
    const s = Math.max(0, Math.ceil(t)); const m = Math.floor(s / 60), ss = s % 60;
    return `${String(m).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
  }

  _updateHud(force) {
    if (!this.player) return;
    const state = this._hudState();
    this.ui?.updateHud?.(state, force);
  }

  _finishMatch(reason) {
    if (this.mode === 'result') return;
    const p = this.player;
    this.matchOver = true; this.mode = 'result'; this.paused = false;
    this._clearInput();
    this._exitLock();
    this.ui?.setScope?.(false, 0);
    this._hideAllViewWeapons();
    const winner = this.scores.garuda > this.scores.naga ? 'garuda' : this.scores.naga > this.scores.garuda ? 'naga' : 'draw';
    const profile = loadProfile();
    profile.matches = (profile.matches || 0) + 1;
    if (winner === 'garuda') profile.wins = (profile.wins || 0) + 1;
    if (p) { profile.kills = (profile.kills || 0) + p.stats.kills; profile.bestStreak = Math.max(profile.bestStreak || 0, p.stats.bestStreak); }
    saveProfile(profile);
    const result = {
      winner, reason, scores: { ...this.scores }, mapId: this.mapId, meta: this.meta, difficulty: this.difficulty.label,
      duration: this.elapsed, modeId: this.modeId, modeName: this.rules.name, modeShort: this.rules.short, scoreLabel: this.rules.scoreLabel,
      bomb: this.bom ? { round: this.bom.round, roundWins: { ...this.bom.roundWins }, roundReason: this.bom.roundReason } : null,
      wilayah: this.wilayah ? { zones: this.wilayah.zones.map((z) => ({ label: z.label, owner: z.owner })) } : null,
      stats: p ? { ...p.stats } : null, accuracy: p && p.stats.shots ? Math.round((p.stats.hits / p.stats.shots) * 100) : 0,
      profile, enemiesTotal: ENEMY_COUNT, alliesTotal: ALLY_COUNT,
    };
    this.result = result;
    if (winner === 'garuda') this.audio?.victory(); else if (winner === 'naga') this.audio?.defeat();
    this.audio?.setMuted(false);
    this.menuT = 0; this.camera.fov = 48; this.camera.updateProjectionMatrix();
    this.ui?.showResult?.(result);
  }

  getScoreboardData() {
    const rows = [];
    const p = this.player;
    if (p) rows.push({ name: p.name, team: 'garuda', isPlayer: true, kills: p.stats.kills, deaths: p.stats.deaths, score: p.stats.score, alive: p.alive, ping: 12, weapon: 'SS2-V5' });
    for (const b of this.bots) {
      rows.push({
        name: b.name, team: b.team, isPlayer: false, kills: b.stats.kills, deaths: b.stats.deaths, score: b.stats.score || b.stats.kills * 100, alive: b.alive,
        weapon: WEAPONS[b.weaponId]?.name || '—',
      });
    }
    return rows;
  }

  _soundPos(pos) {
    const p = this.player; if (!p) return { distance: 0, pan: 0 };
    const dx = pos.x - p.pos.x, dz = pos.z - p.pos.z;
    const dist = Math.hypot(dx, dz);
    const rx = Math.cos(p.yaw), rz = -Math.sin(p.yaw);
    const pan = dist > 0.1 ? clamp((dx * rx + dz * rz) / dist, -1, 1) * 0.85 : 0;
    return { distance: dist, pan };
  }

  /* ================================================================ */
  /*  COLLISION                                                        */
  /* ================================================================ */

  _blockedCircle(x, z, r) {
    const b = this.map.bounds;
    if (x < b.minX + r || x > b.maxX - r || z < b.minZ + r || z > b.maxZ - r) return true;
    for (const c of this.blocks) {
      if (c.maxY < 0.45) continue;
      const nx = Math.max(c.minX, Math.min(x, c.maxX));
      const nz = Math.max(c.minZ, Math.min(z, c.maxZ));
      const dx = x - nx, dz = z - nz;
      if (dx * dx + dz * dz < r * r) return true;
    }
    return false;
  }

  _supportHeight(x, z, r, feetY) {
    let g = 0;
    const rr = r * 0.6;
    for (const c of this.blocks) {
      if (c.maxY > feetY + 0.45 || c.maxY <= g) continue;
      if (x + rr < c.minX || x - rr > c.maxX || z + rr < c.minZ || z - rr > c.maxZ) continue;
      g = c.maxY;
    }
    return g;
  }

  _resolveCircle(pos, r, feetY = 0, groundStep = false) {
    const b = this.map.bounds;
    const blocks = this.blocks;
    // batas map
    pos.x = clamp(pos.x, b.minX + r + 0.05, b.maxX - r - 0.05);
    pos.z = clamp(pos.z, b.minZ + r + 0.05, b.maxZ - r - 0.05);
    for (let it = 0; it < 2; it++) {
      for (let i = 0; i < blocks.length; i++) {
        const c = blocks[i];
        if (c.maxY <= feetY + (groundStep ? 0.42 : 0.06)) continue;
        const nx = Math.max(c.minX, Math.min(pos.x, c.maxX));
        const nz = Math.max(c.minZ, Math.min(pos.z, c.maxZ));
        let dx = pos.x - nx, dz = pos.z - nz;
        const d2 = dx * dx + dz * dz;
        if (d2 >= r * r) continue;
        if (d2 > 1e-8) {
          const d = Math.sqrt(d2), push = r - d;
          pos.x += (dx / d) * push; pos.z += (dz / d) * push;
        } else {
          // pusat tepat di dalam AABB: dorong ke sisi terdekat
          const dl = pos.x - c.minX, dr = c.maxX - pos.x, db = pos.z - c.minZ, df = c.maxZ - pos.z;
          const m = Math.min(dl, dr, db, df);
          if (m === dl) pos.x = c.minX - r; else if (m === dr) pos.x = c.maxX + r; else if (m === db) pos.z = c.minZ - r; else pos.z = c.maxZ + r;
        }
      }
    }
    pos.x = clamp(pos.x, b.minX + r + 0.05, b.maxX - r - 0.05);
    pos.z = clamp(pos.z, b.minZ + r + 0.05, b.maxZ - r - 0.05);
  }

  _pointBlocked(x, y, z, r) {
    for (const c of this.blocks) {
      if (x < c.minX - r || x > c.maxX + r || z < c.minZ - r || z > c.maxZ + r || y < c.minY - r || y > c.maxY + r) continue;
      return true;
    }
    return false;
  }

  /* ================================================================ */
  /*  LOOP & RENDER                                                    */
  /* ================================================================ */

  _loop(ts) {
    requestAnimationFrame(this._loop);
    const now = typeof ts === 'number' ? ts : performance.now();
    const rawDt = Math.max(0, (now - this._lastTime) / 1000); this._lastTime = now;
    let dt = rawDt; if (!(dt > 0)) dt = 0.016; if (dt > 0.05) dt = 0.05;

    // FPS & resolusi adaptif
    this._fpsFrames++; this._fpsTime += Math.min(rawDt, 1.5);
    if (this._fpsTime >= 0.5) {
      const f = this._fpsFrames / this._fpsTime; this.fps = this.fps ? this.fps * 0.45 + f * 0.55 : f;
      this._fpsFrames = 0; this._fpsTime = 0;
    }
    if ((this.mode === 'playing' || this.mode === 'menu' || this.mode === 'result') && !this.paused) {
      this._perfTimer += Math.min(rawDt, 0.25);
      if (this._perfTimer >= this._perfThreshold) {
        this._perfTimer = 0;
        if (this.fps < 52 && this._resolutionScale > 0.35) {
          const drop = this.fps < 45 ? 0.22 : 0.12;
          this._resolutionScale = Math.max(0.35, this._resolutionScale - drop); this._perfGood = 0; this._perfThreshold = 0.7; this._applyRenderSize();
        } else if (this.fps > 58) {
          this._perfGood++;
          if (this._perfGood >= 4 && this._resolutionScale < 1) { this._resolutionScale = Math.min(1, this._resolutionScale + 0.03); this._applyRenderSize(); this._perfGood = 0; this._perfThreshold = 2.2; }
          else if (this._perfThreshold < 0.85) this._perfThreshold = 1.0;
        } else { this._perfGood = 0; if (this._perfThreshold < 1.0) this._perfThreshold = 1.2; }
        if (this.settings.quality === 'tinggi') {
          if (this.fps < 50) this._postFallback = true;
          else if (this._postFallback && this.fps > 57 && this._perfGood >= 3) this._postFallback = false;
        }
      }
    }

    if (this.mode === 'playing' && !this.paused) {
      this._updatePlaying(dt, now);
    } else if (this.mode === 'menu' || this.mode === 'result') {
      if (this.mapLoaded) { this._updateMenuCamera(dt); this.effects?.update(dt); }
    }
    // Bayangan diperbarui berkala (bukan tiap frame) dan kamera bayangan mengikuti pemain.
    if (this.mapLoaded && this.sun && this.renderer.shadowMap.enabled) {
      this._shadowTimer += Math.min(rawDt, 0.25);
      this._shadowDt += Math.min(rawDt, 0.25);
      const playing = this.mode === 'playing' && !this.paused;
      // 5 Hz pada Sedang, ~8 Hz pada Tinggi; cukup untuk bayangan tentara yang bergerak
      // tanpa membayar render pass bayangan di setiap frame.
      // Di menu medan statis: bayangan hanya diperbarui saat kotor.
      const interval = playing ? (this.settings.quality === 'tinggi' ? 0.18 : 0.28) : 1e9;
      if (this._shadowDirty || this._shadowTimer >= interval) {
        this._shadowTimer = 0; this._shadowDirty = false;
        let fx = this.mapCenter.x, fz = this.mapCenter.z;
        if (playing && this.player && this.player.alive) {
          fx = this.player.pos.x - Math.sin(this.player.yaw) * 13;
          fz = this.player.pos.z - Math.cos(this.player.yaw) * 13;
        }
        if (!this._sunFocusInit) { this._sunFocus.set(fx, 0, fz); this._sunFocusInit = true; }
        else {
          const k = 1 - Math.exp(-7 * Math.max(0.016, this._shadowDt));
          this._sunFocus.x += (fx - this._sunFocus.x) * k;
          this._sunFocus.z += (fz - this._sunFocus.z) * k;
        }
        this._shadowDt = 0;
        // snap ke grid texel bayangan agar tidak bergetar
        const ext = this.sun.shadow.camera.right - this.sun.shadow.camera.left;
        const texel = ext / Math.max(1, this.sun.shadow.mapSize.x);
        const sx = Math.round(this._sunFocus.x / texel) * texel;
        const sz = Math.round(this._sunFocus.z / texel) * texel;
        this._setSunFocus(_v1.set(sx, 0, sz));
        this.renderer.shadowMap.needsUpdate = true;
      }
    }
    // Menu/result: gambar 3D scene ±30 Hz (kamera lambat) untuk mengurangi beban GPU.
    if (this.mode === 'menu' || this.mode === 'result') {
      this._menuRenderAcc += rawDt;
      if (this._menuRenderAcc < 0.042) return;
      this._menuRenderAcc = 0;
    }
    this._render();
  }

  _render() {
    if (!this.scene) return;
    const r = this.renderer;
    r.info.reset();
    this.sky && this.sky.mesh.position.copy(this.camera.position);
    const nowT = performance.now() * 0.001;
    const waterN = getKit().textures.waterNormal;
    if (waterN) waterN.offset.set((nowT * 0.012) % 1, (nowT * 0.008) % 1);
    if (this.practical) {
      const pl = this.player;
      if (pl && pl.alive) {
        const fx = -Math.sin(pl.yaw), fz = -Math.cos(pl.yaw);
        this.practical.position.set(this.camera.position.x + fx * 1.3, this.camera.position.y + 0.1, this.camera.position.z + fz * 1.3);
      } else if (this.mapCenter) {
        this.practical.position.set(this.mapCenter.x, 2.2, this.mapCenter.z);
      }
    }
    const usePost = this.composer && this.settings.quality === 'tinggi' && !this._postFallback;
    if (usePost) {
      const pl = this.player, wq = pl ? WEAPONS[pl.weaponId] : null;
      if (this._postBokeh) this._postBokeh.enabled = this.settings.quality === 'tinggi' && this.mode === 'playing' && !this.paused && !!pl && pl.alive && pl.adsBlend > 0.55 && !!wq?.scope;
      this.composer.render();
    } else {
      r.clear(true, true, true);
      r.render(this.scene, this.camera);
    }
    if (this.mode === 'playing' && !this.paused && this.player?.alive) {
      const W = WEAPONS[this.player.weaponId];
      const scoped = W.scope && this.player.adsBlend > 0.42;
      if (!scoped) {
        this.viewCamera.fov = 54; this.viewCamera.aspect = this.camera.aspect; this.viewCamera.updateProjectionMatrix();
        r.clearDepth();
        r.render(this.viewScene, this.viewCamera);
      }
    }
  }

  /* ================================================================ */
  /*  PENGATURAN LIVE                                                  */
  /* ================================================================ */

  applySettings(next, { qualityChanged = false } = {}) {
    const prevQuality = this.settings.quality;
    Object.assign(this.settings, next);
    const qChanged = qualityChanged || this.settings.quality !== prevQuality;
    this._applyQuality(qChanged);
    this.audio?.setVolume(this.settings.volume);
    if (this.sun) {
      this.sun.castShadow = this.settings.quality !== 'rendah';
      if (this.renderer.shadowMap.enabled) this._shadowDirty = true;
    }
  }

  dispose() {
    cancelAnimationFrame(this._loopId);
    window.removeEventListener('keydown', this._onKeyDown); window.removeEventListener('keyup', this._onKeyUp);
    document.removeEventListener('mousedown', this._onMouseDown); document.removeEventListener('mouseup', this._onMouseUp);
    document.removeEventListener('mousemove', this._onMouseMove); document.removeEventListener('pointerlockchange', this._onPointerLock);
    window.removeEventListener('resize', this._onResize); window.removeEventListener('blur', this._onBlur);
    document.removeEventListener('visibilitychange', this._onVisibility);
    this._teardownWorld();
    this.renderer?.dispose();
  }
}
