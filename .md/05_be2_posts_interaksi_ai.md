# Guide O5 (Tim Backend): Posts, Search, Interaksi, AI & Repo (branch `feat/be-posts`)

Baca `00_urutan_merge.md` dulu. **"ref"** = repo beta (`../ref`). Path relatif terhadap root repo.
Cakupan: **Phase 3** (posts), **Phase 4** (search), **Phase 5** (like, komentar, share, simpan, saved), **Phase 6** (pin), **Phase 7** (repo GitHub + AI draft).

**Mulai setelah M1 selesai** (O4 sudah merge server, model, upload). Model `Post`, `Comment`, `Notification` dan validator `interaction` **sudah dibuat O4** (O4-2), kamu tidak perlu membuatnya.
```bash
git checkout main && git pull
git checkout -b feat/be-posts
```
Setiap commit:
```bash
cd server
npm run typecheck && npm run lint && npm run dev
```
Untuk uji pakai **Postman** atau **Thunder Client** (setup di bagian *Menguji API* di `00_urutan_merge.md`). Siapkan token akun **internal** dan **eksternal** (daftar lewat guide O4-4) dan simpan di environment sebagai `tokenInt` dan `tokenExt`. Request yang butuh login: tab **Auth → Bearer** isi `{{tokenInt}}` atau `{{tokenExt}}`.
Tanpa kredensial Cloudinary di `.env`, upload file menjawab 503 (benar). Post **link-only** tetap bisa diuji tanpa Cloudinary.

---

## Commit 1: `feat(posts): validator, service pendukung, dan postController`  (Phase 3)

**Butuh:** M1.

**Apa yang kamu buat di sini:**
- `services/gemini.ts`: memanggil **Gemini API** (AI Google) lewat `GEMINI_API_KEY` untuk menulis draf judul, deskripsi, dan tag dari konteks singkat. Jawaban AI diperiksa lagi dengan **Zod** dan dipotong sesuai batas; jika gagal, server menjawab 503 dan UI tetap jalan. AI **hanya** memberi draf, tidak pernah membuat atau mengubah postingan.
- `services/github.ts`: memanggil **GitHub API** untuk info repo publik (stars, forks, bahasa). `GITHUB_TOKEN` opsional, hanya menaikkan batas request.
- `services/notification.ts`: membuat notifikasi (like, komentar, undangan kolaborator) dan tidak pernah memberi notifikasi untuk aksi terhadap diri sendiri.
- `controllers/postController.ts`: logika CRUD postingan. Tipe post (`app`/`photo`/`video`/`paper`) selalu diturunkan server, dan tag prodi otomatis = prodi penulis + prodi semua kolaborator.

**Salin dari ref:**
- `server/src/validators/post.ts`
- `server/src/services/notification.ts`
- `server/src/services/github.ts`
- `server/src/services/gemini.ts`
- `server/src/controllers/postController.ts` (berisi **semua** handler post, termasuk pin, repo, ai-draft)

Belum ada route baru; controller baru terpasang di commit 2 sampai 6.

**Cek:** `npm run typecheck` dan `npm run lint` bersih; server tetap jalan.

---

## Commit 2: `feat(posts): list, detail, buat, edit, hapus`  (Phase 3)

**Timpa stub `server/src/routes/posts.ts`:**
```ts
import { Router } from 'express';
import {
  createPost,
  deletePost,
  getPostById,
  listPosts,
  updatePost,
} from '../controllers/postController.js';
import { optionalAuth, requireAuth, requireRole } from '../middleware/auth.js';
import { uploadPostMedia } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import { listPostsQuerySchema, postBodySchema, postIdParamSchema } from '../validators/post.js';

const router = Router();

router.get('/', optionalAuth, validate({ query: listPostsQuerySchema }), listPosts);
router.get('/:id', optionalAuth, validate({ params: postIdParamSchema }), getPostById);

router.post(
  '/',
  requireAuth,
  requireRole('internal'),
  uploadPostMedia,
  validate({ body: postBodySchema }),
  createPost
);

router.patch(
  '/:id',
  requireAuth,
  requireRole('internal'),
  validate({ params: postIdParamSchema, body: postBodySchema }),
  updatePost
);

router.delete(
  '/:id',
  requireAuth,
  requireRole('internal'),
  validate({ params: postIdParamSchema }),
  deletePost
);

export default router;
```
**Cek (Postman / Thunder Client):**

1. **POST** `{{baseUrl}}/posts`, Auth Bearer `{{tokenInt}}`, Body **Form** (Postman: *form-data*), post link-only:

   | Key | Value |
   |---|---|
   | `title` | `Portal Absensi` |
   | `description` | `Absensi QR untuk kelas` |
   | `links` | `["https://github.com/mdp-expo/portal-absensi"]` (teks JSON) |
   | `freeTags` | `["react"]` (teks JSON) |

   → **201**, `type` = `app`, `tags` = `["if","react"]` (prodi penulis ditambahkan otomatis).
2. **GET** `{{baseUrl}}/posts` → list terbaru dulu `{ items, page, limit, total }`. Tambah query `tags=if` di tab **Params**.
3. **GET** `{{baseUrl}}/posts/<id>` → detail satu postingan.

Uji penolakan dan izin:
- Tanpa lampiran dan tanpa link → **400** "Postingan membutuhkan minimal satu lampiran atau link".
- `links=["javascript:alert(1)"]` → 400; link duplikat → 400; lebih dari 3 link → 400.
- Token **eksternal** untuk POST → **403**; tanpa token → 401.
- Upload PDF (di Body Form, tambah field `media` bertipe **File** lalu pilih PDF) → tipe `paper`; 1 video → `video`; gambar saja → `photo`; gambar + link → `app`. Campuran PDF + gambar → 400 "Satu jenis lampiran per postingan".
- PATCH oleh bukan pemilik → 403; PATCH mengubah link dan tipe diturunkan ulang, media tidak berubah. DELETE menghapus aset Cloudinary dan postingan.
- Response **tidak memuat** array `likes` mentah; memuat `likeCount`, `likedByMe`, `savedByMe`.
- Frontend: Home dan Composer (O2-1, O2-2).

> ✅ **M3 (bagian backend) selesai.**

---

## Commit 3: `feat(search): pencarian posts (judul, tag, tipe)`  (Phase 4)

**Butuh:** commit 2.

Pada `server/src/routes/posts.ts`: tambah `searchPosts` pada impor controller, `searchPostsQuerySchema` pada impor validator, lalu tambah **sebelum** `router.get('/:id', ...)` (urutan penting):
```ts
router.get('/search', optionalAuth, validate({ query: searchPostsQuerySchema }), searchPosts);
```
**Cek:** semua **GET** `{{baseUrl}}/posts/search` dengan isi tab **Params**:

| Params | Yang diuji |
|---|---|
| `q=absen` | pencocokan parsial, tidak peka huruf besar/kecil |
| `q=#react` (Postman otomatis meng-encode `#`) | tanda `#` dibuang |
| `tags=if,dk` | cocok dengan **salah satu** tag |
| `type=app` | filter tipe |
| `q=absen`, `type=app`, `tags=if` sekaligus | digabung dengan AND |
| `q=.*` | tidak error (regex di-escape) |
| `type=xyz` | **400** |

Frontend: halaman Explore (O2-3).

> ✅ **M4 (bagian backend) selesai.**

---

## Commit 4: `feat(interactions): like, komentar, share, simpan, dan saved`  (Phase 5)

**Butuh:** commit 3. (`validators/interaction.ts` sudah ada dari O4-2.)

**Salin dari ref:** `server/src/controllers/interactionController.ts`

**Timpa stub `server/src/routes/comments.ts` dan `server/src/routes/saved.ts`** dengan versi ref (masing-masing pendek, salin saja).

**Pada `server/src/routes/posts.ts`**, tambah impor dari `interactionController` (`createComment`, `listComments`, `sharePost`, `toggleLike`, `toggleSave`), impor `createCommentBodySchema` dan `paginationQuerySchema` dari `validators/interaction.js`, lalu tambah di atas `export default`:
```ts
router.post('/:id/like', requireAuth, validate({ params: postIdParamSchema }), toggleLike);
router.post('/:id/share', requireAuth, validate({ params: postIdParamSchema }), sharePost);
router.post('/:id/save', requireAuth, validate({ params: postIdParamSchema }), toggleSave);
router.get(
  '/:id/comments',
  validate({ params: postIdParamSchema, query: paginationQuerySchema }),
  listComments
);
router.post(
  '/:id/comments',
  requireAuth,
  validate({ params: postIdParamSchema, body: createCommentBodySchema }),
  createComment
);
```
**Cek (pakai akun B, internal atau eksternal, pada postingan akun A; Auth Bearer `{{tokenExt}}`):**

| Request | Hasil yang benar |
|---|---|
| **POST** `{{baseUrl}}/posts/<id>/like` | `{ likedByMe: true, likeCount: 1 }`; kirim lagi → `false`, `0` (toggle) |
| **POST** `{{baseUrl}}/posts/<id>/share` | `shareCount` +1 |
| **POST** `{{baseUrl}}/posts/<id>/save` | `savedByMe: true` |
| **GET** `{{baseUrl}}/saved` | daftar postingan tersimpan |
| **POST** `{{baseUrl}}/posts/<id>/comments`, Body JSON `{ "text": "Keren!" }` | 201 + komentar |
| **GET** `{{baseUrl}}/posts/<id>/comments` | daftar komentar (publik, tanpa token) |
| **DELETE** `{{baseUrl}}/comments/<commentId>` | komentar terhapus |

- Tanpa token: like/share/save/komentar → **401**; list komentar tetap publik.
- Komentar kosong atau >1000 karakter → 400. Hapus komentar orang lain → **403**. `commentCount` ikut naik/turun.
- Like dari akun lain membuat **1** notifikasi; like ulang (setelah unlike) **tidak** membuat notifikasi baru. Like/komentar pada postingan **sendiri** tidak membuat notifikasi (cek koleksi `notifications`).
- Frontend: Post Detail (O3-1), tombol aksi di Home.

> ✅ **M5 (bagian backend) selesai.**

---

## Commit 5: `feat(pin): sematkan dan lepas sematan postingan`  (Phase 6)

**Butuh:** commit 4.

Pada `server/src/routes/posts.ts`: tambah `pinPost`, `unpinPost` pada impor controller, lalu tambah di atas `export default`:
```ts
router.post(
  '/:id/pin',
  requireAuth,
  requireRole('internal'),
  validate({ params: postIdParamSchema }),
  pinPost
);
router.delete(
  '/:id/pin',
  requireAuth,
  requireRole('internal'),
  validate({ params: postIdParamSchema }),
  unpinPost
);
```
**Cek:**
- `POST /api/posts/<id>/pin` (milik sendiri) → `{ pinnedPost: id }`. Pin postingan lain menggantikan (hanya 1 per user). `GET /api/users/<userId>` (O4-5) menampilkan `pinnedPost`.
- Pin postingan orang lain → **403**. Token eksternal → 403.
- `DELETE …/pin` → `pinnedPost: null`. Hapus postingan yang sedang disematkan → `pinnedPost` user kembali `null`.
- Frontend: menu `⋯` di Profil (O3-3).

---

## Commit 6: `feat(ai): info repo GitHub dan draf AI (Gemini)`  (Phase 7)

**Butuh:** commit 5.

Pada `server/src/routes/posts.ts`: tambah `createAiDraft`, `getPostRepoInfo` pada impor controller dan `aiDraftBodySchema` pada impor validator. Tambah route AI **sebelum** `router.get('/:id', ...)`:
```ts
router.post(
  '/ai-draft',
  requireAuth,
  requireRole('internal'),
  validate({ body: aiDraftBodySchema }),
  createAiDraft
);
```
dan route repo (boleh tepat setelah `router.get('/:id', ...)`):
```ts
router.get('/:id/repo', validate({ params: postIdParamSchema }), getPostRepoInfo);
```
Setelah commit ini, `server/src/routes/posts.ts` harus **identik dengan ref** (`diff ../ref/server/src/routes/posts.ts server/src/routes/posts.ts` kosong; urutan blok boleh beda asal perilaku sama).

**Cek (Postman / Thunder Client):**

1. **GET** `{{baseUrl}}/posts/<id>/repo` (tanpa token; `<id>` = postingan dengan link GitHub publik) → `{ fullName, description, stars, forks, language, htmlUrl, updatedAt }`. Postingan tanpa link GitHub → 404 "Info repo tidak tersedia"; repo privat/salah → 404/503, server tidak crash.
2. **POST** `{{baseUrl}}/posts/ai-draft`, Auth Bearer `{{tokenInt}}`, Body JSON:
   ```json
   { "context": "Aplikasi absensi kelas dengan QR dinamis dan rekap otomatis" }
   ```
   → `{ title, description, tags }` (tag tanpa kode prodi, huruf kecil, maks 5).

- Konteks <10 atau >500 karakter → 400. Token eksternal → 403.
- `GEMINI_API_KEY` kosong → **503** "AI sedang tidak tersedia" (UI menampilkan toast, form tidak berubah).
- Endpoint ini **hanya mengembalikan draf**; tidak membuat/mengubah postingan (cek koleksi `posts` tidak bertambah).
- Frontend: panel ✨ di Composer dan kartu repo di Post Detail (O2-2, O3-1, uji gabungan di O3-5).

> ✅ **M7 (bagian backend) selesai.**

---

## Setelah selesai

- Review PR O4 (terutama `userController` yang bergantung pada `formatPostResponse` milikmu).
- Aturan penting dari `mdp-expo.md` §6 yang harus tetap benar: tipe **tidak pernah** diterima dari client; tag prodi = penulis ∪ kolaborator ∪ manual; kolaborator harus user **internal** dan bukan penulis; hapus postingan membersihkan Cloudinary, komentar, notifikasi, `savedPosts`, dan `pinnedPost`.
- Phase 8: bantu uji akhir (checklist di `00_urutan_merge.md`).
