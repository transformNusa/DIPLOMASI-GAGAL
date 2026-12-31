#!/usr/bin/env node
// Probe bot objektif tanpa intervensi pemain (pemain diam di spawn).
import { chromium } from 'playwright-core';
const mode = process.argv.includes('--mode') ? process.argv[process.argv.indexOf('--mode') + 1] : 'bom';
const seconds = Number(process.argv.includes('--sec') ? process.argv[process.argv.indexOf('--sec') + 1] : 40);
const map = process.argv.includes('--map') ? process.argv[process.argv.indexOf('--map') + 1] : 'kampung';
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: 1000, height: 640 }, deviceScaleFactor: 1 });
const logs = [];
page.on('pageerror', (e) => logs.push('[pageerror] ' + e.message));
page.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver/.test(m.text())) logs.push('[console] ' + m.text()); });
await page.goto(`http://127.0.0.1:5190/?autostart=1&map=${map}&mode=${mode}&forceinput=1&quality=rendah&qa=1`, { waitUntil: 'load', timeout: 45000 });
await page.waitForFunction('window.__appReady === true', null, { timeout: 45000 });
const timeline = [];
const start = Date.now();
let lastKey = '';
while ((Date.now() - start) / 1000 < seconds) {
  await page.waitForTimeout(500);
  const s = await page.evaluate(() => {
    const e = window.__dg.engine, p = e.player;
    const out = { t: +((Date.now() - window.__t0 || 0) / 1000).toFixed(0), screen: e.mode };
    if (e.modeId === 'bom' && e.bom) {
      const bom = e.bom;
      out.round = bom.round; out.phase = bom.phase; out.attack = bom.attackTeam; out.planted = bom.planted; out.plantProg = +bom.plantProgress.toFixed(2); out.defuseProg = +bom.defuseProgress.toFixed(2); out.site = bom.site?.label || bom.plantSite?.label || null;
      out.wins = `${bom.roundWins.garuda}-${bom.roundWins.naga}`; out.reason = bom.roundReason; out.playerAlive = p.alive; out.bombTimer = +bom.bombTimer.toFixed(1);
      out.bots = e.bots.map((b) => `${b.team[0]}${b.alive ? '' : '†'}:${b.ai.state}${b.ai.target ? '*' : ''}${Math.hypot(b.pos.x - ((bom.site || bom.sites[b.ai.siteIdx || 0]).x), b.pos.z - ((bom.site || bom.sites[b.ai.siteIdx || 0]).z)).toFixed(0)}`);
    } else if (e.modeId === 'wilayah' && e.wilayah) {
      out.zones = e.wilayah.zones.map((z) => `${z.label}:${z.owner || '-'}${z.presentG ? 'G' + z.presentG : ''}${z.presentN ? 'N' + z.presentN : ''}(${Math.round((z.progress || 0) * 100)}%)`).join(' ');
      out.scores = `${Math.ceil(e.scores.garuda)}-${Math.ceil(e.scores.naga)}`;
      out.bots = e.bots.map((b) => `${b.team[0]}${b.alive ? '' : '†'}:${b.ai.state}${b.ai.target ? '*' : ''}@${b.pos.x.toFixed(0)},${b.pos.z.toFixed(0)}`);
    }
    return out;
  }).catch((e) => ({ error: String(e) }));
  if (s.t === undefined && timeline.length === 0) s.t = 0;
  const key = JSON.stringify({ ...s, t: 0 });
  if (key !== lastKey) {
    lastKey = key;
    timeline.push({ wall: +((Date.now() - start) / 1000).toFixed(1), ...s });
    console.log(JSON.stringify(timeline[timeline.length - 1]));
  }
}
console.log('LOGS', JSON.stringify(logs.slice(0, 5)));
await browser.close();
