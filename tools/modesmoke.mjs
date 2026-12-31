#!/usr/bin/env node
// Uji mode SABOTASE BOM & REBUTAN WILAYAH (butuh dev server :5190).
// Menguji alur nyata: HUD, satu nyawa per ronde, tanam/jinakkan, ledakan,
// pergantian sisi, rebut zona, wilayah terkuras, waktu habis, dan pemilih mode UI.
import { chromium } from 'playwright-core';
import path from 'node:path';

const OUT = path.resolve('tools/out');
const BASE = 'http://127.0.0.1:5190';
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const logs = [];
page.on('pageerror', (e) => logs.push('[pageerror] ' + e.message));
page.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver/.test(m.text())) logs.push('[console] ' + m.text()); });
const checks = [];
const check = (name, cond, detail = '') => {
  const ok = !!cond;
  checks.push({ name, ok, detail });
  console.log(`${ok ? '✓' : '✗'} ${name}${detail ? ' — ' + detail : ''}`);
};
const sleep = (ms) => page.waitForTimeout(ms);
const openMode = async (mode, map = 'kampung') => {
  await page.goto(`${BASE}/?autostart=1&map=${map}&mode=${mode}&forceinput=1&quality=rendah&qa=1`, { waitUntil: 'load', timeout: 45000 });
  await page.waitForFunction('window.__appReady === true', null, { timeout: 45000 });
  await sleep(1900);
};
const freezeBots = () => page.evaluate(() => {
  const e = window.__dg.engine; const t = performance.now() + 99999;
  for (const b of e.bots) { b.ai.activateAt = t; b.ai.target = null; b.ai.path = null; b.vel.set(0, 0, 0); b.pos.set(38, 0, -38); }
});
const resultInfo = () => page.evaluate(() => {
  const e = window.__dg.engine; const el = document.getElementById('result');
  return { screen: e.mode, open: el?.classList.contains('is-open'), text: el?.innerText?.slice(0, 500) || '', result: e.result ? { winner: e.result.winner, reason: e.result.reason, modeId: e.result.modeId, scores: e.result.scores, roundWins: e.result.bomb?.roundWins, roundReason: e.result.bomb?.roundReason } : null };
});

try {
  /* ============================================================ */
  /*  UI: pemilih mode di menu + briefing                          */
  /* ============================================================ */
  await page.goto(`${BASE}/?map=kampung&qa=1&mode=operasi`, { waitUntil: 'load', timeout: 45000 });
  await page.waitForFunction('window.__appReady === true', null, { timeout: 45000 });
  await sleep(800);
  await page.click('.topbar-right .mode-btn[data-mode="bom"]');
  await sleep(250);
  check('Menu: tombol mode BOM aktif', await page.evaluate(() => window.__dg.ui.modeId === 'bom' && document.querySelector('.topbar-right .mode-btn[data-mode="bom"]').classList.contains('is-active')));
  check('Menu: dossier menampilkan SABOTASE BOM', (await page.locator('#dossier').innerText()).includes('SABOTASE BOM'));
  await page.click('[data-action="open-briefing"]');
  await sleep(450);
  check('Briefing: judul & deskripsi mode Bom', await page.evaluate(() => document.getElementById('brief-mode-title').textContent === 'SABOTASE BOM' && document.getElementById('brief-mode-desc').textContent.includes('Satu nyawa per ronde')));
  check('Briefing: mode Bom terpilih di grid', await page.evaluate(() => document.querySelector('#mode-grid .mode-btn[data-mode="bom"]').classList.contains('is-active')));
  check('Briefing: fakta respawn = tidak ada', (await page.locator('#brief-respawn').innerText()).toLowerCase().includes('tidak ada'));
  await page.screenshot({ path: path.join(OUT, 'mode-brief-bom.png') });
  await page.click('.btn-launch');
  await page.waitForFunction('window.__dg.engine.mode === "playing"', null, { timeout: 20000 });
  await sleep(1200);
  check('UI: mulai dari briefing memakai mode Bom', await page.evaluate(() => window.__dg.engine.modeId === 'bom' && window.__dg.engine.bom?.sites?.length === 2));
  check('HUD: nama mode Bom & judul ronde', await page.evaluate(() => document.getElementById('hud-mode-name').textContent === 'SABOTASE BOM' && document.getElementById('hud-obj-title').textContent.includes('PASANG BOM')));

  /* ============================================================ */
  /*  BOM: satu nyawa, tanam, ledak, ganti sisi, jinakkan, menang  */
  /* ============================================================ */
  await openMode('bom');
  const b0 = await page.evaluate(() => {
    const e = window.__dg.engine, bom = e.bom;
    return { modeId: e.modeId, round: bom.round, phase: bom.phase, attack: bom.attackTeam, defend: bom.defendTeam, sites: bom.sites.map((s) => ({ label: s.label, x: +s.x.toFixed(1), z: +s.z.toFixed(1) })), respawn: e.rules.respawn, hudMode: document.getElementById('hud-mode-name').textContent, objTitle: document.getElementById('hud-obj-title').textContent, siteChips: document.querySelectorAll('.site-chip').length, scoreLine: document.getElementById('hud-score-line').textContent, aliveG: e._hudState().aliveG, aliveN: e._hudState().aliveN };
  });
  check('Bom: ronde 1, Garuda menyerang, 2 situs', b0.modeId === 'bom' && b0.round === 1 && b0.phase === 'live' && b0.attack === 'garuda' && b0.defend === 'naga' && b0.sites.length === 2, JSON.stringify(b0.sites));
  check('Bom: HUD situs & skor ronde', b0.hudMode === 'SABOTASE BOM' && b0.objTitle.includes('PASANG BOM') && b0.siteChips === 2 && b0.scoreLine.includes('RONDE GARUDA'), b0.scoreLine);
  check('Bom: respawn nonaktif', b0.respawn === false);

  // Pemain tumbang: tidak boleh respawn setelah > RESPAWN_TIME
  await page.evaluate(() => {
    const e = window.__dg.engine; const enemy = e.bots.find((b) => b.team === 'naga' && b.alive);
    e._damageEntity(e.player, 999, enemy, { weapon: 'ss2' });
  });
  await sleep(5400);
  const dead = await page.evaluate(() => {
    const e = window.__dg.engine, ov = document.getElementById('respawn-overlay');
    return { alive: e.player.alive, round: e.bom.round, phase: e.bom.phase, overlay: ov.classList.contains('is-visible'), elimin: ov.classList.contains('is-eliminated'), timerDisplay: document.getElementById('respawn-timer-box').style.display, desc: document.getElementById('respawn-desc').textContent, respawnEnabled: e.rules.respawn };
  });
  check('Bom: mati tidak respawn setelah 5,4 detik', dead.alive === false && dead.respawnEnabled === false && dead.elimin === true && dead.timerDisplay === 'none', `round=${dead.round} phase=${dead.phase}`);
  check('Bom: overlay menjelaskan tanpa respawn', dead.overlay && dead.desc.includes('Tidak ada respawn'), dead.desc);
  await page.screenshot({ path: path.join(OUT, 'mode-bom-dead.png') });

  // mulai ulang untuk uji tanam
  await page.evaluate(() => window.__dg.debug.start({ mode: 'bom', primary: 'ss2' }));
  await sleep(2200);
  check('Bom: mulai ulang menghidupkan kembali pemain', await page.evaluate(() => window.__dg.engine.player.alive && window.__dg.engine.bom.round === 1));
  await page.evaluate(() => {
    const e = window.__dg.engine, s = e.bom.sites[0];
    e.player.pos.set(s.x, 0, s.z);
    e.player.yaw = e._faceCenterYaw(s);
    e.input.keys.add('KeyF');
  });
  let planted = false;
  for (let i = 0; i < 30; i++) {
    await sleep(250);
    if (await page.evaluate(() => !!window.__dg.engine.bom.planted)) { planted = true; break; }
  }
  await page.evaluate(() => window.__dg.engine.input.keys.delete('KeyF'));
  const plantState = await page.evaluate(() => {
    const e = window.__dg.engine, bom = e.bom;
    return { planted: bom.planted, phase: bom.phase, site: bom.site?.label, timer: +bom.bombTimer.toFixed(1), objTitle: document.getElementById('hud-obj-title').textContent, extras: document.getElementById('hud-obj-extras').innerText, plantedChips: document.querySelectorAll('.site-chip.is-planted').length };
  });
  check('Bom: tahan F menanam bom di situs', planted && plantState.planted === true && plantState.phase === 'planted' && plantState.plantedChips === 1, JSON.stringify({ site: plantState.site, timer: plantState.timer }));
  check('Bom: HUD berubah menjadi lindungi bom', plantState.objTitle.includes('LINDUNGI BOM') && plantState.extras.includes('BOM AKTIF'), plantState.objTitle);
  await page.screenshot({ path: path.join(OUT, 'mode-bom-planted.png') });

  // paksa detonasi cepat dengan membekukan bot
  await freezeBots();
  await page.evaluate(() => { const e = window.__dg.engine; e.bom.bombTimer = 1.15; e.timeLeft = 1.15; });
  await sleep(1900);
  const det = await page.evaluate(() => ({ phase: window.__dg.engine.bom.phase, reason: window.__dg.engine.bom.roundReason, winner: window.__dg.engine.bom.roundWinner, wins: { ...window.__dg.engine.bom.roundWins }, scores: { ...window.__dg.engine.scores } }));
  check('Bom: timer habis → meledak → ronde untuk Garuda', det.phase === 'roundEnd' && det.reason === 'detonate' && det.winner === 'garuda' && det.wins.garuda === 1 && det.scores.garuda === 1, JSON.stringify(det));
  await sleep(5000);
  const round2 = await page.evaluate(() => { const e = window.__dg.engine, bom = e.bom; return { round: bom.round, phase: bom.phase, attack: bom.attackTeam, defend: bom.defendTeam, playerAlive: e.player.alive, wins: { ...bom.roundWins } }; });
  check('Bom: ronde 2 dimulai, semua hidup, sisi berganti (Naga menyerang)', round2.round === 2 && round2.phase === 'live' && round2.attack === 'naga' && round2.defend === 'garuda' && round2.playerAlive === true, JSON.stringify(round2));
  await freezeBots();

  // ronde 2: Garuda bertahan. Tanam paksa lalu pemain menjinakkan dengan F.
  await page.evaluate(() => {
    const e = window.__dg.engine, s = e.bom.sites[1] || e.bom.sites[0];
    e._plantBomb(s, performance.now());
    e.player.pos.set(s.x, 0, s.z);
    e.player.yaw = e._faceCenterYaw(s);
    e.input.keys.add('KeyF');
  });
  let defused = false;
  for (let i = 0; i < 34; i++) {
    await sleep(250);
    if (await page.evaluate(() => window.__dg.engine.bom.phase === 'roundEnd')) { defused = true; break; }
  }
  await page.evaluate(() => window.__dg.engine.input.keys.delete('KeyF'));
  const def = await page.evaluate(() => ({ phase: window.__dg.engine.bom.phase, reason: window.__dg.engine.bom.roundReason, winner: window.__dg.engine.bom.roundWinner, wins: { ...window.__dg.engine.bom.roundWins }, defuseProgress: window.__dg.engine.bom.defuseProgress }));
  check('Bom: Garuda bertahan menjinakkan bom → ronde untuk Garuda', defused && def.phase === 'roundEnd' && def.reason === 'defuse' && def.winner === 'garuda' && def.wins.garuda === 2, JSON.stringify(def));

  // ronde 3 (Garuda menyerang) — habiskan tim Naga dengan eliminasi nyata
  await sleep(5100);
  const round3 = await page.evaluate(() => { const e = window.__dg.engine, bom = e.bom; return { round: bom.round, phase: bom.phase, attack: bom.attackTeam, wins: { ...bom.roundWins }, nagaAlive: e.bots.filter((b) => b.team === 'naga' && b.alive).length }; });
  check('Bom: ronde 3 dimulai untuk penentuan match', round3.round === 3 && round3.phase === 'live' && round3.attack === 'garuda' && round3.wins.garuda === 2, JSON.stringify(round3));
  await freezeBots();
  await page.evaluate(() => {
    const e = window.__dg.engine;
    for (const b of e.bots) if (b.team === 'naga' && b.alive) e._damageEntity(b, 999, e.player, { weapon: 'ss2' });
  });
  await sleep(600);
  const elim = await page.evaluate(() => ({ phase: window.__dg.engine.bom.phase, reason: window.__dg.engine.bom.roundReason, winner: window.__dg.engine.bom.roundWinner, wins: { ...window.__dg.engine.bom.roundWins } }));
  check('Bom: semua lawan tumbang → ronde untuk Garuda', elim.phase === 'roundEnd' && elim.reason === 'elimination' && elim.winner === 'garuda' && elim.wins.garuda === 3, JSON.stringify(elim));
  await sleep(5100);
  const resBom = await resultInfo();
  check('Bom: 3 ronde menang → layar hasil KEMENANGAN mode Bom', resBom.screen === 'result' && resBom.open && resBom.result?.modeId === 'bom' && resBom.result?.winner === 'garuda' && resBom.result?.reason === 'rounds' && resBom.text.includes('KEMENANGAN') && resBom.text.includes('RONDE'), JSON.stringify(resBom.result));
  await page.screenshot({ path: path.join(OUT, 'mode-bom-result.png') });

  /* ============================================================ */
  /*  WILAYAH: rebut zona, kuras wilayah, wilayah habis, waktu     */
  /* ============================================================ */
  await openMode('wilayah');
  const w0 = await page.evaluate(() => {
    const e = window.__dg.engine, w = e.wilayah;
    return { modeId: e.modeId, zones: w.zones.map((z) => ({ label: z.label, owner: z.owner, x: +z.x.toFixed(1), z: +z.z.toFixed(1), r: z.r })), scores: { ...e.scores }, hudMode: document.getElementById('hud-mode-name').textContent, title: document.getElementById('hud-obj-title').textContent, chips: document.querySelectorAll('.zone-chip').length, scoreLine: document.getElementById('hud-score-line').textContent, time: e.timeLeft };
  });
  check('Wilayah: 3 zona A/B/C & wilayah awal 200–200', w0.modeId === 'wilayah' && w0.zones.length === 3 && w0.zones.map((z) => z.label).join('') === 'ABC' && w0.scores.garuda === 200 && w0.scores.naga === 200, JSON.stringify(w0.zones));
  check('Wilayah: HUD zona & judul', w0.hudMode === 'REBUTAN WILAYAH' && w0.title.includes('KUASAI ZONA') && w0.chips === 3 && w0.scoreLine.includes('WILAYAH GARUDA'), w0.scoreLine);
  await freezeBots();
  await page.evaluate(() => {
    const e = window.__dg.engine, z = e.wilayah.zones[1];
    e.player.pos.set(z.x, 0, z.z); e.player.yaw = e._faceCenterYaw(z);
  });
  let cap = null;
  for (let i = 0; i < 40; i++) {
    await sleep(300);
    cap = await page.evaluate(() => {
      const e = window.__dg.engine, z = e.wilayah.zones[1];
      return { owner: z.owner, progress: z.progress, scores: { ...e.scores }, prompt: e._hudState().prompt, extras: document.getElementById('hud-obj-extras').innerText, owned: document.querySelectorAll('.zone-chip.is-garuda').length };
    });
    if (cap.owner === 'garuda') break;
  }
  check('Wilayah: berdiri di zona B merebutnya untuk Garuda', cap.owner === 'garuda' && cap.owned >= 1, JSON.stringify({ owner: cap.owner, scores: cap.scores }));
  const nAfter1 = cap.scores.naga;
  let drain = null;
  for (let i = 0; i < 20; i++) {
    await sleep(300);
    drain = await page.evaluate(() => ({ scores: { ...window.__dg.engine.scores }, hudScoreN: document.getElementById('hud-score-n').textContent, prompt: window.__dg.engine._hudState().prompt }));
    if (drain.scores.naga < nAfter1 - 1) break;
  }
  check('Wilayah: zona dikuasai menguras wilayah Naga', drain.scores.naga < nAfter1 - 1 && drain.scores.garuda === 200, `${nAfter1.toFixed(1)} → ${drain.scores.naga.toFixed(1)}`);
  check('Wilayah: prompt penguasaan zona tampil', !!drain.prompt && drain.prompt.includes('ZONA'), drain.prompt || '');
  await page.screenshot({ path: path.join(OUT, 'mode-wilayah-capture.png') });

  await page.evaluate(() => { window.__dg.engine.scores.naga = 0.35; });
  let resW = null;
  for (let i = 0; i < 25; i++) { await sleep(300); resW = await resultInfo(); if (resW.screen === 'result') break; }
  check('Wilayah: wilayah Naga habis → KEMENANGAN Garuda', resW.screen === 'result' && resW.open && resW.result?.modeId === 'wilayah' && resW.result?.winner === 'garuda' && resW.result?.reason === 'territory' && resW.text.includes('KEMENANGAN'), JSON.stringify(resW.result));
  await page.screenshot({ path: path.join(OUT, 'mode-wilayah-result.png') });

  // uji waktu habis
  await page.evaluate(() => window.__dg.debug.start({ mode: 'wilayah', primary: 'ss2' }));
  await sleep(1800);
  await freezeBots();
  await page.evaluate(() => window.__dg.debug.setTime(0.45));
  let resT = null;
  for (let i = 0; i < 25; i++) { await sleep(300); resT = await resultInfo(); if (resT.screen === 'result') break; }
  check('Wilayah: waktu habis → layar hasil dengan alasan WAKTU HABIS', resT.screen === 'result' && resT.open && resT.result?.modeId === 'wilayah' && resT.result?.reason === 'time' && /WAKTU HABIS|SERI|KEMENANGAN|KEKALAHAN/.test(resT.text), JSON.stringify(resT.result));

  const errCount = logs.length;
  check('Tidak ada error runtime selama uji mode', errCount === 0, errCount ? logs.join(' | ').slice(0, 400) : 'logs kosong');
} catch (e) {
  check('Uji mode selesai tanpa exception', false, String(e?.stack || e).slice(0, 600));
} finally {
  console.log(JSON.stringify({ checks, logs }, null, 1));
  await browser.close();
  if (checks.some((c) => !c.ok)) process.exitCode = 1;
}
