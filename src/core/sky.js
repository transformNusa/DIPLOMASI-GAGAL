// Langit prosedural (gradien + cahaya matahari + awan fbm) untuk seluruh map.
import * as THREE from 'three';

const VERT = /* glsl */`
varying vec3 vDir;
void main() {
  vDir = position;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
}`;

const FRAG = /* glsl */`
precision highp float;
varying vec3 vDir;
uniform vec3 uTop;
uniform vec3 uHorizon;
uniform vec3 uGround;
uniform vec3 uSunColor;
uniform vec3 uCloudColor;
uniform vec3 uSunDir;
uniform float uCloudiness;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i), b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0)), d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
float fbm(vec2 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { s += a * vnoise(p); p = p * 2.03 + vec2(17.1, 3.7); a *= 0.5; }
  return s;
}
void main() {
  vec3 dir = normalize(vDir);
  float h = dir.y;
  vec3 col = mix(uHorizon, uTop, smoothstep(0.0, 0.62, h));
  col = mix(col, uGround, smoothstep(0.0, -0.22, h));
  // pita haze di horizon
  col = mix(col, uHorizon * 1.08, exp(-abs(h) * 14.0) * 0.55);
  vec3 sd = normalize(uSunDir);
  float sdot = max(dot(dir, sd), 0.0);
  col += uSunColor * (pow(sdot, 420.0) * 9.0 + pow(sdot, 22.0) * 0.38 + pow(sdot, 5.0) * 0.13);
  // awan planar
  if (h > 0.005) {
    vec2 uv = dir.xz / (dir.y + 0.16) * 0.5;
    float c1 = fbm(uv + vec2(1.7, 3.1));
    float c2 = fbm(uv * 2.4 + vec2(7.3, 1.2));
    float cov = clamp(uCloudiness, 0.0, 1.0);
    float mask = smoothstep(1.0 - cov * 0.95, 1.0 - cov * 0.95 + 0.32, c1 * 0.72 + c2 * 0.28);
    float horizonFade = smoothstep(0.0, 0.16, h);
    vec3 ccol = mix(uCloudColor * 0.52, uCloudColor, smoothstep(0.02, 0.55, h));
    ccol += uSunColor * pow(sdot, 7.0) * 0.4;
    ccol = mix(ccol, uHorizon, (1.0 - smoothstep(0.0, 0.3, h)) * 0.55);
    col = mix(col, ccol, mask * horizonFade);
  }
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function createSky(env) {
  const uniforms = {
    uTop: { value: new THREE.Color(env.skyTop) },
    uHorizon: { value: new THREE.Color(env.skyHorizon) },
    uGround: { value: new THREE.Color(env.skyGround) },
    uSunColor: { value: new THREE.Color(env.sunColor) },
    uCloudColor: { value: new THREE.Color(env.cloudColor ?? 0xffffff) },
    uSunDir: { value: new THREE.Vector3(...env.sunDir).normalize() },
    uCloudiness: { value: env.cloudiness ?? 0.4 },
  };
  const material = new THREE.ShaderMaterial({
    uniforms, vertexShader: VERT, fragmentShader: FRAG,
    side: THREE.BackSide, depthWrite: false, depthTest: true, fog: false, toneMapped: true,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(420, 32, 20), material);
  mesh.name = 'sky';
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  mesh.matrixAutoUpdate = true;

  function setEnv(e) {
    uniforms.uTop.value.set(e.skyTop);
    uniforms.uHorizon.value.set(e.skyHorizon);
    uniforms.uGround.value.set(e.skyGround);
    uniforms.uSunColor.value.set(e.sunColor);
    uniforms.uCloudColor.value.set(e.cloudColor ?? 0xffffff);
    uniforms.uSunDir.value.set(...e.sunDir).normalize();
    uniforms.uCloudiness.value = e.cloudiness ?? 0.4;
  }
  return { mesh, material, setEnv, dispose() { mesh.geometry.dispose(); material.dispose(); } };
}
