# Guide O4 (Tim Backend): Fondasi, Auth, User, Notifikasi, Deploy (branch `feat/be-fondasi`)

Kamu mulai paling awal bersama O1 (frontend). Semua orang menunggu **M1**. Kerjakan commit 1 sampai 3 secepatnya, buat PR, merge, kabari tim.
Baca dulu `00_urutan_merge.md`. **"ref"** = repo beta (`../ref`), salin file dengan path yang sama. Path relatif terhadap root repo.

Cakupan: **Phase 1** (server, model, upload), **Phase 2** (auth), **Phase 6** (user, notifikasi), **Phase 7** (cari kolaborator), **Phase 8** (deploy Railway).

Setiap commit:
```bash
cd server
npm run typecheck && npm run lint && npm run dev
```
Uji endpoint dengan **Postman** atau **Thunder Client** (cara setup dan variabel `{{baseUrl}}`, `{{tokenInt}}` ada di bagian *Menguji API* di `00_urutan_merge.md`). Siapkan `server/.env` dari `.env.example` (lihat `00_urutan_merge.md`). MongoDB lokal harus hidup.

---

## Commit 1: `chore(server): inisialisasi Express + TypeScript + /health`  (Phase 1)

**Butuh:** repo awal dari PM.

**Salin dari ref:**
`server/package.json`, `server/package-lock.json`, `server/tsconfig.json`, `server/tsconfig.build.json`, `server/.oxlintrc.json`, `server/src/config/env.ts`, `server/src/config/db.ts`, `server/src/middleware/errorHandler.ts`, `server/src/server.ts`

**Buat baru** `server/.env.example` (versi placeholder dari `00_urutan_merge.md`, **bukan** salinan ref).

`server/src/app.ts` (sementara, ditimpa di commit 4):
```ts
import cors from 'cors';
import express, { type Express, type Request, type Response } from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

export function createApp(): Express {
  const app = express();
  app.set('trust proxy', 1);

  app.use(helmet());
  app.use(cors({ origin: env.clientUrl, credentials: true }));
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));

  const healthHandler = (_req: Request, res: Response): void => {
    res.json({ success: true, data: { status: 'ok', timestamp: new Date().toISOString() } });
  };
  app.get('/health', healthHandler);
  app.get('/api/health', healthHandler);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
```
```bash
cd server && npm install && cp .env.example .env   # lalu isi JWT_SECRET
```
**Apa yang terpasang dan untuk apa** (detail di kamus `00_urutan_merge.md`):
- **Express**: kerangka server yang menerima request dari frontend. **Mongoose**: penghubung ke MongoDB. **Zod**: memeriksa data request. **dotenv**: membaca `.env`. **cors**: mengizinkan frontend (`CLIENT_URL`) memanggil API. **helmet**: header keamanan. **tsx**: menjalankan TypeScript langsung di mode dev.
- Paket untuk login (**jsonwebtoken**, **bcrypt**, **express-rate-limit**, **nodemailer**) dan upload (**multer**, **cloudinary**) ikut terpasang sekarang, tapi baru dipakai di commit 3 dan 4.

**Isi `.env` yang penting di commit ini:** `MONGODB_URI` (alamat database), `PORT` (5000), `CLIENT_URL` (alamat frontend untuk CORS), dan `JWT_SECRET` (kunci rahasia pembuat token login; buat acak, jangan di-commit). Kolom lain boleh kosong dulu.

`env.ts` membaca dan memvalidasi `.env` sekali di awal. `db.ts` menyambung ke MongoDB. `errorHandler.ts` memastikan semua error keluar dalam format seragam `{ success: false, message }`.
**Cek:** `npm run dev` → log "Connected to MongoDB" dan "listening on http://localhost:5000".
Request **GET** `{{baseUrl}}/health` (atau buka `http://localhost:5000/health` di browser) → `{"success":true,"data":{"status":"ok",...}}`. **GET** `http://localhost:5000/xyz` → 404 `{"success":false,"message":"Route not found"}`. Kosongkan `MONGODB_URI` → server tetap start dengan peringatan.

---

## Commit 2: `feat(server): helper, model Mongoose, validate, dan validator dasar`  (Phase 1)

Semua model dibuat di sini (juga milik O5) supaya O5 tidak menunggu.

**Salin dari ref:**
- `server/src/lib/`: `prodi.ts`, `postType.ts`, `pagination.ts`, `regex.ts`
- `server/src/models/`: `User.ts`, `Student.ts`, `Post.ts`, `Comment.ts`, `Notification.ts`
- `server/src/types/express.d.ts`
- `server/src/middleware/validate.ts`
- `server/src/validators/interaction.ts`, `server/src/validators/user.ts`

**Cek:** `npm run typecheck` bersih, server tetap jalan. Cek cepat di **MongoDB Compass** setelah commit 4 (koleksi `users`, `students`, `posts`, `comments`, `notifications` terbentuk saat dipakai).

---

## Commit 3: `feat(server): upload media (Multer + Cloudinary)`  (Phase 1)

**Salin dari ref:** `server/src/config/cloudinary.ts`, `server/src/services/upload.ts`, `server/src/middleware/upload.ts`

**Apa ini:** **Multer** menerima file dari form dan menahannya di memori sambil memeriksa jenis dan ukurannya (gambar JPG/PNG/WebP ≤5 MB maks 4, video MP4/WebM ≤50 MB, PDF ≤10 MB, satu jenis per post). Lalu `services/upload.ts` mengirim file itu ke **Cloudinary**, layanan penyimpanan media di cloud; server hanya menyimpan URL dan `publicId`-nya di database (bukan filenya), dan `publicId` dipakai untuk menghapus file saat postingan atau avatar dihapus. Kredensial Cloudinary (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`) didapat dari PM untuk akun dev.

**Cek:** typecheck bersih, server jalan. (Uji upload sebenarnya lewat O5-2 dan `PATCH /users/me`. Tanpa kredensial Cloudinary, upload menjawab 503 "Layanan unggah media sedang tidak tersedia" dan itu perilaku yang benar.)

> ✅ **M1 (bagian backend) selesai.** Beri tahu tim: "fondasi server sudah di main".

---

## Commit 4: `feat(auth): register, verifikasi OTP, login, me, dan app.ts final`  (Phase 2)

**Butuh:** commit 1 sampai 3.

**Apa yang kamu buat di sini:**
- **bcrypt** mengacak password dan kode OTP sebelum disimpan, jadi database tidak pernah menyimpan password asli.
- **OTP** (`services/otp.ts`): kode 6 digit berlaku 10 menit, kirim ulang ditahan 60 detik. Pengiriman memilih salah satu jalur sesuai env: Google Apps Script (`GAS_MAIL_URL`), Brevo (`BREVO_API_KEY`), atau SMTP via **Nodemailer** (`SMTP_*`). Kalau semuanya kosong dan `NODE_ENV` bukan production, kode dicetak ke terminal (`[DEV OTP]`), itulah yang dipakai di lokal.
- **JWT** (**jsonwebtoken**): setelah verifikasi/login, server membuat token yang ditandatangani `JWT_SECRET`. `middleware/auth.ts` membaca token itu di setiap request (`requireAuth`, `optionalAuth`, `requireRole`); izin ditegakkan di backend, bukan hanya disembunyikan di UI.
- **Rate limit** (**express-rate-limit**): maksimal 30 request auth per 15 menit.
- **Role & prodi:** domain email di `INTERNAL_EMAIL_DOMAINS` menentukan internal/eksternal; prodi diturunkan dari digit ke-5 dan ke-6 NPM.
- `scripts/seed.ts` mengisi koleksi `Student` dengan 8 mahasiswa contoh (opsional di lokal).

**Salin dari ref:**
- `server/src/config/mailer.ts`
- `server/src/services/otp.ts`, `server/src/services/studentLookup.ts` (belum dipakai controller di beta; salin agar sama)
- `server/src/validators/auth.ts`
- `server/src/middleware/auth.ts`
- `server/src/controllers/authController.ts`
- `server/src/routes/auth.ts`
- `server/scripts/seed.ts`, `server/scripts/fetch-roster.ts`
- `server/src/app.ts` (versi akhir dari ref, **timpa** versi sementara)

**Stub router** (supaya `app.ts` final bisa mengimpor). Pemilik aslinya **menimpa seluruh isi**:

| File | Pemilik (menimpa) |
|---|---|
| `server/src/routes/posts.ts` | O5 |
| `server/src/routes/comments.ts` | O5 |
| `server/src/routes/saved.ts` | O5 |
| `server/src/routes/users.ts` | kamu (commit 5) |
| `server/src/routes/notifications.ts` | kamu (commit 6) |

Isi stub (sama untuk kelimanya):
```ts
import { Router } from 'express';

const router = Router();

export default router;
```
**Cek (Postman / Thunder Client; OTP dibaca dari terminal server).** Untuk request ber-body: tab **Body → JSON**.

1. **POST** `{{baseUrl}}/auth/register`, Body JSON:
   ```json
   { "name": "Budi Santoso", "email": "budi_2428270004@mhs.mdp.ac.id", "password": "rahasia123", "npm": "2428270004" }
   ```
   → **201**. Terminal server mencetak `[DEV OTP] budi_...: 123456`.
2. **POST** `{{baseUrl}}/auth/login` (email + password yang sama, **sebelum** verifikasi) → **403** "Akun belum terverifikasi".
3. **POST** `{{baseUrl}}/auth/verify-otp`, Body JSON:
   ```json
   { "email": "budi_2428270004@mhs.mdp.ac.id", "otp": "123456" }
   ```
   → `{ token, user }` dengan role `internal` dan prodi `TE` (kode 27). **Salin `data.token` ke variabel environment `tokenInt`.**
4. **POST** `{{baseUrl}}/auth/login`, Body JSON `{ "email": "...", "password": "rahasia123" }` → `{ token, user }`.
5. **GET** `{{baseUrl}}/auth/me`, tab **Auth → Bearer** isi `{{tokenInt}}` → `{ user }`.

Uji juga:
- NPM tidak cocok dengan angka di email → 400 "NPM tidak sesuai dengan email".
- Daftar ulang dengan email yang sudah terverifikasi → 409.
- Resend OTP kurang dari 60 detik → 429 "Tunggu 60 detik…".
- Daftar `dina@gmail.com` (tanpa npm) → role `external`.
- Response **tidak pernah** memuat `passwordHash` atau `otp`.
- `npm run seed` → "Seed (dummy) complete: inserted=8…" (jalankan dua kali: kedua kalinya inserted=0).
- Frontend: halaman Register/Login/VerifyOtp O1-6 berfungsi.

> ✅ **M2 (bagian backend) selesai.**

---

## Commit 5: `feat(users): profil publik, postingan user, kolaborasi, dan PATCH /users/me`  (Phase 6)

**Butuh:** commit 4 dan **O5-1** (`postController.formatPostResponse`) di `main`.

**Salin dari ref:** `server/src/controllers/userController.ts`

**Timpa stub `server/src/routes/users.ts`** dengan versi ini (tanpa `search`, itu commit 7):
```ts
import { Router } from 'express';
import {
  getUserCollaborations,
  getUserPosts,
  getUserProfile,
  updateMyProfile,
} from '../controllers/userController.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { uploadAvatar } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import { paginationQuerySchema } from '../validators/interaction.js';
import { updateProfileBodySchema, userIdParamSchema } from '../validators/user.js';

const router = Router();

router.patch(
  '/me',
  requireAuth,
  uploadAvatar,
  validate({ body: updateProfileBodySchema }),
  updateMyProfile
);

router.get('/:id', validate({ params: userIdParamSchema }), getUserProfile);
router.get(
  '/:id/posts',
  optionalAuth,
  validate({ params: userIdParamSchema, query: paginationQuerySchema }),
  getUserPosts
);
router.get(
  '/:id/collaborations',
  optionalAuth,
  validate({ params: userIdParamSchema, query: paginationQuerySchema }),
  getUserCollaborations
);

export default router;
```
> `controller` memuat `searchInternalUsers` juga; tidak apa-apa belum dipasang di router. Jika lint mengeluh "unused", abaikan karena itu export, bukan impor.

**Cek:**
- `GET /api/users/<id>` → `postCount`, `collabCount`, `pinnedPost`, **tanpa** email/hash. ID bukan ObjectId → 400; tidak ada → 404.
- `GET /api/users/<id>/posts` tidak menyertakan postingan yang disematkan; `.../collaborations` hanya postingan **orang lain** yang menandai user ini.
- `PATCH /api/users/me` (multipart `name`, `bio`, `avatar`): nama kosong → 400; bio >200 → 400; avatar baru → `avatarUrl` Cloudinary; avatar lama terhapus dari Cloudinary. Tanpa token → 401.
- Frontend: halaman Profil (O3-3) dan Pengaturan (O3-4).

---

## Commit 6: `feat(notifications): daftar, tandai dibaca, tandai semua`  (Phase 6)

**Butuh:** commit 2 (model), commit 4 (auth).

**Salin dari ref:**
- `server/src/controllers/notificationController.ts`
- `server/src/routes/notifications.ts` (**timpa stub**)

**Cek (token valid):**
- `GET /api/notifications` → `{ items, page, limit, total, unreadCount }`.
- Buat notifikasi lewat aksi like/komentar dari akun lain (butuh O5-4); `PATCH /api/notifications/<id>/read` mengubah `isRead`. Notifikasi milik orang lain → 404.
- `PATCH /api/notifications/read-all` → `unreadCount` jadi 0. Tanpa token → 401.
- Frontend: badge dan halaman Notifikasi (O3-2).

> ✅ **M6 (bagian backend) selesai.**

---

## Commit 7: `feat(users): pencarian user internal untuk picker kolaborator`  (Phase 7)

**Butuh:** commit 5.

Pada `server/src/routes/users.ts`:
1. Tambah `searchInternalUsers` pada impor dari `userController`, `requireRole` pada impor dari `middleware/auth`, dan `searchUsersQuerySchema` pada impor dari `validators/user`.
2. Tambah blok ini **sebelum** `router.patch('/me', ...)` dan **sebelum** `router.get('/:id', ...)` (urutan penting, kalau tidak, "search" dianggap `:id`):
```ts
router.get(
  '/search',
  requireAuth,
  requireRole('internal'),
  validate({ query: searchUsersQuerySchema }),
  searchInternalUsers
);
```
Hasil akhir file harus sama dengan `server/src/routes/users.ts` di ref.

**Cek:**
- `GET /api/users/search?q=bud` (token internal) → maks 10 item `{ _id, name, avatarUrl, prodi }`, **tidak** memuat diri sendiri. Bisa cari lewat nama maupun NPM.
- Token eksternal → 403. Tanpa token → 401.
- Frontend: Composer → ikon `user-plus` menampilkan hasil pencarian (O2-2).

---

## Commit 8: `docs(server): README dan konfigurasi deploy Railway`  (Phase 8)

**Butuh:** M7.

`server/README.md`: cara menjalankan lokal, daftar variabel env (tanpa nilai), daftar endpoint (lihat tabel API di `mdp-expo.md` §6), perintah `seed`.

**Apa ini:** **Railway** menjalankan server (backend) di internet. **MongoDB Atlas** adalah MongoDB di cloud yang menggantikan MongoDB lokal. Variabel `.env` tidak ikut repo, jadi nilainya diisi langsung di dashboard Railway. `npm run build` mengubah TypeScript menjadi JavaScript di folder `dist/`, lalu `npm start` menjalankannya.

**Deploy Railway (dengan PM):**
1. Service baru dari repo, **Root Directory = `server`**, Build: `npm install && npm run build`, Start: `npm start`.
2. Variabel env (isi lewat dashboard Railway, **bukan** repo): `NODE_ENV=production`, `MONGODB_URI` (Atlas), `JWT_SECRET` (baru, acak), `JWT_EXPIRES_IN`, `CLIENT_URL` (URL Vercel, tanpa `/` di akhir), `INTERNAL_EMAIL_DOMAINS`, `NPM_LOOKUP_URL`, kredensial Cloudinary, `GEMINI_API_KEY`, `GITHUB_TOKEN`, dan salah satu jalur email OTP: `GAS_MAIL_URL` + `GAS_MAIL_SECRET`, atau `BREVO_API_KEY` + `MAIL_FROM`, atau `SMTP_*`.
3. **Penting:** di production OTP **tidak** dicetak ke log. Pastikan satu jalur email sudah dikonfigurasi dan diuji. Jangan pakai kredensial lama yang sudah bocor (lihat `00_urutan_merge.md`).
4. Atlas: izinkan IP Railway (Network Access), pakai user DB khusus production.
5. Buka `https://<domain-railway>/health`.

**Cek:**
- `npm run build` lalu `npm start` lokal berjalan dari `dist/`.
- Dari domain Vercel, request tidak kena error CORS (cek `CLIENT_URL`). Rate limit auth (30 request/15 menit) aktif.
- Daftar akun asli di production → OTP masuk inbox → login.

> ✅ **M8 (bagian backend) selesai. Proyek selesai.**
