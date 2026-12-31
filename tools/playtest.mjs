#!/usr/bin/env node
// Playtest mekanik: AI bergerak, pemain membidik & menembak, granat, respawn, dan akhir babak.
import { chromium } from 'playwright-core';
const args = process.argv.slice(2);
const arg = (n, d = null) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const map = arg('map', 'kampung');
const difficulty = arg('difficulty', 'reguler');
const vw = Number(arg('w', 640)), vh = Number(arg('h', 400));
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--ignore-gpu-blocklist', '--disable-gpu-sandbox', '--mute-audio'] });
const page = await browser.newPage({ viewport: { width: vw, height: vh }, deviceScaleFactor: 1 });
const logs = [];
page.on('console', (m) => { if (m.type() === 'error' && !/GPU stall/.test(m.text())) logs.push('[console] ' + m.text()); });
page.on('pageerror', (e) => logs.push('[pageerror] ' + e.message + '\n' + (e.stack || '')));
const wait = (ms) => page.waitForTimeout(ms);
const summary = () => page.evaluate(() => {
  const g = window.__dg.engine, p = g.player;
  return { mode: g.mode, fps: Math.round(g.fps), simLeft: +g.timeLeft.toFixed(1), realFrames: g._fpsFrames, scores: { ...g.scores }, hp: Math.round(p?.hp ?? 0), alive: p?.alive, pos: p ? [+p.pos.x.toFixed(1), +p.pos.z.toFixed(1)] : null, stats: p ? { k: p.stats.kills, d: p.stats.deaths, sh: p.stats.shots, h: p.stats.hits, dmg: Math.round(p.stats.damage), hs: p.stats.headshots, gr: p.stats.grenades, gk: p.stats.grenadeKills } : null, bots: g.bots.map((b) => ({ n: b.name.split(' ')[1], t: b.team[0], hp: Math.round(b.hp), a: b.alive, st: b.ai.state, p: [+b.pos.x.toFixed(1), +b.pos.z.toFixed(1)] })), calls: g.renderer.info.render.calls };
});
const aimAndFire = (ms) => page.evaluate(async (duration) => {
  const g = window.__dg.engine, p = g.player;
  g.forceInput = true;
  const end = performance.now() + duration;
  let shots = 0, lastAt = 0;
  while (performance.now() < end) {
    const enemies = g.bots.filter((b) => b.team === 'naga' && b.alive);
    const es = enemies.map((e) => { const dx = e.pos.x - p.pos.x, dz = e.pos.z - p.pos.z; return { e, d: Math.hypot(dx, dz) }; }).sort((a, b) => a.d - b.d);
    for (const { e } of es) {
      // teleport ke titik dengan garis pandang bebas
      const eyeY = 1.68;
      const offs = [[0, 4], [4, 0], [-4, 0], [0, -4], [3.2, 3.2], [-3.2, 3.2], [3.2, -3.2], [-3.2, -3.2], [0, 6], [6, 0], [-6, 0], [0, -6]];
      let placed = null;
      for (const [ox, oz] of offs) {
        const tx = e.pos.x + ox, tz = e.pos.z + oz;
        if (g._blockedCircle(tx, tz, 0.4)) continue;
        if (!g.nav.isFreeAt(tx, tz)) continue;
        const eye = { x: tx, y: eyeY, z: tz };
        const chest = g._entityAimPoint(e, 'chest');
        if (g._hasLOS(eye, chest, 0.2)) { placed = [tx, tz]; break; }
      }
      if (!placed) continue;
      p.pos.x = placed[0]; p.pos.z = placed[1]; p.y = 0; p.onGround = true; p.vel.set(0, 0, 0);
      const eyeX = p.pos.x, eyeY2 = p.eyeCurrent, eyeZ = p.pos.z;
      const aim = g._entityAimPoint(e, 'chest');
      const dx = aim.x - eyeX, dy = aim.y - eyeY2, dz = aim.z - eyeZ;
      p.yaw = Math.atan2(-dx, -dz); p.pitch = Math.atan2(dy, Math.hypot(dx, dz));
      g.camera.position.set(p.pos.x, eyeY2, p.pos.z); g.camera.rotation.set(p.pitch, p.yaw, 0, 'YXZ'); g.camera.updateMatrixWorld(true);
      g.input.fireHeld = true; g.input.triggerReady = true;
      shots++;
      break;
    }
    await new Promise((r) => setTimeout(r, 90));
  }
  g.input.fireHeld = false; g.input.triggerReady = false;
  return { aimCycles: shots };
}, ms);

try {
  await page.goto(`http://127.0.0.1:5190/?autostart=1&map=${map}&forceinput=1&quality=rendah&difficulty=${difficulty}`, { waitUntil: 'load', timeout: 45000 });
  await page.waitForFunction('window.__appReady === true', null, { timeout: 45000 });
  await wait(2500);
  const out = { map, difficulty, logs: [], steps: [] };
  out.steps.push({ t: 'start', ...(await summary()) });
  // beri waktu AI bergerak
  await wait(6000);
  out.steps.push({ t: 'after-6s-idle', ...(await summary()) });
  // granat
  await page.evaluate(() => { const g = window.__dg.engine; g.input.keys.clear(); const p = g.player; const e = g.bots.find((b) => b.team === 'naga' && b.alive); if (e) { const tx = e.pos.x, tz = e.pos.z + 4; if (!g._blockedCircle(tx, tz, 0.4)) { p.pos.set(tx, 0, tz); } } const aim = e ? g._entityAimPoint(e, 'chest') : null; if (aim) { const dx = aim.x - p.pos.x, dz = aim.z - p.pos.z; p.yaw = Math.atan2(-dx, -dz); p.pitch = -0.1; } g._throwGrenade(performance.now()); });
  await wait(3600);
  out.steps.push({ t: 'after-grenade', ...(await summary()) });
  // tembak sambil membidik bot terdekat selama 5 detik
  out.aim = await aimAndFire(5000);
  await wait(600);
  out.steps.push({ t: 'after-aim-fire', ...(await summary()) });
  // uji tumbang & respawn pemain (paksa lewat damage API)
  await page.evaluate(() => { const g = window.__dg.engine, p = g.player; const enemy = g.bots.find((b) => b.team === 'naga' && b.alive); g._damageEntity(p, 999, enemy, { weapon: 'ss2' }); });
  await wait(1200);
  out.steps.push({ t: 'player-dead', ...(await summary()) });
  await wait(6500);
  out.steps.push({ t: 'after-respawn', ...(await summary()) });
  // biarkan pertempuran berjalan lebih lama
  await wait(9000);
  out.steps.push({ t: 'after-9s-more', ...(await summary()) });
  out.logs = logs;
  out.ok = logs.filter((l) => l.startsWith('[pageerror]') || l.startsWith('[console]')).length === 0;
  console.log(JSON.stringify(out, null, 1));
  if (!out.ok) process.exitCode = 1;
} catch (e) {
  console.log(JSON.stringify({ error: String(e?.stack || e), logs }, null, 1));
  process.exitCode = 1;
} finally {
  await browser.close();
}
