#!/usr/bin/env node
// Memeriksa titik objektif bom/zona pada keenam map: koordinat, kebebasan nav,
// jarak ke spawn, dan jumlah hotspot. Butuh dev server :5190.
import { chromium } from 'playwright-core';
const maps = ['kampung', 'sawah', 'stasiun', 'pasar', 'perkotaan', 'industri'];
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--ignore-gpu-blocklist', '--mute-audio'] });
const page = await browser.newPage({ viewport: { width: 900, height: 600 }, deviceScaleFactor: 1 });
const logs = [];
page.on('pageerror', (e) => logs.push('[pageerror] ' + e.message));
page.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver/.test(m.text())) logs.push('[console] ' + m.text()); });
const out = {};
for (const mode of ['bom', 'wilayah']) {
  for (const map of maps) {
    await page.goto(`http://127.0.0.1:5190/?autostart=1&map=${map}&mode=${mode}&forceinput=1&quality=rendah&qa=1`, { waitUntil: 'load', timeout: 45000 });
    await page.waitForFunction('window.__appReady === true', null, { timeout: 45000 });
    await page.waitForTimeout(900);
    const data = await page.evaluate((mode) => {
      const e = window.__dg.engine;
      const nav = e.nav;
      const pts = mode === 'bom' ? (e.bom?.sites || []) : (e.wilayah?.zones || []);
      const spawns = [...(e.map.spawns.garuda || []), ...(e.map.spawns.naga || [])];
      const check = (p, r) => {
        let ok = true, free = 0, total = 0;
        for (const [ox, oz] of [[0, 0], [r * 0.6, 0], [-r * 0.6, 0], [0, r * 0.6], [0, -r * 0.6], [r * 0.42, r * 0.42], [-r * 0.42, r * 0.42], [r * 0.42, -r * 0.42], [-r * 0.42, -r * 0.42]]) {
          total++;
          if (nav.isFreeAt(p.x + ox, p.z + oz)) free++; else ok = false;
        }
        const minSpawn = Math.min(...spawns.map((s) => Math.hypot(s.x - p.x, s.z - p.z)));
        let nearestHot = 999;
        for (const h of e.map.hotspots) nearestHot = Math.min(nearestHot, Math.hypot(h.x - p.x, h.z - p.z));
        return { labeled: p.label, x: +p.x.toFixed(1), z: +p.z.toFixed(1), navFree: ok, freeSamples: `${free}/${total}`, minSpawnDist: +minSpawn.toFixed(1), nearestHotspot: +nearestHot.toFixed(1), owner: p.owner || null };
      };
      return { mode: e.modeId, map: e.mapId, screen: e.mode, spawns: spawns.length, hotspots: e.map.hotspots.length, points: pts.map((p) => check(p, mode === 'bom' ? e.rules.bombRadius : e.rules.zoneRadius)), round: e.bom?.round || 0 };
    }, mode);
    out[`${mode}:${map}`] = data;
    console.log(mode.padEnd(7), map.padEnd(9), JSON.stringify(data.points));
  }
}
console.log('LOGS', JSON.stringify(logs.slice(0, 8)));
await browser.close();
if (Object.values(out).some((d) => d.screen !== 'playing' || d.points.length < (d.mode === 'bom' ? 2 : 3) || d.points.some((p) => !p.navFree))) process.exitCode = 1;
