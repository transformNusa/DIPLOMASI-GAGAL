// Halaman preview map untuk pengembangan/QA: /preview.html?map=kampung&cam=x,y,z&look=x,y,z
import * as THREE from 'three';
import '@fontsource/barlow-condensed/500.css';
import '@fontsource/barlow-condensed/600.css';
import '@fontsource/barlow-condensed/700.css';
import '@fontsource/barlow-condensed/800.css';
import '@fontsource/barlow-condensed/900.css';
import { MapBuilder } from './world/kit.js';
import { MAP_MODULES } from './world/maps/index.js';
import { createSky } from './core/sky.js';

const params = new URLSearchParams(location.search);
const mapId = params.get('map') || 'kampung';
const canvas = document.getElementById('gl');
const info = document.getElementById('info');

function fmt(v) { return v.toFixed(2); }

async function boot() {
  try {
    await Promise.all([
      document.fonts.load('800 40px "Barlow Condensed"'),
      document.fonts.load('700 40px "Barlow Condensed"'),
      document.fonts.load('600 40px "Barlow Condensed"'),
    ]);
  } catch { /* pakai fallback */ }
  const mod = MAP_MODULES[mapId];
  if (!mod) throw new Error('Map tidak dikenal: ' + mapId);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(Number(params.get('fov') || 68), window.innerWidth / window.innerHeight, 0.08, 500);

  const t0 = performance.now();
  const b = new MapBuilder(mapId, mod.meta);
  mod.build(b);
  const map = b.finalize();
  const buildMs = performance.now() - t0;
  const env = map.env;
  scene.add(map.root);
  renderer.toneMappingExposure = env.exposure;

  const sky = createSky(env);
  scene.add(sky.mesh);
  scene.fog = new THREE.FogExp2(env.fogColor, env.fogDensity);
  renderer.setClearColor(env.fogColor, 1);

  const hemi = new THREE.HemisphereLight(env.hemiSky, env.hemiGround, env.hemiIntensity);
  scene.add(hemi);
  const sunDir = new THREE.Vector3(...env.sunDir).normalize();
  const center = new THREE.Vector3((map.bounds.minX + map.bounds.maxX) / 2, 0, (map.bounds.minZ + map.bounds.maxZ) / 2);
  const sun = new THREE.DirectionalLight(env.sunColor, env.sunIntensity);
  sun.position.copy(center).addScaledVector(sunDir, 85);
  sun.target.position.copy(center);
  scene.add(sun.target);
  sun.castShadow = true;
  const ext = Math.max(map.bounds.maxX - map.bounds.minX, map.bounds.maxZ - map.bounds.minZ) / 2 + 12;
  sun.shadow.camera.left = -ext; sun.shadow.camera.right = ext;
  sun.shadow.camera.top = ext; sun.shadow.camera.bottom = -ext;
  sun.shadow.camera.near = 1; sun.shadow.camera.far = 220;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.05;
  scene.add(sun);

  // kamera
  const camParam = (params.get('cam') || '').split(',').map(Number);
  const lookParam = (params.get('look') || '').split(',').map(Number);
  let camPos = [4, 14, 36], lookAt = [0, 1.5, 0];
  if (camParam.length === 3 && camParam.every(Number.isFinite)) camPos = camParam;
  else camPos = [center.x + 2, 18, map.bounds.maxZ + 16];
  if (lookParam.length === 3 && lookParam.every(Number.isFinite)) lookAt = lookParam;
  else lookAt = [center.x, 1.5, center.z];
  camera.position.set(...camPos);
  camera.lookAt(new THREE.Vector3(...lookAt));

  let tris = 0, meshes = 0;
  map.root.traverse((o) => { if (o.isMesh) { meshes++; const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; } });
  info.textContent = `${mod.meta.name} • build ${buildMs.toFixed(0)}ms • mesh ${meshes} • tri ${Math.round(tris)} • collider ${map.colliders.length}`;
  window.__preview = { map, scene, camera, renderer, env, THREE };

  function frame() {
    sky.mesh.position.copy(camera.position);
    renderer.render(scene, camera);
    window.__previewReady = true;
    requestAnimationFrame(frame);
  }
  frame();

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
}

boot().catch((err) => {
  console.error(err);
  info.textContent = 'ERROR: ' + err.message;
  window.__previewError = String(err && err.stack || err);
});
