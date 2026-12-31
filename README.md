# DIPLOMASI GAGAL

> **When Peace Fails, War Begins.**

Tactical first-person shooter web bertema militer industrial Indonesia. Versi **0.3.0** masih **bot-only** (4 vs 4): pemain memimpin Regu Elang melawan Koalisi Naga di enam medan tempur seluas **91 × 91 meter**, dengan tiga mode permainan: **Operasi Garuda**, **Sabotase Bom**, dan **Rebutan Wilayah**. Seluruh model 3D, tekstur, efek, ikon, dan suara dibuat **prosedural dari kode** — tanpa satu pun file model, gambar, atau audio eksternal.

![Menu utama DIPLOMASI GAGAL](docs/screenshots/01-menu.png)

## Sorotan

- **6 medan 91 × 91 m yang dirombak agar tidak lagi grid**: rumah mengelompok dengan lebar/tinggi/sudut berbeda, jalan dan pematang membelok, sawah miring tak beraturan, kontainer tidak sejajar, serta gang, halaman, pagar, jemuran, genangan, dan barang warga. Kontak pertama baru terjadi setelah **±13–20 detik** saat pemain diam di spawn.
- **Tiga mode permainan**:
  - **Operasi Garuda** — deathmatch 20 eliminasi / 6 menit, respawn 4,5 detik.
  - **Sabotase Bom** — satu nyawa per ronde, sisi berganti tiap ronde, menang dengan meledakkan/menjinakkan bom atau menghabisi tim lawan; pertama ke 3 ronde.
  - **Rebutan Wilayah** — tiga zona A/B/C; kuasai zona untuk menguras wilayah musuh; wilayah habis atau waktu 5 menit menentukan pemenang.
- **FPS taktis**: WASD, membidik (ADS), lari, jongkok, lompat, miring kiri/kanan, recoil, bloom, peluru hitscan dengan falloff jarak, headshot, reload, dua slot senjata, dan granat.
- **5 senjata detail**: SS2-V5 (rifle serbu), PM2-V2 (SMG), SPR-2 (DMR ber-scope), MAG-4 (shotgun), dan G2 Elang (pistol) — masing-masing dengan siluet, rel, optik, laras, magazin, dan tangan first-person yang dirakit khusus.
- **Tentara yang jauh lebih hidup**: model rounded/kapsul dengan kamuflase, rompi MOLLE, plate carrier, mag pouch, radio & antena, helm tempur, goggles, headset, bantalan lutut/siku, sarung tangan, dan patch bendera. Hanya **3 mesh per tentara**.
- **Regu bot 4 vs 4**: 3 sekutu + 4 lawan dengan navigasi grid A*, penglihatan, pendengaran, reaksi, burst fire, strafing, investigasi suara, dan respawn. Bot juga menanam/menjinakkan bom, menjaga situs, dan merebut zona. Empat tingkat kesulitan: Rekrut, Reguler, Veteran, Elit.
- **Red-dot & scope yang benar**: kaca optik kini tembus pandang (bukan kotak gelap), titik merah tepat di pusat layar sehingga sejajar dengan arah peluru, dan scope SPR-2 memakai overlay lingkaran terang. Crosshair garis tipis tanpa titik tengah dan hilang saat ADS/scope.
- **Landmark khas per medan**: musala berkubah & beringin (Kampung), jembatan irigasi & beringin (Sawah), menara air (Stasiun), aula pasar & gapura (Pasar), Menara Jam Senja & billboard atap (Distrik Senja), gantry crane kuning & cerobong (Industri).
- **UI/UX lengkap**: pemilih mode di topbar dan briefing, brief/loadout dinamis, HUD objektif adaptif (ronde bom, situs A/B, timer bom, status zona A/B/C, wilayah), papan skor, jeda, pengaturan, dan laporan akhir per mode.
- **Grafis lebih kaya tapi tetap ringan**: environment map PBR (IBL) prosedural, cahaya isi lembut, anisotropi tekstur 8×, bayangan mengikuti pemain dan diperbarui berkala, **hujan/drizzle CSS** untuk Stasiun/Distrik Senja, asap cerobong industri, puddles, dan material prosedural yang bervariasi.
- **Audio prosedural Web Audio**: tembakan, reload, langkah, granat, ledakan, ambiens per medan, radio, dan musik kemenangan/kekalahan disintesis saat runtime.
- **Ringan & siap PC**: geometri statis digabung per material, decal satu `InstancedMesh`, bayangan 5–8 Hz, DRS agresif (0,62–1,0), tiga tingkat kualitas, dan build statis yang mudah dibungkus Electron/Tauri.

### Perubahan v0.3.0 (berdasarkan masukan pemain)

1. **Scope/ADS**: material lensa viewmodel yang sebelumnya gelap diganti kaca tembus pandang (opacity rendah, `depthWrite` mati); titik merah disejajarkan tepat di pusat kamera. Tidak ada lagi layar gelap saat membidik SS2/PM2.
2. **Mode Bom** (F untuk menahan saat menanam/menjinakkan): ronde satu nyawa, serangan bergantian, situs A/B, timer bom 35 detik, tanam 3 detik, jinakkan 5 detik, kemenangan lewat ledakan/jinakkan/eliminasi. HUD menampilkan ronde, situs, timer, dan peran; pemain mati tidak respawn sampai ronde berikutnya.
3. **Mode Rebutan Wilayah**: zona A/B/C dengan progres rebut, status pemilik, dan pengurasan wilayah. Menang bila wilayah lawan habis atau waktu habis dengan wilayah tersisa lebih banyak.
4. **Realisme map**: seluruh tata letak dirombak — bangunan tidak lagi berjajar seragam, jalan/pematang membelok, petak sawah diputar dan divariasikan, kontainer disusun acak, ditambah pagar, halaman, jemuran, genangan, kios, menara, gantry, musala, dan beringin. Prinsip desain dirangkum di [Riset desain map FPS](#riset-desain-map-fps).
5. **QA**: ditambah uji mode (`modesmoke.mjs`, 29 pemeriksaan), cek titik objektif enam map (`objectivecheck.mjs`), dan probe bot objektif. Smoke test produksi tetap 19/19; mapcheck enam map lulus; semua titik bom/zona bebas nav.

### Riwayat v0.2.0

1. **Performans**: bayangan tidak lagi dirender tiap frame (5 Hz di Sedang, 8 Hz di Tinggi) dan kamera bayangan mengikuti pemain; decal peluru menjadi satu draw call; model tentara 3 mesh; DRS mulai turun setelah 1 detik dan mencapai skala nyaman dalam ±2–3 detik; shader dunia + viewmodel dipanaskan saat memuat medan.
2. **Model**: tentara dan kelima senjata dirombak dari bentuk kotak menjadi rangkaian rounded box, kapsul, silinder, bola, dan torus dengan perlengkapan taktis serta anatomi tangan yang lebih wajar.
3. **Crosshair**: garis lebih pendek/tipis, tanpa dot, opacity lebih rendah, dan otomatis hilang saat membidik.
4. **Map**: semua map diperbesar dari ±27,5 m menjadi ±45,5 m dengan sabuk luar, bangunan/vegetasi/cover baru, spawn berjauhan, dan hotspot patroli tambahan.
5. **Grafis**: IBL PBR prosedural, fill light, exposure disetel ulang, anisotropi 8×, hujan/drizzle halus, asap cerobong tambahan, serta peningkatan kerapatan dan variasi tekstur/cahaya.

## Tangkapan Layar

| Briefing / Loadout | Pertempuran — Kampung Sukamaju |
| --- | --- |
| ![Briefing](docs/screenshots/02-briefing.png) | ![Kampung](docs/screenshots/04-kampung.png) |

| Sawah Randu | Stasiun Kaliwungu |
| --- | --- |
| ![Sawah](docs/screenshots/05-sawah.png) | ![Stasiun](docs/screenshots/06-stasiun.png) |

| Pasar Wage | Distrik Senja |
| --- | --- |
| ![Pasar](docs/screenshots/07-pasar.png) | ![Perkotaan](docs/screenshots/08-perkotaan.png) |

| Kawasan Industri Utara | Scope SPR-2 |
| --- | --- |
| ![Industri](docs/screenshots/09-industri.png) | ![Scope](docs/screenshots/11-scope.png) |

| Sabotase Bom — ronde 1 | Rebutan Wilayah — zona B |
| --- | --- |
| ![Bom](docs/screenshots/16-bom.png) | ![Wilayah](docs/screenshots/17-wilayah.png) |

Lebih banyak: [ADS SS2-V5 dengan red-dot jernih](docs/screenshots/10-ads.png), [briefing mode Bom](docs/screenshots/18-briefing-bom.png), [pengaturan](docs/screenshots/12-settings.png), [killfeed & feedback](docs/screenshots/13-killfeed.png), [jeda](docs/screenshots/14-pause.png), [laporan hasil](docs/screenshots/15-result.png).

## Menjalankan Game

Prasyarat: **Node.js 20+** (diuji dengan Node 24) dan browser berbasis Chromium/Firefox dengan **WebGL 2**. Disarankan Chrome/Edge terbaru dengan akselerasi grafis aktif.

```bash
npm install

# mode pengembangan (hot reload) → http://127.0.0.1:5190
npm run dev

# build produksi ke dist/
npm run build

# menjalankan build produksi lokal → http://127.0.0.1:4173
npm run serve
# atau langsung buka browser:
npm run play
```

Build memakai `base: './'`, jadi berkas di `dist/` dapat dilayani server statis apa pun atau dibungkus menjadi aplikasi desktop.

> Di PowerShell Windows yang memblokir `npm.ps1`, gunakan `npm.cmd run dev` atau panggil Node langsung: `node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5190`.

## Kontrol

| Tombol | Aksi |
| --- | --- |
| `W A S D` | Bergerak |
| `Mouse` | Membidik |
| Klik kiri | Menembak (otomatis untuk rifle/SMG, semi untuk DMR/shotgun/pistol) |
| Klik kanan | Bidik / ADS / scope |
| `R` | Isi ulang |
| `1` / `2` | Senjata utama / pistol |
| `G` | Lempar granat (2 per hidup) |
| `F` (tahan) | Pasang bom di situs (penyerang) / jinakkan bom (bertahan) |
| `Shift` | Lari |
| `C` / `Ctrl` | Jongkok |
| `Spasi` | Lompat |
| `Q` / `E` | Miring kiri / kanan |
| `Tab` (tahan) | Papan skor |
| `Esc` | Jeda / lepas kunci kursor |
| `Enter` | Deploy cepat di menu, operasi lagi di layar hasil |

Saat operasi dimulai, kursor dikunci ke layar. Jika kunci kursor gagal didapat, panel **“Klik untuk mengunci kursor”** akan muncul dan dapat diklik.

## Mode Permainan

Format selalu **4 vs 4**: Kapten Elang (pemain) + 3 bot Garuda melawan 4 bot Naga. Friendly fire nonaktif; pemain membawa 2 granat setiap hidup. Skor pribadi: +100 per eliminasi, +25 headshot, +15 eliminasi granat. Tiap eliminasi mengungkap posisi penembak di minimap; radar menampilkan sekutu selalu, musuh hanya saat terlihat atau baru menembak. Pilih mode di **topbar menu** atau di briefing; mode juga dapat dipaksa lewat `?mode=bom` / `?mode=wilayah`.

### 1. Operasi Garuda — eliminasi

- Tim pertama yang mencapai **20 eliminasi** menguasai sektor; bila waktu **6 menit** habis, tim dengan skor lebih banyak menang (skor sama = seri).
- Operator yang gugur pulih setelah **4,5 detik** di titik spawn tim.
- Mode default dan paling mirip deathmatch klasik; skor tim di HUD adalah jumlah eliminasi.

### 2. Sabotase Bom — satu nyawa per ronde

- **Garuda menyerang pada ronde ganjil, Naga menyerang pada ronde genap.** Sisi berganti setiap ronde; pertama yang memenangkan **3 ronde** menjadi pemenang.
- Saat ronde dimulai, semua operator hidup di spawn seperti biasa. **Yang gugur tidak respawn sampai ronde berikutnya.** Saat ronde berakhir, semua operator pulih dan ronde baru dimulai.
- Penyerang menahan **F** di situs **A** atau **B** selama **3 detik** untuk menanam bom; timer ronde 100 detik. Bila waktu ronde habis sebelum bom ditanam, tim bertahan menang.
- Setelah ditanam, bom berdetak selama **35 detik** dan mengeluarkan bunyi yang makin cepat. Tim bertahan menahan **F** di dekat bom selama **5 detik** untuk menjinakkannya; posisi menjinakkan hilang bila terputus.
- Ronde berakhir bila: bom meledak (penyerang menang), bom berhasil dijinakkan (bertahan menang), tim bertahan habis (penyerang menang), atau tim penyerang habis sebelum bom ditanam (bertahan menang). Bila penyerang habis setelah bom ditanam, bom tetap berjalan sampai meledak atau dijinakkan.
- HUD menampilkan peran (menyerang/bertahan), ronde, situs A/B, timer bom, status ronde, dan prompt tombol F. Pemain yang gugur melihat overlay “tidak ada respawn” tanpa hitungan mundur respawn.

### 3. Rebutan Wilayah — tiga zona

- Tiga zona rebutan **A / B / C**. Berdiri di zona saat hanya tim Anda yang hadir akan merebutnya; dua tim di dalam zona yang sama membuatnya **diperebutkan** (progres tertahan). Zona yang sudah dimiliki dapat direbut balik.
- Setiap zona yang dikuasai menguras wilayah lawan (**1,15 wilayah/detik per zona**). Wilayah awal tiap tim **200**; bila salah satu wilayah habis, tim yang tersisa menang.
- Waktu pertandingan **5 menit**. Bila habis, tim dengan sisa wilayah lebih banyak menang; bila sama, hasilnya seri.
- Operator yang gugur pulih setelah **4,5 detik**. HUD menampilkan tiga chip zona, status pemilik, progres rebut, jumlah zona yang dikuasai, dan dua bar wilayah.
- Mode ini adalah mode “rebutan wilayah” yang diminta: menang dengan menghabiskan wilayah lawan atau unggul saat waktu habis.

### Senjata

| Senjata | Peran | Kaliber | Magazin | Catatan |
| --- | --- | --- | --- | --- |
| **SS2-V5** | Senapan serbu | 5,56 × 45 mm | 30 + 150 | Seimbang, tembakan otomatis 680 RPM |
| **PM2-V2** | Senapan mesin ringan | 9 × 19 mm | 32 + 160 | Lincah, 840 RPM, unggul jarak dekat–menengah |
| **SPR-2** | Senapan tembak jitu | 7,62 × 51 mm | 10 + 60 | Semi-auto, scope 2 tingkat, recoil besar |
| **MAG-4** | Senapan pimpa | 12 gauge | 6 + 42 | 9 pelet per tembakan, mematikan sangat dekat |
| **G2 Elang** | Pistol sekunder | 9 × 19 mm | 15 + 75 | Selalu tersedia sebagai cadangan |

### Tingkat Kesulitan Bot

| Tingkat | Karakter |
| --- | --- |
| **Rekrut** | Reaksi lambat, bidikan longgar, damage 60%. Cocok untuk pengenalan kontrol. |
| **Reguler** | Seimbang; bot bekerja dalam kelompok dan memakai perlindungan. |
| **Veteran** | Reaksi cepat, presisi, sering flanking. |
| **Elit** | Sangat reaktif, damage tinggi, health bot 120%. |

## Medan Tempur

| # | Medan (91 × 91 m) | Tema | Ciri gameplay & landmark |
| --- | --- | --- | --- |
| 01 | **Kampung Sukamaju** | Senja, pemukiman padat | 44 rumah dalam klaster tak seragam, jalan utama S-curve, 7 gang menyambung, halaman/pagar/jemuran, **musala berkubah & beringin**; 49 hotspot, 33.670 tri, 241 collider |
| 02 | **Sawah Randu** | Fajar berkabut | 24 petak padi miring dengan 2 petak bera & 1 petak dipanen, jalan lumpur berbelok, pematang melintang, **saluran irigasi + jembatan papan**, 7 saung, beringin, lumbung; 51 hotspot, 48.072 tri, 262 collider |
| 03 | **Stasiun Kaliwungu** | Senja kelabu, gerimis | Rel/peron 91 m, 9 set katenari, 7 penyeberangan, kereta inti, parkir tidak simetris, depo kontainer acak, **menara air** di timur; 55 hotspot, 56.290 tri, 323 collider |
| 04 | **Pasar Wage** | Tengah hari | Aula utama dengan lapak tidak sejajar, ruko sudut & sisi yang miring, pasar tumpah, gerobak, gapura, parkir & bongkar-muat; 50 hotspot, 63.724 tri, 422 collider |
| 05 | **Distrik Senja** | Biru senja, drizzle | Jalan utama/lintas 91 m, ruko yang maju-mundur dan beragam tinggi, gang belakang, **Menara Jam Senja**, billboard atap, parkir & kontainer; 53 hotspot, 64.460 tri, 385 collider |
| 06 | **Kawasan Industri Utara** | Jingga smog | Jalan dinas berbelok, gudang & bengkel, klaster kontainer acak, tangki, cerobong, **gantry crane kuning**, forklift, palet & kabel drum; 50 hotspot, 41.062 tri, 239 collider |

Semua angka di atas adalah hasil build final dan lolos `mapcheck` (seluruh spawn bebas, semua hotspot terjangkau). Angka FPS tidak dijadikan patokan tetap karena sangat bergantung pada beban GPU/CPU.

## Riset desain map FPS

Sebelum merombak tata letak, kami meninjau pembahasan desain map dari beberapa FPS populer:

- **Call of Duty: Black Ops 7 (Treyarch)** — “setiap lane harus punya tujuan”; map yang baik memilih fokus (rute flank dan gerak terus, atau cover dan pertempuran head-to-head), lalu menempatkan cover dan *power position* secara seimbang di tiap lane. ([Xbox Wire](https://news.xbox.com/en-us/2025/10/27/how-treyarch-crafts-multiplayer-maps-call-of-duty-black-ops-7/), [Polygon](https://www.polygon.com/black-ops-7-interview-map-design-treyarch-interview/))
- **Battlefield 6 — Cairo Bazaar** — pelajaran dari Grand Bazaar: koridor pasar dibuat melengkung, gang-gang samping ditambahkan untuk mencegah “alley of death”, cover di sekitar titik rebut diperiksa ulang, dan tiap medan diusahakan punya kesan visual berbeda. Tim juga menyebut inspirasi “apa yang akan ada di pasar nyata”. ([EA — Cairo Bazaar Developer Map Guide](https://www.ea.com/games/battlefield/battlefield-6/news/cairo-bazaar-developer-map-guide))
- **Counter-Strike — pembaruan Mirage** — keterbacaan medan sangat menentukan: bagian dinding setinggi pemain dikurangi kontras dan noise-nya, palet dibuat lebih terang, agar siluet musuh cepat dikenali. ([Counter-Strike Blog — The Mirage Process](https://blog.counter-strike.net/2013/06/7149/))

**Yang diterapkan ke enam map:**

1. **Lane dengan tujuan** — jalan utama dan gang tidak hanya dekorasi: ada rute cepat, rute putar, dan ruang terbuka untuk bertahan; tiap jalur punya cover dan sudut pandang sendiri.
2. **Sightline dan siluet** — atap, pagar, pohon, kabel, dan landmark memecah pandangan lurus; sumbu utama tidak lagi tembus pandang dari spawn ke spawn. Fokus pandangan diarahkan ke landmark (musala, beringin, menara, gantry).
3. **Massa bangunan organik** — lebar, tinggi, kedalaman, warna, dan sudut bangunan divariasikan; deretan rumah/ruko tidak lagi berjarak sama. Sawah memakai petak miring dengan ukuran berbeda; kontainer diputar dan ditumpuk tidak sejajar.
4. **Lapisan tepi dan kehidupan sehari-hari** — pagar bata/bambu, halaman tanah, jemuran, gerobak, drum, peti, motor parkir miring, genangan, dan saluran membuat ruang terasa pernah dipakai.
5. **Referensi lokal** — musala berkubah dan beringin di kampung, saung/lumbung/jembatan irigasi di sawah, menara air dan sinyal di stasiun, aula pasar dan gerobak di pasar, ruko dan menara jam di kota, gantry serta cerobong di kawasan industri.
6. **Gameplay lebih dulu** — setelah perombakan, seluruh spawn harus bebas collider, seluruh hotspot harus terjangkau, titik bom/zona harus bebas nav, dan anggaran segitiga dijaga di bawah ±65.000 per map.

Seluruh penerapan tetap memakai geometri dan material prosedural yang sudah ada; tidak ada aset eksternal yang ditambahkan.

## Pengaturan

- Sensitivitas mouse (0,3–3,0), FOV (65–105°), volume master.
- Kualitas grafis **Rendah / Sedang / Tinggi** (bayangan, resolusi render, dan DRS otomatis).
- Kesulitan bot, warna crosshair, tampilkan FPS/draw call, efek darah, guncangan kamera, balik sumbu Y.
- Semua pengaturan, profil operator, dan medan terakhir disimpan di `localStorage`.

## Arsitektur & Performa

```
src/
  main.js                 titik masuk, App orchestration, URL param QA
  ui.js                   seluruh lapisan DOM: menu, briefing, HUD, jeda, hasil, pengaturan
  styles.css              desain visual militer industrial
  game/
    config.js             konstanta senjata, kesulitan, skuad, MODES (operasi/bom/wilayah), pengaturan
    engine.js             mesin: render, pemain, bot AI, balistik, granat, mode & objektif, kamera
    navigation.js         grid navigasi + A* (8 arah, smoothing)
    models.js             tentara & viewmodel senjata dari primitif (digabung per material)
    effects.js            partikel GPU, tracer pool, decal instanced, ledakan, asap cerobong
    audio.js              sintesis Web Audio (senjata, langkah, ledakan, ambiens)
  world/
    kit.js                definisi material + MapBuilder (merge geometri statis)
    textures.js           generator tekstur piksel & daun prosedural (canvas)
    props.js              pustaka properti: rumah, ruko, kendaraan, lapak, kontainer, pagar, jemuran, mushola, dll.
    maps/                 enam modul medan + registry; tiap map mendaftarkan titik bom/zona lewat b.objective()
  core/sky.js             shader langit prosedural (gradien, matahari, awan FBM)
public/favicon.svg         ikon dibuat tangan (SVG)
```

**Prinsip ringan**

1. Setiap material map digabung menjadi satu mesh (`mergeGeometries`), sehingga satu map hanya ±70–180 draw call saat tempur meski berisi puluhan bangunan dan properti.
2. Tekstur dibuat sekali di awal (256–512 px) dan dipakai ulang oleh semua material.
3. Model tentara digabung menjadi **3 mesh** (kain kamuflase, gear vertex-color, lensa) + viewmodel 3–5 mesh per senjata. Total segitiga keenam map: 33.670–64.460.
4. Efek memakai buffer partikel tetap (`THREE.Points` + shader), tracer pool, dan **satu `InstancedMesh` untuk semua bekas peluru** — tanpa alokasi objek per frame.
5. Bayangan hanya untuk satu directional light, kamera bayangan mengikuti pemain dan diperbarui **5 Hz (Sedang) / 8 Hz (Tinggi)**; kualitas Rendah mematikannya.
6. DRS mulai bekerja setelah **1 detik**, turun cepat (0,14/langkah saat FPS <40, lalu 0,08) hingga skala 0,62, dan kembali naik perlahan saat FPS >57,5.
7. Shader dunia + viewmodel dikompilasi saat medan dimuat agar awal operasi tidak tersendat.
8. Tidak ada aset jaringan saat runtime; seluruh game berjalan offline dari build statis.

**Hasil pengukuran** (Chrome headless, GPU Intel UHD 620, 1440×900, skenario tempur dekat dengan 7 bot, DRS aktif): pada sesi sepi, v0.2.0 terukur **Rendah ±56–60 FPS**, **Sedang ±44–55 FPS**, dan **Tinggi ±45–55 FPS** setelah DRS turun ke 0,62. Setelah perombakan map, pada sesi akhir ketika aplikasi Electron lain di mesin yang sama ikut memakai CPU/GPU (beban CPU ±50%), angkanya berfluktuasi lebar: **Rendah 26–49 FPS, Sedang 19–50 FPS, Tinggi 29–46 FPS**. DRS tetap menurunkan skala hingga 0,62; untuk GPU terintegrasi yang berbagi beban, gunakan kualitas **Rendah** atau resolusi 720p. HUD tetap tajam karena hanya canvas 3D yang di-upscale. Angka aktual sangat bergantung pada GPU, resolusi, beban mesin, dan suhu perangkat.

## Pengujian

```bash
# tes asap mandiri: build ulang + server statis + 19 pemeriksaan (butuh Google Chrome)
npm test

# QA alur lengkap di dev server (jalankan dulu npm run dev)
node tools/qa.mjs --mode flow            # menu → briefing → mulai → HUD
node tools/qa.mjs --mode full            # pengaturan, pindah map, jeda, hasil
node tools/qa.mjs --mode auto --map industri

node tools/playtest.mjs --map kampung --difficulty reguler   # AI, bidik, granat, respawn
node tools/mapcheck.mjs                  # navigasi, spawn, hotspot & simulasi singkat 6 map (semua lulus)
node tools/modesmoke.mjs                 # 29 pemeriksaan mode Bom & Rebutan Wilayah (UI, tanam, jinakkan, ledak, zona, menang)
node tools/objectivecheck.mjs            # cek titik bom/zona di 6 map: bebas nav & jarak spawn
node tools/modebotprobe.mjs --mode bom --sec 40   # probe bot objektif tanpa intervensi pemain
node tools/contacttest.mjs               # waktu kontak pertama saat pemain diam di spawn
node tools/perfbench.mjs --map kampung --quality sedang   # benchmark FPS tempur
node tools/mapshot.mjs                   # tangkapan layar HUD semua map
node tools/aimshot.mjs                   # ADS & scope
node tools/weaponshot.mjs                # tampilan hip/ADS kelima senjata
node tools/locktest.mjs                  # pointer lock, jeda, lanjut
node tools/feedbacktest.mjs              # killfeed, papan skor, akhir babak alami
```

Skrip QA memakai `playwright-core` + Google Chrome yang terpasang. Argumen `--w`, `--h`, `--out` tersedia pada `qa.mjs`.

### Parameter URL berguna

| Parameter | Fungsi |
| --- | --- |
| `?map=kampung` | Memilih medan awal (`kampung`, `sawah`, `stasiun`, `pasar`, `perkotaan`, `industri`) |
| `?mode=bom` | Memilih mode saat autostart: `operasi`, `bom`, atau `wilayah` |
| `?autostart=1` | Langsung mulai operasi tanpa menu |
| `?weapon=pm2` | Senjata utama saat autostart |
| `?difficulty=veteran` | Kesulitan saat autostart |
| `?quality=rendah` | Paksa kualitas grafis |
| `?forceinput=1` | Aktifkan input tanpa pointer lock (untuk otomasi) |
| `?qa=1` | Matikan transisi CSS agar tangkapan layar deterministik |

## Kesiapan Versi PC

- Build `dist/` sepenuhnya statis, tidak membutuhkan backend, dan memakai path relatif.
- Bungkus dengan **Tauri** (ringan, ±5–10 MB) atau **Electron**; cukup arahkan ke `dist/index.html` dengan server lokal/`file://` yang diizinkan.
- Seluruh logika gameplay berada di `src/game/` dan tidak bergantung pada framework UI, sehingga mudah ditambah:
  - dukungan gamepad & rebinding tombol,
  - mod multi-pemain (transport WebSocket/WebRTC + otoritas host),
  - mode/objektif tambahan di luar tiga mode yang sudah ada dan editor loadout,
  - penyimpanan profil berbasis akun.
- Saat ini **belum ada multiplayer**; semua lawan dan sekutu adalah bot lokal.

## Aset & Lisensi Pihak Ketiga

- **Tidak ada aset seni/audio eksternal.** Seluruh geometri, tekstur, model tentara, viewmodel senjata, ikon SVG, siluet senjata, peta, partikel, dan suara dihasilkan dari kode di repositori ini.
- Font yang dibundel melalui paket npm: **Barlow**, **Barlow Condensed**, **IBM Plex Mono** (Fontsource; SIL Open Font License 1.1).
- **Three.js** (MIT) untuk rendering WebGL 2; **Vite** (MIT) untuk build; **Playwright** (Apache-2.0) untuk pengujian.
- Nama operasi, faksi, tokoh, dan senjata dalam game adalah fiksi universe permainan. Kemiripan dengan produk atau institusi nyata hanya bersifat inspiratif; tidak ada logo atau materi berhak cipta pihak ketiga yang digunakan.

Detail lisensi dependensi: lihat [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## Keterbatasan yang Diketahui

- Bot belum memiliki granat (hanya pemain).
- Bot sudah bisa menanam/menjinakkan bom, menjaga situs, dan merebut zona, tetapi koordinasinya masih sederhana: belum ada komunikasi antar-bot, perintah taktis dari pemain, atau pembagian peran yang dinamis.
- Kontrol dioptimalkan untuk keyboard + mouse desktop; tata letak sempit sudah dibuat responsif, tetapi belum ada kontrol sentuh khusus.
- Tidak ada penyimpanan cloud, akun, atau multiplayer.
- Efek suara bergantung pada kebijakan autoplay browser; audio baru aktif setelah interaksi pertama (klik tombol atau keyboard).
- Skrip QA memerlukan Google Chrome terpasang dan koneksi ke dev server lokal (kecuali `npm test` yang mandiri).

---

Dibuat sebagai versi web awal **DIPLOMASI GAGAL** — siap dimainkan, siap dikembangkan ke PC.
