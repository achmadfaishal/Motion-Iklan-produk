---
name: motion-iklan-produk
description: Membuat video iklan atau promo produk dengan motion graphics 3D di Remotion + three.js - produk 3D dari foto kemasan atau dibentuk dari nol, tekstur PBR, api, ledakan, lantai yang memantul, produk dibongkar per lapis sambil berputar, teks 3D, logo 3D, potongan di ketukan lagu, efek suara, sampai MP4. Gayanya SELALU diambil dari video referensi yang pengguna berikan untuk iklan itu. Pakai skill ini setiap kali pengguna minta "bikin iklan", "video iklan kaya gini", "motion iklan", "promo produk", menyebut merek atau produk yang mau dibuatkan motion, atau mengirim video referensi iklan plus nama produk, juga saat minta revisi iklan yang dibuat dengan skill ini, walaupun nama skill-nya tidak disebut. Bukan untuk mengedit rekaman orang ngomong.
---

# Motion iklan produk

Hasilnya MP4 yang digambar penuh lewat kode: Remotion mengatur waktu, teks, dan render; three.js menggambar benda 3D; Python membuat tekstur dan suara.

Kalau ada `LOKAL.md` di folder skill ini, baca dulu: isinya alamat proyek dan perintah yang benar untuk komputer itu.

Ngobrol dengan bahasa yang dipakai pengguna.

## Gaya datang dari referensi

Tiap iklan mengikuti video referensi yang pengguna kirim **untuk iklan itu**. Belum ada? Minta. Kalau pengguna bilang terserah, tawarkan dua atau tiga arah dan biarkan mereka memilih. Contoh burger di `proyek/` menunjukkan **mesinnya**; jangan jadikan warna, huruf, atau susunannya gaya baku untuk produk lain.

Tiru tekniknya, bukan merek, logo, orang, atau footage di referensinya.

## Tanya dulu, baru render

Render memakan waktu puluhan menit, jadi ada empat titik berhenti. Di tiap titik, tunggu jawaban pengguna:

1. **Konsep per detik:** tabel adegan, teks, dan suara, plus rasio, durasi, dan bahan yang dibutuhkan.
2. **Gambar diam** semua adegan dalam satu lembar bernomor. Untuk produk yang dibentuk dari nol, kirim gambar produknya dulu.
3. **Preview** kecil lengkap dengan suara.
4. **Render penuh.**

## Alur

`S` = folder `scripts` skill ini. `P` = folder proyek iklan.

| # | Langkah | Perintah |
|---|---|---|
| 1 | Bedah referensi | lembar frame merata, letak potongan, warna latar, hentakan suara (`references/mesin.md`) |
| 2 | Ukur lagu | `python S/tempo.py lagu.mp3`, lalu dengan BPM yang dipilih: `python S/tempo.py lagu.mp3 105` |
| 3 | Konsep, tunggu setuju | |
| 4 | Proyek baru | `python S/siapkan.py P`, lalu `npm install` di P sesudah pengguna setuju mengunduh paketnya |
| 5 | Produk dan adegan | tulis di `P/src/<nama>/`, tiru `src/contoh/`. **Baca `references/mesin.md` dulu** |
| 6 | Gambar diam | `node lembar.mjs KOMPOSISI out/cek 1.5,3.5,8.9 0.4`, lalu `python S/label.py out/cek lembar.jpg 5 "Hook|Muter|..."` |
| 7 | Suara | tulis `suara.json`, `python S/campur.py suara.json campuran.wav` |
| 8 | Preview | `npx remotion render src/index.ts KOMPOSISI out/preview.mp4 --props=preview.json --scale=0.5 --muted --crf=18`, lalu `python S/gabung.py` |
| 9 | Render penuh | sama, dengan `--scale=0.75 --crf=12` (1080x1920) dan tanpa `--props` |
| 10 | Cek, kirim | `python S/cek_video.py HASIL.mp4 lembar.jpg`, `gabung.py ... --upload` untuk versi kecil |

Perubahan suara saja tidak butuh render ulang: ulangi langkah 7 dan `gabung.py`.

Jalankan render di belakang dan sebutkan perkiraan waktunya. Patokan di laptop dengan grafis bawaan: 1.131 frame butuh sekitar 6 menit untuk preview dan 25 menit untuk 1080p.

## Memilih cara membuat produknya

- **Kemasan, kaleng, kotak:** pakai fotonya. Itu selalu lebih meyakinkan daripada menggambar ulang. `python S/kemasan.py FOTO.png P/public/kemasan`, lalu `Bungkus` di `mesin/Kemasan.ts`.
- **Makanan dan benda tanpa kemasan:** bentuk dari rumus dengan `mesin/Bahan.ts`. Butuh tiga hal sekaligus: tonjolan yang benar-benar ada di bentuknya, tekstur PBR, dan warna yang berubah menurut letaknya. Kalau salah satunya kurang, hasilnya seperti mainan plastik.
- **Orang, tangan, cairan rumit:** bilang terus terang bahwa ini sulit di 3D. Tawarkan video AI buatan pengguna (siapkan prompt-nya) atau ganti adegannya.

## Standar

- 1080p 60 fps kecuali diminta lain. Kalau ada footage, fps hasil = 2x fps footage.
- Selingi adegan produk dengan adegan teks. Produk yang memenuhi layar terus-menerus cepat membosankan.
- Warna hanya di **kata kunci**, dipilih menurut nadanya; kata pengantarnya putih.
- Tidak ada benda menembus benda lain, gambar dobel atau buram, teks terpotong atau menyentuh benda, dan getar.
- Gerak pakai easing dan bervariasi. Teks selalu punya animasi masuk yang kelihatan.
- Potongan jatuh di ketukan. Kalau lagunya punya bagian kosong, taruh momen yang suaranya mau berdiri sendiri di situ (desis, gigitan, sobekan).
- Whoosh cukup beberapa kali. Efek jatuh saat benda mendarat, bukan saat mulai bergerak.
- Lagu berhenti di satu hentakan, bukan dipudarkan panjang.
- Lihat juga frame di tengah gerakan, bukan cuma saat diam.

## Izin, merek, dan kejujuran

- Unduhan (logo, lagu, paket) hanya sesudah pengguna setuju, dengan nama file, sumber, dan ukurannya.
- Merek orang lain: pasang tulisan "konsep iklan, bukan iklan resmi", jangan membuat klaim yang tidak benar tentang produknya, dan jangan memakai logo seolah kerja sama resmi.
- Cantumkan kredit lagu, dan ingatkan label konten AI kalau ada adegan buatan AI.
- Claude tidak bisa mendengar. Bilang bahwa suara hanya diukur, dan minta pengguna mendengarkan.
- Jangan mengunggah ke mana pun kecuali diminta.
