# Mesin 3D dan cara memakainya

Isi: [Membedah referensi](#membedah-referensi) · [Waktu](#waktu) · [Kerangka adegan](#kerangka-adegan) · [Alat](#alat) · [Bahan PBR](#bahan-pbr) · [Kemasan dari foto](#kemasan-dari-foto) · [Contoh adegan](#contoh-adegan) · [Teks](#teks) · [Suara](#suara) · [Jebakan](#jebakan)

## Membedah referensi

Buat lembar 16 sampai 36 frame merata, hitung beda antar-frame untuk menemukan potongan, lalu catat dan jadikan patokan:

- urutan adegan dan lama tiap adegan
- warna latar, arah cahaya, seberapa gelap
- gerak kamera, kecepatan, transisi
- huruf, letak teks, cara teksnya masuk
- hentakan suara dan bagian yang hening

## Waktu

Semua waktu ditulis dalam ketukan: `KETUK = 60 / BPM`. `URUTAN` di `contoh/Adegan.ts` berisi `[nama, ketukan mulai, pembuat adegan]`, dan `t` di dalam adegan mulai dari 0. Kalau lagunya ganti, cukup BPM dan angka ketukannya yang diubah.

`tempo.py` bisa menebak kelipatan yang salah pada lagu sinkopasi (157 atau 131 padahal 105). Bandingkan calonnya dengan letak hentakan bass yang berulang, dan cari bagian lagu yang kosong lalu masuk keras: itu tempat terbaik untuk momen utama.

## Kerangka adegan

```ts
const adegan = (j: Juru): Adegan => {
  const p = buatPanggung(j.env, { tengah: "#3a332d", antara: "#1d1815", tepi: "#090706" });
  // buat benda sekali di sini, tambahkan ke p.scene
  return { ...p, bloom: 0.1, set: (t) => {
    // atur letak semua benda dan kamera untuk detik t
    return { fokus: jarakKeBenda, bukaan: 0.05 };
  } };
};
```

`set` harus murni: hasilnya hanya bergantung pada `t`. Tiap frame digambar 8 sampai 32 kali dengan `t`, titik lensa, dan lampu yang sedikit berbeda, lalu digabung. Dari situlah blur gerak, fokus lensa, tepi halus, dan bayangan lembut datang. Jadi jangan pakai `Math.random`; pakai `acak(benih)`.

Kamera berlensa 30 derajat. Lebar yang terlihat di jarak `z` pada 9:16 = `z * 0.301`, tingginya `z * 0.536`.

## Alat

| File | Isi |
|---|---|
| `mesin/Alat.ts` | `jepit`, `campur`, `halus`, `acak`, `kata3D` (tiap huruf bisa digerakkan sendiri), `buatPanggung`, `Juru`, `Butir` (ribuan remah atau percikan) |
| `mesin/Bahan.ts` | `muatPeta`, `bahan` (PBR), `putar` (bentuk bubut), `kisi` (permukaan bebas), `fbm`, `butiran` |
| `mesin/Lantai.ts` | `lantai(W, H)`: lantai batu dengan pantulan datar sungguhan, buramnya mengikuti kasar batunya |
| `mesin/Api.ts` | `api` (lidah api), `percik` (bara naik) |
| `mesin/Logo.ts` | `logo3D(svg, lebar)`: jalur pertama jadi alas, sisanya timbul. Teks di SVG harus sudah jadi path |
| `mesin/Kemasan.ts` | `muatKemasan`, `Bungkus` (kemasan plastik yang bisa menggembung dan disobek) |
| `mesin/Tumpuk.ts` | `tumpuk`: benda pipih ditumpuk tanpa saling menembus |

`new Juru(canvas, W, H, hangat)`: `hangat` 1 cocok untuk warna oranye dan cokelat, 0 untuk warna netral.

## Bahan PBR

`python scripts/tekstur.py FOLDER` membuat enam set (kulit, remah, daging, daun, besi, batu), masing-masing warna, normal, dan AO + kasar + tinggi, sambung di semua sisi. Tambahkan set baru dengan meniru salah satu fungsinya.

```ts
bahan({
  kunci: "nama-unik", clearcoat: 0.5, tembus: 0.05,
  peta: [{ nama: "daging", skala: 0.85, warna: 0.95, relief: 0.95, kasar: 0.9, celah: 1 }],
  kode: `float a=fb(p*4.);w=mix(${w3("#8a5a45")},${w3("#b98a70")},a);ks=.5;`,
})
```

- `kode` adalah GLSL: `p` letak titik, `nn` arah permukaan. Isi `w` (warna), `h` (tonjolan halus), `ks` (kasar), `ny` (nyala), `b0` / `b1` (kuatnya peta pertama dan kedua).
- `tembus` memberi sedikit cahaya dari dalam. Penting untuk sayuran, keju, dan roti.
- `celah: 0` untuk benda mulus (keju, tomat); kalau tidak, bayangan pori muncul sebagai bintik kotor.
- Tiap `kunci` harus unik, karena shader disimpan menurut nama itu.
- `butiran()` di `putar` mendorong titiknya sungguhan. Itu yang membuat daging terlihat bergumpal, bukan sekadar bergambar.

## Kemasan dari foto

Fotonya lurus dari depan, tajam, PNG transparan. Sesudah `kemasan.py`:

```ts
const { tex, tepi } = await muatKemasan("kemasan");
const b = new Bungkus(tex, tepi);
b.set(0, 0);      // utuh
b.set(0.6, 1);    // mulut terbuka, strip atas lepas
```

## Contoh adegan

| Adegan | Teknik |
|---|---|
| `hook` | kata 3D per ketukan, kamera mengejar, huruf pecah |
| `muter` | produk jatuh sambil berputar ke lantai yang memantul |
| `panggang` | benda jatuh, api menyambar, lalu mental ke atas sebagai sambungan |
| `pisah` | produk dibongkar per lapis sambil berputar 360 derajat, nama bagian menempel di lapisannya, lalu menutup dari bawah |
| `kata` | tiga kata 3D, satu per ketukan, masing-masing ditemani bagian produknya |
| `ledak` | produk menembus ledakan api, remah, dan tetes saus |
| `logo`, `penutup` | logo 3D dengan cahaya menyapu, lalu produk dan ajakan |

Di `pisah`, keadaan lapisannya dihitung oleh fungsi murni (`susunDi`, `kameraPisah`) supaya teks di Remotion bisa bertanya letaknya lewat `letakLapis(t, i)`.

## Teks

Teks datar digambar Remotion di atas kanvas (`contoh/Iklan.tsx`): `Naik` memunculkan huruf satu per satu dari balik garis, `JUDUL` mengatur judul dua baris tiap adegan. Di atas gambar terang, isi `gelap` supaya ada gradasi di belakangnya. Isi penting di antara 6% dan 87% lebar layar, karena sisi kanan TikTok penuh tombol.

Huruf 3D berasal dari `src/huruf.json`, dibuat `huruf.py` dari font di komputer itu. Jangan sebarkan file itu kalau lisensi font-nya tidak membolehkan.

## Suara

Tulis `suara.json` (contoh: `references/suara.contoh.json`), waktunya dalam ketukan yang sama dengan adegannya. `campur.py` melaporkan efek yang mungkin ketutup lagu. Patokan: benda utama mendarat -1 sampai -5 dB, teks -8 sampai -13, suasana -13 sampai -17.

Efeknya boleh rekaman berlisensi atau buatan sendiri.

## Jebakan

Semuanya pernah terjadi:

- **Permukaan terbalik:** yang terlihat bagian dalamnya. Balik urutan titik segitiga di `kisi`, atau arah profilnya.
- **Api jadi putih:** beberapa lapis api menjumlah sampai lewat batas. Turunkan warnanya, bukan bloom-nya.
- **Teks kuning di atas api tenggelam:** redupkan apinya di adegan itu, atau beri gradasi gelap.
- **Lapisan renggang waktu ditumpuk:** cek tiap lapisan dari samping. Benda yang bersandar miring lebih rapat daripada yang ditumpuk rata.
- **Ujung benda panjang menembus tetangganya:** lihat dari dekat dan dari beberapa sudut putar, bukan hanya dari depan.
- **Benda bertumpuk acak:** pakai `tumpuk`, jangan taruh dengan tangan.
- **Tab render macet di awal:** `lembar.mjs` menggambar satu dulu, lalu mengulang yang gagal.
- **Memori habis:** turunkan `--concurrency`.
