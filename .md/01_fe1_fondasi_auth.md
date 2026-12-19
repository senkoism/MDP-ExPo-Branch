# Guide O1 (Tim Frontend): Fondasi & Auth (branch `feat/fe-fondasi`)

Kamu mulai paling awal bersama O4 (backend). Semua orang frontend menunggu **M1**. Kerjakan commit 1 sampai 5 secepatnya, buat PR, merge, lalu kabari tim.
Baca dulu `00_urutan_merge.md`. **"ref"** = repo beta (`../ref`), salin file dengan path yang sama. Semua path di bawah relatif terhadap root repo.

Cakupan: **Phase 1** (fondasi client) dan **Phase 2** (halaman auth client).

Setiap commit di bawah dijalankan dengan:
```bash
cd client
npm run typecheck && npm run lint && npm run dev
```

---

## Commit 1: `chore(client): inisialisasi Vite + React + TypeScript + Tailwind`  (Phase 1)

**Butuh:** repo awal dari PM.

**Salin dari ref (path sama):**
`client/package.json`, `client/package-lock.json`, `client/tsconfig.json`, `client/tsconfig.app.json`, `client/tsconfig.node.json`, `client/vite.config.ts`, `client/.oxlintrc.json`, `client/index.html`, `client/public/favicon.svg`, `client/src/vite-env.d.ts`, `client/src/main.tsx`, `client/src/index.css`, `client/.env.example`

Buat `client/src/App.tsx` (sementara):
```tsx
export function App() {
  return <div className="p-6 font-heading text-[26px] font-bold">MDP ExPo</div>;
}

export default App;
```
```bash
cd client
npm install
cp .env.example .env     # VITE_API_URL=http://localhost:5000/api
```
**Apa yang terpasang dan untuk apa** (detail di kamus `00_urutan_merge.md`):
- `npm install` mengunduh semua paket di `package.json`: **React** (membuat UI dari komponen), **Vite** (menjalankan dan membangun proyek), **TypeScript** (tipe data agar salah ketik ketahuan lebih awal), **Tailwind CSS** (gaya lewat class), **react-router-dom** (pindah halaman), **Axios** (memanggil backend), **Zod** (validasi form), **lucide-react** (ikon), **oxlint** (pemeriksa kode).
- `.env` berisi `VITE_API_URL`: alamat server backend. Nanti dipakai Axios di commit 4. Nama variabel harus diawali `VITE_` supaya terbaca di browser.
- `vite.config.ts` memasang plugin React dan Tailwind. `tsconfig*.json` mengatur aturan TypeScript ketat (`strict`).
**Cek:** layar bertuliskan "MDP ExPo" dengan font Bricolage Grotesque, latar krem `#FAF9F6`. Ganti tema gelap di OS → latar jadi hitam.

---

## Commit 2: `feat(client): types, lib, dan UI kit dasar`  (Phase 1)

**Salin dari ref:**
- `client/src/types/`: `api.ts`, `comment.ts`, `notification.ts`, `post.ts`, `user.ts`
- `client/src/lib/`: `constants.ts`, `utils.ts`, `time.ts`, `prodi.ts`, `postType.ts`, `validators.ts` (**bukan** `mockData.ts` / `mockAi.ts`)
- `client/src/components/ui/`: `button.tsx`, `input.tsx`, `badge.tsx`, `tabs.tsx`, `skeleton.tsx`, `dialog.tsx`, `switch.tsx`, `toast.tsx`

`client/src/App.tsx` (ganti, sementara):
```tsx
import { Badge } from './components/ui/badge';
import { Button } from './components/ui/button';
import { ToastProvider, useToast } from './components/ui/toast';

function Demo() {
  const { showToast } = useToast();
  return (
    <div className="flex flex-col items-start gap-3 p-6">
      <Button onClick={() => showToast('Halo MDP ExPo')}>Tombol primer</Button>
      <Button variant="accent">Aksen</Button>
      <Button variant="outline">Outline</Button>
      <Badge variant="hi">#IF</Badge>
    </div>
  );
}

export function App() {
  return (
    <ToastProvider>
      <Demo />
    </ToastProvider>
  );
}

export default App;
```
**Cek:** tombol primer memunculkan toast hijau tua/hitam di bawah. Terang/gelap berubah warna sesuai token.

---

## Commit 3: `feat(client): komponen dasar (avatar, action button, dialog, header, theme toggle)`  (Phase 1)

**Salin dari ref (`client/src/components/`):**
`UserAvatar.tsx`, `ActionButton.tsx`, `TagChip.tsx`, `EmptyState.tsx`, `ConfirmDialog.tsx`, `LoginPrompt.tsx`, `PageHeader.tsx`, `AuthLayout.tsx`, `ThemeToggle.tsx`

`client/src/App.tsx` (ganti, sementara):
```tsx
import { Heart } from 'lucide-react';
import { useState } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { ActionButton } from './components/ActionButton';
import { ConfirmDialog } from './components/ConfirmDialog';
import { LoginPrompt } from './components/LoginPrompt';
import { TagChip } from './components/TagChip';
import { ThemeToggle } from './components/ThemeToggle';
import { UserAvatar } from './components/UserAvatar';
import { Button } from './components/ui/button';
import { ToastProvider } from './components/ui/toast';

export function App() {
  const [prompt, setPrompt] = useState(false);
  const [confirm, setConfirm] = useState(false);
  return (
    <BrowserRouter>
      <ToastProvider>
        <div className="flex flex-col items-start gap-3 p-6">
          <UserAvatar name="Ari El" />
          <ActionButton icon={<Heart />} label="Suka" count={3} variant="solid" onClick={() => {}} />
          <TagChip tag="IF" selected />
          <ThemeToggle showLabel />
          <Button onClick={() => setPrompt(true)}>LoginPrompt</Button>
          <Button variant="outline" onClick={() => setConfirm(true)}>ConfirmDialog</Button>
        </div>
        <LoginPrompt open={prompt} action="like" onClose={() => setPrompt(false)} />
        <ConfirmDialog
          open={confirm}
          title="Hapus postingan?"
          description="Contoh dialog."
          onYes={() => setConfirm(false)}
          onNo={() => setConfirm(false)}
        />
      </ToastProvider>
    </BrowserRouter>
  );
}

export default App;
```
**Cek:** `ConfirmDialog`: "Tidak" merah, "Ya" hijau, fokus awal di "Tidak", Esc menutup. Theme toggle mengganti tema dan **tersimpan setelah refresh** (`localStorage` `mdp-theme`). Ring fokus terlihat saat Tab.

---

## Commit 4: `feat(client): API layer dan AuthContext`  (Phase 1)

Ini **kontrak** untuk O2 dan O3: semua fungsi `api/*` dan `AuthContext` versi akhir dibuat di sini. Fungsinya memanggil endpoint yang belum tentu ada; itu tidak apa-apa (error ditangani state `postsError`).

**Apa yang kamu buat di sini:**
- `api/client.ts`: satu instance **Axios** yang menjadi jembatan **frontend ↔ backend**. Alamat dasarnya dari `VITE_API_URL`, dan ia otomatis menempelkan token login (`Authorization: Bearer …`) dari `localStorage` (`mdp-token`) di setiap request.
- `api/auth.ts`, `posts.ts`, `users.ts`, `notifications.ts`: satu fungsi per endpoint backend (mis. `listPostsApi` memanggil `GET /posts`). Halaman tidak boleh memanggil Axios langsung, harus lewat file-file ini.
- `api/mappers.ts`: mengubah bentuk data dari server menjadi bentuk yang dipakai UI.
- `context/AuthContext.tsx`: menyimpan siapa yang login (`user`, `viewRole`: internal/eksternal/tamu), daftar postingan, notifikasi, dan fungsi aksi (like, simpan, buat post, dll.) yang bisa dipakai semua halaman.

**Salin dari ref:**
- `client/src/api/`: `client.ts`, `auth.ts`, `mappers.ts`, `posts.ts`, `users.ts`, `notifications.ts`
- `client/src/context/AuthContext.tsx`

`client/src/App.tsx` (ganti, sementara):
```tsx
import { ToastProvider } from './components/ui/toast';
import { AuthProvider, useAuth } from './context/AuthContext';

function Demo() {
  const { viewRole, authLoading, postsLoading, postsError, posts } = useAuth();
  return (
    <div className="space-y-1 p-6">
      <p>viewRole: {viewRole}</p>
      <p>authLoading: {String(authLoading)}</p>
      <p>postsLoading: {String(postsLoading)}</p>
      <p>postsError: {String(postsError)}</p>
      <p>jumlah post: {posts.length}</p>
    </div>
  );
}

export function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <Demo />
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
```
**Cek:** `viewRole: guest`. Jika server belum jalan atau belum punya `/api/posts` → `postsError: true` (normal, tidak boleh crash). Tab Network memanggil `http://localhost:5000/api/posts`.

---

## Commit 5: `feat(client): shell navigasi, rails, router, dan stub halaman`  (Phase 1)

**Salin dari ref:**
- `client/src/hooks/useSidebar.ts`
- `client/src/components/`: `Sidebar.tsx`, `MobileHeader.tsx`, `TabBar.tsx`, `PageShell.tsx`, `LeftRail.tsx`, `RightRail.tsx`, `CampusCard.tsx`
- `client/src/routes/AppRouter.tsx`
- `client/src/App.tsx` (versi akhir dari ref, **timpa** file demo)

**Apa yang kamu buat di sini:** `AppRouter` (memakai **react-router-dom**) memetakan alamat URL ke halaman. `PageShell` adalah kerangka yang membungkus semua halaman (sidebar di desktop, header + tab bar di HP). Rail kiri/kanan hanya kerangka yang dipakai halaman Home, Detail, dan Profil. Halaman-halaman yang belum dibuat diisi stub dulu supaya router bisa jalan.

**Stub (kerangka kosong).** Pemilik aslinya akan **menimpa seluruh isi** file ini. Pola:
```tsx
export function Home() {
  return <div className="p-5">STUB: Home</div>;
}
```
Buat stub dengan nama export **persis** seperti ini:

| File | Export | Pemilik (menimpa) |
|---|---|---|
| `client/src/pages/Home.tsx` | `Home` | O2 |
| `client/src/pages/Explore.tsx` | `Explore` | O2 |
| `client/src/pages/PostDetail.tsx` | `PostDetail` | O3 |
| `client/src/pages/Notifications.tsx` | `Notifications` | O3 |
| `client/src/pages/Profile.tsx` | `Profile` | O3 |
| `client/src/pages/Settings.tsx` | `Settings` | O3 |
| `client/src/pages/Login.tsx` | `Login` | kamu, commit 6 |
| `client/src/pages/Register.tsx` | `Register` | kamu, commit 6 |
| `client/src/pages/VerifyOtp.tsx` | `VerifyOtp` | kamu, commit 6 |

Stub komponen composer (dipakai `PageShell`):
```tsx
// client/src/components/ComposerDialog.tsx  (STUB, ditimpa O2)
export function ComposerDialog() {
  return null;
}
```
**Cek:**
- Desktop (≥720px): sidebar ikon 72px, tombol toggle mengembang jadi 240px dan **tetap setelah refresh** (`mdp-sidebar`). Item aktif berlatar `--hi`.
- Phone (<720px, buka DevTools mode mobile): `MobileHeader` di atas, `TabBar` ikon di bawah, tanpa sidebar.
- Klik tiap menu: tampil teks STUB, route `*` kembali ke `/`.
- Home stub tidak menampilkan rail (rail ada di Home asli). `RightRail`/`LeftRail` tidak error saat dirender nanti.
- Guest: sidebar hanya Beranda, Jelajahi, Masuk, Daftar.

> ✅ **M1 (bagian frontend) selesai.** Buat PR, merge, beri tahu tim: "fondasi client sudah di main, stub halaman sudah ada".

---

## Commit 6: `feat(client): halaman Login, Register, dan Verifikasi OTP`  (Phase 2)

**Butuh:** commit 5. **Untuk uji penuh:** O4-4 (auth backend) sudah di `main` dan server jalan.

**Salin dari ref (timpa stub):** `client/src/pages/Login.tsx`, `client/src/pages/Register.tsx`, `client/src/pages/VerifyOtp.tsx`

**Alurnya:** Register mengirim data ke server → server membuat akun *belum terverifikasi* dan membuat kode **OTP** 6 digit (kode sekali pakai yang dikirim ke email untuk membuktikan email itu milikmu) → halaman Verify OTP mengirim kode → jika benar, server mengembalikan **token login (JWT)** → Axios menyimpannya di `localStorage` sehingga kamu tetap login setelah refresh. Email `@mhs.mdp.ac.id` otomatis menjadi akun **internal** (boleh posting) dan kolom NPM muncul; email lain menjadi **eksternal** (hanya melihat dan berinteraksi). Validasi form memakai **Zod** (`lib/validators.ts`).

**Cek (server + MongoDB lokal berjalan):**
1. `/register`: isi nama, email `ari_2428250001@mhs.mdp.ac.id`. Kolom **NPM muncul otomatis** (email internal). Isi `2428250001`, sandi 8+ karakter → diarahkan ke `/verify-otp`.
2. Lihat **terminal server**: `[DEV OTP] ari_2428250001@mhs.mdp.ac.id: 123456`. Masukkan kode → toast "Akun terverifikasi" → kembali ke Beranda, sidebar menampilkan Notifikasi, Profil, Pengaturan, tombol **Posting**.
3. Tombol "Kirim Ulang OTP" nonaktif selama hitung mundur 60 detik.
4. Refresh halaman → **tetap login**. Logout nanti diuji di Pengaturan (O3).
5. Login dengan akun yang sama berhasil; sandi salah menampilkan pesan error dari server.
6. Daftar `dina@gmail.com`: tidak ada kolom NPM; setelah login **tidak ada** tombol Posting (role eksternal).
7. Halaman auth **tanpa** sidebar/header/tab bar, ada link "Lanjut sebagai tamu".

> ✅ **M2 (bagian frontend) selesai.**

---

## Setelah selesai

- Bantu review PR O2 dan O3 yang menyentuh komponen buatanmu.
- Kalau O2/O3 butuh perubahan di file milikmu (mis. string baru di `constants.ts`), mereka **minta ke kamu** atau PM, jangan mengubah sendiri.
- Phase 8: bantu uji akhir (lihat checklist di `00_urutan_merge.md`).
