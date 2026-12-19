# Guide O2 (Tim Frontend): Home, Composer, Explore (branch `feat/fe-home`)

Baca `00_urutan_merge.md` dulu. **"ref"** = repo beta (`../ref`). Path relatif terhadap root repo.
Cakupan: **Phase 3** (Home timeline, Composer) dan **Phase 4** (Explore).

**Mulai setelah M1 selesai** (O1 sudah merge fondasi, stub halaman, dan `ComposerDialog` stub). Sebelum mulai:
```bash
git checkout main && git pull
git checkout -b feat/fe-home
```
Untuk uji penuh, jalankan server dari `main` (`cd server && npm run dev`) dan MongoDB lokal. Pakai akun internal hasil daftar di O1-6.

Setiap commit:
```bash
cd client
npm run typecheck && npm run lint && npm run dev
```

---

## Commit 1: `feat(client): LinkCard, PostItem, dan halaman Home`  (Phase 3)

**Butuh:** M1 (O1-5). **Uji data butuh:** O5-2 (endpoint posts) di `main`.

**Salin dari ref (timpa stub `Home.tsx`):**
- `client/src/components/LinkCard.tsx`
- `client/src/components/PostItem.tsx` (mengekspor `PostTypeIcon` dan `PostItemSkeleton`, dipakai O3 dan Composer)
- `client/src/pages/Home.tsx`

**Cek:**
- Tanpa data posting: tampil `EmptyState` "Belum ada karya". Server mati: tampil state error + tombol "Coba lagi".
- Layar ≥1200px (sidebar kolaps): `LeftRail` + timeline + `RightRail`. 940 sampai 1199px: timeline + `RightRail`. <940px: timeline saja, maks 600px, di tengah. **Buka sidebar** → rail menyesuaikan lebar area utama (bukan lebar layar).
- Chip prodi: klik `#IF` memfilter, klik lagi membatalkan; "Semua" mereset.
- Internal: ada pill "Bagikan proyekmu…" di atas timeline (klik belum membuka apa-apa, Composer asli di commit 2). Eksternal dan tamu **tidak** melihat pill.
- Tamu: klik like/komentar/simpan/bagikan atau judul → muncul `LoginPrompt` dengan judul sesuai aksi.
- Setelah O5-2 merge dan ada postingan (buat lewat commit 2): baris postingan tampil (judul, deskripsi, badge tipe, tag, media, link card), tombol "Muat lebih banyak" muncul bila >12.

---

## Commit 2: `feat(client): Composer dialog (buat dan edit postingan)`  (Phase 3)

**Butuh:** commit 1. **Uji penuh butuh:** O5-2 (create/update), Cloudinary dev di `server/.env`.

**Salin dari ref (timpa stub):**
- `client/src/components/ComposerDialog.tsx`
- `client/src/hooks/useDebounce.ts`

**Apa ini:** Composer adalah dialog untuk membuat dan mengedit postingan. Ia mengirim form (teks + file) lewat `createPostApi` (**Axios**) ke server; server menerima file dengan **Multer** lalu menyimpannya di **Cloudinary** (layanan penyimpanan foto/video/PDF) dan hanya menyimpan URL-nya. Tombol ✨ memanggil **Gemini** (AI Google) di server untuk membuat draf; AI tidak pernah memposting sendiri. `useDebounce` menunda pencarian kolaborator 250 ms agar tidak memanggil server di setiap ketikan.

**Cek (login sebagai internal):**
1. Klik **+ Posting** (sidebar) atau pill di Home → dialog terbuka (phone: layar penuh, tombol "Posting" di kanan atas, toolbar menempel di bawah).
2. Tombol Posting **nonaktif** sampai judul + deskripsi + (lampiran atau link) terisi. Pesan validasi muncul setelah ada input.
3. **Tipe diturunkan otomatis** (badge "Aplikasi/Foto/Video/Paper" tampil setelah ada lampiran/link):
   - hanya link GitHub → **Aplikasi**
   - 1 PDF → **Paper**
   - 1 video → **Video**
   - gambar saja → **Foto**
   - gambar + link → **Aplikasi** (link menang atas gambar)
4. Satu jenis lampiran per postingan: pilih PDF lalu gambar → muncul hint "Satu jenis lampiran per postingan". Maksimal 4 gambar.
5. Link: hingga 3 baris, URL `javascript:` ditolak, link duplikat ditolak.
6. Tag prodi otomatis dari prodi kamu (chip terkunci dengan ikon gembok); tag bebas maksimal 5, huruf kecil/angka/`_`.
7. Tutup dengan input terisi → `ConfirmDialog` "Buang perubahan?".
8. Setelah Posting: toast "Postingan dibagikan", dialog tertutup, posting muncul paling atas di Home.
9. Menu `⋯` pada postingan sendiri → **Edit**: dialog terisi, lampiran terkunci (tidak ada tombol klip). Menyimpan memperbarui postingan.
10. **Fitur yang aktif setelah backend M7** (jangan dianggap bug sebelumnya): panel AI ✨ (butuh O5-6) dan pencarian kolaborator (butuh O4-7). Sebelum itu, AI menampilkan toast "AI sedang tidak tersedia" dan daftar kolaborator kosong; form tetap utuh.

---

## Commit 3: `feat(client): halaman Explore (masonry, filter, pencarian)`  (Phase 4)

**Butuh:** commit 2. **Uji penuh butuh:** O5-3 (endpoint search) di `main`.

**Salin dari ref (timpa stub `Explore.tsx`):**
- `client/src/hooks/useColumns.ts`
- `client/src/components/MasonryGrid.tsx`
- `client/src/components/PostTile.tsx`
- `client/src/pages/Explore.tsx`

**Cek:**
- `/explore` tanpa query menampilkan semua postingan terbaru; **tidak ada** teks jumlah hasil. Ketik di kotak cari (jeda 300 ms) → muncul "N hasil".
- URL ikut berubah: `/explore?q=...&type=...&tags=if,dk`. Buka URL itu langsung di tab baru → filter terpasang.
- Cari judul (sebagian kata, huruf besar/kecil bebas) dan cari tag (`#if` atau `if`). Chip prodi multi-pilih (cocok dengan **salah satu** tag).
- Tab tipe (Semua, Aplikasi, Foto, Video, Paper) memfilter.
- Kolom masonry: 2 (<560px), 3 (560 sampai 899px), 4 (≥900px) mengikuti **lebar container**, termasuk saat sidebar dibuka/ditutup. "Muat lebih banyak" **tidak memindahkan** tile yang sudah ada.
- Tile tanpa gambar (link-only/PDF) berlatar `--hi` dengan ikon besar + judul. Hover desktop menampilkan overlay judul + jumlah suka/komentar.
- Hasil kosong → `EmptyState` "Tidak ada hasil". Tamu klik tile → `LoginPrompt` "Lihat detail postingan".
- Link di sidebar kanan (`#SI` dll. di Home) membuka `/explore?tags=si`.

> ✅ **M4 (bagian frontend) selesai.**

---

## Catatan

- Jangan mengubah `PostItem`/`LinkCard` tanpa kabar ke O3: `PostDetail` dan `Profile` (O3) memakainya.
- Teks baru? Minta O1 menambahkan ke `lib/constants.ts`. Jangan hard-code string.
- Semua teks pengguna dirender sebagai **teks biasa**, bukan HTML.
