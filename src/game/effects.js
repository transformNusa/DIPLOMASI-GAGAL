// effects.js — partikel, jejak peluru, kilat moncong, ledakan, bekas tembakan.
// Semua efek memakai buffer tetap (pool) agar tidak memicu GC saat menembak.
import * as THREE from 'three';
import { makeSoftParticleTexture } from '../world/textures.js';
import { getFlashTexture } from './models.js';

const PARTICLE_VERT = /* glsl */`
  attribute float aSize;
  attribute float aAlpha;
  attribute vec3 aColor;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = clamp(aSize * (360.0 / max(0.2, -mv.z)), 1.0, 220.0);
    gl_Position = projectionMatrix * mv;
    vColor = aColor;
    vAlpha = aAlpha;
  }`;

const PARTICLE_FRAG = /* glsl */`
  uniform sampler2D uMap;
  uniform float uAdditive;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec4 t = texture2D(uMap, gl_PointCoord);
    if (t.a < 0.012) discard;
    gl_FragColor = vec4(vColor, t.a * vAlpha);
  }`;

class ParticlePool {
  constructor(scene, capacity, additive) {
    this.capacity = capacity;
    this.items = [];
    const geo = new THREE.BufferGeometry();
    this.positions = new Float32Array(capacity * 3);
    this.colors = new Float32Array(capacity * 3);
    this.sizes = new Float32Array(capacity);
    this.alphas = new Float32Array(capacity);
    geo.setAttribute('position', new THREE.BufferAttribute(this.positions, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aColor', new THREE.BufferAttribute(this.colors, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aSize', new THREE.BufferAttribute(this.sizes, 1).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(this.alphas, 1).setUsage(THREE.DynamicDrawUsage));
    geo.setDrawRange(0, 0);
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    const mat = new THREE.ShaderMaterial({
      uniforms: { uMap: { value: makeSoftParticleTexture(additive ? 'rgba(255,255,255,1)' : 'rgba(255,255,255,0.95)', additive ? 'rgba(255,255,255,0)' : 'rgba(255,255,255,0)') }, uAdditive: { value: additive ? 1 : 0 } },
      vertexShader: PARTICLE_VERT, fragmentShader: PARTICLE_FRAG,
      transparent: true, depthWrite: false, depthTest: true, toneMapped: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    this.points = new THREE.Points(geo, mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = 4;
    this.geo = geo;
    scene.add(this.points);
  }
  spawn(p) {
    if (this.items.length >= this.capacity) this.items.shift();
    this.items.push(p);
  }
  update(dt) {
    const items = this.items;
    for (let i = items.length - 1; i >= 0; i--) {
      const p = items[i];
      p.life -= dt;
      if (p.life <= 0) { items.splice(i, 1); continue; }
      p.vel.y -= p.gravity * dt;
      const drag = Math.max(0, 1 - p.drag * dt);
      p.vel.x *= drag; p.vel.y *= drag; p.vel.z *= drag;
      p.pos.addScaledVector(p.vel, dt);
      if (p.floor !== undefined && p.pos.y < p.floor) { p.pos.y = p.floor; p.vel.y *= -0.28; p.vel.x *= 0.6; p.vel.z *= 0.6; }
    }
    const n = items.length;
    for (let i = 0; i < n; i++) {
      const p = items[i];
      const t = p.life / p.maxLife;
      this.positions[i * 3] = p.pos.x; this.positions[i * 3 + 1] = p.pos.y; this.positions[i * 3 + 2] = p.pos.z;
      this.colors[i * 3] = p.color.r; this.colors[i * 3 + 1] = p.color.g; this.colors[i * 3 + 2] = p.color.b;
      let s = p.size;
      if (p.grow) s *= 1 + (1 - t) * p.grow;
      this.sizes[i] = s;
      this.alphas[i] = Math.pow(Math.max(0, t), p.fade ?? 0.8) * (p.alpha ?? 1);
    }
    this.geo.setDrawRange(0, n);
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.aColor.needsUpdate = true;
    this.geo.attributes.aSize.needsUpdate = true;
    this.geo.attributes.aAlpha.needsUpdate = true;
  }
  clear() { this.items.length = 0; this.geo.setDrawRange(0, 0); }
}

export class Effects {
  constructor(scene) {
    this.scene = scene;
    this.add = new ParticlePool(scene, 520, true);
    this.norm = new ParticlePool(scene, 460, false);

    // tracer pool
    this.maxTracers = 48;
    this.tracers = [];
    const tg = new THREE.BufferGeometry();
    this.tPos = new Float32Array(this.maxTracers * 2 * 3);
    this.tCol = new Float32Array(this.maxTracers * 2 * 3);
    tg.setAttribute('position', new THREE.BufferAttribute(this.tPos, 3).setUsage(THREE.DynamicDrawUsage));
    tg.setAttribute('color', new THREE.BufferAttribute(this.tCol, 3).setUsage(THREE.DynamicDrawUsage));
    tg.setDrawRange(0, 0);
    tg.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    const tm = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    this.tracerMesh = new THREE.LineSegments(tg, tm);
    this.tracerMesh.frustumCulled = false;
    this.tracerMesh.renderOrder = 3;
    scene.add(this.tracerMesh);
    this.tracerGeo = tg;

    // decals
    this.decalGeo = new THREE.CircleGeometry(0.055, 7);
    this.decalMat = new THREE.MeshBasicMaterial({ color: 0x0e0d0b, transparent: true, opacity: 0.72, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, toneMapped: false });
    this.decals = [];
    this.maxDecals = 48;
    this.decalMesh = new THREE.InstancedMesh(this.decalGeo, this.decalMat, this.maxDecals);
    this.decalMesh.count = 0;
    this.decalMesh.frustumCulled = false;
    this.decalMesh.renderOrder = 1;
    this.decalMesh.name = 'bulletDecals';
    scene.add(this.decalMesh);

    // transients (sprite kilat, asap tebal)
    this.transients = [];
    this._tmpColor = new THREE.Color();
    this._zAxis = new THREE.Vector3(0, 0, 1);
    this._n = new THREE.Vector3();
    this._q = new THREE.Quaternion();
    this.time = 0;
    this.emitters = [];
  }

  addSmokeEmitter(pos, opts = {}) {
    this.emitters.push({
      x: pos.x, y: pos.y, z: pos.z,
      rate: opts.rate ?? 1.6, life: opts.life ?? 5.5, size: opts.size ?? 1.9, grow: opts.grow ?? 2.3,
      color: opts.color ?? 0x4a4540, windX: opts.windX ?? 0.65, windZ: opts.windZ ?? 0.35, acc: Math.random(),
      alpha: opts.alpha ?? 0.32,
    });
  }

  tracer(from, to, color = 0xffd28a, life = 0.065, width = 1) {
    if (this.tracers.length >= this.maxTracers) this.tracers.shift();
    const c = new THREE.Color(color);
    this.tracers.push({ ax: from.x, ay: from.y, az: from.z, bx: to.x, by: to.y, bz: to.z, r: c.r, g: c.g, b: c.b, life, maxLife: life });
  }

  _spark(pos, vel, color, size, life, gravity = 9, drag = 0.5, alpha = 1, additive = true) {
    const pool = additive ? this.add : this.norm;
    pool.spawn({ pos: pos.clone(), vel, color: new THREE.Color(color), size, life, maxLife: life, gravity, drag, alpha, floor: 0.03, fade: 1.0, grow: 0 });
  }

  _smoke(pos, vel, color, size, life, alpha = 0.55, grow = 1.4, gravity = -0.15, drag = 0.7) {
    this.norm.spawn({ pos: pos.clone(), vel, color: new THREE.Color(color), size, life, maxLife: life, gravity, drag, alpha, floor: 0.05, fade: 1.15, grow });
  }

  muzzleFlash(pos, dir, { world = true } = {}) {
    // percikan pendek di moncong dunia
    const p = pos.clone();
    for (let i = 0; i < 2; i++) {
      const v = dir.clone().multiplyScalar(2 + Math.random() * 2.5);
      v.x += (Math.random() - 0.5) * 0.8; v.y += Math.random() * 0.5; v.z += (Math.random() - 0.5) * 0.8;
      this._spark(p, v, 0xffb65c, 0.085, 0.06 + Math.random() * 0.03, 1, 2.5, 0.9, true);
    }
  }

  impact(point, normal, type = 'world', blood = true) {
    const n = this._n.copy(normal).normalize();
    const p = point.clone();
    if (type === 'world') {
      // debu & serpihan
      const dustColor = 0xb8a887;
      for (let i = 0; i < 4; i++) {
        const v = n.clone().multiplyScalar(0.6 + Math.random() * 1.6);
        v.x += (Math.random() - 0.5) * 1.2; v.y += Math.random() * 0.8; v.z += (Math.random() - 0.5) * 1.2;
        this._smoke(p.clone().addScaledVector(n, 0.04), v, dustColor, 0.1 + Math.random() * 0.1, 0.38 + Math.random() * 0.25, 0.34, 2.2, 0.25, 1.5);
      }
      for (let i = 0; i < 5; i++) {
        const v = n.clone().multiplyScalar(1.5 + Math.random() * 4);
        v.x += (Math.random() - 0.5) * 3; v.y += (Math.random() - 0.2) * 2.6; v.z += (Math.random() - 0.5) * 3;
        this._spark(p, v, i % 2 ? 0xffc06a : 0xffe2a8, 0.045, 0.18 + Math.random() * 0.25, 11, 0.6, 1, true);
      }
      this._addDecal(p, n);
    } else if (type === 'bot' && blood) {
      for (let i = 0; i < 5; i++) {
        const v = n.clone().multiplyScalar(0.5 + Math.random() * 2.2);
        v.x += (Math.random() - 0.5) * 1.8; v.y += Math.random() * 1.2; v.z += (Math.random() - 0.5) * 1.8;
        this._smoke(p.clone().addScaledVector(n, 0.04), v, i % 2 ? 0x8a1712 : 0x5e120f, 0.11 + Math.random() * 0.11, 0.3 + Math.random() * 0.22, 0.7, 1.4, 5.0, 1.2);
      }
      for (let i = 0; i < 2; i++) {
        const v = n.clone().multiplyScalar(0.8 + Math.random()).add(new THREE.Vector3((Math.random() - 0.5) * 1.5, Math.random(), (Math.random() - 0.5) * 1.5));
        this._spark(p, v, 0xb7261c, 0.04, 0.22, 9, 0.5, 0.9, false);
      }
    } else if (type === 'bot') {
      for (let i = 0; i < 3; i++) {
        const v = n.clone().multiplyScalar(1.2 + Math.random() * 2);
        v.y += Math.random();
        this._spark(p, v, 0xffd28a, 0.04, 0.14, 5, 0.8, 0.9, true);
      }
    }
  }

  _addDecal(point, normal) {
    // semua bekas tembakan digambar sebagai satu InstancedMesh (1 draw call)
    this._q.setFromUnitVectors(this._zAxis, normal);
    this._q.multiply(new THREE.Quaternion().setFromAxisAngle(this._zAxis, Math.random() * Math.PI * 2));
    const s = 0.8 + Math.random() * 0.75;
    const p = point.clone().addScaledVector(normal, 0.012);
    const matrix = new THREE.Matrix4().compose(p, this._q.clone(), new THREE.Vector3(s, s, s));
    this.decals.push({ matrix, life: 26 });
    if (this.decals.length > this.maxDecals) this.decals.shift();
    this._syncDecals();
  }

  _syncDecals() {
    const n = Math.min(this.decals.length, this.maxDecals);
    for (let i = 0; i < n; i++) this.decalMesh.setMatrixAt(i, this.decals[i].matrix);
    this.decalMesh.count = n;
    this.decalMesh.instanceMatrix.needsUpdate = true;
  }

  explosion(pos, { radius = 6.5, blood = true } = {}) {
    const p = pos.clone();
    // kilat
    const fm = new THREE.SpriteMaterial({ map: getFlashTexture(), color: 0xffd6a0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: true, toneMapped: false, opacity: 1 });
    const flash = new THREE.Sprite(fm);
    flash.position.copy(p); flash.position.y += 0.35; flash.scale.setScalar(2.2);
    flash.renderOrder = 8;
    this.scene.add(flash);
    this.transients.push({ obj: flash, life: 0.22, maxLife: 0.22, mode: 'flash', baseScale: 3.2 });

    // bola api
    for (let i = 0; i < 16; i++) {
      const a = Math.random() * Math.PI * 2, el = Math.random() * Math.PI * 0.5;
      const v = new THREE.Vector3(Math.cos(a) * Math.cos(el), Math.sin(el) * 0.9 + 0.2, Math.sin(a) * Math.cos(el)).multiplyScalar(2.5 + Math.random() * 4.5);
      this._spark(p.clone().add(new THREE.Vector3(0, 0.25, 0)), v, i % 3 ? 0xffa63d : 0xffe1a0, 0.34 + Math.random() * 0.4, 0.24 + Math.random() * 0.2, 3, 2.0, 0.9, true);
    }
    // asap
    for (let i = 0; i < 26; i++) {
      const a = Math.random() * Math.PI * 2, rr = Math.random() * radius * 0.45;
      const v = new THREE.Vector3(Math.cos(a) * (0.8 + Math.random() * 2.2), 1.0 + Math.random() * 2.8, Math.sin(a) * (0.8 + Math.random() * 2.2));
      const col = i % 4 === 0 ? 0x8a8172 : 0x3b3936;
      this._smoke(p.clone().add(new THREE.Vector3(Math.cos(a) * rr, 0.2 + Math.random() * 0.6, Math.sin(a) * rr)), v, col, 0.8 + Math.random() * 0.9, 1.4 + Math.random() * 1.6, 0.55, 1.9, -0.2, 0.9);
    }
    // serpihan tanah / logam
    for (let i = 0; i < 27; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = new THREE.Vector3(Math.cos(a) * (3 + Math.random() * 8), 2.5 + Math.random() * 7, Math.sin(a) * (3 + Math.random() * 8));
      this._spark(p.clone().add(new THREE.Vector3(0, 0.15, 0)), v, i % 2 ? 0xffc56b : 0x675b48, 0.06, 0.7 + Math.random() * 0.7, 14, 0.25, 1, i % 2 === 0);
    }
    // bekas bakar di lantai
    const scorch = new THREE.Mesh(new THREE.CircleGeometry(1.5, 18), new THREE.MeshBasicMaterial({ color: 0x0e0c0a, transparent: true, opacity: 0.48, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, toneMapped: false }));
    scorch.rotation.x = -Math.PI / 2;
    scorch.position.set(p.x, 0.028, p.z);
    this.scene.add(scorch);
    this.transients.push({ obj: scorch, life: 20, maxLife: 20, mode: 'scorch' });
  }

  update(dt) {
    this.time += dt;
    // cerobong / sumber asap ambien
    for (const em of this.emitters) {
      em.acc += dt * em.rate;
      while (em.acc >= 1) {
        em.acc -= 1;
        const p = new THREE.Vector3(em.x + (Math.random() - 0.5) * 0.35, em.y + Math.random() * 0.3, em.z + (Math.random() - 0.5) * 0.35);
        const v = new THREE.Vector3(em.windX * (0.6 + Math.random() * 0.7), 0.75 + Math.random() * 0.55, em.windZ * (0.6 + Math.random() * 0.7));
        const c = new THREE.Color(em.color).multiplyScalar(0.78 + Math.random() * 0.36);
        this.norm.spawn({ pos: p, vel: v, color: c, size: em.size * (0.75 + Math.random() * 0.5), life: em.life * (0.8 + Math.random() * 0.4), maxLife: em.life, gravity: -0.12, drag: 0.16, alpha: em.alpha, fade: 1.25, grow: em.grow });
      }
    }
    this.add.update(dt);
    this.norm.update(dt);
    // tracer
    let ti = 0;
    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const t = this.tracers[i];
      t.life -= dt;
      if (t.life <= 0) { this.tracers.splice(i, 1); continue; }
    }
    const max = this.maxTracers;
    for (let i = 0; i < this.tracers.length && ti < max; i++, ti++) {
      const t = this.tracers[i];
      const a = Math.max(0, t.life / t.maxLife);
      // sedikit memudar di ujung belakang lintasan
      const o = ti * 6;
      this.tPos[o] = t.ax; this.tPos[o + 1] = t.ay; this.tPos[o + 2] = t.az;
      this.tPos[o + 3] = t.bx; this.tPos[o + 4] = t.by; this.tPos[o + 5] = t.bz;
      const f = Math.pow(a, 0.7);
      this.tCol[o] = t.r * f * 0.5; this.tCol[o + 1] = t.g * f * 0.5; this.tCol[o + 2] = t.b * f * 0.5;
      this.tCol[o + 3] = t.r * f; this.tCol[o + 4] = t.g * f; this.tCol[o + 5] = t.b * f;
    }
    this.tracerGeo.setDrawRange(0, ti * 2);
    this.tracerGeo.attributes.position.needsUpdate = true;
    this.tracerGeo.attributes.color.needsUpdate = true;

    // decals
    let decalsChanged = false;
    for (let i = this.decals.length - 1; i >= 0; i--) {
      const d = this.decals[i];
      d.life -= dt;
      if (d.life <= 0) { this.decals.splice(i, 1); decalsChanged = true; }
    }
    if (decalsChanged) this._syncDecals();
    // transients
    for (let i = this.transients.length - 1; i >= 0; i--) {
      const t = this.transients[i];
      t.life -= dt;
      if (t.mode === 'flash') {
        const k = Math.max(0, t.life / t.maxLife);
        t.obj.material.opacity = k;
        t.obj.scale.setScalar(t.baseScale * (1.15 - k * 0.6));
        if (t.life <= 0) { this.scene.remove(t.obj); t.obj.material.dispose(); this.transients.splice(i, 1); }
      } else if (t.mode === 'scorch') {
        if (t.life < 3) {
          t.obj.material.opacity = Math.max(0, t.life / 3) * 0.48;
          if (t.life <= 0) { this.scene.remove(t.obj); t.obj.material.dispose(); t.obj.geometry.dispose(); this.transients.splice(i, 1); }
        }
      }
    }
  }

  clear() {
    this.add.clear(); this.norm.clear(); this.tracers.length = 0;
    this.decals.length = 0;
    this._syncDecals();
    for (const t of this.transients) {
      this.scene.remove(t.obj);
      if (t.mode === 'flash') t.obj.material.dispose();
    }
    this.transients.length = 0;
    this.tracerGeo.setDrawRange(0, 0);
  }

  dispose() {
    this.clear();
    this.add.points.geometry.dispose(); this.add.points.material.dispose(); this.scene.remove(this.add.points);
    this.norm.points.geometry.dispose(); this.norm.points.material.dispose(); this.scene.remove(this.norm.points);
    this.tracerGeo.dispose(); this.tracerMesh.material.dispose(); this.scene.remove(this.tracerMesh);
    this.scene.remove(this.decalMesh);
    this.decalMesh.dispose();
    this.decalGeo.dispose(); this.decalMat.dispose();
  }
}
