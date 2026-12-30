# motion-iklan-produk

Skill untuk [Claude Code](https://code.claude.com) yang membuat **video iklan produk 3D** lewat kode, dengan Remotion dan three.js.

![Contoh adegan](references/contoh.jpg)

Semua gambar di atas digambar kode: tidak ada foto, kamera, atau gambar AI.

Kirim satu video referensi dan sebutkan produknya. Claude menyusun konsep per detik, menunjukkan gambar diam, lalu preview bersuara, dan baru merender versi penuh sesudah kamu setuju.

## Yang bisa dibuat

- Produk 3D dari foto kemasan, atau dibentuk dari nol dengan tekstur PBR
- Produk dibongkar per lapis sambil berputar 360 derajat, lengkap dengan nama bagiannya
- Api, ledakan, remah, asap, dan lantai yang memantul
- Teks dan logo 3D
- Potongan dan efek suara yang jatuh di ketukan lagu

## Yang dibutuhkan

- Claude Code
- Node.js 18 ke atas, Python 3.10 ke atas, dan Google Chrome
- Kartu grafis, termasuk yang bawaan prosesor. RAM 16 GB disarankan

Sudah diuji di Windows 11; Mac dan Linux belum.

## Pasang

Unduh atau clone repo ini ke folder skill Claude Code dengan nama `motion-iklan-produk`:

- Windows: `%USERPROFILE%\.claude\skills\motion-iklan-produk`
- Mac dan Linux: `~/.claude/skills/motion-iklan-produk`

Lalu, dari folder itu:

```
pip install -r requirements.txt
```

Buka sesi Claude Code baru, lalu coba: *"bikin video iklan kaya gini"* sambil mengirim video referensinya.

## Mencoba contohnya tanpa Claude

```
python scripts/siapkan.py ../iklan-pertama
```

```
cd ../iklan-pertama
```

```
npm install
```

```
npx remotion studio src/index.ts
```

## Isi

| Folder | Isi |
|---|---|
| `SKILL.md` | alur kerja dan standar yang dibaca Claude |
| `references/mesin.md` | cara memakai mesin 3D, bahan PBR, dan suara |
| `proyek/src/mesin/` | mesin yang dipakai ulang untuk produk apa pun |
| `proyek/src/contoh/` | contoh jadi: iklan burger 19 detik |
| `scripts/` | tekstur, huruf 3D, kemasan dari foto, tempo lagu, campuran suara, pemeriksaan |

Repo ini tidak berisi lagu, efek suara, font, atau logo merek. Pakai bahan yang memang boleh kamu pakai.

Remotion punya lisensi sendiri. Pemakaian oleh perusahaan bisa membutuhkan lisensi berbayar: lihat [remotion.dev/license](https://www.remotion.dev/license).

## Lisensi

[MIT](LICENSE) untuk isi repo ini. Bebas dipakai, diubah, dan dibagikan, asalkan teks lisensinya ikut disertakan.
