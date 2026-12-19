# Guide O3 (Tim Frontend): Detail, Profil, Notifikasi, Pengaturan, Deploy (branch `feat/fe-detail-profil`)

Baca `00_urutan_merge.md` dulu. **"ref"** = repo beta (`../ref`). Path relatif terhadap root repo.
Cakupan: **Phase 5** (Post Detail + interaksi), **Phase 6** (Notifikasi, Profil, Pengaturan), **Phase 7** (uji kolaborasi/AI/repo), **Phase 8** (deploy Vercel + uji akhir).

> Pembagian ini memindahkan **Post Detail** ke Phase 5 (bukan Phase 3) karena halaman itu paling banyak memakai like, komentar, share, simpan.

**Mulai setelah M1 selesai.** Commit 1 butuh `PostItem` dan `LinkCard` buatan O2 (O2-1) di `main`, jadi kerjakan setelah itu (sambil menunggu, baca kode ref).
```bash
git checkout main && git pull
git checkout -b feat/fe-detail-profil
```
Setiap commit:
```bash
cd client
npm run typecheck && npm run lint && npm run dev
```

---

## Commit 1: `feat(client): halaman Post Detail (komentar, like, share, simpan)`  (Phase 5)

**Butuh:** O2-1 (`PostItem`, `LinkCard`) di `main`. **Uji penuh butuh:** O5-4 (interaksi) di `main`.

**Salin dari ref (timpa stub):** `client/src/pages/PostDetail.tsx`

**Cek (login internal, ada minimal 1 postingan):**
1. Klik judul postingan di Home → `/post/:id`, header "Postingan" dengan panah kembali.
2. Tampil: penulis, judul, deskripsi penuh, badge tipe + tag, media (tidak dipotong), link card, tanggal lengkap, baris aksi.
3. **Like** toggle (ikon terisi + jumlah naik/turun). **Share** menyalin link, toast "Tautan disalin", jumlah share naik. **Simpan** toggle + toast.
4. **Komentar:** tulis → Kirim → muncul paling atas. Menu `⋯` hanya pada komentar sendiri → `ConfirmDialog` → hapus.
5. Postingan dengan **link GitHub publik**: kartu "Repo GitHub" menampilkan nama, deskripsi, bahasa, stars, forks (butuh O5-6; sebelumnya tampil "Info repo tidak tersedia", itu normal).
6. **Tamu** (logout, buka link `/post/:id` langsung): tampil read-only; semua tombol aksi dan kotak komentar ("Masuk untuk berkomentar") memunculkan `LoginPrompt`.
7. ID tidak ada → `EmptyState` "Postingan tidak ditemukan".
8. Akun lain (eksternal) bisa like/komentar/share/simpan, **tidak** ada menu edit/hapus pada postingan orang lain.

> ✅ **M5 (bagian frontend) selesai.**

---

## Commit 2: `feat(client): halaman Notifikasi`  (Phase 6)

**Butuh:** commit 1. **Uji penuh butuh:** O4-6 (notifikasi backend) di `main`.

**Salin dari ref (timpa stub):** `client/src/pages/Notifications.tsx`

**Cek (pakai 2 akun, mis. di jendela incognito):**
1. Akun B menyukai dan mengomentari postingan akun A → akun A melihat **badge angka** di ikon bell (header phone) / item Notifikasi (sidebar).
2. `/notifications`: baris dengan titik biru (belum dibaca), klik baris → ditandai dibaca + membuka postingan.
3. "Tandai semua dibaca" menghapus badge. Di lebar <400px tombol jadi ikon saja dan **tidak menimpa judul** (uji sampai 320px).
4. Menyukai postingan sendiri **tidak** membuat notifikasi. Tamu membuka `/notifications` → `EmptyState` dengan tombol Masuk.

---

## Commit 3: `feat(client): profil (header, tab, pin, tersimpan, kolaborasi)`  (Phase 6)

**Butuh:** commit 1, O2-1. **Uji penuh butuh:** O4-5 (users), O5-4 (saved), O5-5 (pin) di `main`.

**Salin dari ref (timpa stub):**
- `client/src/components/ProfileHeader.tsx`
- `client/src/components/ProfileTabs.tsx`
- `client/src/pages/Profile.tsx`

**Cek:**
1. `/profile/:id` (klik nama penulis atau avatar di tab bar): banner `--soft`, avatar menimpa banner, nama, `#PRODI · Universitas Multi Data Palembang`, "Bergabung <bulan tahun>", jumlah Postingan/Kolaborasi, bio.
2. **Profil sendiri (internal):** tab Postingan, Tersimpan, Kolaborasi + tombol "Edit profil" (ke `/settings`). **Profil internal orang lain:** hanya Postingan dan Kolaborasi. **Eksternal:** profil sendiri hanya tab Tersimpan; profil eksternal orang lain menampilkan "Pengguna eksternal belum memiliki postingan".
3. **Pin:** menu `⋯` → "Sematkan" → postingan naik ke atas dengan label "Disematkan". Sematkan postingan lain → `ConfirmDialog` "Ganti postingan yang disematkan?" ("Ya" mengganti). "Lepas sematan" bekerja. Hapus postingan yang disematkan → sematan hilang.
4. **Tersimpan:** simpan beberapa postingan lalu buka tab → muncul; tab ini **tidak terlihat** di profil orang lain. Kosong → "Belum ada postingan tersimpan".
5. **Kolaborasi:** muncul setelah ada postingan orang lain yang menandai kamu (butuh O4-7 untuk memilih kolaborator di Composer; sebelum itu tab kosong, normal).
6. ID tidak ada → "Profil tidak ditemukan". Tamu bisa melihat profil, aksi membuka `LoginPrompt`.

---

## Commit 4: `feat(client): halaman Pengaturan (profil, avatar, akun, keluar)`  (Phase 6)

**Butuh:** commit 3. **Uji penuh butuh:** O4-5 (`PATCH /users/me`) di `main`, Cloudinary dev.

**Salin dari ref (timpa stub):** `client/src/pages/Settings.tsx`

**Cek:**
1. Tab **Profil**: ubah nama, bio (maks 200), unggah avatar (JPG/PNG/WebP ≤5 MB) → toast "Perubahan disimpan". Avatar baru langsung berubah **di mana-mana** (sidebar, mini profil, postingan lama, komentar) tanpa refresh.
2. **Prodi read-only** (badge `#IF` + hint "Program studi mengikuti NPM"). Akun eksternal **tidak** punya baris prodi.
3. Tab **Akun**: email, peran (Internal/Eksternal), NPM (internal) read-only; tombol **Keluar** → kembali ke Beranda sebagai tamu, token terhapus.
4. Di phone, tombol tema ada di bar judul Pengaturan. Tamu membuka `/settings` → diarahkan ke `/login`.

> ✅ **M6 (bagian frontend) selesai.**

---

## Commit 5: `test(client): uji kolaborasi, AI draft, dan info repo (Phase 7)`  (Phase 7)

**Butuh:** O5-6 dan O4-7 (backend M7) di `main`. Tidak ada file baru kecuali ada bug yang harus diperbaiki.

**Skenario (2 akun internal berbeda prodi, mis. IF `…2428250001` dan DK `…2428280002`):**
1. **Kolaborator:** Composer → ikon `user-plus` → cari nama akun B → pilih. Chip prodi **#DK otomatis muncul (terkunci)** di samping #IF. Hapus kolaborator → #DK hilang. Tambah #DK manual → tetap ada walau kolaborator dihapus.
2. Setelah posting: akun B menerima notifikasi "menandai Anda sebagai kolaborator", postingan muncul di tab **Kolaborasi** profil B dan di Detail (chip kolaborator). Filter prodi #DK di Home/Explore menampilkan postingan itu.
3. **AI draft (ikon ✨):** tulis konteks 10 sampai 500 karakter → "Buat draf" → judul, deskripsi, tag terisi (tanpa tag prodi). Jika form sudah terisi, ada `ConfirmDialog` "Timpa isi yang ada?". Draf **tidak** diposting otomatis. `GEMINI_API_KEY` kosong → toast "AI sedang tidak tersedia", form tidak berubah.
4. **Repo GitHub:** postingan dengan link `https://github.com/<owner>/<repo>` publik → kartu info di Detail. Repo privat/salah → "Info repo tidak tersedia" tanpa crash.

Tulis hasil uji di deskripsi PR. Bug di file orang lain → lapor ke pemiliknya (lihat `00_urutan_merge.md`), jangan ubah sendiri.

> ✅ **M7 (bagian frontend) selesai.**

---

## Commit 6: `chore(client): konfigurasi deploy Vercel dan README client`  (Phase 8)

**Butuh:** M7.

**Apa ini:** **Vercel** adalah hosting untuk frontend. Karena aplikasi ini satu halaman (SPA) dengan react-router, setiap URL harus dikembalikan ke `index.html`; kalau tidak, refresh di `/explore` menghasilkan 404. File `vercel.json` di bawah mengatur itu. `VITE_API_URL` diisi alamat **Railway** (hosting backend) supaya Axios di production memanggil server yang benar, dan backend perlu tahu alamat Vercel lewat `CLIENT_URL` agar **CORS** mengizinkannya.

`client/vercel.json` (agar refresh di `/post/:id`, `/explore` dan sebagainya tidak 404 karena BrowserRouter):
```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```
`client/README.md`: cara menjalankan (`npm install`, `cp .env.example .env`, `npm run dev`), perintah (`typecheck`, `lint`, `build`, `preview`), variabel `VITE_API_URL`, dan catatan aturan scope (`mdp-expo.md`).

**Deploy Vercel (dengan PM):**
1. Import repo, **Root Directory = `client`**, Framework: Vite.
2. Environment variable: `VITE_API_URL` = `https://<domain-railway>/api`.
3. Setelah deploy, kirim URL Vercel ke O4 untuk diisi ke `CLIENT_URL` di Railway (CORS).
4. Uji `npm run build` dan `npm run preview` lokal lebih dulu: harus bersih tanpa error TypeScript.

**Cek:** buka URL Vercel, refresh di `/explore` dan `/post/<id>` (tidak 404), jalankan **checklist uji akhir** di `00_urutan_merge.md` di production.

> ✅ **M8 (bagian frontend) selesai. Proyek selesai.**
