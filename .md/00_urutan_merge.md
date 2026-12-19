# 00. Urutan Merge & Aturan Tim (BACA DULU, semua anggota)

Proyek: **MDP ExPo** (monorepo `client/` React + Vite + TS, `server/` Express + TS + MongoDB).
Tujuan: **setiap commit di `main` harus bisa dijalankan** (`npm run dev`), lulus `typecheck` dan `lint`, tanpa error import.

Kode lengkap tiap file ada di **repo beta** (`MDP-ExPo-Branch`, private). Di guide ini disebut **"ref"**.
Cara pakai ref: clone repo beta ke folder **di luar** repo baru, misalnya `../ref`, lalu salin file dengan **path yang sama**.

```bash
git clone <url-repo-beta> ../ref
```

> **Jangan disalin dari ref:** folder `legacy/`, `client/src/lib/mockData.ts`, `client/src/lib/mockAi.ts`, `client/src/App.css`, `client/src/assets/*`, `client/public/icons.svg`, `README.md` bawaan template Vite, dan **file `.env` apa pun**.

---

## ⚠️ PENTING: Keamanan kredensial (PM, lakukan sekarang)

Isi env production (password MongoDB, app password Gmail, secret Cloudinary, API key Gemini, token GitHub, secret GAS, JWT secret) sudah pernah **ditempel di chat/dokumen**. Anggap semuanya **bocor**:

1. **Rotasi semua**: ganti password user MongoDB Atlas, buat app password Gmail baru, regenerate API secret Cloudinary, buat API key Gemini baru, cabut dan buat ulang GitHub PAT, ganti `GAS_MAIL_SECRET` (dan update Apps Script), buat `JWT_SECRET` baru. Lalu update variabel di Railway.
2. `server/.env.example` di repo beta **berisi URI MongoDB asli**. Di repo baru, `.env.example` hanya boleh berisi **placeholder** (lihat bawah). Kalau repo beta pernah dibagikan, bersihkan riwayat git-nya atau anggap kredensial lama sudah hangus.
3. Kredensial **tidak boleh** lewat repo. Kirim ke anggota lewat chat pribadi / password manager, dan hanya yang perlu (Cloudinary dev).
4. `.gitignore` harus mengabaikan `.env`, `server/.env`, `client/.env`, `server/data/`.

---

## Setup lokal (semua anggota)

**Prasyarat**
- **Node.js 22.12+** (Vite 8 dan oxlint butuh `^20.19` atau `>=22.12`). Cek: `node -v`.
- **MongoDB** (tanpa Docker). Pilih salah satu:
  - **A. MongoDB Community Server** (disarankan). Unduh dari mongodb.com → Download → *MongoDB Community Server* (Windows: installer `.msi`, centang **"Install MongoDB as a Service"** dan **MongoDB Compass**). Setelah terpasang, MongoDB otomatis jalan di `mongodb://127.0.0.1:27017`. Cek: buka Compass → Connect → harus tersambung. Database `mdpexpo-dev` dibuat otomatis saat pertama dipakai.
  - **B. MongoDB Atlas (gratis, M0)** khusus **dev**, terpisah dari cluster production: buat cluster baru → Database Access: buat user dev sendiri → Network Access: izinkan IP kamu → *Connect* → *Drivers* → salin URI dan ganti `MONGODB_URI` di `server/.env` (nama database di akhir URI: `/mdpexpo-dev`). Setiap anggota sebaiknya punya database sendiri (atau nama database berbeda) supaya data uji tidak saling menimpa.

**`server/.env`** (salin dari `server/.env.example`, jangan di-commit)
```bash
cd server && cp .env.example .env
```
Isi `server/.env.example` di repo (hanya placeholder):
```text
# Mode aplikasi. "development" = OTP dicetak di terminal; "production" = OTP wajib dikirim lewat email.
NODE_ENV=development
# Port server API (frontend memanggil http://localhost:5000/api).
PORT=5000
# Alamat database MongoDB tempat semua data (user, post, komentar) disimpan.
MONGODB_URI=mongodb://127.0.0.1:27017/mdpexpo-dev
# Kunci rahasia untuk menandatangani token login (JWT). Siapa pun yang tahu kunci ini bisa memalsukan login.
JWT_SECRET=ganti-dengan-string-acak-minimal-32-karakter
# Berapa lama token login berlaku sebelum harus login ulang.
JWT_EXPIRES_IN=7d
# Alamat frontend yang diizinkan memanggil API (aturan CORS browser).
CLIENT_URL=http://localhost:5173

# --- Pengiriman email OTP. KOSONGKAN SEMUA di lokal: kode OTP dicetak di terminal server. ---
# SMTP_*: kirim email lewat server email biasa (mis. Gmail).
SMTP_HOST=
SMTP_PORT=
SMTP_USER=
SMTP_PASS=
# Nama + alamat pengirim yang tampil di email OTP.
MAIL_FROM=
# GAS_*: kirim email lewat Google Apps Script (skrip kecil di Google yang mengirim email atas nama kita).
GAS_MAIL_URL=
GAS_MAIL_SECRET=
# Brevo: layanan pengiriman email lewat API (alternatif SMTP).
BREVO_API_KEY=

# --- Cloudinary: layanan penyimpanan foto/video/PDF yang diunggah pengguna. ---
# Minta kredensial DEV ke PM lewat chat pribadi. Kosong = upload media menjawab 503 (post link-only tetap bisa).
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

# --- Opsional ---
# Gemini (AI Google): menulis draf judul/deskripsi/tag. Kosong = toast "AI sedang tidak tersedia", form tetap jalan.
GEMINI_API_KEY=
# Token GitHub: menaikkan batas request saat mengambil info repo (stars, forks). Kosong tetap bisa, hanya lebih cepat kena limit.
GITHUB_TOKEN=

# Domain email yang dianggap mahasiswa internal (boleh posting). Pisahkan dengan koma.
INTERNAL_EMAIL_DOMAINS=mhs.mdp.ac.id
# Endpoint kampus untuk mengecek NPM. Kosongkan di lokal; hanya dipakai di production.
NPM_LOOKUP_URL=
```
Buat `JWT_SECRET` acak:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

**`client/.env`**
```text
# Alamat API backend. Frontend memakai ini untuk memanggil server (lewat Axios).
VITE_API_URL=http://localhost:5000/api
```

---

## Menguji API dengan Postman / Thunder Client (Tim Backend)

Backend diuji lewat aplikasi, bukan command line. Pakai salah satu:
- **Thunder Client**: ekstensi di VS Code (cari "Thunder Client" di Extensions).
- **Postman**: aplikasi desktop dari postman.com.

**Setup sekali (sama untuk keduanya)**
1. Buat **Collection** bernama `MDP ExPo` dan simpan semua request di sana, dikelompokkan per area (Auth, Posts, Users, dst.).
2. Buat **Environment** `local` dengan variabel:

   | Variabel | Nilai |
   |---|---|
   | `baseUrl` | `http://localhost:5000/api` |
   | `tokenInt` | (kosong dulu; token akun internal) |
   | `tokenExt` | (kosong dulu; token akun eksternal) |

   Pilih environment itu sebagai aktif, lalu URL ditulis `{{baseUrl}}/posts`.
3. **Header login:** tab **Auth → Bearer** (Postman: *Authorization → Bearer Token*), isi `{{tokenInt}}` atau `{{tokenExt}}`. Tidak perlu menulis header `Authorization` manual.
4. **Body JSON:** tab **Body → JSON**; `Content-Type` diatur otomatis.
5. **Upload file / form:** tab **Body → Form** (Postman: *form-data*). Field teks diisi sebagai Text; field `media` / `avatar` diubah tipenya menjadi **File**. Field array seperti `links` dan `freeTags` ditulis sebagai teks JSON, misalnya `["https://github.com/..."]`.
6. **Query string:** isi di tab **Params** (jangan ditempel ke URL secara manual).

**Menyimpan token**
- Setelah `verify-otp` atau `login`, salin `data.token` dari response ke variabel `tokenInt` / `tokenExt` di Environment.
- Opsional (otomatis): Postman → tab **Tests** pada request login: `pm.environment.set("tokenInt", pm.response.json().data.token);`. Thunder Client → tab **Vars** → *Set Env Variable* dengan nilai dari `json.data.token`.

**Yang perlu diperhatikan**
- Setiap guide backend menulis **Method + URL + isi Body + hasil yang benar**; cocokkan status code (201, 400, 401, 403, 404) dan isi response.
- Uji **kasus gagal** juga: tanpa token (401), token eksternal pada endpoint internal (403), body tidak valid (400).
- Jangan commit export Collection/Environment yang berisi token asli. PM boleh membagikan export Collection **tanpa** nilai token.
- Daftar akun uji, OTP dibaca di terminal server (`[DEV OTP] ...`).

---

## Kamus singkat: apa itu dan untuk apa

Setiap kali guide menyuruh install sesuatu atau mengisi API key, penjelasannya ada di sini (dan diringkas lagi di langkahnya).

### Alat di komputer

| Nama | Untuk apa |
|---|---|
| **Node.js** | Menjalankan JavaScript/TypeScript di luar browser. Dipakai backend dan untuk menjalankan alat build frontend. |
| **npm** | Pengelola paket bawaan Node. `npm install` mengunduh semua paket di `package.json`; `npm run dev` menjalankan proyek. |
| **MongoDB** | Database tempat data disimpan (user, postingan, komentar, notifikasi). |
| **MongoDB Compass** | Aplikasi untuk melihat isi database secara visual (opsional, enak untuk cek data). |
| **Postman / Thunder Client** | Mengirim request ke API backend dan melihat response-nya, untuk menguji endpoint tanpa frontend. |
| **Git** | Menyimpan riwayat perubahan dan menggabungkan kerja 5 orang lewat branch + PR. |

### Paket frontend (`client/`)

| Paket | Untuk apa |
|---|---|
| **React** + **react-dom** | Library untuk membuat tampilan dari komponen (potongan UI yang bisa dipakai ulang). |
| **Vite** | Alat yang menjalankan server development dan membangun versi produksi dengan cepat. |
| **TypeScript** | JavaScript dengan tipe data, sehingga kesalahan (mis. salah nama field) ketahuan sebelum aplikasi jalan. `npm run typecheck` memeriksanya. |
| **Tailwind CSS** | Memberi gaya lewat class kecil di HTML (mis. `px-4 rounded-full`) tanpa menulis banyak file CSS. |
| **react-router-dom** | Pindah halaman (`/`, `/explore`, `/post/:id`) tanpa memuat ulang browser. |
| **Axios** | Mengirim request HTTP dari frontend ke backend. Inilah yang **menghubungkan dua folder**: `client/` memanggil API di `server/` lewat Axios, dan alamatnya diambil dari `VITE_API_URL`. |
| **Zod** | Memeriksa isi form (judul wajib, link harus http/https, OTP 6 digit) dan memberi pesan error. |
| **lucide-react** | Kumpulan ikon (satu-satunya pustaka ikon yang diizinkan). |
| **class-variance-authority**, **clsx**, **tailwind-merge** | Pembantu kecil untuk menyusun class (varian tombol, class bersyarat, dan menghindari class Tailwind yang bentrok). |
| **oxlint** | Linter: mencari kode yang berpotensi salah atau tidak terpakai. `npm run lint`. |

### Paket backend (`server/`)

| Paket | Untuk apa |
|---|---|
| **Express** | Kerangka server: mendefinisikan endpoint seperti `GET /api/posts`. |
| **Mongoose** | Penghubung Node ke MongoDB; mendefinisikan bentuk data (model `User`, `Post`, dll.). |
| **Zod** | Memeriksa body/query/param setiap request sebelum sampai ke logika. Data tidak valid ditolak dengan 400. |
| **jsonwebtoken (JWT)** | Membuat dan memverifikasi token login. Setelah login, frontend mengirim token di header `Authorization: Bearer …`. |
| **bcrypt** | Mengacak (hash) password dan kode OTP sebelum disimpan, supaya tidak tersimpan dalam bentuk asli. |
| **Multer** | Menerima file unggahan dari form (foto, video, PDF) ke memori server. |
| **Cloudinary** | Mengirim file dari Multer ke layanan penyimpanan Cloudinary dan mengembalikan URL-nya. |
| **Nodemailer** | Mengirim email (kode OTP) lewat SMTP. |
| **cors** | Mengizinkan frontend (`CLIENT_URL`) memanggil API; domain lain diblokir browser. |
| **helmet** | Menambah header keamanan HTTP standar. |
| **express-rate-limit** | Membatasi jumlah request auth (30 per 15 menit) agar tidak bisa ditebak-tebak. |
| **dotenv** | Membaca file `.env` menjadi variabel yang bisa dipakai kode. |
| **tsx** | Menjalankan TypeScript langsung saat development (`npm run dev` dengan auto-restart). |

### Layanan eksternal dan API key

| Layanan | Untuk apa | Wajib di lokal? |
|---|---|---|
| **Cloudinary** | Menyimpan foto, video, PDF, dan avatar yang diunggah; server menyimpan hanya URL-nya. | Hanya jika menguji upload |
| **Gemini API** (Google) | Membuat draf judul/deskripsi/tag untuk tombol ✨ di Composer. AI hanya memberi draf, pengguna yang menekan Posting. | Tidak |
| **GitHub API** | Mengambil info repo publik (stars, forks, bahasa) untuk kartu di Post Detail. Token hanya menaikkan batas request. | Tidak |
| **Google Apps Script / Brevo / SMTP** | Tiga pilihan jalur pengiriman email OTP di production. | Tidak (OTP muncul di terminal) |
| **Lookup NPM kampus** | Endpoint kampus untuk mencocokkan NPM mahasiswa. | Tidak |
| **MongoDB Atlas** | MongoDB di cloud, dipakai di production. | Tidak (kecuali memilih opsi B) |
| **Vercel** | Hosting frontend (`client/`). | Tidak |
| **Railway** | Hosting backend (`server/`). | Tidak |

**Perbandingan production vs lokal**

| Variabel | Lokal | Production (Railway/Vercel) |
|---|---|---|
| `NODE_ENV` | `development` | `production` |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/mdpexpo-dev` | URI Atlas (secret Railway) |
| `CLIENT_URL` | `http://localhost:5173` | URL Vercel |
| `VITE_API_URL` | `http://localhost:5000/api` | URL Railway + `/api` |
| OTP email | kosong, OTP muncul di terminal server | `GAS_MAIL_URL` / Brevo / SMTP |
| `NPM_LOOKUP_URL` | kosong | endpoint kampus |

**Menjalankan**
```bash
# terminal 1
cd server && npm install && npm run dev      # http://localhost:5000/health
# terminal 2
cd client && npm install && npm run dev      # http://localhost:5173
```

**Daftar akun di lokal**
- **Internal:** email `nama_<NPM 10 digit>@mhs.mdp.ac.id`, NPM diisi sama persis dengan angka di email. Contoh: `budi_2428270004@mhs.mdp.ac.id` + NPM `2428270004`. Prodi diturunkan dari digit ke-5 dan ke-6: `20` MJ, `21` AK, `24` SI, `25` IF, `27` TE, `28` DK.
- **Eksternal:** email apa saja yang bukan `@mhs.mdp.ac.id` (mis. `dina@gmail.com`).
- Kode OTP: lihat terminal server, baris `[DEV OTP] email: 123456`.

---

## Pembagian tim

| Tim | Orang | File guide | Cakupan |
|---|---|---|---|
| **Frontend** | O1 | `01_fe1_fondasi_auth.md` | Phase 1 (fondasi, UI kit, shell, API layer), Phase 2 (halaman auth) |
| **Frontend** | O2 | `02_fe2_home_composer_explore.md` | Phase 3 (Home, Composer), Phase 4 (Explore) |
| **Frontend** | O3 | `03_fe3_detail_profil_deploy.md` | Phase 5 (Post Detail), Phase 6 (Notifikasi, Profil, Pengaturan), Phase 7 (uji kolaborasi/AI), Phase 8 (deploy Vercel) |
| **Backend** | O4 | `04_be1_fondasi_auth_user.md` | Phase 1 (server, model, upload), Phase 2 (auth), Phase 6 (users, notifikasi), Phase 7 (cari kolaborator), Phase 8 (deploy Railway) |
| **Backend** | O5 | `05_be2_posts_interaksi_ai.md` | Phase 3 (posts), Phase 4 (search), Phase 5 (interaksi + saved), Phase 6 (pin), Phase 7 (repo GitHub + AI draft) |

PM: menyiapkan repo kosong (lihat bawah), memantau, me-review PR.

---

## Langkah PM sebelum tim mulai

```bash
mkdir mdp-expo && cd mdp-expo && git init -b main
mkdir client server design
```
Commit awal ke `main`: `.gitignore` (salin dari ref), `mdp-expo.md` (sumber kebenaran scope, salin dari ref), `design/MDP_ExPo_UI_Kit_v2.html`, `README.md` singkat, dan file kosong `client/.gitkeep`, `server/.gitkeep`.
Lalu: protect branch `main` (wajib PR, minimal 1 approve), dan bagikan guide per orang + akses ke repo beta (read-only).

---

## Aturan wajib

1. **Sebelum push**, di folder yang kamu ubah:
   ```bash
   npm run typecheck     # 0 error
   npm run lint          # 0 error
   npm run dev           # cek manual sesuai bagian "Cek" di guide
   ```
2. **Satu commit = satu langkah** di guide masing-masing. Jangan digabung, jangan dilompati.
3. **Branch per orang:** `feat/fe-fondasi`, `feat/fe-home`, `feat/fe-detail-profil`, `feat/be-fondasi`, `feat/be-posts`.
4. **Sebelum PR:** `git pull --rebase origin main`, lalu ulangi typecheck, lint, dan run.
5. **Pesan commit:** `feat(area): ...`, `fix(area): ...`, `chore: ...`, `docs: ...`, `test: ...`.
6. **Cek tabel di bawah.** Commit baru boleh di-merge hanya kalau semua "Butuh" sudah ada di `main`. Di branch sendiri boleh lanjut ke commit berikutnya.
7. **Dalam satu phase, Backend merge dulu, Frontend menyusul** (Frontend butuh endpoint-nya untuk diuji).
8. Jangan mengubah file milik orang lain, kecuali disebut eksplisit di guide.
9. Sesuai `mdp-expo.md`: tidak menambah package, fitur, atau warna di luar scope. Ragu = tanya PM.
10. Folder guide (`00_` sampai `05_`) **tidak perlu di-commit**.
11. Semua teks yang tampil ke pengguna berbahasa Indonesia dan ada di `lib/constants.ts` (jangan hard-code di komponen).

**Pola "stub":** file yang dimiliki orang lain tapi dibutuhkan supaya `import` tidak error dibuat dulu sebagai kerangka kosong oleh pembuat fondasi. Pemilik aslinya **menimpa seluruh isi file** dengan kode dari ref. Stub tidak di-merge ulang oleh orang lain.

---

## Urutan merge global

| Tahap | Phase | Backend (merge dulu) | Frontend (menyusul) | Butuh (sudah di main) |
|---|---|---|---|---|
| **M1** | 1 Foundation | O4-1, O4-2, O4-3 | O1-1, O1-2, O1-3, O1-4, O1-5 | tidak ada (mulai di sini, selesaikan dulu) |
| **M2** | 2 Auth | O4-4 | O1-6 | M1 |
| **M3** | 3 Posts & Home | O5-1, O5-2 | O2-1, O2-2 | M2 |
| **M4** | 4 Explore | O5-3 | O2-3 | M3 |
| **M5** | 5 Interaksi & Saved | O5-4 | O3-1 | M4, O2-1 (PostItem) |
| **M6** | 6 Profil, Pin, Notif, Settings | O5-5, O4-5, O4-6 | O3-2, O3-3, O3-4 | M5 |
| **M7** | 7 Kolaborasi & AI | O5-6, O4-7 | O3-5 | M6 |
| **M8** | 8 Integrasi & Deploy | O4-8 | O3-6 | M7 |

Catatan dependensi khusus:
- **O4-5** (`userController`) mengimpor `formatPostResponse` dari `postController` milik **O5-1**. Aman karena O5-1 sudah di M3.
- **O2-2** (Composer) memakai `GET /users/search` (O4-7) dan `POST /posts/ai-draft` (O5-6): komposer **tetap jalan** tanpa itu, fitur kolaborator/AI baru aktif setelah M7.

---

## Daftar file tiap orang (ringkas)

| Orang | File akhir |
|---|---|
| **O1 FE** | semua config `client/`, `index.css`, `types/*`, `lib/{constants,utils,time,prodi,postType,validators}`, `components/ui/*`, `api/*`, `context/AuthContext`, komponen dasar + shell (`Sidebar`, `MobileHeader`, `TabBar`, `PageShell`, `LeftRail`, `RightRail`, `CampusCard`, ...), `hooks/useSidebar`, `routes/AppRouter`, halaman `Login`, `Register`, `VerifyOtp` |
| **O2 FE** | `LinkCard`, `PostItem`, `Home`, `ComposerDialog`, `hooks/useDebounce`, `hooks/useColumns`, `MasonryGrid`, `PostTile`, `Explore` |
| **O3 FE** | `PostDetail`, `Notifications`, `ProfileHeader`, `ProfileTabs`, `Profile`, `Settings`, `vercel.json`, README client |
| **O4 BE** | config `server/`, `config/*`, `middleware/{errorHandler,validate,upload,auth}`, `lib/*`, semua `models/*`, `types/express.d.ts`, `validators/{interaction,user,auth}`, `services/{otp,upload,studentLookup}`, `controllers/{auth,user,notification}Controller`, `routes/{auth,users,notifications}`, `app.ts`, `scripts/*` |
| **O5 BE** | `validators/post`, `services/{notification,github,gemini}`, `controllers/{post,interaction}Controller`, `routes/{posts,comments,saved}` |

---

## Checklist uji akhir (Phase 8, dilakukan bersama)

**Lokal dan production**
1. **Auth:** daftar internal (`nama_<NPM>@mhs.mdp.ac.id` + NPM) → OTP → verifikasi → login → refresh (tetap login). Daftar eksternal (`@gmail.com`) → tidak ada tombol posting.
2. **Home & Composer (internal):** upload gambar/video/PDF, post link-only (GitHub), tombol ✨ AI draft mengisi judul/deskripsi/tag.
3. **Explore:** cari judul/tag, filter tipe, chip prodi; URL `/explore?q=&tags=&type=` ikut berubah.
4. **Post Detail:** like, komentar, share, simpan; link GitHub menampilkan kartu info repo.
5. **Profil:** Pin/Unpin, tab Tersimpan (hanya pemilik), tab Kolaborasi, notifikasi + badge, ganti avatar di Pengaturan.
6. **Mode tamu (logout/incognito):** `/`, `/explore`, `/profile/:id`, `/post/:id` bisa dilihat; semua aksi memunculkan `LoginPrompt`.
7. **Tema:** terang/gelap, sidebar kolaps/ekspan (tersimpan setelah refresh).
8. **Responsif:** 320px sampai desktop, tidak ada layout yang pecah.

## Catatan temuan di repo beta (supaya tidak bingung)

- `authController.register` **belum memakai** `studentLookup` / koleksi `Student` untuk memverifikasi NPM; ia hanya mencocokkan NPM dengan email. `services/studentLookup.ts` dan `npm run seed` tetap disalin agar sama dengan beta. Menyambungkannya = keputusan PM (di luar scope guide ini).
- `server/.env.example` beta punya baris `NPM_LOOKUP_URL` ganda dan URI MongoDB asli. Di repo baru, pakai versi placeholder di atas.
