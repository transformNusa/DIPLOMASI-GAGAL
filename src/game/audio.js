// audio.js — seluruh suara DIPLOMASI GAGAL disintesis langsung di browser (Web Audio).
// Tidak ada berkas audio eksternal: tembakan, ledakan, langkah, radio, dan ambiens dibuat dari osilator/noise.

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.sfx = null;
    this.ambientGain = null;
    this.shotBus = null;
    this.noiseBuffer = null;
    this.volume = 0.7;
    this.muted = false;
    this.ambientNodes = [];
    this.ambientProfile = 'kampung';
    this.enabled = false;
    this._lastShot = 0;
    this._lastStep = 0;
    this._lastStepBot = 0;
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
      const ctx = this.ctx;
      this.master = ctx.createGain();
      this.master.gain.value = this.muted ? 0 : this.volume;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -12;
      comp.knee.value = 8;
      comp.ratio.value = 4;
      comp.attack.value = 0.008;
      comp.release.value = 0.18;
      const out = ctx.createGain();
      out.gain.value = 1.35;
      this.master.connect(comp);
      comp.connect(out);
      out.connect(ctx.destination);
      this.sfx = ctx.createGain();
      this.sfx.gain.value = 1.05;
      // EQ: angkat bass dan potong sedikit treble supaya tidak cempreng
      const lowShelf = ctx.createBiquadFilter();
      lowShelf.type = 'lowshelf'; lowShelf.frequency.value = 170; lowShelf.gain.value = 5.5;
      const highShelf = ctx.createBiquadFilter();
      highShelf.type = 'highshelf'; highShelf.frequency.value = 4200; highShelf.gain.value = -3.5;
      this.sfx.connect(lowShelf); lowShelf.connect(highShelf); highShelf.connect(this.master);
      // bus tembakan dengan saturasi ringan supaya dentumnya padat dan menggelegar
      this.shotBus = ctx.createGain();
      this.shotBus.gain.value = 1.25;
      const shaper = ctx.createWaveShaper();
      const curve = new Float32Array(1024);
      for (let i = 0; i < curve.length; i++) { const x = (i / (curve.length - 1)) * 2 - 1; curve[i] = Math.tanh(x * 3.2); }
      shaper.curve = curve; shaper.oversample = '2x';
      this.shotBus.connect(shaper); shaper.connect(this.sfx);
      // gema pendek low-pass agar tembakan punya ekor "duar" yang menggelegar
      const echoDelay = ctx.createDelay(0.5); echoDelay.delayTime.value = 0.085;
      const echoLp = ctx.createBiquadFilter(); echoLp.type = 'lowpass'; echoLp.frequency.value = 650; echoLp.Q.value = 0.4;
      const echoFb = ctx.createGain(); echoFb.gain.value = 0.24;
      const echoOut = ctx.createGain(); echoOut.gain.value = 0.32;
      shaper.connect(echoDelay); echoDelay.connect(echoLp); echoLp.connect(echoFb); echoFb.connect(echoDelay);
      echoLp.connect(echoOut); echoOut.connect(this.sfx);
      this.ambientGain = ctx.createGain();
      this.ambientGain.gain.value = 0;
      this.ambientGain.connect(this.master);
      this.noiseBuffer = this._makeNoise(2.4);
      this.enabled = true;
      this.setAmbient(this.ambientProfile);
    } catch {
      this.enabled = false;
    }
  }

  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.master) this.master.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.03);
  }

  setMuted(m) {
    this.muted = !!m;
    if (this.master) this.master.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.03);
  }

  _makeNoise(seconds) {
    const ctx = this.ctx;
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      d[i] = white * 0.9 + last * 1.2;
    }
    return buf;
  }

  _noise(duration, { type = 'bandpass', freq = 1200, q = 0.7, gain = 0.4, attack = 0.002, decay = null, when = 0, pan = 0, dest = null } = {}) {
    if (!this.enabled || !this.ctx) return;
    const ctx = this.ctx;
    const t = ctx.currentTime + when;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    src.playbackRate.value = 0.85 + Math.random() * 0.3;
    const flt = ctx.createBiquadFilter();
    flt.type = type; flt.frequency.value = freq; flt.Q.value = q;
    const g = ctx.createGain();
    const dur = duration;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const panner = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    src.connect(flt); flt.connect(g);
    if (panner) { panner.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(panner); panner.connect(dest || this.sfx); }
    else g.connect(dest || this.sfx);
    src.start(t, Math.random() * 1.2);
    src.stop(t + dur + 0.05);
  }

  _tone(freq, duration, { type = 'sine', gain = 0.25, slideTo = null, when = 0, attack = 0.004, pan = 0, dest = null } = {}) {
    if (!this.enabled || !this.ctx) return;
    const ctx = this.ctx;
    const t = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + duration);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    let out = g;
    if (ctx.createStereoPanner) {
      const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(p); out = p;
    }
    osc.connect(g); out.connect(dest || this.sfx);
    osc.start(t); osc.stop(t + duration + 0.04);
  }

  /* --------------------------- ambiens --------------------------- */
  setAmbient(profile = 'kampung') {
    this.ambientProfile = profile;
    if (!this.enabled || !this.ctx) return;
    if (this._ambientTimer) { clearTimeout(this._ambientTimer); this._ambientTimer = null; }
    for (const n of this.ambientNodes) { try { n.stop?.(); n.disconnect?.(); } catch { /* sudah berhenti */ } }
    this.ambientNodes = [];
    // tanpa loop ambiens: dengung noise/osilator rendah dihilangkan total
    this.ambientGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
  }

  _scheduleAmbientEvent() {
    if (this._ambientTimer) clearTimeout(this._ambientTimer);
    const delay = 5000 + Math.random() * 9000;
    this._ambientTimer = setTimeout(() => {
      if (!this.enabled) return;
      this._ambientEvent();
      this._scheduleAmbientEvent();
    }, delay);
  }

  _ambientEvent() {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const profile = this.ambientProfile;
    const pan = Math.random() * 1.4 - 0.7;
    if (profile === 'sawah' || profile === 'kampung') {
      const f = 1800 + Math.random() * 900;
      this._tone(f, 0.12, { gain: 0.035, slideTo: f * 1.25, pan, dest: this.ambientGain });
      this._tone(f * 1.25, 0.14, { gain: 0.028, slideTo: f * 0.95, when: 0.14, pan, dest: this.ambientGain });
    } else if (profile === 'stasiun') {
      this._tone(72, 1.8, { type: 'sawtooth', gain: 0.028, slideTo: 64, pan, dest: this.ambientGain });
    } else if (profile === 'pasar') {
      this._tone(330 + Math.random() * 70, 0.28, { type: 'triangle', gain: 0.025, pan, dest: this.ambientGain });
    } else if (profile === 'perkotaan') {
      this._tone(220, 0.6, { type: 'square', gain: 0.018, pan, dest: this.ambientGain });
      this._tone(277, 0.6, { type: 'square', gain: 0.014, when: 0.12, pan, dest: this.ambientGain });
    } else {
      this._noise(1.4, { freq: 180, q: 2, gain: 0.035, pan, dest: this.ambientGain });
    }
  }

  /* --------------------------- senjata --------------------------- */
  shot(weaponId, { isBot = false, distance = 0, pan = 0 } = {}) {
    if (!this.enabled) return;
    const now = performance.now();
    if (!isBot && now - this._lastShot < 22) return;
    this._lastShot = now;
    const P = {
      ss2: { gain: 1.0, pitch: 1.0, bodyFreq: 560, bodyDur: 0.16, boomFreq: 620, boomDur: 0.32, sub: 95, subDur: 0.26, crack: 0.14, tailFreq: 420, tailDur: 0.45 },
      pm2: { gain: 0.92, pitch: 1.2, bodyFreq: 720, bodyDur: 0.11, boomFreq: 760, boomDur: 0.22, sub: 112, subDur: 0.18, crack: 0.14, tailFreq: 500, tailDur: 0.36 },
      spr2: { gain: 1.18, pitch: 0.85, bodyFreq: 440, bodyDur: 0.22, boomFreq: 480, boomDur: 0.5, sub: 78, subDur: 0.42, crack: 0.16, tailFreq: 320, tailDur: 0.62 },
      mag4: { gain: 1.28, pitch: 0.65, bodyFreq: 340, bodyDur: 0.28, boomFreq: 380, boomDur: 0.62, sub: 58, subDur: 0.5, crack: 0.09, tailFreq: 240, tailDur: 0.7 },
      g2: { gain: 0.86, pitch: 1.22, bodyFreq: 640, bodyDur: 0.1, boomFreq: 700, boomDur: 0.2, sub: 105, subDur: 0.16, crack: 0.14, tailFreq: 520, tailDur: 0.32 },
    }[weaponId] || { gain: 0.95, pitch: 1, bodyFreq: 560, bodyDur: 0.15, boomFreq: 600, boomDur: 0.3, sub: 95, subDur: 0.24, crack: 0.14, tailFreq: 420, tailDur: 0.42 };
    const loud = P.gain * (isBot ? 0.7 : 1.02) * this._distanceGain(distance, 65);
    if (loud < 0.003) return;
    const pitch = P.pitch * (isBot ? 0.92 : 1);
    const out = this.shotBus || this.sfx;
    // ekor gemuruh rendah (paling dominan)
    this._noise(P.boomDur, { type: 'lowpass', freq: P.boomFreq * pitch, q: 0.75, gain: 1.15 * loud, pan, attack: 0.001, dest: out });
    // dorongan low-mid untuk speaker kecil
    this._noise(P.boomDur * 0.72, { type: 'lowpass', freq: 220 * pitch, q: 0.6, gain: 0.62 * loud, pan, attack: 0.0012, dest: out });
    // badan tengah agar terdengar tebal, bukan cempreng
    this._noise(P.bodyDur, { type: 'bandpass', freq: P.bodyFreq * pitch, q: 0.7, gain: 0.85 * loud, pan, attack: 0.0007, dest: out });
    // pecahan ujung laras secukupnya saja
    this._noise(0.055, { type: 'highpass', freq: 2600 * pitch, q: 0.6, gain: P.crack * loud, pan, attack: 0.0004, dest: out });
    // dentum kaliber
    this._tone(P.sub * pitch, P.subDur, { type: 'sine', gain: 1.05 * loud, slideTo: 30, pan, attack: 0.0008, dest: out });
    this._tone(P.bodyFreq * 0.5 * pitch, P.bodyDur * 1.25, { type: 'triangle', gain: 0.62 * loud, slideTo: 55, pan, when: 0.003, attack: 0.0012, dest: out });
    // sisa gas dan pantulan sekitar
    this._noise(P.tailDur, { type: 'lowpass', freq: P.tailFreq, q: 0.6, gain: 0.34 * loud, pan, attack: 0.01, when: 0.012, dest: out });
    if (!isBot && distance < 30) this._noise(P.tailDur * 1.1, { type: 'bandpass', freq: P.tailFreq * 1.4, q: 0.5, gain: 0.16 * loud, pan, when: 0.06, attack: 0.035, dest: out });
  }

  dryFire() {
    this._tone(1800, 0.028, { type: 'square', gain: 0.06 });
    this._noise(0.03, { type: 'highpass', freq: 2400, gain: 0.06 });
  }

  switchWeapon() {
    this._noise(0.11, { type: 'bandpass', freq: 680, q: 1.1, gain: 0.12 });
    this._tone(220, 0.08, { type: 'triangle', gain: 0.08, slideTo: 140, when: 0.055 });
  }

  reload(stage = 0) {
    if (stage === 0) {
      // lepas magasin
      this._noise(0.07, { type: 'bandpass', freq: 620, q: 2.2, gain: 0.18 });
      this._tone(170, 0.09, { type: 'triangle', gain: 0.13, slideTo: 85, when: 0.045 });
    } else if (stage === 1) {
      // tarik magasin keluar
      this._noise(0.12, { type: 'lowpass', freq: 900, q: 0.9, gain: 0.18, attack: 0.01 });
      this._tone(320, 0.08, { type: 'triangle', gain: 0.09, slideTo: 180 });
    } else if (stage === 2) {
      // magasin masuk ke slot
      this._noise(0.09, { type: 'lowpass', freq: 600, q: 0.8, gain: 0.32 });
      this._noise(0.05, { type: 'bandpass', freq: 1250, q: 2.2, gain: 0.14, when: 0.035 });
      this._tone(145, 0.09, { type: 'triangle', gain: 0.17, slideTo: 75, when: 0.01 });
    } else if (stage === 3) {
      // tarik dan lepas bolt
      this._noise(0.08, { type: 'bandpass', freq: 880, q: 1.7, gain: 0.23 });
      this._noise(0.08, { type: 'bandpass', freq: 680, q: 1.9, gain: 0.26, when: 0.13 });
      this._tone(320, 0.05, { type: 'square', gain: 0.075, when: 0.13 });
    } else {
      this._tone(480, 0.03, { type: 'square', gain: 0.05 });
      this._noise(0.045, { type: 'bandpass', freq: 1400, q: 1, gain: 0.09, when: 0.02 });
    }
  }

  melee(hit = false) {
    // ayunan pisau
    this._noise(0.17, { type: 'bandpass', freq: 650, q: 0.9, gain: 0.2, attack: 0.018 });
    this._tone(260, 0.1, { type: 'triangle', gain: 0.08, slideTo: 130 });
    if (hit) {
      this._noise(0.13, { type: 'lowpass', freq: 520, q: 0.8, gain: 0.5, when: 0.05 });
      this._tone(125, 0.13, { type: 'sine', gain: 0.36, slideTo: 48, when: 0.05 });
      this._noise(0.07, { type: 'highpass', freq: 1900, q: 1, gain: 0.16, when: 0.05 });
    }
  }

  hitmarker(kind = 'hit') {
    if (kind === 'kill') {
      this._tone(1320, 0.045, { type: 'triangle', gain: 0.12 });
      this._tone(1760, 0.07, { type: 'triangle', gain: 0.1, when: 0.045 });
    } else if (kind === 'head') {
      this._tone(1500, 0.04, { type: 'triangle', gain: 0.11 });
      this._tone(2100, 0.05, { type: 'sine', gain: 0.08, when: 0.03 });
    } else {
      this._tone(780, 0.032, { type: 'triangle', gain: 0.09 });
    }
  }

  explode({ distance = 0, pan = 0 } = {}) {
    if (!this.enabled) return;
    const g = this._distanceGain(distance, 45);
    this._noise(1.0, { type: 'lowpass', freq: 1600, q: 0.6, gain: 0.7 * g, pan, attack: 0.002 });
    this._noise(0.45, { type: 'bandpass', freq: 380, q: 0.5, gain: 0.55 * g, pan });
    this._tone(72, 0.8, { type: 'sine', gain: 0.65 * g, slideTo: 24, pan });
    this._tone(44, 0.55, { type: 'triangle', gain: 0.35 * g, slideTo: 22, pan });
    // puing berjatuhan
    for (let i = 0; i < 5; i++) {
      this._noise(0.09, { type: 'bandpass', freq: 900 + Math.random() * 1600, q: 1.5, gain: 0.08 * g, when: 0.35 + i * 0.13 + Math.random() * 0.08, pan });
    }
  }

  footstep({ isBot = false, sprint = false, crouch = false, distance = 0, pan = 0, surface = 'dirt', landing = false } = {}) {
    if (!this.enabled) return;
    const now = performance.now();
    if (isBot) {
      if (now - this._lastStepBot < 90) return;
      this._lastStepBot = now;
    } else {
      if (now - this._lastStep < 110) return;
      this._lastStep = now;
    }
    const gain = (isBot ? 0.4 : 0.52) * (sprint ? 1.3 : crouch ? 0.5 : 1) * (landing ? 1.5 : 1) * this._distanceGain(distance, 38);
    if (gain < 0.004) return;
    const hard = surface === 'concrete' || surface === 'asphalt' || surface === 'gravel';
    const jitter = 0.85 + Math.random() * 0.3;
    // hentakan bawah (terasa di dada)
    this._noise(0.16, { type: 'lowpass', freq: (hard ? 280 : 210) * jitter, q: 0.75, gain: gain * 1.05, pan, attack: 0.001 });
    this._tone((hard ? 90 : 68) * jitter, 0.11, { type: 'triangle', gain: gain * 0.95, slideTo: 40, pan, attack: 0.0015 });
    // gesekan telapak
    this._noise(0.09, { type: 'bandpass', freq: (hard ? 620 : 380) * jitter, q: 0.85, gain: gain * 0.5, pan, attack: 0.0015 });
    // butiran kerikil / debu tipis
    this._noise(0.05, { type: 'highpass', freq: hard ? 1800 : 1200, q: 0.8, gain: gain * 0.1, pan, when: 0.008, attack: 0.001 });
  }

  throwGrenade() {
    this._noise(0.16, { type: 'bandpass', freq: 520, q: 1.2, gain: 0.1 });
    this._tone(280, 0.1, { type: 'sine', gain: 0.06, slideTo: 520 });
  }

  pinPull() {
    this._tone(1900, 0.05, { type: 'square', gain: 0.055 });
    this._tone(2400, 0.045, { type: 'square', gain: 0.045, when: 0.05 });
  }

  damage() {
    this._tone(84, 0.16, { type: 'sine', gain: 0.16, slideTo: 48 });
    this._noise(0.08, { type: 'lowpass', freq: 380, q: 0.8, gain: 0.14 });
  }

  heartbeat() {
    this._tone(62, 0.1, { type: 'sine', gain: 0.12, slideTo: 40 });
    this._tone(56, 0.1, { type: 'sine', gain: 0.09, slideTo: 36, when: 0.17 });
  }

  uiClick(kind = 'tap') {
    if (!this.enabled) return;
    if (kind === 'confirm') {
      this._tone(440, 0.06, { type: 'square', gain: 0.045 });
      this._tone(660, 0.09, { type: 'square', gain: 0.04, when: 0.06 });
    } else {
      this._tone(320, 0.035, { type: 'square', gain: 0.03 });
    }
  }

  radio() {
    this._noise(0.6, { type: 'bandpass', freq: 1900, q: 3.5, gain: 0.025 });
    this._tone(1900, 0.05, { type: 'square', gain: 0.02 });
    this._noise(0.4, { type: 'bandpass', freq: 2100, q: 3.5, gain: 0.018, when: 0.9 });
  }

  victory() {
    this._tone(220, 0.22, { type: 'sawtooth', gain: 0.09 });
    this._tone(330, 0.22, { type: 'sawtooth', gain: 0.08, when: 0.2 });
    this._tone(440, 0.5, { type: 'sawtooth', gain: 0.1, when: 0.4 });
  }

  defeat() {
    this._tone(220, 0.35, { type: 'triangle', gain: 0.1, slideTo: 146 });
    this._tone(146, 0.6, { type: 'triangle', gain: 0.1, slideTo: 72, when: 0.36 });
  }

  bombBeep(fast = false) {
    this._tone(fast ? 1320 : 880, fast ? 0.065 : 0.085, { type: 'square', gain: fast ? 0.11 : 0.085 });
    if (fast) this._tone(1320, 0.05, { type: 'square', gain: 0.07, when: 0.11 });
  }

  bombPlanted() {
    this._tone(420, 0.18, { type: 'square', gain: 0.075 });
    this._tone(560, 0.22, { type: 'square', gain: 0.07, when: 0.16 });
    this._noise(0.28, { type: 'bandpass', freq: 1500, q: 2.4, gain: 0.035 });
  }

  bombDefused() {
    this._tone(660, 0.12, { type: 'square', gain: 0.07 });
    this._tone(880, 0.12, { type: 'square', gain: 0.07, when: 0.11 });
    this._tone(1180, 0.26, { type: 'square', gain: 0.075, when: 0.22 });
  }

  _distanceGain(distance, max) {
    if (!distance) return 1;
    return Math.pow(Math.max(0, 1 - distance / max), 1.7);
  }
}
