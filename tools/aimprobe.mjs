import { chromium } from 'playwright-core';
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--ignore-gpu-blocklist', '--disable-gpu-sandbox', '--mute-audio'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
const logs = [];
page.on('pageerror', (e) => logs.push('PAGEERROR ' + e.message));
await page.goto('http://127.0.0.1:5190/?autostart=1&map=kampung&weapon=spr2&forceinput=1&quality=rendah', { waitUntil: 'load' });
await page.waitForFunction('window.__appReady === true', null, { timeout: 45000 });
await page.waitForTimeout(2000);
await page.evaluate(() => { const g = window.__dg.engine; g.forceInput = true; g.input.ads = true; });
await page.waitForFunction('() => window.__dg.engine.player.adsBlend > 0.9', null, { timeout: 20000 }).catch(() => {});
await page.waitForTimeout(500);
const info = await page.evaluate(() => {
  const g = window.__dg.engine, p = g.player, v = g.viewWeapons[p.weaponId];
  const f = {};
  function walk(o, path) { if (o.isMesh) f[path] = { vis: o.visible, pos: o.position.toArray().map((n) => +n.toFixed(3)), world: o.getWorldPosition(o.position.clone()).toArray().map((n) => +n.toFixed(3)) }; }
  g.scene.traverse((o) => { if (o.isMesh) { const b = new (o.position.constructor)(); o.getWorldPosition(b); if (Math.abs(b.y) < 0) f['scene:' + o.name] = b.toArray(); } });
  return { adsBlend: +p.adsBlend.toFixed(3), weapon: p.weaponId, scopeFlag: !!g.viewWeapons[p.weaponId], rootVis: v.root.visible, innerVis: v.inner.visible, innerPos: v.inner.position.toArray().map((n) => +n.toFixed(3)), innerRot: [v.inner.rotation.x, v.inner.rotation.y, v.inner.rotation.z].map((n) => +n.toFixed(3)), rootPos: v.root.position.toArray(), viewCam: { fov: g.viewCamera.fov, aspect: +g.viewCamera.aspect.toFixed(2), pos: g.viewCamera.position.toArray(), rot: [g.viewCamera.rotation.x, g.viewCamera.rotation.y, g.viewCamera.rotation.z] }, mode: g.mode, paused: g.paused, alive: p.alive, cameraPos: g.camera.position.toArray().map((n) => +n.toFixed(2)), cameraRot: [g.camera.rotation.x, g.camera.rotation.y, g.camera.rotation.z].map((n) => +n.toFixed(2)), renderInfo: { calls: g.renderer.info.render.calls, tris: g.renderer.info.render.triangles } };
});
await page.screenshot({ path: 'tools/out/aimprobe.png' });
console.log(JSON.stringify({ info, logs }, null, 1));
await browser.close();
